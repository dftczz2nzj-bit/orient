// Audiences : sujets, courtisans et voisins viennent demander quelque chose au souverain. Chaque réponse a un effet clair ; sans réponse sous quatre mois, on repart déçu.
import { clamp } from './util.js';
import { FACT, facCult, facDe, facNom } from '../data/factions.js';
import { CULTURES } from '../data/cultures.js';
import { PLUS } from '../data/audiences_plus.js';
import { NETS, RESERVES } from '../data/reseaux.js';
import { ACCORDS } from './alliances.js';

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
const some2 = (g, f, poor) => { const o = some(g, f); return o && { ...o, cu: g.pickQuarter(g.sites[o.s], poor) }; };   // un quartier précis de la ville
const qp = (g, a, v) => { const q = a.S.qs && g.quarter(a.S, a.cu); if (q) q.p = c100(q.p + v); };
const duQ = (g, a) => (a.cu && a.S.qs?.length > 1 ? ` du quartier des ${g.cultName(a.cu)}` : '');
const kin = (g) => g.neighborsOf(g.player).filter((q) => g.polities[q]?.alive && !g.atWar(g.player, q));

/** make : cible de la demande, ou null. w : fréquence. m : prix relatif (1 = courant). ch : [libellé, effet affiché, action, prix ?] ; le dernier choix est le refus. */
const K = {
  grenier: { w: 9, m: 0.7, make: (g) => some(g, (s) => g.isDry(s) || s.food < 0), title: (a) => `${a.S.name} a faim`, text: () => 'Les anciens demandent que vous achetiez du grain pour la ville.', ch: [['Acheter du grain', 'greniers remplis, contentement +12', (g, a) => { a.S.food = Math.max(a.S.food, 0) + a.S.pop / 130 * 5; joy(g, a.S, 12); }, 1], ['Refuser', 'contentement −8', (g, a) => joy(g, a.S, -8)]] },
  canal: { w: 2, m: 2.2, make: (g) => some(g, (s) => !s.canal && s.pop > 400), title: (a) => `Un canal pour ${a.S.name}`, text: () => 'Un ingénieur déroule ses plans : de l’eau toute l’année, même quand la pluie manque.', ch: [['Creuser', '+6 vivres par mois pour toujours, disettes bien moins dures', (g, a) => { a.S.canal = 1; joy(g, a.S, 5); }, 1], ['Trop cher', 'rien ne change', () => {}]] },
  foire: { w: 2, m: 0.8, make: (g) => some(g, (s) => s.lv.urb >= 2), title: (a) => `Une foire à ${a.S.name}`, text: () => 'Les marchands proposent une grande foire, si le trésor avance les frais.', ch: [['Avancer les frais', 'contentement +8 ; 7 fois sur 10, la foire rapporte le double', (g, a) => { joy(g, a.S, 8); if (g.rand() < 0.7) { gold(g, 2 * a.c); return `La foire est un succès : +${2 * a.c} or`; } return 'La pluie a gâché la foire, l’avance est perdue'; }, 1], ['Une autre année', 'contentement −2', (g, a) => joy(g, a.S, -2)]] },
  impot: { w: 2, m: 0.8, make: (g) => some2(g, (s) => s.content < 48 || s.qs?.some((q) => q.n > 0.1 && q.p < 25), true), title: (a) => `${a.S.name} ne peut plus payer`, text: (a, g) => `Une délégation${duQ(g, a)} demande une année d’impôts en moins.`, ch: [['Accorder la remise', 'contentement +18, quartier plus prospère (+10)', (g, a) => { joy(g, a.S, 18); qp(g, a, 10); }, 1], ['Exiger le paiement', 'contentement −10, quartier plus pauvre (−8)', (g, a) => { joy(g, a.S, -10); qp(g, a, -8); }]] },
  savant: { w: 1.5, m: 1.2, make: (g) => some(g, (s) => s.lv.urb >= 2 && s.tech < 48), title: (a) => `Un savant à ${a.S.name}`, text: () => 'Astronome, géomètre et un peu poète, il cherche un protecteur.', ch: [['Le financer', 'un niveau de technologie pour la ville', (g, a) => { a.S.tech = Math.min(50, a.S.tech + 1); }, 1], ['L’éconduire', 'réputation −1', (g) => rep(g, -1)]] },
  refugies: { w: 1.5, m: 0.5, make: (g) => { const o = some(g, (s) => s.pop > 300); if (!o) return null; const C = [...new Set(g.nearV(o.s).map((i) => g.sites[i].culture))]; return { ...o, cu: pick(g, C) || g.sites[o.s].culture }; }, title: (a) => `Des réfugiés devant ${a.S.name}`, text: (a, g) => `Des familles chassées par la guerre demandent asile${a.cu ? ` (${g.cultName(a.cu)})` : ''}.`, ch: [['Les installer', 'population +8 %, réputation +3, contentement −3', (g, a) => { g.addPeople(a.S, a.cu || a.S.culture, a.S.pop * 0.08); joy(g, a.S, -3); rep(g, 3); }, 1], ['Fermer les portes', 'réputation −3', (g) => rep(g, -3)]] },
  incendie: { w: 1.5, m: 1, make: (g) => some2(g, (s) => s.pop > 600), title: (a) => `Incendie à ${a.S.name}`, text: (a, g) => `Des rues entières${duQ(g, a)} ont brûlé cette nuit. Les habitants dorment dehors.`, ch: [['Reconstruire', 'contentement +10, quartier plus prospère (+6)', (g, a) => { joy(g, a.S, 10); qp(g, a, 6); }, 1], ['Qu’ils se débrouillent', 'population −4 %, contentement −8, quartier ruiné (−15)', (g, a) => { g.takePeople(a.S, a.cu || a.S.culture, a.S.pop * 0.04); joy(g, a.S, -8); qp(g, a, -15); }]] },
  epidemie: { w: 1, m: 1, make: (g) => some2(g, (s) => s.pop > 800, true), title: (a) => `La fièvre gagne ${a.S.name}`, text: (a, g) => `Elle part des rues les plus pauvres${duQ(g, a)}. Les médecins demandent de l’or, des lits et la fermeture des portes.`, ch: [['Tout leur donner', 'population −2 %', (g, a) => { g.takePeople(a.S, a.cu || a.S.culture, a.S.pop * 0.02); }, 1], ['Attendre', 'population −10 %, contentement −5, quartier plus pauvre (−10)', (g, a) => { g.takePeople(a.S, a.cu || a.S.culture, a.S.pop * 0.07); a.S.pop = Math.round(a.S.pop * 0.97); joy(g, a.S, -5); qp(g, a, -10); }]] },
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

// Une flotte étrangère devant un de vos ports : jamais tirée au sort, posée par diplomatie de la canonnière.
const YIELD = { or: (g, a) => `payer ${Math.min(Math.round(g.polities[g.player].gold), g.ultGold(g.player))} or`, comptoir: () => 'accorder un comptoir', droits: () => 'laisser entrer ses marchands sans péage pendant 15 ans', port: (g, a) => `céder ${a.S.name}`, paix: () => 'faire la paix' };
K.canonniere = { w: 0, m: 0, make: () => null, title: (a, g) => `${g.polityName(a.q)} pointe ses canons sur ${a.S.name}`, text: (a, g) => `Son amiral exige : ${YIELD[a.u](g, a)}. Il attend une réponse, mèches allumées.`, ch: [['Céder', 'il obtient ce qu’il demande et s’en va, relations −12', (g, a) => { g.ultYield(a.q, a.S, a.u); return 'La flotte lève l’ancre'; }], ['Refuser', 'il tirera peut-être sur la ville ; relations −8', (g, a) => { const p = g.pair(g.player, a.q); p.rel = clamp(p.rel - 8, -100, 100); (p.non ||= {})[a.q] = g.t; const f = g.forces.get(a.fl); if (f && f.at === a.s && g.rand() < 0.6) { const r = g.shell(a.fl); if (r.ok) return `${a.S.name} est bombardée`; } return 'La flotte s’en va sans tirer'; }]] };

// Une faction d'un pays conquis offre ses services : tirée par elitesCall.
K.elites = { w: 0, m: 0, make: () => null, title: (a, g) => `Offre de services : ${facNom(a.fam, g.player)}`, text: (a, g) => `${facDe(a.fam, g.player)?.text[0].toUpperCase()}${facDe(a.fam, g.player)?.text.slice(1)}. ${g.cultName(FACT[a.fam].c)} : ${Math.round(g.accept(g.player, FACT[a.fam].c))} % d’acceptation de votre règne.${g.facPlein(g.player, a.fam) && g.facFaible(g.player) ? ` Votre cour est pleine : ${facNom(g.facFaible(g.player), g.player)}, la moins influente, leur laisserait sa place.` : ''}`, ch: [['Les accueillir à la cour', 'un des leurs entre à votre service, acceptation +5', (g, a) => { const L = g.welcome(g.player, a.fam, 1); if (!L.length) return 'Votre cour est complète, ils repartent déçus'; g.polities[g.player].elite[FACT[a.fam].c] += 2; return `${L[0].name} entre à votre service`; }], ['Les remercier poliment', 'acceptation −4', (g, a) => { const e = (g.polities[g.player].elite ||= {}), c = FACT[a.fam].c; e[c] = Math.max(0, (e[c] || 0) - 4); }]] };

// Un membre de la cour plaide pour son peuple : posée par peupleAsk.
K.peuple = { w: 0, m: 0, make: () => null, title: (a) => `${a.X.name} plaide pour les siens`, text: (a, g) => `« Les miens vivent mal chez vous. » ${g.cultName(a.cu)}${g.lawOf(g.player, a.cu) === 'lourd' ? ', surtaxée par votre loi' : ', quartiers parmi les plus pauvres'}.`, ch: [
  ['Les protéger par une charte', 'statut « Protégés », loyauté +10, impôt −10 % sur ces quartiers', (g, a) => { const p = g.polities[g.player]; (p.law ||= {})[a.cu] = 'charte'; (p.lawT ||= {})[a.cu] = g.t; loy(a.X, 10); }],
  ['Secourir leurs quartiers', 'prospérité +8 dans ces quartiers, loyauté +5', (g, a) => { for (const s of g.sites) if (s.owner === g.player && s.qs) { const q = g.quarter(s, a.cu); if (q) q.p = c100(q.p + 8); } loy(a.X, 5); }, 1],
  ['Refuser', 'loyauté −10, acceptation −4', (g, a) => { loy(a.X, -10); const E = (g.polities[g.player].elite ||= {}), f = facCult(a.cu); E[f] = Math.max(0, (E[f] || 0) - 4); }]] };

// Une confrérie envoie ses délégués : posées par confVisites et confMois. La dernière réponse vaut silence : elle ne fâche pas.
const netImg = (a) => `conf_${a.net}`, netNom = (a) => NETS[a.net].full, dernier = (n) => [n, 'rien ne change', () => {}];
K.confoffre = { w: 0, m: 0, img: netImg, make: () => null, title: (a) => `${netNom(a)} : une offre d’alliance`, text: (a, g) => { const x = g.confApport(a.net); return `« Accordez-nous une charte, et nos maisons de ${x.villes} villes étrangères travailleront avec les vôtres. »${x.neuves.length ? ` Vos marchands passeraient par ses grandes routes : ${x.neuves.map((r) => RESERVES[r].nom).join(', ')}.` : ''} Environ ${x.or} or par mois.`; }, ch: [
  ['Signer la charte', (g, a) => { const R = g.rivales(a.net).filter((o) => g.netIn(o, g.player)); return `l’une de vos deux alliées${R.length ? ` ; ${R.map((o) => NETS[o].name).join(' et ')} : confiance −10` : ''}`; }, (g, a) => { gold(g, g.charterCost(a.net, g.player)); const r = g.setNetPol(a.net, 'charte'); if (!r.ok) return r.reason; return 'La charte est signée'; }, 1], dernier('Pas maintenant')] };
K.confaccord = { w: 0, m: 0, img: netImg, make: () => null, title: (a) => `${netNom(a)} : quel accord ?`, text: () => 'Vos alliés demandent sur quoi travailler ensemble. Un accord ne change pas avant deux ans.', ch: [...Object.entries(ACCORDS).map(([q, A]) => [A.nom, (g, a) => A.text(g.confForce(a.net), NETS[a.net]), (g, a) => { g.signerAccord(a.net, q); }]), dernier('Nous en reparlerons')] };
K.confcomptoir = { w: 0, m: 0, img: netImg, make: () => null, title: (a, g) => `${netNom(a)} : un comptoir à ${g.sites[a.i].name} ?`, text: (a, g) => `« Nos coffres n’y suffisent pas encore. Avancez le reste, et nous ouvrons ce mois-ci${g.sites[a.i].owner ? ` chez ${g.polityName(g.sites[a.i].owner)}` : ''}. »`, ch: [['Avancer l’or', 'un comptoir de vos alliés, confiance +4', (g, a) => { gold(g, g.confFinanceOr(a.net)); const r = g.confFinancer(a.net, a.i); if (!r.ok) { gold(g, a.c - g.confFinanceOr(a.net)); return r.reason; } }, 1], dernier('Qu’ils attendent')] };
K.confdem = { w: 0, m: 0, img: netImg, make: () => null, title: (a) => `${netNom(a)} : une demande`, text: (a, g) => `« ${g.confDit(g.nets[a.net].dem)}. » En échange : confiance +12 et ${g.confOr(a.net)} or.`, ch: [['Refuser', 'confiance −5', (g, a) => { g.confRefuser(a.net); }], [(a) => (a.place ? 'Les accueillir' : 'Promettre de s’en occuper'), (g, a) => (a.place ? 'ils s’installent aussitôt' : 'la demande reste dans Monde, Confréries'), (g, a) => { if (a.place) g.confAccueillir(a.net); }], ['Y réfléchir', 'la demande reste dans Monde, Confréries', () => {}]] };

// ---------- les affaires du quotidien (data/audiences_plus.js) : textes et effets en données, l'annonce de l'effet est tirée des mêmes données ----------
const TGT = {
  v: (g, ok) => some(g, ok), g: (g, ok) => some(g, (s) => s.lv.urb >= 2 && ok(s)), p: (g, ok) => some(g, (s) => s.lv.port > 0 && ok(s)),
  x: (g) => { const x = pick(g, g.courtOf(g.player)); return x ? { x: x.id } : null; },
  q: (g) => { const q = pick(g, kin(g)); return q ? { q } : null; },
  f: (g) => { const f = pick(g, [...g.forces.values()].filter((f) => f.owner === g.player && f.units.length && !g.isFleet(f))); return f ? { f: f.id } : null; },
  n: () => ({}),
};
const sg = (n) => (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString('fr-FR');
const WORD = { c: (n) => `contentement ${sg(n)}`, p: (n) => `population ${sg(n)} %`, r: (n) => `réserve ${sg(n)} hommes`, t: (n) => (n ? `technologie ${sg(n)}` : ''), q: (n) => `prospérité d’un quartier ${sg(n)}`, f: (n) => `vivres ${sg(n)} mois`, rep: (n) => `réputation ${sg(n)}`, l: (n) => `sa loyauté ${sg(n)}`, L: (n) => `loyauté de la cour ${sg(n)}`, rel: (n) => `relations ${sg(n)}`, m: (n) => `moral ${sg(n)}` };
/** « c+8 o-1 ?60(rep+2)(rep-3) >suite:12 » → liste d'effets */
const parse = (str) => {
  const L = [], re = /\?(\d+)\(([^)]*)\)\(([^)]*)\)|>(\w+)(?::(\d+))?|([a-zA-Z]+)([+-][\d.]+)/g;
  for (let m; (m = re.exec(str));) L.push(m[1] ? { pc: +m[1], a: parse(m[2]), b: parse(m[3]) } : m[4] ? { next: m[4], in: +(m[5] || 6) } : { k: m[6], n: +m[7] });
  return L;
};
const goldOf = (g, n) => rd(g.askCost(1) * Math.abs(n)) * Math.sign(n);
const tell = (g, L) => L.map((e) => (e.pc ? `${e.pc} chances sur 100 : ${tell(g, e.a) || 'rien'} ; sinon ${tell(g, e.b) || 'rien'}` : e.next || !e.n ? '' : e.k === 'o' ? `or ${sg(goldOf(g, e.n))}` : WORD[e.k]?.(e.n) || '')).filter(Boolean).join(', ');
const apply = (g, a, L, out) => {
  for (const e of L) {
    if (e.pc) { const win = g.rand() * 100 < e.pc, B = win ? e.a : e.b; out.push(`${win ? 'La chance vous sourit' : 'Cela tourne mal'} : ${tell(g, B) || 'sans conséquence'}`); apply(g, a, B, out); continue; }
    if (e.next) { (g.askNext ||= []).push({ k: `s_${e.next}`, at: g.t + e.in, s: a.s, x: a.x, q: a.q, f: a.f }); continue; }
    const n = e.n, S = a.S, P = g.polities[g.player];
    if (e.k === 'c' && S) joy(g, S, n);
    else if (e.k === 'p' && S) { if (n > 0) g.addPeople(S, S.culture, S.pop * n / 100); else g.takePeople(S, S.culture, S.pop * -n / 100); }
    else if (e.k === 'r' && S) S.reserve += n;
    else if (e.k === 't' && S) S.tech = Math.min(50, S.tech + n);
    else if (e.k === 'q' && S) { const q = S.qs && g.quarter(S, S.qs[0].c); if (q) q.p = c100(q.p + n); }
    else if (e.k === 'f' && S) S.food = Math.max(-S.pop / 20, S.food + n * S.pop / 130);
    else if (e.k === 'o') gold(g, goldOf(g, n));
    else if (e.k === 'rep') rep(g, n);
    else if (e.k === 'l') loy(a.X, n);
    else if (e.k === 'L') { for (const x of g.courtOf(g.player)) loy(x, n); }
    else if (e.k === 'rel' && a.q && g.polities[a.q]) rel(g, a.q, n);
    else if (e.k === 'm' && a.F) a.F.morale = c100(a.F.morale + n);
  }
};
const fill = (t, a, g) => t.replace(/\{v\}/g, () => a.S?.name || 'la ville').replace(/\{x\}/g, () => a.X?.name || 'un courtisan').replace(/\{q\}/g, () => g.polityName(a.q)).replace(/\{f\}/g, () => a.F?.name || 'l’armée');
const PLUS_KEYS = [];
/** culture : null pour tous ; « dev » seulement en mode DEV */
function add(key, [tgt, m, img, title, text, ...ch], cult, w) {
  const C = []; for (let i = 0; i < ch.length; i += 2) C.push([ch[i], parse(ch[i + 1])]);
  const own = (g) => (cult && cult !== 'dev' ? g.cultOf(g.player) === cult : true);
  K[key] = {
    w, m, img, tgt, plus: true, cult,
    make: (g) => {
      if (cult === 'dev' && !globalThis.window?.__dev) return null;
      if (tgt === 'v' || tgt === 'g' || tgt === 'p') return TGT[tgt](g, (s) => !cult || cult === 'dev' || s.culture === cult);   // une coutume se rencontre dans les villes de cette culture
      return own(g) ? TGT[tgt](g) : null;
    },
    title: (a, g) => fill(title, a, g), text: (a, g) => fill(text, a, g),
    ch: C.map(([n, L], i) => [(a, g) => fill(n, a, g), (g) => tell(g, L) || 'sans conséquence', (g, a) => { const out = []; apply(g, a, L, out); return out.join(' · ') || null; }, m && i === 0 ? 1 : 0]),
  };
  if (w) PLUS_KEYS.push(key);
}
for (const [c, L] of Object.entries(PLUS)) if (c !== 'suites') L.forEach((e, i) => add(`${c}_${i}`, e, c === 'all' || c === 'vie' ? null : c, 1));
for (const [k, e] of Object.entries(PLUS.suites)) add(`s_${k}`, e, null, 0);
/** clés des affaires en données, pour les vérifications */
export const PLUS_ALL = Object.keys(K).filter((k) => K[k].plus);
export { K as ASKS };

