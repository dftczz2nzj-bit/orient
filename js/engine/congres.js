// Congrès de paix : une guerre à plusieurs se règle autour d'une table, chez un neutre. Et le joueur peut s'offrir comme médiateur entre deux autres cours.
import { clamp } from './util.js';
export const CONGRES = { mois: 6, invite: 24, or: 12, repos: 12 };

export const congres = {
  /** Les cours qu'un congrès réunirait autour de la guerre du joueur contre q. */
  congresCamps(q) { const G = this.warGroup(q); return G && { G, nous: [this.player, ...G.friends], eux: G.foes }; },
  congresNon(q) {
    const C = this.congresCamps(q); if (!C) return 'Vous n’êtes pas en guerre'; if (C.nous.length + C.eux.length < 3) return 'Une guerre à deux se règle par un simple traité';
    const w = CONGRES.mois - (this.t - (this.pair(this.player, C.G.lead).since ?? 0)); return w > 0 ? `La guerre vient de commencer : encore ${w} mois` : !this.congresHotes(q).length ? 'Aucun royaume neutre ne vous reçoit : il en faut un qui ne vous soit pas hostile' : null;
  },
  /** Les neutres qui peuvent accueillir la table, du mieux au moins bien vu. aide : ce que sa présence rend acceptable, en points. */
  congresHotes(q) {
    const C = this.congresCamps(q); if (!C) return []; const P = [...C.nous, ...C.eux];
    return this.alive().map((p) => p.id).filter((x) => !P.includes(x) && !P.some((y) => this.atWar(x, y)) && !this.lordOf(x) && this.pair(this.player, x).rel >= 0 && this.sites.some((s) => s.owner === x && this.isKnown(s.index)))
      .map((x) => { const r = P.map((y) => this.pair(x, y).rel), m = r.reduce((a, b) => a + b, 0) / r.length; return { q: x, rel: Math.round(m), aide: Math.round(clamp(3 + m / 12 + 3 * this.ambLv(this.player, x, 'legiste'), 1, 12)) }; }).sort((a, b) => b.aide - a.aide).slice(0, 5);
  },
  congresPrix(q, h) { return this.congInv?.q === q && this.congInv.h === h ? 0 : 200 + 50 * (this.congresCamps(q)?.eux.length || 1); },
  ouvrirCongres(q, h) {
    const w = this.congresNon(q), H = this.congresHotes(q).find((x) => x.q === h), p = this.polities[this.player]; if (w || !H) return { ok: false, reason: w || 'Il ne peut plus vous recevoir' }; const or = this.congresPrix(q, h); if (p.gold < or) return { ok: false, reason: `Or insuffisant (${or})` };
    p.gold -= or; this.cong = { q: this.warGroup(q).lead, h, aide: H.aide, t: this.t, L: [], O: [] }; delete this.congInv; this.emit(false); return { ok: true };
  },
  valLieu(s) { return 3 + 3 * this.weight(s) + (this.polities[s.owner]?.capital === s.index ? 15 : 0); },
  /** Ce que chacun attend et reçoit : [{ q, camp, attend, recoit, ok, dit }]. Points positifs : il gagne ; négatifs : il cède. */
  congresAvis(C = this.cong) {
    const G = this.warGroup(C.q); if (!G) return []; const nous = [this.player, ...G.friends], eux = G.foes, R = {}, add = (x, v) => { R[x] = (R[x] || 0) + v; };
    for (const o of C.L) { const s = this.sites[o.i], v = this.valLieu(s); add(o.to, v); add(s.owner, -v); } for (const o of C.O) { add(o.to, o.or / CONGRES.or); add(o.from, -o.or / CONGRES.or); }
    const avis = (x, L, signe) => { const T = L.reduce((a, y) => a + this.power(y), 0) || 1, part = this.power(x) / T, du = signe * G.gap, attend = du * part * (du > 0 ? 0.6 : 1), souple = C.aide + (this.polities[x].weary || 0) * 0.6, r = R[x] || 0; return { q: x, camp: signe > 0 ? 'nous' : 'eux', attend: Math.round(attend), recoit: Math.round(r), manque: Math.max(0, Math.ceil(attend - souple - r)), ok: r >= attend - souple - 0.5 }; };
    return [...nous.map((x) => avis(x, nous, 1)), ...eux.map((x) => avis(x, eux, -1))];
  },
  /** Un lieu peut-il aller à `to` ? Il doit toucher ses terres (ou un lieu qu'il reçoit), ou la mer. */
  congresLieu(i, to, C = this.cong) {
    const s = this.sites[i]; if (!s.owner || s.owner === to || s.kind === 'pont' || s.kind === 'mer' || this.cachee(s)) return 'Impossible'; if (this.polities[s.owner].capital === i) return 'On ne cède pas sa capitale à un congrès';
    if (this.countOwned(s.owner) - C.L.filter((o) => this.sites[o.i].owner === s.owner).length <= 3) return 'Il ne lui resterait presque rien'; const D = new Set(C.L.filter((o) => o.to === to).map((o) => o.i));
    return (s.coastal && this.sites.some((x) => x.owner === to && x.coastal)) || this.adj[i].some((e) => this.sites[e.to].owner === to || D.has(e.to)) ? null : 'Trop loin de ses terres';
  },
  congresMettre(i, to) { const C = this.cong, k = C.L.findIndex((o) => o.i === i); if (k >= 0) C.L.splice(k, 1); if (!to) return null; const w = this.congresLieu(i, to, C); if (!w) C.L.push({ i, to }); return w; },
  congresOr(from, to, or) { const C = this.cong, k = C.O.findIndex((o) => o.from === from && o.to === to); if (k >= 0) C.O.splice(k, 1); or = Math.min(or, Math.max(0, Math.floor(this.polities[from].gold))); if (or > 0) C.O.push({ from, to, or }); },
  /** Les lieux qu'un camp peut demander à l'autre, les mieux placés d'abord. */
  congresChoix(from, to, C = this.cong) { return this.sites.filter((s) => s.owner === from && (from === this.player || this.isKnown(s.index)) && !C.L.some((o) => o.i === s.index) && !this.congresLieu(s.index, to, C)).map((s) => ({ i: s.index, v: this.valLieu(s), touche: this.adj[s.index].filter((e) => this.sites[e.to].owner === to).length })).sort((a, b) => b.touche - a.touche || b.v - a.v); },
  /** Le projet du médiateur : les vainqueurs reçoivent ce que valent leurs armes, en lieux voisins puis en or. */
  congresProjet() {
    const C = this.cong; C.L = []; C.O = []; const G = this.warGroup(C.q); if (!G || !G.gap) return C; const A = this.congresAvis(C), W = A.filter((x) => (G.gap > 0) === (x.camp === 'nous')).sort((a, b) => b.attend - a.attend), P = A.filter((x) => (G.gap > 0) !== (x.camp === 'nous')), dette = Object.fromEntries(P.map((x) => [x.q, -x.attend * 0.8]));
    for (const w of W) {
      let r = w.attend; for (let k = 0; k < 6 && r >= 6; k++) { let b = null; for (const l of P) if (dette[l.q] >= 6) for (const c of this.congresChoix(l.q, w.q, C).slice(0, 8)) if (c.v <= Math.min(r, dette[l.q]) + 1 && c.touche && (!b || c.v + c.touche > b.s)) b = { i: c.i, v: c.v, l: l.q, s: c.v + c.touche }; if (!b) break; C.L.push({ i: b.i, to: w.q }); r -= b.v; dette[b.l] -= b.v; }
      for (const l of P) { const v = Math.min(r, dette[l.q]), or = Math.round(Math.min(v * CONGRES.or, Math.max(0, this.polities[l.q].gold * 0.5)) / 10) * 10; if (or >= 20) { this.congresOr(l.q, w.q, or); r -= or / CONGRES.or; dette[l.q] -= or / CONGRES.or; } }
    }
    return C;
  },
  /** Signer : tous les ennemis doivent accepter. Un allié lésé signe aussi, mais il s'en souvient. */
  signerCongres() {
    const C = this.cong, G = C && this.warGroup(C.q), no = (reason) => ({ ok: false, reason }); if (!G) { this.cong = null; return no('La guerre est déjà finie'); } const A = this.congresAvis(C), N = A.filter((x) => x.camp === 'eux' && !x.ok); if (N.length) return no(`${N.map((x) => this.polityName(x.q)).join(', ')} : refus`);
    for (const o of C.O) if (this.polities[o.from].gold < o.or) return no(`${this.polityName(o.from)} n’a plus cet or`); const me = this.player, notes = this.pendingNotes ||= [], P = [me, ...G.friends, ...G.foes], de = new Map(C.L.map((o) => [o.i, this.sites[o.i].owner]));
    if ([...de.values()].some((x) => !P.includes(x))) return no('Un des lieux a changé de mains');
    this.groupPeace(me, G.lead, 0, notes); for (const f of G.friends) for (const e of G.foes) if (this.atWar(f, e)) this.makePeace(f, e, 0, notes); for (const e of G.foes) if (this.atWar(me, e)) this.makePeace(me, e, 0, notes);
    for (const o of C.L) this.giveSite(this.sites[o.i], o.to, { calm: 12 }); for (const o of C.O) { const v = Math.min(o.or, this.polities[o.from].gold); this.polities[o.from].gold -= v; this.polities[o.to].gold += v; }
    for (const x of [me, ...G.friends]) for (const e of G.foes) { const r = this.pair(x, e); r.truce = Math.max(r.truce, 36); r.rel = Math.max(r.rel, -10); }
    for (const x of A) if (x.camp === 'nous' && x.q !== me && !x.ok) { const r = this.pair(me, x.q); r.rel = clamp(r.rel - 15, -100, 100); notes.push({ type: 'diplo', p: [me, x.q], text: `${this.polityName(x.q)} s’estime mal servi par la paix que vous avez signée` }); }
    const h = this.pair(me, C.h); h.rel = clamp(h.rel + 8, -100, 100); const p = this.polities[me]; p.rep = clamp(p.rep + 3, 0, 100); this.dirty = true; for (const x of new Set(de.values())) { this.capitalOf(x); this.checkAlive(x, notes); }
    notes.push({ type: 'diplo', p: P, text: `Congrès de paix chez ${this.polityName(C.h)} : ${P.length} royaumes signent${C.L.length ? `, ${C.L.length} lieu${C.L.length > 1 ? 'x changent' : ' change'} de mains` : ''}` }); this.cong = null; this.recompute(); this.emit(true); return { ok: true, n: P.length, lieux: C.L.length };
  },
  // ---------- votre médiation entre deux autres ----------
  mediables() {
    const me = this.player, L = []; for (const p of this.pairs.values()) { if (!p.war || p.a === me || p.b === me || !this.polities[p.a]?.alive || !this.polities[p.b]?.alive || this.atWar(me, p.a) || this.atWar(me, p.b) || !this.hasEmb(me, p.a) || !this.hasEmb(me, p.b)) continue; L.push({ a: p.a, b: p.b, t: this.t - (p.since ?? this.t), p: this.medChance(p), why: this.t - (p.med ?? -99) < CONGRES.repos ? `Déjà proposée : encore ${CONGRES.repos - (this.t - p.med)} mois` : null }); } return L.sort((x, y) => y.p - x.p);
  },
  medChance(p) { const me = this.player, w = (x) => Math.min(1, (this.polities[x].weary || 0) / 15); return clamp(0.05 + 0.25 * (w(p.a) + w(p.b)) + (this.pair(me, p.a).rel + this.pair(me, p.b).rel) / 400 + Math.min(0.2, (this.t - (p.since ?? this.t)) / 180) + (this.polities[me].rep - 50) / 400 - Math.min(0.2, Math.abs(this.warGap(p.a, p.b)) / 150), 0.05, 0.9); },
  mediation(a, b) {
    const me = this.player, p = this.pair(a, b), P = this.polities[me], M = this.mediables().find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)), no = (reason) => ({ ok: false, reason }); if (!M) return no('Vous ne pouvez pas vous en mêler'); if (M.why) return no(M.why); if (P.gold < 100) return no('Or insuffisant (100)');
    P.gold -= 100; p.med = this.t; const ok = this.rand() < M.p, d = (q, v) => { const r = this.pair(me, q); r.rel = clamp(r.rel + v, -100, 100); }; if (ok) { this.makePeace(a, b, 0, this.pendingNotes ||= []); d(a, 8); d(b, 8); P.rep = clamp(P.rep + 4, 0, 100); } else { d(a, 1); d(b, 1); } this.recompute(); this.emit(false); return { ok: true, paix: ok };
  },
  /** Une guerre à plusieurs qui dure : un neutre propose parfois sa table. Un congrès sans accord se sépare au bout de trois mois. */
  congresMois(notes) {
    if (this.cong && (this.t - this.cong.t >= 3 || !this.atWar(this.player, this.cong.q))) { this.cong = null; notes.push({ type: 'diplo', p: [this.player], text: 'Le congrès de paix se sépare sans accord' }); }
    if (this.congInv && (this.t - this.congInv.t >= 4 || !this.atWar(this.player, this.congInv.q))) delete this.congInv; if (this.cong || this.congInv) return;
    for (const G of this.warGroups()) { if (this.t - (this.pair(this.player, G.lead).since ?? 0) < CONGRES.invite || this.congresNon(G.lead) || this.rand() > 0.06) continue; const h = this.congresHotes(G.lead)[0]; if (!h || h.rel < 0) continue; this.congInv = { q: G.lead, h: h.q, t: this.t }; notes.push({ type: 'diplo', p: [this.player, h.q], text: `${this.polityName(h.q)} propose d’accueillir un congrès pour finir votre guerre contre ${this.polityName(G.lead)} (Monde, Guerres)` }); return; }
  },
};
