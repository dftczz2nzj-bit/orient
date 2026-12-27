// Carrières : écoles du palais, missions de formation propres à chaque culture, parcours, chefs de faction et cabinet du renseignement (mode DEV).
import { FACT } from '../data/factions.js';
import { LURE_NAMES, JOBS, isInde } from '../data/intrigues.js';
import { POLITIES } from '../data/polities.js';
import { CHARGES } from './charges.js';
import { clamp } from './util.js';

/** Écoles : bâtiment du palais, talent, aptitudes enseignées. */
export const SCHOOLS = {
  academie: { t: 'war', ks: ['tact', 'siege', 'march'] }, cartes: { t: 'sea', ks: ['sea'] }, gouverneurs: { t: 'gov', ks: ['admin', 'build', 'order'] }, interpretes: { t: 'dip', ks: ['dip', 'cha'] }, cabinet: { t: 'intr', ks: ['intr'], dev: 1 },
};
/** Missions de formation : une seule fois par personne, selon SA culture. */
export const STAGES = {
  metropole: { c: ['eu'], name: 'Stage en métropole', m: 14, cost: 260, up: { admin: 4, dip: 3 }, text: 'bureaux de la compagnie et salons' }, chantiers: { c: ['eu'], name: 'Chantiers navals de la mer du Nord', m: 12, cost: 240, up: { sea: 5, build: 2 }, text: 'construction et navigation' },
  azhar: { c: ['ar', 'ma'], name: 'Études à Al-Azhar', m: 18, cost: 180, up: { order: 4, dip: 3, cha: 2 }, text: 'droit et éloquence au Caire' }, enderun: { c: ['ar'], name: 'École du palais d’Enderûn', m: 18, cost: 260, up: { admin: 4, tact: 3 }, text: 'la pépinière des vizirs' },
  delhi: { c: ['pe'], inde: true, name: 'Secrétariat de Delhi', m: 14, cost: 200, up: { admin: 4, dip: 3 }, text: 'comptes, lettres d’État et persan de cour' }, qom: { c: ['pe'], inde: false, name: 'Études à Qom', m: 18, cost: 180, up: { order: 4, dip: 3, cha: 2 }, text: 'droit et rhétorique' }, camp: { c: ['pe', 'hi', 'sk'], name: 'Un an au grand camp', m: 12, cost: 220, up: { march: 4, tact: 3 }, text: 'la vie des armées en campagne' },
  benares: { c: ['hi'], name: 'Études à Bénarès', m: 18, cost: 180, up: { admin: 4, order: 3 }, text: 'textes, droit et calcul' }, amritsar: { c: ['sk'], name: 'Séjour à Amritsar', m: 12, cost: 150, up: { cha: 4, order: 3 }, text: 'service et vie commune' },
  tournee: { c: ['zh'], name: 'Tournée d’inspection', m: 14, cost: 240, up: { admin: 4, build: 3 }, text: 'greniers, digues et tribunaux' }, frontiere: { c: ['zh', 'ko'], name: 'Service à la frontière', m: 12, cost: 200, up: { tact: 3, siege: 3, march: 2 }, text: 'garnisons et forteresses' },
  pekin: { c: ['ko', 'ja'], name: 'Études en Chine', m: 18, cost: 260, up: { admin: 4, dip: 3 }, text: 'administration et belles-lettres' }, nagasaki: { c: ['ja'], name: 'Études à Nagasaki', m: 14, cost: 220, up: { build: 3, sea: 3 }, text: 'livres et instruments hollandais' },
  chasse: { c: ['no'], name: 'La grande chasse', m: 6, cost: 160, up: { march: 4, tact: 3, cha: 2 }, text: 'manœuvrer des milliers de cavaliers' }, lhassa: { c: ['no', 'bu'], name: 'Séjour au monastère', m: 16, cost: 160, up: { order: 4, dip: 3 }, text: 'étude et diplomatie' },
  rizieres: { c: ['bu'], name: 'Intendance des rizières royales', m: 12, cost: 180, up: { admin: 4, build: 3 }, text: 'canaux, récoltes et corvées' }, detroits: { c: ['ma'], name: 'Un an dans les détroits', m: 12, cost: 200, up: { sea: 4, dip: 3 }, text: 'pilotage et négoce' },
  courItin: { c: ['af'], name: 'Avec la cour itinérante', m: 12, cost: 180, up: { march: 3, order: 3, cha: 2 }, text: 'gouverner en marchant' }, boutre: { c: ['af'], name: 'Une saison de mousson en mer', m: 12, cost: 180, up: { sea: 4, dip: 3 }, text: 'de Zanzibar à Mascate' },
};
const DOM = { general: 'war', amiral: 'sea', gouverneur: 'gov', ambassadeur: 'dip' }, KS = { war: ['tact', 'siege', 'march'], sea: ['sea'], gov: ['admin', 'build', 'order'], dip: ['dip'], intr: ['intr'] };
const isDev = () => typeof window !== 'undefined' && !!window.__dev;
export const AGK = { charm: 'Charme', disc: 'Discrétion', net: 'Réseau' };

