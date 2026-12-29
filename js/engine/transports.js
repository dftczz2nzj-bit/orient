// Les flottes affectées au transport de troupes : entre les ports des provinces qu'on leur confie, les armées prennent la mer toutes seules.
import { CLASSES, navSpeed } from '../data/troops.js';

export const transports = {
  /** Confier une flotte aux transports (liste de provinces), ou l'en retirer (liste vide). Elle ne fait alors rien d'autre. */
  setFerry(fid, regions) {
    const f = this.forces.get(fid); if (!f || !this.isFleet(f)) return false;
    const L = [...new Set(regions || [])];
    if (!L.length) delete f.ferry; else { f.ferry = L; f.route = []; f.edge = null; f.task = null; f.taskN = 0; f.auto = null; f.grp = null; f.mode = 'hold'; delete f.rally; }
    this._tr = null; this.emit(false); return true;
  },
  /** Les ports où l'on peut embarquer ou débarquer dans ces provinces. */
  ferryPorts(pid, regions) { const R = new Set(regions); return this.sites.filter((s) => R.has(s.region) && s.coastal && s.lv.port > 0 && s.owner && (s.owner === pid || this.friendly(pid, s.owner))).map((s) => s.index); },
  ferryFleets(pid) { const L = []; for (const f of this.forces.values()) if (f.owner === pid && f.ferry?.length && f.at != null) L.push(f); return L; },
  /** La traversée u → v d'une armée, ou null. len : ce qu'elle pèse à la marche ; une flotte trop petite fait des allers et retours. */
  ferryLeg(pid, u, v, army = null) {
    const a = this.sites[u], b = this.sites[v]; if (!a.coastal || !b.coastal || !(a.lv.port > 0) || !(b.lv.port > 0) || u === v) return null;
    const ami = (s) => s.owner && (s.owner === pid || this.friendly(pid, s.owner)); if (!ami(a) || !ami(b)) return null;
    let best = null;
    for (const F of this.ferryFleets(pid)) {
      if (!F.ferry.includes(a.region) || !F.ferry.includes(b.region)) continue;
      const km = this.seaKm(u, v, pid); if (!Number.isFinite(km)) continue;
      const ships = this.forceUnits(F).filter((x) => x.cls === 'ship'), cale = this.holdOf(F); if (!ships.length || cale <= 0) continue;
      const hommes = army ? this.forceMen(army) : 0, voyages = Math.max(1, Math.ceil(hommes / cale)), allure = Math.min(...ships.map(navSpeed)) * CLASSES.ship.speed;
      const len = Math.max(1, (km / allure) * (army ? this.forceSpeed(army) : CLASSES.inf.speed) * (2 * voyages - 1));
      if (!best || len < best.len) best = { km, len, voyages, fleet: F.id };
    }
    return best;
  },
  /** Les traversées offertes par les transports, préparées une seule fois : un trajet passe par des centaines de ports. */
  ferryBase(pid) {
    const F = [];
    for (const f of this.ferryFleets(pid)) {
      const ships = this.forceUnits(f).filter((x) => x.cls === 'ship'), cale = this.holdOf(f);
      if (ships.length && cale > 0) F.push({ id: f.id, R: new Set(f.ferry), ports: this.ferryPorts(pid, f.ferry), cale, allure: Math.min(...ships.map(navSpeed)) * CLASSES.ship.speed });
    }
    const M = new Map();
    const de = (u) => {
      let L = M.get(u); if (L) return L; M.set(u, L = []);
      const a = this.sites[u]; if (!a.coastal || !(a.lv.port > 0) || !a.owner || !(a.owner === pid || this.friendly(pid, a.owner))) return L;
      for (const f of F) if (f.R.has(a.region)) for (const v of f.ports) { if (v === u) continue; const km = this.seaKm(u, v, pid); if (Number.isFinite(km)) L.push({ v, km, f }); }
      return L;
    };
    return { vide: !F.length, de };
  },
  /** Les ports que les transports mettent à portée de celui-ci, pour une armée donnée : une fonction à appeler port par port. */
  ferryPour(pid, army = null, base = this.ferryBase(pid)) {
    if (base.vide) return () => [];
    const hommes = army ? this.forceMen(army) : 0, vit = army ? this.forceSpeed(army) : CLASSES.inf.speed;
    return (u) => {
      const best = new Map();
      for (const { v, km, f } of base.de(u)) {
        const voyages = Math.max(1, Math.ceil(hommes / f.cale)), len = Math.max(1, (km / f.allure) * vit * (2 * voyages - 1)), o = best.get(v);
        if (!o || len < o.len) best.set(v, { to: v, kind: 'ferry', km, len, voyages, fleet: f.id });
      }
      return [...best.values()];
    };
  },
  ferryNbrs(pid, u, army = null) { return this.ferryPour(pid, army)(u); },
};
