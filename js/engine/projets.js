// Grands projets : des ensembles de canaux, de fleuves aménagés, d'embarcadères et de cités fluviales qui se renforcent les uns les autres.
// D'abord les fleuves qu'on aménage, puis les canaux, et en dernier les grandes routes à relais, au meilleur niveau possible. Un ouvrage qui passe près d'une de vos villes s'y arrête.
// On essaie vraiment chaque ouvrage dans le réseau d'eau que les précédents ont créé, et l'on garde celui qui rapproche le plus vos terres pour son prix.
// Un projet se lance par tronçons et se paie mois après mois, selon le budget choisi, sans descendre sous la réserve.
import { CLASSES } from '../data/troops.js';
import { KM } from './util.js';
import { CITE } from './implantations.js';
import { CANAL, ISTHMES } from './canaux.js';
import { ROAD } from './routes.js';
import { FLUVIAL } from './fleuves.js';
import { MARCHAND } from './trade.js';
import { RELAY_MUL, RELAY_TECH } from '../data/slots.js';
import { project } from '../geo.js';

export const PROJET = { loin: 12, systeme: 7, reseau: 16, reserves: [0, 5000, 15000, 30000], budgets: [1000, 2000, 4000, 8000, 15000], arret: 35, poids: { fleuve: 4, lit: 4 } };
const kmL = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return 6371 * Math.hypot(x, y); };
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM;
const cleDe = (o) => `${o.k}${o.k === 'canal' ? [o.q.i, o.q.j].sort((a, b) => a - b) : JSON.stringify(o.q)}`;
let essai = 0;

