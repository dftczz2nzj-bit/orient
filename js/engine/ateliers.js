// Les ateliers : une ville transforme ce que sa province produit ou reçoit. Un produit fini vaut bien plus que la matière brute.
import { clamp } from './util.js';

export const ATELIERS = {
  etoffes: { nom: 'Tissage', de: 'coton, laine, indigo', fait: 'étoffes', or: 3.2 },
  douceurs: { nom: 'Raffinerie', de: 'canne, thé, café, tabac', fait: 'sucre et thé préparés', or: 3.4 },
  outils: { nom: 'Fonderie', de: 'fer, cuivre, étain, zinc', fait: 'outils et canons', or: 3.6 },
  luxe: { nom: 'Atelier d’art', de: 'soie, ivoire, pierres, métaux précieux', fait: 'objets précieux', or: 5 },
  guerre: { nom: 'Poudrerie', de: 'salpêtre, soufre', fait: 'poudre', or: 4 },
};
export const ATEL = { or: 400, mois: 6, besoin: 2.5 };

export const ateliers = {
  atelierPlan(i, k, pid = this.player) {
    const s = this.sites[i], n = this.sites.reduce((a, x) => a + (x.atel && x.owner === pid ? 1 : 0), 0), P = { cost: Math.round(ATEL.or * (1 + 0.08 * n) * (1 - 0.25 * this.confAtelier(pid)) / 10) * 10, mois: ATEL.mois }, no = (reason) => ({ ...P, ok: false, reason });
    if (this.regle < 2 || !s || s.owner !== pid || s.kind !== 'ville') return no('Il faut une ville à vous'); if (s.atel) return no('Cette ville a déjà son atelier'); if (s.lv.urb < 2) return no('Il faut un village de niveau 2'); if (s.queue.some((q) => q.kind === 'atelier')) return no('Atelier en construction'); if (s.siege) return no('Ville assiégée');
    if (this.matiere(s.region, k) < 0.5) return no('La province n’a pas de matière première'); return this.polities[pid].gold < P.cost ? no(`Or insuffisant (${P.cost})`) : { ...P, ok: true };
  },
  batirAtelier(i, k, pid = this.player) { const P = this.atelierPlan(i, k, pid); if (!P.ok) return P; this.polities[pid].gold -= P.cost; this.sites[i].queue.push({ kind: 'atelier', k, left: P.mois, cost: P.cost }); this.recompute(); this.emit(false); return P; },
  /** Ce que la province a de cette matière chaque mois : ce qu'elle garde et ce que les marchands apportent. */
  matiere(region, k) { return Math.max(0, this.mar?.[region]?.[k]?.m ?? this.mar?.[region]?.[k]?.s ?? 0); },
  /** L'atelier vu comme une exploitation : ce que les marchands viennent y chercher. */
  produitFini(s, k) { return { ...s, res: `fab_${k}`, lv: { ...s.lv, res: s.atel === k ? Math.max(1, Math.round(s.lv.urb * this.atelierMarche(s, k))) : 0 } }; },
  /** Part de sa capacité à laquelle un atelier tourne, de 0 à 1. */
  atelierMarche(s, k = s.atel, plus = 0) { const n = (this.mar?.[s.region]?.[k]?.a || 0) + plus; return clamp(this.matiere(s.region, k) / (ATEL.besoin * Math.max(1, n)), 0, 1); },
  atelierOr(s, k = s.atel, plus = 0) { if (!k) return 0; const m = this.mar?.[s.region]?.[k]; return ATELIERS[k].or * Math.max(1, s.lv.urb) * this.atelierMarche(s, k, plus) * (0.5 + 0.5 * (m?.p ?? 1)) * (1 + 0.3 * this.confAtelier(s.owner, s.index)); },
  aiAtelier(pid, p) {
    if (p.gold < 1100 || this.rand() > 0.06) return; let b = null, v = 4; for (const s of this.sites) if (s.owner === pid && s.kind === 'ville' && !s.atel && s.lv.urb >= 2) for (const k in ATELIERS) { const x = this.atelierOr(s, k, 1); if (x > v && this.atelierPlan(s.index, k, pid).ok) { v = x; b = [s.index, k]; } } if (b) this.batirAtelier(...b, pid);
  },
};
