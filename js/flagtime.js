// Drapeaux datés : quand un pays a changé de pavillon, chaque époque montre le sien. [année de début, dessin ou description], du plus ancien au plus récent.
const rect = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const disc = (c, col, x, y, r) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const moon = (c, col, bg, x, y, r) => { disc(c, col, x, y, r); disc(c, bg, x + r * 0.38, y, r * 0.82); };
const star = (c, col, x, y, r, n = 5, k = 0.45) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
const line = (c, col, t, ...p) => { c.strokeStyle = col; c.lineWidth = t; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const rays = (c, col, x, y, r, n = 14) => { disc(c, col, x, y, r * 0.55); for (let i = 0; i < n; i++) { const a = (i * Math.PI * 2) / n; line(c, col, Math.max(1, r * 0.13), [x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7], [x + Math.cos(a) * r, y + Math.sin(a) * r]); } };
const lys = (c, col, x, y, h) => { c.fillStyle = col; for (const [a, l] of [[-0.75, 0.75], [0, 1], [0.75, 0.75]]) { c.save(); c.translate(x, y + h * 0.18); c.rotate(a); c.beginPath(); c.ellipse(0, -h * 0.36 * l, h * 0.13, h * 0.36 * l, 0, 0, 7); c.fill(); c.restore(); } rect(c, col, x - h * 0.26, y + h * 0.12, h * 0.52, h * 0.1); rect(c, col, x - h * 0.06, y + h * 0.12, h * 0.12, h * 0.34); };
const union = (c, w, h, st) => { rect(c, '#1c2f6e', 0, 0, w, h); c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); for (const p of [[[0, 0], [w, h]], [[w, 0], [0, h]]]) { line(c, '#f4f1e6', h * 0.2, ...p); if (st) line(c, '#c4161c', h * 0.07, ...p); } c.restore(); rect(c, '#f4f1e6', w / 2 - h * 0.17, 0, h * 0.34, h); rect(c, '#f4f1e6', 0, h * 0.33, w, h * 0.34); rect(c, '#c4161c', w / 2 - h * 0.1, 0, h * 0.2, h); rect(c, '#c4161c', 0, h * 0.4, w, h * 0.2); };
const george = (c, w, h) => { rect(c, '#f4f1e6', 0, 0, w, h); rect(c, '#c4161c', w / 2 - h * 0.1, 0, h * 0.2, h); rect(c, '#c4161c', 0, h * 0.4, w, h * 0.2); };
const company = (canton) => (c, w, h) => { for (let i = 0; i < 13; i++) rect(c, i % 2 ? '#f4f1e6' : '#c4161c', 0, (h * i) / 13, w, h / 13 + 0.5); canton(c, w * 0.46, h * 0.54); };
const elephant = (c, col, x, y, s) => { c.fillStyle = col; c.beginPath(); c.ellipse(x + s * 0.08, y, s * 0.5, s * 0.3, 0, 0, 7); c.fill(); disc(c, col, x - s * 0.45, y - s * 0.12, s * 0.23); for (const d of [-0.25, -0.05, 0.22, 0.42]) rect(c, col, x + s * d, y + s * 0.1, s * 0.13, s * 0.42); line(c, col, s * 0.12, [x - s * 0.62, y - s * 0.05], [x - s * 0.7, y + s * 0.3], [x - s * 0.6, y + s * 0.42]); };
const shield = (c, x, y, h) => { c.fillStyle = '#c4161c'; c.beginPath(); c.moveTo(x - h * 0.3, y - h * 0.38); c.lineTo(x + h * 0.3, y - h * 0.38); c.lineTo(x + h * 0.3, y + h * 0.1); c.quadraticCurveTo(x, y + h * 0.55, x - h * 0.3, y + h * 0.1); c.fill(); c.fillStyle = '#f4f1e6'; c.beginPath(); c.moveTo(x - h * 0.17, y - h * 0.25); c.lineTo(x + h * 0.17, y - h * 0.25); c.lineTo(x + h * 0.17, y + h * 0.06); c.quadraticCurveTo(x, y + h * 0.32, x - h * 0.17, y + h * 0.06); c.fill(); for (const [a, b] of [[0, -0.14], [0, 0.08], [-0.1, -0.03], [0.1, -0.03]]) rect(c, '#1f3a8a', x + h * a - h * 0.035, y + h * b - h * 0.045, h * 0.07, h * 0.09); };
const lisBlanc = (c, w, h) => { rect(c, '#f4f1e6', 0, 0, w, h); for (const [x, y] of [[0.5, 0.27], [0.27, 0.64], [0.73, 0.64]]) lys(c, '#d9a520', w * x, h * y, h * 0.38); };

