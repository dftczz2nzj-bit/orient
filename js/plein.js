// Application ouverte depuis l'écran d'accueil de l'iPhone : iOS annonce parfois une page plus courte que l'écran, de la hauteur de la barre d'heure.
// On mesure ce manque et tout ce qui tient au bas de l'écran descend d'autant (--low).
// haut : la page passe-t-elle sous l'heure ? Sinon elle commence dessous et tient déjà jusqu'en bas.
export function lowOf({ app, iw, ih, sw, sh, haut = true }) {
  if (!app || !haut) return 0; const H = iw > ih ? Math.min(sw, sh) : Math.max(sw, sh), W = iw > ih ? Math.max(sw, sh) : Math.min(sw, sh);
  const low = Math.round(H - ih); return Math.abs(W - iw) > 2 || low < 1 || low > 120 ? 0 : low;   // iPad en fenêtre : on ne touche à rien
}
export function plein(done) {
  const app = navigator.standalone === true; if (!app) return; const R = document.documentElement; R.classList.add('app'); let old = 0;
  const sonde = document.createElement('div'); sonde.style.cssText = 'position:fixed;top:0;width:0;height:env(safe-area-inset-top,0px);visibility:hidden'; document.body.appendChild(sonde);
  // depuis iOS 26, l'iPhone floute le haut de la page, sauf si un bandeau uni et fixe s'y trouve : il prend alors sa couleur (html.bande)
  const bande = document.createElement('div'); bande.id = 'bande'; bande.setAttribute('aria-hidden', 'true'); document.body.prepend(bande);
  const go = () => { const haut = sonde.offsetHeight > 0; R.classList.toggle('bande', !haut && innerHeight > innerWidth); const low = lowOf({ haut, app, iw: innerWidth, ih: innerHeight, sw: screen.width, sh: screen.height }); if (low === old) return; old = low; R.style.setProperty('--low', `${low}px`); done(); };
  go(); for (const t of [60, 400, 1200, 3000]) setTimeout(go, t); addEventListener('resize', go); addEventListener('orientationchange', () => setTimeout(go, 350)); addEventListener('pageshow', go); document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(go, 200); });
}
