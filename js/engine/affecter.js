/** Affectation optimale (méthode hongroise). V[i][j] : valeur de la personne j au poste i. Rend pour chaque poste l'indice de la personne, ou null si personne n'y apporte rien. */
export function affecter(V) {
  const n = V.length, r = V[0]?.length || 0; if (!n) return []; const m = r + n, cout = (i, j) => (j < r ? -Math.max(-1e6, V[i][j]) : 0);   // n places vides : un poste peut rester sans titulaire
  const u = new Float64Array(n + 1), v = new Float64Array(m + 1), p = new Int32Array(m + 1), way = new Int32Array(m + 1);
  for (let i = 1; i <= n; i++) {
    p[0] = i; let j0 = 0; const min = new Float64Array(m + 1).fill(Infinity), vu = new Uint8Array(m + 1);
    do { vu[j0] = 1; const i0 = p[j0]; let d = Infinity, j1 = 0; for (let j = 1; j <= m; j++) if (!vu[j]) { const c = cout(i0 - 1, j - 1) - u[i0] - v[j]; if (c < min[j]) { min[j] = c; way[j] = j0; } if (min[j] < d) { d = min[j]; j1 = j; } } for (let j = 0; j <= m; j++) if (vu[j]) { u[p[j]] += d; v[j] -= d; } else min[j] -= d; j0 = j1; } while (p[j0]);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const A = Array(n).fill(null); for (let j = 1; j <= r; j++) if (p[j]) A[p[j] - 1] = j - 1; return A;
}
