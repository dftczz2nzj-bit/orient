// Nouvelles reliées à leur objet et gardées un an ; entrer dans la guerre d'un ami.  node tools/test_journal.mjs
import { Game } from '../js/game.js';
import { cibleVive } from '../js/journal.js';
let ko = 0; const ok = (c, m) => { console.log(`${c ? 'ok ' : 'NON'} ${m}`); if (!c) ko++; };
{
  const g = new Game(); g.start(2, 'mu', 7); const C = {}; let n = 0; for (let t = 0; t < 30 && !g.over; t++) { const s = await g.endTurn(() => 'auto'); for (const e of g.journal.filter((x) => x.t === g.t)) { n++; C[e.a] = (C[e.a] || 0) + 1; if (e.a === 'tab') (C.tabs ||= {})[e.x.slice(0, 70)] = e.d.t; if (!cibleVive(e, g)) ok(false, `lien mort dès la parution : ${e.x}`); } if (!s) break; }
  console.log(n, JSON.stringify(C, null, 0).slice(0, 2500)); const liens = n - (C.tab || 0); ok(liens / n > 0.7, `${Math.round(100 * liens / n)} % mènent à un objet précis, les autres à une page`); ok(g.journal.every((e) => g.t - e.t < 12) && g.journal.length <= 200, `${g.journal.length} nouvelles gardées`);
  const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.journal.length === g.journal.length && h.journalN === g.journalN, 'gardées dans la sauvegarde');
}
{
  const g = new Game(); g.start(2, 'mu', 7); const V = Object.keys(g.polities).filter((q) => q !== 'mu' && g.polities[q].alive && !g.atWar('mu', q)), ami = 'ot', ennemi = V.find((q) => !g.canDeclare(ami, q) && !g.canDeclare('mu', q)); for (const q of V) g.pair('mu', q).alliance = false; g.pair('mu', ami).rel = 5;
  g.declareWar(ami, ennemi, []); ok(!g.atWar('mu', ennemi) && !g.rejoindrePlan(ami, ennemi).ok, `sans amitié : ${g.rejoindrePlan(ami, ennemi).reason}`); g.pair('mu', ami).alliance = true; g.pair('mu', ami).rel = 50; ok(g.guerresAmies().some(([a, e]) => a === ami && e === ennemi), 'la guerre de l’allié est proposée'); ok(g.todo().some((x) => /rejoindre/.test(x.s)), 'elle figure dans les choses à faire');
  const r0 = g.pair('mu', ami).rel, P = g.rejoindre(ami, ennemi), G = g.warGroup(ennemi); ok(P.ok && g.atWar('mu', ennemi) && G.friends.includes(ami) && g.pair('mu', ami).rel > r0, `même guerre, même camp : avec ${G.friends}, contre ${G.foes}`); ok(g.pactCalls('mu').some((c) => c.enemy === ennemi), 'le devoir d’alliance court'); ok(!g.rejoindrePlan(ami, ennemi).ok, 'on n’y entre pas deux fois'); await g.endTurn(() => 'auto'); ok(g.atWar('mu', ennemi) || !g.polities[ennemi].alive, 'la guerre continue');
}
console.log(ko ? `${ko} échec(s)` : 'tout est bon'); process.exit(ko ? 1 : 0);
