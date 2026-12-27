// Convois des armées en campagne : une zone de collecte autour d'une ville de départ, puis une vraie route, à terre et en mer, que l'ennemi peut couper et qu'une armée amie peut rouvrir.
import { Heap } from './campaign.js';
import { edgeClosed } from '../climat.js';
import { clamp } from './util.js';
const FAR = 2200, LOAD = 200, need = (s) => s.pop / 130;

export const convois = {
  /** Une ville d'où partent des convois : à nous ou à un ami, libre de tout siège. */
  isDepot(pid, s) { return s.owner && s.kind !== 'pont' && s.kind !== 'mer' && (s.owner === pid || this.friendly(pid, s.owner)) && !s.siege && !this.cutBy(s); },
  /** Qui barre ce pas de route : une armée qui coupe les convois, ou une armée ennemie postée là sans qu'une amie aussi forte la tienne en respect. */
  convoyBlock(pid, s, sea) {
    const z = this._cutZ?.length ? this.cutRoad(pid, s, sea) : null; if (z) return z; for (const f of this._byAt?.get(s.index) || []) { if (this.isFleet(f) !== sea || !this.atWar(pid, f.owner)) continue; const pw = this.forcePower(f); if (![...(this._byAt.get(s.index) || [])].some((o) => this.friendly(pid, o.owner) && this.isFleet(o) === sea && this.forcePower(o) >= 0.8 * pw)) return f.owner; } return null;
  },
  /** Meilleure route de ravitaillement d'une armée : { b départ, km, path, sea, cut } ; cut : qui la coupe, si aucune route n'est libre. */
  convoyOf(f) {
    const S = this.sites, n = S.length, src = f.at ?? (f.edge.done < f.edge.km / 2 ? f.edge.from : f.edge.to), pid = f.owner, net = this.seaNet(), ocean = this.oceanCapable(pid), fleet = this.isFleet(f); let cut = null;
    const D = new Map([[fleet ? src + n : src, 0]]), prev = new Map(), H = new Heap(); H.push(0, fleet ? src + n : src); const go = (u, v, d) => { if (d < (D.get(v) ?? Infinity) && d < FAR) { D.set(v, d); prev.set(v, u); H.push(d, v); } };
    while (H.size) {
      const [d, u] = H.pop(); if (d > D.get(u)) continue; const at = u % n, s = S[at], sea = u >= n;
      if (at !== src) { const z = this.convoyBlock(pid, s, sea); if (z) { cut ||= z; continue; } if (!sea && this.isDepot(pid, s)) { const path = []; for (let v = u; v != null; v = prev.get(v)) path.push(v); return { b: at, km: Math.round(d), path, sea: path.some((v) => v >= n) }; } }
      if (!sea) { for (const e of this.adj[at]) { if (e.kind !== 'land') continue; const t = S[e.to]; if (edgeClosed(s, t, this.month)) continue; const foe = t.owner && this.atWar(pid, t.owner) && !t.siege; go(u, e.to, d + this.edgeKm(at, e.to, e) * (1 - 0.3 * (e.vk || 0)) * (foe ? 1.5 + 0.15 * (t.lv.def + t.wall) : 1)); } if (s.coastal && (at === src || this.isDepot(pid, s))) go(u, u + n, d + LOAD); }
      else { for (const e of net[at]) if (!e.ocean || ocean) go(u, e.to + n, d + e.km * 0.45); if ((s.lv.port > 0 && this.isDepot(pid, s))) go(u, at, d + LOAD); }
    }
    return { cut, none: 1 };
  },
  /** Vivres que la zone de collecte peut donner : les villes de la province du dépôt d'abord, puis le grenier d'État. Rien n'est créé : ce qui part est retiré. */
  collect(pid, b, want) {
    const B = this.sites[b], L = this.sites.filter((s) => s.owner === B.owner && s.region === B.region && !s.siege && s.food > 2 * need(s)); let T = L.reduce((a, s) => a + s.food - 2 * need(s), 0), got = 0; if (T > 0) { const k = Math.min(0.5, want / T); for (const s of L) { const g = (s.food - 2 * need(s)) * k; s.food -= g; got += g; } }
    const p = this.polities[pid]; if (got < want && p.granary > 0) { const g = Math.min(p.granary, want - got); p.granary -= g; got += g; } return got;
  },
  /** Livre le mois d'une armée ; renvoie les vivres arrivés. */
  supplyBy(f, want, notes) {
    const c = this.convoyOf(f), was = f.conv; if (c.none) { f.conv = { cut: c.cut, none: 1 }; if (f.owner === this.player && !was?.none) notes.push({ type: 'supply', force: f.id, text: c.cut ? `${f.name} n’est plus ravitaillée : ${this.polityName(c.cut)} coupe la route des convois` : `${f.name} est trop loin : aucun convoi ne peut la rejoindre` }); return 0; }
    const prey = this.convPrey(f.owner, c), eff = clamp(1 - c.km / 2600, 0.3, 0.95) * (1 - (prey?.v || 0)), room = this.convRoom(c.path), sent = this.collect(f.owner, c.b, Math.min(want / eff, room)), got = sent * eff; this.convTake(c.path, sent); if (prey && f.owner === this.player && !was?.prey) notes.push({ type: 'supply', force: f.id, text: `Des navires de ${this.polityName(prey.o)} prennent une part des convois de ${f.name} : une flotte en patrouille les écarterait` }); f.conv = { b: c.b, km: c.km, path: c.path, sea: c.sea, eff: Math.round(eff * 100), got: Math.round((100 * got) / (want || 1)), q: Math.round(sent), full: want / eff > room ? 1 : 0, prey: prey ? { o: prey.o, v: Math.round(prey.v * 100) } : null }; return got;
  },
  indexForces() { this._byAt = new Map(); this._cm = null; for (const f of this.forces.values()) if (f.at != null) { let l = this._byAt.get(f.at); if (!l) this._byAt.set(f.at, l = []); l.push(f); } },
};
