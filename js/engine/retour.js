// Le retour en garnison de toutes les armées : vers les villes les plus proches, ou vers les plus mécontentes.
import { navOf, navSpeed, CLASSES, BEATS, TECH_ART_MIN } from '../data/troops.js';

const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const retour = {
  /** Place qu'une unité prend dans une garnison. */
  roomOf(u) { return u.cls === 'ship' ? 1 : u.max / CLASSES[u.cls].men; },
  /** Places libres d'une ville, en comptant ceux qui sont déjà en route vers elle. */
  freeRoom(s, moving) { let used = this.garrisonLoad(s); for (const f of this.forces.values()) if (f.garde === s.index && !moving.has(f.id)) for (const u of this.forceUnits(f)) used += this.roomOf(u); return this.garrisonCap(s) - used; },
  /** Qui va où. mode : 'proche' ou 'agitees'. Ne change rien. only : ces forces-là seulement. */
  gardePlan(mode, only = null, pid = this.player, skip = null) {
    const armies = [...this.forces.values()].filter((f) => f.owner === pid && !this.isFleet(f) && f.mode !== 'siege' && (!only || only.has(f.id)));
    const busy = [...this.forces.values()].filter((f) => f.owner === pid && !this.isFleet(f) && f.mode === 'siege').length;
    const moving = new Set(armies.map((f) => f.id)), from = (f) => f.at ?? f.edge.to;
    const towns = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont' && s.kind !== 'mer' && !s.siege && s.index !== skip);
    const room = new Map(towns.map((s) => [s.index, this.freeRoom(s, moving)])), left = new Map(armies.map((f) => [f.id, this.forceUnits(f).sort((a, b) => this.roomOf(b) - this.roomOf(a))]));
    const paths = new Map(), path = (f, s) => { const k = `${from(f)}|${s.index}`; if (!paths.has(k)) paths.set(k, from(f) === s.index ? { path: [] } : this.route(from(f), s.index, pid, false)); return paths.get(k); };
    const go = [], full = new Set();
    const send = (f, s) => {
      const r = path(f, s); if (!r) return false;
      const L = left.get(f.id), take = [];
      for (let i = 0; i < L.length;) { const w = this.roomOf(L[i]); if (w <= room.get(s.index) + 0.001) { room.set(s.index, room.get(s.index) - w); take.push(...L.splice(i, 1)); } else i++; }
      if (!take.length) return false;
      go.push({ f, s, units: take.map((u) => u.id), path: r.path }); return true;
    };
    if (mode === 'agitees') {
      for (const s of [...towns].sort((a, b) => a.content - b.content || this.weight(b) - this.weight(a))) {
        const near = armies.filter((f) => left.get(f.id).length).sort((a, b) => d2(this.sites[from(a)], s) - d2(this.sites[from(b)], s));
        if (!near.length) break;
        for (const f of near) { send(f, s); if (room.get(s.index) < 1) break; if (full.has(f.id)) break; }
      }
    } else {
      for (const f of armies) {
        const here = this.sites[from(f)];
        for (const s of [...towns].sort((a, b) => d2(here, a) - d2(here, b))) { if (!left.get(f.id).length) break; if (room.get(s.index) >= 0.3) send(f, s); }
      }
    }
    let men = 0, months = 0, over = 0;
    for (const e of go) {
      for (const id of e.units) men += this.units.get(id).men;
      const ghost = { ...e.f, units: e.units, at: from(e.f) }; const m = e.path.length ? this.marchEta(ghost, e.path).m : 0; e.m = m; months = Math.max(months, m);
    }
    for (const L of left.values()) for (const u of L) over += u.men;
    return { go, men, months, over, busy, towns: new Set(go.map((e) => e.s.index)).size };
  },
  /** Donne l'ordre. Une armée au repos sur un lieu se partage entre plusieurs villes ; une armée en route garde un seul but. */
  garde(mode, only = null, pid = this.player, skip = null) {
    const P = this.gardePlan(mode, only, pid, skip), by = new Map();
    for (const e of P.go) (by.get(e.f.id) || by.set(e.f.id, []).get(e.f.id)).push(e);
    for (const L of by.values()) {
      const f = L[0].f, parts = f.at != null && this.sites[f.at].kind !== 'mer' ? L : L.slice(0, 1);
      for (let i = 0; i < parts.length; i++) {
        const e = parts[i];
        // le dernier morceau, s'il ne reste personne derrière, garde l'armée d'origine (et son général)
        const rest = f.units.length > e.units.length;
        const g = rest && i < parts.length - 1 ? this.splitForce(f.id, e.units) : f;
        if (!g) continue;
        g.garde = e.s.index; g.gardeMode = mode; g.grp = null; g.auto = null; g.task = null; g.taskN = 0; g.rally = null; g.haste = false;
        if (g.at === e.s.index) { g.route = []; g.mode = 'hold'; continue; }
        const via = g.at == null ? [g.edge.to, ...e.path] : [...e.path];
        g.route = via; g.mode = 'move'; g.pillage = false;
      }
    }
    for (const f of [...this.forces.values()]) if (f.owner === pid && f.garde != null && f.at === f.garde && !f.route.length) this.garrisonForce(f.id);
    this.recompute(); this.emit(false); return P;
  },
  /** Chaque mois : les arrivants entrent en ville ; ce qui ne tient pas repart vers une autre. */
  gardeMonth(notes) {
    for (const f of [...this.forces.values()]) {
      if (f.garde == null || f.at == null || f.route.length || f.mode === 'siege' || !this.forces.has(f.id)) continue;
      const s = this.sites[f.garde], mode = f.gardeMode, owner = f.owner;
      if (s.owner === owner && !s.siege && f.at !== s.index) { const r = this.route(f.at, s.index, owner, false); if (r) { f.route = r.path; f.mode = 'move'; continue; } }
      if (f.at === s.index && s.owner === owner) this.garrisonForce(f.id);
      if (!this.forces.has(f.id)) continue;
      f.garde = null;
      const P = this.garde(mode, new Set([f.id]), owner, s.index);
      if (!P.go.length && owner === this.player) notes.push({ type: 'move', force: f.id, text: `${f.name} : plus de place en garnison, le reste demeure en campagne` });
    }
  },
};
