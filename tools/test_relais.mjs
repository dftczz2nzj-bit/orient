// Relais d'étape, vitesses, bastions commandés.
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const cap = g.sites[g.polities.mu.capital]; cap.tech = 10; g.polities.mu.gold = 1e6;
const far = g.sites.filter((s) => s.owner === 'mu' && s.kind !== 'pont').map((s) => ({ s, r: g.route(cap.index, s.index, 'mu') })).filter((x) => x.r).sort((a, b) => b.r.km - a.r.km)[0].s;
const u = g.garrisonUnits(cap).filter((x) => x.cls !== 'ship')[0]; const f = g.createForce('mu', [u.id], cap.index);
const slow = g.marchEta(f, g.route(cap.index, far.index, 'mu').path).m;
for (let i = 1; i <= 3; i++) { ok(g.build(cap.index, 'relais'), `relais niveau ${i} commandé`); for (let k = 0; k < 8 && (cap.relais || 0) < i; k++) await g.endTurn(() => 'auto'); }
ok(cap.relais === 3 && !g.canBuild(cap.index, 'relais', 4).ok, 'trois niveaux');
ok(g.relayMul('mu', cap.index) === 2.5, 'relais ×2,5');
for (const s of g.sites) if (s.owner === 'mu' && s.kind !== 'pont') s.relais = 3;
const path = g.route(cap.index, far.index, 'mu').path, fast = g.marchEta({ ...f, at: cap.index }, path).m; ok(fast < slow, `trajet : ${slow} → ${fast} mois`);
const port = g.sites.find((s) => s.owner === 'mu' && s.coastal);
g.setRank(port.index, 'bast'); ok(g.setCommander(port.index, g.idleOf('mu')[0]?.id) && g.citadels().some((c) => c.s === port), 'un bastion a son commandant et figure parmi les citadelles');
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.sites[cap.index].relais === 3 && h.cdtOf(h.sites[port.index]), 'sauvegardé');
process.exit(bad ? 1 : 0);
