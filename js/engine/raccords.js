// Où commence une route neuve : au plus près, sur une route qui passe déjà là ou dans le lieu le plus proche. Là où elle quitte une route en rase campagne naît un carrefour, un lieu de passage comme un pont ; si la route frôle le village, elle le traverse.
import { project, unproject } from '../geo.js';
import { isLandAt } from '../terrain.js';
import { RIVERS } from '../data/relief.js';
import { lacPres, surLaRive } from '../lacs.js';
import { pointsRoute } from '../traces.js';
import { KM } from './util.js';

export const RAC = { bout: 14, village: 7, biais: 6, route: 200, angle: 1.3, rive: 9, gain: 0.8, detour: 1.3, double: 1.5, porte: 4 };   // km ; écart entre deux routes d'une même ville (radians) ; ce que doit faire gagner un départ en chemin
const long = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM, cle = (a, b) => Math.min(a, b) * 4096 + Math.max(a, b);
const sec = (a, b) => [0.2, 0.35, 0.5, 0.65, 0.8].every((t) => isLandAt(a.lat + (b.lat - a.lat) * t, a.lon + (b.lon - a.lon) * t));
const TR = new WeakMap(), traceDe = (r, S) => { let P = TR.get(r); if (!P) TR.set(r, P = pointsRoute(r, S[r.a], S[r.b])); return P; };
/** Le point d'un tracé le plus proche de p : { x, y, k (km), n : segment }. */
const plusPres = (P, p) => { let b = null; for (let n = 1; n < P.length; n++) { const [ax, ay] = P[n - 1], dx = P[n][0] - ax, dy = P[n][1] - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / l)) : 0, x = ax + dx * t, y = ay + dy * t, k = Math.hypot(p.x - x, p.y - y) * KM; if (!b || k < b.k) b = { x, y, k, n }; } return b; };

// tous les cours d'eau de la carte, navigables ou non, un point tous les quatre kilomètres
let GRILLE = null; const caseDe = (la, lo) => `${Math.floor(la * 4)}|${Math.floor(lo * 4)}`;
const grille = () => { if (GRILLE) return GRILLE; GRILLE = new Map(); for (const r of RIVERS) if (r.name) for (let i = 1; i < r.pts.length; i++) { const [a, b] = [r.pts[i - 1], r.pts[i]], n = Math.max(1, Math.ceil(Math.hypot((b[0] - a[0]) * 111, (b[1] - a[1]) * 111 * Math.cos(a[0] * Math.PI / 180)) / 4)); for (let k = 0; k < n; k++) { const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, r.name], c = caseDe(p[0], p[1]); (GRILLE.get(c) || GRILLE.set(c, []).get(c)).push(p); } } return GRILLE; };
const eauxVers = (lat, lon, max) => { const G = grille(), m = Math.ceil(max / 111 * 4 / Math.max(0.5, Math.cos(lat * Math.PI / 180))), a = Math.floor(lat * 4), b = Math.floor(lon * 4), c = Math.cos(lat * Math.PI / 180), L = []; for (let i = a - m; i <= a + m; i++) for (let j = b - m; j <= b + m; j++) for (const p of G.get(`${i}|${j}`) || []) { const d = Math.hypot((p[0] - lat) * 111, (p[1] - lon) * 111 * c); if (d <= max) L.push([d, p]); } return L; };

