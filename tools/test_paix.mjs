// Aucune guerre du joueur ne se termine sans son accord.
import assert from 'node:assert';
import { Game } from '../js/game.js';
let offres = 0;
for (const seed of [5, 11, 23, 31]) {
  const g = new Game(); g.start(3, 'mu', seed); g.polities.mu.gold = 1e6; g.startWar('mu', 'sa'); g.startWar('mr', 'mu');
  for (let t = 0; t < 90 && !g.over; t++) {
    const avant = g.warsOf('mu');
    await g.endTurn(async () => 'auto');
    for (const q of avant) assert(g.atWar('mu', q) || !g.polities[q].alive || g.over, `graine ${seed}, tour ${t} : paix avec ${q} sans accord`);
    offres += (g.demands || []).filter((d) => d.type === 'paix' && d.t === g.t - 1).length;
  }
}
assert(offres > 0, 'des offres de paix arrivent');
const g = new Game(); g.start(3, 'mu', 5); g.startWar('mu', 'sa');
assert(g.offerPeace('sa', 'mu', 100, 0)); assert(g.atWar('mu', 'sa'));
g.answerDemand(0, false); assert(g.atWar('mu', 'sa') && !g.offerPeace('sa', 'mu', 100, 0), 'refusée : pas tout de suite une autre');
g.pair('sa', 'mu').refPaix = -99; assert(g.offerPeace('sa', 'mu', 100, 0)); const or = g.polities.mu.gold; g.answerDemand(0, true);
assert(!g.atWar('mu', 'sa') && g.polities.mu.gold > or, 'acceptée : paix signée et or reçu');
console.log(offres, 'offres reçues, aucune paix imposée');
console.log('tout va bien');
