// Rester au même endroit : quand un menu se réécrit après une action, les volets ouverts le restent et l'élément touché ne bouge pas à l'écran.
const LIVE = 2500;   // durée pendant laquelle le dernier toucher sert de repère
const word = (el) => (el ? el.textContent.replace(/[\d\s.,%+−\-·/()]+/g, ' ').trim().slice(0, 60) : '');
/** Signature d'un élément, stable d'une réécriture à l'autre ; les éléments jumeaux reçoivent un rang. */
const sigOf = (el) => {
  if (el.tagName === 'DETAILS' || el.tagName === 'SUMMARY') { const s = el.tagName === 'DETAILS' ? el.querySelector('summary') : el, c = (el.tagName === 'DETAILS' ? el.parentElement : el.closest('details')?.parentElement)?.closest('.card, details'); return `v|${word(s.querySelector('b') || s.firstElementChild || s)}|${c ? word(c.querySelector('b')) : ''}`; }
  if (el.tagName === 'H4') return `h|${word(el.firstChild)}`; const d = el.dataset; return `a|${d.act || d.chg || d.inp}|${Object.keys(d).filter((k) => k !== 'why' && k !== 'act').sort().map((k) => k + d[k]).join('|')}`;
};
const sigs = (box, sel) => { const m = new Map(), n = {}; for (const el of box.querySelectorAll(sel)) { const s = sigOf(el), i = (n[s] = (n[s] || 0) + 1); m.set(`${s}#${i}`, el); } return m; };
const MARKS = '[data-act],[data-chg],[data-inp],summary,h4';

/** Mémoire d'un cadre défilant : volets ouverts et position, par page. */
export class Reste {
  constructor(box) { this.box = box; this.mem = {}; this.id = null; this.tap = null; }
  /** L'utilisateur vient de toucher cet élément. */
  touch(el) { if (!this.box.contains(el)) { this.tap = null; return; } for (const [s, e] of sigs(this.box, MARKS)) if (e === el) { this.tap = { s, t: Date.now() }; return; } }
  /** Réécrit le cadre. id : page affichée ; vid : clé des volets ; back : retrouver la position d'une visite précédente ; scroller : ce qui défile. */
  write(id, vid, html, { back = false, stay = false, scroller = null } = {}) {
    const box = this.box, sc = () => scroller?.() || box; let marks = null, top = 0;
    if (this.id != null) {
      const o = (this.mem[this.vid] ||= { v: {}, y: {} }); for (const [s, d] of sigs(box, 'details')) o.v[s] = d.open; o.y[this.id] = sc().scrollTop;
      // repère : l'élément touché, sinon ce qui est juste au-dessus
      if (this.id === id) { top = sc().scrollTop; const tap = this.tap && Date.now() - this.tap.t < LIVE ? this.tap : null; if (tap) { marks = [...sigs(box, MARKS)].map(([s, e]) => [s, e.getBoundingClientRect()]).filter(([, r]) => r.height > 0).map(([s, r]) => [s, r.top]); const y = marks.find(([s]) => s === tap.s)?.[1]; if (y == null) marks = null; else { const far = ([s, h]) => (s === tap.s ? -1 : h <= y + 1 ? y - h : 1e5 + h - y); marks.sort((a, b) => far(a) - far(b)); } } }
      else if (stay) top = sc().scrollTop; else if (back) top = this.mem[vid]?.y[id] || 0;
    }
    box.innerHTML = html; const v = this.mem[vid]?.v; if (v) for (const [s, d] of sigs(box, 'details')) if (s in v && d.open !== v[s]) d.open = v[s];
    sc().scrollTop = top; this.id = id; this.vid = vid;
    if (marks) { const now = sigs(box, MARKS); for (const [s, y] of marks) { const e = now.get(s); if (!e) continue; const r = e.getBoundingClientRect(); if (!r.height) continue; sc().scrollTop += r.top - y; this.tap = { s, t: Date.now() }; break; } }
  }
}
