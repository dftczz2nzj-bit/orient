// Le maître d'œuvre : une personne de la cour qui bâtit seule, mois après mois, ce que le souverain lui a demandé, type par type, et les défenses rang par rang.
import { RELAY_UP } from '../data/slots.js';
import { QUAI } from './fleuves.js';
import { ROAD } from './routes.js';
import { classeDef } from './defense.js';

/** Ce qu'on peut lui confier : niveau le plus haut, et famille à l'écran. */
export const OEUVRES = {
  urb: { name: 'Centres urbains', max: 5, g: 'villes', un: 'centre urbain' }, res: { name: 'Exploitations', max: 5, g: 'villes', un: 'exploitation' }, terre: { name: 'Terres à ouvrir', max: 1, g: 'villes', un: 'terre' }, rel: { name: 'Lieux de culte', max: 5, g: 'villes', un: 'lieu de culte' }, port: { name: 'Ports', max: 5, g: 'villes', un: 'port' },
  route: { name: 'Routes', max: 4, g: 'logi', un: 'route' }, relais: { name: 'Relais d’étape', max: 3, g: 'logi', un: 'relais' }, quai: { name: 'Embarcadères', max: 3, g: 'logi', un: 'embarcadère' },
};
/** Les défenses se commandent par rang : « def|cit », « wall|fort »… ; « pont » : les ponts sans rang. */
export const RANGS_OE = { cit: 'Citadelles', fort: 'Places fortes', bast: 'Bastions navals', '': 'Villes ordinaires', ft: 'Forts et fortins', pont: 'Ponts' };
export const OE_MAX = (k) => OEUVRES[k]?.max ?? (k.startsWith('def|') ? 5 : 3);
export const RABAIS = 0.015;   // par point de talent d'administration
const rangOe = (s) => (s.rang === 'nu' ? null : classeDef(s));
const cleR = (r) => Math.min(r.a, r.b) * 4096 + Math.max(r.a, r.b);

