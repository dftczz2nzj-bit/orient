// Mémoire des frontières (qui tenait quoi, mois après mois) et comparaison entre puissances.
export const terres = {
  /** À la fin de chaque tour : on ne note que les lieux qui ont changé de mains. d = [mois, lieu, maître, …]. */
  noteTerres() {
    if (!this.terres) { const base = this.sites.map((s) => s.owner || 0); this.terres = { t0: this.t, base, d: [] }; this._terresNow = base.slice(); return; }
    const now = this._terresNow || (this._terresNow = this.ownersAt(Infinity).map((o) => o || 0));
    for (const s of this.sites) { const o = s.owner || 0; if (o !== now[s.index]) { this.terres.d.push(this.t, s.index, o); now[s.index] = o; } }
  },
  /** Les maîtres de chaque lieu au mois t. */
  ownersAt(t) { const T = this.terres, own = T.base.slice(), d = T.d; for (let k = 0; k < d.length && d[k] <= t; k += 3) own[d[k + 1]] = d[k + 2]; return own; },
  /** Les mois où quelque chose a bougé. */
  terresDates() { const T = this.terres, L = [T.t0]; for (let k = 0; k < T.d.length; k += 3) if (T.d[k] !== L[L.length - 1]) L.push(T.d[k]); if (L[L.length - 1] !== this.t) L.push(this.t); return L; },
  /** Chaque puissance en chiffres : lieux, habitants, revenu et commerce du mois, soldats, navires. */
  comparaison() {
    const M = new Map(Object.values(this.polities).filter((p) => p.alive).map((p) => [p.id, { id: p.id, lieux: 0, habitants: 0, revenu: Math.max(0, p.income || 0), commerce: Math.max(0, (p.tradeR || 0) + (p.tollIn || 0) + (p.netG || 0)), soldats: 0, navires: 0 }]));
    for (const s of this.sites) { const e = s.owner && M.get(s.owner); if (e && s.kind !== 'pont' && s.kind !== 'mer') { e.lieux++; e.habitants += s.pop; } }
    for (const u of this.units.values()) { const e = M.get(u.owner); if (e) { if (u.cls === 'ship') e.navires++; else e.soldats += u.men; } }
    return [...M.values()].filter((e) => e.lieux);
  },
};
