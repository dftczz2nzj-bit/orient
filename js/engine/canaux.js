import { NAVIGABLES } from './fleuves.js';
// Les canaux : creuser une voie d'eau entre deux de ses villes pour les barges, ou percer un isthme pour les navires.
import { isLandAt } from '../terrain.js';
import { RIVERS } from '../data/relief.js';
import { project } from '../geo.js';

export const CANAL = { or: 70, kmMois: 25, vitesse: 2.5 };   // aucune limite de longueur
/** Aménager un cours d'eau (draguer, faire sauter les rochers, poser des écluses) pour que les barges y passent. */
export const LIT = { or: 60, kmMois: 40, rive: 22, doigt: 60 };
/** Les grands ouvrages : sans eux, aucun navire ne passe (la liaison par mer n'existe pas). */
export const ISTHMES = {
  suez: { nom: 'Canal de Suez', a: 'suez', b: 'damiette', cout: 150000, mois: 48, tech: 25, km: 170 },
  kra: { nom: 'Canal de l’isthme malais', a: 'kedah', b: 'patani', cout: 100000, mois: 36, tech: 25, km: 150 },
};
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return 6371 * Math.hypot(x, y); };

// le tracé de chaque cours d'eau nommé, découpé en points : de quoi y mesurer une portion
const cours = new Map();
function coursNomme(nom) {
  let C = cours.get(nom); if (C) return C;
  const P = [], adj = [], bouts = [], d = (a, b) => km({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] });
  const lie = (i, j) => { const l = d(P[i], P[j]); adj[i].push([j, l]); adj[j].push([i, l]); };
  const pose = (p) => { adj.push([]); return P.push(p) - 1; };
  for (const r of RIVERS) {
    if (r.name !== nom) continue; let prev = pose(r.pts[0]); bouts.push(prev);
    for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], n = Math.max(1, Math.ceil(d(a, b) / 8)); for (let k = 1; k <= n; k++) { const x = pose([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); lie(prev, x); prev = x; } }
    bouts.push(prev);
  }
  for (const a of bouts) for (const b of bouts) if (a < b && d(P[a], P[b]) < 45) lie(a, b);
  cours.set(nom, C = { P, adj, d }); return C;
}
/** Le même but de travaux : une ville (son numéro) ou un point du fleuve ({ lat, lon }). */
const memeLieu = (a, b) => a === b || (a?.lat != null && b?.lat != null && km(a, b) < 15);
const riverains = new WeakMap();
// le plus court chemin le long d'un cours, du point a au point b : { pts, km }
function chemin(C, a, b) {
  const dist = new Map([[a, 0]]), prev = new Map(), F = [a];
  while (F.length) { const u = F.shift(); for (const [n, l] of C.adj[u]) { const x = dist.get(u) + l; if (x < (dist.get(n) ?? Infinity) - 0.001) { dist.set(n, x); prev.set(n, u); F.push(n); } } }
  if (!dist.has(b)) return null;
  const line = [b]; while (line[0] !== a) line.unshift(prev.get(line[0]));
  return { pts: line.map((n) => [Math.round(C.P[n][0] * 1000) / 1000, Math.round(C.P[n][1] * 1000) / 1000]), km: dist.get(b) };
}
const pres = (C, s, v) => { let best = -1; C.P.forEach((p, n) => { const x = km(s, { lat: p[0], lon: p[1] }); if (x < v) { v = x; best = n; } }); return best; };
// l'aval d'un cours : celui de ses bouts qui touche un fleuve navigable, à défaut la mer
function aval(C, nom, sites) {
  if (C.aval != null) return C.aval;
  const bouts = C.P.map((_, n) => n).filter((n) => C.adj[n].length === 1), eaux = RIVERS.filter((r) => r.name !== nom && NAVIGABLES.has(r.name)).flatMap((r) => r.pts.map(([lat, lon]) => ({ lat, lon }))).concat(sites.filter((s) => s.coastal));
  let best = bouts[0] ?? 0, v = Infinity;
  for (const n of bouts) { const q = { lat: C.P[n][0], lon: C.P[n][1] }; for (const e of eaux) { if (Math.abs(e.lat - q.lat) > 4) continue; const x = km(q, e); if (x < v) { v = x; best = n; } } }
  return (C.aval = best);
}

