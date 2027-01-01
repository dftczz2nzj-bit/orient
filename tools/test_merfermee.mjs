// Ni port ni navire sur les eaux fermées (Caspienne, grands lacs, hauts fleuves) ; la Méditerranée et la mer Noire restent ouvertes.  node tools/test_merfermee.mjs
import { Game } from '../js/game.js';
import { ferme } from '../js/engine/lacustre.js';
import { merKm } from '../js/lacs.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
ok([[0.3, 32.6], [-6, 29.8], [-10.9, 33.9], [40.4, 49.9], [44.9, 60], [38.6, 43]].every(([a, b]) => merKm(a, b, 60) >= 30), 'Victoria, Tanganyika, Malawi, Caspienne, Aral et Van : pas la mer');
ok([[31.2, 29.9], [41, 29], [46.5, 30.7], [15.6, 39.5], [30.33, 48.28], [35.7, 139.8], [-6.2, 106.8]].every(([a, b]) => merKm(a, b, 90) < 45), 'Alexandrie, Constantinople, Odessa, Massaoua, le Golfe, Edo et Batavia : la mer');
for (const e of [0, 1, 2, 3, 4, 5]) {
  const g = new Game(); try { g.start(e, e === 1 ? 'et' : 'mu', 5); } catch { continue; } const S = g.sites, F = S.filter(ferme); ok(F.length > 20 && F.every((s) => !s.coastal && !s.lv.port && !g.garrisonUnits(s).some((u) => u.cls === 'ship')), `époque ${e} : ${F.length} lieux sans port ni navire`);
  ok(S.filter((s) => s.coastal).every((s) => merKm(s.lat, s.lon, 120) < 90), 'tout port touche la mer ouverte'); const co = (n) => S.find((s) => s.name === n).index; ok(g.seaKm(co('Alexandrie'), co('Constantinople'), 'et') < 9000, 'la Méditerranée se navigue');
  ok(![...g.forces.values()].some((f) => g.isFleet(f) && f.at != null && ferme(S[f.at])), 'aucune flotte enfermée');
  ok(Object.values(g.voies).every((v) => v.path.every((u) => u < S.length || S[u - S.length].coastal || S[u - S.length].kind === 'mer') && v.path.length > 1), 'les grandes routes n’empruntent plus ces eaux');
}
{ // une partie d'avant : un village du lac Victoria qu'on croyait au bord de la mer, avec un port et des navires
  const g = new Game(); g.start(1, 'et', 7); const m = g.sites.find((s) => s.name === 'Gondar').index, p = g.sites.find((s) => s.coastal && s.kind === 'ville' && s.name === 'Massaoua'), v = g.ajouterLieu({ id: 'f1', name: 'Port du lac', lat: 0.35, lon: 32.6, kind: 'ferme', coastal: true, voisins: [m] });
  ok(!v.coastal && v.clos, 'le village n’est plus côtier'); v.owner = p.owner = 'et'; v.lv.port = 2; v.rang = 'bast'; v.queue.push({ kind: 'build', cat: 'port', lv: 3, left: 2 }); const u = g.addUnit ? null : null;
  const id = 9001; g.units.set(id, { id, cls: 'ship', owner: 'et', men: 100, str: 100, xp: 0, site: v.index, type: 'gue' }); v.garrison.push(id); const D = JSON.parse(JSON.stringify(g.saveData())); const h = new Game(); h.loadData(D); const w = h.sites[v.index];
  ok(!w.coastal && !w.lv.port && !w.rang && !w.queue.some((q) => q.cat === 'port'), 'à la relecture : ni port, ni bastion, ni chantier naval'); ok(!w.garrison.includes(id) && h.sites[p.index].garrison.includes(id), `les navires sont à ${p.name}`);
  ok(!h.canBuild(w.index, 'port', 1).ok, 'aucun port ne peut s’y bâtir'); for (let k = 0; k < 24; k++) h.endTurn?.(); ok(h.sites.filter(ferme).every((s) => !s.lv.port), 'deux ans plus tard, toujours rien');
}
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
