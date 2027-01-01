// Quartiers des villes : un par culture présente, avec sa part des habitants, sa prospérité, son humeur. Mêmes règles pour tous les peuples.
// s.qs = [{ c culture, n part (0 à 1), p prospérité (0 à 100), m humeur (0 à 100), t arrivée, d mois de la déportation subie }], du plus grand au plus petit.
import { POLITIES } from '../data/polities.js';
import { NETS } from '../data/reseaux.js';
import { NATIVE2 } from '../data/owners2.js';
import { facCult } from '../data/factions.js';
import { CULTURES } from '../data/cultures.js';
import { clamp } from './util.js';

/** Statut d'un peuple, pour tout le royaume ou pour une ville : [nom, effet sur l'impôt, sur la prospérité, sur l'humeur, sur l'acceptation, texte]. */
export const LAWS = {
  accueil: { name: 'Exemptés', tax: 0.5, p: 6, m: 10, a: 20, text: 'impôt réduit de moitié : ils viennent s’installer' },
  charte: { name: 'Protégés', tax: 0.9, p: 9, m: 7, a: 25, text: 'commerce libre et accès aux charges, impôt −10 %' },
  egal: { name: 'Égaux', tax: 1, p: 0, m: 0, a: 5, text: 'la loi commune' },
  lourd: { name: 'Surtaxés', tax: 1.3, p: -12, m: -16, a: -25, text: 'impôt +30 % tout de suite, puis ils s’appauvrissent et s’en vont' },
};
export const PROS = [[28, 'misérable'], [50, 'modeste'], [72, 'aisé'], [101, 'opulent']];
export const prosLv = (p) => PROS.findIndex(([m]) => p < m) + 1;
export const LAW_WAIT = 12, DEPORT_WAIT = 24, SETTLE_MIN = 100, SETTLE_MAX = 400, GAP = 30;
const NEUTRAL = 50, MIN = 0.02, FLIP = 60, LAWK = Object.keys(LAWS);
const low = (c) => CULTURES[c].name.toLowerCase();

