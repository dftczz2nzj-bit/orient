// Marchands : ils prennent le plus rapide, vendent mieux ce qui arrive vite, et viennent là où l'on ouvre mieux.
import { Game } from '../js/game.js';
import { RESOURCES } from '../js/data/resources.js';
const g = new Game(); g.start(3, 'mu', 7, 1); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
for (let i = 0; i < 30; i++) await g.endTurn(() => 'auto');
const me = 'mu', S = g.sites, n = S.length, p = g.polities[me]; p.gold = 1e6;
const L = Object.values(g.polities).filter((q) => q.alive).flatMap((q) => (q.routes || []).map((r) => ({ q: q.id, r })));
ok(L.length > 40 && L.every(({ r }) => g.tempsMarchand(r.path) > 0), `${L.length} routes, toutes chronométrées`);
const V = L.map(({ r }) => g.rapidite(r.res, r.a, r.b, g.tempsMarchand(r.path), !!r.mk)); const moy = V.reduce((a, b) => a + b, 0) / V.length; ok(Math.min(...V) >= 0.45 && Math.max(...V) <= 1.9 && moy > 0.85 && moy < 1.25, `rapidité moyenne ${moy.toFixed(2)}, de ${Math.min(...V).toFixed(2)} à ${Math.max(...V).toFixed(2)}`);
const lux = S.find((s) => s.res && RESOURCES[s.res].cat === 3 && !RESOURCES[s.res].food), bas = S.find((s) => s.res && RESOURCES[s.res].cat === 1 && !RESOURCES[s.res].food); { const f = (r, k) => g.rapidite(r, 0, 200, k * g.droit(0, 200)); ok(f(lux.res, 1) > f(bas.res, 1) && f(lux.res, 3) < f(bas.res, 3) && f(lux.res, 1.5) === 1, 'le luxe gagne plus à aller vite, et perd plus à traîner'); }
// le temps annoncé par la carte des trajets est celui du chemin
const src = S.find((s) => s.owner === me && s.res && s.lv.res > 0), M = g.tradeMap(src.index, me); let e = 0, c = 0; for (const s of S) if (M.D[s.index] < 6000 && s.index !== src.index) { c++; e = Math.max(e, Math.abs(M.tm[s.index] - g.tempsMarchand(g.tradePath(M, s.index)))); } ok(c > 50 && e < 1, `${c} trajets : même durée à ${e.toFixed(2)} près`);
ok(src && g.tradeFrom(me, src.index, 8).every((q) => q.mk || q.km <= 3.5 * g.droit(q.a, q.b) + 700), 'aucun détour insensé parmi les débouchés');
// refaire une route ou bâtir un relais raccourcit le voyage et rapporte plus
const x = g.tradeFrom(me, src.index, 6).find((q) => g.pathRoads(q.path).some((r) => r.l < g.roadMax(r))) || g.tradeIdeas(me, 8, 20).find((q) => g.pathRoads(q.path).some((r) => r.l < g.roadMax(r))); ok(!!x, 'un trajet à améliorer');
const K = g.tradeMarket(), r0 = { a: x.a, b: x.b, res: x.res, path: x.path, km: x.km, sea: x.sea }, v0 = g.tradeRun(me, r0, K), T0 = g.tempsMarchand(x.path); for (const r of g.pathRoads(x.path)) { const k = Math.min(r.a, r.b) * 4096 + Math.max(r.a, r.b); (g.roadUp[k] ||= { n: 0 }).n += g.roadMax(r) - r.l; } g.roadSync(); g._noSnow = true; const v1 = g.tradeRun(me, r0, K), T1 = g.tempsMarchand(x.path); ok(T1 < T0 && v1.g > v0.g, `routes refaites : ${Math.round(T0)} → ${Math.round(T1)}, valeur ${v0.g.toFixed(1)} → ${v1.g.toFixed(1)}`);
const via = x.path.find((u, i) => i < x.path.length - 1 && u < n && x.path[i + 1] < n && S[u].kind !== 'pont'); if (via != null) { const a = S[via].relais; S[via].relais = 3; ok(g.tempsMarchand(x.path) <= T1, 'un relais presse les caravanes'); S[via].relais = a; }
// les ouvrages qui attirent
g.recompute(); const t0 = Date.now(), A = g.logiAttraits(); ok(A.every((i, k) => i.or >= 0.3 && i.cost > 0 && (!k || A[k - 1].or >= i.or)), `${A.length} ouvrages en ${Date.now() - t0} ms${A[0] ? ` : ${A[0].nom}, +${A[0].or.toFixed(1)} or, ${A[0].n} courants` : ''}`);
// un canal qui s'ouvre ne fait oublier ni les détroits ni les grandes routes de mer
{ g.tradeSea(); const c = () => g.seaNet().reduce((a, L) => a + L.filter((e) => e.st).length, 0), v = () => g.seaNet().reduce((a, L) => a + L.filter((e) => e.vk > 0).length, 0), a = [c(), v()]; g.eauxChangees(); g.tradeSea(); ok(a[0] > 0 && c() === a[0] && v() === a[1], `réseau de mer refait à l’identique (${a[0]} passages de détroit, ${a[1]} tronçons animés)`); }
// un marchand ne change de chemin que s'il y gagne, engorgement compris
{ let pire = 9, n1 = 0; for (const q of Object.values(g.polities)) if (q.alive) for (const r of q.routes || []) { if (r.stop) continue; const d = g.surPath(r.path), Z = g.vautMieux(q.id, r, g.tradeMap(r.a, q.id, r.g, d), d); if (Z.path?.join() === r.path.join()) { n1++; pire = Math.min(pire, Math.abs(Z.x - 1) < 0.02 ? 9 : 0); } } ok(n1 > 5 && pire > 1, `${n1} courants déjà au mieux gardent leur chemin`); }
// un ouvrage neuf fait revoir les trajets voisins
g.voieNeuve(x.a); g.revoirRoutes(); const V1 = L.map(({ r }) => r).filter((r) => r.revoir); ok(V1.length > 0, `${V1.length} courants voisins revoient leur chemin`); const vus = new Map(V1.map((r) => [r, r.path.join()])); g.voieNeuve = () => {}; for (let i = 0; i < 10; i++) await g.endTurn(() => 'auto'); const reste = [...vus.keys()].filter((r) => r.revoir && !r.stop && Object.values(g.polities).some((q) => q.routes?.includes(r))); ok(reste.length <= V1.length * 0.1, `et l’ont fait dans l’année (${reste.length} encore à revoir)`);
process.exit(bad ? 1 : 0);
