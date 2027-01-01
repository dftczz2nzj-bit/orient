// Les lacs de la carte : leur rive (celle du fond de carte) et les eaux que les barques y sillonnent.
import { BBOX, LAND_RINGS } from './data/land.js';

/** Un point au milieu de l'eau suffit à retrouver chaque lac dans le fond de carte. Le 1 final : eau salée, qui n'arrose pas les terres.
    N'y sont pas les retenues modernes, les salines ni les lagunes. */
const LACS = [
  ['Lac Tana', 12, 37.3], ['Lac Victoria', -1, 33], ['Lac Albert', 1.7, 30.9], ['Lac Édouard', -0.4, 29.6], ['Lac Kivu', -2.01, 28.89], ['Lac Tanganyika', -6, 29.6], ['Lac Moero', -9, 28.7], ['Lac Rukwa', -7.8, 32.2], ['Lac Kyoga', 1.5, 33], ['Lac Turkana', 3.5, 36.1, 1], ['Lac Abaya', 6.3, 37.9, 1],
  ['Lac de Van', 38.6, 42.9, 1], ['Lac d’Ourmia', 37.7, 45.45, 1], ['Lac Sevan', 40.35, 45.3], ['Mer d’Aral', 44.8, 59.5, 1], ['Mer d’Aral', 46.4, 60.8, 1], ['Lac Balkhach', 46.2, 74.4], ['Issyk-Koul', 42.4, 77.3, 1], ['Lac Alakol', 46.1, 81.8, 1], ['Lac Zaïssan', 48, 84, 0], ['Lac Bosten', 42, 87.1],
  ['Lac Kokonor', 36.9, 100.2, 1], ['Lac Namtso', 30.7, 90.5, 1], ['Lac Siling', 31.8, 89, 1], ['Lac Zhari Namtso', 30.9, 85.6, 1], ['Lac Khar-Us', 48.1, 92.4], ['Lac Khyargas', 49.1, 93.3, 1], ['Lac Khar', 47.92, 93.28], ['Lac Hulun', 49, 117.4], ['Lac Khanka', 45, 132.4],
  ['Lac Tai', 31.2, 120.2], ['Lac Poyang', 29.1, 116.3], ['Lac Hongze', 33.3, 118.6], ['Tonlé Sap', 12.84, 103.98], ['Lac Toba', 2.63, 98.89],
];
/** Jusqu'où une ville peut tenir son port sur le lac : Gondar a le sien à Gorgora, sur le lac Tana. */
export const RIVE_LAC = 35;
/** « Lac Tana » dans une phrase : « le lac Tana ». */
export const eauDite = (nom) => (/^(Lac|Canal) /.test(nom) ? `le ${nom[0].toLowerCase()}${nom.slice(1)}` : /^Mer /.test(nom) ? `la m${nom.slice(1)}` : nom);
const R = Math.PI / 180, KMD = 6371 * R;
const dans = (r, la, lo) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [x1, y1] = r[j], [x2, y2] = r[i]; if ((y1 > la) !== (y2 > la) && lo < (x2 - x1) * (la - y1) / (y2 - y1) + x1) c = !c; } return c; };

