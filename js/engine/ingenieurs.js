// Les projets que proposent vos ingénieurs. Chacun a un but : désenclaver une région, ou relier deux villes. Il suit un seul tracé, d'un bout à l'autre.
// On dresse la carte de tout ce qui existe (routes, fleuves, ports) et de tout ce qu'on pourrait y ajouter (route refaite ou neuve, fleuve aménagé, canal de jonction, embarcadère),
// puis on cherche le chemin qui fait gagner le plus de temps pour son prix. Ce qui existe déjà ne coûte rien : le tracé s'y appuie de lui-même.
// Un canal ne coupe jamais un cours d'eau : il s'arrête au premier qu'il rencontre.
import { CLASSES } from '../data/troops.js';
import { RELAY_MUL } from '../data/slots.js';
import { KM } from './util.js';
import { ROAD } from './routes.js';
import { Heap } from './campaign.js';
import { CANAL, LIT } from './canaux.js';
import { CITE, BAC, LIEN } from './implantations.js';
import { NAVIGABLES, QUAI } from './fleuves.js';
import { MARCHAND } from './trade.js';
import { RIVERS } from '../data/relief.js';
import { project } from '../geo.js';
import { eauDite } from '../lacs.js';
import { nouveauLot } from './projets.js';

const AXE = { eau: 4.8, riv: 90, acces: 75, jonction: 260, ville: 160, prise: 30, pause: 0.04, loin: 12, max: 7, or: [2500, 12000, 45000, 150000] };   // or : ce qu'on accepte de payer pour gagner un mois, de l'économe à l'ambitieux
const kmL = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return 6371 * Math.hypot(x, y); };
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM, prix = (L) => L.reduce((a, w) => a + w.cost, 0), obj = (e) => typeof e === 'object' && e != null;
const cote = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), coupe = (a, b, c, e) => cote(a, b, c) * cote(a, b, e) < 0 && cote(c, e, a) * cote(c, e, b) < 0;
const posK = (p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`;

export const ingenieurs = {
  /** Les cours d'eau qu'on pourrait encore aménager près de chez soi, comme s'ils l'étaient déjà. */
  coursPossibles(pid = this.player) {
    const A = this.sites.filter((s) => s.owner === pid && s.kind !== 'mer' && s.kind !== 'pont'), vus = new Set(), E = [];
    for (const r of RIVERS) {
      if (!r.name || NAVIGABLES.has(r.name) || vus.has(r.name)) continue; vus.add(r.name); if (!RIVERS.some((q) => q.name === r.name && q.pts.some(([la, lo]) => A.some((s) => Math.abs(s.lat - la) < 0.9 && kmL(s, { lat: la, lon: lo }) < AXE.riv)))) continue;
      const F = this.sansCompter(() => this.fleuvePlan(r.name, null, pid), pid)[0]; if (F.ok && F.brins) E.push({ k: 'fleuve', q: { nom: r.name, vers: null }, eaux: { brins: F.brins } });
    } return E;
  },
  /** La carte du possible : N nœuds (lieux, points d'eau, mer), et pour chacun ses passages { u, v, k, t, c, t1, c1, … } ; t et c : durée et prix tel quel, t1 et c1 : une fois refait. */
  carteDuPossible(o, pid = this.player, to = 3) {
    const S = this.sites, n = S.length, mar = o.arme === 'mar', V = mar ? MARCHAND.allure : CLASSES[o.arme || 'inf'].speed, W = mar ? null : this.logiMeteo(o.mois ?? null), lent = (i, k = 0) => (mar ? 1 : W[i][k]), cap = this.capitalOf(pid), mulQ = [1, 1, 1.2, 1.4][cap == null ? 1 : this.quaiMax(cap)], art = o.arme === 'art';
    const mien = (s) => this.aMoi(s, pid) && !s.siege, passe = (s) => s.kind !== 'mer' && (mar ? this.canTrade(pid, s.owner) : this.canEnter(pid, s.owner)), dur = (i) => this.isRough(S[i]);
    const R0 = new Set(); this.avecOuvrages([], o, () => { const R = this.riverNet(); R.P.forEach((p, x) => { for (const y of R.adj[x].keys()) R0.add(`${posK(p)}|${posK(R.P[y])}`); }); }, pid);
    const E = this.coursPossibles(pid), neufs = new Set(E.map((w) => w.q.nom));
    return this.avecOuvrages(E, o, () => {
      const R = this.riverNet(), m = R.P.length, adj = Array.from({ length: n + m + n }, () => []), lie = (e) => { adj[e.u].push(e); adj[e.v].push(e); return e; }, xy = R.P.map(([la, lo]) => { const [x, y] = project(la, lo); return { x, y, lat: la, lon: lo }; });
      // le lieu le plus proche de chaque point d'eau : son maître, son temps qu'il fait
      const G = new Map(), cg = (x, y) => `${Math.floor(x)}|${Math.floor(y)}`; for (const s of S) if (s.kind !== 'mer') (G.get(cg(s.x, s.y)) || G.set(cg(s.x, s.y), []).get(cg(s.x, s.y))).push(s);
      const autour = (p, r) => { const L = [], a = Math.floor(p.x), b = Math.floor(p.y); for (let i = a - r; i <= a + r; i++) for (let j = b - r; j <= b + r; j++) L.push(...(G.get(`${i}|${j}`) || [])); return L; };
      const pres = xy.map((p) => { let b = null, v = 1e9; for (const s of autour(p, 2)) { const x = d(s, p); if (x < v) { v = x; b = s; } } return b; }), chez = (x) => !pres[x] || !pres[x].owner || pres[x].owner === pid, tE = (km, x) => (mar ? km * 0.35 / V : km / (AXE.eau * mulQ) / V * (pres[x] ? lent(pres[x].index) : 1));
      // l'eau
      const nouv = (x, y) => !R0.has(`${posK(R.P[x])}|${posK(R.P[y])}`);
      for (let x = 0; x < m; x++) for (const [y, l] of R.adj[x]) { if (y < x) continue; const ne = nouv(x, y); if (ne ? !chez(x) || !chez(y) : pres[x] && !passe(pres[x])) continue; const nom = neufs.has(R.noms[y]) ? R.noms[y] : neufs.has(R.noms[x]) ? R.noms[x] : null, rude = ne && this.isRough({ lat: (xy[x].lat + xy[y].lat) / 2, lon: (xy[x].lon + xy[y].lon) / 2 }); lie({ u: n + x, v: n + y, k: 'eau', km: l, t: tE(l, x), c: ne && nom ? l * LIT.or * (rude ? 2 : 1) : 0, neuf: ne && nom ? nom : null }); }
      const cQ = (s) => (this.hasQuai(s.index) ? 0 : this.buildCostOf(pid, 'quai', 1, s)); for (const [i, x] of R.at) { const s = S[i]; if (!mien(s) && !(this.hasQuai(i) && passe(s))) continue; lie({ u: i, v: n + x, k: 'quai', t: AXE.pause, c: mien(s) ? cQ(s) : 0 }); }
      // la mer
      if (o.mer) { const sea = this.seaNet(), loin = this.oceanCapable(pid), v = mar ? V / MARCHAND.mer : CLASSES.ship.speed; for (let i = 0; i < n; i++) { const s = S[i]; if (s.coastal && s.lv.port > 0 && s.owner && (mar ? passe(s) : s.owner === pid || this.friendly(pid, s.owner))) lie({ u: i, v: n + m + i, k: 'mer', t: AXE.pause, c: 0 }); else if (s.coastal && s.owner === pid && s.kind === 'ville' && !s.siege && !s.lv.port && /^$|Or insuffisant/.test(this.canBuild(i, 'port', 1, pid).reason || '')) lie({ u: i, v: n + m + i, k: 'port', i, t: AXE.pause, c: this.buildCostOf(pid, 'port', 1, s) + this.buildCostOf(pid, 'port', 2, s) }); for (const e of sea[i] || []) if (e.to > i && (!e.ocean || loin)) lie({ u: n + m + i, v: n + m + e.to, k: 'mer', t: e.km / v * (lent(i, 1) + lent(e.to, 1)) / 2, c: 0 }); } }
      // les routes : telles quelles, ou refaites avec leurs relais
      const rl = Math.max(0, to - 1), rel = (i, l) => { const s = S[i], a = mar ? (passe(s) && !this.relaisVides(s) ? s.relais || 0 : 0) : this.relaisPour(pid, s); return l && mien(s) ? Math.max(a, Math.min(l, this.relaisMax(i))) : a; }, mR = (i, l) => (mar ? Math.sqrt(RELAY_MUL[rel(i, l)]) : RELAY_MUL[rel(i, l)]);
      const tT = (i, j, km, l, q) => km * (dur(i) || dur(j) ? 1.5 : 1) * ROAD[l].k * (art ? ROAD[l].gun : 1) / ((mR(i, q) + mR(j, q)) / 2) / V * (lent(i) + lent(j)) / 2, cR = (i) => { let c = 0; if (mien(S[i])) for (let v = (S[i].relais || 0) + 1; v <= rel(i, rl); v++) c += this.buildCostOf(pid, 'relais', v, S[i]); return c; }, deg = new Map();
      for (const s of S) for (const e of this.adj[s.index]) {
        if (e.kind !== 'land' || e.to < s.index || !passe(s) || !passe(S[e.to])) continue; const r = this.roadAt(s.index, e.to); if (!r) continue; const w = this.roadWhy(r, pid), l = Math.min(to, this.roadMax(r)), x = { u: s.index, v: e.to, k: 'terre', km: e.km, t: tT(s.index, e.to, e.km, e.rl ?? r.l, 0), c: 0 };
        if (!w || /Travaux/.test(w)) { let c = 0; for (let v = r.l + 1; v <= l; v++) c += this.roadCost(r, v); c += (cR(s.index) + cR(e.to)) / 2; const t1 = tT(s.index, e.to, e.km, Math.max(l, e.rl ?? r.l), rl); if (c > 0 && t1 < x.t * 0.97) { x.t1 = t1; x.c1 = c; } } lie(x);
      }
      const neuve = (km, rude) => { let c = km * LIEN.or / 100 * (rude ? 2 : 1); for (let v = 1; v <= Math.min(to, rude ? 3 : 4); v++) c += this.roadCost({ km, rough: rude }, v); return c; }, A = S.filter((s) => mien(s) && s.kind !== 'pont'), lv = (rude) => Math.min(to, rude ? 3 : 4);
      for (const a of A) { const L = A.filter((b) => b !== a && d(a, b) < 170).sort((x, y) => d(a, x) - d(a, y)).slice(0, 5); for (const b of L) { if (b.index < a.index && A.includes(b) && d(a, b) < 60) continue; const P = this.landPath(a.index, b.index), k = P.reduce((z, r) => z + r.km, 0), km = d(a, b); if (P.length && k < 1.55 * km) continue; if (adj[a.index].some((e) => e.neuve && (e.u === b.index || e.v === b.index))) continue; if (!this.sansCompter(() => this.lienPlan(a.index, b.index, pid), pid)[0].ok) continue; const rude = dur(a.index) || dur(b.index); lie({ u: a.index, v: b.index, k: 'terre', neuve: 1, km, t: tT(a.index, b.index, km, lv(rude), rl), c: neuve(km, rude) }); } }
      // monter à bord : là où une route croise l'eau, ou par un bout de route jusqu'à la rive
      const proche = (p, ok = () => true, r = 1e9) => { let b = -1, v = r; for (let x = 0; x < m; x++) { if (Math.abs(xy[x].x - p.x) * KM > v || !ok(x)) continue; const k = d(xy[x], p); if (k < v) { v = k; b = x; } } return b; }, bouts = new Map();
      for (const c of this.croisements(null, pid, 9999)) { const [x, y] = project(c.lat, c.lon), p = { x, y }, z = proche(p, () => true, 30); if (z < 0) continue; const e = { lat: c.lat, lon: c.lon, mere: c.mere, eau: c.eau, bac: c.bac }; for (const i of c.bac) if (passe(S[i])) { const km = d(S[i], p); lie({ u: i, v: n + z, k: 'bac', e, t: tT(i, i, km, 1, 0) + AXE.pause, c: BAC.or }); } }
      const rive = (x) => { if (!bouts.has(x)) { const P = this.sansCompter(() => this.citePlan(xy[x].lat, xy[x].lon, pid, 25, []), pid)[0]; bouts.set(x, P.ok ? { lat: P.lat, lon: P.lon, mere: P.mere, eau: P.fleuve, bac: [] } : null); } return bouts.get(x); };
      for (const s of A) { if (R.at.has(s.index)) continue; for (const ok of [(x) => R.adj[x].size && [...R.adj[x].keys()].some((y) => !nouv(x, y)), (x) => neufs.has(R.noms[x]) && chez(x)]) { const x = proche(s, ok, AXE.acces); if (x < 0) continue; const e = rive(x); if (!e) continue; const km = Math.max(5, d(s, xy[x])), rude = dur(s.index); lie({ u: s.index, v: n + x, k: 'acces', e, km, t: tT(s.index, s.index, km, lv(rude), rl) + AXE.pause, c: BAC.or + neuve(km, rude) }); } }
      // les canaux : de l'eau à l'eau au plus court, ou d'une ville à l'eau la plus proche, sans jamais en couper une autre
      const libre = (a, b) => { const x0 = Math.min(a.x, b.x) - 0.3, x1 = Math.max(a.x, b.x) + 0.3, y0 = Math.min(a.y, b.y) - 0.3, y1 = Math.max(a.y, b.y) + 0.3; for (let x = 0; x < m; x++) { const p = xy[x]; if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue; for (const y of R.adj[x].keys()) if (y > x && coupe([a.x, a.y], [b.x, b.y], [p.x, p.y], [xy[y].x, xy[y].y]) && Math.min(d(p, a), d(p, b)) > 14) return false; } return true; };
      const prise = (x) => { let b = null, v = AXE.prise; for (const s of autour(xy[x], 1)) if (mien(s) && s.kind !== 'pont' && R.at.has(s.index)) { const k = d(s, xy[x]); if (k < v && (R.noms[R.at.get(s.index)] === R.noms[x])) { v = k; b = s; } } if (b) return { e: b.index, p: b, c: cQ(b), id: b.index }; const P = this.sansCompter(() => this.citePlan(xy[x].lat, xy[x].lon, pid, 22), pid)[0]; return P.ok ? { e: { lat: P.lat, lon: P.lon, mere: P.mere, eau: P.fleuve }, p: { ...xy[x], lat: P.lat, lon: P.lon }, c: CITE.or, id: n + x } : null; };
      // un chantier de plus se paie aussi en peine (4 000) : on n'enchaîne pas les canaux pour rien
      const canal = (a, b) => { if (!a || !b || a.id === b.id) return; const T = this.canalTerrain(a.p, b.p); if (!T.ok || T.km < 10 || !libre(a.p, b.p) || this.etapesEntre(a.e, b.e, pid) == null) return; if (typeof a.e === 'number' && typeof b.e === 'number' && this.canauxDe(a.e).some((c) => c.a === b.e || c.b === b.e)) return; if (this.traverse(a.p, b.p, pid)) return; lie({ u: a.id, v: b.id, k: 'canal', a: a.e, b: b.e, km: T.km, t: mar ? T.km * 0.35 / V : T.km / (CANAL.vitesse * mulQ) / V, c: T.cost + a.c + b.c + 4000 }); };
      const par = new Map(); for (let x = 0; x < m; x++) if (chez(x) && pres[x] && d(pres[x], xy[x]) < 130 && !this.isRough(xy[x])) (par.get(R.noms[x]) || par.set(R.noms[x], []).get(R.noms[x])).push(x);
      const Nm = [...par.keys()]; for (let i = 0; i < Nm.length; i++) for (let j = i + 1; j < Nm.length; j++) {
        const X = []; for (const x of par.get(Nm[i])) { let b = -1, v = AXE.jonction; for (const y of par.get(Nm[j])) { if (Math.abs(xy[x].x - xy[y].x) * KM > v) continue; const k = d(xy[x], xy[y]); if (k < v) { v = k; b = y; } } if (b >= 0) X.push([v, x, b]); }
        const pris = []; for (const [v, x, y] of X.sort((a, b) => a[0] - b[0])) { if (pris.length >= 2 || v > 1.8 * X[0][0] + 40) break; if (pris.some((q) => d(xy[q], xy[x]) < 130)) continue; pris.push(x); if (v < 10) continue; const km = this.riverDepuis(x).dist.get(y)?.km; if (km < 3 * v + 60) continue; canal(prise(x), prise(y)); }
      }
      for (const s of A) { if (s.kind !== 'ville' || R.at.has(s.index) || dur(s.index)) continue; for (const ok of [(x) => [...R.adj[x].keys()].some((y) => !nouv(x, y)), (x) => neufs.has(R.noms[x])]) { const x = proche(s, (z) => chez(z) && ok(z), AXE.ville); if (x >= 0) canal({ e: s.index, p: s, c: 100, id: s.index }, prise(x)); } }
      return { adj, n, m, R: { noms: R.noms, P: R.P, prof: R.prof, at: R.at }, xy, neufs, to, rl, mulQ };
    }, pid);
  },
  /** Le meilleur tracé depuis ces nœuds quand un mois gagné vaut `or` pièces. gratis : les passages déjà payés par le projet. */
  traces(C, src, or, gratis = null) {
    const D = new Float64Array(C.adj.length).fill(Infinity), E = new Array(C.adj.length).fill(null), H = new Heap(); for (const i of src) { D[i] = 0; H.push(0, i); }
    while (H.size) { const [k, u] = H.pop(); if (k > D[u]) continue; for (const e of C.adj[u]) { const v = e.u === u ? e.v : e.u, paye = gratis?.has(e), a = e.t + (paye ? 0 : e.c) / or, b = e.t1 != null ? e.t1 + (paye ? 0 : e.c1) / or : Infinity, x = k + Math.min(a, b); if (x < D[v]) { D[v] = x; E[v] = { e, u, fait: b < a }; H.push(x, v); } } }
    return { D, E };
  },
  chemin(T, but) { const P = []; for (let v = but; T.E[v]; v = T.E[v].u) P.unshift({ ...T.E[v], v }); return P; },

  /** Un tracé devient des chantiers : un lot par route, par cours d'eau, par canal, dans l'ordre du chemin. */
  enChantiers(C, P, pid = this.player) {
    const S = this.sites, n = C.n, L = [], lot = (sorte, nom) => nouveauLot({ nom, sorte }), cites = new Map(), cle = (e) => `${e.lat.toFixed(2)},${e.lon.toFixed(2)}`, nomS = (i) => this.nomLieu(S[i]).replace(/^(la )?campagne d(e |u |’)/, ''); let attente = [];   // les embarcadères isolés rejoignent le tronçon voisin
    const poseBac = (e) => { if (this.neeIci(e, pid) != null || cites.has(cle(e))) return null; const w = this.ouvrageBac(e); cites.set(cle(e), w); return w; }, poseCite = (e) => { if (cites.has(cle(e))) return null; const w = { k: 'cite', sorte: 'cite', q: { lat: e.lat, lon: e.lon, nom: '' }, pt: project(e.lat, e.lon), mere: e.mere, eau: e.eau, cote: false, vue: [e.mere], cost: CITE.or, months: CITE.mois, nom: 'Cité' }; cites.set(cle(e), w); return w; };
    const met = (l, W) => { const X = [...attente, ...W].filter(Boolean); attente = []; for (const w of X) { w.lot = l; L.push(w); } }, halte = (Q, nom) => this.halageDe([...new Set(Q)].filter((i) => obj(i) || (this.aMoi(S[i], pid) && !S[i].siege)), nom, pid), quaisL = new Set(), nq = (Q) => Q.filter((i) => { const k = obj(i) ? cle(i) : i; if (quaisL.has(k)) return false; quaisL.add(k); return true; });
    /** Une ville tous les 180 km le long de l'eau suivie, pour haler les barges. */
    const haltes = (N) => { const Q = []; let km = 1e9, av = null; const at = new Map(); for (const [i, x] of C.R.at) if (this.aMoi(S[i], pid) && !S[i].siege && S[i].kind !== 'pont') (at.get(x) || at.set(x, []).get(x)).push(i); for (const x of N) { if (av != null) km += d(C.xy[av], C.xy[x]); av = x; const i = (at.get(x) || []).sort((a, b) => S[b].pop - S[a].pop)[0]; if (i != null && km > 180) { Q.push(i); km = 0; } } return Q; };
    for (let k = 0; k < P.length;) {
      const e = P[k].e;
      if (e.k === 'terre') {   // un bout de route : tout y passe au même niveau, du premier au dernier tronçon à refaire
        let j = k, fin = -1, deb = -1, trou = 0; for (; j < P.length && P[j].e.k === 'terre'; j++) { const q = P[j], w = q.fait || q.e.neuve; if (w) { if (deb < 0) deb = j; fin = j; trou = 0; } else if (deb >= 0) { trou += q.e.km; if (trou > 90) break; } }
        if (deb >= 0) { const N = [P[deb].u]; for (let x = deb; x <= fin; x++) N.push(P[x].v); const w = this.voieDe(N, pid, C.to, C.rl); if (w) { w.nom = w.q.nom = `${C.to > 3 ? 'Grande route' : 'Route'} ${nomS(N[0])} – ${nomS(N[N.length - 1])}`; met(lot('voie', w.nom), [w]); } k = fin + 1; } else k = Math.max(j, k + 1); continue;
      }
      if (e.k === 'acces') { const b = poseBac(e.e), i = e.u < n ? e.u : e.v, w = this.voieDe(P[k].u === i ? [i, e.e] : [e.e, i], pid, C.to, C.rl); if (b) attente.push(b); if (w) met(lot('voie', w.nom), [w]); k++; continue; }
      if (e.k === 'bac') { const b = poseBac(e.e); if (b) { attente.push(b); } k++; continue; }
      if (e.k === 'quai') { const i = e.u < n ? e.u : e.v; if (this.aMoi(S[i], pid) && !this.hasQuai(i)) { const Q = nq([i]), h = Q.length ? halte(Q, `Embarcadère à ${S[i].name}`) : null; if (h) attente.push(h); } k++; continue; }
      if (e.k === 'port') { attente.push({ k: 'niv', sorte: 'port', q: { L: [[e.i, 'port']], to: 2 }, nom: `Port de ${S[e.i].name}`, vue: [e.i], cost: this.nivPrix(e.i, 'port', 2, pid), months: 8 }); k++; continue; }
      if (e.k === 'eau') {   // l'eau : ce qu'il faut aménager, puis de quoi haler
        let j = k; const N = [P[k].u - n]; while (j < P.length && P[j].e.k === 'eau') { N.push(P[j].v - n); j++; }
        for (let a = k; a < j;) { const nom = P[a].e.neuf; if (!nom) { a++; continue; } let b = a; while (b < j && (P[b].e.neuf === nom || (!P[b].e.neuf && P.slice(b, b + 3).some((q) => q.e.k === 'eau' && q.e.neuf === nom)))) b++; const w = this.amenagement(C, nom, [P[a].u - n, ...P.slice(a, b).map((q) => q.v - n)], pid); if (!w) return null; const M = C.R.noms.flatMap((_, x) => (N.includes(x) && C.R.noms[x] === nom ? [x] : [])), h = halte(nq(haltes(M)), `Embarcadères et halage`), l = lot('fleuve', w.nom); met(l, [w, h]); a = b; }
        const vieux = N.filter((x) => !C.neufs.has(C.R.noms[x])), V = P.slice(k, j).filter((q) => !q.e.neuf).reduce((a, q) => a + q.e.km, 0); if (V > 60) { const nom = C.R.noms[vieux[Math.floor(vieux.length / 2)]], h = halte(nq(haltes(vieux)), `Halage sur ${eauDite(nom)}`); if (h) met(lot('halage', h.nom), [h]); } k = j; continue;
      }
      if (e.k === 'canal') { const [a, b] = P[k].u === e.u ? [e.a, e.b] : [e.b, e.a], X = (this.etapesEntre(a, b, pid) || []); let T = [a, ...X, b]; const ok = (Z) => Z.slice(1).every((y, q) => this.canalTerrain(this.lieuP(Z[q]), this.lieuP(y)).ok); if (X.length && !ok(T)) T = [a, b]; const l = lot('canal', 'Canal'); l.T = T; const nomP = (z) => (obj(z) ? '?' : S[z].name);
        met(l, [...[a, b].filter(obj).map(poseCite), ...T.slice(1).map((y, q) => { const x = T[q], G = this.canalTerrain(this.lieuP(x), this.lieuP(y)); return { k: 'canal', q: { i: x, j: y }, sorte: 'canal', nom: `Canal ${nomP(x)} – ${nomP(y)}`, vue: [...new Set([x, y].map((z) => (obj(z) ? z.mere : z)))], ...(obj(x) || obj(y) ? { ligne: [x, y].map((z) => { const p = this.lieuP(z); return [p.x, p.y]; }) } : {}), cost: G.cost || 0, months: G.months || 0 }; }), halte(nq(T), 'Embarcadères et halage')]); k++; continue; }
      k++;
    }
    if (attente.length) { const W = attente, l = L.length ? L[L.length - 1].lot : lot(W[0].q.bac ? 'bac' : 'quai', W.length > 1 ? 'Embarcadères' : W[0].nom); attente = []; met(l, W); } return { L };
  },
  /** Rendre navigable la portion suivie d'un cours d'eau : entre deux de vos lieux s'il y en a au bout, sinon depuis l'aval. Le moins cher qui convient. */
  amenagement(C, nom, N, pid = this.player) {
    const S = this.sites, n0 = N[0], n1 = N[N.length - 1], [bas, haut] = C.R.prof[n0] <= C.R.prof[n1] ? [n0, n1] : [n1, n0], O = [], vus = N.filter((x) => C.R.noms[x] === nom), vue = [...C.R.at].filter(([i, x]) => vus.includes(x) && this.aMoi(S[i], pid)).map((x) => x[0]), km = Math.round(N.slice(1).reduce((a, x, k) => a + d(C.xy[N[k]], C.xy[x]), 0) / 10) * 10;
    const ajoute = (k, q, nm, extra = {}) => { const P = this.ouvragePlan(k, q, pid); if (!P.ok) return; if (k === 'fleuve' && (P.brins || []).flat().filter(([la, lo]) => { const [x, y] = project(la, lo); let b = null, v = 1.2; for (const s of S) { if (s.kind === 'mer' || Math.abs(s.x - x) > v) continue; const z = Math.hypot(s.x - x, s.y - y); if (z < v) { v = z; b = s; } } return b?.owner && b.owner !== pid; }).length * 4 > (P.brins || []).flat().length) return; O.push({ k, sorte: k, q, nom: nm, vue: vue.length ? vue : [P.mere], fleuve: nom, eaux: k === 'fleuve' ? { brins: P.brins } : { nom: P.nom, pts: P.pts }, cost: P.cost, months: P.months, ...extra }); };
    const bout = (x) => vue.filter((i) => this.coursDe(i).includes(nom)).map((i) => [d(S[i], C.xy[x]), i]).filter((y) => y[0] < 25).sort((a, b) => a[0] - b[0])[0]?.[1], a = bout(bas), b = bout(haut); if (a != null && b != null && a !== b) { const P = this.ouvragePlan('lit', { i: a, j: b }, pid); if (P.nom2 == null) ajoute('lit', { i: a, j: b }, `${nom} navigable, ${S[a].name} – ${S[b].name}`); O[0] && O[0].eaux.nom !== nom && O.pop(); }
    if (b != null) ajoute('fleuve', { nom, vers: b }, `${nom} navigable jusqu’à ${S[b].name}`); const h = C.xy[haut]; if (!O.length || b == null) ajoute('fleuve', { nom, vers: { lat: Math.round(h.lat * 1000) / 1000, lon: Math.round(h.lon * 1000) / 1000 } }, `${nom} navigable sur ${km} km`); ajoute('fleuve', { nom, vers: null }, `${nom} navigable sur tout son cours`);
    return O.sort((x, y) => x.cost - y.cost)[0] || null;
  },

  // ---------- les buts ----------
  /** Ce qui manque au royaume : ses peuples les plus enclavés et ses grandes villes mal reliées, ses routes marchandes, ses places fortes trop loin les unes des autres et des levées. T(i) : durées depuis le lieu i. */
  butsDuReseau(src, T, V, pid = this.player) {
    const S = this.sites, W = [], R = new Map(), M = S.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer' && !s.siege); for (const s of M) (R.get(s.region) || R.set(s.region, []).get(s.region)).push(s);
    const ideal = (a, b) => d(a, b) * 1.15 / 2.1 / V, T0 = T(src), lim = (t) => Math.min(t, AXE.loin), tot = M.reduce((a, s) => a + s.pop + 50, 0);
    for (const [r, L] of R) { const p = L.reduce((a, s) => a + s.pop + 50, 0), loin = L.filter((s) => d(s, S[src]) > 120); if (!loin.length) continue; const t = L.reduce((a, s) => a + lim(T0[s.index]) * (s.pop + 50), 0) / p, x = L.reduce((a, s) => a + ideal(s, S[src]) * (s.pop + 50), 0) / p, porte = [...loin].sort((a, b) => b.pop * (b.kind === 'ville' ? 3 : 1) - a.pop * (a.kind === 'ville' ? 3 : 1))[0]; W.push({ type: 'region', r, a: src, b: porte.index, L: L.map((s) => s.index), v: Math.sqrt(p / tot) * (t - x), w: Math.sqrt(p / tot) }); }
    const Vl = M.filter((s) => s.kind === 'ville').sort((a, b) => b.pop - a.pop), G = []; for (const s of Vl) if (G.length < 9 && G.every((q) => d(q, s) > 220)) G.push(s);
    for (let i = 0; i < G.length; i++) { const Ti = T(G[i].index); for (let j = i + 1; j < G.length; j++) { const a = G[i], b = G[j], x = ideal(a, b), t = lim(Ti[b.index]); if (t < 1.25 * x + 0.1) continue; const w = Math.sqrt(Math.sqrt((a.pop + 50) * (b.pop + 50)) / tot) * (a.region === b.region ? 0.7 : 1) / (1 + d(a, b) / 2500); W.push({ type: 'lien', a: a.index, b: b.index, L: [b.index], v: w * (t - x), w }); } }
    W.sort((a, b) => b.v - a.v); return [...this.butsMarchands(pid), ...this.butsMer(pid), ...this.butsMilitaires((i) => T(i, 'inf'), CLASSES.inf.speed, pid), ...W.filter((x) => x.type === 'region').slice(0, 6), ...W.filter((x) => x.type === 'lien').filter((x, k, A) => [x.a, x.b].every((e) => A.slice(0, k).filter((y) => y.a === e || y.b === e).length < 2)).slice(0, 8)].filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  },
  /** Les grands courants de marchands qui traversent vos terres : d'où ils entrent, par où ils sortent, et l'or qu'ils y laissent. */
  butsMarchands(pid = this.player) {
    const S = this.sites, n = S.length, X = []; for (const p of Object.values(this.polities)) if (p.alive && (p.id === pid || this.canTrade(p.id, pid))) for (const r of p.routes || []) {
      if (r.stop) continue; const P = r.path.filter((u) => u < n && this.aMoi(S[u], pid) && S[u].kind !== 'pont' && !S[u].siege && !this.cachee(S[u])); if (P.length < 2) continue; const a = P[0], b = P[P.length - 1]; if (d(S[a], S[b]) < 180) continue; const v = p.id === pid ? r.v || 0 : (r.g || 0) * this.tollRate(pid, p.id); if (v > 0) X.push([v, a, b]);
    }
    const G = []; for (const [v, a, b] of X.sort((x, y) => y[0] - x[0])) { const e = G.find((q) => (d(S[q.a], S[a]) < 160 && d(S[q.b], S[b]) < 160) || (d(S[q.a], S[b]) < 160 && d(S[q.b], S[a]) < 160)); if (e) e.or += v; else if (G.length < 40) G.push({ a, b, or: v }); }
    const tot = G.reduce((a, g) => a + g.or, 0) || 1; return G.sort((a, b) => b.or - a.or).slice(0, 5).map((g) => ({ type: 'commerce', arme: 'mar', a: g.a, b: g.b, L: [g.b], w: Math.sqrt(g.or / tot), v: Math.sqrt(g.or / tot) }));
  },
  /** De la mer à l'intérieur, ou d'une mer à l'autre : les courants étrangers qui passent loin de chez vous et qu'un port bien relié attirerait. */
  butsMer(pid = this.player) {
    const S = this.sites, V = MARCHAND.allure, X = []; for (const p of Object.values(this.polities)) if (p.alive && p.id !== pid && this.canTrade(p.id, pid)) { const taux = this.tollRate(pid, p.id); if (taux > 0) for (const r of p.routes || []) if (!r.stop && r.g > 0) X.push({ a: r.a, b: r.b, v: r.g * taux, tm: this.tempsMarchand(r.path) / V }); } if (!X.length) return [];
    const A = S.filter((s) => s.owner === pid && s.kind === 'ville' && !s.siege && !this.cachee(s)).sort((a, b) => b.pop - a.pop), P = A.filter((s) => s.coastal).slice(0, 14), Q = A.slice(0, 40), R = [];
    for (const a of P) for (const b of Q) { const l = d(a, b); if (a === b || l < 150 || l > 1600 || (b.coastal && (b.index < a.index || this.seaKm(a.index, b.index, pid) < 2.2 * l))) continue; const t = l * 1.1 * 0.45 / V; let v = 0; for (const x of X) { const hors = Math.min(d(S[x.a], a) + d(b, S[x.b]), d(S[x.a], b) + d(a, S[x.b])) * 0.6 / V; if (hors + t < 0.95 * x.tm) v += x.v * Math.min(1, x.tm / (hors + t) - 1); } if (v > 0) R.push([v, a, b]); }
    const G = []; for (const [v, a, b] of R.sort((x, y) => y[0] - x[0])) { if (G.length >= 5) break; if (G.some((g) => d(S[g.a], a) < 200 && d(S[g.b], b) < 200) || G.filter((g) => g.a === a.index).length > 1) continue; G.push({ type: 'mer', arme: 'mar', a: a.index, b: b.index, L: [b.index], w: v, v }); }
    const tot = G[0]?.w || 1; for (const g of G) g.w = g.v = Math.sqrt(g.w / tot) * 0.6; return G;
  },
  /** Vos places fortes : citadelles, forteresses, fortins, et à défaut les villes les mieux défendues. */
  placesFortes(pid = this.player) { const A = this.sites.filter((s) => s.owner === pid && s.kind !== 'mer' && !s.siege), F = A.filter((s) => s.ft || ['cit', 'fort', 'bast'].includes(s.rang)); return F.length > 1 ? F : A.filter((s) => s.kind === 'ville' && (s.lv.def >= 2 || s.wall > 0)).sort((a, b) => b.lv.def + b.wall - a.lv.def - a.wall || b.pop - a.pop).slice(0, 12); },
  /** Pour chaque place forte : les deux plus proches, et les deux villes voisines où l'on lève le plus d'hommes. */
  butsMilitaires(T, V, pid = this.player) {
    const S = this.sites, F = this.placesFortes(pid), lev = S.filter((s) => s.owner === pid && s.kind === 'ville' && !s.siege), W = [], etr = S.filter((s) => s.owner && s.owner !== pid && s.kind === 'ville'), ideal = (a, b) => d(a, b) * 1.15 / 2.1 / V;
    for (const f of F) {
      const voi = F.filter((x) => x !== f && d(x, f) > 60 && d(x, f) < 1000).sort((a, b) => d(a, f) - d(b, f)).slice(0, 2), hom = lev.filter((x) => x !== f && !voi.includes(x) && d(x, f) > 40 && d(x, f) < 900).sort((a, b) => (b.reserve + b.pop * 0.05) / (150 + d(b, f)) - (a.reserve + a.pop * 0.05) / (150 + d(a, f))).slice(0, 2), L = [...voi, ...hom]; if (!L.length) continue;
      const Tf = T(f.index), R = L.map((x) => [Math.min(Tf[x.index], AXE.loin) - ideal(x, f), x.index]).sort((a, b) => b[0] - a[0]), front = etr.some((x) => d(x, f) < 300) ? 1.4 : 1, w = 0.35 * front * (f.rang === 'cit' ? 1.3 : 1); W.push({ type: 'defense', a: f.index, b: R[0][1], L: L.map((x) => x.index), forts: voi.map((x) => x.index), w, v: w * R.reduce((a, x) => a + Math.max(0, x[0]), 0) / L.length });
    } const K = []; for (const x of W.sort((a, b) => b.v - a.v)) if (x.v > 0 && K.length < 4 && K.every((y) => d(S[y.a], S[x.a]) > 200)) K.push(x); return K;
  },
  /** Le voyage une fois tout achevé : « la route jusqu'à Lodja, en barge sur le Tana jusqu'à Pate ». */
  ditTrace(L, b, o, pid = this.player) {
    const S = this.sites; return this.avecOuvrages(L, o, (plus) => {
      const E = []; for (const e of this.logiEtapes(this.logiDe([b.a], o, plus, pid), b.b)) { const k = E[E.length - 1]; if (k && k.via === e.via) k.v = e.v; else E.push({ ...e }); } const nom = (i) => this.nomLieu(S[i]).replace(/^(la )?campagne d(e |u |’)/, ''), G = E.filter((e, k) => E.length < 4 || d(S[e.u], S[e.v]) > 45 || k === E.length - 1);
      const M = G.map((e) => { const r = e.via === 2 ? this.riverOf(e.u) || this.riverOf(e.v) : null; return `${e.via === 1 ? 'la route' : e.via === 3 ? 'la mer' : r && !/^Canal/.test(r) ? `les barges sur ${eauDite(r)}` : 'les barges'} jusqu’à ${nom(e.v)}`; }); return M.length ? `De ${nom(b.a)} : ${(M.length > 5 ? [...M.slice(0, 4), '…', M[M.length - 1]] : M).join(', ')}.` : '';
    }, pid);
  },

  /**
   * Cherche les projets. La fonction rend la main (yield : avancement de 0 à 1) entre deux études.
   * Renvoie [{ nom, but: { type, a, b, r, t0, t1 }, dit, L, tr, cost, avant, apres, or }].
   */
  * chercherProjets(de, o0 = {}, pid = this.player) {
    const S = this.sites, o = { arme: o0.arme || 'inf', eau: true, mer: true, mois: null }, V = o.arme === 'mar' ? MARCHAND.allure : CLASSES[o.arme].speed, src = de[0] ?? this.capitalOf(pid); if (src == null) return []; const H = this.poles(de, pid); if (H.length < 2) return [];
    const CT = new Map(), oD = (arme) => (arme === o.arme ? o : { ...o, arme }), armeDe = (b) => b.arme || (b.type === 'defense' && o.arme === 'mar' ? 'inf' : o.arme), T = (i, arme = o.arme) => { const k = `${arme}${i}`; if (!CT.has(k)) CT.set(k, this.avecOuvrages([], oD(arme), (plus) => this.logiDe([i], oD(arme), plus, pid).T, pid)); return CT.get(k); }, base = this.mesurer([], H, o, pid); yield 0.03;
    const duree = (b, Tx) => { let t = 0, p = 0; for (const i of b.L) { const w = b.type === 'region' ? S[i].pop + 50 : 1; t += w * Math.min(Tx[i], AXE.loin); p += w; } return t / p; }, mes = (b, L) => { const q = oD(armeDe(b)); return duree(b, this.avecOuvrages(L, q, (plus) => this.logiDe([b.a], q, plus, pid).T, pid)); };
    const B = this.butsDuReseau(src, T, V, pid), armes = [...new Set(B.map(armeDe))], cartes = {}, R = []; let nc = 0; for (const a of armes) { cartes[a] = []; for (const to of [3, 4]) { cartes[a].push(this.carteDuPossible(oD(a), pid, to)); yield 0.03 + 0.22 * ++nc / (armes.length * 2); } }
    let fait = 0; const av = () => 0.25 + 0.6 * ++fait / (B.length * 4 + 1);
    /** Ce que vaut un projet : le temps gagné sur son but, à la mesure de ce qu'il dessert, contre son prix. */
    const note = (b, t1, or) => (b.t0 - t1) / b.t0 * (b.t0 - t1) * b.w / Math.pow(or + 3000, 0.52);
    for (const b of B) {
      b.t0 = duree(b, T(b.a, armeDe(b))); const X = [], vus = new Set();
      for (const or of AXE.or) {
        const C = cartes[armeDe(b)][or > 20000 ? 1 : 0], Q = this.traces(C, [b.a], or), P = this.chemin(Q, b.b); yield av(); if (!P.length) continue; const sg = P.filter((x) => x.fait || x.e.c > 0).map((x) => `${x.e.k}${x.u}>${x.v}`).join(); if (!sg || vus.has(sg)) continue; vus.add(sg);
        // le tronc, puis, pour une région, les branches vers ses autres places
        let Z = this.enChantiers(C, P, pid); if (!Z || !Z.L.length) continue; let L = this.viables(Z.L, pid); if (L.length < Z.L.length || L.filter((w) => w.k === 'canal').length > 3 || new Set(L.map((w) => w.lot)).size > AXE.max + 1) continue; let t1 = mes(b, L); if (!(t1 < b.t0 * 0.9)) continue; const gratis = new Set(P.map((x) => x.e)); let vu = new Set(P.flatMap((x) => [x.u, x.v]));
        if (b.L.length > 1) for (const i of [...b.L].sort((x, y) => S[y].pop - S[x].pop).slice(0, 7)) { if (vu.has(i) || new Set(L.map((w) => w.lot)).size >= AXE.max) continue; const Y = this.traces(C, [...vu], or * Math.min(1, 0.25 + 3 * (S[i].pop + 50) / b.L.reduce((a, j) => a + S[j].pop + 50, 0)), gratis), P2 = this.chemin(Y, i); if (!P2.some((x) => x.fait || x.e.c > 0)) continue; const Z2 = this.enChantiers(C, P2, pid); if (!Z2?.L.length) continue; const L2 = this.viables([...L, ...Z2.L], pid); if (L2.length < L.length + Z2.L.length) continue; const t2 = mes(b, L2); if (note(b, t2, prix(L2)) < note(b, t1, prix(L)) * 1.01) continue; L = L2; t1 = t2; for (const x of P2) { vu.add(x.u); vu.add(x.v); gratis.add(x.e); } yield av() - 0.6 / (B.length * 4 + 1); fait--; }
        // on retire ce qui ne sert à rien
        for (const l of [...new Set(L.map((w) => w.lot))]) { if (new Set(L.map((w) => w.lot)).size < 2) break; const L2 = this.viables(L.filter((w) => w.lot !== l), pid), t2 = L2.length ? mes(b, L2) : Infinity; if (note(b, t2, prix(L2)) > note(b, t1, prix(L)) * 1.005 || t2 <= t1 + 1e-3) { L = L2; t1 = t2; } }
        if (t1 < b.t0 * 0.9) X.push({ b, L, t1, or: prix(L), s: note(b, t1, prix(L)), eau: L.some((w) => ['fleuve', 'lit', 'canal'].includes(w.k)) });
      }
      if (globalThis.__voir) for (const x of X) console.log('   ·', b.type, b.r != null ? this.regions[b.r].name : S[b.a].name + '–' + S[b.b].name, x.or, b.t0.toFixed(2), x.t1.toFixed(2), (1e3 * x.s).toFixed(1), x.eau ? 'EAU' : ''); X.sort((x, y) => y.s - x.s); if (X[0]) R.push(X[0]); if (X[0]) X[0].prem = X[0]; const autre = X.find((x) => x.eau !== X[0].eau && x.s > 0.4 * X[0].s && x.or < 12 * X[0].or + 15000 && (x.eau ? x.t1 < 0.88 * X[0].t1 : x.or < 0.6 * X[0].or)); if (autre) R.push({ ...autre, s: autre.s * 0.9, prem: X[0] });
    }
    // des projets qui ne se répètent pas
    const cleT = (w) => (w.k === 'voie' ? w.q.L.map((x) => x.map((e) => (obj(e) ? `${e.lat.toFixed(1)},${e.lon.toFixed(1)}` : e)).sort().join('-')) : [`${w.k}${w.fleuve || ''}${w.k === 'canal' ? w.vue : w.k === 'cite' ? `${w.q.lat.toFixed(1)},${w.q.lon.toFixed(1)}` : ''}`]), ens = (x) => (x.K ||= new Set(x.L.flatMap(cleT))), G = [], haut = {}, N = {}, MAX = { region: 4, lien: 3, commerce: 3, mer: 3, defense: 3 };
    for (let k = R.length - 1; k >= 0; k--) if (R[k].b.type === 'mer') { const g = this.gainMarchand(R[k].L, pid); yield 0.86; if (g < 0.5) R.splice(k, 1); else { R[k].gain = g; R[k].s = g / Math.pow(R[k].or + 3000, 0.7); } }   // la mer ne vaut que par l'or des marchands
    for (const x of R) haut[x.b.type] = Math.max(haut[x.b.type] || 0, x.s); for (const x of R.sort((a, b) => b.s / haut[b.b.type] - a.s / haut[a.b.type])) { const ty = x.b.type; if (x.s < 0.1 * haut[ty] || (N[ty] || 0) >= MAX[ty] || (x.prem !== x && !G.includes(x.prem))) continue; if (G.some((y) => { let c = 0; for (const k of ens(x)) if (ens(y).has(k)) c++; return c > 0.6 * Math.min(ens(x).size, ens(y).size) && !(y === x.prem && c < 0.9 * ens(x).size); })) continue; N[ty] = (N[ty] || 0) + 1; G.push(x); }
    const out = []; for (const x of G) {
      const p = { L: x.L }; this.troncons(p, pid); this.nommer(p, pid); p.cost = prix(p.L); p.avant = base; p.apres = Math.min(base, this.mesurer(p.L, H, o, pid)); const b = x.b, nS = (i) => this.nomLieu(S[i]); p.nom = b.type === 'region' ? `Désenclaver : ${this.regions[b.r].name}` : b.type === 'commerce' ? `Route marchande : ${nS(b.a)} – ${nS(b.b)}` : b.type === 'mer' ? (S[b.b].coastal ? `D’une mer à l’autre : ${nS(b.a)} – ${nS(b.b)}` : `De la mer à ${nS(b.b)}, par ${nS(b.a)}`) : b.type === 'defense' ? `Défense : des renforts pour ${nS(b.a)}` : `Relier ${nS(b.a)} et ${nS(b.b)}`; if (G.some((y) => y !== x && y.b === b)) p.nom += x.eau ? ' par l’eau' : ' par la route';
      p.but = { type: b.type, a: b.a, b: b.b, ...(b.r != null ? { r: b.r } : {}), t0: b.t0, t1: x.t1, ...(b.type === 'defense' ? { L: b.L, forts: b.forts } : {}) }; p.dit = this.ditTrace(p.L, b, oD(armeDe(b)), pid); p.or = x.gain ?? this.gainMarchand(p.L, pid); out.push(p); yield Math.min(0.99, 0.86 + 0.13 * out.length / G.length);
    } const rg = { region: 0, lien: 1, commerce: 2, mer: 3, defense: 4 }; return out.sort((a, b) => rg[a.but.type] - rg[b.but.type]);
  },
};
