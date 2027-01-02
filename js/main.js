import { preloadUnits } from './unitsprites.js';
import { readSave } from './engine/sauvegarde.js';
import { plein } from './plein.js';
import { ui as uiIcon, ICONES_CREDIT } from './data/icones.js';
import { mineLoad, mineImport, mineClear, mineCount, mineStats, mineReady } from './portraits_perso.js';
import { persoLoad, persoImport, persoClear, persoCount } from './perso.js';
import { MOIS } from './saisons.js';
import { loadFonts } from './fonts.js';
import { VERSION, publiee } from './version.js';
import { loadBiomes } from './terrain.js';
import { Game } from './game.js';
import { Camera } from './camera.js';
import { MapRenderer } from './renderer.js';
import { UI } from './ui.js';
import { clavier } from './pc.js';
import { Overlay } from './overlay.js';
import { ICON, unitIcon, catIcon, UI_SCALE } from './icons.js';
import { computeTerritory, paintTerritory, traceBorders } from './territory.js';

await loadBiomes();
loadFonts(() => renderer && renderer.requestDraw && renderer.requestDraw());
const canvas = document.getElementById('map');
const game = new Game({ era: 1, player: 'pt' });
const camera = new Camera();
const renderer = new MapRenderer(canvas, game, camera);
renderer.setStyle('atlas');

function refreshTerritory() {
  const owners = computeTerritory(game.sites);
  renderer.terr = owners;
  paintTerritory(owners, renderer.terrCanvas);
  renderer.borders = traceBorders(owners);
}
refreshTerritory();

let ui;
game.onSaveFail = () => ui.toast('Impossible d’enregistrer : la mémoire du navigateur est pleine', 6000);
function restart(arg, player, begin, port = null) {
  if (arg === 'load') {
    readSave(localStorage.getItem('inde2_save')).then((d) => { game.loadData(d); document.getElementById('modal').hidden = true; game.live = true; centerOnPlayer(); prepareImages(); }).catch(() => { ui.toast('Sauvegarde illisible'); ui.showStart(false); });
    return;
  }
  if (arg === 'import') {   // player porte ici les données lues dans le fichier ; rien n'est écrasé si elles ne se chargent pas
    try { game.live = false; game.loadData(player); } catch (e) { ui.toast('Ce fichier n’a pas pu être chargé', 4000); return ui.showStart(hasSave()); }
    document.getElementById('modal').hidden = true; ui.multi.clear(); ui.selForce = null; ui.view = null; game.live = true; game.save(); centerOnPlayer(); prepareImages(); ui.update(); return;
  }
  if (arg === undefined) { ui.multi.clear(); return ui.showStart(hasSave()); }
  if (!begin) { game.live = false; game.start(arg, firstPolity(arg), 1); ui.showPolities(arg); return; }
  game.start(arg, player, (Date.now() % 9973) + 1, 2, port);
  ui.multi.clear(); ui.selForce = null; ui.view = null;
  centerOnPlayer(); game.live = true; game.save(); prepareImages();
}
// les images gardées sur l'appareil (voir sw.js)
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
/** Peu après le début : les unités du royaume et de ses voisins, sans gêner l'affichage de la carte. */
function prepareImages() { setTimeout(() => { try { const P = [game.player, ...game.neighborsOf(game.player)]; preloadUnits(new Set(P.map((p) => game.cultOf(p)))); } catch (e) {} }, 800); }
const firstPolity = (era) => ({ 1: 'pt', 2: 'mu', 3: 'mu', 4: 'gb', 5: 'gb' }[era]);
const hasSave = () => { try { return !!localStorage.getItem('inde2_save'); } catch (e) { return false; } };
function centerOnPlayer() {
  const mine = game.sites.filter((s) => s.owner === game.player && s.kind !== 'pont');
  if (!mine.length) return;
  // cadre le cœur du royaume : on écarte les lieux très excentrés (colonies lointaines)
  const mx = mine.reduce((a, s) => a + s.x, 0) / mine.length, my = mine.reduce((a, s) => a + s.y, 0) / mine.length;
  const d = mine.map((s) => Math.hypot(s.x - mx, s.y - my)).sort((a, b) => a - b);
  const lim = Math.max(6, d[Math.floor(d.length * 0.85)] * 1.1);
  const core = mine.filter((s) => Math.hypot(s.x - mx, s.y - my) <= lim);
  camera.fitBox(Math.min(...core.map((s) => s.x)), Math.min(...core.map((s) => s.y)), Math.max(...core.map((s) => s.x)), Math.max(...core.map((s) => s.y)));
  const cap = game.sites[game.capitalOf(game.player) ?? mine[0].index]; camera.cover(cap.x, cap.y);
  renderer.requestDraw();
}
ui = new UI(game, renderer, camera, restart);
ui.overlay = new Overlay(game, renderer, camera, ui); ui.overlay.tradeOn = () => (ui.view === 'monde' && ['commerce', 'monde', 'grandes'].includes(ui.tab)) || (ui.view === 'travaux' && ui.tab === 'voies');

