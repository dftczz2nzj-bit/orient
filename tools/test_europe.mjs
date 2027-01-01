// Chaque puissance européenne a ses factions, ses ouvrages, ses troupes et ses charges ; le joueur commence avec quinze personnes à la cour.
import { Game } from '../js/game.js';
import { BY, FACT, facDe, facNom } from '../js/data/factions.js';
import { PAYS_EU } from '../js/data/europe.js';
import { slotName, wallName } from '../js/data/slots.js';
import { PALACE } from '../js/engine/palace.js';
let bad = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAUX', t); if (!c) bad++; }, P = ['pt', 'nl', 'gb', 'fr', 'es', 'ru'];
const plein = (v) => typeof v === 'string' && v.trim() && !/undefined/.test(v);
for (const p of P) {
  const E = PAYS_EU[p], N = BY.eu.map((f) => facDe(f, p));
  ok(N.every((F) => plein(F.name) && plein(F.text) && plein(F.notice) && F.needs.length && F.gift) && new Set(N.map((F) => F.name)).size === 9, `${p} : ${N.map((F) => F.name).join(', ')}`);
  ok(['urb', 'def', 'port', 'rel', 'inf', 'cav', 'gue', 'leg', 'tra'].every((k) => E[k].length === 5 && E[k].every(plein)) && E.mur.length === 3 && plein(E.spe) && plein(E.mon), `${p} : cinq niveaux partout`);
  ok(Object.keys(PALACE).filter((k) => !PALACE[k].cult || PALACE[k].cult.includes('eu')).every((k) => plein(E.pal[k])) && Object.keys(E.ch).length === 6, `${p} : palais et charges`);
}
ok(['nl', 'gb', 'ru'].every((p) => !BY.eu.some((f) => /jésuite/i.test(facNom(f, p)))), 'pas de jésuites chez les Hollandais, les Anglais et les Russes');
{ const V = BY.eu.flatMap((f) => P.map((p) => facNom(f, p))); ok(new Set(V).size === V.length, `${V.length} factions européennes, toutes différentes`); }
ok(facNom('eu_jesuites', 'mu') === FACT.eu_jesuites.name && facNom('ar_beys', 'nl') === FACT.ar_beys.name, 'ailleurs, les noms d’avant');
ok(slotName('def', 3, { owner: 'eu', pays: 'nl' }) === 'Kasteel' && slotName('def', 3, { owner: 'eu' }) === 'Forteresse' && slotName('rel', 2, { culture: 'bu', owner: 'eu', pays: 'nl' }) === 'Monastère' && wallName(0, 'nl') === '', 'ouvrages : le pays, sinon le nom commun ; les cultes locaux gardent le leur');
for (const [e, p] of [[1, 'pt'], [3, 'nl'], [3, 'gb'], [3, 'fr'], [2, 'es'], [4, 'ru'], [1, 'et'], [3, 'mu']]) {
  const g = new Game(); g.start(e, p, 11); const C = g.courtOf(p), A = C.filter((x) => x.prem), n0 = g.polities[p].net; ok(C.length === 15 && Object.keys(g.polities).every((q) => q === p || g.courtOf(q).length < 15), `${p} : ${C.length} à la cour, ${g.facPresentes(p).length} factions sur ${g.facMax(p)}`);
  ok(A.filter((x) => g.isIdle(x)).every((x) => g.salaryOf(x) === 0), 'les compagnons attendent sans solde'); const s = A.find((x) => g.isIdle(x)); g.t = 61; ok(g.salaryOf(s) > 0, 'puis ils sont payés'); g.t = 0; if (e === 3 && p === 'nl') { const u = [...g.units.values()].find((x) => x.owner === 'nl' && x.cls === 'inf' && x.cult === 'eu') || { cls: 'inf', cult: 'eu', owner: 'nl', tech: 15 }; ok(PAYS_EU.nl.inf.includes(g.unitName(u)) && PAYS_EU.nl.gue.includes(g.unitName({ cls: 'ship', nav: 'gue', owner: 'nl', tech: 5 })) && g.chargeTitle('nl', 'commerce') === PAYS_EU.nl.ch.commerce, 'troupes, navires et charges'); const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.courtOf('nl').filter((x) => x.prem).length === A.length, 'gardé dans la sauvegarde'); }
  const v = g.polities[p]; if (PAYS_EU[p]) { v.cult = 'hi'; ok(g.paysEu(p) === null && g.palNom('monnaie', p) === 'Hôtel des monnaies', 'une cour qui change de culture perd ses mots'); delete v.cult; }
}
// toutes les audiences ont un titre
{ const g = new Game(); g.start(3, 'nl', 5); for (let t = 0; t < 30; t++) await g.endTurn(async () => 'auto'); ok(g.askView({ k: 'elites', fam: 'ar_beys' }).title.includes('Princes et beys'), 'audience d’une faction'); }
process.exit(bad ? 1 : 0);
