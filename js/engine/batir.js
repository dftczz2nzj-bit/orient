// « À bâtir » : tout ce qu'un royaume peut réellement construire maintenant, et ce qui bloque le reste.
const CATS4 = ['res', 'urb', 'def', 'rel'];

export const batir = {
  /** Emplacements vraiment libres : les chantiers en cours ont déjà réservé le leur ; un port ou une enceinte n'en prend pas. */
  openSlots(s) { return Math.max(0, this.freeSlots(s) - s.queue.filter((q) => q.kind === 'build' && q.cat !== 'port' && q.cat !== 'wall' && s.lv[q.cat] === 0).length); },
  /** { neuf, port, mur, pont, mon, col, pal, up, stuck, total } : lieux et prix, les plus peuplés d'abord. */
  buildables(pid = this.player) {
    const R = { neuf: [], port: [], mur: [], pont: [], mon: [], col: [], pal: [], quai: [], up: 0, stuck: [], total: 0 }, one = (s, cat) => { const c = this.canBuild(s.index, cat, (cat === 'wall' ? s.wall : s.lv[cat]) + 1, pid); return { cat, ok: c.ok, cost: c.cost, why: c.reason }; };
    for (const s of this.sites) {
      if (s.owner !== pid || s.kind === 'mer' || this.cachee(s)) continue;
      if (s.ft && !s.rang) { for (const c of ['def', 'wall']) if ((c === 'def' ? s.lv.def < 5 : s.lv.def && s.wall < 3) && one(s, c).ok) R.up++; continue; }
      if (s.kind === 'pont') { if (!s.lv.def) { const o = one(s, 'def'); if (o.ok) R.pont.push({ s, o }); } else if (s.lv.def < 5 && one(s, 'def').ok) R.up++; if (s.lv.def && !s.wall) { const o = one(s, 'wall'); if (o.ok) R.mur.push({ s, o }); } else if (s.wall && s.wall < 3 && one(s, 'wall').ok) R.up++; continue; }
      const n = this.openSlots(s); if (n) { const L = CATS4.filter((c) => !s.lv[c]).map((c) => one(s, c)), O = L.filter((o) => o.ok); if (O.length) R.neuf.push({ s, n: Math.min(n, O.length), O }); else R.stuck.push({ s, n, L }); }
      if (s.coastal && !s.lv.port) { const o = one(s, 'port'); if (o.ok) R.port.push({ s, o }); }
      if (s.lv.def && !s.wall) { const o = one(s, 'wall'); if (o.ok) R.mur.push({ s, o }); }
      if (!this.hasQuai(s.index) && this.riverOf(s.index)) { const c = this.canBuild(s.index, 'quai', 1, pid); if (c.ok) R.quai.push({ s, o: { cat: 'quai', cost: c.cost } }); }
      for (const c of [...CATS4, 'port']) if (s.lv[c] > 0 && s.lv[c] < 5 && one(s, c).ok) R.up++; if (s.wall && s.wall < 3 && one(s, 'wall').ok) R.up++;
      if (s.kind === 'ville' && s.lv.urb >= 4 && !s.monument) { const c = this.canMonument(s.index, pid); if (c.ok) R.mon.push({ s, o: c }); }
      if (!s.colony && s.slots < 4 && this.harsh(s)) { const c = this.canColony(s.index, pid); if (c.ok) R.col.push({ s, o: c }); }
    }
    if (this.capitalOf(pid) != null) for (const k of this.palaceChoices(pid)) if (!this.polities[pid].palace?.[k]) { const c = this.canPalace(k, pid); if (c.ok) R.pal.push({ k, o: c }); }
    for (const k of ['neuf', 'port', 'mur', 'pont', 'mon', 'col', 'quai', 'stuck']) R[k].sort((a, b) => (k === 'mur' || k === 'pont' ? this.rankWeight(b.s) - this.rankWeight(a.s) : 0) || b.s.pop - a.s.pop || a.s.index - b.s.index);
    // vos places : la défense et l'enceinte des citadelles d'abord, puis des places fortes
    R.forts = [];
    for (const s of this.sites) {
      if (s.owner !== pid || s.siege || (!s.rang && !s.ft) || s.rang === 'nu') continue;
      const O = []; if (s.lv.def < 5) { const o = one(s, 'def'); if (o.ok) O.push(o); } if (s.lv.def && s.wall < 3) { const o = one(s, 'wall'); if (o.ok) O.push(o); }
      if (O.length) R.forts.push({ s, O });
    }
    R.forts.sort((a, b) => this.rankWeight(b.s) - this.rankWeight(a.s) || a.s.lv.def - b.s.lv.def || b.s.pop - a.s.pop);
    R.total = R.neuf.reduce((a, x) => a + x.n, 0) + R.port.length + R.mur.length + R.pont.length + R.col.length + R.quai.length + (R.mon.length ? 1 : 0) + (R.pal.length ? 1 : 0); return R;
  },
};
