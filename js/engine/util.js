export const KM = 111; // une unité de carte vaut environ 111 km
export function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** « de » et « à » devant un nom de lieu : du Caire, de La Mecque, d’Agra ; au Caire, à Agra. */
export const deLieu = (n) => (n.startsWith('Le ') ? `du ${n.slice(3)}` : n.startsWith('Les ') ? `des ${n.slice(4)}` : /^([AEIOUÀÂÉÈÊËÎÏÔÖŌÛÜŪĀ]|Y[^AEIOUÉ])/i.test(n) ? `d’${n}` : `de ${n}`);
export const aLieu = (n) => (n.startsWith('Le ') ? `au ${n.slice(3)}` : n.startsWith('Les ') ? `aux ${n.slice(4)}` : `à ${n}`);
