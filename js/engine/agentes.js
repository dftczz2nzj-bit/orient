// Cabinet du renseignement (mode DEV, joueur seulement) : agentes recrutées, leur spécialité, couverture, renommée, salon à l'étranger, mentorat et retraite.
import { FACT, facCult } from '../data/factions.js';
import { LURE_NAMES, JOBS, LURES } from '../data/intrigues.js';
import { clamp } from './util.js';

export const AGK = { charm: 'Charme', disc: 'Discrétion', net: 'Réseau' };
/** Spécialités, au niveau 5. k : aptitude maîtresse ; m : mission réservée. */
export const AGSPEC = {
  sed: { name: 'Séductrice', k: 'charm', text: 'intrigues galantes +8 %, charme appris moitié plus vite', m: { name: 'Rallier un dignitaire', cost: 260, p: -0.08, text: 'un ministre ou un gouverneur peu loyal rejoint votre cour' } },
  esp: { name: 'Espionne', k: 'disc', text: 'moitié moins souvent découverte, discrétion apprise moitié plus vite', m: { name: 'Copier les archives', cost: 200, p: 0, text: 'trésor et armées visibles deux ans, et des savoirs pour votre capitale' } },
  res: { name: 'Maîtresse de réseau', k: 'net', text: 'salons moitié plus utiles, réseau appris moitié plus vite', m: { name: 'Faire courir des rumeurs', cost: 180, p: 0.05, text: 'loyauté de sa cour −8, et brouille avec son meilleur ami' } },
};
/** Couvertures : elles s'ancrent dans un seul pays, de 0 à 100. */
export const COVERS = { poete: { name: 'Poétesse', text: 'réussite plus facile' }, marchande: { name: 'Marchande', text: 'son salon ne coûte rien et rapporte un peu' }, musicienne: { name: 'Musicienne', text: 'moins souvent découverte' } };
export const AG_SPEC = 5, SALON_COST = 300, SALON_PAY = 25, AG_MONTHS = 3, FAME_KNOWN = 6;
const no = (reason) => ({ ok: false, reason });

