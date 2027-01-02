// Grands emprunts : à la métropole (puissances d'Europe) ou à une confrérie protégée, jusqu'à 100 fois le revenu du mois, remboursés par mensualités.
import { POLITIES } from '../data/polities.js';
import { NETS } from '../data/reseaux.js';

export const PRET_MAX = 100, PRET_PARTS = [10, 25, 50, 100], PRET_ANS = [10, 20, 30];
export const PRET_TAUX = { metro: 0.02, net: 0.03 };   // par an, sur la somme empruntée

export const dettes = {
  debtsOf(pid = this.player) { return this.polities[pid].debts || []; },
  /** Ce qu'on doit encore sur les sommes empruntées, hors intérêts. */
  debtPrincipal(pid = this.player) { return Math.round(this.debtsOf(pid).reduce((a, d) => a + d.reste * d.a / d.total, 0)); },
  /** Prêteur expulsé : la dette reste due, mais on ne paie plus tant que dure l'expulsion. */
  debtFrozen(from, pid = this.player) { return from !== 'metro' && this.netBanned(from, pid); },
  owesNet(k, pid = this.player) { return !!this.nets[k].loan && pid === this.player || this.debtsOf(pid).some((d) => d.from === k); },
  /** La mensualité de tous les emprunts en cours. */
  debtPay(pid = this.player) { return this.debtsOf(pid).reduce((a, d) => a + (this.debtFrozen(d.from, pid) ? 0 : Math.min(d.pay, d.reste)), 0); },
  debtIncome(pid = this.player) { const p = this.polities[pid]; return Math.max(0, p.income || 0) + Math.max(0, p.trade || 0) + Math.max(0, p.dipIn || 0); },
  /** Ce qu'on peut encore emprunter, tous prêteurs réunis. */
  debtRoom(pid = this.player) { return Math.max(0, Math.floor((PRET_MAX * this.debtIncome(pid) - this.debtPrincipal(pid)) / 100) * 100); },
  lenderName(from) { return from === 'metro' ? 'la métropole' : NETS[from].full; },
  /** Les prêteurs possibles, avec la raison quand ils refusent. */
  lenders(pid = this.player) {
    const L = [];
    if (POLITIES[pid].culture === 'eu' && this.cultOf(pid) === 'eu') L.push({ from: 'metro', why: this.metroLevel(pid) ? null : 'En autonomie, la métropole ne prête pas' });
    for (const k in NETS) if (this.netIn(k, pid)) L.push({ from: k, why: this.netPol(k, pid) === 'charte' ? null : 'Il faut leur accorder une charte' });
    return L;
  },
  loanTerms(from, part, ans, pid = this.player) {
    return this.pretDe(from, Math.min(this.debtRoom(pid), Math.floor(part * this.debtIncome(pid) / 100) * 100), ans);
  },
  /** Les conditions d'un emprunt d'un montant donné. */
  pretDe(from, a, ans, pid = this.player) { const total = Math.round(a * (1 + PRET_TAUX[from === 'metro' ? 'metro' : 'net'] * ans * (from === 'metro' ? 1 : 1 - 0.5 * this.accordForce('credit', from, pid)))); return { a, total, pay: Math.ceil(total / (12 * ans)), ans }; },
  borrow(from, part, ans, pid = this.player) {
    const l = this.lenders(pid).find((x) => x.from === from); if (!l || l.why) return { ok: false, reason: l?.why || 'Ce prêteur n’est pas là' };
    const T = this.loanTerms(from, part, ans, pid); if (T.a < 100) return { ok: false, reason: 'Vous avez atteint le plafond' };
    const p = this.polities[pid]; p.gold += T.a; (p.debts ||= []).push({ from, a: T.a, total: T.total, reste: T.total, pay: T.pay }); this.recompute(); this.emit(false); return { ok: true, gold: T.a };
  },
  /** Solder d'un coup : on ne paie que la somme encore due, sans les intérêts à venir. */
  payoffCost(d) { return Math.ceil(d.reste * d.a / d.total); },
  payoff(i, pid = this.player) {
    const p = this.polities[pid], d = p.debts?.[i]; if (!d) return false; const c = this.payoffCost(d); if (p.gold < c) return false; p.gold -= c; p.debts.splice(i, 1); this.recompute(); this.emit(false); return true;
  },
  /** Après la paie du mois : la mensualité est partie avec les dépenses, sauf si le trésor n'y suffisait pas. */
  debtMonth(notes) {
    const pid = this.player, p = this.polities[pid]; if (!p.debts?.length) return;
    if (p.gold <= 0 && p.unpaid > 0) {
      p.rep = Math.max(0, p.rep - 1); for (const d of p.debts) if (d.from !== 'metro' && !this.debtFrozen(d.from, pid)) this.shiftOp(d.from, pid, -4);
      notes.push({ type: 'gold', text: 'Emprunts : la mensualité n’a pas pu être payée, vos prêteurs se méfient' }); return;
    }
    p.debts = p.debts.filter((d) => { if (this.debtFrozen(d.from, pid)) return true; d.reste -= Math.min(d.pay, d.reste); if (d.reste > 0) return true; notes.push({ type: 'gold', text: `Emprunt remboursé à ${this.lenderName(d.from)}` }); return false; });
  },
};
