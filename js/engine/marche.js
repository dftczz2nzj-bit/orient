// L'offre et la demande : un marché par province, un prix par famille de produits. Les quartiers achètent selon leur prospérité, les confréries transportent là où le prix est meilleur.
import { BESOINS, FAMILLE } from '../data/sols.js';
import { RESOURCES } from '../data/resources.js';
import { NETS } from '../data/reseaux.js';
import { prosLv } from './peuples.js';
import { ATEL } from './ateliers.js';
import { clamp } from './util.js';

const F = Object.keys(BESOINS), ECH = 0.12, EXPORT = 0.7, PLUS = 0.8;   // échelle de la demande ; part d'une récolte qui part quand une confrérie la transporte
/** Rayon d'action d'une confrérie autour de ses comptoirs, en degrés : caravaniers, marins. Courants qu'elle peut mener par point d'implantation. */
const RAYON = { land: 11, mer: 14 }, FLOTTE = 1.6;
export const COLPORTEURS = { part: 0.55, km: 1300 };

export const marche = {
  /** Offre et demande de chaque province, et prix qui s'en approche peu à peu. */
  marcheMois(net = false) {
    if (this.regle < 2) return; const S = this.sites, R = (this.mar ||= {}), N = {}, at = (r) => (N[r] ||= Object.fromEntries(F.map((f) => [f, { s: 0, d: 0, a: 0, m: 0 }])));
    for (const s of S) {
      if (s.kind === 'pont' || s.kind === 'mer') continue; const m = at(s.region);
      if (s.qs) for (const q of s.qs) { const c = prosLv(q.p) - 1, k = q.n * s.pop / 1000 * ECH; for (const f of F) m[f].d += BESOINS[f].d[c] * k; } else { const k = s.pop / 1000 * ECH; for (const f of F) m[f].d += BESOINS[f].d[0] * k; }
      if (s.atel) m[s.atel].a++;
      const f = FAMILLE[s.res]; if (f && s.lv.res > 0) { const q = s.lv.res * this.rendement(s); m[f].s += q; m[f].m += q; }
    }
    const finis = []; for (const p of Object.values(this.polities)) for (const r of p.routes || []) { const f = FAMILLE[r.res], A = S[r.a]; if (r.fini) { if (!r.stop) finis.push(r); continue; } if (!f || r.stop || !(A.lv.res > 0)) continue; const q = A.lv.res * this.rendement(A) * EXPORT, z = at(A.region)[f]; z.s -= q; z.m -= q; if (!r.mk) { const y = at(S[r.b].region)[f]; y.s += q * (r.jam?.k ?? 1); y.m += q * (r.jam?.k ?? 1); } }
    // les ateliers : la matière travaillée sert davantage, et une part des produits finis s'en va
    for (const r in N) for (const f of F) { const x = N[r][f]; x.m = Math.round(Math.max(0, x.m) * 100) / 100; if (x.a) x.s += PLUS * Math.min(x.m, ATEL.besoin * x.a); }
    for (const r of finis) { const A = S[r.a]; if (!A.atel) continue; const z = at(A.region)[A.atel], q = PLUS * EXPORT * Math.min(z.m / Math.max(1, z.a), ATEL.besoin); z.s -= q; at(S[r.b].region)[A.atel].s += q * (r.jam?.k ?? 1); }
    // les armées veulent de la poudre et des chevaux
    for (const [pid, p] of Object.entries(this.polities)) if (p.alive && p.capital != null) at(S[p.capital].region).guerre.d += Math.min(12, (p.upkeep || 0) / 160);
    for (const r in N) for (const f of F) { const m = N[r][f], vise = clamp(((m.d + 0.3) / (Math.max(0, m.s) + 0.3)) ** 0.5, 0.4, 2.4), o = R[r]?.[f]; m.p = o && !net ? Math.round((o.p + (vise - o.p) * 0.15) * 1e3) / 1e3 : Math.round(vise * 1e3) / 1e3; m.s = Math.round(m.s * 100) / 100; m.d = Math.round(m.d * 100) / 100; }
    this.mar = N;
  },
  /** Le prix d'un produit dans une province : 1 est ordinaire, 0,4 bradé, 2,4 introuvable. */
  prixDe(region, res) { return this.mar?.[region]?.[FAMILLE[res]]?.p ?? 1; },
  /** Besoins couverts d'un milieu dans une province, de 0 à 1. Le petit artisanat local en couvre toujours une part. */
  servi(region, c) { const m = this.mar?.[region]; if (!m) return 0.5; let a = 0, b = 0; for (const f of F) { const w = BESOINS[f].d[c]; if (!w) continue; const x = m[f], q = x.d > 0 ? clamp(x.s / x.d, 0, 1) : 1; a += w * (BESOINS[f].base + (1 - BESOINS[f].base) * q); b += w; } return b ? a / b : 1; },
  /** Trois mots sur une province : ce qui manque, ce qu'elle a en trop. */
  marcheTxt(region) { const m = this.mar?.[region]; if (!m) return { manque: [], trop: [] }; const L = F.filter((f) => f !== 'guerre' && (m[f].d > 0.15 || m[f].s > 0.15)); return { manque: L.filter((f) => m[f].p > 1.25).sort((a, b) => m[b].p * m[b].d - m[a].p * m[a].d), trop: L.filter((f) => m[f].p < 0.8 && m[f].s > m[f].d).sort((a, b) => m[a].p - m[b].p) }; },

  // ---------- transporteurs ----------
  /** Distance de chaque confrérie à chaque lieu, refaite chaque mois. */
  portees() { if (this._pt?.t === this.t && this._pt.n === this.sites.length) return this._pt.m; const m = {}, S = this.sites; for (const k in NETS) { const L = Object.keys(this.nets[k].com).map((i) => S[i]); m[k] = S.map((s) => { let d = 999; for (const x of L) d = Math.min(d, Math.hypot(x.x - s.x, x.y - s.y)); return d; }); } this._pt = { t: this.t, n: S.length, m }; return m; },
  confCourants() { const c = {}; for (const p of Object.values(this.polities)) for (const r of p.routes || []) if (r.net) c[r.net] = (c[r.net] || 0) + 1; return c; },
  confCapacite(k) { let t = 0; for (const z of Object.values(this.nets[k].com)) t += z; return Math.round(FLOTTE * t); },
  /** Qui transporterait de a vers b ? La confrérie présente aux deux bouts qui a encore des bêtes ou des bateaux. */
  porteur(pid, a, b, C = this.confCourants(), res = this.sites[a].res, mk = null) {
    const z = this.reserve(pid, mk ? null : this.sites[b], mk), G = z && this.guides(pid, z);
    const M = this.portees(), mono = this.monopole(FAMILLE[res], pid), A = this.sites[a], B = this.sites[b]; let best = null, v = 0;
    for (const k in NETS) { if (G && !G.includes(k)) continue; const R = NETS[k].sea ? RAYON.mer : RAYON.land; const loin = this.aPriv(k, 'franc', pid) ? 1.35 : 1; if (M[k][a] > R * loin || (M[k][b] > R * loin && !G) || (mono && mono !== k) || this.greve(k, pid) || this.netBanned(k, pid) || (B.owner && this.netBanned(k, B.owner)) || (C[k] || 0) >= this.confCapacite(k)) continue; const x = (60 + this.netOp(k, pid)) * (NETS[k].res.includes(A.res) ? 1.5 : 1) * (this.estAlliee(k, pid) ? 1.5 : 1) / (6 + M[k][a] + M[k][b]); if (x > v) { v = x; best = k; } }
    return best;
  },
  /** Les confréries cherchent des affaires : quelques exploitations sans débouché, les plus précieuses d'abord. Elles paient tout ; la couronne ne touche que ses droits. */
  confAffaires(notes) { if (this.regle >= 2) this.memeEau(() => this.confCherche(notes)); },
  confCherche(notes) {
    const S = this.sites, used = new Set(), C = this.confCourants(), nc = {}; let ouv = null; for (const p of Object.values(this.polities)) for (const r of p.routes || []) { used.add(r.a + (r.fini || '')); if (!r.net) nc[p.id] = (nc[p.id] || 0) + 1; }
    const libre = S.filter((s) => s.owner && s.res && s.lv.res > 0 && !used.has(s.index + '') && !s.siege && !this.cutBy(s)), val = (s) => (RESOURCES[s.res].food ? 0.4 : RESOURCES[s.res].cat) * (0.6 + 0.2 * s.lv.res) * (0.4 + this.rand()), T = libre.map((s) => [val(s) * (s.owner === this.player ? 1.5 : 1), s]).sort((a, b) => b[0] - a[0]).slice(0, 12).map((x) => [x[1], null]); { const V = S.filter((s) => s.atel && s.owner && !s.siege && !used.has(s.index + s.atel) && this.atelierMarche(s) > 0.3 && !this.cutBy(s)); for (let n = 0; n < 4 && V.length; n++) { const s = V.splice(Math.floor(this.rand() * V.length), 1)[0]; T.push([s, s.atel]); } } if (!T.length) return; const K = this.tradeMarket();
    for (const [s, fini] of T) {
      const p = this.polities[s.owner], x = this.tradeFrom(s.owner, s.index, 3, K, fini).map((c) => ({ ...c, net: this.porteur(s.owner, s.index, c.b, C, c.res, c.mk || null) })).filter((c) => c.net || (c.km < COLPORTEURS.km && !c.mk && (nc[s.owner] || 0) < 1 + (p.nsites || 0) / 10)).map((c) => ({ ...c, v: c.v * (c.net ? 1 : COLPORTEURS.part) })).sort((a, b) => b.v - a.v)[0];
      if (!x || x.v < 3) continue; (p.routes ||= []).push({ a: x.a, b: x.b, ...(fini ? { fini } : {}), ...(x.mk ? { mk: x.mk } : {}), res: x.res, path: x.path, km: x.km, sea: x.sea ? 1 : 0, t: this.t, ...(x.net ? { net: x.net } : {}) }); if (x.net) C[x.net] = (C[x.net] || 0) + 1; else nc[s.owner] = (nc[s.owner] || 0) + 1; if (s.owner === this.player) (ouv ||= []).push(x);
    }
    if (ouv) for (const x of ouv) notes.push({ type: 'gold', site: x.a, text: `${x.net ? NETS[x.net].full : 'Des colporteurs'} : ${RESOURCES[x.res].name.toLowerCase()} de ${S[x.a].name} vers ${this.destName(x)}, +${Math.round(x.v)} or de droits par mois` });
  },
  marcheInfo() { let s = 0, d = 0; const P = {}; for (const r in this.mar) for (const f of F) { s += this.mar[r][f].s; d += this.mar[r][f].d; const e = (P[f] ||= [0, 0]); e[0] += this.mar[r][f].s; e[1] += this.mar[r][f].d; } let fi = 0, en = 0, pv = 0, ea = 0; for (const k in NETS) for (const q in this.nets[k].priv || {}) pv += Object.keys(this.nets[k].priv[q]).length; for (const x of this.sites) ea += (x.irr || 0) + (x.eau || 0) + (x.dig || 0) + (x.aqua || 0); let fr = 0, pr = 0, net = 0, nr = 0, tot = 0; const M = {}; for (const x of this.sites) { if (x.owner && this.friche(x)) fr++; if (x.promu) pr++; if (x.reg) M[x.reg.m] = (M[x.reg.m] || 0) + 1; } for (const p of Object.values(this.polities)) for (const r of p.routes || []) { tot++; if (r.fini) fi++; if (r.net) net++; if (r.v > 0) nr++; } return `| offre ${s.toFixed(0)} dem ${d.toFixed(0)} friches ${fr} promus ${pr} ${JSON.stringify(M)} conf ${net}/${tot} actives ${nr} finis ${fi} priv ${pv} eau ${ea} ${F.map((f) => `${f} ${P[f]?.map((z) => z.toFixed(0)).join('/')}`).join(' ')}`; },
};
