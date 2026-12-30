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
// un projet dessiné à la main : cumul, dépendances, enregistrement, reprise
{ const k = new Game(); k.start(3, 'mu', 7); const O = { arme: 'inf', eau: true, mer: true }, c0 = k.capitalOf(me), H0 = k.poles([c0]), F = L.flatMap((p) => p.L).find((w) => w.k === 'fleuve' && w.q.vers?.lat != null), base = k.mesurer([], H0, O); let D = [], v = base;
  const pose = (x) => { if (x.why) return x.why; D = [...D, ...k.composer(x.w, D, O)]; const n = k.mesurer(D, H0, O), g1 = v - n; v = n; return g1; };
  const f = k.ouvrageTrace('fleuve', { lat: F.q.vers.lat, lon: F.q.vers.lon }, null, D, O, 25); ok(!f.why && f.w.suite, `dessin : ${F.q.nom} navigable jusqu’à une cité neuve ${f.why || ''}`); pose(f);
  const cite = D.find((w) => w.k === 'cite'), b = k.boutTrace(cite.q.lat, cite.q.lon, D, O, 20); ok(typeof b.e === 'object', 'la cité prévue se retrouve sous le doigt');
  const but = k.sites.filter((s) => s.owner === me && s.kind === 'ville').map((s) => [Math.hypot(s.x - cite.pt[0], s.y - cite.pt[1]) * KM, s]).filter(([q]) => q > 80 && q < 300).sort((p, q) => p[0] - q[0]).map(([, s]) => k.ouvrageTrace('canal', b.e, s.index, D, O)).find((x) => !x.why); ok(!!but, 'un canal part de cette cité'); const g2 = pose(but);
  const p = k.monterProjet(D); ok(p.tr.length === 2 && p.perdus.size === 0 && v <= base, `deux tronçons : ${p.tr.map((t) => t.nom).join(' ; ')}, effet cumulé ${(base - v).toFixed(2)} mois dont ${g2.toFixed(2)} pour le second`);
  const seul = k.monterProjet(D.filter((w) => w.lot !== D[0].lot)); ok(!seul.L.length, 'sans le fleuve, le canal qui en dépend tombe aussi');
  const non = k.ouvrageTrace('canal', b.e, b.e, D, O); ok(!!non.why, 'un canal d’un point à lui-même est refusé');
  const R2 = k.monterProjet(k.demonter({ ...p, L: p.L })); ok(R2.L.length === p.L.length && R2.tr.length === p.tr.length, 'repris pour être retouché');
  p.avant = base; p.apres = v; p.or = 0; const e = k.adopterProjet(p, { tr: [] }); ok(!e.ouverts.length && k.projets_.length === 1 && k.etatProjet(e.p).cours === 0, 'enregistré sans rien lancer'); k.polities[me].gold = 1e6; k.projetRegler(e.p.id, { tr: [0, true] }); ok(k.etatProjet(e.p).cours >= 1, 'puis un premier tronçon lancé');
 }
// un projet lancé compte comme achevé quand on en cherche d'autres
{ const k = new Game(); k.start(3, 'mu', 7); const c0 = k.capitalOf(me), H0 = k.poles([c0]), O = { arme: 'inf', eau: true, mer: true }, p1 = L.find((p) => !p.grand && !p.routes); k.polities[me].gold = 100; const b0 = k.mesurer([], H0, O); const e = k.adopterProjet(p1, { tr: [] }); ok(k.mesurer([], H0, O) === b0, 'enregistré sans être lancé : rien ne change');
  p1.tr.forEach((_, i) => k.projetRegler(e.p.id, { tr: [i, true] })); const b1 = k.mesurer([], H0, O); ok(Math.abs(b1 - p1.apres) < 0.03, `lancé, il compte comme achevé : ${b0.toFixed(2)} → ${b1.toFixed(2)} (promis ${p1.apres.toFixed(2)})`);
  const G2 = k.chercherProjets([c0], { arme: 'inf' }); let q; while (!(q = G2.next()).done); const N = q.value, cles = new Set(p1.L.filter((w) => w.k === 'canal' || w.k === 'fleuve').map((w) => JSON.stringify([w.k, w.q.nom, w.q.i, w.q.j]))); ok(N.every((p) => Math.abs(p.avant - b1) < 1e-6 && p.apres < p.avant) && !N.some((p) => p.L.some((w) => cles.has(JSON.stringify([w.k, w.q.nom, w.q.i, w.q.j])))), `${N.length} autres projets, chiffrés en plus du premier et sans le refaire`); ok(!k._socle && k.fondations.length === 0, 'rien ne reste du monde d’essai'); }
process.exit(bad ? 1 : 0);
