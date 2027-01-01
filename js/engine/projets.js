// Grands projets : des ensembles de canaux, de fleuves aménagés, d'embarcadères et de cités fluviales qui se renforcent les uns les autres.
// D'abord les fleuves qu'on aménage, puis les canaux, et en dernier les grandes routes à relais, au meilleur niveau possible. Un ouvrage qui passe près d'une de vos villes s'y arrête.
// On essaie vraiment chaque ouvrage dans le réseau d'eau que les précédents ont créé, et l'on garde celui qui rapproche le plus vos terres pour son prix.
// Un projet se lance par tronçons et se paie mois après mois, selon le budget choisi, sans descendre sous la réserve.
import { CLASSES } from '../data/troops.js';
import { KM } from './util.js';
import { CITE, BAC } from './implantations.js';
import { CANAL, ISTHMES } from './canaux.js';
import { ROAD } from './routes.js';
import { FLUVIAL, QUAI, NAVIGABLES } from './fleuves.js';
import { eauDite } from '../lacs.js';
import { MARCHAND } from './trade.js';
import { RELAY_MUL, RELAY_TECH } from '../data/slots.js';
import { project } from '../geo.js';
import { RIVERS } from '../data/relief.js';

export const PROJET = { loin: 12, systeme: 7, reseau: 16, reserves: [0, 5000, 15000, 30000], budgets: [1000, 2000, 4000, 8000, 15000], arret: 35, poids: { fleuve: 4, lit: 4 } };
const kmL = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return 6371 * Math.hypot(x, y); };
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM;
const enCle = (e) => (typeof e === 'object' && e ? `${e.lat.toFixed(2)},${e.lon.toFixed(2)}` : String(e));
const cleDe = (o) => `${o.k}${o.k === 'canal' ? (o.etapes ? [o.etapes[0], o.etapes[o.etapes.length - 1]] : [o.q.i, o.q.j]).map(enCle).sort() : o.k === 'fleuve' ? `${o.q.nom}|${enCle(o.q.vers)}` : JSON.stringify({ ...o.q, nom: 0 })}${o.suite ? `+${cleDe(o.suite)}` : ''}`;
let essai = 0, noLot = 0; const EAUX = new WeakMap();
/** Les cités à naître dont un ouvrage a besoin. */
const neuves = (w) => (w.k === 'cite' ? [w.q] : [...(w.etapes || []), ...(w.suite?.etapes || [])].filter((e) => typeof e === 'object'));
/** Les villes dont un ensemble d'ouvrages améliore déjà l'embarcadère. */
const quaisDe = (L) => new Set(L.flatMap((x) => (x.k === 'voie' ? (x.q.Q || []).map((y) => y[0]) : [])));
const prix = (L) => L.reduce((a, w) => a + w.cost, 0);

