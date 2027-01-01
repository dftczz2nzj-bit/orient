// Coalitions : ceux qui entrent en guerre ensemble mènent une seule guerre, avec un score et un traité. Un allié peut en sortir seul.
const gidOf = (p) => p.gid ?? `t${p.since ?? 0}`;   // anciennes parties : les guerres nées le même mois vont ensemble

export const coalition = {
  // ---------- entrer dans la guerre d'un ami ----------
  /** Peut-on rejoindre « ami » contre « ennemi » ? { ok, reason, foes : ceux qu'on aura contre soi, amis : ceux avec qui l'on se bat }. */
  rejoindrePlan(ami, ennemi, me = this.player) {
    const w = this.pair(ami, ennemi), no = (reason) => ({ ok: false, reason, foes: [], amis: [] }); if (!w.war || !this.polities[ami]?.alive || !this.polities[ennemi]?.alive || ami === me || ennemi === me) return no('Cette guerre est finie');
    const a = this.pair(me, ami), lie = a.alliance || a.lord; if (a.war) return no('Vous êtes en guerre contre lui'); if (!lie && a.rel < 20) return no(`Il faut une alliance, ou des relations d’au moins 20 (ici ${Math.round(a.rel)})`); const c = this.canDeclare(me, ennemi); if (c) return no(c === 'Allié' ? 'Vous êtes aussi l’allié de son ennemi' : c);
    const gid = gidOf(w), dans = (x, y) => this.atWar(x, y) && gidOf(this.pair(x, y)) === gid, V = Object.keys(this.polities).filter((x) => x !== me && this.polities[x].alive), foes = V.filter((x) => x !== ami && dans(ami, x)), amis = V.filter((x) => !foes.includes(x) && foes.some((e) => dans(x, e)));
    const contre = foes.filter((e) => e === ennemi || !this.canDeclare(me, e)), nous = [me, ...amis].reduce((s, x) => s + this.power(x), 0), eux = contre.reduce((s, x) => s + this.power(x), 0); return { ok: true, gid, foes: contre, amis, force: nous / Math.max(1, eux), treve: this.pair(me, ennemi).truce > 0 };
  },
  rejoindre(ami, ennemi, me = this.player, notes = this.pendingNotes || []) {
    const P = this.rejoindrePlan(ami, ennemi, me); if (!P.ok) return P; const p = this.polities[me], w = this.pair(ami, ennemi); w.gid = P.gid; if (P.treve) p.rep = Math.max(0, p.rep - 15);
    for (const e of P.foes) this.startWar(me, e, -30, P.gid); const a = this.pair(me, ami); a.rel = Math.min(100, a.rel + 20); if (a.alliance) this.callToArms(me, ami, ennemi); for (const x of P.amis) if (x !== ami) { const r = this.pair(me, x); r.rel = Math.min(100, r.rel + 8); }
    notes.push({ type: 'diplo', p: [me, ennemi], text: `Vous rejoignez ${this.polityName(ami)} contre ${this.polityName(ennemi)}` }); this._pw = null; this.recompute(); this.emit(true); return P;
  },
  /** Les guerres en cours où le joueur pourrait entrer : [ami, ennemi, plan], alliés et protégés d'abord. */
  guerresAmies(me = this.player) {
    const L = []; for (const p of this.pairs.values()) { if (!p.war || p.a === me || p.b === me) continue; for (const [x, y] of [[p.a, p.b], [p.b, p.a]]) { const r = this.pair(me, x), lie = r.alliance || r.lord; if ((!lie && r.rel < 20) || this.atWar(me, y) || !this.polities[x]?.alive || !this.polities[y]?.alive) continue; L.push([x, y, this.rejoindrePlan(x, y, me), lie ? 1000 : r.rel]); } } return L.sort((u, v) => v[3] - u[3]);
  },
  /** La guerre du joueur à laquelle appartient q : { gid, lead, foes, friends, mine, theirs, gap }, ou null. */
  /** a et b combattent-ils e ensemble : même guerre, ou alliés ? */
  memeCamp(a, b, e) { return this.atWar(a, e) && this.atWar(b, e) && !this.atWar(a, b) && (this.friendly(a, b) || gidOf(this.pair(a, e)) === gidOf(this.pair(b, e))); },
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
    const fin = G && G.lead === other, B = G ? this.butin(fin ? G : { foes: [other], friends: [] }) : null, solde = () => { if (B) for (const d of B.dus) d.tient = d.occ.reduce((a, i) => a + (this.sites[i].owner === d.q ? this.valeurButin(this.sites[i]) : 0), 0); if (B) B.L = B.L.filter((x) => this.sites[x.i].owner === me); if (B?.L.length) B.recl = this.partageJuste(B, me); if (B && B.L.some((x) => this.sites[x.i].owner === me)) this.partageDu = B; return true; };
    if (!this.makePeace(a, b, tribute, notes, cede)) return false;
    if (!fin) return solde();
    // le chef d'abord : ses alliés ne « l'abandonnent » pas en signant avec lui
    for (const e of G.foes) if (e !== other) this.makePeace(me, e, 0, notes);
    for (const x of G.friends) for (const e of G.foes) if (this.atWar(x, e) && gidOf(this.pair(x, e)) === G.gid) this.makePeace(x, e, 0, notes);
    return solde();
  },
};
