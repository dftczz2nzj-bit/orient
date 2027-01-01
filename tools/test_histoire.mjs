// Les quatre cents événements : bien écrits, possibles, variés d'une partie à l'autre, et de vrais effets.  node tools/test_histoire.mjs
import { Game } from '../js/game.js';
import { EVTS, evtDe, durable } from '../js/engine/histoire.js';
import { POLITIES } from '../js/data/polities.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
ok(EVTS.length >= 400, `${EVTS.length} événements`); ok(new Set(EVTS.map((e) => e.titre)).size === EVTS.length, 'tous différents');
const bad = EVTS.filter((e) => !e.L.length || e.L.some((x) => x.k === '?' || !['p', 'c', 'f', 't', 'q', 'd', 'mur', 'urb', 'rev', 'o', 'rep', 'L', 'm', 'inf', 'mer', 'col', 'g', 'paix', 'rel'].includes(x.k) || [...(x.a || []), ...(x.b || [])].some((q) => !POLITIES[q])) || e.qui?.some((q) => !POLITIES[q]) || (e.lieu && !(e.lieu.r > 0)));
ok(!bad.length, `lignes bien écrites ${bad.map((e) => e.titre + ' ' + e.fx).join(' ; ')}`); console.log('effets durables :', EVTS.filter((e) => durable(e)).length);
// chaque événement se joue sans erreur, à toutes les réponses
const poss = new Set(); for (const era of [1, 2, 3, 4, 5]) {
  let g; const neuf = () => { g = new Game(); g.start(era, { 1: 'et', 2: 'ot', 3: 'mu', 4: 'mc', 5: 'mc' }[era], 7); g.histVus = new Set(); g.pendingNotes = []; }; neuf(); const Y = g.date.year; g.histDans = () => true; let n = 0;
  for (const E of EVTS) { if (Math.abs(E.an - Y) > 110) continue; Object.defineProperty(g, 'date', { value: { year: E.an, month: 3 }, configurable: true }); const S = g.histPeut(E); if (!S) continue; poss.add(E.id); n++; const me = g.player; g.player = S.owner; g.asks = [];
    try { g.histArrive(E, S, []); const a = g.asks[0]; if (a) { const v = g.askView(a); if (v.choices.some((c) => !c.e || /undefined|NaN/.test(c.e + c.n)) || /undefined/.test(v.text + v.title)) throw new Error(JSON.stringify(v.choices)); if (v.choices[0].cost) g.polities[g.player].gold = 1e5; const r = g.answerAsk(a.id, n % v.choices.length); if (!r.ok) throw new Error(r.reason); } } catch (e) { ok(false, `${E.titre} : ${e.message}`); } g.player = me; if (n % 12 === 0) { neuf(); g.histDans = () => true; } }
  ok(!g.sites.some((s) => !Number.isFinite(s.pop) || !Number.isFinite(s.food) || !Number.isFinite(s.content)) && Object.values(g.polities).every((p) => Number.isFinite(p.gold)), `époque ${era} : ${n} événements joués`);
}
const jamais = EVTS.filter((e) => !poss.has(e.id)); ok(jamais.length < 45, `${poss.size} ont leur place dans une partie de départ ; les autres dépendent de la carte : ${jamais.slice(0, 50).map((e) => `${e.titre} (${e.an})`).join(', ')}`);
// deux parties du même royaume se ressemblent peu
const V = []; for (const s of [3, 11]) { const g = new Game(); g.start(1, 'et', s); g.polities.et.gold = 3000; for (let t = 0; t < 120 && !g.over; t++) await g.endTurn(() => 'auto'); V.push(new Set(g.chron.map((c) => c.h))); console.log(g.chron.filter((c) => c.h != null).map((c) => `${1515 + Math.floor(c.t / 12)} ${c.non ? '(non) ' : ''}${evtDe(c.h).titre}`).join(' · ')); const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.chron.length === g.chron.length && h.suites.length === g.suites.length, 'gardés dans la sauvegarde'); }
const com = [...V[0]].filter((x) => V[1].has(x)).length; ok(V[0].size >= 12 && V[1].size >= 12 && com < 0.5 * V[0].size, `en dix ans : ${V[0].size} et ${V[1].size} événements, ${com} en commun`);
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
