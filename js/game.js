import { canaux } from './engine/canaux.js';
import { chantiers } from './engine/chantiers.js';
import { implantations } from './engine/implantations.js';
import { charges } from './engine/charges.js';
import { agentes } from './engine/agentes.js';
import { carrieres } from './engine/carrieres.js';
import { routes } from './engine/routes.js';
import { marches } from './engine/marches.js';
import { sympathies } from './engine/sympathies.js';
import { solidarite } from './engine/solidarite.js';
import { guerres } from './engine/guerres.js';
import { coalition } from './engine/coalition.js';
import { gouverneurs } from './engine/gouverneurs.js';
import { ralliement } from './engine/ralliement.js';
import { retour } from './engine/retour.js';
import { rappel } from './engine/rappel.js';
import { savoir } from './engine/savoir.js';
import { places } from './engine/places.js';
import { commandants } from './engine/commandants.js';
import { marechal } from './engine/marechal.js';
import { effectifs } from './engine/effectifs.js';
import { batir } from './engine/batir.js';
import { bilan } from './engine/bilan.js';
import { convois } from './engine/convois.js';
import { socle } from './engine/socle.js';
import { masse } from './engine/masse.js';
import { peuples } from './engine/peuples.js';
import { elites } from './engine/elites.js';
import { canonniere } from './engine/canonniere.js';
import { grain } from './engine/grain.js';
import { audiences } from './engine/audiences.js';
import { voies } from './engine/voies.js';
import { marine } from './engine/marine.js';
import { orders } from './engine/orders.js';
import { intrigues } from './engine/intrigues.js';
import { palace } from './engine/palace.js';
import { networks } from './engine/networks.js';
import { dettes } from './engine/dettes.js';
import { noms } from './engine/noms.js';
import { terres } from './engine/terres.js';
import { fleuves } from './engine/fleuves.js';
import { transports } from './engine/transports.js';
import { society } from './engine/society.js';
import { embassy } from './engine/embassy.js';
import { court } from './engine/court.js';
import { envoys } from './engine/envoys.js';
import { trade } from './engine/trade.js';
import { naval } from './engine/naval.js';
import { statecraft } from './engine/statecraft.js';
import { pact } from './engine/pact.js';
import { colony } from './engine/colony.js';
import { fort } from './engine/fort.js';
import { splendor } from './engine/splendor.js';
import { campaign } from './engine/campaign.js';
import { SITES, ROADS } from './data/sites.js';
import { lacustre, LACUSTRES } from './engine/lacustre.js';
import { passage } from './engine/passage.js';
import { prisonniers } from './engine/prisonniers.js';
import { congres } from './engine/congres.js';
import { expeditions } from './engine/expeditions.js';
import { confreries } from './engine/confreries.js';
import { alliances } from './engine/alliances.js';
import { comptes } from './engine/comptes.js';
import { desseins } from './engine/desseins.js';
import { financement } from './engine/financement.js';
import { valeur } from './engine/valeur.js';
import { marche } from './engine/marche.js';
import { ateliers } from './engine/ateliers.js';
import { eaux } from './engine/eaux.js';
import { villages } from './engine/villages.js';
import { raccords } from './engine/raccords.js';
import { forts } from './engine/forts.js';
import { libres } from './engine/libres.js';
import { explorer } from './engine/explorer.js';
import { histoire } from './engine/histoire.js';
import { tournants } from './engine/tournants.js';
import { reseau } from './engine/reseau.js';
import { milice } from './engine/milice.js';
import { recherche } from './engine/recherche.js';
import { etrangers } from './engine/etrangers.js';
import { eclaireurs } from './engine/eclaireurs.js';
import { savoirBilan } from './engine/savoirbilan.js';
import { envois } from './engine/envois.js';
import { privileges } from './engine/privileges.js';
import { POLITIES } from './data/polities.js';
import { REGION_LABELS } from './data/labels.js';
import { project } from './geo.js';
import { ERAS, assignOwners, eraPolities } from './data/eras.js';
import { assignResources, activeResource } from './data/resources.js';
import { POP_MAX, techReq, displayBuilding } from './data/slots.js';
import { cultureOf } from './data/cultures.js';
import { mulberry, clamp, KM } from './engine/util.js';
import { economy } from './engine/economy.js';
import { logistique } from './engine/logistique.js';
import { projets } from './engine/projets.js';
import { ingenieurs } from './engine/ingenieurs.js';
import { defense } from './engine/defense.js';
import { occupation } from './engine/occupation.js';
import { traite } from './engine/traite.js';
import { charroi } from './engine/charroi.js';
import { propositions } from './engine/propositions.js';
import { oeuvre } from './engine/oeuvre.js';
import { war } from './engine/war.js';
import { diplo } from './engine/diplo.js';
import { ai } from './engine/ai.js';
import { fog } from './engine/fog.js';
import { events } from './engine/events.js';

