// Redoutes élevées par les citadelles au travail.
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const s = g.sites.find((x) => x.index === g.polities.mu.capital);
s.lv.def = Math.max(1, s.lv.def); g.setRank(s.index, 'cit'); g.fillCommanders('mu', new Set([s.index])); g.setVie(s.index, 'work');
const us = g.garrisonUnits(s); if (us[0]) { us[0].men = us[0].max = 5000; }
const w = g.nextWork(s); ok(w?.cat === 'redoute' && w.months >= 1 && w.months <= 6, `chantier : ${w?.cat}, ${w?.months} mois`);
const cap = g.garrisonCap(s), bon = g.fortBonus(s), slots = g.usedSlots(s);
for (let i = 0; i < 6 && !s.redoutes; i++) g.commanderMonth([]);
ok(s.redoutes === 1, 'une redoute élevée'); ok(g.garrisonCap(s) === cap + 17, '5 000 places de plus'); ok(g.fortBonus(s) > bon, 'bonus défensif'); ok(g.usedSlots(s) === slots, 'sans emplacement');
for (let i = 0; i < 60; i++) g.commanderMonth([]);
ok(s.redoutes === g.redoutesVoulues(s), `autant que nécessaire : ${s.redoutes}`);
// point de rassemblement : le double du disponible, 20 au plus ; les villes sans défense partent d'abord
const Z = g.zones('mu'), nu = g.sites.filter((x) => x.owner === 'mu' && x !== s && x.kind !== 'pont' && x.kind !== 'mer' && Z(x.index) === Z(s.index) && g.garrisonUnits(x).some((u) => u.cls !== 'ship')).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y)).pop();
nu.rang = 'nu'; s.depot = true; g._dispo = null;
for (const u of g.garrisonUnits(nu)) u.men = u.max = 300;
const d = g.disponibles(s); ok(g.redoutesVoulues(s) === Math.min(20, Math.ceil(Math.max(g.wanted(s), g.menAt(s), 2 * d) / 5000)), `rassemblement : ${d} disponibles, ${g.redoutesVoulues(s)} redoutes voulues`);
const way = g.menTo(s), n = g.garnirRedoute(s); ok(n > 0 && g.menTo(s) - way <= 5000 + 300, `${n} unités envoyées (${g.menTo(s) - way} h)`);
ok(!g.garrisonUnits(nu).some((u) => u.cls !== 'ship'), 'la ville sans défense est partie en premier');

// travail seulement là où il y a à bâtir
g.setVie(s.index, 'drill'); s.redoutes = 0; ok(g.setAllVie('work', 'mu', null, 'red', 'def') >= 1 && s.vie === 'work', 'mise au travail là où il manque des redoutes');
s.redoutes = 20; ok(g.setAllVie('work', 'mu', new Set([s.index]), 'red', 'def') === 0 && s.vie === 'def', 'les autres passent à autre chose'); s.redoutes = 3;

const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.sites[s.index].redoutes === s.redoutes, 'sauvegardées');
process.exit(bad ? 1 : 0);
