import { VERSION, publiee } from './version.js';
import { VIES } from './engine/commandants.js';
import { forceAt } from './trace.js';
import { SAVOIR_DUREES } from './engine/savoir.js';
import { RANGS } from './engine/places.js';
import { STATUTS } from './frontieres.js';
import { readSave } from './engine/sauvegarde.js';
import { TYPES, typeOf } from './engine/effectifs.js';
import { EXPED_COST, EXPED_MONTHS } from './engine/naval.js';
import { DIWANI_COST } from './engine/statecraft.js';
import { METRO } from './engine/colony.js';
import { COURT_FROM, BUDGETS } from './engine/charges.js';
import { SCHOOLS, STAGES } from './engine/carrieres.js';
import { ui as uiIcon } from './data/icones.js';
import { dropAll } from './zips.js';
import { Reste } from './reste.js';
import { MARKETS } from './data/marches.js';
import { AGK, AGSPEC, COVERS, AG_SPEC, SALON_COST, SALON_PAY, FAME_KNOWN } from './engine/agentes.js';
import { flagURL, specURL, syncFlags } from './flags.js';
import { AMB, MISSIONS } from './engine/envoys.js';
import { TASKS, AUTO, autoDef } from './engine/orders.js';
import { SEATASKS, SEAAUTO } from './engine/marine.js';
import { LURES, lureName } from './data/intrigues.js';
import { TALENTS, SKILLS, famName } from './engine/court.js';
import { NETS } from './data/reseaux.js';
import { NETPOL } from './engine/networks.js';
import { AUDIENCE, WATCH, FAVOR } from './engine/society.js';
import { CULTE_SIEN } from './engine/economy.js';
import { facCult, FACT, facDe, facNom } from './data/factions.js';
import { TOLLS } from './engine/trade.js';
import { ROAD } from './engine/routes.js';
import { EQUIP, EQUIP_COST, voieState } from './engine/voies.js';
import { PALACE } from './engine/palace.js';
import { PRET_PARTS, PRET_ANS } from './engine/dettes.js';
import { spriteImg } from './unitsprites.js';
import { POLITIES } from './data/polities.js';
import { CULTURES, CLASS_NAMES } from './data/cultures.js';
import { RESOURCES } from './data/resources.js';
import { CATS, slotName, wallName, TECH_REQ, RELAY_MUL, HORS_EMPLACEMENT } from './data/slots.js';
import { CLASSES, NAVS, navSpeed } from './data/troops.js';
import { ERAS } from './data/eras.js';
import { MONTHS, aLieu, deLieu } from './engine/util.js';
import { Game } from './game.js';
import { unitIcon, catIcon, ICON, resImg, bImg, quartImg, popImg, palImg, carteKey, plat, regKey } from './icons.js';
import { portraitUrl } from './portraits.js';
import { STOCKS, GRAIN_PRICE } from './engine/grain.js';
import { evPick, evUrl } from './evenements.js';
import { retourHtml, groupsHtml, musterHtml, formingCity, formingAll } from './ui-groupes.js';
import { concerns, rubrique, RUBRIQUES, sieges, batailles, territoires, groupes, parSorte, resumee } from './bilan-tour.js';
import { MASS_BUILD, MASS_REC } from './engine/masse.js';
import { ZONES } from './engine/ralliement.js';
import { CANAL } from './engine/canaux.js';
import { FLUVIAL, QUAI } from './engine/fleuves.js';
import { ISTHMES } from './engine/canaux.js';
import { DEFR, LIEN } from './engine/implantations.js';
import { FORTS } from './engine/forts.js';
import { FAUBOURG } from './engine/chantiers.js';
import { LAWS, PROS, prosLv, SETTLE_MIN } from './engine/peuples.js';
import { netBg, cityBg, galanteUrl, band } from './fonds.js';
import { famOf } from './evenements.js';
import { GRADES } from './engine/elites.js';
import { ULT } from './engine/canonniere.js';
import { CARTES } from './ui_cartes.js';
import { DIRECT, CHANTIERS_UI, actsChantiers, inpChantiers } from './ui_chantiers.js';
import { LOGI_UI, actsLogistique } from './ui_logistique.js';
import { OEUVRE_UI, actsOeuvre, chgOeuvre } from './ui_oeuvre.js';
import { MONDE_UI, actsMonde, chgMonde } from './ui_monde.js';
import { unproject, project } from './geo.js';
import { LISTES_UI, actsListes, COURT } from './ui_listes.js';
import { SAVOIR_UI, actsSavoir } from './ui_savoir.js';
import { VALEUR_UI, actsValeur } from './ui_valeur.js';
import { EVTS, evtDe } from './engine/histoire.js';
import { TOURNANTS } from './data/tournants.js';
import { ARRIVEE_UI, actsArrivee } from './ui_arrivee.js';
import { RESEAU_UI, actsReseau, chgReseau } from './ui_reseau.js';
import { classeDef } from './engine/defense.js';
import { CHARROI_UI, actsCharroi } from './ui_charroi.js';
import { PARTAGE_UI, actsPartage } from './ui_partage.js';
import { DEFENSE_UI, actsDefense, chgDefense } from './ui_defense.js';
import { ACCORD_UI, actsAccord } from './ui_accord.js';
import { JOURNAL_UI, actsJournal } from './ui_journal.js';
import { EXPLORER_UI, actsExplorer, toucherOuverture } from './ui_explorer.js';
import { PANEL, surPC } from './pc.js';
import { provinceEn } from './carte.js';
/** Onglets : méthode qui les écrit, et bannière à défaut de la leur. */
const TABF = { apercu: 'tApercu', stats: 'tStats', lieux: 'tLieux', libres: 'tLibres', chantiers: 'tChantiers', forces: 'tForces', gens: 'tGens', factions: 'tFactions', savoir: 'tSavoir', intrigue: 'tIntrigue', peuples: 'tPeuples', palais: 'tPalais', regions: 'tRegions', commerce: 'tCommerce', monde: 'tMonde', voies: 'tVoies', confreries: 'tConfreries', vivres: 'tVivres', mer: 'tMer', tresor: 'tTresor', eco: 'tEco', encours: 'tEncours', oeuvre: 'tOeuvre', fonder: 'tFonder', faubourgs: 'tFaubourgs', projets: 'tProjets', dettes: 'tDettes', techno: 'tTechno', royaumes: 'tRoyaumes', guerres: 'tGuerres', chronique: 'tChronique', achats: 'tAchats', grandes: 'tGrandes', expe: 'tExpe' };
const PARENT = { intrigue: 'gens', factions: 'gens', savoir: 'gens', peuples: 'gens', monde: 'commerce', grandes: 'commerce', achats: 'commerce', confreries: 'commerce', vivres: 'commerce', voies: 'commerce', apercu: 'regions', dettes: 'tresor', techno: 'eco', encours: 'chantiers', oeuvre: 'chantiers', fonder: 'chantiers', faubourgs: 'chantiers', projets: 'chantiers' };
/** Le rangement des écrans : écran → rubriques [clé, nom, icône, onglets [[clé, nom]…]]. */
const ARBRE = {
  royaume: [['apercu', 'Aperçu', 'apercu', [['apercu', 'À régler'], ['stats', 'Statistiques']]], ['prov', 'Provinces', 'provinces', [['regions', 'Provinces'], ['lieux', 'Lieux']]], ['peuples', 'Peuples', 'royaume', [['peuples', 'Peuples']]], ['or', 'Finances', 'finances', [['tresor', 'Trésor'], ['dettes', 'Emprunts'], ['eco', 'Comptes'], ['vivres', 'Vivres'], ['techno', 'Savoir']]]],
  travaux: [['encours', 'En cours', '', [['encours', 'En cours']]], ['batir', 'À bâtir', '', [['libres', 'Nouveaux'], ['chantiers', 'Améliorer'], ['faubourgs', 'Quartiers'], ['oeuvre', 'Maître d’œuvre']]], ['fonder', 'Villages', '', [['fonder', 'Villages']]], ['voies', 'Routes', '', [['voies', 'Routes']]], ['projets', 'Projets', '', [['projets', 'Projets']]]],
  monde: [['royaumes', 'Royaumes', '', [['royaumes', 'Royaumes']]], ['guerres', 'Guerres', '', [['guerres', 'Guerres']]], ['chronique', 'Chronique', '', [['chronique', 'Chronique']]], ['com', 'Commerce', '', [['commerce', 'Marchands'], ['achats', 'Achats'], ['monde', 'Au loin'], ['grandes', 'Grandes routes']]], ['confreries', 'Confréries', '', [['confreries', 'Confréries']]], ['expe', 'Explorer', '', [['expe', 'Explorer']]]],
  cour: [['gens', 'Personnes', '', [['gens', 'Personnes']]], ['factions', 'Factions', '', [['factions', 'Factions']]], ['savoir', 'Écoles', '', [['savoir', 'Écoles']]], ['intrigue', 'Intrigues', '', [['intrigue', 'Intrigues']]], ['palais', 'Palais', '', [['palais', 'Palais']]]],
};
const VUE = Object.fromEntries(Object.entries(ARBRE).flatMap(([v, G]) => G.flatMap((x) => x[3].map(([t]) => [t, v]))));
const FLAG_PATS = [['solid', 'Uni'], ['bord', 'Bordure'], ['h2', '2 bandes'], ['h3', '3 bandes'], ['v2', '2 pals'], ['v3', '3 pals'], ['cross', 'Croix'], ['saltire', 'Sautoir']];
const FLAG_EMB = [['', 'Aucun'], ['star', 'Étoile'], ['sun', 'Soleil'], ['disc', 'Disque'], ['crescent', 'Croissant'], ['lotus', 'Lotus'], ['wheel', 'Roue'], ['dragon', 'Dragon'], ['mountain', 'Montagne'], ['yinyang', 'Yin-yang'], ['stripes', 'Griffes']];
const FLAG_N = { solid: 1, bord: 2, h2: 2, h3: 3, v2: 2, v3: 3, cross: 2, saltire: 2 };
const FLAG_COLS = ['#ffffff', '#111111', '#c8102e', '#e8751a', '#f4c542', '#1b6e3a', '#1f6f8a', '#1d4ed8', '#6a1b9a'];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const NAT_N = { techPts: ['technologie', '%'], cityGold: ['impôts des villes', '%'], portGold: ['ports', '%'], trade: ['commerce', '%'], content: ['contentement', ''], buildCost: ['chantiers', '%'], upkeep: ['entretien des armées', '%'], infPower: ['infanterie', '%'], cavCost: ['prix de la cavalerie', '%'], artCost: ['prix de l’artillerie', '%'], mercCost: ['prix des mercenaires', '%'], popGrowth: ['croissance', '%'], provisions: ['vivres des armées', '%'], shipCost: ['prix des navires', '%'], learn: ['apprentissage de la cour', '%'], secret: ['réussite des missions secrètes', '%'], guard: ['protection contre les intrigues', '%'], escort: ['protection contre les corsaires', '%'], siegeDef: ['solidité des murailles', '%'] };
const natText = (o) => Object.entries(o).map(([k, v]) => { const [n, u] = NAT_N[k] || [k, '']; return `${n} ${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0).replace('.0', '').replace('.', ',')}${u ? ' %' : ''}`; }).join(', ');
const n0 = (v) => Math.round(v).toLocaleString('fr-FR');
const sgn = (v) => (v >= 0 ? '+' : '−') + n0(Math.abs(v)), sg1 = (v) => (Math.abs(v) < 9.95 && Math.abs(v % 1) > 0.04 ? (v > 0 ? '+' : '−') + Math.abs(v).toFixed(Math.abs(v) < 1 ? 2 : 1).replace('.', ',') : sgn(v));
const pl = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const STANCES = { ask: 'Demander', att: 'Attaque', def: 'Défense', man: 'Manœuvre', auto: 'Auto' };
const PRIO = { food: 'Nourriture', gold: 'Or', def: 'Défense', tech: 'Technologie', bal: 'Équilibré' };
const CAT_ORDER = ['res', 'urb', 'def', 'rel', 'port'];
const cl = (v, a, b) => Math.max(a, Math.min(b, v));

const avg = (L, f) => (L.length ? L.reduce((a, x) => a + f(x), 0) / L.length : 0);
const NAVLV = { leg: 1, tra: 2, gue: 4 }, NAV_COURT = { leg: 'léger', gue: 'de guerre', tra: 'transport' };
// accords que les autres cours proposent au joueur
const ACCORDS = { coop: ['une coopération technologique', 'Toute la recherche de chacun avance plus vite : de 2 à 10 % selon l’avance du partenaire.'], passage: ['un droit de passage', 'Vos armées traversent ses terres, et les siennes les vôtres.'], alliance: ['une alliance', 'Vous vous devez secours en cas de guerre.'] };
export class UI {
  constructor(game, renderer, camera, onRestart) {
    this.bindSheetDrag();
    this.game = game; this.renderer = renderer; this.cam = camera; this.onRestart = onRestart;
    this.view = null;          // 'site' | 'royaume' | 'armees' | 'diplo' | 'alertes' | 'force'
    this.tab = 'apercu';
    this.multi = new Set();
    this.selForce = null; this.moveMode = false; this.preview = null;
    this.filter = 'all'; this.sortBy = 'tier';
    this.diploTarget = null; this.chSlider = {};
    this.layerName = 'politique';
    this.overlay = null;
    this.bind();
  }

  bind() {
    // toucher la zone grisée autour d'une fenêtre la referme (sauf les choix à faire : bataille, fin de partie, transfert)
    document.addEventListener('click', (e) => { if (e.target === $('modal')) this.guard(() => this.shutModal()); });
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      const a = el.dataset.act; this.touched(el);
      this.guard(() => { if (this.acts[a]) this.acts[a].call(this, el.dataset, el, e); });
    });
    document.addEventListener('change', (e) => {
      if (e.target.dataset?.chg === 'eclReg') { this.eclReg = Number.isNaN(+e.target.value) ? e.target.value : +e.target.value; this.eclTout = false; this.renderSheet(); return; }
      const el = e.target.closest('[data-chg]');
      if (el && this.chg[el.dataset.chg]) this.touched(el); if (el && this.chg[el.dataset.chg]) this.guard(() => this.chg[el.dataset.chg].call(this, el.dataset, el.value, el));
    });
    document.addEventListener('input', (e) => {
      const el = e.target.closest('[data-inp]');
      if (el && this.inp[el.dataset.inp]) this.guard(() => this.inp[el.dataset.inp].call(this, el.dataset, el.value, el));
    });
  }

  /** Une action sur un élément disparu (force détruite, lieu perdu…) ne doit pas figer l'interface : on referme la fiche et on prévient. */
  guard(fn) {
    const g = this.g;
    if (this.selForce && !g.forces.has(this.selForce)) { this.selForce = null; this.preview = null; }
    try { fn(); } catch (err) {
      console.warn('action ignorée :', err);
      this.selForce = null; this.preview = null;
      try { this.toast('Cet élément n’existe plus'); this.open('armees'); } catch (_) { /* ignoré */ }
    }
  }

  get g() { return this.game; }
  me() { return this.g.polities[this.g.player]; }
  toast(t, ms = 2200) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(this._tt); this._tt = setTimeout(() => el.classList.remove('on'), ms); }

  // ---------- fenêtres ----------
  touched(el) { (this.rS ||= new Reste($('sheetBody'))).touch(el); (this.rM ||= new Reste($('modal'))).touch(el); }
  /** Page affichée : la même après une action, une autre quand on navigue. */
  pageId() { const v = this.view, g = this.g; return [v, { site: `${g.selected}|${this.cityTab}`, royaume: this.tab, travaux: this.tab, monde: this.tab, cour: this.tab, person: this.pId, force: this.selForce, armees: `${this.armTab || ''}|${this.armSub || ''}`, diplo: this.diploTarget || '', prov: this.provCur, route: this.voieCur }[v] ?? ''].join('|'); }
  open(view, extra = {}) {
    Object.assign(this, extra);
    if (view === 'diplo' && !this.diploTarget) { view = 'monde'; this.tab = 'royaumes'; }
    if (view === 'armees' && this.armTab === 'guerres') { view = 'monde'; this.tab = 'guerres'; this.armTab = 'forces'; }
    if (view === 'cits' || view === 'quotas') { this.armTab = 'places'; this.armSub = view; view = 'armees'; }
    if (ARBRE[view] && VUE[this.tab] !== view) this.tab = (this._lastV ||= {})[view] || ARBRE[view][0][0];
    this.view = view; this.moveMode = false; this.moveList = null; this.renderSheet(); if (view === 'diplo') this.showCapital(this.diploTarget);
  }
  /** À l'ouverture de la fiche d'un royaume, la carte se centre sur sa capitale ; si elle est en terre inconnue, sur son lieu connu le plus proche d'elle. */
  showCapital(t) {
    const g = this.g, c = g.sites[g.polities[t]?.capital], d = (x) => (c ? Math.hypot(x.x - c.x, x.y - c.y) : 0), s = g.sites.filter((x) => x.owner === t && x.kind !== 'pont' && g.isKnown(x.index)).sort((a, b) => d(a) - d(b))[0];
    if (!s) return; $('sheet').classList.remove('full'); this.focusOn(s.x, s.y, 32); this.reveal(s.index); this.renderer.requestDraw();
  }
  /** Centre la carte sur un point, au milieu de la partie que la fiche ne cache pas. */
  focusOn(x, y, k) { this.cam.focus(x, y, k); if (surPC()) this.cam.panBy(-PANEL / 2, 0); }
  /** Feuille au doigt : tirer vers le haut l'agrandit, vers le bas la réduit puis la ferme ; toucher la poignée alterne. */
  bindSheetDrag() {
    const sh = $('sheet'); let y0 = null, tap = false; const hit = (e) => e.target.closest('.grab') || (e.target.closest('.sh-head') && !e.target.closest('button'));
    sh.addEventListener('pointerdown', (e) => { if (hit(e)) { y0 = e.clientY; tap = !!e.target.closest('.grab'); sh.setPointerCapture?.(e.pointerId); } });
    sh.addEventListener('pointerup', (e) => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; if (d < -24) sh.classList.add('full'); else if (d > 24) { if (sh.classList.contains('full')) sh.classList.remove('full'); else this.closeSheet(); } else if (tap) sh.classList.toggle('full'); });
    sh.addEventListener('pointercancel', () => { y0 = null; });
  }
  /** La sélection de plusieurs villes ne survit pas à un changement d'écran ou de carte. */
  dropMulti() { if (!this.multi.size && !this.multiMode) return; this.multi.clear(); this.multiMode = false; this.renderBulk(); this.renderer.requestDraw(); }
  closeSheet() {
    queueMicrotask(() => this.stratBar()); $('sheet').classList.remove('full'); this.view = null; this.moveMode = false; this.moveList = null; this.voieMode = false; this.voieShow = null; this.fluxShow = null; this.fluxSel = null; this.preview = null; $('sheet').classList.remove('on'); $('sheet').classList.remove('tall'); this.g.select(null); this.renderer.requestDraw(); this.updateNav(); }

  update() {
    const g = this.g; if (!g.polities || !g.player) return;
    if (syncFlags(g.polities, g.date.year)) this.renderer.requestDraw();
    const p = this.me();
    const d = g.date;
    $('date').textContent = `${MONTHS[d.month]} ${d.year}`;
    $('turnno').textContent = `Tour ${g.turn}`;
    $('dot').style.background = `center/cover url(${flagURL(g.player, POLITIES[g.player].css)})`;
    $('who').textContent = POLITIES[g.player].short;
    $('gold').textContent = n0(p.gold);
    const net = Math.round((p.net || 0) + g.metroSub(g.player));   // subside de la métropole compris
    $('net').textContent = sgn(net); $('net').className = net >= 0 ? 'pos' : 'neg';
    $('foodnet').textContent = `${sgn(p.foodNet || 0)} · ${(p.granary || 0) >= 1000 ? `${(p.granary / 1000).toFixed(1).replace('.', ',')}k` : n0(p.granary || 0)}`; $('foodnet').className = (p.foodNet || 0) >= 0 ? 'pos' : 'neg';
    const pct = Math.round((100 * g.points(g.player)) / Math.max(1, g.totalPoints()));
    $('pct').textContent = `${pct} %`;
    const na = g.alerts.length;
    const nj = na ? 0 : (g.journal || []).filter((e) => !e.v).length; $('alertBadge').textContent = na || nj; $('alertBadge').hidden = !(na || nj); $('alertBadge').classList.toggle('doux', !na);   // rouge : à régler ; doré : des nouvelles pas encore vues
    if (g.selected != null && this.view !== 'site' && this.view !== 'rang' && !this.moveMode && !this.multiMode) this.view = 'site';
    if (g.selected == null && this.view === 'site') { this.view = null; $('sheet').classList.remove('on', 'tall', 'full'); }
    this.updateNav();
    if (this.view) this.renderSheet(); else $('sheet').classList.remove('on');
    this.renderBulk();
  }
  updateNav() {
    if (this._nvp !== this.g.player) { this._nvp = this.g.player; this.navIcons?.(); }
    document.querySelectorAll('#nav [data-view]').forEach((b) => b.classList.toggle('on', b.dataset.view === (({ force: 'armees', person: 'cour', prov: 'royaume', govs: 'royaume', route: 'monde', voie: 'monde', flux: 'monde', diplo: 'monde', rally: 'armees' })[this.view] || this.view)));
  }

  vRang() {
    if (this.rangMany) return this.vRangs();
    const s = this.g.sites[this.rangSite];
    return { title: esc(s.name), sub: `<button class="mini" data-act="goSite" data-i="${s.index}">Ouvrir la ville ›</button><button class="mini" data-act="goArmy" data-i="${s.index}">Armée, recruter ›</button><button class="mini" data-act="rangPlus">Plusieurs villes…</button>`, body: this.rangArmees(s) + this.rangHtml(s) };
  }
  /** Depuis la carte stratégique : lever une armée et voir celles qui sont là, sans repasser par la ville. */
  rangArmees(s) {
    const g = this.g; if (s.owner !== g.player) return '';
    const ici = [...g.forces.values()].filter((f) => f.owner === g.player && f.at === s.index && !f.edge);
    return musterHtml(this, s.index) + formingCity(this, s) + (ici.length ? `<h4>Armées sur place <small class="muted">${ici.length}</small></h4>${ici.map((f) => this.forceRow(f)).join('')}` : '');
  }
  /** Le même rang pour toutes les villes cochées. */
  vRangs() {
    const g = this.g, L = g.rankable(this.multi), R = L.filter((s) => s.rang), one = (k) => L.length && L.every((s) => (s.rang || '') === k);
    const vite = `<div class="btns">${[['arriere', 'Sans voisin étranger'], ['frontiere', 'Frontières'], ['cotes', 'Côtes']].map(([k, n]) => `<button data-act="pickSet" data-v="${k}">${n} · ${g.selection(k, g.player, this.pickSans).length}</button>`).join('')}</div><div class="btns"><button data-act="pickSans" class="${this.pickSans ? 'on' : ''}">${this.pickSans ? '✓' : '○'} Exclure les citadelles et bastions actuels</button></div>`;
    let b = `<p class="small muted">Choisir d’un coup :</p>${vite}<p class="small">${L.slice(0, 8).map((s) => esc(s.name)).join(', ') || 'Ou touchez vos villes sur la carte.'}${L.length > 8 ? ` et ${L.length - 8} autres` : ''}</p><div class="seg">${[['', 'Ordinaire'], ...Object.entries(RANGS).map(([k, v]) => [k, v.name])].map(([k, n]) => `<button data-act="rangs" data-v="${k}" class="${one(k) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (L.some((s) => !s.coastal)) b += '<p class="muted small">Le bastion naval ne s’applique qu’aux villes côtières.</p>';
    b += this.campBtn(L, L.length > 0 && L.every((s) => s.depot), 'camps');
    const D = R.filter((s) => s.rang !== 'nu'), dm = D.map((s) => g.wanted(s));
    if (D.length) b += `<div class="row"><span>Hommes à tenir dans chacune<br><small class="muted">${pl(D.length, 'place')}</small></span>${this.wheel('veuts', '', dm.every((m) => m === dm[0]) ? dm[0] : null, 100000, 1000)}</div><div class="btns"><button data-act="quotas">Tableau des quotas</button></div>`;
    return { title: pl(L.length, 'ville'), sub: '<button class="mini" data-act="multiOff">Terminer la sélection</button>', body: b };
  }
  renderSheet() {
    queueMicrotask(() => this.stratBar());
    const sh = $('sheet');
    const v = this.view;
    if (!v) { sh.classList.remove('on'); return; }
    if (v === 'site' && this.g.selected == null) { this.view = null; sh.classList.remove('on', 'tall', 'full'); return; }
    const R = { ouverture: () => this.vOuverture(), terre: () => this.vTerre(), site: () => this.vSite(), royaume: () => this.vArbre('royaume'), travaux: () => this.vArbre('travaux'), monde: () => this.vArbre('monde'), armees: () => this.vArmees(), force: () => this.vForce(), route: () => this.vRoute(), flux: () => this.vFlux(), person: () => this.vPerson(), diplo: () => this.vDiplo(), alertes: () => this.vAlertes(), govs: () => this.vGovs(), rally: () => this.vRally(), voie: () => this.vVoie(), cour: () => this.vArbre('cour'), prov: () => this.vProv(), rang: () => this.vRang(), quotas: () => this.vQuotas(), cits: () => this.vCits() }[v];
    if (!R) return;
    const fx0 = this.fluxShow; this.fluxShow = null; const { title, body, sub } = R(); if (fx0 !== this.fluxShow) this.renderer.requestDraw();
    { const S = $('sheetSub'), T = [...S.querySelectorAll('.tabs')].map((x) => x.scrollLeft); $('sheetTitle').innerHTML = title; S.innerHTML = sub || ''; S.querySelectorAll('.tabs').forEach((x, i) => { if (T[i]) x.scrollLeft = T[i]; }); }
    { const id = this.pageId(), vid = v === 'site' ? `site|${this.cityTab}` : v === 'person' || v === 'force' ? v : id; (this.rS ||= new Reste($('sheetBody'))).write(id, vid, body, { back: ['cits', 'royaume', 'travaux', 'monde', 'cour', 'diplo', 'armees', 'prov', 'alertes', 'govs', 'rally'].includes(v), stay: this._stay }); this._stay = false; }
    sh.classList.add('on'); sh.classList.toggle('tall', ['govs', 'rally', 'royaume', 'travaux', 'monde', 'armees', 'cour', 'person', 'route', 'prov', 'alertes'].includes(v)); sh.classList.toggle('city', v === 'site');
    this.updateNav();
  }
  renderBulk() {
    const n = this.multi.size; const bar = $('bulk');
    bar.hidden = !n;
    if (!n) return;
    bar.innerHTML = `<button data-act="multiOff" class="on" aria-label="Effacer la sélection">✕</button><b>${n} lieux</b><button class="on" data-act="rangOpen">Rang…</button><button class="on" data-act="massOpen">Actions…</button>` + CAT_ORDER.map((c) => `<button data-act="batchBuild" data-cat="${c}" title="${CATS[c].name}">${catIcon(c, POLITIES[this.g.player].culture)}↑</button>`).join('')
      + `<button data-act="batchRecruit" data-cls="inf">${unitIcon('inf')}+</button><button data-act="batchRecruit" data-cls="cav">${unitIcon('cav')}+</button>`;
  }

  // ---------- vue : lieu ----------
  /** Un lieu libre d'une autre culture : ce qu'il en coûterait de le soumettre. */
  soumettreHtml(s) {
    const g = this.g, f = g.armeeSur(s), n = g.hommesLibres(s), P = f && g.soumissionPlan(f, s); if (!f) return `<p class="small">Village libre d’une autre culture : ${n0(n)} habitants prendraient les armes contre vous. Amenez une armée et arrêtez-la ici.</p>`;
    return `<button class="primary" data-act="soumettre" data-i="${s.index}" ${P.ok ? '' : 'disabled'}>Attaquer ${esc(s.name)}<br><small>${P.ok ? `${n0(n)} défenseurs · ${P.gagne ? `victoire, environ ${n0(P.pertes)} morts chez vous` : `trop forts pour vous : ${n0(P.pertes)} morts pour rien`}` : esc(P.reason)}</small></button>`;
  }
  siteOrder() { return this.g.sites.filter((s) => s.owner === this.g.player && s.kind !== 'pont' && (!this.g.cachee(s) || s.index === this.g.selected)).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name)); }
  vSite() {
    const g = this.g; const s = g.sites[g.selected]; const me = g.player; if (s.kind === 'mer') return this.vMer(s);
    const own = s.owner === me; const known = g.isKnown(s.index); const seen = g.isVisible(s.index);
    const cult = CULTURES[s.culture];
    const ownerCult = s.owner ? g.cultOf(s.owner) : s.culture;
    const stars = '★'.repeat(5 - s.tier).padEnd(4, '☆').slice(0, 4);
    const nav = own ? `<button class="mini" data-act="siteStep" data-d="-1">◀</button><button class="mini" data-act="siteStep" data-d="1">▶</button>` : '';
    const title = `${esc(s.name)} <small class="own" style="--c:${s.owner ? POLITIES[s.owner].css : '#999'}">${esc(g.polityName(s.owner))}</small>`;
    const prov = g.regions[s.region] ? `<button class="mini" data-act="provMap" data-r="${s.region}">Province : ${esc(g.regions[s.region].name)}</button>${g.occupe(s) ? ` <span class="tag red">Occupé${s.occ.de === g.player ? ' par l’ennemi' : ''}</span>` : ''}` : '';
    let sub = `${s.kind === 'pont' ? (s.bati ? `<span>Bâti par : ${esc(g.polityName(s.bati.p))}</span>` : '') : `<span>${cult.name}</span><span class="tier">${stars}</span>`}${prov}${nav}`;
    if (!known) return { title: esc(s.name), sub: prov, body: '<p class="muted">Terre inconnue. Envoyez des éclaireurs.</p>' };
    let b = this.cityHero(s, own, seen);
    if (!seen) b += `<p class="muted">Hors de vue — renseignements vieux de ${g.infoAge(s.index)} mois (propriétaire : ${esc(g.polityName(g.known[s.index].owner))}).</p>`;
    if (g.resiste(s)) b += `<div class="btns">${this.soumettreHtml(s)}</div>`;
    const nue = g.vierge(s); if (nue) { if (own || seen) b += this.terreHtml(s, own); } else b += `<div class="stats">
      <div><i>Population</i><b>${n0(s.pop)}</b></div>
      <div><i>Contentement</i><b class="${s.content < 30 ? 'neg' : ''}">${Math.round(s.content)}</b></div>
      <div><i>Technologie</i><b>${s.tech} <small>${'IVXLC'.slice(0, 0)}</small></b></div>
      <div><i>Nourriture</i><b class="${s.foodNet < 0 ? 'neg' : 'pos'}">${sgn(s.foodNet)}</b></div>
      <div><i>Or</i><b>${sgn(s.gold)}</b></div>
      <div><i>Hommes à lever (province)</i><b>${n0(s.owner ? g.levyPool(s.owner, s.region) : s.reserve)}</b></div></div>`;
    if (own && !nue && s.kind !== 'pont') b += this.whyHtml('Pourquoi ce contentement', g.moodParts(s), 'il tend vers');
    if (own && !nue) { const P = g.siteParts(s), L = [['Impôts', P.taxCity + P.taxRural], ['Ateliers et marchés', P.craft], ['Port', P.port], ['Ressource', P.resGold + P.resBase], ['Comptoir', P.comptoir], ['Rançon', P.ransom], ['Culte', -P.relCost], ['Entretien des ouvrages', -P.up]].filter((x) => Math.abs(x[1]) >= 0.05); b += `<details class="eco"><summary><small>D’où vient l’or de la ville ?</small></summary>${L.map(([n, v]) => `<div class="row"><small>${n}</small><small class="${v < 0 ? 'neg' : 'pos'}">${sgn(v)}</small></div>`).join('')}<div class="row"><small><b>Solde</b></small><small><b>${sgn(g.siteNet(s))} or</b></small></div><div class="row"><small>Habitants ce mois</small><small class="${(s.popD || 0) < 0 ? 'neg' : 'pos'}">${sgn(s.popD || 0)}</small></div></details><div class="row link" data-act="openProv" data-r="${s.region}"><small>Province : <b>${esc(g.regions[s.region].name)}</b></small><small>›</small></div>`; }
    if (s.qs && (seen || own)) b += this.quartiersHtml(s, own);
    if (own && g.cultOf(me) !== s.culture && s.kind === 'ville') b += `<div class="muted">Peuple conquis (${esc(g.cultName(facCult(s.culture)))}) : ${Math.round(g.accept(me, s.culture))} % d’acceptation, contentement ${sgn(g.cultMood(s))}.</div>`;
    if (nue) b += ''; else if (g.regle >= 2 && s.kind !== 'ville') { if (own || seen) b += this.terreHtml(s, own); } else if (s.res) {
      const r = RESOURCES[s.res];
      b += `<div class="res c${r.cat}">${resImg(s.res, 'big')}<b>${r.name}</b> <small>catégorie ${r.cat}</small><br><span class="muted">${s.lv.res ? 'Exploitée' : 'Non exploitée'} · avantage national : ${esc(r.text)}</span></div>`;
    }
    if (s.owner && g.polities[s.owner]?.capital === s.index) b += `<div class="muted">${ICON.crown} Capitale : si elle tombe, la moitié du trésor est perdue.</div>`;
    if (own) b += '<!--arm-->';
    if ((own || g.claimable(s)) && s.kind !== 'mer') b += `<details class="eco" ${s.rang || s.kind === 'pont' || this.overlay?.layer === 'strategique' ? 'open' : ''}><summary><b>Rang de défense</b> <small class="muted">${s.rang ? RANGS[s.rang].name : 'ordinaire'}</small></summary>${this.rangHtml(s)}</details>`;
    if (own) b += '<!--vue-->';
    if (own && s.kind === 'ville' && s.lv.urb >= 2 && g.polities[me].capital !== s.index) { const c = g.canMove(s.index, me), to = g.polities[me].move?.to === s.index; b += `<div class="row"><small class="fx">${ICON.crown} ${to ? `La cour arrive dans ${g.polities[me].move.left} mois` : 'Déplacer la capitale ici : 6 mois, palais fermé pendant le voyage'}</small>${to ? '' : c.ok ? `<button class="mini" data-act="moveCap">${n0(c.cost)} or</button>` : `<small class="why">${esc(c.reason)}</small>`}</div>`; }
    if (own && g.polities[me].capital === s.index) b += '<div class="btns"><button data-act="palTab">Ouvrir le palais</button></div>';
    if (!own && s.monument) b += `<div class="muted">${ICON.star} ${esc(s.monument)}</div>`;
    if (own && s.lv.port > 0 && g.shipsAt(me, s) > 0) b += s.course ? `<div class="row"><small class="fx">Vos navires à quai font la course : ils pillent les marchands étrangers proches.</small><button class="mini bad" data-act="course">Rappeler</button></div>` : this.corsHtml({ i: s.index });
    if (seen && s.owner && g.cutBy(s)) b += `<div class="neg">Ravitaillement coupé par ${esc(g.polityName(g.cutBy(s)))} : ni grain ni marchands n’entrent. Envoyez une force aussi solide pour rouvrir la voie.</div>`; if (seen && s.owner && g.isDry(s)) b += '<div class="neg">Disette dans la région : les récoltes manquent, le grain se paie cher.</div>'; if (own && s.foodIn >= 0.5) b += `<div class="muted">Vivres reçus par les routes : ${n0(s.foodIn)} ce mois. La ville grandit plus vite et plus haut.</div>`; if (s.canal) b += '<div class="muted">Canal d’irrigation : +6 vivres par mois.</div>';
    b += '<!--com-->';
    { const tr = g.traffic?.get(s.index), mine = own ? g.routesOf(me).find((r) => r.a === s.index) : null; if (tr >= 1) b += `<div class="muted">Carrefour marchand : ${n0(tr)} or de marchandises y passent chaque mois.</div>`; if (seen || own) b += this.fluxHtml({ i: s.index }, this.cityTab === 'com');
      if (mine) b += `<div class="row"><small class="fx">Vend ${RESOURCES[mine.res].name.toLowerCase()} à ${esc(g.destName(mine))} : ${mine.stop ? esc(mine.stop) : `+${n0(mine.v || 0)} or par mois`}</small></div>`;
      else if (g.regle < 2 && own && s.res && s.lv.res > 0 && s.kind !== 'pont') b += this._srAt === s.index && this._sr ? '<h4>Où vendre ?</h4>' + (this._sr.map((x, k) => this.routeRow(x, `<button class="mini" data-act="siteRoute" data-k="${k}">Ouvrir · ${x.cost} or</button>`, `<b class="pos">+${n0(x.v)} or</b> par mois`)).join('') || '<p class="muted small">Aucun débouché rentable.</p>') : `<div class="btns"><button data-act="siteTrade">Ouvrir une route marchande</button></div>`; }
    if (s.kind !== 'mer' && (own || seen)) { const R = g.roadsOf(s.index).sort((x, y) => g.roadUse(y).l - g.roadUse(x).l), pc = s.lv.port > 0 ? g.portCap(s.index) : 0, l = g.portLoad?.get(s.index) || 0; if (R.length || pc) b += `<h4>Routes d’ici</h4>${pc ? `<div class="row"><span class="grow"><b>Port</b><small class="${l > pc ? 'neg' : 'muted'}">charge ${n0(l)} / ${n0(pc)}${l > pc ? ' : saturé, agrandissez-le ou amenez des navires' : ''}</small></span></div>` : ''}${R.map((r) => this.roadRow(r, s.index)).join('')}`; }
    { const W = g.voiesAt(s.index).filter((v) => !v.off); if (W.length) b += '<h4>Grandes routes</h4>' + W.map((v) => `<div class="row link" data-act="voieOpen" data-id="${v.id}"><small><b>${esc(v.nom)}</b> · ${voieState(v)}</small><small class="${own ? 'pos' : 'muted'}">${own && !v.left ? `+${n0(g.voieGold(v, s.index))} or` : '›'}</small></div>`).join(''); if (own && s.kind === 'ville') b += `<div class="btns"><button data-act="voieFrom" data-i="${s.index}">Fonder une route d’ici</button></div>`; }
    if (seen || own) b += this.quartHtml(s);
    if (own) { const M = g.merchantsAt(s.index); if (M.length) b += `<h4>Marchands étrangers</h4>` + M.slice(0, 5).map((x) => this.pCard(x, resImg(x.shop.res), `${esc(POLITIES[x.shop.from].short)} · vend ${RESOURCES[x.shop.res].name.toLowerCase()}${x.shop.net ? ` · réseau ${esc(NETS[x.shop.net].name)}` : ''}`)).join(''); }
    b += '<!--vue-->';
    if (g.isScorched(s)) b += `<div class="warn">Terre brûlée : aucun vivre pour l’ennemi, fièvres (encore ${s.scorch.until - g.t} mois)</div>`;
    else if (own && g.canScorch(s.index).ok) b += `<div class="row"><small class="fx">Terre brûlée : la population et la garnison se replient sur ${esc(g.refuge(s).name)}${g.polities[me].capital === s.index ? ', le trésor aussi' : ''} ; l’ennemi s’épuise 18 mois.</small><button class="mini bad" data-act="scorch">Brûler</button></div>`;
    if (s.siege) b += `<div class="warn">Siège depuis ${s.siege.months} mois, brèche ${Math.round(s.siege.breach)}/${g.siegeNeed(s)}${g.garrisonUnits(s).length ? '' : ` : la milice tient encore ${Math.max(1, g.tientMois(s, [...g.forces.values()].filter((f) => f.at === s.index && f.mode === 'siege').reduce((a, f) => a + g.forcePower(f), 0)) - s.siege.months)} mois environ`}</div>`;
    if (g.occupe(s)) b += `<div class="card war"><b>${s.owner === g.player ? 'Territoire occupé' : `Occupé par ${esc(g.polityName(s.owner))}`}</b><br><small>${s.occ.de === g.player ? 'Ce lieu est à vous de droit : reprenez-le avant la paix, et vous le retrouverez en l’état. Si vous signez sans l’avoir repris, il sera perdu.' : `${esc(g.occTexte(s))} Si la paix est signée alors que ${s.owner === g.player ? 'vous le tenez' : 'son occupant le tient'}, il ${s.owner === g.player ? 'devient vôtre' : 'le garde'}.`}</small></div>`;
    else if (s.conquered > 0) b += `<div class="muted">Conquête récente : ${s.conquered} mois d’agitation.</div>`;
    if (!own) {
      b += `<div class="btns">`;
      if (g.claimable(s)) b += `<button class="primary" data-act="occupy" data-i="${s.index}">Occuper ce lieu · gratuit</button>`;
      else if (!s.owner && g.adj[s.index].some((e) => g.sites[e.to].owner === me)) b += `<button data-act="claim" data-i="${s.index}">Revendiquer · 60 or</button>`;
      if (s.owner && POLITIES[me].culture === 'eu' && s.coastal && !s.comptoir && s.owner !== me) b += `<button data-act="comptoir" data-i="${s.index}">Droit de comptoir · 150 or<br><small>vos routes y vendent sans droits d’entrée</small></button>`;
      { const cc = g.concessionCost(me, s); if (cc !== null) b += `<button data-act="concession" data-i="${s.index}">Obtenir la concession · ${n0(cc)} or</button>`; }
      if (s.owner && s.owner !== me) b += `<button data-act="diploWith" data-p="${s.owner}">Diplomatie</button>`;
      if (this.selForce) b += `<button class="primary" data-act="moveTo" data-i="${s.index}">Envoyer ${esc(g.forces.get(this.selForce)?.name || 'la force')} ici</button>`;
      b += `</div>`;
      const here = g.visibleForces().filter((f) => f.at === s.index);
      if (here.length) b += `<h4>Forces sur place</h4>` + here.map((f) => `<div class="row"><span style="color:${POLITIES[f.owner].css}">${ICON.flag}</span> ${esc(g.polityName(f.owner))} · ~${n0(Math.round(g.forceMen(f) / 100) * 100)} h${g.generalOf(f) ? ` · <span class="link" data-act="openPerson" data-g="${f.general}">${esc(g.generalOf(f).name)} ›</span>` : ''}</div>`).join('');
      if (s.owner && s.owner !== me && seen) { const v = g.govOf(s.owner, s.region); if (v && g.knowsPerson(v)) b += '<h4>Gouverneur de la région</h4>' + this.pCard(v); }
      return { title, sub, body: b };
    }
    // emplacements
    b += '<!--bat-->' + this.atelierHtml(s, own) + this.eauHtml(s, own);
    b += `<h4>Emplacements ${g.usedSlots(s)}/${s.slots}${s.lv.port ? ' <small class="muted">sans compter le port</small>' : ''}</h4><div class="tiles">`;
    for (const cat of CAT_ORDER) {
      const lv = s.lv[cat];
      if (!lv) continue;
      const nxt = lv < 5 ? g.canBuild(s.index, cat, lv + 1) : null;
      const nm = slotName(cat, lv, { culture: cat === 'rel' ? g.culteDe(s) : ownerCult, owner: ownerCult, res: s.res, pays: s.owner });
      const q = s.queue.find((x) => x.kind === 'build' && x.cat === cat);
      b += `<div class="tile"><div class="ti">${catIcon(cat, cat === 'rel' ? g.culteDe(s) : s.culture, lv, s.owner, s)}</div><div class="tn">${esc(nm)}</div><div class="tl">niv. ${lv}${q ? ` → ${q.lv} (${q.left} m)` : ''}</div><small class="fx">${esc(g.effectText(s, cat, 0, lv))}</small>`
        + (lv < 5 && !q ? `<small class="fx nx">↑ ${esc(g.effectText(s, cat, lv, lv + 1))}</small>` : '')
        + (lv < 5 && !q ? (nxt.ok ? `<button data-act="build" data-cat="${cat}">↑ ${n0(nxt.cost)} or</button>` : `<small class="why">${esc(nxt.reason)}</small>`) : '') + `</div>`;
    }
    const free = g.openSlots(s), quay = s.coastal && !s.lv.port && s.kind !== 'pont' && !s.queue.some((q) => q.kind === 'build' && q.cat === 'port') ? g.canBuild(s.index, 'port', 1) : null;
    if (free > 0 || quay?.ok) {
      const opts = CAT_ORDER.filter((c) => !s.lv[c] && g.canBuild(s.index, c, 1).ok);
      if (opts.length) b += `<div class="fxlist"><b>Que bâtir ?</b>${opts.map((c) => `<div>${catIcon(c, c === 'rel' ? g.culteDe(s) : s.culture, 0, s.owner, s)} <b>${esc(CATS[c].name)}</b> : ${esc(g.effectText(s, c, 0, 1))}${c === 'rel' && s.qs && g.shareOf(s, ownerCult) < CULTE_SIEN ? ` · pour les gens du lieu (à partir de ${100 * CULTE_SIEN} % des vôtres, ce serait le vôtre)` : ''}</div>`).join('')}</div>`;
    }
    for (let i = 0; i < free; i++) b += `<div class="tile free"><div class="ti">+</div><div class="tn">Libre</div>${this.freeChoices(s)}</div>`;
    if (quay) b += `<div class="tile free"><div class="ti">${catIcon('port', s.culture)}</div><div class="tn">Port</div><small class="fx">ne prend pas d’emplacement</small>${quay.ok ? `<button data-act="build" data-cat="port">Bâtir · ${n0(quay.cost)} or</button><small class="fx nx">${esc(g.effectText(s, 'port', 0, 1))}</small>` : `<small class="why">${esc(quay.reason)}</small>`}</div>`;
    b += `</div>`;
    b += this.placeLigne(s);
    if (s.lv.def) {
      const nxt = s.wall < 3 ? g.canBuild(s.index, 'wall', s.wall + 1) : null;
      b += `<div class="row"><span>${catIcon('wall', s.culture, s.wall, s.owner, s)} Enceinte : ${s.wall ? wallName(s.wall, g.paysEu(s.owner)) : 'aucune'}${s.wall ? ` <button class="mini bad" data-act="raze" data-cat="wall">Raser</button>` : ''}${s.wall < 3 ? `<br><small class="fx nx">↑ ${esc(g.effectText(s, 'wall', s.wall, s.wall + 1))}</small>` : ''}</span>${nxt ? `${nxt.ok ? `<button class="mini" data-act="build" data-cat="wall">↑ ${n0(nxt.cost)} or</button>` : `<small class="why">${esc(nxt.reason)}</small>`}` : ''}</div>`;
    }
    {
      const n = s.relais || 0, nxt = n < 3 ? g.canBuild(s.index, 'relais', n + 1) : null, fois = (v) => String(RELAY_MUL[v]).replace('.', ',');
      b += `<div class="row"><span>${n ? bImg(regKey('b_relais', s, n)) : ''}Relais d’étape : ${n ? `niveau ${n}` : 'aucun'}${n ? ` <button class="mini bad" data-act="raze" data-cat="relais">Raser</button>` : ''}<br><small class="fx">${n ? `${g.relaisVides(s) ? `hors service${g.occupe(s) ? ' tant que le lieu est occupé' : `, encore ${g.relaisVides(s)} mois`} ; ensuite ` : ''}vos armées, jamais l’ennemi, partent d’ici ×${fois(n)}` : 'bœufs frais et magasins pour les armées en marche'}${n < 3 ? ` <span class="nx">↑ ×${fois(n + 1)}</span>` : ''}</small></span>${nxt ? (nxt.ok ? `<button class="mini" data-act="build" data-cat="relais">↑ ${n0(nxt.cost)} or</button>` : `<small class="why">${esc(nxt.reason)}</small>`) : ''}</div>`;
    }
    { const eau = g.riverOf(s.index);
      if (eau) {
        const h = g.quaiLv(s.index), ok = h > 0, c = h < 3 ? g.canBuild(s.index, 'quai', h + 1) : null, x = (v) => `×${String(Math.round(v * 10) / 10).replace('.', ',')}`, lac = g.auLac(s.index), allure = (l) => lac ? `${x(FLUVIAL.lac * QUAI.mul[l])} sur le lac` : `${x(CANAL.vitesse * QUAI.mul[l])} sur un canal, ${x(FLUVIAL.amont * QUAI.mul[l])} à la remonte, ${x(FLUVIAL.aval * QUAI.mul[l])} en descendant`;
        b += `<div class="row"><span>${ok ? bImg(plat(regKey('b_quai', s, h) || '')) : ''}${lac ? `Port fluvial${h > 1 ? ` (niveau ${h})` : ''}` : h > 1 ? `${QUAI.nom[h]} (embarcadère ${h})` : 'Embarcadère'} · ${esc(eau)}${ok ? (s.quai ? ` <button class="mini bad" data-act="raze" data-cat="quai">Raser</button>` : '') : ''}<br><small class="fx">${ok ? `barges : ${allure(h)}${h > 1 ? `, jusqu’à ${QUAI.portee} km d’ici` : ''}` : 'pour faire voyager les armées en barge'}${ok && !s.quai ? ' (le port en tient lieu)' : ''}${ok && h < 3 ? ` <span class="nx">↑ ${lac ? `niveau ${h + 1} : ${x(FLUVIAL.lac * QUAI.mul[h + 1])} sur le lac` : `${QUAI.nom[h + 1].toLowerCase()} : ${x(CANAL.vitesse * QUAI.mul[h + 1])} sur un canal`}</span>` : ''}</small></span>${!c ? '' : c.ok ? `<button class="mini" data-act="build" data-cat="quai">${ok ? '↑' : 'Bâtir ·'} ${n0(c.cost)} or</button>` : `<small class="why">${esc(c.reason)}</small>`}</div>`;
      } }
    if (own && s.kind === 'ville') {
      const P = g.defrPlan(s.index), n = s.defr || 0, eau = g.arrose(s), ligne = (t, sub, btn) => `<div class="row"><span class="grow">${t}<br><small class="fx">${sub}</small></span>${btn}</div>`, fin = (k, q, p, t) => (p.ok || p.cost ? this.finBtn(k, q, `${t} · ${n0(p.cost)} or`) : `<small class="why">${esc(p.reason)}</small>`);
      b += `<h4>Agrandir et peupler</h4>` + ligne(`Terres défrichées : ${n}/${DEFR.max}`, `${n ? `+${g.defrVivres(s)} vivres, +${n0(g.defrPlace(s))} habitants possibles` : `+${DEFR.vivres * (eau ? 2 : 1)} vivres et +${n0(DEFR.place * (eau ? 1.5 : 1))} habitants par niveau`}${eau ? ' (terres arrosées)' : ' (le double de vivres au bord de l’eau)'}${P.colons && !(s.defrR > 0) ? ` · ${P.colons} colons, ${P.months} mois` : ''}`, P.ok ? `<button class="mini" data-act="defr" data-i="${s.index}">Défricher · ${n0(P.cost)} or</button>` : `<small class="why">${esc(P.reason)}</small>`);
      b += ligne(`Quartiers neufs : ${s.faub || 0}/${FAUBOURG.max}`, `${s.slots < 4 ? '+1 emplacement et ' : ''}+${n0(FAUBOURG.place)} habitants possibles`, fin('faubourg', { i: s.index }, g.faubourgPlan(s.index), 'Bâtir'));
      { const mc = g.canMonument(s.index); if (s.monument) b += `<div class="row"><span>${bImg(...(g.paysEu(s.owner) ? ['b_mon_eu_' + s.owner] : []), 'b_mon_' + g.cultOf(s.owner)) || ICON.star} <b>${esc(s.monument)}</b><br><small class="fx">contentement +15 ici, +2 dans tout le royaume</small></span></div>`; else if (s.lv.urb >= 4 && !s.queue.some((q) => q.kind === 'monument')) b += ligne(`${ICON.star} ${esc(g.monumentName(s))}`, 'contentement +15 ici, +2 partout · réputation +10 · 24 mois', fin('monument', { i: s.index }, mc, 'Bâtir')); }
      if (s.foundee) b += `<div class="row"><span>${s.kind === 'pont' ? (s.ft ? (s.bati && s.bati.p !== me ? `Fort fondé par : ${esc(g.polityName(s.bati.p))}` : 'Fort que vous avez fondé') : s.car ? 'Carrefour, là où votre route rejoint l’autre' : s.bac ? (s.bati && s.bati.p !== me ? `Embarcadère bâti par : ${esc(g.polityName(s.bati.p))}` : 'Embarcadère que vous avez bâti') : 'Pont bâti avec la route') : 'Ville que vous avez fondée'}</span><button class="mini" data-act="villeNom" data-i="${s.index}">Renommer</button></div>`;
      const T = g.enTravaux().filter((o) => ['eau', 'route', 'ville'].includes(o.sorte) && (o.site === s.index || o.stop?.d.b === s.index)), W = g.canauxDe(s.index).filter((c) => !(c.reste > 0));
      b += `<h4>Routes et eaux</h4>` + T.map((o) => `<div class="row"><span class="grow">${esc(o.nom)}<br><small class="fx">${o.arret ? 'arrêté : il faut tenir les deux bouts, sans siège' : `en travaux, encore ${o.reste} mois`}</small></span>${o.gc ? '<button class="mini" data-act="tab" data-t="encours">Voir ›</button>' : o.stop ? `<button class="mini bad" data-act="${o.stop.k}" ${Object.entries(o.stop.d).map(([a, v]) => `data-${a}="${esc(v)}"`).join(' ')}>Abandonner</button>` : ''}</div>`).join('') + (W.length ? `<p class="small muted">En service : ${W.map((c) => esc(g.nomCanal(c))).join(', ')}.</p>` : '');
      for (const [k, G] of Object.entries(ISTHMES)) if ((s.id === G.a || s.id === G.b) && !g.canaux_.some((c) => c.grand === k)) b += ligne(esc(G.nom), `les navires passent d’une mer à l’autre · ${G.mois} mois`, fin('isthme', { k }, g.isthmePlan(k), 'Percer'));
      b += `<div class="btns col"><button data-act="atlas" data-i="${s.index}">🗺 Choisir sur la carte<br><small>relier par une route ou un canal, aménager un fleuve, fonder une ville ou une cité fluviale</small></button><button data-act="logi" data-i="${s.index}">🧭 Temps de trajet depuis ici</button></div>`;
    }
    if (s.colony) b += `<div class="row"><span>${ICON.flag} <b>Colonie militaire</b><br><small class="fx">+1 emplacement · +5 vivres · garnison presque gratuite · 15 or par mois</small></span></div>`;
    else if (g.harsh(s) && s.slots < 4 && !(g.regle >= 2 && s.kind !== 'ville')) { const cc = g.canColony(s.index); b += `<div class="row"><span>${ICON.flag} Colonie militaire<br><small class="fx nx">terre hostile : 200 volontaires ou 2 unités s’installent, +1 emplacement, 15 or par mois ; perdue après 6 mois sans solde</small></span>${cc.ok ? `<button class="mini" data-act="colony">Fonder · ${n0(cc.cost)} or</button>` : `<small class="why">${esc(cc.reason)}</small>`}</div>`; }
    if (g.ransomed(s)) b += `<div class="warn">Région rançonnée : +${n0(g.ransomGold(s))} or par mois, la population fuit.</div>`;
    // recrutement
    b += '<!--arm-->';
    const RC = s.qs?.length ? (this.recC && g.quarter(s, this.recC) ? this.recC : g.quarter(s, s.culture) ? s.culture : s.qs[0].c) : null, rc = RC || s.culture;
    b += (own ? musterHtml(this, s.index) + formingCity(this, s) : '') + `<h4>Recruter</h4>${s.qs?.length > 1 ? `<small class="muted">Dans quel quartier ? Une troupe garde la culture de son quartier ; un quartier aisé donne des hommes déjà entraînés.</small><div class="btns">${s.qs.map((q) => `<button data-act="recC" data-c="${q.c}" class="${q.c === rc ? 'on' : ''}">${esc(g.cultName(q.c))} · ${Math.max(1, Math.round(q.n * 100))} %</button>`).join('')}</div>` : ''}<div class="btns rec">`;
    for (const cls of ['inf', 'cav', 'art', 'spe', ...(s.coastal ? ['ship:leg', 'ship:gue', 'ship:tra'] : [])]) {
      const why = g.recruitReq(s.index, cls, me, false, RC);
      const [c0, nav] = cls.split(':'), sample = g.unitName({ cls: c0, nav, cult: rc, tech: s.tech, owner: me });
      b += `<button data-act="recruit" data-cls="${cls}" class="${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${spriteImg(c0, rc, POLITIES[g.player].css, NAVLV[nav])}<span>${esc(sample)}</span><small>${nav ? `${NAV_COURT[nav]} · ` : ''}${g.recruitCost(me, cls, s)} or</small></button>`;
    }
    if (s.coastal) b += `</div><p class="muted small">${Object.values(NAVS).map((n) => `<b>${n.name}</b> : ${n.text}`).join('. ')}. Tous vont plus vite quand la technologie progresse.</p><div class="btns">`;
    b += `</div><small class="muted">Mercenaires : prêts tout de suite, deux fois plus chers</small><div class="btns">${['inf', 'cav', 'art', ...(s.coastal ? ['ship:leg', 'ship:gue', 'ship:tra'] : [])].map((cls) => { const why = g.mercReq(s.index, cls); return `<button data-act="merc" data-cls="${cls}" class="${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>${esc(NAVS[cls.split(':')[1]]?.name || CLASS_NAMES[cls])} · ${g.recruitCost(me, cls, s, true)} or</button>`; }).join('')}</div>`;
    const q = s.queue.map((x, k) => ({ x, k }));
    b += '<!--file-->'; if (q.length) b += `<h4>En cours</h4>` + q.map(({ x, k }) => `<div class="row"><span>${x.kind === 'monument' || x.kind === 'faubourg' ? esc(g.travailNom(s, x)) : x.kind === 'build' ? (x.cat === 'wall' ? 'Enceinte' : esc(g.slotLabel(s, x.cat))) : esc(NAVS[x.cls.split(':')[1]]?.name || CLASS_NAMES[x.cls])} · ${x.left} mois${x.gc ? ' (grand chantier)' : ''}</span><button class="mini" data-act="cancelQ" data-k="${k}">Annuler</button></div>`).join('');
    // garnison et forces
    b += '<!--arm-->';
    const gar = g.garrisonUnits(s);
    const terre = gar.filter((u) => u.cls !== 'ship'), mer = gar.filter((u) => u.cls === 'ship'), fsAll = [...g.forces.values()].filter((f) => f.at === s.index && f.owner === me);
    const forceLine = (f) => `<div class="row link" data-act="openForce" data-f="${f.id}"><span>${ICON.flag} ${esc(f.name)} · ${g.isFleet(f) ? pl(g.shipsOf(f), 'navire') : `${n0(g.forceMen(f))} hommes`}</span><span>›</span></div>`;
    b += `<h4>Troupes à terre${terre.length ? ` · ${n0(terre.reduce((a, u) => a + u.men, 0))} hommes` : ''}</h4><small class="muted">Casernes occupées à ${Math.round(100 * g.garrisonLoad(s) / g.garrisonCap(s))} %</small>`;
    b += this.miliceHtml(s) + (terre.length ? this.troopRows(terre) : '<p class="muted small">Aucune troupe en garnison.</p>') + this.etrHtml(terre) + fsAll.filter((f) => !g.isFleet(f)).map(forceLine).join('');
    if (mer.length || fsAll.some((f) => g.isFleet(f)) || s.coastal) b += `<h4>Marine${mer.length ? ` · ${pl(mer.length, 'navire')} au port` : ''}</h4>` + (mer.length ? this.troopRows(mer) : '') + (fsAll.filter((f) => g.isFleet(f)).map(forceLine).join('') || (mer.length ? '' : '<p class="muted small">Aucun navire ici.</p>'));
    if (own) b += `<div class="btns"><button data-act="rallyHere" data-i="${s.index}">Rassembler l’armée ici</button>${s.coastal ? `<button data-act="rallyHere" data-i="${s.index}" data-fleet="1">Rassembler la flotte ici</button>` : ''}</div>`;
    if (gar.length) {
      b += `<div class="btns"><button class="primary" data-act="xfer" data-i="${s.index}">Transférer des troupes</button>${((c) => (c >= 1 ? `<button data-act="rearmGar">Rééquiper · ${n0(c)} or</button>` : ''))(g.equipCost(gar, s))}</div>`;
    }
    if (own && gar.length) b += `<div class="btns">${terre.length ? `<button data-act="demob" data-i="${s.index}">Démobiliser la garnison</button>` : ''}${mer.length ? `<button data-act="demob" data-i="${s.index}" data-sea="1">Démobiliser les navires à quai</button>` : ''}</div>`;
    { const U = g.mergeGroups(me).filter((L) => L[0].at === s.index); if (U.length) b += `<div class="btns col ords">${U.map((L) => this.uniteBtn(L)).join('')}</div>`; }
    return { title, sub, body: this.cityTabs(b, s) };
  }
  /** Bandeau d'une ville : la ville dessinée dans son paysage et sa saison, le drapeau, l'essentiel. */
  cityHero(s, own, seen) {
    const g = this.g, k = carteKey(s), P = s.owner ? POLITIES[s.owner] : null, cap = s.owner && g.polities[s.owner]?.capital === s.index, h = g.portHolder(s.index), kind = s.kind === 'ville' ? slotName('urb', Math.max(1, s.lv.urb), { culture: s.culture, owner: s.owner ? g.cultOf(s.owner) : s.culture, pays: s.owner }) : '';
    return `<div class="hero ${seen ? '' : 'old'}" style="${cityBg(s, g.date.month, g.regions[s.region]?.name)}">${k ? `<img class="hcity" src="assets/v2/buildings/${k}_1.webp?v=12" alt="">` : ''}${P ? `<img class="hflag" src="${flagURL(s.owner, P.css)}" alt="">` : ''}<div class="hcap">${cap ? `<span class="tagc gold">${ICON.crown} Capitale</span>` : kind ? `<span class="tagc">${esc(kind)}</span>` : ''}${s.monument ? `<span class="tagc gold">${ICON.star} ${esc(s.monument)}</span>` : ''}${s.siege ? '<span class="tagc red">Assiégée</span>' : ''}${h && seen ? `<span class="tagc"><span class="dotp" style="background:${NETS[h].col}"></span>${esc(NETS[h].name)}</span>` : ''}</div></div>`;
  }
  /** Range la fiche en quatre onglets : vue d'ensemble, bâtiments, commerce, armée. Les chantiers en cours restent visibles dans les deux premiers. */
  cityTabs(b, s) {
    const g = this.g, i = b.indexOf('</div></div>') + 12, hero = b.slice(0, i), T = { vue: '', com: '', bat: '', arm: '', file: '' }, L = ('vue-->' + b.slice(i)).split('<!--'); for (const x of L) { const j = x.indexOf('-->'); T[x.slice(0, j)] += x.slice(j + 3); }
    const nue = g.vierge(s), t = (nue ? ['vue', 'arm'] : ['vue', 'bat', 'com', 'arm']).includes(this.cityTab) ? this.cityTab : 'vue', free = g.openSlots(s) + (s.coastal && !s.lv.port && g.canBuild(s.index, 'port', 1).ok ? 1 : 0), gar = g.garrisonUnits(s).reduce((a, x) => a + (x.cls === 'ship' ? 0 : x.men), 0), tabs = [['vue', nue ? 'Terre' : 'Ville', ''], ...(nue ? [] : [['bat', 'Bâtir', free ? free : ''], ['com', 'Commerce', '']]), ['arm', 'Armée', gar ? (gar >= 1000 ? `${Math.round(gar / 1000)} k` : gar) : '']];
    return (nue ? '' : hero) + `<div class="ctabs">${tabs.map(([k, n, c]) => `<button data-act="cityTab" data-t="${k}" class="${k === t ? 'on' : ''}">${n}${c !== '' ? ` <i>${c}</i>` : ''}</button>`).join('')}</div>` + (T[t] || '<p class="muted small">Rien pour l’instant.</p>') + (t === 'vue' || t === 'bat' ? T.file : '');
  }
  freeChoices(s) {
    const g = this.g;
    return `<div class="choices">${CAT_ORDER.filter((c) => c !== 'port' && !s.lv[c]).map((cat) => { const c = g.canBuild(s.index, cat, 1); return `<button class="mini ${c.ok ? '' : 'dis'}" data-act="build" data-cat="${cat}" ${c.ok ? '' : `data-why="${esc(c.reason)}"`}>${catIcon(cat, cat === 'rel' ? g.culteDe(s) : s.culture, 0, s.owner, s)}${c.ok ? c.cost : ''}</button>`; }).join('')}</div>`;
  }

  /** Tous les emplacements libres du royaume, avec choix de construction direct. */
  mainClassOf(f) { const by = {}; for (const u of this.g.forceUnits(f)) by[u.cls] = (by[u.cls] || 0) + u.men; let b = 'inf', v = -1; for (const k in by) if (by[k] > v) { v = by[k]; b = k; } return b; }
  tLibres() {
    const g = this.g, B = g.buildables(), P = this.me(), first = ['forts', 'neuf', 'port', 'quai', 'mur', 'pont', 'mon', 'col', 'pal'].find((k) => B[k].length), name = (s, o) => `${catIcon(o.cat, o.cat === 'rel' ? g.culteDe(s) : s.culture, 0, s.owner, s)} ${o.cat === 'wall' ? 'Enceinte' : esc(slotName(o.cat, 1, { culture: o.cat === 'rel' ? g.culteDe(s) : s.culture, owner: g.cultOf(g.player), res: s.res, pays: g.player }))} · ${n0(o.cost)}`;
    const where = (s, x = '') => `<span class="grow link" data-act="goBat" data-i="${s.index}"><b>${esc(s.name)}</b> <small>${n0(s.pop)} h · tech ${s.tech}${s.res ? ` · ${RESOURCES[s.res].name}` : ''}${x}</small></span>`, btn = (s, o) => `<button class="mini gainb" data-act="build" data-i="${s.index}" data-cat="${o.cat}">${name(s, o)}<small class="fx nx">${esc(g.effectText(s, o.cat, o.cat === 'wall' ? s.wall : s.lv[o.cat], (o.cat === 'wall' ? s.wall : s.lv[o.cat]) + 1))}</small></button>`;
    const part = (k, t, sub, L, row) => { if (!L.length) return ''; const all = this.batAll === k, n = all ? L.length : 12; return `<details class="eco" ${k === first ? 'open' : ''}><summary><b>${t}</b> <small class="muted">${L.length}</small></summary><p class="muted small">${sub}</p>${L.slice(0, n).map(row).join('')}${L.length > n ? `<button data-act="batAll" data-k="${k}">Voir les ${L.length - n} autres</button>` : ''}</details>`; };
    const line = (x) => `<div class="row col">${where(x.s)}${btn(x.s, x.o)}</div>`;
    return `<p class="muted">Tout ce que vous pouvez bâtir maintenant. Prix en or ; vous en avez ${n0(P.gold)}.</p>${B.up ? `<div class="row link" data-act="tab" data-t="chantiers"><span class="grow"><b>${pl(B.up, 'amélioration')} possible${B.up > 1 ? 's' : ''}</b><small>de bâtiments déjà debout, dans Améliorer</small></span><span>›</span></div>` : ''}`
      + `<h4>Un fort où vous voulez</h4>${this.surCarte('fort', 'Fonder un fort', `à partir de ${n0(FORTS.fortin.or)} or · sur une route, qu’il ferme à l’ennemi, ou en pleine campagne`)}`
      + part('forts', 'Vos places à fortifier', 'Citadelles d’abord, puis places fortes et bastions, puis vos forts et fortins.', B.forts, (x) => `<div class="row col">${where(x.s, ` · ${x.s.rang ? RANGS[x.s.rang].name.toLowerCase() : 'fort de frontière'} · défense ${x.s.lv.def}`)}<div class="choices">${x.O.map((o) => btn(x.s, o)).join('')}</div></div>`)
      + part('neuf', 'Nouveaux bâtiments', 'Lieux avec un emplacement libre.', B.neuf, (x) => `<div class="row col">${where(x.s, ` · ${pl(x.n, 'place')} à prendre`)}<div class="choices">${x.O.map((o) => btn(x.s, o)).join('')}</div></div>`)
      + part('port', 'Ports', 'Un port ne prend pas d’emplacement.', B.port, line)
      + part('quai', 'Embarcadères', 'Sur un fleuve ou un lac : les armées y prennent les barges. Pas d’emplacement non plus.', B.quai, (x) => `<div class="row">${where(x.s, ` · ${esc(g.riverOf(x.s.index))}`)}<button class="mini" data-act="build" data-i="${x.s.index}" data-cat="quai">Bâtir · ${n0(x.o.cost)}</button></div>`) + part('mur', 'Enceintes', 'Pour les lieux qui ont déjà une défense. Pas d’emplacement non plus.', B.mur, line) + part('pont', 'Ponts à fortifier', 'Un pont ne reçoit que des défenses.', B.pont, line)
      + part('mon', 'Monuments', 'Villes de niveau 4 ou plus, un seul grand chantier à la fois. Contentement +15 sur place, +2 partout.', B.mon, (x) => `<div class="row">${where(x.s, ` · ${esc(g.monumentName(x.s))}`)}<button class="mini" data-act="monument" data-i="${x.s.index}">${n0(x.o.cost)}</button></div>`)
      + part('col', 'Colonies militaires', 'En terre hostile : +1 emplacement, 15 or par mois.', B.col, (x) => `<div class="row">${where(x.s)}<button class="mini" data-act="colony" data-i="${x.s.index}">Fonder · ${n0(x.o.cost)}</button></div>`)
      + part('pal', 'Palais', 'Un chantier à la fois, dans la capitale.', B.pal, (x) => `<div class="row"><span class="grow"><b>${esc(g.palNom(x.k))}</b><br><small class="fx nx">${esc(PALACE[x.k].text((P.palace?.[x.k] || 0) + 1))}</small></span><button class="mini" data-act="palace" data-k="${x.k}">${n0(x.o.cost)}</button></div>`)
      + (B.stuck.length ? `<details class="eco"><summary><b>Emplacements bloqués</b> <small class="muted">${B.stuck.length} lieux</small></summary><p class="muted small">Il y a de la place, mais rien n’est possible pour l’instant.</p>${B.stuck.slice(0, 40).map((x) => `<div class="row">${where(x.s)}<small class="why">${esc([...new Set(x.L.map((o) => `${CATS[o.cat].name} : ${o.why[0].toLowerCase()}${o.why.slice(1)}`))].join(' · '))}</small></div>`).join('')}</details>` : '')
      + (B.total ? '' : '<p class="muted">Rien à bâtir pour l’instant.</p>');
  }

  /** Intrigue galante, en mode DEV : on engage une femme pour cette seule affaire. */
  lureHtml(t) {
    if (!window.__dev) return ''; const g = this.g, j = g.lureJob(t), face = (w) => { const a = galanteUrl(w.art, w.face), u = a || portraitUrl('p', w); return u ? `<img class="gal${a ? '' : ' nu'}" src="${u}" alt="">` : ''; }, dots = (n) => '●'.repeat(Math.round(n / 2)) + '○'.repeat(5 - Math.round(n / 2)), b0 = '<h4>Intrigue galante</h4>';
    if (j) return b0 + `<div class="card"><b>${esc(lureName(j.m, POLITIES[t].culture))}</b><div class="row"><span>${face(j.w)}</span><span class="grow"><b>${esc(j.w.name)}</b><br><small>À l’œuvre, encore ${j.left} mois · ${Math.round(100 * j.odds)} % de chances</small></span></div></div>`;
    // chacune connaît l'intrigue de sa culture : on les range par intrigue
    const L = g.lureList(t).map((w, i) => [w, i]), M = [...new Set(L.map(([w]) => w.m))];
    return b0 + '<p class="muted small">Chaque peuple de votre royaume a ses femmes d’intrigue, et chacune connaît l’affaire de sa culture. Celle qui vient de la même culture que la cible réussit mieux.</p>' + M.map((m) => {
      const D = LURES[m], mk = g.lureMark(t, m), who = mk?.name && m !== 'beaute' && g.knowsPerson(mk) ? ` Cible : ${esc(mk.name)}.` : '';
      return `<details class="eco" ${m === M[0] ? 'open' : ''}><summary><b>${esc(lureName(m, POLITIES[t].culture))}</b> <small class="muted">${L.filter(([w]) => w.m === m).length}</small></summary><div class="card lure"><small>${esc(D.pre)}</small><br><small class="pos">Réussite : ${esc(D.text)}.</small><small>${who}</small></div>` + L.filter(([w]) => w.m === m).map(([w, i]) => { const y = g.canLure(t, w); return `<div class="card"><div class="row"><span>${face(w)}</span><span class="grow"><b>${esc(w.name)}</b> <small>${w.age} ans · ${esc(g.cultName(w.c))}</small><small>${esc(w.kind)}, ${esc(w.job)}</small><small>Charme ${dots(w.charm)} · Sang-froid ${dots(w.calm)}</small>${w.tie ? '<small class="pos">Parle leur langue : +8 %</small>' : ''}</span></div><button data-act="lure" data-i="${i}" style="width:100%;min-height:44px" class="${y ? 'dis' : ''}" ${y ? `data-why="${esc(y)}"` : ''}>Engager · ${w.cost} or · ${Math.round(100 * g.lureOdds(t, w))} %</button></div>`; }).join('') + '</details>'; }).join('') + '<p class="muted small">Le charme fait réussir, le sang-froid évite le scandale. Engagée pour cette affaire seulement, elle repart ensuite. En cas d’échec : silence, chantage ou scandale (relation −15, réputation −4, motif de guerre contre vous).</p>';
  }
  // ---------- ambassadeur, sur la page d'un pays ----------
  agentsAt(t) {
    const g = this.g, me = g.player, a = g.ambassador(me, t); let b = '';
    if (g.seesInto(me, t)) { const f = [...g.forces.values()].filter((x) => x.owner === t), p = g.polities[t], w = p.camp && g.polities[p.camp.to]?.alive ? ` · prépare une campagne contre ${esc(g.polityName(p.camp.to))}` : ''; b += `<div class="card"><small class="fx"><b>Vu sur place</b> : trésor ${n0(p.gold)} or (${sgn(p.net)} par mois) · ${f.length} armée${f.length > 1 ? 's' : ''}, ${n0(f.reduce((s, x) => s + g.forceMen(x), 0))} hommes${w}</small></div>`; }
    if (g.atWar(me, t) || !g.hasEmb(me, t)) return b;
    const style = (x) => { const S = AMB[g.styleOf(x)], good = S.good.map((m) => MISSIONS[m].name.toLowerCase()).join(', '); return `<b>${S.name}</b> : ${S.text(g.envLv(x, g.styleOf(x) === 'intrigant'))}${good ? `<br>Doué pour : ${good}` : ''}`; };
    if (a) {
      const btn = ([m, M]) => { const c = g.canMission(a, m); return `<button data-act="mission" data-id="${a.id}" data-m="${m}" class="${c.ok ? '' : 'dis'}" ${c.ok ? '' : `data-why="${esc(c.reason)}"`}>${M.name} · ${M.cost} or<br><small>${M.text} · ${Math.round(100 * g.missionOdds(a, m))} %</small></button>`; }, all = Object.entries(MISSIONS);
      return b + this.pCard(a, `<button class="mini" data-act="recall" data-g="${a.id}">Rappeler</button>`, style(a) + (a.job ? `<br>${MISSIONS[a.job.m].name} : encore ${a.job.left} mois` : '')) + (a.job ? '' : `<div class="btns">${all.filter(([, M]) => M.open).map(btn).join('')}</div><details class="eco"><summary><b>Missions secrètes</b></summary><div class="btns">${all.filter(([, M]) => !M.open).map(btn).join('')}</div><p class="muted small">Démasqué, il est expulsé pour un an ou exécuté : relation −15, réputation −3, et ce pays gagne un motif de guerre.</p></details>`);
    }
    const L = g.idleOf(me).sort((x, y) => y.dip + y.intr - x.dip - x.intr).slice(0, 8);
    return b + `<details class="eco"><summary><b>Nommer un ambassadeur</b></summary>${L.map((x) => { const c = g.canPost(x, t); return this.pCard(x, c.ok ? `<button class="mini" data-act="envPost" data-id="${x.id}" data-q="${t}">Envoyer</button>` : `<small class="why">${esc(c.reason)}</small>`, style(x)); }).join('') || '<p class="muted small">Personne n’est libre à la cour.</p>'}<div class="btns"><button data-act="courTab" data-by="dip">Engager quelqu’un</button></div></details>`;
  }

  // ---------- royaume, travaux, monde, cour : même construction ----------
  vArbre(v) {
    const g = this.g, me = g.player, G = ARBRE[v].filter((x) => x[0] !== 'intrigue' || window.__dev); let cur = G.find((x) => x[3].some(([t]) => t === this.tab)); if (!cur) { cur = G[0]; this.tab = cur[0] === 'com' ? 'commerce' : cur[3][0][0]; }
    const last = (this._last ||= {}); last[cur[0]] = this.tab; (this._lastV ||= {})[v] = this.tab;
    const n = { guerres: v === 'monde' ? g.warGroups().length : 0, encours: v === 'travaux' ? (g.gcs || []).length : 0, royaumes: (g.demands || []).length, expe: g.expes().filter((x) => x.ev).length, confreries: g.confDemandes().length, fonder: v === 'travaux' && g.regle >= 2 ? g.eclsDe().filter((e) => e.C).length : 0 };
    const sub = `<div class="tabs grp">${G.map(([k, nom, ic, T]) => `<button data-act="tab" data-t="${last[k] || T[0][0]}" class="${k === cur[0] ? 'on' : ''}">${ic ? uiIcon(ic) : ''}${nom}${n[k] ? ` <i class="nb">${n[k]}</i>` : ''}</button>`).join('')}</div>${cur[3].length > 1 ? `<div class="tabs sub">${cur[3].map(([k, nom]) => `<button data-act="tab" data-t="${k}" class="${this.tab === k ? 'on' : ''}">${nom}</button>`).join('')}</div>` : ''}`;
    const t = this.tab, par = PARENT[t], fam = famOf(me), nu = ['apercu', 'gens', 'royaumes', 'guerres', 'encours', 'oeuvre', 'fonder', 'projets', 'faubourgs'].includes(t);
    return { title: { royaume: esc(POLITIES[me].name), travaux: 'Travaux', monde: 'Le monde', cour: `Cour · ${esc(POLITIES[me].short)}` }[v], sub, body: (nu ? '' : band([`t_${t}_${fam}`, `t_${t}`, ...(par ? [`t_${par}_${fam}`, `t_${par}`] : [])])) + this[TABF[t]]() };
  }
  tRoyaumes() { return this.vDiplo().body; }
  /** Les hasards de l'Histoire déjà arrivés dans cette partie, le plus récent d'abord. */
  tChronique() {
    const g = this.g, L = [...(g.histo || [])].reverse(), attend = new Set(g.asks.filter((a) => a.h != null).map((a) => a.h));
    return `<p class="muted small">${EVTS.length} événements et ${TOURNANTS.length} grands tournants tirés de l’histoire peuvent survenir. Chaque partie n’en retient qu’une partie, à des dates qui changent.</p>` + ((D) => (D.length ? `<h4>Ce qui dure chez vous</h4>${D.map((x) => `<div class="row link" data-act="goSite" data-i="${x.s}"><span class="grow"><b>${esc(x.t)}</b><small>${x.d}</small></span><small class="muted">encore ${x.m >= 24 ? `${Math.round(x.m / 12)} ans` : `${x.m} mois`}</small></div>`).join('')}<h4>Ce qui est arrivé</h4>` : ''))(g.histEnCours()) + (L.map((c) => { const E = evtDe(c.h), s = g.sites[c.s]; if (E && c.non) return `<div class="row"><span class="grow"><b class="muted">N’a pas eu lieu : ${esc(E.titre)}</b><small class="muted">${g.startYear + Math.floor(c.t / 12)} · ${esc(c.non)} · dans l’histoire : ${E.an}</small></span></div>`; return E && s ? `<div class="row link" data-act="goSite" data-i="${c.s}"><span class="grow"><b>${esc(E.titre)}</b>${typeof c.h === 'string' ? ' <small class="pos">grand tournant</small>' : ''}<small>${esc(E.texte)}</small><small class="muted">${g.startYear + Math.floor(c.t / 12)} · ${esc(s.name)} · dans l’histoire : ${E.an}${attend.has(c.h) ? ' · <span class="pos">attend votre réponse</span>' : ''}</small></span></div>` : ''; }).join('') || '<p class="muted">Rien encore : l’histoire commence.</p>');
  }
  /** Les guerres de ceux avec qui l'on s'entend : y entrer, d'un côté. qui : seulement celles de ce royaume. */
  rejoindreHtml(qui = null) {
    const g = this.g, nom = (q) => esc(POLITIES[q].short), L = g.guerresAmies().filter(([a, e, , v]) => (qui ? a === qui : v >= 1000 || (this.knowsPolity(a) && this.knowsPolity(e)))).slice(0, qui ? 6 : 8); if (!L.length) return '';
    return '<h4>Aider un ami en guerre</h4>' + L.map(([a, e, P]) => { const r = g.pair(g.player, a), f = P.force; return `<div class="card"><b>${nom(a)} contre ${nom(e)}</b><br><small class="muted">${r.alliance ? 'votre allié' : r.lord ? 'sous le même protectorat' : `relations ${Math.round(r.rel)}`}</small>${P.ok ? `<p class="small">Contre vous : ${P.foes.map(nom).join(', ')}. Avec vous : ${P.amis.map(nom).join(', ') || nom(a)}. <span class="${f > 1.2 ? 'pos' : f < 0.8 ? 'neg' : ''}">${f > 1.2 ? 'Votre camp serait le plus fort' : f < 0.8 ? 'Votre camp serait le plus faible' : 'Forces à peu près égales'}.</span>${P.treve ? ' <span class="neg">Vous rompez une trêve : réputation −15.</span>' : ''}</p><div class="btns"><button class="danger" data-act="rejoindre" data-a="${a}" data-e="${e}">Rejoindre la guerre<br><small>relations +20 avec ${nom(a)}</small></button></div>` : `<p class="small muted">${esc(P.reason)}</p>`}</div>`; }).join('');
  }
  tGuerres() { return (this.g.partageDu ? '<div class="card war"><b>Partage des conquêtes</b><p class="small">À régler avant la fin du tour. Sans réponse, vous gardez tout, et vos alliés s’en souviendront.</p><div class="btns"><button class="primary" data-act="ptOuvrir">Partager…</button></div></div>' : '') + this.exclusHtml() + this.congresHtml() + this.peaceOffers() + this.warsHtml() + this.captHtml() + this.rejoindreHtml() + this.medHtml(); }
  tDettes() { const c = this.g.concPay(); return this.loansHtml() + (c >= 0.5 ? `<div class="row link" data-act="tab" data-t="encours"><span>Concessions<br><small class="muted">part de vos gains marchands laissée aux confréries qui ont bâti pour vous</small></span><b class="neg">−${n0(c)} ›</b></div>` : ''); }
  tGrandes() { this.g.refreshNat(); return this.voiesHtml(); }
  /** Se comparer aux autres puissances. */
  tStats() {
    const g = this.g, me = g.player, K = { revenu: ['Revenu', 'or par mois'], commerce: ['Commerce', 'or par mois : routes, péages, comptoirs'], habitants: ['Habitants', 'population'], soldats: ['Militaires', 'soldats'], navires: ['Flotte', 'navires'], lieux: ['Lieux', 'villes et places'] };
    const k = K[this.statK] ? this.statK : 'revenu', L = g.comparaison().sort((a, b) => b[k] - a[k]), rang = L.findIndex((e) => e.id === me), max = L[0]?.[k] || 1;
    const vus = L.slice(0, 8); if (rang >= 8) vus.push(L[rang]);
    const who = this.filmWho ?? me;
    return `<div class="btns"><button class="primary" data-act="film">Revoir l’extension en accéléré</button></div><div class="row"><span>Mettre en avant</span><select data-chg="filmWho"><option value="">Toutes les puissances</option>${g.comparaison().sort((a, b) => b.lieux - a.lieux).map((e) => `<option value="${e.id}" ${who === e.id ? 'selected' : ''}>${esc(g.polityName(e.id))}</option>`).join('')}</select></div>
      <h4>Se comparer</h4><div class="btns">${Object.entries(K).map(([q, [n]]) => `<button data-act="statK" data-k="${q}" class="${q === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="small">${rang >= 0 ? `Vous êtes <b>${rang + 1}${rang ? 'e' : 'er'}</b> sur ${L.length}` : ''} <span class="muted">· ${K[k][1]}</span></p>
      ${vus.map((e) => `<div class="stat-l${e.id === me ? ' moi' : ''}"><div class="row"><span>${L.indexOf(e) + 1}. ${esc(g.polityName(e.id))}</span><b>${n0(e[k])}</b></div><div class="stat-b"><i style="width:${Math.max(1, Math.round(100 * e[k] / max))}%;background:hsl(${POLITIES[e.id].hsl[0]} ${POLITIES[e.id].hsl[1]}% ${POLITIES[e.id].hsl[2]}%)"></i></div></div>`).join('')}`;
  }
  tLieux() {
    const g = this.g; let list = g.sites.filter((s) => s.owner === g.player && (this.filter === 'forts' ? s.ft : s.kind !== 'pont') && !g.cachee(s));
    const f = this.filter;
    if (f === 'villes') list = list.filter((s) => s.kind === 'ville'); else if (f === 'ruraux') list = list.filter((s) => s.kind !== 'ville');
    else if (f === 'alerte') list = list.filter((s) => s.content < 40 || s.foodNet < 0 || s.siege);
    else if (f === 'libre') list = list.filter((s) => g.openSlots(s) > 0);
    else if (f === 'occ') list = list.filter((s) => g.occupe(s));
    if (this.provF != null) list = list.filter((s) => s.region === this.provF);
    const sorts = { pros: (a, b) => g.cityPros(b) * !!b.qs - g.cityPros(a) * !!a.qs, gold: (a, b) => g.siteNet(b) - g.siteNet(a), tier: (a, b) => a.tier - b.tier || a.name.localeCompare(b.name), pop: (a, b) => b.pop - a.pop, content: (a, b) => a.content - b.content, tech: (a, b) => b.tech - a.tech };
    list.sort(sorts[this.sortBy]); this._list = list.map((s) => s.index); const provs = g.provStats(g.player).map((e) => [e.r, g.regions[e.r].name]).sort((a, b) => a[1].localeCompare(b[1]));
    const opt = (o, cur) => Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${v}</option>`).join('');
    let b = `<div class="bar"><select data-chg="filter">${opt({ all: 'Tous', villes: 'Villes', ruraux: 'Ruraux', alerte: 'À surveiller', libre: 'Emplacement libre', forts: 'Forts et fortins', occ: 'Territoires occupés' }, f)}</select>
      <select data-chg="sort">${opt({ tier: 'Importance', pop: 'Population', content: 'Contentement', tech: 'Technologie', pros: 'Prospérité', gold: 'Or rapporté' }, this.sortBy)}</select>
      <select data-chg="provF"><option value="">Toutes les provinces</option>${provs.map(([r, n]) => `<option value="${r}" ${this.provF === r ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
      <button class="mini" data-act="selAll">Tout</button><button class="mini" data-act="multiOff">Aucun</button><button class="mini" data-act="multiMode">Sur la carte</button></div>
      <div class="muted small">${list.length} lieux · « Tout » coche les lieux de cette liste ; touchez ensuite « Actions… » en bas.</div>`;
    const ligne = (s) => `<div class="row site"><label><input type="checkbox" data-act="pick" data-i="${s.index}" ${this.multi.has(s.index) ? 'checked' : ''}></label>
      <span class="grow" data-act="goSite" data-i="${s.index}"><b>${esc(s.name)}</b><small>${n0(s.pop)} h · ${sgn(g.siteNet(s))} or · cont. ${Math.round(s.content)}${s.qs ? ` · prosp. ${Math.round(g.cityPros(s))}` : ''} · tech ${s.tech} · ${s.ft ? `défense ${s.lv.def}, enceinte ${s.wall}` : `${g.freeSlots(s)} libre`}${s.res ? ' · ' + RESOURCES[s.res].name : ''}</small></span>
      <span class="${s.foodNet < 0 ? 'neg' : 'pos'}">${sgn(s.foodNet)}</span></div>`;
    b += this.provF != null || f !== 'all' ? list.slice(0, 250).map(ligne).join('') : this.parProvince('lx', list, { ligne, region: (s) => s.region, urgent: (s) => s.content < 40 || s.foodNet < 0 || s.siege, info: (X) => `${X.length} · ${sgn(X.reduce((a, s) => a + g.siteNet(s), 0))} or` });
    return b;
  }
  /** Regroupe les améliorations possibles par catégorie et niveau actuel. */
  tChantiers() {
    const g = this.g; const me = g.player; let b = '';
    const groups = [];
    // les bâtiments d’abord ; défenses et enceintes en bas, un groupe par rang de ville, citadelles en tête
    const DEF = (c) => c === 'def' || c === 'wall', passes = [...CAT_ORDER.filter((c) => !DEF(c)).map((c) => [c, null]), ['quai', null], ['relais', null], ...['cit', 'bast', 'fort', 'ft', '', 'pont', 'nu'].flatMap((r) => ['def', 'wall'].map((c) => [c, r]))];
    for (const [cat, rang] of passes) {
      for (let lv = 0; lv < (cat === 'wall' || cat === 'relais' || cat === 'quai' ? 3 : 5); lv++) {
        const items = [];
        for (const s of g.sites) {
          if (s.owner !== me || (s.kind === 'pont' && !['def', 'wall', 'relais', 'quai'].includes(cat)) || (rang !== null && classeDef(s) !== rang)) continue;
          if (g.lvOf(s, cat) !== lv) continue;
          const c = g.canBuild(s.index, cat, lv + 1, me);
          if (c.ok) items.push({ s, c });
        }
        if (items.length) groups.push({ cat, lv, items, rang });
      }
    }
    if (!groups.length) b += '<p class="muted">Aucune amélioration possible pour le moment.</p>';
    // des forts qu'on ne peut pas encore renforcer : on dit pourquoi, au lieu de les taire
    const forts = g.sites.filter((s) => s.ft && s.owner === me), bloque = groups.some((x) => x.rang === 'ft') || !forts.length ? '' : ((W) => `<h4>Défenses · forts et fortins</h4><p class="small muted">${pl(forts.length, 'fort')}. Pas encore d’amélioration possible : ${esc([...new Set(W)].slice(0, 3).join(' ; ').replace(/^./, (c) => c.toLowerCase()))}.</p>`)(forts.flatMap((s) => [['def', 5], ['wall', 3]].filter(([c, m]) => g.lvOf(s, c) < m).map(([c]) => g.canBuild(s.index, c, g.lvOf(s, c) + 1, me).reason)).filter(Boolean));
    let last;
    for (const gr of groups) {
      const key = `${gr.cat}${gr.lv}${gr.rang === null ? '' : `@${gr.rang}`}`;
      if (gr.rang !== null && gr.rang !== last) b += `<h4>Défenses · ${{ cit: 'citadelles', bast: 'bastions navals', fort: 'places fortes', ft: 'forts et fortins', pont: 'ponts', '': 'villes ordinaires', nu: 'villes sans défense' }[(last = gr.rang)]}</h4>`;
      const n = cl(this.chSlider[key] ?? gr.items.length, 1, gr.items.length);
      const sorted = [...gr.items].sort((a, c) => a.s.tier - c.s.tier);
      const total = sorted.slice(0, n).reduce((a, x) => a + x.c.cost, 0);
      const label = gr.cat === 'quai' ? ['Embarcadères', 'Halage (embarcadères II)', 'Grand halage (embarcadères III)'][gr.lv] : gr.cat === 'relais' ? (gr.lv ? `Relais d’étape niveau ${gr.lv}` : 'Premiers relais d’étape') : gr.cat === 'wall' ? (gr.lv ? `Enceintes niveau ${gr.lv}` : 'Premières enceintes') : gr.cat === 'res' ? `Exploitations niveau ${gr.lv}` : lv0(gr.lv, CATS[gr.cat].name);
      b += `<div class="chant"><div class="ch-h"><span>${catIcon(gr.cat, POLITIES[me].culture)} <b>${label}</b> : ${gr.items.length} lieux</span><button class="mini" data-act="upAll" data-k="${key}">Tout améliorer</button></div>
        <div class="ch-s"><input type="range" min="1" max="${gr.items.length}" value="${n}" data-inp="chs" data-k="${key}"><span>${n} lieux · ${n0(total)} or</span></div><small class="fx nx gain">${esc(this.gainText(sorted.slice(0, n), gr.cat, gr.lv))}</small></div>`;
    }
    return b + bloque;
  }
  tForces() {
    const g = this.g; const land = [...g.forces.values()].filter((f) => f.owner === g.player && !g.isFleet(f) && !g.isRenfort(f));
    const U = g.mergeGroups().filter((L) => !g.isFleet(L[0]) && !L.some((f) => g.isRenfort(f))).map((L) => this.uniteBtn(L)).join('');
    const gather = land.length || g.sites.some((s) => s.owner === g.player && s.garrison.length) ? '<div class="btns"><button data-act="rallyOpen">Rassembler les troupes…</button><button data-act="provMap">Carte des provinces</button></div>' : '';
    const mc = g.mercIds(), merc = mc.length ? `<div class="btns"><button data-act="demob" data-merc="1">Démobiliser les mercenaires · −${n0(g.upkeepOf(mc))} or/mois</button></div>` : '';
    return musterHtml(this) + formingAll(this) + gather + (land.length ? retourHtml(this) : '') + merc + groupsHtml(this) + this.massArmyHtml() + (U ? `<div class="btns col ords">${U}</div>` : '') + (land.length ? `<h4>Armées <small class="muted">${land.length}</small></h4>${this.genAllBtn()}${land.map((f) => this.forceRow(f)).join('')}` : '<p class="muted">Aucune armée en campagne.</p>') + this.renfortsHtml();
  }
  genAllBtn() {
    const g = this.g, L = g.headless(), ac = this.accordHtml(); if (!L.length) return ac;
    const libres = g.idleOf(g.player).length, ici = L.filter((f) => f.at != null).length, n = Math.min(ici, libres);
    return `<div class="btns"><button data-act="genAll" class="${n ? 'primary' : 'dis'}" ${n ? '' : `data-why="${libres ? 'Ces armées sont en route : nommez-les à leur arrivée' : 'Personne de libre à la cour'}"`}>Nommer des généraux partout<br><small>${L.length} armée${L.length > 1 ? 's' : ''} sans général · ${libres} personne${libres > 1 ? 's' : ''} libre${libres > 1 ? 's' : ''} à la cour</small></button></div>` + ac;
  }
  /** Les renforts en route, à part des armées, avec les mois qui restent. */
  renfortsHtml() {
    const g = this.g, R = g.renforts(); if (!R.L.length) return '';
    const mois = (m) => `${m} mois`, quoi = (e) => (e.ships ? pl(e.ships, 'navire') : [...new Set(g.forceUnits(e.f).map((u) => CLASS_NAMES[u.cls]))].join(', '));
    return `<h4>Renforts en route <small class="muted">${R.L.length}</small></h4><p class="small">${[R.men ? `${n0(R.men)} hommes` : '', R.ships ? pl(R.ships, 'navire') : ''].filter(Boolean).join(' et ')} · tous arrivés dans <b>${mois(R.months)}</b> environ.</p>` + R.L.map((e) => `<div class="row link" data-act="openForce" data-f="${e.f.id}"><span class="grow"><b>Vers ${esc(e.dest.name)}</b><br><small class="muted">${esc(quoi(e))}${e.men ? ` · ${n0(e.men)} h` : ''}${e.f.haste ? ' · marche forcée' : ''}</small></span><b>${mois(e.m)}</b></div>`).join('');
  }
  /** Le rang d'une ville : ce qu'on y laisse, et qui passe en premier aux fortifications. */
  rangHtml(s) {
    const g = this.g, r = s.rang || '', want = g.wanted(s), B = [['', 'Ordinaire'], ...Object.entries(RANGS).filter(([k]) => k !== 'bast' || s.coastal).map(([k, v]) => [k, v.name])];
    const libre = g.claimable(s);
    let b = `${libre ? '<p class="small">Ce lieu n’a pas de maître. Choisissez <b>Place forte</b> ou <b>Citadelle</b> pour l’occuper.</p>' : ''}<div class="seg">${B.map(([k, n]) => `<button data-act="rang" data-i="${s.index}" data-v="${k}" class="${r === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    b += `<p class="muted small">${r ? RANGS[r].text[0].toUpperCase() + RANGS[r].text.slice(1) + '.' : 'Les troupes y restent, sans priorité.'}</p>`;
    if (r && r !== 'nu') b += `<div class="row"><span>Hommes à y tenir<br><small class="muted">présents ${n0(g.menAt(s))}${g.menTo(s) ? ` · en route ${n0(g.menTo(s))}` : ''}</small></span>${this.wheel('veut', s.index, want, 100000, 1000)}</div>`;
    if (r && r !== 'nu' && s.lv.port) b += `<div class="row"><span>Navires à y tenir<br><small class="muted">au port ${g.shipsIn(s)}${g.shipsTo(s) ? ` · en route ${g.shipsTo(s)}` : ''}</small></span>${this.wheel('veutNav', s.index, g.wantedNav(s), 20, 1)}</div>`;
    if (r === 'cit' || r === 'bast') b += this.cdtCard(s);
    b += this.campBtn([s], s.depot, 'camp', s.index);
    if (r && r !== 'nu') b += `<div class="btns"><button data-act="sameRank" data-i="${s.index}">Appliquer à toutes : ${RANGS[r].name.toLowerCase()}</button><button data-act="quotas">Tableau des quotas</button></div>`;
    return b;
  }
  /** Sur la carte stratégique : les couleurs des nations, ou l'état de nos relations. */
  stratBar() {
    let el = $('stratbar');
    if (this.overlay?.layer !== 'strategique' || this.view) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.id = 'stratbar'; document.body.appendChild(el); }
    el.hidden = false; const d = !!this.overlay.diplo, key = `${d}`;
    if (el.dataset.k === key) return; el.dataset.k = key;
    el.innerHTML = `<div class="seg"><button data-act="strat" data-v="" class="${d ? '' : 'on'}">Nations</button><button data-act="strat" data-v="1" class="${d ? 'on' : ''}">Diplomatie</button></div>` + (d ? `<div class="leg">${Object.values(STATUTS).map((x) => `<span><i style="background:rgb(${x.rgb})"></i>${x.name}</span>`).join('')}</div>` : '') + '<div class="btns"><button data-act="rangOpen">Classer plusieurs villes…</button></div>';
  }
  /** Gestion des citadelles : commandant, gouverneur, troupes, expérience, politique. */
  vCits() {
    const g = this.g, L = g.citadels(), back = '<button class="mini" data-act="back">‹ Armées</button>', pct = (v) => Math.round(v * 100);
    if (!L.length) return { title: 'Citadelles', sub: back, body: '<p class="muted">Aucune citadelle. Sur la carte stratégique, touchez une ville puis « Citadelle » ou « Bastion naval ».</p>' };
    const men = L.reduce((a, c) => a + c.men, 0), want = L.reduce((a, c) => a + c.want, 0), way = L.reduce((a, c) => a + c.way, 0);
    let b = `<div class="stats"><div><i>Hommes</i><b>${n0(men)}</b></div><div><i>Voulus</i><b>${n0(want)}</b></div><div><i>En route</i><b>${n0(way)}</b></div></div>`;
    b += `<p class="small muted">La même politique partout :</p><div class="seg">${Object.entries(VIES).map(([k, v]) => `<button data-act="vieAll" data-v="${k}" class="${L.every((c) => c.vie === k) ? 'on' : ''}">${v.name}</button>`).join('')}</div>`;
    const opt = (O, v) => O.map(([k, n]) => `<option value="${k}" ${k === (v || '') ? 'selected' : ''}>${n}</option>`).join('');
    const T = L.map((c) => g.travaux(c.s)), nb = (f) => T.filter(f).length;
    b += `<div class="row"><span>« Travail » seulement</span><select data-chg="travFiltre">${opt([['', 'partout'], ['def', `défenses à bâtir (${nb((w) => w.def)})`], ['red', `redoutes à élever (${nb((w) => w.red)})`], ['both', `l’un ou l’autre (${nb((w) => w.def || w.red)})`]], this.travFiltre)}</select></div>`;
    if (this.travFiltre) b += `<div class="row"><span>Les autres citadelles</span><select data-chg="travAutres">${opt([['drill', 'Entraînement'], ['def', 'Défense'], ['', 'Ne pas changer']], this.travAutres ?? 'drill')}</select></div><p class="small muted">Choisissez, puis touchez « Travail » ci-dessus ou dans une région.</p>`;
    if (L.some((c) => !c.cdt)) b += '<div class="btns"><button data-act="cdtFill">Nommer les commandants manquants</button></div>';
    const carte = (c) => {
      const s = c.s, gov = g.govOf(g.player, s.region), lvl = GRADES.map((n, i) => (c.grades[i] ? `${c.grades[i]} ${n}` : '')).filter(Boolean).join(' · ');
      const arms = Object.entries(c.arms).map(([k, v]) => `${CLASS_NAMES[k].toLowerCase()} ${n0(v)}`).join(' · ');
      return `<div class="card"><div class="row link" data-act="rangOne" data-i="${s.index}"><span class="grow"><b>${esc(s.name)}</b><br><small class="muted">${s.rang === 'bast' ? '⚓ Bastion naval · ' : ''}${esc(g.regions[s.region]?.name || '')}</small></span><b class="${c.men >= c.want ? 'pos' : 'neg'}">${n0(c.men)} / ${n0(c.want)}</b></div>
        <p class="small">${arms || 'Aucune troupe'}${c.ships ? ` · ${pl(c.ships, 'navire')}` : ''}${c.way ? ` · ${n0(c.way)} en route` : ''}${c.levy ? ` · ${n0(c.levy)} en levée` : ''}<br><span class="muted">Expérience : ${lvl || '—'}</span><br><span class="muted">Défense +${pct(c.def)} % · entretien ${n0(c.up)} or/mois · gouverneur : ${gov ? esc(gov.name) : 'aucun'}</span></p>
        ${this.cdtCard(s)}</div>`;
    };
    const R = g.citRegions();
    b += `<h4>${pl(R.length, 'région')}</h4><p class="small muted">Les citadelles reliées par terre, à travers vos terres, forment une région.</p>`;
    b += R.map((r) => {
      const C = L.filter((c) => r.cits.includes(c.s.index)), m = C.reduce((a, c) => a + c.men, 0), w = C.reduce((a, c) => a + c.want, 0);
      return `<details class="eco" ${R.length === 1 ? 'open' : ''}><summary><b>Région de ${esc(r.name)}</b> <small class="${m >= w ? 'pos' : 'neg'}">${n0(m)} / ${n0(w)}</small> <small class="muted">${pl(C.length, 'citadelle')}</small></summary>
        <div class="seg">${Object.entries(VIES).map(([k, v]) => `<button data-act="vieReg" data-v="${k}" data-r="${r.key}" class="${C.every((c) => c.vie === k) ? 'on' : ''}">${v.name}</button>`).join('')}</div>
        <div class="btns"><button data-act="regShare" data-r="${r.key}">Combler les quotas</button><button data-act="regRecruit" data-r="${r.key}">Recruter ce qui manque</button>${C.some((c) => !c.cdt) ? `<button data-act="regCdt" data-r="${r.key}">Nommer les commandants</button>` : ''}</div>
        ${C.map(carte).join('')}</details>`;
    }).join('');
    return { title: `Citadelles (${L.length})`, sub: back, body: b };
  }
  /** Le chantier gratuit de la garnison au travail. */
  workText(s) { const w = this.g.nextWork(s); return w ? `Chantier sans frais : ${w.cat === 'redoute' ? `redoute ${w.lv} sur ${this.g.redoutesVoulues(s)}` : `${w.cat === 'wall' ? 'remparts' : 'défenses'} niveau ${w.lv}`}, ${w.months ? `encore ${w.months} mois` : 'en attente de soldats'}.` : 'Plus rien à fortifier ici (ou technologie insuffisante).'; }
  /** Le commandant de la citadelle et la vie de sa garnison. */
  cdtCard(s) {
    const g = this.g, x = g.cdtOf(s), vie = s.vie || 'drill', L = g.idleOf(g.player, VIES[vie].talent), pct = (v) => Math.round(v * 100);
    const note = (y) => `${esc(y.name)} (guerre ${Math.round(g.talent(y, 'war'))}, gestion ${Math.round(g.talent(y, 'gov'))})`;
    let h = `<h4>Commandant ${s.rang === 'bast' ? 'du bastion' : 'de la citadelle'}</h4><div class="row"><select style="width:100%;max-width:none;flex:1" data-chg="cdt" data-i="${s.index}"><option value="">— aucun commandant —</option>${x ? `<option value="${x.id}" selected>${note(x)}</option>` : ''}${L.map((y) => `<option value="${y.id}">${note(y)}</option>`).join('')}</select></div>`;
    if (!x) return h + `<p class="muted small">${L.length ? 'Choisissez une personne de votre cour pour tenir la place.' : 'Personne n’est libre.'}</p><div class="btns"><button data-act="recruitCourt">Engager quelqu’un ›</button></div>`;
    const e = g.cdtEffect(s), fait = vie === 'drill' ? 'Les unités de la garnison gagnent de l’expérience chaque mois.' : vie === 'def' ? `Bonus défensif préparé : +${pct(s.prep || 0)} % (gagne ${(e.prep * 100).toFixed(1).replace('.', ',')} % par mois, 50 % au plus).` : `Entretien de la garnison −${pct(e.up)} %, production du lieu +${pct(e.prod)} %. ${this.workText(s)}`;
    if (s.redoutes) h += `<div class="row"><span>Redoutes <small class="muted">(20 au plus)</small><br><small class="muted">+${n0(s.redoutes * 5000)} places de garnison · défense +${pct(0.05 * Math.min(6, s.redoutes))} %</small></span><b>${s.redoutes}</b></div>`;
    return h + `<div class="seg">${Object.entries(VIES).map(([k, v]) => `<button data-act="vie" data-i="${s.index}" data-v="${k}" class="${k === vie ? 'on' : ''}">${v.name}</button>`).join('')}</div><p class="muted small">${fait}${vie !== 'def' && s.prep > 0.005 ? ` Les défenses préparées (+${pct(s.prep)} %) se dégradent peu à peu.` : ''}</p>`;
  }
  campBtn(list, on, act, i = '') { return `<div class="btns col"><button data-act="${act}" data-i="${i}" data-v="${on ? '' : '1'}" class="${on ? 'on' : ''}">${on ? '⚑ Camp de réserve (toucher pour retirer)' : '⚑ En faire un camp de réserve'}<br><small>les surplus viennent s’y poster, prêts à compléter les places</small></button></div>`; }
  /** Une roulette (sur iPhone) : une liste de nombres que l'on fait défiler. */
  wheel(chg, i, v, max, step) {
    let o = v == null ? '<option value="" selected>variable</option>' : '';
    for (let n = 0; n <= max; n += step) o += `<option value="${n}" ${n === v ? 'selected' : ''}>${n0(n)}</option>`;
    return `<select class="roue" data-chg="${chg}" data-i="${i}">${o}</select>`;
  }
  /** Le tableau des quotas : ce qui manque à chaque place, et les trois manières d'y remédier. */
  vQuotas() {
    const g = this.g, Q = g.quotas(), P = g.recruitPlan(), C = Q.rows.filter((r) => r.s.rang === 'cit');
    if (!Q.rows.length && !g.camps().length) return { title: 'Places et quotas', sub: '', body: this.murailles() + '<p class="muted">Aucune citadelle, place forte ni bastion. Passez la carte en vue stratégique et touchez une ville pour lui donner un rang.</p>' };
    const row = (r) => `<div class="row link" data-act="rangOne" data-i="${r.s.index}"><span class="grow"><b>${esc(r.s.name)}</b> <small class="muted">${RANGS[r.s.rang].name.toLowerCase()}${g.cdtOf(r.s) ? ` · ${esc(g.cdtOf(r.s).name)}, ${VIES[r.s.vie || 'drill'].name.toLowerCase()}` : ''}</small><br><small class="muted">${n0(r.here)} sur ${n0(r.want)} h${r.way ? ` · ${n0(r.way)} en route` : ''}${r.levy ? ` · ${n0(r.levy)} en levée` : ''}${r.navWant ? ` · navires ${r.navHere}/${r.navWant}${r.navWay + r.navLevy ? ` (+${r.navWay + r.navLevy})` : ''}` : ''}</small></span><span class="${r.lack || r.navLack ? 'neg' : 'pos'}">${r.lack || r.navLack ? `−${[r.lack ? n0(r.lack) + ' h' : '', r.navLack ? r.navLack + ' nav.' : ''].filter(Boolean).join(' · ')}` : '✓'}</span></div>`;
    const some = Q.spare > 0 || Q.ships > 0, missing = Q.lack > 0 || Q.navLack > 0, enough = Q.spare >= Q.lack && Q.ships >= Q.navLack;
    let b = this.armeeHtml() + `<div class="stats"><div><i>Voulus</i><b>${n0(Q.want)}</b></div><div><i>En place ou en route</i><b>${n0(Q.have)}</b></div><div><i>Manquent</i><b class="${Q.lack ? 'neg' : 'pos'}">${n0(Q.lack)}</b></div></div>`;
    b += `<p class="small">Disponibles ailleurs : <b>${n0(Q.spare)}</b> hommes${Q.ships ? ` et <b>${pl(Q.ships, 'navire')}</b>` : ''}.</p>`;
    if (missing && some) b += `<div class="btns col"><button class="primary" data-act="share">${enough ? 'Combler les quotas' : 'Répartir les troupes disponibles'}</button></div>`;
    if (P.L.length) b += `<div class="btns col"><button class="${this.me().gold < P.cost ? '' : 'primary'}" data-act="recruitLack">Recruter ce qui manque<br><small>${n0(P.men)} hommes${P.ships ? ` · ${pl(P.ships, 'navire')}` : ''} · ${n0(P.cost)} or</small></button></div>`;
    else if (missing && !some) b += '<p class="muted small">Impossible de recruter maintenant : plus d’hommes à lever ou bâtiments insuffisants.</p>';
    if (some) {
      const K = g.camps(), O = [...K, ...[...C, ...Q.rows.filter((r) => r.s.rang !== 'cit')].map((r) => r.s).filter((s) => !s.depot)];
      b += `<div class="row"><span>Envoyer le surplus vers</span><select id="surplusTo"><option value="">${K.length ? 'les camps de réserve' : C.length ? 'les citadelles' : 'choisir'}</option>${K.length && C.length ? '<option value="cit">les citadelles</option>' : ''}${O.map((s) => `<option value="${s.index}">${s.depot ? '⚑ ' : ''}${esc(s.name)}</option>`).join('')}</select></div><div class="btns col"><button data-act="pushSpare">Envoyer le surplus</button></div>`;
    }
    const camps = g.camps().map((s) => `<div class="row link" data-act="rangOne" data-i="${s.index}"><span class="grow"><b>⚑ ${esc(s.name)}</b><br><small class="muted">${n0(Math.max(0, g.menAt(s) - (g.wanted(s) || 0)))} hommes en réserve${g.menTo(s) ? ` · ${n0(g.menTo(s))} en route` : ''}</small></span><span>›</span></div>`).join('');
    if (Q.rows.some((r) => r.s.rang === 'cit' && !g.cdtOf(r.s))) b += '<div class="btns"><button data-act="cdtFill">Nommer un commandant dans chaque citadelle</button></div>';
    b += `<div class="row"><label class="chk"><input type="checkbox" data-chg="autoNu" ${this.me().noAuto ? '' : 'checked'}> Départs automatiques des villes « sans défense »</label></div><p class="muted small">C’est le seul mouvement qui part tout seul. Tout le reste attend un ordre de votre part.</p>`;
    b += this.murailles() + '<h4>Vos places</h4>' + this.parProvince('pl', Q.rows, { ligne: row, region: (r) => r.s.region, urgent: (r) => r.s.siege || r.lack > 0.5 * r.want, info: (X) => `${X.length} · ${n0(X.reduce((a, r) => a + r.here, 0))} h`, titre: 'Les plus dégarnies' }) + '<h4>Camps de réserve</h4>' + (camps || '<p class="muted small">Aucun. Sur la carte stratégique, touchez une ville puis « En faire un camp de réserve » : les surplus iront s’y poster.</p>');
    return { title: 'Places et quotas', sub: '<button class="mini" data-act="back">‹ Armées</button>', body: b };
  }
  /** La course : un seul ordre, depuis une flotte ou depuis des navires à quai. */
  corsHtml(src) {
    const g = this.g, me = g.player, f = src.f ? g.forces.get(src.f) : null, key = f ? 'f:' + f.id : 's:' + src.i;
    if (f && (f.task === 'crs' || f.auto?.k === 'course')) { const q = f.auto?.k === 'course' ? f.auto.to : null; return `<div class="card"><div class="row"><span class="grow"><b class="neg">En corsaire${q ? ` contre ${esc(g.polityName(q))}` : ''}</b><br><small class="fx">${f.auto?.rest ? 'Rentre se refaire, puis repartira.' : f.route.length ? 'En route vers ses marchands.' : 'Guette les marchands qui passent.'}${f.auto?.pirate ? ' En paix, c’est de la piraterie.' : ''}</small></span><button class="mini bad" data-act="corsStop" data-f="${f.id}">Rappeler</button></div></div>`; }
    if (this.corsPick !== key) return `<div class="btns"><button class="primary" data-act="corsOpen" data-k="${key}">☠ Lancer en corsaire</button></div>`;
    const s = f ? g.forceSite(f) : g.sites[src.i], T = g.corsairTargets(me).slice(0, 6), data = `data-act="corsGo" data-k="${key}"`;
    const row = (to, name, sub, cls = '') => `<div class="row"><span class="grow"><b>${esc(name)}</b><br><small class="${cls || 'muted'}">${sub}</small></span><button class="mini" ${data} data-to="${to}">Partir</button></div>`;
    return `<div class="card"><div class="row"><b>Où frapper ?</b><button class="mini" data-act="corsOpen" data-k="">Fermer</button></div>`
      + row('', `Ici, au large ${deLieu(s.name)}`, 'tous les marchands étrangers qui passent')
      + T.map((t) => row(t.q, g.polityName(t.q), `${n0(t.v)} or de marchandises en mer · ${t.war ? 'en guerre' : 'en paix : piraterie'}`, t.war ? 'pos' : 'neg')).join('')
      + (T.length ? '' : '<p class="muted small">Aucun royaume n’a de marchands en mer pour l’instant.</p>')
      + '<p class="muted small">En guerre, les prises sont bonnes. En paix, elles sont rares, et les relations et votre réputation en souffrent.</p></div>';
  }
  corsAllHtml(fleets, ports) {
    const g = this.g, out = fleets.filter((f) => f.task === 'crs' || f.auto?.k === 'course'), free = fleets.filter((f) => !out.includes(f));
    const row = (src, name, sub) => `<p class="small"><b>${esc(name)}</b> <span class="muted">${sub}</span></p>` + this.corsHtml(src);
    return `<details class="eco" ${out.length || this.corsPick ? 'open' : ''}><summary><b>☠ Corsaires</b> <small class="muted">${out.length ? pl(out.length, 'flotte') + ' en course' : 'piller les marchands'}</small></summary>`
      + out.map((f) => row({ f: f.id }, f.name, pl(g.shipsOf(f), 'navire'))).join('')
      + free.map((f) => row({ f: f.id }, f.name, pl(g.shipsOf(f), 'navire'))).join('')
      + ports.map((e) => row({ i: e.s.index }, e.s.name, `${pl(e.L.length, 'navire')} à quai`)).join('') + '</details>';
  }
  /** La marine, tout au même endroit : les flottes, puis les navires à quai, port par port. */
  tMarine() {
    const g = this.g, fleets = [...g.forces.values()].filter((f) => f.owner === g.player && g.isFleet(f));
    const ports = g.sites.filter((s) => s.owner === g.player && s.garrison.length).map((s) => ({ s, L: g.garrisonUnits(s).filter((u) => u.cls === 'ship') })).filter((e) => e.L.length).sort((a, b) => b.L.length - a.L.length);
    const total = fleets.reduce((a, f) => a + g.shipsOf(f), 0) + ports.reduce((a, e) => a + e.L.length, 0);
    if (!total) return '<p class="muted">Aucun navire. On en construit dans une ville côtière, onglet Armée.</p>';
    const kinds = (L) => Object.entries(L.reduce((o, u) => ((o[u.nav] = (o[u.nav] || 0) + 1), o), {})).map(([k, n]) => `${NAVS[k]?.name || 'Navire'} ${n}`).join(' · ');
    const U = g.mergeGroups().filter((L) => g.isFleet(L[0])).map((L) => this.uniteBtn(L)).join('');
    return `<p class="small">${pl(total, 'navire')} en tout.</p><div class="btns"><button data-act="rallyOpen" data-fleet="1">Rassembler les navires…</button></div>` + this.corsAllHtml(fleets, ports) + (U ? `<div class="btns col ords">${U}</div>` : '')
      + (fleets.length ? `<h4>Flottes <small class="muted">${fleets.length}</small></h4>${fleets.map((f) => this.forceRow(f)).join('')}` : '')
      + (ports.length ? `<h4>À quai <small class="muted">${pl(ports.length, 'port')}</small></h4>${ports.map((e) => `<div class="row link" data-act="goGar" data-i="${e.s.index}"><span class="grow"><b>${esc(e.s.name)}</b><small class="muted">${kinds(e.L)}</small></span><span>${pl(e.L.length, 'navire')} ›</span></div>`).join('')}` : '');
  }
  /** Les garnisons à terre de toutes les villes, province par province, les plus fournies en tête. Toucher une ville ouvre son onglet Armée. */
  /** Un seul geste pour donner aux garnisons les armes de leur ville. */
  rearmAllHtml() {
    const g = this.g, P = g.garRearmPlan(); if (!P.L.length) return '';
    const sub = P.n === P.L.length ? `${pl(P.n, 'ville')}` : `${P.n} villes sur ${P.L.length}, places fortes d’abord · tout coûterait ${n0(P.total)} or`;
    return `<div class="btns col"><button data-act="rearmAll" class="${P.n ? '' : 'dis'}" ${P.n ? '' : 'data-why="Or insuffisant"'}>Rééquiper toutes les garnisons${P.n ? ` · ${n0(P.now)} or` : ''}<br><small>${P.n ? sub : `il faut ${n0(P.total)} or`}</small></button></div>`;
  }
  garsHtml() {
    const g = this.g, P = new Map(); let men = 0, n = 0;
    for (const s of g.sites) {
      if (s.owner !== g.player || !s.garrison.length) continue;
      const us = g.garrisonUnits(s).filter((u) => u.cls !== 'ship'); if (!us.length) continue;
      const e = { s, men: 0, types: {} };
      for (const u of us) { e.men += u.men; e.types[u.cls] = (e.types[u.cls] || 0) + u.men; }
      const r = P.get(s.region) || P.set(s.region, { men: 0, L: [] }).get(s.region); r.L.push(e); r.men += e.men; men += e.men; n++;
    }
    if (!n) return '<h4>Garnisons</h4><p class="muted">Aucune ville n’a de garnison.</p>';
    const row = (e) => `<div class="row link" data-act="goGar" data-i="${e.s.index}"><span class="grow"><b>${esc(e.s.name)}</b>${e.s.siege ? ' <span class="neg">assiégée</span>' : ''}<small class="muted">${Object.entries(e.types).map(([c, m]) => `${CLASS_NAMES[c]} ${n0(m)}`).join(' · ')}</small></span><span>${n0(e.men)} ›</span></div>`;
    return `<h4>Garnisons <small class="muted">${pl(n, 'ville')} · ${n0(men)} hommes</small></h4>` + [...P].sort((a, b) => b[1].men - a[1].men).map(([rg, r]) => this.pli(`ga:${rg}`, esc(g.regions[rg]?.name || ''), `${r.L.length} · ${n0(r.men)} h`, () => r.L.sort((a, b) => b.men - a.men).map(row).join(''), n <= COURT)).join('');
  }
  forceRow(f) {
    const g = this.g; const gen = g.generalOf(f);
    const fleet = g.isFleet(f), steps = f.route.length + (f.edge ? 1 : 0), here = g.forceSite(f), st = f.mode === 'siege' ? `Assiège ${here.name}` : steps ? `${fleet ? 'En mer' : 'En marche'} vers ${g.sites[f.route[f.route.length - 1] ?? f.edge.to].name}, ${pl(steps, 'étape')}` : here.kind === 'mer' ? `Au large, ${here.name}` : aLieu(here.name)[0].toUpperCase() + aLieu(here.name).slice(1);
    const what = fleet ? `${pl(g.shipsOf(f), 'navire')} · ${n0(g.forceMen(f))} hommes` : `${n0(g.forceMen(f))} hommes`;
    return `<div class="row link force" data-act="openForce" data-f="${f.id}"><span class="fi">${g.isFleet(f) ? spriteImg('ship', POLITIES[f.owner].culture, POLITIES[f.owner].css) : spriteImg(this.g.forceUnits(f).length ? (this.mainClassOf(f)) : 'inf', POLITIES[f.owner].culture, POLITIES[f.owner].css)}</span><span class="grow"><b>${esc(f.name)}</b><small>${what} · ${esc(gen ? gen.name : g.chiefOf(f) ? `suit ${g.chiefOf(f).name}` : fleet ? 'sans amiral' : 'sans général')}</small><small>${f.auto ? `${esc(autoDef(f.auto.k).name)} · ` : ''}${esc(st)}</small></span><span class="meters"><i style="--v:${f.morale}%" title="moral"></i><i class="p" style="--v:${f.provisions * 33}%" title="vivres"></i></span></div>`;
  }
  /** Le portrait en plein écran ; on touche pour fermer. */
  grandPortrait(x) {
    document.getElementById('grandpf')?.remove(); const e = document.createElement('div'); e.id = 'grandpf'; e.setAttribute('role', 'dialog');
    e.innerHTML = `${this.pf('p', x, 'grand')}<b>${esc(x.name)}</b><small>${esc(famName(x))} · ${esc(this.g.polityName(this.g.paysDe(x)))}</small>`; e.addEventListener('click', (v) => { v.stopPropagation(); e.remove(); }); document.body.append(e);
  }
  pf(kind, x, big) {
    const u = portraitUrl(kind, x), pid = this.g.paysDe(x), P = POLITIES[pid], c = P ? P.css : '#888', fl = P ? `;background-image:linear-gradient(rgba(244,234,208,.3),rgba(244,234,208,.12) 45%,rgba(30,20,10,.38)),url(${flagURL(pid, P.css, big === 'grand')})` : '';   // le drapeau du pays qu'il sert, jamais celui d'où vient sa faction
    return u ? `<img class="pf${big ? ' big' : ''}" style="--c:${c}${fl}" src="${u}" alt="">` : `<span class="pf${big ? ' big' : ''} none" style="--c:${c}">${x.pk === 'g' ? '⚔' : '✒'}</span>`;
  }
  /** Liste des raisons d'un chiffre, avec leur total. */
  whyHtml(title, L, end) { return `<details class="eco"><summary><small>${title}</small></summary>${L.map(([n, v]) => `<div class="row"><small>${esc(n)}</small><small class="${v < 0 ? 'neg' : 'pos'}">${sg1(v)}</small></div>`).join('')}${end ? `<div class="row"><small><b>${end}</b></small><small><b>${Math.round(cl(L.reduce((a, x) => a + x[1], 0), 0, 100))}</b></small></div>` : ''}</details>`; }
  /** Les six talents d'une personne, le meilleur en gras. */
  tal(x) { const g = this.g, T = Object.entries(TALENTS).map(([k, [n]]) => [n, g.talent(x, k)]), m = Math.max(...T.map((t) => t[1])); T.push(['Charisme', x.cha]); return T.map(([n, v]) => (v === m ? `<b>${n} ${Math.round(v)}</b>` : `${n} ${Math.round(v)}`)).join(' · '); }
  loyTag(x) { const v = Math.round(x.loy); return `<span class="${v < 35 ? 'neg' : v > 65 ? 'pos' : ''}">loyauté ${v}</span>`; }
  postTxt(x) {
    const g = this.g, k = g.postOf(x); if (k === 'general' || k === 'amiral') { const f = g.forces.get(x.force); return `${k === 'amiral' ? (x.female ? 'Amirale' : 'Amiral') : (x.female ? 'Générale' : 'Général')} · ${esc(f ? f.name : '')}`; }
    if (k === 'oeuvre') return x.female ? 'Maîtresse d’œuvre du royaume' : 'Maître d’œuvre du royaume';
    if (k === 'marechal') return `${x.female ? 'Maréchale' : 'Maréchal'} · ${esc(g.groupOf({ grp: x.mar })?.name || '')}`;
    if (k === 'commandant') return `${x.female ? 'Commandante' : 'Commandant'} · ${esc(g.sites[x.cdtAt].name)}`; if (k === 'gouverneur') return `${x.female ? 'Gouverneure' : 'Gouverneur'} · ${esc(g.regions[x.region].name)}`; if (k === 'ambassadeur') return `${x.female ? 'Ambassadrice' : 'Ambassadeur'} · ${esc(POLITIES[x.at].short)}`; if (k === 'charge') return esc(g.chargeTitle(x.owner, x.ch)); return k === 'voyage' ? `${x.stg ? esc(STAGES[x.stg].name) : 'En voyage'}, encore ${x.rest - g.t} mois` : x.stu ? `Élève · ${esc(PALACE[x.stu].name)}` : 'À la cour';
  }
  pCard(x, right = '', more = '') { return `<div class="card"><div class="row"><span data-act="openPerson" data-g="${x.id}">${this.pf('p', x)}</span><span class="grow" data-act="openPerson" data-g="${x.id}"><b>${esc(x.name)}</b> <small>niv. ${x.lvl}</small><br><small class="muted">${esc(famName(x))}</small><br><small class="fx">${this.tal(x)}${more ? `<br>${more}` : ''}</small></span>${right}</div></div>`; }
  /** Ambassadeur reçu chez nous : audience, surveillance, expulsion. */
  guestHtml(x) {
    const g = this.g, me = g.player; if (x.at !== me) return ''; const w = g.canAudience(x, me), S = AMB[g.styleOf(x)];
    return `<div class="card"><b>Ambassadeur chez vous</b><br><small class="fx">${S.name} : ${S.text(g.envLv(x, g.styleOf(x) === 'intrigant'))}</small>${x.watch === me ? `<br><small class="${x.known === me ? 'neg' : 'muted'}">${x.known === me ? 'Il complote contre vous : vous pouvez l’expulser sans grand dommage.' : `Surveillé : ${WATCH} or par mois.`}</small>` : ''}<div class="btns"><button data-act="audience" data-g="${x.id}" class="${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''}>Donner audience · ${AUDIENCE} or</button><button data-act="watch" data-g="${x.id}">${x.watch === me ? 'Ne plus surveiller' : `Surveiller · ${WATCH} or par mois`}</button><button class="danger" data-act="expel" data-g="${x.id}">Expulser · relation −${x.known === me ? 3 : 12}</button></div></div>`;
  }
  poachHtml(x) {
    const g = this.g, me = g.player; if (!x.owner || x.owner === me || !g.knowsPerson(x)) return ''; const w = g.canPoach(x, me);
    return `<div class="card"><b>${x.loy < 40 ? 'On le dit très mécontent' : x.loy < 55 ? 'On le dit hésitant' : 'Il paraît fidèle à son maître'}</b><br><small class="fx">Le débaucher : ${Math.round(100 * g.poachOdds(x))} % de chances. S’il refuse, vous perdez un cinquième de la somme et il se méfie un an.</small><div class="btns"><button data-act="poach" data-g="${x.id}" class="${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''}>Débaucher · ${n0(g.poachCost(x, me))} or</button></div></div>`;
  }
  /** Cultures conquises : acceptation de votre règne, élites en place, factions à inviter. */
  subjHtml() {
    const g = this.g, me = g.player, L = g.invitable(me), S = g.subjects(me); if (!Object.keys(S).length) return '';
    return `<details class="eco" ${this.subjOpen ? 'open' : ''}><summary data-act="subjTog"><b>Cultures conquises</b> <small class="muted">${pl(Object.keys(S).length, 'peuple')}</small></summary><p class="muted small">Un peuple accepte mieux votre règne quand les siens y tiennent des postes : gouverneurs surtout chez eux, puis généraux, amiraux et ambassadeurs. Mais un parti étranger trop puissant devient indocile, et vos propres nobles s’en offusquent.</p>${Object.entries(S).sort((a, b) => b[1].n - a[1].n).map(([c, e]) => { const a = g.accept(me, c), t = g.eliteAim(me, c), P = g.courtOf(me).filter((x) => g.cultOfPerson(x) === c), inv = L.find((x) => x.c === c); return `<div class="card"><div class="row"><b>${esc(g.cultName(c))}</b><small>${pl(e.n, 'ville')}</small></div><span class="vbar big"><i style="width:${Math.round(a)}%"></i></span><small>Acceptation <b>${Math.round(a)} %</b>, ${t > a + 2 ? '<span class="pos">en hausse</span>' : t < a - 2 ? '<span class="neg">en baisse</span>' : 'stable'} (vers ${Math.round(t)} %) · contentement ${sgn(-15 + 0.17 * a)}</small><br><small class="muted">${P.length ? `À votre service : ${P.map((x) => `${esc(x.name)} (${this.postTxt(x) || 'cour'})`).join(', ')}` : 'Aucun des leurs à votre service'}</small>${inv && inv.facs.includes(this.facRepl) && g.facPlein(me, this.facRepl) ? this.placeHtml(this.facRepl, 'inviteFac', { f: this.facRepl }) : inv ? `<details class="eco"><summary><small>Inviter une faction</small></summary><div class="btns col ords">${inv.facs.map((f) => { const w = g.canInviteFact(me, f); return `<button data-act="inviteFac" data-f="${f}" class="${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''}>${esc(facNom(f, this.g.player))} · ${n0(g.inviteFactCost(me, f))} or<br><small>${esc(facDe(f, this.g.player)?.text)}</small></button>`; }).join('')}</div></details>` : '<br><small class="muted">Dès trois villes, vous pourrez inviter leurs factions.</small>'}</div>`; }).join('')}</details>`;
  }
  /** Confréries présentes chez nous et leur statut, à côté des peuples. */
  netsMini() { const g = this.g, me = g.player; g.netSizes(); const L = Object.keys(NETS).filter((k) => g.netIn(k, me)); return L.length ? `<details class="eco"><summary><b>Confréries chez vous</b> <small class="muted">${L.length}</small></summary>${L.map((k) => `<div class="row link" data-act="tab" data-t="confreries"><span>${esc(NETS[k].full)} <small class="muted">${NETPOL[g.netPol(k, me)][0].toLowerCase()}</small></span><small>${sgn(Math.round(g.netOp(k, me)))} ›</small></div>`).join('')}<p class="muted small">Statut, prêts et expulsion se règlent dans Le monde, Confréries.</p></details>` : ''; }
  /** Rivalités entre factions, à trancher ou à laisser couver. */
  feudHtml() {
    const g = this.g, p = this.me(), F = g.feuds(g.player), c = p.favor && g.t - p.favor.t < FAVOR ? p.favor : null; if (!F.length && !c) return '';
    return '<h4>Rivalités à la cour</h4>' + (c ? `<p class="small">Vous soutenez ${esc(facNom(c.f, this.g.player))} contre ${esc(facNom(c.v, this.g.player))}, encore ${FAVOR - g.t + c.t} mois.</p>` : '') + F.map(([a, b]) => `<div class="card"><b>${esc(facNom(a, this.g.player))} contre ${esc(facNom(b, this.g.player))}</b><br><small class="muted">Chacune perd en loyauté quand l’autre est influente ; mais elles se surveillent, et trahissent deux fois moins.</small><div class="btns"><button data-act="favor" data-f="${a}" data-v="${b}">Soutenir ${esc(facNom(a, this.g.player))}</button><button data-act="favor" data-f="${b}" data-v="${a}">Soutenir ${esc(facNom(b, this.g.player))}</button></div></div>`).join('');
  }
  /** Bonus laissés par les grands disparus, et palmarès du règne. */
  hallHtml(n = 8) {
    const g = this.g, L = this.me().legs || [], PO = { general: 'général', amiral: 'amiral', gouverneur: 'gouverneur', ambassadeur: 'ambassadeur', charge: 'ministre', oeuvre: 'maître d’œuvre', cour: 'conseiller' };
    return (L.length ? '<h4>Héritages durables</h4>' + [...L].reverse().map((l) => `<div class="row"><span><b>${esc(l.name)}</b> <small class="muted">${l.y}</small><br><small>${esc(l.txt)}</small></span><small class="fx">${natText(l.b)}</small></div>`).join('') : '') + '<h4>Grandes figures du règne</h4>' + g.hallOf(n).map((x, i) => `<div class="row">${g.gen.has(x.id) ? `<button class="pfz" data-act="voirPortrait" data-g="${x.id}">${this.pf('p', x)}</button>` : this.pf('p', x)}<span class="grow"><b>${i + 1}. ${esc(x.name)}</b> <small>niv. ${x.lvl}</small><br><small class="muted">${esc(facNom(x.fam, x.owner || x.k))} · ${PO[x.post] || x.post}${x.vt ? ` · ${x.vt} victoire${x.vt > 1 ? 's' : ''}` : ''}${x.ms ? ` · ${x.ms} mission${x.ms > 1 ? 's' : ''} réussie${x.ms > 1 ? 's' : ''}` : ''}<br>${x.y ? `${x.why === 'traître' ? 'a trahi' : `mort${x.female ? 'e' : ''} ${esc(x.why)}`} en ${x.y}` : 'en service'}</small></span><b>${x.g}</b></div>`).join('');
  }
  vPerson() {
    const g = this.g, me = g.player, x = g.gen.get(this.pId); if (!x) return { title: 'Introuvable', body: '<p class="muted">Cette personne n’existe plus.</p>' };
    const F = facDe(x.fam, x.owner || x.k), mine = x.owner === me, free = x.status === 'free', pol = POLITIES[x.k], idle = g.isIdle(x), amb = ['', 'très faible', 'faible', 'moyenne', 'forte', 'dévorante'][x.amb], c = g.confidence({ general: x.id }), n1 = (v) => v.toFixed(1).replace('.', ',');
    let b = `<button class="mini" data-act="backGens">‹ Cour</button><div class="person" style="margin-top:8px"><button class="pfz" data-act="voirPortrait" data-g="${x.id}" aria-label="Voir le portrait en grand">${this.pf('p', x, true)}</button><div class="pinfo"><div><b>${esc(F.name)}</b></div><div class="small fx">${esc(F.text)}</div><div class="small">${((k) => { const Q = POLITIES[k]; return Q ? `<span class="dotp" style="background:${Q.css}"></span>${esc(g.polityName(k))}${pol && k !== x.k ? ` <small class="muted">(d’origine : ${esc(pol.short)})</small>` : ''}` : ''; })(g.paysDe(x))} · niveau ${x.lvl}${g.ageOf(x) != null ? ` · ${g.ageOf(x)} ans` : ''}${x.dates ? ` · <small class="muted">dans l’histoire : ${esc(x.dates)}</small>` : ''}</div><div class="small muted">${esc(/^\d+$/.test(x.trait) ? '' : x.trait || '')} · ${c > 1.2 ? 'audacieux' : c < 0.85 ? 'prudent' : 'posé'}</div><div class="small">${free ? 'Disponible' : mine ? this.postTxt(x) : `Au service de ${esc(g.polityName(x.owner))}`}</div></div></div>`;
    b += `<p class="small">${this.tal(x)}</p><details class="eco"><summary><small>Aptitudes en détail</small></summary><div class="attrs big">${Object.entries(SKILLS).map(([k, n]) => `<span>${n} <b>${x[k]}</b>${F.good.includes(k) ? ' ★' : ''}${mine && x.pr?.[k] >= 0.1 ? ` <small class="muted">+${Math.floor(x.pr[k] * 100)} %</small>` : ''}</span>`).join('')}</div><p class="muted small">★ : don de sa faction, appris une fois et demie plus vite. Chacun progresse dans ce que son poste lui demande.</p></details>${mine ? `<p class="small"><b>${g.promise(x)}</b></p>` : ''}${F.notice ? `<details class="eco"><summary><b>${esc(F.name)} : l’histoire</b></summary><p class="small">${esc(F.notice)}</p>${F.lire ? `<p class="muted small">À lire : ${esc(F.lire)}</p>` : ''}</details>` : ''}`;
    if (free && this.facRepl === x.id && g.facPlein(me, x.fam)) return { title: esc(x.name), sub: '', body: this.placeHtml(x.fam, 'hire', { g: x.id }) + b };
    if (free) { const no = g.courtRoom(me) <= 0; return { title: esc(x.name), sub: '', body: b + `<div class="btns"><button class="primary ${no ? 'dis' : ''}" ${no ? 'data-why="Votre cour est complète : elle grandit avec vos revenus"' : ''} data-act="hire" data-g="${x.id}">Engager · ${g.hireCost(x, me)} or, puis ${n1(x.lvl * 1.2 * F.pay * (g.isHome(x, me) ? 1 : 1.6))} par mois</button></div>` }; }
    if (!mine) return { title: esc(x.name), sub: '', body: b + this.guestHtml(x) + this.poachHtml(x) };
    b += `<div class="stats"><div><i>Loyauté</i><b class="${x.loy < 35 ? 'neg' : x.loy > 65 ? 'pos' : ''}">${Math.round(x.loy)}</b></div><div><i>Ambition</i><b>${amb}</b></div><div><i>Salaire</i><b>${n1(g.salaryOf(x))}</b></div></div>`;
    { const q = g.path(x); if (q) b += `<p class="small"><b>${q.k === 'varie' ? 'Parcours varié' : `Homme de métier : ${TALENTS[q.d][0].toLowerCase()}`}</b> <small class="fx">${q.k === 'varie' ? 'apprend tout 20 % plus vite, grandes charges +8 %' : 'apprend son métier 35 % plus vite, grande charge de son métier +15 %'}</small></p>`; }
    b += this.whyHtml('Pourquoi cette loyauté', g.loyParts(x), 'elle tend vers');
    b += `<p class="muted small">${x.loy < 25 ? 'Il peut trahir à tout moment. ' : ''}Un ambitieux sans poste s’aigrit, un général trop victorieux ou un gouverneur trop longtemps en place prend goût au pouvoir.</p>`;
    b += `<div class="btns"><button data-act="reward" data-g="${x.id}">Récompenser · ${g.rewardCost(x)} or</button>${idle || (x.rest || 0) > g.t ? '' : `<button data-act="recall" data-g="${x.id}">Rappeler à la cour</button>`}<button class="danger" data-act="dismiss" data-g="${x.id}">Congédier</button>${g.facHead(me, x.fam) !== x && g.courtOf(me).filter((y) => y.fam === x.fam).length > 1 ? `<button data-act="facHead" data-f="${x.fam}" data-g="${x.id}">Chef de sa faction</button>` : ''}</div>`;
    if (idle) {
      const F2 = [...g.forces.values()].filter((f) => f.owner === me && !f.general && f.at != null), R = [...new Set(g.sites.filter((s) => s.owner === me && s.kind !== 'pont').map((s) => s.region))].filter((r) => !g.polities[me].gov[r]?.gov), E = g.embList(me).filter((e) => !g.ambassador(me, e.q) && g.canPost(x, e.q).ok);
      b += '<h4>Lui confier un poste</h4>' + [['Grandes charges', g.chargesOf(me).filter((q) => !q.who).map((q) => `<button data-act="charge" data-g="${x.id}" data-k="${q.k}">${esc(q.title)}</button>`)], ['Armées et flottes', F2.map((f) => `<button data-act="toForce" data-g="${x.id}" data-f="${f.id}">${esc(f.name)}${g.isFleet(f) ? ' (flotte)' : ''}</button>`)], ['Régions', R.map((r) => `<button data-act="toRegion" data-g="${x.id}" data-r="${r}">${esc(g.regions[r].name)}</button>`)], ['Ambassades', E.map((e) => `<button data-act="envPost" data-id="${x.id}" data-q="${e.q}">${esc(POLITIES[e.q].short)}</button>`)]].map(([n, L]) => (L.length ? `<small class="muted">${n}</small><div class="btns">${L.slice(0, 10).join('')}</div>` : '')).join('') || '<p class="muted small">Tous les postes sont pris.</p>';
      b += '<h4>Le former</h4><div class="btns col ords">' + Object.keys(SCHOOLS).filter((k) => !SCHOOLS[k].dev || window.__dev).map((k) => { const w = x.stu === k ? null : g.canStudy(x, k); return `<button data-act="study" data-g="${x.id}" data-k="${k}" class="${x.stu === k ? 'on' : w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''}>${esc(g.palNom(k))}<br><small>${x.stu === k ? 'élève : toucher pour arrêter' : w ? esc(w) : `${TALENTS[SCHOOLS[k].t][0].toLowerCase()} · 5 or par mois`}</small></button>`; }).join('') + g.stagesOf(x).map((k) => { const S = STAGES[k], w = g.canStage(x, k); return `<button data-act="stage" data-g="${x.id}" data-k="${k}" class="${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''}>${esc(S.name)} · ${S.cost} or · ${S.m} mois<br><small>${esc(S.text)} : ${Object.keys(S.up).map((q) => SKILLS[q].toLowerCase()).join(', ')}${w ? ` · ${esc(w)}` : ''}</small></button>`; }).join('') + '</div>';
    }
    return { title: esc(x.name), body: b, sub: '' };
  }
  /** Ce qu'apporte une faction de votre cour, ou ce qu'elle apporterait. */
  donTxt(f) { const g = this.g, w = Math.max(g.facPower(g.player)[f] || 0, 0.25); return natText(Object.fromEntries(Object.entries(FACT[f].gift).map(([k, v]) => [k, v * w * 0.8]))); }
  /** Factions présentes à la cour : ce qu'elles réclament, ce qu'elles apportent. */
  factHtml() {
    const g = this.g, me = g.player, n = {}, BL = g.courtBills(me), have = g.nat[me]?._have || new Set(), P = this.me(), W = g.facPower(me); for (const x of g.courtOf(me)) (n[x.fam] ||= []).push(x);
    return Object.entries(n).sort((a, b) => b[1].length - a[1].length).map(([f, L]) => {
      const F = facDe(f, me), j = g.famJoy(me, f), c = j < 2 ? g.famClaim(me, f) : null, fav = Math.round(L.reduce((a, x) => a + x.loy, 0) / L.length);
      return this.pli(`fa:${f}`, esc(F.name), `influence ${Math.round(100 * W[f])} % · loyauté ${fav} · ${j === 2 ? '<span class="pos">prospère</span>' : j ? 'à moitié satisfaite' : '<span class="neg">mécontente</span>'}`, () => `<div class="card"><b>${esc(F.name)}</b> <small class="muted">${{ m: 'hommes', f: 'femmes', x: 'mixte' }[F.s]} · ${L.length} à la cour · loyauté ${fav}</small><br><small class="fx">${esc(F.text)}</small>${F.notice ? `<details class="eco"><summary><small>L’histoire</small></summary><p class="small">${esc(F.notice)}</p>${F.lire ? `<p class="muted small">À lire : ${esc(F.lire)}</p>` : ''}</details>` : ''}<div class="row"><small>Réclame : ${F.needs.map((r) => `<span class="${have.has(r) ? 'pos' : 'muted'}">${have.has(r) ? '✓ ' : ''}${RESOURCES[r].name.toLowerCase()}</span>`).join(', ')}</small></div><small>${j === 2 ? '<span class="pos">Elle prospère</span>' : j ? 'À moitié satisfaite' : '<span class="neg">Mécontente</span>'} · influence ${Math.round(100 * W[f])} %${g.streetOf(me)[f] >= 0.01 ? ` · suivie par ${Math.round(100 * g.streetOf(me)[f])} % des villes` : ''}</small><br><small class="fx">Apporte ${natText(Object.fromEntries(Object.entries(F.gift).map(([q, v]) => [q, v * W[f] * (0.6 + 0.2 * j)])))}</small><br><small>Budget mensuel : <b>${n0(BL[f]?.pay || 0)} or</b>, elle en réclame ${n0(BL[f]?.ask || 0)}</small><div class="seg">${BUDGETS.map(([n2], i) => `<button data-act="bud" data-f="${f}" data-v="${i}" class="${g.budgetOf(me, f) === i ? 'on' : ''}">${n2}</button>`).join('')}</div>${(() => { const h = g.facHead(me, f); return `<div class="row link" data-act="openPerson" data-g="${h.id}"><small>Chef : <b>${esc(h.name)}</b> · charisme ${h.cha}</small><small>›</small></div><button data-act="dlg" data-f="${f}" class="mini ${this.me().dlg?.[f] ? 'on' : ''}">${this.me().dlg?.[f] ? '✓ Il gère la carrière des siens' : 'Lui confier la carrière des siens'}</button>`; })()}${c && c.from ? `<div class="btns"><button data-act="import" data-r="${c.res}">Importer ${RESOURCES[c.res].name.toLowerCase()} (${esc(POLITIES[c.from].short)}) · ${c.cost} or par mois</button></div>` : c ? `<br><small class="muted">${RESOURCES[c.res].name} : aucun vendeur joignable. Exploitez-en, ou ouvrez une ambassade chez un producteur.</small>` : ''}${this.boutonSortie(f)}</div>`);
    }).join('');
  }
  tFactions() { const g = this.g, me = g.player; return `<div class="stats"><div><i>Budgets</i><b class="neg">−${n0(g.courtCost(me))}</b></div><div><i>Réclamé</i><b>${n0(g.courtDemand(me))}</b></div><div><i>Éclat</i><b>${Math.round(100 * g.courtForce(me))} %</b></div></div>` + this.chargesHtml() + `<h4>Factions <small class="${g.facPresentes(me).length > g.facMax(me) ? 'neg' : 'muted'}">${g.facPresentes(me).length} sur ${g.facMax(me)} places</small></h4><p class="muted small">Chacune veut de l’or, des postes et des produits. Une partie du peuple la suit : choyée, elle apaise la rue ; à bout, elle la soulève. ${g.facMax(me) < 7 ? 'Un royaume plus grand aura plus de places, sept au plus. ' : ''}Pour en faire entrer une autre, il faut en laisser partir une.</p>` + this.factHtml() + this.feudHtml(); }
  tIntrigue() {
    const g = this.g, me = g.player, P = Object.values(g.polities).filter((p) => p.alive && p.id !== me && this.knowsPolity(p.id)).sort((a, b) => !!g.lureJob(b.id) - !!g.lureJob(a.id) || g.hasEmb(me, b.id) - g.hasEmb(me, a.id) || g.power(b.id) - g.power(a.id));
    return this.agentsHtml().replace('<details class="eco"><summary>', '<details class="eco" open><summary>') + '<h4>Monter une affaire chez…</h4><p class="muted small">Touchez un pays : les intrigues galantes et les missions de vos agentes sont sur sa page.</p>'
      + P.map((p) => { const j = g.lureJob(p.id); return `<div class="row link" data-act="intrigueAt" data-p="${p.id}"><span class="grow"><b>${esc(g.polityName(p.id))}</b>${j ? `<small class="fx">Intrigue en cours, encore ${j.left} mois</small>` : g.hasEmb(me, p.id) ? '<small>Ambassade ouverte</small>' : ''}</span><span>›</span></div>`; }).join('');
  }
  /** Filtres du vivier : d'où vient la personne, sa culture, sa faction, son sexe. */
  gensFilter(L) {
    const g = this.g, me = g.player, F = (this.gFlt ||= {}), cu = (x) => POLITIES[x.k]?.culture || '';
    const K = { nat: ['Pays', (x) => (g.isHome(x, me) ? me : x.k || ''), (v) => (v === me ? 'Mon pays' : g.polityName(v))], cult: ['Culture', cu, (v) => g.cultName(v)], fam: ['Faction', (x) => x.fam || '', (v) => facNom(v, this.g.player) || v], sex: ['Sexe', (x) => (x.female ? 'f' : 'm'), (v) => (v === 'f' ? 'Femmes' : 'Hommes')] };
    const pass = (x, skip) => Object.entries(K).every(([k, [, get]]) => k === skip || !F[k] || (F[k] === 'autre' ? get(x) !== me : get(x) === F[k]));
    const html = Object.entries(K).map(([k, [name, get, label]]) => {
      const n = {}; for (const x of L) if (pass(x, k) && get(x)) n[get(x)] = (n[get(x)] || 0) + 1;
      if (F[k] && F[k] !== 'autre') n[F[k]] ||= 0;
      const O = Object.keys(n).sort((a, b) => (b === me) - (a === me) || label(a).localeCompare(label(b))), away = Object.entries(n).reduce((s, [v, c]) => s + (v === me ? 0 : c), 0);
      return `<select data-chg="gFlt" data-k="${k}" class="${F[k] ? 'on' : ''}" aria-label="${name}"><option value="">${name} : tout</option>${k === 'nat' ? `<option value="autre" ${F[k] === 'autre' ? 'selected' : ''}>Étrangers (${away})</option>` : ''}${O.map((v) => `<option value="${v}" ${F[k] === v ? 'selected' : ''}>${esc(label(v))} (${n[v]})</option>`).join('')}</select>`;
    }).join('');
    const on = Object.values(F).some(Boolean);
    return { list: L.filter((x) => pass(x)), html: `<div class="filtres">${html}</div>${on ? '<div class="btns"><button class="mini" data-act="gFltOff">Effacer les filtres</button></div>' : ''}` };
  }
  tSavoir() { return this.schoolsHtml().replaceAll('<details class="eco"><summary><b>', '<details class="eco" open><summary><b>'); }
  tPeuples() { return (this.peuplesHtml() + this.netsMini()).replaceAll('<details class="eco"><summary><b>', '<details class="eco" open><summary><b>') + this.subjHtml(); }
  /** Tous les personnages : les vôtres par poste, ceux que l'on peut engager, et les étrangers que l'on connaît. */
  tGens() {
    const g = this.g, me = g.player, A = g.courtOf(me), by = this.hireBy || 'lvl', post = { charge: 'charge', general: 'general', amiral: 'amiral', gouv: 'gouverneur', amb: 'ambassadeur', cour: 'cour', voyage: 'voyage' };
    const known = [...g.gen.values()].filter((x) => x.owner && x.owner !== me && x.status === 'hired' && (x.at === me || g.knowsPerson(x))), free = [...g.gen.values()].filter((x) => x.status === 'free' && !g.isCrown(x, me));
    const FT = [['tous', 'Les vôtres', A], ['cour', 'Sans poste', A.filter((x) => g.postOf(x) === 'cour')], ['charge', 'Ministres', A.filter((x) => x.ch)], ['general', 'Généraux', A.filter((x) => g.postOf(x) === 'general')], ['amiral', 'Amiraux', A.filter((x) => g.postOf(x) === 'amiral')], ['gouv', 'Gouverneurs', A.filter((x) => x.region != null)], ['amb', 'Ambassadeurs', A.filter((x) => x.at)], ['voyage', 'En voyage', A.filter((x) => g.postOf(x) === 'voyage')], ['libre', 'À engager', free], ['etr', 'Étrangers', known]].filter(([k, , L]) => L.length || k === 'tous' || k === 'libre');
    const cur = FT.find(([k]) => k === this.gF) || FT[0], [f, , L0] = cur, val = (x) => (by === 'lvl' ? x.lvl : by === 'loy' ? -x.loy : by === 'inf' ? g.influence(x) : by === 'cha' ? x.cha : g.talent(x, by)) + (f === 'libre' && g.isHome(x, me) ? 1.5 : 0), Fl = this.gensFilter(L0), L = [...Fl.list].sort((a, b) => (f === 'etr' ? (b.at === me) - (a.at === me) : 0) || val(b) - val(a) || a.name.localeCompare(b.name)), n = this.gAll ? 200 : 24;
    let b = `<div class="stats"><div><i>Cour</i><b>${A.length}</b></div><div><i>Salaires</i><b class="neg">−${n0(A.reduce((a, x) => a + g.salaryOf(x), 0))}</b></div><div><i>Loyauté</i><b>${Math.round(A.reduce((a, x) => a + x.loy, 0) / Math.max(1, A.length))}</b></div></div>`;
    b += `<div class="chips">${FT.map(([k, nm, X]) => `<button data-act="gF" data-k="${k}" class="${k === f ? 'on' : ''}">${nm} <i>${X.length}</i></button>`).join('')}</div>`;
    b += `<div class="bar"><small class="muted">Trier par</small><select data-chg="hireBy">${[['lvl', 'Niveau'], ['loy', 'Loyauté, les plus fragiles'], ['inf', 'Influence'], ...Object.entries(TALENTS).map(([k, [nm]]) => [k, nm]), ['cha', 'Charisme']].filter(([k]) => k !== 'loy' || f !== 'libre').map(([k, nm]) => `<option value="${k}" ${by === k ? 'selected' : ''}>${nm}</option>`).join('')}</select><button class="mini ${this.gGrid ? 'on' : ''}" data-act="gGrid">${this.gGrid ? 'Liste' : 'Portraits'}</button></div>`;
    if (f === 'libre') b += `<div class="card"><p class="small">Faire venir 8 nouveaux candidats de votre pays :</p><div class="seg">${[['war', 'Militaires'], ['gov', 'Administrateurs'], ['sea', 'Marins']].map(([k, nm]) => `<button data-act="callCand" data-k="${k}">${nm}</button>`).join('')}</div>${g.joined().length ? `<p class="small">Ou d’une faction ralliée :</p><div class="btns">${g.joined().map((k) => `<button data-act="callCand" data-k="${k}">${esc(facNom(k, this.g.player))}</button>`).join('')}</div>` : ''}</div>`;
    b += Fl.html;
    b += this.gGrid ? `<div class="pgrid">${L.slice(0, n).map((x) => `<button data-act="openPerson" data-g="${x.id}">${this.pf('p', x, true)}<b>${esc(x.name)}</b><small>${this.topTal(x)}</small></button>`).join('')}</div>` : L.slice(0, n).map((x) => this.pRow(x, f)).join('');
    if (!L.length) b += '<p class="muted small">Personne.</p>'; if (L.length > n) b += `<div class="btns"><button class="mini" data-act="gMore">Voir les ${L.length}</button></div>`;
    if (f === 'libre') b += '<p class="muted small">Un étranger coûte le double et reste moins loyal.</p>'; if (f === 'etr') b += '<p class="muted small">Vos ambassades font connaître leurs gouverneurs, vos éclaireurs leurs généraux. Ouvrez une fiche pour tenter de débaucher quelqu’un.</p>'; if (f === 'tous') b += '<p class="muted small">Chacun tient un seul poste à la fois et s’y améliore ; en changer demande deux mois de route.</p>' + `<details class="eco"><summary><b>Grandes figures et héritages</b></summary>${this.hallHtml()}</details>`;
    return b;
  }
  /** Meilleur talent d'une personne. */
  topTal(x) { const g = this.g, T = Object.entries(TALENTS).map(([k, [n]]) => [n, g.talent(x, k)]).concat([['Charisme', x.cha]]).sort((a, b) => b[1] - a[1])[0]; return `${T[0]} ${Math.round(T[1])}`; }
  /** Ligne d'une personne : portrait, poste, meilleur talent, loyauté. */
  pRow(x, f) {
    const g = this.g, me = g.player, mine = x.owner === me, v = Math.round(x.loy), sub = mine ? this.postTxt(x) : x.at === me ? `Ambassadeur chez vous · ${esc(POLITIES[x.owner].short)}` : x.owner ? `${esc(POLITIES[x.owner].short)}` : esc(g.polityName(x.k));
    return `<div class="prow"><span data-act="openPerson" data-g="${x.id}">${this.pf('p', x)}</span><span class="grow" data-act="openPerson" data-g="${x.id}"><b>${esc(x.name)}</b> <em>niv. ${x.lvl}</em><small>${sub}</small><small class="muted">${esc(famName(x))} · <span class="fx">${this.topTal(x)}</span></small>${mine ? `<i class="lb"><i style="width:${v}%" class="${v < 35 ? 'bad' : v > 65 ? 'ok' : ''}"></i></i>` : ''}</span>${f === 'libre' ? `<button class="mini" data-act="hire" data-g="${x.id}">${g.hireCost(x, me)} or</button>` : mine ? `<small class="${v < 35 ? 'neg' : v > 65 ? 'pos' : ''}">${v}</small>` : '<span>›</span>'}</div>`;
  }
  tRegions() {
    const g = this.g; const me = g.player; let b = this.provsHtml() + '<h4>Gouverneurs</h4><div class="btns"><button class="primary" data-act="openGovs">Nommer les gouverneurs</button></div><p class="muted small">Un gouverneur gère une région : il reçoit un % des revenus de la région et construit selon sa priorité. 0 % = gestion manuelle.</p>';
    const regions = [...new Set(g.sites.filter((s) => s.owner === me).map((s) => s.region))];
    const govs = g.courtOf(me).filter((v) => v.region != null || g.isIdle(v)).sort((a, b) => g.talent(b, 'gov') - g.talent(a, 'gov'));
    for (const rg of regions) {
      const cfg = g.regionCfg(me, rg); const R = g.regions[rg];
      const n = g.sites.filter((s) => s.owner === me && s.region === rg).length;
      const carte = () => `<div class="card"><div class="row link" data-act="openProv" data-r="${rg}"><b>${esc(R.name)}</b><small>${n} lieux ›</small></div>
        <div class="row"><select data-chg="gov" data-r="${rg}"><option value="">— aucun gouverneur —</option>${govs.map((v) => `<option value="${v.id}" ${cfg.gov === v.id ? 'selected' : ''} ${v.region != null && v.region !== rg ? 'disabled' : ''}>${esc(v.name)} (gestion ${Math.round(g.talent(v, 'gov'))}, ${esc(famName(v))})</option>`).join('')}</select>
        <select data-chg="prio" data-r="${rg}">${Object.entries(PRIO).map(([k, v]) => `<option value="${k}" ${cfg.prio === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="ch-s"><input type="range" min="0" max="100" step="10" value="${cfg.pct}" data-inp="gpct" data-r="${rg}" ${cfg.gov ? '' : 'disabled'}><span>${cfg.pct} % · réserve ${n0(cfg.carry)}</span></div>${(() => { const F = g.sites.filter((s) => s.owner === me && s.region === rg && s.kind !== 'pont' && s.culture !== POLITIES[me].culture); if (!F.length) return ''; const e = F.reduce((a, s) => a + s.pop / 200 * 0.9 + 3 * s.lv.res + 2 * s.lv.port, 0); return `<div class="row"><small class="fx">${cfg.ransom ? 'Rançonnée' : 'Rançonner'} : +${n0(e)} or / mois, contentement −18, la population fuit</small><button class="mini ${cfg.ransom ? 'bad' : ''}" data-act="ransom" data-r="${rg}">${cfg.ransom ? 'Arrêter' : 'Rançonner'}</button></div>`; })()}</div>`;
      b += regions.length <= 4 ? carte() : this.pli(`gv:${rg}`, esc(R.name), cfg.gov ? `${esc(g.gen.get(cfg.gov)?.name || '')} · ${cfg.pct} %` : '<span class="neg">sans gouverneur</span>', carte);
    }
    return b;
  }
  /** Palais de la capitale, culture de la cour, drapeau. */
  /** Tableau des provinces : l'essentiel de chacune, au tri choisi, et les réglages communs. */
  provsHtml() {
    const g = this.g, me = g.player, S = { pop: 'Population', gold: 'Or rapporté', p: 'Prospérité', c: 'Contentement', food: 'Vivres', men: 'Soldats', bad: 'Problèmes' }, k = S[this.provS] ? this.provS : 'pop', L = g.provStats(me).sort((a, b) => (b[k] ?? -1) - (a[k] ?? -1));
    return `<div class="bar"><b>${pl(L.length, 'province')}</b> <select data-chg="provS">${Object.entries(S).map(([q, n]) => `<option value="${q}" ${q === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div class="btns"><button data-act="provMap">Voir la carte des provinces</button></div>` + L.map((e) => `<div class="row link" data-act="openProv" data-r="${e.r}"><span class="grow"><b>${esc(g.regions[e.r].name)}</b> <small class="muted">${e.n} / ${e.all} lieux</small><small>${n0(e.pop)} hab. · cont. ${Math.round(e.c)}${e.p != null ? ` · prosp. ${Math.round(e.p)}` : ''} · ${n0(e.men)} soldats${e.bad ? ` · <span class="neg">${pl(e.bad, 'problème')}</span>` : ''}</small></span><span><b class="${e.gold < 0 ? 'neg' : 'pos'}">${sgn(e.gold)}</b> or</span></div>`).join('')
      + `<details class="eco"><summary><b>Régler toutes les provinces à la fois</b></summary><div class="btns"><button data-act="fillGovs">Nommer partout les meilleurs gouverneurs libres</button></div><div class="bar"><select data-chg="allPrio"><option value="">Priorité commune…</option>${Object.entries(PRIO).map(([q, v]) => `<option value="${q}">${v}</option>`).join('')}</select><select data-chg="allPct"><option value="">Budget commun…</option>${[0, 10, 20, 30, 50, 70, 100].map((v) => `<option value="${v}">${v} % des revenus</option>`).join('')}</select></div></details>`;
  }
  /** Fiche d'une province : bilan, peuples, ressources, villes, et ordres pour tous ses lieux. */
  vProv() {
    const g = this.g, me = g.player, r = this.provCur, e = g.provStats(me).find((x) => x.r === r), N = esc(g.regions[r]?.name || ''); const back = '<button class="mini" data-act="provBack">‹ Provinces</button>'; if (!e) return { title: N, sub: back, body: '<p class="muted">Vous n’y tenez plus aucun lieu.</p>' };
    const S = e.sites.map((i) => g.sites[i]), gv = g.govOf(me, r), W = {}, T = {}; let P = 0; for (const s of S) { for (const q of s.qs || []) { const n = q.n * s.pop, w = (W[q.c] ||= { n: 0, p: 0 }); w.n += n; w.p += n * q.p; P += n; } if (s.res && s.lv.res) T[s.res] = (T[s.res] || 0) + 1; }
    let b = band([], `<span class="tagc">${e.n} / ${e.all} lieux</span>${gv ? `<span class="tagc gold">${esc(gv.name)}</span>` : ''}`, cityBg(S[0], g.date.month, g.regions[r].name));
    b += `<div class="stats"><div><i>Population</i><b>${n0(e.pop)}</b></div><div><i>Or / mois</i><b class="${e.gold < 0 ? 'neg' : 'pos'}">${sgn(e.gold)}</b></div><div><i>Vivres / mois</i><b class="${e.food < 0 ? 'neg' : 'pos'}">${sgn(e.food)}</b></div><div><i>Contentement</i><b class="${e.c < 35 ? 'neg' : ''}">${Math.round(e.c)}</b></div><div><i>Prospérité</i><b>${e.p != null ? Math.round(e.p) : '–'}</b></div><div><i>Technologie</i><b>${Math.round(e.tech)}</b></div><div><i>Soldats</i><b>${n0(e.men)}</b></div><div><i>Libres</i><b>${e.free}</b></div><div><i>Hab. / mois</i><b class="${e.d < 0 ? 'neg' : 'pos'}">${sgn(e.d)}</b></div></div>`;
    b += `<div class="btns"><button class="primary" data-act="massProv" data-r="${r}">Actions pour toute la province…</button><button data-act="provMap" data-r="${r}">Voir sur la carte</button></div>`;
    b += this.marcheHtml(r);
    if (P) b += '<h4>Peuples</h4>' + Object.entries(W).sort((x, y) => y[1].n - x[1].n).slice(0, 6).map(([c, w]) => `<div class="row"><small>${esc(g.cultName(c))}</small><small><b>${Math.max(1, Math.round((100 * w.n) / P))} %</b> · prospérité ${Math.round(w.p / w.n)}</small></div>`).join('');
    if (Object.keys(T).length) b += `<h4>Ressources exploitées</h4><p class="small">${Object.entries(T).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${resImg(k)}${esc(RESOURCES[k].name)}${n > 1 ? ` × ${n}` : ''}`).join(' · ')}</p>`;
    b += '<h4>Lieux</h4>' + S.sort((x, y) => y.pop - x.pop).map((s) => `<div class="row link" data-act="goSite" data-i="${s.index}"><span class="grow"><b>${esc(s.name)}</b><small>${n0(s.pop)} hab. · cont. ${Math.round(s.content)}${s.qs ? ` · prosp. ${Math.round(g.cityPros(s))}` : ''}${s.siege ? ' · <span class="neg">assiégée</span>' : ''}</small></span><b class="${g.siteNet(s) < 0 ? 'neg' : 'pos'}">${sgn(g.siteNet(s))} or</b></div>`).join('');
    return { title: N, sub: back, body: b };
  }
  /** Fenêtre d'actions groupées : pour chaque ordre, combien de lieux peuvent le suivre et le prix total. */
  massHtml() {
    const g = this.g, me = g.player, ids = this.massIds.filter((i) => g.sites[i].owner === me), or = g.polities[me].gold, row = (k, n, sub = '') => { const p = g.massPlan(k, ids); return p.n ? `<div class="row"><span class="grow">${n}<small class="${p.cost > or ? 'neg' : 'muted'}">${pl(p.n, 'lieu').replace('lieus', 'lieux')}${p.cost ? ` · ${n0(p.cost)} or` : ''}${sub}</small></span><button class="mini" data-act="massDo" data-k="${k}">${p.cost > or ? 'Autant que possible' : 'Ordonner'}</button></div>` : ''; };
    const C = {}; for (const i of ids) for (const q of g.sites[i].qs || []) C[q.c] = (C[q.c] || 0) + q.n * g.sites[i].pop; const L = Object.keys(C).sort((a, b) => C[b] - C[a]).slice(0, 6), lc = C[this.massC] ? this.massC : L[0], none = '<p class="muted small">Rien de possible ici pour l’instant.</p>';
    const A = MASS_BUILD.map((c) => row(`b|${c}|up`, `<b>Améliorer : ${esc(HORS_EMPLACEMENT[c] || CATS[c].name)}</b>`)).join(''), B = MASS_BUILD.filter((c) => c !== 'wall').map((c) => { const all = g.massPlan(`b|${c}|`, ids).n, up = g.massPlan(`b|${c}|up`, ids).n; return all > up ? row(`b|${c}|`, `<b>Bâtir ou améliorer : ${esc(HORS_EMPLACEMENT[c] || CATS[c].name)}</b>`, ` · dont ${all - up} à créer`) : ''; }).join(''), R = MASS_REC.map((c) => row(`r|${c}`, `<b>${esc(NAVS[c.split(':')[1]]?.name || CLASS_NAMES[c])}</b>`, ' · une unité par lieu')).join('') + row('e|', '<b>Rééquiper les garnisons</b>');
    const D = row('d|', '<b>Défricher de nouvelles terres</b>', ` · ${n0(Math.floor(g.polities[me].col || 0))} colons disponibles`), V = this.massRoads(), X = g.bulkPlan(V), voies = X.open.length ? `<div class="row"><span class="grow"><b>Élargir les routes de ces lieux</b><small class="${X.L.length ? 'muted' : 'neg'}">${pl(X.open.length, 'tronçon')} d’un niveau · ${n0(X.full)} or</small></span><button class="mini ${X.L.length ? '' : 'dis'}" ${X.L.length ? '' : 'data-why="Or insuffisant"'} data-act="massRoadsDo">${X.L.length < X.open.length ? 'Autant que possible' : 'Ordonner'}</button></div>` : '';
    return `<div class="dlg mass"><h3>${esc(this.massT)}</h3><p class="muted small">${ids.length} ${ids.length > 1 ? 'lieux' : 'lieu'} · trésor ${n0(or)} or. Les plus importants passent d’abord, tant que l’or suffit.</p><h4>Améliorer</h4>${A || none}<h4>Bâtir</h4>${B || none}${D ? `<h4>Terres</h4>${D}` : ''}${voies ? `<h4>Routes</h4>${voies}` : ''}<h4>Troupes</h4>${R || none}${L.length ? `<h4>Statut d’un peuple dans ces villes</h4><div class="btns">${L.map((c) => `<button data-act="massC" data-c="${c}" class="${c === lc ? 'on' : ''}">${esc(g.cultName(c))}</button>`).join('')}</div>${Object.entries(LAWS).map(([l, X]) => row(`l|${lc}|${l}`, `<b>${X.name}</b>`, ` · ${esc(X.text)}`)).join('') || none}${row('x|', '<b>Revenir à la loi du royaume</b>')}` : ''}<div class="btns"><button class="primary" data-act="massClose">Fermer</button></div></div>`;
  }
  /** Les tronçons qui touchent les lieux de la sélection. */
  massRoads() { const S = new Set(this.massIds); return this.g.myRoads().filter((r) => S.has(r.a) || S.has(r.b)); }
  showMass(ids, title) { this.massIds = [...ids]; this.massT = title; const md = $('modal'); md.hidden = false; if (this.rM) this.rM.id = null; this.massWrite(); }
  massWrite() { (this.rM ||= new Reste($('modal'))).write(`mass|${this.massT}`, 'mass', this.massHtml(), { scroller: () => $('modal').querySelector('.dlg') }); }
  /** Ordres donnés à toutes les armées de terre. */
  massArmyHtml() {
    const g = this.g, n = g.massArmies().length; if (n < 2) return ''; const row = (k, t, sub) => { const p = g.armyPlan(k); return p.n ? `<div class="row"><span class="grow"><b>${t}</b><small class="muted">${pl(p.n, 'armée')}${p.cost ? ` · ${n0(p.cost)} or` : ''} · ${sub}</small></span><button class="mini" data-act="armyDo" data-k="${k}">Ordonner</button></div>` : ''; };
    return `<details class="eco" ${this.armyOpen ? 'open' : ''}><summary data-act="armyTog"><b>Ordres à toutes les armées</b> <small class="muted">${n} armées</small></summary>${row('e|', 'Rééquiper', 'celles qui sont dans vos villes')}${['drill', 'camp', 'amb', 'evit'].map((k) => row(`task|${k}`, TASKS[k].name, TASKS[k].text)).join('')}${row('free|', 'Lever les postures', 'elles attendent vos ordres')}${row('stop|', 'Arrêter la marche', 'elles s’arrêtent au prochain lieu')}</details>`;
  }
  tPalais() {
    const g = this.g, me = g.player, p = this.me(), c = g.capitalOf(me); if (c == null) return '<p class="muted">Vous n’avez pas de capitale.</p>';
    const cap = g.sites[c], L = p.palace || {}, cult = g.cultOf(me), lvl = (n) => '●'.repeat(n) + '○'.repeat(3 - n);
    let b = `<div class="row link" data-act="goCap" data-i="${c}"><span>${ICON.crown} <b>${esc(cap.name)}</b><br><small class="muted">${p.move ? `la cour part pour ${esc(g.sites[p.move.to].name)}, encore ${p.move.left} mois ; palais fermé` : 'Pour déplacer la capitale, ouvrez la ville choisie'}</small></span><span>›</span></div>`;
    b += `<h4>Palais <small class="muted">${Object.keys(L).length} / ${g.palaceSlots(me)} bâtiments</small></h4>`;
    if (p.palaceQ) b += `<div class="row"><small class="fx">Chantier : ${esc(g.palNom(p.palaceQ.k))}, encore ${p.palaceQ.left} mois</small></div>`;
    b += g.palaceChoices(me).sort((x, y) => (L[y] || 0) - (L[x] || 0)).map((k) => { const D = PALACE[k], n = L[k] || 0, q = g.canPalace(k); return `<div class="row"><span>${palImg(k, g.paysEu(me), cult)}<b>${esc(g.palNom(k))}</b> <small>${lvl(n)}${D.cult ? ' · ' + D.cult.map((x) => esc(CULTURES[x].short)).join(', ') : ''}</small><br>${n ? `<small class="fx">${esc(D.text(n))}</small>` : ''}${n < 3 ? `${n ? '<br>' : ''}<small class="fx nx">${n ? 'puis ' : ''}${esc(D.text(n + 1))}</small>` : ''}</span><span>${q.ok ? `<button class="mini" data-act="palace" data-k="${k}">${n ? 'Améliorer' : 'Bâtir'} · ${n0(q.cost)} or · ${q.months} mois</button>` : `<small class="why">${esc(q.reason)}</small>`}${n && p.palaceQ?.k !== k ? `<button class="mini bad" data-act="raze" data-k="${k}">Raser</button>` : ''}</span></div>`; }).join('');
    b += '<p class="muted small">Si la capitale tombe, chaque bâtiment perd un niveau. Un grand monument dans la capitale ouvre une cinquième place.</p>';
    const a = g.canAdopt(me), sh = g.cultureShare(me);
    b += `<h4>Culture de la cour : ${esc(CULTURES[cult].name)}</h4><p class="muted small">Votre population : ${Object.entries(sh).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `${esc(CULTURES[k].name)} ${Math.round(v * 100)} %`).join(' · ')}</p>`;
    b += p.acc ? `<div class="row"><small class="fx">La cour adopte la culture ${esc(CULTURES[p.acc.cult].name.toLowerCase())} : encore ${p.acc.left} mois.</small></div>` : `<div class="row"><small class="fx">Adopter la culture de la capitale${a.ok ? ` (${esc(CULTURES[a.cult].name.toLowerCase())})` : ''} : ces habitants vous acceptent comme un des leurs, mais ceux de votre ancienne culture vous verront comme un étranger.${POLITIES[me].culture === 'eu' ? ' La métropole cessera de vous soutenir.' : ''}</small>${a.ok ? `<button class="mini" data-act="adopt">Adopter · ${n0(a.cost)} or · 24 mois</button>` : `<small class="why">${esc(a.reason)}</small>`}</div>`;
    const cur = p.flag || POLITIES[me].flag || 'solid:#1f6b3a|star:#ffffff', D = this.flagDraft || (this.flagDraft = cur), [f1, f2] = D.split('|'), [pat, cs] = f1.split(':'), cols = cs.split(','), ch = f2 ? f2.split(':') : ['', '#ffffff'];
    b += `<h4>Drapeau</h4><div class="btns">${[null, ...g.flagIdeas(me)].map((s) => `<button data-act="flagPick" data-s="${s || ''}"><img class="flag" src="${s ? specURL(s) : flagURL(me, POLITIES[me].css)}"></button>`).join('')}</div>`;
    b += `<div class="row"><img src="${specURL(D)}" style="width:108px;height:72px"><button class="mini" data-act="flagSet">Hisser ce drapeau</button></div>`;
    b += `<small class="muted">Motif</small><div class="btns">${FLAG_PATS.map(([k, n]) => `<button class="${k === pat ? 'on' : ''}" data-act="flagPart" data-w="pat" data-v="${k}">${n}</button>`).join('')}</div><small class="muted">Emblème</small><div class="btns">${FLAG_EMB.map(([k, n]) => `<button class="${k === ch[0] ? 'on' : ''}" data-act="flagPart" data-w="emb" data-v="${k}">${n}</button>`).join('')}</div>`;
    b += [0, 1, 2, 'e'].filter((i) => i === 'e' ? ch[0] : i < (FLAG_N[pat] || 1)).map((i) => `<div class="row"><small class="muted">${i === 'e' ? 'Emblème' : 'Couleur ' + (i + 1)}</small><span>${FLAG_COLS.map((x) => `<button class="mini" data-act="flagPart" data-w="${i}" data-v="${x}" aria-label="couleur" style="background:${x};min-width:24px;min-height:28px;margin:1px;border:2px solid ${(i === 'e' ? ch[1].split(',')[0] : cols[i]) === x ? '#f4c542' : 'transparent'}"></button>`).join('')}</span></div>`).join('');
    return b + (p.flag ? '<div class="btns"><button data-act="flagReset">Reprendre le drapeau d’origine</button></div>' : '');
  }
  /** Routes marchandes : en cours, puis à ouvrir. Une idée est gardée le temps du mois. */
  tradeIdeasNow() { const g = this.g, k = `${g.t}|${g.routesOf(g.player).length}|${(g._pv || 0)}|${g._ov}`; if (!this._ti || this._ti.k !== k) this._ti = { k, L: g.tradeIdeas(g.player, 6, 10) }; return this._ti.L; }
  /** Un tronçon : état, charge, chantier possible. */
  roadRow(r, from = null) {
    const g = this.g, S = g.sites, me = g.player, x = g.roadUse(r), u = g.roadUp[Math.min(r.a, r.b) * 4096 + Math.max(r.a, r.b)], o = from == null ? null : S[from === r.a ? r.b : r.a], mine = S[r.a].owner === me || S[r.b].owner === me, w = mine && !u?.left && r.l < g.roadMax(r) ? g.roadWhy(r, me) : null, up = mine && !u?.left && r.l < g.roadMax(r);
    return `<div class="row"><span class="grow"><b>${o ? esc(g.nomLieu(o)) : `${esc(g.nomLieu(S[r.a]))} – ${esc(g.nomLieu(S[r.b]))}`}</b> <small>${ROAD[r.l].name.toLowerCase()} · ${n0(r.km)} km${r.rough ? ' de montagne' : ''}</small><small class="${x.u > 1 ? 'neg' : 'muted'}">charge ${n0(x.l)} / ${n0(x.cap)}${x.u > 1 ? ' : encombrée' : ''}${u?.left ? ` · travaux ${u.left} mois` : ''}</small></span>${up ? `<button class="mini ${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''} data-act="roadUp" data-a="${r.a}" data-b="${r.b}">${ROAD[r.l + 1].name} · ${n0(g.roadCost(r))} or</button>` : ''}</div>`;
  }
  /** Bouton pour relever tout un trajet d'un cran. */
  roadPlanBtn(path, kind, id) {
    const g = this.g, x = g.roadPlan(path); if (!x.L) return x.reason === 'Travaux en cours' ? '<small class="muted">Travaux en cours sur ce trajet.</small>' : '';
    return `<div class="btns"><button data-act="roadPath" data-k="${kind}" data-id="${esc(String(id))}" class="${x.ok ? '' : 'dis'}" ${x.ok ? '' : `data-why="${esc(x.reason)}"`}>Consolider le trajet · ${n0(x.cost)} or<br><small>${pl(x.L.length, 'tronçon')} de ${ROAD[x.lv - 1].name.toLowerCase()} à ${ROAD[x.lv].name.toLowerCase()}, ${x.left} mois${x.net ? ` · moitié payée par ${esc(NETS[x.net].full)}` : ''}${x.ok ? '' : ` · ${esc(x.reason)}`}</small></button></div>`;
  }
  /** Durée d'un trajet marchand, et ce que sa rapidité change à la vente. */
  viteTxt(x) { const g = this.g, tm = x.path ? g.tempsMarchand(x.path) : x.tm; if (!(tm > 0)) return ''; const m = g.moisMarchand(tm), v = Math.round(100 * (g.rapidite(x.res, x.a, x.b, tm, !!x.mk) - 1)); return `, ${m < 0.95 ? `${Math.max(1, Math.round(m * 30))} jours` : `${String(Math.round(m * 10) / 10).replace('.', ',')} mois`}${Math.abs(v) >= 2 ? ` (<span class="${v > 0 ? 'pos' : 'neg'}">${v > 0 ? `rapide : +${v}` : `lent : −${-v}`} %</span>)` : ''}`; }
  /** Où les marchandises d'un trajet coincent. */
  jamTxt(j) { if (!j || j.k > 0.97) return ''; const S = this.g.sites, p = Math.round(100 * (1 - j.k)); return ` · <span class="neg">−${p} %, ${j.p != null ? `port de ${esc(S[j.p].name)} saturé` : `encombré entre ${esc(this.g.nomLieu(S[j.r[0]]))} et ${esc(this.g.nomLieu(S[j.r[1]]))}`}</span>`; }
  /** État des routes du royaume : ce qui coince, et tout élargir d'un geste. */
  roadsHtml() {
    const g = this.g, me = g.player, J = g.jams(me), x = g.jamPlan(me), P = [...(g.portLoad || [])].filter(([i, l]) => g.sites[i].owner === me && l > g.portCap(i)).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return `<h4>État de vos routes</h4><p class="muted small">Convois d’armée, marchands et grain se partagent la capacité de chaque route ; les convois passent d’abord. Les marchands prennent le chemin le plus rapide et vendent mieux ce qui arrive vite, surtout les produits précieux : bonnes routes, relais, barges et ports les attirent. Les armées aussi y marchent plus vite, avec moins de pertes. En mer, tout dépend des ports et des navires.</p>`
      + (J.length ? J.slice(0, 6).map(([r]) => this.roadRow(r)).join('') + (x.L.length > 1 ? `<div class="btns"><button class="primary" data-act="roadJams">Élargir ${x.L.length} tronçons encombrés · ${n0(x.cost)} or</button></div>` : '') : '<p class="small pos">Aucune route encombrée.</p>')
      + P.map(([i, l]) => `<div class="row link" data-act="goSite" data-i="${i}"><span>Port de ${esc(g.sites[i].name)}<small class="neg">charge ${n0(l)} / ${n0(g.portCap(i))} : agrandissez le port ou amenez des navires</small></span><span>›</span></div>`).join('');
  }
  /** Montre une route marchande sur la carte, avec le lieu de la dernière attaque. */
  showRoute(r) { const g = this.g, h = r.hit && g.t - r.hit.t <= 12 ? r.hit : null; g.selected = null; this.closeSheet(); this.voieShow = { path: r.path, et: [r.a, ...(h ? [h.s] : []), r.b] }; this.voieFit(); this.toast(`${g.routeName(r)}${h ? ` · attaquée près ${deLieu(g.sites[h.s].name)}` : ''}`, 4000); this.renderer.requestDraw(); }
  /** Ce que les corsaires ont pris sur cette route depuis un an. */
  hitTxt(r) { const g = this.g, h = r.hit; if (!h || g.t - h.t > 12) return ''; const s = g.sites[r.a], n = g.sites.length, i = r.path.find((u) => u >= n), port = i != null ? g.sites[i % n] : s; return `<br><span class="neg">Corsaires (${esc(g.polityName(h.o))}), ${this.warWhen(h.t)} : ${n0(h.n)} or pris près ${esc(deLieu(g.sites[h.s].name))}${h.c > 1 ? ` · ${h.c} attaques, ${n0(h.sum)} or en tout` : ''}.</span> <span class="muted">${port.owner === g.player ? `Des navires de guerre à quai ${esc(aLieu(port.name))}, ou une flotte en patrouille, la protégeraient.` : 'Une flotte en patrouille la protégerait.'}</span>`; }
  routeRow(x, right, sub) { const g = this.g, S = g.sites, B = S[x.b], me = g.player; return `<div class="row"><span class="grow">${resImg(x.res)}<b>${RESOURCES[x.res].name}</b> <small>${esc(S[x.a].name)} → ${esc(g.destName(x))}${x.mk ? ` (par ${esc(B.name)})` : B.owner && B.owner !== me ? ` (${esc(POLITIES[B.owner].short)})` : ''}</small><br><small class="fx">${x.sea ? 'par mer' : 'par caravane'}, ${n0(x.km)} km${this.viteTxt(x)} · ${sub}</small></span>${right}</div>`; }
  tradeHtml() {
    if (this.g.regle >= 2) return this.tradeHtml2();
    const g = this.g, me = g.player, P = this.me(), L = g.routesOf(me), max = g.tradeMax(me), K = g.tradeMarket();
    let b = `<div class="stats"><div><i>Vos marchands</i><b class="pos">${sgn(P.tradeR || 0)}</b></div><div><i>Péages reçus</i><b class="pos">${sgn(P.tollIn || 0)}</b></div><div><i>Routes</i><b>${L.length} / ${max}</b></div></div>`;
    b += '<h4>Vos marchands</h4>' + (L.map((r, k) => { const x = g.tradeRun(me, r, K), pay = x.pay.reduce((a, y) => a + y[1], 0), who = [...new Set(x.pay.map((y) => POLITIES[y[0]].short))].slice(0, 3).join(', '); return this.routeRow(r, `<span class="btns col"><button class="mini" data-act="routeMap" data-k="${k}">Carte</button><button class="mini bad" data-act="closeRoute" data-k="${k}">Fermer</button></span>`, x.stop ? `<span class="neg">${esc(x.stop)}</span>` : `<b class="pos">+${n0(x.v)} or</b> par mois${this.jamTxt(x.jam)}${pay >= 0.5 ? `, après ${n0(pay)} de péages (${esc(who)})` : ''}${r.food >= 0.5 ? ` · ${n0(r.food)} vivres livrés` : ''}${this.hitTxt(r)}`) + (x.jam?.r && x.jam.k < 0.9 ? this.roadPlanBtn(r.path, 'r', k) : ''); }).join('') || '<p class="muted small">Aucune route ouverte.</p>');
    b += '<h4>À ouvrir</h4>' + (L.length >= max ? '<p class="muted small">Tous vos marchands sont occupés. De grandes villes et de meilleurs ports permettent plus de routes (14 au plus).</p>' : this.tradeIdeasNow().map((x, k) => this.routeRow(x, `<button class="mini ${P.gold < x.cost ? 'dis' : ''}" data-act="openRoute" data-k="${k}">Ouvrir · ${x.cost} or</button>`, `<b class="pos">+${n0(x.v)} or</b> par mois${this.jamTxt(x.jam)}`)).join('') || '<p class="muted small">Aucun débouché : exploitez des ressources et ouvrez des ambassades chez les pays qui ont de grandes villes.</p>');
    b += `<div class="row"><small class="fx">Vos marchands gèrent les routes : ils ouvrent, ferment et remplacent</small><button class="mini" data-act="autoTrade">${P.autoTrade ? 'Reprendre la main' : 'Déléguer'}</button></div>`;
    b += `<h4>Vos péages</h4><div class="seg">${TOLLS.map(([n, r], i) => `<button data-act="toll" data-v="${i}" class="${(P.toll ?? 1) === i ? 'on' : ''}">${n} · ${Math.round(r * 100)} %</button>`).join('')}</div><p class="muted small">Prélevés sur les marchands étrangers qui traversent vos terres ou vos détroits. Trop lourds, ils passent ailleurs ; des voies plus rapides en font venir.</p><div class="btns"><button data-act="logi" data-m="mar">🧭 Attirer des marchands<br><small>leurs chemins, et les ouvrages qui en feraient venir</small></button></div>`;
    const T = [...(g.traffic || [])].filter(([i]) => g.sites[i].owner === me && g.sites[i].kind === 'ville').sort((x, y) => y[1] - x[1]).slice(0, 5);
    if (T.length) b += '<h4>Vos carrefours</h4>' + T.map(([i, v]) => `<div class="row link" data-act="goSite" data-i="${i}"><small>${esc(g.sites[i].name)}</small><small class="muted">${n0(v)} or de marchandises par mois</small></div>`).join('');
    return b + '<p class="muted small">Un produit rare, vendu loin, dans une grande ville, rapporte plus ; le vendre partout fait baisser son prix. Les navires à quai au port de départ protègent des corsaires. La neige ferme certains cols en hiver.</p>';
  }
  /** Détroits et expédition de prestige. */
  straitsHtml() {
    const g = this.g, me = g.player, P = this.me(), ex = g.canExped(me);
    let b = '<h4>Détroits</h4>';
    b += g.straitList().map((s) => { const h = (g.straitHold || {})[s.index]; return `<div class="row"><small>${esc(s.name)}</small><small class="${h === me ? 'pos' : 'muted'}">${h ? esc(g.polityName(h)) : 'libre'}</small></div>`; }).join('');
    b += '<p class="muted small">Le maître d’un détroit touche 15 or par mois et le péage des navires marchands étrangers. Il faut y tenir le port le plus fort (niveau 2 au moins).</p>';
    b += `<h4>Expédition de prestige</h4><div class="row"><small class="fx">${P.exped ? `La flotte rentre dans ${EXPED_MONTHS - (g.t - P.exped.t)} mois.` : 'Visite 8 royaumes côtiers : relations +18, réputation +8, présents et parfois de nouveaux tributaires.'}</small>${P.exped ? '' : ex.ok ? `<button class="mini" data-act="exped">Envoyer · ${n0(EXPED_COST)} or</button>` : `<small class="why">${esc(ex.reason)}</small>`}</div>`;
    return b;
  }
  /** Confréries marchandes : opinion, présence, statut, prêt, expulsion. */
  /** Confréries qui vous demandent une guerre, ou qui en préparent une contre vous. */
  pleaHtml() {
    const g = this.g, me = g.player; return Object.keys(NETS).map((k) => { const x = g.nets[k].plea; if (!x) return '';
      if (x.foe === me) return `<div class="warn">${esc(NETS[k].full)} réunissent des fonds pour payer une guerre contre vous${x.due > g.t ? `, encore ${x.due - g.t} mois` : ''}. Accordez-leur le statut de protégés pour y mettre fin.</div>`;
      return x.ask ? `<div class="card netc" style="${netBg(k)}"><b>${esc(NETS[k].full)}</b><br><small>${esc(g.polityName(x.foe))} les a maltraités. Ils vous offrent ${n0(g.pleaGold(k))} or pour lui déclarer la guerre et la mener un an au moins. Réponse attendue sous ${x.ask - g.t} mois.</small><div class="btns"><button data-act="pleaYes" data-k="${k}" class="danger">Accepter · guerre</button><button data-act="pleaNo" data-k="${k}">Refuser</button></div></div>` : ''; }).join('');
  }
  netsHtml() {
    const g = this.g, me = g.player; g.netSizes(); const P = this.me();
    return `<h4>Confréries marchandes</h4><p class="muted small">Onze réseaux, par mer et par la route de la soie. Leurs communautés se parlent : ce que vous faites à l’une se sait partout. Elles vous rapportent ${n0(P.netG || 0)} or par mois. Pour en faire venir une tout de suite, ouvrez sa fiche et payez ses privilèges. Une confrérie puissante que l’on chasse ou écrase paie un autre royaume pour la venger.</p>` + this.confDemHtml() + this.pleaHtml() + this.allieesHtml() + Object.entries(NETS).map(([k, N]) => {
      const n = g.nets[k], z = g.netIn(k, me), o = Math.round(g.netOp(k, me)), pol = g.netPol(k, me), ban = g.netBanned(k, me), H = Object.keys(n.com).filter((i) => g.portHolder(+i) === k), w = g.canLoan(k), pb = (q) => { const y = g.canNetPol(k, q); return `<button data-act="netPol" data-k="${k}" data-p="${q}" class="${pol === q && !ban ? 'on' : y ? 'dis' : ''}" ${y ? `data-why="${esc(y)}"` : ''}>${NETPOL[q][0]}${q === 'charte' && pol !== q ? ` · ${g.charterCost(k, me)} or` : ''}</button>`; };
      return `<details class="eco netd" id="net_${k}"><summary style="${netBg(k)}"><b>${esc(N.full)}</b> <small class="${o < 0 ? 'neg' : 'pos'}">${o > 0 ? '+' : ''}${o}</small> <small class="muted">${ban ? `expulsés, encore ${n.ban[me] - g.t} mois` : z ? NETPOL[pol][0].toLowerCase() : 'absents de chez vous'}</small></summary><p class="small">${esc(N.text)}<br><small class="muted">Produits : ${N.res.map((r) => RESOURCES[r].name.toLowerCase()).join(', ')}</small></p><p class="small">Présents dans ${Object.keys(n.com).length} villes, dont ${Object.keys(n.com).filter((i) => g.sites[i].owner === me).length} à vous${H.length ? `. Tiennent le quartier de ${H.slice(0, 8).map((i) => esc(g.sites[i].name)).join(', ')}${H.length > 8 ? '…' : ''}` : ''}.</p>${this.confApportHtml(k)}${this.confHtml(k)}
        <div class="seg">${pb('charte')}${pb('tol')}${pb('taxe')}</div><p class="muted small">Protégés (charte) : culte libre, quartier protégé, droits réduits. Routes +12 %, achats −30 %, nouvelles de leurs villes, prêts.${g.regle >= 2 ? ' Deux alliées au plus ; leurs deux rivales perdent 10 de confiance.' : ''} Surtaxés : plus d’or tout de suite, mais la confiance tombe et ils s’en vont.</p>
        ${((c, w) => (c ? `<div class="btns"><button class="${w ? 'dis' : 'primary'}" ${w ? `data-why="${esc(w)}"` : ''} data-act="netForce" data-k="${k}">Installer à ${esc(c.name)} · ${n0(g.forceCost(k, c.index))} or</button></div>` : `<p class="muted small">${esc(w || '')}</p>`))(g.forceCity(k), g.canForce(k))}
        <div class="btns">${n.loan ? `<button data-act="netDrop" data-k="${k}" class="danger">Ne plus rembourser · ${ban ? 'suspendu, ' : ''}${n.loan.pay} or, encore ${n.loan.left} mois</button>` : `<button data-act="tab" data-t="dettes">Emprunter</button>`}${z ? `<button class="danger" data-act="netExpel" data-k="${k}">Expulser · ${n0(g.seizeGold(k, me))} or saisis</button>` : ''}</div>
        <details class="eco"><summary><small>L’histoire</small></summary><p class="small">${esc(N.notice)}</p><p class="muted small">À lire : ${esc(N.lire)}</p></details></details>`;
    }).join('');
  }
  /** Les quartiers d'une ville, un par peuple : image selon la richesse, répétée selon la taille, raisons et décisions. */
  quartiersHtml(s, own) {
    const g = this.g, me = g.player, P = Math.round(g.cityPros(s)), nm = (c) => esc(g.cultName(c)), h = g.portHolder(s.index), col = (v) => (v < 28 ? 'neg' : v >= 50 ? 'pos' : ''), dots = (n) => `${'●'.repeat(n)}${'○'.repeat(4 - n)}`, size = (q) => { const k = q.n * s.pop; return k < 300 ? 1 : k < 1000 ? 2 : k < 2500 ? 3 : 4; }, why = (L) => L.map(([n, v]) => `<small class="${v < 0 ? 'neg' : 'pos'}">${esc(n)} ${v > 0 ? '+' : '−'}${Math.abs(Math.round(v)) || 1}</small>`).join(' · ');
    let b = `<h4>Quartiers <small class="muted">prospérité de la ville : ${P}, ${PROS[prosLv(P) - 1][1]}</small></h4><div class="qstrip">${s.qs.map((q) => `<span class="qs${size(q)}">${popImg(q.c, prosLv(q.p), g.paysEu(s.owner)).repeat(size(q))}</span>`).join('')}${h ? `<span class="qs1">${quartImg(h, g.quartLv(s.index))}</span>` : ''}</div>`;
    b += s.qs.map((q) => {
      const id = `${s.index}|${q.c}`, on = this.openQ === id, lv = prosLv(q.p), aim = g.prosAim(s, q), tr = aim > q.p + 2 ? '<span class="pos">▲</span>' : aim < q.p - 2 ? '<span class="neg">▼</span>' : '', k = s.owner ? g.lawOf(s.owner, q.c, s) : 'egal'; let x = `<details class="eco qd" ${on ? 'open' : ''}><summary data-act="qTog" data-id="${id}"><b>${nm(q.c)}</b> <small class="muted">${Math.max(1, Math.round(q.n * 100))} % · ${n0(q.n * s.pop)} hab.</small><br><small>${dots(lv)} ${PROS[lv - 1][1]} <b>${Math.round(q.p)}</b> ${tr} · humeur <span class="${col(q.m)}">${Math.round(q.m)}</span>${k !== 'egal' ? ` · ${LAWS[k].name.toLowerCase()}` : ''}</small></summary>`;
      if (on) {
        x += `<p class="small">Propre à ce quartier : ${why(g.quarterParts(s, q)) || 'rien de particulier'}</p>`;
        if (own) {
          x += `<small class="muted">Leur statut ici${s.law?.[q.c] ? ' (exception)' : ', comme dans tout le royaume'}</small><div class="seg law">${Object.entries(LAWS).map(([l, L]) => { const w = g.canLaw(q.c, l, me, s.index); return `<button data-act="qLaw" data-c="${q.c}" data-k="${l}" data-i="${s.index}" class="${k === l ? 'on' : w ? 'dis' : ''}" ${w && k !== l ? `data-why="${esc(w)}"` : ''}>${L.name}</button>`; }).join('')}</div><p class="muted small">${esc(LAWS[k].name)} : ${esc(LAWS[k].text)}.</p>`;
          if (s.law?.[q.c]) x += `<div class="btns"><button data-act="qLawOff" data-c="${q.c}" data-i="${s.index}">Reprendre la loi du royaume</button></div>`;
          const D = q.c !== g.cultOf(me) || s.qs.length > 1 ? g.deportPlan(s.index, q.c) : null, w = D && g.canDeport(s.index, q.c); if (D && D.to && D.men >= 30) x += `<details class="eco"><summary><small class="neg">Déplacer de force…</small></summary><p class="small">La moitié du quartier, ${n0(D.men)} personnes, serait conduite vers ${esc(D.to.name)}. Une sur quatre n’y arriverait pas. Vous y perdriez : ${n0(D.cost)} or, 12 de réputation, 25 d’acceptation chez ce peuple, la confiance des confréries, et la ville s’appauvrirait. Aucun gain d’or.</p><div class="btns"><button data-act="deport" data-c="${q.c}" data-i="${s.index}" class="danger ${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''}>Ordonner la déportation</button></div></details>`;
        }
      }
      return x + '</details>';
    }).join('');
    b += `<details class="eco"><summary><small>Ce qui fait vivre toute la ville</small></summary><p class="small">${why(g.prosParts(s))}</p><p class="muted small">Chaque quartier part de ce total, puis s’en écarte selon sa situation. Un quartier riche paie plus d’impôts, attire du monde et donne de meilleures recrues. Un écart de plus de 30 points crée des jalousies.</p></details>`;
    if (own) { const n = g.settleSize(me), w = g.canSettle(s.index, me); b += `<div class="row"><small class="fx">Colons de votre peuple (${nm(g.cultOf(me))}) : ${n0(Math.floor(g.polities[me].col || 0))} volontaires. Les autres quartiers s’en inquiètent deux ans.</small><button class="mini ${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''} data-act="settle" data-i="${s.index}">Installer ${n0(Math.max(n, SETTLE_MIN))} · ${n0(g.settleCost(Math.max(n, SETTLE_MIN)))} or</button></div>`; }
    if (own && s.cm > 0) b += `<p class="small">Une nouvelle majorité s’installe : dans ${60 - s.cm} mois, la ville prendra la culture ${esc(CULTURES[s.qs[0].c].name.toLowerCase())}.</p>`;
    return b;
  }
  /** Tous les peuples du royaume : part, prospérité, humeur, statut. */
  peuplesHtml() {
    const g = this.g, me = g.player, L = g.peoplesOf(me); if (!L.length) return '';
    return `<details class="eco" ${this.peupOpen ? 'open' : ''}><summary data-act="peupTog"><b>Peuples du royaume</b> <small class="muted">${pl(L.length, 'peuple')}</small></summary><p class="muted small">Le statut vaut pour tout le royaume ; une ville peut faire exception depuis sa fiche. On ne le change qu’une fois par an. Les pays de même culture vous regardent faire.</p>${L.map((e) => { const k = g.lawOf(me, e.c), lv = prosLv(e.p); return `<div class="card">${popImg(e.c, lv)}<b>${esc(g.cultName(e.c))}</b> <small class="muted">${e.share < 0.01 ? 'moins de 1' : Math.round(e.share * 100)} % · ${n0(e.pop)} hab.</small><br><small>Prospérité <b>${Math.round(e.p)}</b> (${PROS[lv - 1][1]}) · humeur <span class="${e.m < 28 ? 'neg' : ''}">${Math.round(e.m)}</span></small><br><small class="muted">${pl(e.n, 'ville')}${e.best ? ` · surtout <a data-act="goSite" data-i="${e.best[1]}">${esc(g.sites[e.best[1]].name)}</a>` : ''}</small><div class="seg law">${Object.entries(LAWS).map(([l, X]) => { const w = g.canLaw(e.c, l, me); return `<button data-act="qLaw" data-c="${e.c}" data-k="${l}" class="${k === l ? 'on' : w ? 'dis' : ''}" ${w && k !== l ? `data-why="${esc(w)}"` : ''}>${X.name}</button>`; }).join('')}</div><small class="fx">${esc(LAWS[k].text)}</small></div>`; }).join('')}<p class="small">Colons volontaires : <b>${n0(Math.floor(g.polities[me].col || 0))}</b> sur ${n0(g.poolMax(me))}, environ +${g.poolGain(me).toFixed(1).replace('.', ',')} par mois. ${g.cultOf(me) === 'eu' ? 'Plus vos comptoirs sont riches, plus la métropole vous envoie du monde.' : 'Ils viennent des quartiers prospères de votre peuple.'} Installez-les depuis la fiche d’une ville.</p></details>`;
  }
  /** Le quartier marchand d'une ville : son niveau, la confrérie qui le tient, celles qui y passent, et celles que l'on peut inviter. */
  quartHtml(s) {
    const g = this.g, own = s.owner === g.player, h = g.portHolder(s.index), inv = (g.netInv || []).find((x) => x.i === s.index), dot = (k) => `<span class="dotp" style="background:${NETS[k].col}"></span>`; let b = '';
    if (h) {
      const lv = g.quartLv(s.index), O = g.netsAt(s.index).filter(([k]) => k !== h);
      b += `<div class="card netc" style="${netBg(h)}">${quartImg(h, lv)}<b>${['', 'Échoppes', 'Quartier marchand', 'Grand quartier marchand', 'Place de commerce'][lv]}</b> <small>${'●'.repeat(lv)}${'○'.repeat(4 - lv)}</small><br><small>${dot(h)}Tenu par ${esc(NETS[h].full)}</small><br><small class="muted">Activité : ${n0(g.quarts?.[s.index] ?? g.cityBusy(s))} or par mois</small></div>`;
      if (O.length) b += O.map(([k]) => { const w = own ? g.canHold(k, s.index) : 'x'; return `<div class="row"><small>${dot(k)}Aussi présents : ${esc(NETS[k].name)}</small>${own ? `<button class="mini ${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''} data-act="netHold" data-k="${k}">Leur confier le quartier · ${g.holdCost(k, s.index)} or</button>` : ''}</div>`; }).join('');
    }
    if (inv) b += `<p class="small">${dot(inv.k)}${esc(NETS[inv.k].name)} en route, encore ${inv.left} mois.</p>`;
    else if (own && g.isHub(s)) {
      const L = Object.keys(NETS).filter((k) => !g.nets[k].com[s.index]).map((k) => [k, g.canInvite(k, s.index)]).filter(([, w]) => !w || !/Trop loin|port ou|que dans un port/.test(w));
      if (L.length) b += `<details class="eco"><summary><b>Inviter une confrérie</b></summary>${L.map(([k, w]) => `<div class="row"><small>${dot(k)}${esc(NETS[k].full)}</small><button class="mini ${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''} data-act="netInvite" data-k="${k}">Inviter · ${g.inviteCost(k, s.index)} or</button></div>`).join('')}<p class="muted small">Elles viennent en six mois, et seulement là où leurs routes peuvent mener.</p></details>`;
    }
    return b ? '<h4>Quartier marchand</h4>' + b : '';
  }
  /** Ce que l'on fait venir de l'étranger : contrats en cours, puis ce que réclament les factions. */
  tAchats() {
    const g = this.g, me = g.player, P = this.me(), F = [...new Set(g.courtOf(me).map((x) => x.fam))].map((f) => [f, g.famJoy(me, f) < 2 ? g.famClaim(me, f) : null]).filter(([, c]) => c);
    return '<p class="muted small">Un produit que vous ne tirez pas de vos terres peut s’acheter à un royaume joignable. Les factions en réclament ; il compte aussi pour vos avantages.</p><h4>Vos achats</h4>' + ((P.imports || []).length ? P.imports.map((x) => `<div class="row">${resImg(x.res)}<span class="grow">${RESOURCES[x.res].name} <small class="muted">de ${esc(g.sites[x.site].name)} · ${g.importCost(me, g.sites[x.site], x.km)} or par mois</small></span><button class="mini bad" data-act="noImport" data-r="${x.res}">Arrêter</button></div>`).join('') : '<p class="muted small">Aucun contrat pour l’instant.</p>')
      + (F.length ? '<h4>Réclamés à la cour</h4>' + F.map(([f, c]) => `<div class="row">${resImg(c.res)}<span class="grow">${RESOURCES[c.res].name} <small class="muted">${esc(facNom(f, this.g.player))}</small></span>${c.from ? `<button class="mini" data-act="import" data-r="${c.res}">De ${esc(POLITIES[c.from].short)} · ${c.cost} or</button>` : '<small class="muted">aucun vendeur joignable</small>'}</div>`).join('') : '');
  }
  tCommerce() { this.g.refreshNat(); return this.tradeHtml(); }
  /** Chantiers groupés : tout le royaume, un niveau précis, ou un itinéraire. */
  bulkRoads(k) { const g = this.g; if (k === 'path') return this.itiA != null && this.itiB != null ? g.landPath(+this.itiA, +this.itiB) : []; const L = g.myRoads(); return k === 'all' ? L : L.filter((r) => r.l === +k); }
  bulkBtn(k, label) {
    const x = this.g.bulkPlan(this.bulkRoads(k)); if (!x.open.length) return '';
    return `<div class="btns"><button data-act="roadBulk" data-k="${k}">${label}<br><small>${pl(x.open.length, 'tronçon')} · ${n0(x.full)} or</small></button></div>`;
  }
  bulkRoadsHtml() {
    const g = this.g, S = g.sites, mine = S.filter((s) => s.owner === g.player && s.kind !== 'mer' && !g.cachee(s)).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    for (const k of ['itiA', 'itiB']) if (this[k] != null && S[this[k]]?.owner !== g.player) this[k] = null;
    const sel = (k, label) => `<label class="row"><span>${label}</span><select data-chg="iti" data-k="${k}" style="max-width:70%;font-size:16px"><option value="">Choisir…</option>${mine.map((s) => `<option value="${s.index}" ${String(this[k]) === String(s.index) ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>`;
    let b = '<h4>Améliorer d’un coup</h4><p class="muted small">Chaque bouton relève les tronçons d’un niveau.</p>';
    b += (this.bulkBtn('all', 'Toutes mes routes') + [0, 1, 2, 3].map((l) => this.bulkBtn(l, `${ROAD[l].name} → ${ROAD[l + 1].name}`)).join('')) || '<p class="small muted">Rien à améliorer pour le moment.</p>';
    b += '<h4>Un itinéraire</h4>' + sel('itiA', 'De') + sel('itiB', 'À');
    if (this.itiA != null && this.itiB != null && this.itiA !== this.itiB) { const L = this.bulkRoads('path'); b += !L.length ? '<p class="small muted">Aucun trajet par terre.</p>' : `<p class="small muted">${pl(L.length, 'tronçon')}, ${n0(L.reduce((a, r) => a + r.km, 0))} km : ${[0, 1, 2, 3, 4].map((l) => [l, L.filter((r) => r.l === l).length]).filter((x) => x[1]).map(([l, n]) => `${n} ${ROAD[l].name.toLowerCase()}`).join(', ')}.</p>` + (this.bulkBtn('path', 'Améliorer l’itinéraire') || '<p class="small muted">Déjà au mieux, en travaux ou bloqué.</p>'); }
    return b;
  }
  tVoies() { this.g.refreshNat(); return `<h4>Une route neuve</h4>${this.surCarte('lien', 'Relier deux de vos lieux', `${LIEN.or} or pour 100 km ; elle part de la route la plus proche`)}` + this.conseilsHtml() + this.roadsHtml() + this.bulkRoadsHtml(); }
  tConfreries() { return this.netsHtml(); }
  tVivres() {
    const g = this.g, me = g.player, P = this.me(); let b = '';
    { const cap = g.granCap(me), k = P.stock || 0, q = g.granBuy(me); b += `<h4>Réserve de grain</h4><div class="stats"><div><i>En réserve</i><b>${n0(P.granary || 0)} / ${n0(cap)}</b></div><div><i>Achats du mois</i><b>${n0(q)}</b></div><div><i>Coût</i><b class="${q >= 1 ? 'neg' : ''}">−${n0(q * GRAIN_PRICE)}</b></div></div><div class="seg">${STOCKS.map(([n], i) => `<button data-act="stock" data-v="${i}" class="${k === i ? 'on' : ''}">${n} · ${n0(g.granCap(me, i))}</button>`).join('')}</div>${((r) => (r.q >= 1 ? `<div class="btns"><button class="primary" data-act="buyGrain">Acheter ${n0(r.q)} vivres maintenant · ${n0(r.cost)} or</button></div>` : ''))(g.granRush(me))}<p class="muted small">Elle nourrit vos villes en disette et vos armées au loin. Courante, elle se remplit de vos excédents ; au-delà, vos intendants achètent du grain chaque mois.</p><div class="row"><small class="fx">Garder la moitié pour les armées</small><button class="mini" data-act="granArmy">${P.granArmy ? 'Tout ouvrir' : 'Garder'}</button></div>`; }
    b += `<h4>Excédents de vivres</h4><p class="muted small">Ce que vos greniers ne peuvent plus garder part avec vos marchands : vos villes d’abord, les autres ensuite. ${n0(P.grainQ || 0)} vivres livrés ce mois${P.grainIn >= 0.5 ? `, ${n0(P.grainIn)} or reçus` : ''}${P.grainOut >= 0.5 ? `, ${n0(P.grainOut)} or d’achats` : ''}.</p><div class="row"><small class="fx">Vente à l’étranger</small><button class="mini ${P.grainBan ? '' : 'bad'}" data-act="grainBan">${P.grainBan ? 'Autoriser' : 'Interdire'}</button></div><div class="row"><small class="fx">Achat de grain en cas de famine</small><button class="mini ${P.noGrain ? '' : 'bad'}" data-act="noGrain">${P.noGrain ? 'Autoriser' : 'Interdire'}</button></div>`;
    { const D = Object.keys(g.dry || {}).filter((k) => g.dry[k] > g.t); if (D.length) b += `<p class="small neg">Disette, vivres plus chers : ${D.map((k) => esc(g.regions[k].name)).join(', ')}.</p>`; }
    return b;
  }
  tMer() { const g = this.g, me = g.player, cp = g.cartazPorts(me), P = this.me(); return `<h4>Péage maritime (cartaz)</h4><div class="row"><small class="fx">${cp.length ? `${cp.length} place${cp.length > 1 ? 's' : ''} navale${cp.length > 1 ? 's' : ''} : ${cp.map((s) => esc(s.name)).join(', ')} · +${n0(P.cartazIn || 0)} or par mois` : 'Il faut un port de niveau 3, une défense de niveau 2 et un navire sur place.'}</small><button class="mini ${P.cartaz ? 'bad' : ''}" data-act="cartaz">${P.cartaz ? 'Lever le péage' : 'Imposer'}</button></div><p class="muted small">Les ports étrangers proches vous paient ; un navire en surveille quatre. Vos voisins vous en voudront et auront un motif de guerre.${P.cartazOut ? ` Vous payez vous-même ${n0(P.cartazOut)} or.` : ''}</p>` + this.straitsHtml(); }
  /** Marchés hors carte : portes, prix du moment, et ce que l'on peut y vendre. */
  tMonde() {
    const g = this.g, me = g.player, S = g.sites, mine = g.routesOf(me).filter((r) => r.mk), full = g.routesOf(me).length >= g.tradeMax(me); let b = `<p class="muted small">Des villes lointaines achètent vos produits. Tous les royaumes peuvent y vendre : plus il y a de vendeurs d’un même produit, moins il se paie.</p>`;
    for (const k in MARKETS) {
      const M = MARKETS[k], B = g.farBoard(k), R = mine.filter((r) => r.mk === k), tag = (x) => (x.p >= 1.1 ? 'pos' : x.p < 0.6 ? 'neg' : ''), good = B.goods.filter((x) => x.mine), oth = B.goods.filter((x) => !x.mine);
      b += `<div class="card"><b>${esc(M.name)}</b> <small class="muted">${esc(M.via)}</small><br><small class="fx">${esc(M.text)}</small>${B.gates.map((x) => `<div class="row link" data-act="goSite" data-i="${x.i}"><small>${esc(S[x.i].name)} <span class="muted">· ${S[x.i].owner ? esc(POLITIES[S[x.i].owner].short) : 'libre'}</span></small><small class="${x.why ? 'neg' : 'pos'}">${x.why ? esc(x.why) : 'ouvert'} ›</small></div>`).join('')}`
        + R.map((r) => `<div class="row"><small>${resImg(r.res)}${RESOURCES[r.res].name} de ${esc(S[r.a].name)}</small><small class="${r.stop ? 'neg' : 'pos'}">${r.stop ? esc(r.stop) : `+${n0(r.v || 0)} or`}</small></div>`).join('')
        + (good.length ? `<small class="muted">Vous produisez</small>${good.map((x) => `<div class="row"><span>${resImg(x.r)}${RESOURCES[x.r].name} <small class="muted">${x.n ? pl(x.n, 'royaume') + (x.n > 1 ? ' en vendent' : ' en vend') : 'aucun vendeur'}</small></span><span><small class="${tag(x)}">prix ${Math.round(100 * x.p)} %</small> ${x.own ? '' : `<button class="mini ${full ? 'dis' : ''}" ${full ? 'data-why="Tous vos marchands sont occupés"' : ''} data-act="farBest" data-k="${k}" data-r="${x.r}">Vendre…</button>`}</span></div>`).join('')}` : '<p class="muted small">Vous ne produisez rien de ce qu’on y cherche.</p>')
        + (oth.length ? `<details class="eco"><summary><small>Autres produits demandés</small></summary><p class="small">${oth.map((x) => `${RESOURCES[x.r].name} <span class="${tag(x)}">${Math.round(100 * x.p)} %</span>`).join(' · ')}</p></details>` : '') + '</div>';
    }
    return b;
  }
  /** Aperçu : les grands chiffres, d'où ils viennent, et ce qui attend. */
  tApercu() {
    const g = this.g, me = g.player, P = this.me(), W = g.realmWhy(me), R = g.ecoReport(me), G = R.gold, F = R.food, net = P.net + g.metroSub(me), pct = Math.round(100 * g.points(me) / Math.max(1, g.totalPoints())), tile = (n, v, cls, parts, end = '', txt = '') => `<details class="eco kpi"><summary><span>${n}</span><b class="${cls}">${v}</b></summary>${txt ? `<p class="muted small">${txt}</p>` : ''}${parts.slice(0, 9).map(([a, x]) => `<div class="row"><small>${esc(a)}</small><small class="${x < 0 ? 'neg' : 'pos'}">${sg1(x)}</small></div>`).join('')}${end}</details>`, tone = (v) => (v < 40 ? 'neg' : v > 60 ? 'pos' : '');
    const gold = [['Villes et campagnes', G.taxCity + G.taxRural + G.craft], ['Ports', G.port], ['Exploitations', G.resGold + G.resBase], ['Routes marchandes', G.trade], ['Péages, tributs et dons', G.toll + G.dipIn + G.tribIn + G.grant + G.dom + g.metroSub(me)], ['Armées', -G.units], ['Ouvrages, cultes et routes', -G.up - G.relCost - G.road], ['Administration', -G.admin], ['Cour : salaires et budgets', -G.gens - G.court], ['Achats, ambassades, métropole et tributs', -G.imp - G.emb - G.metro - G.dipOut - G.tribOut - G.grainOut + G.grainIn]].filter(([, v]) => Math.abs(v) >= 0.5).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    return this.aReglerHtml(6)
      + `<h4>Le royaume en chiffres</h4><p class="muted small">Touchez un chiffre pour voir d’où il vient.</p>`
      + tile('Or par mois', sgn(net), net < 0 ? 'neg' : 'pos', gold, '<div class="btns"><button class="mini" data-act="tab" data-t="eco">Tous les comptes</button></div>')
      + tile('Vivres par mois', sgn(F.net), F.net < 0 ? 'neg' : 'pos', [['Cultures et élevages', F.farm], ['Arrière-pays des villes', F.base], ['Population', -F.need], ['Cultes', -F.relFood]].filter(([, v]) => Math.abs(v) >= 0.5), `<div class="row"><small>Réserve d’État</small><small>${n0(F.granary)} / ${n0(F.cap)}</small></div>`)
      + tile('Contentement', Math.round(W.content.v), tone(W.content.v), W.content.parts, '', 'Moyenne de vos lieux, selon leurs habitants. Il glisse peu à peu vers la somme de ces raisons.')
      + tile('Prospérité', Math.round(W.pros.v), tone(W.pros.v), W.pros.parts, '', 'Moyenne de vos quartiers. À 50, l’impôt n’y gagne ni n’y perd.')
      + tile('Loyauté de la cour', Math.round(W.loy.v), tone(W.loy.v), W.loy.parts, '<div class="btns"><button class="mini" data-act="tab" data-t="factions">Factions et budgets</button></div>', 'Moyenne des vôtres. Chaque fiche donne le détail d’une personne.')
      + tile('Réputation', Math.round(P.rep), tone(P.rep), [], '', 'Elle remonte de 0,2 par mois. Guerres sans motif, trahisons, pillages, déportations et piraterie la font baisser ; tenir ses alliances, défendre un peuple frère et ouvrir des routes la relèvent. Elle pèse sur la loyauté et sur les traités.')
      + tile('Poids en Orient', `${pct} %`, '', [], '', 'Vos lieux et leur valeur, comparés à tous les royaumes. À 40 %, vous êtes maître de l’Orient.');
  }
  tEco() {
    const g = this.g; const pid = g.player; const R = g.ecoReport(pid); const G = R.gold; const F = R.food; const P = R.pop;
    const row = (l, v, cls = '', sub = '') => `<div class="row"><span>${l}${sub ? ` <small class="muted">${sub}</small>` : ''}</span><b class="${cls}">${v}</b></div>`;
    const plus = (v) => '+' + n0(v), minus = (v) => '−' + n0(v);
    const CN = { inf: 'Infanterie', cav: 'Cavalerie', art: 'Artillerie', spe: 'Spécialistes', ship: 'Navires' };
    const inc = [['Impôts des villes', G.taxCity, 'population × taux d’impôt × contentement'], ['Impôts des campagnes', G.taxRural, 'lieux sans bâtiment urbain'], ['Ateliers et marchés', G.craft, 'selon le niveau urbain'], ['Ports', G.port, 'droits de quai'], ['Ressources locales', G.resGold, 'exploitations à ressource de valeur'], ['Revenu de base des exploitations', G.resBase, 'niveau × (1 + 5 % par niveau de techno)'], ['Comptoirs', G.comptoir, ''], ['Rançons', G.ransom, 'régions rançonnées'], ['Péages des marchands', G.toll, 'marchandises étrangères de passage'], ['Tributs et péages maritimes', G.dipIn, 'chauth, diwani, cartaz, détroits, régiments loués'], ['Dons et petit commerce', G.grant, 'petits royaumes (8 lieux ou moins)'], ['Domaine du souverain', G.dom, 'perdu si la capitale tombe'], ['Excédents de vivres vendus', G.grainIn, 'embarqués sur les routes marchandes'], ['Routes marchandes', G.trade, 'vos produits vendus au loin'], ['Tributs reçus', G.tribIn, 'vos vassaux'], ['Subside de la métropole', g.metroSub(pid), 'petits royaumes européens (18 lieux ou moins)'], ['Autres', G.other, 'écarts et arrondis']].filter((x) => Math.abs(x[1]) >= 0.5);
    const out = [['Défenses, enceintes, ports, ponts', G.up, 'les grandes places coûtent très cher'], ['Cultes', G.relCost, '2 par niveau'], ['Administration', G.admin, 'croît avec le nombre de lieux'], ['Entretien des routes', G.road, 'niveaux ajoutés aux routes d’origine'], ['Armées', G.units, `${n0(R.men)} hommes${g.warring?.has(pid) ? '' : ' · demi-tarif en paix'}`], ['Salaires de la cour', G.gens, `${G.ng} personnes`], ['Tributs et péages versés', G.dipOut, 'chauth, diwani, cartaz, régiments engagés'], ['Achats à l’étranger', G.imp, 'produits importés'], ['Vivres achetés', G.grainOut, 'disette ou réserve à remplir'], ['Ambassades', G.emb, `${g.embList(pid).length} ambassades`], ['Contribution à la métropole', G.metro, ''], ['Budgets des factions', G.court, 'suivent vos revenus et votre or ; écoles et élèves compris'], ['Tribut versé', G.tribOut, 'à votre suzerain'], ['Emprunts et concessions', G.debt, 'voir Emprunts']].filter((x) => x[1] >= 0.5);
    const totIn = inc.reduce((a, x) => a + x[1], 0), totOut = out.reduce((a, x) => a + x[1], 0);
    const sec = (title, inner, open = false) => `<details class="eco" ${open ? 'open' : ''}><summary><b>${title}</b></summary>${inner}</details>`;
    let b = `<div class="stats"><div><i>Or / mois</i><b class="${G.net + g.metroSub(pid) >= 0 ? 'pos' : 'neg'}">${sgn(G.net + g.metroSub(pid))}</b></div><div><i>Vivres / mois</i><b class="${F.net >= 0 ? 'pos' : 'neg'}">${sgn(F.net)}</b></div><div><i>Population</i><b>${n0(P.total)}</b></div><div><i>Techno. royaume</i><b>${R.natTech}</b></div></div>`;
    { const H = (g.history || []).filter((x) => x.h != null).slice(-120); if (H.length > 2) b += sec('Évolution du royaume', [['h', 'Population'], ['i', 'Solde mensuel'], ['g', 'Trésor'], ['m', 'Soldats'], ['q', 'Prospérité'], ['c', 'Contentement']].map(([k, n]) => { const V = H.map((x) => x[k]), a = Math.min(...V), z = Math.max(...V); return `<div class="row"><small style="width:96px">${n}</small><svg class="spark" viewBox="0 0 120 26" preserveAspectRatio="none"><polyline points="${V.map((v, i) => `${((120 * i) / (V.length - 1)).toFixed(1)},${(24 - (22 * (v - a)) / (z - a || 1)).toFixed(1)}`).join(' ')}"/></svg><small><b>${n0(V[V.length - 1])}</b><br><span class="${V[V.length - 1] < V[0] ? 'neg' : 'pos'}">${sgn(V[V.length - 1] - V[0])}</span></small></div>`; }).join('') + `<p class="muted small">Sur ${H.length} mois.</p>`, true); }
    b += sec('Or : revenus', inc.map(([l, v, s]) => row(l, plus(v), 'pos', s)).join('') + row('Total des revenus', plus(totIn), 'pos'), true);
    b += sec('Or : dépenses', out.map(([l, v, s]) => row(l, minus(v), 'neg', s) + (l === 'Tributs et péages versés' ? g.tributeLines(pid).map((x) => row(`<span class="muted">↳ ${x.to ? `→ ${esc(g.polityName(x.to))}` : 'autres'}</span>`, minus(x.g), 'neg', esc(x.why))).join('') : '')).join('') + row('Total des dépenses', minus(totOut), 'neg') + row('Solde mensuel', sgn(totIn - totOut), totIn - totOut >= 0 ? 'pos' : 'neg'), true);
    b += sec('Armées : coût par type', Object.entries(R.byCls).map(([c, x]) => row(CN[c] || c, minus(x.up), 'neg', `${x.n} unités · ${n0(x.men)} h${x.merc ? ` · ${x.merc} mercenaires` : ''}`)).join('') || '<p class="muted small">Aucune unité.</p>');
    b += sec('Lieux qui rapportent le plus', R.top.map((x) => row(`<a data-act="goSite" data-i="${x.i}">${esc(x.name)}</a>`, plus(x.g) + ' or', 'pos', x.food >= 0 ? `vivres ${plus(x.food)}` : `vivres ${minus(-x.food)}`)).join('') + '<p class="muted small">Les moins rentables :</p>' + R.worst.map((x) => row(`<a data-act="goSite" data-i="${x.i}">${esc(x.name)}</a>`, (x.g >= 0 ? plus(x.g) : minus(-x.g)) + ' or', x.g >= 0 ? '' : 'neg')).join(''));
    b += sec('Ressources', R.perRes.map((r) => row(r.name, r.food ? plus(r.farm) + ' vivres' : plus(r.gold) + ' or', 'pos', `${r.n} exploitation${r.n > 1 ? 's' : ''}`)).join('') || '<p class="muted small">Aucune exploitation.</p>');
    b += sec('Vivres', row('Cultures et élevages', plus(F.farm), 'pos') + row('Arrière-pays des villes', plus(F.base), 'pos', '0,85 par centaine d’habitants') + row('Consommation de la population', minus(F.need), 'neg', '0,77 par centaine') + (F.relFood >= 0.5 ? row('Cultes', minus(F.relFood), 'neg') : '') + row('Solde mensuel', sgn(F.net), F.net >= 0 ? 'pos' : 'neg') + row('Réserve nationale', `${n0(F.granary)} / ${n0(F.cap)}`, '', 'nourrit les armées hors de vos terres') + row('Vivres partis sur les routes', n0(g.polities[pid].grainQ || 0), '', 'excédents livrés ce mois'), true);
    b += sec('Population', row('Évolution ce mois', sgn(P.delta), P.delta >= 0 ? 'pos' : 'neg') + row('Croissance', plus(P.grow), 'pos') + row('Pertes', minus(Math.abs(P.famine)), 'neg') + row('Lieux en famine', P.starving, P.starving ? 'neg' : '') + row('Lieux mécontents', P.unhappy, P.unhappy ? 'neg' : '', 'pas de croissance sous 40') + row('Lieux au plafond', P.capped) + '<p class="muted small">Une ville garde sa population d’elle-même. Elle recule seulement en cas de siège, de pillage, de levées de soldats ou de mécontentement.</p>', true);
    { const Q = g.peoplesOf(pid); if (Q.length) b += sec('Peuples et prospérité', row('Prospérité moyenne', Math.round(Q.reduce((a, e) => a + e.p * e.share, 0)), '', 'à 50, l’impôt des villes n’y gagne ni n’y perd rien') + Q.slice(0, 8).map((e) => row(esc(g.cultName(e.c)), `${Math.round(e.share * 100)} %`, '', `prospérité ${Math.round(e.p)} · humeur ${Math.round(e.m)}`)).join('')); }
    b += sec('Population par région', R.regions.map((r) => row(`<a data-act="openProv" data-r="${r.id}">${esc(g.regions[r.id] ? g.regions[r.id].name : 'Région ' + r.id)}</a>`, n0(r.pop), r.d >= 0 ? '' : 'neg', `${r.n} lieux · ${sgn(r.d)} h/mois · ${sgn(r.gold)} or`)).join(''));
    if (R.bad.length) b += sec('Lieux en recul', R.bad.map((x) => `<div class="row link" data-act="goSite" data-i="${x.i}"><span>${esc(x.name)} <small class="muted">${esc(x.why)}</small></span><b class="neg">${n0(x.pop)} (${sgn(x.d)})</b></div>`).join(''), true);
    { const have = [...(g.nat[pid]?._have || [])]; b += sec('Avantages nationaux', have.map((r) => `<div class="row"><span>${resImg(r)}<b>${RESOURCES[r].name}</b></span><small>${esc(RESOURCES[r].text)}</small></div>`).join('') || '<p class="muted small">Aucun : exploitez des ressources.</p>'); }
    b += sec('Technologie', `<p class="muted small">Le royaume est au niveau ${R.natTech}. Une terre conquise en profite à 2 niveaux près (places fortes, artillerie, enceintes) et rattrape son retard en quelques mois. Le niveau de chaque lieu sert à son revenu et à ses troupes.</p>`);
    return b;
  }
  /** Dernier recours : vendre la recherche du royaume contre de l'or comptant, ou en acheter. */
  savoirHtml() {
    const g = this.g, me = g.player, c = g.savoirDeal(me), rate = g.researchRate(me);
    let b = `<h4>Vendre ou acheter de la recherche</h4>`;
    if (c) {
      const left = c.end - g.t, cost = g.savoirBuyback(me);
      return b + `<p class="small ${c.k === 'vend' ? 'neg' : 'pos'}">${c.k === 'vend' ? 'Recherche vendue : la technologie n’avance plus' : 'Recherche achetée : elle avance deux fois plus vite'} pendant encore ${left} mois.</p>` + (cost ? `<div class="btns"><button class="mini ${this.me().gold < cost ? 'dis' : ''}" ${this.me().gold < cost ? 'data-why="Or insuffisant"' : ''} data-act="savoirRedeem">Racheter · ${n0(cost)} or</button></div>` : '');
    }
    if (rate < 1) return b + '<p class="muted small">Aucune recherche à échanger.</p>';
    const card = (k, title, txt, open) => `<details class="eco" ${open ? 'open' : ''}><summary><b>${title}</b></summary><p class="muted small">${txt}</p>` + SAVOIR_DUREES.map((m) => { const v = g.savoirGold(k, m, me), no = k === 'achat' && this.me().gold < v; return `<div class="row"><span class="grow"><b>${m / 12} an${m > 12 ? 's' : ''}</b> <small class="muted">${k === 'vend' ? '+' : '−'}${n0(v)} or</small></span><button class="mini ${no ? 'dis' : ''}" ${no ? 'data-why="Or insuffisant"' : ''} data-act="savoirTrade" data-k="${k}" data-m="${m}">${k === 'vend' ? 'Vendre' : 'Acheter'}</button></div>`; }).join('') + '</details>';
    return b + card('vend', 'Vendre (dernier recours)', 'De l’or tout de suite, sans dette ; la technologie du royaume n’avance plus pendant le contrat.', this.me().gold < 0 || this.me().net < 0) + card('achat', 'Acheter', 'Savants et artisans étrangers : la recherche avance deux fois plus vite, au double du prix de vente.', false);
  }
  /** Grands emprunts : jusqu'à 100 fois le revenu du mois, pour des travaux ou une guerre. */
  loansHtml() {
    const g = this.g, me = g.player, L = g.lenders(me), D = g.debtsOf(me), ans = this.pretAns || 20, ok = L.filter((x) => !x.why), from = ok.some((x) => x.from === this.pretDe) ? this.pretDe : ok[0]?.from;
    let b = `<h4>Emprunts <small class="muted">encore ${n0(g.debtRoom(me))} or possibles</small></h4>`;
    b += D.map((d, i) => { const c = g.payoffCost(d); return `<div class="row"><span class="grow"><b>${esc(d.from === 'metro' ? 'La métropole' : NETS[d.from].full)}</b><br><small class="muted">${g.debtFrozen(d.from, me) ? `suspendu (expulsés) · ${n0(d.reste)} or à rendre à leur retour` : `−${n0(d.pay)} or par mois · encore ${Math.ceil(d.reste / d.pay)} mois`}</small></span><button class="mini ${this.me().gold < c ? 'dis' : ''}" ${this.me().gold < c ? 'data-why="Or insuffisant"' : ''} data-act="payoff" data-i="${i}">Solder · ${n0(c)}</button></div>`; }).join('');
    if (!L.length) return b + '<p class="muted small">Personne pour vous prêter : il faut une confrérie installée chez vous (Le monde, Confréries).</p>';
    b += `<div class="chips">${L.map((x) => `<button data-act="pretDe" data-k="${x.from}" class="${x.from === from ? 'on' : ''} ${x.why ? 'dis' : ''}" ${x.why ? `data-why="${esc(x.why)}"` : ''}>${esc(x.from === 'metro' ? 'Métropole' : NETS[x.from].name)}</button>`).join('')}</div>`;
    if (!from) return b + `<p class="muted small">${esc(L[0].why)}.</p>`;
    b += `<div class="seg">${PRET_ANS.map((n) => `<button data-act="pretAns" data-v="${n}" class="${n === ans ? 'on' : ''}">${n} ans</button>`).join('')}</div>`;
    const O = PRET_PARTS.map((n) => [n, g.loanTerms(from, n, ans, me)]).filter(([, T], i, A) => T.a >= 100 && (!i || T.a > A[i - 1][1].a));
    b += O.map(([n, T]) => `<div class="row"><span class="grow"><b>${n0(T.a)} or</b><br><small class="muted">−${n0(T.pay)} or par mois · ${n0(T.total)} à rendre en tout</small></span><button class="mini" data-act="borrow" data-k="${from}" data-n="${n}">Emprunter</button></div>`).join('') || '<p class="muted small">Vous avez atteint le plafond : 100 fois votre revenu du mois.</p>';
    return b + `<p class="muted small">Intérêts : ${from === 'metro' ? 2 : 3} % par an. Si le trésor est vide, la paie manque et les prêteurs se méfient.</p>`;
  }
  /** Lien avec la métropole : contribution choisie, soutien reçu. */
  metroHtml() {
    const g = this.g, me = g.player, p = this.me(); if (POLITIES[me].culture !== 'eu') return '';
    const lv = g.metroLevel(me), S = g.metroSupport(me);
    return `<h4>La métropole <small class="muted">soutien actuel : ${METRO[S].name}</small></h4>`
      + METRO.map((m, i) => `<div class="row"><span><b>${m.name}</b><br><small class="fx">${m.text}</small></span>${i === lv ? `<span class="tag">${m.pct} % · ${n0(p.metroC || 0)} or</span>` : `<button class="mini" data-act="metro" data-v="${i}">${m.pct} % · ${n0(m.pct / 100 * Math.max(0, p.income))} or</button>`}</div>`).join('')
      + '<p class="muted small">Vous versez une part de vos revenus ; le soutien suit d’un cran tous les quatre mois.</p>';
  }
  /** La cour vue du trésor : son coût, et où la régler. */
  courtHtml() { const g = this.g, me = g.player; return `<h4>La cour</h4><div class="row link" data-act="tab" data-t="factions"><span>Budgets des factions<br><small class="muted">grandes charges, écoles et budgets se règlent dans Cour, Factions</small></span><b class="neg">−${n0(g.courtCost(me))} ›</b></div>`; }
  /** Grandes charges de la cour. */
  chargesHtml() {
    const g = this.g, me = g.player, f = Math.round(100 * g.courtForce(me)), L = g.chargesOf(me);
    return `<h4>Grandes charges <small class="muted">éclat de la cour ${f} %</small></h4>` + L.map((c) => { const x = c.who, k = x ? g.chargeForce(me, x, c.k) : 0, I = g.idleOf(me, c.t).slice(0, 8); return `<div class="card"><div class="row"><span class="grow"><b>${esc(c.title)}</b> <small class="muted">${c.name}</small><small class="fx">${c.text}${k ? ` · ${natText(Object.fromEntries(Object.entries(c.nat).map(([q, v]) => [q, v * k])))}` : ''}</small></span></div>${x ? `<div class="row link" data-act="openPerson" data-g="${x.id}"><span>${esc(x.name)} <small class="muted">${esc(famName(x))}</small></span><small>${this.loyTag(x)} ›</small></div>` : `<select data-chg="charge" data-k="${c.k}"><option value="">Nommer…</option>${I.map((y) => `<option value="${y.id}">${esc(y.name)} (${TALENTS[c.t][0].toLowerCase()} ${Math.round(g.talent(y, c.t))})</option>`).join('')}</select>`}</div>`; }).join('') + `<p class="muted small">Une charge vaut par le talent et la loyauté de son titulaire, et par l’éclat de la cour, qui suit vos revenus au-delà de ${COURT_FROM} or.</p>`;
  }
  /** Écoles du palais et missions de formation en cours. */
  schoolsHtml() {
    const g = this.g, me = g.player, K = Object.keys(SCHOOLS).filter((k) => !SCHOOLS[k].dev || window.__dev), away = g.courtOf(me).filter((x) => x.stg);
    return `<details class="eco"><summary><b>Écoles et formation</b></summary>` + K.map((k) => { const n = g.palaceLv(me, k), S = g.studentsOf(me, k); return `<div class="row"><span><b>${esc(g.palNom(k))}</b> <small class="muted">${TALENTS[SCHOOLS[k].t][0]}</small><small>${n ? S.map((x) => esc(x.name)).join(', ') || 'aucun élève' : 'à bâtir au palais'}</small></span><b>${S.length} / ${g.schoolSeats(me, k)}</b></div>`; }).join('') + away.map((x) => `<div class="row"><small>${esc(x.name)} · ${esc(STAGES[x.stg].name)}</small><small>${x.rest - g.t} mois</small></div>`).join('') + '<p class="muted small">Ouvrez une personne sans poste pour l’inscrire, ou confiez les carrières au chef de sa faction. Un élève coûte 5 or par mois.</p></details>';
  }
  /** Renseignement (DEV) : le chef et son équipe. */
  agFace(w) { const u = galanteUrl(w.art, w.face) || portraitUrl('p', w); return u ? `<img class="gal" src="${u}" alt="">` : ''; }
  agLine(a) { return Object.entries(AGK).map(([k, n]) => `${n} <b>${a[k]}</b>`).join(' · '); }
  agentCard(a) {
    const g = this.g, me = g.player, j = g.agentBusy(a), lv = g.agentLvl(a), P = g.pupilsFor(a), pup = a.men && g.agentOf(a.men), wr = g.canRetire(a), f = a.fame || 0, cov = a.cov;
    const where = j ? `en mission chez ${esc(g.polityName(j.q))}, ${j.left} mois` : a.sal ? `tient salon chez ${esc(g.polityName(a.sal.q))}` : pup ? `forme ${esc(pup.name)}` : 'veille sur la cour';
    return `<div class="card"><div class="row"><span>${this.agFace(a)}</span><span class="grow"><b>${esc(a.name)}</b> <small>niveau ${lv} · ${g.agentAge(a)} ans</small><small>${a.spec ? `<b>${AGSPEC[a.spec].name}</b>` : esc(a.job)}${a.c ? ` · ${esc(g.cultName(a.c))}` : ''}</small><small>${this.agLine(a)}</small><small class="muted">${where} · ${g.agentPay(a)} or par mois${a.ms ? ` · ${a.ms} réussite${a.ms > 1 ? 's' : ''}` : ''}</small><small class="${f >= FAME_KNOWN ? 'neg' : 'muted'}">Renommée ${Math.round(f)} / 10${f >= FAME_KNOWN ? ' : trop connue' : ''}</small></span></div>`
      + (a.spec ? `<small class="fx">${AGSPEC[a.spec].text}</small>` : lv >= AG_SPEC ? `<small>Choisir sa spécialité</small><div class="btns col ords">${Object.entries(AGSPEC).map(([k, S]) => `<button data-act="agSpec" data-id="${a.id}" data-k="${k}">${S.name}<br><small>${S.text}. Mission réservée, ${S.m.name.toLowerCase()} : ${S.m.text}</small></button>`).join('')}</div>` : `<small class="muted">Spécialité au niveau ${AG_SPEC}</small>`)
      + (j ? '' : `<div class="row"><span>Couverture<br><small class="muted">${cov ? `${COVERS[cov.k].text}${cov.q ? ` · ${Math.round(cov.x)} % chez ${esc(g.polityName(cov.q))}` : ''}` : 'aucune'}</small></span><select data-chg="agCover" data-id="${a.id}">${cov ? '' : '<option value="">Choisir…</option>'}${Object.entries(COVERS).map(([k, C]) => `<option value="${k}" ${cov?.k === k ? 'selected' : ''}>${C.name}</option>`).join('')}</select></div>`)
      + (!j && !a.sal && (P.length || pup) ? `<div class="row"><span>Élève<br><small class="muted">elle ne part plus en mission</small></span><select data-chg="agPupil" data-id="${a.id}"><option value="">Aucune</option>${P.map((b) => `<option value="${b.id}" ${a.men === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></div>` : '')
      + `<div class="btns">${j ? '' : a.sal ? `<button class="mini" data-act="agClose" data-id="${a.id}">Fermer le salon</button>` : `${[['chef', 'Retraite : entrer à la cour'], ['prof', 'Retraite : enseigner']].map(([k, n]) => (wr ? '' : `<button class="mini" data-act="agRetire" data-id="${a.id}" data-k="${k}">${n}</button>`)).join('')}<button class="mini bad" data-act="agFire" data-id="${a.id}">Remercier</button>`}</div></div>`;
  }
  agentsHtml() {
    if (!window.__dev) return ''; const g = this.g, me = g.player, A = g.agents(me), pf = this.me().prof;
    return `<details class="eco"><summary><b>Renseignement</b> <small class="muted">${A.length} / ${g.agentMax()} agentes · protection ${Math.round(100 * Math.min(1, g.courtGuard(me) + g.nv(me, 'guard') / 100))} %</small></summary>` + (pf ? `<p class="small">${esc(pf.name)} enseigne au Cabinet noir : vos agentes apprennent plus vite${g.palaceLv(me, 'cabinet') ? '' : ' (cabinet fermé)'}.</p>` : '') + A.map((a) => this.agentCard(a)).join('')
      + (() => { const P = g.agentPool(), full = A.length >= g.agentMax() ? 'Plus de place dans votre équipe' : ''; return `<small class="muted">Candidates, par culture${full ? ' · équipe complète' : ''}</small>` + [...new Set(P.map((a) => a.c))].map((c, i) => { const L = P.filter((a) => a.c === c); return `<details ${i ? '' : 'open '}class="eco"><summary><b>${esc(g.cultName(c))}</b> <small class="muted">${L.length}</small></summary>` + L.map((a) => `<div class="card"><div class="row"><span>${this.agFace(a)}</span><span class="grow"><b>${esc(a.name)}</b> <small>${a.age} ans</small><small>${esc(a.job)}</small><small>${this.agLine(a)}</small></span></div><button data-act="agHire" data-id="${a.id}" class="${full ? 'dis' : ''}" ${full ? `data-why="${full}"` : ''} style="width:100%;min-height:44px">Recruter · ${g.agentCost(a)} or</button></div>`).join('') + '</details>'; }).join(''); })()
      + '<p class="muted small">Au pays, elles gênent les espions et leur renommée retombe. Missions et salons s’ouvrent dans la fiche du pays visé. Une agente connue réussit mieux, mais elle est plus vite démasquée. Retraite dès 40 ans, cinq réussites ou le niveau 7.</p></details>';
  }
  /** Ce que vos agentes peuvent faire dans ce pays : salon et mission de spécialité. */
  agentsIn(t) {
    if (!window.__dev) return ''; const g = this.g, A = g.agents(g.player); if (!A.length) return '';
    return '<h4>Vos agentes</h4>' + A.map((a) => { const j = g.agentBusy(a), here = a.sal?.q === t, ws = g.canSalon(a.id, t), wm = a.spec ? g.canSpec(a.id, t) : '', S = a.spec && AGSPEC[a.spec].m, b = (act, n, s, w) => `<button data-act="${act}" data-id="${a.id}" class="${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''}>${n}<br><small>${s}${w ? ` · ${esc(w)}` : ''}</small></button>`;
      return `<div class="card"><b>${esc(a.name)}</b> <small class="muted">niveau ${g.agentLvl(a)}${a.spec ? ` · ${AGSPEC[a.spec].name.toLowerCase()}` : ''}</small>${here ? `<br><small class="fx">Salon ouvert depuis ${g.t - a.sal.t} mois · risque d’être découverte : ${(100 * g.salonRisk(a)).toFixed(1).replace('.', ',')} % par mois</small>` : ''}${j ? `<br><small class="muted">En mission chez ${esc(g.polityName(j.q))}, encore ${j.left} mois</small></div>` : `<div class="btns col ords">${here ? `<button data-act="agClose" data-id="${a.id}">Fermer le salon</button>` : b('agSalon', `Ouvrir un salon · ${SALON_COST} or`, `${a.cov?.k === 'marchande' ? 'sans frais' : `${SALON_PAY} or par mois`} : réseau, nouvelles de leur cour, aide à votre ambassadeur`, ws)}${S ? b('agJob', `${S.name} · ${S.cost} or · ${Math.round(100 * g.specOdds(a, t))} %`, S.text, wm) : ''}</div></div>`}`; }).join('');
  }
  tTresor() {
    const g = this.g; const p = this.me();
    return `<div class="stats"><div><i>Trésor</i><b>${n0(p.gold)}</b></div><div><i>Revenus</i><b class="pos">${sgn(p.income)}</b></div><div><i>Commerce</i><b class="pos">${sgn(p.trade || 0)}</b></div><div><i>Entretien</i><b class="neg">−${n0(p.upkeep)}</b></div><div><i>dont administration</i><b>−${n0(p.admin || 0)}</b></div><div><i>Solde / mois</i><b class="${p.net + g.metroSub(g.player) >= 0 ? 'pos' : 'neg'}">${sgn(p.net + g.metroSub(g.player))}</b></div>${g.metroSub(g.player) > 0.5 ? `<div><i>dont métropole</i><b class="pos">${sgn(g.metroSub(g.player))}</b></div>` : ''}</div>
      <h4>Impôts</h4><div class="seg">${['Légers', 'Normaux', 'Lourds'].map((n, i) => `<button data-act="tax" data-v="${i}" class="${p.tax === i ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="muted small">Impôts lourds : +25 % d’or mais contentement en baisse. Légers : −20 % d’or, contentement en hausse.</p>
      <div class="row link" data-act="tab" data-t="dettes"><span>Emprunts<br><small class="muted">encore ${n0(g.debtRoom(g.player))} or possibles</small></span><b class="${g.debtPay(g.player) ? 'neg' : ''}">−${n0(g.debtPay(g.player))} ›</b></div>
      ${this.metroHtml()}
      ${this.courtHtml()}
      <p class="muted small">Réputation ${Math.round(p.rep)}/100 · Lassitude de guerre ${Math.round(p.weary)}</p>`;
  }

  // ---------- vue : armées ----------
  /** Recruter dans tout le royaume : un curseur par type de troupe, sans ouvrir les villes. */
  levyText(cls, n) {
    const g = this.g, c = CLASSES[cls.split(':')[0]], O = g.levyOrder(cls, n), cost = O.reduce((a, e) => a + e.cost, 0), places = new Set(O.map((e) => e.i)).size;
    return n ? `<b>${cls.startsWith('ship') ? pl(n, 'navire') : `${n0(n * c.men)} hommes`}</b> dans ${places} lieu${places > 1 ? 'x' : ''} · <span class="${cost > this.me().gold ? 'neg' : ''}">${n0(cost)} or</span> · prêts dans ${c.months} mois` : '<span class="muted">Glissez pour choisir</span>';
  }
  levyHtml() {
    const g = this.g, me = g.player; this.levyN ||= {};
    const rows = ['inf', 'cav', 'art', 'spe', 'ship:leg', 'ship:gue', 'ship:tra'].map((cls) => {
      const L = g.levyPlaces(cls), max = L.reduce((a, e) => a + e.k, 0); if (!max) { this.levyN[cls] = 0; return ''; }
      const n = Math.min(this.levyN[cls] || 0, max), [c, nav] = cls.split(':'), s = g.sites[L[0].i]; this.levyN[cls] = n;
      return `<div class="xrow"><span class="xico">${spriteImg(c, s.culture, POLITIES[me].css, NAVLV[nav])}</span><div class="xbody"><div><b>${this.typeName(cls)}</b> <small class="muted">${nav ? pl(max, 'navire') : `${n0(max * CLASSES[c].men)} hommes`} possibles dans ${L.length} lieu${L.length > 1 ? 'x' : ''}</small></div><div class="xline"><input type="range" min="0" max="${max}" step="1" value="${n}" data-inp="lq" data-c="${cls}" aria-label="${this.typeName(cls)}"><button class="mini" data-act="levyAll" data-c="${cls}">Max</button></div><div class="row"><small class="grow" data-lq="${cls}">${this.levyText(cls, n)}</small><button class="mini primary" data-act="levy" data-c="${cls}">Lever</button></div></div></div>`;
    }).join('');
    return `<p class="muted small">Les recrues rejoignent la garnison de leur ville. Les lieux les plus importants passent d’abord. Chaque province met ses hommes en commun ; la même réserve sert à tous les types.</p>` + (rows || '<p class="muted">Aucune levée possible ce mois-ci : réserves d’hommes vides, contentement trop bas ou capacité atteinte.</p>');
  }
  vArmees() {
    const t = ['forces', 'places', 'marine', 'levees'].includes(this.armTab) ? this.armTab : 'forces', ss = ['quotas', 'cits', 'gars'].includes(this.armSub) ? this.armSub : 'quotas', tab = (act, L, on) => L.map(([k, x]) => `<button data-act="${act}" data-t="${k}" class="${k === on ? 'on' : ''}">${x}</button>`).join('');
    const sub = `<div class="tabs grp">${tab('armTab', [['forces', 'En campagne'], ['places', 'Places fortes'], ['marine', 'Marine'], ['levees', 'Recruter']], t)}</div>${t === 'places' ? `<div class="tabs sub">${tab('armSub', [['quotas', 'Places et quotas'], ['cits', 'Citadelles'], ['gars', 'Garnisons']], ss)}</div>` : ''}`;
    const body = t === 'places' ? (ss === 'cits' ? this.vCits().body : ss === 'gars' ? this.rearmAllHtml() + this.garsHtml() : this.vQuotas().body) : t === 'levees' ? this.armeeHtml() + this.levyHtml() : t === 'marine' ? this.tMarine() + this.tMer() : this.tForces() + '<p class="muted small">Barre verte : moral. Barre orange : vivres. Touchez une force, puis « Déplacer » et un lieu sur la carte.</p>';
    return { title: 'Armées', sub, body };
  }
  /** Boutons pour réunir les forces au même endroit. */
  uniteBtn(L) { const g = this.g, f = L[0], w = g.isFleet(f), s = g.sites[f.at]; return `<button data-act="unite" data-f="${L.map((x) => x.id).join(',')}">Réunir ${L.length === 2 ? 'les deux' : `les ${L.length}`} ${w ? 'flottes' : 'armées'} ${s.kind === 'mer' ? `au large, ${esc(s.name)}` : esc(aLieu(s.name))}<br><small>${w ? `${pl(L.reduce((a, x) => a + g.shipsOf(x), 0), 'navire')} · ` : ''}${n0(L.reduce((a, x) => a + g.forceMen(x), 0))} hommes, sous le meilleur chef</small></button>`; }
  warWhen(t) { const g = this.g; return `${MONTHS[t % 12]} ${g.startYear + Math.floor(t / 12)}`; }
  /** Écran des guerres : où en est chacune, ce qu'elle a coûté, ses batailles. */
  warsHtml() {
    const g = this.g, me = g.player, P = this.me(), W = g.warGroups().map((G) => [G.lead, g.warSum(G.lead)]).sort((a, b) => b[1].men[1] - a[1].men[1]), v = (o, k) => o[k] || 0, dead = W.reduce((a, [, S]) => a + v(S.W.dead, me), 0), f1 = (x) => x.toFixed(1).replace('.', ','), flag = (q) => `<img class="flag" src="${flagURL(q, POLITIES[q].css)}" alt="">`;
    let b = W.length ? `<div class="stats"><div><i>Vos morts au combat</i><b>${n0(dead)}</b></div><div><i>Morts en chemin</i><b>${n0(P.wear || 0)}</b></div><div><i>Votre lassitude</i><b>${f1(P.weary || 0)}</b></div></div><p class="muted small">En chemin : marche, faim et fièvres depuis le début de vos guerres. La lassitude monte de 0,3 par mois de guerre et de 3 par lieu perdu ; elle baisse de 1 par lieu pris et la paix l’efface.</p>` : '<p class="muted">Vous êtes en paix.</p>';
    b += W.map(([q, S], i) => {
      const L = S.W, foes = S.G.foes, many = foes.length > 1, tone = S.gap > 5 ? 'pos' : S.gap < -5 ? 'neg' : '', say = S.gap > 25 ? 'Vous dominez' : S.gap > 5 ? 'Vous avez l’avantage' : S.gap >= -5 ? 'Rien n’est joué' : S.gap >= -25 ? 'Il a l’avantage' : 'Il vous domine', pc = cl(50 + S.gap, 4, 96), wh = S.weary[1], line = (n, a, c, good) => `<tr><th>${n}</th><td class="${good && a > c ? 'pos' : ''}">${a}</td><td class="${good && c > a ? 'neg' : ''}">${c}</td></tr>`, k = (o) => [v(L[o], me), v(L[o], q)];
      const T = [line('Batailles gagnées', ...k('win'), 1), line('Morts', ...k('dead').map(n0)), line('Blessés', ...k('hurt').map(n0)), line('Lieux pris', ...k('cap'), 1), line('Soldats aujourd’hui', ...S.men.map((x, j) => (j && !g.hasEmb(me, q) ? `env. ${n0(Math.round(x / 1000) * 1000)}` : n0(x)))), line('Lassitude', f1(S.weary[0]), f1(wh))].join('');
      return `<details class="eco warc" ${i ? '' : 'open'}><summary>${foes.map(flag).join('')} <b>${esc(POLITIES[q].short)}${many ? ` et ${pl(foes.length - 1, 'allié')}` : ''}</b> <small class="${tone}">${say}</small></summary><p class="small">Depuis ${this.warWhen(L.t0)}, ${S.months ? pl(S.months, 'mois').replace('moiss', 'mois') : 'ce mois-ci'}.${L.late != null ? ` <span class="muted">Chiffres comptés depuis ${this.warWhen(L.late)} : le jeu ne les tenait pas avant.</span>` : ''}</p><div class="warbar" role="img" aria-label="Avantage : ${S.gap}"><i style="width:${pc}%"></i></div><div class="row"><small>Vous ${S.G.mine}</small><small>écart : <b class="${tone}">${S.gap > 0 ? '+' : ''}${Math.max(-100, Math.min(100, S.gap))}</b> sur 100</small><small>${S.G.theirs} ${many ? 'leur camp' : esc(POLITIES[q].short)}</small></div>
        <table class="wart"><tr><th></th><td>Vous</td><td>Eux</td></tr>${T}</table>${S.mine.length || S.his.length ? `<p class="small">${S.mine.length ? `Avec vous : ${S.mine.map((x) => esc(POLITIES[x].short)).join(', ')}. ` : ''}${S.his.length ? `<span class="neg">Avec lui : ${S.his.map((x) => esc(POLITIES[x].short)).join(', ')}.</span>` : ''}</p>` : ''}
        <p class="small ${S.peace ? 'pos' : 'muted'}">${S.peace ? 'Il accepterait la paix maintenant.' : `Il refuse la paix pour l’instant${wh < 10 ? ` : sa lassitude est à ${f1(wh)}, il cède à partir de 10, ou plus tôt s’il perd nettement` : ''}.`}</p>${many ? `<h4>Leur camp</h4>${foes.map((e) => `<div class="row"><span class="grow">${flag(e)} <b>${esc(POLITIES[e].short)}</b><small>${e === q ? 'mène la guerre' : 'allié'} · contre vous : ${g.warGap(me, e) >= 0 ? '+' : ''}${g.warGap(me, e)}</small></span>${e === q ? '' : `<button class="mini" data-act="paixMap" data-p="${e}" data-solo="1">Le faire sortir</button>`}</div>`).join('')}` : ''}<div class="btns">${g.demandPlan(q).ready ? `<button class="primary" data-act="paixMap" data-p="${q}">Dicter la paix…</button>` : `<button data-act="paixMap" data-p="${q}">Voir ce qu’on peut exiger</button>`}<button data-act="diploWith" data-p="${q}">Négocier</button></div>
        ${this.occHtml(foes)}<h4>Journal</h4>${L.log.length ? L.log.slice(0, this.warAll === q ? 40 : 6).map((x) => this.warLine(x, me, x.q || q)).join('') : '<p class="muted small">Aucun combat pour l’instant.</p>'}${L.log.length > 6 && this.warAll !== q ? `<button class="mini" data-act="warAll" data-p="${q}">Tout le journal (${L.log.length})</button>` : ''}</details>`; }).join('');
    const H = g.warsPast || []; if (H.length) b += `<details class="eco"><summary><b>Guerres passées</b> <small class="muted">${H.length}</small></summary>${H.map((o) => `<div class="row"><span class="grow">${flag(o.q)} <b>${esc(POLITIES[o.q].short)}</b><small>${this.warWhen(o.t0)} – ${this.warWhen(o.t1)} · ${o.end === 'chute' ? 'royaume disparu' : 'paix signée'}</small><small>${pl(o.n, 'bataille')}, ${v(o.win, me)} gagnée${v(o.win, me) > 1 ? 's' : ''} · morts : ${n0(v(o.dead, me))} chez vous, ${n0(v(o.dead, o.q))} chez eux · lieux : ${v(o.cap, me)} pris, ${v(o.cap, o.q)} perdus</small></span></div>`).join('')}</details>`;
    const O = [...g.pairs.values()].filter((p) => p.war && p.a !== me && p.b !== me && this.knowsPolity(p.a) && this.knowsPolity(p.b)).map((p) => [p, g.warLog(p.a, p.b)]).sort((x, y) => v(y[1].dead, y[0].a) + v(y[1].dead, y[0].b) - v(x[1].dead, x[0].a) - v(x[1].dead, x[0].b));
    if (O.length) b += `<details class="eco"><summary><b>Ailleurs en Orient</b> <small class="muted">${pl(O.length, 'guerre')}</small></summary>${O.slice(0, 15).map(([p, L]) => { const gap = g.warGap(p.a, p.b), up = Math.abs(gap) < 6 ? '' : ` · avantage ${esc(POLITIES[gap > 0 ? p.a : p.b].short)}`; return `<div class="row"><span class="grow">${flag(p.a)} ${esc(POLITIES[p.a].short)} – ${flag(p.b)} ${esc(POLITIES[p.b].short)}<small>depuis ${this.warWhen(p.since ?? L.t0)} · ${L.n || v(L.dead, p.a) + v(L.dead, p.b) ? `${pl(L.n, 'bataille')} · ${n0(v(L.dead, p.a) + v(L.dead, p.b))} morts` : 'aucun combat'}${up}</small></span></div>`; }).join('')}</details>`;
    return b;
  }
  /** Ce que vous occupez chez ces ennemis, et ce qu'ils occupent chez vous. */
  occHtml(foes) {
    const g = this.g, me = g.player, A = foes.flatMap((q) => g.occupes(me, q)).filter((s) => s.kind !== 'pont'), B = foes.flatMap((q) => g.perdusOcc(me, q)).filter((s) => s.kind !== 'pont'), L = (T, t) => (T.length ? `<div class="row"><span class="grow"><b>${t} · ${T.length}</b><small>${T.slice(0, 12).map((s) => `<a data-act="goSite" data-i="${s.index}">${esc(s.name)}</a>`).join(', ')}${T.length > 12 ? '…' : ''}</small></span></div>` : ''); if (!A.length && !B.length) return '';
    return `<h4>Territoires occupés</h4>${L(A, 'Par vous')}${L(B, 'Chez vous')}<p class="small muted">Un lieu occupé nourrit ses habitants et ne rapporte à personne. « Dicter la paix » le garde à moitié prix ; ce que vous ne gardez pas est rendu, et vos propres lieux vous reviennent.</p>`;
  }
  /** Une ligne du journal : bataille, assaut ou prise. */
  warLine(x, me, q) {
    const g = this.g, s = x.s != null ? g.sites[x.s] : null, won = x.win === me, where = s ? (x.sea ? `en mer, près ${esc(deLieu(s.name))}` : esc(aLieu(s.name))) : x.sea ? 'en mer' : 'en route', txt = x.k === 'c' ? (won ? `Vous prenez ${esc(s.name)}` : `${esc(s.name)} tombe`) : x.k === 'a' ? (x.by === me ? `Votre assaut ${esc(s ? deLieu(s.name) : '')} ${won ? 'réussit' : 'échoue'}` : `${won ? 'Vous repoussez' : 'Il réussit'} l’assaut ${esc(s ? deLieu(s.name) : '')}`) : `${won ? 'Victoire' : 'Défaite'} ${where}`;
    return `<div class="row ${s ? 'link' : ''}" ${s ? `data-act="goSite" data-i="${s.index}"` : ''}><span class="grow"><b class="${won ? 'pos' : 'neg'}">${txt}</b><small>${this.warWhen(x.t)}${x.c ? ` · pertes : ${n0(x.c[me] || 0)} chez vous, ${n0(x.c[q] || 0)} chez eux` : ''}</small></span></div>`;
  }
  /** Mission autonome : on choisit l'affaire et la cible, le général fait le reste. */
  autoHtml(f) {
    const g = this.g, A = f.auto, fleet = g.isFleet(f), AU = fleet ? SEAAUTO : AUTO, edit = this.pick?.f === f.id && this.pick.edit;
    if (A && !edit) { const L = A.list?.length ? A.list : [A.to], noms = L.map((t) => this.autoName(A.k, t)).filter(Boolean), cur = L.length > 1 ? this.autoName(A.k, A.to) : null; return `<h4>Mission autonome</h4><div class="card"><div class="row"><span><b>${autoDef(A.k).name}</b> · ${esc(noms.join(', '))}<br><small class="fx">${autoDef(A.k).text}. ${cur ? `En ce moment : ${esc(cur)}. ` : ''}${A.rest ? 'Rentre se refaire, puis repartira.' : `En mission depuis ${g.t - A.since} mois.`}</small></span></div><div class="btns"><button data-act="autoEdit">Changer les cibles</button><button data-act="fauto" data-k="">Reprendre la main</button></div></div>`; }
    const k = AU[this.autoK] ? this.autoK : edit && AU[this.pick.k] ? this.pick.k : Object.keys(AU)[0], T = g.autoTargets(f, k), set = this.autoPick(f, k), on = AU[k].on, map = on !== 'voie' && T.length;
    return `<details class="eco" ${this.autoK || edit ? 'open' : ''}><summary><b>Mission autonome</b> <small class="muted">${fleet ? 'l’amiral' : 'le général'} décide seul</small></summary><div class="btns">${Object.entries(AU).filter(([q]) => q !== 'course').map(([q, M]) => `<button data-act="fautoK" data-k="${q}" class="${q === k ? 'on' : ''}">${M.name}</button>`).join('')}</div><p class="small">${AU[k].text[0].toUpperCase() + AU[k].text.slice(1)}.</p>${T.length ? `${map ? `<div class="btns"><button class="primary" data-act="cibleMap" data-k="${k}">Choisir sur la carte</button></div>` : ''}<p class="muted small">Cochez une ou plusieurs cibles.</p><div class="btns">${T.map(([i, n]) => `<button data-act="cible" data-to="${esc(String(i))}" class="${set.has(String(i)) ? 'on' : ''}">${esc(n)}</button>`).join('')}</div><div class="btns"><button class="primary" data-act="autoGo">Lancer la mission${set.size ? ` (${set.size})` : ''}</button></div>` : `<p class="muted small">${k === 'rallier' ? 'Ni lieu libre ni route inconnue près de chez vous.' : on === 'pays' || k === 'prendre' ? 'Aucun ennemi connu : il faut être en guerre.' : on === 'voie' ? 'Aucune grande route ne passe chez vous ou chez vos amis.' : 'Aucune région à vous.'}</p>`}<p class="muted small">Elle rentre d’elle-même se reposer quand elle est épuisée, puis repart. La déplacer ou l’arrêter met fin à la mission.</p></details>`;
  }
  /** Ordres d'une flotte. */
  seaHtml(f) {
    const g = this.g; let b = '<h4>Ordres en mer</h4>'; if (f.task) b += `<div class="card"><div class="row"><span><b>${SEATASKS[f.task].name}</b><br><small class="fx">${SEATASKS[f.task].text}${f.taskN ? ` · depuis ${f.taskN} mois` : ''}</small></span><button class="mini" data-act="ftask" data-k="">Lever</button></div></div>`;
    return b + `<div class="btns col ords">${Object.entries(SEATASKS).filter(([k]) => k !== f.task && k !== 'crs').map(([k, T]) => [k, T, g.canTask(f, k)]).filter(([k, , w]) => !w || !['bomb', 'raz', 'bloc', 'cano', 'rec'].includes(k)).map(([k, T, w]) => `<button data-act="ftask" data-k="${k}" class="${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''}>${T.name}<br><small>${T.text}</small></button>`).join('')}</div>`;
  }
  /** Ordres de campagne : postures, marche, poursuite, et ce qu'on peut tenter sur place. */
  ordersHtml(f) {
    const g = this.g, foe = g.sites[f.at]?.owner && g.atWar(f.owner, g.sites[f.at].owner), btn = (act, txt, sub, w, on) => `<button data-act="${act}" class="${on ? 'on' : w ? 'dis' : ''}" ${w && !on ? `data-why="${esc(w)}"` : ''}>${txt}<br><small>${sub}</small></button>`;
    let b = `<h4>Ordres de campagne</h4><div class="btns"><label class="chk"><input type="checkbox" data-chg="fhaste" ${f.haste ? 'checked' : ''}> Marche forcée</label><label class="chk"><input type="checkbox" data-chg="fchase" ${f.chase ? 'checked' : ''}> Poursuivre les vaincus</label></div><p class="muted small">Marche forcée : +50 % de vitesse, mais fatigue et traînards. Poursuite : l’ennemi battu perd bien plus d’hommes, surtout face à la cavalerie, et votre armée se fatigue.</p>`;
    if (f.task) b += `<div class="card"><div class="row"><span><b>${TASKS[f.task].name}</b><br><small class="fx">${TASKS[f.task].text}${f.taskN ? ` · depuis ${f.taskN} mois` : ''}</small></span><button class="mini" data-act="ftask" data-k="">Lever</button></div></div>`;
    b += `<div class="btns col ords">${Object.entries(TASKS).filter(([k]) => k !== f.task).map(([k, T]) => [k, T, g.canTask(f, k)]).filter(([k, , w]) => !w || !['drill', 'rav', 'conv'].includes(k)).map(([k, T, w]) => btn(`ftask" data-k="${k}`, T.name, T.text, w)).join('')}</div>`;
    if (f.at == null) return b; const S = [];
    if (f.mode === 'siege') { const w = g.canBribe(f); S.push(btn('fbribe', `Acheter un officier de la garnison · ${g.bribeCost(f)} or`, `${Math.round(100 * g.bribeOdds(f))} % de chances que les portes s’ouvrent ; la moitié est perdue en cas d’échec`, w)); }
    if (foe && g.shareOf(g.sites[f.at], g.cultOf(f.owner)) >= 0.3) { const w = g.canRise(f); S.push(btn('frise" data-f="', 'Soulever le pays · 120 or', w ? esc(w) : `environ ${pl(g.riseSize(f, false), 'unité')} de partisans ; des villes sans garnison peuvent changer de camp`, w), btn('frise" data-f="1', 'Soulever le pays et affranchir les esclaves · 120 or', w ? esc(w) : `environ ${pl(g.riseSize(f, true), 'unité')} et plus de villes ; loyauté −8 chez vos nobles et vos marchands`, w)); }
    else if (foe) { const w = g.canFree(f); S.push(btn('ffree', 'Promettre la liberté aux esclaves', w ? esc(w) : '1 à 3 unités d’affranchis vous rejoignent ; loyauté −8 chez vos nobles et vos marchands', w)); }
    return b + this.razziaHtml(f) + (S.length ? `<h4>Sur place</h4><div class="btns col ords">${S.join('')}</div>` : '');
  }
  /** Diplomatie de la canonnière : conditions posées devant un port étranger. */
  ultHtml(f) {
    const g = this.g, s = g.ultPort(f); if (!s || g.friendly(f.owner, s.owner)) return ''; const w = g.canShell(f), L = Object.entries(ULT).filter(([k]) => k !== 'paix' || g.atWar(f.owner, s.owner));
    return `<h4>Sous vos canons : ${esc(s.name)}</h4><p class="muted small">${esc(g.polityName(s.owner))} écoute mieux quand il est petit et que sa capitale est à portée. Exiger coûte 1 de réputation, tirer en coûte 6 hors d’une guerre.</p><div class="btns col ords">${L.map(([k, U]) => { const y = g.canUlt(f, k); return `<button data-act="ult" data-k="${k}" class="${y ? 'dis' : ''}" ${y ? `data-why="${esc(y)}"` : ''}>${U.name}${y ? '' : ` · ${Math.round(100 * g.ultOdds(f, k))} %`}<br><small>${k === 'or' ? `environ ${n0(g.ultGold(s.owner))} or` : U.text}</small></button>`; }).join('')}<button class="danger ${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''} data-act="shell">Coup de semonce<br><small>frappe la ville ; ses chances de céder montent pendant deux ans</small></button></div>`;
  }
  /** Tableau en tête d'une armée ou d'une flotte. */
  forceBand(f, fleet) { const g = this.g, s = g.forceSite(f), fam = famOf(f.owner); return band(fleet ? [`a_mer_${fam}`, 'a_mer'] : f.mode === 'siege' ? ['a_siege', `a_terre_${fam}`, 'a_terre'] : [`a_terre_${fam}`, 'a_terre'], '', fleet ? '' : cityBg(s, g.date.month, g.regions[s.region]?.name)); }
  // ---------- flux marchands ----------
  /** Courants qui passent par un lieu ou suivent une grande route ; show : les dessiner aussi sur la carte. */
  fluxHtml(o, show = true) {
    const g = this.g, me = g.player, L = g.fluxAt(o), sum = (A) => { const m = new Map(); for (const [p, v] of A) { const k = p === me ? 'Vous' : this.knowsPolity(p) ? POLITIES[p].short : 'Marchands étrangers'; m.set(k, (m.get(k) || 0) + v); } return [...m].sort((x, y) => y[1] - x[1]).map(([k, v]) => `${esc(k)} ${n0(v)}`).join(' · '); }; if (!L.length) return '<h4>Courants marchands</h4><p class="muted small">Aucun marchand ne passe par ici en ce moment.</p>'; const S = g.sites, T = g.fluxSum(L), key = (x) => `${x.p}|${x.r.a}`, who = (p) => (p === me ? 'Vous' : this.knowsPolity(p) ? POLITIES[p].short : 'Marchands étrangers'); if (show) this.fluxShow = L.slice(0, 40);
    let b = `<h4>Courants marchands (${L.length})</h4><div class="stats"><div><i>Marchandises</i><b>${n0(T.g)} or</b></div><div><i>Vivres</i><b>${n0(T.food)}</b></div><div><i>À vous</i><b class="pos">${n0(T.own)} or</b></div></div>`;
    if (T.by.length) b += `<p class="small">Qui commerce : ${sum(T.by)}.${T.toll.length ? `<br>Péages perçus : ${sum(T.toll)}.` : ''}${T.foe >= 1 ? `<br><span class="pos">Couper ici ferait perdre ${n0(T.foe)} or par mois à vos ennemis.</span>` : ''}</p>`;
    const n = this.fluxAll ? 60 : 8; b += L.slice(0, n).map((x) => { const r = x.r, on = this.fluxSel === key(x); return `<div class="row link flx ${on ? 'on' : ''}" data-act="fluxPick" data-p="${x.p}" data-a="${r.a}"><span class="grow">${resImg(r.res)}<b>${RESOURCES[r.res].name}</b> <small>${esc(S[r.a].name)} → ${esc(g.destName(r))}</small><br><small class="fx">${esc(who(x.p))} · ${r.sea ? 'par mer' : 'par caravane'}${x.food >= 0.5 ? ` · ${n0(x.food)} vivres` : ''}</small></span><small class="${r.stop ? 'neg' : ''}">${r.stop ? esc(r.stop) : `${n0(x.g)} or`}</small></div>`; }).join('');
    if (L.length > 8) b += `<div class="btns"><button class="mini" data-act="fluxMore">${this.fluxAll ? 'Moins' : `Voir les ${L.length}`}</button></div>`; return b + '<p class="muted small">Touchez un courant pour ne voir que lui sur la carte. Vert : vivres. Plus le trait est large, plus il rapporte.</p>';
  }
  /** Un carrefour en pleine mer. */
  vMer(s) {
    const g = this.g, h = (g.straitHold || {})[s.index], here = g.visibleForces().filter((f) => f.at === s.index), sel = g.forces.get(this.selForce); let b = band(['mer_' + (/étroit|Mandeb/.test(s.name) ? 'detroit' : 'large'), 'mer_large']);
    b += `<p class="small">${h ? `Passage tenu par <b>${esc(g.polityName(h))}</b>, qui y lève un péage.` : 'Personne ne tient ce passage.'} Une flotte postée ici peut patrouiller, bloquer ou prendre les cargaisons ennemies.</p>`;
    if (sel && g.isFleet(sel) && sel.owner === g.player && sel.at !== s.index) b += `<div class="btns"><button class="primary" data-act="moveTo" data-i="${s.index}">Envoyer ${esc(sel.name)} ici</button></div>`;
    if (here.length) b += '<h4>Flottes sur place</h4>' + here.map((f) => `<div class="row ${f.owner === g.player ? 'link" data-act="openForce" data-f="' + f.id : ''}"><span>${ICON.flag} ${esc(f.owner === g.player ? f.name : g.polityName(f.owner))} · ${pl(g.shipsOf(f), 'navire')}</span></div>`).join('');
    return { title: esc(s.name), sub: '<span class="muted">Carrefour maritime</span>', body: b + this.fluxHtml({ i: s.index }) };
  }
  /** Fiche d'une grande route : son tableau, son état, ses étapes et ses courants. */
  vRoute() {
    const g = this.g, v = g.voies[this.voieCur]; if (!v) { this.view = 'monde'; this.tab = 'grandes'; return this.vArbre('monde'); } const S = g.sites, m = S[v.et[Math.floor(v.et.length / 2)]]; this.voieShow = v;
    const b = band([`v_${v.id}`, v.h ? '' : v.sea ? 'v_mer' : 'v_terre'], `<span class="tagc gold">${esc(voieState(v))}</span><span class="tagc">${pl(v.et.length, 'étape')}</span>`, cityBg(m, g.date.month, g.regions[m.region]?.name)) + `<span class="vbar big"><i style="width:${v.off || v.left ? 0 : Math.round(v.pros)}%"></i></span>` + this.voieBody(v) + this.fluxHtml({ kind: 'voie', id: v.id });
    return { title: esc(v.nom), sub: '<button class="mini" data-act="voieBack">‹ Grandes routes</button>', body: b };
  }
  /** Ligne par type de troupe : nombre de soldats (ou de navires), sans détail de régiments. */
  troopRows(us, speed) {
    const g = this.g, T = g.byType(us);
    return TYPES.filter((k) => T[k]).map((k) => { const L = us.filter((u) => typeOf(u) === k), u0 = L.reduce((a, b) => (b.men > a.men ? b : a)), ship = u0.cls === 'ship', vet = Math.round(avg(L, (u) => u.vet || 0));
      return `<div class="row"><span class="grow">${spriteImg(u0.cls, u0.cult || POLITIES[u0.owner].culture, POLITIES[u0.owner].css, NAVLV[u0.nav])} <b>${this.typeName(k)}</b><small>${esc([...new Set(L.map((u) => g.unitName(u)))].join(', '))}${vet ? ` ${'★'.repeat(Math.min(3, vet))}` : ''}${ship && speed ? ` · ${Math.round(CLASSES.ship.speed * navSpeed(u0))} km/mois` : ''}</small></span><b>${n0(T[k])}</b></div>`; }).join('');
  }
  typeName(k) { const [c, nav] = k.split(':'); return nav ? NAVS[nav].name : CLASS_NAMES[c]; }
  xferTargets() {
    const g = this.g, x = this.xf, s = g.sites[x.i], me = g.player, L = [];
    if (x.A.f && s.owner === me && s.kind !== 'mer') L.push({ side: { g: true }, name: 'Garnison', attr: 'data-g="1"' });
    for (const f of g.forces.values()) if (f.owner === me && f.at === x.i && f.id !== x.A.f) L.push({ side: { f: f.id }, name: f.name, attr: `data-f="${f.id}"` });
    L.push({ side: { neuf: true }, name: x.A.f ? 'Nouveau détachement' : 'Nouvelle force', attr: 'data-neuf="1"' });
    if (x.A.g) L.push({ side: { out: true }, name: 'Renvoyer chez eux', attr: '' });
    return L;
  }
  xferOpen(i, A) {
    this.xf = { i, A, B: null, d: {} };
    const L = this.xferTargets(); this.xf.B = L[0].side;
    $('modal').hidden = false; if (this.rM) this.rM.id = null; this.xferWrite();
  }
  /** Types proposés : les navires ne vont pas dans une armée de terre. */
  xferKeys() {
    const g = this.g, x = this.xf, s = g.sites[x.i];
    x.a = g.byType(g.sideUnits(s, x.A)); x.b = g.byType(g.sideUnits(s, x.B));
    const land = (S) => S.f && !g.isFleet(g.forces.get(S.f));
    return TYPES.filter((k) => (x.a[k] || x.b[k]) && !(k.startsWith('ship') && (land(x.A) || land(x.B))));
  }
  xferWrite() {
    const g = this.g, x = this.xf, L = this.xferTargets(), same = (a, b) => a.f === b.f && !!a.g === !!b.g && !!a.neuf === !!b.neuf && !!a.out === !!b.out;
    const nameA = x.A.g ? 'Garnison' : g.forces.get(x.A.f).name, nameB = L.find((t) => same(t.side, x.B)).name, keys = this.xferKeys();
    $('modal').innerHTML = `<div class="dlg xfer"><h3>Transférer des troupes</h3><p class="muted">${esc(g.sites[x.i].name)}</p><div class="btns">${L.map((t) => `<button data-act="xferTo" ${t.attr} class="${same(t.side, x.B) ? 'on' : ''}">${esc(t.name)}</button>`).join('')}</div><div class="xhead"><b>${esc(nameA)}</b><span>⇄</span><b>${esc(nameB)}</b></div>${keys.map((k) => { const a = x.a[k] || 0, b = x.b[k] || 0, m = x.d[k] || 0; return `<div class="xrow">${this.xferIcon(k)}<div class="xbody"><div>${this.typeName(k)}</div><div class="xline"><b data-l="${k}">${n0(a - m)}</b><input type="range" min="0" max="${a + b}" step="1" value="${b + m}" data-inp="xq" data-k="${k}" aria-label="${this.typeName(k)}"><b data-r="${k}">${n0(b + m)}</b></div></div></div>`; }).join('') || '<p class="muted">Rien à transférer ici.</p>'}<p class="small neg" id="xwhy">${esc(this.xferWhy())}</p><div class="btns xfoot"><button data-act="xferClose">Annuler</button><button data-act="xferAll">Tout déplacer</button><button class="primary" data-act="xferOk">Valider</button></div></div>`;
  }
  xferIcon(k) {
    const g = this.g, x = this.xf, s = g.sites[x.i], u = [...g.sideUnits(s, x.A), ...g.sideUnits(s, x.B)].filter((v) => typeOf(v) === k).sort((a, b) => b.men - a.men)[0];
    return u ? `<span class="xico">${spriteImg(u.cls, u.cult || POLITIES[u.owner].culture, POLITIES[u.owner].css, NAVLV[u.nav])}</span>` : '<span class="xico"></span>';
  }
  xferWhy() { const x = this.xf; return Object.values(x.d).some(Boolean) ? this.g.transferCheck(x.i, x.A, x.B, x.d) || '' : ''; }

  vForce() {
    const g = this.g; const f = g.forces.get(this.selForce);
    if (!f) { this.view = 'armees'; return this.vArmees(); }
    const gen = g.generalOf(f); const site = g.forceSite(f); const fleet = g.isFleet(f);
    const free = g.courtOf(g.player).filter((x) => x.force === f.id || g.isIdle(x)).sort((a, b) => g.talent(b, fleet ? 'sea' : 'war') - g.talent(a, fleet ? 'sea' : 'war'));
    const others = g.mergeable(f);
    let b = this.forceBand(f, fleet) + this.envoiHtml({ f: f.id }, f.owner === g.player && !fleet && f.provisions < 2.5) + `<div class="stats"><div><i>Effectif</i><b>${n0(g.forceMen(f))}</b></div><div><i>Moral</i><b class="${f.morale < 40 ? 'neg' : ''}">${f.morale}</b></div><div><i>Vivres</i><b class="${f.provisions < 1 ? 'neg' : ''}">${f.provisions.toFixed(1)} m</b></div><div><i>Vitesse</i><b>${Math.round(g.forceSpeed(f))} km</b></div><div><i>Puissance</i><b>${Math.round(g.forcePower(f))}</b></div><div><i>Lieu</i><b>${esc(site.name)}</b></div><div><i>Expérience</i><b>${GRADES[Math.round(avg(g.forceUnits(f), (u) => u.vet || 0))]}</b></div><div><i>Armement</i><b class="${avg(g.forceUnits(f), (u) => u.tech) < g.eraTech() - 3 ? 'neg' : ''}">niv. ${Math.round(avg(g.forceUnits(f), (u) => u.tech))}</b></div><div><i>Qualité</i><b>×${avg(g.forceUnits(f), (u) => g.quality(u) / (1 + 0.03 * g.eraTech())).toFixed(1).replace('.', ',')}</b></div></div>`;
    b += this.etrHtml(g.forceUnits(f));
    { const m = g.troopMood(f); if (Math.abs(m) >= 0.08) b += `<p class="small ${m < 0 ? 'neg' : 'pos'}">${m < 0 ? 'Des régiments d’une autre culture servent à contrecœur : un général des leurs ou une meilleure acceptation les apaiserait.' : 'Ces régiments suivent volontiers un chef de leur culture.'}</p>`; }
    if (f.at != null && site.owner === f.owner) { const c = g.equipCost(g.forceUnits(f), site); if (c >= 1) b += `<div class="btns"><button data-act="rearm" class="${this.me().gold < c ? 'dis' : ''}">Rééquiper au niveau ${g.effTech(site)} · ${n0(c)} or</button></div>`; }
    if (f.why?.length) b += this.whyHtml('Pourquoi ce moral (dernier mois)', f.why);
    if (f.conv) { const c = f.conv; b += `<p class="small ${c.none ? 'neg' : ''}">${c.none ? (c.cut ? `Convois coupés par ${esc(g.polityName(c.cut))}. Une armée à vous aussi forte, postée au même endroit, rouvre la route.` : 'Trop loin : aucun convoi ne peut la rejoindre.') : `Convoi depuis <a data-act="goSite" data-i="${c.b}">${esc(g.sites[c.b].name)}</a>, ${n0(c.km)} km${c.sea ? ' dont une partie en mer' : ''} : ${c.eff} % des vivres arrivent${c.got < 99 ? `, et couvrent ${c.got} % du besoin` : ''}.${c.full ? ' La route est trop étroite pour davantage.' : ''}${c.prey ? ` <span class="neg">Les navires de ${esc(g.polityName(c.prey.o))} en prennent ${c.prey.v} %.</span>` : ''}`}</p>`; }
    if (!fleet && f.trail && g.t - f.trail.t <= 1) b += `<p class="muted small">Dernière étape par ${['un sentier', 'une piste', 'un chemin', 'une bonne route', 'une grande route'][f.trail.l]} : ${n0(f.trail.n)} hommes perdus en chemin.</p>`;
    if (f.route.length || f.edge) { const i = f.route[f.route.length - 1] ?? f.edge.to; b += `<div class="muted">Destination : ${g.isKnown(i) ? esc(g.sites[i].name) : 'le bout d’une route inexplorée'}</div>`; }
    if (this.moveList === f.id) return { title: `Déplacer : ${esc(f.name)}`, sub: '', body: this.moveHtml(f) };
    if (fleet) {
      const cale = g.holdOf(f);
      b += `<div class="card"><p class="small"><b>Transport de troupes</b><br>${f.ferry ? `Entre les ports de : ${f.ferry.map((r) => esc(g.regions[r].name)).join(', ')}. Les armées y prennent la mer toutes seules.` : 'Confiez-lui des provinces : vos armées passeront par la mer entre leurs ports.'} <span class="muted">${n0(Math.max(0, cale))} hommes par voyage.</span></p><div class="btns"><button data-act="ferry" data-f="${f.id}">${f.ferry ? 'Changer les provinces' : 'Choisir les provinces'}</button>${f.ferry ? `<button data-act="ferryOff" data-f="${f.id}">Retirer des transports</button>` : ''}</div></div>`;
      b += this.corsHtml({ f: f.id });
    }
    if (!fleet && f.at != null && !f.route.length && g.resiste(site)) b += `<div class="btns">${this.soumettreHtml(site)}</div>`;
    if (!fleet && f.at != null && !site.owner && g.claimable(site)) b += `<div class="btns"><button class="primary" data-act="occupy" data-i="${site.index}">Occuper ${esc(site.name)} · gratuit</button></div>`;
    if (!fleet) b += this.explHtml(f);
    b += `<div class="btns"><button class="primary" data-act="moveMode">Déplacer…</button><button data-act="stopForce">Arrêter</button>`;
    if (!fleet || (f.at != null && site.owner === f.owner)) b += `<button data-act="garrison">Mettre en garnison</button>`;
    if (fleet && f.at != null && g.forceUnits(f).some((u) => u.cls !== 'ship')) b += `<button data-act="disembark">Débarquer les troupes</button>`;
    b += `<button data-act="centerForce">Voir sur la carte</button></div>`;
    { const mc = g.mercIds(f.id), up = (L) => n0(g.upkeepOf(L)); b += `<div class="btns"><button data-act="demob" data-f="${f.id}">Démobiliser ${fleet ? 'la flotte' : 'l’armée'} · −${up(f.units)} or/mois</button>${mc.length && mc.length < f.units.length ? `<button data-act="demob" data-f="${f.id}" data-merc="1">Seulement les mercenaires · −${up(mc)} or/mois</button>` : ''}</div>`; }
    if (others.length) b += `<h4>Au même endroit</h4><div class="btns col ords">${others.map((o) => `<button data-act="unite" data-f="${f.id},${o.id}">Réunir avec ${esc(o.name)}<br><small>${fleet ? `${pl(g.shipsOf(o), 'navire')} · ` : ''}${n0(g.forceMen(o))} hommes${g.generalOf(o) ? ` · ${esc(g.generalOf(o).name)}` : ''}</small></button>`).join('')}${others.length > 1 ? this.uniteBtn([f, ...others]) : ''}</div>`;
    b += `<div class="row"><span>${fleet ? 'Amiral' : 'Général'}</span><select data-chg="fgen">${`<option value="">— aucun —</option>` + free.map((x) => `<option value="${x.id}" ${gen && gen.id === x.id ? 'selected' : ''}>${esc(x.name)} (${fleet ? 'mer' : 'guerre'} ${Math.round(g.talent(x, fleet ? 'sea' : 'war'))})</option>`).join('')}</select></div>`;
    const chef = g.battleChief(f);
    b += chef ? `<div class="row"><span>En bataille</span><small class="fx">${esc(chef.name)} choisit la tactique</small></div>` : `<div class="row"><span>En bataille</span><select data-chg="fstance">${Object.entries(STANCES).filter(([k]) => k !== 'auto').map(([k, v]) => `<option value="${k}" ${f.stance === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`;
    if (f.at != null && site.owner && g.atWar(f.owner, site.owner) && g.aFranchi(f, site)) b += `<p class="small neg">Vos hommes ont dû franchir un fleuve : les défenseurs se battent à +30 %.</p>`;
    if (f.mode === 'siege' || (f.at != null && site.owner && g.atWar(f.owner, site.owner))) {
      b += `<div class="row"><span>Siège</span><select data-chg="fsiege">${[['auto', 'Automatique'], ['blockade', 'Blocus'], ['bombard', 'Bombarder'], ['assault', 'Assaut']].map(([k, v]) => `<option value="${k}" ${f.siegeMode === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>`;
      b += this.siegeLigne(f, site) + `<div class="btns"><button data-act="negotiate">Négocier la reddition</button><label class="chk"><input type="checkbox" data-chg="fpill" ${f.pillage ? 'checked' : ''}> Piller à la prise</label></div>`;
    }
    b += this.butinLigne(f);
    const G = g.groupOf(f), M = G && g.marshalOf(G);
    if (G) b += `<div class="card"><p class="small"><b>${esc(G.name)}</b> : ${M ? `le maréchal ${esc(M.name)} donne les ordres de cette armée à chaque tour.` : 'sans maréchal, l’armée attend.'} Un ordre de marche ou une mission de votre part l’en retire.</p><div class="btns"><button data-act="fleave">Retirer du groupe</button></div></div>`;
    if (f.garde != null) b += `<p class="small">Rentre en garnison à ${esc(g.sites[f.garde].name)}.</p>`;
    b += (fleet ? this.ultHtml(f) : '') + (G || f.auto?.k === 'course' ? '' : this.autoHtml(f)) + (fleet ? this.seaHtml(f) : this.ordersHtml(f));
    b += `<h4>Effectifs</h4>` + this.troopRows(g.forceUnits(f), true);
    if (f.at != null) b += `<div class="btns"><button class="primary" data-act="xfer" data-i="${f.at}" data-f="${f.id}">Transférer des troupes</button></div>`;
    if (f.at != null && !fleet) for (const o of [...g.forces.values()].filter((o) => o.owner === f.owner && o.at === f.at && g.isFleet(o))) b += `<div class="btns"><button data-act="embark" data-o="${o.id}">Embarquer sur ${esc(o.name)}<br><small>${n0(Math.max(0, g.holdOf(o)))} places à bord</small></button></div>`;
    return { title: esc(f.name), sub: `<button class="mini" data-act="back">‹ Armées</button><button class="mini" data-act="forceNom">Renommer</button>`, body: b };
  }

  // ---------- vue : diplomatie ----------
  /** Une offre de paix en attente : rien n'est signé tant qu'on n'a pas répondu oui. */
  peaceOffers() { return (this.g.demands || []).map((d, k) => (d.type === 'paix' ? this.peaceCard(d, k) : ACCORDS[d.type] ? this.treatyCard(d, k) : '')).join(''); }
  /** Un accord proposé : rien n'est signé sans un oui. */
  treatyCard(d, k) {
    const g = this.g, [titre, effet] = ACCORDS[d.type];
    return `<div class="card"><b>${esc(g.polityName(d.from))} propose ${titre}</b><p class="muted small">${effet}</p>${d.type === 'passage' ? this.passageTxt(d.from) : ''}<p class="muted small">Sans réponse sous ${Math.max(1, 3 - (g.t - d.t))} mois, c’est un refus.</p><div class="btns"><button data-act="answer" data-k="${k}" data-y="1">Accepter</button><button data-act="answer" data-k="${k}" data-y="">Refuser</button></div></div>`;
  }
  /** Ce que rapporte un droit de passage, et ce qu'il coûte. */
  passageTxt(q) {
    const g = this.g, S = g.sites, B = g.passageBilan(q), nom = (i) => esc(S[i].name), roy = (o) => esc(g.polityName(o)), mois = (t) => (t < 1 ? `${Math.max(1, Math.round(t * 30))} j` : `${t < 10 ? String(Math.round(t * 10) / 10).replace('.', ',') : Math.round(t)} mois`), liste = (L, f, n = 3) => L.slice(0, n).map(f).join(', ') + (L.length > n ? ` et ${L.length - n} autre${L.length - n > 1 ? 's' : ''}` : ''), P = [], C = [];
    if (B.neufs.length) P.push(`<b>${B.neufs.length} de vos lieux devien${B.neufs.length > 1 ? 'nent accessibles' : 't accessible'}</b> à vos armées depuis ${nom(B.de)} : ${liste(B.neufs, (x) => `${nom(x.i)} (${mois(x.t)})`)}`);
    if (B.vite.length) P.push(`<b>Trajets plus courts</b> vers ${B.vite.length} de vos lieux depuis ${nom(B.de)} : ${liste(B.vite, (x) => `${nom(x.i)} ${mois(x.t1)} au lieu de ${mois(x.t0)}`)}`);
    for (const f of B.fronts) P.push(`<b>Contre ${roy(f.q)}</b>, en guerre avec vous : ses terres à ${mois(f.t1)}${f.t0 < Infinity ? ` au lieu de ${mois(f.t0)}` : ', hors d’atteinte aujourd’hui'}`);
    if (B.cours.length) P.push(`<b>${B.cours.length} cour${B.cours.length > 1 ? 's nouvelles' : ' nouvelle'}</b> où ouvrir une ambassade : ${liste(B.cours, roy)}`);
    if (!P.length) P.push('<b>Presque rien aujourd’hui</b> : aucun trajet plus court depuis votre capitale, aucune cour nouvelle à joindre'); P.push('Relation +3 (un refus : −3)');
    C.push(B.eux.armees ? `${pl(B.eux.armees, 'armée')} (${n0(B.eux.hommes)} hommes en tout) pourr${B.eux.armees > 1 ? 'ont' : 'a'} entrer sur vos terres` : 'Ses armées pourront entrer sur vos terres'); if (B.eux.guerres.length) C.push(`En guerre contre ${liste(B.eux.guerres, roy)}, dans votre voisinage : elles pourront passer chez vous pour frapper`); if (B.eux.cours.length) C.push(`Pourra ouvrir une ambassade dans ${B.eux.cours.length} cour${B.eux.cours.length > 1 ? 's nouvelles' : ' nouvelle'}`);
    const or = B.marchands ? `Aucun or : vos marchands passent déjà${B.taux ? `, au péage habituel de ${Math.round(B.taux * 100)} %` : ''}, avec ou sans cet accord.` : 'Aucun or : vos marchands restent refoulés tant que la relation est trop mauvaise.';
    return `<p class="small"><b>Ce que vous y gagnez</b> · ${B.lieux} de ses lieux connus${B.regions.length ? ` (${esc(B.regions.join(', '))})` : ''}</p><ul class="small">${P.map((x) => `<li>${x}</li>`).join('')}</ul><p class="small"><b>Ce que l’autre y gagne</b></p><ul class="small">${C.map((x) => `<li>${x}</li>`).join('')}</ul><p class="muted small">${or}</p>`;
  }
  peaceCard(d, k) {
    const g = this.g;
    return `<div class="card"><b>${esc(g.polityName(d.from))} propose la paix</b><p class="muted small">${esc(g.peaceTerms(d))}${d.group ? '' : ' Ce seul royaume se retire de la guerre.'} Sans réponse sous ${Math.max(1, 3 - (g.t - d.t))} mois, la guerre continue.</p><div class="btns"><button data-act="answer" data-k="${k}" data-y="1">Signer la paix</button>${d.win === g.player ? `<button data-act="paixMap" data-p="${d.from}">Fixer mes conditions…</button>` : ''}<button data-act="answer" data-k="${k}" data-y="">Continuer la guerre</button></div></div>`;
  }
  vDiplo() {
    const g = this.g; const me = g.player;
    if (this.diploTarget && this.view === 'diplo') return this.vDiploOne();
    const dem = (g.demands || []).map((d, k) => d.type === 'paix' ? this.peaceCard(d, k) : ACCORDS[d.type] ? this.treatyCard(d, k) : `<div class="card"><b>${esc(g.polityName(d.from))} ${d.type === 'chauth' ? 'exige le chauth' : 'veut percevoir vos impôts'}</b><p class="muted small">${d.type === 'chauth' ? `Vous versez 15 % de vos revenus (${n0(0.15 * Math.max(0, this.me().income))} or par mois) et il ne vous attaque plus. Refuser lui donne un motif de guerre.${g.atWar(g.player, d.from) ? ' <b>Accepter met fin à la guerre.</b>' : ''}` : `Il vous paie ${DIWANI_COST} or tout de suite, puis garde la moitié de l’or de la région ${esc(g.regions[d.opts.region].name)}.`}</p><div class="btns"><button data-act="answer" data-k="${k}" data-y="1">Accepter</button><button data-act="answer" data-k="${k}" data-y="">Refuser</button></div></div>`).join('');
    const known = Object.values(g.polities).filter((p) => p.alive && p.id !== me && this.knowsPolity(p.id));
    known.sort((a, c) => g.power(c.id) - g.power(a.id));
    const b = known.map((p) => {
      const pr = g.pair(me, p.id);
      const tags = [pr.war ? '<span class="tag red">Guerre</span>' : '', g.hasEmb(me, p.id) ? '<span class="tag">Ambassade</span>' : '', pr.alliance ? '<span class="tag">Alliance</span>' : '', pr.lord === me ? '<span class="tag">Protectorat</span>' : '', pr.lord === p.id ? '<span class="tag red">Suzerain</span>' : '', pr.coop ? '<span class="tag">Coopération</span>' : '', pr.passage ? '<span class="tag">Passage</span>' : '', ((n) => (n ? `<span class="tag">Commerce ×${n}</span>` : ''))(g.routesOf(me).filter((r) => g.sites[r.b].owner === p.id).length + g.routesOf(p.id).filter((r) => !r.mk && g.sites[r.b].owner === me).length), pr.truce > 0 ? '<span class="tag">Trêve</span>' : ''].join('');
      return `<div class="row link" data-act="diploWith" data-p="${p.id}"><img class="flag" src="${flagURL(p.id, POLITIES[p.id].css)}"><span class="grow"><b>${esc(POLITIES[p.id].short)}</b><small>${CULTURES[POLITIES[p.id].culture].name} · ${g.countOwned(p.id)} lieux · puissance ${n0(g.power(p.id))}</small>${tags}</span><span class="rel ${pr.rel < 0 ? 'neg' : 'pos'}">${Math.round(pr.rel)}</span></div>`;
    }).join('');
    const EL = g.embList(me), eb = `<p class="muted small">${EL.length} ambassade${EL.length > 1 ? 's' : ''} · ${(this.me().embC || 0).toFixed(1).replace('.', ',')} or par mois. Sans ambassade, on ne peut que faire la guerre ou demander la paix.</p>`;
    return { title: 'Diplomatie', sub: '', body: band('d_liste') + dem + eb + (b || '<p class="muted">Aucun royaume connu.</p>') };
  }
  knowsPolity(pid) { return this.g.sites.some((s) => s.owner === pid && this.g.isKnown(s.index)); }
  vDiploOne() {
    const g = this.g; const me = g.player; const t = this.diploTarget; const pr = g.pair(me, t);
    const act = (type, label, opts = '') => { const ev = g.evaluate(type, me, t, opts ? JSON.parse(opts.replace(/&quot;/g, '"')) : {}); return `<button data-act="propose" data-type="${type}" data-opts="${opts}" class="${ev.ok ? '' : 'dis'}" ${ev.ok ? '' : `data-why="${esc(ev.reason)}"`}>${label}</button>`; };
    let b = band([pr.war ? 'd_guerre' : `d_${famOf(t)}`, `d_${famOf(t)}`, 'd_liste']) + `<div class="stats"><div><i>Relation</i><b class="${pr.rel < 0 ? 'neg' : 'pos'}">${Math.round(pr.rel)}</b></div><div><i>Lieux</i><b>${g.countOwned(t)}</b></div><div><i>Puissance</i><b>${n0(g.power(t))}</b></div></div>`;
    b += this.whyHtml('Ce qui fait bouger la relation chaque mois', g.relParts(t, me)) + this.courtFaceHtml(t);
    b += this.embHtml(t);
    if (!pr.war) b += this.rejoindreHtml(t);
    { const L = g.knownOf(t).slice(0, 14); if (L.length) b += `<details class="eco"><summary><b>Personnages connus (${g.knownOf(t).length})</b></summary>${L.map((x) => this.pCard(x, '', this.postTxt(x))).join('')}<p class="muted small">Vous voyez ses gouverneurs grâce à votre ambassade, ses généraux quand leurs armées sont en vue.</p></details>`; }
    for (const { enemy, c, p: wp } of g.pactCalls(me)) if (enemy === t || c.ally === t) { const l = g.pactLeft(me, enemy, wp, c), far = !g.pactReach(me, enemy, c); b += `<div class="card"><b>Devoir d’alliance</b><p class="small ${l <= 3 ? 'neg' : ''}">Aidez ${esc(g.polityName(c.ally))} contre ${esc(g.polityName(enemy))} ${l > 0 ? `d’ici ${l} mois` : 'tout de suite'}, sinon vous risquez l’exclusion : réputation −15.</p>${far ? `<button data-act="aid" data-p="${enemy}">Envoyer de l’or · ${n0(g.aidCost(me))}</button><p class="muted small">Ennemi hors de portée : l’or compte pour un an.</p>` : '<p class="muted small">Livrez bataille, assiégez ou prenez un lieu ennemi.</p>'}</div>`; }
    const st = [];
    if (pr.chauth) st.push([pr.chauth.by === me ? 'Vous paie le chauth (15 % de ses revenus)' : 'Vous lui payez le chauth (15 % de vos revenus)', 'chauth']);
    if (pr.secret) st.push([pr.secret.by === me ? 'Tribut secret versé (6 %) : si votre protecteur l’apprend, il se vengera' : 'Vous verse un tribut secret', 'secret']);
    for (const d of pr.diwani || []) st.push([`${d.by === me ? 'Vous percevez' : 'Il perçoit'} la moitié de l’or de la région ${g.regions[d.region].name}`, 'diwani', d.region]);
    if (pr.hire) st.push([pr.hire.from === me ? `Vous lui louez ${pr.hire.n} régiments (12 or chacun par mois)` : `Il vous loue ${pr.hire.n} régiments (12 or chacun par mois)`, 'hire']);
    if (st.length) b += `<h4>Tributs et contrats</h4>` + st.map(([x, k, r]) => `<div class="row"><small>${esc(x)}</small><button class="mini" data-act="endPact" data-k="${k}" data-r="${r ?? ''}">Mettre fin</button></div>`).join('');
    if (pr.war) {
      const G = g.warGroup(t), many = G.foes.length > 1, ally = many && G.lead !== t, gap = G.gap; b += `<div class="card"><div class="row"><b>Score de guerre${many ? ' (toute la coalition)' : ''}</b><span class="${gap >= 0 ? 'pos' : 'neg'}">${gap >= 0 ? '+' : ''}${gap}</span></div><small class="muted">${many ? `Menée par ${esc(g.polityName(G.lead))} : ${G.foes.map((e) => esc(POLITIES[e].short)).join(', ')}. ` : ''}Vous : ${G.mine} · Eux : ${G.theirs} · depuis ${g.t - (pr.since ?? 0)} mois. « Proposer la paix » arrête la guerre : le vainqueur garde de ses prises ce que son avance paie, le reste est rendu ; pour obtenir des lieux ou de l’or, « Exiger ».</small></div>`;
      b += `<div class="btns"><button data-act="openWars">Où en est la guerre</button><button class="primary" data-act="paixMap" data-p="${G.lead}">${many ? 'Traité général…' : 'Dicter la paix…'}</button>${ally ? `<button data-act="paixMap" data-p="${t}" data-solo="1">Le faire sortir de la guerre…</button>` : ''}${act('peace', ally ? 'Paix séparée' : 'Proposer la paix')}${(ally ? [t] : G.foes).some((e) => g.occupes(me, e).length + g.occupes(e, me).length) ? act('peace', 'Paix, chacun rend ce qu’il occupe', JSON.stringify({ rendre: 1 }).replace(/"/g, '&quot;')) : ''}${act('chauth', 'Paix contre le chauth')}${this.me().gold > 100 ? act('peace', 'Paix + tribut 100', JSON.stringify({ tribute: 100 }).replace(/"/g, '&quot;')) : ''}</div>`;
    } else {
      if (g.hasEmb(me, t)) b += `<h4>Offrir de l’or</h4><div class="btns">${[250, 1000, 3000].map((n) => { const c = g.canGift(me, t, n); return `<button data-act="gift" data-n="${n}" class="${c.ok ? '' : 'dis'}" ${c.ok ? '' : `data-why="${esc(c.reason)}"`}>${n0(n)} or · +${Math.max(0, Math.round(g.giftGain(me, t, n)))}</button>`; }).join('')}</div><h4>Traités</h4>`;
      if (g.hasEmb(me, t) && !pr.passage && !pr.lord && !pr.alliance) b += `<details><summary>Que rapporterait un droit de passage ?</summary>${this.passageTxt(t)}</details>`;
      if (g.hasEmb(me, t)) b += `<div class="btns">${act('coop', 'Accord de coopération (technologie)')}${act('passage', 'Droit de passage')}${act('alliance', 'Alliance')}${act('marriage', 'Mariage dynastique · 100')}${act('protectorate', 'Exiger un protectorat')}${act('chauth', 'Exiger le chauth · 15 %')}${act('submit', 'Demander sa protection · 10 %')}${act('secret', 'Tribut secret · 6 %')}${act('lend', 'Lui louer 5 régiments')}${act('hireFrom', 'Engager 5 de ses régiments')}</div>`;
      if (POLITIES[me].culture === 'eu' && g.hasEmb(me, t)) { const rs = [...new Set(g.sites.filter((s) => s.owner === t).map((s) => s.region))].filter((r) => g.sites.some((s) => s.owner === me && s.region === r)); if (rs.length) b += `<h4>Percevoir ses impôts (diwani) · ${DIWANI_COST} or</h4><div class="btns">${rs.map((r) => act('diwani', esc(g.regions[r].name), JSON.stringify({ region: r }).replace(/"/g, '&quot;'))).join('')}</div>`; }
      { const R = [...g.routesOf(me).filter((r) => !r.mk && g.sites[r.b].owner === t).map((r) => ['→', r]), ...g.routesOf(t).filter((r) => !r.mk && g.sites[r.b].owner === me).map((r) => ['←', r])]; if (R.length) b += '<h4>Commerce entre vous</h4>' + R.map(([d, r]) => `<div class="row"><small>${d} ${RESOURCES[r.res].name} : ${esc(g.sites[r.a].name)} – ${esc(g.sites[r.b].name)}</small><small class="${r.stop ? 'neg' : 'pos'}">${r.stop ? esc(r.stop) : `${n0(r.v || 0)} or`}</small></div>`).join(''); }
      const why = g.canDeclare(me, t);
      b += `<h4>Guerre</h4><div class="btns"><button data-act="declare" class="danger ${why ? 'dis' : ''}" ${why ? `data-why="${esc(why)}"` : ''}>Déclarer la guerre</button></div><div class="muted small">${g.warMotive(me, t) ? 'Motif : ' + esc(g.warMotive(me, t)) : 'Sans motif valable, votre réputation en souffrira.'}</div>`;
      { const K = g.kinOf(t, me).filter((x) => this.knowsPolity(x.q)); if (K.length) b += `<p class="small neg">De même culture que lui, pourraient le défendre : ${K.map((x) => `${esc(g.polityName(x.q))} (${Math.round(100 * x.chance)} %)`).join(', ')}.</p>`; const D = g.kinOf(me, t); if (D.length) b += `<p class="small pos">S’il vous attaquait, pourraient vous défendre : ${D.map((x) => esc(g.polityName(x.q))).join(', ')}.</p>`; }
      const cancels = [];
      if (pr.coop) cancels.push(['coop', 'Rompre la coopération']); if (pr.passage) cancels.push(['passage', 'Retirer le passage']); if (pr.alliance) cancels.push(['alliance', 'Rompre l’alliance (réputation −7, −15 s’il est en guerre)']);
      if (pr.lord === me) cancels.push(['protectorate', 'Libérer ce protégé']); if (pr.lord === t) cancels.push(['protectorate', 'Se révolter contre ce suzerain']);
      if (cancels.length) b += `<h4>Accords</h4><div class="btns">${cancels.map(([k, n]) => `<button data-act="cancelTreaty" data-k="${k}">${n}</button>`).join('')}</div>`;
    }
    b += this.agentsAt(t) + this.lureHtml(t) + this.agentsIn(t);   // les intrigues en dernier
    return { title: esc(POLITIES[t].name), sub: `<button class="mini" data-act="back">‹ Le monde</button>`, body: b };
  }

  /** Qui gouverne vraiment là-bas, qui est écarté, et ce que votre ambassadeur peut en tirer. */
  courtFaceHtml(t) {
    const g = this.g, me = g.player; if (!g.hasEmb(me, t) && !g.seesInto(me, t)) return ''; const C = g.courtFace(t), a = g.ambassador(me, t), T = a && g.envTie(a), kind = (f) => ({ militaire: 'militaire', noblesse: 'noble', marchand: 'marchande', marin: 'de marins', religieux: 'religieuse', lettres: 'de lettrés', bourgeois: 'bourgeoise', royale: 'princière', courtisane: 'de cour', eunuque: 'd’eunuques', aventurier: 'd’aventuriers' }[FACT[f].a] || ''); if (!C.top) return '';
    return `<div class="card"><small>À la cour domine <b>${esc(facNom(C.top, t))}</b> (faction ${kind(C.top)}). Un ambassadeur du même genre rapproche les deux pays chaque mois et réussit mieux ses missions ouvertes.</small>${C.out.length ? `<br><small>Écartées mais suivies par le peuple : ${C.out.map((f) => `<b>${esc(facNom(f, t))}</b> (${kind(f)})`).join(', ')}. Un envoyé du même genre y trouve des relais pour ses missions secrètes.</small>` : ''}${T ? `<br><small class="pos">${esc(a.name)} : ${T.k === 'dom' ? 'proche de la faction au pouvoir' : 'a des relais chez les mécontents'}</small>` : ''}</div>`;
  }
  /** Ambassade : état, coût, ouverture ou fermeture. */
  embHtml(t) {
    const g = this.g, me = g.player, pr = g.pair(me, t), f1 = (v) => v.toFixed(1).replace('.', ','); if (pr.war) return '';
    const mine = pr.emb && pr.emb[me], his = pr.emb && pr.emb[t], sub = his ? '<br>Il a une ambassade chez vous.' : '';
    if (mine) return `<div class="card"><div class="row"><span><b>Votre ambassade</b><br><small class="fx">Accès par ${mine.by} · ${f1(mine.up)} or par mois${sub}</small></span><button class="mini bad" data-act="closeEmb">Fermer</button></div>${mine.cut ? `<small class="neg">Accès coupé : elle fermera dans ${3 - mine.cut} mois.</small>` : ''}</div>`;
    if (pr.lord) return '<div class="card"><small class="fx">Le lien de protection tient lieu d’ambassade.</small></div>';
    const c = g.canEmb(me, t);
    return `<div class="card"><b>Pas d’ambassade chez eux</b><p class="muted small">Il en faut une pour offrir de l’or, commercer ou signer un traité.${sub}</p>${c.cost ? `<button data-act="openEmb" class="${c.ok ? '' : 'dis'}" ${c.ok ? '' : `data-why="${esc(c.reason)}"`}>Envoyer un émissaire · ${c.cost} or, puis ${f1(g.embUpkeep(me, t))} par mois (par ${c.by})</button>` : `<small class="why">${esc(c.reason)}</small>`}</div>`;
  }

  // ---------- vue : nommer les gouverneurs ----------
  govText(e) { const f = (v, unit, digits = 0) => { const x = Number(v.toFixed(digits)); return x ? `<span class="${x > 0 ? 'pos' : 'neg'}">${x > 0 ? '+' : '−'}${n0(Math.abs(x))} ${unit}</span>` : ''; }; return [f(e.gold, 'or / mois'), f(e.food, 'vivres / mois'), f(e.content, 'contentement'), e.build ? `<span class="${e.build > 0 ? 'pos' : 'neg'}">chantiers ${e.build > 0 ? '−' : '+'}${Math.abs(e.build)} %</span>` : ''].filter(Boolean).join(' · ') || '<span class="muted">aucun effet sensible</span>'; }
  govCard(e, idle, free) {
    const g = this.g, me = g.player, cfg = g.regions[e.r] && (g.polities[me].gov[e.r] || { pct: 0, prio: 'bal' }), now = g.govEffect(me, e.r, e.gov), cur = e.gov ? g.gen.get(e.gov) : null, more = this.govMore === e.r;
    const rank = (L) => L.map((x) => ({ x, d: g.govGain(me, e.r, x.id, now) })).sort((a, b) => b.d.score - a.d.score);
    const line = ({ x, d }, hire) => `<div class="row"><span data-act="openPerson" data-g="${x.id}">${this.pf('p', x)}</span><span class="grow"><b>${esc(x.name)}</b> <small class="muted">gestion ${Math.round(g.talent(x, 'gov'))}</small><small>${this.govText(d)}</small></span><button class="mini" data-act="${hire ? 'govHire' : 'govSet'}" data-r="${e.r}" data-id="${x.id}">${hire ? `Engager<br>${g.hireCost(x, me)} or` : 'Nommer'}</button></div>`;
    const R = rank(idle), F = R.length < 3 || more ? rank(free).slice(0, more ? 8 : 3 - Math.min(2, R.length)) : [];
    let b = `<div class="card"><div class="row"><b class="grow">${esc(g.regions[e.r].name)}</b><small class="muted">${e.n} lieu${e.n > 1 ? 'x' : ''}</small></div>`;
    if (cur) b += `<div class="row"><span data-act="openPerson" data-g="${cur.id}">${this.pf('p', cur)}</span><span class="grow"><b>${esc(cur.name)}</b><small>Apporte : ${this.govText((({ gold, content, build, food }) => ({ gold: now.gold - gold, content: now.content - content, build: now.build - build, food: now.food - food }))(g.govEffect(me, e.r, null)))}</small></span><button class="mini bad" data-act="govSet" data-r="${e.r}" data-id="">Retirer</button></div><div class="row"><select data-chg="gpctSel" data-r="${e.r}">${[0, 10, 20, 30, 50, 70, 100].map((v) => `<option value="${v}" ${cfg.pct === v ? 'selected' : ''}>${v ? `Bâtit ${v} % · ${n0(e.rev * v / 100)} or` : 'Ne bâtit rien'}</option>`).join('')}</select><select data-chg="prio" data-r="${e.r}">${Object.entries(PRIO).map(([k, v]) => `<option value="${k}" ${cfg.prio === k ? 'selected' : ''}>${k === 'food' ? 'Nourriture (+15 % vivres)' : v}</option>`).join('')}</select></div>`;
    if (cur) b += cfg.prio === 'food' ? '<p class="muted small">Il pousse les récoltes : 15 % de vivres en plus.</p>' : `<div class="btns"><button class="mini" data-act="govFoodPrio" data-r="${e.r}">Priorité aux vivres : ${this.govText({ gold: 0, content: 0, build: 0, food: g.govFoodGain(me, e.r) })}</button></div>`;
    if (!cur || more) b += (R.length ? R.slice(0, more ? 30 : 2).map((c) => line(c, false)).join('') : '<p class="muted small">Personne de libre à la cour.</p>') + (F.length ? `<small class="muted">À engager</small>${F.map((c) => line(c, true)).join('')}` : '');
    return b + (more ? '' : `<div class="btns"><button class="mini" data-act="govMore" data-r="${e.r}">${cur ? 'Remplacer' : 'Voir plus de candidats'}</button></div>`) + '</div>';
  }
  vGovs() {
    const g = this.g, me = g.player, P = g.govProvinces(), none = P.filter((e) => !e.gov), L = this.govShowAll ? P : none, idle = g.idleOf(me).filter((x) => !x.stu);
    const free = [...g.gen.values()].filter((x) => x.status === 'free' && !g.isCrown(x, me)).sort((a, b) => g.talent(b, 'gov') - g.talent(a, 'gov')).slice(0, 8);
    let b = `<div class="stats"><div><i>Sans gouverneur</i><b class="${none.length ? 'neg' : 'pos'}">${none.length} / ${P.length}</b></div><div><i>Libres à la cour</i><b>${idle.length}</b></div><div><i>Candidats</i><b>${[...g.gen.values()].filter((x) => x.status === 'free' && !g.isCrown(x, me)).length}</b></div></div>`;
    b += `<div class="btns">${none.length && idle.length ? '<button class="primary" data-act="govBest">Nommer les meilleurs partout</button>' : ''}<button data-act="govAll">${this.govShowAll ? 'Seulement les provinces vides' : 'Voir toutes les provinces'}</button></div><p class="muted small">L’effet affiché est celui du mois prochain. Un nouveau gouverneur reçoit 20 % des revenus de sa province pour bâtir ; vous pouvez changer.</p>`;
    b += this.accordHtml();
    return { title: 'Gouverneurs', sub: '<button class="mini" data-act="provBack">‹ Provinces</button>', body: b + (L.slice(0, 15).map((e) => this.govCard(e, idle, free)).join('') || '<p class="muted">Toutes vos provinces ont un gouverneur.</p>') + (L.length > 15 ? `<p class="muted small">Encore ${L.length - 15} provinces : elles apparaissent à mesure que vous nommez.</p>` : '') };
  }

  /** Destinations d'une force : les lieux du royaume qu'elle peut atteindre, la capitale puis les plus proches. */
  moveHtml(f) {
    const g = this.g, fleet = g.isFleet(f), from = g.forceSite(f), cap = g.polities[g.player].capital, L = g.rallyPlaces(fleet).filter((s) => s.index !== f.at).sort((a, b) => (b.index === cap) - (a.index === cap) || Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y));
    const rows = []; let k = 0;
    for (; k < L.length && (this.moveAll || rows.length < 12); k++) {
      const s = L[k], r = f.at == null ? null : g.route(f.at, s.index, f.owner, fleet); if (!r) continue;
      const m = g.marchEta(f, r.path).m;
      rows.push(`<div class="row link" data-act="moveTo" data-i="${s.index}"><span class="grow"><b>${esc(s.name)}</b>${s.index === cap ? ` ${ICON.crown}` : ''}<small class="muted">${esc(g.regions[s.region]?.name || '')}</small></span><span>${m} mois ›</span></div>`);
    }
    return `<div class="btns"><button class="primary" data-act="moveMap">Choisir sur la carte</button><button data-act="moveBack">Retour</button></div>` + (f.at == null ? '<p class="muted">Cette force est en route : arrêtez-la d’abord.</p>' : rows.join('') || '<p class="muted">Aucune de vos villes n’est accessible d’ici.</p>') + (k < L.length ? '<div class="btns"><button data-act="moveAll">Voir toutes les villes</button></div>' : '');
  }

  // ---------- vue : rassembler ----------
  vRally() {
    const g = this.g, o = this.rallyO || (this.rallyO = { fleet: false, scope: 'all', to: null, keep: true });
    const places = g.rallyPlaces(o.fleet).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
    const regs = [...new Set(g.sites.filter((s) => s.owner === g.player && s.kind !== 'pont').map((s) => s.region))].sort((a, b) => g.regions[a].name.localeCompare(g.regions[b].name));
    const opt = (v, n, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${esc(n)}</option>`;
    let b = `<div class="btns"><button class="${o.fleet ? '' : 'primary'}" data-act="rallyKind">Troupes à terre</button><button class="${o.fleet ? 'primary' : ''}" data-act="rallyKind" data-fleet="1">Navires</button></div>`;
    b += `<div class="row"><span>D’où</span><select data-chg="rallyScope">${opt('all', 'Tout le royaume', o.scope)}<optgroup label="Grande région">${ZONES.map((z, i) => [z, i]).filter(([z]) => regs.some((r) => z[1].includes(g.regions[r].name))).map(([z, i]) => opt(`z:${i}`, z[0], o.scope)).join('')}</optgroup><optgroup label="Province">${regs.map((r) => opt(`r:${r}`, g.regions[r].name, o.scope)).join('')}</optgroup>${o.scope[0] === 'm' ? opt(o.scope, `${o.scope.slice(2).split(',').length} provinces choisies`, o.scope) : ''}</select><button class="mini" data-act="rallyMap">Carte</button></div>`;
    if (o.scope[0] === 'm') b += `<p class="muted small">${o.scope.slice(2).split(',').map((r) => esc(g.regions[r].name)).join(', ')}</p>`;
    b += `<div class="row"><span>Vers</span><select data-chg="rallyTo">${opt('', 'Choisir un lieu…', o.to ?? '')}${places.map((s) => opt(s.index, `${s.name} (${g.regions[s.region]?.name || ''})`, o.to ?? '')).join('')}</select></div>`;
    if (!o.fleet) b += `<label class="chk"><input type="checkbox" data-act="rallyKeep" ${o.keep ? 'checked' : ''}> Laisser une unité dans chaque ville</label>`;
    if (o.to == null) b += '<p class="muted">Choisissez le lieu du rendez-vous.</p>';
    else {
      const P = g.rallyPlan(o);
      b += P.go.length ? `<div class="stats"><div><i>${o.fleet ? 'Navires' : 'Hommes'}</i><b>${n0(o.fleet ? P.ships : P.men)}</b></div><div><i>Départs</i><b>${P.go.length}</b></div><div><i>Tous arrivés</i><b>${P.months} mois</b></div></div>` : '<p class="muted">Personne à faire partir.</p>';
      if (P.blocked) b += `<p class="small neg">${P.blocked} ne ${P.blocked > 1 ? 'peuvent' : 'peut'} pas y aller ${o.fleet ? 'par la mer' : 'par la terre'} : ${P.blocked > 1 ? 'ils restent' : 'il reste'} sur place.</p>`;
      if (P.busy) b += `<p class="muted small">${P.busy} déjà en route ou pris dans un siège : non concerné${P.busy > 1 ? 's' : ''}.</p>`;
      if (P.go.length) b += `<div class="btns"><button class="primary" data-act="rallyGo">Rassembler</button></div><p class="muted small">Ils se réunissent en ${o.fleet ? 'une seule flotte' : 'une seule armée'} en arrivant.</p>`;
    }
    return { title: 'Rassembler', sub: '<button class="mini" data-act="back">‹ Armées</button>', body: b };
  }

  // ---------- vue : alertes ----------
  vAlertes() { return { title: 'À régler et nouvelles', sub: '', body: this.aReglerHtml() + this.journalHtml() }; }
  /** Tout ce qui attend une décision : la même liste derrière la cloche et dans l'Aperçu. */
  aReglerHtml(max = 99) {
    const g = this.g, A = g.alerts.filter((a) => !['unrest', 'food'].includes(a.type) && a.id !== 'gold'), T = g.todo(g.player), li = (act, d, t, s, bad) => `<div class="row link ${bad ? 'alert p1' : ''}" data-act="${act}" ${Object.entries(d).map(([k, v]) => `data-${k}="${v}"`).join(' ')}><span class="grow"><b class="${bad ? 'neg' : ''}">${esc(t)}</b>${s ? `<small class="muted">${esc(s)}</small>` : ''}</span><span>›</span></div>`;
    for (const c of g.gcs || []) if (!c.pj && g.gcReste(c) == null) T.unshift({ t: `${c.nom} : à l’arrêt`, s: 'plus personne n’y travaille', act: 'tab', d: { t: 'encours' }, bad: 1 });
    for (const q of ['mécontent', 'famine']) { const i = T.findIndex((x) => x.bad && x.act === 'goSite' && x.t.includes(q)); if (i >= 0) T.splice(i, 1); }
    const tas = (type, un, des) => { const L = g.alerts.filter((a) => a.type === type); return !L.length ? '' : L.length < 3 ? L.map((a) => li('alert', { id: a.id }, a.text, '', 1)).join('') : `<details class="eco" data-k="al-${type}"><summary><b class="neg">${L.length} ${des}</b></summary>${L.map((a) => li('alert', { id: a.id }, a.text, '', 1)).join('')}</details>`; }, lieux = tas('unrest', 'lieu mécontent', 'lieux mécontents') + tas('food', 'lieu en famine', 'lieux où la famine menace');
    const U = [...A.map((a) => li('alert', { id: a.id }, a.text, '', a.prio <= 2)), ...T.filter((x) => x.bad).map((x) => li(x.act, x.d, x.t, x.s, 1))], L = T.filter((x) => !x.bad).map((x) => li(x.act, x.d, x.t, x.s, 0));
    if (lieux) U.push(lieux);
    if (!U.length && !L.length) return '<p class="small pos">Rien ne presse. Bon règne !</p>';
    return (U.length ? `<h4>Urgent</h4>${U.slice(0, max).join('')}${U.length > max ? `<div class="btns"><button data-act="alertes">Voir les ${U.length - max} autres</button></div>` : ''}` : '') + (L.length ? `<h4>Quand vous voudrez</h4>${L.join('')}` : '');
  }

  // ---------- grandes routes ----------
  /** Une grande route : prospérité, étapes, coupures, équipement. */
  voieCard(v) { const mine = v.et.filter((i) => this.g.sites[i].owner === this.g.player).length; return `<div class="row link voie" data-act="voieOpen" data-id="${v.id}"><span class="grow"><b>${esc(v.nom)}</b> <small class="muted">${voieState(v)}${mine ? ` · ${pl(mine, 'étape')} à vous` : ''}</small><span class="vbar"><i style="width:${v.off || v.left ? 0 : Math.round(v.pros)}%"></i></span></span><span>›</span></div>`; }
  voieBody(v) {
    const g = this.g, me = g.player, S = g.sites, I = g.voieInfo(v), mine = v.et.filter((i) => S[i].owner === me), gold = mine.reduce((a, i) => a + g.voieGold(v, i), 0), d = I.goal - v.pros, cut = I.legs.filter((l) => l.why);
    let b = `<p class="small">${v.left ? `Travaux : encore ${v.left} mois. ` : v.off ? 'Plus personne ne la prend. Elle revivra si des marchands y reviennent en paix. ' : `Prospérité <b>${Math.round(v.pros)}</b> / 100, ${d > 3 ? '<span class="pos">en progrès</span>' : d < -3 ? '<span class="neg">en déclin</span>' : 'stable'}. `}${n0(v.km)} km ${v.sea ? 'surtout par mer' : 'par terre'}, ${I.tr.n ? `${pl(I.tr.n, 'marchand')} la suivent`.replace(/^1 marchand la suivent/, '1 marchand la suit') : 'aucun marchand au long cours'}.${I.keeper ? ` Protecteur : ${esc(g.polityName(I.keeper))}.` : ''}${v.by ? ` Fondée par ${esc(g.polityName(v.by))}.` : ''}${gold >= 0.5 ? ` Vos étapes vous rapportent <b class="pos">+${n0(gold)} or</b> par mois.` : ''}</p>`;
    const F = []; if (cut.length) F.push(...cut.slice(0, 3).map((l) => `<span class="neg">${esc(S[l.a].name)} – ${esc(S[l.b].name)} coupé : ${esc(l.why)}</span>`)); if (I.riv && I.rival > 3) F.push(`<span class="neg">Concurrencée par « ${esc(I.riv.nom)} »</span>`); if (I.guard) F.push(`<span class="pos">Gardée par ${pl(I.guard, 'force')}</span>`); if (F.length) b += `<p class="small">${F.join('<br>')}</p>`;
    b += v.et.map((i) => { const s = S[i], e = v.eq[i], own = s.owner === me, w = own ? g.canEquip(v.id, i) : 'x', k = EQUIP[e?.k || g.equipKind(v, i)], full = (e?.l || 0) >= 2; return `<div class="row"><span class="grow" data-act="goSite" data-i="${i}"><b>${esc(s.name)}</b> <small class="muted">${s.owner ? esc(POLITIES[s.owner].short) : 'libre'}${e?.l ? ` · ${k.name.toLowerCase()} ${'●'.repeat(e.l)}` : ''}${e?.left ? ` · travaux ${e.left} mois` : ''}</small></span>${own && !full && !e?.left && !v.off && !v.left ? `<button class="mini ${w ? 'dis' : ''}" ${w ? `data-why="${esc(w)}"` : ''} data-act="voieEquip" data-id="${v.id}" data-i="${i}">${k.name}${e?.l ? ' II' : ''} · ${EQUIP_COST[e?.l || 0]} or</button>` : ''}</div>`; }).join('');
    if (!v.off && !v.left) { const R = g.pathRoads(v.path); if (R.length) { const c = [0, 0, 0, 0, 0]; for (const r of R) c[r.l]++; const j = R.filter((r) => g.roadUse(r).u > 1).length; b += `<h4>État de la route</h4><p class="small">${c.map((n, i) => [n, i]).filter(([n]) => n).reverse().map(([n, i]) => `${n} ${ROAD[i].name.toLowerCase()}${n > 1 && i < 4 ? 's' : ''}`).join(' · ')}${j ? `. <span class="neg">${pl(j, 'tronçon encombré').replace('tronçon encombrés', 'tronçons encombrés')}</span>` : ''}</p>${this.roadPlanBtn(v.path, 'v', v.id)}`; } }
    return b + `<div class="btns"><button data-act="voieMap" data-id="${v.id}">Voir sur la carte</button>${v.by === me ? `<button data-act="voieNom" data-id="${v.id}">Renommer</button>` : ''}</div>`;
  }
  voiesHtml() {
    const g = this.g, me = g.player, S = g.sites, L = g.voieList(true).sort((a, b) => b.pros - a.pros), mine = L.filter((v) => v.by === me || v.et.some((i) => S[i].owner === me)), oth = L.filter((v) => !mine.includes(v) && !v.off && v.et.some((i) => g.isKnown(i))), dead = L.filter((v) => !mine.includes(v) && v.off && v.et.some((i) => g.isKnown(i)));
    return `<h4>Grandes routes</h4><p class="muted small">Elles sont communes à tous. Plus une route entière prospère, plus chacune de ses étapes rapporte à son maître, et plus les marchands qui la suivent gagnent (jusqu’à +25 %). Guerre, sièges et brigands la font décliner. Vos étapes : <b class="pos">+${n0(this.me().voieIn || 0)} or</b> par mois.</p>`
      + (mine.map((v) => this.voieCard(v)).join('') || '<p class="muted small">Aucune ne passe chez vous.</p>') + `<div class="btns"><button class="primary" data-act="voieNew">Fonder une route…</button></div>`
      + (oth.length ? `<details class="eco" ${oth.some((v) => v.id === this.voieCur) ? 'open' : ''}><summary><b>Ailleurs</b> <small class="muted">${pl(oth.length, 'route')}</small></summary>${oth.map((v) => this.voieCard(v)).join('')}</details>` : '') + (dead.length ? `<p class="muted small">Oubliées : ${dead.map((v) => esc(v.nom)).join(', ')}.</p>` : '');
  }
  voieFit() { const W = this.voieShow; if (!W?.path?.length) return; const X = W.path.map((u) => this.g.sites[u % this.g.sites.length]), x = X.map((q) => q.x), y = X.map((q) => q.y); this.cam.fitBox(Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)); this.renderer.requestDraw(); }
  voieScroll(id) { setTimeout(() => document.querySelector(`[data-act="voieSel"][data-id="${id}"]`)?.scrollIntoView({ block: 'start' }), 60); }
  /** Projet d'une nouvelle route : on touche les villes sur la carte, dans l'ordre du voyage. */
  vVoie() {
    const g = this.g, me = g.player, S = g.sites, P = this.voiePts ||= [], X = P.length > 1 ? g.foundPlan(P) : null; this.voieShow = X?.path ? { path: X.path, et: X.et } : P.length ? { path: [], et: P } : null; this.renderer.requestDraw();
    let b = P.length ? `<div class="btns">${P.map((i, k) => `<button data-act="voieDel" data-k="${k}" aria-label="Retirer ${esc(S[i].name)}"><small class="muted">${k === 0 ? 'Départ' : k === P.length - 1 ? 'Arrivée' : 'Étape'}</small><br>${esc(S[i].name)} ✕</button>`).join('')}</div>` : `<p class="small">D’où partira-t-elle ? Choisissez une ville à vous.</p><div class="btns">${S.filter((s) => s.owner === me && s.kind === 'ville').sort((x, y) => y.lv.urb + y.lv.port - x.lv.urb - x.lv.port || y.pop - x.pop).slice(0, 8).map((s) => `<button data-act="voieAdd" data-i="${s.index}">${esc(s.name)}</button>`).join('')}</div>`;
    const pick = `<div class="btns"><button class="${P.length < 2 ? 'primary' : ''}" data-act="voiePick">${P.length ? 'Toucher la ville suivante sur la carte' : 'Choisir sur la carte'}</button></div>`; if (!X) b += pick;
    if (P.length === 1) b += '<p class="muted small">Touchez les villes dans l’ordre du voyage : la dernière est l’arrivée. Le meilleur chemin entre elles se trace seul.</p>';
    if (X) {
      if (X.path) b += `<div class="stats"><div><i>Longueur</i><b>${n0(X.km)} km</b></div><div><i>Travaux</i><b>${X.left} mois</b></div><div><i>Prix</i><b class="${this.me().gold < X.cost ? 'neg' : ''}">${n0(X.cost)} or</b></div></div><p class="small">${X.sea ? 'Surtout par mer' : 'Surtout par terre'} : ${X.et.map((i) => esc(S[i].name)).join(' → ')}</p>`;
      if (X.path) { const N = g.voieNoms(X.et, X.path, me).slice(0, 4); if (!this.voieN || (!this.voieNLibre && !N.includes(this.voieN))) this.voieN = N[0]; b += `<small class="muted">Son nom</small><div class="btns">${[...new Set([...(this.voieNLibre ? [this.voieN] : []), ...N])].map((x) => `<button class="${x === this.voieN ? 'on' : ''}" data-act="voieNomme" data-n="${esc(x)}">${esc(x)}</button>`).join('')}<button data-act="voieNomme">Autre…</button></div>`; }
      if (!X.ok) b += `<div class="warn">${esc(X.reason)}</div>`; b += `<div class="btns"><button class="primary ${X.ok ? '' : 'dis'}" ${X.ok ? '' : `data-why="${esc(X.reason)}"`} data-act="voieFound">Fonder la route${X.cost ? ` · ${n0(X.cost)} or` : ''}</button></div>`;
      if (X.realms?.length) b += '<h4>Accord des royaumes traversés</h4>' + X.realms.map((q) => { const w = X.need.find((n) => n[0] === q); return `<div class="row"><small>${esc(g.polityName(q))}</small>${w ? `<span><small class="neg">${esc(w[1])}</small> <button class="mini" data-act="voieDiplo" data-q="${q}">Diplomatie</button></span>` : '<small class="pos">d’accord</small>'}</div>`; }).join('');
      b += pick + `<p class="muted small">Elle sera commune à tous. Fondateur, vous y gagnez +3 de réputation, +5 de relation avec chaque royaume traversé, et vos étapes rapportent 10 % de plus. Sans marchands, elle s’éteindra.</p>`;
    }
    b = band('v_nouvelle') + b; return { title: 'Nouvelle route', sub: '<button class="mini" data-act="voieBack">‹ Grandes routes</button>', body: b };
  }
  // ---------- actions ----------
  withTurn(fn) { fn(); this.g.recompute(); this.g.emit(false); }

  get acts() {
    const g = this.g;
    return {
      ...actsChantiers(g), ...actsLogistique(), ...actsOeuvre(g), ...actsMonde(g), ...actsValeur(g), ...actsExplorer, ...actsJournal(g), ...actsReseau(g), ...actsAccord(g), ...actsDefense(g), ...actsPartage(g), ...actsCharroi(g), ...actsArrivee, ...actsSavoir(g), ...actsListes(g),
      view(d) { const v = d.view; this.dropMulti(); if (this.view === v) return this.closeSheet(); this.g.selected = null; if (v === 'diplo') this.diploTarget = null; this.open(v); },
      close() { this.dropMulti(); this.closeSheet(); },
      tab(d) { if (d.t === 'mer') return this.acts.armTab.call(this, { t: 'marine' }); if (d.t === 'forces') return this.acts.armTab.call(this, { t: 'forces' }); this.tab = d.t; const v = VUE[d.t] || 'royaume'; if (this.view !== v) { g.selected = null; this.open(v); } else this.renderSheet(); $('sheetBody').scrollTop = 0; { const o = document.querySelector('.tabs.sub .on'); if (o) o.parentNode.scrollLeft = o.offsetLeft - 90; } this.renderer.requestDraw(); },
      endTurn() { this.doEndTurn(); },
      pleaYes(d) { const r = g.fundWar(d.k, g.player); this.toast(r.ok ? `Guerre déclarée, ${r.gold} or reçus` : r.reason); this.renderSheet(); },
      pleaNo(d) { g.refusePlea(d.k); this.toast('Offre refusée'); this.renderSheet(); },
      musterOpen(d) { const me = this.me(); this.muster = d.i !== '' ? Number(d.i) : me.capital; this.renderSheet(); if (d.i === '') $('sheetBody').scrollTop = 0; },
      musterClose() { this.muster = null; this.renderSheet(); },
      musterGo(d) { const to = this.muster; this.muster = null;   // avant de lever : sinon la fiche recalcule tous les trajets pour rien
        const P = g.muster(to, Number(d.n) || Infinity, !!d.o); if (P.go.length) this.toast(P.months ? `${n0(P.total)} hommes rappelés : au complet dans ${P.months} mois` : `Armée formée : ${n0(P.total)} hommes`, 2800); this.renderSheet(); this.renderer.requestDraw(); },
      homeAsk() { this.homeAsk = !this.homeAsk; this.renderSheet(); },
      homeGo(d) { const P = g.garde(d.k); this.homeAsk = false; this.toast(P.go.length ? (P.months ? `En route : tous en ville dans ${P.months} mois au plus` : 'Les armées sont en garnison') : 'Aucune place libre', 2600); this.renderSheet(); this.renderer.requestDraw(); },
      gNew() { const x = g.marshalPool()[0], G = x && g.newGroup(x.id); if (G) this.gOpen = G.id; this.renderSheet(); this.renderer.requestDraw(); },
      gMap(d) { this.openTheatres(d.g, d.k); },
      gOpen(d) { this.gOpen = this.gOpen === d.g ? null : d.g; this.renderSheet(); },
      gDrop(d) { g.dissolveGroup(d.g); this.renderSheet(); },
      fleave() { const f = g.forces.get(this.selForce), G = f && g.groupOf(f); if (G) g.groupArmy(G.id, f.id, false); this.renderSheet(); this.renderer.requestDraw(); },
      fautoK(d) { this.autoK = d.k; this.renderSheet(); },
      cible(d) { const s = this.pick?.set; if (!s) return; if (s.has(d.to)) s.delete(d.to); else s.add(d.to); this.autoK = this.pick.k; this.renderSheet(); },
      cibleMap(d) { this.autoK = d.k; this.openCibles(this.selForce, d.k); },
      autoGo() { this.autoStart(); },
      autoEdit() { const f = g.forces.get(this.selForce); this.pick = null; this.autoPick(f, f.auto.k); this.pick.edit = true; this.autoK = f.auto.k; this.renderSheet(); },
      rallyMap() { this.openRallyMap(); },
      provMap(d) { this.openProvinces(d.r === undefined ? null : Number(d.r)); },
      paixMap(d) { this.openPaix(d.p, !!d.solo); },
      demob(d) { this.demobFrom(d); },
      fauto(d) { const r = g.setAuto(this.selForce, d.k || null, d.to); this.toast(r.ok ? (d.k ? 'La campagne est entre ses mains' : 'Vous reprenez la main') : r.reason, 2200); if (r.ok) this.autoK = null; this.renderSheet(); },
      ftask(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.setTask(this.selForce, d.k || null); this.toast(r.ok ? (d.k ? (TASKS[d.k] || SEATASKS[d.k]).name : 'Posture levée') : r.reason); this.renderSheet(); },
      fbribe(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.bribe(this.selForce); this.toast(!r.ok ? r.reason : r.win ? 'Les portes s’ouvrent !' : 'L’officier a gardé l’or et la place', 2600); this.renderSheet(); },
      frise(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.rise(this.selForce, !!d.f); this.toast(!r.ok ? r.reason : `${pl(r.units, 'unité')} de partisans${r.won ? `, ${r.won} ville${r.won > 1 ? 's' : ''} libérée${r.won > 1 ? 's' : ''}` : ''}`, 2600); this.renderSheet(); },
      ffree(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.freeSlaves(this.selForce); this.toast(r.ok ? `Affranchis : ${pl(r.units, 'unité')} de plus dans l’armée` : r.reason, 2400); this.renderSheet(); },
      cityTab(d) { this.cityTab = d.t; this.renderSheet(); $('sheetBody').scrollTop = 0; },
      siteStep(d) { const list = this.siteOrder(); const i = list.findIndex((s) => s.index === g.selected); const n = list[(i + Number(d.d) + list.length) % list.length]; this._stay = true; this.goSite(n.index); },
      goSite(d) { this.goSite(Number(d.i)); },
      goArmy(d) { this.cityTab = 'arm'; this.goSite(Number(d.i)); },
      goBat(d) { this.cityTab = 'bat'; this.goSite(Number(d.i)); },
      goGar(d) { this.cityTab = 'arm'; this.goSite(Number(d.i)); },
      batAll(d) { this.batAll = d.k; this.renderSheet(); },
      build(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const i = d.i != null ? Number(d.i) : g.selected, c = g.canBuild(i, d.cat, g.lvOf(g.sites[i], d.cat) + 1); if (!c.ok) return this.toast(c.reason); if (c.cost >= DIRECT || this.me().gold < c.cost) return this.openFin('lot', { L: [[i, d.cat]] }); g.build(i, d.cat); },
      raze(d) { if (d.k) { if (confirm(`Raser : ${g.palNom(d.k)} ?`)) g.razePalace(d.k); return; } const s = g.sites[g.selected]; const what = d.cat === 'wall' ? 'l’enceinte' : g.slotLabel(s, d.cat); if (!window.confirm(`Raser ${what} à ${s.name} ? Aucun remboursement.`)) return; if (g.demolish(s.index, d.cat)) this.toast('Rasé : emplacement libéré'); },
      recruit(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const s = g.sites[g.selected], c = s.qs?.length ? (this.recC && g.quarter(s, this.recC) ? this.recC : g.quarter(s, s.culture) ? s.culture : s.qs[0].c) : null; g.recruit(g.selected, d.cls, g.player, false, c); },
      cancelQ(d) { g.cancelQueue(g.selected, Number(d.k)); },
      monument(d) { this.openFin('monument', { i: d.i != null ? Number(d.i) : g.selected }); },
      occupy(d) { const i = Number(d.i); if (!g.prendreLibre(i)) return this.toast('Il faut une armée arrêtée sur ce lieu libre'); this.toast(`${g.sites[i].name} est à vous`); this.renderSheet(); this.renderer.requestDraw(); },
      soumettre(d) { const f = g.armeeSur(g.sites[+d.i]), nom = g.sites[+d.i].name, r = f ? g.soumettre(f.id) : { reason: 'Il faut une armée arrêtée sur place' }; this.toast(r.morts == null ? r.reason : r.gagne ? `${nom} est à vous : ${n0(r.pertes)} des vôtres tués` : `Assaut repoussé : ${n0(r.pertes)} des vôtres tués`); this.renderSheet(); this.renderer.requestDraw(); },
      claim(d) { if (!g.claim(Number(d.i))) this.toast('Revendication impossible'); },
      concession(d) { const r = g.concession(g.player, Number(d.i)); if (r) this.toast(r); else { this.toast('Concession obtenue'); this.renderSheet(); } },
      comptoir(d) { const r = g.buildComptoir(Number(d.i)); if (r) this.toast(r); },
      xfer(d) { this.xferOpen(Number(d.i), d.f ? { f: d.f } : { g: true }); },
      xferTo(d) { this.xf.B = d.f ? { f: d.f } : d.g ? { g: true } : d.neuf ? { neuf: true } : { out: true }; this.xf.d = {}; this.xferWrite(); },
      xferAll() { const x = this.xf; x.d = {}; for (const k of this.xferKeys()) x.d[k] = x.a[k] || 0; this.xferWrite(); },
      xferClose() { $('modal').hidden = true; $('modal').innerHTML = ''; this.xf = null; },
      xferOk() {
        const x = this.xf; if (x.B.out && !window.confirm('Renvoyer ces troupes chez elles ? C’est définitif.')) return;
        const r = g.transfer(x.i, x.A, x.B, x.d); if (!r.ok) return this.toast(r.reason, 2600);
        $('modal').hidden = true; $('modal').innerHTML = ''; this.xf = null;
        if (this.view === 'force') { this.selForce = r.a || r.b; if (!this.selForce) return this.open('armees'); }
        this.toast('Troupes transférées'); this.renderSheet(); this.renderer.requestDraw();
      },
      openForce(d) { this.selForce = d.f; const f = g.forces.get(d.f); g.selected = null; this.open('force'); if (f) { const [x, y] = forceAt(g, f); this.revealPt(x, y); } this.renderer.requestDraw(); },
      back() { if (this.view === 'diplo') { this.diploTarget = null; this.open('monde', { tab: 'royaumes' }); } else { this.selForce = null; this.preview = null; this.open('armees'); this.renderer.requestDraw(); } },
      moveMode() { this.moveList = this.selForce; this.moveAll = false; this.moveMode = true; this.view = 'force'; this.renderSheet(); $('sheetBody').scrollTop = 0; },
      moveMap() { this.moveList = null; this.moveMode = true; this.view = 'force'; $('sheet').classList.remove('on'); this.toast('Touchez la destination sur la carte', 3500); },
      moveBack() { this.moveList = null; this.moveMode = false; this.preview = null; this.renderSheet(); this.renderer.requestDraw(); },
      moveAll() { this.moveAll = true; this.renderSheet(); },
      rallyOpen(d) { this.rallyO = { fleet: !!d.fleet, scope: 'all', to: null, keep: true }; this.g.selected = null; this.open('rally'); $('sheetBody').scrollTop = 0; },
      rallyHere(d) { this.rallyO = { fleet: !!d.fleet, scope: 'all', to: Number(d.i), keep: true }; this.g.selected = null; this.open('rally'); $('sheetBody').scrollTop = 0; },
      rallyKind(d) { Object.assign(this.rallyO, { fleet: !!d.fleet, to: null }); this.renderSheet(); },
      rallyKeep() { this.rallyO.keep = !this.rallyO.keep; this.renderSheet(); },
      rallyGo() { const o = this.rallyO, P = g.rally(o); if (!P.go.length) return this.toast('Personne à faire partir'); this.toast(`En route vers ${g.sites[o.to].name} : ${P.months ? `tous arrivés dans ${P.months} mois` : 'arrivée imminente'}`, 3500); this.armTab = 'forces'; this.open('armees'); this.renderer.requestDraw(); },
      moveTo(d) { this.orderTo(Number(d.i)); },
      stopForce() { g.stopForce(this.selForce); },
      garrison() {
        const f = g.forces.get(this.selForce); if (!f) return;
        if (g.isFleet(f)) g.garrisonForce(f.id);
        else {
          // les quotas des places d'abord, puis la ville la plus proche
          const P = g.garde('proche', new Set([f.id]));
          if (!P.go.length) return this.toast('Aucune place libre en garnison', 2600);
          const vers = [...new Set(P.go.map((e) => e.s.name))].join(', ');
          this.toast(P.months ? `En route vers ${vers} : au plus ${P.months} mois` : `En garnison : ${vers}`, 3200);
        }
        this.selForce = null; this.open('armees'); this.renderer.requestDraw();
      },
      disembark() { const nf = g.disembark(this.selForce); if (nf) { this.selForce = nf.id; this.renderSheet(); } else this.toast('Pas de troupes à débarquer'); },
      centerForce() { const f = g.forces.get(this.selForce); const [x, y] = forceAt(g, f); this.cam.focus(x, y, 50); $('sheet').classList.remove('on'); this.renderer.requestDraw(); setTimeout(() => { this.view = 'force'; this.renderSheet(); }, 900); },
      embark(d) { if (g.embark(this.selForce, d.o)) { this.selForce = d.o; this.renderSheet(); } else { const a = g.forces.get(this.selForce), F = g.forces.get(d.o); this.toast(a && F && g.forceMen(a) > g.holdOf(F) ? `Trop de monde : il reste ${n0(Math.max(0, g.holdOf(F)))} places. Ajoutez des transports` : 'Embarquement impossible', 3000); } },
      unite(d) { const L = d.f.split(','), f = g.unite(L); if (!f) return this.toast('Elles ne sont plus au même endroit'); const c = g.generalOf(f); g.recompute(); if (this.view === 'force') this.selForce = f.id; this.toast(`${f.name} : ${n0(g.forceMen(f))} hommes${c ? `, sous ${c.name}` : ''}`, 3200); this.renderSheet(); this.renderer.requestDraw(); },
      armSub(d) { this.armSub = d.t; this.renderSheet(); $('sheetBody').scrollTop = 0; },
      armTab(d) { this.armTab = d.t; if (this.view !== 'armees') { g.selected = null; this.open('armees'); } else this.renderSheet(); $('sheetBody').scrollTop = 0; },
      warAll(d) { this.warAll = d.p; this.renderSheet(); },
      openWars() { this.open('monde', { tab: 'guerres' }); },
      negotiate() { if (!g.negotiate(this.selForce)) this.toast('La place refuse de se rendre'); },
      backGens() { this.tab = 'gens'; this.open('cour'); },
      voirPortrait(d) { const x = g.gen.get(d.g); if (x) this.grandPortrait(x); },
      openPerson(d) { this.open('person', { pId: d.g }); },
      answer(d) { g.answerDemand(Number(d.k), !!d.y); if (g.partageDu) { this.renderSheet(); if (this.partageVoir()) return; } if (!$('modal').hidden && this._sum) this.showSummary(this._sum); else this.renderSheet(); this.renderer.requestDraw(); },
      endPact(d) { g.endPact(d.k, g.player, this.diploTarget, d.r); },
      palTab() { this.tab = 'palais'; this.open('cour'); },
      goCap(d) { this.goSite(Number(d.i)); },
      palace(d) { if (!g.buildPalace(d.k)) this.toast('Or insuffisant'); },
      moveCap() { const s = g.sites[g.selected]; if (confirm(`Faire de ${s.name} votre capitale ?`) && !g.moveCapital(s.index)) this.toast('Or insuffisant'); },
      adopt() { if (confirm('Changer la culture de votre cour ?') && !g.adoptCulture()) this.toast('Or insuffisant'); },
      flagPick(d) { this.flagDraft = d.s || g.polities[g.player].flag || POLITIES[g.player].flag; this.renderSheet(); },
      flagSet() { g.setFlag(this.flagDraft); this.toast('Drapeau hissé'); },
      flagReset() { this.flagDraft = null; g.setFlag(null); },
      flagPart(d) {
        const [f1, f2] = this.flagDraft.split('|'); let [pat, cs] = f1.split(':'); const cols = cs.split(','); let [e, ec] = f2 ? f2.split(':') : ['', '#ffffff'];
        if (d.w === 'pat') pat = d.v; else if (d.w === 'emb') e = d.v; else if (d.w === 'e') ec = d.v; else cols[+d.w] = d.v;
        while (cols.length < (FLAG_N[pat] || 1)) cols.push(['#ffffff', '#c8102e', '#111111'][cols.length]); if (e === 'yinyang' && !ec.includes(',')) ec += ',#c8102e'; if (e !== 'yinyang') ec = ec.split(',')[0];
        this.flagDraft = `${pat}:${cols.slice(0, FLAG_N[pat] || 1).join(',')}${e ? `|${e}:${ec}` : ''}`; this.renderSheet();
      },
      playOn() { g.endless = true; g.over = null; g.save(); $('modal').hidden = true; this.update ? this.update() : this.renderSheet(); this.renderer.requestDraw(); },
      merc(d) { const w = g.mercReq(g.selected, d.cls); if (w || !g.hireMerc(g.selected, d.cls)) this.toast(w || 'Impossible'); },
      envPost(d) { const r = g.postEnvoy(d.id, d.q); this.toast(r.ok ? 'En poste' : r.reason); },
      courTab(d) { this.hireBy = d.by; this.gF = 'libre'; this.tab = 'gens'; this.open('cour'); },
      hireBy(d) { this.hireBy = d.k; this.renderSheet(); },
      hire(d, el) { if (el?.dataset.why) return this.toast(el.dataset.why); const r = g.hire(d.g, g.player, d.out || null); if (r.plein) { this.facRepl = d.g; if (this.view !== 'person') return this.acts.openPerson.call(this, { g: d.g }); return this.renderSheet(); } this.facRepl = null; this.toast(r.ok ? 'Engagé' : r.reason); this.renderSheet(); },
      recall(d) { if (g.recall(d.g)) this.toast('De retour dans deux mois'); },
      dismiss(d) { if (confirm('Congédier cette personne ?')) { g.dismiss(d.g); this.acts.backGens.call(this); } },
      reward(d) { const r = g.reward(d.g); this.toast(r.ok ? 'Loyauté +18' : r.reason); this.renderSheet(); },
      toForce(d) { if (!g.assignGeneral(d.f, d.g)) this.toast('Impossible'); },
      toRegion(d) { const c = g.regionCfg(g.player, Number(d.r)); g.setGovernor(g.player, Number(d.r), d.g); if (!c.pct) this.toast('En poste. Réglez son budget dans Provinces'); },
      netPol(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.setNetPol(d.k, d.p); this.toast(r.ok ? NETPOL[d.p][0] : r.reason); this.renderSheet(); },
      pretDe(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); this.pretDe = d.k; this.renderSheet(); },
      pretAns(d) { this.pretAns = Number(d.v); this.renderSheet(); },
      borrow(d) { const T = g.loanTerms(d.k, Number(d.n), this.pretAns || 20); if (!window.confirm(`Emprunter ${n0(T.a)} or à ${g.lenderName(d.k)} ? Vous rendrez ${n0(T.pay)} or par mois pendant ${T.ans} ans.`)) return; const r = g.borrow(d.k, Number(d.n), this.pretAns || 20); this.toast(r.ok ? `+${n0(r.gold)} or` : r.reason); this.renderSheet(); },
      savoirTrade(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const m = Number(d.m), v = g.savoirGold(d.k, m); if (!window.confirm(d.k === 'vend' ? `Vendre ${m / 12} an(s) de recherche pour ${n0(v)} or ? La technologie n’avancera plus.` : `Payer ${n0(v)} or pour ${m / 12} an(s) de recherche doublée ?`)) return; const r = g.savoirTrade(d.k, m); this.toast(r.ok ? (d.k === 'vend' ? `+${n0(r.gold)} or` : 'Contrat signé') : r.reason); this.renderSheet(); },
      savoirRedeem(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); if (window.confirm(`Racheter votre recherche pour ${n0(g.savoirBuyback())} or ?`)) g.savoirRedeem(); this.renderSheet(); },
      payoff(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); if (window.confirm('Solder cet emprunt maintenant ?')) g.payoff(Number(d.i)); this.renderSheet(); },
      netLoan(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.takeLoan(d.k); this.toast(r.ok ? `+${r.gold} or` : r.reason); this.renderSheet(); },
      netDrop(d) { if (confirm('Refuser de rembourser ? Toutes les confréries le sauront.')) { g.dropLoan(d.k); this.renderSheet(); } },
      netHold(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.giveHold(d.k, g.selected); this.toast(r.ok ? 'Quartier confié' : r.reason); this.renderSheet(); },
      netInvite(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.invite(d.k, g.selected); this.toast(r.ok ? 'Ils arrivent dans six mois' : r.reason); this.renderSheet(); },
      netForce(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.forceSettle(d.k); this.toast(r.ok ? `Ils s’installent à ${r.site.name}` : r.reason); this.renderSheet(); },
      netExpel(d) { const k = d.k, T = g.netIn(k, g.player); if (!confirm(`Chasser ces familles de vos villes ? Vous saisissez ${g.seizeGold(k, g.player)} or, mais perdez leur commerce pendant dix ans (environ ${Math.round(T * 1.2 * 120)} or de droits, sans compter les routes). ${g.owesNet(k) ? 'Votre dette envers eux sera suspendue pendant l’expulsion, mais ils seront furieux (réputation −14). ' : ''}Les exilés enrichiront vos voisins et les autres confréries s’inquiéteront.`)) return; const r = g.expelNet(k); this.toast(r.ok ? 'Expulsés' : r.reason); this.renderSheet(); },
      audience(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.audience(d.g); this.toast(r.ok ? `Relation +${r.gain}` : r.reason); this.renderSheet(); },
      watch(d) { const x = g.gen.get(d.g); g.watch(d.g, x.watch !== g.player); this.renderSheet(); },
      expel(d) { if (!confirm('Expulser cet ambassadeur ?')) return; const r = g.expel(d.g); if (r) this.toast(`Expulsé : relation −${r}`); this.renderSheet(); },
      poach(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.poach(d.g); this.toast(!r.ok ? r.reason : r.win ? 'Il rejoint votre cour' : 'Il refuse, et l’affaire s’ébruite'); this.renderSheet(); },
      favor(d) { const r = g.favor(d.f, d.v); this.toast(r.ok ? 'Vous avez tranché, pour trois ans' : r.reason); this.renderSheet(); },
      import(d) { this.toast(g.openImport(g.player, d.r) ? 'Achat conclu' : 'Impossible'); },
      noImport(d) { g.closeImport(g.player, d.r); },
      lure(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.startLure(this.diploTarget, +d.i); this.toast(r.ok ? 'Elle part ce soir : réponse dans 3 mois' : r.reason); this.renderSheet(); },
      mission(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.startMission(d.id, d.m); this.toast(r.ok ? 'Mission lancée : résultat dans 3 mois' : r.reason); },
      openEmb(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.openEmb(g.player, this.diploTarget); this.toast(r.ok ? 'Ambassade ouverte' : r.reason); },
      closeEmb() { if (confirm('Fermer cette ambassade ?')) g.closeEmb(g.player, this.diploTarget, 'rappel'); },
      gift(d) { const v = g.giveGold(g.player, this.diploTarget, Number(d.n)); this.toast(v ? `Relation +${Math.round(v)}` : 'Don impossible'); },
      openRoute(d) { const x = this.tradeIdeasNow()[Number(d.k)]; if (!g.openRoute(x)) this.toast('Or insuffisant'); },
      siteRoute(d) { const x = (this._sr || [])[Number(d.k)]; this.toast(g.openRoute(x) ? 'Route ouverte' : g.routesOf(g.player).length >= g.tradeMax(g.player) ? 'Tous vos marchands sont occupés' : 'Or insuffisant'); },
      siteTrade() { this._sr = g.tradeFrom(g.player, g.selected, 4); this._srAt = g.selected; this.renderSheet(); },
      stock(d) { this.me().stock = Number(d.v); g.recompute(); this.renderSheet(); },
      granArmy() { const p = this.me(); p.granArmy = !p.granArmy; this.renderSheet(); },
      grainBan() { const p = this.me(); p.grainBan = !p.grainBan; this.renderSheet(); },
      noGrain() { const p = this.me(); p.noGrain = !p.noGrain; this.renderSheet(); },
      openProv(d) { this.provCur = Number(d.r); g.selected = null; this.open('prov'); $('sheetBody').scrollTop = 0; },
      provBack() { this.tab = 'regions'; this.open('royaume'); },
      massOpen() { this.showMass(this.multi, 'Actions groupées'); },
      massProv(d) { const e = g.provStats().find((x) => x.r === Number(d.r)); if (e) this.showMass(e.sites, g.regions[e.r].name); },
      massC(d) { this.massC = d.c; this.massWrite(); },
      massClose() { $('modal').hidden = true; $('modal').innerHTML = ''; this.renderSheet(); },
      massDo(d) { const r = g.massDo(d.k, this.massIds); this.toast(r.n ? `${pl(r.n, 'ordre')} donné${r.n > 1 ? 's' : ''}${r.cost > 0 ? ` · ${n0(r.cost)} or` : ''}${r.poor ? ` · ${r.poor} sans or` : ''}` : 'Or insuffisant'); this.massWrite(); },
      massRoadsDo(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const n = g.buildBulk(this.massRoads()); this.toast(n ? `${n} chantiers ouverts` : 'Impossible'); this.massWrite(); },
      armyTog() { this.armyOpen = !this.armyOpen; setTimeout(() => this.renderSheet(), 0); },
      armyDo(d) { this.armyOpen = true; const r = g.armyDo(d.k); this.toast(r.n ? `${pl(r.n, 'armée')}${r.cost > 0 ? ` · ${n0(r.cost)} or` : ''}` : 'Or insuffisant'); },
      fillGovs() { const n = g.fillGovs(); this.toast(n ? `${pl(n, 'gouverneur')} en poste` : 'Personne de libre, ou toutes les provinces sont pourvues'); },
      peupTog() { this.peupOpen = !this.peupOpen; setTimeout(() => this.renderSheet(), 0); },
      qTog(d) { this.openQ = this.openQ === d.id ? null : d.id; setTimeout(() => this.renderSheet(), 0); },
      qLaw(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const i = d.i != null ? +d.i : null, r = g.setLaw(d.c, d.k, g.player, i); this.toast(r.ok ? `${g.cultName(d.c)} : ${LAWS[d.k].name.toLowerCase()}${i != null ? ` à ${g.sites[i].name}` : ' dans tout le royaume'}` : r.reason); },
      qLawOff(d) { g.dropLaw(d.c, +d.i); },
      settle(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.settle(+d.i); this.toast(r.ok ? `${n0(r.n)} colons s’installent` : r.reason); },
      deport(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); if (!confirm('Déplacer de force la moitié de ce quartier ? Ce choix ne s’efface pas.')) return; const r = g.deport(+d.i, d.c); this.toast(r.ok ? `${n0(r.men)} personnes chassées vers ${r.to}. Le royaume s’en souviendra.` : r.reason); },
      recC(d) { this.recC = d.c; this.renderSheet(); },
      subjTog() { this.subjOpen = !this.subjOpen; setTimeout(() => this.renderSheet(), 0); },
      inviteFac(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.inviteFact(d.f, g.player, d.out || null); if (r.plein) { this.facRepl = d.f; this.subjOpen = true; return this.renderSheet(); } this.facRepl = null; this.toast(r.ok ? `${r.names.join(' et ')} ${r.names.length > 1 ? 'rejoignent' : 'rejoint'} votre cour` : r.reason, 3000); this.subjOpen = true; this.renderSheet(); },
      rearm() { const f = g.forces.get(this.selForce), r = g.rearm(g.forceUnits(f), g.sites[f.at], g.player); this.toast(r.ok ? `Troupes rééquipées : ${n0(r.cost)} or` : r.reason); this.renderSheet(); },
      rearmAll() { const r = g.rearmAll(); this.toast(r.n ? `${pl(r.n, 'garnison rééquipée', 'garnisons rééquipées')} : ${n0(r.cost)} or${r.rest ? `, ${r.rest} restent faute d’or` : ''}` : 'Or insuffisant'); this.renderSheet(); },
      rearmGar() { const s = g.sites[g.selected], r = g.rearm(g.garrisonUnits(s), s, g.player); this.toast(r.ok ? `Garnison rééquipée : ${n0(r.cost)} or` : r.reason); this.renderSheet(); },
      fluxMore() { this.fluxAll = !this.fluxAll; this.renderSheet(); },
      routeMap(d) { const r = g.routesOf(g.player)[Number(d.k)]; if (r) this.showRoute(r); },
      closeRoute(d) { g.closeRoute(Number(d.k)); },
      voieSel(d) { this.voieCur = this.voieCur === d.id ? null : d.id; setTimeout(() => this.renderSheet(), 0); },
      voieOpen(d) { this.voieCur = d.id; this.fluxSel = null; g.selected = null; this.open('route'); },
      fluxPick(d) { const k = `${d.p}|${d.a}`; this.fluxSel = this.fluxSel === k ? null : k; this.renderSheet(); this.renderer.requestDraw(); },
      ult(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const f = g.forces.get(this.selForce), q = g.ultPort(f)?.owner; if (!window.confirm(`${ULT[d.k].name} à ${g.polityName(q)} ?`)) return; const r = g.ultimatum(this.selForce, d.k); this.toast(!r.ok ? r.reason : r.win ? 'Il cède !' : 'Il refuse. Vos canons peuvent parler', 3000); this.renderSheet(); },
      shell(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); if (!window.confirm('Ouvrir le feu sur la ville ? Réputation −6 hors d’une guerre.')) return; const r = g.shell(this.selForce); this.toast(!r.ok ? r.reason : r.war ? 'Il vous déclare la guerre' : 'La ville est frappée : il écoutera mieux', 3000); this.renderSheet(); },
      roadUp(d) { this.openFin('route', { L: [[+d.a, +d.b]] }); },
      roadPath(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const p = d.k === 'v' ? g.voies[d.id]?.path : g.routesOf(g.player)[+d.id]?.path; if (!p) return; const r = g.buildPath(p); this.toast(r.ok ? `Travaux lancés : ${r.left} mois` : r.reason); this.renderSheet(); },
roadBulk(d) { this.openFin('route', { L: this.bulkRoads(d.k).map((r) => [r.a, r.b]) }); },
      roadJams() { const n = g.buildJams(); this.toast(n ? `${n} chantiers ouverts` : 'Impossible'); this.renderSheet(); },
      voieEquip(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.equip(d.id, Number(d.i)); this.toast(r.ok ? 'Travaux lancés : 6 mois' : r.reason); },
      voieMap(d) { const v = g.voies[d.id], L = g.fluxAt({ kind: 'voie', id: v.id }); this.closeSheet(); this.voieShow = v; this.fluxShow = L; this.voieFit(); this.toast(v.nom, 2500); this.renderer.requestDraw(); },
      forceNom() { const f = g.forces.get(this.selForce), n = f && prompt(g.isFleet(f) ? 'Nom de la flotte' : 'Nom de l’armée', f.name); if (n && n.trim()) { f.name = n.replace(/[<>&]/g, '').trim().slice(0, 40) || f.name; this.renderSheet(); this.renderer.requestDraw(); } },
      voieNom(d) { const v = g.voies[d.id], n = prompt('Nom de la route', v.nom); if (n && n.trim()) { v.nom = n.trim().slice(0, 40); this.renderSheet(); } },
      voieNomme(d) { if (d.n) { this.voieN = d.n; this.voieNLibre = false; } else { const n = prompt('Nom de la route', this.voieN || ''); if (n && n.trim()) { this.voieN = n.trim().slice(0, 40); this.voieNLibre = true; } } this.renderSheet(); },
      voieNew() { this.voieN = null; this.voieNLibre = false; this.voiePts = []; g.selected = null; this.open('voie'); },
      voieFrom(d) { this.voieN = null; this.voieNLibre = false; this.voiePts = [Number(d.i)]; g.selected = null; this.open('voie'); },
      voieAdd(d) { this.voiePts.push(Number(d.i)); this.renderSheet(); },
      voieDel(d) { this.voiePts.splice(Number(d.k), 1); this.renderSheet(); },
      voiePick() { this.voieMode = true; this.view = 'voie'; $('sheet').classList.remove('on'); this.toast(this.voiePts.length ? 'Touchez la prochaine ville du voyage' : 'Touchez une ville à vous : le départ', 3500); },
      voieBack() { this.voieShow = null; this.open('monde', { tab: 'grandes' }); this.renderer.requestDraw(); },
      voieDiplo(d) { this.voieShow = null; this.diploTarget = d.q; this.open('diplo'); },
      voieFound(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.found(this.voiePts, g.player, this.voieN); if (!r.ok) return this.toast(r.reason); this.toast(`Travaux lancés : ouverture dans ${r.left} mois`); this.voiePts = []; this.voieShow = null; this.voieCur = r.id; this.tab = 'commerce'; this.open('royaume'); this.voieScroll(r.id); },
      toll(d) { g.setToll(g.player, Number(d.v)); },
      autoTrade() { const p = this.me(); p.autoTrade = !p.autoTrade; this.renderSheet(); },
      exped() { if (!g.launchExped()) this.toast('Or insuffisant'); },
      rang(d) { const i = Number(d.i); g.setRank(i, d.v); this.renderSheet(); this.renderer.requestDraw(); },
      rangPlus() { this.multi.add(this.rangSite); this.multiMode = true; this.g.selected = null; this.closeSheet(); this.renderBulk(); this.renderer.requestDraw(); this.toast('Touchez vos autres villes, puis « Rang… »', 3000); },
      rangOpen() { this.rangMany = true; g.selected = null; this.open('rang'); },
      rangs(d) { const n = g.setRanks(this.multi, d.v); this.toast(`${pl(n, 'ville')} : ${d.v ? RANGS[d.v].name.toLowerCase() : 'rang ordinaire'}`); this.renderSheet(); this.renderer.requestDraw(); },
      sameRank(d) { const n = g.sameRank(Number(d.i)); this.toast(`Appliqué à ${pl(n, 'ville')}`); this.renderSheet(); },
      quotas() { g.selected = null; this.open('quotas'); },
      ferry(d) { this.openFerry(d.f); },
      ferryOff(d) { g.setFerry(d.f, []); this.renderSheet(); },
      fleuveStop(d) { g.abandonnerFleuve(d.k); this.renderSheet(); },
      lienStop(d) { g.abandonnerLien(Number(d.a), Number(d.b)); this.renderSheet(); },
      villeNom(d) { const n = prompt('Nom du lieu', g.sites[+d.i].name); if (n && g.renommerVille(+d.i, n)) { this.renderSheet(); this.renderer.requestDraw(); } },
      defr(d) { const r = g.defricher(Number(d.i)); if (!r.ok) return this.toast(r.reason); this.toast('Les colons partent défricher'); this.renderSheet(); },
      canalStop(d) { g.abandonner(Number(d.a), Number(d.b)); this.renderSheet(); },
      pickSans() { this.pickSans = !this.pickSans; if (this.pickSans) for (const i of [...this.multi]) if (['cit', 'bast'].includes(g.sites[i].rang)) this.multi.delete(i); this.renderSheet(); this.renderBulk(); this.renderer.requestDraw(); },
      pickSet(d) { this.multi.clear(); for (const i of g.selection(d.v, g.player, this.pickSans)) this.multi.add(i); this.renderSheet(); this.renderBulk(); this.renderer.requestDraw(); },
      rangOne(d) { this.rangMany = false; this.rangSite = Number(d.i); g.selected = null; this.open('rang'); },
      share() { const n = g.share(); this.toast(n ? `${pl(n, 'unité')} en route` : 'Rien ne peut partir'); this.renderSheet(); this.renderer.requestDraw(); },
      pushSpare() { const v = $('surplusTo')?.value; const n = g.pushSpare(v === '' || v == null ? null : v === 'cit' ? v : Number(v)); this.toast(n ? `${pl(n, 'unité')} en route` : 'Choisissez une place'); this.renderSheet(); this.renderer.requestDraw(); },
      recruitLack() { const P = g.recruitPlan(); if (!window.confirm(`Lever ${n0(P.men)} hommes${P.ships ? ` et ${P.ships} navires` : ''} pour ${n0(P.cost)} or ?`)) return; const r = g.recruitLack(); this.toast(r.n ? `${pl(r.n, 'levée')} lancée${r.n > 1 ? 's' : ''}${r.short ? ' (or insuffisant pour le reste)' : ''}` : 'Or insuffisant'); this.renderSheet(); },
      strat(d) { this.overlay.diplo = !!d.v; this.stratBar(); this.renderer.requestDraw(); },
      vie(d) { g.setVie(Number(d.i), d.v); this.renderSheet(); },
      cits() { this.open('cits'); },
      vieAll(d) { const n = g.setAllVie(d.v, g.player, null, this.travFiltre, this.travAutres ?? 'drill'); if (d.v === 'work' && this.travFiltre) this.toast(`${pl(n, 'citadelle')} au travail`); this.renderSheet(); },
      vieReg(d) { const r = g.citRegions().find((x) => x.key === +d.r); if (r) { const n = g.setAllVie(d.v, g.player, r.ids, this.travFiltre, this.travAutres ?? 'drill'); if (d.v === 'work' && this.travFiltre) this.toast(`${pl(n, 'citadelle')} au travail`); } this.renderSheet(); },
      regCdt(d) { const r = g.citRegions().find((x) => x.key === +d.r), n = r ? g.fillCommanders(g.player, r.ids) : 0; this.toast(n ? `${pl(n, 'commandant nommé', 'commandants nommés')}` : 'Personne de libre à la cour'); this.renderSheet(); },
      regShare(d) { const r = g.citRegions().find((x) => x.key === +d.r), n = r ? g.share(g.player, r.ids) : 0; this.toast(n ? `${pl(n, 'unité')} en route` : 'Rien ne peut partir dans cette région'); this.renderSheet(); this.renderer.requestDraw(); },
      regRecruit(d) {
        const r = g.citRegions().find((x) => x.key === +d.r); if (!r) return; const P = g.recruitPlan(g.player, r.ids); if (!P.L.length) return this.toast('Rien à lever dans cette région');
        if (!window.confirm(`Lever ${n0(P.men)} hommes${P.ships ? ` et ${P.ships} navires` : ''} pour ${n0(P.cost)} or ?`)) return;
        const x = g.recruitLack(g.player, r.ids); this.toast(x.n ? `${pl(x.n, 'levée')} lancée${x.n > 1 ? 's' : ''}${x.short ? ' (or insuffisant pour le reste)' : ''}` : 'Or insuffisant'); this.renderSheet(); this.renderer.requestDraw();
      },
      callCand(d) { const L = g.callCandidates(d.k); this.gFlt = {}; this.toast(`${L.length} candidats arrivent`); this.renderSheet(); },
      recruitCourt() { this.gF = 'libre'; this.tab = 'gens'; this.open('cour'); },
      genAll(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const n = g.fillGenerals(), r = g.headless().length; this.toast(`${pl(n, 'général nommé', 'généraux nommés')}${r ? ` · ${pl(r, 'armée')} attend${r > 1 ? 'ent' : ''} encore` : ''}`); this.renderSheet(); },
      statK(d) { this.statK = d.k; this.renderSheet(); },
      film() { this.openFilm(this.filmWho ?? g.player); },
      cdtFill() { const n = g.fillCommanders(); this.toast(n ? `${pl(n, 'commandant nommé', 'commandants nommés')}` : 'Personne de libre à la cour'); this.renderSheet(); },
      camp(d) { g.setDepot([Number(d.i)], !!d.v); this.renderSheet(); this.renderer.requestDraw(); },
      camps(d) { const n = g.setDepot(this.multi, !!d.v); this.toast(`${pl(n, 'ville')} : ${d.v ? 'camp de réserve' : 'plus de camp'}`); this.renderSheet(); this.renderer.requestDraw(); },
      corsOpen(d) { this.corsPick = d.k || null; this.renderSheet(); },
      corsGo(d) { const [t, v] = d.k.split(':'), to = d.to || null; if (to && !g.atWar(g.player, to) && !window.confirm(`Vous êtes en paix avec ${g.polityName(to)} : c’est de la piraterie. Continuer ?`)) return; const r = g.corsairLaunch(t === 'f' ? { f: v } : { i: Number(v) }, to); this.corsPick = null; this.toast(r.ok ? 'Les corsaires prennent la mer' : r.reason, 2400); if (r.ok && t === 's') { this.selForce = r.force.id; g.selected = null; this.open('force'); } else this.renderSheet(); this.renderer.requestDraw(); },
      corsStop(d) { const r = g.corsairRecall(d.f); this.toast(r.ok ? 'La flotte rentre au port' : r.reason); this.renderSheet(); this.renderer.requestDraw(); },
      course() { g.setCourse(g.selected, !g.sites[g.selected].course); },
      cartaz() { g.setCartaz(g.player, !this.me().cartaz); },
      scorch() { if (!window.confirm('Abandonner et brûler ce lieu ?')) return; if (!g.scorch(g.selected)) this.toast('Impossible'); },
      aid(d) { const r = g.sendAid(g.player, d.p); this.toast(r || 'Aide envoyée'); },
      metro(d) { g.setMetro(g.player, Number(d.v)); },
      colony(d) { if (!g.foundColony(d.i != null ? Number(d.i) : g.selected)) this.toast('Or insuffisant'); },
      ransom(d) { const r = Number(d.r); g.setRansom(g.player, r, !g.regionCfg(g.player, r).ransom); },
      bud(d) { g.setBudget(d.f, Number(d.v)); this.renderSheet(); },
      dlg(d) { g.setDelegate(d.f, !this.me().dlg?.[d.f]); this.renderSheet(); },
      facHead(d) { if (g.setHead(d.f, d.g)) this.toast('Nouveau chef de faction'); this.renderSheet(); },
      charge(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.setCharge(d.g, d.k); this.toast(r.ok ? 'Nommé' : r.reason); this.renderSheet(); },
      study(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.study(d.g, d.k); this.toast(!r.ok ? r.reason : r.out ? 'Il quitte l’école' : 'Inscrit'); this.renderSheet(); },
      stage(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.stage(d.g, d.k); this.toast(r.ok ? 'Il part en formation' : r.reason); this.renderSheet(); },
      agHire(d) { const r = g.hireAgent(d.id); this.toast(r.ok ? 'Elle rejoint votre équipe' : r.reason); this.renderSheet(); },
      farBest(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); let b = null; const L = g.sites.filter((s) => s.owner === g.player && s.res === d.r && s.lv.res > 0 && !g.routesOf(g.player).some((r) => r.a === s.index)).sort((x, y) => y.lv.res - x.lv.res).slice(0, 6); for (const s of L) for (const x of g.tradeFrom(g.player, s.index, 99)) if (x.mk === d.k && (!b || x.v > b.v)) b = x; if (!b) return this.toast('Aucun chemin ouvert vers cette porte'); if (!confirm(`${RESOURCES[d.r].name} de ${g.sites[b.a].name} vers ${g.destName(b)} : environ ${n0(b.v)} or par mois. Ouvrir la route pour ${b.cost} or ?`)) return; this.toast(g.openRoute(b) ? 'Route ouverte' : 'Or insuffisant'); this.renderSheet(); },
      buyGrain() { const r = g.buyGrain(); this.toast(r.q >= 1 ? `${n0(r.q)} vivres achetés pour ${n0(r.cost)} or` : 'Rien à acheter'); this.renderSheet(); },
      levy(d) { const n = (this.levyN || {})[d.c] || 0; if (!n) return this.toast('Choisissez le nombre avec le curseur'); const r = g.levyDo(d.c, n); this.levyN[d.c] = 0; this.toast(r.n ? `${r.n} levée${r.n > 1 ? 's' : ''} lancée${r.n > 1 ? 's' : ''} pour ${n0(r.cost)} or` : 'Or insuffisant', 2600); this.renderSheet(); },
      levyAll(d) { this.levyN ||= {}; this.levyN[d.c] = g.levyPlaces(d.c).reduce((a, e) => a + e.k, 0); this.renderSheet(); },
      openGovs() { this.govMore = null; this.open('govs'); $('sheetBody').scrollTop = 0; },
      govMore(d) { this.govMore = Number(d.r); this.renderSheet(); },
      govAll() { this.govShowAll = !this.govShowAll; this.renderSheet(); },
      govSet(d) { const r = Number(d.r); if (g.setGovernor(g.player, r, d.id || null)) { if (d.id && !g.regionCfg(g.player, r).pct) g.regionCfg(g.player, r).pct = 20; g.recompute(); this.toast(d.id ? `${g.gen.get(d.id).name} gouverne ${g.regions[r].name}` : 'Poste libéré'); } else this.toast('Cette personne n’est plus libre'); this.renderSheet(); },
      govHire(d) { const h = g.hire(d.id); if (!h.ok) return this.toast(h.reason); this.acts.govSet.call(this, d); },
      govBest() { const n = g.fillGovs(); for (const e of g.govProvinces()) if (e.gov && !g.regionCfg(g.player, e.r).pct) g.regionCfg(g.player, e.r).pct = 20; g.recompute(); this.toast(n ? `${n} gouverneur${n > 1 ? 's' : ''} nommé${n > 1 ? 's' : ''}` : 'Personne de libre et capable à la cour'); this.renderSheet(); },
      gFltOff() { this.gFlt = {}; this.renderSheet(); },
      intrigueAt(d) { this.diploTarget = d.p; this.open('diplo'); $('sheetBody').scrollTop = 0; },
      gF(d) { this.gF = d.k; this.gAll = false; this.renderSheet(); },
      gGrid() { this.gGrid = !this.gGrid; this.renderSheet(); },
      gMore() { this.gAll = true; this.renderSheet(); },
      agSpec(d) { const S = AGSPEC[d.k]; if (!confirm(`${S.name} : ce choix est définitif. Confirmer ?`)) return; const r = g.setSpec(d.id, d.k); this.toast(r.ok ? S.name : r.reason); this.renderSheet(); },
      agRetire(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); if (!confirm('Elle quittera le terrain pour de bon. Confirmer ?')) return; const r = g.retireAgent(d.id, d.k); this.toast(r.ok ? (d.k === 'prof' ? 'Elle enseigne au Cabinet noir' : 'Elle entre à votre cour') : r.reason); this.renderSheet(); },
      agSalon(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.openSalon(d.id, this.diploTarget); this.toast(r.ok ? 'Salon ouvert : premières nouvelles dans 3 mois' : r.reason); this.renderSheet(); },
      agClose(d) { if (confirm('Fermer son salon et la rappeler ?')) { this.toast(g.closeSalon(d.id) ? 'Elle rentre au pays' : 'Elle est en mission'); this.renderSheet(); } },
      agJob(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const r = g.startSpec(d.id, this.diploTarget); this.toast(r.ok ? 'Réponse dans 3 mois' : r.reason); this.renderSheet(); },
      agFire(d) { if (confirm('La remercier ?')) { g.fireAgent(d.id); this.renderSheet(); } },
      tax(d) { this.me().tax = Number(d.v); g.recompute(); g.emit(false); },
      pick(d, el) { const i = Number(d.i); el.checked ? this.multi.add(i) : this.multi.delete(i); this.renderBulk(); this.renderer.requestDraw(); },
      selAll() { (this._list || []).forEach((i) => this.multi.add(i)); this.renderSheet(); this.renderBulk(); this.renderer.requestDraw(); },
      multiOff() { this.multi.clear(); this.multiMode = false; if (this.view === 'rang') this.closeSheet(); else this.renderSheet(); this.renderBulk(); this.renderer.requestDraw(); },
      multiMode() { this.multiMode = !this.multiMode; if (this.multiMode) this.closeSheet(); { const m = $('layerMenu'); if (m) m.hidden = true; } this.toast(this.multiMode ? 'Touchez des lieux pour les sélectionner' : 'Sélection terminée'); if (!this.multiMode) this.dropMulti(); },
      batchBuild(d) { this.batchBuild(d.cat); },
      batchRecruit(d) { let n = 0, c = 0; for (const i of this.multi) if (g.recruit(i, d.cls)) { n++; c += g.recruitCost(g.player, d.cls, g.sites[i]); } this.toast(n ? `${n} recrutements lancés` : 'Aucun recrutement possible'); },
      upAll(d) { this.upAll(d.k); },
      alert(d) { const a = g.alerts.find((x) => x.id === d.id); if (!a) return; if (a.ask) return this.showAsks(); if (a.person) return this.open('person', { pId: a.person }); if (a.dem) return this.acts.tab.call(this, { t: 'guerres' }); if (a.pol) return this.acts.diploWith.call(this, { p: a.pol }); if (a.view === 'diplo') { this.diploTarget = null; return this.open('monde', { tab: 'royaumes' }); } if (a.view) return this.acts.tab.call(this, { t: VUE[a.view] ? a.view : 'tresor' }); if (a.force) return this.acts.openForce.call(this, { f: a.force }); if (a.site != null) this.goSite(a.site); },
      alertes() { this.open('alertes'); },
      diploWith(d) { this.diploTarget = d.p; this.g.selected = null; this.open('diplo'); },
      propose(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); const opts = d.opts ? JSON.parse(d.opts.replace(/&quot;/g, '"')) : {}; const r = g.propose(d.type, g.player, this.diploTarget, opts); this.toast(r.ok ? 'Accepté' : r.reason); if (r.ok) this.partageVoir(); },
      rejoindre(d) { const P = g.rejoindrePlan(d.a, d.e); if (!P.ok) return this.toast(P.reason); if (!confirm(`Entrer en guerre contre ${P.foes.map((q) => POLITIES[q].short).join(', ')}, avec ${POLITIES[d.a].short} ?`)) return; g.rejoindre(d.a, d.e); this.toast('Vous entrez en guerre à ses côtés'); this.acts.tab.call(this, { t: 'guerres' }); },
      declare(d, el) { if (el.dataset.why) return this.toast(el.dataset.why); if (confirm(`Déclarer la guerre à ${POLITIES[this.diploTarget].short} ?`)) g.declareWar(g.player, this.diploTarget); g.recompute(); g.emit(true); },
      cancelTreaty(d) {
        if (d.k === 'protectorate') {
          const t = this.diploTarget, lord = g.pair(g.player, t).lord === g.player;
          if (!confirm(lord ? `Rendre sa liberté à ${g.polityName(t)} ? Vous perdez son tribut.` : `Vous révolter contre ${g.polityName(t)} ? Vous ne payez plus de tribut, mais la relation chute, votre réputation baisse de 5 et il peut vous déclarer la guerre.`)) return;
          const r = g.cancelTreaty(d.k, g.player, t); this.toast(r.guerre ? 'C’est la guerre' : 'Protectorat rompu'); this.renderSheet(); return;
        }
        g.cancelTreaty(d.k, g.player, this.diploTarget);
      },
      async wipe() {
        if (!confirm('Vider le cache ?\n\nEffacé : tous vos portraits et images importés, et les fichiers du jeu gardés par le navigateur.\nGardé : votre partie et vos réglages.\n\nLe jeu se rechargera ensuite.')) return;
        this._vide = true; $('reglMenu').hidden = true; this.toast('Cache en cours de vidage…', 6000); const ok = await dropAll(); try { sessionStorage.setItem('orient_vide', ok ? '1' : '0'); } catch (e) {}
        return this.acts.refresh.call(this);
      },
      async exportSave() {
        const raw = localStorage.getItem('inde2_save'); if (!raw) return this.toast('Aucune partie enregistrée');
        try {
          const d = await readSave(raw), f = new File([JSON.stringify(d)], 'orient-partie.json', { type: 'application/json' });
          if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }).catch(() => {}); return; }
          const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        } catch (_) { this.toast('Export impossible'); }
      },
      async exportNow() {
        $('reglMenu').hidden = true;
        try {
          const f = new File([JSON.stringify(g.saveData())], 'orient-partie.json', { type: 'application/json' });
          if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }).catch(() => {}); return; }
          const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        } catch (_) { this.toast('Export impossible'); }
      },
      async refresh() {
        $('reglMenu').hidden = true; this.toast('Mise à jour…');
        try { if (g.live) g.save(); } catch (e) {}   // sur l'écran d'accueil, la partie affichée n'est qu'un décor
        try { if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (e) {}
        try { if (window.caches) for (const k of await caches.keys()) if (k !== 'orient-images' || this._vide) await caches.delete(k); } catch (e) {}   // les images restent, sauf « vider le cache »
        try {
          const urls = new Set([location.pathname, 'index.html', 'manifest.webmanifest', 'assets/units/manifest.json', 'assets/buildings/manifest.json']);
          for (const e of performance.getEntriesByType('resource')) if (e.name.startsWith(location.origin)) urls.add(e.name);
          await Promise.all([...urls].map((u) => fetch(u, { cache: 'reload' }).catch(() => {})));
        } catch (e) {}
        location.replace(location.pathname + '?v=' + Date.now());
      },
      reglages() { const el = $('reglMenu'); $('layerMenu').hidden = true; el.hidden = !el.hidden; },
      layers() { const el = $('layerMenu'); $('reglMenu').hidden = true; el.hidden = !el.hidden; for (const b of el.querySelectorAll('[data-act=layer]')) b.classList.toggle('actif', b.dataset.l !== 'fog' && b.dataset.l === this.overlay.layer); },
      fluide() { const R = this.renderer; R.fluide = !R.fluide; try { localStorage.setItem('inde2_fluide', R.fluide ? '1' : '0'); } catch (_) {} $('fluideBtn').textContent = `Affichage fluide : ${R.fluide ? 'oui' : 'non'}`; R.resize(); },
      pays() { this.renderer.sansPays = !this.renderer.sansPays; try { localStorage.setItem('inde2_pays', this.renderer.sansPays ? '0' : '1'); } catch (_) {} $('paysBtn').textContent = `Noms des pays : ${this.renderer.sansPays ? 'non' : 'oui'}`; $('layerMenu').hidden = true; this.renderer.requestDraw(); },
      layer(d) { this.dropMulti(); this.layerName = d.l; this.overlay.layer = d.l === 'fog' ? this.overlay.layer : d.l; if (d.l === 'fog') this.overlay.fogOn = !this.overlay.fogOn; $('layerMenu').hidden = true; this.stratBar(); this.renderer.requestDraw(); },
      ask(d) { const r = g.answerAsk(d.id, Number(d.c)); this.toast(r.ok ? r.text : r.reason, 2600); if (this._sum) this.showSummary(this._sum); else this.showAsks(); },
      askMode(d) { this.me().askMode = Number(d.v); if (this._sum) this.showSummary(this._sum); else this.showAsks(); },
      sumClose() { $('modal').hidden = true; },
      sumGo(d) { $('modal').hidden = true; if (d.v && g.voies[d.v]) return this.acts.voieMap.call(this, { id: d.v }); if (d.r) { const [o, a, b] = d.r.split('|'), r = g.routesOf(o).find((x) => x.a === Number(a) && x.b === Number(b)); if (r) return this.showRoute(r); } if (d.i !== '') this.goSite(Number(d.i)); },
      newGame() { this.onRestart(); },
      pickEra(d) { this.startEra = Number(d.e); this.onRestart(Number(d.e)); },
      begin(d) { $('modal').hidden = true; this.onRestart(this.startEra, d.p, true); },
      continueSave() { this.onRestart('load'); },
      importSave() { $('importFile').click(); },
      stance(d) { this._stanceRes && this._stanceRes(d.s); $('modal').hidden = true; },
    };
  }
  get chg() {
    const g = this.g;
    return {
      ...chgOeuvre(g), ...chgMonde(g), ...chgReseau(), ...chgDefense(),
      filter(d, v) { this.filter = v; this.renderSheet(); },
      iti(d, v) { this[d.k] = v === '' ? null : Number(v); this.renderSheet(); },
      provF(d, v) { this.provF = v === '' ? null : Number(v); this.renderSheet(); },
      provS(d, v) { this.provS = v; this.renderSheet(); },
      allPrio(d, v) { if (!v) return; const n = g.allRegions({ prio: v }); this.toast(`${pl(n, 'province')} : priorité ${PRIO[v].toLowerCase()}`); this.renderSheet(); },
      allPct(d, v) { if (v === '') return; const n = g.allRegions({ pct: Number(v) }); this.toast(n ? `${pl(n, 'gouverneur')} : ${v} % des revenus` : 'Aucun gouverneur en poste'); this.renderSheet(); },
      sort(d, v) { this.sortBy = v; this.renderSheet(); },
      govFoodPrio(d) { g.regionCfg(g.player, Number(d.r)).prio = 'food'; g.recompute(); this.renderSheet(); },
      rallyScope(d, v) { this.rallyO.scope = v; this.renderSheet(); },
      rallyTo(d, v) { this.rallyO.to = v === '' ? null : Number(v); this.renderSheet(); },
      gpctSel(d, v) { g.regionCfg(g.player, Number(d.r)).pct = Number(v); this.renderSheet(); },
      autoNu(d, v, el) { g.polities[g.player].noAuto = !el.checked; this.renderSheet(); },
      cdt(d, v) { if (!g.setCommander(Number(d.i), v || null)) this.toast('Cette personne n’est plus libre'); this.renderSheet(); },
      gov(d, v) { g.setGovernor(g.player, Number(d.r), v || null); },
      prio(d, v) { g.regionCfg(g.player, Number(d.r)).prio = v; this.renderSheet(); },
      agCover(d, v) { if (!v) return; const a = g.agentOf(d.id); if (a.cov?.x >= 10 && !confirm('Changer de couverture : tout sera à refaire. Confirmer ?')) return this.renderSheet(); g.setCover(d.id, v); this.renderSheet(); },
      agPupil(d, v) { const r = g.setPupil(d.id, v || null); this.toast(!r.ok ? r.reason : v ? 'Elle prend une élève' : 'Leçons terminées'); this.renderSheet(); },
      gFlt(d, v) { (this.gFlt ||= {})[d.k] = v; this.gAll = false; this.renderSheet(); },
      hireBy(d, v) { this.hireBy = v; this.renderSheet(); },
      charge(d, v) { if (!v) return; const r = g.setCharge(v, d.k); this.toast(r.ok ? 'Nommé' : r.reason); this.renderSheet(); },
      fgen(d, v) { const f = g.forces.get(this.selForce); if (!v) { if (f.general) g.recall(f.general); } else g.assignGeneral(f.id, v); },
      fstance(d, v) { g.forces.get(this.selForce).stance = v; },
      fsiege(d, v) { g.forces.get(this.selForce).siegeMode = v; },
      veut(d, v) { g.setWanted(Number(d.i), Number(v)); this.renderSheet(); this.renderer.requestDraw(); },
      veutNav(d, v) { g.setWantedNav([Number(d.i)], Number(v)); this.renderSheet(); },
      veuts(d, v) { if (v === '') return; for (const s of g.rankable(this.multi)) if (s.rang && s.rang !== 'nu') s.veut = Number(v); g.concentrate(); g.emit(false); this.renderSheet(); },
      musterTo(d, v) { this.muster = Number(v); this.renderSheet(); },
      travFiltre(d, v) { this.travFiltre = v; this.renderSheet(); },
      travAutres(d, v) { this.travAutres = v; this.renderSheet(); },
      filmWho(d, v) { this.filmWho = v; this.renderSheet(); },
      gMar(d, v) { if (v) g.setMarshal(d.g, v); const G = g.groupOf({ grp: d.g }); if (G) g.groupPlan(G, []); this.renderSheet(); },
      gPose(d, v) { g.setGroup(d.g, 'posture', v); this.renderSheet(); this.renderer.requestDraw(); },
      gZone(d) { g.setGroup(d.g, d.k, d.r); this.renderSheet(); this.renderer.requestDraw(); },
      gArmy(d, v, el) { g.groupArmy(d.g, d.f, el.checked); this.renderSheet(); this.renderer.requestDraw(); },
      fhaste(d, v, el) { g.forces.get(this.selForce).haste = el.checked; this.renderSheet(); },
      fchase(d, v, el) { g.forces.get(this.selForce).chase = el.checked; },
      fpill(d, v, el) { g.forces.get(this.selForce).pillage = el.checked; },
    };
  }
  get inp() {
    const g = this.g;
    return {
      ...inpChantiers(),
      xq(d, v, el) { const x = this.xf; if (!x) return; const k = d.k, max = Number(el.max); let n = Number(v); if (!k.startsWith('ship')) { n = n <= 25 ? 0 : n >= max - 25 ? max : Math.round(n / 50) * 50; } x.d[k] = n - (x.b[k] || 0); $('modal').querySelector(`[data-l="${k}"]`).textContent = n0(max - n); $('modal').querySelector(`[data-r="${k}"]`).textContent = n0(n); $('xwhy').textContent = this.xferWhy(); },
      lq(d, v) { (this.levyN ||= {})[d.c] = Number(v); $('sheetBody').querySelector(`[data-lq="${d.c}"]`).innerHTML = this.levyText(d.c, Number(v)); },
      chs(d, v, el) { this.chSlider[d.k] = Number(v); el.nextElementSibling.textContent = this.chantierText(d.k, Number(v)); const { cat, items } = this.chantierItems(d.k); el.closest('.chant').querySelector('.gain').textContent = this.gainText(items.slice(0, Number(v)), cat, Number(d.k.slice(cat.length))); },
      gpct(d, v, el) { const c = g.regionCfg(g.player, Number(d.r)); c.pct = Number(v); el.nextElementSibling.textContent = `${v} % · réserve ${n0(c.carry)}`; },
    };
  }

  // ---------- chantiers groupés ----------
  chantierItems(key) {
    const g = this.g; const [k, rang] = key.split('@'); const cat = k.replace(/\d+$/, ''); const lv = Number(k.slice(cat.length));
    const items = [];
    for (const s of g.sites) {
      if (s.owner !== g.player || (s.kind === 'pont' && !['def', 'wall', 'relais', 'quai'].includes(cat))) continue;
      if (g.lvOf(s, cat) !== lv || (rang !== undefined && classeDef(s) !== rang)) continue;
      const c = g.canBuild(s.index, cat, lv + 1); if (c.ok) items.push({ s, c });
    }
    return { cat, items: items.sort((a, c) => a.s.tier - c.s.tier) };
  }
  /** « Par mois : +45 or · +12 vivres » pour ce que l'on s'apprête à bâtir. */
  gainText(items, cat, lv) { return cat === 'quai' ? (lv ? 'Les barges, tirées par des chevaux, vont plus vite' : 'Les armées y prennent les barges') : cat === 'relais' ? 'Les armées qui partent d’ici vont plus vite' : `Par mois : ${this.g.effectSum(items.map((x) => x.s), cat, lv, lv + 1)}`; }
  chantierText(key, n) { const { items } = this.chantierItems(key); return `${n} lieux · ${n0(items.slice(0, n).reduce((a, x) => a + x.c.cost, 0))} or`; }
  upAll(key) {
    const g = this.g; const { cat, items } = this.chantierItems(key);
    const n = cl(this.chSlider[key] ?? items.length, 1, items.length || 1);
delete this.chSlider[key]; this.openFin('lot', { L: items.slice(0, n).map((it) => [it.s.index, cat]) });
  }
  batchBuild(cat) {
    const g = this.g; let n = 0, cost = 0, skipped = 0;
    for (const i of [...this.multi].sort((a, b) => g.sites[a].tier - g.sites[b].tier)) {
      const s = g.sites[i]; const lv = (cat === 'wall' ? s.wall : s.lv[cat]) + 1;
      const c = g.canBuild(i, cat, lv);
      if (c.ok && g.build(i, cat)) { n++; cost += c.cost; } else skipped++;
    }
    this.toast(n ? `${n} chantiers · ${n0(cost)} or${skipped ? ` · ${skipped} ignorés` : ''}` : 'Rien à améliorer dans la sélection');
  }

  // ---------- interactions carte ----------
  goSite(i) { this.view = 'site'; this.moveMode = false; this.focusOn(this.g.sites[i].x, this.g.sites[i].y, Math.max(this.cam.scale, 32)); this.reveal(i); this.g.select(i); this.renderSheet(); this.renderer.requestDraw(); }
  /** Garde le lieu dans la moitié haute de l'écran, au-dessus de la fiche. */
  revealPt(x, y) { const [sx, sy] = this.cam.toScreen(x, y); if (surPC()) { if (sx > this.cam.w - PANEL - 40 || sx < 40 || sy < 120 || sy > this.cam.h - 120) this.cam.panBy((this.cam.w - PANEL) / 2 - sx, this.cam.h / 2 - sy); return; } if (sy > this.cam.h * 0.42 || sy < 120 || sx < 30 || sx > this.cam.w - 30) { this.cam.panBy(this.cam.w / 2 - sx, this.cam.h * 0.28 - sy); } }
  reveal(i) { const s = this.g.sites[i]; if (surPC()) return this.revealPt(s.x, s.y); const [, sy] = this.cam.toScreen(s.x, s.y); const want = this.cam.h * 0.28; if (sy > this.cam.h * 0.42 || sy < 120) this.cam.panBy(0, want - sy); }
  orderTo(i) {
    const g = this.g; const f = g.forces.get(this.selForce);
    if (!f || f.at == null) { this.toast('Cette force est en route : arrêtez-la d’abord'); return; }
    const r = g.orderMove(f.id, i);
    this.moveMode = false; this.moveList = null; this.preview = null; g.selected = null;
    if (!r) { this.toast('Aucun chemin possible (frontières closes ou fleuve sans pont)'); } else this.toast(`${Math.round(g.marchEta({ ...f, route: [] , at: f.at }, r.path).km)} km · environ ${f.eta} mois`);
    this.view = 'force'; this.renderSheet(); this.renderer.requestDraw();
  }
  /** Tap sur la carte. Retourne vrai si géré. */
  onTap(sx, sy) {
    const g = this.g; const ov = this.overlay;
    const site = this.renderer.pick(sx, sy);
    if (this.voieMode) { if (!site) return; const i = site.index; if (site.kind !== 'ville') this.toast('Choisissez une ville ou un port'); else if (!g.isKnown(i)) this.toast('Terre inconnue'); else if (!this.voiePts.length && site.owner !== g.player) this.toast('Le départ doit être une ville à vous'); else if (this.voiePts.includes(i)) this.toast('Déjà sur la route'); else { this.voiePts.push(i); this.voieMode = false; this.open('voie'); this.voieFit(); } return; }
    // une route qui se perd dans l'inconnu : on y envoie l'armée choisie, ou on demande laquelle
    if (!this.multiMode) { const q = toucherOuverture(ov, sx, sy), c = q && site && this.renderer.cam.toScreen(site.x, site.y); if (q && (!site || q.d < Math.hypot(c[0] - sx, c[1] - sy))) {
      const f = this.moveMode && g.forces.get(this.selForce); if (f && !g.isFleet(f)) { this.acts.explorer.call(this, { f: f.id, o: q.o.id }); return; }
      this.ouvId = q.o.id; g.selected = null; this.open('ouverture'); this.revealPt(...this.renderer.cam.toWorld(sx, sy)); this.renderer.requestDraw(); return; } }
    if (this.moveMode && site) {
      const f = g.forces.get(this.selForce);
      if (this.preview && this.preview.to === site.index) return this.orderTo(site.index);
      const r = g.route(f.at, site.index, f.owner, g.isFleet(f));
      if (!r) { this.toast(g.route(f.at, site.index, f.owner, g.isFleet(f), null, true) ? `${site.name} : un col est fermé par la neige, attendez le dégel` : 'Aucun chemin vers ' + site.name, 3500); return; }
      this.preview = { to: site.index, path: r.path };
      const E = g.marchEta(f, r.path), W = g.pathRoads([f.at, ...r.path]).sort((x, y) => x.l - y.l)[0]; this.toast(`${site.name} : ${Math.round(E.km)} km, environ ${E.m} mois${W && !g.isFleet(f) ? `, par ${['des sentiers', 'des pistes', 'des chemins', 'de bonnes routes', 'une grande route'][W.l]}` : ''}. Touchez encore pour confirmer`, 3500);
      this.renderer.requestDraw(); return;
    }
    if (this.multiMode && site && (site.owner === g.player || g.claimable(site))) { this.multi.has(site.index) ? this.multi.delete(site.index) : this.multi.add(site.index); this.renderBulk(); this.renderer.requestDraw(); if (this.view === 'royaume' || this.view === 'rang') this.renderSheet(); return; }
    if (ov?.layer === 'strategique' && site && site.kind !== 'mer' && (site.owner === g.player || g.claimable(site))) { this.rangMany = false; this.rangSite = site.index; g.select(site.index); this.open('rang'); this.renderer.requestDraw(); return; }
    const f = ov && ov.pickForce(sx, sy);
    if (f && !site) { if (f.owner === g.player) { this.selForce = f.id; g.selected = null; this.open('force'); const [fx, fy] = forceAt(g, f); this.revealPt(fx, fy); } else this.toast(`${g.polityName(f.owner)} · ~${n0(Math.round(g.forceMen(f) / 100) * 100)} hommes`); this.renderer.requestDraw(); return; }
    if (!site && !this.multiMode) { const x = ov && ov.pickLine(sx, sy); if (x) { if (x.flux) { this.fluxSel = x.flux; this.renderSheet(); this.renderer.requestDraw(); } else { g.selected = null; this.voieCur = x.voie; this.fluxSel = null; this.open('route'); } return; } }
    if (site) this.reveal(site.index);
    else if (ov?.layer === 'provinces') { const r = provinceEn(g, ...this.renderer.cam.toWorld(sx, sy)); if (r != null) this.toast(g.regions[r].name); }
    // toucher un coin de campagne chez soi, de près et sans rien d'ouvert : ce que vaut cette terre
    if (!site && !this.multiMode && g.regle >= 2 && (!this.view || this.view === 'terre') && (!ov || ov.layer === 'politique') && this.renderer.cam.scale >= 45) { const [wx, wy] = this.renderer.cam.toWorld(sx, sy), p = unproject(wx, wy), c = g.eclsDe().flatMap((e) => e.C || []).find((c) => { const [x, y] = this.renderer.cam.toScreen(...project(c.lat, c.lon)); return Math.hypot(x - sx, y - sy) < 26; }), t = c ? {} : g.terreLibre(...p); if (c) { this.acts.eclVoir.call(this, { ll: `${c.lat},${c.lon}`, tr: c.tr || '' }); return; } this.terreTr = null; if (!t.non) { this.terrePt = p; g.selected = null; this.open('terre'); this.revealPt(wx, wy); this.renderer.requestDraw(); return; } if (this.view === 'terre') this.terrePt = null; }
    g.select(site ? site.index : null);
    if (!site && !ARBRE[this.view] && this.view !== 'diplo') { this.closeSheet(); }
  }

  // ---------- fin de tour ----------
  async doEndTurn() {
    const g = this.g;
    if (g.busy || g.over) return;
    this.dropMulti();
    if (g.alerts.some((a) => a.prio === 1 && a.type === 'gold') && !confirm('Les soldes sont impayées. Passer quand même ?')) return;
    $('endTurn').classList.add('busy');
    // laisser l'écran montrer le sablier avant de calculer, sinon le bouton paraît ne pas répondre
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    if (g.busy || g.over) return $('endTurn').classList.remove('busy');
    const sum = await g.endTurn((info) => this.askStance(info));
    $('endTurn').classList.remove('busy');
    if (!sum) return;
    if (!sum.notes.length && !g.over && !g.asks.some((a) => a.t === g.t - 1)) { this.toast(`${sum.month} ${sum.year} · ${sgn(sum.delta)} or`, 1400); return; }
    this.showSummary(sum);
  }
  askStance(info) {
    const g = this.g; const f = info.force; const e = info.enemy;
    return new Promise((res) => {
      this._stanceRes = res;
      const md = $('modal'); md.hidden = false;
      md.innerHTML = `<div class="dlg"><h3>Bataille ${info.site ? 'à ' + esc(info.site.name) : 'en rase campagne'}</h3>
        <p>${esc(f.name)} (~${n0(g.forceMen(f))} h) contre ${esc(g.polityName(e.owner))} (~${n0(Math.round(g.forceMen(e) / 100) * 100)} h).</p>
        <p class="muted small">Attaque bat Manœuvre · Défense bat Attaque · Manœuvre bat Défense.</p>
        <div class="btns col"><button data-act="stance" data-s="att">${ICON.sword} Attaque</button><button data-act="stance" data-s="def">${ICON.flag} Défense</button><button data-act="stance" data-s="man">${unitIcon('cav')} Manœuvre</button><button data-act="stance" data-s="auto">Laisser le général décider</button></div></div>`;
    });
  }
  /** Demandes en attente, avec leurs réponses possibles. */
  asksHtml() {
    const g = this.g, P = this.me(), mode = P.askMode ?? 2; if (!g.asks.length) return '';
    return g.asks.map((a) => { const v = g.askView(a), u = evUrl('a_x_' + a.k) || evUrl('a_' + v.img, g.player); return `<div class="card ask">${u ? `<img class="askimg" src="${u}" alt="">` : a.net ? `<div class="askimg asknet" style="${netBg(a.net)}"></div>` : ''}<b>${esc(v.title)}</b><p class="muted small">${esc(v.text)}</p>${v.choices.map((c, i) => `<button class="askb ${c.cost > P.gold ? 'dis' : ''}" data-act="ask" data-id="${a.id}" data-c="${i}"><span><b>${esc(c.n)}</b><small>${esc(c.e)}</small></span>${c.cost ? `<em>${n0(c.cost)} or</em>` : ''}</button>`).join('')}<small class="muted">Réponse attendue sous ${Math.max(1, 4 - (g.t - a.t))} mois</small></div>`; }).join('') + `<div class="row"><small class="fx">Audiences</small><div class="seg">${['Aucune', 'Rares', 'Fréquentes'].map((n, i) => `<button data-act="askMode" data-v="${i}" class="${mode === i ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
  }
  /** L'or du mois : annoncé en haut, puis chaque écart, puis le réel. */
  bilanHtml(B) {
    if (!B) return ''; const c = (v) => (v < 0 ? 'neg' : 'pos'), l = (n, v, b = '') => `<div class="row"><small>${n}</small><${b || 'small'} class="${c(v)}">${sgn(v)}</${b || 'small'}></div>`, e = B.reel - B.prevu, T = B.L.slice(0, 6), r = e - T.reduce((a, x) => a + x[1], 0);
    return `<details class="eco pnl" ${Math.abs(e) > Math.max(25, 0.05 * Math.abs(B.prevu)) ? 'open' : ''}><summary><b>L’or du mois</b> <small class="${c(e)}">${Math.abs(e) < 1 ? 'comme annoncé' : `${sgn(e)} par rapport à l’annonce`}</small></summary>${l('Annoncé en haut', B.prevu, 'b')}${T.map((x) => l(x[0], x[1])).join('')}${Math.abs(r) >= 3 ? l('Autres', r) : ''}${l('Entré au trésor', B.reel, 'b')}<p class="muted small">Mois prochain, annoncé : ${sgn(B.suite)}.</p></details>`;
  }
  showAsks() { const md = $('modal'); if (!this.g.asks.length) { md.hidden = true; return; } md.hidden = false; this._sum = null; md.innerHTML = `<div class="dlg sum"><h3>Audiences</h3>${this.asksHtml()}<div class="btns"><button data-act="sumClose">Plus tard</button></div></div>`; }
  showSummary(sum) { this._sum = sum; const WARS = new Set(['battle', 'siege', 'capture']);
    const bloc = (L, row) => { const P = parSorte(L); return P.seules.map(row).join('') + P.paquets.map((p) => { const lieux = [...new Set(p.L.filter((n) => n.site != null).map((n) => this.g.sites[n.site].name))]; return `<details class="eco paquet"><summary><b>${p.titre} · ${p.L.length}</b>${lieux.length ? ` <small class="muted">${esc(lieux.slice(0, 3).join(', '))}${lieux.length > 3 ? '…' : ''}</small>` : ''}</summary>${p.L.map(row).join('')}</details>`; }).join(''); };
    const g = this.g; const md = $('modal'); md.hidden = false;
    if (g.over) return this.showOver();
    const icon = { battle: ICON.sword, capture: ICON.flag, build: catIcon('urb'), recruit: unitIcon('inf'), diplo: ICON.scroll, revolt: ICON.bell, supply: ICON.food, tech: ICON.star, siege: ICON.sword, gold: ICON.gold, gov: ICON.crown, move: ICON.map };
    const mine = sum.notes.filter((n) => concerns(n, g)), others = sum.notes.filter((n) => !concerns(n, g));
    const row = (n) => (!n.rt && n.rv == null) ? this.noteRow(n) : `<div class="row link note" data-act="sumGo" data-i="${n.site ?? ''}"${n.rt ? ` data-r="${n.rt.o}|${n.rt.a}|${n.rt.b}"` : ''}${n.rv != null ? ` data-v="${esc(String(n.rv))}"` : ''}>${icon[n.type] || ''}<span>${esc(n.text)}${n.rt || n.rv != null ? ' <small class="pos">voir la route ›</small>' : ''}</span></div>`;
    md.innerHTML = `<div class="dlg sum"><h3>${sum.month} ${sum.year}</h3><div class="stats"><div><i>Trésor</i><b>${n0(sum.gold)}</b></div><div><i>Variation</i><b class="${sum.delta >= 0 ? 'pos' : 'neg'}">${sgn(sum.delta)}</b></div><div><i>Lieux</i><b>${sum.sites ? sgn(sum.sites) : '='}</b></div></div>${this.bilanHtml(sum.bilan)}
      ${((E) => (E.length ? `<div class="evs">${E.map(([, u, n]) => `<figure data-act="sumGo" data-i="${n.site ?? ''}"${n.rt ? ` data-r="${n.rt.o}|${n.rt.a}|${n.rt.b}"` : ''}${n.rv != null ? ` data-v="${esc(String(n.rv))}"` : ''}><img src="${u}" alt=""><figcaption>${esc(n.text)}</figcaption></figure>`).join('')}</div>` : ''))(evPick(mine, this.g))}
      ${this.peaceOffers()}
      ${this.warCards(mine)}
      ${Object.entries(RUBRIQUES).map(([t, types]) => { const L = rubrique(mine.filter((n) => !resumee(n, g)), types, g); return L.length ? `<h4><small>${t}</small></h4><div class="notes">${bloc(L, row)}</div>` : ''; }).join('') || (mine.length ? '' : '<p class="muted">Rien de neuf chez vous.</p>')}
      ${this.asksHtml()}
      ${((W) => (W.length ? `<details class="eco"><summary><b>Guerres des autres</b> <small class="muted">${W.length}</small></summary><div class="notes autres">${bloc(W, row)}</div></details>` : ''))(others.filter((n) => WARS.has(n.type)))}
      ${((others) => (others.length ? `<h4 class="ailleurs">Ailleurs dans le monde <small class="muted">${others.length}</small></h4><div class="notes autres">${bloc(others, row)}</div>` : ''))(others.filter((n) => !WARS.has(n.type)))}
      ${mine.length ? '<p class="muted small">Touchez une nouvelle pour vous en occuper. Vos nouvelles restent un an sous la cloche.</p>' : ''}<div class="btns"><button class="primary" data-act="sumClose">Continuer</button></div></div>`;
  }
  /** Sièges en cours, batailles et territoires : trois cartes qu'on lit d'un coup d'œil. */
  warCards(mine) {
    const g = this.g, S = sieges(g), B = batailles(mine), T = territoires(mine, g), N = (q) => (q ? g.polityName(q) : 'Indépendants');
    const go = (i) => (i != null ? ` data-act="sumGo" data-i="${i}"` : ''), tag = (ok, t) => `<em class="tag ${ok ? 'ok' : 'ko'}">${t}</em>`;
    const siege = (L, titre, cls) => (L.length ? `<p class="${cls}">${titre} · ${L.length}</p>${L.map((e) => `<div class="row link"${go(e.s.index)}><span>${esc(e.s.name)}</span><small class="muted">${esc([...e.qui].map(N).join(', '))}${e.mois ? ` · ${e.mois} mois` : ''}</small></div>`).join('')}` : '');
    let b = '';
    if (S.miens.length || S.chezMoi.length) b += `<div class="card war"><b>Sièges en cours</b>${siege(S.miens, 'Vous assiégez', 'muted')}${siege(S.chezMoi, 'Vos villes assiégées', 'neg')}</div>`;
    if (B.L.length) b += `<div class="card war"><b>Batailles · <span class="pos">${pl(B.gagnees, 'victoire')}</span> · <span class="neg">${pl(B.perdues, 'défaite')}</span></b>${B.L.map((e) => `<div class="row link"${go(e.site)}>${tag(e.won, e.won ? 'Victoire' : 'Défaite')}<span class="grow"><b>${esc(e.lieu[0].toUpperCase() + e.lieu.slice(1))}</b>${e.n > 1 ? ` · ${e.n} combats` : ''}<small class="muted">${esc(N(e.contre))} · vous −${n0(e.moi)}, eux −${n0(e.eux)}</small></span></div>`).join('')}</div>`;
    const terre = (L, ok, titre) => { if (!L.length) return ''; const seuls = L.filter((n) => n.lieu), autres = L.filter((n) => !n.lieu); return (seuls.length ? `<div class="row">${tag(ok, `${titre} · ${seuls.length}`)}<span class="grow">${seuls.map((n) => `<a${go(n.site)}>${esc(n.lieu)}</a>`).join(', ')}</span></div>` : '') + autres.map((n) => `<div class="row link"${go(n.site)}>${tag(ok, titre)}<span class="grow">${esc(n.text)}</span></div>`).join(''); };
    if (T.pris.length || T.perdus.length) b += `<div class="card war"><b>Territoires</b>${terre(T.pris, true, 'Pris')}${terre(T.perdus, false, 'Perdu')}</div>`;
    // recrues et chantiers : une ligne par sorte, les lieux en petit
    const sortes = (titre, L, nom) => { if (!L.length) return ''; const total = L.reduce((a, e) => a + e.n, 0), men = L.reduce((a, e) => a + e.men, 0);
      return `<div class="card war"><b>${titre} · ${total}</b>${men ? ` <small class="muted">${n0(men)} hommes</small>` : ''}${L.map((e) => { const P = [...e.lieux]; return `<div class="row"><span class="grow">${esc(nom(e.nom))} <b>×${e.n}</b><small class="muted">${P.slice(0, 4).map(([i, k]) => `<a${go(i)}>${esc(g.sites[i].name)}</a>${k > 1 ? ` (${k})` : ''}`).join(', ')}${P.length > 4 ? ` et ${pl(P.length - 4, 'autre')}` : ''}</small></span></div>`; }).join('')}</div>`; };
    b += sortes('Recrues prêtes', groupes(mine, 'unite'), (n) => n) + sortes('Chantiers terminés', groupes(mine, 'fait'), (c) => ({ wall: 'Enceintes', redoute: 'Redoutes', relais: 'Relais d’étape', quai: 'Embarcadères', res: 'Exploitations', urb: 'Urbanisme' }[c] || CATS[c]?.name || c));
    return b;
  }
  showOver() {
    const g = this.g; const o = g.over; const md = $('modal'); md.hidden = false;
    md.innerHTML = `<div class="dlg over">${band(o.win ? 'fin_gloire' : 'fin_chute')}<h2 class="${o.win ? 'pos' : 'neg'}">${esc(o.title)}</h2><p>${o.rank}</p><p>${Math.round(o.pct * 100)} % du pouvoir de l’Orient · ${g.date.year}</p><div class="chron" style="max-height:45vh;overflow:auto;text-align:left">${this.hallHtml(10)}</div><div class="btns">${g.polities[g.player].alive && g.countOwned(g.player) ? '<button class="primary" data-act="playOn">Continuer sans limite</button>' : ''}<button class="${g.polities[g.player].alive ? '' : 'primary'}" data-act="newGame">Nouvelle partie</button></div></div>`;
  }

  // ---------- écran de départ ----------
  shutModal() {
    const md = $('modal'), d = md.querySelector('.dlg'); if (!d) return;
    if (d.classList.contains('sum')) { md.hidden = true; return; }
    if (!d.classList.contains('start')) return;
    if (this.g.live) { md.hidden = true; return; }   // une partie est en cours derrière
    let save = false; try { save = !!localStorage.getItem('inde2_save'); } catch (_) { /* rien */ }
    if (save) this.onRestart('load'); else if (d.querySelector('.plist')) this.onRestart();
  }
  showStart(canContinue) {
    const md = $('modal'); md.hidden = false; this.view = null; $('sheet').classList.remove('on');
    md.innerHTML = `<div class="dlg start">${band('titre')}<h1>Orient</h1><p class="muted">De Suez au Japon · 1498–1914<br><small>Version ${VERSION} · publiée le ${publiee()}</small></p>
      ${canContinue ? '<div class="btns"><button class="primary" data-act="continueSave">▶ Reprendre la partie</button></div>' : ''}
      <h3>${canContinue ? 'Ou nouvelle partie' : 'Choisissez une époque'}</h3><div class="eras">${ERAS.map((e) => `<button data-act="pickEra" data-e="${e.id}"><b>${e.name}</b><small>${e.span}</small></button>`).join('')}</div>
      <div class="btns"><button data-act="importSave">⇩ Reprendre depuis un fichier JSON</button></div><input type="file" id="importFile" accept=".json,application/json,text/plain" hidden>
      <div class="btns"><button data-act="refresh">↻ Forcer la dernière version</button></div>
      ${canContinue ? '<div class="btns"><button data-act="exportSave">⇪ Exporter la partie (JSON)</button></div>' : ''}</div>`;
    $('importFile').onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return; e.target.value = '';
      let d; try { d = await readSave((await f.text()).trim()); if (!d?.sites || !d.polities || !d.player) throw 0; } catch (_) { return this.toast('Ce fichier n’est pas une partie d’Orient', 4000); }
      if (canContinue && !window.confirm('Remplacer la partie enregistrée par celle du fichier ?')) return;
      this.onRestart('import', d);
    };
  }
  showPolities(era) {
    this.startEra = era;
    const g = this.g; const md = $('modal'); md.hidden = false;
    const list = Object.values(g.polities).map((p) => ({ p, pts: g.points(p.id, true), n: g.countOwned(p.id), nb: g.neighborsOf(p.id).length })).filter((x) => x.n > 0).sort((a, b) => b.pts - a.pts);
    const maxp = list[0]?.pts || 1; syncFlags(g.polities, ERAS[era - 1].start);
    const diff = (x) => { const r = x.pts / maxp; return r > 0.6 ? 'Facile' : r > 0.2 ? 'Moyen' : r > 0.08 ? 'Difficile' : 'Très difficile'; };
    md.innerHTML = `<div class="dlg start">${band(`era_${era}`)}<h3>${ERAS[era - 1].name} · ${ERAS[era - 1].start}</h3><div class="btns"><button data-act="arrEurope">⛵ Arriver d’Europe dans le port de votre choix</button></div><div class="plist">${list.map((x) => `<div class="row link" data-act="begin" data-p="${x.p.id}"><img class="flag" src="${flagURL(x.p.id, POLITIES[x.p.id].css)}"><span class="grow"><b>${esc(POLITIES[x.p.id].name)}</b><small>${CULTURES[POLITIES[x.p.id].culture].name} · ${x.n} lieux · ${x.nb} voisins</small></span><span class="tag">${diff(x)}</span></div>`).join('')}</div>
      <div class="btns"><button data-act="newGame">‹ Époques</button></div></div>`;
  }
}
function lv0(lv, name) { return lv === 0 ? `${name} : nouveaux (niveau 1)` : `${name} niveau ${lv}`; }
Object.assign(UI.prototype, CARTES, CHANTIERS_UI, LOGI_UI, EXPLORER_UI, JOURNAL_UI, ACCORD_UI, DEFENSE_UI, CHARROI_UI, PARTAGE_UI, RESEAU_UI, ARRIVEE_UI, OEUVRE_UI, MONDE_UI, VALEUR_UI, SAVOIR_UI, LISTES_UI);
