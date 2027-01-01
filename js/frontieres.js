// Les frontières politiques : chaque case de terre revient au lieu tenu le plus proche, une grande place pesant plus qu'un hameau.
// La frontière passe donc à mi-chemin des lieux occupés, repoussée vers le moins important. Au même endroit, la carte stratégique.
import { getLandMask, TW, TH } from './territory.js';
import { POLITIES } from './data/polities.js';
import { WORLD_W, WORLD_H, project } from './geo.js';
import { BBOX } from './data/land.js';
import { RIVERS, MOUNTS } from './data/relief.js';
import { embouchures, dessinerCote } from './embouchures.js';
import { dessinerCanaux, bouchesCanaux } from './canaux_trait.js';
import { dessinerBassins } from './bassins.js';
import { cours } from './tracer.js';
import { edgeClosed } from './climat.js';
import { traceRoute, milieuRoute } from './traces.js';
import { drawFlag } from './flags.js';

const POIDS = [1, 1.25, 1.55, 1.9], PORTEE = 4.5;   // portée en degrés : au-delà, la terre n'est à personne
const DEG = () => Math.abs(project(BBOX.latMin, BBOX.lonMin + 1)[0] - project(BBOX.latMin, BBOX.lonMin)[0]);

/** L'importance d'un lieu, de 1 (hameau, ferme) à 4 (grande ville) : dans les données, le rang 1 est le plus haut. */
export const importance = (s) => (s.kind === 'pont' ? 1 : 5 - Math.max(1, Math.min(4, s.tier || 4)));
export const poidsDe = (g, s) => (s.owner && g.polities[s.owner]?.capital === s.index ? 2.3 : POIDS[importance(s) - 1]);

/** Ce que le terrain coûte à traverser, case par case : les fleuves surtout, puis les montagnes. */
const MER = '#9db4bd';   // la mer de la carte stratégique
let T0 = null;
export function terrain(W = TW, H = TH) {
  if (T0 && T0.length === W * H) return T0;
  const k = W / WORLD_W, T = new Float32Array(W * H).fill(1), set = (i, j, v) => { if (i >= 0 && j >= 0 && i < W && j < H && T[j * W + i] < v) T[j * W + i] = v; };
  for (const [lon, lat, h] of MOUNTS) { if (h < 0.55) continue; const [x, y] = project(lat, lon), v = h > 0.8 ? 3 : 1.8, i = Math.floor(x * k), j = Math.floor(y * k); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) set(i + a, j + b, v); }
  for (const r of RIVERS) {
    const v = r.major ? 14 : 9, pts = r.pts.map(([lat, lon]) => project(lat, lon));
    for (let n = 1; n < pts.length; n++) {
      const [x1, y1] = pts[n - 1], [x2, y2] = pts[n], steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) * k * 2) || 1;
      for (let t = 0; t <= steps; t++) { const i = Math.floor((x1 + (x2 - x1) * t / steps) * k), j = Math.floor((y1 + (y2 - y1) * t / steps) * k); set(i, j, v); set(i + 1, j, v); set(i, j + 1, v); }
    }
  }
  return (T0 = T);
}

/** Maître de chaque case (0 : personne, -1 : mer). Chaque lieu tenu s'étend à partir de lui, à moindre coût en plaine,
 *  difficilement à travers un fleuve ou une crête : la frontière vient s'y poser d'elle-même. Se teste sans navigateur. */
