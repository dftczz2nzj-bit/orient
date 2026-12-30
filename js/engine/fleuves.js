// Les fleuves navigables : les villes riveraines, leurs embarcadères et le voyage en barge d'un embarcadère à l'autre.
import { RIVERS } from '../data/relief.js';
import { CANAL } from './canaux.js';

export const NAVIGABLES = new Set(['Gange', 'Yamuna', 'Ghaghara', 'Brahmapoutre', 'Indus', 'Chenab', 'Sutlej', 'Jhelum', 'Irrawaddy', 'Chindwin', 'Chao Phraya', 'Mékong', 'Fleuve Rouge', 'Yangzi Jiang', 'Han', 'Xiang', 'Gan', 'Min', 'Xi Jiang', 'Xunjiang', 'Qianjiang', 'Huai', 'Fleuve Jaune', 'Amour', 'Soungari', 'Godavari', 'Krishna', 'Mahanadi', 'Narmada', 'Nil', 'Nil Blanc', 'Rosetta Branch', 'Damietta Branch', 'Tigre', 'Euphrate', 'Shatt al-Arab', 'Amou-Daria', 'Syr-Daria', 'Volga', 'Don', 'Dnieper', 'Danube', 'Dniester', 'Ural', 'Kapuas', 'Barito', 'Mahakam',
  'Ravi', 'Gomti', 'Rapti', 'Wei', 'Hai', 'Liu', 'Li', 'Nen', 'Musi', 'Kaladan', 'Surma', 'Tonlé Sap', 'Taedong', 'Yodo', 'Brantas', 'Karun', 'Saïgon', 'Pégou', 'Jin', 'Grand Canal', 'Tapti', 'Ping', 'Sittong', 'Yuan', 'Fuchun', 'Liao', 'Jialing', 'Zhu Jiang', 'Hun', 'Luo', 'Lemro', 'Rivière des Parfums']);
/** En barge, l'armée va tant de fois plus vite qu'à pied : à la remonte, puis au fil du courant. */
export const FLUVIAL = { amont: 4, aval: 6 };
export const QUAI = { cost: 100, months: 2 };
/** Marchands : ce que pèse un kilomètre de fleuve face à un kilomètre de route, et le surcroît de volume d'une route tout en barges. */
const FRET = 0.35, VOLUME = 0.4;
// villes de montagne ou de collines qui ont pourtant leur port fluvial
const PORTS_ESCARPES = new Set(['khodjent', 'srinagar', 'baramulla', 'gauhati', 'chang_an', 'luoyang', 'tchongking', 'wanzhou', 'guilin', 'luang_prabang', 'champassak', 'ankang', 'hanzhong', 'dera_ghazi_khan', 'guangyuan', 'baoji']);
const PAS = 10, FUSION = 9, RIVE = 22;   // km
const km = (a, b) => { const R = Math.PI / 180, x = (b[1] - a[1]) * R * Math.cos((a[0] + b[0]) * R / 2), y = (b[0] - a[0]) * R; return 6371 * Math.hypot(x, y); };
const cache = new WeakMap();   // par liste de lieux : la géographie ne change pas pendant la partie

