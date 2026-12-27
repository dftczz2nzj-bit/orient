// Audiences : sujets, courtisans et voisins viennent demander quelque chose au souverain. Chaque réponse a un effet clair ; sans réponse sous quatre mois, on repart déçu.
import { clamp } from './util.js';

const MAX = 2, WAIT = 4, REST_KIND = 20;
const c100 = (v) => clamp(v, 0, 100), rd = (v) => Math.max(20, Math.round(v / 10) * 10);
const joy = (g, s, v) => { s.content = c100(s.content + v); };
const gold = (g, v) => { g.polities[g.player].gold = Math.max(0, g.polities[g.player].gold + v); };
const rel = (g, q, v) => { const p = g.pair(g.player, q); p.rel = clamp(p.rel + v, -100, 100); };
const rep = (g, v) => { const p = g.polities[g.player]; p.rep = c100(p.rep + v); };
const loy = (x, v) => { if (x) x.loy = c100(x.loy + v); };
const pick = (g, L) => (L.length ? L[Math.floor(g.rand() * L.length)] : null);
const towns = (g, f = () => true) => g.sites.filter((s) => s.owner === g.player && s.kind === 'ville' && !s.siege && f(s));
const some = (g, f) => { const s = pick(g, towns(g, f)); return s ? { s: s.index } : null; };
const kin = (g) => g.neighborsOf(g.player).filter((q) => g.polities[q]?.alive && !g.atWar(g.player, q));

