// Journal des guerres : batailles, pertes, lieux pris. Tenu pour toutes les guerres, avec le détail pour celles du joueur.
const LOG = 40, PAST = 20;
/** Sur 100 hommes perdus au combat, 40 sont blessés et rentrent au pays (applyLosses) ; les 60 autres sont morts. */
export const DEADSHARE = 0.6;
const plus = (o, k, n) => { o[k] = (o[k] || 0) + n; };

export const guerres = {
  /** Journal de la guerre en cours entre a et b, ou null s'ils sont en paix. dead : morts ; hurt : blessés ; win : batailles gagnées ; cap : lieux pris. */
  warLog(a, b) { const pr = this.pair(a, b); if (!pr.war) return null; return (pr.wl ||= { t0: pr.since ?? this.t, n: 0, win: {}, dead: {}, hurt: {}, cap: {}, log: [] }); },
  warNote(W, a, b, o) { if (a !== this.player && b !== this.player) return; W.log.unshift({ t: this.t, ...o }); if (W.log.length > LOG) W.log.length = LOG; },
  /** Une bataille, une sortie ou un assaut. site : lieu ; near : lieu le plus proche en mer. */
  warBattle(rep, { site = null, near = null, sea = false } = {}) {
    const a = rep.att, d = rep.def, W = a && d && this.warLog(a, d); if (!W) return; const win = rep.winner === 'att' ? a : d; W.n++; plus(W.win, win, 1);
    for (const [k, n] of [[a, rep.casA], [d, rep.casD]]) { const m = Math.max(0, Math.round(n * DEADSHARE) - (rep.cap && k !== rep.cap.by ? rep.cap.n : 0)); plus(W.dead, k, m); plus(W.hurt, k, n - m); }
    this.warNote(W, a, d, { k: rep.assault ? 'a' : 'b', s: (site || near)?.index ?? null, sea: sea ? 1 : 0, by: a, win, c: { [a]: rep.casA, [d]: rep.casD } });
  },
  /** Un lieu change de mains par les armes. */
  warTake(by, from, s) { const W = this.warLog(by, from); if (!W) return; plus(W.cap, by, 1); this.warNote(W, by, from, { k: 'c', s: s.index, by, win: by }); },
  /** Garnison qui meurt de faim, sous les canons ou au sac de la place : morts sans bataille. */
  warSiege(by, from, before, units) { const n = before - units.reduce((x, u) => x + u.men, 0); if (n > 0) { const W = this.warLog(by, from); if (W) plus(W.dead, from, n); } },
  /** Hommes perdus par un royaume en guerre sans combattre : route, faim, fièvres. Remis à zéro à la première guerre suivante. */
  warWear(pid, n) { const p = this.polities[pid]; if (p && n > 0 && this.warsOf(pid).length) p.wear = (p.wear || 0) + Math.round(n); },
  /** Fin d'une guerre : les siennes restent dans l'histoire du règne. */
  warOver(a, b, end) {
    const pr = this.pair(a, b), W = pr.war && this.warLog(a, b); if (!W) return; pr.wl = null; const me = this.player; if (a !== me && b !== me) return;
    const { log, ...o } = W; (this.warsPast ||= []).unshift({ ...o, q: a === me ? b : a, t1: this.t, end, gap: this.warGap(me, a === me ? b : a) }); if (this.warsPast.length > PAST) this.warsPast.length = PAST;
  },
  /** Partie commencée avant ce journal : on reprend ce que disent les derniers rapports de bataille. */
  warsFromOld() {
    for (const pr of this.pairs.values()) if (pr.war && !pr.wl && (pr.since ?? this.t) < this.t) this.warLog(pr.a, pr.b).late = this.t;
    const t = this.t; for (const r of [...(this.reports || [])].reverse()) { if (!r.att || !r.def || !this.pair(r.att, r.def).war || r.turn < (this.pair(r.att, r.def).since ?? 0)) continue; this.t = r.turn; this.warBattle(r, { site: r.site != null ? this.sites[r.site] : null }); } this.t = t;
  },
  /** Tout ce que l'écran des guerres affiche pour une guerre du joueur contre q. */
  warSum(q, me = this.player) {
    const G = this.warGroup(q, me), W = { t0: Infinity, late: null, n: 0, win: {}, dead: {}, hurt: {}, cap: {}, log: [] };
    for (const x of [me, ...G.friends]) for (const e of G.foes) {
      if (!this.atWar(x, e) || (x !== me && !G.friends.includes(x))) continue; const L = this.warLog(x, e); W.t0 = Math.min(W.t0, L.t0); if (L.late != null) W.late = Math.max(W.late ?? 0, L.late); W.n += L.n;
      // les alliés comptent dans « nous », sous le nom du joueur
      for (const k of ['win', 'dead', 'hurt', 'cap']) { plus(W[k], me, L[k][x] || 0); plus(W[k], G.lead, L[k][e] || 0); }
      if (x === me) W.log.push(...L.log.map((o) => ({ ...o, q: e })));
    }
    W.log.sort((a, b) => b.t - a.t);
    const lead = G.lead, many = G.foes.length > 1, side = (x, y) => this.alive().map((p) => p.id).filter((k) => k !== x && k !== y && this.atWar(k, y) && !this.atWar(k, x) && (this.pair(k, x).alliance || this.pair(k, x).lord || this.pair(k, x).vassal));
    const men = (L) => [...this.units.values()].reduce((a, u) => a + (L.includes(u.owner) ? u.men : 0), 0), pe = this.evaluate('peace', me, lead);
    return { W, G, gap: G.gap, months: this.t - W.t0, mine: many ? G.friends : side(me, lead), his: many ? [] : side(lead, me), men: [men([me]), men(G.foes)], weary: [this.polities[me].weary || 0, this.polities[lead].weary || 0], peace: pe.ok, why: pe.reason || '' };
  },

  // ---------- réunir deux forces ----------
  /** Forces du même royaume, au même endroit et du même genre (armées entre elles, flottes entre elles). */
  mergeable(f) { return !f || f.at == null ? [] : [...this.forces.values()].filter((o) => o.id !== f.id && o.owner === f.owner && o.at === f.at && this.isFleet(o) === this.isFleet(f)); },
  /** Groupes du joueur que l'on peut réunir : [[forces au même endroit]…]. */
  mergeGroups(pid = this.player) { const G = new Map(); for (const f of this.forces.values()) if (f.owner === pid && f.at != null) { const k = `${f.at}|${this.isFleet(f)}`; (G.get(k) || G.set(k, []).get(k)).push(f); } return [...G.values()].filter((L) => L.length > 1); },
  /** Réunit plusieurs forces : la plus nombreuse garde son nom, le meilleur chef commande, les autres rentrent à la cour. Renvoie la force réunie. */
  unite(ids) {
    const L = ids.map((id) => this.forces.get(id)).filter(Boolean).sort((a, b) => this.forceMen(b) - this.forceMen(a)), f = L[0]; if (L.length < 2 || L.slice(1).some((o) => o.at == null || o.at !== f.at || o.owner !== f.owner || this.isFleet(o) !== this.isFleet(f))) return null;
    const d = this.isFleet(f) ? 'sea' : 'war', best = L.map((o) => this.generalOf(o)).filter(Boolean).sort((a, b) => this.talent(b, d) - this.talent(a, d))[0], M = L.map((o) => this.forceMen(o)), T = M.reduce((a, b) => a + b, 0) || 1, mean = (k) => L.reduce((a, o, i) => a + o[k] * M[i], 0) / T, mo = Math.round(mean('morale')), pr = mean('provisions'), siege = L.some((o) => o.mode === 'siege');
    for (const o of L.slice(1)) this.mergeForces(f.id, o.id);
    if (best && f.general !== best.id) { const old = this.generalOf(f); if (old) old.force = null; f.general = best.id; best.force = f.id; }
    f.morale = mo; f.provisions = pr; if (siege && !f.route.length) f.mode = 'siege'; this.emit(false); return f;
  },
};