export const audiences = {
  /** Demande complétée de ses personnages et lieux, prête à afficher. */
  askView(a) {
    const k = K[a.k], x = { ...a, place: a.net && this.nets[a.net].dem?.k === 'place', S: a.s != null ? this.sites[a.s] : null, F: a.f ? this.forces.get(a.f) : null, X: a.x ? this.gen.get(a.x) : null, Y: a.y ? this.gen.get(a.y) : null };
    return { x, img: typeof k.img === 'function' ? k.img(a) : k.img || a.k, title: k.title(x, this), text: k.text(x, this), choices: k.ch.map(([n, e, , pay]) => ({ n: typeof n === 'function' ? n(x, this) : n, e: typeof e === 'function' ? e(this, x) : e, cost: pay ? a.c : 0 })) };
  },
  askValid(a) {
    const me = this.player; if (!K[a.k]) return false; if (a.net) { const k = a.net; if (!this.nets[k] || this.netBanned(k, me) || !this.netIn(k, me)) return false; if (a.k === 'confoffre' && this.canNetPol(k, 'charte', me) && this.polities[me].gold >= a.c) return false; if (a.k === 'confaccord' && (!this.estAlliee(k) || this.accordDe(k))) return false; if (a.k === 'confcomptoir' && (!this.estAlliee(k) || this.nets[k].com[a.i])) return false; if (a.k === 'confdem' && !this.nets[k].dem) return false; } if (a.s != null && this.sites[a.s].owner !== me) return false; if (a.f && this.forces.get(a.f)?.owner !== me) return false; if (a.q && (!this.polities[a.q]?.alive || this.atWar(me, a.q))) return false;
    if (a.r != null && !this.sites.some((s) => s.owner === me && s.region === a.r)) return false; if (a.fam && !this.subjects(me)[FACT[a.fam].c]) return false; if (a.cu && !CULTURES[a.cu]) return false; return ![a.x, a.y].some((i) => i && this.gen.get(i)?.owner !== me);
  },
  /** Prix d'une faveur : elle suit les revenus, et davantage encore l'or qui dort. */
  askCost(m) { const p = this.polities[this.player]; return rd(m * (40 + 0.6 * clamp(p.income, 0, 3000) + 0.02 * p.gold)); },
  answerAsk(id, c) {
    const i = this.asks.findIndex((a) => a.id === id), a = this.asks[i]; if (!a) return { ok: false, reason: 'Cette audience est finie' }; const ch = K[a.k].ch[c]; if (!ch) return { ok: false, reason: 'Impossible' };
    if (!this.askValid(a)) { this.asks.splice(i, 1); return { ok: false, reason: 'Cette demande n’a plus d’objet' }; }
    if (ch[3]) { if (this.polities[this.player].gold < a.c) return { ok: false, reason: `Or insuffisant (${a.c})` }; gold(this, -a.c); }
    const view = this.askView(a); this.asks.splice(i, 1); const text = ch[2](this, view.x); this.recompute(); this.emit(false); return { ok: true, text: text || view.choices[c].e };
  },
  /** Une fois par mois : les demandes sans réponse se fâchent, une nouvelle peut arriver, plus volontiers quand le mois est calme. */
  askMonth(notes) {
    const me = this.player, p = this.polities[me]; this.asks = this.asks.filter((a) => this.askValid(a));
    for (const a of this.asks.filter((a) => this.t - a.t >= WAIT)) { const v = this.askView(a); this.asks.splice(this.asks.indexOf(a), 1); const suite = K[a.k].ch[K[a.k].ch.length - 1][2](this, v.x); if (suite && K[a.k].hist) notes.push({ type: 'diplo', p: [me], text: suite }); if (!a.net) notes.push({ type: 'gov', site: a.s, text: `Sans réponse de vous : ${v.title} (${v.choices[v.choices.length - 1].e})` }); }
    const mode = p.askMode ?? 2; if (!p.alive || !mode || this.t < 1 || this.asks.length >= MAX) return; const calm = !notes.some((n) => n.p?.includes(me) || (n.site != null && this.sites[n.site].owner === me));
    if (this.rand() > (calm ? 0.55 : 0.12) * (mode === 1 ? 0.4 : 1)) return; const rich = p.gold > Math.max(2500, 10 * p.income);
    const push = (k, t) => { this.askLast[k] = this.t; this.asks.push({ id: this.newId('a'), k, t: this.t, c: K[k].m ? this.askCost(K[k].m) : 0, ...t }); };
    // une histoire commencée revient à son heure
    const nx = (this.askNext || []).find((n) => n.at <= this.t);
    if (nx) { this.askNext.splice(this.askNext.indexOf(nx), 1); const a = { k: nx.k, s: nx.s ?? undefined, x: nx.x, q: nx.q, f: nx.f }; for (const i of Object.keys(a)) if (a[i] == null) delete a[i]; if (K[nx.k] && this.askValid(a)) { push(nx.k, a); return; } }
    // le plus souvent une affaire du quotidien, jamais vue tant qu'il en reste ; parfois une grande demande
    if (this.rand() < 0.72) {
      const seen = (k) => this.askLast[k] != null, ok = PLUS_KEYS.filter((k) => !this.asks.some((a) => a.k === k) && (K[k].cult !== 'dev' || globalThis.window?.__dev));
      let L = ok.filter((k) => !seen(k)); if (L.length < 12) L = ok.filter((k) => !seen(k) || this.t - this.askLast[k] >= 120);
      // la culture du royaume et les curiosités reviennent un peu plus souvent que la moyenne
      const wt = (k) => (K[k].cult === 'dev' ? 3 : K[k].cult ? 2 : k.startsWith('vie_') ? 1.5 : 1);
      for (let n = 0; n < 40 && L.length; n++) {
        let v = this.rand() * L.reduce((s, k) => s + wt(k), 0), i = 0; while (i < L.length - 1 && (v -= wt(L[i])) > 0) i++; const k = L.splice(i, 1)[0], t = K[k].make(this); if (!t) continue;
        push(k, t); return;
      }
    }
    const L = Object.entries(K).filter(([k, x]) => x.w && !x.plus && (!x.rich || rich) && this.t - (this.askLast[k] ?? -99) >= REST_KIND && !this.asks.some((a) => a.k === k));
    for (let n = 0; n < 5 && L.length; n++) {
      let v = this.rand() * L.reduce((s, [, x]) => s + x.w * (x.rich ? 2 : 1), 0), i = 0; while (i < L.length - 1 && (v -= L[i][1].w * (L[i][1].rich ? 2 : 1)) > 0) i++; const [k, x] = L.splice(i, 1)[0], t = x.make(this); if (!t) continue;
      push(k, t); return;
    }
  },
};
export const ASK_KINDS = Object.keys(K);