export const TIMED = {
  // France : lis royaux, puis tricolore décrété en février 1794 ; la Restauration ramène le blanc de 1815 à 1830
  fr: [[0, lisBlanc], [1794, 'v3:#0055a4,#ffffff,#ef4135'], [1815, lisBlanc], [1830, 'v3:#0055a4,#ffffff,#ef4135']],
  // Angleterre : Saint-Georges, pavillon rayé de la Compagnie dont le canton suit l'Union de 1707 puis celle de 1801, Union Jack après 1858
  gb: [[0, george], [1600, company(george)], [1707, company((c, w, h) => union(c, w, h, false))], [1801, company((c, w, h) => union(c, w, h, true))], [1858, (c, w, h) => union(c, w, h, true)]],
  // Provinces-Unies : l'orange cède au rouge vers 1650
  nl: [[0, 'h3:#e8731a,#f4f1e6,#21468b'], [1650, 'h3:#ae1c28,#ffffff,#21468b']],
  // Portugal : ordre du Christ, armes royales sur blanc, bleu et blanc des libéraux, vert et rouge de la République
  pt: [[1640, (c, w, h) => { rect(c, '#f4f1e6', 0, 0, w, h); shield(c, w / 2, h / 2, h); }], [1830, (c, w, h) => { rect(c, '#2a62b0', 0, 0, w / 2, h); rect(c, '#f4f1e6', w / 2, 0, w / 2, h); shield(c, w / 2, h / 2, h * 0.9); }], [1911, (c, w, h) => { rect(c, '#1b6b2e', 0, 0, w * 0.4, h); rect(c, '#c62828', w * 0.4, 0, w * 0.6, h); disc(c, '#f4c542', w * 0.4, h / 2, h * 0.26); shield(c, w * 0.4, h / 2, h * 0.5); }]],
  // Espagne : croix de Bourgogne, puis rouge et or en 1785
  es: [[0, (c, w, h) => { rect(c, '#f4f1e6', 0, 0, w, h); for (const p of [[[w * 0.12, h * 0.05], [w * 0.88, h * 0.95]], [[w * 0.88, h * 0.05], [w * 0.12, h * 0.95]]]) { line(c, '#c4161c', h * 0.11, ...p); for (let i = 1; i < 6; i++) { const x = p[0][0] + ((p[1][0] - p[0][0]) * i) / 6, y = p[0][1] + ((p[1][1] - p[0][1]) * i) / 6; disc(c, '#c4161c', x, y, h * 0.075); } } }], [1785, (c, w, h) => { rect(c, '#c4161c', 0, 0, w, h); rect(c, '#f2c21c', 0, h * 0.25, w, h * 0.5); disc(c, '#a8231f', w * 0.35, h / 2, h * 0.11); }]],
  // Russie : étendard des tsars, blanc-bleu-rouge de Pierre le Grand, noir-or-blanc impérial de 1858 à 1883
  ru: [[0, (c, w, h) => { rect(c, '#a8231f', 0, 0, w, h); rect(c, '#e6b422', w / 2 - h * 0.05, h * 0.14, h * 0.1, h * 0.72); rect(c, '#e6b422', w / 2 - h * 0.22, h * 0.3, h * 0.44, h * 0.1); line(c, '#e6b422', h * 0.08, [w / 2 - h * 0.14, h * 0.6], [w / 2 + h * 0.14, h * 0.7]); }], [1693, 'h3:#ffffff,#1f4fa0,#c4161c'], [1858, 'h3:#1b1b1b,#e6b422,#ffffff'], [1883, 'h3:#ffffff,#1f4fa0,#c4161c']],
  // Ottomans : trois croissants, puis croissant et étoile à la fin du XVIIIe siècle
  ot: [[0, (c, w, h) => { rect(c, '#b3202a', 0, 0, w, h); disc(c, '#1f7a3e', w / 2, h / 2, h * 0.38); for (const [x, y] of [[-0.14, -0.12], [0.14, -0.12], [0, 0.14]]) moon(c, '#f2d675', '#1f7a3e', w / 2 + h * x, h / 2 + h * y, h * 0.1); }], [1793, (c, w, h) => { rect(c, '#c8102e', 0, 0, w, h); moon(c, '#fff', '#c8102e', w * 0.42, h / 2, h * 0.28); star(c, '#fff', w * 0.66, h / 2, h * 0.13, 8, 0.6); }], [1844, (c, w, h) => { rect(c, '#c8102e', 0, 0, w, h); moon(c, '#fff', '#c8102e', w * 0.42, h / 2, h * 0.28); star(c, '#fff', w * 0.66, h / 2, h * 0.14); }]],
  // Perse safavide : fond vert et lune, puis soleil ; le tricolore n'arrive qu'en 1906
  sa: [[0, (c, w, h) => { rect(c, '#1d7a3e', 0, 0, w, h); disc(c, '#e6b422', w / 2, h / 2, h * 0.24); }], [1524, (c, w, h) => { rect(c, '#1d7a3e', 0, 0, w, h); rays(c, '#e6b422', w / 2, h / 2, h * 0.36); }]],
  qa: [[0, (c, w, h) => { rect(c, '#b3202a', 0, 0, w, h); rays(c, '#e6b422', w / 2, h / 2, h * 0.36); }], [1848, (c, w, h) => { rect(c, '#f4f1e6', 0, 0, w, h); rect(c, '#1b8f3a', 0, 0, w, h * 0.12); rect(c, '#c8102e', 0, h * 0.88, w, h * 0.12); rays(c, '#e6b422', w / 2, h / 2, h * 0.3); }], [1906, 'h3:#1b8f3a,#ffffff,#c8102e|sun:#f4c542']],
  // Qing : bannière jaune bordée de rouge, puis dragon bleu à partir de 1862
  mc: [[0, 'bord:#f2c200,#c4161c'], [1862, 'solid:#f2c200|dragon:#1d4ed8']],
  // Corée : étendard au dragon, puis taegeuk en 1883
  jo: [[0, 'bord:#e0b52c,#a8231f|dragon:#a8231f'], [1883, 'solid:#ffffff|yinyang:#c8102e,#1d4ed8']],
  // Siam : rouge uni, roue blanche en 1782, éléphant blanc de 1855 à 1916
  sy: [[0, 'solid:#c8102e'], [1782, 'solid:#c8102e|wheel:#ffffff'], [1855, (c, w, h) => { rect(c, '#c8102e', 0, 0, w, h); elephant(c, '#fff', w / 2, h * 0.46, h * 0.6); }]],
  // Éthiopie : croix d'or, puis les trois couleurs en 1897
  et: [[0, (c, w, h) => { rect(c, '#1f7a3e', 0, 0, w, h); rect(c, '#e6b422', w / 2 - h * 0.07, h * 0.14, h * 0.14, h * 0.72); rect(c, '#e6b422', w / 2 - h * 0.3, h * 0.36, h * 0.6, h * 0.14); }], [1897, 'h3:#2e8b57,#f2c200,#c8102e']],
};
let YEAR = 1515;
export const flagYear = () => YEAR;
/** Rang du drapeau d'un pays cette année-là ; -1 : dessin habituel. */
const rank = (pid, y) => { const T = TIMED[pid]; let k = -1; if (T) for (let i = 0; i < T.length; i++) if (y >= T[i][0]) k = i; return k; };
/** Change l'année ; renvoie les pays dont le drapeau vient de changer. */
export function setFlagYear(y) { if (y === YEAR) return []; const L = Object.keys(TIMED).filter((p) => rank(p, y) !== rank(p, YEAR)); YEAR = y; return L; }
export const timedFlag = (pid) => { const k = rank(pid, YEAR); return k < 0 ? null : TIMED[pid][k][1]; };
