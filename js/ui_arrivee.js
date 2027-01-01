// Nouvelle partie : arriver d'Europe dans le port et à l'époque de son choix.
import { ERAS } from './data/eras.js';
import { POLITIES } from './data/polities.js';
import { flagURL } from './flags.js';
import { openCarte } from './carte.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plat = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const EUROPE = ['pt', 'es', 'nl', 'gb', 'fr', 'ru'], REEL = { pt: 1498, es: 1565, nl: 1596, gb: 1612, fr: 1668, ru: 1639 };
const drapeau = (q) => `<img class="flag" src="${flagURL(q, POLITIES[q].css)}" alt="">`;

export const ARRIVEE_UI = {
  /** Les ports où l'on peut débarquer. */
  arrPorts() { const g = this.g; return g.sites.filter((s) => g.debarquable(s.index)).sort((a, b) => b.pop - a.pop); },
  arrPuissances() {
    const g = this.g, md = document.getElementById('modal'), E = ERAS[this.startEra - 1]; md.hidden = false;
    md.innerHTML = `<div class="dlg start"><h3>Arriver d’Europe · ${E.start}</h3><p class="muted small">Choisissez une puissance, puis le port où elle débarque. Vous partez avec une seule ville, des navires, des soldats et l’appui de votre métropole.</p><div class="plist">${EUROPE.map((q) => { const n = g.countOwned(q); return `<div class="row link" data-act="arrVille" data-p="${q}">${drapeau(q)}<span class="grow"><b>${esc(POLITIES[q].name)}</b><small>${n ? `déjà là : vous gardez ses ${n} lieux et ajoutez ce port` : `absente en ${E.start} · dans l’histoire, arrivée vers ${REEL[q]}`}</small></span><span>›</span></div>`; }).join('')}</div><div class="btns"><button data-act="arrRetour">‹ Royaumes</button></div></div>`;
  },
  arrVilles(q = this.arrP) {
    const g = this.g, md = document.getElementById('modal'); this.arrP = q; md.hidden = false; const L = this.arrPorts();
    md.innerHTML = `<div class="dlg start"><h3>${drapeau(q)} Où débarquer ?</h3><div class="btns"><button class="primary" data-act="arrCarte">Choisir sur la carte</button></div><input type="search" id="arrQ" placeholder="Chercher parmi ${L.length} ports" style="width:100%;box-sizing:border-box;margin:8px 0;padding:10px 12px;font-size:16px;color:var(--ink,#f4ead2);background:rgba(0,0,0,.35);border:1px solid var(--gold,#c9a24a);border-radius:10px"><div class="plist" id="arrL"></div><div class="btns"><button data-act="arrEurope">‹ Puissances</button></div></div>`;
    const liste = () => { const t = plat(document.getElementById('arrQ').value.trim()), R = L.filter((s) => !t || plat(`${s.name} ${g.regions[s.region]?.name || ''} ${s.owner ? g.polityName(s.owner) : 'libre'}`).includes(t)).sort((a, b) => (t ? plat(b.name).startsWith(t) - plat(a.name).startsWith(t) : 0)).slice(0, 40); document.getElementById('arrL').innerHTML = R.map((s) => `<div class="row link" data-act="arrGo" data-i="${s.index}"><span class="grow"><b>${esc(s.name)}</b><small>${esc(g.regions[s.region]?.name || '')} · ${s.owner ? esc(g.polityName(s.owner)) : 'libre'} · ${Math.round(s.pop).toLocaleString('fr-FR')} hab.</small></span><span>›</span></div>`).join('') || '<p class="muted small">Aucun port de ce nom.</p>'; };
    document.getElementById('arrQ').oninput = liste; liste();
  },
  arrSurCarte() {
    const g = this.g, q = this.arrP, L = this.arrPorts(), P = new Set(L.map((s) => s.index)), md = document.getElementById('modal'); let choix = null, parti = false; md.hidden = true;
    openCarte(g, {
      title: 'Où débarquer ?', hint: () => 'Touchez un port.', focus: L, can: (s) => P.has(s.index), sel: (s) => s.index === choix, tapSite: (i) => { if (P.has(i)) choix = i; else this.toast('Il faut un port, qui ne soit pas une capitale'); },
      dots: () => L.map((s) => ({ i: s.index, ok: true, on: s.index === choix, small: s.index !== choix, label: s.index === choix ? s.name : '' })),
      panel: () => { const s = choix != null && g.sites[choix]; return s ? `<p class="small"><b>${esc(s.name)}</b> · ${esc(g.regions[s.region]?.name || '')} · ${s.owner ? esc(g.polityName(s.owner)) : 'libre'}</p><div class="btns"><button class="primary" data-cact="go">Débarquer ici</button></div>` : '<p class="small muted">Aucun port choisi.</p>'; },
      act: (a) => { if (a !== 'go' || choix == null) return; parti = true; document.getElementById('carte')?.remove(); this.arrPartir(choix); },
      onClose: () => { if (!parti) this.arrVilles(q); },
    });
  },
  arrPartir(i) { document.getElementById('modal').hidden = true; this.onRestart(this.startEra, this.arrP, true, i); },
};
export const actsArrivee = {
  arrEurope() { this.arrPuissances(); }, arrRetour() { this.showPolities(this.startEra); }, arrVille(d) { this.arrVilles(d.p); }, arrCarte() { this.arrSurCarte(); },
  arrGo(d) { const s = this.g.sites[Number(d.i)]; if (confirm(`Débarquer à ${s.name} avec ${POLITIES[this.arrP].short} ?`)) this.arrPartir(s.index); },
};
