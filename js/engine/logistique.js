// Logistique : combien de temps il faut pour aller d'un point à tous les autres, par les routes, les fleuves et la mer, et ce qui raccourcirait le plus ces trajets.
// Mêmes vitesses que les armées du jeu (relief, état des routes, relais, météo) ; les pertes et l'encombrement n'y entrent pas.
import { CLASSES } from '../data/troops.js';
import { RELAY_MUL } from '../data/slots.js';
import { weatherOfSite, edgeClosed } from '../climat.js';
import { ROAD } from './routes.js';
import { Heap } from './campaign.js';
import { KM } from './util.js';
import { LIEN } from './implantations.js';

const cle = (a, b) => Math.min(a, b) * 4096 + Math.max(a, b);
export const ARMES = { inf: 'À pied', cav: 'À cheval', art: 'Canons' };

export const logistique = {
  /** Météo d'un lieu : lenteur du mois m, ou de l'année moyenne si m est null. */
  logiMeteo(m) {
    const C = (this._lm ||= new Map()), k = `${m}|${this.sites.length}`; let v = C.get(k); if (v) return v;
    const L = m == null ? [...Array(12).keys()] : [m]; v = this.sites.map((s) => { let t = 0, e = 0; for (const x of L) { const w = weatherOfSite(s, x); t += 1 / w.speed; e += 1 / w.sea; } return [t / L.length, e / L.length]; });
    if (C.size > 20) C.clear(); C.set(k, v); return v;
  },
  /**
   * Mois de voyage de `de` (un ou plusieurs lieux) vers tous les autres.
   * o : { arme: inf|cav|art, eau: fleuves, mer: traversées, mois: null = année moyenne }.
   * plus : { route: Map(clé → niveau), relais: Map(lieu → niveau), quai: lieu, lien: [a, b, niveau] } pour essayer un ouvrage.
   * Renvoie { T, prev, via } ; les lieux + n sont « en mer devant ce port ».
   */
  logiDe(de, o = {}, plus = {}, pid = this.player) {
    const S = this.sites, n = S.length, arme = o.arme || 'inf', V = CLASSES[arme].speed, mois = o.mois ?? null, W = this.logiMeteo(mois), T = new Float64Array(2 * n).fill(Infinity), prev = new Int32Array(2 * n).fill(-1), via = new Uint8Array(2 * n), H = new Heap(), entre = new Map();
    const ok = (q) => { let v = entre.get(q); if (v === undefined) entre.set(q, v = !!this.canEnter(pid, q)); return v; }, port = (s) => s.coastal && s.lv.port > 0 && s.owner && (s.owner === pid || this.friendly(pid, s.owner)), sea = o.mer ? this.seaNet() : null, loin = o.mer && this.oceanCapable(pid);
    const terre = (u, v, km, l) => { const a = S[u], b = S[v], r = plus.relais?.get(u) ?? (a.relais && a.owner && (a.owner === pid || this.friendly(pid, a.owner)) ? a.relais : 0); return km * (this.isRough(a) || this.isRough(b) ? 1.5 : 1) * ROAD[l].k * (arme === 'art' ? ROAD[l].gun : 1) / RELAY_MUL[r] / V * (W[u][0] + W[v][0]) / 2; };
    const go = (u, v, t, w) => { if (t < T[v]) { T[v] = t; prev[v] = u; via[v] = w; H.push(t, v); } };
    const q0 = plus.quai != null ? S[plus.quai].quai : 0; if (plus.quai != null) S[plus.quai].quai = 1;
    try {
      for (const i of de) { T[i] = 0; H.push(0, i); }
      while (H.size) {
        const [t, u] = H.pop(); if (t > T[u]) continue; const at = u % n;
        if (u < n) {
          for (const e of this.adj[at]) { if (e.kind !== 'land' || !ok(S[e.to].owner) || (mois != null && edgeClosed(S[at], S[e.to], mois))) continue; go(u, e.to, t + terre(at, e.to, e.km, plus.route?.get(cle(at, e.to)) ?? e.rl ?? 1), 1); }
          if (plus.lien && (at === plus.lien[0] || at === plus.lien[1])) { const v = at === plus.lien[0] ? plus.lien[1] : plus.lien[0], a = S[at], b = S[v]; go(u, v, t + terre(at, v, Math.hypot(a.x - b.x, a.y - b.y) * KM, plus.lien[2]), 1); }
          if (o.eau) for (const e of this.riverNbrs(pid, at)) go(u, e.to, t + e.len / V * (W[at][0] + W[e.to][0]) / 2, 2);
          if (sea && port(S[at])) go(u, u + n, t, 3);
        } else {
          for (const e of sea[at]) if (!e.ocean || loin) go(u, e.to + n, t + e.km / CLASSES.ship.speed * (W[at][1] + W[e.to][1]) / 2, 3);
          if (port(S[at])) go(u, at, t, 3);
        }
      }
    } finally { if (plus.quai != null) S[plus.quai].quai = q0; }
    return { T, prev, via, n };
  },
  /** Les étapes jusqu'à un lieu : [{ u, v, t, via }] ; via : 1 route, 2 fleuve, 3 mer (une traversée = une étape). */
  logiPas(L, i) {
    const P = []; if (!(L.T[i] < Infinity)) return P; for (let v = i; L.prev[v] >= 0; v = L.prev[v]) P.unshift({ u: L.prev[v], v, t: L.T[v] - L.T[L.prev[v]], via: L.via[v] }); return P;
  },
  logiEtapes(L, i) {
    const n = L.n, E = []; for (const p of this.logiPas(L, i)) { const u = p.u % n, v = p.v % n, d = E[E.length - 1]; if (p.via === 3 && d?.via === 3) { d.v = v; d.t += p.t; } else E.push({ u, v, t: p.t, via: p.via }); } return E.filter((e) => e.u !== e.v);
  },
  /** Vos lieux, et le bilan des trajets : moyenne, le plus loin, ceux hors d'atteinte. */
  logiBilan(L, pid = this.player) {
    const M = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer'), A = M.filter((s) => L.T[s.index] < Infinity), loin = [...A].sort((a, b) => L.T[b.index] - L.T[a.index]);
    return { n: M.length, moy: A.length ? A.reduce((a, s) => a + L.T[s.index], 0) / A.length : 0, loin, hors: M.filter((s) => !(L.T[s.index] < Infinity)) };
  },
  /** Le niveau d'une route neuve entre deux lieux (même règle que `initRoads`). */
  logiNeuve(a, b) { const t = Math.min(a.tier || 3, b.tier || 3); return Math.max(0, (t <= 2 ? 2 : 1) - (this.isRough(a) || this.isRough(b) ? 1 : 0)); },
  /**
   * Les ouvrages qui raccourcissent le plus ces trajets. On estime d'abord chacun, puis on refait vraiment le calcul pour les meilleurs.
   * Renvoie [{ k, q, nom, gain (mois gagnés en moyenne), n (lieux rapprochés), max, cost, months, plus }], les plus utiles d'abord.
   */
  logiIdees(de, o = {}, combien = 8, pid = this.player) {
    const S = this.sites, L = this.logiDe(de, o, {}, pid), n = L.n, B = this.logiBilan(L, pid), mien = new Set([...B.loin, ...B.hors].map((s) => s.index)), sert = new Float64Array(2 * n), total = Math.max(1, B.loin.length);
    for (const s of B.loin) for (let v = s.index; v >= 0; v = L.prev[v]) sert[v]++;
    const C = [], V = CLASSES[o.arme || 'inf'].speed, W = this.logiMeteo(o.mois ?? null);
    for (let v = 0; v < n; v++) {
      const u = L.prev[v]; if (u < 0 || L.via[v] !== 1 || !sert[v]) continue; const r = this.roadAt(u, v), t = L.T[v] - L.T[u];
      if (r && r.l < this.roadMax(r) && (S[u].owner === pid || S[v].owner === pid) && !this.roadWhy(r, pid)) C.push({ k: 'route', q: { L: [[r.a, r.b]] }, est: sert[v] * t * (1 - ROAD[r.l + 1].k / ROAD[r.l].k), plus: { route: new Map([[cle(u, v), r.l + 1]]) }, nom: `${S[r.a].name} – ${S[r.b].name} : ${ROAD[r.l + 1].name.toLowerCase()}`, vue: [r.a, r.b] });
    }
    const part = new Map(); for (let v = 0; v < n; v++) { const u = L.prev[v]; if (u >= 0 && u < n && L.via[v] === 1) part.set(u, (part.get(u) || 0) + sert[v] * (L.T[v] - L.T[u])); }
    for (const [u, t] of part) { const s = S[u], l = s.relais || 0; if (s.owner !== pid || l >= 3 || t <= 0) continue; C.push({ k: 'lot', q: { L: [[u, 'relais']] }, est: t * (1 - RELAY_MUL[l] / RELAY_MUL[l + 1]), plus: { relais: new Map([[u, l + 1]]) }, nom: `Relais d’étape ${['', 'I', 'II', 'III'][l + 1]} à ${s.name}`, vue: [u] }); }
    // embarcadères : seulement là où un fleuve passe
    if (o.eau) for (const s of S) if (s.owner === pid && s.kind !== 'pont' && !this.hasQuai(s.index) && this.riverOf(s.index)) C.push({ k: 'lot', q: { L: [[s.index, 'quai']] }, est: 0.25 * (L.T[s.index] < 1e9 ? L.T[s.index] : 5) * (1 + (sert[s.index] || 0)), plus: { quai: s.index }, nom: `Embarcadère à ${s.name}`, vue: [s.index] });
    // routes neuves : deux de vos lieux proches, mais mal reliés
    const M = S.filter((s) => mien.has(s.index)), rel = M.map((s) => s.index); 
    for (const i of rel) for (const j of rel) {
      if (i === j || !(L.T[i] < Infinity)) continue; const a = S[i], b = S[j], d = Math.hypot(a.x - b.x, a.y - b.y) * KM; if (d > LIEN.max || d < 1) continue; const l = this.logiNeuve(a, b), r = a.relais || 0;
      const t = d * (this.isRough(a) || this.isRough(b) ? 1.5 : 1) * ROAD[l].k * (o.arme === 'art' ? ROAD[l].gun : 1) / RELAY_MUL[r] / V * (W[i][0] + W[j][0]) / 2, g = (L.T[j] < Infinity ? L.T[j] : L.T[i] + t + 6) - L.T[i] - t; if (g < 0.05) continue;
      C.push({ k: 'lien', q: { i, j }, est: g * Math.max(1, sert[j]), plus: { lien: [i, j, l] }, nom: `Route neuve ${a.name} – ${b.name}`, vue: [i, j] });
    }
    C.sort((a, b) => b.est - a.est); const N = { route: 0, relais: 0, quai: 0, lien: 0 }, sorte = (c) => (c.k === 'lot' ? c.q.L[0][1] : c.k), R = [], pris = [], pres = (a, b) => Math.hypot(S[a].x - S[b].x, S[a].y - S[b].y) * KM < 160;
    for (const c of C) {
      const k = sorte(c); if (N[k] >= (k === 'quai' ? 8 : 10)) continue; if (k === 'lien' && pris.some(([a, b]) => (pres(a, c.q.i) && pres(b, c.q.j)) || (pres(a, c.q.j) && pres(b, c.q.i)))) continue;   // une seule route neuve par trouée
      const P = this.ouvragePlan(c.k, c.q, pid); if (!P.ok && !/or insuffisant/i.test(P.reason || '')) continue; N[k]++; if (k === 'lien') pris.push([c.q.i, c.q.j]);
      const L2 = this.logiDe(de, o, c.plus, pid); let gain = 0, m = 0, max = 0; for (const s of M) { const a = L.T[s.index], b = L2.T[s.index]; if (!(b < Infinity)) continue; const g = a < Infinity ? a - b : 6; if (g > 1e-6) { gain += g; if (g > 0.03) m++; if (g > max) max = g; } }
      if (gain / total > 0.002) R.push({ ...c, sorte: k, cost: P.cost, months: P.months, ok: P.ok, gain: gain / total, n: m, max });
    }
    return R.sort((a, b) => b.gain - a.gain).slice(0, combien);
  },
};
