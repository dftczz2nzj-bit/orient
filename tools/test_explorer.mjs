// Envoyer une armée voir où mène une route.  node tools/test_explorer.mjs
import { Game } from '../js/game.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
for (const [e, p] of [[1, 'et'], [2, 'ot'], [3, 'mu']]) { const g = new Game(); g.start(e, p, 7); const L = g.ouvertures(); ok(L.length > 0 && L.every((o) => g.isKnown(o.de) && !g.isKnown(o.vers) && !g.cachee(g.sites[o.vers])), `${p} : ${L.length} ouvertures, toutes vers un vrai lieu inconnu`); }
const g = new Game(); g.start(1, 'et', 9); let T = null;
for (const f of g.forces.values()) if (f.owner === 'et' && !g.isFleet(f)) { const q = g.explProches(f, 3, true)[0]; if (q && (!T || q.p.m < T.p.m)) T = { f, ...q }; }
ok(T, `l’armée trouve une route : ${T?.p.m} mois, vers ${T?.o.cap}`); ok(g.explArmees(T.o).some((x) => x.f === T.f), 'la route trouve l’armée');
const but = T.o.vers, avant = g.ouvertures().length; ok(g.explorerRoute(T.f.id, T.o.id, true) && T.f.expl?.to === but, 'ordre donné');
const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.forces.get(T.f.id).expl?.to === but, 'ordre gardé dans la sauvegarde');
let note = null, n = 0; for (; n < 24 && !note; n++) { const s = await g.endTurn(() => 'auto'); note = s?.notes.find((x) => x.text.includes('a exploré la route')); }
ok(note && g.isKnown(but), `après ${n} mois : ${note?.text}`); ok(!g.ouvertures().some((o) => o.vers === but), 'la route n’est plus à explorer'); ok(!g.forces.has(T.f.id) || g.forces.get(T.f.id).expl?.suite || /plus aucune/.test(note?.text), 'elle continue'); console.log(avant, '->', g.ouvertures().length);
g.stopForce(T.f.id); ok(!g.forces.get(T.f.id)?.expl, 'on peut l’arrêter');
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
