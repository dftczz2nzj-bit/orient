// Grandes routes : communes à tous les royaumes. Elles vivent du passage des marchands, naissent d'elles-mêmes ou sont fondées, prospèrent, déclinent et disparaissent.
import { ROUTES_HIST } from '../data/routes_hist.js';
import { VOIES_HIST } from '../data/voies_hist.js';
import { ROADS } from '../data/sites.js';
import { RESOURCES } from '../data/resources.js';
import { POLITIES } from '../data/polities.js';
import { roadTerrain } from '../roadsprites.js';
import { REGION_LABELS } from '../data/labels.js';
import { PAR_PRODUIT, PAR_RELIEF, GENS_MER, GENS_TERRE, PRINCES, DE_PAYS, DE_MER } from '../data/noms_routes.js';
import { Heap } from './campaign.js';
import { clamp } from './util.js';

export const EQUIP = {
  phare: { name: 'Phare', text: 'guide les navires, éloigne les naufrageurs' },
  puits: { name: 'Puits gardés', text: 'eau sûre sur les pistes du désert' },
  relais: { name: 'Relais de poste', text: 'chevaux frais et abri pour les convois' },
  pont: { name: 'Ponts et bacs', text: 'passage des fleuves par tous les temps' },
  cara: { name: 'Caravansérail', text: 'étape fortifiée pour les caravanes' },
};
export const EQUIP_COST = [180, 420], EQUIP_MONTHS = 6, FOUND_MAX = 3, BORN_MAX = 7, AI_MAX = 7, BORN_WAIT = 72;
const K = 4096, NEAR = 12, hyp = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const voieState = (v) => v.left ? 'en travaux' : v.off ? 'abandonnée' : v.pros < 20 ? 'peu sûre' : v.pros < 40 ? 'modeste' : v.pros < 60 ? 'animée' : v.pros < 78 ? 'prospère' : 'florissante';
const de = (n) => n.startsWith('Le ') ? 'du ' + n.slice(3) : n.startsWith('Les ') ? 'des ' + n.slice(4) : /^([AEIOUÉÈÊÎÔÂŌŪ]|Y[^AEIOUÉ])/i.test(n) ? 'd’' + n : 'de ' + n;
const au = (n) => n.startsWith('Le ') ? 'au ' + n.slice(3) : n.startsWith('Les ') ? 'aux ' + n.slice(4) : 'à ' + n;
const PRES = { de: ['de', 'st', 'pl', 'ch'], st: ['st', 'de', 'pl', 'mo'], mo: ['mo', 'ch', 'st', 'pl'], ne: ['ne', 'mo', 'st', 'pl'], ri: ['ri', 'tr', 'pl', 'ch'], tr: ['tr', 'ri', 'pl', 'ch'], ch: ['ch', 'pl', 'ri', 'mo'], pl: ['pl', 'ri', 'st', 'ch'] }, DRAWN = new Set(ROUTES_HIST.map((R) => R.id));
const SEAS = REGION_LABELS.filter((l) => l[3] === 'sea' && DE_MER[l[0]]);
let HIST = null;   // tracés historiques : la carte ne change pas, on ne les calcule qu'une fois

