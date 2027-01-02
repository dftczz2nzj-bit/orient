// Écrans de la mise en valeur : terres à ouvrir, étapes d'une exploitation, marché d'une province, ateliers, commerce des confréries.
import { FERT, BESOINS, SANS_FIN, FAMILLE } from './data/sols.js';
import { RESOURCES } from './data/resources.js';
import { NETS } from './data/reseaux.js';
import { MODES, ERIGE } from './engine/valeur.js';
import { ECL, QUETES, TRAITS } from './engine/eclaireurs.js';
import { ATELIERS } from './engine/ateliers.js';
import { TOLLS } from './engine/trade.js';
import { EAUX } from './engine/eaux.js';
import { PRIVS, SEUIL } from './engine/privileges.js';
import { PROS, prosLv } from './engine/peuples.js';
import { resImg, bImg, regKey } from './icons.js';
import { project } from './geo.js';
import { surPC, PANEL } from './pc.js';

const $s = (id) => document.getElementById(id);

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n0 = (v) => Math.round(v).toLocaleString('fr-FR'), n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('fr-FR'), bas = (r) => RESOURCES[r].name.toLowerCase();
const bt = (act, txt, d = {}, why = '', cls = '') => `<button data-act="${act}" ${Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} class="${cls} ${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${txt}</button>`;
const prixTxt = (p) => (p >= 1.8 ? ['très cher', 'neg'] : p >= 1.25 ? ['cher', 'neg'] : p > 0.8 ? ['ordinaire', 'muted'] : p > 0.55 ? ['bon marché', 'pos'] : ['bradé', 'pos']);
export const BUTS = { exporter: 'Exporter', nourrir: 'Nourrir', extraire: 'Extraire', peupler: 'Peupler' };
const RICHE = ['', '', 'modeste', 'correct', 'riche', 'exceptionnel'];
const acces = (a) => (a === Infinity ? 'aucune route vers vos villes' : a < 0.3 ? 'tout près d’une ville' : `${n1(a)} mois de route de la ville`);

