// Outils des événements historiques : un royaume naît, des lieux changent de mains. Les événements eux-mêmes : tournants.js et histoire.js.
export const events = {
  transferSites(id, siteIdx, text) {
    for (const i of siteIdx) {
      const s = this.sites[i];
      this.giveSite(s, id, { mood: 50 });
    }
    this.dirty = true;
    this.pendingNotes && this.pendingNotes.push({ type: 'diplo', text });
    for (const q of Object.keys(this.polities)) this.checkAlive(q, this.pendingNotes || []);
  },
  spawnPolity(id, siteIdx, text) {
    const first = !this.polities[id];
    this.polities[id] = this.polities[id] || { id, gold: 0, alive: true, tax: 1, rep: 70, weary: 0, unpaid: 0, ai: id !== this.player, income: 0, foodNet: 0, upkeep: 0, gov: {}, prio: {} };
    const p = this.polities[id]; p.alive = true;
    for (const i of siteIdx) {
      const s = this.sites[i];
      this.giveSite(s, id, { mood: 55 });
    }
    p.gold = Math.round(300 + 9 * this.points(id, true));
    this.addHistoric(id); if (this.courtOf(id).length < 3) this.firstCourt(id);
    this.initArmiesFor(id);
    this.dirty = true;
    this.pendingNotes && this.pendingNotes.push({ type: 'diplo', text });
    return first;
  },
};
