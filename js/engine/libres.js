// Les villages libres : ce qui n'est à personne est habité. Les gens de même culture se rallient ; les autres doivent les battre.
// Et les terres vides d'un royaume, qui ne sont plus des lieux : une simple réserve, invisible, qui suit le village voisin.
import { CLASSES } from '../data/troops.js';
import { clamp } from './util.js';
import { displayBuilding } from '../data/slots.js';

export const VILLAGE = { pop: 500, part: 0.25, max: 900, terrain: 2 };   // habitants ; part qui prend les armes ; hommes au plus ; ce que vaut de se battre chez soi
const RURAL = /^(Fermes?|Plantations?|Mines?|Salines?|Forêts?) (?=d)/, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const libres = {
  nomLibre(s) { if (RURAL.test(s.name)) { const n = s.name.replace(RURAL, 'Village '); s.name = this.sites.some((x) => x !== s && x.name === n) ? `${n} (${this.regions[s.region]?.name || 'libre'})` : n; } },
  /** Au départ (ou en relisant une vieille partie) : chaque terre vide sans maître devient un village de 500 habitants. */
  peuplerLibres() {
    if (this.regle < 2) return; for (const s of this.sites) {
      if (s.owner || s.mv || !this.vierge(s)) continue; s.vl = 1; s.fri = 0; if (s.gis) { s.gis.c = 1; s.gis.su = 1; s.res = s.gis.r; } s.res ||= this.cultures(s)[0]; s.resX = s.res; s.lv.res = 1; s.pop = VILLAGE.pop; s.food = Math.max(s.food || 0, 30); s.content = 60; s.rang = null; s.qs = null; s.building = displayBuilding(s); this.nomLibre(s);
    } this._imp = null; this._ov++;
  },
  /** Ce lieu sans maître se battrait-il contre ce royaume ? */
  resiste(s, pid = this.player) { return !!s && !s.owner && s.kind !== 'pont' && s.kind !== 'mer' && !this.cachee(s) && s.pop >= 60 && this.cultOf(pid) !== s.culture; },
  hommesLibres(s) { return Math.min(VILLAGE.max, Math.round(s.pop * VILLAGE.part)); },
  forceLibre(s) { return this.hommesLibres(s) / 100 * CLASSES.inf.k * Math.min(0.8, 0.45 + 0.015 * s.tech) * VILLAGE.terrain * (1 + this.fortBonus(s)); },
  /** L'issue et les pertes d'une attaque, telles qu'elles seront : { ok, gagne, pertes, hommes }. */
  soumissionPlan(f, s = f && this.sites[f.at]) {
    if (!f || f.at == null || f.edge || f.route.length || this.isFleet(f)) return { ok: false, reason: 'Il faut une armée arrêtée sur place' }; if (!this.resiste(s, f.owner)) return { ok: false, reason: 'Ce lieu ne résiste pas' };
    const D = this.forceLibre(s), A = this.forcePower(f), gagne = A > D * 1.3, perte = clamp((gagne ? 0.35 : 0.5) * D / Math.max(1, A), 0, 0.35), P = { gagne, perte, pertes: Math.round(this.forceMen(f) * perte), hommes: this.hommesLibres(s) };
    return s.assT === this.t ? { ...P, ok: false, reason: 'Vos hommes reprennent leur souffle : un assaut par mois' } : { ...P, ok: true };
  },
  soumettre(fid, notes = this.pendingNotes || []) {
    const f = this.forces.get(fid), s = f && this.sites[f.at], P = this.soumissionPlan(f, s); if (!P.ok) return P; const avant = this.forceMen(f), pid = f.owner;
    for (const u of this.forceUnits(f)) u.men = Math.max(10, Math.round(u.men * (1 - P.perte))); const morts = Math.round(P.hommes * (P.gagne ? 0.5 : 0.25)), pertes = avant - this.forceMen(f); s.assT = this.t; s.pop = Math.max(60, s.pop - morts);
    if (P.gagne) { this.giveSite(s, pid, { calm: 18, mood: 32, how: 'set' }); f.mode = 'hold'; f.morale = clamp(f.morale + 5, 0, 100); this.lastCapT = this.t; } else f.morale = clamp(f.morale - 12, 0, 100);
    if (pid === this.player) notes.push({ type: P.gagne ? 'capture' : 'battle', won: P.gagne, site: s.index, p: [pid], text: P.gagne ? `${s.name} est soumis après un rude combat (${pertes} des vôtres et ${morts} habitants tués)` : `${s.name} repousse votre assaut (${pertes} des vôtres tués)` });
    this.recompute(); this.emit(true); return { ...P, pertes, morts };
  },
  /** L'armée à soi qui peut attaquer le lieu libre où elle campe. */
  armeeSur(s, pid = this.player) { return [...this.forces.values()].filter((f) => f.owner === pid && f.at === s.index && !f.edge && !f.route.length && !this.isFleet(f)).sort((a, b) => this.forcePower(b) - this.forcePower(a))[0] || null; },
  /** Un royaume de l'ordinateur envoie un détachement : mêmes combats, mêmes pertes. Rend true si le lieu est pris. */
  aiSoumettre(pid, s) {
    const S = this.sites, D = this.forceLibre(s), f = [...this.forces.values()].filter((x) => x.owner === pid && !this.isFleet(x) && x.at != null && !x.edge && !x.route.length && x.mode !== 'siege' && dist(S[x.at], s) < 12 && this.forcePower(x) > 2 * D).sort((a, b) => dist(S[a.at], s) - dist(S[b.at], s))[0]; if (!f) return false;
    const k = clamp(0.35 * D / this.forcePower(f), 0, 0.35); for (const u of this.forceUnits(f)) u.men = Math.max(10, Math.round(u.men * (1 - k))); s.pop = Math.max(60, s.pop - Math.round(this.hommesLibres(s) * 0.5)); this.giveSite(s, pid, { calm: 18, mood: 32, how: 'set' }); return true;
  },
  // ---------- la réserve invisible des royaumes ----------
  /** À quel lieu habité se rattache chaque terre vide. */
  voisinDe() {
    const k = `${this.t}|${this.sites.length}`; if (this._vd?.k === k && this._vd.S === this.sites) return this._vd.M; const M = new Map(), H = this.sites.filter((s) => s.kind !== 'mer' && s.kind !== 'pont'), V = H.filter((s) => !this.cachee(s));
    for (const h of H) if (this.cachee(h)) { let b = null, d = Infinity; for (const s of V) { const q = (s.x - h.x) ** 2 + (s.y - h.y) ** 2; if (q < d) { d = q; b = s; } } if (b) (M.get(b.index) || M.set(b.index, []).get(b.index)).push(h); } this._vd = { k, S: this.sites, M }; return M;
  },
  /** Le nom à dire au joueur : une terre vide n'en a pas, on nomme le village d'à côté. */
  nomLieu(s) { if (!this.cachee(s)) return s.name; for (const [i, L] of this.voisinDe()) if (L.includes(s)) return `campagne ${/^[AEIOUYÉÈÊÂÎÔÛ]/i.test(this.sites[i].name) ? 'd’' : 'de '}${this.sites[i].name}`; return 'rase campagne'; },
  /** Un lieu change de mains : ses terres vides le suivent, et toutes celles du perdant s'il n'a plus rien. */
  suivre(s, was, to) {
    if (this.regle < 2 || was === to || s.kind === 'pont') return; const reste = was && this.sites.some((x) => x.owner === was && x.kind !== 'pont' && !this.cachee(x));
    for (const h of reste || !was ? this.voisinDe().get(s.index) || [] : this.sites.filter((x) => x.owner === was && this.cachee(x))) if (h.owner === was && this.cachee(h)) { h.owner = to || null; h.queue = []; h.comptoir = null; }
  },
};
