// Le traité de paix : un score de guerre de 0 à 100, un prix pour chaque lieu selon ses habitants et ses revenus, des conditions en plus des lieux, et des alliés qui réclament leur part.
import { clamp } from './util.js';
import { POLITIES } from '../data/polities.js';
import { NETS } from '../data/reseaux.js';
import { displayBuilding } from '../data/slots.js';
import { OCC } from './occupation.js';
import { FACT, facNom } from '../data/factions.js';
import { RIVALS } from './society.js';

/** hab, or : ce qui fait un point de prix ; occ : part payée pour un lieu déjà occupé ; fort : prix d'un niveau de fort ; part : participation à partir de laquelle un allié réclame. */
export const TRAITE = { max: 100, hab: 1000, or: 10, occ: 0.5, fort: 2, blanche: 12, part: 0.1, exclu: 120, exclOr: 0.1 };
const PRIX = { tribut: 20, protect: 30, passage: 5, exclu: 15, expel: 10, compt: 8, rompre: 8, fac: 8 };
/** Une faction de chez nous obtient, ou non, le renvoi de sa rivale ; la même faction présente aussi chez nous le prend mal. */
const COUR = { servie: 10, ignoree: -4, parente: -10, exil: 120 };

export const traite = {
  // ---------- ce que vaut un lieu ----------
  /** Revenus bruts du lieu, comme si la paix régnait. */
  orBrut(s) { const o = s.occ; s.occ = null; const P = this.siteParts(s); s.occ = o; return P.craft + P.taxCity + P.taxRural + P.port + P.resGold + P.resBase + P.comptoir; },
  prixLieu(s, occ = !!this.occupe(s)) { const p = s.kind === 'pont' ? 1 + TRAITE.fort * s.lv.def : s.pop / TRAITE.hab + this.orBrut(s) / TRAITE.or; return Math.max(1, Math.round(p * (occ ? TRAITE.occ : 1))); },
  /** Les vrais voisins par terre : on traverse les ponts, les forts et les lieux pas encore nés. */
  voisinsTerre(i) {
    const S = this.sites, vu = new Set([i]), Q = [i], out = new Set(); while (Q.length) for (const e of this.adj[Q.pop()]) { if (e.kind !== 'land' || vu.has(e.to)) continue; vu.add(e.to); const x = S[e.to]; if (x.kind === 'pont' || this.cachee(x)) { if (vu.size < 60) Q.push(e.to); } else if (x.kind !== 'mer') out.add(e.to); }
    return out;
  },
  /** Ce lieu touche-t-il les terres de ces royaumes, ou un lieu de plus (Set) ? */
  toucheTerres(i, qui, plus = null) { for (const j of this.voisinsTerre(i)) if (qui.includes(this.sites[j].owner) || plus?.has(j)) return true; return false; },

  // ---------- la paix sans traité : qui garde quoi ----------
  /** Les lieux occupés que le vainqueur garde : ceux de sa culture d'abord, d'un seul tenant avec ses terres, tant que son avance les paie. */
  annexeAuto(W, L, gap = this.warGap(W, L)) {
    const out = new Set(); if (gap < TRAITE.blanche) return out; let reste = Math.min(TRAITE.max, gap); const S = this.sites, c = this.cultOf(W), tenus = new Set(S.filter((s) => s.occ?.de === L && s.owner === W).map((s) => s.index)), C = [...tenus].map((i) => S[i]).filter((s) => s.kind !== 'pont' && !this.cachee(s)).map((s) => ({ s, p: this.prixLieu(s, true), c: s.culture === c ? 0 : 1 })).sort((a, b) => a.c - b.c || a.p - b.p);
    const chez = (i) => { for (const j of this.voisinsTerre(i)) if (out.has(j) || (S[j].owner === W && !tenus.has(j))) return true; return S[i].lv.port > 0 && S[i].coastal; };
    for (let k = true; k;) { k = false; for (const x of C) if (!out.has(x.s.index) && x.p <= reste && chez(x.s.index)) { out.add(x.s.index); reste -= x.p; k = true; break; } } return out;
  },
  /** À la signature, entre deux royaumes : le vainqueur garde ce que son avance paie, tout le reste revient à son maître. */
  reglerOcc(a, b, notes) {
    const gap = this.warGap(a, b), W = gap >= TRAITE.blanche ? a : gap <= -TRAITE.blanche ? b : null, L = W === a ? b : a, A = W ? this.annexeAuto(W, L, Math.abs(gap)) : null;
    this.rendreOccupes(a, b, notes, { rel: 0, sauf: W === a ? A : null }); this.rendreOccupes(b, a, notes, { rel: 0, sauf: W === b ? A : null }); if (W) this.enclaves([W], [L]); return A ? A.size : 0;
  },
  /** Les ponts et les forts du vaincu qui ne touchent plus aucune de ses terres suivent le pays qui les entoure : pas de taches étrangères. */
  enclaves(camp, foes, prevoir = null) {
    const S = this.sites, out = [], own = (j) => prevoir?.get(j) || S[j].owner;
    for (const s of S) { if (s.kind !== 'pont' || !foes.includes(s.owner) || (prevoir?.has(s.index))) continue; const n = {}; let sien = false; for (const j of this.voisinsTerre(s.index)) { const o = own(j); if (o === s.owner) { sien = true; break; } if (camp.includes(o)) n[o] = (n[o] || 0) + 1; } const to = !sien && Object.keys(n).sort((x, y) => n[y] - n[x])[0]; if (to) out.push([s, to]); }
    if (!prevoir) for (const [s, to] of out) { this.giveSite(s, to, { calm: 3 }); s.building = displayBuilding(s); } return out;
  },

  // ---------- le traité dicté ----------
  /** Les factions de la cour de q que les nôtres veulent voir chassées : { f, par }. Les rivalités sont celles de toutes les cours. */
  rivalesDe(q, me = this.player) {
    const W = this.facPower(me), N = this.facPresentes(me).sort((a, b) => (W[b] || 0) - (W[a] || 0)), out = [];
    for (const f of this.facPresentes(q)) { const a = FACT[f].a, R = RIVALS.filter((r) => r.includes(a)).map((r) => (r[0] === a ? r[1] : r[0])), par = N.find((x) => x !== f && R.includes(FACT[x].a)); if (par) out.push({ f, par }); } return out;
  },
  /** Une faction chassée par traité ne revient pas à cette cour avant dix ans. */
  facBannie(pid, fam) { return (this.polities[pid]?.facBan?.[fam] ?? -1) > this.t; },
  /** Les conditions qu'on peut ajouter aux lieux : { c, nom, dit, cost, why }. */
  conditions(q, me = this.player) {
    const p = this.pair(me, q), P = POLITIES[q], out = [], add = (c, nom, dit, cost, why = null) => out.push({ c, nom, dit, cost, why }), N = (x) => POLITIES[x]?.short || x, lie = p.lord ? 'Déjà lié par un protectorat' : null;
    const taille = this.sites.reduce((a, s) => a + (s.owner === q && !this.occupe(s) && !this.cachee(s) && s.kind !== 'mer' && s.kind !== 'pont' ? this.prixLieu(s, false) : 0), 0);
    for (const { f, par } of this.rivalesDe(q, me)) { add(`fac:${f}`, `Chasser de sa cour : ${facNom(f, q)}`, `Réclamé par une faction rivale de votre cour : ${facNom(par, me)}. Dix ans d’exil. Votre faction y gagne en loyauté ; oubliée, elle s’en plaindra.`, PRIX.fac, this.facSortieNon(f, q) ? 'Sa cour ne tiendrait pas sans elle' : null); out[out.length - 1].par = par; }
    add('tribut', 'Un tribut', `${P.short} vous verse 15 % de ses revenus chaque mois (environ ${Math.max(0, Math.round(0.15 * (this.polities[q].income || 0)))} or).`, PRIX.tribut, lie || (p.chauth ? 'Un tribut existe déjà' : null));
    add('protect', 'Votre protectorat', 'Il garde ses terres, vous suit et vous verse un dixième de ses revenus.', clamp(Math.round(PRIX.protect + taille * 0.25), PRIX.protect, 95), lie || (this.lordOf(q) ? `Il dépend déjà de ${N(this.lordOf(q))}` : this.lordOf(me) ? 'Vous dépendez vous-même d’un autre' : null));
    add('passage', 'Le libre passage', 'Vos armées et vos convois traversent ses terres.', PRIX.passage, p.passage ? 'Déjà accordé' : null);
    for (const k of Object.keys(NETS)) if (this.netIn(k, me)) add(`exclu:${k}`, `L’exclusivité : ${NETS[k].name}`, 'Dix ans durant, cette confrérie tient ses marchés, aucune autre ne s’y installe, et vos marchands y entrent sans droits.', PRIX.exclu, this.netOp(k, me) < 0 ? 'Elle ne vous fait pas confiance' : this.exclu(q) ? 'Une exclusivité existe déjà' : null);
    for (const k of Object.keys(NETS)) if (this.netIn(k, q)) add(`expel:${k}`, `Chasser de chez lui : ${NETS[k].name}`, 'Leurs biens sont saisis par sa cour. Ils vous en tiendront rigueur, et votre réputation en souffre.', PRIX.expel);
    { const C = {}; for (const s of this.sites) if (s.owner === q && s.comptoir && s.comptoir !== me) C[s.comptoir] = (C[s.comptoir] || 0) + 1; for (const r in C) add(`compt:${r}`, `Fermer les comptoirs : ${N(r)}`, `${C[r]} comptoir${C[r] > 1 ? 's' : ''} sur ses côtes. Cette puissance l’apprendra.`, PRIX.compt); }
    for (const x of this.alliesOf(q)) if (x !== me) add(`rompre:${x}`, `Rompre son alliance : ${N(x)}`, 'Il perd cet allié.', PRIX.rompre); return out;
  },
  /** Ce qui ne va pas ensemble. */
  condsNet(conds) { const C = [...new Set(conds)], pro = C.includes('protect'); let ex = null; return C.filter((c) => !(pro && (c === 'tribut' || c === 'passage')) && !(c.startsWith('exclu:') && ex && ex !== c) && (c.startsWith('exclu:') ? (ex = c, true) : true) && !(c.startsWith('expel:') && C.includes(`exclu:${c.slice(6)}`))); },
  signerConditions(q, conds, me, notes) {
    const p = this.pair(me, q), N = (x) => this.polityName(x), dit = (text) => notes.push({ type: 'diplo', p: [me, q], text }), S = this.sites; if (!this.polities[q].alive) return;
    for (const c of conds) {
      const [k, x] = c.split(':');
      if (k === 'tribut') { p.chauth = { by: me, t: this.t }; dit(`${N(q)} vous versera 15 % de ses revenus`); }
      else if (k === 'protect') { if (p.chauth) p.chauth = null; p.lord = me; p.vassal = q; p.passage = true; this._lc = null; dit(`${N(q)} passe sous votre protectorat`); }
      else if (k === 'passage') { p.passage = true; this._pv = (this._pv || 0) + 1; }
      else if (k === 'exclu') { (this.exclus ||= {})[q] = { k: x, by: me, until: this.t + TRAITE.exclu }; for (let n = 0; n < 2; n++) { const s = this.forceCity(x, q); if (s) this.nets[x].com[s.index] = 1; } delete this.nets[x].ban[q]; this.nets[x].pol[q] = 'charte'; (this.nets[x].at ||= {})[q] = this.t; for (const o of this.alliees(q).filter((o) => o !== x).slice(1)) { delete this.nets[o].pol[q]; if (this.nets[o].acc) delete this.nets[o].acc[q]; } this.shiftOp(x, q, 30); this.shiftOp(x, me, 15); this._np = null; dit(`${NETS[x].name} : dix ans d’exclusivité chez ${N(q)}`); }
      else if (k === 'expel') { this.expelNet(x, q, notes); this.shiftOp(x, me, -40); this.polities[me].rep = clamp(this.polities[me].rep - 4, 0, 100); dit(`${N(q)} chasse la confrérie : ${NETS[x].name}`); }
      else if (k === 'compt') { for (const s of S) if (s.owner === q && s.comptoir === x) s.comptoir = null; if (this.polities[x]?.alive) { const r = this.pair(me, x); r.rel = clamp(r.rel - 15, -100, 100); } dit(`${N(q)} ferme les comptoirs de ${N(x)}`); }
      else if (k === 'fac') { if (this.facSortir(x, q).ok) { (this.polities[q].facBan ||= {})[x] = this.t + COUR.exil; dit(`${N(q)} chasse de sa cour : ${facNom(x, me)}`); } }
      else if (k === 'rompre') { this.leaveAlliance(q, x, 0); dit(`${N(q)} rompt avec ${N(x)}`); }
    }
  },
  /** Nos factions jugent le traité : chacune une seule fois, servie ou oubliée. */
  voeuxCour(voeux, conds, me, notes) {
    const servies = new Set(voeux.filter((c) => conds.includes(c.c)).map((c) => c.par)), oubli = new Set(voeux.map((c) => c.par).filter((f) => !servies.has(f))), chassees = new Set(voeux.filter((c) => conds.includes(c.c)).map((c) => c.c.slice(4)));
    for (const x of this.courtOf(me)) { const d = (servies.has(x.fam) ? COUR.servie : oubli.has(x.fam) ? COUR.ignoree : 0) + (chassees.has(x.fam) ? COUR.parente : 0); if (d) x.loy = clamp(x.loy + d, 0, 100); }
    const dit = (L, t) => { if (L.size) notes.push({ type: 'gov', text: `${[...L].map((f) => facNom(f, me)).join(', ')} : ${t}` }); }; dit(servies, `satisfaits du traité, loyauté +${COUR.servie}`); dit(oubli, `déçus, leurs rivaux gardent leur place chez le vaincu, loyauté ${COUR.ignoree}`);
  },
  /** L'exclusivité en vigueur chez q : { k, by, until }, ou null. Une nouvelle guerre l'efface. */
  exclu(q) { const x = this.exclus?.[q]; if (!x) return null; if (x.until <= this.t || !this.polities[x.by]?.alive || this.atWar(x.by, q)) { delete this.exclus[q]; return null; } return x; },

  /** Ce que l'on peut exiger de q. Le score est l'écart entre les deux camps, de 0 à 100. À 100, on impose ; en dessous, il n'accepte que jusqu'à `peut`. */
  demandPlan(q, ids = [], me = this.player, solo = false, conds = []) {
    const G = this.warGroup(q, me), seul = !!G && solo && G.foes.length > 1 && G.lead !== q, chef = !G || seul ? q : G.lead, cibles = !G || seul ? [q] : G.foes, camp = G ? [me, ...(seul ? [] : G.friends)] : [me], S = this.sites, sel = new Set(ids);
    const brut = !G || seul ? this.warGap(me, q) : G.gap, gap = clamp(brut, 0, TRAITE.max), P = this.polities[chef], las = P.weary || 0, impose = gap >= TRAITE.max;
    const seuil = this.seuilPaix(chef, me, seul), ready = impose || gap >= seuil || (gap > 0 && las >= (seul ? 6 : 10)), peut = impose ? TRAITE.max : Math.round(gap * clamp(0.6 + las / 25, 0.6, 1)), sites = [], rendus = [];
    for (const s of S) {
      if (!s.owner || s.kind === 'mer' || this.cachee(s)) continue; const o = this.occupe(s);
      if (o && camp.includes(o.de) && cibles.includes(s.owner)) { rendus.push(s.index); continue; }   // ce qu'ils nous occupent nous revient, sans rien payer
      const tenu = o && camp.includes(s.owner) && cibles.includes(o.de); if (!tenu && (!cibles.includes(s.owner) || o)) continue; if (!tenu && !this.isKnown(s.index)) continue;
      const de = tenu ? o.de : s.owner; sites.push({ i: s.index, de, cost: this.prixLieu(s, !!tenu), par: tenu ? s.owner : null, pont: s.kind === 'pont', capital: this.polities[de].capital === s.index, why: tenu || s.coastal || s.lv.port > 0 || this.toucheTerres(s.index, camp, sel) ? '' : 'Trop loin de chez vous : exigez d’abord un lieu voisin' });
    }
    const K = this.conditions(chef, me), C = new Set(this.condsNet(conds)), total = sites.reduce((a, e) => a + (sel.has(e.i) ? e.cost : 0), 0) + K.reduce((a, c) => a + (C.has(c.c) ? c.cost : 0), 0), left = peut - total;
    return { brut, gap, peut, impose, ready, seuil, seul, chef, cibles, camp, sites, rendus, conds: K, total, left, gold: Math.round(Math.min(P.gold, Math.max(0, left) * Math.max(12, (P.income || 0) / 4))) };
  },
  /** Les ponts et forts qui suivraient ce choix d'eux-mêmes. */
  suivent(P, ids) { const m = new Map(); for (const e of P.sites) m.set(e.i, ids.includes(e.i) ? e.par || this.player : e.de); for (const i of P.rendus) m.set(i, this.sites[i].occ.de); const pont = [...m.keys()].filter((i) => this.sites[i].kind === 'pont' && !ids.includes(i)); for (const i of pont) m.delete(i); return this.enclaves(P.camp, [...P.cibles, ...P.camp.filter((x) => pont.some((i) => this.sites[i].owner === x && this.occupe(this.sites[i])))], m).filter(([s]) => pont.includes(s.index)).map(([s]) => s.index); },
  /** Un traité tout prêt : d'abord ce qu'on occupe déjà, puis ce qui se ferait enfermer, puis les lieux de notre culture, toujours d'un seul tenant. */
  traiteConseil(q, me = this.player, solo = false) {
    const S = this.sites, ids = [], c = this.cultOf(me); let P = this.demandPlan(q, [], me, solo), reste = P.peut; const C = P.sites.filter((e) => !e.pont), siens = new Set(C.filter((e) => !e.par).map((e) => e.i)), pris = new Set();
    for (let k = 0; k < 80; k++) {
      let b = null, bv = -1e9; for (const e of C) { if (pris.has(e.i) || e.cost > reste) continue; const V = [...this.voisinsTerre(e.i)], nous = V.filter((j) => pris.has(j) || (P.camp.includes(S[j].owner) && !this.occupe(S[j]))).length, eux = V.filter((j) => siens.has(j) && !pris.has(j)).length; if (!nous && !(e.par && S[e.i].lv.port > 0)) continue; const v = (e.par ? 4 : 0) + (S[e.i].culture === c ? 2 : 0) + 3 * (nous / Math.max(1, nous + eux)) + (nous && !eux ? 3 : 0) - e.cost / 40; if (v > bv) { bv = v; b = e; } }
      if (!b || bv < 1) break; pris.add(b.i); ids.push(b.i); reste -= b.cost;
    } return ids;
  },
  /** Impose la paix : les lieux choisis, les conditions, et l'or pour le reste si on le demande. Ce qui est occupé et n'est pas choisi est rendu. */
  demand(q, ids, gold = false, me = this.player, solo = false, conds = []) {
    const no = (reason) => ({ ok: false, reason }), S = this.sites; if (!this.atWar(me, q)) return no('Pas en guerre'); conds = this.condsNet(conds); ids = [...new Set(ids)];
    const P = this.demandPlan(q, ids, me, solo, conds); if (!P.ready) return no(`Il refuse encore : menez de ${P.seuil} points au score de guerre, ou attendez qu’il s’épuise`); if (P.total > P.peut) return no(P.impose ? 'Un traité ne peut pas dépasser 100 points' : `Il n’accepte que ${P.peut} points de conditions ; à 100 de score, vous imposez les vôtres`);
    for (const c of conds) { const K = P.conds.find((x) => x.c === c); if (!K || K.why) return no(K?.why || 'Condition impossible'); }
    const E = new Map(P.sites.map((e) => [e.i, e])); if (ids.some((i) => !E.has(i))) return no('Lieu impossible à exiger');
    { const reste = new Set(ids), pris = new Set(); for (let k = true; k;) { k = false; for (const i of reste) if (E.get(i).par || S[i].coastal || S[i].lv.port > 0 || this.toucheTerres(i, P.camp, pris)) { pris.add(i); reste.delete(i); k = true; } } if (reste.size) return no('Certains lieux ne touchent pas vos terres'); }
    const tribute = gold ? P.gold : 0; q = P.chef; if (!ids.length && !tribute && !conds.length && !P.rendus.length) return no('Choisissez un lieu, une condition ou de l’or');
    const voeux = P.conds.filter((c) => c.par && !c.why && (conds.includes(c.c) || c.cost <= P.left));   // ce que nos factions demandaient et qui tenait dans le traité
    const notes = this.pendingNotes || [], G = this.warGroup(q, me), B = this.butin(P.seul ? { foes: [q], friends: [] } : G), pertes = new Map(); B.L = []; for (const d of B.dus) { d.tient = 0; d.occ = []; }
    const rendre = (L, de, n) => { for (const e of P.cibles) for (const x of P.camp) { if (de) this.rendreOccupes(x, e, n, { rel: 0, sauf: L }); else this.rendreOccupes(e, x, n, { rel: 0 }); } };
    rendre(null, false, notes);   // ce qu'ils nous occupent revient à chacun
    for (const i of ids) { const e = E.get(i), s = S[i]; pertes.set(e.de, (pertes.get(e.de) || 0) + (e.pont ? 0 : 1)); if (e.par) { s.occ = null; s.conquered = Math.max(s.conquered || 0, OCC.agite); } else this.giveSite(s, me, { calm: 18 }); s.building = displayBuilding(s); if (!e.pont) B.L.push({ i, de: e.de, par: e.par || me }); }
    rendre(new Set(ids), true, notes); B.ponts = [...ids.filter((i) => E.get(i).pont), ...this.enclaves(P.camp, P.cibles).map(([s]) => s.index)];
    if (P.seul) this.makePeace(me, q, tribute, notes); else this.groupPeace(me, q, tribute, notes);
    this.signerConditions(q, conds, me, notes); this.voeuxCour(voeux, conds, me, notes); this.partageDu = B.L.length ? B : null; if (this.partageDu) B.recl = this.partageJuste(B, me);
    for (const [o, n] of pertes) { if (n) notes.push({ type: 'capture', p: [me, o], text: `${this.polityName(o)} cède ${n} lieu${n > 1 ? 'x' : ''}` }); this.dirty = true; this.capitalOf(o); this.checkAlive(o, notes); }
    this.recompute(); this.emit(true); return { ok: true, n: ids.length, gold: tribute };
  },
};
