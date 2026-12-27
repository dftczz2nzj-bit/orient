// Application ouverte depuis l'écran d'accueil de l'iPhone : iOS annonce parfois une page plus courte que l'écran, de la hauteur de la barre d'heure.
// On mesure ce manque et tout ce qui tient au bas de l'écran descend d'autant (--low).
export function lowOf({ app, iw, ih, sw, sh }) {
  if (!app) return 0; const H = iw > ih ? Math.min(sw, sh) : Math.max(sw, sh), W = iw > ih ? Math.max(sw, sh) : Math.min(sw, sh);
  const low = Math.round(H - ih); return Math.abs(W - iw) > 2 || low < 1 || low > 120 ? 0 : low;   // iPad en fenêtre : on ne touche à rien
}
export function plein(done) {
  const app = navigator.standalone === true; if (!app) return; const R = document.documentElement; R.classList.add('app'); let old = 0;
  const go = () => { const low = lowOf({ app, iw: innerWidth, ih: innerHeight, sw: screen.width, sh: screen.height }); if (low === old) return; old = low; R.style.setProperty('--low', `${low}px`); done(); };
  go(); for (const t of [60, 400, 1200, 3000]) setTimeout(go, t); addEventListener('resize', go); addEventListener('orientationchange', () => setTimeout(go, 350)); addEventListener('pageshow', go); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(go, 200); });
}
