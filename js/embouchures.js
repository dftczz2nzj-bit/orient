/** Les bouches : là où un fleuve (ou un canal) atteint la mer, sa forme est découpée dans la côte. Rives et rivage ne font qu'un seul contour. */
import { RIVERS } from './data/relief.js';
import { BBOX } from './data/land.js';
import { cours } from './tracer.js';
import { merKm } from './lacs.js';

let M = null;
/** { pts: axe du fleuve depuis la côte vers l'amont, n: direction du large, nom, lat, lon, major, imp } */
export function embouchures() {
  if (M) return M;
  const tot = {}; for (const r of RIVERS) if (r.name) tot[r.name] = (tot[r.name] || 0) + r.pts.length; const mx = Math.max(...Object.values(tot)); M = [];
  cours().forEach((r, k) => { for (const b of r.bouches) { const q = RIVERS[k].pts[b.fin ? RIVERS[k].pts.length - 1 : 0]; if (q[0] >= BBOX.latMax - 0.05 || q[0] <= BBOX.latMin + 0.05 || q[1] >= BBOX.lonMax - 0.05 || q[1] <= BBOX.lonMin + 0.05) continue; M.push({ lac: merKm(q[0], q[1], 40) >= 40, pts: b.pts, n: b.n, large: b.large, cote: b.cote, nom: r.nom, lat: q[0], lon: q[1], major: r.major, imp: Math.min(1, Math.pow((tot[r.nom] || 4) / mx, 0.55) * (r.major ? 1 : 0.7)) }); } });
  return M;
}
const clair = (c) => (c[0] === '#' ? c.slice(0, 7) + '00' : c.replace(/[\d.]+\)$/, '0)'));

/** Les deux rives d'une bouche de largeur w : droites en amont, évasées, puis arrondies pour rejoindre la côte sans angle, et prolongées au large. moins : retrait vers l'eau. */
function rives(m, w, s) {
  const P = m.pts, D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const T = D[D.length - 1], libre = m.cote ?? 1, ev = Math.max(0, Math.min(0.8, libre / (w / 2) - 1)), r = Math.max(0.0005, Math.min(w * 0.9, T * 0.4, libre - w / 2 * (1 + ev))), L = Math.min(T, Math.max(w * 7, 22 / s)), ext = Math.min(Math.max(0.12, w * 1.5), Math.max(0.01, (m.large ?? 1) * 0.45));
  const at = (a) => { if (a <= 0) return [P[0][0] - m.n[0] * a, P[0][1] - m.n[1] * a]; let i = 1; while (i < D.length - 1 && D[i] < a) i++; const t = Math.min(1, (a - D[i - 1]) / (D[i] - D[i - 1] || 1)); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
  const A = [-ext, -ext * 0.75, -ext / 2, -ext / 4]; for (const k of [0, 0.02, 0.06, 0.13, 0.23, 0.36, 0.52, 0.7, 0.85, 1]) A.push(r * k); for (let k = 1; k <= 14; k++) if (L > r) A.push(r + (L - r) * k / 14);
  const e = Math.max(w * 0.25, 0.004), G = [], R = [], X = A.map((a) => { const p = at(a), u = at(a - e), v = at(a + e), l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, q = Math.max(0, 1 - Math.max(0, a) / L), c = Math.max(0, r - Math.max(0, a)); return { p, x: -(v[1] - u[1]) / l, y: (v[0] - u[0]) / l, h: Math.max(0.0005, (w / 2 * (1 + ev * q * q) + r - Math.sqrt(Math.max(0, r * r - c * c))) * (a < 0 && libre < w / 2 ? 1 + (libre / (w / 2) - 1) * Math.min(1, -a / ext * 1.3) : 1)) }; });   // dans un chenal plus étroit que lui, il se resserre en entonnoir
  return { X, bord: (moins) => { G.length = R.length = 0; for (const { p, x, y, h } of X) { const d = Math.max(0, h - moins); G.push([p[0] + x * d, p[1] + y * d]); R.push([p[0] - x * d, p[1] - y * d]); } return [[...G], [...R]]; }, amont: at(L), cote: at(0) };
}
const suite = (c, L, deb = true) => L.forEach(([x, y], i) => (i || !deb ? c.lineTo(x, y) : c.moveTo(x, y)));

/**
 * Trace la côte et ouvre les bouches (contexte en coordonnées du monde).
 * terre : chemin des terres ; B : [{ m: embouchure, w, eau }] ; o : { cote, trait, mer, s, vue: [x0, y0, x1, y1] }.
 */
export function dessinerCote(ctx, terre, B, o) {
  const [x0, y0, x1, y1] = o.vue, V = B.filter(({ m, w }) => m.n && m.pts.length > 1 && m.pts[0][0] > x0 - 1 - w && m.pts[0][0] < x1 + 1 + w && m.pts[0][1] > y0 - 1 - w && m.pts[0][1] < y1 + 1 + w).map((b) => ({ ...b, f: rives(b.m, b.w, o.s) }));
  // 1. les rives, sur terre seulement ; elles s'effacent vers l'amont, où le fleuve a les siennes
  ctx.save(); ctx.clip(terre, 'evenodd'); ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.lineWidth = o.trait; ctx.setLineDash([]);
  for (const { f } of V) { const g = ctx.createLinearGradient(...f.cote, ...f.amont); g.addColorStop(0, o.cote); g.addColorStop(0.45, o.cote); g.addColorStop(1, clair(o.cote)); ctx.strokeStyle = g; for (const L of f.bord(0)) { ctx.beginPath(); suite(ctx, L); ctx.stroke(); } }
  // 2. l'eau, entre les rives : du fleuve à la mer sans marche de couleur
  for (const { f, eau, mer } of V) { const [G, R] = f.bord(o.trait / 2), g = ctx.createLinearGradient(...f.cote, ...f.amont); g.addColorStop(0, mer || o.mer || eau); g.addColorStop(0.9, eau); g.addColorStop(1, clair(eau)); ctx.fillStyle = g; ctx.beginPath(); suite(ctx, G); suite(ctx, R.reverse(), false); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // 3. la côte, sauf devant les bouches
  ctx.save(); if (V.length <= 60) for (const { f } of V) { const [G, R] = f.bord(o.trait / 2), p = new Path2D(); p.rect(x0 - 9, y0 - 9, x1 - x0 + 18, y1 - y0 + 18); suite(p, G); suite(p, R.reverse(), false); p.closePath(); ctx.clip(p, 'evenodd'); }
  ctx.lineWidth = o.trait; ctx.strokeStyle = o.cote; ctx.lineJoin = 'round'; ctx.stroke(terre); ctx.restore();
}
