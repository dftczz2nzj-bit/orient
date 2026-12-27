// Sauvegardes compressées : pour les très longues parties, quand le navigateur refuse le texte tel quel.
export async function packSave(json) {
  const b = new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return 'gz:' + btoa(s);
}
export async function readSave(s) {
  if (!s.startsWith('gz:')) return JSON.parse(s);
  const b = Uint8Array.from(atob(s.slice(3)), (c) => c.charCodeAt(0));
  return JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