export function partage(g, mask) {
  const W = TW, H = TH, k = W / WORLD_W, ids = [null], num = {}, own = new Int16Array(W * H), cost = new Float32Array(W * H).fill(1e9), len = new Float32Array(W * H), deg = DEG(), T = terrain(W, H);
  for (let i = 0; i < W * H; i++) if (!mask[i]) own[i] = -1;
  // tas binaire : (coût, case)
  const hc = [], hv = [];
  const push = (c, v) => { let i = hc.length; while (i) { const u = (i - 1) >> 1; if (hc[u] <= c) break; hc[i] = hc[u]; hv[i] = hv[u]; i = u; } hc[i] = c; hv[i] = v; };
  const pop = () => { const top = hv[0], c = hc.pop(), v = hv.pop(), n = hc.length; if (n) { let i = 0; for (;;) { let a = 2 * i + 1; if (a >= n) break; if (a + 1 < n && hc[a + 1] < hc[a]) a++; if (hc[a] >= c) break; hc[i] = hc[a]; hv[i] = hv[a]; i = a; } hc[i] = c; hv[i] = v; } return top; };
  const lab = new Int16Array(W * H), poids = [0], portee = [0], occ = [null];   // occ[n] : à qui l'on a pris cette part, occupée jusqu'à la paix
  for (const s of g.sites) {
    if (!s.owner || s.kind === 'mer') continue;
    const de = (s.occ && g.occupe?.(s)?.de) || null, cn = de ? `${s.owner}|${de}` : s.owner, n = num[cn] ||= (occ[ids.length] = de, ids.push(s.owner) - 1), w = poidsDe(g, s), c = Math.min(H - 1, Math.max(0, Math.floor(s.y * k))) * W + Math.min(W - 1, Math.max(0, Math.floor(s.x * k)));
    const start = 3 - w;   // au même endroit, la grande place l'emporte
    if (start < cost[c]) { cost[c] = start; lab[c] = n; len[c] = 0; poids[c] = w; portee[c] = PORTEE * deg * k * Math.sqrt(w); push(start, c); }
  }
  const src = new Int32Array(W * H).fill(-1); for (let c = 0; c < W * H; c++) if (lab[c]) src[c] = c;
  const done = new Uint8Array(W * H), D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  while (hc.length) {
    const c = pop(); if (done[c]) continue; done[c] = 1;
    const x = c % W, y = (c / W) | 0, o = src[c], w = poids[o], R = portee[o];
    for (const [dx, dy, d] of D) {
      const i = x + dx, j = y + dy; if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const q = j * W + i; if (done[q] || !mask[q]) continue;
      const l = len[c] + d; if (l > R) continue;
      const v = cost[c] + (d * T[q]) / w;
      if (v < cost[q]) { cost[q] = v; len[q] = l; lab[q] = lab[c]; src[q] = o; push(v, q); }
    }
  }
  for (let c = 0; c < W * H; c++) if (mask[c]) own[c] = lab[c];
  // on déborde un peu sur la mer : la couleur va jusqu'au trait de côte, sans liseré vide
  let front = []; for (let c = 0; c < W * H; c++) if (own[c] > 0) front.push(c);
  for (let r = 0; r < 4; r++) {
    const next = [];
    for (const c of front) for (const q of [c - 1, c + 1, c - W, c + W]) if (q >= 0 && q < W * H && own[q] === -1) { own[q] = own[c]; next.push(q); }
    front = next;
  }
  return { W, H, own, ids, occ };
}

/** Les limites entre maîtres, en arcs lissés d'un nœud à l'autre : [{ a, b, pts }] en unités de carte. a < b ; 0 : terre libre ou mer.
 *  Les mêmes arcs servent à peindre et à tracer : couleur et trait coïncident. */
export function lignes({ W, H, own }, voit = null) {
  const cs = WORLD_W / W, V = W + 1, lab = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : Math.max(0, own[j * W + i]));
  const E = [], adj = new Map(), join = (v, n) => (adj.get(v) || adj.set(v, []).get(v)).push(n);
  const add = (a, b, v1, v2) => { if (a === b) return; const n = E.push([v1, v2, Math.min(a, b), Math.max(a, b)]) - 1; join(v1, n); join(v2, n); };
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
    if (j < H) add(lab(i - 1, j), lab(i, j), j * V + i, (j + 1) * V + i);
    if (i < W) add(lab(i, j - 1), lab(i, j), j * V + i, j * V + i + 1);
  }
  const used = new Uint8Array(E.length), out = [];
  const suivre = (start, n) => {
    const q = [start]; let v = start;
    for (;;) {
      used[n] = 1; v = E[n][0] === v ? E[n][1] : E[n][0]; q.push(v);
      const L = adj.get(v); if (L.length !== 2 || v === start) break;
      const next = L[0] === n ? L[1] : L[0]; if (used[next] || E[next][2] !== E[n][2] || E[next][3] !== E[n][3]) break; n = next;
    }
    const e = E[n], loop = q[0] === q[q.length - 1] && adj.get(q[0]).length === 2;
    let pts = q.map((x) => [x % V, (x / V) | 0]);
    for (let it = 0; it < 4; it++) pts = pts.map((p, m) => {
      if (!loop && (m === 0 || m === pts.length - 1)) return p;
      const a = pts[m ? m - 1 : pts.length - 2], b = pts[m < pts.length - 1 ? m + 1 : 1];
      return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4];
    });
    if (pts.length > 4) pts = pts.filter((_, m) => m % 2 === 0 || m === pts.length - 1);
    out.push({ a: e[2], b: e[3], pts: pts.map(([x, y]) => [x * cs, y * cs]), v0: q[0], v1: q[q.length - 1] });
  };
  // d'abord depuis les nœuds (trois maîtres ou plus), puis les boucles seules
  for (const [v, L] of adj) if (L.length !== 2) for (const n of L) if (!used[n]) suivre(v, n);
  for (let n = 0; n < E.length; n++) if (!used[n]) suivre(E[n][0], n);
  if (!voit) return out;
  return out.filter((L) => L.pts.some(([x, y]) => { const i = Math.min(W - 1, Math.max(0, Math.floor(x / cs))), j = Math.min(H - 1, Math.max(0, Math.floor(y / cs))); return voit(j * W + i); }));
}

