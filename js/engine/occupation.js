// Territoires occupés : ce qu'on prend pendant une guerre n'est vraiment à soi qu'une fois la paix signée.
// Jusque-là la place nourrit ses habitants mais ne rapporte à personne, ne donne pas de soldats, n'accepte que des défenses, et ses relais ne servent pas. Son ancien maître, s'il la reprend, retrouve son bien en l'état.
import { clamp } from './util.js';
import { POLITIES } from '../data/polities.js';
import { displayBuilding } from '../data/slots.js';

export const OCC = { or: 0, humeur: -10, agite: 12, rend: 15, point: 50 };   // part des revenus gardée (rien) ; contentement ; mois d'agitation après l'annexion ; relations gagnées en rendant les lieux

export const occupation = {
  /** { de, t } si ce lieu est occupé : pris à un royaume encore debout, avec qui la guerre continue. */
  occupe(s) { const o = s?.occ; return o && s.owner && s.owner !== o.de && this.polities[o.de]?.alive && this.atWar(s.owner, o.de) ? o : null; },
  /** À la prise d'une place : occupée, ou libérée si son maître d'avant-guerre la reprend. Rend true dans ce dernier cas. */
  occuperLieu(s, par, was) {
    const de = this.occupe({ ...s, owner: was })?.de || was; if (par === de) { s.occ = null; return true; }
    s.occ = de && this.atWar(par, de) ? { de, t: this.t } : was && this.atWar(par, was) ? { de: was, t: this.t } : null; return false;
  },
  /** Les lieux occupés par `par`, pris à `de` (ou à tous). */
  occupes(par, de = null) { return this.sites.filter((s) => s.owner === par && s.occ && s.kind !== 'mer' && !this.cachee(s) && (!de || s.occ.de === de) && this.occupe(s)); },
  /** Les lieux qu'un royaume a perdus et qu'on occupe encore. */
  perdusOcc(de, par = null) { return this.sites.filter((s) => s.occ?.de === de && !this.cachee(s) && (!par || s.owner === par) && this.occupe(s)); },
  /** La guerre est finie : ce qui était occupé devient acquis, et l'agitation commence. */
  occMois(notes = []) {
    if (this.partageDu && this.partageDu.t < this.t) this.partager(this.partageDepart(this.partageDu), notes);   // resté sans réponse : on garde tout, et les alliés en tirent leurs conclusions
    const N = new Map(); for (const s of this.sites) if (s.occ && !this.occupe(s)) { const o = s.occ; s.occ = null; if (s.owner && s.owner !== o.de) { s.conquered = Math.max(s.conquered || 0, OCC.agite); if (s.kind !== 'pont' && !this.cachee(s)) { const k = `${s.owner}|${o.de}`; (N.get(k) || N.set(k, []).get(k)).push(s); } } }
    for (const [k, L] of N) { const [par, de] = k.split('|'); if (par !== this.player && de !== this.player) continue; const noms = `${L.slice(0, 3).map((s) => s.name).join(', ')}${L.length > 3 ? ` et ${L.length - 3} autre${L.length > 4 ? 's' : ''}` : ''}`; notes.push({ type: 'diplo', site: L[0].index, p: [par, de], text: par === this.player ? `${noms} : ce n’est plus une occupation, ${L.length > 1 ? 'ces lieux sont à vous' : 'ce lieu est à vous'}` : `${noms} : ${L.length > 1 ? 'perdus' : 'perdu'} pour de bon, ${this.polityName(par)} ${L.length > 1 ? 'les' : 'le'} garde` }); }
    return N.size;
  },
  /** Rend à `de` tout ce que `par` lui occupe. Les garnisons rentrent dans la place la plus proche. */
  rendreOccupes(par, de, notes = this.pendingNotes || [], { rel = OCC.rend, sauf = null } = {}) {
    const S = this.sites, L = S.filter((s) => s.owner === par && s.occ?.de === de && !sauf?.has(s.index)); if (!L.length) return 0; const chez = S.filter((s) => s.owner === par && !L.includes(s) && s.kind !== 'pont' && s.kind !== 'mer' && !s.siege);
    for (const s of L) {
      this.garnisonRentre(s, chez); this.giveSite(s, de, { calm: 3, mood: 55, how: 'min' }); s.occ = null; s.building = displayBuilding(s);
    }
    const p = this.pair(par, de); if (rel) { p.rel = clamp(p.rel + rel, -100, 100); this.polities[par].rep = clamp(this.polities[par].rep + 3, 0, 100); } const n = L.filter((s) => s.kind !== 'pont' && !this.cachee(s)).length; if (n && (par === this.player || de === this.player)) notes.push({ type: 'diplo', p: [par, de], text: `${this.polityName(par)} rend ${n} lieu${n > 1 ? 'x' : ''} à ${this.polityName(de)}` }); return n;
  },
  /** La garnison quitte une place qu'on cède, pour la plus proche de celles-ci. */
  garnisonRentre(s, chez) { for (const u of this.garrisonUnits(s)) { const P = chez.filter((x) => x !== s && (u.cls !== 'ship' || x.lv.port > 0)), b = P.length ? P.reduce((a, x) => (Math.hypot(x.x - s.x, x.y - s.y) < Math.hypot(a.x - s.x, a.y - s.y) ? x : a)) : null; if (!b) continue; s.garrison = s.garrison.filter((id) => id !== u.id); u.site = b.index; b.garrison.push(u.id); } },

  // ---------- le partage entre vainqueurs ----------
  /** Ce qu'une place pèse dans un partage. */
  valeurButin(s) { return this.prixLieu(s, false); },
  /** Le partage avant toute décision : chacun garde ce qu'il a pris, sauf les lieux perdus loin des terres d'un allié, qui vous reviennent. */
  partageDepart(B) { const A = {}; for (const x of B.L) if (x.par && x.par !== this.player && this.sites[x.i].owner === x.par && this.toucheTerres(x.i, [x.par])) A[x.i] = x.par; return A; },
  /** À calculer avant de signer : ce que le joueur tient de ces ennemis, et ce que chaque allié de la même guerre attend, à la mesure de ses combats. */
  butin(G, me = this.player) {
    const S = this.sites, L = this.occupes(me).filter((s) => G.foes.includes(s.occ.de)).map((s) => ({ i: s.index, de: s.occ.de })), fait = (x) => G.foes.reduce((a, e) => { const p = this.pair(x, e), W = p.war && p.wl; return a + (W ? 3 * (W.cap[x] || 0) + 2 * (W.win[x] || 0) + (W.dead[x] || 0) / 1500 + 1 : 0); }, 0);
    const F = G.friends.filter((x) => this.polities[x]?.alive), c = new Map([me, ...F].map((x) => [x, fait(x)])), tot = [...c.values()].reduce((a, v) => a + v, 0) || 1;
    return { t: this.t, foes: [...G.foes], L, dus: F.map((q) => ({ q, part: c.get(q) / tot, tient: 0, occ: this.occupes(q).filter((s) => G.foes.includes(s.occ.de)).map((s) => s.index) })) };
  },
  /** Comment chaque allié prendrait ce partage. A : { lieu → royaume, ou 'rendre' } ; sans rien : pour nous. */
  humeurAllies(B, A = {}) {
    const S = this.sites, tout = B.L.reduce((a, x) => a + this.valeurButin(S[x.i]), 0) + B.dus.reduce((a, d) => a + d.tient, 0);
    return B.dus.map((d) => { const recu = B.L.reduce((a, x) => a + (A[x.i] === d.q ? this.valeurButin(S[x.i]) : 0), 0), or = A[`$${d.q}`] || 0, eu = d.tient + recu + or / OCC.point, attend = d.part * tout, r = attend < 1.5 ? 1 : eu / attend; return { q: d.q, recu, or, eu, attend, r, rel: r >= 0.95 ? (recu + or > 0 ? 12 : 5) : r >= 0.6 ? 0 : r >= 0.3 ? -12 : -25, dit: r >= 0.95 ? 'content' : r >= 0.6 ? 'attendait un peu plus' : r >= 0.3 ? 'mécontent' : 'furieux' }; });
  },
  /** Ce que réclament les alliés qui ont pris part aux combats : les villes de leur culture d'abord, puis ce qui touche leurs terres, à la mesure de leurs combats. Jamais un lieu isolé. */
  partageJuste(B, me = this.player) {
    const S = this.sites, A = {}, bloque = new Set(B.dus.filter((d) => d.part < 0.1).map((d) => d.q));
    for (let k = 0; k < 80; k++) {
      const H = this.humeurAllies(B, A).filter((h) => h.r < 0.95 && !bloque.has(h.q)).sort((a, b) => a.r - b.r)[0]; if (!H) break; const c = this.cultOf(H.q), eus = new Set(B.L.filter((x) => A[x.i] === H.q).map((x) => x.i)), faim = H.attend - H.eu;
      const P = B.L.filter((x) => !A[x.i] && this.valeurButin(S[x.i]) <= 1.5 * faim + 1 && (this.toucheTerres(x.i, [H.q], eus) || (S[x.i].lv.port > 0 && S.some((s) => s.owner === H.q && s.lv.port > 0 && !eus.has(s.index))))).map((x) => [(S[x.i].culture === c ? 100 : 0) + (x.par === H.q ? 20 : 0) + Math.min(19, this.valeurButin(S[x.i])), x]).sort((a, b) => b[0] - a[0])[0]; if (!P) bloque.add(H.q); else A[P[1].i] = H.q;
    }
    return A;
  },
  /** L'or qui comblerait ce qui manque à un allié, faute de terres à sa portée. */
  compenser(B, A, q) { const h = this.humeurAllies(B, { ...A, [`$${q}`]: 0 }).find((x) => x.q === q); return Math.max(0, Math.ceil((h.attend * 0.96 - h.eu) * OCC.point / 10) * 10); },
  /** Applique le partage dû après la paix. Un allié lésé s'éloigne ; l'alliance peut se rompre. */
  partager(A = {}, notes = this.pendingNotes || []) {
    const B = this.partageDu, me = this.player, S = this.sites; if (!B) return null; this.partageDu = null; const H = this.humeurAllies(B, A), N = {}, chez = (q) => S.filter((s) => s.owner === q && s.kind !== 'pont' && s.kind !== 'mer' && !s.siege && !(s.index in dest)), dest = {}; for (const x of B.L) dest[x.i] = A[x.i] === 'rendre' ? x.de : A[x.i] || me;
    for (const x of B.L) { const s = S[x.i], a = A[x.i], to = dest[x.i], tenu = s.owner; if (to === tenu || ![me, x.par].includes(tenu) || !this.polities[to]?.alive) continue; this.garnisonRentre(s, chez(tenu)); this.giveSite(s, to, a === 'rendre' ? { calm: 3, mood: 55, how: 'min' } : { calm: OCC.agite }); s.building = displayBuilding(s); N[to] = (N[to] || 0) + 1; }
    for (const h of H) if (h.or > 0 && this.polities[h.q]?.alive) { const v = Math.min(h.or, Math.max(0, this.polities[me].gold)); this.polities[me].gold -= v; this.polities[h.q].gold += v; notes.push({ type: 'diplo', p: [me, h.q], text: `${Math.round(v)} or versés à ${this.polityName(h.q)} pour sa part de la guerre` }); }
    for (const i of B.ponts || []) { const s = S[i], n = {}; if (![me, ...B.dus.map((d) => d.q)].includes(s.owner)) continue; for (const j of this.voisinsTerre(i)) { const o = S[j].owner; if (o) n[o] = (n[o] || 0) + 1; } const to = !n[s.owner] && Object.keys(n).filter((o) => o === me || B.dus.some((d) => d.q === o)).sort((a, b) => n[b] - n[a])[0]; if (to) { this.giveSite(s, to, { calm: 3 }); s.building = displayBuilding(s); } }
    for (const q in N) { if (q === me) continue; notes.push({ type: 'diplo', p: [me, q], text: B.foes.includes(q) ? `Vous rendez ${N[q]} lieu${N[q] > 1 ? 'x' : ''} à ${this.polityName(q)}` : `${this.polityName(q)} reçoit ${N[q]} lieu${N[q] > 1 ? 'x' : ''} en partage` }); if (B.foes.includes(q)) { const p = this.pair(me, q); p.rel = clamp(p.rel + Math.min(OCC.rend, 4 * N[q]), -100, 100); } }
    for (const h of H) { if (!this.polities[h.q]?.alive) continue; const p = this.pair(me, h.q); p.rel = clamp(p.rel + h.rel, -100, 100); if (h.rel < 0) { notes.push({ type: 'diplo', p: [me, h.q], text: `${this.polityName(h.q)} est ${h.dit} du partage` }); if (h.r < 0.3 && p.alliance && p.rel < 20) { this.leaveAlliance(h.q, me); notes.push({ type: 'diplo', p: [me, h.q], text: `${this.polityName(h.q)} rompt son alliance avec vous` }); } } }
    this.recompute(); this.emit(true); return { H, n: Object.values(N).reduce((a, v) => a + v, 0) };
  },
  /** Ce que vaut une place occupée, en clair. */
  occTexte(s) { const o = this.occupe(s); return o ? `Pris à ${POLITIES[o.de]?.short || o.de}. Jusqu’à la paix, elle travaille pour ses habitants seulement : ni or, ni vivres, ni savoir, ni recrues pour personne. On n’y bâtit que des défenses.` : ''; },
};
