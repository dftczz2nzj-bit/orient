// La vue logistique : une carte simplifiée, colorée selon le temps qu'il faut depuis un point, tous les chemins possibles, et les ouvrages qui rapprocheraient le plus.
import { openCarte, epingle } from './carte.js';
import { scene } from './carte_detail.js';
import { ARMES } from './engine/logistique.js';
import { importance } from './frontieres.js';
import { pointsRoute } from './traces.js';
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
  openLogi(depart = null, arme = 'inf') {
    const g = this.g, me = g.player, S = g.sites, n = S.length; g.refreshNat?.();
    const A = this.logi = { de: [depart ?? g.capitalOf(me)], arme, eau: true, mer: true, mois: null, vers: null, idees: null, vue: null }; let C = scene(g), M = null, B = null, P = PALIERS[0], quais = [];
    const o = () => ({ arme: A.arme, eau: A.eau, mer: A.mer, mois: A.mois });
    const mar = () => A.arme === 'mar', idees = () => (mar() ? g.logiAttraits() : g.logiIdees(A.de, o())); let flux = null, carte = null, ech = 30;
    /** L'étude prend un instant : on le dit, puis on affiche. */
    const etudier = () => { A.idees = 'calcul'; A.vue = null; setTimeout(() => { if (this.logi !== A || A.idees !== 'calcul') return; A.idees = idees(); for (const i of A.idees) if (i.sorte === 'cite') poser(i, i.q.lat, i.q.lon); carte?.redraw(); }, 60); };
    const calcul = () => { M = g.logiDe(A.de, o()); B = g.logiBilan(M); const q = B.loin.length ? M.T[B.loin[Math.floor(B.loin.length * 0.1)].index] : 1; P = PALIERS.find((p) => q <= p[5] * 1.1) || PALIERS[2]; flux = null; if (A.idees) etudier(); quais = S.filter((s) => s.owner === me && g.hasQuai(s.index)).map((s) => s.index); };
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
      for (const l of g.liens || []) if (l.reste > 0) { ligne([[S[l.a].x, S[l.a].y], [S[l.b].x, S[l.b].y]]); ctx.setLineDash([5, 5]); ctx.strokeStyle = '#c96f10'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.setLineDash([]); }
      // le trajet demandé, ou l'ouvrage qu'on regarde
      const fort = (L, c) => { ligne(L); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 5; ctx.stroke(); };
      if (A.vers != null) for (const p of g.logiPas(M, A.vers)) if (p.u % n !== p.v % n) fort(trace(p), { 1: '#c21f1a', 2: '#1f68a6', 3: '#1f68a6' }[p.via]);
      if (A.vue) {
        const i = A.vue, v = i.vue, bleu = ['canal', 'fleuve', 'cite', 'quai', 'isthme'].includes(i.sorte), c = bleu ? '#0f6fc4' : '#c21f1a', pts = (a, b) => C.routes.find((q) => (q.r.a === a && q.r.b === b) || (q.r.a === b && q.r.b === a))?.pts || [a, b].map((k) => [S[k].x, S[k].y]);
        if (i.fleuve) for (const L of g.tracesCanal({ brins: i.eaux.brins })) fort(L, c); else if (i.voie) for (const [a, b] of i.voie) fort(pts(a, b), c); else if (v.length > 1) fort(i.sorte === 'route' ? pts(v[0], v[1]) : v.map((k) => [S[k].x, S[k].y]), c);
        if (!i.pt) for (const [x, y] of v.map((k) => [S[k].x, S[k].y])) { ctx.beginPath(); ctx.arc(sx(x), sy(y), 13, 0, 7); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke(); }
      }
      // lieux : un point selon l'importance, puis le temps, puis le nom s'il reste de la place
      const pris = [], libre = (x, y, w, h) => !pris.some((q) => Math.abs(q[0] - x) < (q[2] + w) / 2 && Math.abs(q[1] - y) < (q[3] + h) / 2), L = [], fixes = new Set([A.vers, ...(A.de.length > 1 ? [] : A.de)]);
      for (const s of S) { if (s.kind === 'mer' || !g.isKnown(s.index)) continue; const x = sx(s.x), y = sy(s.y); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; const m = mien(s); if (!m && e < 14) continue; L.push({ s, x, y, m, t: s.kind === 'pont' ? 0 : importance(s) }); }
      L.sort((a, b) => (fixes.has(b.s.index) - fixes.has(a.s.index)) || (b.m - a.m) || b.t - a.t || b.s.pop - a.s.pop);
      for (const q of [...L].reverse()) { const r = q.m ? 2 + q.t * 0.9 : 1.8; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, 7); ctx.fillStyle = q.m ? '#fffaf0' : '#b9ad92'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#2a1a10'; ctx.stroke(); }
      if (A.eau) for (const i of quais) { const x = sx(S[i].x), y = sy(S[i].y); ctx.beginPath(); ctx.arc(x, y, 7.5, 0, 7); ctx.strokeStyle = '#1f68a6'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const q of L) {
        const i = q.s.index, dep = A.de.includes(i); if (!q.m || (q.t === 0 && !fixes.has(i))) continue;
        if (dep) { ctx.beginPath(); ctx.arc(q.x, q.y, A.de.length > 1 ? 6 : 9, 0, 7); ctx.fillStyle = '#c21f1a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fffaf0'; ctx.stroke(); }
        const t = dep ? '' : bref(M.T[i]), grand = fixes.has(i); ctx.font = `700 ${grand ? 13 : 11}px system-ui, sans-serif`; const w = t ? ctx.measureText(t).width + 8 : 0, h = grand ? 18 : 15;
        if (t) { if (!libre(q.x, q.y - 13, w, h) && !grand) continue; pris.push([q.x, q.y - 13, w, h]); ctx.beginPath(); ctx.roundRect(q.x - w / 2, q.y - 13 - h / 2, w, h, 5); ctx.fillStyle = grand ? '#c21f1a' : 'rgba(255,250,240,.93)'; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(42,26,16,.6)'; ctx.stroke(); ctx.fillStyle = grand ? '#fff' : '#1c120a'; ctx.fillText(t, q.x, q.y - 12.5); }
        ctx.font = `700 ${grand || dep ? 14 : 11.5}px Georgia, serif`; const wn = ctx.measureText(q.s.name).width + 4, yn = q.y + (dep ? 19 : 12); if (libre(q.x, yn, wn, 13) || (grand && (A.de.length < 2 || i === A.vers))) { pris.push([q.x, yn, wn, 13]); ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,250,238,.95)'; ctx.strokeText(q.s.name, q.x, yn); ctx.fillStyle = '#1c120a'; ctx.fillText(q.s.name, q.x, yn); }
      }
      if (A.vue?.pt) { const i = A.vue; epingle(ctx, sx(i.pt[0]), sy(i.pt[1]), i.q.nom, [S[i.plan.mere], ...g.voisinsNeufs(i.q.lat, i.q.lon, i.plan.mere)].map((s) => [sx(s.x), sy(s.y)])); }
    };
    const legende = () => `<div class="lg-leg">${TEINTES.map((c, i) => `<span><i style="background:rgb(${c})"></i>${i < 6 ? `${P[i] < 1 ? `${Math.round(P[i] * 30)} j` : `${vir(P[i])} m`}` : '+'}</span>`).join('')}</div>`;
    const reglages = () => `<div class="chips lg-ch">${Object.entries(ARMES).map(([k, t]) => btn(`a:${k}`, t, A.arme === k)).join('')}${btn('eau', '≈ Fleuves', A.eau)}${btn('mer', '⚓ Mer', A.mer)}${mar() ? '' : btn('mois', A.mois == null ? 'Année moyenne' : 'Ce mois-ci', A.mois != null)}</div>`;
    const pVers = () => {
      const s = S[A.vers], t = M.T[A.vers], E = g.logiEtapes(M, A.vers), som = (v) => E.filter((x) => x.via === v), dire = (v, nom) => { const L = som(v); return L.length ? `${nom} ${tempsDe(L.reduce((a, x) => a + x.t, 0))}` : ''; };
      const R = som(1).map((x) => g.roadAt(x.u, x.v)).filter(Boolean), km = R.reduce((a, r) => a + r.km, 0), Q = R.filter((r) => r.l < g.roadMax(r)), chemin = A.de.length === 1 || E.length ? [E[0]?.u, ...E.map((x) => x.v)] : [], ouvert = E.length && som(1).length ? Math.round(12 * g.openShare(chemin)) : 12, PL = Q.length ? g.ouvragePlan('route', { L: Q.map((r) => [r.a, r.b]) }) : null;
      return `<h3>${esc(s.name)} : ${tempsDe(t)}</h3><p class="small muted">${E.length ? `Depuis ${esc(S[E[0].u].name)}. ${[dire(1, 'Par la route'), dire(2, 'en barge'), dire(3, 'en mer')].filter(Boolean).join(' · ')}${km ? ` · ${n0(km)} km de route` : ''}.${ouvert < 12 ? ` Un col est fermé par la neige ${12 - ouvert} mois par an.` : ''}` : t < Infinity ? 'C’est le point de départ.' : A.mer ? 'Aucun chemin ouvert : il manque une route, un port ou un droit de passage.' : 'Aucun chemin par terre. Essayez avec la mer.'}</p><div class="btns">${btn('ici', 'Partir d’ici', false, 'primary')}${PL?.ok ? `<button data-act="fin" data-at="1" data-k="route" data-q="${esc(JSON.stringify({ L: Q.map((r) => [r.a, r.b]), nom: `Route vers ${s.name}` }))}">Refaire ce chemin<br><small>${pl(PL.n, 'tronçon')} · ${n0(PL.cost)} or</small></button>` : ''}${btn('fiche', 'Fiche')}${btn('fermer', '‹ Retour')}</div>`;
    };
    /** Pose la cité proposée à l'endroit exact du fleuve, avec son nom. */
    const poser = (i, lat, lon, doigt) => { const P = g.citePlan(lat, lon, me, doigt); if (P.mere == null) return P.reason; const nom = g.nomVille(P.lat, P.lon, P.cote, me, { fluv: true, k: i.nk || 0 }); i.plan = P; i.q = { lat: P.lat, lon: P.lon, nom }; i.pt = project(P.lat, P.lon); i.nom = `${nom}, cité fluviale sur ${P.fleuve}`; i.sub = `près de ${S[P.mere].name}, une ville de plus`; return ''; };
    const ligneIdee = (i) => {
      const k = A.idees.indexOf(i), effet = mar() ? `<span class="pos">+${i.or < 9.5 ? vir(Math.round(i.or * 10) / 10) : n0(i.or)} or par mois</span>${i.n ? ` · ${i.n > 1 ? `${i.n} courants étrangers attirés` : 'un courant étranger attiré'}` : ''}${i.miens ? ` · ${pl(i.miens, 'route')} à vous` : ''}` : `<span class="pos">${i.gain < 0.017 ? 'moins d’un jour gagné' : `−${tempsDe(i.gain)}`} en moyenne</span> · ${pl(i.n, 'lieu').replace(/s$/, 'x')} · jusqu’à −${tempsDe(i.max)}`;
      return `<div class="row lg-id ${A.vue === i ? 'on' : ''}"><button class="lg-nom" data-cact="v:${k}"><b>${esc(i.nom)}</b>${i.sub ? `<small>${esc(i.sub)}</small>` : ''}<small>${i.calcul ? 'Vos ingénieurs étudient cet endroit…' : effet}</small>${A.vue === i && i.sorte === 'cite' ? '<small>L’épingle montre l’endroit exact : touchez le fleuve pour la déplacer.</small>' : ''}</button><button class="mini ${i.ok ? '' : 'dis'}" ${i.ok ? '' : `data-why="${esc(i.why)}"`} data-act="fin" data-at="1" data-k="${i.k}" data-q="${esc(JSON.stringify(i.q))}">${n0(i.cost)} or<br><small>${i.months} mois</small></button></div>`;
    };
    const pIdees = () => {
      const L = A.idees, but = mar() ? 'Gain estimé par mois : péages des étrangers qui passeraient chez vous, et vos ventes plus rapides.' : `Depuis ${esc(nomDe())}, ${ARMES[A.arme].toLowerCase()}. Touchez une ligne pour la voir sur la carte.`;
      if (L === 'calcul') return '<h3>Vos ingénieurs étudient le terrain…</h3>';
      const bloc = (titre, G, n) => (G.length ? `<h4>${titre}</h4>${G.slice(0, n).map(ligneIdee).join('')}` : ''), g1 = L.filter((i) => i.grand), g0 = L.filter((i) => !i.grand);
      return `<h3>${mar() ? 'Ce qui attirerait des marchands' : 'Ce qui rapprocherait le plus'}</h3><p class="small muted">${but}</p>${bloc('Grands chantiers', g1, 8)}${bloc('Petits travaux', g0, 6)}${L.length ? '' : `<p class="small">${mar() ? 'Aucun ouvrage n’attirerait de nouveaux marchands pour l’instant.' : 'Rien ne raccourcirait nettement ces trajets depuis ce point.'}</p>`}<div class="btns">${btn('fermer', '‹ Retour')}</div>`;
    };
    const pBilan = () => {
      if (mar()) return `<p class="small">Les marchands prennent le chemin le plus rapide, péages compris. En violet, leurs courants. Depuis <b>${esc(nomDe())}</b>, ils mettent <b>${tempsDe(B.moy)}</b> en moyenne.</p><div class="btns">${btn('idees', 'Que faire pour en attirer ?', false, 'primary')}</div>`;
      const x = B.loin[0], sansFlotte = A.mer && !g.ferryFleets(me).length;
      return `<p class="small">Depuis <b>${esc(nomDe())}</b> : <b>${tempsDe(B.moy)}</b> en moyenne pour ${pl(B.loin.length, 'lieu').replace(/s$/, 'x')}${x ? `, ${tempsDe(M.T[x.index])} pour ${esc(x.name)}` : ''}.${B.hors.length ? ` <span class="neg">${n0(B.hors.length)} hors d’atteinte.</span>` : ''} Touchez un de vos lieux.</p>${sansFlotte ? '<p class="small muted">En mer, il vous faut une flotte affectée aux transports : vous n’en avez pas encore.</p>' : ''}<div class="btns">${btn('idees', 'Que faut-il améliorer ?', false, 'primary')}${btn('cit', A.de.length > 1 ? 'Depuis la capitale' : 'Depuis mes citadelles')}</div>`;
    };
    // au départ, on cadre le noyau du royaume : les comptoirs lointains se trouvent en dézoomant
    const noyau = S.filter((s) => mien(s) && s.kind !== 'pont'), d0 = S[A.de[0]], pres = [...noyau].sort((a, b) => Math.hypot(a.x - d0.x, a.y - d0.y) - Math.hypot(b.x - d0.x, b.y - d0.y)).slice(0, Math.max(3, Math.ceil(noyau.length * 0.7)));
    carte = openCarte(g, { focus: [d0, ...pres],
      title: 'Logistique', hint: () => (A.de.length > 1 ? 'Depuis la citadelle la plus proche' : `Depuis ${S[A.de[0]].name}`) + ' (j : jours, m : mois)', couche,
      owner: (s) => (mien(s) ? teinte(M.T[s.index]) : AUTRUI), dots: () => (A.vue?.sorte === 'cite' ? [] : S.filter((s) => mien(s) && s.kind !== 'pont').map((s) => ({ i: s.index }))),
      tapPoint: (x, y) => { const i = A.vue; if (i?.sorte !== 'cite') return; const w = poser(i, ...unproject(x, y), Math.max(20, 30 / ech * KM)); if (w) { this.toast(/Touchez/.test(w) ? 'Touchez un fleuve navigable, en bleu' : w, 2600); return; } i.calcul = true; const cle = `${i.q.lat} ${i.q.lon}`; setTimeout(() => { if (this.logi !== A || A.vue !== i || cle !== `${i.q.lat} ${i.q.lon}`) return; const N = (mar() ? g.logiAttraits(me, i.q) : g.logiIdees(A.de, { ...o(), seul: i.q }))[0]; Object.assign(i, N ? { gain: N.gain, n: N.n, max: N.max, or: N.or, miens: N.miens } : { gain: 0, n: 0, max: 0, or: 0, miens: 0 }); const Q = g.ouvragePlan('cite', i.q); Object.assign(i, { calcul: false, cost: Q.cost, months: Q.months, ok: Q.ok, why: Q.reason }); carte.redraw(); }, 60); },
      tapSite: (i) => { A.vers = i; A.vue = null; A.idees = null; },
      panel: () => (A.idees ? '' : reglages()) + legende() + (A.idees ? pIdees() : A.vers != null ? pVers() : pBilan()),
      act: (k) => {
        const [c, v] = k.split(':');
        if (c === 'a') { A.arme = v; calcul(); } else if (k === 'eau' || k === 'mer') { A[k] = !A[k]; calcul(); } else if (k === 'mois') { A.mois = A.mois == null ? g.month : null; calcul(); }
        else if (k === 'ici') { A.de = [A.vers]; A.vers = null; calcul(); } else if (k === 'fermer') { A.vers = A.idees = A.vue = null; }
        else if (k === 'cit') { const L = g.citadels().map((x) => x.s.index); if (A.de.length < 2 && L.length < 2) this.toast('Il faut au moins deux citadelles'); else { A.de = A.de.length > 1 ? [g.capitalOf(me)] : L; A.vers = null; calcul(); } }
        else if (k === 'idees') { A.vers = null; etudier(); }
        else if (c === 'v') { const i = A.idees[+v]; A.vue = A.vue === i ? null : i; if (A.vue) carte.vers(i.pt ? [{ x: i.pt[0], y: i.pt[1] }] : i.vue.map((x) => S[x]), i.vue.length > 1 ? 60 : i.pt ? 70 : 30); }
        else if (k === 'fiche') { const i = A.vers; $('carte').remove(); this.goSite(i); }
      },
      onClose: () => { this.logi = null; this.renderSheet(); this.renderer.requestDraw(); },
    });
    this.atlRedraw = () => { if ($('carte') && this.logi === A) { C = scene(g); A.vue = null; calcul(); carte.redraw(true); } };
  },
};
export const actsLogistique = () => ({ logi(d) { { const m = $('layerMenu'); if (m) m.hidden = true; } this.openLogi(d.i != null && d.i !== '' ? Number(d.i) : null, d.m || 'inf'); } });