export const APPEL = { n: 100, eu: 600, or: 300, mois: 6 };   // colons appelés d'un coup ; or, pour un Européen et pour les autres ; attente
export const peuples = {
  // ---------- lectures ----------
  shareOf(s, c) { return s.qs ? s.qs.find((q) => q.c === c)?.n || 0 : s.culture === c ? 1 : 0; },
  quarter(s, c) { return s.qs?.find((q) => q.c === c) || null; },
  cityPros(s) { return s.qs ? s.qs.reduce((a, q) => a + q.n * q.p, 0) : 50; },
  lawOf(pid, c, s = null) { return s?.law?.[c] || this.polities[pid]?.law?.[c] || 'egal'; },
  /** Ce que la richesse et le statut des quartiers changent à l'impôt de la ville : 1 pour une ville moyenne. */
  prosMul(s) { if (!s.qs || !s.owner) return 1; let v = 0; for (const q of s.qs) v += q.n * LAWS[this.lawOf(s.owner, q.c, s)].tax * (1 + (q.p - NEUTRAL) / 150); return v; },

  // ---------- naissance ----------
  /** Villes les plus proches, puis ports les plus proches pour un port : là où l'on part s'installer. */
  nearV(i) {
    const C = (this._near ||= {}); if (C[i]) return C[i]; const s = this.sites[i], d = (x) => Math.hypot(x.x - s.x, x.y - s.y), V = this.sites.filter((x) => x.kind === 'ville' && x !== s).map((x) => [d(x), x]).sort((a, b) => a[0] - b[0]);
    const L = V.slice(0, 7), P = s.coastal ? V.filter(([, x]) => x.coastal).slice(0, 8) : []; return (C[i] = [...new Set([...L, ...P].map(([, x]) => x.index))]);
  },
  netCult(k) { if (k === 'juifs' || k === 'armeniens') return null; const C = (this._nc ||= {}); return (C[k] ||= this.sites.find((s) => s.name === NETS[k].ports[0][0])?.culture || null); },
  /** Quartiers de départ : le peuple de la ville, ses voisins, ses maîtres et les marchands qui y vivent. */
  seedQuarters(s) {
    const W = {}, add = (c, v) => { if (c && c !== s.culture) W[c] = Math.max(W[c] || 0, v); }, n0 = POLITIES[NATIVE2[s.id]]?.culture, nat = n0 && n0 !== 'eu' ? n0 : s.culture === 'eu' ? this.nearV(s.index).map((i) => this.sites[i].culture).find((c) => c !== 'eu') : null;
    if (nat) add(nat, s.culture === 'eu' ? 0.45 : 0.1); if (s.owner) add(this.cultOf(s.owner), this.cultOf(s.owner) === 'eu' ? 0.06 : 0.1);
    let k = 0; for (const i of this.nearV(s.index).slice(0, 5)) { const c = this.sites[i].culture; if (c !== s.culture && c !== 'eu' && k < 2 && !W[c]) { add(c, 0.07); k++; } }
    for (const n in NETS) if (this.nets?.[n]?.com[s.index]) add(this.netCult(n), 0.03 * this.nets[n].com[s.index]);
    const T = Object.values(W).reduce((a, v) => a + v, 0), f = T > 0.45 ? 0.45 / T : 1, L = Object.entries(W).map(([c, n]) => ({ c, n: n * f, p: 50, m: 55, t: -240 })); s.qs = [{ c: s.culture, n: 1 - T * f, p: 50, m: 55, t: -999 }, ...L].filter((q) => q.n >= MIN); this.tidy(s);
  },
  initPeuples() {
    for (const s of this.sites) if (s.kind === 'ville' && !s.qs) { this.seedQuarters(s); s._new = 1; } this.peuplesCtx();
    for (const s of this.sites) if (s._new) { delete s._new; for (const q of s.qs) q.p = clamp(this.prosAim(s, q) + 10, 5, 95); this.moods(s); }
  },
  /** Parts recalées à 1, quartiers minuscules fondus dans les autres. */
  tidy(s) { let t = 0; s.qs = s.qs.filter((q) => q.n > 0.004); if (!s.qs.length) s.qs = [{ c: s.culture, n: 1, p: 40, m: 50, t: this.t }]; for (const q of s.qs) t += q.n; for (const q of s.qs) q.n = Math.round((q.n / t) * 1e4) / 1e4; s.qs.sort((a, b) => b.n - a.n); },

  // ---------- mouvements d'habitants ----------
  /** men habitants de culture c arrivent. forced : déportés. */
  addPeople(s, c, men, forced = false) {
    if (!(men > 0)) return; if (!s.qs) { s.pop += Math.round(men); return; } const P = Math.max(1, s.pop), T = P + men; let q = this.quarter(s, c); for (const x of s.qs) x.n *= P / T;
    if (!q) { q = { c, n: 0, p: clamp(this.cityPros(s) - 15, 8, 60), m: 50, t: this.t }; s.qs.push(q); } else { const old = q.n * T; q.p = (q.p * old + Math.min(q.p, 35) * men) / (old + men); if (men > old) q.t = this.t; }
    q.n += men / T; if (forced) { q.d = this.t; q.p = Math.min(q.p, 18); } s.pop = Math.round(T); this.tidy(s);
  },
  /** Retire jusqu'à men habitants de culture c (sinon de tous) ; renvoie le nombre parti. */
  takePeople(s, c, men) {
    if (!s.qs) { const k = Math.min(men, Math.max(0, s.pop - 20)); s.pop -= Math.round(k); return k; } const q = this.quarter(s, c); if (!q) return 0; const k = Math.min(men, q.n * s.pop, Math.max(0, s.pop - 20)); if (k <= 0) return 0; const P = s.pop, T = P - k; q.n -= k / P; for (const x of s.qs) x.n *= P / T; s.pop = Math.round(T); this.tidy(s); return k;
  },
  /** men habitants pris dans tous les quartiers partent vers une autre ville. */
  movePeople(from, to, men) { if (!from.qs || !to.qs) return; for (const q of [...from.qs]) { const k = q.n * men; if (k >= 1) this.addPeople(to, q.c, k); } },
  /** Fuite devant la guerre : vers la ville du même royaume la plus proche, sinon vers une ville sans siège. */
  flee(s, men, was) {
    const L = this.nearV(s.index).map((i) => this.sites[i]).filter((x) => x.owner && !x.siege && x.pop > 60), to = L.find((x) => x.owner === was) || L.find((x) => x.owner !== s.owner) || L[0]; men = Math.min(men, s.pop * 0.3); if (!to || men < 15) return null;
    this.movePeople(s, to, men); s.pop = Math.max(20, Math.round(s.pop - men)); this.exN = (this.exN || 0) + Math.round(men); return to;
  },

  // ---------- prospérité ----------
  /** Ce qui sert à tout le mois : routes entre villes, guerres, savoir de chaque culture. */
  peuplesCtx() {
    const S = this.sites, L = (this._lk = {}), W = (this._wc = {}), T = {}; for (const p of Object.values(this.polities)) if (p.alive) { for (const r of p.routes || []) if (!r.stop && !r.mk && S[r.a] && S[r.b]) for (const [a, b] of [[r.a, r.b], [r.b, r.a]]) { const o = (L[a] ||= {}), c = S[b].culture; o[c] = (o[c] || 0) + (r.g || r.v || 1); } const c = this.cultOf(p.id); (T[c] ||= []).push(this.natTech(p.id)); }
    for (const pr of this.pairs.values()) if (pr.war) for (const [a, b] of [[pr.a, pr.b], [pr.b, pr.a]]) (W[a] ||= new Set()).add(this.cultOf(b)); this._ct = {}; for (const c in T) this._ct[c] = Math.max(...T[c]);
  },
  /** Ce qui est commun à toute la ville, sur 100 : richesse, commerce, vivres, contentement, moins les malheurs. Le gain venu de la prospérité n'y compte pas, pour éviter l'emballement. */
  prosParts(s) {
    const h = Math.max(0.5, s.pop / 200), bonus = s.lv.urb > 0 ? 1.1 * h * (this.prosMul(s) - 1) : 0, com = ((this.traffic?.get(s.index) || 0) + (this.seaTr?.get(s.index) || 0)) / h, L = [];
    L.push(['Richesse de la ville', 30 * clamp((s.gold - bonus) / h / 4.5, 0, 1)], ['Commerce de passage', 25 * clamp(Math.sqrt(com) / 4.5, 0, 1)], ['Réserves de vivres', 15 * clamp(s.food / (s.pop / 130 || 1) / 8, 0, 1)], ['Contentement', 20 * clamp((s.content - 20) / 80, 0, 1)], ['Port et lieux de culte', 5 * clamp(s.lv.rel + s.lv.port, 0, 4) / 4]);
    const lv = this.quartLv(s.index); if (lv) L.push(['Quartier marchand', 1.5 * lv]); if (s.siege) L.push(['Siège', -25]); if (s.pillaged > 0) L.push(['Pillage', -15]); if (this.isDry(s)) L.push(['Disette', -10]); return L;
  },
  /** Ce qui est propre à un quartier : [raison, points]. */
  quarterParts(s, q) {
    const o = s.owner, L = [], add = (n, v) => { if (Math.abs(v) >= 0.5) L.push([n, v]); }; if (!o) return L; const court = this.cultOf(o), own = facCult(court) === facCult(q.c), a = this.accept(o, q.c), law = this.lawOf(o, q.c, s), gov = this.govOf(o, s.region), age = this.t - q.t;
    if (this.regle >= 2 && this.mar) add('Marchandises au marché', 22 * (this.servi(s.region, prosLv(q.p) - 1) - 0.55)); add(own ? 'Peuple de la cour' : a >= 50 ? 'Bien acceptés' : 'Mal acceptés', q.c === court ? 5 : own ? 2 : -10 + 0.2 * a); add(LAWS[law].name, LAWS[law].p); add('Liens avec leur pays', Math.min(10, 2.2 * Math.sqrt(q.c === s.culture ? 0 : this._lk?.[s.index]?.[q.c] || 0)));
    if (!own && this._wc?.[o]?.has(q.c)) add('Guerre contre leur pays', -5); if (age >= 0 && age < 120) add('Arrivés depuis peu', -5 * (1 - age / 120)); if (q.d != null && this.t - q.d < 180) add('Déportés', -18 * (1 - (this.t - q.d) / 180));
    if (s.lv.rel > 0 && (s.relC || s.culture) === q.c) add('Leur lieu de culte', 3); if (gov && this.cultOfPerson(gov) === facCult(q.c)) add('Gouverneur des leurs', 4); if (s.food < 0 || this.isDry(s)) add('La faim frappe les pauvres', q.p < 45 ? -10 : -2); if (q.pro > this.t) add('Protection étrangère', 6); return L;
  },
  prosAim(s, q, base = this.prosParts(s).reduce((a, x) => a + x[1], 0)) { return clamp(this.quarterParts(s, q).reduce((a, x) => a + x[1], base), 2, 98); },

  // ---------- humeur ----------
  /** Ce que pense un quartier de son maître ; même échelle que le contentement. */
  quarterMood(s, q, top) {
    const o = s.owner, court = this.cultOf(o), c = facCult(q.c), a = this.accept(o, q.c) / 100, g = this.govOf(o, s.region), dep = this.polities[o].dep?.[q.c]; let v = q.c === court ? 5 : c === facCult(court) ? -4 : -15 + 17 * a + (g ? (this.cultOfPerson(g) === c ? 8 : a < 0.3 ? -2 : 0) : 0);
    v += LAWS[this.lawOf(o, q.c, s)].m + (q.p - NEUTRAL) * 0.12; if (top - q.p > GAP) v -= Math.min(10, 3 + (top - q.p - GAP) * 0.35); if (s.relC && s.relC !== q.c) v -= 3; if (dep != null && this.t - dep < 60) v -= 12 * (1 - (this.t - dep) / 60); if (s.col != null && this.t - s.col < 24 && q.c !== s.colC) v -= 5; return v + this.streetMood(s, q);
  },
  moods(s) { if (!s.owner) { for (const q of s.qs) q.m = Math.round(s.content); return; } const top = Math.max(...s.qs.filter((q) => q.n >= 0.05).map((q) => q.p)), M = s.qs.map((q) => this.quarterMood(s, q, top)), avg = M.reduce((a, v, i) => a + v * s.qs[i].n, 0); s.qm = Math.round(avg * 10) / 10; s.qs.forEach((q, i) => { q.m = Math.round(clamp(s.content + (M[i] - avg) * 1.4, 0, 100)); }); },
  /** Garnison qu'il faut contre les quartiers qui n'acceptent pas leur maître. */
  hostile(s) { const c = facCult(this.cultOf(s.owner)); if (!s.qs) return c !== facCult(s.culture) ? 6 * (1 - this.accept(s.owner, s.culture) / 100) : 0; let v = 0; for (const q of s.qs) if (facCult(q.c) !== c) v += q.n * 6 * (1 - this.accept(s.owner, q.c) / 100) * (this.lawOf(s.owner, q.c, s) === 'lourd' ? 1.4 : 1); return v; },

  // ---------- mois ----------
  peuplesMonth(notes) {
    this.peuplesCtx(); const me = this.player, S = this.sites;
    for (const s of S) {
      if (s.kind !== 'ville' || !s.qs) continue; const base = this.prosParts(s).reduce((a, x) => a + x[1], 0);
      for (const q of s.qs) { q.p = Math.round(clamp(q.p + clamp((this.prosAim(s, q, base) - q.p) * 0.05, -2, 1.2), 0, 100) * 100) / 100; q.n *= 1 + (q.p - 50) * 0.00002 * (s.food < 0 ? 0 : 1) - (s.food < 0 ? 0.015 * (q.p < 45 ? 0.6 : -0.3) : 0); }
      this.tidy(s); this.moods(s); if (s.owner) { this.blendCity(s, notes); this.quarterRiot(s, notes); if (this.t % 6 === s.index % 6) this.migrate(s, notes); }
    }
    for (const [pid, p] of Object.entries(this.polities)) if (p.alive) { this.poolMonth(pid, p); if (p.law) this.lawTalk(pid, p); if (p.ai && this.t % 12 === (pid.charCodeAt(0) + pid.charCodeAt(1)) % 12) this.aiPeuples(pid, p, notes); }
    if (this.t % 3 === 1 && this.asks.length < 2 && this.rand() < 0.14) this.peupleAsk(me);
  },
  /** Une majorité nouvelle, installée depuis cinq ans, donne sa culture à la ville. Les petites communautés anciennes et heureuses se mêlent peu à peu aux autres. */
  blendCity(s, notes) {
    const A = s.qs[0]; if (A.c !== s.culture && A.n > 0.5) { s.cm = (s.cm || 0) + 1; if (s.cm >= FLIP) { const old = s.culture; s.culture = A.c; s.cm = 0; this._ov++; this.dirty = true; this.flipN = (this.flipN || 0) + 1; if (s.owner === this.player) notes.push({ type: 'gov', site: s.index, p: [s.owner], text: `${s.name} change de visage : la ville devient ${low(A.c)}, elle qui était ${low(old)}` }); } } else s.cm = 0;
    if (s.qs.length > 1) for (const q of s.qs.slice(1)) if (q.n < 0.2 && this.t - q.t > 240 && q.m >= 55 && A.m >= 50) { const k = q.n * 0.0012; q.n -= k; A.n += k; }
  },
  /** Un quartier écrasé, trop peu surveillé, finit par se soulever sans entraîner toute la ville. */
  quarterRiot(s, notes) {
    for (const q of s.qs) { if (q.n < 0.12 || q.m >= 22 || s.content < 20) continue; if (this.orderPts(s) >= 4 + (s.pop / 1000) * 3 * q.n || this.rand() > 0.025) continue; const g = Math.round(Math.min(this.polities[s.owner].gold * 0.05, s.pop / 60 + 15)); this.polities[s.owner].gold -= g; q.p = Math.max(3, q.p - 10); s.content = Math.max(0, s.content - 6); this.riotN = (this.riotN || 0) + 1; if (s.owner === this.player) notes.push({ type: 'unrest', site: s.index, p: [s.owner], text: `Émeute à ${s.name} : le quartier des ${this.cultName(q.c)} se soulève (${g} or perdus)` }); return; }
  },
  /** On part pour vivre mieux : vers le quartier des siens, une ville plus prospère ou un pays qui exempte d'impôt. */
  migrate(s, notes) {
    if (s.siege || s.pop < 120) return; for (const q of [...s.qs]) {
      const from = q.p + (q.m - 50) * 0.4, law = this.lawOf(s.owner, q.c, s); let b = null, v = law === 'lourd' ? 8 : 15; if (from > 62) continue;
      for (const i of this.nearV(s.index)) { const x = this.sites[i]; if (!x.owner || x.siege || x.popCap || !x.qs || (x.owner !== s.owner && this.atWar(s.owner, x.owner))) continue; const k = this.quarter(x, q.c), l = this.lawOf(x.owner, q.c, x), to = (k ? k.p + 5 : this.cityPros(x) - 14) + (l === 'accueil' ? 14 : l === 'charte' ? 6 : l === 'lourd' ? -20 : 0) - (x.owner !== s.owner ? 10 : 0); if (to - from > v) { v = to - from; b = x; } }
      if (!b) continue; const men = Math.min(q.n * s.pop * 0.012, 120) * Math.min(1, v / 40); if (men < 4) continue; const first = !this.quarter(b, q.c), k = this.takePeople(s, q.c, men); if (k < 1) continue; this.addPeople(b, q.c, k); this.migN = (this.migN || 0) + Math.round(k);
      if (first && b.owner === this.player && this.shareOf(b, q.c) >= MIN) notes.push({ type: 'gov', site: b.index, p: [b.owner], text: `Un quartier naît à ${b.name} : des familles arrivent de ${s.name} (${this.cultName(q.c)})` });
      else if (law === 'lourd' && s.owner === this.player && men > 20) notes.push({ type: 'gov', site: s.index, p: [s.owner], text: `Des familles accablées d’impôts quittent ${s.name} pour ${b.name}` });
    }
  },

  // ---------- statut des peuples ----------
  canLaw(c, k, pid = this.player, i = null) { if (!LAWS[k]) return 'Impossible'; const s = i != null ? this.sites[i] : null; if (s && s.owner !== pid) return 'Cette ville n’est pas à vous'; if (this.lawOf(pid, c, s) === k && (!s || s.law?.[c])) return 'Déjà en vigueur'; const p = this.polities[pid], w = LAW_WAIT - (this.t - ((s ? s.lawT : p.lawT)?.[c] ?? -99)); return w > 0 ? `Décidé récemment : encore ${w} mois` : null; },
  setLaw(c, k, pid = this.player, i = null) {
    const w = this.canLaw(c, k, pid, i); if (w) return { ok: false, reason: w }; const o = i != null ? this.sites[i] : this.polities[pid]; (o.law ||= {})[c] = k; if (k === 'egal' && i == null) delete o.law[c]; (o.lawT ||= {})[c] = this.t; this.recompute(); this.emit(false); return { ok: true };
  },
  /** Fin de l'exception : la ville suit de nouveau la loi du royaume. */
  dropLaw(c, i, pid = this.player) { const s = this.sites[i]; if (s?.owner !== pid || !s.law?.[c]) return false; delete s.law[c]; this.recompute(); this.emit(false); return true; },
  /** Un royaume voit d'un mauvais œil que l'on écrase les siens, et d'un bon œil qu'on les protège. */
  lawTalk(pid, p) { for (const c in p.law) { const v = p.law[c] === 'lourd' ? -0.4 : 0.12; for (const q of this.neighborsOf(pid)) if (this.polities[q]?.alive && this.cultOf(q) === c) { const r = this.pair(pid, q); if (v < 0 || r.rel < 40) r.rel = clamp(r.rel + v, -100, 100); } } },

  // ---------- colons ----------
  /** Volontaires au départ : ils viennent des quartiers prospères de la cour ; pour l'Europe, la richesse des comptoirs les attire de la métropole. */
  poolGain(pid) { const c = this.cultOf(pid), eu = c === 'eu'; let v = 0; for (const s of this.sites) if (s.owner === pid && s.qs) { const q = this.quarter(s, c); if (q) v += eu ? 0.7 * clamp((q.p - 35) / 30, 0, 1.6) * (s.lv.port > 0 ? 1.5 : 1) : q.n * s.pop * 0.0002 * clamp((q.p - 35) / 30, 0, 1.5); } if (eu) { let n = 0; for (const s of this.sites) if (s.owner === pid && !s.qs && s.culture === c && s.lv.res > 0) n++; v += Math.min(5, 0.2 * n); } return v; },   // et les enfants des villages de colons
  /** Faire venir des colons contre de l'or : de la métropole pour les Européens, de ses propres villes pour les autres. */
  appelPlan(pid = this.player) {
    const p = this.polities[pid], eu = this.cultOf(pid) === 'eu' && POLITIES[pid].culture === 'eu', P = { n: APPEL.n, cost: eu ? APPEL.eu : APPEL.or, eu }, no = (reason) => ({ ...P, ok: false, reason }), w = APPEL.mois - (this.t - (p.colT ?? -99));
    if (eu && !this.metroLevel(pid)) return no('En autonomie, la métropole n’envoie plus personne'); if (w > 0) return no(`Un appel vient d’être lancé : encore ${w} mois`); if ((p.col || 0) + P.n > this.poolMax(pid)) return no('Assez de volontaires attendent déjà');
    if (!eu && this.viviers(pid).reduce((a, x) => a + x[1], 0) < P.n) return no('Vos villes n’ont pas assez d’habitants de votre peuple'); return p.gold < P.cost ? no(`Or insuffisant (${P.cost})`) : { ...P, ok: true };
  },
  viviers(pid) { const c = this.cultOf(pid); return this.sites.filter((s) => s.owner === pid && s.qs && !s.siege).map((s) => [s, 0.05 * this.shareOf(s, c) * s.pop]).sort((a, b) => b[1] - a[1]); },
  appeler(pid = this.player) {
    const P = this.appelPlan(pid); if (!P.ok) return P; const p = this.polities[pid]; p.gold -= P.cost; p.colT = this.t; let k = P.n; if (!P.eu) { k = 0; for (const [s, n] of this.viviers(pid)) { if (k >= P.n) break; k += this.takePeople(s, this.cultOf(pid), Math.min(n, P.n - k)); } }
    p.col = (p.col || 0) + k; this.recompute(); this.emit(false); return { ...P, n: Math.round(k) };
  },
  poolMax(pid) { return 500 + 15 * Math.min(60, this.polities[pid].nsites || 0) + (this.cultOf(pid) === 'eu' ? 500 : 0); },
  poolMonth(pid, p) { p.col = Math.min(this.poolMax(pid), (p.col || 0) + this.poolGain(pid)); },
  settleSize(pid = this.player) { return Math.floor(Math.min(SETTLE_MAX, this.polities[pid].col || 0) / 50) * 50; },
  settleCost(n) { return Math.round((n * 0.9) / 10) * 10; },
  canSettle(i, pid = this.player) { const s = this.sites[i], n = this.settleSize(pid); if (s?.owner !== pid || s.kind !== 'ville') return 'Il faut une ville à vous'; if (s.siege) return 'Ville assiégée'; if (n < SETTLE_MIN) return `Il faut ${SETTLE_MIN} volontaires (${Math.floor(this.polities[pid].col || 0)} pour l’instant)`; if (this.polities[pid].gold < this.settleCost(n)) return `Or insuffisant (${this.settleCost(n)})`; const w = 12 - (this.t - (s.col ?? -99)); return w > 0 ? `Des colons viennent d’arriver : encore ${w} mois` : null; },
  /** Envoie des colons volontaires dans une de ses villes : son peuple y grandit, les autres s'en inquiètent deux ans. */
  settle(i, pid = this.player) {
    const w = this.canSettle(i, pid); if (w) return { ok: false, reason: w }; const p = this.polities[pid], s = this.sites[i], c = this.cultOf(pid); let n = this.settleSize(pid); p.gold -= this.settleCost(n); p.col -= n;
    if (c !== 'eu') { const L = this.sites.filter((x) => x.owner === pid && x !== s && x.qs && this.shareOf(x, c) * x.pop > 200).sort((a, b) => this.shareOf(b, c) * b.pop - this.shareOf(a, c) * a.pop); let k = 0; for (const x of L) { if (k >= n) break; k += this.takePeople(x, c, Math.min(n - k, this.shareOf(x, c) * x.pop * 0.1)); } n = k; }
    this.addPeople(s, c, n); s.col = this.t; s.colC = c; this.setN = (this.setN || 0) + 1; this.recompute(); this.emit(true); return { ok: true, n: Math.round(n) };
  },

  // ---------- déportation : toujours plus coûteuse que ce qu'elle rapporte ----------
  deportPlan(i, c, pid = this.player) {
    const s = this.sites[i], q = s?.qs && this.quarter(s, c); if (!q || s.owner !== pid) return null; const men = Math.round(q.n * s.pop * 0.5), to = this.nearV(i).map((k) => this.sites[k]).filter((x) => x.owner === pid && !x.siege && x.kind === 'ville')[0] || null; return { men, to, lost: Math.round(men * 0.25), cost: Math.round((200 + men * 0.8) / 10) * 10 };
  },
  canDeport(i, c, pid = this.player) { const P = this.deportPlan(i, c, pid); if (!P || P.men < 30) return 'Quartier trop petit'; if (!P.to) return 'Aucune ville à vous où les conduire'; const p = this.polities[pid], w = DEPORT_WAIT - (this.t - (p.depT ?? -99)); return w > 0 ? `Le royaume est encore sous le choc : ${w} mois` : p.gold < P.cost ? `Or insuffisant (${P.cost})` : null; },
  deport(i, c, pid = this.player, notes = this.pendingNotes || []) {
    const w = this.canDeport(i, c, pid); if (w) return { ok: false, reason: w }; const P = this.deportPlan(i, c, pid), s = this.sites[i], p = this.polities[pid], f = facCult(c), own = facCult(this.cultOf(pid)); p.gold -= P.cost; p.depT = this.t; (p.dep ||= {})[c] = this.t; p.rep = clamp(p.rep - 12, 0, 100);
    const k = this.takePeople(s, c, P.men); this.addPeople(P.to, c, k * 0.75, true); for (const q of s.qs) q.p = Math.max(5, q.p - 10); s.content = Math.max(0, s.content - 15); P.to.content = Math.max(0, P.to.content - 6);
    for (const e in (p.elite ||= {})) p.elite[e] = Math.max(0, p.elite[e] - (e === f ? 25 : 8)); for (const x of this.sites) if (x.owner === pid && x !== s && this.shareOf(x, c) > 0.1) x.content = Math.max(0, x.content - 6 * this.shareOf(x, c));
    for (const x of this.courtOf(pid)) x.loy = clamp(x.loy - (this.cultOfPerson(x) === f && f !== own ? 20 : 2), 0, 100); for (const q of Object.keys(this.polities)) if (q !== pid && this.polities[q].alive && facCult(this.cultOf(q)) === f) { const r = this.pair(pid, q); r.rel = clamp(r.rel - 15, -100, 100); } for (const n in NETS) if (this.netIn(n, pid)) this.shiftOp(n, pid, this.netCult(n) === c ? -25 : -6);
    if (pid === this.player) notes.push({ type: 'unrest', site: i, p: [pid], text: `Exode : ${Math.round(k)} habitants de ${s.name} conduits de force vers ${P.to.name}, ${Math.round(k * 0.25)} n’arrivent jamais` }); this.recompute(); this.emit(true); return { ok: true, men: Math.round(k), to: P.to.name };
  },

  // ---------- audiences ----------
  /** Un des vôtres demande justice pour son peuple quand les siens vivent mal. */
  peupleAsk(pid) {
    const N = {}; for (const s of this.sites) if (s.owner === pid && s.qs) for (const q of s.qs) if (q.n >= 0.05) { const e = (N[q.c] ||= { v: 0, n: 0 }), k = q.n * s.pop; e.v += k * q.p; e.n += k; } const x = this.courtOf(pid).filter((y) => y.owner === pid).map((y) => [y, Object.keys(N).filter((c) => facCult(c) === this.cultOfPerson(y) && (this.lawOf(pid, c) === 'lourd' || N[c].v / N[c].n < 36))[0]]).filter(([, c]) => c); if (!x.length || this.t - (this.askLast.peuple ?? -99) < 24) return;
    const [y, c] = x[Math.floor(this.rand() * x.length)]; this.askLast.peuple = this.t; this.asks.push({ id: this.newId('a'), k: 'peuple', t: this.t, c: this.askCost(1), x: y.id, cu: c });
  },
  /** Quartier d'une ville visé par un malheur : tiré au sort selon sa taille, ou le plus pauvre. */
  pickQuarter(s, poor = false) { if (!s.qs) return s.culture; if (poor) return [...s.qs].filter((q) => q.n >= 0.08).sort((a, b) => a.p - b.p)[0]?.c || s.culture; let r = this.rand(); for (const q of s.qs) if ((r -= q.n) <= 0) return q.c; return s.qs[0].c; },
  /** Bilan par peuple du royaume : habitants, part, prospérité et humeur moyennes, villes. */
  peoplesOf(pid) {
    const N = {}; let T = 0; for (const s of this.sites) if (s.owner === pid && s.qs) for (const q of s.qs) { const k = q.n * s.pop, e = (N[q.c] ||= { c: q.c, pop: 0, p: 0, m: 0, n: 0, best: null }); e.pop += k; e.p += k * q.p; e.m += k * q.m; T += k; if (q.n >= 0.05) e.n++; if (!e.best || k > e.best[0]) e.best = [k, s.index]; }
    return Object.values(N).map((e) => ({ ...e, share: e.pop / (T || 1), p: e.p / e.pop, m: e.m / e.pop })).filter((e) => e.share >= 0.004).sort((a, b) => b.pop - a.pop);
  },

  // ---------- ordinateur ----------
  aiPeuples(pid, p, notes) {
    const L = this.peoplesOf(pid), c0 = this.cultOf(pid); for (const e of L) { if (e.c === c0 || e.share < 0.05) continue; const k = this.lawOf(pid, e.c), w = e.m < 38 ? 'charte' : p.net < -5 && p.gold < 200 && e.m > 55 && this.rand() < 0.5 ? 'lourd' : k === 'lourd' && p.net > 0 ? 'egal' : k; if (w !== k) this.setLaw(e.c, w, pid); }
    if (this.settleSize(pid) >= 200 && p.gold > 900 && p.net > 0) { const s = this.sites.filter((x) => x.owner === pid && x.qs && !this.canSettle(x.index, pid) && x.pop > 200).map((x) => [this.shareOf(x, c0), x]).filter(([v]) => v < 0.4).sort((a, b) => (b[1].lv.port - a[1].lv.port) * (c0 === 'eu' ? 1 : 0) || a[0] - b[0])[0]; if (s) this.settle(s[1].index, pid); }
  },
  quarterStats() { let n = 0, k = 0, p = 0, t = 0, m = 0; const L = [0, 0, 0, 0]; for (const s of this.sites) if (s.qs && s.owner) { k++; for (const q of s.qs) { n++; p += q.p * q.n * s.pop; m += this.prosMul(s) * q.n * s.pop; t += q.n * s.pop; L[prosLv(q.p) - 1]++; } } return `quartiers/ville ${(n / k).toFixed(2)} prospérité ${(p / t).toFixed(1)} impôt× ${(m / t).toFixed(3)} niveaux ${L.join('/')} migrants ${this.migN || 0} exode ${this.exN || 0} villes changées ${this.flipN || 0} émeutes ${this.riotN || 0} colons ${this.setN || 0}`; },
};
