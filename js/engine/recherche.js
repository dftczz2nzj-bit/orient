// La recherche : personne ne rattrape tout seul. On avance en y consacrant une part de ses revenus, en bâtissant des lieux d'étude, par des accords, ou grâce à sa métropole. L'écart peut devenir immense.
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';

/** Part des revenus consacrée au savoir : ce qu'elle ajoute à toute la recherche. La part compte, pas la somme : un petit pays y gagne autant qu'un géant. */
export const EFFORT = [{ nom: 'Rien', part: 0, gain: 0 }, { nom: 'Un peu', part: 5, gain: 80 }, { nom: 'Beaucoup', part: 12, gain: 200 }, { nom: 'Priorité', part: 25, gain: 400 }];
/** prix : points d'un niveau ; frein : au-delà du niveau de l'époque, chaque niveau coûte tant de plus. Rien n'aide celui qui est en retard. */
export const RECH = { base: 60, pente: 3.2, frein: 1.09, conquis: 3, metro: [0, 1.4, 2.2, 3, 3.8], or: 0.02, foule: 60000 };

export const recherche = {
  techCout(t) { return RECH.base + RECH.pente * t; },
  /** Le niveau au-delà duquel on défriche : celui de l'époque, ou celui de l'Europe pour qui en reçoit livres et ingénieurs. */
  techFront(pid, C = this.techEpoque()) { return pid && POLITIES[pid]?.culture === 'eu' && this.metroSupport(pid) ? Math.max(C, this.europe() - 1) : C; },
  techAllure(s, C = this.techEpoque()) { const f = this.techFront(s.owner, C); return s.tech > f ? RECH.frein ** (f - s.tech) : 1; },
  /** Ce qu'enseigne un lieu de culte ou d'étude : son niveau d'abord, la foule très peu. */
  cultePts(s, lv = s.lv.rel) { return lv > 0 ? lv * (0.25 + 0.05 * Math.log2(1 + s.pop / 2000)) : 0; },
  effortDe(pid) { return EFFORT[this.polities[pid]?.rech || 0]; },
  effortMul(pid) { return 1 + this.effortDe(pid).gain / 100; },
  effortOr(pid) { return this.effortDe(pid).part / 100 * Math.max(0, this.polities[pid].income + (this.polities[pid].trade || 0)); },
  setEffort(n, pid = this.player) { if (!EFFORT[n]) return false; this.polities[pid].rech = n; this.recompute(); this.emit(false); return true; },
  /** Le savoir de l'Europe : un peu devant en 1500, loin devant en 1800. */
  europe() { return Math.min(50, this.techEpoque() + 4 + 10 * clamp((this.year - 1500) / 300, 0, 1)); },
  /** Ce qu'un port reçoit de la métropole chaque mois. */
  techMetro(s) { const o = s.owner; if (!o || !(s.lv.port > 0) || POLITIES[o].culture !== 'eu') return 0; const S = this.metroSupport(o); return S ? Math.min(6, Math.max(0, this.europe() - (S < 2 ? 3 : 0) - s.tech)) * 0.25 * RECH.metro[S] : 0; },
  /** Ateliers, mines, plantations et ports rendent mieux chez les plus avancés. */
  savoirOr(s) { return clamp(1 + RECH.or * (s.tech - this.techEpoque()), 0.75, 1.4); },
  /** Un immense pays ne lève pas autant de soldats par habitant qu'un petit : il faut les nourrir, les réunir, les tenir. */
  foule(pop) { return pop <= RECH.foule ? pop : RECH.foule * (pop / RECH.foule) ** 0.8; },
  aiEffort(pid, p) {
    if (this.t % 6 !== pid.charCodeAt(0) % 6) return; const f = POLITIES[pid].profile, eu = POLITIES[pid].culture === 'eu', net = p.net + (p.rechC || 0) + this.metroSub(pid), va = (n) => net - EFFORT[n].part / 100 * Math.max(0, p.income + (p.trade || 0)) > 5;
    const aise = p.gold / Math.max(60, p.income); let n = p.gold < 400 ? 0 : aise > 14 ? 2 : aise > 4 ? 1 : 0; if (eu || f === 'marchand' || f === 'religieux') n++; if (f === 'expansionniste' && !eu) n--; n = clamp(n, 0, 3); while (n > 0 && (!va(n) || (p.gold < 250 && n > 1))) n--; p.rech = n;
  },
};
