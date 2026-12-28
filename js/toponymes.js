// Noms de la carte selon le zoom : puissances, sous-continents, régions, mers, fleuves, massifs, déserts, îles, lacs, routes historiques.
import { project, clamp, WORLD_W, WORLD_H } from './geo.js';
import { RIVERS } from './data/relief.js';
import { ROUTES_HIST } from './data/routes_hist.js';
import { REGION_LABELS } from './data/labels.js';
import { POLITIES } from './data/polities.js';

const F = "Georgia,'Times New Roman',serif", H = 'rgba(247,238,212,0.85)', H2 = 'rgba(247,238,212,0.5)';
// grands ensembles, vus de loin
const CONT = [['Inde', 22, 78.5], ['Chine', 31.5, 111], ['Arabie', 22, 46], ['Perse', 32.5, 55], ['Asie centrale', 43.5, 69], ['Insulinde', -1.5, 113], ['Indochine', 16.5, 102.5], ['Mongolie', 46, 104], ['Tibet', 32, 88], ['Afrique', 9, 37], ['Japon', 37.3, 139]];
// massifs et déserts : nom, tracé (lat, lon), 1 = visible dès la vue de région
const MASS = [['Himalaya', [[33.5, 77], [29.6, 82.5], [28, 87.5], [28.2, 93]], 1], ['Karakoram', [[36.6, 73.8], [35.4, 77.6]], 1], ['Hindou Kouch', [[34.7, 67.6], [36.3, 72.2]], 1], ['Tian Shan', [[41.3, 74.5], [42.6, 80], [43.3, 86]], 1], ['Kunlun', [[36.2, 79.5], [36.2, 86], [35.6, 93]], 1], ['Altaï', [[49, 87.5], [46, 93]], 1],
  ['Zagros', [[35, 46.8], [31.8, 50.2], [28.8, 53.2]], 1], ['Caucase', [[43.6, 40.5], [42.6, 44.5], [41.2, 48.2]], 1], ['Monts Taurus', [[36.7, 30.5], [37.2, 34], [38, 38]], 2], ['Elbourz', [[36.7, 50], [36.2, 54]], 2], ['Ghats occidentaux', [[19.5, 73.6], [15, 74.5], [10.6, 76.9]], 2], ['Ghats orientaux', [[13.5, 79], [18.3, 82.8]], 2],
  ['Monts Vindhya', [[22.7, 75], [23.8, 80.5]], 2], ['Monts Aravalli', [[24.6, 72.9], [27.4, 75.9]], 2], ['Pamir', [[38.3, 71.8], [38.3, 74.6]], 2], ['Monts Soulaïman', [[32, 69.8], [29.4, 69.6]], 2], ['Qinling', [[33.9, 105.8], [33.7, 110.5]], 2], ['Hengduan', [[31, 98.8], [26.5, 99.4]], 2], ['Cordillère annamitique', [[19.5, 103.8], [16, 107.2], [12.8, 108.6]], 2],
  ['Grand Khingan', [[51, 122], [46.5, 119.8]], 2], ['Monts Barisan', [[1.5, 99.5], [-4.5, 103.6]], 2], ['Alpes japonaises', [[36.9, 137.8], [35.3, 138]], 2], ['Hauts plateaux d’Abyssinie', [[13.5, 38.3], [7.5, 38.6]], 2], ['Monts du Hedjaz', [[26.5, 37.2], [21.5, 40.6], [18.5, 42.2]], 2],
  ['Taklamakan', [[38.9, 78.5], [39.1, 86.5]], 1], ['Rub al-Khali', [[19.2, 47.5], [20.5, 54]], 1], ['Karakoum', [[39.8, 56.5], [39.2, 61.5]], 1], ['Kyzylkoum', [[42.5, 61.5], [41.8, 65.5]], 2], ['Désert du Thar', [[26.4, 69.8], [27.6, 73]], 2], ['Grand Néfoud', [[28.4, 39.2], [28.2, 43]], 2], ['Dacht-e Kavir', [[34.8, 52.2], [34.6, 56.5]], 2], ['Dacht-e Lout', [[31.8, 57.6], [29.6, 59.2]], 2]];
