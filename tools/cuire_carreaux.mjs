// Cuit le fond de la carte (mer, côtes, terre, relief, neige, forêts, fleuves) en carreaux par mois et par finesse, avec le vrai moteur du jeu (js/carreaux.js les affiche).
// À relancer si le fond, les calques ou le climat changent. Usage : serveur sur 8790, puis
//   node tools/cuire_carreaux.mjs <playwright> <dossier des planches> [mois...]   puis   python3 -I tools/couper_carreaux.py <dossier des planches>
import fs from 'node:fs';
const [pw = 'playwright', out = '/tmp/planches', ...ms] = process.argv.slice(2), { chromium } = await import(pw).then((m) => m.default || m); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader'] }), p = await b.newPage({ viewport: { width: 393, height: 760 }, hasTouch: true, isMobile: true }); p.on('dialog', (d) => d.dismiss()); p.on('pageerror', (e) => console.log('ERREUR', e.message));
await p.goto('http://localhost:8790/'); await p.waitForFunction(() => window.__jeu?.ui?.renderer?.baked, null, { timeout: 60000 }); await p.waitForTimeout(1500);
await p.evaluate(() => { const R = window.__jeu.ui.renderer; R.sansCarreaux = true; R.draw = () => {}; R.fluide = true; window.__dev = false; });
const { NIV, PX, FIN } = await p.evaluate(async () => { const C = await import('/js/carreaux.js'); return { NIV: C.NIV, PX: C.PX, FIN: C.FIN }; });
for (const m of ms.length ? ms.map(Number) : [...Array(12).keys()]) for (const K of NIV) {
  const n = 4, { W, H } = await p.evaluate(([K, PX]) => import('/js/geo.js').then((G) => ({ W: Math.ceil(G.WORLD_W * K / PX), H: Math.ceil(G.WORLD_H * K / PX) })), [K, PX]);
  for (let j = 0; j < H; j += n) for (let i = 0; i < W; i += n) {
    const f = `${out}/${K}_${m}_${i}_${j}.png`; if (fs.existsSync(f)) continue;
    const u = await p.evaluate(async ([K, PX, FIN, m, i, j, nx, ny]) => {
      const R = window.__jeu.ui.renderer, G = await import('/js/geo.js'), dpr = PX / 256, s = K / dpr, w = nx * 256, h = ny * 256, cx = (i * 256 + w / 2) / s, cy = (j * 256 + h / 2) / s;
      R.LA = { fond: 0.62, calques: 0.62, vivants: 1, scenes: 0.62, territoire: 0.62, routes: 0.62, noms: 1, lieux: 1 }; R.seasonA = 1; R.seasonYear = 'n';
      const cam = { cx, cy, w, h, scale: s, toScreen: (x, y) => [(x - cx) * s + w / 2, (y - cy) * s + h / 2] }, cv = document.createElement('canvas'); cv.width = nx * PX; cv.height = ny * PX; const x = cv.getContext('2d');
      const t = () => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); let tard = 0; const mf = { mois: m, an: 1700 }; R._mf = mf; R.majFond = () => { tard++; return () => {}; };
        R.ailleurs(x, cam, dpr, () => { x.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w / 2 - cx * s), dpr * (h / 2 - cy * s)); x.beginPath(); x.rect(0, 0, G.WORLD_W, G.WORLD_H); x.clip(); R.fondBas(); R.fondHaut(); }); R._mf = null; };
      // on redessine jusqu'à ce que plus aucune image ne manque
      const C = await import('/js/calques.js'), S = await import('/js/saisons.js'), v = [cx - w / 2 / s - 1, cy - h / 2 / s - 1, cx + w / 2 / s + 1, cy + h / 2 / s + 1];
      for (let k = 0; k < 200; k++) { t(); const ok = C.calquesPrets(m, { shift: 0, dT: 0 }, v, K, () => {}) && S.teinteMois('mer', m, () => {}, true) && S.teinteMois('neige', m, () => {}, true) && [...(R.ltiles?.values() || [])].every((q) => q.im || q.err); if (ok) break; await new Promise((r) => setTimeout(r, 150)); if (k === 199) throw Error('images manquantes'); }
      t(); return cv.toDataURL('image/png');
    }, [K, PX, FIN, m, i, j, Math.min(n, W - i), Math.min(n, H - j)]);
    fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
  }
  console.log('mois', m, 'finesse', K);
}
await b.close();
