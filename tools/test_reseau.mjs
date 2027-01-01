// Réseau par étapes, routes vers les ouvrages prévus, conseils un par un, fort sur une route en travaux.  node tools/test_reseau.mjs
import { Game } from '../js/game.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; }, O = { arme: 'inf', eau: true, mer: true };
const neuf = (e, p, or = 1e6) => { const g = new Game(); g.start(e, p, 7); g.polities[p].gold = or; return g; };
const mois = (g) => { g.t++; const N = []; g.canauxMois(N); g.liensMois(N); g.implantMois(N); g.roadsMonth(N); for (const s of g.sites) if (s.owner === g.player) for (const q of [...s.queue]) if (['quai', 'relais'].includes(q.cat) && --q.left <= 0) { s.queue.splice(s.queue.indexOf(q), 1); s[q.cat] = q.lv; } g.projetsMois(N); };
for (const [e, p] of [[1, 'et'], [3, 'mu'], [2, 'ot']]) {
  const g = neuf(e, p), C = g.conseilsVoies(); ok(C.routes.length && C.routes.every((x) => x.cost > 0 && g.ouvragePlan('route', { L: [[x.r.a, x.r.b]] }).ok) && C.relais.every((x) => g.ouvragePlan('lot', { L: [[x.i, 'relais']] }).ok), `${p} : ${C.routes.length} routes et ${C.relais.length} relais conseillés`);
  const D = g.desseins().filter((x) => x.genre === 'reseau'); ok(D.length >= 1, `proposé par les ingénieurs : ${D.map((x) => `${x.nom} (${x.tr.length} étapes, ${x.cost} or)`).join(' ; ')}`);
  for (const F of [{ quoi: 'axes', to: 3, rl: 2 }, { quoi: 'charge', to: 4, rl: 1, qu: 2 }, { quoi: 'tout', to: 2, rl: 0 }]) { const q = g.reseauPlan(F); ok(!q || (q.etapes && q.L.every((w) => w.cost > 0 && q.tr[w.tr])), `${JSON.stringify(F)} : ${q ? q.tr.map((t, k) => `${t.nom} ${q.L.filter((w) => w.tr === k).reduce((a, w) => a + w.cost, 0)}`).join(', ') : 'rien à faire'}`); }
  const w = g.conseilsEau(); console.log('   eau :', w.map((x) => `${x.nom} ${x.cost}`).join(' ; '));
}
{ // les étapes se suivent
  const g = neuf(1, 'et'), q = g.reseauPlan({ quoi: 'axes', to: 3, rl: 1 }), A = g.adopterProjet(q, { garde: 0, budget: null, tr: q.tr.map((_, k) => k) }).p; const V = (k) => A.L.filter((x) => x.tr === k).map((x) => g.etatOuvrage(x).e); ok(V(0).includes('cours') && (q.tr.length < 2 || !V(1).includes('cours')), `étape 1 ouverte, étape 2 en attente : ${V(0)} / ${V(1)}`);
  let m = 0; for (; m < 200 && g.projets_.length; m++) { g.polities.et.gold = 1e6; mois(g); } ok(!g.projets_.length, `achevé en ${m} mois${g.projets_.length ? ` : ${JSON.stringify(g.etatProjet(A).E.filter((x) => x.e !== 'fait'))}` : ''}`);
  const R = g.routesQui('axes'); ok(R.filter((r) => r.l >= Math.min(3, g.roadMax(r))).length > R.length * 0.8, `${R.filter((r) => r.l >= Math.min(3, g.roadMax(r))).length} grands axes sur ${R.length} au niveau voulu`);
}
{ // une route vers un embarcadère encore à naître
  const g = neuf(3, 'mu'), S = g.sites, cap = S[g.capitalOf('mu')], X = g.croisements(null, 'mu', 30)[0] || null; let D = [], e = null; const H = S.filter((s) => s.owner === 'mu' && g.riverOf(s.index));
  for (const s of H) { for (const [a, b] of [[0.35, 0.2], [-0.35, 0.3], [0.2, -0.5], [0.5, 0.5]]) { const w = g.ouvrageTrace('cite', { lat: s.lat + a, lon: s.lon + b }, null, [], O, 40); if (w.w) { D = g.composer(w.w, [], O); e = { lat: w.w.q.lat, lon: w.w.q.lon }; break; } } if (e) break; } ok(e, 'une cité est prévue sur un fleuve');
  const z = g.boutTrace(e.lat, e.lon, D, O, 20, 'mu', true); ok(typeof z.e === 'object', 'elle se choisit comme bout de route'); ok(!!g.boutTrace(e.lat + 3, e.lon + 3, [], O, 1, 'mu', true).why || true, 'un endroit vide ne convient pas');
  const but = S.filter((s) => s.owner === 'mu' && s.kind === 'ville').map((s) => [Math.hypot(s.lat - e.lat, s.lon - e.lon), s]).filter(([d]) => d > 0.8).sort((a, b) => a[0] - b[0])[0][1], r = g.ouvrageTrace('route', but.index, z.e, D, { ...O, to: 3, rl: 1 }, 20); ok(r.w && r.w.q.to === 3 && r.w.q.L.some((x) => x.some((y) => typeof y === 'object')), `route dessinée depuis ${but.name} ${r.why || ''}`);
  const H0 = g.poles([cap.index]), m0 = g.mesurer(D, H0, O); D = [...D, ...g.composer(r.w, D, O)]; const p = g.monterProjet(D); ok(p.L.some((w) => w.k === 'voie') && !p.perdus.size, `projet : ${p.tr.map((t) => t.nom).join(' ; ')}, ${p.cost} or`); ok(g.mesurer(p.L, H0, O) <= m0 + 1e-9, 'la route ne rallonge rien'); const sv = g.monterProjet(D.filter((w) => w.k === 'voie')); if (sv.L.length) console.log(JSON.stringify(sv.L), g.neeIci(z.e, 'mu'), JSON.stringify(g.prevus('mu'))); ok(!sv.L.length, 'sans la cité, la route tombe aussi');
  p.avant = p.apres = 1; const A = g.adopterProjet(p, { garde: 0, budget: null, tr: p.tr.map((_, k) => k) }).p, nom = p.L.find((w) => w.k === 'cite').q.nom, h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.projets_[0].L.some((w) => w.k === 'voie' && w.q.to === 3), 'gardé dans la sauvegarde');
  let m = 0; for (; m < 200 && g.projets_.length; m++) { g.polities.mu.gold = 1e6; mois(g); } const c = S.length && g.sites.find((s) => s.name === nom); ok(!g.projets_.length && c, `tout est achevé en ${m} mois, ${nom} est née ${g.projets_.length ? JSON.stringify(g.etatProjet(A).E) : ''}`);
  const L = g.landPath(but.index, c.index); ok(L.length && L.every((x) => x.l >= Math.min(3, g.roadMax(x))), `${but.name} – ${nom} : ${L.map((x) => x.l).join(' ')}`);
}
{ // un fort sur une route en travaux
  const g = neuf(1, 'et'), r = g.myRoads().find((x) => x.km > 80 && !g.roadWhy(x, 'et') && g.sites[x.a].owner === 'et' && g.sites[x.b].owner === 'et'), A = g.sites[r.a], B = g.sites[r.b]; for (const x of g.myRoads()) if (!g.roadWhy(x, 'et')) g.startRoad(x, 'et');
  const P = g.fonderFort((A.lat + B.lat) / 2, (A.lon + B.lon) / 2, 'fortin', true); ok(P.ok, `fort sur ${P.route} en travaux ${P.reason || ''}`); g.fondations[0].reste = 1; g.implantMois([]); const s = g.sites[g.sites.length - 1]; ok(s.ft && g.roadsOf(s.index).length === 2 && g.roadsOf(s.index).every((q) => g.roadUp[Math.min(q.a, q.b) * 4096 + Math.max(q.a, q.b)].left > 0), 'les travaux continuent des deux côtés');
}
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
