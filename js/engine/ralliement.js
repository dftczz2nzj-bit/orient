// Rassembler d'un seul ordre les troupes (ou les navires) d'une province, d'une grande région ou de tout le royaume en un même lieu.
import { deLieu } from './util.js';

/** Grandes régions : leurs provinces (indices de g.regions, par nom). */
export const ZONES = [
  ['Afrique', ['Égypte', 'Nubie', 'Soudan', 'Abyssinie', 'Somalie', 'Côte swahilie']],
  ['Proche-Orient et Perse', ['Hedjaz', 'Arabie', 'Yémen', 'Oman', 'Syrie', 'Mésopotamie', 'Anatolie', 'Caucase', 'Perse', 'Plateau iranien']],
  ['Asie centrale', ['Khorassan', 'Transoxiane', 'Steppe kirghize', 'Turkestan oriental', 'Tibet', 'Gobi', 'Mongolie', 'Sibérie']],
  ['Inde', ['Hindoustan', 'Pendjab', 'Rajputana', 'Gujarat', 'Malwa', 'Deccan', 'Carnatic', 'Bengale', 'Assam', 'Orissa', 'Malabar', 'Sindh', 'Cachemire', 'Afghanistan', 'Baloutchistan', 'Népal', 'Ceylan', 'Himalaya']],
  ['Extrême-Orient', ['Mandchourie', 'Corée', 'Japon', 'Chine du Nord', 'Chine du Sud', 'Sichuan', 'Yunnan', 'Formose']],
  ['Asie du Sud-Est', ['Annam', 'Tonkin', 'Cambodge', 'Siam', 'Birmanie', 'Malaisie', 'Sumatra', 'Java', 'Bornéo', 'Célèbes', 'Philippines', 'Nouvelle-Guinée']],
];

export const ralliement = {
  /** Vrai si la province fait partie du choix : 'all', 'z:n' (grande région) ou 'r:n' (province). */
  inScope(region, scope) { if (scope[0] === 'm') return scope.slice(2).split(',').map(Number).includes(region); return scope === 'all' || (scope[0] === 'r' ? region === Number(scope.slice(2)) : !!ZONES[Number(scope.slice(2))]?.[1].includes(this.regions[region]?.name)); },
  /** Les lieux du royaume où l'on peut donner rendez-vous (pour une flotte : sur la côte). */
  rallyPlaces(fleet, pid = this.player) { return this.sites.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer' && (!fleet || s.coastal || s.lv.port > 0)); },
  /** Ce qui partirait : forces en campagne et garnisons du choix. keep : une unité à terre reste dans chaque lieu. */
  rallySources(o, pid = this.player) {
    const { fleet, scope, to, keep } = o, L = [];
    for (const f of this.forces.values()) {
      if (f.owner !== pid || this.isFleet(f) !== fleet || f.at === to || !this.inScope(this.forceSite(f).region, scope)) continue;
      L.push({ f, at: f.at, units: f.units, why: f.at == null ? 'en route' : f.mode === 'siege' ? 'en plein siège' : '' });
    }
    for (const s of this.sites) {
      if (s.owner !== pid || s.index === to || !s.garrison.length || !this.inScope(s.region, scope)) continue;
      let us = this.garrisonUnits(s).filter((u) => (u.cls === 'ship') === fleet);
      if (!fleet && keep) us = [...us].sort((a, b) => a.men - b.men).slice(1);
      if (us.length) L.push({ s, at: s.index, units: us.map((u) => u.id), why: s.siege ? 'assiégés' : '' });
    }
    return L;
  },
  /** Ce que donnerait l'ordre, sans rien changer. */
  rallyPlan(o, pid = this.player) {
    const P = { go: [], men: 0, ships: 0, months: 0, blocked: 0, busy: 0 };
    if (o.to == null) return P;
    for (const e of this.rallySources(o, pid)) {
      if (e.why) { P.busy++; continue; }
      const ghost = e.f || { id: 'essai', owner: pid, units: e.units, at: e.at, general: null, route: [], edge: null };
      const r = this.route(e.at, o.to, pid, o.fleet, null, false, o.fleet ? null : ghost); if (!r) { P.blocked++; continue; }
      const m = this.marchEta(ghost, r.path).m, us = this.forceUnits(ghost);
      P.go.push({ ...e, path: r.path, m });
      P.months = Math.max(P.months, m); for (const u of us) { if (u.cls === 'ship') P.ships++; else P.men += u.men; }
    }
    return P;
  },
  /** Donne l'ordre : chacun se met en route, et les arrivants se réunissent au rendez-vous. */
  rally(o, pid = this.player) {
    const P = this.rallyPlan(o, pid); if (!P.go.length) return P;
    for (const f of this.forces.values()) if (f.owner === pid && f.at === o.to && f.mode !== 'siege' && this.isFleet(f) === o.fleet) f.rally = o.to;
    for (const e of P.go) {
      const f = e.f || this.createForce(pid, e.units, e.at, null);
      f.route = [...e.path]; f.mode = 'move'; f.task = null; f.taskN = 0; f.auto = null; delete f.ferry; f.rally = o.to; f.eta = e.m;
      if (!e.f) f.name = this.forceName(f, o.fleet ? 'escadre' : 'détachement', this.sites[e.at].name);
    }
    this.recompute(); this.emit(false); return P;
  },
  /** En fin de mouvement : les forces arrivées au même rendez-vous n'en font plus qu'une. */
  rallyArrive(notes) {
    const G = new Map();
    for (const f of this.forces.values()) if (f.rally != null && f.at === f.rally && !f.route.length && f.mode !== 'siege') { const k = `${f.owner}|${f.at}|${this.isFleet(f)}`; (G.get(k) || G.set(k, []).get(k)).push(f); }
    for (const L of G.values()) {
      if (L.length < 2) continue;
      const at = L[0].at, f = this.unite(L.map((x) => x.id)); if (!f) continue;
      f.rally = at; f.name = this.forceName(f, this.isFleet(f) ? 'flotte' : 'armée', this.sites[at].name);
      if (f.owner === this.player) notes.push({ type: 'move', site: at, text: `Rassemblement ${deLieu(this.sites[at].name)} : ${f.name} réunit ${Math.round(this.forceMen(f)).toLocaleString('fr-FR')} hommes` });
    }
  },
};
