// État des routes de terre : chaque tronçon a un niveau, donc une capacité partagée par les convois d'armée, les marchands et le grain, une vitesse et des pertes pour les armées.
// En mer, pas de route : ce qu'un port peut charger dépend de ses quais et des navires présents.
import { RELAY_MUL } from '../data/slots.js';
import { ROUTES_HIST } from '../data/routes_hist.js';
import { NETS } from '../data/reseaux.js';
import { clamp } from './util.js';
import { edgeClosed } from '../climat.js';

/** cap : charges par mois ; k : longueur ressentie ; men : hommes qui y marchent à l'aise ; loss : pertes d'une étape de 170 km ; cost : or pour 100 km, pour atteindre ce niveau. */

export const ROAD = [
  { name: 'Sentier', cap: 90, k: 1.15, men: 2000, loss: 0.012, gun: 1.5 },
  { name: 'Piste', cap: 180, k: 1.05, men: 4000, loss: 0.008, gun: 1.25, cost: 30, m: 4 },
  { name: 'Chemin', cap: 320, k: 0.97, men: 8000, loss: 0.005, gun: 1.1, cost: 60, m: 6 },
  { name: 'Route', cap: 560, k: 0.88, men: 15000, loss: 0.003, gun: 1, cost: 130, m: 8 },
  { name: 'Grande route', cap: 1000, k: 0.78, men: 30000, loss: 0.0015, gun: 1, cost: 280, m: 12 },
];
export const RELAIS_VIDES = 24;   // mois pour remonter des relais pris à l'ennemi
export const ROAD_KEEP = 0.35, FOOD_W = 0.5, CONV_W = 2, NET_WAIT = 36;   // entretien par 100 km et par niveau ajouté ; charge d'un vivre au marché, puis en convoi d'armée
const ENGORGE = 2500, K = 4096, HIST = new Set(ROUTES_HIST.flatMap((R) => R.routes)), key = (a, b) => Math.min(a, b) * K + Math.max(a, b);

