// Choisir ses confréries : deux alliées au plus (la charte), un accord avec chacune, des grandes routes qu'elles seules ouvrent, et des comptoirs qu'elles fondent de proche en proche. Mêmes règles pour les onze et pour tous les royaumes.
import { NETS, RESERVES } from '../data/reseaux.js';
import { MARKETS } from '../data/marches.js';
import { RESOURCES } from '../data/resources.js';
import { POLITIES } from '../data/polities.js';
import { clamp } from './util.js';

export const ALLIEES = 2, ACCORD_REPOS = 24;
/** Les accords possibles ; leur force suit le rang d'alliée (principale ou seconde) et la taille de ses quartiers chez vous. */
export const ACCORDS = {
  transport: { nom: 'Transport', text: (f) => `ses convois vous laissent ${Math.round(20 * f)} % de droits en plus` },
  credit: { nom: 'Prêts', text: (f) => `ses prêts coûtent ${Math.round(50 * f)} % d’intérêts en moins` },
  ateliers: { nom: 'Ateliers', text: (f) => `ateliers ${Math.round(25 * f)} % moins chers, et +${Math.round(30 * f)} % d’or dans les villes où elle vit` },
  chantiers: { nom: 'Ports et relais', text: (f, N) => `${N.land ? 'relais' : N.sea ? 'ports et embarcadères' : 'ports, embarcadères et relais'} ${Math.round(25 * f * (N.land || N.sea ? 1 : 0.6))} % moins chers` },
  nouvelles: { nom: 'Renseignements', text: () => 'vous voyez loin autour de chacun de ses comptoirs' },
};
const PAS = { mer: 13, land: 10, mixte: 10 };

