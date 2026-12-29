// Le tracé que suit vraiment une armée (la route dessinée) ou une flotte (les voies maritimes) entre deux lieux.
import { roadPoints } from './roadsprites.js';
import { project } from './geo.js';

const CACHE = new WeakMap();   // par réseau de routes : une nouvelle partie repart de zéro
function memo(g) {
  let m = CACHE.get(g.roads);
  if (!m) { m = { roads: new Map(), lines: new Map() }; for (const r of g.roads) { const k = `${r.kind === 'land' ? 'T' : 'M'}${Math.min(r.a, r.b)}|${Math.max(r.a, r.b)}`; if (!m.roads.has(k)) m.roads.set(k, r); } CACHE.set(g.roads, m); }
  return m;
}
/** Les points d'un tronçon direct, dans le sens u → v. */
function hop(g, m, u, v, sea) {
  const r = m.roads.get(`${sea ? 'M' : 'T'}${Math.min(u, v)}|${Math.max(u, v)}`), A = g.sites[u], B = g.sites[v];
  if (!r) return [[A.x, A.y], [B.x, B.y]];
  const pts = roadPoints(r, g.sites[r.a], g.sites[r.b]); if (r.a !== u) pts.reverse();
  return [[A.x, A.y], ...pts, [B.x, B.y]];
}
/** Les escales du plus court chemin par mer. */
function seaStops(g, u, v, deep) {
  const adj = g.seaNet(), dist = g.seaDist(u, deep), path = [v];
  for (let x = v, n = 0; x !== u && n < 500; n++) { const e = adj[x].find((q) => (deep || !q.ocean) && Math.abs(dist[q.to] + q.km - dist[x]) < 1e-6); if (!e) return [u, v]; x = e.to; path.unshift(x); }
  return path;
}
export function lineOf(g, u, v, sea, pol) {
  const m = memo(g), deep = sea && g.oceanCapable(pol), k = `${sea ? (deep ? 'H' : 'C') : 'T'}${u}|${v}`;
  let L = m.lines.get(k); if (L) return L;
  if (!sea && !g.adj[u].some((e) => e.to === v && e.kind === 'land')) {
    const eau = g.hasQuai(u) && g.hasQuai(v) && g.riverPts(u, v);   // en barge, sinon à bord des transports
    L = eau ? [[g.sites[u].x, g.sites[u].y], ...eau.map(([a, b]) => project(a, b)), [g.sites[v].x, g.sites[v].y]] : lineOf(g, u, v, true, pol);
  }
  else if (!sea) L = hop(g, m, u, v, false);
  else { const S = seaStops(g, u, v, deep); L = []; for (let i = 1; i < S.length; i++) L.push(...hop(g, m, S[i - 1], S[i], true)); }
  m.lines.set(k, L); return L;
}
/** Coupe un tracé à la fraction t : [point atteint, reste du chemin]. */
export function cutLine(L, t) {
  let total = 0; for (let i = 1; i < L.length; i++) total += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
  let d = total * Math.max(0, Math.min(1, t));
  for (let i = 1; i < L.length; i++) {
    const a = L[i - 1], b = L[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l && l > 0) { const p = [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]; return [p, [p, ...L.slice(i)]]; }
    d -= l;
  }
  return [L[L.length - 1], [L[L.length - 1]]];
}
/** Où dessiner une force. */
export function forceAt(g, f) {
  if (f.at != null || !f.edge) return g.forcePos(f);
  return cutLine(lineOf(g, f.edge.from, f.edge.to, g.isFleet(f), f.owner), f.edge.done / f.edge.km)[0];
}
/** Le chemin qui reste à parcourir, ou celui d'un ordre que l'on prépare. */
export function forcePath(g, f, preview = null) {
  const sea = g.isFleet(f), out = [];
  let u = f.at;
  if (preview) out.push(forceAt(g, f));
  else if (f.edge) { out.push(...cutLine(lineOf(g, f.edge.from, f.edge.to, sea, f.owner), f.edge.done / f.edge.km)[1]); u = f.edge.to; }
  else out.push(g.forcePos(f));
  for (const v of preview || f.route.slice(f.edge ? 1 : 0)) { if (u != null && u !== v) out.push(...lineOf(g, u, v, sea, f.owner)); else out.push([g.sites[v].x, g.sites[v].y]); u = v; }
  return out;
}
