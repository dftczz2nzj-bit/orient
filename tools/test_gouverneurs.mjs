import { Game } from '../js/game.js';
const assert = (c, m) => { if (!c) throw new Error(m || 'échec'); };
const g = new Game(); g.start(1, 'mg', 3); const me = g.player; for (const e of g.govProvinces()) if (e.gov) g.setGovernor(me, e.r, null); g.recompute();
const P = g.govProvinces(), e = P[0], x = g.idleOf(me).sort((a, b) => g.talent(b, 'gov') - g.talent(a, 'gov'))[0]; assert(P.length && x);
const snap = () => JSON.stringify(g.polities[me].gov), s0 = snap(), d = g.govGain(me, e.r, x.id); assert(snap() === s0, 'l’essai a laissé une trace'); assert(Number.isFinite(d.gold + d.content + d.build));
const before = g.govEffect(me, e.r, null); assert(g.setGovernor(me, e.r, x.id)); g.recompute(); const after = g.govEffect(me, e.r, x.id);
assert(Math.abs(after.gold - before.gold - d.gold) < 0.6 && Math.abs(after.content - before.content - d.content) < 0.6, JSON.stringify([d, before, after]));
assert(g.govProvinces().at(-1).r === e.r); console.log(P.length, 'provinces ;', x.name, JSON.stringify(d), 'tout va bien');
// les vivres : un gouverneur en produit plus, davantage avec la priorité « Nourriture »
{
  const none = g.govEffect(me, e.r, null).food, with_ = g.govEffect(me, e.r, x.id).food, extra = g.govFoodGain(me, e.r);
  assert(with_ > none, 'le gouverneur ajoute des vivres'); assert(extra > 0, 'la priorité en ajoute encore');
  g.regionCfg(me, e.r).prio = 'food'; assert(Math.abs(g.govEffect(me, e.r, x.id).food - with_ - extra) < 1e-6);
  console.log('vivres', Math.round(none), '→', Math.round(with_), '→', Math.round(with_ + extra));
}
