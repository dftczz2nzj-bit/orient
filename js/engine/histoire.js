// Les hasards de l'Histoire : quatre cents événements réels (data/histoire.js). Chaque partie en retient la moitié, dans un ordre et à des dates qui changent.
// Chez le joueur, l'événement devient une audience avec des choix ; ailleurs, il arrive et l'on en parle.
import { HISTOIRE } from '../data/histoire.js';
import { POLITIES } from '../data/polities.js';
import { ASKS } from './audiences.js';
import { clamp } from './util.js';
import { tournantDe } from './tournants.js';

export const HIST = { debut: 2, chance: 0.22, part: 0.55, lieu: 70, royaume: 45 };   // premier mois ; chance par mois ; part retenue par partie ; écart permis avec la vraie date
const MAL = new Set(['seisme', 'crue', 'typhon', 'volcan', 'secheresse', 'froid', 'peste', 'feu']);
const IMG = { seisme: 'refugies', crue: 'refugies', typhon: 'refugies', volcan: 'refugies', peste: 'epidemie', secheresse: 'grenier', plante: 'grenier', froid: 'grain', feu: 'incendie', revolte: 'brigands', guerre: 'frontiere', trone: 'querelle', culte: 'peuple', reforme: 'peuple', savoir: 'savant', art: 'fete', commerce: 'foire', mine: 'travaux', ouvrage: 'travaux', decouverte: 'academie', ambassade: 'cadeau', pirates: 'canonniere' };
const hasard = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 13), 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const km = (a, b) => 111 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180));
const sg = (n) => (n > 0 ? '+' : '−') + Math.abs(n).toLocaleString('fr-FR');
const c100 = (v) => clamp(v, 0, 100), ENTIERS = new Set(['t', 'urb', 'mur', 'rev', 'inf', 'mer', 'd']);

