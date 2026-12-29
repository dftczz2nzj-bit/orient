// Écrans des groupes d'armées et du retour en garnison.
import { POSTURES } from './engine/marechal.js';
import { CLASS_NAMES } from './data/cultures.js';
import { NAVS } from './data/troops.js';
import { MONTHS } from './engine/util.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pl = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const n0 = (n) => Math.round(n).toLocaleString('fr-FR');
export const RETOURS = { proche: 'Vers les villes les plus proches', agitees: 'Vers les villes les plus mécontentes' };

export function retourHtml(ui) {
  const g = ui.g;
  if (!ui.homeAsk) return '<div class="btns"><button data-act="homeAsk">Toutes les armées en garnison…</button></div>';
  const places = g.sites.some((s) => s.owner === g.player && ((s.rang && s.rang !== 'nu') || s.depot));
  const B = Object.entries(RETOURS).map(([k, n]) => {
    if (places && k === 'proche') n = 'Compléter les quotas, puis au plus près';
    const P = g.gardePlan(k);
    return `<button data-act="homeGo" data-k="${k}" class="${P.go.length ? (places && k === 'proche' ? 'primary' : '') : 'dis'}" ${P.go.length ? '' : 'data-why="Aucune armée à rentrer ou aucune place libre"'}>${n}<br><small>${n0(P.men)} hommes dans ${pl(P.towns, 'ville')}${P.months ? ` · au plus ${P.months} mois` : ' · tout de suite'}${P.over ? ` · ${n0(P.over)} hommes sans place resteront en campagne` : ''}${P.busy ? ` · ${pl(P.busy, 'armée')} en siège non concernée${P.busy > 1 ? 's' : ''}` : ''}</small></button>`;
  });
  return `<div class="card"><div class="row"><b>Rentrer en garnison</b><button class="mini" data-act="homeAsk">Annuler</button></div><div class="btns col ords">${B.join('')}</div></div>`;
}

function groupCard(ui, G) {
  const g = ui.g, x = g.marshalOf(G), armies = g.groupArmies(G), open = ui.gOpen === G.id;
  let b = `<div class="card"><div class="row link" data-act="gOpen" data-g="${G.id}"><span class="grow"><b>${esc(G.name)}</b><small class="muted">${x ? `Maréchal ${esc(x.name)}` : '<span class="neg">sans maréchal</span>'} · ${pl(armies.length, 'armée')} · ${n0(armies.reduce((a, f) => a + g.forceMen(f), 0))} hommes</small></span><span>${open ? '▾' : '›'}</span></div>`;
  if (!open) return b + '</div>';
  const pool = [...(x ? [x] : []), ...g.marshalPool()];
  b += `<div class="row"><span>Maréchal</span><select data-chg="gMar" data-g="${G.id}">${x ? '' : '<option value="">— aucun —</option>'}${pool.map((p) => `<option value="${p.id}" ${x === p ? 'selected' : ''}>${esc(p.name)} (guerre ${Math.round(g.talent(p, 'war'))}${p.force ? ', général en poste' : ''})</option>`).join('')}</select></div>`;
  if (x) b += `<p class="small muted">Il donne les ordres à chaque tour. Ses armées gagnent ${Math.round(g.talent(x, 'war') / 4)} de moral par mois et ${Math.round(g.talent(x, 'war'))} % au combat.</p>`;
  b += `<div class="row"><span>Posture</span><select data-chg="gPose" data-g="${G.id}">${Object.entries(POSTURES).map(([k, P]) => `<option value="${k}" ${G.posture === k ? 'selected' : ''}>${P.name}</option>`).join('')}</select></div><p class="small muted">${POSTURES[G.posture].text}.</p>`;
  const zones = (k, L, empty) => `<details class="eco"><summary><b>${k === 'att' ? 'Attaquer' : 'Défendre'}</b> <small class="muted">${G[k].length ? pl(G[k].length, 'province') : empty}</small></summary>${L.map(([r, n, c]) => `<label class="chk row"><input type="checkbox" data-chg="gZone" data-g="${G.id}" data-k="${k}" data-r="${r}" ${G[k].includes(r) ? 'checked' : ''}><span class="grow">${esc(n)}</span><small class="muted">${pl(c, 'ville')}</small></label>`).join('') || '<p class="muted small">Aucun ennemi pour l’instant.</p>'}</details>`;
  b += `<div class="btns"><button class="primary" data-act="gMap" data-g="${G.id}" data-k="${g.warsOf(g.player).length ? 'att' : 'def'}">Choisir les théâtres sur la carte</button></div>`;
  b += zones('def', g.groupRegions(G, false), 'tout le royaume') + zones('att', g.groupRegions(G, true), 'aucune conquête');
  const mine = [...g.forces.values()].filter((f) => f.owner === g.player && !g.isFleet(f));
  b += `<details class="eco"><summary><b>Armées du groupe</b> <small class="muted">${armies.length} sur ${mine.length}</small></summary>${mine.map((f) => `<label class="chk row"><input type="checkbox" data-chg="gArmy" data-g="${G.id}" data-f="${f.id}" ${f.grp === G.id ? 'checked' : ''}><span class="grow">${esc(f.name)}</span><small class="muted">${n0(g.forceMen(f))} h</small></label>`).join('') || '<p class="muted small">Aucune armée en campagne.</p>'}</details>`;
  if (G.log.length) b += `<h4><small>Ordres donnés</small></h4>${G.log.map((t) => `<p class="small">${esc(t)}</p>`).join('')}`;
  return b + `<div class="btns"><button data-act="gDrop" data-g="${G.id}">Dissoudre le groupe</button></div></div>`;
}

