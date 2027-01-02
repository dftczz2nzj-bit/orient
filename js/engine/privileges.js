// Les privilèges qu'un royaume accorde à une confrérie : chacun rapporte et lie. Plus elle en a, plus il coûte de les reprendre. Mêmes règles pour toutes, et pour tous les royaumes.
import { NETS } from '../data/reseaux.js';
import { BESOINS, FAMILLE } from '../data/sols.js';
import { RESOURCES } from '../data/resources.js';
import { clamp } from './util.js';
export const PRIVS = {
  franc: { nom: 'Franchise de péage', rang: 1, op: 8, text: 'elle passe chez vous sans payer ; ses caravanes paient 10 % de plus vos produits et viennent de plus loin' },
  terres: { nom: 'Droit d’ouvrir des terres', rang: 2, op: 6, text: 'elle met en valeur vos terres vierges, une à la fois, à ses frais ; vous touchez 45 % pendant 15 ans' },
  armee: { nom: 'Fournisseur des armées', rang: 2, op: 6, text: 'elle ravitaille seule vos armées isolées, 40 % moins cher' },
  mono: { nom: 'Monopole d’un produit', rang: 2, op: 12, text: 'elle seule l’emporte ; elle vous verse une rente, mais les autres vous en veulent' },
};
export const SEUIL = 60, GREVE = 12;
export const privileges = {
  privsDe(k, pid = this.player) { return this.nets[k].priv?.[pid] || {}; },
  aPriv(k, q, pid = this.player) { return this.regle >= 2 && !!this.nets[k].priv?.[pid]?.[q] && !this.netBanned(k, pid); },
  greve(k, pid = this.player) { return (this.nets[k].greve?.[pid] || 0) > this.t; },
  /** Le monopole d'une famille de produits dans ce royaume : la confrérie qui le tient. */
  monopole(f, pid) { if (this.regle < 2) return null; for (const k in NETS) if (this.nets[k].priv?.[pid]?.mono?.f === f && !this.netBanned(k, pid)) return k; return null; },
  /** Ce que son poids représente chez vous, de 0 à 100 : privilèges, baux, part des transports. */
  emprise(k, pid = this.player) { const R = this.routesOf(pid), L = this.sites.filter((s) => s.owner === pid && s.reg?.m === 'conf' && s.reg.k === k && s.reg.fin > this.t).length; return Math.round(clamp(12 * Object.keys(this.privsDe(k, pid)).length + 3 * L + (R.length ? 45 * R.filter((r) => r.net === k).length / R.length : 0) + (this.confMaison(k)?.by === pid ? 10 : 0) + (this.regle >= 2 && this.netPol(k, pid) === 'charte' ? Math.min(16, 2 * Math.max(0, this.netIn(k, pid) - 5)) : 0), 0, 100)); },
  privNon(k, q, f = null, pid = this.player) { if (this.regle < 2) return 'Indisponible dans cette partie'; if (this.privsDe(k, pid)[q]) return 'Déjà accordé'; if (this.greve(k, pid)) return 'Elle a cessé ses affaires chez vous'; const w = PRIVS[q].rang; if (this.confRang(k, pid) < w) return w < 2 ? 'Elle doit être votre hôte' : 'Elle doit être votre associée'; if (q === 'mono') { if (!f || !BESOINS[f]) return 'Choisissez un produit'; const m = this.monopole(f, pid); if (m) return `Déjà tenu : ${NETS[m].name}`; } return null; },
  accorder(k, q, f = null, pid = this.player) { const w = this.privNon(k, q, f, pid); if (w) return { ok: false, reason: w }; ((this.nets[k].priv ||= {})[pid] ||= {})[q] = { t: this.t, ...(f ? { f } : {}) }; this.shiftOp(k, pid, PRIVS[q].op); if (q === 'mono') for (const o in NETS) if (o !== k && this.netIn(o, pid)) this.shiftOp(o, pid, -5); this.recompute(); this.emit(false); return { ok: true }; },
  /** Reprendre un privilège fâche ; si elle pèse trop, elle arrête tout pendant un an. */
  reprendre(k, q, pid = this.player) { if (!this.privsDe(k, pid)[q]) return { ok: false, reason: 'Rien à reprendre' }; const fort = this.emprise(k, pid) >= SEUIL; delete this.nets[k].priv[pid][q]; this.shiftOp(k, pid, -15 - (fort ? 10 : 0)); if (fort) { (this.nets[k].greve ||= {})[pid] = this.t + GREVE; for (const r of this.routesOf(pid)) if (r.net === k) r.fin = 1; const p = this.polities[pid]; p.routes = (p.routes || []).filter((r) => !r.fin); } this.recompute(); this.emit(false); return { ok: true, greve: fort }; },
  /** La rente d'un monopole : selon ce qu'elle emporte de ce produit. */
  rente(k, pid) { const m = this.privsDe(k, pid).mono; if (!m || this.netBanned(k, pid)) return 0; let g = 0; for (const r of this.routesOf(pid)) if (r.net === k && FAMILLE[r.res] === m.f) g += (r.g || 0) * 0.2; return 6 + g; },
  rentes(pid) { if (this.regle < 2) return 0; let g = 0; for (const k in NETS) if (this.nets[k].priv?.[pid]?.mono) g += this.rente(k, pid); return g; },
  /** Le péage que paie vraiment un courant sur les terres de o. */
  peage(o, pid, net) { return net && o && this.aPriv(net, 'franc', o) ? 0 : this.tollRate(o, pid); },
  privMois(notes) {
    if (this.regle < 2) return; for (const k in NETS) for (const pid in this.nets[k].priv || {}) { const p = this.polities[pid]; if (!p?.alive || this.netBanned(k, pid)) { delete this.nets[k].priv[pid]; continue; }
      if (this.aPriv(k, 'terres', pid) && !this.greve(k, pid) && this.t % 8 === 0) { const L = this.sites.filter((s) => s.owner === pid && this.friche(s) && !s.mv && !s.siege && (!s.gis || s.gis.c) && this.accesMois(s) < 5 && this.confrerieIci(s, pid) === k), b = L.map((s) => { const r = this.cultures(s).filter((x) => !RESOURCES[x].food).sort((x, y) => this.prixDe(s.region, y) * RESOURCES[y].cat - this.prixDe(s.region, x) * RESOURCES[x].cat)[0]; return r && [s, r, this.rendement({ ...s, res: r }) / (1 + this.accesMois(s))]; }).filter(Boolean).sort((x, y) => y[2] - x[2])[0]; if (b && this.mettreEnValeur(b[0].index, 'conf', b[1], pid).ok && pid === this.player) notes.push({ type: 'build', site: b[0].index, text: `${NETS[k].full} : ${b[0].name} sera mis en valeur (${RESOURCES[b[1]].name.toLowerCase()})` }); }
      if (p.ai && this.netOp(k, pid) < 5 && this.rand() < 0.03) { const q = Object.keys(this.privsDe(k, pid))[0]; if (q) this.reprendre(k, q, pid); } }
    if (this.t % 6 === 0) for (const [pid, p] of Object.entries(this.polities)) if (p.alive && p.ai && this.rand() < 0.12) { const k = Object.keys(NETS).filter((x) => this.confRang(x, pid) >= 1).sort((a, b) => this.netOp(b, pid) - this.netOp(a, pid))[0]; if (k) for (const q of ['terres', 'franc']) if (!this.privNon(k, q, null, pid)) { this.accorder(k, q, null, pid); break; } }
  },
};
