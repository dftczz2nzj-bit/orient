// Les grands tournants de l'Histoire : un royaume tombe, naît ou se brise, une confrérie ou une faction en remplace une autre, une puissance d'Europe débarque.
// La date varie de quelques années ; le moment venu, le sort tranche selon la situation réelle (forces, mécontentement, alliances, guerres) : tourChance.
// Une chute a des suites pour tous : routes marchandes coupées, ambassades et alliances perdues, réfugiés. Le joueur, s'il est concerné, peut s'en mêler.
import { TOURNANTS, ARRIVEES } from '../data/tournants.js';
import { FACT, facNom } from '../data/factions.js';
import { NETS } from '../data/reseaux.js';
import { POLITIES } from '../data/polities.js';
import { ASKS } from './audiences.js';
import { clamp } from './util.js';

export const TOUR = { avant: 8, apres: 12, europe: 0.12 };   // écart à la vraie date, en années ; chance par an qu'une puissance absente débarque
const EU = Object.entries(ARRIVEES).map(([q, A]) => ({ id: `eu_${q}`, an: A.an, genre: 'arrivee', q, titre: A.titre, texte: A.texte, a: [q], b: [] }));
const PAR = new Map([...TOURNANTS, ...EU].map((E) => [E.id, E])), MAJEURS = new Set(['ottomans_egypte', 'pekin_1644', 'tokugawa', 'moghols', 'mandchous']);
const hasard = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 13), 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const dans = (z, s) => !z || (s.lat >= z[0] && s.lat <= z[1] && s.lon >= z[2] && s.lon <= z[3]);
export const tournantDe = (id) => PAR.get(id);
const sg = (n) => (n > 0 ? '+' : '−') + Math.abs(n);

