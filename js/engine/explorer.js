// Les routes qui s'enfoncent dans l'inconnu : où elles s'ouvrent, et l'armée qu'on y envoie.
import { KM } from './util.js';

const VENTS = ['l’est', 'le nord-est', 'le nord', 'le nord-ouest', 'l’ouest', 'le sud-ouest', 'le sud', 'le sud-est'];
export const explorer = {
  // ---------- mission autonome : explorer et rallier ----------
  /** Où il reste à faire : partout, ou province par province, les plus proches d'abord. */
  rallierCibles(f, all = false) {
    const s0 = this.forceSite(f), R = new Map(), voit = (r, x) => { const d = Math.hypot(x.x - s0.x, x.y - s0.y); if (r != null && !(R.get(r) <= d)) R.set(r, d); };
    for (const s of this.sites) if (this.aRallier(s)) voit(s.region, s); for (const o of this.ouvertures()) voit(this.sites[o.de].region, this.sites[o.de]);
    return R.size ? [['*', 'Partout'], ...[...R].sort((a, b) => a[1] - b[1]).slice(0, all ? 999 : 14).map(([r]) => [r, this.regions[r].name])] : [];
  },
  aRallier(s) { return !s.owner && s.kind !== 'pont' && s.kind !== 'mer' && !s.siege && this.isKnown(s.index) && !this.cachee(s); },
  rallierMois(f, A, s, notes) {
    const L = A.list?.length ? A.list : [A.to], ici = (r) => L.includes('*') || L.includes(r), non = (A.non ||= {}), S = this.sites, loin = (x) => Math.hypot(x.x - s.x, x.y - s.y);
    if (f.route.length || f.edge) { const b = f.route[f.route.length - 1]; if (b != null && (f.expl || !S[b].owner)) return; f.route = []; f.mode = 'hold'; }   // un autre est passé avant : on cherche ailleurs
    if (!s.owner && !this.cachee(s) && s.kind !== 'mer' && (s.kind === 'pont' || ici(s.region))) {
      if (this.claimable(s, f.owner)) { const n = s.name; this.occuper([s.index], f.owner); A.n = (A.n || 0) + 1; this.dirty = true; if (s.kind !== 'pont') { notes.push({ type: 'capture', won: true, site: s.index, p: [f.owner], text: `${n} se rallie à ${f.name}` }); return; } }
      else if (this.resiste(s, f.owner)) { const P = this.soumissionPlan(f, s); if (P.ok && P.gagne && P.perte < 0.25) { this.emit = () => {}; try { this.soumettre(f.id, notes); } finally { delete this.emit; } A.n = (A.n || 0) + 1; return; } non[s.index] = this.t; }
    }
    const pw = this.forcePower(f), bon = (x) => !(this.t - (non[x.index] ?? -99) < 24) && (!this.resiste(x, f.owner) || this.forceLibre(x) * 1.6 < pw);
    const V = S.filter((x) => x !== s && this.aRallier(x) && ici(x.region)), chez = S.filter((x) => x.owner === f.owner && x.kind === 'ville'), pres = new Map(V.map((x) => [x, 0.6 * loin(x) + Math.min(40, ...chez.map((c) => Math.hypot(c.x - x.x, c.y - x.y)))])), but = this.spread(f, V.filter(bon).sort((a, b) => pres.get(a) - pres.get(b)));   // au plus près de l'armée, mais surtout du royaume
    const b = this.autoGo(f, but); if (b) return; for (const x of but.slice(0, 6)) non[x.index] = this.t;
    const pris = new Set([...this.forces.values()].filter((o) => o !== f && o.expl).map((o) => o.expl.to)), E = this.explProches(f, 6, true).find(({ o }) => ici(S[o.de].region) && !pris.has(o.vers) && !(this.t - (non[o.vers] ?? -99) < 24));
    if (E && this.aiOrder(f, E.o.vers)) { f.expl = { to: E.o.vers }; non[E.o.vers] = this.t; return; }
    const reste = V.filter((x) => !bon(x)).length; if (but.length > 6) return;
    this.autoEnd(f, notes, `mission terminée, ${A.n ? `${A.n} lieu${A.n > 1 ? 'x' : ''} gagné${A.n > 1 ? 's' : ''}` : 'rien à gagner'}${reste ? `. ${reste} lieu${reste > 1 ? 'x' : ''} libre${reste > 1 ? 's' : ''} encore trop défendu${reste > 1 ? 's' : ''} ou hors d’atteinte` : ''}`);
  },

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
