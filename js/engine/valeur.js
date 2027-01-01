// Mettre le pays en valeur : fertilité des sols, choix des cultures, gisements à chercher et qui s'épuisent, trois façons d'ouvrir une terre, et l'exploitation qui devient ville.
// Ne concerne que les parties commencées sous la règle nouvelle (this.regle >= 2) ; les anciennes gardent leurs fermes et leurs mines.
import { FERT, TERROIR, CELEBRES, DEJA, CULTURES_SOL, GISEMENTS, SANS_FIN, ETAPES, FAMILLE, PERTE } from '../data/sols.js';
import { RESOURCES, vivrier } from '../data/resources.js';
import { NETS } from '../data/reseaux.js';
import { weatherOfSite } from '../climat.js';
import { Heap } from './campaign.js';
import { clamp, deLieu } from './util.js';

/** Un marchand ou un convoi fait 400 « km de piste » par mois. */
const PAS = 400;
export const MODES = {
  etat: { nom: 'La couronne', or: 180, mois: 4, part: 1, text: 'vous payez tout, tout le revenu est pour vous' },
  pion: { nom: 'Des pionniers', or: 40, mois: 9, part: 0, ans: 8, auto: [30, 2], text: 'terre donnée sans impôt pendant 8 ans : presque gratuit, mais lent' },
  col: { nom: 'Des colons de votre peuple', or: 120, mois: 6, part: 1, text: '100 volontaires de chez vous s’y installent : le village est de votre culture, mieux disposé envers vous, et l’on peut y lever vos propres soldats' },
  mil: { nom: 'Des soldats-colons', or: 120, mois: 5, part: 1, ans: 10, auto: [30, 3], solde: 8, text: 'pour les terres dures ou lointaines : 200 volontaires (le village est alors de votre culture) ou 2 unités de garnison ; le lieu est gardé, 8 or de solde par mois pendant 10 ans' },
  conf: { nom: 'Une confrérie', or: 0, mois: 5, part: 0.45, ans: 15, auto: [24, 3], text: 'elle avance tout et exploite 15 ans ; vous touchez 45 % du revenu' },
};
/** Un village érigé en ville par des colons, sans attendre qu'il grandisse seul. */
export const ERIGE = { or: 1500, colons: 150, mois: 12, pop: 150 }, COLV = 100;   // COLV : colons pour ouvrir un village
export const ENCADRE = { base: 2, ville: 2, urb: 1 };   // villages fondés qu'une province peut tenir : d'office, par ville, par niveau urbain
export const PROSP = { or: 60, mois: 3 };
const rural = (s) => s.kind !== 'ville' && s.kind !== 'pont' && s.kind !== 'mer';
const SOUS = new Set(['mine', 'saline', 'perles']);
/** Tirage fixe d'un lieu, le même d'une partie à l'autre pour une même graine. */
const des = (s, seed, n) => { let h = 2166136261 ^ (seed * 131 + n * 7919); for (const c of s.sol || s.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 13), 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

export const valeur = {
  // ---------- sols ----------
  climatDe(s) { if (s._cli) return s._cli; let T = 0; for (let m = 0; m < 12; m++) T += weatherOfSite(s, m).T / 12; const w = weatherOfSite(s, 0); return (s._cli = { T, ar: w.ar, alt: w.alt, lat: s.lat, lon: s.lon }); },
  /** Fertilité de 0 (pauvre) à 3 (très bonne). */
  fertilite(s) {
    if (s._fert != null) return s._fert; const c = this.climatDe(s), eau = !!(s.neuf ? s._riv : s.rv || this.riverOf(s.index));
    const v = 44 + (eau ? 18 : 0) - c.ar * (eau ? 18 : 48) - 2.4 * Math.max(0, c.alt - 5) - (c.T < 3 ? 25 : c.T < 9 ? 10 : 0) + (TERROIR[this.regions[s.region]?.name] || 0) + 26 * (des(s, 1, 1) - 0.5);
    return (s._fert = Math.min(3, (v < 26 ? 0 : v < 46 ? 1 : v < 64 ? 2 : 3) + (s.dig ? 1 : 0)));
  },
  estMine(s) { return SOUS.has(s.kind) && RESOURCES[s.res] && !['canne', 'dattes'].includes(s.res); },
  genreSol(s) { return this.estMine(s) ? 'mine' : s.kind === 'foret' ? 'bois' : 'sol'; },
  /** Les produits que cette terre peut donner : la culture du pays, puis deux cultures de vente. */
  cultures(s) {
    if (!rural(s)) return s.res ? [s.res] : []; if (this.estMine(s)) return s.gis?.c ? [s.gis.r] : []; if (s.kind === 'foret') return [s.resource || s.res].filter(Boolean);
    if (s._cult && s._cultE === this.eraNow()) return s._cult; const c = { ...this.climatDe(s), an: this.year }, L = [vivrier(s)], or = s.resource, w = CULTURES_SOL.filter(([r, f]) => r !== L[0] && f(c)).map(([r, , a], k) => [r, a * (0.4 + des(s, 3, k))]).sort((a, b) => b[1] - a[1]).map(([r]) => r);
    if (or && !L.includes(or) && !(RESOURCES[or].minEra > this.eraNow()) && !SANS_FIN.has(or)) L.push(or); for (const r of w) if (L.length < 3 && !L.includes(r)) L.push(r); s._cultE = this.eraNow(); return (s._cult = L);
  },
  eraNow() { const y = this.year; return y < 1605 ? 1 : y < 1700 ? 2 : y < 1800 ? 3 : y < 1870 ? 4 : 5; },
  /** Le niveau que la terre permet ; l'eau en ajoute un. */
  resMax(s) { if (this.regle < 2) return 5; if (!rural(s)) return s.res && RESOURCES[s.res].cat >= 2 ? 5 : 3; if (this.estMine(s)) return s.gis?.n ?? 3; if (s.kind === 'foret') return 4; return Math.min(5, FERT[this.fertilite(s)].max + (s.irr || s.canal || s.eau ? 1 : 0)); },
  /** Ce que rend un niveau d'exploitation : fertilité, filon qui s'épuise. */
  rendement(s) { if (this.regle < 2 || !s.res) return 1; if (!rural(s)) return 1; if (this.estMine(s)) return s.gis && s.gis.q <= 0 && !SANS_FIN.has(s.res) ? 0.25 : 1; if (s.kind === 'foret') return 1; return FERT[this.fertilite(s)].k; },
  /** Part du revenu qui revient à la couronne. */
  partCouronne(s) { const g = s.reg; return g && g.fin > this.t ? MODES[g.m].part : 1; },
  etapeNom(s, lv = s.lv.res) { return ETAPES[this.genreSol(s)][lv]; },

  // ---------- départ ----------
  /** Au début, la campagne est presque vide : seules les exploitations célèbres travaillent, avec ce que les siècles passés ont déjà ouvert. */
  friches() {
    for (const s of this.sites) {
      if (s.kind === 'pont' || s.kind === 'mer') continue;
      if (!rural(s)) { if (s.lv.res > 0) s.lv.res = Math.min(s.lv.res, s.res && RESOURCES[s.res].cat >= 2 ? 2 : 1); continue; }
      const cel = CELEBRES.has(s.id);
      if (this.estMine(s) || SOUS.has(s.kind)) { if (!cel && s.kind === 'mine') { const L = GISEMENTS(s.lat, s.lon), d = des(s, this.seed, 4); s.res = L[d < 0.45 ? 0 : d < 0.7 ? 1 : d < 0.87 ? 2 : 3]; } if (s.kind === 'perles') s.res = 'perles'; const n = cel ? 4 : 2 + Math.floor(des(s, this.seed, 5) * 4); s.gis = { r: s.res, n: Math.min(5, n), q: Math.round((cel ? 1100 : 500 + 700 * des(s, this.seed, 6))), c: cel || s.kind !== 'mine' ? 1 : 0 }; }
      else if (!cel && s.kind !== 'foret' && s.res && !RESOURCES[s.res].food && !this.cultures(s).includes(s.res)) s.res = this.cultures(s)[0];
      const ouvert = s.owner && (cel || (des(s, this.seed, 7) < DEJA[this.era] * (0.6 + 0.3 * this.fertilite(s)) && (!s.gis || (s.gis.c = 1))));
      if (ouvert) s.lv.res = Math.min(this.resMax(s), Math.max(1, Math.min(2, s.lv.res))); else { s.lv.res = 0; s.fri = 1; s.pop = Math.round(60 + 160 * des(s, this.seed, 8)); s.food = Math.round(s.pop / 30); s.reserve = 0; }
    }
  },
  friche(s) { return !!s.fri && !(s.lv.res > 0); },
  /** Tant que personne n'y travaille et qu'on n'y a rien trouvé, une terre vierge reste hors des cartes. */
  cachee(s) { return this.vierge(s) && !s.mv && !s.garrison?.length && !(s.gis?.su && s.owner && s.owner === this.player); },
  /** Les chemins qui ne servent qu'à la campagne vide : on ne les dessine pas. Restent ceux qui, à travers elle, mènent d'un lieu habité à un autre, au plus court. */
  cheminsVides() {
    const k = `${this.version}|${this.roads.length}|${this.sites.length}`; if (this._imp?.k === k && this._imp.R === this.roads) return this._imp.v; const S = this.sites, H = S.map((s) => this.cachee(s)), V = new Map(), cote = (a, b, r, d) => { if (!V.has(a)) V.set(a, []); V.get(a).push([b, r, d]); }, tout = [], pere = S.map((_, i) => i), chef = (i) => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; };
    for (const r of this.roads) if (r.kind === 'land') { if (!H[r.a] && !H[r.b]) { pere[chef(r.a)] = chef(r.b); continue; } const d = Math.hypot((S[r.a].lat - S[r.b].lat) * 111, (S[r.a].lon - S[r.b].lon) * 111 * Math.cos(S[r.a].lat * Math.PI / 180)); tout.push([r, d]); cote(r.a, r.b, r, d); cote(r.b, r.a, r, d); }
    // chaque terre vierge se rattache au lieu habité le plus proche par les chemins
    const D = new Map(), de = new Map(), par = new Map(), F = []; for (const i of V.keys()) if (!H[i]) { D.set(i, 0); de.set(i, i); F.push([0, i]); }
    while (F.length) { let m = 0; for (let i = 1; i < F.length; i++) if (F[i][0] < F[m][0]) m = i; const [d, i] = F[m]; F[m] = F[F.length - 1]; F.pop(); if (d > D.get(i)) continue; for (const [j, r, l] of V.get(i)) if (H[j] && d + l < (D.get(j) ?? 1e9)) { D.set(j, d + l); de.set(j, de.get(i)); par.set(j, [i, r]); F.push([d + l, j]); } }
    // là où deux de ces voisinages se touchent passe un chemin entre deux lieux ; on garde les courts, et les longs s'il n'y en a pas d'autre
    const P = new Map(); for (const [r, l] of tout) { const x = de.get(r.a), y = de.get(r.b); if (x == null || y == null || x === y) continue; const c = x < y ? `${x}|${y}` : `${y}|${x}`, d = D.get(r.a) + D.get(r.b) + l; if (d < (P.get(c)?.d ?? 1e9)) P.set(c, { d, r, x, y }); }
    const garde = new Set(); for (const e of [...P.values()].sort((a, b) => a.d - b.d)) { const x = chef(e.x), y = chef(e.y); if (x === y && e.d > 300) continue; pere[x] = y; garde.add(e.r); for (let i of [e.r.a, e.r.b]) while (par.has(i)) { const [j, r] = par.get(i); garde.add(r); i = j; } }
    const v = new Set(); for (const [r] of tout) if (!garde.has(r) && (this.roadAt(r.a, r.b)?.l ?? 1) < 2) v.add(r); this._imp = { k, v, R: this.roads }; return v;
  },
  /** La terre vierge du royaume la plus proche de ce point, à portée d'un village (25 km). */
  terrePres(lat, lon, pid = this.player) {
    let b = null, d = 25; for (const s of this.sites) if (s.owner === pid && this.cachee(s)) { const q = Math.hypot((s.lat - lat) * 111, (s.lon - lon) * 111 * Math.cos(lat * Math.PI / 180)); if (q < d) { d = q; b = s; } } return b;
  },
  /** Rien n'y est bâti : ce n'est pas encore un lieu habité, et les cartes ne le montrent pas comme tel. */
  vierge(s) { return this.regle >= 2 && !!s.fri && !(s.lv.res > 0 || s.lv.urb > 0 || s.lv.def > 0 || s.lv.rel > 0 || s.lv.port > 0); },

  // ---------- accès ----------
  /** À combien de mois de route de sa ville la plus proche se trouve chaque lieu ; par terre et par eau, chez soi ou en terre libre. */
  accesMap() {
    if (this._acc?.t === this.t && this._acc.v === this._ov && this._acc.n === this.sites.length) return this._acc; const S = this.sites, n = S.length, D = new Float64Array(n).fill(Infinity), de = new Int32Array(n).fill(-1), H = new Heap();
    for (const s of S) if (s.owner && s.kind === 'ville' && !s.siege) { D[s.index] = 0; de[s.index] = s.index; H.push(0, s.index); }
    while (H.size) { const [d, u] = H.pop(); if (d > D[u] || d > 3000) continue; const o = S[de[u]].owner; for (const e of this.adj[u]) { const t = S[e.to]; if (e.kind === 'ocean' || (t.kind !== 'mer' && t.owner && t.owner !== o)) continue; const k = d + (e.kind === 'land' ? this.pasTerre(u, e) : e.km * 0.6 + (S[u].kind === 'mer' ? 0 : 60)); if (k < D[e.to]) { D[e.to] = k; de[e.to] = de[u]; H.push(k, e.to); } } }
    return (this._acc = { t: this.t, v: this._ov, n, D, de });
  },
  accesMois(s) { return s.neuf ? s._am : s._am0 != null ? s._am0 : this.accesMap().D[s.index] / PAS; },
  villeProche(s) { const i = this.accesMap().de[s.index]; return i >= 0 ? this.sites[i] : null; },

  // ---------- ouvrir une terre ----------
  /** La confrérie prête à exploiter ici : présente dans la province ou tout près, et bien disposée. */
  confrerieIci(s, pid) {
    let b = null, v = 0; for (const k in NETS) { if (this.netBanned(k, pid) || this.netPol(k, pid) === 'taxe' || this.netOp(k, pid) < 0) continue; const d = this.netNear(k, s.neuf ? s.route.de : s.index); if (d > 12) continue; const x = (this.netOp(k, pid) + 20) * (NETS[k].res.includes(s.res) ? 1.8 : 1) / (4 + d); if (x > v) { v = x; b = k; } } return b;
  },
  prospPlan(i, pid = this.player) {
    const s = this.lieuOu(i), P = { cost: Math.round(PROSP.or * (1 + this.accesMois(s) / 3) / 10) * 10 + (s.route?.cost || 0), mois: PROSP.mois + (s.route?.mois || 0) }, no = (reason) => ({ ...P, ok: false, reason }); if (s.neuf && this.villagesNon(s.region, pid)) return no(this.villagesNon(s.region, pid)); if (s.neuf) return this.polities[pid].gold < P.cost ? no(`Or insuffisant (${P.cost})`) : { ...P, ok: true }; if (!s?.gis || s.owner !== pid) return no('Impossible ici'); if (s.gis.c) return no('Gisement déjà connu'); if (s.mv) return no('Recherches en cours'); if (this.polities[pid].gold < P.cost) return no(`Or insuffisant (${P.cost})`); return { ...P, ok: true };
  },
  prospecter(i, pid = this.player) { const P = this.prospPlan(i, pid); if (!P.ok) return P; this.polities[pid].gold -= P.cost; this.sites[i].mv = { m: 'prosp', left: P.mois }; this.emit(false); return P; },
  /** Dix lieux au plus : un petit royaume ouvre ses terres un cinquième moins cher. */
  petit(pid) { if (this._ptF?.pid === pid) return this._ptF.v; let n = 0; for (const s of this.sites) if (s.owner === pid && !s.car && !this.cachee(s)) n++; return n <= 10; },
  /** Les villages fondés dans une province, et ce que ses villes peuvent en administrer : deux pour commencer, puis deux par ville et un par niveau urbain. Un village devenu ville libère sa place. */
  villagesProv(r, pid = this.player) {
    let n = 0, v = 0, u = 0; for (const s of this.sites) if (s.region === r && s.owner === pid) { if (s.kind === 'ville') { v++; u += s.lv.urb; } else if (s.foundee && rural(s)) n++; }
    const max = ENCADRE.base + ENCADRE.ville * v + ENCADRE.urb * u; return { n, max, villes: v, plein: n >= max };
  },
  villagesNon(r, pid) { const V = this.villagesProv(r, pid); return V.plein ? `${this.regions[r].name} a déjà ${V.n} villages fondés pour ${V.max} places : agrandissez ses villes ou fondez-en une` : ''; },
  /** Coût, durée et risque pour mettre en valeur, selon la façon choisie. */
  valeurPlan(i, m, res = null, pid = this.player) {
    const s = this.lieuOu(i), M = MODES[m], a = this.accesMois(s), loin = Math.min(a, 8), rude = this.harsh(s) ? 1.4 : 1, P = { m, res: res || s.res, acces: a, cost: Math.round(M.or * (1 + loin / 3) * rude / 10) * 10 + (s.route?.cost || 0), mois: Math.round(M.mois * (1 + loin / 5) * rude) + (s.route?.mois || 0), risque: Math.round(100 * clamp(0.04 * (a - 2) * rude * (m === 'mil' ? 0.4 : 1), 0, 0.6)) }, no = (reason) => ({ ...P, ok: false, reason });
    this.traitPlan(s, P); if (this.petit(pid)) { const r = s?.route?.cost || 0; P.cost = Math.round((P.cost - r) * 0.8 / 10) * 10 + r; }   // un petit pays connaît chaque vallée
    if (!s || s.owner !== pid || !rural(s)) return no('Il faut une terre à vous'); if (s.neuf) { const x = this.villagesNon(s.region, pid); if (x) return no(x); } if (s.lv.res > 0) return no('Déjà en valeur'); if (s.mv) return no('Travaux en cours'); if (s.siege) return no('Lieu assiégé');
    if (s.gis && !s.gis.c) return no('Il faut d’abord chercher un gisement'); if (!(a < (m === 'mil' ? 14 : 8))) return no('Trop loin de vos villes : aucun convoi n’y arrive'); if (!this.cultures(s).includes(P.res)) return no('Cette terre ne le permet pas');
    if (m === 'conf') { P.k = this.confrerieIci(s, pid); if (!P.k) return no('Aucune confrérie amie dans les environs'); if (RESOURCES[P.res].food) return no('Les confréries ne financent que ce qui se vend au loin'); }
    if (m === 'col' && (this.polities[pid].col || 0) < COLV) return no(`Il faut ${COLV} colons volontaires (${Math.floor(this.polities[pid].col || 0)} pour l’instant)`);
    if (m === 'mil' && (this.polities[pid].col || 0) < 200 && (s.neuf ? [] : this.garrisonUnits(s)).filter((u) => u.cls !== 'ship').length < 2) return no('Il faut 200 colons volontaires ou 2 unités en garnison ici');
    if (m === 'pion' && this.fertilite(s) < 1 && !s.gis && s.kind !== 'foret') return no('Terre trop pauvre pour attirer des pionniers'); if (this.polities[pid].gold < P.cost) return no(`Or insuffisant (${P.cost})`); return { ...P, ok: true };
  },
  mettreEnValeur(i, m, res = null, pid = this.player) { const P = this.valeurPlan(i, m, res, pid); if (!P.ok) return P; const s = this.sites[i]; this.polities[pid].gold -= P.cost; const siens = m === 'col' || (m === 'mil' && (this.polities[pid].col || 0) >= 200) ? this.cultOf(pid) : undefined; if (m === 'col') { this.polities[pid].col -= COLV; this.addPeople(s, siens, COLV); } if (m === 'mil') { const p = this.polities[pid]; if ((p.col || 0) >= 200) { p.col -= 200; this.addPeople(s, this.cultOf(pid), 200); } else for (const u of this.garrisonUnits(s).filter((u) => u.cls !== 'ship').sort((x, y) => x.men - y.men).slice(0, 2)) { this.addPeople(s, u.cult, u.men); this.removeUnit(u.id); } } s.mv = { m, res: P.res, left: P.mois, k: P.k || undefined, by: pid, r: P.risque, c: siens }; this.emit(false); return P; },
  /** Changer de culture : une saison perdue. */
  changerPlan(i, res, pid = this.player) { const s = this.sites[i], c = 40 + 40 * (s?.lv.res || 0), no = (reason) => ({ ok: false, reason, cost: c }); if (!s || s.owner !== pid || !rural(s) || s.gis || s.kind === 'foret' || s.lv.res < 1) return no('Impossible ici'); if (s.res === res) return no('Déjà cultivé'); if (!this.cultures(s).includes(res)) return no('Cette terre ne le permet pas'); if (s.reg?.fin > this.t && s.reg.m === 'conf') return no('La confrérie décide jusqu’à la fin du bail'); if (s.mv) return no('Travaux en cours'); return this.polities[pid].gold < c ? no(`Or insuffisant (${c})`) : { ok: true, cost: c }; },
  changerCulture(i, res, pid = this.player) { const P = this.changerPlan(i, res, pid); if (!P.ok) return P; this.polities[pid].gold -= P.cost; const s = this.sites[i]; s.mv = { m: 'cult', res, left: 6, lv: s.lv.res }; this.recompute(); this.emit(false); return P; },

  // ---------- mois ----------
  valeurMois(notes) {
    if (this.regle < 2) return; const S = this.sites, me = this.player, dit = (s, type, text) => { if (s.owner === me) notes.push({ type, site: s.index, text }); };
    for (const s of S) {
      if (!rural(s)) continue; const g = s.gis;
      if (s.mv) {
        const w = s.mv; if (!s.owner || (w.by && w.by !== s.owner)) { s.mv = null; continue; } if (s.siege || this.cutBy(s)) continue;
        if (--w.left > 0) continue; s.mv = null;
        if (w.m === 'ville') { const n = s.name; this.enVille(s); s.lv.urb = 1; if (s.owner) this.addPeople(s, w.c, ERIGE.colons); s.content = Math.max(s.content, 60); this.dirty = true; dit(s, 'gov', `${n} est devenu une ville${s.name !== n ? ` : ${s.name}` : ''}, vos colons y ouvrent leurs boutiques`); continue; }
        if (w.m === 'prosp' && g.vide) { this.rienTrouve(s); dit(s, 'gold', `${s.name} : pas de gisement ici, mais la terre reste à cultiver`); continue; }
        if (w.m === 'prosp') { g.c = 1; g.su = 1; dit(s, 'build', `${s.name} : on a trouvé ${RESOURCES[g.r].name.toLowerCase()}, un gisement ${['', '', 'modeste', 'correct', 'riche', 'exceptionnel'][g.n]}`); continue; }
        if (w.m === 'cult') { s.res = w.res; s.resX = w.res; dit(s, 'build', `${s.name} : premières récoltes (${RESOURCES[w.res].name.toLowerCase()})`); this.dirty = true; continue; }
        if (this.rand() * 100 < w.r) { dit(s, 'revolt', `${s.name} : l’installation a échoué, trop loin de tout ravitaillement${w.c ? ' ; la moitié des colons est revenue' : ''}`); if (w.c) this.polities[s.owner].col = (this.polities[s.owner].col || 0) + (w.m === 'mil' ? 100 : COLV / 2); continue; }
        if (w.c && w.c !== s.culture) { s.culture = w.c; this._near = {}; }
        s.res = w.res; s.resX = w.res; s.lv.res = 1; s.fri = 0; if (w.m === 'mil') { s.slots = Math.max(2, s.slots); if (!s.lv.def) s.lv.def = 1; } else s.pop += 180 + 60 * this.fertilite(s); s.content = Math.max(s.content, 55); s.reg = { m: w.m, k: w.k, t: this.t, fin: MODES[w.m].ans ? this.t + 12 * MODES[w.m].ans : 0 }; this.dirty = true; this._ov++;
        if (w.k) this.shiftOp(w.k, s.owner, 3); dit(s, 'build', `${s.name} : ${s.gis ? 'la mine est ouverte' : 'les premiers champs sont cultivés'} (${RESOURCES[s.res].name.toLowerCase()})`); continue;
      }
      if (!(s.lv.res > 0)) continue;
      const r = s.reg; if (r?.fin && r.fin === this.t) { dit(s, 'gold', r.m === 'mil' ? `${s.name} : les soldats-colons sont devenus des villageois, plus de solde à payer` : r.m === 'pion' ? `${s.name} : les pionniers paient désormais l’impôt` : `${s.name} : le bail de la confrérie (${NETS[r.k]?.name || ''}) s’achève, tout le revenu vous revient`); }
      if (r?.m === 'mil' && r.fin > this.t) { if (this.polities[s.owner]?.unpaid > 0) { r.late = (r.late || 0) + 1; if (r.late === 3) dit(s, 'revolt', `${s.name} : les soldats-colons réclament leur solde`); if (r.late >= 8) { s.lv.res = 0; s.fri = 1; s.reg = null; s.pop = Math.round(s.pop * 0.5); dit(s, 'revolt', `${s.name} : la colonie militaire est abandonnée, faute de solde`); this.dirty = true; continue; } } else r.late = 0; }
      if (r?.fin > this.t) { const A = MODES[r.m].auto; if ((this.t - r.t) % A[0] === A[0] - 1 && s.lv.res < Math.min(A[1], this.resMax(s)) && s.content >= 40 && !s.siege) { s.lv.res++; dit(s, 'build', `${s.name} s’agrandit : ${this.etapeNom(s).toLowerCase()}`); this.dirty = true; } }
      if (g && !SANS_FIN.has(s.res) && g.q > 0) { const a = g.q; g.q = Math.max(0, g.q - s.lv.res); if (a > 150 && g.q <= 150) dit(s, 'gold', `${s.name} : le filon s’amincit, il s’épuisera dans quelques années`); if (!g.q) dit(s, 'gold', `${s.name} : le filon est épuisé, la mine ne rend presque plus rien`); }
      if (this.t % 12 === s.index % 12) this.devenirVille(s, notes);
    }
    for (const [pid, p] of Object.entries(this.polities)) if (p.alive) { if (p.ai) { this.aiValeur(pid, p); this.aiAtelier(pid, p); this.aiEau(pid, p); } else this.vocationMois(pid, p, notes); }
  },
  /** Les étapes d'une implantation : camp, village, bourg, ville. */
  stade(s) { if (s.kind === 'ville') return 3; return !(s.lv.res > 0) ? -1 : s.pop < 500 || s.lv.res < 2 ? 0 : s.pop < 900 || s.lv.res < 3 ? 1 : 2; },
  soldeCol(s) { return s.reg?.m === 'mil' && s.reg.fin > this.t ? MODES.mil.solde : 0; },
  /** Ce qui manque encore pour qu'une exploitation devienne une ville. */
  villeManque(s) { const L = []; if (s.lv.res < 3) L.push('exploitation de niveau 3'); if (s.pop < 1200) L.push(`1 200 habitants (${s.pop})`); if (this.accesMois(s) > (s.reg?.m === 'mil' ? 4 : 1.5)) L.push('une route plus rapide vers vos villes'); if (s.foodNet < 0) L.push('de quoi manger'); if (s.content < 45) L.push('des habitants plus contents'); return L; },
  devenirVille(s, notes) { if (!rural(s) || !s.owner || s.siege || this.villeManque(s).length) return false; const n = s.name; this.enVille(s); s.lv.urb = 1; s.content = Math.min(100, s.content + 5); this.dirty = true; if (s.owner === this.player) notes?.push({ type: 'gov', site: s.index, text: `${n} est devenu une ville${s.name !== n ? ` : ${s.name}` : ''}` }); return true; },
  /** Ériger un village en ville : des colons s'y installent, sans attendre qu'il grandisse seul. */
  erigerPlan(i, pid = this.player) {
    const s = this.sites[i], P = { cost: ERIGE.or, colons: ERIGE.colons, mois: ERIGE.mois }, no = (reason) => ({ ...P, ok: false, reason }), c = Math.floor(this.polities[pid].col || 0);
    if (this.regle < 2 || !s || s.owner !== pid || !rural(s) || !(s.lv.res > 0)) return no('Il faut un village à vous'); if (s.siege || this.cutBy(s)) return no('Village assiégé ou coupé du royaume'); if (s.mv) return no('Travaux en cours');
    if (s.pop < ERIGE.pop) return no(`Il faut ${ERIGE.pop} habitants (${s.pop})`); if (this.accesMois(s) > 4) return no('Trop loin de vos villes : améliorez la route'); if (c < ERIGE.colons) return no(`Il faut ${ERIGE.colons} colons volontaires (${c} pour l’instant)`);
    return this.polities[pid].gold < P.cost ? no(`Or insuffisant (${P.cost})`) : { ...P, ok: true };
  },
  eriger(i, pid = this.player) { const P = this.erigerPlan(i, pid); if (!P.ok) return P; const p = this.polities[pid]; p.gold -= P.cost; p.col -= P.colons; this.sites[i].mv = { m: 'ville', left: P.mois, by: pid, c: this.cultOf(pid) }; this.emit(false); return P; },
  /** Change le lieu en ville ; sert aussi à la relecture d'une sauvegarde. */
  enVille(s) { s.promu = 1; s.kind0 = s.kind0 || s.kind; s.kind = 'ville'; s.slots = Math.max(3, s.slots); s.name = s.name.replace(/^(Ferme|Mine|Mines|Plantation|Plantations|Forêt|Forêts|Saline|Salines) (de la |de l’|de l'|des |du |de |d’|d')/, '').replace(/^./, (c) => c.toUpperCase()); if (!s.qs) { this.seedQuarters(s); } this._near = {}; this._ov++; this._acc = null; },

  // ---------- vocation d'une province ----------
  /** La terre qui répond le mieux à une vocation : [lieu, produit], produit vide s'il faut d'abord chercher un gisement. */
  meilleureTerre(pid, L, voc) {
    let b = null, v = 0; const have = this.nat[pid]?._have;
    for (const s of L) {
      const a = 1 + 0.6 * this.accesMois(s); if (s.gis && !s.gis.c) { const x = (voc === 'extraire' ? 4 : voc ? 0.2 : 1.2) / a; if (x > v) { v = x; b = [s, null]; } continue; }
      for (const r of this.cultures(s)) { const R = RESOURCES[r], base = R.food ? { nourrir: 6, peupler: 4, exporter: 0.3, extraire: 0.2 }[voc] ?? 1 : R.cat * this.prixDe(s.region, r) * ({ nourrir: 0.3, peupler: 0.8, extraire: s.gis || s.kind === 'foret' ? 3 : 0.3 }[voc] ?? 1), x = base * (0.5 + this.rendement({ ...s, res: r })) * (have?.has(r) ? 1 : 1.4) / a; if (x > v) { v = x; b = [s, r]; } }
    } return b;
  },
  vocationDe(r, pid = this.player) { return this.polities[pid].voc?.[r] || null; },
  setVocation(r, o, pid = this.player) { const V = (this.polities[pid].voc ||= {}); if (!o) delete V[r]; else V[r] = { but: 'exporter', m: 'pion', ...V[r], ...o }; this.emit(false); },
  /** Les provinces qui ont une vocation avancent seules, une terre à la fois, sans jamais vider le trésor. */
  vocationMois(pid, p, notes) {
    const pleines = [];
    for (const r in p.voc || {}) {
      const V = p.voc[r], T = this.sites.filter((s) => s.owner === pid && s.region === Number(r) && rural(s)), nc = T.filter((s) => s.mv).length; if (nc >= (p.gold > 2500 ? 3 : p.gold > 1200 ? 2 : 1) || p.gold < 500) continue; const L = T.filter((s) => !(s.lv.res > 0) && !s.mv && !s.siege && this.accesMois(s) < 5), b = this.meilleureTerre(pid, L, V.but); if (!b) { if (V.neuf === 0) continue; const E = this.villagesProv(Number(r), pid); if (E.plein) { if (!V.max) { V.max = 1; pleines.push(this.regions[r].name); } continue; } delete V.max; this.fonderAuto(pid, p, Number(r), V, notes); continue; } const [s, res] = b;
      if (!res) { this.prospecter(s.index, pid); continue; } for (const m of V.m === 'col' ? ['col'] : [V.m, ...['pion', 'conf', 'etat', 'mil'].filter((x) => x !== V.m)]) if (this.mettreEnValeur(s.index, m, res, pid).ok) { notes.push({ type: 'build', site: s.index, text: `${this.regions[r].name} : ouverture de ${s.name} par ${MODES[m].nom.toLowerCase()} (${RESOURCES[res].name.toLowerCase()})` }); break; }
    }
    if (pleines.length && pid === this.player) notes.push({ type: 'gov', text: `${pleines.join(', ')} : plus de nouveaux villages, les villes n’en administrent pas davantage. Agrandissez-les ou fondez-en une` });
  },
  /** Plus de terre en réserve : la province fonde de nouveaux villages, au bord de l'eau si elle peut. Après dix recherches vaines, elle se dit pleine. */
  fonderAuto(pid, p, r, V, notes) {
    if (V.m === 'col' && (p.col || 0) < COLV) return; if (V.plein && this.t - V.plein < 24) return; const C = this.sites.filter((s) => s.owner === pid && s.region === r && s.kind !== 'pont' && s.kind !== 'mer' && !s.siege && !this.cachee(s)); if (!C.length) return; let L = [];
    for (let n = 0; n < 14; n++) { const s = C[Math.floor(this.rand() * C.length)], a = this.rand() * 6.283, d = 0.25 + 0.55 * this.rand(), t = this.terreLibre(s.lat + d * Math.sin(a), s.lon + d * Math.cos(a), pid); if (!t.non && t.region === r && t.route.cost < 150 && this.accesMois(t) < 5 && (this.fertilite(t) >= 1 || V.but === 'extraire')) L.push(t); }
    if (!L.length) { V.vide = (V.vide || 0) + 1; if (V.vide >= 10) { V.vide = 0; V.plein = this.t; if (pid === this.player) notes.push({ type: 'gov', text: `${this.regions[r].name} : plus de bonne place pour un nouveau village` }); } return; } V.vide = 0; V.plein = 0;
    if (L.some((t) => t._riv)) L = L.filter((t) => t._riv); const rude = V.but === 'extraire' && L.find((t) => this.isRough(t)); let R = null;
    if (rude) R = this.ouvrirIci(rude.lat, rude.lon, 'prosp', null, pid); else { const b = this.meilleureTerre(pid, L, V.but); if (b) for (const m of V.m === 'col' ? ['col'] : [V.m, ...['pion', 'conf', 'etat'].filter((x) => x !== V.m)]) { R = this.ouvrirIci(b[0].lat, b[0].lon, m, b[1], pid); if (R.ok) break; } }
    if (R?.ok && pid === this.player) notes.push({ type: 'build', site: R.i, text: `${this.regions[r].name} : un nouveau village se fonde, ${R.nom}` });
  },
  /** L'ouvrage qui rapporterait le plus à une province, en une phrase et un geste. */
  conseilProvince(r, pid = this.player) {
    const T = this.sites.filter((s) => s.owner === pid && s.region === r && s.kind !== 'pont'), M = this.marcheTxt(r), L = T.filter((s) => rural(s) && !(s.lv.res > 0) && !s.mv && this.accesMois(s) < 5), out = [];
    const loin = T.filter((s) => s.lv.res > 0 && this.accesMois(s) > 1.5).sort((a, b) => this.accesMois(b) - this.accesMois(a))[0]; if (loin) out.push({ i: loin.index, text: `Une meilleure route vers ${loin.name} (${this.accesMois(loin).toFixed(1).replace('.', ',')} mois de sa ville)` });
    const food = T.reduce((a, s) => a + s.foodNet, 0), b = this.meilleureTerre(pid, L, food < 0 ? 'nourrir' : null); if (b) out.unshift(this.cachee(b[0]) ? { i: b[0].index, terre: b[1] || 1, P: b[1] ? this.valeurPlan(b[0].index, 'etat', b[1], pid) : this.prospPlan(b[0].index, pid), text: b[1] ? `Ouvrir une terre : ${RESOURCES[b[1]].name.toLowerCase()}` : 'Chercher un gisement dans la campagne' } : { i: b[0].index, text: b[1] ? `Ouvrir ${b[0].name} (${RESOURCES[b[1]].name.toLowerCase()})` : `Chercher un gisement à ${b[0].name}` });
    return { ...M, libres: L.length, idees: out };
  },

  // ---------- ordinateur ----------
  /** Une terre à la fois, celle qui manque le plus au royaume : du grain s'il a faim, sinon ce qui se vend le mieux. */
  aiValeur(pid, p) {
    this.aiVillage(pid, p);
    if (p.gold < 90) return; let L = this.sites.filter((s) => s.owner === pid && rural(s) && !(s.lv.res > 0) && !s.mv && !s.siege && this.accesMois(s) < 4); if (!L.length || this.rand() > Math.max(this.petit(pid) ? 0.03 : 0.008, Math.min(0.25, 0.0045 * L.length * (p.gold > 2500 ? 1.6 : p.gold > 700 ? 1 : 0.6)))) return; if (L.length > 12) { const k = Math.floor(this.rand() * L.length); L = [...L.slice(k), ...L.slice(0, k)].slice(0, 12); }
    const b = this.meilleureTerre(pid, L, (p.foodNet || 0) < 0 ? 'nourrir' : null); if (!b) return; const [s, r] = b; if (!r) return this.prospecter(s.index, pid); const h = this.rand(); for (const m of this.cultOf(pid) === 'eu' && (p.col || 0) >= 300 && p.gold > 400 ? ['col', 'etat', 'conf'] : p.gold > 700 && (this.harsh(s) || this.accesMois(s) > 2.5) ? ['mil', 'etat', 'conf'] : p.gold > 700 && h < 0.45 ? ['etat', 'conf', 'pion'] : h < 0.75 ? ['conf', 'pion', 'etat'] : ['pion', 'conf', 'etat']) if (this.mettreEnValeur(s.index, m, r, pid).ok) return;
  },
};
/** Ce qui reste d'une marchandise après tant de « km de piste ». */
export const reste = (res, tm) => Math.max(0.3, (1 - PERTE[FAMILLE[res] || 'vivres']) ** (tm / PAS));
