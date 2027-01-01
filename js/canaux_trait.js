// Le dessin des canaux, dans le même trait que les fleuves : même eau, mêmes rives, et des jonctions ouvertes, sans barre ni bout qui dépasse.
import { tracer, ancre } from './tracer.js';
import { tracerEmbouchure } from './embouchures.js';
import { project } from './geo.js';

const CH = new WeakMap();
/** Les tracés d'un ouvrage : { L: points, mer: [bouts à la mer, vus de la mer vers les terres], lit } */
export function formeCanal(g, c) {
  const k = `${c.a}|${c.b}|${g._cnV || 0}`; let F = CH.get(c); if (F?.k === k) return F.v; let v;
  if (c.brins || c.pts) v = { T: (c.brins || [c.pts]).map((B) => B.map(([la, lo]) => project(la, lo))), mer: [], lit: true };   // un fleuve aménagé garde son lit
  else {
    const a = g.sites[c.a], b = g.sites[c.b], pr = (s) => s.coastal && (s.lv.port > 0 || !!c.grand), A = ancre(a, [b.x, b.y], c.grand ? null : g.riverOf(c.a), pr(a)), B = ancre(b, [a.x, a.y], c.grand ? null : g.riverOf(c.b), pr(b)), L = tracer(A.p, B.p, true);
    v = { T: [L], mer: [...(A.t === 'mer' ? [L] : []), ...(B.t === 'mer' ? [[...L].reverse()] : [])], lit: false, bassins: [A, B].filter((x) => !x.t).map((x) => x.p) };
  }
  CH.set(c, { k, v }); return v;
}
const ligne = (ctx, L) => { ctx.beginPath(); ctx.moveTo(...L[0]); for (let i = 1; i < L.length - 1; i++) ctx.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2); ctx.lineTo(...L[L.length - 1]); };
/** temps 'rive' : avant les fleuves ; 'eau' : après eux ; 'mer' : après le trait de côte ; 'chantier' : les travaux. o : { w, bord, eau, rive, cote, trait, mer, px, s } en unités du monde. */
export function dessinerCanaux(ctx, g, temps, o) {
  if (!g?.canaux_?.length) return; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
  for (const c of g.canaux_) {
    const F = formeCanal(g, c), chantier = c.reste > 0; if (chantier !== (temps === 'chantier')) continue;
    for (const L of F.T) {
      if (L.length < 2) continue;
      if (temps === 'rive' && !F.lit) { ctx.strokeStyle = o.rive; ctx.lineWidth = o.w + o.bord; ligne(ctx, L); ctx.stroke(); }
      if (temps === 'eau') { ctx.strokeStyle = o.eau; ctx.lineWidth = o.w; ligne(ctx, L); ctx.stroke(); }
      if (chantier) { ctx.strokeStyle = 'rgba(255,248,225,.85)'; ctx.lineWidth = 5.5 * o.px; ligne(ctx, L); ctx.stroke(); ctx.setLineDash([5 * o.px, 6 * o.px]); ctx.strokeStyle = '#6d7f8c'; ctx.lineWidth = 3 * o.px; ctx.stroke(); ctx.setLineDash([]); }
    }
    if (temps === 'eau') for (const p of F.bassins || []) { ctx.beginPath(); ctx.arc(...p, o.w * 1.1, 0, 7); ctx.fillStyle = o.eau; ctx.fill(); ctx.lineWidth = o.bord / 2; ctx.strokeStyle = o.rive; ctx.stroke(); }
    if (temps === 'mer') for (const L of F.mer) tracerEmbouchure(ctx, { pts: L }, o.w, o.s, o.eau, o.cote, o.trait, o.mer ? 0.9 : 1.9, o.mer || null);
  }
  ctx.restore();
}
