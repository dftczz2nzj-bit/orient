// La milice : les habitants défendent leur ville, sans solde ni garnison. Et ce qu'un pays peut porter de soldats.
import { CLASSES } from '../data/troops.js';
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';
import { CANONS } from './charroi.js';

export const MILICE = { ville: 0.07, camp: 0.04, faible: 30 };
/** Part des habitants sous les armes : au-delà de « aise » chaque soldat coûte plus cher ; au-delà de « paix » ou « guerre » on ne lève plus personne. */
export const ARMEE = { aise: 0.12, paix: 0.2, guerre: 0.28, sol: [3000, 5000], euro: [6000, 9000], surcout: 0.4 };

export const milice = {
  /** Les habitants prêts à se battre sur leurs murs : plus la ville est peuplée et contente, plus ils sont nombreux. */
  miliceDe(s) { return !s.owner || s.kind === 'pont' || s.kind === 'mer' ? 0 : Math.max(0, Math.round(s.pop * (s.kind === 'ville' ? MILICE.ville : MILICE.camp) * clamp((s.content - 15) / 50, 0, 1.1)) - (s.milU || 0)); },
  milicePow(s) { return this.miliceDe(s) / 100 * CLASSES.inf.k * Math.min(0.8, 0.45 + 0.015 * s.tech); },
  /** Tout ce qu'il faut vaincre pour prendre la place : garnison et milice, derrière leurs murs. */
  placeDef(s) { return (this.unitsPower(this.garrisonUnits(s)) + this.milicePow(s)) * (1 + this.fortBonus(s)); },
  /** Rien ni personne pour fermer les portes. */
  ouverte(s) { return !this.garrisonUnits(s).length && !(this.defDe(s) > 0) && !(this.murDe(s) > 0) && this.miliceDe(s) < MILICE.faible; },
  /** Mois que la place tient sans garnison : ses murs d'abord, puis ses habitants ; l'artillerie et le nombre raccourcissent le siège. ap : puissance de l'assiégeant. */
  tientMois(s, ap = 0) {
    const m = this.miliceDe(s); let k = 1 + 1.5 * this.defDe(s) + 2 * this.murDe(s) + (s.kind === 'ville' ? 1 : 0) + (m >= MILICE.faible ? clamp(m / 150, 0.5, 3) : 0);
    if (s.siege) k *= 1 - CANONS.effet * Math.min(1, s.siege.breach / this.siegeNeed(s)); const r = ap / Math.max(1, this.milicePow(s) * (1 + this.fortBonus(s))); if (ap && r > 10) k *= 0.6; else if (ap && r > 5) k *= 0.8; return Math.max(1, Math.round(k));
  },
  /** Mois de famine avant la reddition : derrière de bons murs, on a des réserves et l'on se rationne. */
  famineMois(s) { return 2 + this.defDe(s) + this.murDe(s); },
  /** L'assaut contre les seuls habitants. Rend true si la place tombe. */
  assautMilice(f, s, notes) {
    const D = this.milicePow(s) * (1 + this.fortBonus(s)), A = this.forcePower(f), gagne = A > D * 1.3, m = this.miliceDe(s), perte = clamp((gagne ? 0.35 : 0.5) * D / Math.max(1, A), 0, 0.35), avant = this.forceMen(f);
    for (const u of this.forceUnits(f)) u.men = Math.max(10, Math.round(u.men * (1 - perte))); const morts = Math.round(m * (gagne ? 0.5 : 0.25)); s.milU = (s.milU || 0) + morts; s.pop = Math.max(20, s.pop - morts); const eux = avant - this.forceMen(f);
    if (f.owner === this.player || s.owner === this.player) notes.push({ type: 'battle', site: s.index, won: (f.owner === this.player) === gagne, text: `Assaut de ${s.name} : ${gagne ? 'la milice est débordée' : 'la milice tient bon'} (${eux} assiégeants et ${morts} habitants tués)`, bt: { lieu: s.name, contre: f.owner === this.player ? s.owner : f.owner, moi: f.owner === this.player ? eux : morts, eux: f.owner === this.player ? morts : eux } });
    if (!gagne) f.morale = clamp(f.morale - 12, 0, 100); return gagne;
  },
  // ---------- ce que le pays peut porter ----------
  /** Soldats du royaume et limites : { men, pop, aise, max, part }. Les marins ne comptent pas. */
  armee(pid = this.player) {
    const c = `${this.t}|${this.units.size}|${this._ov}`; if (this._arm?.c !== c) this._arm = { c, M: null }; if (!this._arm.M) { const M = this._arm.M = {}, de = (q) => (M[q] ||= { men: 0, pop: 0 }); for (const u of this.units.values()) if (u.owner && u.cls !== 'ship') de(u.owner).men += u.men; for (const s of this.sites) if (s.owner) { const x = de(s.owner); x.pop += s.pop; for (const q of s.queue) if (q.kind === 'recruit' && !q.cls.startsWith('ship')) x.men += q.men; } }
    const x = this._arm.M[pid] || { men: 0, pop: 0 }, sol = POLITIES[pid]?.culture === 'eu' ? ARMEE.euro : ARMEE.sol, guerre = this.warring ? this.warring.has(pid) : this.warsOf(pid).length > 0; return { ...x, aise: Math.max(sol[0], Math.round(this.foule(x.pop) * ARMEE.aise)), max: Math.max(sol[1], Math.round(this.foule(x.pop) * (guerre ? ARMEE.guerre : ARMEE.paix))), part: x.pop ? x.men / x.pop : 0 };
  },
  /** Régiments que le pays peut encore lever. */
  resteArmee(cls, pid = this.player) { const c = cls.split(':')[0]; if (c === 'ship') return Infinity; const A = this.armee(pid); return Math.max(0, Math.floor((A.max - A.men) / CLASSES[c].men)); },
  /** Ce que coûte en plus une armée trop grosse pour le pays. Les parties d'avant ne sont pas ruinées d'un coup. */
  surArmee(pid) { const A = this.armee(pid); return A.men <= A.aise ? 1 : 1 + Math.min(this.regle >= 2 ? 2 : 0.25, ARMEE.surcout * (A.men / A.aise - 1)); },
};