/** make : cible de la demande, ou null. w : fréquence. m : prix relatif (1 = courant). ch : [libellé, effet affiché, action, prix ?] ; le dernier choix est le refus. */
const K = {
  grenier: { w: 9, m: 0.7, make: (g) => some(g, (s) => g.isDry(s) || s.food < 0), title: (a) => `${a.S.name} a faim`, text: () => 'Les anciens demandent que vous achetiez du grain pour la ville.', ch: [['Acheter du grain', 'greniers remplis, contentement +12', (g, a) => { a.S.food = Math.max(a.S.food, 0) + a.S.pop / 130 * 5; joy(g, a.S, 12); }, 1], ['Refuser', 'contentement −8', (g, a) => joy(g, a.S, -8)]] },
  canal: { w: 2, m: 2.2, make: (g) => some(g, (s) => !s.canal && s.pop > 400), title: (a) => `Un canal pour ${a.S.name}`, text: () => 'Un ingénieur déroule ses plans : de l’eau toute l’année, même quand la pluie manque.', ch: [['Creuser', '+6 vivres par mois pour toujours, disettes bien moins dures', (g, a) => { a.S.canal = 1; joy(g, a.S, 5); }, 1], ['Trop cher', 'rien ne change', () => {}]] },
  foire: { w: 2, m: 0.8, make: (g) => some(g, (s) => s.lv.urb >= 2), title: (a) => `Une foire à ${a.S.name}`, text: () => 'Les marchands proposent une grande foire, si le trésor avance les frais.', ch: [['Avancer les frais', 'contentement +8 ; 7 fois sur 10, la foire rapporte le double', (g, a) => { joy(g, a.S, 8); if (g.rand() < 0.7) { gold(g, 2 * a.c); return `La foire est un succès : +${2 * a.c} or`; } return 'La pluie a gâché la foire, l’avance est perdue'; }, 1], ['Une autre année', 'contentement −2', (g, a) => joy(g, a.S, -2)]] },
  impot: { w: 2, m: 0.8, make: (g) => some(g, (s) => s.content < 48), title: (a) => `${a.S.name} ne peut plus payer`, text: () => 'Une délégation demande une année d’impôts en moins.', ch: [['Accorder la remise', 'contentement +18', (g, a) => joy(g, a.S, 18), 1], ['Exiger le paiement', 'contentement −10', (g, a) => joy(g, a.S, -10)]] },
  savant: { w: 1.5, m: 1.2, make: (g) => some(g, (s) => s.lv.urb >= 2 && s.tech < 48), title: (a) => `Un savant à ${a.S.name}`, text: () => 'Astronome, géomètre et un peu poète, il cherche un protecteur.', ch: [['Le financer', 'un niveau de technologie pour la ville', (g, a) => { a.S.tech = Math.min(50, a.S.tech + 1); }, 1], ['L’éconduire', 'réputation −1', (g) => rep(g, -1)]] },
  refugies: { w: 1.5, m: 0.5, make: (g) => some(g, (s) => s.pop > 300), title: (a) => `Des réfugiés devant ${a.S.name}`, text: () => 'Des familles chassées par la guerre demandent asile.', ch: [['Les installer', 'population +8 %, réputation +3, contentement −3', (g, a) => { a.S.pop = Math.round(a.S.pop * 1.08); joy(g, a.S, -3); rep(g, 3); }, 1], ['Fermer les portes', 'réputation −3', (g) => rep(g, -3)]] },
  incendie: { w: 1.5, m: 1, make: (g) => some(g, (s) => s.pop > 600), title: (a) => `Incendie à ${a.S.name}`, text: () => 'Un quartier a brûlé cette nuit. Les habitants dorment dehors.', ch: [['Reconstruire', 'contentement +10', (g, a) => joy(g, a.S, 10), 1], ['Qu’ils se débrouillent', 'population −4 %, contentement −8', (g, a) => { a.S.pop = Math.round(a.S.pop * 0.96); joy(g, a.S, -8); }]] },
  epidemie: { w: 1, m: 1, make: (g) => some(g, (s) => s.pop > 800), title: (a) => `La fièvre gagne ${a.S.name}`, text: () => 'Les médecins demandent de l’or, des lits et la fermeture des portes.', ch: [['Tout leur donner', 'population −2 %', (g, a) => { a.S.pop = Math.round(a.S.pop * 0.98); }, 1], ['Attendre', 'population −10 %, contentement −5', (g, a) => { a.S.pop = Math.round(a.S.pop * 0.9); joy(g, a.S, -5); }]] },
  brigands: { w: 1.5, m: 0.7, make: (g) => some(g, (s) => !g.garrisonUnits(s).length), title: (a) => `Brigands près de ${a.S.name}`, text: () => 'Ils rançonnent les caravanes. Le chef du village propose une milice, si vous l’armez.', ch: [['Armer la milice', 'réserve +300, contentement +5', (g, a) => { a.S.reserve += 300; joy(g, a.S, 5); }, 1], ['Négocier leur départ', 'réputation −2', (g) => rep(g, -2)], ['Ne rien faire', 'contentement −7', (g, a) => joy(g, a.S, -7)]] },
  volontaires: { w: 1, m: 0, make: (g) => some(g, (s) => s.content > 60 && s.pop > 400), title: (a) => `Des volontaires à ${a.S.name}`, text: () => 'La jeunesse de la ville veut servir. Les champs, eux, aimeraient la garder.', ch: [['Les enrôler', 'réserve +400', (g, a) => { a.S.reserve += 400; }], ['Les renvoyer aux champs', 'contentement +6', (g, a) => joy(g, a.S, 6)]] },
  solde: { w: 1.5, m: 0.9, make: (g) => { const f = pick(g, [...g.forces.values()].filter((f) => f.owner === g.player && f.units.length > 2)); return f ? { f: f.id } : null; }, title: (a) => `${a.F.name} réclame une prime`, text: () => 'Les hommes grognent autour des feux de camp. Un officier est venu vous prévenir.', ch: [['Payer la prime', 'moral +20', (g, a) => { a.F.morale = c100(a.F.morale + 20); }, 1], ['Leur rappeler leur serment', 'moral −12', (g, a) => { a.F.morale = c100(a.F.morale - 12); }]] },
  querelle: { w: 2, m: 0, make: (g) => { const L = g.courtOf(g.player); if (L.length < 3) return null; const x = pick(g, L), y = pick(g, L.filter((q) => q !== x)); return { x: x.id, y: y.id }; }, title: (a) => `${a.X.name} contre ${a.Y.name}`, text: () => 'Une affaire de préséance, dit-on. Toute la cour attend votre jugement.', ch: [[(a) => `Donner raison à ${a.X.name}`, 'sa loyauté +12, celle de l’autre −10', (g, a) => { loy(a.X, 12); loy(a.Y, -10); }], [(a) => `Donner raison à ${a.Y.name}`, 'sa loyauté +12, celle de l’autre −10', (g, a) => { loy(a.Y, 12); loy(a.X, -10); }], ['Les renvoyer dos à dos', 'loyauté −4 chacun', (g, a) => { loy(a.X, -4); loy(a.Y, -4); }]] },
  fete: { w: 2, m: 3, rich: 1, make: (g) => (g.courtOf(g.player).length > 2 ? {} : null), title: () => 'Une grande fête à la cour', text: () => 'Le trésor est plein et tout le monde le sait. La cour attend des feux d’artifice.', ch: [['Que la fête commence', 'loyauté de toute la cour +9, réputation +2', (g) => { for (const x of g.courtOf(g.player)) loy(x, 9); rep(g, 2); }, 1], ['Pas cette année', 'loyauté −3', (g) => { for (const x of g.courtOf(g.player)) loy(x, -3); }]] },
  travaux: { w: 2, m: 5, rich: 1, make: (g) => { const s = pick(g, towns(g, (s) => s.lv.urb >= 2)); return s ? { r: s.region } : null; }, title: (a, g) => `Grands travaux : ${g.regions[a.r].name}`, text: () => 'Routes pavées, puits, caravansérails : les notables présentent un plan pour toute la région.', ch: [['Lancer les travaux', 'dans toute la région : contentement +10, population +4 %', (g, a) => { for (const s of towns(g, (s) => s.region === a.r)) { joy(g, s, 10); s.pop = Math.round(s.pop * 1.04); } }, 1], ['Garder l’or', 'contentement −2 dans la région', (g, a) => { for (const s of towns(g, (s) => s.region === a.r)) joy(g, s, -2); }]] },
  academie: { w: 1.2, m: 6, rich: 1, make: (g) => { const s = pick(g, towns(g, (s) => s.lv.urb >= 3 && s.tech < 48)); return s ? { r: s.region } : null; }, title: (a, g) => `Une académie : ${g.regions[a.r].name}`, text: () => 'Maîtres, livres et instruments : la région pourrait devenir un foyer de savoir.', ch: [['La fonder', 'un niveau de technologie dans toute la région', (g, a) => { for (const s of towns(g, (s) => s.region === a.r)) s.tech = Math.min(50, s.tech + 1); }, 1], ['Plus tard', 'rien ne change', () => {}]] },
  grain: { w: 5, m: 0.8, make: (g) => { const q = pick(g, kin(g).filter((q) => g.sites.some((s) => s.owner === q && (g.isDry(s) || s.food < 0)))); return q ? { q } : null; }, title: (a, g) => `${g.polityName(a.q)} manque de pain`, text: () => 'Leur envoyé ne le dit pas ainsi, mais il ne repartira pas sans grain.', ch: [['Envoyer du grain', 'relations +15, réputation +3', (g, a) => { rel(g, a.q, 15); rep(g, 3); }, 1], ['Vendre au prix fort', 'or, relations −8', (g, a) => { const o = g.polities[a.q], v = Math.round(Math.min(o.gold * 0.2, a.c)); o.gold -= v; gold(g, v); rel(g, a.q, -8); return `Le grain est vendu ${v} or`; }], ['Refuser', 'relations −5', (g, a) => rel(g, a.q, -5)]] },
  frontiere: { w: 2, m: 0.6, make: (g) => { const q = pick(g, kin(g)); return q ? { q } : null; }, title: (a, g) => `Incident de frontière : ${g.polityName(a.q)}`, text: () => 'Un troupeau, deux villages, trois versions des faits. Le voisin attend un geste.', ch: [['Dédommager', 'relations +8', (g, a) => rel(g, a.q, 8), 1], ['Exiger des excuses', 'une chance sur deux : réputation +3, sinon relations −12', (g, a) => { if (g.rand() < 0.5) { rep(g, 3); return 'Le voisin s’excuse, du bout des lèvres'; } rel(g, a.q, -12); return 'Le voisin s’indigne'; }], ['Ignorer', 'relations −5', (g, a) => rel(g, a.q, -5)]] },
  cadeau: { w: 1.5, m: 0.6, make: (g) => { const q = pick(g, kin(g).filter((q) => g.pair(g.player, q).rel > 0)); return q ? { q } : null; }, title: (a, g) => `${g.polityName(a.q)} envoie des présents`, text: () => 'Un coffre, deux faucons et un compliment très long. L’usage veut qu’on réponde.', ch: [['Rendre plus beau encore', 'relations +12', (g, a) => rel(g, a.q, 12), 1], ['Remercier et garder l’or', 'un peu d’or, relations +2', (g, a) => { gold(g, Math.round(a.c / 2)); rel(g, a.q, 2); return `Le coffre contenait ${Math.round(a.c / 2)} or`; }], ['Renvoyer les présents', 'relations −8', (g, a) => rel(g, a.q, -8)]] },
};

