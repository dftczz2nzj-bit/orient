// Maître d'œuvre : nommé à la cour, il bâtit ce qu'on lui demande, au niveau voulu, dans les limites du budget et de la réserve.
import { Game } from '../js/game.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const g = new Game(); g.start(3, 'mu', 7); const me = 'mu', p = g.polities[me], S = g.sites, mien = () => S.filter((s) => s.owner === me), file = (cat) => mien().filter((s) => s.queue.some((q) => q.cat === cat));
p.gold = 1e5; p.net = 500; const x = g.idleOf(me, 'gov')[0]; ok(!!x && g.nommerOe(x.id) && g.postOf(x) === 'oeuvre' && !g.isIdle(x), `${x.name} nommé, ${Math.round(100 * g.rabaisOe(me))} % de rabais`);
g.oeuvreMois([]); ok(p.gold === 1e5 && g.oeuvreDe().log.n === 0, 'sans ordre, il ne dépense rien');
g.reglerOe({ k: 'relais', lv: 2, }); g.reglerOe({ budget: 1000, garde: 5000 }); const P = g.planOe('relais'); ok(P.L.length > 20 && P.reste >= P.L.length && P.or > 0 && P.up > 0, `relais II : ${P.L.length} possibles, ${P.reste} niveaux, ${Math.round(P.or)} or, entretien +${P.up}`);
g.oeuvreMois([]); const L = g.oeuvreDe().log; ok(L.n > 0 && Math.abs(1e5 - p.gold - L.or) < 1 && L.or <= 1000, `${L.n} relais ouverts pour ${Math.round(L.or)} or, budget de 1 000 tenu`); ok(file('relais').length === L.n && !file('urb').length, 'rien d’autre que ce qui est demandé');
const n0 = L.n; g.oeuvreMois([]); ok(g.oeuvreDe().log.or <= 1100 && g.oeuvreDe().log.n > 0, 'le tour suivant, il continue');
// défenses par rang
for (const k of Object.keys(g.oeuvreDe().O)) g.reglerOe({ k, lv: 0 }); const V = mien().filter((s) => s.kind === 'ville'); const [a, b, c] = V.filter((s) => s.lv.def < 3 && g.canBuild(s.index, 'def', s.lv.def + 1).ok); g.setRanks([a.index], 'cit'); g.setRanks([b.index], 'nu'); g.setRanks([c.index], '');
g.reglerOe({ k: 'def|cit', lv: 3 }); g.reglerOe({ budget: null }); const av = new Set(file('def')); g.oeuvreMois([]); const N = file('def').filter((s) => !av.has(s)); ok(N.length && N.every((s) => s.rang === 'cit'), `défenses : ${N.map((s) => s.name).join(', ')}, citadelles seulement`);
ok(g.planOe('def|', 5).L.every((z) => !S[z.i].rang), 'les villes ordinaires ont leur propre ordre'); ok(!g.planOe('def|', 5).L.some((z) => z.i === b.index) && !g.planOe('def|cit', 5).L.some((z) => z.i === b.index), 'une ville « sans défense » n’est jamais fortifiée');
// routes, réserve, priorité, comptes
g.reglerOe({ k: 'def|cit', lv: 0 }); g.reglerOe({ k: 'route', lv: 3 }); g.oeuvreMois([]); const R = Object.values(g.roadUp).filter((u) => u.left && u.by === me).length; ok(R > 5, `${R} tronçons de route en travaux`); ok(g.planOe('route').L.every((z) => z.lv <= 3), 'jamais au-delà du niveau voulu');
g.reglerOe({ k: 'relais', lv: 3 }); g.reglerOe({ garde: 30000 }); p.gold = 30100; g.oeuvreMois([]); ok(p.gold >= 30000 - 0.01, 'la réserve n’est pas entamée'); p.gold = 1e5; p.net = -10; g.oeuvreMois([]); ok(p.gold === 1e5 && /rouge/.test(g.oeuvreDe().log.why), 'comptes dans le rouge : il attend'); p.net = 500;
g.reglerOe({ k: 'urb', lv: 3 }); g.reglerOe({ k: 'res', lv: 2 }); g.reglerOe({ k: 'relais', lv: 3 }); g.reglerOe({ budget: 2000, garde: 0, prio: 'urb' }); const u0 = file('urb').length; g.oeuvreMois([]); ok(file('urb').length > u0 && Object.keys(g.oeuvreDe().log.N)[0] === 'urb', 'la priorité passe d’abord'); g.reglerOe({ prio: null }); g.reglerOe({ k: 'urb', lv: 0 }); g.oeuvreMois([]); ok(!g.oeuvreDe().log.N.urb, 'un ordre retiré n’est plus suivi');
// un ouvrage plus cher que le budget du mois finit par se payer
for (const k of Object.keys(g.oeuvreDe().O)) g.reglerOe({ k, lv: 0 }); const cher = mien().find((s) => g.planOe('port', 5).L.some((z) => z.i === s.index)) || null; g.reglerOe({ k: 'port', lv: 5 }); g.reglerOe({ budget: 30 }); let m = 0, fait = 0; while (m++ < 40 && !fait) { g.oeuvreMois([]); fait = g.oeuvreDe().log.n; } ok(fait && m > 1, `petit budget : il met de côté ${m} mois puis bâtit`); void cher;
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.maitreOe(me)?.id === x.id && h.oeuvreDe().O.port === 5, 'nomination et ordres sauvegardés');
g.reglerOe({ budget: null, garde: 1000 }); g.reglerOe({ k: 'relais', lv: 3 }); g.reglerOe({ k: 'route', lv: 4 }); g.reglerOe({ k: 'urb', lv: 5 }); p.gold = 50000; const T = Date.now(); g.oeuvreMois([]); console.log('durée d’un gros mois', Date.now() - T, 'ms,', g.oeuvreDe().log.n, 'chantiers');
p.gold = 60000; g.oeuvreMois([], me, true); const or1 = p.gold; g.oeuvreMois([]); ok(p.gold === or1, 'demandé en cours de tour, il ne dépense pas une seconde fois');
await g.endTurn(() => 'auto'); await g.endTurn(() => 'auto'); ok(g.oeuvreDe().log.t === g.t || g.oeuvreDe().log.t === g.t - 1, 'il travaille à chaque fin de tour');
g.recall(x.id); ok(!g.maitreOe(me) && !x.oe, 'rappelé, il quitte le chantier'); const y = g.idleOf(me, 'gov')[0]; g.nommerOe(y.id); g.succeed(y, []); ok(g.maitreOe(me) && g.maitreOe(me).id !== y.id, 'à sa mort, son élève reprend l’ouvrage');
process.exit(bad ? 1 : 0);
