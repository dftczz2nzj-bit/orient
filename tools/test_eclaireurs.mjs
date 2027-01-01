// Les éclaireurs : sous-régions, propositions différentes d'une partie à l'autre, prix annoncé = prix payé, sauvegarde.
import { Game } from '../js/game.js'; import { TRAITS } from '../js/engine/eclaireurs.js';
let ko = 0; const ok = (c, t) => { console.log(`${c ? 'ok ' : 'KO '} ${t}`); if (!c) ko++; };
const essai = async (seed) => { const g = new Game(); g.start(1, 'et', seed); const p = g.polities.et; p.gold = 9000; const r = g.sites[g.capitalOf('et')].region, t0 = performance.now(), C = g.coins(r), ms = Math.round(performance.now() - t0); for (const c of C.slice(0, 4)) g.envoyerEcl(c.lat, c.lon, 'vivres'); for (let i = 0; i < 2; i++) await g.endTurn(() => 'auto'); return { g, p, C, ms }; };
const a = await essai(3), b = await essai(8), { g, p, C } = a;
ok(C.length >= 5 && new Set(C.map((c) => c.nom)).size === C.length, `${C.length} sous-régions en ${a.ms} ms : ${C.slice(0, 4).map((c) => c.nom).join(', ')}`);
const E = g.eclsDe().filter((e) => e.C), F = b.g.eclsDe().filter((e) => e.C), T = E.flatMap((e) => e.C); ok(E.length >= 3 && T.length >= 6, `${E.length} rapports, ${T.length} emplacements`);
const communs = T.filter((c) => F.flatMap((e) => e.C).some((d) => d.lat === c.lat && d.lon === c.lon)).length; ok(communs <= T.length / 3, `une autre partie propose d’autres endroits (${communs} commun sur ${T.length})`);
ok(new Set(T.map((c) => c.tr)).size >= 4, `trouvailles : ${[...new Set(T.map((c) => c.tr))].join(', ')}`);
ok(T.every((c) => !g.terreLibre(c.lat, c.lon).non), 'tous constructibles');
const faux = []; let n = 0; for (const e of E) { const c = e.C[0], s = g.terreEcl(c.lat, c.lon, c.tr), r = g.cultures(s)[0], P = g.valeurPlan(s, 'etat', r), or = p.gold, x = g.ouvrirIci(c.lat, c.lon, 'etat', r, 'et', c.tr); if (!x.ok) continue; n++; const z = g.sites[x.i]; if (Math.round(or - p.gold) !== P.cost || z.mv.left !== P.mois || Math.abs(z.mv.r - P.risque) > 4 || z.pop !== 40 + (TRAITS[c.tr]?.pop || 0)) faux.push(`${c.tr} payé ${or - p.gold}/${P.cost} mois ${z.mv.left}/${P.mois} risque ${z.mv.r}/${P.risque}`); }
ok(n >= 2 && !faux.length, `${n} villages ouverts au prix et au délai annoncés ${faux.join(' ; ')}`);
{ const h = new Game(); h.loadData(JSON.parse(JSON.stringify(g.saveData()))); ok(h.eclsDe().length === g.eclsDe().length && h.sites.length === g.sites.length, 'la sauvegarde garde les rapports'); }
{ const h = new Game(); h.start(1, 'et', 3); const q = h.polities.et; q.gold = 9000; for (const c of h.coins(h.sites[h.capitalOf('et')].region).slice(0, 2)) h.envoyerEcl(c.lat, c.lon); for (let i = 0; i < 2; i++) await h.endTurn(() => 'auto'); const n = h.eclsDe().length, e = h.eclsDe().find((x) => x.C?.length > 1), c = e.C[0], s = h.terreEcl(c.lat, c.lon, c.tr), x = h.ouvrirIci(c.lat, c.lon, 'etat', h.cultures(s)[0], 'et', c.tr); ok(x.ok && h.eclsDe().length === n - 1 && !h.eclsDe().includes(e), 'un seul emplacement par rapport : les autres sont abandonnés, les autres rapports restent'); }
await g.endTurn(() => 'auto'); ok(g.eclsDe().every((e) => !e.C || e.C.every((c) => !g.terreLibre(c.lat, c.lon).non)), 'un emplacement pris disparaît du rapport');
console.log(ko ? `${ko} échec(s)` : 'tout va bien'); process.exit(ko ? 1 : 0);
