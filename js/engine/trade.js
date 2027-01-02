// Commerce : une route relie une exploitation à une ville qui manque de son produit, par les vraies routes et voies maritimes.
// Le trajet est choisi par les marchands : ils évitent les pays ennemis, les détroits fermés et les péages trop lourds.
import { RESOURCES } from '../data/resources.js';
import { FACT } from '../data/factions.js';
import { POLITIES } from '../data/polities.js';
import { edgeClosed } from '../climat.js';
import { FOOD_W } from './routes.js';
import { RELAY_MUL } from '../data/slots.js';
import { Heap } from './campaign.js';
import { clamp, deLieu, KM } from './util.js';
import { reste } from './valeur.js';
import { COLPORTEURS } from './marche.js';

export const TOLLS = [['Légers', 0.04], ['Moyens', 0.09], ['Lourds', 0.18]], OWN = 0.55, ROUTES_MAX = 14;
const ROUTE_MIN = 4, ROUTE_OPEN = 6;   // or par mois : en dessous on ferme ; on n'ouvre qu'au-dessus
const PRICE = [5, 9, 15, 25], FAR = 9000;   // vivres, catégories 1 à 3
// La rapidité : un trajet pèse d'ordinaire 1,5 fois la ligne droite. Plus vite, on vend mieux ; plus c'est précieux, plus cela compte.
const USUEL = 1.5, HATE = [0.5, 0.6, 1, 1.35], DETOUR = 0.12, PORT = 180, MER = 0.6, ALLURE = 400, BASE = 1.15;   // hâte : vivres, catégories 1 à 3 ; escale ; un km de mer ; un marchand fait 400 « km de piste » par mois
export const MARCHAND = { port: PORT, mer: MER, allure: ALLURE };
const price = (r) => PRICE[RESOURCES[r].food ? 0 : RESOURCES[r].cat];
const seg = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };

