// Les eaux sans issue : des fleuves qui finissent dans un lac fermé, trop petit pour le fond de carte. Dessin seulement, ni port ni navigation.
import { project } from './geo.js';
export const BASSINS = [
  { nom: 'Mer Morte', r: [[31.78, 35.5], [31.76, 35.56], [31.6, 35.6], [31.4, 35.58], [31.25, 35.55], [31.08, 35.5], [31.03, 35.42], [31.15, 35.38], [31.35, 35.4], [31.55, 35.43], [31.7, 35.46]] },
  { nom: 'Lac Hamoun', r: [[31.55, 61.5], [31.45, 61.68], [31.25, 61.72], [31.05, 61.6], [30.92, 61.4], [30.95, 61.2], [31.12, 61.1], [31.35, 61.15], [31.5, 61.3]] },
];
let P = null;
const chemins = () => (P ||= BASSINS.map(({ r }) => { const L = r.map(([la, lo]) => project(la, lo)), n = L.length, m = (i) => [(L[i % n][0] + L[(i + 1) % n][0]) / 2, (L[i % n][1] + L[(i + 1) % n][1]) / 2], p = new Path2D(); p.moveTo(...m(n - 1)); L.forEach((q, i) => p.quadraticCurveTo(...q, ...m(i))); p.closePath(); return p; }));
/** temps 'rive' : avant les fleuves ; 'eau' : après, pour qu'ils y entrent sans barre. */
export function dessinerBassins(ctx, temps, couleur, trait = 0) { ctx.save(); ctx.setLineDash([]); for (const p of chemins()) { if (temps === 'rive') { ctx.strokeStyle = couleur; ctx.lineWidth = 2 * trait; ctx.stroke(p); } else { ctx.fillStyle = couleur; ctx.fill(p); } } ctx.restore(); }
