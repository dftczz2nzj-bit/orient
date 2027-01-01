// Ouvrir une terre là où aucun lieu n'est prévu : mêmes sols, mêmes choix, même prix qu'ailleurs, le chemin en plus. Une fois le chantier lancé, c'est un lieu comme les autres.
import { GISEMENTS } from '../data/sols.js';
import { RESOURCES, vivrier } from '../data/resources.js';
import { project } from '../geo.js';
import { isLandAt } from '../terrain.js';
import { lacPres, merKm } from '../lacs.js';
import { LIEN } from './implantations.js';
import { PROSP } from './valeur.js';
import { RAC } from './raccords.js';
import { KM } from './util.js';
import { TRAITS } from './eclaireurs.js';

export const LIBRE = { pres: 25, cachee: 3, chemin: 200, max: 3200, ia: 120 };   // km entre deux lieux ; longueur du chemin ; lieux que la carte supporte ; villages ouverts par l'ordinateur
const kmE = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return 6371 * Math.hypot(x, y); };
const sec = (a, b) => [0.2, 0.35, 0.5, 0.65, 0.8].every((t) => isLandAt(a.lat + (b.lat - a.lat) * t, a.lon + (b.lon - a.lon) * t));
const hasard = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 13), 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const cle = (lat, lon) => `${Math.round(lat * 3)}_${Math.round(lon * 3)}`;

