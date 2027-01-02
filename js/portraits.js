// Portraits des généraux et gouverneurs : historiques (p_<id>) ou de la civilisation (p_<cult>_<gm|gf|am|af>_<version>, détourés, fond de couleur ajouté par le CSS).
import { POLITIES } from './data/polities.js';
import { PFAC } from './data/portraits_factions.js';
import { FACT } from './data/factions.js';
import { mineOf, mineUrl } from './portraits_perso.js';
import { ALIAS } from './data/portrait_alias.js';

const HAVE = new Set();
let ready = false;
if (typeof fetch === 'function') fetch('assets/v2/portraits/manifest.json?v=5').then((r) => (r.ok ? r.json() : [])).then((a) => { a.forEach((k) => { HAVE.add(k); HAVE.add(k.replace(/_1$/, '')); }); ready = true; }).catch(() => {});

// civilisation d'un lieu / puissance -> jeu de portraits ; à défaut on emprunte un jeu voisin
const CULT = { eu: 'eu', ar: 'ar', pe: 'pe', mu: 'pe', hi: 'hi', sk: 'sk', zh: 'zh', ja: 'ja', ko: 'ko', no: 'no', bu: 'bu', ma: 'ma', af: 'af', tr: 'hi' };
const NEAR = { no: ['zh', 'pe'], ma: ['ar', 'bu'], af: ['ar'], sk: ['hi'], ar: ['pe'], ko: ['zh'], bu: ['hi', 'zh'], pe: ['ar'], hi: ['pe'], zh: ['ko'], ja: ['zh'], eu: ['ar'] };
const hash = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const NUM = {};

function countOf(c, cat) {
  const key = c + cat;
  if (NUM[key] != null) return NUM[key];
  let n = 0; for (let i = 1; i <= 40; i++) if (HAVE.has(`p_${c}_${cat}_${i}`)) n = i;   // des numéros peuvent manquer
  return (NUM[key] = n);
}

const pick = (c, cat, i) => `assets/v2/portraits/p_${c}_${cat}_${i}.webp?v=7`;
/** Portraits d'une faction : ceux du tri (data/portraits_factions.js), plus les nouveaux p_<civ>_<faction>[_m|_f]_<n>. Version DEV du même visage si elle existe. */
const POOL = {};
const famUrl = (x) => {
  const F = FACT[x.fam]; if (!F) return ''; const k = F.id + (F.s === 'x' ? (x.female ? '_f' : '_m') : ''); const nat = F.c === 'eu' ? `${F.id}_${x.k}${k.slice(F.id.length)}` : k, kp = nat + k; let L = POOL[kp];
  if (!L) {
    L = POOL[kp] = []; L.nat = 0; if (nat !== k) for (let n = 1; n <= 40; n++) if (HAVE.has(`p_${nat}_${n}`)) L.nat = L.push(`p_${nat}_${n}`);
    { L.push(...(PFAC[k] || '').split(' ').filter((q) => q && HAVE.has(q))); for (let n = 1; n <= 40; n++) if (HAVE.has(`p_${k}_${n}`)) L.push(`p_${k}_${n}`); }
  }
  // les portraits importés s'ajoutent à ceux du jeu : d'abord les siens, puis ceux du pays (chez les Européens), puis les communs, qui servent à ceux qui arrivent ensuite
  const A = nat !== k ? mineOf(nat) : mineOf(k), B = nat !== k ? mineOf(k) : [], T = [...A, ...L.slice(0, L.nat), ...B, ...L.slice(L.nat)]; if (!T.length) return '';
  const h = x.pn ?? hash(x.id), N = nat !== k ? A.length + L.nat : 0, C = T.length - N, r = x.visRang || 0, q = T[!N ? h % T.length : r < N || !C ? h % N : N + (h % C)];
  return q[0] === 'l' ? mineUrl(q) : `assets/v2/portraits/${q}.webp?v=7`;
};

/** URL du portrait d'une personne (x.pk : 'g' homme de guerre, 'v' homme de cour), ou '' si aucun n'est disponible. */
export function portraitUrl(kind, x) {
  if (!ready) return '';
  if (!x.fictional) {
    for (const id of [x.id, ALIAS[x.id], x.gv, ALIAS[x.gv]]) if (id && HAVE.has(`p_${id}`)) return `assets/v2/portraits/p_${id}_1.webp?v=7`;
  }
  const pol = POLITIES[x.k];
  const base = CULT[pol ? pol.culture : 'hi'] || 'hi';
  if (x.fictional && famUrl(x)) return famUrl(x);
  const cat = ((x.pk || kind) === 'v' ? 'a' : 'g') + (x.female ? 'f' : 'm');
  for (const c of [base, ...(NEAR[base] || [])]) {
    const n = countOf(c, cat);
    if (n) { let i = 1 + (hash(x.id) % n); while (!HAVE.has(`p_${c}_${cat}_${i}`)) i = 1 + (i % n); return pick(c, cat, i); }
  }
  return '';
}
