import { dessinerCanaux } from './canaux_trait.js';
import { pointsRoute, pointsAVenir } from './traces.js';
import { dessinerOuvertures } from './ui_explorer.js';
import { forceAt, forcePath } from './trace.js';
import { amas } from './amas.js';
import { calqueProvinces } from './carte.js';
import { project } from './geo.js';
import { CLASSES } from './data/troops.js';
import { POLITIES, POLITY_IDS } from './data/polities.js';
import { RESOURCES } from './data/resources.js';
import { drawBanner } from './icons.js';
import { getLandMask, TW, TH } from './territory.js';
import { teinteCarte, tracerFrontieres, carteStrategique } from './frontieres.js';
import { WORLD_W, WORLD_H } from './geo.js';

const RES_COL = { 1: '#7cae5b', 2: '#d6a032', 3: '#b84db0' };

/** Calque dessiné par-dessus la carte : calques thématiques, forces, brouillard, sélection. */
export class Overlay {
  constructor(game, renderer, camera, ui) {
    this.game = game; this.r = renderer; this.cam = camera; this.ui = ui;
    this.hits = [];
    this.layer = 'politique';
    this.fogOn = true;
    renderer.overlay = (ctx) => this.draw(ctx);
    renderer.overlayObj = this;
  }
  /** Carte stratégique : tout d'un coup. */
  draw(ctx) { if (!this.game.sites || !this.game.vis) return; this.cercles(ctx); this.drawCanaux(ctx); dessinerOuvertures(this, ctx); this.drawWar(ctx); this.drawForces(ctx); this.drawPath(ctx); }
  /** Sous les villes : canaux, routes marchandes et frontières (elles grossissent avec la carte pendant un pincement). */
  dessous(ctx) {
    if (!this.game.sites || !this.game.vis) return;
    this.drawCanaux(ctx); this.drawLanes(ctx); this.drawTrade(ctx); if (this.layer === 'provinces') this.drawProvinces(ctx); tracerFrontieres(this, ctx); if (this.layer === 'provinces') this.drawRegions(ctx);
  }
  /** Sur les villes : pastilles des cartes thématiques, choix multiples, combats, armées et trajets, toujours à la même taille. */
  dessus(ctx) {
    const g = this.game; if (!g.sites || !g.vis) return; if (this.layer !== 'politique') this.drawLayer(ctx); dessinerOuvertures(this, ctx); this.drawWar(ctx); this.drawForces(ctx); this.drawPath(ctx); this.cercles(ctx);
  }
  cercles(ctx) {
    const g = this.game, cam = this.cam;
    if (this.ui.view === 'terre' && this.ui.eclCmp && !this.ui.terrePt) for (const c of g.eclsDe().find((e) => e.id === this.ui.eclCmp)?.C || []) { const s = g.terreLibre(c.lat, c.lon); if (s.non) continue; ctx.save(); ctx.setLineDash([5, 5]); ctx.lineWidth = 2.5; ctx.strokeStyle = '#7a4a1c'; ctx.beginPath(); ctx.moveTo(...cam.toScreen(...project(c.lat, c.lon))); ctx.lineTo(...cam.toScreen(s.route.x, s.route.y)); ctx.stroke(); ctx.restore(); }   // le chemin que chacun demanderait
    for (const e of g.eclsDe?.() || []) for (const [k, c] of (e.C || []).entries()) { const [x, y] = cam.toScreen(...project(c.lat, c.lon)); ctx.save(); ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fillStyle = '#e9c65a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#5a3a12'; ctx.stroke(); ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2a1a0a'; ctx.fillText(k + 1, x, y + 0.5); ctx.restore(); }
    if (this.ui.view === 'terre' && this.ui.terrePt && this.ui.terreTr == null) { const [x, y] = cam.toScreen(...project(...this.ui.terrePt)), [x2] = cam.toScreen(...project(this.ui.terrePt[0], this.ui.terrePt[1] + 0.45)); ctx.save(); ctx.beginPath(); ctx.arc(x, y, Math.abs(x2 - x), 0, 7); ctx.fillStyle = 'rgba(233,198,90,.18)'; ctx.fill(); ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.strokeStyle = '#7a4a1c'; ctx.stroke(); ctx.restore(); }
    if (this.ui.view === 'terre' && this.ui.terrePt && this.ui.terreTr != null) { const s = g.terreLibre(...this.ui.terrePt), [x, y] = cam.toScreen(...project(...this.ui.terrePt)); ctx.save(); ctx.lineWidth = 2; if (s.route) { const m = s.route; ctx.setLineDash([5, 5]); ctx.strokeStyle = '#7a4a1c'; ctx.beginPath(); pointsAVenir(project(...this.ui.terrePt), [m.x, m.y]).forEach((q, i) => ctx[i ? 'lineTo' : 'moveTo'](...cam.toScreen(...q))); ctx.stroke(); ctx.setLineDash([]); } ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#e9c65a'; ctx.strokeStyle = '#fff'; ctx.fillRect(-7, -7, 14, 14); ctx.strokeRect(-7, -7, 14, 14); ctx.restore(); }
    if (!this.ui.multi.size) return; ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffd34d';
    for (const i of this.ui.multi) { const s = g.sites[i], [x, y] = cam.toScreen(s.x, s.y); ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.stroke(); } ctx.restore();
  }
  /** Les canaux : bleus en service, en pointillés pendant les travaux. */
  drawCanaux(ctx) {
    const g = this.game, cam = this.cam; if (!g.canaux_?.length && !g.fondations?.length) return;
    ctx.save(); ctx.lineCap = 'round';
    for (const f of g.fondations || []) { if (f.owner !== g.player) continue; const [x, y] = cam.toScreen(...project(f.lat, f.lon)); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.strokeStyle = 'rgba(70,40,10,.9)'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]); ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,248,225,.9)'; ctx.strokeText(f.nom, x, y + 22); ctx.fillStyle = '#46280a'; ctx.fillText(f.nom, x, y + 22); }
    { const z = cam.scale, [ox, oy] = cam.toScreen(0, 0); ctx.translate(ox, oy); ctx.scale(z, z); dessinerCanaux(ctx, g, 'chantier', { px: 1 / z }); }   // les canaux ouverts sont dessinés avec les fleuves
    ctx.restore();
  }
  /** Routes marchandes du joueur (onglet Commerce, ou lieu choisi au départ ou à l'arrivée) : caravanes brunes, navires bleus, rouges si elles sont coupées. */
  drawTrade(ctx) {
    const g = this.game, cam = this.cam, S = g.sites, n = S.length, FX = this.ui.fluxShow, all = this.tradeOn && this.tradeOn(), L = FX ? [] : g.routesOf(g.player).filter((r) => all || r.a === g.selected || r.b === g.selected), W = this.ui.voieShow; if (W?.path) L.push({ path: W.path, gold: 1 });
    if (FX) { const sel = this.ui.fluxSel; for (const x of [...FX].reverse()) if (!sel || sel === `${x.p}|${x.r.a}`) L.push({ path: x.r.path, stop: x.r.stop, fx: x }); } if (all && g.jams) this.drawJams(ctx); if (!L.length) return;
    this.roadPts();
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const r of L) for (const sea of [0, 1]) {
      ctx.beginPath(); let any = false;
      for (let i = 1; i < r.path.length; i++) { const u = r.path[i - 1], v = r.path[i]; if ((u >= n) !== (v >= n) || (v >= n ? 1 : 0) !== sea) continue; const a = S[u % n], b = S[v % n]; let q = this._rp.m.get(`${a.index}|${b.index}|${sea}`); any = true; if (!q && !sea && g.hasQuai(a.index) && g.hasQuai(b.index)) q = g.riverPts(a.index, b.index)?.map(([la, lo]) => project(la, lo)); ctx.moveTo(...cam.toScreen(a.x, a.y)); for (const [x, y] of q || []) ctx.lineTo(...cam.toScreen(x, y)); ctx.lineTo(...cam.toScreen(b.x, b.y)); }
      if (!any) continue; ctx.setLineDash([]); if (r.fx) { const R = RESOURCES[r.fx.r.res], w = 2 + Math.min(4.5, Math.sqrt(Math.max(0, r.fx.g)) * 0.5); ctx.globalAlpha = 0.85; ctx.strokeStyle = 'rgba(255,248,225,.85)'; ctx.lineWidth = w + 2.4; ctx.stroke(); if (r.stop) ctx.setLineDash([6, 6]); ctx.strokeStyle = r.stop ? '#c0392b' : g.atWar(g.player, r.fx.p) ? '#a3222a' : R.food ? '#4c8a35' : { 1: '#8a5a24', 2: '#c98a12', 3: '#8d3aa0' }[R.cat]; ctx.lineWidth = w; ctx.stroke(); ctx.globalAlpha = 1; continue; } if (r.gold) { ctx.setLineDash([]); ctx.strokeStyle = 'rgba(70,40,10,.8)'; ctx.lineWidth = 6.5; ctx.stroke(); ctx.strokeStyle = sea ? '#7fc4ee' : '#ffd34d'; ctx.lineWidth = 3.6; ctx.stroke(); continue; } ctx.setLineDash([]); ctx.strokeStyle = 'rgba(255,248,225,.75)'; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([8, 5]); ctx.strokeStyle = r.stop ? '#c0392b' : sea ? '#1f5f9a' : '#8a4b12'; ctx.lineWidth = 2.6; ctx.stroke();
    }
    if (W) for (const i of W.et) { const [x, y] = cam.toScreen(S[i].x, S[i].y); ctx.beginPath(); ctx.arc(x, y, 5.5, 0, 7); ctx.fillStyle = '#ffd34d'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#46280a'; ctx.stroke(); }
    ctx.restore();
  }
  /** Onglet Commerce : tronçons et ports encombrés du royaume, en orange. */
  drawJams(ctx) {
    const g = this.game, cam = this.cam, S = g.sites, m = this.roadPts(); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [r] of g.jams(g.player)) { const a = S[r.a], b = S[r.b]; ctx.beginPath(); ctx.moveTo(...cam.toScreen(a.x, a.y)); for (const [x, y] of m.get(`${r.a}|${r.b}|0`) || []) ctx.lineTo(...cam.toScreen(x, y)); ctx.lineTo(...cam.toScreen(b.x, b.y)); ctx.strokeStyle = 'rgba(230,110,20,.55)'; ctx.lineWidth = 11; ctx.stroke(); }
    for (const [i, l] of g.portLoad || []) if (S[i].owner === g.player && l > g.portCap(i)) { ctx.beginPath(); ctx.arc(...cam.toScreen(S[i].x, S[i].y), 13, 0, 7); ctx.strokeStyle = 'rgba(230,110,20,.8)'; ctx.lineWidth = 4; ctx.stroke(); }
    ctx.restore();
  }
  /** Tracé de chaque tronçon, d'après le dessin des routes. */
  roadPts() { const g = this.game; if (this._rp && this._rp.r === g.roads) return this._rp.m; const m = new Map(); for (const r of g.roads) if (r.path) { const w = r.kind === 'land' ? 0 : 1, q = w ? r.path.map(([la, lo]) => project(la, lo)) : pointsRoute(r, g.sites[r.a], g.sites[r.b]); m.set(`${r.a}|${r.b}|${w}`, q); m.set(`${r.b}|${r.a}|${w}`, [...q].reverse()); } this._rp = { r: g.roads, m }; return m; }
  /** Courant affiché ou grande route sous le doigt. */
  pickLine(sx, sy) {
    const g = this.game, S = g.sites, n = S.length, cam = this.cam, m = this.roadPts(); const near = (path) => { let b = 99; for (let i = 1; i < path.length; i++) { const u = path[i - 1], v = path[i]; if ((u >= n) !== (v >= n)) continue; const a = S[u % n], c = S[v % n], P = [[a.x, a.y], ...(m.get(`${a.index}|${c.index}|${v >= n ? 1 : 0}`) || []), [c.x, c.y]].map((p) => cam.toScreen(p[0], p[1])); for (let j = 1; j < P.length; j++) { const [x1, y1] = P[j - 1], [x2, y2] = P[j], dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((sx - x1) * dx + (sy - y1) * dy) / l)) : 0, d = Math.hypot(sx - x1 - t * dx, sy - y1 - t * dy); if (d < b) b = d; } } return b; };
    if (this.ui.fluxShow && this.ui.view) { let k = null, b = 12; for (const x of this.ui.fluxShow) { const d = near(x.r.path); if (d < b) { b = d; k = `${x.p}|${x.r.a}`; } } return k ? { flux: k } : null; }
    let k = null, b = 9; for (const v of g.voieList()) { if (!v.path || !v.et.some((i) => g.isKnown(i))) continue; const d = near(v.path); if (d < b) { b = d; k = v.id; } } return k ? { voie: k } : null;
  }
  /** Routes maritimes ouvertes par la présence continue de navires (3 mois). */
  drawLanes(ctx) {
    const g = this.game, cam = this.cam;
    ctx.save(); ctx.setLineDash([3, 7]); ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (const [k, l] of g.lanes) {
      if (g.t - l.t > 3) { g.lanes.delete(k); continue; }
      const a = g.sites[l.a], b = g.sites[l.b]; const [x1, y1] = cam.toScreen(a.x, a.y), [x2, y2] = cam.toScreen(b.x, b.y);
      ctx.strokeStyle = 'rgba(40,80,130,' + (0.8 - 0.2 * (g.t - l.t)) + ')';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 + (y2 - y1) * 0.12, (y1 + y2) / 2 - (x2 - x1) * 0.12, x2, y2); ctx.stroke();
    }
    ctx.restore();
  }
  /** Sièges (anneau rouge) et batailles récentes (épées croisées). */
  drawWar(ctx) {
    const g = this.game, cam = this.cam;
    ctx.save();
    for (const s of g.sites) {
      const hot = g.hot.get(s.index); const hotNow = hot != null && g.t - hot <= 3;
      if (!s.siege && !hotNow) continue;
      const [x, y] = cam.toScreen(s.x, s.y);
      if (x < -30 || y < -30 || x > cam.w + 30 || y > cam.h + 30 || !g.isKnown(s.index)) continue;
      if (s.siege) { ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.setLineDash([4, 3]); ctx.lineWidth = 3; ctx.strokeStyle = '#c0392b'; ctx.stroke(); ctx.setLineDash([]); }
      if (hotNow) {
        ctx.lineWidth = 3; ctx.strokeStyle = '#1b1a17'; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x - 8, y - 30); ctx.lineTo(x + 8, y - 14); ctx.moveTo(x + 8, y - 30); ctx.lineTo(x - 8, y - 14); ctx.stroke();
        ctx.lineWidth = 1.4; ctx.strokeStyle = '#ffe9a8'; ctx.stroke();
      }
    }
    ctx.restore();
  }
  /** Les provinces, avec les autres cartes. */
  drawRegions(ctx) {
    const g = this.game, cam = this.cam, C = calqueProvinces(g), [x0, y0] = cam.toScreen(0, 0), [x1, y1] = cam.toScreen(C.w, C.h);
    ctx.save(); ctx.drawImage(C.img, x0, y0, x1 - x0, y1 - y0);
    ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
    const pris = [];
    for (const c of C.centres) {
      const [x, y] = cam.toScreen(c.x, c.y); if (x < -40 || y < -20 || x > cam.w + 40 || y > cam.h + 20) continue;
      const w = ctx.measureText(c.name).width + 8; if (pris.some((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < 17)) continue; pris.push([x, y, w]);
      ctx.strokeStyle = 'rgba(30,18,6,.85)'; ctx.strokeText(c.name, x, y); ctx.fillStyle = '#fff6dd'; ctx.fillText(c.name, x, y);
    }
    ctx.restore();
  }
  drawLayer(ctx) {
    const g = this.game, cam = this.cam, L = this.layer;
    if (L === 'provinces') return;
    for (const s of g.sites) {
      if (s.kind === 'pont' || !g.isKnown(s.index) || g.vierge(s)) continue;
      const [x, y] = cam.toScreen(s.x, s.y);
      if (x < -20 || y < -20 || x > cam.w + 20 || y > cam.h + 20) continue;
      let col = null, txt = '';
      if (L === 'food') { if (!s.owner) continue; col = s.foodNet < -0.5 ? '#d9534f' : s.foodNet > 5 ? '#4aa35a' : '#d6b36a'; txt = Math.round(s.foodNet); }
      else if (L === 'content') { if (!s.owner) continue; col = s.content < 30 ? '#d9534f' : s.content < 50 ? '#e0a040' : '#4aa35a'; txt = Math.round(s.content); }
      else if (L === 'tech') { col = `hsl(${200 - s.tech * 3} 60% 45%)`; txt = s.tech; }
      else if (L === 'ressources') { if (!s.res) continue; col = RES_COL[RESOURCES[s.res].cat]; txt = RESOURCES[s.res].name.slice(0, 6); }
      if (!col) continue;
      ctx.beginPath(); ctx.arc(x, y - 16, 10, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '700 9px -apple-system, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(txt), x, y - 16, 22);
    }
  }

  /** Province de chaque case (plus proche lieu), calculée une fois ; grille 500 px de large. */
  regionGrid() {
    if (this.rg) return this.rg;
    const g = this.game, W = 500, H = Math.round(W * WORLD_H / WORLD_W), mask = getLandMask(), k = TW / W;
    const near = (this.sg = new Int16Array(W * H).fill(-1)), reg = new Int16Array(W * H).fill(-1), land = new Uint8Array(W * H);
    const sx = g.sites.map((s) => s.x * W / WORLD_W), sy = g.sites.map((s) => s.y * W / WORLD_W), sr = g.sites.map((s) => s.region ?? -1);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (!mask[Math.min(TH - 1, Math.floor((j + 0.5) * k)) * TW + Math.min(TW - 1, Math.floor((i + 0.5) * k))]) continue;
      land[j * W + i] = 1;
      let best = 1e9, b = -1;
      for (let n = 0; n < sx.length; n++) { const d = (sx[n] - i) ** 2 + (sy[n] - j) ** 2; if (d < best) { best = d; b = n; } }
      reg[j * W + i] = sr[b]; near[j * W + i] = b;
    }
    return (this.rg = { W, H, reg, land });
  }

  /** Frontières de provinces : polylignes lissées tirées des cases voisines de provinces différentes (calculées une fois). */
  provChains() {
    if (this.pc) return this.pc;
    const { W, H, reg } = this.regionGrid(), cs = WORLD_W / W;
    const edges = new Map(); // "a|b" -> liste d'arêtes [x1,y1,x2,y2] (en sommets de grille)
    const add = (a, b, x1, y1, x2, y2) => { if (a < 0 || b < 0 || a === b) return; const k = a < b ? a + '|' + b : b + '|' + a; if (!edges.has(k)) edges.set(k, []); edges.get(k).push([x1, y1, x2, y2]); };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const r = reg[j * W + i];
      if (r < 0) continue;
      if (i + 1 < W) add(r, reg[j * W + i + 1], i + 1, j, i + 1, j + 1);
      if (j + 1 < H) add(r, reg[(j + 1) * W + i], i, j + 1, i + 1, j + 1);
    }
    const noise = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v) - 0.5; };
    const chains = [];
    for (const [k, list] of edges) {
      const [a, b] = k.split('|').map(Number);
      const vk = (x, y) => x + ',' + y, adj = new Map(), used = new Array(list.length).fill(false);
      list.forEach((e, n) => { for (const v of [vk(e[0], e[1]), vk(e[2], e[3])]) { if (!adj.has(v)) adj.set(v, []); adj.get(v).push(n); } });
      for (let n0 = 0; n0 < list.length; n0++) {
        if (used[n0]) continue;
        used[n0] = true;
        const pts = [[list[n0][0], list[n0][1]], [list[n0][2], list[n0][3]]];
        for (const dir of [1, -1]) {
          for (;;) {
            const end = dir === 1 ? pts[pts.length - 1] : pts[0];
            const nx = (adj.get(vk(end[0], end[1])) || []).find((m) => !used[m]);
            if (nx === undefined) break;
            used[nx] = true;
            const e = list[nx], o = (e[0] === end[0] && e[1] === end[1]) ? [e[2], e[3]] : [e[0], e[1]];
            if (dir === 1) pts.push(o); else pts.unshift(o);
          }
        }
        if (pts.length < 8) continue;
        let q = pts.map(([x, y]) => [x + noise(x, y) * 0.5, y + noise(y, x) * 0.5]);
        for (let it = 0; it < 3; it++) {
          const o = [q[0]];
          for (let n = 0; n < q.length - 1; n++) {
            const [x1, y1] = q[n], [x2, y2] = q[n + 1];
            o.push([x1 * 0.75 + x2 * 0.25, y1 * 0.75 + y2 * 0.25], [x1 * 0.25 + x2 * 0.75, y1 * 0.25 + y2 * 0.75]);
          }
          o.push(q[q.length - 1]); q = o;
        }
        const path = new Path2D();
        q.forEach(([x, y], n) => { if (n) path.lineTo(x * cs, y * cs); else path.moveTo(x * cs, y * cs); });
        chains.push({ a, b, path });
      }
    }
    return (this.pc = chains);
  }
  /** Province entièrement tenue par une seule puissance -> son identifiant. */
  provOwners() {
    const g = this.game;
    if (this.poVer === g.version && this.po) return this.po;
    const owner = new Map(), mixed = new Set();
    for (const s of g.sites) {
      if (s.region == null || s.kind === 'mer') continue;
      if (!s.owner) { mixed.add(s.region); continue; }
      if (owner.has(s.region) && owner.get(s.region) !== s.owner) mixed.add(s.region);
      else owner.set(s.region, s.owner);
    }
    for (const r of mixed) owner.delete(r);
    this.poVer = g.version; return (this.po = owner);
  }
  /** Maître d'une province : la puissance qui détient au moins 70 % de ses lieux (sinon aucun). */
  provMaster() {
    const g = this.game;
    if (this.pmVer === g.version && this.pm) return this.pm;
    const cnt = new Map(), tot = new Map();
    for (const s of g.sites) {
      if (s.region == null || s.kind === 'mer') continue;
      tot.set(s.region, (tot.get(s.region) || 0) + 1);
      if (s.owner) { const m = cnt.get(s.region) || {}; m[s.owner] = (m[s.owner] || 0) + 1; cnt.set(s.region, m); }
    }
    const res = new Map();
    for (const [r, m] of cnt) for (const [o, n] of Object.entries(m)) if (n / tot.get(r) >= 0.7) res.set(r, o);
    this.pmVer = g.version; return (this.pm = res);
  }
  /** Couleur légère de chaque puissance, plus soutenue le long de ses frontières. */
  provTint() { return teinteCarte(this.game); }
  /** Les terres inconnues, voilées de parchemin (carte stratégique). */
  unknownMaskTint() {
    const g = this.game; if (this.umt && this.umtVer === g.fogVer) return this.umt;
    const m = this.unknownMask(), cv = this.umt || (this.umt = document.createElement('canvas')); cv.width = m.width; cv.height = m.height;
    const c = cv.getContext('2d'); c.drawImage(m, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#cfc0a0'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over';
    this.umtVer = g.fogVer; return cv;
  }
  drawProvinces(ctx) {
    const g = this.game, cam = this.cam, s = cam.scale, dpr = this.r.dpr || 1;
    if (s < 2.2) return;
    const own = this.provMaster(), known = g.knownReg || new Set();
    const [ox, oy] = cam.toScreen(0, 0);
    ctx.save();
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const px = 1 / s;
    for (const c of this.provChains()) {
      if (this.fogOn && !known.has(c.a) && !known.has(c.b)) continue;
      const ca = own.get(c.a), cb = own.get(c.b), split = ca !== cb, col = split ? ca || cb : null;
      if (split) {   // deux maîtres : une vraie frontière, encre et couleur
        if (col) { const [h, sa, l] = POLITIES[col].hsl; ctx.strokeStyle = `hsla(${h} ${Math.min(80, sa)}% ${Math.max(18, l - 20)}% / 0.6)`; ctx.lineWidth = 1.7 * px; ctx.stroke(c.path); }
        ctx.strokeStyle = 'rgba(26,18,12,0.62)'; ctx.lineWidth = 0.8 * px; ctx.stroke(c.path);
      } else { ctx.save(); ctx.setLineDash([5 * px, 3.5 * px]); ctx.strokeStyle = 'rgba(255,248,225,0.4)'; ctx.lineWidth = 1.5 * px; ctx.stroke(c.path); ctx.strokeStyle = 'rgba(48,32,18,0.55)'; ctx.lineWidth = 0.7 * px; ctx.stroke(c.path); ctx.restore(); }   // simple limite de province
    }
    ctx.restore();
  }
  /** Masque (alpha) des terres inconnues : sert à cacher territoires et frontières hors de la zone explorée. */
  unknownMask() {
    const g = this.game;
    if (this.um && this.umVer === g.fogVer) return this.um;
    const { W, H, reg, land } = this.regionGrid(), known = g.knownReg || new Set();
    if (!this.umCv) { this.umCv = document.createElement('canvas'); this.umCv.width = W; this.umCv.height = H; }
    const c = this.umCv.getContext('2d'), im = c.createImageData(W, H);
    for (let i = 0; i < W * H; i++) { im.data[i * 4 + 3] = land[i] && !known.has(reg[i]) ? 255 : 0; }
    c.putImageData(im, 0, 0);
    this.umVer = g.fogVer; return (this.um = this.umCv);
  }
  /** Classe dominante (par effectifs pondérés par la force) d'une force : sert à choisir son sprite. */
  mainClass(f) {
    const g = this.game; if (g.isFleet(f)) return 'ship';
    const by = {}; for (const u of g.forceUnits(f)) by[u.cls] = (by[u.cls] || 0) + u.men * (CLASSES[u.cls] ? CLASSES[u.cls].k : 1);
    let best = 'inf', bv = -1; for (const k in by) if (by[k] > bv) { bv = by[k]; best = k; }
    return best;
  }
  forcePosScreen(f) { const [x, y] = forceAt(this.game, f); return this.cam.toScreen(x, y); }
  drawForces(ctx) {
    const g = this.game, cam = this.cam; this.hits = [];
    const list = g.visibleForces();
    const L = [];
    for (const f of list) {
      const [x, y] = this.forcePosScreen(f);
      if (x < -30 || y < -30 || x > cam.w + 30 || y > cam.h + 30) continue;
      const men = f.owner === g.player ? g.forceMen(f) : Math.round(g.forceMen(f) * (0.85 + ((f.id.length * 7 + g.t) % 30) / 100));
      L.push({ f, x, y, men, cle: `${f.owner}|${g.isFleet(f)}` });
    }
    // décalage quand plusieurs camps sont au même lieu
    const pris = new Map();
    for (const a of amas(L)) {
      const k = `${Math.round(a.x / 20)}|${Math.round(a.y / 20)}`, n = pris.get(k) || 0; pris.set(k, n + 1);
      const x = a.x + n * 14 + 14, y = a.y + 14 - n * 3, F = a.membres.map((e) => e.f), f = F[0], own = f.owner === g.player;
      drawBanner(ctx, x, y, POLITIES[f.owner].css, a.men, { pid: f.owner, cls: this.mainClass(f), cult: POLITIES[f.owner].culture, fleet: g.isFleet(f), selected: F.some((q) => q.id === this.ui.selForce), enemy: !own, nombre: F.length });
      this.hits.push({ f, F, x, y });
    }
  }
  /** Toucher un fanion commun : la plus forte d'abord, puis la suivante à chaque nouveau toucher. */
  pickForce(sx, sy) {
    let best = null, bd = 22;
    for (const h of this.hits) { const d = Math.hypot(h.x - sx, h.y - sy); if (d < bd) { bd = d; best = h; } }
    if (!best) return null;
    return best.F[(best.F.findIndex((f) => f.id === this.ui.selForce) + 1) % best.F.length];
  }
  drawPath(ctx) {
    const g = this.game, cam = this.cam;
    const f = this.ui.selForce ? g.forces.get(this.ui.selForce) : null;
    const pts = [];
    if (f && (this.ui.preview || f.route.length || f.edge)) for (const [x, y] of forcePath(g, f, this.ui.preview?.path)) pts.push(cam.toScreen(x, y));
    if (f?.conv?.path && !this.ui.preview) {   // route des convois
      const S = g.sites, n = S.length; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); f.conv.path.forEach((u, i) => { const s = S[u % n], q = cam.toScreen(s.x, s.y); i ? ctx.lineTo(...q) : ctx.moveTo(...q); });
      ctx.strokeStyle = 'rgba(255,248,225,.75)'; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([3, 6]); ctx.strokeStyle = '#4c8a35'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }
    if (pts.length < 2) return;
    ctx.save(); ctx.setLineDash([7, 6]); ctx.lineWidth = 3; ctx.strokeStyle = this.ui.preview ? '#ffd34d' : '#1b1a17'; ctx.lineCap = 'round';
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    const [ex, ey] = pts[pts.length - 1]; ctx.setLineDash([]); ctx.beginPath(); ctx.arc(ex, ey, 5, 0, 7); ctx.fillStyle = ctx.strokeStyle; ctx.fill();
    ctx.restore();
  }
}