export const routes = {
  // ---------- niveaux ----------
  /** Niveau d'origine : les routes de l'histoire et les abords des grandes villes d'abord, un cran de moins en montagne. */
  initRoads() {
    this.roadUp ||= {}; if (!this._re) { const S = this.sites; this._re = new Map(); this.roads.forEach((r, i) => { if (r.kind !== 'land') return; const a = S[r.a], b = S[r.b], t = Math.min(a.tier || 3, b.tier || 3), rough = this.isRough(a) || this.isRough(b), l = HIST.has(r.hi) ? 3 : t <= 2 ? 2 : 1; this._re.set(key(r.a, r.b), { a: r.a, b: r.b, km: r.km, rough: r.dur ?? rough, l0: r.l0 ?? Math.max(0, l - (rough ? 1 : 0)), ri: i }); }); }
    this.roadSync();
  },
  roadSync() { for (const l of this.adj) for (const e of l) e.rl = 0; for (const [k, r] of this._re) { const v = clamp(r.l0 + (this.roadUp[k]?.n || 0), 0, 4); r.l = v; for (const [x, y] of [[r.a, r.b], [r.b, r.a]]) for (const e of this.adj[x]) if (e.to === y && e.kind === 'land') e.rl = v; } this.roadVer = (this.roadVer || 0) + 1; },
  roadAt(a, b) { return this._re?.get(key(a, b)) || null; },
  roadMax(r) { return r.rough ? 3 : 4; },
  roadsOf(i) { const L = []; for (const e of this.adj[i]) if (e.kind === 'land') { const r = this.roadAt(i, e.to); if (r && !L.includes(r)) L.push(r); } return L; },
  /** Tronçons de terre d'un trajet. */
  pathRoads(path) { const n = this.sites.length, L = []; for (let i = 1; i < path.length; i++) if (path[i - 1] < n && path[i] < n) { const r = this.roadAt(path[i - 1], path[i]); if (r && !L.includes(r)) L.push(r); } return L; },
  /** Ports où un trajet charge ou décharge. */
  pathPorts(path) { const n = this.sites.length, L = []; for (let i = 1; i < path.length; i++) if ((path[i - 1] < n) !== (path[i] < n)) L.push(path[i] % n); return L; },
  /** Charges qu'un port peut embarquer chaque mois : quais et navires de son maître. */
  portCap(i) { const s = this.sites[i]; return 80 + 120 * s.lv.port + (s.owner ? 40 * Math.min(8, this.shipsAt(s.owner, s)) : 0); },

  // ---------- charge ----------
  /** Charge de chaque tronçon et de chaque port. Les convois d'armée passent d'abord ; marchands et grain se partagent le reste. */
  roadFlows(all) {
    const L = (this.roadLoad = new Map()), P = (this.portLoad = new Map()), M = (this.convLoad = new Map()), add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    for (const f of this.forces.values()) if (f.conv?.path && f.conv.q) for (const r of this.pathRoads(f.conv.path)) add(M, key(r.a, r.b), f.conv.q * CONV_W);
    for (const x of all) { for (const r of this.pathRoads(x.path)) add(L, key(r.a, r.b), x.w); for (const i of this.pathPorts(x.path)) add(P, i, x.w); }
  },
  /** Part des marchandises qui passe, de 0,35 à 1, et l'endroit qui coince : { k, r (tronçon) ou p (port) }. more : charge ajoutée, sauf là où la route passe déjà (deja). */
  jamOf(path, more = 0, deja = null) {
    let out = { k: 1 }; for (const r of this.pathRoads(path)) { const x = key(r.a, r.b), l = (this.roadLoad?.get(x) || 0) + (deja?.has(x) ? 0 : more); if (!l) continue; const k = clamp((ROAD[r.l].cap - (this.convLoad?.get(x) || 0)) / l, 0.35, 1); if (k < out.k) out = { k, r: [r.a, r.b] }; }
    for (const i of this.pathPorts(path)) { const l = (this.portLoad?.get(i) || 0) + (deja?.has(`p${i}`) ? 0 : more); if (!l) continue; const k = clamp(this.portCap(i) / l, 0.35, 1); if (k < out.k) out = { k, p: i }; } return out;
  },
  /** Les tronçons et les ports qu'un trajet charge déjà. */
  surPath(path) { return new Set([...this.pathRoads(path).map((r) => key(r.a, r.b)), ...this.pathPorts(path).map((i) => `p${i}`)]); },
  roadUse(r) { const k = key(r.a, r.b), l = (this.roadLoad?.get(k) || 0) + (this.convLoad?.get(k) || 0); return { l, cap: ROAD[r.l].cap, u: l / ROAD[r.l].cap }; },
  /** Ce que coûte, en temps ressenti, un passage engorgé : autant que les marchandises qui n'y passeraient pas. */
  gene(l, cap) { return l > cap ? ENGORGE * Math.max(0, Math.min(1.05, Math.log(l / Math.max(1, cap)))) : 0; },
  crowdRoad(a, b, more = 0, deja = null) { const x = key(a, b), r = this._re.get(x), l = (this.roadLoad?.get(x) || 0) + (deja?.has(x) ? 0 : more); return r && l ? this.gene(l, ROAD[r.l].cap - (this.convLoad?.get(x) || 0)) : 0; },
  crowdPort(i, more = 0, deja = null) { const l = (this.portLoad?.get(i) || 0) + (deja?.has(`p${i}`) ? 0 : more); return l ? this.gene(l, this.portCap(i)) : 0; },
  /** Tronçons encombrés, les pires d'abord ; pid : ceux qu'il peut élargir. */
  jams(pid = null) { const L = []; for (const k of new Set([...(this.roadLoad?.keys() || []), ...(this.convLoad?.keys() || [])])) { const r = this._re.get(k); if (!r) continue; const x = this.roadUse(r); if (x.u > 1 && (!pid || this.sites[r.a].owner === pid || this.sites[r.b].owner === pid)) L.push([r, x]); } return L.sort((a, b) => b[1].l - b[1].cap - a[1].l + a[1].cap); },
  /** Vivres de convoi qui peuvent encore passer ce mois-ci sur ce trajet ; les autres armées servies avant ont pris leur part. */
  convRoom(path) { let v = Infinity; for (const r of this.pathRoads(path)) v = Math.min(v, (ROAD[r.l].cap - (this._cm?.get(key(r.a, r.b)) || 0)) / CONV_W); return Math.max(0, v); },
  convTake(path, q) { this._cm ||= new Map(); for (const r of this.pathRoads(path)) { const k = key(r.a, r.b); this._cm.set(k, (this._cm.get(k) || 0) + q * CONV_W); } },
  /** Part d'un convoi que prennent corsaires et flottes de course ennemis sur la partie en mer. */
  convPrey(pid, c) { if (!c.sea) return null; let b = null; for (const R of this.raiders()) { if (!this.atWar(R.o, pid) || !this.passes(c, R.s)) continue; const v = Math.min(0.6, 0.08 * R.n) / (1 + 0.8 * this.seaGuard(pid, R.s)); if (v > 0.03 && (!b || v > b.v)) b = { v, o: R.o }; } return b; },

  // ---------- armées ----------
  /** Longueur ressentie par cette armée : ses canons s'embourbent sur les sentiers, une grande colonne s'étire. */
  marchMul(f, r) { if (!r) return 1; const D = ROAD[r.l], U = this.forceUnits(f), men = U.reduce((a, u) => a + u.men, 0); return (U.some((u) => u.cls === 'art') ? D.gun : 1) * clamp(1 + 0.25 * (men / D.men - 1), 1, 1.5); },
  /** Les étapes d'un trajet : longueur ressentie par cette armée (routes, relief, canons, colonne). */
  /** Relais d'étape du lieu de départ, chez soi ou chez un ami : l'étape paraît d'autant plus courte. */
  relayMul(pid, i) { return RELAY_MUL[this.relaisPour(pid, this.sites[i])]; },
  /** Le niveau des relais d'un lieu pour ce royaume : jamais pour un ennemi, ni pour celui qui vient de prendre la place (chevaux emmenés, écuries brûlées). Qui reprend son bien les retrouve aussitôt. */
  relaisPour(pid, s) { return s.relais && s.owner && !this.relaisVides(s) && (s.owner === pid || this.friendly(pid, s.owner)) ? s.relais : 0; },
  /** Mois avant que les relais d'une place prise ne servent à son nouveau maître ; 0 s'ils servent. */
  relaisVides(s) { const v = s.relP; if (s.occ && this.occupe(s)) return Math.max(1, v ? v.t + RELAIS_VIDES - this.t : 1); return v && v.o !== s.owner ? Math.max(0, v.t + RELAIS_VIDES - this.t) : 0; },
  /** L'étape u → v d'une armée : par la route, ou en barge si c'est plus court. km : vrais kilomètres ; len : poids à la marche. */
  legOf(f, u, v) {
    const e = this.adj[u].find((q) => q.to === v && q.kind === 'land'), R = this.riverLeg(f.owner, u, v);
    const L = e ? { km: e.km, len: this.edgeKm(u, v, e) * this.marchMul(f, this.roadAt(u, v)) / this.relayMul(f.owner, u) } : null;
    const M = R && (!L || R.len < L.len) ? { ...R, river: true } : L, T = this.ferryLeg(f.owner, u, v, f);
    return T && (!M || T.len < M.len) ? { ...T, ferry: true } : M;
  },
  marchLegs(f, u, path) { const sea = this.isFleet(f), L = []; for (const v of path) { if (sea) { const k = this.seaKm(u, v, f.owner); L.push({ u, v, km: k, len: k }); } else { const l = this.legOf(f, u, v); if (l) L.push({ u, v, km: l.km, len: l.len, river: l.river || l.ferry }); } u = v; } return L; },
  /** Mois de marche, rejoués un à un comme à la fin du tour : la météo de chaque saison là où l'on passe, et l'attente au pied des cols fermés. */
  marchMonths(f, legs, done = 0) {
    const sea = this.isFleet(f), S = this.sites; let i = 0, m = 0;
    for (; i < legs.length && m < 120; m++) {
      const mo = (this.month + m) % 12, l = legs[i];
      let budget = this.forceSpeed(f, S[done < l.len / 2 ? l.u : l.v], mo);
      while (budget > 1e-6 && i < legs.length) {
        const g = legs[i]; if (!sea && !done && !g.river && edgeClosed(S[g.u], S[g.v], mo)) break;
        const pas = Math.min(budget, g.len - done); done += pas; budget -= pas;
        if (done >= g.len - 1e-6) { i++; done = 0; }
      }
    }
    return Math.max(1, m);
  },
  /** Vrais kilomètres et mois de marche d'un trajet pour cette armée ou cette flotte. */
  marchEta(f, path) { const L = this.marchLegs(f, f.at, path); return { km: L.reduce((a, l) => a + l.km, 0), m: this.marchMonths(f, L) }; },
  /** Pertes d'une étape : traînards et malades, selon la route, la longueur, la foule, le pays et la hâte. */
  marchLoss(f, r, km = r.km) { const D = ROAD[r.l], s = this.sites[r.b], home = s.owner && this.friendly(f.owner, s.owner), men = this.forceMen(f); return D.loss * (km / 170) * clamp(men / D.men, 1, 3) * (home ? 0.5 : 1) * (f.haste ? 1.5 : 1); },
  marchStep(f, from, to) { const r = this.roadAt(from, to); if (!r) return; const p = Math.min(0.06, this.marchLoss(f, r)); let lost = 0; for (const u of this.forceUnits(f)) { const x = u.men * p, d = Math.min(Math.max(0, u.men - 10), Math.floor(x) + (this.rand() < x % 1 ? 1 : 0)); u.men -= d; lost += d; } f.trail = f.trail?.t === this.t ? { t: this.t, l: r.l, n: f.trail.n + lost } : { t: this.t, l: r.l, n: lost }; this.trailN = (this.trailN || 0) + lost; this.warWear(f.owner, lost); },

  // ---------- travaux ----------
  roadCost(r, to = r.l + 1) { return Math.max(10, Math.round((ROAD[to]?.cost || 0) * (r.km / 100) * (r.rough ? 1.5 : 1) / 5) * 5); },
  /** Ce qui empêche pid d'ouvrir ce chantier (hors argent). */
  roadWhy(r, pid) {
    if (!r) return 'Impossible'; if (r.l >= this.roadMax(r)) return r.rough ? 'La montagne ne permet pas mieux' : 'Déjà au mieux'; if (this.roadUp[key(r.a, r.b)]?.left) return 'Travaux en cours';
    for (const i of [r.a, r.b]) { const o = this.sites[i].owner; if (this.sites[i].siege) return 'Un siège empêche les travaux'; if (o && o !== pid) { const w = this.voieAccord(pid, o); if (w) return `${this.polityName(o)} : ${w}`; } } return null;
  },
  canRoad(a, b, pid = this.player) { const r = this.roadAt(a, b), S = this.sites; if (r && S[a].owner !== pid && S[b].owner !== pid) return 'Aucun bout de cette route n’est à vous'; const w = this.roadWhy(r, pid); return w || (this.polities[pid].gold < this.roadCost(r) ? `Or insuffisant (${this.roadCost(r)})` : null); },
  roadMonths(r) { return ROAD[r.l + 1]?.m || 1; },
  startRoad(r, by) { if (this.polities[by]) this.prendrePied([r.a, r.b], by);   /* les ponts sans maître au bout de la route reviennent à qui la bâtit */ const k = key(r.a, r.b), u = (this.roadUp[k] ||= { n: 0 }); u.left = ROAD[r.l + 1].m; u.by = by; },
  buildRoad(a, b, pid = this.player) { const w = this.canRoad(a, b, pid); if (w) return { ok: false, reason: w }; const r = this.roadAt(a, b); this.polities[pid].gold -= this.roadCost(r); this.startRoad(r, pid); this.recompute(); this.emit(false); return { ok: true, left: ROAD[r.l + 1].m }; },
  /** Confrérie qui tient au moins la moitié des comptoirs du trajet (deux au minimum). */
  pathNet(path) { const n = this.sites.length, c = {}; let t = 0; for (const i of new Set(path.map((u) => u % n))) { const k = this.portHolder(i); if (k) { t++; c[k] = (c[k] || 0) + 1; } } const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return k && c[k] >= 2 && c[k] * 2 >= t ? k : null; },
  /** Consolider tout un trajet : on relève d'un cran ses tronçons les plus faibles. Une confrérie bien disposée qui le tient paie la moitié. */
  roadPlan(path, pid = this.player) {
    const L = this.pathRoads(path), no = (reason) => ({ ok: false, reason }); if (!L.length) return no('Aucun tronçon à terre'); const open = L.filter((r) => r.l < this.roadMax(r) && !this.roadUp[key(r.a, r.b)]?.left); if (!open.length) return no(L.some((r) => this.roadUp[key(r.a, r.b)]?.left) ? 'Travaux en cours' : 'Déjà au mieux partout');
    const lv = Math.min(...open.map((r) => r.l)), W = open.filter((r) => r.l === lv), need = {}; for (const r of W) for (const i of [r.a, r.b]) { const o = this.sites[i].owner; if (o && o !== pid) { const w = this.voieAccord(pid, o); if (w) need[o] = w; } }
    const k = this.pathNet(path), net = k && !this.netBanned(k, pid) && this.netOp(k, pid) >= 20 ? k : null, full = W.reduce((a, r) => a + this.roadCost(r), 0), cost = Math.round(full * (net ? 0.5 : 1)), out = { ok: true, L: W, lv: lv + 1, cost, full, net, left: ROAD[lv + 1].m, need: Object.entries(need) };
    if (!W.some((r) => this.sites[r.a].owner === pid || this.sites[r.b].owner === pid)) return { ...out, ok: false, reason: 'Aucun des tronçons à refaire n’est chez vous' }; if (W.some((r) => this.sites[r.a].siege || this.sites[r.b].siege)) return { ...out, ok: false, reason: 'Un siège empêche les travaux' };
    if (out.need.length) return { ...out, ok: false, reason: `Accord manquant : ${out.need.map(([o, w]) => `${this.polityName(o)} (${w})`).join(', ')}` }; return this.polities[pid].gold < cost ? { ...out, ok: false, reason: `Or insuffisant (${cost})` } : out;
  },
  buildPath(path, pid = this.player) {
    const x = this.roadPlan(path, pid); if (!x.ok) return x; this.polities[pid].gold -= x.cost; const O = new Set(); for (const r of x.L) { this.startRoad(r, pid); for (const i of [r.a, r.b]) { const o = this.sites[i].owner; if (o && o !== pid) O.add(o); } }
    for (const o of O) { const p = this.pair(pid, o); p.rel = clamp(p.rel + 3, -100, 100); } if (x.net) this.shiftOp(x.net, pid, 3); this.recompute(); this.emit(false); return x;
  },
  /** Élargit d'un coup les tronçons encombrés du royaume, les pires d'abord, tant que l'or suffit. */
  jamPlan(pid = this.player) { let cost = 0; const L = []; for (const [r] of this.jams(pid)) { if (this.roadWhy(r, pid)) continue; const c = this.roadCost(r); if (cost + c > this.polities[pid].gold) continue; cost += c; L.push(r); } return { L, cost }; },
  buildJams(pid = this.player) { const x = this.jamPlan(pid); if (!x.L.length) return 0; this.polities[pid].gold -= x.cost; for (const r of x.L) this.startRoad(r, pid); this.recompute(); this.emit(false); return x.L.length; },
  /** Toutes les routes de terre qui touchent le royaume. */
  myRoads(pid = this.player) { return [...this._re.values()].filter((r) => this.sites[r.a].owner === pid || this.sites[r.b].owner === pid); },
  /** Plus court trajet par terre entre deux lieux : ses tronçons, ou []. */
  landPath(from, to) {
    const D = new Map([[from, 0]]), P = new Map(), todo = new Set([from]), seen = new Set();
    while (todo.size) { let u = null; for (const i of todo) if (u === null || D.get(i) < D.get(u)) u = i; todo.delete(u); seen.add(u); if (u === to) break; for (const e of this.adj[u]) { if (e.kind !== 'land' || seen.has(e.to)) continue; const d = D.get(u) + this.edgeKm(u, e.to, e); if (d < (D.get(e.to) ?? Infinity)) { D.set(e.to, d); P.set(e.to, u); todo.add(e.to); } } }
    const path = [to]; while (path[0] !== from && P.has(path[0])) path.unshift(P.get(path[0])); return path[0] === from ? this.pathRoads(path) : [];
  },
  /** Relever d'un cran une liste de tronçons : les moins chers d'abord, tant que l'or suffit. */
  bulkPlan(list, pid = this.player) {
    const open = list.filter((r) => !this.roadWhy(r, pid)).sort((a, b) => this.roadCost(a) - this.roadCost(b)), L = []; let cost = 0, full = 0;
    for (const r of open) { const c = this.roadCost(r); full += c; if (cost + c <= this.polities[pid].gold) { cost += c; L.push(r); } }
    const keep = L.reduce((a, r) => a + ROAD_KEEP * (r.km / 100) / 2 * [r.a, r.b].filter((i) => this.sites[i].owner === pid).length, 0);
    return { open, L, cost, full, keep };
  },
  buildBulk(list, pid = this.player) { const x = this.bulkPlan(list, pid); if (!x.L.length) return 0; this.polities[pid].gold -= x.cost; for (const r of x.L) this.startRoad(r, pid); this.recompute(); this.emit(false); return x.L.length; },
  /** Entretien des niveaux ajoutés, partagé entre les maîtres des deux bouts. */
  roadUpkeep() { for (const p of Object.values(this.polities)) p.roadC = 0; for (const k in this.roadUp) { const u = this.roadUp[k], r = this._re.get(+k); if (!u.n || !r) continue; const c = ROAD_KEEP * (r.km / 100) * u.n / 2; for (const i of [r.a, r.b]) { const p = this.polities[this.sites[i].owner]; if (p) p.roadC += c; } } for (const p of Object.values(this.polities)) p.upkeep += p.roadC; },

  netName(k) { return NETS[k]?.full || k; },
  // ---------- mois ----------
  roadsMonth(notes) {
    const S = this.sites, me = this.player; let dirty = false; const done = {};
    for (const k in this.roadUp) { const u = this.roadUp[k]; if (!u.left || !this.gcFeu(u, u.left) || --u.left > 0) continue; delete u.gc; const r = this._re.get(+k); u.n++; u.left = 0; dirty = true; this.voieNeuve(r.a, r.b); this.roadN = (this.roadN || 0) + 1; if (S[r.a].owner === me || S[r.b].owner === me) (done[u.by] ||= []).push(r); }
    if (dirty) this.roadSync();
    for (const by in done) { const L = done[by], r = L[0], who = by === me ? '' : `, payée par ${this.polities[by] ? this.polityName(by) : this.netName(by)}`; notes.push({ type: 'build', site: r.a, text: L.length === 1 ? `Route ${S[r.a].name} – ${S[r.b].name} refaite : ${ROAD[r.l].name.toLowerCase()}${who}` : `${L.length} tronçons de route refaits${who}` }); }
    // une fois l'an : confréries et royaumes élargissent ce qui les gêne
    if (this.t % 12 === 8) { for (const k in this.nets) this.netRoads(k, notes); for (const p of this.alive()) if (p.ai && p.gold > 1200) { let n = 0; for (const [r] of this.jams(p.id)) { if (n >= 2) break; if (!this.roadWhy(r, p.id) && p.gold > 4 * this.roadCost(r)) { p.gold -= this.roadCost(r); this.startRoad(r, p.id); n++; } } } }
  },
  /** Une confrérie refait à ses frais une route encombrée qu'elle tient, si les maîtres du sol ne la maltraitent pas. */
  netRoads(k, notes) {
    const N = this.nets[k], S = this.sites; if (this.t - (N.road ?? -99) < NET_WAIT) return; let b = null; for (const p of this.alive()) for (const r of p.routes || []) if (!r.stop && r.jam?.r && r.jam.k < 0.85 && this.pathNet(r.path) === k && (!b || r.jam.k < b.jam.k)) b = r; if (!b) return;
    const L = this.pathRoads(b.path).filter((r) => this.roadUse(r).u > 1 && r.l < this.roadMax(r) && !this.roadUp[key(r.a, r.b)]?.left && [r.a, r.b].every((i) => !S[i].siege && (!S[i].owner || (this.netOp(k, S[i].owner) >= 0 && !this.netBanned(k, S[i].owner))))).sort((x, y) => this.roadUse(y).u - this.roadUse(x).u).slice(0, 4); if (!L.length) return;
    N.road = this.t; this.netRoadN = (this.netRoadN || 0) + 1; for (const r of L) this.startRoad(r, k); if (L.some((r) => S[r.a].owner === this.player || S[r.b].owner === this.player)) notes.push({ type: 'gold', site: L[0].a, text: `${this.netName(k)} : la confrérie refait à ses frais la route ${S[b.a].name} – ${S[b.b].name}, trop étroite pour ses caravanes` });
  },
};