// îles et lacs : nom, lat, lon, zoom minimal, eau ?
const PTS = [['Honshū', 36.2, 138.9, 14], ['Kyūshū', 32.6, 131, 14], ['Shikoku', 33.7, 133.6, 20], ['Hokkaidō', 43.4, 142.8, 12], ['Hainan', 19.2, 109.8, 12], ['Luçon', 16.8, 121.2, 12], ['Mindanao', 7.7, 124.8, 12], ['Socotra', 12.5, 53.9, 12], ['Îles Andaman', 12.3, 92.8, 14], ['Îles Nicobar', 7.9, 93.6, 18], ['Maldives', 4.2, 73.4, 12], ['Laquedives', 10.8, 72.6, 14], ['Bali', -8.4, 115.1, 20], ['Timor', -9.2, 125, 12], ['Halmahera', 0.8, 127.9, 16], ['Ceram', -3.1, 129.4, 16], ['Flores', -8.6, 121.2, 18], ['Chypre', 35, 33.2, 14], ['Zanzibar', -6.1, 39.4, 20], ['Îles Ryūkyū', 26.5, 128, 14], ['Chejudo', 33.4, 126.5, 22],
  ['Lac Balkhach', 46.4, 74.5, 12, 1], ['Lac de Van', 38.6, 42.8, 22, 1], ['Lac d’Ourmia', 37.7, 45.4, 22, 1], ['Lac Victoria', -1, 33, 12, 1], ['Lac Tana', 12, 37.3, 22, 1], ['Lac Kokonor', 36.9, 100.2, 18, 1], ['Lac Issyk-Koul', 42.4, 77.3, 18, 1], ['Tonlé Sap', 12.9, 104, 18, 1]];
const BIG = new Set(['Fleuve Jaune', 'Gange', 'Mékong', 'Yangzi Jiang', 'Euphrate', 'Indus', 'Nil', 'Irrawaddy', 'Tigre', 'Brahmapoutre', 'Amou-Daria', 'Syr-Daria', 'Salouen', 'Amour', 'Godavari']);

