import assert from 'node:assert';
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 5); g.startWar('mu', 'sa');
const base = [...g.forces.values()].find((f) => f.owner === 'mu' && !g.isFleet(f) && f.at != null);
const A = [base];
for (let i = 0; i < 2; i++) { const U = g.forceUnits(base).map((u) => { const c = g.makeUnit('mu', u.cls, g.sites[base.at], { culture: u.culture }); c.men = u.men; c.force = null; return c; }); const f = g.createForce('mu', U.map((u) => u.id), base.at); A.push(typeof f === 'object' ? f : g.forces.get(f)); }
for (const f of A) for (const u of g.forceUnits(f)) u.men = u.max = 4000;
const T = g.autoTargets(base, 'prendre', true); assert(T.length, 'des régions à prendre');
const R = T.find(([r]) => g.sites.filter((s) => s.region === r && s.owner === 'sa' && s.kind !== 'pont').length >= 3) || T[0];
for (const f of A) assert(g.setAuto(f.id, 'prendre', R[0]).ok);
g.autoMonth([]);
const goal = (f) => (f.route.length ? f.route[f.route.length - 1] : f.at), B = A.map(goal);
console.log(R[1], '→', B.map((i) => g.sites[i].name).join(' / '));
assert.equal(new Set(B).size, 3, 'trois armées, trois places');
g.autoMonth([]); assert.equal(new Set(A.map(goal)).size, 3, 'elles gardent chacune la leur');
console.log('tout va bien');
