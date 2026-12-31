// Bastion naval et raccourcis de sélection.
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const mine = g.sites.filter((s) => s.owner === 'mu' && s.kind !== 'pont' && s.kind !== 'mer'), cote = g.selection('cotes'), arr = g.selection('arriere'), fr = g.selection('frontiere');
ok(cote.length > 0 && cote.every((i) => g.sites[i].coastal), `côtes : ${cote.length}/${mine.length}`);
ok(fr.length > 0 && fr.length < mine.length, `frontières : ${fr.length}`);
ok(arr.length <= mine.length && arr.length > 0, `sans voisin étranger : ${arr.length}`);
ok(arr.length + fr.length === mine.length, 'arrière et frontières se complètent');
ok(g.setRanks(mine.map((s) => s.index), 'bast') === cote.length, 'seules les côtes deviennent bastions');
const Q = g.quotas(); ok(Q.rows.length === cote.length && Q.rows.every((r) => r.want >= 500 && r.want <= 5000), 'bastions dans le tableau des quotas');
ok(g.selection('cotes', 'mu', true).length === 0 && g.selection('cotes').length === cote.length, 'bastions actuels exclus sur demande');
for (let i = 0; i < 6; i++) await g.endTurn(() => 'auto');
ok(true, 'six tours');
process.exit(bad ? 1 : 0);
