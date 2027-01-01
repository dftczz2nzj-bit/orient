// Ordres de campagne : embuscade, camp retranché, ravage, coupure des convois, esquive, exercice, marche forcée, poursuite, corruption d'une garnison, soulèvement d'un pays occupé, affranchissement.
import { POLITIES } from '../data/polities.js';
import { FACT } from '../data/factions.js';
import { clamp } from './util.js';
import { SEATASKS, SEAAUTO } from './marine.js';

export const TASKS = {
  amb: { name: 'Embuscade', text: 'cachée après un mois : +50 % de puissance au premier choc en montagne ou sur un pont, +25 % ailleurs' },
  camp: { name: 'Camp retranché', text: 'défense +15 % par mois, jusqu’à +45 % ; 10 or par mois' },
  rav: { name: 'Ravager le pays', text: 'or et vivres pris à l’ennemi, sa population souffre ; réputation −1 par mois' },
  conv: { name: 'Couper les convois', text: 'les villes ennemies voisines ne reçoivent plus de grain et leurs routes marchandes sont coupées ; les armées ennemies des environs perdent leurs vivres' },
  evit: { name: 'Esquiver le combat', text: 'se dérobe devant une armée plus lente' },
  drill: { name: 'Exercice', text: 'moral, et un grade de vétéran au bout de six mois ; 2 or par unité et par mois' },
};
/** Missions autonomes : le général mène l'affaire seul, mois après mois. on : région ou royaume visé. */
export const AUTO = {
  prendre: { name: 'Conquérir une région', on: 'region', text: 'assiège une à une les places ennemies, la plus faible d’abord' },
  garder: { name: 'Défendre une région', on: 'region', text: 'secourt les villes assiégées et traque les armées ennemies qui y entrent' },
  chasser: { name: 'Traquer ses armées', on: 'pays', text: 'cherche les armées ennemies qu’elle peut battre' },
  harceler: { name: 'Harceler le pays', on: 'pays', text: 'ravage, coupe les convois, se dérobe devant plus fort' },
  pacifier: { name: 'Pacifier une région', on: 'region', text: 'va de ville en ville calmer le mécontentement : +4 par mois' },
  rallier: { name: 'Explorer et rallier', on: 'region', text: 'explore les routes inconnues, rallie les lieux libres de votre culture et soumet les autres quand la victoire est sûre' },
  voie: { name: 'Protéger une route', on: 'voie', text: 'va d’étape en étape, chasse l’ennemi et décourage les brigands' },
};
export const autoDef = (k) => AUTO[k] || SEAAUTO[k];
const RISE_WAIT = 36, near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) <= d;