/** La surface de chaque maître, recousue à partir de ses arcs : n → liste de contours fermés. */
export function aires(arcs) {
  const par = new Map();
  for (const L of arcs) for (const n of [L.a, L.b]) if (n) (par.get(n) || par.set(n, []).get(n)).push(L);
  const out = new Map();
  for (const [n, list] of par) {
    const at = new Map(); list.forEach((L, i) => { for (const v of [L.v0, L.v1]) (at.get(v) || at.set(v, []).get(v)).push(i); });
    const used = new Uint8Array(list.length), rings = [];
    for (let i = 0; i < list.length; i++) {
      if (used[i]) continue; used[i] = 1; const ring = [...list[i].pts]; let v = list[i].v1; const v0 = list[i].v0;
      while (v !== v0) {
        const m = at.get(v).find((x) => !used[x]); if (m === undefined) break; used[m] = 1; const L = list[m], fwd = L.v0 === v;
        ring.push(...(fwd ? L.pts : [...L.pts].reverse()).slice(1)); v = fwd ? L.v1 : L.v0;
      }
      rings.push(ring);
    }
    out.set(n, rings);
  }
  return out;
}

// seul un lieu qui change de main (ou qui naît) fait refaire les frontières, pas chaque tour
const clef = (g) => {
  let a = 7; const mix = (n) => { a = (Math.imul(a, 31) + n) | 0; };
  g.sites.forEach((s, i) => { if (!s.owner) return; mix(i); mix(poidsDe(g, s) * 100 | 0); for (let c = 0; c < s.owner.length; c++) mix(s.owner.charCodeAt(c)); const o = s.occ && g.occupe(s); if (o) { mix(911); mix(o.de.charCodeAt(0) * 31 + o.de.charCodeAt(1)); } });
  return `${g.sites.length}|${a}`;
};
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
  p.arcs ||= lignes(p);
  if (!p.fill) { p.fill = new Map(); for (const [n, rings] of aires(p.arcs)) { const f = new Path2D(); for (const R of rings) { R.forEach(([x, y], m) => (m ? f.lineTo(x, y) : f.moveTo(x, y))); f.closePath(); } p.fill.set(n, f); } }
  for (const L of (voit ? lignes(p, voit) : p.arcs)) {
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
  const { W, H, own, ids, occ } = p;
  let D = null;
  if (!pleine) {
    D = new Uint8Array(W * H).fill(9);
    for (let c = W; c < W * H - W; c++) if (own[c] > 0 && [c - 1, c + 1, c - W, c + W].some((q) => own[q] >= 0 && own[q] !== own[c])) D[c] = 0;
    for (let r = 0; r < 7; r++) for (let c = W; c < W * H - W; c++) if (D[c] === 9 && own[c] > 0 && (D[c - 1] === r || D[c + 1] === r || D[c - W] === r || D[c + W] === r)) D[c] = Math.min(8, r + 1);
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), A = [190, 165, 140, 118, 100, 88, 80, 74, 70, 66];
  for (let c = 0; c < W * H; c++) { if (own[c] <= 0) continue; const de = occ[own[c]], col = POLITIES[de && ((c % W) + ((c / W) | 0)) % 6 < 2 ? de : ids[own[c]]].rgb; im.data[c * 4] = col[0]; im.data[c * 4 + 1] = col[1]; im.data[c * 4 + 2] = col[2]; im.data[c * 4 + 3] = pleine ? 215 : A[D[c]]; }
  ctx.putImageData(im, 0, 0);
  return (p[k] = cv);
}
export const teinteCarte = (g) => teinte(g, false);