export const carrieres = {
  // ---------- écoles ----------
  schoolSeats(pid, k) { return 2 * this.palaceLv(pid, k); },
  studentsOf(pid, k) { return this.courtOf(pid).filter((x) => x.stu === k && this.isIdle(x)); },
  /** Ce qui empêche d'entrer dans une école ; une école mène jusqu'à 4 + 2 par niveau, la suite s'apprend au travail. */
  canStudy(x, k) { const S = SCHOOLS[k], lv = x?.owner ? this.palaceLv(x.owner, k) : 0; if (!S || !this.isIdle(x)) return 'Il doit être libre'; if (!lv) return 'École à bâtir au palais'; if (this.life(x) && x.lvl >= x.pot) return 'Il a donné toute sa mesure'; if (S.ks.every((q) => x[q] >= 4 + 2 * lv)) return 'Il en sait autant que ses maîtres'; return x.stu !== k && this.studentsOf(x.owner, k).length >= this.schoolSeats(x.owner, k) ? 'École pleine' : null; },
  study(id, k, pid = this.player) { const x = this.gen.get(id); if (!x || x.owner !== pid) return { ok: false, reason: 'Impossible' }; if (!k || x.stu === k) { x.stu = null; this.emit(false); return { ok: true, out: 1 }; } const w = this.canStudy(x, k); if (w) return { ok: false, reason: w }; x.stu = k; this.recompute(); this.emit(false); return { ok: true }; },
  stagesOf(x) { const c = this.cultOfPerson(x); return Object.keys(STAGES).filter((k) => STAGES[k].c.includes(c) && (STAGES[k].inde ?? isInde(x.k)) === isInde(x.k)); },
  canStage(x, k) { const S = STAGES[k]; if (!S || !this.isIdle(x)) return 'Il doit être libre'; if (x.std?.includes(k)) return 'Déjà faite'; if (this.life(x) && x.lvl >= x.pot) return 'Il a donné toute sa mesure'; return this.polities[x.owner].gold < S.cost ? `Or insuffisant (${S.cost})` : null; },
  stage(id, k, pid = this.player) { const x = this.gen.get(id); if (!x || x.owner !== pid) return { ok: false, reason: 'Impossible' }; const w = this.canStage(x, k); if (w) return { ok: false, reason: w }; const S = STAGES[k]; this.polities[pid].gold -= S.cost; x.stu = null; x.rest = this.t + S.m; x.stg = k; this.emit(false); return { ok: true }; },
  /** Frais d'études du mois : 5 or par élève, plus la solde des agentes. */
  studyCost(pid) { let n = 0; for (const x of this.courtOf(pid)) if (x.stu && this.isIdle(x)) n += 5; return n + this.agents(pid).reduce((a, y) => a + this.agentPay(y), 0); },

  // ---------- parcours ----------
  /** Mois passés dans chaque métier. */
  track(x) { const o = { ...(x.trk || {}) }; for (const p in DOM) if (x.yrs?.[p]) o[DOM[p]] = (o[DOM[p]] || 0) + x.yrs[p]; return o; },
  /** mandarin : cinq ans au moins, presque toujours dans le même métier ; variés : deux ans dans trois métiers. */
  path(x) { const T = this.track(x), v = Object.entries(T).sort((a, b) => b[1] - a[1]), n = v.reduce((a, e) => a + e[1], 0); if (v.filter((e) => e[1] >= 24).length >= 3) return { k: 'varie' }; return n >= 60 && v[0][1] >= 0.75 * n ? { k: 'mandarin', d: v[0][0] } : null; },
  /** L'homme de métier progresse plus vite chez lui, le touche-à-tout un peu partout. */
  careerMul(x, k) { const p = this.path(x); return !p ? 1 : p.k === 'varie' ? 1.2 : KS[p.d].includes(k) ? 1.35 : 0.9; },
  careerForce(x, d) { const p = this.path(x); return !p ? 1 : p.k === 'varie' ? 1.08 : p.d === d ? 1.15 : 1; },

  // ---------- chefs de faction ----------
  /** Chef d'une faction : celui que vous avez désigné, sinon le plus influent. */
  facHead(pid, fam) { const p = this.polities[pid], h = p.hd?.[fam] && this.gen.get(p.hd[fam]); if (h && h.owner === pid && h.fam === fam) return h; let b = null, v = -1; for (const x of this.courtOf(pid)) if (x.fam === fam) { const i = this.influence(x); if (i > v) { v = i; b = x; } } return b; },
  setHead(fam, id, pid = this.player) { const p = this.polities[pid], x = this.gen.get(id), o = this.facHead(pid, fam); if (!x || x.owner !== pid || x.fam !== fam || o === x) return false; if (o) o.loy = clamp(o.loy - 6, 0, 100); x.loy = clamp(x.loy + 6, 0, 100); (p.hd ||= {})[fam] = id; this.emit(false); return true; },
  delegated(pid, fam) { const p = this.polities[pid]; return p.ai || !!p.dlg?.[fam]; },
  setDelegate(fam, on, pid = this.player) { (this.polities[pid].dlg ||= {})[fam] = !!on; this.emit(false); },
  /** Un chef charismatique qui dirige les carrières forme mieux les siens. */
  headMul(pid, fam) { const h = this.delegated(pid, fam) && this.facHead(pid, fam); return h ? 1 + 0.02 * h.cha : 1; },
  /** Le chef place les siens : un poste libre d'abord, sinon une école ou une mission de formation payée sur le budget de la faction. */
  headMonth(pid, fam, notes) {
    const p = this.polities[pid], me = pid === this.player, B = this.budgetOf(pid, fam), say = (x, t) => { if (me) notes.push({ type: 'gov', person: x.id, text: `${this.facHead(pid, fam).name} place les siens : ${x.name} ${t}` }); };
    for (const x of this.idleOf(pid).filter((y) => y.fam === fam)) {
      const T = Object.keys(KS).map((d) => [d, this.talent(x, d)]).sort((a, b) => b[1] - a[1]), d = T[0][0];
      if (me && T[0][1] >= 4) {   // les postes des autres royaumes sont pourvus ailleurs
        const c = this.chargesOf(pid).find((y) => !y.who && y.t === d); if (c && this.setCharge(x.id, c.k, pid).ok) { say(x, `devient ${c.title}`); continue; }
        if (d === 'gov') { const R = {}; for (const s of this.sites) if (s.owner === pid && s.kind !== 'pont' && !p.gov[s.region]?.gov) R[s.region] = (R[s.region] || 0) + s.pop; const r = Object.keys(R).sort((a, b) => R[b] - R[a])[0]; if (r != null) { this.setGovernor(pid, +r, x.id); say(x, `gouverne ${this.regions[r].name}`); continue; } }
        if (d === 'dip') { const e = this.embList(pid).find((y) => !this.ambassador(pid, y.q) && this.canPost(x, y.q).ok); if (e && this.postEnvoy(x.id, e.q).ok) { say(x, `part en ambassade : ${this.polityName(e.q)}`); continue; } }
      }
      if (x.stu && !this.canStudy(x, x.stu)) continue; x.stu = null; if (B < 1) continue;
      if (B >= 2 && p.gold > (me ? 1500 : 3000) && this.rand() < (B === 3 ? 0.12 : 0.05)) { const L = this.stagesOf(x).filter((k) => !this.canStage(x, k)); if (L.length) { const k = L.sort((a, b) => Math.max(...KS[d].map((q) => STAGES[b].up[q] || 0)) - Math.max(...KS[d].map((q) => STAGES[a].up[q] || 0)))[0]; this.stage(x.id, k, pid); say(x, `part en formation : ${STAGES[k].name}`); continue; } }
      for (const [t] of T) { const k = Object.keys(SCHOOLS).find((q) => SCHOOLS[q].t === t); if (k && !this.canStudy(x, k)) { x.stu = k; break; } }
    }
  },
  careersMonth(notes) {
    const me = this.player; for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.alive) continue; const F = new Set();
      for (const x of this.courtOf(pid)) {
        F.add(x.fam); if (x.ch) { const d = CHARGES[x.ch].t; (x.trk ||= {})[d] = (x.trk[d] || 0) + 1; }
        if (x.stg && x.rest <= this.t) { const S = STAGES[x.stg]; for (const k in S.up) this.learn(x, k, S.up[k], notes); (x.std ||= []).push(x.stg); x.stg = null; this.stgN = (this.stgN || 0) + 1; if (pid === me) notes.push({ type: 'gov', person: x.id, text: `${x.name} revient de formation : ${S.name}` }); }
        if (x.stu) { if (!this.isIdle(x) || this.canStudy(x, x.stu)) x.stu = null; else { const S = SCHOOLS[x.stu], a = (0.12 + 0.05 * this.palaceLv(pid, x.stu)) / Math.sqrt(S.ks.length); for (const k of S.ks) if (x[k] < 4 + 2 * this.palaceLv(pid, x.stu)) this.learn(x, k, a, notes); (x.trk ||= {}); this.stuN = (this.stuN || 0) + 1; } }
      }
      for (const f of F) if (this.delegated(pid, f)) this.headMonth(pid, f, notes);
    }
    this.agentsMonth(notes);
  },

  // ---------- cabinet du renseignement (DEV, joueur) ----------
  agents(pid) { return this.polities[pid].ag || []; },
  agentPay(a) { return Math.round(6 + 0.8 * (a.charm + a.disc + a.net)); },
  agentMax(pid = this.player) { return 1 + (this.holderOf(pid, 'intrigue') ? 1 : 0) + (this.palaceLv(pid, 'cabinet') > 1 ? 1 : 0); },
  /** Trois candidates, renouvelées tous les six mois. */
  agentPool() {
    const me = this.player, c = POLITIES[me].culture, w = Math.floor(this.t / 6), N = LURE_NAMES[isInde(me) ? 'in' : c] || LURE_NAMES.eu, h = (i) => { let v = (this.seed ^ (w * 7919) ^ (i * 104729)) >>> 0; v = Math.imul(v ^ (v >>> 15), 2246822507) >>> 0; return (v ^ (v >>> 13)) >>> 0; }, had = new Set(this.agents(me).map((a) => a.id));
    return [0, 1, 2].map((i) => { const r = (n) => 2 + (h(i * 10 + n) % 4); return { id: `ag_${w}_${i}`, name: N[(h(77) + i * 4) % N.length], k: me, art: `i_${isInde(me) ? 'in' : c}_${i + 1}`, face: h(50 + i), female: true, pk: 'v', fictional: true, job: JOBS[c] || 'dame de compagnie', age: 25 + (h(60 + i) % 9), charm: r(1), disc: r(2), net: r(3), ms: 0, pr: {} }; }).filter((a) => !had.has(a.id));
  },
  agentCost(a) { return 30 * (a.charm + a.disc + a.net); },
  hireAgent(id) { const p = this.polities[this.player], a = this.agentPool().find((x) => x.id === id), no = (reason) => ({ ok: false, reason }); if (!a) return no('Elle est partie'); if (this.agents(this.player).length >= this.agentMax()) return no('Équipe complète : il faut un chef du renseignement, puis un cabinet de niveau 2'); const c = this.agentCost(a); if (p.gold < c) return no(`Or insuffisant (${c})`); p.gold -= c; (p.ag ||= []).push(a); this.recompute(); this.emit(false); return { ok: true }; },
  fireAgent(id) { const p = this.polities[this.player]; p.ag = this.agents(this.player).filter((a) => a.id !== id); this.recompute(); this.emit(false); },
  agentBusy(a, pid = this.player) { return (this.polities[pid].lures || []).find((x) => x.w.ag === a.id && x.left > 0); },
  /** Protection apportée par l'équipe restée au pays, deux fois plus forte avec un chef. */
  agentGuard(pid) { const L = this.agents(pid); if (!L.length) return 0; return Math.min(0.2, L.reduce((s, a) => s + (this.agentBusy(a, pid) ? 0 : 0.006 * a.net + 0.003 * a.disc), 0) * (this.holderOf(pid, 'intrigue') ? 1 : 0.5)); },
  agentLearn(a, k, v, notes) { if (a[k] >= 10) return; const m = this.holderOf(this.player, 'intrigue'); a.pr[k] = (a.pr[k] || 0) + v * (1 + (m ? 0.06 * m.intr : 0) + 0.15 * this.palaceLv(this.player, 'cabinet')) / (1 + 0.4 * a[k]); while (a.pr[k] >= 1 && a[k] < 10) { a.pr[k] -= 1; a[k]++; notes?.push({ type: 'gov', text: `${a.name} progresse : ${AGK[k]} ${a[k]}` }); } },
  agentsMonth(notes) { const me = this.player; for (const a of this.agents(me)) if (!this.agentBusy(a)) { this.agentLearn(a, 'net', 0.1, notes); this.agentLearn(a, 'disc', 0.04, notes); } },
  /** Retour d'une affaire : la réussite donne du charme, l'échec apprend la prudence, un scandale brûle son réseau. */
  agentBack(id, win, scandal, notes) { const a = this.agents(this.player).find((x) => x.id === id); if (!a) return; if (win) { a.ms++; this.agentLearn(a, 'charm', 1.6, notes); this.agentLearn(a, 'net', 1, notes); } else { this.agentLearn(a, 'disc', scandal ? 1 : 1.6, notes); if (scandal) a.net = Math.max(1, a.net - 2); } },
};