export function groupsHtml(ui) {
  const g = ui.g, L = (g.armyGroups || []).filter((G) => G.owner === g.player);
  const has = [...g.forces.values()].some((f) => f.owner === g.player && !g.isFleet(f));
  if (!L.length && !has) return '';
  const best = g.marshalPool()[0];
  return `<h4>Groupes d’armées</h4>${L.map((G) => groupCard(ui, G)).join('')}<div class="btns"><button data-act="gNew" class="${best ? '' : 'dis'}" ${best ? '' : 'data-why="Personne n’est libre : engagez quelqu’un à la cour"'}>Nommer un maréchal${L.length ? ' pour un autre groupe' : ''}${best ? `<br><small>${esc(best.name)}, guerre ${Math.round(g.talent(best, 'war'))}${L.length ? '' : ' · il prend toutes vos armées'}</small>` : ''}</button></div>`;
}

const TAILLES = [['Petite', 5000], ['Moyenne', 10000], ['Grande', 20000], ['Très grande', 40000]];

/** « Former une armée » : le lieu, puis la taille en un geste. */
export function musterHtml(ui, fixed = null) {
  const g = ui.g, me = g.player;
  if (ui.muster == null || (fixed != null && ui.muster !== fixed)) return `<div class="btns"><button class="primary" data-act="musterOpen" data-i="${fixed ?? ''}">Former une armée${fixed != null ? ' ici' : '…'}</button></div>`;
  const to = ui.muster, s = g.sites[to]; if (!s || s.owner !== me) { ui.muster = null; return musterHtml(ui, fixed); }
  const men = (x) => g.garrisonUnits(x).reduce((a, u) => a + (u.cls === 'ship' ? 0 : u.men), 0);
  let pick = '';
  if (fixed == null) {
    const cap = g.polities[me].capital, L = g.sites.filter((x) => x.owner === me && x.kind !== 'mer' && x.kind !== 'pont' && (x.index === cap || x.index === to || men(x))).sort((a, b) => (b.index === cap) - (a.index === cap) || men(b) - men(a)).slice(0, 60);
    pick = `<div class="row"><span>Rendez-vous</span><select data-chg="musterTo">${L.map((x) => `<option value="${x.index}" ${x.index === to ? 'selected' : ''}>${esc(x.name)}${x.index === cap ? ' ★' : ''}${men(x) ? ` · ${n0(men(x))} h` : ''}</option>`).join('')}</select></div>`;
  }
  const src = g.musterSources(to);   // les trajets ne sont calculés qu'une fois pour toutes les tailles
  const b = (name, n, only) => {
    const P = g.musterPlan(to, n, only, me, src); if (!P.go.length) return '';
    const later = P.total - P.now;
    return `<button data-act="musterGo" data-n="${Number.isFinite(n) ? n : 0}" data-o="${only ? 1 : ''}"><b>${name}</b> · ${n0(P.total)} hommes<br><small>${!later ? 'tout de suite' : `${P.now ? `${n0(P.now)} tout de suite, ` : ''}${n0(later)} en route · complète dans ${P.months} mois`}</small></button>`;
  };
  let list = men(s) ? b('La garnison de la ville', Infinity, true) : '', last = -1;
  for (const [name, n] of TAILLES) { const P = g.musterPlan(to, n, false, me, src); if (P.total === last) break; last = P.total; list += b(P.total < n ? 'Tout ce qui est disponible' : name, n, false); }
  return `<div class="card"><div class="row"><b>Former une armée ${fixed == null ? '' : `à ${esc(s.name)}`}</b><button class="mini" data-act="musterClose">Fermer</button></div>${pick}<div class="btns col ords">${list || '<p class="muted small">Aucune garnison à portée : recrutez d’abord.</p>'}</div><p class="muted small">Les villes voisines gardent chacune une unité ; les villes agitées ne donnent rien.</p></div>`;
}

const unitName = (cls) => NAVS[cls.split(':')[1]]?.name || CLASS_NAMES[cls.split(':')[0]];
const quand = (g, left) => { const d = g.readyDate(left); return `prête en ${MONTHS[d.month]} ${d.year} (${left} mois)`; };

/** Les troupes en formation dans une ville, avec leur échéance. */
export function formingCity(ui, s) {
  const g = ui.g, L = s.queue.map((q, k) => ({ q, k })).filter((e) => e.q.kind === 'recruit');
  if (!L.length) return '';
  return `<h4>En formation <small class="muted">${L.length}</small></h4>${L.map(({ q, k }) => `<div class="row"><span><b>${esc(unitName(q.cls))}</b>${q.cls.startsWith('ship') ? '' : ` · ${n0(q.men)} hommes`}<br><small class="muted">${quand(g, q.left)}</small></span><button class="mini" data-act="cancelQ" data-k="${k}">Annuler</button></div>`).join('')}`;
}

/** Tout ce qui se forme dans le royaume. */
export function formingAll(ui) {
  const g = ui.g, L = g.forming(); if (!L.length) return '';
  const G = new Map(); for (const e of L) { const k = `${e.s.index}|${e.q.cls}|${e.q.left}`, x = G.get(k) || G.set(k, { s: e.s, cls: e.q.cls, left: e.q.left, n: 0, men: 0 }).get(k); x.n++; x.men += e.q.men; }
  return `<details class="eco"><summary><b>En formation</b> <small class="muted">${L.length} unité${L.length > 1 ? 's' : ''}</small></summary>${[...G.values()].map((x) => `<div class="row link" data-act="goGar" data-i="${x.s.index}"><span class="grow"><b>${esc(x.s.name)}</b><small class="muted">${x.n > 1 ? `${x.n} × ` : ''}${esc(unitName(x.cls))}${x.cls.startsWith('ship') ? '' : ` · ${n0(x.men)} hommes`} · ${quand(g, x.left)}</small></span><span>›</span></div>`).join('')}</details>`;
}
