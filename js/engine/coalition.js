// Coalitions : ceux qui entrent en guerre ensemble mènent une seule guerre, avec un score et un traité. Un allié peut en sortir seul.
const gidOf = (p) => p.gid ?? `t${p.since ?? 0}`;   // anciennes parties : les guerres nées le même mois vont ensemble

export const coalition = {
  /** La guerre du joueur à laquelle appartient q : { gid, lead, foes, friends, mine, theirs, gap }, ou null. */
  warGroup(q, me = this.player) {
    if (!this.atWar(me, q)) return null;
    const gid = gidOf(this.pair(me, q)), foes = this.warsOf(me).filter((x) => gidOf(this.pair(me, x)) === gid);
    const friends = Object.keys(this.polities).filter((x) => x !== me && !foes.includes(x) && this.polities[x].alive && foes.some((e) => this.atWar(x, e) && gidOf(this.pair(x, e)) === gid));
    const lead = foes.find((x) => this.pair(me, x).lead) || [...foes].sort((a, b) => this.power(b) - this.power(a))[0];
    let mine = 0, theirs = 0;
    for (const x of [me, ...friends]) for (const e of foes) { const p = this.pair(x, e); if (x !== me && !(p.war && gidOf(p) === gid)) continue; mine += (p.sc?.[x] || 0) + this.captPts(x, e); theirs += (p.sc?.[e] || 0) + this.captPts(e, x); }
    return { gid, lead, foes: [lead, ...foes.filter((x) => x !== lead)], friends, mine, theirs, gap: mine - theirs };
  },
  /** Les guerres du joueur, une par conflit. */
  warGroups(me = this.player) { const seen = new Set(), out = []; for (const q of this.warsOf(me)) { if (seen.has(q)) continue; const G = this.warGroup(q, me); G.foes.forEach((x) => seen.add(x)); out.push(G); } return out; },
  /** Paix entre a (vainqueur) et b. Si l'adversaire du joueur est le chef de la coalition, toute la guerre s'arrête ; sinon lui seul en sort. */
  groupPeace(a, b, tribute = 0, notes = this.pendingNotes || [], cede = 0) {
    const me = this.player, other = a === me ? b : a, G = (a === me || b === me) && this.warGroup(other);
    if (!this.makePeace(a, b, tribute, notes, cede)) return false;
    if (!G || G.lead !== other) return true;
    // le chef d'abord : ses alliés ne « l'abandonnent » pas en signant avec lui
    for (const e of G.foes) if (e !== other) this.makePeace(me, e, 0, notes);
    for (const x of G.friends) for (const e of G.foes) if (this.atWar(x, e) && gidOf(this.pair(x, e)) === G.gid) this.makePeace(x, e, 0, notes);
    return true;
  },
};
