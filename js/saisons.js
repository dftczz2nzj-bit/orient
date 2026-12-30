// Saisons : teinte climatique par région et par mois (calque basse résolution, dessiné sur la terre au-dessus du fond cuit).
import { weather, regionsNear, chercheRegions } from './climat.js';
import { WORLD_W, WORLD_H, unproject } from './geo.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (x, m, s) => Math.exp(-((x - m) * (x - m)) / (2 * s * s));
const lerp = (a, b, t) => a + (b - a) * t;
// arrêts [température °C, [r,g,b], alpha]
const RISE = [[-12, [240, 246, 255], 0.85], [-3, [236, 243, 253], 0.66], [3, [120, 98, 66], 0.46], [9, [168, 212, 78], 0.6], [16, [140, 200, 64], 0.56], [26, [120, 160, 58], 0.36]];
const FALL = [[-12, [240, 246, 255], 0.85], [-2, [236, 243, 253], 0.62], [5, [140, 152, 180], 0.34], [11, [200, 84, 30], 0.64], [18, [232, 162, 36], 0.58], [26, [206, 176, 84], 0.2]];
function ramp(stops, T) {
  if (T <= stops[0][0]) return [stops[0][1], stops[0][2]];
  for (let i = 1; i < stops.length; i++) if (T <= stops[i][0]) {
    const [t0, c0, a0] = stops[i - 1], [t1, c1, a1] = stops[i], u = (T - t0) / (t1 - t0);
    return [[lerp(c0[0], c1[0], u), lerp(c0[1], c1[1], u), lerp(c0[2], c1[2], u)], lerp(a0, a1, u)];
  }
  const l = stops[stops.length - 1]; return [l[1], l[2]];
}
// teinte d'une région (météo de js/climat.js) : neige, boue du dégel, verdure, pluies, crue, récolte, sécheresse
function regionColor(w) {
  const T = w.T;
  let [cr, ar] = ramp(RISE, T), [cf, af] = ramp(FALL, T);
  const k = w.rising ? 1 : 0;
  let col = [lerp(cf[0], cr[0], k), lerp(cf[1], cr[1], k), lerp(cf[2], cr[2], k)], al = lerp(af, ar, k);
  const d = w.ar;
  if (T > 4 && d > 0.3) { const u = Math.min(1, (d - 0.3) / 0.6); col = [lerp(col[0], 214, u), lerp(col[1], 190, u), lerp(col[2], 140, u)]; al *= 1 - 0.5 * u; }
  const mix = (c, a2, u) => { col = [lerp(col[0], c[0], u), lerp(col[1], c[1], u), lerp(col[2], c[2], u)]; al = lerp(al, a2, u); };
  if (T > 8 && d < 0.8) {
    if (w.wet > 0) mix([36, 116, 58], 0.46 + 0.3 * w.wet, w.wet * (1 - d));                       // saison des pluies : vert sombre
    else if (T > 20 && d < 0.6) mix([212, 168, 78], 0.62, 0.8 * (1 - d));                           // saison sèche chaude : brun
  }
  if (w.harvest > 0 && T > 6) mix([226, 188, 60], 0.5, 0.75 * w.harvest);                            // moissons dorées
  if (w.flood > 0) mix([120, 130, 80], 0.42, 0.6 * w.flood);                                          // crue : limon et eau
  if (w.snow > 0.15) mix([240, 246, 255], 0.86, w.snow);
  return [col, al];
}
const cache = new Map();
// bruit de valeurs (2 octaves) : variation locale de la teinte du sol
const H = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
function vn(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
  return (H(i, j) * (1 - su) + H(i + 1, j) * su) * (1 - sv) + (H(i, j + 1) * (1 - su) + H(i + 1, j + 1) * su) * sv; }
