// Grands chantiers à l'écran : la fenêtre de financement, l'onglet Travaux, et la carte des décisions où villes, routes et fleuves se touchent.
import { openCarte } from './carte.js';
import { portable, boiteFleuve, TEINTE_ROUTE } from './carte_detail.js';
import { GC, FAUBOURG } from './engine/chantiers.js';
import { ROAD } from './engine/routes.js';
import { RANGS } from './engine/places.js';
import { PRET_ANS } from './engine/dettes.js';
import { NETS } from './data/reseaux.js';
import { VILLE, CITE, LIEN } from './engine/implantations.js';
import { CANAL, LIT } from './engine/canaux.js';
import { CATS } from './data/slots.js';
import { project, unproject } from './geo.js';
import { KM } from './engine/util.js';
import { POLITIES } from './data/polities.js';
import { catIcon } from './icons.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n0 = (v) => Math.round(v).toLocaleString('fr-FR'), pl = (n, w) => `${n0(n)} ${w}${n > 1 ? 's' : ''}`;
const duree = (m) => (m == null ? 'à l’arrêt' : m < 24 ? `${m} mois` : `${Math.floor(m / 12)} ans${m % 12 ? ` et ${m % 12} mois` : ''}`);
const json = (q) => esc(JSON.stringify(q));
const PARTS = [[0, 'Rien'], [0.25, 'Un quart'], [0.5, 'La moitié'], [1, 'Tout']];

