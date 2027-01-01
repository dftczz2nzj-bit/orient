// « À bâtir » dit tout ce qui se bâtit, et rien d'autre : node tools/test_batir.mjs
import assert from 'node:assert/strict'; import { Game } from '../js/game.js'; const T = {};
for (const [e, p] of [[1, 'pt'], [2, 'dz'], [3, 'mu'], [4, 'mc'], [5, 'gb'], [3, 'kz'], [4, 'nl']]) {
  const g = new Game(); g.start(e, p, 7); if (!g.polities[p]?.alive) continue; g.polities[p].gold = 5000;
  for (let i = 0; i < 25; i++) {
    const B = g.buildables(), said = new Set(), add = (s, c) => said.add(`${s.index}|${c}`); for (const x of B.neuf) { assert(x.n >= 1 && x.n <= g.openSlots(x.s)); x.O.forEach((o) => add(x.s, o.cat)); } B.port.forEach((x) => add(x.s, 'port')); B.mur.forEach((x) => add(x.s, 'wall')); B.pont.forEach((x) => add(x.s, 'def'));
    const real = new Set(); for (const s of g.sites) if (s.owner === p && !g.cachee(s)) for (const c of ['res', 'urb', 'def', 'rel', 'port', 'wall']) if ((c === 'wall' ? s.wall : s.lv[c]) === 0 && g.canBuild(s.index, c, 1).ok) real.add(`${s.index}|${c}`);
    assert.deepEqual([...said].sort(), [...real].sort()); assert.equal(B.mon.length, g.sites.filter((s) => s.owner === p && !g.cachee(s) && g.canMonument(s.index).ok).length); assert.equal(B.col.length, g.sites.filter((s) => s.owner === p && !g.cachee(s) && g.canColony(s.index).ok).length);
    for (const x of B.stuck) assert(x.L.every((o) => !o.ok && o.why)); for (const k of ['neuf', 'port', 'mur', 'pont', 'mon', 'col', 'pal', 'stuck']) T[k] = Math.max(T[k] || 0, B[k].length);
    const x = B.port[0] || B.mur[0] || B.pont[0]; if (x) { const c0 = g.polities[p].gold; if (c0 >= x.o.cost) { assert(g.build(x.s.index, x.o.cat)); assert(!g.buildables()[B.port[0] ? 'port' : B.mur[0] ? 'mur' : 'pont'].some((y) => y.s === x.s)); } }
    const y = B.neuf[0]; if (y && g.polities[p].gold >= y.O[0].cost) { const n = g.openSlots(y.s); assert(g.build(y.s.index, y.O[0].cat)); assert.equal(g.openSlots(y.s), n - 1, 'un chantier réserve sa place'); }
    g.polities[p].gold += 3000; await g.endTurn(() => 'def');
  }
}
console.log('au plus', JSON.stringify(T)); console.log('tout va bien');
