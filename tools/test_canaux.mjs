import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7);
const id = (k) => g.byId.get(k), me = g.player, p = g.polities[me];
// sans ouvrage, les navires ne franchissent pas les isthmes
assert.ok(!Number.isFinite(g.seaKm(id('suez').index, id('alexandrie').index, me)), 'Suez fermé');
assert.ok(!(g.seaKm(id('kedah').index, id('patani').index, me) < 1000), 'isthme malais fermé');
// un canal de barges
const towns = g.sites.filter((s) => s.owner === me && s.kind === 'ville'); p.gold = 1e6;
let pair = null;
for (const a of towns) { for (const b of towns) { if (a === b || g.riverOf(b.index)) continue; if (g.canalPlan(a.index, b.index).ok) { pair = [a, b]; break; } } if (pair) break; }
assert.ok(pair, 'un tracé possible');
const [a, b] = pair, plan = g.canalPlan(a.index, b.index), or = p.gold;
assert.ok(g.creuser(a.index, b.index).ok); assert.equal(p.gold, or - plan.cost);
assert.ok(!g.canalPlan(a.index, b.index).ok, 'pas deux fois');
for (let k = 0; k < plan.months; k++) g.canauxMois([]);
assert.ok(a.quai && b.quai, 'embarcadères aux deux bouts');
const leg = g.riverLeg(me, a.index, b.index); assert.ok(leg, 'les barges passent'); assert.ok(leg.len < leg.km / 2);
assert.ok(g.riverPts(a.index, b.index).length > 1);
// Suez : technologie, or, puis les navires passent
id('suez').owner = id('damiette').owner = me; id('suez').tech = 10; id('damiette').tech = 10;
assert.ok(!g.isthmePlan('suez').ok); id('suez').tech = 30;
assert.ok(g.percer('suez').ok);
for (let k = 0; k < 48; k++) g.canauxMois([]);
assert.ok(g.seaKm(id('suez').index, id('alexandrie').index, me) < 800, 'Suez ouvert');
// sauvegarde
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData())));
assert.equal(h.canaux_.length, 2); assert.ok(h.riverLeg(me, a.index, b.index)); assert.ok(h.seaKm(h.byId.get('suez').index, h.byId.get('alexandrie').index, me) < 800);
// une nouvelle partie repart sans canaux
h.start(3, 'mu', 7); assert.ok(!Number.isFinite(h.seaKm(h.byId.get('suez').index, h.byId.get('alexandrie').index, me)));
await g.endTurn(() => 'auto');
console.log('canaux ok', a.name, b.name, Math.round(plan.km), 'km');
