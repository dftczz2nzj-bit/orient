// Les éclaireurs : on les envoie dans une sous-région (« au nord de Gondar »), ils reviennent avec deux ou trois emplacements, jamais tout à fait les mêmes, chacun avec ses avantages et ses défauts. On choisit, ou on laisse.
import { RESOURCES } from '../data/resources.js';
import { isLandAt } from '../terrain.js';

export const ECL = { or: 40, mois: 2, rayon: 50, garde: 24, ecart: 14, equipes: 6 };
export const QUETES = { vivres: ['Nourrir', 'de bonnes terres, arrosées si possible'], vendre: ['Vendre', 'ce qui se paie cher dans la province'], mines: ['Fouiller', 'des indices de minerai'], port: ['Eau', 'une rive ou une côte'] };
/** Ce que les éclaireurs trouvent sur place. or, mois, risque : effet sur le chantier ; pop : habitants dès le départ ; chemin : la route ne coûte rien. */
export const TRAITS = {
  accueil: { court: 'habitants accueillants', nom: 'Des habitants accueillants', text: '120 habitants de plus, un quart moins cher', or: 0.75, pop: 120, risque: -10 },
  mefiants: { court: 'habitants méfiants', nom: 'Un pays peuplé mais méfiant', text: '250 habitants de plus, mais 12 % de risque d’échec en plus', or: 1, pop: 250, risque: 12, mois: 1 },
  bois: { court: 'bois et pierre', nom: 'Bois et pierre sur place', text: 'un cinquième moins cher, un mois de moins', or: 0.8, mois: -1 },
  sentier: { court: 'ancien sentier', nom: 'Un ancien sentier y mène', text: 'le chemin ne coûte rien', or: 1, chemin: 1 },
  marais: { court: 'marais', nom: 'Des marais à assécher', text: 'un tiers plus cher, deux mois de plus', or: 1.33, mois: 2 },
  paillettes: { court: 'traces de minerai', nom: 'Des paillettes dans les torrents', text: 'il y a un gisement, reste à le trouver', or: 1, filon: 1 },
};
const DIRS = [['au nord', 1, 0], ['à l’est', 0, 1], ['au sud', -1, 0], ['à l’ouest', 0, -1]];
const km = (a, b) => { const R = Math.PI / 180, x = (b.lon - a.lon) * R * Math.cos((a.lat + b.lat) * R / 2), y = (b.lat - a.lat) * R; return 6371 * Math.hypot(x, y); };
const loin = (p, k, a) => ({ lat: p.lat + k * Math.sin(a) / 111, lon: p.lon + k * Math.cos(a) / (111 * Math.cos(p.lat * Math.PI / 180)) });
const de = (n) => (/^[AEIOUYÉÈÊÂÎÔH]/i.test(n) ? `d’${n}` : /^Le /.test(n) ? `du ${n.slice(3)}` : `de ${n}`);

