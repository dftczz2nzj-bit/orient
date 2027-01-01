import { REDOUTE } from './commandants.js';
import { PAR_TERRE } from '../data/cabotage.js';
import { ROAD } from './routes.js';
import { Heap } from './campaign.js';
import { displayBuilding, DEF_BONUS, WALL_BONUS } from '../data/slots.js';
import { POLITIES } from '../data/polities.js';
import { navOf, navSpeed, CLASSES, BEATS, TECH_ART_MIN } from '../data/troops.js';
import { weatherOfSite, edgeClosed } from '../climat.js';
import { CANONS } from './charroi.js';
import { clamp, KM, deLieu } from './util.js';

const BEATEN_BY = { cav: 'inf', art: 'cav', inf: 'art' };
const COUNTER = { att: 'def', def: 'man', man: 'att' };

/** Ce que gagne le défenseur quand l'attaquant a dû franchir un fleuve. */
export const FRANCHIR = 0.3;
export const war = {
  // ---------- armées de départ ----------
  initArmies() { for (const pid of Object.keys(this.polities)) this.initArmiesFor(pid); },
  initArmiesFor(pid) {
    {
      const owned = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont');
      if (!owned.length) return;
      for (const s of owned) if ((s.tier <= 2 || s.lv.def >= 2) && (s.lv.urb >= 1 || s.lv.def >= 1)) this.makeUnit(pid, 'inf', s, { vet: 0 });
      const ranked = [...owned].sort((a, b) => this.weight(b) * 10 + b.lv.urb + b.lv.def - (this.weight(a) * 10 + a.lv.urb + a.lv.def));
      const pts = this.points(pid, true);
      const S = clamp(Math.round(Math.sqrt(pts) / 1.1), 3, 14);
      const armies = pts > 120 ? 2 : 1;
      for (let k = 0; k < armies; k++) {
        const s = ranked[k * 3] || ranked[0];
        const ids = [];
        for (let i = 0; i < Math.ceil(S * 0.5); i++) ids.push(this.makeUnit(pid, 'inf', s, { cult: this.cultOf(pid) }).id);
        for (let i = 0; i < Math.ceil(S * 0.3); i++) ids.push(this.makeUnit(pid, 'cav', s, { cult: this.cultOf(pid) }).id);
        if (s.tech >= TECH_ART_MIN) for (let i = 0; i < Math.ceil(S * 0.15); i++) ids.push(this.makeUnit(pid, 'art', s, { cult: this.cultOf(pid) }).id);
        if (this.recruitReq(s.index, 'spe', pid, true) !== 'Bâtiment de la spécialité requis' && POLITIES[pid].culture !== 'eu') ids.push(this.makeUnit(pid, 'spe', s).id);
        const gen = this.generalsOf(pid).find((g) => !g.force) || this.newGeneral(pid);
        this.createForce(pid, ids, s.index, gen.id);
      }
      const port = ranked.find((s) => s.lv.port >= 1 && s.coastal) || (POLITIES[pid].culture === 'eu' ? ranked.find((s) => s.coastal) : null);
      if (port) {
        const n = POLITIES[pid].culture === 'eu' ? 3 : 1;
        const ids = []; for (let i = 0; i < n; i++) ids.push(this.makeUnit(pid, i === 2 ? 'ship:leg' : 'ship:gue', port).id);
        const adm = this.idleOf(pid, 'sea')[0]; this.createForce(pid, ids, port.index, adm && adm.sea >= 3 ? adm.id : null);
      }
    }
  },

  // ---------- forces ----------
  createForce(owner, uids, siteIdx, gid) {
    const id = this.newId('f');
    const f = { id, owner, units: [...uids], general: gid || null, at: siteIdx, route: [], edge: null, provisions: 3, morale: 70, away: 0, stance: 'ask', mode: 'hold', siegeMode: 'auto', pillage: false, name: '' };
    for (const uid of uids) {
      const u = this.units.get(uid);
      if (u.site != null) { const s = this.sites[u.site]; s.garrison = s.garrison.filter((x) => x !== uid); u.site = null; }
      u.force = id;
    }
    if (gid) { const g = this.gen.get(gid); g.force = id; g.since = this.t; }
    f.name = this.forceName(f, this.isFleet(f) ? 'flotte' : 'armée', this.sites[siteIdx].name);
    this.forces.set(id, f);
    return f;
  },
  /** Nom d'une force : flotte ou armée, et son lieu de départ. Deux forces d'un royaume n'ont jamais le même : la suivante devient la 2e, la 3e… */
  forceName(f, kind, place) {
    const used = new Set(); for (const o of this.forces.values()) if (o.owner === f.owner && o.id !== f.id) used.add(o.name);
    const base = `${kind} ${deLieu(place)}`; let n = 1, s = base[0].toUpperCase() + base.slice(1); while (used.has(s)) s = `${++n}e ${base}`; return s;
  },
  /** Parties d'avant : « Armée de Agra » pour une flotte comme pour une armée. */
  renameOld() {
    const seen = []; for (const f of this.forces.values()) { const m = /^(Armée|Détachement) de (.+)$/.exec(f.name || ''); seen.push([f, m && this.sites.some((s) => s.name === m[2]) ? m[2] : this.forceSite(f).name, m?.[1] === 'Détachement']); f.name = ''; }
    for (const [f, place, det] of seen) f.name = this.forceName(f, this.isFleet(f) ? (det ? 'escadre' : 'flotte') : det ? 'détachement' : 'armée', place);
  },
  removeForce(fid) {
    const f = this.forces.get(fid);
    if (!f) return; this.butinSuit(f);
    if (f.general) { const g = this.gen.get(f.general); if (g) g.force = null; }
    this.forces.delete(fid);
  },
  forceUnits(f) { return f.units.map((id) => this.units.get(id)).filter(Boolean); },
  forceMen(f) { return this.forceUnits(f).reduce((a, u) => a + u.men, 0); },
  isFleet(f) { return this.forceUnits(f).some((u) => u.cls === 'ship'); },
  forceSite(f) {
    if (f.at != null) return this.sites[f.at];
    return this.sites[f.edge.done < f.edge.km / 2 ? f.edge.from : f.edge.to];
  },
  forceSpeed(f, site = null, month = this.month) {
    const us = this.forceUnits(f);
    const fleet = us.some((u) => u.cls === 'ship');
    let v = Math.min(...us.filter((u) => (fleet ? u.cls === 'ship' : true)).map((u) => CLASSES[u.cls].speed * (u.cls === 'ship' ? navSpeed(u) : 1)));
    const g = f.general ? this.gen.get(f.general) : null;
    v *= 1 + 0.05 * (g ? (fleet ? g.sea : g.march) : 0);
    { const ws = weatherOfSite(site || this.forceSite(f), month); v *= fleet ? ws.sea : ws.speed; } // météo de la région : neige, boue, pluies, crues, chaleur, tempêtes
    if (fleet) v *= 1 + 0.1 * this.palaceLv(f.owner, 'cartes');
    if (f.butin) v *= 1 - this.butinPoids(f); if (!g) v *= 0.85; if (f.haste && !fleet) v *= 1.5;
    return v;
  },
  generalOf(f) { return f.general ? this.gen.get(f.general) : null; },
  /** Confiance d'une force : tempérament du général (stable) + élan des victoires récentes. 0,6 prudent … 1,4 audacieux. */
  confidence(f) {
    const g = f ? this.generalOf(f) : null;
    if (!g) return 1;
    if (g.bold == null) { let h = 0; for (const ch of g.id) h = (h * 31 + ch.charCodeAt(0)) % 997; g.bold = 0.75 + (h % 51) / 100; }
    return clamp(g.bold + (g.conf || 0), 0.6, 1.5);
  },
  addToForce(uid, fid) {
    const u = this.units.get(uid); const f = this.forces.get(fid);
    if (!u || !f || u.site == null || f.at !== u.site || u.owner !== f.owner) return false;
    const s = this.sites[u.site]; s.garrison = s.garrison.filter((x) => x !== uid);
    u.site = null; u.force = fid; f.units.push(uid);
    this.emit(false); return true;
  },
  splitForce(fid, uids) {
    const f = this.forces.get(fid);
    if (!f || f.at == null || !uids.length || uids.length >= f.units.length) return null;
    f.units = f.units.filter((x) => !uids.includes(x));
    if (this.sites[f.at].kind === 'mer') { const nav = (l) => l.some((id) => this.units.get(id)?.cls === 'ship'); if (!nav(uids) || !nav(f.units)) return null; }   // au large, pas de troupes sans navire
    const nf = { ...f, id: this.newId('f'), units: [...uids], general: null, route: [], edge: null, mode: 'hold', task: null, taskN: 0, auto: null };
    for (const uid of uids) this.units.get(uid).force = nf.id;
    nf.name = this.forceName(nf, this.isFleet(nf) ? 'escadre' : 'détachement', this.sites[nf.at].name);
    this.forces.set(nf.id, nf); this.emit(false);
    return nf;
  },
  /** Débarque les troupes terrestres d'une flotte dans le même lieu. */
  disembark(fid) {
    const f = this.forces.get(fid);
    if (!f || f.at == null || !this.canEnter(f.owner, this.sites[f.at].owner)) return null;
    const land = this.forceUnits(f).filter((u) => u.cls !== 'ship').map((u) => u.id);
    if (!land.length || land.length === f.units.length) return null;
    return this.splitForce(fid, land);
  },
  /** Places de soldats encore libres à bord. */
  holdOf(f) { return this.forceUnits(f).reduce((a, u) => a + (u.cls === 'ship' ? navOf(u).hold : -u.men), 0); },
  /** Embarque une force terrestre sur une flotte amie présente dans le même port. */
  embark(landFid, fleetFid) {
    const L = this.forces.get(landFid); const F = this.forces.get(fleetFid);
    if (!L || !F || L.at == null || L.at !== F.at || L.owner !== F.owner || this.isFleet(L) || !this.isFleet(F)) return false; if (!this.polities[L.owner].ai && this.forceMen(L) > this.holdOf(F)) return false;
    for (const uid of L.units) { this.units.get(uid).force = F.id; F.units.push(uid); }
    if (L.general && !F.general) { F.general = L.general; this.gen.get(L.general).force = F.id; L.general = null; }
    L.units = []; this.removeForce(L.id); this.emit(false); return true;
  },
  mergeForces(a, b) {
    const fa = this.forces.get(a); const fb = this.forces.get(b);
    if (!fa || !fb || fa.at == null || fa.at !== fb.at || fa.owner !== fb.owner) return false;
    for (const uid of fb.units) { const u = this.units.get(uid); if (!u) continue; u.force = a; fa.units.push(uid); }
    if (fb.butin) { this.chargerButin(fa, fb.butin); fb.butin = null; } fb.units = []; this.removeForce(b); this.emit(false); return true;
  },
  /** Les armées d'un même royaume parties du même point avec le même but n'en font plus qu'une : moins à calculer et à dessiner. */
  reunirConvois() {
    const M = new Map(); let n = 0;
    for (const f of [...this.forces.values()]) {
      if (!(f.route.length || f.edge || f.rally != null) || f.mode === 'siege' || this.isFleet(f)) continue;
      const ou = f.edge ? `${f.edge.from}>${f.edge.to}:${Math.round(f.edge.done)}` : f.at;
      const k = [f.owner, ou, f.route.join('.'), f.rally ?? '', f.garde ?? '', f.mode, f.task || '', f.auto || '', f.grp ?? '', f.role || '', f.stance, f.pillage].join('|');
      const a = M.get(k); if (!a || (a.general && f.general)) { if (!a) M.set(k, f); continue; }
      const ha = this.forceMen(a), hf = this.forceMen(f), t = ha + hf || 1;
      a.morale = Math.round((a.morale * ha + f.morale * hf) / t); a.provisions = Math.round(((a.provisions * ha + f.provisions * hf) / t) * 10) / 10;
      if (!a.general && f.general) { a.general = f.general; const G = this.gen.get(f.general); if (G?.force === f.id) G.force = a.id; f.general = null; }
      for (const id of f.units) { const u = this.units.get(id); if (u) { u.force = a.id; a.units.push(id); } }
      f.units = []; this.removeForce(f.id); n++;
    }
    return n;
  },
  garrisonForce(fid) {
    const f = this.forces.get(fid);
    if (!f || f.at == null) return false;
    const s = this.sites[f.at];
    if (s.owner !== f.owner) return false;
    for (const uid of [...f.units]) {
      const u = this.units.get(uid);
      if (this.garrisonLoad(s) + (u.cls === 'ship' ? 1 : u.max / CLASSES[u.cls].men) > this.garrisonCap(s) + 0.001) continue;
      u.force = null; u.site = s.index; s.garrison.push(uid);
      f.units = f.units.filter((x) => x !== uid);
    }
    if (!f.units.length) this.removeForce(fid);
    this.emit(false); return true;
  },
  // ---------- puissance ----------
  unitPower(u, cadres = 1) {
    let p = (u.men / 100) * CLASSES[u.cls].k * this.quality(u) * this.forceEtr(u, cadres);
    if (u.cls === 'inf') p *= 1 + this.nv(u.owner, 'infPower') / 100; else if (u.cls === 'ship') p *= navOf(u).k;
    return p;
  },
  forcePower(f) { return this.unitsPower(this.forceUnits(f)); },
  unitsPower(us, c = this.cadresDe(us)) { return us.reduce((a, u) => a + this.unitPower(u, c), 0); },

  // ---------- itinéraires ----------
  edgeKm(from, to, e) { const a = this.sites[from]; const b = this.sites[to]; return e.kind === 'sea' ? e.km : e.km * (this.isRough(a) || this.isRough(b) ? 1.5 : 1) * ROAD[e.rl ?? 1].k; },
  /** Plus court chemin (en km) : { path, km } ou null. */
  // ---------- réseau maritime : cabotage ouvert à tous, grandes traversées réservées aux grandes puissances ----------
  coastIdx() { return this._coast || (this._coast = this.sites.filter((s) => s.coastal && s.kind !== 'pont' && s.kind !== 'mer').map((s) => s.index)); },
  /** Peut-on franchir les liaisons « ocean » (haute mer) ? Européens, ou grande puissance (110 points ou plus) ayant au moins trois lieux côtiers. */
  oceanCapable(pid) {
    if (!pid) return true;
    if (this._ocT !== this.t) { this._ocT = this.t; this._oc = new Map(); }
    if (this._oc.has(pid)) return this._oc.get(pid);
    const P = POLITIES;
    let ok = !!P[pid] && (P[pid].culture === 'eu' || this.palaceLv(pid, 'cartes') >= 3);
    if (!ok && P[pid]) { let coast = 0; for (const s of this.sites) if (s.owner === pid && s.coastal && s.kind !== 'pont') coast++; ok = coast >= 3 && this.points(pid, true) >= 110; }
    this._oc.set(pid, ok);
    return ok;
  },
  seaNet() {
    if (this._sn) return this._sn;
    const n = this.sites.length, adj = Array.from({ length: n }, () => []);
    for (const r of this.roads) if (r.kind === 'sea' || r.kind === 'ocean') { adj[r.a].push({ to: r.b, ocean: r.kind === 'ocean', km: r.km }); adj[r.b].push({ to: r.a, ocean: r.kind === 'ocean', km: r.km }); }
    // cabotage : deux ports distants de moins de ~450 km sont reliés le long de la côte, même sans liaison dessinée
    const co = this.coastIdx(), has = adj.map((l) => new Set(l.map((e) => e.to)));
    for (let a = 0; a < co.length; a++) for (let b = a + 1; b < co.length; b++) {
      const i = co[a], j = co[b];
      if (has[i].has(j) || PAR_TERRE.has([this.sites[i].name, this.sites[j].name].sort().join('|'))) continue;
      const d = Math.hypot(this.sites[i].x - this.sites[j].x, this.sites[i].y - this.sites[j].y);
      if (d <= 4) { const km = d * KM * 1.25; adj[i].push({ to: j, ocean: false, km }); adj[j].push({ to: i, ocean: false, km }); has[i].add(j); has[j].add(i); }
    }
    return (this._sn = this.isthmesMer(adj));
  },
  /** Distances maritimes (km) depuis un port, selon que la haute mer est permise ou non. */
  seaDist(src, cap) {
    const key = src * 2 + (cap ? 1 : 0);
    const c = this._sd || (this._sd = new Map());
    if (c.has(key)) return c.get(key);
    const adj = this.seaNet(), n = this.sites.length, dist = new Float64Array(n).fill(Infinity), done = new Uint8Array(n);
    dist[src] = 0;
    for (;;) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = 1;
      for (const e of adj[u]) { if (e.ocean && !cap) continue; const d = dist[u] + e.km; if (d < dist[e.to]) dist[e.to] = d; }
    }
    c.set(key, dist);
    return dist;
  },
  seaKm(a, b, pol) { return this.seaDist(a, this.oceanCapable(pol))[b]; },
  seaEdges(u, pol) {
    if (!this.sites[u].coastal && this.sites[u].kind !== 'mer') return [];
    const d = this.seaDist(u, this.oceanCapable(pol)), C = (this._se ||= new WeakMap()); let L = C.get(d);
    if (!L) C.set(d, L = (this._seaStops ||= [...this.coastIdx(), ...this.sites.filter((s) => s.kind === 'mer').map((s) => s.index)]).filter((v) => v !== u && d[v] < Infinity).map((v) => ({ to: v, kind: 'sea', km: d[v] })));
    return L;
  },
  route(from, to, polity, sea = false, allow = null, anySeason = false, army = null) {
    const n = this.sites.length;
    const dist = new Array(n).fill(Infinity); const prev = new Array(n).fill(-1); const H = new Heap();
    const bacs = sea ? null : this.ferryPour(polity, army, this._fb?.pid === polity ? this._fb : this.ferryBase(polity));
    dist[from] = 0; H.push(0, from);
    while (H.size) {
      const [du, u] = H.pop();
      if (du > dist[u]) continue;
      if (u === to) break;
      for (const e of sea ? this.seaEdges(u, polity) : this.adj[u]) {
        if (sea ? e.kind !== 'sea' : e.kind !== 'land') continue;
        if (!sea && !anySeason && edgeClosed(this.sites[u], this.sites[e.to], this.month)) continue; // col fermé par la neige
        const t = this.sites[e.to];
        if (!sea && !this.canEnter(polity, t.owner) && t.owner !== allow) continue;   // la mer est à tous : on mouille au large de n'importe quel port
        const d = dist[u] + this.edgeKm(u, e.to, e) / (sea ? 1 : this.relayMul(polity, u));
        if (d < dist[e.to]) { dist[e.to] = d; prev[e.to] = u; H.push(d, e.to); }
      }
      // d'un embarcadère à l'autre, en barge
      if (!sea) for (const e of [...this.riverNbrs(polity, u), ...bacs(u)]) { const d = dist[u] + e.len; if (d < dist[e.to]) { dist[e.to] = d; prev[e.to] = u; H.push(d, e.to); } }
    }
    if (dist[to] === Infinity) return null;
    const path = []; for (let v = to; v !== from; v = prev[v]) path.unshift(v);
    return { path, km: dist[to] };
  },
  orderMove(fid, to) {
    const f = this.forces.get(fid);
    if (!f || f.at == null) return null;
    const r = this.route(f.at, to, f.owner, this.isFleet(f), null, false, this.isFleet(f) ? null : f);
    if (!r) return null;
    delete f.ferry; delete f.rally; delete f.port; delete f.expl; f.grp = null; f.garde = null; f.route = r.path; f.mode = 'move'; f.task = null; f.taskN = 0; f.auto = null;
    f.eta = this.marchEta(f, r.path).m;
    this.emit(false);
    return r;
  },
  stopForce(fid) { const f = this.forces.get(fid); if (f) { delete f.expl; f.auto = null; f.grp = null; f.garde = null; f.route = []; if (f.at != null) f.mode = 'hold'; this.emit(false); } },

  // ---------- mouvement mensuel ----------
  moveForces(notes) {
    for (const f of this.forces.values()) {
      f.arrived = false;
      if (f.mode === 'siege') continue;
      if (!f.route.length && !f.edge) continue;
      let budget = this.forceSpeed(f);
      const sea = this.isFleet(f);
      while (budget > 1e-6 && (f.route.length || f.edge)) {
        if (!f.edge) {
          const next = f.route[0];
          const e = sea ? { km: this.seaKm(f.at, next, f.owner) } : this.legOf(f, f.at, next);
          if (e && !sea && !e.river && !e.ferry && edgeClosed(this.sites[f.at], this.sites[next], this.month)) {
            if (f.owner === this.player) notes.push({ type: 'move', text: `${f.name} : col fermé par la neige vers ${this.sites[next].name}` });
            break; // on attend la belle saison au pied du col
          }
          if (!e || (!sea && !this.canEnter(f.owner, this.sites[next].owner))) {
            if (f.owner === this.player) notes.push({ type: 'move', text: `${f.name} : route fermée vers ${this.sites[next].name}` });
            f.route = []; f.mode = 'hold'; break;
          }
          const km = sea ? e.km : e.len;
          if (!Number.isFinite(km)) { f.route = []; f.mode = 'hold'; break; }   // plus de passage par mer
          f.edge = { from: f.at, to: next, km, done: 0, ...(e.river ? { river: true } : {}), ...(e.ferry ? { ferry: true } : {}) };
          f.at = null;
        }
        const step = Math.min(budget, f.edge.km - f.edge.done);
        if (sea) this.lanes.set(`${Math.min(f.edge.from, f.edge.to)}|${Math.max(f.edge.from, f.edge.to)}`, { a: f.edge.from, b: f.edge.to, t: this.t, owner: f.owner });
        f.edge.done += step; budget -= step;
        if (f.edge.done >= f.edge.km - 1e-6) {
          const to = f.edge.to; if (!sea && !f.edge.river && !f.edge.ferry) this.marchStep(f, f.edge.from, to);
          if (!sea) { const de = f.edge.from, pont = this.sites[de].kind === 'pont' && this.sites[de].owner === f.owner; if (!f.edge.river && !f.edge.ferry && !pont && this.franchit(de, to)) f.traverse = to; else delete f.traverse; }   // il a fallu passer le fleuve pour arriver là
          f.at = to; f.edge = null; f.route.shift(); f.arrived = true;
          if (this.arrive(f, this.sites[to], notes)) break;
        }
      }
      if (!f.route.length && !f.edge && f.mode === 'move') f.mode = 'hold';
    }
    this.rallyArrive(notes);
  },
  aFranchi(f, site) { return !!(f && site && f.traverse === site.index && site.kind !== 'pont'); },
  /** Retourne vrai si la marche s'arrête (siège ou combat). */
  arrive(f, site, notes) {
    if (this.cachee(site)) return false;   // rien à prendre : on passe
    if (site.owner && this.atWar(f.owner, site.owner)) {
      const hostileForce = [...this.forces.values()].some((o) => o !== f && o.at === site.index && this.atWar(f.owner, o.owner));
      if (hostileForce) { f.route = []; f.mode = 'hold'; return true; }
      const defended = this.garrisonUnits(site).length > 0 || this.defDe(site) > 0 || this.murDe(site) > 0;
      if (!defended && site.pop < 150) { this.capture(f, site, notes, false); f.route = []; f.mode = 'hold'; return true; }
      if (f.role === 'field') { f.route = []; f.mode = 'hold'; return true; }
      f.route = []; f.mode = 'siege';
      if (!site.siege) site.siege = { breach: 0, months: 0, starve: 0 };
      if (f.owner === this.player || site.owner === this.player) notes.push({ type: 'siege', sg: 1, site: site.index, text: `Siège de ${site.name} par ${this.polityName(f.owner)}` });
      return true;
    }
    return false;
  },

  // ---------- ravitaillement, moral ----------
  foodNeed(f) {
    let need = 0;
    for (const u of this.forceUnits(f)) need += (u.men / 100) * 0.5 * (u.cls === 'cav' || u.cls === 'art' ? 2 : 1);
    return need * (1 + this.nv(f.owner, 'provisions') / 100);
  },
  supplyMonth(f, notes) {
    const us = this.forceUnits(f);
    if (!us.length) return;
    const site = this.forceSite(f);
    const need = this.foodNeed(f);
    const friendly = site.owner && this.friendly(f.owner, site.owner) && !(f.mode === 'siege');
    const fleet = this.isFleet(f);
    const g = this.generalOf(f);
    let got = 0;
    if (fleet && f.at != null && friendly && site.lv.port > 0) { got = need; f.provisions = 3; }
    else if (friendly && !fleet) got = need; // dépôts et réquisitions en territoire ami (coût inclus dans l'entretien)
    else if (friendly) got = need * 0.6;
    else if (!fleet) {
      const mult = this.forageMul(site);
      const avail = this.isScorched(site) ? 0 : Math.max(0, site.food) * mult * (1 + 0.04 * (g ? g.march : 0));
      got = Math.min(avail, need); site.food -= got / mult;
      if (got > 0 && site.owner !== f.owner) site.content = Math.max(0, site.content - 2);
    }
    // convois : une vraie route depuis la ville amie la plus proche
    if (friendly) f.conv = null; else if (got < need && (!fleet || f.at != null)) got += this.supplyBy(f, need - got, notes); else f.conv = null;
    const short = need > 0 ? 1 - got / need : 0;
    let starving = false;
    if (short > 0.1) {
      f.provisions = Math.max(0, f.provisions - short);
      if (f.provisions <= 0) starving = true;
    } else if (friendly) f.provisions = Math.min(3, f.provisions + 3);
    else f.provisions = Math.min(3, f.provisions + 0.3);
    if (starving) {
      this.warWear(f.owner, us.reduce((a, u) => a + u.men * 0.08, 0)); for (const u of us) u.men = Math.max(10, Math.round(u.men * 0.92));
      if (f.owner === this.player) notes.push({ type: 'supply', force: f.id, text: `${f.name} manque de vivres` });
      if (!friendly && f.mode !== 'siege' && !f.route.length && !f.edge) this.retreat(f);
    }
    // renforts : les unités blessées se remplissent depuis la réserve du lieu ami
    if (friendly && f.at != null && site.owner) {
      for (const u of us) {
        if (u.men >= u.max || site.reserve < 20) continue;
        const add = Math.min(u.max - u.men, Math.round(u.max * 0.12), site.reserve);
        u.men += add; this.dilute(u, add); site.reserve -= add; site.pop = Math.max(0, site.pop - add);
      }
    }
    // maladie en mousson pour les Européens hors des grandes villes
    if (this.isSoaked(site) && !(friendly && site.lv.urb >= 3)) {
      for (const u of us) if (u.cult === 'eu') { const w0 = u.men; u.men = Math.max(10, Math.round(u.men * (1 - 0.015 * (1 - u.tech / 80)))); this.warWear(f.owner, w0 - u.men); }
    }
    // moral
    const pol = this.polities[f.owner];
    const why = [], add = (n, v) => { if (Math.abs(v) >= 0.05) why.push([n, v]); }; let m = f.morale;
    if (!starving && short <= 0.1) add('Retour à l’équilibre, selon le chef', clamp((55 + (g ? g.cha : 2) * 3 - m) * 0.15, -3, 3));
    if (f.at != null && friendly && !f.route.length && f.mode !== 'siege') add('Repos en pays ami', 10); if (pol.unpaid > 0) add('Soldes impayées', -10); if (starving) add('Famine', -10); add('Soldats d’autres cultures', clamp(5 * this.troopMood(f), -4, 2));   // le chef compte
    if (!friendly) f.away++; else f.away = 0; if (f.away > 6) add('Trop longtemps loin du pays', -Math.min(3, f.away - 6)); for (const x of why) m += x[1]; f.why = why;
    f.morale = clamp(Math.round(m), 0, 100);
    if (f.garde != null || f.port != null) f.morale = Math.max(30, f.morale);   // un renfort marche vers une garnison : il ne se débande pas
    if (f.morale <= 0) {
      if (f.owner === this.player) notes.push({ type: 'supply', text: `${f.name} s’est dispersée faute de moral` });
      for (const id of [...f.units]) this.removeUnit(id);
      this.removeForce(f.id);
    }
  },

  // ---------- batailles ----------
  rival(a, b) { return a !== b && this.atWar(a, b); },
  /** Une armée qui en traque une autre la rejoint quand elle passe à sa portée sur la même route : on ne lui échappe plus en changeant d'étape. */
  rattraper() {
    for (const f of this.forces.values()) {
      if (!f.traque) continue; const o = this.forces.get(f.traque); if (!o || !this.atWar(f.owner, o.owner) || this.isFleet(o) || (f.owner === this.player && !f.grp && !f.auto)) { f.traque = null; continue; } if (f.mode === 'siege' || (f.at != null && f.at === o.at)) continue;
      const bouts = (x) => (x.at != null ? [x.at] : [x.edge.from, x.edge.to]), A = bouts(f), B = bouts(o); if (f.edge?.ferry || o.edge?.ferry || f.edge?.river || o.edge?.river) continue;
      if (!A.some((i) => B.includes(i)) && !A.some((i) => B.some((j) => this.adj[i].some((e) => e.to === j && e.kind === 'land')))) continue; const s = this.sites[o.at ?? o.edge.to]; if (s.owner && (this.atWar(f.owner, s.owner) || !this.canEnter(f.owner, s.owner))) continue;   // on ne le suit pas dans ses murs
      const [x, y] = this.forcePos(f), [u, v] = this.forcePos(o), vite = this.forceSpeed(f), lent = this.forceSpeed(o); if (Math.hypot(x - u, y - v) > clamp(0.45 * vite * Math.min(1.3, vite / Math.max(0.1, lent)), 0.4, 1.6)) continue;
      f.arrived = true; f.at = o.at; f.edge = o.edge ? { ...o.edge } : null; f.route = o.edge ? [o.edge.to] : []; f.mode = o.edge ? 'move' : 'hold';
    }
  },
  /** Rencontres : mêmes lieux, ou croisement sur une route. */
  findBattles() {
    const list = []; this.rattraper();
    const fs = [...this.forces.values()];
    const bySite = new Map();
    for (const f of fs) if (f.at != null) { const a = bySite.get(f.at) || []; a.push(f); bySite.set(f.at, a); }
    for (const [at, arr] of bySite) {
      for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) {
        if (this.atWar(arr[i].owner, arr[j].owner)) {
          const [a, d] = arr[i].arrived && !arr[j].arrived ? [arr[i], arr[j]] : arr[j].arrived && !arr[i].arrived ? [arr[j], arr[i]] : [arr[i], arr[j]];
          list.push({ att: a, def: d, site: this.sites[at], edge: null });
        }
      }
    }
    for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
      const a = fs[i], b = fs[j];
      if (!a.edge || !b.edge || !this.atWar(a.owner, b.owner)) continue;
      if (a.edge.from === b.edge.from && a.edge.to === b.edge.to && (a.traque === b.id || b.traque === a.id) && Math.abs(a.edge.done - b.edge.done) < 0.4) { const [p, q] = a.traque === b.id ? [a, b] : [b, a]; list.push({ att: p, def: q, site: null, edge: q.edge }); continue; }
      const same = a.edge.from === b.edge.to && a.edge.to === b.edge.from;
      if (!same) continue;
      if (a.edge.done + b.edge.done >= a.edge.km - 1e-6) list.push({ att: a, def: b, site: null, edge: a.edge });
    }
    // en mer, une flotte qui patrouille, bloque ou court la mer intercepte celles qui passent à portée
    for (const a of fs) { if (a.at == null || !['pat', 'bloc', 'crs'].includes(a.task) || !this.isFleet(a)) continue; const s = this.sites[a.at], fast = this.forceUnits(a).some((u) => u.nav === 'leg');
      for (const b of fs) { if (!b.edge || !this.atWar(a.owner, b.owner) || !this.isFleet(b)) continue; const [x, y] = this.forcePos(b); if (Math.hypot(x - s.x, y - s.y) < 3 && this.rand() < (fast ? 0.8 : 0.5) && this.forcePower(a) > 0.6 * this.forcePower(b)) { list.push({ att: a, def: b, site: null, edge: b.edge, near: s }); break; } } }
    return list;
  },
  /** Qui décide au combat : le général de l'armée, à défaut le maréchal de son groupe. */
  battleChief(f) { const G = f.grp ? this.groupOf(f) : null; return this.generalOf(f) || (G ? this.marshalOf(G) : null) || null; },
  chooseStance(f, enemyStance, force) {
    const g = this.battleChief(f);
    const tact = g ? this.command(f, g) : 2;
    if (!g && f.stance && f.stance !== 'ask' && f.stance !== 'auto') return f.stance;   // un chef choisit toujours lui-même
    const us = this.forceUnits(f);
    const tot = this.unitsPower(us) || 1;
    const share = (c) => this.unitsPower(us.filter((u) => u.cls === c)) / tot;
    let pick = share('cav') > 0.3 ? 'man' : share('art') > 0.3 ? 'def' : 'att';
    const r = this.rand();
    if (r < 0.25) pick = ['att', 'def', 'man'][Math.floor(this.rand() * 3)];
    if (enemyStance && this.rand() < 0.1 + 0.05 * tact) pick = COUNTER[enemyStance];
    return pick;
  },
  sidePower(us, enemyUs, stance, estance, ctx, defending) {
    const tot = this.unitsPower(enemyUs) || 1;
    const eshare = (c) => this.unitsPower(enemyUs.filter((u) => u.cls === c)) / tot;
    let P = 0; const cadres = this.cadresDe(us);
    for (const u of us) {
      let p = this.unitPower(u, cadres);
      const c = u.cls;
      if (BEATS[c]) p *= 1 + 0.3 * eshare(BEATS[c]);
      if (BEATEN_BY[c]) p *= 1 - 0.3 * eshare(BEATEN_BY[c]);
      if (c === 'art' && ctx.site && this.isSoaked(ctx.site)) p *= 0.8;
      if (c === 'art' && defending) p *= 1.25;
      P += p;
    }
    if (stance === 'att' && estance === 'man' || stance === 'def' && estance === 'att' || stance === 'man' && estance === 'def') P *= 1.25;
    else if (estance === 'att' && stance === 'man' || estance === 'def' && stance === 'att' || estance === 'man' && stance === 'def') P *= 0.8;
    return P;
  },
  /** Résout un combat entre deux groupes d'unités. Retourne le rapport. */
  fight(attF, defF, ctx = {}) {
    const attUs = attF ? this.forceUnits(attF) : ctx.attUnits;
    const defUs = [...(defF ? this.forceUnits(defF) : []), ...(ctx.garrison || [])];
    const sa = this.chooseStance(attF || { stance: 'auto', units: [] }, null);
    const sd = this.chooseStance(defF || { stance: 'auto', units: [] }, sa);
    const ga = attF ? this.generalOf(attF) : null; const gd = defF ? this.generalOf(defF) : null;
    const site = ctx.site;
    const attOwner = attF ? attF.owner : (ctx.attOwner || null);
    let defBonus = 1;
    if (site && !ctx.sortie) {
      // les murs ne protègent que la garnison : une armée campée dehors n'en profite pas ; les brèches les affaiblissent
      const gp = this.unitsPower(ctx.garrison || []), dp = defF ? this.forcePower(defF) : 0;
      defBonus += this.fortBonus(site) * (gp + dp > 0 ? gp / (gp + dp) : 1);
      if (this.isRough(site)) defBonus += 0.2;
      if (site.kind === 'pont') defBonus += 0.3;
      else if (this.aFranchi(attF, site)) defBonus += FRANCHIR;
    } else if (ctx.rough) defBonus += 0.15;
    const mA = attF ? 0.7 + 0.5 * attF.morale / 100 : 1; const mD = defF ? 0.7 + 0.5 * defF.morale / 100 : 1;
    let PA = this.sidePower(attUs, defUs, sa, sd, ctx, false) * (ctx.sortie ? 0.6 : 1) * (1 + 0.04 * this.command(attF, ga)) * mA * (0.9 + 0.2 * this.rand());
    let PD = this.sidePower(defUs, attUs, sd, sa, ctx, true) * (1 + 0.04 * this.command(defF, gd)) * mD * defBonus * (0.9 + 0.2 * this.rand());
    if (site && attF && defF && !this.isFleet(attF) && !this.isFleet(defF)) { PA *= this.gunHelp(attF.owner, site); PD *= this.gunHelp(defF.owner, site); }   // canons des navires proches
    PA *= 1 + 0.12 * this.troopMood(attF); PD *= 1 + 0.12 * this.troopMood(defF);
    PA *= this.taskPower(attF, false, site); PD *= this.taskPower(defF, true, site);
    const ambush = defF && defF.task === 'amb' && defF.taskN >= 1; if (defF && defF.task === 'amb') { defF.task = null; defF.taskN = 0; }
    const attWins = PA > PD;
    const Pw = Math.max(PA, PD), Pl = Math.min(PA, PD) || 1;
    const r = Pw / Math.max(1, Pl);
    if (attF && defF) { const pp = this.pair(attF.owner, defF.owner); pp.act = this.t; }
    const winUs = attWins ? attUs : defUs, loseUs = attWins ? defUs : attUs;
    const winStance = attWins ? sa : sd;
    let Ll = clamp(0.12 + 0.18 * (1 - 1 / r) + 0.05 * Math.max(0, r - 2), 0.12, 0.45) * (0.85 + 0.3 * this.rand());
    let Lw = clamp((0.05 / Math.pow(r, 0.8)) * (0.85 + 0.3 * this.rand()) * (winStance === 'att' ? 1.3 : 1), 0.015, 0.12);
    const cavShare = this.unitsPower(winUs.filter((u) => u.cls === 'cav')) / (this.unitsPower(winUs) || 1);
    if (cavShare > 0.2 && winStance !== 'def') Ll = Math.min(0.4, Ll * 1.3);
    const chase = attWins ? attF : defF, prey = attWins ? defF : attF; if (chase?.chase && prey) { Ll = Math.min(0.5, Ll * (1.2 + 0.4 * Math.min(1, cavShare * 2))); chase.morale = clamp(chase.morale - 6, 0, 100); prey.morale = clamp(prey.morale - 10, 0, 100); }   // poursuite
    const strength = (us) => { let m = 0, x = 0; for (const u of us) { m += u.men; x += u.max; } return x ? m / x : 0; };
    const casW = this.applyLosses(winUs, Lw);
    const casL = this.applyLosses(loseUs, Ll);
    const winF = attWins ? attF : defF, loseF = attWins ? defF : attF;
    const winG = winF ? this.generalOf(winF) : null, loseG = loseF ? this.generalOf(loseF) : null;
    if (winF) winF.morale = clamp(winF.morale + 15, 0, 100);
    { const e = clamp(Pl / Pw, 0.25, 1); for (const u of winUs) if (u.men > 0) this.addXp(u, 1.1 * e); for (const u of loseUs) if (u.men > 0) this.addXp(u, 0.5); }   // on apprend au feu
    if (loseF) { const us = this.forceUnits(loseF), v = us.reduce((a, u) => a + (u.vet || 0), 0) / (us.length || 1); loseF.morale = clamp(loseF.morale - 25 * (1 - 0.2 * v), 0, 100); }
    if (winG) { this.gainXp(winG, 5 + 15 * Math.min(1.5, Pl / Pw)); winG.conf = clamp((winG.conf || 0) + 0.08, -0.3, 0.3); }
    if (loseG) loseG.conf = clamp((loseG.conf || 0) - 0.12, -0.3, 0.3);
    if (loseG) {
      this.gainXp(loseG, 3);
      if (Ll > 0.26) {
        const x = this.rand();
        if (x < 0.1) { this.farewell(loseG, 'au combat'); loseG.status = 'dead'; loseG.owner = null; loseF.general = null; loseG.force = null; }
        else if (x < 0.25 && winF) { loseG.status = 'captive'; loseG.owner = null; loseG.captured = this.t; loseF.general = null; loseG.force = null; }
      }
    }
    // artillerie prise : elle sert au vainqueur, sur place ou dans son armée
    const maitreV = attWins ? attOwner : defF ? defF.owner : site?.owner, lieuV = site && site.owner === maitreV ? site : null, canons = maitreV ? this.prendreCanons(loseUs.filter((x) => x.cls === 'art' && x.men > 0 && this.units.has(x.id) && this.rand() < (strength(loseUs) < 0.45 ? 1 : CANONS.prise)), maitreV, winF, lieuV) : 0;
    { const wo = attWins ? attOwner : (defF ? defF.owner : (site ? site.owner : null)); const lo = attWins ? (defF ? defF.owner : (site ? site.owner : null)) : attOwner; if (wo && lo) {
      const broken = loseF && (strength(loseUs) < 0.45 || !loseUs.some((u) => u.men > 0));
      this.addScore(wo, lo, 3 + Math.round(16 * Ll) + (broken ? 8 : 0));
      if (broken && loseF) { loseF.morale = Math.min(loseF.morale, 10); }
      if (broken) this._broken = true;
    } }
    this.butinPerdu(loseF, winF, site?.owner);
    const rep = { canons, fleuve: !ctx.sortie && this.aFranchi(attF, site) && site.kind !== 'pont', broken: !!this._broken, turn: this.t, site: site ? site.index : null, att: attOwner, def: defF ? defF.owner : (site ? site.owner : null), attName: attF ? attF.name : '', defName: defF ? defF.name : 'Garnison', winner: attWins ? 'att' : 'def', sa, sd, ambush, casA: attWins ? casW : casL, casD: attWins ? casL : casW, assault: !!ctx.assault };
    this._broken = false;
    return { rep, attWins, loseF, winF, Ll };
  },
  /** Cède au vainqueur jusqu'à n lieux du vaincu, en commençant par ceux qui touchent son territoire. */
  cedeSites(winner, loser, n, notes) {
    let done = 0;
    n = Math.min(n, this.countOwned(loser) - 3); // un traité n'efface pas un royaume : il garde au moins 3 lieux
    for (let k = 0; k < n; k++) {
      let best = null, bs = -1;
      for (const s of this.sites) {
        if (s.owner !== loser || s.kind === 'pont' || this.cachee(s) || this.polities[loser].capital === s.index) continue;   // on ne cède pas sa capitale par traité
        const touch = this.adj[s.index].some((e) => this.sites[e.to].owner === winner);
        if (!touch) continue;
        const sc = this.weight(s) + this.rand();
        if (sc > bs) { bs = sc; best = s; }
      }
      if (!best) break;
      this.giveSite(best, winner, { calm: 18 }); done++;
    }
    if (done) { notes.push({ type: 'capture', p: [winner, loser], lost: loser, text: `${this.polityName(loser)} cède ${done} lieux à ${this.polityName(winner)}` }); this.dirty = true; this.checkAlive(loser, notes); }
    return done;
  },
  /** Ce que vaut la prise d'un lieu au score de guerre : une ferme ou une mine sans défense ne pèse presque rien, un fort compte selon ses murs. */
  prixPrise(s) { return s.car ? (s.lv.def ? 2 + 2 * s.lv.def : 0) : s.kind !== 'ville' && !s.lv.def && !s.wall ? 1 : 3 * this.weight(s); },
  addScore(winner, loser, pts) {
    const pr = this.pair(winner, loser);
    pr.sc = pr.sc || {}; pr.sc[winner] = (pr.sc[winner] || 0) + pts;
  },
  warGap(a, b) { const pr = this.pair(a, b); return ((pr.sc && pr.sc[a]) || 0) - ((pr.sc && pr.sc[b]) || 0) + this.captPts(a, b) - this.captPts(b, a); },
  applyLosses(us, rate) {
    let total = 0;
    for (const u of us) {
      const loss = Math.max(1, Math.round(u.men * rate));
      u.men -= loss; total += loss;
      const wounded = Math.round(loss * 0.4);
      const home = u.origin != null ? this.sites[u.origin] : null;
      if (home && home.owner === u.owner && wounded) { home.reserve = Math.min(home.reserve + wounded, Math.max(home.reserve, Math.round(home.pop * 0.1 + 400))); home.vets += wounded; }
      if (u.men < u.max * 0.15) { u.men = 0; }
    }
    for (const u of us) if (u.men <= 0) this.removeUnit(u.id);
    return total;
  },
  retreat(f) {
    if (!f || !this.forces.has(f.id)) return;
    const start = f.at != null ? f.at : (f.edge.done < f.edge.km / 2 ? f.edge.from : f.edge.to);
    f.edge = null; f.at = start; f.route = []; f.mode = 'hold';
    if (this.isFleet(f)) {
      const ports = this.coastIdx().filter((i) => this.sites[i].owner && this.friendly(f.owner, this.sites[i].owner) && i !== start).sort((a, b) => this.seaKm(start, a, f.owner) - this.seaKm(start, b, f.owner));
      if (ports.length) { const r = this.route(start, ports[0], f.owner, true); if (r) { f.route = r.path; f.mode = 'move'; return; } }
      return;
    }
    // lieu ami le plus proche (en 5 routes)
    const seen = new Set([start]); let frontier = [[start, null]];
    const sea = this.isFleet(f);
    for (let d = 0; d < 5; d++) {
      const next = [];
      for (const [u, first] of frontier) for (const e of this.adj[u]) {
        if ((sea ? e.kind !== 'sea' : e.kind !== 'land') || seen.has(e.to)) continue;
        seen.add(e.to);
        const n = this.sites[e.to];
        const fr = first == null ? e.to : first;
        const enemyThere = [...this.forces.values()].some((o) => o.at === e.to && this.atWar(o.owner, f.owner));
        if (n.owner && this.friendly(f.owner, n.owner) && !enemyThere) { f.route = d === 0 ? [e.to] : this.route(start, e.to, f.owner, sea)?.path || [e.to]; f.mode = 'move'; return; }
        next.push([e.to, fr]);
      }
      frontier = next;
    }
    for (const id of [...f.units]) this.removeUnit(id);
    this.removeForce(f.id);
  },

  /** Résout toutes les batailles du mois ; `ask(info)` renvoie l'ordre du joueur (promesse). */
  async resolveBattles(notes, ask) {
    const list = this.findBattles();
    for (const b of list) {
      if (!this.forces.has(b.att.id) || !this.forces.has(b.def.id)) continue;
      if (this.slip(b.def, b.att) || this.slip(b.att, b.def)) { for (const [f, o] of [[b.def, b.att], [b.att, b.def]]) if ((f.task === 'evit' || f.auto?.k === 'harceler') && f.at !== o.at && (f.owner === this.player || o.owner === this.player)) notes.push({ type: 'move', force: f.id, text: `${f.name} se dérobe devant ${o.name}` }); continue; }
      const involved = [b.att, b.def].find((f) => f.owner === this.player);
      if (involved && involved.stance === 'ask' && ask && !involved.auto && !this.battleChief(involved)) {
        const enemy = involved === b.att ? b.def : b.att;
        const s = await ask({ force: involved, enemy, site: b.site, attacking: involved === b.att });
        if (s) involved.stance = s === 'ask' ? 'ask' : s;
        const keep = involved.stance;
        b._restore = involved.stance === 'ask' ? null : keep;
      }
      const garrison = b.site && b.def.owner === b.site.owner ? this.garrisonUnits(b.site) : [];
      const res = this.fight(b.att, b.def, { site: b.site, garrison, rough: !b.site && !b.near });
      this.finishBattle(res, b, notes);
      if (involved && !(b._restore)) involved.stance = 'ask';
    }
  },
  finishBattle(res, b, notes) {
    const { rep, attWins, loseF, winF } = res;
    const vq = attWins ? rep.att : rep.def, vc = attWins ? rep.def : rep.att; if (!b.near) this.capturer(rep, winF, loseF, vq, vc);
    this.reports.unshift(rep); this.reports.length = Math.min(this.reports.length, 40); this.warBattle(rep, { site: b.site, near: b.near, sea: !!b.near || !!(winF && this.isFleet(winF)) || !!(loseF && this.isFleet(loseF)) });
    if (b.site) this.hot.set(b.site.index, this.t);
    const name = b.site ? b.site.name : b.near ? `en mer (${b.near.name})` : 'en route'; if (b.near) this.hot.set(b.near.index, this.t);
    const text = `Bataille ${b.site ? 'à ' + name : name} : ${this.polityName(rep.att)} ${attWins ? 'l’emporte sur' : 'est battu par'} ${this.polityName(rep.def)} (pertes ${rep.casA} / ${rep.casD})${rep.broken ? ' — armée brisée !' : ''}${rep.canons ? ` — ${rep.canons} batterie${rep.canons > 1 ? 's' : ''} prise${rep.canons > 1 ? 's' : ''}` : ''}${rep.cap ? ` — ${rep.cap.n} prisonniers` : ''}${rep.ambush ? ' — embuscade' : ''}${rep.fleuve ? ' — l’attaquant avait un fleuve à franchir' : ''}`;
    if (rep.att === this.player || rep.def === this.player) notes.push({ type: 'battle', site: b.site ? b.site.index : b.near ? b.near.index : null, text, won: (rep.att === this.player) === !!attWins, bt: { lieu: name, contre: rep.att === this.player ? rep.def : rep.att, moi: rep.att === this.player ? rep.casA : rep.casD, eux: rep.att === this.player ? rep.casD : rep.casA }, sea: !!(winF && this.isFleet(winF)) || !!(loseF && this.isFleet(loseF)) });
    if (loseF && this.forces.has(loseF.id)) {
      if (b.site && b.site.siege && loseF.owner !== b.site.owner) b.site.siege = null;
      const pieces = b.near ? [] : this.forceUnits(loseF).filter((u) => u.cls === 'art' && u.men > 0), m = b.near || this.isFleet(loseF) ? 0 : this.forceMen(loseF), cu = m ? this.cultDe(this.forceUnits(loseF), vc) : null; this.retreat(loseF);
      if (m && !this.forces.has(loseF.id)) { this.prendre(vq, vc, cu, m * 0.6); this.prendreCanons(pieces, vq, winF, b.site); }   // cernée, l'armée se rend avec ses canons
    }
    if (winF && b.site && winF.owner !== b.site.owner && this.atWar(winF.owner, b.site.owner)) {
      if (this.ouverte(b.site)) this.capture(winF, b.site, notes, false);
      else { winF.mode = 'siege'; if (!b.site.siege) b.site.siege = { breach: 0, months: 0, starve: 0 }; }
    }
  },

  // ---------- sièges ----------
  /** Avantage donné par les fortifications (0 à +2, soit +200 %), réduit jusqu'aux trois quarts par les brèches de l'artillerie. */
  fortBonus(s) { return (DEF_BONUS[this.defDe(s)] + WALL_BONUS[this.murDe(s)] + (s.prep || 0) + REDOUTE.bonus * Math.min(REDOUTE.bonusMax, s.redoutes || 0)) * (1 + (s.owner ? this.nv(s.owner, 'siegeDef') : 0) / 100) * (1 - 0.75 * Math.min(1, (s.siege ? s.siege.breach : 0) / this.siegeNeed(s))); },
  siegeNeed(s) { return 12 * (1 + this.defDe(s) + this.murDe(s)); },
  siegeMonth(notes) {
    for (const f of [...this.forces.values()]) {
      if (f.mode !== 'siege' || f.at == null || !this.forces.has(f.id)) continue;
      const s = this.sites[f.at];
      if (!s.owner || !this.atWar(f.owner, s.owner)) { f.mode = 'hold'; s.siege = null; continue; }
      if (!s.siege) s.siege = { breach: 0, months: 0, starve: 0 };
      const sg = s.siege; sg.months++;
      // sortie de la garnison : chaque siège donne lieu à une bataille pour le briser
      if (sg.months === 2 && !sg.sortied) {
        sg.sortied = true;
        const gu = this.garrisonUnits(s).filter((u) => u.men > 0);
        if (gu.length && this.unitsPower(gu) >= this.forcePower(f) * 0.9) {
          const res = this.fight(null, f, { attUnits: gu, attOwner: s.owner, site: s, sortie: true });
          res.rep.attName = 'Garnison de ' + s.name;
          this.finishBattle(res, { site: s }, notes);
          if (!this.forces.has(f.id) || f.mode !== 'siege') continue;
        }
      }
      const us = this.forceUnits(f);
      const arts = us.filter((u) => u.cls === 'art');
      const need = this.siegeNeed(s);
      const mode = f.siegeMode === 'auto' ? (sg.breach >= need ? 'assault' : arts.length ? 'bombard' : 'blockade') : f.siegeMode;
      const pol = this.polities[f.owner];
      if (mode === 'bombard' && arts.length) {
        const cost = 4 * arts.length;
        if (pol.gold >= cost) { pol.gold -= cost; sg.breach += this.tirMois(f); }
      }
      // blocus : la place consomme deux fois plus
      s.food -= s.pop / 100 + this.garrisonUnits(s).reduce((a, u) => a + u.men, 0) / 200;
      const gu0 = this.garrisonUnits(s), w0 = gu0.reduce((a, u) => a + u.men, 0); if (sg.breach > 0) for (const u of this.garrisonUnits(s)) u.men = Math.max(10, Math.round(u.men * 0.98));
      if (s.food <= 0) { sg.starve++; for (const u of this.garrisonUnits(s)) u.men = Math.max(10, Math.round(u.men * 0.95)); }
      this.warSiege(f.owner, s.owner, w0, gu0); const garrison = this.garrisonUnits(s);
      const gp = this.unitsPower(garrison); const ap = this.forcePower(f);
      const seule = !garrison.length;
      if (seule && (mode === 'assault' || (f.siegeMode === 'auto' && this.miliceDe(s) >= 30 && ap > this.placeDef(s) * 6 && sg.months > 2))) { if (this.assautMilice(f, s, notes)) { this.capture(f, s, notes, true); continue; } }
      const wantAssault = mode === 'assault' || (f.siegeMode === 'auto' && ap > gp * 2.2 && sg.months > 1);
      if (sg.starve >= this.famineMois(s) || (seule && sg.months >= this.tientMois(s, ap))) { this.capture(f, s, notes, false); continue; }
      if (!garrison.length) continue;
      if (wantAssault) {
        const res = this.fight(f, null, { site: s, garrison, assault: true });
        const r = res.rep; this.reports.unshift(r); this.reports.length = Math.min(this.reports.length, 40); this.warBattle(r, { site: s });
        const left = this.garrisonUnits(s);
        if (res.attWins && !left.length) { if (sg.months * 2 >= this.tientMois(s, ap)) this.capture(f, s, notes, true); }   // la garnison est tombée : les habitants tiennent encore un peu
        else if (res.attWins) { const w0 = left.reduce((a, u) => a + u.men, 0); for (const u of left) u.men = Math.max(10, Math.round(u.men * 0.5)); this.warSiege(f.owner, s.owner, w0, left); }
        else this.retreatSiege(f, s);
        if (f.owner === this.player || s.owner === this.player) notes.push({ type: 'battle', site: s.index, text: `Assaut de ${s.name} : ${res.attWins ? 'les assiégeants percent' : 'repoussé'}${r.fleuve ? ' (fleuve à franchir)' : ''}`, won: (f.owner === this.player) === !!res.attWins, bt: { lieu: s.name, contre: f.owner === this.player ? s.owner : f.owner, moi: f.owner === this.player ? r.casA : r.casD, eux: f.owner === this.player ? r.casD : r.casA } });
      }
    }
    // une place sans assiégeant n'est plus assiégée
    for (const s of this.sites) if (s.siege && ![...this.forces.values()].some((f) => f.at === s.index && f.mode === 'siege')) s.siege = null;
  },
  retreatSiege(f, s) { s.siege = null; if (this.forces.has(f.id)) { f.mode = 'hold'; f.morale = clamp(f.morale - 10, 0, 100); } },
  negotiate(fid) {
    const f = this.forces.get(fid);
    if (!f || f.at == null || f.mode !== 'siege') return false;
    const s = this.sites[f.at];
    const sg = s.siege || { breach: 0 };
    const ratio = this.forcePower(f) / Math.max(1, this.placeDef(s));
    if ((sg.breach >= this.siegeNeed(s) * 0.7 && ratio > 1.5) || (s.food <= 0 && sg.starve > 1) || (ratio > 5 && (sg.months || 0) > 1)) { const notes = []; this.capture(f, s, notes, false); (this.pendingNotes ||= []).push(...notes); this.recompute(); this.emit(true); return true; }
    return false;
  },
  /** Prise d'un lieu par une force. */
  capture(f, s, notes, assault) {
    this.lastCapT = this.t;
    const was = s.owner; let prise = 0;
    if (was) { this.kinFear(f.owner, was); this.pair(f.owner, was).act = this.t; if (s.kind !== 'pont') this.warTake(f.owner, was, s); prise = this.prixPrise(s); this.addScore(f.owner, was, prise + (assault ? 2 : 0)); this.capturerPlace(f, s); }
    if (was && s.relais && !(s.relP && this.relaisVides(s))) s.relP = { o: was, t: this.t };   // les défenseurs emmènent les chevaux
    const droit = was && this.occupe(s)?.de;
    const libre = was ? this.occuperLieu(s, f.owner, was) : (s.occ = null, false);   // occupée jusqu'à la paix, ou rendue à son maître d'avant-guerre
    const pieces = was ? this.garrisonUnits(s).filter((u) => u.cls === 'art' && u.men > 0) : []; s.garrison = s.garrison.filter((id) => !pieces.some((u) => u.id === id));   // on n'encloue pas tout : les canons servent au vainqueur
    { const occ = s.occ, to = this.giveSite(s, f.owner, libre ? { calm: 3, mood: 55, how: 'min' } : { calm: 24, flee: f.pillage ? 0.1 : 0.03 }); s.occ = occ; if (to && to.owner === this.player && s.pop > 400) notes.push({ type: 'gov', site: to.index, p: [to.owner], text: `Des réfugiés de ${s.name} trouvent asile à ${to.name}` }); }
    if (assault && s.lv.def > 1 && this.rand() < 0.5) s.lv.def--;
    if (assault && s.lv.urb > 1 && this.rand() < 0.3) s.lv.urb--;
    if (f.pillage) {
      this.chargerButin(f, { or: s.pop / 100 + 20, viv: Math.min(s.food || 0, this.forceMen(f) / 10) });
      s.pop = Math.round(s.pop * 0.9); s.food = 0; s.content = Math.max(0, s.content - 20); s.pillaged = 12;
      this.polities[f.owner].rep = clamp(this.polities[f.owner].rep - 5, 0, 100);
      if (was) this.addScore(f.owner, was, 3);
    }
    if (droit && droit !== f.owner && this.memeCamp(f.owner, droit, was)) { this.giveSite(s, droit, { calm: 3, mood: 55, how: 'min' }); notes.push({ type: 'capture', site: s.index, p: [droit, f.owner], text: `${this.polityName(f.owner)} reprend ${s.name} et le rend à ${this.polityName(droit)}` }); }   // un allié qui libère nos terres nous les rend
    { const n = this.prendreCanons(pieces, f.owner, f, s); if (n && (f.owner === this.player || was === this.player)) notes.push({ type: 'capture', site: s.index, p: [f.owner, was], text: `${n} batterie${n > 1 ? 's' : ''} prise${n > 1 ? 's' : ''} à ${s.name} : ${n > 1 ? 'elles servent' : 'elle sert'} désormais ${this.polityName(f.owner)}` }); }
    s.building = displayBuilding(s);
    f.mode = 'hold';
    if (this.forces.has(f.id)) f.morale = clamp(f.morale + 10, 0, 100);
    const g = this.generalOf(f) || this.chiefOf(f); if (g) { const k = f.general ? 1 : 0.3; this.learn(g, 'siege', 0.8 * k); this.gainXp(g, 4 * k); }
    if (was) { this.polities[f.owner].weary = Math.max(0, this.polities[f.owner].weary - 1); if (this.polities[was]) this.polities[was].weary = Math.min(150, this.polities[was].weary + Math.min(3, prise)); }
    if (f.owner === this.player || was === this.player) notes.push({ type: 'capture', site: s.index, p: [f.owner, was], lost: was, lieu: s.name, text: `${s.name} prise par ${this.polityName(f.owner)}` });
    this.dirty = true;
    if (was) { this.sackTreasury(f.owner, was, s, notes); this.capitalOf(was); this.checkAlive(was, notes); }
  },
  checkAlive(pid, notes) {
    const p = this.polities[pid];
    if (!p || !p.alive) return;
    if (!this.sites.some((s) => s.owner === pid && s.kind !== 'pont')) {   // des ponts seuls ne font pas un royaume
      p.alive = false; p.mortT = this.t; for (const s of this.sites) if (s.owner === pid) this.giveSite(s, null);
      // un royaume disparu ne laisse ni armées, ni guerres, ni traités ; ses généraux et gouverneurs redeviennent libres
      for (const u of [...this.units.values()]) if (u.owner === pid) this.removeUnit(u.id);
      for (const f of [...this.forces.values()]) if (f.owner === pid) this.removeForce(f.id);
      for (const g of this.gen.values()) if (g.owner === pid && g.status !== 'dead') { this.vacate(g); g.owner = null; g.status = 'free'; }
      for (const pr of this.pairs.values()) if (pr.war && (pr.a === pid || pr.b === pid)) this.warOver(pr.a, pr.b, 'chute');
      for (const pr of this.pairs.values()) if (pr.a === pid || pr.b === pid) Object.assign(pr, { war: false, truce: 0, coop: false, passage: false, alliance: false, marriage: false, lord: null, vassal: null, chauth: null, secret: null, diwani: null, hire: null });
      for (const u of this.units.values()) if (u.lentBy === pid) u.lentBy = null;
      for (const s of this.sites) if (s.comptoir === pid) s.comptoir = null;
      this._lc = null;
      notes.push({ type: 'diplo', p: [pid], text: `${this.polityName(pid)} a disparu` });
    }
  },

  /** Revendiquer un lieu libre (une force ou un lieu voisin à vous). */
  claim(index) {
    const s = this.sites[index];
    if (!s || s.owner || s.kind === 'mer' || this.cachee(s) || this.resiste(s)) return false;
    const near = this.adj[index].some((e) => this.sites[e.to].owner === this.player) || [...this.forces.values()].some((f) => f.owner === this.player && f.at === index);
    if (!near || this.polities[this.player].gold < 60) return false;
    this.polities[this.player].gold -= 60; this.giveSite(s, this.player, { how: 'set' }); this.recompute(); this.emit(true);
    return true;
  },
};
