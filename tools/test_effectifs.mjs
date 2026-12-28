import { Game } from '../js/game.js';
import { TYPES, typeOf } from '../js/engine/effectifs.js';
const assert = (c, m) => { if (!c) throw new Error(m || 'échec'); };
const g = new Game(); g.start(1, 'mg', 3); const me = g.player;
const s = g.sites.find((x) => x.owner === me && x.lv.def >= 2); s.lv.def = 30;
for (const f of [...g.forces.values()]) if (f.at === s.index && f.owner === me) g.garrisonForce(f.id);
for (let i = 0; i < 6; i++) g.makeUnit(me, 'inf', s); for (let i = 0; i < 3; i++) g.makeUnit(me, 'cav', s);
const total = () => { const T = {}; for (const u of g.units.values()) if (u.owner === me) T[typeOf(u)] = (T[typeOf(u)] || 0) + (u.cls === 'ship' ? 1 : u.men); return JSON.stringify(TYPES.map((k) => T[k] || 0)); };
const sane = () => { for (const u of g.units.values()) { assert(u.men > 0 && u.max >= u.men, 'unité bancale'); assert((u.site != null) !== !!u.force, 'unité sans camp'); if (u.force) assert(g.forces.get(u.force)?.units.includes(u.id)); else assert(g.sites[u.site].garrison.includes(u.id)); } for (const f of g.forces.values()) assert(f.units.length && f.units.every((id) => g.units.has(id)), 'force vide'); };
const t0 = total(), count = (us, k) => g.byType(us)[k] || 0, inf = count(g.garrisonUnits(s), 'inf');
let r = g.transfer(s.index, { g: true }, { neuf: true }, { inf: 1250, cav: 200 }); assert(r.ok, r.reason); sane(); assert(total() === t0);
const f = g.forces.get(r.b); assert(count(g.forceUnits(f), 'inf') === 1250 && count(g.forceUnits(f), 'cav') === 200 && count(g.garrisonUnits(s), 'inf') === inf - 1250);
r = g.transfer(s.index, { f: f.id }, { neuf: true }, { inf: 700 }); assert(r.ok, r.reason); sane(); assert(total() === t0 && g.forceMen(g.forces.get(r.b)) === 700);
const h = g.forces.get(r.b);
r = g.transfer(s.index, { f: h.id }, { f: f.id }, { inf: 700 }); assert(r.ok && !g.forces.has(h.id)); sane(); assert(total() === t0);
r = g.transfer(s.index, { f: f.id }, { g: true }, g.byType(g.forceUnits(f))); assert(r.ok, r.reason); assert(!g.forces.has(f.id)); sane(); assert(total() === t0);
// allers-retours répétés : pas de miettes
const n0 = g.garrisonUnits(s).length;
for (let i = 0; i < 30; i++) { const x = g.transfer(s.index, { g: true }, { neuf: true }, { inf: 130 + i * 7 }); assert(x.ok, x.reason); assert(g.transfer(s.index, { f: x.b }, { g: true }, g.byType(g.forceUnits(g.forces.get(x.b)))).ok); }
sane(); assert(total() === t0); assert(g.garrisonUnits(s).length <= n0 + 6, `miettes : ${n0} → ${g.garrisonUnits(s).length}`);
assert(g.transferCheck(s.index, { g: true }, { neuf: true }, { inf: 1e6 }), 'trop');
{ const x = g.transfer(s.index, { g: true }, { neuf: true }, { inf: 2000 }); s.lv.def = 0; for (let i = 0; i < 12; i++) g.makeUnit(me, 'inf', s); assert(g.transferCheck(s.index, { f: x.b }, { g: true }, { inf: 2000 }) === 'Pas assez de place dans la garnison'); s.lv.def = 30; }
const before = count(g.garrisonUnits(s), 'inf'); assert(g.transfer(s.index, { g: true }, { out: true }, { inf: 300 }).ok); sane(); assert(count(g.garrisonUnits(s), 'inf') === before - 300);
for (let i = 0; i < 6; i++) await g.endTurn(() => 'def');
sane(); console.log('tout va bien');