export const START_YEAR = 1515;

const SLOTS_BY_TIER = [4, 3, 2, 1];
const BIG = new Set(['delhi', 'agra', 'vijayanagara', 'bijapur', 'lahore', 'ahmedabad', 'gaur', 'kaboul', 'goa', 'calicut', 'cuttack', 'samarcande', 'boukhara', 'herat', 'le_caire', 'constantinople', 'ispahan', 'tabriz', 'pekin', 'nankin', 'hangzhou', 'canton', 'kyoto', 'edo', 'osaka', 'seoul', 'ayutthaya', 'thang_long', 'malacca', 'batavia', 'manille', 'bagdad', 'damas', 'alep', 'sanaa', 'aden', 'mascate', 'ormuz', 'lhassa', 'xi_an', 'suzhou', 'chengdu', 'gondar', 'kilwa', 'mombasa']);

export class Game {
  constructor(opts = {}) {
    this.listeners = new Set();
    this.version = 0;
    this.selected = null;
    this.multi = new Set();
    this.start(opts.era || 1, opts.player || 'pt', opts.seed || 1);
  }

  onChange(fn) { this.listeners.add(fn); }
  emit(structural = false) { if (structural) this.version++; for (const fn of this.listeners) fn(structural); }
  rand() { return this.rng(); }

