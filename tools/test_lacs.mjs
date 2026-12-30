// Les lacs portent les barques ; leurs villes ont un port fluvial, pas un port de mer. Et le bilan d'un droit de passage.
import { Game } from '../js/game.js';
import { lacs, lacPres } from '../js/lacs.js';
import { LACUSTRES } from '../js/engine/lacustre.js';
let ko = 0; const ok = (c, t) => { console.log(c ? 'ok ' : 'ÉCHEC', t); if (!c) ko++; };
const g = new Game(); g.start(3, 'et', 7); const at = (n) => g.sites.find((s) => s.name === n);
ok(lacs().length >= 30, `${lacs().length} lacs`); ok(lacs().every((l) => l.pts.length > 5), 'des eaux dans chacun');
const go = at('Gondar'), bd = at('Plantation de Baher Dar'); ok(g.riverOf(go.index) === 'Lac Tana' && g.auLac(go.index), 'Gondar a son port sur le lac Tana'); ok(!go.coastal && !go.lv.port && g.quaiLv(go.index) >= 1, 'port fluvial, pas de port de mer');
ok(g.seaKm(go.index, at('Massaoua').index) === Infinity, 'plus de navire de Gondar à la mer Rouge'); ok(g.sites.filter((s) => LACUSTRES.has(s.id)).length === LACUSTRES.size, 'tous les lieux des lacs existent');
bd.owner = go.owner = 'et'; const c = g.canBuild(bd.index, 'quai', 1, 'et'); g.polities.et.gold = 9000; ok(g.canBuild(bd.index, 'quai', 1, 'et').ok, `port fluvial à bâtir à Baher Dar (${c.reason || c.cost})`); const sans = g.route(go.index, bd.index, 'et').km; bd.quai = 1; g._rn = null;
const l = g.riverLeg('et', go.index, bd.index), avec = g.route(go.index, bd.index, 'et').km; ok(l && l.km > 60 && l.km < 180, `traversée de ${Math.round(l?.km)} km`); ok(avec < sans / 2, `trajet ${Math.round(sans)} → ${Math.round(avec)}`);
{ const x = g.riverFrom(go.index).get(bd.index); ok(x.aval === 0, 'pas de courant sur un lac'); }
// fonder une cité au bord du lac, en touchant l'eau
const P = g.citePlan(11.95, 37.05, 'et'); ok(P.ok && P.fleuve === 'Lac Tana' && !P.cote, `cité au bord du lac (${P.reason || P.fleuve})`); ok(!lacPres(P.lat, P.lon, 5)?.dans && lacPres(P.lat, P.lon, 8), 'sur la rive, pas dans l’eau'); ok(!g.fondPlan(12, 37.3, 'et').ok, 'pas de ville au milieu du lac');
g.fonderCite(11.95, 37.05, 'Port-Essai', 'et'); for (let i = 0; i < 8 && !at('Port-Essai'); i++) g.implantMois([]); ok(at('Port-Essai') && g.hasQuai(at('Port-Essai').index), 'la cité naît avec son port');
// le Nil Bleu, une fois aménagé, mène du lac à la Méditerranée
const F = g.fleuvePlan('Nil Bleu', null, 'et'), kh = at('Khartoum') || at('Assouan'); g.canaux_.push({ brins: F.brins, lit: 'Nil Bleu', vers: null, nom: 'Nil Bleu', reste: 0, owner: 'et' }); g.eauxChangees(); ok(g.riverFrom(go.index).has(kh.index), `du lac Tana à ${kh.name} par le Nil Bleu`);
ok(at('Suzhou') && g.riverOf(at('Suzhou').index) === 'Grand Canal', 'le fleuve passe avant le lac'); ok(g.riverFrom(at('Jiujiang').index).size > 10, 'le Yangzi reste entier');
// partie d'avant : un port de mer et des navires à Gondar
{ const d = JSON.parse(JSON.stringify(g.saveData())), s = d.sites[go.index]; s.lv.port = 4; s.quai = 0; const u = { ...d.units[0], id: 'uEssai', cls: 'ship', nav: 'gue', site: go.index, owner: 'et', force: null }; d.units.push(u); s.garrison.push('uEssai'); const h = new Game(); h.loadData(d); const q = h.sites[go.index]; ok(q.lv.port === 0 && q.quai === 3, 'ancienne partie : le port devient fluvial'); ok(!q.garrison.includes('uEssai') && (!h.units.has('uEssai') || h.sites[h.units.get('uEssai').site].coastal), 'les navires ont gagné la mer'); h.endTurn?.(); ok(true, 'le tour passe'); }
// droit de passage
{ const h = new Game(); h.start(3, 'mu', 7); let n = 0, plein = 0; for (const q of Object.keys(h.polities)) { if (q === 'mu' || !h.polities[q].alive || h.atWar('mu', q)) continue; const p = h.pair('mu', q), v = p.passage, B = h.passageBilan(q); n++; if (B.neufs.length || B.vite.length || B.fronts.length || B.cours.length) plein++; if (p.passage !== v || B.vite.some((x) => !(x.t1 < x.t0))) ok(false, `bilan ${q}`); } ok(n > 5 && plein > 0, `bilan de passage : ${plein} accords utiles sur ${n}`); }
process.exit(ko ? 1 : 0);
