// Où part l'or : grands monuments, pillage du trésor quand une capitale tombe.
import { POLITIES } from '../data/polities.js';
import { PAYS_EU } from '../data/europe.js';
import { clamp } from './util.js';
const NAMES = { eu: 'Grande cathédrale', ar: 'Grande mosquée', pe: 'Place royale', mu: 'Grand mausolée', hi: 'Grand temple', sk: 'Temple d’or', bu: 'Grande pagode', zh: 'Palais impérial', ja: 'Grand château', ko: 'Grand palais', ma: 'Grande mosquée', no: 'Tente d’or', af: 'Grand palais', tr: 'Grande maison commune' };
export const MONUMENT_MONTHS = 24, LOOT = 0.5;

export const splendor = {
  monumentsOf(pid) { let n = 0; for (const s of this.sites) if (s.owner === pid && s.monument) n++; return n; },
  monumentName(s) { return PAYS_EU[this.paysEu(s.owner)]?.mon || NAMES[s.owner ? this.cultOf(s.owner) : s.culture] || 'Grand monument'; },
  canMonument(i, pid = this.player) {
    const s = this.sites[i], no = (reason) => ({ ok: false, reason });
    if (!s || s.owner !== pid) return no('Ce lieu n’est pas à vous');
    if (s.monument) return no('Déjà bâti');
    if (s.kind !== 'ville' || s.lv.urb < 4) return no('Il faut une ville de niveau 4');
    if (this.sites.some((x) => x.owner === pid && x.queue.some((q) => q.kind === 'monument'))) return no('Un seul grand chantier à la fois');
    return { ok: true, cost: 6000 * (1 + this.monumentsOf(pid)), months: MONUMENT_MONTHS };
  },
  buildMonument(i, pid = this.player) {
    const c = this.canMonument(i, pid), p = this.polities[pid]; if (!c.ok || p.gold < c.cost) return false;
    p.gold -= c.cost; this.sites[i].queue.push({ kind: 'monument', left: c.months, cost: c.cost });
    this.recompute(); this.emit(false); return true;
  },
  finishMonument(s, notes) {
    s.monument = this.monumentName(s); const p = this.polities[s.owner]; if (!p) return;
    p.rep = clamp(p.rep + 10, 0, 100);
    for (const pr of this.pairs.values()) if ((pr.a === s.owner || pr.b === s.owner) && !pr.war) pr.rel = clamp(pr.rel + 5, -100, 100);
    notes.push({ type: 'build', site: s.index, p: [s.owner], text: `${s.monument} de ${s.name} : ${this.polityName(s.owner)} éblouit ses voisins` });
  },
  /** Contentement dans tout le royaume : +2 par monument, +10 au plus ; +15 dans la ville elle-même. */
  monumentJoy(s) { return (s.monument ? 15 : 0) + Math.min(10, 2 * (this._mon?.[s.owner] || 0)); },
  countMonuments() { this._mon = {}; for (const s of this.sites) if (s.monument && s.owner) this._mon[s.owner] = (this._mon[s.owner] || 0) + 1; },
  aiMonument(pid, owned) {
    const p = this.polities[pid]; if (p.camp || p.gold < 9000 || this.rand() > 0.1) return;
    const b = owned.filter((s) => s.kind === 'ville' && s.lv.urb >= 4 && !s.monument).sort((a, b) => (b.index === p.capital) - (a.index === p.capital) || b.pop - a.pop)[0]; if (!b) return;
    const c = this.canMonument(b.index, pid); if (c.ok && p.gold > c.cost + 3000) this.buildMonument(b.index, pid);
  },

  /** Capitale : la ville historique si le royaume la tient, sinon sa plus grande ville. */
  capitalOf(pid) {
    const p = this.polities[pid]; if (!p) return null;
    if (p.capital != null && this.sites[p.capital]?.owner === pid) return p.capital;
    let b = null; for (const s of this.sites) { if (s.owner !== pid || s.kind === 'pont') continue; if (s.name === POLITIES[pid].capital) { b = s; break; } if (!b || s.pop > b.pop) b = s; }
    return (p.capital = b ? b.index : null);
  },
  /** La capitale tombe : la moitié du trésor change de mains ; si c'était le dernier lieu, tout. */
  sackTreasury(winner, loser, s, notes) {
    const a = this.polities[winner], b = this.polities[loser]; if (!a || !b) return;
    const last = this.countOwned(loser) === 0, cap = b.capital === s.index; if (!last && !cap) return;
    const g = Math.floor(Math.max(0, b.gold) * (last ? 1 : LOOT)); b.gold -= g; a.gold += g; if (cap) { b.capital = null; this.sackPalace(loser); }
    this.sackN = (this.sackN || 0) + 1; this.sackG = (this.sackG || 0) + g;
    notes.push({ type: 'capture', site: s.index, p: [winner, loser], lost: loser, text: `${s.name}, capitale de ${this.polityName(loser)}, tombe : ${this.polityName(winner)} emporte ${g.toLocaleString('fr-FR')} or` });
  },
};