export const raccords = {
  /** Le fleuve, la rivière ou le lac doux au bord duquel se trouve ce point : son nom, ou null. */
  rivePres(lat, lon, max = RAC.rive) { const l = lacPres(lat, lon, max); if (l && !l.l.sale) return l.l.nom; let b = null; for (const [d, p] of eauxVers(lat, lon, max)) if (!b || d < b[0]) b = [d, p[2]]; return b && b[1]; },
  /** Des emplacements les pieds dans l'eau, au hasard, à moins de `rayon` km de c. */
  rivages(c, rayon, n = 30) {
    const L = eauxVers(c.lat, c.lon, rayon), R = [], co = Math.cos(c.lat * Math.PI / 180);
    for (let k = 0; k < n && L.length; k++) { const p = L[Math.floor(this.rand() * L.length)][1], a = this.rand() * 6.283, d = 3 + 2 * this.rand(); R.push({ lat: p[0] + d * Math.sin(a) / 111, lon: p[1] + d * Math.cos(a) / (111 * co) }); }
    for (let k = 0; k < n / 2; k++) { const a = this.rand() * 6.283, d = rayon * Math.sqrt(this.rand()), q = lacPres(c.lat + d * Math.sin(a) / 111, c.lon + d * Math.cos(a) / (111 * co), 40); if (!q || q.l.sale) continue; const [la, lo] = surLaRive(q); if (Math.hypot((la - c.lat) * 111, (lo - c.lon) * 111 * co) <= rayon + 10) R.push({ lat: la, lon: lo }); }
    return R;
  },
  /** Celles dont un seul bout est à nous : on peut s'y greffer de notre côté de la frontière. */
  routesFrontiere(pid) {
    const k = `${this.version}|${this._ov}|${this.roads.length}|${pid}`; if (this._rf?.k === k && this._rf.R === this.roads) return this._rf.L; const S = this.sites, V = this.regle >= 2 ? this.cheminsVides() : new Set(), ok = (s) => s.kind !== 'mer' && !s.siege;
    const L = this.roads.filter((r) => { const a = S[r.a], b = S[r.b]; return r.kind === 'land' && !V.has(r) && ok(a) && ok(b) && (a.owner === pid) !== (b.owner === pid) && a.owner && b.owner; }); this._rf = { k, R: this.roads, L }; return L;
  },
  /** Par la route, de l'un des lieux A à l'un des lieux B, en kilomètres ; Infinity au-delà de max. dA, dB : ce qu'il faut déjà pour les rejoindre. */
  parLaRoute(A, B, max) {
    const D = new Map(A), but = new Map(B), F = A.map(([i, d]) => [d, i]); let m = Infinity;
    while (F.length) { let q = 0; for (let k = 1; k < F.length; k++) if (F[k][0] < F[q][0]) q = k; const [d, u] = F[q]; F[q] = F[F.length - 1]; F.pop(); if (d >= m || d > max) break; if (d > D.get(u)) continue; if (but.has(u)) m = Math.min(m, d + but.get(u)); for (const e of this.adj[u] || []) { const v = d + (e.km ?? Infinity); if (e.kind === 'land' && v <= max && v < (D.get(e.to) ?? Infinity)) { D.set(e.to, v); F.push([v, e.to]); } } }
    return m <= max ? m : Infinity;
  },
  /** Les routes d'un royaume où l'on peut greffer un chemin : les siennes, dessinées, sans travaux en cours. */
  routesOuvertes(pid) {
    const k = `${this.version}|${this._ov}|${this.roads.length}|${pid}`; if (this._ro?.k === k && this._ro.R === this.roads) return this._ro.L; const S = this.sites, V = this.regle >= 2 ? this.cheminsVides() : new Set(), ok = (s) => s.kind !== 'mer' && !s.siege && (!s.owner || s.owner === pid);
    const L = this.roads.filter((r) => r.kind === 'land' && !V.has(r) && ok(S[r.a]) && ok(S[r.b]) && (S[r.a].owner === pid || S[r.b].owner === pid)); this._ro = { k, R: this.roads, L }; return L;
  },
  /** D'où partiraient les chemins d'un lieu neuf, le plus proche d'abord : [{ i: lieu } ou { sur: [a, b] : point d'une route }], avec x, y, lat, lon, km, nom, de (un lieu à soi). n : combien, chacun dans une autre direction. */
  raccords(lat, lon, pid = this.player, n = 1, max = RAC.route) {
    const [x, y] = project(lat, lon), ici = { lat, lon, x, y }, S = this.sites, L = [], mien = (s) => s.owner === pid && !s.siege, m = max / KM, bouts = new Set();
    const chez = (p) => { let b = null, v = Infinity; for (const s of S) { if (s.kind === 'mer') continue; const k = (s.x - p.x) ** 2 + (s.y - p.y) ** 2; if (k < v && !this.cachee(s)) { v = k; b = s; } } return b?.owner === pid; }, V = this.routesFrontiere(pid), front = new Set(V);
    for (const r of [...this.routesOuvertes(pid), ...V]) {
      const a = S[r.a], b = S[r.b], g = m + 1; if (Math.max(a.x, b.x) < x - g || Math.min(a.x, b.x) > x + g || Math.max(a.y, b.y) < y - g || Math.min(a.y, b.y) > y + g) continue; const p = plusPres(traceDe(r, S), ici); if (p.k > max || (front.has(r) && !chez(p))) continue;
      const da = long(p, a), db = long(p, b), c = da < db ? a : b; if (Math.min(da, db) < (mien(c) ? RAC.bout : RAC.porte)) { if (mien(c)) bouts.add(c.index); continue; }   // tout près d'un lieu à soi, on part de lui ; près d'un lieu étranger, on rejoint la route avant d'y entrer
      const [la, lo] = unproject(p.x, p.y), de = mien(a) && (da < db || !mien(b)) ? a : mien(b) ? b : null; if (de) L.push({ v: p.k + RAC.biais, km: p.k, x: p.x, y: p.y, lat: la, lon: lo, sur: [r.a, r.b], de: de.index, mien: true, bout: da < db ? da : db, nom: `la route ${a.name} – ${b.name}` });
    }
    for (const s of S) { if (s.kind === 'mer' || Math.abs(s.x - x) > m || Math.abs(s.y - y) > m) continue; const k = long(s, ici); if (k > max || k < 1 || (this.cachee(s) && !bouts.has(s.index))) continue; L.push({ v: k, km: k, x: s.x, y: s.y, lat: s.lat, lon: s.lon, i: s.index, de: s.index, mien: mien(s), nom: s.name }); }
    L.sort((a, b) => a.v - b.v); const R = [], prises = new Set();
    for (const c of L) {
      if (R.length >= n) break; if (!c.mien || R.some((o) => { const d = Math.abs(Math.atan2(o.y - y, o.x - x) - Math.atan2(c.y - y, c.x - x)); return Math.min(d, 6.2832 - d) < RAC.angle; })) continue;
      const B = c.sur || [c.i]; if (R.length && (B.some((i) => prises.has(i)) || (c.i != null && [...prises].some((i) => this.roadAt(i, c.i))))) continue;   // déjà relié par la première
      if (R.length) { const pied = (o) => (o.sur ? o.sur.map((i) => [i, long(S[i], o)]) : [[o.i, 0]]); if (R.some((o) => this.parLaRoute(pied(o).map(([i, d]) => [i, d + o.km]), pied(c), RAC.double * c.km) < Infinity)) continue; }   // les routes qui existent y mènent déjà, à peine plus long
      if (!sec(ici, c)) continue; R.push(c); for (const i of B) prises.add(i);
    } return R;
  },
  /** Le point le plus proche sur une route de terre dessinée, à qui qu'elle soit, assez loin de ses deux bouts : { sur, lat, lon, km, nom }. */
  surRoute(lat, lon, max = 120, bout = 12) {
    const [x, y] = project(lat, lon), S = this.sites, V = this.regle >= 2 ? this.cheminsVides() : new Set(), g = max / KM + 1; let m = null;
    for (const r of this.roads) {
      if (r.kind !== 'land' || V.has(r)) continue; const a = S[r.a], b = S[r.b]; if (a.kind === 'mer' || b.kind === 'mer' || Math.max(a.x, b.x) < x - g || Math.min(a.x, b.x) > x + g || Math.max(a.y, b.y) < y - g || Math.min(a.y, b.y) > y + g) continue;
      const P = traceDe(r, S), p = plusPres(P, { x, y }); if (p.k > max || (m && p.k >= m.km) || Math.min(long(p, a), long(p, b)) < bout) continue; const [la, lo] = unproject(p.x, p.y); m = { sur: [r.a, r.b], x: p.x, y: p.y, lat: la, lon: lo, km: p.k, nom: `la route ${a.name} – ${b.name}` };
    } return m;
  },
  /** Un carrefour sur la route [a, b], au point c. */
  poserCarrefour(c, pid) {
    const [a, b] = c.sur, S = this.sites, v = S.filter((s) => s.kind === 'ville' && s.owner === pid).reduce((m, s) => (!m || long(s, c) < long(m, c) ? s : m), null) || S[c.de], base = `Carrefour ${/^[AEIOUYÉÈÊÂÎÔH]/i.test(v.name) ? 'd’' : 'de '}${v.name}`, pris = new Set(S.map((s) => s.name)); let nom = base; for (let k = 2; pris.has(nom); k++) nom = `${base} ${k}`;
    const s = this.ajouterLieu({ id: `f${(this.fondees || []).length + 1}`, kind: 'pont', car: 1, name: nom, lat: Math.round(c.lat * 1000) / 1000, lon: Math.round(c.lon * 1000) / 1000, coastal: false, voisins: [a, b], coupe: 1 });
    s.owner = pid; this.marquerBati(s); s.content = 65; s.building = 'none'; s.tech = S[c.de].tech; this.couperRoute(a, b, s.index); if (this.known && pid === this.player && this.vis) this.vis[s.index] = 1; return s.index;
  },
  /** Un lieu neuf vient d'être posé sur la route [a, b] : même niveau de part et d'autre, et tous les trajets passent par lui. */
  couperRoute(a, b, n) {
    const k = cle(a, b), u = this.roadUp[k]; if (u) { for (const v of [a, b]) this.roadUp[v * 4096 + n] = { n: u.n || 0, by: u.by, left: u.left || 0, ...(u.gc ? { gc: u.gc, m0: u.m0 } : {}) }; delete this.roadUp[k]; }   // des travaux en cours continuent sur les deux moitiés
    for (const m of [this.roadLoad, this.convLoad]) if (m?.has(k)) { for (const v of [a, b]) m.set(cle(v, n), m.get(k)); m.delete(k); }   // le trafic du mois suit les deux moitiés
    const refaire = (T, de = null) => { for (let q = de == null ? 1 : 0; q < T.length; q++) { const x = q ? T[q - 1] : de, y = T[q]; if ((x === a && y === b) || (x === b && y === a)) { T.splice(q, 0, n); q++; } } };
    for (const p of Object.values(this.polities)) for (const r of p.routes || []) refaire(r.path); for (const v of Object.values(this.voies || {})) if (Array.isArray(v.path)) refaire(v.path); for (const x of this.forces.values()) if (x.route?.length && x.at != null) refaire(x.route, x.edge ? null : x.at);
    for (const l of this.liens || []) if (!(l.reste > 0)) { const P = [l.a, ...(l.ponts || []), l.b], n0 = P.length; refaire(P); if (P.length > n0) l.ponts = P.slice(1, -1); }
    this._re = null; this.initRoads();
  },
  /** Relie un lieu qui va naître à ce qui l'entoure ; rend ce qu'il faut à ajouterLieu, puis à finir(index). */
  brancher(R, pid) {
    const T = R[0]?.sur && R[0].km <= RAC.village ? R[0] : null, V = T ? [...T.sur] : []; for (const c of T ? R.slice(1) : R) { const i = c.i ?? this.poserCarrefour(c, pid); if (!V.includes(i)) V.push(i); }
    return { d: { voisins: V, ...(T ? { coupe: 1 } : {}) }, finir: (n) => { if (T) this.couperRoute(T.sur[0], T.sur[1], n); } };
  },
  /** De a à b par des carrefours et des embarcadères seulement : la même route, coupée depuis. */
  parPassages(a, b) {
    const S = this.sites, de = new Map([[a, null]]), F = [a]; for (let k = 0; k < F.length && k < 60; k++) for (const e of this.adj[F[k]] || []) { if (e.kind !== 'land' || de.has(e.to)) continue; if (e.to === b) { const P = [b]; for (let x = F[k]; x != null; x = de.get(x)) P.unshift(x); return P.length > 2 ? P : null; } if (S[e.to].car || S[e.to].bac) { de.set(e.to, F[k]); F.push(e.to); } } return null;
  },
  /** Jusqu'où vont les routes ouvertes à partir de i, en kilomètres. */
  reseauDe(i, pid, max) {
    const k = `${this.version}|${this._ov}|${this.roads.length}|${pid}`; if (this._rs?.k !== k) { const A = new Map(), cote = (a, b, r) => (A.get(a) || A.set(a, []).get(a)).push([b, r.km]); for (const r of this.routesOuvertes(pid)) { cote(r.a, r.b, r); cote(r.b, r.a, r); } this._rs = { k, A, D: new Map() }; }
    const c = `${i}`; let X = this._rs.D.get(c); if (X && X.max >= max) return X; const D = new Map([[i, 0]]), P = new Map(), F = [[0, i]]; while (F.length) { let m = 0; for (let q = 1; q < F.length; q++) if (F[q][0] < F[m][0]) m = q; const [d, u] = F[m]; F[m] = F[F.length - 1]; F.pop(); if (d > D.get(u)) continue; for (const [v, l] of this._rs.A.get(u) || []) if (d + l <= max && d + l < (D.get(v) ?? Infinity)) { D.set(v, d + l); P.set(v, u); F.push([d + l, v]); } }
    this._rs.D.set(c, X = { max, D, P }); return X;
  },
  /** Relier i à j : la route part du point du réseau de l'un le plus proche de l'autre, si cela raccourcit vraiment le chantier. null : tout droit, de ville à ville. bord : le lieu d'où l'on vient (i ou j). */
  departLien(i, j, pid = this.player) {
    const S = this.sites, l = long(S[i], S[j]), max = l * RAC.detour, V = this.reseauDe(i, pid, max); if (V.D.has(j)) return null; let b = null;
    for (const [u, w, N] of [[i, j, V], [j, i, this.reseauDe(j, pid, max)]]) {
      const but = S[w], note = (c) => { if (c.km < l * RAC.gain && c.km < (b?.km ?? Infinity) && c.km > 8 && c.fait + c.km <= max && sec(c, but)) b = { ...c, bord: u, vers: w }; };
      for (const [x, f] of N.D) if (x !== u && S[x].owner === pid) note({ i: x, de: x, x: S[x].x, y: S[x].y, lat: S[x].lat, lon: S[x].lon, km: long(S[x], but), fait: f, par: x, nom: S[x].name });
      for (const r of this.routesOuvertes(pid)) { const fa = N.D.get(r.a), fb = N.D.get(r.b); if (fa == null && fb == null) continue; const p = plusPres(traceDe(r, S), but), da = long(p, S[r.a]), db = long(p, S[r.b]); if (Math.min(da, db) < RAC.bout) continue; const A = (fa ?? Infinity) + da <= (fb ?? Infinity) + db, [lat, lon] = unproject(p.x, p.y); note({ sur: [r.a, r.b], de: S[r.a].owner === pid ? r.a : r.b, x: p.x, y: p.y, lat, lon, km: p.k, fait: A ? fa + da : fb + db, par: A ? r.a : r.b, nom: `la route ${S[r.a].name} – ${S[r.b].name}` }); }
    }
    if (b) { const N = b.bord === i ? V : this.reseauDe(j, pid, max), C = [b.par]; while (C[0] !== b.bord) C.unshift(N.P.get(C[0])); b.chaine = C; } return b;
  },
};
