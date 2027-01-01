// Bilans par province, et actions de masse : le même ordre donné à beaucoup de lieux ou d'armées à la fois.
import { TASKS } from './orders.js';
import { CLASSES } from '../data/troops.js';

export const MASS_BUILD = ['urb', 'res', 'port', 'rel', 'def', 'wall', 'relais', 'quai'], MASS_REC = ['inf', 'cav', 'art', 'ship:gue', 'ship:tra'];

export const masse = {
  /** Or net d'un lieu par mois, mêmes comptes que l'écran Économie. */
  siteNet(s) { const P = this.siteParts(s); return P.craft + P.taxCity + P.taxRural + P.port + P.resGold + P.resBase + P.comptoir + P.ransom - P.relCost - P.up; },
  /** Une ligne par province tenue : lieux, habitants, or, vivres, humeur, prospérité, savoir, soldats, alertes. */
  provStats(pid = this.player) {
    const R = {}; for (const s of this.sites) { const e = (R[s.region] ||= { r: s.region, all: 0, n: 0, v: 0, pop: 0, d: 0, gold: 0, food: 0, c: 0, p: 0, pv: 0, tech: 0, men: 0, free: 0, bad: 0, sites: [] }); if (s.kind === 'mer' || s.kind === 'pont' ) continue; if (this.cachee(s)) { if (s.owner === pid) { e.pop += s.pop; e.d += s.popD || 0; e.gold += this.siteNet(s); e.food += s.foodNet; e.c += s.content * s.pop; } continue; } e.all++; if (s.owner !== pid) continue; e.n++; e.sites.push(s.index); e.pop += s.pop; e.d += s.popD || 0; e.gold += this.siteNet(s); e.food += s.foodNet; e.c += s.content * s.pop; e.tech += s.tech; e.free += this.freeSlots(s); if (s.content < 35 || s.siege || s.food < 0) e.bad++; for (const u of this.garrisonUnits(s)) if (u.cls !== 'ship') e.men += u.men; if (s.qs) { e.v++; e.p += this.cityPros(s) * s.pop; e.pv += s.pop; } }
    for (const f of this.forces.values()) if (f.owner === pid && f.at != null && !this.isFleet(f)) { const e = R[this.sites[f.at].region]; if (e) e.men += this.forceMen(f); }
    return Object.values(R).filter((e) => e.n).map((e) => ({ ...e, c: e.c / (e.pop || 1), p: e.pv ? e.p / e.pv : null, tech: e.tech / e.n }));
  },
  /** Regroupe beaucoup d'ordres : un seul recalcul et un seul affichage à la fin. */
  bulk(fn) { this.recompute = () => {}; this.emit = () => {}; let r; try { r = fn(); } finally { delete this.recompute; delete this.emit; } this.recompute(); this.emit(true); return r; },

  // ---------- lieux ----------
  massOne(k, i, pid) {
    const [t, a, b] = k.split('|'), s = this.sites[i]; if (!s || s.owner !== pid) return null;
    if (t === 'b') { const c = this.canBuild(i, a, this.lvOf(s, a) + 1, pid); return c.ok && (b !== 'up' || a === 'wall' || this.lvOf(s, a) > 0) ? { cost: c.cost, go: () => this.build(i, a, pid) } : null; }
    if (t === 'd') { const c = this.defrPlan(i, pid); return c.ok || /^(Il faut \d|Or insuffisant)/.test(c.reason) ? { cost: c.cost, colons: c.colons, go: () => this.defricher(i, pid).ok } : null; }
    if (t === 'r') { const p = this.polities[pid], g0 = p.gold; p.gold = 1e9; const w = s.kind === 'pont' ? 'non' : this.recruitReq(i, a, pid); p.gold = g0; return w ? null : { cost: this.recruitCost(pid, a, s), go: () => this.recruit(i, a, pid) }; }
    if (t === 'e') { const us = this.garrisonUnits(s), c = us.length ? this.equipCost(us, s) : 0; return c >= 1 && (s.lv.urb || s.lv.def) ? { cost: c, go: () => this.rearm(us, s, pid).ok } : null; }
    if (t === 'l') return s.qs && this.shareOf(s, a) > 0 && !this.canLaw(a, b, pid, i) ? { cost: 0, go: () => this.setLaw(a, b, pid, i).ok } : null;
    if (t === 'x') return s.law && Object.keys(s.law).length ? { cost: 0, go: () => { s.law = null; return true; } } : null; return null;
  },
  /** Combien de lieux peuvent suivre l'ordre, et pour quel prix. */
  massPlan(k, ids, pid = this.player) {
    let n = 0, cost = 0, colons = this.polities[pid].col || 0; const [t, a] = k.split('|'), pool = {}, men = t === 'r' ? CLASSES[a.split(':')[0]].men : 0, reste = men ? this.resteArmee(a, pid) : Infinity;
    for (const i of this.massOrder(ids)) { const o = this.massOne(k, i, pid); if (!o) continue; if (o.colons) { if (o.colons > colons) continue; colons -= o.colons; } if (men) { if (n >= reste) break; const r = this.sites[i].region; pool[r] ??= this.levyPool(pid, r); if (pool[r] < men) continue; pool[r] -= men; } n++; cost += o.cost; }
    return { n, cost: Math.round(cost) };
  },
  massOrder(ids) { return [...ids].sort((a, b) => this.sites[a].tier - this.sites[b].tier || this.sites[b].pop - this.sites[a].pop); },
  /** Exécute, les lieux importants d'abord, tant que l'or suffit. */
  massDo(k, ids, pid = this.player) {
    const L = this.massOrder(ids), p = this.polities[pid]; return this.bulk(() => { let n = 0, poor = 0; const g0 = p.gold; for (const i of L) { const o = this.massOne(k, i, pid); if (!o) continue; if (o.cost > p.gold) { poor++; continue; } if (o.go()) n++; } return { n, poor, cost: Math.round(g0 - p.gold) }; });
  },

  // ---------- levées dans tout le royaume ----------
  /** Levées possibles ce mois-ci pour un type : lieux (les plus importants d'abord), combien chacun en donne, et le prix. L'or n'entre pas en compte ici. */
  levyPlaces(cls, pid = this.player) {
    const c = CLASSES[cls.split(':')[0]], p = this.polities[pid], g0 = p.gold, L = [], pool = {}; p.gold = 1e9;
    for (const s of this.sites) {
      if (s.owner !== pid || s.kind === 'pont' || this.recruitReq(s.index, cls, pid)) continue;
      const k = this.levySlots(s) - s.queue.filter((q) => q.kind === 'recruit').length;
      if (k > 0) L.push({ i: s.index, k, cost: this.recruitCost(pid, cls, s) });
    }
    p.gold = g0; L.sort((a, b) => this.sites[a.i].tier - this.sites[b.i].tier || this.sites[b.i].pop - this.sites[a.i].pop);
    // chaque province partage ses hommes entre ses lieux de levée
    for (const e of L) { const r = this.sites[e.i].region; pool[r] ??= Math.floor(this.levyPool(pid, r) / c.men); e.k = Math.min(e.k, pool[r]); pool[r] -= e.k; }
    // et le pays ne porte pas plus de soldats que sa limite : on sert chacun à tour de rôle, les lieux importants d'abord
    let reste = this.resteArmee(cls, pid); if (L.reduce((a, e) => a + e.k, 0) > reste) { const D = L.map((e) => e.k); for (const e of L) e.k = 0; for (let t = 0, mu = true; mu && reste > 0; t++) { mu = false; for (let j = 0; j < L.length && reste > 0; j++) if (D[j] > t) { L[j].k++; reste--; mu = true; } } }
    return L.filter((e) => e.k > 0);
  },
  /** Les n premières levées, réparties : une par lieu, puis une deuxième, etc. */
  levyOrder(cls, n, pid = this.player) { const L = this.levyPlaces(cls, pid), out = []; for (let t = 0; out.length < n && L.some((e) => e.k > t); t++) for (const e of L) if (e.k > t && out.length < n) out.push(e); return out; },
  levyDo(cls, n, pid = this.player) {
    const O = this.levyOrder(cls, n, pid), p = this.polities[pid];
    return this.bulk(() => { let done = 0; const g0 = p.gold; for (const e of O) if (this.recruit(e.i, cls, pid)) done++; return { n: done, cost: Math.round(g0 - p.gold) }; });
  },

  // ---------- armées ----------
  massArmies(fleet = false, pid = this.player) { return [...this.forces.values()].filter((f) => f.owner === pid && this.isFleet(f) === fleet); },
  armyOne(k, f, pid) {
    const [t, a] = k.split('|'); if (t === 'task') return f.at != null && !f.route.length && f.mode !== 'siege' && !f.auto && f.task !== a && !this.canTask(f, a) ? { cost: 0, go: () => this.setTask(f.id, a).ok } : null; if (t === 'free') return f.task ? { cost: 0, go: () => this.setTask(f.id, null).ok } : null; if (t === 'stop') return f.route.length ? { cost: 0, go: () => { this.stopForce(f.id); return true; } } : null;
    if (t === 'e') { const s = f.at != null && this.sites[f.at], us = this.forceUnits(f), c = s && s.owner === pid && (s.lv.urb || s.lv.def) ? this.equipCost(us, s) : 0; return c >= 1 ? { cost: c, go: () => this.rearm(us, s, pid).ok } : null; } return null;
  },
  armyPlan(k, pid = this.player) { let n = 0, cost = 0; for (const f of this.massArmies(false, pid)) { const o = this.armyOne(k, f, pid); if (o) { n++; cost += o.cost; } } return { n, cost: Math.round(cost) }; },
  armyDo(k, pid = this.player) { const p = this.polities[pid]; return this.bulk(() => { let n = 0, poor = 0; const g0 = p.gold; for (const f of this.massArmies(false, pid)) { const o = this.armyOne(k, f, pid); if (!o) continue; if (o.cost > p.gold) { poor++; continue; } if (o.go()) n++; } return { n, poor, cost: Math.round(g0 - p.gold) }; }); },

  // ---------- gouverneurs ----------
  /** Nomme le meilleur candidat libre dans chaque province sans gouverneur, les plus peuplées d'abord. */
  fillGovs(pid = this.player) {
    return this.bulk(() => { let n = 0; for (const e of this.provStats(pid).sort((a, b) => b.pop - a.pop)) { if (this.regionCfg(pid, e.r).gov) continue; const x = this.idleOf(pid).filter((y) => this.talent(y, 'gov') >= 2).sort((a, b) => this.talent(b, 'gov') - this.talent(a, 'gov'))[0]; if (!x) break; this.setGovernor(pid, e.r, x.id); n++; } return n; });
  },
  allRegions(set, pid = this.player) { let n = 0; for (const e of this.provStats(pid)) { const c = this.regionCfg(pid, e.r); if (set.pct != null && !c.gov) continue; Object.assign(c, set); n++; } this.emit(false); return n; },
  /** Photographie du mois, pour les courbes. */
  snapshot() { const p = this.polities[this.player]; let pop = 0, v = 0, pv = 0, c = 0, men = 0; for (const s of this.sites) if (s.owner === this.player) { pop += s.pop; c += s.content * s.pop; if (s.qs) { v += this.cityPros(s) * s.pop; pv += s.pop; } } for (const u of this.units.values()) if (u.owner === this.player && u.cls !== 'ship') men += u.men; return { g: Math.round(p.gold), i: Math.round(p.net || 0), h: Math.round(pop), m: Math.round(men), q: Math.round(v / (pv || 1)), c: Math.round(c / (pop || 1)) }; },
};
