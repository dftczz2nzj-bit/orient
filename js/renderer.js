import { RESOURCES } from './data/resources.js';
import { GLISSE } from './glisse.js';
import { FIN, poserCarreaux, carreauxPrets } from './carreaux.js';
import { PLACED } from './data/placed.js';
import { carteStrategique } from './frontieres.js';
import { seaCurve, traceRoute } from './traces.js';
import { embouchures, dessinerCote } from './embouchures.js';
import { dessinerCanaux, bouchesCanaux } from './canaux_trait.js';
import { dessinerBassins } from './bassins.js';
import { rivieres } from './tracer.js';
import { DEV_SWAP } from './data/placement2.js';
import { BORDS } from './data/bords.js';
import { roadPoints, buildRoadSprites, drawRoadSprites, buildRoadside, drawRoadside } from './roadsprites.js';
import { surPC } from './pc.js';
import { LAND_RINGS, BBOX } from './data/land.js';
import { RIVERS, MOUNTS } from './data/relief.js';
import { REGION_LABELS } from './data/labels.js';
import { POLITIES } from './data/polities.js';
import { BUILDINGS, KINDS, SPECIALTIES } from './data/buildings.js';
import { WORLD_W, WORLD_H, KX, project, unproject, clamp, mulberry32 } from './geo.js';
import { GLYPHS, glyphFor, drawMountain } from './glyphs.js';
import { buildSprites } from './sprites.js';
import { paintWash, scatterDecor, isLandAt } from './terrain.js';
import { bakeDecor, tinyFauna } from './bake.js';
import { CULT_FONT } from './fonts.js';
import { Toponymes } from './toponymes.js';
import { teinteMois, riverState, RIVER_LOOK } from './saisons.js';
import { drawSeasonSprites } from './saisonsprites.js';
import { calquesView, calquesPrets, oublierCalques, renderCalque, calqueSig } from './calques.js';
import { TileCache, renderBase } from './livetiles.js';
import { yearClimate, weather, regionAt } from './climat.js';
import { carteKey, aPlat, crossKey } from './icons.js';
import { drawLevelBadge, onUnitLoad } from './unitsprites.js';
import { reliefKey } from './relief_keys.js';
import { loadDecorSprites, decorKey, mountKey, decorImg, assignVariants, DECOR_MAP, SHIP_BY, FAUNA, SEA_KINDS } from './decorsprites.js';
import { drawScene, drawFlag, setPalette } from './scenes.js';
import { drawPennant, flagDisc } from './flags.js';
import { STYLES, STYLE_ORDER } from './styles.js';
import { buildEngravedSprites, drawEngravedScene, drawEngravedFlag, drawHill } from './engraved.js';

const SEA_TOP = '#c3dbe6';
const SEA_BOTTOM = '#9fc4d6';
const LAND = '#eee3c6';
const COAST = '#6f5a3c';
const NEUTRAL = '#8d8577';

function buildLandPath() {
  const p = new Path2D();
  for (const ring of LAND_RINGS) {
    ring.forEach(([lon, lat], i) => {
      const [x, y] = project(lat, lon);
      if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
    });
    p.closePath();
  }
  return p;
}

/** Simplification de Douglas-Peucker d'un anneau (coordonnées de la carte). */
function simplifyRing(pts, tol) {
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let md = 0, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol && mi > 0) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

function buildSimplePath(tol) {
  const p = new Path2D();
  for (const ring of LAND_RINGS) {
    const pts = simplifyRing(ring.map(([lon, lat]) => project(lat, lon)), tol);
    if (pts.length < 3) continue;
    pts.forEach(([x, y], i) => { if (i === 0) p.moveTo(x, y); else p.lineTo(x, y); });
    p.closePath();
  }
  return p;
}

const SEA_INKS = ['#8a2f1c', '#1d6b5a', '#7a4a9a', '#b0701a', '#1f5f86', '#9c2f5a', '#55701f', '#3d4a9a', '#c05a2c', '#0f7c86', '#6b3f22', '#46306e', '#a88414'], SEA_DASH = [[14, 5], [10, 4, 2, 4], [6, 4], [18, 4, 3, 4, 3, 4], [3, 4]];

function smoothPath(points) {
  const p = new Path2D();
  const pts = points.map(([lat, lon]) => project(lat, lon));
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    p.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  const last = pts[pts.length - 1];
  p.lineTo(last[0], last[1]);
  return p;
}

function makeNoise() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const rnd = mulberry32(7);
  for (let i = 0; i < 2600; i++) {
    const a = 0.025 + rnd() * 0.05;
    ctx.fillStyle = rnd() < 0.5 ? `rgba(120,92,52,${a})` : `rgba(255,252,238,${a * 1.4})`;
    const s = 1 + rnd() * 2.2;
    ctx.fillRect(rnd() * 256, rnd() * 256, s, s);
  }
  return c;
}

function generateMountains() {
  // MOUNTS : [lon, lat, taille, neige], déjà triés du nord au sud
  const VOLC = [[35.36, 138.73], [-7.54, 110.44], [-7.94, 112.95], [2.6, 98.8], [13.26, 123.69], [31.9, 130.66], [-6.1, 105.42], [-2.5, 101.7], [36.4, 138.5], [42.5, 141.0], [37.5, 127.0 + 0]];
  const out = MOUNTS.map(([lon, lat, size, snow]) => { const [x, y] = project(lat, lon); return { x, y, s: size, snow: !!snow, lat, lon }; });
  out.sort((a, b) => a.y - b.y);
  out.forEach((m, i) => {
    if (VOLC.slice(0, 10).some(([la, lo]) => Math.hypot(m.lat - la, m.lon - lo) < 0.9) && !m.snow) m.key = 'volcan';
    else if (!m.snow && m.s <= 1.05 && m.lat > 14 && m.lat < 33 && m.lon > 34 && m.lon < 58 && ((i * 37) % 10) < 4) m.key = 'mesa';
    else { const k = reliefKey(m, i); if (k) m.key = k; }
  });
  return out;
}

/** Indice du premier élément (trié par y) dont y >= v. */
function lowerBound(arr, v) {
  let lo = 0, hi = arr.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m].y < v) lo = m + 1; else hi = m; }
  return lo;
}

// Niveaux de détail : plus on zoome, plus de lieux apparaissent.
const LOD_STEPS = [0, 8, 18, 28, 40];

export function visibleLevel(scale) {
  let level = 0;
  LOD_STEPS.forEach((min, i) => { if (scale >= min) level = i; });
  return level;
}

/** Un carrefour où rien n'est bâti : les routes qui s'y rejoignent suffisent à le montrer. */
export const carNu = (s) => !!s.car && !(s.lv.def > 0 || s.wall > 0 || s.relais > 0);
export function siteLevel(site) {
  const rank = BUILDINGS[site.building].rank;
  if (site.kind === 'mer') return 1;
  if (site.kind === 'pont') return rank >= 2 ? 1 : 2;
  if (site.kind === 'ville') {
    const byTier = site.tier === 1 ? 0 : site.tier === 2 ? 1 : site.tier === 3 ? 2 : 3;
    const byBuilding = rank >= 3 ? 0 : rank === 2 ? 1 : rank === 1 ? 2 : 3;
    return Math.min(byTier, byBuilding);
  }
  return rank >= 1 ? 2 : 3;
}

/** Tailles posées sur la carte comme le fond, en pixels au zoom REF, par importance (1 grande ville … 4 hameau, 5 ferme, mine ou pont) : largeur du dessin, nom ; f : rayon du fanion, fixe à l'écran. */
const REF = 50;
const LIEU = { 1: { w: 46, f: 9.5, n: 14 }, 2: { w: 36, f: 8, n: 12.5 }, 3: { w: 28, f: 7, n: 11.5 }, 4: { w: 22, f: 6, n: 10.5 }, 5: { w: 20, f: 5.5, n: 10.5 } };
const rangLieu = (s) => (s.kind === 'ville' ? Math.max(1, Math.min(4, s.tier || 4)) : 5);

/** La taille suit aussi ce que le lieu est devenu : un hameau ou un village reste petit, même au rang d'une ville ; fermes, mines et ouvrages plus encore. */
const GRAND = [0.6, 0.62, 0.74, 0.9, 1.05, 1.18];
/** Carrefours, fortins et forts : toujours sous la taille d'une ville, une citadelle se voit un peu plus. */
const OUVRAGE = [0.5, 0.52, 0.56, 0.64, 0.74, 0.84];
const grandeur = (s) => (s.kind === 'ville' ? GRAND[Math.max(0, Math.min(5, s.lv?.urb || 0))] : s.kind === 'pont' ? (s.ft || s.car ? OUVRAGE[Math.max(0, Math.min(5, s.lv?.def || 0))] : 0.66) : 0.66);
/** Village : hameau, village, ferme, mine ou ouvrage. Son nom ne s'écrit que s'il y a la place. */
const petitLieu = (s) => s.kind !== 'ville' || (s.lv?.urb || 0) <= 2;

/** La transparence générale (this._am) s'applique à tout ce qu'on dessine dans ce contexte. */
function calerAlpha(me, ctx) {
  if (ctx.__laPatched) return; const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha');
  Object.defineProperty(ctx, 'globalAlpha', { configurable: true, get() { return d.get.call(this) / (me._am || 1); }, set(v) { d.set.call(this, v * (me._am || 1)); } }); ctx.__laPatched = true;
}

