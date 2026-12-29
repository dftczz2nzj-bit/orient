// « Battre le rappel » : former une armée en un geste à partir de la garnison d'une ville et de celles des environs.
import { deLieu } from './util.js';

export const rappel = {
  /** Les unités que l'on peut appeler vers un lieu, les plus proches d'abord. Ailleurs qu'au lieu même : une unité reste en ville, les villes agitées ne donnent rien. */
  musterSources(to, pid = this.player) {
    const dest = this.sites[to], d = (s) => Math.hypot(s.x - dest.x, s.y - dest.y), out = [];
    const towns = this.sites.filter((s) => s.owner === pid && s.garrison.length && !s.siege && s.kind !== 'mer').sort((a, b) => d(a) - d(b)).slice(0, 40);
    this._rn = new Map();   // le temps de ce calcul, les trajets en barge de chaque ville ne sont cherchés qu'une fois
    this._fb = { pid, ...this.ferryBase(pid) };
    for (const s of towns) {
      let us = this.garrisonUnits(s).filter((u) => u.cls !== 'ship');
      if (s.index !== to) { if (s.content < 40) continue; us = us.sort((a, b) => a.men - b.men).slice(1); }
      if (!us.length) continue;
      let path = [], m = 0;
      if (s.index !== to) { const r = this.wayHome(s.index, to, pid); if (!r) continue; path = r.path; m = this.marchEta({ id: 'essai', owner: pid, units: us.map((u) => u.id), at: s.index, general: null, route: [], edge: null }, path).m; }
      out.push({ s, us, path, m });
    }
    this._rn = this._fb = null;
    return out.sort((a, b) => a.m - b.m || d(a.s) - d(b.s));
  },
  /** Ce que donnerait le rappel de `men` hommes (Infinity : toute la garnison du lieu et elle seule si only). */
  musterPlan(to, men, only = false, pid = this.player, src = null) {
    const go = []; let total = 0, now = 0, months = 0;
    for (const e of src || this.musterSources(to, pid)) {
      if (only && e.s.index !== to) continue;
      if (total >= men) break;
      const take = []; for (const u of [...e.us].sort((a, b) => b.men - a.men)) { if (total >= men) break; take.push(u.id); total += u.men; if (e.s.index === to) now += u.men; }
      if (take.length) { go.push({ s: e.s, units: take, path: e.path, m: e.m }); months = Math.max(months, e.m); }
    }
    return { go, total, now, months };
  },
  muster(to, men, only = false, pid = this.player) {
    const P = this.musterPlan(to, men, only, pid); if (!P.go.length) return P;
    const dest = this.sites[to], chef = pid === this.player ? this.idleOf(pid, 'war')[0] : null;
    for (const e of P.go) {
      const here = e.s.index === to, f = this.createForce(pid, e.units, e.s.index, here && chef && this.talent(chef, 'war') >= 2 ? chef.id : null);
      f.rally = to;
      if (here) P.army = f.id; else { f.route = [...e.path]; f.mode = 'move'; f.name = this.forceName(f, 'détachement', e.s.name); P.army ||= f.id; }
    }
    P.name = `armée ${deLieu(dest.name)}`;
    this.recompute(); this.emit(false); return P;
  },
  /** Toutes les troupes en formation du royaume, ville par ville, avec le mois où elles seront prêtes. */
  forming(pid = this.player) {
    const L = [];
    for (const s of this.sites) if (s.owner === pid) s.queue.forEach((q, k) => { if (q.kind === 'recruit') L.push({ s, q, k }); });
    return L.sort((a, b) => a.q.left - b.q.left);
  },
  readyDate(left) { const t = this.t + left; return { year: this.startYear + Math.floor(t / 12), month: t % 12 }; },
};
