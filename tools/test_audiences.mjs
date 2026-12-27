import { Game } from '../js/game.js';
import { PLUS_ALL, ASKS } from '../js/engine/audiences.js';
import { PLUS } from '../js/data/audiences_plus.js';
const assert = (c, m) => { if (!c) throw new Error(m || 'échec'); };
globalThis.window = { __dev: true };
const images = new Set(['academie', 'brigands', 'cadeau', 'canal', 'epidemie', 'fete', 'foire', 'frontiere', 'grain', 'grenier', 'impot', 'incendie', 'peuple', 'querelle', 'refugies', 'savant', 'solde', 'travaux', 'volontaires']);
// chaque ligne est bien formée : des choix par paires, des effets entièrement compris
const rows = [...Object.entries(PLUS).filter(([c]) => c !== 'suites').flatMap(([c, L]) => L.map((e, i) => [`${c}_${i}`, e])), ...Object.entries(PLUS.suites).map(([k, e]) => [`s_${k}`, e])];
for (const [k, [tgt, m, img, title, text, ...ch]] of rows) {
  assert('vgpxqfn'.includes(tgt) && typeof m === 'number' && images.has(img) && title && text, k);
  assert(ch.length >= 4 && ch.length % 2 === 0, `choix ${k}`);
  for (let i = 1; i < ch.length; i += 2) {
    const rest = ch[i].replace(/\?\d+\([^)]*\)\([^)]*\)|>\w+(:\d+)?|(c|p|r|t|q|f|o|rep|l|L|rel|m)[+-][\d.]+/g, '').trim(); assert(!rest, `effet incompris « ${rest} » dans ${k}`);
    for (const s of ch[i].matchAll(/>(\w+)/g)) assert(PLUS.suites[s[1]], `suite inconnue ${s[1]} dans ${k}`);
    for (const t of [...ch[i].matchAll(/(?<![a-zA-Z])(c|p|r|t|q)[+-]/g)]) if (!ch[i].includes('rep') || t[1] !== 'r') assert('vgp'.includes(tgt), `effet de ville hors d’une ville : ${k}`);
  }
}
assert(new Set(rows.map((r) => r[1][3])).size === rows.length, 'deux affaires ont le même titre');
console.log(PLUS_ALL.length, 'affaires ;', Object.entries(PLUS).map(([c, L]) => `${c} ${Array.isArray(L) ? L.length : Object.keys(L).length}`).join(', '));
// chacune s'affiche et se répond, choix par choix
const cultures = {}; const g = new Game();
const { POLITIES } = await import('../js/data/polities.js');
for (const want of ['eu', 'ar', 'pe', 'hi', 'bu', 'sk', 'zh', 'no', 'ja', 'ko', 'ma', 'af']) {
  let p = null; for (let era = 1; era <= 5 && !p; era++) { g.start(era, 'mg', 5); p = Object.keys(POLITIES).find((q) => POLITIES[q].culture === want && g.sites.some((s) => s.owner === q && s.kind === 'ville')); if (p) g.start(era, p, 5); }
  assert(p, `aucun royaume ${want}`); const c = g.cultOf(p); let n = 0;
  await g.endTurn(() => undefined);
  for (const k of PLUS_ALL) {
    const t = ASKS[k].make(g); if (!t) continue;
    for (let i = 0; i < ASKS[k].ch.length; i++) {
      const u = ASKS[k].make(g); g.polities[p].gold = 1e6; const a = { id: `t${k}${i}`, k, t: g.t, c: 100, ...u }; g.asks = [a];
      const v = g.askView(a), txt = v.title + v.text + v.choices.map((x) => x.n + x.e).join(''); assert(!/undefined|NaN|\{|\bnull\b/.test(txt), `texte ${k} : ${txt}`);
      const r = g.answerAsk(a.id, i); assert(r.ok && !/undefined|NaN/.test(r.text), `réponse ${k} : ${r.text || r.reason}`); n++;
    }
  }
  cultures[c] = n; assert(Number.isFinite(g.polities[p].gold) && g.sites.every((s) => Number.isFinite(s.pop) && Number.isFinite(s.content) && Number.isFinite(s.food)), `nombres cassés ${p}`);
}
console.log('choix essayés par culture', JSON.stringify(cultures));
// en partie : pas de répétition pendant longtemps, et les histoires reviennent
g.start(1, 'mg', 3); const seen = new Map(); let total = 0, rep = 0, suites = 0;
for (let i = 0; i < 300; i++) {
  await g.endTurn(() => undefined); g.over = null;
  for (const a of [...g.asks]) { total++; if (a.k.startsWith('s_')) suites++; if (seen.has(a.k) && ASKS[a.k].plus) rep++; seen.set(a.k, 1); g.answerAsk(a.id, 0); g.asks = g.asks.filter((x) => x !== a); }
}
console.log(total, 'audiences en 300 mois,', seen.size, 'différentes,', rep, 'reprises,', suites, 'suites');
assert(total > 70 && rep < total * 0.05);
const h = new Game(); g.askNext = [{ k: 's_meteore', at: g.t + 3, s: g.sites.findIndex((s) => s.owner === 'mg') }]; h.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert(h.askNext.length === 1);
console.log('tout va bien');
