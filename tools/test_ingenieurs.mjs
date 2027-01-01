// Les projets des ingénieurs : un but, un tracé d'un seul tenant, appuyé sur ce qui existe ; aucun canal ne coupe un cours d'eau.  node tools/test_ingenieurs.mjs
import { Game } from '../js/game.js';
import { project } from '../js/geo.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; }, o = { arme: 'inf', eau: true, mer: true, mois: null };
const cherche = (g, pid) => { const it = g.chercherProjets([g.capitalOf(pid)], { arme: 'inf' }); let r; do r = it.next(); while (!r.done); return r.value; };
const cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), types = new Set();
const vaste = (g, p, f) => { for (const s of g.sites) if (s.kind !== 'mer' && f(s)) { s.owner = p; s.siege = null; } g._ov++; g._lc = null; g.recompute(); };
for (const [e, p, f, mois] of [[1, 'et', (s) => s.lat < 15.9 && s.lat > -5 && s.lon < 52 && s.lon > 29 && !(s.lat > 12 && s.lon > 43), 4], [3, 'mu', null, 0], [2, 'ot', null, 6], [1, 'su', null, 0], [1, 'jv', null, 0], [1, 'uz', null, 0]]) {
  const g = new Game(); g.start(e, p, 7); if (f) vaste(g, p, f); for (let k = 0; k < mois; k++) await g.endTurn(async () => 'auto'); const or = g.polities[p].gold, v = g._cnV, t0 = performance.now(), L = cherche(g, p), ms = performance.now() - t0; for (const x of L) types.add(x.but.type);
  ok(L.length >= 2 && g.polities[p].gold === or && g._cnV === v, `${p} : ${L.length} projets en ${Math.round(ms)} ms, rien ne reste de la recherche`); ok(L.every((x) => x.but.t1 < 0.9 * x.but.t0 && x.apres <= x.avant + 1e-9 && x.tr.length <= 8), `chacun rapproche son but : ${L.map((x) => `${x.nom} ${x.but.t0.toFixed(1)}→${x.but.t1.toFixed(1)} (${x.cost})`).join(' ; ')}`);
  const R = g.avecOuvrages(g.coursPossibles(p), o, () => g.riverNet(), p), xy = R.P.map(([a, b]) => project(a, b)); let n = 0, c = 0;
  for (const w of L.flatMap((x) => x.L)) if (w.k === 'canal') { n++; const a = g.lieuP(w.q.i), b = g.lieuP(w.q.j), P = [a.x, a.y], Q = [b.x, b.y]; if (xy.some((z, i) => [...R.adj[i].keys()].some((j) => j > i && cr(P, Q, z) * cr(P, Q, xy[j]) < 0 && cr(z, xy[j], P) * cr(z, xy[j], Q) < 0 && Math.min(Math.hypot(z[0] - P[0], z[1] - P[1]), Math.hypot(z[0] - Q[0], z[1] - Q[1])) * 111 > 17))) { c++; console.log('   ', w.nom); } } ok(!c, `${n} canaux, aucun ne coupe un cours d’eau`);
  if (p === 'ot') {   // on mène un projet jusqu'au bout : le but est atteint
    const x = L.filter((y) => y.L.some((w) => w.k === 'canal') || y.L.some((w) => w.q.bac))[0] || L[0], T0 = g.logiDe([x.but.a], { ...o, arme: x.but.type === 'commerce' ? 'mar' : 'inf' }).T[x.but.b], A = g.adopterProjet(x, { garde: 0, budget: null }).p, P = g.polities[p]; ok(A.but && A.dit, 'le but est gardé avec le projet'); let m = 0;
    for (; m < 200 && g.projets_.length; m++) { g.t++; P.gold = 1e7; const N = []; g.canauxMois(N); g.liensMois(N); g.implantMois(N); for (const s of g.sites) if (s.owner === p) for (const q of [...s.queue]) if (['quai', 'relais'].includes(q.cat) && --q.left <= 0) { s.queue.splice(s.queue.indexOf(q), 1); s[q.cat] = q.lv; } g.roadsMonth(N); g.gcFin(N); g.projetsMois(N); }
    ok(!g.projets_.length, `${x.nom} : ${x.L.length} ouvrages achevés en ${m} mois`); const arme = x.but.type === 'commerce' ? 'mar' : 'inf', T = g.logiDe([x.but.a], { ...o, arme }).T, S = g.sites, D = x.but.type === 'region' ? null : T[x.but.b]; if (D != null && x.but.type !== 'defense') ok(D / T0 < 1.15 * x.but.t1 / x.but.t0 + 0.05, `promis ${x.but.t1.toFixed(2)} mois au lieu de ${x.but.t0.toFixed(2)}, obtenu ${D.toFixed(2)} au lieu de ${T0.toFixed(2)}`); else ok(T[x.but.b] < 1.3 * x.but.t0, `${S[x.but.b].name} est à ${T[x.but.b].toFixed(2)} mois`);
  }
}
ok(['region', 'lien', 'commerce', 'defense'].every((t) => types.has(t)), `tous les buts sont servis : ${[...types].join(', ')}`);
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
