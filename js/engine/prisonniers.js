// Prisonniers de guerre et captifs des razzias : on les nourrit, on les rend, on les échange, ils s'enrôlent, s'installent ou travaillent. Mêmes règles pour tous les royaumes.
import { CLASSES } from '../data/troops.js';
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';

export const CAPT = {
  prix: 0.12,                  // or par homme : à peu près ce que coûte un soldat neuf
  fuite: 0.012, faim: 0.12,    // part qui s'évade chaque mois ; part perdue quand le grenier est vide
  bras: 16, mort: 0.004,       // or de travaux par mois pour 1 000 prisonniers, et part qui y meurt
  poids: 800, max: 8,          // combien d'hommes valent un point de guerre, et combien de points au plus
  repos: 3,                    // mois entre deux razzias d'une même armée
};
/** Royaumes dont les cavaliers ou les marins vivaient en partie de la razzia : steppe, Corne de l'Afrique, Asie centrale, Marathes, Cosaques, Portugais du Bengale, îles de Sulu. Les autres peuvent la tenter, avec moitié moins de succès. */
export const RAZZIEURS = new Set(['dz', 'mn', 'kz', 'ti', 'uz', 'af', 'ma', 'ru', 'et', 'ad', 'sw', 'pt', 'sl', 'tn', 'hj']);

