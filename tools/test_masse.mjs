// Bilans par province et actions de masse. node tools/test_masse.mjs
import { Game } from '../js/game.js'; import { MASS_BUILD, MASS_REC } from '../js/engine/masse.js';
let ko = 0; const T = (n, ok, x = '') => { if (!ok) { ko++; console.log('RATÉ', n, x); } };
for (const [e, me] of [[1, 'pt'], [3, 'mu'], [4, 'gb'], [5, 'ru']]) {
  const g = new Game(); g.start(e, me, 4); if (!g.countOwned(me)) continue; for (let i = 0; i < 8; i++) { g.over = null; await g.endTurn(() => 'def'); }
  const S = g.provStats(), R = g.ecoReport(me), own = g.sites.filter((s) => s.owner === me && s.kind !== 'pont' && s.kind !== 'mer' && !g.cachee(s)), P = g.polities[me];
  T('lieux', S.reduce((a, x) => a + x.n, 0) === own.length); T('habitants', Math.abs(S.reduce((a, x) => a + x.pop, 0) - R.pop.total) < 5 + 0.005 * R.pop.total, S.reduce((a, x) => a + x.pop, 0) + ' ' + R.pop.total); T('or', Math.abs(S.reduce((a, x) => a + x.gold, 0) - R.regions.reduce((a, x) => a + x.gold, 0)) < 0.5); T('nombres', S.every((x) => [x.c, x.tech, x.food, x.men].every(Number.isFinite)));
  T('historique', g.history.length === 8 && g.history.every((h) => ['g', 'i', 'h', 'm', 'q', 'c'].every((k) => Number.isFinite(h[k]))));
  P.gold = 3000; const ids = own.map((s) => s.index), out = [];
  for (const k of [...MASS_BUILD.map((c) => `b|${c}|up`), ...MASS_BUILD.map((c) => `b|${c}|`), ...MASS_REC.map((c) => `r|${c}`), 'e|']) { P.gold = 3000; const p = g.massPlan(k, ids), t0 = Date.now(), r = g.massDo(k, ids), ms = Date.now() - t0; T(k + ' or', P.gold >= 0 && Math.abs(3000 - P.gold - r.cost) < 1, P.gold); T(k + ' plan', r.n <= p.n && (p.cost > 3000 || r.n === p.n), JSON.stringify([p, r])); T(k + ' vitesse', ms < 1500, ms); out.push(`${k}${r.n}/${p.n}`); }
  const c = own.find((s) => s.qs).qs[0].c, l = g.massPlan(`l|${c}|charte`, ids), r = g.massDo(`l|${c}|charte`, ids); T('statut', r.n === l.n && r.n > 0); T('retour loi', g.massDo('x|', ids).n === r.n); T('gouverneurs', g.fillGovs() >= 0); T('priorité', g.allRegions({ prio: 'gold' }) === g.provStats().length);
  for (const k of ['e|', 'task|drill', 'task|camp', 'free|', 'stop|']) { const p = g.armyPlan(k), q = g.armyDo(k); T('armées ' + k, q.n <= p.n, JSON.stringify([p, q])); out.push(`${k}${q.n}/${p.n}`); }
  T('méthodes rendues', !Object.hasOwn(g, 'emit') && !Object.hasOwn(g, 'recompute')); g.over = null; await g.endTurn(() => 'def'); console.log(e, me, S.length, 'provinces', out.join(' '));
}
console.log(ko ? `${ko} erreurs` : 'tout va bien'); process.exit(ko ? 1 : 0);
