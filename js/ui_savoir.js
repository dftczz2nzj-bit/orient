// Finances → Savoir : où en est la technologie, d'où elle vient, face à qui, et comment aller plus vite.
import { POLITIES } from './data/polities.js';
import { PALIERS } from './engine/savoirbilan.js';
import { flagURL } from './flags.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n0 = (v) => Math.round(v).toLocaleString('fr-FR'), n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('fr-FR'), pl = (n, w) => `${n0(n)} ${w}${n > 1 ? 's' : ''}`;
const duree = (m) => (m < 24 ? `${m} mois` : `${n0(m / 12)} ans`), sg = (v) => `${v < 0 ? '−' : '+'}${n1(Math.abs(v))}`;
const LIEN = { coop: 'coopération', alliance: 'alliance', protectorat: 'protectorat' };

export const SAVOIR_UI = {
  tTechno() {
    const g = this.g, me = g.player, nt = g.natTech(me), B = g.techBilan(), R = g.techRang(), V = g.techVoisins(), Q = g.techBonus(), C = g.techEpoque(), nom = (q) => esc(POLITIES[q].short), sec = (t, x, s = '', on = false) => `<details class="eco" ${on ? 'open' : ''}><summary><b>${t}</b>${s ? ` <small class="muted">${s}</small>` : ''}</summary>${x}</details>`, li = (n, v, sub = '') => `<div class="row"><small>${n}${sub ? `<br><span class="muted">${sub}</span>` : ''}</small><small class="${v < 0 ? 'neg' : 'pos'}"><b>${sg(v)}</b></small></div>`;
    const H = (g.history || []).filter((h) => h.natTech != null), av = H.find((h) => h.t >= g.t - 60), prog = av && g.t - av.t >= 6 ? nt - av.natTech : null;
    let b = `<div class="stats"><div><i>Votre niveau</i><b>${nt} <small class="muted">/ 50</small></b></div><div><i>Rang</i><b>${R.rang}${R.rang > 1 ? 'e' : 'er'} <small class="muted">sur ${R.sur}</small></b></div><div><i>Points par mois</i><b class="pos">+${n0(B.total)}</b></div></div>`;
    b += `<p class="small">${nt >= 50 ? 'Vous avez atteint le plus haut niveau.' : B.mois == null ? '<span class="neg">Votre technologie n’avance presque plus.</span>' : `Niveau ${nt + 1} dans environ <b>${duree(B.mois)}</b> à ce rythme.`} Moyenne des royaumes : ${n1(R.moy)}, le plus avancé : ${R.max}.${prog ? ` ${prog > 0 ? `${sg(prog)} en ${duree(g.t - av.t)}.` : ''}` : ''}</p><p class="muted small">Votre niveau est la moyenne de vos ${pl(B.tete, 'lieu').replace(/lieus$/, 'lieux')} les plus avancés, soit un sur cinq. Chaque lieu gagne ses propres points.</p>`;

    // voisins
    const max = Math.max(nt, ...V.map((v) => v.tech), 1), bar = (q, t, moi) => `<div class="stat-l${moi ? ' moi' : ''}"><div class="row ${moi ? '' : 'link'}" ${moi ? '' : `data-act="diploWith" data-p="${q}"`}><span><img class="flag" src="${flagURL(q, POLITIES[q].css)}"> ${nom(q)}</span><b>${t}${moi || t === nt ? '' : ` <small class="${t > nt ? 'neg' : 'pos'}">${t > nt ? '+' : '−'}${Math.abs(t - nt)}</small>`}</b></div><div class="stat-b"><i style="width:${Math.max(2, Math.round(100 * t / max))}%;background:${POLITIES[q].css}"></i></div></div>`;
    const T = [...V.map((v) => [v.q, v.tech]), [me, nt]].sort((x, y) => y[1] - x[1] || (x[0] === me ? -1 : 1)), im = T.findIndex((x) => x[0] === me), L = T.slice(0, T.length === 8 ? 8 : 7); if (im >= L.length) L.push(T[im]);
    b += `<h4>Face à vos voisins</h4>${V.length ? (this.batAll === 'techV' ? T : L).map(([q, t]) => bar(q, t, q === me)).join('') + (T.length > L.length && this.batAll !== 'techV' ? `<button data-act="batAll" data-k="techV">Voir les ${T.length - L.length} autres</button>` : '') : '<p class="muted small">Aucun voisin.</p>'}`;

    // sources
    const A = Object.entries(B.accords).sort((x, y) => y[1] - x[1]);
    b += `<h4>D’où viennent vos points</h4>${li('Lieux de culte et d’étude', B.culte, 'leur niveau, et la population de la ville')}${B.bonus ? li('Bonus du royaume', B.bonus, `${sg(this.g.nv(me, 'techPts'))} % sur ces lieux`) : ''}${li('Villes et bourgs', B.villes, '0,25 par lieu bâti')}${B.chezSoi ? li('Échanges entre vos lieux', B.chezSoi, 'les plus avancés instruisent leurs voisins') : ''}${A.map(([q, v]) => li(`Accord avec ${nom(q)}`, v, 'par vos lieux voisins des siens')).join('')}${B.etrangers ? li('Quartiers étrangers', B.etrangers, 'des peuples plus avancés vivant chez vous') : ''}${B.rattrapage ? li('Rattrapage', B.rattrapage, `${pl(B.nRat, 'lieu en retard').replace('lieu en retards', 'lieux en retard')} : 6 points chacun`) : ''}${Math.abs(B.allure) >= 0.05 ? li(B.allure < 0 ? 'En avance sur votre temps' : 'En retard sur votre temps', B.allure, `niveau courant en ${g.year} : ${n0(C)}. ${[B.lent && `${n0(B.lent)} très en avance, qui ralentissent`, B.vite && `${n0(B.vite)} en retard, qui accélèrent`].filter(Boolean).join(' ; ')}`) : ''}${B.contrat ? li(B.mult ? 'Recherche achetée' : 'Recherche vendue', B.contrat) : ''}<div class="row"><b>Total par mois</b><b class="pos">+${n1(B.total)}</b></div>`;
    b += sec('Vos bonus', (Q.map(([n, v]) => `<div class="row"><small>${esc(n)}</small><small class="${v < 0 ? 'neg' : 'pos'}"><b>${sg(v)} %</b></small></div>`).join('') || '<p class="small">Aucun pour l’instant.</p>') + '<p class="muted small">Ils augmentent ce que donnent les lieux de culte et d’étude. Pour en gagner : papier, santal, lapis, café ou camphre (les produire ou en recevoir), un ministre de la Religion et du savoir, des bâtiments savants dans votre palais.</p>', `${sg(g.nv(me, 'techPts'))} % en tout`, true);

    // accords
    const faits = V.filter((v) => v.lien), poss = V.filter((v) => !v.lien && !v.guerre && (v.moi >= 0.05 || v.lui >= 0.05)).sort((x, y) => (y.ok - x.ok) || y.moi - x.moi), ga = (v) => `${v.moi >= 0.05 ? `vous ${sg(v.moi)}` : 'rien pour vous'}, ${v.lui >= 0.05 ? `eux ${sg(v.lui)}` : 'rien pour eux'} par mois`;
    b += `<h4>Accords de coopération</h4><p class="muted small">Un accord fait circuler le savoir entre vos lieux et les siens quand une route, ou une liaison entre deux ports, les relie directement. Celui qui est en retard y gagne le plus. Une alliance ou un protectorat a le même effet.</p>`;
    b += faits.map((v) => `<div class="row link" data-act="diploWith" data-p="${v.q}"><span class="grow"><b>${nom(v.q)}</b> <small class="muted">${LIEN[v.lien]}, niveau ${v.tech}</small><br><small class="${v.moi >= 0.05 ? 'pos' : 'muted'}">${ga(v)}</small></span><span>›</span></div>`).join('') || '<p class="small">Aucun accord en cours.</p>';
    const ligne = (v) => `<div class="row"><span class="grow link" data-act="diploWith" data-p="${v.q}"><b>${nom(v.q)}</b> <small class="muted">niveau ${v.tech}, relation ${v.rel}</small><br><small class="${v.moi >= 0.05 ? 'pos' : 'muted'}">${ga(v)}</small>${v.emb && !v.ok && v.why ? `<br><small class="neg">${esc(v.why)}</small>` : ''}</span>${v.emb ? `<button class="mini ${v.ok ? '' : 'dis'}" ${v.ok ? '' : `data-why="${esc(v.why)}"`} data-act="coopAvec" data-p="${v.q}">Proposer</button>` : `<button class="mini" data-act="diploWith" data-p="${v.q}">Ambassade…</button>`}</div>`;
    if (poss.length) b += sec('Accords possibles', poss.slice(0, 12).map(ligne).join('') + '<p class="muted small">Il faut une ambassade chez eux et une relation d’environ 15.</p>', ((k) => (k ? `${k} prêt${k > 1 ? 's' : ''} à signer` : 'aucun prêt à signer'))(poss.filter((v) => v.ok).length), true);
    const gue = V.filter((v) => v.guerre && v.moi >= 0.05); if (gue.length) b += `<p class="muted small">En guerre, donc sans échange possible : ${gue.map((v) => nom(v.q)).join(', ')}.</p>`;

    // aller plus vite
    const K = g.techConseils(); if (K.length) b += sec('Apprendre plus vite', K.map((k) => { const s = g.sites[k.i]; return `<div class="row"><span class="grow link" data-act="goBat" data-i="${k.i}"><b>${esc(s.name)}</b><br><small>${esc(g.slotLabel({ ...s, lv: { ...s.lv, rel: k.lv } }, 'rel'))}, niveau ${k.lv} · ${sg(k.g)} point${k.g >= 2 ? 's' : ''} par mois</small></span><button class="mini ${k.ok ? '' : 'dis'}" ${k.ok ? '' : `data-why="${esc(k.why)}"`} data-act="build" data-i="${k.i}" data-cat="rel">${n0(k.cost)} or</button></div>`; }).join('') + '<p class="muted small">Les lieux qui donnent le plus pour leur prix.</p>', 'les meilleurs chantiers');
    const F = PALIERS.filter(([n]) => n > nt), D = PALIERS.filter(([n]) => n <= nt);
    b += sec('À quoi elle sert', `${F.slice(0, 5).map(([n, t]) => `<div class="row"><small><b>Niveau ${n}</b></small><small>${esc(t.join(', '))}</small></div>`).join('')}<p class="muted small">Chaque niveau d’un lieu donne aussi 5 % de plus au revenu de base de ses exploitations, et ses nouvelles troupes sont mieux armées : environ 6 % de force par niveau face à un ennemi de son temps.${D.length ? ` Déjà acquis : ${esc(D.flatMap(([, t]) => t).slice(-5).join(', '))}.` : ''}</p>`, F[0] ? `prochain palier : niveau ${F[0][0]}` : 'tout est ouvert');
    return b + this.savoirHtml();
  },
};
export const actsSavoir = (g) => ({
  coopAvec(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); const r = g.propose('coop', g.player, d.p); this.toast(r.ok ? `${POLITIES[d.p].short} : accord signé` : r.reason); this.renderSheet(); },
});