export const trade = {
  routesOf(pid) { return this.polities[pid]?.routes || []; },
  tollRate(o, pid) { if (!o || o === pid) return 0; const p = this.pair(o, pid); if (p.lord || (p.open?.by === pid && p.open.end > this.t)) return 0; const r = TOLLS[this.polities[o]?.toll ?? 1][1]; return p.alliance ? r / 2 : r; },
  /** Les marchands de pid peuvent-ils traverser les terres de o ? */
  canTrade(pid, o) { if (!o || o === pid) return true; const p = this.pair(pid, o); return !p.war && p.rel > -45; },
  /** Voies de mer, avec les détroits que chacune franchit. Le réseau refait (un canal s'ouvre) les reçoit de nouveau, avec les grandes routes de mer. */
  tradeSea() {
    const net = this.seaNet(); if (this._ts === net) return net; const neuf = !!this._ts; this._ts = net; const st = this.straitList(), S = this.sites;
    net.forEach((l, u) => { for (const e of l) { const x = st.filter((s) => seg(s, S[u], S[e.to]) < 1.6).map((s) => s.index); if (x.length) e.st = x; } }); if (neuf) this.voieNet(); return net;
  },
  /** Meilleurs trajets depuis un lieu : tableaux indexés par lieu (à terre) puis par lieu + n (en mer). */
  /** charge : ce que ce courant ajouterait ; deja : là où il passe déjà (`surPath`) ; arcs : raccourcis à l'essai [lieu, lieu, durée] ; but : s'arrêter une fois là. */
  tradeMap(src, pid, charge = 0, deja = null, arcs = null, but = -1) {
    const S = this.sites, n = S.length, sea = this.tradeSea(), cap = this.oceanCapable(pid), D = new Float64Array(2 * n).fill(Infinity), km = new Float64Array(2 * n), keep = new Float64Array(2 * n).fill(1), wet = new Uint8Array(2 * n), prev = new Int32Array(2 * n).fill(-1), tm = new Float64Array(2 * n), H = new Heap();
    const ok = new Map(), info = (o) => { let v = ok.get(o); if (!v) ok.set(o, v = { ok: this.canTrade(pid, o), r: this.tollRate(o, pid) }); return v; }, hold = new Map(this.straitList().map((s) => [s.index, (this.straitHold || {})[s.index] || null]));
    const go = (u, v, d0, k, f, w, t) => { const d = d0 + DETOUR * k; /* à durée proche, le plus direct */ if (d < D[v]) { D[v] = d; km[v] = km[u] + k; keep[v] = keep[u] * f; wet[v] = w; prev[v] = u; tm[v] = tm[u] + t; H.push(d, v); } };
    D[src] = 0; H.push(0, src);
    while (H.size) {
      const [d, u] = H.pop(); if (d > D[u]) continue; if (d > FAR || u === but) break; const at = u % n, s = S[at];
      if (u < n) {
        for (const e of this.adj[at]) { if (e.kind !== 'land') continue; const t = S[e.to], x = info(t.owner); if (!x.ok) continue; const l = this.pasTerre(at, e), k = l + this.crowdRoad(at, e.to, charge, deja), f = t.owner && t.owner !== s.owner && t.owner !== pid ? 1 - x.r : 1; go(u, e.to, d + k * (1 + 4 * x.r) + (f < 1 ? 900 * x.r : 0), e.km, f, wet[u], l); }
        for (const e of this.riverNbrs(pid, at, true)) { const t = S[e.to], x = info(t.owner), f = t.owner && t.owner !== s.owner && t.owner !== pid ? 1 - x.r : 1; go(u, e.to, d + this.fretFluvial(e) * (1 + 4 * x.r) + (f < 1 ? 900 * x.r : 0), e.km, f, wet[u], this.fretFluvial(e)); }
        for (const [a, b, l] of arcs || []) if (at === a || at === b) { const v = at === a ? b : a, t = S[v], x = info(t.owner), f = t.owner && t.owner !== s.owner && t.owner !== pid ? 1 - x.r : 1; if (x.ok) go(u, v, d + l * (1 + 4 * x.r) + (f < 1 ? 900 * x.r : 0), l, f, wet[u], l); }
        if (s.lv.port > 0) go(u, u + n, d + PORT + this.crowdPort(at, charge, deja), 0, 1, 1, PORT);
      } else {
        for (const e of sea[at]) { if (e.ocean && !cap) continue; const l = e.km * MER * (1 - 0.3 * (e.vk || 0)); let c = l, f = 1, shut = false; for (const x of e.st || []) { const h = hold.get(x); if (!h || h === pid) continue; if (this.atWar(h, pid)) { shut = true; break; } const r = this.tollRate(h, pid); f *= 1 - r; c += 900 * r; } if (!shut) go(u, e.to + n, d + c, e.km, f, 1, l); }
        if (s.lv.port > 0 && info(s.owner).ok) { const x = info(s.owner), f = s.owner && s.owner !== pid ? 1 - x.r : 1; go(u, at, d + PORT + this.crowdPort(at, charge, deja) + 900 * (1 - f), 0, f, 1, PORT); }
      }
    }
    return { D, km, keep, wet, prev, tm, n };
  },
  /** Une étape de caravane : relief, état de la route, grande route animée, et chevaux frais au relais. */
  pasTerre(u, e) { return this.edgeKm(u, e.to, e) * (1 - 0.3 * (e.vk || 0)) / Math.sqrt(RELAY_MUL[this.relaisVides(this.sites[u]) ? 0 : this.sites[u].relais || 0]); },
  /** Le temps d'un trajet marchand, en « km de piste », avec les routes, relais, barges et ports d'aujourd'hui (sans l'attente due à l'encombrement). */
  tempsMarchand(path) {
    const S = this.sites, n = S.length, sea = this.tradeSea(); let t = 0;
    for (let i = 1; i < path.length; i++) {
      const u = path[i - 1], v = path[i], a = u % n, b = v % n;
      if (u < n && v < n) { const e = this.adj[a].find((q) => q.to === b && q.kind === 'land'), x = this.hasQuai(a) && this.hasQuai(b) && this.riverFrom(a).get(b), l = e ? this.pasTerre(a, e) : Infinity, k = x ? x.aval + x.amont + x.can : 0, f = x ? this.fretFluvial({ km: k * this.halage(a, b, k, true) }) : Infinity, m = Math.min(l, f); t += m < Infinity ? m : Math.hypot(S[a].x - S[b].x, S[a].y - S[b].y) * KM * 1.5; }
      else if (u >= n && v >= n) { const e = sea[a].find((q) => q.to === b); t += (e ? e.km * (1 - 0.3 * (e.vk || 0)) : Math.hypot(S[a].x - S[b].x, S[a].y - S[b].y) * KM * 1.25) * MER; } else t += PORT;
    } return t;
  },
  /** Mois de voyage d'un marchand. */
  moisMarchand(tm) { return tm / ALLURE; },
  droit(a, b) { const A = this.sites[a], B = this.sites[b]; return Math.max(150, Math.hypot(A.x - B.x, A.y - B.y) * KM); },
  /** Ce que la rapidité ajoute ou retire à la vente : 1 pour un trajet ordinaire, de 0,45 à 1,9. */
  rapidite(res, a, b, tm, loin = false) { return clamp((USUEL * this.droit(a, b) / Math.max(100, tm)) ** (HATE[RESOURCES[res].food ? 0 : RESOURCES[res].cat] * (loin ? 0.5 : 1)), 0.45, 1.9); },
  /** Un marchand ne fait pas un tour insensé pour livrer à côté. */
  insense(a, b, km) { return km > 3.5 * this.droit(a, b) + 700; },
  /** Vaut-il mieux passer autrement ? Rapidité, péages, barges et engorgement compris : le trajet de M, et le rapport entre ce qu'il vaudrait et ce que vaut l'actuel. */
  vautMieux(pid, r, M, deja = this.surPath(r.path)) {
    const u = r.path[r.path.length - 1]; if (!(M.D[u] < FAR)) return { x: 0 }; const path = this.tradePath(M, u), g = (r.g || 0) / (r.jam?.k || 1);
    return { path, tm: M.tm[u], x: this.valeurTrajet(pid, r, path, M.tm[u], g, deja) / this.valeurTrajet(pid, r, r.path, this.tempsMarchand(r.path), 0, deja) };
  },
  /** Ce que vaut un trajet pour ce courant : rapidité, engorgement, péages et barges. */
  valeurTrajet(pid, r, P, tm, plus, deja) { return this.rapidite(r.res, r.a, r.b, tm, !!r.mk) * this.jamOf(P, plus, deja).k * this.resteApres(pid, r, P) * (1 + this.riverBonus(P)); },
  /** Ce qui reste des marchandises après les péages du chemin (droits d'arrivée à part, les mêmes partout). */
  resteApres(pid, r, path) {
    const S = this.sites, n = S.length, B = S[r.b]; let v = 1, last = pid;
    for (let i = 0; i < path.length; i++) {
      const u = path[i], at = u % n, s = S[at], w = i ? path[i - 1] : -1;
      if (u < n) { if (s.owner && s.owner !== last && s.owner !== pid && (i < path.length - 1 || s.owner !== B.owner)) v *= 1 - this.tollRate(s.owner, pid); if (s.owner) last = s.owner; }
      else if (w >= n) for (const x of this.tradeSea()[w % n].find((e) => e.to === at)?.st || []) { const h = (this.straitHold || {})[x]; if (h && h !== pid) v *= 1 - this.tollRate(h, pid); }
    } return v;
  },
  tradePath(M, b) { const p = []; for (let v = b; v >= 0; v = M.prev[v]) p.unshift(v); return p; },

  // ---------- valeur ----------
  /** Exploitations de chaque produit par région, et routes qui y arrivent déjà. */
  tradeMarket() {
    const make = new Map(), come = new Map(), add = (m, k) => m.set(k, (m.get(k) || 0) + 1);
    for (const s of this.sites) if (s.owner && s.res && s.lv.res > 0) add(make, s.res + '|' + s.region);
    for (const p of Object.values(this.polities)) for (const r of p.routes || []) if (!r.mk) add(come, r.res + '|' + this.sites[r.b].region);
    return { make, come, far: this.farSales() };
  },
  /** Valeur mensuelle avant péages. mine : la route est déjà comptée parmi les arrivages. */
  tradeGross(pid, a, b, tm, wet, K, mine = false, fini = null) {
    const A = fini ? this.produitFini(this.sites[a], fini) : this.sites[a], B = this.sites[b], k = A.res + '|' + B.region, sup = K.make.get(k) || 0, riv = Math.max(0, (K.come.get(k) || 0) - (mine ? 1 : 0));
    const vol = 0.6 + 0.2 * A.lv.res, far = clamp(0.35 + Math.sqrt(2 * this.droit(a, b) / 1900), 0.35, 1.8) * this.rapidite(A.res, a, b, tm), city = clamp(0.5 + Math.sqrt(B.pop / 10000), 0.5, 2), rare = this.regle < 2 || RESOURCES[A.res].food ? 1 / (1 + 0.6 * sup) / (1 + 0.35 * riv) : 0.6 * clamp(this.prixDe(B.region, A.res) - 0.35 * this.prixDe(A.region, A.res), 0, 2.2);
    const bon = 1 + this.nv(pid, 'trade') / 100 + (wet ? 0.1 * this.palaceLv(pid, 'cartes') : 0) + (FACT[this.govOf(pid, A.region)?.fam]?.a === 'marchand' ? 0.15 : 0) + (B.owner !== pid ? 0.04 * this.ambLv(pid, B.owner, 'negociant') + (((e) => e && e.by === pid && e.end > this.t)(this.pair(pid, B.owner).edict) ? 0.15 : 0) : 0);
    return (this.regle < 2 ? 1 : reste(A.res, tm) * (fini ? 1 : this.rendement(A))) * price(A.res) * vol * far * city * rare * (wet ? 1.05 : 1.3) * (RESOURCES[A.res].food ? 1 + 1.4 * this.hungerOf(B) : 1) * bon * (B.owner === pid ? OWN : 1);
  },
  /** Droits d'entrée du pays d'arrivée ; un comptoir sur place en dispense. */
  duty(pid, B) { return !B.owner || B.owner === pid || B.comptoir === pid || (this.exclus?.[B.owner]?.by === pid && this.exclu(B.owner)) ? 0 : this.tollRate(B.owner, pid) * 0.7; },
  isMarket(pid, B) { return B.owner && B.lv.urb >= 2 && !B.siege && (B.owner === pid || (this.canTrade(pid, B.owner) && this.linked(pid, B.owner))); },
  tradeMax(pid) { let c = 0, w = 0; for (const s of this.sites) if (s.owner === pid) { if (s.lv.urb >= 3) c++; w += s.lv.port; } return Math.min(ROUTES_MAX, 2 + Math.round(0.8 * Math.sqrt(c) + 0.7 * Math.sqrt(w))); },
  tradeCost(v) { return Math.round(40 + 3 * v); },
  /** Meilleurs débouchés d'une exploitation. */
  tradeFrom(pid, a, n = 4, K = this.tradeMarket(), fini = null) {
    const A = fini ? this.produitFini(this.sites[a], fini) : this.sites[a]; if (A.owner !== pid || !A.res || A.lv.res < 1 || this.routesOf(pid).some((r) => r.a === a && (r.fini || null) === fini)) return []; const M = this.tradeMap(a, pid), L = [], seen = {};
    for (const B of this.sites) { const b = B.index; if (b === a || B.region === A.region || M.D[b] > FAR || this.insense(a, b, M.km[b]) || !this.isMarket(pid, B) || this.reserveNon(pid, B) || (fini ? B.atel === fini : B.res === A.res && B.lv.res > 0)) continue; const g = this.tradeGross(pid, a, b, M.tm[b], M.wet[b], K, false, fini), v = g * M.keep[b] * (1 - this.duty(pid, B)); if (v >= 2) L.push({ a, b, res: A.res, g, v, km: Math.round(M.km[b]), tm: M.tm[b], sea: M.wet[b], cost: this.tradeCost(v) }); }
    if (!fini) L.push(...this.farFrom(pid, a, M)); L.sort((x, y) => y.v - x.v); const out = L.filter((x) => { const k = x.mk || this.sites[x.b].region; return seen[k] ? false : (seen[k] = 1); }).slice(0, n); for (const x of out) { x.path = this.tradePath(M, x.u ?? x.b); delete x.u; x.jam = this.jamOf(x.path, x.g); x.v *= x.jam.k * BASE * (1 + this.riverBonus(x.path)); } return out;
  },
  /** Idées de routes du royaume : les produits les plus précieux d'abord. */
  tradeIdeas(pid, n = 5, tries = 10) {
    const used = new Set(this.routesOf(pid).map((r) => r.a)), seen = {}, src = this.sites.filter((s) => s.owner === pid && s.res && s.lv.res > 0 && !used.has(s.index) && !s.siege).sort((x, y) => price(y.res) * (0.6 + 0.2 * y.lv.res) - price(x.res) * (0.6 + 0.2 * x.lv.res) || x.index - y.index).filter((s) => (seen[s.res] = (seen[s.res] || 0) + 1) <= 2).slice(0, tries), K = this.tradeMarket(), L = [];
    for (const s of src) { const x = this.tradeFrom(pid, s.index, 1, K)[0]; if (x) L.push(x); } return L.sort((x, y) => y.v - x.v).slice(0, n);
  },
  openRoute(x, pid = this.player) {
    const p = this.polities[pid]; if (!x || p.gold < x.cost || this.routesOf(pid).length >= this.tradeMax(pid) || this.routesOf(pid).some((r) => r.a === x.a) || this.sites[x.a].owner !== pid || this.destStop(pid, x)) return false;
    p.gold -= x.cost; (p.routes ||= []).push({ a: x.a, b: x.b, ...(x.mk ? { mk: x.mk } : {}), res: x.res, path: x.path, km: x.km, sea: x.sea ? 1 : 0, t: this.t }); this.recompute(); this.emit(false); return true;
  },
  closeRoute(k, pid = this.player) { this.routesOf(pid).splice(k, 1); this.recompute(); this.emit(false); },
  setToll(pid, v) { this.polities[pid].toll = clamp(v, 0, 2); this.recompute(); this.emit(false); },

  /** Ce qui arrête des marchandises sur ce trajet : convois coupés, passage refusé, neige, détroit fermé ; '' si la voie est libre. */
  pathStop(pid, path) {
    const S = this.sites, n = S.length; for (let i = 0; i < path.length; i++) {
      const u = path[i], at = u % n, s = S[at], w = i ? path[i - 1] : -1, z = this._cutZ?.length ? this.cutRoad(pid, s, u >= n) : null; if (z) return u < n ? `coupée par ${this.polityName(z)}` : `blocus de ${this.polityName(z)}`;
      if (u < n) { if (!this.canTrade(pid, s.owner)) return `passage refusé par ${this.polityName(s.owner)}`; if (w >= 0 && w < n && !this._noSnow && edgeClosed(S[w], s, this.month)) return 'col fermé par la neige'; } else if (w >= n) for (const x of this.tradeSea()[w % n].find((e) => e.to === at)?.st || []) { const h = (this.straitHold || {})[x]; if (h && h !== pid && this.atWar(h, pid)) return `détroit fermé par ${this.polityName(h)}`; }
    } return '';
  },
  /** Ce que rapporte une route aujourd'hui : péages versés, et raison d'un arrêt éventuel. */
  tradeRun(pid, r, K) {
    const S = this.sites, n = S.length, B = S[r.b], out = { g: 0, v: 0, pay: [], stop: '' }; out.stop = this.destStop(pid, r); if (out.stop) return out;
    out.stop = this.pathStop(pid, r.path); if (out.stop) { if (/neige/.test(out.stop)) out.snow = 1; return out; }
    out.tm = this.tempsMarchand(r.path); out.vite = this.rapidite(r.res, r.a, r.b, out.tm, !!r.mk); let v = out.g = r.mk ? this.farGross(pid, r.a, r.mk, K.far || this.farSales(), true) * out.vite : this.tradeGross(pid, r.a, r.b, out.tm, r.sea, K, true, r.fini || null), last = pid; if (this.regle >= 2) { const pc = (r.net ? 1 : COLPORTEURS.part) * (r.fini ? 1 : Math.max(0.3, this.partCouronne(S[r.a]))) * (r.net && this.aPriv(r.net, 'franc', pid) ? 1.1 : 1); v *= pc; out.g *= pc; } const cut = (o, f) => { if (f > 0) { out.pay.push([o, v * f]); v *= 1 - f; } };
    for (let i = 0; i < r.path.length; i++) {
      const u = r.path[i], at = u % n, s = S[at], w = i ? r.path[i - 1] : -1;
      if (u < n) {
        if (s.owner && s.owner !== last && s.owner !== pid && (i < r.path.length - 1 || s.owner !== B.owner)) cut(s.owner, this.peage(s.owner, pid, r.net)); if (s.owner) last = s.owner;
      } else if (w >= n) for (const x of this.tradeSea()[w % n].find((e) => e.to === at)?.st || []) { const h = (this.straitHold || {})[x]; if (h && h !== pid) cut(h, this.tollRate(h, pid)); }
    }
    cut(B.owner, this.duty(pid, B)); out.v = v * Math.max(0.3, 1 + (out.net = (B.owner ? this.netRoute(pid, B.owner) : 0) + this.holdRoute(pid, r.a, r.b))) * (1 + (out.voie = this.voieBonus(r.path)).b) * BASE * (1 + (out.river = this.riverBonus(r.path))); out.raw = out.g; if (r.jam && r.jam.k < 1) { out.jam = r.jam; out.v *= r.jam.k; out.g *= r.jam.k; for (const x of out.pay) x[1] *= r.jam.k; } if (r.net) out.v *= 1 + 0.2 * this.accordForce('transport', r.net, pid); return out;
  },
  /** Or du commerce de tous les royaumes : p.tradeR (ses routes), p.tollIn (péages et droits reçus). */
  tradeFlows() {
    this.netSizes(); const P = this.polities, K = this.tradeMarket(), n = this.sites.length; this.traffic = new Map(); this.seaTr = new Map(); for (const p of Object.values(P)) { p.tradeR = 0; p.tollIn = 0; }
    // ce que tous veulent faire passer, puis ce qui passe vraiment
    const X = new Map(), all = []; for (const p of Object.values(P)) if (p.alive) { for (const r of p.routes || []) { r.jam = null; const x = this.tradeRun(p.id, r, K); X.set(r, x); if (!x.stop) all.push({ path: r.path, w: x.g + (r.food || 0) * FOOD_W }); } for (const x of p.imports || []) if (x.path && this.importOk(p.id, x)) all.push({ path: x.path, w: this.importCost(p.id, this.sites[x.site], x.km) }); }
    this.roadFlows(all);
    for (const p of Object.values(P)) {
      if (!p.alive || !p.routes) continue;
      for (const r of p.routes) { const x = X.get(r), k = (r.jam = this.jamOf(r.path)).k; if (k < 1) { x.v *= k; x.g *= k; for (const y of x.pay) y[1] *= k; } r.v = Math.round(x.v * 10) / 10; r.g = Math.round(x.g * 10) / 10; r.stop = x.stop; if (x.stop) { r.v = 0; continue; } p.tradeR += r.v; for (const [o, g] of x.pay) if (P[o]) P[o].tollIn += g; r.pay = x.pay; for (const u of r.path) { const m = u < n ? this.traffic : this.seaTr; m.set(u % n, (m.get(u % n) || 0) + x.g); } }
    }
    const mine = new Map(); for (const s of this.sites) if (s.owner) { const l = mine.get(s.owner); if (l) l.push(s); else mine.set(s.owner, [s]); }
    for (const p of Object.values(P)) { p.netG = p.alive ? this.netGold(p.id, mine.get(p.id) || []) : 0; p.trade += p.tradeR + p.netG + (p.grainIn || 0) - (p.grainOut || 0); p.dipIn += p.tollIn; }
    this.voieFlows();
  },

  // ---------- flux ----------
  /** Tous les courants marchands qui passent par un lieu, ou qui suivent une grande route, du plus riche au plus modeste. */
  fluxAt(o) {
    const n = this.sites.length, L = []; for (const p of Object.values(this.polities)) if (p.alive) for (const r of p.routes || []) if (o.kind === 'voie' ? this.voieShare(r.path)[o.id] > 0 : r.path.some((u) => u % n === o.i)) L.push({ p: p.id, r, g: r.g || 0, food: r.food || 0 });
    return L.sort((a, b) => b.g - a.g || b.food - a.food);
  },
  /** Bilan d'une liste de courants : or et vivres du mois, parts par royaume, péages perçus, perte infligée à nos ennemis si l'on coupe ici. */
  fluxSum(L, me = this.player) {
    const by = {}, toll = {}; let g = 0, food = 0, foe = 0, own = 0; for (const x of L) { if (x.r.stop) continue; g += x.g; food += x.food; by[x.p] = (by[x.p] || 0) + x.g; if (x.p === me) own += x.g; else if (this.atWar(me, x.p)) foe += x.r.v || 0; for (const [o, v] of x.r.pay || []) toll[o] = (toll[o] || 0) + v; }
    const top = (m) => Object.entries(m).filter(([, v]) => v >= 0.5).sort((a, b) => b[1] - a[1]).slice(0, 5); return { g, food, foe, own, by: top(by), toll: top(toll) };
  },

  // ---------- mois ----------
  /** Le temps d'un calcul, les trajets en barge de chaque lieu ne sont cherchés qu'une fois. */
  memeEau(fn) { const rn = this._rn; if (rn) return fn(); this._rn = new Map(); try { return fn(); } finally { this._rn = rn; } },
  tradeMonth(notes) { this.memeEau(() => this.tradeMois(notes)); },
  tradeMois(notes) {
    const P = this.polities, S = this.sites, n = S.length, N = (x) => this.polityName(x), K = this.tradeMarket(), attires = []; let calc = 16; this.revoirRoutes();
    for (const p of Object.values(P)) {
      if (!p.routes?.length) continue; if (!p.alive) { p.routes = []; continue; } const me = p.id === this.player;
      p.routes = p.routes.filter((r, k) => {
        const A = S[r.a], B = S[r.b], lost = (why) => { if (me) notes.push({ type: 'gold', site: r.a, text: `Route ${A.name} – ${this.destName(r)} perdue : ${why}` }); return false; };
        if (A.owner !== p.id || (r.fini ? A.atel !== r.fini : A.res !== r.res || A.lv.res < 1)) return lost('plus rien à vendre'); const x = this.tradeRun(p.id, r, K);
        // une route coupée cherche un détour ; les autres revoient leur trajet une fois l'an, ou dès qu'un ouvrage neuf peut les raccourcir
        if (!this.destStop(p.id, r) && calc > 0 && ((x.stop && !x.snow && (this.t + k) % 3 === 0) || r.revoir || (this.t + r.a) % 12 === 0)) {
          calc--; const deja = this.surPath(r.path), M = this.tradeMap(r.a, p.id, (r.g || 0) / (r.jam?.k || 1), deja), u = r.path[r.path.length - 1], neuf = r.revoir; delete r.revoir; const Z = x.stop && !x.snow ? { x: M.D[u] < FAR ? 9 : 0, path: null } : this.vautMieux(p.id, r, M, deja);
          if (Z.x > 1.03) {   // on ne change d'habitudes que si l'on y gagne
            const chez = (P0) => P0.some((q) => q < n && S[q].owner === this.player), avant = !me && chez(r.path); r.path = this.tradePath(M, u); r.km = Math.round(M.km[u]); r.sea = M.wet[u];
            if (!me && neuf && !avant && chez(r.path)) { const y = this.tradeRun(p.id, r, K), g = y.pay.reduce((q, z) => q + (z[0] === this.player ? z[1] : 0), 0); if (!y.stop) attires.push({ r, p: p.id, g, i: r.path.find((q) => q < n && S[q].owner === this.player) }); }
          }
        }
        if (x.stop && !x.snow) { r.off = (r.off || 0) + 1; if (me && r.off === 1) notes.push({ type: 'gold', site: r.a, text: `Route ${A.name} – ${this.destName(r)} coupée : ${x.stop}` }); if (r.off >= 12) return lost(x.stop); } else r.off = 0;
        if (this.regle >= 2 && !x.stop) { r.low = x.v < 2 ? (r.low || 0) + 1 : 0; if (r.low >= 5) return false; }
        if (this.regle < 2 && !me && !x.stop && ((x.v < 2.5 && this.rand() < 0.1) || (!r.mk && (this.t + r.a) % 12 === 0 && this.insense(r.a, r.b, r.km)))) return false; if (!x.stop && B.owner && B.owner !== p.id) { const q = this.pair(p.id, B.owner); q.rel = clamp(q.rel + 0.08, -100, 100); }
        return true;
      });
    }
    if (attires.length) { const L = attires.sort((a, b) => b.g - a.g), g = L.reduce((a, x) => a + x.g, 0); notes.push({ type: 'gold', site: L[0].i, text: `Attirés par vos voies plus rapides, ${L.length > 1 ? `${L.length} courants marchands étrangers passent` : `les marchands de ${N(L[0].p)} (${RESOURCES[L[0].r.res].name.toLowerCase()}) passent`} désormais chez vous${g >= 1 ? ` : +${Math.round(g)} or de péages par mois` : ''}` }); }
    this.voiesMonth(notes); this.tradeRaids(notes);
    for (const [pid, p] of Object.entries(P)) { if (!p.alive) continue; if (this.regle >= 2) { if (p.ai) this.aiPeage(pid); } else if (p.autoTrade) this.merchantsManage(pid, pid === this.player ? notes : null); else if (p.ai) this.aiTrade(pid); }
  },
  /** Un ouvrage qui raccourcit les trajets vient de s'achever ici. */
  voieNeuve(...L) { this._neuf ||= new Set(); for (const i of L) if (i != null) this._neuf.add(i); },
  /** Les courants dont le chemin pourrait passer par là reverront leur trajet dans les prochains mois. */
  revoirRoutes() {
    if (!this._neuf?.size) return; const S = this.sites, d = (a, b) => Math.hypot(S[a].x - S[b].x, S[a].y - S[b].y) * KM, L = [...this._neuf]; this._neuf.clear();
    for (const p of Object.values(this.polities)) if (p.alive) for (const r of p.routes || []) if (!r.revoir) { const D = d(r.a, r.b); if (L.some((i) => d(r.a, i) + d(i, r.b) < 1.2 * D + 120)) r.revoir = 1; }
  },
  /** Part de l'année où aucun col du trajet n'est fermé par la neige. */
  openShare(path) {
    const S = this.sites, n = S.length; let ok = 0;
    for (let m = 0; m < 12; m++) if (!path.some((u, i) => i && u < n && path[i - 1] < n && edgeClosed(S[path[i - 1]], S[u], m))) ok++;
    return ok / 12;
  },
  /** Ce qu'un débouché ou une route rapporte par mois en moyenne sur l'année : péages, détours, encombrement et mois de neige compris. 0 si elle est coupée. */
  routeWorth(pid, x, K, open = false) {
    const k = x.res + '|' + this.sites[x.b].region, avant = K.come.get(k) || 0; if (!open && !x.mk) K.come.set(k, avant + 1);
    this._noSnow = true; const y = this.tradeRun(pid, { a: x.a, b: x.b, mk: x.mk, res: x.res, path: x.path, km: x.km, sea: x.sea, jam: open ? x.jam : null }, K); this._noSnow = false; if (!open && !x.mk) K.come.set(k, avant);
    return y.v * (open ? 1 : x.jam?.k ?? 1) * this.openShare(x.path);
  },
  /** Commerce délégué : les marchands ferment ce qui ne rapporte pas, remplacent par mieux et remplissent les places libres avec les meilleurs débouchés. */
  merchantsManage(pid, notes = null) {
    const p = this.polities[pid], S = this.sites, R = (p.routes ||= []), ferme = [], ouvre = [];
    const nom = (r) => `${S[r.a].name} – ${this.destName(r)}`, drop = (r) => { R.splice(R.indexOf(r), 1); ferme.push(nom(r)); };
    // 1. trois mois de suite sans rien gagner (ou bloquée) : on ferme. La neige, elle, passera.
    let K = this.tradeMarket();
    for (const r of [...R]) { if (r.food) continue; r.low = this.routeWorth(pid, r, K, true) < ROUTE_MIN ? (r.low || 0) + 1 : 0; if (r.low >= 3) drop(r); }
    K = this.tradeMarket();
    const full = () => R.length >= this.tradeMax(pid), payable = (x) => p.gold >= x.cost * 1.5;
    const ouvrir = (x) => { if (!this.openRoute(x, pid)) return false; ouvre.push(`${nom(x)} (+${Math.round(x.w)})`); K = this.tradeMarket(); return true; };
    // 2. chaque route est revue deux fois l'an : un débouché nettement meilleur la remplace
    for (const r of [...R]) {
      if (r.food || (this.t + r.a) % 6) continue;
      const cur = this.routeWorth(pid, r, K, true);
      const i = R.indexOf(r); R.splice(i, 1); const K2 = this.tradeMarket(), x = this.tradeFrom(pid, r.a, 4, K2).map((c) => ({ ...c, w: this.routeWorth(pid, c, K2) })).sort((a, b) => b.w - a.w)[0]; R.splice(i, 0, r);
      if (x && (x.b !== r.b || x.mk !== r.mk) && x.w >= Math.max(ROUTE_OPEN, cur * 1.25 + 2) && payable(x)) { drop(r); ouvrir(x); }
    }
    // 3. les meilleures exploitations libres : toutes passent en revue, les plus précieuses chaque mois
    const used = new Set(R.map((r) => r.a)), libres = S.filter((s) => s.owner === pid && s.res && s.lv.res > 0 && !used.has(s.index) && !s.siege).sort((a, b) => price(b.res) * (0.6 + 0.2 * b.lv.res) - price(a.res) * (0.6 + 0.2 * a.lv.res) || a.index - b.index);
    const tour = libres.slice(8), vues = [...libres.slice(0, 8), ...Array.from({ length: Math.min(12, tour.length) }, (_, k) => tour[(this.t * 12 + k) % tour.length])];
    const idees = vues.map((s) => this.tradeFrom(pid, s.index, 4, K).map((c) => ({ ...c, w: this.routeWorth(pid, c, K) })).sort((a, b) => b.w - a.w)[0]).filter((c) => c && c.w >= ROUTE_OPEN).sort((a, b) => b.w - a.w);
    let n = 0;
    for (const x of idees) {
      if (n >= 3) break; if (!payable(x)) continue;
      if (!full()) { if (ouvrir(x)) n++; continue; }
      // plus de place : la moins bonne cède la sienne si l'écart en vaut la peine
      const pire = R.filter((r) => !r.food).map((r) => ({ r, w: this.routeWorth(pid, r, K, true) })).sort((a, b) => a.w - b.w)[0];
      if (!pire || x.w < pire.w * 1.5 + 3) break; drop(pire.r); if (ouvrir(x)) n++;
    }
    if (ferme.length || ouvre.length) { this.recompute(); const liste = (L) => L.slice(0, 3).join(', ') + (L.length > 3 ? ` et ${L.length - 3} autres` : ''); notes?.push({ type: 'gold', text: `Vos marchands${ferme.length ? ` ferment ${liste(ferme)}` : ''}${ferme.length && ouvre.length ? ' et' : ''}${ouvre.length ? ` ouvrent ${liste(ouvre)}` : ''}` }); }
    return { ferme: ferme.length, ouvre: ouvre.length };
  },
  /** Une route marchande en clair : « Goa – Malacca (poivre) ». */
  routeName(r) { return `${this.sites[r.a].name} – ${this.destName(r)} (${RESOURCES[r.res].name.toLowerCase()})`; },
  /** Tous ceux qui font la course : navires d'un port corsaire et flottes en guerre de course. */
  raiders() { const L = this.corsairPorts().map((s) => ({ o: s.owner, s, n: this.shipsAt(s.owner, s) })); for (const f of this.forces.values()) if (f.task === 'crs' && f.at != null) L.push({ o: f.owner, s: this.sites[f.at], n: this.raidOf(f), f }); return L; },
  /** La course en mer, une seule règle : en guerre elle rapporte gros ; en paix c'est de la piraterie, plus rare, qui brouille et salit la réputation. L'escorte part du port d'embarquement. */
  tradeRaids(notes) {   // chaque attaque dit quelle route a souffert, et la route s'en souvient (hit)
    const L = this.raiders(), S = this.sites, n = S.length, P = this.polities, N = (x) => this.polityName(x), me = this.player; if (!L.length) return;
    for (const p of Object.values(P)) for (const r of p.routes || []) {
      if (!r.sea || r.stop) continue; const i0 = r.path.findIndex((u) => u >= n), port = S[r.path[i0] % n], esc = port.owner === p.id && !port.course ? this.shipsAt(p.id, port) : 0;
      for (const R of L) {
        const o = R.o, war = this.atWar(o, p.id); if (o === p.id || !P[o] || (!war && R.f && P[o].ai) || this.friendly(o, p.id) || (!war && this.pactBlocksWar(o, p.id)) || !this.passes(r, R.s)) continue;
        if (this.rand() > (war ? Math.min(0.45, 0.06 * R.n) : Math.min(0.06, 0.013 * R.n)) / (1 + 0.7 * esc + 0.7 * this.seaGuard(p.id, R.s)) * (1 - Math.min(0.6, this.nv(p.id, 'escort') / 100))) continue;
        if (esc > 0 && this.rand() < 0.12 * esc) { const u = (R.f ? this.forceUnits(R.f) : this.garrisonUnits(R.s)).find((x) => x.cls === 'ship'); if (u && (!R.f || R.f.units.length > 1)) { this.removeUnit(u.id); notes.push({ type: 'battle', p: [o, p.id], rt: { o: p.id, a: r.a, b: r.b }, site: R.s.index, text: `L’escorte de ${p.id === me ? 'votre route' : `${N(p.id)}, route`} ${this.routeName(r)}, coule un corsaire de ${N(o)}` }); } continue; }
        const loot = Math.max(0, Math.floor(Math.min(p.gold, (r.v || 0) * (war ? 4 : 3)))); p.gold -= loot; P[o].gold += loot; this.raidN = (this.raidN || 0) + 1; if (war) { this.addScore(o, p.id, 1); this.prizeN = (this.prizeN || 0) + 1; } else { const q = this.pair(o, p.id); q.rel = clamp(q.rel - 6, -100, 100); q.pirate = { by: o, t: this.t }; P[o].rep = clamp(P[o].rep - 0.5, 0, 100); }
        r.hit = { t: this.t, o, n: loot, s: R.s.index, c: (r.hit?.c || 0) + 1, sum: (r.hit?.sum || 0) + loot };
        if (o === me || p.id === me || !war) { const near = `près ${deLieu(R.s.name)}`, name = this.routeName(r); notes.push({ type: 'gold', site: R.s.index, p: [o, p.id], rt: { o: p.id, a: r.a, b: r.b }, text: p.id === me ? `Corsaires sur votre route ${name} : ${N(o)} prend ${loot} or de marchandises ${near}` : o === me ? `Prise en mer ${near} : vos corsaires saisissent ${loot} or sur la route ${name}, marchands : ${N(p.id)}` : `Corsaires sur la route ${name} · ${N(p.id)} : ${N(o)} prend ${loot} or ${near}` }); } break;
      }
    }
  },
  aiPeage(pid) { const p = this.polities[pid], prof = POLITIES[pid].profile; if (p.ai && this.t % 12 === 0) p.toll = p.gold < 200 && p.net < 10 ? 2 : prof === 'marchand' ? 0 : prof === 'defensif' ? 2 : 1; },
  aiTrade(pid) {
    const p = this.polities[pid], prof = POLITIES[pid].profile; this.aiPeage(pid);
    if (p.gold < 160 || this.routesOf(pid).length >= this.tradeMax(pid) || this.rand() > (prof === 'marchand' ? 0.6 : 0.3)) return;
    const used = new Set(this.routesOf(pid).map((r) => r.a)), L = this.sites.filter((s) => s.owner === pid && s.res && s.lv.res > 0 && !used.has(s.index) && !s.siege); if (!L.length) return;
    // quelques exploitations tirées au sort, les plus précieuses plus souvent
    const T = []; for (let i = 0; i < 2; i++) { let b = null; for (let j = 0; j < 6; j++) { const s = L[Math.floor(this.rand() * L.length)]; if (!b || price(s.res) * s.lv.res > price(b.res) * b.lv.res) b = s; } if (!T.includes(b)) T.push(b); }
    const K = this.tradeMarket(), x = T.map((s) => this.tradeFrom(pid, s.index, 1, K)[0]).filter(Boolean).sort((a, b) => b.v - a.v)[0]; if (x && x.v >= 6 && p.gold > x.cost * 1.8) this.openRoute(x, pid);
  },
};
