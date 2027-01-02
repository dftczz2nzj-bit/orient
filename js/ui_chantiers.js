// Grands chantiers à l'écran : la fenêtre de financement, l'onglet Travaux, et la carte des décisions où villes, routes et fleuves se touchent.
import { eauDite } from './lacs.js';
import { openCarte } from './carte.js';
import { portable, boiteFleuve, TEINTE_ROUTE } from './carte_detail.js';
import { GC, FAUBOURG } from './engine/chantiers.js';
import { CAPT } from './engine/prisonniers.js';
import { ROAD } from './engine/routes.js';
import { RANGS } from './engine/places.js';
import { PROJET } from './engine/projets.js';
import { PRET_ANS } from './engine/dettes.js';
import { NETS } from './data/reseaux.js';
import { VILLE, CITE, LIEN } from './engine/implantations.js';
import { CANAL, LIT } from './engine/canaux.js';
import { FORTS } from './engine/forts.js';
import { CATS } from './data/slots.js';
import { project, unproject } from './geo.js';
import { pointsAVenir } from './traces.js';
import { POLITIES } from './data/polities.js';
import { catIcon } from './icons.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n0 = (v) => Math.round(v).toLocaleString('fr-FR'), pl = (n, w) => `${n0(n)} ${w}${n > 1 ? 's' : ''}`;
const duree = (m) => (m == null ? 'à l’arrêt' : m < 24 ? `${m} mois` : `${Math.floor(m / 12)} ans${m % 12 ? ` et ${m % 12} mois` : ''}`);
const json = (q) => esc(JSON.stringify(q));
/** Sous ce prix, on paie comptant d'un toucher si l'or est là. */
export const DIRECT = 1500;
const PARTS = [[0, 'Rien'], [0.25, 'Un quart'], [0.5, 'La moitié'], [1, 'Tout']];

