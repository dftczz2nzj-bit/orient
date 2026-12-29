// Grands chantiers : payer comptant, à crédit, par concession, ou à bras d'hommes.
import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
import { GC } from '../js/engine/chantiers.js';
const neuf = () => { const g = new Game(); g.start(3, 'mu', 7); return g; };
const mois = (g, n) => { const N = []; for (let k = 0; k < n; k++) { g.gcMois(N); g.canauxMois(N); g.liensMois(N); g.implantMois(N); g.roadsMonth(N); for (const s of g.sites) for (let q = s.queue.length - 1; q >= 0; q--) { const x = s.queue[q]; if (x.kind === 'recruit' || (x.gc && !g.gcFeu(x, x.left)) || --x.left > 0) continue; s.queue.splice(q, 1); if (x.kind === 'faubourg') g.finirFaubourg(s, N); else if (x.cat) s.lv[x.cat] = x.lv; } g.gcFin(N); g.t++; } return N; };
const hommes = (g) => [...g.units.values()].filter((u) => u.owner === g.player).reduce((a, u) => a + u.men, 0);
const canal = (g) => { const M = g.sites.filter((s) => s.owner === g.player && s.kind === 'ville'); for (const a of M) for (const b of M) { if (a === b) continue; const P = g.ouvragePlan('canal', { i: a.index, j: b.index }); if (P.ok && P.cost > 3000) return [{ i: a.index, j: b.index }, P]; } return null; };

