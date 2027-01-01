// Les eaux fermées : grands lacs, Caspienne, Aral, hauts fleuves. Leurs navires n'atteindraient jamais la mer. Ces villes ont au plus un port fluvial.
import { displayBuilding } from '../data/slots.js';

/** Ces lieux ne touchent qu'une eau fermée (ou rien du tout, pour Butembo) : ni port de mer, ni navire de guerre. */
export const LACUSTRES = new Set(['gondar', 'ourmia', 'bukavu', 'van', 'bujumbura', 'butembo', 'plantation_de_kipili', 'plantation_de_mityana', 'mine_de_sodo', 'plantation_de_pakwach', 'foret_daltai', 'ferme_de_lodwar', 'plantation_de_mzuzu',
  'astrakhan', 'bakou', 'racht', 'gorgan', 'sari', 'derbent', 'makhatchkala', 'ferme_de_koulsary', 'kerbala', 'jiujiang', 'ferme_de_tcherkassy', 'assouan', 'angkor', 'huai_an']);
/** Le lieu est-il sur une eau fermée ? clos : un village fondé au bord d'un lac, qu'on croyait au bord de la mer. */
export const ferme = (s) => LACUSTRES.has(s.id) || !!s.clos;

export const lacustre = {
  /** Le port de mer d'une ville de lac devient un port fluvial du même rang (trois niveaux au plus). */
  portsDeLac() {
    for (const s of this.sites) {
      if (!ferme(s)) continue; if (s.rang === 'bast') s.rang = null; const n = Math.min(3, s.lv.port); s.lv.port = 0;
      if (n > 0 && this.riverNet().at.has(s.index)) s.quai = Math.max(n, s.quai === true ? 1 : s.quai || 0);
      s.queue = (s.queue || []).filter((q) => !(q.kind === 'build' && q.cat === 'port') && !(q.kind === 'recruit' && String(q.cls || '').startsWith('ship'))); s.building = displayBuilding(s);
    }
  },
  /** Partie d'avant : les navires enfermés dans un lac rejoignent le port de mer le plus proche, et les marchands reprennent la terre. */
  lacsAnciens() {
    const S = this.sites, n = S.length, L = new Set(S.filter(ferme).map((s) => s.index)), mer = this.coastIdx(), d = (a, b) => Math.hypot(S[a].x - S[b].x, S[a].y - S[b].y), pres = (i, ok) => mer.filter(ok).reduce((a, b) => (a == null || d(i, b) < d(i, a) ? b : a), null);
    for (const f of this.forces.values()) {
      if (!this.isFleet(f)) continue; const ici = f.at ?? f.edge?.from; if (!L.has(ici) && !L.has(f.edge?.to) && !(f.route || []).some((i) => L.has(i))) continue;
      f.route = []; if (L.has(ici) || f.edge) { f.at = L.has(ici) ? pres(ici, (i) => S[i].owner === f.owner) ?? pres(ici, () => true) : ici; f.edge = null; } if (f.mode === 'move') f.mode = 'hold';
    }
    for (const i of L) {
      const N = this.garrisonUnits(S[i]).filter((u) => u.cls === 'ship'); if (!N.length) continue; const p = pres(i, (k) => S[k].owner === S[i].owner);
      S[i].garrison = S[i].garrison.filter((id) => !N.some((u) => u.id === id)); for (const u of N) if (p == null) this.units.delete(u.id); else { u.site = p; S[p].garrison.push(u.id); }
    }
    for (const [pid, p] of Object.entries(this.polities)) if ((p.routes || []).some((r) => r.path.some((u) => u >= n && L.has(u - n)))) p.routes = p.routes.filter((r) => {
      if (!r.path.some((u) => u >= n && L.has(u - n))) return true; const M = this.tradeMap(r.a, pid), u = r.path[r.path.length - 1]; if (!(M.D[u] < 9000)) return false; r.path = this.tradePath(M, u); r.km = Math.round(M.km[u]); r.sea = M.wet[u] ? 1 : 0; return true;
    });
    for (const v of Object.values(this.voies || {})) if (v.path.some((u) => u >= n && L.has(u - n))) {   // une grande route qui passait par la Caspienne en fait le tour
      const P = v.et.slice(1).map((e, k) => this.voieLeg(v.et[k], e, v.sea ? 'mer' : 'mixte')).filter(Boolean); if (P.length) { v.path = this.voieJoin(P); const q = this.voieKm(v.path); v.km = q.km; v.sea = q.sea ? 1 : 0; }
    } if (this.voies) this.voieNet();
    this.portsDeLac();
  },
};