const nz = (x, y, f, o) => 0.65 * vn(x * f + o, y * f + o * 1.7) + 0.35 * vn(x * f * 2.3 + o * 3, y * f * 2.3 - o);
// Ce qui ne dépend pas du mois (régions voisines de chaque point, latitude, bruit) n'est calculé qu'une fois.
let solG = null;
function solGrain(w, h) {
  if (solG) return solG;
  const n = w * h, ids = new Uint8Array(n * 4), wts = new Float32Array(n * 4), bin = new Int16Array(n), q = new Float32Array(n), q2 = new Float32Array(n), noms = [], num = new Map();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = ((i + 0.5) / w) * WORLD_W, Y = ((j + 0.5) / h) * WORLD_H, [lat, lon] = unproject(X, Y), k = j * w + i;
    // « par endroit » : le climat local est décalé par un bruit (taches de neige, d'automne, de sécheresse…)
    const la = lat + (nz(X, Y, 0.55, 3) - 0.5) * 5.5;
    bin[k] = Math.round(la * 4); q[k] = nz(X, Y, 1.6, 11) - 0.5; q2[k] = nz(X, Y, 2.4, 29) - 0.5;
    chercheRegions(la, lon).forEach(([nom, wt], a) => { let r = num.get(nom); if (r === undefined) { r = noms.push(nom) - 1; num.set(nom, r); } ids[k * 4 + a] = r; wts[k * 4 + a] = wt; });
  }
  return (solG = { ids, wts, bin, q, q2, noms });
}
export function seasonLayer(m) {
  if (cache.has(m)) return cache.get(m);
  const w = 540, h = Math.round((w * WORLD_H) / WORLD_W), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(w, h), { ids, wts, bin, q: Q, q2: Q2, noms } = solGrain(w, h), teintes = new Map();
  for (let k = 0; k < w * h; k++) {
    let r = 0, g = 0, b = 0, al = 0;
    for (let a = 0; a < 4; a++) {
      const wt = wts[k * 4 + a]; if (!wt) break;
      const cle = (bin[k] + 512) * 64 + ids[k * 4 + a];
      let t = teintes.get(cle); if (!t) teintes.set(cle, t = regionColor(weather(noms[ids[k * 4 + a]], bin[k] / 4, m)));   // par quart de degré
      r += t[0][0] * wt; g += t[0][1] * wt; b += t[0][2] * wt; al += t[1] * wt;
    }
    const q = Q[k], q2 = Q2[k], o = k * 4;
    im.data[o] = Math.max(0, Math.min(255, r + q * 46)); im.data[o + 1] = Math.max(0, Math.min(255, g + q2 * 34)); im.data[o + 2] = Math.max(0, Math.min(255, b - q * 30));
    im.data[o + 3] = Math.min(255, al * (0.8 + q2 * 0.7) * 255);
  }
  x.putImageData(im, 0, 0); cache.set(m, c); return c;
}
const snowC = new Map();
/** Neige au sol du mois : blanc opaque par plaques, plus large au nord et en altitude. */
// La neige varie doucement : on calcule la météo un point sur 4 (puis on lisse), et le grain de bord une seule fois pour tous les mois.
let snowG = null;
function snowGrain(w, h) {
  if (snowG) return snowG;
  const q1 = new Float32Array(w * h), q2 = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = ((i + 0.5) / w) * WORLD_W, Y = ((j + 0.5) / h) * WORLD_H, k = j * w + i; q1[k] = nz(X, Y, 0.9, 7) - 0.5; q2[k] = nz(X, Y, 3.1, 19) - 0.5; }
  return (snowG = { q1, q2 });
}
export function snowLayer(m) {
  if (snowC.has(m)) return snowC.get(m);
  const w = 720, h = Math.round((w * WORLD_H) / WORLD_W), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d'), im = x.createImageData(w, h), E = 4, gw = Math.ceil(w / E) + 1, gh = Math.ceil(h / E) + 1, G = new Float32Array(gw * gh), { q1, q2 } = snowGrain(w, h);
  for (let b = 0; b < gh; b++) for (let a = 0; a < gw; a++) {
    const X = ((a * E + 0.5) / w) * WORLD_W, Y = ((b * E + 0.5) / h) * WORLD_H, [lat, lon] = unproject(X, Y); let sn = 0; for (const [n, wt] of regionsNear(lat, lon)) sn += weather(n, lat, m).snow * wt; G[b * gw + a] = sn;
  }
  for (let j = 0; j < h; j++) { const b = (j / E) | 0, v = j / E - b; for (let i = 0; i < w; i++) {
    const a = (i / E) | 0, u = i / E - a, o = b * gw + a, k = j * w + i;
    const sn = (G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + gw] * (1 - u) + G[o + gw + 1] * u) * v;
    if (sn <= 0.04) continue;
    const g = q2[k], al = sm(0.12, 0.62, sn + q1[k] * 0.7 + g * 0.25);
    im.data[k * 4] = 244 + g * 14; im.data[k * 4 + 1] = 248 + g * 10; im.data[k * 4 + 2] = 255; im.data[k * 4 + 3] = al * 235;
  } }
  x.putImageData(im, 0, 0); snowC.set(m, c); return c;
}
export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

