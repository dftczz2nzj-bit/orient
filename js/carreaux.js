// Le fond de la carte en petits carreaux déjà dessinés (tools/cuire_carreaux.mjs), un jeu par mois et par finesse : le téléphone n'ouvre que ceux de l'écran.
import { WORLD_W, WORLD_H } from './geo.js';

export const NIV = [20, 40, 80], PX = 480, FIN = 90;   // pixels par unité du monde ; côté d'un carreau ; au-delà de FIN, on repasse au fond détaillé
const V = 1, T = new Map(), MAX = 90; let tour = 0;
/** La finesse à employer pour une densité d'écran d (pixels réels par unité). */
export const finesse = (d) => NIV.find((k) => k >= d / 1.15) || NIV[NIV.length - 1];

/** Un carreau ouvert, ou null s'il arrive encore ; `suite` est appelée à son arrivée. */
function carreau(K, m, i, j, suite) {
  const k = `${K}/${m}/${i}_${j}`; let t = T.get(k);
  if (!t) {
    t = { im: null, cb: new Set(), f: 0 }; T.set(k, t); const u = `assets/v2/carreaux/${k}.webp?v=${V}`;
    const fini = (im) => { if (T.get(k) !== t) { im?.close?.(); return; } t.im = im; t.nul = !im; for (const f of t.cb) f(); t.cb.clear(); };
    const image = () => { const im = new Image(); im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => fini(im)); im.onerror = () => { t.err = performance.now(); fini(null); }; im.src = u; };
    if (window.createImageBitmap) fetch(u).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => createImageBitmap(b)).then(fini).catch(image); else image();
  } else if (t.nul && performance.now() - t.err > 8000) { T.delete(k); return carreau(K, m, i, j, suite); }   // réseau coupé : on réessaie
  t.f = tour; if (!t.im && !t.nul && suite) t.cb.add(suite); return t.im;
}
function menage() { if (T.size <= MAX) return; for (const [k, t] of [...T].filter(([, t]) => t.f < tour - 3).sort((a, b) => a[1].f - b[1].f).slice(0, T.size - MAX)) { t.im?.close?.(); T.delete(k); } }
const bornes = (v, K) => { const c = PX / K, nx = Math.ceil(WORLD_W * K / PX), ny = Math.ceil(WORLD_H * K / PX); return [Math.max(0, Math.floor(v[0] / c)), Math.max(0, Math.floor(v[1] / c)), Math.min(nx - 1, Math.floor(v[2] / c)), Math.min(ny - 1, Math.floor(v[3] / c))]; };

/** Demande les carreaux d'une vue [x0, y0, x1, y1] ; vrai s'ils sont tous là. */
export function carreauxPrets(m, d, v, suite) { tour++; const K = finesse(d), [a, b, c, e] = bornes(v, K); let ok = true; for (let j = b; j <= e; j++) for (let i = a; i <= c; i++) if (!carreau(K, m, i, j, suite)) ok = false; menage(); return ok; }

/** Pose les carreaux dans le contexte, déjà réglé sur le monde. Un carreau en route est remplacé par la version plus grossière. */
export function poserCarreaux(ctx, m, d, v, suite) {
  tour++; const K = finesse(d), [a, b, c, e] = bornes(v, K), M = ctx.getTransform(), X = (x) => Math.round(M.e + x * M.a), Y = (y) => Math.round(M.f + y * M.d); let manque = 0;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#dfe9e6'; ctx.fillRect(X(Math.max(0, v[0])), Y(Math.max(0, v[1])), X(Math.min(WORLD_W, v[2])) - X(Math.max(0, v[0])), Y(Math.min(WORLD_H, v[3])) - Y(Math.max(0, v[1])));   // mer unie, si rien n'est encore arrivé
  for (let j = b; j <= e; j++) for (let i = a; i <= c; i++) {
    const u = PX / K, x = X(i * u), y = Y(j * u), w = X((i + 1) * u) - x, h = Y((j + 1) * u) - y, im = carreau(K, m, i, j, suite);
    if (im) { ctx.drawImage(im, x, y, w, h); continue; } manque++;
    for (const L of NIV.filter((q) => q < K).reverse()) { const r = K / L, p = carreau(L, m, Math.floor(i / r), Math.floor(j / r), suite); if (p) { ctx.drawImage(p, (i % r) * PX / r, (j % r) * PX / r, PX / r, PX / r, x, y, w, h); break; } }
  }
  ctx.restore(); menage(); return manque;
}
export const carreauxOuverts = () => T.size;
