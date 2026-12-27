import { Game } from '../js/game.js';
import { ZONES } from '../js/engine/ralliement.js';
const assert = (c, m) => { if (!c) throw new Error(m || 'échec'); };
const g = new Game(); g.start(1, 'mg', 3); const me = g.player;
for (const r of g.regions) assert(ZONES.some((z) => z[1].includes(r.name)), `province sans grande région : ${r.name}`);
const garr = () => g.sites.filter((s) => s.owner === me && s.garrison.length);
const to = g.polities[me].capital ?? garr()[0].index, total = () => [...g.units.values()].filter((u) => u.owner === me && u.cls !== 'ship').reduce((a, u) => a + u.men, 0);
const o = { fleet: false, scope: 'all', to, keep: true };
const snap = () => JSON.stringify([g.forces.size, g.units.size, garr().length]), s0 = snap(), P = g.rallyPlan(o); assert(snap() === s0, 'l’aperçu a laissé une trace');
const towns = garr().filter((s) => s.index !== to).map((s) => s.index), men = total();
assert(P.go.length, 'personne à faire partir'); g.rally(o); assert(total() === men, 'des hommes ont disparu');
for (const i of towns) assert(g.sites[i].garrison.length >= 1, 'une unité devait rester');
for (let k = 0; k < P.months + 6 && [...g.forces.values()].some((f) => f.owner === me && f.rally != null && f.at !== to); k++) await g.endTurn(() => undefined);
const there = [...g.forces.values()].filter((f) => f.owner === me && f.at === to && !g.isFleet(f));
console.log(P.go.length, 'départs,', P.men, 'hommes,', P.months, 'mois ; au rendez-vous :', there.map((f) => g.forceMen(f)));
assert(there.filter((f) => f.rally === to).length <= 1, 'les arrivants doivent être réunis');
// la sauvegarde garde le rendez-vous
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert([...h.forces.values()].filter((f) => f.rally != null).length === [...g.forces.values()].filter((f) => f.rally != null).length);
console.log('tout va bien');