export const villages = {
  /** Un lieu : par son numéro, ou une terre encore sans nom sur la carte. */
  lieuOu(i) { return typeof i === 'object' && i ? i : this.sites[i]; },
  /** La terre qui se trouve à cet endroit, avec le chemin qui la relierait ; { non } si l'on ne peut pas s'y installer. */
  terreLibre(lat, lon, pid = this.player) {
    const k = `${lat.toFixed(3)}|${lon.toFixed(3)}|${pid}|${this.t}|${this._ov}|${this.sites.length}`; if (this._tl?.k === k) return this._tl.v;
    const ici = { lat, lon }, fin = (v) => { this._tl = { k, v }; return v; }, non = (t) => fin({ non: t }); if (this.regle < 2) return non('Possible seulement dans une partie commencée avec les nouvelles règles');
    if (lacPres(lat, lon, 1)?.dans) return non('C’est un lac'); if (!isLandAt(lat, lon)) return non('C’est la mer'); if (this.sites.length >= LIBRE.max) return non('La carte est pleine');
    const L = this.sites.filter((s) => s.kind !== 'mer' && !(this.cachee(s) && kmE(ici, s) >= LIBRE.cachee)).map((s) => [kmE(ici, s), s]).sort((a, b) => a[0] - b[0]), pres = L.find(([, s]) => s.kind !== 'pont')[1], serre = L.find(([d, s]) => d < (s.car ? 8 : LIBRE.pres));
    if (serre || (this.fondations || []).some((f) => kmE(ici, f) < LIBRE.pres)) return non(`Trop près de ${serre ? serre[1].name : 'la ville en fondation'} (${LIBRE.pres} km au moins)`);
    if (pres.owner !== pid) return non('Vous n’êtes pas chez vous ici'); const m = this.raccords(lat, lon, pid, 1, LIBRE.chemin)[0]; if (!m) return non('Aucun chemin possible vers un de vos lieux');
    const [x, y] = project(lat, lon), s = { neuf: 1, id: `l${cle(lat, lon)}`, sol: `l${cle(lat, lon)}`, lat, lon, x, y, index: -1, name: '', kind: 'ferme', owner: pid, region: pres.region, culture: pres.culture, pop: 0, food: 0, content: 60, slots: 2, lv: { res: 0, urb: 0, def: 0, rel: 0, port: 0 }, queue: [], garrison: [], resource: null };
    const rude = this.isRough(s) || this.isRough(m), cote = [0, 1, 2, 3, 4, 5, 6, 7].some((q) => { const a = q * Math.PI / 4, la = lat + 0.11 * Math.sin(a), lo = lon + 0.11 * Math.cos(a); return !isLandAt(la, lo) && !lacPres(la, lo, 12); }) && merKm(lat, lon, 40) < 30;
    s.cote = cote; s._riv = this.rivePres(lat, lon) || this.eauLibre(lat, lon); s.res = vivrier(s); s.route = { de: m.de, nom: m.nom, x: m.x, y: m.y, R: m, km: Math.round(m.km), cost: m.km <= RAC.village && m.sur ? 0 : Math.max(20, Math.round(m.km * LIEN.or / 100 * (rude ? 2 : 1) / 10) * 10), mois: Math.max(1, Math.ceil(m.km / LIEN.kmMois)) };
    s._am = (m.sur ? Math.min(...m.sur.map((i) => this.accesMois(this.sites[i]) + Math.hypot(this.sites[i].x - m.x, this.sites[i].y - m.y) * KM / 400)) : this.accesMois(this.sites[m.i])) + m.km * (rude ? 1.6 : 1) / 400; return fin(s);
  },
  /** Y a-t-il un gisement par ici ? Toujours la même réponse pour un même coin de pays : plus souvent en montagne. */
  gisementLibre(s) { const c = `${this.seed}|${cle(s.lat, s.lon)}`, alt = this.climatDe(s).alt, L = GISEMENTS(s.lat, s.lon), d = hasard(c + 'r'); return { r: L[d < 0.45 ? 0 : d < 0.7 ? 1 : d < 0.87 ? 2 : 3], n: 2 + Math.floor(hasard(c + 'n') * 4), q: Math.round(500 + 700 * hasard(c + 'q')), c: 0, ...(hasard(c + 'v') < (this.isRough(s) ? 0.6 : alt >= 6 ? 0.45 : 0.25) ? {} : { vide: 1 }) }; },
  /** Chercher un gisement ou ouvrir la terre à cet endroit. m : une façon de mettre en valeur, ou 'prosp'. */
  ouvrirIci(lat, lon, m, res = null, pid = this.player, tr = null) {
    const s = this.terreEcl(lat, lon, tr, pid); if (s.non) return { ok: false, reason: s.non }; const P = m === 'prosp' ? this.prospPlan(s, pid) : this.valeurPlan(s, m, res, pid); if (!P.ok) return P; const p = this.polities[pid], R = s.route;
    this._ptF = { pid, v: this.petit(pid) };   // le lieu qui naît ne change pas le prix annoncé
    const B = this.brancher([R.R], pid), z = this.ajouterLieu({ id: `f${(this.fondees || []).length + 1}`, kind: m === 'prosp' ? 'mine' : 'ferme', sol: s.sol, name: this.nomVille(lat, lon, s.cote, pid, { style: m === 'col' ? 'colons' : 'pays' }), lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000, coastal: s.cote, ...B.d, ...(this.rivePres(lat, lon) ? { rv: this.rivePres(lat, lon) } : {}) }); B.finir(z.index);
    z.owner = pid; z.region = s.region; z.fri = 1; if (s.tr) z.tr = s.tr; z.pop = 40 + (TRAITS[s.tr]?.pop || 0); z.food = 5; z.res = z.resX = s.res; z.tech = this.sites[R.de].tech; if (m === 'prosp') z.gis = this.gisementLibre(s);
    if (m !== 'prosp' && res) { const C = this.cultures(z); if (!C.includes(res)) res = (RESOURCES[res].food && C.find((c) => RESOURCES[c].food)) || C[0]; }   // arrondi, rive : la terre née peut porter une autre céréale que celle vue sur la carte
    z._am0 = s._am; p.gold -= R.cost; const Q = m === 'prosp' ? this.prospecter(z.index, pid) : this.mettreEnValeur(z.index, m, res, pid); delete z.tr; this._ptF = null; delete z._am0; if (Q.ok !== false) this.eclChoisi(lat, lon, pid); if (z.mv) z.mv.left += R.mois; if (this.known && pid === this.player && this.vis) this.vis[z.index] = 1; this._acc = this._pt = null; this.recompute(); this.emit(false); return { ...P, ok: Q.ok !== false, i: z.index, nom: z.name };
  },
  /** Les prospecteurs n'ont rien trouvé : il reste une terre à cultiver. */
  rienTrouve(s) { s.gis = null; s.kind = 'ferme'; s._cult = null; s.res = s.resX = vivrier(s); const d = this.fondees?.find((x) => x.id === s.id); if (d) d.kind = 'ferme'; },
  /** Un royaume qui n'a plus guère de terres prévues en cherche ailleurs. */
  aiVillage(pid, p) {
    const pt = this.petit(pid); if (p.gold < (pt ? 350 : 900) || this.rand() > (pt ? 0.04 : 0.02) || this.sites.filter((s) => s.foundee && s.owner && s.owner !== this.player && s.kind !== 'ville' && s.kind !== 'pont').length >= LIBRE.ia) return; const L = this.sites.filter((s) => s.owner === pid && s.kind === 'ville' && !s.siege); if (!L.length) return; let b = null, v = 1.2;
    for (let n = 0; n < 5; n++) { const s = L[Math.floor(this.rand() * L.length)], a = this.rand() * 6.283, d = 0.3 + 0.6 * this.rand(), t = this.terreLibre(s.lat + d * Math.sin(a), s.lon + d * Math.cos(a), pid); if (t.non || this.villagesProv(t.region, pid).plein) continue; const f = this.fertilite(t) + (t._riv ? 1.5 : 0); if (f > v) { v = f; b = t; } }
    if (!b) return; const r = this.meilleureTerre(pid, [b], (p.foodNet || 0) < 0 ? 'nourrir' : null)?.[1]; if (r) for (const m of [...(this.cultOf(pid) === 'eu' && (p.col || 0) >= 300 ? ['col'] : []), 'conf', 'pion', 'etat']) if (this.ouvrirIci(b.lat, b.lon, m, r, pid).ok) return;
  },
};
export { PROSP };
