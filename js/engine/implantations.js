// Peupler le pays : défricher de nouvelles terres autour d'une ville, ou fonder une ville de toutes pièces.
import { project } from '../geo.js';
import { isLandAt } from '../terrain.js';
import { KM } from './util.js';

export const DEFR = { max: 3, or: [300, 600, 1200], colons: [100, 200, 300], mois: [6, 9, 12], vivres: 4, place: 1500 };
export const VILLE = { or: 5000, colons: 200, mois: 24, pres: 25, loin: 150, hab: 600, routes: 200 };
/** La cité fluviale : un comptoir de bateliers au bord de l'eau, sans colons, avec son embarcadère. */
export const CITE = { or: 800, mois: 6, hab: 300, pres: 20, loin: 250, rive: 20 };
/** Une route neuve entre deux de ses lieux qui n'en avaient pas. */
export const LIEN = { or: 200, kmMois: 40, max: 400 };
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return 6371 * Math.hypot(x, y); };
const terre = (a, b) => [0.2, 0.35, 0.5, 0.65, 0.8].every((t) => isLandAt(a.lat + (b.lat - a.lat) * t, a.lon + (b.lon - a.lon) * t));

// Noms des villes nouvelles : [débuts], [fins], à la mode du peuple fondateur ; « cote » remplace les fins au bord de la mer.
const NOMS = {
  mu: [['Fateh', 'Shah', 'Alam', 'Nur', 'Aziz', 'Daulat', 'Akbar', 'Sultan', 'Murad', 'Salim'], ['abad', 'pur', 'ganj', 'nagar']],
  hi: [['Vijaya', 'Raja', 'Rama', 'Jaya', 'Deva', 'Indra', 'Surya', 'Lakshmi', 'Krishna', 'Shiva'], ['pur', 'nagar', 'garh', 'gram'], ['patnam', 'pattinam']],
  sk: [['Guru ', 'Fateh ', 'Anand ', 'Amrit ', 'Har '], ['garh', 'pur', 'sar', 'kot']],
  pe: [['Nur', 'Shah', 'Aliya', 'Farah', 'Sultan', 'Mehr', 'Khosrow'], ['abad', 'shahr', ' Kala'], ['Bandar Nur', 'Bandar Shah', 'Bandar Mehr', 'Bandar Farah']],
  tr: [['Yeni ', 'Ak ', 'Kara ', 'Altın ', 'Kızıl ', 'Ulu '], ['şehir', 'kent', 'saray', 'hisar']],
  ar: [['Madinat al-', 'Qasr al-', 'Dar al-'], ['Nasr', 'Salam', 'Amal', 'Nur', 'Fath', 'Rahma'], ['Mina al-']],
  af: [['Addis ', 'Debre ', 'Dar '], ['Selam', 'Berhan', 'Alem', 'Sina']],
  zh: [['Xin', 'An', 'Yong', 'Tai', 'Fu', 'Chang', 'Guang', 'He'], ['an', 'ning', 'le', 'ping', 'feng', 'cheng', 'yang'], ['Haian', 'Haiping', 'Haining', 'Haifeng']],
  ja: [['Shin', 'Ima', 'Taka', 'Matsu', 'Fuji', 'Yoshi', 'Naga'], ['mura', 'gawa', 'machi', 'da', 'shiro'], ['hama', 'zaki', 'minato']],
  ko: [['Sin', 'Yeong', 'Gwang', 'Chang', 'An', 'Dong'], ['ju', 'seong', 'cheon', 'won'], ['po', 'jin']],
  bu: [['Aung', 'Shwe', 'Thiri', 'Mingala', 'Yadana'], ['myo', ' Daung', 'bon']],
  ma: [['Kota ', 'Kampung ', 'Tanjung '], ['Jaya', 'Raya', 'Baharu', 'Sentosa', 'Indah', 'Makmur'], ['Bandar ', 'Kuala ']],
  no: [['Khara ', 'Kuku ', 'Sain ', 'Bayan '], ['Balgas', 'Khoto', 'Khüree', 'Uul']],
  eu: [['Saint-Louis', 'Saint-Georges', 'Fort-Royal', 'Nova Goa', 'Sainte-Marie', 'Santa Cruz', 'Nieuw Haarlem', 'Georgetown', 'Port-Louis', 'San Felipe'], [''], ['']],
};