/** Les frontières : un liseré à la couleur de chacun, puis le trait d'encre. */
export function tracerFrontieres(ov, ctx, fort = false) {
  const p = traits(ov), cam = ov.cam, s = cam.scale, dpr = ov.r.dpr || 1, [ox, oy] = cam.toScreen(0, 0), px = 1 / s;
  ctx.save(); ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (ov.r.landPath) ctx.clip(ov.r.landPath, 'evenodd');
  if (!fort) for (const [n, path] of p.bord) { const [h, sa, l] = POLITIES[p.ids[n]].hsl; ctx.strokeStyle = `hsla(${h} ${Math.min(85, sa + 10)}% ${Math.max(22, l - 12)}% / 0.35)`; ctx.lineWidth = 4 * px; ctx.stroke(path); }
  ctx.strokeStyle = 'rgba(30,20,12,0.45)'; ctx.lineWidth = 0.9 * px; ctx.stroke(p.minor);
  ctx.strokeStyle = 'rgba(255,246,220,0.75)'; ctx.lineWidth = (fort ? 3.6 : 3) * px; ctx.stroke(p.major);
  ctx.strokeStyle = 'rgba(26,16,10,0.92)'; ctx.lineWidth = (fort ? 1.8 : 1.5) * px; ctx.stroke(p.major);
  ctx.restore();
}

/** Où l'on en est avec un royaume, du point de vue du joueur. */
export const STATUTS = {
  moi: { name: 'Vous', rgb: [226, 178, 52] },
  guerre: { name: 'En guerre', rgb: [190, 48, 40] },
  allie: { name: 'Alliés', rgb: [46, 104, 178] },
  vassal: { name: 'Vassaux, suzerain', rgb: [132, 92, 168] },
  treve: { name: 'Trêve', rgb: [224, 128, 48] },
  accord: { name: 'Accords', rgb: [78, 146, 104] },
  autre: { name: 'Neutres', rgb: [200, 190, 168] },
};
export function statut(g, q) {
  const me = g.player; if (q === me) return 'moi';
  const p = g.pairs.get(me < q ? `${me}|${q}` : `${q}|${me}`) || [...g.pairs.values()].find((x) => (x.a === me && x.b === q) || (x.a === q && x.b === me));
  if (!p) return 'autre';
  return p.war ? 'guerre' : p.vassal || p.lord ? 'vassal' : p.alliance ? 'allie' : p.truce > 0 ? 'treve' : p.coop || p.passage || p.marriage ? 'accord' : 'autre';
}
let FL = null;
function fleuves() {
  if (FL) return FL; FL = { grands: new Path2D(), petits: new Path2D() };
  for (const r of cours()) { const path = r.major ? FL.grands : FL.petits; r.pts.forEach(([x, y], n) => { if (n) path.lineTo(x, y); else path.moveTo(x, y); }); }
  return FL;
}

/** Un pont : tablier et deux arches. Clair sur l'écu d'une place, sombre sur fond clair sinon. */
/** Une petite tour crénelée : un fort fondé hors des villes. */
export function dessinerFort(ctx, x, y, k = 1) {
  const w = 6 * k, h = 7 * k; ctx.beginPath(); ctx.moveTo(x - w, y + h); for (const [a, b] of [[-1, -1], [-0.5, -1], [-0.5, -0.55], [-0.2, -0.55], [-0.2, -1], [0.2, -1], [0.2, -0.55], [0.5, -0.55], [0.5, -1], [1, -1], [1, 1]]) ctx.lineTo(x + a * w, y + b * h); ctx.closePath();
  ctx.fillStyle = '#8f3a24'; ctx.fill(); ctx.strokeStyle = '#fff4d8'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = '#1c120a'; ctx.lineWidth = 1.2; ctx.stroke();
}
function dessinerPont(ctx, x, y, clair) {
  const arches = () => { ctx.beginPath(); ctx.moveTo(x - 7, y - 2.5); ctx.lineTo(x + 7, y - 2.5); ctx.moveTo(x - 6, y - 2.5); ctx.lineTo(x - 6, y + 3.5); ctx.arc(x - 3, y + 3.5, 3, Math.PI, 0); ctx.arc(x + 3, y + 3.5, 3, Math.PI, 0); ctx.lineTo(x + 6, y - 2.5); };
  ctx.lineCap = 'round';
  if (!clair) { arches(); ctx.strokeStyle = '#fbf4de'; ctx.lineWidth = 4.5; ctx.stroke(); }
  arches(); ctx.strokeStyle = clair ? '#fff' : '#1c120a'; ctx.lineWidth = 1.8; ctx.stroke();
}

