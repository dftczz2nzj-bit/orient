// La cour, une seule : ses grandes charges, tenues par des personnes, et le budget que chaque faction réclame. Remplace l'ancienne priorité de cour et son coût abstrait.
import { PAYS_EU } from '../data/europe.js';
import { FACT } from '../data/factions.js';
import { clamp } from './util.js';

/** Domaines des grandes charges : talent demandé, avantages à pleine valeur (mêmes clés que les ressources). */
export const CHARGES = {
  commerce: { name: 'Commerce', t: 'dip', nat: { trade: 18, portGold: 18 }, text: 'commerce et ports' },
  production: { name: 'Production', t: 'gov', nat: { cityGold: 14, buildCost: -12 }, text: 'impôts des villes et chantiers' },
  agriculture: { name: 'Agriculture', t: 'gov', nat: { popGrowth: 40, content: 3 }, text: 'croissance et contentement' },
  armee: { name: 'Armée', t: 'war', nat: { upkeep: -14, cavCost: -18, artCost: -18, mercCost: -25, provisions: -15 }, text: 'entretien, recrues et vivres des troupes' },
  marine: { name: 'Marine', t: 'sea', nat: { shipCost: -25, escort: 25 }, text: 'navires et escortes' },
  diplomatie: { name: 'Diplomatie', t: 'dip', nat: { guard: 8 }, text: 'relations avec les pays où vous avez une ambassade' },
  savoir: { name: 'Religion et savoir', t: 'gov', nat: { techPts: 40, learn: 12, content: 2 }, text: 'technologie, formation et contentement' },
  intrigue: { name: 'Intrigue', t: 'intr', dev: 1, nat: { secret: 18, guard: 18 }, text: 'missions secrètes et contre-espionnage' },
};
/** Charges que chaque civilisation a connues, et leur titre. */
const T = {
  eu: { commerce: 'Directeur du commerce', production: 'Intendant des finances', armee: 'Capitaine général', marine: 'Amiral de la flotte', diplomatie: 'Secrétaire d’État', intrigue: 'Chef du cabinet noir' },
  ar: { production: 'Defterdar', armee: 'Agha des janissaires', marine: 'Kapudan pacha', diplomatie: 'Reis effendi', savoir: 'Cheikh ul-islam', intrigue: 'Chef des eunuques noirs' },
  pe: { agriculture: 'Diwan', production: 'Khan-i saman', armee: 'Mir bakhshi', savoir: 'Sadr', intrigue: 'Daroga des nouvelles' },
  hi: { agriculture: 'Amatya', armee: 'Senapati', diplomatie: 'Sumant', savoir: 'Panditrao', intrigue: 'Chef des espions' },
  zh: { agriculture: 'Ministre des Revenus', production: 'Ministre des Travaux', armee: 'Ministre de la Guerre', diplomatie: 'Ministre des Rites', savoir: 'Chancelier du Hanlin', intrigue: 'Chef du Dépôt de l’Est' },
  ko: { agriculture: 'Ministre des Impôts', production: 'Ministre des Travaux', armee: 'Ministre de la Guerre', diplomatie: 'Ministre des Rites', savoir: 'Conseiller spécial', intrigue: 'Inspecteur secret' },
  ja: { agriculture: 'Intendant des domaines', production: 'Commissaire aux finances', commerce: 'Commissaire de Nagasaki', armee: 'Capitaine de la garde', savoir: 'Commissaire des temples', intrigue: 'Chef des metsuke' },
  no: { agriculture: 'Maître des troupeaux', commerce: 'Chef des ortogh', armee: 'Commandant du keshig', savoir: 'Grand lama', intrigue: 'Chef des éclaireurs' },
  bu: { agriculture: 'Ministre des Terres', commerce: 'Ministre du Trésor et du Port', armee: 'Ministre de la Guerre', savoir: 'Patriarche', intrigue: 'Chef de la garde intérieure' },
  ma: { commerce: 'Syahbandar', production: 'Bendahara', armee: 'Temenggung', marine: 'Laksamana', intrigue: 'Gardien du palais' },
  af: { commerce: 'Chef des marchands', production: 'Trésorier', armee: 'Ras de l’avant-garde', savoir: 'Chef du clergé', intrigue: 'Chroniqueur secret' },
};
T.mu = T.pe; T.sk = T.hi; T.tr = T.hi;
/** Budget mensuel d'une faction : [nom, part de ce qu'elle réclame, loyauté, apprentissage]. */
export const BUDGETS = [['Rien', 0, -14, 0.7], ['Modeste', 0.5, -5, 0.85], ['Large', 1, 2, 1], ['Royal', 1.6, 9, 1.35]];
export const PART_JOUEUR = 0.1;   // les factions réclament dix fois moins au joueur
export const COURT_FROM = 150, CUT_MONTHS = 24;

