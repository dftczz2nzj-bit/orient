// Vivres : les cultures nourrissent les villes au loin, les excédents voyagent sur les routes marchandes, les récoltes manquent parfois.
import { RESOURCES, FOOD_PROD } from '../data/resources.js';
import { clamp } from './util.js';

const LOSS = 0.1, SELL = 0.12, HUNGRY = 0.35, URGENT = 0.8, DRY = 0;   // pertes en route, prix du vivre : ordinaire, disette, famine
const need = (s) => s.pop / 130;
export const stockMax = (s) => s.pop / 100 * 12 + 20;

export const grain = {
  isDry(s) { return !!(this.dry && this.dry[s.region] > this.t); },
  /** Part de la récolte qui reste pendant une disette régionale. */
  dryMul(s) { return this.isDry(s) ? (s.canal ? 0.6 : DRY) : 1; },
  /** Le prix des vivres monte où l'on a faim : 0 (greniers pleins) à 1. */
  hungerOf(s) { return s.food < 0 ? 1 : this.isDry(s) ? 0.7 : 0; },
  /** Ce qu'il manque à un lieu pour tenir six mois. */
  foodWant(s) { return s.owner && s.kind === 'ville' && !s.siege ? Math.max(0, 6 * need(s) - s.food) : 0; },
  haul(s, q) { const g = q * (1 - LOSS); s.food += g; s.foodIn = (s.foodIn || 0) + g; },
  /** Une cargaison d'excédents : les lieux affamés du trajet d'abord, le reste au marché. Renvoie la quantité partie. */
  unload(pid, q, stops, market) {
    const P = this.polities, p = P[pid]; let left = q;
    const L = stops.filter((s) => this.foodWant(s) > 0 && (s.owner === pid || (!p.grainBan && this.canTrade(pid, s.owner)))).sort((a, b) => (b.owner === pid) - (a.owner === pid) || a.food / need(a) - b.food / need(b));
    for (const s of L) {
      if (left < 0.1) break; let g = Math.min(left, this.foodWant(s) / (1 - LOSS)); const o = P[s.owner];
      if (s.owner !== pid) { const c = s.food < 0 ? HUNGRY : SELL; g = Math.min(g, Math.max(0, o.gold - 50) / c); if (g <= 0) continue; p.grainIn += g * c; o.grainOut += g * c; }
      this.haul(s, g); left -= g; p.grainQ += g;
    }
    if (left > 0.1 && market && !p.grainBan) { const g = Math.min(left, 0.5 * need(market) + 4); this.haul(market, g); p.grainIn += g * SELL; p.grainQ += g; left -= g; }
    return q - left;
  },
  grainMonth(notes) {
    const S = this.sites, n = S.length, P = this.polities, R = {};
    for (const p of Object.values(P)) { p.grainIn = 0; p.grainOut = 0; p.grainQ = 0; }
    for (const s of S) { s.foodIn = 0; if (s.owner && s.over > 0.1) ((R[s.owner] ||= {})[s.region] ||= []).push(s); }
    const take = (L, q) => { let g = 0; for (const s of L) { const x = Math.min(s.over, q - g); if (x > 0) { s.over -= x; g += x; } if (g >= q - 0.01) break; } return g; };
    const give = (L, q) => { if (q > 0 && L.length) L[0].over += q; };
    for (const [pid, p] of Object.entries(P)) {
      if (!p.alive) continue;
      for (const r of p.routes || []) {
        r.food = 0; if (r.stop) continue; const A = S[r.a], B = S[r.b];
        if (RESOURCES[r.res].food) {   // la route de vivres : la récolte part vraiment
          const q = Math.min(FOOD_PROD[A.lv.res] * 0.6, Math.max(0, (A.over || 0) + A.food - 2 * need(A)), Math.max(0, stockMax(B) - B.food) + 1.5 * need(B));
          if (q > 0.1) { const o = Math.min(A.over || 0, q); A.over -= o; A.food -= q - o; this.haul(B, q); r.food = q; }
        }
        const regs = new Set(r.path.filter((u) => S[u % n].owner === pid).map((u) => S[u % n].region)), L = [...regs].flatMap((k) => R[pid]?.[k] || []); if (!L.length) continue;
        const q = take(L, 8 + 3 * A.lv.res + (r.sea ? 8 : 0)); if (q < 0.1) continue;
        const g = this.unload(pid, q, [...new Set(r.path.map((u) => S[u % n]))].filter((s) => s !== A), B); give(L, q - g); r.food += g;
      }
    }
    // grandes routes : les étapes bien pourvues ravitaillent celles qui manquent
    for (const v of this.voieList()) {
      const E = v.et.map((i) => S[i]); if (!E.some((s) => this.foodWant(s) > 0)) continue; let cap = 0.4 * v.pros;
      for (const s of E) { if (cap < 1) break; const L = R[s.owner]?.[s.region]; if (!L) continue; const q = take(L, Math.min(cap, 15)); if (q < 0.1) continue; const g = this.unload(s.owner, q, E.filter((x) => x !== s), null); give(L, q - g); cap -= g; }
    }
    // famine : on achète au loin tant qu'il y a de l'or et des amis pour vendre
    for (const s of S) {
      if (!s.owner || s.food >= 0 || s.siege || s.kind === 'pont') continue; const p = P[s.owner]; if (!p || p.noGrain || p.gold < 100) continue;
      for (const o in R) {
        if (o !== s.owner && (P[o].grainBan || !this.linked(s.owner, o) || !this.canTrade(s.owner, o))) continue; const L = Object.values(R[o]).flat(), c = o === s.owner ? 0.2 : URGENT;
        const q = take(L, Math.min((-s.food + need(s)) / (1 - LOSS), Math.max(0, p.gold * 0.05) / c)); if (q <= 0) continue; this.haul(s, q); p.grainOut += q * c; if (o !== s.owner) { P[o].grainIn += q * c; P[o].grainQ += q; } if (s.food >= 0) break;
      }
    }
    for (const s of S) s.over = 0;
    this.dryMonth(notes);
  },
  /** Mousson manquée, sécheresse : quelques mois de disette dans une région, de temps en temps. */
  dryMonth(notes) {
    this.dry ||= {}; const me = this.player;
    for (const k in this.dry) if (this.dry[k] <= this.t) { delete this.dry[k]; if (this.sites.some((s) => s.owner === me && s.region === Number(k))) notes.push({ type: 'supply', text: `${this.regions[k].name} : les pluies reviennent, la disette s’achève` }); }
    if (this.t < 6 || this.rand() > 0.14) return; const k = Math.floor(this.rand() * this.regions.length); if (this.dry[k] || (this.dryLast ||= {})[k] > this.t - 96) return;
    this.dry[k] = this.t + 6 + Math.floor(this.rand() * 6); this.dryLast[k] = this.t; const L = this.sites.filter((s) => s.region === k && s.owner); for (const s of L) s.food *= s.canal ? 0.8 : 0.3; const own = [...new Set(L.map((s) => s.owner))], mine = L.filter((s) => s.owner === me).sort((a, b) => b.pop - a.pop)[0];
    if (own.length) notes.push({ type: 'supply', site: mine?.index, p: own, text: `${this.regions[k].name} manque de vivres : ${this.regions[k].lat < 25 ? 'la mousson n’est pas venue' : 'la sécheresse brûle les champs'}. Le grain s’y vendra cher` });
  },
};
