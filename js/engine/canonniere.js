// Diplomatie de la canonnière : une flotte mouillée devant un port étranger pose ses conditions ; si l'on refuse, elle peut tirer.
import { clamp } from './util.js';

export const ULT = {
  paix: { name: 'Exiger la paix', text: 'fin de la guerre, tout de suite', d: 0.05 },
  or: { name: 'Exiger une indemnité', text: 'un cinquième de son trésor et deux mois de ses revenus', d: -0.05 },
  comptoir: { name: 'Exiger un comptoir', text: 'vos marchands y vendent sans droits d’entrée', d: 0 },
  droits: { name: 'Ouvrir ses ports', text: 'aucun péage pour vos marchands chez lui pendant 15 ans', d: -0.05 },
  port: { name: 'Se faire céder ce port', text: 'il devient à vous ; un petit royaume garde toujours sa capitale et trois lieux', d: -0.28 },
};
const WAIT = 12, SHOT = 4;

export const canonniere = {
  /** Port étranger devant lequel mouille la flotte, ou null. */
  ultPort(f) { const s = f && f.at != null && this.isFleet(f) ? this.sites[f.at] : null; return s && s.owner && s.owner !== f.owner && s.lv.port > 0 ? s : null; },
  canUlt(f, k) {
    const s = this.ultPort(f); if (!s) return 'Il faut mouiller devant un port étranger'; const me = f.owner, q = s.owner, p = this.pair(me, q); if (this.gunsOf(f) < 1.5) return 'Il faut au moins deux navires de guerre';
    if (p.alliance || p.lord) return 'C’est un ami'; if (k === 'paix' && !p.war) return 'Vous êtes déjà en paix'; if (k === 'comptoir' && s.comptoir === me) return 'Vous y avez déjà un comptoir'; if (k === 'droits' && p.open?.by === me && p.open.end > this.t) return 'Ses ports vous sont déjà ouverts';
    if (k === 'port' && (this.polities[q].capital === s.index || this.countOwned(q) <= 3 || s.siege)) return this.polities[q].capital === s.index ? 'Il ne cédera pas sa capitale' : s.siege ? 'Ville assiégée' : 'Il est déjà trop petit';
    const w = WAIT - (this.t - (p.ult?.[me] ?? -99)); return w > 0 ? `Il vient de répondre : encore ${w} mois, ou un coup de semonce` : null;
  },
  /** Chances qu'il cède : vos canons contre les siens, sa taille, sa capitale à portée, la peur d'un premier bombardement. */
  ultOdds(f, k) {
    const s = this.ultPort(f); if (!s) return 0; const q = s.owner, p = this.pair(f.owner, q), gu = this.garrisonUnits(s), D = this.unitsPower(gu) * (1 + this.fortBonus(s)) + [...this.forces.values()].reduce((a, o) => a + (o.owner === q && o.at === s.index ? this.forcePower(o) : 0), 0), n = this.countOwned(q);
    const ports = this.sites.reduce((a, x) => a + (x.owner === q && x.lv.port > 0 ? 1 : 0), 0) / Math.max(1, n);
    return clamp(0.2 + 0.16 * clamp(Math.log2((this.forcePower(f) * 1.6) / (D + 8)), -2, 2) + (n <= 5 ? 0.25 : n <= 15 ? 0.12 : n <= 40 ? -0.08 : -0.3) + (this.polities[q].capital === s.index ? 0.15 : 0) + (ports > 0.4 ? 0.1 : 0) + ((p.fear?.[f.owner] ?? -99) > this.t - 24 ? 0.22 : 0) + ULT[k].d, 0.03, 0.92);
  },
  ultGold(q) { const p = this.polities[q]; return Math.round(p.gold * 0.2 + 2 * Math.max(0, p.income)); },
  ultimatum(fid, k, notes = this.pendingNotes || []) {
    const f = this.forces.get(fid), w = this.canUlt(f, k); if (w) return { ok: false, reason: w }; const s = this.ultPort(f), me = f.owner, q = s.owner, p = this.pair(me, q); (p.ult ||= {})[me] = this.t; this.polities[me].rep = clamp(this.polities[me].rep - 1, 0, 100);
    if (q === this.player) { this.asks.push({ id: this.newId('a'), k: 'canonniere', t: this.t, c: 0, q: me, s: s.index, fl: fid, u: k }); return { ok: true, wait: true }; }
    const win = this.rand() < this.ultOdds(f, k); this.ultN = (this.ultN || 0) + 1; if (win) this.ultYield(me, s, k, notes); else { p.rel = clamp(p.rel - 8, -100, 100); (p.non ||= {})[me] = this.t; if (me === this.player) notes.push({ type: 'diplo', site: s.index, p: [me, q], text: `${this.polityName(q)} refuse vos conditions devant ${s.name}` }); }
    this.recompute(); this.emit(true); return { ok: true, win };
  },
  ultYield(me, s, k, notes = this.pendingNotes || []) {
    const q = s.owner, p = this.pair(me, q), P = this.polities, N = (x) => this.polityName(x); let t = ''; if (p.war) this.makePeace(me, q, 0, notes); p.rel = clamp(p.rel - 12, -100, 100); (p.fear ||= {})[me] = this.t;
    if (k === 'paix') t = 'accepte la paix'; else if (k === 'or') { const g = this.ultGold(q); P[q].gold -= Math.min(g, P[q].gold); P[me].gold += g; t = `paie ${g} or`; } else if (k === 'comptoir') { s.comptoir = me; t = 'accorde un comptoir'; } else if (k === 'droits') { p.open = { by: me, end: this.t + 180 }; t = 'ouvre ses ports pour quinze ans'; }
    else if (k === 'port') { for (const id of [...s.garrison]) this.removeUnit(id); s.owner = me; this._ov++; s.queue = []; s.comptoir = null; s.conquered = 10; s.content = Math.max(40, s.content); t = `cède ${s.name}`; }
    notes.push({ type: 'diplo', site: s.index, p: [me, q], text: `Sous les canons de ${N(me)}, ${N(q)} ${t}` });
  },
  /** Coup de semonce : après un refus, ou en guerre. */
  canShell(f) { const s = this.ultPort(f); if (!s) return 'Il faut mouiller devant un port étranger'; if (this.gunsOf(f) < 1.5) return 'Il faut au moins deux navires de guerre'; const p = this.pair(f.owner, s.owner); if (p.alliance || p.lord) return 'C’est un ami'; if (!p.war && this.t - (p.non?.[f.owner] ?? -99) > SHOT) return 'Posez d’abord vos conditions'; return this.t - (f.shot ?? -99) < 1 ? 'Les canons refroidissent : le mois prochain' : null; },
  shell(fid, notes = this.pendingNotes || []) {
    const f = this.forces.get(fid), w = this.canShell(f); if (w) return { ok: false, reason: w }; const s = this.ultPort(f), me = f.owner, q = s.owner, p = this.pair(me, q), c = this.gunsOf(f), N = (x) => this.polityName(x); f.shot = this.t;
    s.content = Math.max(0, s.content - 15); s.pop = Math.max(20, Math.round(s.pop * 0.97)); if (s.lv.port > 1 && c >= 3) s.lv.port--; for (const u of this.garrisonUnits(s)) u.men = Math.max(10, Math.round(u.men * (1 - Math.min(0.25, 0.05 * c)))); for (const u of this.forceUnits(f)) u.men = Math.max(10, Math.round(u.men * (1 - 0.015 * (s.lv.def + s.wall))));
    (p.fear ||= {})[me] = this.t; if (p.ult) p.ult[me] = -99; this.hot.set(s.index, this.t); let war = false;
    if (!p.war) { p.rel = clamp(p.rel - 25, -100, 100); this.polities[me].rep = clamp(this.polities[me].rep - 6, 0, 100); for (const o of this.neighborsOf(q)) if (o !== me) { const r = this.pair(me, o); if (!r.war) r.rel = clamp(r.rel - 4, -100, 100); } war = q !== this.player && this.rand() < (this.power(q) > 0.6 * this.power(me) ? 0.45 : 0.1); }
    notes.push({ type: 'battle', site: s.index, p: [me, q], text: `${N(me)} bombarde ${s.name}` }); if (war) this.declareWar(q, me, notes); this.recompute(); this.emit(true); return { ok: true, war };
  },
  /** Les flottes de l'ordinateur jouent aussi à ce jeu, rarement, et contre plus petit qu'elles. */
  aiGunboat(f, wars) {
    const me = f.owner, S = this.sites; if (f.gun) { const s = S[f.gun.to]; if (f.at === f.gun.to) { const k = f.gun.k; f.gun = null; const r = this.ultimatum(f.id, k); if (r.ok && !r.wait && !r.win && this.rand() < 0.4) this.shell(f.id); } else if (!s.owner || !f.route.length) f.gun = null; return true; }
    if (wars.length || this.t < 24 || this.gunsOf(f) < 1.5 || this.rand() > 0.12) return false; const here = S[f.at], L = S.filter((s) => s.owner && s.owner !== me && s.lv.port > 0 && Math.hypot(s.x - here.x, s.y - here.y) < 30 && this.countOwned(s.owner) <= 14 && !this.friendly(me, s.owner) && !this.pactBlocksWar(me, s.owner) && this.pair(me, s.owner).rel < 20 && !this.lordOf(s.owner));
    if (!L.length) return false; const s = L[Math.floor(this.rand() * L.length)], K = ['or', 'comptoir', 'droits', ...(this.polities[s.owner].capital !== s.index && this.countOwned(s.owner) > 3 ? ['port'] : [])], k = K[Math.floor(this.rand() * K.length)]; if (this.forcePower(f) < 1.5 * this.unitsPower(this.garrisonUnits(s))) return false; if (this.seaOrder(f, s.index)) { f.gun = { to: s.index, k }; return true; } return false;
  },
};
