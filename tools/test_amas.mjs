// Regroupement des fanions sur la carte.
import { amas } from '../js/amas.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok  ' : 'ÉCHEC ') + m); if (!c) bad++; };
const col = Array.from({ length: 27 }, (_, i) => ({ cle: 'gb|false', x: 130 + i * 11, y: 200 - i * 3, men: i === 26 ? 3700 : 300 }));
const G = amas(col); ok(G.length <= 2, `une colonne de 27 : ${G.length} fanion(s)`);
ok(G.reduce((a, g) => a + g.men, 0) === 11500 && G.reduce((a, g) => a + g.membres.length, 0) === 27, 'aucun homme ni armée perdu');
const H = amas([{ cle: 'gb|false', x: 0, y: 0, men: 1 }, { cle: 'gb|true', x: 5, y: 0, men: 1 }, { cle: 'mu|false', x: 2, y: 0, men: 1 }, { cle: 'gb|false', x: 300, y: 0, men: 1 }]);
ok(H.length === 4, 'camps, flottes et armées lointaines restent à part');
process.exit(bad ? 1 : 0);