// Réponses du joueur : [libellé, effet annoncé, action, payant ?]. La dernière s'applique sans réponse.
const nom = (g, L) => g.polityName(Array.isArray(L) ? L.find((q) => g.polities[q]?.alive) || L[0] : L);
const CH = {
  att: [0, [['Saisir l’occasion', (g, E) => `guerre contre ${nom(g, g.tourVictimes(E))} ; quatre unités levées, leurs villes troublées (contentement −15) et leurs armées démoralisées (−20)`, (g, E, n) => g.tourGuerre(g.player, g.tourVictimes(E), n, E)], ['Laisser passer l’occasion', () => 'réputation +3, relations +10', (g, E) => { const p = g.polities[g.player]; p.rep = clamp(p.rep + 3, 0, 100); for (const q of g.tourVictimes(E)) { const r = g.pair(g.player, q); r.rel = clamp(r.rel + 10, -100, 100); } }]]],
  def: [4, [['Acheter la paix', (g, E) => `l’or va à ${nom(g, E.a)}, qui renonce ; loyauté de la cour −5`, (g, E, n, a) => { const q = g.vivant(E.a); if (q) { g.polities[q].gold += a.c; const r = g.pair(g.player, q); r.rel = clamp(r.rel + 10, -100, 100); } for (const x of g.courtOf(g.player)) x.loy = clamp(x.loy - 5, 0, 100); }, 1], ['Mobiliser tout le royaume', (g, E) => `guerre contre ${nom(g, E.a)} ; quatre unités levées chez vous, contentement −5`, (g, E, n) => { g.tourTroupes(g.player, 4); for (const s of g.sites) if (s.owner === g.player) s.content = Math.max(0, s.content - 5); g.tourGuerre(g.vivant(E.a), [g.player], n, E); }], ['Attendre derrière les murs', (g, E) => `guerre contre ${nom(g, E.a)}, qui lève quatre unités`, (g, E, n) => g.tourGuerre(g.vivant(E.a), [g.player], n, E)]]],
  ami: [2.5, [['Voler à son secours', (g, E) => `or et conseillers partent : au lieu de s’effondrer, ${nom(g, g.tourVictimes(E))} se bat ; relations +25 avec lui, −25 avec ${nom(g, E.a)}`, (g, E, n) => { const a = g.vivant(E.a), V = g.tourVictimes(E); for (const q of V) { const r = g.pair(g.player, q); r.rel = clamp(r.rel + 25, -100, 100); g.tourTroupes(q, 5); if (a && !g.canDeclare(a, q)) g.declareWar(a, q, n); } if (a) { const r = g.pair(g.player, a); r.rel = clamp(r.rel - 25, -100, 100); } }, 1], ['Laisser l’Histoire suivre son cours', (g, E, a) => g.tourPertes(E), (g, E, n) => g.tourFaire(E, n)]]],
  nait: [4, [['Acheter leurs chefs', (g, E) => `${nom(g, E.a)} ne naîtra pas ; contentement +5 là-bas`, (g, E) => { for (const s of g.tourZone(E)) if (s.owner === g.player) s.content = Math.min(100, s.content + 5); }, 1], ['Refuser et marcher contre eux', (g, E) => `${Math.ceil(g.tourMiens(E).length / 2)} lieux font sécession, et c’est la guerre`, (g, E, n) => { const M = g.tourMiens(E); g.tourFaire(E, n, M.slice(0, Math.ceil(M.length / 2)), true); }], ['Reconnaître leur indépendance', (g, E) => `${g.tourMiens(E).length} lieux vous quittent ; paix et relations +30`, (g, E, n) => g.tourFaire(E, n, g.tourMiens(E), false)]]],
  ecl: [4, [['Tenir le royaume ensemble', () => 'l’or calme les seigneurs ; contentement −5 dans ces provinces', (g, E) => { for (const s of g.tourZone(E)) if (s.owner === g.player) s.content = Math.max(0, s.content - 5); }, 1], ['Envoyer l’armée', (g, E) => `${Math.ceil(g.tourMiens(E).length / 2)} lieux font sécession au lieu de ${g.tourMiens(E).length} ; moral des armées −10`, (g, E, n) => { const M = g.tourMiens(E); g.tourLiberer(E, M.slice(0, Math.ceil(M.length / 2)), n); for (const f of g.forces.values()) if (f.owner === g.player) f.morale = Math.max(0, f.morale - 10); }], ['Les laisser partir', (g, E) => `${g.tourMiens(E).length} lieux font sécession`, (g, E, n) => g.tourLiberer(E, g.tourMiens(E), n)]]],
};
Object.assign(CH, {
  conf: [2, [['Protéger les anciens', (g, E) => `${NETS[E.k1].full} gardent leurs places chez vous (opinion +25) ; opinion −15 de ${NETS[E.k2].full}`, (g, E, n) => { g.resFaire(E, n, true); g.shiftOp(E.k1, g.player, 25); g.shiftOp(E.k2, g.player, -15); }, 1], ['Ouvrir les portes aux nouveaux', (g, E) => `${NETS[E.k2].full} prennent leur place dans ${g.resVilles(E).filter((s) => s.owner === g.player).length} de vos villes ; opinion +15 chez eux, −20 chez ${NETS[E.k1].full}`, (g, E, n) => { g.resFaire(E, n); g.shiftOp(E.k2, g.player, 15); g.shiftOp(E.k1, g.player, -20); }]]],
  fac: [3, [['Soutenir les anciens', (g, E) => `${facNom(E.f1, g.player)} : loyauté +15 ; le reste de la cour −4`, (g, E) => { for (const x of g.courtOf(g.player)) x.loy = clamp(x.loy + (x.fam === E.f1 ? 15 : -4), 0, 100); }, 1], ['Laisser faire', (g, E) => `${facNom(E.f1, g.player)} (${g.courtOf(g.player).filter((x) => x.fam === E.f1).length}) : départ de la cour et postes perdus. À leur place : ${facNom(E.f2, g.player)}`, (g, E, n) => g.facFaire(E, g.player, n)]]],
  port: [0, [['Leur céder la place, contre de l’or', (g, E, a) => `vous perdez ${a.S.name} ; +${g.histMois1(g.player) * 8} or, relations +40, technologie +1 dans votre capitale`, (g, E, n, a) => { const me = g.player; g.polities[me].gold += g.histMois1(me) * 8; const c = g.sites[g.capitalOf(me)]; if (c) c.tech = Math.min(50, c.tech + 1); g.euDebarque(E.q, a.S, n); g.pair(me, E.q).rel = 40; }], ['Un entrepôt, pas de terre', (g, E) => `${POLITIES[E.q].short} s’installe ailleurs ; revenus +6 % pendant 8 ans, relations +20`, (g, E, n) => { const L = g.euLieux(E.q, true); if (L.length) g.euDebarque(E.q, L[0], n); (g.suites ||= []).push({ h: E.id, s: g.capitalOf(g.player) ?? 0, o: g.player, k: 'or', n: 0.06, fin: g.t + 96 }); g.pair(g.player, E.q).rel = 20; }], ['Les chasser', () => 'une chance sur deux qu’ils débarquent de force : la ville tombe et c’est la guerre ; sinon ils vont ailleurs, relations −30', (g, E, n, a) => { if (g.rand() < 0.5) { g.euDebarque(E.q, a.S, n, true); if (!g.atWar(E.q, g.player) && !g.canDeclare(E.q, g.player)) g.declareWar(E.q, g.player, n); } else { const L = g.euLieux(E.q, true); if (L.length) g.euDebarque(E.q, L[0], n); g.pair(g.player, E.q).rel = -30; } }]]],
});
for (const [q, [m, L]] of Object.entries(CH)) ASKS[`tour_${q}`] = { w: 0, m, hist: true, img: { att: 'frontiere', def: 'frontiere', ami: 'refugies', nait: 'brigands', ecl: 'brigands', conf: 'foire', fac: 'querelle' }[q] || 'canonniere', make: () => null, title: (a) => PAR.get(a.h).titre, text: (a) => `${PAR.get(a.h).texte} (Un grand tournant. Dans l’histoire : ${PAR.get(a.h).an}.)`, ch: L.map(([n, e, f, pay]) => [n, (g, a) => e(g, PAR.get(a.h), a), (g, a) => { const N = []; f(g, PAR.get(a.h), N, a); return g.histRecit(N); }, pay || 0]) };

