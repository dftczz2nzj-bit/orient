// La vue logistique : une carte simplifiée, colorée selon le temps qu'il faut depuis un point, tous les chemins possibles, et les ouvrages qui rapprocheraient le plus.
import { MONTHS } from './engine/util.js';
import { formeCanal } from './canaux_trait.js';
import { pointsNeufs } from './traces.js';
import { openCarte, epingle } from './carte.js';
import { scene } from './carte_detail.js';
import { ARMES } from './engine/logistique.js';
import { ROAD } from './engine/routes.js';
import { importance } from './frontieres.js';
import { pointsRoute, pointsAVenir } from './traces.js';
import { project, unproject } from './geo.js';
import { KM } from './engine/util.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n0 = (v) => Math.round(v).toLocaleString('fr-FR'), pl = (n, w) => `${n0(n)} ${w}${n > 1 ? 's' : ''}`, vir = (v) => String(v).replace('.', ',');
/** « 12 jours », « 2,4 mois ». */
export const tempsDe = (t) => (!(t < Infinity) ? 'hors d’atteinte' : t < 0.017 ? 'sur place' : t < 0.95 ? pl(Math.max(1, Math.round(t * 30)), 'jour') : `${vir(Math.round(t * 10) / 10)} mois`);
const bref = (t) => (!(t < Infinity) ? '✕' : t < 0.95 ? `${Math.max(1, Math.round(t * 30))} j` : `${vir(t < 9.95 ? Math.round(t * 10) / 10 : Math.round(t))} m`);
// du plus proche au plus loin ; mêmes teintes dans la légende
const TEINTES = [[31, 120, 110], [104, 168, 120], [196, 208, 112], [243, 200, 88], [238, 146, 72], [208, 80, 68], [122, 40, 64]], HORS = [140, 134, 126], AUTRUI = [226, 216, 190];
const PALIERS = [[0.25, 0.5, 1, 1.5, 2, 3], [0.5, 1, 2, 3, 4, 6], [1, 2, 4, 6, 9, 12]];

