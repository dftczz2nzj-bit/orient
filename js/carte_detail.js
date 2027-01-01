// Le fond des cartes où l'on décide : côtes, pays en liseré, montagnes, fleuves, routes et villes. Tout est tracé au trait, net à n'importe quel zoom,
// et chaque ville, chaque route, chaque fleuve sait répondre au doigt (voir `sousLeDoigt`).
import { LAND_RINGS } from './data/land.js';
import { RIVERS, MOUNTS } from './data/relief.js';
import { project, unproject } from './geo.js';
import { NAVIGABLES } from './engine/fleuves.js';
import { lacs, lacPres } from './lacs.js';
import { KM } from './engine/util.js';
import { POLITIES } from './data/polities.js';
import { partage, lignes, aires, importance, dessinerFort } from './frontieres.js';
import { getLandMask } from './territory.js';
import { traceRoute, pointsRoute, traceNeuve } from './traces.js';
import { embouchures, dessinerCote } from './embouchures.js';
import { dessinerCanaux, bouchesCanaux } from './canaux_trait.js';
import { dessinerBassins } from './bassins.js';
import { cours } from './tracer.js';
import { siteBuildingKey } from './icons.js';

const col = (q, k = 1) => `rgb(${(POLITIES[q]?.rgb || [150, 140, 120]).map((v) => Math.round(v * k)).join(',')})`;
const ENCRE = '#2a1a10', PAPIER = '#fbf4de';
export const TEINTE_ROUTE = ['#9a8262', '#86663f', '#7a4a24', '#94331f', '#b3261b'];

let etangs = null, terre = null, eaux = null, monts = null;
function geographie() {
  if (terre) return;
  terre = new Path2D(); for (const r of LAND_RINGS) { r.forEach(([lon, lat], i) => terre[i ? 'lineTo' : 'moveTo'](...project(lat, lon))); terre.closePath(); }
  const N = new Map(), lie = (nom, pts) => { const e = N.get(nom) || N.set(nom, { nom, brins: [], major: false }).get(nom); e.brins.push(pts); return e; };
  for (const r of cours()) { const e = lie(r.nom, r.pts); if (r.major) e.major = true; }
  // les tronçons d'un même cours qui se suivent de près sont raccordés, comme pour les barges
  const bouts = RIVERS.flatMap((r) => [r.pts[0], r.pts[r.pts.length - 1]].map((q) => [r.name, q, r]));
  for (const [n, a, r] of bouts) for (const [m, b, q] of bouts) if (n && n === m && r !== q && a[0] < b[0] && Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(a[0] * Math.PI / 180)) * 111 < 45) lie(n, [project(...a), project(...b)]);
  eaux = [...N.values()].map((e) => { const p = new Path2D(); for (const B of e.brins) B.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](...q)); return { ...e, p, long: e.brins.reduce((a, B) => a + B.length, 0) }; });
  etangs = lacs().map((l) => { const p = new Path2D(); l.r.forEach(([lon, lat], i) => p[i ? 'lineTo' : 'moveTo'](...project(lat, lon))); p.closePath(); const m = l.pts.reduce((a, q) => { const c = [(l.bb[0] + l.bb[1]) / 2, (l.bb[2] + l.bb[3]) / 2]; return Math.hypot(q[0] - c[0], q[1] - c[1]) < Math.hypot(a[0] - c[0], a[1] - c[1]) ? q : a; }); return { nom: l.nom, p, c: project(...m), l: project(l.bb[0], l.bb[3])[0] - project(l.bb[0], l.bb[2])[0] }; });
  monts = MOUNTS.map(([lon, lat, h]) => [...project(lat, lon), h]);
}

