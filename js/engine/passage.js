// Ce que change un droit de passage : les trajets de vos armées, les cours que vous pouvez joindre, et ce que l'autre y gagne.
const O = { arme: 'inf', eau: true, mer: true };
export const passage = {
  /** Fait fn() comme si le droit de passage avec q était donné (ou non), puis remet tout en place. */
  avecPassage(pid, q, oui, fn) {
    const p = this.pair(pid, q), v = p.passage, rn = this._rn, lr = this._lr, pv = this._pv || 0; p.passage = oui; this._rn = null; this._lr = null;
    try { return fn(); } finally { p.passage = v; this._rn = rn; this._lr = lr; this._pv = pv; }
  },
  /**
   * Le bilan d'un droit de passage entre pid et q :
   * { lieux, regions, de, neufs: [{ i, t }], vite: [{ i, t0, t1 }], fronts: [{ q, t0, t1 }], cours: [q], eux: { armees, hommes, guerres: [q], cours: [q] }, marchands, taux }.
   */
  passageBilan(q, pid = this.player) {
    const k = `${pid}|${q}|${this.t}|${this._ov}|${this._pv || 0}|${this._cnV}`; if (this._pb?.k === k) return this._pb.v;
    const S = this.sites, de = this.capitalOf(pid), vu = (s) => this.isKnown(s.index), chez = S.filter((s) => s.owner === q && s.kind !== 'mer' && s.kind !== 'pont' && vu(s));
    const lire = (oui) => this.avecPassage(pid, q, oui, () => ({ T: this.logiDe([de], O, {}, pid).T, moi: new Set(this.landReach(pid)), lui: new Set(this.landReach(q)) })), A = lire(false), B = lire(true);
    const mieux = (a, b) => b < Infinity && (!(a < Infinity) || (a - b >= 0.25 && b < a * 0.9)), neufs = [], vite = [];
    for (const s of S) { if (s.owner !== pid || s.kind === 'pont' || s.kind === 'mer') continue; const a = A.T[s.index], b = B.T[s.index]; if (!mieux(a, b)) continue; if (a < Infinity) vite.push({ i: s.index, t0: a, t1: b }); else neufs.push({ i: s.index, t: b }); }
    vite.sort((x, y) => (y.t0 - y.t1) - (x.t0 - x.t1) || S[y.i].pop - S[x.i].pop); neufs.sort((x, y) => S[y.i].pop - S[x.i].pop);
    const pire = (T, o) => S.reduce((m, s) => (s.owner === o && s.kind !== 'mer' && vu(s) ? Math.min(m, T[s.index]) : m), Infinity);
    const fronts = this.warsOf(pid).filter((o) => o !== q).map((o) => ({ q: o, t0: pire(A.T, o), t1: pire(B.T, o) })).filter((f) => mieux(f.t0, f.t1));
    const cours = (a, X, Y) => [...Y].filter((o) => o !== a && o !== pid && o !== q && !X.has(o) && this.polities[o]?.alive && !this.hasEmb(a, o) && !this.atWar(a, o) && !this.seaReach(a, o));
    const F = [...this.forces.values()].filter((f) => f.owner === q && !this.isFleet(f)), voisins = new Set(); for (const s of S) if (s.owner === pid) for (const e of this.adj[s.index]) if (e.kind === 'land' && S[e.to].owner) voisins.add(S[e.to].owner);
    const reg = {}; for (const s of chez) reg[s.region] = (reg[s.region] || 0) + 1;
    const v = { lieux: chez.length, regions: Object.entries(reg).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([r]) => this.regions[r].name), de, neufs, vite, fronts, cours: cours(pid, A.moi, B.moi),
      eux: { armees: F.length, hommes: F.reduce((a, f) => a + this.forceMen(f), 0), guerres: this.warsOf(q).filter((o) => o !== pid && voisins.has(o)), cours: cours(q, A.lui, B.lui) }, marchands: this.canTrade(pid, q), taux: this.tollRate(q, pid) };
    this._pb = { k, v }; return v;
  },
};
