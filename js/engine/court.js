// La cour : un seul vivier de personnages, issus de factions propres à chaque civilisation (js/data/factions.js), qui deviennent généraux, amiraux, gouverneurs ou ambassadeurs, et progressent au poste qu'ils occupent.
import { POLITIES } from '../data/polities.js';
import { GENERALS, GOVERNORS, fictional } from '../data/people.js';
import { HIST } from '../data/familles.js';
import { FACT, BY, facCult, facNom } from '../data/factions.js';
import { RESOURCES } from '../data/resources.js';
import { mulberry, clamp } from './util.js';

import { CHARGES } from './charges.js';
export const SKILLS = { tact: 'Tactique', siege: 'Siège', march: 'Marche', cha: 'Charisme', sea: 'Mer', admin: 'Administration', build: 'Construction', order: 'Ordre public', dip: 'Diplomatie', intr: 'Intrigue' };
/** Les cinq grands talents, moyennes des aptitudes. */
export const TALENTS = { war: ['Guerre', ['tact', 'tact', 'siege', 'march']], sea: ['Mer', ['sea']], gov: ['Gestion', ['admin', 'admin', 'build', 'order']], dip: ['Diplomatie', ['dip']], intr: ['Intrigue', ['intr']] };
export const COUR0 = 15, PREM = 60;   // gens à la cour du joueur au départ ; mois où ils patientent sans solde
export const famName = (x) => facNom(x.fam, x.owner || x.k);
const WOMEN = new Set(['Rani Lakshmibai', 'Tarabai', 'Ahilyabai Holkar', 'Rani Durgavati', 'Chand Bibi', 'Malahayati', 'Cut Nyak Dhien', 'Taytu Betul']), OWNFAC = { Malahayati: 'ma_inong', 'Cut Nyak Dhien': 'ma_inong', 'Taytu Betul': 'af_itegues', 'Barberousse': 'ar_rais', 'Akechi Mitsuhide': 'ja_ronin' };
// Européens historiques dont le métier seul ne dit pas la faction
for (const [f, L] of Object.entries({ eu_epee: 'Miguel López de Legazpi,Martim Afonso de Sousa,Nuno da Cunha,Luís de Ataíde,Cristóvão da Gama,Robert Clive,Eyre Coote,Gerard Lake,Hugh Gough,Herbert Kitchener,Charles Napier', eu_fortune: 'Colin Campbell,John Malcolm,Alexeï Kouropatkine', eu_compagnies: 'Warren Hastings,Mountstuart Elphinstone,Antonio van Diemen,Joan Maetsuycker,Gustaaf Willem van Imhoff', eu_macons: 'Gómez Pérez Dasmariñas,Mikhaïl Speranski', eu_freres: 'Yermak,Erofeï Khabarov,Vassili Poïarkov' })) for (const n of L.split(',')) OWNFAC[n] = f;
/** Quand une civilisation n'a pas de faction de ce type, la plus proche. */
const ELSE = { eunuque: 'lettres', bourgeois: 'lettres', courtisane: 'royale', marin: 'aventurier', aventurier: 'militaire', lettres: 'religieux', noblesse: 'militaire', marchand: 'lettres', religieux: 'lettres', royale: 'noblesse', militaire: 'noblesse' };
const WARLIKE = new Set(['militaire', 'noblesse', 'marin', 'aventurier']);
export const REST = 2, REWARD_WAIT = 6;
const hsh = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const TRAIT = [[/amiral|marin\b|mers?\b|naval|pirate|corsair|flotte|navigat|océan/i, 'marin'], [/eunuque/i, 'eunuque'], [/marchand|commer|négoc|compagnie/i, 'marchand'], [/empereur|imp[ée]ratrice|roi\b|reine|sultan|shah|émir|\bkhan\b|maharaja|\braja|régent|prince|nizam|nawab|shogun|unificateur|souverain|calife|négus/i, 'royale'], [/sangha|moine|prêtre|temple|dalaï|imam|saint|guru|jésuite|lama\b|évêque|soufi|foi\b/i, 'religieux'], [/administrat|lettré|mandarin|juriste|lois|réform|vizir|ministre|sage|savant|équitable|chancelier/i, 'lettres'], [/bâtisseur|trésorier|ingénieur|rail|canal/i, 'bourgeois'], [/aventurier|exilé|mercenaire|renégat|rebelle/i, 'aventurier']];

