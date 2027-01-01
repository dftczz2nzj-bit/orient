// Après la victoire : le partage des conquêtes entre vous, vos alliés et l'ancien maître. On voit l'humeur de chacun avant de signer.
import { POLITIES } from './data/polities.js';
import { flagURL } from './flags.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), $ = (i) => document.getElementById(i);
export const PARTAGE_UI = {
  /** Ouvre le partage s'il y en a un à faire. */
  partageVoir() { const g = this.g; if (!g.partageDu || g.partageDu.t !== g.t) return false; this.ptA = {}; this.ptB = g.partageDu; $('modal').hidden = false; if (this.rM) this.rM.id = null; this.partageEcrire(); return true; },
  partageEcrire() {
    const g = this.g, B = g.partageDu, A = this.ptA ||= {}, S = g.sites, me = g.player; if (!B) return; const H = g.humeurAllies(B, A), L = B.L.filter((x) => S[x.i].owner === me && S[x.i].kind !== 'pont' && !g.cachee(S[x.i])), flag = (q) => `<img class="flag" src="${flagURL(q, POLITIES[q].css)}" alt="">`, haut = $('modal').querySelector('.pt-l')?.scrollTop || 0;
    const bar = (h) => `<div class="card"><div class="row"><span class="grow">${flag(h.q)} <b>${esc(POLITIES[h.q].short)}</b><small>reçoit ${Math.round(h.eu)} sur ${Math.round(h.attend)} attendus, pour sa part des combats</small></span><b class="${h.rel > 0 ? 'pos' : h.rel < 0 ? 'neg' : ''}">${h.dit}${h.rel ? `<br><small>relations ${h.rel > 0 ? '+' : '−'}${Math.abs(h.rel)}</small>` : ''}</b></div></div>`;
    $('modal').innerHTML = `<div class="dlg xfer"><h3>Le partage des conquêtes</h3><p class="small muted">${H.length ? 'Ces lieux sont à vous jusqu’à ce que vous en décidiez. Vos alliés attendent leur part, à la mesure de ce qu’ils ont fait pendant la guerre.' : 'Gardez ces lieux, ou rendez-en à leur ancien maître : il vous en saura gré.'}</p>${H.map(bar).join('')}<div class="btns">${H.length ? '<button data-act="ptJuste">Partage équitable</button>' : ''}<button data-act="ptTout" data-v="">Tout garder</button><button data-act="ptTout" data-v="rendre">Tout rendre</button></div>`
      + `<div class="pt-l" style="max-height:38vh;overflow:auto">${L.map((x) => `<label class="row"><span class="grow"><b>${esc(S[x.i].name)}</b><small>vaut ${Math.round(g.valeurButin(S[x.i]))} · pris à ${esc(POLITIES[x.de]?.short || '')}</small></span><select data-chg="pt" data-i="${x.i}" style="font-size:16px;max-width:48%"><option value="">Pour nous</option>${B.dus.filter((d) => g.polities[d.q]?.alive).map((d) => `<option value="${d.q}" ${A[x.i] === d.q ? 'selected' : ''}>${esc(POLITIES[d.q].short)}</option>`).join('')}<option value="rendre" ${A[x.i] === 'rendre' ? 'selected' : ''}>Rendre</option></select></label>`).join('')}</div><div class="btns"><button class="primary" data-act="ptSigner">Signer le partage</button></div></div>`;
    const l = $('modal').querySelector('.pt-l'); if (l) l.scrollTop = haut;
  },
};
export const actsPartage = (g) => ({
  ptOuvrir() { this.partageVoir(); },
  ptJuste() { this.ptA = g.partageJuste(g.partageDu); this.partageEcrire(); },
  ptTout(d) { this.ptA = d.v ? Object.fromEntries(g.partageDu.L.map((x) => [x.i, d.v])) : {}; this.partageEcrire(); },
  ptSigner() { const r = g.partager(this.ptA || {}); $('modal').hidden = true; $('modal').innerHTML = ''; const f = r?.H.filter((h) => h.rel < 0).length || 0; this.toast(!r ? 'Déjà partagé' : f ? `Partage signé : ${f} allié${f > 1 ? 's' : ''} mécontent${f > 1 ? 's' : ''}` : 'Partage signé'); this.renderSheet(); this.renderer.requestDraw(); },
});
export const chgPartage = (g) => ({ pt(d, v) { const A = this.ptA ||= {}; if (v) A[d.i] = v; else delete A[d.i]; this.partageEcrire(); } });
