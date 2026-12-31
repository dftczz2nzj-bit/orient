import assert from 'node:assert/strict';
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 5);
const own = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville');
const a = own.find((s) => g.menAt(s) >= 1000) || own[0];
for (let i = 0; i < 4; i++) g.makeUnit('mu', 'inf', a);
const b = own.filter((s) => s !== a).sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y))[0];
assert.ok(g.setRank(b.index, 'cit')); assert.equal(g.wanted(b), 20000);
assert.ok(g.setRank(a.index, 'nu')); assert.equal(g.menAt(a), 0, 'la ville sans défense se vide');
assert.ok(g.menTo(b) > 0, 'les renforts sont en route');
assert.ok(g.buildables('mu').forts.some((x) => x.s === b), 'proposée aux fortifications');
g.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert.equal(g.sites[b.index].rang, 'cit');
const before = g.menTo(g.sites[b.index]) + g.menAt(g.sites[b.index]);
for (let i = 0; i < 6; i++) await g.endTurn(() => 'auto');
assert.ok(g.menAt(g.sites[b.index]) > 0, 'les renforts sont arrivés ' + before);
// après la paix, l'étranger s'en va
const foe = Object.keys(g.polities).find((q) => q !== 'mu' && g.polities[q].alive && g.countOwned(q) && !g.atWar(q, 'mu') && !g.friendly(q, 'mu'));
const home = g.sites.find((s) => s.owner === 'mu' && s.kind === 'ville');
const u = g.makeUnit(foe, 'inf', g.sites.find((s) => s.owner === foe && s.kind !== 'pont' && s.kind !== 'mer'));
const f = g.createForce(foe, [u.id], u.site); f.at = home.index; f.route = [];
assert.ok(g.sendHome() >= 1); assert.notEqual(g.sites[f.at].owner, 'mu');
console.log('places : tout va bien');
const many = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville').slice(0, 5).map((s) => s.index);
assert.equal(g.setRanks(many, 'fort', 'mu'), 5); assert.equal(g.addWanted(many, 5000, 'mu'), 5); assert.ok(many.every((i) => g.wanted(g.sites[i]) >= 5500));
console.log('rangs groupés : tout va bien');
// quotas, répartition, recrutement, ports
{
  const g = new Game(); g.start(3, 'mu', 5); g.polities.mu.gold = 1e6;
  const own = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville');
  const port = own.find((s) => s.lv.port > 0), cit = own.find((s) => s !== port && (s.lv.urb >= 1 || s.lv.def >= 1));
  g.setRanks([cit.index, port.index], 'cit', 'mu'); g.setWanted(cit.index, 7000, 'mu');
  assert.equal(g.wanted(cit), 7000); assert.equal(g.sameRank(cit.index, 'mu'), 2); assert.equal(g.wanted(port), 7000);
  assert.ok(g.garrisonCap(cit) * 300 >= 7000, 'la place peut loger son quota');
  let Q = g.quotas('mu'); assert.equal(Q.rows.length, 2);
  for (let i = 0; i < 4; i++) g.makeUnit('mu', 'ship', own.find((s) => s.lv.port > 0 && s !== port) || port);
  const before = g.quotas('mu').lack; const n = g.share('mu'); Q = g.quotas('mu');
  console.log('répartis', n, 'manque', before, '→', Q.lack, 'navires', Q.navLack);
  const P = g.recruitPlan('mu'); if (Q.lack > Q.spare) assert.ok(P.L.length, 'on propose de recruter');
  const r = g.recruitLack('mu'); console.log('levées', r.n, r.men, r.ships, 'manque', g.quotas('mu').lack);
  g.pushSpare(null, 'mu');
  for (let i = 0; i < 8; i++) await g.endTurn(() => 'auto');
  const E = g.quotas('mu'); console.log('après 8 mois', E.rows.map((r) => `${r.s.name} ${r.here}/${r.want} nav ${r.navHere}/${r.navWant}`).join(' ; '));
  assert.ok(E.rows.every((r) => r.here > 0));
}
// compléter la défense : les quotas d'abord, puis les places les plus proches
{
  const g = new Game(); g.start(3, 'mu', 5);
  const own = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville' && !g.garrisonUnits(s).length);
  const [a, b, c] = own; g.setRanks([a.index], 'cit', 'mu'); g.setRanks([b.index], 'fort', 'mu'); g.setWanted(a.index, 2000, 'mu'); g.setWanted(b.index, 1000, 'mu');
  const uids = []; for (let i = 0; i < 10; i++) uids.push(g.makeUnit('mu', 'inf', c).id);
  const f = g.createForce('mu', uids, c.index);
  const P = g.gardePlan('dispositif', new Set([f.id]), 'mu'), vers = (s) => P.go.filter((e) => e.s === s).reduce((n, e) => n + e.units.length, 0);
  assert.equal(P.over, 0); assert.equal(P.go.reduce((n, e) => n + e.units.length, 0), 10, 'tout le monde a une ville');
  assert.ok(vers(a) >= 4 && vers(b) >= 2, `quotas remplis : ${vers(a)} et ${vers(b)}`);
  g.garde('dispositif', new Set([f.id]), 'mu');
  console.log('dispositif : tout va bien', vers(a), vers(b));
}
// « Mettre en garnison » : le quota d'abord, même loin, puis la ville la plus proche
{
  const g = new Game(); g.start(3, 'mu', 5);
  const own = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville' && !g.garrisonUnits(s).length);
  const here = own[0], cit = own[5]; g.setRanks([cit.index], 'cit', 'mu'); g.setWanted(cit.index, 1000, 'mu');
  const uids = []; for (let i = 0; i < 6; i++) uids.push(g.makeUnit('mu', 'inf', here).id);
  const f = g.createForce('mu', uids, here.index);
  const P = g.gardePlan('proche', new Set([f.id]), 'mu'), vers = (s) => P.go.filter((e) => e.s === s).reduce((n, e) => n + e.units.length, 0);
  assert.equal(vers(cit), 2, 'le quota'); assert.equal(vers(here), 4, 'le reste sur place');
  console.log('garnison : tout va bien');
}
// camps de réserve : les surplus s'y postent
{
  const g = new Game(); g.start(3, 'mu', 5);
  const own = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville' && !g.garrisonUnits(s).length);
  const here = own[0], camp = own[3], cit = own[5];
  g.setRanks([cit.index], 'cit', 'mu'); g.setWanted(cit.index, 1000, 'mu'); assert.equal(g.setDepot([camp.index], true, 'mu'), 1);
  const uids = []; for (let i = 0; i < 6; i++) uids.push(g.makeUnit('mu', 'inf', here).id);
  const f = g.createForce('mu', uids, here.index);
  const P = g.gardePlan('proche', new Set([f.id]), 'mu'), vers = (s) => P.go.filter((e) => e.s === s).reduce((n, e) => n + e.units.length, 0);
  assert.equal(vers(cit), 2, 'le quota'); assert.equal(vers(camp), 4, 'le reste au camp');
  g.garde('proche', new Set([f.id]), 'mu');
  g.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert.ok(g.sites[camp.index].depot);
  assert.ok(g.pushSpare(null, 'mu') > 0, 'le surplus part aux camps');
  g.setRank(camp.index, 'nu', 'mu'); assert.ok(!g.sites[camp.index].depot);
  console.log('camps : tout va bien');
}
// marche forcée par arme, renforts comptés, commandants
{
  const g = new Game(); g.start(3, 'mu', 5);
  const own = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville' && !g.garrisonUnits(s).length);
  const here = own[0], cit = own[5];
  g.setRanks([cit.index], 'cit', 'mu'); g.setWanted(cit.index, 3000, 'mu');
  const uids = []; for (const c of ['inf', 'inf', 'inf', 'cav', 'art']) uids.push(g.makeUnit('mu', c, here).id);
  const f = g.createForce('mu', uids, here.index);
  g.garde('dispositif', new Set([f.id]), 'mu');
  const R = [...g.forces.values()].filter((x) => x.garde === cit.index);
  assert.equal(R.length, 3, 'une colonne par arme'); assert.ok(R.every((x) => x.haste), 'marche forcée');
  assert.equal(g.gardePlan('proche', null, 'mu').go.filter((e) => R.includes(e.f)).length, 0, 'les renforts en route ne sont pas détournés');
  g.setRanks([cit.index], 'cit', 'mu');
  const u = g.makeUnit('mu', 'inf', cit), x = g.idleOf('mu', 'war')[0] || g.mkPerson('mu', 'g', false, 'mu');
  x.owner = 'mu'; x.status = 'hired'; x.rest = 0;
  assert.ok(g.setCommander(cit.index, x.id, 'mu')); assert.ok(!g.isIdle(x)); assert.equal(g.postOf(x), 'commandant');
  const xp = g.xpOf(u); g.commanderMonth([]); assert.ok(g.xpOf(u) > xp, 'entraînement');
  g.setVie(cit.index, 'def', 'mu'); const b = g.fortBonus(cit); g.commanderMonth([]); g.commanderMonth([]); assert.ok(g.fortBonus(cit) > b, 'défense');
  g.setVie(cit.index, 'work', 'mu'); const up = g.unitUpkeep(u), gold = g.siteEco(cit).gold; g.setCommander(cit.index, null, 'mu'); assert.ok(g.unitUpkeep(u) > up, 'entretien'); assert.ok(g.siteEco(cit).gold < gold, 'production');
  assert.ok(g.isIdle(x) || x.rest > g.t);
  g.fillCommanders('mu'); g.loadData(JSON.parse(JSON.stringify(g.saveData())));
  await g.endTurn(() => 'auto'); await g.endTurn(() => 'auto');
  console.log('commandants : tout va bien');
}
// renforts en route : mois restants
{
  const g = new Game(); g.start(3, 'mu', 5);
  const own = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville' && !g.garrisonUnits(s).length);
  const here = own[0], cit = own[5];
  g.setRanks([cit.index], 'cit', 'mu');
  const uids = []; for (const c of ['inf', 'cav']) uids.push(g.makeUnit('mu', c, here).id);
  g.garde('dispositif', new Set([g.createForce('mu', uids, here.index).id]), 'mu');
  const R = g.renforts('mu'); assert.ok(R.L.length >= 2 && R.months >= 1); assert.equal(R.months, Math.max(...R.L.map((e) => e.m)));
  const e = R.L.at(-1); await g.endTurn(() => 'auto'); if (g.forces.has(e.f.id) && g.isRenfort(e.f)) assert.ok(g.monthsLeft(e.f) <= e.m, 'le compte descend');
  console.log('renforts : tout va bien', R.L.map((x) => x.m).join(' '));
}
// rééquiper toutes les garnisons
{
  const g = new Game(); g.start(3, 'mu', 5);
  const s = g.sites.find((x) => x.owner === 'mu' && x.kind === 'ville' && x.lv.urb > 0);
  const u = g.makeUnit('mu', 'inf', s); u.tech = 1; g.polities.mu.gold = 1e6;
  const P = g.garRearmPlan('mu'); assert.ok(P.n >= 1); const r = g.rearmAll('mu'); assert.equal(r.n, P.n); assert.equal(u.tech, g.effTech(s)); assert.equal(g.garRearmPlan('mu').L.length, 0);
  console.log('rééquipement : tout va bien', r.n, r.cost);
}
// écran des citadelles
{
  const g = new Game(); g.start(3, 'mu', 5);
  const s = g.sites.find((x) => x.owner === 'mu' && x.kind === 'ville');
  g.setRanks([s.index], 'cit', 'mu'); g.makeUnit('mu', 'inf', s);
  const C = g.citadels('mu'); assert.ok(C.length >= 1); const c = C.find((x) => x.s === s); assert.ok(c.men > 0 && c.grades.reduce((a, b) => a + b, 0) === c.units);
  assert.equal(g.setAllVie('def', 'mu'), C.length); assert.ok(C.every((x) => x.s.vie === 'def'));
  console.log('citadelles : tout va bien');
}
// pas de départs en continu, et un renfort ne se débande pas
{
  const g = new Game(); g.start(3, 'mu', 5);
  const own = g.sites.filter((s) => s.owner === 'mu' && s.kind === 'ville' && !g.garrisonUnits(s).length);
  const [a, b, c] = [own[0], own[5], own[3]];
  g.setRanks([b.index], 'cit', 'mu'); g.setRanks([a.index], 'fort', 'mu'); g.setWanted(a.index, 0, 'mu');
  g.makeUnit('mu', 'inf', a); g.makeUnit('mu', 'inf', c); g.setDepot([c.index], true, 'mu');
  assert.equal(g.concentrate('mu'), 0, 'ni les places ni les camps n’envoient rien tout seuls');
  g.setRanks([c.index], 'nu', 'mu'); assert.equal(g.garrisonUnits(c).length, 0, 'la ville sans défense se vide');
  const d = own[2]; g.polities.mu.noAuto = true; g.setRanks([d.index], 'nu', 'mu'); g.makeUnit('mu', 'inf', d); assert.equal(g.concentrate('mu'), 0, 'coupé');
  const f = [...g.forces.values()].find((x) => x.owner === 'mu' && x.garde != null); f.morale = 0; g.supplyMonth(f, []); assert.ok(g.forces.has(f.id) && f.morale >= 30, 'le renfort tient');
  console.log('départs et moral : tout va bien');
}
// garnison au travail : défenses et remparts sans frais, même sans emplacement libre
{
  const g = new Game(); g.start(3, 'mu', 5);
  const s = g.sites.find((x) => x.owner === 'mu' && x.kind === 'ville' && !x.lv.def && x.slots > 0);
  s.tech = 30; s.slots = g.usedSlots(s);   // aucun emplacement libre
  g.setRanks([s.index], 'cit', 'mu'); for (let i = 0; i < 10; i++) g.makeUnit('mu', 'inf', s);
  const x = g.idleOf('mu')[0] || g.mkPerson('mu', 'v', false, 'mu'); x.owner = 'mu'; x.status = 'hired'; x.rest = 0;
  assert.ok(g.setCommander(s.index, x.id, 'mu')); g.setVie(s.index, 'work', 'mu');
  const gold = g.polities.mu.gold, free = g.freeSlots(s);
  for (let i = 0; i < 80; i++) g.commanderMonth([]);
  assert.ok(s.lv.def >= 2 && s.wall >= 1, 'bâti'); assert.equal(g.polities.mu.gold, gold, 'sans frais'); assert.equal(g.freeSlots(s), free, 'sans emplacement');
  g.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert.equal(g.freeSlots(g.sites[s.index]), free);
  console.log('ouvrages : tout va bien', s.lv.def, s.wall);
}
// la cour : autant de candidats et de recrues qu'on veut
{
  const g = new Game(); g.start(3, 'mu', 5); g.polities.mu.gold = 1e6;
  let hired = 0; for (let k = 0; k < 12; k++) for (const x of g.callCandidates('war')) if ((x.fam = g.facPresentes('mu')[0]) && g.hire(x.id, 'mu').ok) hired++;
  assert.equal(hired, 96, 'sans plafond'); assert.ok(g.courtOf('mu').length > g.courtMax('mu'));
  for (let k = 0; k < 20; k++) g.callCandidates('gov'); assert.ok([...g.gen.values()].filter((x) => x.called != null && x.status === 'free').length <= 60);
  assert.equal(g.callCandidates('sea').length, 8);
  g.loadData(JSON.parse(JSON.stringify(g.saveData()))); await g.endTurn(() => 'auto');
  console.log('cour : tout va bien', g.courtOf('mu').length);
}
// factions ralliées : comptées du pays, et on peut en faire venir d'autres
{
  const g = new Game(); g.start(3, 'mu', 5); g.polities.mu.gold = 1e6;
  const c = g.invitable('mu')[0], fam = c.facs[0];
  assert.ok(g.inviteFact(fam, 'mu', g.facPlein('mu', fam) ? g.facFaible('mu') : null).ok); const x = g.courtOf('mu').filter((y) => y.fam === fam && y.conq)[0];
  assert.ok(g.isHome(x, 'mu')); assert.ok(g.joined('mu').includes(fam));
  const L = g.callCandidates(fam, 'mu'); assert.ok(L.length === 8 && L.every((y) => y.fam === fam && g.isHome(y, 'mu') && y.status === 'free'));
  assert.ok(g.hire(L[0].id, 'mu').ok);
  g.loadData(JSON.parse(JSON.stringify(g.saveData()))); assert.ok(g.isHome(g.gen.get(L[0].id), 'mu'));
  console.log('factions : tout va bien', fam);
}
