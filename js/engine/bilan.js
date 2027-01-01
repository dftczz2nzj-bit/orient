// Bilan du royaume : d'où vient chaque grand chiffre, ce qui fait bouger une relation, et ce qu'il y a à régler. Lecture seule : tout vient des mêmes listes que les calculs.
import { FACT, facCult, facNom } from '../data/factions.js';
import { RESOURCES } from '../data/resources.js';
import { MARKETS } from '../data/marches.js';
import { TIE_REL } from './sympathies.js';

export const bilan = {
  /** Moyenne d'une liste de raisons sur plusieurs lieux ou personnes, pondérée. L : [[poids, [[raison, points]…]]…]. */
  meanParts(L) { const o = {}; let t = 0; for (const [w, P] of L) { t += w; for (const [n, v] of P) o[n] = (o[n] || 0) + v * w; } return Object.entries(o).map(([n, v]) => [n, v / (t || 1)]).filter(([, v]) => Math.abs(v) >= 0.15).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])); },
  /** Contentement, prospérité et loyauté moyens du royaume : { v valeur, parts raisons }. */
  realmWhy(pid = this.player) {
    const S = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont'), V = S.filter((s) => s.qs), P = S.reduce((a, s) => a + s.pop, 0) || 1, PV = V.reduce((a, s) => a + s.pop, 0) || 1, C = this.courtOf(pid), X = this.courtCtx(pid);
    return {
      content: { v: S.reduce((a, s) => a + s.content * s.pop, 0) / P, parts: this.meanParts(S.map((s) => [s.pop, this.moodParts(s)])) },
      pros: { v: V.reduce((a, s) => a + this.cityPros(s) * s.pop, 0) / PV, parts: this.meanParts(V.map((s) => { const o = [...this.prosParts(s)]; for (const q of s.qs) for (const [n, v] of this.quarterParts(s, q)) o.push([n, v * q.n]); return [s.pop, o]; })) },
      loy: { v: C.reduce((a, x) => a + x.loy, 0) / (C.length || 1), parts: this.meanParts(C.map((x) => [1, this.loyParts(x, X)])) },
    };
  },
  /** Ce qui fait bouger la relation avec q chaque mois : [raison, points]. */
  relParts(q, pid = this.player) {
    const p = this.pair(pid, q), L = [], add = (n, v) => { if (Math.abs(v) >= 0.02) L.push([n, v]); }; if (p.war) return [['Guerre', -0.5]]; add('Le temps efface tout', -p.rel * 0.01); add('Coopération', p.coop ? 0.2 : 0); add('Alliance', p.alliance ? 0.3 : 0); add('Mariage dynastique', p.marriage ? 0.1 : 0); add('Ambassades', p.emb ? 0.04 * Object.keys(p.emb).length : 0);
    for (const [a, b, n] of [[pid, q, 'Votre ambassadeur'], [q, pid, 'Son ambassadeur']]) { const x = this.ambassador(a, b); if (!x) continue; const T = this.envTie(x), l = this.envLv(x), s = this.styleOf(x); if (T?.k === 'dom' && p.rel < 75) add(`${n}, proche de la faction au pouvoir`, TIE_REL + 0.04 * l); add(`${n}, ${s}`, s === 'charmeur' ? 0.12 * l : s === 'intrigant' ? -0.1 : 0); }
    const d = this.chargeForce(pid, this.holderOf(pid, 'diplomatie'), 'diplomatie'); if (d && p.rel < 60 && this.hasEmb(pid, q)) add('Votre ministre', 0.25 * d); let n = 0; for (const [a, b] of [[pid, q], [q, pid]]) for (const r of this.routesOf(a)) if (!r.stop && !r.mk && this.sites[r.b].owner === b) n++; add('Marchands entre vous', 0.08 * n); const law = this.polities[pid].law || {}; if (this.neighborsOf(pid).includes(q)) for (const c in law) if (this.cultOf(q) === c) add('Statut des siens chez vous', law[c] === 'lourd' ? -0.4 : 0.12);
    if (p.chauth) add('Chauth', -0.1); return L.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  },
  /** Ce qui attend une décision, du plus pressant au plus utile : { t texte, s détail, act, d données, bad }. */
  todo(pid = this.player) {
    const L = [], p = this.polities[pid], S = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont'), add = (t, s, act, d = {}, bad = 0) => L.push({ t, s, act, d, bad }), pl = (n, a, b = a + 's') => `${n} ${n > 1 ? b : a}`;
    const hot = S.filter((s) => s.content < 30).sort((a, b) => a.content - b.content); if (hot.length) add(pl(hot.length, 'lieu mécontent', 'lieux mécontents'), `le pire : ${hot[0].name}, ${Math.round(hot[0].content)}`, 'goSite', { i: hot[0].index }, 1);
    const hun = S.filter((s) => s.food < 0); if (hun.length) add(pl(hun.length, 'lieu en famine', 'lieux en famine'), hun.slice(0, 3).map((s) => s.name).join(', '), 'goSite', { i: hun[0].index }, 1); if (p.net + this.metroSub(pid) < 0) add('Vous perdez de l’or chaque mois', 'voyez le détail des dépenses', 'tab', { t: 'eco' }, 1);
    if (pid === this.player) { const V = new Set(); for (const [a, e, P] of this.guerresAmies(pid)) { const r = this.pair(pid, a); if (!P.ok || !(r.alliance || r.lord) || V.has(a)) continue; V.add(a); add(`${this.polityName(a)}, votre ${r.alliance ? 'allié' : 'protégé'}, est en guerre`, `contre ${this.polityName(e)} : vous pouvez le rejoindre`, 'diploWith', { p: a }); } }
    for (const f of new Set(this.courtOf(pid).map((x) => x.fam))) { const m = this.facMood(pid, f), w = this.streetOf(pid)[f] || 0; if (m < 42) add(`${facNom(f, pid)} : la faction gronde`, `loyauté ${Math.round(m)}, ${Math.round(100 * w)} % du peuple la suit`, 'tab', { t: 'factions' }, 1); }
    const free = this.chargesOf(pid).filter((c) => !c.who && !c.dev); if (free.length) add(pl(free.length, 'grande charge vacante', 'grandes charges vacantes'), free.map((c) => c.name.toLowerCase()).join(', '), 'tab', { t: 'factions' });
    const R = new Set(S.map((s) => s.region)), ng = [...R].filter((r) => !p.gov[r]?.gov).length, id = this.idleOf(pid).filter((x) => !x.stu); if (ng) add(pl(ng, 'province sans gouverneur', 'provinces sans gouverneur'), id.length ? `${pl(id.length, 'personne')} sans poste à la cour` : 'personne de libre à la cour', 'openGovs', {}); else if (id.length) add(`${pl(id.length, 'personne')} sans poste`, 'un poste, une école ou une mission', 'tab', { t: 'gens' });
    const E = this.embList(pid).filter((e) => !this.ambassador(pid, e.q)).length; if (E) add(pl(E, 'ambassade sans ambassadeur', 'ambassades sans ambassadeur'), '', 'tab', { t: 'gens' });
    const J = this.jamPlan(pid).L.length; if (J) add(pl(J, 'route encombrée', 'routes encombrées'), 'marchands et convois y perdent du temps', 'tab', { t: 'voies' }); { const B = this.buildables(pid); if (B.total) add(pl(B.total, 'construction possible', 'constructions possibles'), [[B.neuf.reduce((a, x) => a + x.n, 0), 'bâtiment'], [B.port.length, 'port'], [B.mur.length, 'enceinte'], [B.pont.length, 'pont à fortifier', 'ponts à fortifier'], [B.col.length, 'colonie'], [B.mon.length ? 1 : 0, 'monument'], [B.pal.length ? 1 : 0, 'bâtiment au palais']].filter((x) => x[0]).map((x) => pl(...x)).join(', '), 'tab', { t: 'libres' }); }
    const max = this.tradeMax(pid), n = this.routesOf(pid).length; if (this.regle < 2 && n < max) add(pl(max - n, 'route marchande à ouvrir', 'routes marchandes à ouvrir'), 'voyez les meilleurs débouchés', 'tab', { t: 'commerce' });
    if (pid === this.player && (p.gold < 0 || p.net < 0) && !this.savoirDeal(pid)) add('Coup dur aux finances', 'emprunt ou, en dernier recours, vente de votre recherche', 'tab', { t: 'tresor' }, 1); return L;
  },
};
