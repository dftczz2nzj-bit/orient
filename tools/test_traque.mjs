// Un maréchal, ou une armée en mission, détruit les armées ennemies qui parcourent le pays.  node tools/test_traque.mjs
import { Game } from '../js/game.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
for (const cas of ['equil', 'def', 'garder']) {
  const g = new Game(), me = 'mu'; g.start(3, me, 5); g.forceVisible = () => true; const mk = (pid, at, n) => { const U = []; for (let i = 0; i < n; i++) U.push(g.makeUnit(pid, i % 3 ? 'inf' : 'cav', g.sites[at], {}).id); return g.createForce(pid, U, at); };
  for (const f of [...g.forces.values()]) if (f.owner === me || f.owner === 'sa') g.removeForce(f.id); const V = g.sites.filter((s) => s.owner === me && s.kind === 'ville').sort((a, b) => b.pop - a.pop); for (let i = 0; i < 5; i++) mk(me, V[i * 3].index, 9);
  const M = [...g.forces.values()].filter((f) => f.owner === me), G = cas === 'garder' ? null : g.newGroup(g.marshalPool()[0].id); if (G) g.setGroup(G.id, 'posture', cas); g.startWar(me, 'sa');
  const N = g.sites.filter((s) => s.owner === me && s.kind === 'pont'), rnd = () => N[Math.floor(g.rand() * N.length)].index, E = []; for (let i = 0; i < 4; i++) E.push(mk('sa', rnd(), 6).id); const arr = g.arrive; g.arrive = function (f, s, n) { return E.includes(f.id) ? false : arr.call(this, f, s, n); };
  if (!G) for (const f of M) { const R = g.autoTargets(f, 'garder', true).map((x) => x[0]); ok(g.setAuto(f.id, 'garder', R).ok, 'mission de défense'); }
  let m = 0; for (; m < 30 && E.some((i) => g.forces.has(i)); m++) {
    g.t++; for (const i of E) { const f = g.forces.get(i); if (!f) continue; f.morale = Math.max(f.morale, 50); f.mode = 'move'; if (f.at != null && !f.route.length) { const r = g.route(f.at, rnd(), 'sa', false); if (r) f.route = r.path.slice(0, 6); } } for (const f of g.forces.values()) f.provisions = 3;
    if (G) g.groupsMonth([]); else g.autoMonth([]); g.moveForces([]); await g.resolveBattles([], async () => 'auto'); for (const f of g.forces.values()) if (f.owner === me && f.at != null && !f.route.length) f.morale = Math.min(80, f.morale + 8);
  }
  ok(E.every((i) => !g.forces.has(i)) && m < 25, `${cas} : 4 armées de passage détruites en ${m} mois`);
  if (G) { const f = g.groupArmies(G)[0]; f.traque = 'f999'; g.rattraper(); ok(!f.traque, 'plus de proie : la traque cesse'); }
}
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