// ---------- mer et fleuves ----------
// banquises d'hiver : lat min, lat max, lon min, lon max, force par mois (janvier d'abord)
const ICE = [[44.5, 62, 141.5, 165, [1, 1, 1, 0.6, 0, 0, 0, 0, 0, 0, 0.2, 0.7]], [46.5, 56, 137, 142.5, [1, 1, 0.9, 0.4, 0, 0, 0, 0, 0, 0, 0.3, 0.8]], [38.4, 41.3, 117, 122.3, [0.6, 0.5, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0.3]], [43.2, 47, 57.5, 62.2, [1, 1, 0.7, 0.1, 0, 0, 0, 0, 0, 0, 0.1, 0.7]], [44.3, 47.6, 46, 54, [0.9, 0.9, 0.4, 0, 0, 0, 0, 0, 0, 0, 0, 0.5]], [51, 56, 103, 110.5, [1, 1, 1, 0.8, 0.2, 0, 0, 0, 0, 0, 0.1, 0.7]], [44.5, 47.5, 72.5, 80, [1, 1, 0.8, 0.1, 0, 0, 0, 0, 0, 0, 0.2, 0.8]], [45.2, 47.6, 34.5, 39.6, [0.7, 0.6, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0.2]], [41.8, 43.5, 76, 78.6, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]]];
// panaches de limon : lat, lon, rayon (degrés), mois de crue
const SILT = [[37.8, 119.6, 2.2, [6, 7, 8, 9]], [31.4, 122.6, 2, [5, 6, 7, 8]], [21.2, 90.2, 2.8, [6, 7, 8, 9]], [23.6, 67, 1.8, [6, 7, 8]], [9.6, 107, 1.8, [7, 8, 9, 10]], [15.3, 95.4, 2, [6, 7, 8, 9]], [31.8, 31.4, 1.6, [7, 8, 9]], [29.6, 49, 1.4, [2, 3, 4]], [16.2, 82.4, 1.4, [6, 7, 8, 9]], [20.6, 106.9, 1.4, [6, 7, 8]]];
const win = (x, a, b, f) => Math.max(0, Math.min(1, (x - a) / f + 1, (b - x) / f + 1));   // 1 dans l'intervalle, fondu dehors
const seaC = new Map();
/** Teinte de la mer pour un mois : ardoise l'hiver au nord, turquoise l'été sous les tropiques, sombre sous la mousson, limon des crues, glaces. */
export function seaLayer(m) {
  if (seaC.has(m)) return seaC.get(m);
  const w = 540, h = Math.round((w * WORLD_H) / WORLD_W), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h), cold = 0.5 + 0.5 * Math.cos(((m - 0.8) / 12) * Math.PI * 2), mon = [0, 0, 0, 0, 0.35, 1, 1, 1, 0.6, 0.1, 0, 0][m], ty = [0, 0, 0, 0, 0, 0.3, 0.7, 1, 1, 0.6, 0.1, 0][m];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = ((i + 0.5) / w) * WORLD_W, Y = ((j + 0.5) / h) * WORLD_H, [lat, lon] = unproject(X, Y), q = nz(X, Y, 0.5, 5) - 0.5, q2 = nz(X, Y, 2.2, 23) - 0.5, k = (j * w + i) * 4; let col = [120, 200, 200], al = 0.2 * (1 - sm(18, 34, lat)) * (0.5 + 0.5 * (1 - cold));
    const mix = (t, a, u) => { if (u <= 0) return; const A = a * u, n = al + A * (1 - al); if (n > 0) col = col.map((v, z) => (v * al * (1 - A) + t[z] * A) / n); al = n; };
    mix([112, 136, 162], 0.42, sm(16, 40, lat + q * 6) * cold); mix([98, 176, 178], 0.22, sm(24, 38, lat) * (1 - cold));
    mix([66, 112, 112], 0.42, mon * win(lat, 4, 24, 4) * win(lon, 48, 98, 5) * (0.8 + q)); mix([84, 118, 144], 0.3, ty * win(lat, 10, 31, 4) * win(lon, 109, 140, 4) * (0.8 + q));
    for (const [la, lo, r, M] of SILT) if (M.includes(m)) { const d = Math.hypot(lat - la, (lon - lo) * 0.9); if (d < r * 1.5) mix([200, 172, 112], 0.62, sm(1.35, 0.25, d / r + q2 * 0.5)); }
    for (const [a, b, e, f, F] of ICE) if (F[m]) { const z = Math.min(win(lat, a, b, 0.6), win(lon, e, f, 0.8)) * F[m]; if (z > 0) mix([244, 249, 252], 0.9, sm(0.35, 0.7, z * 0.95 + q * 0.5 + q2 * 0.45)); }
    im.data[k] = col[0] + q2 * 10; im.data[k + 1] = col[1] + q2 * 10; im.data[k + 2] = col[2] + q2 * 8; im.data[k + 3] = Math.min(1, al) * 255;
  }
  x.putImageData(im, 0, 0); seaC.set(m, c); return c;
}
/** États d'un fleuve : gel, crue chargée de limon, hautes eaux, étiage, cours ordinaire. [couleur, largeur relative] */
export const RIVER_LOOK = { gel: ['#eef5f8', 0.95], crue: ['#b9a06a', 1.35], haut: ['#5f9a94', 1.15], bas: ['#b7cdd0', 0.68], std: [null, 1] };
export function riverState(lat, lon, m) {
  let T = 0, fl = 0, wet = 0, ar = 0; for (const [n, wt] of regionsNear(lat, lon)) { const w = weather(n, lat, m); T += w.T * wt; fl += w.flood * wt; wet += w.wet * wt; ar += w.ar * wt; }
  return T < -5 ? 'gel' : fl > 0.45 ? 'crue' : wet > 0.55 || (fl > 0.2 && T > 0) ? 'haut' : (ar > 0.45 && T > 24) || (T > 24 && wet < 0.1 && lat > 8 && lat < 32) ? 'bas' : 'std';
}

/** La même teinte (neige au sol, couleur de la mer), cuite d'avance en image (tools/cuire_saisons.mjs) : rien à calculer pendant la partie. En attendant qu'elle arrive, celle du mois précédent. */
const TM = new Map(), TD = {};
export function teinteMois(k, m, suite, strict = false) {
  const n = `${k}_${m}`; let o = TM.get(n);
  if (!o) { o = { im: null, cb: new Set() }; TM.set(n, o); const i = new Image(), fini = (im) => { o.im = im; for (const f of o.cb) f(); o.cb.clear(); }; i.onload = () => (i.decode ? i.decode().then(() => fini(i), () => fini(i)) : fini(i)); i.onerror = () => fini(k === 'mer' ? seaLayer(m) : snowLayer(m)); i.src = `assets/v2/saisons/${n}.webp?v=1`; }
  if (o.im) { if (!strict) TD[k] = o.im; return o.im; }
  if (suite) o.cb.add(suite); return strict ? null : TD[k] || null;
}
