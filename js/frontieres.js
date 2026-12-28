// Les frontières politiques : chaque case de terre revient au lieu tenu le plus proche, une grande place pesant plus qu'un hameau.
// La frontière passe donc à mi-chemin des lieux occupés, repoussée vers le moins important. Au même endroit, la carte stratégique.
import { getLandMask, TW, TH } from './territory.js';
import { POLITIES } from './data/polities.js';
import { WORLD_W, WORLD_H, project } from './geo.js';
import { BBOX } from './data/land.js';

const POIDS = [1, 1.25, 1.55, 1.9], PORTEE = 4.5;   // portée en degrés : au-delà, la terre n'est à personne
const DEG = () => Math.abs(project(BBOX.latMin, BBOX.lonMin + 1)[0] - project(BBOX.latMin, BBOX.lonMin)[0]);

export const poidsDe = (g, s) => (s.owner && g.polities[s.owner]?.capital === s.index ? 2.3 : POIDS[Math.max(1, Math.min(4, s.tier || 1)) - 1]);

/** Maître de chaque case (0 : personne, -1 : mer). Sans dépendance au navigateur : se teste seul. */
export function partage(g, mask) {
  const W = TW, H = TH, k = W / WORLD_W, ids = [null], num = {}, own = new Int16Array(W * H), cost = new Float32Array(W * H).fill(1e9), deg = DEG();
  for (let i = 0; i < W * H; i++) if (!mask[i]) own[i] = -1;
  for (const s of g.sites) {
    if (!s.owner || s.kind === 'mer') continue;
    const n = num[s.owner] ||= ids.push(s.owner) - 1, w = poidsDe(g, s), x = s.x * k, y = s.y * k, R = PORTEE * deg * k * Math.sqrt(w), inv = 1 / (w * w);
    for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(H - 1, Math.ceil(y + R)); j++) {
      const dy = (j + 0.5 - y) ** 2;
      for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(W - 1, Math.ceil(x + R)); i++) {
        const c = j * W + i, d = (i + 0.5 - x) ** 2 + dy;
        if (own[c] >= 0 && d <= R * R && d * inv < cost[c]) { cost[c] = d * inv; own[c] = n; }
      }
    }
  }
  return { W, H, own, ids };
}

/** Lignes brisées entre deux maîtres, lissées : [{ a, b, pts }] en unités de carte. a < b ; 0 : terre libre. */
export function lignes({ W, H, own }, voit = null) {
  const L = new Map(), cs = WORLD_W / W;
  const add = (c, d, x1, y1, x2, y2) => { const a = own[c], b = own[d]; if (a < 0 || b < 0 || a === b || (voit && !voit(c) && !voit(d))) return; const k = a < b ? a * 1000 + b : b * 1000 + a; (L.get(k) || L.set(k, []).get(k)).push([x1, y1, x2, y2]); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const c = j * W + i; if (own[c] < 0) continue;
    if (i + 1 < W) add(c, c + 1, i + 1, j, i + 1, j + 1);
    if (j + 1 < H) add(c, c + W, i, j + 1, i + 1, j + 1);
  }
  const out = [], V = W + 1;
  for (const [k, list] of L) {
    const adj = new Map(), used = new Uint8Array(list.length), id = (x, y) => y * V + x;
    list.forEach((e, n) => { for (const v of [id(e[0], e[1]), id(e[2], e[3])]) (adj.get(v) || adj.set(v, []).get(v)).push(n); });
    for (let n0 = 0; n0 < list.length; n0++) {
      if (used[n0]) continue; used[n0] = 1;
      const fwd = [[list[n0][2], list[n0][3]]], back = [[list[n0][0], list[n0][1]]];
      for (const side of [fwd, back]) for (;;) {
        const end = side[side.length - 1], nx = (adj.get(id(end[0], end[1])) || []).find((m) => !used[m]); if (nx === undefined) break;
        used[nx] = 1; const e = list[nx]; side.push(e[0] === end[0] && e[1] === end[1] ? [e[2], e[3]] : [e[0], e[1]]);
      }
      let q = back.reverse().concat(fwd);
      // les marches d'escalier deviennent des courbes : moyenne glissante, puis deux coups de rabot
      for (let it = 0; it < 3; it++) q = q.map((p, n) => (n && n < q.length - 1 ? [(q[n - 1][0] + 2 * p[0] + q[n + 1][0]) / 4, (q[n - 1][1] + 2 * p[1] + q[n + 1][1]) / 4] : p));
      if (q.length > 2) q = q.filter((_, n) => n % 2 === 0 || n === q.length - 1);
      out.push({ a: Math.floor(k / 1000), b: k % 1000, pts: q.map(([x, y]) => [x * cs, y * cs]) });
    }
  }
  return out;
}

