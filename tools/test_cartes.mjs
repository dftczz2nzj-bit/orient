// Missions à plusieurs cibles, paix exigée et démobilisation.
import { Game } from '../js/game.js';
import assert from 'node:assert';
const g = new Game(); g.start(3, 'mu', 5); const me = g.player, P = g.polities[me]; P.gold = 1e6; g.recompute();
const foe = g.alive().map((x) => x.id).filter((q) => q !== me && g.countOwned(q) > 8 && g.sites.some((s) => s.owner === q && g.adj[s.index].some((e) => g.sites[e.to].owner === me)))[0];
assert(foe, 'il faut un voisin'); g.declareWar ? g.declareWar(me, foe, []) : (g.pair(me, foe).war = true); assert(g.atWar(me, foe));
// démobiliser
{ const before = g.units.size, s = g.sites.find((x) => x.owner === me && g.garrisonUnits(x).some((u) => u.cls !== 'ship'));
  const u = g.garrisonUnits(s).find((x) => x.cls !== 'ship'); u.merc = true; const up = g.upkeepOf(g.mergeGroups ? g.mercIds() : []); assert(up > 0);
  const o = g.demobilize(g.mercIds()); assert(o.units === 1 && g.units.size === before - 1 && !g.mercIds().length); console.log('mercenaire renvoyé :', o.men, 'hommes,', o.up.toFixed(1), 'or/mois'); }
{ const ids = []; const s = g.sites[P.capital]; for (const id of s.garrison) if (g.units.get(id).cls !== 'ship') ids.push(id);
  const f = g.createForce(me, ids.slice(0, 1), s.index, null); g.demobilize([...f.units]); assert(!g.forces.has(f.id), 'la force vide disparaît'); }
// plusieurs cibles
{ const f = [...g.forces.values()].find((x) => x.owner === me && !g.isFleet(x)) || g.createForce(me, [g.garrisonUnits(g.sites.find((x) => x.owner === me && g.garrisonUnits(x).some((y) => y.cls !== 'ship'))).find((y) => y.cls !== 'ship').id], g.sites.find((x) => x.owner === me && g.garrisonUnits(x).some((y) => y.cls !== 'ship')).index, null);
  const T = g.autoTargets(f, 'garder', true).slice(0, 3); assert(T.length === 3);
  let r = g.setAuto(f.id, 'garder', T.map(([i]) => String(i))); assert(r.ok, r.reason); assert.equal(f.auto.list.length, 3); assert(f.auto.list.includes(f.auto.to));
  r = g.setAuto(f.id, 'garder', String(T[1][0])); assert(r.ok); assert.deepEqual(f.auto.list, [T[1][0]]);
  assert(!g.setAuto(f.id, 'garder', []).ok);
  assert(g.setAuto(f.id, 'harceler', [foe]).ok); assert(g.setAuto(f.id, 'garder', T.map(([i]) => i)).ok);
  const t3 = g.sites.find((s) => s.region === T[2][0] && s.owner === me && s.kind !== 'pont'); t3.siege = { by: foe, prog: 1 }; g.autoChoose(f, f.auto); assert.equal(f.auto.to, T[2][0], 'la province assiégée passe devant'); delete t3.siege; t3.siege = null;
  // ancienne sauvegarde : une seule cible, sans liste
  delete f.auto.list; const notes = []; g.autoMonth(notes); assert(f.auto); console.log('missions à plusieurs cibles : ok'); }
// paix exigée
{ g.addScore(me, foe, -g.warGap(me, foe)); assert.equal(g.warGap(me, foe), 0); assert(!g.demandPlan(foe).ready); assert(!g.demand(foe, []).ok);
  g.addScore(me, foe, 60); const plan = g.demandPlan(foe); assert(plan.ready && plan.gap >= 60);
  const ids = []; for (let k = 0; k < 40; k++) { const q = g.demandPlan(foe, ids), e = q.sites.filter((x) => !x.why && !ids.includes(x.i) && x.cost <= q.left).sort((a, b) => a.cost - b.cost)[0]; if (!e || ids.length >= 4) break; ids.push(e.i); }
  assert(ids.length >= 2, 'des lieux à exiger');
  const gold = g.polities[foe].gold, mine = g.countOwned(me); const r = g.demand(foe, ids, true); assert(r.ok, r.reason);
  assert(ids.every((i) => g.sites[i].owner === me) && g.countOwned(me) === mine + ids.length && !g.atWar(me, foe)); assert(g.polities[foe].gold <= gold); console.log('paix : ', ids.length, 'lieux et', r.gold, 'or'); }
// la capitale s'exige aussi, et un royaume peut disparaître
{ const G = new Game(); G.start(3, 'mu', 5); const val = (x) => G.sites.reduce((a, s) => a + (s.owner === x && s.kind !== 'mer' && !G.cachee(s) ? G.prixLieu(s) : 0), 0), q = G.alive().map((x) => x.id).find((x) => x !== 'mu' && G.countOwned(x) > 4 && val(x) < 95); for (const s of G.sites) G.known && (G.isKnown = () => true);
  G.pair('mu', q).war = true; G.addScore('mu', q, 1e5);
  const cap = G.polities[q].capital; for (const s of G.sites) if (s.owner === q) s.coastal = true; // tout à portée, pour l'essai
  const all = G.demandPlan(q).sites.map((e) => e.i); assert(all.includes(cap)); const r = G.demand(q, all); assert(r.ok, r.reason); assert(G.sites[cap].owner === 'mu' && !G.polities[q].alive); console.log('royaume annexé :', all.length, 'lieux'); }
console.log('tout va bien');
