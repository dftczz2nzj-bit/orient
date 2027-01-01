// Le dessin des canaux, dans le même trait que les fleuves : même eau, mêmes rives, et des jonctions ouvertes, sans barre ni bout qui dépasse.
import { tracer, ancre, versLaMer, versLeFleuve } from './tracer.js';
import { project } from './geo.js';

const CH = new WeakMap();
/** Les tracés d'un ouvrage : { L: points, mer: [bouts à la mer, vus de la mer vers les terres], lit } */
export function formeCanal(g, c) {
  const k = `${c.a}|${c.b}|${g._cnV || 0}`; let F = CH.get(c); if (F?.k === k) return F.v; let v;
  if (c.brins || c.pts) v = { T: (c.brins || [c.pts]).map((B) => B.map(([la, lo]) => project(la, lo))), mer: [], lit: true };   // un fleuve aménagé garde son lit
  else {
    const a = g.sites[c.a], b = g.sites[c.b], pr = (s) => s.coastal && (s.lv.port > 0 || !!c.grand), A = ancre(a, [b.x, b.y], c.grand ? null : g.riverOf(c.a), pr(a)), B = ancre(b, [a.x, a.y], c.grand ? null : g.riverOf(c.b), pr(b)), mer = []; let L = tracer(A.p, B.p, true);
    for (const [X, sens] of [[A, 0], [B, 1]]) if (X.t === 'mer') { const Q = versLaMer(sens ? [...L].reverse() : L, 0.05); if (!Q) continue; mer.push(Q); const q = Math.min(0.1, Q.large * 0.4), N = [[Q.pts[0][0] + Q.n[0] * q, Q.pts[0][1] + Q.n[1] * q], ...Q.pts]; L = sens ? N.reverse() : N; }
    const jon = []; for (const [X, sens] of [[A, 0], [B, 1]]) if (X.t === 'fleuve') { const Q = versLeFleuve(sens ? [...L].reverse() : L, X.dir); jon.push({ ...Q, nom: X.nom }); L = sens ? [...Q.pts].reverse() : Q.pts; }
    v = { T: [L], mer, jon, lit: false, bassins: [A, B].filter((x) => !x.t).map((x) => x.p) };
  }
  CH.set(c, { k, v }); return v;
}
const ligne = (ctx, L) => { ctx.beginPath(); ctx.moveTo(...L[0]); for (let i = 1; i < L.length - 1; i++) ctx.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2); ctx.lineTo(...L[L.length - 1]); };
/** L'évasement d'un canal qui débouche dans un fleuve : du milieu du lit (demi-largeur d0) jusqu'au canal, coins arrondis. */
function evase(ctx, m, w, d0) {
  const P = m.pts, r = w * 0.9, D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const at = (a) => { let i = 1; while (i < D.length - 1 && D[i] < a) i++; const t = Math.min(1, (a - D[i - 1]) / (D[i] - D[i - 1] || 1)); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
  const G = [], R = []; for (const k of [0, 0.02, 0.06, 0.13, 0.23, 0.36, 0.52, 0.7, 0.85, 1]) { const a = d0 + r * k, p = at(a), u = at(Math.max(0, a - w * 0.2)), v = at(a + w * 0.2), l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, c = r * (1 - k), h = w / 2 + r - Math.sqrt(Math.max(0, r * r - c * c)), x = -(v[1] - u[1]) / l * h, y = (v[0] - u[0]) / l * h; G.push([p[0] + x, p[1] + y]); R.push([p[0] - x, p[1] - y]); }
  ctx.beginPath(); G.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](...p)); R.reverse().forEach((p) => ctx.lineTo(...p)); ctx.closePath();
}
/** temps 'rive' : avant les fleuves ; 'eau' : après eux ; 'chantier' : les travaux. o : { w, bord, eau, rive, px, lit(nom) : largeur du fleuve, teinte(point) : couleur de l'eau ce mois-ci } en unités du monde. Après 'eau', redessiner l'eau des fleuves : elle recouvre le bout des canaux. */
export function dessinerCanaux(ctx, g, temps, o) {
  if (!g?.canaux_?.length) return; ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
  for (const c of g.canaux_) {
    const F = formeCanal(g, c), chantier = c.reste > 0; if (chantier !== (temps === 'chantier')) continue; const eau = (F.T[0] && o.teinte?.(F.T[0][F.T[0].length >> 1])) || o.eau;
    if (!chantier) for (const m of F.jon || []) { evase(ctx, m, o.w, (o.lit?.(m.nom) || o.w) / 2); if (temps === 'rive') { ctx.strokeStyle = o.rive; ctx.lineWidth = o.bord; ctx.stroke(); } else { ctx.fillStyle = eau; ctx.fill(); } }
    for (const L of F.T) {
      if (L.length < 2) continue;
      if (temps === 'rive' && !F.lit) { ctx.strokeStyle = o.rive; ctx.lineWidth = o.w + o.bord; ligne(ctx, L); ctx.stroke(); }
      if (temps === 'eau') { ctx.strokeStyle = eau; ctx.lineWidth = o.w; ligne(ctx, L); ctx.stroke(); }
      if (chantier) { ctx.strokeStyle = 'rgba(255,248,225,.85)'; ctx.lineWidth = 5.5 * o.px; ligne(ctx, L); ctx.stroke(); ctx.setLineDash([5 * o.px, 6 * o.px]); ctx.strokeStyle = '#6d7f8c'; ctx.lineWidth = 3 * o.px; ctx.stroke(); ctx.setLineDash([]); }
    }
    if (temps === 'eau') for (const p of F.bassins || []) { ctx.beginPath(); ctx.arc(...p, o.w * 1.1, 0, 7); ctx.fillStyle = eau; ctx.fill(); ctx.lineWidth = o.bord / 2; ctx.strokeStyle = o.rive; ctx.stroke(); }
  }
  ctx.restore();
}

/** Les bouches des canaux ouverts, à découper dans la côte avec celles des fleuves. */
export const bouchesCanaux = (g, w, eau) => (g?.canaux_ || []).filter((c) => !(c.reste > 0)).flatMap((c) => formeCanal(g, c).mer.map((m) => ({ m, w, eau })));