export const agentes = {
  // ---------- équipe ----------
  agents(pid) { return this.polities[pid].ag || []; },
  agentOf(id) { return this.agents(this.player).find((a) => a.id === id); },
  agentPay(a) { return Math.round(6 + 0.8 * (a.charm + a.disc + a.net)) + (a.sal && a.cov?.k !== 'marchande' ? SALON_PAY : 0); },
  agentMax(pid = this.player) { return 1 + (this.holderOf(pid, 'intrigue') ? 1 : 0) + (this.palaceLv(pid, 'cabinet') > 1 ? 1 : 0); },
  agentLvl(a) { return Math.round((a.charm + a.disc + a.net) / 3); },
  agentAge(a) { return a.age + (a.t0 == null ? 0 : Math.floor((this.t - a.t0) / 12)); },
  /** Candidates, renouvelées tous les six mois : trois par culture du royaume, six s'il n'y en a qu'une. */
  agentPool() {
    const me = this.player, w = Math.floor(this.t / 6), h = (i) => { let v = (this.seed ^ (w * 7919) ^ (i * 104729)) >>> 0; v = Math.imul(v ^ (v >>> 15), 2246822507) >>> 0; return (v ^ (v >>> 13)) >>> 0; }, had = new Set([...this.agents(me).map((a) => a.id), ...(this.polities[me].agGone || [])]), C = this.lureCults(me), K = this.lureN3(C), L = C.flatMap((z) => Array(K).fill(z));
    return L.map((z, i) => { const n3 = i % K, j = (i - n3) / K, r = (n) => 2 + (h(i * 10 + n) % 4), N = LURE_NAMES[z.code] || LURE_NAMES[z.c] || LURE_NAMES.eu; return { id: `ag_${w}_${z.own ? '' : z.c}${i}`, name: N[(h(77 + j) + n3) % N.length], k: me, c: z.c, code: z.code, m: z.m, art: `i_${z.code}_${(n3 % 3) + 1}`, face: h(1050 + j) + Math.floor(n3 / 3), female: true, pk: 'v', fictional: true, job: JOBS[z.c] || LURES[z.m].job || 'dame de compagnie', age: 25 + (h(2060 + i) % 9), charm: r(1), disc: r(2), net: r(3), ms: 0, fame: 0, pr: {} }; }).filter((a) => !had.has(a.id));
  },
  agentCost(a) { return 30 * (a.charm + a.disc + a.net); },
  hireAgent(id) { const p = this.polities[this.player], a = this.agentPool().find((x) => x.id === id); if (!a) return no('Elle est partie'); if (this.agents(this.player).length >= this.agentMax()) return no('Équipe complète : il faut un chef du renseignement, puis un cabinet de niveau 2'); const c = this.agentCost(a); if (p.gold < c) return no(`Or insuffisant (${c})`); p.gold -= c; a.t0 = this.t; (p.ag ||= []).push(a); this.recompute(); this.emit(false); return { ok: true }; },
  /** Quitte l'équipe ; son élève et son salon prennent fin avec elle. */
  agentLeave(id) { const p = this.polities[this.player]; p.ag = this.agents(this.player).filter((a) => a.id !== id); for (const a of p.ag) if (a.men === id) a.men = null; (p.agGone ||= []).push(id); if (p.agGone.length > 12) p.agGone.shift(); },
  fireAgent(id) { const a = this.agentOf(id); if (!a || this.agentBusy(a)) return false; this.agentLeave(id); this.recompute(); this.emit(false); return true; },
  /** Affaire en cours : { q, left }, ou rien. */
  agentBusy(a, pid = this.player) { return (this.polities[pid].lures || []).find((x) => x.w.ag === a.id && x.left > 0) || a.mis || null; },
  agentHome(a, pid = this.player) { return !this.agentBusy(a, pid) && !a.sal; },
  /** Peut-elle agir chez q ? Une mentore ne part pas, un salon la retient dans son pays. */
  agentFree(a, q) { return this.agentBusy(a) ? 'Déjà en mission' : a.men ? 'Elle forme une élève' : a.sal && a.sal.q !== q ? 'Son salon la retient ailleurs' : null; },
  /** Protection apportée par l'équipe restée au pays, deux fois plus forte avec un chef. */
  agentGuard(pid) { const L = this.agents(pid); if (!L.length) return 0; return Math.min(0.2, L.reduce((s, a) => s + (this.agentHome(a, pid) ? 0.006 * a.net + 0.003 * a.disc : 0), 0) * (this.holderOf(pid, 'intrigue') ? 1 : 0.5)); },
  agentLearn(a, k, v, notes) {
    if (a[k] >= 10) return; const me = this.player, m = this.holderOf(me, 'intrigue'), pf = this.polities[me].prof && this.palaceLv(me, 'cabinet') ? 0.3 : 0; if (a.spec && AGSPEC[a.spec].k === k) v *= 1.5;
    a.pr[k] = (a.pr[k] || 0) + v * (1 + (m ? 0.06 * m.intr : 0) + 0.15 * this.palaceLv(me, 'cabinet') + pf) / (1 + 0.4 * a[k]); const old = this.agentLvl(a);
    while (a.pr[k] >= 1 && a[k] < 10) { a.pr[k] -= 1; a[k]++; notes?.push({ type: 'gov', text: `${a.name} progresse : ${AGK[k]} ${a[k]}` }); }
    if (old < AG_SPEC && this.agentLvl(a) >= AG_SPEC && !a.spec) notes?.push({ type: 'gov', text: `${a.name} est assez aguerrie pour choisir une spécialité (onglet Cour)` });
  },
  setSpec(id, s) { const a = this.agentOf(id); if (!a || !AGSPEC[s] || a.spec) return no('Impossible'); if (this.agentLvl(a) < AG_SPEC) return no(`Il faut le niveau ${AG_SPEC}`); a.spec = s; this.emit(false); return { ok: true }; },

  // ---------- couverture et renommée ----------
  /** Changer de métier d'emprunt oblige à tout recommencer. */
  setCover(id, k) { const a = this.agentOf(id); if (!a || !COVERS[k] || a.cov?.k === k) return false; if (this.agentBusy(a)) return false; a.cov = { k, q: a.sal?.q || null, x: 0 }; this.recompute(); this.emit(false); return true; },
  /** Solidité de sa couverture chez q, de 0 à 1. */
  coverIn(a, q) { return a?.cov && a.cov.q === q ? a.cov.x / 100 : 0; },
  /** La couverture ne s'ancre que dans un pays à la fois. */
  coverGrow(a, q, n) { if (!a.cov) return; if (a.cov.q !== q) { a.cov.q = q; a.cov.x = 0; } a.cov.x = Math.min(100, a.cov.x + n); },
  addFame(a, n, notes) { const old = a.fame || 0; a.fame = clamp(old + n, 0, 10); if (old < FAME_KNOWN && a.fame >= FAME_KNOWN) notes?.push({ type: 'gov', text: `On parle trop de ${a.name} : laissez-la se faire oublier au pays` }); },
  /** Ce que son métier ajoute à ses chances chez q : couverture, salon, spécialité, renommée. */
  agentEdge(id, q) { const a = this.agentOf(id); if (!a) return 0; return this.coverIn(a, q) * (a.cov?.k === 'poete' ? 0.15 : 0.08) + (a.sal?.q === q ? 0.06 * (a.spec === 'res' ? 1.5 : 1) : 0) + (a.spec === 'sed' ? 0.08 : 0) + 0.012 * (a.fame || 0) + (a.c && a.c === facCult(this.cultOf(q)) ? 0.05 : 0); },
  /** Part des échecs qui tournent au scandale : la renommée la trahit, la discrétion et la couverture la protègent. */
  exposure(a, q) { return clamp(0.55 - 0.04 * a.disc + 0.045 * (a.fame || 0) - this.coverIn(a, q) * (a.cov?.k === 'musicienne' ? 0.25 : 0.15), 0.05, 0.9) * (a.spec === 'esp' ? 0.5 : 1); },

  // ---------- mission de spécialité ----------
  specTarget(q) { return this.talentSort(this.courtOf(q).filter((x) => x.loy < 72 && !x.at && !x.force && FACT[x.fam]?.a !== 'royale')); },
  talentSort(L) { return L.sort((a, b) => a.loy - b.loy || this.talent(b, 'gov') - this.talent(a, 'gov'))[0] || null; },
  specOdds(a, q) { const S = AGSPEC[a.spec]; return clamp(0.3 + 0.05 * a[S.k] + S.m.p + this.agentEdge(a.id, q) - (a.spec === 'sed' ? 0.08 : 0) + this.nv(this.player, 'secret') / 100 - 0.6 * this.courtGuard(q) - this.nv(q, 'guard') / 100, 0.08, 0.9); },
  canSpec(id, q) {
    const a = this.agentOf(id), me = this.player; if (!a?.spec || q === me || !this.polities[q]?.alive) return 'Impossible'; const w = this.agentFree(a, q); if (w) return w; const l = 12 - (this.t - (this.pair(me, q).specT ?? -99)); if (l > 0) return `Ils sont sur leurs gardes : encore ${l} mois`;
    if (a.spec === 'sed') { if (this.courtRoom(me) <= 0) return 'Votre cour est complète'; if (!this.specTarget(q)) return 'Tous ses dignitaires lui sont fidèles'; } const c = AGSPEC[a.spec].m.cost; return this.polities[me].gold < c ? `Or insuffisant (${c})` : null;
  },
  startSpec(id, q) { const w = this.canSpec(id, q); if (w) return no(w); const a = this.agentOf(id); this.polities[this.player].gold -= AGSPEC[a.spec].m.cost; a.mis = { q, left: AG_MONTHS, odds: this.specOdds(a, q) }; this.pair(this.player, q).specT = this.t; this.recompute(); this.emit(false); return { ok: true }; },
  runSpec(a, notes) {
    const me = this.player, { q, odds } = a.mis, P = this.polities, pr = this.pair(me, q), N = this.polityName(q), say = (text) => notes.push({ type: 'diplo', p: [me, q], text }); a.mis = null; const mark = a.spec === 'sed' ? this.specTarget(q) : null;
    if (a.spec === 'sed' && (!mark || this.courtRoom(me) <= 0)) { say(`${a.name} revient de chez ${N} sans avoir trouvé personne à rallier`); return; }
    if (this.rand() < odds) {
      if (a.spec === 'sed') { this.vacate(mark, 2); mark.owner = me; this.rallie(mark, me); mark.loy = 55; mark.watch = mark.known = null; mark.stu = mark.stg = null; mark.seen = this.t; say(`${a.name} convainc ${mark.name} de quitter ${N} : il rejoint votre cour`); }
      else if (a.spec === 'esp') { pr.eyes = { by: me, end: this.t + 24 }; const c = this.sites[this.capitalOf(me)], n = this.natTech(q) > this.natTech(me) ? 120 : 50; if (c) c.techPts += n; say(`${a.name} copie les archives de ${N} : trésor et armées visibles deux ans, et des savoirs pour votre capitale`); }
      else { for (const y of this.courtOf(q)) y.loy = Math.max(0, y.loy - 8); const o = this.bestFriend(q, me); if (o) { const r = this.pair(q, o); r.rel = clamp(r.rel - 15, -100, 100); } say(`Les rumeurs de ${a.name} divisent la cour de ${N}${o ? ` et la brouillent avec ${this.polityName(o)}` : ''}`); }
      this.agentBack(a.id, true, false, notes, q); return;
    }
    const bad = this.rand() < this.exposure(a, q); if (bad) this.agentScandal(a, q, notes); else say(`${a.name} échoue chez ${N}, sans éveiller les soupçons`); this.agentBack(a.id, false, bad, notes, q);
  },
  agentScandal(a, q, notes) { const me = this.player, pr = this.pair(me, q); if (!pr.war) { pr.rel = clamp(pr.rel - 15, -100, 100); pr.spy = { by: me, t: this.t }; } this.polities[me].rep = clamp(this.polities[me].rep - 3, 0, 100); notes.push({ type: 'diplo', p: [me, q], text: `${a.name} est démasquée chez ${this.polityName(q)} : relation −15, réputation −3`, ev: 'g_scandale' }); },
  /** Retour d'une affaire : la réussite donne charme, réseau et renommée ; l'échec apprend la prudence ; un scandale détruit couverture, salon et une part du réseau. */
  agentBack(id, win, scandal, notes, q) {
    const a = this.agentOf(id); if (!a) return; if (win) { a.ms++; this.agentLearn(a, 'charm', 1.6, notes); this.agentLearn(a, 'net', 1, notes); this.addFame(a, 1.2, notes); if (q) this.coverGrow(a, q, 15); return; }
    this.agentLearn(a, 'disc', scandal ? 1 : 1.6, notes); if (scandal) { a.net = Math.max(1, a.net - 2); a.sal = null; if (a.cov) { a.cov.x = 0; a.cov.q = null; } this.addFame(a, 2.5, notes); }
  },

  // ---------- salon ----------
  canSalon(id, q) { const a = this.agentOf(id), me = this.player; if (!a || q === me || !this.polities[q]?.alive || this.capitalOf(q) == null) return 'Impossible'; const w = this.agentFree(a, q); if (w) return w; if (a.sal) return 'Son salon est déjà ouvert ici'; if (this.agents(me).some((b) => b.sal?.q === q)) return 'Une des vôtres y tient déjà salon'; if (this.atWar(me, q)) return 'En guerre'; if (!a.cov) return 'Donnez-lui d’abord une couverture (onglet Cour)'; return this.polities[me].gold < SALON_COST ? `Or insuffisant (${SALON_COST})` : null; },
  openSalon(id, q) { const w = this.canSalon(id, q); if (w) return no(w); const a = this.agentOf(id); this.polities[this.player].gold -= SALON_COST; a.sal = { q, t: this.t }; this.coverGrow(a, q, 0); this.recompute(); this.emit(false); return { ok: true }; },
  closeSalon(id) { const a = this.agentOf(id); if (!a?.sal || this.agentBusy(a)) return false; a.sal = null; this.recompute(); this.emit(false); return true; },
  /** Risque mensuel que le salon soit découvert. */
  salonRisk(a) { const q = a.sal.q; return clamp(0.012 + 0.05 * this.courtGuard(q) + this.nv(q, 'guard') / 2000, 0.005, 0.06) * this.exposure(a, q) * 1.6 * (this.atWar(this.player, q) ? 2.5 : 1); },
  /** Un salon chez q aide aussi votre ambassadeur dans ses missions secrètes. */
  salonHelp(pid, q) { if (pid !== this.player) return 0; const a = this.agents(pid).find((x) => x.sal?.q === q); return a ? (0.03 + 0.006 * a.net) * (a.spec === 'res' ? 1.5 : 1) : 0; },
  salonMonth(a, notes) {
    const me = this.player, q = a.sal.q, k = a.spec === 'res' ? 1.5 : 1; if (!this.polities[q]?.alive) { a.sal = null; notes.push({ type: 'gov', text: `${a.name} ferme son salon : le pays n’existe plus` }); return; }
    if (this.rand() < this.salonRisk(a)) { this.agentScandal(a, q, notes); this.agentBack(a.id, false, true, notes, q); return; }
    this.agentLearn(a, 'net', 0.3 * k, notes); this.agentLearn(a, 'charm', 0.08, notes); this.coverGrow(a, q, 3); this.addFame(a, 0.04, notes); if (a.cov?.k === 'marchande') this.polities[me].gold += 10 + a.net * 2;
    if (this.t - a.sal.t >= 3) { const pr = this.pair(me, q); if (!(pr.eyes?.by === me && pr.eyes.end > this.t + 2)) pr.eyes = { by: me, end: this.t + 2 }; }
  },

  // ---------- mentorat ----------
  pupilsFor(a) { return this.agents(this.player).filter((b) => b !== a && !b.men && this.agentLvl(b) < this.agentLvl(a) && !this.agents(this.player).some((c) => c !== a && c.men === b.id)); },
  setPupil(id, to) { const a = this.agentOf(id); if (!a) return no('Impossible'); if (!to) { a.men = null; this.emit(false); return { ok: true }; } if (!this.agentHome(a)) return no('Elle doit être au pays'); if (!this.pupilsFor(a).some((b) => b.id === to)) return no('Il lui faut une élève moins aguerrie'); a.men = to; this.emit(false); return { ok: true }; },

  // ---------- retraite ----------
  canRetire(a) { return this.agentBusy(a) || a.sal ? 'Elle doit être au pays' : this.agentAge(a) >= 40 || a.ms >= 5 || this.agentLvl(a) >= 7 ? null : 'Il faut 40 ans, cinq réussites ou le niveau 7'; },
  /** Elle quitte le terrain : chef du renseignement (elle entre à la cour) ou professeure au Cabinet noir. */
  retireAgent(id, as) {
    const me = this.player, p = this.polities[me], a = this.agentOf(id), w = a ? this.canRetire(a) : 'Impossible'; if (w) return no(w);
    if (as === 'prof') { if (!this.palaceLv(me, 'cabinet')) return no('Cabinet noir à bâtir au palais'); if (p.prof) return no(`${p.prof.name} y enseigne déjà`); p.prof = { name: a.name, t: this.t, art: a.art, face: a.face }; }
    else {
      if (this.courtRoom(me) <= 0) return no('Votre cour est complète'); const c = a.c || facCult(this.cultOf(me)), F = Object.values(FACT).find((f) => f.c === c && f.a === 'courtisane' && f.s !== 'm'), x = this.mkPerson(me, 'v', true, me, F?.id || null);
      x.name = a.name; x.trait = 'Ancienne agente du renseignement'; x.lvl = clamp(this.agentLvl(a), 2, 9); x.intr = clamp(Math.round((a.disc + a.net) / 2) + 1, 1, 10); x.cha = clamp(a.charm, 1, 10); x.dip = Math.max(x.dip, Math.round(a.charm * 0.6)); x.loy = 80; delete x.pot; x.born = null; this.life(x); x.born = this.t - this.agentAge(a) * 12; x.pot = Math.max(x.pot, x.lvl); x.seen = this.t;
      if (!this.holderOf(me, 'intrigue')) { (p.ch ||= {}).intrigue = x.id; x.ch = 'intrigue'; x.since = this.t; }
    }
    this.agentLeave(id); this.recompute(); this.emit(false); return { ok: true };
  },

  // ---------- mois ----------
  agentsMonth(notes) {
    const me = this.player; for (const a of [...this.agents(me)]) { a.t0 ??= this.t;
      if (a.mis) { if (!this.polities[a.mis.q]?.alive) a.mis = null; else if (--a.mis.left <= 0) this.runSpec(a, notes); continue; } if (this.agentBusy(a)) continue;
      if (a.sal) { this.salonMonth(a, notes); continue; }
      a.fame = Math.max(0, (a.fame || 0) - 0.2); this.agentLearn(a, 'net', 0.1, notes); this.agentLearn(a, 'disc', 0.04, notes);
      if (a.men) { const b = this.agentOf(a.men); if (!b || this.agentLvl(b) >= this.agentLvl(a)) { a.men = null; if (b) notes.push({ type: 'gov', text: `${b.name} n’a plus rien à apprendre de ${a.name}` }); } else if (this.agentHome(b)) for (const k in AGK) if (a[k] > b[k]) this.agentLearn(b, k, 0.16, notes); }
    }
  },
};
