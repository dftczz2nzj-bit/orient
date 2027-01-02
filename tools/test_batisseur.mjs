// Un ouvrage sans habitants garde le style de son bâtisseur : fort, pont, bac, carrefour ; même pris, même après relecture.
import fs from 'fs'; const R = new URL('..', import.meta.url).pathname;
globalThis.fetch = async (u) => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(R + u.replace(/\?.*/, ''), 'utf8')) });
const I = await import('../js/icons.js'), { Game } = await import('../js/game.js'), { POLITIES } = await import('../js/data/polities.js'); await new Promise((r) => setTimeout(r, 300));
let bad = 0; const ok = (c, t) => { console.log(c ? 'ok  ' : 'FAUX', t); if (!c) bad++; };
const g = new Game(); g.start(3, 'mu', 7); const P = g.sites.filter((s) => s.kind === 'pont');
ok(P.filter((s) => s.lv.def > 0 && s.owner).every((s) => s.bati?.p === s.owner), 'au départ, un pont gardé est à celui qui le tient'); ok(P.filter((s) => !(s.lv.def > 0)).every((s) => !s.bati), 'un pont sans maître ni garde suit sa région');
const V = (lat, lon) => g.ajouterLieu({ id: 'x' + lat + lon, kind: 'pont', car: 1, ft: 1, name: 'Fort ' + lat, lat, lon, coastal: false, voisins: [g.sites.find((s) => s.name === 'Delhi').index] });
const f = V(15.2, 74.3); f.owner = 'pt'; f.lv.def = 3; g.marquerBati(f); ok(I.carteKey(f) === 'b_cdef_eupt_3', 'un fort portugais en Inde est portugais'); f.owner = 'mu'; g.recompute(); ok(I.carteKey(f) === 'b_cdef_eupt_3' && f.bati.p === 'pt', 'pris par les Moghols, il le reste');
const z = Object.keys(POLITIES).find((k) => POLITIES[k].culture === 'zh'), t = { kind: 'pont', lat: 15, lon: 100, name: 'Pont', building: 'none', lv: { def: 1 }, culture: 'ar', owner: 'mu' }, K = (o) => I.carteKey({ ...t, ...o });
ok(K({}) === 'b_cpont_sea_1' && K({ bati: { p: z, c: 'zh' } }) === 'b_cpont_ea_1' && K({ building: 'fort', bati: { p: z, c: 'zh' } }) === 'b_cpont_ea_2', `un pont chinois au Siam est chinois : ${K({ bati: { p: z, c: 'zh' } })}`);
ok(K({ bati: { p: 'mu', c: 'pe' }, lat: 27, lon: 78 }) === 'b_cpont_in_1' && K({ bati: { p: 'mu', c: 'pe' } }) === 'b_cpont_pm_1', 'moghol en Inde, persan ailleurs'); ok(/^b_cpont_(eu|sea)_/.test(K({ bati: { p: 'fr', c: 'eu' } })), 'pont européen : son style, ou celui de la région');
ok(K({ car: 1, lv: { def: 0 }, bati: { p: z, c: 'zh' } }) === 'b_ccar_ea' && K({ bac: 1, quai: 2, lv: { def: 0 }, bati: { p: z, c: 'zh' } }) === 'b_cquai_ea_2', 'carrefour et embarcadère');
ok(!/Ribat|Kasbah/i.test(g.slotLabel(f, 'def')) && g.slotLabel(f, 'def') !== g.slotLabel({ ...f, bati: { p: 'mu', c: 'pe' } }, 'def'), `le nom suit : ${g.slotLabel(f, 'def')}`);
{ const d = JSON.parse(JSON.stringify(g.saveData())), h = new Game(); h.loadData(d); ok(h.sites[f.index].bati?.p === 'pt' && h.sites[f.index].owner === 'mu', 'retenu dans la sauvegarde'); for (const s of d.sites) delete s.bati; const o = new Game(); o.loadData(d); ok(o.sites[f.index].bati?.p === 'mu' && o.sites.every((s) => s.kind !== 'pont' || !s.foundee || !s.owner || s.bati), 'ancienne sauvegarde : le maître du moment'); }
{ const s = P.find((x) => !(x.lv.def > 0) && x.owner); if (s) { s.queue = [{ kind: 'build', cat: 'def', lv: 1, left: 1 }]; for (let k = 0; k < 2 && !(s.lv.def > 0); k++) g.endTurn(); ok(s.lv.def > 0 ? s.bati?.p : true, `un pont fortifié prend le style de qui le fortifie : ${s.bati?.p || 'siège'}`); } }
process.exit(bad ? 1 : 0);
