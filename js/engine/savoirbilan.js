// Le compte de la technologie : d'où viennent les points, ce qui les augmente, où l'on en est face aux voisins, ce que rapporterait chaque accord. Rien ne change ici : on explique.
import { RESOURCES, NAT_CAP } from '../data/resources.js';
import { TECH_REQ, RELAY_TECH } from '../data/slots.js';
import { TECH_ART_MIN } from '../data/troops.js';
import { WALL_TECH, TETE } from './economy.js';
import { QUAI } from './fleuves.js';
import { ISTHMES } from './canaux.js';
import { CHARGES } from './charges.js';
import { PALACE } from './palace.js';
import { NETS } from '../data/reseaux.js';
import { RECH } from './recherche.js';

/** Ce que chaque niveau de technologie ouvre. */
export const PALIERS = (() => {
  const L = [], add = (n, t) => { if (n > 0) L.push([n, t]); }, nv = (T, f) => T.forEach((n, l) => { if (l) add(n, f(l)); });
  nv(TECH_REQ, (l) => `bâtiments de niveau ${l}`); nv(WALL_TECH, (l) => `enceintes de niveau ${l}`); nv(RELAY_TECH, (l) => `relais de niveau ${l}`); nv(QUAI.tech, (l) => `embarcadères de niveau ${l}`); add(TECH_ART_MIN, 'artillerie');
  for (const k in ISTHMES) add(ISTHMES[k].tech, ISTHMES[k].nom[0].toLowerCase() + ISTHMES[k].nom.slice(1)); for (const n of [11, 21, 31, 41]) add(n, 'nouvelle génération de troupes et de navires');
  const M = new Map(); for (const [n, t] of L) M.set(n, [...(M.get(n) || []), t]); return [...M].sort((a, b) => a[0] - b[0]);
})();

/** Points de % d'un accord : à niveau égal, au plus, au moins ; ce que garde chaque accord suivant. */
export const COOP = { egal: 4, max: 10, min: 2, suite: 0.7 };

