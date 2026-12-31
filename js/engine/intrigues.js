// Intrigues galantes (mode DEV, joueur seulement) : règles, chances et effets. Les textes sont dans data/intrigues.js.
import { POLITIES } from '../data/polities.js';
import { LURES, LURE_NAMES, LURE_KIND, JOBS, lureOf, lureCode } from '../data/intrigues.js';
import { FACT, facCult } from '../data/factions.js';
import { COVERS } from './agentes.js';
import { clamp } from './util.js';
export const LURE_MONTHS = 3, LURE_WAIT = 18;
const mix = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; return (h ^ (h >>> 13)) >>> 0; };

export const intrigues = {
  lureKind(pid = this.player) { return lureOf(pid, POLITIES[pid].culture); },
  /** Cultures où l'on peut recruter : la nôtre, puis chaque peuple présent dans nos villes. Mêmes règles pour toutes. */
  lureCults(pid = this.player) { const own = facCult(this.cultOf(pid)), L = [{ c: own, code: lureCode(pid, POLITIES[pid].culture), m: this.lureKind(pid), own: 1 }]; for (const e of this.peoplesOf(pid)) { const c = facCult(e.c); if (c === own || L.some((x) => x.c === c)) continue; L.push({ c, code: lureCode('', c), m: lureOf('', c), share: e.share }); } return L; },
  /** Trois femmes par culture du royaume, six s'il n'y en a qu'une. */
  lureN3(C) { return C.length > 1 ? 3 : 6; },
  /** Femmes engagées pour partir chez q : trois par culture du royaume (six s'il n'y en a qu'une), et notre équipe. Chacune connaît l'intrigue de SA culture ; la liste change tous les six mois. */
  lureList(q) {
    const me = this.player, w = Math.floor(this.t / 6), h = mix(`${this.seed}|${q}|${w}`), at = (a, i) => a[0] + (mix(`${h}|${i}`) % (a[1] - a[0] + 1)), C = this.lureCults(me), tie = (c) => c === facCult(this.cultOf(q));
    const make = (z, i, j) => { const L = LURES[z.m], N = LURE_NAMES[z.code] || LURE_NAMES[z.c] || LURE_NAMES.eu, [kind, k, A, B] = LURE_KIND[i % 3], u = 10 * j + i; return { id: `lure_${q}_${w}_${u}`, name: N[(mix(`${h}|n${z.c}`) + i) % N.length], k: me, c: z.c, code: z.code, m: z.m, tie: tie(z.c), art: `i_${z.code}_${(i % 3) + 1}`, face: mix(`${h}|v${j}`) + Math.floor(i / 3), female: true, pk: 'v', fictional: true, kind, job: JOBS[z.c] || L.job, age: 26 + (i % 3) * 4 + (mix(`${h}|a${u}`) % 3), charm: at(A, u), calm: at(B, 9 + u), cost: Math.round((L.cost * k) / 10) * 10 }; };
    const team = this.agents(me).filter((a) => !this.agentFree(a, q)).map((a) => { const m = a.m || this.lureKind(me), c = a.c || C[0].c; return { id: a.id, name: a.name, k: a.k, c, code: a.code || C[0].code, m, tie: tie(c), art: a.art, face: a.face, female: true, pk: 'v', fictional: true, job: a.cov ? COVERS[a.cov.k].name.toLowerCase() : a.job, age: this.agentAge(a), charm: a.charm, net: a.net, ag: a.id, kind: 'De votre équipe', calm: a.disc, cost: Math.round(LURES[m].cost * 0.4 / 10) * 10 }; });
    return [...team, ...C.flatMap((z, j) => Array.from({ length: this.lureN3(C) }, (_, i) => make(z, i, j)))];
  },
  lureJob(q, pid = this.player) { return (this.polities[pid].lures || []).find((x) => x.q === q && x.left > 0); },
  /** La personne visée chez q, ou null s'il n'y a personne à piéger. */
  lureMark(q, m = this.lureKind()) {
    const best = (L, d) => L.sort((a, b) => this.talent(b, d) - this.talent(a, d))[0] || null, C = this.courtOf(q).filter((x) => !x.female && FACT[x.fam]?.a !== 'royale');   // jamais le souverain ni sa famille
    if (m === 'vizir') return best(C.filter((x) => !x.at), 'gov'); if (m === 'oiran' || m === 'banquet') return this.generalsOf(q).find((x) => C.includes(x)) || null; if (m === 'gouverneur') return best(C.filter((x) => x.region != null), 'gov') || best(C.filter((x) => !x.at), 'gov');
    if (m === 'souper') { const E = this.envoysOf(q).filter((x) => !x.female); return E.find((x) => x.at === this.player) || E[0] || null; } return m === 'beaute' ? this.courtOf(q)[0] || null : { id: 'cour' };
  },
  lureOdds(q, w, pid = this.player) { return clamp(0.3 + 0.05 * w.charm + (w.net ? 0.015 * w.net : 0) + (w.ag ? this.agentEdge(w.ag, q) : 0) + LURES[w.m || this.lureKind(pid)].p + (w.tie ? 0.08 : 0) + this.nv(pid, 'secret') / 100 - 0.6 * this.courtGuard(q) - this.nv(q, 'guard') / 100, 0.08, 0.9); },
  canLure(q, w, pid = this.player) {
    const P = this.polities, m = w.m || this.lureKind(); if (!P[q]?.alive || q === pid) return 'Impossible'; if (this.lureJob(q, pid)) return 'Une intrigue est déjà en cours chez eux'; const l = LURE_WAIT - (this.t - (this.pair(pid, q).lureT ?? -99)); if (l > 0) return `Ils sont sur leurs gardes : encore ${l} mois`;
    if (!this.lureMark(q, m)) return { souper: 'Il n’a aucun ambassadeur en poste', gouverneur: 'Personne à séduire', oiran: 'Aucun général à ruiner', banquet: 'Aucun général à attirer' }[m] || 'Personne à piéger pour l’instant'; if (m === 'gouverneur' && this.courtRoom(pid) <= 0) return 'Votre cour est complète'; return P[pid].gold < w.cost ? `Or insuffisant (${w.cost})` : null;
  },
  startLure(q, i, pid = this.player) {
    const w = this.lureList(q)[i], why = w ? this.canLure(q, w, pid) : 'Elle est partie'; if (why) return { ok: false, reason: why }; const p = this.polities[pid]; p.gold -= w.cost; (p.lures ||= []).push({ q, m: w.m || this.lureKind(pid), w, left: LURE_MONTHS, odds: this.lureOdds(q, w, pid) }); this.pair(pid, q).lureT = this.t; this.emit(false); return { ok: true };
  },
  lureMonth(notes) {
    const me = this.player, p = this.polities[me]; if (!p?.lures?.length) return; const done = []; p.lures = p.lures.filter((x) => { if (!this.polities[x.q]?.alive) return false; if (--x.left > 0) return true; done.push(x); return false; }); for (const x of done) { const n = this.lureN || 0, r = p.rep; this.runLure(x, notes); if (x.w.ag) { const win = (this.lureN || 0) > n; if (win && x.m === 'banquet') this.agentLeave(x.w.ag); else this.agentBack(x.w.ag, win, p.rep < r, notes, x.q); } }
  },
  runLure(x, notes) {
    const me = this.player, { q, m, w } = x, P = this.polities, pr = this.pair(me, q), N = this.polityName(q), mark = this.lureMark(q, m), cu = w.code || lureCode(me, POLITIES[me].culture), say = (text, ev) => notes.push({ type: 'diplo', p: [me, q], text, ...(ev ? { ev } : {}) }), rel = (d) => { pr.rel = clamp(pr.rel + d, -100, 100); };
    if (!mark || (m === 'gouverneur' && this.courtRoom(me) <= 0)) { P[me].gold += Math.round(w.cost / 2); say(`${w.name} revient de chez ${N} : plus personne à piéger. Elle rend la moitié de sa paie`); return; }
    if (this.rand() < x.odds) {
      this.lureN = (this.lureN || 0) + 1;
      if (m === 'vizir') { this.vacate(mark, 12); mark.loy = Math.max(0, mark.loy - 25); say(`${mark.name} est surpris avec ${w.name} : disgracié, il perd son poste chez ${N}`, `g_${cu}`); }
      else if (m === 'poesie') { pr.eyes = { by: me, end: this.t + 18 }; say(`Au matin, ${w.name} sait tout : trésor et armées de ${N} vous sont connus pendant 18 mois`, `g_${cu}`); }
      else if (m === 'decret') { rel(10); pr.edict = { by: me, end: this.t + 36 }; say(`${w.name} obtient un décret de ${N} : vos routes y rapportent 15 % de plus pendant trois ans`, `g_${cu}`); }
      else if (m === 'troupe') { rel(20); pr.eyes = { by: me, end: this.t + 9 }; say(`La soirée de ${w.name} enchante ${N} : relation +20, et elle vous écrit pendant 9 mois`, `g_${cu}`); }
      else if (m === 'beaute') { for (const y of this.courtOf(q)) y.loy = Math.max(0, y.loy - 12); const c = this.sites[this.capitalOf(q)]; if (c) c.content = Math.max(0, c.content - 12); say(`Le souverain de ${N} ne quitte plus ${w.name} : sa cour gronde et sa capitale aussi`, `g_${cu}`); }
      else if (m === 'oiran') { mark.loy = Math.max(0, mark.loy - 30); mark.known = this.t; say(`${mark.name}, général de ${N}, se ruine pour ${w.name} : sa loyauté s’effondre`, `g_${cu}`); }
      else if (m === 'banquet') { this.farewell(mark, 'entraîné dans la rivière', notes); this.vacate(mark); mark.owner = null; mark.status = 'dead'; say(`${w.name} entraîne ${mark.name}, général de ${N}, du haut de la falaise. On chante déjà leur histoire`, `g_${cu}`); }
      else if (m === 'gouverneur') { this.vacate(mark, 2); mark.owner = me; this.rallie(mark, me); mark.loy = 55; mark.watch = mark.known = null; mark.seen = this.t; say(`${mark.name} quitte ${N} pour suivre ${w.name} : il rejoint votre cour`, `g_${cu}`); }
      else { const h = mark.at; pr.eyes = { by: me, end: this.t + 18 }; mark.job = null; if (h && h !== me) { const r = this.pair(q, h); r.rel = clamp(r.rel - 15, -100, 100); } say(`${mark.name}, ambassadeur de ${N}, a trop parlé à ${w.name} : ses secrets sont à vous pendant 18 mois${h && h !== me ? `, et ${this.polityName(h)} s’en offusque` : ''}`, `g_${cu}`); }
      if (m !== 'banquet' && !w.ag && this.rand() < 0.1) say(`${w.name} ne reviendra pas : elle a trouvé mieux que votre or`); this.recompute(); return;
    }
    const r = this.rand();
    const ag = w.ag && this.agentOf(w.ag); if (ag ? r > this.exposure(ag, q) : r < 0.2 + 0.07 * w.calm) { say(`${w.name} échoue chez ${N}, et repart sans éveiller les soupçons`); return; }
    if (this.rand() < 0.35) { const g = Math.min(Math.max(0, Math.floor(P[me].gold)), Math.round(w.cost * 1.5)); P[me].gold -= g; say(`${w.name} échoue chez ${N} et menace de tout raconter : son silence vous coûte ${g} or`, 'g_chantage'); return; }
    if (!pr.war) { rel(-15); pr.spy = { by: me, t: this.t }; } P[me].rep = clamp(P[me].rep - 4, 0, 100); say(`Scandale chez ${N} : ${w.name} avoue pour qui elle travaille. Relation −15, réputation −4`, 'g_scandale');
  },
};