export const LOGI_UI = {
  openLogi(depart = null, arme = 'inf', projet = null) {
    const g = this.g, me = g.player, S = g.sites, n = S.length; g.refreshNat?.();
    const A = this.logi = { de: [depart ?? g.capitalOf(me)], arme, eau: true, mer: true, mois: null, vers: null, idees: null, vue: null, gp: null, pv: null, apres: false, tr: null, ed: null }; let C = scene(g), M = null, B = null, P = PALIERS[0], quais = [];
    const o = () => ({ arme: A.arme, eau: A.eau, mer: A.mer, mois: A.mois });
    const mar = () => A.arme === 'mar', lances = () => (g.projets_ || []).filter((p) => !p.genre && p.tr.some((t) => t.on)), aussi = () => { const k = lances().length; return k ? ` ${k > 1 ? `Vos ${k} projets lancés comptent` : 'Votre projet lancé compte'} déjà comme ${k > 1 ? 'achevés' : 'achevé'} : les gains sont ce qui s’y ajoute.` : ''; }, cleP = () => `${A.arme}|${A.de}`, idees = () => g.avecOuvrages([], o(), () => (mar() ? g.logiAttraits() : g.logiIdees(A.de, o()))); let flux = null, carte = null, ech = 30;
    /** L'étude prend un instant : on le dit, puis on affiche. */
    const etudier = () => { A.idees = 'calcul'; A.vue = null; setTimeout(() => { if (this.logi !== A || A.idees !== 'calcul') return; A.idees = idees(); for (const i of A.idees) if (i.sorte === 'cite') poser(i, i.q.lat, i.q.lon); carte?.redraw(); }, 60); };
    /** Les grands projets : l'étude est longue, on la mène par petits morceaux pour que l'écran reste vivant. */
    const chercher = (neuf = false) => {
      A.idees = A.vue = A.vers = null; const cle = cleP(), L = !neuf && g.propositionsDe(cle); if (L) { A.gp = L; return; } A.gp = { av: 0 };
      const G = g.chercherProjets(A.de, o()), moi = A.gp, pas = () => {
        if (this.logi !== A || A.gp !== moi) return; const t = performance.now(); let q; do q = G.next(); while (!q.done && performance.now() - t < 45);
        if (q.done) { A.gp = g.garderPropositions(cle, q.value); carte?.redraw(); return; } moi.av = q.value; const b = $('gpAv'); if (b) b.style.width = `${Math.round(100 * moi.av)}%`; setTimeout(pas, 4);
      }; setTimeout(pas, 60);
    };
    /** Regarde un projet : où il passe, et les temps de trajet une fois tout achevé. */
    const eaux = (w) => { if (w.eaux) return w; if (w.k === 'fleuve') { const B = g.fleuvePlan(w.q.nom, w.q.vers ?? null).brins; return B ? { ...w, eaux: { brins: B } } : null; } if (w.k === 'lit') { const P = g.litPlan(w.q.i, w.q.j); return P.pts ? { ...w, eaux: { nom: P.nom, pts: P.pts } } : null; } return w; };
    const montrer = (p, k = null, cadre = true) => {
      A.pv = p; A.tr = k; A.apres = !!p; if (!p) return; const L = p.L.map(eaux).filter(Boolean); if (!p.M) { p.M = g.avecOuvrages(L, o(), (plus) => g.logiDe(A.de, o(), plus)); p.B = g.logiBilan(p.M); }
      p.traits = L.filter((w) => !['cite', 'lot', 'niv', 'fort'].includes(w.k)).flatMap((w) => (w.k === 'fleuve' ? g.tracesCanal({ brins: w.eaux.brins }) : w.k === 'lit' ? [g.traceCanal({ a: w.q.i, b: w.q.j, pts: w.eaux.pts })] : w.k === 'voie' ? ((N) => w.q.L.map((x) => Object.assign((([a, b]) => C.routes.find((q) => (q.r.a === a && q.r.b === b) || (q.r.a === b && q.r.b === a))?.pts || pointsNeufs(g.lieuP(a), g.lieuP(b)))(x).slice(), { neuf: N.has(x) })))(new Set(g.tronconsNeufs(w.q))) : [w.ligne || w.vue.map((i) => [S[i].x, S[i].y])]).map((T) => ({ T, k: w.k, tr: w.tr, neuf: T.neuf })));
      if (cadre) cadrerPv(); cumuler(p);
    };
    /** L'effet cumulé, tronçon après tronçon : ce que gagne chacun une fois les précédents faits. Calculé en douceur, un tronçon à la fois. */
    const cumuler = (p) => {
      if (p.vers != null || !p.tr.length || (p.id && p.tr.some((t) => t.on)) || p.tr[p.tr.length - 1].cum != null) return; const L = p.L.map(eaux).filter(Boolean), H = g.poles(A.de), O = o(); let k = 0, av = p.avant;
      const pas = () => { if (this.logi !== A || A.pv !== p) return; const t = p.tr[k], v = g.mesurer(L.filter((w) => w.tr <= k), H, O); t.g = av - v; t.cum = v; av = v; if (++k < p.tr.length) setTimeout(pas, 10); else carte?.redraw(); }; setTimeout(pas, 200);
    };
    const cumulT = (p, t) => (t.cum == null || p.tr.length < 2 ? '' : ` · cumul −${Math.max(0, Math.round(100 * (1 - t.cum / p.avant)))} %`);
    // ---------- dessiner son propre projet ----------
    const OUTILS = { canal: ['Canal', 'Touchez le départ, puis l’arrivée : une ville, une ferme, une mine, un pont… ou un fleuve où naîtra une cité.'], fleuve: ['Fleuve', 'Touchez un cours d’eau clair : il devient navigable jusque-là.'], cite: ['Cité', 'Touchez un fleuve navigable ou un lac.'], route: ['Route', 'Touchez deux de vos lieux, ponts compris, ou un embarcadère ou une cité prévus : la route les attendra.'], quai: ['Embarcadère', 'Touchez un fleuve navigable, ou que ce projet rend navigable : au croisement d’une route, dans un de vos lieux ou sur la rive nue.'], halage: ['Halage', 'Touchez un fleuve ou un canal : ses embarcadères passent au meilleur niveau.'] };
    const dessiner = (p = null) => {
      const L = p ? g.demonter({ ...p, L: p.L.map(eaux).filter(Boolean) }) : []; A.idees = A.vue = A.vers = null; A.tr = null; A.ed = { L, out: 'canal', deb: null, hist: [], nom: p ? p.nom : null, H: g.poles(A.de), id: p?.id || null, dit: '' }; A.ed.base = g.mesurer([], A.ed.H, o()); rebatir(); if (L.length) cadrerPv();
    };
    /** Recalcule tout après un changement : temps de trajet d'abord, marchands dans la foulée. */
    const rebatir = () => {
      const E = A.ed, p = g.monterProjet(E.L, E.nom); if (p.perdus.size) { E.L = E.L.filter((w) => !p.perdus.has(w.lot)); this.toast(`Retiré aussi : ${[...p.perdus].length > 1 ? 'des ouvrages qui en dépendaient' : 'l’ouvrage qui en dépendait'}`, 2600); }
      p.avant = E.base; p.apres = E.L.length ? g.mesurer(E.L, E.H, o()) : E.base; p.or = null; A.ed.p = p; if (A.tr != null && A.tr >= p.tr.length) A.tr = null;
      if (p.L.length) montrer(p, null, false); else { A.pv = p; p.M = M; p.B = B; p.traits = []; A.apres = true; } g.brouillon = p.L.length ? { nom: E.nom, tr: p.tr.map(({ nom, sorte, g: x }) => ({ nom, sorte, g: x })), L: p.L.map(({ eaux: _, ...w }) => w) } : null;
      setTimeout(() => { if (A.ed?.p !== p || !p.L.length) return; p.or = g.gainMarchand(p.L); carte?.redraw(); }, 120);
    };
    const garder = () => { A.ed.hist.push([...A.ed.L]); if (A.ed.hist.length > 30) A.ed.hist.shift(); };
    const ajouter = (w) => { const E = A.ed, av = E.p.apres; garder(); const P = g.composer(w, E.L, o()); E.L = [...E.L, ...P]; rebatir(); const x = av - E.p.apres; P[0].lot.g = x; const t = E.p.tr.find((q) => q.lot === P[0].lot.id); if (t) t.g = x; E.dit = !t ? '' : `${t.nom}, en plus du reste : ${x >= 0.017 ? `−${tempsDe(x)} en moyenne` : 'presque rien de gagné'}, ${n0(P.reduce((q, z) => q + z.cost, 0))} or`; };
    const tracer = (x, y) => {
      const E = A.ed, [lat, lon] = unproject(x, y), r = 26 / ech * KM, non = (why) => { this.toast(why, 2800); };
      if (E.out === 'canal' || E.out === 'route') {
        const z = E.out === 'canal' ? g.boutTrace(lat, lon, E.L, o(), r) : g.boutTrace(lat, lon, E.L, o(), r, me, true); if (z.why) return non(z.why);
        if (E.deb == null) { E.deb = z.e; return; } if (JSON.stringify(E.deb) === JSON.stringify(z.e)) { E.deb = null; return; }
        const w = g.ouvrageTrace(E.out, E.deb, z.e, E.L, { ...o(), to: E.to || 4, rl: E.rl ?? 3 }, r); if (w.why) return non(w.why); ajouter(w.w); E.deb = z.e; return;   // on enchaîne depuis l'arrivée
      }
      const w = g.ouvrageTrace(E.out, { lat, lon }, null, E.L, o(), r); if (w.why) return non(w.why); ajouter(w.w);
    };
    const retirer = (k) => { const E = A.ed, id = E.p.tr[k].lot; garder(); E.L = E.L.filter((w) => w.lot.id !== id); const av = E.p.apres; rebatir(); E.dit = `Retiré : ${E.p.apres - av >= 0.017 ? `+${tempsDe(E.p.apres - av)} en moyenne` : 'presque aucun effet'}`; };
    const cadrerPv = () => carte.vers(A.pv.L.filter((w) => A.tr == null || w.tr === A.tr).flatMap((w) => (w.pt ? [{ x: w.pt[0], y: w.pt[1] }] : w.vue.map((i) => S[i]))), 60);
    const MM = () => (A.pv && A.apres && A.pv.M ? A.pv.M : M);
    const calcul = () => { A.gp = A.pv = A.ed = null; M = g.logiDe(A.de, o()); B = g.logiBilan(M); const q = B.loin.length ? M.T[B.loin[Math.floor(B.loin.length * 0.1)].index] : 1; P = PALIERS.find((p) => q <= p[5] * 1.1) || PALIERS[2]; flux = null; if (A.idees) etudier(); quais = S.filter((s) => s.owner === me && g.hasQuai(s.index)).map((s) => s.index); };
    calcul(); const teinte = (t) => (!(t < Infinity) ? HORS : TEINTES[P.findIndex((p) => t <= p)] || TEINTES[6]), mien = (s) => s.owner === me && s.kind !== 'mer', btn = (k, t, on = false, cls = '') => `<button data-cact="${k}" class="${cls} ${on ? 'on' : ''}">${t}</button>`;
    const nomDe = () => (A.de.length > 1 ? 'la citadelle la plus proche' : S[A.de[0]].name);
    /** Le tracé d'un pas du trajet, en points du monde. */
    const trace = (p) => {
      const u = p.u % n, v = p.v % n; if (p.via === 1) { const r = C.routes.find((q) => (q.r.a === u && q.r.b === v) || (q.r.a === v && q.r.b === u)); if (r) return r.pts; }
      if (p.via === 2) { const x = g.riverFrom(u).get(v); if (x?.line) return [[S[u].x, S[u].y], ...x.line.map((k) => project(...g.riverNet().P[k])), [S[v].x, S[v].y]]; } return [[S[u].x, S[u].y], [S[v].x, S[v].y]];
    };
    const couche = (ctx, V) => {
      const { x: X, y: Y, e, W, H } = V; ech = e; const sx = (x) => X + x * e, sy = (y) => Y + y * e, dans = (q) => sx(q.x1) > -20 && sx(q.x0) < W + 20 && sy(q.y1) > -20 && sy(q.y0) < H + 20, ligne = (L) => { ctx.beginPath(); L.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](sx(x), sy(y))); };
      ctx.lineCap = ctx.lineJoin = 'round';
      if (A.mer) { ctx.setLineDash([5, 6]); ctx.strokeStyle = 'rgba(30,78,130,.6)'; ctx.lineWidth = 1.4; for (const r of g.roads) if (r.kind !== 'land') { ligne(pointsRoute(r, S[r.a], S[r.b])); ctx.stroke(); } ctx.setLineDash([]); }
      // routes : plus elles sont bonnes, plus elles sont larges ; halo rouge si elles sont encombrées, orange pendant les travaux
      const f = Math.min(2, 0.7 + e / 60), R = C.routes.filter(dans);
      for (const pas of [0, 1]) for (const q of R) {
        const r = g.roadAt(q.r.a, q.r.b); if (!r) continue; const w = [0.8, 1.1, 1.6, 2.3, 3.2][r.l] * f, tr = g.roadUp[Math.min(r.a, r.b) * 4096 + Math.max(r.a, r.b)]?.left, jam = g.roadUse(r).u > 1;
        ligne(q.pts); if (!pas) { ctx.lineWidth = w + (jam ? 5 : 1.8); ctx.strokeStyle = jam ? 'rgba(200,30,24,.75)' : 'rgba(255,250,232,.8)'; ctx.stroke(); } else { ctx.setLineDash(r.l === 0 ? [3, 4] : []); ctx.lineWidth = w; ctx.strokeStyle = tr ? '#c96f10' : '#38281a'; ctx.stroke(); ctx.setLineDash([]); }
      }
      // les courants marchands du monde connu, d'autant plus larges qu'ils sont riches
      if (mar()) {
        if (!flux) { const F = new Map(); for (const p of Object.values(g.polities)) if (p.alive) for (const r of p.routes || []) if (!r.stop) for (let i = 1; i < r.path.length; i++) { const u = r.path[i - 1], v = r.path[i]; if ((u < n) !== (v < n)) continue; const a = u % n, b = v % n; if (!g.isKnown(a) && !g.isKnown(b)) continue; const k = `${Math.min(a, b)}|${Math.max(a, b)}|${u < n ? 1 : 3}`, x = F.get(k) || F.set(k, { u, v, via: u < n ? (g.adj[a].some((q) => q.to === b && q.kind === 'land') ? 1 : 2) : 3, g: 0 }).get(k); x.g += r.g || 0; } flux = [...F.values()].map((x) => ({ ...x, L: trace(x) })); }
        ctx.strokeStyle = 'rgba(122,52,160,.6)'; for (const x of flux) { ligne(x.L); ctx.lineWidth = Math.min(11, 1.5 + Math.sqrt(x.g) * 0.55); ctx.stroke(); }
      }
      for (const l of g.liens || []) if (l.reste > 0) { const D = l.dep; ligne(D ? pointsNeufs(D, S[D.vers]) : pointsNeufs(S[l.a], S[l.b])); ctx.setLineDash([5, 5]); ctx.strokeStyle = '#c96f10'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.setLineDash([]); }
      // le trajet demandé, ou l'ouvrage qu'on regarde
      const fort = (L, c, neuf = false) => { ligne(L); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 5; if (neuf) { ctx.lineCap = 'butt'; ctx.setLineDash([11, 7]); } ctx.stroke(); if (neuf) { ctx.setLineDash([]); ctx.lineCap = 'round'; } };
      if (A.vers != null) for (const p of g.logiPas(M, A.vers)) if (p.u % n !== p.v % n) fort(trace(p), { 1: '#c21f1a', 2: '#1f68a6', 3: '#1f68a6' }[p.via]);
      if (A.pv) {
        const TE = { canal: '#0f6fc4', isthme: '#0f6fc4', fleuve: '#0b8f8a', lit: '#0b8f8a', voie: '#c4581a' }, sur = (k) => A.tr == null || A.tr === k; for (const pas of [0, 1]) for (const x of A.pv.traits || []) if (sur(x.tr) === !!pas) { ctx.globalAlpha = pas ? 1 : 0.4; fort(x.T, TE[x.k], x.neuf); ctx.globalAlpha = 1; }
        for (const w of A.pv.L) if ((w.k === 'lot' || w.q.Q?.length) && sur(w.tr)) for (const q of w.vue) { const x = sx(S[q].x), y = sy(S[q].y); ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#0f6fc4'; ctx.lineWidth = 3; ctx.stroke(); }
      }
      if (A.vue) {
        const i = A.vue, v = i.vue, bleu = ['canal', 'fleuve', 'cite', 'quai', 'isthme'].includes(i.sorte), c = bleu ? '#0f6fc4' : '#c21f1a', pts = (a, b) => C.routes.find((q) => (q.r.a === a && q.r.b === b) || (q.r.a === b && q.r.b === a))?.pts || (bleu ? formeCanal(g, { a, b }).T[0] : pointsNeufs(S[a], S[b]));
        if (i.fleuve) for (const L of g.tracesCanal({ brins: i.eaux.brins })) fort(L, c); else if (i.voie) for (const [a, b] of i.voie) fort(pts(a, b), c); else if (v.length > 1) fort(['route', 'canal', 'isthme'].includes(i.sorte) ? pts(v[0], v[1]) : v.map((k) => [S[k].x, S[k].y]), c);
        if (!i.pt) for (const [x, y] of v.map((k) => [S[k].x, S[k].y])) { ctx.beginPath(); ctx.arc(sx(x), sy(y), 13, 0, 7); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke(); }
      }
      // lieux : un point selon l'importance, puis le temps, puis le nom s'il reste de la place
      const pris = [], libre = (x, y, w, h) => !pris.some((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < (q[3] + h) / 2), L = [], fixes = new Set([A.vers, ...(A.de.length > 1 ? [] : A.de)]);
      for (const s of S) { if (s.kind === 'mer' || !g.isKnown(s.index) || (g.vierge(s) && !fixes.has(s.index))) continue; const x = sx(s.x), y = sy(s.y); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; const m = mien(s); if (!m && e < 14) continue; L.push({ s, x, y, m, t: s.kind === 'pont' ? 0 : importance(s) }); }
      L.sort((a, b) => (fixes.has(b.s.index) - fixes.has(a.s.index)) || (b.m - a.m) || b.t - a.t || b.s.pop - a.s.pop);
      for (const q of [...L].reverse()) { const r = q.m ? 2 + q.t * 0.9 : 1.8; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fillStyle = q.m ? '#fffaf0' : '#b9ad92'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#2a1a10'; ctx.stroke(); }
      if (A.eau) for (const i of quais) { const x = sx(S[i].x), y = sy(S[i].y); ctx.beginPath(); ctx.arc(x, y, 7.5, 0, 7); ctx.strokeStyle = '#1f68a6'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const q of L) {
        const i = q.s.index, dep = A.de.includes(i); if (!q.m || (q.t === 0 && !fixes.has(i))) continue;
        if (dep) { ctx.beginPath(); ctx.arc(q.x, q.y, A.de.length > 1 ? 6 : 9, 0, 7); ctx.fillStyle = '#c21f1a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fffaf0'; ctx.stroke(); }
        const t = dep ? '' : bref(MM().T[i]), grand = fixes.has(i); ctx.font = `700 ${grand ? 13 : 11}px system-ui, sans-serif`; const w = t ? ctx.measureText(t).width + 8 : 0, h = grand ? 18 : 15;
        if (t) { if (!libre(q.x, q.y - 13, w, h) && !grand) continue; pris.push([q.x, q.y - 13, w, h]); ctx.beginPath(); ctx.roundRect(q.x - w / 2, q.y - 13 - h / 2, w, h, 5); ctx.fillStyle = grand ? '#c21f1a' : 'rgba(255,250,240,.93)'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(42,26,16,.6)'; ctx.stroke(); ctx.fillStyle = grand ? '#fff' : '#1c120a'; ctx.fillText(t, q.x, q.y - 12.5); }
        ctx.font = `700 ${grand || dep ? 14 : 11.5}px Georgia, serif`; const wn = ctx.measureText(q.s.name).width + 4, yn = q.y + (dep ? 19 : 12); if (libre(q.x, yn, wn, 13) || (grand && (A.de.length < 2 || i === A.vers))) { pris.push([q.x, yn, wn, 13]); ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,250,238,.95)'; ctx.strokeText(q.s.name, q.x, yn); ctx.fillStyle = '#1c120a'; ctx.fillText(q.s.name, q.x, yn); }
      }
      if (A.pv) {   // les cités du projet : un point bleu, leur nom quand il y a la place
        const C2 = A.pv.L.filter((w) => w.pt && (A.tr == null || A.tr === w.tr)).map((w) => [sx(w.pt[0]), sy(w.pt[1]), w.q.nom]), mis = []; for (const [x, y] of C2) { ctx.beginPath(); ctx.arc(x, y, 7.5, 0, 7); ctx.fillStyle = '#0f6fc4'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fffaf0'; ctx.stroke(); }
        ctx.font = '700 13px Georgia, serif'; for (const [x, y, nom] of C2) { const w = ctx.measureText(nom).width + 10; if (mis.some((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < 20)) continue; mis.push([x, y, w]); ctx.beginPath(); ctx.roundRect(x - w / 2, y - 30, w, 19, 5); ctx.fillStyle = '#0f6fc4'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(nom, x, y - 20); }
        // le numéro de chaque tronçon, au milieu de son tracé
        if (A.pv.tr.length > 1) A.pv.tr.forEach((t, k) => { let L = (A.pv.traits || []).filter((x) => x.tr === k).flatMap((x) => x.T); if (!L.length) { const w = A.pv.L.find((z) => z.tr === k), s = w && S[w.vue[Math.floor(w.vue.length / 2)]]; if (s) L = [[s.x, s.y - 14 / e]]; } if (!L.length || (A.tr != null && A.tr !== k)) return; const [mx, my] = L[Math.floor(L.length / 2)], [px, py] = L[Math.max(0, Math.floor(L.length / 2) - 1)], x = sx((mx + px) / 2), y = sy((my + py) / 2); ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fillStyle = { canal: '#0f6fc4', isthme: '#0f6fc4', fleuve: '#0b8f8a', lit: '#0b8f8a', voie: '#c4581a' }[t.sorte] || '#0f6fc4'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fffaf0'; ctx.stroke(); ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(k + 1, x, y + 0.5); });
      }
      if (A.ed?.deb != null) { const q = g.lieuP(A.ed.deb), x = sx(q.x), y = sy(q.y); ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = '#d3261f'; ctx.lineWidth = 3.5; ctx.stroke(); }
      if (A.vue?.pt) { const i = A.vue; epingle(ctx, sx(i.pt[0]), sy(i.pt[1]), i.q.nom, g.cheminsNeufs(i.q.lat, i.q.lon).map((s) => pointsAVenir(i.pt, [s.x, s.y]).map(([a, b]) => [sx(a), sy(b)]))); }
    };
    const legende = () => `<div class="lg-leg">${TEINTES.map((c, i) => `<span><i style="background:rgb(${c})"></i>${i < 6 ? `${P[i] < 1 ? `${Math.round(P[i] * 30)} j` : `${vir(P[i])} m`}` : '+'}</span>`).join('')}</div>`;
    const reglages = () => `<div class="chips lg-ch">${Object.entries(ARMES).map(([k, t]) => btn(`a:${k}`, t, A.arme === k)).join('')}${btn('eau', '≈ Fleuves', A.eau)}${btn('mer', '⚓ Mer', A.mer)}${mar() ? '' : btn('mois', A.mois == null ? 'Année moyenne' : 'Ce mois-ci', A.mois != null)}</div>`;
    const pVers = () => {
      const s = S[A.vers], t = M.T[A.vers], E = g.logiEtapes(M, A.vers), som = (v) => E.filter((x) => x.via === v), dire = (v, nom) => { const L = som(v); return L.length ? `${nom} ${tempsDe(L.reduce((a, x) => a + x.t, 0))}` : ''; };
      const R = som(1).map((x) => g.roadAt(x.u, x.v)).filter(Boolean), km = R.reduce((a, r) => a + r.km, 0), Q = R.filter((r) => r.l < g.roadMax(r)), chemin = A.de.length === 1 || E.length ? [E[0]?.u, ...E.map((x) => x.v)] : [], ouvert = E.length && som(1).length ? Math.round(12 * g.openShare(chemin)) : 12, PL = Q.length ? g.ouvragePlan('route', { L: Q.map((r) => [r.a, r.b]) }) : null;
      return `<h3>${esc(s.name)} : ${tempsDe(t)}</h3><p class="small muted">${E.length ? `Depuis ${esc(S[E[0].u].name)}. ${[dire(1, 'Par la route'), dire(2, 'en barge'), dire(3, 'en mer')].filter(Boolean).join(' · ')}${km ? ` · ${n0(km)} km de route` : ''}.${ouvert < 12 ? ` Un col est fermé par la neige ${12 - ouvert} mois par an.` : ''}` : t < Infinity ? 'C’est le point de départ.' : A.mer ? 'Aucun chemin ouvert : il manque une route, un port ou un droit de passage.' : 'Aucun chemin par terre. Essayez avec la mer.'}</p><div class="btns">${btn('ici', 'Partir d’ici', false, 'primary')}${btn('gvoie', 'Grande route jusqu’ici<br><small>meilleur niveau, avec relais</small>')}${PL?.ok ? `<button data-act="fin" data-at="1" data-k="route" data-q="${esc(JSON.stringify({ L: Q.map((r) => [r.a, r.b]), nom: `Route vers ${s.name}` }))}">Monter d’un niveau<br><small>${pl(PL.n, 'tronçon')} · ${n0(PL.cost)} or</small></button>` : ''}${btn('fiche', 'Fiche')}${btn('fermer', '‹ Retour')}</div>`;
    };
    /** Pose la cité proposée à l'endroit exact du fleuve, avec son nom. */
    const poser = (i, lat, lon, doigt) => { const P = g.citePlan(lat, lon, me, doigt); if (P.mere == null) return P.reason; const nom = g.nomVille(P.lat, P.lon, P.cote, me, { fluv: true, k: i.nk || 0 }); i.plan = P; i.q = { lat: P.lat, lon: P.lon, nom }; i.pt = project(P.lat, P.lon); i.nom = `${nom}, cité fluviale sur ${P.fleuve}`; i.sub = `près de ${S[P.mere].name}, une ville de plus`; return ''; };
    const ligneIdee = (i) => {
      const k = A.idees.indexOf(i), effet = mar() ? `<span class="pos">+${i.or < 9.5 ? vir(Math.round(i.or * 10) / 10) : n0(i.or)} or par mois</span>${i.n ? ` · ${i.n > 1 ? `${i.n} courants étrangers attirés` : 'un courant étranger attiré'}` : ''}${i.miens ? ` · ${pl(i.miens, 'route')} à vous` : ''}` : `<span class="pos">${i.gain < 0.017 ? 'moins d’un jour gagné' : `−${tempsDe(i.gain)}`} en moyenne</span> · ${pl(i.n, 'lieu').replace(/s$/, 'x')} · jusqu’à −${tempsDe(i.max)}`;
      return `<div class="row lg-id ${A.vue === i ? 'on' : ''}"><button class="lg-nom" data-cact="v:${k}"><b>${esc(i.nom)}</b>${i.sub ? `<small>${esc(i.sub)}</small>` : ''}<small>${i.calcul ? 'Vos ingénieurs étudient cet endroit…' : effet}</small>${A.vue === i && i.sorte === 'cite' ? '<small>L’épingle montre l’endroit exact : touchez l’eau pour la déplacer.</small>' : ''}</button><button class="mini ${i.ok ? '' : 'dis'}" ${i.ok ? '' : `data-why="${esc(i.why)}"`} data-act="fin" data-at="1" data-k="${i.k}" data-q="${esc(JSON.stringify(i.q))}">${n0(i.cost)} or<br><small>${i.months} mois</small></button></div>`;
    };
    const pIdees = () => {
      const L = A.idees, but = mar() ? 'Gain estimé par mois : péages des étrangers qui passeraient chez vous, et vos ventes plus rapides.' : `Depuis ${esc(nomDe())}, ${ARMES[A.arme].toLowerCase()}. Touchez une ligne pour la voir sur la carte.`;
      if (L === 'calcul') return '<h3>Vos ingénieurs étudient le terrain…</h3>';
      const bloc = (titre, G, n) => (G.length ? `<h4>${titre}</h4>${G.slice(0, n).map(ligneIdee).join('')}` : ''), g1 = L.filter((i) => i.grand), g0 = L.filter((i) => !i.grand);
      return `<h3>${mar() ? 'Ce qui attirerait des marchands' : 'Ce qui rapprocherait le plus'}</h3><p class="small muted">${but}</p>${aussi() ? `<p class="small muted">${aussi()}</p>` : ''}${bloc('Grands chantiers', g1, 8)}${bloc('Petits travaux', g0, 6)}${L.length ? '' : `<p class="small">${mar() ? 'Aucun ouvrage n’attirerait de nouveaux marchands pour l’instant.' : 'Rien ne raccourcirait nettement ces trajets depuis ce point.'}</p>`}<div class="btns">${btn('fermer', '‹ Retour')}</div>`;
    };
    const compte = (L) => { const N = {}; for (const w of L) N[w.sorte] = (N[w.sorte] || 0) + 1; return [['canal', 'canal', 'canaux'], ['fleuve', 'fleuve aménagé', 'fleuves aménagés'], ['lit', 'cours d’eau aménagé', 'cours d’eau aménagés'], ['isthme', 'isthme percé', 'isthmes percés'], ['cite', 'cité fluviale', 'cités fluviales'], ['bac', 'embarcadère neuf', 'embarcadères neufs'], ['quai', 'embarcadère', 'embarcadères'], ['halage', 'ligne de halage', 'lignes de halage'], ['port', 'port', 'ports'], ['voie', 'route', 'routes']].filter(([k]) => N[k]).map(([k, un, des]) => `${N[k]} ${N[k] > 1 ? des : un}`).join(', ') + ((n) => (n ? ` · ${n} tronçon${n > 1 ? 's' : ''} de route neuf${n > 1 ? 's' : ''}` : ''))(L.reduce((a, w) => a + (w.k === 'voie' ? g.tronconsNeufs(w.q).length : 0), 0)); };
    const butP = (p) => { const b = p.but; if (!b) return ''; const t = (x) => (x > 11.9 ? 'plus d’un an' : tempsDe(x)), q = { region: `De ${esc(g.nomLieu(S[b.a]))} aux habitants de cette région`, lien: `De ${esc(g.nomLieu(S[b.a]))} à ${esc(g.nomLieu(S[b.b]))}`, commerce: 'Pour les marchands, d’un bout à l’autre', mer: `Pour les marchands, de ${esc(g.nomLieu(S[b.a]))} à ${esc(g.nomLieu(S[b.b]))}`, defense: `Vers ${esc([...new Set([...(b.forts || []), ...(b.L || [])])].slice(0, 4).map((i) => g.nomLieu(S[i])).join(', '))}` }[b.type]; return `${q} : ${t(b.t0)} → <b class="pos">${t(b.t1)}</b><br>`; };
    const gainP = (p) => { const x = Math.round(100 * (1 - p.apres / p.avant)); if (p.but) return `${butP(p)}<span class="muted">tout le royaume : −${x} %${p.or >= 1 ? ` · marchands : +${n0(p.or)} or par mois` : ''}</span>`; return `<span class="pos">−${x} % de temps de trajet${p.vers != null ? ` vers ${esc(S[p.vers].name)}` : ''}</span> · ${tempsDe(p.avant)} → ${tempsDe(p.apres)}${p.or >= 1 ? `<br><span class="pos">+${n0(p.or)} or par mois</span> par les marchands` : ''}`; };
    const cherche = () => g.propositionsDate(cleP()) != null, proposes = () => g.propositionsDe(cleP()) || [], dateP = () => { const t = g.propositionsDate(cleP()); return `${MONTHS[t % 12]} ${g.startYear + Math.floor(t / 12)}`; };
    const pProjets = () => {
      if (!Array.isArray(A.gp)) return `<h3>Vos ingénieurs dessinent de grands projets…</h3><p class="small muted">Ils cherchent les régions enclavées, les routes des marchands et les forts isolés, puis le meilleur tracé pour chacun.</p><div class="lg-av"><i id="gpAv" style="width:${Math.round(100 * A.gp.av)}%"></i></div><div class="btns">${btn('ed', `✏️ ${g.brouillon ? 'Reprendre mon projet' : 'Dessiner mon projet'}`, false, 'primary')}${btn('fermer', 'Annuler')}</div>`;
      const pris = (g.projets_ || []).filter((p) => !p.genre), libre = A.gp.filter((p) => !pris.some((x) => x.nom === p.nom)), ligne = (p, k, X) => `<div class="row lg-id"><button class="lg-nom" data-cact="${k}"><b>${esc(p.nom)}</b><small>${X ? `${X.faits} sur ${pl(p.L.length, 'ouvrage')} · ${p.pause ? 'en pause' : X.cours ? `${pl(X.cours, 'chantier')} en cours` : p.tr.some((t) => t.on) ? 'en attente' : 'pas encore lancé'}` : `${compte(p.L)}${p.deja ? ` · ${p.deja > 1 ? `${p.deja} déjà en chantier` : 'un déjà en chantier'}` : ''}`}</small><small>${gainP(p)}</small></button><span class="lg-prix">${n0(X ? X.reste : p.cost)} or${X ? '<br><small>restants</small>' : ''}</span></div>`;
      return `<h3>Grands projets</h3><p class="small muted">Chaque projet a un but et suit un seul tracé. Il s’appuie sur vos routes et vos fleuves, et n’ajoute que ce qui manque : routes et relais, embarcadères, canaux. Temps de trajet ${ARMES[A.arme].toLowerCase()}, sauf pour les marchands.</p><div class="btns">${btn('ed', `✏️ ${g.brouillon ? 'Reprendre mon projet' : 'Dessiner mon projet'}`, false, 'primary')}</div>${pris.length ? `<h4>Vos projets</h4>${pris.map((p) => ligne(p, `ga:${p.id}`, g.etatProjet(p))).join('')}` : ''}${[['region', 'Désenclaver des populations'], ['lien', 'Relier vos grandes villes'], ['commerce', 'Améliorer les routes marchandes'], ['mer', 'Ouvrir vos terres à la mer'], ['defense', 'Rapprocher forts et levées']].map(([k, t]) => { const L = libre.filter((p) => p.but?.type === k); return L.length ? `<h4>${t}</h4>${L.map((p) => ligne(p, `gv:${A.gp.indexOf(p)}`)).join('')}` : ''; }).join('') || (cherche() ? '<p class="small">Plus rien à proposer de cette étude.</p>' : `<div class="btns">${btn('gp', 'Demander des idées à mes ingénieurs')}</div>`)}${cherche() ? `<p class="small muted">Étude de ${dateP()}, gardée dans votre partie : lancez-en plusieurs, quand vous voulez. Les prix sont ceux d’aujourd’hui, les gains ceux de l’étude.</p>` : ''}<div class="btns">${cherche() ? btn('gneuf', 'Refaire l’étude') : ''}${btn('fermer', '‹ Retour')}</div>`;
    };
    const pDessin = () => {
      const E = A.ed, p = E.p, x = Math.round(100 * (1 - p.apres / p.avant)), chaine = E.out === 'canal' || E.out === 'route';
      return `<div class="lg-vif"><b class="${x > 0 ? 'pos' : ''}">${x > 0 ? `−${x}` : 0} %</b><span>${tempsDe(p.avant)} → ${tempsDe(p.apres)}<small>${lances().length ? 'en plus de vos projets lancés' : 'entre vos grandes villes et vos terres'}</small></span><span class="lg-prix">${n0(p.cost)} or${p.L.length ? `<small>${p.or == null ? 'marchands…' : p.or >= 1 ? `+${n0(p.or)} or par mois` : 'rien des marchands'}</small>` : ''}</span></div>`
        + `<div class="chips lg-ch">${Object.entries(OUTILS).map(([k, [t]]) => btn(`eo:${k}`, t, E.out === k)).join('')}</div><p class="small">${E.deb != null && chaine ? `Depuis <b>${esc(typeof E.deb === 'object' ? 'cette cité' : S[E.deb].name)}</b> : touchez l’arrivée.` : OUTILS[E.out][1]}</p>${E.out === 'route' ? `<div class="chips lg-ch">${[[2, ROAD[2].name], [3, ROAD[3].name], [4, 'Au mieux']].map(([v, t]) => btn(`et:${v}`, t, (E.to || 4) === v)).join('')}</div><div class="chips lg-ch">${[[0, 'Sans relais'], [1, 'Relais I'], [2, 'II'], [3, 'Au mieux']].map(([v, t]) => btn(`er:${v}`, t, (E.rl ?? 3) === v)).join('')}</div>` : ''}${E.dit ? `<p class="small lg-dit">${esc(E.dit)}</p>` : ''}`
        + `<div class="btns">${btn('esave', 'Enregistrer', false, 'primary')}${btn('esuite', 'Lancer…')}</div><div class="chips lg-ch">${E.hist.length ? btn('eundo', '↶ Annuler') : ''}${E.deb != null && chaine ? btn('efin', 'Autre départ') : ''}${p.L.length ? btn(`gap:${A.apres ? 0 : 1}`, A.apres ? 'Voir aujourd’hui' : 'Voir achevé') + btn('enom', 'Nommer') : ''}${btn('eret', '‹ Retour')}</div>`
        + (p.tr.length ? `<h4>${esc(p.nom)}</h4>${p.tr.map((t, k) => `<div class="row lg-id ${A.tr === k ? 'on' : ''}"><button class="lg-nom" data-cact="gt:${k}"><b><i class="lg-num ${t.sorte}">${k + 1}</i>${esc(t.nom)}</b><small>${compte(p.L.filter((w) => w.tr === k))}${t.g >= 0.017 ? ` · <span class="pos">−${tempsDe(t.g)}</span>` : ''}${cumulT(p, t)} · ${n0(p.L.reduce((q, w) => q + (w.tr === k ? w.cost : 0), 0))} or</small></button><button class="mini bad" data-cact="ex:${k}">✕</button></div>${A.tr === k ? p.L.filter((w) => w.tr === k && w.q.bac && t.sorte !== 'bac').map((w) => `<div class="row"><span class="grow"><small>${esc(w.nom)} · ${n0(w.cost)} or</small></span><button class="mini bad" data-cact="eb:${w.q.lat}_${w.q.lon}">✕</button></div>`).join('') : ''}`).join('')}` : '');
    };
    const pProjet = () => {
      const p = A.pv, a = !!p.id, X = g.etatProjet(p, me), lance = a && p.tr.some((t) => t.on);
      const dit = { fait: () => '<b class="pos">✓</b>', cours: (e) => `<b>${e.reste} mois</b>`, pret: (e) => `${n0(e.tot)} or`, attend: (e) => `<span class="muted">${n0(e.tot)} or</span>` };
      const gainT = (t) => (t.g >= 0.017 ? ` · <span class="pos">−${tempsDe(t.g)}</span>` : '');
      const lgT = p.tr.map((t, k) => {
        const e = X.T[k], L = p.L.filter((w) => w.tr === k), fini = e.faits === e.n, marche = a && t.on, sub = fini ? 'achevé' : marche ? (p.pause ? 'en pause' : e.cours ? `${pl(e.cours, 'chantier')} en cours` : 'attend son tour') : compte(L), ouvert = A.tr === k;
        return `<div class="row lg-id ${ouvert ? 'on' : ''}"><button class="lg-nom" data-cact="gt:${k}"><b><i class="lg-num ${t.sorte}">${k + 1}</i>${esc(t.nom)}</b><small>${sub}${fini ? '' : gainT(t) + cumulT(p, t)}</small></button>${fini ? '<b class="pos">✓</b>' : `<button class="mini ${marche ? 'on' : ''}" data-cact="gl:${k}">${marche ? 'Arrêter' : 'Lancer'}<br><small>${n0(e.reste)} or</small></button>`}</div>`
          + (ouvert ? `<div class="lg-det">${p.L.map((w, i) => { if (w.tr !== k) return ''; const q = X.E[i]; return `<div class="row"><span class="grow">${esc(w.nom)}${w.q.Q?.length ? `<small>${w.q.Q.slice(0, 6).map(([i]) => esc(typeof i === 'object' ? p.L.find((c) => c.k === 'cite' && Math.abs(c.q.lat - i.lat) < 0.01 && Math.abs(c.q.lon - i.lon) < 0.01)?.q.nom || 'cité neuve' : S[i].name)).join(', ')}${w.q.Q.length > 6 ? ` et ${w.q.Q.length - 6} autres` : ''}</small>` : w.k === 'voie' ? `<small>${w.q.L.length} tronçons ${w.q.to ? `en ${ROAD[w.q.to].name.toLowerCase()}` : 'au meilleur niveau'}, ${w.q.R.length} relais${((N) => (N.length ? `<br><b class="pos">${N.length > 1 ? `${N.length} tronçons neufs` : '1 tronçon neuf'}</b> : ${N.slice(0, 5).map((x) => x.map((i) => esc(typeof i === 'object' ? p.L.find((c) => c.k === 'cite' && Math.abs(c.q.lat - i.lat) < 0.05 && Math.abs(c.q.lon - i.lon) < 0.05)?.q.nom || 'la rive' : g.nomLieu(S[i]))).join(' – ')).join(', ')}${N.length > 5 ? '…' : ''}` : ''))(g.tronconsNeufs(w.q))}</small>` : w.k === 'niv' ? `<small>niveau ${w.q.to}</small>` : ''}${q.e === 'attend' ? `<small>${/embarcad|fleuve navigable|Touchez|Un des bouts|Après la cité/i.test(q.why || '') ? 'après l’ouvrage dont il dépend' : esc(q.why || '')}</small>` : ''}</span>${dit[q.e](q)}</div>`; }).join('')}</div>` : '');
      }).join('');
      return `<h3>${esc(p.nom)}</h3><p class="small">${gainP(p)}</p>${p.dit ? `<p class="small muted">${esc(p.dit)}</p>` : ''}<div class="chips lg-ch">${btn('gap:0', 'Aujourd’hui', !A.apres)}${btn('gap:1', 'Une fois achevé', A.apres)}</div><p class="small muted">Depuis ${esc(nomDe())} : ${tempsDe(MM() === M ? B.moy : p.B.moy)} en moyenne.</p>`
        + (lance ? `<div class="row"><span class="grow"><b>${n0(X.lance)} or à payer</b><small>${this.finDit(p)}</small></span>${btn('gfin', 'Financement')}</div>` : `<p class="small muted">${n0(X.reste)} or en tout. Vous choisirez le financement au lancement.</p>`)
        + `<div class="btns">${a ? (!p.tr.some((t) => t.on) ? '' : btn('gpause', p.pause ? 'Reprendre' : 'Mettre en pause', false, p.pause ? 'primary' : '')) + (p.tr.every((t) => t.on) ? '' : btn('gtout', 'Tout lancer', false, p.tr.some((t) => t.on) ? '' : 'primary')) + btn('gstop', p.tr.some((t) => t.on) ? 'Abandonner' : 'Supprimer', false, 'danger') : btn('gadopte', p.tr.length > 1 ? 'Tout lancer' : 'Lancer', false, 'primary')}${p.vers != null || (a && (X.faits || X.cours || g.gcsProjet(p).length || p.tr.some((t) => t.on))) ? '' : btn('emod', 'Modifier')}${btn('gret', '‹ Retour')}</div>`
        + `<h4>${pl(p.tr.length, 'tronçon')}</h4>${p.tr.length > 1 && !p.tr.some((t) => t.on) ? '<p class="small muted">Lancez-les un par un, ou tous à la suite. Touchez un tronçon pour le voir.</p>' : ''}${(p.traits || []).some((x) => x.neuf) ? '<p class="small muted">En pointillés sur la carte : les routes neuves.</p>' : ''}${lgT}`;
    };
    /** Le projet enregistré qu'on vient de retoucher laisse la place à sa nouvelle version. */
    const oublier = () => { if (A.ed?.id) g.projetRegler(A.ed.id, { stop: 1 }); };
    /** Lance (tout, ou un tronçon), et dit ce qui s'ouvre. */
    const lancer = (tr) => {
      const p = A.pv, k = A.tr, neuf = !p.id; if (!neuf && g.resteProjet(p, tr) < 1) { let L = []; for (const q of tr) L = [...L, ...g.projetRegler(p.id, { tr: [q, true] })]; return direOuv(L); }
      this.openFinProjet(p, tr, { adopter: neuf ? () => { const x = g.adopterProjet(p, { tr: [] }).p; x.M = p.M; x.B = p.B; return x; } : null, apres: (x) => { if (this.logi !== A) return; if (x) { oublier(); if (A.ed) { g.brouillon = null; A.ed = null; } A.gp = Array.isArray(A.gp) ? proposes() : A.gp; montrer(x, k); } carte.redraw(); } });
    };
    const direOuv = (L) => this.toast(L.length ? `${pl(L.length, 'chantier')} ${L.length > 1 ? 'ouverts' : 'ouvert'}` : 'C’est lancé : la suite dès que l’or ou les travaux précédents le permettent', 3000);
    /** La grande route jusqu'au lieu touché, au meilleur niveau, avec ses relais : ce qu'elle ferait gagner. */
    const grandeVoie = (i) => {   // par le trajet d'aujourd'hui, ou tout droit par terre : le plus rapide des deux une fois refait
      const a = A.de[0], droit = []; let u = a; for (const q of g.landPath(a, i)) { const v = q.a === u ? q.b : q.a; droit.push([u, v]); u = v; }
      return [g.logiPas(M, i).filter((x) => x.via === 1 && x.u < n && x.v < n).map((x) => [x.u, x.v]), droit].map((P) => voieVers(P, i)).filter(Boolean).sort((x, y) => x.apres - y.apres)[0] || null;
    };
    const voieVers = (P, i) => {
      const a = A.de[0]; if (!P.length) return null;
      const W = [], ok = ([u, v]) => mien(S[u]) || mien(S[v]); let T = []; for (const x of P) { if (T.length && T[T.length - 1] !== x[0]) { W.push(T); T = []; } if (!ok(x)) { if (T.length) W.push(T); T = []; continue; } if (!T.length) T = [x[0]]; T.push(x[1]); } if (T.length) W.push(T);
      const L = W.map((T) => g.voieDe(T)).filter(Boolean).map((w, k) => ({ ...w, tr: k })); if (!L.length) return null; const p = { nom: `Grande route ${S[a].name} – ${S[i].name}`, L, tr: L.map((w) => ({ nom: w.nom, sorte: 'voie', g: 0, on: false })), cost: L.reduce((q, w) => q + w.cost, 0), avant: g.avecOuvrages([], o(), (plus) => g.logiDe(A.de, o(), plus)).T[i], vers: i, or: 0 };
      const X = g.avecOuvrages(L, o(), (plus) => g.logiDe(A.de, o(), plus)); p.apres = X.T[i]; p.M = X; p.B = g.logiBilan(X); p.or = g.gainMarchand(L); return p;
    };
    const pBilan = () => {
      if (mar()) return `<p class="small">Les marchands prennent le chemin le plus rapide, péages compris. En violet, leurs courants. Depuis <b>${esc(nomDe())}</b>, ils mettent <b>${tempsDe(B.moy)}</b> en moyenne.</p><div class="btns">${btn('idees', 'Que faire pour en attirer ?', false, 'primary')}${btn('gp', 'Grands projets')}</div>`;
      const x = B.loin[0], sansFlotte = A.mer && !g.ferryFleets(me).length;
      return `<p class="small">Depuis <b>${esc(nomDe())}</b> : <b>${tempsDe(B.moy)}</b> en moyenne pour ${pl(B.loin.length, 'lieu').replace(/s$/, 'x')}${x ? `, ${tempsDe(M.T[x.index])} pour ${esc(x.name)}` : ''}.${B.hors.length ? ` <span class="neg">${n0(B.hors.length)} hors d’atteinte.</span>` : ''} Touchez un de vos lieux.</p>${sansFlotte ? '<p class="small muted">En mer, il vous faut une flotte affectée aux transports : vous n’en avez pas encore.</p>' : ''}<div class="btns">${btn('gp', 'Grands projets', false, 'primary')}${btn('idees', 'Que faut-il améliorer ?')}${btn('cit', A.de.length > 1 ? 'Depuis la capitale' : 'Depuis mes citadelles')}</div>`;
    };
    // au départ, on cadre le noyau du royaume : les comptoirs lointains se trouvent en dézoomant
    const noyau = S.filter((s) => mien(s) && s.kind !== 'pont'), d0 = S[A.de[0]], pres = [...noyau].sort((a, b) => Math.hypot(a.x - d0.x, a.y - d0.y) - Math.hypot(b.x - d0.x, b.y - d0.y)).slice(0, Math.max(3, Math.ceil(noyau.length * 0.7)));
    carte = openCarte(g, { focus: [d0, ...pres],
      title: 'Logistique', hint: () => (A.de.length > 1 ? 'Depuis la citadelle la plus proche' : `Depuis ${S[A.de[0]].name}`) + ' (j : jours, m : mois)', couche,
      owner: (s) => (mien(s) ? teinte(MM().T[s.index]) : AUTRUI), dots: () => (A.pv || A.vue?.sorte === 'cite' ? [] : S.filter((s) => mien(s) && s.kind !== 'pont').map((s) => ({ i: s.index }))),
      tapPoint: (x, y) => { if (A.ed && !A.ed.fini) return tracer(x, y); const i = A.vue; if (i?.sorte !== 'cite') return; const w = poser(i, ...unproject(x, y), Math.max(20, 30 / ech * KM)); if (w) { this.toast(/Touchez/.test(w) ? 'Touchez un fleuve navigable ou un lac, en bleu' : w, 2600); return; } i.calcul = true; const cle = `${i.q.lat} ${i.q.lon}`; setTimeout(() => { if (this.logi !== A || A.vue !== i || cle !== `${i.q.lat} ${i.q.lon}`) return; const N = g.avecOuvrages([], o(), () => (mar() ? g.logiAttraits(me, i.q) : g.logiIdees(A.de, { ...o(), seul: i.q })))[0]; Object.assign(i, N ? { gain: N.gain, n: N.n, max: N.max, or: N.or, miens: N.miens } : { gain: 0, n: 0, max: 0, or: 0, miens: 0 }); const Q = g.ouvragePlan('cite', i.q); Object.assign(i, { calcul: false, cost: Q.cost, months: Q.months, ok: Q.ok, why: Q.reason }); carte.redraw(); }, 60); },
      tapSite: (i) => { A.gp = A.pv = A.tr = null; A.vers = i; A.vue = null; A.idees = null; },
      panel: () => (A.idees || A.gp || A.pv ? '' : reglages()) + legende() + (A.ed && !A.ed.fini ? pDessin() : A.pv ? pProjet() : A.gp ? pProjets() : A.idees ? pIdees() : A.vers != null ? pVers() : pBilan()),
      act: (k) => {
        const [c, v] = k.split(':');
        if (c === 'a') { A.arme = v; calcul(); } else if (k === 'eau' || k === 'mer') { A[k] = !A[k]; calcul(); } else if (k === 'mois') { A.mois = A.mois == null ? g.month : null; calcul(); }
        else if (k === 'ici') { A.de = [A.vers]; A.vers = null; calcul(); } else if (k === 'fermer') { A.vers = A.idees = A.vue = A.gp = A.pv = A.ed = null; }
        else if (k === 'ed') { if (!Array.isArray(A.gp)) A.gp = null; dessiner(g.brouillon); } else if (k === 'emod') dessiner(A.pv);
        else if (c === 'et') A.ed.to = +v; else if (c === 'er') A.ed.rl = +v;
        else if (c === 'eo') { A.ed.out = v; A.ed.deb = null; } else if (k === 'efin') A.ed.deb = null; else if (c === 'ex') { A.tr = null; retirer(+v); } else if (c === 'eb') { garder(); A.ed.L = A.ed.L.filter((w) => !(w.q.bac && `${w.q.lat}_${w.q.lon}` === v)); rebatir(); }
        else if (k === 'eundo') { A.ed.L = A.ed.hist.pop(); A.ed.deb = null; A.tr = null; A.ed.dit = ''; rebatir(); }
        else if (k === 'enom') { const t = window.prompt('Nom du projet', A.ed.p.nom || ''); if (t != null) { A.ed.nom = t.replace(/[<>&"]/g, '').trim().slice(0, 40) || null; rebatir(); } }
        else if (k === 'esave') {
          if (!A.ed.p.L.length) this.toast('Ajoutez d’abord un ouvrage'); else { const p = A.pv; p.or ??= g.gainMarchand(p.L); oublier(); const x = g.adopterProjet(p, { ...(this.finDef || { budget: 4000, garde: 5000 }), tr: [] }).p; x.M = p.M; x.B = p.B; A.ed = null; g.brouillon = null; A.gp = proposes(); montrer(x); this.toast('Projet enregistré : lancez ses tronçons quand vous voulez', 3000); }
        }
        else if (k === 'esuite') { if (!A.ed.p.L.length) this.toast('Ajoutez d’abord un ouvrage'); else { A.ed.fini = true; A.ed.deb = null; A.pv.or ??= g.gainMarchand(A.pv.L); } }
        else if (k === 'eret') { A.ed = A.pv = A.tr = null; A.gp = proposes(); }
        else if (k === 'gp') chercher(); else if (k === 'gneuf') chercher(true); else if (c === 'gv') montrer(A.gp[+v]); else if (c === 'ga') montrer(g.projets_.find((p) => String(p.id) === v)); else if (c === 'gap') A.apres = v === '1';
        else if (k === 'gret' && A.ed) { A.ed.fini = false; }
        else if (k === 'gret') { const seul = A.pv.vers != null && !Array.isArray(A.gp); A.pv = null; A.tr = null; if (seul) A.gp = null; }
        else if (k === 'gvoie') { const p = grandeVoie(A.vers); if (!p) this.toast('Ce chemin est déjà au meilleur niveau, ou n’est pas à vous', 2800); else { A.gp = null; montrer(p); } }
        else if (c === 'gt') { A.tr = A.tr === +v ? null : +v; if (A.pv.L.length) cadrerPv(); }
        else if (c === 'gl') { const p = A.pv; if (!p.id || !p.tr[+v].on) lancer([+v]); else { g.projetRegler(p.id, { tr: [+v, false] }); this.toast('Tronçon arrêté : ce qui est payé s’achève, le reste attend', 2800); } }
        else if (k === 'gfin') this.openFinProjet(A.pv, [], { apres: () => carte.redraw() });
        else if (k === 'gadopte') lancer(A.pv.tr.map((_, q) => q));
        else if (k === 'gtout') lancer(A.pv.tr.map((t, q) => (t.on ? -1 : q)).filter((q) => q >= 0));
        else if (k === 'gpause') g.projetRegler(A.pv.id, { pause: !A.pv.pause }); else if (k === 'gstop') { if (window.confirm(A.pv.tr.some((t) => t.on) ? `Abandonner « ${A.pv.nom} » ? Ce qui est payé s’achève ; les chantiers entamés restent dans vos travaux.` : `Supprimer « ${A.pv.nom} » ?`)) { g.projetRegler(A.pv.id, { stop: 1 }); A.pv = null; A.tr = null; if (!A.gp) A.vers = null; } }
        else if (k === 'cit') { const L = g.citadels().map((x) => x.s.index); if (A.de.length < 2 && L.length < 2) this.toast('Il faut au moins deux citadelles'); else { A.de = A.de.length > 1 ? [g.capitalOf(me)] : L; A.vers = null; calcul(); } }
        else if (k === 'idees') { A.vers = null; etudier(); }
        else if (c === 'v') { const i = A.idees[+v]; A.vue = A.vue === i ? null : i; if (A.vue) carte.vers(i.pt ? [{ x: i.pt[0], y: i.pt[1] }] : i.vue.map((x) => S[x]), i.vue.length > 1 ? 60 : i.pt ? 70 : 30); }
        else if (k === 'fiche') { const i = A.vers; $('carte').remove(); this.goSite(i); }
      },
      onClose: () => { this.logi = null; this.renderSheet(); this.renderer.requestDraw(); },
    });
    if (projet) { if (projet === 'dessin') { dessiner(g.brouillon); } else if (projet === 'tous') chercher(); else { A.gp = proposes(); const p = (g.projets_ || []).find((x) => String(x.id) === String(projet)); if (p) montrer(p); } carte.redraw(); }
    this.atlRedraw = () => { if ($('carte') && this.logi === A) { C = scene(g); A.vue = null; if (A.gp || A.pv) { M = g.logiDe(A.de, o()); B = g.logiBilan(M); } else calcul(); carte.redraw(true); } };
  },
};
export const actsLogistique = () => ({ logi(d) { { const m = $('layerMenu'); if (m) m.hidden = true; } this.openLogi(d.i != null && d.i !== '' ? Number(d.i) : null, d.m || 'inf', d.p || null); } });