export const eclaireurs = {
  eclsDe(pid = this.player) { return this.polities[pid]?.ecl || []; },
  /** « au nord de Gondar » : le nom d'un coin de pays, d'après votre ville la plus proche. */
  coinNom(lat, lon, pid = this.player) {
    const p = { lat, lon }, m = this.sites.reduce((b, s) => (s.owner === pid && s.kind === 'ville' && (!b || km(s, p) < km(b, p)) ? s : b), null); if (!m) return 'en pays inconnu'; const dy = lat - m.lat, dx = (lon - m.lon) * Math.cos(lat * Math.PI / 180);
    return km(m, p) < 18 ? `autour ${de(m.name)}` : `${DIRS[Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 0 : 2) : dx > 0 ? 1 : 3][0]} ${de(m.name)}`;
  },
  /** Les sous-régions d'une province où il reste de la place, les plus prometteuses d'abord : { lat, lon, nom, libre, sol, eau, rude }. */
  coins(region, pid = this.player, max = 12) {
    const c = `${this.t}|${this._ov}|${this.sites.length}|${region}|${pid}`; if (this._coins?.c === c) return this._coins.L; const L = [], V = this.sites.filter((s) => s.owner === pid && s.kind === 'ville' && s.region === region && !s.siege).sort((a, b) => a.tier - b.tier || b.pop - a.pop).slice(0, 10);
    for (const s of V) for (const [n, dy, dx] of DIRS) {
      const o = loin(s, 48, Math.atan2(dy, dx)); if (L.some((x) => km(x, o) < 45)) continue; let libre = 0, sol = 0, eau = 0, rude = 0; const cul = {};
      for (let q = 0; q < 6; q++) { const u = q ? loin(o, 26, q * 1.2566) : o, t = this.terreLibre(u.lat, u.lon, pid); if (t.non) continue; libre++; sol += this.fertilite(t); if (t._riv || t.cote) eau++; if (this.isRough(t)) rude++; for (const r of this.cultures(t)) if (!RESOURCES[r].food) cul[r] = (cul[r] || 0) + this.prixDe(t.region, r); }
      if (libre) L.push({ lat: Math.round(o.lat * 1000) / 1000, lon: Math.round(o.lon * 1000) / 1000, nom: `${n} ${de(s.name)}`, libre: libre / 6, sol: sol / libre, eau: eau / libre, rude: rude / libre, cul: Object.entries(cul).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]) });
    }
    L.sort((a, b) => b.libre * (b.sol + b.eau) - a.libre * (a.sol + a.eau)); L.length = Math.min(L.length, max); this._coins = { c, L }; return L;
  },
  eclPlan(lat, lon, pid = this.player) {
    const p = this.polities[pid], P = { cost: ECL.or, mois: ECL.mois, nom: this.coinNom(lat, lon, pid) }, no = (reason) => ({ ...P, ok: false, reason }); if (this.regle < 2) return no('Possible seulement dans une partie commencée avec les nouvelles règles');
    if (!isLandAt(lat, lon)) return no('C’est la mer'); const L = this.eclsDe(pid); if (L.filter((e) => e.left > 0).length >= ECL.equipes) return no(`${ECL.equipes} équipes au plus à la fois`); if (L.some((e) => km(e, { lat, lon }) < 30)) return no('Des éclaireurs y sont déjà passés : voyez leur rapport');
    const s = this.sites.filter((x) => x.kind !== 'mer' && x.kind !== 'pont').reduce((a, x) => (km(x, { lat, lon }) < km(a, { lat, lon }) ? x : a)); if (s.owner !== pid) return no('Vous n’êtes pas chez vous ici'); return p.gold < P.cost ? no(`Or insuffisant (${P.cost})`) : { ...P, ok: true };
  },
  envoyerEcl(lat, lon, but = 'vivres', pid = this.player) {
    const P = this.eclPlan(lat, lon, pid); if (!P.ok) return P; const p = this.polities[pid]; p.gold -= P.cost; (p.ecl ||= []).push({ id: this.newId('e'), lat, lon, nom: P.nom, but: QUETES[but] ? but : 'vivres', left: P.mois, C: null }); this.emit(false); return P;
  },
  /** Un rapport ne sert qu'une fois : l'emplacement choisi, les autres sont abandonnés. */
  eclChoisi(lat, lon, pid = this.player) { const p = this.polities[pid]; if (p.ecl) p.ecl = p.ecl.filter((e) => !e.C?.some((c) => Math.abs(c.lat - lat) < 1e-6 && Math.abs(c.lon - lon) < 1e-6)); },
  eclRenvoyer(id, pid = this.player) { const p = this.polities[pid]; p.ecl = (p.ecl || []).filter((e) => e.id !== id); this.emit(false); },
  /** La terre d'une proposition, telle qu'on la mettrait en valeur, avec ce que les éclaireurs y ont trouvé. */
  terreEcl(lat, lon, tr = null, pid = this.player) { const s = this.terreLibre(lat, lon, pid); if (s.non || !TRAITS[tr]) return s; return { ...s, tr, route: TRAITS[tr].chemin ? { ...s.route, cost: 0 } : s.route }; },
  /** Tout ce qu'il faut pour comparer un emplacement aux autres : la meilleure culture pour ce qu'on cherche, ouverte par la couronne. */
  eclFiche(c, but = 'vivres', pid = this.player) {
    const s = this.terreEcl(c.lat, c.lon, c.tr, pid); if (s.non) return { non: s.non }; const res = this.meilleureTerre(pid, [s], { vivres: 'nourrir', vendre: 'exporter' }[but] || null)?.[1] || this.cultures(s)[0], P = but === 'mines' ? this.prospPlan(s, pid) : this.valeurPlan(s, 'etat', res, pid), R = s.route;
    return { sol: this.fertilite(s), eau: this.rivePres(c.lat, c.lon) || s._riv, cote: s.cote, rude: this.isRough(s), vente: this.cultures(s).filter((r) => !RESOURCES[r].food).sort((a, b) => this.prixDe(s.region, b) - this.prixDe(s.region, a)).slice(0, 2), km: R.km, surRoute: !R.cost && !TRAITS[c.tr]?.chemin, depart: R.nom, acces: s._am, res, cost: P.cost, mois: P.mois, risque: P.risque || 0, pop: 40 + (TRAITS[c.tr]?.pop || 0), tr: c.tr };
  },
  traitPlan(s, P) { const T = TRAITS[s?.tr]; if (!T) return P; const r = s.route?.cost || 0; P.cost = Math.round((P.cost - r) * T.or / 10) * 10 + r; P.mois = Math.max(1, P.mois + (T.mois || 0)); if (P.risque != null) P.risque = Math.max(0, Math.min(70, P.risque + (T.risque || 0))); return P; },
  eclTrouver(e, pid = this.player) {
    const L = []; const B = this.rivages(e, ECL.rayon); for (let k = 0; k < B.length + 60 && L.length < B.length + 20; k++) {   // les rives d'abord, puis au hasard
      const q = B[k] || loin(e, ECL.rayon * Math.sqrt(this.rand()), this.rand() * 6.283), lat = Math.round(q.lat * 1000) / 1000, lon = Math.round(q.lon * 1000) / 1000, s = this.terreLibre(lat, lon, pid); if (s.non) continue;
      const f = this.fertilite(s), riv = this.rivePres(lat, lon) ? 1 : 0, eau = riv || s.cote ? 1 : 0, C = this.cultures(s).filter((r) => !RESOURCES[r].food), prix = C.length ? Math.max(...C.map((r) => this.prixDe(s.region, r))) : 0, filon = !this.gisementLibre(s).vide;
      L.push({ lat, lon, f, eau, filon, v: { vivres: f + eau, vendre: prix * 1.6 + f * 0.4, mines: (filon ? 2.2 : 0) + (this.isRough(s) ? 0.6 : 0), port: eau * 1.8 + f * 0.3 }[e.but] + riv * (e.but === 'mines' ? 1.5 : 3) + this.rand() * 1.3 });
    }
    const R = [], pris = new Set(); for (const c of L.sort((a, b) => b.v - a.v)) {
      if (R.length >= 3) break; if (R.some((x) => km(x, c) < ECL.ecart)) continue; const T = Object.keys(TRAITS).filter((t) => !pris.has(t) && (t === 'paillettes' ? c.filon : t === 'marais' ? c.f >= 3 : true)); let tr = null; if (c.filon && e.but === 'mines' && this.rand() < 0.75) tr = 'paillettes'; else if (this.rand() < 0.8) tr = T[Math.floor(this.rand() * T.length)]; if (tr && tr !== 'paillettes') pris.add(tr); R.push({ lat: c.lat, lon: c.lon, tr });
    } return R;
  },
  eclMois(notes) {
    const p = this.polities[this.player]; if (!p?.ecl?.length) return;
    for (const e of [...p.ecl]) {
      if (e.left > 0) { if (--e.left > 0) continue; e.C = this.eclTrouver(e); e.t = this.t; if (e.C.length) notes.push({ type: 'build', text: `Vos éclaireurs reviennent ${e.nom.replace(/^au(tour)? /, (m) => (m === 'au ' ? 'du ' : 'des environs ')).replace(/^à l’/, 'de l’')} : ${e.C.length} emplacement${e.C.length > 1 ? 's' : ''} (Travaux, Villages)` }); else { p.ecl = p.ecl.filter((x) => x !== e); notes.push({ type: 'build', text: `Vos éclaireurs n’ont rien trouvé ${e.nom}` }); } continue; }
      e.C = e.C.filter((c) => !this.terreLibre(c.lat, c.lon).non); if (!e.C.length || this.t - e.t > ECL.garde) p.ecl = p.ecl.filter((x) => x !== e);
    }
  },
};
