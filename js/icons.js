import { culte } from './data/cultes.js';
import { ui } from './data/icones.js';
import { drawPennant } from './flags.js';
import { drawUnitSprite, hasUnitImage } from './unitsprites.js';
// Icônes provisoires dessinées en code (SVG 24×24). À remplacer par de vrais sprites plus tard :
// il suffit de réécrire ces fonctions pour qu'elles renvoient une <img> ou un autre SVG.
const S = (body, extra = '') => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${extra}>${body}</svg>`;

const CLS = { inf: ui('inf'), cav: ui('cav'), art: ui('art'), spe: ui('spe'), ship: ui('ship') };
export const unitIcon = (cls) => CLS[cls] || CLS.inf;

const REL = {
  mu: S('<path d="M5 20V12a7 7 0 0 1 14 0v8z" fill="currentColor" fill-opacity=".2"/><path d="M12 2v3M3 20h18M3 20V9M21 20V9"/>'),
  hi: S('<path d="M6 20 8 13l2-4 2-6 2 6 2 4 2 7z" fill="currentColor" fill-opacity=".2"/><path d="M4 20h16M12 3v-1"/>'),
  bu: S('<path d="M4 20c0-5 3-8 8-8s8 3 8 8z" fill="currentColor" fill-opacity=".2"/><path d="M12 12V3M9 6h6M12 20v-4"/>'),
  sk: S('<path d="M5 20v-8h14v8z"/><path d="M7 12c0-4 2-6 5-8 3 2 5 4 5 8" fill="currentColor" fill-opacity=".3"/><path d="M12 2v2"/>'),
  eu: S('<path d="M6 20V10l6-6 6 6v10z" fill="currentColor" fill-opacity=".2"/><path d="M12 4V1M10.5 2.5h3M10 20v-5h4v5"/>'),
  tr: S('<path d="M12 3v18M7 7h10M8 11h8M9 15h6"/><circle cx="12" cy="5" r="1.2"/>'),
};
const BASE = { res: ui('res'), urb: ui('urb'), def: ui('def'), port: ui('port'), wall: ui('wall') };
// Images de bâtiments (v2) : assets/v2/buildings/manifest.json liste les clés livrées (<clé>_1.webp).
// Une image par niveau ; à défaut le niveau inférieur, puis la version générique, puis le dessin SVG.
const BIMG = new Set();
if (typeof fetch === 'function') fetch('assets/v2/buildings/manifest.json?v=12').then((r) => (r.ok ? r.json() : [])).then((n) => n.forEach((k) => BIMG.add(k.replace(/_1$/, '')))).catch(() => {});
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export const CAT_COLOR = { res: '#6f9a3c', urb: '#c9822b', def: '#b8483c', rel: '#8a5fb0', port: '#3f86b8', wall: '#8b8b86' };
// jeu d'images à utiliser selon la culture
const SETS = {
  urb: { eu: 'eu', ar: 'ar', pe: 'pe', hi: 'hi', sk: 'sk', zh: 'zh', ko: 'ko', ja: 'ja', no: 'no', bu: 'bu', ma: 'ma', af: 'af' },
  fort: { eu: 'eu', ar: 'ar', pe: 'pe', hi: 'hi', sk: 'sk', zh: 'zh', ko: 'ko', ja: 'ja', no: 'no', bu: 'bu', ma: 'ma', af: 'af' },
  def: { eu: 'eu', ar: 'ar', pe: 'mu', hi: 'mu', sk: 'mu', zh: 'zh', ko: 'zh', ja: 'ja', no: 'zh', bu: 'zh', ma: 'ar', af: 'ar' },
  port: { eu: 'eu', ar: 'ar', pe: 'ar', af: 'ar', hi: 'in', sk: 'in', zh: 'zh', ko: 'zh', ja: 'ja', no: 'zh', bu: 'ma', ma: 'ma' },
  rel: { afm: 'mu', eu: 'eu', ar: 'mu', pe: 'mu', hi: 'hi', sk: 'sk', zh: 'zh', ko: 'zh', ja: 'ja', no: 'no', bu: 'bu', ma: 'mu', af: 'af' },
};
export const buildingKey = (cat, culture, lv, pays = null) => {
  // une puissance européenne a ses propres images : niveaux 1, 3 et 5, le 2 et le 4 prennent celui d'en dessous
  if (culture === 'eu' && pays) for (let l = Math.max(1, lv || 1), n = 0; l >= 1 && n < 2; l--, n++) if (BIMG.has(`b_${cat}_eu_${pays}_${l}`)) return `b_${cat}_eu_${pays}_${l}`;
  const set = SETS[cat] && SETS[cat][culture];
  const alt = (cat === 'urb' || cat === 'fort') ? { pe: 'mu', sk: 'hi', bu: 'as' }[culture] : null;   // jeu voisin tant que le propre jeu n'est pas livré
  const bases = set ? [`b_${cat}_${set}`, ...(alt ? [`b_${cat}_${alt}`] : []), `b_${cat}`] : [`b_${cat}`];
  for (const base of bases) for (let l = Math.max(1, lv || 1); l >= 1; l--) if (BIMG.has(`${base}_${l}`)) return `${base}_${l}`;
  return null;
};
/** Image de bâtiment représentant un lieu sur la carte (urbain d'abord, sinon défense), ou null. */
const RURAL = { ferme: 'b_ferme', plantation: 'b_plant', mine: 'b_mine', saline: 'b_saline', perles: 'b_perles', foret: 'b_foret' };
/** Région d'image d'un lieu : af Afrique de l'Est, st steppe, pm Moyen-Orient, in Inde, ea Asie de l'Est, sea Asie du Sud-Est. */
export const regImg = (la, lo) => ((lo < 44 && la < 20) || (la < 12 && lo < 52) ? 'af' : la >= 41 && lo >= 50 && lo <= 122 ? 'st' : lo < 68 ? 'pm' : lo < 95 ? 'in' : (lo >= 100 && la >= 22) || lo >= 118 ? 'ea' : 'sea');
const PROCHE = { af: 'pm', st: 'pm', sea: 'ea', pm: 'in', in: 'pm', ea: 'sea' };
/** La clé livrée pour cette région, à défaut celle d'une région voisine : regKey('b_relais', s, 2). n : niveau, ou null. */
export function regKey(pre, s, n = null) { const r = regImg(s.lat, s.lon), R = [r, PROCHE[r], PROCHE[PROCHE[r]]]; for (const q of R) for (let k = n ?? 0; k >= (n == null ? 0 : 1); k--) { const c = `${pre}_${q}${n == null ? '' : `_${k}`}`; if (BIMG.has(c)) return c; } return null; }
export function siteBuildingKey(site) {
  if (site.car && !site.ft) { const k = site.lv?.def > 0 ? buildingKey('def', site.culture || 'hi', site.lv.def, site.owner) : regKey('b_car', site); if (k) return k; }
  if (site.bac && !(site.lv?.def > 0)) { const k = regKey('b_quai', site, Math.max(1, Number(site.quai) || 1)); if (k) return k; }
  if (site.ft && site.lv?.def > 0) { const k = buildingKey('def', site.culture || 'hi', site.lv.def, site.owner); if (k) return k; }
  if (site.kind === 'pont') {
    const n = { none: 1, fort: 2 }[site.building] || 3, la = site.lat, lo = site.lon;
    // style selon la région : Himalaya, Asie de l'Est, Asie du Sud-Est, sinon Perse / Inde / monde ottoman
    const st = la >= 27 && lo >= 70 && lo <= 100 ? 'hm' : lo >= 100 && la >= 22 ? 'ea' : lo >= 95 && la < 22 ? 'sea' : 'pm';
    // styles plus précis dès que leurs images existent : Afrique et Nil, Inde ; gués et bacs (« Passage ») ont leur propre image
    const af = (lo < 44 && la < 25) || (la < 12 && lo < 52), inde = lo >= 68 && lo < 95 && la < 27, steppe = la >= 38 && lo >= 45 && lo <= 118, nm = site.name || '';
    if (/^Gué /.test(nm)) { const k = `b_gue_${af ? 'af' : steppe || st === 'pm' ? 'st' : st === 'sea' ? 'ea' : st}`; if (BIMG.has(k)) return k; }
    if (/^Passage /.test(nm)) { const k = `b_bac_${af ? 'af' : st}`; if (BIMG.has(k)) return k; }
    for (const k of [...(af ? [`b_pont_af_${n}`] : inde ? [`b_pont_in_${n}`] : []), `b_pont_${st}_${n}`, `b_pont_${n}`]) if (BIMG.has(k)) return k;
    return null;
  }
  if (site.kind !== 'ville') {
    const pre = RURAL[site.kind]; if (!pre) return null;
    if (site.mv && !(site.lv?.res > 0)) { const k = regKey(site.mv.m === 'prosp' ? 'b_prosp' : 'b_camp', site); if (k) return k; }
    const lv = site.building === 'rural2' ? 2 : 1, la = site.lat, lo = site.lon;
    // variante régionale : Afrique de l'Est, steppe, Moyen-Orient, Inde, Asie de l'Est, Asie du Sud-Est
    const st = (lo < 44 && la < 20) || (la < 12 && lo < 52) ? 'af' : la >= 41 && lo >= 50 && lo <= 122 ? 'st' : lo < 68 ? 'pm' : lo < 95 ? 'in' : (lo >= 100 && la >= 22) || lo >= 118 ? 'ea' : 'sea';
    for (const k of [`${pre}_${st}_${lv}`, `${pre}_${lv}`]) if (BIMG.has(k)) return k;
    return null;
  }
  const lv = site.lv || {};
  const cult = site.culture || 'hi';
  // un seul bâtiment : on montre celui-là ; plusieurs : urbain d'abord, puis défense, religion, port, ressource
  if (lv.urb > 0 && (lv.def > 0 || site.wall > 0)) { const f = buildingKey('fort', cult, lv.urb, site.owner); if (f && f.startsWith('b_fort')) return f; }
  for (const cat of ['urb', 'def', 'rel', 'port', 'res']) {
    if (lv[cat] > 0) { const k = buildingKey(cat, cat === 'rel' ? culte(site) : cult, lv[cat], site.owner); if (k) return k; }
  }
  return buildingKey('urb', cult, 1, site.owner) || null;
}
// Images à plat de la carte et des fiches (b_curb_, b_cfort_, b_cdef_ et l'ancienne clé avec un c devant) ; les autres bâtiments gardent leur image en relief.
const FORTS = { ar: 'ar', ma: 'ar', af: 'ar', zh: 'zh', ko: 'zh', no: 'zh', bu: 'zh', ja: 'ja' };
/** Style d'un lieu sur la carte : une puissance européenne a le sien ; l'Inde de culture persane est moghole, le bas Gange et l'Assam bengalis. */
export function styleCarte(s) {
  const c = s.culture || 'hi', la = s.lat, lo = s.lon;
  if (c === 'eu') return BIMG.has(`b_curb_eu${s.owner}_1`) ? `eu${s.owner}` : 'eupt';
  if ((c === 'hi' || c === 'pe') && lo >= 87 && lo < 97 && la >= 21 && la < 28.5) return 'as';
  return c === 'pe' && lo >= 70 && lo < 90 && la < 35.5 ? 'mu' : c;
}
/** La version à plat d'une image, au niveau le plus proche ; à défaut l'image elle-même. */
export const plat = (k) => {
  if (/^b_foret_\d$/.test(k)) k = k.replace('foret', 'foret_sea');   // l'Afrique n'a pas son camp forestier : celui aux toits de paille
  const c = `b_c${k.slice(2)}`; if (BIMG.has(c)) return c;
  if (c.startsWith('b_cgue_') && BIMG.has('b_cgue_af')) return 'b_cgue_af';   // gué sans image à lui : des planches entre deux mâts
  const m = /^(.*_)(\d)$/.exec(c); if (m) for (let d = 1; d < 3; d++) for (const n of [+m[2] - d, +m[2] + d]) if (BIMG.has(m[1] + n)) return m[1] + n;
  return k;
};
/** Ville ouverte (urb), ville murée (fort) ou fort (def) à plat, dans le style du lieu, au niveau livré le plus proche. */
export function villePlate(cat, s, lv) {
  if (cat === 'def' && s.bati) s = { ...s, culture: s.bati.c, owner: s.bati.p };   // un fort garde le style de son bâtisseur
  let st = styleCarte(s); if (cat === 'def' && !st.startsWith('eu') && ![1, 2, 3, 4, 5].some((n) => BIMG.has(`b_cdef_${st}_${n}`))) st = FORTS[st] || 'mu';   // pas encore de fort à lui : le plus proche
  const l = Math.max(1, Math.min(5, lv || 1)); for (let d = 0; d < 5; d++) for (const n of [l - d, l + d]) if (BIMG.has(`b_c${cat}_${st}_${n}`)) return `b_c${cat}_${st}_${n}`;
  return null;
}
/** Un pont, un bac, un quai ou un carrefour, dans le style de qui l'a bâti ; null si ce style n'a pas d'image : celui de la région sert. */
const OUVR = { hi: 'in', sk: 'in', ar: 'pm', pe: 'pm', af: 'af', zh: 'ea', ko: 'ea', ja: 'ea', bu: 'sea', ma: 'sea', no: 'st', eu: 'eu' };
function ouvrageDe(s, k) {
  const m = /^b_(pont|bac|quai|car)(?:_[a-z]+)?(?:_(\d))?$/.exec(k); if (!m) return null;
  const la = s.lat, lo = s.lon, c = s.bati.c, tibet = c === 'no' && la >= 26 && la < 37 && lo >= 78 && lo <= 103;
  const r = tibet ? 'hm' : c === 'pe' && lo >= 68 && lo < 97 && la < 35.5 ? 'in' : OUVR[c];
  for (const q of { hm: ['hm', 'st'], in: m[1] === 'bac' ? ['pm'] : ['in'], st: ['st', 'pm'] }[r] || [r]) { const x = plat(`b_${m[1]}_${q}${m[2] ? `_${m[2]}` : ''}`); if (BIMG.has(x) && aPlat(x)) return x; }
  return null;
}
/** L'image d'un lieu sur la carte et dans sa fiche : celle à plat au niveau le plus proche, à défaut l'ancienne. */
export function carteKey(s) {
  const k = siteBuildingKey(s); if (!k) return k;
  const m = /^b_(urb|fort|def)_/.exec(k); if (!m && s.kind === 'ville' && /^b_(rel|port|res)/.test(k)) return villePlate('urb', s, 1) || k;   // une ville sans quartier bâti reste un hameau de sa culture
  if (!m) return (s.bati && ouvrageDe(s, k)) || plat(k);
  return villePlate(m[1], s, m[1] === 'def' ? s.lv?.def : s.lv?.urb) || k;
}
/** Vrai pour une image à plat : elle se pose sur la carte sans ombre. */
export const aPlat = (k) => /^b_c(urb|fort|def|pont|pontons|glace|gue|bac|quai|camp|prosp|car|ferme|mine|plant|foret|perles|saline)(_|$)/.test(k);
/** Première image livrée parmi ces clés, ou null. */
export const haveB = (...keys) => keys.find((x) => BIMG.has(x)) || null;
/** Petite traversée d'une route : pont, pontons, gue, bac ou glace, dans le style de la région ; null tant que l'image n'existe pas. */
function traversee(type, la, lo) {
  const af = (lo < 44 && la < 25) || (la < 12 && lo < 52), inde = lo >= 68 && lo < 95 && la < 27, steppe = la >= 38 && lo >= 45 && lo <= 118;
  const st = la >= 27 && lo >= 70 && lo <= 100 ? 'hm' : lo >= 100 && la >= 22 ? 'ea' : lo >= 95 && la < 22 ? 'sea' : 'pm';
  if (type === 'pontons') return haveB('b_pontons'); if (type === 'glace') return haveB('b_glace');
  if (type === 'gue') return haveB(`b_gue_${af ? 'af' : steppe || st === 'pm' ? 'st' : st === 'sea' ? 'ea' : st}`);
  if (type === 'bac') return haveB(`b_bac_${af ? 'af' : st}`);
  return haveB(...(af ? ['b_pont_af_1'] : inde ? ['b_pont_in_1'] : []), `b_pont_${st}_1`);
}
export function crossKey(type, la, lo) { const k = traversee(type, la, lo); return k && plat(k); }
/** Image d'un bâtiment nommé (palais, monument, quartier), ou '' tant qu'elle n'est pas dessinée. */
export const bImg = (...keys) => { const k = keys.flatMap((x) => [`b_c${x.slice(2)}`, x]).find((x) => BIMG.has(x));   // la version à plat d'abord, si elle est livrée
  return k ? `<img class="bimg" loading="lazy" src="assets/v2/buildings/${k}_1.webp?v=13" alt="">` : ''; };
/** Quartier marchand, selon la confrérie qui le tient et son niveau (1 à 3). */
export const quartImg = (net, n) => { return bImg(...[4, 3, 2, 1].filter((x) => x <= n).map((x) => `b_quart_${net}_${x}`)); };
const EUP = new Set(['pt', 'nl', 'gb', 'fr', 'es', 'ru']);
const MOSQ = { ar: 'ar', pe: 'pe', ma: 'ma', afm: 'af' }, TEMP = new Set(['hi', 'sk', 'bu', 'zh', 'ko', 'ja', 'no']), PORTS = { ar: 'ar', pe: 'ar', af: 'ar', hi: 'in', sk: 'in', zh: 'zh', ko: 'zh', no: 'zh', ja: 'ja', bu: 'ma', ma: 'ma' };
const REGC = { ar: 'pm', pe: 'pm', af: 'pm', hi: 'in', sk: 'in', zh: 'ea', ko: 'ea', ja: 'ea', no: 'ea', bu: 'sea', ma: 'sea' };
/** Région d'architecture d'une culture ; la Perse en Inde bâtit à l'indienne. */
const regC = (c, s) => (c === 'pe' && s && ['mu', 'as'].includes(styleCarte({ ...s, culture: 'pe' })) ? 'in' : REGC[c] || 'in');
/** Culte, port, enceinte et domaine à plat, au niveau le plus proche ; null tant que rien n'est livré. culture : pour un culte, celle du lieu de culte (voir cultes.js). */
function fichePlate(cat, culture, lv, pays, s) {
  const eu = EUP.has(pays) ? pays : null; let b = null;
  if (cat === 'rel') {
    if (culture === 'eu') b = `b_cegl_${eu || 'pt'}`; else if (culture === 'af') b = 'b_cegl_et'; else if (TEMP.has(culture)) b = `b_ctemp_${culture}`;
    else { const t = s && culture === 'pe' ? styleCarte({ ...s, culture: 'pe' }) : null; b = `b_cmosq_${t === 'mu' || t === 'as' ? t : MOSQ[culture] || 'ar'}`; }
  } else if (cat === 'port') b = `b_cport_${eu ? `eu${eu}` : PORTS[culture] || 'eupt'}`;
  else if (cat === 'wall') b = `b_cwall_${eu ? `eu${eu}` : regC(s?.culture || culture, s)}`;
  else if (cat === 'res') b = 'b_cres';
  if (!b) return null; const l = Math.max(1, Math.min(5, lv || 1));
  for (let d = 0; d < 5; d++) for (const n of [l - d, l + d]) if (BIMG.has(`${b}_${n}`)) return `${b}_${n}`;
  return null;
}
/** Un bâtiment du palais : celui de la puissance européenne, celui de la région, celui qui n'existe qu'ici, ou l'ancien. */
export const palImg = (k, pays, culture) => { const x = [EUP.has(pays) ? `b_cpal_${k}_eu${pays}` : `b_cpal_${k}_${regC(culture, null)}`, `b_cpal_${k}`].find((y) => BIMG.has(y)); return x ? bImg(x) : bImg(`b_pal_${k}`, ...({ caravanserail: ['b_caravanserail'], arsenal: ['b_arsenal'] }[k] || [])); };
export const catIcon = (cat, culture = 'hi', lv = 0, pays = null, s = null) => {   // s : le lieu, pour montrer la même image que sur la carte
  const key = ((cat === 'urb' || cat === 'def') && villePlate(cat, s || { culture, owner: pays }, lv)) || fichePlate(cat, culture, lv, pays, s) || buildingKey(cat, culture, lv, pays);
  if (!key) return cat === 'rel' ? REL[culture] || REL.hi : BASE[cat] || BASE.res;
  const num = lv > 0 ? `<i class="rn">${ROMAN[Math.min(lv, 5)]}</i>` : '';
  return `<span class="bicw" style="--bc:${CAT_COLOR[cat] || '#888'}"><img class="bic" src="assets/v2/buildings/${key}_1.webp?v=13" alt="">${num}</span>`;
};


export const ICON = {
  gold: ui('gold'), food: ui('food'), flag: ui('flag'), sword: ui('armees'), bell: ui('bell'), scroll: ui('scroll'), map: ui('provinces'), crown: ui('crown'), hand: ui('diplo'), hourglass: ui('tour'), star: ui('star'), eye: ui('eye'),
  close: S('<path d="M6 6l12 12M18 6 6 18"/>'),
};
export const resIcon = (res) => BASE.res;
/** Vignette illustrée d'une ressource (v2) ; disparaît si l'image manque. */
export const resImg = (id, cls = '') => `<img class="rimg ${cls}" src="assets/v2/resources/r_${id}_1.webp?v=2" alt="" onerror="this.remove()">`;

/** Dessine un petit étendard de force sur le canvas (provisoire). */
export const UI_SCALE = { army: 1, fleet: 1 }; // curseurs de taille des armées et des flottes
export function drawBanner(ctx, x, y, color, men, opts = {}) {
  const { fleet = false, selected = false, enemy = false, pid = null, cls = fleet ? 'ship' : 'inf', cult = 'hi', nombre = 1 } = opts;
  ctx.save(); ctx.translate(x, y);
  { const k = fleet ? UI_SCALE.fleet : UI_SCALE.army; ctx.scale(k, k); }
  if (selected) { ctx.beginPath(); ctx.arc(0, -8, 20, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b1a17'; ctx.stroke(); }
  // sprite de l'unité dominante, fanion du royaume planté à côté, effectif en dessous
  const big = hasUnitImage(cls, cult);
  drawUnitSprite(ctx, cls, 0, 6, big ? 32 : 26, { cult, tint: color });
  drawPennant(ctx, pid, big ? 19 : 13, 6, big ? 32 : 27, color);
  const txt = men >= 1000 ? `${(men / 1000).toFixed(men >= 10000 ? 0 : 1)}k` : `${Math.round(men / 50) * 50}`;
  ctx.font = '700 9.5px -apple-system, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(txt).width + 8;
  ctx.beginPath(); ctx.roundRect(-w / 2, 8, w, 12, 6); ctx.fillStyle = enemy ? 'rgba(120,20,20,.92)' : 'rgba(27,26,23,.9)'; ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = enemy ? '#ffefe0' : '#fffaf0'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 14.5);
  if (nombre > 1) {   // plusieurs armées (ou escadres) sous ce fanion
    ctx.beginPath(); ctx.arc(17, -24, 8, 0, 7); ctx.fillStyle = '#ffd34d'; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#1b1a17'; ctx.stroke();
    ctx.fillStyle = '#1b1a17'; ctx.fillText(String(nombre), 17, -23.5);
  }
  ctx.restore();
}

/** Quartier d'habitation d'un peuple, à défaut le niveau le plus proche. */
export const popImg = (c, n, pays = null) => { const k = c === 'eu' ? `b_cpop_eu${EUP.has(pays) ? pays : 'pt'}_${n}` : ''; return BIMG.has(k) ? bImg(k) : popCommun(c, n); };   // les Européens ont les maisons de la puissance qui tient la ville
const popCommun = (c, n) => bImg(...[n, n - 1, n + 1, n - 2, n + 2, n - 3, n + 3].filter((x) => x >= 1 && x <= 4).map((x) => `b_pop_${c}_${x}`));
