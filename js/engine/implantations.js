// Peupler le pays : défricher de nouvelles terres autour d'une ville, ou fonder une ville de toutes pièces.
import { project, unproject } from '../geo.js';
import { RIVERS } from '../data/relief.js';
import { isLandAt } from '../terrain.js';
import { KM } from './util.js';
import { pointsRoute, routeNeuve } from '../traces.js';
import { lacPres, merKm, surLaRive } from '../lacs.js';
import { NATIONS, LOCAUX, peupleLieu } from '../data/noms_villes.js';

const TRACE = new WeakMap();   // les fleuves, en coordonnées de la carte
export const DEFR = { max: 3, or: [300, 600, 1200], colons: [100, 200, 300], mois: [6, 9, 12], vivres: 4, place: 1500 };
export const VILLE = { or: 5000, colons: 200, mois: 24, pres: 25, hab: 600, routes: 200 };
/** La cité fluviale : un comptoir de bateliers au bord de l'eau, sans colons, avec son embarcadère. */
/** Le simple embarcadère : un ponton là où une route croise l'eau. Pas une ville, un lieu de passage comme un pont. */
export const BAC = { or: 150, mois: 3, pres: 8 };
export const CITE = { or: 800, mois: 6, hab: 300, pres: 20, rive: 20 };
/** Une route neuve entre deux de ses lieux qui n'en avaient pas. */
export const LIEN = { or: 200, kmMois: 40 };
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return 6371 * Math.hypot(x, y); };
/** La mer, et non un lac, touche-t-elle ce point ? */
const bordMer = (lat, lon) => Array.from({ length: 8 }, (_, k) => k * Math.PI / 4).some((a) => { const la = lat + 0.11 * Math.sin(a), lo = lon + 0.11 * Math.cos(a); return !isLandAt(la, lo) && !lacPres(la, lo, 12); }) && merKm(lat, lon, 40) < 30;   // ni la Caspienne ni un grand lac

