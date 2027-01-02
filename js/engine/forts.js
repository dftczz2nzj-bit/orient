// Fonder un fort où l'on veut : sur une route, qu'il ferme, ou en pleine campagne au bout d'un chemin. C'est un lieu de passage (comme un pont) né avec ses murs : une armée ennemie doit s'arrêter et l'assiéger.
import { isLandAt } from '../terrain.js';
import { lacPres } from '../lacs.js';
import { techReq } from '../data/slots.js';
import { WALL_TECH } from './economy.js';
import { LIEN } from './implantations.js';
import { KM } from './util.js';
import { project } from '../geo.js';

export const FORT = { pres: 12, colle: 120, terre: 250, plus: 0.1 };   // km d'un autre lieu ; jusqu'où l'on cherche une route ; jusqu'où l'on s'éloigne de chez soi ; surcoût par fort déjà fondé
export const FORTS = { fortin: { nom: 'Fortin', or: 200, mois: 6, def: 1, wall: 0 }, fort: { nom: 'Fort', or: 600, mois: 10, def: 2, wall: 1 } };

export const forts = {
  fortsDe(pid = this.player) { return this.sites.filter((s) => s.ft && s.owner === pid).length + (this.fondations || []).filter((f) => f.ft && f.owner === pid).length; },
  /** t : 'fortin' ou 'fort'. colle : le poser sur la route la plus proche. Rend le point retenu, la route coupée (sur) ou le chemin à ouvrir (R). */
  fortPlan(lat, lon, t = 'fortin', colle = true, pid = this.player) {
    const T = FORTS[t], p = this.polities[pid], P = { lat, lon, months: T.mois, colle, cost: Math.round(T.or * (1 + FORT.plus * this.fortsDe(pid)) / 10) * 10 }, no = (reason) => ({ ...P, ok: false, reason });
    const [x, y] = project(lat, lon), S = this.sites, L = S.filter((s) => s.kind !== 'mer').map((s) => [Math.hypot(s.x - x, s.y - y) * KM, s]).sort((a, b) => a[0] - b[0]);
    if (colle) { const c = this.surRoute(lat, lon, FORT.colle); if (!c) return no('Aucune route assez près : choisissez l’emplacement libre'); P.lat = c.lat; P.lon = c.lon; P.sur = c.sur; P.route = c.nom; }
    if (!isLandAt(P.lat, P.lon) || lacPres(P.lat, P.lon, 1)?.dans) return no('Il faut la terre ferme');
    const [px, py] = project(P.lat, P.lon), M = L.map(([, s]) => [Math.hypot(s.x - px, s.y - py) * KM, s]).sort((a, b) => a[0] - b[0]), gene = M.find(([d, s]) => d < FORT.pres && !this.cachee(s)); if (gene) return no(`Trop près de ${gene[1].name} (${FORT.pres} km au moins)`);
    if ((this.fondations || []).some((f) => { const [a, b] = project(f.lat, f.lon); return Math.hypot(a - px, b - py) * KM < FORT.pres; })) return no('Trop près d’un autre chantier');
    const maitre = M.find(([, s]) => s.owner); if (!maitre || maitre[1].owner !== pid) return no('Vous n’êtes pas chez vous ici'); if (maitre[0] > FORT.terre) return no(`Trop loin de vos terres (${FORT.terre} km au plus)`); if (maitre[1].siege) return no(`${maitre[1].name} est assiégé`);
    P.mere = maitre[1].index;
    if (!colle) { const R = this.raccords(P.lat, P.lon, pid, 1, FORT.terre)[0]; if (!R) return no('Aucun chemin possible vers un de vos lieux'); P.R = R; if (!(R.sur && R.km <= 7)) { P.cost += Math.round(R.km * LIEN.or / 100); P.months = Math.max(P.months, Math.ceil(R.km / LIEN.kmMois)); } }
    const tech = Math.max(techReq('def', T.def), T.wall ? WALL_TECH[T.wall] : 0); if (this.effTech(maitre[1]) < tech) return no(`Technologie ${tech} requise`);
    return p.gold < P.cost ? no(`Or insuffisant (${P.cost})`) : { ...P, ok: true };
  },
  /** « Fort de Gondar » : du nom du lieu le plus proche. */
  nomFort(lat, lon, t) {
    const [x, y] = project(lat, lon), v = this.sites.filter((s) => s.kind === 'ville').reduce((a, s) => (Math.hypot(s.x - x, s.y - y) < Math.hypot(a.x - x, a.y - y) ? s : a)), pris = new Set([...this.sites.map((s) => s.name), ...(this.fondations || []).map((f) => f.nom)]), base = `${FORTS[t].nom} ${/^[AEIOUYÉÈÊÂÎÔH]/i.test(v.name) ? 'd’' : 'de '}${v.name}`; let n = base; for (let k = 2; pris.has(n); k++) n = `${base} ${k}`; return n;
  },
  fonderFort(lat, lon, t = 'fortin', colle = true, pid = this.player) {
    const P = this.fortPlan(lat, lon, t, colle, pid); if (!P.ok) return P; const nom = this.nomFort(P.lat, P.lon, t);
    this.polities[pid].gold -= P.cost; (this.fondations ||= []).push({ ft: t, colle: colle ? 1 : 0, lat: P.lat, lon: P.lon, nom, owner: pid, mere: P.mere, cote: false, reste: P.months }); this.emit(); return { ...P, nom };
  },
  /** Un royaume de l'ordinateur ferme ses frontières, aux mêmes prix et conditions que le joueur : d'abord du côté de l'ennemi, devant ses lieux les plus précieux. */
  aiFort(pid, owned) {
    const p = this.polities[pid], W = this.warsOf(pid), n = this.fortsDe(pid); if (p.gold < (W.length ? 450 : 800) + 150 * n || owned.length < 4 || n >= Math.min(10, Math.ceil(owned.length / 8)) || (this.fondations || []).some((f) => f.ft && f.owner === pid) || this.rand() > (W.length ? 0.35 : 0.12)) return;
    const S = this.sites, mien = new Set(owned.map((s) => s.index)), R = [], vu = new Set();
    for (const s of owned) for (const e of this.adj[s.index] || []) {
      if (e.kind !== 'land') continue; const o = S[e.to].owner; if (!o || o === pid || this.friendly(pid, o)) continue; const r = this.pair(pid, o), m = (r.war ? 6 : 0) - r.rel / 25 + 1.5 * Math.min(2, this.power(o) / Math.max(1, this.power(pid)));
      if (s.ft || S[e.to].ft) continue; R.push({ v: m + this.weight(s) * 0.5 + this.rand(), a: s, b: S[e.to], t: 0.4 });   // devant le lieu frontière
      for (const f of this.adj[s.index]) { const k = `${s.index}|${f.to}`; if (f.kind === 'land' && mien.has(f.to) && !S[f.to].ft && !vu.has(k)) { vu.add(k); R.push({ v: m - 2 + this.weight(S[f.to]) * 0.7 + this.rand(), a: s, b: S[f.to], t: 0.5 }); } }   // ou juste derrière
    }
    R.sort((a, b) => b.v - a.v); const gros = p.gold > 1800 + 200 * n ? ['fort', 'fortin'] : ['fortin'];
    for (const c of R.slice(0, 6)) for (const t of gros) { const la = c.a.lat + (c.b.lat - c.a.lat) * c.t, lo = c.a.lon + (c.b.lon - c.a.lon) * c.t; if (this.fonderFort(la, lo, t, true, pid).ok) return; }
  },
  poserFort(f) {
    const T = FORTS[f.ft], c = f.colle ? this.surRoute(f.lat, f.lon, 20, 2) : null, R = c ? [{ sur: c.sur, km: 0, de: f.mere }] : this.raccords(f.lat, f.lon, f.owner, 1, FORT.terre), B = this.brancher(R.length ? R : [{ i: f.mere, km: 0 }], f.owner), q = c || f;
    const s = this.ajouterLieu({ id: `f${(this.fondees || []).length + 1}`, kind: 'pont', car: 1, ft: 1, name: f.nom, lat: Math.round(q.lat * 1000) / 1000, lon: Math.round(q.lon * 1000) / 1000, coastal: false, ...B.d }); B.finir(s.index);
    s.owner = f.owner; s.content = 65; s.lv.def = T.def; s.wall = T.wall; s.building = 'fort'; this.marquerBati(s); s.tech = this.sites[f.mere].tech; if (f.owner === this.player && this.vis) this.vis[s.index] = 1; this.recompute(); return s;
  },
};
