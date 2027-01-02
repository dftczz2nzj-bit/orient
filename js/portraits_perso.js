// Portraits personnels des factions : l_<faction>[_m|_f]_<1 à 15>.jpg, importés depuis l'appareil et gardés dans ce navigateur (IndexedDB), jamais envoyés en ligne.
// À l'import, chaque image est réduite et son fond blanc repéré ; à l'affichage, elle est recomposée une seule fois. Rien n'est chargé tant que la personne n'apparaît pas.
import { importAll } from './zips.js';
import { FACT } from './data/factions.js';
const RE = /^l_([a-z]{2}_[a-z]+(?:_(?:pt|nl|gb|fr|es|ru))?(?:_[mf])?)_([1-9]|1[0-5])\.(jpe?g|png|webp)$/i, MAX = 12e6, W = 384, H = 576, KEEP = 150, KEYS = new Set(), URLS = new Map(), WAIT = new Set(), POOL = {}, WAITING = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
let dbP = null, onReady = () => {}, tm = 0;
const PAYS = ['', '_pt', '_nl', '_gb', '_fr', '_es', '_ru'];   // les factions européennes ont aussi leurs visages par puissance
const FAMS = new Set(Object.values(FACT).flatMap((F) => (F.c === 'eu' ? PAYS : ['']).flatMap((p) => (F.s === 'x' ? [F.id + p + '_m', F.id + p + '_f'] : [F.id + p]))));
const db = () => (dbP ||= new Promise((ok, ko) => { const r = indexedDB.open('inde2_portraits', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); dbP = null; }; ok(d); }; r.onerror = () => { dbP = null; ko(r.error); }; }));
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction('img', mode), r = f(t.objectStore('img')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ko(t.error || new Error('stockage plein')); }); };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, blob = (c, t, q) => new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('image illisible'))), t, q));
const picture = async (b) => { if (typeof createImageBitmap === 'function') { try { return await createImageBitmap(b); } catch (_) { /* on passe par une balise */ } } const u = URL.createObjectURL(b), i = new Image(); try { i.src = u; await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); } };
const reset = () => { for (const k in POOL) delete POOL[k]; };

/** Fond blanc relié aux bords du haut et des côtés : 255 là où se trouve la personne, 0 ailleurs ; null si le détourage n'a pas de sens. */
export function backMask(d, w, h) {
  const n = w * h, out = new Uint8Array(n).fill(255), st = [], pale = (i) => { const r = d[4 * i], g = d[4 * i + 1], b = d[4 * i + 2], a = Math.min(r, g, b); return a > 236 && Math.max(r, g, b) - a < 14; }, go = (i) => { if (out[i] && pale(i)) { out[i] = 0; st.push(i); } };
  for (let x = 0; x < w; x++) go(x); for (let y = 0; y < h * 0.96; y++) { go(y * w); go(y * w + w - 1); } let k = 0;
  while (st.length) { const i = st.pop(), x = i % w; k++; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < n - w) go(i + w); } return k < n * 0.05 || k > n * 0.85 ? null : out;
}
async function shrink(data, type) {
  const im = await picture(new Blob([data], { type })), iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight, k = Math.max(W / iw, H / ih), c = canvas(W, H), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, (W - iw * k) / 2, 0, iw * k, ih * k); im.close?.();
  const D = x.getImageData(0, 0, W, H), M = backMask(D.data, W, H), pic = await (await blob(c, 'image/jpeg', 0.84)).arrayBuffer(); if (!M) return { p: pic };
  for (let i = 0; i < M.length; i++) { D.data[4 * i] = D.data[4 * i + 1] = D.data[4 * i + 2] = 0; D.data[4 * i + 3] = M[i]; } x.putImageData(D, 0, 0); return { p: pic, m: await (await blob(c, 'image/png')).arrayBuffer() };
}
async function show(k) {
  if (WAIT.has(k)) return; WAIT.add(k); try {
    const o = await tx('readonly', (s) => s.get(k)); if (!o) { KEYS.delete(k); reset(); return; } let b = new Blob([o.p], { type: 'image/jpeg' });
    if (o.m) { const c = canvas(W, H), x = c.getContext('2d'); x.drawImage(await picture(b), 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(await picture(new Blob([o.m], { type: 'image/png' })), 0, 0); b = await blob(c, 'image/png'); }
    URLS.set(k, URL.createObjectURL(b)); if (URLS.size > KEEP) { const [a, u] = URLS.entries().next().value; URLS.delete(a); setTimeout(() => URL.revokeObjectURL(u), 5000); } clearTimeout(tm); tm = setTimeout(onReady, 60);
  } catch (_) { KEYS.delete(k); reset(); } finally { WAIT.delete(k); }
}
/** Portraits importés d'une faction : la clé suffit, l'image vient à la demande. */
export const mineOf = (fam) => (POOL[fam] ||= Array.from({ length: 15 }, (_, i) => `l_${fam}_${i + 1}`).filter((k) => KEYS.has(k)));
export function mineUrl(k) { const u = URLS.get(k); if (u) { URLS.delete(k); URLS.set(k, u); return u; } show(k); return WAITING; }
export const mineCount = () => KEYS.size;
export const mineStats = () => { const F = {}; for (const k of KEYS) { const f = k.slice(2).replace(/_\d+$/, ''); F[f] = (F[f] || 0) + 1; } return { fams: Object.keys(F).length, of: FAMS.size, full: Object.values(F).filter((n) => n >= 15).length }; };
export const mineReady = (f) => { onReady = f; };
export async function mineLoad() { if (typeof indexedDB === 'undefined') return 0; try { for (const k of await tx('readonly', (s) => s.getAllKeys())) KEYS.add(k); reset(); } catch (_) { /* navigation privée */ } if (KEYS.size) onReady(); return KEYS.size; }
export async function mineClear() { await tx('readwrite', (s) => s.clear()); for (const u of URLS.values()) URL.revokeObjectURL(u); URLS.clear(); KEYS.clear(); try { localStorage.removeItem('orient_portraits'); } catch (_) { /* rien */ } reset(); onReady(); }
/** Importe des zips ou des images ; renvoie { ok, non, noms }. Une image du même nom remplace l'ancienne. */
export async function mineImport(files, step = () => {}) {
  let S = {}; try { S = JSON.parse(localStorage.getItem('orient_portraits') || '{}'); } catch (_) { /* tailles d'origine : elles évitent de refaire ce qui l'est déjà */ } let n = 0; const keep = () => { try { localStorage.setItem('orient_portraits', JSON.stringify(S)); } catch (_) { /* facultatif */ } };
  const want = (name) => { const m = RE.exec(name); return m && FAMS.has(m[1].toLowerCase()) ? `l_${m[1]}_${m[2]}`.toLowerCase() : null; };
  const put = async (k, data, name) => { const o = await shrink(data, /\.png$/i.test(name) ? 'image/png' : /\.webp$/i.test(name) ? 'image/webp' : 'image/jpeg'); await tx('readwrite', (s) => s.put(o, k)); const u = URLS.get(k); if (u) { URL.revokeObjectURL(u); URLS.delete(k); } KEYS.add(k); S[k] = data.byteLength; if (++n % 40 === 0) keep(); };
  try { return await importAll(files, { want, put, have: (k, size) => KEYS.has(k) && S[k] === size, max: MAX, step }); } finally { keep(); reset(); onReady(); }
}