export const implantations = {
  /** Le nom que recevra la ville : toujours le même pour un même emplacement, jamais un nom déjà pris. */
  nomVille(lat, lon, cote, pid = this.player) {
    const N = NOMS[this.cultOf(pid)] || NOMS.mu, A = N[0], B = N[1], pris = new Set([...this.sites.map((s) => s.name), ...(this.fondations || []).map((f) => f.nom)]);
    let h = Math.abs(Math.round(lat * 1000) * 31 + Math.round(lon * 1000) * 17);
    for (let k = 0; k < 400; k++, h += 13) {
      const a = A[h % A.length], fins = cote && N[2] ? N[2] : B, b = fins[Math.floor(h / A.length) % fins.length];
      // au bord de la mer, certaines langues mettent le port en tête (« Bandar », « Mina al- »)
      const port = cote && N[2], nom = port && this.cultOf(pid) === 'pe' ? N[2][h % N[2].length] : port && /[ -]$/.test(N[2][0]) ? N[2][h % N[2].length] + B[Math.floor(h / 7) % B.length] : a + b;
      if (!pris.has(nom)) return nom;
    }
    return `Ville neuve ${(this.fondees || []).length + 1}`;
  },
  renommerVille(i, nom) {
    const s = this.sites[i], n = String(nom || '').replace(/[<>&"]/g, '').trim().slice(0, 30), d = this.fondees?.find((q) => q.id === s?.id);
    if (!n || !d || s.owner !== this.player) return false; s.name = d.name = n; this.emit(); return true;
  },

  // ---------- défrichements ----------
  /** Terres arrosées : au bord d'un fleuve ou d'un canal, les défrichements rendent bien plus. */
  arrose(s) { return !!(s.canal || this.riverOf(s.index)); },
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
    if (!isLandAt(lat, lon)) return no('C’est la mer');
    const L = this.sites.filter((s) => s.kind !== 'mer').map((s) => [km(ici, s), s]).sort((a, b) => a[0] - b[0]);
    if (L[0][0] < VILLE.pres || (this.fondations || []).some((f) => km(ici, f) < VILLE.pres)) return no(`Trop près d’un autre lieu (${VILLE.pres} km au moins)`);
    if (L[0][1].owner && L[0][1].owner !== pid) return no('Vous n’êtes pas chez vous ici');
    const mere = L.find(([d, s]) => d <= VILLE.loin && s.owner === pid && s.kind === 'ville'); if (!mere) return no(`Aucune ville à vous à moins de ${VILLE.loin} km`);
    P.mere = mere[1].index;
    P.cote = Array.from({ length: 8 }, (_, k) => k * Math.PI / 4).some((a) => !isLandAt(lat + 0.11 * Math.sin(a), lon + 0.11 * Math.cos(a)));
    if ((p.col || 0) < P.colons) return no(`Il faut ${P.colons} colons (${Math.floor(p.col || 0)} volontaires pour l’instant)`);
    if (p.gold < P.cost) return no(`Or insuffisant (${P.cost})`);
    return { ...P, ok: true };
  },
  /** Une cité fluviale près de (lat, lon) : on la pose sur le cours navigable le plus proche. */
  citePlan(lat, lon, pid = this.player) {
    const p = this.polities[pid], P = { lat, lon, cost: CITE.or, colons: 0, months: CITE.mois, fluv: true }, no = (reason) => ({ ...P, ok: false, reason });
    const R = this.riverNet(); let best = null, v = CITE.rive;
    for (let n = 0; n < R.P.length; n++) { if (Math.abs(R.P[n][0] - lat) > 0.3) continue; const d = km({ lat, lon }, { lat: R.P[n][0], lon: R.P[n][1] }); if (d < v) { v = d; best = n; } }
    if (best == null) return no('Touchez un fleuve navigable (en bleu foncé)');
    const [la, lo] = R.P[best]; if (isLandAt(la, lo) && !this.isRough({ lat: la, lon: lo })) { P.lat = la; P.lon = lo; }
    const ici = { lat: P.lat, lon: P.lon }; P.fleuve = R.noms[best];
    if (!isLandAt(P.lat, P.lon)) return no('C’est la mer');
    if (this.isRough(ici)) return no('Trop escarpé pour des barges');
    const L = this.sites.filter((s) => s.kind !== 'mer').map((s) => [km(ici, s), s]).sort((a, b) => a[0] - b[0]);
    if (L[0][0] < CITE.pres || (this.fondations || []).some((f) => km(ici, f) < CITE.pres)) return no(`Trop près d’un autre lieu (${CITE.pres} km au moins)`);
    if (L[0][1].owner && L[0][1].owner !== pid) return no('Vous n’êtes pas chez vous ici');
    const mere = L.find(([d, s]) => d <= CITE.loin && s.owner === pid && s.kind === 'ville'); if (!mere) return no(`Aucune ville à vous à moins de ${CITE.loin} km`);
    P.mere = mere[1].index;
    P.cote = Array.from({ length: 8 }, (_, k) => k * Math.PI / 4).some((a) => !isLandAt(P.lat + 0.11 * Math.sin(a), P.lon + 0.11 * Math.cos(a)));
    if (p.gold < P.cost) return no(`Or insuffisant (${P.cost})`);
    return { ...P, ok: true };
  },
  fonderCite(lat, lon, nom, pid = this.player) {
    const P = this.citePlan(lat, lon, pid); if (!P.ok) return P;
    const n = String(nom || '').replace(/[<>&"]/g, '').trim().slice(0, 30) || this.nomVille(P.lat, P.lon, P.cote, pid);
    this.polities[pid].gold -= P.cost;
    (this.fondations ||= []).push({ lat: P.lat, lon: P.lon, nom: n, owner: pid, mere: P.mere, cote: P.cote, reste: P.months, fluv: true }); this.emit(); return { ...P, nom: n };
  },
  fonder(lat, lon, nom, pid = this.player) {
    const P = this.fondPlan(lat, lon, pid); if (!P.ok) return P;
    const n = String(nom || '').replace(/[<>&"]/g, '').trim().slice(0, 30) || this.nomVille(lat, lon, P.cote, pid);
    const p = this.polities[pid]; p.gold -= P.cost; p.col -= P.colons;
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
      if (f.owner === this.player) notes.push({ type: 'build', site: s.index, text: `La ville de ${s.name} est fondée` });
    }
  },
  /** La ville sort de terre : un hameau relié aux chemins voisins. */
  naissance(f) {
    const ici = { lat: f.lat, lon: f.lon }, mere = this.sites[f.mere];
    const V = this.sites.filter((s) => s.kind !== 'mer' && s.index !== f.mere && km(ici, s) <= VILLE.routes && terre(ici, s)).sort((a, b) => km(ici, a) - km(ici, b)).slice(0, 2);
    const d = { id: `f${(this.fondees || []).length + 1}`, name: f.nom, lat: Math.round(f.lat * 1000) / 1000, lon: Math.round(f.lon * 1000) / 1000, coastal: !!f.cote, voisins: [f.mere, ...V.map((s) => s.index)], ...(f.fluv ? { fluv: 1 } : {}) };
    const s = this.ajouterLieu(d), c = this.cultOf(f.owner);
    s.owner = f.owner; s.pop = VILLE.hab; s.content = 65; s.lv.urb = 1; s.reserve = Math.round(s.pop * 0.15); s.tech = mere.tech;
    s.qs = [{ c, n: VILLE.colons / VILLE.hab, p: 55, m: 65, t: this.t }, { c: s.culture, n: 1 - VILLE.colons / VILLE.hab, p: 50, m: 55, t: this.t }];
    if (s.qs[1].c === c) s.qs = [{ c, n: 1, p: 55, m: 65, t: this.t }];
    if (f.fluv) { s.pop = CITE.hab; s.reserve = Math.round(s.pop * 0.15); s.quai = true; s.qs = [{ c: s.culture, n: 1, p: 50, m: 60, t: this.t }]; }   // des gens du pays, pas de colons
    this.recompute(); return s;
  },
  // ---------- routes neuves ----------
  lienPlan(i, j, pid = this.player) {
    const a = this.sites[i], b = this.sites[j], no = (reason) => ({ ok: false, reason });
    if (!a || !b || i === j || a.kind === 'mer' || b.kind === 'mer') return no('Choisissez deux villes');
    if (a.owner !== pid || b.owner !== pid) return no('Les deux villes doivent être à vous');
    if (this.adj[i].some((e) => e.to === j && e.kind === 'land')) return no('Une route les relie déjà');
    if ((this.liens || []).some((l) => (l.a === i && l.b === j) || (l.a === j && l.b === i))) return no('Cette route est déjà en chantier');
    const d = km(a, b); if (d > LIEN.max) return no(`Trop loin : ${Math.round(d)} km (${LIEN.max} au plus)`);
    for (let k = 1, n = Math.ceil(d / 15); k < n - 0; k++) if (k > 1 && k < n - 1 && !isLandAt(a.lat + (b.lat - a.lat) * k / n, a.lon + (b.lon - a.lon) * k / n)) return no('Le tracé passe par la mer');
    const rude = this.isRough(a) || this.isRough(b), cost = Math.max(100, Math.round(d * LIEN.or / 100 * (rude ? 2 : 1) / 10) * 10), months = Math.max(2, Math.ceil(d / LIEN.kmMois));
    const P = { km: d, cost, months, rude };
    if (this.polities[pid].gold < cost) return { ...P, ok: false, reason: `Or insuffisant (${cost})` };
    return { ...P, ok: true };
  },
  relier(i, j, pid = this.player) {
    const p = this.lienPlan(i, j, pid); if (!p.ok) return p;
    this.polities[pid].gold -= p.cost; (this.liens ||= []).push({ a: i, b: j, owner: pid, reste: p.months }); this.emit(); return p;
  },
  abandonnerLien(a, b) { const l = (this.liens || []).find((q) => q.a === a && q.b === b && q.reste > 0); if (!l) return false; this.liens.splice(this.liens.indexOf(l), 1); this.emit(); return true; },
  /** Les travaux avancent tant que le bâtisseur tient les deux bouts et qu'aucun n'est assiégé. */
  liensMois(notes) {
    for (const l of this.liens || []) {
      if (!(l.reste > 0) || !this.gcFeu(l, l.reste)) continue; const a = this.sites[l.a], b = this.sites[l.b];
      if (a.owner !== l.owner || b.owner !== l.owner || a.siege || b.siege || --l.reste > 0) continue; this.voieNeuve(l.a, l.b);
      this.ajouterRoute(l.a, l.b);
      if (l.owner === this.player) notes.push({ type: 'build', site: l.a, text: `La route ${a.name} – ${b.name} est ouverte` });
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
      id: d.id, name: d.name, lat: d.lat, lon: d.lon, kind: 'ville', coastal: d.coastal, port: false, spec: null, polity: null, building: 'village', tier: 4, index: i, x, y, foundee: 1,
      owner: null, culture: pres.culture, resource: null, res: null, slots: d.fluv ? 1 : 2, lv: { res: 0, urb: 0, def: 0, rel: 0, port: 0 }, wall: 0,
      pop: 0, content: 60, food: 0, reserve: 0, vets: 0, tech: pres.tech, techPts: 0, queue: [], garrison: [], region: pres.region, conquered: 0, comptoir: null, siege: null, gold: 0, foodNet: 0, order: 0, seenBy: null,
    };
    (this.fondees ||= []).push(d);
    this.sites = [...this.sites, s]; this.byId.set(s.id, s); this.adj = [...this.adj, []];
    const roads = [...this.roads];
    for (const v of d.voisins) {
      const a = this.sites[v], len = Math.hypot(a.x - x, a.y - y), r = { a: v, b: i, kind: 'land', len, km: len * KM, path: [[a.lat, a.lon], [s.lat, s.lon]] };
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
