// Le réseau à l'écran : les conseils à faire un par un, et le plan qui fait monter routes, relais et embarcadères par étapes.
import { AXES } from './engine/reseau.js';
import { ROAD } from './engine/routes.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n0 = (v) => Math.round(v).toLocaleString('fr-FR'), json = (q) => esc(JSON.stringify(q)), ROM = ['', 'I', 'II', 'III'];
const RZ = { quoi: 'axes', region: null, to: 3, rl: 2, qu: 0, acces: true };

export const RESEAU_UI = {
  /** Routes, relais et voies d'eau à améliorer tout de suite, chacun avec son bouton. */
  conseilsHtml() {
    const g = this.g, C = g.conseilsVoies(), S = g.sites, bt = (k, q, c) => this.finBtn(k, q, `${n0(c)} or`);
    let b = '<h4>Ce que conseillent vos ingénieurs</h4>'; if (!C.routes.length && !C.relais.length) b += '<p class="small muted">Vos grands axes sont au mieux pour l’instant.</p>';
    b += C.routes.map(({ r, u, cost }) => `<div class="row"><span class="grow"><b>${esc(`${g.nomLieu(S[r.a])} – ${g.nomLieu(S[r.b])}`.replace(/^./, (c) => c.toUpperCase()))}</b><small>${ROAD[r.l].name} → ${ROAD[r.l + 1].name.toLowerCase()} · ${n0(r.km)} km${u > 1 ? ' · <span class="neg">encombrée</span>' : ''}</small></span>${bt('route', { L: [[r.a, r.b]] }, cost)}</div>`).join('');
    b += C.relais.map((x) => `<div class="row"><span class="grow"><b>Relais ${ROM[x.l]} à ${esc(S[x.i].name)}</b><small>armées et marchands plus rapides · ${x.months} mois</small></span>${bt('lot', { L: [[x.i, 'relais']] }, x.cost)}</div>`).join('');
    const E = this.rzEau?.t === g.t ? this.rzEau.L : null;
    b += E ? (E.map((x) => `<div class="row"><span class="grow"><b>${esc(x.nom)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}<small class="pos">${x.gain >= 0.017 ? `−${Math.max(1, Math.round(x.gain * 30))} jour${Math.round(x.gain * 30) > 1 ? 's' : ''} en moyenne` : 'petit gain'} · ${x.months} mois</small></span>${x.ok ? bt(x.k, x.q, x.cost) : `<button class="mini dis" data-why="${esc(x.why || 'Impossible pour l’instant')}">${n0(x.cost)} or</button>`}</div>`).join('') || '<p class="small muted">Aucun canal ni fleuve ne raccourcirait nettement vos trajets.</p>') : '<div class="btns"><button data-act="rzEau">Chercher aussi des canaux et des fleuves à aménager</button></div>';
    return b;
  },
  rzPlan() { const g = this.g, F = this.rz ||= { ...RZ }, k = JSON.stringify([F, g.t, g._ov, g.roadVer, (g.projets_ || []).length]); if (this._rz?.k !== k) this._rz = { k, p: g.reseauPlan(F) }; return this._rz.p; },
  /** Le plan de montée en gamme : on règle, on voit les étapes et leur prix, on lance. */
  reseauHtml() {
    const g = this.g, F = this.rz ||= { ...RZ }, on = this.rzOn, me = g.player; let b = `<div class="btns col"><button data-act="rzTog" class="${on ? 'on' : ''}">🛣 Faire monter mon réseau en gamme<br><small>routes, relais et embarcadères, étape par étape</small></button></div>`; if (!on) return b;
    const seg = (k, L) => `<div class="seg">${L.map(([v, t]) => `<button data-act="rz" data-k="${k}" data-v="${v}" class="${String(F[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`, P = [...new Set(g.sites.filter((s) => s.owner === me && s.kind === 'ville').map((s) => s.region))].sort((a, x) => g.regions[a].name.localeCompare(g.regions[x].name)), prev = g.prevus().length;
    b += `<div class="card"><label class="row"><span>Où</span><select data-chg="rzR" style="max-width:65%;font-size:16px"><option value="">Tout le royaume</option>${P.map((r) => `<option value="${r}" ${F.region === r ? 'selected' : ''}>${esc(g.regions[r].name)}</option>`).join('')}</select></label>`
      + `<p class="small muted">Quelles routes</p>${seg('quoi', Object.entries(AXES).map(([k, t]) => [k, t.replace('Les ', '').replace(/^./, (c) => c.toUpperCase())]))}<p class="small muted">Jusqu’à quel niveau</p>${seg('to', [0, 1, 2, 3, 4].map((v) => [v, v ? ROAD[v].name : 'Aucun']))}<p class="small muted">Relais</p>${seg('rl', [[0, 'Sans'], [1, 'I'], [2, 'II'], [3, 'III']])}<p class="small muted">Embarcadères</p>${seg('qu', [[0, 'Tels quels'], [2, 'II'], [3, 'III']])}`
      + (prev ? `<label class="chk"><input type="checkbox" data-act="rz" data-k="acces" data-v="" ${F.acces ? 'checked' : ''}> Relier aussi les ${prev} embarcadère${prev > 1 ? 's' : ''} et cité${prev > 1 ? 's' : ''} prévus</label>` : '') + '</div>';
    const p = this.rzPlan(); if (!p) return `${b}<p class="small muted">Rien à faire : ce réseau est déjà à ce niveau, ou la technologie manque encore.</p>`;
    return b + p.tr.map((t, k) => { const W = p.L.filter((w) => w.tr === k); return `<div class="row"><span class="grow"><b>${esc(t.nom)}</b><small>${W.slice(0, 4).map((w) => esc(w.nom)).join(', ')}${W.length > 4 ? '…' : ''}</small></span><b>${n0(W.reduce((a, w) => a + w.cost, 0))} or</b></div>`; }).join('') + `<p class="small muted">Chaque étape attend que la précédente soit finie. Vous réglez le budget au lancement, et vous pouvez arrêter quand vous voulez.</p><div class="btns"><button class="primary" data-act="rzGo">Lancer le plan · ${n0(p.cost)} or</button></div>`;
  },
};
export const actsReseau = (g) => ({
  rzTog() { this.rzOn = !this.rzOn; this.renderSheet(); },
  rz(d) { const F = this.rz ||= { ...RZ }; if (d.k === 'acces') F.acces = !F.acces; else F[d.k] = d.k === 'quoi' ? d.v : Number(d.v); this._stay = true; this.renderSheet(); },
  rzEau() { this.toast('Vos ingénieurs étudient le terrain…', 1500); setTimeout(() => { this.rzEau = { t: g.t, L: g.conseilsEau() }; this._stay = true; this.renderSheet(); }, 50); },
  rzGo() { const p = this.rzPlan(); if (!p) return; this.openFinProjet(p, p.tr.map((_, k) => k), { adopter: () => g.adopterProjet(p, { tr: [] }).p, apres: (x) => { this.rzOn = false; if (x) this.desOn = x.id; } }); },
});
export const chgReseau = () => ({ rzR(d, v) { (this.rz ||= { ...RZ }).region = v === '' ? null : Number(v); this.renderSheet(); } });