/** La scène d'une partie, préparée une fois à l'ouverture de la carte. */
export function scene(g, terres = false) {
  geographie(); const S = g.sites, vu = (i) => g.isKnown(i);
  const p = partage({ polities: g.polities, sites: S.map((s) => (s.owner && !vu(s.index) ? { index: s.index, x: s.x, y: s.y, tier: s.tier, kind: s.kind, owner: null } : s)) }, getLandMask());
  const pays = []; for (const [n, rings] of aires(lignes(p))) { const f = new Path2D(); for (const R of rings) { R.forEach(([x, y], m) => (m ? f.lineTo(x, y) : f.moveTo(x, y))); f.closePath(); } pays.push({ q: p.ids[n], f }); }
  const routes = g.roads.filter((r) => r.kind === 'land' && (vu(r.a) || vu(r.b)) && (terres || g.regle < 2 || !g.cheminsVides().has(r))).map((r) => {
    const path = new Path2D(), pts = pointsRoute(r, S[r.a], S[r.b]); traceRoute(path, r, S[r.a], S[r.b]);
    return { r, path, pts, x0: Math.min(...pts.map((q) => q[0])), x1: Math.max(...pts.map((q) => q[0])), y0: Math.min(...pts.map((q) => q[1])), y1: Math.max(...pts.map((q) => q[1])) };
  });
  const villes = S.filter((s) => s.kind !== 'mer' && vu(s.index)).map((s) => ({ s, cap: !!s.owner && g.polities[s.owner]?.capital === s.index, pont: s.kind === 'pont', vierge: g.vierge(s), cache: !terres && g.cachee(s) })).sort((a, b) => (b.cap - a.cap) || (a.vierge - b.vierge) || (a.pont - b.pont) || importance(b.s) - importance(a.s) || b.s.pop - a.s.pop);
  return { pays, routes, villes, ameno: new Set(g.canauxEau().map((c) => c.nom)) };
}
/** Ce fleuve porte-t-il déjà les barges d'un bout à l'autre ? */
export const portable = (g, nom) => NAVIGABLES.has(nom) || lacs().some((l) => l.nom === nom) || (g.canaux_ || []).some((c) => c.brins && c.lit === nom && c.vers == null && !(c.reste > 0));

/** Une petite ville gravée : toits à la couleur du maître. */
export function dessinVille(ctx, x, y, h, s, cap, vide = false) {
  const u = h / 12, toit = s.owner ? col(s.owner) : '#c9bfa6', t = importance(s);
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.strokeStyle = ENCRE; ctx.lineWidth = Math.max(1, h / 11);
  const mur = (a, b, c, d, f) => { ctx.beginPath(); ctx.rect(a * u, b * u, c * u, d * u); ctx.fillStyle = f; ctx.fill(); ctx.stroke(); };
  const fait = (a, b, c, d) => { ctx.beginPath(); ctx.moveTo(a * u, b * u); ctx.lineTo((a + c / 2) * u, (b - d) * u); ctx.lineTo((a + c) * u, b * u); ctx.closePath(); ctx.fillStyle = toit; ctx.fill(); ctx.stroke(); };
  if (cap || t >= 3) { mur(-3, -9, 6, 9, PAPIER); fait(-4, -9, 8, 5); }
  if (t >= 2 || cap) { mur(-9, -6, 5, 8, PAPIER); fait(-9.7, -6, 6.4, 4); mur(4, -6, 5, 8, PAPIER); fait(3.3, -6, 6.4, 4); mur(-7, -2, 14, 5, '#f3e6c4'); }
  else { mur(-4, -4, 8, 6, PAPIER); fait(-5.2, -4, 10.4, 5); }
  if (cap) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = (k % 2 ? 2.2 : 5) * u; ctx.lineTo(q * Math.cos(a), -20 * u + q * Math.sin(a)); } ctx.closePath(); ctx.fillStyle = '#f3b71b'; ctx.fill(); ctx.lineWidth = 1; ctx.stroke(); }
  ctx.restore(); void vide;
}
const IMG = new Map();
function image(k, redraw) { let i = IMG.get(k); if (!i) { i = new Image(); i.onload = redraw; i.src = `assets/v2/buildings/${k}_1.webp?v=12`; IMG.set(k, i); } return i.complete && i.naturalWidth ? i : null; }
/** La taille d'une ville à l'écran, selon son importance et le zoom (e : pixels par unité de carte). 0 : pas encore visible, −1 : un simple point. */
function taille(v, e) {
  if (v.cache) return 0; if (v.vierge) return e >= 30 ? -3 : 0; const t = importance(v.s); if (v.s.ft && v.s.lv.def > 0) return e >= 10 ? -4 : 0; if (v.pont) return e >= 45 ? -2 : 0;
  if (v.cap) return Math.min(26, 12 + e / 12); const min = t >= 4 ? 5 : t >= 3 ? 9 : t >= 2 ? 20 : 34;
  return e < min * 0.55 ? 0 : e < min ? -1 : Math.min(22, 6 + t * 1.6 + e / 16);
}

