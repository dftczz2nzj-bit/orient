// Expéditions vers les régions inconnues : par étapes, avec un choix à faire en route. Elles rapportent des cartes, des amitiés, des plantes et des débouchés.
import { KM, clamp } from './util.js';
import { NETS } from '../data/reseaux.js';

export const EXPE = { max: 3, km: 330, terre: 2, mer: 2, hommes: 80, vue: 260 };
export const PROFILS = {
  savants: { nom: 'Savants', text: 'plantes, cartes et savoir' }, marchands: { nom: 'Marchands', text: 'débouchés et or' }, soldats: { nom: 'Escorte armée', text: 'plus sûre, et respectée des cours', risque: 0.5 },
};
/** Plantes à acclimater, selon la région visitée. nat : avantage durable. */
export const PLANTES = {
  cafe: ['Le café', { trade: 3 }, ['Yémen', 'Abyssinie', 'Somalie']], the: ['Le thé', { cityGold: 3 }, ['Chine du Sud', 'Yunnan', 'Sichuan', 'Japon']], riz: ['Le riz hâtif du Champa', { farm: 5 }, ['Annam', 'Tonkin', 'Siam']], patate: ['La patate douce', { farm: 4, popGrowth: 2 }, ['Formose', 'Nouvelle-Guinée', 'Philippines']],
  girofle: ['Le giroflier', { trade: 3 }, ['Célèbes', 'Bornéo']], murier: ['Le mûrier et le ver à soie', { cityGold: 4 }, ['Chine du Nord', 'Corée', 'Perse', 'Caucase']], coton: ['Un coton à longue fibre', { cityGold: 3 }, ['Égypte', 'Soudan', 'Nubie']], dattier: ['Le palmier dattier', { farm: 3 }, ['Oman', 'Arabie', 'Mésopotamie', 'Hedjaz']],
  pomme: ['Des pommiers et abricotiers d’Asie centrale', { farm: 3 }, ['Turkestan oriental', 'Transoxiane', 'Steppe kirghize']], orge: ['Une orge de haute montagne', { farm: 3 }, ['Tibet', 'Himalaya', 'Mongolie', 'Gobi']], olivier: ['L’olivier', { farm: 2, content: 1 }, ['Syrie', 'Anatolie']], canne: ['Une canne à sucre plus riche', { cityGold: 3 }, ['Birmanie', 'Côte swahilie', 'Java']], soja: ['Le soja', { farm: 4 }, ['Mandchourie']],
};
/** Ce qui arrive en route : [clé, condition, titre, texte, choix [[texte, effets, chance de réussite, effets si raté]…]]. e : or, h : hommes, r : relation avec le maître des lieux, m : mois, v : vue, p : plante, c : débouché, s : savoir, k : carte de la province. */
const E = [
  ['cour', 'cour', 'Une audience à {v}', '{q} reçoit vos envoyés. On attend un présent.', [['Offrir un beau présent (150 or)', { e: -150, r: 12, k: 1 }], ['Un présent modeste (40 or)', { e: -40, r: 4 }], ['Poursuivre sans s’arrêter', { r: -3 }]]],
  ['guides', '', 'Des guides à {v}', 'Des gens du pays proposent de vous mener par un chemin plus court.', [['Les engager (60 or)', { e: -60, m: -1, v: 1 }], ['Garder votre route', {}]]],
  ['plante', '', 'Un jardin à {v}', 'Vos gens remarquent une culture qu’ils ne connaissent pas.', [['Rester un mois pour l’étudier', { m: 1, p: 1 }], ['Acheter des semences au marché (90 or)', { e: -90, p: 1 }, 0.6, { e: -90 }], ['Passer', {}]]],
  ['marche', '', 'Le marché de {v}', 'Les prix y sont bien meilleurs que chez vous.', [['Ouvrir un comptoir de passage (200 or)', { e: -200, c: 1, r: 4 }], ['Vendre une partie du chargement', { e: 220, h: -3 }], ['Noter les prix', { s: 20 }]]],
  ['fievre', '', 'La fièvre près de {v}', 'Une partie de vos gens ne tient plus debout.', [['S’arrêter le temps de les soigner', { m: 2, h: -4 }], ['Acheter des remèdes sur place (80 or)', { e: -80, h: -3 }], ['Continuer', { h: -22 }]]],
  ['brigands', 'terre', 'Une route peu sûre après {v}', 'Des bandes tiennent le col et demandent un passage.', [['Payer (120 or)', { e: -120 }], ['Passer de nuit', {}, 0.6, { h: -18, e: -40 }], ['Attendre une grande caravane', { m: 2 }]]],
  ['tempete', 'mer', 'Gros temps au large de {v}', 'Le navire fatigue et la voile est déchirée.', [['Relâcher et réparer (90 or)', { e: -90, m: 1 }], ['Tenir la mer', {}, 0.6, { h: -20, e: -60 }]]],
  ['cartes', '', 'Un vieux pilote à {v}', 'Il vend des cartes de toute la région.', [['Les acheter (130 or)', { e: -130, k: 1, s: 15 }], ['Le faire parler autour d’un repas', { k: 1 }, 0.4, {}]]],
  ['ruines', '', 'De vieilles pierres près de {v}', 'Un temple oublié, des inscriptions, et des bergers qui en connaissent l’histoire.', [['Relever les inscriptions', { m: 1, s: 45 }], ['Écouter les bergers et repartir', { s: 15, r: 2 }]]],
];
export const expeditions = {
  expes(pid = this.player) { return (this.polities[pid].expes ||= []); },
  /** Les régions encore inconnues que l'on peut viser : { r, to, mode, path, km, n, mois, or, risque, guides }. */
  expeCibles() {
    const me = this.player, S = this.sites, cle = `${this.t}|${this._ov}|${this.fogVer || 0}`; if (this._xc?.k === cle) return this._xc.v; const T = this.expeTerre(), port = this.coastIdx().filter((i) => S[i].owner === me && S[i].lv.port > 0).sort((a, b) => S[b].pop - S[a].pop)[0], out = [];
    for (const R of this.regions) {
      if (this.knownReg.has(R.id)) continue; const L = S.filter((s) => s.region === R.id && s.kind !== 'mer' && s.kind !== 'pont'); if (!L.length || L.every((s) => this.vis[s.index])) continue; const V = L.filter((s) => s.kind === 'ville'), but = (V.length ? V : L).sort((a, b) => b.pop - a.pop)[0], c = L.filter((s) => s.coastal && s.kind === 'ville').sort((a, b) => b.pop - a.pop)[0];
      const kt = T.d[but.index], km = port != null && c ? this.seaKm(port, c.index, me) : Infinity, mer = km < Infinity && (kt > 1e8 || km / 2.2 < kt), dist = mer ? km : kt; if (!(dist < 1e8)) continue; const to = mer ? c.index : but.index, path = mer ? this.expeMer(port, to, km) : this.expeEtapes(T, to);
      const n = path.length, mois = n * (mer ? EXPE.mer : EXPE.terre), or = Math.round((250 + dist * (mer ? 0.05 : 0.12)) / 10) * 10; out.push({ r: R.id, nom: R.name, to, mode: mer ? 'mer' : 'terre', path, km: Math.round(dist), n, mois, or, guides: Object.keys(NETS).filter((k) => this.confRang(k) >= 2 && L.some((s) => this.nets[k].com[s.index])) });
    }
    out.sort((a, b) => a.km - b.km); this._xc = { k: cle, v: out }; return out;
  },
  /** Le chemin le plus court par terre depuis vos lieux, à travers tous les pays. */
  expeTerre() {
    const S = this.sites, n = S.length, d = new Float64Array(n).fill(1e9), p = new Int32Array(n).fill(-1), Q = []; for (const s of S) if (s.owner === this.player && s.kind !== 'mer') { d[s.index] = 0; Q.push(s.index); }
    for (let h = 0; h < Q.length; h++) { const u = Q[h]; for (const e of this.adj[u]) { if (e.kind !== 'land') continue; const v = d[u] + e.km; if (v < d[e.to] - 1e-6) { d[e.to] = v; p[e.to] = u; Q.push(e.to); } } } return { d, p };
  },
  expeEtapes(T, to) { const P = []; for (let u = to; u >= 0; u = T.p[u]) P.unshift(u); const n = clamp(Math.round(T.d[to] / EXPE.km), 2, 6), out = []; for (let k = 1; k < n; k++) { const v = T.d[to] * k / n, i = P.filter((x) => this.sites[x].kind === 'ville' && T.d[x] > 0).sort((a, b) => Math.abs(T.d[a] - v) - Math.abs(T.d[b] - v))[0]; if (i != null && i !== to && !out.includes(i)) out.push(i); } return [...out.sort((a, b) => T.d[a] - T.d[b]), to]; },
  /** Par mer, on relâche dans des ports peu à l'écart de la route. */
  expeMer(a, b, km) {
    const n = clamp(Math.round(km / (EXPE.km * 5)), 2, 5), cap = this.oceanCapable(this.player), A = this.seaDist(a, cap), B = this.seaDist(b, cap), C = this.coastIdx().filter((i) => i !== a && i !== b && this.sites[i].kind === 'ville' && A[i] + B[i] < km * 1.25), out = []; for (let k = 1; k < n; k++) { const v = km * k / n, i = [...C].sort((x, y) => Math.abs(A[x] - v) - Math.abs(A[y] - v))[0]; if (i != null && !out.includes(i)) out.push(i); }
    return [...out.sort((x, y) => A[x] - A[y]), b];
  },
  expeLancer(r, prof, guide = null) {
    const p = this.polities[this.player], c = this.expeCibles().find((x) => x.r === r), no = (reason) => ({ ok: false, reason }); if (!c || !PROFILS[prof]) return no('Destination inconnue'); if (this.expes().length >= EXPE.max) return no(`${EXPE.max} expéditions au plus à la fois`); if (this.expes().some((x) => x.r === r)) return no('Une expédition y va déjà'); if (guide && !c.guides.includes(guide)) guide = null;
    const or = this.expeOr(c, guide); if (p.gold < or) return no(`Or insuffisant (${or})`); p.gold -= or; this.expes().push({ id: this.newId('x'), r, nom: c.nom, mode: c.mode, path: c.path, k: 0, left: c.mode === 'mer' ? EXPE.mer : EXPE.terre, prof, guide, h: EXPE.hommes, caisse: 0, plantes: [], ev: null, vus: [], log: [], t: this.t }); this.emit(false); return { ok: true, or, mois: c.mois };
  },
  expeOr(c, guide) { return Math.round(c.or * (guide ? 0.75 : 1) / 10) * 10; },
  /** Le choix qui attend, prêt à afficher. */
  expeEv(x) { const e = x.ev && E.find((q) => q[0] === x.ev.k); if (!e) return null; const s = this.sites[x.ev.i], f = (t) => t.replaceAll('{v}', s.name).replaceAll('{q}', s.owner ? this.polityName(s.owner) : 'Le chef du lieu'); return { titre: f(e[2]), text: f(e[3]), choix: e[4].map((c) => c[0]), i: s.index }; },
  expeChoix(id, k) {
    const x = this.expes().find((q) => q.id === id), e = x?.ev && E.find((q) => q[0] === x.ev.k), c = e?.[4][k]; if (!c) return { ok: false, reason: 'Le moment est passé' }; const p = this.polities[this.player], s = this.sites[x.ev.i]; if ((c[1].e || 0) < 0 && p.gold < -c[1].e) return { ok: false, reason: `Or insuffisant (${-c[1].e})` };
    const reussi = c[2] == null || this.rand() < Math.min(0.95, c[2] + (x.guide ? 0.15 : 0) + (x.prof === 'soldats' ? 0.15 : 0)), F = reussi ? c[1] : c[3] || {}, dit = this.expeEffet(x, F, s); x.log.push({ t: this.t, i: s.index, x: `${c[0].replace(/ \(.*\)/, '')} : ${c[2] != null && !reussi ? 'raté' : dit || 'sans encombre'}` }); x.ev = null; if (x.h <= 0) this.expePerdue(x); this.recompute(); this.emit(false); return { ok: true, reussi, dit };
  },
  expeEffet(x, F, s) {
    const p = this.polities[this.player], T = [], dur = x.prof === 'soldats' ? 0.6 : 1; if (F.e) { p.gold += F.e; T.push(`${F.e > 0 ? '+' : '−'}${Math.abs(F.e)} or`); } if (F.h) { const h = Math.round(F.h * dur); x.h += h; if (h) T.push(`${-h} morts ou malades`); } if (F.m) { x.left = Math.max(1, x.left + F.m); T.push(`${F.m > 0 ? '+' : '−'}${Math.abs(F.m)} mois`); }
    if (F.r && s.owner && s.owner !== this.player) { const r = this.pair(this.player, s.owner); r.rel = clamp(r.rel + F.r * (x.prof === 'soldats' && F.r > 0 ? 1.3 : 1), -100, 100); T.push(`relation ${F.r > 0 ? '+' : '−'}${Math.abs(F.r)}`); } if (F.s) { this.expeSavoir(F.s * (x.prof === 'savants' ? 1.6 : 1)); T.push('du savoir'); }
    if (F.k) { this.expeVoir(s, 0, true); T.push('des cartes'); } if (F.v) this.expeVoir(s, EXPE.vue * 1.6); if (F.p) { const n = this.expePlante(x, s.region); T.push(n ? n[0].toLowerCase() + n.slice(1) : 'rien de neuf'); } if (F.c) { x.deb = (x.deb || 0) + 1; T.push('un débouché'); } return T.join(', ');
  },
  expeSavoir(n) { const c = this.sites[this.capitalOf(this.player)]; if (c) c.techPts = (c.techPts || 0) + Math.round(n); },
  /** Une plante de la région, rapportée avec l'expédition. */
  expePlante(x, region) { const nom = this.regions[region]?.name, p = this.polities[this.player], k = Object.keys(PLANTES).find((q) => PLANTES[q][2].includes(nom) && !(p.plantes || []).includes(q) && !x.plantes.includes(q)); if (!k) return null; x.plantes.push(k); return PLANTES[k][0]; },
  /** Découvre les lieux autour (ou toute la province). */
  expeVoir(s, km, province = false) { for (const o of this.sites) if (!this.vis[o.index] && (province ? o.region === s.region : Math.hypot(o.x - s.x, o.y - s.y) * KM <= km)) { this.vis[o.index] = 1; this.known[o.index] = { owner: o.owner, building: o.building, turn: this.t }; } if (province && s.region != null) this.knownReg.add(s.region); this.fogVer = (this.fogVer || 0) + 1; },
  expePerdue(x) { const p = this.polities[this.player]; p.expes = this.expes().filter((q) => q !== x); (this.pendingNotes ||= []).push({ type: 'unrest', text: `L’expédition vers ${x.nom} est perdue : personne n’est revenu` }); },
  expeRappeler(id) { const p = this.polities[this.player], n = this.expes().length; p.expes = this.expes().filter((x) => x.id !== id); this.emit(false); return p.expes.length < n; },
  expeMois(notes) {
    for (const x of [...this.expes()]) {
      if (x.ev) { if (this.t - x.ev.t < 2) continue; const e = E.find((q) => q[0] === x.ev.k), k = e[4].length - 1; this.pendingNotes = notes; this.expeChoix(x.id, k); if (!this.expes().includes(x)) continue; }   // sans ordre, on prend le parti le plus simple
      if (--x.left > 0) continue; const s = this.sites[x.path[x.k]], fin = x.k === x.path.length - 1; this.expeVoir(s, EXPE.vue); if (s.owner && s.owner !== this.player) { const r = this.pair(this.player, s.owner); r.contact = 1; if (!r.war) r.rel = clamp(r.rel + 2, -100, 100); }
      if (fin) { this.expeFin(x, s, notes); continue; }
      x.k++; x.left = x.mode === 'mer' ? EXPE.mer : EXPE.terre; const h = Math.round((2 + this.rand() * 6) * (x.guide ? 0.5 : 1) * (x.prof === 'soldats' ? 0.6 : 1)); x.h -= h; if (x.h <= 0) { this.expePerdue(x); continue; }
      const C = E.filter((e) => !x.vus.includes(e[0]) && (e[1] === '' || e[1] === x.mode || (e[1] === 'cour' && s.owner && s.owner !== this.player && !this.atWar(s.owner, this.player)))), e = C[Math.floor(this.rand() * C.length)]; if (e) { x.vus.push(e[0]); x.ev = { k: e[0], i: s.index, t: this.t }; notes.push({ type: 'diplo', p: [this.player], text: `Expédition vers ${x.nom}, étape de ${s.name} : on attend vos ordres (Monde, Explorer)` }); }
    }
  },
  /** Retour : la province est connue, et l'on compte ce qu'on rapporte. */
  expeFin(x, s, notes) {
    const p = this.polities[this.player], T = ['la carte de la province']; this.expeVoir(s, 0, true); if (x.prof === 'savants' || this.rand() < 0.35) this.expePlante(x, s.region); if (x.prof === 'marchands' || this.rand() < 0.3) x.deb = (x.deb || 0) + 1; let or = x.prof === 'marchands' ? 200 + 60 * x.path.length : 60; if (x.prof === 'savants') { this.expeSavoir(80 + 25 * x.path.length); T.push('des observations pour vos écoles'); }
    p.gold += or; T.push(`${or} or`); for (const k of x.plantes) { (p.plantes ||= []).push(k); T.push(PLANTES[k][0][0].toLowerCase() + PLANTES[k][0].slice(1)); } if (x.deb) { p.debouches = Math.min(6, (p.debouches || 0) + x.deb); T.push('de nouveaux débouchés pour vos marchands'); }
    const Q = new Set(this.sites.filter((o) => o.region === x.r && o.owner && o.owner !== this.player).map((o) => o.owner)); for (const q of Q) { const r = this.pair(this.player, q); r.contact = 1; if (!r.war) r.rel = clamp(r.rel + (x.prof === 'soldats' ? 9 : 6), -100, 100); } if (Q.size) T.push(`la porte ouverte chez ${[...Q].slice(0, 3).map((q) => this.polityName(q)).join(', ')}`);
    p.rep = clamp(p.rep + 1, 0, 100); p.expeN = (p.expeN || 0) + 1; p.expes = this.expes().filter((q) => q !== x); (p.expeLog ||= []).unshift({ t: this.t, nom: x.nom, i: s.index, T }); p.expeLog.length = Math.min(p.expeLog.length, 12); notes.push({ type: 'tech', site: s.index, text: `L’expédition rentre de ${x.nom} avec ${T.join(', ')}` }); this._lr = null;
  },
  /** Avantages durables : plantes acclimatées et débouchés. */
  expeNat(pid) { const p = this.polities[pid], o = {}; for (const k of p.plantes || []) for (const [a, v] of Object.entries(PLANTES[k]?.[1] || {})) o[a] = (o[a] || 0) + v; if (p.debouches) o.trade = (o.trade || 0) + 1.5 * p.debouches; return o; },
};
