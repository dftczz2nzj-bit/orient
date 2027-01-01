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
    out.push(Q[Q.length - 1]); return { nom: r.name || '', major: !!r.major, pts: out, bouches: [] };
  });
  raccorder(FL);
  // les bouches : tout bout de fleuve qui touche le rivage sans rejoindre un autre cours arrive face au large
  const brut = FL.map((r) => r.pts);
  FL.forEach((r, k) => { for (const fin of [false, true]) { const L = fin ? [...r.pts].reverse() : r.pts, e = L[0]; if (brut.some((o, n) => n !== k && o.some((q) => Math.hypot(q[0] - e[0], q[1] - e[1]) < 0.12))) continue; let c = 0, d = 0; for (let i = 1; i < L.length - 2 && (d += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])) < 0.8; i++) if (d > 0.03 && !surTerre(...L[i])) c = i; const B = (c && versLaMer(L.slice(c), 0.15)) || versLaMer(L); if (!B) continue;   // il s'arrête à la première eau rencontrée
    r.bouches.push({ fin, ...B }); const q = Math.min(0.1, B.large * 0.4), N = [[B.pts[0][0] + B.n[0] * q, B.pts[0][1] + B.n[1] * q], ...B.pts]; r.pts = fin ? N.reverse() : N; } });
  raccorder(FL, true);   // le virage vers la mer a pu écarter un fleuve de ceux qui le rejoignaient
  return FL;
}
/** Aucun cours ne finit dans le vide : il s'arrête au premier fleuve qu'il rencontre, et les derniers kilomètres qui manquent jusqu'à un fleuve, un lac ou la mer sont comblés. */
function raccorder(F, encore = false) {
  const AVAL = new Set(['Soungari', 'Yuan']);   // leurs morceaux sont écrits de l'embouchure vers la source
  const long = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), B = F.map((r) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of r.pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, y0, x1, y1]; }), P = F.map((r) => r.pts);
  const proche = (k, q, max, meme = false) => { let b = null, v = max; P.forEach((L, n) => { if (n === k || (meme && F[n].nom !== F[k].nom) || q[0] < B[n][0] - max || q[0] > B[n][2] + max || q[1] < B[n][1] - max || q[1] > B[n][3] + max) return; for (let i = 1; i < L.length; i++) { const s = L[i - 1], dx = L[i][0] - s[0], dy = L[i][1] - s[1], t = Math.max(0, Math.min(1, ((q[0] - s[0]) * dx + (q[1] - s[1]) * dy) / (dx * dx + dy * dy || 1))), p = [s[0] + t * dx, s[1] + t * dy], d = long(p, q); if (d < v) { v = d; b = p; } } }); return b && { p: b, d: v }; };
  const N = F.map((r, k) => { let L = r.pts;
    { let d = 0, c = -1; for (let i = L.length - 2; i > 1 && (d += long(L[i], L[i + 1])) < 0.45; i--) { const x = d > 0.05 && proche(k, L[i], 0.03); if (x && !P.some((o, n) => n !== k && (long(o[o.length - 1], x.p) < 0.06 || long(o[0], x.p) < 0.06))) c = i; } if (c > 1) { L = L.slice(0, c + 1); r.bouches = r.bouches.filter((b) => !b.fin); } }   // il rencontre un fleuve avant son bout : il s'y jette là (sauf si c'est l'autre qui finit ici : un affluent)
    for (const fin of [true, false]) {
      if (encore && r.bouches.some((b) => b.fin === fin)) continue;
      const e = fin ? L[L.length - 1] : L[0], u = fin ? L[Math.max(0, L.length - 4)] : L[Math.min(L.length - 1, 3)], y = r.nom && proche(k, e, 0.5, true), z = (fin || AVAL.has(r.nom)) && proche(k, e, 0.16), x = z && (!y || z.d < y.d) ? z : y, m = fin && !encore && auRivage(e, 0.72), g = m && (!x || m.d < x.d) ? { ...m, mer: 1 } : x || null; if (!g || g.d < 0.004 || (g.mer && g.d < 0.08)) continue;
      const l = long(e, u) || 1; if (g.d > 0.1 && ((e[0] - u[0]) * (g.p[0] - e[0]) + (e[1] - u[1]) * (g.p[1] - e[1])) / (l * g.d) < (g.d > 0.5 ? 0.3 : -0.4)) continue;
      const a = [e[0] + (e[0] - u[0]) / l * g.d * 0.4, e[1] + (e[1] - u[1]) / l * g.d * 0.4], C = []; for (let t = 0.25; t <= 1; t += 0.25) { const w = 1 - t; C.push([w * w * e[0] + 2 * w * t * a[0] + t * t * g.p[0], w * w * e[1] + 2 * w * t * a[1] + t * t * g.p[1]]); } L = fin ? [...L, ...C] : [...C.reverse(), ...L];
    } return L; });
  N.forEach((L, k) => { F[k].pts = L; });
}
/** Le rivage en segments, rangés par carrés ; et de quel côté est l'eau. */
let RIV = null;
const rivage = () => { if (RIV) return RIV; const S = [], C = new Map(), Y = new Map(); for (const ring of LAND_RINGS) { const P = ring.map(([lo, la]) => project(la, lo)), n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], k = S.length; S.push([a, b, P, i]); for (let x = Math.floor(Math.min(a[0], b[0])); x <= Math.floor(Math.max(a[0], b[0])); x++) for (let y = Math.floor(Math.min(a[1], b[1])); y <= Math.floor(Math.max(a[1], b[1])); y++) { const c = x * 1000 + y; (C.get(c) || C.set(c, []).get(c)).push(k); } for (let y = Math.floor(Math.min(a[1], b[1])); y <= Math.floor(Math.max(a[1], b[1])); y++) (Y.get(y) || Y.set(y, []).get(y)).push(k); } } return (RIV = { S, C, Y }); };
export function surTerre(x, y) { const { S, Y } = rivage(); let c = false; for (const k of Y.get(Math.floor(y)) || []) { const [a, b] = S[k]; if ((a[1] > y) !== (b[1] > y) && x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) c = !c; } return c; }
/** Le point du rivage le plus proche, et la direction du large à cet endroit : { p, n, d }, ou null. */
export function auRivage(q, max = 0.12) {
  const { S, C } = rivage(); let b = null, v = max; for (let x = Math.floor(q[0]) - 1; x <= Math.floor(q[0]) + 1; x++) for (let y = Math.floor(q[1]) - 1; y <= Math.floor(q[1]) + 1; y++) for (const k of C.get(x * 1000 + y) || []) { const [s, t] = S[k], dx = t[0] - s[0], dy = t[1] - s[1], u = Math.max(0, Math.min(1, ((q[0] - s[0]) * dx + (q[1] - s[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(s[0] + u * dx - q[0], s[1] + u * dy - q[1]); if (d < v) { v = d; b = { p: [s[0] + u * dx, s[1] + u * dy], k }; } }
  if (!b) return null; const [, , P, i] = S[b.k], n = P.length, loin = (pas, j) => { let d = 0, a = b.p; for (let c = 0; c < 40; c++) { const z = P[((j % n) + n) % n], l = Math.hypot(z[0] - a[0], z[1] - a[1]); if (d + l >= 0.1) { const t = (0.1 - d) / (l || 1); return [a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t]; } d += l; a = z; j += pas; } return a; }, A = loin(-1, i), Z = loin(1, i + 1), l = Math.hypot(Z[0] - A[0], Z[1] - A[1]) || 1, N = [-(Z[1] - A[1]) / l, (Z[0] - A[0]) / l];
  const eau = (g) => [0.006, 0.012, 0.02, 0.035, 0.05, 0.08, 0.12].filter((r) => !surTerre(b.p[0] + g * N[0] * r, b.p[1] + g * N[1] * r)).length, e = eau(1) - eau(-1) || ((q[0] - b.p[0]) * N[0] + (q[1] - b.p[1]) * N[1] < 0 ? 1 : -1) * (surTerre(...q) && v > 0.01 ? 1 : 0); const vue = (n) => { let r = 0.004; while (r < 0.3 && !surTerre(b.p[0] + n[0] * r, b.p[1] + n[1] * r)) r += r < 0.03 ? 0.004 : 0.01; return r; }; let m = e ? (e > 0 ? N : [-N[0], -N[1]]) : null;
  if (!m || vue(m) < 0.04) { let meilleur = 0.008; for (let k = 0; k < 72; k++) { const t = k * Math.PI / 36, u = [Math.cos(t), Math.sin(t)], r = vue(u); if (r > meilleur + 1e-9) { meilleur = r; m = u; } }
    if (meilleur < 0.04) { let c = 0; for (let k = 0; k < 72; k++) { const t = k * Math.PI / 36, u = [Math.cos(t), Math.sin(t)]; let n = 0; for (let r = 0.02; r <= 0.16; r += 0.02) if (!surTerre(b.p[0] + u[0] * r, b.p[1] + u[1] * r)) n++; if (n > c) { c = n; m = u; } } } }   // à la pointe d'un chenal : on regarde dans l'axe où l'eau va le plus loin
  return m ? { p: b.p, n: m, d: v } : null;
}
/** L : un cours depuis son bout vers l'amont. Le même, dont les derniers kilomètres tournent pour se jeter face au large : { pts, n }, ou null s'il ne touche pas le rivage. */
export function versLaMer(L, max = 0.08) {
  const R = auRivage(L[0], max); if (!R) return null; { let i = 1, d = 0; while (i < L.length - 1 && (d += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])) < 0.15) i++; const g = Math.hypot(R.p[0] - L[i][0], R.p[1] - L[i][1]) || 1, v = [(R.p[0] - L[i][0]) / g, (R.p[1] - L[i][1]) / g]; if (v[0] * R.n[0] + v[1] * R.n[1] < 0.15 && [0.015, 0.03].every((r) => !surTerre(R.p[0] + v[0] * r, R.p[1] + v[1] * r))) R.n = v; }   // au fond d'un estuaire, il garde son élan plutôt que de faire demi-tour
  const jusque = (o, v, m) => { for (let r = 0.01; r < m; r += 0.01) if (surTerre(o[0] + v[0] * r, o[1] + v[1] * r)) return r; return m; }, large = jusque([R.p[0] + R.n[0] * 0.012, R.p[1] + R.n[1] * 0.012], R.n, 0.5), o = [R.p[0] + R.n[0] * Math.min(0.03, large / 2), R.p[1] + R.n[1] * Math.min(0.03, large / 2)], cote = Math.min(jusque(o, [-R.n[1], R.n[0]], 0.5), jusque(o, [R.n[1], -R.n[0]], 0.5)), serre = large < 0.025, fin = { n: R.n, large: serre ? 0.3 : large, cote: serre ? 0.5 : cote };   // la place qu'il y a devant et sur les côtés
  const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = D[D.length - 1];
  const q = tourner(L, R, D, T, surTerre); return q ? { pts: q, ...fin } : { pts: [R.p, ...L.slice(1)], ...fin };
}
/** Les derniers kilomètres d'un cours (L part de son bout) tournent pour arriver en R.p dans la direction R.n. */
function tourner(L, R, D, T, permis = () => true) {
  for (const l of [0.5, 0.35, 0.22, 0.12]) {
    if (l > T * 0.7) continue; let i = 1; while (D[i] < l) i++; const u = L[i], v = L[Math.min(L.length - 1, i + 1)], g = Math.hypot(u[0] - v[0], u[1] - v[1]) || 1, k = Math.hypot(u[0] - R.p[0], u[1] - R.p[1]) * 0.45, a = [u[0] + (u[0] - v[0]) / g * k, u[1] + (u[1] - v[1]) / g * k], b = [R.p[0] - R.n[0] * k, R.p[1] - R.n[1] * k], C = [];
    for (let j = 0; j <= 14; j++) { const t = j / 14, w = 1 - t; C.push([0, 1].map((z) => w ** 3 * R.p[z] + 3 * w * w * t * b[z] + 3 * w * t * t * a[z] + t ** 3 * u[z])); }
    if (C.slice(1, -1).every((p, j) => j < 1 || permis(...p))) return [...C, ...L.slice(i + 1)];
  } return null;
}
/** L : un canal depuis son point d'arrivée au milieu d'un fleuve. Le même, qui s'y jette d'équerre : { pts, n }. */
export function versLeFleuve(L, dir) {
  const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); let k = 1; while (k < L.length - 1 && D[k] < 0.2) k++; let n = [-dir[1], dir[0]]; if (n[0] * (L[k][0] - L[0][0]) + n[1] * (L[k][1] - L[0][1]) > 0) n = [-n[0], -n[1]]; return { pts: tourner(L, { p: L[0], n }, D, D[D.length - 1]) || L, n };
}
/** Les fleuves en latitudes et longitudes, bouches comprises. */
export const rivieres = () => cours().map((r, k) => ({ name: RIVERS[k].name, major: r.major, pts: r.pts.map(([x, y]) => unproject(x, y)) }));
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
function surSegs(p, vers, S, max) { let b = null, v = max; for (const [s, t] of S) { if (Math.min(s[0], t[0]) > p[0] + max || Math.max(s[0], t[0]) < p[0] - max || Math.min(s[1], t[1]) > p[1] + max || Math.max(s[1], t[1]) < p[1] - max) continue; const dx = t[0] - s[0], dy = t[1] - s[1], q = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - s[0]) * dx + (p[1] - s[1]) * dy) / q)), x = s[0] + k * dx, y = s[1] + k * dy, d = Math.hypot(x - p[0], y - p[1]), c = d + 0.25 * (Math.hypot(x - vers[0], y - vers[1]) - Math.hypot(p[0] - vers[0], p[1] - vers[1])); if (d < max && c < v) { v = c; b = [x, y]; const l = Math.sqrt(q); b.dir = [dx / l, dy / l]; } } return b; }
const SEG = new Map(), segs = (nom) => { if (!SEG.has(nom)) SEG.set(nom, cours().filter((r) => !nom || r.nom === nom).flatMap((r) => r.pts.slice(1).map((p, i) => [r.pts[i], p]))); return SEG.get(nom); };
/** Où l'ouvrage touche l'eau près d'une ville : au milieu du lit de son fleuve, sinon sur la côte ou la rive, sinon à la ville. */
export function ancre(s, vers, fleuve = null, port = false) {
  const p = [s.x, s.y], f = fleuve && surSegs(p, vers, segs(fleuve), 0.6), c = port && surSegs(p, vers, cote(), 0.6); if (f && !(c && Math.hypot(c[0] - p[0], c[1] - p[1]) < 0.5 * Math.hypot(f[0] - p[0], f[1] - p[1]))) return { p: f, t: 'fleuve', dir: f.dir, nom: fleuve }; if (c) return { p: c, t: 'mer' }; return { p, t: null };
}
export const enLatLon = (L) => L.map(([x, y]) => unproject(x, y));
