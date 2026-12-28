// Solidarité culturelle : un grand royaume défend un voisin ami de même culture contre un conquérant étranger. Même règle pour toutes les cultures.
import { facCult } from '../data/factions.js';
import { clamp } from './util.js';
export const KIN_REL = 5, KIN_TIME = 18;
export const solidarite = {
  sameKin(a, b) { return facCult(this.cultOf(a)) === facCult(this.cultOf(b)); },
  /** Royaumes qui peuvent venir au secours de b attaqué par a : même culture que b, pas celle de a, amis, assez forts, voisins de l'un ou de l'autre. chance : d'entrer en guerre pour une IA. */
  kinOf(b, a) {
    if (!b || !a || this.sameKin(a, b)) return []; const L = [], near = new Set([...this.neighborsOf(b), ...this.neighborsOf(a)]);
    for (const q of near) { if (q === a || q === b || !this.polities[q]?.alive || !this.sameKin(q, b) || this.friendly(q, a) || this.atWar(q, b) || this.pair(q, a).truce > 0) continue; const r = this.pair(q, b).rel, k = this.power(q) / Math.max(1, this.power(a)); if (r < KIN_REL || this.power(q) < 0.8 * this.power(b) || k < 0.3) continue; L.push({ q, chance: clamp(0.25 + r / 250 + 0.25 * Math.min(1.2, k) - 0.25 * (this.warsOf(q).length > 0), 0.05, 0.75) }); }
    return L.sort((x, y) => y.chance - x.chance);
  },
  /** Une guerre commence : les grands frères jugent, et parfois s'en mêlent. */
  kinRally(a, b, notes, gid) {
    for (const { q, chance } of this.kinOf(b, a)) {
      const p = this.pair(q, a), N = (x) => this.polityName(x); p.rel = clamp(p.rel - 10, -100, 100); p.kin = { by: q, for: b, t: this.t };
      if (q === this.player) { notes.push({ type: 'diplo', p: [q, a, b], text: `${N(a)} attaque ${N(b)}, un ami de votre culture. Vous avez un motif de guerre pendant ${KIN_TIME} mois : le défendre vous vaudrait l’estime des vôtres` }); continue; }
      if (this.rand() < chance && this.startWar(q, a, -40, gid)) { const r = this.pair(q, b); r.rel = clamp(r.rel + 15, -100, 100); this.kinN = (this.kinN || 0) + 1; notes.push({ type: 'diplo', p: [q, a, b], text: `${N(q)} entre en guerre pour défendre ${N(b)}, de même culture, contre ${N(a)}` }); }
    }
  },
  /** Défendre les siens rapporte l'estime de tous ceux qui partagent la culture. */
  kinThanks(q, a, notes) { const p = this.pair(q, a), k = p.kin; if (!k || k.by !== q || this.t - k.t > KIN_TIME) return; p.kin = null; for (const o of Object.keys(this.polities)) if (o !== q && this.polities[o].alive && this.sameKin(o, q)) { const r = this.pair(q, o); if (!r.war) r.rel = clamp(r.rel + (o === k.for ? 20 : 6), -100, 100); } this.polities[q].rep = clamp(this.polities[q].rep + 4, 0, 100); },
  /** Chaque ville prise par un étranger inquiète les voisins de même culture que la victime. */
  kinFear(a, b) { if (!b || !this.polities[a] || !this.polities[b] || this.sameKin(a, b)) return; for (const q of this.neighborsOf(b)) if (q !== a && this.sameKin(q, b)) { const r = this.pair(q, a); if (!r.war && r.rel > -60) r.rel = clamp(r.rel - 1.5, -100, 100); } },
};
