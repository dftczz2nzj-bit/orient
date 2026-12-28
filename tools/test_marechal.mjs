// Retour en garnison, groupes d'armées et maréchal.
import assert from 'node:assert';
import { Game } from '../js/game.js';
import { concerns } from '../js/bilan-tour.js';

function partie() {
  const g = new Game(); g.start(3, 'mu', 5);
  const base = [...g.forces.values()].find((f) => f.owner === 'mu' && !g.isFleet(f) && f.at != null);
  for (let i = 0; i < 3; i++) { const U = g.forceUnits(base).map((u) => g.makeUnit('mu', u.cls, g.sites[base.at], { culture: u.culture })); g.createForce('mu', U.map((u) => u.id), base.at); }
  return g;
}
const armees = (g) => [...g.forces.values()].filter((f) => f.owner === 'mu' && !g.isFleet(f));
const hommes = (g) => [...g.units.values()].filter((u) => u.owner === 'mu').reduce((a, u) => a + u.men, 0);

// ---------- garnison ----------
for (const mode of ['proche', 'agitees']) {
  const g = partie(), n = armees(g).length, avant = hommes(g), P = g.garde(mode);
  assert(P.go.length, 'des départs');
  assert.equal(hommes(g), avant, 'personne ne se perd');
  for (let t = 0; t < 120 && armees(g).some((f) => f.garde != null); t++) { g.t++; g.moveForces([]); g.gardeMonth([]); }
  for (const s of g.sites) if (s.owner === 'mu') for (const id of s.garrison) assert(g.units.get(id).site === s.index);
  console.log(mode, ':', n, 'armées →', P.towns, 'villes, au plus', P.months, 'mois ; en campagne ensuite :', armees(g).length, '; sans place', Math.round(P.over));
  assert.equal(armees(g).filter((f) => f.garde != null).length, 0, 'tout le monde est arrivé');
}

// ---------- maréchal en paix puis en guerre ----------
const g = partie();
let x = g.marshalPool()[0];
assert(x, 'quelqu’un à nommer');
const G = g.newGroup(x.id);
assert(G && g.marshalOf(G) === x && g.groupArmies(G).length === armees(g).length);
assert(!g.isIdle(x) && g.postOf(x) === 'marechal');
console.log('paix :', G.log.slice(0, 3).join(' | '));
g.startWar('mu', 'sa');
const R = g.groupRegions(G, true); assert(R.length, 'des provinces ennemies');
const cible = [...R].sort((a, b) => b[2] - a[2])[0]; g.setGroup(G.id, 'att', cible[0]);
console.log('guerre, attaque', cible[1], ':', G.log.join(' | '));
for (let t = 0; t < 30 && !g.over; t++) await g.endTurn(async () => 'auto');
console.log('après 30 mois :', g.groupArmies(G).length, 'armées,', G.log.join(' | '));
const S = JSON.parse(JSON.stringify(g.saveData())), h = new Game(); h.loadData(S);
assert.equal(h.armyGroups.length, 1); assert(h.marshalOf(h.armyGroups[0]), 'le maréchal revient avec la partie');
const f = h.groupArmies(h.armyGroups[0])[0];
if (f) { h.stopForce(f.id); assert(!f.grp, 'un ordre direct retire l’armée du groupe'); }
h.dissolveGroup(G.id); assert(h.isIdle(h.gen.get(x.id)) && [...h.forces.values()].every((q) => !q.grp));
assert(concerns({ p: ['mu', 'sa'], text: 'x' }, h) && !concerns({ p: ['sa'], text: 'x' }, h) && concerns({ type: 'gold', text: 'Emprunt remboursé' }, h));
console.log('tout va bien');