const FACT_C = (g, pid) => facCult(g.cultOf(pid));
export const court = {
  // ---------- création ----------
  /** Complète un personnage venu des listes de généraux ou de gouverneurs : famille et aptitudes manquantes, toujours les mêmes pour une même personne. */
  complete(x, pk) {
    const r = mulberry(hsh(x.id)), cult = facCult(POLITIES[x.k]?.culture); x.pk ||= pk; if (!x.fictional && WOMEN.has(x.name)) x.female = true;
    if (!FACT[x.fam]) {
      const ok = (f) => f.s === 'x' || f.s === (x.female ? 'f' : 'm'), L = BY[cult].map((k) => FACT[k]).filter(ok); let a = x.fam;
      if (!x.fictional) a = HIST.get(x.name) || (TRAIT.find(([re]) => re.test(x.trait || '')) || [])[1] || (pk === 'g' ? (r() < 0.6 ? 'militaire' : 'noblesse') : r() < 0.5 ? 'lettres' : 'noblesse');
      let c; for (let n = 0; a && n < 5 && !(c = L.filter((f) => f.a === a)).length; n++) a = ELSE[a];
      if (a && c?.length) x.fam = OWNFAC[x.name] || (x.fictional ? c[Math.floor(r() * c.length)] : c[0]).id;
      else { const W = L.filter((f) => f.a === 'royale' || WARLIKE.has(f.a) === (pk === 'g')), w = (f) => f.w * (f.s === 'f' ? 2 : 1); let v = r() * W.reduce((t, f) => t + w(f), 0); x.fam = (W.find((f) => (v -= w(f)) < 0) || W[0] || L[0]).id; }
    }
    const F = FACT[x.fam], L = x.lvl || 2;
    for (const k in SKILLS) if (x[k] == null) {
      let v = 1 + r() * (k === 'intr' ? 4.5 : 3); if (k === 'cha') v += L * 0.25; if (k === 'dip') v += Math.max(0, ((x.cha || 3) - 4) * 0.4) + (pk === 'v' ? 1 : 0); if (['admin', 'build', 'order'].includes(k) && L > 5) v += (L - 5) * 0.4;
      if (F.good.includes(k)) v += k === 'sea' ? Math.max(2, L * 0.7) : 1.6 + r() * 1.4; x[k] = clamp(Math.round(v), 1, 9);
    } else if (x.fictional && F.good.includes(k) && !x.fed) x[k] = Math.min(9, x[k] + 1);
    x.fed = 1; x.pr ||= {}; x.xp ??= 0; x.loy ??= 60 + F.loy; x.amb ??= clamp(F.amb + (hsh(x.id) % 3) - 1, 1, 5); for (const k of ['owner', 'force', 'region', 'at', 'job']) x[k] ??= null; x.status ||= 'free'; delete x.points; return x;
  },
  /** Personnages historiques d'un royaume ; qui fut général et gouverneur n'est qu'une seule personne. */
  addHistoric(k) {
    for (const g of GENERALS) if (g.k === k && !this.gen.has(g.id)) this.gen.set(g.id, { ...g, src: 1 });
    for (const v of GOVERNORS) if (v.k === k && !this.gen.has(v.id)) { const o = [...this.gen.values()].find((x) => x.k === k && x.name === v.name && x.src && x.admin == null); if (o) { for (const s of ['admin', 'build', 'order']) o[s] = v[s]; o.lvl = Math.max(o.lvl, v.lvl); o.gv = v.id; } else if (![...this.gen.values()].some((x) => x.gv === v.id)) this.gen.set(v.id, { ...v, src: 2 }); }
    for (const x of this.gen.values()) if (x.src) { this.complete(x, x.src === 1 ? 'g' : 'v'); delete x.src; }
  },
  /** Personnage imaginaire ; il entre au service de owner s'il est donné. */
  mkPerson(pid, kind, female, owner = null, fam = null) {
    const n = this.nextId++, f = fictional(kind === 'g' ? 'general' : 'governor', owner ? this.cultOf(pid) : POLITIES[pid].culture, female ? 4 * (n + 1) : 4 * n + 1 + (n % 3)); f.female = !!female; f.id = `${kind === 'g' ? 'fg' : 'fv'}${n}`; f.k = pid; if (fam) f.fam = fam; if (owner && !FACT[fam] && this.facPresentes(owner).length >= this.facMax(owner)) { f.fam = this.facPour(owner, kind, !!female); const S = FACT[f.fam]?.s; if (S === 'm' || S === 'f') female = f.female = S === 'f'; } f.lvl = 1 + Math.floor(this.rand() * 3);
    this.complete(f, kind); if (owner && this.facBannie(owner, f.fam)) f.fam = this.facPour(owner, kind, !!female) || f.fam; f.name = this.freshName(pid, !!female, FACT[f.fam].c);   // le nom suit la culture de sa faction, où qu'il vive
    if (owner) this.visageLibre(f, owner);
    f.owner = owner; f.status = owner ? 'hired' : 'free'; this.gen.set(f.id, f); return f;
  },
  /** Un rang de portrait encore libre : deux courtisans d'une même faction n'ont pas le même visage tant qu'il reste des portraits. */
  visageLibre(f, owner = f.owner) { const P = new Set(this.courtOf(owner).filter((x) => x !== f && x.fam === f.fam && !!x.female === !!f.female && x.pn != null).map((x) => x.pn)); let n = hsh(`${this.seed}|${f.fam}`) % 97; const n0 = n; while (P.has(n)) n++; f.pn = n; f.visRang = n - n0; },
  newGeneral(pid) { return this.mkPerson(pid, 'g', this.rand() < 0.25, pid); },
  newGovernor(pid) { return this.mkPerson(pid, 'v', this.rand() < 0.4, pid); },
  /** Première cour : un général, un gouverneur, puis de quoi tenir une ambassade et une flotte. */
  firstCourt(pid) {
    const L = [...this.gen.values()].filter((x) => x.k === pid && x.status === 'free' && !x.fictional), best = (d) => L.filter((x) => !x.owner).sort((a, b) => this.talent(b, d) - this.talent(a, d))[0], take = (x) => { if (x) { x.owner = pid; x.status = 'hired'; } return x; };
    if (!take(best('war'))) this.newGeneral(pid); if (!take(best('gov'))) this.newGovernor(pid);
    if (this.sites.some((s) => s.owner === pid && s.lv.port > 0)) this.mkPerson(pid, 'g', false, pid, 'marin'); this.mkPerson(pid, 'v', this.rand() < 0.5, pid); this.mkPerson(pid, 'v', this.rand() < 0.4, pid);
  },
  /** Le joueur commence avec une cour de quinze personnes. Ceux qu'on ajoute servent sans solde et sans s'aigrir, tant qu'ils attendent un poste, pendant cinq ans. Tirage à part : le reste de la partie n'en est pas changé. */
  premiereCour(pid = this.player) {
    if (!this.polities[pid]) return; const rng = this.rng, port = this.sites.some((s) => s.owner === pid && s.lv.port > 0); this.rng = mulberry(hsh(`cour|${this.seed}|${pid}`));
    for (let k = 0; this.courtOf(pid).length < COUR0 && k < 40; k++) { const g = k % 3 === 1, x = this.mkPerson(pid, g ? 'g' : 'v', this.rand() < (g ? 0.25 : 0.45), pid, port && k === 4 ? 'marin' : null); x.prem = 1; }
    this.rng = rng;
  },
  /** Compagnon de la première heure encore sans poste : ni solde, ni rancune. */
  premier(x) { return !!x.prem && this.t < PREM && ['cour', 'voyage'].includes(this.postOf(x)); },
  /** Au départ, une à trois grandes charges sont déjà tenues, selon la taille du royaume. */
  firstCharges(pid) { const n = this.countOwned(pid), k = n > 25 ? 3 : n > 8 ? 2 : 1, C = this.chargesOf(pid); for (const c of [...C.filter((x) => x.k === 'armee'), ...C.filter((x) => x.k !== 'armee')].slice(0, k)) { const x = this.mkPerson(pid, c.t === 'war' || c.t === 'sea' ? 'g' : 'v', this.rand() < 0.25, pid); (this.polities[pid].ch ||= {})[c.k] = x.id; x.ch = c.k; x.since = 0; } },
  /** Candidats libres : par civilisation, il en reste toujours quelques-uns à engager. */
  spawnPool() {
    const CAP = { g: 60, v: 70 }, WANT = { g: 4, v: 6 }, reps = {}, cnt = {}; for (const pid of Object.keys(this.polities)) if (this.polities[pid].alive) { const c = POLITIES[pid].culture; if (c !== 'tr') (reps[c] ||= []).push(pid); }
    for (const x of this.gen.values()) { if (!x.fictional || x.shop || x.status === 'dead') continue; const c = POLITIES[x.k]?.culture; if (!c) continue; const e = (cnt[c + x.pk] ||= { n: 0, free: 0 }); e.n++; if (x.status === 'free') e.free++; }
    for (const [c, L] of Object.entries(reps)) for (const kind of ['g', 'v']) { const e = cnt[c + kind] || { n: 0, free: 0 }; if (e.free < WANT[kind] && e.n < CAP[kind]) this.mkPerson(L[Math.floor(this.rand() * L.length)], kind, this.rand() < (kind === 'g' ? 0.3 : 0.4)); }
    // les morts imaginaires et les candidats trop vieux quittent la scène
    for (const x of this.gen.values()) if (x.fictional && x.status === 'free') { this.life(x); if (this.t - x.born >= x.fin) x.status = 'dead'; }
    if (this.t % 24 === 0) for (const x of [...this.gen.values()]) if (x.fictional && x.status === 'dead') this.gen.delete(x.id);
  },

  // ---------- destin, vieillesse et succession ----------
  /** Destin de chacun, tiré pour cette partie : niveau qu'il ne dépassera pas (pot), vitesse d'apprentissage (vif), âge de sa mort. Un personnage historique ne vieillit qu'à partir de son entrée en service. */
  life(x, heirOf = null) {
    if (x.pot == null) {
      const r = mulberry((hsh(x.id) ^ Math.imul(this.seed | 0, 2654435761)) >>> 0), u = r(), v = r(), c = r(), a = r();
      let pot = u < 0.2 ? 3 + Math.floor(v * 2) : u < 0.6 ? 5 + Math.floor(v * 2) : u < 0.88 ? 7 + Math.floor(v * 2) : 9 + Math.floor(v * 2);
      if (heirOf?.pot) pot = Math.round(pot * 0.65 + heirOf.pot * 0.35); if (!x.fictional) pot = Math.max(pot, x.lvl0 ?? x.lvl); x.pot = clamp(Math.max(pot, x.lvl), 1, 10);
      x.vif = Math.round((0.6 + 0.9 * c) * 100) / 100; x.fin = Math.round((58 + 9 * (r() + r())) * 12); x.age0 = Math.round((heirOf ? 22 + 10 * a : 23 + 14 * a + (x.fictional ? 0 : Math.min(8, x.lvl))) * 12);
    }
    if (x.born == null && (x.owner || x.fictional)) x.born = this.t - x.age0; return x;
  },
  ageOf(x) { return x.born == null ? null : Math.floor((this.t - x.born) / 12); },
  /** Ce que l'on devine de son avenir, après deux ans à la cour. */
  promise(x) { if (x.pot == null) return ''; if (x.lvl >= x.pot) return 'A donné toute sa mesure'; if (x.seen == null || this.t - x.seen < 24) return 'Avenir encore incertain'; return x.pot >= 9 ? 'Promis à un destin exceptionnel' : x.pot >= 7 ? 'Promis à de grandes choses' : x.pot >= 5 ? 'Solide, sans génie' : 'Capacités modestes'; },
  /** Mort de vieillesse : un héritier de la même faction prend aussitôt la place, le poste et une part du savoir. */
  succeed(x, notes) {
    const pid = x.owner, post = this.postOf(x), F = FACT[x.fam], keep = { force: x.force, region: x.region, at: x.at, job: x.job, ch: x.ch, cdtAt: x.cdtAt, oe: x.oe }, age = this.ageOf(x), female = F.s === 'f' || (F.s === 'x' && this.rand() < 0.5);
    this.farewell(x, 'de vieillesse', notes); this.vacate(x); x.owner = null; x.status = 'dead'; this.natD = (this.natD || 0) + 1;
    const h = this.mkPerson(pid, x.pk || 'v', female, pid, x.fam); for (const k in SKILLS) h[k] = clamp(Math.round(h[k] + Math.max(0, x[k] - h[k]) * 0.4), 1, 9); h.lvl = clamp(Math.round(1 + x.lvl * 0.35), 1, 5); h.k = x.k; delete h.pot; h.born = null; this.life(h, x);
    const line = F.a === 'royale' || F.a === 'noblesse' || F.a === 'marchand'; h.trait = `${line ? (female ? 'Fille' : 'Fils') : 'Élève'} de ${x.name}`; h.loy = clamp(40 + x.loy * 0.35, 30, 80); h.seen = this.t;
    if (keep.force) { const f = this.forces.get(keep.force); if (f && !f.general) { f.general = h.id; h.force = f.id; } } else if (keep.region != null) { this.regionCfg(pid, keep.region).gov = h.id; h.region = keep.region; } else if (keep.at && this.hasEmb(pid, keep.at)) { h.at = keep.at; h.job = keep.job; this._amb = null; } else if (keep.cdtAt != null) { this.sites[keep.cdtAt].cdt = h.id; h.cdtAt = keep.cdtAt; } else if (keep.ch) { (this.polities[pid].ch ||= {})[keep.ch] = h.id; h.ch = keep.ch; } else if (keep.oe && this.polities[pid].oeuvre) { this.polities[pid].oeuvre.id = h.id; h.oe = true; }
    if (h.force || h.region != null || h.at || h.ch || h.oe || h.cdtAt != null) h.since = this.t; this.dirty = true;
    if (pid === this.player && notes) notes.push({ type: 'gov', person: h.id, text: `${x.name} meurt à ${age} ans. ${h.name}, ${line ? (female ? 'sa fille' : 'son fils') : 'son élève'}, ${{ general: 'prend son armée', amiral: 'prend sa flotte', gouverneur: 'reprend sa province', ambassadeur: 'reprend son ambassade' }[post] && (h.force || h.region != null || h.at) ? { general: 'prend son armée', amiral: 'prend sa flotte', gouverneur: 'reprend sa province', ambassadeur: 'reprend son ambassade' }[post] : 'prend sa place à la cour'}` });
    return h;
  },

  // ---------- lectures ----------
  talent(x, d) { const L = TALENTS[d][1]; let n = 0; for (const k of L) n += x[k]; return n / L.length; },
  courtOf(pid) { const L = []; for (const x of this.gen.values()) if (x.owner === pid && x.status === 'hired') L.push(x); return L; },
  isIdle(x) { return !!x && x.status === 'hired' && !!x.owner && !x.force && x.region == null && !x.at && !x.ch && !x.mar && !x.oe && x.cdtAt == null && !((x.rest || 0) > this.t); },
  idleOf(pid, d = null) { const L = this.courtOf(pid).filter((x) => this.isIdle(x)); return d ? L.sort((a, b) => this.talent(b, d) - this.talent(a, d)) : L; },
  /** Poste occupé : general, amiral, gouverneur, ambassadeur, voyage ou cour. */
  postOf(x) { if (x.mar) return 'marechal'; if (x.oe) return 'oeuvre'; if (x.cdtAt != null) return 'commandant'; if (x.force) { const f = this.forces.get(x.force); return f && this.isFleet(f) ? 'amiral' : 'general'; } if (x.region != null) return 'gouverneur'; if (x.at) return 'ambassadeur'; if (x.ch) return 'charge'; return (x.rest || 0) > this.t ? 'voyage' : 'cour'; },
  generalsOf(pid) { return this.courtOf(pid).filter((x) => x.force || (this.isIdle(x) && this.talent(x, 'war') >= 3)).sort((a, b) => this.talent(b, 'war') - this.talent(a, 'war')); },
  governorsOf(pid) { return this.courtOf(pid).filter((x) => x.region != null || (this.isIdle(x) && this.talent(x, 'gov') >= 3)).sort((a, b) => this.talent(b, 'gov') - this.talent(a, 'gov')); },
  /** La cour s'agrandit peu à peu avec les revenus : 10 personnes au moins, 54 au plus. */
  courtMax(pid) { const p = this.polities[pid], x = Math.max(0, p.courtI ?? p.income ?? 0); return 2 * Math.round(5 + 22 * x / (x + 1000)); },
  // le joueur engage qui il veut : seuls les salaires le retiennent
  courtRoom(pid) { return pid === this.player ? 999 : this.courtMax(pid) - this.courtOf(pid).length; },
  /** Compte comme quelqu'un du pays : né chez nous, ou d'une faction qui a rejoint la cour. */
  /** Le pays auquel une personne appartient : celui qu'elle sert, sinon celui où elle vit, sinon celui où elle est née. */
  paysDe(x) { const ok = (k) => k && this.polities[k]?.alive; return x.owner || (x.why ? this.player : null) || (x.status === 'dead' && (this.chron || []).some((c) => c.id === x.id) ? this.player : null) || (ok(x.home) ? x.home : x.k); },
  isHome(x, pid) { return !!pid && (x.k === pid || x.home === pid || (!!x.conq && x.owner === pid)); },
  /** Les factions étrangères qui ont rejoint la cour. */
  joined(pid = this.player) { const S = new Set(Object.keys(this.polities[pid].facs || {})); for (const x of this.courtOf(pid)) if (x.conq) S.add(x.fam); return [...S].filter((f) => FACT[f]); },
  /** Faire venir de nouveaux candidats de chez soi, à la demande. Au-delà de soixante venus sans emploi, les plus anciens repartent. */
  callCandidates(kind, pid = this.player, n = 8) {
    const L = [], fam = this.joined(pid).includes(kind) ? kind : null, F = fam && FACT[fam];
    if (F) kind = F.good.some((q) => ['tact', 'siege', 'march', 'sea'].includes(q)) ? 'war' : 'gov';
    for (let i = 0; i < n; i++) { const female = F ? F.s === 'f' || (F.s === 'x' && this.rand() < 0.5) : this.rand() < (kind === 'gov' ? 0.4 : 0.25), x = this.mkPerson(F ? this.homeOf(F.c, this.subjects(pid)[F.c]?.cults) : pid, kind === 'gov' ? 'v' : 'g', female, null, fam || (kind === 'sea' ? 'marin' : null)); if (F) x.home = pid; x.called = this.t; this.life(x); L.push(x); }
    const old = [...this.gen.values()].filter((x) => x.called != null && x.status === 'free' && this.isHome(x, pid)); for (const x of old.slice(0, Math.max(0, old.length - 60))) this.gen.delete(x.id);
    this.emit(false); return L;
  },
  salaryOf(x) { if (this.premier(x)) return 0; const F = FACT[x.fam]; return x.lvl * 1.2 * F.pay * (this.isHome(x, x.owner) ? 1 : 1.6) + (x.at ? (1 + 0.5 * x.lvl) * (F.style === 'fastueux' ? 2 : 1) : 0); },
  hireCost(x, pid) { return Math.round(x.lvl * 40 * (this.isHome(x, pid) ? 1 : 2 * (1 + this.nv(pid, 'mercCost') / 200))); },
  /** Qualité de commandement d'une force : tactique à terre, science de la mer pour une flotte. */
  command(f, g) { if (!g && f) { const c = this.chiefOf(f); return c ? c.tact * 0.5 : 0; } return !g ? 0 : f && this.isFleet(f) ? g.sea : g.tact; },
  /** Valeur d'un gouverneur sur sa région ; les lettrés administrent mieux, les religieux apaisent. */
  govBonus(pid, region, key) { const c = this.polities[pid]?.gov[region], v = c && c.gov ? this.gen.get(c.gov) : null; return v ? v[key] + ((key === 'order' && FACT[v.fam].a === 'religieux') || (key === 'admin' && FACT[v.fam].a === 'lettres') ? 2 : 0) : 0; },
  /** Part de vivres en plus qu'un gouverneur tire de sa province : sa gestion, et davantage s'il a la nourriture pour priorité. */
  govFood(pid, region) { const c = this.polities[pid]?.gov[region]; return c && c.gov && this.gen.get(c.gov) ? (5 + this.govBonus(pid, region, 'admin') + (c.prio === 'food' ? 15 : 0)) / 100 : 0; },
  govOf(pid, region) { const c = this.polities[pid]?.gov[region]; return c && c.gov ? this.gen.get(c.gov) : null; },

  // ---------- ce que réclament les familles ----------
  /** Produits réclamés par une famille et déjà fournis au royaume (exploités, vendus par des marchands étrangers ou importés). */
  famHas(pid, fam) { const h = this.nat?.[pid]?._have; return h ? FACT[fam].needs.filter((r) => h.has(r)) : []; },
  /** 0 : rien de ce qu'elle veut ; 1 : un produit ; 2 : deux ou plus, elle prospère. */
  famJoy(pid, fam) { return Math.min(2, this.famHas(pid, fam).length); },
  /** Influence d'une personne : niveau, charisme et meilleur talent (donc son expérience), bien plus grande si elle tient un poste, et renforcée par ses années de service. */
  influence(x) { const best = Math.max(...Object.keys(TALENTS).map((d) => this.talent(x, d))), years = x.since != null ? Math.min(10, (this.t - x.since) / 12) : 0; return (x.lvl + 0.5 * x.cha + 0.4 * best) * (x.force || x.region != null || x.at || x.cdtAt != null ? 1.3 + 0.03 * years : x.ch ? 1.8 + 0.03 * years : 0.7) * (0.5 + x.loy / 150); },
  /** Pouvoir de chaque faction de la cour, de 0 à 1 : il monte vite au début puis de plus en plus lentement. */
  facPower(pid) { const n = {}; for (const x of this.courtOf(pid)) n[x.fam] = (n[x.fam] || 0) + this.influence(x); const S = this.streetOf(pid); for (const f in n) { const v = n[f] * (1 + 0.8 * (S[f] || 0)); n[f] = v / (v + 35); } return n; },
  /** Avantages apportés : pouvoir de la faction × satisfaction (60 % sans rien de ce qu'elle réclame, 80 % avec un produit, 100 % avec deux). */
  facGifts(pid, have) {
    const n = this.facPower(pid), out = {}; for (const f in n) { let j = 0; for (const r of FACT[f].needs) if (have.has(r)) j++; const k = n[f] * (0.6 + 0.2 * Math.min(2, j)), G = FACT[f].gift; for (const g in G) out[g] = (out[g] || 0) + G[g] * k; } return out;
  },
  /** Royaume voisin ou relié où acheter un produit, au meilleur prix. */
  importFrom(pid, res) {
    const c = this.sites[this.capitalOf(pid)]; let b = null; if (!c) return null; const acc = {}, M = this.buyMap(pid);
    for (const s of this.sites) { const o = s.owner; if (s.res !== res || s.lv.res < 1 || !o || o === pid) continue; acc[o] ??= this.canTrade(pid, o) && this.linked(pid, o) && !!this.embAccess(pid, o); if (!acc[o] || !(M.D[s.index] < Infinity)) continue; const cost = this.importCost(pid, s, M.km[s.index]); if (!b || cost < b.cost) b = { site: s.index, from: o, res, cost, km: M.km[s.index] }; }
    if (b) b.path = this.tradePath(M, b.site); return b;
  },
  /** Tous les trajets marchands depuis la capitale, une fois par mois. */
  buyMap(pid) { const k = `${this.t}|${this._ov}|${this._pv || 0}|${this.capitalOf(pid)}`, C = (this._bm ||= {}); if (C[pid]?.k !== k) C[pid] = { k, M: this.tradeMap(this.capitalOf(pid), pid) }; return C[pid].M; },
  importCost(pid, s, km = 2200) { const R = RESOURCES[s.res], d = km / 111; return Math.round((R.food ? 5 : [0, 7, 13, 24][R.cat]) * (0.6 + Math.min(1.6, d / 30)) * (1 + this.tollRate(s.owner, pid)) * this.netDeal(pid, s.owner, s.res)); },
  openImport(pid, res) { const p = this.polities[pid], b = this.importFrom(pid, res); if (!b || (p.imports || []).some((x) => x.res === res) || this.nat[pid]?._have.has(res)) return false; (p.imports ||= []).push({ res, site: b.site, km: Math.round(b.km), path: b.path }); this.recompute(); this.emit(false); return true; },
  closeImport(pid, res) { const p = this.polities[pid]; p.imports = (p.imports || []).filter((x) => x.res !== res); this.recompute(); this.emit(false); },
  /** Un achat tient tant que le vendeur produit, reste joignable et n'est pas ennemi. */
  importOk(pid, x) { const s = this.sites[x.site]; return !!s.owner && s.owner !== pid && s.res === x.res && s.lv.res > 0 && this.canTrade(pid, s.owner) && this.linked(pid, s.owner) && !(x.path && this.pathStop(pid, x.path)); },
  /** Coût des achats ; les trois quarts vont au vendeur, le reste aux transporteurs. */
  importFlows() { for (const p of Object.values(this.polities)) p.impC = 0; for (const [pid, p] of Object.entries(this.polities)) for (const x of p.imports || []) if (p.alive && this.importOk(pid, x)) { const s = this.sites[x.site], g = this.importCost(pid, s, x.km); p.impC += g; for (const u of x.path || []) { const m = u < this.sites.length ? this.traffic : this.seaTr; m.set(u % this.sites.length, (m.get(u % this.sites.length) || 0) + g); } this.polities[s.owner].dipIn += g * 0.75; this.polities[s.owner].tollIn += g * 0.75; } },
  importMonth(notes) {
    for (const [pid, p] of Object.entries(this.polities)) if (p.imports?.length) p.imports = !p.alive ? [] : p.imports.filter((x) => { const own = this.sites.some((s) => s.owner === pid && s.res === x.res && s.lv.res > 0); if (this.importOk(pid, x) && !own) return true; const b = own ? null : this.importFrom(pid, x.res); if (b) { x.site = b.site; x.km = Math.round(b.km); x.path = b.path; return true; } if (pid === this.player) notes.push({ type: 'gold', text: own ? `Vous produisez désormais ${RESOURCES[x.res].name.toLowerCase()} : l’achat à l’étranger s’arrête` : `Plus personne ne peut vous vendre : ${RESOURCES[x.res].name.toLowerCase()}` }); return false; });
  },
  /** La réclamation du moment d'une famille : le produit manquant le plus facile à obtenir, sinon le premier de sa liste qui existe quelque part. */
  famClaim(pid, fam) {
    if (this.famJoy(pid, fam) >= 2) return null; const h = this.nat?.[pid]?._have || new Set(), L = FACT[fam].needs.filter((r) => !h.has(r)); let b = null;
    for (const r of L) { const i = this.importFrom(pid, r); if (i && (!b || i.cost < b.cost)) b = i; } if (b) return b; const s = this.sites.find((x) => L.includes(x.res)); return s ? { res: s.res, site: null, from: null, cost: 0 } : null;
  },

  // ---------- nominations ----------
  /** Quitte son poste, quel qu'il soit. travel : mois de route avant d'être de nouveau disponible. */
  vacate(x, travel = 0) {
    if (x.force) { const f = this.forces.get(x.force); if (f && f.general === x.id) f.general = null; x.force = null; }
    if (x.region != null) { const c = this.polities[x.owner]?.gov[x.region]; if (c && c.gov === x.id) c.gov = null; x.region = null; }
    if (x.at) { x.at = null; x.job = null; this._amb = null; } if (x.ch) { const C = this.polities[x.owner]?.ch; if (C && C[x.ch] === x.id) delete C[x.ch]; x.ch = null; } if (x.cdtAt != null) { const s = this.sites[x.cdtAt]; if (s && s.cdt === x.id) s.cdt = null; x.cdtAt = null; } if (x.oe) { const o = this.polities[x.owner]?.oeuvre; if (o?.id === x.id) o.id = null; x.oe = null; } x.mar = null; x.since = null; if (travel) x.rest = this.t + travel;
  },
  recall(id, pid = this.player) { const x = this.gen.get(id); if (!x || x.owner !== pid) return false; this.vacate(x, REST); this.recompute(); this.emit(false); return true; },
  /** Un souverain historique ne sert que son royaume ; il ne s'engage ailleurs que si ce royaume est tombé. */
  isCrown(x, pid) { return !x.fictional && FACT[x.fam].a === 'royale' && x.k !== pid && !(this.polities[x.k] && !this.polities[x.k].alive); },
  hire(id, pid = this.player, out = null) {
    const x = this.gen.get(id), p = this.polities[pid], no = (reason) => ({ ok: false, reason }); if (!x || x.status !== 'free') return no('Plus disponible'); if (this.isCrown(x, pid)) return no('Un souverain ne sert pas un autre trône'); if (this.facBannie(pid, x.fam)) return no('Un traité tient cette faction à l’écart'); if (this.courtRoom(pid) <= 0) return no('Votre cour est complète : elle grandit avec vos revenus');
    const c = this.hireCost(x, pid); if (p.gold < c) return no(`Or insuffisant (${c})`); const E = this.facEntrer(x.fam, out, pid); if (!E.ok) return E; p.gold -= c; x.owner = pid; x.status = 'hired'; x.loy = Math.max(x.loy, 55 + FACT[x.fam].loy); this.recompute(); this.emit(false); return { ok: true };
  },
  dismiss(id, pid = this.player) { const x = this.gen.get(id); if (!x || x.owner !== pid) return false; this.vacate(x); x.owner = null; x.status = 'free'; this.recompute(); this.emit(false); return true; },
  assignGeneral(fid, gid) {
    const f = this.forces.get(fid), g = this.gen.get(gid); if (!f || !g || g.owner !== f.owner || f.at == null || (g.force !== fid && !this.isIdle(g))) return false; if (g.force === fid) return true;
    if (f.general) this.vacate(this.gen.get(f.general), 1); f.general = gid; g.force = fid; g.since = this.t; this.emit(false); return true;
  },
  /** Les armées sans général, les plus grosses d'abord (les renforts en route n'en ont pas besoin). */
  headless(pid = this.player) { return [...this.forces.values()].filter((f) => f.owner === pid && !f.general && !this.isFleet(f) && !this.isRenfort(f)).sort((a, b) => this.forceMen(b) - this.forceMen(a)); },
  /** Un général pour chaque armée qui n'en a pas : le meilleur libre à la plus grosse. Une armée entre deux lieux attendra d'arriver. */
  fillGenerals(pid = this.player) {
    let n = 0;
    for (const f of this.headless(pid)) { if (f.at == null) continue; const x = this.idleOf(pid, 'war')[0]; if (!x) break; if (this.assignGeneral(f.id, x.id)) n++; }
    return n;
  },
  setGovernor(pid, region, vid) {
    const cfg = this.regionCfg(pid, region), v = vid ? this.gen.get(vid) : null; if (vid && (cfg.gov === vid || !v || v.owner !== pid || !this.isIdle(v))) return cfg.gov === vid;
    if (cfg.gov) { const o = this.gen.get(cfg.gov); if (o) this.vacate(o, REST); } cfg.gov = vid || null; if (v) { v.region = region; v.since = this.t; } this.emit(false); return true;
  },
  rewardCost(x) { return 60 * x.lvl; },
  reward(id, pid = this.player) {
    const x = this.gen.get(id), p = this.polities[pid], no = (reason) => ({ ok: false, reason }); if (!x || x.owner !== pid) return no('Impossible'); if (x.rew != null && this.t - x.rew < REWARD_WAIT) return no(`Déjà récompensé : encore ${REWARD_WAIT - (this.t - x.rew)} mois`);
    const c = this.rewardCost(x); if (p.gold < c) return no(`Or insuffisant (${c})`); p.gold -= c; x.rew = this.t; x.loy = clamp(x.loy + 18, 0, 100); this.emit(false); return { ok: true };
  },

  // ---------- apprentissage ----------
  /** Un apprentissage de 1 fait monter de 1 une aptitude nulle ; plus on est bon, plus c'est long. Les points forts de la famille progressent une fois et demie plus vite. */
  learn(x, k, a, notes = this.pendingNotes) {
    if (x[k] >= 10) return; this.life(x); if (x.lvl >= x.pot) return; a *= x.vif * this.careerMul(x, k); if (x.owner) a *= this.budgetLearn(x.owner, x.fam) * (0.85 + 0.15 * this.famJoy(x.owner, x.fam)) * (1 + this.nv(x.owner, 'learn') / 100); x.pr[k] = (x.pr[k] || 0) + (a * (FACT[x.fam].good.includes(k) ? 1.5 : 1)) / (1 + 0.5 * x[k] + Math.max(0, x[k] - 6));
    while (x.pr[k] >= 1 && x[k] < 10 && x.lvl < x.pot) { x.pr[k] -= 1; x[k]++; x.up = (x.up || 0) + 1; if (x.up >= 2 && x.lvl < 10) { x.up = 0; x.lvl++; } if (x.owner === this.player && notes) notes.push({ type: 'gov', person: x.id, text: `${x.name} progresse : ${SKILLS[k]} ${x[k]}` }); }
    if (x[k] >= 10) delete x.pr[k];
  },
  /** Expérience du combat. */
  gainXp(g, xp) {
    const a = (xp / 10) * (g.owner ? 1 + 0.25 * this.palaceLv(g.owner, 'academie') : 1), f = g.force ? this.forces.get(g.force) : null; g.xp += Math.round(xp);
    if (f && this.isFleet(f)) { this.learn(g, 'sea', a * 0.75); this.learn(g, 'cha', a * 0.15); } else { this.learn(g, 'tact', a * 0.55); this.learn(g, 'march', a * 0.15); this.learn(g, 'cha', a * 0.2); }
    if (xp >= 8) { g.vic = (g.vic || 0) + 1; g.vt = (g.vt || 0) + 1; }
  },

  // ---------- mois ----------
  courtMonth(notes) {
    const P = this.polities, by = {}; for (const x of this.gen.values()) if (x.owner && x.status === 'hired' && P[x.owner]?.alive) (by[x.owner] ||= []).push(x);
    for (const [pid, L] of Object.entries(by)) {
      const p = P[pid], posts = L.filter((x) => x.force || x.region != null || x.at || x.ch), n = {}; for (const x of posts) n[x.fam] = (n[x.fam] || 0) + 1; const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0], dom = posts.length >= 4 && n[top] > posts.length / 2 ? top : null, W = this.facPower(pid), FE = this.feuds(pid, W), party = this.partyShare(pid), hot = new Set(FE.flat()), sch = this.palaceLv(pid, 'gouverneurs');
      for (const x of L) {
        this.life(x); x.seen ??= this.t; if (this.t - x.born >= x.fin) { this.succeed(x, notes); continue; }
        const post = this.postOf(x); (x.yrs ||= {})[post] = (x.yrs[post] || 0) + 1;
        if (post === 'general') { this.learn(x, 'march', 0.05, notes); const f = this.forces.get(x.force); if (f?.mode === 'siege') this.learn(x, 'siege', 0.3, notes); else this.learn(x, 'tact', 0.03, notes); }
        else if (post === 'amiral') { this.learn(x, 'sea', 0.12, notes); }
        else if (post === 'gouverneur') { const m = 1 + 0.4 * sch; this.learn(x, 'admin', 0.12 * m, notes); this.learn(x, 'build', 0.07 * m, notes); this.learn(x, 'order', 0.07 * m, notes); }
        else if (post === 'ambassadeur') { this.learn(x, 'dip', 0.12, notes); this.learn(x, 'intr', 0.05, notes); }
        else if (post === 'oeuvre') { this.learn(x, 'admin', 0.08, notes); this.learn(x, 'build', 0.12, notes); }
        else if (post === 'commandant') { this.learn(x, 'tact', 0.08, notes); this.learn(x, 'admin', 0.05, notes); }
        else if (post === 'charge') { for (const k of { dip: ['dip'], gov: ['admin', 'build'], war: ['tact', 'march'], sea: ['sea'], intr: ['intr'] }[CHARGES[x.ch].t]) this.learn(x, k, 0.08, notes); }
        else if (post === 'cour') { this.learn(x, 'intr', 0.05, notes); }
        // loyauté : elle tend vers ce que la vie à la cour inspire à chacun
        if (x.vic && this.t % 12 === 0) x.vic = Math.max(0, x.vic - 1);
        const aim = this.loyParts(x, { p, dom, W, FE, party }).reduce((s, y) => s + y[1], 0);
        x.loy = clamp(x.loy + clamp((aim - x.loy) * 0.05, -1.5, 1), 0, 100);
        if (x.loy < 25 && this.rand() < (25 - x.loy) * (hot.has(x.fam) ? 0.001 : 0.002)) this.betray(x, post, notes);
      }
    }
  },
  /** Contexte de la cour, une fois par mois ou pour l'affichage. */
  courtCtx(pid) { const L = this.courtOf(pid).filter((x) => x.force || x.region != null || x.at || x.ch), n = {}; for (const x of L) n[x.fam] = (n[x.fam] || 0) + 1; const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0], W = this.facPower(pid); return { p: this.polities[pid], dom: L.length >= 4 && n[top] > L.length / 2 ? top : null, W, FE: this.feuds(pid, W), party: this.partyShare(pid) }; },
  /** Ce qui fait la loyauté d'une personne : [raison, points]. Le calcul et l'affichage lisent la même liste. */
  loyParts(x, C = this.courtCtx(x.owner)) {
    const pid = x.owner, { p, dom, W, FE, party } = C, F = FACT[x.fam], own = x.k === pid, post = this.postOf(x), idle = post === 'cour' || post === 'voyage', years = x.since != null ? (this.t - x.since) / 12 : 0, L = [], add = (n, v) => { if (Math.abs(v) >= 0.05) L.push([n, v]); };
    add('Caractère de sa faction', 60 + F.loy); add(own ? 'Né chez vous' : 'Étranger', own ? 5 : -8); if (!x.fictional && F.a === 'royale' && own) add('Sang royal', 25); add('Votre réputation', (p.rep - 60) * 0.15); const edu = idle && (x.stu || x.stg); add(edu ? 'En formation' : this.premier(x) ? 'Compagnon de la première heure' : idle ? 'Sans poste, il s’aigrit' : 'Un poste à lui', edu ? 2 : this.premier(x) ? 3 : idle ? -3 * x.amb : 6); if (x.std?.length) add('Formé à vos frais', 3 * x.std.length); if (this.facHead(pid, x.fam) === x) add('Chef de sa faction', 3); if (this.polities[pid].dlg?.[x.fam]) add('Sa faction gère ses carrières', 3);
    if (post === 'gouverneur' || post === 'charge') add('Trop longtemps en place', -Math.max(0, years - (post === 'charge' ? 10 : 6)) * 0.5 * x.amb * (this.path(x)?.k === 'mandarin' ? 0.5 : 1)); add('Ses victoires lui montent à la tête', -Math.min(25, (x.vic || 0) * 0.5 * x.amb)); if (p.ch && Object.keys(p.ch).some((k) => this.gen.get(p.ch[k])?.fam === x.fam)) add('Sa faction tient une grande charge', 6); if (dom && dom !== x.fam) add('Une autre faction tient presque tout', -8); if (p.unpaid) add('Soldes impayées', -25);
    add('Produits réclamés par sa faction', [-6, 3, 9][this.famJoy(pid, x.fam)]); add('Budget de sa faction', this.budgetLoy(pid, x.fam)); add('Rivalités de cour', this.feudAim(pid, x.fam, W, FE)); add('Confréries liées à sa faction', this.netLoyal(pid, x.fam)); add('Partis et peuples', this.partyAim(pid, x, party)); return L;
  },
  /** Un personnage à bout trahit, à la mesure du poste qu'il occupe. */
  betray(x, post, notes) {
    this.farewell(x, 'traître', notes); const pid = x.owner, p = this.polities[pid], who = x.name, N = (i) => this.polityName(i); let t = 'quitte votre cour';
    if (post === 'general' || post === 'amiral') { const f = this.forces.get(x.force), us = f.units.slice(0, Math.floor(f.units.length / 2)); for (const id of us) this.removeUnit(id); if (this.forces.has(f.id)) f.morale = clamp(f.morale - 25, 0, 100); t = `déserte avec ${us.length ? 'la moitié de' : ''} ${f.name}`.replace('  ', ' '); }
    else if (post === 'gouverneur') { const g = Math.floor(Math.min(p.gold * 0.08, 200 + 100 * x.lvl)); p.gold -= g; for (const s of this.sites) if (s.owner === pid && s.region === x.region) s.content = Math.max(0, s.content - 15); const r = x.region, n = this.cultOfPerson(x) !== FACT_C(this, pid) ? this.secede(x, pid, r, notes) : 0; t = `pille sa province (${this.regions[r].name}) et s’enfuit avec ${g} or${n ? ` ; ${n} ville${n > 1 ? 's' : ''} le suivent` : ''}`; }
    else if (post === 'charge') { const g = Math.floor(Math.min(p.gold * 0.1, 300 + 150 * x.lvl)); p.gold -= g; for (const y of this.courtOf(pid)) if (y !== x && y.fam === x.fam) y.loy = clamp(y.loy - 10, 0, 100); t = `, ${this.chargeTitle(pid, x.ch)}, s’enfuit avec ${g} or et sa faction gronde`.slice(2); }
    else if (post === 'ambassadeur') { const q = x.at; this.vacate(x); if (this.polities[q]?.alive) { x.owner = q; x.loy = 60; this._amb = null; this.traitN = (this.traitN || 0) + 1; const r = this.pair(pid, q); r.rel = clamp(r.rel - 5, -100, 100); if ([pid, q].includes(this.player)) notes.push({ type: 'diplo', person: x.id, p: [pid, q], text: `${who}, ambassadeur de ${N(pid)}, passe au service de ${N(q)}` }); return; } }
    this.vacate(x); x.owner = null; x.status = 'free'; x.loy = 50; this.traitN = (this.traitN || 0) + 1; this.dirty = true; if (pid === this.player) notes.push({ type: 'gov', person: x.id, text: `${who} ${t}` });
  },

  // ---------- IA ----------
  aiCourtiers(pid, owned) {
    this.aiPoach(pid); const p = this.polities[pid]; if (this.t % 3 === hsh(pid) % 3) for (const x of this.courtOf(pid)) if (x.loy < 32 && p.gold > 6 * this.rewardCost(x)) this.reward(x.id, pid);
    if (p.net < 0 && p.gold < 80) { const L = this.idleOf(pid).sort((a, b) => a.lvl - b.lvl); if (L.length > 2) this.dismiss(L[0].id, pid); return; }
    for (const f of [...this.forces.values()].filter((f) => f.owner === pid && !f.general && f.at != null).sort((a, b) => b.units.length - a.units.length)) { const sea = this.isFleet(f), g = this.idleOf(pid, sea ? 'sea' : 'war')[0]; if (g && this.talent(g, sea ? 'sea' : 'war') >= 2) this.assignGeneral(f.id, g.id); }
    if (p.gold > 1200 && p.net > 80 && (p.imports || []).length < 4 && this.rand() < 0.06) { const F = {}; for (const x of this.courtOf(pid)) F[x.fam] = (F[x.fam] || 0) + 1; const f = Object.keys(F).filter((k) => this.famJoy(pid, k) < 2).sort((a, b) => F[b] - F[a])[0], c = f && this.famClaim(pid, f); if (c && c.from && c.cost < p.net * 0.1) this.openImport(pid, c.res); }
    for (const x of this.courtOf(pid)) if (x.region != null && x.loy < 40 && this.t - (x.since || 0) > 72) { this.recall(x.id, pid); break; }
    if (this.rand() > 0.2 || p.gold < 500 || p.net < 12 || this.courtRoom(pid) <= 1) return;
    const idle = this.idleOf(pid), has = (d, m) => idle.some((x) => this.talent(x, d) >= m), regs = new Set(owned.filter((s) => s.kind !== 'pont').map((s) => s.region)), freeReg = [...regs].filter((r) => !p.gov[r]?.gov).length, emb = this.embList(pid).filter((e) => !this.ambassador(pid, e.q)).length, fleet = [...this.forces.values()].some((f) => f.owner === pid && !f.general && this.isFleet(f));
    const want = fleet && !has('sea', 4) ? 'sea' : !has('war', 4) ? 'war' : freeReg && !has('gov', 4) ? 'gov' : emb && !has('dip', 4) ? 'dip' : null; if (!want) return;
    const c = [...this.gen.values()].filter((x) => x.status === 'free' && !this.isCrown(x, pid) && p.gold > 3 * this.hireCost(x, pid) && (x.k === pid || POLITIES[x.k]?.culture === POLITIES[pid].culture || FACT[x.fam].a === 'aventurier')).sort((a, b) => this.talent(b, want) + (b.k === pid ? 1 : 0) - this.talent(a, want) - (a.k === pid ? 1 : 0))[0]; if (c && this.talent(c, want) >= 4) this.hire(c.id, pid);
  },
  // ---------- sauvegarde ----------
  loadPeople(d) {
    this.gen = this.gov = new Map(); for (const x of d.gen) this.gen.set(x.id, x.fam ? x : this.complete(x, x.admin != null && x.tact == null ? 'v' : 'g')); this._amb = null;
    if (!d.gov) return;   // sauvegarde d'avant la cour unifiée : généraux, gouverneurs et ambassadeurs se rejoignent
    for (const x of d.gov) if (!this.gen.has(x.id)) this.gen.set(x.id, this.complete(x, 'v'));
    const ST = { charmeur: 'noblesse', negociant: 'marchand', legiste: 'lettres', observateur: 'bourgeois', intrigant: 'courtisane', aventurier: 'aventurier', fastueux: 'royale', ombre: 'aventurier', voleur: 'bourgeois', saboteur: 'aventurier', courtisan: 'courtisane' };
    for (const e of d.envoys || []) { const f = e.female ? ST[e.style] : { courtisane: 'aventurier' }[ST[e.style]] || ST[e.style], x = this.complete({ id: e.id, name: e.name, k: e.k, female: e.female, fictional: true, trait: 'Ambassadeur', dates: '', lvl: e.lvl, fam: f || 'lettres' }, 'v'); x.dip = Math.max(x.dip, 2 * e.lvl); x.owner = e.owner; x.status = 'hired'; x.at = e.at && e.at !== e.owner && e.kind !== 'spy' ? e.at : null; this.gen.set(x.id, x); }
  },
};