/** Chaque puissance visible à l'écran reçoit son nom, au milieu de la part de ses terres qu'on voit. */
function nomsPuissances(ov, ctx, libre, boxes) {
  const g = ov.game, cam = ov.cam, s = cam.scale, p = etat(g), k = WORLD_W / p.W, [ox, oy] = cam.toScreen(0, 0);
  const haut = 100, bas = cam.h - 90;   // sous le bandeau, au-dessus des boutons
  const x0 = Math.max(0, Math.floor(-ox / s / k)), x1 = Math.min(p.W - 1, Math.ceil((cam.w - ox) / s / k));
  const y0 = Math.max(0, Math.floor((haut - oy) / s / k)), y1 = Math.min(p.H - 1, Math.ceil((bas - oy) / s / k));
  const pas = Math.max(1, Math.round(Math.sqrt(Math.max(1, (x1 - x0) * (y1 - y0)) / 6000))), S = new Map();
  for (let y = y0; y <= y1; y += pas) for (let x = x0; x <= x1; x += pas) {
    const n = p.own[y * p.W + x]; if (n > 0) { const e = S.get(n) || S.set(n, { x: 0, y: 0, c: [] }).get(n); e.x += x; e.y += y; e.c.push([x, y]); }
  }
  const connu = ov.fogOn ? new Set(g.sites.filter((t, i) => t.owner && g.isKnown(i)).map((t) => t.owner)) : null, out = [];
  for (const [n, e] of [...S].sort((a, b) => b[1].c.length - a[1].c.length)) {
    const aire = e.c.length * (pas * k * s) ** 2; if (p.occ[n] || aire < 250 || (connu && !connu.has(p.ids[n]))) continue;
    let cx = e.x / e.c.length, cy = e.y / e.c.length;
    // un territoire en croissant : on revient sur ses terres
    if (p.own[Math.round(cy) * p.W + Math.round(cx)] !== n) [cx, cy] = e.c.reduce((m, c) => (Math.hypot(c[0] - cx, c[1] - cy) < Math.hypot(m[0] - cx, m[1] - cy) ? c : m));
    const txt = POLITIES[p.ids[n]].short.toUpperCase();
    let size = Math.max(10.5, Math.min(19, Math.sqrt(aire) / 9)); ctx.font = `700 ${size}px Georgia, serif`;
    let w = ctx.measureText(txt).width; if (w > cam.w * 0.6 && size > 11) { size = Math.max(11, size * cam.w * 0.6 / w); ctx.font = `700 ${size}px Georgia, serif`; w = ctx.measureText(txt).width; }
    const x = Math.max(w / 2 + 4, Math.min(cam.w - w / 2 - 4, ox + cx * k * s)), y = oy + cy * k * s;
    for (const d of [0, 1.2, -1.2, 2.4, -2.4, 3.6, -3.6]) {
      const yy = y + d * size, box = [x - w / 2, yy - size / 2, x + w / 2, yy + size / 2];
      if (yy < haut || yy > bas || !libre(box)) continue;
      boxes.push(box); out.push({ txt, x, y: yy, size }); break;
    }
  }
  return out;
}

