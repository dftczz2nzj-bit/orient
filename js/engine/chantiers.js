// Grands chantiers du joueur : un ouvrage se paie comptant, à crédit, par une concession, ou se bâtit à bras d'hommes (soldats, ouvriers nourris, corvée).
// Un chantier non soldé avance au rythme de ce qui y est apporté : l'ouvrage (canal, route, ville, fort…) porte `gc`, le numéro de son chantier.
import { EAUX } from './eaux.js';
import { GRAIN_PRICE } from './grain.js';
import { clamp } from './util.js';
import { CAPT } from './prisonniers.js';
import { ISTHMES } from './canaux.js';

export const GC = {
  soldat: 20,      // or de travaux par mois pour 1 000 soldats
  corvee: 20,      // or de travaux par mois pour 1 000 habitants
  vivre: 0.4,      // or de travaux par vivre donné aux ouvriers
  humeur: 6,       // contentement que coûte la corvée
  perte: 0.001, dur: 0.004,   // hommes perdus par mois, en terrain ordinaire et en terrain dur
  ans: 20, marge: 0.4, pcMax: 0.4, avis: 20,   // concession : durée, bénéfice de la confrérie, part la plus forte de vos gains marchands, opinion qu'il lui faut
};
/** Agrandir une ville : un quartier neuf, deux au plus. */
export const FAUBOURG = { or: [2500, 6000], mois: 18, place: 2500, hab: 300, max: 2 };
const SUR_L_EAU = new Set(['canal', 'isthme', 'lit', 'fleuve', 'lien', 'route', 'cite']);

