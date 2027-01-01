// Les villages libres et les terres vides.  node tools/test_libres.mjs
import { Game } from '../js/game.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
const neuf = (era, pid) => { const g = new Game(); g.start(era, pid, 7); return g; };
const poser = (g, pid, s, x = 1) => { const f = [...g.forces.values()].filter((y) => y.owner === pid && !g.isFleet(y)).sort((a, b) => g.forceMen(b) - g.forceMen(a))[0]; f.at = s.index; f.route = []; f.edge = null; f.mode = 'hold'; for (const u of g.forceUnits(f)) u.men = Math.max(10, Math.round(u.men * x)); return f; };
for (const era of [1, 2, 3]) {
  const g = neuf(era, era === 1 ? 'et' : 'mu'), V = g.sites.filter((s) => s.vl);
  ok(V.length > 20 && V.every((s) => s.pop === 500 && !s.owner && !g.cachee(s) && /^Village /.test(s.name) || !/^(Ferme|Mine|Plantation)/.test(s.name)), `époque ${era} : ${V.length} villages libres de 500 habitants`);
  ok(!g.sites.some((s) => !s.owner && g.cachee(s)), 'aucune terre vide sans maître'); ok(new Set(V.map((s) => s.name)).size === V.length, 'tous les noms sont différents');
}
const g = neuf(1, 'et'), V = g.sites.filter((s) => s.vl), ami = V.find((s) => s.culture === g.cultOf('et')), autre = V.find((s) => s.culture !== g.cultOf('et'));
ok(ami && !g.resiste(ami) && autre && g.resiste(autre), 'la même culture se rallie, une autre résiste');
poser(g, 'et', ami); ok(g.claimable(ami) !== false && g.armeeSur(ami), 'le village ami peut être occupé');
let f = poser(g, 'et', autre); ok(!g.claimable(autre), 'l’autre ne se prend pas gratuitement'); ok(g.prendreLibre ? !g.prendreLibre(autre.index)?.ok : true, 'pas de porte dérobée');
const P = g.soumissionPlan(f), m0 = g.forceMen(f); ok(P.ok && P.hommes === 125, `défenseurs : ${P.hommes}`); let R = g.soumettre(f.id); ok(R.gagne && autre.owner === 'et' && g.forceMen(f) < m0 && autre.pop < 500, `une vraie armée gagne (${R.pertes} tués sur ${m0})`);
const a2 = V.find((s) => !s.owner && g.resiste(s)); f = poser(g, 'et', a2, 0.01); R = g.soumettre(f.id); ok(!R.gagne && !a2.owner, 'une poignée d’hommes échoue'); ok(!g.soumettre(f.id).ok, 'un seul assaut par mois');
// la réserve des royaumes
const H = g.sites.filter((s) => s.owner === 'et' && g.cachee(s)); ok(H.length > 0, `${H.length} terres en réserve`);
const B = g.buildables('et'); ok(!Object.values(B).some((L) => Array.isArray(L) && L.some((o) => o.s && g.cachee(o.s))), 'aucune dans les listes de travaux');
ok(g.countOwned('et') === g.sites.filter((s) => s.owner === 'et' && !g.cachee(s)).length, 'aucune dans le compte des lieux'); ok(H.every((s) => !g.nomLieu(s).includes(s.name)), 'jamais nommées');
const [[i, L]] = [...g.voisinDe()].filter(([k, l]) => g.sites[k].owner === 'et' && l.every((x) => x.owner === 'et')); g.giveSite(g.sites[i], 'ad', {}); ok(L.every((x) => x.owner === 'ad'), 'elles suivent le village voisin');
// églises et mosquées
const nom = (o) => g.culteDe(g.sites.find((s) => s.owner === o && s.kind === 'ville')); ok(nom('et') === 'af', `Éthiopie : ${nom('et')}`); ok(nom('ad') === 'afm', `Adal : ${nom('ad')}`);
// sauvegarde
const d = JSON.parse(JSON.stringify(g.saveData())), h = new Game(); h.loadData(d); ok(h.sites.filter((s) => s.vl).length === V.length && h.sites[autre.index].name === autre.name && h.sites[a2.index].assT === a2.assT, 'la partie relue est la même');
for (let t = 0; t < 12; t++) h.endTurn?.(); ok(!h.sites.some((s) => !s.owner && h.cachee(s)) , 'un an plus tard, toujours aucun emplacement vide sans maître');
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