export const projets = {
  /** Fait fn(plus) dans le monde où ces ouvrages sont achevés, puis remet tout en place. plus.arcs : les passages par les cités à naître. */
  avecOuvrages(L, o, fn, pid = this.player) {
    const S = this.sites, rn = this._rn, v = this._cnV, cx = this.canaux_, Q = new Set(), eau = [], mer = [], cites = [], arcs = [], defaire = [];
    for (const w of L) {
      if (w.k === 'canal') { eau.push({ a: w.q.i, b: w.q.j, owner: pid, reste: 0 }); Q.add(w.q.i); Q.add(w.q.j); }
      else if (w.k === 'lit') { eau.push({ a: w.q.i, b: w.q.j, owner: pid, reste: 0, lit: w.eaux.nom, pts: w.eaux.pts }); Q.add(w.q.i); Q.add(w.q.j); }
      else if (w.k === 'fleuve') eau.push({ owner: pid, lit: w.q.nom, brins: w.eaux.brins, vers: w.q.vers ?? null, reste: 0 });
      else if (w.k === 'voie') this.commeVoie(w, o, arcs, defaire);
      else if (w.k === 'lot') Q.add(w.q.L[0][0]);
      else if (w.k === 'isthme') { const G = ISTHMES[w.q.k]; mer.push([this.byId.get(G.a).index, this.byId.get(G.b).index, G.km]); }
      else if (w.k === 'cite') cites.push(w);
    }
    for (const c of cx || []) if (c.owner === pid && c.reste > 0 && !c.grand && !c.brins) { Q.add(c.a); Q.add(c.b); }   // ce qui est déjà en chantier compte comme fait
    const enC = (cx || []).some((c) => c.owner === pid && c.reste > 0), q0 = [...Q].map((i) => [i, S[i].quai]); this._rn = new Map(); for (const i of Q) S[i].quai = true;
    if (eau.length || enC) { this.canaux_ = [...(cx || []).map((c) => (c.owner === pid && c.reste > 0 ? { ...c, reste: 0 } : c)), ...eau]; this._cnV = `projet ${++essai}`; }
    try { return fn({ arcs: cites.length ? [...arcs, ...this.arcsCites(cites, o, pid)] : arcs, mer }); } finally { while (defaire.length) defaire.pop()(); for (const [i, q] of q0) S[i].quai = q; this.canaux_ = cx; this._cnV = v; this._rn = rn; }
  },
  /** Une grande route : ses tronçons au meilleur niveau, ses relais au meilleur que permet la technique, dans le monde d'essai. */
  commeVoie(w, o, arcs, defaire) {
    const S = this.sites, mar = o.arme === 'mar', V = mar ? MARCHAND.allure : CLASSES[o.arme || 'inf'].speed, W = mar ? null : this.logiMeteo(o.mois ?? null);
    for (const [i, l] of w.q.R) { const v = S[i].relais; if ((v || 0) < l) { S[i].relais = l; defaire.push(() => { S[i].relais = v; }); } }
    for (const [a, b] of w.q.L) {
      const x = this.roadAt(a, b), mul = (RELAY_MUL[S[a].relais || 0] + RELAY_MUL[S[b].relais || 0]) / 2;
      if (x) { const l = this.roadMax(x), l0 = x.l, E = [[a, b], [b, a]].flatMap(([u, v]) => this.adj[u].filter((e) => e.kind === 'land' && e.to === v)); if (l0 >= l) continue; x.l = l; for (const e of E) e.rl = l; defaire.push(() => { x.l = l0; for (const e of E) e.rl = l0; }); }
      else { const dur = this.isRough(S[a]) || this.isRough(S[b]), D = ROAD[dur ? 3 : 4]; arcs.push([a, b, d(S[a], S[b]) * (dur ? 1.5 : 1) * D.k * (o.arme === 'art' ? D.gun : 1) / (mar ? Math.sqrt(mul) : mul) / V * (mar ? 1 : (W[a][0] + W[b][0]) / 2), 1]); }
    }
  },
  relaisMax(i) { const s = this.sites[i]; let l = 0; if (s.kind !== 'pont' && s.kind !== 'mer') while (l < 3 && this.effTech(s) >= RELAY_TECH[l + 1]) l++; return l; },
  /** Une grande route par ces lieux ([a, b, c…]) : { k: 'voie', q: { L: tronçons, R: relais voulus } }, ou null si tout y est déjà au mieux. */
  voieDe(P, pid = this.player) {
    const S = this.sites, L = [], R = []; for (let i = 1; i < P.length; i++) { const x = this.roadAt(P[i - 1], P[i]); if (x && this.roadWhy(x, pid) && x.l < this.roadMax(x) && !/Travaux/.test(this.roadWhy(x, pid))) continue; L.push([P[i - 1], P[i]]); }
    for (const i of P) if (S[i].owner === pid && !S[i].siege && (S[i].relais || 0) < this.relaisMax(i)) R.push([i, this.relaisMax(i)]); if (!L.length) return null;
    const q = { L, R, nom: `Grande route ${S[P[0]].name} – ${S[P[P.length - 1]].name}` }, X = this.voiePlan(q, pid); return X.total > 0 ? { k: 'voie', sorte: 'voie', q, nom: q.nom, vue: P, cost: X.total, months: X.duree, est: 0 } : null;
  },
  /** Ce qui peut s'y ouvrir maintenant (cost, months, L, R, N) et ce qu'il reste à payer jusqu'au bout (total, duree). */
  voiePlan(q, pid = this.player) {
    const S = this.sites, X = { L: [], R: [], N: [], cost: 0, months: 0, total: 0, duree: 0, cours: 0, why: '' };
    for (const [a, b] of q.L) {
      const r = this.roadAt(a, b); let t = 0;
      if (!r) { const l = (this.liens || []).find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)), dur = this.isRough(S[a]) || this.isRough(S[b]), k = d(S[a], S[b]), max = dur ? 3 : 4, l0 = this.logiNeuve(S[a], S[b]); for (let v = l0 + 1; v <= max; v++) { X.total += this.roadCost({ km: k, rough: dur }, v); t += ROAD[v].m; } if (l) { X.cours = Math.max(X.cours, l.reste); t += l.reste; } else { const P = this.lienPlan(a, b, pid); X.total += P.cost || 0; t += P.months || 0; if (P.ok) { X.N.push([a, b]); X.cost += P.cost; X.months = Math.max(X.months, P.months); } else X.why ||= P.reason; } }
      else { const u = this.roadUp[Math.min(a, b) * 4096 + Math.max(a, b)]?.left || 0, max = this.roadMax(r); for (let v = r.l + (u ? 2 : 1); v <= max; v++) { X.total += this.roadCost(r, v); t += ROAD[v].m; } if (u) { X.cours = Math.max(X.cours, u); t += u; } else if (r.l < max) { const w = this.roadWhy(r, pid); if (w) X.why ||= w; else { X.L.push([a, b]); X.cost += this.roadCost(r); X.months = Math.max(X.months, ROAD[r.l + 1].m); } } }
      X.duree = Math.max(X.duree, t);
    }
    for (const [i, l] of q.R) { const s = S[i], c = s.relais || 0, u = s.queue.find((x) => x.cat === 'relais'); if (c >= l) continue; for (let v = c + (u ? 2 : 1); v <= l; v++) X.total += this.buildCostOf(pid, 'relais', v, s); if (u) X.cours = Math.max(X.cours, u.left); else { const P = this.canBuild(i, 'relais', c + 1, pid); if (P.ok) { X.R.push(i); X.cost += P.cost; X.months = Math.max(X.months, P.months); } else X.why ||= P.reason; } }
    const n = X.L.length + X.R.length + X.N.length; return { ...X, n, ok: n > 0, reason: n ? '' : X.cours ? 'Travaux en cours' : X.why || 'Déjà au mieux' };
  },
  voieLancer(q, pid = this.player) {
    const P = this.voiePlan(q, pid), S = this.sites, O = []; if (!P.ok) return null;
    for (const [a, b] of P.N) if (this.relier(a, b, pid).ok) O.push(this.liens[this.liens.length - 1]);
    for (const [a, b] of P.L) { const x = this.roadAt(a, b); this.startRoad(x, pid); O.push(this.roadUp[Math.min(a, b) * 4096 + Math.max(a, b)]); }
    for (const i of P.R) if (this.build(i, 'relais', pid)) O.push(S[i].queue[S[i].queue.length - 1]); return O;
  },
  /** Vos villes devant lesquelles passe une ligne droite de i à j, dans l'ordre : l'ouvrage s'y arrêtera. null si elle frôle la ville d'un autre. */
  etapesEntre(i, j, pid = this.player) {
    const S = this.sites, a = S[i], b = S[j], l = d(a, b), E = [];
    for (const s of S) { if (s.kind !== 'ville' || s.index === i || s.index === j || Math.min(d(a, s), d(b, s)) < 40) continue; const t = ((s.x - a.x) * (b.x - a.x) + (s.y - a.y) * (b.y - a.y)) * KM * KM / (l * l); if (t < 0.12 || t > 0.88) continue; const e = d(s, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }); if (s.owner !== pid) { if (e < 12) return null; continue; } if (e < PROJET.arret) E.push([t, s.index, e]); }
    E.sort((x, y) => x[0] - y[0]); const R = []; for (const x of E) { const p = R[R.length - 1]; if (p && d(S[p[1]], S[x[1]]) < 45) { if (x[2] < p[2]) R[R.length - 1] = x; } else R.push(x); } return R.map((x) => x[1]);
  },
  /** Les passages qu'ouvrent des cités à naître : par leurs chemins, par l'eau, et d'une cité à l'autre. */
  arcsCites(C, o, pid = this.player) {
    const S = this.sites, R = this.riverNet(), mar = o.arme === 'mar', V = mar ? MARCHAND.allure : CLASSES[o.arme || 'inf'].speed, W = mar ? null : this.logiMeteo(o.mois ?? null), l = (i) => (mar ? 1 : W[i][0]), A = [];
    const tE = (u, v, x) => (mar ? this.fretFluvial({ km: x.km }) : Math.max(1, x.aval / FLUVIAL.aval + x.amont / FLUVIAL.amont + x.can / CANAL.vitesse)) / V * (l(u) + l(v)) / 2;
    const N = C.map((c) => {
      let x = 0, b = Infinity; R.P.forEach((p, n) => { const e = (p[0] - c.q.lat) ** 2 + (p[1] - c.q.lon) ** 2; if (e < b) { b = e; x = n; } });
      if (!c.terre) { const [px, py] = project(c.q.lat, c.q.lon), ici = { x: px, y: py }; c.terre = [S[c.mere], ...this.voisinsNeufs(c.q.lat, c.q.lon, c.mere)].map((s) => [s.index, d(s, ici)]); }
      return { x, D: this.riverDepuis(x).dist, T: c.terre.map(([i, k]) => [i, k * (this.isRough(S[i]) ? 1.5 : 1) * ROAD[this.logiNeuve(S[i], { tier: 4, lat: c.q.lat, lon: c.q.lon })].k * (o.arme === 'art' ? ROAD[1].gun : 1) / V * l(i)]) };
    });
    N.forEach((c, k) => {
      const Q = []; for (const [m, x] of c.D) for (const j of R.villes.get(m) || []) if (this.hasQuai(j)) Q.push([j, x]); Q.sort((a, b) => a[1].km - b[1].km);
      c.T.forEach(([v, t], a) => {
        c.T.forEach(([w, u], b) => { if (a < b) A.push([v, w, t + u, 1]); }); for (const [j, x] of Q.slice(0, 10)) if (j !== v) A.push([v, j, t + tE(v, j, x), 2]);
        for (let m = k + 1; m < N.length; m++) { const x = c.D.get(N[m].x); if (x) for (const [w, u] of N[m].T) if (w !== v) A.push([v, w, t + tE(v, w, x) + u, 2]); }
      });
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
      if (w && avec?.length) { const Z = new Set(avec.flatMap((x) => x.vue)); for (const i of [...Z]) for (const j of this.riverFrom(i).keys()) Z.add(j); if (w.k === 'cite') { const R = this.riverNet(); let x = 0, b = Infinity; R.P.forEach((p, n) => { const e = (p[0] - w.q.lat) ** 2 + (p[1] - w.q.lon) ** 2; if (e < b) { b = e; x = n; } }); if (![...this.riverDepuis(x).dist.keys()].some((m) => (R.villes.get(m) || []).some((j) => Z.has(j)))) return Infinity; } else if (!w.vue.some((i) => Z.has(i))) return Infinity; }
      let t = 0; for (const h of H) { const T = this.logiDe([h], o, plus, pid).T; for (const i of M) t += Math.min(T[i], PROJET.loin); } return t / H.length / M.length;
    }, pid);
    const milieu = (w) => { if (w.pt) return { x: w.pt[0], y: w.pt[1] }; const V = w.vue.map((i) => S[i]); return { x: V.reduce((a, s) => a + s.x, 0) / V.length, y: V.reduce((a, s) => a + s.y, 0) / V.length }; };
    // ce qui passe par chaque lieu dans les trajets d'aujourd'hui : là où un raccourci sert le plus
    const sert = new Float64Array(2 * n), T0 = [], base = mesure([]); this.avecOuvrages([], o, () => { for (const h of H) { const L = this.logiDe([h], o, {}, pid); T0.push(L.T); for (const i of M) if (L.T[i] < Infinity) for (let v = i; v >= 0; v = L.prev[v]) sert[v]++; } }, pid);
    yield 0.02;
    const villes = M.filter((i) => S[i].kind === 'ville').sort((a, b) => sert[b] + sert[b + n] - sert[a] - sert[a + n] || S[b].pop - S[a].pop), poids = (i) => sert[i] + sert[i + n];
    // les cours d'eau pas encore navigables de vos terres, et vos villes qui les bordent
    const rives = new Map(); for (const i of villes) if (!this.isRough(S[i])) for (const nom of this.coursDe(i)) (rives.get(nom) || rives.set(nom, []).get(nom)).push(i);
    /** Tout ce qu'on peut faire de plus une fois ces ouvrages achevés : fleuves à aménager, canaux, cités, embarcadères. */
    const vivier = (faits, pres = null) => this.avecOuvrages(faits, o, () => {
      const V = villes.filter((i) => !pres || pres(S[i])).slice(0, pres ? 45 : 110), C = this.logiOuvrages(o, { villes: V, poids: () => 0, pid }).filter((c) => ['canal', 'cite', 'quai', 'isthme'].includes(c.sorte) && (!pres || c.k === 'isthme' || pres(c.pt ? { x: c.pt[0], y: c.pt[1] } : S[c.i])));
      const vb = CLASSES[o.arme === 'mar' ? 'inf' : o.arme].speed, eauT = (i, j) => d(S[i], S[j]) * 1.25 / 5 / vb;
      for (const [nom, L0] of rives) {
        const L = L0.filter((i) => !pres || pres(S[i])); if (!L.length || !L0.some((i) => !this.riverOf(i))) continue; const A = this.arretsDe(nom).filter((i) => L.includes(i)), n1 = A.length, arcs = (B) => B.slice(1).map((j, k) => [B[k], j, eauT(B[k], j), 2]);
        if (n1) for (const k of new Set([n1 - 1, Math.floor(n1 * 0.66), Math.floor(n1 * 0.33)])) { const B = A.slice(0, k + 1), bas = this.riverOf(B[0]) ? B : [...B]; C.push({ k: 'fleuve', sorte: 'fleuve', q: { nom, vers: A[k] }, i: A[k], arcs: B.length > 1 ? arcs(bas) : [[A[k], A[k], 0, 2]], est0: 1, nom: `${nom} navigable jusqu’à ${S[A[k]].name}`, vue: B }); }
        C.push({ k: 'fleuve', sorte: 'fleuve', q: { nom, vers: null }, i: L[0], arcs: L.length > 1 ? arcs(L) : [[L[0], L[0], 0, 2]], est0: 1, nom: `${nom} navigable sur tout son cours`, vue: L });
        for (let k = 1; k < n1; k++) for (const m of [k - 1, Math.max(0, k - 3)]) if (!this.riverFrom(A[m]).has(A[k])) C.push({ k: 'lit', sorte: 'lit', fleuve: nom, q: { i: A[m], j: A[k] }, i: A[m], arcs: arcs(A.slice(m, k + 1)), est0: 1, nom: `${nom} navigable, ${S[A[m]].name} – ${S[A[k]].name}`, vue: A.slice(m, k + 1) });
      }
      for (const c of C) { c.est = c.est0 ? 1e-6 : 0; for (const T of T0) for (const [u, v, t] of c.arcs) { const a = Math.min(T[u], PROJET.loin), b = Math.min(T[v], PROJET.loin); c.est += Math.max(0, b - a - t) * (1 + poids(v)) + Math.max(0, a - b - t) * (1 + poids(u)); } c.est *= PROJET.poids[c.k] || 1; }
      C.sort((a, b) => b.est - a.est); const X = [], N = {}, MAXI = { canal: 24, cite: 14, quai: 10, fleuve: 8, lit: 10, isthme: 2 };
      for (const c of C) {
        if (!(c.est > 0) || (N[c.sorte] || 0) >= MAXI[c.sorte] || X.some((x) => cleDe(x) === cleDe(c))) continue;
        if (c.k === 'cite' && S.some((s) => s.kind === 'ville' && Math.hypot(s.x - c.pt[0], s.y - c.pt[1]) * KM < 40)) continue;   // une ville est déjà là : un embarcadère suffit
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
    const compatible = (w, L) => !L.some((x) => cleDe(x) === cleDe(w) || (w.k === 'cite' && x.k === 'cite' && kmL(w.q, x.q) < 60) || (w.k === 'canal' && x.k === 'canal' && ((d(S[w.q.i], S[x.q.i]) < 60 && d(S[w.q.j], S[x.q.j]) < 60) || (d(S[w.q.i], S[x.q.j]) < 60 && d(S[w.q.j], S[x.q.i]) < 60))) || (w.k === 'canal' && x.k === 'canal' && ((x.q.i === w.q.i && x.q.j === w.q.j) || (x.q.i === w.q.j && x.q.j === w.q.i))) || (w.k === 'lot' && (x.k === 'canal' || x.k === 'lit') && [x.q.i, x.q.j].includes(w.q.L[0][0]))
      || (w.fleuve && x.fleuve === w.fleuve && (w.k === 'fleuve' || x.k === 'fleuve' || (w.vue.filter((i) => x.vue.includes(i)).length > 1))) || (w.k === 'voie' && x.k === 'voie' && w.q.L.filter(([a, b]) => x.q.L.some(([u, v]) => (a === u && b === v) || (a === v && b === u))).length * 2 > w.q.L.length));
    /** L'ouvrage et ce qui va avec : un canal s'arrête dans les villes qu'il longe, et chaque ville que l'eau atteint reçoit un embarcadère. */
    const paquet = (w, L) => {
      const lot = {}, P = w.etapes ? w.etapes.slice(1).map((j, k) => ({ k: 'canal', q: { i: w.etapes[k], j }, sorte: 'canal', nom: `Canal ${S[w.etapes[k]].name} – ${S[j].name}`, vue: [w.etapes[k], j], cost: this.canalPrix(w.etapes[k], j, pid), months: 0 })) : [{ ...w }];
      if (['canal', 'fleuve', 'lit'].includes(w.k)) { const deja = new Set(L.flatMap((x) => (x.k === 'lot' ? [x.q.L[0][0]] : ['canal', 'lit'].includes(x.k) ? [x.q.i, x.q.j] : []))); w.sans ||= this.avecOuvrages([...L, ...P], o, () => S.filter((s) => s.owner === pid && s.kind === 'ville' && !s.siege && this.riverOf(s.index) && !this.hasQuai(s.index)).map((s) => s.index), pid).filter((i) => !this.riverOf(i)); for (const i of w.sans) if (!deja.has(i)) P.push({ k: 'lot', q: { L: [[i, 'quai']] }, sorte: 'quai', nom: `Embarcadère à ${S[i].name}`, vue: [i], cost: this.prixQuai(i, pid), months: 2 }); }
      for (const x of P) x.lot = lot; lot.nom = w.etapes ? `Canal ${w.etapes.map((i) => S[i].name).join(' – ')}` : w.nom; lot.sorte = w.k; return P;
    };
    const prix = (L) => L.reduce((a, w) => a + w.cost, 0), note = (gain, or, k) => gain * (PROJET.poids[k] || 1) / (or + 4000), seuil = (or) => base * (or < 2000 ? 0.0012 : 0.003);
    /** Agrandit un ensemble tant que chaque ouvrage de plus en vaut la peine. */
    const grandir = function* (L, t, V, maxi, tours, avance) {
      for (let k = 0; k < tours && L.length < maxi; k++) {
        if (k === 2 || k === 5) { const W = V.refaire(L); for (const w of W) if (!V.liste.some((x) => cleDe(x) === cleDe(w))) V.liste.push(w); yield avance(); }
        const X = V.liste.filter((w) => compatible(w, L)).sort((a, b) => (b.s ?? note(b.est, b.cost) * 1e-9) - (a.s ?? note(a.est, a.cost) * 1e-9)); let best = null, vus = 0; const unir = V.unir && L.length;
        for (const w of X) { if (vus >= (k ? 9 : 14)) break; vus++; const P = paquet(w, L), m = mesure([...L, ...P], w, unir ? L : null), g = t - m; w.s = m < Infinity ? note(g, prix(P), w.k) : -1e-6; if (g > seuil(prix(P)) && (!best || w.s > best.s)) best = { P, m, g, s: w.s }; yield avance(); }
        if (!best) break; best.P[0].lot.g = best.g; L.push(...best.P); t = best.m;
      } return t;
    };
    let fait = 0; const av = () => Math.min(0.97, ++fait / 260);
    // 1. les ouvrages maîtres, éloignés les uns des autres
    const tout = vivier([]); yield av(); const maitres = [...tout.filter((w) => w.k === 'canal').slice(0, 14), ...tout.filter((w) => w.k === 'fleuve' || w.k === 'lit').slice(0, 14)];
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
      const L = []; for (const p of R) for (const w of p.L) if (compatible(w, L)) L.push(w); const V = { liste: tout.map((x) => ({ ...x })), refaire: (Y) => vivier(Y) };
      let t = yield* grandir(L, mesure(L), V, Math.max(PROJET.reseau, L.length + 8), 6, av); const W = voies(L); yield av(); t = yield* grandir(L, t, { liste: W, refaire: () => [] }, 99, 4, av); if (R.length > 1 || L.length > R[0].L.length + 1) R.push({ L: [...L], apres: t, grand: 1 });
    }
    // 4. pour comparer : rien que des grandes routes à relais
    { const L = [], W = voies([]); yield av(); const t = yield* grandir(L, base, { liste: W, refaire: (Y) => voies(Y) }, 99, 6, av); if (L.length) R.push({ L, apres: t, routes: 1 }); }
    for (const p of R) {
      p.avant = base; this.troncons(p, pid); const deja = new Set(); for (const w of p.L) if (w.k === 'cite') { let k = 0, nom; do nom = this.nomVille(w.q.lat, w.q.lon, w.cote, pid, { fluv: true, k: k++ }); while (deja.has(nom) && k < 9); deja.add(nom); w.q = { ...w.q, nom }; w.nom = `Fonder ${nom}, sur ${w.eau}`; w.sub = ''; }
      p.cost = prix(p.L); p.nom = p.routes ? 'Les grandes routes à relais' : p.grand ? 'Le grand réseau du royaume' : this.nomProjet(p.L); p.or = this.gainMarchand(p.L, pid); yield av();
    }
    const rg = (p) => (p.routes ? 2 : p.grand ? 1 : 0); return R.sort((a, b) => rg(a) - rg(b) || (b.avant - b.apres) - (a.avant - a.apres));
  },
  prixQuai(i, pid = this.player) { const s = this.sites[i]; if (s.quai) return 0; const c = this.sites.find((x) => x.owner === pid && !this.hasQuai(x.index) && this.riverOf(x.index) && this.ouvragePlan('lot', { L: [[x.index, 'quai']] }, pid).ok); return c ? this.ouvragePlan('lot', { L: [[c.index, 'quai']] }, pid).cost : 400; },
  canalPrix(i, j, pid = this.player) { const P = this.canalPlan(i, j, pid, true); return P.cost || Math.round(d(this.sites[i], this.sites[j]) * CANAL.or / 100) * 100; },
  /** Range les ouvrages en tronçons : chaque fleuve, canal ou route avec ses embarcadères et ses cités, dans un ordre où chacun peut s'ouvrir après les précédents. */
  troncons(p, pid = this.player) {
    const S = this.sites, T = new Map(), pos = (w) => (w.pt ? { x: w.pt[0], y: w.pt[1] } : S[w.vue[Math.floor(w.vue.length / 2)]]), gros = (l) => ['canal', 'fleuve', 'lit', 'voie', 'isthme'].includes(l.sorte);
    for (const w of p.L) if (gros(w.lot)) (T.get(w.lot) || T.set(w.lot, []).get(w.lot)).push(w);
    const G = [...T.keys()]; for (const w of p.L) if (!gros(w.lot)) { const o = pos(w), l = G.filter((x) => x.sorte !== 'voie').concat(G).map((x) => [Math.min(...T.get(x).flatMap((y) => y.vue.map((i) => d(S[i], o)))), x]).sort((a, b) => a[0] - b[0])[0]; if (l) { T.get(l[1]).push(w); l[1].g = (l[1].g || 0) + (w.lot.g || 0); } else T.set(w.lot, [w]); }
    const reste = [...T.keys()], ordre = [], faits = []; while (reste.length) { let k = reste.findIndex((l) => l.sorte === 'voie' ? false : this.avecOuvrages(faits, { arme: 'inf' }, () => this.ouvragePlan(T.get(l)[0].k, T.get(l)[0].q, pid).ok, pid)); if (k < 0) k = 0; const [l] = reste.splice(k, 1); ordre.push(l); faits.push(...T.get(l)); }
    p.tr = ordre.map((l) => ({ nom: l.nom, sorte: l.sorte, g: l.g || 0, on: false })); p.L = ordre.flatMap((l, k) => T.get(l).map(({ lot, sans, s, ...w }) => ({ ...w, tr: k }))); return p;
  },
  /** « Système Gange – Narmada » : les fleuves que le projet réunit. */
  nomProjet(L) {
    const N = new Map(), add = (x) => x && !/^Canal/.test(x) && N.set(x, (N.get(x) || 0) + 1); for (const w of L) { if (w.k === 'canal') { add(this.riverOf(w.q.i)); add(this.riverOf(w.q.j)); } else if (w.fleuve) { add(w.fleuve); add(w.fleuve); } else if (w.k === 'cite') add(w.eau); else if (w.k === 'lot') add(this.riverOf(w.q.L[0][0])); }
    const F = [...N].sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]), c = L.find((w) => w.k === 'canal'); return F.length ? `Système ${F.join(' – ')}` : c ? `Système ${this.sites[c.q.i].name} – ${this.sites[c.q.j].name}` : 'Système fluvial';
  },
  /** Ce que le projet rapporterait par mois : péages des étrangers qui passeraient chez vous, et vos ventes plus rapides. Chaque marchand refait son choix. */
  gainMarchand(L, pid = this.player) {
    const S = this.sites, n = S.length, V = MARCHAND.allure, o = { arme: 'mar', eau: true, mer: true }, chez = (P) => P.some((u) => u < n && S[u].owner === pid), X = [], lieux = [...new Set(L.flatMap((w) => (w.mere != null ? [w.mere] : w.vue)))].slice(0, 12), rn = this._rn; this._rn = new Map();
    try {
      for (const p of Object.values(this.polities)) if (p.alive && this.canTrade(p.id, pid)) for (const r of p.routes || []) if (!r.stop) X.push({ r, p: p.id, tm: this.tempsMarchand(r.path) / V, w: (r.g || 0) / (r.jam?.k || 1), deja: this.surPath(r.path), but: r.path[r.path.length - 1], taux: p.id === pid ? 0 : this.tollRate(pid, p.id), court: Infinity });
      this.avecOuvrages(L, o, (plus) => { for (const i of lieux) { const T = this.logiDe([i], o, plus, pid).T; for (const x of X) x.court = Math.min(x.court, T[x.r.a] + T[x.r.b]); } }, pid);
      const Y = X.filter((x) => x.court < x.tm * 0.98).sort((a, b) => (b.r.g || 0) - (a.r.g || 0)).slice(0, 45), voir = (x, arcs) => { const Z = this.vautMieux(x.p, x.r, this.tradeMap(x.r.a, x.p, x.w, x.deja, arcs, x.but), x.deja); const la = this.valeurTrajet(x.p, x.r, x.r.path, this.tempsMarchand(x.r.path), 0, x.deja); x.la ??= la; return Z.x > 1.03 ? { x: Z.x * la / x.la, chez: chez(Z.path) } : { x: la / x.la, chez: chez(x.r.path) }; };   // même sans changer de chemin, on y va plus vite
      for (const x of Y) x.sans = voir(x, null); let or = 0;
      this.avecOuvrages(L, o, (plus) => { const arcs = plus.arcs.map(([u, v, t]) => [u, v, t * V]); for (const x of Y) { const Z = voir(x, arcs); or += x.p === pid ? (x.r.v || 0) * Math.max(0, Z.x - x.sans.x) : (x.r.g || 0) * x.taux * ((Z.chez ? Z.x : 0) - (x.sans.chez ? x.sans.x : 0)); } }, pid);
      return Math.max(0, or);
    } finally { this._rn = rn; }
  },

  // ---------- le projet adopté ----------
  /** Où en est un ouvrage : 'fait', 'cours', 'pret' ou 'attend' (il lui manque quelque chose), avec la raison, ce qui s'ouvrirait (cost) et ce qu'il reste à payer (tot). */
  etatOuvrage(w, pid = this.player) {
    const S = this.sites, q = w.q, X = this.canaux_ || [], de = (c) => (c ? { e: c.reste > 0 ? 'cours' : 'fait', reste: c.reste, tot: 0 } : null), meme = (c) => (c.a === q.i && c.b === q.j) || (c.a === q.j && c.b === q.i); let r = null;
    if (w.k === 'voie') { const P = this.sansCompter(() => this.voiePlan(q, pid), pid)[0]; return P.cours && !P.ok ? { e: 'cours', reste: P.cours, tot: P.total } : P.ok ? { e: 'pret', cost: P.cost, months: P.months, tot: P.total, vague: P.cours > 0 } : P.total > 0 ? { e: 'attend', why: P.reason, cost: P.total, tot: P.total } : { e: 'fait', tot: 0 }; }
    if (w.k === 'canal' || w.k === 'lit') r = de(X.find(meme)); else if (w.k === 'fleuve') r = de(X.find((c) => c.brins && c.lit === q.nom && (c.vers == null || c.vers === (q.vers ?? null)))); else if (w.k === 'isthme') r = de(X.find((c) => c.grand === q.k));
    else if (w.k === 'lot') { const s = S[q.L[0][0]], t = s.queue.find((x) => x.cat === 'quai'); r = s.quai || this.hasQuai(s.index) ? { e: 'fait', tot: 0 } : t ? { e: 'cours', reste: t.left, tot: 0 } : null; }
    else if (w.k === 'cite') { const f = (this.fondations || []).find((x) => kmL(x, q) < CITE.pres); r = f ? { e: 'cours', reste: f.reste, tot: 0 } : S.some((s) => s.kind === 'ville' && kmL(s, q) < CITE.pres) ? { e: 'fait', tot: 0 } : null; }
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
    const x = { id: this.newId('g'), nom: p.nom, owner: pid, garde: F.garde ?? 5000, budget: F.budget ?? null, pause: false, tr: p.tr.map((t, k) => ({ ...t, on: F.tr ? F.tr.includes(k) : true })), L: p.L.map(({ k, q, sorte, nom, cost, vue, tr, fleuve, pt, mere }) => ({ k, q, sorte, nom, cost, vue, tr, ...(fleuve ? { fleuve } : {}), ...(pt ? { pt, mere } : {}) })), avant: p.avant, apres: p.apres, or: p.or, ...(p.vers != null ? { vers: p.vers } : {}) };
    (this.projets_ ||= []).push(x); const L = this.avancerProjet(x); this.recompute(); this.emit(false); return { ok: true, p: x, ouverts: L };
  },
  /** Ce que le projet peut encore dépenser ce mois-ci. */
  bourseProjet(p) { return p.pause ? 0 : Math.max(0, Math.min((p.budget ?? Infinity) - (p.paye?.t === this.t ? p.paye.n : 0), this.polities[p.owner].gold - p.garde)); },
  /** Paie le mois : d'abord les chantiers entamés, puis, avec ce qui reste, le suivant dans l'ordre. Un chantier avance à la mesure de ce qui est payé. Renvoie les noms de ceux qui s'ouvrent. */
  avancerProjet(p) {
    const T = this.polities[p.owner], L = [], payer = (v) => { T.gold -= v; p.paye = { t: this.t, n: (p.paye?.t === this.t ? p.paye.n : 0) + v }; }; if (p.pause) return L;
    for (const c of this.gcsProjet(p)) { if (!p.tr[c.tr]?.on || c.fait >= c.cost) continue; const v = Math.min(this.bourseProjet(p), c.cost - c.fait); if (v <= 0) break; payer(v); c.fait += v; if (c.fait >= c.cost - 0.5) c.fait = c.cost; }
    for (const w of p.L) {
      if (!p.tr[w.tr].on) continue; const b = this.bourseProjet(p); if (b < 1) break; const E = this.etatOuvrage(w, p.owner); if (E.e !== 'pret') continue;
      const or = T.gold, P = this.ouvragePlan(w.k, w.q, p.owner), [r] = this.sansCompter(() => this.lancerOuvrage(w.k, w.q, p.owner), p.owner); T.gold = or; if (!r?.length) continue; const v = Math.min(b, P.cost); payer(v); L.push(w.nom);
      if (v < P.cost) { const c = { id: this.newId('c'), k: w.k, nom: w.nom, site: P.site ?? w.vue[0], owner: p.owner, cost: P.cost, mois: P.months, fait: v, men: [], viv: 0, corvee: false, t: this.t, pj: p.id, tr: w.tr }; (this.gcs ||= []).push(c); for (const o of r) { o.gc = c.id; o.m0 = o.reste ?? o.left; if (o.cost != null) o.cost = 0; } }
    } return L;
  },
  projetsMois(notes) {
    for (const p of [...(this.projets_ || [])]) {
      const L = this.avancerProjet(p), moi = p.owner === this.player; if (L.length && moi) notes.push({ type: 'build', site: p.L[0].vue[0], text: `${p.nom} : ${L.length > 1 ? `${L.length} chantiers s’ouvrent (${L.slice(0, 3).join(', ')}${L.length > 3 ? '…' : ''})` : `un chantier s’ouvre, ${L[0]}`}` });
      if (L.length || this.gcsProjet(p).length) continue; const X = this.etatProjet(p); if (X.faits === p.L.length) { this.projets_.splice(this.projets_.indexOf(p), 1); if (moi) notes.push({ type: 'build', site: p.L[0].vue[0], text: `${p.nom} est achevé : ${p.L.length} ouvrages` }); }
    }
  },
  /** F : { garde, budget, pause, tr: [numéro, lancé ?], stop }. À l'arrêt définitif, ce qui est entamé devient un grand chantier ordinaire. */
  projetRegler(id, F) {
    const p = (this.projets_ || []).find((x) => x.id === id); if (!p) return []; for (const k of ['garde', 'budget', 'pause']) if (F[k] !== undefined) p[k] = F[k]; if (F.tr) p.tr[F.tr[0]].on = F.tr[1]; let L = [];
    if (F.stop) { for (const c of this.gcsProjet(p)) { delete c.pj; delete c.tr; } this.projets_.splice(this.projets_.indexOf(p), 1); } else L = this.avancerProjet(p); this.recompute(); this.emit(false); return L;
  },
};
