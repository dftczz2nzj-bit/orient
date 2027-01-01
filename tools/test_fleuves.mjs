// Fleuves : embarcadères, barges, blocage, sauvegarde.
import { Game } from '../js/game.js';
import { QUAI } from '../js/engine/fleuves.js';
import { CANAL } from '../js/engine/canaux.js';
import { ROAD } from '../js/engine/routes.js';
import { RELAY_MUL } from '../js/data/slots.js';
const g = new Game(); g.start(3, 'mu', 7); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const S = (n) => g.sites.find((s) => s.name === n), a = S('Delhi'), b = S('Patna'), mid = S('Prayag') || S('Kara');
for (const s of [a, b, mid, ...g.riverNet().at.keys()].map((x) => (typeof x === 'number' ? g.sites[x] : x)).filter((q) => q.lon > 74 && q.lon < 87 && q.lat > 23)) s.owner = 'mu';
g.polities.mu.gold = 1e6; g._ov++; 
ok(g.riverOf(a.index) === 'Yamuna' && g.riverOf(b.index) === 'Gange', 'Delhi sur la Yamuna, Patna sur le Gange');
a.lv.port = 0; b.lv.port = 0; a.quai = b.quai = false;
ok(!g.riverLeg('mu', a.index, b.index), 'sans embarcadère, pas de barge');
for (const s of [a, b]) ok(g.build(s.index, 'quai'), `embarcadère commandé à ${s.name}`);
for (let k = 0; k < 4 && !(a.quai && b.quai); k++) await g.endTurn(() => 'auto');
for (const s of [a, b, mid]) s.owner = 'mu';
const L = g.riverLeg('mu', a.index, b.index), R = g.riverLeg('mu', b.index, a.index);
ok(L && R && L.len < R.len && L.len < L.km / 5, `en aval ${L?.km | 0} km pèsent ${L?.len | 0} ; en amont ${R?.len | 0}`);
ok(g.route(a.index, b.index, 'mu').path.join() === String(b.index), 'la route choisit la barge');
const u = g.garrisonUnits(a).find((x) => x.cls !== 'ship') || (await (async () => null)());
if (u) { const f = g.createForce('mu', [u.id], a.index); const eta = g.marchEta(f, [b.index]).m; g.orderMove(f.id, b.index); let n = 0; while (f.at !== b.index && n < 12) { g.moveForces([]); n++; } ok(f.at === b.index && n === eta, `arrivée en ${n} mois (annoncé ${eta})`); }
const M = g.tradeMap(a.index, 'mu'), P = g.tradePath(M, b.index);
ok(g.riverBonus(P) > 0.2, `les marchands descendent le fleuve : +${Math.round(100 * g.riverBonus(P))} % de volume`);
// le halage : II et III vont plus vite, un canal bat la meilleure route
const l1 = g.riverLeg('mu', a.index, b.index).len; a.quai = b.quai = 2; const l2 = g.riverLeg('mu', a.index, b.index).len; a.quai = b.quai = 3; const l3 = g.riverLeg('mu', a.index, b.index).len; ok(l3 < l2 && l2 < l1, `Delhi – Patna : ${l1 | 0}, puis ${l2 | 0} avec halage, ${l3 | 0} avec grand halage`);
for (const n of [1, 2, 3]) ok(CANAL.vitesse * QUAI.mul[n] > RELAY_MUL[n] / ROAD[4].k, `niveau ${n} : canal ×${(CANAL.vitesse * QUAI.mul[n]).toFixed(1)}, grande route à relais ×${(RELAY_MUL[n] / ROAD[4].k).toFixed(1)}`);
ok(g.halage(a.index, b.index, 200) < g.halage(a.index, b.index, 900), 'trop loin d’une étape, le halage porte moins'); a.quai = b.quai = true; ok(g.canBuild(a.index, 'quai', 2).ok || /Technologie/.test(g.canBuild(a.index, 'quai', 2).reason), 'l’embarcadère s’améliore');
const autre = g.alivePolities ? null : Object.keys(g.polities).find((p) => p !== 'mu');
mid.owner = autre; mid.lv.def = 2; g.atWar = (x, y) => (x === 'mu' && y === autre) || (y === 'mu' && x === autre);
ok(g.riverFrom(a.index).get(b.index).devant.includes(mid.index) && !g.riverLeg('mu', a.index, b.index), `${mid.name} ennemie et fortifiée barre le fleuve`);
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.sites[a.index].quai === true, 'embarcadère sauvegardé');
process.exit(bad ? 1 : 0);
