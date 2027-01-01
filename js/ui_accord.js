// Accorder les postes aux peuples : on voit les changements et leur effet avant de valider.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sg = (v) => { const x = Math.round(v * 10) / 10; return `<span class="${x > 0 ? 'pos' : x < 0 ? 'neg' : 'muted'}">${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(x).toLocaleString('fr-FR')}</span>`; };
export const ACCORD_UI = {
  accordHtml() {
    const g = this.g, on = this.acOn; let b = `<div class="btns col"><button data-act="acTog" class="${on ? 'on' : ''}">Accorder gouverneurs et généraux aux peuples<br><small>chacun là où sa culture apaise le plus</small></button></div>`; if (!on) return b;
    const k = `${g.t}|${g._ov}|${g.courtOf(g.player).map((x) => `${x.id}${x.region ?? ''}${x.force ?? ''}`).join()}`; if (this._ac?.k !== k) { const G = g.planGouverneurs(); this._ac = { k, G, W: g.planGeneraux(g.player, new Set(G.mouv.map((m) => m.x).filter(Boolean))) }; }
    const { G, W } = this._ac, nom = (id) => esc(g.gen.get(id)?.name || ''), cu = (id) => { const x = g.gen.get(id); return x ? esc(g.cultName(g.cultOfPerson(x))) : ''; }, qui = (m) => (m.x ? `${nom(m.x)} <span class="muted">(${cu(m.x)})</span>${m.old ? ` remplace ${nom(m.old)}` : ''}` : `${nom(m.old)} prend un autre poste`), suite = (L, n) => (L.length > n ? `<p class="small muted">et ${L.length - n} autre${L.length - n > 1 ? 's' : ''}</p>` : '');
    b += '<div class="card">'; if (!G.mouv.length && !W.mouv.length) b += '<p>Vos gens sont déjà aux meilleures places.</p>';
    if (G.mouv.length) { const L = [...G.mouv].sort((a, c) => c.dc - a.dc); b += `<h4>Gouverneurs · ${G.mouv.length}</h4><p class="small">Contentement visé, en moyenne : ${Math.round(G.avant)} → <b>${Math.round(G.apres)}</b>${Math.abs(G.or) >= 1 ? ` · ${sg(Math.round(G.or))} or par mois` : ''}</p>` + L.slice(0, 8).map((m) => `<div class="row"><span class="grow"><b>${esc(g.regions[m.r].name)}</b><small>${qui(m)}</small></span>${sg(m.dc)}</div>`).join('') + suite(L, 8); }
    if (W.mouv.length) { const L = [...W.mouv].sort((a, c) => c.dm - a.dm); b += `<h4>Généraux · ${W.mouv.length}</h4><p class="small muted">Moral gagné ou perdu chaque mois par l’armée</p>` + L.slice(0, 6).map((m) => `<div class="row"><span class="grow"><b>${esc(g.forces.get(m.f)?.name)}</b><small>${qui(m)}</small></span>${sg(m.dm)}</div>`).join('') + suite(L, 6); }
    if (G.mouv.length || W.mouv.length) b += `<div class="btns">${G.mouv.length && W.mouv.length ? '<button class="primary" data-act="acGo" data-k="tout">Tout appliquer</button>' : ''}${G.mouv.length ? `<button class="${W.mouv.length ? '' : 'primary'}" data-act="acGo" data-k="gov">Gouverneurs${W.mouv.length ? ' seulement' : ' : appliquer'}</button>` : ''}${W.mouv.length ? `<button class="${G.mouv.length ? '' : 'primary'}" data-act="acGo" data-k="gen">Généraux${G.mouv.length ? ' seulement' : ' : appliquer'}</button>` : ''}</div>`;
    if (G.engager.length) b += `<h4>À engager</h4><p class="small muted">Ils partagent la culture des habitants et feraient mieux que votre cour.</p>` + G.engager.map((m) => `<div class="row"><span class="grow"><b>${nom(m.x)}</b><small>${cu(m.x)} · pour ${esc(g.regions[m.r].name)} · contentement ${sg(m.dc)}</small></span><button class="mini" data-act="govHire" data-r="${m.r}" data-id="${m.x}">${m.cost} or</button></div>`).join('');
    return `${b}</div>`;
  },
};
export const actsAccord = (g) => ({
  acTog() { this.acOn = !this.acOn; this._stay = true; this.renderSheet(); },
  acGo(d) { const n = g.accorderPostes(d.k), L = [n.gov ? `${n.gov} changement${n.gov > 1 ? 's' : ''} de gouverneur` : '', n.gen ? `${n.gen} de général` : ''].filter(Boolean); this._ac = null; this.toast(L.join(' · ') || 'Rien à changer'); this._stay = true; this.renderSheet(); },
});