export class MapRenderer {
  constructor(canvas, game, camera) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.game = game;
    this.cam = camera;
    this.rev = 0;
    this.layers = { territory: true, roads: true, relief: true, labels: true };
    this.landPath = buildLandPath();
    this.simple = {};
    { const tot = {}; for (const r of RIVERS) if (r.name) tot[r.name] = (tot[r.name] || 0) + r.pts.length; const mx = Math.max(...Object.values(tot));
      this.rivers = rivieres().map((r) => ({ path: smoothPath(r.pts), pts: r.pts, major: !!r.major, nom: r.name, imp: Math.min(1, Math.pow((tot[r.name] || 4) / mx, 0.55) * (r.major ? 1 : 0.7)) })); }
    this.mountains = generateMountains();
    this.noise = this.ctx.createPattern(makeNoise(), 'repeat');
    this.terrCanvas = document.createElement('canvas');
    this.roadVersion = -1;
    this.bimgs = new Map();
    this.roadGroups = null;
    this.seaPath = null;
    this.dpr = 1;
    onUnitLoad(() => this.requestDraw());
    this.pending = false;
    this.labelBoxes = [];
    this.style = STYLES.default;
    this.spriteSets = {};
    this.sprites = buildSprites();
    this.spriteSets.default = this.sprites;
    this.wash = paintWash();
    this.decor = scatterDecor(game.sites);
    this.borders = [];
    this.dimg = null;
    this.useSprites = false;
    // faune : les marins ne touchent aucune terre, les terrestres restent entièrement sur terre
    const ring = (lat, lon, R) => [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R], [R * 0.7, R * 0.7], [-R * 0.7, R * 0.7], [R * 0.7, -R * 0.7], [-R * 0.7, -R * 0.7]].map(([a, b]) => isLandAt(lat + a, lon + b * 1.3));
    this.fauna = FAUNA.filter((f) => {
      if (f.inland) return true;
      const sea = SEA_KINDS.has(f.k), R = 0.35;
      return ring(f.lat, f.lon, R).every((l) => l !== sea);
    });
    this.ships = [[12, 60], [16, 64], [8, 70], [10, 90], [15, 86], [6, 96], [9, 104], [14, 112], [20, 114], [3, 112], [-5, 108], [-6, 118],
      [22, 123], [30, 127], [34, 131], [38, 133], [30, 140], [24, 135], [13, 135], [2, 123], [-3, 128], [26, 55], [20, 38], [14, 41], [32, 29], [41, 31], [-3, 45], [4, 60], [-2, 80], [13, 122]]
      .map(([lat, lon], i) => { const [x, y] = project(lat, lon); return { x, y, flip: i % 3 === 0, size: 0.8 + (i % 4) * 0.12, lat, lon }; })
      .filter((sh) => !isLandAt(sh.lat, sh.lon));
  }

  /** Réglage en direct : refait le fond illustré avec des facteurs de taille (animaux, relief et arbres, mer). */
  async rebake(o) {
    if (!this.dimg) this.dimg = await loadDecorSprites();
    await this.dimg.__ready;
    this.baked = bakeDecor(this, 4096, o);
    this.requestDraw();
  }

  /** Textures des routes : `roadTex` n'existe qu'une fois tout chargé (sinon le dessin tombe sur une liste incomplète). */
  loadRoadTex() {
    return (this._rtP ||= (async () => {
      const man = await (await fetch('assets/v2/roads/manifest.json')).json(), T = {};
      await Promise.all(Object.entries(man).flatMap(([k, ns]) => ns.map((n) => new Promise((res) => { const im = new Image(); im.onload = () => { (T[k] ||= []).push([n, im]); res(); }; im.onerror = () => res(); im.src = `assets/v2/roads/${k}_${n}.webp?v=3`; }))));
      for (const k of Object.keys(T)) T[k] = T[k].sort((p, q) => p[0] - q[0]).map((x) => x[1]);
      this.roadTex = T; this.roadSprites = null; this.requestDraw();
    })().catch((e) => { this._rtP = null; throw e; }));
  }

  async bake(W, o = {}) {
    await this.loadRoadTex();
    if (!this.dimg) this.dimg = await loadDecorSprites();
    await this.dimg.__ready;
    const cv = bakeDecor(this, W, o); window.__bakeStats = cv.stats; if (!o.tile) { window.__placements = cv.placements; window.__jpItems = cv.jpItems; window.__devList = cv.devList; window.__baseOps = cv.baseOps; window.__occ = cv.occ; }
    return cv.toDataURL('image/png');
  }

  async toggleSprites() {
    if (this.baked === undefined) {
      this.baked = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'assets/v2/decor_baked.webp?v=64'; });
    }
    if (!this.baked && !this.dimg) this.dimg = await loadDecorSprites();
    this.useSprites = !this.useSprites;
    this.requestDraw();
    return this.useSprites;
  }

  ensureVariants() {
    if (!this.dimg || !this.dimg.__varReady) return;
    const mk = mountKey;
    if (!this._va) {
      this._va = true;
      assignVariants(this.dimg, [
        { items: this.decor, key: decorKey, pos: (d) => [d.x, d.y], seed: (d) => d.variant * 7 + (d.x * 131 | 0) },
        { items: this.mountains, key: mk, pos: (m) => [m.x, m.y], seed: (m, i) => i },
        { items: this.fauna, key: (f) => f.k, pos: (f) => [f.x, f.y], seed: (f, i) => i },
      ]);
    }
  }

  drawFauna(sea) {
    this.ensureVariants();
    const { ctx, cam } = this;
    const s = cam.scale;
    if (s < 3.5) return;
    const zk = Math.pow(clamp(s / 10, 0.3, 2.0), 0.65); // taille liée à la carte : le décor grandit avec le zoom
    const base = 68 * zk;
    const SEAK = 1.35, LANDK = 1.05; // la faune de fond couvre une région ; plus grande en mer
    let fi = 0;
    ctx.globalAlpha = this.bgA || 1;
    for (const f of this.fauna) {
      if (SEA_KINDS.has(f.k) !== sea) { fi++; continue; }
      const img = f._img || decorImg(this.dimg, f.k, fi++);
      if (!img) continue;
      const [sx, sy] = cam.toScreen(f.x, f.y);
      if (sx < -100 || sy < -100 || sx > cam.w + 100 || sy > cam.h + 100) continue;
      const w = base * f.size * (SEA_KINDS.has(f.k) ? SEAK : LANDK) * (0.8 + 0.4 * ((fi * 37) % 10) / 10), h = w * (img.height / img.width);
      ctx.drawImage(img, sx - w / 2, sy - h * 0.85, w, h);
    }
    ctx.globalAlpha = 1;
  }

  /** Les petits animaux automatiques ont été supprimés (la faune est placée par province). */
  /** Tuiles du fond figé au niveau lvl (1 : 2×2, 2 : 4×4), chargées à la demande ; le niveau 0 sert de repli. */
  drawLevel(lvl, s) {
    const { ctx, cam } = this;
    const n = lvl === 1 ? 4 : 8, k = n * 2048 / WORLD_W, tw = 2048 / k, th = WORLD_H / n;
    const vx0 = cam.cx - cam.w / 2 / s, vx1 = cam.cx + cam.w / 2 / s, vy0 = cam.cy - cam.h / 2 / s, vy1 = cam.cy + cam.h / 2 / s;
    if (!this.ltiles) this.ltiles = new Map();
    const f = this._lf = (this._lf || 0) + 1, d = this.dpr;
    const m = ctx.getTransform(), X = (x) => Math.round(m.e + x * m.a), Y = (y) => Math.round(m.f + y * m.d);   // bords calés au pixel : pas de couture
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x0 = i * tw, y0 = j * th;
      if (vx1 < x0 || vx0 > x0 + tw || vy1 < y0 || vy0 > y0 + th) continue;
      const key = `${lvl}${i}${j}`; let t = this.ltiles.get(key);
      if (!t) { t = { im: null, f: 0 }; this.ltiles.set(key, t); const im = new Image(); im.onload = () => { t.im = im; this.fondNeuf(); }; im.onerror = () => { t.err = true; }; im.src = `assets/v2/niv/${lvl}_${i}${j}.webp?v=64`; }
      t.f = f; const x = X(x0), y = Y(y0), w = X(x0 + tw) - x, h = Y(y0 + th) - y;
      if (t.im) ctx.drawImage(t.im, x, y, w, h);
      else { const b = this.baked, bw = b.width / n, bh = b.height / n; ctx.drawImage(b, i * bw, j * bh, bw, bh, x, y, w, h); }
    }
    ctx.restore();
    if (this.ltiles.size > 12) for (const [q] of [...this.ltiles].filter(([, t]) => t.f < f).sort((p, q) => p[1].f - q[1].f).slice(0, this.ltiles.size - 12)) this.ltiles.delete(q);   // mémoire : 12 tuiles de 10 Mo au plus
  }

  /** La mer du fond illustré, pour la carte stratégique : mêmes dessins aux mêmes places. La terre, peinte ensuite, recouvre le reste. */
  merIllustree(world, s) {
    if (!this.baked || !this.useSprites || !this.layers.relief) return;
    const { ctx } = this, lvl = s >= 36 ? 2 : s >= 22 ? 1 : 0;
    ctx.save(); world(); ctx.globalAlpha = 0.8; ctx.imageSmoothingQuality = 'high';
    if (lvl === 0) ctx.drawImage(this.baked, 0, 0, WORLD_W, WORLD_H); else this.drawLevel(lvl, s);
    ctx.restore();
    if (!this.fluide || window.__dev) { this.drawDevSprites(world, s); if (!this.fluide) this.drawDevScenes(world, s); }
  }

  /** Vue courante pour les caches de tuiles. */
  tileView(s) { const c = this.cam; return { cx: c.cx, cy: c.cy, w: c.w, h: c.h, s, dpr: this.dpr }; }

  drawTiny() {}

  setStyle(id) {
    if (!STYLES[id]) return;
    this.style = STYLES[id];
    setPalette(this.style);
    document.body.classList.remove('style-portulan', 'style-atlas');
    if (this.style.body) document.body.classList.add(this.style.body);
    if (!this.spriteSets[id]) {
      const S = this.style.engraved ? buildEngravedSprites() : buildSprites();
      const t = this.style.decorTint;
      if (t) {
        for (const arr of Object.values(S)) for (const c of arr) {
          const x = c.getContext('2d');
          x.globalCompositeOperation = 'source-atop';
          x.fillStyle = `rgba(150,112,62,${t})`;
          x.fillRect(0, 0, c.width, c.height);
        }
      }
      this.spriteSets[id] = S;
    }
    this.sprites = this.spriteSets[id];
    this.noise = this.ctx.createPattern(makeNoise(), 'repeat');
    this.requestDraw();
  }

  nextStyle() {
    const i = STYLE_ORDER.indexOf(this.style.id);
    this.setStyle(STYLE_ORDER[(i + 1) % STYLE_ORDER.length]);
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.fluide ? 1.5 : 2);
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.cam.resize(w, h);
    this.requestDraw();
  }

  /** Quelque chose a changé sur la carte. */
  requestDraw() { this.rev++; this.redessine(); }
  /** Redessiner sans que rien n'ait changé (déplacement, image plus nette). Pendant un geste, on attend qu'il finisse. */
  redessine() {
    if (this.pending || this.geste) return;
    this.pending = true;
    requestAnimationFrame(() => { this.pending = false; if (!this.geste) this.draw(); });
  }
  calerAlpha(ctx) { calerAlpha(this, ctx); }

  // ---------- routes ----------
  /** Brouillard : un lieu inconnu n'est ni dessiné ni relié (seul le fond de carte apparaît). */
  fogKey() { const g = this.game; return (this.overlayObj && this.overlayObj.fogOn ? 1 : 0) + '|' + (g.fogN || 0) + '|' + (g.fogVer || 0) + (g.regle >= 2 ? `|${this.cleImp()}` : ''); }
  /** Change seulement quand un de ces chemins apparaît ou disparaît : les routes ne sont pas redessinées pour rien. */
  cleImp() { const v = this.game.cheminsVides(); if (this._impV !== v) { this._impV = v; let h = v.size; for (const r of v) h = (h + Math.imul(r.a * 4099 + r.b + 1, 2654435761)) | 0; this._impH = h; } return this._impH; }
  routeVue(r) { const g = this.game; return this.connu(g.sites[r.a]) && this.connu(g.sites[r.b]) && (g.regle < 2 || !g.cheminsVides().has(r)); }

  siteShown(site) { return this.connu(site) && !this.game.cachee(site); }
  connu(site) {
    const g = this.game;
    if (!this.overlayObj || !this.overlayObj.fogOn || !g.vis || site.kind === 'mer') return true;
    return g.vis[site.index] >= 1;
  }

  buildRoads() {
    const g = this.game;
    this.oceanPath = null;
    const groups = new Map(); // "niveau|couleur" -> chemin
    const sea = new Map();    // niveau -> chemin
    for (const r of g.roads) {
      const a = g.sites[r.a];
      const b = g.sites[r.b];
      if (!this.routeVue(r)) continue;
      const lvl = a.kind === 'pont' && b.kind !== 'pont' ? siteLevel(b)
        : b.kind === 'pont' && a.kind !== 'pont' ? siteLevel(a)
        : Math.max(siteLevel(a), siteLevel(b));
      if (r.kind === 'ocean') {
        if (!this.oceanPath) this.oceanPath = new Path2D();
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
        if (r.path) { seaCurve(this.oceanPath, r.path); continue; }
        this.oceanPath.moveTo(a.x, a.y);
        this.oceanPath.quadraticCurveTo(mx - dy * 0.1, my + dx * 0.1, b.x, b.y);
        continue;
      }
      if (r.kind === 'sea') {
        if (!sea.has(lvl)) sea.set(lvl, new Path2D());
        const p = sea.get(lvl);
        if (r.path) { seaCurve(p, r.path); continue; }
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const bend = 0.07;
        p.moveTo(a.x, a.y);
        p.quadraticCurveTo(mx - dy * bend, my + dx * bend, b.x, b.y);
        continue;
      }
      const color = '-';   // une route est une route : même aspect quel que soit le propriétaire
      const key = `${lvl}|${color}`;
      if (!groups.has(key)) groups.set(key, new Path2D());
      const p = groups.get(key);
      traceRoute(p, r, a, b);
    }
    this.roadGroups = [...groups].map(([key, path]) => {
      const [lvl, color] = key.split('|');
      return { lvl: Number(lvl), color, path };
    });
    this.seaGroups = [...sea].map(([lvl, path]) => ({ lvl, path }));
    this.roadSprites = null; this.roadSide = null;
    this.roadVersion = g.version; this.roadFog = this.fogKey();
  }

  // ---------- fond figé : la carte sans les pays, les routes ni les villes ----------
  /** Le contour des terres, simplifié quand on est loin. */
  rive(s) { const tol = s < 6 ? 0.3 : s < 12 ? 0.14 : s < 24 ? 0.06 : 0; if (tol && !this.simple[tol]) this.simple[tol] = buildSimplePath(tol); return tol ? this.simple[tol] : this.landPath; }
  anFond() { return this._mf ? this._mf.an : (this.game && this.game.year) || 1700; }
  /** Une image du fond vient d'arriver : les photos sont à refaire. */
  fondNeuf() { for (const p of this.photos || []) p.sale = true; this.requestDraw(); }
  /** Ce qu'il faut appeler quand arrive une image demandée par le fond en cours de dessin : seule la photo concernée est refaite. */
  majFond() { const p = this._mf; return p ? () => { p.sale = true; if (p === this.photos?.[0] || p === this.photoVieux) this.fondTardif(); else this.preparer(); } : () => this.requestDraw(); }
  /** Dessine le fond d'un mois dans une photo un peu plus grande que l'écran : la mer et le sol d'un côté, le décor de l'autre (les pays se glissent entre les deux). */
  tirer(p, cx, cy, s, mois, an, cle) {
    const { cam, dpr } = this, m = Math.max(1.06, Math.min(1.4, Math.sqrt(6e6 / (cam.w * cam.h * dpr * dpr)))), w = Math.ceil(cam.w * m), h = Math.ceil(cam.h * m), W = Math.round(w * dpr), H = Math.round(h * dpr);
    Object.assign(p, { cx, cy, s, w, h, mois, an, cle, sale: false, t: performance.now() });
    const garde = [this.ctx, this.cam]; this._mf = p;
    this.cam = { cx, cy, w, h, scale: s, toScreen: (x, y) => [(x - cx) * s + w / 2, (y - cy) * s + h / 2] };
    try {
      for (const k of ['bas', 'haut']) {
        const c = p[k]; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = this.ctx = c.getContext('2d'); calerAlpha(this, x);
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); x.save(); x.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w / 2 - cx * s), dpr * (h / 2 - cy * s)); x.beginPath(); x.rect(0, 0, WORLD_W, WORLD_H); x.clip();
        if (k === 'bas') this.fondBas(); else this.fondHaut(); x.restore();
      }
    } finally { [this.ctx, this.cam] = garde; this._mf = null; }
  }
  cleFond() { const L = this.LA || {}; return [this.season, this.seasonYear, this.seasonA, L.fond, L.calques, L.scenes, this.style.id, this.fluide, !!window.__dev, this.dpr, this.cam.w, this.cam.h, this.game?._cnV || 0, (this.game?.canaux_ || []).filter((c) => !(c.reste > 0)).length].join('|'); }
  /** La photo du mois à poser sous la carte. Au changement de mois, celle qu'on a préparée d'avance prend la place de l'ancienne. */
  photoFond(s) {
    const { cam } = this, mois = this.seasonMonth(), an = this.anFond(), cle = this.cleFond(), t = performance.now();
    if (!this.photos) this.photos = [0, 1].map(() => ({ bas: document.createElement('canvas'), haut: document.createElement('canvas'), mois: -9 }));
    let [p, q] = this.photos; const couvre = (x) => Math.abs(cam.cx - x.cx) * s <= (x.w * s / x.s - cam.w) / 2 + 1 && Math.abs(cam.cy - x.cy) * s <= (x.h * s / x.s - cam.h) / 2 + 1, bon = (x) => x.mois === mois && x.cle === cle && couvre(x) && s / x.s < 1.7;
    if (!bon(p) && q.mois === mois && bon(q)) { this.photos.reverse(); [p, q] = this.photos; }
    const net = p.s === s && !p.sale, presse = !bon(p);
    if (!presse && !net && this.monde) this.vieux = true;   // la photo nette viendra par petits morceaux (voir glisse.js)
    else if (presse || (!net && (this._net || (p.s === s && t - p.t > 400)))) this.tirer(p, cam.cx, cam.cy, s, mois, an, cle);
    else if (!net) { clearTimeout(this._tNet); this._tNet = setTimeout(() => { this._net = true; this.redessine(); }, 130); }
    this._net = false; return p;
  }
  poserPhoto(c, p, s) {
    const { ctx, cam, dpr } = this, r = s / p.s; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = r !== 1; ctx.imageSmoothingQuality = 'low';
    let x = dpr * (cam.w / 2 + (p.cx - cam.cx) * s - p.w * r / 2), y = dpr * (cam.h / 2 + (p.cy - cam.cy) * s - p.h * r / 2); if (r === 1) { x = Math.round(x); y = Math.round(y); }
    if (r === 1) ctx.drawImage(c, x, y); else ctx.drawImage(c, x, y, p.w * r * dpr, p.h * r * dpr); ctx.restore();
  }
  /** Quand la carte est au repos : on charge, on décode, puis on dessine le mois suivant. */
  preparer() { clearTimeout(this._tPrep); this._tPrep = setTimeout(() => (this.enCours ? this.preparer() : this.moisSuivant()), 60); }
  /** Les images de saison d'un mois, pour la vue d'une photo : demandées si besoin ; vrai quand elles sont toutes là. */
  imagesMois(p, mois, an) {
    const v = [p.cx - p.w / 2 / p.s - 1, p.cy - p.h / 2 / p.s - 1, p.cx + p.w / 2 / p.s + 1, p.cy + p.h / 2 / p.s + 1], suite = () => this.preparer();
    const mer = teinteMois('mer', mois, suite, true), neige = teinteMois('neige', mois, suite, true), C = calquesPrets(mois, yearClimate(this.seasonYear || 'n', an), v, p.s * this.dpr, suite); return !!(C && mer && neige);
  }
  /** Lance la photo du mois suivant, puis `apres` ; répond faux s'il n'y a rien à dessiner maintenant (déjà prête, ou images encore en route). */
  moisSuivant(apres) {
    const g = this.game, [p, q] = this.photos || [], cam = this.cam; if (this.season !== -1 && this.season !== undefined) return false;
    if (!g || !p || this.geste || g.busy || document.hidden || this.overlayObj?.layer === 'strategique') return false;
    if (p.sale || p.s !== cam.scale || p.mois !== this.seasonMonth()) return false;   // la vue bouge encore : le prochain dessin relancera
    const mois = (p.mois + 1) % 12, an = p.an + (mois === 0 ? 1 : 0); if (q.mois === mois && q.an === an && q.cle === p.cle && q.s === p.s && !q.sale && this.couvre(q)) return false;
    if (!this.imagesMois(p, mois, an)) return false;
    // par petits morceaux ; la photo ne sert qu'une fois finie
    const { cam: c, dpr } = this, m = Math.max(1.06, Math.min(1.4, Math.sqrt(6e6 / (c.w * c.h * dpr * dpr)))); Object.assign(q, { mois: -9, an, cx: c.cx, cy: c.cy, s: p.s, w: Math.ceil(c.w * m / 2) * 2, h: Math.ceil(c.h * m / 2) * 2, cle: p.cle, sale: false, t: performance.now() });
    const E = this.etapesFond(q).map((e) => () => { q.mois = mois; try { e(); } finally { q.mois = -9; } }); this.enchainer(E, () => { q.mois = mois; if (q.sale) this.preparer(); if (apres) apres(); else this.apprete(); }, true);
    return true;
  }
  /** Sous les pays : mer, côtes, terre nue et papier. */
  fondBas() {
    if (this.parCarreaux()) { const n = poserCarreaux(this.ctx, this.seasonMonth(), this.cam.scale * this.dpr, this.vueMonde(), () => this.lotArrive()); if (!this.enFab) this.carreauxOk = !n; return; }
    const { ctx, cam, dpr } = this, w = cam.w, h = cam.h, s = cam.scale, tx = w / 2 - cam.cx * s, ty = h / 2 - cam.cy * s, st = this.style, bandPath = this.rive(s);
    const world = () => ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty), screen = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    world();
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_W, WORLD_H);
    ctx.clip();

    // mer
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
    grad.addColorStop(0, st.sea[0]);
    grad.addColorStop(1, st.sea[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    if (st.rhumbs) this.drawRhumbs(s);

    // halo des côtes : les bandes larges se tracent sur un contour simplifié (bien plus rapide)
    ctx.lineJoin = 'round';
    if (st.coastMode === 'halo') {
      for (const [px, alpha] of [[26, 0.1], [17, 0.14], [9, 0.2]]) {
        ctx.lineWidth = px / s;
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.stroke(bandPath);
      }
    } else if (st.coastMode === 'dots') {
      // frange de points le long du rivage, comme les portulans
      ctx.lineCap = 'round';
      for (const [w, dash, alpha] of [[2.2, 6, 0.55], [1.6, 11, 0.3]]) {
        ctx.lineWidth = w / s;
        ctx.setLineDash([0.1 / s, dash / s]);
        ctx.strokeStyle = `rgba(59,38,22,${alpha})`;
        ctx.stroke(bandPath);
      }
      ctx.setLineDash([]);
      for (const [px, alpha] of [[14, 0.1], [7, 0.12]]) {
        ctx.lineWidth = px / s;
        ctx.strokeStyle = `rgba(122,76,36,${alpha})`;
        ctx.stroke(bandPath);
      }
    } else if (st.coastMode === 'lines') {
      // lignes d'eau concentriques le long du rivage (mer unie : on repeint la mer entre deux traits)
      for (const [w, a] of [[34, 0.25], [24, 0.35], [15, 0.5], [7, 0.65]]) {
        ctx.lineWidth = w / s;
        ctx.strokeStyle = `rgba(70,100,130,${a})`;
        ctx.stroke(bandPath);
        ctx.lineWidth = Math.max(0.5, w - 1.3) / s;
        ctx.strokeStyle = st.sea[0];
        ctx.stroke(bandPath);
      }
    } else if (st.coastMode === 'shade') {
      for (const [px, alpha] of [[34, 0.1], [24, 0.13], [15, 0.17], [8, 0.22]]) {
        ctx.lineWidth = px / s;
        ctx.strokeStyle = `rgba(88,134,168,${alpha})`;
        ctx.stroke(bandPath);
      }
    }

    // teinte de la mer selon le mois
    { const m = this.seasonMonth(); if (m >= 0 && this.useSprites) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; const im = teinteMois('mer', m, this.majFond()); if (im) ctx.drawImage(im, 0, 0, WORLD_W, WORLD_H); } }
    // terres
    ctx.fillStyle = st.land;
    ctx.fill(this.landPath, 'evenodd');

    ctx.save();
    ctx.clip(bandPath, 'evenodd');
    // lavis de couleurs par région
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = st.washAlpha;
    ctx.drawImage(this.wash, 0, 0, WORLD_W, WORLD_H);
    // papier
    screen();
    ctx.globalAlpha = st.noiseAlpha;
    ctx.fillStyle = this.noise;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    world();

    ctx.restore(); ctx.restore();
  }
  /** Sur les pays : relief, décor, saison, fleuves et trait de côte. */
  fondHaut() {
    if (this.parCarreaux()) { if (window.__dev) { const { ctx, cam, dpr } = this, s = cam.scale; ctx.save(); this.avecAlpha(this.LA.scenes / 0.62, () => this.drawDevSprites(() => ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (cam.w / 2 - cam.cx * s), dpr * (cam.h / 2 - cam.cy * s)), s)); ctx.restore(); } return; }
    const { ctx, cam, dpr } = this, w = cam.w, h = cam.h, s = cam.scale, tx = w / 2 - cam.cx * s, ty = h / 2 - cam.cy * s, st = this.style, bandPath = this.rive(s);
    const world = () => ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty), screen = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const LA = this.LA, withA = (f, fn) => { if (f >= 0.99) { fn(); return; } ctx.save(); this._am = f; ctx.globalAlpha = 1; fn(); this._am = 1; ctx.restore(); };
    ctx.save(); world(); ctx.beginPath(); ctx.rect(0, 0, WORLD_W, WORLD_H); ctx.clip();

    // neige au sol du mois, sous les décors (la teinte de saison, elle, n'est que dans les reliefs et la végétation : js/calques.js)
    const mois = this.seasonMonth(), sA = Math.min(1.6, this.seasonA ?? 1);
    if (mois >= 0 && this.useSprites) {
      ctx.save(); world(); ctx.clip(this.landPath); ctx.imageSmoothingQuality = 'high';
      ctx.globalAlpha = Math.min(1, 0.72 * sA); const im = teinteMois('neige', mois, this.majFond()); if (im) ctx.drawImage(im, 0, 0, WORLD_W, WORLD_H); ctx.restore();
    }
    // décors illustrés : tout au fond, pâlis, sous méridiens, côtes, routes et lieux
    if (this.useSprites && this.layers.relief && this.baked) {
      ctx.save(); world(); ctx.globalAlpha = LA.fond; ctx.imageSmoothingQuality = 'high';
      const lvl = s >= 36 ? 2 : s >= 22 ? 1 : 0;   // fond figé à niveaux : plus on zoome, plus il est détaillé (tuiles à la demande)
      const rd = this.majFond(), dens = s * dpr;
      const fixe = () => { world(); if (lvl === 0) ctx.drawImage(this.baked, 0, 0, WORLD_W, WORLD_H); else this.drawLevel(lvl, s); };
      if (dens >= 150 && !this.fluide) {   // au-delà de la finesse du fond figé : vrais sprites, tuile par tuile
        if (!this.seaPath) { this.seaPath = new Path2D(); this.seaPath.rect(-50, -50, WORLD_W + 100, WORLD_H + 100); this.seaPath.addPath(this.landPath); }
        if (!this.tcBase) this.tcBase = new TileCache((c, x, y, S) => renderBase(c, x, y, S, S, this.landPath, this.seaPath, rd));
        this.tcBase.draw(ctx, this.tileView(s), 'b', LA.fond, () => { ctx.globalAlpha = LA.fond; fixe(); }, rd); world(); ctx.globalAlpha = LA.fond;
      } else { fixe(); if (this.tcBase) this.tcBase.clear(); }
      { // calques saisonniers (relief et forêts du mois), cuits à part : ils remplacent ce que le fond figé ne contient plus
        const mo = Math.max(0, this.seasonMonth()), yc = yearClimate(this.seasonYear || 'n', this.anFond());
        const cm = this.cam, vw = [cm.cx - cm.w / 2 / s - 1, cm.cy - cm.h / 2 / s - 1, cm.cx + cm.w / 2 / s + 1, cm.cy + cm.h / 2 / s + 1];
        const calq = (far) => { ctx.save(); world(); ctx.clip(this.landPath); ctx.globalAlpha = LA.calques; for (const cq of calquesView(mo, yc, vw, dens, rd, far)) ctx.drawImage(cq.im, cq.x0, cq.y0, cq.w, cq.h); ctx.restore(); };
        if (dens >= 80 && !this.fluide) {
          this._cq = [mo, yc]; if (!this.tcCalq) this.tcCalq = new TileCache((c, x, y, S) => renderCalque(c, x, y, S, this._cq[0], this._cq[1], this.landPath, rd));
          this.tcCalq.draw(ctx, this.tileView(s), calqueSig(mo, yc), LA.calques, () => calq(true), rd);
        } else { calq(false); if (this.tcCalq) this.tcCalq.clear(); }
      }
      ctx.restore();
      if (!this.fluide || window.__dev) withA(LA.scenes / 0.62, () => { this.drawDevSprites(world, s); if (!this.fluide) this.drawDevScenes(world, s); });
    } else if (this.useSprites && this.layers.relief && this.dimg) {
      this.bgA = 0.58;
      // mer : tout ce qui est marin est coupé par la côte
      ctx.save(); world();
      const seaClip = new Path2D(); seaClip.rect(-50, -50, WORLD_W + 100, WORLD_H + 100); seaClip.addPath(this.landPath);
      ctx.clip(seaClip, 'evenodd'); screen();
      this.drawFauna(true);
      ctx.restore();
      // terre : décor, relief et faune sont coupés par le trait de côte
      ctx.save(); world(); ctx.clip(this.landPath); screen();
      this.drawDecor(); this.drawMountains(); this.drawFauna(false);
      ctx.restore();
      this.bgA = 1;
      world();
    }

    // saison (test) : teinte climatique du mois, sur la terre
    if (this.season >= 0 && this.useSprites && this.seasonSprites === true) { ctx.save(); world(); ctx.clip(this.landPath); drawSeasonSprites(ctx, this.season, this.landPath, 'Japon', () => this.requestDraw(), LA.vivants, yearClimate(this.seasonYear || 'n', this.anFond()), s); ctx.restore(); }
    // fleuves : par-dessus le décor, largeur selon l'importance
    if (this.layers.relief) {
      ctx.save(); world(); ctx.clip(this.landPath); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      dessinerBassins(ctx, 'rive', st.coast, 1.3 / s); const eauC = this.traitCanaux(s, st); dessinerCanaux(ctx, this.game, 'rive', eauC);
      for (const pass of this.game?.canaux_?.length ? [0, 1, 2] : [0, 1]) {
        if (pass === 2) dessinerCanaux(ctx, this.game, 'eau', eauC);   // puis l'eau des fleuves une seconde fois, par-dessus le bout des canaux
        for (const r of this.rivers) {
          const px = (1.1 + r.imp * (2.6 + s * 0.085)) * st.river.scale;
          const mo = this.useSprites ? this.seasonMonth() : -1;
          for (const [k, path] of mo >= 0 ? this.riverParts(r, mo) : [['std', r.path]]) {
            const [col, f] = RIVER_LOOK[k];
            ctx.lineWidth = (pass === 0 ? px * f + 2.4 : Math.max(0.9, px * f)) / s;
            ctx.strokeStyle = pass === 0 ? (k === 'gel' ? 'rgba(120,150,175,0.75)' : st.river.bank || 'rgba(246,238,214,0.8)') : col || st.river.water;
            ctx.stroke(path);
          }
        }
      }
      dessinerBassins(ctx, 'eau', st.coastMode === 'lines' ? '#d0e3e6' : st.river.water);
      ctx.restore();
    }

    // graticule
    ctx.lineWidth = 1 / s;
    ctx.strokeStyle = 'rgba(70,55,35,0.13)';
    ctx.setLineDash([4 / s, 5 / s]);
    ctx.beginPath();
    for (let lat = Math.ceil(BBOX.latMin / 5) * 5; lat <= BBOX.latMax; lat += 5) {
      const [, y] = project(lat, BBOX.lonMin);
      ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y);
    }
    for (let lon = Math.ceil(BBOX.lonMin / 5) * 5; lon <= BBOX.lonMax; lon += 5) {
      const [x] = project(BBOX.latMin, lon);
      ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_H);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // trait de côte, ouvert devant les fleuves et les canaux
    this.drawCote(s, st);
    ctx.restore();
  }

  // ---------- dessin ----------
  /** Le fond vient-il des carreaux cuits d'avance ? Sur téléphone, avec les réglages d'origine, sauf de très près. */
  parCarreaux() { const L = this.LA || {}; return this.fluide && !this.sansCarreaux && this.useSprites && this.layers.relief && this.style.id === 'atlas' && this.cam.scale * this.dpr <= FIN && this.seasonMonth() >= 0 && L.fond === 0.62 && L.calques === 0.62 && (this.seasonA ?? 1) === 1 && (this.seasonYear || 'n') === 'n'; }
  /** Les photos du fond ne servent plus : la mémoire est rendue. */
  rendrePhotos() { for (const p of [...this.photos, this.photoVieux]) if (p) for (const c of [p.bas, p.haut]) { c.width = 0; c.height = 0; } this.photos = this.photoVieux = null; oublierCalques(); this.ltiles = null; }
  /** Carreaux demandés et arrivés : on redessine une fois pour tout un lot. */
  lotArrive() { if (!this._tLot) this._tLot = setTimeout(() => { this._tLot = 0; this.requestDraw(); }, 60); }
  vueMonde(marge = 0) { const c = this.cam, a = c.w * (0.5 + marge) / c.scale, b = c.h * (0.5 + marge) / c.scale; return [c.cx - a, c.cy - b, c.cx + a, c.cy + b]; }
  fondFige() { return !this.parCarreaux() && this.useSprites && this.layers.relief && this.baked && (this.fluide || this.cam.scale * this.dpr < 80); }
  dessinStrategique() { carteStrategique(this.overlayObj, this.ctx); this.overlayObj.draw(this.ctx); }
  draw() {
    const { ctx, cam, dpr, game } = this, w = cam.w, h = cam.h, s = cam.scale;
    if (this.roadVersion !== game.version || this.roadFog !== this.fogKey()) this.buildRoads();
    if (this.arret()) return;
    if (this.overlayObj?.layer === 'strategique') { this.dessinStrategique(); this.garder(); this.apprete(); return; }

    // cadre sombre autour de la carte
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(0, 0, w, h);
    calerAlpha(this, ctx);
    if (!this.LA) this.LA = { fond: 0.62, calques: 0.62, vivants: 1, scenes: 0.62, territoire: 0.62, routes: 0.62, noms: 1, lieux: 1 };
    if (this.photos && this.parCarreaux()) this.rendrePhotos();
    // repère « monde » : (x,y) en unités de carte
    const photo = this.fondFige() ? this.photoFond(s) : null;
    ctx.save(); ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w / 2 - cam.cx * s), dpr * (h / 2 - cam.cy * s)); ctx.beginPath(); ctx.rect(0, 0, WORLD_W, WORLD_H); ctx.clip();
    if (photo) this.poserPhoto(photo.bas, photo, s); else this.fondBas();
    this.pays();
    if (photo) this.poserPhoto(photo.haut, photo, s); else this.fondHaut();
    ctx.restore(); // fin du clip du cadre
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.dessusRoutes(); this.dessusLignes(); this.dessusVilles(); this.garder('sol'); this.dessusNoms(); this.dessusForces();
    this.garder(); if (this.style.vignette) this.drawVignette();
    this.apprete();
  }
  /** Couleurs des pays, sur les terres. */
  pays() {
    const { ctx, cam, dpr } = this, s = cam.scale, st = this.style, tx = cam.w / 2 - cam.cx * s, ty = cam.h / 2 - cam.cy * s, world = () => ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty);
    world(); ctx.save(); ctx.clip(this.rive(s), 'evenodd');
    if (this.layers.territory) {
      // territoires et frontières dessinés à part, puis les terres inconnues en sont retirées (rien à deviner hors de la zone explorée)
      const base = ctx, T = this.terrTmp || (this.terrTmp = document.createElement('canvas'));
      if (T.width !== base.canvas.width || T.height !== base.canvas.height) { T.width = base.canvas.width; T.height = base.canvas.height; }
      const tc = T.getContext('2d');
      tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, T.width, T.height); tc.setTransform(base.getTransform());
      {
        const ctx = tc;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.globalAlpha = Math.min(this.LA ? this.LA.territoire : 0.62, st.terrAlpha);
        ctx.drawImage(this.overlayObj ? this.overlayObj.provTint() : this.terrCanvas, 0, 0, WORLD_W, WORLD_H);
        ctx.globalAlpha = 1;
        ctx.lineJoin = 'round';
        for (const b of []) {
          const [hh, sa, l] = POLITIES[b.polity].hsl;
          ctx.setLineDash([]);
          ctx.lineWidth = 6 / s;
          ctx.strokeStyle = `hsla(${hh} ${sa}% ${l}% / 0.20)`;
          ctx.stroke(b.path);
          ctx.lineWidth = 1.8 / s;
          ctx.strokeStyle = `hsla(${hh} ${Math.min(90, sa + 8)}% ${Math.max(16, l - 22)}% / 0.75)`;
          ctx.setLineDash([8 / s, 6 / s]);
          ctx.stroke(b.path);
        }
        ctx.setLineDash([]);
      }
      const ov = this.overlayObj;
      if (ov && ov.fogOn) { tc.globalCompositeOperation = 'destination-out'; tc.imageSmoothingEnabled = true; tc.drawImage(ov.unknownMask(), 0, 0, WORLD_W, WORLD_H); tc.globalCompositeOperation = 'source-over'; }
      base.save(); base.setTransform(1, 0, 0, 1, 0, 0); if (this.parCarreaux()) base.globalCompositeOperation = 'multiply'; base.drawImage(T, 0, 0); base.restore();
    }
    ctx.restore();
  }
  avecAlpha(f, fn) { const { ctx } = this; if (f >= 0.99) { fn(); return; } ctx.save(); this._am = f; ctx.globalAlpha = 1; fn(); this._am = 1; ctx.restore(); }
  dessusRoutes() {
    const { ctx, cam, dpr } = this, s = cam.scale, tx = cam.w / 2 - cam.cx * s, ty = cam.h / 2 - cam.cy * s, world = () => ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * tx, dpr * ty), screen = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.layers.relief && !this.useSprites) { this.drawShips(); this.drawDecor(); this.drawMountains(); }
    if (this.layers.roads) this.avecAlpha(this.LA.routes / 0.62, () => { this.drawRoads(world, screen, s); this.drawBridges(world, s); });
  }
  dessusVilles() { this.drawCompass(); this.avecAlpha(this.LA.lieux, () => this.drawSites()); }
  dessusNoms() { this.drawFanions(); if (this.layers.labels) this.avecAlpha(this.LA.noms, () => this.drawSiteLabels()); }
  dessusLignes() { this.overlayObj?.dessous(this.ctx); this.drawFrame(); }
  dessusForces() { this.overlayObj?.dessus(this.ctx); }

  drawVignette() {
    const { ctx, cam } = this;
    const g = ctx.createRadialGradient(cam.w / 2, cam.h / 2, Math.min(cam.w, cam.h) * 0.35, cam.w / 2, cam.h / 2, Math.hypot(cam.w, cam.h) * 0.62);
    g.addColorStop(0, 'rgba(110,70,24,0)');
    g.addColorStop(1, `rgba(96,58,16,${this.style.vignette})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, cam.w, cam.h);
  }

  /** Lignes de rhumb : faisceaux de 32 directions partant de deux centres en mer, tracés sur l'eau. */
  drawRhumbs(s) {
    const { ctx } = this;
    const hubs = [project(14, 66), project(8, 86), project(22, 118), project(2, 60), project(34, 134)];
    ctx.lineWidth = 0.9 / s;
    ctx.lineCap = 'butt';
    hubs.forEach(([hx, hy], h) => {
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16;
        const major = i % 4 === 0;
        ctx.strokeStyle = major ? 'rgba(150,50,34,0.3)' : (i % 2 ? 'rgba(52,110,80,0.2)' : 'rgba(60,70,110,0.2)');
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx + Math.cos(a) * 150, hy + Math.sin(a) * 150);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(150,50,34,0.35)';
      ctx.lineWidth = 1.2 / s;
      ctx.beginPath(); ctx.arc(hx, hy, 1.6 + h * 0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 0.9 / s;
    });
  }

  drawDecor() {
    this.ensureVariants();
    const { ctx, cam } = this;
    const s = cam.scale;
    const thr = Math.min(clamp((s - 9) / 26, 0.12, 0.85), this.style.decorThr) * (this.useSprites ? 0.4 : 1);
    const base = clamp(s * 0.42, 5, 34) * (this.style.engraved ? 0.62 : 1);
    const y0 = cam.cy - cam.h / 2 / s - 1, y1 = cam.cy + cam.h / 2 / s + 1;
    const x0 = cam.cx - cam.w / 2 / s - 1, x1 = cam.cx + cam.w / 2 / s + 1;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 0.95 * (this.bgA || 1);
    for (let di = lowerBound(this.decor, y0); di < this.decor.length; di++) {
      const d = this.decor[di];
      if (d.y > y1) break;
      if (d.x < x0 || d.x > x1 || d.fade > thr) continue;
      let img;
      if (this.useSprites && DECOR_MAP[d.kind]) {
        const ks = DECOR_MAP[d.kind];
        img = d._img || decorImg(this.dimg, decorKey(d), d.variant * 7 + (d.x * 131 | 0));
        if (!img) continue;
      } else {
        const arr = this.sprites[d.kind];
        if (!arr) continue;
        img = arr[d.variant % arr.length];
      }
      const w = this.useSprites ? 30 * Math.pow(clamp(s / 10, 0.3, 2.0), 0.65) * d.size * (0.8 + 0.5 * ((d.variant * 53 + ((d.x * 97) | 0)) % 10) / 10) : base * d.size;
      const h = w * (img.height / img.width);
      const [sx, sy] = cam.toScreen(d.x, d.y);
      ctx.drawImage(img, sx - w / 2, sy - h * 0.92, w, h);
    }
    ctx.globalAlpha = 1;
  }

  drawShips() {
    const { ctx, cam } = this;
    const s = cam.scale;
    const w = this.useSprites ? 84 * Math.pow(clamp(s / 10, 0.3, 2.0), 0.65) : clamp(s * 1.5, 26, 78);
    ctx.globalAlpha = this.bgA || 1;
    let img = this.sprites.ship[0];
    let si = 0;
    for (const sh of this.ships) {
      si++;
      if (this.useSprites) { img = decorImg(this.dimg, SHIP_BY(sh.lat, sh.lon, si), si) || img; }
      const [sx, sy] = cam.toScreen(sh.x, sh.y);
      if (sx < -80 || sy < -80 || sx > cam.w + 80 || sy > cam.h + 80) continue;
      const ww = w * sh.size, hh = ww * (img.height / img.width);
      ctx.save();
      ctx.translate(sx, sy);
      if (sh.flip) ctx.scale(-1, 1);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.ellipse(0, hh * 0.06, ww * 0.56, hh * 0.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(img, -ww / 2, -hh * 0.85, ww, hh);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  drawCompass() {
    const { ctx, cam } = this;
    const s = cam.scale;
    const [x, y] = project(-3, 48);
    const [sx, sy] = cam.toScreen(x, y);
    const R = clamp(s * 1.9, 34, 70);
    if (sx < -R || sy < -R || sx > cam.w + R || sy > cam.h + R) return;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(70,52,30,0.75)';
    ctx.fillStyle = 'rgba(252,246,228,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.62, 0, Math.PI * 2); ctx.lineWidth = 0.9; ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const len = i % 2 === 0 ? R : R * 0.62;
      const w = i % 2 === 0 ? 0.13 : 0.08;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a + Math.PI / 2) * R * w, Math.sin(a + Math.PI / 2) * R * w);
      ctx.lineTo(0, 0);
      ctx.lineTo(Math.cos(a - Math.PI / 2) * R * w, Math.sin(a - Math.PI / 2) * R * w);
      ctx.closePath();
      ctx.fillStyle = i === 0 ? '#b4342a' : i % 2 === 0 ? '#3d2f1c' : '#a98b57';
      ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = '#3d2f1c';
    ctx.font = `700 ${Math.round(R * 0.26)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -R * 1.18);
    ctx.restore();
  }

  /** L'épaisseur et les couleurs d'un canal : celles d'une rivière moyenne. */
  traitCanaux(s, st) { const w = (1.1 + 0.2 * (2.6 + s * 0.085)) * st.river.scale; return { w: Math.max(1, w) / s, bord: 2.4 / s, rive: st.river.bank || 'rgba(246,238,214,0.8)', eau: st.river.water, px: 1 / s, lit: (nom) => { const i = this.rivers.reduce((a, r) => (r.nom === nom ? Math.max(a, r.imp) : a), 0); return Math.max(0.9, (1.1 + i * (2.6 + s * 0.085)) * st.river.scale) / s; }, teinte: ([x, y]) => { const mo = this.useSprites ? this.seasonMonth() : -1; if (mo < 0) return null; const [la, lo] = unproject(x, y); return RIVER_LOOK[riverState(la, lo, mo)][0] || null; } }; }
  /** Le rivage d'un seul tenant : il remonte les rives de chaque fleuve et de chaque canal. */
  drawCote(s, st) {
    const cm = this.cam, vue = [cm.cx - cm.w / 2 / s, cm.cy - cm.h / 2 / s, cm.cx + cm.w / 2 / s, cm.cy + cm.h / 2 / s], mo = this.useSprites ? this.seasonMonth() : -1, c = this.traitCanaux(s, st);
    const B = !this.layers.relief ? [] : [...embouchures().map((m) => { const [col, f] = RIVER_LOOK[mo >= 0 ? riverState(m.lat, m.lon, mo) : 'std'], px = (1.1 + m.imp * (2.6 + s * 0.085)) * st.river.scale; return { m, w: Math.max(0.9, px * f) / s, eau: col || st.river.water }; }), ...bouchesCanaux(this.game, c.w, c.eau)];
    dessinerCote(this.ctx, this.landPath, B, { cote: st.coast, trait: (st.coastMode === 'dots' ? 1.9 : 1.3) / s, mer: st.coastMode === 'lines' ? '#d0e3e6' : null, s, vue });
  }

  /** Tronçons d'un fleuve par état du mois (gel, crue, étiage…), un tracé par état. */
  riverParts(r, m) {
    const C = (r.byM ||= []); if (C[m]) return C[m]; const st = r.pts.map(([a, b]) => riverState(a, b, m)); for (let i = 1; i < st.length - 1; i++) if (st[i] !== st[i - 1] && st[i] !== st[i + 1]) st[i] = st[i - 1];
    if (st.every((x) => x === st[0])) return (C[m] = [[st[0], r.path]]); const P = r.pts.map(([a, b]) => project(a, b)), n = P.length, out = {}, mid = (i) => [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2];
    for (let i = 0; i < n; i++) { const p = (out[st[i]] ||= new Path2D()), a = i ? mid(i - 1) : P[0], b = i < n - 1 ? mid(i) : P[n - 1]; p.moveTo(a[0], a[1]); p.quadraticCurveTo(P[i][0], P[i][1], b[0], b[1]); }   // mêmes courbes que le tracé entier
    return (C[m] = Object.entries(out));
  }
  /** Tous les sprites de scène, placés sans chevauchement (data/placed.js). Scènes DEV : placeholder habillé hors DEV, vrai sprite en DEV, selon le mois. Fondu selon la taille à l'écran. */
  /** mois affiché : celui du jeu (-1, par défaut), un mois forcé (0 à 11) ou aucun (-2) */
  seasonMonth() { return this._mf ? this._mf.mois : this.season >= 0 ? this.season : this.season === -2 ? -1 : (this.game && this.game.month) || 0; }
  drawDevScenes(world, s) {
    if (!this.dsImgs) this.dsImgs = {};
    const mo = Math.max(0, this.seasonMonth()) + 1, cm = this.cam;
    const x0 = cm.cx - cm.w / 2 / s - 3, x1 = cm.cx + cm.w / 2 / s + 3, y0 = cm.cy - cm.h / 2 / s - 3, y1 = cm.cy + cm.h / 2 / s + 3;
    const { ctx } = this; ctx.save(); world(); ctx.imageSmoothingQuality = 'high';
    for (const [k, x, y, w, mois, nv, ph] of PLACED) {
      if (x < x0 || x > x1 || y < y0 || y > y1) continue;
      const px = s * w, a = Math.min(1, (px - 26) / 14); if (a <= 0) continue;
      let nm = k;
      if (mois) {
        if (!mois.includes(mo)) continue;
        const hv = (Math.abs(x * 7 + y * 13) | 0), ids = []; for (let q = 0; q < nv; q++) ids.push(q);
        const f0 = (q) => (q ? `${k}_${q + 1}` : k), ok = ids.filter((q) => !BORDS[f0(q)]), L = ok.length ? ok : ids;
        nm = ph;
      }
      if (this.dsImgs[nm] === undefined) { this.dsImgs[nm] = null; const i2 = new Image(); i2.onload = () => { this.dsImgs[nm] = i2; this.fondNeuf(); }; i2.src = `assets/v2/decor/${nm}.webp?v=21`; }
      const im = this.dsImgs[nm]; if (!im) continue; const h = w * im.height / im.width; ctx.globalAlpha = a * 0.62; ctx.drawImage(im, x - w / 2, y - h * 0.88, w, h);
    }
    ctx.restore();
  }

  /** Scènes marquées DEV (amazones, sirène…) : placeholder habillé quand DEV est éteint, vrai sprite sinon ; jamais les deux. Dessinées par-dessus le fond et les calques. */
  drawDevSprites(world, s) {
    if (!this.devPlace) { this.devPlace = []; this.devImgs = {}; fetch('assets/v2/dev_place.json?v=' + Date.now()).then((x) => x.json()).then((l) => { this.devPlace = l; this.fondNeuf(); }).catch(() => {}); }
    const { ctx } = this; ctx.save(); world(); ctx.globalAlpha = 0.62; ctx.imageSmoothingQuality = 'high';
    for (const [k, vi, x, y, w, anchor, pi] of this.devPlace) {
      const names = window.__dev && k === 'sirene' ? [`d_sirene_${Math.max(0, vi) + 1}`] : (() => { const ph = DEV_SWAP[k]; return ph ? ((pi | 0) > 0 ? [`d_${ph}_${pi + 1}`] : [`d_${ph}`, `d_${ph}_1`]) : []; })();
      let im = null;
      for (const nm of names) { if (this.devImgs[nm] === undefined) { this.devImgs[nm] = null; const i2 = new Image(); i2.onload = () => { this.devImgs[nm] = i2; this.fondNeuf(); }; i2.src = `assets/v2/decor/${nm}.webp?v=21`; } im = im || this.devImgs[nm]; }
      if (!im) continue; const h = w * im.height / im.width; ctx.drawImage(im, x - w / 2, y - h * anchor, w, h);
    }
    ctx.restore();
  }

  /** Un pont dessiné à chaque endroit où une route franchit un fleuve (sauf là où un lieu « pont » existe déjà). */
  drawBridges(world, s) {
    if (s < 12 || !this.roadSprites) return;
    if (!this._brs || this._brsFor !== this.roadSprites) {
      this._brsFor = this.roadSprites; const out = [], ponts = this.game.sites.filter((q) => q.kind === 'pont');
      const tot = {}; for (const q of RIVERS) if (q.name) tot[q.name] = (tot[q.name] || 0) + q.pts.length; const mxT = Math.max(...Object.values(tot));
      const riv = RIVERS.map((q) => { const p = q.pts.map(([la, lo]) => project(la, lo)); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const t of p) { x0 = Math.min(x0, t[0]); x1 = Math.max(x1, t[0]); y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1]); } return { p, x0, y0, x1, y1, imp: Math.min(1, Math.pow((tot[q.name] || 4) / mxT, 0.55) * (q.major ? 1 : 0.7)) }; });
      const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      for (const rd of this.roadSprites) {
        const done = new Set();
        for (const R of riv) {
          if (R.x1 < rd.x0 - 0.2 || R.x0 > rd.x1 + 0.2 || R.y1 < rd.y0 - 0.2 || R.y0 > rd.y1 + 0.2) continue;
          for (let i = 1; i < rd.pts.length; i++) for (let k = 1; k < R.p.length; k++) {
            const a = rd.pts[i - 1], b = rd.pts[i], c = R.p[k - 1], d = R.p[k];
            const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
            if ((d1 > 0) === (d2 > 0) || (d3 > 0) === (d4 > 0)) continue;
            const t = d3 / (d3 - d4), x = c[0] + (d[0] - c[0]) * t, y = c[1] + (d[1] - c[1]) * t, key = Math.round(x * 4) + ',' + Math.round(y * 4);
            if (done.has(key)) continue; done.add(key);
            if (rd.a.kind === 'pont' || rd.b.kind === 'pont' || ponts.some((q) => Math.hypot(q.x - x, q.y - y) < 0.8)) continue;
            { const [la, lo] = unproject(x, y); out.push({ x, y, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), imp: R.imp, ri: rd.imp, la, lo, reg: regionAt(la, lo), h: Math.abs(Math.round(x * 997 + y * 463)) % 7 }); }
          }
        }
      }
      this._brs = out;
    }
    const { ctx, cam } = this, v = [cam.cx - cam.w / 2 / s - 1, cam.cy - cam.h / 2 / s - 1, cam.cx + cam.w / 2 / s + 1, cam.cy + cam.h / 2 / s + 1];
    const mo = this.season >= 0 ? this.season : ((window.__jeu && window.__jeu.game && window.__jeu.game.month) || 0);
    const posed = [];   // images déjà posées : pas deux qui se touchent
    ctx.save(); world();
    for (const b of this._brs) {
      if (b.x < v[0] || b.x > v[2] || b.y < v[1] || b.y > v[3]) continue;
      // traversée selon la taille du fleuve, l'importance de la route et la saison (histoire : peu de ponts sur les grands fleuves)
      const w = b.reg ? weather(b.reg, b.la, mo) : { T: 15, flood: 0 };
      let type;
      if (b.imp >= 0.38) type = w.T < -6 ? 'glace' : (b.ri >= 3 && w.flood < 0.3 ? 'pontons' : 'bac');
      else if (b.imp >= 0.27) type = w.flood > 0.3 ? 'bac' : b.ri >= 2 ? 'pont' : w.T < -8 ? 'glace' : 'gue';
      else type = 'pont';
      // image de la région, une fois assez près et si elle est livrée ; sinon le dessin au trait
      const ck = s >= 20 ? crossKey(type, b.la, b.lo) : null;
      if (ck) {
        let im = this.bimgs.get(ck); if (!im) { im = new Image(); im.onload = () => this.requestDraw(); im.src = `assets/v2/buildings/${ck}_1.webp?v=12`; this.bimgs.set(ck, im); }
        const w = clamp(s * (0.3 + b.imp * 0.4), 11, 36); if (im.complete && im.naturalWidth && !posed.some((q) => Math.abs(q.x - b.x) * s < w * 1.15 && Math.abs(q.y - b.y) * s < w * 0.8)) { posed.push(b); const h = w * im.naturalHeight / im.naturalWidth; ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1 / s, 1 / s); ctx.globalAlpha = 0.95; ctx.drawImage(this.softImg(ck, im, w), -w / 2, -h * 0.62, w, h); ctx.restore(); continue; }
      }
      const rw = (1.1 + b.imp * (2.6 + s * 0.085)) / s, L = Math.max(0.16, rw * 2.1 + 0.08), W = 0.09;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.ang); ctx.globalAlpha = 0.95; ctx.lineWidth = 1.3 / s; ctx.strokeStyle = '#4b3a22'; ctx.fillStyle = '#e4d6b2';
      if (type === 'pont' || type === 'pontons') {
        if (type === 'pont') { ctx.beginPath(); ctx.rect(-L / 2, -W / 2, L, W); ctx.fill(); ctx.stroke(); }
        else { const n = Math.max(4, Math.round(L / 0.06)); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; ctx.beginPath(); ctx.ellipse(x, 0, L / n * 0.42, W * 0.75, 0, 0, 6.283); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-L / 2, -W / 2 - 0.012); ctx.lineTo(L / 2, -W / 2 - 0.012); ctx.moveTo(-L / 2, W / 2 + 0.012); ctx.lineTo(L / 2, W / 2 + 0.012); ctx.stroke();
      } else if (type === 'gue') {   // gué : pierres alignées en travers du lit
        ctx.fillStyle = '#c9b88e'; const n = Math.max(5, Math.round(L / 0.05)); for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n; ctx.beginPath(); ctx.ellipse(x, ((i % 2) - 0.5) * 0.02, 0.02, 0.014, 0, 0, 6.283); ctx.fill(); ctx.stroke(); }
      } else if (type === 'bac') {   // bac : une barque posée sur le fleuve, amarrée en travers
        const off = (b.h - 3) * 0.02; ctx.translate(off, 0); ctx.rotate(1.2); ctx.scale(1.7, 1.7); ctx.fillStyle = '#b79a62'; ctx.lineWidth = 1.1 / s / 1.7;
        ctx.beginPath(); ctx.moveTo(-0.08, 0); ctx.quadraticCurveTo(0, 0.045, 0.08, 0); ctx.quadraticCurveTo(0, -0.012, -0.08, 0); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0.004); ctx.lineTo(0, -0.07); ctx.moveTo(0, -0.07); ctx.lineTo(0.04, -0.04); ctx.lineTo(0, -0.02); ctx.stroke();
      } else {   // glace : bande blanche craquelée
        ctx.globalAlpha = 0.8; ctx.fillStyle = '#f3f7fb'; ctx.beginPath(); ctx.rect(-L / 2, -W * 0.7, L, W * 1.4); ctx.fill(); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#8fa3b8';
        ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(-L * 0.15, -0.01); ctx.lineTo(L * 0.1, 0.012); ctx.lineTo(L / 2, 0); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /** Les routes de terre au trait, comme sur les vieilles cartes : le niveau se lit à la forme (pointillé, tireté, trait plein, double trait, double trait large). */
  tracerRoutes(s, vis) {
    const { ctx, game } = this, cle = `${this.voieKey()}|${this.fogKey()}|${game.roadVer}|${game.sites.length}`;
    if (this._trK !== cle) {
      this._trK = cle; this._tr = []; const S = game.sites, G = new Map();
      for (const rd of game.roads) {
        if (rd.kind !== 'land') continue; const a = S[rd.a], b = S[rd.b]; if (a.kind === 'mer' || b.kind === 'mer' || !this.routeVue(rd)) continue; const pts = roadPoints(rd, a, b); if (pts.length < 2) continue;
        // par niveau, par importance des lieux desservis, et par grands carrés : on ne trace que ce qui est à l'écran
        const l = game.roadAt?.(rd.a, rd.b)?.l ?? 1, d = Math.max(siteLevel(a), siteLevel(b)), i = Math.floor(pts[0][0] / 16), j = Math.floor(pts[0][1] / 16), k = `${l}|${d}|${i}|${j}`; let g = G.get(k); if (!g) { g = { l, d, p: new Path2D(), x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }; G.set(k, g); this._tr.push(g); }
        pts.forEach(([x, y], n) => { if (n) g.p.lineTo(x, y); else g.p.moveTo(x, y); if (x < g.x0) g.x0 = x; if (x > g.x1) g.x1 = x; if (y < g.y0) g.y0 = y; if (y > g.y1) g.y1 = y; });
      }
      this._tr.sort((a, b) => a.l - b.l);
    }
    const v = this.vueMonde(), V = this._tr.filter((g) => g.x1 > v[0] && g.x0 < v[2] && g.y1 > v[1] && g.y0 < v[3]), z = clamp(s / REF, 0.42, 2.4) * (this.routeK || 1) / s, a0 = ctx.globalAlpha, net = this.routeA ?? 1;
    ctx.save(); ctx.lineJoin = 'round';
    const passe = (l0, l1, larg, col, tiret, bout = 'round') => { ctx.lineWidth = larg * z; ctx.strokeStyle = col; ctx.lineCap = bout; ctx.setLineDash(tiret ? tiret.map((x) => x * z) : []); for (const g of V) if (g.l >= l0 && g.l <= l1) { const loin = g.d > vis; if (loin && g.l < 2 && s < 14) continue; ctx.globalAlpha = a0 * net * (loin ? 0.45 : 1); ctx.stroke(g.p); } };
    // un voile clair détache le trait du relief, puis l'encre, puis le cœur clair des grandes routes
    passe(0, 1, 4.6, 'rgba(255,248,226,.6)'); passe(2, 2, 6, 'rgba(255,248,226,.7)'); passe(3, 3, 8.4, 'rgba(255,248,226,.65)'); passe(4, 4, 10, 'rgba(255,248,226,.65)');
    passe(0, 0, 2, '#4a2d16', [0.1, 5]); passe(1, 1, 2, '#4a2d16', [7, 5], 'butt'); passe(2, 2, 2.8, '#4a2d16');
    passe(3, 3, 5, '#3a2110'); passe(4, 4, 6.6, '#3a2110'); passe(3, 3, 2.6, '#f7e7b9'); passe(4, 4, 3.8, '#f0b93e');
    ctx.restore();
  }
  drawRoads(world, screen, s) {
    const { ctx } = this;
    const vis = visibleLevel(s);
    world();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const base = clamp(1.1 + s * 0.012, 1.3, 2.6) * (this.style.roadScale || 1);
    if (this.routeV !== 'dessin') { this.tracerRoutes(s, vis); world(); } else {
    // liseré clair pour détacher le chemin du papier (routes en sprites : déjà cuites dans le fond)
    if (this.useSprites && !this._rtl) { this._rtl = true; this.loadRoadTex().then(() => { this.roadSprites = null; this.roadSide = null; this.requestDraw(); }).catch(() => {}); }
    const T = this.roadTex, tex = this.useSprites && T && s >= 9;
    if (tex) {
      { const k = this.voieKey(); if (k !== this._vkey) { this._vkey = k; this.roadSprites = null; this.roadSide = null; } }
      if (!this.roadSprites) { this.roadSprites = buildRoadSprites(this.game, T, (r) => this.routeVue(r)); let hq = 7; for (const q of this.roadSprites) hq = (Math.imul(hq, 31) + q.ri * 8 + q.lv) | 0; this._rsig = hq; }
// routes rendues une fois par tuile, puis réutilisées ; secondaires pâlies à 30 %
      this._rvis = vis; const minor = (q) => !q.hid && !q.big && q.lv < 3 && Math.max(siteLevel(q.a), siteLevel(q.b)) > this._rvis;
      if (!this.tcRoad) this.tcRoad = new TileCache((c, x, y, S, K) => {
        const v = [x, y, x + S, y + S], z = K / this.dpr, w = (this.roadW ?? 0.1) * (surPC() ? Math.min(1, 150 / z) : 1);   // de très près, les routes ne s'élargissent plus
        drawRoadSprites(c, this.roadSprites, z, w, v, (q) => (minor(q) ? 1 : 0));
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(0, 0, 512, 512); c.restore();
        drawRoadSprites(c, this.roadSprites, z, w, v, (q) => (minor(q) ? 0 : 1));
      });
      this.tcRoad.draw(ctx, this.tileView(s), `${this._rsig}|${this._vkey}|${vis}|${this.roadW ?? 0.1}`, 0.62, null, () => { if (!this.enFab) this.redessine(); });   // même pâlissement (0,62) que le fond
      world();
    }
    if (tex && s >= 26 && !this.fluide) {   // les petits décors du bord des routes coûtent cher sur téléphone
      if (!this.rsImgs) { this.rsImgs = {}; fetch('assets/v2/roadside/manifest.json').then((x) => x.json()).then((man) => Promise.all(man.map((n) => new Promise((res) => { const im = new Image(); im.onload = () => { this.rsImgs[n] = im; res(); }; im.onerror = res; im.src = `assets/v2/roadside/${n}.webp?v=3`; })))).then(() => { this.roadSide = null; this.requestDraw(); }).catch(() => {}); }
      if (!this.roadSide && Object.keys(this.rsImgs).length) this.roadSide = buildRoadside(this.roadSprites, new Set(Object.keys(this.rsImgs)));
      if (this.roadSide) {
        const cm = this.cam, v = [cm.cx - cm.w / 2 / s - 1, cm.cy - cm.h / 2 / s - 1, cm.cx + cm.w / 2 / s + 1, cm.cy + cm.h / 2 / s + 1];
        drawRoadside(ctx, this.roadSide, this.rsImgs, v, this.roadDecoW ?? 1, 0.62);
      }
    }
    for (const g of (tex ? [] : this.roadGroups)) {
      if (g.lvl > vis) continue;
      ctx.lineWidth = (base + 1.8) / s;
      ctx.strokeStyle = 'rgba(250,244,225,0.7)';
      ctx.stroke(g.path);
    }
    for (const g of (tex ? [] : this.roadGroups)) {
      const faded = g.lvl > vis;
      ctx.globalAlpha = faded ? 0.28 : 1;
      ctx.lineWidth = (faded ? base * 0.6 : base) / s;
      ctx.strokeStyle = g.color === '-' ? 'rgba(112,86,52,0.85)' : this.darker(g.color);
      ctx.stroke(g.path);
    }
    }
    ctx.globalAlpha = 1;
    // routes maritimes
    ctx.lineWidth = clamp(1 + s * 0.01, 1.2, 2.2) / s;
    ctx.strokeStyle = 'rgba(40,90,150,0.7)';
    ctx.setLineDash([6 / s, 5 / s]);
    for (const g of this.seaGroups) {
      ctx.globalAlpha = g.lvl > vis ? 0.18 : 1;
      ctx.stroke(g.path);
    }
    ctx.globalAlpha = 1;
    // traversées d'un bassin à l'autre : trait plein sombre, longs tirets
    if (this.oceanPath) {
      ctx.lineWidth = clamp(1.9 + s * 0.012, 2.1, 3.4) / s;
      ctx.strokeStyle = 'rgba(16,46,112,0.92)';
      ctx.setLineDash([12 / s, 5 / s]);
      ctx.stroke(this.oceanPath);
    }
    // grandes routes de mer : à chacune son encre et son trait
    ctx.lineCap = 'butt'; for (const g of this.voieSea()) { const w = clamp(2 + s * 0.012, 2.2, 3.4); ctx.lineWidth = (w + 1.6) / s; ctx.setLineDash([]); ctx.strokeStyle = 'rgba(247,238,212,0.55)'; ctx.stroke(g.path); ctx.lineWidth = w / s; ctx.strokeStyle = g.col; ctx.setLineDash(g.dash.map((d) => d / s)); ctx.stroke(g.path); }
    ctx.lineCap = 'round';
    ctx.setLineDash([]);
    screen();
  }

  voieKey() { let k = `${this.game.roadVer || 0}|${this.game.roads.length}|`; for (const v of Object.values(this.game.voies || {})) if (!v.off && !v.left) k += `${v.id}:${v.tex || ''}:${v.ink ?? ''},`; return k; }
  /** Tracés en mer des grandes routes vivantes que le joueur connaît. */
  voieSea() {
    const g = this.game, k = `${this.voieKey()}|${this.fogKey()}`; if (this._vs && this._vsk === k && this._vsg === g) return this._vs; this._vsk = k; this._vsg = g; const n = g.sites.length;
    if (this._seaR?.r !== g.roads) { const m = new Map(); for (const r of g.roads) if (r.kind !== 'land' && r.path) { m.set(`${r.a}|${r.b}`, r); m.set(`${r.b}|${r.a}`, r); } this._seaR = { r: g.roads, m }; }
    return (this._vs = Object.values(g.voies || {}).filter((v) => !v.off && !v.left && v.ink != null).map((v) => { const path = new Path2D(); for (let i = 1; i < v.path.length; i++) { const a = v.path[i - 1], b = v.path[i]; if (a < n || b < n) continue; const r = this._seaR.m.get(`${a % n}|${b % n}`); if (r && (this.siteShown(g.sites[r.a]) || this.siteShown(g.sites[r.b]))) seaCurve(path, r.path); } return { path, col: SEA_INKS[v.ink % SEA_INKS.length], dash: SEA_DASH[v.ink % SEA_DASH.length] }; }));
  }

  darker(polity) {
    const [h, sa, l] = POLITIES[polity].hsl;
    return `hsl(${h} ${sa}% ${Math.max(18, l - 12)}%)`;
  }

  drawMountains() {
    this.ensureVariants();
    const { ctx, cam } = this;
    const s = cam.scale;
    const unit = clamp(s * 0.3, 3.4, 17);
    const pad = 30;
    const ms = this.mountains;
    const y0 = cam.cy - (cam.h / 2 + pad) / s;
    const y1 = cam.cy + (cam.h / 2 + pad) / s;
    let thin = s < 4 ? 8 : s < 6 ? 5 : s < 8 ? 3 : s < 11 ? 2 : 1;
    if (this.useSprites) thin = Math.max(3, thin * 3);
    ctx.globalAlpha = this.bgA || 1; // en vue d'ensemble on n'en dessine qu'une partie
    for (let i = lowerBound(ms, y0); i < ms.length; i++) {
      const m = ms[i];
      if (m.y > y1) break;
      if (thin > 1 && i % thin) continue;
      const [sx, sy] = cam.toScreen(m.x, m.y);
      if (sx < -pad || sx > cam.w + pad) continue;
      if (this.useSprites) {
        const img = m._img || decorImg(this.dimg, mountKey(m, i), i);
        if (img) {
          const w = 38 * Math.pow(clamp(s / 10, 0.3, 2.0), 0.65) * m.s * (0.85 + 0.3 * ((i * 29) % 10) / 10), h = w * (img.height / img.width);
          ctx.drawImage(img, sx - w / 2, sy - h * 0.9, w, h);
          continue;
        }
      }
      if (this.style.engraved) drawHill(ctx, sx, sy, unit * m.s * 1.45, m.snow);
      else drawMountain(ctx, sx, sy, unit * m.s, m.snow);
    }
    ctx.globalAlpha = 1;
  }

  drawSpaced(text, x, y, spacing) {
    const { ctx } = this;
    const widths = [...text].map((ch) => ctx.measureText(ch).width + spacing);
    const total = widths.reduce((a, b) => a + b, 0) - spacing;
    let cx = x - total / 2;
    [...text].forEach((ch, i) => {
      ctx.fillText(ch, cx, y);
      cx += widths[i];
    });
  }


  sceneSize(site) { return this.spriteW(site) * 1.3; }

  sceneKey(site) {
    const b = site.building;
    if (site.kind === 'pont') return b === 'none' ? 'pont' : b;
    if (site.kind !== 'ville' && (b === 'none' || b === 'rural1' || b === 'rural2')) return site.kind;
    return b;
  }

  /** Largeur (px écran) du sprite d'un lieu : suit le zoom, l'importance (tier) et le curseur de taille. */
  /** Largeur d'un lieu : elle grandit avec le fond ; vue de loin, elle rapetisse moins vite que lui, pour que la ville se reconnaisse. */
  spriteW(site) { const k = this.cam.scale / REF; return LIEU[rangLieu(site)].w * grandeur(site) * (this.citySize || 1) * (k < 1 ? k ** 0.45 : k); }
  /** Rayon de la pastille au drapeau : la même de près ; de loin, un petit insigne au coin de la ville. */
  fanionR(site) { return LIEU[rangLieu(site)].f * Math.min(1, grandeur(site)) * (this.fanionK || 1) * clamp(this.cam.scale / REF, 0.5, 1); }
  /** Les fanions, au coin des villes, les plus importantes par-dessus ; ils ne grossissent pas avec la carte. */
  drawFanions() {
    const { ctx, cam } = this, L = this.lieuxVus(); this.vus = new Set(L.map((s) => s.index)); if (!this.enFab) this.aVoir = this.vus;
    for (const s of L.sort((a, b) => rangLieu(b) - rangLieu(a) || a.y - b.y)) { if (s.kind === 'mer' || carNu(s)) continue; const [x, y] = cam.toScreen(s.x, s.y), w = this.spriteW(s), f = this.fanionR(s), k = Math.max(f, w * 0.46 - f * 0.25); ctx.drawImage(flagDisc(s.owner, s.owner ? POLITIES[s.owner].css : NEUTRAL), x + k - f, y - f, f * 2, f * 2); }
  }
  /** Les noms suivent aussi la carte, sans devenir illisibles de loin ni énormes de près. */
  nomPx(site) { return LIEU[rangLieu(site)].n * (petitLieu(site) ? 0.88 : 1) * (this.nameSize || 1) * clamp(this.cam.scale / REF, 0.76, 1.9); }
  markerSize(site) { return this.spriteW(site) * 0.5; }
  /** De loin, les lieux qui se marcheraient dessus : les plus importants restent, les autres attendent qu'on s'approche. Calculé par palier de zoom, pour toute la carte : rien ne clignote quand on la déplace. */
  serres() {
    const { cam, game: g } = this, z = cam.scale; if (z >= 175) return null;
    const pal = Math.round(Math.log2(z) * 5), cle = `${pal}|${g.sites.length}|${g.t}|${this.fogKey()}|${this.citySize || 1}`; if (this._ser?.cle === cle && this._ser.g === g) return this._ser.X;
    const e = 2 ** (pal / 5), t0 = clamp((180 - e) / 70, 0, 1), vis = visibleLevel(z), X = new Set(), G = new Map(), cap = new Set(Object.values(g.polities).filter((p) => p.alive).map((p) => p.capital)), L = [], k0 = z / e;
    const prio = (s) => (cap.has(s.index) ? 0 : s.kind === 'ville' ? Math.min(4, s.tier || 4) : s.ft ? 5 : s.kind === 'pont' ? (s.lv.def > 0 ? 6 : s.car ? 9 : 8) : g.vierge(s) ? 10 : 7);
    for (const s of g.sites) if (s.kind !== 'mer' && siteLevel(s) <= vis && !carNu(s) && this.siteShown(s)) L.push([prio(s), s]);
    L.sort((a, b) => a[0] - b[0] || (b[1].owner === g.player) - (a[1].owner === g.player) || a[1].index - b[1].index);
    for (const [p, s] of L) {
      const w = this.spriteW(s) * k0, x = s.x * e, y = s.y * e, cx = Math.floor(x / 60), cy = Math.floor(y / 60), t = t0 * (p <= 1 ? 0.3 : p <= 4 ? 0.62 : 0.95); let cache = false;
      for (let i = cx - 1; i <= cx + 1 && !cache; i++) for (let j = cy - 1; j <= cy + 1 && !cache; j++) for (const q of G.get(`${i},${j}`) || []) if (Math.abs(q.x - x) < (q.w + w) * 0.5 * t && Math.abs(q.y - y) < (q.w + w) * 0.42 * t) { cache = true; break; }
      if (cache) { X.add(s.index); continue; } const c = `${cx},${cy}`; if (!G.has(c)) G.set(c, []); G.get(c).push({ x, y, w });
    }
    this._ser = { cle, g, X }; return X;
  }
  /** Les lieux à dessiner dans la vue : plus on s'approche, plus il y en a. */
  lieuxVus() {
    const { cam, game } = this, vis = visibleLevel(cam.scale), L = [], sel = game.selected, X = this.serres();
    for (const s of game.sites) { if (((siteLevel(s) > vis || X?.has(s.index) || (cam.scale < 45 && carNu(s))) && sel !== s.index) || !this.siteShown(s)) continue; const [x, y] = cam.toScreen(s.x, s.y), m = 40 + this.spriteW(s); if (x < -m || y < -m || x > cam.w + m || y > cam.h + m) continue; L.push(s); }
    return L;
  }
  drawSites() {
    const { ctx, cam, game } = this;
    const vus = this.lieuxVus();
    for (const site of vus.sort((a, b) => a.y - b.y)) {
      const [sx, sy] = cam.toScreen(site.x, site.y);
      if (site.kind === 'mer') {
        ctx.save(); ctx.translate(sx, sy);
        ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(235,243,246,0.9)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(16,46,112,0.95)'; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -6.5); ctx.lineTo(0, 6.5); ctx.moveTo(-6.5, 0); ctx.lineTo(6.5, 0); ctx.stroke();
        ctx.restore();
        continue;
      }
      const color = site.owner ? POLITIES[site.owner].css : NEUTRAL;
      const rural = site.kind !== 'ville';
      if (carNu(site)) { ctx.save(); ctx.beginPath(); ctx.arc(sx, sy, game.selected === site.index ? 6 : 4, 0, 7); ctx.fillStyle = 'rgba(222,200,150,0.95)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#4a3218'; ctx.stroke(); ctx.restore(); continue; }   // simple carrefour
      if (game.vierge(site)) {
        if (this.cam.scale < 18 && game.selected !== site.index) continue;   // terre vierge : une simple borne ; plus claire quand on y travaille
        const w = Math.max(3.5, this.spriteW(site) * 0.13), sel = game.selected === site.index; ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.PI / 4); ctx.lineWidth = sel ? 3 : 1.5; ctx.fillStyle = site.mv ? 'rgba(255,214,110,0.95)' : site.gis ? 'rgba(190,176,158,0.9)' : ['rgba(222,200,150,0.9)', 'rgba(196,196,128,0.9)', 'rgba(140,176,96,0.9)', 'rgba(84,150,70,0.95)'][game.fertilite(site)]; ctx.strokeStyle = sel ? '#fff' : 'rgba(40,30,16,0.8)'; ctx.fillRect(-w, -w, 2 * w, 2 * w); ctx.strokeRect(-w, -w, 2 * w, 2 * w); ctx.restore(); continue;
      }
      const selected = game.selected === site.index;

      const bk = carteKey(site);
      if (bk) {
        let im = this.bimgs.get(bk);
        if (!im) { im = new Image(); im.onload = () => this.requestDraw(); im.src = `assets/v2/buildings/${bk}_1.webp?v=12`; this.bimgs.set(bk, im); }
        if (im.complete && im.naturalWidth) {
          const w = this.spriteW(site), h = w * im.naturalHeight / im.naturalWidth;
          ctx.save(); ctx.translate(sx, sy);
          if (selected) { ctx.beginPath(); ctx.ellipse(0, 0, w * 0.55, w * 0.22, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1b1a17'; ctx.stroke(); }
          { const [E, z] = this.detache(bk, im, w, h, color); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(E, -E.width / 2 / z, -h * 0.86 - (E.height / z - h) / 2, E.width / z, E.height / z); }
          { const lvN = site.kind === 'pont' ? 0 : site.kind === 'ville' ? site.lv.urb : site.lv.res; if (lvN > 0 && w >= 32) drawLevelBadge(ctx, lvN, -w / 2, -h * 0.86, w, h); }
          ctx.restore();
          continue;
        }
      }
      {
        const S = this.sceneSize(site);
        ctx.save();
        ctx.translate(sx, sy);
        if (selected) {
          ctx.beginPath(); ctx.ellipse(0, S * 0.3, S * 0.66, S * 0.26, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
          ctx.lineWidth = 2; ctx.strokeStyle = '#1b1a17'; ctx.stroke();
        }
        const empty = site.building === 'none';
        ctx.globalAlpha = rural && empty ? 0.72 : 1;
        const level = site.building === 'rural2' ? 2 : 1;
        if (this.style.engraved) {
          drawEngravedScene(ctx, this.sceneKey(site), S, level, site.index + 1);
          ctx.globalAlpha = 1;
          drawPennant(ctx, site.owner, S * 0.36, S * 0.06, S * 0.34, color);
        } else {
          drawScene(ctx, this.sceneKey(site), S, color, level);
          ctx.globalAlpha = 1;
          drawPennant(ctx, site.owner, S * 0.34, S * 0.04, S * 0.5, color);
        }
        ctx.restore();
        continue;
      }
    }
  }

  /**
   * Le dessin d'un lieu, préparé pour quelques tailles, avec ce qui le détache de la carte (this.relief : ombre, halo, socle, liseré ou rien ; this.reliefK : intensité).
   * coul : la couleur du maître, pour le liseré. Renvoie l'image, son échelle et sa marge.
   */
  detache(key, im, w, h, coul) {
    const z = this.dpr || 1, st = (!this.reliefV || this.reliefV === 'ombre') && aPlat(key) ? 'plat' : this.reliefV || 'ombre', K = this.reliefK ?? 1, M = this._encre ||= new Map(), W = Math.min(900, Math.round(2 ** (Math.ceil(Math.log2(Math.max(8, w * z)) * 2) / 2))), f = W / w, k = `${key}|${W}|${st}|${K}|${st === 'lisere' ? coul : ''}`; let c = M.get(k); if (c) return [c, f];
    const H = Math.round(h * f), p = Math.ceil(W * 0.45) + 2, s = this.softImg(key, im, W / z); c = document.createElement('canvas'); c.width = W + 2 * p; c.height = H + 2 * p; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high';
    // une silhouette unie du dessin, floutée ou décalée
    const forme = (col) => { const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const x = t.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, p, p, W, H); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, t.width, t.height); return t; };
    // le flou passe par l'ombre portée du canevas (Safari n'a pas de filtre) : la forme est dessinée hors champ, seule son ombre tombe ici
    const flou = (col, r, dx, dy, fois = 1) => { q.save(); q.shadowColor = col; q.shadowBlur = r; q.shadowOffsetX = c.width * 2 + dx; q.shadowOffsetY = dy; for (let i = 0; i < fois; i++) q.drawImage(s, p - c.width * 2, p, W, H); q.restore(); };
    if (st === 'ombre') { const a = Math.min(1, 0.55 * K); flou(`rgba(24,12,4,${a})`, W * 0.2, W * 0.05, W * 0.06, K > 1 ? 2 : 1); flou(`rgba(24,12,4,${Math.min(1, 0.7 * K)})`, W * 0.07, W * 0.05, W * 0.05); }
    else if (st === 'halo') { flou(`rgba(255,248,226,${Math.min(1, 0.9 * K)})`, W * 0.22, 0, 0, Math.max(1, Math.round(2 * K))); flou(`rgba(255,250,236,${Math.min(1, K)})`, W * 0.07, 0, 0, 2); }
    else if (st === 'socle') { const cx = p + W / 2, cy = p + H * 0.84, rx = W * 0.56, ry = W * 0.24, g = q.createRadialGradient(0, 0, 0, 0, 0, 1); q.save(); q.globalAlpha = Math.min(1, K); q.translate(cx, cy); q.scale(rx * 1.35, ry * 1.5); g.addColorStop(0.55, 'rgba(24,12,4,.55)'); g.addColorStop(1, 'rgba(24,12,4,0)'); q.fillStyle = g; q.beginPath(); q.arc(0, 0.12, 1, 0, 7); q.fill(); q.restore(); q.save(); q.globalAlpha = Math.min(1, K); q.beginPath(); q.ellipse(cx, cy, rx, ry, 0, 0, 7); q.fillStyle = '#f3e4bd'; q.fill(); q.lineWidth = Math.max(1, W * 0.035); q.strokeStyle = '#4a2f17'; q.stroke(); q.restore(); }
    else if (st === 'lisere') { const e = Math.max(1, W * 0.045 * K); for (const [d, col] of [[e * 1.55, 'rgba(255,250,236,.95)'], [e, coul]]) { const t = forme(col), n = Math.max(14, Math.ceil(d * 5)); for (let i = 0; i < n; i++) q.drawImage(t, Math.cos(i * 2 * Math.PI / n) * d, Math.sin(i * 2 * Math.PI / n) * d); } }
    q.drawImage(s, p, p, W, H); if (M.size > 300) M.clear(); M.set(k, c); return [c, f];
  }

  /** Le sprite d'un lieu, réduit par étapes : couleurs d'origine, sans crénelage. */
  softImg(key, im, wpx = 9999) {
    this._soft = this._soft || new Map();
    let mips = this._soft.get(key);
    if (!mips) {
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const x = c.getContext('2d');
      x.drawImage(im, 0, 0);
      mips = [c];
      // pyramide : réduction par moitiés successives (évite le crénelage d'une forte réduction directe)
      while (mips[mips.length - 1].width > 40) {
        const prev = mips[mips.length - 1], n = document.createElement('canvas');
        n.width = Math.max(1, prev.width >> 1); n.height = Math.max(1, prev.height >> 1);
        const q = n.getContext('2d'); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(prev, 0, 0, n.width, n.height);
        mips.push(n);
      }
      this._soft.set(key, mips);
    }
    const t = wpx * (this.dpr || 1);
    let best = mips[0];
    for (const m of mips) if (m.width >= t) best = m; else break;
    return best;
  }

  drawSiteLabels() {
    const { ctx, cam, game } = this;
    const s = cam.scale;
    const topo = this.topo || (this.topo = new Toponymes(this)), boxes = topo.before();
    const candidates = [];
    const vis = visibleLevel(s);
    for (const site of game.sites) {
      const rank = BUILDINGS[site.building].rank;
      const rural = site.kind !== 'ville';
      const selected = game.selected === site.index;
      if (this.vus && !this.vus.has(site.index) && !selected) continue;
      if (!this.siteShown(site) || (carNu(site) && this.game.selected !== site.index)) continue;
      let priority;
      if (site.kind === 'mer') { if (!selected) continue; }
      if (selected) priority = 100;
      else if (site.owner && game.polities?.[site.owner]?.capital === site.index) priority = 70;
      else if (site.kind === 'pont') priority = s >= (site.ft ? 180 : site.car ? 245 : 215) ? (site.ft ? 4 : 0) + rank * 0.1 : -1;   // leur nom seulement de tout près : forts, puis ponts, puis carrefours (un téléphone va jusqu'à 280)
      else if (rural) priority = s >= 180 ? 1 + rank : -1;
      else if (site.tier === 1 || rank >= 3) priority = 50 + rank;
      else if (site.tier === 2 || rank === 2) priority = s >= 16 ? 30 + rank : -1;
      else priority = s >= 30 ? 10 + rank : -1;
      if (priority < 0) continue;
      const [sx, sy] = cam.toScreen(site.x, site.y);
      if (sx < -60 || sy < -30 || sx > cam.w + 60 || sy > cam.h + 30) continue;
      candidates.push({ site, sx, sy, priority });
    }
    candidates.sort((a, b) => b.priority - a.priority);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    // ce que les noms des villages ne doivent pas recouvrir : les lieux dessinés à l'écran
    const DESS = []; for (const i of this.vus || []) { const q = game.sites[i]; if (q.kind === 'mer' || carNu(q)) continue; const [x, y] = cam.toScreen(q.x, q.y), w = this.spriteW(q); DESS.push([i, x - w * 0.46, y - w * 0.58, x + w * 0.46, y + w * 0.08]); }
    for (const c of candidates) {
      const size = this.nomPx(c.site);
      const bold = c.priority >= 50;
      const L = this.style.label;
      const cf = CULT_FONT[c.site.culture];
      ctx.font = `${L.italic && !cf ? 'italic ' : ''}${bold ? '700' : '500'} ${size + (cf ? 1 : 0)}px ${cf ? `"${cf}", ` : ''}${L.font}`;
      const text = c.site.name;
      const tw = ctx.measureText(text).width;
      const spr = !!this.bimgs.get(carteKey(c.site))?.complete;
      const cap = c.site.owner && game.polities && game.polities[c.site.owner]?.capital === c.site.index, prod = c.site.kind !== 'ville' && c.site.kind !== 'pont' && s >= 30;
      const r = game.vierge(c.site) ? Math.max(3.5, this.spriteW(c.site) * 0.13) * 1.45 : spr ? Math.max(this.spriteW(c.site) * 0.12, this.fanionR(c.site) * 0.75) : this.markerSize(c.site);
      const x = c.sx;
      const y = c.sy + r + (spr ? 1 : 3);
      const box = [x - tw / 2 - 2, y - 1, x + tw / 2 + 2, y + size + (prod ? size : 0) + 2];
      if (c.priority < 100 && boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) continue;
      if (c.priority < 100 && petitLieu(c.site) && !cap && DESS.some((b) => b[0] !== c.site.index && box[0] < b[3] && box[2] > b[1] && box[1] < b[4] && box[3] > b[2])) continue;
      boxes.push(box);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = L.halo;
      ctx.strokeText(text, x, y);
      ctx.fillStyle = bold ? L.major : L.color;
      ctx.fillText(text, x, y);
      if (cap) { const X = x - tw / 2 - 8, Y = y + size / 2; ctx.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? 2.6 : 6, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(X + q * Math.cos(a), Y + q * Math.sin(a)); } ctx.closePath(); ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = topo.color(c.site.owner, 40); ctx.fill(); }
      if (prod) {
        const txt = game.regle >= 2 ? (game.vierge(c.site) ? (c.site.gis ? 'à explorer' : c.site.kind === 'foret' ? 'forêt vierge' : 'terre vierge') : RESOURCES[c.site.res]?.name || '') : c.site.spec ? SPECIALTIES[c.site.spec].name : KINDS[c.site.kind].name;
        ctx.font = `italic 500 ${size - 1.5}px Georgia, 'Times New Roman', serif`;
        ctx.lineWidth = 3;
        ctx.strokeText(txt, x, y + size + 1);
        ctx.fillStyle = '#6b5a3c';
        ctx.fillText(txt, x, y + size + 1);
      }
    }
    topo.after();
    // les marqueurs eux-mêmes bloquent les noms voisins : on les ajoute après coup, ce qui reste volontairement léger
  }

  drawFrame() {
    const { ctx, cam } = this;
    const [x0, y0] = cam.toScreen(0, 0);
    const [x1, y1] = cam.toScreen(WORLD_W, WORLD_H);
    ctx.lineWidth = 3;
    ctx.strokeStyle = this.style.frame;
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#6d5530';
    ctx.strokeRect(x0 - 4, y0 - 4, x1 - x0 + 8, y1 - y0 + 8);

    // graduations en degrés sur le cadre
    ctx.font = '10px Georgia, serif';
    ctx.fillStyle = '#d6b66a';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (let lat = Math.ceil(BBOX.latMin / 5) * 5; lat <= BBOX.latMax; lat += 5) {
      const [, y] = project(lat, BBOX.lonMin);
      const [, sy] = cam.toScreen(0, y);
      if (sy > 8 && sy < cam.h - 8 && x0 > 28) ctx.fillText(`${lat}°N`, x0 - 8, sy);
    }
    ctx.textAlign = 'center';
    for (let lon = Math.ceil(BBOX.lonMin / 5) * 5; lon <= BBOX.lonMax; lon += 5) {
      const [x] = project(BBOX.latMin, lon);
      const [sx] = cam.toScreen(x, 0);
      if (sx > 20 && sx < cam.w - 20 && y0 > 14) ctx.fillText(`${lon}°E`, sx, y0 - 10);
    }
  }

  /** Lieu le plus proche d'un point de l'écran (dans un rayon de pointage confortable). */
  pick(sx, sy) {
    let best = null;
    let bestD = Infinity;
    const vis = visibleLevel(this.cam.scale);
    const strat = this.overlayObj?.layer === 'strategique';   // vue stratégique : toutes vos villes se touchent
    for (const site of this.game.sites) {
      if (this.game.cachee(site) || !this.connu(site) || (strat && carNu(site))) continue;   // ce qui ne se voit pas ne se touche pas
      if (strat ? siteLevel(site) > vis && site.owner !== this.game.player : this.aVoir && !this.aVoir.has(site.index)) continue;
      const [px, py] = this.cam.toScreen(site.x, site.y);
      const d = Math.hypot(px - sx, py - sy);
      const reach = Math.max(18, this.markerSize(site) + 8);
      if (d <= reach && d < bestD) { best = site; bestD = d; }
    }
    return best;
  }
}
Object.assign(MapRenderer.prototype, GLISSE);
