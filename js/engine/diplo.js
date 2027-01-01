import { KIN_TIME } from './solidarite.js';
import { PACTS } from './statecraft.js';
import { PACT_REP } from './pact.js';
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';

const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

const OFFRES = { coop: 'un accord de coopération technologique', passage: 'un droit de passage réciproque', alliance: 'une alliance' };
export const diplo = {
  pair(a, b) {
    const k = key(a, b);
    let p = this.pairs.get(k);
    if (!p) {
      let rel = (POLITIES[a].culture === POLITIES[b].culture ? 10 : 0) + Math.round(this.rand() * 10) - 5;
      if (this.adjacentPolities(a, b)) rel -= 8;
      p = { a: a < b ? a : b, b: a < b ? b : a, rel: clamp(rel, -100, 100), war: false, truce: 0, coop: false, passage: false, alliance: false, lord: null, vassal: null, marriage: false };
      this.pairs.set(k, p);
    }
    return p;
  },
  adjacentPolities(a, b) {
    return this.borders().get(a)?.has(b) || false;
  },
  /** Royaumes qui se touchent par une route, pour tous à la fois ; recalculé seulement quand un lieu change de maître (this._ov). */
  borders() {
    if (this._bd && this._bd.v === this._ov) return this._bd.m;
    const m = new Map(), add = (x, y) => { let q = m.get(x); if (!q) m.set(x, q = new Set()); q.add(y); };
    for (const r of this.roads) { if (r.kind !== 'land') continue; const x = this.sites[r.a].owner, y = this.sites[r.b].owner; if (x && y && x !== y) { add(x, y); add(y, x); } }
    this._bd = { v: this._ov, m };
    return m;
  },
  relation(a, b) { return a === b ? 100 : this.pair(a, b).rel; },
  atWar(a, b) { return !!a && !!b && a !== b && this.pair(a, b).war; },
  lordOf(p) {
    if (!this._lc) { this._lc = new Map(); for (const pr of this.pairs.values()) if (pr.vassal) this._lc.set(pr.vassal, pr.lord); }
    return this._lc.get(p) || null;
  },
  vassalsOf(p) { const out = []; for (const pr of this.pairs.values()) if (pr.lord === p) out.push(pr.vassal); return out; },
  friendly(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    const p = this.pair(a, b);
    return p.alliance || p.lord === a || p.lord === b;
  },
  partner(a, b) { if (!a || !b || a === b) return a === b; const p = this.pair(a, b); return p.coop || p.alliance || !!p.lord; },
  canEnter(polity, owner) {
    if (!owner || owner === polity) return true;
    const p = this.pair(polity, owner);
    return p.war || p.alliance || p.passage || !!p.lord;
  },
  power(pid) {
    if (!this._pw || this._pw.t !== this.t) this._pw = { t: this.t, m: new Map() };
    let v = this._pw.m.get(pid);
    if (v === undefined) { v = this.power0(pid); this._pw.m.set(pid, v); }
    return v;
  },
  power0(pid) {
    let p = this.points(pid, true) * 4;
    for (const f of this.forces.values()) if (f.owner === pid) p += this.forcePower(f);
    for (const s of this.sites) if (s.owner === pid) for (const u of this.garrisonUnits(s)) p += this.unitPower(u) * 0.8;
    return p;
  },
  alliesOf(pid) { const out = []; for (const pr of this.pairs.values()) if (pr.alliance && (pr.a === pid || pr.b === pid) && this.polities[pr.a === pid ? pr.b : pr.a].alive) out.push(pr.a === pid ? pr.b : pr.a); return out; },
  /** Le plus fort voisin dangereux : puissance ≥ 1,6 fois la sienne. */
  threatOf(pid) {
    const mine = this.power(pid); let best = null, bp = 0;
    for (const q of this.neighborsOf(pid)) { if (this.friendly(pid, q)) continue; const pq = this.power(q); if (pq > mine * 1.6 && pq > bp) { bp = pq; best = q; } }
    return best;
  },
  /** Deux royaumes sont menacés par le même géant (ou l'un d'eux est le géant de l'autre : non). */
  commonThreat(a, b) {
    const total = this.totalPoints();
    for (const g of Object.keys(this.polities)) {
      if (g === a || g === b || !this.polities[g].alive) continue;
      const pg = this.power(g);
      const fear = (x) => pg > this.power(x) * 1.6 && (this.neighborsOf(x).includes(g) || this.atWar(x, g));
      if (fear(a) && fear(b)) return true;
      if (this.points(g) / Math.max(1, total) > 0.25 && pg > this.power(a) * 1.3 && pg > this.power(b) * 1.3) return true;
    }
    return false;
  },
  neighborsOf(pid) {
    return [...(this.borders().get(pid) || [])].filter((o) => this.polities[o] && this.polities[o].alive);
  },
  alive() { return Object.values(this.polities).filter((p) => p.alive); },

  // ---------- guerre et paix ----------
  warMotive(a, b) {
    const p = this.pair(a, b);
    if ((p.refus?.[a] ?? -99) > this.t - 18) return 'Tribut refusé';
    if ((p.duplicity ?? -99) > this.t - 24) return 'Double jeu découvert';
    if (p.pirate && p.pirate.by === b && p.pirate.t > this.t - 12) return 'Piraterie';
    if (p.spy && p.spy.by === b && p.spy.t > this.t - 12) return 'Ambassadeur démasqué';
    if (p.incident && p.incident.by === a && p.incident.t > this.t - 12) return 'Incident diplomatique';
    if (p.kin?.by === a && this.t - p.kin.t <= KIN_TIME) return 'Défense d’un peuple frère';
    if (p.plead?.by === a && p.plead.t > this.t - 12) return 'Appel de marchands persécutés';
    if (p.toll > this.t - 6 && this.polities[b].cartaz) return 'Péages maritimes';
    if (p.rel < -30) return 'Hostilité ancienne';
    if (this.adjacentPolities(a, b)) return 'Frontière contestée';
    if (this.vassalsOf(b).length) return 'Protection d’un vassal';
    return null;
  },
  canDeclare(a, b) {
    if (a === b || !this.polities[a] || !this.polities[b] || !this.polities[b].alive) return 'Impossible';
    const p = this.pair(a, b);
    if (p.war) return 'Déjà en guerre';
    if (p.lord === a || p.lord === b) return 'Lié par un protectorat';
    if (p.alliance) return 'Allié';
    return this.pactBlocksWar(a, b);
  },
  /** Met deux royaumes en guerre et annule tout ce qui est incompatible (trêve, traités, commerce). Renvoie false s'ils sont liés par un protectorat ou si l'un a disparu. */
  startWar(a, b, rel, gid = null) {
    const p = this.pair(a, b);
    if (a === b || p.war || p.lord || !this.polities[a]?.alive || !this.polities[b]?.alive) return false;
    p.war = true; p.since = this.t; p.gid = gid || this.newId('w'); p.lead = !gid; p.att = a; p.sc = {}; p.wl = null; for (const k of [a, b]) if (!this.warsOf(k).some((q) => q !== a && q !== b)) this.polities[k].wear = 0; p.truce = 0; p.coop = false; p.passage = false; p.alliance = false; p.emb = null; this._pv = (this._pv || 0) + 1; this.clearPacts(p); p.rel = Math.min(p.rel, rel);
    return true;
  },
  declareWar(a, b, notes = this.pendingNotes || []) {
    if (this.canDeclare(a, b)) return false;
    const p = this.pair(a, b);
    const motive = this.warMotive(a, b);
    if (!motive) this.polities[a].rep = clamp(this.polities[a].rep - 10, 0, 100);
    if (p.truce > 0) this.polities[a].rep = clamp(this.polities[a].rep - 15, 0, 100);
    // plusieurs qui attaquent le joueur au même moment : une seule guerre, menée par le premier
    const same = b === this.player ? this.warsOf(b).map((q) => this.pair(b, q)).find((x) => x.lead && x.att !== b && this.t - x.since <= 1) : null;
    this.startWar(a, b, -40, same?.gid);
    const gid = p.gid;
    notes.push({ type: 'diplo', p: [a, b], text: `${this.polityName(a)} déclare la guerre à ${this.polityName(b)}${motive ? ' (' + motive + ')' : ''}` });
    // les alliés du pays attaqué le rejoignent
    for (const q of Object.keys(this.polities)) {
      if (q === a || q === b || !this.polities[q].alive) continue;
      const pb = this.pair(q, b);
      if (pb.alliance && !this.pair(q, a).alliance) { if (this.startWar(q, a, -30, gid)) { this.callToArms(q, b, a); notes.push({ type: 'diplo', p: [q, a, b], text: `${this.polityName(q)} se joint à ${this.polityName(b)}` }); } }
    }
    // les alliés de l'agresseur le suivent le plus souvent
    for (const q of Object.keys(this.polities)) {
      if (q === a || q === b || !this.polities[q].alive || q === this.player) continue;
      if (this.pair(q, a).alliance && !this.pair(q, b).alliance && !this.pair(q, b).war && this.rand() < 0.6) { if (this.startWar(q, b, -30, gid)) this.callToArms(q, a, b), notes.push({ type: 'diplo', p: [q, a, b], text: `${this.polityName(q)} se joint à ${this.polityName(a)}` }); }
    }
    for (const v of this.vassalsOf(a)) this.startWar(v, b, -30, gid);
    this.kinThanks(a, b, notes); this.kinRally(a, b, notes, gid);
    // le protecteur vient au secours de son protégé ; celui qui reçoit un tribut secret, parfois
    for (const [L, k] of [[this.lordOf(b), 0.8], [this.secretOf(b), 0.35]]) {
      if (!L || L === a) continue;
      if (L === this.player) notes.push({ type: 'diplo', p: [L], text: `Votre protégé ${this.polityName(b)} est attaqué par ${this.polityName(a)}` });
      else if (this.rand() < k && this.startWar(L, a, -30, gid)) notes.push({ type: 'diplo', p: [L, a, b], text: `${this.polityName(L)} défend son protégé ${this.polityName(b)}` });
    }
    this.emit(false);
    return true;
  },
  makePeace(a, b, tribute = 0, notes = this.pendingNotes || [], cede = 0) {
    const p = this.pair(a, b);
    if (!p.war) return false;
    // paix séparée : abandonner son allié en pleine guerre coûte cher
    if (p.calls) { const C = p.calls; p.calls = null; for (const q of Object.keys(C)) { const en = q === a ? b : a, al = C[q].ally; if (!this.polities[al]?.alive || !this.atWar(al, en) || !this.pair(q, al).alliance) continue; if (this.pactLast(q, en, p, C[q]) > 0) { const r = this.pair(q, al); r.rel = clamp(r.rel - 10, -100, 100); this.polities[q].rep = clamp(this.polities[q].rep - 3, 0, 100); } else { this.leaveAlliance(q, al); notes.push({ type: 'diplo', p: [q, al], text: `${this.polityName(q)} abandonne ${this.polityName(al)} : leur alliance est rompue` }); } } }
    if (cede > 0) this.cedeSites(a, b, cede, notes);
    this.rendreCaptifs(a, b, notes); this.warOver(a, b, 'paix'); p.war = false; this.occMois(notes); if (a === this.player || b === this.player) this.sendHome(notes); p.truce = 24; p.rel = Math.max(p.rel, -15);
    if (tribute > 0) { const g = Math.min(tribute, this.polities[b].gold); this.polities[b].gold -= g; this.polities[a].gold += g; }
    this.polities[a].weary = 0; this.polities[b].weary = 0;
    for (const f of this.forces.values()) if ((f.owner === a || f.owner === b) && f.mode === 'siege') { f.mode = 'hold'; const s = this.sites[f.at]; if (s) s.siege = null; }
    notes.push({ type: 'diplo', p: [a, b], text: `Paix entre ${this.polityName(a)} et ${this.polityName(b)}` });
    this.emit(true);
    return true;
  },

  /** Combien de points d'avance il faut pour qu'un royaume cède : le double la première année, tant que ses armées n'ont pas dit leur mot. */
  seuilPaix(q, me = this.player, seul = false) { return (seul ? 5 : 10) * (this.t - (this.pair(me, q).since ?? -99) < 12 ? 2 : 1); },
  /** Ce que l'on peut exiger de q : chaque lieu a un prix en points de score de guerre. */
  demandPlan(q, ids = [], me = this.player, solo = false) {
    const G = this.warGroup(q, me), seul = !!G && solo && G.foes.length > 1 && G.lead !== q, chef = !G || seul ? q : G.lead, cibles = !G || seul ? [q] : G.foes;
    const gap = Math.max(0, !G || seul ? this.warGap(me, q) : G.gap), P = this.polities[chef], sel = new Set(ids);
    const camp = G ? [me, ...(seul ? [] : G.friends)] : [me], notre = (s) => { const o = s.occ && this.occupe(s); return o && camp.includes(o.de) ? o.de : null; };   // ce qu'ils nous occupent se reprend pour un point
    const touche = (s) => notre(s) || s.coastal || s.lv.port > 0 || this.adj[s.index].some((e) => this.sites[e.to].owner === me || sel.has(e.to));
    const sites = this.sites.filter((s) => cibles.includes(s.owner) && !this.cachee(s) && s.kind !== 'pont' && s.kind !== 'mer' && this.isKnown(s.index)).map((s) => ({ i: s.index, cost: notre(s) ? 1 : 3 + 3 * this.weight(s), notre: notre(s), capital: this.polities[s.owner].capital === s.index, why: touche(s) ? '' : 'Trop loin de chez vous : exigez d’abord un lieu voisin' }));
    const total = sites.reduce((a, e) => a + (sel.has(e.i) ? e.cost : 0), 0);
    const seuil = this.seuilPaix(chef, me, seul), ready = gap >= seuil || (gap > 0 && (P.weary || 0) >= (seul ? 6 : 10));
    return { gap, ready, seuil, seul, chef, cibles, sites, total, left: gap - total, gold: Math.round(Math.min(P.gold, Math.max(0, gap - total) * 12)) };
  },
  /** Impose la paix : les lieux choisis, et l'or pour le reste du score si on le demande. */
  demand(q, ids, gold = false, me = this.player, solo = false) {
    if (!this.atWar(me, q)) return { ok: false, reason: 'Pas en guerre' };
    const P = this.demandPlan(q, ids, me, solo); if (!P.ready) return { ok: false, reason: `Il refuse encore : menez de ${P.seuil} points au score de guerre, ou attendez qu’il s’épuise` };
    if (P.total > P.gap) return { ok: false, reason: 'Vous demandez plus que votre avantage ne permet' };
    // chaque lieu doit tenir au vôtre, directement ou par un autre lieu cédé
    const reste = new Set(ids), pris = new Set();
    for (let tour = 0; tour < ids.length; tour++) for (const i of reste) { const s = this.sites[i]; if (!P.cibles.includes(s.owner)) return { ok: false, reason: 'Lieu impossible à exiger' }; if (P.sites.find((x) => x.i === i)?.notre || s.coastal || s.lv.port > 0 || this.adj[i].some((e) => this.sites[e.to].owner === me || pris.has(e.to))) { pris.add(i); reste.delete(i); } }
    if (reste.size) return { ok: false, reason: 'Certains lieux ne touchent pas vos terres' };
    const tribute = gold ? P.gold : 0; q = P.chef; if (!ids.length && !tribute) return { ok: false, reason: 'Choisissez un lieu ou demandez de l’or' };
    const notes = this.pendingNotes || [];
    const pertes = new Map(); for (const i of ids) pertes.set(this.sites[i].owner, (pertes.get(this.sites[i].owner) || 0) + 1);
    const G = this.warGroup(q, me), B = this.butin(P.seul ? { foes: [q], friends: [] } : G), droit = new Map(ids.map((i) => [i, P.sites.find((x) => x.i === i)?.notre])), anc = new Map(ids.map((i) => [i, this.sites[i].owner]));
    if (P.seul) this.makePeace(me, q, tribute, notes); else this.groupPeace(me, P.chef, tribute, notes);
    for (const i of ids) { const de = droit.get(i); this.giveSite(this.sites[i], de || me, de ? { calm: 3, mood: 55, how: 'min' } : { calm: 18 }); if (!de) B.L.push({ i, de: anc.get(i) }); else if (de !== me) { const d = B.dus.find((x) => x.q === de); if (d) d.tient += this.valeurButin(this.sites[i]) / 2; } }
    this.partageDu = B.L.length ? B : null;
    for (const [o, n] of pertes) { notes.push({ type: 'capture', p: [me, o], text: `${this.polityName(o)} cède ${n} lieu${n > 1 ? 'x' : ''} à ${this.polityName(me)}` }); this.dirty = true; this.capitalOf(o); this.checkAlive(o, notes); }
    this.recompute(); this.emit(true);
    return { ok: true, n: ids.length, gold: tribute };
  },

  /** Évalue une proposition : { ok, reason }. */
  evaluate(type, from, to, opts = {}) {
    if (PACTS.has(type)) return this.evalPact(type, from, to, opts);
    const p = this.pair(from, to); const rel = p.rel;
    const no = (reason) => ({ ok: false, reason });
    if (!this.polities[to] || !this.polities[to].alive) return no('Ce royaume n’existe plus');
    if (p.war && type !== 'peace') return no('En guerre');
    if (type !== 'peace' && !this.hasEmb(from, to)) return no('Il faut d’abord une ambassade chez eux');
    if (this.lordOf(to) && type !== 'peace') { /* un vassal peut commercer */ }
    const rep = this.polities[from].rep;
    const bonus = (rep - 60) / 10 + 3 * this.ambLv(from, to, 'legiste');
    switch (type) {
      case 'coop': return p.coop ? no('Déjà conclu') : rel + bonus >= 15 ? { ok: true } : no('Relations insuffisantes (15 requis)');
      case 'passage': return p.passage ? no('Déjà accordé') : rel + bonus >= 10 ? { ok: true } : no('Relations insuffisantes (10 requis)');
      case 'alliance': {
        if (p.alliance) return no('Déjà alliés');
        const need = this.commonThreat(from, to) ? 0 : 40;
        if (this.alliesOf(from).length >= 3 || this.alliesOf(to).length >= 3) return no('Trop d’alliances');
        return rel + bonus >= need ? { ok: true } : no(`Relations insuffisantes (${need} requis)`);
      }
      case 'marriage': return p.marriage ? no('Déjà conclu') : rel + bonus >= 20 && this.polities[from].gold >= 100 ? { ok: true } : no('Relations insuffisantes (20) ou 100 or manquants');
      case 'protectorate': {
        if (p.lord) return no('Déjà lié');
        const pw = this.power(from) / Math.max(1, this.power(to));
        return pw >= 2.2 && rel + bonus > -20 || this.polities[to].weary > 10 ? { ok: true } : no('Ils refusent de se soumettre');
      }
      case 'peace': {
        if (!p.war) return no('Pas en guerre');
        const G = from === this.player ? this.warGroup(to) : null, many = G && G.foes.length > 1, chef = many && G.lead === to;
        const gap = chef ? -G.gap : this.warGap(to, from); // avantage de celui qui reçoit la demande
        if (opts.rendre) { const E = chef ? G.foes : [to], n = E.reduce((a, e) => a + this.occupes(from, e).length + this.occupes(e, from).length, 0); return !n ? no('Aucun lieu n’est occupé') : gap < 12 || this.polities[to].weary >= 5 ? { ok: true, tribute: 0, cede: 0, rendre: true } : no('Il mène la guerre : il compte les reprendre lui-même'); }
        // un allié de la coalition se retire plus volontiers que son chef ne capitule
        if (many && !chef && gap < 12) return gap <= -5 || this.polities[to].weary >= 6 ? { ok: true, tribute: 0, cede: 0, solo: true } : no(`Il reste aux côtés de ${this.polityName(G.lead)}`);
        const pw = this.power(from) / Math.max(1, this.power(to));
        if (gap >= 25) return { ok: true, tribute: Math.round(Math.min(this.polities[from].gold, gap * 12)), cede: Math.min(10, Math.floor(gap / 8)) };
        if (gap >= 12) return { ok: true, tribute: Math.round(Math.min(this.polities[from].gold, gap * 12)), cede: 0 };
        if (gap < 0 && gap > -20 && this.polities[to].weary < 10 && this.t - (p.since ?? -99) < 12) return no('Ils veulent d’abord reprendre ce que vous avez pris');
        if (this.polities[to].weary >= 10 || (gap <= -20 && this.polities[to].weary >= 5) || pw >= 2.2) return { ok: true, tribute: 0, cede: 0 };
        return no('Ils veulent continuer la guerre');
      }
      default: return no('Proposition inconnue');
    }
  },
  propose(type, from, to, opts = {}) {
    if (PACTS.has(type)) return this.proposePact(type, from, to, opts);
    const ev = this.evaluate(type, from, to, opts);
    if (!ev.ok) return ev;
    if (to === this.player && from !== this.player && OFFRES[type]) { this.offerTreaty(type, from); return ev; }   // jamais signé sans vous
    const p = this.pair(from, to);
    const notes = this.pendingNotes || [];
    if (type === 'coop') { p.coop = true; p.rel = clamp(p.rel + 5, -100, 100); }
    else if (type === 'passage') { p.passage = true; p.rel = clamp(p.rel + 3, -100, 100); this._pv = (this._pv || 0) + 1; }
    else if (type === 'alliance') { p.alliance = true; p.rel = clamp(p.rel + 5, -100, 100); }
    else if (type === 'marriage') { p.marriage = true; p.rel = clamp(p.rel + 25, -100, 100); this.polities[from].gold -= 100; }
    else if (type === 'protectorate') { p.lord = from; p.vassal = to; p.passage = true; this._lc = null; }
    else if (type === 'peace') { if (ev.rendre) { const G = from === this.player ? this.warGroup(to) : null; for (const e of G && G.lead === to ? G.foes : [to]) for (const x of [from, ...(G && G.lead === to ? G.friends : [])]) { this.rendreOccupes(x, e, notes); this.rendreOccupes(e, x, notes); } } this.groupPeace(to, from, ev.tribute || opts.tribute || 0, notes, ev.cede || 0); }
    this.polities[from].rep = clamp(this.polities[from].rep + 0.5, 0, 100);
    this.recompute(); this.emit(true);
    return ev;
  },
  /** Une cour vous propose un accord : il attend votre réponse, trois mois au plus. Après un refus, pas de relance avant deux ans. */
  offerTreaty(type, from) {
    const p = this.pair(from, this.player); this.demands ||= [];
    if (this.t - (p.non?.[type] ?? -99) < 24 || this.demands.some((d) => d.from === from && d.type === type)) return false;
    this.demands.push({ type, from, t: this.t }); (this.pendingNotes || []).push({ type: 'diplo', p: [from, this.player], text: `${this.polityName(from)} vous propose ${OFFRES[type]} : à vous de répondre` }); return true;
  },
  answerTreaty(d, yes) {
    const p = this.pair(d.from, this.player), k = d.type;
    if (!yes) { (p.non ||= {})[k] = this.t; p.rel = clamp(p.rel - 3, -100, 100); return; }
    if (p.war || !this.polities[d.from]?.alive || p[k]) return;
    p[k] = true; p.rel = clamp(p.rel + (k === 'passage' ? 3 : 5), -100, 100); if (k === 'passage') this._pv = (this._pv || 0) + 1;
  },
  /** Rompre un protectorat : le suzerain libère son protégé, ou le protégé se révolte. */
  breakProtectorate(a, b) {
    const p = this.pair(a, b); if (!p.lord) return { ok: false, reason: 'Aucun protectorat' };
    const revolte = p.vassal === a, lord = p.lord; p.lord = null; p.vassal = null; p.passage = false; p.secret = null; this._lc = null; this._pv = (this._pv || 0) + 1;
    let guerre = false;
    if (revolte) {
      p.rel = clamp(p.rel - 40, -100, 100); this.polities[a].rep = clamp(this.polities[a].rep - 5, 0, 100);
      if (this.power(lord) > this.power(a) * 1.2 && this.rand() < 0.6) guerre = this.startWar(lord, a, -20);
      if (guerre) (this.pendingNotes || []).push({ type: 'diplo', p: [lord, a], text: `${this.polityName(lord)} vous déclare la guerre pour vous ramener sous sa protection` });
    } else p.rel = clamp(p.rel + 10, -100, 100);
    this.recompute(); this.emit(true); return { ok: true, revolte, guerre };
  },
  cancelTreaty(type, a, b, res) {
    if (type === 'protectorate') return this.breakProtectorate(a, b);
    const p = this.pair(a, b);
    if (type === 'coop') p.coop = false; else if (type === 'passage') p.passage = false;
    else if (type === 'alliance') { const w = this.pactCalls(a).some((x) => x.c.ally === b) || Object.keys(this.polities).some((q) => q !== a && q !== b && this.polities[q].alive && this.atWar(b, q)); this.leaveAlliance(a, b, w ? PACT_REP : 7); }   // pire encore si l'allié est en guerre
    if (type !== 'alliance') { p.rel = clamp(p.rel - 10, -100, 100); this.polities[a].rep = clamp(this.polities[a].rep - 3, 0, 100); }
    this.recompute(); this.emit(true);
  },
  /** Droit de comptoir pour une puissance européenne dans un port étranger. */
  buildComptoir(index) {
    const s = this.sites[index]; const me = this.player;
    if (!s || !s.owner || s.owner === me || POLITIES[me].culture !== 'eu' || !s.coastal || s.comptoir) return 'Impossible ici';
    const p = this.pair(me, s.owner);
    if (p.war) return 'En guerre';
    if (!this.hasEmb(me, s.owner)) return 'Il faut d’abord une ambassade chez eux';
    if (p.rel < 10) return 'Relations insuffisantes (10 requis)';
    if (!this.sites.some((x) => x.owner === me && x.coastal && this.seaKm(x.index, s.index, me) < Infinity)) return 'Aucune route de mer depuis vos ports';
    if (this.polities[me].gold < 150) return 'Or insuffisant (150)';
    this.polities[me].gold -= 150; s.comptoir = me; p.rel = clamp(p.rel + 2, -100, 100);
    this.recompute(); this.emit(true);
    return null;
  },

  /** Concession : une puissance européenne obtient d'un souverain local un port secondaire contre de l'or (Bombay, Madras, Calcutta…). */
  concessionCost(buyer, s) {
    if (!s || !s.owner || s.owner === buyer || s.kind === 'pont' || !s.coastal || !this.polities[buyer] || POLITIES[buyer].culture !== 'eu') return null;
    const seller = s.owner;
    if (POLITIES[seller].culture === 'eu' || this.atWar(buyer, seller) || s.siege) return null;
    if (this.countOwned(seller) <= 4 || s.tier < 2 || s.lv.urb > 3 || this.capitalOf(seller) === s.index) return null;   // une capitale ne se vend pas
    const p = this.pair(buyer, seller);
    if (p.rel + (this.polities[buyer].rep - 60) / 10 < -12) return null; // une relation froide se paie plus cher
    if (p.concT !== undefined && this.t - p.concT < 12) return null;
    const lvs = Object.values(s.lv).reduce((a, v) => a + v, 0);
    return Math.round((120 + s.pop * 0.125 + 60 * lvs) * (1 + Math.max(0, 20 - p.rel) / 25));
  },
  concession(buyer, index) {
    const s = this.sites[index]; const cost = this.concessionCost(buyer, s);
    if (cost === null) return 'Concession impossible ici';
    if (!this.hasEmb(buyer, s.owner)) return 'Il faut d’abord une ambassade chez eux';
    if (this.polities[buyer].gold < cost) return `Or insuffisant (${cost})`;
    const seller = s.owner, p = this.pair(buyer, seller);
    this.polities[buyer].gold -= cost; this.polities[seller].gold += cost;
    this.giveSite(s, buyer, { calm: 8, how: 'min' });
    p.concT = this.t; p.rel = Math.max(-100, p.rel - 3);
    this.polities[buyer].rep = clamp(this.polities[buyer].rep + 0.5, 0, 100);
    (this.pendingNotes || []).push({ type: 'diplo', p: [buyer, seller], text: `${this.polityName(buyer)} obtient ${s.name} de ${this.polityName(seller)} (${cost} or)` });
    this.dirty = true; this.recompute(); this.emit(true);
    return null;
  },

  /** Effet d'un don d'or : dépend de la richesse de celui qui reçoit ; des dons rapprochés comptent de moins en moins. */
  giftGain(from, to, gold) {
    const p = this.pair(from, to), q = this.polities[to], ref = 300 + 1.2 * Math.max(0, q.income || 0);
    const worn = p.gift ? p.gift.v * Math.pow(0.92, this.t - p.gift.t) : 0;
    return Math.min(100 - p.rel, (30 * gold) / (gold + ref) / (1 + worn / 12) * (1 + 0.08 * this.ambLv(from, to, 'fastueux')));
  },
  canGift(from, to, gold) {
    const no = (reason) => ({ ok: false, reason });
    if (from === to || !this.polities[from]?.alive || !this.polities[to]?.alive) return no('Impossible');
    if (this.atWar(from, to)) return no('En guerre : négociez d’abord la paix');
    if (!this.hasEmb(from, to)) return no('Il faut d’abord une ambassade chez eux');
    if (this.polities[from].gold < gold) return no('Or insuffisant');
    return this.giftGain(from, to, gold) < 1 ? no('Un don de plus ne changerait rien pour l’instant') : { ok: true };
  },
  giveGold(from, to, gold) {
    if (!(gold > 0) || !this.canGift(from, to, gold).ok) return 0;
    const p = this.pair(from, to), v = this.giftGain(from, to, gold), worn = p.gift ? p.gift.v * Math.pow(0.92, this.t - p.gift.t) : 0;
    this.polities[from].gold -= gold; this.polities[to].gold += gold;
    p.rel = clamp(p.rel + v, -100, 100); p.gift = { v: worn + v, t: this.t };
    this.recompute(); this.emit(true); return v;
  },

  diploMonth(notes) {
    this.embassyMonth(notes); this.envoysMonth(notes);
    this.pactMonth(notes);
    this.statecraftMonth(notes);
    for (const pr of this.pairs.values()) {
      const A = this.polities[pr.a], B = this.polities[pr.b];
      if (!A || !B || !A.alive || !B.alive) continue;
      let d = 0;
      if (pr.war) d -= 0.5; else d += (0 - pr.rel) * 0.01;
      if (pr.coop) d += 0.2; if (pr.alliance) d += 0.3; if (pr.marriage) d += 0.1; if (pr.emb) d += 0.04 * Object.keys(pr.emb).length;
      pr.rel = clamp(pr.rel + d, -100, 100);
      if (pr.truce > 0) pr.truce--;
    }
    for (const p of Object.values(this.polities)) {
      if (!p.alive) continue;
      const atWar = Object.keys(this.polities).some((q) => q !== p.id && this.polities[q].alive && this.atWar(p.id, q));
      p.weary = clamp(p.weary + (atWar ? 0.3 : -0.3), 0, 150);
      p.rep = clamp(p.rep + 0.2, 0, 100);
    }
  },
};
