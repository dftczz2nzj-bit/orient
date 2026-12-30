// Logistique : combien de temps il faut pour aller d'un point à tous les autres, par les routes, les fleuves et la mer, et ce qui raccourcirait le plus ces trajets.
// Mêmes vitesses que les armées du jeu (relief, état des routes, relais, météo) ; les pertes et l'encombrement n'y entrent pas.
import { CLASSES } from '../data/troops.js';
import { RELAY_MUL } from '../data/slots.js';
import { weatherOfSite, edgeClosed } from '../climat.js';
import { ROAD } from './routes.js';
import { Heap } from './campaign.js';
import { KM } from './util.js';
import { LIEN, VILLE } from './implantations.js';
import { CANAL, ISTHMES } from './canaux.js';
import { FLUVIAL, QUAI } from './fleuves.js';
import { RIVERS } from '../data/relief.js';
import { project } from '../geo.js';
import { isLandAt } from '../terrain.js';
import { eauDite } from '../lacs.js';
import { MARCHAND } from './trade.js';

const cle = (a, b) => Math.min(a, b) * 4096 + Math.max(a, b);
export const ARMES = { inf: 'À pied', cav: 'À cheval', art: 'Canons', mar: 'Marchands' };

const d2 = ([la, lo], q) => (la - q.lat) ** 2 + (lo - q.lon) ** 2;
let essais = 0;
const IDEES = 550;   // ce que les ingénieurs cherchent d'eux-mêmes ; à la main, aucune limite
export const logistique = {
  /** Météo d'un lieu : lenteur du mois m, ou de l'année moyenne si m est null. */
  logiMeteo(m) {
    const C = (this._lm ||= new Map()), k = `${m}|${this.sites.length}`; let v = C.get(k); if (v) return v;
    const L = m == null ? [...Array(12).keys()] : [m]; v = this.sites.map((s) => { let t = 0, e = 0; for (const x of L) { const w = weatherOfSite(s, x); t += 1 / w.speed; e += 1 / w.sea; } return [t / L.length, e / L.length]; });
    if (C.size > 20) C.clear(); C.set(k, v); return v;
  },
  /**
   * Mois de voyage de `de` (un ou plusieurs lieux) vers tous les autres.
   * o : { arme: inf|cav|art, ou mar pour les marchands (leurs allures à eux, voir `tempsMarchand`), max: s'arrêter à tant de mois, eau: fleuves, mer: traversées, mois: null = année moyenne }.
   * plus : { route: Map(clé → niveau), relais: Map(lieu → niveau), quais: [lieux], arcs: [[u, v, mois, via]], mer: [[a, b, km]] } pour essayer un ouvrage.
   * Renvoie { T, prev, via } ; les lieux + n sont « en mer devant ce port ».
   */
  logiDe(de, o = {}, plus = {}, pid = this.player) {
    const S = this.sites, n = S.length, arme = o.arme || 'inf', mar = arme === 'mar', V = mar ? MARCHAND.allure : CLASSES[arme].speed, mois = o.mois ?? null, W = mar ? null : this.logiMeteo(mois), lent = (u, v, k) => (mar ? 1 : (W[u][k] + W[v][k]) / 2), fin = o.max ?? Infinity, T = new Float64Array(2 * n).fill(Infinity), prev = new Int32Array(2 * n).fill(-1), via = new Uint8Array(2 * n), H = new Heap(), entre = new Map();
    const ok = (q) => { let v = entre.get(q); if (v === undefined) entre.set(q, v = !!(mar ? this.canTrade(pid, q) : this.canEnter(pid, q))); return v; }, port = (s) => s.coastal && s.lv.port > 0 && s.owner && (mar ? ok(s.owner) : s.owner === pid || this.friendly(pid, s.owner)), sea = o.mer ? this.seaNet() : null, loin = o.mer && this.oceanCapable(pid);
    const terre = (u, v, km, l) => { const a = S[u], b = S[v], r = plus.relais?.get(u) ?? (a.relais && a.owner && (mar || a.owner === pid || this.friendly(pid, a.owner)) ? a.relais : 0); return km * (this.isRough(a) || this.isRough(b) ? 1.5 : 1) * ROAD[l].k * (arme === 'art' ? ROAD[l].gun : 1) / (mar ? Math.sqrt(RELAY_MUL[r]) : RELAY_MUL[r]) / V * lent(u, v, 0); };
    const go = (u, v, t, w) => { if (t < T[v]) { T[v] = t; prev[v] = u; via[v] = w; H.push(t, v); } };
    const q0 = (plus.quais || []).map((i) => S[i].quai), arcs = new Map(); for (const i of plus.quais || []) S[i].quai ||= true;
    const so = this._socle; for (const [u, v, t, w] of so && so.arcs !== plus.arcs ? [...(plus.arcs || []), ...so.arcs] : plus.arcs || []) for (const [x, y] of [[u, v], [v, u]]) (arcs.get(x) || arcs.set(x, []).get(x)).push([y, t, w]);
    try {
      for (const i of de) { T[i] = 0; H.push(0, i); }
      while (H.size) {
        const [t, u] = H.pop(); if (t > T[u]) continue; if (t > fin) break; const at = u % n;
        if (u < n) {
          for (const e of this.adj[at]) { if (e.kind !== 'land' || !ok(S[e.to].owner) || (mois != null && edgeClosed(S[at], S[e.to], mois))) continue; go(u, e.to, t + terre(at, e.to, e.km, plus.route?.get(cle(at, e.to)) ?? e.rl ?? 1) * (mar ? 1 - 0.3 * (e.vk || 0) : 1), 1); }
if (arcs.size) for (const [v, x, w] of arcs.get(at) || []) if (ok(S[v].owner)) go(u, v, t + x, w);
          if (o.eau) for (const e of this.riverNbrs(pid, at, mar)) go(u, e.to, t + (mar ? this.fretFluvial(e) : e.len) / V * lent(at, e.to, 0), 2);
          if (sea && port(S[at])) go(u, u + n, t + (mar ? MARCHAND.port / V : 0), 3);
        } else {
          for (const e of sea[at]) if (!e.ocean || loin) go(u, e.to + n, t + (mar ? e.km * MARCHAND.mer / V : e.km / CLASSES.ship.speed) * lent(at, e.to, 1), 3);
          for (const [a, b, km] of so && so.mer !== plus.mer ? [...(plus.mer || []), ...so.mer] : plus.mer || []) if (at === a || at === b) go(u, (at === a ? b : a) + n, t + (mar ? km * MARCHAND.mer : km / CLASSES.ship.speed * V) / V, 3);
          if (port(S[at])) go(u, at, t + (mar ? MARCHAND.port / V : 0), 3);
        }
      }
    } finally { (plus.quais || []).forEach((i, k) => { S[i].quai = q0[k]; }); }
    return { T, prev, via, n };
  },
  /** Les étapes jusqu'à un lieu : [{ u, v, t, via }] ; via : 1 route, 2 fleuve, 3 mer (une traversée = une étape). */
  logiPas(L, i) {
    const P = []; if (!(L.T[i] < Infinity)) return P; for (let v = i; L.prev[v] >= 0; v = L.prev[v]) P.unshift({ u: L.prev[v], v, t: L.T[v] - L.T[L.prev[v]], via: L.via[v] }); return P;
  },
  logiEtapes(L, i) {
    const n = L.n, E = []; for (const p of this.logiPas(L, i)) { const u = p.u % n, v = p.v % n, d = E[E.length - 1]; if (p.via === 3 && d?.via === 3) { d.v = v; d.t += p.t; } else E.push({ u, v, t: p.t, via: p.via }); } return E.filter((e) => e.u !== e.v);
  },
  /** Vos lieux, et le bilan des trajets : moyenne, le plus loin, ceux hors d'atteinte. */
  logiBilan(L, pid = this.player) {
    const M = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer'), A = M.filter((s) => L.T[s.index] < Infinity), loin = [...A].sort((a, b) => L.T[b.index] - L.T[a.index]);
    return { n: M.length, moy: A.length ? A.reduce((a, s) => a + L.T[s.index], 0) / A.length : 0, loin, hors: M.filter((s) => !(L.T[s.index] < Infinity)) };
  },
  /** Le niveau d'une route neuve entre deux lieux (même règle que `initRoads`). */
  logiNeuve(a, b) { const t = Math.min(a.tier || 3, b.tier || 3); return Math.max(0, (t <= 2 ? 2 : 1) - (this.isRough(a) || this.isRough(b) ? 1 : 0)); },
  /**
   * Tous les ouvrages possibles, chacun avec les raccourcis qu'il ouvre ([lieu, lieu, mois, via]) : grands chantiers (canaux, fleuves aménagés, cités fluviales, isthmes, itinéraires entiers) et petits travaux (routes neuves, tronçons, relais, embarcadères).
   * villes : là où l'on cherche des liaisons neuves ; poids(i) : ce qui passe par un lieu ; chemins : listes de tronçons à refaire d'un bloc.
   */
  logiOuvrages(o, { villes, poids, chemins = [], pid = this.player }) {
    const S = this.sites, mar = o.arme === 'mar', V = mar ? MARCHAND.allure : CLASSES[o.arme || 'inf'].speed, W = mar ? null : this.logiMeteo(o.mois ?? null), C = [], n = (i) => S[i].name, d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM, mien = (s) => this.aMoi(s, pid) && !s.siege;
    const lent = (u, v) => (mar ? 1 : (W[u][0] + W[v][0]) / 2), relais = (i) => { const k = RELAY_MUL[S[i].relais || 0]; return mar ? Math.sqrt(k) : k; };
    const tT = (u, v, km, l) => km * (this.isRough(S[u]) || this.isRough(S[v]) ? 1.5 : 1) * ROAD[l].k * (o.arme === 'art' ? ROAD[l].gun : 1) / (relais(u) + relais(v)) * 2 / V * lent(u, v), tE = (u, v, x) => (mar ? this.fretFluvial({ km: x.aval + x.amont + x.can }) : Math.max(1, x.aval / FLUVIAL.aval + x.amont / FLUVIAL.amont + x.can / CANAL.vitesse)) * this.halage(u, v, x.aval + x.amont + x.can, mar) / V * lent(u, v);
    // tronçons et itinéraires entiers
    const haut = (r) => r.l < this.roadMax(r) && !this.roadWhy(r, pid);
    for (const r of this.myRoads(pid)) if (haut(r)) C.push({ k: 'route', sorte: 'route', q: { L: [[r.a, r.b]] }, i: r.a, plus: { route: new Map([[cle(r.a, r.b), r.l + 1]]) }, arcs: [[r.a, r.b, tT(r.a, r.b, r.km, r.l + 1), 1]], nom: `${n(r.a)} – ${n(r.b)} : ${ROAD[r.l + 1].name.toLowerCase()}`, vue: [r.a, r.b] });
    for (const { L, a, b } of chemins) { const R = L.filter(haut); if (R.length < 3) continue; C.push({ k: 'route', sorte: 'itineraire', grand: 1, q: { L: R.map((r) => [r.a, r.b]), nom: `Grande voie ${n(a)} – ${n(b)}` }, i: a, plus: { route: new Map(R.map((r) => [cle(r.a, r.b), r.l + 1])) }, arcs: R.map((r) => [r.a, r.b, tT(r.a, r.b, r.km, r.l + 1), 1]), nom: `Grande voie ${n(a)} – ${n(b)}`, sub: `${R.length} tronçons refaits d’un niveau`, vue: [a, b], voie: R.map((r) => [r.a, r.b]) }); }
    // relais et embarcadères
    for (const s of S) {
      if (!mien(s)) continue; const i = s.index, l = s.relais || 0;
      if (l < 3 && poids(i) > 0) C.push({ k: 'lot', sorte: 'relais', q: { L: [[i, 'relais']] }, i, plus: { relais: new Map([[i, l + 1]]) }, arcs: this.adj[i].filter((e) => e.kind === 'land').map((e) => [i, e.to, tT(i, e.to, e.km, e.rl ?? 1) * (mar ? Math.sqrt(RELAY_MUL[l] / RELAY_MUL[l + 1]) : RELAY_MUL[l] / RELAY_MUL[l + 1]), 1]), nom: `Relais d’étape ${['', 'I', 'II', 'III'][l + 1]} à ${s.name}`, vue: [i] });
      if (o.eau && !this.hasQuai(i) && this.riverOf(i)) { const Q = [...this.riverFrom(i)].filter(([j]) => this.hasQuai(j)).sort((a, b) => a[1].line.length - b[1].line.length).slice(0, 6); if (Q.length) C.push({ k: 'lot', sorte: 'quai', q: { L: [[i, 'quai']] }, i, plus: { quais: [i] }, arcs: Q.map(([j, x]) => [i, j, tE(i, j, x), 2]), nom: `Embarcadère à ${s.name}`, vue: [i] }); }
      const h = o.eau && this.hasQuai(i) ? this.quaiLv(i) : 0; if (h && h < 3 && this.effTech(s) >= QUAI.tech[h + 1]) { const Q = [...this.riverFrom(i)].filter(([j]) => this.hasQuai(j)).sort((a, b) => a[1].line.length - b[1].line.length).slice(0, 5); if (Q.length) C.push({ k: 'lot', sorte: 'quai', q: { L: [[i, 'quai']] }, i, plus: { halte: [[i, h + 1]] }, arcs: Q.map(([j, x]) => [i, j, tE(i, j, x) * (1 + QUAI.mul[h] / QUAI.mul[h + 1]) / 2, 2]), nom: `${QUAI.nom[h + 1]} à ${s.name}`, sub: `embarcadère ${['', 'I', 'II', 'III'][h + 1]}`, vue: [i] }); }
    }
    // liaisons neuves entre deux de vos villes que le réseau relie mal : une route, ou un canal
    const P = villes.map((i) => S[i]).filter(mien);
    for (const a of P) {
      const pr = P.filter((b) => b.index !== a.index && d(a, b) <= IDEES); if (!pr.length) continue; const L = this.logiDe([a.index], { ...o, max: 1500 / V }, {}, pid);
      for (const b of pr) {
        const km = d(a, b), vieux = L.T[b.index]; if (a.index < b.index && km <= IDEES) { const t = tT(a.index, b.index, km, this.logiNeuve(a, b)); if (vieux > t * 1.25) C.push({ k: 'lien', sorte: 'lien', q: { i: a.index, j: b.index }, i: a.index, arcs: [[a.index, b.index, t, 1]], nom: `Route neuve ${a.name} – ${b.name}`, vue: [a.index, b.index] }); }
        if (o.eau && km > 25 && !(this.riverOf(a.index) && this.riverOf(a.index) === this.riverOf(b.index)) && (this.riverOf(a.index) || a.lv.port > 0) && (a.index < b.index || !(this.riverOf(b.index) || b.lv.port > 0))) { const t = tE(a.index, b.index, { aval: 0, amont: 0, can: km }); if (vieux > t * 1.15) C.push({ k: 'canal', sorte: 'canal', grand: 1, q: { i: a.index, j: b.index }, i: a.index, plus: { quais: [a.index, b.index] }, arcs: [[a.index, b.index, t, 2]], nom: `Canal ${a.name} – ${b.name}`, sub: `${Math.round(km)} km${this.riverOf(a.index) && this.riverOf(b.index) && this.riverOf(a.index) !== this.riverOf(b.index) ? `, joint ${this.riverOf(a.index)} et ${this.riverOf(b.index)}` : ''}`, vue: [a.index, b.index] }); }
      }
    }
    if (o.eau) {
      // fleuves à rendre navigables : on refait vraiment le réseau d'eau pour l'essai, avec un embarcadère dans chacune de vos villes riveraines
      const vus = new Set();
      for (const r of RIVERS) {
        if (!r.name || vus.has(r.name)) continue; vus.add(r.name); if (!r.pts.some(([la, lo]) => { const [x, y] = project(la, lo); return P.some((s) => Math.abs(s.x - x) < 0.5 && Math.abs(s.y - y) < 0.5); })) continue;
        const F = this.fleuvePlan(r.name, null, pid); if (!F.brins || F.mere == null) continue; const rive = S.filter((s) => mien(s) && !this.isRough(s) && this.coursDe(s.index).includes(r.name)).map((s) => s.index); if (!rive.length) continue;
        const sans = rive.filter((i) => !this.hasQuai(i)); C.push({ k: 'fleuve', sorte: 'fleuve', grand: 1, q: { nom: r.name, vers: null }, i: rive[0], plus: { quais: sans }, eaux: { lit: r.name, brins: F.brins, vers: null }, arcs: rive.slice(1).map((j, k) => [rive[k], j, tE(rive[k], j, { aval: 0, amont: 0, can: d(S[rive[k]], S[j]) }), 2]), nom: `Rendre navigable : ${r.name}`, sub: `${Math.round(F.km)} km${sans.length ? `, puis ${sans.length} embarcadère${sans.length > 1 ? 's' : ''} (${sans.slice(0, 3).map(n).join(', ')}${sans.length > 3 ? '…' : ''})` : ''}`, vue: rive, fleuve: r.name });
      }
      // cités fluviales : tous les 80 km environ, le long des fleuves navigables qui traversent vos terres
      const R = this.riverNet(), pose = [], seul = o.seul ? R.P.reduce((a, q, x) => (d2(q, o.seul) < d2(R.P[a], o.seul) ? x : a), 0) : -1;
      for (let x = 0; x < R.P.length; x++) {
        const [la, lo] = R.P[x], [px, py] = project(la, lo), ici = { x: px, y: py }; if (seul >= 0 ? x !== seul : pose.some((q) => d(q, ici) < 80) || !P.some((s) => d(s, ici) < 120)) continue; const F = this.citePlan(la, lo, pid); if (!F.fleuve || F.mere == null) continue; pose.push(ici);
        const sol = (s) => [0.2, 0.35, 0.5, 0.65, 0.8].every((t) => isLandAt(la + (s.lat - la) * t, lo + (s.lon - lo) * t)), pr = S.filter((s) => s.kind !== 'mer' && s.index !== F.mere && d(s, ici) <= VILLE.routes && sol(s)).sort((a, b) => d(a, ici) - d(b, ici)).slice(0, 2), V2 = [S[F.mere], ...pr].map((s) => [s.index, tT(s.index, s.index, d(s, ici), this.logiNeuve(s, { tier: 4, lat: la, lon: lo }))]);
        const { dist } = this.riverDepuis(x), Q = []; for (const [m, l] of dist) for (const j of R.villes.get(m) || []) if (this.hasQuai(j)) Q.push([j, l.km, l]); Q.sort((a, b) => a[1] - b[1]);
        const A = []; for (const [v, t] of V2) { for (const [w, u] of V2) if (v < w) A.push([v, w, t + u, 1]); for (const [j, , l] of Q.slice(0, 8)) if (j !== v) A.push([v, j, t + tE(v, j, l), 2]); }
        if (A.length) C.push({ k: 'cite', sorte: 'cite', grand: 1, q: { lat: la, lon: lo }, i: F.mere, arcs: A, plus: {}, nom: `Cité fluviale sur ${eauDite(F.fleuve)}`, sub: `près de ${n(F.mere)}, une ville de plus`, vue: [F.mere], pt: [px, py] });
      }
    }
    if (o.mer) for (const [k, G] of Object.entries(ISTHMES)) { const a = this.byId.get(G.a), b = this.byId.get(G.b); if (mien(a) && mien(b)) C.push({ k: 'isthme', sorte: 'isthme', grand: 1, q: { k }, i: a.index, plus: { mer: [[a.index, b.index, G.km]] }, arcs: [[a.index, b.index, 0.6, 3]], nom: G.nom, sub: 'les navires passent d’une mer à l’autre', vue: [a.index, b.index] }); }
    if (o.seul) C.splice(0, C.length, ...C.filter((c) => c.k === 'cite'));
    for (const c of C) if (['lien', 'canal', 'cite'].includes(c.k)) c.plus = { ...c.plus, arcs: c.arcs };
    return C;
  },
  /** Distances par eau depuis un point du réseau fluvial : { dist: Map(nœud → { km, aval, amont, can }) }. */
  riverDepuis(x) {
    const R = this.riverNet(), dist = new Map([[x, { km: 0, aval: 0, amont: 0, can: 0 }]]), H = new Heap(); H.push(0, x);
    while (H.size) { const [k, u] = H.pop(), D = dist.get(u); if (k > D.km + 1e-6 || k > 900) continue; for (const [v, l] of R.adj[u]) { const km = D.km + l; if (km < (dist.get(v)?.km ?? Infinity)) { const c = R.cn.has(`${u}|${v}`), a = R.prof[v] < R.prof[u] && !R.lac.has(u) && !R.lac.has(v); dist.set(v, { km, aval: D.aval + (!c && a ? l : 0), amont: D.amont + (!c && !a ? l : 0), can: D.can + (c ? l : 0) }); H.push(km, v); } } }
    return { dist };
  },
  /** Fait fn() comme si l'ouvrage était achevé (eaux et embarcadères), puis remet tout en place. */
  commeSi(c, fn) {
    const S = this.sites, Q = c.plus?.quais || [], q0 = Q.map((i) => S[i].quai), rn = this._rn, v = this._cnV, L = this.canaux_; if (Q.length || c.eaux) this._rn = null; for (const i of Q) S[i].quai ||= true; const hl = [...(c.plus?.halte || [])].map(([i, l]) => { const v = S[i].quai; S[i].quai = l; return [i, v]; }); if (hl.length) this._rn = null;
    if (c.eaux) { this.canaux_ = [...(L || []), { ...c.eaux, reste: 0 }]; this._cnV = `essai ${++essais}`; }
    try { return fn(); } finally { for (const [i, v] of hl) S[i].quai = v; Q.forEach((i, k) => { S[i].quai = q0[k]; }); if (c.eaux) { this.canaux_ = L; this._cnV = v; } this._rn = rn; }
  },
  logiEssai(de, o, c, pid = this.player) { return this.commeSi(c, () => this.logiDe(de, o, c.plus, pid)); },
  /** Trie, élague et chiffre les ouvrages ; juge(c) → ce qu'il apporte vraiment, ou null. */
  logiChoix(C, juge, tri, pid = this.player, part = 1) {
    const S = this.sites, R = [], N = {}, pris = [], pres = (a, b) => Math.hypot(S[a].x - S[b].x, S[a].y - S[b].y) * KM < 160, MAXI = { canal: 9, lien: 8, cite: 8, fleuve: 7, quai: 7, relais: 8, route: 8, itineraire: 5, isthme: 2, port: 9 }, voisin = (c) => ['lien', 'canal'].includes(c.k) && pris.some(([k, a, b]) => k === c.k && ((pres(a, c.q.i) && pres(b, c.q.j)) || (pres(a, c.q.j) && pres(b, c.q.i))));
    C.sort((a, b) => b.est - a.est);
    for (const c of C) {
      if (!(c.est > 0) || (N[c.sorte] || 0) >= Math.ceil(MAXI[c.sorte] * part) || voisin(c)) continue; const Q = this.ouvragePlan(c.k, c.q, pid); if (!Q.ok && !/or insuffisant|technologie/i.test(Q.reason || '')) continue;
      N[c.sorte] = (N[c.sorte] || 0) + 1; if (['lien', 'canal'].includes(c.k)) pris.push([c.k, c.q.i, c.q.j]); const x = juge(c); if (x) R.push({ ...c, ...x, cost: Q.cost, months: Q.months, ok: Q.ok, why: Q.reason });
    }
    return R.sort((a, b) => b[tri] - a[tri]);
  },
  /**
   * Les ouvrages qui raccourcissent le plus les trajets depuis `de`, estimés puis vraiment essayés.
   * Renvoie [{ k, q, nom, sub, sorte, grand, gain (mois gagnés en moyenne), n (lieux rapprochés), max, cost, months }], les plus utiles d'abord.
   */
  logiIdees(de, o = {}, pid = this.player) {
    const S = this.sites, rn = this._rn; this._rn = new Map();
    try {
      const L = this.logiDe(de, o, {}, pid), n = L.n, B = this.logiBilan(L, pid), sert = new Float64Array(2 * n), M = [...B.loin, ...B.hors], total = Math.max(1, B.loin.length), T = (i) => Math.min(L.T[i], 40);
      for (const s of B.loin) for (let v = s.index; v >= 0; v = L.prev[v]) sert[v]++;
      const gros = S.filter((s) => this.aMoi(s, pid)).sort((a, b) => sert[b.index] - sert[a.index] || b.pop - a.pop), loin = gros.filter((s) => s.kind === 'ville' && (s.tier || 4) <= 2 && L.T[s.index] < Infinity).sort((a, b) => L.T[b.index] - L.T[a.index]).slice(0, 10);
      const chemins = de.length > 1 ? [] : loin.map((s) => ({ a: de[0], b: s.index, L: this.logiPas(L, s.index).filter((p) => p.via === 1).map((p) => this.roadAt(p.u, p.v)).filter(Boolean) }));
      const C = this.logiOuvrages(o, { villes: gros.slice(0, 160).map((s) => s.index), poids: (i) => sert[i] + sert[i + n], chemins, pid });
      for (const c of C) { c.est = 0; for (const [u, v, t] of c.arcs) { c.est += Math.max(0, T(v) - T(u) - t) * Math.max(1, sert[v]) + Math.max(0, T(u) - T(v) - t) * Math.max(1, sert[u]); } }
      return this.logiChoix(C, (c) => {
        const N = this.logiEssai(de, o, c, pid), L0 = c.k === 'canal' ? this.logiEssai(de, o, { plus: { quais: c.plus.quais } }, pid) : L; let g = 0, m = 0, max = 0; for (const s of M) { const a = L0.T[s.index], b = N.T[s.index]; if (!(b < Infinity)) continue; const x = a < Infinity ? a - b : 6; if (x > 1e-6) { g += x; if (x > 0.03) m++; if (x > max) max = x; } } return g / total > 0.002 ? { gain: g / total, n: m, max } : null;
      }, 'gain', pid);
    } finally { this._rn = rn; }
  },
  /**
   * Pour les marchands : les ouvrages qui rapporteraient le plus, par les péages des courants étrangers attirés et par vos ventes plus rapides.
   * Ceux qui viendraient de toute façon, en revoyant leur trajet, ne comptent pas. Renvoie en plus : or (gain mensuel estimé), n (courants étrangers attirés), miens.
   */
  logiAttraits(pid = this.player, seul = null) {   // un canal ne se vante pas de ce que feraient deux embarcadères
    const S = this.sites, o = { arme: 'mar', eau: true, mer: true, seul }, X = [], n = S.length, V = MARCHAND.allure, tr = (i) => (this.traffic?.get(i) || 0) + (this.seaTr?.get(i) || 0), d = (a, b) => Math.hypot(S[a].x - S[b].x, S[a].y - S[b].y) * KM, rn = this._rn; this._rn = new Map();
    try {
      for (const p of Object.values(this.polities)) if (p.alive && this.canTrade(p.id, pid)) for (const r of p.routes || []) if (!r.stop) X.push({ r, p: p.id, tm: this.tempsMarchand(r.path) / V, w: (r.g || 0) / (r.jam?.k || 1), deja: this.surPath(r.path), but: r.path[r.path.length - 1], chez: r.path.some((u) => u < n && S[u].owner === pid), taux: p.id === pid ? 0 : this.tollRate(pid, p.id) });
      const villes = S.filter((s) => this.aMoi(s, pid)).sort((a, b) => tr(b.index) - tr(a.index) || b.pop - a.pop).slice(0, 130).map((s) => s.index), att = (i, j, t) => X.reduce((a, x) => a + (x.r.g || 0) * Math.max(0, x.tm - (Math.min(d(x.r.a, i) + d(j, x.r.b), d(x.r.a, j) + d(i, x.r.b)) * 0.75 / V + t)), 0);
      const chemins = [...X].filter((x) => x.chez).sort((a, b) => (b.r.g || 0) - (a.r.g || 0)).slice(0, 12).map((x) => { const P = x.r.path.filter((u) => u < n && S[u].owner === pid); return { a: P[0], b: P[P.length - 1], L: this.pathRoads(x.r.path) }; });
      const C = this.logiOuvrages(o, { villes, poids: tr, chemins, pid });
      // ports et routes engorgés : ce qu'un agrandissement laisserait passer en plus
      const passe = (c) => { let or = 0; for (const x of X) { const j = x.r.jam; if (!j || !(j.k < 0.97)) continue; let k = 0; if (c.sorte === 'port' && j.p === c.i) k = (this.portCap(c.i) + 120) / this.portCap(c.i); else if (c.sorte === 'route' && j.r && cle(...j.r) === cle(...c.vue)) { const r = this.roadAt(...c.vue); k = ROAD[r.l + 1].cap / ROAD[r.l].cap; } if (k > 1) or += (Math.min(1, j.k * k) / j.k - 1) * (x.p === pid ? x.r.v || 0 : x.chez ? (x.r.g || 0) * x.taux : 0); } return or; };
      for (const s of S) if (s.owner === pid && s.lv.port > 0 && !s.siege && !seul && (this.portLoad?.get(s.index) || 0) > this.portCap(s.index)) C.push({ k: 'lot', sorte: 'port', q: { L: [[s.index, 'port']] }, i: s.index, plus: {}, arcs: [], nom: `Agrandir le port de ${s.name}`, sub: 'port saturé : des marchandises restent à quai', vue: [s.index] });
      for (const c of C) { c.est = c.sorte === 'port' ? 1e6 : c.sorte === 'relais' ? tr(c.i) * 0.05 : 0; c.passe = c.sorte === 'port' || c.sorte === 'route' ? passe(c) : 0; if (c.sorte === 'route') c.est += c.passe * 100; if (c.sorte !== 'relais') for (const [u, v, t] of c.arcs) c.est += att(u, v, t); if (c.sorte === 'cite') c.est /= Math.max(1, c.arcs.length / 3); }
      return this.logiChoix(C, (c) => {
        if (c.sorte === 'port') return c.passe >= 0.3 ? { or: c.passe, n: 0, miens: X.filter((x) => x.p === pid && x.r.jam?.p === c.i).length } : null;
        // on ne refait le choix que des courants qui pourraient y gagner, comme ils le feront eux-mêmes : temps, péages, engorgement
        const L = this.logiEssai([c.i], o, c, pid), T = X.filter((x) => L.T[x.r.a] + L.T[x.r.b] < x.tm * 0.98).sort((a, b) => (b.r.g || 0) - (a.r.g || 0)).slice(0, 14); let or = c.passe, neufs = 0, miens = 0; if (!T.length && !(or > 0)) return null;
        const arcs = c.eaux ? null : c.arcs.map(([u, v, t]) => [u, v, t * V]), ch = (P) => P.some((u) => u < n && S[u].owner === pid);
        for (const x of T) x.sans ||= (() => { const Z = this.vautMieux(x.p, x.r, this.tradeMap(x.r.a, x.p, x.w, x.deja, null, x.but), x.deja); return Z.x > 1.03 ? { x: Z.x, chez: ch(Z.path) } : { x: 1, chez: x.chez }; })();
        this.commeSi(c.k === 'canal' ? { plus: { quais: c.plus.quais } } : {}, () => { for (const x of T) x.ref = c.k === 'canal' ? (() => { const Z = this.vautMieux(x.p, x.r, this.tradeMap(x.r.a, x.p, x.w, x.deja, null, x.but), x.deja); return Z.x > Math.max(1.03, x.sans.x) ? { x: Z.x, chez: ch(Z.path) } : x.sans; })() : x.sans; });
        this.commeSi(c, () => {
          for (const x of T) {
            const Z = this.vautMieux(x.p, x.r, this.tradeMap(x.r.a, x.p, x.w, x.deja, arcs, x.but), x.deja); if (!(Z.x > x.ref.x * 1.005 && Z.x > 1.03)) continue; const la = ch(Z.path);
            if (x.p === pid) { or += (x.r.v || 0) * (Z.x - x.ref.x); miens++; } else { or += (x.r.g || 0) * x.taux * ((la ? Z.x : 0) - (x.ref.chez ? x.ref.x : 0)); if (la && !x.ref.chez) neufs++; }
          }
        });
        return or >= 0.3 ? { or, n: neufs, miens } : null;
      }, 'or', pid, 0.6);
    } finally { this._rn = rn; }
  },
};
