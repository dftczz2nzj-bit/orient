// Vendre hors de la carte : une route marchande qui finit à une porte (port, ville de caravanes ou haute mer), puis part vers Lisbonne, Venise, Moscou ou Acapulco.
import { MARKETS } from '../data/marches.js';
import { RESOURCES } from '../data/resources.js';
import { clamp } from './util.js';

export const marches = {
  gatesOf(k) { this._gates ||= Object.fromEntries(Object.entries(MARKETS).map(([q, M]) => [q, M.gates.map((id) => this.sites.findIndex((s) => s.id === id)).filter((i) => i >= 0)])); return this._gates[k] || []; },
  /** Nom d'arrivée d'une route : la ville, ou le marché lointain. */
  destName(r) { return r.mk ? MARKETS[r.mk].name : this.sites[r.b].name; },
  /** Peut-on vendre au bout de cette route ? '' si oui, sinon la raison. */
  destStop(pid, r) {
    const B = this.sites[r.b]; if (!r.mk) return this.isMarket(pid, B) ? (r.food ? '' : this.reserveNon(pid, B)) : !B.owner ? 'ville sans maître' : B.siege ? 'ville assiégée' : this.atWar(pid, B.owner) ? 'guerre' : 'plus d’ambassade';
    const z = this.reserveNon(pid, null, r.mk); if (z) return z; return B.siege ? `${B.name} est assiégée` : B.owner && !this.canTrade(pid, B.owner) ? `${this.polityName(B.owner)} ferme ${B.name}` : '';
  },
  /** Vendeurs de chaque produit sur chaque marché : { 'marché|produit': { royaume: routes } }. */
  farSales() { const o = {}; for (const p of Object.values(this.polities)) for (const r of p.routes || []) if (r.mk) { const e = (o[r.mk + '|' + r.res] ||= {}); e[p.id] = (e[p.id] || 0) + 1; } return o; },
  /** Prix d'un produit sur un marché, 1 étant le prix ordinaire : la demande, puis la concurrence. mine : notre route y est déjà comptée. */
  farPrice(k, res, pid, F = this.farSales(), mine = false) {
    const e = F[k + '|' + res] || {}, n = Object.keys(e).filter((q) => q !== pid).length, own = Math.max(0, (e[pid] || 0) - (mine ? 1 : 0)); return (MARKETS[k].want.includes(res) ? 1.35 : 0.75) / (1 + 0.3 * n + 0.35 * own);
  },
  farGross(pid, a, k, F, mine) { const A = this.sites[a], M = MARKETS[k]; if (RESOURCES[A.res].food) return 0; return [5, 9, 15, 25][RESOURCES[A.res].cat] * (0.6 + 0.2 * A.lv.res) * 1.7 * M.size * this.farPrice(k, A.res, pid, F, mine) * (1 + this.nv(pid, 'trade') / 100); },
  /** Débouchés lointains d'une exploitation, au départ de sa carte des trajets M. */
  farFrom(pid, a, M) {
    const A = this.sites[a], n = this.sites.length, L = [], F = this.farSales(); if (RESOURCES[A.res].food) return L;
    for (const k in MARKETS) for (const b of this.gatesOf(k)) {
      const u = MARKETS[k].sea ? b + n : b, B = this.sites[b]; if (!(M.D[u] < 9000) || b === a || this.destStop(pid, { b, mk: k })) continue; const g = this.farGross(pid, a, k, F, false) * this.rapidite(A.res, a, b, M.tm[u], true), v = g * M.keep[u] * (1 - this.duty(pid, B)); if (v >= 2) L.push({ a, b, mk: k, res: A.res, g, v, km: Math.round(M.km[u]), tm: M.tm[u], sea: M.wet[u], cost: this.tradeCost(v), u });
    } return L;
  },
  /** Tableau d'un marché : ses produits et leur prix du moment, pour le joueur. */
  farBoard(k, pid = this.player) {
    const F = this.farSales(), S = this.sites, mine = new Set(S.filter((s) => s.owner === pid && s.res && s.lv.res > 0).map((s) => s.res)), all = new Set([...MARKETS[k].want, ...Object.keys(F).filter((x) => x.startsWith(k + '|')).map((x) => x.split('|')[1])]);
    return { gates: this.gatesOf(k).map((i) => ({ i, why: this.destStop(pid, { b: i, mk: k }) })), goods: [...all].filter((r) => RESOURCES[r]).map((r) => { const e = F[k + '|' + r] || {}; return { r, p: this.farPrice(k, r, pid, F, true), n: Object.keys(e).length, mine: mine.has(r), own: e[pid] || 0 }; }).sort((a, b) => b.mine - a.mine || b.p - a.p) };
  },
};