game.onChange((structural) => {
  if (structural) refreshTerritory();
  ui.update();
  renderer.requestDraw();
});

// barre du bas et bandeau : dessins gravés, remplacés par des images peintes dès qu'elles existent
const PAL = { zh: 'ea', ja: 'ea', ko: 'ea', bu: 'ea', no: 'ea', eu: 'eu' };
const navIcons = () => { const c = game.player && game.polities?.[game.player] ? game.cultOf(game.player) : 'pe', e = PAL[c] || 'in'; for (const [id, k] of [['n1', `palais_${e}`], ['n2', c === 'eu' ? 'armees_eu' : 'armees'], ['n3', 'tour'], ['n4', 'diplo'], ['n5', 'cour'], ['n6', 'travaux'], ['bell', 'bell'], ['layIc', 'layers'], ['icG', 'gold'], ['icF', 'food'], ['icP', 'crown']]) { const el = document.getElementById(id); if (el) el.innerHTML = uiIcon(k); } };
navIcons(); ui.navIcons = navIcons; { const cr = document.getElementById('credits'); if (cr) cr.textContent = ICONES_CREDIT; }

function startUp() {
  ui.showStart(hasSave());
  { let v = null; try { v = sessionStorage.getItem('orient_vide'); sessionStorage.removeItem('orient_vide'); } catch (_) { /* rien */ } if (v) ui.toast(v === '1' ? 'Cache vidé. Votre partie est toujours là.' : 'Fichiers du jeu rafraîchis, mais les images résistent : fermez les autres onglets du jeu, puis recommencez.', 6000); }
  ui.update();
  renderer.requestDraw();
}

// ---------- gestes : déplacement, pincement, molette, toucher ----------
const pointers = new Map();
let tapCandidate = null;
let lastPinch = null;
// élan : la carte continue un peu sur sa lancée quand le doigt la lâche
const lance = { x: 0, y: 0, t: 0, raf: 0 };
function arreter() { cancelAnimationFrame(lance.raf); lance.raf = 0; }
function elancer() {
  arreter(); let av = performance.now();
  const suite = (t) => { const dt = Math.min(40, Math.max(1, t - av)); av = t; camera.panBy(lance.x * dt, lance.y * dt); const f = 0.9965 ** dt; lance.x *= f; lance.y *= f; renderer.bouger(); lance.raf = Math.hypot(lance.x, lance.y) > 0.04 ? requestAnimationFrame(suite) : 0; };
  lance.raf = requestAnimationFrame(suite);
}

function resetGestures() { pointers.clear(); tapCandidate = null; lastPinch = null; }

