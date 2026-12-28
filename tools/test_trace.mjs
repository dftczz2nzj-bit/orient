import assert from 'node:assert';
import { Game } from '../js/game.js';
import { lineOf, forceAt, forcePath } from '../js/trace.js';
const g = new Game(); g.start(3, 'gb', 5);
const land = g.roads.find((r) => r.kind === 'land'), L = lineOf(g, land.a, land.b, false, 'gb'), A = g.sites[land.a], B = g.sites[land.b];
assert(L.length > 4); assert.deepEqual(L[0], [A.x, A.y]); assert.deepEqual(L.at(-1), [B.x, B.y]);
const c = g.coastIdx(); let long = 0, n = 0;
for (let i = 0; i < c.length; i += 7) for (let j = 3; j < c.length; j += 11) { const u = c[i], v = c[j]; if (u === v || !(g.seaDist(u, true)[v] < Infinity)) continue; const S = lineOf(g, u, v, true, 'gb'); n++; if (S.length > 2) long++; assert.deepEqual(S.at(-1), [g.sites[v].x, g.sites[v].y]); }
assert(long > n * 0.8, `${long}/${n} trajets suivent les voies`);
const f = [...g.forces.values()].find((x) => x.at != null); f.edge = { from: land.a, to: land.b, km: 100, done: 50 }; f.at = null; f.route = [land.b];
const p = forceAt(g, f); assert(p.every(Number.isFinite)); assert(forcePath(g, f).length > 2);
console.log('tout va bien');
const port = (n) => g.sites.find((s) => s.name === n).index, m = port('Madras'), s = port('Surat');
const h = lineOf(g, m, s, true, 'gb'); assert(Math.min(...h.map((p) => g.sites[m].y)) > 0);
const cher = g.coastIdx().filter((i) => g.sites[i].owner); let perdus = 0; for (const i of cher) if (!(g.seaDist(m, false)[i] < Infinity)) perdus++;
console.log('ports hors de portée par cabotage :', perdus, '/', cher.length);
