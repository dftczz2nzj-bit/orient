// Qualité des troupes (armement, expérience) et intégration des cultures conquises par leurs élites.
import { CLASSES } from '../data/troops.js';
import { POLITIES } from '../data/polities.js';
import { FACT, BY, facCult } from '../data/factions.js';
import { clamp } from './util.js';
import { LAWS } from './peuples.js';

export const GRADES = ['recrues', 'aguerris', 'vétérans', 'élite'], XP = [0, 1.5, 4, 8], VET = [1, 1.2, 1.45, 1.75];
export const gradeOf = (xp) => (xp >= XP[3] ? 3 : xp >= XP[2] ? 2 : xp >= XP[1] ? 1 : 0);
const POST = { gouverneur: 9, general: 9, amiral: 8, ambassadeur: 6, charge: 11, cour: 3, voyage: 3 }, INVITE_WAIT = 12;

export const elites = {
  // ---------- qualité des troupes ----------
  /** Technologie ordinaire de l'année : une troupe mieux armée que son temps vaut bien plus, une troupe dépassée bien moins. */
  eraTech() { return 1 + ((this.date.year - 1498) * 49) / 416; },
  quality(u) {
    const T = this.eraTech(), y = this.date.year; let q = (1 + 0.03 * T) * Math.pow(1.065, clamp(u.tech - T, -16, 20)) * VET[clamp(u.vet || 0, 0, 3)];
    if (u.cult === 'eu') q *= u.cls === 'ship' ? 1.1 + 0.15 * clamp((y - 1550) / 330, 0, 1) : 1.45 + 0.35 * clamp((y - 1550) / 330, 0, 1);   // peu nombreux, mais discipline et feu roulant, de plus en plus décisifs
    return q;
  },
  xpOf(u) { return (u.xp ??= XP[clamp(u.vet || 0, 0, 3)]); },
  addXp(u, v) { u.xp = Math.min(12, this.xpOf(u) + v); u.vet = gradeOf(u.xp); },
  /** Des recrues comblent les rangs : l'expérience se dilue. */
  dilute(u, add) { if (add > 0) { u.xp = this.xpOf(u) * ((u.men - add) / Math.max(1, u.men)); u.vet = gradeOf(u.xp + 0.05); } },
  /** Prix pour donner aux unités les armes du lieu. */
  equipCost(us, s) { const t = this.effTech(s); return Math.round(us.reduce((a, u) => a + Math.max(0, t - u.tech) * CLASSES[u.cls].cost * 0.07 * (u.men / u.max), 0)); },
  canRearm(us, s, pid) { if (!s || s.owner !== pid) return 'Il faut être dans une de vos places'; if (!(s.lv.urb || s.lv.def)) return 'Il faut une ville ou une forteresse'; const c = this.equipCost(us, s); if (c < 1) return 'Déjà équipées au mieux ici'; return this.polities[pid].gold < c ? `Or insuffisant (${c})` : null; },
  rearm(us, s, pid) { const w = this.canRearm(us, s, pid); if (w) return { ok: false, reason: w }; const c = this.equipCost(us, s), t = this.effTech(s); this.polities[pid].gold -= c; for (const u of us) u.tech = Math.max(u.tech, t); this.recompute(); this.emit(false); return { ok: true, cost: c }; },

  // ---------- cultures conquises ----------
  /** Cultures étrangères tenues par un royaume : { culture de faction : { n villes, share, cults } }. */
  subjects(pid) {
    if (this._sbT !== this.t || this._sbO !== this._ov) { this._sb = {}; this._sbT = this.t; this._sbO = this._ov; } if (this._sb[pid]) return this._sb[pid];
    const own = facCult(this.cultOf(pid)), out = {}; let tot = 0; for (const s of this.sites) if (s.owner === pid && s.kind === 'ville') { tot++; const c = facCult(s.culture); if (c === own) continue; const e = (out[c] ||= { n: 0, cults: {} }); e.n++; e.cults[s.culture] = (e.cults[s.culture] || 0) + 1; }
    for (const c in out) out[c].share = out[c].n / tot; for (const e of this.peoplesOf(pid)) { const c = facCult(e.c); if (c !== own && !out[c] && e.share >= 0.004) out[c] = { n: 0, cults: { [e.c]: 1 }, share: e.share }; }   // minorités sans ville à elles
    return (this._sb[pid] = out);
  },
  cultOfPerson(x) { return FACT[x.fam]?.c; },
  /** Acceptation de notre domination par une culture, de 0 à 100. */
  accept(pid, cult) { return this.polities[pid]?.elite?.[facCult(cult)] || 0; },
  /** Poids des élites d'une culture au service du royaume : postes, plus lourds sur leurs propres terres, à la mesure de leur loyauté. */
  eliteWeight(pid, c) { let v = 0; for (const x of this.courtOf(pid)) if (this.cultOfPerson(x) === c) { const p = this.postOf(x), home = p === 'gouverneur' && this.sites.some((s) => s.owner === pid && s.region === x.region && facCult(s.culture) === c); v += (POST[p] + (home ? 6 : 0)) * (0.4 + x.loy / 100) * (0.8 + 0.06 * x.lvl); } return v; },
  eliteAim(pid, c) { const S = this.subjects(pid)[c]; return S ? clamp(100 * (1 - Math.exp(-this.eliteWeight(pid, c) / (14 + 34 * S.share))) + (S.n ? 0 : 35) + LAWS[this.lawOf(pid, Object.keys(S.cults).sort((a, b) => S.cults[b] - S.cults[a])[0])].a - 5, 0, 100) : 0; },
  /** Contentement que coûte ou rapporte la culture du maître dans un lieu étranger. */
  cultMood(s) {
    if (s.qs && s.qm != null) return s.qm; const o = s.owner; if (this.cultOf(o) === s.culture) return 5; const c = facCult(s.culture), a = this.accept(o, s.culture) / 100, g = this.govOf(o, s.region); if (c === facCult(this.cultOf(o))) return -8;
    return -15 + 17 * a + (g ? (this.cultOfPerson(g) === c ? 8 : a < 0.3 ? -2 : 0) : 0);
  },
  /** Moral des soldats d'une autre culture : ils acceptent mal un chef étranger, bien mieux l'un des leurs. −1 à +1. */
  troopMood(f) {
    if (!f) return 0; const own = facCult(this.cultOf(f.owner)), g = this.generalOf(f), gc = g ? this.cultOfPerson(g) : null; let v = 0, t = 0; for (const u of this.forceUnits(f)) { t += u.men; const c = facCult(u.cult); if (c === own) continue; v += u.men * (gc === c ? 0.5 : -(1 - this.accept(f.owner, u.cult) / 100)); } return t ? v / t : 0;
  },
  /** Part de la cour tenue par des étrangers d'une même culture. */
  partyShare(pid) { const n = {}; let t = 0; for (const x of this.courtOf(pid)) { const v = this.influence(x), c = this.cultOfPerson(x); t += v; n[c] = (n[c] || 0) + v; } for (const c in n) n[c] /= t || 1; return n; },
  /** Effet sur la loyauté : un parti étranger trop puissant prend ses aises, et vos gens s'en offusquent. */
  partyAim(pid, x, sh) { const own = facCult(this.cultOf(pid)), c = this.cultOfPerson(x), other = 1 - (sh[own] || 0); if (c !== own) return -Math.max(0, (sh[c] || 0) - 0.35) * 45 + this.accept(pid, c) * 0.06 - (this.subjects(pid)[c] && this.accept(pid, c) < 20 ? 4 : 0); return -Math.max(0, other - 0.45) * 30; },
  elitesMonth(notes) {
    for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.alive) continue; const S = this.subjects(pid), E = (p.elite ||= {}); for (const c in E) if (!S[c]) { E[c] -= 1; if (E[c] <= 0) delete E[c]; }
      for (const c in S) { const a = E[c] || 0, t = this.eliteAim(pid, c), n = a + clamp((t - a) * 0.04, -0.8, 1.1); E[c] = n; if (pid === this.player) for (const k of [25, 50, 75]) if (a < k && n >= k) notes.push({ type: 'gov', text: `${this.cultName(c)} : ${k} % d’acceptation. ${k === 25 ? 'On commence à vous appeler autrement qu’« envahisseur »' : k === 50 ? 'Les élites locales défendent votre règne' : 'Votre domination ne fait presque plus débat'}` }); }
      if (p.ai) this.aiElites(pid, p, S); else this.elitesCall(pid, p, S);
    }
  },
  cultName(c) { return { eu: 'Européens', ar: 'Arabes et Ottomans', pe: 'Persans et Indo-persans', hi: 'Hindous', sk: 'Sikhs', zh: 'Chinois', ja: 'Japonais', ko: 'Coréens', no: 'Peuples des steppes', bu: 'Birmans, Siamois et Khmers', ma: 'Malais et Javanais', af: 'Africains de l’Est' }[c] || c; },
  /** Royaume d'origine donné à une recrue de cette culture (pour son nom et sa patrie). */
  homeOf(c, cults = {}) { const best = Object.keys(cults).sort((a, b) => cults[b] - cults[a])[0], L = Object.keys(POLITIES).filter((k) => facCult(POLITIES[k].culture) === c); return L.find((k) => this.polities[k]?.alive && POLITIES[k].culture === best) || L.find((k) => this.polities[k] && POLITIES[k].culture === best) || L.find((k) => POLITIES[k].culture === best) || L[0]; },
  /** Factions que l'on peut inviter : celles des cultures dont on tient au moins trois villes. */
  invitable(pid) { const S = this.subjects(pid); return Object.keys(S).filter((c) => S[c].n >= 3 && BY[c]).map((c) => ({ c, ...S[c], a: this.polities[pid].elite?.[c] || 0, facs: BY[c] })); },
  inviteFactCost(pid, fam) { const F = FACT[fam]; return Math.round((160 + 0.35 * Math.max(0, this.polities[pid].income)) * (0.7 + 0.3 * F.pay) * (F.a === 'royale' ? 1.6 : 1) / 10) * 10; },
  canInviteFact(pid, fam) {
    if (this.facBannie(pid, fam)) return 'Un traité tient cette faction à l’écart';
    const F = FACT[fam], S = F && this.subjects(pid)[F.c], p = this.polities[pid]; if (!S || S.n < 3) return 'Il faut tenir au moins trois villes de cette culture'; const w = INVITE_WAIT - (this.t - (p.inv?.[F.c] ?? -99)); if (w > 0) return `Déjà fait : encore ${w} mois`;
    if (this.courtRoom(pid) <= 0) return 'Votre cour est complète'; const c = this.inviteFactCost(pid, fam); return p.gold < c ? `Or insuffisant (${c})` : null;
  },
  /** Fait entrer n membres d'une faction étrangère à la cour. */
  welcome(pid, fam, n, out = null) {
    if (this.facPlein(pid, fam) && !this.facEntrer(fam, out || this.facFaible(pid), pid).ok) return []; const F = FACT[fam], S = this.subjects(pid)[F.c], k = this.homeOf(F.c, S?.cults), L = []; for (let i = 0; i < n && this.courtRoom(pid) > 0; i++) { const kind = F.good.some((g) => ['tact', 'siege', 'march', 'sea'].includes(g)) ? 'g' : 'v', x = this.mkPerson(k, kind, F.s === 'f' || (F.s === 'x' && this.rand() < 0.5), null, fam); x.owner = pid; x.status = 'hired'; x.loy = 58; x.seen = this.t; x.conq = 1; x.home = pid; x.lvl = Math.max(x.lvl, 2); L.push(x); }
    if (L.length) (this.polities[pid].facs ||= {})[fam] = 1;
    const p = this.polities[pid]; (p.elite ||= {})[F.c] = Math.min(100, (p.elite[F.c] || 0) + 3 * L.length); return L;
  },
  inviteFact(fam, pid = this.player, out = null) { const w = this.canInviteFact(pid, fam); if (w) return { ok: false, reason: w }; if (pid === this.player) { const E = this.facEntrer(fam, out, pid); if (!E.ok) return E; } const p = this.polities[pid]; p.gold -= this.inviteFactCost(pid, fam); (p.inv ||= {})[FACT[fam].c] = this.t; const L = this.welcome(pid, fam, 2); this.recompute(); this.emit(false); return { ok: true, names: L.map((x) => x.name) }; },
  /** De temps en temps, une faction d'un pays conquis offre d'elle-même ses services. */
  elitesCall(pid, p, S) {
    if (this.asks.length >= 2 || this.rand() > 0.035 || this.t - (p.callT ?? -99) < 14) return; const C = Object.keys(S).filter((c) => S[c].n >= 3 && BY[c]); if (!C.length) return; const c = C[Math.floor(this.rand() * C.length)], F = BY[c].filter((f) => FACT[f].a !== 'royale'), fam = F[Math.floor(this.rand() * F.length)]; p.callT = this.t;
    this.asks.push({ id: this.newId('a'), k: 'elites', t: this.t, c: 0, fam });
  },
  aiElites(pid, p, S) {
    if (this.t % 6 !== pid.charCodeAt(0) % 6) return; for (const c in S) {
      if (S[c].share > 0.2 && p.gold > 900 && p.net > 10 && this.rand() < 0.25 && (this.facPresentes(pid).length < this.facMax(pid) || S[c].share > 0.35)) { const F = BY[c].filter((f) => FACT[f].a !== 'royale'), f = F[Math.floor(this.rand() * F.length)]; if (!this.canInviteFact(pid, f)) this.inviteFact(f, pid); }
      for (const x of this.idleOf(pid)) if (this.cultOfPerson(x) === c && this.talent(x, 'gov') >= 3) { const r = [...new Set(this.sites.filter((s) => s.owner === pid && facCult(s.culture) === c).map((s) => s.region))].find((r) => !p.gov[r]?.gov); if (r != null) this.setGovernor(pid, r, x.id); }
    }
    for (const f of this.forces.values()) { if (f.owner !== pid || f.at == null || p.gold < 900) continue; const s = this.sites[f.at], us = this.forceUnits(f); if (s.owner === pid && this.equipCost(us, s) > 0 && this.equipCost(us, s) < p.gold * 0.25) this.rearm(us, s, pid); }
  },
  /** Trahison d'un gouverneur sur les terres de son peuple : une partie du pays le suit. */
  secede(x, pid, region, notes) { const c = this.cultOfPerson(x), L = this.sites.filter((s) => s.owner === pid && s.region === region && s.kind === 'ville' && facCult(s.culture) === c && this.polities[pid].capital !== s.index && this.garrisonUnits(s).length <= 1); let n = 0; for (const s of L) if (n < 4 && (this.polities[pid].nsites || 0) > 4 && this.rand() < 0.6) { this.revolt(s, notes); n++; } return n; },
};