canvas.addEventListener('pointerdown', (e) => {
  // un doigt primaire = aucun autre doigt posé : on oublie les doigts fantômes (relâchement perdu)
  if (e.isPrimary) resetGestures();
  arreter(); lance.x = lance.y = 0; lance.t = e.timeStamp;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignoré */ }
  pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (pointers.size === 1) {
    tapCandidate = { x: e.offsetX, y: e.offsetY, t: performance.now(), moved: false };
  } else {
    tapCandidate = null;
    lastPinch = null;
  }
});

canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const nx = e.offsetX;
  const ny = e.offsetY;
  const dx = nx - p.x, dy = ny - p.y;
  if (pointers.size === 1) {
    camera.panBy(nx - p.x, ny - p.y);
    if (tapCandidate && Math.hypot(nx - tapCandidate.x, ny - tapCandidate.y) > 8) tapCandidate.moved = true;
  } else if (pointers.size === 2) {
    p.x = nx; p.y = ny;
    const [a, b] = [...pointers.values()];
    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (lastPinch) {
      camera.panBy(mid.x - lastPinch.mid.x, mid.y - lastPinch.mid.y);
      if (lastPinch.dist > 0) camera.zoomAt(mid.x, mid.y, dist / lastPinch.dist);
    }
    lastPinch = { dist, mid };
    renderer.bouger();
    return;
  }
  p.x = nx; p.y = ny;
  { const dt = Math.max(1, e.timeStamp - lance.t), k = Math.min(1, dt / 40); lance.x += (dx / dt - lance.x) * k; lance.y += (dy / dt - lance.y) * k; lance.t = e.timeStamp; }
  renderer.bouger();
});

function endPointer(e) {
  pointers.delete(e.pointerId);
  lastPinch = null;
  if (tapCandidate && pointers.size === 0 && e.type === 'pointerup') {
    const dt = performance.now() - tapCandidate.t;
    if (!tapCandidate.moved && dt < 600) {
      renderer.poser(); ui.onTap(e.offsetX, e.offsetY);
    }
    if (tapCandidate.moved && e.timeStamp - lance.t < 80 && Math.hypot(lance.x, lance.y) > 0.15) elancer();
  }
  tapCandidate = null;
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('lostpointercapture', (e) => { if (pointers.has(e.pointerId)) { pointers.delete(e.pointerId); lastPinch = null; tapCandidate = null; } });
// sécurité : si plus aucun doigt ne touche l'écran, on repart de zéro
for (const type of ['touchend', 'touchcancel']) window.addEventListener(type, (e) => { if (!e.touches || e.touches.length === 0) resetGestures(); }, { passive: true });
window.addEventListener('blur', resetGestures);
document.addEventListener('visibilitychange', resetGestures);
canvas.addEventListener('gesturestart', (e) => e.preventDefault());
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  camera.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0016));
  renderer.bouger();
}, { passive: false });

clavier(ui, camera, renderer);