export const oeuvre = {
  oeuvreDe(pid = this.player) { return this.polities[pid].oeuvre || null; },
  maitreOe(pid = this.player) { const o = this.oeuvreDe(pid), x = o?.id && this.gen.get(o.id); return x && x.owner === pid && x.oe && x.status === 'hired' ? x : null; },
  rabaisOe(pid = this.player) { const x = this.maitreOe(pid); return x ? RABAIS * this.talent(x, 'gov') : 0; },
  /** Confie le chantier du royaume à quelqu'un de libre (null : le remercier). Les ordres donnés restent. */
  nommerOe(id, pid = this.player) {
    const p = this.polities[pid], x = id ? this.gen.get(id) : null; if (id && (!x || x.owner !== pid || !this.isIdle(x))) return false; const old = this.maitreOe(pid); if (old) { old.oe = null; old.since = null; }
    p.oeuvre ||= { v2: 1, O: {}, budget: 1000, garde: 5000, neuf: true, caisse: 0, pause: false, log: null, tour: 0 }; p.oeuvre.id = x ? x.id : null; if (x) { x.oe = true; x.since = this.t; } this.recompute(); this.emit(false); return true;
  },
  /** F : { k, lv } un ordre (0 : ne pas s'en occuper), ou { budget, garde, neuf, pause, prio }. */
  reglerOe(F, pid = this.player) {
    const o = this.oeuvreDe(pid); if (!o) return; if (F.k != null) { if (F.lv > 0) o.O[F.k] = Math.min(OE_MAX(F.k), F.lv); else { delete o.O[F.k]; if (o.prio === F.k) o.prio = null; } }
    for (const q of ['budget', 'garde', 'neuf', 'pause', 'prio']) if (F[q] !== undefined) o[q] = F[q]; if (F.budget !== undefined) o.caisse = 0;
  },
  /** Ce qu'il reste à faire pour un ordre : L (possible tout de suite, dans l'ordre où il s'y prendra : { i | r, lv, cost }), reste et or (jusqu'au niveau voulu), up (entretien ajouté), et ce qui bloque le reste. */
  planOe(k, lv = this.oeuvreDe()?.O[k] || 0, pid = this.player) {
    const o = this.oeuvreDe(pid), R = { L: [], reste: 0, or: 0, up: 0, tech: 0, pop: 0, place: 0, cours: 0 }; if (!lv) return R; const ra = 1 - this.rabaisOe(pid), neuf = o?.neuf !== false;
    if (k === 'terre') { if (this.regle < 2) return R; for (const s of this.sites) { if (s.owner !== pid || !this.friche(s)) continue; if (s.mv) { R.reste++; R.cours++; continue; } const m = s.gis && !s.gis.c, r = m ? null : this.meilleureTerre(pid, [s], this.polities[pid].foodNet < 0 ? 'nourrir' : null)?.[1], P = m ? this.prospPlan(s.index, pid) : this.valeurPlan(s.index, 'etat', r, pid); R.reste++; R.or += P.cost; if ((!P.ok && !/Or insuffisant/.test(P.reason)) || P.risque > 20) { R.place++; continue; } R.L.push({ i: s.index, lv: 1, cost: P.cost, terre: m ? 1 : r, w: 10 * this.fertilite(s) - 5 * this.accesMois(s) }); } }
    else if (k === 'route') {
      for (const r of this.myRoads(pid)) {
        const max = Math.min(lv, this.roadMax(r)), left = this.roadUp[cleR(r)]?.left; if (r.l >= max) continue; for (let v = r.l + (left ? 2 : 1); v <= max; v++) { R.reste++; R.or += this.roadCost(r, v) * ra; }
        if (left) { R.cours++; continue; } if (this.roadWhy(r, pid)) { R.place++; continue; } R.L.push({ r, lv: r.l + 1, cost: this.roadCost(r) * ra, w: (this.roadLoad?.get(cleR(r)) || 0) + (this.convLoad?.get(cleR(r)) || 0) });
      }
    } else {
      const [cat, rang] = k.split('|');
      for (const s of this.sites) {
        if (s.owner !== pid || s.kind === 'mer' || s.siege || (rang !== undefined && rangOe(s) !== rang)) continue; const c = this.lvOf(s, cat); if (c >= lv) continue;
        if (cat === 'urb' && !c && s.kind !== 'ville') continue; if (cat === 'res' && !s.res) continue; if (cat === 'port' && !s.coastal) continue; if (cat === 'quai' && !this.riverOf(s.index)) continue; if (cat === 'wall' && !s.lv.def) continue; if (s.kind === 'pont' && !['def', 'wall', 'relais', 'quai'].includes(cat)) continue;
        const slot = !c && ['urb', 'res', 'rel', 'def'].includes(cat); if (slot && !neuf) continue;
        const q = s.queue.find((x) => x.kind === 'build' && x.cat === cat), P = q ? null : this.canBuild(s.index, cat, c + 1, pid); if (P && !P.ok && /emplacement|quartier de votre peuple/.test(P.reason)) { R.place++; continue; }
        for (let v = c + (q ? 2 : 1); v <= lv; v++) { R.reste++; R.or += this.buildCostOf(pid, cat, v, s) * ra; } if (cat === 'relais') R.up += RELAY_UP[lv] - RELAY_UP[c]; if (cat === 'quai') R.up += QUAI.up[lv] - QUAI.up[c];
        if (q) R.cours++; else if (P.ok) R.L.push({ i: s.index, lv: c + 1, cost: P.cost * ra, w: cat === 'relais' || cat === 'quai' ? (this.traffic?.get(s.index) || 0) + s.pop / 1000 : 1e6 * (5 - (s.tier || 4)) + s.pop }); else if (/Technologie/.test(P.reason)) R.tech++; else if (/Population/.test(P.reason)) R.pop++; else R.place++;
      }
    }
    R.L.sort((a, b) => a.lv - b.lv || b.w - a.w); return R;
  },
  /** Ce qu'il peut dépenser maintenant. */
  bourseOe(pid = this.player) { const o = this.oeuvreDe(pid), p = this.polities[pid]; return !o ? 0 : Math.max(0, Math.min(o.budget ? o.caisse : Infinity, p.gold - o.garde)); },
  /** Son mois de travail : l'ordre prioritaire d'abord, puis un chantier de chaque type à tour de rôle. Ce qui n'est pas dépensé se garde pour un ouvrage plus cher. */
  oeuvreMois(notes, pid = this.player, vite = false) {   // vite : demandé en cours de tour ; il a alors déjà dépensé son mois
    const o = this.oeuvreDe(pid), p = this.polities[pid], x = this.maitreOe(pid); if (!o || o.pause || (!vite && o.fait === this.t)) return; if (!x) { if (o.id) { o.id = null; notes?.push({ type: 'gov', text: 'Votre maître d’œuvre n’est plus là : les travaux attendent un successeur' }); } return; }
    const K = Object.keys(o.O).filter((k) => o.O[k]); o.log = { t: this.t, n: 0, or: 0, N: {}, why: '' }; if (!K.length) return; if (p.net < 0) { o.log.why = 'Vos comptes sont dans le rouge : il attend.'; return; }
    const P = Object.fromEntries(K.map((k) => [k, this.planOe(k, o.O[k], pid).L])), cher = Math.max(0, ...K.map((k) => P[k][0]?.cost || 0)); if (o.budget) o.caisse = Math.min(o.caisse + o.budget, Math.max(3 * o.budget, cher + o.budget));
    const ordre = K.slice(o.tour % K.length).concat(K.slice(0, o.tour % K.length)); o.tour++; let attend = false;
    this.emit = () => {}; this.recompute = () => {};
    try {
      const un = (k) => {
        const z = P[k][0]; if (!z) return 0; if (z.cost > this.bourseOe(pid)) { attend = true; return -1; } P[k].shift(); const g0 = p.gold;
        if (z.terre) { if (!(z.terre === 1 ? this.prospecter(z.i, pid) : this.mettreEnValeur(z.i, 'etat', z.terre, pid)).ok) return 1; } else if (z.r) { if (this.roadWhy(z.r, pid)) return 1; p.gold -= z.cost; this.startRoad(z.r, pid); } else { const cat = k.split('|')[0], n = this.sites[z.i].queue.length; p.gold += 1e6; const ok = this.build(z.i, cat, pid); p.gold = g0; if (!ok) return 1; const q = this.sites[z.i].queue[n]; if (q) q.cost = Math.round(z.cost); p.gold = g0 - z.cost; }
        if (o.budget) o.caisse -= z.cost; o.log.n++; o.log.or += z.cost; o.log.N[k] = (o.log.N[k] || 0) + 1; return 1;
      };
      if (o.prio && P[o.prio]) { let r = 1; while (r > 0) r = un(o.prio); if (r < 0) return; }   // il économise pour la priorité avant tout le reste
      let vif = ordre.filter((k) => k !== o.prio), tours = 0; while (vif.length && tours++ < 400) vif = vif.filter((k) => un(k) > 0);
    } finally { delete this.emit; delete this.recompute; if (attend && !o.log.n) o.log.why = 'Il met de côté pour le prochain ouvrage.'; else if (!o.log.n) o.log.why = 'Rien à ouvrir ce mois-ci.'; if (o.log.n) { if (vite) o.fait = this.t; this.recompute(); } }
  },
  /** Le nom d'un ordre, pour les comptes rendus. */
  nomOe(k) { const [c, r] = k.split('|'); return r === undefined ? OEUVRES[k].name : `${c === 'def' ? 'Défenses' : 'Enceintes'} · ${RANGS_OE[r].toLowerCase()}`; },
  niveauOe(k, v) { return k === 'route' ? ROAD[v].name : `Niveau ${['', 'I', 'II', 'III', 'IV', 'V'][v]}`; },
};
