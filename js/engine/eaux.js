// Les grands travaux d'eau : amener l'eau à une terre sèche, endiguer et drainer une terre basse, donner l'eau à une grande ville. Chacun est un ouvrage comme les autres, seul ou dans un grand projet.
import { KM } from './util.js';
export const EAUX = {
  deriv: { nom: 'Canal de dérivation', champ: 'eau', text: 'l’eau arrive : on peut irriguer, et une exploitation de plus haut niveau' },
  digue: { nom: 'Digues et drainage', champ: 'dig', text: 'un cran de fertilité de plus' },
  aqueduc: { nom: 'Eau de la ville', champ: 'aqua', text: '+20 % d’habitants possibles, contentement +4' },
};
const PORTEE = 170;
export const eaux = {
  /** Le lieu d'où l'eau peut venir : le plus proche au bord d'un fleuve, d'un lac doux ou d'un canal, pas plus bas que la terre à servir. */
  sourceEau(s, pid = this.player) { let b = null, d = PORTEE; const h = this.climatDe(s).alt; for (const x of this.sites) { if (x === s || x.kind === 'mer' || (x.owner && x.owner !== pid)) continue; const k = Math.hypot(x.x - s.x, x.y - s.y) * KM; if (k < d && this.arrose(x) && this.climatDe(x).alt >= h - 3) { d = k; b = x; } } return b && { s: b, km: Math.round(d) }; },
  eauPlan(k, i, pid = this.player) {
    const s = this.sites[i], no = (reason, P = {}) => ({ ok: false, reason, ...P }); if (this.regle < 2 || !s || s.owner !== pid || s.kind === 'pont' || s.kind === 'mer') return no('Il faut un lieu à vous'); if (s[EAUX[k].champ]) return no('Déjà fait'); if (s.queue.some((q) => q.kind === k)) return no('Chantier en cours'); let P;
    if (k === 'deriv') { if (this.arrose(s)) return no('L’eau est déjà là'); const e = this.sourceEau(s, pid); if (!e) return no(`Pas d’eau à moins de ${PORTEE} km`); P = { cost: Math.round((400 + 8 * e.km) / 10) * 10, months: Math.round(8 + e.km / 14), de: e.s.index, km: e.km }; }
    else if (k === 'digue') { if (s.kind === 'ville' || s.gis || s.kind === 'foret') return no('Réservé aux champs'); if (!this.riverOf(i) || this.climatDe(s).alt > 1.5) return no('Il faut une terre basse au bord d’un fleuve'); if (this.fertilite(s) >= 3) return no('La terre est déjà très bonne'); P = { cost: 900, months: 16 }; }
    else { if (s.kind !== 'ville' || s.lv.urb < 3 || s.pop < 5000) return no('Il faut une ville de 5 000 habitants, centre urbain de niveau 3'); P = { cost: Math.round((1800 + s.pop * 0.1) / 10) * 10, months: 20 }; }
    return this.polities[pid].gold < P.cost ? no(`Or insuffisant (${P.cost})`, P) : { ...P, ok: true };
  },
  eauFaire(k, i, pid = this.player) { const P = this.eauPlan(k, i, pid); if (!P.ok) return P; this.polities[pid].gold -= P.cost; this.sites[i].queue.push({ kind: k, left: P.months, cost: P.cost }); this.recompute(); this.emit(false); return P; },
  eauFinie(s, k, notes) { s[EAUX[k].champ] = 1; s._fert = null; s._cult = null; if (s.owner === this.player) notes.push({ type: 'build', site: s.index, text: `${s.name} : ${{ deriv: 'le canal de dérivation amène l’eau', digue: 'les digues protègent des terres nouvelles', aqueduc: 'l’eau coule dans les fontaines de la ville' }[k]}` }); },
  aiEau(pid, p) {
    if (p.gold < 2600 || this.rand() > 0.05) return; const L = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont' && !s.siege && (s.kind === 'ville' || s.lv.res > 1)); let b = null, v = 0;
    for (let n = 0; n < 8 && L.length; n++) { const s = L[Math.floor(this.rand() * L.length)]; for (const k of ['irrig', 'digue', 'aqueduc', 'deriv']) { const P = k === 'irrig' ? this.irrigPlan(s.index, pid) : this.eauPlan(k, s.index, pid); if (!P.ok) continue; const x = (s.pop / 1000 + 2 * s.lv.res) * { irrig: 1, digue: 1.2, aqueduc: 0.9, deriv: 0.7 }[k] / P.cost; if (x > v) { v = x; b = [k, s.index]; } } }
    if (b) { if (b[0] === 'irrig') this.irriguer(b[1], pid); else this.eauFaire(...b, pid); }
  },
  /** Deux grands projets d'eau et de terres pour les provinces du royaume. */
  desseinsEau(G, pid) {
    if (this.regle < 2) return []; const out = [], w = (k, s, nom, cost) => ({ k, q: { i: s.index }, nom: `${nom} à ${s.name}`, vue: [s.index], cost }), eau = (k, s) => w(k, s, EAUX[k].nom, this.eauPlan(k, s.index, pid).cost || 900), irr = (s) => w('irrig', s, 'Champs irrigués', 700);
    const A = Object.entries(G).map(([r, V]) => [r, V.filter((s) => !s.eau && this.eauPlan('deriv', s.index, pid).cost).sort((a, b) => b.pop + 900 * b.lv.res - a.pop - 900 * a.lv.res).slice(0, 6)]).filter(([, V]) => V.length >= 2).sort((a, b) => b[1].length - a[1].length)[0];
    if (A) out.push(this.dessein('eau', `Amener l’eau : ${this.regions[A[0]].name}`, `Des canaux pour ${A[1].length} lieux secs, puis leurs champs irrigués`, [['Canaux de dérivation', A[1].map((s) => eau('deriv', s))], ['Champs irrigués', A[1].map(irr)]], pid));
    const B = Object.entries(G).map(([r, V]) => [r, V.filter((s) => s.kind !== 'ville' && !(s.lv.res > 0) && !s.mv && (!s.gis || s.gis.c) && this.accesMois(s) < 5).sort((a, b) => this.fertilite(b) - this.fertilite(a)).slice(0, 8)]).filter(([, V]) => V.length >= 2).sort((a, b) => b[1].reduce((x, s) => x + 1 + this.fertilite(s), 0) - a[1].reduce((x, s) => x + 1 + this.fertilite(s), 0))[0];
    if (B) { const V = B[1], bas = V.filter((s) => this.eauPlan('digue', s.index, pid).cost), ar = V.filter((s) => !s.irr && this.arrose(s) && !s.gis); out.push(this.dessein('province', `Peupler la province : ${this.regions[B[0]].name}`, `${V.length} terres vierges ouvertes par la couronne, avec l’eau et les digues qu’il leur faut`, [['Terres à ouvrir', V.map((s) => { const r = this.meilleureTerre(pid, [s], null)?.[1] || this.cultures(s)[0]; return { ...w('terre', s, 'Premiers champs', this.valeurPlan(s.index, 'etat', r, pid).cost), q: { i: s.index, res: r } }; })], ['Digues', bas.map((s) => eau('digue', s))], ['Champs irrigués', ar.map(irr)]], pid)); }
    return out;
  },
};
