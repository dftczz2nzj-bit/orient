// Le rôle des confréries marchandes : un rang gagné par la confiance, des services, des demandes précises, des missions et une maison mère. Mêmes règles pour les onze.
import { NETS } from '../data/reseaux.js';
import { clamp } from './util.js';

export const RANGS_CONF = [
  { nom: 'Étrangers', text: 'Elle ne vous connaît pas encore' },
  { nom: 'Hôtes', text: 'Elle paie ses droits et commence à vous présenter des demandes' },
  { nom: 'Associés', text: 'Elle guide vos expéditions, accepte des missions, et négocie le rachat de vos captifs (−25 %)' },
  { nom: 'Partenaires', text: 'Bâtir coûte 8 % de moins dans les villes dont elle tient le quartier ; vos marchands gagnent 2 % de plus' },
  { nom: 'Piliers', text: 'Elle peut installer sa maison mère chez vous' },
];
/** Confiance et demandes satisfaites qu'il faut pour chaque rang. */
const SEUILS = [[0, 0], [0, 0], [25, 1], [45, 3], [65, 6]];
export const CONF = { delai: 30, repos: 24, maison: 4000, max: 3 };

export const confreries = {
  confServ(k, pid = this.player) { return this.nets[k].serv?.[pid] || 0; },
  /** Rang de 0 à 4. Partenaires et piliers : il leur faut votre charte. */
  confRang(k, pid = this.player) { if (this.netBanned(k, pid) || !this.netIn(k, pid) || this.netPol(k, pid) === 'taxe') return 0; const o = this.netOp(k, pid), s = this.confServ(k, pid); let r = o >= 0 ? 1 : 0; for (let i = 2; i < 5; i++) if (r === i - 1 && o >= SEUILS[i][0] && s >= SEUILS[i][1] && (i < 3 || this.netPol(k, pid) === 'charte')) r = i; return r; },
  /** Ce qui manque pour le rang suivant. */
  confManque(k, pid = this.player) { const r = this.confRang(k, pid); if (r >= 4) return ''; if (!this.netIn(k, pid)) return 'faites-la venir chez vous'; const [o, s] = SEUILS[r + 1], T = [], op = this.netOp(k, pid), n = this.confServ(k, pid); if (this.netPol(k, pid) === 'taxe') T.push('cessez de la surtaxer'); if (op < o) T.push(`confiance ${o} (aujourd’hui ${Math.round(op)})`); if (n < s) T.push(`${s - n} demande${s - n > 1 ? 's' : ''} à satisfaire`); if (r + 1 >= 3 && this.netPol(k, pid) !== 'charte') T.push('une charte'); return T.join(', '); },
  confNat(pid) { const o = {}; if (!this.nets) return o; for (const k in NETS) { if (this.confRang(k, pid) >= 3) o.trade = (o.trade || 0) + 2; if (this.confMaison(k)?.by === pid) { o.trade = (o.trade || 0) + 3; o.techPts = (o.techPts || 0) + 4; } } return o; },
  /** Rabais de construction dans une ville dont un partenaire tient le quartier. */
  confBatir(s) { if (!s.owner || !this.nets || !this.isHub(s)) return 0; const k = this.portHolder(s.index); return k && this.confRang(k, s.owner) >= 3 ? 8 : 0; },

  // ---------- maison mère ----------
  confMaison(k) { const m = this.nets[k].maison; return m && this.sites[m.i].owner === m.by && this.nets[k].com[m.i] && !this.netBanned(k, m.by) ? m : null; },
  maisonNon(k, i, pid = this.player) { const s = this.sites[i]; if (this.confRang(k, pid) < 4) return 'Il faut être son pilier'; if (this.confMaison(k)) return this.confMaison(k).by === pid ? 'Elle est déjà chez vous' : `Elle siège à ${this.sites[this.confMaison(k).i].name}`; if (s?.owner !== pid || !this.nets[k].com[i] || s.lv.urb < 3) return 'Il faut une ville de niveau urbain 3 où elle vit'; return this.polities[pid].gold < CONF.maison ? `Or insuffisant (${CONF.maison})` : null; },
  maisonVille(k, pid = this.player) { return Object.keys(this.nets[k].com).map((i) => this.sites[i]).filter((s) => s.owner === pid && s.lv.urb >= 3).sort((a, b) => this.nets[k].com[b.index] - this.nets[k].com[a.index] || b.pop - a.pop)[0] || null; },
  maisonFonder(k, i, pid = this.player) { const w = this.maisonNon(k, i, pid); if (w) return { ok: false, reason: w }; this.polities[pid].gold -= CONF.maison; this.nets[k].maison = { i, by: pid, t: this.t }; this.nets[k].com[i] = 5; this._np = null; this.shiftOp(k, pid, 15); this.refreshNat(); this.recompute(); this.emit(false); return { ok: true }; },

  // ---------- demandes ----------
  confDemandes(pid = this.player) { return Object.keys(NETS).filter((k) => this.nets[k].dem).map((k) => [k, this.nets[k].dem]); },
  /** Une demande possible aujourd'hui, tirée de la vraie situation de la confrérie. */
  confTrouver(k) {
    const me = this.player, S = this.sites, V = Object.keys(this.nets[k].com).map((i) => S[i]).filter((s) => s.owner === me), L = []; if (!V.length) return null; const pays = {}; for (const i in this.nets[k].com) { const q = S[i].owner; if (q && q !== me) pays[q] = (pays[q] || 0) + this.nets[k].com[i]; }
    for (const s of V) { if (s.lv.port > 0 && s.lv.port < 5 && this.canBuild(s.index, 'port', s.lv.port + 1, me).cost) L.push({ k: 'port', i: s.index, lv: s.lv.port + 1 }); if (s.lv.urb > 0 && s.lv.urb < 4) L.push({ k: 'urb', i: s.index, lv: s.lv.urb + 1 }); if (!this.hasQuai(s.index) && this.riverOf(s.index)) L.push({ k: 'quai', i: s.index }); if (this.portHolder(s.index) !== k && this.nets[k].com[s.index] >= 2) L.push({ k: 'tenir', i: s.index }); if (s.content < 45) L.push({ k: 'calme', i: s.index, v: 55 }); }
    for (const s of V) for (const e of this.adj[s.index]) { const r = e.kind === 'land' && this.roadAt(s.index, e.to), x = S[e.to]; if (r && x.owner === me && r.l < 2) { L.push({ k: 'route', a: s.index, b: e.to, lv: r.l + 1 }); break; } }
    for (const q in pays) { const r = this.pair(me, q); if (r.war) L.push({ k: 'paix', q }); else if (pays[q] >= 3 && !this.hasEmb(me, q) && this.canEmb(me, q).by) L.push({ k: 'emb', q }); else if (pays[q] >= 3 && this.hasEmb(me, q) && !r.coop && r.rel > -20) L.push({ k: 'coop', q }); if (this.captTotal(me, q) >= 100) L.push({ k: 'captifs', q, v: 0 }); }
    { const h = S.filter((s) => s.owner === me && this.isHub(s) && !this.nets[k].com[s.index] && this.netsAt(s.index).length < 3 && !(NETS[k].sea && !s.lv.port)).sort((a, b) => this.cityBusy(b) - this.cityBusy(a))[0]; if (h) L.push({ k: 'place', i: h.index }); }
    return L.length ? L[Math.floor(this.rand() * L.length)] : null;
  },
  confDit(d) { const n = (i) => this.sites[i].name, p = (q) => this.polityName(q); return { port: () => `Porter le port de ${n(d.i)} au niveau ${d.lv}`, urb: () => `Agrandir ${n(d.i)} (centre urbain de niveau ${d.lv})`, quai: () => `Bâtir un embarcadère à ${n(d.i)}`, tenir: () => `Lui confier le quartier marchand de ${n(d.i)}`, calme: () => `Ramener le calme à ${n(d.i)} (contentement ${d.v})`, route: () => `Refaire la route ${n(d.a)} – ${n(d.b)} (niveau ${d.lv})`, paix: () => `Faire la paix avec ${p(d.q)}, où elle a des comptoirs`, emb: () => `Ouvrir une ambassade chez ${p(d.q)}`, coop: () => `Signer une coopération avec ${p(d.q)}`, captifs: () => `Rendre ses captifs à ${p(d.q)}`, place: () => `L’accueillir à ${n(d.i)}` }[d.k](); },
  confFait(k, d) { const me = this.player, S = this.sites; return { port: () => S[d.i].lv.port >= d.lv, urb: () => S[d.i].lv.urb >= d.lv, quai: () => this.hasQuai(d.i), tenir: () => this.portHolder(d.i) === k, calme: () => S[d.i].content >= d.v, route: () => (this.roadAt(d.a, d.b)?.l || 0) >= d.lv, paix: () => !this.atWar(me, d.q), emb: () => this.hasEmb(me, d.q), coop: () => !!this.pair(me, d.q).coop, captifs: () => this.captTotal(me, d.q) < 5, place: () => !!this.nets[k].com[d.i] }[d.k](); },
  confCaduc(d) { const me = this.player; return (d.i != null && this.sites[d.i].owner !== me) || (d.a != null && this.sites[d.a].owner !== me) || (d.q && !this.polities[d.q]?.alive); },
  confOr(k) { return Math.min(600, Math.round((120 + 30 * this.netIn(k, this.player)) / 10) * 10); },
  /** Lui ouvrir une ville tout de suite, quand c'est ce qu'elle demande. */
  confAccueillir(k) { const d = this.nets[k].dem; if (d?.k !== 'place') return { ok: false, reason: 'Elle ne demande pas cela' }; this.nets[k].com[d.i] = 1; this._np = null; for (const [o] of this.netsAt(d.i)) if (o !== k) this.shiftOp(o, this.player, -3); this.confMois([]); this.recompute(); this.emit(false); return { ok: true }; },
  confRefuser(k) { const n = this.nets[k]; if (!n.dem) return false; delete n.dem; n.demT = this.t; this.shiftOp(k, this.player, -3); this.emit(false); return true; },
  confMois(notes) {
    const me = this.player;
    for (const k in NETS) {
      const n = this.nets[k], d = n.dem, N = NETS[k]; if (n.maison && !this.confMaison(k)) { if (n.maison.by === me) notes.push({ type: 'gold', text: `La maison mère des marchands (${N.name}) quitte ${this.sites[n.maison.i].name}` }); delete n.maison; }
      if (d) {
        if (this.confFait(k, d)) { const or = this.confOr(k); (n.serv ||= {})[me] = this.confServ(k, me) + 1; this.shiftOp(k, me, 12); this.polities[me].gold += or; delete n.dem; n.demT = this.t; notes.push({ type: 'gold', ...(d.i != null ? { site: d.i } : {}), text: `Demande satisfaite (${N.name}) : ${this.confDit(d)}. Confiance +12, ${or} or` }); }
        else if (this.confCaduc(d) || this.netBanned(k, me) || !this.netIn(k, me)) { delete n.dem; n.demT = this.t; } else if (this.t >= d.fin) { delete n.dem; n.demT = this.t; this.shiftOp(k, me, -5); notes.push({ type: 'gold', text: `Les marchands (${N.name}) n’attendent plus : ${this.confDit(d)}` }); }
        continue;
      }
      if (this.confRang(k, me) < 1 || this.t - (n.demT ?? -99) < 9 || this.confDemandes().length >= CONF.max || this.rand() > 0.08) continue; const x = this.confTrouver(k); if (!x) continue; n.dem = { ...x, t: this.t, fin: this.t + CONF.delai }; notes.push({ type: 'gold', ...(x.i != null ? { site: x.i } : {}), text: `Les marchands (${N.name}) vous demandent : ${this.confDit(x)} (Monde, Confréries)` }); if (this.regle >= 2 && (this.polities[me].askMode ?? 2) && this.asks.length < 2) this.confVisite(k, 'dem');
    }
  },

  // ---------- missions que vous leur confiez ----------
  /** Les royaumes où elle a ses entrées. */
  confCours(k) { const o = {}; for (const i in this.nets[k].com) { const q = this.sites[i].owner; if (q && q !== this.player && !this.atWar(q, this.player) && this.netOp(k, q) > -20) o[q] = (o[q] || 0) + this.nets[k].com[i]; } return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([q, z]) => ({ q, z })); },
  confMissionNon(k, m, q = null, pid = this.player) {
    if (this.confRang(k, pid) < 2) return 'Il faut être son associé'; const w = CONF.repos - (this.t - (this.nets[k].mis ?? -99)); if (w > 0) return `Elle se repose de la dernière mission : encore ${w} mois`; const c = this.confMissionPrix(k, m, q); if (this.polities[pid].gold < c) return `Or insuffisant (${c})`;
    if (m === 'plaider' && !this.confCours(k).some((x) => x.q === q)) return 'Elle n’y est pas écoutée'; if (m === 'rachat' && (!q || !this.captTotal(q, pid))) return 'Personne à racheter là-bas'; if (m === 'rachat' && !Object.keys(this.nets[k].com).some((i) => this.sites[i].owner === q)) return 'Elle n’a personne chez eux'; return null;
  },
  confMissionPrix(k, m, q) { return m === 'plaider' ? 150 : m === 'gens' ? 400 : m === 'grain' ? 300 : m === 'rachat' ? Math.round(this.racheterPrix(q) * 0.75) : 0; },
  /** m : 'plaider' (relation), 'gens' (une personne de talent), 'grain' (vivres), 'rachat' (vos captifs). */
  confMission(k, m, q = null) {
    const w = this.confMissionNon(k, m, q), me = this.player, p = this.polities[me]; if (w) return { ok: false, reason: w }; const c = this.confMissionPrix(k, m, q); p.gold -= c; this.nets[k].mis = this.t; let dit = '';
    if (m === 'plaider') { const z = this.confCours(k).find((x) => x.q === q).z, v = Math.round(clamp(6 + z, 6, 14)), r = this.pair(me, q); r.rel = clamp(r.rel + v, -100, 100); r.contact = 1; dit = `Relation +${v} avec ${this.polityName(q)}`; }
    else if (m === 'gens') { const x = this.rand() < 0.5 ? this.newGovernor(me) : this.newGeneral(me); x.trait ||= `Venu avec les marchands (${NETS[k].name})`; dit = `${x.name} rejoint votre cour`; }
    else if (m === 'grain') { const v = Math.min(2500, Math.max(0, this.granCap(me) - (p.granary || 0))); p.granary = (p.granary || 0) + v; dit = `${Math.round(v).toLocaleString('fr-FR')} vivres au grenier`; }
    else { const Q = this.polities[q], L = (Q.capt || []).filter((x) => x.from === me), n = L.reduce((a, x) => a + x.n, 0); Q.gold += c; for (const x of L) this.rentrer(me, x, x.n); Q.capt = Q.capt.filter((x) => x.from !== me); this.captAjuste(q); dit = `${n.toLocaleString('fr-FR')} des vôtres rentrent`; }
    this.shiftOp(k, me, 1); this.recompute(); this.emit(false); return { ok: true, dit, or: c };
  },
};
