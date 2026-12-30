// Un seul système pour payer un ouvrage ou un grand projet : une avance (comptant, crédit, concession), une somme par tour au-dessus d'une réserve, et des bras.
// o : un chantier de `gcs` ou un projet de `projets_`. Il porte `budget` (or par tour, 0 : rien, null : au plus vite), `garde` (réserve du trésor) et `paye` (ce tour-ci).
export const financement = {
  /** Ce que le trésor peut encore verser ce tour-ci. */
  bourseMois(o) { const b = o.budget === undefined ? 0 : o.budget ?? Infinity; return o.pause ? 0 : Math.max(0, Math.min(b - (o.paye?.t === this.t ? o.paye.n : 0), this.polities[o.owner].gold - (o.garde || 0))); },
  /** Verse v : l'avance mise de côté d'abord, le trésor ensuite. */
  verser(o, v) {
    const c = Math.min(o.caisse || 0, v), r = v - c; if (c) o.caisse -= c;
    if (r > 0) { this.polities[o.owner].gold -= r; o.paye = { t: this.t, n: (o.paye?.t === this.t ? o.paye.n : 0) + r }; }
  },
  /** Réunit a or d'avance. F : { par, de, ans }. L'or est retiré du trésor, prêt à servir. */
  lever(a, F, nom, pid = this.player, pj = null, k = 'canal') {
    const p = this.polities[pid]; if (a <= 0) return { ok: true };
    if (F.par === 'conc') { const c = this.concession20(k, a, pid); if (!c.ok) return c; (p.conc ||= []).push({ net: c.net, pc: c.pc, reste: 240, nom, a, ...(pj ? { pj } : {}) }); this.shiftOp?.(c.net, pid, 5); return { ok: true }; }
    if (F.par === 'credit') { const r = this.emprunter(F.de, a, F.ans, pid); if (!r.ok) return r; } else if (p.gold < a) return { ok: false, reason: `Or insuffisant (${Math.round(a)})` };
    p.gold -= a; return { ok: true };
  },
  /** En combien de mois tout sera payé, au rythme choisi et aux revenus d'aujourd'hui ; null si l'on n'y arrive pas. */
  moisPourPayer(reste, F, aide = 0, avance = 0, pid = this.player) {
    const p = this.polities[pid]; let or = p.gold - avance, r = reste - 0.5; const b = F.budget === undefined ? 0 : F.budget ?? Infinity;
    for (let m = 0; m <= 6000; m++) { if (r <= 0) return m; const v = Math.max(0, Math.min(b, or - (F.garde || 0), r)); r -= v + aide; or += (p.income || 0) - v; }
    return null;
  },
  /** Les tronçons d'un projet qu'on paie : ceux déjà lancés, et ceux qu'on lance. */
  resteProjet(p, tr = []) { const X = this.etatProjet(p, p.owner || this.player); return Math.max(0, X.T.reduce((a, t, k) => a + ((p.tr[k].on && p.id) || tr.includes(k) ? t.reste : 0), 0) - (p.caisse || 0)); },
  /** Finance un projet adopté et lance les tronçons `tr`. F : comme `financer`, plus budget et garde. */
  financerProjet(id, F, pid = this.player) {
    const p = (this.projets_ || []).find((x) => x.id === id); if (!p) return { ok: false, reason: 'Projet fermé' }; const tr = F.tr || [], a = Math.round(this.resteProjet(p, tr) * (F.part || 0)), r = this.lever(a, F, p.nom, pid, p.id); if (!r.ok) return r;
    p.caisse = (p.caisse || 0) + a; for (const k of tr) p.tr[k].on = true; for (const k of ['budget', 'garde', 'men', 'viv', 'corvee', 'pris']) if (F[k] !== undefined) p[k] = F[k];
    const L = this.avancerProjet(p); this.recompute(); this.emit(false); return { ok: true, nom: p.nom, ouverts: L };
  },
  /** Change les moyens d'un chantier ouvert, et avance une part de ce qui manque. */
  financerSuite(id, F) {
    const c = (this.gcs || []).find((x) => x.id === id); if (!c) return { ok: false, reason: 'Chantier fermé' }; const a = Math.round(Math.max(0, c.cost - c.fait) * (F.part || 0)), r = this.lever(a, F, c.nom, c.owner, null, c.k); if (!r.ok) return r;
    c.fait += a; c.budget = F.budget; c.garde = F.garde; this.payerMois(c); if (c.fait >= c.cost - 0.5) this.solder(c); else this.gcRegler(id, F); this.recompute(); this.emit(false); return { ok: true, nom: c.nom };
  },
  /** Le versement du tour pour un chantier seul. */
  payerMois(c) { const v = Math.min(this.bourseMois(c), c.cost - c.fait); if (v > 0) { this.verser(c, v); c.fait += v; } return Math.max(0, v); },
  solder(c) { c.fait = c.cost; const n = this.rendreBras(c); c.corvee = false; c.viv = 0; c.pris = 0; return n; },
  /** Les bras du projet vont au premier chantier entamé qui n'est pas soldé ; les autres n'en gardent pas. */
  aiderProjet(p) {
    const G = this.gcsProjet(p), t = p.pause ? null : G.find((c) => p.tr[c.tr]?.on && c.fait < c.cost);
    for (const c of G) {
      if (c !== t) { if (c.men.length) this.rendreBras(c); c.viv = 0; c.corvee = false; c.pris = 0; continue; }
      const n = this.gcMen(c), v = p.men || 0; if (n < v * 0.9) this.enrolerBras(c, v); else if (n > v) this.rendreBras(c, v); c.viv = p.viv || 0; c.corvee = !!p.corvee; c.pris = Math.min(p.pris || 0, this.captLibres(p.owner, c));
    }
    return !!t;
  },
  aides(p) { return !!(p.men || p.viv || p.corvee || (p.pris && this.captLibres(p.owner))); },
  /** Le projet se ferme : l'avance qui reste revient au trésor, sauf celle d'une concession, dont la part baisse d'autant. */
  rendreCaisse(p) {
    let x = p.caisse || 0; p.caisse = 0; const T = this.polities[p.owner];
    for (const c of T.conc || []) { if (c.pj !== p.id) continue; const r = Math.min(x, c.a); x -= r; c.pc *= 1 - r / c.a; c.a -= r; delete c.pj; } if (T.conc) T.conc = T.conc.filter((c) => c.a > 0.5 && c.pc > 0);
    T.gold += x; return x;
  },
};
