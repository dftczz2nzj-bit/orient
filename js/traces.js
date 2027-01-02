/** La forme des routes, la même sur la carte du jeu et sur la carte stratégique. */
import { project } from './geo.js';
import { tracer } from './tracer.js';

/** Courbe douce passant par les points [lat, lon] d'un tracé. */
export function seaCurve(p, path) {
  const pts = path.map(([lat, lon]) => project(lat, lon));
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  }
  const l = pts[pts.length - 1];
  p.lineTo(l[0], l[1]);
}

/** Une route ouverte en cours de partie n'a que ses deux bouts : on lui trouve un chemin à travers le relief. Les routes d'origine gardent leur dessin. */
export const routeNeuve = (r) => r.path?.length === 2;
export function pointsNeufs(a, b) { return tracer([a.x, a.y], [b.x, b.y]); }
function courbePts(p, pts) { p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); const l = pts[pts.length - 1]; p.lineTo(l[0], l[1]); }
/** Ajoute à p (un chemin du monde) une route neuve ou à naître. */
export function traceNeuve(p, a, b) { courbePts(p, pointsNeufs(a, b)); }

/** Points de la courbe de Bézier d'une route sans tracé (toujours la même pour un tronçon). */
function courbe(r, a, b) {
  const h = (Math.imul(r.a + 1, 73856093) ^ Math.imul(r.b + 1, 19349663)) >>> 0;
  const r1 = ((h & 0xffff) / 65535 - 0.5) * 2, r2 = (((h >>> 16) & 0xffff) / 65535 - 0.5) * 2;
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, bend = Math.min(len * 0.2, 0.55);
  return [a.x + dx * 0.3 + nx * r1 * bend, a.y + dy * 0.3 + ny * r1 * bend, a.x + dx * 0.7 + nx * r2 * bend, a.y + dy * 0.7 + ny * r2 * bend];
}

/** Ajoute à p la route terrestre r, de a vers b. */
export function traceRoute(p, r, a, b) {
  if (routeNeuve(r)) { traceNeuve(p, a, b); return; }
  if (r.path) { seaCurve(p, r.path); return; }
  p.moveTo(a.x, a.y); p.bezierCurveTo(...courbe(r, a, b), b.x, b.y);
}

/** Le milieu de la route, pour y poser un repère. */
export function milieuRoute(r, a, b) {
  if (r.path) {
    const pts = routeNeuve(r) ? pointsNeufs(a, b) : r.path.map(([lat, lon]) => project(lat, lon)), L = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
    let d = L.reduce((t, l) => t + l, 0) / 2, i = 0; while (i < L.length - 1 && d > L[i]) d -= L[i++];
    const t = L[i] ? d / L[i] : 0; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];
  }
  const [x1, y1, x2, y2] = courbe(r, a, b); return [(a.x + 3 * x1 + 3 * x2 + b.x) / 8, (a.y + 3 * y1 + 3 * y2 + b.y) / 8];
}

/** Les points où passe vraiment la plume : les virages sont arrondis, le trait ne touche pas les angles. */
function arrondis(Q) {
  if (Q.length < 3) return Q; const L = [Q[0]]; let p = Q[0];
  for (let i = 1; i < Q.length - 1; i++) { const c = Q[i], f = [(c[0] + Q[i + 1][0]) / 2, (c[1] + Q[i + 1][1]) / 2]; for (const t of [0.33, 0.67, 1]) { const u = 1 - t; L.push([u * u * p[0] + 2 * u * t * c[0] + t * t * f[0], u * u * p[1] + 2 * u * t * c[1] + t * t * f[1]]); } p = f; }
  L.push(Q[Q.length - 1]); return L;
}
/** Le trait d'une route à naître entre deux points du monde. */
export const pointsAVenir = (a, b) => arrondis(tracer(a, b));
/** La route en une suite de points : de quoi mesurer à quelle distance un doigt en est tombé. */
export function pointsRoute(r, a, b) {
  if (routeNeuve(r)) return arrondis(pointsNeufs(a, b));
  if (r.path) return arrondis(r.path.map(([lat, lon]) => project(lat, lon)));
  const [x1, y1, x2, y2] = courbe(r, a, b), L = [];
  for (let k = 0; k <= 8; k++) { const t = k / 8, u = 1 - t; L.push([u * u * u * a.x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * b.x, u * u * u * a.y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * b.y]); }
  return L;
}
