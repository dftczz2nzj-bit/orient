// Dernier recours : céder la production de technologie du royaume pour de l'or comptant, ou en acheter à prix fort.
export const SAVOIR_PRIX = { vend: 8, achat: 16 };   // or par point de recherche
export const SAVOIR_DUREES = [12, 24, 60];           // mois

export const savoir = {
  /** Points de recherche que le royaume produit par mois. */
  researchRate(pid = this.player) {
    let n = 0; for (const s of this.sites) if (s.owner === pid && s.tech < 50) n += this.siteEco(s).tech + this.techDiffusion(s) + this.techMetro(s);
    return n * (1 + this.coopPct(pid).pct / 100) * this.effortMul(pid);
  },
  /** Le contrat en cours, ou null. */
  savoirDeal(pid = this.player) { const c = this.polities[pid]?.savoir; return c && c.end > this.t ? c : null; },
  /** Multiplicateur de la recherche : rien tant qu'elle est vendue, le double tant qu'on l'achète. */
  savoirMult(pid) { const c = this.savoirDeal(pid); return !c ? 1 : c.k === 'vend' ? 0 : 2; },
  savoirGold(k, months, pid = this.player) { return Math.round(this.researchRate(pid) * months * SAVOIR_PRIX[k] / 10) * 10; },
  savoirTrade(k, months, pid = this.player) {
    const p = this.polities[pid];
    if (this.savoirDeal(pid)) return { ok: false, reason: 'Un contrat est déjà en cours' };
    if (!SAVOIR_PRIX[k] || !SAVOIR_DUREES.includes(months)) return { ok: false, reason: 'Contrat inconnu' };
    const gold = this.savoirGold(k, months, pid);
    if (gold <= 0) return { ok: false, reason: 'Le royaume ne produit pas de recherche' };
    if (k === 'achat' && p.gold < gold) return { ok: false, reason: 'Or insuffisant' };
    p.gold += k === 'vend' ? gold : -gold;
    p.savoir = { k, start: this.t, end: this.t + months, gold };
    return { ok: true, gold };
  },
  /** Racheter une vente : on rend la part des mois restants, avec moitié en plus. */
  savoirBuyback(pid = this.player) { const c = this.savoirDeal(pid); return c && c.k === 'vend' ? Math.round(c.gold * 1.5 * (c.end - this.t) / (c.end - c.start) / 10) * 10 : 0; },
  savoirRedeem(pid = this.player) {
    const p = this.polities[pid], cost = this.savoirBuyback(pid);
    if (!cost) return { ok: false, reason: 'Rien à racheter' };
    if (p.gold < cost) return { ok: false, reason: 'Or insuffisant' };
    p.gold -= cost; p.savoir = null; return { ok: true, cost };
  },
};