// Les cours d'eau eux-mêmes changent rarement : on les garde, par jeu de fleuves aménagés, et l'on n'ajoute que les canaux creusés.
const socles = new WeakMap();
function socle(sites, amenages) {
  let C = socles.get(sites); if (!C) socles.set(sites, C = new Map()); const k = `${sites.length}/${amenages.map((c) => `${c.nom}:${c.pts.length}:${c.pts[0]}:${c.pts[c.pts.length - 1]}`).join('/')}`; let B = C.get(k); if (B) return B;
  if (C.size > 14) C.clear(); C.set(k, B = lits(sites, amenages)); return B;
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
  // l'aval : la distance à l'embouchure (la mer la plus proche ; dans les bassins fermés, le bout au nord-ouest)
  const cotes = sites.filter((s) => s.coastal).map((s) => [s.lat, s.lon]), mer = (n) => cotes.reduce((v, c) => Math.min(v, km(P[n], c)), 1e9);
  const prof = new Float64Array(P.length).fill(-1), vu = new Uint8Array(P.length);
  for (let s = 0; s < P.length; s++) {
    if (vu[s]) continue; const comp = [s]; vu[s] = 1; for (let k = 0; k < comp.length; k++) for (const n of adj[comp[k]].keys()) if (!vu[n]) { vu[n] = 1; comp.push(n); }
    const ends = comp.filter((n) => adj[n].size === 1); if (!ends.length) ends.push(comp[0]);
    let out = ends[0], v = 1e9; for (const n of ends) { const d = mer(n); if (d < v) { v = d; out = n; } }
    if (v > 150) { const sud = noms[out] === 'Volga' || noms[out] === 'Ural'; out = ends.reduce((a, n) => ((sud ? P[n][0] < P[a][0] : P[n][1] - P[n][0] < P[a][1] - P[a][0]) ? n : a), ends[0]); }
    for (const [n, d] of chemins(adj, out).dist) prof[n] = d;
  }
  const pres = sites.map((s) => { if (s.kind === 'pont' || s.kind === 'mer') return null; const n = proche([s.lat, s.lon], RIVE); return n < 0 ? null : [n, km(P[n], [s.lat, s.lon])]; });
  return { P, adj, noms, prof, G, pres };
}
function reseau(sites, rude, canaux) {
  const B = socle(sites, canaux.filter((c) => c.pts)), P = [...B.P], adj = B.adj.map((m) => new Map(m)), noms = [...B.noms], prof = B.prof, n0 = P.length, G = new Map([...B.G].map(([k, L]) => [k, [...L]])), { proche, noeud, lie } = grille(P, adj, noms, G);
  // les canaux creusés pendant la partie : pas de courant, on les compte à part
  const cn = new Set(), bords = new Map();
  for (const c of canaux) {
    if (c.pts) { for (const s of [c.a, c.b]) { if (!s) continue; const n = proche([s.lat, s.lon], RIVE); if (n >= 0) bords.set(s.index, n); } continue; }
    const bout = (s) => { let n = proche([s.lat, s.lon], RIVE); if (n < 0) n = noeud([s.lat, s.lon], c.nom); bords.set(s.index, n); return n; };
    const x = bout(c.a), y = bout(c.b), a = P[x], b = P[y], k = Math.max(1, Math.ceil(km(a, b) / PAS));
    let prev = x;
    for (let i = 1; i <= k; i++) { const n = i === k ? y : noeud([a[0] + (b[0] - a[0]) * i / k, a[1] + (b[1] - a[1]) * i / k], c.nom); if (n !== prev && !adj[prev].has(n)) { lie(prev, n); cn.add(`${prev}|${n}`); cn.add(`${n}|${prev}`); } prev = n; }
  }
  // les villes riveraines
  const at = new Map(), villes = new Map();
  for (const s of sites) {
    if (s.kind === 'pont' || s.kind === 'mer' || (rude(s) && !PORTS_ESCARPES.has(s.id) && !bords.has(s.index))) continue; let n = bords.get(s.index);
    if (n == null) { const b = B.pres[s.index], q = [s.lat, s.lon]; n = b ? b[0] : -1; let v = b ? b[1] : RIVE; for (let k = n0; k < P.length; k++) if (Math.abs(P[k][0] - s.lat) < 0.3) { const x = km(P[k], q); if (x < v) { v = x; n = k; } } }
    if (n < 0) continue; at.set(s.index, n); (villes.get(n) || villes.set(n, []).get(n)).push(s.index);
  }
  return { P, adj, noms, prof, at, villes, cn, de: new Map() };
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
      for (const m of R.adj[n].keys()) { if (m < n || R.cn.has(`${n}|${m}`)) continue; for (let i = 1; i < L.length && !x; i++) x = coupe(L[i - 1], L[i], c, R.P[m]); if (x) break; }
    }
    R.gue.set(k, x); return x;
  },
  riverNet() {   // deux places : le vrai réseau, et celui d'un essai en cours
    let C = cache.get(this.sites); if (!C) cache.set(this.sites, C = {}); const v = this._cnV || 0, k = typeof v === 'string' ? 'essai' : 'vrai'; let R = C[k];
    if (!R || R.v !== v) { R = reseau(this.sites, (s) => this.isRough(s), this.canauxEau()); R.v = v; C[k] = R; } return R;
  },
  /** Le fleuve qui baigne ce lieu, ou null. */
  riverOf(i) { const R = this.riverNet(), n = R.at.get(i); return n == null ? null : R.noms[n]; },
  /** On charge les barges à un embarcadère ; un port en tient lieu. */
  hasQuai(i) { const s = this.sites[i]; return this.riverNet().at.has(i) && (!!s.quai || s.lv.port > 0); },
  /** Tous les trajets par eau d'une ville : kilomètres à l'aval et à l'amont, villes devant lesquelles on passe, tracé. */
  riverFrom(i) {
    const R = this.riverNet(); let L = R.de.get(i); if (L) return L;
    L = new Map(); const a = R.at.get(i);
    if (a != null) {
      const { dist, prev } = chemins(R.adj, a);
      for (const [n] of dist) for (const j of R.villes.get(n) || []) {
        if (j === i) continue; const line = [n]; while (line[0] !== a) line.unshift(prev.get(line[0]));
        let aval = 0, amont = 0, can = 0; const devant = [];
        for (let k = 1; k < line.length; k++) { const l = R.adj[line[k - 1]].get(line[k]); if (R.cn.has(`${line[k - 1]}|${line[k]}`)) can += l; else if (R.prof[line[k]] < R.prof[line[k - 1]]) aval += l; else amont += l; if (k < line.length - 1) devant.push(...(R.villes.get(line[k]) || [])); }
        L.set(j, { aval, amont, can, devant, line });
      }
    }
    R.de.set(i, L); return L;
  },
  /** Le voyage en barge de i à j pour ce royaume, ou null. km : vrais kilomètres ; len : ce qu'ils pèsent à la marche.
      On ne passe pas sous les canons d'une ville ennemie fortifiée. */
  riverLeg(pid, i, j, marchand = false) {
    if (!this.hasQuai(i) || !this.hasQuai(j)) return null; const x = this.riverFrom(i).get(j); if (!x) return null;
    const barre = (k) => { const s = this.sites[k]; return s.owner && (s.lv.def > 0 || s.wall > 0) && this.atWar(pid, s.owner); };
    if (x.devant.some(barre) || barre(j) || !(marchand ? this.canTrade(pid, this.sites[j].owner) : this.canEnter(pid, this.sites[j].owner))) return null;
    return { km: x.aval + x.amont + x.can, len: Math.max(1, x.aval / FLUVIAL.aval + x.amont / FLUVIAL.amont + x.can / CANAL.vitesse) };
  },
  /** Les embarcadères que l'on peut atteindre d'ici en barge. */
  riverNbrs(pid, i, marchand = false) {
    if (!this.hasQuai(i)) return [];
    const k = this._rn && `${pid}|${i}|${marchand}`; if (k && this._rn.has(k)) return this._rn.get(k);
    const L = []; for (const j of this.riverFrom(i).keys()) { const l = this.riverLeg(pid, i, j, marchand); if (l) L.push({ to: j, kind: 'river', ...l }); }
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
  fretFluvial(l) { return l.km * FRET; },
  /** Le tracé d'une barge sur la carte. */
  riverPts(i, j) { const x = this.riverFrom(i).get(j); return x ? x.line.map((n) => this.riverNet().P[n]) : null; },
};