let TOUS = null;
/** Les lacs : { nom, sale, r: rive [lon, lat], bb, pts: nœuds [lat, lon], liens: [a, b] }. */
export function lacs() {
  if (TOUS) return TOUS; TOUS = [];
  const B = LAND_RINGS.map((r) => { let a = 99, b = -99, c = 999, d = -999; for (const [x, y] of r) { if (y < a) a = y; if (y > b) b = y; if (x < c) c = x; if (x > d) d = x; } return [a, b, c, d]; });
  for (const [nom, la, lo, sale] of LACS) {
    let r = null, bb = null, A = Infinity;   // la plus petite boucle qui entoure ce point
    LAND_RINGS.forEach((q, k) => { const b = B[k], s = (b[1] - b[0]) * (b[3] - b[2]); if (s < A && la > b[0] && la < b[1] && lo > b[2] && lo < b[3] && dans(q, la, lo)) { A = s; r = q; bb = b; } });
    if (!r || A > 60 || TOUS.some((l) => l.r === r)) continue;
    const kx = Math.cos((bb[0] + bb[1]) / 2 * R); let aire = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) aire += r[j][0] * r[i][1] - r[i][0] * r[j][1]; aire = Math.abs(aire) / 2 * KMD * KMD * kx;
    const pas = Math.max(6, Math.min(18, Math.sqrt(aire) / 8)), dy = pas / KMD, dx = dy / kx, N = new Map(), pts = [], liens = [];
    const ny = Math.ceil((bb[1] - bb[0]) / dy), nx = Math.ceil((bb[3] - bb[2]) / dx);
    for (let i = 0; i < ny; i++) for (let j = 0; j < nx; j++) { const p = [bb[0] + (i + 0.5) * dy, bb[2] + (j + 0.5) * dx]; if (dans(r, ...p)) N.set(i * 1000 + j, pts.push(p) - 1); }
    if (!pts.length) pts.push([la, lo]);
    const g = pts.map((_, i) => i), tete = (i) => (g[i] === i ? i : (g[i] = tete(g[i]))), lie = (a, b) => { liens.push([a, b]); g[tete(a)] = tete(b); };
    for (const [k, a] of N) for (const v of [1, 999, 1000, 1001]) { const b = N.get(k + v); if (b != null && [0.25, 0.5, 0.75].every((t) => dans(r, pts[a][0] + (pts[b][0] - pts[a][0]) * t, pts[a][1] + (pts[b][1] - pts[a][1]) * t))) lie(a, b); }
    // les bassins que sépare un goulet plus étroit que la maille se rejoignent au plus court
    for (;;) { let m = null, v = Infinity; for (let a = 0; a < pts.length; a++) if (tete(a) !== tete(0)) for (let b = 0; b < pts.length; b++) if (tete(b) === tete(0)) { const d = (pts[a][0] - pts[b][0]) ** 2 + ((pts[a][1] - pts[b][1]) * kx) ** 2; if (d < v) { v = d; m = [a, b]; } } if (!m) break; lie(...m); }
    TOUS.push({ nom, sale: !!sale, r, bb, aire, kx, pts, liens });
  }
  return TOUS;
}
/** Le lac dont la rive est à moins de max km de ce point : { l, d, dans, rive: [lat, lon], n: nœud le plus proche }, ou null. Sur l'eau, d vaut 0. */
export function lacPres(lat, lon, max = RIVE_LAC) {
  let best = null; const m = max / KMD;
  for (const l of lacs()) {
    if (lat < l.bb[0] - m || lat > l.bb[1] + m || lon < l.bb[2] - m / l.kx || lon > l.bb[3] + m / l.kx) continue;
    let v = Infinity, rive = null;
    for (let i = 0, j = l.r.length - 1; i < l.r.length; j = i++) {
      const [x1, y1] = l.r[j], [x2, y2] = l.r[i], a = (x2 - x1) * l.kx, b = y2 - y1, q = a * a + b * b, t = q ? Math.max(0, Math.min(1, ((lon - x1) * l.kx * a + (lat - y1) * b) / q)) : 0, d = Math.hypot((lon - x1) * l.kx - t * a, lat - y1 - t * b) * KMD;
      if (d < v) { v = d; rive = [y1 + t * b, x1 + t * (x2 - x1)]; }
    }
    const eau = dans(l.r, lat, lon), d = eau ? 0 : v; if (d > max || (best && d >= best.d)) continue;
    best = { l, d, dans: eau, rive };
  }
  if (best) { const { l, rive } = best; let v = Infinity; l.pts.forEach((p, n) => { const d = (p[0] - rive[0]) ** 2 + ((p[1] - rive[1]) * l.kx) ** 2; if (d < v) { v = d; best.n = n; } }); }
  return best;
}
/** Un point de la terre ferme, à quelques kilomètres de la rive la plus proche : de quoi y bâtir. */
export function surLaRive(p, km = 3) {
  const [la, lo] = p.rive, d = km / KMD; let best = null, v = -1;
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = [la + d * Math.sin(a), lo + d * Math.cos(a) / p.l.kx]; if (dans(p.l.r, ...q)) continue; const w = Math.min(...p.l.r.map(([x, y]) => (y - q[0]) ** 2 + ((x - q[1]) * p.l.kx) ** 2)); if (w > v) { v = w; best = q; } }
  return best || p.rive;
}

/** Distance (km) de la mer ouverte la plus proche, Méditerranée et mer Noire comprises. Les eaux enfermées dans les terres (Caspienne, Aral, grands lacs) et leurs îles ne comptent pas. */
let OUV = null;
export function merKm(lat, lon, max = 200) {
  OUV ||= (() => {
    const B = LAND_RINGS.map((r) => r.reduce((b, [x, y]) => [Math.min(b[0], y), Math.max(b[1], y), Math.min(b[2], x), Math.max(b[3], x)], [99, -99, 999, -999])), bord = (v, w) => Math.abs(v - w) < 0.02;
    return LAND_RINGS.map((r, k) => ({ r, b: B[k] })).filter(({ r }, k) => { const la = (r[0][1] + r[1][1]) / 2, lo = (r[0][0] + r[1][0]) / 2; return !LAND_RINGS.some((q, m) => m !== k && la > B[m][0] && la < B[m][1] && lo > B[m][2] && lo < B[m][3] && dans(q, la, lo)); })
      .map(({ r, b }) => ({ b, L: r.map((p, i) => [r[(i || r.length) - 1], p]).filter(([p, q]) => ![[0, BBOX.lonMin], [0, BBOX.lonMax], [1, BBOX.latMin], [1, BBOX.latMax]].some(([c, v]) => bord(p[c], v) && bord(q[c], v))) }));   // le bord de la carte n'est pas une côte
  })();
  const k = Math.cos(lat * R); let v = max / KMD; for (const { b, L } of OUV) {
    if (lat < b[0] - v || lat > b[1] + v || lon < b[2] - v / k || lon > b[3] + v / k) continue;
    if (lat < -9.3 && lon > 33.5 && lon < 35.3) return max;   // le lac Malawi, coupé par le bord de la carte
    for (const [p, q] of L) { const ax = (p[0] - lon) * k, ay = p[1] - lat, dx = (q[0] - p[0]) * k, dy = q[1] - p[1], n = dx * dx + dy * dy, t = n ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / n)) : 0, d = Math.hypot(ax + t * dx, ay + t * dy); if (d < v) v = d; }
  } return v * KMD;
}
