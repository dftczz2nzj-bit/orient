// Écrans du monde : prisonniers et razzias, congrès de paix et médiation, expéditions, rôle des confréries, et les autres grands projets.
import { POLITIES } from './data/polities.js';
import { NETS, RESERVES } from './data/reseaux.js';
import { ACCORDS, ALLIEES } from './engine/alliances.js';
import { flagURL } from './flags.js';
import { CAPT, RAZZIEURS } from './engine/prisonniers.js';
import { CONGRES } from './engine/congres.js';
import { PROFILS, PLANTES, EXPE } from './engine/expeditions.js';
import { RANGS_CONF, CONF } from './engine/confreries.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n0 = (v) => Math.round(v).toLocaleString('fr-FR'), pl = (n, w) => `${n0(n)} ${w}${n > 1 ? 's' : ''}`, moisDe = (n) => (n > 1 ? `${n} mois` : '1 mois');
const flag = (q) => `<img class="flag" src="${flagURL(q, POLITIES[q].css)}" alt="">`, court = (q) => esc(POLITIES[q].short);
/** Un bouton, grisé avec sa raison s'il est impossible. */
const bt = (act, txt, d = {}, why = '', cls = '') => `<button data-act="${act}" ${Object.entries(d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} class="${cls} ${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${txt}</button>`;

