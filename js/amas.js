// Les forces d'un même camp qui se toucheraient à l'écran : un seul fanion, leur total et leur nombre.
const LIEN = 20, PORTEE = 190, MARGE = 40;
/** L : [{ cle, x, y, men }] (cle : camp et terre/mer). Renvoie des groupes { x, y, men, membres }, placés sur le plus fort. */
export function amas(L) {
  const reste = [...L].sort((a, b) => b.men - a.men), G = [];
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  while (reste.length) {
    const chef = reste.shift(), m = [chef];
    // de proche en proche (une colonne en marche ne fait qu'un), sans s'étendre au loin
    for (let k = 0; k < m.length; k++) for (let i = reste.length - 1; i >= 0; i--) { const e = reste[i]; if (e.cle === chef.cle && d(e, m[k]) < LIEN && d(e, chef) < PORTEE) m.push(...reste.splice(i, 1)); }
    const g = { x: chef.x, y: chef.y, cle: chef.cle, men: 0, membres: m };
    const voisin = G.find((o) => o.cle === g.cle && d(o, g) < MARGE);
    const c = voisin || (G.push(g), g); if (voisin) voisin.membres.push(...m);
    for (const e of m) c.men += e.men;
  }
  return G;
}