const clef = (g) => `${g.version}|${g._ov || 0}|${g.sites.reduce((a, s, i) => (s.owner ? (a * 31 + i * 7 + s.owner.charCodeAt(0) * 131 + s.owner.charCodeAt(1)) | 0 : a), 0)}`;
let P = null;
function etat(g) {
  const k = clef(g);
  if (!P || P.g !== g || P.k !== k) P = { g, k, ...partage(g, getLandMask()) };
  return P;
}

/** Traits des frontières, hors des terres inconnues quand le brouillard est mis. */
function traits(ov) {
  const g = ov.game, p = etat(g), fk = ov.fogOn ? `f${g.fogVer || 0}` : 'x';
  if (p.fk === fk) return p;
  let voit = null;
  if (ov.fogOn) { const R = ov.regionGrid(), known = g.knownReg || new Set(); voit = (c) => known.has(R.reg[Math.min(R.H - 1, (c / p.W | 0) >> 1) * R.W + Math.min(R.W - 1, (c % p.W) >> 1)]); }
  p.major = new Path2D(); p.minor = new Path2D(); p.bord = new Map(); p.fk = fk;
  for (const L of lignes(p, voit)) {
    const path = new Path2D(); L.pts.forEach(([x, y], n) => (n ? path.lineTo(x, y) : path.moveTo(x, y)));
    if (L.a === 0) p.minor.addPath(path); else p.major.addPath(path);
    for (const n of [L.a, L.b]) if (n) (p.bord.get(n) || p.bord.set(n, new Path2D()).get(n)).addPath(path);
  }
  return p;
}

/** Image des couleurs : pleine (carte stratégique) ou légère, plus soutenue le long des frontières. */
function teinte(g, pleine) {
  const p = etat(g), k = pleine ? 'full' : 'soft';
  if (p[k]) return p[k];
  const { W, H, own, ids } = p;
  let D = null;
  if (!pleine) {
    D = new Uint8Array(W * H).fill(9);
    for (let c = W; c < W * H - W; c++) if (own[c] > 0 && [c - 1, c + 1, c - W, c + W].some((q) => own[q] >= 0 && own[q] !== own[c])) D[c] = 0;
    for (let r = 0; r < 7; r++) for (let c = W; c < W * H - W; c++) if (D[c] === 9 && own[c] > 0 && (D[c - 1] === r || D[c + 1] === r || D[c - W] === r || D[c + W] === r)) D[c] = Math.min(8, r + 1);
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), A = [190, 165, 140, 118, 100, 88, 80, 74, 70, 66];
  for (let c = 0; c < W * H; c++) { if (own[c] <= 0) continue; const col = POLITIES[ids[own[c]]].rgb; im.data[c * 4] = col[0]; im.data[c * 4 + 1] = col[1]; im.data[c * 4 + 2] = col[2]; im.data[c * 4 + 3] = pleine ? 215 : A[D[c]]; }
  ctx.putImageData(im, 0, 0);
  return (p[k] = cv);
}
export const teinteCarte = (g) => teinte(g, false);

