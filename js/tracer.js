// Le tracé naturel des routes neuves et des canaux : on cherche le chemin le moins pénible à travers le relief, sans tomber à l'eau ni passer deux fois le même fleuve, puis on l'adoucit.
// Seul le dessin change : longueur, coût et durée des trajets restent ceux du moteur. Le même couple de points donne toujours le même tracé.
import { LAND_RINGS } from './data/land.js';
import { RIVERS, MOUNTS } from './data/relief.js';
import { project, unproject, WORLD_W, WORLD_H } from './geo.js';

const P = 0.1, W = Math.ceil(WORLD_W / P) + 1, H = Math.ceil(WORLD_H / P) + 1;
let G = null;
/** Les fleuves tels qu'on les dessine : la même courbe, en points serrés. */
let FL = null;
export function cours() {
  if (FL) return FL; FL = RIVERS.map((r) => {
    const Q = r.pts.map(([la, lo]) => project(la, lo)), out = [Q[0]]; let c = Q[0];
    for (let i = 1; i < Q.length - 1; i++) { const m = [(Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2]; for (let t = 0.25; t <= 1; t += 0.25) { const u = 1 - t; out.push([u * u * c[0] + 2 * u * t * Q[i][0] + t * t * m[0], u * u * c[1] + 2 * u * t * Q[i][1] + t * t * m[1]]); } c = m; }
    out.push(Q[Q.length - 1]); return { nom: r.name || '', major: !!r.major, pts: out };
  }); return FL;
}
function grille() {
  if (G) return G; const terre = new Uint8Array(W * H), mont = new Float32Array(W * H), eau = new Uint8Array(W * H), L = LAND_RINGS.map((r) => r.map(([lo, la]) => project(la, lo)));
  const X = Array.from({ length: H }, () => []); for (const r of L) for (let i = 0, k = r.length - 1; i < r.length; k = i++) { const [x1, y1] = r[k], [x2, y2] = r[i]; if (y1 === y2) continue; for (let j = Math.max(0, Math.ceil(Math.min(y1, y2) / P)); j < H && j * P < Math.max(y1, y2); j++) X[j].push(x1 + (x2 - x1) * (j * P - y1) / (y2 - y1)); }
  X.forEach((T, j) => { T.sort((a, b) => a - b); for (let k = 0; k + 1 < T.length; k += 2) for (let i = Math.max(0, Math.ceil(T[k] / P)); i <= Math.min(W - 1, T[k + 1] / P); i++) terre[j * W + i] = 1; });
  const R = 7, S2 = 2 * 3 * 3; for (const [lo, la, h] of MOUNTS) { const [x, y] = project(la, lo), ci = Math.round(x / P), cj = Math.round(y / P); for (let j = Math.max(0, cj - R); j <= Math.min(H - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(W - 1, ci + R); i++) mont[j * W + i] += h * Math.exp(-((i - ci) ** 2 + (j - cj) ** 2) / S2); }
  for (const r of cours()) for (let k = 1; k < r.pts.length; k++) { const [ax, ay] = r.pts[k - 1], [bx, by] = r.pts[k], n = Math.ceil(Math.hypot(bx - ax, by - ay) / (P / 2)) || 1; for (let t = 0; t <= n; t++) { const i = Math.round((ax + (bx - ax) * t / n) / P), j = Math.round((ay + (by - ay) * t / n) / P); if (i >= 0 && j >= 0 && i < W && j < H) eau[j * W + i] = 1; } }
  return (G = { terre, mont, eau });
}
const h2 = (i, j, s) => { const n = Math.imul(i * 374761393 + j * 668265263 + s * 2147483647, 1274126177); return ((n ^ (n >>> 15)) >>> 0) / 4294967295; };
/** Un relief doux qui n'est pas sur la carte : collines, bosquets, marais. Il donne du mouvement aux routes de plaine. */
function doux(i, j) { let v = 0; for (const [p, k, s] of [[9, 0.6, 1], [4, 0.4, 2]]) { const x = i / p, y = j / p, a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); v += k * ((h2(a, b, s) * (1 - u) + h2(a + 1, b, s) * u) * (1 - w) + (h2(a, b + 1, s) * (1 - u) + h2(a + 1, b + 1, s) * u) * w); } return v; }
const VOIS = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j); if (d && [[1, 0], [1, 1], [2, 1], [3, 1], [3, 2]].some(([a, b]) => (Math.abs(i) === a && Math.abs(j) === b) || (Math.abs(i) === b && Math.abs(j) === a))) VOIS.push([i, j, d]); }

