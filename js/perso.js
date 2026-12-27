// Images personnelles des intrigues galantes (mode DEV) : importées depuis l'appareil, gardées dans ce navigateur (IndexedDB), jamais envoyées en ligne.
// Un fichier i_<culture>_<niveau>_<n>.jpg remplace le portrait du même nom livré avec le jeu, ou s'y ajoute.
import { importAll } from './zips.js';
const OK = /^(i_(?:ar|af|pe|in|hi|sk|zh|no|ja|ko|bu|ma|eu)_[123]_(?:[1-9]|1[0-2]))\.(jpe?g|png|webp)$/i, URLS = new Map(), MAX = 8e6, MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
let dbP = null;
const db = () => (dbP ||= new Promise((ok, ko) => { const r = indexedDB.open('inde2_perso', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); dbP = null; }; ok(d); }; r.onerror = () => { dbP = null; ko(r.error); }; }));
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction('img', mode), r = f(t.objectStore('img')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ko(t.error || new Error('stockage plein')); }); };
const show = (k, o) => { const u = URLS.get(k); if (u) URL.revokeObjectURL(u); URLS.set(k, URL.createObjectURL(new Blob([o.b], { type: o.t }))); };

export const persoUrl = (k) => (typeof window !== 'undefined' && window.__dev && URLS.get(k)) || '';
export const persoCount = () => URLS.size;
/** Recharge au démarrage les images déjà importées. */
export async function persoLoad() { if (typeof indexedDB === 'undefined') return 0; try { const K = await tx('readonly', (s) => s.getAllKeys()), V = await tx('readonly', (s) => s.getAll()); K.forEach((k, i) => show(k, V[i])); } catch (_) { /* navigation privée : rien à recharger */ } return URLS.size; }
export async function persoClear() { await tx('readwrite', (s) => s.clear()); for (const u of URLS.values()) URL.revokeObjectURL(u); URLS.clear(); }

/** Importe un dossier, des zips ou des images ; renvoie le bilan de l'import. */
export const persoImport = (files, step = () => {}) => importAll(files, { max: MAX, step, want: (n) => OK.exec(n)?.[1].toLowerCase() || null, put: async (k, data, name) => { const o = { b: data, t: MIME[name.split('.').pop().toLowerCase()] }; await tx('readwrite', (s) => s.put(o, k)); show(k, o); } });