/** « p-12 c-10 mur g:gb>mc rel:a=b+5 » → liste d'effets */
const lire = (fx) => fx.split(' ').filter(Boolean).map((w) => {
  let m; if ((m = /^g:([\w/]+)>([\w/]+)$/.exec(w))) return { k: 'g', a: m[1].split('/'), b: m[2].split('/') }; if ((m = /^paix:([\w/]+)=([\w/]+)$/.exec(w))) return { k: 'paix', a: m[1].split('/'), b: m[2].split('/') };
  if ((m = /^rel:([\w/]+)=([\w/]+)([+-]\d+)$/.exec(w))) return { k: 'rel', a: m[1].split('/'), b: m[2].split('/'), n: Number(m[3]) }; if (w === 'mur') return { k: 'mur', n: -1 }; m = /^([a-zA-Z]+)([+-][\d.]+)$/.exec(w); return m ? { k: m[1], n: Number(m[2]) } : { k: '?', w };
});
export const EVTS = HISTOIRE.map((h, id) => { const lieu = /^-?[\d.]+,/.test(h.ou) ? h.ou.split(',').map(Number) : null; return { ...h, id, lieu: lieu && { lat: lieu[0], lon: lieu[1], r: lieu[2] }, qui: lieu ? null : h.ou.split('/'), L: lire(h.fx) }; });
/** Ce qui dure : [nature, force par mois, années]. or : part des revenus du royaume ; viv : part de ce que mangent les lieux touchés ; c : contentement ; L : loyauté de la cour. */
const DURE = { plante: ['viv', 0.2, 12], commerce: ['or', 0.08, 10], mine: ['or', 0.1, 10], ouvrage: ['or', 0.05, 10], decouverte: ['or', 0.04, 6], reforme: ['c', 0.35, 6], culte: ['c', 0.3, 6], art: ['c', 0.3, 4], ambassade: ['or', 0.03, 5], pirates: ['or', -0.07, 4], trone: ['L', 0.5, 3], mal: ['or', -0.07, 4], peste: ['or', -0.09, 4] };
const SIGNE = { reforme: 'c', culte: 'c', trone: 'L', commerce: 'o', mine: 'o' };
/** L'effet durable d'un événement, ou null. part : 1 entier, moins si l'on a agi contre (malheur) ou rien fait (aubaine). */
export const durable = (E, part = 1) => { const D = DURE[E.fam] || (MAL.has(E.fam) ? DURE.mal : null); if (!D || !(part > 0)) return null; const q = SIGNE[E.fam], e = q && E.L.find((x) => x.k === q); return { k: D[0], n: D[1] * (e && e.n < 0 ? -1 : 1), ans: Math.max(1, Math.round(D[2] * part)) }; };
const DIT = { or: (n) => `revenus ${sg(Math.round(100 * n))} %`, viv: (n) => `récoltes ${sg(Math.round(100 * n))} %`, c: (n) => `contentement ${n > 0 ? 'en hausse' : 'en baisse'} chaque mois`, L: (n) => `loyauté de la cour ${n > 0 ? 'en hausse' : 'en baisse'} chaque mois` };
export const direDurable = (D) => (D ? `${DIT[D.k](D.n)} pendant ${D.ans} an${D.ans > 1 ? 's' : ''}` : '');
const gene = (e) => (['rev', 'd'].includes(e.k) ? true : e.n < 0);
/** Le même événement, adouci ou renforcé : mal et bien multiplient ce qui nuit et ce qui sert ; ce qui se compte à l'unité ne change pas, sauf à zéro. */
const regler = (L, mal, bien = 1) => L.map((e) => { if (e.n == null) return e; const x = gene(e) ? mal : bien, n = ENTIERS.has(e.k) ? (e.k === 'rev' || e.k === 'd' ? Math.round(e.n * x) : x < 0.5 ? 0 : e.n) : e.k === 'o' ? Math.round(e.n * x * 10) / 10 : Math.round(e.n * x); return { ...e, n }; }).filter((e) => e.n !== 0);
/** Deux fois la même chose dans une réponse : on additionne. */
const unir = (L) => L.reduce((R, e) => { const q = e.n != null && !e.a && R.find((x) => x.k === e.k); if (q) q.n += e.n; else R.push({ ...e }); return R; }, []).filter((e) => e.n !== 0);
const sans = (L, k) => L.filter((e) => e.k !== k);

// Les choix, par genre d'affaire : [libellé, ce que devient l'événement, payant ?]. Le dernier s'applique sans réponse.
const GENRES = {
  mal: { m: 1.2, ch: [['Envoyer des secours', (L) => [...regler(L, 0.4), { k: 'rep', n: 2 }], 1, 0.25], ['Laisser les gens se débrouiller', (L) => L, 0, 1]] },
  rev: { m: 1.5, ch: [['Négocier avec les chefs', (L) => regler(sans(L, 'rev'), 0.5), 1], ['Envoyer la troupe', (L) => [...regler(L, 1).map((e) => (e.k === 'rev' ? { ...e, n: Math.floor(e.n / 2) } : e)).filter((e) => e.n !== 0), { k: 'p', n: -3 }, { k: 'm', n: -5 }]], ['Attendre que cela passe', (L) => L]] },
  bien: { m: 1.5, ch: [['Y mettre de l’or', (L) => [...regler(L, 0.6, 1.5), { k: 'c', n: 3 }], 1, 1], ['Laisser faire', (L) => regler(L, 1, 0.8), 0, 0.4]] },
  dur: { m: 1.1, ch: [['Apaiser les esprits', (L) => regler(L, 0.45), 1, 0.35], ['Laisser faire', (L) => L, 0, 1]] },
  att: { m: 0, ch: [['Déclarer la guerre', (L) => L], ['Garder la paix', (L) => [{ k: 'rep', n: 2 }, { k: 'L', n: -3 }]]] },
  def: { m: 3, ch: [['Payer pour éviter la guerre', (L) => regler(sans(L, 'g'), 0.5), 1], ['Se préparer', (L) => [...L, { k: 'inf', n: 2 }]], ['Attendre', (L) => L]] },
};
for (const [q, G] of Object.entries(GENRES)) ASKS[`hist_${q}`] = {
  w: 0, m: G.m, hist: true, img: (a) => IMG[EVTS[a.h].fam], make: () => null, title: (a) => EVTS[a.h].titre, text: (a, g) => `${EVTS[a.h].texte} ${g.histPied(EVTS[a.h], a.S)}`,
  ch: G.ch.map(([n, h, pay, part = 0]) => [n, (L) => unir(h(L)), pay, part]).map(([n, f, pay, part]) => [n, (g, a) => [g.histDire(EVTS[a.h], f(EVTS[a.h].L), a.S), direDurable(durable(EVTS[a.h], part))].filter(Boolean).join(' ; '), (g, a) => { const N = []; g.histAppliquer(EVTS[a.h], f(EVTS[a.h].L), a.S, N); g.histDurer(EVTS[a.h], part, a.S); return g.histRecit(N); }, pay || 0]),
};

