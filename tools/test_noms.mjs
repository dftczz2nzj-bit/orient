// Noms des armées et des flottes : node tools/test_noms.mjs
import assert from 'node:assert/strict'; import { Game } from '../js/game.js'; import { deLieu, aLieu } from '../js/engine/util.js';
assert.equal(deLieu('Agra'), 'd’Agra'); assert.equal(deLieu('Le Caire'), 'du Caire'); assert.equal(deLieu('Yangzhou'), 'de Yangzhou'); assert.equal(deLieu('Hanoï'), 'de Hanoï'); assert.equal(aLieu('Le Caire'), 'au Caire'); assert.equal(deLieu('Ōsaka'), 'd’Ōsaka');
const sans = (g) => { const S = new Set(); for (const f of g.forces.values()) { const k = f.owner + '|' + f.name; assert(!S.has(k), 'doublon ' + k); S.add(k); assert(f.name && !/undefined| de [AEIOU]/.test(f.name), f.name); } };
const g = new Game(); g.start(1, 'pt', 9); for (let i = 0; i < 24; i++) { await g.endTurn(() => 'def'); sans(g); }
for (const f of g.forces.values()) if (/^(\d+e )?armée/i.test(f.name)) assert(!g.isFleet(f) || g.forceUnits(f).some((u) => u.cls !== 'ship'), f.name);
// ancienne sauvegarde
const d = JSON.parse(JSON.stringify(g.saveData())); delete d.fn; for (const f of d.forces) f.name = 'Armée de Goa'; const h = new Game(); h.loadData(d); sans(h); for (const f of h.forces.values()) assert.equal(/flotte/i.test(f.name), h.isFleet(f), f.name);
// sauvegarde d'aujourd'hui : rien ne bouge, nom choisi compris
const f0 = [...g.forces.values()].find((f) => f.owner === 'pt'); f0.name = 'Les Lions'; const k = new Game(); k.loadData(JSON.parse(JSON.stringify(g.saveData()))); for (const [id, f] of g.forces) assert.equal(k.forces.get(id).name, f.name);
console.log([...h.forces.values()].filter((f) => ['pt', 'vi', 'mk'].includes(f.owner)).map((f) => f.name).join(' ; ')); console.log('tout va bien');
