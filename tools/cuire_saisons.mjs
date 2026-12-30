// Cuit en images la neige au sol et la teinte de la mer de chaque mois (js/saisons.js). À relancer si le climat change. Usage : serveur sur 8790, puis node tools/cuire_saisons.mjs <chemin de playwright>
import fs from 'node:fs';
const pw = process.argv[2] || 'playwright', { chromium } = await import(pw).then((m) => m.default || m);
const b = await chromium.launch(), p = await b.newPage(); await p.goto('http://localhost:8790/NOTES.md');
for (const k of ['neige', 'mer']) for (let m = 0; m < 12; m++) {
  const u = await p.evaluate(async ([k, m]) => { const S = await import('/js/saisons.js'), c = k === 'mer' ? S.seaLayer(m) : S.snowLayer(m); return c.toDataURL('image/webp', 0.86); }, [k, m]);
  fs.writeFileSync(`assets/v2/saisons/${k}_${m}.webp`, Buffer.from(u.split(',')[1], 'base64'));
}
await b.close();
