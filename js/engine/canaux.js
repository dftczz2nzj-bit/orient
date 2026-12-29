// Les canaux : creuser une voie d'eau entre deux de ses villes pour les barges, ou percer un isthme pour les navires.
import { isLandAt } from '../terrain.js';

export const CANAL = { or: 100, kmMois: 25, max: 400, vitesse: 2.5 };
/** Les grands ouvrages : sans eux, aucun navire ne passe (la liaison par mer n'existe pas). */
export const ISTHMES = {
  suez: { nom: 'Canal de Suez', a: 'suez', b: 'damiette', cout: 150000, mois: 48, tech: 25, km: 170 },
  kra: { nom: 'Canal de l’isthme malais', a: 'kedah', b: 'patani', cout: 100000, mois: 36, tech: 25, km: 150 },
};
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return 6371 * Math.hypot(x, y); };

export const canaux = {
  canauxDe(i) { return (this.canaux_ || []).filter((c) => c.a === i || c.b === i); },
  nomCanal(c) { return c.grand ? ISTHMES[c.grand].nom : `Canal ${this.sites[c.a].name} – ${this.sites[c.b].name}`; },
  /** Peut-on relier ces deux villes ? { ok, reason, km, cost, months } */
  canalPlan(i, j, pid = this.player) {
    const a = this.sites[i], b = this.sites[j], no = (reason) => ({ ok: false, reason });
    if (!a || !b || i === j || [a, b].some((s) => s.kind === 'pont' || s.kind === 'mer')) return no('Choisissez deux villes');
    if (a.owner !== pid || b.owner !== pid) return no('Les deux villes doivent être à vous');
    if (!(this.riverOf(i) || a.lv.port > 0)) return no(`Il faut partir d’un fleuve ou d’un port`);
    if (this.canauxDe(i).some((c) => c.a === j || c.b === j)) return no('Ce canal existe déjà');
    const d = km(a, b); if (d > CANAL.max) return no(`Trop loin : ${Math.round(d)} km (${CANAL.max} au plus)`);
    const n = Math.max(1, Math.ceil(d / 15));
    for (let k = 0; k <= n; k++) {
      const lat = a.lat + (b.lat - a.lat) * k / n, lon = a.lon + (b.lon - a.lon) * k / n;
      if (this.isRough({ lat, lon })) return no('La montagne barre le tracé');
      if (k > 1 && k < n - 1 && !isLandAt(lat, lon)) return no('Le tracé passe par la mer');
    }
    const cost = Math.round(d * CANAL.or / 100) * 100, months = Math.max(1, Math.ceil(d / CANAL.kmMois));
    if (this.polities[pid].gold < cost) return { ok: false, reason: `Or insuffisant (${cost})`, km: d, cost, months };
    return { ok: true, km: d, cost, months };
  },
  creuser(i, j, pid = this.player) {
    const p = this.canalPlan(i, j, pid); if (!p.ok) return p;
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
      if (!(c.reste > 0)) continue; const a = this.sites[c.a], b = this.sites[c.b];
      if (a.owner !== c.owner || b.owner !== c.owner || a.siege || b.siege || --c.reste > 0) continue;
      if (!c.grand) a.quai = b.quai = true;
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
  canauxEau() { return (this.canaux_ || []).filter((c) => !c.grand && !(c.reste > 0)).map((c) => ({ a: this.sites[c.a], b: this.sites[c.b], nom: this.nomCanal(c) })); },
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