export const orders = {
  cavShare(f) { const U = this.forceUnits(f), T = this.unitsPower(U) || 1; return this.unitsPower(U.filter((u) => u.cls === 'cav')) / T; },
  canTask(f, k) {
    if (!f || !(TASKS[k] || SEATASKS[k])) return 'Impossible'; if (f.at == null) return 'En route'; if (this.isFleet(f)) return this.canSeaTask(f, k); if (!TASKS[k]) return 'Réservé aux flottes'; const s = this.sites[f.at], foe = s.owner && this.atWar(f.owner, s.owner), home = s.owner && this.friendly(f.owner, s.owner);
    if (k === 'drill') return home ? null : 'Seulement en pays ami'; if (k === 'rav') return !foe ? 'Seulement en pays ennemi' : this.isScorched(s) ? 'Il n’y a plus rien à prendre' : null; if (k === 'conv') return foe || this.warsOf(f.owner).length ? null : 'Seulement en guerre'; return null;
  },
  /** Donne une posture à l'armée ; null pour la lever. Ravager lève le siège en cours, comme toute posture. */
  setTask(fid, k) {
    const f = this.forces.get(fid); if (!f) return { ok: false, reason: 'Impossible' }; if (!k) { f.task = null; f.taskN = 0; this.emit(false); return { ok: true }; } const w = this.canTask(f, k); if (w) return { ok: false, reason: w };
    if (f.mode === 'siege') { const s = this.sites[f.at]; f.mode = 'hold'; f.arrived = false; if (![...this.forces.values()].some((o) => o !== f && o.at === f.at && o.mode === 'siege')) s.siege = null; }
    f.route = []; f.task = k; f.taskN = 0; this.emit(false); return { ok: true };
  },
  /** Effet de la posture sur la puissance au combat. */
  taskPower(f, defending, site) {
    if (!f) return 1; let m = f.haste && f.arrived ? 0.9 : 1; if (f.task === 'amb' && f.taskN >= 1 && defending) m *= site && (this.isRough(site) || site.kind === 'pont') ? 1.5 : 1.25; if (f.task === 'camp' && defending) m *= 1 + 0.15 * Math.min(3, f.taskN); { const G = f.grp && this.groupOf(f), x = G && this.marshalOf(G); if (x) m *= 1 + 0.01 * this.talent(x, 'war'); } if (f.task === 'rav' || f.task === 'conv') m *= 0.85; return m;   // des troupes dispersées se battent moins bien
  },
  hidden(f) { return f.task === 'amb' && f.taskN >= 1; },
  /** Une armée qui esquive se dérobe si elle est plus rapide et si un passage est libre. */
  slip(f, foe) {
    if ((f.task !== 'evit' && f.auto?.k !== 'harceler') || f.at == null || this.forceSpeed(f) < this.forceSpeed(foe) * 1.05 || this.rand() > 0.75) return false; const sea = this.isFleet(f), L = (sea ? this.seaEdges(f.at, f.owner).filter((e) => e.km < 900) : this.adj[f.at].filter((e) => e.kind === 'land')).filter((e) => this.canEnter(f.owner, this.sites[e.to].owner) && ![...this.forces.values()].some((o) => o.at === e.to && this.atWar(o.owner, f.owner))).map((e) => this.sites[e.to]).sort((a, b) => (b.owner && this.friendly(f.owner, b.owner) ? 1 : 0) - (a.owner && this.friendly(f.owner, a.owner) ? 1 : 0));
    if (!L.length) return false; f.at = L[0].index; f.edge = null; f.route = []; f.mode = 'hold'; f.morale = clamp(f.morale - 3, 0, 100); return true;
  },
  ordersMonth(notes) {
    this.livrerButins(notes); this.placesMois(notes); const me = this.player; for (const f of [...this.forces.values()]) {
      const U = this.forceUnits(f), P = this.polities[f.owner]; if (!U.length || !P) continue; if (f.haste && (f.edge || f.arrived)) { f.morale = clamp(f.morale - 8, f.garde != null || f.port != null ? 30 : 0, 100); for (const u of U) u.men = Math.max(10, Math.round(u.men * 0.98)); }
      if (!f.task) continue; if (f.at == null || f.route.length || f.mode === 'siege' || this.canTask(f, f.task)) { f.task = null; f.taskN = 0; continue; }
      const s = this.sites[f.at]; f.taskN = (f.taskN || 0) + 1;
      if (this.isFleet(f)) { this.seaTaskMonth(f, notes); continue; }
      if (f.task === 'camp') { if (P.gold < 10) { f.taskN = Math.max(0, f.taskN - 1); } else P.gold -= 10; }
      else if (f.task === 'drill') { const c = 2 * U.length; if (P.gold < c) { f.taskN--; continue; } P.gold -= c; f.morale = clamp(f.morale + 3, 0, 100); if (f.taskN >= 6) { let n = 0; for (const u of U) if (!u.vet) { this.addXp(u, 1.5 - this.xpOf(u)); n++; } f.task = null; f.taskN = 0; if (f.owner === me) notes.push({ type: 'recruit', force: f.id, text: n ? `${f.name} : six mois d’exercice, ${n} unités aguerries` : `${f.name} n’a plus rien à apprendre à l’exercice` }); } }
      else if (f.task === 'rav') {
        const k = Math.min(1, this.forceMen(f) / 3000) * (0.7 + 0.6 * this.cavShare(f)), g = Math.round((s.pop / 120) * k), foe = this.polities[s.owner]; this.chargerButin(f, { or: g }); if (foe) foe.gold = Math.max(0, foe.gold - g); s.pop = Math.max(20, Math.round(s.pop * (1 - 0.03 * k))); s.content = Math.max(0, s.content - 6 * k); s.food = Math.max(0, s.food * (1 - 0.3 * k)); s.pillaged = Math.max(s.pillaged || 0, 4); f.provisions = Math.min(3, f.provisions + 0.8); P.rep = clamp(P.rep - 1, 0, 100); this.addScore(f.owner, s.owner, 1);
        if (this.garrisonUnits(s).length) for (const u of U) u.men = Math.max(10, Math.round(u.men * 0.985)); if (f.owner === me || s.owner === me) notes.push({ type: 'supply', site: s.index, text: `${this.polityName(f.owner)} ravage les campagnes de ${s.name} : ${g} or` });
      } else if (f.task === 'conv') {
        const k = 0.35 + 0.65 * Math.min(1, this.cavShare(f) * 1.6); let n = 0; for (const o of this.forces.values()) { if (!this.atWar(f.owner, o.owner) || this.isFleet(o) || !near(this.forceSite(o), s, 4.5)) continue; const os = this.forceSite(o); if (os.owner === o.owner && o.mode !== 'siege') continue; o.provisions = Math.max(0, o.provisions - 0.7 * k); o.morale = clamp(o.morale - 2, 0, 100); n++; if (o.owner === me) notes.push({ type: 'supply', force: o.id, text: `${o.name} : convois pris par ${this.polityName(f.owner)}` }); }
        if (n) f.provisions = Math.min(3, f.provisions + 0.4); if (this.rand() < 0.15) for (const u of U) u.men = Math.max(10, Math.round(u.men * 0.96));
      }
    }
  },
  // ---------- corrompre une garnison ----------
  bribeCost(f) { const s = this.sites[f.at]; return Math.round((150 + 110 * (s.lv.def + s.wall) + this.garrisonUnits(s).reduce((a, u) => a + u.men, 0) * 0.25) / 10) * 10; },
  bribeOdds(f) { const s = this.sites[f.at], g = this.generalOf(f), sg = s.siege || {}; return clamp(0.1 + 0.05 * (g ? g.intr : 2) + (s.content < 40 ? 0.15 : 0) + 0.08 * Math.min(3, sg.starve || 0) + 0.15 * Math.min(1, (sg.breach || 0) / this.siegeNeed(s)) + this.nv(f.owner, 'secret') / 200 - (this.polities[s.owner]?.capital === s.index ? 0.15 : 0), 0.05, 0.75); },
  canBribe(f) { if (!f || f.at == null || f.mode !== 'siege') return 'Il faut assiéger la place'; const s = this.sites[f.at]; if (!this.garrisonUnits(s).length) return 'Personne à acheter'; const w = 4 - (this.t - (s.siege?.bribe ?? -99)); if (w > 0) return `Portes surveillées : encore ${w} mois`; const c = this.bribeCost(f); return this.polities[f.owner].gold < c ? `Or insuffisant (${c})` : null; },
  bribe(fid, notes = this.pendingNotes || []) {
    const f = this.forces.get(fid), w = this.canBribe(f); if (w) return { ok: false, reason: w }; const s = this.sites[f.at], c = this.bribeCost(f), P = this.polities[f.owner], was = s.owner; s.siege.bribe = this.t;
    if (this.rand() < this.bribeOdds(f)) { P.gold -= c; if (f.owner === this.player || was === this.player) notes.push({ type: 'siege', site: s.index, p: [f.owner, was], text: `Un officier vendu ouvre les portes de ${s.name}` }); this.capture(f, s, notes, false); if (f.owner === this.player) this.recompute(); this.emit(true); return { ok: true, win: true }; }
    P.gold -= Math.round(c / 2); this.emit(false); return { ok: true, win: false };
  },
  // ---------- soulever un pays occupé ----------
  homeTowns(pid, region) { const c = this.cultOf(pid); return this.sites.filter((s) => s.region === region && s.owner && s.owner !== pid && s.kind !== 'pont' && this.shareOf(s, c) >= 0.3 && this.cultOf(s.owner) !== c && this.atWar(pid, s.owner)); },
  canRise(f) {
    if (!f || f.at == null || this.isFleet(f)) return 'Il faut une armée sur place'; const s = this.sites[f.at], T = this.homeTowns(f.owner, s.region); if (this.shareOf(s, this.cultOf(f.owner)) < 0.3) return 'Il faut 30 % de votre peuple dans la ville'; if (!T.length) return 'Aucune ville de votre culture n’y est tenue par un ennemi étranger';
    const w = RISE_WAIT - (this.t - (this.polities[f.owner].rose?.[s.region] ?? -99)); return w > 0 ? `Le pays s’est déjà soulevé : encore ${w} mois` : this.polities[f.owner].gold < 120 ? 'Or insuffisant (120)' : null;
  },
  /** Prévision : unités levées, et part de villes sans garnison prêtes à changer de camp. */
  riseSize(f, free) { const T = this.homeTowns(f.owner, this.sites[f.at].region), c = this.cultOf(f.owner), pop = T.reduce((a, s) => a + s.pop * this.shareOf(s, c), 0), an = T.reduce((a, s) => a + 1 - s.content / 100, 0) / (T.length || 1); return clamp(Math.round((pop / 7000) * (0.6 + an) * (free ? 1.5 : 1)), 1, free ? 6 : 4); },
  levy(f, src, n) { let k = 0; for (let i = 0; i < n; i++) { const s = src[i % src.length]; if (s.pop < 300) continue; const c = this.shareOf(s, this.cultOf(f.owner)) > 0 ? this.cultOf(f.owner) : s.culture; if (s.qs) this.takePeople(s, c, Math.min(350, s.pop * this.shareOf(s, c) * 0.25)); else s.pop = Math.round(s.pop - Math.min(350, s.pop * 0.25)); const u = this.makeUnit(f.owner, 'inf', s, { cult: c }); const x = this.units.get(typeof u === 'string' ? u : u.id); x.men = Math.round(x.max * 0.7); s.garrison = s.garrison.filter((q) => q !== x.id); x.site = null; x.origin = null; x.force = f.id; f.units.push(x.id); k++; } return k; },
  notables(pid) { let n = 0; for (const x of this.courtOf(pid)) if (['noblesse', 'marchand'].includes(FACT[x.fam]?.a)) { x.loy = clamp(x.loy - 8, 0, 100); n++; } return n; },
  /** Appel au soulèvement. free : la liberté est promise aux esclaves qui prennent les armes ; plus de monde, mais nobles et marchands de votre cour s'en inquiètent. */
  rise(fid, free = false, notes = this.pendingNotes || []) {
    const f = this.forces.get(fid), w = this.canRise(f); if (w) return { ok: false, reason: w }; const pid = f.owner, s0 = this.sites[f.at], T = this.homeTowns(pid, s0.region).sort((a, b) => b.pop - a.pop), P = this.polities[pid], foes = new Set(T.map((s) => s.owner)), n = this.riseSize(f, free); P.gold -= 120; (P.rose ||= {})[s0.region] = this.t;
    const units = this.levy(f, T, n), won = [], miens = new Set(T.filter((s) => s.owner === this.player)); for (const s of T) { if (won.length < 4 && !this.garrisonUnits(s).length && this.polities[s.owner]?.capital !== s.index && this.countOwned(s.owner) > 3 && this.rand() < ((70 - s.content) / 100 + (free ? 0.15 : 0)) * Math.min(1, 0.3 + this.shareOf(s, this.cultOf(pid)))) { this.addScore(pid, s.owner, 2 * this.weight(s)); this.giveSite(s, pid, { calm: 6, mood: 60, how: 'set' }); won.push(s); for (const o of this.forces.values()) if (o.at === s.index && o.mode === 'siege' && o.owner === pid) o.mode = 'hold'; } else s.content = Math.max(0, s.content - 15); }
    if (free) this.notables(pid); for (const q of foes) if (this.polities[q]) this.polities[q].weary = clamp((this.polities[q].weary || 0) + 4, 0, 150); this.riseN = (this.riseN || 0) + 1; this.dirty = true;
    for (const s of won) if (miens.has(s)) notes.push({ type: 'revolt', site: s.index, p: [pid, this.player], lost: this.player, text: `${s.name} passe à ${this.polityName(pid)} lors d’un soulèvement` });
    const R = this.regions[s0.region].name; notes.push({ type: 'revolt', site: s0.index, p: [pid, ...foes], text: `${R} s’est soulevé à l’appel de ${this.polityName(pid)} : ${units} unité${units > 1 ? 's' : ''} de partisans${won.length ? `, ${won.map((s) => s.name).join(', ')} libérée${won.length > 1 ? 's' : ''}` : ''}` }); this.recompute(); this.emit(true); return { ok: true, units, won: won.length };
  },
  canFree(f) { if (!f || f.at == null || this.isFleet(f)) return 'Il faut une armée sur place'; const s = this.sites[f.at]; if (!s.owner || !this.atWar(f.owner, s.owner)) return 'Seulement en pays ennemi'; if (s.pop < 600) return 'Trop peu de monde ici'; const w = RISE_WAIT - (this.t - (s.freed ?? -99)); return w > 0 ? `Déjà fait ici : encore ${w} mois` : null; },
  /** Promettre la liberté aux esclaves d'une ville ennemie : ils rejoignent l'armée. */
  freeSlaves(fid, notes = this.pendingNotes || []) {
    const f = this.forces.get(fid), w = this.canFree(f); if (w) return { ok: false, reason: w }; const s = this.sites[f.at], n = this.levy(f, [s], clamp(Math.round(s.pop / 3000), 1, 3)); s.freed = this.t; s.content = Math.max(0, s.content - 12); this.notables(f.owner); this.freeN = (this.freeN || 0) + 1;
    if (f.owner === this.player || s.owner === this.player) notes.push({ type: 'recruit', site: s.index, text: `${s.name} : ${n} unité${n > 1 ? 's' : ''} d’affranchis ${n > 1 ? 'rejoignent' : 'rejoint'} ${f.name}` }); this.recompute(); this.emit(true); return { ok: true, units: n };
  },
  // ---------- missions autonomes ----------
  /** Cibles possibles d'une mission : [identifiant, nom]. */
  autoTargets(f, k, all = false) {
    const me = f.owner, s0 = this.forceSite(f), W = new Set(this.warsOf(me)); const sea = this.isFleet(f); if (!!SEAAUTO[k] !== sea) return []; if (k === 'rallier') return this.rallierCibles(f, all); if (autoDef(k).on === 'voie') return this.voieTargets(f); if (autoDef(k).on === 'noeud') return this.nodeTargets(f, k); if (autoDef(k).on === 'pays') return [...W].filter((q) => this.sites.some((s) => s.owner === q && this.isKnown(s.index))).map((q) => [q, this.polityName(q)]);
    const R = new Map(); for (const s of this.sites) { if (s.kind === 'pont' || (sea && !s.lv.port) || !(k === 'prendre' ? s.owner && W.has(s.owner) && this.isKnown(s.index) : s.owner === me)) continue; const d = Math.hypot(s.x - s0.x, s.y - s0.y); if (!(R.get(s.region) <= d)) R.set(s.region, d); } return [...R].sort((a, b) => a[1] - b[1]).slice(0, all ? 999 : 14).map(([r]) => [r, this.regions[r].name]);
  },
  setAuto(fid, k, to) {
    const f = this.forces.get(fid); if (!f) return { ok: false, reason: 'Impossible' }; if (k) { f.grp = null; f.garde = null; } if (!k) { f.auto = null; this.emit(false); return { ok: true }; } if (!!SEAAUTO[k] !== this.isFleet(f)) return { ok: false, reason: 'Impossible pour cette force' };
    const T = this.autoTargets(f, k, true), list = (Array.isArray(to) ? to : [to]).map((v) => T.find(([i]) => String(i) === String(v))?.[0]).filter((v) => v !== undefined);
    if (!list.length) return { ok: false, reason: T.length ? 'Choisissez une cible' : 'Aucune cible' }; f.auto = { k, to: list[0], list, since: this.t, rest: false }; f.task = null; f.taskN = 0; if (list.length > 1 && f.at != null && k !== 'rallier') this.autoChoose(f, f.auto); this.emit(false); return { ok: true };
  },
  /** Plusieurs cibles : on garde la cible en cours tant qu'elle a un sens, sinon la plus pressante, puis la plus proche. */
  autoChoose(f, A) {
    const me = f.owner, W = new Set(this.warsOf(me)), on = autoDef(A.k).on, here = this.forceSite(f), d = (x) => Math.hypot(x.x - here.x, x.y - here.y);
    const foes = [...this.forces.values()].filter((o) => W.has(o.owner) && this.forceVisible(o)).map((o) => this.forceSite(o));
    const lieux = (t) => on === 'pays' ? this.sites.filter((x) => x.owner === t && x.kind !== 'pont') : on === 'noeud' ? [this.sites[t]] : on === 'voie' ? [] : this.sites.filter((x) => x.region === t && x.kind !== 'pont' && (A.k === 'prendre' ? x.owner && W.has(x.owner) : x.owner === me));
    const valide = (t) => on === 'pays' ? W.has(t) : on === 'voie' || on === 'noeud' ? true : lieux(t).length > 0;
    const presse = (t) => A.k === 'garder' || A.k === 'veiller' ? lieux(t).some((x) => x.siege || foes.some((o) => o === x)) : A.k === 'pacifier' ? lieux(t).some((x) => x.content < 55) : A.k === 'chasser' || A.k === 'escumer' ? foes.some((o) => o.owner === t || [...this.forces.values()].some((q) => q.owner === t && this.forceVisible(q))) : false;
    const V = A.list.filter(valide); if (!V.length) return;
    const prises = new Set([...this.forces.values()].filter((o) => o !== f && o.owner === me && o.auto?.k === A.k && o.id < f.id).map((o) => o.auto.to));
    const P = V.filter(presse), base = P.length ? P : V, libres = base.filter((t) => !prises.has(t)), pool = libres.length ? libres : base;
    if (pool.includes(A.to)) return;
    const loin = (t) => Math.min(1e9, ...lieux(t).map(d));
    A.to = pool.map((t) => [t, loin(t)]).sort((a, b) => a[1] - b[1])[0][0]; A.told = 0;
  },
  /** Les places déjà prises en charge par vos autres armées en mission : assiégées, visées, ou tenues. */
  claimed(f) {
    const T = new Set(), sea = this.isFleet(f);
    for (const o of this.forces.values()) { if (o === f || o.owner !== f.owner || !o.auto || o.auto.rest || this.isFleet(o) !== sea) continue; const t = o.route.length ? o.route[o.route.length - 1] : o.at ?? o.edge?.to; if (t != null) T.add(t); }
    return T;
  },
  /** Parmi des cibles classées, celles que personne d'autre n'a prises ; s'il n'en reste pas, on prête main-forte. */
  spread(f, L) { const T = this.claimed(f), free = L.filter((x) => !T.has(x.index)); return free.length ? free : L; },
  autoEnd(f, notes, why) { notes.push({ type: 'move', force: f.id, text: `${f.name} : ${why}` }); f.auto = null; },
  /** Marche d'une mission : le plus proche lieu de la liste que l'on puisse atteindre. */
  autoGo(f, L) { for (const s of L.slice(0, 6)) if (s.index === f.at || (this.isFleet(f) ? this.seaOrder(f, s.index) : this.aiOrder(f, s.index))) return s; return null; },
  autoMonth(notes) {
    const me = this.player; for (const f of [...this.forces.values()]) {
      const A = f.auto; if (!A || f.owner !== me) continue; if (A.list?.length > 1 && f.at != null && A.k !== 'rallier') this.autoChoose(f, A); const sea = this.isFleet(f); if (sea !== !!SEAAUTO[A.k]) { f.auto = null; continue; } if (f.at == null) continue; const s = this.sites[f.at], here = (a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y), pw = this.forcePower(f), W = new Set(this.warsOf(me)), inR = (x) => x.region === A.to, foes = [...this.forces.values()].filter((o) => W.has(o.owner) && this.isFleet(o) === sea && this.forceVisible(o)), who = autoDef(A.k).on === 'pays' ? this.polityName(A.to) : this.regions[A.to]?.name;
      if (A.pirate && W.has(A.to)) A.pirate = false;   // la guerre déclarée, le pirate devient corsaire
      if (autoDef(A.k).on === 'pays' && !W.has(A.to) && !A.pirate) { this.autoEnd(f, notes, `mission terminée, plus de guerre contre ${who}`); continue; }
      // repos : une armée usée rentre se refaire, puis repart d'elle-même
      const U = this.forceUnits(f), full = U.reduce((a, u) => a + u.men, 0) / (U.reduce((a, u) => a + u.max, 0) || 1), home = s.owner && this.friendly(me, s.owner); if (A.rest && home && f.morale >= 60 && f.provisions >= 2 && (full > 0.75 || s.reserve < 20)) A.rest = false;
      if (!A.rest && f.mode !== 'siege' && (f.morale < 35 || full < 0.45 || (f.provisions < 1 && !home && A.k !== 'harceler'))) { A.rest = true; notes.push({ type: 'move', force: f.id, text: `${f.name}, épuisée, rentre se refaire avant de reprendre sa mission` }); }
      if (A.rest) { if (!home && !f.route.length) this.autoGo(f, this.sites.filter((x) => x.owner === me && x.kind !== 'pont' && !x.siege && (!sea || x.lv.port > 0)).sort(here)); continue; }
      if (autoDef(A.k).on === 'voie') { this.voieGuardMonth(f, A, s, here, pw, foes, notes); continue; }
      if (sea) { this.seaAuto(f, A, s, here, pw, W, foes, notes); continue; }
      if (f.mode === 'siege' && A.k === 'harceler') this.setTask(f.id, this.canTask(f, 'rav') ? 'conv' : 'rav');   // on ne s'attarde pas devant les murs
      if (f.mode === 'siege') {   // le siège se poursuit selon la consigne choisie ; une armée de trop repart si une autre suffit ici
        const chief = A.k === 'prendre' && [...this.forces.values()].find((o) => o !== f && o.owner === me && o.auto?.k === 'prendre' && o.at === f.at && o.mode === 'siege' && o.id < f.id);
        if (!chief || this.forcePower(chief) < this.placeDef(s) * 1.2 || !this.sites.some((x) => x !== s && inR(x) && x.owner && W.has(x.owner) && x.kind !== 'pont' && !this.claimed(f).has(x.index))) continue;
        f.mode = 'hold'; f.arrived = false;
      }
      if (A.k === 'rallier') { this.rallierMois(f, A, s, notes); continue; }
      if (A.k === 'prendre') {
        const L = this.sites.filter((x) => inR(x) && x.owner && W.has(x.owner) && x.kind !== 'pont'); if (!L.length) { this.autoEnd(f, notes, this.sites.some((x) => inR(x) && x.owner === me) ? `mission accomplie, plus d’ennemi en ${who}` : `mission abandonnée, plus d’ennemi à combattre en ${who}`); continue; } if (f.route.length && W.has(this.sites[f.route[f.route.length - 1]].owner)) { const g = f.route[f.route.length - 1], T = this.claimed(f); if (!T.has(g) || L.every((x) => T.has(x.index))) continue; }
        const def = (x) => this.placeDef(x), ok = L.filter((x) => def(x) < pw * 1.6 && !foes.some((o) => o.at === x.index && this.forcePower(o) > pw)); const libres = this.spread(f, ok); if (!ok.length) { if (!A.told) { A.told = 1; notes.push({ type: 'move', force: f.id, text: `${f.name} attend des renforts : les places de ${who} sont trop fortes` }); } continue; }
        if (W.has(s.owner) && libres.includes(s)) { f.mode = 'siege'; s.siege ||= { breach: 0, months: 0, starve: 0 }; continue; } if (!this.autoGo(f, libres.sort((a, b) => def(a) / pw * 4 + Math.hypot(a.x - s.x, a.y - s.y) - def(b) / pw * 4 - Math.hypot(b.x - s.x, b.y - s.y))) && !A.told) { A.told = 1; notes.push({ type: 'move', force: f.id, text: `${f.name} ne trouve pas de route vers ${who}` }); }
      } else if (A.k === 'garder') {
        const own = this.sites.filter((x) => inR(x) && x.owner === me); if (!own.length) { this.autoEnd(f, notes, `${who} est perdue, la mission s’arrête`); continue; } const but = (o) => this.sites[o.at ?? o.edge.to], dans = foes.filter((o) => (inR(this.forceSite(o)) || inR(but(o))) && this.forcePower(o) < pw * 1.15), T = [...new Set(dans.map(but))].sort((a, b) => (b.siege ? 1 : 0) - (a.siege ? 1 : 0) || here(a, b)); f.traque = null;
        if (T.length) { const V = this.spread(f, T); f.haste = f.morale > (V[0].siege ? 55 : 60); f.chase = true; const z = this.autoGo(f, V); f.traque = (z && dans.find((o) => but(o) === z)?.id) || null; } else { f.haste = false; if (!f.route.length) { const post = this.spread(f, own.sort((a, b) => this.weight(b) - this.weight(a)))[0]; if (!inR(s)) this.autoGo(f, [post, ...own]); else if (!f.task) { if (foes.some((o) => near(this.forceSite(o), s, 8))) this.setTask(f.id, 'camp'); else if (this.polities[me].gold > 400 && U.some((u) => !u.vet)) this.setTask(f.id, 'drill'); } } }
      } else if (A.k === 'chasser') {
        const T = foes.filter((o) => o.owner === A.to && this.forcePower(o) * 0.95 < pw && near(this.forceSite(o), s, 30)).sort((a, b) => here(this.forceSite(a), this.forceSite(b))); f.chase = true; f.traque = null; if (T.length) { const but = (o) => this.sites[o.at ?? o.edge.to], z = this.autoGo(f, this.spread(f, [...new Set(T.map(but))])); f.traque = (z && T.find((o) => but(o) === z)?.id) || null; } else if (!f.route.length) {   // personne en vue : on se poste à la frontière la plus proche de l'ennemi
          const E = this.sites.filter((x) => x.owner === A.to && x.kind !== 'pont' && this.isKnown(x.index)), gap = (x) => E.reduce((a, e) => Math.min(a, Math.hypot(e.x - x.x, e.y - x.y)), 1e9); const post = this.sites.filter((x) => x.owner === me && x.kind !== 'pont').map((x) => [x, gap(x)]).sort((a, b) => a[1] - b[1]).slice(0, 6).map(([x]) => x); if (!post.includes(s)) this.autoGo(f, post);
        }
      } else if (A.k === 'harceler') {
        if (foes.some((o) => o.at === f.at && this.forcePower(o) > pw)) { f.task = 'evit'; continue; } if (s.owner === A.to) { const big = foes.some((o) => near(this.forceSite(o), s, 4.5)), k = big ? 'conv' : 'rav'; if (f.taskN >= 3 || this.canTask(f, k)) this.autoGo(f, this.spread(f, this.sites.filter((x) => x.owner === A.to && x.index !== f.at && x.kind !== 'pont' && this.isKnown(x.index)).sort(here))); else if (f.task !== k) this.setTask(f.id, k); }
        else if (!f.route.length) this.autoGo(f, this.spread(f, this.sites.filter((x) => x.owner === A.to && x.kind !== 'pont' && this.isKnown(x.index)).sort(here)));
      } else if (A.k === 'pacifier') {
        const L = this.sites.filter((x) => inR(x) && x.owner === me && x.kind !== 'pont'); if (!L.length) { this.autoEnd(f, notes, `${who} n’est plus à vous`); continue; } if (s.owner === me && inR(s) && !f.route.length && s.content < 60) { s.content = Math.min(100, s.content + 4); continue; } const T = L.filter((x) => x.content < 55).sort((a, b) => a.content - b.content);
        if (!T.length) { if (!f.route.length) this.autoEnd(f, notes, `${who} est calme, mission accomplie`); } else if (!f.route.length) this.autoGo(f, this.spread(f, T));
      }
    }
  },
  // ---------- ordinateur ----------
  aiOrders(pid, wars) {
    this.aiFleets(pid, wars);
    const P = this.polities[pid], hard = POLITIES[pid].profile === 'expansionniste'; for (const f of [...this.forces.values()]) {
      if (f.owner !== pid || !this.forces.has(f.id) || this.isFleet(f)) continue; const cav = this.cavShare(f); f.chase = cav > 0.25 && f.morale > 45; const goal = f.route.length ? this.sites[f.route[f.route.length - 1]] : null; f.haste = !!goal && goal.owner === pid && !!goal.siege && f.morale > 55; f.traque = (goal && goal.owner === pid && wars.length && [...this.forces.values()].find((o) => (o.at ?? o.edge?.to) === goal.index && this.atWar(pid, o.owner) && !this.isFleet(o))?.id) || null; if (f.at == null || f.route.length) continue; const s = this.sites[f.at];
      if (!wars.length) { if (!f.task && s.owner === pid && P.gold > 1500 && P.net > 0 && this.forceUnits(f).some((u) => !u.vet) && this.rand() < 0.2) this.setTask(f.id, 'drill'); continue; } if (f.task === 'drill') this.setTask(f.id, null);
      if (s.owner && this.atWar(pid, s.owner)) { if (!this.canRise(f) && this.rand() < 0.35) { this.rise(f.id, P.gold < 400 && this.rand() < 0.3); if (!this.forces.has(f.id)) continue; } else if (!this.canFree(f) && this.forceMen(f) < 2500 && this.rand() < 0.02) this.freeSlaves(f.id); }
      if (f.mode === 'siege') { if ((s.siege?.months || 0) >= 3 && P.gold > 3 * this.bribeCost(f) && !this.canBribe(f) && this.bribeOdds(f) > 0.25 && this.rand() < 0.2) this.bribe(f.id); continue; }
      const E = [...this.forces.values()].filter((o) => this.atWar(pid, o.owner) && o.at !== f.at && !this.isFleet(o) && near(this.forceSite(o), s, 7)), top = E.reduce((a, o) => Math.max(a, this.forcePower(o)), 0), r = this.forcePower(f) / Math.max(1, top); if (f.task) continue;
      if (s.owner && this.atWar(pid, s.owner)) { if (this.rand() < 0.4) this.setTask(f.id, E.length && cav > 0.3 ? 'conv' : hard || cav > 0.3 ? 'rav' : 'camp'); } else if (E.length && r < 0.9 && this.rand() < 0.5) this.setTask(f.id, r < 0.5 && cav > 0.4 ? 'evit' : this.rand() < 0.5 ? 'amb' : 'camp');
    }
  },
};
