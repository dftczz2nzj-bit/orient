// Les visages de la cour : chacun le sien tant qu'il en reste, dans une partie neuve comme dans une ancienne.
import fs from 'fs'; const R = new URL('..', import.meta.url).pathname;
globalThis.fetch = async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(R + u.replace(/\?.*/, ''), 'utf8')) });
const P = await import('../js/portraits.js'), { Game } = await import('../js/game.js'); await new Promise((r) => setTimeout(r, 300));
let bad = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAUX', t); if (!c) bad++; };
const g = new Game(); g.start(3, 'mu', 7); for (let i = 0; i < 30; i++) g.mkPerson('mu', i % 2 ? 'g' : 'v', i % 3 === 0, 'mu');
const rangs = (G) => { const S = new Set(); for (const x of G.courtOf('mu')) if (x.fictional) { const k = `${x.fam}|${!!x.female}|${x.pn}`; if (x.pn == null || S.has(k)) return 0; S.add(k); } return S.size; };
ok(rangs(g) > 30, `partie neuve : ${rangs(g)} rangs différents`);
const d = JSON.parse(JSON.stringify(g.saveData())); for (const x of d.gen) delete x.pn; const h = new Game(); h.loadData(d); ok(rangs(h) === rangs(g), 'ancienne partie : rangs rendus'); ok(h.courtOf('mu').filter((x) => x.fictional).every((x) => P.portraitUrl('v', x)), 'tous ont un portrait');
process.exit(bad ? 1 : 0);
