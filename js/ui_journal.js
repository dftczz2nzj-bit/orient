// La cloche : ce qui attend une décision, puis les nouvelles des douze derniers mois. Un toucher ouvre ce dont elles parlent.
import { MONTHS } from './engine/util.js';
import { ICON, catIcon, unitIcon } from './icons.js';
import { cibleNote, cibleVive } from './journal.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const IC = () => ({ battle: ICON.sword, capture: ICON.flag, build: catIcon('urb'), recruit: unitIcon('inf'), diplo: ICON.scroll, revolt: ICON.bell, supply: ICON.food, tech: ICON.star, siege: ICON.sword, gold: ICON.gold, gov: ICON.crown, move: ICON.map });
const attrs = (c) => `data-a="${c.a}" ${Object.entries(c.d).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')}`;

export const JOURNAL_UI = {
  /** Une nouvelle du bilan, reliée à son objet. */
  noteRow(n) { const c = cibleNote(n, this.g); return `<div class="row link note" data-act="noteGo" ${attrs(c)} ${n.jn ? `data-n="${n.jn}"` : ''}>${IC()[n.type] || ''}<span class="grow">${esc(n.text)}</span><span>›</span></div>`; },
  journalHtml() {
    const g = this.g, J = [...(g.journal || [])].reverse(), neuf = J.filter((e) => !e.v), L = this.jNeuf ? neuf : J, max = this.jTout ? 999 : 40, I = IC(); if (!J.length) return '<h4>Nouvelles</h4><p class="muted small">Les nouvelles de chaque mois resteront ici un an.</p>';
    let b = `<h4>Nouvelles</h4><div class="btns"><button data-act="jFiltre" data-v="" class="${this.jNeuf ? '' : 'on'}">Toutes</button><button data-act="jFiltre" data-v="1" class="${this.jNeuf ? 'on' : ''}">À voir (${neuf.length})</button>${neuf.length ? '<button data-act="jLu">Tout marquer comme vu</button>' : ''}</div>`, t = null;
    for (const e of L.slice(0, max)) { if (e.t !== t) { t = e.t; const m = e.t; b += `<p class="small muted jm"><b>${MONTHS[((m % 12) + 12) % 12]} ${g.startYear + Math.floor(m / 12)}</b></p>`; } b += `<div class="row link note ${e.v ? 'vu' : ''}" data-act="noteGo" data-n="${e.n}" ${attrs(e)}>${I[e.k] || ''}<span class="grow">${e.v ? esc(e.x) : `<b>${esc(e.x)}</b>`}</span><span>${e.v ? '✓' : '›'}</span></div>`; }
    return b + (L.length ? '' : '<p class="muted small">Vous avez tout vu.</p>') + (L.length > max ? `<div class="btns"><button data-act="jPlus">Voir les ${L.length - max} plus anciennes</button></div>` : '');
  },
};
export const actsJournal = (g) => ({
  noteGo(d) { const e = d.n && (g.journal || []).find((x) => x.n === Number(d.n)); if (e) e.v = 1; document.getElementById('modal').hidden = true; if (!cibleVive({ a: d.a, d }, g)) { this.toast(d.a === 'openForce' ? 'Cette armée n’existe plus' : 'Il n’y a plus rien à voir'); this.renderSheet(); return; } if (this.acts[d.a]) this.acts[d.a].call(this, { ...d }); },
  jFiltre(d) { this.jNeuf = !!d.v; this.renderSheet(); },
  jPlus() { this.jTout = true; this.renderSheet(); },
  jLu() { for (const e of g.journal || []) e.v = 1; this.renderSheet(); },
});