export const prisonniers = {
  captifs(pid = this.player) { return (this.polities[pid].capt ||= []); },
  /** by retient n personnes de from. civ : des habitants, pas des soldats. */
  prendre(by, from, cult, n, civ = 0) {
    n = Math.round(n); if (n < 5 || !by || !from || by === from || !this.polities[by]?.alive) return 0; const L = this.captifs(by), c = L.find((x) => x.from === from && x.cult === cult && !!x.civ === !!civ);
    if (c) { c.t = Math.round((c.t * c.n + this.t * n) / (c.n + n)); c.n += n; delete c.enr; } else L.push({ id: this.newId('k'), from, cult, n, t: this.t, ...(civ ? { civ: 1 } : {}) }); return n;
  },
  captTotal(pid = this.player, from = null) { return (this.polities[pid].capt || []).reduce((a, c) => a + (from && c.from !== from ? 0 : c.n), 0); },
  /** Prisonniers occupés sur vos chantiers. */
  captPris(pid = this.player, sauf = null) { return (this.gcs || []).reduce((a, c) => a + (c.owner === pid && c !== sauf && c.fait < c.cost ? c.pris || 0 : 0), 0); },
  captLibres(pid = this.player, sauf = null) { return Math.max(0, this.captTotal(pid) - this.captPris(pid, sauf)); },
  /** Ce que pèsent, en points de guerre, les prisonniers que a tient de b. */
  captPts(a, b) { return Math.min(CAPT.max, Math.round(this.captTotal(a, b) / CAPT.poids)); },

  // ---------- la prise ----------
  /** Après une bataille sur terre : des vaincus se rendent, surtout si leur armée est brisée ou poursuivie par la cavalerie. Ils sont pris sur les pertes, pas en plus. */
  capturer(rep, winF, loseF, winner, loser) {
    if (!winner || !loser || (winF && this.isFleet(winF)) || (loseF && this.isFleet(loseF))) return 0; const cas = rep.winner === 'att' ? rep.casD : rep.casA, us = winF ? this.forceUnits(winF) : [], T = us.reduce((a, u) => a + u.men, 0) || 1, cav = us.reduce((a, u) => a + (u.cls === 'cav' ? u.men : 0), 0) / T;
    const n = this.prendre(winner, loser, loseF ? this.cultDe(this.forceUnits(loseF), loser) : this.cultOf(loser), cas * (0.1 + 0.15 * cav + (rep.broken ? 0.2 : 0))); if (n) rep.cap = { by: winner, n }; return n;
  },
  cultDe(us, pid) { const o = {}; for (const u of us) if (u.men > 0) o[u.cult] = (o[u.cult] || 0) + u.men; const k = Object.keys(o).sort((a, b) => o[b] - o[a])[0]; return k || this.cultOf(pid); },
  /** La garnison d'une place qui tombe. */
  capturerPlace(f, s) { if (!s.owner) return 0; const us = this.garrisonUnits(s).filter((u) => u.cls !== 'ship'), n = us.reduce((a, u) => a + u.men, 0); return n ? this.prendre(f.owner, s.owner, this.cultDe(us, s.owner), n * 0.6) : 0; },

  // ---------- ce qu'on en fait ----------
  captPrix(c, n = c.n) { return Math.max(10, Math.round(n * CAPT.prix * (c.civ ? 1.3 : 1))); },
  /** Combien accepteraient de servir : la moitié au plus, s'ils n'ont plus de roi, plus encore. */
  captVolontaires(c) { return c.civ || c.enr ? 0 : Math.floor(c.n * (this.polities[c.from]?.alive ? 0.4 : 0.7)); },
  captEnrCout(n) { return Math.round(n / CLASSES.inf.men * CLASSES.inf.cost * 0.5); },
  /** k : 'rancon', 'echange', 'libre', 'enroler', 'installer'. site : où ils servent ou s'installent. Renvoie { ok, n, reason… }. */
  captAgir(id, k, site = null, pid = this.player) {
    const p = this.polities[pid], L = this.captifs(pid), c = L.find((x) => x.id === id), no = (reason) => ({ ok: false, reason }); if (!c) return no('Ils ne sont plus là');
    const Q = this.polities[c.from], vit = !!Q?.alive, pr = vit ? this.pair(pid, c.from) : null, s = this.sites[site ?? this.capitalOf(pid)]; let n = c.n, or = 0;
    const rel = (v) => { if (pr) pr.rel = clamp(pr.rel + v, -100, 100); };
    if (k === 'libre') { if (vit) this.rentrer(c.from, c, n); rel(clamp(2 + n / 400, 2, 12)); p.rep = clamp(p.rep + clamp(n / 1500, 0.5, 3), 0, 100); }
    else if (k === 'rancon') { if (!vit) return no('Plus personne ne paierait pour eux'); or = this.captPrix(c); if (Q.gold < or) return no(`${this.polityName(c.from)} n’a pas ${or} or`); Q.gold -= or; p.gold += or; this.rentrer(c.from, c, n); rel(1); }
    else if (k === 'echange') {
      const M = vit ? (Q.capt || []).filter((x) => x.from === pid) : [], m = M.reduce((a, x) => a + x.n, 0); if (!m) return no('Ils ne retiennent personne des vôtres'); n = Math.min(m, c.n); let r = n;
      this.rentrer(c.from, c, n); for (const x of M) { const z = Math.min(r, x.n); this.rentrer(pid, x, z); x.n -= z; r -= z; } Q.capt = Q.capt.filter((x) => x.n > 0); rel(3);
    } else if (k === 'enroler') {
      n = this.captVolontaires(c); const u = Math.floor(n / CLASSES.inf.men * 2) / 2; if (c.civ) return no('Ce sont des habitants, pas des soldats'); if (c.enr) return no('Les autres ont déjà refusé'); if (n < 100) return no('Trop peu de volontaires'); const cout = this.captEnrCout(n); if (p.gold < cout) return no(`Or insuffisant (${cout})`);
      if (!s || s.owner !== pid) return no('Il faut un lieu à vous'); p.gold -= cout; or = -cout; for (let r = n; r > 0; r -= CLASSES.inf.men) { const x = this.makeUnit(pid, 'inf', s, { cult: c.cult, merc: true, vet: 1 }); x.men = Math.min(x.max, r); } c.enr = 1; rel(-2); void u;
    } else if (k === 'installer') {
      if (!s || s.owner !== pid || s.siege) return no('Il faut une ville à vous, sans siège'); const cout = Math.round(n * 0.05); if (p.gold < cout) return no(`Or insuffisant (${cout})`); p.gold -= cout; or = -cout; n = Math.round(n * 0.9);
      this.addPeople(s, c.cult, n, true); s.content = Math.max(0, s.content - Math.min(12, 2 + 100 * n / Math.max(1, s.pop) * 0.4)); rel(-3 - (c.civ ? 4 : 0)); p.rep = clamp(p.rep - (c.civ ? 3 : 1), 0, 100); c.n = 0;
    } else return no('Inconnu');
    if (k !== 'installer') c.n -= n; p.capt = this.captifs(pid).filter((x) => x.n > 0); this.captAjuste(pid); this.recompute(); this.emit(false); return { ok: true, n, or, lieu: s?.name };
  },
  /** Des captifs rentrent au pays : les soldats dans la réserve de la capitale, les habitants chez eux. */
  rentrer(pid, c, n) { const i = this.capitalOf(pid), s = i == null ? null : this.sites[i]; if (!s || !(n > 0)) return; if (c.civ) this.addPeople(s, c.cult, n); else { s.reserve = (s.reserve || 0) + Math.round(n * 0.8); s.vets = (s.vets || 0) + Math.round(n * 0.4); } },
  /** Racheter les vôtres à qui les retient. */
  racheterPrix(q, pid = this.player) { return (this.polities[q].capt || []).filter((c) => c.from === pid).reduce((a, c) => a + this.captPrix(c) * (this.atWar(q, pid) ? 1.5 : 1.1), 0); },
  racheter(q, pid = this.player) {
    const p = this.polities[pid], Q = this.polities[q], L = (Q.capt || []).filter((c) => c.from === pid), or = Math.round(this.racheterPrix(q, pid)), n = L.reduce((a, c) => a + c.n, 0); if (!n) return { ok: false, reason: 'Personne à racheter' }; if (p.gold < or) return { ok: false, reason: `Or insuffisant (${or})` };
    p.gold -= or; Q.gold += or; for (const c of L) this.rentrer(pid, c, c.n); Q.capt = Q.capt.filter((c) => c.from !== pid); this.captAjuste(q); this.recompute(); this.emit(false); return { ok: true, n, or };
  },
  /** La paix rend à chacun les siens. */
  rendreCaptifs(a, b, notes = []) {
    for (const [x, y] of [[a, b], [b, a]]) { const P = this.polities[x], L = (P?.capt || []).filter((c) => c.from === y); if (!L.length) continue; const n = L.reduce((q, c) => q + c.n, 0); for (const c of L) this.rentrer(y, c, c.n); P.capt = P.capt.filter((c) => c.from !== y); this.captAjuste(x);
      if (x === this.player) notes.push({ type: 'diplo', p: [y], text: `La paix rend leur liberté à ${n.toLocaleString('fr-FR')} prisonniers (${this.polityName(y)})` }); else if (y === this.player) notes.push({ type: 'diplo', p: [x], text: `${n.toLocaleString('fr-FR')} des vôtres rentrent de captivité (${this.polityName(x)})` }); }
  },
  /** Un chantier ne peut compter plus de prisonniers qu'il n'en reste. */
  captAjuste(pid) { let r = this.captTotal(pid); for (const c of this.gcs || []) if (c.owner === pid && c.pris) { c.pris = Math.min(c.pris, r); r -= c.pris; } },
  /** Grain, évasions, morts au travail, et décisions des autres cours. */
  captMois(notes) {
    for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.capt?.length) continue; if (!p.alive) { p.capt = []; continue; } const me = pid === this.player, T = this.captTotal(pid), faim = me && (p.granary || 0) < T / 100, w = this.captPris(pid) / Math.max(1, T); if (me) p.granary = Math.max(0, (p.granary || 0) - T / 100); let fuis = 0, morts = 0;
      for (const c of p.capt) { const f = Math.round(c.n * CAPT.fuite * (0.5 + this.rand())), m = Math.round(c.n * (CAPT.mort * w + (faim ? CAPT.faim : 0))); c.n = Math.max(0, c.n - f - m); fuis += f; morts += m; if (this.polities[c.from]?.alive) { if (w > 0.05) { const r = this.pair(pid, c.from); r.rel = clamp(r.rel - 0.4 * w, -100, 100); } } }
      if (faim && morts) notes.push({ type: 'unrest', text: `Le grenier est vide : ${morts.toLocaleString('fr-FR')} prisonniers sont morts de faim` });
      if (!me && this.t % 6 === 0) for (const c of [...p.capt]) if (this.t - c.t >= 18 && c.n > 0) { if (c.from === this.player) { this.rentrer(c.from, c, c.n); notes.push({ type: 'diplo', p: [pid, c.from], text: `${this.polityName(pid)} relâche ${c.n.toLocaleString('fr-FR')} des vôtres` }); c.n = 0; } else { const s = this.sites[this.capitalOf(pid)]; if (s) this.addPeople(s, c.cult, c.n * 0.9, true); c.n = 0; } }
      p.capt = p.capt.filter((c) => c.n > 4); this.captAjuste(pid);
    }
    this.aiRazzias(notes);
  },

  // ---------- razzias ----------
  /** Peut-on razzier ce lieu depuis `de` ? Renvoie null, ou la raison du refus. */
  razziaNon(pid, s) { const q = s.owner; if (!q || q === pid || s.kind === 'pont' || s.kind === 'mer') return 'Rien à y prendre'; const r = this.pair(pid, q); if (r.alliance || r.lord || this.friendly(pid, q)) return 'Un ami ou un protégé'; if (r.passage) return 'Un accord de passage vous lie'; if (s.pop < 300) return 'Trop peu d’habitants'; return this.t - (s.raz ?? -99) < 12 ? 'Pays déjà ravagé cette année' : null; },
  /** Les lieux voisins qu'une armée peut razzier, et ses chances. */
  razziaCibles(fid) {
    const f = this.forces.get(fid); if (!f || f.at == null || this.isFleet(f)) return []; const V = new Set([f.at, ...this.adj[f.at].filter((e) => e.kind === 'land').map((e) => e.to)]), pow = this.razziaForce(f.owner, this.forceUnits(f));
    return [...V].map((i) => this.sites[i]).filter((s) => s.owner && s.owner !== f.owner && s.kind !== 'pont').map((s) => ({ i: s.index, q: s.owner, why: this.razziaNon(f.owner, s), p: this.razziaChance(pow, s), butin: this.razziaButin(f.owner, s, this.forceMen(f)) }));
  },
  /** Des cavaliers valent bien mieux que des fantassins. */
  razziaForce(pid, us) { return us.reduce((a, u) => a + this.unitPower(u) * (u.cls === 'cav' ? 1.6 : u.cls === 'art' ? 0 : 0.6), 0) * (RAZZIEURS.has(pid) ? 1.3 : 0.8); },
  razziaChance(pow, s) { const d = this.unitsPower(this.garrisonUnits(s).filter((u) => u.cls !== 'ship')) * 0.5 * (1 + 0.25 * this.defDe(s)) + s.pop / 400; return clamp(pow / Math.max(1, pow + d), 0.05, 0.95); },
  razziaButin(pid, s, men) { const k = (RAZZIEURS.has(pid) ? 1 : 0.5) * Math.min(1, men / 800); return { or: Math.round((s.pop / 25 + 20 * s.lv.res) * k), viv: Math.round((s.pop / 25) * k), capt: Math.round(Math.min(600, s.pop * 0.035) * k) }; },
  /** La razzia elle-même : du butin, du bétail et des captifs, contre la haine d'un voisin et votre réputation. */
  razzier(pid, s, pow, men, notes = this.pendingNotes || [], f = null) {
    const q = s.owner, p = this.polities[pid], r = this.pair(pid, q), me = this.player, ok = this.rand() < this.razziaChance(pow, s), B = this.razziaButin(pid, s, men), moi = pid === me || q === me; s.raz = this.t;
    if (!r.war) { r.incident = { by: q, t: this.t }; if (r.truce > 0) p.rep = clamp(p.rep - 8, 0, 100); } r.rel = clamp(r.rel - (r.war ? 6 : 18), -100, 100); p.rep = clamp(p.rep - (r.war ? 1.5 : 4), 0, 100);
    for (const v of this.neighborsOf(q)) if (v !== pid && !this.atWar(v, q) && this.polities[v]?.alive) { const x = this.pair(pid, v); x.rel = clamp(x.rel - 1.5, -100, 100); }
    let n = 0; if (ok) { n = this.takePeople(s, s.culture, B.capt); const L = { or: B.or, viv: B.viv, capt: n > 0 ? [{ from: q, cult: s.culture, n }] : [] }; if (f) this.chargerButin(f, L); else this.encaisser(pid, L); s.content = Math.max(0, s.content - 10); s.food = Math.max(0, s.food - B.viv * 0.5); } else s.content = Math.max(0, s.content - 3);
    if (moi) notes.push({ type: q === me ? 'revolt' : 'battle', site: s.index, p: [pid, q], ...(pid === me ? { won: ok } : {}), text: ok ? `Razzia de ${this.polityName(pid)} à ${s.name} : ${B.or} or, ${B.viv} vivres et ${n} captifs emmenés${f && pid === me ? '. À ramener en terre amie' : ''}` : `Razzia de ${this.polityName(pid)} repoussée à ${s.name}` });
    if (!r.war && q !== me && this.rand() < 0.2 + 0.3 * clamp(this.power(q) / Math.max(1, this.power(pid)) - 0.7, 0, 1)) this.declareWar(q, pid, notes);
    return { ok, ...B, capt: n };
  },
  razzia(fid, i) {
    const f = this.forces.get(fid), s = this.sites[i], no = (reason) => ({ fait: false, reason }), c = f && this.razziaCibles(fid).find((x) => x.i === i); if (!c) return no('Hors de portée'); if (c.why) return no(c.why); const w = CAPT.repos - (this.t - (f.raz ?? -99)); if (w > 0) return no(`Vos hommes se refont : encore ${w} mois`); if (this.forceMen(f) < 200) return no('Il faut au moins 200 hommes');
    const notes = this.pendingNotes ||= [], pid = f.owner, us = this.forceUnits(f); f.raz = this.t; const R = this.razzier(pid, s, this.razziaForce(pid, us), this.forceMen(f), notes, f), perte = this.applyLosses(us, R.ok ? 0.01 : 0.06); if (this.forces.has(fid)) f.morale = clamp(f.morale + (R.ok ? 4 : -8), 0, 100);
    this.recompute(); this.emit(true); return { fait: true, ...R, perte };
  },
  /** Les cours qui vivent de la razzia en lancent parfois sur un voisin qu'elles n'aiment pas. */
  aiRazzias(notes) {
    for (const pid of RAZZIEURS) {
      if (pid === this.player || !this.polities[pid]?.alive || this.rand() > 0.03) continue; let b = null, v = 0;
      for (const s of this.sites) { if (s.owner !== pid) continue; for (const e of this.adj[s.index]) { const x = this.sites[e.to]; if (e.kind !== 'land' || !x.owner || x.owner === pid || this.razziaNon(pid, x)) continue; const r = this.pair(pid, x.owner); if (!r.war && (r.rel > -10 || r.truce > 0)) continue; const us = this.garrisonUnits(s).filter((u) => u.cls === 'cav' || u.cls === 'inf'), pow = this.razziaForce(pid, us) * 0.5, z = this.razziaChance(pow, x) * x.pop; if (us.length && z > v) { v = z; b = [x, pow, us.reduce((a, u) => a + u.men, 0) * 0.5]; } } }
      if (b) this.razzier(pid, ...b, notes);
    }
  },
  /** Pour un écran : le nom d'un groupe de captifs. */
  captNom(c) { return `${c.n.toLocaleString('fr-FR')} ${c.civ ? 'habitants' : 'soldats'} ${POLITIES[c.from] ? `(${POLITIES[c.from].short})` : ''}`; },
};