  // ---------- initialisation ----------
  /** regle : 2 = la campagne se met en valeur et les confréries commercent ; 1 = parties commencées avant cette refonte. */
  /** Port où une puissance d'Europe peut débarquer au départ : une ville de la côte, jamais une capitale. */
  debarquable(i) { const s = this.sites[i]; return !!s && s.kind === 'ville' && !!s.coastal && !this.cachee(s) && !Object.values(this.polities).some((p) => p.capital === i && this.countOwned(p.id) > 1); }
  /** port : le lieu où le joueur, venu d'Europe, débarque (js/ui_arrivee.js). */
  start(era, player, seed = 1, regle = 2, port = null) {
    this.regle = regle; this.mar = null; this._acc = this._pt = null;
    this.era = era; this.player = player; this.seed = seed;
    this.rng = mulberry(seed * 7919 + era);
    this.t = 0; this.endless = false;
    this.startYear = ERAS[era - 1].start;
    this.selected = null; this.multi = new Set();
    this.alerts = []; this.reports = []; this.history = []; this.terres = null; this._terresNow = null;
    this.over = null; this.chron = []; this.nextId = 1; this.evDone = new Set();
    this.units = new Map(); this.forces = new Map();
    this.demands = []; this.asks = []; this.chron = []; this.journal = []; this.journalN = 0; this.suites = []; this.histVus = null; this.histo = []; this.askLast = {}; this.askNext = []; this.dry = {}; this.dryLast = {}; this.tolls = []; this._amb = null;
    this._ov = (this._ov || 0) + 1; this._bd = null; this._pts = null; this._tot = null; this._lc = null;   // caches (propriétaires, frontières, points)
    this.pairs = new Map(); this.lanes = new Map(); this.hot = new Map(); this._coast = null;
    this.propos = {}; this._ppr = null; this.partageDu = null; this.exclus = {}; this.canaux_ = []; this.gcs = []; this.projets_ = []; this.brouillon = null; this.fondations = []; this.fondees = []; this.liens = []; this._near = {}; this._re = null; this.vE = null; this._cnV = (this._cnV || 0) + 1; this._sn = this._sd = this._seaStops = null;

    const base = SITES.map((s, index) => { const [x, y] = project(s.lat, s.lon); return { ...s, index, x, y, ...(LACUSTRES.has(s.id) ? { coastal: false, port: false } : {}) }; });
    const resMap = assignResources(base);
    const owners = assignOwners(era, base, ROADS);
    const chasse = port != null ? owners[port] : null; if (port != null) owners[port] = player;
    const techBase = 1 + ((this.startYear - 1498) * 49) / 416;
    const ecart = clamp((this.startYear - 1500) / 380, 0, 1), loinE = (c) => (c === 'eu' ? 10 : c === 'ja' && this.startYear >= 1870 ? -3 : ['tr', 'af', 'no', 'bu', 'ma'].includes(c) ? -10 : -7) * ecart;   // l'écart avec l'Europe se creuse de siècle en siècle
    const bonus = { eu: 3, mu: 0, ar: 0, pe: 0, hi: -1, sk: -1, zh: 1, ja: 0, ko: -1, bu: -2, ma: -2, no: -3, af: -3, tr: -4 };
    this.sites = base.map((s, i) => {
      const culture = cultureOf(s, era);
      const bridge = s.kind === 'pont';
      const tierIdx = clamp(s.tier, 1, 4) - 1;
      const oc = POLITIES[owners[i]]?.culture, ct = oc === 'eu' || (culture === 'eu' && oc) ? oc : culture;   // un comptoir a le savoir de son maître
      const tech = bridge ? 1 : clamp(Math.round(techBase + bonus[ct] + loinE(ct) - (ct === 'eu' && culture !== 'eu' && s.tier > 2 ? 4 * ecart : 0) + (s.tier === 1 ? 1 : 0)), 1, 50);
      return {
        ...s, owner: owners[i], culture, resource: resMap[s.id] || null,
        res: resMap[s.id] ? activeResource(s, resMap[s.id], era) : null,
        slots: bridge ? 1 : SLOTS_BY_TIER[tierIdx], lv: { res: 0, urb: 0, def: 0, rel: 0, port: 0 }, wall: 0,
        pop: 0, content: 55, food: 0, reserve: 0, vets: 0, tech, techPts: 0, queue: [], garrison: [],
        region: 0, conquered: 0, comptoir: null, siege: null, building: 'none', gold: 0, foodNet: 0, order: 0,
        seenBy: null,
      };
    });
    this.byId = new Map(this.sites.map((s) => [s.id, s]));
    this.roads = ROADS.map(([a, b, kind, len, path], hi) => ({ a, b, kind, len, km: len * KM, path: path?.length > 1 ? path : undefined, hi })).filter((r) => r.kind === 'land' || [r.a, r.b].every((i) => this.sites[i].coastal || this.sites[i].kind === 'mer'));   // hi : son numéro d'origine, même quand la liste change
    this.adj = this.sites.map(() => []);
    for (const r of this.roads) {
      this.adj[r.a].push({ to: r.b, kind: r.kind, len: r.len, km: r.km });
      this.adj[r.b].push({ to: r.a, kind: r.kind, len: r.len, km: r.km });
    }
    this.assignRegions();
    for (const s of this.sites) this.develop(s);
    this.portsDeLac(); for (const s of this.sites) if (LACUSTRES.has(s.id) && s.kind === 'ville' && s.owner && this.riverNet().at.has(s.index)) s.quai ||= 1;

    // royaumes
    this.polities = {};
    for (const id of eraPolities(this.sites, era)) {
      this.polities[id] = { id, gold: 0, alive: true, tax: 1, rep: 70, weary: 0, unpaid: 0, ai: id !== player, income: 0, foodNet: 0, upkeep: 0, gov: {}, prio: {} };
    }
    if (!this.polities[player]) this.polities[player] = { id: player, gold: 0, alive: true, tax: 1, rep: 70, weary: 0, unpaid: 0, ai: false, income: 0, foodNet: 0, upkeep: 0, gov: {}, prio: {} };
    for (const p of Object.values(this.polities)) {
      p.gold = Math.round(300 + 9 * this.points(p.id, true));
    }
    this.hadCore = this.sites.some((s) => s.owner === player && s.tier <= 2 && s.kind !== 'pont');
    this._fmT = this._strT = this._cfT = null; this._ln = {}; this.roadUp = {}; this.noms = {}; this.initRoads(); this.initVoies();
    if (regle >= 2) { this.friches(); this.peuplerLibres(); }
    this.initPeople();
    this.initArmies(); if (port != null) this.debarquer(port, chasse);
    for (const id of Object.keys(this.polities)) this.capitalOf(id);
    this.initKnowledge(); this.refreshNat(); this.initEmbassies();
    this.recompute(); this.initPeuples(); this.marcheMois(true); this.confDepart(); this.recompute(); this.fairStart(); this._nt = this._ce = this._cpm = null; this.recompute();
    this.emit(true);
  }