/**
 * Dessine la scène. V : { x, y, e } (coin haut gauche du monde à l'écran, pixels par unité).
 * o : { W, H, dpr, sel : objets choisis, navig, sobre : sans villes ni routes, libre(x, y, w, h), pose(...), redraw }.
 */
export function dessinerScene(ctx, g, C, V, o) {
  const { W, H, dpr } = o, e = V.e, px = 1 / e, monde = () => ctx.setTransform(dpr * e, 0, 0, dpr * e, dpr * V.x, dpr * V.y), ecran = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const x0 = -V.x / e, y0 = -V.y / e, x1 = x0 + W / e, y1 = y0 + H / e, sx = (x) => V.x + x * e, sy = (y) => V.y + y * e;
  const pris = o.pris, libre = (x, y, w, h) => !pris.some((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < (q[3] + h) / 2);
  ctx.lineJoin = ctx.lineCap = 'round';
  // la mer borde la terre de trois lignes d'eau, puis le parchemin
  monde(); for (const [w, a] of [[16, 0.16], [9, 0.22], [4, 0.3]]) { ctx.strokeStyle = `rgba(236,246,246,${a})`; ctx.lineWidth = w * px; ctx.stroke(terre); }
  ctx.fillStyle = '#efe5ca'; ctx.fill(terre);
  ctx.save(); ctx.clip(terre);
  if (!o.fond) for (const { q, f } of C.pays) {
    ctx.save(); ctx.globalAlpha = 0.13; ctx.fillStyle = col(q); ctx.fill(f); ctx.clip(f); ctx.strokeStyle = col(q, 0.95);
    for (const [w, a] of [[24, 0.14], [15, 0.22], [7, 0.5]]) { ctx.globalAlpha = a; ctx.lineWidth = w * px; ctx.stroke(f); }
    ctx.restore(); ctx.strokeStyle = 'rgba(42,26,16,.75)'; ctx.lineWidth = 1.2 * px; ctx.stroke(f);
  } else o.fond(ctx);
  ctx.restore();
  // montagnes : de petits chevrons hachurés, d'autant plus fournis qu'on s'approche
  ecran(); { const h0 = Math.max(4, Math.min(16, 3 + e / 14)), seuil = e < 10 ? 0.75 : e < 20 ? 0.6 : e < 40 ? 0.45 : 0, pas = h0 * 2.6, places = new Set(); ctx.strokeStyle = 'rgba(92,70,46,.55)'; ctx.fillStyle = 'rgba(214,196,158,.9)'; ctx.lineWidth = 1;
    if (!o.fond) for (const [mx, my, k] of monts) { if (k < seuil || mx < x0 - 1 || mx > x1 + 1 || my < y0 - 1 || my > y1 + 1) continue; const x = sx(mx), y = sy(my), h = h0 * (0.6 + 0.6 * k), cl = `${Math.floor(mx * e / pas)}|${Math.floor(my * e / pas)}`; if (places.has(cl)) continue; places.add(cl); ctx.beginPath(); ctx.moveTo(x - h * 0.8, y + h * 0.4); ctx.lineTo(x, y - h * 0.6); ctx.lineTo(x + h * 0.8, y + h * 0.4); ctx.fill(); ctx.stroke(); if (h > 7) { ctx.beginPath(); ctx.moveTo(x, y - h * 0.6); ctx.lineTo(x + h * 0.2, y + h * 0.35); ctx.moveTo(x + h * 0.22, y - h * 0.28); ctx.lineTo(x + h * 0.45, y + h * 0.35); ctx.stroke(); } } }
  // fleuves : bleu plein s'ils portent les barges, bleu pâle sinon
  const choisis = (t) => (o.sel || []).filter((q) => q.t === t);
  monde(); ctx.save(); ctx.clip(terre);
  const wF = Math.min(9, 1.4 + e / 26);
  for (const f of choisis('fleuve')) { const E = eaux.find((q) => q.nom === f.nom); if (E) { ctx.strokeStyle = 'rgba(244,190,40,.95)'; ctx.lineWidth = (wF + 9) * px; ctx.stroke(E.p); } }
  const eauC = { w: wF * px, bord: 2 * px, rive: PAPIER, eau: '#1b78b8', px, lit: (n) => { const E = eaux.find((q) => q.nom === n); return wF * (E?.major || portable(g, n) ? 1.15 : 0.7) * px; } };
  for (const l of etangs) { ctx.strokeStyle = '#1f68a6'; ctx.lineWidth = 2.4 * px; ctx.stroke(l.p); }   // la rive d'abord, l'eau du lac en dernier : les fleuves y entrent sans barre
  dessinerBassins(ctx, 'rive', '#1f68a6', 1.2 * px); dessinerCanaux(ctx, g, 'rive', eauC);
  for (const E of eaux) { const nav = !!E.nom && portable(g, E.nom), w = wF * (E.major || nav ? 1.15 : 0.7); if (e < 8 && !E.major && !nav) continue; ctx.strokeStyle = 'rgba(250,246,230,.85)'; ctx.lineWidth = (w + 1.8) * px; ctx.stroke(E.p); ctx.strokeStyle = nav ? '#1f68a6' : '#8fb4c6'; ctx.lineWidth = w * px; ctx.stroke(E.p); }
  dessinerCanaux(ctx, g, 'eau', eauC);
  if (g.canaux_?.length) for (const E of eaux) { const nav = !!E.nom && portable(g, E.nom); if (e < 8 && !E.major && !nav) continue; ctx.strokeStyle = nav ? '#1f68a6' : '#8fb4c6'; ctx.lineWidth = wF * (E.major || nav ? 1.15 : 0.7) * px; ctx.stroke(E.p); }
  ctx.restore();
  dessinerBassins(ctx, 'eau', '#5b9cc9');
  for (const l of etangs) { ctx.fillStyle = '#5b9cc9'; ctx.fill(l.p); }   // les lacs portent les barges
  dessinerCote(ctx, terre, [...embouchures().filter((m) => e >= 8 || m.major || portable(g, m.nom)).map((m) => { const nav = !!m.nom && portable(g, m.nom); return { m, w: wF * (m.major || nav ? 1.15 : 0.7) * px, eau: nav ? '#1f68a6' : '#8fb4c6', mer: m.lac ? '#5b9cc9' : null }; }), ...bouchesCanaux(g, eauC.w, eauC.eau)], { cote: ENCRE, trait: 1.2 * px, mer: '#a3bcc3', s: e, vue: [x0, y0, x1, y1] });
  dessinerCanaux(ctx, g, 'chantier', eauC);
  if (o.sobre) { ecran(); return; }
  // routes : la largeur et la couleur disent le niveau
  const lvMin = e < 9 ? 4 : e < 16 ? 3 : e < 26 ? 2 : 0, R = C.routes.filter((q) => q.x1 >= x0 && q.x0 <= x1 && q.y1 >= y0 && q.y0 <= y1), lv = (q) => g.roadAt(q.r.a, q.r.b)?.l ?? 0, elu = new Set(choisis('route').map((q) => `${q.a}|${q.b}`)), sur = (q) => elu.has(`${q.r.a}|${q.r.b}`) || elu.has(`${q.r.b}|${q.r.a}`);
  const wR = [0.9, 1.2, 1.8, 2.6, 3.6], f = Math.min(2.2, 0.55 + e / 70);
  for (const q of R) if (sur(q)) { ctx.strokeStyle = 'rgba(244,190,40,.95)'; ctx.lineWidth = (wR[lv(q)] * f + 9) * px; ctx.stroke(q.path); }
  for (const pas of [0, 1]) for (const q of R) { const l = lv(q); if (l < lvMin && !sur(q)) continue; const w = wR[l] * f, trav = !!g.roadUp[Math.min(q.r.a, q.r.b) * 4096 + Math.max(q.r.a, q.r.b)]?.left; ctx.lineWidth = (pas ? w : w + 2) * px; ctx.strokeStyle = pas ? (trav ? '#d98a1f' : TEINTE_ROUTE[l]) : 'rgba(251,244,222,.9)'; ctx.setLineDash(pas && l < 2 ? [4 * f * px, 3.5 * f * px] : []); ctx.stroke(q.path); }
  ctx.setLineDash([]);
  for (const l of g.liens || []) if (l.reste > 0) { const a = l.dep || g.sites[l.a], b = g.sites[l.dep ? l.dep.vers : l.b]; ctx.beginPath(); traceNeuve(ctx, a, b); ctx.setLineDash([5 * px, 6 * px]); ctx.strokeStyle = '#d98a1f'; ctx.lineWidth = 2.6 * px; ctx.stroke(); ctx.setLineDash([]); }
  // villes
  ecran(); const N = [], eluV = new Set(choisis('ville').map((q) => q.i)); C.vus = [];
  for (const v of C.villes) {
    const { s } = v; if (s.x < x0 - 1 || s.x > x1 + 1 || s.y < y0 - 1 || s.y > y1 + 1) continue; const on = eluV.has(s.index) || o.force?.has(s.index); let h = taille(v, e); if (on && h < 8 && h !== -4) h = v.vierge ? -3 : 9; if (!h) continue;
    const x = sx(s.x), y = sy(s.y);
    if (on && eluV.has(s.index)) { ctx.beginPath(); ctx.arc(x, y - (h > 0 ? h * 0.3 : 0), Math.max(14, h * 1.35), 0, 7); ctx.fillStyle = 'rgba(244,190,40,.35)'; ctx.fill(); ctx.strokeStyle = '#f4be28'; ctx.lineWidth = 3; ctx.stroke(); }
    C.vus.push(s.index);
    if (h === -3) {   // terre vierge : un petit losange, sans maison
      if (!on && !libre(x, y, 8, 8)) { C.vus.pop(); continue; } const r = on ? 6 : 4; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fillStyle = s.mv ? '#ffd66e' : s.gis ? '#bfb19e' : ['#dec896', '#c4c480', '#8cb060', '#549646'][g.fertilite(s)]; ctx.fill(); ctx.strokeStyle = 'rgba(42,26,16,.7)'; ctx.lineWidth = 1; ctx.stroke(); if (on || e > 90) N.push([s.name, x, y + 12, 10, 0]); continue;
    }
    if (h === -1) { if (!libre(x, y, 5, 5) && !on) continue; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fillStyle = s.owner ? col(s.owner) : PAPIER; ctx.fill(); ctx.strokeStyle = ENCRE; ctx.lineWidth = 1; ctx.stroke(); continue; }
    if (h === -4) { dessinerFort(ctx, x, y, e > 45 ? 1.2 : 0.9); if (e > 40) N.push([s.name, x, y + 16, 10, 0]); continue; }
    if (h === -2) { ctx.beginPath(); ctx.moveTo(x - 6, y + 3); ctx.quadraticCurveTo(x, y - 6, x + 6, y + 3); ctx.strokeStyle = PAPIER; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = s.owner ? col(s.owner, 0.8) : '#6b5a44'; ctx.lineWidth = 2.6; ctx.stroke(); if (e > 110) N.push([s.name, x, y + 13, 10, 0]); continue; }
    if (!on && !libre(x, y - h * 0.2, h * 1.3, h * 1.1)) { if (libre(x, y, 4, 4)) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fillStyle = PAPIER; ctx.fill(); ctx.strokeStyle = ENCRE; ctx.lineWidth = 1; ctx.stroke(); } continue; }
    // de tout près, la ville peinte du jeu
    const k = e >= 130 && siteBuildingKey(s), im = k && image(k, o.redraw);
    if (im) { const w = Math.min(150, e * 0.32 * (0.8 + 0.12 * importance(s))), hh = w * im.naturalHeight / im.naturalWidth; ctx.drawImage(im, x - w / 2, y - hh * 0.72, w, hh); pris.push([x, y - hh * 0.22, w * 0.8, hh * 0.8]); N.push([s.name, x, y + hh * 0.28 + 9, 14, v.cap ? 9 : importance(s)]); if (s.owner) { ctx.fillStyle = col(s.owner); ctx.strokeStyle = PAPIER; ctx.lineWidth = 2; ctx.beginPath(); ctx.rect(x + w * 0.3, y - hh * 0.7, 14, 9); ctx.fill(); ctx.stroke(); } }
    else { dessinVille(ctx, x, y, h, s, v.cap); pris.push([x, y - h * 0.3, h * 1.7, h * 1.4]); N.push([s.name, x, y + h * 0.35 + 8, v.cap ? 13.5 : importance(s) >= 3 ? 12.5 : 11.5, v.cap ? 9 : importance(s)]); }
    if (s.owner === g.player && s.rang && s.rang !== 'nu') { const r = Math.max(4.5, h * 0.36), a = im ? x - 34 : x + h * 0.95, b = im ? y - 30 : y - h * 0.75; ctx.beginPath(); ctx.moveTo(a - r, b - r); ctx.lineTo(a + r, b - r); ctx.lineTo(a + r, b + r * 0.3); ctx.lineTo(a, b + r * 1.3); ctx.lineTo(a - r, b + r * 0.3); ctx.closePath(); ctx.fillStyle = s.rang === 'cit' ? '#c8372d' : s.rang === 'bast' ? '#178a86' : '#2f5d8c'; ctx.fill(); ctx.strokeStyle = PAPIER; ctx.lineWidth = 1.5; ctx.stroke(); }
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const [t, x, y, T, w] of N) { ctx.font = `${w >= 3 ? 700 : 600} ${T}px Georgia, serif`; const l = ctx.measureText(t).width + 4; if (!libre(x, y, l, T)) continue; pris.push([x, y, l, T]); ctx.strokeStyle = 'rgba(251,244,222,.95)'; ctx.lineWidth = 3.2; ctx.strokeText(t, x, y); ctx.fillStyle = '#1c120a'; ctx.fillText(t, x, y); }
  ctx.font = 'italic 700 12px Georgia, serif'; for (const E of etangs) { const X = sx(E.c[0]), Y = sy(E.c[1]); if (E.l * e < 34 || X < 0 || Y < 0 || X > W || Y > H) continue; const l = ctx.measureText(E.nom).width; if (!libre(X, Y, l, 14)) continue; pris.push([X, Y, l, 14]); ctx.strokeStyle = 'rgba(251,244,222,.92)'; ctx.lineWidth = 3; ctx.strokeText(E.nom, X, Y); ctx.fillStyle = '#1c4f80'; ctx.fillText(E.nom, X, Y); }
  // noms des fleuves, couchés le long de l'eau
  const F0 = [...eaux].sort((a, b) => b.long - a.long); ctx.font = 'italic 700 12px Georgia, serif';
  for (const E of F0) {
    if (!E.nom || (e < 12 && !E.major)) continue; const l = ctx.measureText(E.nom).width; let best = null;
    for (const B of E.brins) for (let i = 1; i < B.length; i++) { const a = B[i - 1], b = B[i], X = sx((a[0] + b[0]) / 2), Y = sy((a[1] + b[1]) / 2); if (X < 30 || Y < 20 || X > W - 30 || Y > H - 20) continue; const d = Math.hypot(X - W / 2, Y - H * 0.4); if ((!best || d < best[3]) && libre(X, Y - 9, l, 12)) best = [X, Y, Math.atan2(sy(b[1]) - sy(a[1]), sx(b[0]) - sx(a[0])), d]; }
    if (!best) continue; let a = best[2]; if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; pris.push([best[0], best[1], l, 16]);
    ctx.save(); ctx.translate(best[0], best[1]); ctx.rotate(a); ctx.strokeStyle = 'rgba(251,244,222,.92)'; ctx.lineWidth = 3; ctx.strokeText(E.nom, 0, -wF / 2 - 7); ctx.fillStyle = '#1c4f80'; ctx.fillText(E.nom, 0, -wF / 2 - 7); ctx.restore();
  }
}

