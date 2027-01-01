// Travaux → Maître d'œuvre : qui bâtit, quoi, jusqu'à quel niveau, et pour combien.
import { OEUVRES, RANGS_OE, OE_MAX } from './engine/oeuvre.js';
import { PROJET } from './engine/projets.js';
import { classeDef } from './engine/defense.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n0 = (v) => Math.round(v).toLocaleString('fr-FR'), pl = (n, w) => `${n0(n)} ${w}${n > 1 ? 's' : ''}`;
const BUDGETS = [250, 500, 1000, 2000, 4000, 8000];

export const OEUVRE_UI = {
  tOeuvre() {
    const g = this.g, me = g.player, o = g.oeuvreDe(me), x = g.maitreOe(me), I = g.idleOf(me, 'gov').slice(0, 12), choix = (t) => `<select data-chg="oeNom"><option value="">${t}</option>${I.map((y) => `<option value="${y.id}">${esc(y.name)} (administration ${Math.round(g.talent(y, 'gov'))})</option>`).join('')}</select>`;
    if (!x) return `<p class="small">Confiez vos chantiers à une personne de votre cour : elle bâtit seule, à chaque tour, ce que vous lui demandez, dans la limite de votre budget.</p><p class="small muted">Plus elle est douée en administration, moins elle paie : jusqu’à 15 % de moins.</p>${I.length ? `<div class="card oe-n">${choix('Choisir votre maître d’œuvre…')}</div>` : '<p class="small neg">Personne n’est libre à la cour. Recrutez quelqu’un, ou libérez un poste.</p>'}`;
    const chips = (V, cur, act, nom) => `<div class="chips">${V.map((v) => `<button data-act="${act}" data-v="${v ?? ''}" class="${cur === v ? 'on' : ''}">${nom(v)}</button>`).join('')}</div>`;
    let or = 0, up = 0, n = 0;
    const sel = (k) => `<select data-chg="oeLv" data-k="${esc(k)}" aria-label="${esc(g.nomOe(k))}"><option value="0">Non</option>${Array.from({ length: OE_MAX(k) }, (_, i) => `<option value="${i + 1}" ${o.O[k] === i + 1 ? 'selected' : ''}>${k === 'terre' ? 'Oui' : k === 'route' ? g.niveauOe(k, i + 1) : `Niv. ${i + 1}`}</option>`).join('')}</select>`;
    const etat = (k) => {
      if (!o.O[k]) return ''; const P = g.planOe(k, o.O[k], me); or += P.or; up += P.up; n += P.reste; const B = [P.cours && `${n0(P.cours)} en cours`, P.tech && `${n0(P.tech)} attendent la technologie`, P.pop && `${n0(P.pop)} attendent des habitants`, P.place && (k === 'route' ? `${n0(P.place)} sans l’accord du voisin` : k === 'terre' ? `${n0(P.place)} trop loin ou trop risquées` : `${n0(P.place)} sans emplacement libre`)].filter(Boolean);
      return P.reste ? `<small>${n0(P.L.length)} possible${P.L.length > 1 ? 's' : ''} maintenant · reste ${n0(P.or)} or${P.up ? ` · entretien +${n0(P.up)}` : ''}</small>${B.length ? `<small class="muted">${B.join(', ')}</small>` : ''}` : B.length ? `<small>Rien d’autre à ouvrir</small><small class="muted">${B.join(', ')}</small>` : '<small class="pos">Tout est fait</small>';
    };
    const etoile = (k) => (o.O[k] ? `<button class="mini oe-p ${o.prio === k ? 'on' : ''}" data-act="oePrio" data-k="${esc(k)}" aria-label="Priorité">${o.prio === k ? '★' : '☆'}</button>` : '');
    const ligne = (k) => `<div class="row oe-l"><span class="grow"><b>${OEUVRES[k].name}</b>${etat(k)}</span>${etoile(k)}${sel(k)}</div>`, bloc = (t, G) => `<h4>${t}</h4>${Object.keys(OEUVRES).filter((k) => OEUVRES[k].g === G && (k !== 'terre' || g.regle >= 2)).map(ligne).join('')}`;
    const lieux = (r) => g.sites.filter((s) => s.owner === me && s.kind !== 'mer' && s.rang !== 'nu' && classeDef(s) === r).length;
    const rangs = Object.entries(RANGS_OE).filter(([r]) => lieux(r)).map(([r, nom]) => `<div class="oe-r"><div class="row"><b class="grow">${nom} <small class="muted">${n0(lieux(r))}</small></b></div>${[['def', 'Défenses'], ['wall', 'Enceintes']].map(([c, t]) => `<div class="row oe-l"><span class="grow">${t}${etat(`${c}|${r}`)}</span>${etoile(`${c}|${r}`)}${sel(`${c}|${r}`)}</div>`).join('')}</div>`).join('');
    const corps = bloc('Villes et campagnes', 'villes') + bloc('Logistique', 'logi') + `<h4>Défenses, par rang</h4><p class="muted small">Les villes « sans défense » sont laissées de côté. Une enceinte demande d’abord un ouvrage de défense.</p>${rangs}`;
    const L = o.log, mois = o.budget && or ? Math.ceil(or / o.budget) : 0;
    return `${this.pCard(x, '<button class="mini" data-act="oeFin">Relever</button>', `Il paie ses chantiers ${Math.round(100 * g.rabaisOe(me))} % moins cher`)}`
      + `<p class="small">${L ? (L.n ? `Au dernier tour : <b>${pl(L.n, 'chantier')} ouvert${L.n > 1 ? 's' : ''}</b>, ${n0(L.or)} or. <span class="muted">${Object.entries(L.N).map(([k, v]) => `${g.nomOe(k)} ${v}`).join(', ')}</span>` : esc(L.why)) : 'Il commence à la fin du tour.'}</p>`
      + `<p class="small"><b>Dépenser par tour</b></p>${chips([...BUDGETS, null], o.budget, 'oeBud', (v) => (v ? n0(v) : 'Tout ce qu’il peut'))}<p class="small"><b>Toujours garder au trésor</b></p>${chips(PROJET.reserves, o.garde, 'oeGar', (v) => (v ? n0(v) : 'Rien'))}`
      + `<p class="small muted">${n ? `Reste à bâtir : ${pl(n, 'ouvrage')}, ${n0(or)} or${mois ? `, soit ${mois > 23 ? `${String(Math.round(mois / 1.2) / 10).replace('.', ',')} ans` : `${mois} mois`} à ce rythme` : ''}${up >= 1 ? `. L’entretien montera de ${n0(up)} or par mois` : ''}.` : 'Choisissez un niveau à atteindre pour chaque type voulu.'} Il s’arrête si vos comptes passent dans le rouge.</p>`
      + `<div class="btns"><button data-act="oePause" class="${o.pause ? 'primary' : ''}">${o.pause ? 'Reprendre' : 'Mettre en pause'}</button><button data-act="oeVite">Ouvrir des chantiers maintenant</button><button data-act="oeNeuf" class="${o.neuf !== false ? 'on' : ''}">Nouveaux bâtiments : ${o.neuf !== false ? 'oui' : 'non'}</button></div>`
      + `<p class="small muted">★ : à finir avant le reste. Sinon, il avance un peu partout, les niveaux les plus bas et les lieux importants d’abord.</p>${corps}`;
  },
};
export const actsOeuvre = (g) => ({
  oeFin() { g.nommerOe(null); this.renderSheet(); },
  oeBud(d) { g.reglerOe({ budget: d.v ? Number(d.v) : null }); this.renderSheet(); },
  oeGar(d) { g.reglerOe({ garde: Number(d.v) || 0 }); this.renderSheet(); },
  oePause() { g.reglerOe({ pause: !g.oeuvreDe().pause }); this.renderSheet(); },
  oeNeuf() { g.reglerOe({ neuf: g.oeuvreDe().neuf === false }); this.renderSheet(); },
  oePrio(d) { const o = g.oeuvreDe(); g.reglerOe({ prio: o.prio === d.k ? null : d.k }); this.renderSheet(); },
  oeVite() { const o = g.oeuvreDe(); if (o.pause) return this.toast('Il est en pause'); if (o.fait === g.t) return this.toast('Il a déjà travaillé ce tour-ci'); g.oeuvreMois([], g.player, true); g.emit(false); this.toast(o.log?.n ? `${pl(o.log.n, 'chantier')} ouvert${o.log.n > 1 ? 's' : ''}, ${n0(o.log.or)} or` : o.log?.why || 'Donnez-lui d’abord un ordre', 2800); this.renderSheet(); },
});
export const chgOeuvre = (g) => ({
  oeNom(d, v) { if (v && !g.nommerOe(v)) this.toast('Cette personne n’est plus libre'); this.renderSheet(); },
  oeLv(d, v) { g.reglerOe({ k: d.k, lv: Number(v) }); this.renderSheet(); },
});
