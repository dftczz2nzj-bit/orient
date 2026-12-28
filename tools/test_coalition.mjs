// Coalitions : une seule guerre, un seul score, un seul traité, et la sortie d'un allié.
import { Game } from '../js/game.js';
import assert from 'node:assert';
function setup() {
  const g = new Game(); g.start(3, 'mu', 5); const me = g.player; g.isKnown = () => true;
  const [a, b, c] = g.alive().map((x) => x.id).filter((q) => q !== me && g.countOwned(q) > 8 && !g.pair(me, q).alliance && !g.pair(me, q).lord && !g.lordOf(q));
  for (const q of [a, b, c]) for (const r of [me, a, b, c]) if (q !== r) Object.assign(g.pair(q, r), { truce: 0, alliance: false, war: false });
  g.pair(a, c).alliance = true; g.rand = () => 0.1;
  return { g, me, a, b, c };
}
{ const { g, me, a, b, c } = setup();
  assert(g.declareWar(a, me), 'guerre'); assert(g.atWar(c, me), 'l’allié suit'); assert(g.declareWar(b, me), 'second assaillant');
  const G = g.warGroup(b); assert.equal(g.warGroups().length, 1, 'une seule guerre'); assert(G.foes.includes(a) && G.foes.includes(b) && G.foes.includes(c)); assert.equal(G.lead, a);
  g.addScore(me, a, 20); g.addScore(me, b, 15); g.addScore(c, me, 5);
  assert.equal(g.warGroup(a).gap, g.warGroup(c).gap); assert(g.warGroup(a).gap >= 30);
  const S = g.warSum(c); assert.equal(S.gap, G.gap + g.warGroup(a).gap - G.gap); console.log('une guerre :', G.foes.length, 'adversaires, score', g.warGroup(a).gap);
  // un allié sort seul
  g.addScore(me, c, 20); const solo = g.demandPlan(c, [], me, true); assert(solo.seul && solo.ready && solo.sites.every((e) => g.sites[e.i].owner === c));
  const r = g.demand(c, [], true, me, true); assert(r.ok, r.reason); assert(!g.atWar(me, c) && g.atWar(me, a) && g.atWar(me, b)); assert.equal(g.warGroups().length, 1);
  // le traité général : des lieux chez plusieurs, tout s'arrête
  const P = g.demandPlan(a); assert.deepEqual([...P.cibles].sort(), [a, b].sort()); const pick = [a, b].map((q) => P.sites.find((e) => !e.why && g.sites[e.i].owner === q)).filter(Boolean).map((e) => e.i);
  assert(pick.length >= 1); const r2 = g.demand(a, pick, false, me); assert(r2.ok, r2.reason); assert(!g.atWar(me, a) && !g.atWar(me, b)); assert(pick.every((i) => g.sites[i].owner === me)); console.log('traité général : ok'); }
{ const { g, me, a, b } = setup(); g.declareWar(a, me); g.declareWar(b, me);
  g.addScore(a, me, 40); assert(g.warGroup(b).gap <= -40);
  const ev = g.evaluate('peace', me, a); assert(ev.ok && ev.tribute >= 0); g.propose('peace', me, a); assert(!g.atWar(me, a) && !g.atWar(me, b)); console.log('paix demandée au chef : toute la guerre s’arrête'); }
{ const { g, me, a, b } = setup(); g.declareWar(a, me); g.t += 6; g.declareWar(b, me); assert.equal(g.warGroups().length, 2, 'six mois plus tard, c’est une autre guerre'); }
console.log('tout va bien');
