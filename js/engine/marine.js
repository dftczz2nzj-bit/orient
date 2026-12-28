// Ordres des flottes : postures en mer et missions autonomes de l'amiral.
import { clamp } from './util.js';
import { navOf } from '../data/troops.js';

export const SEATASKS = {
  pat: { name: 'Patrouiller', text: 'les corsaires et les flottes ennemies prennent bien moins de navires marchands aux alentours' },
  crs: { name: 'Guerre de course', text: 'prend les cargaisons ennemies qui passent à proximité ; en paix, c’est de la piraterie : prises plus rares, relations et réputation en souffrent' },
  bloc: { name: 'Blocus', text: 'les ports ennemis proches ne reçoivent plus ni grain ni marchands ; une flotte aussi forte peut le lever' },
  bomb: { name: 'Bombarder le port', text: 'murailles, garnison et quais ennemis s’abîment ; les forts ripostent ; 15 or par mois. Navires de guerre seulement' },
  cano: { name: 'Canonner les armées', text: 'les armées ennemies proches de la côte perdent des hommes et du moral, les vôtres se battent mieux. Navires de guerre seulement' },
  raz: { name: 'Descente à terre', text: 'pille le port ennemi puis rembarque ; réputation −1 par mois' },
  rvt: { name: 'Ravitailler l’armée', text: 'vos armées et celles de vos alliés près de la côte reçoivent des vivres ; 8 or par mois' },
  rec: { name: 'Explorer les côtes', text: 'découvre villes et ports au loin ; chaque port nouveau instruit votre capitale. Navires légers seulement' },
  evit: { name: 'Esquiver le combat', text: 'se dérobe devant une flotte plus lente' },
};
export const SEAAUTO = {
  escumer: { name: 'Chasser ses flottes', on: 'pays', text: 'traque les flottes ennemies, puis patrouille devant leurs ports' },
  course: { name: 'Course contre un pays', on: 'pays', text: 'se poste sur ses routes marchandes et prend ses cargaisons' },
  cotes: { name: 'Ravager ses côtes', on: 'pays', text: 'bombarde et pille ses ports, le plus faible d’abord' },
  veiller: { name: 'Garder une côte', on: 'region', text: 'patrouille devant vos ports et chasse les intrus' },
  noeud: { name: 'Tenir un nœud', on: 'noeud', text: 'se poste à un carrefour maritime : patrouille en paix, blocus en guerre, et intercepte les flottes ennemies' },
  perturber: { name: 'Perturber le commerce', on: 'noeud', text: 'prend les cargaisons ennemies qui passent par un carrefour maritime' },
  escorte: { name: 'Escorter une route', on: 'voie', text: 'patrouille de port en port sur une grande route et protège ses marchands' },
};
const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) <= d;
const gapTo = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy, t = l ? clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l, 0, 1) : 0; return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };

export const marine = {
  /** Qui frapper à la course : les royaumes dont des marchands naviguent, ceux avec qui on est en guerre d'abord. */
  corsairTargets(pid = this.player) {
    const L = []; for (const [q, p] of Object.entries(this.polities)) {
      if (q === pid || !p.alive || this.friendly(pid, q)) continue; const war = this.atWar(pid, q); if (!war && this.pactBlocksWar(pid, q)) continue;
      const v = (p.routes || []).reduce((a, r) => a + (r.sea && !r.stop ? r.v || 0 : 0), 0); if (v > 0) L.push({ q, war, v });
    }
    return L.sort((a, b) => b.war - a.war || b.v - a.v);
  },
  /** Un seul ordre : des navires (flotte, ou navires à quai) partent en corsaires, ici même ou contre un royaume. */
  corsairLaunch(src, to, pid = this.player) {
    let f = src.f ? this.forces.get(src.f) : null; const s = f ? null : this.sites[src.i];
    if (to && !this.corsairTargets(pid).some((t) => t.q === to)) return { ok: false, reason: 'Aucun marchand à prendre là' };
    if (f) { if (f.owner !== pid || !this.isFleet(f)) return { ok: false, reason: 'Impossible' }; if (f.at == null) return { ok: false, reason: 'La flotte est en route' }; }
    else {
      const uids = s && s.owner === pid ? this.garrisonUnits(s).filter((u) => u.cls === 'ship').map((u) => u.id) : []; if (!uids.length) return { ok: false, reason: 'Aucun navire à quai' };
      s.course = false; f = this.createForce(pid, uids, s.index);
    }
    if (f.mode === 'siege') { const x = this.sites[f.at]; f.mode = 'hold'; f.arrived = false; if (![...this.forces.values()].some((o) => o !== f && o.at === f.at && o.mode === 'siege')) x.siege = null; }
    f.route = []; f.grp = null; f.garde = null; f.task = null; f.taskN = 0; f.auto = null; f.mode = 'hold'; delete f.rally;
    if (to) f.auto = { k: 'course', to, list: [to], since: this.t, rest: false, pirate: !this.atWar(pid, to) };
    else { f.task = 'crs'; }
    this.emit(false); return { ok: true, force: f };
  },
  /** La flotte corsaire rentre au port le plus proche. */
  corsairRecall(fid) {
    const f = this.forces.get(fid); if (!f) return { ok: false, reason: 'Impossible' };
    f.auto = null; f.task = null; f.taskN = 0; f.route = [];
    if (f.at != null) { const s = this.sites[f.at]; this.autoGo(f, this.sites.filter((x) => x.owner === f.owner && x.lv.port > 0 && !x.siege).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))); }
    this.emit(false); return { ok: true };
  },
  canSeaTask(f, k) {
    if (!SEATASKS[k]) return 'Réservé aux armées de terre'; const s = this.sites[f.at], foe = s.owner && this.atWar(f.owner, s.owner);
    if (k === 'rec') return this.lightOf(f) ? null : 'Il faut un navire léger';
    if ((k === 'bomb' || k === 'cano') && !this.gunsOf(f)) return 'Il faut un navire de guerre';
    if (k === 'cano') return this.gunTargets(f).length ? null : 'Aucune armée ennemie à portée';
    if (k === 'bloc' && s.kind === 'mer') return this.warsOf(f.owner).length ? null : 'Seulement en guerre';
    if (k === 'bloc') return this.sites.some((x) => x.owner && x.lv.port > 0 && near(x, s, 3) && this.atWar(f.owner, x.owner)) ? null : 'Aucun port ennemi à portée';
    if (k === 'bomb' || k === 'raz') return !foe ? 'Seulement devant un port ennemi' : k === 'raz' && this.isScorched(s) ? 'Il n’y a plus rien à prendre' : null; return k === 'rvt' && !this.warsOf(f.owner).length ? 'Seulement en guerre' : null;
  },
  /** Force d'une flotte dans la guerre du commerce : un navire léger y vaut deux navires de guerre. */
  lightOf(f) { return this.forceUnits(f).filter((u) => u.nav === 'leg').length; },
  raidOf(f) { return this.forceUnits(f).reduce((a, u) => a + (u.cls !== 'ship' ? 0 : u.nav === 'leg' ? 1.6 : u.nav === 'tra' ? 0.1 : 0.8), 0); },
  /** Navires de guerre d'une flotte, comptés à leur effectif. */
  gunsOf(f) { return this.forceUnits(f).reduce((a, u) => a + (u.cls === 'ship' && navOf(u).canon ? u.men / u.max : 0), 0); },
  /** Armées ennemies à portée de canon : au bord de l'eau, près de la flotte. */
  gunTargets(f) { if (f.at == null) return []; const s = this.sites[f.at]; return [...this.forces.values()].filter((o) => { if (o.at == null || !this.atWar(f.owner, o.owner) || this.isFleet(o)) return false; const t = this.sites[o.at]; return t.coastal && near(t, s, 1.6); }); },
  /** Appui des canons amis à une armée qui se bat sur la côte : +6 % par navire de guerre, +30 % au plus. */
  gunHelp(pid, site) { if (!site.coastal) return 1; let n = 0; for (const f of this.forces.values()) if (f.at != null && this.isFleet(f) && this.friendly(pid, f.owner) && near(this.sites[f.at], site, 1.6)) n += this.gunsOf(f); return 1 + Math.min(0.3, 0.06 * n); },
  shipsOf(f) { return this.forceUnits(f).filter((u) => u.cls === 'ship').length; },
  /** Protection des marchands de pid autour d'un lieu : navires en patrouille, à lui ou à ses amis. */
  seaGuard(pid, L) { let n = 0; for (const f of this.forces.values()) if (f.task === 'pat' && f.at != null && this.friendly(pid, f.owner) && near(this.sites[f.at], L, 7)) n += this.raidOf(f); return n; },
  /** Une route marchande passe-t-elle à portée d'un lieu ? */
  passes(r, s) { const S = this.sites, N = S.length; return r.path.some((u, i) => i && u >= N && r.path[i - 1] >= N && gapTo(s, S[r.path[i - 1] % N], S[u % N]) < 6); },
  seaTaskMonth(f, notes) {
    const me = this.player, P = this.polities[f.owner], s = this.sites[f.at], n = this.shipsOf(f), U = this.forceUnits(f), foe = this.polities[s.owner], mine = (o) => o === me || f.owner === me, N = (q) => this.polityName(q), lose = (k) => { for (const u of U) u.men = Math.max(10, Math.round(u.men * k)); }; if (!n) return;
    if (f.task === 'bomb') {
      if (P.gold < 15) return; P.gold -= 15; const c = this.gunsOf(f); s.content = Math.max(0, s.content - Math.min(8, 2 * c)); this.addScore(f.owner, s.owner, 1);
      for (const u of this.garrisonUnits(s)) u.men = Math.max(10, Math.round(u.men * (1 - Math.min(0.12, 0.025 * c)))); lose(1 - 0.012 * (s.lv.def + s.wall));   // la garnison souffre, les forts ripostent
      if (f.taskN % 5 === 0 && s.lv.port > 1 && c >= 2) { s.lv.port--; if (mine(s.owner)) notes.push({ type: 'siege', site: s.index, p: [f.owner, s.owner], text: `Les canons de ${N(f.owner)} détruisent des quais à ${s.name}` }); }
      if (f.taskN % 3 === 0 && c >= 1.5 && (s.wall > 0 || s.lv.def > 1)) { if (s.wall > 0) s.wall--; else s.lv.def--; if (mine(s.owner)) notes.push({ type: 'siege', site: s.index, text: `La flotte de ${N(f.owner)} abat des défenses de ${s.name}` }); }
    } else if (f.task === 'rec') {
      if (f.owner !== me) return; const r = 5 + 0.6 * Math.min(4, f.taskN); let k = 0; for (const x of this.sites) if (!this.vis[x.index] && near(x, s, r)) { this.vis[x.index] = 1; this.known[x.index] = { owner: x.owner, building: x.building, turn: this.t }; if (x.lv.port > 0) k++; }
      if (k) { this.fogVer = (this.fogVer || 0) + 1; const c = this.sites[this.capitalOf(me)]; if (c) c.techPts += 6 * k; notes.push({ type: 'move', force: f.id, site: s.index, text: `${f.name} découvre ${k} port${k > 1 ? 's' : ''} inconnu${k > 1 ? 's' : ''}` }); }
    } else if (f.task === 'cano') {
      const c = this.gunsOf(f); for (const o of this.gunTargets(f)) { const k = Math.min(0.1, 0.02 * c); let m = 0; for (const u of this.forceUnits(o)) { const d = Math.min(u.men - 10, Math.round(u.men * k)); if (d > 0) { u.men -= d; m += d; } } o.morale = clamp(o.morale - Math.min(12, 3 * c), 0, 100); this.addScore(f.owner, o.owner, 1); if (this.forceUnits(o).some((u) => u.cls === 'art')) lose(0.97); if (mine(o.owner)) notes.push({ type: 'battle', site: o.at, p: [f.owner, o.owner], text: `La flotte de ${N(f.owner)} canonne ${o.name} près de ${this.sites[o.at].name} : ${m} hommes perdus` }); }
    } else if (f.task === 'raz') {
      const k = Math.min(1, this.forceMen(f) / 2000), g = Math.round((s.pop / 110 + 4 * s.lv.port) * k); P.gold += g; if (foe) foe.gold = Math.max(0, foe.gold - g); s.content = Math.max(0, s.content - 5 * k); s.pop = Math.max(20, Math.round(s.pop * (1 - 0.02 * k))); s.pillaged = Math.max(s.pillaged || 0, 4);
      P.rep = clamp(P.rep - 1, 0, 100); f.provisions = Math.min(3, f.provisions + 0.6); if (this.garrisonUnits(s).length) lose(0.97); this.addScore(f.owner, s.owner, 1); if (mine(s.owner)) notes.push({ type: 'supply', site: s.index, text: `Descente de ${N(f.owner)} à ${s.name} : ${g} or` });
    } else if (f.task === 'rvt') {
      if (P.gold < 8) return; let k = 0; for (const o of this.forces.values()) if (o !== f && !this.isFleet(o) && this.friendly(f.owner, o.owner) && o.provisions < 3 && near(this.forceSite(o), s, 4)) { o.provisions = Math.min(3, o.provisions + Math.min(1.2, 0.4 * n)); k++; } if (k) P.gold -= 8;
    }
  },
  /** Carrefours maritimes où poster une flotte : les plus fréquentés, les plus proches d'abord. */
  nodeTargets(f, k) {
    const me = f.owner, S = this.sites, n = S.length, s0 = this.forceSite(f), L = []; for (const s of S) { const v = this.seaTr?.get(s.index) || 0; if (s.kind !== 'mer' && !(v >= 1 && s.lv.port > 0 && s.owner && (k === 'noeud' ? this.friendly(me, s.owner) : this.atWar(me, s.owner)))) continue; L.push([s, v / (1 + Math.hypot(s.x - s0.x, s.y - s0.y) / 25)]); }
    return L.sort((a, b) => b[1] - a[1]).slice(0, 12).map(([s]) => [s.index, `${s.name} · ${Math.round(this.seaTr?.get(s.index) || 0)} or`]);
  },
  /** Un mois de mission autonome d'une flotte. */
  seaAuto(f, A, s, here, pw, W, foes, notes) {
    const me = f.owner, idle = !f.route.length, ports = (q) => this.sites.filter((x) => x.owner === q && x.lv.port > 0 && this.isKnown(x.index)).sort(here), stay = (k) => { if (f.task !== k && !this.canTask(f, k)) this.setTask(f.id, k); };
    if (A.k === 'noeud' || A.k === 'perturber') {
      const t = this.sites[A.to]; if (t.owner && this.atWar(me, t.owner) && A.k === 'noeud') { this.autoEnd(f, notes, `${t.name} est passé à l’ennemi, la mission s’arrête`); return; }
      if (s !== t) { if (idle) this.autoGo(f, [t]); return; } stay(A.k === 'perturber' ? (this.canTask(f, 'crs') ? 'pat' : 'crs') : this.canTask(f, 'bloc') ? 'pat' : 'bloc');
    } else if (A.k === 'veiller') {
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
      if (f.owner !== pid || f.at == null || f.route.length || f.role === 'land' || f.mode === 'siege' || !this.isFleet(f)) continue; if (this.aiGunboat(f, wars)) continue; if (f.task || this.rand() > 0.4) continue; const s = this.sites[f.at], foe = s.owner && this.atWar(pid, s.owner);
      const hungry = [...this.forces.values()].some((o) => o.owner === pid && !this.isFleet(o) && o.provisions < 2 && near(this.forceSite(o), s, 4)), L = !this.canTask(f, 'cano') && this.rand() < 0.7 ? ['cano'] : foe ? (s.lv.def > 1 || s.wall ? ['bomb', 'raz'] : ['raz']) : !wars.length || this.polities[pid].cartaz ? ['pat'] : hungry ? ['rvt'] : ['crs', 'pat'], k = L.find((q) => !this.canTask(f, q)); if (k) this.setTask(f.id, k);
    }
  },
};