// ---------- décor illustré, réglages, version, rafraîchissement ----------
const sprBtn = document.getElementById('spr');
const setSpr = async () => { const on = await renderer.toggleSprites(); sprBtn.classList.toggle('on', on); sprBtn.textContent = on ? '🎨 Décor illustré : oui' : '🎨 Décor illustré : non'; try { localStorage.setItem('inde2_spr', on ? '1' : '0'); } catch (_) {} };
sprBtn.onclick = setSpr;
try { if (localStorage.getItem('inde2_spr') !== '0') setSpr(); } catch (_) { setSpr(); }
// affichage fluide : moins de détails sur la carte ; choisi d'office sur un écran tactile, modifiable dans les calques
{ let v = null; try { v = localStorage.getItem('inde2_fluide'); } catch (_) {} renderer.fluide = v === null ? matchMedia('(pointer: coarse)').matches : v === '1'; document.getElementById('fluideBtn').textContent = `Affichage fluide : ${renderer.fluide ? 'oui' : 'non'}`; renderer.resize(); }
try { if (localStorage.getItem('inde2_pays') === '0') { renderer.sansPays = true; document.getElementById('paysBtn').textContent = 'Noms des pays : non'; } } catch (_) {}
{ const sm = document.getElementById('ver'); if (sm) sm.textContent = `Version ${VERSION} · publiée le ${publiee()}`; }
{ const v = document.createElement('div'); v.textContent = VERSION; v.style.cssText = 'position:fixed;left:8px;bottom:calc(74px + env(safe-area-inset-bottom) - var(--low));z-index:5;font:10px system-ui;color:#3d2c1c;opacity:.55;pointer-events:none;text-shadow:0 0 3px #f1e6c8'; document.body.appendChild(v); }
// réglages des villes et des routes ; le panneau reste ouvert pendant qu'on bouge la carte
{
  const lire = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (_) { return d; } }, lu = (k, d) => +lire(k, d) || d, garder = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const RELIEFS = [['ombre', 'Ombre'], ['halo', 'Halo clair'], ['socle', 'Socle'], ['lisere', 'Couleur du pays'], ['rien', 'Rien']], ROUTES = [['trait', 'Au trait'], ['dessin', 'Dessinées']];
  if (!lire('inde2_plat', '')) { try { for (const k of ['inde2_villes', 'inde2_fanions']) localStorage.removeItem(k); localStorage.setItem('inde2_plat', '1'); } catch (_) {} }   // nouvelles villes à plat : tailles remises d'origine, une fois
  Object.assign(renderer, { citySize: lu('inde2_villes', 1), fanionK: lu('inde2_fanions', 1), nameSize: lu('inde2_names', 1), reliefV: lire('inde2_relief', 'ombre'), reliefK: lu('inde2_reliefK', 1), routeV: lire('inde2_routeV', 'trait'), routeK: lu('inde2_routeK', 1), routeA: lu('inde2_routeA', 1) });
  const box = document.createElement('div'); box.id = 'villesBox'; box.style.display = 'none';
  const ligne = (id, nom, val, min, max) => `<label for="${id}">${nom} <b>${val.toFixed(2)}×</b></label><input id="${id}" type="range" min="${min}" max="${max}" step="0.05" value="${val}">`, choix = (id, L) => `<div class="seg" id="${id}">${L.map(([k, n]) => `<button type="button" data-v="${k}">${n}</button>`).join('')}</div>`;
  box.innerHTML = `<div class="vh"><div class="seg" id="vOng"><button type="button" data-v="v">Villes</button><button type="button" data-v="r">Routes</button></div><button type="button" id="vFin" aria-label="Fermer">✕</button></div>
    <div id="vV">${choix('vRelief', RELIEFS)}<div id="vInt">${ligne('vForce', 'Intensité', renderer.reliefK, 0.2, 2.5)}</div>${ligne('vTaille', 'Taille des villes', renderer.citySize, 0.3, 2.5)}${ligne('vFanion', 'Taille des fanions', renderer.fanionK, 0.3, 2.5)}${ligne('vNoms', 'Taille des noms', renderer.nameSize, 0.6, 1.8)}</div>
    <div id="vR">${choix('vRoute', ROUTES)}<div id="vTr">${ligne('vRTaille', 'Largeur des routes', renderer.routeK, 0.3, 3)}${ligne('vRForce', 'Netteté', renderer.routeA, 0.2, 1)}<p>Pointillé : sentier. Tirets : piste. Trait : chemin. Double trait : route. Double trait doré : grande route.</p></div></div>`;
  document.body.appendChild(box); let ong = 'v';
  const q = (i) => box.querySelector(i), regle = (id, k, champ) => { q(id).oninput = (e) => { const v = +e.target.value; renderer[champ] = v; e.target.previousElementSibling.querySelector('b').textContent = `${v.toFixed(2)}×`; garder(k, v); renderer.requestDraw(); }; };
  regle('#vTaille', 'inde2_villes', 'citySize'); regle('#vFanion', 'inde2_fanions', 'fanionK'); regle('#vNoms', 'inde2_names', 'nameSize'); regle('#vForce', 'inde2_reliefK', 'reliefK'); regle('#vRTaille', 'inde2_routeK', 'routeK'); regle('#vRForce', 'inde2_routeA', 'routeA');
  const etat = () => { for (const [id, v] of [['#vOng', ong], ['#vRelief', renderer.reliefV], ['#vRoute', renderer.routeV]]) for (const b of q(id).children) { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', b.dataset.v === v); } q('#vV').hidden = ong !== 'v'; q('#vR').hidden = ong !== 'r'; q('#vInt').hidden = renderer.reliefV === 'rien'; q('#vTr').hidden = renderer.routeV !== 'trait'; };
  const seg = (id, fn) => { q(id).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; fn(b.dataset.v); etat(); renderer.requestDraw(); }; };
  seg('#vOng', (v) => { ong = v; }); seg('#vRelief', (v) => { renderer.reliefV = v; garder('inde2_relief', v); }); seg('#vRoute', (v) => { renderer.routeV = v; garder('inde2_routeV', v); }); etat();
  q('#vFin').onclick = () => { box.style.display = 'none'; };
  document.getElementById('villesCfg').onclick = () => { document.getElementById('layerMenu').hidden = true; ui.closeSheet(); box.style.display = 'block'; };
}
// réglage de la taille des décors (curseurs)
{
  const defs = [['animaux', 'Animaux de terre'], ['relief', 'Montagnes et arbres'], ['mer', 'Créatures marines']];
  let vals = { animaux: 2.3, relief: 0.6, mer: 1.15 };
  try { Object.assign(vals, JSON.parse(localStorage.getItem('inde2_sz2') || '{}')); } catch (_) {}
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom) - var(--low));z-index:30;background:rgba(30,22,12,.92);color:#f1e2b8;border:1px solid #8a7240;border-radius:12px;padding:10px 12px;font:13px system-ui;display:none;max-height:72vh;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain';
  box.innerHTML = defs.map(([k, l]) => `<div style="margin:6px 0"><label>${l} : <b id="sz_${k}">${vals[k].toFixed(2)}</b>×</label><input id="rg_${k}" type="range" min="0.3" max="2.5" step="0.05" value="${vals[k]}" style="width:100%"></div>`).join('') + '<div style="opacity:.7;font-size:11px">Le fond se refait au relâchement (la 1re fois, charge les sprites).</div>';
  document.body.appendChild(box);
  { // fermeture automatique : toucher la carte ou 6 s sans réglage
    let tm = 0;
    const close = () => { if (box.dataset.busy) return; box.style.display = 'none'; clearTimeout(tm); };
    const arm = () => { clearTimeout(tm); if (box.style.display !== 'none') tm = setTimeout(close, 6000); };
    box.addEventListener('input', arm); box.addEventListener('pointerdown', arm);
    document.addEventListener('pointerdown', (e) => { if (box.style.display !== 'none' && !box.contains(e.target) && e.target.id !== 'cfg') close(); }, true);
    new MutationObserver(arm).observe(box, { attributes: true, attributeFilter: ['style'] });
  }
  { // taille des armées et des flottes
    for (const [k, label] of [['fleet', 'Flottes'], ['army', 'Armées']]) {
      let v = 1; try { v = +localStorage.getItem('inde2_u_' + k) || 1; } catch (_) {}
      UI_SCALE[k] = v;
      const row = document.createElement('div'); row.style.margin = '6px 0 10px';
      row.innerHTML = `<label>${label} : <b>${v.toFixed(2)}</b>×</label><input type="range" min="0.5" max="2" step="0.05" value="${v}" style="width:100%">`;
      box.insertBefore(row, box.firstChild);
      const el = row.querySelector('input');
      el.oninput = () => { UI_SCALE[k] = +el.value; row.querySelector('b').textContent = (+el.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_u_' + k, el.value); } catch (_) {} };
    }
  }
  { // largeur des routes (sprites)
    let rw = 0.1; try { const v = localStorage.getItem('inde2_roadw'); if (v !== null) rw = +v; } catch (_) {}
    renderer.roadW = rw;
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label>Largeur des routes : <b>${rw.toFixed(2)}</b>×</label><input type="range" min="0.1" max="1.5" step="0.05" value="${rw}" style="width:100%">`;
    box.insertBefore(row, box.firstChild);
    const el = row.querySelector('input');
    el.oninput = () => { renderer.roadW = +el.value; row.querySelector('b').textContent = (+el.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_roadw', el.value); } catch (_) {} };
  }
  { // saison (test) : mois + intensité
    let mo = -1, ia = 1; try { const v = localStorage.getItem('inde2_mois'); if (v !== null) mo = +v; const w = localStorage.getItem('inde2_saisonA'); if (w !== null) ia = +w; } catch (_) {}
    renderer.season = mo; renderer.seasonA = ia; { let ya = 'n'; try { ya = localStorage.getItem('inde2_saisonAn') || 'n'; } catch (_) {} renderer.seasonYear = ya; }
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label>Saison : <select><option value="-1">Selon le mois du jeu</option><option value="-2" ${mo === -2 ? 'selected' : ''}>Sol sans saison</option>${MOIS.map((n, i) => `<option value="${i}" ${i === mo ? 'selected' : ''}>${n}</option>`).join('')}</select></label> <label>Intensité <b>${ia.toFixed(2)}</b></label><input type="range" min="0" max="2" step="0.05" value="${ia}" style="width:100%"><label>Année (test) : <select class="an"><option value="n">Normale</option><option value="e">Hiver précoce et froid</option><option value="l">Hiver tardif et doux</option><option value="a">Selon l’année du jeu</option></select></label>`;
    box.insertBefore(row, box.firstChild);
    const se = row.querySelector('select'), ri = row.querySelector('input'), an = row.querySelector('select.an'); an.value = renderer.seasonYear; an.onchange = () => { renderer.seasonYear = an.value; renderer.requestDraw(); try { localStorage.setItem('inde2_saisonAn', an.value); } catch (_) {} };
    se.onchange = () => { renderer.season = +se.value; renderer.requestDraw(); try { localStorage.setItem('inde2_mois', se.value); } catch (_) {} };
    ri.oninput = () => { renderer.seasonA = +ri.value; row.querySelector('b').textContent = (+ri.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_saisonA', ri.value); } catch (_) {} };
  }
  { // transparence par couche
    const NOMS = [['fond', 'Fond illustré'], ['calques', 'Relief et forêts (calques)'], ['vivants', 'Petits sprites de saison'], ['scenes', 'Scènes de vie (DEV)'], ['territoire', 'Territoires'], ['routes', 'Routes et ponts'], ['noms', 'Noms'], ['lieux', 'Lieux (villes)']];
    renderer.LA = { fond: 0.62, calques: 0.62, vivants: 1, scenes: 0.62, territoire: 0.62, routes: 0.62, noms: 1, lieux: 1 };
    try { const sv = JSON.parse(localStorage.getItem('inde2_LA2') || '{}'); for (const k in sv) if (k in renderer.LA) renderer.LA[k] = +sv[k]; } catch (_) {}
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = '<div style="font-weight:600">Transparence par couche</div>' + NOMS.map(([k, n]) => `<label style="display:block;font-size:13px">${n} : <b>${Math.round(renderer.LA[k] * 100)}</b> %<input data-k="${k}" type="range" min="0" max="1" step="0.01" value="${renderer.LA[k]}" style="width:100%"></label>`).join('');
    box.insertBefore(row, box.firstChild);
    row.querySelectorAll('input').forEach((el) => { el.oninput = () => { renderer.LA[el.dataset.k] = +el.value; el.parentNode.querySelector('b').textContent = Math.round(+el.value * 100); renderer.requestDraw(); try { localStorage.setItem('inde2_LA2', JSON.stringify(renderer.LA)); } catch (_) {} }; });
  }
  { // mode DEV : affiche les outils de revue (partagé avec la page de revue des sprites)
    let dv = false; try { dv = localStorage.getItem('inde2_dev') === '1'; } catch (_) {}
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label><input type="checkbox" ${dv ? 'checked' : ''}> Mode DEV</label> <button type="button" id="renommer" style="margin-left:12px">Renommer les personnages</button>`;
    box.insertBefore(row, box.firstChild);
    row.querySelector('input').onchange = (e) => { try { localStorage.setItem('inde2_dev', e.target.checked ? '1' : '0'); } catch (_) {} window.__dev = e.target.checked; perso.style.display = e.target.checked ? 'block' : 'none'; };
    window.__dev = dv;
    row.querySelector('#renommer').onclick = () => {
      if (!confirm('Renommer tous les personnages inventés de la partie ?\n\nLes personnages historiques gardent leur nom. C’est définitif : exportez la partie avant si vous voulez pouvoir revenir en arrière.')) return;
      const n = game.renameAll(); game.save(); ui.renderSheet(); ui.toast(`${n} personnages renommés`);
    };
    // images personnelles, gardées dans ce navigateur et jamais envoyées : portraits des factions, et intrigues en mode DEV
    const s1 = (n) => (n > 1 ? 's' : ''), bloc = (titre, nom, A) => {
      const d = document.createElement('div'); d.style.cssText = 'margin:4px 0 14px'; const inp = document.createElement('input'), dir = 'webkitdirectory' in inp, btn = (cls, txt, attr) => `<label class="${cls}" style="display:flex;align-items:center;justify-content:center;min-height:44px;margin-top:6px;border:1px solid currentColor;border-radius:10px;cursor:pointer;position:relative">${txt}<input type="file" multiple ${attr} style="position:absolute;inset:0;width:100%;height:100%;opacity:0"></label>`;
      d.innerHTML = `<div style="font-weight:600">${titre}</div><div class="pst" style="font-size:13px;margin:4px 0" role="status"></div>${dir ? btn('pdir', 'Choisir un dossier', 'webkitdirectory') : ''}${btn('pfil', dir ? 'ou choisir des zips ou des images' : 'Choisir des zips ou des images', 'accept=".zip,application/zip,image/*"')}<div style="font-size:12px;opacity:.8;margin-top:4px">Le jeu ouvre lui-même tous les zips du dossier et prend les images au bon nom. Gardez cette page ouverte pendant l’import.</div><button class="pdel" style="width:100%;min-height:44px;margin-top:6px">Tout effacer de cet appareil</button>`;
      const st = d.querySelector('.pst'), del = d.querySelector('.pdel'), FI = [...d.querySelectorAll('input')], say = (t) => { const n = A.count(); st.textContent = t || (n ? A.text(n) : 'Aucune image. Elles restent sur cet appareil, rien n’est mis en ligne.'); del.style.display = n ? 'block' : 'none'; };
      let busy = false; const take = async (fi) => {
        const F = [...fi.files]; if (busy) return; if (!F.length) return say('Rien dans ce choix. Si le dossier est vide ici, ouvrez-le d’abord dans l’app Fichiers pour que l’iPhone télécharge les zips.'); busy = true; box.dataset.busy = '1'; FI.forEach((x) => { x.disabled = true; }); say('Lecture…');
        try {
          const r = await A.imp(F, (q) => { st.textContent = `${q.zips ? `Zip ${q.zip} sur ${q.zips} · ` : ''}${q.ok} image${s1(q.ok)} importée${s1(q.ok)}${q.deja ? `, ${q.deja} déjà là` : ''}…`; });
          say(`${r.ok} image${s1(r.ok)} importée${s1(r.ok)}${r.zips ? ` depuis ${r.zips} zip${s1(r.zips)}` : ''}${r.deja ? `, ${r.deja} déjà là` : ''}. ${A.count()} au total.${r.non ? ` ${r.non} fichier${s1(r.non)} ignoré${s1(r.non)}${r.ok + r.deja ? '' : ` : nom attendu ${nom} (reçu : ${r.noms.join(', ')})`}.` : ''}${r.rates.length ? ` Zip${s1(r.rates.length)} illisible${s1(r.rates.length)} : ${r.rates.slice(0, 4).join(', ')}.` : ''}`);
        } catch (e) { say(`Import interrompu : ${e?.message || 'navigation privée'}. ${A.count()} image(s) gardée(s) : relancez le même choix, le jeu reprendra où il en était.`); } finally { busy = false; delete box.dataset.busy; FI.forEach((x) => { x.value = ''; x.disabled = false; }); }
      }; FI.forEach((x) => { x.onchange = () => take(x); });
      del.onclick = async () => { if (!confirm(`Effacer ces ${A.count()} images de cet appareil ?`)) return; try { await A.clear(); say(); } catch (_) { say('Effacement impossible'); } }; say(); A.load().then(() => say()); return d;
    };
    let rt = 0; mineReady(() => { clearTimeout(rt); rt = setTimeout(() => { if (ui.view) ui.renderSheet(); }, 80); });
    const perso = bloc('Mes images d’intrigues', 'i_ar_1_1.jpg', { count: persoCount, text: (n) => `${n} image${s1(n)} sur cet appareil. Elles n’en sortent pas.`, imp: persoImport, clear: persoClear, load: persoLoad }); perso.style.display = dv ? 'block' : 'none'; row.after(perso);
    const mine = bloc('Mes portraits de factions', 'l_ar_beys_1.jpg', { count: mineCount, text: (n) => { const S = mineStats(); return `${n} portrait${s1(n)} sur cet appareil, pour ${S.fams} groupes sur ${S.of}. Ils remplacent ceux du jeu dans ces groupes. Gardez vos zips : Safari peut effacer ces images si le jeu reste longtemps fermé.`; }, imp: mineImport, clear: mineClear, load: mineLoad }); row.after(mine);
    { const b = document.getElementById('mesPortraits'); if (b) b.onclick = () => { document.getElementById('reglMenu').hidden = true; box.style.display = 'block'; mine.scrollIntoView({ block: 'center' }); }; }
  }
  { // taille des décors de bord de route
    let rd = 1; try { const v = localStorage.getItem('inde2_roaddeco'); if (v !== null) rd = +v; } catch (_) {}
    renderer.roadDecoW = rd;
    const row = document.createElement('div'); row.style.margin = '6px 0 10px';
    row.innerHTML = `<label>Décors de route : <b>${rd.toFixed(2)}</b>×</label><input type="range" min="0.3" max="3" step="0.05" value="${rd}" style="width:100%">`;
    box.insertBefore(row, box.firstChild);
    const el = row.querySelector('input');
    el.oninput = () => { renderer.roadDecoW = +el.value; row.querySelector('b').textContent = (+el.value).toFixed(2); renderer.requestDraw(); try { localStorage.setItem('inde2_roaddeco', el.value); } catch (_) {} };
  }
  document.getElementById('cfg').onclick = () => { box.style.display = box.style.display === 'none' ? 'block' : 'none'; };
  for (const [k] of defs) {
    const el = box.querySelector('#rg_' + k);
    el.oninput = () => { vals[k] = +el.value; box.querySelector('#sz_' + k).textContent = vals[k].toFixed(2); };
    el.onchange = async () => { try { localStorage.setItem('inde2_sz2', JSON.stringify(vals)); } catch (_) {} if (!renderer.useSprites) await renderer.toggleSprites(); await renderer.rebake(vals); };
  }
}
window.addEventListener('resize', () => renderer.resize()); plein(() => renderer.resize());

renderer.resize();
startUp();

// pour les tests et la mise au point depuis la console
window.__jeu = { game, camera, renderer, ui };