function chemin(a, b, canal) {
  const g = grille(), d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(0.8, d * 0.35), i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - m) / P)), i1 = Math.min(W - 1, Math.ceil((Math.max(a[0], b[0]) + m) / P)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m) / P)), j1 = Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) + m) / P)), w = i1 - i0 + 1, n = w * (j1 - j0 + 1);
  const D = new Float64Array(n).fill(Infinity), pr = new Int32Array(n).fill(-1), fait = new Uint8Array(n), si = Math.round(a[0] / P) - i0, sj = Math.round(a[1] / P) - j0, ti = Math.round(b[0] / P) - i0, tj = Math.round(b[1] / P) - j0, but = tj * w + ti, pres = (i, j) => Math.min(Math.hypot(i - si, j - sj), Math.hypot(i - ti, j - tj)) < 2.5;
  const C = new Float32Array(n); for (let j = 0; j <= j1 - j0; j++) for (let i = 0; i < w; i++) { const k = (j + j0) * W + i + i0, mt = Math.min(3, g.mont[k]); C[j * w + i] = pres(i, j) ? 1 : 1 + mt * (canal ? 2.4 : 1.3) + doux(i + i0, j + j0) * (canal ? 0.5 : 1.1) + (g.eau[k] ? (canal ? 5 : 3.5) : 0) + (g.terre[k] ? 0 : 40); }
  // petit tas binaire
  const T = [], V = [], pousse = (v, x) => { let k = T.length; T.push(v); V.push(x); while (k) { const p = (k - 1) >> 1; if (T[p] <= T[k]) break; [T[p], T[k]] = [T[k], T[p]]; [V[p], V[k]] = [V[k], V[p]]; k = p; } }, tire = () => { const x = V[0], t = T.pop(), v = V.pop(); if (T.length) { T[0] = t; V[0] = v; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= T.length) break; if (c + 1 < T.length && T[c + 1] < T[c]) c++; if (T[k] <= T[c]) break; [T[c], T[k]] = [T[k], T[c]]; [V[c], V[k]] = [V[k], V[c]]; k = c; } } return x; };
  D[sj * w + si] = 0; pousse(0, sj * w + si);
  while (T.length) {
    const u = tire(); if (fait[u]) continue; fait[u] = 1; if (u === but) break; const ui = u % w, uj = (u / w) | 0;
    for (const [di, dj, l] of VOIS) { const i = ui + di, j = uj + dj; if (i < 0 || j < 0 || i >= w || j > j1 - j0) continue; const v = j * w + i; if (fait[v]) continue; const mi = C[((uj + j) >> 1) * w + ((ui + i) >> 1)], c = D[u] + l * (C[u] + C[v] + 2 * mi) / 4; if (c < D[v]) { D[v] = c; pr[v] = u; pousse(c + Math.hypot(i - ti, j - tj), v); } }
  }
  if (!fait[but]) return null; const L = []; for (let u = but; u !== -1; u = pr[u]) L.push([(u % w + i0) * P, (((u / w) | 0) + j0) * P]); L.reverse(); L[0] = a; L[L.length - 1] = b; return L;
}
/** Moins de points, et des angles arrondis. */
function adoucir(L) {
  const garde = new Set([0, L.length - 1]), coupe = (i, j) => { if (j - i < 2) return; const [ax, ay] = L[i], dx = L[j][0] - ax, dy = L[j][1] - ay, q = dx * dx + dy * dy || 1; let k = -1, v = 0.045; for (let n = i + 1; n < j; n++) { const t = Math.max(0, Math.min(1, ((L[n][0] - ax) * dx + (L[n][1] - ay) * dy) / q)), d = Math.hypot(L[n][0] - ax - t * dx, L[n][1] - ay - t * dy); if (d > v) { v = d; k = n; } } if (k > 0) { garde.add(k); coupe(i, k); coupe(k, j); } }; coupe(0, L.length - 1);
  let Q = [...garde].sort((x, y) => x - y).map((k) => L[k]); for (let t = 0; t < 2 && Q.length > 2; t++) { const R = [Q[0]]; for (let k = 0; k < Q.length - 1; k++) { const [x, y] = Q[k], [u, v] = Q[k + 1]; if (k) R.push([x * 0.75 + u * 0.25, y * 0.75 + v * 0.25]); if (k < Q.length - 2) R.push([x * 0.25 + u * 0.75, y * 0.25 + v * 0.75]); } R.push(Q[Q.length - 1]); Q = R; }
  return Q;
}
/** En plaine rase, rien ne détourne la route : elle ondule à peine, comme un vrai chemin. */
function onduler(a, b, d) { const s = h2(Math.round(a[0] * 50), Math.round(b[1] * 50), 3) - 0.5, c = h2(Math.round(b[0] * 50), Math.round(a[1] * 50), 4) - 0.5, m = Math.min(0.22, d * 0.1), nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, L = []; for (let k = 0; k <= 8; k++) { const t = k / 8, e = m * ((s < 0 ? -0.5 : 0.5) + s) * Math.sin(Math.PI * t) + m * 0.7 * c * Math.sin(2 * Math.PI * t); L.push([a[0] + (b[0] - a[0]) * t + nx * e, a[1] + (b[1] - a[1]) * t + ny * e]); } L[0] = a; L[8] = b; return L; }
const CACHE = new Map();
/** Le tracé entre deux points du monde, toujours le même dans un sens ou dans l'autre. */
export function tracer(a, b, canal = false) {
  const inv = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]), [p, q] = inv ? [b, a] : [a, b], k = `${p[0].toFixed(3)},${p[1].toFixed(3)}|${q[0].toFixed(3)},${q[1].toFixed(3)}|${canal ? 1 : 0}`; let L = CACHE.get(k);
  if (!L) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); const C = d > 0.35 && d < 30 ? chemin(p, q, canal) : null; L = C ? adoucir(C) : [p, q]; if (L.length < 4 && !canal && d > 0.1) L = onduler(p, q, d); if (CACHE.size > 3000) CACHE.clear(); CACHE.set(k, L); }
  return inv ? [...L].reverse() : L;
}

