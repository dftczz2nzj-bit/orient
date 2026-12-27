// Images personnelles des intrigues galantes (mode DEV) : importées depuis l'appareil, gardées dans ce navigateur (IndexedDB), jamais envoyées en ligne.
// Un fichier i_<culture>_<niveau>_<n>.jpg remplace le portrait du même nom livré avec le jeu, ou s'y ajoute.
const OK = /^(i_(?:ar|af|pe|in|hi|sk|zh|no|ja|ko|bu|ma|eu)_[123]_(?:[1-9]|1[0-2]))\.(jpe?g|png|webp)$/i, URLS = new Map(), MAX = 8e6, MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
let dbP = null;
const db = () => (dbP ||= new Promise((ok, ko) => { const r = indexedDB.open('inde2_perso', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => ok(r.result); r.onerror = () => { dbP = null; ko(r.error); }; }));
const tx = async (mode, f) => { const d = await db(); return new Promise((ok, ko) => { const t = d.transaction('img', mode), r = f(t.objectStore('img')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => ko(t.error || new Error('stockage plein')); }); };
const show = (k, o) => { const u = URLS.get(k); if (u) URL.revokeObjectURL(u); URLS.set(k, URL.createObjectURL(new Blob([o.b], { type: o.t }))); };

export const persoUrl = (k) => (typeof window !== 'undefined' && window.__dev && URLS.get(k)) || '';
export const persoCount = () => URLS.size;
/** Recharge au démarrage les images déjà importées. */
export async function persoLoad() { if (typeof indexedDB === 'undefined') return 0; try { const K = await tx('readonly', (s) => s.getAllKeys()), V = await tx('readonly', (s) => s.getAll()); K.forEach((k, i) => show(k, V[i])); } catch (_) { /* navigation privée : rien à recharger */ } return URLS.size; }
export async function persoClear() { await tx('readwrite', (s) => s.clear()); for (const u of URLS.values()) URL.revokeObjectURL(u); URLS.clear(); }

/** Fichiers d'un zip (rangés tels quels ou compressés). */
export async function* unzip(buf, OK2 = OK, max = MAX) {
  const v = new DataView(buf), dec = new TextDecoder(); let e = buf.byteLength - 22; const low = Math.max(0, e - 65535); while (e >= low && v.getUint32(e, true) !== 0x06054b50) e--; if (e < low) throw new Error('zip illisible');
  let p = v.getUint32(e + 16, true); for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('zip abîmé'); const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), us = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = dec.decode(new Uint8Array(buf, p + 46, nl)); p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (!OK2.test(name.split('/').pop())) { yield { name }; continue; } if (us > max) { yield { name }; continue; }
    const st = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = buf.slice(st, st + cs); if (m === 0) yield { name, data: raw }; else if (m === 8 && typeof DecompressionStream !== 'undefined') yield { name, data: await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() }; else yield { name };
  }
}
/** Importe des zips ou des images ; renvoie { ok, non, noms } : enregistrées, ignorées et exemples ignorés. */
export async function persoImport(files, step = () => {}) {
  const R = { ok: 0, non: 0, noms: [] }; try { await navigator.storage?.persist?.(); } catch (_) { /* facultatif */ }
  const put = async (name, data) => { const m = OK.exec(name.split('/').pop()); if (!m || !data || data.byteLength > MAX || !data.byteLength) { if (!name.endsWith('/')) { R.non++; if (R.noms.length < 3) R.noms.push(name.split('/').pop()); } return; } const k = m[1].toLowerCase(), o = { b: data, t: MIME[m[2].toLowerCase()] }; await tx('readwrite', (s) => s.put(o, k)); show(k, o); R.ok++; step(R.ok); };
  for (const f of files) { if (/\.zip$/i.test(f.name) || /zip/.test(f.type)) for await (const x of unzip(await f.arrayBuffer())) await put(x.name, x.data); else await put(f.name, await f.arrayBuffer()); } return R;
}