export const voies = {
  // ---------- tracés ----------
  /** Chemin neutre entre deux lieux, par terre, par mer ou les deux ; `fav` : tronçons historiques préférés. */
  voieLeg(a, b, mode, fav) {
    const S = this.sites, n = S.length, sea = this.seaNet(), D = new Float64Array(2 * n).fill(Infinity), prev = new Int32Array(2 * n).fill(-1), H = new Heap(), go = (u, v, d) => { if (d < D[v]) { D[v] = d; prev[v] = u; H.push(d, v); } };
    D[a] = 0; H.push(0, a);
    while (H.size) {
      const [d, u] = H.pop(); if (d > D[u]) continue; if (u === b) break; const at = u % n;
      if (u < n) { for (const e of this.adj[at]) if (e.kind === 'land') go(u, e.to, d + e.km * (fav?.has(at * K + e.to) ? 0.45 : mode === 'mer' ? 3 : 1)); if (mode && S[at].coastal) go(u, u + n, d + 150); }
      else { for (const e of sea[at]) go(u, e.to + n, d + e.km * 0.6); if (S[at].coastal) go(u, at, d + 150); }
    }
    if (D[b] === Infinity) return null; const p = []; for (let v = b; v >= 0; v = prev[v]) p.unshift(v); return p;
  },
  voieJoin(L) { const p = []; for (const q of L) for (const u of q) if (p[p.length - 1] !== u) p.push(u); return p; },
  voieKm(path) { const n = this.sites.length, sea = this.seaNet(); let l = 0, w = 0; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; if ((a < n) !== (b < n)) continue; const e = (a < n ? this.adj[a] : sea[a % n]).find((x) => x.to === b % n && (a >= n || x.kind === 'land')), k = e ? e.km : 0; if (a < n) l += k; else w += k; } return { km: Math.round(l + w), sea: w > l }; },
  histVoies() {
    if (HIST) return HIST; const by = new Map(this.sites.map((s) => [s.name, s.index])), fav = new Map(ROUTES_HIST.map((R) => { const F = new Set(); for (const q of R.routes) { const [a, b] = ROADS[q]; F.add(a * K + b); F.add(b * K + a); } return [R.id, F]; }));
    return (HIST = VOIES_HIST.map((V) => { const et = V.et.map((n) => by.get(n)).filter((i) => i != null), L = []; for (let i = 1; i < et.length; i++) { const p = this.voieLeg(et[i - 1], et[i], V.mode, fav.get(V.id)); if (p) L.push(p); } const path = this.voieJoin(L); return { V, et, path, ...this.voieKm(path) }; }));
  },
  initVoies() {
    this.voies = {}; for (const h of this.histVoies()) { const p = h.V.pros[this.era - 1]; this.voies[h.V.id] = { id: h.V.id, nom: h.V.nom, h: 1, et: [...h.et], path: [...h.path], km: h.km, sea: h.sea ? 1 : 0, pros: p, off: p ? 0 : 1, t: 0, by: null, eq: {}, low: 0 }; }
    for (const v of Object.values(this.voies)) this.voieLook(v);
    this.voieNet();
  },
  voieList(all) { return Object.values(this.voies || {}).filter((v) => all || (!v.off && !v.left)); },
  /** Inscrit les grandes routes sur les liaisons de la carte : les marchands les préfèrent. */
  voieNet() {
    const n = this.sites.length, sea = this.seaNet(); this.vE = new Map(); for (const L of [this.adj, sea]) for (const l of L) for (const e of l) if (e.vk) e.vk = 0;
    for (const v of this.voieList(true)) if (!v.left) for (let i = 1; i < v.path.length; i++) {
      const a = v.path[i - 1], b = v.path[i]; if ((a < n) !== (b < n)) continue; const L = a < n ? this.adj : sea;
      for (const [x, y] of [[a, b], [b, a]]) { const k = x * K + y; let l = this.vE.get(k); if (!l) this.vE.set(k, l = []); if (!l.includes(v.id)) l.push(v.id); if (!v.off) for (const e of L[x % n]) if (e.to === y % n && (x >= n || e.kind === 'land')) e.vk = Math.max(e.vk || 0, v.pros / 100); }
    }
  },
  /** Part d'un trajet marchand qui suit chaque grande route. */
  voieShare(path) {
    const n = this.sites.length, m = {}; let t = 0; if (!this.vE) this.voieNet(); for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; if ((a < n) !== (b < n)) continue; t++; for (const id of this.vE.get(a * K + b) || []) m[id] = (m[id] || 0) + 1; }
    for (const id in m) m[id] /= t || 1; return m;
  },
  /** Bénéfice d'un marchand qui suit une grande route : jusqu'à +25 %. */
  voieBonus(path) { let b = 0, id = null; const m = this.voieShare(path); for (const k in m) { const v = this.voies[k]; if (!v || v.off || v.left) continue; const x = 0.25 * m[k] * v.pros / 100; if (x > b) { b = x; id = k; } } return { b, id }; },

  // ---------- état ----------
  /** Tronçons entre étapes : ouverts, ou coupés et pourquoi. */
  voieLegs(v) {
    const S = this.sites, L = []; for (let i = 1; i < v.et.length; i++) {
      const a = S[v.et[i - 1]], b = S[v.et[i]], x = a.owner, y = b.owner; let why = '';
      if (a.siege || b.siege) why = `siège ${de((a.siege ? a : b).name)}`; else if (x && y && x !== y) { const p = this.pair(x, y); if (p.war) why = `guerre entre ${POLITIES[x].short} et ${POLITIES[y].short}`; else if (p.rel <= -45) why = `${POLITIES[x].short} et ${POLITIES[y].short} se ferment leurs frontières`; } L.push({ a: a.index, b: b.index, why });
    } return L;
  },
  voieKeeper(v) { const c = {}; for (const i of v.et) { const o = this.sites[i].owner; if (o) c[o] = (c[o] || 0) + 1; } for (const o in c) if (c[o] * 2 > v.et.length) return o; return null; },
  voieGuards(v) { let n = 0; for (const f of this.forces.values()) { if (f.at == null) continue; if (f.auto && (f.auto.k === 'voie' || f.auto.k === 'escorte') ? f.auto.to === v.id && v.et.includes(f.at) : f.task === 'pat' && v.sea && v.et.some((i) => hyp(this.sites[i], this.sites[f.at]) < 4)) n++; } return Math.min(3, n); },
  voieRivals(v) { const S = this.sites, a = S[v.et[0]], b = S[v.et[v.et.length - 1]]; return this.voieList().filter((r) => { if (r === v || r.sea === v.sea) return false; if (v.h && r.h && VOIES_HIST.find((q) => q.id === v.id).riv?.includes(r.id)) return true; const c = S[r.et[0]], d = S[r.et[r.et.length - 1]]; return (hyp(a, c) < NEAR && hyp(b, d) < NEAR) || (hyp(a, d) < NEAR && hyp(b, c) < NEAR); }); },
  /** Tout ce qui fait vivre ou mourir une route, et la prospérité vers laquelle elle tend. */
  voieInfo(v) {
    const legs = this.voieLegs(v), open = legs.filter((l) => !l.why).length / (legs.length || 1), tr = this.voieTr?.[v.id] || { n: 0, v: 0 }, mk = 1 - Math.exp(-18 * tr.v / Math.max(250, this._vw || 0)), eq = Object.values(v.eq).reduce((a, e) => a + e.l, 0) / (2 * v.et.length), guard = this.voieGuards(v), keeper = this.voieKeeper(v), H = v.h ? VOIES_HIST.find((q) => q.id === v.id) : null;
    let rival = 0, riv = null; if (!v.off) for (const r of this.voieRivals(v)) { const d = 0.3 * (r.pros - v.pros); if (d > rival) { rival = d; riv = r; } }
    const sack = v.et.filter((i) => this.sites[i].pillaged > 0).length / v.et.length;
    let goal = (H ? H.base || 14 : 2) + open * (H ? 24 : 9 + 21 * mk) + 38 * mk + 15 * eq + 4 * guard + (keeper ? 5 : 0) - rival - 25 * sack; if (open < 0.5) goal *= 0.6; return { legs, open, tr, eq, guard, keeper, rival, riv, goal: clamp(goal, 0, 100) };
  },
  /** Or qu'une étape rapporte chaque mois au maître de la ville : toute la route compte. */
  voieGold(v, i) { const s = this.sites[i]; if (v.off || v.left || !s.owner || s.siege) return 0; return (v.pros / 100) * (2 + 1.6 * s.lv.urb + (v.sea ? 1.2 * s.lv.port : 0)) * (1 + 0.2 * (v.eq[i]?.l || 0)) * (this._vk?.[v.id] === s.owner ? 1.25 : 1) * (v.by === s.owner ? 1.1 : 1); },
  voiesAt(i) { return Object.values(this.voies || {}).filter((v) => v.et.includes(i)); },
  /** Appelé avec les flux du commerce : passage des marchands et revenus des étapes. */
  voieFlows() {
    if (!this.voies) this.initVoies(); const P = this.polities; this.voieTr = {}; this._vw = 0; this._vk = {}; for (const p of Object.values(P)) p.voieIn = 0;
    for (const p of Object.values(P)) if (p.alive) for (const r of p.routes || []) if (!r.stop) { this._vw += r.g || 0; const m = this.voieShare(r.path), id = Object.keys(m).sort((a, b) => m[b] - m[a])[0]; if (!id || m[id] < 0.15) continue; const t = (this.voieTr[id] ||= { n: 0, v: 0 }); t.n++; t.v += (r.g || 0) * Math.min(1, m[id] * 1.5); }   // un marchand ne fait vivre qu'une route, celle qu'il suit le plus
    for (const v of this.voieList()) { this._vk[v.id] = this.voieKeeper(v); for (const i of v.et) { const o = this.sites[i].owner; if (P[o]) P[o].voieIn += this.voieGold(v, i); } }
    for (const p of Object.values(P)) p.trade += p.voieIn;
  },

  // ---------- équipement ----------
  equipKind(v, i) { const s = this.sites[i], n = this.sites.length; if (v.path.includes(i + n) && s.coastal) return 'phare'; if (['ar', 'mu', 'af'].includes(s.culture) && s.lon < 75) return 'puits'; if (['no', 'zh', 'ja', 'ko'].includes(s.culture)) return 'relais'; return ['bu', 'ma', 'tr'].includes(s.culture) ? 'pont' : 'cara'; },
  canEquip(id, i, pid = this.player) { const v = this.voies[id]; if (!v || !v.et.includes(i)) return 'Impossible'; if (this.sites[i].owner !== pid) return 'Cette étape n’est pas à vous'; const e = v.eq[i]; if (v.off) return 'Route abandonnée'; if (e?.left) return `Travaux : encore ${e.left} mois`; if ((e?.l || 0) >= 2) return 'Déjà complet'; return this.polities[pid].gold < EQUIP_COST[e?.l || 0] ? 'Or insuffisant' : null; },
  equip(id, i, pid = this.player) { const w = this.canEquip(id, i, pid); if (w) return { ok: false, reason: w }; const v = this.voies[id], e = (v.eq[i] ||= { l: 0, k: this.equipKind(v, i), left: 0 }); this.polities[pid].gold -= EQUIP_COST[e.l]; e.left = EQUIP_MONTHS; this.emit(false); return { ok: true }; },

  // ---------- fondation ----------
  /** Étapes d'un trajet : les villes et ports qui comptent, assez espacés. keep : étapes imposées. */
  voieStops(path, keep = []) {
    const S = this.sites, n = S.length, sea = this.seaNet(), key = new Set(keep), C = []; let km = 0;
    path.forEach((u, i) => { const w = path[i - 1]; if (i && (u < n) === (w < n)) { const e = (u < n ? this.adj[w] : sea[w % n]).find((x) => x.to === u % n); km += e ? e.km : 0; } const s = S[u % n]; if (C.some((c) => c.i === s.index) || (i < path.length - 1 && s.index === path[path.length - 1] % n)) return;   // l'arrivée ne compte qu'à la fin, même si la route est déjà passée devant
      if (key.has(s.index) || (s.kind === 'ville' && s.owner && s.lv.urb >= 2 && (u < n || s.lv.port > 0))) C.push({ i: s.index, km, w: s.lv.urb + s.lv.port, k: key.has(s.index) }); });
    for (let gap = 220; ; gap += 60) { const out = []; for (const c of C) { const l = out[out.length - 1]; if (!l || c.km - l.km >= gap) out.push(c); else if (c.k && l.k) out.push(c); else if (c.k || (!l.k && c.w > l.w && out.length > 1)) out[out.length - 1] = c; } if (out.length <= 10 || gap > 3000) return out.map((c) => c.i); }
  },
  foundCount(pid) { return this.voieList(true).filter((v) => v.by === pid && !v.off).length; },
  /** Projet de route : trajet, étapes, prix et accords manquants. pts : départ, étapes voulues, arrivée. */
  foundPlan(pts, pid = this.player) {
    const S = this.sites, no = (reason) => ({ ok: false, reason }); pts = pts.filter((x, i) => x != null && x >= 0 && pts.indexOf(x) === i); if (pts.length < 2) return no('Choisissez un départ et une arrivée'); if (S[pts[0]].owner !== pid) return no('Le départ doit être une ville à vous');
    if (this.foundCount(pid) >= FOUND_MAX) return no(`Vous animez déjà ${FOUND_MAX} routes`); const L = []; for (let i = 1; i < pts.length; i++) { const M = this.tradeMap(pts[i - 1], pid); if (M.D[pts[i]] === Infinity) return no(`Aucun passage ouvert de ${S[pts[i - 1]].name} ${au(S[pts[i]].name)}`); L.push(this.tradePath(M, pts[i])); }
    const path = this.voieJoin(L), { km, sea } = this.voieKm(path), et = this.voieStops(path, pts), n = S.length; const own = new Set(); for (const u of path) if (u < n) { const o = S[u].owner; if (o && o !== pid) own.add(o); } for (const i of et) if (S[i].owner && S[i].owner !== pid) own.add(S[i].owner);
    const need = [...own].map((q) => [q, this.voieAccord(pid, q)]).filter(([, w]) => w), m = this.voieShare(path); let same = null; for (const k in m) if (m[k] > 0.55 && this.voies[k] && !this.voies[k].off) same = this.voies[k];
    const cost = Math.round((200 + 0.14 * km + 70 * own.size) / 10) * 10, left = clamp(Math.round(4 + km / 500), 5, 18), out = { ok: true, path, et, km, sea, cost, left, realms: [...own], need };
    if (km < 700) return { ...out, ok: false, reason: 'Trop courte : 700 km au moins' }; if (same) return { ...out, ok: false, reason: `Ce trajet suit déjà « ${same.nom} »` }; if (need.length) return { ...out, ok: false, reason: 'Il manque des accords' }; if (this.polities[pid].gold < cost) return { ...out, ok: false, reason: 'Or insuffisant' }; return out;
  },
  /** Ce qui empêche un royaume de laisser passer la route ; null s'il est d'accord. */
  voieAccord(pid, q) { const p = this.pair(pid, q); if (p.war) return 'en guerre'; if (p.alliance || p.lord || p.coop) return null; if (!this.linked(pid, q)) return 'ambassade requise'; return p.rel < 10 ? `relation 10 requise (${Math.round(p.rel)})` : null; },
  /** Un sprite de route propre (partie à terre) et une encre propre (partie en mer), que nulle autre grande route n'emploie. */
  voieLook(v) {
    const S = this.sites, n = S.length, L = this.voieList(true).filter((w) => w !== v), c = {}; let wet = false; for (const u of v.path) if (u < n) { const t = roadTerrain(S[u].lat, S[u].lon); c[t] = (c[t] || 0) + 1; } else wet = true;
    if (!DRAWN.has(v.id) && v.path.some((u, i) => i && u < n && v.path[i - 1] < n)) { const used = new Set(L.map((w) => w.tex)), top = Object.keys(c).sort((a, b) => c[b] - c[a])[0], pool = PRES[top].flatMap((t) => [3, 2].flatMap((q) => [1, 2, 3, 4].map((i) => `ro_${t}_${q}_${i}`))); v.tex = pool.find((x) => !used.has(x)) || pool[0]; }
    if (wet) { const used = new Set(L.map((w) => w.ink)); let i = 0; while (used.has(i) && i < 12) i++; v.ink = i; }
  },
  /** Marchandises qui font la route : celles des marchands qui la suivent, puis celles des pays d'étape. */
  voieWares(path, et) {
    const S = this.sites, n = S.length, E = new Set(); for (let i = 1; i < path.length; i++) { E.add(path[i - 1] * K + path[i]); E.add(path[i] * K + path[i - 1]); } const w = {}, add = (r, x) => { w[r] = (w[r] || 0) + x; };
    for (const p of this.alive()) for (const r of p.routes || []) { let c = 0; for (let i = 1; i < r.path.length; i++) if (E.has(r.path[i - 1] * K + r.path[i])) c++; if (c * 3 >= r.path.length) add(r.res, (r.g || 1) * (RESOURCES[r.res].food ? 0.3 : 1)); }
    const R = new Set(et.map((i) => S[i].region)); for (const s of S) if (s.res && s.lv.res > 0 && R.has(s.region)) add(s.res, RESOURCES[s.res].food ? 0.2 : RESOURCES[s.res].cat * 0.8); return Object.keys(w).sort((a, b) => w[b] - w[a] || (a < b ? -1 : 1));
  },
  /** Beaux noms possibles pour une route, du plus évocateur au plus simple ; aucun n'est déjà porté. */
  voieNoms(et, path, pid) {
    const S = this.sites, n = S.length, taken = new Set(this.voieList(true).map((v) => v.nom)), C = [], add = (nom, w) => { if (!nom || taken.has(nom) || C.some((c) => c.nom === nom)) return; let h = 2166136261; for (const ch of nom + this.seed + et.join()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); C.push({ nom, w: w + ((h >>> 0) % 1000) / 2500 }); };
    const land = path.filter((u) => u < n).map((u) => S[u]), wet = path.filter((u) => u >= n).map((u) => S[u % n]), sea = wet.length > land.length, a = S[et[0]], b = S[et[et.length - 1]], pays = (s) => DE_PAYS[this.regions[s.region].name], W = this.voieWares(path, et).slice(0, 5);
    W.forEach((r, i) => { const P = PAR_PRODUIT[r] || []; P.forEach((x, j) => { add(x, (RESOURCES[r].food ? 0.45 : 0.95) - 0.13 * i - 0.04 * j); if (j === 0 && taken.has(x) && pays(a)) add(`${x} ${pays(a)}`, 0.62 - 0.1 * i); }); });
    for (const [nom, la, lo, d] of PAR_RELIEF) { const k = land.filter((s) => Math.hypot(s.lat - la, (s.lon - lo) * 0.8) < d).length; if (k && k >= Math.max(2, path.length * 0.16)) add(nom, 0.72 + Math.min(0.3, k / (path.length || 1))); }
    const cu = {}; for (const i of et) { const c = pid ? POLITIES[pid].culture : S[i].culture; cu[c] = (cu[c] || 0) + 1; } const top = Object.keys(cu).sort((x, y) => cu[y] - cu[x])[0]; for (const x of (sea ? GENS_MER : GENS_TERRE)[top] || []) add(x, 0.72); if (pid) add(PRINCES[POLITIES[pid].culture], 0.78);
    if (wet.length) { const m = {}; for (const s of wet) { const l = SEAS.reduce((q, z) => { const d = Math.hypot(z[1] - s.lat, z[2] - s.lon); return !q || d < q[1] ? [z[0], d] : q; }, null)[0]; m[l] = (m[l] || 0) + 1; } const l = Object.keys(m).sort((x, y) => m[y] - m[x])[0]; add(`Route ${DE_MER[l]}`, sea ? 0.6 : 0.3); }
    for (const [s, w] of [[b, 0.55], [a, 0.5]]) { if (pays(s)) add(`Route ${pays(s)}`, w - 0.1); if (s.tier <= 1) add(`Grande route ${de(s.name)}`, w); } add(`Route ${de(a.name)} ${au(b.name)}`, -1); return C.sort((x, y) => y.w - x.w).map((c) => c.nom);
  },
  found(pts, pid = this.player, nom = '') {
    const x = this.foundPlan(pts, pid); if (!x.ok) return x; this.polities[pid].gold -= x.cost; const id = this.newId('v'); this.voies[id] = { id, nom: (nom || '').trim().slice(0, 40) || this.voieNoms(x.et, x.path, pid)[0], et: x.et, path: x.path, km: x.km, sea: x.sea ? 1 : 0, pros: 14, off: 0, left: x.left, t: this.t, by: pid, eq: {}, low: 0 }; this.voieLook(this.voies[id]);
    this.foundN = (this.foundN || 0) + 1; this.emit(false); return { ok: true, id, left: x.left };
  },

  // ---------- mois ----------
  voiesMonth(notes) {
    const S = this.sites, P = this.polities, lairs = this.corsairPorts(), own = (v) => [...new Set(v.et.map((i) => S[i].owner).filter(Boolean))], tell = (v, text, type = 'gold') => notes.push({ type, site: v.et[v.et.length >> 1], p: own(v), voie: v.id, text }); let dirty = false;
    for (const v of this.voieList(true)) {
      for (const i in v.eq) { const e = v.eq[i]; if (e.left && --e.left === 0) { e.l++; if (S[i].owner === this.player) notes.push({ type: 'build', site: +i, text: `${S[i].name} : ${EQUIP[e.k].name.toLowerCase()} ${e.l > 1 ? 'agrandi' : 'en service'} sur « ${v.nom} »` }); } }
      if (v.left) { if (v.by && !P[v.by]?.alive) v.by = null; if (--v.left > 0) continue; v.left = 0; dirty = true; if (v.by) { P[v.by].rep = clamp(P[v.by].rep + 3, 0, 100); for (const q of own(v)) if (q !== v.by) { const p = this.pair(v.by, q); p.rel = clamp(p.rel + 5, -100, 100); } } tell(v, `${v.nom} : les travaux sont finis, la route est ouverte à tous les marchands`); continue; }
      const I = this.voieInfo(v);
      if (v.off) { if (I.open >= 0.7 && I.tr.v > 0.02 * Math.max(250, this._vw)) { if (++v.low >= 60) { v.off = 0; v.low = 0; v.pros = 20; dirty = true; tell(v, `${v.nom} : les marchands reviennent, la route revit`); } } else v.low = Math.max(0, v.low - 1); continue; }
      const was = v.pros; v.pros = clamp(v.pros + clamp((I.goal - v.pros) * 0.05, -1.4, 0.7), 0, 100);
      // brigands et naufrageurs : une route riche et mal gardée les attire
      if (v.pros > 25 && this.rand() < 0.012 * (v.pros / 50) / (1 + 1.5 * I.guard + 2 * I.eq) + (v.sea && lairs.some((L) => v.et.some((i) => hyp(S[i], L) < 6 && L.owner !== S[i].owner)) ? 0.012 / (1 + I.guard) : 0) && this.t - (v.hit ?? -99) >= 18) { v.hit = this.t; v.pros = Math.max(0, v.pros - 5); const i = v.et[Math.floor(this.rand() * v.et.length)], s = S[i]; notes.push({ type: 'gold', site: i, rv: v.id, p: s.owner ? [s.owner] : own(v), text: `${v.nom} : ${v.sea ? 'des pirates prennent un convoi' : 'des brigands pillent une caravane'} près ${de(s.name)}` }); }
      if (was < 78 && v.pros >= 78 && this.t - (v.top ?? -999) > 240) { v.top = this.t; tell(v, `${v.nom} : florissante, ses étapes s’enrichissent`); }
      if (v.pros < 13) { if (++v.low >= 60) { v.low = 0; v.off = 1; dirty = true; tell(v, v.h ? `${v.nom} : abandonnée, plus personne n’ose la prendre` : `${v.nom} disparaît des cartes, faute de marchands`); if (!v.h) { delete this.voies[v.id]; for (const f of this.forces.values()) if (f.auto?.to === v.id) f.auto = null; } } } else v.low = 0;
      const k = this.voieKeeper(v); if (k && v.keep && k !== v.keep && this.t - (v.kt ?? -99) >= 60 && (v.kt = this.t)) tell(v, `${v.nom} : nouveau protecteur, ${this.polityName(k)}`, 'diplo'); if (k) v.keep = k;
    }
    if (this.t % 12 === 5) { if (this.voieBirth(notes)) dirty = true; for (const p of this.alive()) if (p.ai) this.aiVoies(p.id); }
    if (dirty || this.t % 6 === 0) this.voieNet();
  },
  /** Une fois l'an : un trajet suivi en paix par plusieurs marchands depuis des années devient une route. */
  voieBirth(notes) {
    if (this.t - (this.voieList(true).reduce((a, v) => Math.max(a, v.h || v.by ? -99 : v.t), -99)) < BORN_WAIT || this.voieList(true).filter((v) => !v.h && !v.by).length >= BORN_MAX) return false; const S = this.sites, n = S.length, U = new Map(), R = []; for (const p of this.alive()) for (const r of p.routes || []) if (!r.stop && !r.off) { R.push([p.id, r]); for (let i = 1; i < r.path.length; i++) { const a = r.path[i - 1], b = r.path[i], k = Math.min(a, b) * K + Math.max(a, b); U.set(k, (U.get(k) || 0) + 1); } }
    let best = null; for (const [pid, r] of R) {
      if (this.t - r.t < 120 || r.km < 900 || r.path.length < 4 || (S[r.b].owner && this.atWar(pid, S[r.b].owner))) continue; let u = 0; for (let i = 1; i < r.path.length; i++) { const a = r.path[i - 1], b = r.path[i]; u += U.get(Math.min(a, b) * K + Math.max(a, b)); } u /= r.path.length - 1; if (u < 2.5) continue;
      const m = this.voieShare(r.path); if (Object.keys(m).some((k) => m[k] > 0.4)) continue; const w = u * Math.sqrt(r.km) * (0.5 + (r.g || 0) / 20); if (!best || w > best.w) best = { w, r };
    }
    if (!best) return false; const r = best.r, et = this.voieStops(r.path), big = (i) => S[i].tier <= 2 || S[i].lv.urb >= 4; while (et.length > 2 && !big(et[0])) et.shift(); while (et.length > 2 && !big(et[et.length - 1])) et.pop(); if (et.length < 3) return false; const i0 = r.path.findIndex((u) => u % n === et[0]); let i1 = r.path.length - 1; while (r.path[i1] % n !== et[et.length - 1]) i1--; const path = r.path.slice(i0, i1 + 1), { km, sea } = this.voieKm(path); if (km < 700) return false;
    const id = this.newId('v'), v = (this.voies[id] = { id, nom: this.voieNoms(et, path)[0], et, path, km, sea: sea ? 1 : 0, pros: 24, off: 0, left: 0, t: this.t, by: null, eq: {}, low: 0 }); this.voieLook(v); this.bornN = (this.bornN || 0) + 1;
    notes.push({ type: 'gold', site: et[et.length >> 1], p: et.map((i) => S[i].owner).filter(Boolean), voie: id, text: `Une route est née : à force de passages, les marchands ont tracé la « ${v.nom} », ${de(S[et[0]].name)} ${au(S[et[et.length - 1]].name)}` }); return true;
  },
  aiVoies(pid) {
    const p = this.polities[pid], S = this.sites, prof = POLITIES[pid].profile; if (p.gold < 900) return;
    const L = []; for (const v of this.voieList()) if (v.pros > 25) for (const i of v.et) if (S[i].owner === pid && !this.canEquip(v.id, i, pid)) L.push([v, i]); if (L.length && this.rand() < 0.5) { const [v, i] = L.sort((a, b) => b[0].pros - a[0].pros)[Math.floor(this.rand() * Math.min(3, L.length))]; this.equip(v.id, i, pid); }
    if (p.gold < 2500 || this.foundCount(pid) || this.warsOf(pid).length || this.voieList(true).filter((v) => v.by && v.by !== this.player).length >= AI_MAX || this.rand() > (prof === 'marchand' ? 0.25 : 0.06)) return;
    const r = this.routesOf(pid).filter((x) => !x.stop && !x.mk && x.km > 1200 && S[x.b].owner !== pid).sort((a, b) => (b.v || 0) - (a.v || 0))[0]; if (!r) return; const from = S.filter((s) => s.owner === pid && s.kind === 'ville' && s.lv.urb >= 2 && hyp(s, S[r.a]) < 8).sort((a, b) => b.pop - a.pop)[0]; if (from) this.found([from.index, r.b], pid);
  },

  // ---------- missions de garde ----------
  voieTargets(f) { const me = f.owner, sea = this.isFleet(f); return this.voieList().filter((v) => this.voiePosts(v, me, sea).length).sort((a, b) => b.pros - a.pros).map((v) => [v.id, v.nom]); },
  voiePosts(v, me, sea) { const n = this.sites.length; return v.et.map((i) => this.sites[i]).filter((s) => s.owner && this.friendly(me, s.owner) && (sea ? s.lv.port > 0 && v.path.includes(s.index + n) : true)); },
  /** Une armée ou une flotte va d'étape en étape et chasse ceux qui menacent la route. */
  voieGuardMonth(f, A, s, here, pw, foes, notes) {
    const v = this.voies?.[A.to], sea = this.isFleet(f); if (!v || v.off) { this.autoEnd(f, notes, 'la route n’existe plus, la mission s’arrête'); return; } const L = this.voiePosts(v, f.owner, sea); if (!L.length) { this.autoEnd(f, notes, `plus une étape à garder sur « ${v.nom} »`); return; }
    const T = foes.filter((o) => this.forcePower(o) < pw * 1.15 && L.some((x) => hyp(x, this.forceSite(o)) < 6)).map((o) => this.forceSite(o)).sort(here); if (T.length) { this.autoGo(f, T); return; } if (f.route.length) return;
    if (!L.includes(s)) { A.at = this.t; this.autoGo(f, [...L].sort(here)); return; } if (sea && f.task !== 'pat') this.setTask(f.id, 'pat'); if (L.length > 1 && this.t - (A.at ?? this.t) >= 6) { A.at = this.t; const k = L.indexOf(s); this.autoGo(f, [L[(k + 1) % L.length], ...L.filter((x) => x !== s)]); } else A.at ??= this.t;
  },
};
