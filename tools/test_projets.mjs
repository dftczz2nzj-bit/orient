// Grands projets : trouvés, adoptés, ouverts dans l'ordre selon le trésor, achevés, et le gain promis est là.
import { Game } from '../js/game.js';
import { KM } from '../js/engine/util.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const g = new Game(); g.start(3, 'mu', 7); const me = 'mu', S = g.sites, cap = g.capitalOf(me), P = g.polities[me];
const etat = () => JSON.stringify([g.canaux_, S.map((s) => s.quai), g._cnV, P.gold]), av = etat(), t0 = Date.now(), G = g.chercherProjets([cap], { arme: 'inf' }); let r, n = 0; while (!(r = G.next()).done) n++;
const L = r.value; ok(L.length > 0, `${L.length} projets en ${Date.now() - t0} ms et ${n} pas : ${L.map((p) => `${p.nom} (${p.L.length} ouvrages, ${p.cost} or, −${Math.round(100 * (1 - p.apres / p.avant))} %)`).join(' ; ')}`);
ok(etat() === av, 'la recherche ne laisse rien derrière elle'); ok(L.every((p) => p.apres < p.avant && p.cost > 0 && new Set(p.L.map((w) => w.nom + (w.k === 'voie' ? w.tr : ''))).size === p.L.length || console.log(p.L.map((w) => w.nom + w.tr).filter((x, i, A) => A.indexOf(x) !== i))), 'chaque projet raccourcit les trajets, sans ouvrage en double');
const grand = L.find((p) => p.grand) || L[0]; ok(grand.apres <= Math.min(...L.filter((p) => !p.routes).map((p) => p.apres)) + 1e-9, 'le plus grand réseau rapproche le plus');
ok(L.some((p) => p.L.some((w) => ['fleuve', 'lit', 'canal'].includes(w.k))) && L.every((p) => p.tr.length && p.L.every((w) => p.tr[w.tr])), 'chaque ouvrage a son tronçon');
ok(L.every((p) => p.tr.map((t) => t.sorte).join().replace(/[^,]*voie.*$/, '').includes('voie') === false && !/voie,(canal|fleuve|lit)/.test(p.tr.map((t) => t.sorte).join())), 'l’eau d’abord, les routes en dernier');
// un canal ne frôle pas une de vos villes sans s'y arrêter
const dkm = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM; ok(L.flatMap((p) => p.L).filter((w) => w.k === 'canal').every((w) => { const E = g.etapesEntre(w.q.i, w.q.j) || [], T = [w.q.i, ...E, w.q.j], bon = !E.length || T.slice(1).some((j, k) => { return !g.canalTerrain(g.lieuP(T[k]), g.lieuP(j)).ok; }); if (!bon) console.log('   ', w.nom, E.map((i) => S[i].name)); return bon; }), 'les canaux s’arrêtent dans les villes qu’ils longent');
ok(L.flatMap((p) => p.L).filter((w) => w.k === 'cite').every((w) => S.every((s) => s.kind !== 'ville' || dkm(s, { x: w.pt[0], y: w.pt[1] }) >= 40)), 'pas de cité neuve au pied d’une ville existante');
// réserve, budget, tronçons, pause
const n1 = grand.tr.length; P.gold = 5000; const a = g.adopterProjet(grand, { garde: 5000, budget: 1000, tr: [0] }), pj = a.p; ok(!a.ouverts.length && P.gold === 5000, 'rien ne s’ouvre sous la réserve');
P.gold = 1e6; g.avancerProjet(pj); ok(P.gold === 1e6 - 1000 && g.gcsProjet(pj).length === 1, 'budget de 1 000 : un chantier s’ouvre, 1 000 or dépensés'); g.avancerProjet(pj); ok(P.gold === 1e6 - 1000, 'pas deux fois dans le même tour');
g.t++; g.avancerProjet(pj); ok(P.gold === 1e6 - 2000 && g.gcsProjet(pj)[0].fait === 2000, 'le tour suivant, 1 000 de plus'); ok(pj.L.every((w) => w.tr === 0 || g.etatOuvrage(w).e !== 'cours'), 'les autres tronçons attendent');
g.projetRegler(pj.id, { pause: true }); g.t++; g.avancerProjet(pj); ok(P.gold === 1e6 - 2000, 'en pause : rien ne se dépense');
g.projetRegler(pj.id, { pause: false, budget: 6000 }); ok(Math.abs(P.gold - (1e6 - 8000)) < 1 || g.gcsProjet(pj).every((c) => c.fait >= c.cost), 'reprise à plus fort budget');
g.projetRegler(pj.id, { tr: [0, false] }); g.t++; const or0 = P.gold; g.avancerProjet(pj); ok(P.gold === or0, 'tronçon arrêté'); for (let k = 0; k < n1; k++) g.projetRegler(pj.id, { tr: [k, true] });
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.projets_.length === 1 && h.projets_[0].L.length === grand.L.length && h.gcsProjet(h.projets_[0]).length === g.gcsProjet(pj).length, 'le projet est dans la sauvegarde');
// on fait passer les mois de chantier, au plus vite
g.projetRegler(pj.id, { budget: null }); let m = 0;
for (; m < 160 && g.projets_.length; m++) { g.t++; P.gold = 1e7; const notes = []; g.canauxMois(notes); g.liensMois(notes); g.implantMois(notes); for (const s of g.sites) if (s.owner === me) for (const q of [...s.queue]) if (['quai', 'relais'].includes(q.cat) && --q.left <= 0) { s.queue.splice(s.queue.indexOf(q), 1); if (q.cat === 'quai') s.quai = q.lv; else s.relais = q.lv; } g.roadsMonth(notes); g.gcFin(notes); g.projetsMois(notes); }
ok(!g.projets_.length, `tout est achevé en ${m} mois`); if (g.projets_.length) for (const [k, e] of g.etatProjet(g.projets_[0]).E.entries()) if (e.e !== 'fait') console.log('   ', grand.L[k].nom, e, JSON.stringify(grand.L[k].q));
const o = { arme: 'inf', eau: true, mer: true }, H = g.poles([cap]), M = S.filter((s, i) => i < JSON.parse(av)[1].length && s.owner === me && s.kind !== 'pont' && s.kind !== 'mer').map((s) => s.index); let t = 0; for (const x of H) { const T = g.logiDe([x], o).T; for (const i of M) t += Math.min(T[i], 12); } t /= H.length * M.length;
ok(Math.abs(t - grand.apres) < 0.12 * (grand.avant - grand.apres) + 0.02, `promis ${grand.apres.toFixed(2)} mois au lieu de ${grand.avant.toFixed(2)}, obtenu ${t.toFixed(2)}`);
process.exit(bad ? 1 : 0);