const surSegment = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0; return [a[0] + t * dx, a[1] + t * dy]; };
const versSegment = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
/** Tout ce que le doigt a pu viser, du plus probable au moins probable. X, Y : point du monde ; e : pixels par unité. */
export function sousLeDoigt(g, C, X, Y, e) {
  const L = [], vus = new Set(C.vus || []);
  for (const { s } of C.villes) { if (!vus.has(s.index)) continue; const d = Math.hypot(s.x - X, s.y - Y - 4 / e) * e; if (d < (e >= 130 ? 46 : 26)) L.push({ t: 'ville', i: s.index, d }); }
  const f = [];
  for (const q of C.routes) { const m = 18 / e; if (X < q.x0 - m || X > q.x1 + m || Y < q.y0 - m || Y > q.y1 + m) continue; let d = 1e9; for (let i = 1; i < q.pts.length; i++) d = Math.min(d, versSegment(X, Y, q.pts[i - 1], q.pts[i])); if (d * e < 18) f.push({ t: 'route', a: q.r.a, b: q.r.b, d: d * e + 8 }); }
  for (const E of eaux) { if (!E.nom) continue; let d = 1e9, q = null; for (const B of E.brins) for (let i = 1; i < B.length; i++) { const v = versSegment(X, Y, B[i - 1], B[i]); if (v < d) { d = v; q = surSegment(X, Y, B[i - 1], B[i]); } } if (d * e < 18) f.push({ t: 'fleuve', nom: E.nom, x: q[0], y: q[1], d: d * e + 9 }); }
  const etang = lacPres(...unproject(X, Y), 18 / e * KM); if (etang) f.push({ t: 'fleuve', lac: 1, nom: etang.l.nom, x: X, y: Y, d: etang.dans ? 7 : etang.d / KM * e + 12 });
  return [...L.sort((a, b) => a.d - b.d).slice(0, 3), ...f.sort((a, b) => a.d - b.d).slice(0, 3)].sort((a, b) => a.d - b.d);
}
/** Les points d'un fleuve, pour cadrer la carte dessus. */
export const boiteFleuve = (nom) => { geographie(); const P = eaux.find((q) => q.nom === nom)?.brins.flat() || []; return P.map(([x, y]) => ({ x, y })); };
