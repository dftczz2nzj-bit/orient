// La recherche : personne ne rattrape tout seul. On avance en bâtissant des lieux d'étude, par des accords, ou grâce à sa métropole. L'écart peut devenir immense.
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';

/** Points par mois d'un lieu de culte ou d'étude, selon son niveau : un grand centre vaut bien plus que plusieurs petits. */
export const ETUDE = [0, 0.5, 1.5, 3, 5.5, 9];
/** prix : points d'un niveau ; frein : au-delà du niveau de l'époque, chaque niveau coûte tant de plus. Rien n'aide celui qui est en retard. */
export const RECH = { base: 80, pente: 4, frein: 1.11, peuple: 60000, dilue: 0.7, petit: 0.75, conquis: 3, metro: [0, 1.4, 2.2, 3, 3.8], or: 0.02, foule: 60000 };

export const recherche = {
  techCout(t) { return RECH.base + RECH.pente * t; },
  /** Le niveau au-delà duquel on défriche : celui de l'époque, ou celui de l'Europe pour qui en reçoit livres et ingénieurs. */
  techFront(pid, C = this.techEpoque()) { return pid && POLITIES[pid]?.culture === 'eu' && this.metroSupport(pid) ? Math.max(C, this.europe() - 1) : C; },
  techFrein(s, C = this.techEpoque()) { const f = this.techFront(s.owner, C); return s.tech > f ? RECH.frein ** (f - s.tech) : 1; },
  /** Le savoir se dilue dans la foule : plus il y a de monde à instruire, plus chaque niveau demande de lieux d'étude. 1 pour 60 000 habitants, 3,8 pour 400 000. */
  techFoule(pid) { return pid ? Math.max(RECH.petit, (this.armee(pid).pop / RECH.peuple) ** RECH.dilue) : 1; },
  techAllure(s, C = this.techEpoque()) { return this.techFrein(s, C) / this.techFoule(s.owner); },
  /** Ce qu'enseigne un lieu de culte ou d'étude : son niveau d'abord, la foule très peu. */
  cultePts(s, lv = s.lv.rel) { return ETUDE[lv || 0] * (1 + 0.1 * Math.log2(1 + s.pop / 2000)); },
  /** Le savoir de l'Europe : un peu devant en 1500, loin devant en 1800. */
  europe() { return Math.min(50, this.techEpoque() + 4 + 10 * clamp((this.year - 1500) / 300, 0, 1)); },
  /** Ce qu'un port reçoit de la métropole chaque mois. */
  techMetro(s) { const o = s.owner; if (!o || !(s.lv.port > 0) || POLITIES[o].culture !== 'eu') return 0; const S = this.metroSupport(o); return S ? Math.min(6, Math.max(0, this.europe() - (S < 2 ? 3 : 0) - s.tech)) * 0.25 * RECH.metro[S] : 0; },
  /** Ateliers, mines, plantations et ports rendent mieux chez les plus avancés. */
  savoirOr(s) { return clamp(1 + RECH.or * (s.tech - this.techEpoque()), 0.75, 1.4); },
  /** Un immense pays ne lève pas autant de soldats par habitant qu'un petit : il faut les nourrir, les réunir, les tenir. */
  foule(pop) { return pop <= RECH.foule ? pop : RECH.foule * (pop / RECH.foule) ** 0.8; },
};