export const CHANTIERS_UI = {
  // ---------- financer ----------
  /** Un bouton d'ouvrage : on paie si l'on peut, sinon la fenêtre des moyens s'ouvre. */
  finBtn(k, q, txt, cls = 'mini') { return `<button class="${cls}" data-act="fin" data-k="${k}" data-q="${json(q)}">${txt}</button>`; },
  openFin(k, q, apres = null) {
    const g = this.g, P = g.ouvragePlan(k, q); if (!P.ok) return this.toast(P.reason, 2800);
    const L = g.lenders().filter((x) => !x.why), riche = this.me().gold >= P.cost, credit = L.length && g.debtRoom() >= P.cost;
    const bras = g.brasLibres(P.site).reduce((a, e) => a + e.u.men, 0);
    this.fin = { k, q, P, apres, part: riche || credit ? 1 : 0, par: riche ? 'or' : credit ? 'credit' : 'or', de: L[0]?.from, ans: 20, bras, men: 0, viv: 0, corvee: false };
    this.fin.men = this.finVoulus(); $('modal').hidden = false; this.finWrite();
  },
  /** Les hommes qu'il faut pour finir dans le temps le plus court. */
  finVoulus() { const F = this.fin, reste = F.P.cost * (1 - F.part); return Math.min(F.bras, Math.ceil(reste / F.P.months / GC.soldat) * 1000); },
  finMois() {
    const g = this.g, F = this.fin, reste = F.P.cost * (1 - F.part), a = F.men / 1000 * GC.soldat + F.viv * GC.vivre + (F.corvee ? g.corveeOr(F.P.site) : 0);
    return { a, mois: reste <= 0 ? F.P.months : a > 0 ? Math.max(F.P.months, Math.ceil(reste / a)) : null };
  },
  finBilan() {
    const g = this.g, F = this.fin, M = this.finMois(), a = Math.round(F.P.cost * F.part), T = [];
    if (a && F.par === 'or') T.push(`<b>${n0(a)} or</b> tout de suite`);
    if (a && F.par === 'credit') { const t = g.pretDe(F.de, a, F.ans); T.push(`<b>${n0(t.pay)} or par mois</b> pendant ${F.ans} ans`); }
    if (a && F.par === 'conc') { const c = g.concession20(F.k, a); if (c.ok) T.push(`<b>${String(Math.round(1000 * c.pc) / 10).replace('.', ',')} %</b> de vos gains marchands pendant ${GC.ans} ans (environ ${n0(c.mois)} or par mois)`); }
    if (F.part < 1) { if (F.men) T.push(`<b>${n0(F.men)} soldats</b> loin de leurs garnisons`); if (F.viv) T.push(`<b>${n0(F.viv)} vivres</b> par mois`); if (F.corvee) T.push(`contentement <b>−${GC.humeur}</b> dans la province`); }
    return `<p class="fin-fin ${M.mois == null ? 'neg' : ''}">${M.mois == null ? 'Il faut des bras pour ce qui n’est pas payé.' : `Achevé en <b>${duree(M.mois)}</b> environ`}</p>${T.length ? `<p class="small">Il vous en coûte : ${T.join(' · ')}.</p>` : ''}`;
  },
  finHtml() {
    const g = this.g, F = this.fin, P = F.P, or = this.me().gold, a = Math.round(P.cost * F.part), seg = (L, cur, act) => `<div class="seg">${L.map(([v, n, why]) => `<button data-act="${act}" data-v="${v}" class="${String(v) === String(cur) ? 'on' : ''} ${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${n}</button>`).join('')}</div>`;
    const L = g.lenders(), ok = L.filter((x) => !x.why), C = g.concession20(F.k, a || P.cost), room = g.debtRoom();
    let b = `<div class="dlg fin"><h3>${esc(P.nom)}</h3><p class="muted small">${n0(P.cost)} or de travaux · ${duree(P.months)} au plus vite · trésor ${n0(or)} or</p>`;
    b += `<h4>Ce que vous payez</h4>${seg(PARTS, F.part, 'finPart')}`;
    if (F.part > 0) {
      b += seg([['or', 'Comptant', or < a ? `Il manque ${n0(a - or)} or` : ''], ['credit', 'À crédit', !ok.length ? L[0]?.why || 'Personne pour vous prêter' : room < a ? `Vous pouvez encore emprunter ${n0(room)} or` : ''], ['conc', 'Concession', C.ok ? '' : C.reason]], F.par, 'finPar');
      if (F.par === 'credit' && ok.length) b += `<div class="chips">${ok.map((x) => `<button data-act="finDe" data-v="${x.from}" class="${x.from === F.de ? 'on' : ''}">${esc(x.from === 'metro' ? 'Métropole' : NETS[x.from].name)}</button>`).join('')}</div>${seg(PRET_ANS.map((n) => [n, `${n} ans`]), F.ans, 'finAns')}`;
      if (F.par === 'conc' && C.ok) b += `<p class="small">${esc(NETS[C.net].full)} avancent tout l’or, puis gardent une part de vos gains marchands. Moins vous commercez, moins vous leur devez.</p>`;
    }
    if (F.part < 1) {
      const cor = g.corveeOr(P.site), gr = Math.floor(this.me().granary || 0), vmax = Math.max(0, Math.min(gr, Math.ceil((P.cost * (1 - F.part)) / P.months / GC.vivre / 100) * 100));
      b += `<h4>Qui bâtit le reste</h4><div class="fin-l"><div class="row"><span><b>Soldats</b><br><small class="muted">${n0(F.bras)} au-delà de vos quotas, dans ces terres</small></span><b data-fin="men">${n0(F.men)}</b></div>${F.bras >= 100 ? `<input type="range" min="0" max="${F.bras}" step="${F.bras > 20000 ? 1000 : 100}" value="${F.men}" data-inp="finMen">` : ''}</div>`;
      b += `<div class="fin-l"><div class="row"><span><b>Ouvriers nourris</b><br><small class="muted">vivres du grenier par mois · ${n0(gr)} en réserve</small></span><b data-fin="viv">${n0(F.viv)}</b></div>${vmax >= 100 ? `<input type="range" min="0" max="${vmax}" step="100" value="${F.viv}" data-inp="finViv">` : ''}</div>`;
      b += `<label class="chk row"><span><b>Corvée</b><br><small class="muted">les habitants de la province : ${n0(cor)} or de travaux par mois, contentement −${GC.humeur}</small></span><input type="checkbox" data-act="finCor" ${F.corvee ? 'checked' : ''}></label>`;
    }
    return b + `<div class="fin-pied"><div class="fin-bilan">${this.finBilan()}</div><div class="btns"><button data-act="finNon">Annuler</button><button class="primary grow" data-act="finOk">Ouvrir le chantier</button></div></div></div>`;
  },
  finWrite() { const d = $('modal').querySelector('.dlg.fin'), y = d?.scrollTop || 0; $('modal').innerHTML = this.finHtml(); $('modal').querySelector('.dlg').scrollTop = y; },
  finFerme() { $('modal').hidden = true; $('modal').innerHTML = ''; this.fin = null; },

  // ---------- onglet Travaux ----------
  /** Un grand chantier ouvert : où il en est, et ce qu'on y met. */
  gcCard(c) {
    const g = this.g, A = g.gcApport(c), n = g.gcMen(c), r = g.gcReste(c), pc = Math.min(100, Math.round(100 * c.fait / c.cost)), libres = g.brasLibres(c.site).reduce((a, e) => a + e.u.men, 0), fini = c.fait >= c.cost, s = g.sites[c.site], bloc = s && (s.owner !== g.player || s.siege);
    const pas = Math.max(1000, Math.round(n / 4 / 1000) * 1000), ok = g.lenders().some((x) => !x.why), du = Math.ceil(c.cost - c.fait);
    return `<div class="card gc"><div class="row link" data-act="gcVoir" data-id="${c.id}"><span class="grow"><b>${esc(c.nom)}</b><small class="${r == null || bloc ? 'neg' : 'muted'}">${bloc ? 'arrêté : il faut tenir la ville de départ, sans siège' : r == null ? 'à l’arrêt : personne n’y travaille' : `encore ${duree(r)}`}</small></span><b>${pc} %</b></div><span class="vbar big"><i style="width:${pc}%"></i></span>`
      + (fini ? '<p class="small muted">Tout est payé, les travaux s’achèvent.</p>' : `<p class="small muted">${n0(c.fait)} sur ${n0(c.cost)} or de travaux · +${n0(A.total)} par mois${c.morts ? ` · ${n0(c.morts)} hommes morts à la tâche` : ''}</p>
        <div class="row"><span><b>${n0(n)} soldats</b><small>${n0(libres)} disponibles</small></span><span class="btns"><button class="mini" data-act="gcMen" data-id="${c.id}" data-n="${Math.max(0, n - pas)}" ${n ? '' : 'disabled'}>−</button><button class="mini" data-act="gcMen" data-id="${c.id}" data-n="${n + pas}" ${libres ? '' : 'disabled'}>＋ ${n0(pas)}</button></span></div>
        <div class="row"><span><b>${n0(c.viv || 0)} vivres</b><small>par mois, ${n0(this.me().granary || 0)} au grenier</small></span><span class="btns"><button class="mini" data-act="gcViv" data-id="${c.id}" data-n="${Math.max(0, (c.viv || 0) - 500)}" ${c.viv ? '' : 'disabled'}>−</button><button class="mini" data-act="gcViv" data-id="${c.id}" data-n="${(c.viv || 0) + 500}">＋ 500</button></span></div>
        <div class="btns"><button data-act="gcCor" data-id="${c.id}" class="${c.corvee ? 'on' : ''}">Corvée${c.corvee ? ' en cours' : ''}</button><button data-act="gcPaye" data-id="${c.id}">Payer ${n0(Math.min(du, Math.max(0, this.me().gold)))} or</button>${ok ? `<button data-act="gcCredit" data-id="${c.id}">Finir à crédit</button>` : ''}</div>`)
      + `<div class="btns"><button class="danger" data-act="gcStop" data-id="${c.id}">Abandonner</button></div></div>`;
  },
  tEncours() {
    const g = this.g, L = g.enTravaux(), G = (g.gcs || []).filter((c) => !c.pj), PJ = new Set((g.gcs || []).filter((c) => c.pj).map((c) => c.id)), K = { eau: 'Fleuves et canaux', route: 'Routes', ville: 'Villes nouvelles', bati: 'Bâtiments et fortifications', terre: 'Terres nouvelles', garnison: 'Par vos garnisons, sans frais' }, conc = g.concessions();
    let b = `<div class="btns col"><button class="primary" data-act="atlas">🗺 Ouvrir la carte des décisions<br><small>touchez une ville, une route ou un fleuve pour voir ce qu’on peut y faire</small></button><button data-act="logi">🧭 Vue logistique<br><small>temps de trajet dans tout le royaume, et ce qui les raccourcirait</small></button><button data-act="logi" data-p="tous">🌊 Grands projets<br><small>fleuves, canaux, cités et grandes routes, par tronçons et à votre rythme</small></button><button data-act="logi" data-p="dessin">✏️ ${g.brouillon ? 'Reprendre mon projet' : 'Dessiner mon projet'}<br><small>tracez vos canaux sur la carte, l’effet s’affiche en direct</small></button></div>`;
    const PR = g.projets_ || []; if (PR.length) b += `<h4>Grands projets <small class="muted">${PR.length}</small></h4>${PR.map((p) => { const X = g.etatProjet(p); return `<div class="row link" data-act="logi" data-p="${p.id}"><span class="grow"><b>${esc(p.nom)}</b><small>${X.faits} sur ${p.L.length} achevés${!p.tr.some((t) => t.on) ? ' · pas encore lancé' : p.pause ? ' · en pause' : p.budget ? ` · ${n0(p.budget)} or par tour` : ''}${p.pause || !p.tr.some((t) => t.on) ? '' : X.suivant ? ` · prochain : ${esc(X.suivant.w.nom)}` : ''}</small></span><b>${n0(X.reste)} or</b></div>`; }).join('')}`;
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
  /** Fonder et agrandir : tout ce qui se choisit sur la carte. */
  tFonder() {
    const g = this.g, F = g.sites.filter((s) => s.owner === g.player && s.kind === 'ville').map((s) => [s, g.faubourgPlan(s.index)]).filter(([, p]) => p.cost).sort((a, b) => b[0].pop - a[0].pop), line = (k, t, sub) => `<div class="row"><span class="grow"><b>${t}</b><small>${sub}</small></span><button class="mini" data-act="atlas" data-m="${k}">Sur la carte…</button></div>`;
    return `<h4>Fonder</h4>${line('ville', 'Une ville', `${VILLE.colons} colons, ${n0(VILLE.or)} or, ${VILLE.mois} mois · ${n0(Math.floor(this.me().col || 0))} volontaires`)}${line('cite', 'Une cité fluviale', `sans colons, ${n0(CITE.or)} or, ${CITE.mois} mois · sur un fleuve navigable`)}`
      + `<h4>Relier</h4>${line('lien', 'Deux villes par une route neuve', `${LIEN.or} or pour 100 km, ${LIEN.max} km au plus`)}${line('canal', 'Deux villes par un canal', `${CANAL.or} or par km, ${CANAL.max} km au plus`)}${line('fleuve', 'Un fleuve pour les barges', `${LIT.or} or par km, tout le fleuve ou jusqu’à une ville`)}`
      + `<h4>Quartiers neufs <small class="muted">${F.length} possibles</small></h4><p class="muted small">Un emplacement de plus (quatre au plus par ville) et de la place pour ${n0(FAUBOURG.place)} habitants. Deux par ville.</p>${F.slice(0, this.faubAll ? 200 : 8).map(([s, p]) => `<div class="row"><span class="grow link" data-act="goBat" data-i="${s.index}"><b>${esc(s.name)}</b><small>${n0(s.pop)} hab. · ${s.slots} emplacement${s.slots > 1 ? 's' : ''}</small></span>${this.finBtn('faubourg', { i: s.index }, `${n0(p.cost)} or`)}</div>`).join('')}${F.length > 8 && !this.faubAll ? `<button data-act="faubAll">Voir les ${F.length - 8} autres</button>` : ''}`;
  },

  // ---------- la carte des décisions ----------
  /** m : ce qu'on vient y faire ('ville', 'cite', 'lien', 'canal', 'fleuve'), sel : objet déjà choisi. */
  openAtlas(m = null, sel = null) {
    const g = this.g, me = g.player, S = g.sites, A = this.atl = { sel: sel ? [sel] : [], ici: [], pt: null, mode: m, de: null, vers: null, plus: false, bat: false, nav: null, nk: 0, ns: null };
    const mien = (i) => S[i].owner === me, un = () => (A.sel.length === 1 ? A.sel[0] : null), pareil = (a, b) => a.t === b.t && (a.t === 'ville' ? a.i === b.i : a.t === 'route' ? a.a === b.a && a.b === b.b : a.nom === b.nom);
    const nomDe = (q) => (q.t === 'ville' ? S[q.i].name : q.t === 'route' ? `${S[q.a].name} – ${S[q.b].name}` : q.nom), ico = (q) => ({ ville: '⌂', route: '═', fleuve: '≈' })[q.t];
    const remise = () => { A.mode = null; A.de = A.vers = null; A.bat = false; };
    // les villes qu'on peut relier d'ici, avec leur plan (calculées une fois par départ)
    let portee = null; const dest = () => { const cle = `${A.mode}|${A.de}|${this.me().gold > 0}`; if (portee?.cle === cle) return portee.L; const L = A.de == null ? [] : S.filter((x) => x.owner === me && x.index !== A.de && x.kind !== 'mer' && x.kind !== 'pont' && Math.hypot(x.x - S[A.de].x, x.y - S[A.de].y) * KM < 460 && g.ouvragePlan(A.mode, { i: A.de, j: x.index }).ok).map((x) => x.index); portee = { cle, L }; return L; };
    const btn = (k, t, sub = '', cls = '', why = '') => `<button data-cact="${k}" class="${cls} ${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${t}${sub ? `<br><small>${sub}</small>` : ''}</button>`;
    const prix = (P) => (P.ok ? `${n0(P.cost)} or · ${duree(P.months)}` : P.reason), ouv = (k, q, t, cls = '') => { const P = g.ouvragePlan(k, q); return `<button data-act="fin" data-at="1" data-k="${k}" data-q="${json(q)}" class="${cls} ${P.ok ? '' : 'dis'}" ${P.ok ? '' : `data-why="${esc(P.reason)}"`}>${t}<br><small>${esc(prix(P))}</small></button>`; };

    /** L'emplacement visé : une ville sur la terre, ou une cité posée au plus près sur le fleuve ; avec son nom. */
    const lieuNeuf = (fluv) => {
      if (!A.pt) return null; const [lat, lon] = unproject(A.pt.x, A.pt.y), P = g.ouvragePlan(fluv ? 'cite' : 'ville', { lat, lon }), nom = g.nomVille(P.lat ?? lat, P.lon ?? lon, P.cote, me, { fluv, k: A.nk, style: A.ns || undefined });
      return { P, q: { lat: P.lat ?? lat, lon: P.lon ?? lon, nom }, nom, xy: project(P.lat ?? lat, P.lon ?? lon) };
    };
    const vise = () => { const q = un(); if (A.mode === 'cite' || (q?.t === 'fleuve' && portable(g, q.nom))) return lieuNeuf(true); return !A.sel.length && A.pt ? lieuNeuf(false) : null; };
    const baptiser = (X, fluv) => { const st = A.ns || (fluv ? 'pays' : 'colons'); return `<div class="row"><span class="grow"><b>${esc(X.nom)}</b><small>${st === 'pays' ? 'nom du pays' : 'nom donné par vos colons'}</small></span><button data-cact="nom">Autre nom</button><button data-cact="nomS">${st === 'pays' ? 'Nom de chez nous' : 'Nom du pays'}</button></div>`; };
    const relies = (P) => (P.mere == null ? '' : ` Des chemins la relieront à ${esc([S[P.mere], ...g.voisinsNeufs(P.lat, P.lon, P.mere)].map((s) => s.name).join(', ').replace(/, ([^,]*)$/, ' et $1'))}.`);
    const pVille = (i) => {
      const s = S[i], R = RANGS[s.rang], tete = `<h3>${esc(s.name)} <small class="own" style="background:${s.owner ? POLITIES[s.owner].css : '#777'}">${esc(s.owner ? POLITIES[s.owner].short : 'Libre')}</small></h3>`;
      if (s.owner !== me) {
        let b = tete + `<p class="small muted">${s.kind === 'pont' ? 'Pont ou passage' : pl(s.pop, 'habitant')}${esc(g.regions[s.region] ? ` · ${g.regions[s.region].name}` : '')}</p><div class="btns">${btn('fiche', 'Ouvrir la fiche')}`;
        if (g.claimable(s)) b += btn('occ:fort', 'Occuper', 'place forte') + btn('occ:cit', 'Occuper', 'citadelle'); if (s.owner) b += btn('diplo', 'Diplomatie'); return b + '</div>';
      }
      const men = g.menAt(s), W = g.nextWork(s);
      let b = tete + `<p class="small muted">${s.kind === 'pont' ? 'Pont' : `${pl(s.pop, 'habitant')} · contentement ${Math.round(s.content)}`} · ${n0(men)} hommes${R ? ` · ${R.name.toLowerCase()}` : ''}${s.queue.length ? ` · ${pl(s.queue.length, 'chantier')} en cours` : ''}</p>`;
      if (A.bat) {
        const L = ['res', 'urb', 'def', 'wall', 'rel', 'port', 'relais', 'quai'].map((c) => [c, g.canBuild(i, c, g.lvOf(s, c) + 1)]).filter(([, c]) => c.ok);
        return b + `<div class="btns col ords">${L.map(([c, P]) => `<button data-act="fin" data-at="1" data-k="lot" data-q="${json({ L: [[i, c]] })}">${CATS[c] ? catIcon(c, s.culture) + ' ' : ''}${esc(c === 'wall' ? 'Enceinte' : g.lvOf(s, c) ? g.slotLabel(s, c) : CATS[c]?.name || g.slotLabel(s, c))} → niveau ${g.lvOf(s, c) + 1}<br><small>${n0(P.cost)} or · ${P.months} mois · ${esc(g.effectText(s, c, g.lvOf(s, c), g.lvOf(s, c) + 1))}</small></button>`).join('') || '<p class="muted small">Rien à bâtir ici pour l’instant.</p>'}</div><div class="btns">${btn('bat', '‹ Retour')}</div>`;
      }
      if (A.rang) return b + `<div class="btns">${[['', 'Ordinaire'], ...Object.entries(RANGS).filter(([k]) => k !== 'bast' || s.coastal).map(([k, v]) => [k, v.name])].map(([k, n]) => btn(`r:${k}`, n, '', (s.rang || '') === k ? 'on' : '')).join('')}</div><p class="small muted">${R ? `${R.text[0].toUpperCase()}${R.text.slice(1)}.` : 'Les troupes y restent, sans priorité.'}</p><div class="btns">${btn('rang', '‹ Retour')}</div>`;
      if (s.kind !== 'pont') b += `<div class="btns grille">${btn('bat', 'Bâtir…')}${btn('m:lien', 'Relier par une route…')}${btn('m:canal', 'Creuser un canal…', '', '', g.riverOf(i) || s.lv.port > 0 ? '' : 'Il faut partir d’un fleuve ou d’un port')}${ouv('faubourg', { i }, 'Quartier neuf')}${s.lv.urb >= 4 && !s.monument ? ouv('monument', { i }, 'Grand monument') : ''}</div>`;
      else b += `<div class="btns">${btn('bat', 'Fortifier…')}</div>`;
      void W; return b + `<div class="btns">${btn('rang', 'Rang de défense…')}${s.kind === 'pont' ? '' : btn('lever', 'Former une armée')}${btn('fiche', 'Ouvrir la fiche')}</div>`;
    };
    const pRoute = (q) => {
      const r = g.roadAt(q.a, q.b); if (!r) return ''; const u = g.roadUse(r), max = g.roadMax(r), tr = g.roadUp[Math.min(q.a, q.b) * 4096 + Math.max(q.a, q.b)], c = g.gcs?.find((x) => x.id === tr?.gc), P = { L: [[q.a, q.b]] };
      return `<h3>${esc(nomDe(q))}</h3><p class="small muted"><i class="trait" style="background:${TEINTE_ROUTE[r.l]}"></i>${ROAD[r.l].name} · ${n0(r.km)} km${r.rough ? ' de montagne' : ''} · charge <span class="${u.u > 1 ? 'neg' : ''}">${n0(u.l)} / ${n0(u.cap)}</span></p>${tr?.left ? `<p class="small">Travaux en cours${c ? ` : ${esc(c.nom)}` : `, encore ${tr.left} mois`}.</p>` : r.l >= max ? `<p class="small">${r.rough ? 'La montagne ne permet pas mieux.' : 'Déjà au mieux.'}</p>` : `<div class="btns">${ouv('route', P, `Passer en ${ROAD[r.l + 1].name.toLowerCase()}`, 'primary')}</div>`}<div class="btns">${btn('iti', 'Tout un itinéraire…', 'jusqu’à une autre ville')}</div>`;
    };
    const pFleuve = (q) => {
      const nav = portable(g, q.nom), C = (g.canaux_ || []).find((c) => c.brins && c.lit === q.nom && c.reste > 0), L = nav ? [] : g.arretsDe(q.nom), x = q.x != null ? unproject(q.x, q.y) : null, V = nav && x ? lieuNeuf(true) : null;
      return `<h3>${esc(q.nom)}</h3><p class="small muted">${nav ? 'Navigable : vos barges et vos marchands y passent.' : C ? `Travaux en cours, encore ${C.reste} mois au moins.` : 'Pas encore navigable. Une fois aménagé, les armées y prennent les barges et l’on peut y fonder des cités fluviales.'}</p>`
        + (nav ? (V ? `${V.P.ok || V.P.mere != null ? `${baptiser(V, true)}<p class="small muted">L’épingle montre l’endroit exact. Touchez ailleurs sur le fleuve pour la déplacer.${relies(V.P)}</p>` : ''}<div class="btns">${ouv('cite', V.q, 'Fonder la cité ici', 'primary')}</div>` : '') : C ? '' : `${L.length ? `<div class="chips">${[[null, 'Tout le fleuve'], ...L.map((k) => [k, `Jusqu’à ${S[k].name}`])].map(([k, t]) => `<button data-cact="n:${k ?? ''}" class="${(A.nav ?? null) === k ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>` : ''}<div class="btns">${ouv('fleuve', { nom: q.nom, vers: A.nav ?? null }, 'Le rendre navigable', 'primary')}</div>`);
    };
    const pTerre = () => {
      const V = lieuNeuf(false), v = V.P, [lat, lon] = unproject(A.pt.x, A.pt.y), c = g.ouvragePlan('cite', { lat, lon });
      return `<h3>Fonder une ville ici</h3>${v.mere != null ? baptiser(V, false) : ''}<p class="small muted">${v.cote ? 'Au bord de la mer : la ville aura un port. ' : ''}${VILLE.colons} colons pour une ville (${n0(Math.floor(this.me().col || 0))} volontaires), aucun pour une cité fluviale. Touchez ailleurs pour déplacer l’épingle.${relies(v)}</p><div class="btns">${ouv('ville', V.q, 'Fonder une ville', 'primary')}${c.fleuve ? ouv('cite', { lat, lon }, `Cité fluviale sur ${esc(c.fleuve)}`) : ''}</div>`;
    };
    const pPlusieurs = () => {
      const V = A.sel.filter((q) => q.t === 'ville' && mien(q.i)).map((q) => q.i), R = A.sel.filter((q) => q.t === 'route').map((q) => [q.a, q.b]);
      if (!A.sel.length) return '<p class="small">Touchez des villes et des routes pour les ajouter.</p>';
      return `<h3>${[V.length ? pl(V.length, 'ville') : '', R.length ? pl(R.length, 'route') : ''].filter(Boolean).join(' et ') || 'Rien à vous'}</h3><div class="btns grille">${V.length ? `${ouv('lot', { L: V.map((i) => [i, 'def']) }, 'Monter les défenses')}${ouv('lot', { L: V.map((i) => [i, 'wall']) }, 'Monter les enceintes')}${btn('masse', 'Autres ordres groupés…')}${btn('rangs', 'Rang de défense…')}` : ''}${R.length ? ouv('route', { L: R }, 'Refaire ces routes', 'primary') : ''}</div><div class="btns">${btn('vide', 'Tout décocher')}</div>`;
    };
    const NOMM = { ville: 'Fonder une ville', cite: 'Fonder une cité fluviale', lien: 'Relier par une route', canal: 'Creuser un canal', fleuve: 'Rendre un fleuve navigable', iti: 'Refaire tout un itinéraire' };
    const carte = openCarte(g, {
      get title() { return A.mode ? NOMM[A.mode] : 'Carte des décisions'; },
      hint: () => (A.mode === 'lien' || A.mode === 'canal' || A.mode === 'iti' ? (A.de == null ? 'Touchez la ville de départ.' : A.vers == null ? 'Touchez la ville d’arrivée.' : '') : A.mode === 'ville' ? 'Touchez l’emplacement.' : A.mode === 'cite' ? 'Touchez un fleuve bleu foncé.' : A.mode === 'fleuve' ? 'Touchez un fleuve bleu pâle.' : A.plus ? 'Touchez pour ajouter ou retirer.' : 'Touchez une ville, une route, un fleuve ou un terrain.'),
      detail: true, sel: () => false, choix: () => A.sel, tete: () => (A.mode ? '<button data-cact="quit">Annuler</button>' : `<button data-cact="plus" class="${A.plus ? 'on' : ''}">Plusieurs</button>`),
      focus: sel ? (sel.t === 'ville' ? [S[sel.i]] : sel.t === 'route' ? [S[sel.a], S[sel.b]] : boiteFleuve(sel.nom)) : null,
      dots: () => (A.mode === 'lien' || A.mode === 'canal' ? (A.de == null ? [] : [{ i: A.de, on: true }, ...dest().map((i) => ({ i, on: i === A.vers }))]) : []),
      pin: () => { const V = vise(); return V && [...V.xy, V.P.mere != null ? V.nom : '', V.P.mere != null ? [S[V.P.mere], ...g.voisinsNeufs(V.q.lat, V.q.lon, V.P.mere)].map((s) => [s.x, s.y]) : []]; },
      trait: () => {
        if ((A.mode === 'lien' || A.mode === 'canal') && A.vers != null) return [[S[A.de].x, S[A.de].y], [S[A.vers].x, S[A.vers].y]];
        const q = un(); if (q?.t === 'fleuve' && !portable(g, q.nom)) { const P = g.ouvragePlan('fleuve', { nom: q.nom, vers: A.nav ?? null }); return P.brins ? g.tracesCanal({ brins: P.brins }) : null; } return null;
      },
      tapObjet: (L, p) => {
        A.bat = A.rang = false; A.nav = null; A.nk = 0;
        if (A.mode === 'lien' || A.mode === 'canal' || A.mode === 'iti') {
          const v = L.find((q) => q.t === 'ville' && mien(q.i) && S[q.i].kind !== 'pont'); if (!v) return this.toast('Touchez une ville à vous');
          if (A.de == null || (A.mode !== 'iti' && A.de === v.i)) { A.de = v.i; A.vers = null; A.sel = [v]; return; }
          if (A.mode !== 'iti' && !dest().includes(v.i)) return this.toast(g.ouvragePlan(A.mode, { i: A.de, j: v.i }).reason || 'Impossible', 2800);
          A.vers = v.i; A.sel = A.mode === 'iti' ? g.landPath(A.de, v.i).map((r) => ({ t: 'route', a: r.a, b: r.b })) : [v]; if (A.mode === 'iti' && !A.sel.length) { A.vers = null; A.sel = [{ t: 'ville', i: A.de }]; this.toast('Aucun chemin par terre'); } return;
        }
        if (A.mode === 'fleuve' || A.mode === 'cite') { const f = L.find((q) => q.t === 'fleuve'); if (!f) return this.toast('Touchez un fleuve'); A.sel = [f]; A.pt = { ...p, x: f.x, y: f.y }; if (A.mode === 'cite') setTimeout(() => carte.proche(f)); return; }
        if (A.mode === 'ville') { if (!p.terre) return this.toast('C’est la mer'); A.pt = p; A.sel = []; setTimeout(() => carte.proche(p)); return; }
        if (A.plus) { const q = L.find((x) => x.t !== 'fleuve'); if (!q) return; const k = A.sel.findIndex((x) => pareil(x, q)); if (k >= 0) A.sel.splice(k, 1); else A.sel.push(q); return; }
        A.ici = L; if (L.length) { A.sel = [L[0]]; A.pt = p; } else { A.sel = []; A.pt = p.terre ? p : null; }
      },
      panel: () => {
        if (A.mode === 'lien' || A.mode === 'canal') { if (A.de == null) return ''; if (A.vers == null) return `<p class="small">Depuis <b>${esc(S[A.de].name)}</b> : ${pl(dest().length, 'ville')} à portée, cerclées de vert.</p>`; return `<h3>${esc(S[A.de].name)} – ${esc(S[A.vers].name)}</h3><div class="btns">${ouv(A.mode, { i: A.de, j: A.vers }, A.mode === 'lien' ? 'Construire la route' : 'Creuser le canal', 'primary')}</div>`; }
        if (A.mode === 'iti') { if (A.vers == null) return A.de == null ? '' : `<p class="small">Depuis <b>${esc(S[A.de].name)}</b>.</p>`; const R = A.sel.map((q) => [q.a, q.b]); return `<h3>${esc(S[A.de].name)} – ${esc(S[A.vers].name)}</h3><p class="small muted">${pl(R.length, 'tronçon')} · ${n0(R.reduce((a, [x, y]) => a + (g.roadAt(x, y)?.km || 0), 0))} km</p><div class="btns">${ouv('route', { L: R, nom: `Itinéraire ${S[A.de].name} – ${S[A.vers].name}` }, 'Monter chaque tronçon d’un niveau', 'primary')}</div>`; }
        if (A.plus) return pPlusieurs();
        const q = un(), autres = A.ici.length > 1 ? `<div class="chips">${A.ici.map((x, k) => `<button data-cact="o:${k}" class="${q && pareil(x, q) ? 'on' : ''}">${ico(x)} ${esc(nomDe(x))}</button>`).join('')}</div>` : '';
        if (q) return autres + (q.t === 'ville' ? pVille(q.i) : q.t === 'route' ? pRoute(q) : pFleuve(q));
        if (A.pt) return pTerre(); if (A.mode) return '';
        const W = g.warGroups?.() || [];
        return `<div class="btns grille">${['lien', 'canal', 'fleuve', 'ville', 'cite', 'iti'].map((k) => btn(`m:${k}`, NOMM[k])).join('')}</div><div class="btns">${btn('prov', 'Provinces')}${btn('rally', 'Rassembler')}${W.map((G) => btn(`paix:${G.lead}`, `Paix avec ${esc(POLITIES[G.lead].short)}`)).join('')}</div><p class="small muted">Routes : ${ROAD.map((r, i) => `<span class="nw"><i class="trait" style="background:${TEINTE_ROUTE[i]};height:${2 + i}px"></i>${r.name.toLowerCase()}</span>`).join(' ')}</p>`;
      },
      act: (k, b) => {
        if (b.dataset.why) return this.toast(b.dataset.why, 2800); const q = un(), [c, v] = [k.split(':')[0], k.slice(k.indexOf(':') + 1)], sortir = () => $('carte').remove();
        if (k === 'nom') { A.nk++; return; } if (k === 'nomS') { A.ns = (A.ns || (vise() && (A.mode === 'cite' || q?.t === 'fleuve') ? 'pays' : 'colons')) === 'pays' ? 'colons' : 'pays'; A.nk = 0; return; }
        if (k === 'plus') { A.plus = !A.plus; A.ici = []; A.pt = null; A.sel = A.sel.filter((x) => x.t !== 'fleuve'); if (!A.plus) A.sel = A.sel.slice(0, 1); }
        else if (k === 'quit') { remise(); A.sel = []; A.pt = null; } else if (k === 'vide') A.sel = [];
        else if (c === 'o') { A.sel = [A.ici[+v]]; A.bat = A.rang = false; } else if (k === 'bat') A.bat = !A.bat; else if (k === 'rang') A.rang = !A.rang; else if (c === 'n') A.nav = v === '' ? null : +v;
        else if (c === 'm') { A.mode = v; A.ici = []; A.pt = null; A.vers = null; A.de = (v === 'lien' || v === 'canal') && q?.t === 'ville' && mien(q.i) ? q.i : null; if (A.de == null) A.sel = []; if (A.de != null) { const L = dest(); if (!L.length) { this.toast('Aucune de vos villes n’est à portée'); remise(); } else carte.vers([S[A.de], ...L.map((i) => S[i])], 400); } }
        else if (k === 'iti') { const r = q; A.mode = 'iti'; A.de = mien(r.a) && S[r.a].kind === 'ville' ? r.a : mien(r.b) && S[r.b].kind === 'ville' ? r.b : null; A.vers = null; A.sel = A.de == null ? [] : [{ t: 'ville', i: A.de }]; }
        else if (c === 'r') { g.setRank(q.i, v); this.renderer.requestDraw(); } else if (c === 'occ') { this.toast(g.setRank(q.i, v) ? `${S[q.i].name} est à vous` : 'Impossible'); this.renderer.requestDraw(); }
        else if (k === 'fiche') { sortir(); this.goSite(q.i); } else if (k === 'lever') { sortir(); this.cityTab = 'arm'; this.muster = q.i; this.goSite(q.i); }
        else if (k === 'diplo') { sortir(); this.diploTarget = S[q.i].owner; g.selected = null; this.open('diplo'); }
        else if (k === 'masse') { this.showMass(new Set(A.sel.filter((x) => x.t === 'ville' && mien(x.i)).map((x) => x.i)), 'Ordres groupés'); }
        else if (k === 'rangs') { sortir(); this.multi = new Set(A.sel.filter((x) => x.t === 'ville' && mien(x.i)).map((x) => x.i)); this.rangMany = true; g.selected = null; this.open('rang'); this.renderBulk(); }
        else if (k === 'prov') this.openProvinces(); else if (k === 'rally') { sortir(); this.acts.rallyOpen.call(this, {}); } else if (c === 'paix') this.openPaix(v);
      },
      onClose: () => { this.atl = null; this.renderSheet(); this.renderer.requestDraw(); },
    });
    this.atlRedraw = () => { if ($('carte') && this.atl === A) { portee = null; remise(); if (A.pt && !A.sel.length) A.pt = null; carte.redraw(true); } };
  },
};

/** Les actions de ces écrans (voir `acts` dans ui.js). */
export const actsChantiers = (g) => ({
  fin(d, el) { if (el.dataset.why) return this.toast(el.dataset.why, 2800); this.openFin(d.k, JSON.parse(d.q), d.at ? () => this.atlRedraw?.() : null); },
  finPart(d) { const F = this.fin; F.part = Number(d.v); const a = F.P.cost * F.part; if (F.par === 'or' && this.me().gold < a && g.lenders().some((x) => !x.why) && g.debtRoom() >= a) F.par = 'credit'; F.men = this.finVoulus(); this.finWrite(); },
  finPar(d, el) { if (el.dataset.why) return this.toast(el.dataset.why, 3000); this.fin.par = d.v; this.finWrite(); },
  finDe(d) { this.fin.de = d.v; this.finWrite(); },
  finAns(d) { this.fin.ans = Number(d.v); this.finWrite(); },
  finCor() { this.fin.corvee = !this.fin.corvee; this.finWrite(); },
  finNon() { this.finFerme(); },
  finOk() { const F = this.fin, r = g.financer(F.k, F.q, F); if (!r.ok) return this.toast(r.reason, 3000); this.finFerme(); this.toast(`${r.nom} : le chantier est ouvert`, 2600); if (F.apres) F.apres(); this.renderSheet(); this.renderer.requestDraw(); },
  atlas(d) { const s = d.i != null && d.i !== '' ? { t: 'ville', i: Number(d.i) } : null; { const m = $('layerMenu'); if (m) m.hidden = true; } this.openAtlas(d.m || null, s); },
  trAll(d) { this.trAll = d.k; this.renderSheet(); },
  faubAll() { this.faubAll = true; this.renderSheet(); },
  gcVoir(d) { const c = g.gcs.find((x) => x.id === d.id); if (c?.site != null) this.goSite(c.site); },
  gcMen(d) { g.gcRegler(d.id, { men: Number(d.n) }); this.renderSheet(); },
  gcViv(d) { g.gcRegler(d.id, { viv: Number(d.n) }); this.renderSheet(); },
  gcCor(d) { const c = g.gcs.find((x) => x.id === d.id); g.gcRegler(d.id, { corvee: !c.corvee }); this.renderSheet(); },
  gcPaye(d) { const r = g.gcPayer(d.id); this.toast(r.ok ? `${n0(r.a)} or versés` : r.reason); this.renderSheet(); },
  gcCredit(d) { const c = g.gcs.find((x) => x.id === d.id), de = g.lenders().find((x) => !x.why)?.from, a = Math.ceil(c.cost - c.fait), t = g.pretDe(de, a, 20); if (!window.confirm(`Emprunter ${n0(a)} or à ${g.lenderName(de)} pour finir ce chantier ? Vous rendrez ${n0(t.pay)} or par mois pendant 20 ans.`)) return; const r = g.gcPayer(d.id, 'credit', de, 20); this.toast(r.ok ? 'Le chantier est payé' : r.reason, 2800); this.renderSheet(); },
  gcStop(d) { if (!window.confirm('Abandonner ce chantier ? Ce qui y a été mis est perdu ; les soldats rentrent.')) return; g.gcAbandon(d.id); this.renderSheet(); this.renderer.requestDraw(); },
});
export const inpChantiers = () => ({
  finMen(d, v) { this.fin.men = Number(v); $('modal').querySelector('[data-fin=men]').textContent = n0(this.fin.men); $('modal').querySelector('.fin-bilan').innerHTML = this.finBilan(); },
  finViv(d, v) { this.fin.viv = Number(v); $('modal').querySelector('[data-fin=viv]').textContent = n0(this.fin.viv); $('modal').querySelector('.fin-bilan').innerHTML = this.finBilan(); },
});
