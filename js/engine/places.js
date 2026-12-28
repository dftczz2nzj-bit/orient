// Trois rangs de villes : sans défense, place forte, citadelle. Les troupes quittent les premières pour les autres.
// Et après la paix, les armées étrangères rentrent chez elles.
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const RANGS = {
  nu: { name: 'Sans défense', men: 0, text: 'ce qu’on y recrute part aussitôt vers les places voisines' },
  fort: { name: 'Place forte', men: 10000, text: 'point de rassemblement, fortifiée avant les autres' },
  cit: { name: 'Citadelle', men: 20000, text: 'le cœur de la défense, fortifiée en premier' },
};
export const RANG_MAX = 100000;

export const places = {
  /** Poids d'un lieu pour les fortifications : la citadelle d'abord, la ville sans défense en dernier. */
  rankWeight(s) { return s.rang === 'cit' ? 3 : s.rang === 'fort' ? 2 : s.rang === 'nu' ? 0 : 1; },
  wanted(s) { return s.rang ? s.veut ?? RANGS[s.rang].men : null; },
  /** Les villes d'une liste qui peuvent recevoir un rang. */
  rankable(list, pid = this.player) { return [...list].map((i) => this.sites[i]).filter((s) => s && s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer'); },
  setRank(i, rang, pid = this.player) { return this.setRanks([i], rang, pid) > 0; },
  setRanks(list, rang, pid = this.player) {
    const L = this.rankable(list, pid); if (!L.length) return 0;
    for (const s of L) { s.rang = RANGS[rang] ? rang : null; s.veut = null; }
    this.concentrate(pid); this.emit(false); return L.length;
  },
  setWanted(i, men, pid = this.player) { return this.addWanted([i], men - (this.wanted(this.sites[i]) ?? 0), pid) > 0; },
  /** Plus ou moins d'hommes, dans chaque ville classée de la liste. */
  addWanted(list, d, pid = this.player) {
    const L = this.rankable(list, pid).filter((s) => s.rang); if (!L.length) return 0;
    for (const s of L) s.veut = Math.max(0, Math.min(RANG_MAX, Math.round((this.wanted(s) + d) / 1000) * 1000));
    this.concentrate(pid); this.emit(false); return L.length;
  },
  /** Hommes à terre dans une ville, et ceux qui sont en route vers elle. */
  menAt(s) { return this.garrisonUnits(s).reduce((a, u) => a + (u.cls === 'ship' ? 0 : u.men), 0); },
  menTo(s) { let n = 0; for (const f of this.forces.values()) if (f.garde === s.index && f.owner === s.owner) n += this.forceUnits(f).reduce((a, u) => a + (u.cls === 'ship' ? 0 : u.men), 0); return n; },
  /** Fait partir ce qui dépasse : tout ce qui est en trop dans les villes sans défense, et vers les places qui manquent de monde. */
  concentrate(pid = this.player, notes = null) {
    const mine = this.sites.filter((s) => s.owner === pid && s.rang && s.kind !== 'pont' && s.kind !== 'mer');
    const goals = mine.filter((s) => s.rang !== 'nu' && !s.siege);
    if (!goals.length) return 0;
    const have = new Map(goals.map((s) => [s.index, this.menAt(s) + this.menTo(s)])), moving = new Set();
    let sent = 0;
    for (const s of mine.sort((a, b) => this.rankWeight(a) - this.rankWeight(b))) {
      if (s.siege || !s.garrison.length) continue;
      const nu = s.rang === 'nu', keep = this.wanted(s), by = new Map(), paths = new Map();
      let here = this.menAt(s);
      for (const u of this.garrisonUnits(s).filter((x) => x.cls !== 'ship')) {
        if (here - u.men < keep) continue;
        const lack = (g) => this.wanted(g) - have.get(g.index);
        const C = goals.filter((g) => g !== s && this.freeRoom(g, moving) >= this.roomOf(u) && (nu || (lack(g) > 0 && this.rankWeight(g) >= this.rankWeight(s))));
        // d'abord les places qui manquent de monde, les plus proches ; sinon la plus proche
        C.sort((a, b) => (lack(b) > 0) - (lack(a) > 0) || d2(s, a) - d2(s, b));
        let dest = null, path = null;
        for (const g of C.slice(0, 5)) { if (!paths.has(g.index)) paths.set(g.index, this.wayHome(s.index, g.index, pid)); if (paths.get(g.index)) { dest = g; path = paths.get(g.index).path; break; } }
        if (!dest) continue;
        (by.get(dest) || by.set(dest, { units: [], path }).get(dest)).units.push(u.id);
        here -= u.men; have.set(dest.index, have.get(dest.index) + u.men);
      }
      for (const [dest, e] of by) {
        const f = this.createForce(pid, e.units, s.index);
        f.name = this.forceName(f, 'renfort', dest.name); f.garde = dest.index; f.gardeMode = 'proche'; f.route = [...e.path]; f.mode = 'move';
        sent += e.units.length;
      }
    }
    if (sent) { this.recompute(); if (notes && pid === this.player) notes.push({ type: 'move', text: `${sent} régiment${sent > 1 ? 's partent' : ' part'} vers vos places fortes` }); }
    return sent;
  },
  /** Les armées d'un royaume avec qui l'on n'est plus en guerre quittent nos terres sur-le-champ. */
  sendHome(notes = null) {
    let n = 0;
    for (const f of [...this.forces.values()]) {
      const pid = f.owner; if (pid === this.player || f.at == null || f.route.length || this.isFleet(f)) continue;
      const here = this.sites[f.at]; if (here.owner !== this.player || this.atWar(pid, this.player) || this.friendly(pid, this.player)) continue;
      const home = this.sites.filter((x) => x.owner === pid && x.kind !== 'pont' && x.kind !== 'mer' && !x.siege).sort((a, b) => d2(here, a) - d2(here, b))[0];
      if (f.mode === 'siege') { f.mode = 'hold'; if (![...this.forces.values()].some((o) => o !== f && o.at === f.at && o.mode === 'siege')) here.siege = null; }
      if (home) { f.at = home.index; f.edge = null; f.route = []; f.mode = 'hold'; f.arrived = false; f.task = null; }
      else for (const id of [...f.units]) this.removeUnit(id);
      n++;
    }
    if (n) { this.dirty = true; notes?.push({ type: 'diplo', p: [this.player], text: `${n} armée${n > 1 ? 's étrangères quittent' : ' étrangère quitte'} vos terres` }); }
    return n;
  },
};