export const projets = {
  /** Un lieu d'un projet : une ville (son numéro), ou une cité à naître ({ lat, lon }), avec sa place sur la carte. */
  lieuP(e) { if (typeof e !== 'object') return this.sites[e]; const [x, y] = project(e.lat, e.lon); return { lat: e.lat, lon: e.lon, x, y, neuf: true }; },
  /** La ville née à cet endroit, ou null si elle n'existe pas encore. */
  neeIci(e, pid = this.player) { if (typeof e !== 'object') return e; let b = null, v = CITE.pres; for (const s of this.sites) if ((s.kind === 'ville' || s.bac) && s.owner === pid && Math.abs(s.lat - e.lat) < 0.3) { const k = kmL(s, e); if (k < v) { v = k; b = s.index; } } return b; },
  /** L'ouvrage avec de vrais numéros de villes à la place des cités à naître ; null s'il faut encore les attendre. */
  surPlace(k, q, pid = this.player) { if (k !== 'canal' || (typeof q.i !== 'object' && typeof q.j !== 'object')) return q; const i = this.neeIci(q.i, pid), j = this.neeIci(q.j, pid); return i == null || j == null ? null : { ...q, i, j }; },
  /** Les ouvrages des tronçons déjà lancés de vos projets : partout où l'on cherche des améliorations, ils comptent comme achevés. */
  engages(pid = this.player) {
    const R = []; for (const p of this.projets_ || []) if (p.owner === pid && !p.genre) for (const w of p.L) {
      if (!p.tr[w.tr].on) continue; if (!['fleuve', 'lit'].includes(w.k) || w.eaux) { R.push(w); continue; }
      let e = EAUX.get(w); if (e === undefined) { if (w.k === 'fleuve') { const P = this.fleuvePlan(w.q.nom, w.q.vers ?? null, pid); e = P.brins ? { brins: P.brins } : null; } else { const P = this.litPlan(w.q.i, w.q.j, pid); e = P.pts ? { nom: P.nom, pts: P.pts } : null; } EAUX.set(w, e); }
      if (e) R.push({ ...w, eaux: e });   // sinon il est déjà en chantier, donc déjà compté
    } return R;
  },
  /** Fait fn(plus) dans le monde où ces ouvrages sont achevés, puis remet tout en place. plus.arcs : les passages par les cités à naître. */
  avecOuvrages(L0, o, fn, pid = this.player) {
    const E0 = this.engages(pid), L = E0.length ? [...E0, ...L0] : L0, fo = this.fondations, so = this._socle;
    const S = this.sites, rn = this._rn, v = this._cnV, cx = this.canaux_, Q = new Set(), eau = [], mer = [], cites = [], arcs = [], defaire = [];
    for (const w of L) {
      if (w.k === 'canal') { const [i, j] = [w.q.i, w.q.j], n = (e) => typeof e !== 'object'; eau.push({ a: n(i) ? i : -1, b: n(j) ? j : -1, pa: n(i) ? null : this.lieuP(i), pb: n(j) ? null : this.lieuP(j), nom: 'Canal', owner: pid, reste: 0 }); if (n(i)) Q.add(i); if (n(j)) Q.add(j); }
      else if (w.k === 'lit') { eau.push({ a: w.q.i, b: w.q.j, owner: pid, reste: 0, lit: w.eaux.nom, pts: w.eaux.pts }); Q.add(w.q.i); Q.add(w.q.j); }
      else if (w.k === 'fleuve') eau.push({ owner: pid, lit: w.q.nom, brins: w.eaux.brins, vers: w.q.vers ?? null, reste: 0 });
      else if (w.k === 'voie') this.commeVoie(w, o, arcs, defaire);
      else if (w.k === 'lot') Q.add(w.q.L[0][0]);
      else if (w.k === 'isthme') { const G = ISTHMES[w.q.k]; mer.push([this.byId.get(G.a).index, this.byId.get(G.b).index, G.km]); }
      else if (w.k === 'cite') cites.push(w);
    }
    for (const c of cites) c.acces = L.flatMap((w) => (w.k === 'voie' ? w.q.L.flatMap(([u, v]) => [[u, v], [v, u]]).filter(([e, i]) => typeof e === 'object' && typeof i !== 'object' && kmL(e, c.q) < 5).map(([, i]) => [i, w.q.to || 4]) : []));
    for (const c of cites) c.lv = Math.max(1, ...L.flatMap((w) => (w.k === 'voie' ? w.q.Q || [] : []).filter(([i]) => typeof i === 'object' && kmL(i, c.q) < 5).map((x) => x[1])));
    for (const c of cx || []) if (c.owner === pid && c.reste > 0 && !c.grand && !c.brins) { Q.add(c.a); Q.add(c.b); }   // ce qui est déjà en chantier compte comme fait
    const enC = (cx || []).some((c) => c.owner === pid && c.reste > 0), q0 = [...Q].map((i) => [i, S[i].quai]); this._rn = new Map(); for (const i of Q) S[i].quai ||= true;
    if (eau.length || enC) { this.canaux_ = [...(cx || []).map((c) => (c.owner === pid && c.reste > 0 ? { ...c, reste: 0 } : c)), ...eau]; this._cnV = `projet ${++essai}`; }
    try { 
      if (cites.length) this.fondations = [...(fo || []), ...cites.map((c) => ({ lat: c.q.lat, lon: c.q.lon, nom: c.q.nom || '', owner: pid, mere: c.mere, reste: 1 }))];
      const plus = { arcs: cites.length ? [...arcs, ...this.arcsCites(cites, o, pid)] : arcs, mer }; this._socle = so ? { arcs: [...so.arcs, ...plus.arcs], mer: [...so.mer, ...plus.mer] } : plus; return fn(plus);
    } finally { this.fondations = fo; this._socle = so; for (const [i, q] of q0) S[i].quai = q; while (defaire.length) defaire.pop()(); this.canaux_ = cx; this._cnV = v; this._rn = rn; }
  },
  /** Une grande route : ses tronçons au meilleur niveau, ses relais au meilleur que permet la technique, dans le monde d'essai. */
  commeVoie(w, o, arcs, defaire) {
    const S = this.sites, mar = o.arme === 'mar', V = mar ? MARCHAND.allure : CLASSES[o.arme || 'inf'].speed, W = mar ? null : this.logiMeteo(o.mois ?? null);
    for (const [i, l] of w.q.R) { const v = S[i].relais; if ((v || 0) < l) { S[i].relais = l; defaire.push(() => { S[i].relais = v; }); } }
    for (const [i, l] of w.q.Q || []) { if (typeof i === 'object') continue; const v = S[i].quai; if ((v === true ? 1 : v || 0) < l) { S[i].quai = l; defaire.push(() => { S[i].quai = v; }); } }
    for (const [a, b] of this.voieReelle(w.q).P) {
      const x = this.roadAt(a, b), mul = (RELAY_MUL[S[a].relais || 0] + RELAY_MUL[S[b].relais || 0]) / 2;
      if (x) { const l = Math.min(w.q.to || 4, this.roadMax(x)), l0 = x.l, E = [[a, b], [b, a]].flatMap(([u, v]) => this.adj[u].filter((e) => e.kind === 'land' && e.to === v)); if (l0 >= l) continue; x.l = l; for (const e of E) e.rl = l; defaire.push(() => { x.l = l0; for (const e of E) e.rl = l0; }); }
      else { const dur = this.isRough(S[a]) || this.isRough(S[b]), D = ROAD[Math.min(w.q.to || 4, dur ? 3 : 4)]; arcs.push([a, b, d(S[a], S[b]) * (dur ? 1.5 : 1) * D.k * (o.arme === 'art' ? D.gun : 1) / (mar ? Math.sqrt(mul) : mul) / V * (mar ? 1 : (W[a][0] + W[b][0]) / 2), 1]); }
    }
  },
  relaisMax(i) { const s = this.sites[i]; let l = 0; if (s.kind !== 'mer') while (l < 3 && this.effTech(s) >= RELAY_TECH[l + 1]) l++; return l; },
  quaiMax(i) { const s = this.sites[typeof i === 'object' ? i.mere : i]; let l = 1; while (l < 3 && this.effTech(s) >= QUAI.tech[l + 1]) l++; return l; },
  /** Des embarcadères au meilleur niveau dans ces villes : on y hale les barges d'étape en étape. null si tout y est. */
  halageDe(L, nom, pid = this.player) {
    const S = this.sites, Q = L.filter((i) => typeof i === 'object' || (this.aMoi(S[i], pid) && !S[i].siege && this.quaiLv(i) < this.quaiMax(i))).map((i) => [i, this.quaiMax(i)]); if (!Q.length) return null;
    const q = { L: [], R: [], Q, nom }, X = this.voiePlan(q, pid); return { k: 'voie', sorte: Q.length > 1 ? 'halage' : 'quai', q, nom, vue: [...new Set(Q.map(([e]) => (typeof e === 'object' ? e.mere : e)))], cost: X.total, months: X.duree, est: 0 };
  },
  /** Une grande route par ces lieux ([a, b, c…]) : { k: 'voie', q: { L: tronçons, R: relais voulus } }, ou null si tout y est déjà au mieux. */
  voieDe(P, pid = this.player, to = 4, rl = 3) {
    const S = this.sites, L = [], R = [], nom = (e) => (typeof e === 'object' ? 'la cité' : S[e].name), N = P.filter((e) => typeof e !== 'object'); for (let i = 1; i < P.length; i++) { if (typeof P[i - 1] === 'object' || typeof P[i] === 'object') { L.push([P[i - 1], P[i]]); continue; } const x = this.roadAt(P[i - 1], P[i]); if (x && x.l >= Math.min(to, this.roadMax(x)) && to < 4) continue; if (x && this.roadWhy(x, pid) && x.l < this.roadMax(x) && !/Travaux/.test(this.roadWhy(x, pid))) continue; L.push([P[i - 1], P[i]]); }
    for (const i of N) { const v = Math.min(rl, this.relaisMax(i)); if (this.aMoi(S[i], pid) && !S[i].siege && (S[i].relais || 0) < v) R.push([i, v]); } if (!L.length) return null;
    const q = { L, R, nom: `${to > 3 ? 'Grande route' : 'Route'} ${nom(P[0])} – ${nom(P[P.length - 1])}`, ...(to < 4 ? { to } : {}) }, X = this.voiePlan(q, pid); return X.total > 0 ? { k: 'voie', sorte: 'voie', q, nom: q.nom, vue: N, cost: X.total, months: X.duree, est: 0 } : null;
  },
  /** Ce qui peut s'y ouvrir maintenant (cost, months, L, R, N) et ce qu'il reste à payer jusqu'au bout (total, duree). */
  voiePlan(q, pid = this.player) {
    const S = this.sites, X = { L: [], R: [], N: [], cost: 0, months: 0, total: 0, duree: 0, cours: 0, why: '' };
    const TR = this.voieReelle(q, pid), cap = q.to || 4; for (const [u, v] of TR.attend) { const A = this.lieuP(u), B = this.lieuP(v), k = d(A, B); let t = 0; for (let l = 2; l <= cap; l++) { X.total += this.roadCost({ km: k, rough: false }, l); t += ROAD[l].m; } X.duree = Math.max(X.duree, t); X.why ||= 'Après la cité qui doit y naître'; }
    for (const [a, b] of TR.P) {
      const r = this.roadAt(a, b); let t = 0;
      if (!r) { const l = (this.liens || []).find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)), dur = this.isRough(S[a]) || this.isRough(S[b]), k = d(S[a], S[b]), max = Math.min(cap, dur ? 3 : 4), l0 = this.logiNeuve(S[a], S[b]); for (let v = l0 + 1; v <= max; v++) { X.total += this.roadCost({ km: k, rough: dur }, v); t += ROAD[v].m; } if (l) { X.cours = Math.max(X.cours, l.reste); t += l.reste; } else { const P = this.lienPlan(a, b, pid); X.total += P.cost || 0; t += P.months || 0; if (P.ok) { X.N.push([a, b]); X.cost += P.cost; X.months = Math.max(X.months, P.months); } else X.why ||= P.reason; } }
      else { const u = this.roadUp[Math.min(a, b) * 4096 + Math.max(a, b)]?.left || 0, max = Math.min(cap, this.roadMax(r)); for (let v = r.l + (u ? 2 : 1); v <= max; v++) { X.total += this.roadCost(r, v); t += ROAD[v].m; } if (u) { X.cours = Math.max(X.cours, u); t += u; } else if (r.l < max) { const w = this.roadWhy(r, pid); if (w) X.why ||= w; else { X.L.push([a, b]); X.cost += this.roadCost(r); X.months = Math.max(X.months, ROAD[r.l + 1].m); } } }
      X.duree = Math.max(X.duree, t);
    }
    for (const [i0, l, cat] of [...q.R.map(([i, l]) => [i, l, 'relais']), ...(q.Q || []).map(([i, l]) => [i, l, 'quai'])]) {
      const i = this.neeIci(i0, pid); if (i == null) { for (let v = 2; v <= l; v++) { X.total += this.buildCostOf(pid, cat, v, S[i0.mere]); X.duree += QUAI.months[v]; } X.why ||= 'Après la cité qui doit y naître'; continue; }
      const s = S[i], c = this.lvOf(s, cat), u = s.queue.find((x) => x.cat === cat); let t = u ? u.left : 0; for (let v = c + (u ? 2 : 1); v <= l; v++) t += cat === 'quai' ? QUAI.months[v] : 3; X.duree = Math.max(X.duree, t); if (c >= l) continue; for (let v = c + (u ? 2 : 1); v <= l; v++) X.total += this.buildCostOf(pid, cat, v, s); if (u) X.cours = Math.max(X.cours, u.left); else { const P = this.canBuild(i, cat, c + 1, pid); if (P.ok) { X.R.push([i, cat]); X.cost += P.cost; X.months = Math.max(X.months, P.months); } else X.why ||= P.reason; } }
    const n = X.L.length + X.R.length + X.N.length; return { ...X, n, ok: n > 0, reason: n ? '' : X.cours ? 'Travaux en cours' : X.why || 'Déjà au mieux' };
  },
  voieLancer(q, pid = this.player) {
    const P = this.voiePlan(q, pid), S = this.sites, O = []; if (!P.ok) return null;
    for (const [a, b] of P.N) if (this.relier(a, b, pid).ok) O.push(this.liens[this.liens.length - 1]);
    for (const [a, b] of P.L) { const x = this.roadAt(a, b); this.startRoad(x, pid); O.push(this.roadUp[Math.min(a, b) * 4096 + Math.max(a, b)]); }
    for (const [i, cat] of P.R) if (this.build(i, cat, pid)) O.push(S[i].queue[S[i].queue.length - 1]); return O;
  },
  /** Vos lieux (villes, fermes, mines, ponts…) devant lesquels passe une ligne droite de i à j, dans l'ordre : l'ouvrage s'y arrêtera. null si elle frôle la ville d'un autre. */
  etapesEntre(i, j, pid = this.player, prof = 0) {
    const S = this.sites, a = this.lieuP(i), b = this.lieuP(j), l = d(a, b), E = [];
    for (const s of S) { if (s.kind === 'mer' || s.index === i || s.index === j || Math.min(d(a, s), d(b, s)) < 40) continue; const t = ((s.x - a.x) * (b.x - a.x) + (s.y - a.y) * (b.y - a.y)) * KM * KM / (l * l); if (t <= 0 || t >= 1) continue; const e = d(s, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); if (!this.aMoi(s, pid)) { if (e < 12 && s.kind === 'ville') return null; continue; } if (e < (s.kind === 'ville' ? PROJET.arret : 25)) E.push([t, s.index, e - (s.kind === 'ville' ? 12 : 0)]); }   // à distance proche, la ville d'abord
    E.sort((x, y) => x[0] - y[0]); const R = []; for (const x of E) { const p = R[R.length - 1]; if (p && d(S[p[1]], S[x[1]]) < 45) { if (x[2] < p[2]) R[R.length - 1] = x; } else R.push(x); }
    const T = R.map((x) => x[1]); if (!T.length || prof > 2) return T; const U = [i, ...T, j]; return U.slice(1).flatMap((y, k) => [...(this.etapesEntre(U[k], y, pid, prof + 1) || []), y]).slice(0, -1).filter((x, k, A) => x !== i && x !== j && A.indexOf(x) === k);   // d'une étape à l'autre, on regarde encore

  },
  /** Les passages qu'ouvrent des cités à naître : par leurs chemins, par l'eau, et d'une cité à l'autre. */
  arcsCites(C, o, pid = this.player) {
    const S = this.sites, R = this.riverNet(), mar = o.arme === 'mar', V = mar ? MARCHAND.allure : CLASSES[o.arme || 'inf'].speed, W = mar ? null : this.logiMeteo(o.mois ?? null), l = (i) => (mar ? 1 : W[i][0]), A = [];
    const tE = (u, v, x) => (mar ? this.fretFluvial({ km: x.km }) : Math.max(1, x.aval / FLUVIAL.aval + x.amont / FLUVIAL.amont + x.can / CANAL.vitesse)) * this.halage(u, v, x.km, mar) / V * (l(u) + l(v)) / 2;
    const part = (l, k) => { const m = mar ? Math.sqrt(QUAI.mul[l]) : QUAI.mul[l], p = Math.min(k / 2, QUAI.portee) / Math.max(1, k); return 1 - p + p / m; };
    const N = C.map((c) => {
      let x = 0, b = Infinity; R.P.forEach((p, n) => { const e = (p[0] - c.q.lat) ** 2 + (p[1] - c.q.lon) ** 2; if (e < b) { b = e; x = n; } });
      if (!c.terre && c.q.bac?.length) c.terre = c.q.bac.map((i) => { const [px, py] = project(c.q.lat, c.q.lon); return [i, d(S[i], { x: px, y: py })]; });
      if (!c.terre) { const [px, py] = project(c.q.lat, c.q.lon), ici = { x: px, y: py }; c.terre = this.arcsNeufs(c.q.lat, c.q.lon, pid); if (!c.terre.length) c.terre = [[c.mere, d(S[c.mere], ici)]]; }
      return { x, lv: c.lv || 1, D: this.riverDepuis(x).dist, T: c.terre.map(([i, k]) => [i, k * (this.isRough(S[i]) ? 1.5 : 1) * ROAD[this.logiNeuve(S[i], { tier: 4, lat: c.q.lat, lon: c.q.lon })].k * (o.arme === 'art' ? ROAD[1].gun : 1) / V * l(i)]).concat((c.acces || []).map(([i, to]) => { const [px, py] = project(c.q.lat, c.q.lon), dur = this.isRough(S[i]), D = ROAD[Math.min(to, dur ? 3 : 4)]; return [i, d(S[i], { x: px, y: py }) * (dur ? 1.5 : 1) * D.k * (o.arme === 'art' ? D.gun : 1) / V * l(i)]; })) };
    });
    N.forEach((c, k) => {
      const Q = []; for (const [m, x] of c.D) for (const j of R.villes.get(m) || []) if (this.hasQuai(j)) Q.push([j, x]); Q.sort((a, b) => a[1].km - b[1].km);
      c.T.forEach(([v, t], a) => {
        c.T.forEach(([w, u], b) => { if (a < b) A.push([v, w, t + u, 1]); }); for (const [j, x] of Q.slice(0, 10)) if (j !== v) A.push([v, j, t + tE(v, j, x) * part(c.lv, x.km), 2]);
        for (let m = k + 1; m < N.length; m++) { const x = c.D.get(N[m].x); if (x) for (const [w, u] of N[m].T) if (w !== v) A.push([v, w, t + tE(v, w, x) * part(c.lv, x.km) * part(N[m].lv, x.km) + u, 2]); }
      });
      if (c.lv > 1) for (let a = 0; a < Math.min(6, Q.length); a++) for (let b = a + 1; b < Math.min(6, Q.length); b++) A.push([Q[a][0], Q[b][0], tE(Q[a][0], Q[b][0], Q[a][1]) * part(c.lv, Q[a][1].km) + tE(Q[a][0], Q[b][0], Q[b][1]) * part(c.lv, Q[b][1].km), 2]);   // l'étape, pour qui passe devant
    });
    return A;
  },
  /** Les grandes villes dont on mesure les trajets : les plus peuplées, bien réparties, et le point de départ. */
  poles(de, pid = this.player) {
    const S = this.sites, L = [...de.slice(0, 2)]; for (const ecart of [450, 250, 100]) for (const s of S.filter((x) => x.owner === pid && x.kind === 'ville' && !x.siege).sort((a, b) => b.pop - a.pop)) if (L.length < 7 && !L.includes(s.index) && L.every((i) => d(S[i], s) > ecart)) L.push(s.index); return L;
  },
  /** L'ouvrage demandé, prêt à être essayé avec d'autres. */
  enOuvrage(c, P) { const w = { k: c.k, q: c.q, sorte: c.sorte, nom: c.nom, sub: c.sub, vue: c.vue, cost: P.cost, months: P.months, est: c.est || 0 }; if (c.k === 'fleuve') { w.eaux = { brins: P.brins }; w.fleuve = c.q.nom; } if (c.k === 'lit') { w.eaux = { nom: c.fleuve, pts: P.pts }; w.fleuve = c.fleuve; } if (c.k === 'canal') w.etapes = c.etapes; if (c.k === 'cite') { w.q = { lat: P.lat, lon: P.lon, nom: '' }; w.pt = project(P.lat, P.lon); w.mere = P.mere; w.eau = P.fleuve; w.cote = P.cote; } return w; },
  /**
   * Cherche les grands projets. C'est long : la fonction rend la main (yield : avancement de 0 à 1) entre deux essais.
   * Renvoie [{ nom, L: ouvrages dans l'ordre, cost, months, avant, apres (mois en moyenne entre vos grandes villes et vos terres), or (gain des marchands par mois) }].
   */
  * chercherProjets(de, o0 = {}, pid = this.player) {
    const S = this.sites, o = { arme: o0.arme || 'inf', eau: true, mer: true, mois: null }, H = this.poles(de, pid), M = S.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer').map((s) => s.index), n = S.length;
    if (H.length < 2) return [];
    /** Temps moyen une fois ces ouvrages faits ; w : l'ouvrage à l'essai, dont on regarde s'il se raccorde aux autres (uni). */
    const mesure = (L, w = null, avec = null) => this.avecOuvrages(L, o, (plus) => {
      if (w && avec?.length) { const Z = new Set(avec.flatMap((x) => x.vue)); for (const i of [...Z]) for (const j of this.riverFrom(i).keys()) Z.add(j); const N = neuves(w), R = this.riverNet(), touche = (e) => { let x = 0, b = Infinity; R.P.forEach((p, n) => { const v = (p[0] - e.lat) ** 2 + (p[1] - e.lon) ** 2; if (v < b) { b = v; x = n; } }); return [...this.riverDepuis(x).dist.keys()].some((m) => (R.villes.get(m) || []).some((j) => Z.has(j))); };
        if (!(w.k !== 'cite' && w.vue.some((i) => Z.has(i))) && !N.some(touche)) return Infinity; }
      let t = 0; for (const h of H) { const T = this.logiDe([h], o, plus, pid).T; for (const i of M) t += Math.min(T[i], PROJET.loin); } return t / H.length / M.length;
    }, pid);
    const milieu = (w) => { const T = w.suite?.etapes || w.etapes; if (T) { const L = T.map((e) => this.lieuP(e)); return { x: L.reduce((a, s) => a + s.x, 0) / L.length, y: L.reduce((a, s) => a + s.y, 0) / L.length }; } if (w.pt) return { x: w.pt[0], y: w.pt[1] }; const V = w.vue.map((i) => S[i]); return { x: V.reduce((a, s) => a + s.x, 0) / V.length, y: V.reduce((a, s) => a + s.y, 0) / V.length }; };
    // ce qui passe par chaque lieu dans les trajets d'aujourd'hui : là où un raccourci sert le plus
    const sert = new Float64Array(2 * n), T0 = [], base = mesure([]); this.avecOuvrages([], o, () => { for (const h of H) { const L = this.logiDe([h], o, {}, pid); T0.push(L.T); for (const i of M) if (L.T[i] < Infinity) for (let v = i; v >= 0; v = L.prev[v]) sert[v]++; } }, pid);
    yield 0.02;
    const villes = S.filter((s) => this.aMoi(s, pid) && !s.siege).map((s) => s.index).sort((a, b) => sert[b] + sert[b + n] - sert[a] - sert[a + n] || S[b].pop - S[a].pop), poids = (i) => sert[i] + sert[i + n];
    // les cours d'eau pas encore navigables de vos terres, et vos villes qui les bordent
    const rives = new Map(); for (const i of villes) if (!this.isRough(S[i])) for (const nom of this.coursDe(i)) (rives.get(nom) || rives.set(nom, []).get(nom)).push(i);
    const vb = CLASSES[o.arme === 'mar' ? 'inf' : o.arme].speed;
    /** Un endroit où une cité pourrait naître, avec les temps pour y aller aujourd'hui. */
    const tete = (lat, lon, mere, eau) => { const [x, y] = project(lat, lon), t = d({ x, y }, S[mere]) / vb; return { lat, lon, x, y, mere, eau, T: T0.map((T) => Math.min(T[mere] + t, PROJET.loin)) }; };
    const tetes = (nom, pres) => { const R = this.riverNet(), X = []; for (let x = 0; x < R.P.length && X.length < 40; x++) { if (nom && R.noms[x] !== nom) continue; const [la, lo] = R.P[x], [px, py] = project(la, lo), ici = { x: px, y: py }; if ((pres && !pres(ici)) || X.some((q) => d(q, ici) < 70) || !M.some((i) => d(S[i], ici) < 110) || S.some((s) => (s.kind === 'ville' ? d(s, ici) < 40 : this.aMoi(s, pid) && d(s, ici) < 22))) continue; const P = this.sansCompter(() => this.citePlan(la, lo, pid), pid)[0]; if (P.ok) X.push(tete(P.lat, P.lon, P.mere, P.fleuve)); } return X; };
    /** Les canaux qui, partant de ces endroits, rapprocheraient le plus : vers une ville, ou vers une autre cité à naître. */
    const neufs = (A, V, max) => {
      const B = [...V.map((i) => ({ i, x: S[i].x, y: S[i].y, lat: S[i].lat, lon: S[i].lon, T: T0.map((T) => Math.min(T[i], PROJET.loin)), p: poids(i) })), ...A.map((a) => ({ ...a, p: poids(a.mere) }))], X = [];
      A.forEach((a, k) => B.forEach((b, m) => { if (m >= V.length && m - V.length <= k) return; const l = d(a, b); if (l < 50 || l > 550 || (b.eau && b.eau === a.eau && l < 200)) return; const t = l / 3.2 / vb; let e = 0; a.T.forEach((x, h) => { e += Math.max(0, Math.abs(x - b.T[h]) - t); }); if (e > 0) X.push([e * (1 + b.p + poids(a.mere)), a, b]); }));
      const Y = [], de = (z) => (z.i != null ? z.i : { lat: z.lat, lon: z.lon, mere: z.mere, eau: z.eau });
      for (const [est, a, b] of X.sort((x, y) => y[0] - x[0]).slice(0, 60)) {
        if (Y.length >= max) break; if (Y.some((q) => q.fin === b && d(q.deb, a) < 120)) continue; const u = de(a), v = de(b), E = this.etapesEntre(u, v, pid); if (!E) continue;
        let T = [u, ...E, v], G = T.slice(1).map((y, k) => this.canalTerrain(this.lieuP(T[k]), this.lieuP(y))); if (E.length && G.some((g) => !g.ok)) { T = [u, v]; G = [this.canalTerrain(a, b)]; } if (G.some((g) => !g.ok)) continue;
        Y.push({ k: 'canal', sorte: 'canal', neuf: 1, fixe: 1, est, deb: a, fin: b, q: { i: T[0], j: T[T.length - 1] }, etapes: T, cost: G.reduce((x, g) => x + g.cost, 0) + CITE.or * T.filter((e) => typeof e === 'object').length, months: Math.max(...G.map((g) => g.months)), nom: 'Canal', vue: [...new Set(T.map((e) => (typeof e === 'object' ? e.mere : e)))] });
      } return Y;
    };
    /** Tout ce qu'on peut faire de plus une fois ces ouvrages achevés : fleuves à aménager, canaux, cités, embarcadères. */
    const vivier = (faits, pres = null) => this.avecOuvrages(faits, o, () => {
      const V = villes.filter((i) => !pres || pres(S[i])).slice(0, pres ? 50 : 120), C = this.logiOuvrages(o, { villes: V, poids: () => 0, pid }).filter((c) => ['canal', 'cite', 'quai', 'isthme'].includes(c.sorte) && (!pres || c.k === 'isthme' || pres(c.pt ? { x: c.pt[0], y: c.pt[1] } : S[c.i])));
      const eauT = (i, j) => d(S[i], S[j]) * 1.25 / 5 / vb;
      for (const [nom, L0] of rives) {
        const L = L0.filter((i) => !pres || pres(S[i])); if (!L.length || !L0.some((i) => !this.riverOf(i))) continue; const A = this.arretsDe(nom).filter((i) => L.includes(i)), n1 = A.length, arcs = (B) => B.slice(1).map((j, k) => [B[k], j, eauT(B[k], j), 2]);
        if (n1) for (const k of new Set([n1 - 1, Math.floor(n1 * 0.66), Math.floor(n1 * 0.33)])) { const B = A.slice(0, k + 1), bas = this.riverOf(B[0]) ? B : [...B]; C.push({ k: 'fleuve', sorte: 'fleuve', q: { nom, vers: A[k] }, i: A[k], arcs: B.length > 1 ? arcs(bas) : [[A[k], A[k], 0, 2]], est0: 1, nom: `${nom} navigable jusqu’à ${S[A[k]].name}`, vue: B }); }
        C.push({ k: 'fleuve', sorte: 'fleuve', q: { nom, vers: null }, i: L[0], arcs: L.length > 1 ? arcs(L) : [[L[0], L[0], 0, 2]], est0: 1, nom: `${nom} navigable sur tout son cours`, vue: L });
        for (let k = 1; k < n1; k++) for (const m of [k - 1, Math.max(0, k - 3)]) if (!this.riverFrom(A[m]).has(A[k])) C.push({ k: 'lit', sorte: 'lit', fleuve: nom, q: { i: A[m], j: A[k] }, i: A[m], arcs: arcs(A.slice(m, k + 1)), est0: 1, nom: `${nom} navigable, ${S[A[m]].name} – ${S[A[k]].name}`, vue: A.slice(m, k + 1) });
      }
      for (const c of C) { if (c.fixe) continue; c.est = c.est0 ? 1e-6 : 0; for (const T of T0) for (const [u, v, t] of c.arcs) { const a = Math.min(T[u], PROJET.loin), b = Math.min(T[v], PROJET.loin); c.est += Math.max(0, b - a - t) * (1 + poids(v)) + Math.max(0, a - b - t) * (1 + poids(u)); } c.est *= PROJET.poids[c.k] || 1; }
      // des canaux qui partent d'une cité à naître, sur les fleuves d'aujourd'hui ou sur ceux qu'on aménagerait jusque-là
      const seuils = [...this.engages(pid), ...faits].filter((w) => w.k === 'cite' && this.neeIci(w.q, pid) == null).map((w) => tete(w.q.lat, w.q.lon, w.mere, w.eau)), A1 = [...seuils, ...tetes(null, pres)]; C.push(...neufs(A1, V, 9));
      { const pt = new Map(); for (const rv of RIVERS) { if (!rv.name || NAVIGABLES.has(rv.name) || faits.some((w) => w.fleuve === rv.name)) continue; const n = rv.pts.filter(([la, lo]) => { const [x, y] = project(la, lo), i = { x, y }; return (!pres || pres(i)) && V.some((v) => d(S[v], i) < 100); }).length; if (n) pt.set(rv.name, (pt.get(rv.name) || 0) + n); }
        for (const [nom] of [...pt].sort((a, b) => b[1] - a[1]).slice(0, pres ? 4 : 7)) {
          const F = this.ouvragePlan('fleuve', { nom, vers: null }, pid); if (!F.brins) continue;
          this.avecOuvrages([{ k: 'fleuve', q: { nom, vers: null }, eaux: F }], o, () => { for (const c of neufs(tetes(nom, pres), V, 3)) { const e = c.etapes.find((x) => typeof x === 'object'), v = { lat: e.lat, lon: e.lon }; C.push({ k: 'fleuve', sorte: 'fleuve', combo: 1, q: { nom, vers: v }, i: e.mere, suite: c, arcs: [], est: c.est / 2, fixe: 1, nom: `${nom} navigable`, vue: villes.filter((i) => !this.isRough(S[i]) && this.coursDe(i).includes(nom)) }); } }, pid);
        } }
      // le halage : toute une rivière, ou tout un canal, d'embarcadère en embarcadère
      { const F = new Map(); for (const i of villes) if (this.riverOf(i) && (!pres || pres(S[i]))) for (const nom of new Set([this.riverOf(i), ...this.coursDe(i).filter((x) => [...this.riverFrom(i).keys()].length && NAVIGABLES.has(x))])) (F.get(nom) || F.set(nom, []).get(nom)).push(i); for (const [nom, L] of F) if (L.length > 1) { const w = this.halageDe(L, `Halage sur ${eauDite(nom)}`, pid); if (w) C.push({ ...w, est: 1 / w.cost, i: L[0], arcs: L.slice(1).map((j, k) => [L[k], j, eauT(L[k], j) * 0.6, 2]), est0: 1, pret: 1 }); } }
      C.sort((a, b) => b.est - a.est); const X = [], N = {}, MAXI = { halage: 9, canalN: 8, combo: 6, canal: 22, cite: 14, quai: 10, fleuve: 8, lit: 10, isthme: 2 };
      for (const c of C) {
        const cat = c.combo ? 'combo' : c.neuf ? 'canalN' : c.sorte; if (!(c.est > 0) || (N[cat] || 0) >= MAXI[cat] || X.some((x) => cleDe(x) === cleDe(c))) continue;
        if (c.neuf) { N[cat] = (N[cat] || 0) + 1; X.push(c); continue; }
        if (c.combo) { const P = this.ouvragePlan('fleuve', c.q, pid); if (!P.ok) continue; const w = this.enOuvrage(c, P); w.suite = c.suite; w.cost += c.suite.cost; N[cat] = (N[cat] || 0) + 1; X.push(w); continue; }
        if (c.k === 'cite' && S.some((s) => Math.hypot(s.x - c.pt[0], s.y - c.pt[1]) * KM < (s.kind === 'ville' ? 40 : this.aMoi(s, pid) ? 22 : 0))) continue;   // un lieu est déjà là : un embarcadère suffit
        if (c.sorte === 'quai' && c.k === 'lot') { const w = this.halageDe([c.q.L[0][0]], `Embarcadère à ${S[c.q.L[0][0]].name}`, pid); if (!w || X.some((x) => cleDe(x) === cleDe(w))) continue; Object.assign(c, w, { est: c.est, pret: 1 }); }
        if (c.pret) { const { arcs, i, est0, pret, plus, ...w } = c; N[c.sorte] = (N[c.sorte] || 0) + 1; X.push(w); continue; }
        let P = this.ouvragePlan(c.k, c.q, pid); if (!P.ok) continue;
        if (c.k === 'canal') { const E = this.etapesEntre(c.q.i, c.q.j, pid); if (!E) continue; const T = [c.q.i, ...E, c.q.j], G = T.slice(1).map((j, k) => this.sansCompter(() => this.canalPlan(T[k], j, pid, true), pid)[0]); if (E.length && G.every((g) => g.ok)) { c.etapes = T; P = { ...P, cost: G.reduce((a, g) => a + g.cost, 0), months: Math.max(...G.map((g) => g.months)) }; } else if (E.length && G.some((g) => /existe déjà/.test(g.reason || ''))) continue; }
        N[c.sorte] = (N[c.sorte] || 0) + 1; X.push(this.enOuvrage(c, P));
      }
      return X;
    }, pid);
    /** Les grandes routes qui serviraient le plus, une fois l'eau en place : les tronçons à pied des trajets les plus suivis, et les routes neuves entre villes mal reliées. */
    const voies = (faits, pres = null) => this.avecOuvrages(faits, o, (plus) => {
      const F = new Map(), C = [], ajoute = (P, n) => { if (P.length < 2 || (pres && !P.some((i) => pres(S[i])))) return; const k = [P[0], P[P.length - 1]].sort((a, b) => a - b).join('|'), x = F.get(k); if (x) x.n += n; else F.set(k, { P, n }); };
      for (const h of H) { const L = this.logiDe([h], o, plus, pid), but = M.filter((i) => S[i].kind === 'ville' && L.T[i] < Infinity).sort((a, b) => L.T[b] * Math.sqrt(S[b].pop + 100) - L.T[a] * Math.sqrt(S[a].pop + 100)).slice(0, 16); for (const i of but) { let P = [], t = 0; const fin = () => { if (t > 0.2) ajoute(P, t); P = []; t = 0; }; for (const x of this.logiPas(L, i)) { if (x.via !== 1 || !this.roadAt(x.u, x.v)) { fin(); continue; } if (!P.length) P = [x.u]; P.push(x.v); t += x.t; if (P.length > 9) fin(); } fin(); } }
      const G = this.logiOuvrages(o, { villes: villes.filter((i) => !pres || pres(S[i])).slice(0, 45), poids: () => 0, pid }).filter((c) => c.sorte === 'lien'); for (const c of G) { c.est = 0; for (const T of T0) for (const [u, v, t] of c.arcs) c.est += Math.max(0, Math.min(T[v], PROJET.loin) - Math.min(T[u], PROJET.loin) - t) * (1 + poids(v)) + Math.max(0, Math.min(T[u], PROJET.loin) - Math.min(T[v], PROJET.loin) - t) * (1 + poids(u)); }
      for (const x of [...F.values()].sort((a, b) => b.n - a.n).slice(0, 14)) { const w = this.voieDe(x.P, pid); if (w) C.push({ ...w, est: x.n }); }
      for (const c of G.filter((x) => x.est > 0).sort((a, b) => b.est - a.est).slice(0, 5)) { const E = this.etapesEntre(c.q.i, c.q.j, pid); if (!E) continue; const w = this.voieDe([c.q.i, ...E, c.q.j], pid); if (w) C.push({ ...w, est: 1, nom: w.nom.replace('Grande route', 'Grande route neuve') }); }
      return C;
    }, pid);
    const bouts = (w) => (w.etapes ? [w.etapes[0], w.etapes[w.etapes.length - 1]] : [w.q.i, w.q.j]).map((e) => this.lieuP(e));
    const deja0 = this.engages(pid); const compatible = (w, L0, L = deja0.length ? [...deja0, ...L0] : L0) => (!w.suite || compatible(w.suite, L0)) && !L.some((x) => cleDe(x) === cleDe(w) || neuves(w).some((e) => x.k === 'cite' && kmL(e, x.q) < 60 && (w.k === 'cite' || kmL(e, x.q) > 1))
      || (w.k === 'canal' && x.k === 'canal' && (() => { const [a, b] = bouts(w), [u, v] = bouts(x); return (d(a, u) < 60 && d(b, v) < 60) || (d(a, v) < 60 && d(b, u) < 60); })())
      || (w.fleuve && x.fleuve === w.fleuve && (w.k === 'fleuve' || x.k === 'fleuve' || w.vue.filter((i) => x.vue.includes(i)).length > 1)) || (w.k === 'voie' && x.k === 'voie' && w.q.L.length > 0 && w.q.L.filter(([a, b]) => x.q.L.some(([u, v]) => (a === u && b === v) || (a === v && b === u))).length * 2 > w.q.L.length));
    const paquet = (w, L) => this.composer(w, L, o, pid);
    const note = (gain, or, k) => gain * (PROJET.poids[k] || 1) / (or + 4000), seuil = (or) => base * (or < 2000 ? 0.0012 : 0.003);
    /** Agrandit un ensemble tant que chaque ouvrage de plus en vaut la peine. */
    const cote = (w) => w.s ?? (w.sorte === 'halage' ? 1 : note(w.est, w.cost) * 1e-9);   // le halage est si bon marché qu'on l'essaie toujours
    const grandir = function* (L, t, V, maxi, tours, avance) {
      for (let k = 0; k < tours && L.length < maxi; k++) {
        if (k === 2 || k === 5 || (k && L[L.length - 1].lot.sorte === 'fleuve')) { const W = V.refaire(L); for (const w of W) if (!V.liste.some((x) => cleDe(x) === cleDe(w))) V.liste.push(w); yield avance(); }
        const X = V.liste.filter((w) => compatible(w, L)).sort((a, b) => cote(b) - cote(a)); let best = null, vus = 0; const unir = V.unir && L.length;
        for (const w of X) { if (vus >= (k ? 9 : 18)) break; vus++; const P = paquet(w, L), m = mesure([...L, ...P], w, unir ? L : null), g = t - m; w.s = m < Infinity ? note(g, prix(P), w.k) : -1e-6; if (g > seuil(prix(P)) && (!best || w.s > best.s)) best = { P, m, g, s: w.s }; yield avance(); }
        if (!best) break; best.P[0].lot.g = best.g; L.push(...best.P); t = best.m;
      } return t;
    };
    let fait = 0; const av = () => Math.min(0.97, ++fait / 260);
    // 1. les ouvrages maîtres, éloignés les uns des autres
    const tout = vivier([]); yield av(); const maitres = [...tout.filter((w) => w.k === 'canal' && !w.neuf).slice(0, 12), ...tout.filter((w) => w.neuf).slice(0, 5), ...tout.filter((w) => w.suite).slice(0, 5), ...tout.filter((w) => (w.k === 'fleuve' && !w.suite) || w.k === 'lit').slice(0, 12)];
    for (const w of maitres) { const P = paquet(w, []); w.g = base - mesure(P); w.s = note(w.g, prix(P), w.k); yield av(); }
    const force = (w) => w.g * (PROJET.poids[w.k] || 1) / Math.sqrt(w.cost), germes = []; for (const w of maitres.filter((x) => x.g > 0.003 * base).sort((a, b) => force(b) - force(a))) if (germes.length < 3 && germes.every((x) => d(milieu(x), milieu(w)) > 550)) germes.push(w);
    // 2. autour de chacun, un système d'un seul tenant ; les routes ne viennent qu'à la fin, pour ce que l'eau n'atteint pas
    const R = [];
    for (const w of germes) {
      const c = milieu(w), pres = (s) => d(s, c) < 480, L = paquet(w, []); L[0].lot.g = w.g; const V = { liste: vivier(L, pres).map((x) => ({ ...x })), refaire: (Y) => vivier(Y, pres), unir: 1 }; yield av();
      let t = yield* grandir(L, base - w.g, V, PROJET.systeme + L.length, 6, av); const W = voies(L, pres); yield av(); t = yield* grandir(L, t, { liste: W, refaire: () => [], unir: 1 }, 99, 2, av); if (L.length > 1) R.push({ L, apres: t });
    }
    // 3. tout relier d'un seul réseau
    if (R.length) {
      let L = []; for (const p of R) for (const l of new Set(p.L.map((w) => w.lot))) { const P = p.L.filter((w) => w.lot === l); if (P.every((w) => compatible(w, L))) L.push(...P); }
      L = this.viables(L, pid); yield av(); const V = { liste: tout.map((x) => ({ ...x })), refaire: (Y) => vivier(Y) };
      let t = yield* grandir(L, mesure(L), V, Math.max(PROJET.reseau, L.length + 8), 6, av); const W = voies(L); yield av(); t = yield* grandir(L, t, { liste: W, refaire: () => [] }, 99, 4, av); if (R.length > 1 || L.length > R[0].L.length + 1) R.push({ L: [...L], apres: t, grand: 1 });
    }
    // 4. pour comparer : rien que des grandes routes à relais
    { const L = [], W = voies([]); yield av(); const t = yield* grandir(L, base, { liste: W, refaire: (Y) => voies(Y) }, 99, 6, av); if (L.length) R.push({ L, apres: t, routes: 1 }); }
    for (const p of R) {
      p.avant = base; { const n0 = p.L.length; p.L = this.viables(p.L, pid); if (p.L.length < n0) p.apres = mesure(p.L); } if (!p.L.length) continue;
      if (!p.routes) { let plus = 0; for (const c of p.L.filter((w) => w.k === 'cite').slice(0, 6)) { const w = this.accesDe({ lat: c.q.lat, lon: c.q.lon, mere: c.mere, eau: c.eau }, p.L, o, pid); if (!w || w.cost > 0.25 * prix(p.L)) continue; p.L.push(...paquet(w, p.L)); plus = 1; } if (plus) p.apres = Math.min(p.apres, mesure(p.L)); yield av(); }   // chaque embarcadère et chaque cité à naître reçoit sa route
      this.troncons(p, pid); this.nommer(p, pid);
      p.cost = prix(p.L); p.nom = p.routes ? 'Les grandes routes à relais' : p.grand ? 'Le grand réseau du royaume' : this.nomProjet(p.L); p.or = this.gainMarchand(p.L, pid); yield av();
    }
    for (let k = R.length - 1; k >= 0; k--) if (!R[k].L.length) R.splice(k, 1);
    const rg = (p) => (p.routes ? 2 : p.grand ? 1 : 0); return R.sort((a, b) => rg(a) - rg(b) || (b.avant - b.apres) - (a.avant - a.apres));
  },
  /** Le temps moyen entre les pôles et toutes vos terres, ces ouvrages achevés. */
  mesurer(L, H, o, pid = this.player) {
    const M = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer'); return this.avecOuvrages(L, o, (plus) => { let t = 0; for (const h of H) { const T = this.logiDe([h], o, plus, pid).T; for (const s of M) t += Math.min(T[s.index], PROJET.loin); } return t / H.length / M.length; }, pid);
  },

  // ---------- le projet qu'on dessine soi-même ----------
  /** Ce qu'il y a sous le doigt pour ce projet : une de vos villes, une cité déjà prévue, ou un endroit d'un fleuve navigable où en fonder une. r : portée du doigt, en km. */
  boutTrace(lat, lon, L, o, r, pid = this.player, seuls = false) {   // seuls : rien de neuf, seulement vos lieux et ce qui est déjà prévu
    const e = { lat, lon }; let b = null, v = Math.min(60, Math.max(8, r)); for (const s of this.sites) if (Math.abs(s.lat - lat) < 1 && this.aMoi(s, pid)) { const k = kmL(s, e); if (k < v) { v = k; b = s.index; } }
    for (const w of seuls ? this.prevus(pid, L) : [...this.engages(pid), ...L].filter((x) => x.k === 'cite').map((x) => ({ lat: x.q.lat, lon: x.q.lon, mere: x.mere, eau: x.eau }))) { const k = kmL(w, e); if (k < v) { v = k; b = { lat: w.lat, lon: w.lon, mere: w.mere, eau: w.eau }; } } if (b != null) return { e: b }; if (seuls) return { why: 'Touchez un de vos lieux, ou un embarcadère ou une cité prévus' };
    return this.avecOuvrages(L, o, () => { const P = this.sansCompter(() => this.citePlan(lat, lon, pid, Math.max(CITE.rive, Math.min(60, r))), pid)[0]; return P.ok ? { e: { lat: P.lat, lon: P.lon, mere: P.mere, eau: P.fleuve } } : { why: /Touchez/.test(P.reason) ? 'Touchez un de vos lieux ou un fleuve navigable' : P.reason }; }, pid);
  },
  /** Le point d'un cours d'eau le plus proche. */
  surCours(nom, lat, lon) { let b = null, v = Infinity; for (const x of RIVERS) if (x.name === nom) for (let k = 1; k < x.pts.length; k++) { const [a, c] = [x.pts[k - 1], x.pts[k]], n = Math.max(1, Math.ceil(kmL({ lat: a[0], lon: a[1] }, { lat: c[0], lon: c[1] }) / 6)); for (let j = 0; j <= n; j++) { const q = { lat: a[0] + (c[0] - a[0]) * j / n, lon: a[1] + (c[1] - a[1]) * j / n }, z = kmL(q, { lat, lon }); if (z < v) { v = z; b = q; } } } return b; },
  /** Un ouvrage dessiné : { w } prêt à composer, ou { why }. outil : canal (a, b : bouts), route (a, b : villes), cite, fleuve et halage (a : { lat, lon }). */
  ouvrageTrace(outil, a, b, L, o, r = 20, pid = this.player) {
    const S = this.sites, non = (why) => ({ why });
    if (outil === 'canal') return this.avecOuvrages(L, o, () => {
      const eau = (e) => typeof e === 'object' || !!this.riverOf(e) || S[e].lv.port > 0; if (enCle(a) === enCle(b)) return non('Choisissez un autre bout'); let [u, v] = [a, b]; if (!eau(u)) [u, v] = [v, u]; if (!eau(u)) return non('Un canal doit partir d’un fleuve navigable, d’un port ou d’un autre canal');
      const E = this.etapesEntre(u, v, pid), plan = (T) => T.slice(1).map((y, k) => this.canalTerrain(this.lieuP(T[k]), this.lieuP(y))); let T = [u, ...(E || []), v], G = plan(T); if (G.some((g) => !g.ok)) { T = [u, v]; G = plan(T); } const f = G.find((g) => !g.ok); if (f) return non(f.reason);
      if (typeof u !== 'object' && typeof v !== 'object' && T.length === 2 && (this.canauxDe(u).some((c) => c.a === v || c.b === v) || L.some((w) => w.k === 'canal' && [enCle(w.q.i), enCle(w.q.j)].sort().join() === [enCle(u), enCle(v)].sort().join()))) return non('Un canal les relie déjà');
      return { w: { k: 'canal', sorte: 'canal', q: { i: u, j: v }, etapes: T, cost: 0, months: Math.max(...G.map((g) => g.months)), nom: 'Canal', vue: [...new Set(T.map((e) => (typeof e === 'object' ? e.mere : e)))], est: 0 } };
    }, pid);
    if (outil === 'cite') return this.avecOuvrages(L, o, () => {
      const P = this.sansCompter(() => this.citePlan(a.lat, a.lon, pid, Math.max(CITE.rive, Math.min(60, r))), pid)[0]; if (!P.ok) return non(P.reason); if (L.some((w) => w.k === 'cite' && kmL(w.q, P) < CITE.pres)) return non('Une cité est déjà prévue ici');
      return { w: { k: 'cite', sorte: 'cite', q: { lat: P.lat, lon: P.lon, nom: '' }, pt: project(P.lat, P.lon), mere: P.mere, eau: P.fleuve, cote: P.cote, vue: [P.mere], cost: P.cost, months: P.months, nom: 'Cité' } };
    }, pid);
    if (outil === 'quai') return this.avecOuvrages(L, o, () => {   // un embarcadère : dans un lieu à vous au bord de l'eau, au croisement d'une route, ou sur la rive nue
      const deja = quaisDe(L), z = Math.max(18, Math.min(60, r)); let b = null, v = z; for (const s of S) if (this.aMoi(s, pid) && this.riverOf(s.index) && !deja.has(s.index) && !this.hasQuai(s.index)) { const k = kmL(s, a); if (k < v) { v = k; b = s.index; } }
      if (b != null) { const w = this.halageDe([b], `Embarcadère à ${S[b].name}`, pid); if (w) return { w }; }
      const pris = (p) => L.some((x) => x.k === 'cite' && kmL(x.q, p) < BAC.pres), X = this.croisements(null, pid, 999).filter((c) => kmL(c, a) < z && !pris(c)).sort((x, y) => kmL(x, a) - kmL(y, a))[0]; if (X) return { w: this.ouvrageBac(X) };
      const P = this.sansCompter(() => this.citePlan(a.lat, a.lon, pid, Math.max(CITE.rive, z), []), pid)[0]; if (!P.ok) return non(/Touchez/.test(P.reason) ? 'Touchez un cours d’eau navigable, ou que ce projet rend navigable' : P.reason); if (pris(P)) return non('Un embarcadère est déjà prévu ici');
      return { w: this.ouvrageBac({ lat: P.lat, lon: P.lon, bac: [], mere: P.mere, eau: P.fleuve }) };
    }, pid);
    if (outil === 'fleuve') {
      const F = this.fleuveA(a.lat, a.lon); if (!F) return non('Touchez un cours d’eau'); if (F.deja) return non(`${F.nom} est déjà navigable`); if (L.some((w) => w.fleuve === F.nom)) return non(`${F.nom} est déjà dans le projet : retirez-le pour changer son arrêt`);
      const c = this.surCours(F.nom, a.lat, a.lon); let vers = null, v = 30; for (const s of S) if (this.aMoi(s, pid) && this.coursDe(s.index).includes(F.nom)) { const k = kmL(s, c); if (k < v) { v = k; vers = s.index; } } vers ??= { lat: Math.round(c.lat * 1000) / 1000, lon: Math.round(c.lon * 1000) / 1000 };
      const q = { nom: F.nom, vers }, P = this.ouvragePlan('fleuve', q, pid); if (!P.ok) return non(P.reason); const w = this.enOuvrage({ k: 'fleuve', q, sorte: 'fleuve', nom: `${F.nom} navigable${typeof vers === 'object' ? '' : ` jusqu’à ${S[vers].name}`}`, vue: [] }, P);
      this.avecOuvrages([...L, w], o, () => { w.vue = S.filter((s) => this.aMoi(s, pid) && this.riverOf(s.index) && this.coursDe(s.index).includes(F.nom)).map((s) => s.index); if (typeof vers === 'object') { const C = this.sansCompter(() => this.citePlan(vers.lat, vers.lon, pid, 25), pid)[0]; if (C.ok) { w.suite = { k: 'canal', etapes: [{ lat: C.lat, lon: C.lon, mere: C.mere, eau: C.fleuve }], cost: CITE.or, q: {} }; w.cost += CITE.or; w.q = { nom: F.nom, vers: { lat: C.lat, lon: C.lon } }; } } }, pid);
      if (!w.vue.length) w.vue = [P.mere]; return { w };
    }
    if (outil === 'halage') return this.avecOuvrages(L, o, () => {
      const R = this.riverNet(); let x = -1, v = Math.max(25, Math.min(60, r)); R.P.forEach((p, n) => { const k = kmL({ lat: p[0], lon: p[1] }, a); if (k < v) { v = k; x = n; } }); if (x < 0) return non('Touchez un fleuve ou un canal navigable'); const nom = R.noms[x], deja = quaisDe(L);
      const T = S.filter((s) => this.aMoi(s, pid) && this.riverOf(s.index) === nom && !deja.has(s.index)).map((s) => s.index), w = T.length ? this.halageDe(T, `Halage sur ${/^Canal/.test(nom) ? 'le canal' : eauDite(nom)}`, pid) : null; return w ? { w } : non('Vos embarcadères y sont déjà au meilleur niveau');
    }, pid);
    // une grande route : par le chemin qui existe, ou tout droit s'il fait un trop long détour
    if (enCle(a) === enCle(b)) return non('Choisissez un autre lieu'); const to = o.to || 4, rl = o.rl ?? 3, neuf = typeof a === 'object' || typeof b === 'object', W0 = neuf ? this.cheminPrevu(a, b, pid) : null; if (neuf && !W0) return non('Aucun chemin n’y mène depuis vos terres');
    const X = neuf ? [] : this.landPath(a, b), P = neuf ? W0 : [a]; let k = 0; for (const x of X) { const u = P[P.length - 1]; P.push(x.a === u ? x.b : x.a); k += x.km; } const l = neuf ? 0 : d(S[a], S[b]), D = !neuf && (!X.length || k > 1.5 * l) ? this.sansCompter(() => this.lienPlan(a, b, pid), pid)[0] : null; if (!neuf && !X.length && !D.ok) return non(D.reason);
    let w = this.voieDe(D?.ok ? [a, ...(this.etapesEntre(a, b, pid) || []), b] : P, pid, to, rl); if (!w) return non(to < 4 ? 'Cette route est déjà à ce niveau' : 'Cette route est déjà au meilleur niveau');
    const cl = ([u, v]) => [enCle(u), enCle(v)].sort().join('|'), pris = L.filter((x) => x.k === 'voie' && (x.q.to || 4) >= to).flatMap((x) => x.q.L.map(cl)), rel = new Set(L.filter((x) => x.k === 'voie').flatMap((x) => x.q.R.map((y) => y[0])));
    const q = { ...w.q, L: w.q.L.filter((x) => !pris.includes(cl(x))), R: w.q.R.filter(([i]) => !rel.has(i)) }; if (!q.L.length) return non('Cette route est déjà dans le projet'); w = { ...w, q, cost: this.voiePlan(q, pid).total }; return { w };
  },
  ouvrageBac(c) { return { k: 'cite', sorte: 'bac', q: { lat: c.lat, lon: c.lon, nom: '', bac: c.bac }, pt: project(c.lat, c.lon), mere: c.mere, eau: c.eau, cote: false, vue: [c.mere], cost: BAC.or, months: BAC.mois, nom: 'Embarcadère' }; },
  /** Met en forme un projet dessiné : tronçons, noms, prix. ecartes : ce qui a perdu l'ouvrage dont il dépendait. */
  monterProjet(L, nom = null, pid = this.player) {
    const V = this.viables(L, pid), p = { L: V, libre: 1 }, perdus = new Set(L.filter((w) => !V.includes(w)).map((w) => w.lot)); if (!V.length) return { L: [], tr: [], cost: 0, nom, perdus }; this.troncons(p, pid); this.nommer(p, pid); delete p.libre; return { ...p, cost: prix(p.L), nom: nom || this.nomProjet(p.L), perdus };
  },
  /** Reprend un projet déjà mis en forme pour le retoucher. */
  demonter(p) { const T = p.tr.map((t) => ({ id: ++noLot, nom: t.nom, sorte: t.sorte, g: t.g })); return p.L.map(({ tr, ...w }) => ({ ...w, lot: T[tr] })); },
  /** Donne leur nom aux cités à naître, puis aux canaux et aux fleuves qui y mènent. */
  nommer(p, pid = this.player) {
    const pris = new Set(), N = [], nomDe = (e) => (typeof e === 'object' ? N.find((c) => kmL(c, e) < 1)?.nom || 'la cité' : this.sites[e].name);
    for (const w of p.L) if (w.k === 'cite') { let k = 0, nom; if (w.q.bac) { nom = this.nomBac(w.q.lat, w.q.lon, w.q.bac, [...pris]); pris.add(nom); w.q = { ...w.q, nom }; N.push(w.q); w.nom = `${nom}, sur ${/^Canal/.test(w.eau) ? 'le canal' : w.eau}`; w.sub = ''; continue; } do nom = this.nomVille(w.q.lat, w.q.lon, w.cote, pid, { fluv: true, k: k++ }); while (pris.has(nom) && k < 9); pris.add(nom); w.q = { ...w.q, nom }; N.push(w.q); w.nom = `Fonder ${nom}, sur ${/^Canal/.test(w.eau) ? 'le canal' : w.eau}`; w.sub = ''; }
    for (const w of p.L) if (w.k === 'voie' && w.q.Q?.length === 1) { const [e, l] = w.q.Q[0]; w.nom = `${QUAI.nom[l]} à ${nomDe(e)}`; w.q = { ...w.q, nom: w.nom }; }
    const P0 = this.prevus(pid, p.L), nomV = (e) => (typeof e === 'object' ? N.find((c) => kmL(c, e) < 5)?.nom || P0.find((c) => kmL(c, e) < 5)?.nom || this.sites[this.neeIci(e, pid)]?.name || 'la cité' : this.sites[e].name); for (const w of p.L) if (w.k === 'voie' && w.q.L.length && w.q.L.flat().some((e) => typeof e === 'object')) { const A = w.q.L[0], Z = w.q.L[w.q.L.length - 1], b = [typeof A[0] === 'object' || w.q.L.length < 2 || !Z.includes(A[0]) ? A[0] : A[1], Z[1]], [x, y] = typeof b[0] === 'object' ? [b[1], b[0]] : b; w.nom = `Route ${nomV(x)} – ${nomV(y)}`; w.q = { ...w.q, nom: w.nom }; if (p.tr[w.tr]) p.tr[w.tr].nom = w.nom; }
    for (const w of p.L) { if (w.k === 'canal') w.nom = `Canal ${nomDe(w.q.i)} – ${nomDe(w.q.j)}`; if (w.k === 'fleuve' && w.q.vers?.lat != null) { const nom = nomDe(w.q.vers); w.q = { ...w.q, vers: { ...w.q.vers, nom } }; w.nom = `${w.q.nom} navigable jusqu’à ${nom}`; } }
    p.tr.forEach((t, k) => { const c = p.L.find((w) => w.tr === k); if (!t.T && c.k === 'cite') t.nom = c.nom; });
    for (const t of p.tr) { if (t.T) { const c = t.T.map(nomDe).join(' – '); t.nom = t.eau ? `${t.eau} navigable${t.T.length > 1 ? `, puis canal ${c}` : ` jusqu’à ${c}`}` : `Canal ${c}`; } delete t.T; delete t.eau; }
  },
  /** Cet ouvrage pourra-t-il s'ouvrir une fois ceux-ci achevés ? Un canal peut partir d'une cité qu'ils fondent. */
  ouvrable(w, faits, pid = this.player) {
    if (w.k === 'canal') { const N = [w.q.i, w.q.j].filter((e) => typeof e === 'object' && this.neeIci(e, pid) == null); if (N.length) return N.every((e) => [...this.engages(pid), ...faits].some((x) => x.k === 'cite' && kmL(x.q, e) < 5)) && this.canalTerrain(this.lieuP(w.q.i), this.lieuP(w.q.j)).ok; }
    return this.avecOuvrages(faits, { arme: 'inf' }, () => this.ouvragePlan(w.k, w.q, pid).ok, pid);
  },
  /** Écarte ce qui ne pourrait jamais s'ouvrir, faute d'un ouvrage dont il dépend. */
  viables(L, pid = this.player) {   // la cité d'où part un canal doit elle-même être du projet
    const lots = [...new Set(L.map((w) => w.lot))], faits = [], cites = (P) => P.every((w) => w.k !== 'canal' || [w.q.i, w.q.j].every((e) => typeof e !== 'object' || this.neeIci(e, pid) != null || [...this.engages(pid), ...faits, ...P].some((x) => x.k === 'cite' && kmL(x.q, e) < 5)));   for (let k = 0; k < lots.length;) { const P = L.filter((w) => w.lot === lots[k]); if ((P[0].k === 'voie' && [...P[0].q.L.flat(), ...[...P[0].q.R || [], ...P[0].q.Q || []].map((x) => x[0])].every((e) => typeof e !== 'object' || this.neeIci(e, pid) != null || this.prevus(pid, [...this.engages(pid), ...faits]).some((x) => kmL(x, e) < 5))) || (P[0].k !== 'voie' && cites(P) && this.ouvrable(P[0], faits, pid))) { faits.push(...P); lots.splice(k, 1); k = 0; } else k++; }
    return L.filter((w) => faits.includes(w));
  },
  /** L'ouvrage et ce qui va avec : un canal s'arrête dans les villes qu'il longe, et chaque ville que l'eau atteint reçoit un embarcadère. */
  composer(w, L, o, pid = this.player) {
    const S = this.sites;
    const lot = { id: ++noLot }, H0 = neuves(w).filter((e) => ![...this.engages(pid), ...L].some((x) => x.k === 'cite' && kmL(x.q, e) < 1)), nomP = (e) => (typeof e === 'object' ? '?' : S[e].name);
    const legs = (T) => T.slice(1).map((j, k) => ({ k: 'canal', q: { i: T[k], j }, sorte: 'canal', nom: `Canal ${nomP(T[k])} – ${nomP(j)}`, vue: [...new Set([T[k], j].map((e) => (typeof e === 'object' ? e.mere : e)))], ...(typeof T[k] === 'object' || typeof j === 'object' ? { ligne: [T[k], j].map((e) => { const z = this.lieuP(e); return [z.x, z.y]; }) } : {}), cost: this.canalTerrain(this.lieuP(T[k]), this.lieuP(j)).cost || 0, months: 0 }));
    const cites = w.k === 'cite' ? [] : H0.map((e) => ({ k: 'cite', sorte: 'cite', q: { lat: e.lat, lon: e.lon, nom: '' }, pt: project(e.lat, e.lon), mere: e.mere, eau: e.eau, cote: false, vue: [e.mere], cost: CITE.or, months: CITE.mois, nom: 'Cité' }));
    const { suite, ...w0 } = w, P = suite ? [{ ...w0, cost: w.cost - suite.cost }, ...cites, ...legs(suite.etapes)] : w.etapes ? [...cites, ...legs(w.etapes)] : [w0]; if (w.k === 'cite') { if (w.q.bac) H0.length = 0; else H0[0] = { ...w.q, mere: w.mere }; }
    if (['canal', 'fleuve', 'lit', 'cite'].includes(w.k)) {   // toutes les villes que l'eau atteint reçoivent un embarcadère, au meilleur niveau, tout le long de l'ouvrage
      w.sans ||= w.k === 'cite' ? [] : this.avecOuvrages([...L, ...P], o, () => S.filter((s) => this.aMoi(s, pid) && !s.siege && this.riverOf(s.index) && !this.hasQuai(s.index)).map((s) => s.index), pid).filter((i) => !this.riverOf(i));
      const deja = quaisDe(L), T = [...new Set([...(w.k === 'cite' ? [] : w.suite ? [...w.vue.filter((i) => w.sans.includes(i)), ...w.suite.etapes] : w.etapes || (w.k === 'canal' ? [w.q.i, w.q.j] : w.vue.filter((i) => w.sans.includes(i) || this.riverOf(i)))).filter((e) => typeof e !== 'object'), ...w.sans])].filter((i) => !deja.has(i)).concat(H0.map((e) => ({ lat: e.lat, lon: e.lon, mere: e.mere }))), h = this.halageDe(T, `Embarcadères ${['', 'I', 'II', 'III'][Math.max(1, ...T.map((i) => this.quaiMax(i)))]} et halage`, pid); if (h) P.push({ ...h, sorte: 'halage' });
    }
    if (w.k === 'fleuve') for (const c of this.avecOuvrages([...L, ...P], o, () => this.croisements(w.fleuve, pid), pid)) if (![...L, ...P].some((x) => x.k === 'cite' && kmL(x.q, c) < BAC.pres)) P.push(this.ouvrageBac(c));   // là où vos routes croisent le fleuve
    if (w.sorte === 'halage' || w.sorte === 'quai') { const deja = quaisDe(L), Q = w.q.Q.filter(([i]) => !deja.has(i)); if (Q.length < w.q.Q.length) { const h = this.halageDe(Q.map((x) => x[0]), w.nom, pid); if (h) P[0] = { ...h, sorte: w.sorte }; } }
    for (const x of P) x.lot = lot; lot.nom = w.nom; lot.T = w.suite?.etapes || w.etapes; lot.eau = w.suite ? w.fleuve : null; lot.sorte = w.k === 'voie' || w.q.bac ? w.sorte : w.k; return P;
  },
  /** Range les ouvrages en tronçons : chaque fleuve, canal ou route avec ses embarcadères et ses cités, dans un ordre où chacun peut s'ouvrir après les précédents. */
  troncons(p, pid = this.player) {
    const S = this.sites, T = new Map(), pos = (w) => (w.pt ? { x: w.pt[0], y: w.pt[1] } : S[w.vue[Math.floor(w.vue.length / 2)]]), gros = (l) => p.libre || ['canal', 'fleuve', 'lit', 'voie', 'isthme', 'halage'].includes(l.sorte);
    for (const w of p.L) if (gros(w.lot)) (T.get(w.lot) || T.set(w.lot, []).get(w.lot)).push(w);
    const G = [...T.keys()]; for (const w of p.L) if (!gros(w.lot)) { const o = pos(w), l = G.filter((x) => x.sorte !== 'voie').map((x) => [Math.min(...T.get(x).flatMap((y) => y.vue.map((i) => d(S[i], o)))), x]).sort((a, b) => a[0] - b[0]).filter((x) => x[0] < 350)[0]; if (l) { T.get(l[1]).push(w); l[1].g = (l[1].g || 0) + (w.lot.g || 0); } else T.set(w.lot, [w]); }
    const reste = [...T.keys()], ordre = [], faits = []; while (reste.length) { let k = reste.findIndex((l) => l.sorte === 'voie' ? false : this.ouvrable(T.get(l)[0], faits, pid)); if (k < 0) k = Math.max(0, reste.findIndex((l) => l.sorte !== 'voie')); const [l] = reste.splice(k, 1); ordre.push(l); faits.push(...T.get(l)); }
    p.tr = ordre.map((l) => ({ lot: l.id, T: l.T, eau: l.eau, nom: l.nom, sorte: l.sorte, g: l.g || 0, on: false })); p.L = ordre.flatMap((l, k) => T.get(l).map(({ lot, sans, s, deb, fin, neuf, fixe, est, ...w }) => ({ ...w, tr: k }))); return p;
  },
  /** « Système Gange – Narmada » : les fleuves que le projet réunit. */
  nomProjet(L) {
    const N = new Map(), add = (x) => x && !/^Canal/.test(x) && N.set(x, (N.get(x) || 0) + 1); for (const w of L) { if (w.k === 'canal') { for (const e of [w.q.i, w.q.j]) add(typeof e === 'object' ? e.eau : this.riverOf(e)); } else if (w.fleuve) { add(w.fleuve); add(w.fleuve); } else if (w.k === 'cite') add(w.eau); else if (w.sorte === 'halage') for (const [i] of w.q.Q.slice(0, 3)) if (typeof i !== 'object') add(this.riverOf(i)); }
    const F = [...N].sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]), c = L.find((w) => w.k === 'canal'); return F.length ? `Système ${F.join(' – ')}` : c ? `Système ${this.sites[c.q.i].name} – ${this.sites[c.q.j].name}` : 'Système fluvial';
  },
  /** Ce que le projet rapporterait par mois : péages des étrangers qui passeraient chez vous, et vos ventes plus rapides. Chaque marchand refait son choix. */
  gainMarchand(L, pid = this.player) {
    const S = this.sites, n = S.length, V = MARCHAND.allure, o = { arme: 'mar', eau: true, mer: true }, chez = (P) => P.some((u) => u < n && S[u].owner === pid), X = [], lieux = [...new Set(L.flatMap((w) => (w.mere != null ? [w.mere] : w.vue)))].slice(0, 12), rn = this._rn; this._rn = new Map();
    try {
      for (const p of Object.values(this.polities)) if (p.alive && this.canTrade(p.id, pid)) for (const r of p.routes || []) if (!r.stop) X.push({ r, p: p.id, tm: this.tempsMarchand(r.path) / V, w: (r.g || 0) / (r.jam?.k || 1), deja: this.surPath(r.path), but: r.path[r.path.length - 1], taux: p.id === pid ? 0 : this.tollRate(pid, p.id), court: Infinity });
      this.avecOuvrages(L, o, (plus) => { for (const i of lieux) { const T = this.logiDe([i], o, plus, pid).T; for (const x of X) x.court = Math.min(x.court, T[x.r.a] + T[x.r.b]); } }, pid);
      const Y = X.filter((x) => x.court < x.tm * 0.98).sort((a, b) => (b.r.g || 0) - (a.r.g || 0)).slice(0, 45), voir = (x, arcs) => { const Z = this.vautMieux(x.p, x.r, this.tradeMap(x.r.a, x.p, x.w, x.deja, arcs, x.but), x.deja); const la = this.valeurTrajet(x.p, x.r, x.r.path, this.tempsMarchand(x.r.path), 0, x.deja); x.la ??= la; return Z.x > 1.03 ? { x: Z.x * la / x.la, chez: chez(Z.path) } : { x: la / x.la, chez: chez(x.r.path) }; };   // même sans changer de chemin, on y va plus vite
      this.avecOuvrages([], o, (plus) => { const arcs = plus.arcs.map(([u, v, t]) => [u, v, t * V]); for (const x of Y) x.sans = voir(x, arcs); }, pid); let or = 0;
      this.avecOuvrages(L, o, (plus) => { const arcs = plus.arcs.map(([u, v, t]) => [u, v, t * V]); for (const x of Y) { const Z = voir(x, arcs); or += x.p === pid ? (x.r.v || 0) * Math.max(0, Z.x - x.sans.x) : (x.r.g || 0) * x.taux * ((Z.chez ? Z.x : 0) - (x.sans.chez ? x.sans.x : 0)); } }, pid);
      return Math.max(0, or);
    } finally { this._rn = rn; }
  },

  // ---------- le projet adopté ----------
  /** Où en est un ouvrage : 'fait', 'cours', 'pret' ou 'attend' (il lui manque quelque chose), avec la raison, ce qui s'ouvrirait (cost) et ce qu'il reste à payer (tot). */
  etatOuvrage(w, pid = this.player) {
    const S = this.sites, q = w.q, X = this.canaux_ || [], de = (c) => (c ? { e: c.reste > 0 ? 'cours' : 'fait', reste: c.reste, tot: 0 } : null), [qi, qj] = ['niv', 'rte', 'irrig', 'faubourg', 'monument', 'deriv', 'digue', 'aqueduc', 'terre'].includes(w.k) ? [null, null] : w.k === 'canal' ? [this.neeIci(q.i, pid), this.neeIci(q.j, pid)] : [q.i, q.j], meme = (c) => qi != null && qj != null && ((c.a === qi && c.b === qj) || (c.a === qj && c.b === qi)); let r = this.etatDessein(w, pid); if (r) return r;
    if (w.k === 'voie') { const P = this.sansCompter(() => this.voiePlan(q, pid), pid)[0]; return P.cours && !P.ok ? { e: 'cours', reste: P.cours, tot: P.total } : P.ok ? { e: 'pret', cost: P.cost, months: P.months, tot: P.total, vague: P.cours > 0 } : P.total > 0 ? { e: 'attend', why: P.reason, cost: P.total, tot: P.total } : { e: 'fait', tot: 0 }; }
    if (w.k === 'canal' || w.k === 'lit') r = de(X.find(meme)); else if (w.k === 'fleuve') r = de(X.find((c) => c.brins && c.lit === q.nom && (c.vers == null || enCle(c.vers) === enCle(q.vers ?? null)))); else if (w.k === 'isthme') r = de(X.find((c) => c.grand === q.k));
    else if (w.k === 'lot') { const s = S[q.L[0][0]], t = s.queue.find((x) => x.cat === 'quai'); r = s.quai || this.hasQuai(s.index) ? { e: 'fait', tot: 0 } : t ? { e: 'cours', reste: t.left, tot: 0 } : null; }
    else if (w.k === 'cite') { const pr = q.bac ? BAC.pres : CITE.pres, f = (this.fondations || []).find((x) => kmL(x, q) < pr); r = f ? { e: 'cours', reste: f.reste, tot: 0 } : S.some((s) => (q.bac ? s.bac : s.kind === 'ville') && kmL(s, q) < pr) ? { e: 'fait', tot: 0 } : null; }
    if (r) return r; const P = this.ouvragePlan(w.k, q, pid); return P.ok ? { e: 'pret', cost: P.cost, months: P.months, tot: P.cost } : /déjà/.test(P.reason || '') && !/lancés/.test(P.reason) ? { e: 'fait', tot: 0 } : { e: 'attend', why: P.reason, cost: w.cost, tot: w.cost };
  },
  gcsProjet(p) { return (this.gcs || []).filter((c) => c.pj === p.id); },
  /** L'état du projet : par ouvrage (E), par tronçon (T), et ce qu'il reste à payer, chantiers entamés compris. */
  etatProjet(p, pid = p.owner || this.player) {
    const E = p.L.map((w) => this.etatOuvrage(w, pid)), G = p.id ? this.gcsProjet(p) : [], T = p.tr.map((t, k) => { const X = E.filter((_, i) => p.L[i].tr === k), g = G.filter((c) => c.tr === k), du = g.reduce((a, c) => a + Math.max(0, c.cost - c.fait), 0); return { n: X.length, faits: X.filter((x) => x.e === 'fait').length, cours: X.filter((x) => x.e === 'cours' || x.vague).length, reste: X.reduce((a, x) => a + (x.tot || 0), 0) + du, du }; });
    const act = T.filter((_, k) => p.tr[k].on), k = E.findIndex((x, i) => x.e === 'pret' && p.tr[p.L[i].tr].on); return { E, T, faits: E.filter((x) => x.e === 'fait').length, cours: E.filter((x) => x.e === 'cours' || x.vague).length, reste: T.reduce((a, t) => a + t.reste, 0), lance: act.reduce((a, t) => a + t.reste, 0), suivant: k < 0 ? null : { w: p.L[k], ...E[k] } };
  },
  /** Adopte le projet et lance ces tronçons (tous par défaut). F : { garde: réserve, budget: or par mois, ou null pour aller au plus vite, tr: [numéros] }. */
  adopterProjet(p, F = {}, pid = this.player) {
    const x = { id: this.newId('g'), nom: p.nom, owner: pid, garde: F.garde ?? 5000, budget: F.budget ?? null, pause: false, tr: p.tr.map(({ lot, ...t }, k) => ({ ...t, on: F.tr ? F.tr.includes(k) : true })), L: p.L.map(({ k, q, sorte, nom, cost, vue, tr, fleuve, pt, mere, ligne }) => ({ k, q, sorte, nom, cost, vue, tr, ...(fleuve ? { fleuve } : {}), ...(pt ? { pt, mere } : {}), ...(ligne ? { ligne } : {}) })), avant: p.avant, apres: p.apres, or: p.or, ...(p.vers != null ? { vers: p.vers } : {}), ...(p.genre ? { genre: p.genre, effet: p.effet } : {}), ...(p.etapes ? { etapes: 1 } : {}) };
    (this.projets_ ||= []).push(x); const L = this.avancerProjet(x); this.recompute(); this.emit(false); return { ok: true, p: x, ouverts: L };
  },
  /** Ce que le projet peut encore dépenser ce mois-ci : son avance, et ce que donne le trésor. */
  bourseProjet(p) { return p.pause ? 0 : (p.caisse || 0) + this.bourseMois(p); },
  /** Paie le mois : d'abord les chantiers entamés, puis, avec ce qui reste, le suivant dans l'ordre. Un chantier avance à la mesure de ce qui est payé. Renvoie les noms de ceux qui s'ouvrent. */
  avancerProjet(p) {
    const T = this.polities[p.owner], L = [], payer = (v) => this.verser(p, v); if (p.pause) { this.aiderProjet(p); return L; }
    for (const c of this.gcsProjet(p)) { if (!p.tr[c.tr]?.on || c.fait >= c.cost) continue; const v = Math.min(this.bourseProjet(p), c.cost - c.fait); if (v <= 0) break; payer(v); c.fait += v; if (c.fait >= c.cost - 0.5) c.fait = c.cost; }
    let seuls = this.aides(p) && !this.aiderProjet(p);   // des bras sans chantier : ils en ouvrent un, même sans or
    const avant = new Map(), libre = (k) => { if (!p.etapes || !k) return true; if (!avant.has(k)) avant.set(k, p.L.every((x) => x.tr >= k || x.k === 'voie' || !p.tr[x.tr].on || !['pret', 'cours'].includes(this.etatOuvrage(x, p.owner).e))); return avant.get(k); };   // par étapes : la suivante attend que la précédente soit finie, ou bloquée
    for (const w of p.L) {
      if (!p.tr[w.tr].on || (w.k !== 'voie' && !libre(w.tr))) continue; const b = this.bourseProjet(p); if (b < 1 && !seuls) break; const E = this.etatOuvrage(w, p.owner); if (E.e !== 'pret') continue;
      const or = T.gold, P = this.ouvragePlan(w.k, w.q, p.owner), [r] = this.sansCompter(() => this.lancerOuvrage(w.k, w.q, p.owner), p.owner); T.gold = or; if (!r?.length) continue; const v = Math.min(b, P.cost); if (v > 0) payer(v); L.push(w.nom); if (v < P.cost) seuls = false;
      if (v < P.cost) { const c = { id: this.newId('c'), k: w.k, nom: w.nom, site: P.site ?? w.vue[0], owner: p.owner, cost: P.cost, mois: P.months, fait: v, men: [], viv: 0, corvee: false, t: this.t, pj: p.id, tr: w.tr }; (this.gcs ||= []).push(c); for (const o of r) { o.gc = c.id; o.m0 = o.reste ?? o.left; if (o.cost != null) o.cost = 0; } }
    } this.aiderProjet(p); return L;
  },
  projetsMois(notes) {
    for (const p of [...(this.projets_ || [])]) {
      const L = this.avancerProjet(p), moi = p.owner === this.player; if (L.length && moi) notes.push({ type: 'build', site: p.L[0].vue[0], text: `${p.nom} : ${L.length > 1 ? `${L.length} chantiers s’ouvrent (${L.slice(0, 3).join(', ')}${L.length > 3 ? '…' : ''})` : `un chantier s’ouvre, ${L[0]}`}` });
      if (L.length || this.gcsProjet(p).length) continue; const X = this.etatProjet(p); if (X.faits === p.L.length) { this.rendreCaisse(p); this.projets_.splice(this.projets_.indexOf(p), 1); if (moi) notes.push({ type: 'build', site: p.L[0].vue[0], text: `${p.nom} est achevé : ${p.L.length} ouvrages` }); }
    }
  },
  /** F : { garde, budget, pause, tr: [numéro, lancé ?], stop }. À l'arrêt définitif, ce qui est entamé devient un grand chantier ordinaire. */
  projetRegler(id, F) {
    const p = (this.projets_ || []).find((x) => x.id === id); if (!p) return []; for (const k of ['garde', 'budget', 'pause', 'men', 'viv', 'corvee', 'pris']) if (F[k] !== undefined) p[k] = F[k]; if (F.tr) p.tr[F.tr[0]].on = F.tr[1]; let L = [];
    if (F.stop) { for (const c of this.gcsProjet(p)) { this.rendreBras(c); c.viv = 0; c.corvee = false; c.pris = 0; c.budget = 0; c.garde = p.garde; delete c.pj; delete c.tr; } this.rendreCaisse(p); this.projets_.splice(this.projets_.indexOf(p), 1); } else L = this.avancerProjet(p); this.recompute(); this.emit(false); return L;
  },
};