export const charges = {
  chargesOf(pid) { return Object.entries(T[this.cultOf(pid)] || T.hi).filter(([k]) => !CHARGES[k].dev || (pid === this.player && typeof window !== 'undefined' && window.__dev)).map(([k, title]) => ({ k, title: PAYS_EU[this.paysEu(pid)]?.ch[k] || title, ...CHARGES[k], who: this.holderOf(pid, k) })); },
  chargeTitle(pid, k) { return PAYS_EU[this.paysEu(pid)]?.ch[k] || (T[this.cultOf(pid)] || T.hi)[k] || CHARGES[k]?.name || ''; },
  holderOf(pid, k) { const id = this.polities[pid].ch?.[k], x = id && this.gen.get(id); return x && x.owner === pid && x.ch === k ? x : null; },
  /** Éclat de la cour, de 0 à 1 : il suit les revenus et porte les charges. */
  courtForce(pid) { const x = this.courtBase(pid); return x / (x + 400); },
  courtBase(pid) { return Math.max(0, (this.polities[pid].courtI ?? this.polities[pid].income ?? 0) - COURT_FROM); },
  /** Valeur d'un ministre, de 0 à 1 : son talent, sa loyauté, et l'éclat de la cour. */
  chargeForce(pid, x, k) { return x ? (0.25 + 0.07 * this.talent(x, CHARGES[k].t)) * (0.6 + 0.4 * x.loy / 100) * (0.25 + 0.6 * this.courtForce(pid)) * this.careerForce(x, CHARGES[k].t) : 0; },
  courtNat(pid) { const o = {}, C = this.polities[pid].ch; if (C) for (const k in C) { const f = this.chargeForce(pid, this.holderOf(pid, k), k); if (f) for (const q in CHARGES[k].nat) o[q] = (o[q] || 0) + CHARGES[k].nat[q] * f; } return o; },
  canCharge(id, k, pid = this.player) { const x = this.gen.get(id); if (!x || x.owner !== pid || !CHARGES[k] || !(T[this.cultOf(pid)] || T.hi)[k]) return 'Impossible'; return this.isIdle(x) ? null : 'Il occupe déjà un poste'; },
  /** Confie une grande charge ; l'ancien titulaire rentre dans le rang et s'en vexe. */
  setCharge(id, k, pid = this.player) {
    const w = this.canCharge(id, k, pid); if (w) return { ok: false, reason: w }; const x = this.gen.get(id), o = this.holderOf(pid, k); if (o) { this.vacate(o, 2); o.loy = clamp(o.loy - 8, 0, 100); } (this.polities[pid].ch ||= {})[k] = x.id; x.ch = k; x.since = this.t; this.recompute(); this.emit(false); return { ok: true };
  },

  // ---------- budget des factions ----------
  budgetOf(pid, fam) { return this.polities[pid].bud?.[fam] ?? 2; },
  /** Ce que réclament toutes les factions : une part des revenus qui grandit avec eux et avec l'étendue du royaume, et une part de l'or qui dort. */
  courtDemand(pid) { return this.courtAppetite(pid) * (pid === this.player ? PART_JOUEUR : 1); },
  /** Ce qu'elles réclameraient à une cour ordinaire : sert à mesurer le poids de la cour. */
  courtAppetite(pid) { const p = this.polities[pid], x = this.courtBase(pid); return (1 + clamp(((p.nsites || 0) - 20) / 250, 0, 0.6)) * 0.5 * x * x / (x + 2500) + 0.015 * Math.max(0, p.gold - (p.debts?.length ? this.debtPrincipal(pid) : 0) - Math.max(4000, 20 * (p.income || 0))); },
  /** Part de chaque faction, selon son influence : { faction : or réclamé, or versé }. */
  courtBills(pid) { const D = this.courtDemand(pid), n = {}; let t = 0; for (const x of this.courtOf(pid)) { const v = this.influence(x); n[x.fam] = (n[x.fam] || 0) + v; t += v; } const o = {}; for (const f in n) { const ask = D * n[f] / t; o[f] = { ask, pay: ask * BUDGETS[this.budgetOf(pid, f)][1] }; } return o; },
  courtCost(pid) { let v = 0; const B = this.courtBills(pid); for (const f in B) v += B[f].pay; return v + this.studyCost(pid); },
  setBudget(fam, lv, pid = this.player) { const p = this.polities[pid], old = this.budgetOf(pid, fam); if (!BUDGETS[lv] || lv === old) return false; (p.bud ||= {})[fam] = lv; if (lv < old) (p.budT ||= {})[fam] = this.t; this.recompute(); this.emit(false); return true; },
  /** Loyauté due à l'argent : le niveau du budget, le souvenir d'une coupe, la jalousie devant une faction couverte d'or. */
  budgetLoy(pid, fam) { const p = this.polities[pid], l = this.budgetOf(pid, fam), c = p.budT?.[fam]; let v = this.courtDemand(pid) < 1 ? 0 : BUDGETS[l][2]; if (c != null && this.t - c < CUT_MONTHS) v -= 8 * (1 - (this.t - c) / CUT_MONTHS); if (l < 3 && p.bud && Object.entries(p.bud).some(([f, k]) => k === 3 && f !== fam && this._famN?.[pid]?.has(f))) v -= 3; return v; },
  budgetLearn(pid, fam) { return BUDGETS[this.budgetOf(pid, fam)][3] * this.headMul(pid, fam); },

  // ---------- mois ----------
  chargesMonth() {
    this._famN = {}; for (const x of this.gen.values()) if (x.owner && x.status === 'hired') (this._famN[x.owner] ||= new Set()).add(x.fam);
    for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.alive) continue; for (const k in p.ch || {}) if (!this.holderOf(pid, k)) delete p.ch[k];
      const d = this.chargeForce(pid, this.holderOf(pid, 'diplomatie'), 'diplomatie'); if (d) for (const e of this.embList(pid)) { const r = this.pair(pid, e.q); if (!r.war && r.rel < 60) r.rel = clamp(r.rel + 0.25 * d, -100, 100); }
      if (p.ai) this.aiCharges(pid, p);
    }
  },
  /** Pourvoit les charges vides avec les gens libres, les plus doués d'abord ; keep : combien garder sans poste. */
  fillCharges(pid, keep = 0) { let n = 0; for (const c of this.chargesOf(pid)) { if (c.who || c.dev) continue; const L = this.idleOf(pid, c.t); if (L.length <= keep) break; const x = L[0]; (this.polities[pid].ch ||= {})[c.k] = x.id; x.ch = c.k; x.since = this.t; n++; } return n; },
  aiCharges(pid, p) {
    this.fillCharges(pid); if (this.t % 6 !== pid.charCodeAt(0) % 6) return; const lv = p.net < 0 && p.gold < 400 ? 1 : p.gold > 20000 ? 3 : 2; for (const f of this._famN[pid] || []) if (this.budgetOf(pid, f) !== lv) { (p.bud ||= {})[f] = lv; if (lv < 2) (p.budT ||= {})[f] ??= this.t; }
    if (this.courtRoom(pid) > 2 && p.gold > 600 && p.net > 15 && this.rand() < 0.5) { const c = this.chargesOf(pid).find((x) => !x.who); if (c) { const x = this.mkPerson(pid, c.t === 'war' || c.t === 'sea' ? 'g' : 'v', this.rand() < 0.3, pid); p.gold -= this.hireCost(x, pid); this.fillCharges(pid); } }
  },
};