// ---------- les canaux rejoignent l'eau ----------
let COTE = null;
const cote = () => (COTE ||= LAND_RINGS.flatMap((r) => r.map(([lo, la], i) => { const q = r[(i + 1) % r.length]; return [project(la, lo), project(q[1], q[0])]; })));
function surSegs(p, vers, S, max) { let b = null, v = max; for (const [s, t] of S) { if (Math.min(s[0], t[0]) > p[0] + max || Math.max(s[0], t[0]) < p[0] - max || Math.min(s[1], t[1]) > p[1] + max || Math.max(s[1], t[1]) < p[1] - max) continue; const dx = t[0] - s[0], dy = t[1] - s[1], q = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - s[0]) * dx + (p[1] - s[1]) * dy) / q)), x = s[0] + k * dx, y = s[1] + k * dy, d = Math.hypot(x - p[0], y - p[1]), c = d + 0.25 * (Math.hypot(x - vers[0], y - vers[1]) - Math.hypot(p[0] - vers[0], p[1] - vers[1])); if (d < max && c < v) { v = c; b = [x, y]; } } return b; }
const SEG = new Map(), segs = (nom) => { if (!SEG.has(nom)) SEG.set(nom, cours().filter((r) => !nom || r.nom === nom).flatMap((r) => r.pts.slice(1).map((p, i) => [r.pts[i], p]))); return SEG.get(nom); };
/** Où l'ouvrage touche l'eau près d'une ville : au milieu du lit de son fleuve, sinon sur la côte ou la rive, sinon à la ville. */
export function ancre(s, vers, fleuve = null, port = false) {
  const p = [s.x, s.y], f = fleuve && surSegs(p, vers, segs(fleuve), 0.6), c = port && surSegs(p, vers, cote(), 0.6); if (f && !(c && Math.hypot(c[0] - p[0], c[1] - p[1]) < 0.5 * Math.hypot(f[0] - p[0], f[1] - p[1]))) return { p: f, t: 'fleuve' }; if (c) return { p: c, t: 'mer' }; return { p, t: null };
}
export const enLatLon = (L) => L.map(([x, y]) => unproject(x, y));
