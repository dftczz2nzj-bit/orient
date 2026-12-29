import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7); const me = g.player; g.polities[me].gold = 1e6;
const mine = g.sites.filter((s) => s.owner === me && s.kind === 'ville');
let A, B; for (const a of mine) { B = mine.find((b) => g.lienPlan(a.index, b.index).ok && g.lienPlan(a.index, b.index).km > 80); if (B) { A = a; break; } }
assert.ok(B); const avant = g.route(A.index, B.index, me)?.km ?? Infinity, P = g.lienPlan(A.index, B.index), n = g.roads.length;
assert.ok(g.relier(A.index, B.index).ok); assert.ok(!g.relier(A.index, B.index).ok, 'un seul chantier');
for (let k = 0; k < P.months; k++) g.liensMois([]);
assert.equal(g.roads.length, n + 1); assert.ok(g.roadAt(A.index, B.index)); assert.ok(g.route(A.index, B.index, me).km < avant);
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert.ok(h.roadAt(A.index, B.index)); assert.equal(h.roads.length, n + 1);
await h.endTurn(() => 'auto');
h.start(3, 'mu', 7); assert.equal(h.roads.length, n); assert.ok(!h.adj[A.index].some((e) => e.to === B.index));
console.log('routes neuves ok', A.name, B.name, Math.round(P.km), 'km', P.cost, 'or');
