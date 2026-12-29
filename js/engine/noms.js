// Noms uniques des personnages inventés, et surnoms pour ceux qui se distinguent.
import { NOMS, SURNOMS, SURNOM_NIV, FAMILLE_DABORD, groupeNoms } from '../data/noms.js';
import { GENERALS, GOVERNORS } from '../data/people.js';
import { POLITIES } from '../data/polities.js';
import { FACT, facCult } from '../data/factions.js';

// les noms des personnages historiques ne sont jamais donnés à un inventé
const HISTORIQUES = new Set([...GENERALS, ...GOVERNORS].map((x) => x.name));
const REPRISE = 720;   // mois avant qu'un nom puisse revenir, avec « le Jeune »
const L = new Map(), listes = (g) => { if (!L.has(g)) L.set(g, NOMS[g].map((s) => s.split(','))); return L.get(g); };

export const noms = {
  freshName(pid, female, peuple) {
    const g = groupeNoms(pid, peuple, facCult(peuple) === facCult(POLITIES[pid]?.culture)), [M, F, N] = listes(g), P = female ? F : M, pick = (a) => a[Math.floor(this.rand() * a.length)];
    this.noms ||= {}; const jeune = female ? 'la Jeune' : 'le Jeune'; let name = '';
    for (let k = 0; k < 60; k++) {
      const p = pick(P), f = pick(N); name = FAMILLE_DABORD.has(g) ? `${f} ${p}` : `${p} ${f}`;
      if (HISTORIQUES.has(name)) continue;
      if (!(name in this.noms)) break;
      const bis = `${name} ${jeune}`; if (this.t - this.noms[name] >= REPRISE && !(bis in this.noms)) { name = bis; break; }
    }
    this.noms[name] = this.t; return name;
  },
  /** Redonne un nom à tous les personnages inventés de la partie, d'après les listes actuelles. */
  renameAll() {
    const L = [...this.gen.values()].filter((x) => x.fictional && POLITIES[x.k]), old = new Map(); this.noms = {};
    for (const x of L) { old.set(x.id, x.name); x.name = this.freshName(x.k, !!x.female, FACT[x.fam]?.c || POLITIES[x.k].culture); if (x.nick) x.name += ` ${x.nick}`; }
    const swap = new Map(L.map((x) => [old.get(x.id), x.name]));
    for (const x of this.gen.values()) { const m = /^(Fils|Fille|Élève) de (.+)$/.exec(x.trait || ''); if (m && swap.has(m[2])) x.trait = `${m[1]} de ${swap.get(m[2])}`; }
    for (const c of this.chron || []) if (old.has(c.id)) c.name = this.gen.get(c.id).name;
    this.dirty = true; this.emit(false); return L.length;
  },
  /** Au chargement : les noms déjà portés ne seront pas redonnés. */
  keepNames() { this.noms ||= {}; for (const x of this.gen.values()) if (x.fictional && !x.nick && !(x.name in this.noms)) this.noms[x.name] = this.t; },
  /** Chaque mois : un surnom à qui atteint le niveau. */
  nameMonth(notes) {
    for (const x of this.gen.values()) {
      if (!x.fictional || x.nick || x.lvl < SURNOM_NIV || x.status === 'dead') continue;
      const s = SURNOMS[Math.floor(this.rand() * SURNOMS.length)][x.female ? 1 : 0], old = x.name;
      x.nick = s; x.name = / l[ea] Jeune$/.test(old) ? `${old}, ${x.female ? 'dite' : 'dit'} ${s}` : `${old} ${s}`;
      if (x.owner === this.player && notes) notes.push({ type: 'gov', person: x.id, p: [this.player], text: `${old} se distingue : on l’appelle désormais « ${s} »` });
    }
  },
};
