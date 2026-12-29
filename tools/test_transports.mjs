// Flottes affectées au transport de troupes.
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const ports = g.sites.filter((s) => s.coastal && s.kind !== 'pont' && s.kind !== 'mer');
const dk = (x, y) => g.seaKm(x.index, y.index, 'mu');
const a = ports.find((s) => s.name === 'Surat') || ports.find((s) => s.name === 'Gwadar'), b = ports.filter((s) => s.region !== a.region && Number.isFinite(dk(a, s))).filter((s) => dk(a, s) < 4000).sort((x, y) => dk(a, y) - dk(a, x))[0];
for (const s of [a, b]) { s.owner = 'mu'; s.lv.port = Math.max(1, s.lv.port); }
const unit = (cls, men, extra = {}) => { const id = `t${g.nextId++}`; g.units.set(id, { id, owner: 'mu', cls, men, max: men, ...extra }); return id; };
const army = g.createForce('mu', [unit('inf', 5000)], a.index), fleet = g.createForce('mu', [unit('ship', 300, { nav: 'tra' })], b.index);
ok(!g.ferryLeg('mu', a.index, b.index, army), 'sans flotte affectée, pas de traversée');
ok(g.setFerry(fleet.id, [a.region, b.region]), 'flotte affectée à deux provinces');
const T = g.ferryLeg('mu', a.index, b.index, army); ok(T && T.voyages === 2, `${a.name} → ${b.name} : ${T?.km | 0} km, ${T?.voyages} voyages`);
const r = g.route(a.index, b.index, 'mu', false, null, false, army); ok(r && r.path.join() === String(b.index), 'l’armée prend la mer');
const eta = g.marchEta(army, r.path).m; g.orderMove(army.id, b.index); let n = 0; const men = g.forceMen(army); while (army.at !== b.index && n < 60) { g.moveForces([]); n++; }
ok(army.at === b.index && n === eta && g.forceMen(army) === men, `arrivée en ${n} mois sans perte de marche (annoncé ${eta})`);
ok(g.zones('mu')(a.index) === g.zones('mu')(b.index), 'les deux côtes ne font plus qu’un bloc');
ok(!g.spare('mu').L.some((e) => e.f === fleet), 'la flotte de transport n’est pas réquisitionnée');
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.forces.get(fleet.id)?.ferry?.length === 2, 'sauvegardée');
g.orderMove(fleet.id, a.index); ok(!g.forces.get(fleet.id).ferry, 'un ordre de marche la retire des transports');
process.exit(bad ? 1 : 0);
