// Longues listes : ce qui demande votre attention d'abord, le reste plié par province. Et la cour : ses places comptées, la faction qui sort quand une autre entre.
import { facNom } from './data/factions.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n0 = (v) => Math.round(v).toLocaleString('fr-FR');
export const COURT = 12;   // jusqu'à ce nombre de lignes, une liste reste ouverte

export const LISTES_UI = {
  /** Un groupe qui se plie, et qui le reste quand la page se redessine. n : lignes ; ouvert : état de départ. */
  pli(cle, titre, info, html, ouvert = false) { const P = (this.plis ||= {}), o = P[cle] ?? ouvert; return `<div class="row link pli" data-act="pli" data-k="${esc(cle)}" data-v="${o ? '' : 1}"><span class="grow"><b>${o ? '▾' : '▸'} ${titre}</b></span><small class="muted">${info}</small></div>${o ? html() : ''}`; },
  /** Range des lignes par province. ligne(x) → html, urgent(x) → à montrer d'abord, tri(x) → poids de la province. */
  parProvince(cle, L, { ligne, region, urgent = () => false, info = (X) => `${X.length}`, titre = 'À voir d’abord' }) {
    if (L.length <= COURT) return L.map(ligne).join(''); const g = this.g, U = L.filter(urgent), R = new Map(); for (const x of L) { const r = region(x); (R.get(r) || R.set(r, []).get(r)).push(x); }
    return (U.length ? `<h4>${titre} <small class="muted">${U.length}</small></h4>${U.slice(0, 6).map(ligne).join('')}${U.length > 6 ? this.pli(`${cle}:u`, 'Les autres', U.length - 6, () => U.slice(6).map(ligne).join('')) : ''}` : '') + '<h4>Par province</h4>'
      + [...R].sort((a, b) => b[1].length - a[1].length).map(([r, X]) => this.pli(`${cle}:${r}`, esc(g.regions[r]?.name || ''), info(X), () => X.map(ligne).join(''))).join('');
  },
  /** L'armée du royaume, et ce que le pays peut en porter. */
  armeeHtml() {
    const g = this.g, A = g.armee(), k = g.surArmee(g.player), pc = Math.round(100 * A.part); let e = 0; for (const u of g.units.values()) if (u.owner === g.player && g.estEtranger(u)) e += u.men;
    return `<div class="stats"><div><i>Soldats</i><b class="${A.men > A.aise ? 'neg' : ''}">${n0(A.men)}</b></div><div><i>À l’aise jusqu’à</i><b>${n0(A.aise)}</b></div><div><i>Maximum</i><b>${n0(A.max)}</b></div></div><p class="muted small">${pc} % de vos habitants sont sous les armes.${k > 1.005 ? ` <span class="neg">C’est trop pour le pays : leur entretien coûte ${Math.round(100 * (k - 1))} % de plus.</span>` : ''}${e ? ` ${Math.round(100 * e / Math.max(1, A.men))} % viennent d’une autre culture et se battent à peu près moitié moins bien.` : ''}</p>`;
  },
  /** Ce que la ville peut faire sans garnison. */
  miliceHtml(s) { const g = this.g; if (!s.owner || s.kind === 'pont') return ''; const m = g.miliceDe(s), t = g.tientMois(s); return `<p class="small">Milice : <b>${n0(m)}</b> habitants armés, sans solde. ${m >= 30 || s.lv.def || s.wall ? `Même sans garnison, la place tient environ <b>${t} mois</b>${s.siege ? ` (siège commencé depuis ${s.siege.months})` : ''}.` : 'Trop peu pour fermer les portes.'}</p>`; },
  etrHtml(us) { const B = this.g.bilanEtr(us); return !B || B.part < 0.03 ? '' : `<p class="small ${B.vaut < 0.6 ? 'neg' : 'muted'}">${Math.round(100 * B.part)} % de soldats d’une autre culture : ils valent ${Math.round(100 * B.vaut)} % des vôtres.${B.cadres < 0.2 ? ' Trop peu des vôtres pour les encadrer.' : ''} <span class="muted">Un général d’une faction de leur pays les rend plus sûrs, jamais autant que vos soldats.</span></p>`; },
  boutonSortie(f) { const w = this.g.facSortieNon(f), ok = this.facVireOk === f; return `<div class="btns"><button class="mini danger ${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''} data-act="facVire" data-f="${f}">${ok ? 'Confirmer : toute la faction quitte la cour' : 'Laisser partir cette faction'}</button></div>`; },
  /** Laquelle laisse sa place ? data : l'action à reprendre avec la faction choisie. */
  placeHtml(fam, act, data) {
    const g = this.g, me = g.player, W = g.facPower(me), L = g.facPresentes(me).filter((f) => f !== fam).sort((a, b) => W[a] - W[b]), attr = Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
    return `<div class="card"><b>Votre cour n’a de place que pour ${g.facMax(me)} factions.</b><p class="small">Pour accueillir ${esc(facNom(fam, g.player))}, l’une doit partir : ses gens perdent leurs postes et ceux qui la suivent vous en voudront.</p><div class="btns col ords">${L.map((f) => { const w = g.facSortieNon(f, me), n = g.courtOf(me).filter((x) => x.fam === f); return `<button data-act="${act}" ${attr} data-out="${f}" class="${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''}>${esc(facNom(f, g.player))} s’en va<br><small>${n.length} à la cour · influence ${Math.round(100 * W[f])} % · vous perdez ${esc(this.donTxt(f))}</small></button>`; }).join('')}<button data-act="facNon">Annuler</button></div></div>`;
  },
};
export const actsListes = (g) => ({
  pli(d) { (this.plis ||= {})[d.k] = !!d.v; this.renderSheet(); },
  facNon() { this.facRepl = null; this.renderSheet(); },
  facVire(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); if (this.facVireOk !== d.f) { this.facVireOk = d.f; this.toast('Touchez encore pour confirmer'); return this.renderSheet(); } this.facVireOk = null; const r = g.facSortir(d.f); this.toast(r.ok ? `${facNom(d.f, g.player)} : ${r.n} personnes quittent la cour` : r.reason); g.recompute(); g.emit(false); this.renderSheet(); },
});
