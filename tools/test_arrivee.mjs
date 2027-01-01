// Arriver d'Europe dans le port et à l'époque de son choix.  node tools/test_arrivee.mjs
import { Game } from '../js/game.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
for (const [era, q, nom] of [[1, 'gb', 'Nagasaki'], [1, 'ru', 'Zeila'], [2, 'fr', 'Canton'], [3, 'es', 'Mascate'], [4, 'pt', 'Busan'], [5, 'nl', 'Aden'], [3, 'gb', 'Mombasa']]) {
  const g = new Game(); g.start(era, 'mu', 1); const L = g.sites.filter((s) => g.debarquable(s.index)), s = L.find((x) => x.name === nom) || L[7 * era], av = s.owner, n0 = g.countOwned(q); ok(L.length > 80, `époque ${era} : ${L.length} ports possibles`);
  g.start(era, q, 7, 2, s.index); const me = g.polities[q], S = g.sites[s.index]; ok(S.owner === q && g.capitalOf(q) === s.index && me.alive && !me.ai && g.countOwned(q) >= n0 - 3 && (n0 > 0 || g.countOwned(q) === 1), `${q} débarque à ${s.name} (${av || 'libre'}) en ${g.startYear}, ${g.countOwned(q)} lieu(x), ${me.gold} or`);
  ok(S.lv.port >= 2 && g.garrisonUnits(S).some((u) => u.cls === 'ship') && g.garrisonUnits(S).some((u) => u.cls === 'inf'), 'port, navires et soldats'); let or = []; for (let t = 0; t < 24 && !g.over; t++) { await g.endTurn(() => 'auto'); or.push(Math.round(me.gold)); }
  ok(me.alive && !g.over, `deux ans plus tard : ${g.countOwned(q)} lieu(x), or ${or[5]} puis ${or[23]}, technologie ${S.tech}`); const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.sites[s.index].owner === g.sites[s.index].owner && h.capitalOf(q) === g.capitalOf(q), 'partie relue');
}
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
