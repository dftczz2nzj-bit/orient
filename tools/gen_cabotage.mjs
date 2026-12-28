// Écrit js/data/cabotage.js : les liaisons « le long de la côte » qui passeraient à travers les terres, à ne pas créer.
import fs from 'node:fs';
import { Game } from '../js/game.js';
import { LAND_RINGS } from '../js/data/land.js';
import { unproject } from '../js/geo.js';
const rings = LAND_RINGS.map((r) => { const R = r.ring || r; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [a, b] of R) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); } return { R, x0, x1, y0, y1 }; });
const land = (lon, lat) => { let c = false; for (const { R, x0, x1, y0, y1 } of rings) { if (lon < x0 || lon > x1 || lat < y0 || lat > y1) continue; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [xi, yi] = R[i], [xj, yj] = R[j]; if (yi > lat !== yj > lat && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c; } } return c; };
const g = new Game(); g.start(3, 'gb', 5);
const run = (A, B) => { const d = Math.hypot(B.x - A.x, B.y - A.y), n = Math.ceil(d / 0.08); let cur = 0, best = 0; for (let k = 1; k < n; k++) { const [lat, lon] = unproject(A.x + (B.x - A.x) * k / n, A.y + (B.y - A.y) * k / n); cur = land(lon, lat) ? cur + d / n : 0; best = Math.max(best, cur); } return best; };
const drawn = new Set(); for (const r of g.roads) if (r.kind !== 'land') { drawn.add(`${r.a}|${r.b}`); drawn.add(`${r.b}|${r.a}`); }
const co = g.coastIdx(), C = [];
for (let a = 0; a < co.length; a++) for (let b = a + 1; b < co.length; b++) { const i = co[a], j = co[b], A = g.sites[i], B = g.sites[j]; if (drawn.has(`${i}|${j}`) || Math.hypot(A.x - B.x, A.y - B.y) > 4) continue; C.push({ i, j, run: run(A, B) }); }
const P = g.sites.map((_, i) => i), top = (x) => (P[x] === x ? x : (P[x] = top(P[x]))), join = (a, b) => { P[top(a)] = top(b); };
for (const r of g.roads) if (r.kind === 'sea') join(r.a, r.b);
const bad = [];
for (const e of C.sort((a, b) => a.run - b.run)) { if (e.run <= 0.9) join(e.i, e.j); else if (top(e.i) !== top(e.j)) join(e.i, e.j); else bad.push(e); }   // on garde le passage s'il est le seul
console.log(C.length, 'liaisons côtières,', bad.length, 'à travers les terres ; pires :', bad.slice(-6).map((e) => `${g.sites[e.i].name} – ${g.sites[e.j].name} ${e.run.toFixed(1)}`).join(' ; '));
fs.writeFileSync('js/data/cabotage.js', `// Généré par tools/gen_cabotage.mjs : paires de ports séparées par les terres.\nexport const PAR_TERRE = new Set(${JSON.stringify(bad.map((e) => [g.sites[e.i].name, g.sites[e.j].name].sort().join('|')).sort())});\n`);