export const MONDE_UI = {
  // ---------- prisonniers ----------
  captHtml() {
    const g = this.g, me = g.player, L = [...g.captifs()].sort((a, b) => b.n - a.n), chez = g.alive().filter((p) => p.id !== me && g.captTotal(p.id, me) > 0), pris = g.captPris(); if (!L.length && !chez.length) return '';
    const T = g.captTotal(), V = g.sites.filter((s) => s.owner === me && s.kind === 'ville' && !s.siege).sort((a, b) => b.pop - a.pop), ici = V.find((s) => s.index === this.captVille) || V[0];
    let b = `<h4>Prisonniers</h4>`;
    if (L.length) {
      b += `<p class="muted small">${n0(T)} personnes à nourrir, ${n0(T / 100)} vivres par mois. Quelques-unes s’évadent chaque mois. La paix les rend à leur pays ; d’ici là, elles pèsent dans la négociation.${pris ? ` ${n0(pris)} travaillent sur vos chantiers.` : ' Elles peuvent travailler sur vos chantiers : réglez-le dans la fenêtre de financement.'}</p>`;
      if (V.length) b += `<div class="row"><span>Ville où les installer ou les enrôler</span><select data-chg="captVille">${V.slice(0, 40).map((s) => `<option value="${s.index}" ${s === ici ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>`;
      b += L.map((c) => {
        const vit = g.polities[c.from]?.alive, v = g.captVolontaires(c), ech = vit ? Math.min(c.n, g.captTotal(c.from, me)) : 0, or = g.captPrix(c), pauvre = vit && g.polities[c.from].gold < or;
        return `<div class="card"><b>${flag(c.from)} ${n0(c.n)} ${c.civ ? 'habitants' : 'soldats'}</b> <small class="muted">${court(c.from)}${vit ? '' : ' (royaume disparu)'} · ${esc(g.cultName(c.cult).toLowerCase())}</small><div class="btns">${vit ? bt('capt', `Rançon · ${n0(or)} or`, { id: c.id, k: 'rancon' }, pauvre ? 'Leur trésor est vide' : '') : ''}${ech ? bt('capt', `Échanger ${n0(ech)} contre les vôtres`, { id: c.id, k: 'echange' }, '', 'primary') : ''}${bt('capt', 'Libérer', { id: c.id, k: 'libre' })}${c.civ ? '' : bt('capt', `Enrôler ${n0(v)} · ${n0(g.captEnrCout(v))} or`, { id: c.id, k: 'enroler', i: ici?.index }, c.enr ? 'Les autres ont refusé' : v < 100 ? 'Trop peu de volontaires' : '')}${bt('capt', `Installer à ${esc(ici?.name || '')} · ${n0(c.n * 0.05)} or`, { id: c.id, k: 'installer', i: ici?.index }, ici ? '' : 'Il faut une ville')}</div></div>`;
      }).join('') + '<p class="muted small">Libérer améliore la relation et votre réputation. Installer peuple votre ville, mais leur pays vous en veut et les habitants s’inquiètent.</p>';
    }
    if (chez.length) b += `<h4>Les vôtres, retenus ailleurs</h4>${chez.map((p) => { const or = Math.round(g.racheterPrix(p.id)); return `<div class="row"><span class="grow">${flag(p.id)} <b>${n0(g.captTotal(p.id, me))} des vôtres</b><small>${court(p.id)}</small></span>${bt('racheter', `Racheter · ${n0(or)} or`, { q: p.id }, this.me().gold < or ? `Or insuffisant (${or})` : '', 'mini')}</div>`; }).join('')}<p class="muted small">Une confrérie associée, présente chez eux, obtient 25 % de moins.</p>`;
    return b;
  },
  /** Razzias possibles depuis l'endroit où se tient l'armée. */
  razziaHtml(f) {
    const g = this.g, L = g.razziaCibles(f.id); if (!L.length) return ''; const w = CAPT.repos - (g.t - (f.raz ?? -99)), trad = RAZZIEURS.has(g.player);
    return `<details class="eco" ${this.razOpen ? 'open' : ''}><summary data-act="razTog"><b>Razzia</b> <small class="muted">${pl(L.length, 'lieu').replace(/lieus/, 'lieux')} à portée</small></summary><p class="muted small">Un raid sans conquête : de l’or, du bétail, des captifs. ${trad ? 'Vos hommes en ont l’habitude.' : 'Votre armée n’en a pas l’habitude : moitié moins de butin et moins de chances.'} En échange : relation −18 et un motif de guerre pour eux, réputation −4, et leurs voisins se méfient. Surtout efficace avec de la cavalerie.</p>${L.map((c) => { const s = g.sites[c.i], v = c.why || (w > 0 ? `Vos hommes se refont : encore ${moisDe(w)}` : ''); return `<div class="row"><span class="grow">${flag(c.q)} <b>${esc(s.name)}</b><small>${v ? esc(v) : `${Math.round(100 * c.p)} % de chances · ${n0(c.butin.or)} or, ${n0(c.butin.viv)} vivres, ${n0(c.butin.capt)} captifs`}</small></span>${bt('razzia', 'Lancer', { f: f.id, i: c.i }, v, 'mini')}</div>`; }).join('')}</details>`;
  },

  // ---------- congrès ----------
  congresHtml() {
    const g = this.g, me = g.player, C = g.cong; if (C) return this.congresTable(C); let b = ''; const I = g.congInv;
    for (const G of g.warGroups()) {
      if (G.foes.length + G.friends.length < 2) continue; const q = G.lead, w = g.congresNon(q), H = g.congresHotes(q); if (I?.q === q) b += `<div class="card"><b>${esc(g.polityName(I.h))} vous offre sa table</b><p class="small muted">Un congrès pour finir la guerre contre ${court(q)}. L’invitation est gratuite.</p><div class="btns">${bt('congOuvre', 'Accepter', { q, h: I.h }, '', 'primary')}</div></div>`;
      b += `<details class="eco"><summary><b>Convoquer un congrès de paix</b> <small class="muted">guerre contre ${court(q)}, ${G.foes.length + G.friends.length + 1} royaumes</small></summary><p class="small muted">Tous les belligérants s’assoient à la même table, chez un neutre. On échange des provinces et de l’or, puis tous signent ensemble. Plus l’hôte est apprécié, plus chacun se montre souple.</p>${w ? `<p class="small neg">${esc(w)}.</p>` : H.map((h) => { const or = g.congresPrix(q, h.q); return `<div class="row"><span class="grow">${flag(h.q)} <b>${court(h.q)}</b><small>souplesse +${h.aide}</small></span>${bt('congOuvre', or ? `${n0(or)} or` : 'Gratuit', { q, h: h.q }, this.me().gold < or ? `Or insuffisant (${or})` : '', 'mini')}</div>`; }).join('')}</details>`;
    }
    return b;
  },
  congresTable(C) {
    const g = this.g, me = g.player, A = g.congresAvis(C); if (!A.length) return ''; const eux = A.filter((x) => x.camp === 'eux'), nous = A.filter((x) => x.camp === 'nous'), tous = A.map((x) => x.q), O = (this.congSel ||= {}); if (!tous.includes(O.from)) O.from = eux[0].q; if (!tous.includes(O.to) || O.to === O.from) O.to = O.from === me ? eux[0].q : me;
    const avis = (x) => `<div class="row"><span class="grow">${flag(x.q)} <b>${x.q === me ? 'Vous' : court(x.q)}</b><small>${x.q === me ? `vos armes valent ${x.attend} points` : x.attend >= 0 ? `attend ${x.attend} points` : `s’attend à céder ${-x.attend} points`} · ${x.recoit >= 0 ? `reçoit ${x.recoit}` : `cède ${-x.recoit}`}</small></span><b class="${x.ok ? 'pos' : 'neg'}">${x.q === me ? '' : x.ok ? 'Il signe' : x.camp === 'eux' ? `Refuse (manque ${x.manque})` : 'Lésé'}</b></div>`, puce = (act, v, on) => `<button data-act="${act}" data-v="${v}" class="${on ? 'on' : ''}">${v === me ? 'Vous' : court(v)}</button>`;
    const mis = C.L.map((o) => { const s = g.sites[o.i]; return `<div class="row"><span class="grow"><b>${esc(s.name)}</b><small>${court(s.owner)} → ${court(o.to)} · ${g.valLieu(s)} points</small></span>${bt('congLieu', '✕', { i: o.i, to: '' }, '', 'mini bad')}</div>`; }).join('') + C.O.map((o) => `<div class="row"><span class="grow"><b>${n0(o.or)} or</b><small>${court(o.from)} → ${court(o.to)} · ${Math.round(o.or / CONGRES.or)} points</small></span>${bt('congOr', '✕', { from: o.from, to: o.to, v: 0 }, '', 'mini bad')}</div>`).join('');
    const X = g.congresChoix(O.from, O.to, C).filter((c) => !C.L.some((o) => o.i === c.i)).slice(0, this.congPlus ? 40 : 6), or = C.O.find((o) => o.from === O.from && o.to === O.to)?.or || 0, non = eux.filter((x) => !x.ok), reste = Math.max(1, 3 - (g.t - C.t));
    return `<div class="card"><h3>Congrès chez ${court(C.h)}</h3><p class="small muted">Sans accord sous ${moisDe(reste)}, chacun rentre chez soi. Tous les ennemis doivent accepter ; un allié lésé signe, mais votre relation en souffre.</p><h4>Leur camp</h4>${eux.map(avis).join('')}<h4>Votre camp</h4>${nous.map(avis).join('')}<h4>Sur la table</h4>${mis || '<p class="small muted">Rien encore : la paix sans rien changer.</p>'}<div class="btns">${bt('congProjet', 'Demander un projet à l’hôte')}${C.L.length || C.O.length ? bt('congVide', 'Tout effacer') : ''}</div>
      <h4>Ajouter</h4><small class="muted">Qui cède</small><div class="chips fin-ch">${tous.map((q) => puce('congFrom', q, O.from === q)).join('')}</div><small class="muted">Qui reçoit</small><div class="chips fin-ch">${tous.filter((q) => q !== O.from).map((q) => puce('congTo', q, O.to === q)).join('')}</div>${X.map((c) => { const s = g.sites[c.i]; return `<div class="row"><span class="grow link" data-act="goSite" data-i="${c.i}"><b>${esc(s.name)}</b><small>${esc(g.regions[s.region]?.name || '')} · ${c.v} points</small></span>${bt('congLieu', 'Ajouter', { i: c.i, to: O.to }, '', 'mini')}</div>`; }).join('') || '<p class="small muted">Aucun lieu voisin à céder entre ces deux royaumes.</p>'}${!this.congPlus && X.length === 6 ? bt('congPlus', 'Voir plus de lieux') : ''}
      <div class="row"><span><b>${n0(or)} or</b><small>de ${court(O.from)} à ${court(O.to)}</small></span><span class="btns">${bt('congOr', '−', { from: O.from, to: O.to, v: Math.max(0, or - 250) }, or ? '' : 'Rien à retirer', 'mini')}${bt('congOr', '＋ 250', { from: O.from, to: O.to, v: or + 250 }, g.polities[O.from].gold < or + 1 ? 'Son trésor ne suit pas' : '', 'mini')}</span></div>
      <div class="btns">${bt('congSigne', 'Signer la paix pour tous', {}, non.length ? `Refus : ${non.map((x) => POLITIES[x.q].short).join(', ')}` : '', 'primary')}${bt('congFin', 'Quitter le congrès')}</div></div>`;
  },
  medHtml() {
    const g = this.g, L = g.mediables(); if (!L.length) return '';
    return `<details class="eco"><summary><b>Offrir votre médiation</b> <small class="muted">${pl(L.length, 'guerre')}</small></summary><p class="muted small">Il faut une ambassade chez les deux. Si la paix se fait : relation +8 avec chacun, réputation +4.</p>${L.slice(0, 12).map((x) => `<div class="row"><span class="grow">${flag(x.a)} ${court(x.a)} – ${flag(x.b)} ${court(x.b)}<small>${Math.round(100 * x.p)} % de chances · en guerre depuis ${moisDe(Math.max(1, x.t))}</small></span>${bt('mediation', '100 or', { a: x.a, b: x.b }, x.why || (this.me().gold < 100 ? 'Or insuffisant (100)' : ''), 'mini')}</div>`).join('')}</details>`;
  },

  // ---------- expéditions ----------
  tExpe() {
    const g = this.g, X = g.expes(), P = this.me(), L = g.expeCibles(); let b = '<p class="muted small">Envoyez quelqu’un là où votre carte est blanche. Chaque étape apporte des nouvelles, parfois un choix à faire. Au retour : la carte, des cours où ouvrir une ambassade, des plantes à cultiver ou des débouchés.</p>';
    for (const x of X) {
      const e = g.expeEv(x), n = x.path.length; b += `<div class="card gc"><div class="row"><span class="grow"><b>Vers ${esc(x.nom)}</b><small>${esc(PROFILS[x.prof].nom)}${x.guide ? `, guidés par les ${esc(NETS[x.guide].name)}` : ''} · ${pl(Math.max(0, x.h), 'personne')}</small></span><b>étape ${x.k + 1} sur ${n}</b></div><span class="vbar big"><i style="width:${Math.round(100 * x.k / n)}%"></i></span>`;
      if (e) b += `<h4>${esc(e.titre)}</h4><p class="small">${esc(e.text)}</p><div class="btns col">${e.choix.map((c, k) => bt('expeChoix', esc(c), { id: x.id, k }, '', k ? '' : 'primary')).join('')}</div>`; else b += `<p class="small muted">En route pour ${esc(g.sites[x.path[x.k]].name)}, encore ${moisDe(x.left)}.</p>`;
      if (x.log.length) b += `<details class="eco"><summary><small>Journal</small></summary>${x.log.map((l) => `<p class="small">${esc(g.sites[l.i].name)} — ${esc(l.x)}</p>`).join('')}</details>`; b += `<div class="btns">${bt('expeRappel', 'Rappeler', { id: x.id }, '', 'danger')}</div></div>`;
    }
    if (P.plantes?.length || P.debouches) b += `<h4>Ce qu’elles ont rapporté</h4>${(P.plantes || []).map((k) => `<div class="row"><span>${esc(PLANTES[k][0])}</span><small class="pos">${Object.entries(PLANTES[k][1]).map(([a, v]) => `${{ farm: 'vivres', trade: 'commerce', cityGold: 'or des villes', popGrowth: 'croissance', content: 'contentement' }[a]} +${v}${a === 'content' ? '' : ' %'}`).join(', ')}</small></div>`).join('')}${P.debouches ? `<div class="row"><span>${pl(P.debouches, 'débouché')} au loin</span><small class="pos">commerce +${String(1.5 * P.debouches).replace('.', ',')} %</small></div>` : ''}`;
    if (X.length < EXPE.max) {
      b += `<h4>Régions inconnues <small class="muted">${L.length}</small></h4>`; if (!L.length) b += '<p class="small">Toutes les régions à portée sont sur votre carte.</p>';
      b += L.filter((c) => !X.some((x) => x.r === c.r)).slice(0, this.expePlus ? 60 : 8).map((c) => {
        const on = this.expeSel === c.r, G = this.expeGuide && c.guides.includes(this.expeGuide) ? this.expeGuide : null, or = g.expeOr(c, G); let h = `<div class="row link" data-act="expeSel" data-r="${c.r}"><span class="grow"><b>${esc(c.nom)}</b><small>${c.mode === 'mer' ? 'par mer' : 'par terre'} · ${n0(c.km)} km · ${pl(c.n, 'étape')} · ${moisDe(c.mois)}</small></span><b>${n0(or)} or</b></div>`;
        if (on) h += `<div class="card">${c.guides.length ? `<small class="muted">Guides (−25 %, moins de pertes)</small><div class="chips fin-ch">${c.guides.map((k) => `<button data-act="expeGuide" data-k="${k}" class="${G === k ? 'on' : ''}">${esc(NETS[k].name)}</button>`).join('')}</div>` : ''}<div class="btns col">${Object.entries(PROFILS).map(([k, p]) => bt('expeGo', `${p.nom}<br><small>${p.text}</small>`, { r: c.r, p: k, g: G || '' }, P.gold < or ? `Or insuffisant (${or})` : '')).join('')}</div></div>`; return h;
      }).join(''); if (L.length > 8 && !this.expePlus) b += bt('expePlus', `Voir les ${L.length - 8} autres`);
    }
    if (P.expeLog?.length) b += `<details class="eco"><summary><b>Expéditions passées</b> <small class="muted">${P.expeN}</small></summary>${P.expeLog.map((x) => `<div class="row link" data-act="goSite" data-i="${x.i}"><span class="grow"><b>${esc(x.nom)}</b><small>${esc(x.T.join(', '))}</small></span></div>`).join('')}</details>`; return b;
  },

  // ---------- confréries ----------
  confDemHtml() {
    const g = this.g, L = g.confDemandes(); if (!L.length) return '';
    return `<h4>Ce qu’elles vous demandent</h4>${L.map(([k, d]) => `<div class="card"><b>${esc(NETS[k].full)}</b><p class="small">${esc(g.confDit(d))}</p><p class="small muted">Confiance +12, ${n0(g.confOr(k))} or et un pas vers le rang suivant. Encore ${moisDe(Math.max(1, d.fin - g.t))}.</p><div class="btns">${d.k === 'place' ? bt('confPlace', 'Les accueillir', { k }, '', 'primary') : d.i != null ? bt('goSite', 'Voir le lieu', { i: d.i }) : d.q ? bt('diploWith', `Voir ${court(d.q)}`, { p: d.q }) : bt('goSite', 'Voir la route', { i: d.a })}${bt('confRefus', 'Refuser', { k })}</div></div>`).join('')}`;
  },
  /** Vos deux alliées, leur accord, et les onze côte à côte avant de signer. */
  allieesHtml() {
    const g = this.g, me = g.player; if (g.regle < 2) return ''; const A = g.alliees(), trop = g.chartesDeTrop(); let b = `<h4>Vos alliées <small class="muted">${Math.min(A.length, ALLIEES)} sur ${ALLIEES}</small></h4>`;
    if (trop) b += `<p class="small neg">Vous protégez ${A.length} confréries, deux comptent. Retirez ${trop > 1 ? `${trop} chartes` : 'une charte'} : cette fois, sans perte de confiance.</p>`;
    if (!A.length) b += '<p class="small">Aucune. Une charte fait d’une confrérie votre alliée : elle transporte pour vous en priorité, conduit vos marchandises sur ses grandes routes et signe un accord de votre choix.</p>';
    b += A.map((k, i) => { const a = g.accordDe(k), N = NETS[k], f = g.confForce(k), v = g.emprise(k), on = this.accOpen === k, G = g.routesDe(k), la = g.netIn(k, me); return `<div class="card"><div class="row"><span class="grow"><b>${esc(N.name)}</b><small>${i >= ALLIEES ? 'en trop' : i ? 'seconde alliée' : 'alliée principale'} · ${la ? pl(la, 'quartier') + ' chez vous' : 'pas encore chez vous : faites-la venir'}</small></span>${trop ? bt('netPol', 'Retirer', { k, p: 'tol' }, '', 'mini') : i && la ? bt('confPrinc', 'En faire la principale', { k }, '', 'mini') : ''}</div>${i < ALLIEES && la ? `<p class="small">Accord : ${a ? `<b>${ACCORDS[a].nom}</b>, ${ACCORDS[a].text(f, N)}` : '<span class="neg">aucun</span>'}.${G.length ? ` Grandes routes : ${G.map((r) => RESERVES[r].nom).join(', ')}.` : ''}${v >= 40 ? ` Sa place dans votre commerce : ${v} sur 100. À partir de 60, lui reprendre sa charte ou un privilège arrête ses affaires chez vous pendant un an.` : ''}</p><div class="btns">${bt('accTog', on ? 'Fermer' : a ? 'Changer d’accord' : 'Choisir un accord', { k }, '', a ? '' : 'primary')}</div>${on ? `<div class="btns col">${Object.entries(ACCORDS).map(([q, X]) => bt('confAcc', `${X.nom}<br><small>${X.text(f, N)}</small>`, { k, a: q }, g.accordNon(k, q) || '')).join('')}</div>` : ''}` : ''}</div>`; }).join('');
    const L = Object.keys(NETS).filter((k) => !A.includes(k) && !g.netBanned(k, me)).map((k) => [k, g.confApport(k)]).sort((x, y) => !!y[1].chez - !!x[1].chez || y[1].or - x[1].or);
    return `${b}<details class="eco" ${!A.length ? 'open' : ''}><summary><b>Comparer les confréries</b> <small class="muted">avant de signer</small></summary>${L.map(([k, x]) => `<div class="row link" data-act="confVoir" data-k="${k}"><span class="grow"><b>${esc(NETS[k].name)}</b><small>${x.chez ? pl(x.chez, 'quartier') + ' chez vous' : 'absente de chez vous'} · ${x.villes} villes à l’étranger${x.neuves.length ? ` · <span class="pos">${x.neuves.map((r) => RESERVES[r].nom).join(', ')}</span>` : ''}</small></span><b class="pos">≈ +${n0(x.or)} or</b></div>`).join('')}<p class="muted small">Or par mois, estimé d’après vos produits et vos routes d’aujourd’hui. En vert : les grandes routes qu’elle seule vous ouvrirait.</p></details>`;
  },
  /** Ce qu'elle ouvre, où elle va s'étendre, qui elle gêne. */
  confApportHtml(k) {
    const g = this.g; if (g.regle < 2) return ''; const x = g.confApport(k), c = g.confCout(k), or = Math.round(g.nets[k].or || 0), R = g.rivales(k), L = g.confFinances(k), s = g.confOu(k), prix = g.confFinanceOr(k), su = s && (s.owner === g.player || g.vis[s.index]);
    return `${x.routes.map((r) => `<p class="small"><b>Grande route : ${RESERVES[r].nom}.</b> ${RESERVES[r].text}</p>`).join('')}<p class="small">Sa caisse : ${or} sur ${c}. Pleine, elle ouvre un comptoir${su ? `, sans doute à <b>${esc(s.name)}</b>` : ''}. La guerre, les surtaxes et les péages la font fuir ; de bonnes routes et la confiance l’attirent.${R.length ? ` Rivales : ${R.map((o) => esc(NETS[o].name)).join(', ')}.` : ''}</p>${L.length ? `<details class="eco"><summary><small>Payer son prochain comptoir à l’étranger · ${n0(prix)} or</small></summary><div class="btns col">${L.map((z) => bt('confFin', `${esc(z.name)}<br><small>${court(z.owner)}</small>`, { k, i: z.index }, this.me().gold < prix ? `Or insuffisant (${prix})` : '')).join('')}</div></details>` : ''}`;
  },
  /** Le rang de la confrérie, ce qu'il ouvre, et ce qu'on peut lui confier. */
  confHtml(k) {
    const g = this.g, r = g.confRang(k), R = RANGS_CONF[r], m = g.confMaison(k), man = g.confManque(k); let b = `<div class="card"><b>${R.nom}</b> <small>${'●'.repeat(r)}${'○'.repeat(4 - r)}</small><p class="small">${esc(R.text)}.</p>${r < 4 ? `<p class="small muted">Rang suivant, ${RANGS_CONF[r + 1].nom.toLowerCase()} : ${esc(RANGS_CONF[r + 1].text.toLowerCase())}. Il faut : ${esc(man)}.</p>` : ''}`;
    if (m) b += `<p class="small">Maison mère : <b>${esc(g.sites[m.i].name)}</b>${m.by === g.player ? ' <span class="pos">commerce +3 %, savoir +4 %</span>' : ` (${court(m.by)})`}</p>`;
    if (r === 4 && !m) { const v = g.maisonVille(k); b += `<div class="btns">${v ? bt('confMaison', `Installer sa maison mère à ${esc(v.name)} · ${n0(CONF.maison)} or<br><small>commerce +3 %, savoir +4 %, quartier au plus haut</small>`, { k, i: v.index }, g.maisonNon(k, v.index) || '', 'primary') : '<p class="small muted">Il lui faut une ville de niveau urbain 3 où elle vit.</p>'}</div>`; }
    if (r >= 2) {
      const Q = g.confCours(k).slice(0, 6), cap = g.alive().filter((p) => p.id !== g.player && g.captTotal(p.id, g.player) > 0), wG = g.confMissionNon(k, 'grain');
      b += `<h4>Lui confier une mission</h4><p class="muted small">Une tous les deux ans.</p><div class="btns col">${bt('confMis', 'Faire venir une personne de talent · 400 or', { k, m: 'gens' }, g.confMissionNon(k, 'gens') || '')}${bt('confMis', 'Acheter du grain au loin · 300 or', { k, m: 'grain' }, wG || '')}${cap.map((p) => bt('confMis', `Racheter vos captifs chez ${court(p.id)} · ${n0(g.confMissionPrix(k, 'rachat', p.id))} or`, { k, m: 'rachat', q: p.id }, g.confMissionNon(k, 'rachat', p.id) || '')).join('')}</div>${Q.length ? `<small class="muted">Plaider pour vous (150 or) auprès de :</small><div class="chips fin-ch">${Q.map((x) => bt('confMis', court(x.q), { k, m: 'plaider', q: x.q }, g.confMissionNon(k, 'plaider', x.q) || '')).join('')}</div>` : ''}`;
    }
    return `${b}${this.privHtml(k)}</div>`;
  },

  // ---------- autres grands projets ----------
  desListe() { const g = this.g; return g.propositionsDe('des') || g.garderPropositions('des', g.desseins()); },
  desHtml() {
    const g = this.g, on = this.desOpen; let b = `<div class="btns col"><button data-act="desTog" class="${on ? 'on' : ''}">🏰 Autres grands projets<br><small>routes et relais, défense, provinces, irrigation, capitale, ports</small></button></div>`; if (!on) return b; const L = this.desListe(); const neuf = `<div class="btns">${bt('desNeuf', 'Refaire la liste', {})}</div>`; if (!L.length) return `${b}<p class="small muted">Rien à proposer pour l’instant.</p>${neuf}`;
    return b + L.map((p, n) => `<div class="card"><b>${g.desGenre(p.genre)[0]} ${esc(p.nom)}</b><p class="small">${esc(p.effet)}.</p>${p.tr.map((t, k) => `<div class="row"><span class="grow">${esc(t.nom)}<small>${p.L.filter((w) => w.tr === k).map((w) => esc(w.nom)).slice(0, 4).join(', ')}</small></span>${bt('desGo', `${n0(p.L.filter((w) => w.tr === k).reduce((a, w) => a + w.cost, 0))} or`, { n, k }, '', 'mini')}</div>`).join('')}<div class="btns">${bt('desGo', `Tout lancer · ${n0(p.cost)} or`, { n, k: 'tout' }, '', 'primary')}</div></div>`).join('') + neuf;
  },
  /** Les tronçons d'un projet adopté, à lancer ou à arrêter. */
  desTr(p, X) { return `${p.tr.map((t, k) => { const e = X.T[k], fini = e.faits === e.n, att = p.L.map((w, i) => [w, X.E[i]]).find(([w, s]) => w.tr === k && s.e === 'attend'); return `<div class="row"><span class="grow">${esc(t.nom)}<small>${fini ? 'achevé' : t.on ? (e.cours ? `${pl(e.cours, 'chantier')} en cours` : att ? esc(att[1].why || 'en attente') : 'attend son tour') : 'pas encore lancé'}</small></span>${fini ? '<b class="pos">✓</b>' : bt('desTron', `${t.on ? 'Arrêter' : 'Lancer'} · ${n0(e.reste)} or`, { id: p.id, k }, '', 'mini')}</div>`; }).join('')}<div class="btns">${bt('desStop', 'Abandonner', { id: p.id }, '', 'danger')}</div>`; },
};

export const actsMonde = (g) => {
  const dis = (ui, el) => el?.dataset?.why && (ui.toast(el.dataset.why, 2800), true), fait = (ui, r, txt) => { ui.toast(r.ok ? txt : r.reason, 3000); ui.renderSheet(); ui.renderer.requestDraw(); };
  return {
    capt(d, el) { if (dis(this, el)) return; const r = g.captAgir(d.id, d.k, d.i != null && d.i !== '' ? Number(d.i) : null), n = r.ok ? n0(r.n) : ''; fait(this, r, { rancon: `+${n0(r.or || 0)} or`, echange: `${n} contre ${n} : ils rentrent`, libre: `${n} personnes libérées`, enroler: `${n} hommes s’enrôlent à ${r.lieu}`, installer: `${n} personnes s’installent à ${r.lieu}` }[d.k]); },
    racheter(d, el) { if (dis(this, el)) return; const r = g.racheter(d.q); fait(this, r, `${n0(r.n || 0)} des vôtres rentrent`); },
    razTog() { this.razOpen = !this.razOpen; this.renderSheet(); },
    razzia(d, el) { if (dis(this, el)) return; const s = g.sites[+d.i]; if (!g.atWar(g.player, s.owner) && !window.confirm(`Razzia à ${s.name} ? ${g.polityName(s.owner)} aura un motif de guerre, et votre réputation baissera.`)) return; const r = g.razzia(d.f, +d.i); this.toast(!r.fait ? r.reason : r.ok ? `${n0(r.or)} or, ${n0(r.viv)} vivres, ${n0(r.capt)} captifs` : `Repoussés : ${n0(r.perte)} pertes`, 3400); this.renderSheet(); this.renderer.requestDraw(); },
    congOuvre(d, el) { if (dis(this, el)) return; const r = g.ouvrirCongres(d.q, d.h); fait(this, r, 'Les délégués sont réunis'); },
    congProjet() { g.congresProjet(); this.renderSheet(); }, congVide() { g.cong.L = []; g.cong.O = []; this.renderSheet(); }, congPlus() { this.congPlus = true; this.renderSheet(); },
    congFrom(d) { this.congSel.from = d.v; this.renderSheet(); }, congTo(d) { this.congSel.to = d.v; this.renderSheet(); },
    congLieu(d) { const w = g.congresMettre(+d.i, d.to || null); if (w) this.toast(w, 2600); this.renderSheet(); }, congOr(d, el) { if (dis(this, el)) return; g.congresOr(d.from, d.to, +d.v); this.renderSheet(); },
    congSigne(d, el) { if (dis(this, el)) return; const r = g.signerCongres(); fait(this, r, `Paix signée par ${r.n} royaumes`); }, congFin() { if (!window.confirm('Quitter le congrès ? La guerre continue.')) return; g.cong = null; this.renderSheet(); },
    mediation(d, el) { if (dis(this, el)) return; const r = g.mediation(d.a, d.b); fait(this, r, r.paix ? 'Ils font la paix : on vous en sait gré' : 'Ils ne veulent rien entendre pour l’instant'); },
    expeSel(d) { const r = g.regions.find((x) => String(x.id) === d.r).id; this.expeSel = this.expeSel === r ? null : r; this.renderSheet(); }, expeGuide(d) { this.expeGuide = this.expeGuide === d.k ? null : d.k; this.renderSheet(); }, expePlus() { this.expePlus = true; this.renderSheet(); },
    expeGo(d, el) { if (dis(this, el)) return; const r = g.expeLancer(g.regions.find((x) => String(x.id) === d.r).id, d.p, d.g || null); this.expeSel = null; fait(this, r, `Ils partent : retour dans ${moisDe(r.mois || 1)} environ`); },
    expeChoix(d, el) { if (dis(this, el)) return; const r = g.expeChoix(d.id, +d.k); fait(this, r, r.reussi ? r.dit || 'Tout se passe bien' : `Cela tourne mal${r.dit ? ` : ${r.dit}` : ''}`); },
    expeRappel(d) { if (!window.confirm('Rappeler cette expédition ? L’or dépensé est perdu.')) return; g.expeRappeler(d.id); this.renderSheet(); },
    accTog(d) { this.accOpen = this.accOpen === d.k ? null : d.k; this.renderSheet(); }, confAcc(d, el) { if (dis(this, el)) return; this.accOpen = null; fait(this, g.signerAccord(d.k, d.a), 'Accord signé'); }, confPrinc(d) { fait(this, g.choisirPrincipale(d.k), 'Alliée principale'); }, confFin(d, el) { if (dis(this, el)) return; fait(this, g.confFinancer(d.k, Number(d.i)), 'Le comptoir ouvre'); },
    confVoir(d) { const x = document.getElementById(`net_${d.k}`); if (x) { x.open = true; x.scrollIntoView({ block: 'start' }); } },
    confPlace(d) { fait(this, g.confAccueillir(d.k), 'Ils s’installent'); }, confRefus(d) { g.confRefuser(d.k); this.renderSheet(); },
    confMaison(d, el) { if (dis(this, el)) return; fait(this, g.maisonFonder(d.k, +d.i), 'La maison mère s’installe chez vous'); }, confMis(d, el) { if (dis(this, el)) return; const r = g.confMission(d.k, d.m, d.q || null); fait(this, r, r.dit); },
    desTog() { this.desOpen = !this.desOpen; this.renderSheet(); }, desVoir(d) { this.desOn = this.desOn === d.id ? null : d.id; this.renderSheet(); },
    desNeuf() { g.garderPropositions('des', g.desseins()); this._stay = true; this.renderSheet(); },
    desGo(d) { const p = this.desListe()[+d.n]; if (!p) return; const tr = d.k === 'tout' ? p.tr.map((_, k) => k) : [+d.k]; this.openFinProjet(p, tr, { adopter: () => g.adopterProjet(p, { tr: [] }).p, apres: (x) => { if (x) this.desOn = x.id; } }); },
    desTron(d) { const p = g.projets_.find((x) => x.id === d.id), k = +d.k; if (!p) return; if (p.tr[k].on) { g.projetRegler(p.id, { tr: [k, false] }); this.renderSheet(); } else this.openFinProjet(p, [k]); },
    desStop(d) { const p = g.projets_.find((x) => x.id === d.id); if (!p || !window.confirm(`Abandonner « ${p.nom} » ? Ce qui est payé s’achève.`)) return; g.projetRegler(p.id, { stop: 1 }); this.renderSheet(); },
  };
};
export const chgMonde = () => ({ captVille(d, v) { this.captVille = Number(v); this.renderSheet(); } });