/** Les frontières : un liseré à la couleur de chacun, puis le trait d'encre. */
export function tracerFrontieres(ov, ctx, fort = false) {
  const p = traits(ov), cam = ov.cam, s = cam.scale, dpr = ov.r.dpr || 1, [ox, oy] = cam.toScreen(0, 0), px = 1 / s;
  ctx.save(); ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!fort) for (const [n, path] of p.bord) { const [h, sa, l] = POLITIES[p.ids[n]].hsl; ctx.strokeStyle = `hsla(${h} ${Math.min(85, sa + 10)}% ${Math.max(22, l - 12)}% / 0.35)`; ctx.lineWidth = 4 * px; ctx.stroke(path); }
  ctx.strokeStyle = 'rgba(30,20,12,0.45)'; ctx.lineWidth = 0.9 * px; ctx.stroke(p.minor);
  ctx.strokeStyle = 'rgba(255,246,220,0.75)'; ctx.lineWidth = (fort ? 3.6 : 3) * px; ctx.stroke(p.major);
  ctx.strokeStyle = 'rgba(26,16,10,0.92)'; ctx.lineWidth = (fort ? 1.8 : 1.5) * px; ctx.stroke(p.major);
  ctx.restore();
}

/** Carte stratégique : la mer, les couleurs des nations, les routes et les villes. Rien d'autre. */
export function carteStrategique(ov, ctx) {
  const g = ov.game, r = ov.r, cam = ov.cam, s = cam.scale, dpr = r.dpr || 1, [ox, oy] = cam.toScreen(0, 0), px = 1 / s;
  const world = () => ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy), screen = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vu = (i) => !ov.fogOn || g.isKnown(i);
  ctx.save(); screen(); ctx.fillStyle = '#2a2118'; ctx.fillRect(0, 0, cam.w, cam.h);
  world(); ctx.fillStyle = '#9db4bd'; ctx.fillRect(0, 0, WORLD_W, WORLD_H); ctx.fillStyle = '#e8ddc0'; ctx.fill(r.landPath, 'evenodd');
  ctx.save(); ctx.clip(r.landPath, 'evenodd'); ctx.imageSmoothingEnabled = true; ctx.drawImage(teinte(g, true), 0, 0, WORLD_W, WORLD_H);
  if (ov.fogOn) { ctx.globalAlpha = 0.9; ctx.drawImage(ov.unknownMaskTint(), 0, 0, WORLD_W, WORLD_H); ctx.globalAlpha = 1; }
  ctx.restore();
  ctx.strokeStyle = 'rgba(40,52,60,0.6)'; ctx.lineWidth = px; ctx.stroke(r.landPath);
  tracerFrontieres(ov, ctx, true);
  // routes terrestres
  world(); ctx.beginPath();
  for (let i = 0; i < g.sites.length; i++) for (const e of g.adj[i] || []) if (e.kind === 'land' && e.to > i && (vu(i) || vu(e.to))) { ctx.moveTo(g.sites[i].x, g.sites[i].y); ctx.lineTo(g.sites[e.to].x, g.sites[e.to].y); }
  ctx.strokeStyle = 'rgba(60,38,20,0.55)'; ctx.lineWidth = Math.min(2.2, 0.5 + s / 30) * px; ctx.stroke();
  screen();
  // villes : un point selon l'importance, une étoile pour les capitales
  const B = [], boxes = [], libre = (b) => !boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const ordre = g.sites.map((_, i) => i).sort((a, b) => (g.sites[a].rang ? 1 : 0) - (g.sites[b].rang ? 1 : 0));   // vos places par-dessus les autres points
  for (const i of ordre) {
    const t = g.sites[i]; if (t.kind === 'mer' || t.kind === 'pont' || !vu(i)) continue;
    const [x, y] = cam.toScreen(t.x, t.y); if (x < -20 || y < -20 || x > cam.w + 20 || y > cam.h + 20) continue;
    const cap = t.owner && g.polities[t.owner]?.capital === i, tier = t.tier || 1;
    const rang = t.owner === g.player ? t.rang : null, mine = t.owner === g.player && s >= 5;
    if (!cap && !rang && !mine && g.selected !== i && (s < 2.5 || (s < 5 && tier < 4) || (s < 9 && tier < 3) || (s < 14 && tier < 2))) continue;
    const R = cap ? Math.min(7, 3 + s / 2) : Math.min(5, Math.min(1.6 + tier * 0.8, 1 + s / 5));
    ctx.beginPath();
    if (cap) for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? R * 0.45 : R; ctx.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } else ctx.arc(x, y, R, 0, 7);
    if (rang === 'cit' || rang === 'fort') { const q = rang === 'cit' ? Math.max(10, R + 5) : Math.max(7, R + 3); ctx.beginPath(); if (rang === 'cit') { ctx.moveTo(x, y - q - 2); ctx.lineTo(x + q, y - q / 2); ctx.lineTo(x + q, y + q / 3); ctx.lineTo(x, y + q + 1); ctx.lineTo(x - q, y + q / 3); ctx.lineTo(x - q, y - q / 2); } else ctx.rect(x - q, y - q, 2 * q, 2 * q); }
    ctx.closePath(); ctx.fillStyle = rang === 'cit' ? '#c8372d' : rang === 'fort' ? '#2f5d8c' : rang === 'nu' ? 'rgba(251,244,222,0.25)' : cap ? '#ffd34d' : '#fbf4de'; ctx.fill(); ctx.strokeStyle = '#1c120a'; ctx.lineWidth = 1.4; ctx.stroke();
    if (g.selected === i) { ctx.beginPath(); ctx.arc(x, y, R + 6, 0, 7); ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.stroke(); }
    if (cap || (tier >= 3 && s >= 7) || (tier >= 2 && s >= 16) || s >= 30 || g.selected === i) B.push({ x, y: y + R + 10, t: t.name, w: cap ? 9 : tier, R });
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const b of B.sort((a, c) => c.w - a.w)) {
    ctx.font = `${b.w >= 3 ? 600 : 500} ${b.w >= 9 ? 13 : 11.5}px Georgia, serif`; const w = ctx.measureText(b.t).width / 2 + 2, box = [b.x - w, b.y - 7, b.x + w, b.y + 7];
    if (!libre(box)) continue; boxes.push(box); ctx.strokeStyle = 'rgba(250,242,218,0.9)'; ctx.lineWidth = 3; ctx.strokeText(b.t, b.x, b.y); ctx.fillStyle = '#1c120a'; ctx.fillText(b.t, b.x, b.y);
  }
  // noms des nations, au milieu de leurs terres
  if (s < 14) {
    const p = etat(g); if (!p.noms) { const S = p.ids.map(() => [0, 0, 0]); for (let c = 0; c < p.W * p.H; c += 3) if (p.own[c] > 0) { const e = S[p.own[c]]; e[0] += c % p.W; e[1] += c / p.W | 0; e[2]++; } p.noms = S.map((e, n) => (n && e[2] > 60 ? { n, x: (e[0] / e[2]) * WORLD_W / p.W, y: (e[1] / e[2]) * WORLD_W / p.W, a: e[2] } : null)).filter(Boolean).sort((a, b) => b.a - a.a); }
    for (const N of p.noms) {
      const [x, y] = cam.toScreen(N.x, N.y), size = Math.max(11, Math.min(20, Math.sqrt(N.a) * s / 45)); if (ov.fogOn && !g.sites.some((t, i) => t.owner === p.ids[N.n] && g.isKnown(i))) continue;
      const txt = POLITIES[p.ids[N.n]].short.toUpperCase(); ctx.font = `700 ${size}px Georgia, serif`; const w = ctx.measureText(txt).width / 2, box = [x - w, y - size / 2, x + w, y + size / 2];
      if (!libre(box)) continue; boxes.push(box); ctx.strokeStyle = 'rgba(250,242,218,0.75)'; ctx.lineWidth = 3.5; ctx.strokeText(txt, x, y); ctx.fillStyle = 'rgba(30,18,10,0.85)'; ctx.fillText(txt, x, y);
    }
  }
  ctx.restore();
}
