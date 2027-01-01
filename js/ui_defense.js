// Grand projet de défense : face à qui, quels forts, quels ports ; on voit le détail et le prix avant de lancer.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), n0 = (v) => Math.round(v).toLocaleString('fr-FR');
const DF = { contre: null, t: 'mixte', n: 8, vieux: 2, ports: 2, acces: 3, rl: 1 };
export const DEFENSE_UI = {
  dfPlan() { const g = this.g, F = this.df ||= { ...DF }, k = JSON.stringify([F, g.t, g._ov, (g.projets_ || []).length, (g.fondations || []).length]); if (this._df?.k !== k) this._df = { k, p: g.defensePlan(F) }; return this._df.p; },
  defenseHtml() {
    const g = this.g, F = this.df ||= { ...DF }, on = this.dfOn; let b = `${this.murailles()}<div class="btns col"><button data-act="dfTog" class="${on ? 'on' : ''}">🏰 Grand projet de défense<br><small>forts sur les routes des frontières, ports fortifiés</small></button></div>`; if (!on) return b;
    const seg = (k, L) => `<div class="seg">${L.map(([v, t]) => `<button data-act="df" data-k="${k}" data-v="${v}" class="${String(F[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`, N = g.voisinsRoutes(), R = ['Non', 'I', 'II', 'III', 'IV'];
    b += `<div class="card"><label class="row"><span>Face à</span><select data-chg="dfC" style="max-width:65%;font-size:16px"><option value="">Tous, sauf vos amis</option>${N.map(([q, n]) => `<option value="${q}" ${F.contre === q ? 'selected' : ''}>${esc(g.polityName(q))} (${n} route${n > 1 ? 's' : ''})</option>`).join('')}</select></label>`
      + `<p class="small muted">Sur les routes</p>${seg('t', [['mixte', 'Forts et fortins'], ['fortin', 'Fortins'], ['fort', 'Forts']])}<p class="small muted">Combien au plus</p>${seg('n', [[0, 'Aucun'], [4, '4'], [8, '8'], [12, '12'], [20, '20']])}<p class="small muted">Forts déjà bâtis : défense</p>${seg('vieux', [0, 2, 3, 4].map((v) => [v, R[v]]))}<p class="small muted">Ports : défense</p>${seg('ports', [0, 1, 2, 3, 4].map((v) => [v, R[v]]))}<p class="small muted">Routes vers les forts, depuis la ville de levée la plus proche et le fort voisin</p>${seg('acces', [[0, 'Telles quelles'], [2, 'Chemin'], [3, 'Route'], [4, 'Grande route']])}${F.acces ? `<p class="small muted">Relais sur ces routes : vos armées seules en profitent</p>${seg('rl', [0, 1, 2, 3].map((v) => [v, R[v]]))}` : ''}</div>`;
    const p = this.dfPlan(); if (!p) return `${b}<p class="small muted">Rien à faire : vos routes et vos ports sont déjà tenus à ce niveau, ou la technologie manque.</p>`;
    return b + `<p class="small">${esc(p.effet)}.</p>` + p.tr.map((t, k) => { const W = p.L.filter((w) => w.tr === k); return `<div class="row"><span class="grow"><b>${esc(t.nom)}</b>${W.slice(0, 6).map((w) => `<small>${esc(w.nom)}${w.k === 'niv' ? ` : ${w.q.L.slice(0, 4).map(([i]) => esc(g.sites[i].name)).join(', ')}${w.q.L.length > 4 ? ` et ${w.q.L.length - 4} autre${w.q.L.length > 5 ? 's' : ''}` : ''}` : ''}</small>`).join('')}${W.length > 6 ? `<small class="muted">et ${W.length - 6} autre${W.length > 7 ? 's' : ''}</small>` : ''}</span><b>${n0(W.reduce((a, w) => a + w.cost, 0))} or</b></div>`; }).join('') + `<div class="btns"><button class="primary" data-act="dfGo">Lancer · ${n0(p.cost)} or</button></div>`;
  },
};
export const actsDefense = (g) => ({
  dfTog() { this.dfOn = !this.dfOn; this._stay = true; this.renderSheet(); },
  df(d) { const F = this.df ||= { ...DF }; F[d.k] = d.k === 't' ? d.v : Number(d.v); this._stay = true; this.renderSheet(); },
  dfGo() { const p = this.dfPlan(); if (!p) return; this.openFinProjet(p, p.tr.map((_, k) => k), { adopter: () => g.adopterProjet(p, { tr: [] }).p, apres: (x) => { this.dfOn = false; if (x) this.desOn = x.id; } }); },
});
export const chgDefense = () => ({ dfC(d, v) { (this.df ||= { ...DF }).contre = v || null; this.renderSheet(); } });
