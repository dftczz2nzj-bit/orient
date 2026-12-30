// Vue logistique : temps de trajet, chemins, et ouvrages qui les raccourcissent.
import { Game } from '../js/game.js';
const g = new Game(); g.start(3, 'mu', 7); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const me = 'mu', S = g.sites, cap = g.polities[me].capital; g.polities[me].gold = 1e6;
const L = g.logiDe([cap], { arme: 'inf' }), B = g.logiBilan(L); ok(L.T[cap] === 0 && B.loin.length > 20 && B.moy > 0, `${B.loin.length} lieux atteints, ${B.moy.toFixed(1)} mois en moyenne, ${B.loin[0].name} à ${L.T[B.loin[0].index].toFixed(1)}`);
// le même temps qu'une vraie armée, ce mois-ci, à un tour près
const u = g.garrisonUnits(S[cap]).find((x) => x.cls === 'inf'), f = g.createForce(me, [u.id], cap); g.t += (9 - g.month + 12) % 12; const L9 = g.logiDe([cap], { arme: 'inf', mois: 9 }); let ecart = 0, n = 0;
for (const s of B.loin.filter((x) => L9.T[x.index] > 0.5 && L9.T[x.index] < 2.5).slice(0, 30)) { const r = g.route(cap, s.index, me, false, null, false, f); if (!r) continue; const m = g.marchEta(f, r.path).m; n++; ecart = Math.max(ecart, Math.abs(m - Math.ceil(L9.T[s.index] / (f.general ? 1 : 0.85)))); }
ok(n > 5 && ecart <= 1, `${n} trajets comparés à une vraie armée : ${ecart} mois d’écart au plus`);
const c = g.logiDe([cap], { arme: 'cav' }), a = g.logiDe([cap], { arme: 'art' }), x = B.loin[0].index; ok(c.T[x] < L.T[x] && a.T[x] > L.T[x], 'la cavalerie va plus vite, les canons plus lentement');
const E = g.logiDe([cap], { arme: 'inf', eau: true, mer: true }); ok(B.loin.every((s) => E.T[s.index] <= L.T[s.index] + 1e-9), 'fleuves et mer ne rallongent jamais');
const et = g.logiEtapes(E, x); ok(et.length && et[et.length - 1].v === x && et[0].u === cap && Math.abs(et.reduce((q, e) => q + e.t, 0) - E.T[x]) < 1e-6, `${et.length} étapes, dont la somme fait le trajet`);
const D = g.logiDe([cap, x], { arme: 'inf' }); ok(D.T[x] === 0 && B.loin.every((s) => D.T[s.index] <= L.T[s.index] + 1e-9), 'depuis plusieurs lieux : le plus proche compte');
const avant = JSON.stringify([g.canaux_, S.map((s) => s.quai)]), t0 = Date.now(), I = g.logiIdees([cap], { arme: 'inf', eau: true }), dt = Date.now() - t0; ok(I.length > 3 && I.every((i, k) => !k || I[k - 1].gain >= i.gain) && I.every((i) => i.cost > 0 && i.gain > 0), `${I.length} améliorations en ${dt} ms : ${[...new Set(I.map((i) => i.sorte))].join(', ')} ; d’abord ${I[0].nom}`);
ok(JSON.stringify([g.canaux_, S.map((s) => s.quai)]) === avant, 'les essais ne laissent rien derrière eux');
ok(I.some((i) => i.grand) && I.some((i) => i.k === 'canal'), `grands chantiers : ${[...new Set(I.filter((i) => i.grand).map((i) => i.sorte))].join(', ')}`);
// l'ouvrage fait, le gain annoncé est au rendez-vous
for (const sorte of ['relais', 'route', 'canal']) { const i = g.logiIdees([cap], { arme: 'inf', eau: true }).find((q) => q.sorte === sorte); if (!i) continue; const o = { arme: 'inf', eau: true }; if (sorte === 'canal') for (const k of i.vue) S[k].quai = true; const av = g.logiBilan(g.logiDe([cap], o)).moy, P = g.ouvragePlan(i.k, i.q); ok(P.ok && g.financer(i.k, i.q, { part: 1 }).ok, `${i.nom} commandé`); if (i.sorte === 'relais') S[i.vue[0]].relais = (S[i.vue[0]].relais || 0) + 1; else if (sorte === 'canal') { g.canaux_[g.canaux_.length - 1].reste = 0; g.eauxChangees(); } else { const r = g.roadAt(...i.vue); g.roadUp[Math.min(r.a, r.b) * 4096 + Math.max(r.a, r.b)].n++; g.roadSync(); } const ap = g.logiBilan(g.logiDe([cap], o)).moy; ok(Math.abs(av - ap - i.gain) < 0.02, `gain annoncé ${i.gain.toFixed(3)}, constaté ${(av - ap).toFixed(3)}`); }
process.exit(bad ? 1 : 0);
