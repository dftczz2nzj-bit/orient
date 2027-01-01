// Groupes d'armées : un maréchal répartit plusieurs armées entre la défense du royaume et la conquête.
import { clamp } from './util.js';
import { weatherOfSite } from '../climat.js';

export const POSTURES = {
  equil: { name: 'Équilibrée', text: 'secourt les villes et traque les armées qui entrent chez vous, puis attaque avec le reste' },
  off: { name: 'Offensive', text: 'ne revient que pour une ville assiégée ; les sièges en cours ne sont pas abandonnés' },
  def: { name: 'Défensive', text: 'traque les intrus de plus loin et leur coupe la retraite ; n’attaque que si aucune menace ne pèse sur le royaume' },
};
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const marechal = {
  groupOf(f) { return f.grp ? (this.armyGroups || []).find((G) => G.id === f.grp) || null : null; },
  groupArmies(G) { return [...this.forces.values()].filter((f) => f.grp === G.id && f.owner === G.owner && !this.isFleet(f)); },
  marshalOf(G) { const x = G.marshal ? this.gen.get(G.marshal) : null; return x && x.owner === G.owner && x.status === 'hired' && x.mar === G.id ? x : null; },
  /** Qui peut recevoir le bâton : les personnes libres et les généraux en poste. */
  marshalPool(pid = this.player) { return this.courtOf(pid).filter((x) => !x.mar && (x.force || this.isIdle(x))).sort((a, b) => this.talent(b, 'war') - this.talent(a, 'war')); },
  newGroup(gid, pid = this.player) {
    const x = this.gen.get(gid); if (!x || x.owner !== pid || !this.marshalPool(pid).includes(x)) return null;
    this.armyGroups ||= []; const used = new Set(this.armyGroups.map((G) => G.name)); let n = 1; while (used.has(`${n === 1 ? '1er' : `${n}e`} groupe d’armées`)) n++;
    const G = { id: this.newId('g'), owner: pid, name: `${n === 1 ? '1er' : `${n}e`} groupe d’armées`, marshal: null, posture: 'equil', def: [], att: [], log: [] };
    this.armyGroups.push(G); this.setMarshal(G.id, gid);
    for (const f of this.forces.values()) if (f.owner === pid && !this.isFleet(f) && !f.grp && f.garde == null) f.grp = G.id;
    this.groupPlan(G, []); this.emit(false); return G;
  },
  setMarshal(id, gid) {
    const G = (this.armyGroups || []).find((q) => q.id === id), x = gid ? this.gen.get(gid) : null; if (!G) return false;
    const old = this.marshalOf(G); if (old === x && x) return true; if (old) old.mar = null; G.marshal = null;
    if (x) { this.vacate(x); x.mar = G.id; x.since = this.t; G.marshal = x.id; }
    this.recompute(); this.emit(false); return true;
  },
  dissolveGroup(id) {
    const G = (this.armyGroups || []).find((q) => q.id === id); if (!G) return false;
    const x = this.marshalOf(G); if (x) x.mar = null;
    for (const f of this.forces.values()) if (f.grp === id) f.grp = null;
    this.armyGroups = this.armyGroups.filter((q) => q !== G); this.emit(false); return true;
  },
  /** Met une armée dans le groupe, ou l'en retire. */
  groupArmy(id, fid, on) {
    const G = (this.armyGroups || []).find((q) => q.id === id), f = this.forces.get(fid); if (!f || (on && (!G || f.owner !== G.owner || this.isFleet(f)))) return false;
    f.grp = on ? id : null; f.auto = null; f.garde = null; if (on) { f.task = null; f.taskN = 0; } else if (f.mode !== 'siege') { f.route = []; if (f.at != null) f.mode = 'hold'; }
    if (G) this.groupPlan(G, []); this.emit(false); return true;
  },
  /** Les provinces que l'on peut confier : les vôtres à défendre, celles de l'ennemi à prendre. */
  groupRegions(G, att) {
    const W = new Set(this.warsOf(G.owner)), R = new Map();
    for (const s of this.sites) if (s.kind !== 'pont' && s.kind !== 'mer' && (att ? s.owner && W.has(s.owner) && this.isKnown(s.index) : s.owner === G.owner)) R.set(s.region, (R.get(s.region) || 0) + 1);
    return [...R].map(([r, n]) => [r, this.regions[r]?.name || '', n]).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  },
  setGroup(id, k, v) {
    const G = (this.armyGroups || []).find((q) => q.id === id); if (!G) return false;
    if (k === 'posture' && POSTURES[v]) G.posture = v;
    else if (k === 'def' || k === 'att') { const r = Number(v); G[k] = G[k].includes(r) ? G[k].filter((q) => q !== r) : [...G[k], r]; }
    this.groupPlan(G, []); this.emit(false); return true;
  },
  /** Les ordres du mois. def vide : tout le royaume. att vide : aucune conquête. */
  groupPlan(G, notes) {
    G.log = []; if (!this.marshalOf(G)) { G.log.push('Sans maréchal : les armées attendent.'); return; }
    const me = G.owner, W = new Set(this.warsOf(me)), say = (t) => G.log.push(t);
    const armies = this.groupArmies(G); if (!armies.length) { say('Aucune armée dans ce groupe.'); return; }
    const posOf = (f) => this.sites[f.at ?? f.edge.to], power = new Map(armies.map((f) => [f.id, this.forcePower(f)]));
    const def = (s) => !G.def.length || G.def.includes(s.region);
    const mine = this.sites.filter((s) => s.owner === me && s.kind !== 'pont' && s.kind !== 'mer');
    const foes = [...this.forces.values()].filter((o) => W.has(o.owner) && !this.isFleet(o) && (me !== this.player || this.forceVisible(o)));
    const etas = new Map(), eta = (f, s) => {
      const k = `${f.id}|${s.index}`; if (etas.has(k)) return etas.get(k);
      const at = f.at ?? f.edge.to; let m = 0; if (at !== s.index) { const r = this.route(at, s.index, me, false); m = r ? this.marchEta({ ...f, at }, r.path).m : Infinity; }   // l'estimation compte déjà les cols enneigés
      etas.set(k, m); return m;
    };
    const send = (f, s) => {
      if (f.mode === 'siege') { if (f.at === s.index) return; f.mode = 'hold'; f.arrived = false; }
      if (f.at == null) { const r = f.edge.to === s.index ? { path: [] } : this.route(f.edge.to, s.index, me, false); if (r) { f.route = [f.edge.to, ...r.path]; f.mode = 'move'; } return; }   // déjà en route : elle change de but sans revenir sur ses pas
      if (f.at === s.index) { f.route = []; f.mode = 'hold'; if (s.owner && W.has(s.owner) && !this.forcesAtFoe(f, s)) { f.mode = 'siege'; s.siege ||= { breach: 0, months: 0, starve: 0 }; } return; }
      this.aiOrder(f, s.index);
    };
    const halt = (f) => { if (f.mode !== 'siege' && f.at != null) { f.route = []; f.mode = 'hold'; } };
    const free = new Set(armies);
    for (const f of armies) { f.auto = null; f.traque = null; }
    // 1. les armées usées se refont
    for (const f of armies) {
      const U = this.forceUnits(f), full = U.reduce((a, u) => a + u.men, 0) / (U.reduce((a, u) => a + u.max, 0) || 1), s = posOf(f), home = s.owner && this.friendly(me, s.owner);
      if (f.tired && home && f.morale >= 60 && f.provisions >= 2 && (full > 0.75 || s.reserve < 20)) f.tired = false;
      if (!f.tired && f.mode !== 'siege' && (f.morale < 35 || full < 0.45 || (f.provisions < 1 && !home))) f.tired = true;
      if (!f.tired) continue;
      free.delete(f); say(`${f.name} se refait.`);
      if (!home && !f.route.length) { const h = [...mine].filter((x) => !x.siege).sort((a, b) => d2(a, s) - d2(b, s)).slice(0, 4).find((x) => eta(f, x) < Infinity); if (h) send(f, h); }
    }
    // 2. la défense : d'abord les villes assiégées, puis les intrus
    const T = [];
    for (const s of mine) {
      if (s.siege) { const here = foes.filter((o) => d2(this.forceSite(o), s) <= 1); T.push({ s, L: here, p: here.reduce((a, o) => a + this.forcePower(o), 0), siege: true }); }
    }
    // toute armée ennemie chez vous ou à vos portes est traquée, où qu'elle soit : ville, pont, carrefour ou rase campagne. On vise l'étape où elle arrive.
    if (G.posture !== 'off') {
      const terres = new Set(mine.filter(def).map((x) => x.region)), pres = G.posture === 'def' ? 4 : 2, vus = new Set(T.flatMap((t) => t.L));
      for (const o of foes) {
        if (vus.has(o)) continue; const ici = this.forceSite(o), s = this.sites[o.at ?? o.edge.to]; if (s.kind === 'mer') continue; const dedans = terres.has(ici.region) || terres.has(s.region); if (!dedans && !mine.some((x) => def(x) && (d2(x, s) < pres || d2(x, ici) < pres))) continue;
        const t = T.find((x) => !x.siege && d2(x.s, s) <= 0.6); if (t) { t.L.push(o); t.p += this.forcePower(o); t.near &&= !dedans; } else T.push({ s, L: [o], p: this.forcePower(o), near: !dedans });
      }
    }
    T.sort((a, b) => (b.siege ? 1 : 0) - (a.siege ? 1 : 0) || (a.near ? 1 : 0) - (b.near ? 1 : 0) || this.weight(b.s) - this.weight(a.s));
    let weak = false;
    for (const t of T) {
      const can = [...free].filter((f) => eta(f, t.s) < Infinity && !(G.posture === 'off' && f.mode === 'siege')).sort((a, b) => eta(a, t.s) - eta(b, t.s));
      const total = can.reduce((a, f) => a + power.get(f.id), 0);
      if (!can.length) continue;
      if (total < t.p * 0.8) { weak = true; say(`Menace trop forte sur ${t.s.name} : il faut des renforts.`); continue; }
      let sum = 0; const chosen = []; for (const f of can) { chosen.push(f); sum += power.get(f.id); if (sum >= t.p * 1.15) break; }
      // aucune ne se jette seule sur plus fort qu'elle : les premières attendent les autres
      const proie = [...t.L].sort((a, b) => this.forcePower(b) - this.forcePower(a))[0], last = Math.max(...chosen.map((f) => eta(f, t.s))); let wait = 0;
      for (const f of chosen) {
        free.delete(f); f.haste = f.morale > (t.siege ? 55 : 60); f.chase = true; f.traque = proie?.id || null;
        if (chosen.length > 1 && f.at != null && f.at !== t.s.index && power.get(f.id) < 0.85 * t.p && eta(f, t.s) < last - 1) { f.traque = null; halt(f); wait++; } else send(f, t.s);
      }
      const nom = this.cachee(t.s) ? 'dans la campagne' : `vers ${t.s.name}`;
      say(t.siege ? `Secourir ${t.s.name} : ${chosen.map((f) => f.name).join(', ')}${wait ? ' (les plus proches attendent les autres)' : ''}.` : `Traquer ${proie.name} (${this.polityName(proie.owner)}) ${nom} : ${chosen.map((f) => f.name).join(', ')}${wait ? ' (les plus proches attendent les autres)' : ''}.`);
      t.pris = proie;
    }
    // une armée libre et proche ferme la route par où l'intrus rentrerait chez lui
    if (G.posture !== 'off') for (const t of T) {
      const o = t.pris; if (!o || t.siege && G.posture !== 'def' || !free.size) continue; const chez = this.sites.filter((x) => x.owner === o.owner && x.kind !== 'pont'), fuite = this.adj[t.s.index].filter((e) => e.kind === 'land').map((e) => this.sites[e.to]).filter((x) => !x.owner || (!W.has(x.owner) && this.canEnter(me, x.owner))).sort((a, b) => Math.min(...chez.map((x) => d2(x, a))) - Math.min(...chez.map((x) => d2(x, b))))[0]; if (!fuite || !chez.length) continue;
      const f = [...free].filter((x) => x.mode !== 'siege' && power.get(x.id) > 0.7 * t.p && eta(x, fuite) <= (G.posture === 'def' ? 4 : 2)).sort((a, b) => eta(a, fuite) - eta(b, fuite))[0]; if (!f) continue;
      free.delete(f); f.haste = f.morale > 60; f.chase = true; f.traque = o.id; send(f, fuite); say(`${f.name} coupe la retraite de ${o.name}.`);
    }
    for (const f of free) f.haste = false;
    // 3. l'attaque : assez de forces sur chaque place, et elles arrivent ensemble
    const goals = G.att.length && !(G.posture === 'def' && (T.length || weak)) ? this.sites.filter((s) => G.att.includes(s.region) && s.owner && W.has(s.owner) && s.kind !== 'pont' && s.kind !== 'mer' && this.isKnown(s.index)) : [];
    // devant une place, on compte aussi les armées ennemies des environs : pas de petit paquet à leur portée
    const around = (s, d) => foes.filter((o) => d2(this.forceSite(o), s) <= d).reduce((a, o) => a + this.forcePower(o), 0);
    const need = (s) => Math.max(1.2 * this.placeDef(s) + around(s, 0), 1.1 * around(s, 2.5));
    const left = new Set(goals), made = [];
    const attack = (s, chosen) => {
      left.delete(s);
      const last = Math.max(...chosen.map((f) => eta(f, s)));
      let wait = 0;
      for (const f of chosen) { free.delete(f); f.goal = s.index; if (f.mode === 'siege' && f.at === s.index) continue; if (chosen.length > 1 && eta(f, s) < last - 1) { halt(f); wait++; } else send(f, s); }
      made.push({ s, chosen });
      say(`Prendre ${s.name} : ${chosen.map((f) => f.name).join(', ')}${wait ? ' (les plus proches attendent les autres)' : ''}.`);
    };
    // on s'en tient aux objectifs déjà donnés : changer chaque mois ferait tourner les armées en rond
    for (const s of goals) { const L = [...free].filter((f) => f.goal === s.index && eta(f, s) < Infinity); if (L.length && L.reduce((a, f) => a + power.get(f.id), 0) >= 0.9 * need(s)) attack(s, L); }
    while (free.size && left.size) {
      const c = [...free].map(posOf), cx = c.reduce((a, s) => a + s.x, 0) / c.length, cy = c.reduce((a, s) => a + s.y, 0) / c.length, total = [...free].reduce((a, f) => a + power.get(f.id), 0);
      const sieged = (s) => [...free].some((f) => f.mode === 'siege' && f.at === s.index);
      const cand = [...left].map((s) => ({ s, n: need(s) })).filter((e) => e.n <= total).sort((a, b) => (sieged(b.s) ? 1 : 0) - (sieged(a.s) ? 1 : 0) || Math.hypot(a.s.x - cx, a.s.y - cy) + a.n / total * 4 - (Math.hypot(b.s.x - cx, b.s.y - cy) + b.n / total * 4));
      if (!cand.length) break;
      const { s, n } = cand[0];
      left.delete(s);
      const can = [...free].filter((f) => eta(f, s) < Infinity).sort((a, b) => eta(a, s) - eta(b, s));
      let sum = 0; const chosen = []; for (const f of can) { chosen.push(f); sum += power.get(f.id); if (sum >= n) break; }
      if (!chosen.length || sum < n) continue;
      attack(s, chosen);
    }
    if (free.size && made.length) { const m = made[0]; for (const f of [...free]) if (eta(f, m.s) < Infinity) { send(f, m.s); free.delete(f); say(`${f.name} vient en renfort devant ${m.s.name}.`); } }
    else if (goals.length && !made.length && free.size) say('Aucune place à portée n’est prenable avec ces forces.');
    // 4. les autres tiennent les places : les plus exposées en guerre, les plus mécontentes en paix
    const posts = mine.filter((s) => def(s) && !s.siege), front = this.sites.filter((s) => s.owner && W.has(s.owner));
    const gap = new Map(posts.map((s) => [s.index, front.reduce((a, e) => Math.min(a, d2(e, s)), 1e9)]));
    posts.sort(W.size ? (a, b) => gap.get(a.index) - gap.get(b.index) || this.weight(b) - this.weight(a) : (a, b) => a.content - b.content);
    const held = new Set();
    // une armée déjà bien placée ne bouge pas : sans cela elle courrait d'une ville à l'autre
    const top = new Set(posts.slice(0, free.size + 2).map((s) => s.index)), keep = new Map();
    for (const f of free) { const s = f.at != null && this.sites[f.at]; if (s && posts.includes(s) && !held.has(s.index) && (W.size ? top.has(s.index) : s.content < 60 || !(posts[0]?.content < 45))) { keep.set(f, s); held.add(s.index); } }
    for (const f of free) {
      if (f.mode === 'siege') f.mode = 'hold';
      const at = keep.get(f) || posts.filter((s) => !held.has(s.index)).slice(0, 8).find((s) => eta(f, s) < Infinity);
      if (!at) { halt(f); continue; }
      held.add(at.index); send(f, at);
      if (f.at === at.index && at.content < 60) at.content = Math.min(100, at.content + (G.posting ? 4 : 0));
      say(`${f.name} ${f.at === at.index ? 'tient' : 'gagne'} ${at.name}.`);
    }
  },
  forcesAtFoe(f, s) { return [...this.forces.values()].some((o) => o !== f && o.at === s.index && this.atWar(f.owner, o.owner)); },
  groupsMonth(notes) {
    for (const G of [...(this.armyGroups || [])]) {
      if (!this.polities[G.owner]?.alive) { this.dissolveGroup(G.id); continue; }
      const x = this.marshalOf(G);
      if (!x) { if (G.marshal) { G.marshal = null; if (G.owner === this.player) notes.push({ type: 'move', text: `${G.name} n’a plus de maréchal` }); } }
      else for (const f of this.groupArmies(G)) f.morale = clamp(f.morale + Math.round(this.talent(x, 'war') / 4), 0, 100);
      G.posting = true; this.groupPlan(G, notes); G.posting = false;
    }
  },
};