export const canaux = {
  /** Les cours d'eau, navigables ou non, qui passent près de ce lieu. */
  coursDe(i) {
    const s = this.sites[i]; let L = riverains.get(s); if (L) return L;
    const noms = new Set();
    for (const r of RIVERS) { if (!r.name || noms.has(r.name)) continue; for (let k = 0; k < r.pts.length; k++) { const a = r.pts[k], b = r.pts[k + 1] || a, n = Math.max(1, Math.ceil(km({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) / 10)); if (Math.abs(a[0] - s.lat) > 3) continue; let pres = false; for (let j = 0; j <= n && !pres; j++) pres = km(s, { lat: a[0] + (b[0] - a[0]) * j / n, lon: a[1] + (b[1] - a[1]) * j / n }) < LIT.rive; if (pres) { noms.add(r.name); break; } } }
    riverains.set(s, L = [...noms]); return L;
  },
  /** La portion d'un cours d'eau entre deux lieux : { pts, km }, ou null. */
  portion(nom, i, j) {
    const C = coursNomme(nom), bout = (s) => { let best = -1, v = LIT.rive; C.P.forEach((p, n) => { const x = km(s, { lat: p[0], lon: p[1] }); if (x < v) { v = x; best = n; } }); return best; };
    const a = bout(this.sites[i]), b = bout(this.sites[j]); if (a < 0 || b < 0 || a === b) return null;
    return chemin(C, a, b);
  },
  /** Le cours d'eau pas encore navigable le plus proche du point touché : { nom } ou { nom, deja }. */
  fleuveA(lat, lon) {
    let nom = null, v = LIT.doigt;
    for (const r of RIVERS) { if (!r.name) continue; for (let k = 1; k < r.pts.length; k++) { const a = r.pts[k - 1], b = r.pts[k]; if (Math.min(a[0], b[0]) > lat + 1 || Math.max(a[0], b[0]) < lat - 1) continue; const n = Math.max(1, Math.ceil(km({ lat: a[0], lon: a[1] }, { lat: b[0], lon: b[1] }) / 10)); for (let j = 0; j <= n; j++) { const x = km({ lat, lon }, { lat: a[0] + (b[0] - a[0]) * j / n, lon: a[1] + (b[1] - a[1]) * j / n }); if (x < v) { v = x; nom = r.name; } } } }
    return nom && { nom, deja: NAVIGABLES.has(nom) || (this.canaux_ || []).some((c) => c.brins && c.lit === nom && c.vers == null) };
  },
  /** Les villes du cours où l'on peut arrêter les travaux, d'aval en amont. */
  arretsDe(nom) {
    const C = coursNomme(nom); if (!C.P.length) return [];
    const bas = aval(C, nom, this.sites);
    return this.sites.filter((s) => (s.kind === 'ville' || (s.kind !== 'mer' && !this.isRough(s))) && this.coursDe(s.index).includes(nom)).map((s) => { const n = pres(C, s, LIT.rive), c = n < 0 ? null : chemin(C, bas, n); return c && { i: s.index, km: c.km }; }).filter((x) => x && x.km > 40).sort((a, b) => a.km - b.km).map((x) => x.i);
  },
  /** Rendre navigable tout un fleuve, ou de son aval jusqu'à la ville « vers ». */
  fleuvePlan(nom, vers = null, pid = this.player) {
    const no = (reason) => ({ ok: false, reason }), C = coursNomme(nom);
    if (!C.P.length || NAVIGABLES.has(nom)) return no('Déjà navigable');
    if ((this.canaux_ || []).some((c) => c.brins && c.lit === nom && (c.vers == null || memeLieu(c.vers, vers)))) return no('Ces travaux sont déjà lancés');
    let brins;
    if (vers == null) brins = RIVERS.filter((r) => r.name === nom).map((r) => r.pts);
    else { const n = pres(C, vers.lat != null ? vers : this.sites[vers], LIT.rive), c = n < 0 ? null : chemin(C, aval(C, nom, this.sites), n); if (!c) return no('Cette ville n’est pas sur ce fleuve'); brins = [c.pts]; }
    let long = 0, prix = 0, rude = false, mere = null, v = Infinity;
    const villes = this.sites.filter((s) => s.kind !== 'mer' && s.owner === pid);
    for (const P of brins) for (let k = 0; k < P.length; k++) {
      const a = { lat: P[k][0], lon: P[k][1] };
      for (const s of villes) { if (Math.abs(s.lat - a.lat) * 111 > v) continue; const x = km(a, s); if (x < v) { v = x; mere = s.index; } }
      if (!k) continue;
      const b = { lat: P[k - 1][0], lon: P[k - 1][1] }, l = km(a, b), dur = this.isRough({ lat: (a.lat + b.lat) / 2, lon: (a.lon + b.lon) / 2 });
      long += l; prix += l * LIT.or * (dur ? 2 : 1); rude ||= dur;
    }
    const P = { nom, vers, brins, km: long, cost: Math.max(100, Math.round(prix / 100) * 100), months: Math.max(1, Math.ceil(long / LIT.kmMois)), rude, mere };
    if (mere == null) return { ...P, ok: false, reason: 'Il vous faut au moins un lieu à vous' };
    if (this.polities[pid].gold < P.cost) return { ...P, ok: false, reason: `Or insuffisant (${P.cost})` };
    return { ...P, ok: true };
  },
  amenagerFleuve(nom, vers = null, pid = this.player) {
    const p = this.fleuvePlan(nom, vers, pid); if (!p.ok) return p;
    this.polities[pid].gold -= p.cost; (this.canaux_ ||= []).push({ owner: pid, reste: p.months, mois: p.months, lit: nom, brins: p.brins, vers, mere: p.mere }); this.emit(); return p;
  },
  abandonnerFleuve(nom, pid = this.player) { const c = (this.canaux_ || []).find((q) => q.brins && q.lit === nom && q.owner === pid && q.reste > 0); if (!c) return false; this.canaux_.splice(this.canaux_.indexOf(c), 1); this.emit(); return true; },
  /** Tous les tracés d'un ouvrage (un fleuve entier a plusieurs brins). */
  tracesCanal(c) { return c.brins ? c.brins.map((B) => B.map(([la, lo]) => project(la, lo))) : [this.traceCanal(c)]; },
  /** Peut-on rendre le fleuve navigable de i à j ? */
  litPlan(i, j, pid = this.player) {
    const a = this.sites[i], b = this.sites[j], no = (reason) => ({ ok: false, reason });
    if (!a || !b || i === j || [a, b].some((s) => s.kind === 'mer')) return no('Choisissez deux lieux');
    if (!this.aMoi(a, pid) || !this.aMoi(b, pid)) return no('Les deux bouts doivent être à vous');
    let best = null; for (const nom of this.coursDe(i)) { if (!this.coursDe(j).includes(nom)) continue; const p = this.portion(nom, i, j); if (p && (!best || p.km < best.km)) best = { ...p, nom }; }
    if (!best) return no('Aucun cours d’eau ne relie ces deux villes');
    if (this.canauxDe(i).some((c) => c.a === j || c.b === j)) return no('Des travaux les relient déjà');
    if (this.riverFrom(i).has(j)) return no('Les barges y passent déjà');
    const rude = this.isRough(a) || this.isRough(b), cost = Math.max(100, Math.round(best.km * LIT.or * (rude ? 2 : 1) / 100) * 100), months = Math.max(1, Math.ceil(best.km / LIT.kmMois));
    const P = { nom: best.nom, pts: best.pts, km: best.km, cost, months, rude };
    if (this.polities[pid].gold < cost) return { ...P, ok: false, reason: `Or insuffisant (${cost})` };
    return { ...P, ok: true };
  },
  amenager(i, j, pid = this.player) {
    const p = this.litPlan(i, j, pid); if (!p.ok) return p; this.prendrePied([i, j], pid);
    this.polities[pid].gold -= p.cost; (this.canaux_ ||= []).push({ a: i, b: j, owner: pid, reste: p.months, mois: p.months, lit: p.nom, pts: p.pts }); this.emit(); return p;
  },
  /** Le tracé d'un ouvrage sur la carte, en coordonnées du monde. */
  traceCanal(c) { const a = this.sites[c.a], b = this.sites[c.b]; return c.pts ? [[a.x, a.y], ...c.pts.map(([la, lo]) => project(la, lo)), [b.x, b.y]] : [[a.x, a.y], [b.x, b.y]]; },
  canauxDe(i) { return (this.canaux_ || []).filter((c) => c.a === i || c.b === i || c.mere === i); },
  nomCanal(c) { return c.brins ? `Aménagement ${c.lit} (${c.vers == null ? 'tout le fleuve' : `jusqu’à ${c.vers.lat != null ? c.vers.nom || 'la cité' : this.sites[c.vers].name}`})` : c.grand ? ISTHMES[c.grand].nom : c.lit ? `Aménagement ${c.lit} (${this.sites[c.a].name} – ${this.sites[c.b].name})` : `Canal ${this.sites[c.a].name} – ${this.sites[c.b].name}`; },
  /** Peut-on relier ces deux villes ? { ok, reason, km, cost, months } */
  canalPlan(i, j, pid = this.player, sec = false) {   // sec : le terrain seul compte, l'eau viendra d'un autre ouvrage
    const a = this.sites[i], b = this.sites[j], no = (reason) => ({ ok: false, reason });
    if (!a || !b || i === j || [a, b].some((s) => s.kind === 'mer')) return no('Choisissez deux lieux');
    if (!this.aMoi(a, pid) || !this.aMoi(b, pid)) return no('Les deux bouts doivent être à vous');
    if (!sec && ![i, j].some((x) => this.riverOf(x) || this.sites[x].lv.port > 0)) return no('Un des bouts doit toucher un fleuve ou un port');
    if (this.canauxDe(i).some((c) => c.a === j || c.b === j)) return no('Ce canal existe déjà');
    const P = this.canalTerrain(a, b); if (!P.ok) return P; const chez = this.traverse(a, b, pid); if (chez) return no(chez); const { km: d, cost, months } = P;
    if (this.polities[pid].gold < cost) return { ok: false, reason: `Or insuffisant (${cost})`, km: d, cost, months };
    return { ok: true, km: d, cost, months };
  },
  /** Un long tracé ne coupe pas les terres d'un autre sans son accord (le même que pour les routes) : la raison, ou null. */
  traverse(a, b, pid = this.player) {
    const d = km(a, b), n = Math.ceil(d / 25), N = {}; if (d < 300) return null;
    const P = this.sites.filter((s) => s.owner && s.kind === 'ville' && s.lat > Math.min(a.lat, b.lat) - 2 && s.lat < Math.max(a.lat, b.lat) + 2 && s.lon > Math.min(a.lon, b.lon) - 2 && s.lon < Math.max(a.lon, b.lon) + 2);
    for (let k = 1; k < n; k++) { const q = { lat: a.lat + (b.lat - a.lat) * k / n, lon: a.lon + (b.lon - a.lon) * k / n }; let o = null, v = 120; for (const s of P) { if (Math.abs(s.lat - q.lat) * 111 > v) continue; const x = km(s, q); if (x < v) { v = x; o = s.owner; } } if (o && o !== pid) N[o] = (N[o] || 0) + 1; }
    for (const o in N) if (N[o] >= 3) { const w = this.voieAccord(pid, o); if (w) return `Le tracé coupe les terres de ${this.polityName(o)} : ${w}`; } return null;
  },
  /** Le terrain permet-il un canal entre ces deux points ? */
  canalTerrain(a, b) {
    const no = (reason) => ({ ok: false, reason }), d = km(a, b);
    const n = Math.max(1, Math.ceil(d / 15));
    for (let k = 0; k <= n; k++) {
      const lat = a.lat + (b.lat - a.lat) * k / n, lon = a.lon + (b.lon - a.lon) * k / n;
      if (this.isRough({ lat, lon })) return no('La montagne barre le tracé');
      if (k > 1 && k < n - 1 && !isLandAt(lat, lon)) return no('Le tracé passe par la mer');
    }
    return { ok: true, km: d, cost: Math.round(d * CANAL.or / 100) * 100, months: Math.max(1, Math.ceil(d / CANAL.kmMois)) };
  },
  creuser(i, j, pid = this.player) {
    const p = this.canalPlan(i, j, pid); if (!p.ok) return p; this.prendrePied([i, j], pid);
    this.polities[pid].gold -= p.cost; (this.canaux_ ||= []).push({ a: i, b: j, owner: pid, reste: p.months, mois: p.months }); this.emit(); return p;
  },
  isthmePlan(k, pid = this.player) {
    const G = ISTHMES[k], a = this.byId.get(G.a), b = this.byId.get(G.b), no = (reason) => ({ ok: false, reason, cost: G.cout, months: G.mois });
    if ((this.canaux_ || []).some((c) => c.grand === k)) return no('Déjà entrepris');
    if (a.owner !== pid || b.owner !== pid) return no(`Il faut tenir ${a.name} et ${b.name}`);
    const t = Math.max(a.tech, b.tech); if (t < G.tech) return no(`Technologie ${G.tech} requise à ${a.name} ou ${b.name} (${Math.floor(t)})`);
    if (this.polities[pid].gold < G.cout) return no(`Or insuffisant (${G.cout})`);
    return { ok: true, cost: G.cout, months: G.mois };
  },
  percer(k, pid = this.player) {
    const p = this.isthmePlan(k, pid); if (!p.ok) return p;
    const G = ISTHMES[k]; this.polities[pid].gold -= G.cout;
    (this.canaux_ ||= []).push({ a: this.byId.get(G.a).index, b: this.byId.get(G.b).index, owner: pid, grand: k, reste: G.mois, mois: G.mois }); this.emit(); return p;
  },
  abandonner(a, b) { const c = (this.canaux_ || []).find((q) => q.a === a && q.b === b && q.reste > 0); if (!c) return false; this.canaux_.splice(this.canaux_.indexOf(c), 1); this.emit(); return true; },
  /** Les travaux avancent tant que le bâtisseur tient les deux bouts et qu'aucun n'est assiégé. */
  canauxMois(notes) {
    for (const c of this.canaux_ || []) {
      if (!(c.reste > 0) || !this.gcFeu(c, c.reste)) continue;
      if (c.brins) {
        const m = this.sites[c.mere]; if (m.owner !== c.owner || m.siege || --c.reste > 0) continue; this.voieNeuve(c.mere, c.vers?.lat != null ? null : c.vers);
        this.eauxChangees(); if (c.owner === this.player) notes.push({ type: 'build', site: c.mere, text: `${this.nomCanal(c)} est ouvert` });
        continue;
      }
      const a = this.sites[c.a], b = this.sites[c.b];
      if (a.owner !== c.owner || b.owner !== c.owner || a.siege || b.siege || --c.reste > 0) continue; this.voieNeuve(c.a, c.b);
      if (!c.grand) { a.quai ||= true; b.quai ||= true; }
      this.eauxChangees();
      if (c.owner === this.player) notes.push({ type: 'build', site: c.a, text: `${this.nomCanal(c)} est ouvert` });
    }
  },
  /** Le réseau d'eau a changé : on refait les calculs, et les flottes dont la route n'existe plus s'arrêtent. */
  eauxChangees() {
    this._cnV = (this._cnV || 0) + 1; this._sn = this._sd = this._seaStops = null;
    for (const f of this.forces.values()) if (f.route?.length && f.at != null && !f.edge && this.isFleet(f) && !Number.isFinite(this.seaKm(f.at, f.route[0], f.owner))) f.route = [];
  },
  /** Les canaux de barges en service, pour le réseau fluvial. */
  canauxEau() { return (this.canaux_ || []).filter((c) => !c.grand && !(c.reste > 0)).flatMap((c) => (c.brins ? c.brins.map((pts) => ({ nom: c.lit, pts })) : [{ a: c.pa || this.sites[c.a], b: c.pb || this.sites[c.b], nom: c.lit || c.nom || this.nomCanal(c), pts: c.pts }])); },
  /** Retire les traversées d'isthme de la mer, et remet celles qui ont été percées. */
  isthmesMer(adj) {
    for (const [k, G] of Object.entries(ISTHMES)) {
      const a = this.byId.get(G.a).index, b = this.byId.get(G.b).index;
      adj[a] = adj[a].filter((e) => e.to !== b); adj[b] = adj[b].filter((e) => e.to !== a);
      if ((this.canaux_ || []).some((c) => c.grand === k && !(c.reste > 0))) { adj[a].push({ to: b, ocean: false, km: G.km }); adj[b].push({ to: a, ocean: false, km: G.km }); }
    }
    return adj;
  },
};