  /** Une seule ville, mais des murs, des navires, des soldats et un trésor ; l'ancien maître n'a pas oublié. */
  debarquer(port, avant) {
    const me = this.player, s = this.sites[port], p = this.polities[me], n = this.countOwned(me); p.capital = port; p.gold += n > 1 ? 800 : 2500; s.lv.port = Math.max(2, s.lv.port); s.lv.def = Math.max(2, s.lv.def); s.lv.urb = Math.max(1, s.lv.urb); s.wall = Math.max(1, s.wall); s.content = 60; s.food = Math.max(s.food, s.pop / 10);
    s.tech = clamp(Math.round(this.eraTech() + 4 + 6 * clamp((this.startYear - 1500) / 380, 0, 1)), s.tech, 50); for (const k of ['ship:gue', 'ship:leg', 'ship:tra', 'inf', 'inf', 'inf', 'art']) this.makeUnit(me, k, s, { cult: 'eu' }); if (avant && avant !== me) { const r = this.pair(me, avant); r.rel = Math.min(r.rel, -20); }
  }

  assignRegions() {
    const lands = REGION_LABELS.filter((r) => r[3] === 'land');
    this.regions = lands.map((r, i) => ({ id: i, name: r[0], lat: r[1], lon: r[2] }));
    const kx = Math.cos((24 * Math.PI) / 180);
    for (const s of this.sites) {
      let best = 0, bd = Infinity;
      lands.forEach((r, i) => { const d = Math.hypot((s.lon - r[2]) * kx, s.lat - r[1]); if (d < bd) { bd = d; best = i; } });
      s.region = best;
    }
  }

  /** Bâtiments de départ : données de 1536 pour l'époque 1, puis remplissage selon l'importance historique. */
  develop(s) {
    const T = clamp(s.tier, 1, 4) - 1;
    const lv = s.lv;
    const owned = !!s.owner;
    const set = (cat, v) => { if (v > 0 && lv[cat] === 0 && (cat === 'port' || this.usedSlots(s) < s.slots)) lv[cat] = v; };
    if (s.kind === 'pont') { if (owned) lv.def = 1; this.finish(s); return; }
    if (this.era === 1) {
      const b = s.building;
      if (b === 'city') set('urb', BIG.has(s.id) ? 5 : 4);
      else if (b === 'town') set('urb', 3);
      else if (b === 'village') set('urb', 2);
      else if (b === 'tradingPost') { if (s.coastal) set('port', 1); else set('urb', 1); }
      else if (b === 'port') { set('port', 2); set('urb', 2); }
      else if (b === 'fort') set('def', 2);
      else if (b === 'fortress') { set('def', 3); s.wall = 2; }
      else if (b === 'rural1') set('res', 2);
      else if (b === 'rural2') set('res', 3);
    }
    if (owned) {
      if (s.kind === 'ville') {
        set('urb', [4, 3, 2, 1][T]); set('def', [3, 2, 1, 0][T]); set('rel', [3, 2, 1, 0][T]); set('res', [2, 2, 1, 1][T]);
        if (s.coastal && T <= 1) set('port', 2);
      } else set('res', [2, 2, 1, 1][T] + 1);
    } else if (s.kind === 'ville' && T <= 2) set('urb', 1);
    if (s.wall === 0 && lv.def >= 3) s.wall = 1;
    this.finish(s);
  }