export const implantations = {
  /**
   * Le nom que recevra la ville : toujours le même pour un même emplacement, jamais un nom déjà pris. o.fluv : cité fluviale, bâtie par les gens du pays ; sinon des colons, qui donnent un nom de chez eux.
   * o.style : 'pays' ou 'colons' pour forcer ; o.k : le k-ième nom suivant.
   */
  nomVille(lat, lon, cote, pid = this.player, o = {}) {
    const pays = o.style ? o.style === 'pays' : !!o.fluv, eau = !!o.fluv, pris = new Set(['Bahir Dar', 'Jaipur', 'Udaipur', 'Nagpur', 'Kanpur', 'Jodhpur', 'Rampur', 'Allahabad', 'Faisalabad', ...this.sites.map((s) => s.name), ...(this.fondations || []).map((f) => f.nom)]), lieu = (s) => peupleLieu(this.regions[s.region]?.name, s.lat, s.lon), cap = this.sites[this.capitalOf(pid)]; let rive = 0;
    const h = Math.abs(Math.round(lat * 1000) * 31 + Math.round(lon * 1000) * 17), E = !pays && (NATIONS[pid] || (this.cultOf(pid) === 'eu' ? NATIONS.gb : null)); let L;
    if (E) L = eau || cote ? [...E[1], ...E[0]] : E[0];
    else {
      const ici = { lat, lon }, v = this.sites.filter((s) => s.kind !== 'mer').reduce((a, s) => (km(ici, s) < km(ici, a) ? s : a)), P = LOCAUX[pays || !cap ? peupleLieu(this.regions[v.region]?.name, lat, lon) : lieu(cap)], fins = (eau && P[2]) || (cote && P[3]) || P[1]; L = []; rive = eau && P[2] ? P[0].length * P[2].length : 0;
      for (const f of [...fins, ...(eau || cote ? P[1] : [])]) for (const d of P[0]) L.push(/[ -]$/.test(d) ? d + f : d + (d.endsWith(f[0]) && /[aeiou]/.test(f[0]) ? f.slice(1) : f));
    }
    // chaque emplacement parcourt la liste à sa façon : deux villes voisines n'ont pas des noms voisins
    const n = L.length; let pas = 7 + (h % 23); const pgcd = (a, b) => (b ? pgcd(b, a % b) : a); while (pgcd(pas, n) !== 1) pas++; let reste = o.k || 0;
    const ordre = Array.from({ length: n }, (_, k) => (h + k * pas) % n).sort((a, b) => (a >= rive) - (b >= rive));   // au bord d'un fleuve, les noms de rivière d'abord
    for (const k of ordre) if (!pris.has(L[k]) && reste-- <= 0) return L[k];
    if (o.k) return this.nomVille(lat, lon, cote, pid, { ...o, k: 0 }); return `${L[h % n]} ${E ? 'II' : 'Nau'}`;
  },
  renommerVille(i, nom) {
    const s = this.sites[i], n = String(nom || '').replace(/[<>&"]/g, '').trim().slice(0, 30), d = this.fondees?.find((q) => q.id === s?.id);
    if (!n || !d || s.owner !== this.player) return false; s.name = d.name = n; this.emit(); return true;
  },

  // ---------- défrichements ----------
  /** Terres arrosées : au bord d'un fleuve ou d'un canal, les défrichements rendent bien plus. */
  arrose(s) { return !!(s.canal || s.eau || s.rv || (s.neuf ? s._riv : this.riverOf(s.index) && !(this.auLac(s.index) && lacPres(s.lat, s.lon)?.l.sale))); },
  defrVivres(s) { return (s.defr || 0) * DEFR.vivres * (this.arrose(s) ? 2 : 1); },
  defrPlace(s) { return (s.defr || 0) * DEFR.place * (this.arrose(s) ? 1.5 : 1); },
  defrPlan(i, pid = this.player) {
    const s = this.sites[i], n = s?.defr || 0, p = this.polities[pid];
    if (!s || s.owner !== pid || s.kind !== 'ville') return { ok: false, reason: 'Il faut une ville à vous' };
    if (n >= DEFR.max) return { ok: false, reason: 'Toutes les terres sont mises en valeur' };
    const P = { niveau: n + 1, cost: DEFR.or[n], colons: DEFR.colons[n], months: DEFR.mois[n] }, no = (reason) => ({ ...P, ok: false, reason });
    if (s.defrR > 0) return no(`Travaux en cours : ${s.defrR} mois`);
    if (s.siege) return no('Ville assiégée');
    if ((p.col || 0) < P.colons) return no(`Il faut ${P.colons} colons (${Math.floor(p.col || 0)} volontaires pour l’instant)`);
    if (p.gold < P.cost) return no(`Or insuffisant (${P.cost})`);
    return { ...P, ok: true };
  },
  defricher(i, pid = this.player) {
    const P = this.defrPlan(i, pid); if (!P.ok) return P;
    const p = this.polities[pid], s = this.sites[i]; p.gold -= P.cost; p.col -= P.colons; s.defrR = P.months; this.emit(); return P;
  },

  // ---------- fondations ----------
  fondPlan(lat, lon, pid = this.player) {
    const ici = { lat, lon }, p = this.polities[pid], P = { lat, lon, cost: VILLE.or, colons: VILLE.colons, months: VILLE.mois }, no = (reason) => ({ ...P, ok: false, reason });
    if (lacPres(lat, lon, 1)?.dans) return no('C’est un lac'); if (!isLandAt(lat, lon) && !lacPres(lat, lon, 8)) return no('C’est la mer');
    const L = this.sites.filter((s) => s.kind !== 'mer' && !this.cachee(s)).map((s) => [km(ici, s), s]).sort((a, b) => a[0] - b[0]);
    if (L.some(([d, s]) => d < (s.car ? 8 : VILLE.pres)) || (this.fondations || []).some((f) => km(ici, f) < VILLE.pres)) return no(`Trop près d’un autre lieu (${VILLE.pres} km au moins)`);
    if (L[0][1].owner && L[0][1].owner !== pid) return no('Vous n’êtes pas chez vous ici');
    const mere = L.find(([, s]) => s.owner === pid && s.kind === 'ville'); if (!mere) return no('Il vous faut une ville d’où partent les colons');
    P.mere = mere[1].index; if (!this.raccords(lat, lon, pid).length) return no('Aucun chemin possible vers un de vos lieux');
    P.cote = bordMer(lat, lon);
    if ((p.col || 0) < P.colons) return no(`Il faut ${P.colons} colons (${Math.floor(p.col || 0)} volontaires pour l’instant)`);
    if (p.gold < P.cost) return no(`Or insuffisant (${P.cost})`);
    return { ...P, ok: true };
  },
  /** Une cité fluviale près de (lat, lon) : on la pose sur le cours navigable le plus proche. */
  citePlan(lat, lon, pid = this.player, doigt = CITE.rive, bac = null) {
    const p = this.polities[pid], loin = bac ? BAC.pres : CITE.pres, P = { lat, lon, cost: bac ? BAC.or : CITE.or, colons: 0, months: bac ? BAC.mois : CITE.mois, fluv: true }, no = (reason) => ({ ...P, ok: false, reason });
    const R = this.riverNet(); let best = null, v = doigt;
    for (let n = 0; n < R.P.length; n++) { if (R.lac.has(n) || Math.abs(R.P[n][0] - lat) > doigt / 60) continue; const d = km({ lat, lon }, { lat: R.P[n][0], lon: R.P[n][1] }); if (d < v) { v = d; best = n; } }
    const lac = lacPres(lat, lon, doigt), au = lac && (lac.dans || lac.d < v);   // au bord d'un lac, on bâtit sur la rive la plus proche, même en montagne
    if (best == null && !au) return no('Touchez un fleuve navigable ou un lac (en bleu foncé)');
    if (au) [P.lat, P.lon] = surLaRive(lac); else { const [la, lo] = R.P[best]; if (isLandAt(la, lo) && !this.isRough({ lat: la, lon: lo })) { P.lat = la; P.lon = lo; } }
    const ici = { lat: P.lat, lon: P.lon }; P.fleuve = au ? lac.l.nom : R.noms[best];
    if (!au && !isLandAt(P.lat, P.lon)) return no('C’est la mer');
    if (!au && this.isRough(ici)) return no('Trop escarpé pour des barges');
    const L = this.sites.filter((s) => s.kind !== 'mer' && !this.cachee(s)).map((s) => [km(ici, s), s]).sort((a, b) => a[0] - b[0]);
    if (L.some(([d, s]) => d < (s.car ? Math.min(8, loin) : loin)) || (this.fondations || []).some((f) => km(ici, f) < loin)) return no(`Trop près d’un autre lieu (${loin} km au moins)`);
    if (L[0][1].owner && L[0][1].owner !== pid) return no('Vous n’êtes pas chez vous ici');
    const mere = L.find(([, s]) => s.owner === pid && s.kind !== 'pont'); if (!mere) return no('Il vous faut au moins un lieu à vous');
    P.mere = mere[1].index;
    P.cote = bordMer(P.lat, P.lon);
    if (p.gold < P.cost) return no(`Or insuffisant (${P.cost})`);
    return { ...P, ok: true };
  },
  /** « Embarcadère de Gondar » : du nom du lieu le plus proche. */
  nomBac(lat, lon, bac = [], pris = []) {
    const L = (bac?.length ? bac.map((i) => this.sites[i]) : this.sites.filter((s) => s.kind === 'ville')).sort((a, b) => km({ lat, lon }, a) - km({ lat, lon }, b)), court = L[0].name.replace(/^(Pont|Passage|Gué|Embarcadère) d(e |u |’)/, ''), base = `Embarcadère ${/^[AEIOUYÉÈÊÂÎÔH]/i.test(court) ? 'd’' : 'de '}${court}`, tous = new Set([...this.sites.map((s) => s.name), ...(this.fondations || []).map((f) => f.nom), ...pris]); let n = base; for (let k = 2; tous.has(n); k++) n = `${base} ${['', '', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][k] || k}`; return n;
  },
  /** Où vos routes croisent ce cours d'eau, là où aucun lieu à vous n'a déjà les pieds dans l'eau : [{ lat, lon, bac: [a, b], mere, eau }]. À appeler dans le monde où l'eau est navigable. */
  croisements(nom, pid = this.player, max = 8) {
    const S = this.sites, R = this.riverNet(), vide = this.regle >= 2 ? this.cheminsVides() : new Set(), neufs = new Set((this.liens || []).map((l) => `${Math.min(l.a, l.b)}|${Math.max(l.a, l.b)}`)), au = S.filter((s) => this.aMoi(s, pid) && this.riverOf(s.index)), C = [];
    for (const r of this.roads) {
      if (r.kind !== 'land' || vide.has(r) || neufs.has(`${Math.min(r.a, r.b)}|${Math.max(r.a, r.b)}`)) continue; const a = S[r.a], b = S[r.b]; if (a.kind === 'mer' || b.kind === 'mer' || !(this.aMoi(a, pid) || this.aMoi(b, pid))) continue;
      for (const p of this.passages(r.a, r.b)) { if (nom && p.nom !== nom) continue; if (au.some((s) => km(s, p) < 15)) continue; const P = this.sansCompter(() => this.citePlan(p.lat, p.lon, pid, 12, [r.a, r.b]), pid)[0]; if (P.ok) C.push({ lat: P.lat, lon: P.lon, bac: [r.a, r.b], mere: P.mere, eau: P.fleuve, v: (this.fluxAt?.(r.a)?.length || 0) + 5 - Math.min(a.tier || 4, b.tier || 4) }); }
    }
    const G = []; for (const c of C.sort((x, y) => y.v - x.v)) if (G.length < max && !G.some((x) => km(x, c) < 25)) G.push(c); return G;
  },
  fonderCite(lat, lon, nom, pid = this.player, bac = null) {
    const P = this.citePlan(lat, lon, pid, CITE.rive, bac); if (!P.ok) return P;
    if (bac) { const n = nom || this.nomBac(P.lat, P.lon, bac); this.polities[pid].gold -= P.cost; (this.fondations ||= []).push({ lat: P.lat, lon: P.lon, nom: n, owner: pid, mere: P.mere, cote: false, reste: P.months, fluv: true, bac }); this.emit(); return { ...P, nom: n }; }
    const n = String(nom || '').replace(/[<>&"]/g, '').trim().slice(0, 30) || this.nomVille(P.lat, P.lon, P.cote, pid, { fluv: true });
    this.polities[pid].gold -= P.cost;
    (this.fondations ||= []).push({ lat: P.lat, lon: P.lon, nom: n, owner: pid, mere: P.mere, cote: P.cote, reste: P.months, fluv: true }); this.emit(); return { ...P, nom: n };
  },
  fonder(lat, lon, nom, pid = this.player) {
    const P = this.fondPlan(lat, lon, pid); if (!P.ok) return P;
    const n = String(nom || '').replace(/[<>&"]/g, '').trim().slice(0, 30) || this.nomVille(lat, lon, P.cote, pid);
    const p = this.polities[pid]; p.gold -= P.cost; p.col -= P.colons; this.eclChoisi(lat, lon, pid);
    (this.fondations ||= []).push({ lat, lon, nom: n, owner: pid, mere: P.mere, cote: P.cote, reste: P.months }); this.emit(); return { ...P, nom: n };
  },
  /** Les travaux avancent tant que la ville d'origine reste à vous et n'est pas assiégée. */
  implantMois(notes) {
    for (const s of this.sites) {
      if (!(s.defrR > 0) || !s.owner || s.siege || --s.defrR > 0) continue;
      const n = s.defr = (s.defr || 0) + 1; this.addPeople(s, this.cultOf(s.owner), DEFR.colons[n - 1]);
      if (s.owner === this.player) notes.push({ type: 'build', site: s.index, text: `Nouvelles terres mises en culture autour de ${s.name}` });
    }
    for (const f of [...(this.fondations || [])]) {
      const m = this.sites[f.mere]; if (m.owner !== f.owner || m.siege || !this.gcFeu(f, f.reste) || --f.reste > 0) continue;
      this.fondations.splice(this.fondations.indexOf(f), 1); const s = this.naissance(f);
      if (f.owner === this.player) notes.push({ type: 'build', site: s.index, text: f.ft ? `${s.name} est achevé : ${f.colle ? 'il ferme la route' : 'il garde le pays alentour'}` : f.bac ? `${s.name} est ouvert : vos barges et vos marchands y chargent` : `La ville de ${s.name} est fondée` });
    }
  },
  /** Les chemins qui relieront une ville neuve : un ou deux, chacun vers la route ou le lieu le plus proche de son côté. */
  cheminsNeufs(lat, lon, pid = this.player) { const R = this.raccords(lat, lon, pid, 2); return R.length > 1 && R[1].km > 3 * R[0].km + 60 ? R.slice(0, 1) : R; },
  /** Les mêmes, en lieux et kilomètres : [[lieu, km]]. */
  arcsNeufs(lat, lon, pid = this.player) { const S = this.sites; return this.cheminsNeufs(lat, lon, pid).flatMap((c) => (c.sur ? c.sur.map((i) => [i, c.km + Math.hypot(S[i].x - c.x, S[i].y - c.y) * KM]) : [[c.i, c.km]])); },
  /** La ville sort de terre : un hameau relié aux chemins voisins. */
  naissance(f) {
    if (f.bac) return this.poserBac(f); if (f.ft) return this.poserFort(f);
    const ici = { lat: f.lat, lon: f.lon }, mere = this.sites[f.mere];
    const R = this.cheminsNeufs(f.lat, f.lon, f.owner), B = this.brancher(R.length ? R : [{ i: f.mere, km: km(ici, mere) }], f.owner);
    const d = { id: `f${(this.fondees || []).length + 1}`, name: f.nom, lat: Math.round(f.lat * 1000) / 1000, lon: Math.round(f.lon * 1000) / 1000, coastal: !!f.cote, ...B.d, ...(f.fluv ? { fluv: 1 } : {}), ...(this.rivePres(f.lat, f.lon) ? { rv: this.rivePres(f.lat, f.lon) } : {}) };
    const s = this.ajouterLieu(d), c = this.cultOf(f.owner); B.finir(s.index);
    s.owner = f.owner; s.pop = VILLE.hab; s.content = 65; s.lv.urb = 1; s.reserve = Math.round(s.pop * 0.15); s.tech = mere.tech;
    s.qs = [{ c, n: VILLE.colons / VILLE.hab, p: 55, m: 65, t: this.t }, { c: s.culture, n: 1 - VILLE.colons / VILLE.hab, p: 50, m: 55, t: this.t }];
    if (s.qs[1].c === c) s.qs = [{ c, n: 1, p: 55, m: 65, t: this.t }];
    if (f.fluv) { s.pop = CITE.hab; s.reserve = Math.round(s.pop * 0.15); s.quai = true; s.qs = [{ c: s.culture, n: 1, p: 50, m: 60, t: this.t }]; }   // des gens du pays, pas de colons
    this.recompute(); return s;
  },
  /** L'embarcadère coupe la route en deux : on passe par lui, avec le même niveau de route de part et d'autre. */
  poserBac(f) {
    const [a, b] = f.bac, coupe = a != null && !!this.roadAt(a, b), P = !coupe && a != null ? this.parPassages(a, b) : null, q = P && P.slice(1).map((v, k) => [P[k], v]).sort((u, v) => this.ecartRoute(u, f) - this.ecartRoute(v, f))[0]; if (q) return this.poserBac({ ...f, bac: q }); const R = coupe ? [] : this.cheminsNeufs(f.lat, f.lon, f.owner), B = R.length && this.brancher(R, f.owner), V = coupe ? [a, b] : B ? B.d.voisins : [f.mere];
    const s = this.ajouterLieu({ id: `f${(this.fondees || []).length + 1}`, kind: 'pont', bac: 1, name: f.nom, lat: Math.round(f.lat * 1000) / 1000, lon: Math.round(f.lon * 1000) / 1000, coastal: false, voisins: V, ...(coupe || B?.d.coupe ? { coupe: 1 } : {}) }), n = s.index;
    s.owner = f.owner; this.marquerBati(s); s.quai = true; s.content = 65; s.building = 'none'; s.tech = this.sites[f.mere].tech;
    if (coupe) this.couperRoute(a, b, n); else B?.finir(n);
    this.voieNeuve?.(n); this.recompute(); return s;
  },
  /** À quelle distance (km) la route [i, j] passe-t-elle de ce point ? */
  ecartRoute([i, j], f) { const a = this.sites[i], b = this.sites[j], [x, y] = project(f.lat, f.lon), dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a.x + dx * t - x, a.y + dy * t - y) * KM; },
  // ---------- routes neuves ----------
  lienPlan(i, j, pid = this.player) {
    const a = this.sites[i], b = this.sites[j], no = (reason) => ({ ok: false, reason });
    if (!a || !b || i === j || a.kind === 'mer' || b.kind === 'mer') return no('Choisissez deux lieux');
    if (!this.aMoi(a, pid) || !this.aMoi(b, pid)) return no('Les deux bouts doivent être à vous');
    if (this.adj[i].some((e) => e.to === j && e.kind === 'land')) return no('Une route les relie déjà');
    if ((this.liens || []).some((l) => l.reste > 0 && ((l.a === i && l.b === j) || (l.a === j && l.b === i)))) return no('Cette route est déjà en chantier');
    if (this.tronconsDe(i, j).length > 1) return no('Une route les relie déjà');
    const D = this.departLien(i, j, pid), A = D || a, B = D ? this.sites[D.vers] : b, d = km(A, B), chez = this.traverse(A, B, pid); if (chez) return no(chez);
    for (let k = 1, n = Math.ceil(d / 15); k < n - 0; k++) if (k > 1 && k < n - 1 && !isLandAt(A.lat + (B.lat - A.lat) * k / n, A.lon + (B.lon - A.lon) * k / n)) return no('Le tracé passe par la mer');
    const rude = this.isRough(A) || this.isRough(B), cost = Math.max(100, Math.round(d * LIEN.or / 100 * (rude ? 2 : 1) / 10) * 10), months = Math.max(2, Math.ceil(d / LIEN.kmMois));
    const P = { km: d, cost, months, rude, ...(D ? { dep: { lat: D.lat, lon: D.lon, x: D.x, y: D.y, nom: D.nom, vers: D.vers } } : {}) };
    if (this.polities[pid].gold < cost) return { ...P, ok: false, reason: `Or insuffisant (${cost})` };
    return { ...P, ok: true };
  },
  relier(i, j, pid = this.player) {
    const p = this.lienPlan(i, j, pid); if (!p.ok) return p; this.prendrePied([i, j], pid);
    this.polities[pid].gold -= p.cost; (this.liens ||= []).push({ a: i, b: j, owner: pid, reste: p.months, ...(p.dep ? { dep: p.dep } : {}) }); this.emit(); return p;
  },
  abandonnerLien(a, b) { const l = (this.liens || []).find((q) => q.a === a && q.b === b && q.reste > 0); if (!l) return false; this.liens.splice(this.liens.indexOf(l), 1); this.emit(); return true; },
  /** Les travaux avancent tant que le bâtisseur tient les deux bouts et qu'aucun n'est assiégé. */
  liensMois(notes) {
    for (const l of this.liens || []) {
      if (!(l.reste > 0) || !this.gcFeu(l, l.reste)) continue; const a = this.sites[l.a], b = this.sites[l.b];
      if (a.owner !== l.owner || b.owner !== l.owner || a.siege || b.siege || --l.reste > 0) continue; this.voieNeuve(l.a, l.b);
      const P = this.ouvrirLien(l);
      if (l.owner === this.player) notes.push({ type: 'build', site: l.a, text: `La route ${a.name} – ${b.name} est ouverte${P.length ? ` ; vous y avez bâti ${P.map((s) => s.name).join(' et ')}` : ''}` });
    }
  },
  /** Les fleuves que coupe une ligne droite entre deux lieux, dans l'ordre : [{ lat, lon }]. Rien tout près des deux bouts : la ville tient déjà le passage. */
  passages(i, j) {
    const a = this.sites[i], b = this.sites[j], o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), A = [a.x, a.y], B = [b.x, b.y], x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y), X = [];
    for (const r of RIVERS) {
      if (!r.name) continue; const P = TRACE.get(r) || (TRACE.set(r, r.pts.map(([la, lo]) => project(la, lo))), TRACE.get(r));
      for (let k = 1; k < P.length; k++) { const c = P[k - 1], d = P[k]; if (Math.max(c[0], d[0]) < x0 || Math.min(c[0], d[0]) > x1 || Math.max(c[1], d[1]) < y0 || Math.min(c[1], d[1]) > y1) continue; const d3 = o(A, B, c), d4 = o(A, B, d); if (o(c, d, A) > 0 === o(c, d, B) > 0 || d3 > 0 === d4 > 0) continue; const t = d3 / (d3 - d4), x = c[0] + (d[0] - c[0]) * t, y = c[1] + (d[1] - c[1]) * t, [lat, lon] = unproject(x, y); X.push({ x, y, lat, lon, nom: r.name, t: Math.hypot(x - a.x, y - a.y) }); }
    }
    const R = []; for (const p of X.sort((u, v) => u.t - v.t)) if (Math.hypot(p.x - a.x, p.y - a.y) * KM > 12 && Math.hypot(p.x - b.x, p.y - b.y) * KM > 12 && !R.some((q) => Math.hypot(p.x - q.x, p.y - q.y) * KM < 20)) R.push(p); return R.slice(0, 4);
  },
  /** Ouvre une route achevée. À chaque fleuve franchi naît un pont, un vrai lieu, à celui qui a bâti la route ; un pont déjà là sert de passage, et lui revient s'il n'avait pas de maître. */
  ouvrirLien(l) {
    const D = l.dep ? this.departLien(l.a, l.b, l.owner) : null; if (D) {   // elle part d'une route : on pose le carrefour, puis on trace la fin
      const n = D.i ?? this.poserCarrefour(D, l.owner), q = { a: n, b: D.vers, owner: l.owner }, neufs = this.ouvrirLien(q), C = [...D.chaine.filter((x) => x !== n), n, ...q.ponts, D.vers], P = D.bord === l.a ? C : C.reverse(); l.ponts = P.slice(1, -1); delete l.dep; return neufs;
    }
    const S0 = this.sites, a = S0[l.a], b = S0[l.b], N = [], neufs = []; let bout = l.a;
    for (const p of this.passages(l.a, l.b)) {
      const la = this.sites.find((s) => s.kind === 'pont' && s.index !== l.a && s.index !== l.b && !N.includes(s.index) && Math.hypot(s.x - p.x, s.y - p.y) * KM < 20); let s = la;
      if (la && la.owner && la.owner !== l.owner) continue;   // le pont d'un autre : la route passe à côté
      if (!la) {
        if (this.sites.some((q) => q.kind !== 'mer' && Math.hypot(q.x - p.x, q.y - p.y) * KM < 8)) continue; const court = (q) => q.name.replace(/^(Pont|Passage|Gué) d(e |u |’)/, ''), [u, v] = Math.hypot(p.x - a.x, p.y - a.y) <= Math.hypot(p.x - b.x, p.y - b.y) ? [a, b] : [b, a], pris = new Set(this.sites.map((q) => q.name)), nom = [`Pont de ${court(u)}`, `Pont de ${court(v)}`, `Pont ${court(u)} – ${court(v)}`].find((q) => !pris.has(q)) || `Pont ${court(u)} – ${court(v)} ${N.length + 2}`;
        s = this.ajouterLieu({ id: `f${(this.fondees || []).length + 1}`, kind: 'pont', tier: Math.min(a.tier || 4, b.tier || 4), name: nom, lat: Math.round(p.lat * 1000) / 1000, lon: Math.round(p.lon * 1000) / 1000, coastal: false, voisins: [bout] }); s.tech = a.tech; s.content = 65; s.building = 'none';
      }
      if (!s.owner && this.polities[l.owner]) s.owner = l.owner; if (!la) this.marquerBati(s, l.owner); this.ajouterRoute(bout, s.index); N.push(s.index); neufs.push(s); bout = s.index;
    }
    l.ponts = N; this.ajouterRoute(bout, l.b); this._ov++; return neufs;
  },
  /** Les tronçons d'une route bâtie en cours de partie, de pont en pont ; [[i, j]] si elle va tout droit, ou n'existe pas. */
  tronconsDe(i, j) { const l = !this.roadAt(i, j) && (this.liens || []).find((x) => x.ponts?.length && !(x.reste > 0) && ((x.a === i && x.b === j) || (x.a === j && x.b === i))), P = l ? [l.a, ...l.ponts, l.b] : !this.roadAt(i, j) && this.parPassages(i, j); if (!P) return [[i, j]]; return P.slice(1).map((v, k) => [P[k], v]); },
  /** Routes ouvertes avant que les ponts ne soient des lieux : on les y pose, avec le niveau de la route, et l'on corrige les trajets en cours. */
  poserPonts() {
    for (const l of this.liens || []) {
      if (l.reste > 0 || l.ponts) continue; const k = Math.min(l.a, l.b) * 4096 + Math.max(l.a, l.b), u = this.roadUp[k]; if (!this.passages(l.a, l.b).length) { l.ponts = []; continue; }
      this.roads = this.roads.filter((r) => !(r.kind === 'land' && ((r.a === l.a && r.b === l.b) || (r.a === l.b && r.b === l.a)))); this.adj = this.adj.map((L, i) => (i === l.a ? L.filter((e) => !(e.kind === 'land' && e.to === l.b)) : i === l.b ? L.filter((e) => !(e.kind === 'land' && e.to === l.a)) : L));
      this.ouvrirLien(l); if (!l.ponts.length) continue; const P = [l.a, ...l.ponts, l.b];
      if (u) { for (let q = 1; q < P.length; q++) this.roadUp[Math.min(P[q - 1], P[q]) * 4096 + Math.max(P[q - 1], P[q])] = { n: u.n || 0, by: u.by, left: u.left || 0, ...(u.gc ? { gc: u.gc, m0: u.m0 } : {}) }; delete this.roadUp[k]; }
      const refaire = (T, de = null) => { for (let q = de == null ? 1 : 0; q < T.length; q++) { const x = q ? T[q - 1] : de, y = T[q]; if (x === l.a && y === l.b) { T.splice(q, 0, ...l.ponts); q += l.ponts.length; } else if (x === l.b && y === l.a) { T.splice(q, 0, ...[...l.ponts].reverse()); q += l.ponts.length; } } };
      for (const p of Object.values(this.polities)) for (const r of p.routes || []) refaire(r.path); for (const v of Object.values(this.voies || {})) if (Array.isArray(v.path)) refaire(v.path); for (const f of this.forces.values()) if (f.route?.length && f.at != null) refaire(f.route, f.edge ? null : f.at);
      this._re = null; this.initRoads();
    }
  },
  ajouterRoute(i, j) {
    if (this.adj[i].some((e) => e.to === j && e.kind === 'land')) return;
    const a = this.sites[i], b = this.sites[j], len = Math.hypot(a.x - b.x, a.y - b.y), r = { a: i, b: j, kind: 'land', len, km: len * KM, path: [[a.lat, a.lon], [b.lat, b.lon]] };
    this.roads = [...this.roads, r]; this.adj = [...this.adj];
    this.adj[i] = [...this.adj[i], { to: j, kind: 'land', len, km: r.km }]; this.adj[j] = [...this.adj[j], { to: i, kind: 'land', len, km: r.km }];
    this._re = null; this.initRoads(); this._near = {}; this.vE = null; this._ov = (this._ov || 0) + 1; this._bd = this._pts = this._tot = this._lc = null;
  },

  /** Ajoute un lieu à la carte en cours de partie (fondation, ou relecture d'une sauvegarde). */
  ajouterLieu(d) {
    const avant = this.sites.length, i = avant, [x, y] = project(d.lat, d.lon);
    const pres = this.sites.filter((s) => s.kind !== 'mer' && s.kind !== 'pont').reduce((a, s) => (km(d, s) < km(d, a) ? s : a));
    const s = {
      id: d.id, name: d.name, lat: d.lat, lon: d.lon, kind: d.kind || 'ville', coastal: !!d.coastal && merKm(d.lat, d.lon, 40) < 30, ...(d.coastal && merKm(d.lat, d.lon, 40) >= 30 ? { clos: 1 } : {}), port: false, spec: null, polity: null, building: d.kind ? 'none' : 'village', tier: d.tier || 4, index: i, x, y, foundee: 1, ...(d.sol ? { sol: d.sol } : {}), ...(d.car ? { car: 1 } : {}), ...(d.ft ? { ft: 1 } : {}), ...(d.rv ? { rv: d.rv } : {}),
      owner: null, culture: pres.culture, resource: null, res: null, slots: d.fluv || d.kind === 'pont' ? 1 : 2, lv: { res: 0, urb: 0, def: 0, rel: 0, port: 0 }, wall: 0,
      pop: 0, content: 60, food: 0, reserve: 0, vets: 0, tech: pres.tech, techPts: 0, queue: [], garrison: [], region: pres.region, conquered: 0, comptoir: null, siege: null, gold: 0, foodNet: 0, order: 0, seenBy: null,
    };
    (this.fondees ||= []).push(d);
    this.sites = [...this.sites, s]; this.byId.set(s.id, s); this.adj = [...this.adj, []];
    if (d.bac) s.bac = 1; let roads = [...this.roads], bris = null;
    if (d.coupe) { bris = this.brisees(d.voisins[0], d.voisins[1], s); const [a, b] = d.voisins, e = this.roadAt(a, b); if (e && d.l0 == null) { d.l0 = e.l0; d.dur = e.rough; const hi = this.roads[e.ri].hi; if (hi != null) d.hi = hi; } const x = (u, v) => (u === a && v === b) || (u === b && v === a); roads = roads.filter((r) => !(r.kind === 'land' && x(r.a, r.b))); for (const u of [a, b]) this.adj[u] = this.adj[u].filter((e) => !(e.kind === 'land' && x(u, e.to))); }
    for (const v of d.voisins) {
      const a = this.sites[v], len = Math.hypot(a.x - x, a.y - y), r = { a: v, b: i, kind: 'land', len, km: len * KM, path: bris?.[v] || [[a.lat, a.lon], [s.lat, s.lon]] };
      if (d.coupe && d.voisins.indexOf(v) < 2 && d.l0 != null) Object.assign(r, { l0: d.l0, dur: d.dur, ...(d.hi != null ? { hi: d.hi } : {}) });   // une moitié de route vaut la route
      roads.push(r); this.adj[v].push({ to: i, kind: 'land', len, km: r.km }); this.adj[i].push({ to: v, kind: 'land', len, km: r.km });
    }
    this.roads = roads; this._re = null; this.initRoads();
    if (this.vis) { const v = new Uint8Array(i + 1); v.set(this.vis); v[i] = 1; this.vis = v; }
    if (this.known) this.known.push(null);
    if (this.terres) { this.terres.base.push(0); this._terresNow = null; }
    this.recalerTrajets(avant, i + 1);
    this._near = {}; this.vE = null; this._ov = (this._ov || 0) + 1; this._bd = this._pts = this._tot = this._lc = this._coast = null; this.eauxChangees();
    return s;
  },
  /** Une route coupée garde son tracé : les deux moitiés, chacune de son bout jusqu'au lieu neuf. */
  brisees(a, b, s) {
    const e = this.roadAt(a, b), r = e && this.roads[e.ri]; if (!r || routeNeuve(r)) return null; const P = pointsRoute(r, this.sites[r.a], this.sites[r.b]); let n = 1, v = Infinity; for (let k = 1; k < P.length; k++) { const [ax, ay] = P[k - 1], dx = P[k][0] - ax, dy = P[k][1] - ay, t = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.y - ay) * dy) / (dx * dx + dy * dy || 1))), e = Math.hypot(ax + dx * t - s.x, ay + dy * t - s.y); if (e < v) { v = e; n = k; } }
    const ll = (L) => [...L.filter(([x, y]) => Math.hypot(x - s.x, y - s.y) * KM > 5).map(([x, y]) => unproject(x, y)), [s.lat, s.lon]]; return { [r.a]: ll(P.slice(0, n)), [r.b]: ll(P.slice(n).reverse()) };
  },
  /** Dans les trajets, « lieu + nombre de lieux » désigne la mer : on décale quand la carte s'agrandit. */
  recalerTrajets(avant, apres) {
    const vus = new Set();
    const voir = (o) => {
      if (!o || typeof o !== 'object' || vus.has(o)) return; vus.add(o);
      if (o instanceof Map) { for (const v of o.values()) voir(v); return; }
      for (const k in o) {
        const v = o[k];
        if (k === 'path' && Array.isArray(v) && typeof v[0] === 'number') { if (!vus.has(v)) { vus.add(v); for (let j = 0; j < v.length; j++) if (v[j] >= avant) v[j] += apres - avant; } } else voir(v);
      }
    };
    for (const o of [this.polities, this.voies, this.forces, this.netInv, this.demands]) voir(o);
  },
};
