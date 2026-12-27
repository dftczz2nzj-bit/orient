// Lire un dossier, des zips ou des images choisis sur l'appareil. Chaque zip est lu morceau par morceau, jamais en entier : un iPhone supporte ainsi des centaines de Mo.
const isZip = (n, t = '') => /\.zip$/i.test(n) || /zip/.test(t), hid = (n) => /(^|\/)(__MACOSX|\.)/.test(n) || n.endsWith('/'), last = (n) => n.split('/').pop();
const cut = async (b, a, z) => new DataView(await b.slice(a, z).arrayBuffer());

let halt = false;
/** Efface les images importées sans même les ouvrir : marche aussi quand un import les a abîmées. Un import en cours s'arrête. Renvoie false si l'appareil refuse. */
export async function dropAll() {
  halt = true; if (typeof indexedDB === 'undefined') return true;
  const L = await Promise.all(['inde2_portraits', 'inde2_perso'].map((n) => new Promise((ok) => { const t = setTimeout(() => ok(false), 5000), end = (v) => () => { clearTimeout(t); ok(v); }; try { const r = indexedDB.deleteDatabase(n); r.onsuccess = end(true); r.onerror = end(false); } catch (_) { end(false)(); } })));
  try { localStorage.removeItem('orient_portraits'); } catch (_) { /* rien */ } return L.every(Boolean);
}

/** Contenu d'un zip : { name, size, blob() } par fichier. */
export async function entries(b) {
  const tail = Math.max(0, b.size - 65557), v = await cut(b, tail, b.size); let e = v.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip illisible');
  const size = v.getUint32(e + 12, true), at = v.getUint32(e + 16, true), d = await cut(b, at, at + size), dec = new TextDecoder(), L = []; let p = 0;
  for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    if (p + 46 > d.byteLength || d.getUint32(p, true) !== 0x02014b50) throw new Error('zip abîmé'); const flag = d.getUint16(p + 8, true), m = d.getUint16(p + 10, true), cs = d.getUint32(p + 20, true), us = d.getUint32(p + 24, true), nl = d.getUint16(p + 28, true), o = d.getUint32(p + 42, true), name = dec.decode(new Uint8Array(d.buffer, p + 46, nl)); p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    L.push({ name, size: us, blob: async () => {
      if (flag & 1) throw new Error('zip protégé par un mot de passe'); const h = await cut(b, o, o + 30), st = o + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = b.slice(st, st + cs); if (m === 0) return raw;
      if (m !== 8 || typeof DecompressionStream === 'undefined') throw new Error('compression inconnue'); return new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    } });
  }
  return L;
}
/** Importe tout ce qui porte un nom attendu, où que ce soit : dossier, sous-dossiers, zips, zips dans des zips.
 *  want(nom) : clé ou null ; put(clé, données, nom) ; have(clé, taille) : déjà importée à l'identique ; step(bilan) : avancement. */
export async function importAll(files, { want, put, have = () => false, max, step = () => {} }) {
  const F = [...files].filter((f) => !hid(f.webkitRelativePath || f.name)), R = { ok: 0, deja: 0, non: 0, noms: [], zips: F.filter((f) => isZip(f.name, f.type)).length, zip: 0, rates: [] }, no = (n) => { R.non++; if (R.noms.length < 3 && !R.noms.includes(last(n))) R.noms.push(last(n)); };
  let lock = null; try { lock = await navigator.wakeLock?.request('screen'); } catch (_) { /* facultatif : garde l'écran allumé */ } try { await navigator.storage?.persist?.(); } catch (_) { /* facultatif */ }
  const one = async (name, size, blob) => {
    if (halt) throw new Error('images effacées');
    const k = want(last(name)); if (!k || !size || size > max) return no(name); if (have(k, size)) { R.deja++; if (R.deja % 25 === 0) step(R); return; } let b; try { b = await (await blob()).arrayBuffer(); } catch (_) { return no(name); }
    try { await put(k, b, name); } catch (e) { if (/quota|plein|abort/i.test(`${e?.name} ${e?.message}`)) throw new Error('mémoire de l’appareil pleine'); return no(name); } R.ok++; step(R);
  };
  const zip = async (name, b, deep) => { let L; try { L = await entries(b); } catch (e) { R.rates.push(last(name)); return; } for (const x of L) { if (hid(x.name)) continue; if (isZip(x.name) && deep < 3) { let c; try { c = await x.blob(); } catch (_) { R.rates.push(last(x.name)); continue; } await zip(x.name, c, deep + 1); } else await one(x.name, x.size, x.blob); } };
  try { for (const f of F) if (isZip(f.name, f.type)) { R.zip++; step(R); await zip(f.name, f, 0); } else await one(f.name, f.size, async () => f); } finally { try { await lock?.release(); } catch (_) { /* rien */ } } return R;
}
