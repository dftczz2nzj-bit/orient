import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
let done = 0;
for (const id of ['ot', 'mu', 'om']) {
  const g = new Game(); g.start(3, id, 5); if (!g.countOwned(id)) continue; for (let i = 0; i < 4; i++) await g.endTurn(() => 'auto');

  const port = g.sites.find((s) => s.owner === id && s.lv.port > 0); if (!port) continue; for (let i = 0; i < 4; i++) g.makeUnit(id, 'ship', port);

  const T = g.corsairTargets(id); assert.ok(T.length, 'des cibles');
  const peace = T.find((t) => !t.war); assert.ok(peace);
  const r = g.corsairLaunch({ i: port.index }, peace.q, id); assert.ok(r.ok, r.reason);
  const f = r.force; assert.ok(g.isFleet(f) && f.auto.k === 'course' && f.auto.pirate);
  assert.equal(g.garrisonUnits(port).filter((u) => u.cls === 'ship').length, 0);
  for (let i = 0; i < 6; i++) await g.endTurn(() => 'auto');
  const h = g.forces.get(f.id);
  if (h) assert.ok(h.auto?.k === 'course', 'la mission tient en paix : ' + JSON.stringify(h.auto));
  if (h && h.at != null) { assert.ok(g.corsairLaunch({ f: h.id }, null, id).ok); assert.equal(h.task, 'crs'); assert.ok(g.corsairRecall(h.id).ok); assert.equal(h.task, null); }
  console.log('corsaires', id, 'tout va bien', h ? 'flotte en vie' : ''); done++;
}
assert.ok(done, 'aucun royaume testé');
