// Le fond détaillé des cartes où l'on place une ville ou un canal : côtes nettes, fleuves, montagnes, canaux.
// Tout est tracé en coordonnées d'image (monde × K) : la carte n'a plus qu'à appliquer son zoom.
import { LAND_RINGS } from './data/land.js';
import { RIVERS, MOUNTS } from './data/relief.js';
import { project } from './geo.js';
import { NAVIGABLES } from './engine/fleuves.js';

let fond = null;
function preparer(K) {
  if (fond?.K === K) return fond;
  const pt = (lat, lon) => { const [x, y] = project(lat, lon); return [x * K, y * K]; };
  const terre = new Path2D();
  for (const r of LAND_RINGS) { r.forEach(([lon, lat], i) => terre[i ? 'lineTo' : 'moveTo'](...pt(lat, lon))); terre.closePath(); }
  const fleuves = RIVERS.map((r) => { const P = r.pts.map(([lat, lon]) => pt(lat, lon)), p = new Path2D(); P.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](...q)); return { nom: r.name, cours: r.name, p, milieu: P[Math.floor(P.length / 2)] }; });
  // les tronçons d'un même cours qui se suivent de près sont raccordés, comme pour les barges
  const bouts = RIVERS.flatMap((r) => [r.pts[0], r.pts[r.pts.length - 1]].map((q) => [r.name, q, r]));
  for (const [n, a, r] of bouts) for (const [m, b, q] of bouts) if (n && n === m && r !== q && a[0] < b[0] && Math.hypot(a[0] - b[0], (a[1] - b[1]) * Math.cos(a[0] * Math.PI / 180)) * 111 < 45) { const p = new Path2D(); p.moveTo(...pt(...a)); p.lineTo(...pt(...b)); fleuves.push({ nom: '', cours: n, p, milieu: pt(...a) }); }
  return (fond = { K, terre, fleuves, monts: MOUNTS.map(([lon, lat]) => pt(lat, lon)) });
}

/** Dessine le fond ; view : { x, y, k } de la carte, W × H : sa taille à l'écran. */
export function dessinerDetail(ctx, g, K, view, W, H, dpr, navig = false) {
  const F = preparer(K), ecran = ([x, y]) => [view.x + x * view.k, view.y + y * view.k], dedans = (x, y) => x > -40 && y > -30 && x < W + 40 && y < H + 30;
  ctx.save(); ctx.setTransform(dpr * view.k, 0, 0, dpr * view.k, dpr * view.x, dpr * view.y); ctx.lineJoin = ctx.lineCap = 'round';
  ctx.fillStyle = '#d9c796'; ctx.fill(F.terre); ctx.lineWidth = 1.2 / view.k; ctx.strokeStyle = '#6b5a36'; ctx.stroke(F.terre);
  // pour une cité fluviale : les cours navigables ressortent, les autres s'effacent
  for (const r of F.fleuves) { const nav = !navig || NAVIGABLES.has(r.cours); ctx.strokeStyle = nav ? (navig ? '#155a9c' : '#2f7fc4') : '#9fbccb'; ctx.lineWidth = (nav ? (navig ? 3.6 : 2.4) : 1.6) / view.k; ctx.stroke(r.p); }
  ctx.restore();
  ctx.save();
  // les montagnes arrêtent les canaux
  ctx.fillStyle = 'rgba(110,88,62,.55)';
  for (const m of F.monts) { const [x, y] = ecran(m); if (!dedans(x, y)) continue; ctx.beginPath(); ctx.moveTo(x - 4, y + 3); ctx.lineTo(x, y - 4); ctx.lineTo(x + 4, y + 3); ctx.fill(); }
  for (const c of g.canaux_ || []) { const a = g.sites[c.a], b = g.sites[c.b]; ctx.beginPath(); ctx.moveTo(...ecran([a.x * K, a.y * K])); ctx.lineTo(...ecran([b.x * K, b.y * K])); ctx.setLineDash(c.reste > 0 ? [5, 5] : []); ctx.lineWidth = 3; ctx.strokeStyle = '#1c5f96'; ctx.stroke(); }
  ctx.setLineDash([]); ctx.font = 'italic 700 11px Georgia, serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,248,225,.85)'; ctx.fillStyle = '#1c4f80';
  const places = [];
  for (const r of F.fleuves) { const [x, y] = ecran(r.milieu); if (!r.nom || !dedans(x, y) || places.some((p) => p[2] === r.nom ? Math.hypot(p[0] - x, p[1] - y) < 260 : Math.hypot(p[0] - x, p[1] - y) < 45)) continue; places.push([x, y, r.nom]); ctx.strokeText(r.nom, x, y); ctx.fillText(r.nom, x, y); }
  ctx.restore();
}
