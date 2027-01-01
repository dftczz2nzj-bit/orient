// Le réseau de routes, de relais et d'embarcadères : ce qu'il faudrait améliorer, et un plan qui le fait monter en gamme étape par étape.
// Une route peut mener à un embarcadère ou à une cité encore en projet : elle attend sa naissance, puis s'y raccorde.
import { KM } from './util.js';
import { ROAD } from './routes.js';
import { project } from '../geo.js';

const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM, obj = (e) => typeof e === 'object' && e, ROM = ['', 'I', 'II', 'III', 'IV'];
const kmL = (a, b) => 111 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180));
export const AXES = { axes: 'Les grands axes', charge: 'Les plus fréquentées', tout: 'Toutes mes routes' };

export const reseau = {
  // ---------- routes vers ce qui n'existe pas encore ----------
  /** Les tronçons réels d'une grande route : { P : [[a, b]…], attend : [[a, b]…] vers des lieux encore à naître }. */
  voieReelle(q, pid = this.player) {
    const P = [], attend = []; for (const [u, v] of q.L) {
      if (!obj(u) && !obj(v)) { P.push(...this.tronconsDe(u, v)); continue; } const i = this.neeIci(u, pid), j = this.neeIci(v, pid); if (i == null || j == null) { attend.push([u, v]); continue; } if (i === j) continue;
      const X = this.landPath(i, j), km = X.reduce((a, r) => a + r.km, 0); if (X.length && km <= 1.6 * d(this.sites[i], this.sites[j]) + 25) { for (const r of X) { const w = this.roadWhy(r, pid); if (!w || /Travaux|mieux/.test(w)) P.push([r.a, r.b]); } } else P.push(...this.tronconsDe(i, j));
    } return { P, attend };
  },
  /** Les embarcadères et les cités prévus par vos projets ou en fondation, pas encore nés ; L : ceux du projet qu'on dessine. */
  prevus(pid = this.player, L = []) {
    const R = [], add = (q, mere, eau, nom) => { if (q?.lat != null && this.neeIci({ lat: q.lat, lon: q.lon }, pid) == null && !R.some((x) => kmL(x, q) < 5)) R.push({ lat: q.lat, lon: q.lon, mere, eau, nom: nom || 'la cité' }); };
    for (const w of L) if (w.k === 'cite') add(w.q, w.mere, w.eau, w.q.nom); for (const p of this.projets_ || []) if (p.owner === pid) for (const w of p.L) if (w.k === 'cite') add(w.q, w.mere, w.eau, w.q.nom); for (const f of this.fondations || []) if (f.owner === pid && !f.ft) add(f, f.mere, null, f.nom); return R;
  },
  /** Par où une route rejoindrait ce bout : vos lieux voisins, [[lieu, km]]. */
  abords(e, pid = this.player) { if (!obj(e)) return [[e, 0]]; const [x, y] = project(e.lat, e.lon), L = this.arcsNeufs(e.lat, e.lon, pid).filter(([i]) => this.aMoi(this.sites[i], pid)); return (L.length ? L : e.mere != null ? [[e.mere, d(this.sites[e.mere], { x, y })]] : []).sort((a, b) => a[1] - b[1]).slice(0, 3); },
  /** Le chemin d'un bout à l'autre, l'un ou l'autre pouvant être en projet : liste de lieux, ou null. */
  cheminPrevu(a, b, pid = this.player) {
    let best = null, v = Infinity; for (const [i, k] of this.abords(a, pid)) for (const [j, l] of this.abords(b, pid)) { const X = i === j ? [] : this.landPath(i, j); if (i !== j && !X.length) continue; const km = k + l + X.reduce((s, r) => s + r.km, 0); if (km >= v) continue; v = km; const P = [i]; for (const r of X) { const u = P[P.length - 1]; P.push(r.a === u ? r.b : r.a); } best = [...(obj(a) ? [a] : []), ...P, ...(obj(b) ? [b] : [])]; }
    return best;
  },
  /** La route qui relie un ouvrage prévu à la ville qui en profiterait le plus : un ouvrage de projet, ou null. */
  accesDe(e, L = [], o = {}, pid = this.player) {
    const ici = this.lieuP(e), V = this.sites.filter((s) => s.owner === pid && s.kind === 'ville' && !s.siege && d(s, ici) < 260).sort((a, b) => b.pop / (60 + d(b, ici)) - a.pop / (60 + d(a, ici))).slice(0, 3);
    for (const s of V) { const w = this.ouvrageTrace('route', e, s.index, L, o, 20, pid); if (w.w) return { ...w.w, sorte: 'voie', acces: 1 }; } return null;
  },

  // ---------- les routes qui comptent ----------
  /** Les routes du royaume à faire monter : [r…], les plus utiles d'abord. quoi : 'axes', 'charge' ou 'tout' ; region : une province, ou null. */
  routesQui(quoi = 'axes', region = null, pid = this.player) {
    const S = this.sites, mien = (r) => this.roadWhy(r, pid) === null || /Travaux|mieux/.test(this.roadWhy(r, pid) || ''), ici = (r) => region == null || S[r.a].region === region || S[r.b].region === region, N = new Map(), vide = this.regle >= 2 ? this.cheminsVides() : new Set(), add = (r, n) => { if (mien(r) && ici(r) && !vide.has(r)) N.set(r, (N.get(r) || 0) + n); };
    const M = this.myRoads(pid), use = (r) => this.roadUse(r); if (quoi === 'tout') for (const r of M) add(r, 1 + use(r).l / 50);
    else if (quoi === 'charge') { const L = M.filter((r) => mien(r) && ici(r) && !vide.has(r)).sort((a, b) => use(b).l - use(a).l); for (const r of L.slice(0, Math.max(8, Math.ceil(L.length * 0.3)))) add(r, 1 + use(r).l); }
    else {
      const cap = this.capitalOf(pid), V = S.filter((s) => s.owner === pid && s.kind === 'ville' && !s.siege && (region == null || s.region === region)).sort((a, b) => b.pop - a.pop), tete = region == null ? cap : V[0]?.index; if (tete == null) return [];
      for (const s of V.slice(0, region == null ? 14 : 8)) if (s.index !== tete) for (const r of this.landPath(tete, s.index)) add(r, 1); for (const r of M.filter((x) => use(x).u > 0.9).slice(0, 12)) add(r, 2);
    } return [...N].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  },
  /** Où un relais sert : villes, carrefours et ponts de ces routes, les plus passants d'abord. */
  etapesRelais(R, pid = this.player) {
    const S = this.sites, N = new Map(); for (const r of R) for (const i of [r.a, r.b]) N.set(i, (N.get(i) || 0) + 1 + this.roadUse(r).l / 40);
    return [...N].filter(([i, n]) => S[i].owner === pid && !S[i].siege && S[i].kind !== 'mer' && !this.cachee(S[i]) && (S[i].kind === 'ville' || n >= 3)).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  },

  // ---------- le plan par étapes ----------
  /** F : { quoi, region, to (niveau des routes), rl (relais), qu (embarcadères), acces }. Rend un projet dont chaque étape attend la précédente, ou null. */
  reseauPlan(F = {}, pid = this.player, nom = null) {
    const S = this.sites, { quoi = 'axes', region = null, to = 3, rl = 2, qu = 0, acces = true } = F, R = this.routesQui(quoi, region, pid), E = this.etapesRelais(R, pid), T = [], Q = qu ? S.filter((s) => s.owner === pid && !s.siege && (region == null || s.region === region) && this.hasQuai(s.index)).map((s) => s.index) : [];
    const rmax = Math.max(0, ...E.map((i) => this.relaisMax(i))), qmax = Math.max(0, ...Q.map((i) => this.quaiMax(i))), n = Math.max(to, Math.min(rl, rmax) + 1, qu ? Math.min(qu, qmax) + 1 : 0);
    for (let v = 1; v <= n; v++) {
      const W = [], L = R.filter((r) => r.l < Math.min(v, this.roadMax(r)) && v <= to).map((r) => [r.a, r.b]), l = v - 1;
      if (L.length) W.push({ k: 'rte', q: { L, to: v, de: v - 1 }, nom: `${L.length} tronçon${L.length > 1 ? 's' : ''} en ${ROAD[v].name.toLowerCase()}`, vue: [...new Set(L.flat())] });
      if (l >= 1 && l <= rl) { const X = E.filter((i) => (S[i].relais || 0) < l && this.relaisMax(i) >= l); if (X.length) W.push({ k: 'niv', q: { L: X.map((i) => [i, 'relais']), to: l, de: l - 1 }, nom: `${X.length} relais de niveau ${ROM[l]}`, vue: X }); }
      if (l >= 1 && l <= qu) { const X = Q.filter((i) => this.quaiLv(i) < l && this.quaiMax(i) >= l); if (X.length) W.push({ k: 'niv', q: { L: X.map((i) => [i, 'quai']), to: l, de: l - 1 }, nom: `${X.length} embarcadère${X.length > 1 ? 's' : ''} de niveau ${ROM[l]}`, vue: X }); }
      if (W.length) T.push([W[0].k === 'rte' ? `${ROAD[v].name}` : `Relais et embarcadères ${ROM[l]}`, W]);
    }
    if (acces) { const W = [], fait = []; for (const e of this.prevus(pid).filter((x) => region == null || S[x.mere]?.region === region).slice(0, 12)) { const w = this.accesDe({ lat: e.lat, lon: e.lon, mere: e.mere, eau: e.eau }, fait, { arme: 'inf', to, rl: Math.min(rl, 3) }, pid); if (!w) continue; fait.push({ ...w, lot: {} }); W.push({ k: 'voie', q: { ...w.q, nom: `Route vers ${e.nom}` }, nom: `Route vers ${e.nom}`, vue: w.vue, libre: 1 }); } if (W.length) T.push(['Accès aux embarcadères et aux cités prévus', W]); }
    const ou = region == null ? '' : ` : ${this.regions[region].name}`, p = this.dessein('reseau', nom || `Réseau par étapes${ou}`, `${R.length} tronçons${rl ? ', avec relais' : ''}${qu ? ' et embarcadères' : ''} ; chaque étape attend la précédente`, T.map(([t, W], k) => [`Étape ${k + 1} : ${t.charAt(0).toLowerCase()}${t.slice(1)}`, W]), pid); if (p) p.etapes = 1; return p;
  },
  /** Ce que vos ingénieurs proposent pour le réseau. */
  desseinsReseau(pid = this.player) {
    const out = [], R = this.routesQui('axes', null, pid), moy = R.length ? R.reduce((a, r) => a + r.l, 0) / R.length : 0; if (R.length < 2) return out; const E = this.etapesRelais(R, pid), rm = Math.max(0, ...E.map((i) => this.relaisMax(i)));
    const a = this.reseauPlan({ quoi: 'axes', to: Math.min(4, Math.floor(moy) + 2), rl: Math.min(rm, Math.floor(moy) + 1), qu: 0, acces: false }, pid, 'Montée en gamme des grands axes'); if (a) out.push(a);
    const T = []; for (let l = 1; l <= rm; l++) { const X = E.filter((i) => (this.sites[i].relais || 0) < l && this.relaisMax(i) >= l); if (X.length) T.push([`Étape ${T.length + 1} : relais ${ROM[l]}`, [{ k: 'niv', q: { L: X.map((i) => [i, 'relais']), to: l, de: l - 1 }, nom: `${X.length} relais de niveau ${ROM[l]}`, vue: X }]]); } const b = T.length ? this.dessein('reseau', 'Ligne de relais', `Armées et marchands changent de montures à ${E.length} étapes des grands axes`, T, pid) : null; if (b) { b.etapes = 1; out.push(b); }
    const Q = this.sites.filter((s) => s.owner === pid && !s.siege && this.hasQuai(s.index)).map((s) => s.index), qm = Math.max(0, ...Q.map((i) => this.quaiMax(i))), U = []; for (let l = 2; l <= qm; l++) { const X = Q.filter((i) => this.quaiLv(i) < l && this.quaiMax(i) >= l); if (X.length) U.push([`Étape ${U.length + 1} : embarcadères ${ROM[l]}`, [{ k: 'niv', q: { L: X.map((i) => [i, 'quai']), to: l, de: l - 1 }, nom: `${X.length} embarcadères de niveau ${ROM[l]}`, vue: X }]]); } const c = U.length ? this.dessein('reseau', 'Embarcadères et halage', 'Les barges vont plus vite et chargent mieux sur vos fleuves et vos canaux', U, pid) : null; if (c) { c.etapes = 1; out.push(c); }
    if (this.prevus(pid).length) { const e = this.reseauPlan({ quoi: 'axes', to: 0, rl: 0, qu: 0, acces: true }, pid, 'Routes vers les ouvrages prévus'); if (e) { e.effet = 'Vos embarcadères et vos cités à naître seront reliés aux villes voisines'; out.push(e); } }
    return out;
  },

  // ---------- les conseils, à la main ----------
  /** Les améliorations les plus utiles, une par une : { routes : [{ r, cost, u }], relais : [{ i, l, cost, months }] }. */
  conseilsVoies(pid = this.player, n = 6) {
    const S = this.sites, or = (P) => P.ok || /Or insuffisant/.test(P.reason || ''), A = this.routesQui('axes', null, pid), rang = new Map(A.map((r, k) => [r, A.length - k])), C = new Set([...A, ...this.routesQui('charge', null, pid)]);
    const routes = [...C].filter((r) => r.l < this.roadMax(r) && !this.roadWhy(r, pid)).map((r) => ({ r, u: this.roadUse(r).u, cost: this.roadCost(r) })).sort((a, b) => (b.u > 1) - (a.u > 1) || a.r.l - b.r.l || (rang.get(b.r) || 0) - (rang.get(a.r) || 0) || b.u - a.u).slice(0, n);
    const relais = this.etapesRelais(A.length ? A : [...C], pid).map((i) => ({ i, l: (S[i].relais || 0) + 1, P: this.canBuild(i, 'relais', (S[i].relais || 0) + 1, pid) })).filter((x) => x.l <= 3 && or(x.P) && !S[x.i].queue.some((q) => q.cat === 'relais')).slice(0, n).map((x) => ({ i: x.i, l: x.l, cost: x.P.cost, months: x.P.months }));
    return { routes, relais };
  },
  /** Canaux, fleuves, embarcadères et cités qui raccourciraient le plus les trajets depuis la capitale. */
  conseilsEau(pid = this.player, n = 6) { const c = this.capitalOf(pid); if (c == null) return []; const o = { arme: 'inf', eau: true, mer: true, mois: null }; return this.avecOuvrages([], o, () => this.logiIdees([c], o, pid), pid).filter((x) => ['canal', 'fleuve', 'lit', 'quai', 'cite', 'isthme'].includes(x.sorte) && x.ok !== undefined).slice(0, n); },
};

