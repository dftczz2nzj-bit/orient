// Les fleuves navigables : les villes riveraines, leurs embarcadères et le voyage en barge d'un embarcadère à l'autre.
import { RIVERS } from '../data/relief.js';
import { CANAL } from './canaux.js';
import { lacs, lacPres } from '../lacs.js';

export const NAVIGABLES = new Set(['Gange', 'Yamuna', 'Ghaghara', 'Brahmapoutre', 'Indus', 'Chenab', 'Sutlej', 'Jhelum', 'Irrawaddy', 'Chindwin', 'Chao Phraya', 'Mékong', 'Fleuve Rouge', 'Yangzi Jiang', 'Han', 'Xiang', 'Gan', 'Min', 'Xi Jiang', 'Xunjiang', 'Qianjiang', 'Huai', 'Fleuve Jaune', 'Amour', 'Soungari', 'Godavari', 'Krishna', 'Mahanadi', 'Narmada', 'Nil', 'Nil Blanc', 'Rosetta Branch', 'Damietta Branch', 'Tigre', 'Euphrate', 'Shatt al-Arab', 'Amou-Daria', 'Syr-Daria', 'Volga', 'Don', 'Dnieper', 'Danube', 'Dniester', 'Ural', 'Kapuas', 'Barito', 'Mahakam',
  'Ravi', 'Gomti', 'Rapti', 'Wei', 'Hai', 'Liu', 'Li', 'Nen', 'Musi', 'Kaladan', 'Surma', 'Tonlé Sap', 'Taedong', 'Yodo', 'Brantas', 'Karun', 'Saïgon', 'Pégou', 'Jin', 'Grand Canal', 'Tapti', 'Ping', 'Sittong', 'Yuan', 'Fuchun', 'Liao', 'Jialing', 'Zhu Jiang', 'Hun', 'Luo', 'Lemro', 'Rivière des Parfums']);
/** En barge, l'armée va tant de fois plus vite qu'à pied : à la remonte, puis au fil du courant. */
export const FLUVIAL = { amont: 4, aval: 6, lac: 4 };   // sur un lac, ni courant ni halage à contre-courant : l'allure de la remonte, compté avec elle
/** Embarcadères : I on charge les barges ; II des chevaux les halent ; III haleurs, écluses et chevaux frais à chaque étape. À niveau égal, un canal va plus vite que la meilleure route et ses relais.
    mul : allure des barges, jusqu'à `portee` km de chaque embarcadère : au-delà, il en faut un autre en chemin. */
export const QUAI = { cost: [0, 100, 300, 800], months: [0, 2, 3, 4], tech: [0, 0, 3, 8], up: [0, 0, 1, 3], mul: [1, 1, 1.4, 1.8], portee: 150, nom: ['', 'Embarcadère', 'Halage', 'Grand halage'] };
/** Marchands : ce que pèse un kilomètre de fleuve face à un kilomètre de route, et le surcroît de volume d'une route tout en barges. */
const FRET = 0.35, VOLUME = 0.4;
// villes de montagne ou de collines qui ont pourtant leur port fluvial
const PORTS_ESCARPES = new Set(['khodjent', 'srinagar', 'baramulla', 'gauhati', 'chang_an', 'luoyang', 'tchongking', 'wanzhou', 'guilin', 'luang_prabang', 'champassak', 'ankang', 'hanzhong', 'dera_ghazi_khan', 'guangyuan', 'baoji']);
const PAS = 10, FUSION = 9, RIVE = 22;   // km
const km = (a, b) => { const R = Math.PI / 180, x = (b[1] - a[1]) * R * Math.cos((a[0] + b[0]) * R / 2), y = (b[0] - a[0]) * R; return 6371 * Math.hypot(x, y); };
const cache = new WeakMap();   // par liste de lieux : la géographie ne change pas pendant la partie

