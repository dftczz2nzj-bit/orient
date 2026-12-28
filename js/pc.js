// Ordinateur (clavier français) : la fiche devient un panneau à droite et le clavier sert de raccourci. La mise en page est dans style.css.
export const PANEL = 440;
export const surPC = () => matchMedia('(min-width: 900px) and (min-height: 500px)').matches;

export function clavier(ui, camera, renderer) {
  const libre = () => document.getElementById('modal').hidden && !document.getElementById('carte');
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, select')) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'Escape') {
      const c = document.querySelector('#carte [data-cact=close]'), m = document.getElementById('layerMenu');
      if (c) c.click(); else if (!m.hidden) m.hidden = true; else if (libre() && ui.view) ui.closeSheet();
      return;
    }
    if (!libre()) return;
    // en AZERTY la rangée du haut donne & é " ' sans Maj : on lit la touche, pas le caractère
    const chiffre = /^(?:Digit|Numpad)([1-4])$/.exec(e.code)?.[1];
    const pan = { ArrowLeft: [1, 0], q: [1, 0], ArrowRight: [-1, 0], d: [-1, 0], ArrowUp: [0, 1], z: [0, 1], ArrowDown: [0, -1], s: [0, -1] }[k];
    if (pan) { camera.panBy(pan[0] * 90, pan[1] * 90); renderer.requestDraw(); e.preventDefault(); }
    else if (k === '+' || k === '=' || k === '-') { camera.zoomAt(camera.w / 2, camera.h / 2, k === '-' ? 1 / 1.3 : 1.3); renderer.requestDraw(); }
    else if (k === 'Enter' && !e.repeat && !e.target.closest?.('button')) ui.doEndTurn();
    else if (chiffre) [...document.querySelectorAll('#nav button:not(#endTurn)')][chiffre - 1]?.click();
  });
}