  finish(s) {
    for (const cat of ['res', 'urb', 'def', 'rel', 'port']) while (s.lv[cat] > 0 && techReq(cat, s.lv[cat]) > s.tech) s.lv[cat]--;
    if (!s.resource) s.lv.res = 0;
    const rural = s.kind !== 'ville' && s.kind !== 'pont';
    const popMax = POP_MAX[s.lv.urb];
    const tierBase = [6400, 3000, 1200, 500][clamp(s.tier, 1, 4) - 1];
    s.pop = Math.round((rural ? 300 + 120 * s.lv.res : Math.max(popMax, tierBase)) * (0.6 + 0.2 * this.rand()));
    if (s.kind === 'pont') s.pop = 0;
    s.food = Math.round((s.pop / 100) * 3);
    s.reserve = Math.round(s.pop * 0.3);
    s.building = displayBuilding(s);
  }

  usedSlots(s) { return Object.entries(s.lv).filter(([k, v]) => v > 0 && k !== 'port').length - (s.horsDef && s.lv.def > 0 ? 1 : 0); } // le quai d'un port n'occupe pas d'emplacement
  freeSlots(s) { return s.slots - this.usedSlots(s); }

  initPeople() {
    this.initNets();
    this.gen = this.gov = new Map();   // un seul vivier : généraux, gouverneurs, ambassadeurs (voir engine/court.js)
    for (const k of Object.keys(this.polities)) this.addHistoric(k);
    for (const k of Object.keys(this.polities)) { this.firstCourt(k); this.firstCharges(k); } this.premiereCour();
  }

  // ---------- accès ----------
  site(i) { return this.sites[i]; }
  polity(id) { return this.polities[id]; }
  get date() { return { year: this.startYear + Math.floor(this.t / 12), month: this.t % 12 }; }
  get year() { return this.date.year; }
  get month() { return this.date.month; }
  get turn() { return this.t + 1; }
  get treasury() { return Object.fromEntries(Object.entries(this.polities).map(([k, p]) => [k, Math.round(p.gold)])); }
  polityName(id) { return id && POLITIES[id] ? POLITIES[id].name : 'Territoire libre'; }
  neighbors(index) { return this.adj[index].map((e) => ({ site: this.sites[e.to], ...e })); }
  ownedBy(polity) { return this.sites.filter((s) => s.owner === polity); }
  countOwned(polity) { let n = 0; for (const s of this.sites) if (s.owner === polity && !this.cachee(s)) n++; return n; }
  newId(prefix) { return `${prefix}${this.nextId++}`; }
  select(index) { this.selected = index; this.emit(false); }
  setPlayer(polity) { this.player = polity; this.recompute(); this.emit(false); }
  /** Pendant la fin de tour (this.busy) les recalculs sont différés : endTurn les fait une seule fois à la fin. */
  recompute() { if (this.busy) return; this.batisseurs(); this.economyPreview(); this.refreshFog(); this.buildAlerts(); }
}

Object.assign(Game.prototype, alliances, comptes, lacustre, passage, financement, valeur, marche, ateliers, eaux, villages, raccords, forts, libres, explorer, histoire, tournants, reseau, ingenieurs, defense, occupation, traite, charroi, propositions, eclaireurs, milice, etrangers, recherche, savoirBilan, envois, privileges, prisonniers, congres, expeditions, confreries, desseins, logistique, projets, oeuvre, canaux, chantiers, implantations, socle, charges, carrieres, agentes, routes, marches, sympathies, solidarite, guerres, coalition, batir, effectifs, gouverneurs, ralliement, retour, rappel, savoir, places, commandants, marechal, bilan, convois, economy, war, diplo, ai, campaign, splendor, fort, colony, pact, statecraft, naval, trade, embassy, court, envoys, society, networks, intrigues, orders, marine, voies, grain, elites, peuples, masse, canonniere, audiences, palace, dettes, noms, terres, fleuves, transports, fog, events);
