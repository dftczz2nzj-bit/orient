// Battre le rappel, troupes en formation, partage des frontières.
import assert from 'node:assert';
import { Game } from '../js/game.js';
import { partage, lignes, poidsDe } from '../js/frontieres.js';
const g = new Game(); g.start(3, 'mu', 5); const me = 'mu';
g.garde('proche'); for (let t = 0; t < 120 && [...g.forces.values()].some((f) => f.garde != null); t++) { g.t++; g.moveForces([]); g.gardeMonth([]); }
const cap = g.polities.mu.capital, hommes = () => [...g.units.values()].filter((u) => u.owner === me).reduce((a, u) => a + u.men, 0);
const P = g.musterPlan(cap, 20000); assert(P.go.length && P.total >= 5000, 'des garnisons à rappeler');
const avant = hommes(); g.muster(cap, 20000); assert.equal(hommes(), avant);
for (let t = 0; t < 120 && [...g.forces.values()].some((f) => f.owner === me && f.rally === cap && f.at !== cap); t++) { g.t++; g.moveForces([]); }
const A = [...g.forces.values()].filter((f) => f.owner === me && f.at === cap && !g.isFleet(f));
console.log(g.sites[cap].name, ':', P.go.length, 'garnisons,', Math.round(P.now), 'sur place,', Math.round(P.total), 'en tout, en', P.months, 'mois →', A.map((f) => Math.round(g.forceMen(f))).join(' + '));
assert(A.length && A.reduce((a, f) => a + g.forceMen(f), 0) > 0.8 * P.total);
const ville = g.sites.find((s) => s.owner === me && g.recruitReq(s.index, 'inf') === null); g.polities.mu.gold = 1e6; assert(g.recruit(ville.index, 'inf'));
const F = g.forming(); assert(F.length && g.readyDate(F[0].q.left).year >= g.year);
const p = partage(g, new Uint8Array(1000 * 1000).fill(1)), L = lignes(p);
assert(L.length > 5 && p.ids.length > 3 && poidsDe(g, g.sites[cap]) > 2); console.log(L.length, 'tronçons de frontière,', p.ids.length - 1, 'nations');
console.log('tout va bien');