// Les cours d'eau eux-mêmes changent rarement : on les garde, par jeu de fleuves aménagés, et l'on n'ajoute que les canaux creusés.
const BASES = new Map();
function socle(sites, amenages) {
  // les lits ne dépendent que des lieux d'origine : un village de plus n'oblige pas à redessiner tous les fleuves
  const orig = sites.filter((s) => !s.foundee), k = `${orig.length}/${orig.length ? orig[orig.length - 1].id : ''}/${amenages.map((c) => `${c.nom}:${c.pts.join()}`).join('/')}`; let B = BASES.get(k);
  if (!B) { if (BASES.size > 40) BASES.clear(); BASES.set(k, B = lits(orig, amenages)); B.vus = new Map(); }
  const pres = [], rives = []; for (const s of sites) { const c = `${s.kind === 'mer' ? 'm' : ''}${s.lat},${s.lon}`; let v = B.vus.get(c); if (!v) B.vus.set(c, v = [B.presDe(s), B.riveDe(s)]); pres.push(v[0]); rives.push(v[1]); }
  return { ...B, pres, rives };
}
function grille(P, adj, noms, G) {
  const cle = (p) => `${Math.floor(p[0] * 8)}|${Math.floor(p[1] * 8)}`;
  const proche = (p, d) => { let best = -1, v = d; const a = Math.floor(p[0] * 8), b = Math.floor(p[1] * 8); for (let i = a - 3; i <= a + 3; i++) for (let j = b - 3; j <= b + 3; j++) for (const n of G.get(`${i}|${j}`) || []) { const q = km(P[n], p); if (q < v) { v = q; best = n; } } return best; };
  const noeud = (p, nom) => { let n = proche(p, FUSION); if (n < 0) { n = P.push(p) - 1; adj.push(new Map()); noms.push(nom); const k = cle(p); (G.get(k) || G.set(k, []).get(k)).push(n); } return n; };
  const lie = (a, b) => { if (a === b) return; const l = km(P[a], P[b]); adj[a].set(b, l); adj[b].set(a, l); };
  return { proche, noeud, lie };
}
function lits(sites, amenages) {
  const P = [], adj = [], noms = [], G = new Map(), { proche, noeud, lie } = grille(P, adj, noms, G);
  const bouts = [];
  // les cours navigables, et les portions aménagées pendant la partie
  for (const r of [...RIVERS.filter((x) => NAVIGABLES.has(x.name)), ...amenages.map((c) => ({ name: c.nom, pts: c.pts }))]) {
    let prev = null;
    for (let i = 0; i < r.pts.length; i++) {
      const b = r.pts[i], a = r.pts[i - 1] || b, n = Math.max(1, Math.ceil(km(a, b) / PAS));
      for (let k = 1; k <= n; k++) { const x = noeud([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], r.name); if (prev != null) lie(prev, x); prev = x; }
      if (i === 0) bouts.push(prev);
    }
    if (prev != null) bouts.push(prev);
  }
  // les tronçons d'un même cours laissés disjoints se raccordent
  for (const a of bouts) for (const b of bouts) if (a < b && noms[a] === noms[b] && !adj[a].has(b) && km(P[a], P[b]) < 45) lie(a, b);
  // un affluent qui s'arrête tout près d'un autre cours s'y jette
  const comp = new Int32Array(P.length).fill(-1), marque = (s0, c) => { const F = [s0]; comp[s0] = c; for (let k = 0; k < F.length; k++) for (const n of adj[F[k]].keys()) if (comp[n] !== c) { comp[n] = c; F.push(n); } };
  for (let i = 0, c = 0; i < P.length; i++) if (comp[i] < 0) marque(i, c++);
  for (const a of bouts) {
    let best = -1, v = 40; for (let n = 0; n < P.length; n++) if (comp[n] !== comp[a] && Math.abs(P[n][0] - P[a][0]) < 0.4) { const d = km(P[n], P[a]); if (d < v) { v = d; best = n; } }
    if (best >= 0) { lie(a, best); marque(a, comp[best]); }
  }
  // les lacs : des eaux à part entière, où tombent les cours navigables qui les touchent
  const lac = new Set(), bases = new Map(), nR = P.length;
  for (const l of lacs()) {
    const n0 = P.length, m = 6 / 111; bases.set(l, n0); for (const p of l.pts) { lac.add(P.push(p) - 1); adj.push(new Map()); noms.push(l.nom); }
    for (const [a, b] of l.liens) lie(n0 + a, n0 + b);
    for (let n = 0; n < nR; n++) { const [la, lo] = P[n]; if (la < l.bb[0] - m || la > l.bb[1] + m || lo < l.bb[2] - m / l.kx || lo > l.bb[3] + m / l.kx) continue; const q = lacPres(la, lo, 6); if (q?.l === l) { let b = n0, v = Infinity; l.pts.forEach((p, k) => { const d = km(p, P[n]); if (d < v) { v = d; b = n0 + k; } }); lie(n, b); } }
  }
  // un cours qui s'arrête à deux pas d'un lac en sort ou s'y jette
  for (const a of bouts) if (![...adj[a].keys()].some((n) => lac.has(n))) { const q = lacPres(P[a][0], P[a][1], 25); if (q) lie(a, bases.get(q.l) + q.n); }
  // l'aval : la distance à l'embouchure (la mer la plus proche ; dans les bassins fermés, le bout au nord-ouest)
  const cotes = sites.filter((s) => s.coastal).map((s) => [s.lat, s.lon]), mer = (n) => cotes.reduce((v, c) => Math.min(v, km(P[n], c)), 1e9);
  const prof = new Float64Array(P.length).fill(-1), vu = new Uint8Array(P.length);
  for (let s = 0; s < P.length; s++) {
    if (vu[s]) continue; const comp = [s]; vu[s] = 1; for (let k = 0; k < comp.length; k++) for (const n of adj[comp[k]].keys()) if (!vu[n]) { vu[n] = 1; comp.push(n); }
    const ends = comp.filter((n) => adj[n].size === 1 && !lac.has(n)); if (!ends.length) ends.push(comp[0]);
    let out = ends[0], v = 1e9; for (const n of ends) { const d = mer(n); if (d < v) { v = d; out = n; } }
    if (v > 150) { const sud = noms[out] === 'Volga' || noms[out] === 'Ural'; out = ends.reduce((a, n) => ((sud ? P[n][0] < P[a][0] : P[n][1] - P[n][0] < P[a][1] - P[a][0]) ? n : a), ends[0]); }
    for (const [n, d] of chemins(adj, out).dist) prof[n] = d;
  }
  const presDe = (s) => { if (s.kind === 'mer') return null; const n = proche([s.lat, s.lon], RIVE); return n < 0 ? null : [n, km(P[n], [s.lat, s.lon])]; };
  const riveDe = (s) => { if (s.kind === 'mer') return -1; const q = lacPres(s.lat, s.lon); return q ? bases.get(q.l) + q.n : -1; };
  return { P, adj, noms, prof, G, presDe, riveDe, lac, bases };
}
function reseau(sites, rude, canaux) {
  const B = socle(sites, canaux.filter((c) => c.pts)), P = [...B.P], adj = B.adj.map((m) => new Map(m)), noms = [...B.noms], prof = B.prof, n0 = P.length, G = new Map([...B.G].map(([k, L]) => [k, [...L]])), { proche, noeud, lie } = grille(P, adj, noms, G);
  // les canaux creusés pendant la partie : pas de courant, on les compte à part
  const cn = new Set(), bords = new Map();
  for (const c of canaux) {
    if (c.pts) { for (const s of [c.a, c.b]) { if (!s) continue; const n = proche([s.lat, s.lon], RIVE); if (n >= 0) bords.set(s.index, n); } continue; }
    const bout = (s) => { let n = proche([s.lat, s.lon], RIVE); if (n < 0) { const q = lacPres(s.lat, s.lon); if (q) n = B.bases.get(q.l) + q.n; } if (n < 0) n = noeud([s.lat, s.lon], c.nom); if (s.index != null) bords.set(s.index, n); return n; };
    const x = bout(c.a), y = bout(c.b), a = P[x], b = P[y], k = Math.max(1, Math.ceil(km(a, b) / PAS));
    let prev = x;
    for (let i = 1; i <= k; i++) { const n = i === k ? y : noeud([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k], c.nom); if (n !== prev && !adj[prev].has(n)) { lie(prev, n); cn.add(`${prev}|${n}`); cn.add(`${n}|${prev}`); } prev = n; }
  }
  // les villes riveraines
  const at = new Map(), villes = new Map();
  for (const s of sites) {
    if (s.kind === 'mer') continue; let n = bords.get(s.index); const l = B.rives[s.index] ?? -1;
    if (n == null && rude(s) && !PORTS_ESCARPES.has(s.id)) { if (l < 0) continue; n = l; }   // en montagne, un lac reste une eau plate
    if (n == null) { const b = B.pres[s.index], q = [s.lat, s.lon]; n = b ? b[0] : -1; let v = b ? b[1] : RIVE; for (let k = n0; k < P.length; k++) if (Math.abs(P[k][0] - s.lat) < 0.3) { const x = km(P[k], q); if (x < v) { v = x; n = k; } } }
    if (n < 0) n = l; if (n < 0) continue; at.set(s.index, n); (villes.get(n) || villes.set(n, []).get(n)).push(s.index);
  }
  return { P, adj, noms, prof, at, villes, cn, lac: B.lac, de: new Map() };
}
function chemins(adj, src) {
  const dist = new Map([[src, 0]]), prev = new Map(), H = [[0, src]];
  while (H.length) {
    const [d, u] = H.shift(); if (d > dist.get(u)) continue;
    for (const [n, l] of adj[u]) { const x = d + l; if (x < (dist.get(n) ?? Infinity)) { dist.set(n, x); prev.set(n, u); let i = 0, j = H.length; while (i < j) { const m = (i + j) >> 1; if (H[m][0] < x) i = m + 1; else j = m; } H.splice(i, 0, [x, n]); } }
  }
  return { dist, prev };
}

