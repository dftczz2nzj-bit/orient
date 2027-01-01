// Les routes qui se perdent dans l'inconnu : leur amorce sur la carte, et la fiche pour y envoyer une armée.
import { roadPoints } from './roadsprites.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mois = (m) => `${m} mois`;

/** Où poser la marque d'une ouverture : sur le chemin, à mi-route, jamais collée au lieu connu. */
export function reperes(ov) {
  const g = ov.game, cam = ov.cam, S = g.sites, nations = ov.layer === 'strategique'; if (!ov.fogOn || !g.vis || (ov.layer !== 'politique' && !nations) || cam.scale < (nations ? 7 : 10)) return [];
  const L = []; for (const o of g.ouvertures()) {
    const d = S[o.de], e = S[o.x], [dx, dy] = cam.toScreen(d.x, d.y), [ex, ey] = cam.toScreen(e.x, e.y); if (Math.max(dx, ex) < -20 || Math.max(dy, ey) < -20 || Math.min(dx, ex) > cam.w + 20 || Math.min(dy, ey) > cam.h + 20 || Math.hypot(ex - dx, ey - dy) < 26) continue;
    let P = roadPoints(o.r, S[o.r.a], S[o.r.b]); if (o.r.a !== o.de) P = [...P].reverse();
    let l = 0; const D = [0]; for (let i = 1; i < P.length; i++) D.push(l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const k = Math.max(1, D.findIndex((x) => x >= l * 0.5)), Q = P.slice(0, k + 1).map(([x, y]) => cam.toScreen(x, y));
    const [x, y] = Q[Q.length - 1], [u, v] = Q[Math.max(0, Q.length - 4)]; if (L.some((q) => Math.hypot(q.x - x, q.y - y) < 20)) continue; L.push({ o, Q, x, y, a: Math.atan2(y - v, x - u) });
  } return L;
}
/** L'amorce du chemin, en tirets, et une flèche ronde qu'on touche. */
export function dessinerOuvertures(ov, ctx) {
  const L = reperes(ov); if (!L.length) return; const cur = ov.ui.view === 'ouverture' ? ov.ui.ouvId : null;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const { o, Q, x, y, a } of L) {
    const on = cur === o.id, R = on ? 12 : 9.5;
    if (ov.layer === 'politique') { ctx.beginPath(); Q.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p)); ctx.setLineDash([2, 6]); ctx.strokeStyle = 'rgba(70,45,22,0.75)'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.setLineDash([]); }
    ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fillStyle = on ? '#ffd34d' : '#f3e7c6'; ctx.fill(); ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-R * 0.45, 0); ctx.lineTo(R * 0.45, 0); ctx.moveTo(R * 0.05, -R * 0.4); ctx.lineTo(R * 0.48, 0); ctx.lineTo(R * 0.05, R * 0.4); ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  } ctx.restore();
}
export const toucherOuverture = (ov, sx, sy) => { let b = null, m = 24; for (const q of ov ? reperes(ov) : []) { const d = Math.hypot(q.x - sx, q.y - sy); if (d < m) { m = d; b = q.o; } } return b && { o: b, d: m }; };

export const EXPLORER_UI = {
  suiteHtml() { return `<label class="chk"><input type="checkbox" data-act="explSuite" ${this.explSuite ? 'checked' : ''}> Continuer ensuite d’une route à l’autre</label>`; },
  vOuverture() {
    const g = this.g, o = g.ouverture(this.ouvId); if (!o) return { title: 'Route explorée', sub: '', body: '<p class="muted">On sait maintenant où elle mène.</p>' };
    const de = g.nomLieu(g.sites[o.de]), la = [...g.forces.values()].filter((f) => f.owner === g.player && f.expl?.to === o.vers), L = g.explArmees(o).filter((x) => !la.includes(x.f));
    let b = `<p class="small">Départ : <b>${esc(de)}</b>, vers ${o.cap}. Personne chez vous ne sait où elle mène : envoyez une armée voir.</p>`;
    b += la.map((f) => `<p class="small pos">${esc(f.name)} est en route.</p>`).join('');
    b += L.length ? '<h4>Qui envoyer ?</h4>' + L.map(({ f, p }) => `<div class="row"><span class="grow"><b>${esc(f.name)}</b><small class="muted">${Math.round(g.forceMen(f)).toLocaleString('fr-FR')} hommes · ${esc(g.nomLieu(g.sites[f.at]))}</small></span><button class="mini" data-act="explorer" data-f="${f.id}" data-o="${o.id}">Explorer · ${mois(p.m)}</button></div>`).join('') + this.suiteHtml()
      : la.length ? '' : '<p class="muted small">Aucune de vos armées ne peut y aller : aucune n’est disponible, ou une frontière fermée barre le chemin.</p>';
    return { title: 'Route inexplorée', sub: '', body: b };
  },
  /** Dans la fiche d'une armée à l'arrêt : les routes inconnues les plus proches. */
  explHtml(f) {
    const g = this.g; if (f.expl) return `<div class="row"><small class="fx">En exploration${f.expl.suite ? ', d’une route à l’autre' : ''}</small>${f.expl.suite ? `<button class="mini bad" data-act="explFin" data-f="${f.id}">S’arrêter au bout</button>` : ''}</div>`;
    const L = f.route.length || f.edge ? [] : g.explProches(f); if (!L.length) return '';
    return `<details data-k="expl"><summary>Explorer une route inconnue</summary>${L.map(({ o, p }) => `<div class="row"><span class="grow">Vers ${o.cap}<small class="muted">depuis ${esc(g.nomLieu(g.sites[o.de]))}</small></span><button class="mini" data-act="explorer" data-f="${f.id}" data-o="${o.id}">Explorer · ${mois(p.m)}</button></div>`).join('')}${this.suiteHtml()}</details>`;
  },
};
export const actsExplorer = {
  explSuite() { this.explSuite = !this.explSuite; },
  explFin(d) { const f = this.g.forces.get(d.f); if (f?.expl) delete f.expl.suite; this.renderSheet(); },
  explorer(d) { const g = this.g, f = g.forces.get(d.f), r = g.explorerRoute(d.f, d.o, !!this.explSuite); if (!r) { this.toast('Aucun chemin possible pour cette armée'); return; } this.moveMode = false; this.preview = null; this.toast(`${f.name} part explorer · environ ${f.eta} mois`); this.renderSheet(); this.renderer.requestDraw(); },
};