export const chantiers = {
  // ---------- quartiers neufs ----------
  faubourgPlan(i, pid = this.player) {
    const s = this.sites[i], n = s?.faub || 0, no = (reason) => ({ ok: false, reason });
    if (!s || s.owner !== pid || s.kind !== 'ville') return no('Il faut une ville à vous');
    if (n >= FAUBOURG.max) return no('La ville ne peut plus s’étendre');
    if (s.lv.urb < 2) return no('Il faut un centre urbain de niveau 2');
    if (s.queue.some((q) => q.kind === 'faubourg')) return no('Chantier en cours');
    if (s.siege) return no('Ville assiégée');
    const P = { cost: FAUBOURG.or[n], months: FAUBOURG.mois };
    return this.polities[pid].gold < P.cost ? { ...P, ok: false, reason: `Or insuffisant (${P.cost})` } : { ...P, ok: true };
  },
  faubourg(i, pid = this.player) {
    const P = this.faubourgPlan(i, pid); if (!P.ok) return P;
    this.polities[pid].gold -= P.cost; this.sites[i].queue.push({ kind: 'faubourg', left: P.months, cost: P.cost }); this.recompute(); this.emit(false); return P;
  },
  finirFaubourg(s, notes) {
    s.faub = (s.faub || 0) + 1; if (s.slots < 4) s.slots++;
    if (s.owner) this.addPeople(s, this.cultOf(s.owner), FAUBOURG.hab);
    if (s.owner === this.player) notes.push({ type: 'build', site: s.index, text: `${s.name} : un quartier neuf sort de terre` });
  },

  // ---------- l'ouvrage, quel qu'il soit ----------
  /** Exécute fn comme si l'or ne manquait pas, sans rien afficher ; renvoie [résultat, or dépensé]. */
  sansCompter(fn, pid = this.player) {
    const p = this.polities[pid], g0 = p.gold, B = 1e12; p.gold = B; this.emit = () => {}; this.recompute = () => {};
    try { const r = fn(); return [r, Math.round(B - p.gold)]; } finally { p.gold = g0; delete this.emit; delete this.recompute; }
  },
  /** Prix, durée et nom d'un ouvrage, sans regarder le trésor. q : ses paramètres. */
  ouvragePlan(k, q, pid = this.player) {
    const S = this.sites, n = (i) => S[i].name; q = this.surPlace(k, q, pid); if (!q) return { ok: false, reason: 'Après la cité qui doit y naître', nom: '' };
    return this.sansCompter(() => {
      let P, nom, i;
      if (k === 'canal') { P = this.canalPlan(q.i, q.j, pid); nom = `Canal ${n(q.i)} – ${n(q.j)}`; i = q.i; }
      else if (k === 'isthme') { P = this.isthmePlan(q.k, pid); nom = ISTHMES[q.k].nom; i = this.byId.get(ISTHMES[q.k].a).index; }
      else if (k === 'lit') { P = this.litPlan(q.i, q.j, pid); nom = `Aménager ${P.nom || 'le fleuve'}, ${n(q.i)} – ${n(q.j)}`; i = q.i; }
      else if (k === 'fleuve') { P = this.fleuvePlan(q.nom, q.vers ?? null, pid); nom = `${q.nom} navigable${q.vers != null ? ` jusqu’à ${q.vers.lat != null ? q.vers.nom || 'la cité' : n(q.vers)}` : ''}`; i = P.mere; }
      else if (k === 'lien') { P = this.lienPlan(q.i, q.j, pid); nom = `Route ${n(q.i)} – ${n(q.j)}`; i = q.i; }
      else if (k === 'ville') { P = this.fondPlan(q.lat, q.lon, pid); nom = P.ok ? `Fonder ${q.nom || this.nomVille(q.lat, q.lon, P.cote, pid)}` : 'Fonder une ville'; i = P.mere; }
      else if (k === 'cite') { P = this.citePlan(q.lat, q.lon, pid, undefined, q.bac); nom = q.bac ? q.nom || 'Embarcadère' : P.ok ? `Fonder ${q.nom || this.nomVille(P.lat, P.lon, P.cote, pid, { fluv: true })}` : 'Cité fluviale'; i = P.mere; }
      else if (k === 'fort') { P = this.fortPlan(q.lat, q.lon, q.t, q.colle, pid); nom = P.ok ? this.nomFort(P.lat, P.lon, q.t) : 'Fonder un fort'; i = P.mere; }
      else if (k === 'monument') { P = this.canMonument(q.i, pid); nom = `${this.monumentName(S[q.i])} de ${n(q.i)}`; i = q.i; }
      else if (k === 'faubourg') { P = this.faubourgPlan(q.i, pid); nom = `Quartier neuf à ${n(q.i)}`; i = q.i; }
      else if (k === 'irrig') { P = this.irrigPlan(q.i, pid); nom = `Irrigation à ${n(q.i)}`; i = q.i; }
      else if (k === 'deriv' || k === 'digue' || k === 'aqueduc') { P = this.eauPlan(k, q.i, pid); nom = `${EAUX[k].nom} à ${n(q.i)}`; i = q.i; }
      else if (k === 'terre') { const V = this.valeurPlan(q.i, 'etat', q.res, pid); P = { ...V, months: V.mois }; nom = `Mettre en valeur ${n(q.i)}`; i = q.i; }
      else if (k === 'niv') { const N = this.nivPlan(q, pid); P = N.L.length ? { ok: true, cost: N.L.reduce((a, x) => a + x[2].cost, 0), months: Math.max(...N.L.map((x) => x[2].months)), L: N.L.map(([a, c]) => [a, c]) } : { ok: false, reason: N.why || (N.cours ? 'Chantiers en cours' : 'Déjà fait') }; nom = `${q.L.length} lieux au niveau ${q.to}`; i = (N.L[0] || q.L[0])[0]; }
      else if (k === 'rte') { const N = this.rtePlan(q, pid); P = N.L.length ? { ok: true, cost: N.L.reduce((a, r) => a + this.roadCost(r), 0), months: Math.max(...N.L.map((r) => this.roadMonths(r))), L: N.L.map((r) => [r.a, r.b]) } : { ok: false, reason: N.why || (N.cours ? 'Chantiers en cours' : 'Déjà fait') }; nom = 'Routes'; const r = N.L[0]; i = r ? (S[r.a].owner === pid ? r.a : r.b) : q.L[0][0]; }
      else if (k === 'lot') {
        const L = q.L.map(([a, c]) => [a, c, this.canBuild(a, c, this.lvOf(S[a], c) + 1, pid)]).filter((x) => x[2].ok);
        P = L.length ? { ok: true, cost: L.reduce((a, x) => a + x[2].cost, 0), months: Math.max(...L.map((x) => x[2].months)), n: L.length, L: L.map(([a, c]) => [a, c]) } : { ok: false, reason: q.L.length === 1 ? this.canBuild(q.L[0][0], q.L[0][1], this.lvOf(S[q.L[0][0]], q.L[0][1]) + 1, pid).reason : 'Rien à bâtir' };
        nom = q.nom || (L.length === 1 ? `${this.slotLabel(S[L[0][0]], L[0][1])} à ${n(L[0][0])}` : `${L.length} ouvrages`); i = (L[0] || q.L[0])?.[0];
      } else if (k === 'route') {
        const R = q.L.map(([a, b]) => this.roadAt(a, b)).filter(Boolean), X = this.bulkPlan(R, pid);
        P = X.L.length ? { ok: true, cost: X.cost, months: Math.max(...X.L.map((r) => this.roadMonths(r))), n: X.L.length, L: X.L.map((r) => [r.a, r.b]) } : { ok: false, reason: R.length === 1 ? this.roadWhy(R[0], pid) || 'Impossible' : 'Rien à améliorer' };
        const r = X.L[0] || R[0]; nom = q.nom || (r ? (R.length === 1 ? `Refaire la route ${n(r.a)} – ${n(r.b)}` : `Refaire ${X.L.length} tronçons de route`) : 'Route'); i = r ? (S[r.a].owner === pid ? r.a : r.b) : null;
      } else if (k === 'voie') { P = this.voiePlan(q, pid); nom = q.nom; i = (q.L[0] || q.Q[0])[0]; if (typeof i === 'object') i = i.mere; if (S[i].owner !== pid) i = q.R[0]?.[0] ?? i; } else return { ok: false, reason: 'Ouvrage inconnu', nom: '' };
      return { ...P, nom, site: i ?? null };
    }, pid)[0];
  },
  /** Lance l'ouvrage (l'or est déjà compté) et renvoie les objets en travaux. */
  lancerOuvrage(k, q, pid = this.player) {
    q = this.surPlace(k, q, pid); if (!q) return null; const S = this.sites, dernier = (L) => [L[L.length - 1]];
    if (k === 'canal') return this.creuser(q.i, q.j, pid).ok && dernier(this.canaux_);
    if (k === 'isthme') return this.percer(q.k, pid).ok && dernier(this.canaux_);
    if (k === 'lit') return this.amenager(q.i, q.j, pid).ok && dernier(this.canaux_);
    if (k === 'fleuve') return this.amenagerFleuve(q.nom, q.vers ?? null, pid).ok && dernier(this.canaux_);
    if (k === 'lien') return this.relier(q.i, q.j, pid).ok && dernier(this.liens);
    if (k === 'ville') return this.fonder(q.lat, q.lon, q.nom, pid).ok && dernier(this.fondations);
    if (k === 'cite') return this.fonderCite(q.lat, q.lon, q.nom, pid, q.bac).ok && dernier(this.fondations);
    if (k === 'fort') return this.fonderFort(q.lat, q.lon, q.t, q.colle, pid).ok && dernier(this.fondations);
    if (k === 'voie') return this.voieLancer(q, pid);
    if (k === 'monument') return this.buildMonument(q.i, pid) && dernier(S[q.i].queue);
    if (k === 'faubourg') return this.faubourg(q.i, pid).ok && dernier(S[q.i].queue);
    if (k === 'irrig') return this.irriguer(q.i, pid).ok && dernier(S[q.i].queue);
    if (EAUX[k]) return this.eauFaire(k, q.i, pid).ok && dernier(S[q.i].queue);
    if (k === 'terre') return this.mettreEnValeur(q.i, 'etat', q.res, pid).ok && [S[q.i].mv];
    if (k === 'niv') return this.lancerOuvrage('lot', { L: this.nivPlan(q, pid).L.map(([a, c]) => [a, c]) }, pid);
    if (k === 'rte') return this.lancerOuvrage('route', { L: this.rtePlan(q, pid).L.map((r) => [r.a, r.b]) }, pid);
    if (k === 'lot') return q.L.map(([i, c]) => (this.build(i, c, pid) ? S[i].queue[S[i].queue.length - 1] : null)).filter(Boolean);
    if (k === 'route') { const R = q.L.map(([a, b]) => this.roadAt(a, b)).filter(Boolean), X = this.bulkPlan(R, pid); this.buildBulk(R, pid); return X.L.map((r) => this.roadUp[Math.min(r.a, r.b) * 4096 + Math.max(r.a, r.b)]); }
    return null;
  },

  // ---------- ce qu'on peut y mettre ----------
  /** Les soldats au-delà des quotas, dans les mêmes terres que le chantier, les plus proches d'abord. */
  brasLibres(site, pid = this.player) {
    const s = this.sites[site ?? this.capitalOf(pid)]; if (!s) return [];
    const Z = this.zones(pid), z = Z(s.index);
    return this.spare(pid).L.filter((e) => !e.f && e.u.cls !== 'ship' && Z(e.s.index) === z).sort((a, b) => Math.hypot(a.s.x - s.x, a.s.y - s.y) - Math.hypot(b.s.x - s.x, b.s.y - s.y));
  },
  corveeOr(site, pid = this.player) {
    const s = this.sites[site ?? -1]; if (!s) return 0;
    return this.sites.reduce((a, x) => a + (x.owner === pid && x.region === s.region ? x.pop : 0), 0) / 1000 * GC.corvee;
  },
  /** La confrérie qui prendrait l'ouvrage en concession, et la part de vos gains marchands qu'elle garderait. */
  concession20(k, cost, pid = this.player) {
    const no = (reason) => ({ ok: false, reason }), p = this.polities[pid];
    if (!SUR_L_EAU.has(k)) return no('Seulement pour ce qui sert le commerce : routes, canaux, fleuves');
    const T = Math.max(0, p.tradeR || 0) + Math.max(0, p.tollIn || 0); if (T < 20) return no('Vos marchands gagnent trop peu');
    const N = Object.keys(this.nets).filter((n) => this.netIn(n, pid) && !this.netBanned(n, pid) && this.netOp(n, pid) >= GC.avis).sort((a, b) => this.netOp(b, pid) - this.netOp(a, pid));
    if (!N.length) return no('Aucune confrérie installée chez vous ne vous estime assez');
    const pc = Math.ceil(1000 * cost * (1 + GC.marge) / (GC.ans * 12) / T) / 1000, deja = this.concessions(pid).reduce((a, c) => a + c.pc, 0);
    if (pc + deja > GC.pcMax) return no(`Elle voudrait ${Math.round(100 * pc)} % de vos gains marchands${deja ? `, en plus des ${Math.round(100 * deja)} % déjà cédés` : ''} : trop`);
    return { ok: true, net: N[0], pc, mois: Math.round(pc * T) };
  },
  concessions(pid = this.player) { return this.polities[pid].conc || []; },
  concPay(pid = this.player) { const p = this.polities[pid], T = Math.max(0, p.tradeR || 0) + Math.max(0, p.tollIn || 0); return this.concessions(pid).reduce((a, c) => a + (this.netBanned(c.net, pid) ? 0 : c.pc * T), 0); },

  /** Ouvre un chantier. F : { part (0 à 1 payé), par ('or' | 'credit' | 'conc'), de, ans, men, viv, corvee, budget (or par tour, null : au plus vite), garde (réserve) }. */
  financer(k, q, F, pid = this.player) {
    const P = this.ouvragePlan(k, q, pid), p = this.polities[pid], no = (reason) => ({ ok: false, reason }); if (!P.ok) return no(P.reason);
    const part = clamp(F.part ?? 1, 0, 1), a = Math.round(P.cost * part), men = part < 1 ? F.men || 0 : 0, viv = part < 1 ? F.viv || 0 : 0, corvee = part < 1 && !!F.corvee, mois = part < 1 && F.budget !== undefined && F.budget !== 0; let conc = null;
    const pris = part < 1 ? Math.min(F.pris || 0, this.captLibres(pid)) : 0; if (part < 1 && !(men > 0 || viv > 0 || corvee || mois || pris > 0)) return no('Il faut de l’or ou des bras pour ce qui n’est pas payé');
    if (a > 0 && F.par === 'conc') { conc = this.concession20(k, a, pid); if (!conc.ok) return conc; }
    else if (a > 0 && F.par === 'credit') { const r = this.emprunter(F.de, a, F.ans, pid); if (!r.ok) return r; p.gold -= a; }
    else if (a > 0) { if (p.gold < a) return no(`Or insuffisant (${a})`); p.gold -= a; }
    const g0 = p.gold, [L] = this.sansCompter(() => this.lancerOuvrage(k, q, pid), pid); p.gold = g0;
    if (!L?.length) { if (!conc) p.gold += a; return no('Impossible'); }
    if (conc) { (p.conc ||= []).push({ net: conc.net, pc: conc.pc, reste: GC.ans * 12, nom: P.nom, a }); this.shiftOp?.(conc.net, pid, 5); }
    for (const o of L) if (o.cost != null) o.cost = part >= 1 && F.par !== 'conc' ? o.cost : 0;   // on ne rembourse que ce qui fut payé comptant
    if (part < 1) {
      const c = { id: this.newId('c'), k, nom: P.nom, site: P.site, owner: pid, cost: P.cost, mois: P.months, fait: a, men: [], viv, corvee, pris, t: this.t, budget: F.budget === undefined ? 0 : F.budget, garde: F.garde || 0 };
      (this.gcs ||= []).push(c);
      for (const o of L) { o.gc = c.id; o.m0 = o.reste ?? o.left; }
      this.payerMois(c); if (c.fait >= c.cost - 0.5) this.solder(c); else if (men > 0) this.enrolerBras(c, men);
    }
    this.recompute(); this.emit(false); return { ok: true, nom: P.nom, cost: P.cost, paye: a };
  },
  /** Un emprunt du montant exact. */
  emprunter(from, a, ans, pid = this.player) {
    const l = this.lenders(pid).find((x) => x.from === from); if (!l || l.why) return { ok: false, reason: l?.why || 'Personne pour vous prêter' };
    if (a > this.debtRoom(pid)) return { ok: false, reason: `Vous pouvez encore emprunter ${this.debtRoom(pid)} or` };
    const T = this.pretDe(from, a, ans), p = this.polities[pid]; p.gold += a; (p.debts ||= []).push({ from, a, total: T.total, reste: T.total, pay: T.pay }); return { ok: true, ...T };
  },

  // ---------- les bras ----------
  gcMen(c) { return c.men.reduce((a, [id]) => a + (this.units.get(id)?.men || 0), 0); },
  enrolerBras(c, men) {
    let n = this.gcMen(c);
    for (const e of this.brasLibres(c.site, c.owner)) { if (n >= men) break; e.s.garrison = e.s.garrison.filter((x) => x !== e.u.id); e.u.site = null; c.men.push([e.u.id, e.s.index]); n += e.u.men; }
    return n;
  },
  /** Les soldats rentrent d'où ils viennent, ou dans la ville à vous la plus proche. */
  rendreBras(c, garder = 0) {
    let n = this.gcMen(c), out = 0;
    while (c.men.length && n > garder) {
      const [id, i] = c.men.pop(), u = this.units.get(id); if (!u) continue; n -= u.men; out += u.men; let s = this.sites[i];
      if (s.owner !== c.owner || s.siege) s = this.sites.filter((x) => x.owner === c.owner && x.kind === 'ville' && !x.siege).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
      if (!s) { this.removeUnit(id); continue; } u.site = s.index; s.garrison.push(id);
    }
    return out;
  },
  /** Ce qui entre dans le chantier ce mois-ci, en or de travaux. */
  gcApport(c) {
    const p = this.polities[c.owner], men = this.gcMen(c) / 1000 * GC.soldat, viv = Math.min(c.viv || 0, Math.max(0, p.granary || 0)), cor = c.corvee ? this.corveeOr(c.site, c.owner) : 0;
    const pris = Math.min(c.pris || 0, this.captTotal(c.owner)) / 1000 * CAPT.bras; return { men, viv: viv * GC.vivre, cor, pris, vivres: viv, total: men + viv * GC.vivre + cor + pris };
  },
  /** Mois restants, au mieux. */
  gcReste(c) {
    const L = this.gcOuvrages(c), t = Math.max(1, ...L.map((o) => o.reste ?? o.left)), pj = c.pj && (this.projets_ || []).find((p) => p.id === c.pj), F = pj ? (pj.pause || !pj.tr[c.tr]?.on ? { budget: 0 } : pj) : c;
    if (c.fait >= c.cost) return t; const m = this.moisPourPayer(c.cost - c.fait - (pj?.caisse || 0), F, this.gcApport(c).total, 0, c.owner); return m == null ? null : Math.max(t, m);
  },
  gcOuvrages(c) {
    const L = [...(this.canaux_ || []), ...(this.liens || []), ...(this.fondations || [])].filter((o) => o.gc === c.id && o.reste > 0);
    for (const s of this.sites) for (const q of s.queue) if (q.gc === c.id) L.push(q);
    for (const k in this.roadUp) if (this.roadUp[k].gc === c.id && this.roadUp[k].left) L.push(this.roadUp[k]);
    return L;
  },
  /** L'ouvrage peut-il avancer d'un mois ? Oui s'il est payé, ou si le chantier a de quoi. */
  gcFeu(o, reste) {
    if (!o.gc) return true; const c = (this.gcs || []).find((x) => x.id === o.gc); if (!c) return true;
    const m = Math.max(1, o.m0 || reste); return c.fait + 0.5 >= c.cost * Math.min(1, (m - reste + 1) / m);
  },
  gcMois(notes) {
    for (const c of this.gcs || []) {
      const p = this.polities[c.owner], s = this.sites[c.site], bloque = s && (s.owner !== c.owner || s.siege); if (bloque || c.fait >= c.cost) continue;
      if (!c.pj) this.payerMois(c); const A = this.gcApport(c); p.granary = Math.max(0, (p.granary || 0) - A.vivres); c.fait = Math.min(c.cost, c.fait + A.total);
      const dur = s && (this.isRough(s) || this.harsh(s)) ? GC.dur : GC.perte;
      for (const [id] of c.men) { const u = this.units.get(id); if (u) { const n = Math.min(Math.max(0, u.men - 10), Math.floor(u.men * dur + this.rand())); u.men -= n; c.morts = (c.morts || 0) + n; } }
      if (c.fait >= c.cost && c.men.length) { const n = this.rendreBras(c); c.corvee = false; if (n) notes.push({ type: 'build', site: c.site, text: `${c.nom} : le gros œuvre est fait, ${n.toLocaleString('fr-FR')} soldats rentrent en garnison` }); }
    }
  },
  /** Après les travaux du mois : les chantiers dont l'ouvrage est fini (ou perdu) se ferment. */
  gcFin(notes) {
    for (const c of [...(this.gcs || [])]) if (!this.gcOuvrages(c).length) { this.rendreBras(c); this.gcs.splice(this.gcs.indexOf(c), 1); }
    for (const p of Object.values(this.polities)) if (p.conc?.length) p.conc = p.conc.filter((c) => { if (this.netBanned(c.net, p.id) || --c.reste > 0) return true; if (p.id === this.player) notes.push({ type: 'gold', text: `Concession terminée : ${c.nom} ne vous coûte plus rien` }); return false; });
  },
  /** Changer les moyens d'un chantier ouvert. */
  gcRegler(id, F) {
    const c = (this.gcs || []).find((x) => x.id === id); if (!c) return false;
    if (F.men != null) { const n = this.gcMen(c); if (F.men > n) this.enrolerBras(c, F.men); else this.rendreBras(c, F.men); }
    if (F.viv != null) c.viv = Math.max(0, F.viv); if (F.corvee != null) c.corvee = !!F.corvee; if (F.pris != null) c.pris = Math.min(F.pris, this.captLibres(c.owner, c));
    this.recompute(); this.emit(false); return true;
  },
  /** Payer ce qui manque : comptant (tout ce qu'on peut), ou à crédit. */
  gcPayer(id, par = 'or', de = null, ans = 20) {
    const c = (this.gcs || []).find((x) => x.id === id), p = c && this.polities[c.owner]; if (!c) return { ok: false, reason: 'Chantier fermé' };
    let a = Math.ceil(c.cost - c.fait); if (a <= 0) return { ok: false, reason: 'Déjà payé' };
    if (par === 'credit') { const r = this.emprunter(de, a, ans, c.owner); if (!r.ok) return r; } else { a = Math.min(a, Math.floor(p.gold)); if (a < 1) return { ok: false, reason: 'Trésor vide' }; }
    p.gold -= a; c.fait += a; if (c.fait >= c.cost - 0.5) { c.fait = c.cost; this.rendreBras(c); c.corvee = false; c.viv = 0; }
    this.recompute(); this.emit(false); return { ok: true, a };
  },
  gcAbandon(id) {
    const c = (this.gcs || []).find((x) => x.id === id); if (!c) return false; const garde = (L) => (L || []).filter((o) => o.gc !== id || !(o.reste > 0));
    this.canaux_ = garde(this.canaux_); this.liens = garde(this.liens); this.fondations = garde(this.fondations);
    for (const s of this.sites) if (s.queue.some((q) => q.gc === id)) s.queue = s.queue.filter((q) => q.gc !== id);
    for (const k in this.roadUp) if (this.roadUp[k].gc === id) { this.roadUp[k].left = 0; delete this.roadUp[k].gc; }
    this.rendreBras(c); this.gcs.splice(this.gcs.indexOf(c), 1); this.recompute(); this.emit(true); return true;
  },
  /** Une province dont les habitants sont de corvée. */
  enCorvee(s) { return (this.gcs || []).some((c) => c.corvee && c.owner === s.owner && c.fait < c.cost && this.sites[c.site]?.region === s.region); },

  /** Tout ce qui est en travaux, pour un seul écran : { nom, reste, site, gc, stop, sorte }. */
  enTravaux(pid = this.player) {
    const S = this.sites, L = [], add = (o) => L.push(o);
    for (const c of this.canaux_ || []) if (c.owner === pid && c.reste > 0) add({ sorte: 'eau', nom: this.nomCanal(c), reste: c.reste, site: c.mere ?? c.a, gc: c.gc, stop: c.brins ? { k: 'fleuveStop', d: { k: c.lit } } : { k: 'canalStop', d: { a: c.a, b: c.b } }, arret: c.brins ? S[c.mere].owner !== pid || !!S[c.mere].siege : [c.a, c.b].some((i) => S[i].owner !== pid || S[i].siege) });
    for (const l of this.liens || []) if (l.owner === pid && l.reste > 0) add({ sorte: 'route', nom: `Route ${S[l.a].name} – ${S[l.b].name}`, reste: l.reste, site: l.a, gc: l.gc, stop: { k: 'lienStop', d: { a: l.a, b: l.b } }, arret: [l.a, l.b].some((i) => S[i].owner !== pid || S[i].siege) });
    for (const f of this.fondations || []) if (f.owner === pid) add({ sorte: f.ft ? 'bati' : 'ville', nom: f.bac || f.ft ? f.nom : `Fondation de ${f.nom}`, reste: f.reste, site: f.mere, gc: f.gc, arret: S[f.mere].owner !== pid || !!S[f.mere].siege });
    for (const s of S) if (s.owner === pid) {
      s.queue.forEach((q, k) => { if (q.kind !== 'recruit') add({ sorte: 'bati', nom: `${this.travailNom(s, q)} à ${s.name}`, reste: q.left, site: s.index, gc: q.gc }); });
      if (s.defrR > 0) add({ sorte: 'terre', nom: `Défrichement à ${s.name}`, reste: s.defrR, site: s.index });
      if (s.cdt && s.vie === 'work') { const w = this.nextWork(s); if (w?.months) add({ sorte: 'garnison', nom: `${w.cat === 'redoute' ? `Redoute ${w.lv}` : w.cat === 'wall' ? `Remparts niveau ${w.lv}` : `Défenses niveau ${w.lv}`} à ${s.name}`, reste: w.months, site: s.index }); }
    }
    for (const k in this.roadUp) { const u = this.roadUp[k], r = u.left && this._re.get(+k); if (r && u.by === pid) add({ sorte: 'route', nom: `Route ${S[r.a].name} – ${S[r.b].name} refaite`, reste: u.left, site: S[r.a].owner === pid ? r.a : r.b, gc: u.gc }); }
    const p = this.polities[pid]; if (p.palaceQ) add({ sorte: 'bati', nom: 'Palais', reste: p.palaceQ.left, site: this.capitalOf(pid), palais: p.palaceQ.k });
    return L.sort((a, b) => a.reste - b.reste);
  },
  travailNom(s, q) { return q.kind === 'monument' ? this.monumentName(s) : q.kind === 'faubourg' ? 'Quartier neuf' : q.kind === 'atelier' ? 'Atelier' : EAUX[q.kind] ? EAUX[q.kind].nom : q.kind === 'irrig' ? 'Canaux d’arrosage' : q.cat === 'wall' ? `Enceinte niveau ${q.lv}` : `${this.slotLabel(s, q.cat)}${q.lv > 1 ? `, niveau ${q.lv}` : ''}`; },
  prixVivre: GRAIN_PRICE,
};