// les routes qui traversent un cours navigable : le passage se calcule une fois par réseau
const coupe = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };

export const fleuves = {
  /** Aller de u à v par la route oblige-t-il à passer un fleuve (navigable ou aménagé) ? */
  franchit(u, v) {
    const R = this.riverNet(); R.gue ||= new Map(); const k = u < v ? `${u}|${v}` : `${v}|${u}`; let x = R.gue.get(k); if (x !== undefined) return x;
    const a = this.sites[u], b = this.sites[v], r = this.roadAt(u, v), L = r?.path?.length > 1 ? r.path : [[a.lat, a.lon], [b.lat, b.lon]];
    const la = L.map((p) => p[0]), lo = L.map((p) => p[1]), box = [Math.min(...la) - 0.2, Math.max(...la) + 0.2, Math.min(...lo) - 0.2, Math.max(...lo) + 0.2];
    x = false;
    for (let n = 0; n < R.P.length && !x; n++) {
      const c = R.P[n]; if (c[0] < box[0] || c[0] > box[1] || c[1] < box[2] || c[1] > box[3]) continue;
      for (const m of R.adj[n].keys()) { if (m < n || R.cn.has(`${n}|${m}`) || R.lac.has(n) || R.lac.has(m)) continue; for (let i = 1; i < L.length && !x; i++) x = coupe(L[i - 1], L[i], c, R.P[m]); if (x) break; }
    }
    R.gue.set(k, x); return x;
  },
  riverNet() {   // deux places : le vrai réseau, et celui d'un essai en cours
    let C = cache.get(this.sites); if (!C) cache.set(this.sites, C = {}); const v = this._cnV || 0, k = typeof v === 'string' ? 'essai' : 'vrai'; let R = C[k];
    if (!R || R.v !== v) { R = reseau(this.sites, (s) => this.isRough(s), this.canauxEau()); R.v = v; C[k] = R; } return R;
  },
  /** Le fleuve qui baigne ce lieu, ou null. */
  /** Le fleuve ou le lac doux au bord duquel se trouve un point sans nom. */
  eauLibre(lat, lon) { if (this.isRough({ lat, lon })) return null; const l = lacPres(lat, lon); if (l) return l.l.sale ? null : l.l.nom; const R = this.riverNet(); let v = RIVE, n = -1; for (let k = 0; k < R.P.length; k++) if (Math.abs(R.P[k][0] - lat) < 0.3) { const x = km(R.P[k], [lat, lon]); if (x < v) { v = x; n = k; } } return n < 0 ? null : R.noms[n]; },
  riverOf(i) { const R = this.riverNet(), n = R.at.get(i); return n == null ? null : R.noms[n]; },
  /** Ce lieu a-t-il son port sur un lac ? */
  auLac(i) { const R = this.riverNet(), n = R.at.get(i); return n != null && R.lac.has(n); },
  /** On charge les barges à un embarcadère ; un port en tient lieu. */
  quaiLv(i) { const s = this.sites[i], q = s.quai === true ? 1 : s.quai || 0; return q || (s.lv.port > 0 && this.riverNet().at.has(i) ? 1 : 0); },
  /** Le temps qu'on garde d'un trajet en barge de k km entre deux embarcadères, selon leur halage (1 : sans halage). doux : les marchands, qui y gagnent moins. pid : on n'est halé que chez soi ou chez un ami. */
  halage(i, j, k, doux = false, pid = null) {
    const m = (x) => { const s = this.sites[x], l = this.quaiLv(x); if (l < 2 || (pid && s.owner !== pid && !(s.owner && this.friendly(pid, s.owner)))) return 1; return doux ? Math.sqrt(QUAI.mul[l]) : QUAI.mul[l]; };
    const a = m(i), b = m(j); if (a === 1 && b === 1) return 1; const p = Math.min(k / 2, QUAI.portee) / Math.max(1, k); return p / a + p / b + 1 - 2 * p;
  },
  hasQuai(i) { const s = this.sites[i]; return this.riverNet().at.has(i) && (!!s.quai || s.lv.port > 0); },
  /** Tous les trajets par eau d'une ville : kilomètres à l'aval et à l'amont, villes devant lesquelles on passe, tracé. */
  riverFrom(i) {
    const R = this.riverNet(); let L = R.de.get(i); if (L) return L;
    L = new Map(); const a = R.at.get(i);
    if (a != null) {
      // de proche en proche depuis a : ce qu'on a descendu, remonté, et fait en canal ; le tracé et les villes longées ne se dressent que si l'on en a besoin
      const ordre = []; L.ordre = ordre; const { dist, prev } = chemins(R.adj, a), E = new Map([[a, [0, 0, 0]]]), ligne = (n) => { const l = [n]; while (l[0] !== a) l.unshift(prev.get(l[0])); return l; };
      for (const [n] of [...dist].sort((x, y) => x[1] - y[1])) { if (n === a) continue; const u = prev.get(n), [av, am, ca] = E.get(u), l = R.adj[u].get(n); ordre.push(n, u); E.set(n, R.cn.has(`${u}|${n}`) ? [av, am, ca + l] : R.prof[n] < R.prof[u] && !R.lac.has(n) && !R.lac.has(u) ? [av + l, am, ca] : [av, am + l, ca]); }
      for (const [n] of dist) for (const j of R.villes.get(n) || []) {
        if (j === i) continue; const [aval, amont, can] = E.get(n); let line = null, devant = null;
        L.set(j, { aval, amont, can, n, get line() { return (line ||= ligne(n)); }, get devant() { return (devant ||= this.line.slice(1, -1).flatMap((m) => R.villes.get(m) || [])); } });
      }
    }
    R.de.set(i, L); return L;
  },
  /** Le voyage en barge de i à j pour ce royaume, ou null. km : vrais kilomètres ; len : ce qu'ils pèsent à la marche.
      On ne passe pas sous les canons d'une ville ennemie fortifiée. */
  riverLeg(pid, i, j, marchand = false, libre = false) {   // libre : on sait qu'aucune place ennemie ne tient ces fleuves
    if (!this.hasQuai(i) || !this.hasQuai(j)) return null; const x = this.riverFrom(i).get(j); if (!x) return null;
    const barre = (k) => { const s = this.sites[k]; return s.owner && s.kind !== 'pont' && (this.defDe(s) > 0 || this.murDe(s) > 0) && this.atWar(pid, s.owner); };
    if ((!libre && x.devant.some(barre)) || barre(j) || !(marchand ? this.canTrade(pid, this.sites[j].owner) : this.canEnter(pid, this.sites[j].owner))) return null;
    const km = x.aval + x.amont + x.can; return { km, fk: km * this.halage(i, j, km, true), len: Math.max(1, (x.aval / FLUVIAL.aval + x.amont / FLUVIAL.amont + x.can / CANAL.vitesse) * this.halage(i, j, km, false, pid)) };
  },
  /** Les embarcadères que l'on peut atteindre d'ici en barge. */
  riverNbrs(pid, i, marchand = false) {
    if (!this.hasQuai(i)) return [];
    const k = this._rn && `${pid}|${i}|${marchand}`; if (k && this._rn.has(k)) return this._rn.get(k);
    const kb = `b|${pid}`; let libre = this._rn?.get(kb); if (libre === undefined) { libre = ![...this.riverNet().at.keys()].some((q) => { const s = this.sites[q]; return s.owner && s.kind !== 'pont' && (this.defDe(s) > 0 || this.murDe(s) > 0) && this.atWar(pid, s.owner); }); this._rn?.set(kb, libre); }
    // mêmes règles que riverLeg, mais d'un seul passage : avec des centaines d'embarcadères, chaque paire recalculée coûtait la moitié du tour
    const L = [], R = this.riverNet(), S = this.sites, F = this.riverFrom(i), barre = (q) => { const s = S[q]; return !!s.owner && s.kind !== 'pont' && (this.defDe(s) > 0 || this.murDe(s) > 0) && this.atWar(pid, s.owner); };
    let ferme = null; if (!libre && F.ordre) { const a = R.at.get(i); ferme = new Uint8Array(R.P.length); for (let q = 0; q < F.ordre.length; q += 2) { const n = F.ordre[q], u = F.ordre[q + 1]; if (ferme[u] || (u !== a && (R.villes.get(u) || []).some(barre))) ferme[n] = 1; } }
    const ok = new Map(), passe = (o) => { let v = ok.get(o); if (v === undefined) ok.set(o, v = marchand ? this.canTrade(pid, o) : this.canEnter(pid, o)); return v; }, ami = new Map(), chez = (o) => { if (o === pid) return true; if (!o) return false; let v = ami.get(o); if (v === undefined) ami.set(o, v = this.friendly(pid, o)); return v; }, li = this.quaiLv(i), di = li < 2 ? 1 : Math.sqrt(QUAI.mul[li]), mi = li < 2 || (pid && !chez(S[i].owner)) ? 1 : QUAI.mul[li];
    for (const [j, x] of F) {
      const s = S[j]; if (!s.quai && !(s.lv.port > 0)) continue; if (!libre && (ferme[x.n] || barre(j))) continue; if (!passe(s.owner)) continue;
      const km = x.aval + x.amont + x.can, lj = s.quai === true ? 1 : s.quai || 1, dj = lj < 2 ? 1 : Math.sqrt(QUAI.mul[lj]), mj = lj < 2 || (pid && !chez(s.owner)) ? 1 : QUAI.mul[lj], p = Math.min(km / 2, QUAI.portee) / Math.max(1, km), h = (a, b) => (a === 1 && b === 1 ? 1 : p / a + p / b + 1 - 2 * p);
      L.push({ to: j, kind: 'river', km, fk: km * h(di, dj), len: Math.max(1, (x.aval / FLUVIAL.aval + x.amont / FLUVIAL.amont + x.can / CANAL.vitesse) * h(mi, mj)) });
    }
    if (k) this._rn.set(k, L);
    return L;
  },
  /** Ce qu'une route marchande gagne à voyager en barge : jusqu'à +40 % de volume. */
  riverBonus(path) {
    const n = this.sites.length; let eau = 0, tout = 0;
    for (let k = 1; k < path.length; k++) {
      const u = path[k - 1], v = path[k]; if (u >= n || v >= n) continue;
      const x = this.hasQuai(u) && this.hasQuai(v) && this.riverFrom(u).get(v), e = this.adj[u].find((q) => q.to === v && q.kind === 'land');
      if (x) { const d = x.aval + x.amont + x.can; eau += d; tout += d; } else tout += e?.km || 0;
    }
    return tout ? VOLUME * eau / tout : 0;
  },
  fretFluvial(l) { return (l.fk ?? l.km) * FRET; },
  /** Le tracé d'une barge sur la carte. */
  riverPts(i, j) { const x = this.riverFrom(i).get(j); return x ? x.line.map((n) => this.riverNet().P[n]) : null; },
};