export const CHANTIERS_UI = {
  // ---------- financer ----------
  /** Un bouton d'ouvrage : on paie si l'on peut, sinon la fenêtre des moyens s'ouvre. */
  finBtn(k, q, txt, cls = 'mini') { return `<button class="${cls}" data-act="fin" data-k="${k}" data-q="${json(q)}">${txt}</button>`; },
  /** La même fenêtre pour tout ce qui se bâtit : un ouvrage neuf, un chantier ouvert, ou un grand projet. */
  openFin(k, q, apres = null) {
    const g = this.g, P = g.ouvragePlan(k, q); if (!P.ok) return this.toast(P.reason, 2800);
    if (P.cost < DIRECT && this.me().gold >= P.cost && ['route', 'lien', 'lot'].includes(k)) {   // petites routes, petites commandes : on paie sans rien demander
      const r = g.financer(k, q, { part: 1, par: 'or' }); this.toast(r.ok ? `${r.nom} : ${n0(r.paye)} or` : r.reason, 2400); if (r.ok) apres?.(); this.renderSheet(); this.renderer.requestDraw(); return;
    }
    this.finOuvre({ t: 'ouvrage', k, q, apres, nom: P.nom, cost: P.cost, months: P.months, site: P.site, part: this.me().gold >= P.cost ? 1 : 0 });
  },
  /** Changer les moyens d'un chantier ouvert. */
  openFinSuite(id) {
    const g = this.g, c = (g.gcs || []).find((x) => x.id === id); if (!c) return;
    this.finOuvre({ t: 'chantier', id, k: c.k, nom: c.nom, cost: Math.max(0, c.cost - c.fait), months: 1, site: c.site, part: 0, budget: c.budget === undefined ? 0 : c.budget, garde: c.garde || 0, men: g.gcMen(c), viv: c.viv || 0, corvee: !!c.corvee, pris: c.pris || 0, prisD: c.pris || 0, deja: g.gcMen(c) });
  },
  /** Financer un grand projet et lancer les tronçons tr. adopter : pour un projet qui n'est pas encore à vous. */
  openFinProjet(p, tr = [], { adopter = null, apres = null } = {}) {
    const g = this.g, w = p.L.find((x) => tr.includes(x.tr) || (p.id && p.tr[x.tr].on)) || p.L[0], G = p.id ? g.gcsProjet(p) : [], m = G.reduce((a, c) => a + g.gcMen(c), 0), mene = p.id && p.tr.some((t) => t.on), sol = G.find((c) => c.fait < c.cost)?.site ?? g.ouvragePlan(w.k, w.q).site ?? w.vue[0];
    this.finOuvre({ t: 'projet', id: p.id, tr, adopter, apres, k: p.genre && !['eau', 'marine'].includes(p.genre) ? 'lot' : 'canal', nom: tr.length === 1 && p.tr.length > 1 ? `${p.nom} : ${p.tr[tr[0]].nom}` : p.nom, cost: g.resteProjet(p, tr), months: 1, site: sol, part: 0, ...(p.id && mene ? { budget: p.budget, garde: p.garde } : {}), men: p.men || 0, viv: p.viv || 0, corvee: !!p.corvee, pris: p.pris || 0, prisD: G.reduce((a, c) => a + (c.pris || 0), 0), deja: m, caisse: p.caisse || 0, mene });
  },
  finOuvre(F) {
    const g = this.g, L = g.lenders().filter((x) => !x.why), D = this.finDef ||= { budget: 4000, garde: 5000 };
    this.fin = { ...D, par: this.me().gold >= F.cost ? 'or' : L.length && g.debtRoom() >= F.cost ? 'credit' : 'or', de: L[0]?.from, ans: 20, men: 0, viv: 0, corvee: false, pris: 0, prisD: 0, deja: 0, ...F }; this.fin.prisMax = g.captLibres() + this.fin.prisD; this.fin.pris = Math.min(this.fin.pris, this.fin.prisMax);
    this.fin.bras = g.brasLibres(F.site).reduce((a, e) => a + e.u.men, 0) + this.fin.deja; this.fin.men = Math.min(this.fin.men, this.fin.bras); $('modal').hidden = false; this.finWrite();
  },
  finMois() {
    const g = this.g, F = this.fin, a = Math.round(F.cost * F.part), reste = F.cost - a, aide = F.men / 1000 * GC.soldat + F.viv * GC.vivre + (F.corvee ? g.corveeOr(F.site) : 0) + F.pris / 1000 * CAPT.bras, m = reste <= 0 ? 0 : g.moisPourPayer(reste, F, aide, F.par === 'or' ? a : 0);
    return { reste, mois: m == null ? null : Math.max(F.months, m) };
  },
  finBilan() {
    const g = this.g, F = this.fin, M = this.finMois(), a = Math.round(F.cost * F.part), T = [], pj = F.t !== 'ouvrage';
    if (a && F.par === 'or') T.push(`<b>${n0(a)} or</b> tout de suite`);
    if (a && F.par === 'credit') { const t = g.pretDe(F.de, a, F.ans); T.push(`<b>${n0(t.pay)} or par mois</b> pendant ${F.ans} ans`); }
    if (a && F.par === 'conc') { const c = g.concession20(F.k, a); if (c.ok) T.push(`<b>${String(Math.round(1000 * c.pc) / 10).replace('.', ',')} %</b> de vos gains marchands pendant ${GC.ans} ans (environ ${n0(c.mois)} or par mois)`); }
    if (F.part < 1) { if (F.budget) T.push(`<b>${n0(F.budget)} or par tour</b>`); if (F.budget === null) T.push(`<b>tout l’or au-dessus de ${n0(F.garde)}</b>, à chaque tour`); if (F.men) T.push(`<b>${n0(F.men)} soldats</b> loin de leurs garnisons`); if (F.pris) T.push(`<b>${n0(F.pris)} prisonniers</b> au travail, leur pays vous en voudra`); if (F.viv) T.push(`<b>${n0(F.viv)} vivres</b> par mois`); if (F.corvee) T.push(`contentement <b>−${GC.humeur}</b> dans la province`); }
    const dit = M.mois == null ? (F.budget === 0 && !F.men && !F.viv && !F.corvee && !F.pris ? 'Il faut de l’or ou des bras pour ce qui n’est pas payé.' : 'À ce rythme, ce ne sera jamais payé : l’or reste sous la réserve.') : M.reste <= 0 ? (pj ? 'Tout est payé d’avance' : `Achevé en <b>${duree(M.mois)}</b> environ`) : `${pj ? 'Tout sera payé' : 'Achevé'} en <b>${duree(M.mois)}</b> environ`;
    return `<p class="fin-fin ${M.mois == null ? 'neg' : ''}">${dit}</p>${T.length ? `<p class="small">Il vous en coûte : ${T.join(' · ')}.</p>` : ''}`;
  },
  finHtml() {
    const g = this.g, F = this.fin, or = this.me().gold, a = Math.round(F.cost * F.part), seg = (L, cur, act) => `<div class="seg">${L.map(([v, n, why]) => `<button data-act="${act}" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''} ${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${n}</button>`).join('')}</div>`, puce = (act, v, n, on) => `<button data-act="${act}" data-v="${v}" class="${on ? 'on' : ''}">${n}</button>`;
    const L = g.lenders(), ok = L.filter((x) => !x.why), C = g.concession20(F.k, a || F.cost), room = g.debtRoom();
    let b = `<div class="dlg fin"><h3>${esc(F.nom)}</h3><p class="muted small">${n0(F.cost)} or ${F.t === 'ouvrage' ? `de travaux · ${duree(F.months)} au plus vite` : 'à payer'}${F.caisse ? `, en plus de ${n0(F.caisse)} or déjà mis de côté` : ''} · trésor ${n0(or)} or</p>`;
    b += `<h4>${F.t === 'ouvrage' || (F.t === 'projet' && !F.mene) ? 'Payer d’avance' : 'Avancer maintenant'}</h4>${seg(PARTS, F.part, 'finPart')}`;
    if (F.part > 0) {
      b += seg([['or', 'Comptant', or < a ? `Il manque ${n0(a - or)} or` : ''], ['credit', 'À crédit', !ok.length ? L[0]?.why || 'Personne pour vous prêter' : room < a ? `Vous pouvez encore emprunter ${n0(room)} or` : ''], ['conc', 'Concession', C.ok ? '' : C.reason]], F.par, 'finPar');
      if (F.par === 'credit' && ok.length) b += `<div class="chips">${ok.map((x) => `<button data-act="finDe" data-v="${x.from}" class="${x.from === F.de ? 'on' : ''}">${esc(x.from === 'metro' ? 'Métropole' : NETS[x.from].name)}</button>`).join('')}</div>${seg(PRET_ANS.map((n) => [n, `${n} ans`]), F.ans, 'finAns')}`;
      if (F.par === 'conc' && C.ok) b += `<p class="small">${esc(NETS[C.net].full)} avancent tout l’or, puis gardent une part de vos gains marchands. Moins vous commercez, moins vous leur devez.</p>`;
    }
    if (F.part < 1) {
      const cor = g.corveeOr(F.site), gr = Math.floor(this.me().granary || 0), vmax = Math.max(F.viv, Math.min(gr, Math.ceil((F.cost * (1 - F.part)) / F.months / GC.vivre / 100) * 100), 0);
      b += `<h4>${F.part ? 'Le reste, tour après tour' : 'Payer tour après tour'}</h4><div class="chips fin-ch">${F.budget ? puce('finBud', '-', '−') : ''}${[0, ...PROJET.budgets].map((v) => puce('finBud', v, v ? n0(v) : 'Rien', F.budget === v)).join('')}${F.budget && !PROJET.budgets.includes(F.budget) ? puce('finBud', F.budget, n0(F.budget), true) : ''}${F.budget ? puce('finBud', '+', '＋') : ''}${puce('finBud', 'vite', 'Au plus vite', F.budget === null)}</div>`;
      if (F.budget !== 0) b += `<p class="small muted">Toujours garder au trésor :</p><div class="chips fin-ch">${PROJET.reserves.map((v) => puce('finGar', v, v ? n0(v) : 'Rien', F.garde === v)).join('')}</div>`;
      b += `<h4>Des bras pour aller plus vite</h4><div class="fin-l"><div class="row"><span><b>Soldats</b><br><small class="muted">${n0(F.bras)} au-delà de vos quotas, dans ces terres</small></span><b data-fin="men">${n0(F.men)}</b></div>${F.bras >= 100 ? `<input type="range" min="0" max="${F.bras}" step="${F.bras > 20000 ? 1000 : 100}" value="${F.men}" data-inp="finMen">` : ''}</div>`;
      if (F.prisMax >= 20) b += `<div class="fin-l"><div class="row"><span><b>Prisonniers</b><br><small class="muted">${n0(F.prisMax)} disponibles</small></span><b data-fin="pris">${n0(F.pris)}</b></div><input type="range" min="0" max="${F.prisMax}" step="${F.prisMax > 2000 ? 100 : 10}" value="${F.pris}" data-inp="finPris"></div>`;
      b += `<div class="fin-l"><div class="row"><span><b>Ouvriers nourris</b><br><small class="muted">vivres du grenier par mois · ${n0(gr)} en réserve</small></span><b data-fin="viv">${n0(F.viv)}</b></div>${vmax >= 100 ? `<input type="range" min="0" max="${vmax}" step="100" value="${F.viv}" data-inp="finViv">` : ''}</div>`;
      b += `<label class="chk row"><span><b>Corvée</b><br><small class="muted">les habitants de la province : ${n0(cor)} or de travaux par mois, contentement −${GC.humeur}</small></span><input type="checkbox" data-act="finCor" ${F.corvee ? 'checked' : ''}></label>`;
    }
    return b + `<div class="fin-pied"><div class="fin-bilan">${this.finBilan()}</div><div class="btns"><button data-act="finNon">Annuler</button><button class="primary grow" data-act="finOk">${F.t === 'ouvrage' ? 'Ouvrir le chantier' : F.t === 'projet' && (F.tr.length || F.adopter) ? 'Lancer' : 'Valider'}</button></div></div></div>`;
  },
  /** Les moyens d'un chantier ou d'un projet, en une ligne. */
  finDit(o, men = o.men || 0) {
    const T = []; if (o.budget) T.push(`${n0(o.budget)} or par tour`); if (o.budget === null) T.push('au plus vite'); if (T.length && o.garde) T.push(`${n0(o.garde)} or gardés au trésor`);
    if (o.caisse >= 1) T.push(`${n0(o.caisse)} or d’avance`); if (men) T.push(`${n0(men)} soldats`); if (o.pris) T.push(`${n0(o.pris)} prisonniers`); if (o.viv) T.push(`${n0(o.viv)} vivres par mois`); if (o.corvee) T.push('corvée'); return T.join(' · ') || 'aucun moyen pour l’instant';
  },
  finWrite() { const d = $('modal').querySelector('.dlg.fin'), y = d?.scrollTop || 0; $('modal').innerHTML = this.finHtml(); $('modal').querySelector('.dlg').scrollTop = y; },
  finFerme() { $('modal').hidden = true; $('modal').innerHTML = ''; this.fin = null; },

  // ---------- onglet Travaux ----------
  /** Un grand chantier ouvert : où il en est, et ce qu'on y met. */
  gcCard(c) {
    const g = this.g, r = g.gcReste(c), s = g.sites[c.site], bloc = s && (s.owner !== g.player || s.siege), fini = c.fait >= c.cost;
    return this.carteTravaux({ nom: c.nom, act: `data-act="gcVoir" data-id="${c.id}"`, pc: 100 * c.fait / c.cost, neg: r == null || bloc, sub: bloc ? 'arrêté : il faut tenir la ville de départ, sans siège' : r == null ? 'à l’arrêt : rien ne le finance' : `encore ${duree(r)}`, dit: fini ? 'Tout est payé, les travaux s’achèvent.' : `${n0(c.fait)} sur ${n0(c.cost)} or · ${this.finDit(c, g.gcMen(c))}${c.morts ? ` · ${n0(c.morts)} hommes morts à la tâche` : ''}`,
      btns: `${fini ? '' : `<button class="${r == null ? 'primary' : ''}" data-act="finSuite" data-id="${c.id}">Financement</button>`}<button class="danger" data-act="gcStop" data-id="${c.id}">Abandonner</button>` });
  },
  /** Un grand projet, montré comme un chantier. */
  projetCard(p) {
    const g = this.g, X = g.etatProjet(p), on = p.tr.some((t) => t.on);
    return this.carteTravaux({ nom: p.nom, act: p.genre ? `data-act="desVoir" data-id="${p.id}"` : `data-act="logi" data-p="${p.id}"`, plus: p.genre && this.desOn === p.id ? this.desTr(p, X) : '', pc: 100 * X.faits / p.L.length, sub: `${X.faits} sur ${pl(p.L.length, 'ouvrage')}${!on ? ' · pas encore lancé' : p.pause ? ' · en pause' : X.suivant ? ` · prochain : ${esc(X.suivant.w.nom)}` : ''}`, dit: `${n0(X.reste)} or restants${on ? ` · ${this.finDit(p)}` : ''}`,
      btns: `${p.genre ? `<button data-act="desVoir" data-id="${p.id}" class="${this.desOn === p.id ? 'on' : ''}">Tronçons</button>` : `<button data-act="logi" data-p="${p.id}">Sur la carte</button>`}${on ? `<button data-act="finPj" data-id="${p.id}">Financement</button><button data-act="pjPause" data-id="${p.id}" class="${p.pause ? 'primary' : ''}">${p.pause ? 'Reprendre' : 'Pause'}</button>` : ''}` });
  },
  carteTravaux(o) { const pc = Math.min(100, Math.round(o.pc)); return `<div class="card gc"><div class="row link" ${o.act}><span class="grow"><b>${esc(o.nom)}</b><small class="${o.neg ? 'neg' : 'muted'}">${o.sub}</small></span><b>${pc} %</b></div><span class="vbar big"><i style="width:${pc}%"></i></span><p class="small muted">${o.dit}</p><div class="btns">${o.btns}</div>${o.plus || ''}</div>`; },
  tEncours() {
    const g = this.g, L = g.enTravaux(), G = (g.gcs || []).filter((c) => !c.pj), PJ = new Set((g.gcs || []).filter((c) => c.pj).map((c) => c.id)), K = { eau: 'Fleuves et canaux', route: 'Routes', ville: 'Villes nouvelles', bati: 'Bâtiments et fortifications', terre: 'Terres nouvelles', garnison: 'Par vos garnisons, sans frais' }, conc = g.concessions();
    let b = `<div class="btns col"><button class="primary" data-act="atlas">🗺 Ouvrir la carte des décisions<br><small>touchez une ville, une route ou un fleuve pour voir ce qu’on peut y faire</small></button></div>`;
    const PR = g.projets_ || []; if (PR.length) b += `<h4>Grands projets <small class="muted">${PR.length}</small></h4>${PR.map((p) => this.projetCard(p)).join('')}`;
    if (G.length) b += `<h4>Grands chantiers <small class="muted">${G.length}</small></h4>${G.map((c) => this.gcCard(c)).join('')}`;
    const libres = L.filter((o) => !o.gc || PJ.has(o.gc));
    for (const k in K) {
      const M = libres.filter((o) => o.sorte === k); if (!M.length) continue; const tout = this.trAll === k, V = tout ? M : M.slice(0, 6);
      b += `<h4>${K[k]} <small class="muted">${M.length}</small></h4>${V.map((o) => `<div class="row link" data-act="goSite" data-i="${o.site}"><span class="grow">${esc(o.nom)}${o.arret ? '<small class="neg">arrêté : il faut tenir les deux bouts, sans siège</small>' : ''}</span><b>${o.reste} mois</b>${o.stop ? `<button class="mini bad" data-act="${o.stop.k}" ${Object.entries(o.stop.d).map(([a, v]) => `data-${a}="${esc(v)}"`).join(' ')}>✕</button>` : ''}</div>`).join('')}${M.length > V.length ? `<button data-act="trAll" data-k="${k}">Voir les ${M.length - V.length} autres</button>` : ''}`;
    }
    if (!L.length && !G.length && !PR.length) b += '<p class="muted">Aucun chantier pour l’instant.</p>';
    if (conc.length) b += `<h4>Concessions</h4>${conc.map((c) => `<div class="row"><span class="grow"><b>${esc(c.nom)}</b><small>${esc(NETS[c.net].full)} · encore ${duree(c.reste)}</small></span><b class="neg">${String(Math.round(1000 * c.pc) / 10).replace('.', ',')} %</b></div>`).join('')}<p class="muted small">Part de vos gains marchands qu’elles gardent, en échange de l’ouvrage qu’elles ont payé.</p>`;
    return b;
  },
  /** Une ligne qui ouvre la carte pour y choisir un endroit. */
  surCarte(k, t, sub) { return `<div class="row"><span class="grow"><b>${t}</b><small>${sub}</small></span><button class="mini" data-act="atlas" data-m="${k}">Sur la carte…</button></div>`; },
  /** Peupler le pays : villages, terres déjà repérées, villes. */
  tFonder() {
    return `${this.g.regle >= 2 ? this.eclHtml() : ''}<h4>Fonder une ville</h4>${this.appelHtml()}${this.surCarte('ville', 'Une ville', `${VILLE.colons} colons, ${n0(VILLE.or)} or, ${VILLE.mois} mois · ${n0(Math.floor(this.me().col || 0))} volontaires`)}${this.surCarte('cite', 'Une cité fluviale', `sans colons, ${n0(CITE.or)} or, ${CITE.mois} mois · sur un fleuve navigable ou un lac`)}`;
  },
  /** Quartiers neufs : agrandir une ville. */
  tFaubourgs() {
    const g = this.g, F = g.sites.filter((s) => s.owner === g.player && s.kind === 'ville').map((s) => [s, g.faubourgPlan(s.index)]).filter(([, p]) => p.cost).sort((a, b) => b[0].pop - a[0].pop);
    return `<p class="muted small">Un emplacement de plus (quatre au plus par ville) et de la place pour ${n0(FAUBOURG.place)} habitants. Deux par ville.</p>${F.slice(0, this.faubAll ? 200 : 12).map(([s, p]) => `<div class="row"><span class="grow link" data-act="goBat" data-i="${s.index}"><b>${esc(s.name)}</b><small>${n0(s.pop)} hab. · ${s.slots} emplacement${s.slots > 1 ? 's' : ''}</small></span>${this.finBtn('faubourg', { i: s.index }, `${n0(p.cost)} or`)}</div>`).join('') || '<p class="muted">Aucune ville ne peut s’agrandir pour l’instant.</p>'}${F.length > 12 && !this.faubAll ? `<button data-act="faubAll">Voir les ${F.length - 12} autres</button>` : ''}`;
  },
  /** Les grands ouvrages : fleuves, canaux, réseaux, défense. */
  tProjets() {
    const g = this.g, big = (d, t, sub) => `<button data-act="logi" ${d}>${t}<br><small>${sub}</small></button>`;
    return `<div class="btns col">${big('data-p="tous"', '🌊 Projets proposés', 'désenclaver une région, aider les marchands, rapprocher vos forts')}${big('data-p="dessin"', `✏️ ${g.brouillon ? 'Reprendre mon projet' : 'Dessiner mon projet'}`, 'tracez vos canaux sur la carte, l’effet s’affiche en direct ; routes vers les ouvrages prévus comprises')}${big('', '🧭 Vue logistique', 'temps de trajet dans tout le royaume, et ce qui les raccourcirait')}</div>${this.reseauHtml()}${this.defenseHtml()}${this.desHtml()}`
      + `<h4>Un seul ouvrage</h4>${this.surCarte('canal', 'Un canal entre deux villes', `${CANAL.or} or par km, sans limite de longueur`)}${this.surCarte('fleuve', 'Un fleuve pour les barges', `${LIT.or} or par km, tout le fleuve ou jusqu’à une ville`)}`;
  },

  // ---------- la carte des décisions ----------
  /** m : ce qu'on vient y faire ('ville', 'cite', 'lien', 'canal', 'fleuve'), sel : objet déjà choisi. */
  openAtlas(m = null, sel = null) {
    const g = this.g, me = g.player, S = g.sites, A = this.atl = { sel: sel ? [sel] : [], ici: [], pt: null, mode: m, de: null, vers: null, plus: false, bat: false, nav: null, nk: 0, ns: null, colle: true };
    const mien = (i) => S[i].owner === me, un = () => (A.sel.length === 1 ? A.sel[0] : null), pareil = (a, b) => a.t === b.t && (a.t === 'ville' ? a.i === b.i : a.t === 'route' ? a.a === b.a && a.b === b.b : a.nom === b.nom);
    const nomDe = (q) => (q.t === 'ville' ? S[q.i].name : q.t === 'route' ? `${S[q.a].name} – ${S[q.b].name}` : q.nom), ico = (q) => ({ ville: '⌂', route: '═', fleuve: '≈' })[q.t];
    const remise = () => { A.mode = null; A.de = A.vers = null; A.bat = false; };
    // les villes qu'on peut relier d'ici, avec leur plan (calculées une fois par départ)
    let portee = null; const dest = () => { const cle = `${A.mode}|${A.de}|${this.me().gold > 0}`; if (portee?.cle === cle) return portee.L; const L = A.de == null ? [] : S.filter((x) => g.aMoi(x) && x.index !== A.de && g.ouvragePlan(A.mode, { i: A.de, j: x.index }).ok).map((x) => x.index); portee = { cle, L }; return L; };
    const btn = (k, t, sub = '', cls = '', why = '') => `<button data-cact="${k}" class="${cls} ${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${t}${sub ? `<br><small>${sub}</small>` : ''}</button>`;
    const prix = (P) => (P.ok ? `${n0(P.cost)} or · ${duree(P.months)}` : P.reason), ouv = (k, q, t, cls = '') => { const P = g.ouvragePlan(k, q); return `<button data-act="fin" data-at="1" data-k="${k}" data-q="${json(q)}" class="${cls} ${P.ok ? '' : 'dis'}" ${P.ok ? '' : `data-why="${esc(P.reason)}"`}>${t}<br><small>${esc(prix(P))}</small></button>`; };

    /** L'emplacement visé : une ville sur la terre, ou une cité posée au plus près sur le fleuve ; avec son nom. */
    const lieuNeuf = (fluv) => {
      if (!A.pt) return null; const [lat, lon] = unproject(A.pt.x, A.pt.y), P = g.ouvragePlan(fluv ? 'cite' : 'ville', { lat, lon }), nom = g.nomVille(P.lat ?? lat, P.lon ?? lon, P.cote, me, { fluv, k: A.nk, style: A.ns || undefined });
      if (A.mode === 'village') { const t = g.terreLibre(lat, lon); return { P: t.non ? {} : { mere: t.route.de }, q: { lat, lon }, nom: t.non ? '' : g.nomVille(lat, lon, t.cote, me, { style: 'pays' }), xy: project(lat, lon), seul: 1 }; }
      return { P, q: { lat: P.lat ?? lat, lon: P.lon ?? lon, nom }, nom, xy: project(P.lat ?? lat, P.lon ?? lon) };
    };
    const vise = () => { const q = un(); if (A.mode === 'fort') { if (!A.pt) return null; const [lat, lon] = unproject(A.pt.x, A.pt.y), P = g.ouvragePlan('fort', { lat, lon, t: 'fortin', colle: A.colle }); return { P, q: { lat, lon }, nom: g.nomFort(P.lat, P.lon, 'fortin').replace(/^Fortin/, 'Fort'), xy: project(P.lat, P.lon), fort: 1 }; } if (A.mode === 'cite' || (q?.t === 'fleuve' && portable(g, q.nom))) return lieuNeuf(true); return !A.sel.length && A.pt ? lieuNeuf(false) : null; };
    const baptiser = (X, fluv) => { const st = A.ns || (fluv ? 'pays' : 'colons'); return `<div class="row"><span class="grow"><b>${esc(X.nom)}</b><small>${st === 'pays' ? 'nom du pays' : 'nom donné par vos colons'}</small></span><button data-cact="nom">Autre nom</button><button data-cact="nomS">${st === 'pays' ? 'Nom de chez nous' : 'Nom du pays'}</button></div>`; };
    const relies = (P) => (P.mere == null ? '' : ` Son chemin partira de ${esc(g.cheminsNeufs(P.lat, P.lon).map((c) => c.nom).join(' et de ') || S[P.mere].name)}.`);
    const pVille = (i) => {
      const s = S[i], R = RANGS[s.rang], tete = `<h3>${esc(s.name)} <small class="own" style="background:${s.owner ? POLITIES[s.owner].css : '#777'}">${esc(s.owner ? POLITIES[s.owner].short : 'Libre')}</small></h3>`;
      if (s.owner !== me) {
        let b = tete + `<p class="small muted">${s.kind === 'pont' ? (s.ft ? 'Fort' : 'Pont ou passage') : pl(s.pop, 'habitant')}${esc(g.regions[s.region] ? ` · ${g.regions[s.region].name}` : '')}</p><div class="btns">${btn('fiche', 'Ouvrir la fiche')}`;
        if (g.claimable(s)) b += btn('occ:fort', 'Occuper', 'place forte') + btn('occ:cit', 'Occuper', 'citadelle'); if (s.owner) b += btn('diplo', 'Diplomatie'); return b + '</div>';
      }
      if (g.vierge(s)) return tete + this.terreHtml(s, true) + `<div class="btns">${btn('m:lien', 'Relier par une route…')}${btn('fiche', 'Ouvrir la fiche')}</div>`;
      const men = g.menAt(s), W = g.nextWork(s);
      let b = tete + `<p class="small muted">${s.kind === 'pont' ? (s.ft ? 'Fort' : 'Pont') : `${pl(s.pop, 'habitant')} · contentement ${Math.round(s.content)}`} · ${n0(men)} hommes${R ? ` · ${R.name.toLowerCase()}` : ''}${s.queue.length ? ` · ${pl(s.queue.length, 'chantier')} en cours` : ''}</p>`;
      if (A.bat) {
        const L = ['res', 'urb', 'def', 'wall', 'rel', 'port', 'relais', 'quai'].map((c) => [c, g.canBuild(i, c, g.lvOf(s, c) + 1)]).filter(([, c]) => c.ok);
        return b + `<div class="btns col ords">${L.map(([c, P]) => `<button data-act="fin" data-at="1" data-k="lot" data-q="${json({ L: [[i, c]] })}">${CATS[c] ? catIcon(c, c === 'rel' ? g.culteDe(s) : s.culture) + ' ' : ''}${esc(c === 'wall' ? 'Enceinte' : g.lvOf(s, c) ? g.slotLabel(s, c) : CATS[c]?.name || g.slotLabel(s, c))} → niveau ${g.lvOf(s, c) + 1}<br><small>${n0(P.cost)} or · ${P.months} mois · ${esc(g.effectText(s, c, g.lvOf(s, c), g.lvOf(s, c) + 1))}</small></button>`).join('') || '<p class="muted small">Rien à bâtir ici pour l’instant.</p>'}</div><div class="btns">${btn('bat', '‹ Retour')}</div>`;
      }
      if (A.rang) return b + `<div class="btns">${[['', 'Ordinaire'], ...Object.entries(RANGS).filter(([k]) => k !== 'bast' || s.coastal).map(([k, v]) => [k, v.name])].map(([k, n]) => btn(`r:${k}`, n, '', (s.rang || '') === k ? 'on' : '')).join('')}</div><p class="small muted">${R ? `${R.text[0].toUpperCase()}${R.text.slice(1)}.` : 'Les troupes y restent, sans priorité.'}</p><div class="btns">${btn('rang', '‹ Retour')}</div>`;
      b += `<div class="btns grille">${btn('bat', s.kind === 'pont' ? 'Fortifier, équiper…' : 'Bâtir…')}${btn('m:lien', 'Relier par une route…')}${btn('m:canal', 'Creuser un canal…')}${s.kind === 'ville' ? ouv('faubourg', { i }, 'Quartier neuf') : ''}${s.lv.urb >= 4 && !s.monument ? ouv('monument', { i }, 'Grand monument') : ''}</div>`;
      void W; return b + `<div class="btns">${btn('rang', 'Rang de défense…')}${s.kind === 'pont' ? '' : btn('lever', 'Former une armée')}${btn('fiche', 'Ouvrir la fiche')}</div>`;
    };
    const pRoute = (q) => {
      const r = g.roadAt(q.a, q.b); if (!r) return ''; const u = g.roadUse(r), max = g.roadMax(r), tr = g.roadUp[Math.min(q.a, q.b) * 4096 + Math.max(q.a, q.b)], c = g.gcs?.find((x) => x.id === tr?.gc), P = { L: [[q.a, q.b]] };
      return `<h3>${esc(nomDe(q))}</h3><p class="small muted"><i class="trait" style="background:${TEINTE_ROUTE[r.l]}"></i>${ROAD[r.l].name} · ${n0(r.km)} km${r.rough ? ' de montagne' : ''} · charge <span class="${u.u > 1 ? 'neg' : ''}">${n0(u.l)} / ${n0(u.cap)}</span></p>${tr?.left ? `<p class="small">Travaux en cours${c ? ` : ${esc(c.nom)}` : `, encore ${tr.left} mois`}.</p>` : r.l >= max ? `<p class="small">${r.rough ? 'La montagne ne permet pas mieux.' : 'Déjà au mieux.'}</p>` : `<div class="btns">${ouv('route', P, `Passer en ${ROAD[r.l + 1].name.toLowerCase()}`, 'primary')}</div>`}<div class="btns">${btn('iti', 'Tout un itinéraire…', 'jusqu’à une autre ville')}${btn('m:fort', 'Un fort ici…', 'pour fermer la route')}</div>`;
    };
    const pFleuve = (q) => {
      const nav = portable(g, q.nom), C = (g.canaux_ || []).find((c) => c.brins && c.lit === q.nom && c.reste > 0), L = nav ? [] : g.arretsDe(q.nom), x = q.x != null ? unproject(q.x, q.y) : null, V = nav && x ? lieuNeuf(true) : null;
      return `<h3>${esc(q.nom)}</h3><p class="small muted">${nav ? 'Navigable : vos barges et vos marchands y passent.' : C ? `Travaux en cours, encore ${C.reste} mois au moins.` : 'Pas encore navigable. Une fois aménagé, les armées y prennent les barges et l’on peut y fonder des cités fluviales.'}</p>`
        + (nav ? (V ? `${V.P.ok || V.P.mere != null ? `${baptiser(V, true)}<p class="small muted">L’épingle montre l’endroit exact. Touchez l’eau ailleurs pour la déplacer.${relies(V.P)}</p>` : ''}<div class="btns">${ouv('cite', V.q, 'Fonder la cité ici', 'primary')}</div>` : '') : C ? '' : `${L.length ? `<div class="chips">${[[null, 'Tout le fleuve'], ...L.map((k) => [k, `Jusqu’à ${S[k].name}`])].map(([k, t]) => `<button data-cact="n:${k ?? ''}" class="${(A.nav ?? null) === k ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>` : ''}<div class="btns">${ouv('fleuve', { nom: q.nom, vers: A.nav ?? null }, 'Le rendre navigable', 'primary')}</div>`);
    };
    const pTerre = () => {
      const V = lieuNeuf(false), v = V.P, [lat, lon] = unproject(A.pt.x, A.pt.y), c = g.ouvragePlan('cite', { lat, lon });
      const T = A.mode !== 'ville' && g.regle >= 2 ? g.terreLibre(lat, lon) : { non: 1 }, terre = !T.non ? this.eclIci(lat, lon) : ''; if (A.mode === 'village') return this.eclIci(lat, lon);
      return `${terre}<h3>Fonder une ville ici</h3>${v.mere != null ? baptiser(V, false) : ''}<p class="small muted">${v.cote ? 'Au bord de la mer : la ville aura un port. ' : ''}${VILLE.colons} colons pour une ville (${n0(Math.floor(this.me().col || 0))} volontaires), aucun pour une cité fluviale. Touchez ailleurs pour déplacer l’épingle.${relies(v)}</p><div class="btns">${ouv('ville', V.q, 'Fonder une ville', 'primary')}${c.fleuve ? ouv('cite', { lat, lon }, `Cité fluviale sur ${esc(eauDite(c.fleuve))}`) : ''}${btn('m:fort', 'Un fort ici…')}</div>`;
    };
    const pFort = () => {
      const V = vise(), P = V.P, q = (t) => ({ ...V.q, t, colle: A.colle }), dit = P.sur || (P.R?.sur && P.R.km <= 7) ? `Il fermera ${esc(P.route || P.R.nom)} : une armée ennemie devra l’assiéger pour passer.` : P.R ? `Un chemin de ${n0(P.R.km)} km le reliera à ${esc(P.R.nom)}.` : '';
      return `<h3>${esc(P.mere != null ? V.nom : 'Fonder un fort')}</h3>${colleSeg()}<p class="small muted">${dit} Touchez ailleurs pour le déplacer.</p><div class="btns grille">${ouv('fort', q('fortin'), 'Fortin, défense I')}${ouv('fort', q('fort'), 'Fort, défense II et enceinte', 'primary')}</div><p class="small muted">Sans garnison, il retarde l’ennemi quelques mois. Une fois bâti, vous pouvez le renforcer et lui donner un rang de défense pour qu’on y poste des troupes.</p>`;
    };
    const colleSeg = () => `<div class="seg">${btn('colle:1', 'Coller aux routes', '', A.colle ? 'on' : '')}${btn('colle:0', 'Emplacement libre', '', A.colle ? '' : 'on')}</div>`;
    const pPlusieurs = () => {
      const V = A.sel.filter((q) => q.t === 'ville' && mien(q.i)).map((q) => q.i), R = A.sel.filter((q) => q.t === 'route').map((q) => [q.a, q.b]);
      if (!A.sel.length) return '<p class="small">Touchez des villes et des routes pour les ajouter.</p>';
      return `<h3>${[V.length ? pl(V.length, 'ville') : '', R.length ? pl(R.length, 'route') : ''].filter(Boolean).join(' et ') || 'Rien à vous'}</h3><div class="btns grille">${V.length ? `${ouv('lot', { L: V.map((i) => [i, 'def']) }, 'Monter les défenses')}${ouv('lot', { L: V.map((i) => [i, 'wall']) }, 'Monter les enceintes')}${btn('masse', 'Autres ordres groupés…')}${btn('rangs', 'Rang de défense…')}` : ''}${R.length ? ouv('route', { L: R }, 'Refaire ces routes', 'primary') : ''}</div><div class="btns">${btn('vide', 'Tout décocher')}</div>`;
    };
    const NOMM = { fort: 'Fonder un fort', village: 'Ouvrir une terre', ville: 'Fonder une ville', cite: 'Fonder une cité fluviale', lien: 'Relier par une route', canal: 'Creuser un canal', fleuve: 'Rendre un fleuve navigable', iti: 'Refaire tout un itinéraire' };
    const carte = openCarte(g, {
      get title() { return A.mode ? NOMM[A.mode] : 'Carte des décisions'; },
      hint: () => (A.mode === 'lien' || A.mode === 'canal' || A.mode === 'iti' ? (A.de == null ? 'Touchez le lieu de départ.' : A.vers == null ? 'Touchez le lieu d’arrivée.' : '') : A.mode === 'fort' ? (A.colle ? 'Touchez une route, ou près d’une route.' : 'Touchez l’emplacement.') : A.mode === 'ville' || A.mode === 'village' ? 'Touchez l’emplacement.' : A.mode === 'cite' ? 'Touchez un fleuve bleu foncé ou un lac.' : A.mode === 'fleuve' ? 'Touchez un fleuve bleu pâle.' : A.plus ? 'Touchez pour ajouter ou retirer.' : 'Touchez une ville, une route, un fleuve ou un terrain.'),
      terres: () => false, detail: true, sel: () => false, choix: () => A.sel, tete: () => (A.mode ? '<button data-cact="quit">Annuler</button>' : `<button data-cact="plus" class="${A.plus ? 'on' : ''}">Plusieurs</button>`),
      focus: sel ? (sel.t === 'ville' ? [S[sel.i]] : sel.t === 'route' ? [S[sel.a], S[sel.b]] : boiteFleuve(sel.nom)) : null,
      dots: () => (A.mode === 'lien' || A.mode === 'canal' ? (A.de == null ? [] : [{ i: A.de, on: true }, ...dest().map((i) => ({ i, on: i === A.vers }))]) : []),
      pin: () => { const V = vise(); return V && [...V.xy, V.P.mere != null ? V.nom : '', V.P.mere != null ? (V.fort ? (V.P.R ? [V.P.R] : []) : V.seul ? g.raccords(V.q.lat, V.q.lon) : g.cheminsNeufs(V.q.lat, V.q.lon)).map((s) => pointsAVenir(V.xy, [s.x, s.y])) : []]; },
      trait: () => {
        if ((A.mode === 'lien' || A.mode === 'canal') && A.vers != null) { const D = g.ouvragePlan(A.mode, { i: A.de, j: A.vers }).dep; const b = D ? [[D.x, D.y], [S[D.vers].x, S[D.vers].y]] : [[S[A.de].x, S[A.de].y], [S[A.vers].x, S[A.vers].y]]; return A.mode === 'lien' ? pointsAVenir(...b) : b; }
        const q = un(); if (q?.t === 'fleuve' && !portable(g, q.nom)) { const P = g.ouvragePlan('fleuve', { nom: q.nom, vers: A.nav ?? null }); return P.brins ? g.tracesCanal({ brins: P.brins }) : null; } return null;
      },
      tapObjet: (L, p) => {
        A.bat = A.rang = false; A.nav = null; A.nk = 0;
        if (A.mode === 'lien' || A.mode === 'canal' || A.mode === 'iti') {
          const v = L.find((q) => q.t === 'ville' && g.aMoi(S[q.i])); if (!v) return this.toast('Touchez un lieu à vous');
          if (A.de == null || (A.mode !== 'iti' && A.de === v.i)) { A.de = v.i; A.vers = null; A.sel = [v]; return; }
          if (A.mode !== 'iti' && !dest().includes(v.i)) return this.toast(g.ouvragePlan(A.mode, { i: A.de, j: v.i }).reason || 'Impossible', 2800);
          A.vers = v.i; A.sel = A.mode === 'iti' ? g.landPath(A.de, v.i).map((r) => ({ t: 'route', a: r.a, b: r.b })) : [v]; if (A.mode === 'iti' && !A.sel.length) { A.vers = null; A.sel = [{ t: 'ville', i: A.de }]; this.toast('Aucun chemin par terre'); } return;
        }
        if (A.mode === 'fleuve' || A.mode === 'cite') { const F = L.filter((q) => q.t === 'fleuve' && !(q.lac && A.mode === 'fleuve')), f = (A.mode === 'cite' && F.find((q) => portable(g, q.nom))) || F[0]; if (!f) return this.toast(A.mode === 'cite' ? 'Touchez un fleuve ou un lac' : 'Touchez un fleuve'); A.sel = [f]; A.pt = { ...p, x: f.x, y: f.y }; if (A.mode === 'cite') setTimeout(() => carte.proche(f)); return; }
        if (A.mode === 'fort') { A.pt = p; A.sel = []; const V = vise(); setTimeout(() => carte.proche({ ...p, x: V.xy[0], y: V.xy[1] })); return; }
        if (A.mode === 'ville' || A.mode === 'village') { if (!p.terre) return this.toast('C’est la mer');  A.pt = p; A.sel = []; setTimeout(() => carte.proche(p)); return; }
        if (A.plus) { const q = L.find((x) => x.t !== 'fleuve'); if (!q) return; const k = A.sel.findIndex((x) => pareil(x, q)); if (k >= 0) A.sel.splice(k, 1); else A.sel.push(q); return; }
        A.ici = L; if (L.length) { A.sel = [L[0]]; A.pt = p; } else { A.sel = []; A.pt = p.terre ? p : null; }
      },
      panel: () => {
        if (A.mode === 'lien' || A.mode === 'canal') { if (A.de == null) return ''; if (A.vers == null) return `<p class="small">Depuis <b>${esc(S[A.de].name)}</b> : ${pl(dest().length, 'lieu').replace(/s$/, 'x')} à portée, cerclés de vert.</p>`; return `<h3>${esc(S[A.de].name)} – ${esc(S[A.vers].name)}</h3>${((D) => (D ? `<p class="small muted">Elle part de ${esc(D.nom)}, au plus près de ${esc(S[D.vers].name)}.</p>` : ''))(g.ouvragePlan(A.mode, { i: A.de, j: A.vers }).dep)}<div class="btns">${ouv(A.mode, { i: A.de, j: A.vers }, A.mode === 'lien' ? 'Construire la route' : 'Creuser le canal', 'primary')}</div>`; }
        if (A.mode === 'iti') { if (A.vers == null) return A.de == null ? '' : `<p class="small">Depuis <b>${esc(S[A.de].name)}</b>.</p>`; const R = A.sel.map((q) => [q.a, q.b]); return `<h3>${esc(S[A.de].name)} – ${esc(S[A.vers].name)}</h3><p class="small muted">${pl(R.length, 'tronçon')} · ${n0(R.reduce((a, [x, y]) => a + (g.roadAt(x, y)?.km || 0), 0))} km</p><div class="btns">${ouv('route', { L: R, nom: `Itinéraire ${S[A.de].name} – ${S[A.vers].name}` }, 'Monter chaque tronçon d’un niveau', 'primary')}</div>`; }
        if (A.mode === 'fort') return A.pt ? pFort() : colleSeg();
        if (A.plus) return pPlusieurs();
        const q = un(), autres = A.ici.length > 1 ? `<div class="chips">${A.ici.map((x, k) => `<button data-cact="o:${k}" class="${q && pareil(x, q) ? 'on' : ''}">${ico(x)} ${esc(nomDe(x))}</button>`).join('')}</div>` : '';
        if (q) return autres + (q.t === 'ville' ? pVille(q.i) : q.t === 'route' ? pRoute(q) : pFleuve(q));
        if (A.pt) return pTerre(); if (A.mode) return '';
        const W = g.warGroups?.() || [];
        return `<div class="btns grille">${['lien', 'canal', 'fleuve', ...(g.regle >= 2 ? ['village'] : []), 'ville', 'cite', 'fort', 'iti'].map((k) => btn(`m:${k}`, NOMM[k])).join('')}</div><div class="btns">${btn('prov', 'Provinces')}${btn('rally', 'Rassembler')}${W.map((G) => btn(`paix:${G.lead}`, `Paix avec ${esc(POLITIES[G.lead].short)}`)).join('')}</div><p class="small muted">Routes : ${ROAD.map((r, i) => `<span class="nw"><i class="trait" style="background:${TEINTE_ROUTE[i]};height:${2 + i}px"></i>${r.name.toLowerCase()}</span>`).join(' ')}</p>`;
      },
      act: (k, b) => {
        if (b.dataset.why) return this.toast(b.dataset.why, 2800); const q = un(), [c, v] = [k.split(':')[0], k.slice(k.indexOf(':') + 1)], sortir = () => $('carte').remove();
        if (k === 'nom') { A.nk++; return; } if (k === 'nomS') { A.ns = (A.ns || (vise() && (A.mode === 'cite' || q?.t === 'fleuve') ? 'pays' : 'colons')) === 'pays' ? 'colons' : 'pays'; A.nk = 0; return; }
        if (k === 'plus') { A.plus = !A.plus; A.ici = []; A.pt = null; A.sel = A.sel.filter((x) => x.t !== 'fleuve'); if (!A.plus) A.sel = A.sel.slice(0, 1); }
        else if (k === 'quit') { remise(); A.sel = []; A.pt = null; } else if (k === 'vide') A.sel = [];
        else if (c === 'o') { A.sel = [A.ici[+v]]; A.bat = A.rang = false; } else if (k === 'bat') A.bat = !A.bat; else if (k === 'rang') A.rang = !A.rang; else if (c === 'n') A.nav = v === '' ? null : +v;
        else if (c === 'colle') A.colle = v === '1';
        else if (c === 'm') { A.mode = v; A.ici = []; if (v !== 'fort') A.pt = null; A.vers = null; A.de = (v === 'lien' || v === 'canal') && q?.t === 'ville' && mien(q.i) ? q.i : null; if (A.de == null) A.sel = []; if (A.de != null) { const L = dest(); if (!L.length) { this.toast('Aucun de vos lieux n’est à portée'); remise(); } else carte.vers([S[A.de], ...L.map((i) => S[i])], 400); } }
        else if (k === 'iti') { const r = q; A.mode = 'iti'; A.de = mien(r.a) ? r.a : mien(r.b) ? r.b : null; A.vers = null; A.sel = A.de == null ? [] : [{ t: 'ville', i: A.de }]; }
        else if (c === 'r') { g.setRank(q.i, v); this.renderer.requestDraw(); } else if (c === 'occ') { this.toast(g.setRank(q.i, v) ? `${S[q.i].name} est à vous` : 'Impossible'); this.renderer.requestDraw(); }
        else if (k === 'fiche') { sortir(); this.goSite(q.i); } else if (k === 'lever') { sortir(); this.cityTab = 'arm'; this.muster = q.i; this.goSite(q.i); }
        else if (k === 'diplo') { sortir(); this.diploTarget = S[q.i].owner; g.selected = null; this.open('diplo'); }
        else if (k === 'masse') { this.showMass(new Set(A.sel.filter((x) => x.t === 'ville' && mien(x.i)).map((x) => x.i)), 'Ordres groupés'); }
        else if (k === 'rangs') { sortir(); this.multi = new Set(A.sel.filter((x) => x.t === 'ville' && mien(x.i)).map((x) => x.i)); this.rangMany = true; g.selected = null; this.open('rang'); this.renderBulk(); }
        else if (k === 'prov') this.openProvinces(); else if (k === 'rally') { sortir(); this.acts.rallyOpen.call(this, {}); } else if (c === 'paix') this.openPaix(v);
      },
      onClose: () => { this.atl = null; this.renderSheet(); this.renderer.requestDraw(); },
    });
    this.atlRedraw = (garde) => { if ($('carte') && this.atl === A) { if (garde === true) return carte.redraw(true); portee = null; remise(); if (A.pt && !A.sel.length) A.pt = null; carte.redraw(true); } };
  },
};

/** Les actions de ces écrans (voir `acts` dans ui.js). */
export const actsChantiers = (g) => ({
  fin(d, el) { if (el.dataset.why) return this.toast(el.dataset.why, 2800); this.openFin(d.k, JSON.parse(d.q), d.at ? () => this.atlRedraw?.() : null); },
  finPart(d) { const F = this.fin; F.part = Number(d.v); const a = F.cost * F.part; if (F.par === 'or' && this.me().gold < a && g.lenders().some((x) => !x.why) && g.debtRoom() >= a) F.par = 'credit'; if (F.par === 'credit' && this.me().gold >= a && g.debtRoom() < a) F.par = 'or'; this.finWrite(); },
  finBud(d) { const F = this.fin, b = F.budget || 0; F.budget = d.v === 'vite' ? null : d.v === '-' ? Math.max(500, b - 500) : d.v === '+' ? b + 500 : Number(d.v); this.finWrite(); },
  finGar(d) { this.fin.garde = Number(d.v); this.finWrite(); },
  finSuite(d) { this.openFinSuite(d.id); },
  finPj(d) { const p = g.projets_.find((x) => x.id === d.id); if (p) this.openFinProjet(p); },
  pjPause(d) { const p = g.projets_.find((x) => x.id === d.id); if (p) g.projetRegler(p.id, { pause: !p.pause }); this.renderSheet(); },
  finPar(d, el) { if (el.dataset.why) return this.toast(el.dataset.why, 3000); this.fin.par = d.v; this.finWrite(); },
  finDe(d) { this.fin.de = d.v; this.finWrite(); },
  finAns(d) { this.fin.ans = Number(d.v); this.finWrite(); },
  finCor() { this.fin.corvee = !this.fin.corvee; this.finWrite(); },
  finNon() { this.finFerme(); },
  finOk() {
    const F = this.fin, M = this.finMois(); if (M.mois == null) return this.toast(F.budget === 0 ? 'Il faut de l’or ou des bras pour ce qui n’est pas payé' : 'L’or reste sous la réserve : baissez-la, ou ajoutez des bras', 3000); let r, neuf = null;
    const G = F.part >= 1 ? { ...F, men: 0, viv: 0, corvee: false, pris: 0 } : F;
    if (F.t === 'ouvrage') r = g.financer(F.k, F.q, G); else if (F.t === 'chantier') r = g.financerSuite(F.id, G); else { neuf = F.adopter?.(); r = g.financerProjet(neuf ? neuf.id : F.id, G); if (!r.ok && neuf) g.projetRegler(neuf.id, { stop: 1 }); }
    if (!r.ok) return this.toast(r.reason, 3000); if (F.part < 1 && F.budget !== 0) this.finDef = { budget: F.budget, garde: F.garde }; this.finFerme();
    this.toast(F.t === 'ouvrage' ? `${r.nom} : le chantier est ouvert` : F.t === 'projet' && (F.tr.length || neuf) ? (r.ouverts.length ? `${pl(r.ouverts.length, 'chantier')} ${r.ouverts.length > 1 ? 'ouverts' : 'ouvert'}` : 'C’est lancé : la suite dès que l’or ou les travaux précédents le permettent') : 'Financement réglé', 2800); if (F.apres) F.apres(neuf); this.renderSheet(); this.renderer.requestDraw();
  },
  atlas(d) { const s = d.i != null && d.i !== '' ? { t: 'ville', i: Number(d.i) } : null; { const m = $('layerMenu'); if (m) m.hidden = true; } this.openAtlas(d.m || null, s); },
  trAll(d) { this.trAll = d.k; this.renderSheet(); },
  faubAll() { this.faubAll = true; this.renderSheet(); },
  gcVoir(d) { const c = g.gcs.find((x) => x.id === d.id); if (c?.site != null) this.goSite(c.site); },
  gcStop(d) { if (!window.confirm('Abandonner ce chantier ? Ce qui y a été mis est perdu ; les soldats rentrent.')) return; g.gcAbandon(d.id); this.renderSheet(); this.renderer.requestDraw(); },
});
export const inpChantiers = () => ({
  finMen(d, v) { this.fin.men = Number(v); $('modal').querySelector('[data-fin=men]').textContent = n0(this.fin.men); $('modal').querySelector('.fin-bilan').innerHTML = this.finBilan(); },
  finPris(d, v) { this.fin.pris = Number(v); $('modal').querySelector('[data-fin=pris]').textContent = n0(this.fin.pris); $('modal').querySelector('.fin-bilan').innerHTML = this.finBilan(); },
  finViv(d, v) { this.fin.viv = Number(v); $('modal').querySelector('[data-fin=viv]').textContent = n0(this.fin.viv); $('modal').querySelector('.fin-bilan').innerHTML = this.finBilan(); },
});