export const VALEUR_UI = {
  /** Les volontaires qui attendent, et l'appel qui en fait venir. */
  appelHtml() {
    const g = this.g, P = g.appelPlan(), p = g.polities[g.player];
    return `<div class="row"><span class="grow"><small><b>${n0(Math.floor(p.col || 0))} colons volontaires</b>, environ +${n1(g.poolGain(g.player))} par mois<br><span class="fx">${P.eu ? 'la métropole en envoie contre de l’or' : 'un appel les tire de vos propres villes'}</span></small></span>${bt('appeler', `Appeler ${P.n} · ${n0(P.cost)} or`, {}, P.ok ? '' : P.reason, 'mini')}</div>`;
  },
  /** Combien de villages la province a fondés, et combien ses villes peuvent en administrer. */
  villagesLigne(r, seulPlein = false) {
    const V = this.g.villagesProv(r); if (seulPlein && !V.plein) return ''; const trop = V.n > V.max;
    return `<div class="row"><small>Villages fondés</small><small class="${V.plein ? 'neg' : ''}">${V.n} sur ${V.max}</small></div>${V.plein ? `<p class="muted small">${trop ? 'Ceux qui existent restent, mais on n’en fonde plus.' : 'La province est pleine.'} Chaque ville en administre deux, et un de plus par niveau urbain. Un village devenu ville libère sa place.</p>` : ''}`;
  },
  /** Une terre où rien n'est encore bâti, touchée sur la carte : les mêmes choix qu'ailleurs. */
  libreHtml(lat, lon, tr = null) {
    const g = this.g, s = g.terreEcl(lat, lon, tr); if (s.non) return `<p class="small muted">${esc(s.non)}.</p>`; const P = g.prospPlan(s), R = s.route;
    return this.villagesLigne(s.region) + this.appelHtml() + this.terreHtml(s, true) + `<div class="btns">${bt('libreProsp', `Y chercher plutôt un gisement · ${n0(P.cost)} or, ${P.mois} mois`, { ll: `${lat},${lon}` }, P.ok ? '' : P.reason)}</div><p class="muted small">Prix et durées comprennent le chemin depuis ${esc(R.nom)} : ${n0(R.km)} km, ${n0(R.cost)} or, ${R.mois} mois.</p>`;
  },
  /** Les emplacements d'un rapport côte à côte ; le meilleur de chaque ligne en vert. Un toucher sur un numéro y mène. */
  eclTableau(e) {
    const g = this.g, F = e.C.map((c) => g.eclFiche(c, e.but)), n = F.length, or = (v) => `${n0(v)} or`, lig = (nom, f, val = null, moins = false) => { const V = F.map((x) => (x.non || !val ? null : val(x))), W = V.filter((v) => v != null), m = W.length > 1 && new Set(W).size > 1 ? (moins ? Math.min(...W) : Math.max(...W)) : null; return `<tr><th>${nom}</th>${F.map((x, k) => `<td class="${m != null && V[k] === m ? 'pos' : ''}">${x.non ? '–' : f(x)}</td>`).join('')}</tr>`; };
    return `<table class="cmp"><thead><tr><th></th>${e.C.map((c, k) => `<td><button class="num ${this.eclK === k ? 'on' : ''}" data-act="eclZoom" data-k="${k}" aria-label="Voir l’emplacement ${k + 1}">${k + 1}</button>${F[k].non ? '<small>pris</small>' : bt('eclVoir', 'Choisir', { ll: `${c.lat},${c.lon}`, tr: c.tr || '', e: e.id }, '', 'primary mini')}</td>`).join('')}</tr></thead><tbody>`
      + lig('Eau', (x) => (x.eau ? esc(x.eau) : x.cote ? 'côte' : 'non'), (x) => (x.eau ? 2 : x.cote ? 1 : 0)) + lig('Sol', (x) => FERT[x.sol].nom.toLowerCase(), (x) => x.sol) + lig('Prix', (x) => or(x.cost), (x) => x.cost, true) + lig('Travaux', (x) => `${x.mois} mois`, (x) => x.mois, true) + lig('Échec', (x) => `${x.risque} %`, (x) => x.risque, true)
      + lig('Habitants', (x) => n0(x.pop), (x) => x.pop) + lig('Trouvaille', (x) => (x.tr ? esc(TRAITS[x.tr].court) : '–')) + lig('À vendre', (x) => x.vente.map(bas).join(', ') || 'rien') + lig('Relief', (x) => (x.rude ? 'montagne' : 'plaine'))
      + lig('Chemin', (x) => (x.surRoute ? 'sur la route' : `${n0(x.km)} km`), (x) => (x.surRoute ? 0 : x.km), true) + lig('Il part de', (x) => esc(x.depart)) + lig('Ville', (x) => `à ${n1(x.acces)} mois`, (x) => Math.round(x.acces * 10), true)
      + `</tbody></table><p class="muted small">Vous ne pouvez en choisir qu’un : les autres seront abandonnés. Touchez un numéro pour le voir de près. Prix et durée : une terre ouverte par la couronne, chemin compris. En vert, le meilleur de chaque ligne.</p>`;
  },
  /** La carte se cale sur les emplacements (et sur l'un d'eux si k est donné), dans la partie que la fiche ne couvre pas. */
  eclCadre(e, k = null) {
    const g = this.g, cam = this.renderer.cam, P = (k == null ? e.C : [e.C[k]]).flatMap((c) => { const s = g.terreLibre(c.lat, c.lon), p = project(c.lat, c.lon); return s.non ? [p] : [p, [s.route.x, s.route.y]]; }); if (!P.length) return;
    const X = P.map((p) => p[0]), Y = P.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), pc = surPC(), W = cam.w - (pc ? PANEL : 0), haut = pc ? 90 : 105, bas0 = pc ? cam.h - 90 : cam.h - document.getElementById('sheet').offsetHeight - 85, H = Math.max(120, bas0 - haut);
    const ech = Math.max(cam.minScale || 0, Math.min((W - 90) / Math.max(x1 - x0, 0.2), (H - 60) / Math.max(y1 - y0, 0.2), 130)); cam.focus((x0 + x1) / 2, (y0 + y1) / 2); cam.scale = ech; cam.cx = (x0 + x1) / 2 + (cam.w / 2 - W / 2) / ech; cam.cy = (y0 + y1) / 2 + (cam.h / 2 - (haut + H / 2)) / ech; cam.clampPosition(); this.renderer.requestDraw();
  },
  /** Rapports rentrés et équipes en route. */
  eclRapports(L = this.g.eclsDe()) {
    return L.map((e) => (e.left > 0 ? `<div class="row"><span class="grow"><b>Éclaireurs ${esc(e.nom)}</b><small>${QUETES[e.but][0].toLowerCase()} · retour dans ${e.left} mois</small></span></div>` : `<div class="row"><span class="grow"><b>${esc(e.nom[0].toUpperCase() + e.nom.slice(1))}</b><small>${e.C.length} emplacement${e.C.length > 1 ? 's' : ''} trouvé${e.C.length > 1 ? 's' : ''}</small></span>${bt('eclFin', 'Oublier', { id: e.id }, '', 'mini')}${bt('eclComp', e.C.length > 1 ? 'Comparer' : 'Voir', { id: e.id }, '', 'mini primary')}</div>`)).join('');
  },
  eclButs() { const b = this.eclBut || 'vivres'; return `<div class="btns">${Object.entries(QUETES).map(([k, [n]]) => `<button data-act="eclBut" data-k="${k}" class="${k === b ? 'on' : ''}">${n}</button>`).join('')}</div><p class="muted small">Ils chercheront ${QUETES[b][1]}.</p>`; },
  /** Envoyer quelqu'un dans ce coin de pays. */
  eclIci(lat, lon) { const P = this.g.eclPlan(lat, lon); return `<h4>Envoyer des éclaireurs ${esc(P.nom)}</h4>${this.eclButs()}<div class="btns">${bt('eclPart', `Envoyer · ${P.cost} or, ${P.mois} mois`, { ll: `${lat},${lon}` }, P.ok ? '' : P.reason, 'primary')}</div><p class="muted small">Ils reviennent avec deux ou trois emplacements dans un rayon de ${ECL.rayon} km. Vous choisirez.</p>`; },
  /** Travaux, Villages : les nouveaux villages. */
  eclHtml() {
    const g = this.g, R = [...new Set(g.sites.filter((s) => s.owner === g.player && s.kind === 'ville').map((s) => s.region))]; if (!R.length) return ''; const r = R.includes(this.eclReg) ? this.eclReg : R.includes(g.sites[g.capitalOf(g.player)]?.region) ? g.sites[g.capitalOf(g.player)].region : R[0], C = g.coins(r), L = g.eclsDe();
    return `<h4>Nouveaux villages</h4><p class="muted small">Choisissez une sous-région : vos éclaireurs y cherchent la bonne place.</p>${this.eclRapports(L)}${R.length > 1 ? `<div class="row"><span>Province</span><select data-chg="eclReg">${R.map((x) => `<option value="${x}" ${x === r ? 'selected' : ''}>${esc(g.regions[x]?.name || '')}</option>`).join('')}</select></div>` : ''}${this.eclButs()}`
      + (C.length ? C.slice(0, this.eclTout ? 12 : 5).map((c) => { const P = g.eclPlan(c.lat, c.lon); return `<div class="row"><span class="grow"><b>${esc(c.nom[0].toUpperCase() + c.nom.slice(1))}</b><small>sol ${FERT[Math.round(c.sol)].nom.toLowerCase()}${c.eau > 0.3 ? ', bien arrosé' : ''}${c.rude > 0.4 ? ', montagneux' : ''}${c.cul.length ? ` · ${c.cul.map(bas).join(', ')}` : ''}${c.libre < 0.4 ? ' · peu de place' : ''}</small></span>${bt('eclPart', `${P.cost} or`, { ll: `${c.lat},${c.lon}` }, P.ok ? '' : P.reason, 'mini')}</div>`; }).join('') + (C.length > 5 && !this.eclTout ? `<div class="btns">${bt('eclTout', 'Voir les autres')}</div>` : '') : '<p class="small">Plus de place dans cette province.</p>') + '<div class="btns"><button data-act="atlas" data-m="village">Choisir l’endroit sur la carte…</button></div>';
  },
  vTerre() {
    const E = !this.terrePt && this.eclCmp && this.g.eclsDe().find((x) => x.id === this.eclCmp && x.C); if (E) return { title: 'Où fonder ?', sub: `<span class="muted">${esc(E.nom)}</span>`, body: `${this.eclTableau(E)}<div class="btns"><button data-act="eclRet" data-tout="1">‹ Travaux</button>${bt('eclZoom', 'Voir les ' + E.C.length, { k: '' })}</div>` };
    const g = this.g, [lat, lon] = this.terrePt || [0, 0], s = g.terreLibre(lat, lon), tr = this.terreTr, sub = `<span class="muted">${esc(g.regions[s.region]?.name || '')}</span>`; if (tr !== undefined && tr !== null) { const F = g.fondPlan(lat, lon); return { title: 'Ouvrir un village', sub, body: (TRAITS[tr] ? `<p class="small"><b>${TRAITS[tr].nom}</b> : ${TRAITS[tr].text}.</p>` : '') + this.libreHtml(lat, lon, tr) + (F.ok ? `<div class="btns">${bt('eclVille', `Y fonder plutôt une ville · ${n0(F.cost)} or, ${F.colons} colons`, { ll: `${lat},${lon}` })}</div>` : '') + `<div class="btns">${bt('eclRet', '‹ Les autres emplacements')}</div>` }; }
    const L = g.eclsDe().filter((e) => Math.hypot(e.lat - lat, e.lon - lon) < 0.6); return { title: 'Campagne', sub, body: `<div>${L.length ? this.eclRapports(L) : (s.region == null ? '' : this.villagesLigne(s.region, true)) + this.eclIci(lat, lon)}</div>` };
  },
  /** Fiche d'une terre : ce qu'elle vaut, ce qu'on peut en faire, où en est son exploitation. */
  terreHtml(s, own) {
    const g = this.g; if (g.regle < 2 || s.kind === 'ville' || s.kind === 'pont' || s.kind === 'mer') return ''; const mine = !!s.gis, a = g.accesMois(s), w = s.mv, lv = s.lv.res;
    const E = own && !s.neuf ? this.envoiHtml({ i: s.index }, (w && w.r > 5) || (lv > 0 && s.food < 0)) + this.eauHtml(s, own) : '';
    let b = `<h4>${lv ? esc(g.etapeNom(s)) : mine ? 'Gisement' : 'Terre à mettre en valeur'}</h4><p class="small">${mine ? (s.gis.c ? `${resImg(s.gis.r)}<b>${RESOURCES[s.gis.r].name}</b>, gisement ${RICHE[s.gis.n]}` : 'Le sous-sol n’a pas encore été exploré') : s.kind === 'foret' ? `${resImg(s.res)}<b>${RESOURCES[s.res].name}</b>` : `Sol : <b>${FERT[g.fertilite(s)].nom.toLowerCase()}</b>${g.arrose(s) ? ', arrosé' : ''}`} · ${acces(a)}</p>`;
    if (w) return b + `<p class="small"><b>${{ prosp: 'Recherche du gisement', cult: 'Changement de culture', ville: 'Vos colons bâtissent une ville' }[w.m] || `${MODES[w.m].nom} : installation en cours`}</b>${w.res ? ` (${bas(w.res)})` : ''}, encore ${w.left} mois${w.r > 5 ? `, risque d’échec ${w.r} %` : ''}.</p>${E}`;
    if (!lv) {
      if (!own) return b; if (mine && !s.gis.c) { const P = g.prospPlan(s.index); return b + `<div class="btns">${bt('prosp', `Chercher un gisement · ${n0(P.cost)} or, ${P.mois} mois`, { i: s.index }, P.ok ? '' : P.reason, 'primary')}</div>`; }
      const cle = s.neuf ? s.sol : s.index, C = g.cultures(s), r = C.includes(this.culSel?.[cle]) ? this.culSel[cle] : C.find((x) => !RESOURCES[x].food) && s.kind !== 'ferme' ? C.find((x) => !RESOURCES[x].food) : C[0];
      if (C.length > 1) b += `<div class="btns">${C.map((x) => { const p = prixTxt(g.prixDe(s.region, x)); return `<button data-act="culSel" data-i="${cle}" data-r="${x}" class="${x === r ? 'on' : ''}">${resImg(x)}${RESOURCES[x].name}<br><small>${RESOURCES[x].food ? 'nourrit la province' : `prix ${{ 'très cher': 'très élevé', cher: 'élevé', ordinaire: 'ordinaire', 'bon marché': 'bas', 'bradé': 'très bas' }[p[0]]} ici`}</small></button>`; }).join('')}</div>`;
      return b + Object.entries(MODES).map(([m, M]) => { const P = g.valeurPlan(s.neuf ? s : s.index, m, r); return `<div class="card"><div class="row"><span class="grow"><b>${M.nom}</b>${P.k ? ` <small>${esc(NETS[P.k].full)}</small>` : ''}<br><small class="fx">${M.text}</small></span></div>${bt('ouvrirTerre', `${P.cost ? `${n0(P.cost)} or` : 'Gratuit'} · ${P.mois} mois${P.risque ? ` · ${P.risque} % d’échec` : ''}`, { ...(s.neuf ? { ll: `${s.lat},${s.lon}` } : { i: s.index }), m, r }, P.ok ? '' : P.reason)}</div>`; }).join('') + (a > 2 ? '<p class="muted small">C’est loin : les convois coûtent plus cher et l’installation peut échouer. Une route, un relais ou un canal rapproche.</p>' : '') + E;
    }
    const mx = g.resMax(s), R = s.reg?.fin > g.t ? s.reg : null, tr = g.routesOf(s.owner).find((x) => x.a === s.index && !x.fini); b += `<p class="small">Niveau ${lv} sur ${mx} possible${mx > 1 ? 's' : ''} ici${!mine && s.kind !== 'foret' && !s.irr && mx < 5 ? (g.arrose(s) ? ' : l’irrigation en ajouterait un' : '') : ''}.</p>`;
    b += `<p class="small st-l">${['Camp', 'Village', 'Bourg', 'Ville'].map((n, i) => (i === g.stade(s) ? `<b>${n}</b>` : `<span class="muted">${n}</span>`)).join(' › ')}</p>`;
    if (R && R.m === 'mil') b += `<p class="small">Soldats-colons : ${g.soldeCol(s)} or de solde par mois pendant encore ${Math.ceil((R.fin - g.t) / 12)} ans.</p>`;
    else if (R) b += `<p class="small">${R.m === 'pion' ? `Terre de pionniers : pas d’impôt pendant encore ${Math.ceil((R.fin - g.t) / 12)} ans` : `Bail : ${esc(NETS[R.k]?.full || 'une confrérie')} exploite encore ${Math.ceil((R.fin - g.t) / 12)} ans et vous laisse 45 % du revenu`}.</p>`;
    if (mine && s.gis.c && !SANS_FIN.has(s.res)) b += `<p class="small ${s.gis.q < 150 ? 'neg' : 'muted'}">${s.gis.q > 0 ? `Le filon tiendra environ ${Math.max(1, Math.round(s.gis.q / lv / 12))} ans à ce rythme.` : 'Le filon est épuisé.'}</p>`;
    if (tr) b += `<p class="small muted">Transporté par ${tr.net ? esc(NETS[tr.net].full) : 'des colporteurs'}.</p>`; else if (!RESOURCES[s.res].food) b += '<p class="small muted">Vendu sur le marché de la province : aucun marchand ne l’emporte encore.</p>';
    if (own) { const C = g.cultures(s).filter((x) => x !== s.res); if (!mine && s.kind !== 'foret' && C.length && !R) b += `<div class="btns">${C.map((x) => { const P = g.changerPlan(s.index, x); return bt('changeCul', `Cultiver plutôt : ${bas(x)} · ${P.cost} or`, { i: s.index, r: x }, P.ok ? '' : P.reason, 'mini'); }).join('')}</div>`; const M = g.villeManque(s), V = g.erigerPlan(s.index); b += `<div class="card"><div class="row"><span class="grow"><b>En faire une ville</b><br><small class="fx">${ERIGE.colons} colons s’y installent ; la place du village se libère</small></span></div>${bt('eriger', `${n0(V.cost)} or · ${V.mois} mois`, { i: s.index }, V.ok ? '' : V.reason)}</div>${this.appelHtml()}<p class="muted small">Sinon, avec le temps. ${M.length ? `Pour devenir une ville, il manque : ${M.join(', ')}.` : 'Ce lieu deviendra une ville dans l’année.'}</p>`; }
    return b + E;
  },
  /** Le lieu existe désormais : on ouvre sa fiche. */
  terreNee(P, ok) { this.toast(P.ok ? `${P.nom} : ${ok[0].toLowerCase()}${ok.slice(1)}` : P.reason); if (!P.ok) return; this.terrePt = this.terreTr = this.eclCmp = null; if (document.getElementById('carte')) { this.atlRedraw?.(); this.renderer.requestDraw(); return; } this.g.select(P.i); this.cityTab = 'ville'; this.open('site'); this.renderer.requestDraw(); },
  /** L'eau : ce qu'on peut faire ici. */
  eauHtml(s, own) {
    const g = this.g; if (g.regle < 2 || !own || s.kind === 'pont' || s.kind === 'mer') return ''; const L = [], fait = Object.keys(EAUX).filter((k) => s[EAUX[k].champ]).map((k) => EAUX[k].nom.toLowerCase());
    for (const k in EAUX) { const P = g.eauPlan(k, s.index); if (P.cost) L.push(`<div class="row"><span class="grow">${bImg(`b_eau_${k}`)}<b>${EAUX[k].nom}</b><br><small class="fx">${EAUX[k].text}${P.de != null ? `, depuis ${esc(g.sites[P.de].name)} (${P.km} km)` : ''}</small></span>${bt('eauFaire', `${n0(P.cost)} or · ${P.months} mois`, { k, i: s.index }, P.ok ? '' : P.reason, 'mini')}</div>`); }
    if (s.kind !== 'ville') { const P = g.irrigPlan(s.index); if (P.cost) L.push(`<div class="row"><span class="grow">${bImg('b_eau_irrig')}<b>Irrigation</b><br><small class="fx">+25 % de vivres, un niveau de plus</small></span>${bt('eauIrr', `${n0(P.cost)} or · ${P.months} mois`, { i: s.index }, P.ok ? '' : P.reason, 'mini')}</div>`); }
    const c = s.queue.find((q) => EAUX[q.kind] || q.kind === 'irrig'); return L.length || fait.length || c ? `<details class="eco"><summary><b>L’eau</b> <small class="muted">${c ? `chantier en cours, ${c.left} mois` : fait.length ? fait.join(', ') : 'travaux possibles'}</small></summary>${L.join('')}</details>` : '';
  },
  /** Envoyer des vivres : à soi, ou par une confrérie. */
  envoiHtml(o, utile) {
    const g = this.g; if (g.regle < 2) return ''; const e = g.envoisDe().find((x) => (o.f != null ? x.f === o.f : x.i === o.i)); if (e) return `<p class="small"><b>Convoi en route</b> : ${n0(e.v)} vivres, ${e.arret ? '<span class="neg">arrêté, la route est coupée</span>' : `encore ${e.left} mois`}${e.k ? ` (${esc(NETS[e.k].full)})` : ''}.</p>`; if (!utile) return '';
    return `<h4>Envoyer un convoi de vivres</h4><div class="btns col">${['etat', 'conf'].map((par) => { const P = g.envoiPlan(o, par); return bt('envoi', `${par === 'etat' ? 'Vos chariots' : P.k ? esc(NETS[P.k].full) : 'Une confrérie'}${P.cost ? ` · ${n0(P.cost)} or, ${P.mois} mois<br><small>${n0(P.v)} vivres, ${P.perte} % perdus en route${P.achat ? `, dont ${n0(P.achat)} achetés` : ''}</small>` : ''}`, { ...o, par }, P.ok ? '' : P.reason); }).join('')}</div>${o.i != null && g.sites[o.i].mv ? '<p class="muted small">Un convoi divise le risque d’échec par trois et fait gagner deux mois.</p>' : ''}`;
  },
  /** Ce qu'on accorde à une confrérie, et ce qu'elle pèse. */
  privHtml(k) {
    const g = this.g; if (g.regle < 2 || !g.netIn(k, g.player)) return ''; const A = g.privsDe(k), e = g.emprise(k); if (g.greve(k)) return `<h4>Privilèges</h4><p class="small neg">Elle a cessé toute affaire chez vous, encore ${g.nets[k].greve[g.player] - g.t} mois.</p>`;
    return `<h4>Privilèges</h4><p class="small">Son poids chez vous : <b class="${e >= SEUIL ? 'neg' : ''}">${e} %</b><br><small class="muted">Au-delà de ${SEUIL} %, lui reprendre un privilège arrête ses affaires chez vous pendant un an.</small></p>${Object.entries(PRIVS).map(([q, P]) => { const a = A[q], T = q === 'mono' ? Object.keys(BESOINS).filter((f) => g.sites.some((s) => s.owner === g.player && s.lv.res > 0 && FAMILLE[s.res] === f) && !g.monopole(f, g.player)) : null, w = q === 'mono' ? g.privNon(k, q, T[0] || null) : g.privNon(k, q); return `<div class="row"><span class="grow"><b>${P.nom}${a?.f ? ` : ${BESOINS[a.f].nom.toLowerCase()}` : ''}</b><br><small class="fx nx">${P.text}${a?.f ? `. Rente : ${n0(g.rente(k, g.player))} or par mois` : ''}</small></span>${a ? bt('privFin', 'Reprendre', { k, q }, '', 'mini danger') : q === 'mono' && !w ? '' : bt('priv', 'Accorder', { k, q }, w || '', 'mini')}</div>${!a && q === 'mono' && !w ? `<div class="chips fin-ch">${T.map((f) => bt('priv', BESOINS[f].nom, { k, q, f })).join('')}</div>` : ''}`; }).join('')}`;
  },
  /** L'atelier d'une ville. */
  atelierHtml(s, own) {
    const g = this.g; if (g.regle < 2 || s.kind !== 'ville' || (!own && !s.atel)) return ''; if (s.atel) return `<h4>Atelier</h4><p class="small">${bImg(regKey(`b_atel_${s.atel}`, s))}<b>${ATELIERS[s.atel].nom}</b> : ${n0(100 * g.atelierMarche(s))} % de sa capacité, +${n1(g.atelierOr(s))} or par mois. ${((r) => (r ? `${RESOURCES[r.res].name} vendu${/s$/.test(RESOURCES[r.res].name) ? 's' : ''} jusqu’à ${esc(g.destName(r))} : +${n1(r.v || 0)} or.` : 'Tout est vendu dans la province.'))(g.routesOf(s.owner).find((r) => r.a === s.index && r.fini))}${g.atelierMarche(s) < 0.6 ? ' Il manque de matière première : ouvrez des terres ou attirez des marchands.' : ''}</p>`;
    if (s.lv.urb < 2) return ''; const L = Object.keys(ATELIERS).map((k) => [k, g.atelierPlan(s.index, k), g.atelierOr(s, k, 1)]).filter(([, P]) => P.ok || /Or insuffisant/.test(P.reason)).sort((a, b) => b[2] - a[2]); if (!L.length) return '';
    return `<details class="eco"><summary><b>Ouvrir un atelier</b> <small class="muted">jusqu’à +${n1(L[0][2])} or par mois</small></summary><p class="muted small">Un seul par ville. Il transforme ce que la province produit ou reçoit.</p>${L.map(([k, P, v]) => `<div class="row"><span class="grow">${bImg(regKey(`b_atel_${k}`, s))}<b>${ATELIERS[k].nom}</b><br><small class="fx">${ATELIERS[k].de} → ${ATELIERS[k].fait} · +${n1(v)} or par mois</small></span>${bt('atelier', `${n0(P.cost)} or`, { i: s.index, k }, P.ok ? '' : P.reason, 'mini')}</div>`).join('')}</details>`;
  },
  /** Le marché d'une province : ce qui manque, ce qu'elle a en trop, ce qui rapporterait le plus. */
  marcheHtml(r) {
    const g = this.g; if (g.regle < 2 || !g.mar?.[r]) return ''; const C = g.conseilProvince(r), m = g.mar[r], nom = (L) => L.slice(0, 3).map((f) => BESOINS[f].nom.toLowerCase()).join(', '), V = g.vocationDe(r), rur = g.sites.some((s) => s.owner === g.player && s.region === r && s.kind !== 'pont' && s.kind !== 'mer');
    let b = `<h4>Marché de la province</h4><div class="row"><small>Il manque</small><small class="neg">${nom(C.manque) || 'rien d’important'}</small></div><div class="row"><small>Il y a en trop</small><small class="pos">${nom(C.trop) || 'rien'}</small></div>`;
    b += C.idees.map((x) => x.terre ? `<div class="row"><small class="grow"><b>${esc(x.text)}</b></small>${bt('terreProv', `${n0(x.P.cost)} or`, { i: x.i, t: x.terre }, x.P.ok ? '' : x.P.reason, 'mini')}</div>` : `<div class="row link" data-act="goSite" data-i="${x.i}"><small><b>${esc(x.text)}</b></small><small>›</small></div>`).join('');
    b += `<details class="eco"><summary><small>Tous les prix et les besoins</small></summary>${Object.keys(BESOINS).map((f) => { const p = prixTxt(m[f].p); return `<div class="row"><small>${BESOINS[f].nom}</small><small><span class="${p[1]}">${p[0]}</span> <span class="muted">offre ${n1(Math.max(0, m[f].s))}, demande ${n1(m[f].d)}</span></small></div>`; }).join('')}<p class="muted small">Besoins couverts : ${PROS.map(([, n], c) => `${n} ${n0(100 * g.servi(r, c))} %`).join(' · ')}. Un quartier bien servi devient plus prospère, puis réclame des produits plus rares.</p></details>`;
    if (rur) b += this.villagesLigne(r) + `<h4>Vocation de la province</h4><p class="muted small">Donnez-lui un but : elle ouvre ses terres seule, puis fonde de nouveaux villages, tant que vous avez plus de 500 or.</p><div class="btns">${bt('voc', 'Aucune', { r, but: '' }, '', V ? '' : 'on')}${Object.entries(BUTS).map(([k, n]) => bt('voc', n, { r, but: k }, '', V?.but === k ? 'on' : '')).join('')}</div>${V ? `<div class="btns">${Object.entries(MODES).map(([k, M]) => bt('vocM', M.nom, { r, m: k }, '', V.m === k ? 'on' : '')).join('')}</div><p class="muted small">${C.libres ? `${C.libres} terre${C.libres > 1 ? 's' : ''} encore à ouvrir.` : 'Toutes les terres prévues sont ouvertes.'}${V.plein ? ' Plus de bonne place pour un nouveau village.' : ''} Un chantier à la fois, deux au-dessus de 1 200 or, trois au-dessus de 2 500.</p><label class="chk"><input type="checkbox" data-act="vocN" data-r="${r}" ${V.neuf !== 0 ? 'checked' : ''}> Fonder aussi de nouveaux villages</label><div class="btns">${bt('vocTout', 'Même réglage dans toutes mes provinces', { r })}</div>` : ''}`;
    return b;
  },
  /** Le commerce sous la règle nouvelle : les confréries transportent, la couronne touche ses droits. */
  tradeHtml2() {
    const g = this.g, me = g.player, P = this.me(), L = g.routesOf(me), K = g.tradeMarket(), N = {}; for (const r of L) N[r.net || ''] = (N[r.net || ''] || 0) + 1; const C = g.confCourants(), seul = g.sites.filter((s) => s.owner === me && s.lv.res > 0 && s.res && !RESOURCES[s.res].food && !L.some((r) => r.a === s.index && !r.fini));
    let b = `<div class="stats"><div><i>Droits de vente</i><b class="pos">+${n0(P.tradeR || 0)}</b></div><div><i>Péages reçus</i><b class="pos">+${n0(P.tollIn || 0)}</b></div><div><i>Courants</i><b>${L.length}</b></div></div><p class="muted small">Les confréries transportent vos produits là où le prix est meilleur. Vous touchez les droits de vente et les péages ; à vous de tracer des voies rapides et sûres.</p>`;
    b += `<h4>Vos péages</h4><div class="seg">${TOLLS.map(([n, r], i) => `<button data-act="toll" data-v="${i}" class="${(P.toll ?? 1) === i ? 'on' : ''}">${n} · ${Math.round(r * 100)} %</button>`).join('')}</div><p class="muted small">Trop lourds, les marchands passent ailleurs.</p>`;
    b += '<h4>Qui transporte chez vous</h4>' + (Object.entries(N).sort((x, y) => y[1] - x[1]).map(([k, n]) => `<div class="row"><small>${k ? `<b>${esc(NETS[k].full)}</b>` : 'Colporteurs'}</small><small class="muted">${n} courant${n > 1 ? 's' : ''}${k ? ` · ${C[k]} sur ${g.confCapacite(k)} possibles` : ' : peu, et à bas prix'}</small></div>`).join('') || '<p class="muted small">Personne encore.</p>');
    b += '<h4>Vos produits en route</h4>' + (L.map((r, k) => { const x = g.tradeRun(me, r, K); return this.routeRow(r, `<button class="mini" data-act="routeMap" data-k="${k}">Carte</button>`, x.stop ? `<span class="neg">${esc(x.stop)}</span>` : `<b class="pos">+${n0(x.v)} or</b> par mois${this.jamTxt(x.jam)}${this.hitTxt(r)}`); }).join('') || '<p class="muted small">Aucun pour l’instant : ouvrez des terres et accueillez des confréries.</p>');
    if (seul.length) b += `<details class="eco"><summary><b>Sans marchand</b> <small class="muted">${seul.length}</small></summary><p class="muted small">Ces produits se vendent sur place. Il faut une confrérie proche, un prix meilleur ailleurs, ou une route plus rapide.</p>${seul.slice(0, 30).map((s) => `<div class="row link" data-act="goSite" data-i="${s.index}"><small>${resImg(s.res)}${esc(s.name)}</small><small class="muted">${prixTxt(g.prixDe(s.region, s.res))[0]} ici ›</small></div>`).join('')}</details>`;
    return b + '<div class="btns"><button data-act="logi" data-m="mar">🧭 Attirer des marchands<br><small>leurs chemins, et les ouvrages qui en feraient venir</small></button></div>';
  },
};
export const actsValeur = (g) => {
  const fait = (ui, P, ok) => { ui.toast(P.ok ? ok : P.reason); ui.renderSheet(); };
  return {
    culSel(d) { (this.culSel ||= {})[d.i] = d.r; this.renderSheet(); this.atlRedraw?.(true); },
    eclBut(d) { this.eclBut = d.k; this.renderSheet(); this.atlRedraw?.(true); },
    eclTout() { this.eclTout = true; this.renderSheet(); },
    eclPart(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); const P = g.envoyerEcl(...d.ll.split(',').map(Number), this.eclBut || 'vivres'); this.toast(P.ok ? `Vos éclaireurs partent ${P.nom} : retour dans ${P.mois} mois` : P.reason); this.renderSheet(); this.atlRedraw?.(true); this.renderer.requestDraw(); },
    eclFin(d) { g.eclRenvoyer(d.id); this.renderSheet(); this.renderer.requestDraw(); },
    eclComp(d) { document.getElementById('carte')?.remove(); const e = g.eclsDe().find((x) => x.id === d.id); if (!e?.C) return; g.selected = null; this.terrePt = this.terreTr = null; this.eclCmp = e.id; this.eclK = null; this.open('terre'); $s('sheetBody').scrollTop = 0; this.eclCadre(e); },
    eclZoom(d) { const e = g.eclsDe().find((x) => x.id === this.eclCmp); if (!e?.C) return; this.eclK = d.k === '' || this.eclK === +d.k ? null : +d.k; this.renderSheet(); this.eclCadre(e, this.eclK); },
    eclVoir(d) { document.getElementById('carte')?.remove(); this.eclCmp = d.e || null; this.terrePt = d.ll.split(',').map(Number); this.terreTr = d.tr || ''; g.selected = null; const [x, y] = project(...this.terrePt); this.open('terre'); this.renderer.cam.focus(x, y, Math.max(60, this.renderer.cam.scale)); this.revealPt(x, y); $s('sheetBody').scrollTop = 0; this.renderer.requestDraw(); },
    eclRet(d) { this.terrePt = this.terreTr = null; if (this.eclCmp && !d?.tout && g.eclsDe().some((e) => e.id === this.eclCmp && e.C)) return this.acts.eclComp.call(this, { id: this.eclCmp }); this.eclCmp = null; this.open('travaux', { tab: 'fonder' }); },
    eclVille(d) { const P = g.fonder(...d.ll.split(',').map(Number), ''); this.toast(P.ok ? `${P.nom} : les colons partent` : P.reason); if (P.ok) this.acts.eclRet.call(this); },
    libreProsp(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); this.terreNee(g.ouvrirIci(...d.ll.split(',').map(Number), 'prosp', null, g.player, this.terreTr || null), 'Les prospecteurs partent'); },
    prosp(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); fait(this, g.prospecter(Number(d.i)), 'Les prospecteurs partent'); },
    ouvrirTerre(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); if (d.ll) return this.terreNee(g.ouvrirIci(...d.ll.split(',').map(Number), d.m, d.r, g.player, this.terreTr || null), 'Le convoi se met en route'); fait(this, g.mettreEnValeur(Number(d.i), d.m, d.r), 'Le convoi se met en route'); },
    changeCul(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); fait(this, g.changerCulture(Number(d.i), d.r), 'Première récolte dans six mois'); },
    atelier(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); fait(this, g.batirAtelier(Number(d.i), d.k), 'Atelier en construction'); },
    eauFaire(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); fait(this, g.eauFaire(d.k, Number(d.i)), 'Le chantier commence'); },
    eauIrr(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); fait(this, g.irriguer(Number(d.i)), 'Le chantier commence'); },
    envoi(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); fait(this, g.envoyer(d.f != null ? { f: g.forces.has(d.f) ? d.f : Number(d.f) } : { i: Number(d.i) }, d.par), 'Le convoi part'); },
    eriger(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); fait(this, g.eriger(Number(d.i)), 'Les colons se mettent en route'); },
    appeler(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); const P = g.appeler(); this.toast(P.ok ? `${n0(P.n)} colons se portent volontaires` : P.reason); this.renderSheet(); },
    priv(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); fait(this, g.accorder(d.k, d.q, d.f || null), 'Privilège accordé'); },
    privFin(d) { const r = g.reprendre(d.k, d.q); fait(this, r, r.greve ? 'Elle cesse toute affaire chez vous pendant un an' : 'Privilège repris'); },
    voc(d) { g.setVocation(Number(d.r), d.but ? { but: d.but } : null); this.renderSheet(); },
    vocN(d) { const V = g.vocationDe(Number(d.r)); if (V) V.neuf = V.neuf === 0 ? 1 : 0; this.renderSheet(); },
    vocTout(d) { const V = g.vocationDe(Number(d.r)); if (!V) return; const R = new Set(g.sites.filter((s) => s.owner === g.player && s.kind !== 'pont' && s.kind !== 'mer').map((s) => s.region)); for (const r of R) g.setVocation(r, { but: V.but, m: V.m, neuf: V.neuf ?? 1, plein: 0 }); this.toast(`${R.size} provinces suivent ce réglage`); this.renderSheet(); },
    terreProv(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); const P = d.t === '1' ? g.prospecter(Number(d.i)) : g.mettreEnValeur(Number(d.i), 'etat', d.t); this.toast(P.ok ? `Travaux lancés · ${P.mois} mois` : P.reason); this.renderSheet(); },
    vocM(d) { g.setVocation(Number(d.r), { m: d.m }); this.renderSheet(); },
  };
};
