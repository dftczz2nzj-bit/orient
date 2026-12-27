// Ordres des flottes : postures en mer et missions autonomes de l'amiral.
import { clamp } from './util.js';

export const SEATASKS = {
  pat: { name: 'Patrouiller', text: 'les corsaires et les flottes ennemies prennent bien moins de navires marchands aux alentours' },
  crs: { name: 'Guerre de course', text: 'prend les cargaisons ennemies qui passent à proximité' },
  bloc: { name: 'Blocus', text: 'les ports ennemis proches ne reçoivent plus ni grain ni marchands ; une flotte aussi forte peut le lever' },
  bomb: { name: 'Bombarder la côte', text: 'la ville ennemie souffre, et perd un niveau de défense tous les trois mois ; 15 or par mois' },
  raz: { name: 'Descente à terre', text: 'pille le port ennemi puis rembarque ; réputation −1 par mois' },
  rvt: { name: 'Ravitailler l’armée', text: 'vos armées et celles de vos alliés près de la côte reçoivent des vivres ; 8 or par mois' },
  evit: { name: 'Esquiver le combat', text: 'se dérobe devant une flotte plus lente' },
};
export const SEAAUTO = {
  escumer: { name: 'Chasser ses flottes', on: 'pays', text: 'traque les flottes ennemies, puis patrouille devant leurs ports' },
  course: { name: 'Course contre un pays', on: 'pays', text: 'se poste sur ses routes marchandes et prend ses cargaisons' },
  cotes: { name: 'Ravager ses côtes', on: 'pays', text: 'bombarde et pille ses ports, le plus faible d’abord' },
  veiller: { name: 'Garder une côte', on: 'region', text: 'patrouille devant vos ports et chasse les intrus' },
  escorte: { name: 'Escorter une route', on: 'voie', text: 'patrouille de port en port sur une grande route et protège ses marchands' },
};
const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) <= d;
const gapTo = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };

export const marine = {
  canSeaTask(f, k) {
    if (!SEATASKS[k]) return 'Réservé aux armées de terre'; const s = this.sites[f.at], foe = s.owner && this.atWar(f.owner, s.owner);
    if (k === 'bloc') return this.sites.some((x) => x.owner && x.lv.port > 0 && near(x, s, 3) && this.atWar(f.owner, x.owner)) ? null : 'Aucun port ennemi à portée';
    if (k === 'bomb' || k === 'raz') return !foe ? 'Seulement devant un port ennemi' : k === 'raz' && this.isScorched(s) ? 'Il n’y a plus rien à prendre' : null; return (k === 'crs' || k === 'rvt') && !this.warsOf(f.owner).length ? 'Seulement en guerre' : null;
  },
  shipsOf(f) { return this.forceUnits(f).filter((u) => u.cls === 'ship').length; },
  /** Protection des marchands de pid autour d'un lieu : navires en patrouille, à lui ou à ses amis. */
  seaGuard(pid, L) { let n = 0; for (const f of this.forces.values()) if (f.task === 'pat' && f.at != null && this.friendly(pid, f.owner) && near(this.sites[f.at], L, 7)) n += this.shipsOf(f); return n; },
  /** Une route marchande passe-t-elle à portée d'un lieu ? */
  passes(r, s) { const S = this.sites, N = S.length; return r.path.some((u, i) => i && u >= N && r.path[i - 1] >= N && gapTo(s, S[r.path[i - 1] % N], S[u % N]) < 6); },
  seaTaskMonth(f, notes) {
    const me = this.player, P = this.polities[f.owner], s = this.sites[f.at], n = this.shipsOf(f), U = this.forceUnits(f), foe = this.polities[s.owner], mine = (o) => o === me || f.owner === me, N = (q) => this.polityName(q), lose = (k) => { for (const u of U) u.men = Math.max(10, Math.round(u.men * k)); }; if (!n) return;
    if (f.task === 'bomb') {
      if (P.gold < 15) return; P.gold -= 15; s.content = Math.max(0, s.content - Math.min(6, 1.5 * n)); this.addScore(f.owner, s.owner, 1); if (s.lv.def >= 2) lose(0.98);
      if (f.taskN % 3 === 0 && n >= 2 && (s.wall > 0 || s.lv.def > 1)) { if (s.wall > 0) s.wall--; else s.lv.def--; if (mine(s.owner)) notes.push({ type: 'siege', site: s.index, text: `La flotte de ${N(f.owner)} abat des défenses de ${s.name}` }); }
    } else if (f.task === 'raz') {
      const k = Math.min(1, this.forceMen(f) / 2000), g = Math.round((s.pop / 55 + 4 * s.lv.port) * k); P.gold += g; if (foe) foe.gold = Math.max(0, foe.gold - g); s.content = Math.max(0, s.content - 5 * k); s.pop = Math.max(20, Math.round(s.pop * (1 - 0.02 * k))); s.pillaged = Math.max(s.pillaged || 0, 4);
      P.rep = clamp(P.rep - 1, 0, 100); f.provisions = Math.min(3, f.provisions + 0.6); if (this.garrisonUnits(s).length) lose(0.97); this.addScore(f.owner, s.owner, 1); if (mine(s.owner)) notes.push({ type: 'supply', site: s.index, text: `Descente de ${N(f.owner)} à ${s.name} : ${g} or` });
    } else if (f.task === 'rvt') {
      if (P.gold < 8) return; let k = 0; for (const o of this.forces.values()) if (o !== f && !this.isFleet(o) && this.friendly(f.owner, o.owner) && o.provisions < 3 && near(this.forceSite(o), s, 4)) { o.provisions = Math.min(3, o.provisions + Math.min(1.2, 0.4 * n)); k++; } if (k) P.gold -= 8;
    } else if (f.task === 'crs') for (const p of Object.values(this.polities)) {
      if (!p.alive || !this.atWar(f.owner, p.id)) continue; for (const r of p.routes || []) {
        if (!r.sea || r.stop || !this.passes(r, s) || this.rand() > Math.min(0.3, 0.06 * n) / (1 + 0.6 * this.seaGuard(p.id, s))) continue; const g = Math.floor(Math.min(p.gold, (r.v || 0) * 4)); p.gold -= g; P.gold += g; this.addScore(f.owner, p.id, 1); this.prizeN = (this.prizeN || 0) + 1;
        if (mine(p.id)) notes.push({ type: 'gold', site: s.index, p: [f.owner, p.id], text: `Prise en mer : la cargaison de ${this.sites[r.a].name} pour ${this.sites[r.b].name} tombe aux mains de ${N(f.owner)} (${g} or)` }); break;
      }
    }
  },
  /** Un mois de mission autonome d'une flotte. */
  seaAuto(f, A, s, here, pw, W, foes, notes) {
    const me = f.owner, idle = !f.route.length, ports = (q) => this.sites.filter((x) => x.owner === q && x.lv.port > 0 && this.isKnown(x.index)).sort(here), stay = (k) => { if (f.task !== k && !this.canTask(f, k)) this.setTask(f.id, k); };
    if (A.k === 'veiller') {
      const own = this.sites.filter((x) => x.region === A.to && x.owner === me && x.lv.port > 0); if (!own.length) { this.autoEnd(f, notes, 'plus aucun port à garder, la mission s’arrête'); return; }
      const T = foes.filter((o) => this.forcePower(o) < pw * 1.15 && own.some((x) => near(x, this.forceSite(o), 6))).map((o) => this.forceSite(o)).sort(here); if (T.length) this.autoGo(f, T); else if (idle) { if (own.length > 1 && f.taskN >= 6) this.autoGo(f, own.filter((x) => x !== s)); else if (!own.includes(s)) this.autoGo(f, own.sort(here)); else stay('pat'); }
    } else if (A.k === 'escumer') {
      const T = foes.filter((o) => o.owner === A.to && this.forcePower(o) * 0.95 < pw).map((o) => this.forceSite(o)).sort(here); if (T.length) { if (f.mode === 'siege') this.setTask(f.id, 'pat'); this.autoGo(f, T); } else if (idle) { const L = ports(A.to); if (f.mode === 'siege' || (L[0] && near(L[0], s, 5))) stay(this.canTask(f, 'bloc') ? 'pat' : 'bloc'); else this.autoGo(f, L); }
    } else if (A.k === 'course') {
      if (!idle) return; const S = this.sites, N = S.length, pts = new Map(); for (const r of this.routesOf(A.to)) if (r.sea && !r.stop) for (const u of r.path) if (u >= N) pts.set(u % N, (pts.get(u % N) || 0) + (r.v || 0));
      const L = [...pts].map(([i, v]) => [S[i], v / (1 + Math.hypot(S[i].x - s.x, S[i].y - s.y) / 25)]).filter(([x]) => !x.owner || !W.has(x.owner)).sort((a, b) => b[1] - a[1]).map(([x]) => x); if (L.length && f.task !== 'crs' && !near(L[0], s, 5)) this.autoGo(f, L); else stay('crs');
    } else if (A.k === 'cotes' && idle) {
      const def = (x) => this.unitsPower(this.garrisonUnits(x)) * (1 + this.fortBonus(x)), L = ports(A.to).filter((x) => !foes.some((o) => o.at === x.index && this.forcePower(o) > pw)).sort((a, b) => def(a) - def(b) || here(a, b)); if (!L.length) { this.autoEnd(f, notes, `plus un port à atteindre chez ${this.polityName(A.to)}`); return; }
      if (s.owner === A.to && (f.taskN || 0) < 4) stay(s.wall > 0 || s.lv.def > 1 ? 'bomb' : 'raz'); else this.autoGo(f, L.filter((x) => x !== s).concat(L));
    }
  },
  /** Flottes de l'ordinateur au repos : elles gardent, courent la mer ou frappent la côte. */
  aiFleets(pid, wars) {
    for (const f of this.forces.values()) {
      if (f.owner !== pid || f.at == null || f.route.length || f.role === 'land' || f.task || f.mode === 'siege' || !this.isFleet(f) || this.rand() > 0.4) continue; const s = this.sites[f.at], foe = s.owner && this.atWar(pid, s.owner);
      const hungry = [...this.forces.values()].some((o) => o.owner === pid && !this.isFleet(o) && o.provisions < 2 && near(this.forceSite(o), s, 4)), L = foe ? (s.lv.def > 1 || s.wall ? ['bomb', 'raz'] : ['raz']) : !wars.length || this.polities[pid].cartaz ? ['pat'] : hungry ? ['rvt'] : ['crs', 'pat'], k = L.find((q) => !this.canTask(f, q)); if (k) this.setTask(f.id, k);
    }
  },
};
