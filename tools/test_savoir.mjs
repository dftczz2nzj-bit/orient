// Le compte de la technologie doit tomber juste : ce que l'écran annonce est ce que le mois apporte.
import { Game } from '../js/game.js';
import { PALIERS } from '../js/engine/savoirbilan.js';
let ko = 0; const ok = (c, t) => { console.log(c ? 'ok ' : 'ÉCHEC', t); if (!c) ko++; }, r1 = (v) => Math.round(v * 10) / 10;
for (const [me, era] of [['mu', 2], ['gb', 3], ['ti', 2]]) {
  const g = new Game(); g.start(era, me, 5); const S = () => g.sites.filter((s) => s.owner === me && s.kind !== 'pont'), somme = () => S().reduce((a, s) => a + s.techPts + Array.from({ length: s.tech - 1 }, (_, k) => 25 + 1.6 * (k + 1)).reduce((x, y) => x + y, 0), 0);
  const B = g.techBilan(), acc = Object.values(B.accords).reduce((a, v) => a + v, 0), dec = B.culte + B.bonus + B.villes + B.etrangers + B.chezSoi + acc + B.rattrapage + B.allure + B.contrat; ok(Math.abs(dec - B.total) < 0.01, `${me} : le détail fait le total (${r1(B.total)})`);
  const Q = g.techBonus().reduce((a, x) => a + x[1], 0); ok(Math.abs(Q - g.nv(me, 'techPts')) < 0.1, `les bonus font ${r1(Q)} % (${r1(g.nv(me, 'techPts'))})`);
  const a = somme(), n = S().length, prevu = g.techBilan().total; await g.endTurn(() => 'auto'); const vrai = somme() - a; ok(S().length !== n || Math.abs(vrai - prevu) < Math.max(3, prevu * 0.06), `annoncé ${r1(prevu)}, obtenu ${r1(vrai)}`);
  const V = g.techVoisins(); ok(V.length > 0 && V.every((v) => Number.isFinite(v.tech) && v.moi >= -1e-9 && v.lui >= -1e-9), `${V.length} voisins`);
  const v = V.filter((x) => !x.lien && !x.guerre).sort((x, y) => y.moi - x.moi)[0]; if (v?.moi > 0.05) { const t0 = g.techBilan().total; g.pair(me, v.q).coop = true; const d = g.techBilan().total - t0; ok(Math.abs(d - v.moi) < 0.01, `accord avec ${v.q} : annoncé ${r1(v.moi)}, obtenu ${r1(d)}`); ok(Math.abs(g.coopGain(v.q).moi - v.moi) < 0.01, 'même compte une fois signé'); }
  ok(g.techConseils().every((k) => k.g > 0 && k.cost > 0), 'conseils'); const nt = g.natTech(me), M = g.techBilan().mois; let m = 0; while (g.natTech(me) <= nt && m < 90 && g.polities[me].alive) { await g.endTurn(() => 'auto'); g.over = null; m++; } console.log('    ', me, `niveau ${nt + 1} annoncé dans ${M} mois, atteint en ${m}${m >= 90 ? '+' : ''}`);
  const s = S()[0]; if (s) { g.savoirTrade('achat', 12); g.polities[me].savoir = { k: 'vend', start: g.t, end: g.t + 12, gold: 100 }; const z = g.techBilan(); ok(Math.abs(z.total - z.rattrapage) < 0.01, 'recherche vendue : plus rien que le rattrapage'); }
}
ok(PALIERS.length > 6 && PALIERS.every(([n, t]) => n > 0 && t.length), `paliers : ${PALIERS.map(([n]) => n).join(', ')}`);
console.log(ko ? `${ko} échec(s)` : 'tout va bien'); process.exit(ko ? 1 : 0);
