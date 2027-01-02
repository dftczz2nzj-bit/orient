// Commandants de citadelle : une personne de la cour tient la place et règle la vie de la garnison.
import { TECH_REQ } from '../data/slots.js';
import { WALL_TECH } from './economy.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PREP_MAX = 0.5;
/** La redoute : petit ouvrage que la garnison au travail élève autour de la citadelle. */
export const REDOUTE = { men: 5000, places: 17, bonus: 0.05, bonusMax: 6, max: 20, months: 3 };
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const VIES = {
  drill: { name: 'Entraînement', talent: 'war', text: 'les troupes montent en grade, mois après mois' },
  def: { name: 'Défense', talent: 'war', text: 'un bonus défensif se construit peu à peu (jusqu’à +50 %)' },
  work: { name: 'Travail', talent: 'gov', text: 'la garnison coûte moins cher, le lieu produit davantage, et les soldats bâtissent sans frais redoutes, défenses et remparts' },
};

/** Citadelles et bastions navals ont un commandant et une vie de garnison. */
export const aCommandant = (s) => s.rang === 'cit' || s.rang === 'bast';
export const commandants = {
  cdtOf(s) { const x = s.cdt && this.gen.get(s.cdt); return x && x.owner === s.owner && x.cdtAt === s.index ? x : null; },
  cdtTalent(s, vie = s.vie) { const x = this.cdtOf(s); return x ? this.talent(x, VIES[vie || 'drill'].talent) : 0; },
  /** Ce que vaut la vie de garnison, par mois ou en permanence. */
  cdtEffect(s, vie = s.vie || 'drill') {
    const t = this.cdtTalent(s, vie);
    return vie === 'drill' ? { xp: 0.08 + 0.015 * t } : vie === 'def' ? { prep: 0.012 + 0.002 * t } : { up: 0.2 + 0.02 * t, prod: 0.1 + 0.02 * t };
  },
  workUp(s) { return s.vie === 'work' && this.cdtOf(s) ? this.cdtEffect(s).up : 0; },
  workProd(s) { return s.vie === 'work' && this.cdtOf(s) ? this.cdtEffect(s).prod : 0; },
  /** Ce que la garnison au travail bâtira ensuite, sans frais et sans occuper d'emplacement : défenses puis remparts, à tour de rôle. */
  nextWork(s) {
    // les redoutes d'abord (dès la défense 1, sans emplacement) : une par tranche de 5 000 hommes à tenir
    const men = this.menAt(s), main = this.cdtOf(s) && men > 0 ? 0.6 + 0.08 * this.cdtTalent(s, 'work') : 0, n = s.redoutes || 0;
    if (s.lv.def > 0 && n < this.redoutesVoulues(s)) {
      const pace = main * clamp(men / REDOUTE.men, 0.2, 1.5), cost = REDOUTE.months;
      return { cat: 'redoute', lv: n + 1, pace, cost, months: pace ? Math.max(1, Math.ceil((cost - (s.ouvrage || 0)) / pace - 1e-6)) : null };
    }
    const t = this.effTech(s), can = (cat, lv) => !s.queue.some((q) => q.kind === 'build' && q.cat === cat) && t >= (cat === 'wall' ? WALL_TECH : TECH_REQ)[lv];
    const def = s.lv.def < 5 && can('def', s.lv.def + 1) ? { cat: 'def', lv: s.lv.def + 1 } : null, wall = s.lv.def > 0 && s.wall < 3 && can('wall', s.wall + 1) ? { cat: 'wall', lv: s.wall + 1 } : null;
    const w = def && wall ? (s.lv.def <= s.wall + 1 ? def : wall) : def || wall; if (!w) return null;
    // il faut des bras (plein rendement vers 5 000 hommes) et un bon intendant
    const pace = main * clamp(men / 5000, 0.2, 1.5), cost = 6 * w.lv;
    return { ...w, pace, cost, months: pace ? Math.max(1, Math.ceil((cost - (s.ouvrage || 0)) / pace - 1e-6)) : null };
  },
  /** Point de rassemblement : camp de réserve, ou rendez-vous d'une armée en route. */
  pointRalliement(s) { return !!s.depot || [...this.forces.values()].some((f) => f.owner === s.owner && f.rally === s.index); },
  /** Les hommes disponibles dans le bloc de terres d'un lieu (calculés une fois par mois). */
  disponibles(s) {
    let c = this._dispo;
    if (!c || c.t !== this.t || c.pid !== s.owner) {
      const Z = this.zones(s.owner), par = new Map(); for (const e of this.spare(s.owner).L) if (e.u.cls !== 'ship') { const z = Z(e.s.index); par.set(z, (par.get(z) || 0) + e.u.men); }
      c = this._dispo = { t: this.t, pid: s.owner, Z, par };
    }
    return c.par.get(c.Z(s.index)) || 0;
  },
  /** Une redoute par tranche de 5 000 hommes à loger ; à un point de rassemblement, de la place pour le double de ce qui est disponible. Vingt au plus. */
  redoutesVoulues(s) {
    let men = Math.max(this.wanted(s) || 0, this.menAt(s));
    if (this.pointRalliement(s)) men = Math.max(men, 2 * (this.disponibles(s) || 0));
    return Math.min(REDOUTE.max, Math.ceil(men / REDOUTE.men));
  },
  /** Une redoute est prête : on y fait venir les troupes disponibles, en commençant par les villes sans défense. */
  garnirRedoute(s) {
    const pid = s.owner, Z = this.zones(pid); if (s.siege) return 0;
    let places = Math.min(REDOUTE.places, this.freeRoom(s, new Set())), men = 0; const orders = [];
    const rang = (e) => (e.s.rang === 'nu' ? 0 : !e.s.rang ? (e.s.depot ? 2 : 1) : 3);
    const L = this.spare(pid).L.filter((e) => e.u.cls !== 'ship' && e.s !== s && Z(e.s.index) === Z(s.index) && !(e.s.rang && this.rankWeight(e.s) >= this.rankWeight(s)) && !(e.s.depot && this.pointRalliement(e.s) && e.s.rang))
      .sort((a, b) => rang(a) - rang(b) || dist2(a.s, s) - dist2(b.s, s));
    for (const e of L) { const w = this.roomOf(e.u); if (w > places || men >= REDOUTE.men) continue; places -= w; men += e.u.men; orders.push({ ...e, dest: s }); }
    return orders.length ? this.dispatch(orders, pid) : 0;
  },
  /** Ce qu'il reste à bâtir ici : des défenses ou remparts, des redoutes. */
  travaux(s) {
    const t = this.effTech(s), def = (s.lv.def < 5 && t >= TECH_REQ[s.lv.def + 1]) || (s.lv.def > 0 && s.wall < 3 && t >= WALL_TECH[s.wall + 1]);
    return { def, red: s.lv.def > 0 && (s.redoutes || 0) < this.redoutesVoulues(s) };
  },
  setCommander(i, id, pid = this.player) {
    const s = this.sites[i], x = id ? this.gen.get(id) : null; if (!s || s.owner !== pid || (id && !aCommandant(s))) return false;
    if (x && x.id === s.cdt) return true;
    if (id && (!x || x.owner !== pid || !this.isIdle(x))) return false;
    const old = this.cdtOf(s); if (old) this.vacate(old, 1);
    s.cdt = x ? x.id : null; if (x) { x.cdtAt = i; x.since = this.t; s.vie ||= 'drill'; }
    this.recompute(); this.emit(false); return true;
  },
  setVie(i, vie, pid = this.player) { const s = this.sites[i]; if (!s || s.owner !== pid || !VIES[vie]) return false; s.vie = vie; this.recompute(); this.emit(false); return true; },
  /** Tout ce qu'il faut savoir d'une citadelle, pour l'écran de gestion. */
  citadels(pid = this.player) {
    return this.sites.filter((s) => s.owner === pid && aCommandant(s)).map((s) => {
      const us = this.garrisonUnits(s), land = us.filter((u) => u.cls !== 'ship'), grades = [0, 0, 0, 0], arms = {}; let men = 0, xp = 0, up = 0;
      for (const u of land) { men += u.men; xp += this.xpOf(u) * u.men; grades[u.vet || 0]++; arms[u.cls] = (arms[u.cls] || 0) + u.men; }
      for (const u of us) up += this.unitUpkeep(u);
      return { s, men, want: this.wanted(s), way: this.menTo(s), levy: this.levying(s).men, units: land.length, ships: us.length - land.length, arms, grades, xp: men ? xp / men : 0, up, def: this.fortBonus(s), cdt: this.cdtOf(s), vie: s.vie || 'drill' };
    }).sort((a, b) => b.want - a.want || a.s.name.localeCompare(b.s.name));
  },
  /** La même vie partout. filtre ('def', 'red' ou 'both') : le travail seulement là où il y a à bâtir ; les autres passent à \"autres\" (ou ne changent pas). */
  setAllVie(vie, pid = this.player, only = null, filtre = '', autres = '') {
    if (!VIES[vie]) return 0; let n = 0;
    for (const s of this.sites.filter((s) => s.owner === pid && aCommandant(s) && (!only || only.has(s.index)))) {
      const w = vie === 'work' && filtre ? this.travaux(s) : null, oui = !w || (filtre === 'def' ? w.def : filtre === 'red' ? w.red : w.def || w.red);
      if (oui) { s.vie = vie; n++; } else if (VIES[autres]) s.vie = autres;
    }
    this.recompute(); this.emit(false); return n;
  },
  /** Les meilleures personnes libres dans chaque citadelle sans commandant. */
  fillCommanders(pid = this.player, only = null) {
    let n = 0;
    for (const s of this.sites.filter((s) => s.owner === pid && aCommandant(s) && !this.cdtOf(s) && (!only || only.has(s.index))).sort((a, b) => this.menAt(b) - this.menAt(a))) {
      const x = this.idleOf(pid, VIES[s.vie || 'drill'].talent)[0]; if (!x) break; if (this.setCommander(s.index, x.id, pid)) n++;
    }
    return n;
  },
  commanderMonth(notes) {
    for (const s of this.sites) {
      if (!s.cdt && !s.prep) continue;
      let x = this.cdtOf(s);
      if (x && (!aCommandant(s) || s.owner !== x.owner)) { this.vacate(x, 1); x = null; }
      if (!x) s.cdt = null;
      // les ouvrages tenus prêts se dégradent quand plus personne ne les entretient
      if (x && s.vie === 'def' && !s.siege) s.prep = Math.min(PREP_MAX, (s.prep || 0) + this.cdtEffect(s).prep);
      else if (!s.siege) s.prep = clamp((s.prep || 0) - 0.01, 0, PREP_MAX);
      if (x && s.vie === 'work' && !s.siege) {
        const w = this.nextWork(s);
        if (w?.pace) {
          s.ouvrage = (s.ouvrage || 0) + w.pace;
          if (s.ouvrage >= w.cost) {
            s.ouvrage = 0; if (w.cat === 'redoute') { s.redoutes = w.lv; this.garnirRedoute(s); this._dispo = null; } else if (w.cat === 'wall') s.wall = w.lv; else { if (!s.lv.def) { s.horsDef = true; if (!s.ft) this.marquerBati(s); } s.lv.def = w.lv; } this.dirty = true;
            if (s.owner === this.player) notes.push({ type: 'build', site: s.index, fait: w.cat, text: w.cat === 'redoute' ? `${s.name} : la garnison a élevé une redoute (${w.lv})` : `${s.name} : la garnison a élevé ${w.cat === 'wall' ? 'les remparts' : 'les défenses'} (niveau ${w.lv})` });
          }
        }
      }
      if (x && s.vie === 'drill' && !s.siege) {
        const xp = this.cdtEffect(s).xp; let up = 0;
        for (const u of this.garrisonUnits(s)) { if (u.cls === 'ship') continue; const v = u.vet || 0; this.addXp(u, xp); if ((u.vet || 0) > v) up++; }
        if (up && s.owner === this.player) notes.push({ type: 'recruit', site: s.index, text: `${s.name} : ${up} unité${up > 1 ? 's montent' : ' monte'} en grade sous ${x.name}` });
      }
    }
  },
};