export const alliances = {
  // ---------- alliées ----------
  /** Les confréries alliées d'un royaume, la principale d'abord. */
  alliees(pid = this.player) { const p1 = this.polities[pid]?.confP, L = Object.keys(NETS).filter((k) => this.netPol(k, pid) === 'charte' && !this.netBanned(k, pid)); return L.sort((a, b) => (b === p1) - (a === p1) || (this.nets[a].at?.[pid] ?? 0) - (this.nets[b].at?.[pid] ?? 0) || this.netIn(b, pid) - this.netIn(a, pid)); },
  estAlliee(k, pid = this.player) { return this.alliees(pid).slice(0, ALLIEES).includes(k) && this.netIn(k, pid) > 0 && !this.greve(k, pid); },
  /** Chartes en trop (anciennes parties, traités) : il faut en rendre. */
  chartesDeTrop(pid = this.player) { return Math.max(0, this.alliees(pid).length - ALLIEES); },
  choisirPrincipale(k, pid = this.player) { if (!this.estAlliee(k, pid)) return { ok: false, reason: 'Il faut en faire une alliée présente chez vous' }; this.polities[pid].confP = k; this.recompute(); this.emit(false); return { ok: true }; },
  /** De 0 à 1 : ce que pèse son accord. */
  confForce(k, pid = this.player) { const i = this.alliees(pid).indexOf(k); return i < 0 || i >= ALLIEES || !this.netIn(k, pid) || this.greve(k, pid) ? 0 : (i ? 0.6 : 1) * clamp(0.4 + this.netIn(k, pid) / 10, 0.4, 1); },
  accordDe(k, pid = this.player) { return this.nets[k].acc?.[pid]?.a || null; },
  accordForce(a, k, pid) { return k && this.nets[k].acc?.[pid]?.a === a ? this.confForce(k, pid) : 0; },
  accordNon(k, a, pid = this.player) { if (!ACCORDS[a]) return 'Accord inconnu'; if (!this.estAlliee(k, pid)) return 'Il faut une charte, et qu’elle vive chez vous'; const x = this.nets[k].acc?.[pid]; if (x?.a === a) return 'Déjà en vigueur'; const w = x ? ACCORD_REPOS - (this.t - x.t) : 0; return w > 0 ? `Accord signé récemment : encore ${w} mois` : null; },
  signerAccord(k, a, pid = this.player) { const w = this.accordNon(k, a, pid); if (w) return { ok: false, reason: w }; (this.nets[k].acc ||= {})[pid] = { a, t: this.t }; this.recompute(); this.emit(false); return { ok: true }; },
  /** Rabais de ses alliées sur les ports, embarcadères et relais, en %. */
  confChantier(pid, cat) { if (this.regle < 2 || !this.nets || !['port', 'quai', 'relais'].includes(cat)) return 0; let v = 0; for (const k of this.alliees(pid).slice(0, ALLIEES)) { const N = NETS[k]; if (cat === 'relais' ? N.sea : N.land) continue; v = Math.max(v, 25 * this.accordForce('chantiers', k, pid) * (N.sea || N.land ? 1 : 0.6)); } return Math.round(v); },
  /** Force de l'accord « Ateliers » ; dans une ville précise, il faut que l'alliée y vive. */
  confAtelier(pid, i = null) { if (this.regle < 2 || !this.nets || !pid) return 0; let v = 0; for (const k of this.alliees(pid).slice(0, ALLIEES)) if (i == null || this.nets[k].com[i]) v = Math.max(v, this.accordForce('ateliers', k, pid)); return v; },
  /** Ses deux plus grandes concurrentes : mêmes villes, mêmes produits. */
  rivales(k) { const A = this.nets[k].com; return Object.keys(NETS).filter((o) => o !== k).map((o) => { const B = this.nets[o].com; let n = 0; for (const i in A) if (B[i]) n++; return [o, 2 * n + NETS[k].res.filter((r) => NETS[o].res.includes(r)).length]; }).filter((x) => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]); },

  // ---------- grandes routes ----------
  /** Les confréries reçues sur une grande route, aujourd'hui. */
  reserveesA(r) { const y = this.date.year; return RESERVES[r].par.filter(([, a]) => y >= a).map(([k]) => k); },
  routesDe(k) { return Object.keys(RESERVES).filter((r) => this.reserveesA(r).includes(k) && (RESERVES[r].mk || RESERVES[r].chez.some((q) => this.polities[q]?.alive))); },
  /** La grande route qu'emprunterait une vente de pid vers ce lieu ou ce marché ; null si le passage est libre pour lui. */
  reserve(pid, B, mk = null) {
    if (this.regle < 2) return null;
    for (const r in RESERVES) { const R = RESERVES[r]; if (mk ? R.mk !== mk : !B?.owner || B.owner === pid || !R.chez.includes(B.owner)) continue;
      if (mk) return R.maitre?.includes(pid) || this.gatesOf(mk).some((i) => this.sites[i].owner === pid) ? null : r;
      const x = this.pair(pid, B.owner); return x.coop || x.alliance || x.lord || POLITIES[pid].culture === POLITIES[B.owner].culture ? null : r; }
    return null;
  },
  /** Les alliées de pid qui peuvent l'y conduire. */
  guides(pid, r) { const L = this.reserveesA(r); return this.alliees(pid).slice(0, ALLIEES).filter((k) => L.includes(k) && this.netIn(k, pid) && !this.greve(k, pid)); },
  reserveNon(pid, B, mk = null) { const r = this.reserve(pid, B, mk); return r && !this.guides(pid, r).length ? `route réservée aux alliés des ${this.reserveesA(r).map((k) => NETS[k].name).join(', ')}` : ''; },

  // ---------- comparer avant de signer ----------
  /** Ce que cette confrérie apporte ou apporterait : villes étrangères ouvertes, grandes routes, or estimé par mois. */
  confApport(k, pid = this.player) {
    const S = this.sites, V = Object.keys(this.nets[k].com).map((i) => S[i]).filter((s) => s.owner && s.owner !== pid), pays = new Set(V.map((s) => s.owner)), R = this.routesOf(pid); let or = 0;
    for (const r of R) { const o = !r.mk && S[r.b].owner; if (o && o !== pid && pays.has(o)) { const n = this.netRoute(pid, o), x = clamp(n + 0.12 - (!this.netIn(k, pid) ? 0 : this.netPol(k, pid) === 'charte' ? 0.12 : this.netPol(k, pid) === 'tol' ? 0.04 : 0), -0.3, 0.35); or += Math.max(0, x - n) * (r.v || 0) / (1 + n); } }
    const moy = R.length ? R.reduce((a, r) => a + (r.v || 0), 0) / R.length : 1e9, cap = this.polities[pid].capital, C = S[cap] || S.find((s) => s.owner === pid);
    const ouv = [...pays].filter((q) => this.canTrade(pid, q)).length;
    const G = this.routesDe(k), neuves = G.filter((r) => !this.guides(pid, r).filter((x) => x !== k).length && this.reserve(pid, RESERVES[r].mk ? null : S.find((s) => RESERVES[r].chez.includes(s.owner)), RESERVES[r].mk || null)), vus = new Set(), P = S.filter((s) => s.owner === pid && s.res && s.lv.res > 0 && !RESOURCES[s.res].food && !vus.has(s.res) && vus.add(s.res)).sort((a, b) => RESOURCES[b.res].cat - RESOURCES[a.res].cat).slice(0, 12);
    or += P.slice(0, Math.min(4, ouv)).reduce((a, s) => a + [0, 6, 10, 16][RESOURCES[s.res].cat] * (0.6 + 0.2 * s.lv.res) * (NETS[k].res.includes(s.res) ? 0.2 : 0.1), 0);
    const F = P.length && neuves.length ? this.farSales() : null; for (const r of neuves) { const mk = RESERVES[r].mk, T = mk ? this.gatesOf(mk).map((i) => S[i]) : S.filter((s) => RESERVES[r].chez.includes(s.owner)), d = C ? Math.min(...T.map((s) => Math.hypot(s.x - C.x, s.y - C.y))) : 30; or += P.map((s) => (mk ? this.farGross(pid, s.index, mk, F, false) : [0, 6, 10, 16][RESOURCES[s.res].cat] * (0.6 + 0.2 * s.lv.res)) * 0.3).sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + Math.min(b, 0.6 * moy), 0) / (1 + d / 20); }
    return { villes: V.length, pays: pays.size, routes: G, neuves, or: Math.round(or), chez: this.netIn(k, pid) };
  },

  // ---------- la caisse et les comptoirs ----------
  confPas(k) { return NETS[k].sea ? PAS.mer : NETS[k].land ? PAS.land : PAS.mixte; },
  /** Le prix de son prochain comptoir : plus elle est étendue, plus il faut de capitaux. */
  confCout(k) { return 90 + 12 * Object.keys(this.nets[k].com).length; },
  /** Jusqu'où vont ses gens depuis leurs comptoirs, par les routes et par la mer ; une bonne route rapproche. */
  confVoies(k) {
    const S = this.sites, D = new Map(), Q = [], max = this.confPas(k); for (const i in this.nets[k].com) { D.set(+i, 0); Q.push([0, +i]); }
    while (Q.length) { let m = 0; for (let j = 1; j < Q.length; j++) if (Q[j][0] < Q[m][0]) m = j; const [d, i] = Q.splice(m, 1)[0]; if (d > D.get(i)) continue;
      for (const e of this.adj[i]) { const mer = e.kind !== 'land', s = S[e.to]; if ((mer && NETS[k].land) || (s.owner && this.netBanned(k, s.owner))) continue; const x = d + e.len * (mer ? 0.75 : 1 / (1 + 0.25 * (this.roadAt(i, e.to)?.l || 0))) * (!mer && NETS[k].sea ? 2.5 : 1); if (x <= max && x < (D.get(e.to) ?? 1e9)) { D.set(e.to, x); Q.push([x, e.to]); } } }
    return D;
  },
  /** Payer soi-même son prochain comptoir à l'étranger, là où elle peut aller : plus cher que d'attendre, mais la ville est à votre choix. */
  confFinances(k, pid = this.player) { return this.estAlliee(k, pid) ? this.confChoix(k).filter((x) => x.s.owner !== pid).slice(0, 5).map((x) => x.s) : []; },
  confFinanceOr(k) { return Math.round((6 * this.confCout(k) - 3 * (this.nets[k].or || 0)) / 10) * 10; },
  confFinancer(k, i, pid = this.player) {
    if (!this.estAlliee(k, pid)) return { ok: false, reason: 'Elle doit être votre alliée' }; if (!this.confFinances(k, pid).some((s) => s.index === i)) return { ok: false, reason: 'Elle ne peut pas s’installer là' };
    const c = this.confFinanceOr(k), p = this.polities[pid]; if (p.gold < c) return { ok: false, reason: `Or insuffisant (${c})` }; p.gold -= c; this.nets[k].or = 0; this.nets[k].com[i] = 1; this._np = null; this.shiftOp(k, pid, 4); this.recompute(); this.emit(false); return { ok: true };
  },
  /** Où ouvrirait-elle ? Une place marchande à portée, où l'on fait des affaires et où l'on est bien reçu. */
  confOu(k) { return this.confChoix(k)[0]?.s || null; },
  confChoix(k) {
    const S = this.sites, n = this.nets[k], N = NETS[k], R = [];
    for (const [i, d] of this.confVoies(k)) { const s = S[i], q = s.owner; if (!q || n.com[i] || s.siege || !this.isHub(s) || (N.sea && !s.lv.port)) continue; const o = this.netOp(k, q), ex = this.exclus?.[q] && this.exclu(q); if (o < -5 || this.netPol(k, q) === 'taxe' || (ex && ex.k !== k) || (this.netInv || []).some((x) => x.i === i)) continue;
      const L = this.netsAt(i); if (L.length >= 3) continue; const a = this.cityBusy(s) / (1 + 0.6 * L.length); if (a < 14) continue;
      const x = (Math.min(120, a) + (N.res.includes(s.res) ? 15 : 0)) * (1 + o / 150 + (this.netPol(k, q) === 'charte' ? 0.5 : 0) - 0.1 * (this.polities[q].toll || 0) - (this.warsOf(q).length ? 0.35 : 0)) / (1 + d / 6); if (x > 0) R.push({ s, v: x }); }
    return R.sort((a, b) => b.v - a.v);
  },
  /** Chaque mois : elle met de côté ; la caisse pleine, elle ouvre un comptoir. Ailleurs, la guerre, le siège et le manque d'affaires en ferment. */
  confExtension(notes) {
    const S = this.sites, me = this.player, R = {}; for (const p of Object.values(this.polities)) if (p.alive) for (const r of p.routes || []) if (r.net && !r.stop) R[r.net] = (R[r.net] || 0) + 1;
    for (const k in NETS) {
      const n = this.nets[k], N = NETS[k], C = Object.keys(n.com); let g = 0.12 * Math.min(R[k] || 0, 30);
      for (const i of C) { const s = S[i], q = s.owner; if (!q) continue; const o = this.netOp(k, q); if (o >= 0 && !s.siege) g += 0.2 * Math.min(4, this.quartBusy(k, s) / 25) * (this.netPol(k, q) === 'charte' ? 1.6 : 1); const L = this.netsAt(+i), dur = s.siege ? 0.04 : o < -20 ? 0.01 : n.com[i] === 1 && (this.quartBusy(k, s) < 2.5 || (L.length > 2 && L.every(([x, z]) => x === k || z > 2))) ? 0.005 : 0;
        if (dur && this.rand() < dur) { if (--n.com[i] <= 0) { delete n.com[i]; if (q === me) notes.push({ type: 'gold', site: +i, text: `Les marchands (${N.name}) ferment boutique à ${s.name} : ${s.siege ? 'la guerre est aux portes' : o < -20 ? 'ils se sentent mal reçus' : 'trop peu d’affaires'}` }); } this._np = null; } }
      n.or = Math.min((n.or || 0) + g, 2 * this.confCout(k)); if (n.or < this.confCout(k) || (this.t + k.length) % 3) continue;
      const s = this.confOu(k); if (!s) continue; n.or -= this.confCout(k); n.com[s.index] = 1; this._np = null; n.neufs = (n.neufs || 0) + 1;
      if (s.owner === me) notes.push({ type: 'gold', site: s.index, text: `Des marchands (${N.name}) s’installent à ${s.name}, de leur propre chef` }); else if (this.estAlliee(k, me)) notes.push({ type: 'gold', site: s.index, text: `Vos alliés (${N.name}) s’installent à ${s.name}, chez ${this.polityName(s.owner)}` });
    }
  },

  /** Les visites : ses délégués viennent parler en personne (audiences). */
  confVisite(k, v, d = {}) { this.askLast['conf' + v] = this.t; this.nets[k].vis = this.t; this.asks.push({ id: this.newId('a'), k: 'conf' + v, net: k, t: this.t, c: 0, ...d }); },
  confVisites(notes) {
    const me = this.player, p = this.polities[me]; if (!p.alive || this.regle < 2 || this.t < 2) return;
    if (this.chartesDeTrop() && !p.confTrop) { p.confTrop = 1; notes.push({ type: 'gold', text: 'Deux confréries alliées au plus désormais : choisissez lesquelles garder (Monde, Confréries)' }); }
    if ((p.askMode ?? 2) === 0 || this.asks.length >= 2 || this.asks.some((a) => a.net)) return; const rate = (p.askMode ?? 2) === 1 ? 0.4 : 1, A = this.alliees().slice(0, ALLIEES), libre = (v, n) => this.t - (this.askLast['conf' + v] ?? -99) >= n;
    for (const k of A) if (this.estAlliee(k) && !this.accordDe(k) && libre('accord', 12) && this.rand() < 0.5 * rate) return this.confVisite(k, 'accord');
    for (const k of A) if (this.estAlliee(k) && (this.nets[k].or || 0) > 0.4 * this.confCout(k) && libre('comptoir', 30) && this.rand() < 0.06 * rate) { const L = this.confFinances(k); if (L.length) { const c = this.confFinanceOr(k); if (c <= 0.7 * p.gold) return this.confVisite(k, 'comptoir', { i: L[0].index, c }); } }
    if (A.length < ALLIEES && !this.exclu(me) && libre('offre', this.askLast.confoffre == null ? 0 : 30) && this.rand() < 0.12 * rate) { const L = Object.keys(NETS).filter((k) => this.netIn(k, me) && this.netPol(k, me) === 'tol' && !this.netBanned(k, me) && this.netOp(k, me) >= 0 && this.t - (this.nets[k].vis ?? -99) >= 60).map((k) => [k, this.confApport(k).or + 4 * this.netIn(k, me)]).sort((a, b) => b[1] - a[1]); if (L.length && p.gold >= this.charterCost(L[0][0], me)) this.confVisite(L[0][0], 'offre', { c: this.charterCost(L[0][0], me) }); }
  },

  // ---------- les autres royaumes ----------
  /** Chacun choisit ses alliées : au début d'une partie, puis une fois l'an. */
  aiAlliees(pid, don = false) {
    const p = this.polities[pid]; let L = this.alliees(pid); while (L.length > ALLIEES) { const k = L.pop(); delete this.nets[k].pol[pid]; }
    if (L.length >= (don ? 1 : ALLIEES)) return; const z = (k) => this.netIn(k, pid) * 2 + this.netOp(k, pid) / 6 + 9 * this.routesDe(k).filter((r) => this.reserve(pid, RESERVES[r].mk ? null : this.sites.find((s) => RESERVES[r].chez.includes(s.owner)), RESERVES[r].mk || null) && !this.guides(pid, r).length).length;
    const b = Object.keys(NETS).filter((k) => this.netIn(k, pid) && !L.includes(k) && this.netPol(k, pid) === 'tol' && !this.netBanned(k, pid) && this.netOp(k, pid) >= 0).sort((a, c) => z(c) - z(a))[0]; if (!b) return;
    if (don) { this.nets[b].pol[pid] = 'charte'; this.nets[b].op[pid] = Math.max(35, this.netOp(b, pid)); (this.nets[b].at ||= {})[pid] = this.t - 12; } else if (p.gold < 3 * this.charterCost(b, pid) || !this.setNetPol(b, 'charte', pid).ok) return;
    const m = !!this.nets[b].acc?.[pid]; if (!m) (this.nets[b].acc ||= {})[pid] = { a: POLITIES[pid].profile === 'marchand' || this.rand() < 0.5 ? 'transport' : this.rand() < 0.5 ? 'ateliers' : 'chantiers', t: this.t };
  },
  /** Première fois : chaque royaume a déjà ses habitudes. Une ancienne partie prend le pli au premier mois. */
  confDepart() { if (this.regle < 2) return; this.netSizes(); for (const [pid, p] of Object.entries(this.polities)) if (p.alive && !p.confDep) { p.confDep = 1; if (pid !== this.player) this.aiAlliees(pid, true); } },
};
