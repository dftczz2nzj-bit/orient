// Le nombre de villages qu'une province peut fonder, et la vitesse des trajets en barge.
import { Game } from '../js/game.js';
let bad = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAUX', t); if (!c) bad++; };
const g = new Game(); g.start(1, 'et', 3); const p = g.polities.et, cap = g.sites[g.capitalOf('et')], r = cap.region, V0 = g.villagesProv(r), v = g.sites.filter((s) => s.owner === 'et' && s.region === r && s.kind === 'ville');
ok(V0.n === 0 && V0.max === 2 + 2 * v.length + v.reduce((a, s) => a + s.lv.urb, 0), `au départ : ${V0.n} sur ${V0.max}`);
const T = () => { for (const s of v) for (let a = 0; a < 6.2; a += 0.5) for (const d of [0.3, 0.5, 0.7]) { const t = g.terreLibre(s.lat + d * Math.sin(a), s.lon + d * Math.cos(a)); if (!t.non && t.region === r && g.accesMois(t) < 5) return t; } return null; };
let dernier = null; for (let k = 0; k < 80; k++) { const t = T(); if (!t) break; p.gold = 1e5; dernier = g.ouvrirIci(t.lat, t.lon, 'etat', g.cultures(t)[0]); if (!dernier.ok) break; }
const P = g.villagesProv(r); ok(P.n === P.max && P.plein && !dernier.ok && /villages fondés/.test(dernier.reason), `la province s’arrête à ${P.n} : ${dernier.reason}`);
{ const t = T(); ok(t && !g.prospPlan(t).ok && !g.ouvrirIci(t.lat, t.lon, 'prosp').ok, 'les mines comptent aussi'); }
g.setVocation(r, { but: 'nourrir' }); for (let k = 0; k < 40; k++) { p.gold = 1e5; const N = []; g.vocationMois('et', p, N); } ok(g.villagesProv(r).n === P.n, 'une vocation ne dépasse pas la limite');
{ const N = []; for (const s of g.sites) if (s.owner === 'et' && s.region === r && s.gis && !s.gis.c) s.gis.c = 1; for (const s of g.sites) if (s.owner === 'et' && s.region === r && s.kind !== 'ville' && s.kind !== 'pont') { s.mv = null; if (!(s.lv.res > 0)) s.lv.res = 1; } delete p.voc[r].max; for (let k = 0; k < 5; k++) g.vocationMois('et', p, N); ok(N.filter((x) => /plus de nouveaux villages/.test(x.text)).length === 1, 'prévenu une seule fois'); }
{ const s = v[0]; s.lv.urb++; const Q = g.villagesProv(r); ok(Q.max === P.max + 1 && !Q.plein, 'une ville agrandie donne une place'); s.lv.urb--; }
{ const s = g.sites.find((x) => x.foundee && x.owner === 'et' && x.kind === 'ferme'); g.enVille(s); s.lv.urb = 1; const Q = g.villagesProv(r); ok(Q.n === P.n - 1 && Q.max === P.max + 3, 'un village devenu ville libère sa place et en administre d’autres'); }
{ const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(JSON.stringify(h.villagesProv(r)) === JSON.stringify(g.villagesProv(r)), 'même compte après relecture'); }
// les voisins en barge d'un seul passage : exactement ceux de riverLeg
{ const Q = g.sites.filter((s) => s.owner && s.kind !== 'pont' && g.riverOf(s.index)).slice(0, 400); Q.forEach((s, k) => { s.quai = 1 + k % 3; }); let n = 0, ecart = 0; g.atWar = (a, b) => a !== b; Q.forEach((s, k) => { s.lv.def = k % 9 ? 0 : 2; });   // des places ennemies en travers
  for (const [pid, m, l] of [['et', true, false], ['et', false, false], ['ot', true, false], ['ot', false, false]]) for (const s of Q.slice(0, 60)) { const A = g.riverNbrs(pid, s.index, m), B = [...g.riverFrom(s.index).keys()].map((j) => [j, g.riverLeg(pid, s.index, j, m, l)]).filter(([, x]) => x); n += B.length; if (A.length !== B.length) { ecart++; continue; } for (const [j, x] of B) { const a = A.find((q) => q.to === j); if (!a || Math.abs(a.len - x.len) > 1e-9 || Math.abs(a.km - x.km) > 1e-9 || Math.abs(a.fk - x.fk) > 1e-9) { ecart++; break; } } }
  ok(n > 200 && !ecart, `${n} trajets en barge comparés, ${ecart} écart`); }
process.exit(bad ? 1 : 0);
