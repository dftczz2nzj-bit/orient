// Les routes qui s'enfoncent dans l'inconnu : où elles s'ouvrent, et l'armée qu'on y envoie.
import { KM } from './util.js';

const VENTS = ['l’est', 'le nord-est', 'le nord', 'le nord-ouest', 'l’ouest', 'le sud-ouest', 'le sud', 'le sud-est'];
export const explorer = {
  /** Toutes les ouvertures : { id, de, vers, r, km, cap }. `de` est connu, `vers` est le premier vrai lieu inconnu au bout. */
  ouvertures() {
    if (!this.vis) return []; let n = 0; for (const v of this.vis) if (v) n++;
    const k = `${this.version}|${n}|${this.roads.length}|${this.sites.length}`; if (this._ouv?.k === k && this._ouv.S === this.sites) return this._ouv.L;
    const S = this.sites, V = this.regle < 2 ? null : this.cheminsVides(), su = (i) => this.isKnown(i), L = [], pas = new Map(), ajoute = (a, b) => (pas.get(a) || pas.set(a, []).get(a)).push(b);
    const R = this.roads.filter((r) => r.kind === 'land' && !V?.has(r) && S[r.a].kind !== 'mer' && S[r.b].kind !== 'mer'); for (const r of R) if (!su(r.a) || !su(r.b)) { ajoute(r.a, r.b); ajoute(r.b, r.a); }
    // une terre vide ou un simple carrefour n'est pas un but : on suit le chemin jusqu'au lieu d'après
    const but = (i, de) => { const vus = new Set([i, de]), F = [i]; while (F.length) { const x = F.shift(); if (!su(x) && !this.cachee(S[x]) && !(S[x].car && !S[x].ft)) return x; for (const y of pas.get(x) || []) if (!vus.has(y) && !su(y)) { vus.add(y); F.push(y); } } return null; };
    for (const r of R) { if (su(r.a) === su(r.b)) continue; const de = su(r.a) ? r.a : r.b, x = de === r.a ? r.b : r.a, vers = but(x, de); if (vers == null) continue; const a = S[de], b = S[x]; L.push({ id: `${de}|${x}`, de, x, vers, r, km: Math.round(r.km || Math.hypot(a.x - b.x, a.y - b.y) * KM), cap: VENTS[(Math.round(Math.atan2(a.y - b.y, b.x - a.x) / (Math.PI / 4)) + 8) % 8] }); }
    this._ouv = { k, S, L }; return L;
  },
  ouverture(id) { return this.ouvertures().find((o) => o.id === id) || null; },
  /** La marche d'une armée jusqu'au bout d'une ouverture : { path, m } ou null. */
  explPlan(f, o) { if (!f || !o || f.at == null || f.mode === 'siege' || this.isFleet(f)) return null; const r = this.route(f.at, o.vers, f.owner, false, null, false, f); return r ? { path: r.path, m: this.marchEta(f, r.path).m } : null; },
  /** Les armées du joueur qui peuvent y aller, la plus rapide d'abord. */
  explArmees(o, max = 5) {
    const S = this.sites, d = (f) => Math.hypot(S[f.at].x - S[o.de].x, S[f.at].y - S[o.de].y);
    return [...this.forces.values()].filter((f) => f.owner === this.player && f.at != null && f.mode !== 'siege' && !this.isFleet(f)).sort((a, b) => d(a) - d(b)).slice(0, max + 3).map((f) => ({ f, p: this.explPlan(f, o) })).filter((x) => x.p).sort((a, b) => a.p.m - b.p.m).slice(0, max);
  },
  /** Les ouvertures les plus proches d'une armée, une seule par destination. En exploration continue, jamais chez un ennemi. */
  explProches(f, max = 3, paix = false) {
    if (!f || f.at == null || this.isFleet(f)) return []; const S = this.sites, ici = S[f.at], vus = new Set(), L = [], d = (o) => Math.hypot(S[o.de].x - ici.x, S[o.de].y - ici.y);
    for (const o of [...this.ouvertures()].sort((a, b) => d(a) - d(b)).slice(0, 12)) { if (vus.has(o.vers) || (paix && S[o.vers].owner && this.atWar(f.owner, S[o.vers].owner))) continue; const p = this.explPlan(f, o); if (!p) continue; vus.add(o.vers); L.push({ o, p }); }
    return L.sort((a, b) => a.p.m - b.p.m).slice(0, max);
  },
  explorerRoute(fid, id, suite = false) {
    const f = this.forces.get(fid), o = this.ouverture(id); if (!o || !this.explPlan(f, o)) return null;
    const r = this.orderMove(fid, o.vers); if (r) { f.expl = { to: o.vers, ...(suite ? { suite: 1 } : {}) }; this.emit(false); } return r;
  },
  /** Fin du mois : ce que les explorateurs ont trouvé, et la route suivante s'ils doivent continuer. */
  explArrivees(notes) {
    for (const f of this.forces.values()) {
      const e = f.expl; if (!e || f.owner !== this.player) continue;
      if (f.at !== e.to) { if (!f.route.length && !f.edge) { delete f.expl; if (this.forceUnits(f).length) notes.push({ type: 'move', site: f.at, text: `${f.name} n’a pas pu aller au bout de la route` }); } continue; }
      const s = this.sites[e.to]; delete f.expl;
      const quoi = !s.owner ? (s.kind === 'pont' ? 'un passage sans maître' : this.resiste(s) ? 'un lieu libre, prêt à se défendre' : 'un lieu libre, qui se rallierait à vous') : s.owner === this.player ? 'chez vous' : this.polityName(s.owner);
      let suite = ''; if (e.suite && f.mode !== 'siege' && !f.route.length) { this.refreshFog(); const n = this.explProches(f, 1, true)[0]; if (n && this.explorerRoute(f.id, n.o.id, true)) suite = ` ; l’armée continue vers ${n.o.cap}`; else suite = ' ; plus aucune route à explorer par ici'; }
      notes.push({ type: 'move', site: s.index, text: `${f.name} a exploré la route jusqu’à ${s.name} (${quoi})${suite}` });
    }
  },
};
