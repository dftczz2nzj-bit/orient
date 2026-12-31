// Mémoire des frontières et statistiques.
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const depart = g.sites.map((s) => s.owner || 0);
for (let i = 0; i < 36; i++) await g.endTurn(() => 'auto');
const fin = g.sites.map((s) => s.owner || 0);
ok(g.ownersAt(g.terres.t0).every((o, i) => (i < depart.length ? o === depart[i] : !o)), 'état de départ retrouvé');
ok(g.ownersAt(g.t).every((o, i) => o === fin[i]), `état présent retrouvé (${g.terres.d.length / 3} changements)`);
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData())));
ok(h.terres.d.length === g.terres.d.length && h.terres.t0 === g.terres.t0, 'conservée par la sauvegarde');
const old = JSON.parse(JSON.stringify(g.saveData())); delete old.terres; const k = new Game(); k.loadData(old);
ok(k.terres.t0 === k.t && !k.terres.d.length, 'ancienne sauvegarde : la mémoire commence au chargement');
const C = g.comparaison(); ok(C.length > 5 && C.every((e) => [e.revenu, e.commerce, e.habitants, e.soldats].every(Number.isFinite)), `comparaison de ${C.length} puissances`);
process.exit(bad ? 1 : 0);
