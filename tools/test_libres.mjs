import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7); const me = g.player, d = g.sites.find((s) => s.owner === me && s.name === 'Delhi');
for (const kind of ['ville', 'pont']) {
  const s = g.sites.find((x) => x.kind === kind && x.kind !== 'mer'); s.owner = null; s.siege = null;
  for (const f of [...g.forces.values()]) if (f.at === s.index) g.removeForce(f.id);
  if (kind === 'ville') assert.ok(!g.prendreLibre(s.index), 'sans armée, pas de prise gratuite');
  g.createForce(me, [g.makeUnit(me, 'inf', d).id], s.index);
  assert.ok(g.prendreLibre(s.index), kind); assert.equal(s.owner, me);
}
console.log('lieux libres ok');
