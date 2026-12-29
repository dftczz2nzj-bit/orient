// Ce qui se choisit sur la carte des provinces : découvrir les provinces, viser plusieurs cibles, exiger des lieux à la paix ; et la démobilisation.
import { openCarte } from './carte.js';
import { VILLE, CITE, LIEN } from './engine/implantations.js';
import { project, unproject } from './geo.js';
import { KM } from './engine/util.js';
import { MONTHS } from './engine/util.js';
import { partage } from './frontieres.js';
import { getLandMask } from './territory.js';
import { AUTO, autoDef } from './engine/orders.js';
import { SEAAUTO } from './engine/marine.js';
import { POLITIES } from './data/polities.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const n0 = (v) => Math.round(v).toLocaleString('fr-FR');
function rgb(p) { const [h, s, l] = POLITIES[p].hsl, a = (s / 100) * Math.min(l, 100 - l) / 100, f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }

export const CARTES = {
  /** Toucher la carte pour placer une ville nouvelle, près de celle d'où partent les colons. */
  openFondation(i) {
    const g = this.g, s = g.sites[i]; let ici = null;
    const autour = g.sites.filter((x) => x.kind !== 'mer' && Math.hypot(x.x - s.x, x.y - s.y) * KM < VILLE.loin * 1.4);
    openCarte(g, {
      title: 'Fonder une ville', hint: () => 'Touchez l’emplacement. Pincez pour zoomer.', detail: true, focus: autour, sel: () => false,
      dots: () => autour.map((x) => ({ i: x.index, small: true })),
      tapPoint: (x, y) => { ici = [x, y]; }, pin: () => ici,
      panel: () => {
        if (!ici) return `<p class="small">À ${VILLE.pres} km au moins d’un autre lieu, ${VILLE.loin} km au plus d’une de vos villes. Au bord de la mer elle aura un port, près d’un fleuve ses barges.</p>`;
        const p = g.fondPlan(...unproject(...ici));
        return `${p.ok ? `<h3>${esc(g.nomVille(p.lat, p.lon, p.cote))}</h3>` : ''}<p class="small">${n0(p.cost)} or · ${p.colons} colons · ${p.months} mois${p.cote ? ' · sur la côte' : ''}</p>${p.ok ? '<div class="btns"><button class="primary" data-cact="ok">Fonder ici</button></div>' : `<p class="small neg">${esc(p.reason)}</p>`}`;
      },
      act: (k) => { if (k !== 'ok') return; const r = g.fonder(...unproject(...ici)); if (!r.ok) return this.toast(r.reason); $('carte').remove(); this.toast(`Les colons partent fonder ${r.nom}`); this.renderSheet(); this.renderer.requestDraw(); },
    });
  },

  /** Poser une cité fluviale sur un fleuve navigable. */
  openCite(i) {
    const g = this.g, s = g.sites[i]; let ici = null, P = null;
    const autour = g.sites.filter((x) => x.kind !== 'mer' && Math.hypot(x.x - s.x, x.y - s.y) * KM < CITE.loin);
    openCarte(g, {
      title: 'Cité fluviale', hint: () => 'Touchez un fleuve en bleu foncé. Pincez pour zoomer.', detail: true, navig: true, focus: autour, sel: () => false,
      dots: () => autour.map((x) => ({ i: x.index, small: true })),
      tapPoint: (x, y) => { P = g.citePlan(...unproject(x, y)); ici = P.fleuve ? project(P.lat, P.lon) : [x, y]; }, pin: () => ici,
      panel: () => {
        if (!P) return `<p class="small">Sans colons. ${n0(CITE.or)} or, ${CITE.mois} mois, embarcadère compris. À ${CITE.loin} km au plus d’une de vos villes.</p>`;
        return `${P.ok ? `<h3>${esc(g.nomVille(P.lat, P.lon, P.cote))}</h3>` : ''}<p class="small">${P.fleuve ? `${esc(P.fleuve)} · ` : ''}${n0(P.cost)} or · ${P.months} mois · embarcadère compris</p>${P.ok ? '<div class="btns"><button class="primary" data-cact="ok">Fonder ici</button></div>' : `<p class="small neg">${esc(P.reason)}</p>`}`;
      },
      act: (k) => { if (k !== 'ok') return; const r = g.fonderCite(P.lat, P.lon); if (!r.ok) return this.toast(r.reason); $('carte').remove(); this.toast(`Les bateliers bâtissent ${r.nom}`); this.renderSheet(); this.renderer.requestDraw(); },
    });
  },

  /** Choisir l'arrivée d'un canal parmi ses villes à portée. */
  openCanal(i) {
    const g = this.g, s = g.sites[i], me = g.player; let j = null;
    const dest = g.sites.filter((x) => x.owner === me && x.index !== i && (() => { const p = g.canalPlan(i, x.index); return p.ok || p.cost; })());
    if (!dest.length) return this.toast('Aucune de vos villes ne peut être reliée d’ici');
    const ids = new Set(dest.map((x) => x.index));
    openCarte(g, {
      title: `Canal depuis ${s.name}`, hint: () => 'Touchez la ville d’arrivée. Pincez pour zoomer.', detail: true, focus: [s, ...dest], sel: () => false,
      trait: () => (j == null ? null : [[s.x, s.y], [g.sites[j].x, g.sites[j].y]]),
      dots: () => [{ i, on: true, label: s.name }, ...dest.map((x) => ({ i: x.index, on: x.index === j, label: x.index === j ? x.name : '' }))],
      tapSite: (k) => { if (ids.has(k)) j = k; },
      panel: () => { if (j == null) return `<p class="small">${dest.length} villes à portée.</p>`; const p = g.canalPlan(i, j); return `<h3>${esc(s.name)} – ${esc(g.sites[j].name)}</h3><p class="small">${n0(p.km)} km · ${n0(p.cost)} or · ${p.months} mois</p>${p.ok ? '<div class="btns"><button class="primary" data-cact="ok">Creuser</button></div>' : `<p class="small neg">${esc(p.reason)}</p>`}`; },
      act: (k) => { if (k === 'ok' && g.creuser(i, j).ok) { $('carte').remove(); this.toast('Les travaux commencent'); this.renderSheet(); } },
    });
  },

  /** Relier deux de ses villes par une route neuve. */
  openLien(i) {
    const g = this.g, s = g.sites[i], me = g.player; let j = null;
    const dest = g.sites.filter((x) => x.owner === me && x.index !== i && Math.hypot(x.x - s.x, x.y - s.y) * KM < LIEN.max * 1.1 && (() => { const p = g.lienPlan(i, x.index); return p.ok || p.cost; })());
    if (!dest.length) return this.toast('Aucune de vos villes ne peut être reliée d’ici');
    const ids = new Set(dest.map((x) => x.index));
    openCarte(g, {
      title: `Route depuis ${s.name}`, hint: () => 'Touchez la ville d’arrivée. Pincez pour zoomer.', detail: true, focus: [s, ...dest], sel: () => false,
      trait: () => (j == null ? null : [[s.x, s.y], [g.sites[j].x, g.sites[j].y]]),
      dots: () => [{ i, on: true, label: s.name }, ...dest.map((x) => ({ i: x.index, on: x.index === j, label: x.index === j ? x.name : '', small: x.index !== j }))],
      tapSite: (k) => { if (ids.has(k)) j = k; },
      panel: () => { if (j == null) return `<p class="small">${dest.length} villes à portée.</p>`; const p = g.lienPlan(i, j); return `<h3>${esc(s.name)} – ${esc(g.sites[j].name)}</h3><p class="small">${n0(p.km)} km · ${n0(p.cost)} or · ${p.months} mois${p.rude ? ' · en montagne, deux fois plus cher' : ''}</p>${p.ok ? '<div class="btns"><button class="primary" data-cact="ok">Construire la route</button></div>' : `<p class="small neg">${esc(p.reason)}</p>`}`; },
      act: (k) => { if (k === 'ok' && g.relier(i, j).ok) { $('carte').remove(); this.toast('Les travaux commencent'); this.renderSheet(); } },
    });
  },

  /** Rendre navigable un fleuve choisi sur la carte : entier, ou jusqu'à une ville. */
  openFleuve(i) {
    const g = this.g, s = g.sites[i]; let F = null, vers = null;
    const autour = g.sites.filter((x) => x.kind === 'ville' && Math.hypot(x.x - s.x, x.y - s.y) * KM < 700);
    const plan = () => (F && !F.deja ? g.fleuvePlan(F.nom, vers) : null);
    openCarte(g, {
      title: 'Rendre un fleuve navigable', hint: () => 'Touchez le fleuve. Pincez pour zoomer.', detail: true, focus: autour, sel: () => false,
      trait: () => { const p = plan(); return p?.brins ? g.tracesCanal({ brins: p.brins }) : null; },
      dots: () => (F && !F.deja ? g.arretsDe(F.nom).map((k) => ({ i: k, on: k === vers, label: g.sites[k].name })) : []),
      tapPoint: (x, y) => { const f = g.fleuveA(...unproject(x, y)); if (f) { F = f; vers = null; } },
      panel: () => {
        if (!F) return '<p class="small">Choisissez un fleuve qui n’est pas encore navigable.</p>';
        if (F.deja) return `<h3>${esc(F.nom)}</h3><p class="small">Déjà navigable.</p>`;
        const p = plan(), L = g.arretsDe(F.nom);
        return `<h3>${esc(F.nom)}</h3>${L.length ? `<div class="seg" style="flex-wrap:wrap">${[[null, 'Tout le fleuve'], ...L.map((k) => [k, `Jusqu’à ${g.sites[k].name}`])].map(([k, t]) => `<button class="mini${k === vers ? ' on' : ''}" data-cact="v:${k ?? ''}">${esc(t)}</button>`).join('')}</div>` : ''}${p.km ? `<p class="small">${n0(p.km)} km · ${n0(p.cost)} or · ${p.months} mois${p.rude ? ' · double prix en montagne' : ''}</p>` : ''}${p.ok ? '<div class="btns"><button class="primary" data-cact="ok">Aménager</button></div>' : `<p class="small neg">${esc(p.reason)}</p>`}`;
      },
      act: (k) => {
        if (k.startsWith('v:')) vers = k === 'v:' ? null : Number(k.slice(2));
        else if (k === 'ok' && g.amenagerFleuve(F.nom, vers).ok) { $('carte').remove(); this.toast('Les travaux commencent'); this.renderSheet(); this.renderer.requestDraw(); }
      },
    });
  },

  /** Rendre un cours d'eau navigable jusqu'à une autre de ses villes. */
  openLit(i) {
    const g = this.g, s = g.sites[i], me = g.player, C = g.coursDe(i); let j = null, P = null;
    const dest = g.sites.filter((x) => x.owner === me && x.index !== i && g.coursDe(x.index).some((n) => C.includes(n)) && (() => { const p = g.litPlan(i, x.index); return p.ok || p.cost; })());
    if (!dest.length) return this.toast('Aucune de vos villes à relier sur ce cours d’eau');
    const ids = new Set(dest.map((x) => x.index));
    openCarte(g, {
      title: `Aménager depuis ${s.name}`, hint: () => 'Touchez la ville d’arrivée. Pincez pour zoomer.', detail: true, navig: true, focus: [s, ...dest], sel: () => false,
      trait: () => (P ? g.traceCanal({ a: i, b: j, pts: P.pts }) : null),
      dots: () => [{ i, on: true, label: s.name }, ...dest.map((x) => ({ i: x.index, on: x.index === j, label: x.index === j ? x.name : '' }))],
      tapSite: (k) => { if (ids.has(k)) { j = k; P = g.litPlan(i, j); } },
      panel: () => (P ? `<h3>${esc(P.nom)} : ${esc(s.name)} – ${esc(g.sites[j].name)}</h3><p class="small">${n0(P.km)} km · ${n0(P.cost)} or · ${P.months} mois${P.rude ? ' · en montagne, deux fois plus cher' : ''}</p>${P.ok ? '<div class="btns"><button class="primary" data-cact="ok">Aménager</button></div>' : `<p class="small neg">${esc(P.reason)}</p>`}` : `<p class="small">${dest.length} ville${dest.length > 1 ? 's' : ''} à relier.</p>`),
      act: (k) => { if (k === 'ok' && g.amenager(i, j).ok) { $('carte').remove(); this.toast('Les travaux commencent'); this.renderSheet(); } },
    });
  },

  /** La carte des provinces, pour apprendre à les reconnaître. */
  openProvinces(start = null) {
    const g = this.g, me = g.player; let r = start;
    const lieux = (x) => g.sites.filter((s) => s.region === x && s.kind !== 'pont' && s.kind !== 'mer' && g.isKnown(s.index));
    openCarte(g, {
      title: 'Les provinces', hint: () => 'Touchez une province. Pincez pour zoomer.', focus: start == null ? null : lieux(start),
      sel: (s) => s.region === r, tapRegion: (x) => { r = x; },
      dots: () => (r == null ? g.sites.filter((s) => s.owner === me && s.kind !== 'pont' && s.kind !== 'mer') : lieux(r)).map((s) => ({ i: s.index, small: true })),
      panel: () => {
        if (r == null) return '<p class="small">Les points marquent vos lieux.</p>';
        const L = lieux(r).sort((a, b) => b.pop - a.pop), who = {}; for (const s of L) { const k = s.owner ? g.polityName(s.owner) : 'Indépendants'; who[k] = (who[k] || 0) + 1; }
        const mine = L.filter((s) => s.owner === me).length;
        return `<h3>${esc(g.regions[r].name)}</h3><p class="small">${Object.entries(who).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${esc(k)} : ${n}`).join(' · ') || 'Terre inconnue'}</p><p class="small muted">${L.slice(0, 8).map((s) => esc(s.name)).join(', ')}${L.length > 8 ? '…' : ''}</p>${mine ? '<div class="btns"><button class="primary" data-cact="open">Ouvrir la province</button></div>' : ''}`;
      },
      act: (k) => { if (k === 'open') { $('carte').remove(); this.g.select(null); this.open('prov', { provCur: r }); $('sheetBody').scrollTop = 0; } },
    });
  },

  /** D'où rassembler : une ou plusieurs provinces touchées sur la carte. */
  openRallyMap() {
    const g = this.g, o = this.rallyO, mine = new Set(g.sites.filter((s) => s.owner === g.player && (s.garrison.length)).map((s) => s.region));
    for (const f of g.forces.values()) if (f.owner === g.player) mine.add(g.forceSite(f).region);
    const set = new Set(o.scope[0] === 'm' ? o.scope.slice(2).split(',').map(Number) : o.scope[0] === 'r' ? [Number(o.scope.slice(2))] : []);
    openCarte(g, {
      title: 'D’où les rassembler ?', hint: () => 'Touchez les provinces où vous avez des troupes.', focus: g.sites.filter((s) => s.owner === g.player),
      can: (s) => mine.has(s.region), sel: (s) => set.has(s.region), tapRegion: (r) => { if (!mine.has(r)) return this.toast('Aucune troupe à vous ici'); if (set.has(r)) set.delete(r); else set.add(r); },
      panel: () => `<p class="small">${set.size ? [...set].map((r) => esc(g.regions[r].name)).join(', ') : 'Rien de coché : tout le royaume.'}</p><div class="btns"><button class="primary" data-cact="ok">Valider</button></div>`,
      act: (a) => { if (a === 'ok') { o.scope = set.size ? `m:${[...set].join(',')}` : 'all'; $('carte').remove(); this.renderSheet(); } },
    });
  },

  /** Les théâtres d'un maréchal : les provinces à défendre ou à prendre, touchées sur la carte. */
  openTheatres(gid, k) {
    const g = this.g, G = (g.armyGroups || []).find((q) => q.id === gid); if (!G) return;
    const att = () => k === 'att', ids = () => new Set(g.groupRegions(G, att()).map(([r]) => r)), lieu = (s) => s.kind !== 'pont' && s.kind !== 'mer';
    const mien = (s) => (att() ? !!s.owner && g.atWar(g.player, s.owner) : s.owner === g.player);
    let T = ids();
    openCarte(g, {
      get title() { return att() ? 'Provinces à attaquer' : 'Provinces à défendre'; }, hint: () => 'Touchez pour cocher ou décocher.',
      focus: g.sites.filter((s) => lieu(s) && (T.has(s.region) && (mien(s) || s.owner === g.player))),
      can: (s) => T.has(s.region), sel: (s) => T.has(s.region) && G[k].includes(s.region),
      owner: (s) => (att() && s.owner && g.atWar(g.player, s.owner) ? rgb(s.owner) : null),
      tapRegion: (r) => { if (!T.has(r)) return this.toast(att() ? 'Aucune place ennemie connue ici' : 'Aucune ville à vous ici'); g.setGroup(G.id, k, r); },
      dots: () => g.groupArmies(G).map((f) => ({ i: g.forceSite(f).index, on: true, label: f.name })),
      panel: () => {
        const noms = G[k].filter((r) => T.has(r)).map((r) => esc(g.regions[r].name));
        return `<p class="small">${noms.length ? noms.join(', ') : att() ? (T.size ? 'Rien de coché : aucune conquête.' : 'Vous n’êtes en guerre avec personne.') : 'Rien de coché : il défend tout le royaume.'}</p><div class="btns"><button data-cact="swap">${att() ? 'Défendre…' : 'Attaquer…'}</button><button data-cact="all">Tout cocher</button><button data-cact="none">Effacer</button><button class="primary" data-cact="ok">Valider</button></div>`;
      },
      act: (a) => {
        if (a === 'ok') { $('carte').remove(); this.renderSheet(); this.renderer.requestDraw(); }
        else if (a === 'swap') { k = att() ? 'def' : 'att'; T = ids(); }
        else for (const r of T) if (G[k].includes(r) === (a === 'none')) g.setGroup(G.id, k, r);
      },
      onClose: () => { this.renderSheet(); this.renderer.requestDraw(); },
    });
  },

  /** Les provinces qu'une flotte de transport dessert : on les touche sur la carte. */
  openFerry(fid) {
    const g = this.g, f = g.forces.get(fid); if (!f) return;
    const port = (s) => s.owner === g.player && s.coastal && s.lv.port > 0, T = new Set(g.sites.filter(port).map((s) => s.region));
    const set = new Set(f.ferry || []);
    openCarte(g, {
      title: 'Provinces desservies', hint: () => 'Touchez les provinces côtières.',
      focus: g.sites.filter(port),
      can: (s) => T.has(s.region), sel: (s) => set.has(s.region), owner: () => null,
      tapRegion: (r) => { if (!T.has(r)) return this.toast('Aucun port à vous ici'); set.has(r) ? set.delete(r) : set.add(r); },
      dots: () => g.sites.filter((s) => port(s) && set.has(s.region)).map((s) => ({ i: s.index, on: true, label: '' })),
      panel: () => `<p class="small">${set.size ? [...set].map((r) => esc(g.regions[r].name)).join(', ') : 'Rien de coché.'}</p><div class="btns"><button data-cact="all">Toutes</button><button data-cact="none">Aucune</button><button class="primary" data-cact="ok">Valider</button></div>`,
      act: (a) => {
        if (a === 'ok') { g.setFerry(fid, [...set]); $('carte').remove(); this.renderSheet(); this.renderer.requestDraw(); }
        else if (a === 'all') T.forEach((r) => set.add(r)); else set.clear();
      },
      onClose: () => { this.renderSheet(); this.renderer.requestDraw(); },
    });
  },

  /** Les cibles que l'on est en train de cocher pour la force choisie. */
  autoPick(f, k) {
    if (!this.pick || this.pick.f !== f.id || this.pick.k !== k) this.pick = { f: f.id, k, set: new Set(f.auto?.k === k ? (f.auto.list || [f.auto.to]).map(String) : []) };
    return this.pick.set;
  },
  autoName(k, t) { const g = this.g, on = autoDef(k).on; return on === 'pays' ? g.polityName(t) : on === 'voie' ? g.voies[t]?.nom : on === 'noeud' ? g.sites[t]?.name : g.regions[t]?.name; },
  autoStart() {
    const g = this.g, p = this.pick; if (!p || !p.set.size) return this.toast('Cochez au moins une cible');
    const r = g.setAuto(p.f, p.k, [...p.set]); this.toast(r.ok ? 'La campagne est entre ses mains' : r.reason);
    if (r.ok) { this.pick = null; this.autoK = null; $('carte')?.remove(); }
    this.renderSheet(); this.renderer.requestDraw();
  },
  /** Choisir les provinces (ou les pays) d'une mission en les touchant. */
  openCibles(fid, k) {
    const g = this.g, f = g.forces.get(fid); if (!f) return;
    const on = autoDef(k).on, M = (g.isFleet(f) ? SEAAUTO : AUTO)[k], T = new Map(g.autoTargets(f, k, true).map(([i, n]) => [String(i), n])), set = this.autoPick(f, k);
    const keys = (s) => String(on === 'pays' ? s.owner : on === 'noeud' ? s.index : s.region), can = (s) => T.has(keys(s));
    const flip = (x) => { if (!T.has(x)) return this.toast(on === 'pays' ? 'Vous n’êtes pas en guerre avec ce pays' : 'Pas une cible pour cette mission'); if (set.has(x)) set.delete(x); else set.add(x); };
    openCarte(g, {
      title: `${M.name} : ${on === 'pays' ? 'les pays' : on === 'noeud' ? 'les places' : 'les provinces'}`, hint: () => 'Touchez pour cocher ou décocher.',
      focus: [...g.sites.filter((s) => s.kind !== 'pont' && can(s)), g.forceSite(f)],
      can, sel: (s) => can(s) && set.has(keys(s)),
      owner: on === 'pays' ? (s) => (s.owner && T.has(s.owner) ? rgb(s.owner) : null) : null,
      tapRegion: on === 'noeud' ? null : (r, i) => flip(on === 'pays' ? String(g.sites[i].owner) : String(r)),
      tapSite: on === 'noeud' ? (i) => flip(String(i)) : null,
      dots: () => on === 'noeud' ? [...T.keys()].map((i) => ({ i: Number(i), ok: true, on: set.has(i), label: T.get(i) })) : [{ i: g.forceSite(f).index, on: true, label: f.name }],
      panel: () => `<p class="small">${set.size ? [...set].map((x) => esc(T.get(x) || '')).filter(Boolean).join(', ') : 'Rien de coché.'}</p><div class="btns"><button data-cact="all">Tout cocher</button><button data-cact="none">Effacer</button><button class="primary" data-cact="go">Lancer (${set.size})</button></div>`,
      act: (a) => { if (a === 'all') for (const x of T.keys()) set.add(x); else if (a === 'none') set.clear(); else if (a === 'go') this.autoStart(); },
      onClose: () => this.renderSheet(),
    });
  },

  /** L'accéléré des frontières : les mois où quelque chose a bougé défilent sur la carte. who : la puissance mise en avant ('' : toutes). */
  openFilm(who = '') {
    const g = this.g; g.noteTerres(); const D = g.terresDates(); let k = 0, timer = null, own = g.ownersAt(D[0]), vue = null; const images = new Map();   // une image par date, calculée une fois (le glissement de la carte la redemande sans cesse)
    const stop = () => { clearTimeout(timer); timer = null; }, go = (i) => { k = Math.max(0, Math.min(D.length - 1, i)); own = g.ownersAt(D[k]); };
    const tenus = () => { const L = new Set(); for (let i = 2; i < g.terres.d.length; i += 3) if (g.terres.d[i] === who) L.add(g.terres.d[i - 1]); g.terres.base.forEach((o, i) => { if (o === who) L.add(i); }); return [...L].map((i) => g.sites[i]); };
    const date = (t) => `${MONTHS[t % 12]} ${g.startYear + Math.floor(t / 12)}`;
    vue = openCarte(g, {
      title: who ? `L’extension : ${POLITIES[who].short}` : 'L’extension des puissances', hint: () => date(D[k]), nu: true,
      focus: who ? tenus() : g.sites.filter((s) => s.owner && s.kind !== 'mer'),
      strategic: () => {
        let P = images.get(k);
        if (!P) { P = partage({ polities: g.polities, sites: g.sites.map((s, i) => ({ index: i, x: s.x, y: s.y, tier: s.tier, kind: s.kind, owner: own[i] || null })) }, getLandMask()); if (images.size >= 6) images.delete(images.keys().next().value); images.set(k, P); }
        return P;
      },
      nation: who ? (q) => (q === who ? rgb(q) : [168, 156, 130]) : null,
      sel: () => false,
      panel: () => {
        const n = (q) => own.reduce((a, o, i) => a + (o === q && g.sites[i].kind !== 'pont' && g.sites[i].kind !== 'mer' ? 1 : 0), 0);
        const lignes = who ? `<b>${esc(g.polityName(who))}</b> : ${n(who)} lieux` : Object.keys(g.polities).map((q) => [q, n(q)]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([q, v]) => `<span class="film-p"><i style="background:rgb(${rgb(q)})"></i>${esc(POLITIES[q].short)} ${v}</span>`).join(' ');
        return `<p class="small">${lignes}</p><p class="small muted">${D.length > 2 ? `${date(D[0])} → ${date(g.t)}` : 'La mémoire des frontières commence maintenant : revenez après quelques tours.'}</p><div class="btns"><button data-cact="debut">⏮</button><button data-cact="prec">◀</button><button class="primary" data-cact="play">${timer ? '❚❚ Pause' : '▶ Lire'}</button><button data-cact="suiv">▶</button><button data-cact="fin">⏭</button></div>`;
      },
      act: (a) => {
        if (a === 'play') {
          if (timer) return stop(); if (k >= D.length - 1) go(0);
          const pas = Math.max(1, Math.round(D.length / 120));   // un film d'une demi-minute au plus
          const image = () => { if (!document.getElementById('carte')) return stop(); go(k + pas); timer = k >= D.length - 1 ? null : setTimeout(image, 250); vue.redraw(); };   // l'image suivante attend que la précédente soit peinte
          timer = setTimeout(image, 250);
        } else { stop(); go(a === 'debut' ? 0 : a === 'fin' ? D.length - 1 : a === 'prec' ? k - 1 : k + 1); }
      },
      onClose: stop,
    });
  },

  /** Traité de paix : le score de guerre se dépense en lieux, puis en or. */
  openPaix(q, solo = false) {
    const g = this.g, me = g.player; if (!g.atWar(me, q)) return this.toast('Vous n’êtes pas en guerre');
    const ids = new Set(); let gold = true;
    const P0 = g.demandPlan(q, [], g.player, solo), chef = P0.chef, cibles = P0.cibles, autres = cibles.length - 1, name = g.polityName(chef);
    const plan = () => g.demandPlan(chef, [...ids], g.player, P0.seul);
    const theirs = () => g.sites.filter((s) => cibles.includes(s.owner) && s.kind !== 'pont' && s.kind !== 'mer');
    openCarte(g, {
      title: P0.seul ? `${POLITIES[chef].short} quitte la guerre` : `Paix avec ${POLITIES[chef].short}${autres ? ` et ${autres} allié${autres > 1 ? 's' : ''}` : ''}`, hint: () => { const P = plan(); return `Score ${P.gap} · demandé ${P.total} · reste ${P.left}`; },
      focus: theirs(),
      strategic: () => partage({ polities: g.polities, sites: g.sites.map((s) => (ids.has(s.index) ? { index: s.index, x: s.x, y: s.y, tier: s.tier, kind: s.kind, owner: me } : s)) }, getLandMask()),
      owner: (s) => (cibles.includes(s.owner) ? rgb(s.owner) : s.owner === me ? rgb(me) : [112, 102, 84]),
      sel: () => false,
      dots: () => { const P = plan(); return P.sites.map((e) => ({ i: e.i, on: ids.has(e.i), ok: !e.why && e.cost <= P.left, label: String(e.cost) })); },
      tapSite: (i) => {
        if (ids.has(i)) { ids.delete(i); return; }
        const P = plan(), e = P.sites.find((x) => x.i === i), s = g.sites[i];
        if (!e) return this.toast(`${s.name} : pas à eux`);
        if (e.why) return this.toast(`${s.name} : ${e.why}`, 3000);
        if (e.cost > P.left) return this.toast(`${s.name} coûte ${e.cost}, il vous reste ${P.left}`, 3000);
        ids.add(i); this.toast(`${s.name}${e.capital ? ' (leur capitale)' : ''} : ${e.cost} points`);
      },
      panel: () => {
        const P = plan(); if (!P.ready) return `<p class="small neg">${esc(name)} refuse encore de céder. Il faut mener de ${P.seul ? 5 : 10} points au score de guerre (ici ${P.seul ? g.warGap(me, chef) : g.warGroup(chef).gap}), ou qu’il soit épuisé.</p><p class="small muted">Gagnez des batailles et prenez des lieux.</p>`;
        const L = [...ids].map((i) => g.sites[i].name), tombent = cibles.filter((o) => theirs().filter((s) => s.owner === o).every((s) => ids.has(s.index)));
        return `${tombent.map((o) => `<p class="small neg">${esc(g.polityName(o))} disparaîtra.</p>`).join('')}<p class="small">${L.length ? `Vous exigez : <b>${L.map(esc).join(', ')}</b>.` : 'Touchez un point clair pour l’exiger. Le chiffre est son prix.'}</p><p class="small muted">La carte montre vos frontières après le traité, les routes, vos citadelles (rouge) et places fortes (bleu).</p><div class="btns"><button data-cact="gold" class="${gold ? 'on' : ''}">${gold ? '☑' : '☐'} Or pour le reste : ${n0(P.gold)}</button><button class="primary" data-cact="sign">Signer la paix</button></div>`;
      },
      act: (a) => {
        if (a === 'gold') gold = !gold;
        if (a === 'sign') {
          const P = plan(), L = [...ids].map((i) => g.sites[i].name);
          const fin = cibles.filter((o) => theirs().filter((s) => s.owner === o).every((s) => ids.has(s.index)));
          if (!confirm(`${P0.seul ? `Faire sortir ${name} de la guerre ?` : `Signer la paix avec ${cibles.map((o) => g.polityName(o)).join(', ')} ?`}${fin.map((o) => `\n${g.polityName(o)} disparaîtra.`).join('')}\n${L.length ? `Ils cèdent : ${L.join(', ')}.` : 'Aucun lieu cédé.'}${gold && P.gold ? `\nIls paient ${n0(P.gold)} or.` : ''}`)) return;
          const r = g.demand(chef, [...ids], gold, g.player, P0.seul); if (!r.ok) return this.toast(r.reason, 3000);
          $('carte').remove(); this.toast(P0.seul ? `${name} quitte la guerre` : 'La paix est signée'); this.renderSheet(); this.renderer.requestDraw();
        }
      },
    });
  },

  /** Renvoyer des hommes chez eux, après confirmation. */
  demob(ids, quoi) {
    const g = this.g; if (!ids.length) return this.toast('Personne à renvoyer');
    const U = ids.map((id) => g.units.get(id)), men = U.reduce((a, u) => a + u.men, 0), up = g.upkeepOf(ids), ships = U.filter((u) => u.cls === 'ship').length;
    if (!confirm(`Démobiliser ${quoi} ?\n${ships ? `${ships} navire${ships > 1 ? 's' : ''}, ` : ''}${n0(men)} hommes, ${up.toFixed(up < 10 ? 1 : 0).replace('.', ',')} or d’entretien en moins par mois.\nC’est définitif.`)) return;
    const o = g.demobilize(ids); this.toast(`${n0(o.men)} hommes renvoyés`);
    if (this.selForce && !g.forces.has(this.selForce)) { this.selForce = null; if (this.view === 'force') this.view = 'armees'; }
    this.renderSheet(); this.renderer.requestDraw();
  },
  /** Ce qu'on peut renvoyer : une force, la garnison d'un lieu (terre ou navires), ou les mercenaires. */
  demobFrom(d) {
    const g = this.g;
    if (d.merc) return this.demob(g.mercIds(d.f || null), 'les mercenaires');
    if (d.f) { const f = g.forces.get(d.f); return this.demob([...f.units], f.name); }
    const s = g.sites[Number(d.i)], sea = !!d.sea; return this.demob(g.garrisonUnits(s).filter((u) => (u.cls === 'ship') === sea).map((u) => u.id), sea ? `les navires à quai (${s.name})` : `la garnison de ${s.name}`);
  },
};
