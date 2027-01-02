// Carte simple et tactile : les provinces, leurs noms, et ce qu'on y choisit du doigt (cibles d'une mission, lieux exigés à la paix).
import { scene, dessinerScene, sousLeDoigt } from './carte_detail.js';
import { POLITIES } from './data/polities.js';
import { resImg } from './icons.js';
import { getLandMask, TW, TH } from './territory.js';
import { WORLD_W } from './geo.js';

const K = TW / WORLD_W, PAPIER = '#fbf4de';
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
 * La carte des décisions, plein écran. On glisse, on pince, on zoome autant qu'on veut.
 * o : { title, hint(), sel(site), can(site), owner(site) → [r,g,b] | null, dots() → [{i,label,on,ok}], focus: [lieux],
 *       detail: villes, routes et fleuves dessinés (sinon les provinces), trait() → points | [points…] | null,
 *       choix() → objets choisis, tapObjet(objets, point) : villes, routes et fleuves se touchent ; tete : boutons de l'en-tête,
 *       tapRegion(r), tapSite(i), tapPoint(x, y), pin() → [x, y] | null, panel() → html, act(k, el) }.  Renvoie { redraw, close, vers }.
 */
export function openCarte(g, o) {
  document.getElementById('carte')?.remove();
  const el = document.createElement('div'); el.id = 'carte';
  el.innerHTML = `<div class="c-head"><div class="grow"><b></b><small></small></div><span class="c-tete"></span><button data-cact="close" aria-label="Fermer">✕</button></div><div class="c-vue"><canvas></canvas><div class="c-zoom"><button data-cact="zin" aria-label="Rapprocher">＋</button><button data-cact="zout" aria-label="Éloigner">－</button><button data-cact="zall" aria-label="Tout voir">⤢</button></div><div class="c-foot"></div></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), foot = el.querySelector('.c-foot');
  const { near, centres } = cells(g), land = getLandMask(), S = g.sites;
  const img = document.createElement('canvas'); img.width = TW; img.height = TH; const ictx = img.getContext('2d'), data = ictx.createImageData(TW, TH);
  const view = { k: 1, x: 0, y: 0 }; let W = 0, H = 0, raf = 0, C = scene(g, o.terres?.());
  // pendant le geste, on déplace la dernière image ; la carte nette revient dès que le doigt s'arrête
  const photo = document.createElement('canvas'), pctx = photo.getContext('2d'); let pv = null, repos = 0, dernier = 0;
  const ZMAX = 9000 / K, ZMIN = () => Math.min(W / TW, H / TH) * 0.9;

  // vue stratégique : la couleur de chaque nation, telle qu'elle serait après ce que l'on coche
  function peindreNations() {
    const d = data.data, P = o.strategic();
    for (let i = 0, p = 0; i < TW * TH; i++, p += 4) {
      const n = P.own[i]; let c;
      if (n < 0) { d[p + 3] = 0; continue; }
      else {
        c = n ? o.nation?.(P.ids[n]) || POLITIES[P.ids[n]].rgb : [232, 221, 192];
        const a = i % TW < TW - 1 ? P.own[i + 1] : n, b = i + TW < TW * TH ? P.own[i + TW] : n;
        if ((a >= 0 && a !== n) || (b >= 0 && b !== n)) c = [40, 26, 16];
      }
      d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 225;
    }
    ictx.putImageData(data, 0, 0);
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
      if (!land[i] || n < 0) { d[p + 3] = 0; continue; }
      {
        c = couleur(n);
        const a = i % TW < TW - 1 ? near[i + 1] : n, b = i + TW < TW * TH ? near[i + TW] : n;
        if (a >= 0 && b >= 0 && (S[a].region !== S[n].region || S[b].region !== S[n].region)) c = [45, 33, 20];
        else if (o.owner && a >= 0 && b >= 0 && (S[a].owner !== S[n].owner || S[b].owner !== S[n].owner)) c = [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55];
      }
      d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = 225;
    }
    ictx.putImageData(data, 0, 0);
  }
  function dessiner() {
    raf = 0; clearTimeout(repos); dernier = performance.now(); const dpr = cv.width / W, e = view.k * K, pris = [];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#a3bcc3'; ctx.fillRect(0, 0, W, H);
    const dots = o.dots ? o.dots() : [], fond = o.detail ? null : (c) => { c.imageSmoothingEnabled = true; c.drawImage(img, 0, 0, TW / K, TH / K); };
    if (!o.detail) for (const q of dots) if (!q.small) { const s = S[q.i]; pris.push([view.x + s.x * e, view.y + s.y * e, 14, 14]); }
    dessinerScene(ctx, g, C, { x: view.x, y: view.y, e }, { W, H, dpr, pris, fond, sobre: !o.detail && !(o.strategic && !o.nu), sel: o.choix?.() || [], force: o.detail ? new Set(dots.filter((q) => q.on).map((q) => q.i)) : null, redraw: () => draw() });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (o.couche) { o.couche(ctx, { x: view.x, y: view.y, e, W, H }); photo.width = cv.width; photo.height = cv.height; pctx.drawImage(cv, 0, 0); pv = { ...view }; return; }
    const trait = o.trait?.();
    if (trait) { ctx.beginPath(); for (const L of (Array.isArray(trait[0]?.[0]) ? trait : [trait])) L.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](view.x + x * e, view.y + y * e)); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(251,244,222,.95)'; ctx.stroke(); ctx.setLineDash([9, 8]); ctx.lineWidth = 4.5; ctx.strokeStyle = '#e0483a'; ctx.stroke(); ctx.setLineDash([]); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const libre = (x, y, w, h) => !pris.some((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < (q[3] + h) / 2);
    const texte = (t, x, y, taille, couleur) => { ctx.font = `700 ${taille}px Georgia, serif`; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(20,14,8,.85)'; ctx.strokeText(t, x, y); ctx.fillStyle = couleur; ctx.fillText(t, x, y); };
    // les points d'abord, puis les prix (jamais masqués), enfin les noms là où il reste de la place
    const prix = [];
    for (const q of dots) {
      const s = S[q.i], x = view.x + s.x * e, y = view.y + s.y * e; if (x < -30 || y < -30 || x > W + 30 || y > H + 30 || (q.small && o.detail)) continue;
      ctx.beginPath(); ctx.arc(x, y, q.small ? 2.5 : q.on ? 10 : q.ok ? 9 : o.detail ? 7 : 4, 0, 7); if (o.detail && !q.on) { ctx.strokeStyle = PAPIER; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#1f7a4d'; ctx.lineWidth = 3; ctx.stroke(); } else { ctx.fillStyle = q.on ? '#f4c542' : q.ok || q.small ? '#f3ead2' : '#4a3d2c'; ctx.fill(); ctx.lineWidth = q.small ? 1 : 2; ctx.strokeStyle = '#1b150d'; ctx.stroke(); }
      if (q.label && (q.ok || q.on)) { prix.push([q.label, x, y - 17, q.on ? '#ffe08a' : '#fff']); pris.push([x, y - 17, 18, 12]); }
      if (q.cur) { ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); }
      if (q.img) { const im = icone(q.img, draw); if (im) { ctx.drawImage(im, x - 12, y - 12, 24, 24); if (q.on) { ctx.beginPath(); ctx.arc(x, y, 13, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = '#f4c542'; ctx.stroke(); } } }
      if (!o.detail) prix.push([null, x, y + 17, s.name, q.on]);
    }
    if (view.k * TW > W * 2.2) for (const [t, x, y, nom, on] of [...prix].sort((a, b) => (b[4] ? 1 : 0) - (a[4] ? 1 : 0))) { if (t !== null) continue; ctx.font = '700 11px Georgia, serif'; const w = ctx.measureText(nom).width + 4; const place = [[x, y], [x + w / 2 + 12, y - 17], [x - w / 2 - 12, y - 17]].find(([a, b]) => libre(a, b, w, 12)); if (place) { pris.push([...place, w, 12]); texte(nom, ...place, 11, '#f3ead2'); } void on; }
    for (const [t, x, y, c] of prix) if (t !== null) texte(t, x, y, 11, c);
    const pin = o.pin?.(); if (pin) epingle(ctx, view.x + pin[0] * e, view.y + pin[1] * e, pin[2], (pin[3] || []).map((L) => L.map(([a, b]) => [view.x + a * e, view.y + b * e])));
    const ordre = o.strategic || o.detail || o.couche ? [] : [...centres].sort((a, b) => (o.sel?.(S[b.s]) ? 1 : 0) - (o.sel?.(S[a.s]) ? 1 : 0) || (o.can?.(S[b.s]) ? 1 : 0) - (o.can?.(S[a.s]) ? 1 : 0) || b.n - a.n);
    for (const c of ordre) {
      const x = view.x + c.x * view.k, y = view.y + c.y * view.k; if (x < -40 || y < -20 || x > W + 40 || y > H + 20) continue;
      ctx.font = '700 13px Georgia, serif'; const w = ctx.measureText(c.name).width + 6;
      if (!libre(x, y, w, 15)) continue; pris.push([x, y, w, 15]);
      texte(c.name, x, y, 13, o.can && !o.can(S[c.s]) ? '#bdb29c' : '#fff6dd');
    }
    photo.width = cv.width; photo.height = cv.height; pctx.drawImage(cv, 0, 0); pv = { ...view };
  }
  function glisser() {
    raf = 0; if (!pv || performance.now() - dernier > 420) return dessiner();
    const dpr = cv.width / W, r = view.k / pv.k; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#a3bcc3'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = true;
    ctx.drawImage(photo, (view.x - pv.x * r) * dpr, (view.y - pv.y * r) * dpr, cv.width * r, cv.height * r);
    clearTimeout(repos); repos = setTimeout(draw, 90);
  }
  const draw = () => { if (raf) cancelAnimationFrame(raf); raf = requestAnimationFrame(dessiner); }, geste = () => { if (!raf) raf = requestAnimationFrame(glisser); };
  const panneau = () => { el.querySelector('.c-head b').textContent = o.title; el.querySelector('.c-head small').textContent = o.hint ? o.hint() : ''; el.querySelector('.c-tete').innerHTML = o.tete ? o.tete() : ''; const y = foot.scrollTop; foot.innerHTML = o.panel ? o.panel() : ''; foot.scrollTop = y; foot.hidden = !foot.innerHTML; el.style.setProperty('--foot', `${foot.offsetHeight}px`); };
  const redraw = (neuf = false) => { if (neuf) C = scene(g, o.terres?.()); panneau(); taille(); if (!o.detail) peindre(); draw(); };
  const close = () => { el.remove(); clearTimeout(repos); removeEventListener('resize', onSize); o.onClose?.(); };
  function taille() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === W && h === H)) return;
    if (W) { view.x += (w - W) / 2; view.y += (h - H) / 2; }
    W = w; H = h; const dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  }
  const onSize = () => { taille(); draw(); }; addEventListener('resize', onSize);

  /** Cadre la carte sur des points, au-dessus du panneau. */
  function cadrer(L, max = o.detail || o.couche ? 60 / K : 5) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const s of L.length ? L : S) { x0 = Math.min(x0, s.x * K); x1 = Math.max(x1, s.x * K); y0 = Math.min(y0, s.y * K); y1 = Math.max(y1, s.y * K); }
    const bas = Math.min(foot.offsetHeight, H * 0.45), h = H - bas;
    view.k = Math.max(ZMIN(), Math.min(max, Math.min(W / (x1 - x0 + 30), h / (y1 - y0 + 30))));
    view.x = W / 2 - (x0 + x1) / 2 * view.k; view.y = h / 2 - (y0 + y1) / 2 * view.k;
  }
  /** Va voir des points (lieux, bout de route…), sans trop zoomer. */
  const vers = (L, max) => { if (L.length) { cadrer(L, max ? max / K : Math.max(view.k, 40 / K)); draw(); } };
  const zoom = (f, cx = W / 2, cy = H / 2, doux = false) => { const k = Math.max(ZMIN(), Math.min(ZMAX, view.k * f)), r = k / view.k; view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; view.k = k; (doux ? geste : draw)(); };
  function toucher(x, y) {
    const X = (x - view.x) / view.k / K, Y = (y - view.y) / view.k / K;
    if (o.tapSite && o.dots) {
      let best = null, bd = 30;
      for (const q of o.dots()) { const d = Math.hypot(view.x + S[q.i].x * K * view.k - x, view.y + S[q.i].y * K * view.k - y) - (q.ok || q.on ? 6 : 0); if (d < bd) { bd = d; best = q; } }
      if (best) { o.tapSite(best.i); redraw(); return; }
      if (!o.tapRegion && !o.tapPoint && !o.tapObjet) return;
    }
    const gx = Math.floor((x - view.x) / view.k), gy = Math.floor((y - view.y) / view.k); if (gx < 0 || gy < 0 || gx >= TW || gy >= TH) return;
    const i = gy * TW + gx, n = near[i];
    if (o.tapObjet) { o.tapObjet(sousLeDoigt(g, C, X, Y, view.k * K), { x: X, y: Y, terre: !!land[i] }); redraw(); return; }
    if (o.tapPoint) { o.tapPoint(X, Y); redraw(); return; }
    if (n < 0 || !land[i]) return;
    o.tapRegion?.(S[n].region, n); redraw();
  }
  const P = new Map(); let bouge = 0, ecart = 0, taptap = 0, elan = null;
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => { cancelAnimationFrame(elan); elan = null; cv.setPointerCapture?.(e.pointerId); P.set(e.pointerId, [...pos(e), e.timeStamp, 0, 0]); if (P.size === 1) bouge = 0; else bouge = 99; ecart = 0; });
  cv.addEventListener('pointermove', (e) => {
    const a = P.get(e.pointerId); if (!a) return; const b = pos(e), dt = Math.max(1, e.timeStamp - a[2]); P.set(e.pointerId, [b[0], b[1], e.timeStamp, (b[0] - a[0]) / dt, (b[1] - a[1]) / dt]);
    if (P.size === 1) { bouge += Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); view.x += b[0] - a[0]; view.y += b[1] - a[1]; geste(); }
    else { const [p, q] = [...P.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (ecart) { view.x += (b[0] - a[0]) / 2; view.y += (b[1] - a[1]) / 2; zoom(d / ecart, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, true); } ecart = d; }
  });
  const fin = (e) => {
    const a = P.get(e.pointerId); P.delete(e.pointerId); ecart = 0; if (!a || e.type !== 'pointerup' || P.size) return;
    if (bouge < 10) { const p = pos(e), t = performance.now(); if (t - taptap < 280) { taptap = 0; return zoom(2.2, ...p); } taptap = t; return toucher(...p); }
    let [, , t, vx, vy] = a; if (bouge > 90 || e.timeStamp - t > 60) { if (bouge === 99) return; } if (Math.hypot(vx, vy) < 0.25 || e.timeStamp - t > 60) return;
    const suite = () => { view.x += vx * 16; view.y += vy * 16; vx *= 0.93; vy *= 0.93; glisser(); elan = Math.hypot(vx, vy) > 0.03 && el.isConnected ? requestAnimationFrame(suite) : null; }; suite();
  };
  cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...pos(e), true); }, { passive: false });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cact]'); if (!b) return; e.stopPropagation(); const k = b.dataset.cact;
    if (k === 'close') close(); else if (k === 'zin') zoom(1.8); else if (k === 'zout') zoom(1 / 1.8); else if (k === 'zall') { cadrer(S.filter((s) => s.owner === g.player)); draw(); } else { o.act?.(k, b); if (el.isConnected) redraw(); }
  });
  panneau(); taille(); { const L = (o.focus && o.focus.length ? o.focus : S.filter((s) => s.owner === g.player)).filter(Boolean); cadrer(L); } if (!o.detail) peindre(); draw();
  /** S'approche d'un point si la carte est vue de trop loin pour viser juste. */
  const proche = (p, e = 40) => { if (view.k * K < e * 0.8) vers([p], e); };
  return { redraw, close, vers, proche };
}
/** L'image d'une ressource, chargée une fois ; la carte se redessine quand elle arrive. */
const IMGS = new Map();
function icone(r, fait) { let im = IMGS.get(r); if (!im) { im = new Image(); im.onload = fait; im.src = /src="([^"]+)"/.exec(resImg(r))[1]; IMGS.set(r, im); } return im.complete && im.naturalWidth ? im : null; }
/** vers : le tracé de chaque chemin, en points de l'écran. */
/** Une épingle à l'endroit exact, le nom de la ville à naître au-dessus, et en pointillés les chemins qui la relieront. */
export function epingle(ctx, x, y, nom = '', vers = []) {
  ctx.save(); ctx.lineCap = 'round';
  for (const L of vers) { ctx.beginPath(); L.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.setLineDash([]); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(251,244,222,.95)'; ctx.stroke(); ctx.setLineDash([2, 7]); ctx.lineWidth = 3; ctx.strokeStyle = '#7a4a24'; ctx.stroke(); } ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x - 4, y - 10, x - 13, y - 14, x - 13, y - 25); ctx.arc(x, y - 25, 13, Math.PI, 0); ctx.bezierCurveTo(x + 13, y - 14, x + 4, y - 10, x, y); ctx.fillStyle = '#e0483a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = PAPIER; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y - 25, 4.5, 0, 7); ctx.fillStyle = PAPIER; ctx.fill();
  if (nom) { ctx.font = '700 15px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const w = ctx.measureText(nom).width + 16; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 66, w, 24, 7); ctx.fillStyle = PAPIER; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#7a4a24'; ctx.stroke(); ctx.fillStyle = '#2a1a10'; ctx.fillText(nom, x, y - 53.5); }
  ctx.restore();
}
