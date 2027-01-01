// Mission « Explorer et rallier », provinces qui se densifient seules.  node tools/test_rallier.mjs
import { Game } from '../js/game.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
{
  const g = new Game(); g.start(1, 'et', 7); const f = [...g.forces.values()].filter((x) => x.owner === 'et' && !g.isFleet(x)).sort((a, b) => g.forceMen(b) - g.forceMen(a))[0], T = g.autoTargets(f, 'rallier');
  ok(T[0][0] === '*' && T.length > 1, `cibles : ${T.slice(0, 5).map((t) => t[1]).join(', ')}`); ok(g.setAuto(f.id, 'rallier', ['*']).ok, 'mission lancée'); const n0 = g.countOwned('et'), N = []; let k0 = 0; for (const v of g.vis) if (v) k0++;
  for (let t = 0; t < 72 && !g.over; t++) { g.polities.et.gold = 800; const s = await g.endTurn(() => 'auto'); for (const n of s?.notes || []) if (n.text.includes(f.name) || /se rallie|est soumis/.test(n.text)) N.push(`${t} ${n.text}`); if (!g.forces.has(f.id)) break; }
  let k1 = 0; for (const v of g.vis) if (v) k1++; console.log(N.slice(0, 30).join('\n')); ok(N.filter((n) => /se rallie|est soumis/.test(n)).length >= 4, `en six ans : ${n0} lieux, puis ${g.countOwned('et')}`); ok(k1 > k0, `lieux connus : ${k0}, puis ${k1}`);
}
{
  const g = new Game(); g.start(1, 'et', 7); const r = g.sites[g.polities.et.capital].region; g.setVocation(r, { but: 'nourrir' }); const de = () => g.sites.filter((s) => s.owner === 'et' && s.region === r && s.kind !== 'pont' && !g.cachee(s)).length, a = de(), N = [];
  for (let t = 0; t < 96 && !g.over; t++) { g.polities.et.gold = Math.max(g.polities.et.gold, 1500); const s = await g.endTurn(() => 'auto'); for (const n of s?.notes || []) if (/nouveau village se fonde|ouvre |bonne place/.test(n.text)) N.push(`${t} ${n.text}`); }
  console.log(N.slice(0, 20).join('\n')); ok(N.some((n) => /nouveau village/.test(n)), `${g.regions[r].name} : ${a} lieux, puis ${de()} en huit ans`);
  const h = new Game(); h.start(1, 'et', 7); h.setVocation(r, { but: 'nourrir', neuf: 0 }); for (let t = 0; t < 30; t++) { h.polities.et.gold = 1500; await h.endTurn(() => 'auto'); } ok(!(h.fondees || []).some((d) => h.sites.find((s) => s.id === d.id)?.owner === 'et' && h.sites.find((s) => s.id === d.id)?.region === r), 'sans la case, aucun nouveau village');
}
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
