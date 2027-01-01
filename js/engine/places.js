// Les rangs de villes : sans défense, place forte, bastion naval (sur la côte), citadelle. Les troupes quittent les premières pour les autres.
// Et après la paix, les armées étrangères rentrent chez elles.
import { CLASSES } from '../data/troops.js';
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Ordre des armes pour tenir une place : l'infanterie et les canons d'abord, la cavalerie reste pour la campagne. */
const GARNISON = { inf: 0, art: 0, spe: 1, cav: 2 };

export const RANGS = {
  nu: { name: 'Sans défense', men: 0, nav: 0, text: 'ce qu’on y recrute part aussitôt vers les places voisines' },
  fort: { name: 'Place forte', men: 10000, nav: 2, text: 'point de rassemblement, fortifiée avant les autres' },
  bast: { name: 'Bastion naval', men: 5000, nav: 6, text: 'garde la côte : une escadre au port et de quoi repousser un débarquement' },
  cit: { name: 'Citadelle', men: 20000, nav: 4, text: 'le cœur de la défense, fortifiée en premier' },
};
/** Une place à tenir : citadelle, place forte ou bastion naval. */
export const tenue = (s) => !!s.rang && s.rang !== 'nu';
export const RANG_MAX = 100000;

export const places = {
  /** Poids d'un lieu pour les fortifications : la citadelle d'abord, la ville sans défense en dernier. */
  rankWeight(s) { return s.rang === 'cit' ? 3 : s.rang === 'fort' || s.rang === 'bast' ? 2 : s.rang === 'nu' ? 0 : 1; },
  /** Hommes voulus dans une place : ce qu'on a réglé, sinon le compte de son rang, réduit à ce que le pays peut porter. */
  wanted(s) { return s.rang ? s.veut ?? Math.min(RANGS[s.rang].men, this.partRang(s)) : null; },
  partRang(s) {
    if (this.regle < 2 || !s.owner || s.rang === 'nu') return Infinity; const c = `${this.t}|${this._ov}|${s.owner}|${this.sites.reduce((a, x) => a + (x.owner === s.owner && x.rang ? RANGS[x.rang].men : 0), 0)}`;
    if (this._rg?.c !== c) { let n = 0; for (const x of this.sites) if (x.owner === s.owner && x.rang) n += RANGS[x.rang].men; this._rg = { c, k: Math.min(1, 0.6 * this.armee(s.owner).aise / Math.max(1, n)) }; } return Math.max(500, Math.round(RANGS[s.rang].men * this._rg.k / 500) * 500);
  },
  /** Un pont sans maître au bord de vos terres : il suffit de l'occuper. On remonte les ponts et gués libres qui se suivent. */
  claimable(s, pid = this.player) {
    if (!s || s.kind === 'mer' || s.owner || s.siege || this.cachee(s) || this.resiste(s, pid)) return false;
    const la = [...this.forces.values()].filter((f) => f.at === s.index && !f.edge && !this.isFleet(f));
    if (la.some((f) => f.owner !== pid)) return false;
    if (la.some((f) => !f.route.length)) return true;   // une armée arrêtée là : le lieu libre, ville ou pont, est à prendre
    if (s.kind !== 'pont') return false;
    const vus = new Set([s.index]), file = [s.index];
    while (file.length) for (const e of this.adj[file.pop()]) { const n = this.sites[e.to]; if (e.kind !== 'land' || vus.has(e.to)) continue; if (n.owner === pid && n.kind !== 'pont') return true; vus.add(e.to); if (n.kind === 'pont' && (!n.owner || n.owner === pid)) file.push(e.to); }
    return false;
  },
  /** Peut-on y bâtir ? Chez soi, partout : villes, fermes, mines, salines, ponts… et sur un pont sans maître au bord de ses terres, dont le chantier prend possession. */
  aMoi(s, pid = this.player) {
    if (!s || s.kind === 'mer') return false; if (s.owner) return s.owner === pid; if (s.kind !== 'pont') return false;
    const k = `${this.t}|${this._ov}|${pid}`; if (this._pl?.k !== k) this._pl = { k, L: new Set(this.sites.filter((x) => x.kind === 'pont' && !x.owner && this.claimable(x, pid)).map((x) => x.index)) }; return this._pl.L.has(s.index);
  },
  /** Le chantier s'installe : un pont sans maître devient à vous. */
  prendrePied(L, pid = this.player) { for (const i of L) { const s = this.sites[i]; if (s && !s.owner && s.kind === 'pont') this.occuper([i], pid); } },
  /** Occuper le lieu libre où l'on se trouve : sans frais. */
  prendreLibre(i, pid = this.player) {
    if (!this.claimable(this.sites[i], pid)) return false;
    this.occuper([i], pid); this.recompute(); this.emit(true); return true;
  },
  occuper(list, pid = this.player) { for (const i of list) { const s = this.sites[i]; if (this.claimable(s, pid)) this.giveSite(s, pid, { calm: 0, mood: 60, how: 'min' }); } },
  /** Les villes d'une liste qui peuvent recevoir un rang. */
  rankable(list, pid = this.player) { return [...list].map((i) => this.sites[i]).filter((s) => s && s.kind !== 'mer' && (s.owner === pid || this.claimable(s, pid))); },   // les ponts aussi
  setRank(i, rang, pid = this.player) { return this.setRanks([i], rang, pid) > 0; },
  setRanks(list, rang, pid = this.player) {
    list = [...list]; this.occuper(list, pid);
    const L = this.rankable(list, pid).filter((s) => rang !== 'bast' || s.coastal); if (!L.length) return 0;   // un bastion naval ne se fonde que sur la côte
    for (const s of L) { s.rang = RANGS[rang] ? rang : null; s.veut = null; s.veutNav = null; if (rang === 'nu') s.depot = false; }
    this.concentrate(pid); this.emit(false); return L.length;
  },
  setWanted(i, men, pid = this.player) { return this.addWanted([i], men - (this.wanted(this.sites[i]) ?? 0), pid) > 0; },
  /** Plus ou moins d'hommes, dans chaque ville classée de la liste. */
  addWanted(list, d, pid = this.player) {
    const L = this.rankable(list, pid).filter((s) => s.rang); if (!L.length) return 0;
    for (const s of L) s.veut = Math.max(0, Math.min(RANG_MAX, Math.round((this.wanted(s) + d) / 1000) * 1000));
    this.concentrate(pid); this.emit(false); return L.length;
  },
  /** Hommes à terre dans une ville, et ceux qui sont en route vers elle. */
  wantedNav(s) { return s.rang && s.rang !== 'nu' && s.lv.port > 0 ? s.veutNav ?? RANGS[s.rang].nav : 0; },
  setWantedNav(list, n, pid = this.player) { for (const s of this.rankable(list, pid)) if (s.rang && s.rang !== 'nu' && s.lv.port) s.veutNav = Math.max(0, Math.min(20, n)); this.emit(false); },
  /** Le seuil d'une ville devient celui de toutes les villes du même rang. */
  sameRank(i, pid = this.player) {
    const a = this.sites[i]; if (!a?.rang) return 0; const men = this.wanted(a), nav = a.lv.port ? this.wantedNav(a) : null;
    const L = this.sites.filter((s) => s.owner === pid && s.rang === a.rang); for (const s of L) { s.veut = men; if (nav != null) s.veutNav = nav; }
    this.concentrate(pid); this.emit(false); return L.length;
  },
  /** Raccourcis de sélection : 'arriere' (aucun voisin étranger), 'cotes' (débarquement possible), 'frontiere' (voisin étranger). */
  selection(quoi, pid = this.player, sans = false) {
    // sans : laisser de côté les citadelles et les bastions déjà en place
    const S = this.sites, mine = S.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer' && !(sans && (s.rang === 'cit' || s.rang === 'bast')));
    if (quoi === 'cotes') return mine.filter((s) => s.coastal).map((s) => s.index);
    // les voisins par la route ; les ponts libres ou à nous se traversent
    const touche = (s, gene) => {
      const vus = new Set([s.index]), todo = [s.index];
      while (todo.length) for (const e of this.adj[todo.pop()]) {
        const n = S[e.to]; if (e.kind !== 'land' || vus.has(e.to)) continue; vus.add(e.to);
        if (n.owner && n.owner !== pid && gene(n.owner)) return true;
        if (n.kind === 'pont' && (!n.owner || n.owner === pid)) todo.push(e.to);
      }
      return false;
    };
    const etranger = (o) => this.polities[o]?.lord !== pid;   // un vassal n’est pas un étranger
    return mine.filter((s) => (quoi === 'arriere') !== touche(s, etranger)).map((s) => s.index);
  },
  /** Camp de réserve : là où les surplus se postent, prêts à compléter les places. */
  setDepot(list, on, pid = this.player) {
    list = [...list]; if (on) this.occuper(list, pid);
    const L = this.rankable(list, pid); for (const s of L) { s.depot = !!on; if (on && s.rang === 'nu') { s.rang = null; s.veut = null; } }
    if (on) this.concentrate(pid); this.emit(false); return L.length;
  },
  camps(pid = this.player) { return this.sites.filter((s) => s.owner === pid && s.depot && !s.siege); },
  /** Rééquiper toutes les garnisons : citadelles et places d'abord, tant que l'or suffit. */
  garRearmPlan(pid = this.player) {
    const L = [];
    for (const s of this.sites) { if (s.owner !== pid || !s.garrison.length || !(s.lv.urb || s.lv.def)) continue; const us = this.garrisonUnits(s), cost = this.equipCost(us, s); if (cost >= 1) L.push({ s, us, cost }); }
    L.sort((a, b) => this.rankWeight(b.s) - this.rankWeight(a.s) || a.cost - b.cost);
    let gold = this.polities[pid].gold, now = 0, n = 0; for (const e of L) if (e.cost <= gold) { gold -= e.cost; now += e.cost; e.ok = true; n++; }
    return { L, total: L.reduce((a, e) => a + e.cost, 0), now, n };
  },
  rearmAll(pid = this.player) {
    const P = this.garRearmPlan(pid); let n = 0, cost = 0;
    for (const e of P.L) if (e.ok) { const r = this.rearm(e.us, e.s, pid); if (r.ok) { n++; cost += r.cost; } }
    return { n, cost, rest: P.L.length - n };
  },
  shipsIn(s) { return this.garrisonUnits(s).filter((u) => u.cls === 'ship').length; },
  shipsTo(s) { let n = 0; for (const f of this.forces.values()) if (f.port === s.index && f.owner === s.owner) n += f.units.length; return n; },
  /** Hommes et navires en cours de levée dans une ville. */
  levying(s) { let men = 0, nav = 0; for (const q of s.queue) if (q.kind === 'recruit') { if (q.cls.startsWith('ship')) nav++; else men += q.men; } return { men, nav }; },
  /** Le tableau des places : ce qu'on veut, ce qu'on a, ce qui manque. */
  quotas(pid = this.player) {
    const rows = this.sites.filter((s) => s.owner === pid && tenue(s)).map((s) => {
      const q = this.levying(s), r = { s, want: this.wanted(s), here: this.menAt(s), way: this.menTo(s), levy: q.men, navWant: this.wantedNav(s), navHere: this.shipsIn(s), navWay: this.shipsTo(s), navLevy: q.nav };
      r.lack = Math.max(0, r.want - r.here - r.way - r.levy); r.navLack = Math.max(0, r.navWant - r.navHere - r.navWay - r.navLevy); return r;
    }).sort((a, b) => this.rankWeight(b.s) - this.rankWeight(a.s) || b.lack - a.lack);
    const sum = (k) => rows.reduce((a, r) => a + r[k], 0), spare = this.spare(pid);
    return { rows, lack: sum('lack'), navLack: sum('navLack'), want: sum('want'), have: sum('here') + sum('way'), spare: spare.men, ships: spare.ships };
  },
  /** Ce qui est disponible : au-delà des quotas, dans les autres villes (une unité reste sur place), et les armées ou flottes au repos chez nous. */
  spare(pid = this.player) {
    const L = [];
    for (const s of this.sites) {
      if (s.owner !== pid || s.siege || !s.garrison.length || s.kind === 'mer') continue;
      const camp = s.depot && !s.rang;
      const U = this.garrisonUnits(s), land = U.filter((u) => u.cls !== 'ship').sort((a, b) => (GARNISON[a.cls] ?? 1) - (GARNISON[b.cls] ?? 1) || b.men - a.men);
      if (s.rang) { let kept = 0; const keep = this.wanted(s); for (const u of land) if (kept < keep) kept += u.men; else L.push({ u, s, f: null }); }
      else if (camp) { for (const u of land) L.push({ u, s, f: null }); }
      else if (s.content >= 40) { const stays = [...land].sort((a, b) => a.men - b.men)[0]; for (const u of land) if (u !== stays) L.push({ u, s, f: null }); }
      if (s.rang) U.filter((u) => u.cls === 'ship').slice(this.wantedNav(s)).forEach((u) => L.push({ u, s, f: null }));
      else U.filter((u) => u.cls === 'ship').forEach((u) => L.push({ u, s, f: null }));
    }
    for (const f of this.forces.values()) {
      if (f.owner !== pid || f.at == null || f.route.length || f.auto || f.grp || f.task || f.garde != null || f.port != null || f.ferry || f.mode === 'siege') continue;
      const s = this.sites[f.at]; if (s.owner !== pid) continue;
      for (const u of this.forceUnits(f)) L.push({ u, s, f });
    }
    return { L, men: L.reduce((a, e) => a + (e.u.cls === 'ship' ? 0 : e.u.men), 0), ships: L.filter((e) => e.u.cls === 'ship').length };
  },
  /** Fait partir des unités, groupées par départ et par arrivée. Renvoie le nombre parti. */
  dispatch(orders, pid) {
    const by = new Map();
    for (const o of orders) { const k = `${o.f ? o.f.id : 's' + o.s.index}|${o.u.cls === 'ship' ? 'n' : 't'}|${o.dest.index}`; (by.get(k) || by.set(k, { ...o, ids: [] }).get(k)).ids.push(o.u.id); }
    let sent = 0;
    for (const e of by.values()) {
      const sea = e.u.cls === 'ship', there = e.s === e.dest; let f;
      if (there && !e.f) continue;
      if (e.f) { const cur = this.forces.get(e.f.id); if (!cur) continue; f = e.ids.length >= cur.units.length ? cur : this.splitForce(cur.id, e.ids); }
      else f = this.createForce(pid, e.ids, e.s.index);
      if (!f) continue;
      if (there) { this.garrisonForce(f.id); sent += e.ids.length; continue; }
      if (sea) { if (!this.seaOrder(f, e.dest.index)) { this.garrisonForce(f.id); continue; } f.port = e.dest.index; }
      else { const r = this.wayHome(f.at, e.dest.index, pid, f); if (!r) { this.garrisonForce(f.id); continue; } f.garde = e.dest.index; f.gardeMode = 'proche'; this.marcheForcee(f, r.path, e.dest); }
      if (!e.f) f.name = this.forceName(f, sea ? 'escadre' : 'renfort', e.dest.name);
      sent += e.ids.length;
    }
    if (sent) this.recompute(); this.emit(false); return sent;
  },
  /** Un renfort : une colonne ou une escadre en route vers la place qu'on lui a assignée. */
  isRenfort(f) { return (f.garde != null || f.port != null) && (f.route.length > 0 || !!f.edge); },
  /** Mois de route qu'il lui reste, saisons et cols compris. */
  monthsLeft(f) {
    if (!f.edge) return this.marchMonths(f, this.marchLegs(f, f.at, f.route));
    const e = f.edge, L = [{ u: e.from, v: e.to, len: e.km }, ...this.marchLegs(f, e.to, f.route.slice(1))];
    return this.marchMonths(f, L, e.done);
  },
  /** Tous les renforts, le plus proche de l'arrivée en tête. */
  renforts(pid = this.player) {
    const L = [...this.forces.values()].filter((f) => f.owner === pid && this.isRenfort(f)).map((f) => ({ f, dest: this.sites[f.garde ?? f.port], m: this.monthsLeft(f), men: this.forceUnits(f).reduce((a, u) => a + (u.cls === 'ship' ? 0 : u.men), 0), ships: this.forceUnits(f).filter((u) => u.cls === 'ship').length })).sort((a, b) => a.m - b.m || b.men - a.men);
    return { L, men: L.reduce((a, e) => a + e.men, 0), ships: L.reduce((a, e) => a + e.ships, 0), months: L.reduce((a, e) => Math.max(a, e.m), 0) };
  },
  /** Un renfort part à marche forcée. Si aucun ennemi n'est sur le chemin, chaque arme file à sa vitesse : la cavalerie n'attend ni les fantassins ni les canons. */
  marcheForcee(f, path, dest) {
    const pid = f.owner, tenu = (v) => { const s = this.sites[v]; return (s.owner && this.atWar(pid, s.owner)) || [...this.forces.values()].some((o) => o.at === v && this.atWar(pid, o.owner)); };
    const parts = [f];
    if (f.at != null && path.length && ![f.at, ...path].some(tenu)) {
      const men = new Map(); for (const u of this.forceUnits(f)) men.set(u.cls, (men.get(u.cls) || 0) + u.men);
      // le gros de la troupe garde l'armée (et son général)
      for (const cls of [...men.keys()].sort((a, b) => men.get(b) - men.get(a)).slice(1)) {
        const g = this.splitForce(f.id, this.forceUnits(f).filter((u) => u.cls === cls).map((u) => u.id));
        if (g) { g.name = this.forceName(g, 'renfort', dest.name); g.garde = f.garde; g.gardeMode = f.gardeMode; parts.push(g); }
      }
    }
    for (const g of parts) { g.route = [...path]; g.mode = 'move'; g.haste = true; g.pillage = false; }
    return parts;
  },
  /** Blocs de terres : deux lieux sont du même bloc si on va de l'un à l'autre par terre sans sortir de chez soi. Les troupes de terre ne passent pas seules d'un bloc à l'autre.
      Renvoie la fonction lieu → bloc ; hors de chez soi, le bloc du lieu à soi le plus proche. */
  zones(pid = this.player) {
    const S = this.sites, mine = (i) => S[i].kind !== 'mer' && S[i].owner === pid, ok = (i) => mine(i) || (S[i].kind === 'pont' && !S[i].owner), Z = new Map();
    for (const s of S) {
      if (!mine(s.index) || Z.has(s.index)) continue; const todo = [s.index]; Z.set(s.index, s.index);
      while (todo.length) {
        const u = todo.pop(); for (const e of this.adj[u]) if (e.kind === 'land' && !Z.has(e.to) && ok(e.to)) { Z.set(e.to, s.index); todo.push(e.to); }
        for (const e of [...this.riverNbrs(pid, u), ...this.ferryNbrs(pid, u)]) if (!Z.has(e.to) && mine(e.to)) { Z.set(e.to, s.index); todo.push(e.to); }   // les barges relient aussi
      }
    }
    const towns = S.filter((s) => mine(s.index));
    return (i) => { if (!Z.has(i)) { let best = null, v = Infinity; for (const t of towns) { const d = d2(t, S[i]); if (d < v) { v = d; best = t; } } Z.set(i, best ? Z.get(best.index) : i); } return Z.get(i); };
  },
  /** Régions militaires : les citadelles qu'on peut joindre par terre sans quitter ses terres (ponts sans maître compris). Elles se forment d'elles-mêmes. */
  citRegions(pid = this.player) {
    const S = this.sites, ok = (i) => S[i].kind !== 'mer' && (S[i].owner === pid || (S[i].kind === 'pont' && !S[i].owner)), seen = new Set(), out = [];
    for (const c of S.filter((s) => s.owner === pid && (s.rang === 'cit' || s.rang === 'bast'))) {
      if (seen.has(c.index)) continue; const ids = new Set([c.index]), todo = [c.index]; seen.add(c.index);
      while (todo.length) for (const e of this.adj[todo.pop()]) if (e.kind === 'land' && !ids.has(e.to) && ok(e.to)) { ids.add(e.to); seen.add(e.to); todo.push(e.to); }
      const cits = [...ids].map((i) => S[i]).filter((s) => s.owner === pid && (s.rang === 'cit' || s.rang === 'bast')).sort((a, b) => (b.index === this.polities[pid].capital) - (a.index === this.polities[pid].capital) || this.wanted(b) - this.wanted(a) || b.pop - a.pop);
      out.push({ key: Math.min(...cits.map((s) => s.index)), name: cits[0].name, ids, cits: cits.map((s) => s.index) });
    }
    return out.sort((a, b) => b.cits.length - a.cits.length || a.name.localeCompare(b.name));
  },
  /** Répartir : chaque unité disponible va à la place la moins pourvue en proportion ; s'il y en a assez, les quotas sont remplis. */
  share(pid = this.player, only = null) {
    const Z = this.zones(pid);
    const rows = this.quotas(pid).rows.filter((r) => !only || only.has(r.s.index)), L = this.spare(pid).L.filter((e) => !only || only.has(e.s.index)), orders = [], moving = new Set();
    const room = new Map(rows.map((r) => [r.s.index, this.freeRoom(r.s, moving)]));
    for (const sea of [false, true]) {
      const pool = L.filter((e) => (e.u.cls === 'ship') === sea), want = sea ? 'navWant' : 'want';
      const has = new Map(rows.map((r) => [r, sea ? r.navHere + r.navWay + r.navLevy : r.here + r.way + r.levy]));
      for (;;) {
        const open = rows.filter((r) => !r.s.siege && has.get(r) < r[want] && room.get(r.s.index) >= 1).sort((a, b) => has.get(a) / a[want] - has.get(b) / b[want] || this.rankWeight(b.s) - this.rankWeight(a.s));
        let done = false;
        for (const r of open) {
          let best = -1, v = Infinity;
          for (let k = 0; k < pool.length; k++) { const e = pool[k]; if ((e.s === r.s && !e.f) || (!sea && Z(e.s.index) !== Z(r.s.index))) continue; if (e.s.rang && e.s !== r.s && this.rankWeight(e.s) > this.rankWeight(r.s)) continue; const c = d2(e.s, r.s) + (GARNISON[e.u.cls] ?? 1) * 6; if (c < v) { v = c; best = k; } }
          if (best < 0) continue;
          const [e] = pool.splice(best, 1); orders.push({ ...e, dest: r.s }); has.set(r, has.get(r) + (sea ? 1 : e.u.men)); room.set(r.s.index, room.get(r.s.index) - this.roomOf(e.u)); done = true; break;
        }
        if (!done) break;
      }
    }
    return this.dispatch(orders, pid);
  },
  /** Envoyer tout le surplus vers une citadelle choisie, ou vers les citadelles les plus proches. */
  pushSpare(to = null, pid = this.player) {
    // par défaut vers les camps de réserve, à parts à peu près égales ; à défaut vers les citadelles
    const camps = this.camps(pid), versCamps = to == null && camps.length > 0;
    const goals = versCamps ? camps : this.sites.filter((s) => s.owner === pid && !s.siege && (to == null || to === 'cit' ? s.rang === 'cit' : s.index === to)); if (!goals.length) return 0;
    const load = new Map(goals.map((s) => [s.index, this.menAt(s) + this.menTo(s)]));
    const moving = new Set(), room = new Map(goals.map((s) => [s.index, this.freeRoom(s, moving)])), orders = [];
    const Z = this.zones(pid), cits = this.sites.filter((s) => s.owner === pid && !s.siege && s.rang === 'cit');
    for (const s of cits) if (!load.has(s.index)) { load.set(s.index, this.menAt(s) + this.menTo(s)); room.set(s.index, this.freeRoom(s, moving)); }
    for (const e of this.spare(pid).L) {
      if (versCamps && e.s.depot && !e.f) continue;   // déjà en réserve
      const sea = e.u.cls === 'ship', cout = (g) => d2(e.s, g) + (versCamps ? load.get(g.index) / 1500 : 0);
      // à terre, on reste dans son bloc ; faute de camp dans ce bloc, ses citadelles
      let cibles = sea ? goals : goals.filter((g) => Z(g.index) === Z(e.s.index)); if (!cibles.length && versCamps) cibles = cits.filter((g) => Z(g.index) === Z(e.s.index));
      const dest = cibles.filter((g) => room.get(g.index) >= this.roomOf(e.u) && (!sea || g.lv.port > 0)).sort((a, b) => cout(a) - cout(b))[0];
      if (!dest || (dest === e.s && !e.f)) continue;
      orders.push({ ...e, dest }); load.set(dest.index, load.get(dest.index) + (sea ? 0 : e.u.men)); room.set(dest.index, room.get(dest.index) - this.roomOf(e.u));
    }
    return this.dispatch(orders, pid);
  },
  /** Les levées à lancer pour combler ce qui manque, au-delà de ce qui est disponible : trois régiments d'infanterie pour une batterie. */
  recruitPlan(pid = this.player, only = null) {
    const Q = this.quotas(pid), out = [], p = this.polities[pid], g0 = p.gold; p.gold = 1e9;
    let hommes = this.armee(pid); hommes = hommes.max - hommes.men; const pool = {}, slots = new Map(), towns = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer' && !s.siege && (!only || only.has(s.index)));
    const free = (s) => slots.get(s.index) ?? this.levySlots(s) - s.queue.filter((q) => q.kind === 'recruit').length;
    const take = (dest, cls) => {
      const men = CLASSES[cls.split(':')[0]].men, mer = cls.startsWith('ship'); if (!mer && hommes < men) return false;
      // dans la place elle-même, sinon dans une ville sans défense voisine (ses recrues la rejoindront)
      for (const s of [dest, ...towns.filter((s) => s.rang === 'nu' && Z(s.index) === Z(dest.index)).sort((a, b) => d2(dest, a) - d2(dest, b)).slice(0, 8)]) {
        if (free(s) <= 0 || this.recruitReq(s.index, cls, pid)) continue;
        if (cls.startsWith('ship') && s !== dest) continue;
        pool[s.region] ??= this.levyPool(pid, s.region); if (pool[s.region] < men) continue;
        pool[s.region] -= men; if (!mer) hommes -= men; slots.set(s.index, free(s) - 1); out.push({ i: s.index, cls, men, cost: this.recruitCost(pid, cls, s) }); return true;
      }
      return false;
    };
    const rows = Q.rows.filter((r) => !only || only.has(r.s.index));
    const Z = this.zones(pid); if (only) Q.ships = this.spare(pid).L.filter((e) => only.has(e.s.index) && e.u.cls === 'ship').length;
    // les hommes disponibles ne comptent que pour les places de leur bloc
    const dispo = new Map(); for (const e of this.spare(pid).L) if (e.u.cls !== 'ship' && (!only || only.has(e.s.index))) dispo.set(Z(e.s.index), (dispo.get(Z(e.s.index)) || 0) + e.u.men);
    let ships = Q.ships, n = 0;
    for (const r of rows) {
      let lack = r.lack; const z = Z(r.s.index), used = Math.min(dispo.get(z) || 0, lack); dispo.set(z, (dispo.get(z) || 0) - used); lack -= used;
      while (lack > 0) { const art = n % 4 === 3, ok = (art && take(r.s, 'art')) || take(r.s, 'inf') || take(r.s, 'art'); if (!ok) break; lack -= out[out.length - 1].men; n++; }
      let nl = r.navLack; const nu = Math.min(ships, nl); ships -= nu; nl -= nu;
      while (nl > 0 && (take(r.s, 'ship:gue') || take(r.s, 'ship:leg'))) nl--;
    }
    p.gold = g0;
    return { L: out, cost: out.reduce((a, e) => a + e.cost, 0), men: out.reduce((a, e) => a + (e.cls.startsWith('ship') ? 0 : e.men), 0), ships: out.filter((e) => e.cls.startsWith('ship')).length };
  },
  recruitLack(pid = this.player, only = null) {
    const P = this.recruitPlan(pid, only); let n = 0, men = 0, ships = 0;
    for (const e of P.L) if (this.recruit(e.i, e.cls, pid)) { n++; if (e.cls.startsWith('ship')) ships++; else men += e.men; }
    return { n, men, ships, short: n < P.L.length };
  },
  /** Chaque mois : les escadres envoyées dans un port y entrent à l'arrivée. */
  portMonth() {
    for (const f of [...this.forces.values()]) if (f.port != null && !f.route.length && f.at != null) { if (f.at === f.port) this.garrisonForce(f.id); if (this.forces.has(f.id)) f.port = null; }
  },
  menAt(s) { return this.garrisonUnits(s).reduce((a, u) => a + (u.cls === 'ship' ? 0 : u.men), 0); },
  menTo(s) { let n = 0; for (const f of this.forces.values()) if (f.garde === s.index && f.owner === s.owner) n += this.forceUnits(f).reduce((a, u) => a + (u.cls === 'ship' ? 0 : u.men), 0); return n; },
  /** Seul départ automatique : les troupes des villes « sans défense » filent vers les places. Tout le reste attend un ordre. */
  concentrate(pid = this.player, notes = null) {
    if (this.polities[pid]?.noAuto) return 0;
    const mine = this.sites.filter((s) => s.owner === pid && (s.rang || s.depot) && s.kind !== 'mer');
    const goals = mine.filter((s) => s.rang !== 'nu' && !s.siege);
    if (!goals.length) return 0;
    const have = new Map(goals.map((s) => [s.index, this.menAt(s) + this.menTo(s) + this.levying(s).men])), moving = new Set();
    let sent = 0; const from = new Set(), to = new Set(), Z = this.zones(pid);
    for (const s of mine.sort((a, b) => this.rankWeight(a) - this.rankWeight(b))) {
      if (s.siege || s.rang !== 'nu' || !s.garrison.length) continue;
      const by = new Map(), paths = new Map();
      for (const u of this.garrisonUnits(s).filter((x) => x.cls !== 'ship').sort((a, b) => (GARNISON[a.cls] ?? 1) - (GARNISON[b.cls] ?? 1))) {
        const lack = (g) => (this.wanted(g) || 0) - have.get(g.index);
        const C = goals.filter((g) => g !== s && Z(g.index) === Z(s.index) && this.freeRoom(g, moving) >= this.roomOf(u));
        // d'abord les places qui manquent de monde ; puis les camps de réserve ; sinon la plus proche
        C.sort((a, b) => (lack(b) > 0) - (lack(a) > 0) || !!b.depot - !!a.depot || d2(s, a) - d2(s, b));
        let dest = null, path = null;
        for (const g of C.slice(0, 5)) { if (!paths.has(g.index)) paths.set(g.index, this.wayHome(s.index, g.index, pid)); if (paths.get(g.index)) { dest = g; path = paths.get(g.index).path; break; } }
        if (!dest) continue;
        (by.get(dest) || by.set(dest, { units: [], path }).get(dest)).units.push(u.id);
        have.set(dest.index, have.get(dest.index) + u.men);
      }
      for (const [dest, e] of by) {
        const f = this.createForce(pid, e.units, s.index);
        f.name = this.forceName(f, 'renfort', dest.name); f.garde = dest.index; f.gardeMode = 'proche';
        this.marcheForcee(f, e.path, dest);
        sent += e.units.length; from.add(s.name); to.add(dest.name);
      }
    }
    const noms = (S) => [...S].slice(0, 3).join(', ') + (S.size > 3 ? '…' : '');
    if (sent) { this.recompute(); if (notes && pid === this.player) notes.push({ type: 'move', text: `${sent} régiment${sent > 1 ? 's quittent' : ' quitte'} ${noms(from)} (sans défense) pour ${noms(to)}` }); }
    return sent;
  },
  /** Les armées d'un royaume avec qui l'on n'est plus en guerre quittent nos terres sur-le-champ. */
  sendHome(notes = null) {
    let n = 0;
    for (const f of [...this.forces.values()]) {
      const pid = f.owner; if (pid === this.player || f.at == null || f.route.length || this.isFleet(f)) continue;
      const here = this.sites[f.at]; if (here.owner !== this.player || this.atWar(pid, this.player) || this.friendly(pid, this.player)) continue;
      const home = this.sites.filter((x) => x.owner === pid && x.kind !== 'pont' && x.kind !== 'mer' && !x.siege).sort((a, b) => d2(here, a) - d2(here, b))[0];
      if (f.mode === 'siege') { f.mode = 'hold'; if (![...this.forces.values()].some((o) => o !== f && o.at === f.at && o.mode === 'siege')) here.siege = null; }
      if (home) { f.at = home.index; f.edge = null; f.route = []; f.mode = 'hold'; f.arrived = false; f.task = null; }
      else for (const id of [...f.units]) this.removeUnit(id);
      n++;
    }
    if (n) { this.dirty = true; notes?.push({ type: 'diplo', p: [this.player], text: `${n} armée${n > 1 ? 's étrangères quittent' : ' étrangère quitte'} vos terres` }); }
    return n;
  },
};
