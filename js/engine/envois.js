// Les convois d'État : des vivres pour une terre qui s'installe, une ville affamée ou une armée isolée. La couronne les mène elle-même, ou les confie à une confrérie, plus chère mais plus rapide et mieux reçue.
import { NETS } from '../data/reseaux.js';
import { clamp } from './util.js';
const GRAIN = 0.9, PORTEE = 13;   // prix d'un vivre acheté par la confrérie ; rayon de ses comptoirs, en degrés
export const envois = {
  envoisDe(pid = this.player) { return this.polities[pid].envois || []; },
  /** La confrérie qui peut livrer là : amie, et présente assez près. */
  livreur(i, pid = this.player) { const M = this.portees(); let b = null, v = 0; for (const k in NETS) { if (this.netBanned(k, pid) || this.netPol(k, pid) === 'taxe' || this.netOp(k, pid) < 0 || this.greve(k, pid) || M[k][i] > PORTEE) continue; const x = (50 + this.netOp(k, pid)) / (5 + M[k][i]); if (x > v) { v = x; b = k; } } return b; },
  /** But : { i } un lieu à vous, { f } une armée. par : 'etat' ou 'conf'. */
  envoiPlan(o, par, pid = this.player) {
    const f = o.f != null ? this.forces.get(o.f) : null, s = f ? this.forceSite(f) : this.sites[o.i], p = this.polities[pid], no = (reason, P = {}) => ({ ok: false, reason, ...P });
    if (this.regle < 2 || !s || (f ? f.owner !== pid || this.isFleet(f) : s.owner !== pid || s.kind === 'pont')) return no('Impossible ici'); if (!f && s.siege) return no('Lieu assiégé'); if (this.envoisDe(pid).some((e) => (f ? e.f === f.id : e.i === s.index))) return no('Un convoi est déjà en route');
    const besoin = f ? Math.max(20, this.foodNeed(f) * 3) : Math.max(60, (s.pop / 130) * 4 - Math.max(0, s.food)), C = f ? this.convoyOf(f) : null, a = f ? (C.none ? Infinity : C.km / 400) : s.kind === 'ville' ? 1 : this.accesMois(s), v = Math.round(besoin);
    if (par === 'etat') { if (!Number.isFinite(a) || (!f && this.cutBy(s))) return no('Aucune route sûre pour vos chariots'); const P = { v, perte: Math.round(100 * clamp(0.08 * a, 0.03, 0.5)), mois: Math.max(1, Math.ceil(a * 1.3)), cost: Math.round((20 + 0.15 * v + 15 * a) / 5) * 5 }; if ((p.granary || 0) < v) return no(`Greniers trop vides (${v} vivres)`, P); return p.gold < P.cost ? no(`Or insuffisant (${P.cost})`, P) : { ...P, ok: true }; }
    const k = this.livreur(s.index, pid); if (!k) return no('Aucune confrérie amie dans les environs'); const m = Number.isFinite(a) ? a : 3, four = this.aPriv(k, 'armee', pid) ? 0.6 : 1, g = Math.max(0, v - (p.granary || 0)), P = { k, v, achat: Math.round(g), perte: Math.round(100 * clamp(0.03 * m, 0.02, 0.2)), mois: Math.max(1, Math.ceil(m * 0.8)), cost: Math.round((40 + 0.35 * v + 35 * m + g * GRAIN) * four / 5) * 5 };
    return p.gold < P.cost ? no(`Or insuffisant (${P.cost})`, P) : { ...P, ok: true };
  },
  envoyer(o, par, pid = this.player) { const P = this.envoiPlan(o, par, pid), p = this.polities[pid]; if (!P.ok) return P; p.gold -= P.cost; p.granary = Math.max(0, (p.granary || 0) - (P.v - (P.achat || 0))); (p.envois ||= []).push({ ...(o.f != null ? { f: o.f } : { i: o.i }), v: Math.round(P.v * (1 - P.perte / 100)), left: P.mois, ...(P.k ? { k: P.k } : {}) }); if (P.k) this.shiftOp(P.k, pid, 1); this.emit(false); return P; },
  envoisMois(notes) {
    if (this.regle < 2) return; for (const [pid, p] of Object.entries(this.polities)) {
      if (!p.alive) { delete p.envois; continue; } const me = pid === this.player;
      // le fournisseur des armées livre seul quand les vivres manquent
      for (const k in NETS) if (this.aPriv(k, 'armee', pid)) for (const f of this.forces.values()) if (f.owner === pid && f.provisions < 1.2 && !this.isFleet(f) && this.livreur(this.forceSite(f).index, pid) === k && p.gold > 300) { const P = this.envoyer({ f: f.id }, 'conf', pid); if (P.ok && me) notes.push({ type: 'supply', force: f.id, text: `${NETS[k].full} : un convoi part vers ${f.name} (${P.cost} or)` }); }
      if (!p.envois?.length) continue;
      p.envois = p.envois.filter((e) => {
        const f = e.f != null ? this.forces.get(e.f) : null, s = f ? this.forceSite(f) : this.sites[e.i]; if (e.f != null ? !f || f.owner !== pid : s.owner !== pid) { if (me) notes.push({ type: 'supply', text: 'Un convoi de vivres est perdu : plus personne pour le recevoir' }); return false; }
        if (!f && s.siege) return true; if (!e.k && !f && this.cutBy(s)) { e.arret = 1; return true; } delete e.arret; if (--e.left > 0) return true;
        if (f) f.provisions = Math.min(3, f.provisions + e.v / Math.max(1, this.foodNeed(f))); else { s.food += e.v; s.content = Math.min(100, s.content + 3); if (s.mv && s.mv.r != null) { s.mv.r = Math.round(s.mv.r / 3); s.mv.left = Math.max(1, s.mv.left - 2); } }
        if (me) notes.push({ type: 'supply', ...(f ? { force: f.id } : { site: s.index }), text: `Convoi arrivé : ${e.v} vivres pour ${f ? f.name : s.name}` }); return false;
      });
    }
  },
};
