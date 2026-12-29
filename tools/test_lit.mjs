import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { NAVIGABLES } from '../js/engine/fleuves.js';
const g = new Game(); g.start(3, 'mu', 7); const me = g.player, q = g.polities[me]; q.gold = 1e7;
const mine = g.sites.filter((s) => s.kind === 'ville' && g.coursDe(s.index).length);
let P = null, A, B;
for (const a of mine) { for (const b of mine) { if (a === b) continue; const o = [a.owner, b.owner]; a.owner = b.owner = me; const p = g.litPlan(a.index, b.index); if (p.ok && p.km > 60) { P = p; A = a; B = b; break; } [a.owner, b.owner] = o; } if (P) break; }
assert.ok(P, 'une portion à aménager'); assert.ok(!g.riverFrom(A.index).has(B.index));
assert.ok(g.amenager(A.index, B.index).ok); for (let k = 0; k < P.months; k++) g.canauxMois([]);
assert.ok(g.riverFrom(A.index).has(B.index), 'les barges passent'); assert.ok(g.riverLeg(me, A.index, B.index));
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert.ok(h.riverFrom(A.index).has(B.index));
// franchissement : une route qui coupe un fleuve donne l'avantage au défenseur
let n = 0, ex = null; for (const r of g.roads) if (r.kind === 'land' && g.franchit(r.a, r.b)) { n++; ex ||= r; }
assert.ok(n > 20 && n < g.roads.length / 4, `routes qui franchissent : ${n}`);
const f = { traverse: ex.b }; assert.ok(g.sites[ex.b].kind === 'pont' || g.aFranchi(f, g.sites[ex.b])); assert.ok(!g.aFranchi(f, g.sites[ex.a]));
console.log('aménagement ok', P.nom, A.name, B.name, Math.round(P.km), 'km ; routes franchissant un fleuve', n, '/', g.roads.length);

// fleuve entier, ou jusqu'à une ville : choisi sur la carte, sans ville à chaque bout
{
  const g = new Game(); g.start(3, 'mu', 7); const me = g.player; g.polities[me].gold = 1e7;
  const nil = 'Nil Bleu', kh = g.byId.get('khartoum');
  assert.equal(g.fleuveA(11.5, 35.0).nom, nil);
  kh.owner = me; const t = g.fleuvePlan(nil); assert.ok(t.ok, t.reason); assert.ok(t.km > 1000);
  assert.ok(g.amenagerFleuve(nil).ok); assert.ok(!g.fleuvePlan(nil).ok);
  for (let k = 0; k < t.months; k++) g.canauxMois([]);
  assert.ok(g.riverNet().noms.includes(nil), 'le fleuve est navigable'); assert.equal(g.riverOf(kh.index) != null, true);
  const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert.ok(h.riverNet().noms.includes(nil));
  // un arrêt à une ville : la portion est plus courte que le fleuve
  let vu = null; for (const nom of new Set(g.sites.flatMap((s) => (s.kind === 'ville' ? g.coursDe(s.index) : [])))) { if (NAVIGABLES.has(nom)) continue; const L = g.arretsDe(nom); if (!L.length) continue; const a = g.sites[L[0]]; a.owner = me; const p = g.fleuvePlan(nom, L[0]), e = g.fleuvePlan(nom); if (p.ok && p.km < e.km) { vu = { nom, a, p }; break; } }
  assert.ok(vu, 'une portion jusqu’à une ville'); assert.ok(g.amenagerFleuve(vu.nom, vu.a.index).ok);
  for (let k = 0; k < vu.p.months; k++) g.canauxMois([]);
  assert.equal(g.riverOf(vu.a.index) != null, true);
  console.log('fleuve entier ok ; arrêt ok', vu.nom, vu.a.name, Math.round(vu.p.km), 'km');
}
