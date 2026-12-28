// Écrans des groupes d'armées et du retour en garnison.
import { POSTURES } from './engine/marechal.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pl = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
const n0 = (n) => Math.round(n).toLocaleString('fr-FR');
export const RETOURS = { proche: 'Vers les villes les plus proches', agitees: 'Vers les villes les plus mécontentes' };

export function retourHtml(ui) {
  const g = ui.g;
  if (!ui.homeAsk) return '<div class="btns"><button data-act="homeAsk">Toutes les armées en garnison…</button></div>';
  const B = Object.entries(RETOURS).map(([k, n]) => {
    const P = g.gardePlan(k);
    return `<button data-act="homeGo" data-k="${k}" class="${P.go.length ? '' : 'dis'}" ${P.go.length ? '' : 'data-why="Aucune armée à rentrer ou aucune place libre"'}>${n}<br><small>${n0(P.men)} hommes dans ${pl(P.towns, 'ville')}${P.months ? ` · au plus ${P.months} mois` : ' · tout de suite'}${P.over ? ` · ${n0(P.over)} hommes sans place resteront en campagne` : ''}${P.busy ? ` · ${pl(P.busy, 'armée')} en siège non concernée${P.busy > 1 ? 's' : ''}` : ''}</small></button>`;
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
