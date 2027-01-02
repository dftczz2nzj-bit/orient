// Le bilan d'or de fin de tour : annoncé + écarts = réel.
import { Game } from '../js/game.js';
let ko = 0; const ok = (c, t) => { console.log(c ? 'ok ' : 'ÉCHEC', t); if (!c) ko++; };
for (const p of ['mu', 'gb']) { const g = new Game(); g.start(3, p, 7); for (let i = 0; i < 14; i++) { const q = g.polities[p], av = Math.round((q.net || 0) + g.metroSub(p)), S = await g.endTurn(), B = S.bilan; if (g.over) break; if (B.prevu !== av || Math.abs(B.reel - S.delta) > 1 || Math.abs(B.prevu + B.L.reduce((a, x) => a + x[1], 0) - B.reel) > 6 || B.L.some((x) => !x[0])) { ok(false, `${p} mois ${i} ${av} ${S.delta} ${JSON.stringify(B)}`); } } ok(true, `${p} : les comptes tombent juste`); }
process.exit(ko ? 1 : 0);
