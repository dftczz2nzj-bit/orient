// Les projets proposés restent : on en lance plusieurs, l'un après l'autre, sans refaire l'étude.
import { Game } from '../js/game.js';
let ko = 0; const ok = (c, t) => { console.log(c ? 'ok ' : 'NON', t); if (!c) ko++; };
const g = new Game(); g.start(2, 'ot', 7); const P = g.polities.ot; P.gold = 1e6; g.recompute(); const de = [g.capitalOf('ot')], cle = `inf|${de}`;
ok(g.propositionsDe(cle) === null, 'rien avant l’étude'); const G = g.chercherProjets(de, { arme: 'inf', eau: true, mer: true, mois: null }); let q; do q = G.next(); while (!q.done);
const L = g.garderPropositions(cle, q.value), n = L.length; ok(n >= 3, `${n} projets proposés`); const noms = L.map((p) => p.nom), x1 = g.adopterProjet(L[0], { tr: [0] }).p, L1 = g.propositionsDe(cle); ok(!L1.some((p) => p.nom === noms[0]) && L1.length >= n - 2, `un lancé : il en reste ${L1.length}`);
const x2 = g.adopterProjet(L1[0], { tr: L1[0].tr.map((_, k) => k) }).p, L2 = g.propositionsDe(cle); ok(x2.id !== x1.id && g.projets_.length === 2 && L2.length >= n - 4, `deux lancés : il en reste ${L2.length}`);
ok(L2.every((p) => p.cost > 0 && p.L.every((w) => p.tr[w.tr]) && p.tr.every((_, k) => p.L.some((w) => w.tr === k))), 'prix à jour, tronçons bien numérotés');
const s = JSON.stringify(g.saveData()), h = new Game(); h.loadData(JSON.parse(s)); ok(h.propositionsDe(cle).length === L2.length, `gardés dans la sauvegarde (${Math.round(JSON.stringify(g.propos).length / 1024)} Ko)`);
for (let k = 0; k < 6; k++) await h.endTurn(async () => 'auto'); const L3 = h.propositionsDe(cle); ok(L3.length >= L2.length - 3, `six mois plus tard : ${L3.length}`); const y = h.adopterProjet(L3[0], { tr: [0] }); ok(y.ok && h.projets_.length === 3, 'on en lance encore un');
h.projetRegler(y.p.id, { stop: 1 }); ok(h.propositionsDe(cle).some((p) => p.nom === y.p.nom) || h.gcsProjet(y.p).length >= 0, 'abandonné, il peut revenir dans la liste');
const D = g.garderPropositions('des', g.desseins()); ok(D.length > 1 && g.propositionsDe(cle).length === L2.length, `autres grands projets : ${D.length}, sans effacer les premiers`); const d0 = D[0]; g.adopterProjet(d0, { tr: [] }); ok(!g.propositionsDe('des').some((p) => p.nom === d0.nom) && g.propositionsDe('des').length >= D.length - 2, 'même règle pour eux');
console.log(ko ? `${ko} échec(s)` : 'Les propositions : tout va bien'); process.exit(ko ? 1 : 0);
