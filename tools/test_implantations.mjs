import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7);
const me = g.player, p = g.polities[me];
const town = g.sites.find((s) => s.owner === me && s.name === 'Delhi');
p.gold = 1e6; p.col = 0; assert.ok(!g.defricher(town.index).ok, 'sans colons, rien');
p.col = 1000; const pop = town.pop, avant = g.siteParts(town).base;
assert.ok(g.defricher(town.index).ok); assert.ok(!g.defricher(town.index).ok, 'un chantier à la fois');
for (let k = 0; k < 6; k++) g.implantMois([]);
assert.equal(town.defr, 1); assert.ok(town.pop >= pop + 90); assert.ok(g.siteParts(town).base > avant);
// une route marchande par mer doit survivre à l'agrandissement de la carte
const N = g.sites.length; const route = { path: [town.index, town.index + N] }; p.essai = route;
// fonder : un emplacement libre près de Delhi
let spot = null;
for (let r = 0.3; r < 1.3 && !spot; r += 0.05) for (let a = 0; a < 6.28 && !spot; a += 0.3) { const q = g.fondPlan(town.lat + r * Math.sin(a), town.lon + r * Math.cos(a)); if (q.ok) spot = q; }
assert.ok(spot, 'un emplacement libre');
const auto = g.nomVille(spot.lat, spot.lon, spot.cote); assert.ok(auto && !g.sites.some((s) => s.name === auto), 'nom automatique libre');
assert.equal(g.fonder(spot.lat, spot.lon).nom, auto); assert.ok(!g.fondPlan(spot.lat, spot.lon).ok, 'déjà pris');
for (let k = 0; k < 24; k++) g.implantMois([]);
const v = g.sites.at(-1), n1 = v.index; assert.ok(n1 - N <= 2 && g.sites.slice(N, n1).every((s) => s.car), 'la ville, et au plus deux carrefours');
assert.equal(v.name, auto); assert.ok(g.renommerVille(n1, 'Nouvelle-Ville')); assert.equal(v.owner, me); assert.ok(g.adj[n1].length >= 1); assert.deepEqual(route.path, [town.index, town.index + n1 + 1]);
assert.ok(g.route(town.index, n1, me), 'on peut y aller');
delete p.essai;
for (let k = 0; k < 6; k++) await g.endTurn(() => 'auto');
assert.ok(v.pop > 0);
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData())));
assert.equal(h.sites.length, g.sites.length); assert.equal(h.sites[n1].name, 'Nouvelle-Ville'); assert.equal(h.sites[n1].owner, v.owner); assert.equal(h.sites[town.index].defr, 1); assert.ok(h.adj[n1].length >= 1);
await h.endTurn(() => 'auto');
h.start(3, 'mu', 7); assert.equal(h.sites.length, N);
console.log('implantations ok', v.pop, Math.round(spot.lat * 100) / 100, Math.round(spot.lon * 100) / 100);
// cité fluviale : sans colons, pas chère, avec son embarcadère
{ const m = new Game(); m.start(3, 'mu', 7); const q = m.polities[m.player]; q.col = 0; q.gold = 2000;
  const d = m.sites.find((s) => s.owner === m.player && s.name === 'Delhi'), R = m.riverNet();
  let P = null; for (let n = 0; n < R.P.length && !P; n++) { const [la, lo] = R.P[n]; if (Math.hypot(la - d.lat, lo - d.lon) < 2.5) { const x = m.citePlan(la, lo); if (x.ok) P = x; } }
  assert.ok(P, 'un bord de fleuve libre'); assert.ok(!m.citePlan(d.lat + 40, d.lon).ok);
  const N = m.sites.length; assert.ok(m.fonderCite(P.lat, P.lon).ok); assert.equal(q.gold, 1200);
  for (let k = 0; k < 6; k++) m.implantMois([]);
  const n1 = m.sites.length - 1; assert.ok(n1 - N <= 2); assert.ok(m.hasQuai(n1), 'on peut embarquer'); assert.equal(m.sites[n1].slots, 1);
  const h = new Game(); h.loadData(JSON.parse(JSON.stringify(m.saveData()))); assert.ok(h.hasQuai(n1)); assert.equal(h.sites[n1].slots, 1);
  console.log('cité fluviale ok', m.sites[n1].name, P.fleuve); }
// actions groupées : défricher plusieurs villes d'un coup, dans la limite des colons
{ const m = new Game(); m.start(3, 'mu', 7); const q = m.polities[m.player]; q.gold = 1e6; q.col = 250;
  const ids = m.sites.filter((s) => s.owner === m.player && s.kind === 'ville').map((s) => s.index);
  assert.equal(m.massPlan('d|', ids).n, 2); const r = m.massDo('d|', ids); assert.equal(r.n, 2); assert.ok(q.col === 50);
  console.log('défrichements groupés ok'); }