export const audiences = {
  /** Demande complétée de ses personnages et lieux, prête à afficher. */
  askView(a) {
    const k = K[a.k], x = { ...a, S: a.s != null ? this.sites[a.s] : null, F: a.f ? this.forces.get(a.f) : null, X: a.x ? this.gen.get(a.x) : null, Y: a.y ? this.gen.get(a.y) : null };
    return { x, title: k.title(x, this), text: k.text(x, this), choices: k.ch.map(([n, e, , pay]) => ({ n: typeof n === 'function' ? n(x) : n, e, cost: pay ? a.c : 0 })) };
  },
  askValid(a) {
    const me = this.player; if (!K[a.k]) return false; if (a.s != null && this.sites[a.s].owner !== me) return false; if (a.f && this.forces.get(a.f)?.owner !== me) return false; if (a.q && (!this.polities[a.q]?.alive || this.atWar(me, a.q))) return false;
    if (a.r != null && !this.sites.some((s) => s.owner === me && s.region === a.r)) return false; return ![a.x, a.y].some((i) => i && this.gen.get(i)?.owner !== me);
  },
  /** Prix d'une faveur : elle suit les revenus, et davantage encore l'or qui dort. */
  askCost(m) { const p = this.polities[this.player]; return rd(m * (40 + 0.6 * clamp(p.income, 0, 3000) + 0.02 * p.gold)); },
  answerAsk(id, c) {
    const i = this.asks.findIndex((a) => a.id === id), a = this.asks[i]; if (!a) return { ok: false, reason: 'Cette audience est finie' }; const ch = K[a.k].ch[c]; if (!ch) return { ok: false, reason: 'Impossible' };
    if (!this.askValid(a)) { this.asks.splice(i, 1); return { ok: false, reason: 'Cette demande n’a plus d’objet' }; }
    if (ch[3]) { if (this.polities[this.player].gold < a.c) return { ok: false, reason: `Or insuffisant (${a.c})` }; gold(this, -a.c); }
    this.asks.splice(i, 1); const text = ch[2](this, this.askView(a).x); this.recompute(); this.emit(false); return { ok: true, text: text || ch[1] };
  },
  /** Une fois par mois : les demandes sans réponse se fâchent, une nouvelle peut arriver, plus volontiers quand le mois est calme. */
  askMonth(notes) {
    const me = this.player, p = this.polities[me]; this.asks = this.asks.filter((a) => this.askValid(a));
    for (const a of this.asks.filter((a) => this.t - a.t >= WAIT)) { const v = this.askView(a); this.asks.splice(this.asks.indexOf(a), 1); K[a.k].ch[K[a.k].ch.length - 1][2](this, v.x); notes.push({ type: 'gov', site: a.s, text: `Sans réponse de vous : ${v.title} (${v.choices[v.choices.length - 1].e})` }); }
    const mode = p.askMode ?? 2; if (!p.alive || !mode || this.t < 1 || this.asks.length >= MAX) return; const calm = !notes.some((n) => n.p?.includes(me) || (n.site != null && this.sites[n.site].owner === me));
    if (this.rand() > (calm ? 0.55 : 0.12) * (mode === 1 ? 0.4 : 1)) return; const rich = p.gold > Math.max(2500, 10 * p.income);
    const L = Object.entries(K).filter(([k, x]) => (!x.rich || rich) && this.t - (this.askLast[k] ?? -99) >= REST_KIND && !this.asks.some((a) => a.k === k));
    for (let n = 0; n < 5 && L.length; n++) {
      let v = this.rand() * L.reduce((s, [, x]) => s + x.w * (x.rich ? 2 : 1), 0), i = 0; while (i < L.length - 1 && (v -= L[i][1].w * (L[i][1].rich ? 2 : 1)) > 0) i++; const [k, x] = L.splice(i, 1)[0], t = x.make(this); if (!t) continue;
      this.askLast[k] = this.t; this.asks.push({ id: this.newId('a'), k, t: this.t, c: x.m ? this.askCost(x.m) : 0, ...t }); return;
    }
  },
};
export const ASK_KINDS = Object.keys(K);