export const tournants = {
  /** La date d'un tournant dans cette partie, en mois depuis le début ; null s'il n'aura pas lieu. */
  tourDate(E) {
    const u = hasard(`${this.seed}|d${E.id}`), y0 = this.startYear; if (E.an < y0 - 1) return null;
    const an = E.an - TOUR.avant + u * (TOUR.avant + TOUR.apres); return Math.round(12 * (an <= y0 + 0.5 ? 0.6 + 4 * u : an - y0));
  },
  /** Les chances que l'événement ait lieu, de 0,05 à 0,95, d'après la situation du moment ; [chances, raisons]. */
  tourChance(E) {
    let p = MAJEURS.has(E.id) ? 0.78 : 0.6; const R = [], add = (v, t) => { if (Math.abs(v) >= 0.02) { p += v; R.push([t, v]); } }, a = this.vivant(E.a), V = E.b.filter((q) => q !== a && this.polities[q]?.alive), Z = E.b.length ? this.tourZone(E).filter((s) => s.kind === 'ville') : [], joie = Z.length ? Z.reduce((t, s) => t + s.content, 0) / Z.length : 50;
    if (['prend', 'succede', 'vassal'].includes(E.genre) && V.length) {
      const fa = a ? this.power(a) : 1, fv = Math.max(1, ...V.map((q) => this.power(q))); if (a) add(clamp(0.16 * Math.log2(Math.max(0.05, fa / fv)), -0.35, 0.25), fa > fv ? 'attaquant plus fort' : 'attaquant plus faible'); add(clamp((50 - joie) / 110, -0.15, 0.25), joie < 50 ? 'pays mécontent' : 'pays content');
      if (a && V.some((q) => this.atWar(a, q))) add(0.12, 'déjà en guerre'); if (a && V.some((q) => this.pair(a, q).alliance)) add(-0.45, 'alliés'); if (a && this.warsOf(a).filter((q) => !V.includes(q)).length > 1) add(-0.15, 'attaquant occupé ailleurs'); if (V.some((q) => this.warsOf(q).length > 1)) add(0.1, 'défenseur assailli de partout'); if (a) add(clamp(-(this.polities[a].weary || 0) / 400, -0.15, 0), 'attaquant épuisé');
    } else if (E.genre === 'nait' || E.genre === 'eclate') { const gros = Math.max(0, ...V.map((q) => this.countOwned(q))); add(clamp((50 - joie) / 70, -0.35, 0.35), joie < 50 ? 'provinces mécontentes' : 'provinces contentes'); add(clamp((gros - 60) / 400, -0.1, 0.2), gros > 60 ? 'empire trop vaste' : 'royaume resserré'); if (V.some((q) => this.warsOf(q).length)) add(0.08, 'armées occupées'); add(clamp(-this.sites.filter((s) => s.owner && V.includes(s.owner) && dans(E.z, s) && this.garrisonUnits(s).length > 1).length / 30, -0.2, 0), 'garnisons sur place'); }
    else if (E.genre === 'reseau') { const o = Z.length; add(-0.05 * (o > 99), ''); for (const q of new Set(this.resVilles(E).map((s) => s.owner))) if (E.k1 && this.netPol(E.k1, q) === 'charte') { add(-0.25, 'protégés par une charte'); break; } if (this.netPower(E.k2) > this.netPower(E.k1 || E.k2)) add(0.12, 'nouveaux venus en plein essor'); }
    else if (E.genre === 'faction') { const q = this.vivant(E.qui), W = q ? this.facPower(q) : {}, L = q ? this.courtOf(q).filter((x) => x.fam === E.f1) : []; if (!L.length) add(-0.2, 'ancienne faction déjà absente'); else { add(clamp((45 - L.reduce((t, x) => t + x.loy, 0) / L.length) / 120, -0.2, 0.25), 'loyauté'); const tot = Object.values(W).reduce((t, v) => t + v, 0) || 1; add(clamp(0.15 - (W[E.f1] || 0) / tot, -0.2, 0.15), 'influence'); } }
    return [clamp(p, 0.05, 0.95), R.filter((x) => x[0]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]))];
  },
  // ---------- confréries ----------
  resVilles(E) { return this.sites.filter((s) => s.owner && s.kind === 'ville' && dans(E.z, s) && (E.k1 ? this.nets[E.k1].com[s.index] : this.isHub(s) && !this.nets[E.k2].com[s.index])); },
  resFaire(E, notes, garder = false) {
    const me = this.player, n1 = E.k1 && this.nets[E.k1], n2 = this.nets[E.k2], L = this.resVilles(E).filter((s) => !(garder && s.owner === me)).sort((x, y) => y.pop - x.pop), P = E.k1 ? L : L.slice(0, 7); let miens = 0;
    for (const s of P) { if (n1) { const k = Math.max(1, Math.round(n1.com[s.index] * E.part)); if (E.part > 0) { n1.com[s.index] -= k; if (n1.com[s.index] <= 0) delete n1.com[s.index]; } n2.com[s.index] = Math.min(6, (n2.com[s.index] || 0) + Math.max(1, k)); if (this.netHold?.[s.index]?.k === E.k1 && !n1.com[s.index]) delete this.netHold[s.index]; } else n2.com[s.index] = 1 + (s.lv.port > 2 || s.lv.urb > 2 ? 1 : 0); if (s.owner === me) miens++; }
    this._np = null; this.dirty = true; const q = P[0]?.owner; this.tourDire(E, P[0]?.index, notes); if (miens) notes.push({ type: 'diplo', p: [me], site: P.find((s) => s.owner === me).index, text: `${NETS[E.k2].full} : ${E.k1 && E.part > 0 ? `remplacent ${NETS[E.k1].full} dans` : 'nouvelle présence dans'} ${miens} de vos villes` }); return q;
  },
  // ---------- factions de cour ----------
  facFaire(E, q, notes) {
    const me = this.player, L = this.courtOf(q).filter((x) => x.fam === E.f1), deja = this.courtOf(q).some((x) => x.fam === E.f2), p = this.polities[q]; for (const x of L) { this.vacate(x); x.owner = null; x.status = 'free'; } if (p.facs) delete p.facs[E.f1];
    const N = this.facPlein(q, E.f2) ? [] : this.welcome(q, E.f2, deja ? 1 : Math.max(2, Math.min(3, L.length))); for (const x of N) x.loy = Math.max(x.loy, 60); this.tourDire(E, this.capitalOf(q), notes); if (q === me) notes.push({ type: 'gov', p: [me], text: `${facNom(E.f1, q)} : ${L.length ? `${L.map((x) => x.name).slice(0, 4).join(', ')} quitte${L.length > 1 ? 'nt' : ''} la cour` : 'aucun des leurs à la cour'}. ${facNom(E.f2, q)} : ${N.length ? N.map((x) => x.name).join(', ') + (N.length > 1 ? ' entrent' : ' entre') : 'déjà en place'}` }); this.dirty = true;
  },
  // ---------- l'Europe débarque ----------
  /** Où une puissance absente peut s'installer : une place modeste près d'un de ses points de chute, jamais une capitale. */
  euLieux(q, sansMoi = false) {
    const A = ARRIVEES[q], C = new Set(Object.values(this.polities).filter((p) => p.alive).map((p) => p.capital)), L = []; for (const [la, lo] of A.points) { let b = null, d = A.terre ? 9 : 3.2; for (const s of this.sites) { if (s.kind !== 'ville' || C.has(s.index) || s.siege || (!A.terre && !s.coastal) || (s.owner && POLITIES[s.owner].culture === 'eu') || (sansMoi && s.owner === this.player)) continue; const k = Math.hypot(s.lat - la, s.lon - lo) + 0.5 * (s.lv.urb + s.lv.def); if (k < d) { d = k; b = s; } } if (b && !L.includes(b)) L.push(b); } return L;
  },
  euPeut(q) { const y = this.date.year, A = ARRIVEES[q], p = this.polities[q]; return !p?.alive && q !== this.player && y >= A.de - 4 && !(p && this.t - (p.mortT ?? -999) < 120) && this.euLieux(q).length > 0; },
  euDebarque(q, s, notes, guerre = false) {
    const E = PAR.get(`eu_${q}`), was = s.owner, n = [s.index]; const B = this.sites.find((x) => x !== s && !x.owner && x.kind === 'ville' && !this.cachee(x) && Math.hypot(x.x - s.x, x.y - s.y) < 2.5); if (B) n.push(B.index);
    const avant = this.pendingNotes; this.pendingNotes = []; this.spawnPolity(q, n, E.titre); this.pendingNotes = avant; const p = this.polities[q]; p.capital = s.index; p.gold = 2500; s.lv.port = Math.max(2, s.lv.port || 0); s.lv.def = Math.max(2, s.lv.def); s.tech = Math.max(s.tech, Math.round(this.eraTech() + 4)); for (let i = 0; i < 5; i++) this.makeUnit(q, i < 2 && s.coastal ? 'ship' : 'inf', s, { cult: 'eu' });
    this.tourDire({ ...E, texte: `${E.texte} (${this.polityName(q)} s’installe à ${s.name}${was ? `, aux dépens de ${this.polityName(was)}` : ''})` }, s.index, notes); if (was) this.checkAlive(was, notes); if (guerre && was && this.polities[was]?.alive && !this.canDeclare(q, was)) this.declareWar(q, was, notes); this.dirty = true;
  },
  euAn(notes) {
    if (this.regle < 2 || this.t < 10 || this.t % 12 !== 10) return; for (const q of Object.keys(ARRIVEES)) { if (!this.euPeut(q) || this.rand() > TOUR.europe) continue; const L = this.euLieux(q).sort((a, b) => (a.owner ? this.power(a.owner) : 0) - (b.owner ? this.power(b.owner) : 0) || a.index - b.index), i = Math.floor(this.rand() * Math.min(3, L.length)), s = L[i]; (this.histo ||= []).push({ h: `eu_${q}`, t: this.t, s: s.index }); if (s.owner === this.player && (this.polities[this.player].askMode ?? 2)) this.asks.push({ id: this.newId('a'), k: 'tour_port', t: this.t, s: s.index, h: `eu_${q}`, c: 0 }); else this.euDebarque(q, s, notes, this.rand() < 0.35); return; }
  },

  tourVictimes(E) { const a = this.vivant(E.a); return E.b.filter((q) => q !== a && this.polities[q]?.alive); },
  tourZone(E, V = null) { const B = V || E.b; return this.sites.filter((s) => s.kind !== 'mer' && s.owner && B.includes(s.owner) && dans(E.z, s)); },
  tourMiens(E) { const me = this.player, cap = this.polities[me].capital, max = Math.max(1, Math.floor(this.countOwned(me) * 0.4)); return this.sites.filter((s) => s.owner === me && s.kind !== 'mer' && s.kind !== 'pont' && !this.cachee(s) && s.index !== cap && dans(E.z, s)).slice(0, max); },
  tourTroupes(pid, n) { const s = this.sites[this.capitalOf(pid)]; if (s) for (let i = 0; i < n; i++) this.makeUnit(pid, i % 4 === 3 ? 'cav' : 'inf', s, { cult: POLITIES[pid].culture }); },
  tourGuerre(a, V, notes, E) { if (!a) return; this.tourTroupes(a, 4); for (const q of V) { if (a === this.player) { for (const s of this.sites) if (s.owner === q && dans(E.z, s)) s.content = Math.max(0, s.content - 15); for (const f of this.forces.values()) if (f.owner === q) f.morale = Math.max(10, f.morale - 20); } if (!this.canDeclare(a, q)) this.declareWar(a, q, notes); } },
  /** Ce qui lie le joueur à un royaume : ses routes marchandes, son ambassade, ses pactes, ses comptoirs. */
  tourLiens(q, L) {
    const me = this.player, p = this.pair(me, q), S = new Set(L.map((s) => s.index)); return { routes: this.routesOf(me).filter((r) => S.has(r.a) || S.has(r.b) || (r.path || []).some((u) => S.has(u))).length, emb: !!p.emb?.[me], all: !!p.alliance, lord: !!p.lord, acc: !!(p.coop || p.passage), cpt: L.filter((s) => s.comptoir === me).length };
  },
  tourPertes(E) {
    const V = this.tourVictimes(E), T = new Set(); let r = 0, c = 0; for (const q of V) { const L = this.tourZone(E, [q]), x = this.tourLiens(q, L); r += x.routes; c += x.cpt; if (!E.z) { if (x.emb) T.add('votre ambassade'); if (x.all) T.add('votre alliance'); if (x.lord) T.add('le protectorat'); if (x.acc) T.add('vos accords'); } }
    if (r) T.add(`${r} route${r > 1 ? 's' : ''} marchande${r > 1 ? 's' : ''}`); if (c) T.add(`${c} comptoir${c > 1 ? 's' : ''}`); return `${nom(this, V)} ${E.z ? 'perd ces provinces' : 'disparaît'}${T.size ? ` ; vous perdez ${[...T].join(', ')}` : ''}`;
  },
  /** L'onde de choc : ce que perdent ceux qui commerçaient ou s'entendaient avec le vaincu. À appeler avant le changement de mains ; rend la suite à faire après. */
  tourOnde(E, L, notes) {
    const me = this.player, S = new Set(L.map((s) => s.index)), Q = [...new Set(L.map((s) => s.owner))].filter((q) => q && q !== me), T = new Set(), N = new Set(Q.flatMap((q) => this.neighborsOf(q))), voisin = N.has(me); let perdues = 0;
    for (const s of L) if (s.comptoir) { if (s.comptoir === me) T.add('des comptoirs'); s.comptoir = null; }
    for (const [pid, p] of Object.entries(this.polities)) { if (!p.alive || !p.routes?.length) continue; const n = p.routes.length; p.routes = p.routes.filter((r) => !S.has(r.a) && !S.has(r.b) && !(r.path || []).some((u) => S.has(u))); const k = n - p.routes.length; if (!k) continue; if (pid === me) perdues = k; (this.suites ||= []).push({ h: E.id, s: L[0].index, o: pid, k: 'or', n: -Math.min(0.15, 0.03 + 0.02 * k), fin: this.t + 24 }); }
    if (perdues) T.add(`${perdues} route${perdues > 1 ? 's' : ''} marchande${perdues > 1 ? 's' : ''}`); const avant = Q.map((q) => [q, this.tourLiens(q, [])]);
    return () => {
      for (const [q, x] of avant) { if (this.polities[q]?.alive) continue; if (x.emb) T.add(`votre ambassade chez ${this.polityName(q)}`); if (x.all) T.add('une alliance'); if (x.lord) T.add('un protectorat'); if (x.acc) T.add('des accords'); for (const pr of this.pairs.values()) if (pr.a === q || pr.b === q) { pr.emb = null; pr.open = null; } } this._pv = (this._pv || 0) + 1; this._lc = null;
      const p = this.polities[me], col = voisin && Q.length ? 60 + 15 * Math.min(20, L.length) : 0; if (col) p.col = (p.col || 0) + col;
      if (T.size || col) notes.push({ type: 'diplo', p: [me], site: L[0].index, text: `${E.titre} : ${T.size ? `vous perdez ${[...T].join(', ')}${perdues ? `, et vos revenus s’en ressentent deux ans` : ''}` : 'vos voisins fuient'}${col ? `. ${col} réfugiés demandent des terres chez vous (colons volontaires)` : ''}` });
    };
  },
  tourLiberer(E, L, notes) { if (!L.length) return; const fin = this.tourOnde(E, L, notes), B = [...new Set(L.map((s) => s.owner))]; for (const s of L) this.giveSite(s, null, { how: 'set', mood: 60 }); for (const q of B) this.checkAlive(q, notes); fin(); this.dirty = true; },
  /** L'événement lui-même. M, g : chez le joueur, lieux qui partent et s'il fait la guerre. */
  tourFaire(E, notes, M = [], g = null) {
    const me = this.player; if (E.genre === 'monde') { for (const [q, k, n] of E.L) for (const o of typeof q === 'number' ? Object.keys(this.polities).filter((x) => this.polities[x].alive && this.capitalOf(x) != null && this.sites[this.capitalOf(x)].lat > q) : q.filter((x) => this.polities[x]?.alive)) (this.suites ||= []).push({ h: E.id, s: this.capitalOf(o) ?? 0, o, k, n, fin: this.t + 12 * E.ans }); this.tourDire(E, null, notes); return; }
    if (E.genre === 'union' || E.genre === 'rompt' || E.genre === 'vassal') {
      const a = this.vivant(E.a), b = this.vivant(E.b); if (!a || !b || a === b) return; const p = this.pair(a, b); if (p.war) this.makePeace(a, b, 0, notes);
      if (E.genre === 'vassal') { p.lord = a; p.vassal = b; p.passage = true; p.alliance = false; p.rel = clamp(Math.max(p.rel, 10), -100, 100); for (const q of Object.keys(this.polities)) if (q !== a && q !== b && this.polities[q].alive) { const r = this.pair(b, q); if (r.alliance) { r.alliance = false; if (q === me) notes.push({ type: 'diplo', p: [me], text: `${this.polityName(b)} a désormais un suzerain : votre alliance est rompue` }); } } }
      else { p.alliance = E.genre === 'union'; p.rel = E.genre === 'union' ? 80 : -20; if (E.genre === 'rompt') p.lord = p.vassal = null; } this._lc = null; this._pv = (this._pv || 0) + 1; this.tourDire(E, this.capitalOf(b), notes); return;
    }
    if (E.genre === 'eclate') { const L = this.tourZone(E).filter((s) => s.owner !== me && this.polities[s.owner].capital !== s.index); this.tourDire(E, L[0]?.index, notes); this.tourLiberer(E, L, notes); return; }
    const neuf = E.genre === 'nait' || (E.genre === 'succede' && !this.vivant(E.a)) || !this.vivant(E.a), a = E.genre === 'nait' ? E.a[0] : this.vivant(E.a) || E.a[0], V = E.b.filter((q) => q !== a && q !== me && this.polities[q]?.alive);
    let L = this.tourZone(E, V); if (E.genre === 'nait') L = L.concat(this.sites.filter((s) => !s.owner && s.kind === 'ville' && dans(E.z, s)), M); if (!L.length) return; const gros = {}; for (const s of L) if (s.owner) gros[s.owner] = (gros[s.owner] || 0) + 1;
    const fin = this.tourOnde(E, L.filter((s) => s.owner), notes), I = L.map((s) => s.index), avant = this.pendingNotes; this.pendingNotes = []; if (neuf) this.spawnPolity(a, I, E.titre); else this.transferSites(a, I, E.titre); const sup = this.pendingNotes.filter((n) => n.text !== E.titre); this.pendingNotes = avant; notes.push(...sup);
    this.tourDire(E, I[0], notes); for (const q of V) this.checkAlive(q, notes); fin(); if (E.genre === 'nait') { const q = Object.keys(gros).sort((x, y) => gros[y] - gros[x])[0]; if (q && q !== me && this.polities[q]?.alive && !this.canDeclare(a, q)) this.declareWar(a, q, notes); if (g === true && !this.canDeclare(a, me)) this.declareWar(a, me, notes); if (g === false) this.pair(a, me).rel = 30; }
    this.dirty = true;
  },
  tourDire(E, i, notes) { const me = this.player, mien = E.genre === 'monde' && (this.suites || []).some((x) => x.h === E.id && x.o === me); notes.push({ type: 'diplo', hist: 2, ...(mien ? { p: [me] } : {}), ...(i != null ? { site: i } : {}), text: `GRAND TOURNANT. ${E.titre}. ${E.texte}` }); },
  /** Le joueur est-il en affaires avec l'un des vaincus ? */
  tourProche(E) { return this.tourVictimes(E).some((q) => { const x = this.tourLiens(q, this.tourZone(E, [q])); return q !== this.player && (x.emb || x.all || x.lord || x.routes > 0 || x.cpt > 0); }); },
  /** Possible maintenant ? */
  tourPeut(E) {
    if (E.genre === 'monde') return true; if (E.genre === 'reseau') return !this.netBanned(E.k2, this.player) && this.resVilles(E).length > 0; if (E.genre === 'faction') { const q = this.vivant(E.qui); return !!q && this.courtOf(q).length > 1 && (this.courtOf(q).some((x) => x.fam === E.f1) || !this.courtOf(q).some((x) => x.fam === E.f2)); } const a = this.vivant(E.a), V = this.tourVictimes(E), Z = this.tourZone(E); if (E.genre === 'nait') return !a && E.a[0] !== this.player && Z.length >= (E.z && (E.z[1] - E.z[0]) < 2 ? 1 : 3); if (E.genre === 'eclate') return V.length > 0 && Z.length >= 2 && this.countOwned(V[0]) >= 5; if (!V.length) return false;
    if (E.genre === 'union') return !!a && !V.includes(this.player) && a !== this.player && !this.pair(a, V[0]).alliance; if (E.genre === 'rompt') return !!a && V[0] !== this.player && a !== this.player && !!this.pair(a, V[0]).alliance; if (E.genre === 'vassal') return !!a && !this.lordOf(V[0]) && !this.lordOf(a) && this.countOwned(a) > this.countOwned(V[0]) * 0.5;
    if (!Z.length) return false; if (E.genre === 'succede') return V.some((q) => q !== this.player) || !!a; return !!a && this.countOwned(a) >= 2;
  },
  tourMois(notes) {
    this.euAn(notes);
    if (this.regle < 2) return; const me = this.player, fait = (this.evDone ||= new Set()); if (this.t < 3) return;
    for (const E of TOURNANTS) {
      if (fait.has(E.id) || (E.id === 'ottomans_egypte' && fait.has('ottomans_egypte2'))) continue; const d = this.tourDate(E); if (d == null || d > this.t) continue; if (this.t - d > 60) { fait.add(E.id); continue; }   // les circonstances ne se sont pas présentées à temps
      if (!this.tourPeut(E)) continue; fait.add(E.id); const [ch, R] = this.tourChance(E); if (this.rand() > ch) { const w = R.find((x) => x[1] < 0); (this.histo ||= []).push({ h: E.id, t: this.t, non: w ? w[0] : 'le sort en a décidé autrement' }); return; } const c = this.polities[me].capital ?? 0, V = this.tourVictimes(E), a = this.vivant(E.a); (this.histo ||= []).push({ h: E.id, t: this.t, s: (this.tourZone(E)[0]?.index) ?? c });
      const demande = (k) => { if (!(this.polities[me].askMode ?? 2)) { const A = ASKS[`tour_${k}`]; A.ch[A.ch.length - 1][2](this, { h: E.id }); return; } this.asks.push({ id: this.newId('a'), k: `tour_${k}`, t: this.t, s: c, h: E.id, c: ASKS[`tour_${k}`].m ? this.askCost(ASKS[`tour_${k}`].m) : 0 }); };
      if (E.genre === 'reseau') { const M = this.resVilles(E).filter((s) => s.owner === me); if (M.length && E.k1 && E.part > 0) demande('conf'); else this.resFaire(E, notes); return; }
      if (E.genre === 'faction') { const q = this.vivant(E.qui); if (q === me && this.courtOf(me).some((x) => x.fam === E.f1)) demande('fac'); else this.facFaire(E, q, notes); return; }
      if (E.genre === 'monde' || E.genre === 'union' || E.genre === 'rompt') this.tourFaire(E, notes);
      else if (E.genre === 'eclate') { if (V[0] === me) { if (this.tourMiens(E).length) demande('ecl'); } else this.tourFaire(E, notes); }
      else if (E.genre === 'nait') { if (this.tourMiens(E).length && E.b.includes(me)) demande('nait'); else this.tourFaire(E, notes); }
      else if (a === me) demande('att'); else if (V.includes(me)) { if (V.length > 1 && E.genre !== 'vassal') this.tourFaire(E, notes); if (this.vivant(E.a)) demande('def'); }
      else if (E.genre !== 'vassal' && a && this.tourProche(E)) demande('ami'); else this.tourFaire(E, notes);
      return;   // un seul par mois
    }
  },
};
