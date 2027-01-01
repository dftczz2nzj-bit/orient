/** Embouchures : là où un fleuve touche une côte, le trait de côte s'ouvre et remonte le long des deux rives. */
import { RIVERS } from './data/relief.js';
import { LAND_RINGS, BBOX } from './data/land.js';
import { project } from './geo.js';
import { cours } from './tracer.js';

let M = null;
export function embouchures() {
  if (M) return M;
  const segs = [];
  for (const r of LAND_RINGS) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; segs.push([project(a[1], a[0]), project(b[1], b[0])]); }
  const dist = (p) => { let m = 1e9; for (const [a, b] of segs) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)); } return m; };
  const tot = {}; for (const r of RIVERS) if (r.name) tot[r.name] = (tot[r.name] || 0) + r.pts.length; const mx = Math.max(...Object.values(tot));
  const P = cours().map((r) => r.pts);   // la courbe même du fleuve : la bouche la suit exactement
  M = [];
  RIVERS.forEach((r, n) => {
    for (const fin of [false, true]) {
      const pts = fin ? [...P[n]].reverse() : P[n], [lat, lon] = r.pts[fin ? r.pts.length - 1 : 0];
      if (lat >= BBOX.latMax - 0.05 || lat <= BBOX.latMin + 0.05 || lon >= BBOX.lonMax - 0.05 || lon <= BBOX.lonMin + 0.05) continue;   // bord de la carte
      if (P.some((o, k) => k !== n && o.some((q) => Math.hypot(q[0] - pts[0][0], q[1] - pts[0][1]) < 0.12))) continue;   // confluent
      if (dist(pts[0]) > 0.04) continue;
      M.push({ pts, nom: r.name || '', lat, lon, major: !!r.major, imp: Math.min(1, Math.pow((tot[r.name] || 4) / mx, 0.55) * (r.major ? 1 : 0.7)) });
    }
  });
  return M;
}

const transparent = (c) => (c[0] === '#' ? c.slice(0, 7) + '00' : c.replace(/[\d.]+\)$/, '0)'));

/** Dessine une embouchure (contexte en coordonnées du monde). w : largeur du fleuve, s : zoom ; mer : couleur de la mer si elle n'est pas celle du fleuve. */
export function tracerEmbouchure(ctx, m, w, s, eau, cote, trait, bouche = 1.9, mer = null) {
  const L = Math.max(w * 10, 32 / s), [x0, y0] = m.pts[0];
  // on remonte le fleuve sur la longueur L
  const axe = [[x0, y0]]; let d = 0;
  for (let i = 1; i < m.pts.length && d < L; i++) { const [a, b] = axe[axe.length - 1], [c, e] = m.pts[i], l = Math.hypot(c - a, e - b); if (!l) continue; const t = Math.min(1, (L - d) / l); axe.push([a + (c - a) * t, b + (e - b) * t]); d += l * t; }
  if (axe.length < 2) return;
  const G = [], D = []; let fait = 0;
  for (let i = 0; i < axe.length; i++) {
    if (i) fait += Math.hypot(axe[i][0] - axe[i - 1][0], axe[i][1] - axe[i - 1][1]);
    const a = axe[Math.max(0, i - 1)], b = axe[Math.min(axe.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const q = Math.max(0, 1 - fait / d), h = w / 2 + q * (trait * 0.6 + w * 0.7 * q * q), nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h;
    G.push([axe[i][0] + nx, axe[i][1] + ny]); D.push([axe[i][0] - nx, axe[i][1] - ny]);
  }
  const poly = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
  // l'eau du fleuve s'évase, puis se fond dans la mer : le trait de côte s'efface à la bouche
  poly([...G].reverse().concat(D)); ctx.closePath(); { const f = axe[axe.length - 1]; if (mer) { const g = ctx.createLinearGradient(x0, y0, f[0], f[1]); g.addColorStop(0, mer); g.addColorStop(0.2, mer); g.addColorStop(1, eau); ctx.fillStyle = g; } else ctx.fillStyle = eau; } ctx.fill(); eau = mer || eau;   // couleurs différentes : l'eau du fleuve passe doucement à celle de la mer
  const R = w * bouche, g = ctx.createRadialGradient(x0, y0, 0, x0, y0, R); g.addColorStop(0, eau); g.addColorStop(0.55, eau); g.addColorStop(1, transparent(eau));
  ctx.beginPath(); ctx.arc(x0, y0, R, 0, 7); ctx.fillStyle = g; ctx.fill();
  // le trait de côte remonte le long des deux rives puis s'efface
  ctx.lineWidth = trait; ctx.lineCap = 'round';
  for (const rive of [G, D]) { const f = rive[rive.length - 1], gr = ctx.createLinearGradient(rive[0][0], rive[0][1], f[0], f[1]); gr.addColorStop(0, cote); gr.addColorStop(1, transparent(cote)); ctx.strokeStyle = gr; poly(rive); ctx.stroke(); }
}