// petits drapeaux des lieux, dessinés une fois par royaume
const PAVILLONS = new Map();
function pavillon(ctx, pid, x, y, w) {
  let c = PAVILLONS.get(pid);
  if (!c) { c = document.createElement('canvas'); c.width = 48; c.height = 32; drawFlag(c.getContext('2d'), pid, 0, 0, 48, 32, `rgb(${POLITIES[pid].rgb.join(',')})`); PAVILLONS.set(pid, c); }
  const h = w * 2 / 3; ctx.drawImage(c, x, y, w, h); ctx.strokeStyle = '#1c120a'; ctx.lineWidth = 0.9; ctx.strokeRect(x, y, w, h);
}
/** Le drapeau rogné en rond, pour la vue éloignée. */
function pastille(ctx, pid, x, y, R) {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.clip(); pavillon(ctx, pid, x - R * 1.5, y - R, R * 3); ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.strokeStyle = '#1c120a'; ctx.lineWidth = 1.2; ctx.stroke();
}
/** Un lieu sans maître : un simple point clair, cerclé de brun. */
function sansMaitre(ctx, x, y, R) {
  ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = '#f3e7c6'; ctx.fill(); ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 1.5; ctx.stroke();
  if (R >= 4) { ctx.beginPath(); ctx.arc(x, y, R * 0.36, 0, 7); ctx.fillStyle = '#4a3320'; ctx.fill(); }
}
/** Les terres occupées : des hachures à la couleur de celui à qui on les a prises. */
function hachures(ov, ctx, e, s) {
  for (const [n, path] of e.fill) { const de = e.occ[n]; if (!de) continue; const c = ov.diplo ? STATUTS[statut(ov.game, de)].rgb : POLITIES[de].rgb, [x0, y0] = ov.cam.toWorld ? ov.cam.toWorld(0, 0) : [0, 0], L = ov.cam.w / s, H = ov.cam.h / s, pas = 11 / s;
    ctx.save(); ctx.clip(path, 'evenodd'); ctx.beginPath(); for (let k = Math.floor((x0 - H) / pas) * pas; k < x0 + L + H; k += pas) { ctx.moveTo(k - y0 % pas, y0 + H); ctx.lineTo(k - y0 % pas + H, y0); } ctx.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.lineWidth = 4 / s; ctx.stroke(); ctx.restore(); }
}
/** Carte stratégique : la mer, les couleurs des nations, les routes et les villes. Rien d'autre. */
export function carteStrategique(ov, ctx) {
  const g = ov.game, r = ov.r, cam = ov.cam, s = cam.scale, dpr = r.dpr || 1, [ox, oy] = cam.toScreen(0, 0), px = 1 / s;
  const world = () => ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy), screen = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vu = (i) => !ov.fogOn || g.isKnown(i), tout = g.regle < 2, vides = tout ? null : g.cheminsVides(), tu = (t) => !tout && (g.cachee(t) || (t.car && !t.rang && !(t.lv.def > 0 || t.wall > 0 || t.relais > 0)));   // terres vierges et simples carrefours : tus ici aussi
  ctx.save(); screen(); ctx.fillStyle = '#2a2118'; ctx.fillRect(0, 0, cam.w, cam.h);
  world(); ctx.fillStyle = '#9db4bd'; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  r.merIllustree?.(world, s);
  world(); ctx.fillStyle = '#e8ddc0'; ctx.fill(r.landPath, 'evenodd');
  ctx.save(); ctx.clip(r.landPath, 'evenodd');
  const e = traits(ov);
  ctx.globalAlpha = 0.85;
  for (const [n, path] of e.fill) { const id = e.ids[n], c = ov.diplo ? STATUTS[statut(g, id)].rgb : POLITIES[id].rgb; ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.fill(path, 'evenodd'); }
  hachures(ov, ctx, e, s);
  ctx.globalAlpha = 1;
  ctx.restore();
  tracerFrontieres(ov, ctx, true);
  world();
  if (ov.fogOn) { ctx.save(); ctx.clip(r.landPath, 'evenodd'); ctx.globalAlpha = 0.9; ctx.drawImage(ov.unknownMaskTint(), 0, 0, WORLD_W, WORLD_H); ctx.restore(); }
  // les fleuves, par-dessus les frontières qui les suivent (sinon elles les cachent), liseré clair pour les détacher
  world(); ctx.save(); ctx.clip(r.landPath, 'evenodd'); const rv = fleuves(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const grand = Math.max(2.4, Math.min(4.5, s / 6)), petit = Math.max(1.3, Math.min(3, s / 10));
  const eauC = { w: (grand + petit) / 2 * px, bord: 1.6 * px, rive: 'rgba(232,244,250,0.85)', eau: '#2476b8', px, lit: (n) => (cours().some((r) => r.nom === n && r.major) ? grand : petit) * px }; dessinerBassins(ctx, 'rive', '#58646c', px); dessinerCanaux(ctx, g, 'rive', eauC);
  for (const [c, plus] of [['rgba(232,244,250,0.85)', 1.6], ['#2476b8', 0]]) { ctx.strokeStyle = c; ctx.lineWidth = (grand + plus) * px; ctx.stroke(rv.grands); ctx.lineWidth = (petit + plus) * px; ctx.stroke(rv.petits); }
  dessinerCanaux(ctx, g, 'eau', eauC);
  if (g.canaux_?.length) { ctx.strokeStyle = '#2476b8'; ctx.lineWidth = grand * px; ctx.stroke(rv.grands); ctx.lineWidth = petit * px; ctx.stroke(rv.petits); }
  dessinerBassins(ctx, 'eau', MER);
  ctx.restore();
  dessinerCote(ctx, r.landPath, [...embouchures().map((m) => ({ m, w: (m.major ? grand : petit) * px, eau: '#2476b8' })), ...bouchesCanaux(g, eauC.w, eauC.eau)], { cote: '#58646c', trait: px, mer: MER, s, vue: [cam.cx - cam.w / 2 / s, cam.cy - cam.h / 2 / s, cam.cx + cam.w / 2 / s, cam.cy + cam.h / 2 / s] }); dessinerCanaux(ctx, g, 'chantier', eauC);
  // routes terrestres
  world(); ctx.beginPath();
  const terre = g.roads.filter((t) => t.kind === 'land' && (vu(t.a) || vu(t.b)) && !vides?.has(t));
  for (const t of terre) traceRoute(ctx, t, g.sites[t.a], g.sites[t.b]);
  ctx.strokeStyle = 'rgba(60,38,20,0.55)'; ctx.lineWidth = Math.min(2.2, 0.5 + s / 30) * px; ctx.stroke();
  // cols fermés par la neige ce mois-ci : la route en tirets blancs et rouges, un flocon au milieu
  const fermes = terre.filter((t) => edgeClosed(g.sites[t.a], g.sites[t.b], g.month));
  ctx.beginPath(); for (const t of fermes) traceRoute(ctx, t, g.sites[t.a], g.sites[t.b]);
  ctx.lineCap = 'butt'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4 * px; ctx.stroke(); ctx.setLineDash([4 * px, 3 * px]); ctx.strokeStyle = '#c8372d'; ctx.lineWidth = 2.4 * px; ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'round';
  screen();
  // noms des puissances : placés d'abord, pour qu'aucune ville ne les chasse
  const boxes = [], libre = (b) => !boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const noms = ov.r.sansPays ? [] : nomsPuissances(ov, ctx, libre, boxes);
  // villes : un point selon l'importance, une étoile pour les capitales
  const B = [], E = [], LIBRES = [];
  const fw = Math.max(9, Math.min(17, 7 + s / 4));   // largeur des drapeaux
  const loin = s < 18;   // de loin, les drapeaux tiennent dans les ronds des villes
  // soldats présents dans vos villes : la garnison et les armées qui y campent
  const campes = new Map(); for (const f of g.forces.values()) if (f.owner === g.player && f.at != null && !f.edge) campes.set(f.at, (campes.get(f.at) || 0) + g.forceUnits(f).reduce((a, u) => a + (u.cls === 'ship' ? 0 : u.men), 0));
  const ordre = g.sites.map((_, i) => i).sort((a, b) => (g.sites[a].rang ? 1 : 0) - (g.sites[b].rang ? 1 : 0));   // vos places par-dessus les autres points
  for (const i of ordre) {
    const t = g.sites[i]; if (t.kind === 'mer' || !vu(i) || tu(t)) continue;
    const pont = t.kind === 'pont', libre = pont && g.claimable(t);
    const [x, y] = cam.toScreen(t.x, t.y); if (x < -20 || y < -20 || x > cam.w + 20 || y > cam.h + 20) continue;
    const cap = t.owner && g.polities[t.owner]?.capital === i, tier = importance(t);
    const simple = t.owner && !pont && !cap && !(t.owner === g.player && (t.rang || t.depot));   // le drapeau suffit, sans point
    const camp = t.owner === g.player && t.depot, rang = t.owner === g.player ? t.rang || (camp ? 'camp' : null) : null, mine = t.owner === g.player && s >= 5;
    if (!t.owner) LIBRES.push({ x, y, R: t.vl || pont ? Math.max(2.5, Math.min(5, 2 + s / 9)) : Math.max(4, Math.min(7, 3.5 + s / 6)), i });
    if (pont ? !rang && !mine && !(libre && s >= 5) && g.selected !== i && s < 9 : !cap && !rang && !mine && g.selected !== i && (s < 2.5 || (s < 5 && tier < 4) || (s < 9 && tier < 3) || (s < 14 && tier < 2))) {
      if (t.owner && !loin) pavillon(ctx, t.owner, x - fw * 0.35, y - fw * 0.23, fw * 0.7);   // même les petits lieux disent à qui ils sont
      continue;
    }
    const R = cap ? Math.min(7, 3 + s / 2) : Math.min(5, Math.min(1.6 + tier * 0.8, 1 + s / 5));
    ctx.beginPath();
    if (pont && !rang) { /* le pont seul suffit */ } else if (cap) for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? R * 0.45 : R; ctx.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } else ctx.arc(x, y, R, 0, 7);
    if (rang === 'bast') { const q = Math.max(9, R + 4); ctx.beginPath(); ctx.moveTo(x, y - q); ctx.lineTo(x + q, y); ctx.lineTo(x, y + q); ctx.lineTo(x - q, y); }
    if (rang === 'cit' || rang === 'fort') { const q = rang === 'cit' ? Math.max(10, R + 5) : Math.max(7, R + 3); ctx.beginPath(); if (rang === 'cit') { ctx.moveTo(x, y - q - 2); ctx.lineTo(x + q, y - q / 2); ctx.lineTo(x + q, y + q / 3); ctx.lineTo(x, y + q + 1); ctx.lineTo(x - q, y + q / 3); ctx.lineTo(x - q, y - q / 2); } else ctx.rect(x - q, y - q, 2 * q, 2 * q); }
    ctx.closePath(); ctx.fillStyle = simple ? 'transparent' : rang === 'cit' ? '#c8372d' : rang === 'fort' ? '#2f5d8c' : rang === 'bast' ? '#178a86' : rang === 'nu' ? 'rgba(251,244,222,0.25)' : cap ? '#ffd34d' : '#fbf4de'; ctx.fill(); ctx.strokeStyle = '#1c120a'; ctx.lineWidth = 1.4; if (simple) ctx.beginPath(); else { if (!pont || rang) ctx.stroke(); }
    if (t.ft && t.lv.def > 0) { if (!rang || rang === 'nu' || rang === 'camp') dessinerFort(ctx, x, y); } else if (pont) dessinerPont(ctx, x, y, !!rang && rang !== 'nu' && rang !== 'camp');
    if (camp) { ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y - 24); ctx.strokeStyle = '#1c120a'; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(x + 14, y - 19); ctx.lineTo(x, y - 14); ctx.closePath(); ctx.fillStyle = '#f4f0e0'; ctx.fill(); ctx.lineWidth = 1.5; ctx.stroke(); }
    if (t.owner && loin) { if (simple || (rang === 'nu' && !pont)) pastille(ctx, t.owner, x, y, Math.max(3.5, R)); else if (rang && rang !== 'nu' && !pont) pastille(ctx, t.owner, x, y, 4); }
    else if (t.owner) { if (simple) pavillon(ctx, t.owner, x - fw / 2, y - fw / 3, fw); else pavillon(ctx, t.owner, x + R * 0.5, y - R - fw * 0.6, fw); }
    if (g.selected === i) { ctx.beginPath(); ctx.arc(x, y, R + 6, 0, 7); ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.stroke(); }
    const men = t.owner === g.player ? g.menAt(t) + (campes.get(i) || 0) : 0;
    if (men > 0) E.push({ x, y: y + R + 8, men });
    if (cap || (tier >= 3 && s >= 7) || (tier >= 2 && s >= 16) || s >= 30 || g.selected === i) B.push({ x, y: y + R + (men > 0 ? 22 : 10), t: t.name, w: cap ? 9 : tier, R });
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.font = '700 10.5px system-ui, sans-serif';
  for (const e of E.sort((a, c) => c.men - a.men)) {
    const txt = e.men >= 10000 ? `${Math.round(e.men / 1000)}k` : e.men >= 1000 ? `${(e.men / 1000).toFixed(1).replace('.', ',')}k` : String(Math.round(e.men));
    const w = ctx.measureText(txt).width / 2 + 3.5, box = [e.x - w, e.y - 6.5, e.x + w, e.y + 6.5]; if (!libre(box)) continue; boxes.push(box);
    ctx.beginPath(); ctx.roundRect(box[0], box[1], 2 * w, 13, 6.5); ctx.fillStyle = 'rgba(28,18,10,0.85)'; ctx.fill(); ctx.fillStyle = '#fff4d8'; ctx.fillText(txt, e.x, e.y + 0.5);
  }
  for (const b of B.sort((a, c) => c.w - a.w)) {
    ctx.font = `${b.w >= 3 ? 600 : 500} ${b.w >= 9 ? 13 : 11.5}px Georgia, serif`; const w = ctx.measureText(b.t).width / 2 + 2, box = [b.x - w, b.y - 7, b.x + w, b.y + 7];
    if (!libre(box)) continue; boxes.push(box); ctx.strokeStyle = 'rgba(250,242,218,0.9)'; ctx.lineWidth = 3; ctx.strokeText(b.t, b.x, b.y); ctx.fillStyle = '#1c120a'; ctx.fillText(b.t, b.x, b.y);
  }
  for (const l of LIBRES) if (s >= 2) sansMaitre(ctx, l.x, l.y, g.selected === l.i ? l.R + 2 : l.R);
  const R = Math.max(5, Math.min(9, 3 + s / 8));
  for (const t of fermes) {
    const [x, y] = cam.toScreen(...milieuRoute(t, g.sites[t.a], g.sites[t.b])); if (x < -20 || y < -20 || x > cam.w + 20 || y > cam.h + 20) continue;
    ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#c8372d'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.beginPath(); for (let k = 0; k < 3; k++) { const t = Math.PI / 2 + k * Math.PI / 3, dx = Math.cos(t) * R * 0.7, dy = Math.sin(t) * R * 0.7; ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx, y + dy); }
    ctx.strokeStyle = '#1f5f9a'; ctx.lineWidth = 1.3; ctx.stroke();
  }
  for (const N of noms) {
    ctx.font = `700 ${N.size}px Georgia, serif`; ctx.strokeStyle = 'rgba(250,242,218,0.85)'; ctx.lineWidth = 3.5; ctx.strokeText(N.txt, N.x, N.y); ctx.fillStyle = 'rgba(70,16,10,0.95)'; ctx.fillText(N.txt, N.x, N.y);
  }
  ctx.restore();
}