export const savoirBilan = {
  /** Le niveau ordinaire de l'époque : au-delà, chaque niveau coûte plus cher. */
  techEpoque() { return 1 + ((this.year - 1498) * 49) / 409; },
  /** Le meilleur voisin d'un lieu : { q, d } son maître et l'écart utile. avec : un royaume à tenir pour partenaire ; sans : pour étranger. */
  techVoisin(s, avec = null, sans = null) {
    let b = s.tech, q = null; for (const e of this.adj[s.index]) { const n = this.sites[e.to]; if (n.kind === 'pont' || !n.owner || n.tech <= b) continue; if (n.owner !== s.owner && (n.owner === sans || (n.owner !== avec && !this.partner(s.owner, n.owner)))) continue; if (e.kind === 'sea' && !(s.lv.port && n.lv.port)) continue; b = n.tech; q = n.owner; }
    return { q, d: 0.25 * Math.min(6, b - s.tech) };
  },
  /** Points gagnés ce mois-ci, source par source, et le temps qu'il faut pour monter d'un niveau. */
  techBilan(pid = this.player) {
    const cp = this.coopPct(pid), C = this.techEpoque(), m = this.savoirMult(pid), nt = this.natTech(pid), x = this.nv(pid, 'techPts') / 100, ef = this.effortMul(pid), R = { effort: 0, metro: 0, culte: 0, bonus: 0, villes: 0, etrangers: 0, chezSoi: 0, accords: {}, coop: 0, rattrapage: 0, nRat: 0, allure: 0, contrat: 0, total: 0, n: 0, max: 0, lent: 0, vite: 0, mult: m }, V = [];
    for (const s of this.sites) {
      if (s.owner !== pid || s.kind === 'pont' || s.kind === 'mer') continue; if (s.tech >= 50) { R.max++; V.push([s.tech, 0]); continue; } R.n++; const a = this.techAllure(s, C), e = this.siteEco(s).tech, cu = this.cultePts(s), vi = s.lv.urb > 0 || s.lv.rel > 0 ? 0.1 : 0, et = Math.max(0, e - cu * (1 + x) - vi), D = this.techVoisin(s), M = this.techMetro(s), brut0 = e + D.d + M, brut1 = brut0 * (1 + cp.pct / 100), brut = brut1 * ef;
      R.culte += cu; R.bonus += cu * x; R.villes += vi; R.etrangers += et; R.metro += M; R.effort += brut - brut1; if (D.d) { if (D.q === pid) R.chezSoi += D.d; else R.accords[D.q] = (R.accords[D.q] || 0) + D.d; }
      R.coop += brut1 - brut0; R.allure += brut * (a - 1); R.contrat += brut * a * (m - 1); if (a < 1) R.lent++; const rat = s.tech < nt - 2 ? RECH.conquis : 0; if (rat) { R.rattrapage += rat; R.nRat++; } const net = brut * a * m + rat; R.total += net; V.push([s.tech, net / this.techCout(s.tech), Math.min(1, (s.techPts || 0) / this.techCout(s.tech))]);
    }
    // le niveau du royaume est celui de son cinquième le plus avancé
    const k = Math.max(1, Math.ceil(Math.min(V.length * 0.2, TETE * Math.sqrt(V.length)))), niv = (m) => V.map((v) => Math.min(50, v[0] + Math.floor((v[2] || 0) + v[1] * m))).sort((a, b) => b - a).slice(0, k).reduce((a, x) => a + x, 0) / k; R.tete = k; R.coopPct = cp; for (const x of cp.L) R.accords[x.q] = (R.accords[x.q] || 0) + (cp.pct ? R.coop * x.pct / cp.pct : 0);
    let lo = 0, hi = 600; if (nt >= 50 || !V.length || niv(hi) < nt + 1) R.mois = null; else { while (hi - lo > 1) { const c = (lo + hi) >> 1; if (niv(c) >= nt + 1) hi = c; else lo = c; } R.mois = hi; } return R;
  },
  /** Ce qui augmente la recherche des lieux de culte et d'étude : [nom, %]. */
  techBonus(pid = this.player) {
    const L = [], add = (n, v) => { if (Math.abs(v || 0) >= 0.05) L.push([n, v]); }, have = this.nat[pid]?._have || new Set(); let r = 0; const noms = []; for (const k of have) { const v = RESOURCES[k]?.nat.techPts; if (v) { r += v; noms.push(RESOURCES[k].name.toLowerCase()); } } if (r) add(`Produits : ${noms.join(', ')}`, Math.min(NAT_CAP.techPts, r));
    const p = this.polities[pid]; for (const k in p.ch || {}) if (CHARGES[k]?.nat.techPts) { const h = this.holderOf(pid, k), f = this.chargeForce(pid, h, k); add(`${CHARGES[k].name}${h?.name ? ` : ${h.name}` : ''}`, CHARGES[k].nat.techPts * (f || 0)); }
    if (p.palace && !p.move) for (const k in p.palace) add(PALACE[k]?.name, (PALACE[k]?.nat?.techPts || 0) * p.palace[k]); add('Soutien de la métropole', this.metroNat(pid) || 0); add('Factions de la cour', this.facGifts(pid, have).techPts); add('Héritage de grands personnages', this.legacyBonus(pid).techPts); for (const k in NETS) if (this.confMaison(k)?.by === pid) add(`Maison mère : ${NETS[k].name}`, 4); add('Plantes et découvertes', this.expeNat(pid).techPts); return L;
  },
  // ---------- accords de coopération ----------
  /** Les royaumes qui commercent entre eux, dans un sens ou dans l'autre ; refait chaque mois. */
  commerceEntre(a, b) { if (this._ce?.t !== this.t) { const S = new Set(); for (const p of Object.values(this.polities)) for (const r of p.routes || []) { const o = !r.mk && !r.stop && this.sites[r.b]?.owner; if (o && o !== p.id) { S.add(`${p.id}|${o}`); S.add(`${o}|${p.id}`); } } this._ce = { t: this.t, S }; } return this._ce.S.has(`${a}|${b}`); },
  /** Le savoir ne voyage qu'avec des gens : frontière, port à port, ou commerce. */
  coopLies(a, b) { if (this.borders().get(a)?.has(b) || this.commerceEntre(a, b)) return true; if (this._cm2?.v !== this._ov || this._cm2.r !== this.roads) { const S = new Set(); for (const r of this.roads) if (r.kind === 'sea') { const x = this.sites[r.a].owner, y = this.sites[r.b].owner; if (x && y && x !== y) { S.add(`${x}|${y}`); S.add(`${y}|${x}`); } } this._cm2 = { v: this._ov, r: this.roads, S }; } return this._cm2.S.has(`${a}|${b}`); },
  /**
   * Ce que les accords ajoutent à toute la recherche d'un royaume, en % : 4 à niveau égal, 1 de plus par niveau d'avance du partenaire (10 au plus), 2 au moins s'il est en retard.
   * Alliance ou protectorat seuls : moitié. Le deuxième compte pour 70 %, le troisième pour 49 %, et ainsi de suite. avec : accord supposé signé ; sans : supposé absent.
   */
  coopPct(pid, avec = null, sans = null) {
    const nt = this.natTech(pid), L = []; for (const q in this.polities) { if (q === pid || q === sans || !this.polities[q].alive) continue; const p = this.pair(pid, q); if (p.war) continue; const f = q === avec || p.coop ? 1 : p.alliance || p.lord ? 0.5 : 0; if (!f || !this.coopLies(pid, q)) continue; const d = this.natTech(q) - nt; L.push({ q, v: f * (d >= 0 ? Math.min(COOP.max, COOP.egal + d) : Math.max(COOP.min, COOP.egal + d)) }); }
    L.sort((a, b) => b.v - a.v); let k = 1, pct = 0; for (const x of L) { x.pct = x.v * k; pct += x.pct; k *= COOP.suite; } return { pct, L };
  },
  coopMois(pid) { if (this._cpm?.t !== this.t) this._cpm = { t: this.t, m: {} }; return (this._cpm.m[pid] ??= this.coopPct(pid).pct); },
  /** La recherche d'un mois, hors rattrapage, si l'accord avec un royaume existait (avec) ou n'existait pas (sans). B : lieux déjà comptés. */
  techBase(pid) { const C = this.techEpoque(), m = this.savoirMult(pid); return this.sites.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer' && s.tech < 50).map((s) => ({ s, e: this.siteEco(s).tech + this.techMetro(s), k: this.techAllure(s, C) * m * this.effortMul(pid) })); },
  techAvec(pid, B, avec = null, sans = null) { let n = 0; for (const x of B) n += (x.e + this.techVoisin(x.s, avec, sans).d) * x.k; return n * (1 + this.coopPct(pid, avec, sans).pct / 100); },
  /** Ce qu'un accord apporte (déjà signé) ou apporterait par mois à chacun des deux. */
  coopGain(q, pid = this.player, B = this.techBase(pid), N = null) {
    const signe = this.pair(pid, q).coop, f = (a, b, X, now) => (signe ? now - this.techAvec(a, X, null, b) : this.techAvec(a, X, b) - now), Y = this.techBase(q); return { moi: f(pid, q, B, N ?? this.techAvec(pid, B)), lui: f(q, pid, Y, this.techAvec(q, Y)) };
  },
  /** Les voisins et les partenaires, du plus avancé au moins avancé. */
  techVoisins(pid = this.player) {
    const S = new Set(this.borders().get(pid) || []); for (const pr of this.pairs.values()) if ((pr.a === pid || pr.b === pid) && (pr.coop || pr.alliance || pr.lord)) S.add(pr.a === pid ? pr.b : pr.a);
    for (const s of this.sites) if (s.owner === pid) for (const e of this.adj[s.index]) { const o = this.sites[e.to].owner; if (o && o !== pid && e.kind === 'sea') S.add(o); }
    for (const q in this.polities) if (q !== pid && this.commerceEntre(pid, q)) S.add(q);
    const B = this.techBase(pid), N = this.techAvec(pid, B); return [...S].filter((q) => this.polities[q]?.alive).map((q) => { const p = this.pair(pid, q), lien = p.war ? null : p.coop ? 'coop' : p.alliance ? 'alliance' : p.lord ? 'protectorat' : null, ev = p.coop || p.war ? null : this.evaluate('coop', pid, q); return { q, tech: this.natTech(q), rel: Math.round(p.rel), lien, guerre: !!p.war, emb: this.hasEmb(pid, q), voisin: !!this.borders().get(pid)?.has(q), ...(p.war ? { moi: 0, lui: 0 } : this.coopGain(q, pid, B, N)), ok: !!ev?.ok, why: ev && !ev.ok ? ev.reason : '' }; }).sort((a, b) => b.tech - a.tech || b.moi - a.moi);
  },
  techRang(pid = this.player) { const L = Object.values(this.polities).filter((p) => p.alive && this.sites.some((s) => s.owner === p.id)).map((p) => this.natTech(p.id)), t = this.natTech(pid), S = [...L].sort((a, b) => b - a); return { rang: 1 + L.filter((x) => x > t).length, sur: L.length, moy: L.reduce((a, x) => a + x, 0) / Math.max(1, L.length), max: S[0] || t }; },
  /** Où bâtir pour apprendre plus vite : les villes où un lieu de culte ou d'étude rapporterait le plus pour son prix. */
  techConseils(pid = this.player, n = 4) {
    const x = 1 + this.nv(pid, 'techPts') / 100, C = this.techEpoque(), L = []; for (const s of this.sites) { if (s.owner !== pid || s.kind === 'pont' || s.tech >= 50 || s.lv.rel >= 5) continue; const P = this.canBuild(s.index, 'rel', s.lv.rel + 1, pid); if (!P.ok && !/Or insuffisant/.test(P.reason || '')) continue; const g = ((this.cultePts(s, s.lv.rel + 1) - this.cultePts(s)) * x + (s.lv.rel || s.lv.urb ? 0 : 0.1)) * this.techAllure(s, C) * this.effortMul(pid); L.push({ i: s.index, lv: s.lv.rel + 1, cost: P.cost, g, ok: P.ok, why: P.reason }); }
    return L.sort((a, b) => b.g / b.cost - a.g / a.cost).slice(0, n);
  },
};
