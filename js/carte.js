// Carte simple et tactile : les provinces, leurs noms, et ce qu'on y choisit du doigt (cibles d'une mission, lieux exigés à la paix).
import { dessinerDetail } from './carte_detail.js';
import { POLITIES } from './data/polities.js';
import { getLandMask, TW, TH } from './territory.js';
import { WORLD_W } from './geo.js';

const K = TW / WORLD_W;
const CACHE = new WeakMap();
/** Pour chaque case de la grille, le lieu le plus proche : la province d'un pays est celle de ce lieu. */
function cells(g) {
  let c = CACHE.get(g.sites); if (c) return c;
  const near = new Int32Array(TW * TH).fill(-1), dist = new Float64Array(TW * TH).fill(Infinity), S = g.sites;
  const lieux = S.filter((s) => s.kind !== 'mer' && s.kind !== 'pont' && g.regions[s.region]);
  for (const s of lieux) { const x = Math.min(TW - 1, Math.max(0, Math.round(s.x * K))), y = Math.min(TH - 1, Math.max(0, Math.round(s.y * K))), i = y * TW + x; near[i] = s.index; dist[i] = 0; }
  const essai = (i, x, y, j) => { const n = near[j]; if (n < 0 || n === near[i]) return; const dx = x - S[n].x * K, dy = y - S[n].y * K, d = dx * dx + dy * dy; if (d < dist[i]) { dist[i] = d; near[i] = n; } };
  for (let tour = 0; tour < 2; tour++) {
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const i = y * TW + x; if (x) essai(i, x, y, i - 1); if (y) { essai(i, x, y, i - TW); if (x) essai(i, x, y, i - TW - 1); if (x < TW - 1) essai(i, x, y, i - TW + 1); } }
    for (let y = TH - 1; y >= 0; y--) for (let x = TW - 1; x >= 0; x--) { const i = y * TW + x; if (x < TW - 1) essai(i, x, y, i + 1); if (y < TH - 1) { essai(i, x, y, i + TW); if (x) essai(i, x, y, i + TW - 1); if (x < TW - 1) essai(i, x, y, i + TW + 1); } }
  }
  const centres = [];
  for (const r of g.regions) { const L = lieux.filter((s) => s.region === r.id); if (!L.length) continue; const mx = L.reduce((a, s) => a + s.x, 0) / L.length, my = L.reduce((a, s) => a + s.y, 0) / L.length; const c0 = L.reduce((a, s) => (Math.hypot(s.x - mx, s.y - my) < Math.hypot(a.x - mx, a.y - my) ? s : a)); centres.push({ r: r.id, s: c0.index, name: r.name, x: (mx + c0.x) / 2 * K, y: (my + c0.y) / 2 * K, n: L.length }); }
  c = { near, centres }; CACHE.set(g.sites, c); return c;
}
const teinte = (r) => { const h = (r * 137.508) % 360, f = (n) => { const k = (n + h / 30) % 12, a = 0.32 * 0.56; return Math.round(255 * (0.56 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };

/** La carte « Provinces » posée sur la carte principale : teintes, frontières et noms. */
let calque = null;
export function calqueProvinces(g) {
  if (calque?.sites === g.sites) return calque;
  const { near, centres } = cells(g), land = getLandMask(), S = g.sites, img = document.createElement('canvas'); img.width = TW; img.height = TH;
  const ictx = img.getContext('2d'), data = ictx.createImageData(TW, TH), d = data.data;
  for (let i = 0, p = 0; i < TW * TH; i++, p += 4) {
    const n = near[i]; if (n < 0 || !land[i]) continue;
    const a = i % TW < TW - 1 ? near[i + 1] : n, b = i + TW < TW * TH ? near[i + TW] : n, bord = a >= 0 && b >= 0 && (S[a].region !== S[n].region || S[b].region !== S[n].region);
    const c = bord ? [45, 25, 10] : teinte(S[n].region); d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = bord ? 235 : 135;
  }
  ictx.putImageData(data, 0, 0);
  return (calque = { sites: g.sites, img, centres: centres.map((c) => ({ r: c.r, name: c.name, x: c.x / K, y: c.y / K, n: c.n })).sort((x, y) => y.n - x.n), w: TW / K, h: TH / K });
}
/** La province sous un point de la carte (coordonnées du monde), ou null en mer. */
export function provinceEn(g, x, y) { const gx = Math.floor(x * K), gy = Math.floor(y * K); if (gx < 0 || gy < 0 || gx >= TW || gy >= TH) return null; const i = gy * TW + gx, n = cells(g).near[i]; return n < 0 || !getLandMask()[i] ? null : g.sites[n].region; }

/**
 * o : { title, hint(), sel(site), can(site), owner(site) → [r,g,b] | null, dots() → [{i,label,on,ok}], focus: [lieux],
 *       detail: fond détaillé (fleuves) et zoom fort, trait() → [[x, y], [x, y]] | null,
 *       tapRegion(r), tapSite(i), tapPoint(x, y), pin() → [x, y] | null, panel() → html, act(k, el) }.  Renvoie { redraw, close }.
 */
export function openCarte(g, o) {
  document.getElementById('carte')?.remove();
  const el = document.createElement('div'); el.id = 'carte';
  el.innerHTML = `<div class="c-head"><div class="grow"><b></b><small></small></div><button data-cact="zin">＋</button><button data-cact="zout">－</button><button data-cact="close">✕</button></div><canvas></canvas><div class="c-foot"></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), foot = el.querySelector('.c-foot');
  const { near, centres } = cells(g), land = getLandMask(), S = g.sites;
  const img = document.createElement('canvas'); img.width = TW; img.height = TH; const ictx = img.getContext('2d'), data = ictx.createImageData(TW, TH);
  const view = { k: 1, x: 0, y: 0 }; let W = 0, H = 0, raf = 0;

  // vue stratégique : la couleur de chaque nation, telle qu'elle serait après ce que l'on coche
  function peindreNations() {
    const d = data.data, P = o.strategic();
    for (let i = 0, p = 0; i < TW * TH; i++, p += 4) {
      const n = P.own[i]; let c;
      if (n < 0) c = [157, 180, 189];
      else {
        c = n ? o.nation?.(P.ids[n]) || POLITIES[P.ids[n]].rgb : [232, 221, 192];
        const a = i % TW < TW - 1 ? P.own[i + 1] : n, b = i + TW < TW * TH ? P.own[i + TW] : n;
        if ((a >= 0 && a !== n) || (b >= 0 && b !== n)) c = [40, 26, 16];
      }
      d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255;
    }
    ictx.putImageData(data, 0, 0);
  }
  /** Routes et places à vous : de quoi juger si ce qu'on prend se défend. */
  function reseau() {
    const px = (s) => [view.x + s.x * K * view.k, view.y + s.y * K * view.k];
    ctx.beginPath();
    for (let i = 0; i < S.length; i++) for (const e of g.adj[i] || []) if (e.kind === 'land' && e.to > i && g.isKnown(i)) { const [x1, y1] = px(S[i]), [x2, y2] = px(S[e.to]); if (Math.max(x1, x2) < 0 || Math.min(x1, x2) > W || Math.max(y1, y2) < 0 || Math.min(y1, y2) > H) continue; ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
    ctx.strokeStyle = 'rgba(60,38,20,.6)'; ctx.lineWidth = 1.3; ctx.stroke();
    for (const s of S) {
      if (s.owner !== g.player || !s.rang || s.rang === 'nu') continue; const [x, y] = px(s), q = s.rang === 'cit' ? 9 : 7;
      ctx.fillStyle = s.rang === 'cit' ? '#c8372d' : s.rang === 'bast' ? '#178a86' : '#2f5d8c'; ctx.fillRect(x - q, y - q, 2 * q, 2 * q); ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 2; ctx.strokeRect(x - q, y - q, 2 * q, 2 * q);
    }
  }
  function peindre() {
    if (o.strategic) return peindreNations();
    const d = data.data, col = new Map();
    const couleur = (n) => {
      let c = col.get(n); if (c) return c; const s = S[n], r = s.region;
      c = (o.owner && o.owner(s)) || teinte(r);
      if (o.sel?.(s)) c = [236, 190, 70]; else if (o.can && !o.can(s)) c = [Math.round(c[0] * 0.3 + 60), Math.round(c[1] * 0.3 + 56), Math.round(c[2] * 0.3 + 48)];
      col.set(n, c); return c;
    };
    for (let i = 0, p = 0; i < TW * TH; i++, p += 4) {
      const n = near[i]; let c;
      if (!land[i] || n < 0) c = [38, 52, 66];
      else {
        c = couleur(n);
        const a = i % TW < TW - 1 ? near[i + 1] : n, b = i + TW < TW * TH ? near[i + TW] : n;
        if (a >= 0 && b >= 0 && (S[a].region !== S[n].region || S[b].region !== S[n].region)) c = [45, 33, 20];
        else if (o.owner && a >= 0 && b >= 0 && (S[a].owner !== S[n].owner || S[b].owner !== S[n].owner)) c = [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55];
      }
      d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 255;
    }
    ictx.putImageData(data, 0, 0);
  }
  function dessiner() {
    raf = 0; const dpr = cv.width / W;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#26343f'; ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = view.k < 2.5;
    if (o.detail) dessinerDetail(ctx, g, K, view, W, H, dpr, o.navig); else ctx.drawImage(img, view.x, view.y, TW * view.k, TH * view.k);
    const trait = o.trait?.();
    if (trait) { ctx.beginPath(); for (const L of (Array.isArray(trait[0]?.[0]) ? trait : [trait])) L.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](view.x + x * K * view.k, view.y + y * K * view.k)); ctx.setLineDash([8, 5]); ctx.lineWidth = 4; ctx.strokeStyle = '#e0483a'; ctx.stroke(); ctx.setLineDash([]); }
    if (o.strategic && !o.nu) reseau();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const prises = [], libre = (x, y, w, h) => !prises.some((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < (q[3] + h) / 2);
    const texte = (t, x, y, taille, couleur) => { ctx.font = `700 ${taille}px Georgia, serif`; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(20,14,8,.85)'; ctx.strokeText(t, x, y); ctx.fillStyle = couleur; ctx.fillText(t, x, y); };
    // les points d'abord, puis les prix (jamais masqués), enfin les noms là où il reste de la place
    const prix = [];
    for (const q of o.dots ? o.dots() : []) {
      const s = S[q.i], x = view.x + s.x * K * view.k, y = view.y + s.y * K * view.k; if (x < -30 || y < -30 || x > W + 30 || y > H + 30) continue;
      ctx.beginPath(); ctx.arc(x, y, q.small ? 2.5 : q.on ? 10 : q.ok ? 8 : 4, 0, 7); ctx.fillStyle = q.on ? '#f4c542' : q.ok || q.small ? '#f3ead2' : '#4a3d2c'; ctx.fill(); ctx.lineWidth = q.small ? 1 : 2; ctx.strokeStyle = '#1b150d'; ctx.stroke();
      if (!q.small) prises.push([x, y, 14, 14]);
      if (q.label && (q.ok || q.on)) { prix.push([q.label, x, y - 17, q.on ? '#ffe08a' : '#fff']); prises.push([x, y - 17, 18, 12]); }
      prix.push([null, x, y + 17, s.name, q.on]);
    }
    if (view.k * TW > W * 2.2) for (const [t, x, y, nom, on] of [...prix].sort((a, b) => (b[4] ? 1 : 0) - (a[4] ? 1 : 0))) { if (t !== null) continue; ctx.font = '700 11px Georgia, serif'; const w = ctx.measureText(nom).width + 4; const place = [[x, y], [x + w / 2 + 12, y - 17], [x - w / 2 - 12, y - 17]].find(([a, b]) => libre(a, b, w, 12)); if (place) { prises.push([...place, w, 12]); texte(nom, ...place, 11, '#f3ead2'); } }
    for (const [t, x, y, c] of prix) if (t !== null) texte(t, x, y, 11, c);
    const pin = o.pin?.();
    if (pin) { const x = view.x + pin[0] * K * view.k, y = view.y + pin[1] * K * view.k; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fillStyle = '#e0483a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff6dd'; ctx.stroke(); }
    const ordre = o.strategic || o.detail ? [] : [...centres].sort((a, b) => (o.sel?.(S[b.s]) ? 1 : 0) - (o.sel?.(S[a.s]) ? 1 : 0) || (o.can?.(S[b.s]) ? 1 : 0) - (o.can?.(S[a.s]) ? 1 : 0) || b.n - a.n);
    for (const c of ordre) {
      const x = view.x + c.x * view.k, y = view.y + c.y * view.k; if (x < -40 || y < -20 || x > W + 40 || y > H + 20) continue;
      ctx.font = '700 12px Georgia, serif'; const w = ctx.measureText(c.name).width + 6;
      if (!libre(x, y, w, 15)) continue; prises.push([x, y, w, 15]);
      texte(c.name, x, y, 12, o.can && !o.can(S[c.s]) ? '#bdb29c' : '#fff6dd');
    }
  }
  const draw = () => { if (!raf) raf = requestAnimationFrame(dessiner); };
  const panneau = () => { el.querySelector('.c-head b').textContent = o.title; el.querySelector('.c-head small').textContent = o.hint ? o.hint() : ''; foot.innerHTML = o.panel ? o.panel() : ''; };
  const redraw = () => { panneau(); taille(); if (!o.detail) peindre(); draw(); };
  const close = () => { el.remove(); removeEventListener('resize', onSize); o.onClose?.(); };
  function taille() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return;
    if (W) { view.x += (w - W) / 2; view.y += (h - H) / 2; }
    W = w; H = h; const dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  }
  const onSize = () => { taille(); draw(); }; addEventListener('resize', onSize);

  function cadrer() {
    const L = (o.focus && o.focus.length ? o.focus : S.filter((s) => s.owner === g.player)).filter(Boolean);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const s of L.length ? L : S) { x0 = Math.min(x0, s.x * K); x1 = Math.max(x1, s.x * K); y0 = Math.min(y0, s.y * K); y1 = Math.max(y1, s.y * K); }
    view.k = Math.max(W / TW, Math.min(o.detail ? 120 / K : 5, Math.min(W / (x1 - x0 + 70), H / (y1 - y0 + 70))));
    view.x = W / 2 - (x0 + x1) / 2 * view.k; view.y = H / 2 - (y0 + y1) / 2 * view.k;
  }
  const zoom = (f, cx = W / 2, cy = H / 2) => { const k = Math.max(Math.min(W / TW, H / TH), Math.min(o.detail ? 500 / K : 9, view.k * f)), r = k / view.k; view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; view.k = k; draw(); };
  function toucher(x, y) {
    if (o.tapSite && o.dots) {
      let best = null, bd = 26;
      for (const q of o.dots()) { const d = Math.hypot(view.x + S[q.i].x * K * view.k - x, view.y + S[q.i].y * K * view.k - y) - (q.ok || q.on ? 6 : 0); if (d < bd) { bd = d; best = q; } }
      if (best) { o.tapSite(best.i); redraw(); return; }
      if (!o.tapRegion && !o.tapPoint) return;
    }
    const gx = Math.floor((x - view.x) / view.k), gy = Math.floor((y - view.y) / view.k); if (gx < 0 || gy < 0 || gx >= TW || gy >= TH) return;
    const i = gy * TW + gx, n = near[i];
    if (o.tapPoint) { o.tapPoint((x - view.x) / view.k / K, (y - view.y) / view.k / K); redraw(); return; }
    if (n < 0 || !land[i]) return;
    o.tapRegion?.(S[n].region, n); redraw();
  }
  const P = new Map(); let bouge = 0, ecart = 0;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture?.(e.pointerId); P.set(e.pointerId, pos(e)); if (P.size === 1) bouge = 0; else bouge = 99; ecart = 0; });
  cv.addEventListener('pointermove', (e) => {
    const a = P.get(e.pointerId); if (!a) return; const b = pos(e); P.set(e.pointerId, b);
    if (P.size === 1) { view.x += b[0] - a[0]; view.y += b[1] - a[1]; bouge += Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); draw(); }
    else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (ecart) zoom(d / ecart, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); ecart = d; }
  });
  const fin = (e) => { const a = P.get(e.pointerId); P.delete(e.pointerId); ecart = 0; if (a && e.type === 'pointerup' && !P.size && bouge < 10) toucher(...pos(e)); };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...pos(e)); }, { passive: false });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cact]'); if (!b) return; e.stopPropagation(); const k = b.dataset.cact;
    if (k === 'close') close(); else if (k === 'zin') zoom(1.5); else if (k === 'zout') zoom(1 / 1.5); else { o.act?.(k, b); if (el.isConnected) redraw(); }
  });
  panneau(); taille(); cadrer(); peindre(); draw();
  return { redraw, close };
}
