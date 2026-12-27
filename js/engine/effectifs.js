// Effectifs par type : le joueur voit des soldats (et des navires), pas des régiments, et les fait passer d'un camp à l'autre avec des curseurs.
import { CLASSES, navOf } from '../data/troops.js';

export const TYPES = ['inf', 'cav', 'spe', 'art', 'ship:gue', 'ship:leg', 'ship:tra'];
export const typeOf = (u) => (u.cls === 'ship' ? `ship:${u.nav || 'gue'}` : u.cls);
const qty = (u) => (u.cls === 'ship' ? 1 : u.men);
const load = (cls, men, max = men) => (cls === 'ship' ? 1 : max / CLASSES[cls].men);

export const effectifs = {
  /** Totaux d'une liste d'unités : { type: soldats } (navires : nombre de bâtiments). */
  byType(us) { const T = {}; for (const u of us) T[typeOf(u)] = (T[typeOf(u)] || 0) + qty(u); return T; },
  garrisonLoad(s) { return this.garrisonUnits(s).reduce((a, u) => a + load(u.cls, u.men, u.max), 0); },
  /** Camp d'un transfert : { f: id } une force, { g: true } la garnison, { neuf: true } une nouvelle force, { out: true } renvoyés chez eux. */
  sideUnits(s, side) { return side.g ? this.garrisonUnits(s) : side.f ? this.forceUnits(this.forces.get(side.f) || { units: [] }) : []; },
  /** d = { type: quantité qui passe de A vers B (négative : de B vers A) }. Renvoie la raison d'un refus, ou null. */
  transferCheck(siteIdx, A, B, d, pid = this.player) {
    const s = this.sites[siteIdx]; if (!s) return 'Lieu inconnu';
    for (const S of [A, B]) {
      if (S.f) { const f = this.forces.get(S.f); if (!f || f.owner !== pid || f.at !== siteIdx) return 'Cette force n’est plus là'; }
      if (S.g && s.owner !== pid) return 'Ce lieu n’est pas à vous';
    }
    for (const [S, sign] of [[A, -1], [B, 1]]) {
      if (S.out) continue;
      const T = this.byType(this.sideUnits(s, S)); let gain = 0, ships = 0, men = 0, hold = 0, shipsIn = 0;
      for (const k of TYPES) {
        const n = (T[k] || 0) + sign * (d[k] || 0); if (n < 0) return 'Pas assez de troupes';
        const cls = k.split(':')[0]; if (sign * (d[k] || 0) > 0) { if (cls === 'ship') shipsIn++; }
        if (cls === 'ship') { ships += n; hold += n * navOf({ nav: k.split(':')[1] }).hold; } else { men += n; const q = sign * (d[k] || 0); if (q > 0) { const src = this.sideUnits(s, S === A ? B : A).filter((u) => typeOf(u) === k), m = src.reduce((x, u) => x + u.men, 0) || 1; gain += q * (src.reduce((x, u) => x + u.max, 0) / m) / CLASSES[cls].men; } else gain += q / CLASSES[cls].men; }   // des unités éprouvées gardent leur place entière
      }
      if (S.g && gain > 0.001 && this.garrisonLoad(s) + gain > this.garrisonCap(s) + 0.001) return 'Pas assez de place dans la garnison';
      if (S.f) {
        const was = this.sideUnits(s, S), fleet = was.some((u) => u.cls === 'ship');
        if (!fleet && shipsIn) return 'Une armée de terre n’emmène pas de navires';
        if (s.kind === 'mer' && men && !ships) return 'Au large, pas de troupes sans navire';
        if (ships && men > hold && sign * TYPES.filter((k) => !k.startsWith('ship')).reduce((a, k) => a + (d[k] || 0), 0) >= 0 && men > was.reduce((a, u) => a + (u.cls === 'ship' ? 0 : u.men), 0)) return 'Pas assez de place à bord';
      }
      if (S.neuf) { if (s.kind === 'mer' && men && !ships) return 'Au large, pas de troupes sans navire'; if (ships && men > hold) return 'Pas assez de place à bord'; }
    }
    return null;
  },
  /** Détache d'un camp la quantité voulue d'un type, en coupant au besoin une unité en deux. */
  takeType(list, k, n) {
    const out = [], L = list.filter((u) => typeOf(u) === k).sort((a, b) => a.men - b.men);
    for (const u of L) {
      if (n <= 0) break;
      if (qty(u) <= n) { out.push(u); n -= qty(u); continue; }
      const max = Math.max(n, Math.round(u.max * n / u.men)), v = { ...u, id: this.newId('u'), men: n, max };
      u.men -= n; u.max = Math.max(u.men, u.max - max); this.units.set(v.id, v); out.push(v); n = 0;
    }
    return out;
  },
  /** Recolle les morceaux identiques tant qu'ils tiennent dans une unité entière : on n'accumule pas de miettes. */
  regroup(us) {
    const bins = [];
    for (const u of us) {
      const full = CLASSES[u.cls].men;
      const b = u.cls !== 'ship' && u.max < full && bins.find((x) => x.cls === u.cls && x.cult === u.cult && x.tech === u.tech && x.vet === u.vet && x.merc === u.merc && x.lentBy === u.lentBy && x.max + u.max <= full);
      if (!b) { bins.push(u); continue; }
      b.xp = (this.xpOf(b) * b.men + this.xpOf(u) * u.men) / Math.max(1, b.men + u.men); b.men += u.men; b.max += u.max; this.units.delete(u.id);
    }
    return bins;
  },
  transfer(siteIdx, A, B, d, pid = this.player) {
    const why = this.transferCheck(siteIdx, A, B, d, pid); if (why) return { ok: false, reason: why };
    const s = this.sites[siteIdx], fa = A.f ? this.forces.get(A.f) : null; let fb = B.f ? this.forces.get(B.f) : null;
    const LA = [...this.sideUnits(s, A)], LB = [...this.sideUnits(s, B)], menB = LB.reduce((a, u) => a + u.men, 0);
    const go = [], back = [];
    for (const k of TYPES) { const n = d[k] || 0; if (n > 0) go.push(...this.takeType(LA, k, n)); else if (n < 0) back.push(...this.takeType(LB, k, -n)); }
    if (!go.length && !back.length) return { ok: false, reason: 'Déplacez un curseur' };
    const stayA = [...LA.filter((u) => !go.includes(u)), ...back], stayB = [...LB.filter((u) => !back.includes(u)), ...go];
    const mix = (to, from, moved, had) => { const m = moved.reduce((a, u) => a + u.men, 0); if (to && from && m) for (const k of ['morale', 'provisions']) to[k] = (to[k] * had + from[k] * m) / Math.max(1, had + m); if (to) to.morale = Math.round(to.morale); };
    mix(fb, fa, go, menB); mix(fa, fb, back, LA.reduce((a, u) => a + u.men, 0));
    for (const u of [...go, ...back]) { u.site = null; u.force = null; }
    const put = (side, f, list) => {
      const L = this.regroup(list);
      if (side.g) { s.garrison = L.map((u) => u.id); for (const u of L) { u.site = s.index; u.force = null; } } else if (f) { f.units = L.map((u) => u.id); for (const u of L) { u.force = f.id; u.site = null; } }
      return L;
    };
    if (B.neuf) {
      const L = this.regroup(stayB), sea = L.some((u) => u.cls === 'ship');
      if (fa) {
        fb = { ...fa, id: this.newId('f'), units: L.map((u) => u.id), general: null, route: [], edge: null, mode: 'hold', task: null, taskN: 0, auto: null, name: '' };
        for (const u of L) { u.force = fb.id; u.site = null; }
        this.forces.set(fb.id, fb); fb.name = this.forceName(fb, sea ? 'escadre' : 'détachement', s.name);
      } else {
        for (const u of L) { u.site = s.index; if (!s.garrison.includes(u.id)) s.garrison.push(u.id); }
        const gen = sea ? this.idleOf(pid, 'sea').find((x) => x.sea >= 3) : this.generalsOf(pid).find((x) => !x.force);
        fb = this.createForce(pid, L.map((u) => u.id), s.index, gen ? gen.id : null);
      }
    } else if (B.out) { for (const u of go) this.disband(u.id); } else put(B, fb, stayB);
    put(A, fa, stayA);
    // une force vidée disparaît : son chef et son siège passent à celle qui a reçu ses hommes
    for (const [from, to] of [[fa, fb], [fb, fa]]) {
      if (!from || from.units.length) continue;
      if (to && to.units.length) { if (from.general && !to.general) { to.general = from.general; this.gen.get(to.general).force = to.id; from.general = null; } if (from.mode === 'siege' && !to.route.length) to.mode = 'siege'; }
      this.removeForce(from.id);
    }
    // une flotte qui a cédé tous ses navires redevient une armée
    for (const f of [fa, fb]) if (f && this.forces.has(f.id) && /(flotte|escadre)/i.test(f.name) && !this.isFleet(f)) f.name = this.forceName(f, 'armée', s.name);
    this.recompute(); this.emit(false);
    return { ok: true, a: fa && this.forces.has(fa.id) ? fa.id : null, b: fb && this.forces.has(fb.id) ? fb.id : null };
  },
};