{ // le plan ne touche à rien, même sans or
  const g = neuf(), p = g.polities.mu; p.gold = 7; const [q, P] = canal(g); assert.ok(P.cost > 0 && P.months > 0 && P.nom.startsWith('Canal')); assert.equal(p.gold, 7);
  assert.ok(!g.financer('canal', q, { part: 1, par: 'or' }).ok); assert.equal(g.canaux_.length, 0);
}
{ // comptant : comme avant
  const g = neuf(), p = g.polities.mu; const [q, P] = canal(g); p.gold = P.cost + 5; const r = g.financer('canal', q, { part: 1, par: 'or' }); assert.ok(r.ok, r.reason); assert.equal(Math.round(p.gold), 5); assert.equal(g.gcs.length, 0); mois(g, P.months); assert.ok(!(g.canaux_[0].reste > 0));
}
{ // à crédit : le trésor ne bouge pas, une mensualité s'ajoute
  const g = neuf(), p = g.polities.mu; const [q, P] = canal(g); p.gold = 100; const l = g.lenders().find((x) => x.from !== 'metro'); if (l) g.nets[l.from].pol && 0;
  for (const x of g.lenders()) if (x.why) { p.rep = 100; g.setNetPol?.(x.from, 'charte'); }
  p.gold = 100; const de = g.lenders().find((x) => !x.why)?.from, r = g.financer('canal', q, { part: 1, par: 'credit', de, ans: 30 });
  if (de && g.debtRoom() + P.cost > P.cost) { assert.ok(r.ok, r.reason); assert.equal(Math.round(p.gold), 100); assert.equal(p.debts.at(-1).a, P.cost); console.log('crédit ok', de, p.debts.at(-1).pay, 'or par mois'); } else console.log('pas de prêteur dans cet essai');
}
{ // concession : rien à payer, une part des gains marchands
  const g = neuf(), p = g.polities.mu; const [q, P] = canal(g); p.gold = 100; const C = g.concession20('canal', P.cost);
  if (C.ok) { const r = g.financer('canal', q, { part: 1, par: 'conc' }); assert.ok(r.ok); assert.equal(Math.round(p.gold), 100); assert.equal(p.conc.length, 1); assert.ok(g.concPay() > 0); const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert.equal(h.polities.mu.conc.length, 1); mois(g, 240); assert.equal(p.conc.length, 0); console.log('concession ok', C.net, Math.round(C.pc * 100), '%'); } else console.log('concession :', C.reason);
  assert.ok(!g.concession20('monument', 100).ok);
}
{ // à bras d'hommes : les soldats quittent les garnisons, bâtissent, puis rentrent
  const g = neuf(), p = g.polities.mu; p.gold = 0; const L = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville'); let q, P;
  for (const s of L) { s.content = 60; for (let k = 0; k < 6; k++) g.makeUnit('mu', 'inf', s, {}); }
  g._ov++; [q, P] = canal(g); const dispo = g.brasLibres(q.i).reduce((a, e) => a + e.u.men, 0); assert.ok(dispo > 2000, `bras : ${dispo}`);
  const h0 = hommes(g), gar = () => g.sites.reduce((a, s) => a + (s.owner === 'mu' ? s.garrison.length : 0), 0), g0 = gar();
  assert.ok(!g.financer('canal', q, { part: 0 }).ok, 'il faut des bras');
  const r = g.financer('canal', q, { part: 0, men: 2000 }); assert.ok(r.ok, r.reason); const c = g.gcs[0]; assert.ok(g.gcMen(c) >= 2000); assert.ok(gar() < g0); assert.equal(hommes(g), h0);
  const dt = g.gcReste(c); assert.ok(dt > P.months, 'plus long que comptant'); const w = g.canaux_[0].reste; mois(g, 1); assert.ok(c.fait > 30 && c.fait < 60 && g.canaux_[0].reste === w, 'l’ouvrage attend les bras');
  // sauvegarde au milieu
  const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert.equal(h.gcs.length, 1); assert.equal(h.gcMen(h.gcs[0]), g.gcMen(c)); assert.equal(h.enTravaux().length, g.enTravaux().length);
  // un siège de tour complet ne perd personne en route
  await h.endTurn(() => 'auto'); assert.ok(h.gcMen(h.gcs[0]) > 0.9 * g.gcMen(c));
  // l'or vient finir le travail
  p.gold = 1e6; assert.ok(g.gcPayer(c.id).ok); assert.equal(c.men.length, 0); assert.ok(gar() === g0, 'ils sont rentrés'); mois(g, P.months + 1); assert.equal(g.gcs.length, 0); assert.ok(!(g.canaux_[0].reste > 0)); console.log('bras ok', Math.round(P.cost), 'or,', dt, 'mois avec 2 000 hommes');
}
{ // abandon : tout le monde rentre, l'ouvrage disparaît ; corvée : l'humeur s'en ressent
  const g = neuf(), p = g.polities.mu; p.gold = 0; const [q] = canal(g), s = g.sites[q.i], m0 = g.moodAim(s); assert.ok(g.financer('canal', q, { part: 0, corvee: true }).ok); assert.equal(Math.round(m0 - g.moodAim(s)), GC.humeur);
  assert.ok(g.gcAbandon(g.gcs[0].id)); assert.equal(g.canaux_.length, 0); assert.equal(g.gcs.length, 0); assert.equal(Math.round(m0 - g.moodAim(s)), 0);
}
{ // vivres : le grenier se vide au profit des travaux
  const g = neuf(), p = g.polities.mu; p.gold = 0; p.granary = 5000; const [q] = canal(g); assert.ok(g.financer('canal', q, { part: 0, viv: 1000 }).ok); mois(g, 1); assert.equal(Math.round(p.granary), 4000); assert.equal(Math.round(g.gcs[0].fait), 1000 * GC.vivre);
}
{ // lot de bâtiments, routes et quartier neuf
  const g = neuf(), p = g.polities.mu; p.gold = 0; const s = g.sites.find((x) => x.owner === 'mu' && x.kind === 'ville' && x.lv.urb >= 2 && x.slots < 4), n = s.slots, L = [];
  for (const x of g.sites) if (x.owner === 'mu' && g.canBuild(x.index, 'def', x.lv.def + 1).ok) L.push([x.index, 'def']);
  assert.ok(L.length > 3); assert.ok(g.financer('lot', { L: L.slice(0, 4) }, { part: 0, corvee: true }).ok); assert.equal(g.gcOuvrages(g.gcs[0]).length, 4);
  const R = g.myRoads().filter((r) => !g.roadWhy(r, 'mu')).slice(0, 3); if (R.length) { assert.ok(g.financer('route', { L: R.map((r) => [r.a, r.b]) }, { part: 0, corvee: true }).ok); assert.equal(g.gcOuvrages(g.gcs.at(-1)).length, R.length); }
  p.gold = 1e5; assert.ok(g.financer('faubourg', { i: s.index }, { part: 1, par: 'or' }).ok); mois(g, 18); assert.equal(s.slots, n + 1); assert.equal(s.faub, 1);
  assert.ok(g.enTravaux().every((o) => o.nom && o.reste > 0));
}
console.log('grands chantiers ok');
