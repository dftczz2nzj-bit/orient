// Factions et peuple : chaque quartier penche pour une faction de sa culture ; la rue appuie ses chefs à la cour, se révolte avec eux, et sert de relais aux ambassadeurs.
import { FACT, BY, facCult, facNom } from '../data/factions.js';
import { clamp } from './util.js';
const hsh = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h ^ (h >>> 13); };
/** Attrait d'un genre de faction selon la ville. */
const PULL = { marchand: (s) => 0.5 + 0.5 * s.lv.port + 0.35 * s.lv.urb, marin: (s) => 0.9 * s.lv.port, bourgeois: (s) => 0.6 * s.lv.urb, religieux: (s) => 0.5 + 0.9 * s.lv.rel, militaire: (s) => 0.4 + 0.5 * s.lv.def + 0.3 * s.wall, noblesse: (s) => (s.tier <= 2 ? 1.6 : 0.7), lettres: (s) => 0.5 + 0.35 * s.lv.urb, royale: (s) => (s.tier <= 1 ? 1.4 : 0.2), courtisane: () => 0.15, eunuque: () => 0.1, aventurier: () => 0.5 };
export const TIE_REL = 0.35, FURY = 30, FURY_WAIT = 30;

export const sympathies = {
  /** Faction vers laquelle penche un quartier : elle dépend de la ville, et change peu. */
  leanOf(s, c) {
    const L = BY[facCult(c)] || [], k = `${s.lv.port}${s.lv.urb}${s.lv.rel}${s.lv.def}${s.wall}`, C = ((this._ln ||= {})[s.index] ||= {}); if (C[c]?.k === k) return C[c].f; let b = null, v = -1;
    for (const f of L) { const x = (PULL[FACT[f].a]?.(s) ?? 0.4) * (0.45 + (hsh(`${s.id}|${c}|${f}`) % 1000) / 1000); if (x > v) { v = x; b = f; } } C[c] = { k, f: b }; return b;
  },
  /** Part des habitants des villes qui penche pour chaque faction : { faction : 0 à 1 }. */
  streetOf(pid) {
    if (this._strT !== this.t || this._strO !== this._ov || !Object.keys(this._str).length) { this._str = {}; this._strT = this.t; this._strO = this._ov; for (const s of this.sites) if (s.owner && s.qs) { const o = (this._str[s.owner] ||= { t: 0, n: {} }); for (const q of s.qs) { const f = this.leanOf(s, q.c), k = q.n * s.pop; o.t += k; if (f) o.n[f] = (o.n[f] || 0) + k; } } for (const o of Object.values(this._str)) for (const f in o.n) o.n[f] /= o.t || 1; }
    return this._str[pid]?.n || {};
  },
  /** Humeur des gens d'une faction à la cour, de 0 à 100 ; null si elle n'y siège pas. */
  facMood(pid, f) { if (this._fmT !== this.t) { this._fm = {}; this._fmT = this.t; } const M = (this._fm[pid] ||= (() => { const n = {}; for (const x of this.courtOf(pid)) (n[x.fam] ||= []).push(x.loy); for (const k in n) n[k] = n[k].reduce((a, v) => a + v, 0) / n[k].length; return n; })()); return M[f] ?? null; },
  /** Ce qu'un quartier doit à sa faction : bien traitée à la cour, elle apaise la rue ; maltraitée ou absente, elle la monte contre vous. */
  streetMood(s, q) { const m = this.facMood(s.owner, this.leanOf(s, q.c)); return m == null ? (facCult(this.cultOf(s.owner)) === facCult(q.c) ? -1.5 : 0) : clamp((m - 58) * 0.14, -5, 4); },

  // ---------- ambassadeurs ----------
  /** Faction qui domine une cour, et celles qui comptent dans le peuple sans compter à la cour. */
  courtFace(q) {
    if (this._cfT !== this.t) { this._cf = {}; this._cfT = this.t; } if (this._cf[q]) return this._cf[q]; const n = {}; let t = 0; for (const x of this.courtOf(q)) { const v = this.influence(x); n[x.fam] = (n[x.fam] || 0) + v; t += v; }
    const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || null, W = this.streetOf(q), out = Object.keys(W).filter((f) => f !== top && W[f] >= 0.12 && ((n[f] || 0) / (t || 1) < 0.1 || this.budgetOf(q, f) === 0 || (this.facMood(q, f) ?? 0) < 45)).sort((a, b) => W[b] - W[a]).slice(0, 3); return (this._cf[q] = { top, out });
  },
  /** Lien d'un envoyé avec le pays où il est : 'dom' s'il ressemble à la faction qui gouverne, 'relais' s'il parle aux mécontents ; d'une culture à l'autre, c'est le genre de faction qui rapproche. */
  envTie(x, q = x.at) { if (!q) return null; const C = this.courtFace(q), a = FACT[x.fam].a; if (C.top && FACT[C.top].a === a) return { k: 'dom', f: C.top }; const f = C.out.find((y) => FACT[y].a === a); return f ? { k: 'relais', f } : null; },

  // ---------- colère ----------
  /** Une faction puissante, mal payée et à bout prend la rue avec elle. Un avertissement d'abord. */
  furyMonth(notes) {
    for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.alive || this.courtAppetite(pid) < 40) continue; const W = this.streetOf(pid), me = pid === this.player; for (const f in W) {
        const m = this.facMood(pid, f); if (m == null || W[f] < 0.05) continue; const o = (p.fury ||= {}); if (m >= 42 || this.budgetOf(pid, f) > 1) { if (o[f]?.w) o[f].w = 0; continue; } const e = (o[f] ||= {});
        if (!e.w) { e.w = this.t; if (me) notes.push({ type: 'unrest', text: `${facNom(f, pid)} : la faction gronde et la rue l’écoute. Relevez son budget ou calmez ses gens avant qu’elle ne se soulève` }); continue; }
        if (m >= FURY || this.t - e.w < 6 || this.t - (e.t ?? -99) < FURY_WAIT || this.rand() > 0.06) continue; e.t = this.t; e.w = 0; this.furyN = (this.furyN || 0) + 1; const L = this.sites.filter((s) => s.owner === pid && s.qs?.some((q) => q.n > 0.3 && this.leanOf(s, q.c) === f)).sort((a, b) => a.content - b.content); let n = 0;
        for (const s of L) { s.content = Math.max(0, s.content - 15); if (n < 3 && s.index !== p.capital && s.content < 35 && (p.nsites || 0) > 5 && this.garrisonUnits(s).length <= 1 && !s.siege && this.rand() < 0.5) { this.revolt(s, notes); n++; } } if (me) notes.push({ type: 'unrest', site: L[0]?.index, p: [pid], text: `${facNom(f, pid)} appelle à la révolte : ${L.length} villes s’agitent${n ? `, ${n} vous échappe${n > 1 ? 'nt' : ''}` : ''}` });
      }
    }
  },
};
