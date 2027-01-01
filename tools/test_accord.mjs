// Gouverneurs et généraux accordés aux peuples.  node tools/test_accord.mjs
import { Game } from '../js/game.js';
import { FACT } from '../js/data/factions.js';
import { affecter } from '../js/engine/affecter.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
ok(JSON.stringify(affecter([[5, 4], [5, 1]])) === '[1,0]' && JSON.stringify(affecter([[-3], [2]])) === '[null,0]' && JSON.stringify(affecter([[], []])) === '[null,null]', 'affectation optimale');
for (const [e, p] of [[3, 'mu'], [1, 'et'], [2, 'ot'], [5, 'gb']]) {
  const g = new Game(); g.start(e, p, 7); const S = JSON.stringify(g.saveData()), t0 = performance.now(), G = g.planGouverneurs(), W = g.planGeneraux(); ok(JSON.stringify(g.saveData()) === S, `${p} : le calcul ne change rien (${Math.round(performance.now() - t0)} ms)`);
  ok(G.apres >= G.avant - 0.3, `contentement visé ${G.avant.toFixed(1)} → ${G.apres.toFixed(1)}, ${G.mouv.length} changements, ${W.mouv.length} généraux, ${G.engager.length} à engager`);
  const n = g.courtOf(p).length, r = g.accorderPostes(); ok(r.gov === G.mouv.length && g.courtOf(p).length === n, 'plan appliqué'); const P = g.polities[p].gov; ok(G.mouv.every((m) => (P[m.r]?.gov || null) === m.x && (!m.x || g.gen.get(m.x).region === m.r)), 'chacun à son poste');
  const O = g.courtOf(p), U = Object.values(P).map((c) => c.gov).filter(Boolean); ok(new Set(U).size === U.length && O.filter((x) => x.region != null).length === U.length && O.every((x) => !(x.region != null && x.force)) && [...g.forces.values()].every((f) => f.owner !== p || !f.general || g.gen.get(f.general).force === f.id), 'personne à deux postes');
  const H = g.planGouverneurs(); ok(H.mouv.length === 0, `un second passage ne change plus rien (${H.mouv.length})`); if (G.engager[0]) { const m = G.engager[0]; ok(g.cultOfPerson(g.gen.get(m.x)) && m.dc >= 2, `à engager : ${g.gen.get(m.x).name}, ${g.cultName(g.cultOfPerson(g.gen.get(m.x)))}, +${m.dc.toFixed(1)}`); }
}
{ // une armée d'Éthiopiens menée par un étranger, et un des leurs à la cour
  const g = new Game(); g.start(3, 'mu', 7); const f = [...g.forces.values()].find((x) => x.owner === 'mu' && !g.isFleet(x) && x.at != null), own = g.cultOfPerson(g.courtOf('mu')[0]); for (const u of g.forceUnits(f)) u.cult = 'hi'; const X = g.courtOf('mu').find((x) => g.cultOfPerson(x) === 'hi') || g.mkPerson(g.homeOf('hi'), 'g', false, 'mu', null); g.vacate(X); X.fam = Object.keys(FACT).find((k) => FACT[k].c === 'hi' && FACT[k].a === 'militaire') || Object.keys(FACT).find((k) => FACT[k].c === 'hi'); X.tact = 6; X.march = 5; X.siege = 5; X.status = 'hired'; X.owner = 'mu';
  for (const o of g.courtOf('mu')) if (o !== X && g.cultOfPerson(o) !== 'hi' && g.isIdle(o)) { if (f.general) g.vacate(g.gen.get(f.general)); g.assignGeneral(f.id, o.id); break; } const avant = g.troopMood(f), W = g.planGeneraux('mu'); const h = W.mouv.find((m) => m.f === f.id); g.accorderPostes('gen'); ok(g.cultOfPerson(g.gen.get(f.general)) === 'hi' && g.troopMood(f) >= avant, `des soldats hindous sous un chef hindou : ${avant.toFixed(2)} → ${g.troopMood(f).toFixed(2)}`); ok(W.apres >= W.avant - 0.01, 'le moral des armées y gagne');
}
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
