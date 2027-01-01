// Troupes d'une autre culture que celle du souverain, et places comptées à la cour : on ne conquiert pas un empire avec les seuls soldats des vaincus.
import { FACT, facCult } from '../data/factions.js';
import { clamp } from './util.js';

/** Force d'un régiment étranger : la moitié du sien ; moins sans cadres à vous, un peu plus si leur peuple accepte votre règne ou si l'un des leurs commande. Jamais autant que les vôtres. */
export const ETRANGER = { base: 0.5, cadres: 0.12, part: 0.2, accept: 0.08, chef: 0.17, max: 0.75 };
/** Lieux tenus → factions qui peuvent siéger ensemble à la cour. */
export const FACTIONS = [[6, 2], [15, 3], [35, 4], [70, 5], [120, 6], [Infinity, 7]];

const ENTREE = { accept: 12, sortie: 15, gens: 4, siens: 10 };
export const etrangers = {
  estEtranger(u) { return !!u.cult && u.cls !== 'ship' && facCult(u.cult) !== facCult(this.cultOf(u.owner)); },
  /** cadres : part des vôtres dans la troupe, de 0 à 1. */
  forceEtr(u, cadres = 1, chef = undefined) {
    if (!this.estEtranger(u)) return 1; if (chef === undefined) { const f = u.force ? this.forces.get(u.force) : null; chef = f ? this.generalOf(f) : u.site != null && this.sites[u.site].cdt ? this.cdtOf(this.sites[u.site]) : null; }
    const E = ETRANGER; return Math.min(E.max, E.base - E.cadres * (1 - Math.min(1, cadres / E.part)) + E.accept * this.accept(u.owner, u.cult) / 100 + (chef && this.cultOfPerson(chef) === facCult(u.cult) ? E.chef : 0));
  },
  cadresDe(us) { let t = 0, n = 0; for (const u of us) if (u.cls !== 'ship') { t += u.men; if (!this.estEtranger(u)) n += u.men; } return t ? n / t : 1; },
  /** Ce que valent les étrangers de cette troupe : { part, vaut, chef, cadres }, ou null s'il n'y en a pas. */
  bilanEtr(us) { let m = 0, t = 0, v = 0; const c = this.cadresDe(us); for (const u of us) { if (u.cls === 'ship') continue; t += u.men; if (this.estEtranger(u)) { m += u.men; v += u.men * this.forceEtr(u, c); } } return m ? { part: m / t, vaut: v / m, cadres: c } : null; },

  // ---------- la cour : un nombre de places ----------
  facPresentes(pid = this.player) { return [...new Set(this.courtOf(pid).map((x) => x.fam))].filter((f) => FACT[f]); },
  facMax(pid = this.player) { const n = this.countOwned(pid); return FACTIONS.find(([k]) => n <= k)[1]; },
  facPlein(pid, fam) { const L = this.facPresentes(pid); return !L.includes(fam) && L.length >= this.facMax(pid); },
  /** Une faction déjà là pour accueillir quelqu'un quand la cour est pleine. */
  facPour(pid, kind, female) {
    const L = this.facPresentes(pid).map((f) => FACT[f]), guerre = (F) => F.good.some((g) => ['tact', 'siege', 'march', 'sea'].includes(g)); if (!L.length) return null; const sexe = (F) => F.s === 'x' || F.s === (female ? 'f' : 'm'), P = L.filter((F) => sexe(F) && guerre(F) === (kind === 'g')), Q = P.length ? P : L.filter(sexe), R = Q.length ? Q : L; return R[Math.floor(this.rand() * R.length)].id;
  },
  /** Quelqu'un change de camp : si sa faction n'a pas de place chez nous, il se range derrière l'une des nôtres. */
  rallie(x, pid) { if (this.facPlein(pid, x.fam) || this.facBannie(pid, x.fam)) x.fam = this.facPour(pid, x.pk, x.female) || x.fam; },
  /** La moins influente, jamais la dernière de votre culture. */
  facFaible(pid) { const own = facCult(this.cultOf(pid)), L = this.facPresentes(pid), W = this.facPower(pid), n = L.filter((f) => FACT[f].c === own).length; return L.filter((f) => FACT[f].c !== own || n > 1).sort((a, b) => W[a] - W[b])[0] || null; },
  facSortieNon(fam, pid = this.player) { const L = this.facPresentes(pid), own = facCult(this.cultOf(pid)); if (!L.includes(fam)) return 'Absente de votre cour'; if (L.length < 2) return 'Il vous faut au moins une faction'; if (FACT[fam].c === own && L.filter((f) => FACT[f].c === own).length < 2) return 'C’est la dernière faction de votre culture'; return null; },
  /** Une faction quitte la cour : ses gens perdent leurs postes, et le peuple qui la suivait gronde. */
  facSortir(fam, pid = this.player) {
    const w = this.facSortieNon(fam, pid); if (w) return { ok: false, reason: w }; const p = this.polities[pid], c = FACT[fam].c, own = facCult(this.cultOf(pid)), L = this.courtOf(pid).filter((x) => x.fam === fam && x.k !== pid || (x.owner === pid && x.fam === fam));
    for (const x of L) { this.vacate(x); x.owner = null; x.status = 'free'; } if (p.facs) delete p.facs[fam]; if (c !== own) (p.elite ||= {})[c] = Math.max(0, (p.elite[c] || 0) - ENTREE.sortie);
    for (const s of this.sites) if (s.owner === pid && s.kind === 'ville' && (c === own || facCult(s.culture) === c)) s.content = clamp(s.content - (c === own ? ENTREE.gens : ENTREE.siens), 0, 100);
    return { ok: true, n: L.length };
  },
  /** Fait la place à une nouvelle faction. out : celle qui sort. */
  facEntrer(fam, out, pid = this.player) {
    if (!this.facPlein(pid, fam)) return { ok: true }; if (!out) return { ok: false, plein: true, reason: `Votre cour n’a de place que pour ${this.facMax(pid)} factions : l’une doit partir` };
    const r = this.facSortir(out, pid); if (!r.ok) return r; const p = this.polities[pid], c = FACT[fam].c; if (c !== facCult(this.cultOf(pid))) (p.elite ||= {})[c] = Math.min(100, (p.elite[c] || 0) + ENTREE.accept); return { ok: true, sortie: out };
  },
};