export const evtDe = (h) => (typeof h === 'string' ? tournantDe(h) : EVTS[h]);
export const histoire = {
  /** Ce qu'une réponse a changé pour le joueur, en une phrase. */
  histRecit(N) { const me = this.player; return N.filter((n) => n.lost === me || n.p?.includes(me)).map((n) => n.text).join(' · ') || null; },
  histPied(E, S) { return `(${E.lieu && S ? `${S.name}. ` : ''}Dans l’histoire : ${E.an}.)`; },
  vivant(L) { return L.find((q) => this.polities[q]?.alive) || null; },
  /** La ville où cela se passe, ou null si l'événement n'a pas de sens dans cette partie. */
  histLieu(E) {
    if (E.qui) { const q = this.vivant(E.qui), c = q && this.capitalOf(q); return c == null ? null : this.sites[c]; }
    let b = null, d = Math.max(150, E.lieu.r * 0.7); for (const s of this.sites) if (s.kind === 'ville' && s.owner) { const k = km(s, E.lieu); if (k < d) { d = k; b = s; } } return b;
  },
  /** Les lieux touchés : autour du point, ou tout le royaume. */
  histZone(E, S) { return this.sites.filter((s) => s.kind !== 'mer' && s.kind !== 'pont' && s.owner && !this.cachee(s) && (E.lieu ? km(s, E.lieu) <= E.lieu.r || s === S : s.owner === S.owner)); },
  histDans(E) { return hasard(`${this.seed}|h${E.id}`) < HIST.part; },
  histPeut(E) {
    if (this.histVus.has(E.id) || Math.abs(this.date.year - E.an) > (E.lieu ? HIST.lieu : HIST.royaume) || !this.histDans(E)) return null; const S = this.histLieu(E); if (!S) return null;
    for (const e of E.L) {
      if (e.k === 'g') { const a = this.vivant(e.a), b = this.vivant(e.b); if (!a || !b || this.canDeclare(a, b) || (this.pair(a, b).truce || 0) > 0 || this.pair(a, b).rel > 60) return null; }
      else if (e.k === 'paix') { const a = this.vivant(e.a), b = this.vivant(e.b); if (!a || !b) return null; } else if (e.k === 'rel' && (!this.vivant(e.a) || !this.vivant(e.b) || this.vivant(e.a) === this.vivant(e.b))) return null;
      else if (e.k === 'rev' && this.countOwned(S.owner) < 5) return null; else if (e.k === 'mer' && e.n > 0 && !this.sites.some((s) => s.owner === S.owner && s.lv.port > 0)) return null;
    } return S;
  },
  /** Une fois par mois : parfois, l'Histoire s'invite. */
  histMois(notes) {
    this.histVus ||= new Set((this.chron || []).map((c) => c.h)); this.histSuites(); if (this.t < HIST.debut || this.rand() > HIST.chance) return; const me = this.player, vois = new Set(this.neighborsOf(me)), L = [];
    for (const E of EVTS) { const S = this.histPeut(E); if (!S) continue; const Q = new Set([S.owner]); for (const e of E.L) if (e.a) { Q.add(this.vivant(e.a)); Q.add(this.vivant(e.b)); } L.push([E, S, (Q.has(me) ? 3.5 : [...Q].some((q) => vois.has(q)) ? 1.8 : 1) * this.histTerrain(E, S)]); }
    if (!L.length) return; let v = this.rand() * L.reduce((a, x) => a + x[2], 0), i = 0; while (i < L.length - 1 && (v -= L[i][2]) > 0) i++; this.histArrive(L[i][0], L[i][1], notes);
  },
  /** La situation pousse ou freine : on se révolte où l'on est malheureux, la peste aime les grands ports, les savants les villes instruites. De 0,15 à 3. */
  histTerrain(E, S) {
    const p = this.polities[S.owner], c = S.content, cour = () => { const L = this.courtOf(S.owner); return L.length ? L.reduce((a, x) => a + x.loy, 0) / L.length : 50; }, x = { revolte: () => (c < 35 ? 3 : c < 50 ? 1.6 : c < 65 ? 0.6 : 0.2) * (this.garrisonUnits(S).length > 2 ? 0.7 : 1), trone: () => (cour() < 45 ? 2 : cour() > 70 ? 0.4 : 1), peste: () => (S.pop > 3000 ? 1.7 : S.pop < 800 ? 0.5 : 1) * (S.lv.port > 1 ? 1.3 : 1), secheresse: () => (S.canal || S.aqua ? 0.5 : S.foodNet < 0 ? 1.8 : 1), commerce: () => (S.lv.port > 1 || S.lv.urb > 2 ? 1.6 : 0.6), savoir: () => (S.lv.rel > 1 || S.lv.urb > 2 ? 1.6 : 0.6), art: () => (c > 55 ? 1.5 : 0.6), ouvrage: () => (p.gold > 800 ? 1.5 : 0.4), reforme: () => (c < 45 ? 1.4 : 1), guerre: () => ((p.weary || 0) > 60 ? 0.5 : 1.1), ambassade: () => (this.warsOf(S.owner).length > 1 ? 0.5 : 1.2), pirates: () => (S.lv.port > 0 ? 1.4 : 0.5) }[E.fam];
    return clamp(x ? x() : 1, 0.15, 3);
  },
  histArrive(E, S, notes) {
    const me = this.player, gu = E.L.find((e) => e.k === 'g'), a = gu && this.vivant(gu.a), b = gu && this.vivant(gu.b), plus = E.L.reduce((n, e) => n + (e.n == null ? 0 : gene(e) ? -1 : 1), 0);
    (this.histVus ||= new Set()).add(E.id); (this.chron ||= []).push({ h: E.id, t: this.t, s: S.index }); let q = null;
    if (a === me) q = 'att'; else if (b === me) q = 'def'; else if (S.owner === me) q = E.L.some((e) => e.k === 'rev') ? 'rev' : MAL.has(E.fam) ? 'mal' : plus > 0 ? 'bien' : 'dur';
    const ici = b === me && S.owner !== me ? this.sites[this.capitalOf(me)] : a === me && S.owner !== me ? this.sites[this.capitalOf(me)] : S;
    if (q && (this.polities[me].askMode ?? 2) && this.asks.length < 4 && ici) { const k = `hist_${q}`; this.asks.push({ id: this.newId('a'), k, t: this.t, s: ici.index, h: E.id, c: ASKS[k].m ? this.askCost(ASKS[k].m) : 0 }); return; }
    const L = a === me ? sans(E.L, 'g') : E.L, chez = this.histZone(E, S).find((s) => s.owner === me); this.histAppliquer(E, L, S, notes); this.histDurer(E, 1, S); notes.push({ type: 'diplo', hist: 1, site: (chez || S).index, text: `${E.titre}. ${E.texte} (${S.name}${S.owner && !E.qui ? `, ${this.polityName(S.owner)}` : ''})` });
  },
  histDurer(E, part, S) { const D = durable(E, part); if (D && S.owner) (this.suites ||= []).push({ h: E.id, s: S.index, o: S.owner, k: D.k, n: D.n, fin: this.t + 12 * D.ans }); },
  /** Chaque mois, ce que les événements passés changent encore. */
  histSuites() {
    this.suites = (this.suites || []).filter((x) => x.fin > this.t && this.polities[x.o]?.alive); for (const x of this.suites) {
      const p = this.polities[x.o], E = evtDe(x.h), S = this.sites[x.s]; if (!E || !S) continue; if (x.k === 'or') p.gold = Math.max(0, p.gold + x.n * Math.max(40, p.income || 0)); else if (x.k === 'L') { for (const c of this.courtOf(x.o)) c.loy = c100(c.loy + x.n); }
      else for (const s of this.histZone(E, S)) { if (x.k === 'c') s.content = c100(s.content + x.n); else { s.food += x.n * s.pop / 130; if (x.n > 0 && s.food > 0) s.pop *= 1.0008; } }
    } for (const s of this.sites) if (!Number.isInteger(s.pop)) s.pop = Math.round(s.pop + (this.rand() < 0.5 ? 0.2 : -0.2));
  },
  /** Ce qui dure encore dans votre royaume : [titre, effet, mois restants]. */
  histEnCours(pid = this.player) { return (this.suites || []).filter((x) => x.o === pid && x.fin > this.t).map((x) => ({ h: x.h, s: x.s, t: evtDe(x.h)?.titre, d: DIT[x.k](x.n), m: x.fin - this.t })); },
  /** Ce que cela va changer, en clair. */
  histDire(E, L, S) {
    const Z = S ? this.histZone(E, S).filter((s) => s.owner === this.player).length : 0, rev = this.histMois1(S?.owner), T = [], ou = Z > 1 ? ` (${Z} lieux)` : '';
    const W = { p: (n) => `population ${sg(n)} %${ou}`, c: (n) => `contentement ${sg(n)}${ou}`, f: (n) => `vivres ${sg(n)} mois${ou}`, t: (n) => `technologie ${sg(n)} à ${S?.name}`, q: (n) => `prospérité ${sg(n)}`, d: (n) => `disette ${n} mois`, mur: (n) => (n > 0 ? 'remparts ou fort renforcés' : 'bâtiments abîmés'), urb: () => `centre urbain agrandi à ${S?.name}`, rev: (n) => `${n} lieu${n > 1 ? 'x' : ''} peu${n > 1 ? 'vent' : 't'} faire sécession`, o: (n) => `${sg(Math.round(n * rev))} or`, rep: (n) => `réputation ${sg(n)}`, L: (n) => `loyauté de la cour ${sg(n)}`, m: (n) => `moral des armées ${sg(n)}`, inf: (n) => `${sg(n)} unité${n > 1 ? 's' : ''}`, mer: (n) => `${sg(n)} navire${n > 1 ? 's' : ''}`, col: (n) => `${sg(n)} colons volontaires`, g: (n, e) => `guerre : ${this.polityName(this.vivant(e.a))} contre ${this.polityName(this.vivant(e.b))}`, paix: (n, e) => `paix entre ${this.polityName(this.vivant(e.a))} et ${this.polityName(this.vivant(e.b))}`, rel: (n, e) => { const a = this.vivant(e.a), b = this.vivant(e.b), x = a === this.player ? b : a; return x ? `relations ${sg(n)} avec ${this.polityName(x)}` : ''; } };
    for (const e of L) { const t = W[e.k]?.(e.n, e); if (t) T.push(t); } return T.join(', ') || 'rien ne change';
  },
  histMois1(pid) { const p = this.polities[pid]; return p ? clamp(Math.round(p.income || 0), 60, 1500) : 60; },
  histAppliquer(E, L, S, notes) {
    const Z = this.histZone(E, S), O = S.owner, p = this.polities[O], V = Z.filter((s) => s.kind === 'ville'); if (!p) return;
    for (const { k, n, a, b } of L) {
      if (k === 'p') for (const s of Z) { if (n > 0) this.addPeople(s, s.culture, s.pop * n / 100); else s.pop = Math.max(20, Math.round(s.pop * (1 + n / 100))); }
      else if (k === 'c') for (const s of Z) s.content = c100(s.content + n); else if (k === 'f') for (const s of Z) s.food = Math.max(-s.pop / 20, s.food + n * s.pop / 130);
      else if (k === 't') S.tech = clamp(S.tech + n, 1, 50); else if (k === 'q') for (const s of Z) for (const q of s.qs || []) q.p = c100(q.p + n);
      else if (k === 'd') { const r = S.region; this.dry ||= {}; this.dry[r] = Math.max(this.dry[r] || 0, this.t + n); (this.dryLast ||= {})[r] = this.t; }
      else if (k === 'mur' && n > 0) { if (S.lv.def > 0 && S.wall < 3) S.wall++; else if (S.lv.def < 3) S.lv.def++; }
      else if (k === 'mur') for (const s of [...V].sort((x, y) => (y === S) - (x === S) || y.pop - x.pop).slice(0, 2)) { if (s.wall > 0) s.wall--; else if (s.lv.urb > 1) s.lv.urb--; else if (s.lv.def > 0) s.lv.def--; }
      else if (k === 'urb') { if (S.lv.urb < 5) S.lv.urb++; }
      else if (k === 'rev') {
        const cap = p.capital, max = Math.min(n, Math.floor(this.countOwned(O) / 4)), C = Z.filter((s) => s.owner === O && s.index !== cap && !s.siege).sort((x, y) => x.content - y.content || km(y, this.sites[cap] || y) - km(x, this.sites[cap] || x)).slice(0, max);
        for (const s of C) { this.giveSite(s, null, { how: 'set', mood: 60 }); } if (C.length && (O === this.player || this.neighborsOf(this.player).includes(O))) notes.push({ type: 'revolt', site: C[0].index, p: [O], lost: O, text: `${E.titre} : ${C.map((s) => s.name).join(', ')} ${C.length > 1 ? 'font' : 'fait'} sécession` });
      } else if (k === 'o') p.gold = Math.max(0, p.gold + Math.round(n * this.histMois1(O))); else if (k === 'rep') p.rep = c100((p.rep || 0) + n); else if (k === 'L') { for (const x of this.courtOf(O)) x.loy = c100(x.loy + n); }
      else if (k === 'm') { for (const f of this.forces.values()) if (f.owner === O) f.morale = c100(f.morale + n); } else if (k === 'col') p.col = (p.col || 0) + n;
      else if (k === 'inf') { for (let i = 0; i < n; i++) this.makeUnit(O, 'inf', this.sites[this.capitalOf(O)] || S, { cult: POLITIES[O].culture }); }
      else if (k === 'mer') { const q = V.filter((s) => s.owner === O && s.lv.port > 0)[0] || this.sites.filter((s) => s.owner === O && s.lv.port > 0).sort((x, y) => y.lv.port - x.lv.port)[0]; if (q) for (let i = 0; i < n; i++) this.makeUnit(O, 'ship', q); }
      else if (k === 'g') { const x = this.vivant(a), y = this.vivant(b); if (x && y && !this.canDeclare(x, y)) this.declareWar(x, y, notes); }
      else if (k === 'paix') { const x = this.vivant(a), y = this.vivant(b); if (x && y && this.atWar(x, y)) this.makePeace(x, y, 0, notes); }
      else if (k === 'rel') { const x = this.vivant(a), y = this.vivant(b); if (x && y && x !== y) { const P = this.pair(x, y); P.rel = clamp(P.rel + n, -100, 100); } }
    } this.dirty = true; this._ov++;
  },
};
