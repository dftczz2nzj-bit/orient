// La cour et la chronique ne se mélangent pas ; une partie abîmée par la v2.541 est réparée à la relecture.  node tools/test_cour.mjs
import { Game } from '../js/game.js'; import { FACT } from '../js/data/factions.js'; import { evtDe } from '../js/engine/histoire.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
const g = new Game(); g.start(1, 'et', 7); for (let t = 0; t < 36; t++) await g.endTurn(() => 'auto'); const bon = (x) => x.hallOf(99).every((f) => FACT[f.fam] && f.name) && x.histo.every((c) => evtDe(c.h));
ok(g.histo.length > 0 && bon(g), `${g.histo.length} événements, ${g.hallOf(99).length} figures`); const d = JSON.parse(JSON.stringify(g.saveData())), h = new Game(); h.loadData(d); ok(h.histo.length === g.histo.length && bon(h), 'relue');
const v = JSON.parse(JSON.stringify(g.saveData())); v.chron = [...(v.chron || []), ...v.histo]; delete v.histo; const k = new Game(); k.loadData(v); ok(k.histo.length === g.histo.length && bon(k) && k.hallOf(99).length === g.hallOf(99).length, 'partie abîmée réparée');
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