function smooth(P, n) { for (let k = 0; k < n; k++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(P[P.length - 1]); P = o; } return P; }
const line = (P) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, len = 0; P.forEach((p, i) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); if (i) len += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); }); return { P, x0, y0, x1, y1, len }; };
let D = null;
function data(sites) {
  if (D) return D;
  const riv = new Map(); for (const R of RIVERS) { if (!R.name) continue; if (!riv.has(R.name)) riv.set(R.name, []); riv.get(R.name).push(line(smooth(R.pts.map(([a, b]) => project(a, b)), 1))); }
  for (const L of riv.values()) L.sort((a, b) => b.len - a.len);
  const by = new Map(sites.map((s) => [s.name, s]));
  return (D = { riv: [...riv].sort((a, b) => b[1][0].len - a[1][0].len), mass: MASS.map(([n, p, l]) => [n, line(smooth(p.map(([a, b]) => project(a, b)), 3)), l]), pts: PTS.map(([n, a, b, z, w]) => [n, ...project(a, b), z, w]), cont: CONT.map(([n, a, b]) => [n, ...project(a, b)]), reg: REGION_LABELS.map(([n, a, b, k]) => [n, ...project(a, b), k]),
    routes: ROUTES_HIST.map((R) => { const P = R.etapes.map((n) => by.get(n)).filter(Boolean); return [R.nom.replace(/ \(.*/, ''), P.slice(1).map((q, i) => line([[P[i].x, P[i].y], [q.x, q.y]])).sort((a, b) => b.len - a.len)]; }) });
}
const wid = new Map();
function widths(ctx, font, text) { const k = font + '|' + text; let w = wid.get(k); if (!w) { if (wid.size > 3000) wid.clear(); ctx.font = font; w = [...text].map((c) => ctx.measureText(c).width); wid.set(k, w); } return w; }

/** Un tracé de noms pour une image : mémorise les places prises pour que deux noms ne se couvrent jamais. */
export class Toponymes {
  constructor(r) { this.r = r; this.boxes = []; }
  hit(b) { for (const q of this.boxes) if (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) return true; return false; }

  /** Écrit un nom le long d'un tracé (coordonnées du monde). */
  along(L, text, font, size, fill, sp, off = 0) {
    const { ctx, cam } = this.r, s = cam.scale, vx0 = cam.cx - cam.w / 2 / s, vx1 = cam.cx + cam.w / 2 / s, vy0 = cam.cy - cam.h / 2 / s, vy1 = cam.cy + cam.h / 2 / s;
    if (L.x1 < vx0 || L.x0 > vx1 || L.y1 < vy0 || L.y0 > vy1) return false;
    const W = widths(ctx, font, text), T = W.reduce((a, b) => a + b + sp, 0); if (L.len * s < T * 1.02) return false;
    const P = L.P.map((q) => cam.toScreen(q[0], q[1])), cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const tot = cum[cum.length - 1], at = (d) => { let lo = 1, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; } const t = (d - cum[lo - 1]) / ((cum[lo] - cum[lo - 1]) || 1); return [P[lo - 1][0] + (P[lo][0] - P[lo - 1][0]) * t, P[lo - 1][1] + (P[lo][1] - P[lo - 1][1]) * t]; };
    const n = Math.min(24, Math.max(3, Math.round(tot / 90))), order = [...Array(n + 1).keys()].sort((a, b) => Math.abs(a - n / 2) - Math.abs(b - n / 2));
    for (const k of order) {
      const f = k / n * (tot - T), a = at(f), b = at(f + T); if (Math.min(a[0], b[0]) < 6 || Math.max(a[0], b[0]) > cam.w - 6 || Math.min(a[1], b[1]) < 6 || Math.max(a[1], b[1]) > cam.h - 6) continue;
      const rev = b[0] < a[0], pos = []; let d = 0, turn = 0, pa = null, ok = true;
      for (let i = 0; i < W.length; i++) { const w = W[i] + sp, m = rev ? f + T - d - w / 2 : f + d + w / 2, q = at(m), q1 = at(Math.max(0, m - 9)), q2 = at(Math.min(tot, m + 9)); let an = Math.atan2(q2[1] - q1[1], q2[0] - q1[0]); if (rev) an += Math.PI; if (pa != null) turn = Math.max(turn, Math.abs((((an - pa + Math.PI * 3) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI)); pa = an; pos.push([q[0], q[1], an]); d += w; if (turn > 0.5) { ok = false; break; } }
      if (!ok) continue; const z = size * 0.55, bs = pos.map((p) => { const X = p[0] - Math.sin(p[2]) * off, Y = p[1] + Math.cos(p[2]) * off; return [X - z, Y - z, X + z, Y + z]; }); if (bs.some((q) => this.hit(q))) continue;
      this.boxes.push(...bs); const ch = [...text]; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 3.2; ctx.strokeStyle = H; ctx.fillStyle = fill;
      for (const pass of [0, 1]) pos.forEach((p, i) => { ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]); if (pass) ctx.fillText(ch[i], 0, off); else ctx.strokeText(ch[i], 0, off); ctx.restore(); });
      return true;
    }
    return false;
  }

  /** Écrit un nom à plat, lettres espacées. */
  flat(x, y, text, font, size, fill, halo, sp) {
    const { ctx, cam } = this.r, [sx, sy] = cam.toScreen(x, y); if (sx < -80 || sx > cam.w + 80 || sy < 0 || sy > cam.h || y < 0.6 || y > WORLD_H - 0.6 || x < 1 || x > WORLD_W - 1) return false;
    const W = widths(ctx, font, text), w = W.reduce((a, b) => a + b + sp, -sp), b = [sx - w / 2 - 4, sy - size * 0.6, sx + w / 2 + 4, sy + size * 0.6]; if (b[2] < 30 || b[0] > cam.w - 30 || this.hit(b)) return false;
    this.boxes.push(b); const ch = [...text]; ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = halo; ctx.fillStyle = fill;
    for (const pass of [0, 1]) { let cx = sx - w / 2; ch.forEach((c, i) => { if (pass) ctx.fillText(c, cx, sy); else ctx.strokeText(c, cx, sy); cx += W[i] + sp; }); }
    return true;
  }

  /** Centre et taille de chaque puissance, d'après les lieux que le joueur connaît. */
  powers() {
    const g = this.r.game, k = `${g._ov}|${g.t}|${g.fogVer || 0}`; if (this.pk === k && this.pg === g) return this.pw; this.pk = k; this.pg = g;
    const by = new Map(); for (const s of g.sites) if (s.owner && s.kind !== 'pont' && s.kind !== 'mer' && this.r.siteShown(s)) { if (!by.has(s.owner)) by.set(s.owner, []); by.get(s.owner).push(s); }
    const out = [];
    for (const [id, S] of by) {
      let b = S[0], bn = -1; for (const s of S) { let n = 0; for (const t of S) if (Math.hypot(t.x - s.x, t.y - s.y) < 9) n++; if (n > bn) { bn = n; b = s; } }
      // corps du pays : de proche en proche autour de son cœur, sans les comptoirs lointains
      const C = [b], left = new Set(S); left.delete(b); for (let i = 0; i < C.length; i++) for (const q of left) if (Math.hypot(q.x - C[i].x, q.y - C[i].y) < 5) { C.push(q); left.delete(q); }
      const n = C.length, mx = C.reduce((a, s) => a + s.x, 0) / n, my = C.reduce((a, s) => a + s.y, 0) / n; let xx = 0.3, yy = 0.3, xy = 0; for (const s of C) { xx += (s.x - mx) ** 2; yy += (s.y - my) ** 2; xy += (s.x - mx) * (s.y - my); }
      let an = 0.5 * Math.atan2(2 * xy, xx - yy); an = Math.max(-0.6, Math.min(0.6, Math.abs(an) > 1.2 ? 0 : an)); const co = Math.cos(an), si = Math.sin(an), U = C.map((s) => [(s.x - mx) * co + (s.y - my) * si, -(s.x - mx) * si + (s.y - my) * co]).sort((p, q) => p[0] - q[0]), cut = Math.floor(n * 0.04), u0 = U[cut][0], u1 = U[n - 1 - cut][0];
      // courbe du nom : une parabole douce qui suit les terres
      let s0 = 0, s2 = 0, s4 = 0, t0 = 0, t2 = 0; const um = (u0 + u1) / 2, hw = (u1 - u0) / 2 || 1; for (const [u, v] of U) { const z = (u - um) / hw; if (Math.abs(z) > 1.2) continue; s0++; s2 += z * z; s4 += z ** 4; t0 += v; t2 += v * z * z; } const det = s0 * s4 - s2 * s2; let k = det > 1e-6 ? (s0 * t2 - s2 * t0) / det : 0; k = Math.max(-0.22 * hw, Math.min(0.22 * hw, k)); const v0 = (t0 - k * s2) / (s0 || 1);
      const dv = U.map(([u, v]) => Math.abs(v - v0 - k * ((u - um) / hw) ** 2)).sort((p, q) => p - q)[Math.floor(n * 0.75)] || 0.5;
      out.push({ id, n: S.length, x: mx, y: my, len: u1 - u0 + 1, thick: 2 * dv + 0.8, at: (z) => { const u = um + z * hw, v = v0 + k * z * z; return [mx + u * co - v * si, my + u * si + v * co]; } });
    }
    return (this.pw = out.sort((a, b) => b.n - a.n));
  }
  /** Routes nées ou fondées pendant la partie, et routes de mer historiques. */
  born() {
    const g = this.r.game, V = Object.values(g.voies || {}).filter((v) => !v.off && !v.left && (!v.h || v.sea)), k = V.map((v) => v.id + v.nom).join('|'); if (this.bk === k && this.bg === g) return this.bl; this.bk = k; this.bg = g; const S = g.sites, n = S.length;
    return (this.bl = V.map((v) => { const L = []; for (let i = 3; i < v.path.length; i += 3) L.push(line(smooth(v.path.slice(i - 3, i + 1).map((u) => [S[u % n].x, S[u % n].y]), 1))); return [v.nom, L.sort((a, b) => b.len - a.len)]; }));
  }
  color(id, l = 26) { const h = POLITIES[id].hsl; return `hsl(${h[0]} ${Math.min(85, h[1])}% ${l}%)`; }

  /** Nom d'une puissance étalé sur ses terres : plus le pays est grand, plus les lettres le sont. Renvoie la taille, ou 0 s'il n'y a pas la place. */
  spread(o, big) {
    const { ctx, cam } = this.r, s = cam.scale, text = POLITIES[o.id].short.toUpperCase(), ch = [...text], W1 = widths(ctx, `700 20px ${F}`, text), w1 = W1.reduce((a, b) => a + b, 0) / 20, span = o.len * s * 0.86;
    const sz = Math.min(64, span / (w1 * 1.12), o.thick * s * 0.62); if (sz < 13.5) return 0; const sp = Math.min(sz * 1.5, (span - w1 * sz) / Math.max(1, ch.length - 1)), T = w1 * sz + sp * (ch.length - 1), f = T / (o.len * s);
    const font = `700 ${sz.toFixed(1)}px ${F}`, W = W1.map((w) => (w * sz) / 20), P = []; let d = -T / 2; for (let i = 0; i < ch.length; i++) { const z = ((d + W[i] / 2) / (T / 2)) * f, p = cam.toScreen(...o.at(z)), q0 = cam.toScreen(...o.at(z - 0.02)), q1 = cam.toScreen(...o.at(z + 0.02)); P.push([p[0], p[1], Math.atan2(q1[1] - q0[1], q1[0] - q0[0])]); d += W[i] + sp; }
    const bs = P.map((p) => [p[0] - sz * 0.45, p[1] - sz * 0.45, p[0] + sz * 0.45, p[1] + sz * 0.45]); if (bs.some((b) => big.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]))) return 0; big.push(...bs); if (!P.some((p) => p[0] > -sz && p[0] < cam.w + sz && p[1] > -sz && p[1] < cam.h + sz)) return sz;
    const al = s > 30 ? 0.3 : sz > 34 ? 0.5 : sz > 22 ? 0.66 : 0.9; ctx.save(); ctx.globalAlpha = al; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, sz * 0.13); ctx.strokeStyle = 'rgba(250,243,222,0.9)'; ctx.fillStyle = this.color(o.id, 24);
    for (const pass of [0, 1]) P.forEach((p, i) => { ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(p[2]); if (pass) ctx.fillText(ch[i], 0, 0); else ctx.strokeText(ch[i], 0, 0); ctx.restore(); }); ctx.restore();
    if (al >= 0.9) this.boxes.push(...bs); return sz;
  }
  /** Avant les noms de villes : les puissances, étalées sur leurs terres. CAPITALES en couleur = régime ; italique = géographie ; romain = villes. */
  before() {
    this.boxes = []; const s = this.r.cam.scale, big = []; if (s >= 55 || this.r.sansPays) return this.boxes;
    for (const o of this.powers()) {
      if (o.n < (s < 9 ? 8 : 3)) continue; if (this.spread(o, big) || s >= 22) continue; const sz = clamp(7 + Math.sqrt(o.n) * (s < 9 ? 0.65 : 1), 10.5, 15), [x, y] = this.r.cam.toScreen(o.x, o.y), t = POLITIES[o.id].short.toUpperCase(), hw = t.length * sz * 0.42; if (big.some((q) => x - hw < q[2] && x + hw > q[0] && y - sz * 0.6 < q[3] && y + sz * 0.6 > q[1])) continue;
      if (this.flat(o.x, o.y, t, `700 ${sz}px ${F}`, sz, this.color(o.id), H, s < 9 ? 1 : 2)) big.push(this.boxes[this.boxes.length - 1]);
    }
    return this.boxes;
  }

  /** Après les noms de villes : la géographie. */
  after() {
    const s = this.r.cam.scale, d = data(this.r.game.sites);
    const seas = () => { const z = clamp(s * 0.62, 11, 17); for (const [n, x, y, k] of d.reg) if (k === 'sea') this.flat(x, y, n, `italic ${z}px ${F}`, z, 'rgba(40,86,125,0.9)', 'rgba(235,235,215,0.5)', 2); };
    const land = (up, a) => { for (const [n, x, y, k] of d.reg) if (k === 'land') this.flat(x, y, n, `italic 600 12px ${F}`, 12, `rgba(86,62,34,${a})`, up ? H2 : H, up ? 5 : 2); };
    const river = (all, z) => { for (const [n, L] of d.riv) { if (!all && !BIG.has(n)) continue; for (let i = 0; i < Math.min(4, L.length); i++) if (this.along(L[i], n, `italic 600 ${z}px ${F}`, z, '#1f5f86', 1.2)) break; } };
    const mass = (lv, z) => { for (const [n, L, l] of d.mass) if (l <= lv) this.along(L, n, `italic 600 ${z}px ${F}`, z, '#6b4423', s < 20 ? 1.5 : 4); };
    const pts = () => { for (const [n, x, y, z, w] of d.pts) if (s >= z) this.flat(x, y, n, `italic 600 11.5px ${F}`, 12, w ? '#1f5f86' : 'rgba(86,62,34,0.9)', H, 1); };
    if (s < 9) { for (const [n, x, y] of d.cont) this.flat(x, y, n, `italic 500 12px ${F}`, 12, 'rgba(86,62,34,0.8)', H2, 3); seas(); return; }
    if (s < 22) { mass(1, 12); river(false, 11.5); land(false, 0.8); pts(); seas(); return; }
    for (const [n, L] of this.born()) for (const q of L) if (this.along(q, n, `italic 600 11px ${F}`, 11, '#8a2f1c', 0.8, -9)) break;
    for (const [n, L] of d.routes) for (const q of L) if (this.along(q, n, `italic 600 11px ${F}`, 11, '#8a2f1c', 0.8, -9)) break;
    mass(2, 13); river(true, 12); pts(); if (s < 45) land(true, 0.6); seas();
  }
}
