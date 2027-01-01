// Le traité de paix et le partage des conquêtes, sur la carte : chaque lieu se touche et montre ses habitants, ses revenus, sa ressource et sa culture.
import { openCarte } from './carte.js';
import { partage } from './frontieres.js';
import { getLandMask } from './territory.js';
import { POLITIES } from './data/polities.js';
import { RESOURCES } from './data/resources.js';
import { CULTURES } from './data/cultures.js';
import { NETS } from './data/reseaux.js';
import { resImg } from './icons.js';
import { flagURL } from './flags.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), $ = (i) => document.getElementById(i), n0 = (v) => Math.round(v).toLocaleString('fr-FR'), pl = (n, m) => `${n} ${m}${n > 1 ? (m.endsWith('u') ? 'x' : 's') : ''}`;
const flag = (q) => `<img class="flag" src="${flagURL(q, POLITIES[q].css)}" alt="">`, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), teinte = (c) => (CULTURES[c]?.color?.[0] === '#' ? hex(CULTURES[c].color) : [150, 140, 120]);
const VUES = { pays: 'Pays', cult: 'Cultures', res: 'Ressources' }, genre = (s) => (s.ft ? (s.lv.def > 1 ? 'Fort' : 'Fortin') : s.car ? 'Carrefour' : s.kind === 'pont' ? 'Pont' : s.kind === 'ville' ? 'Ville' : 'Village');

export const PARTAGE_UI = {
  /** Le bandeau d'un lieu : ce qu'il est, ce qu'il rapporte, et ce qu'on en fait. */
  ficheLieu(i, droite = '', bas = '') {
    const g = this.g, s = g.sites[i], r = s.kind !== 'pont' && s.res && RESOURCES[s.res];
    return `<div class="t-fiche"><div class="row"><span class="grow"><b>${esc(s.name)}</b> <small class="muted">${genre(s)}</small></span>${droite}</div>${s.kind === 'pont' ? '' : `<div class="t-faits"><span><i>Habitants</i>${n0(s.pop)}</span><span><i>Revenus</i>${n0(g.orBrut(s))} or</span><span><i>Ressource</i>${r ? `${resImg(s.res)}${esc(r.name)}` : 'aucune'}</span><span><i>Culture</i><em style="background:rgb(${teinte(s.culture)})"></em>${esc(CULTURES[s.culture]?.short || CULTURES[s.culture]?.name || '')}</span></div>`}${bas}</div>`;
  },
  /** Ce que les deux cartes ont en commun : la vue par pays, par culture ou par ressource. */
  vuesCarte(M, proprio, garde) {
    const g = this.g, lieu = (s) => garde.has(s.index);
    return {
      get strategic() { return M.vue === 'cult' ? null : () => partage({ polities: g.polities, sites: g.sites.map((s) => { const o = proprio(s); return o === s.owner && !s.occ ? s : { index: s.index, x: s.x, y: s.y, tier: s.tier, kind: s.kind, owner: o }; }) }, getLandMask()); },
      owner: (s) => { const c = teinte(s.culture); return lieu(s) ? c : c.map((v) => Math.round(v * 0.35 + 70)); },
      tete: () => `<button data-cact="vue">${VUES[M.vue]}</button>`,
    };
  },
  vueSuivante(M) { const K = Object.keys(VUES); M.vue = K[(K.indexOf(M.vue) + 1) % K.length]; },

  // ---------- dicter la paix ----------
  openPaix(q, solo = false) {
    const g = this.g, me = g.player; if (!g.atWar(me, q)) return this.toast('Vous n’êtes pas en guerre');
    const P0 = g.demandPlan(q, [], me, solo), chef = P0.chef, cibles = P0.cibles, autres = cibles.length - 1, name = g.polityName(chef), ids = new Set(), conds = new Set(), M = { vue: 'pays', page: 'lieux', cur: null, mot: '', or: true };
    let memo = null; const plan = () => (memo ||= g.demandPlan(chef, [...ids], me, P0.seul, [...conds])), suite = () => (memo.suit ||= g.suivent(memo, [...ids])), change = () => { memo = null; };
    const garde = new Set([...P0.sites.map((e) => e.i), ...P0.rendus]), tenus = P0.sites.filter((e) => e.par && !e.pont).length;
    const proprio = (s) => { if (!garde.has(s.index)) return s.owner; if (ids.has(s.index)) return plan().sites.find((e) => e.i === s.index)?.par || me; return s.occ && g.occupe(s) ? s.occ.de : s.owner; };
    const fin = () => cibles.filter((o) => { const T = P0.sites.filter((e) => e.de === o && !e.pont); return T.length && T.every((e) => ids.has(e.i)); });
    const suiteMot = (P) => { const n = ids.size ? (plan(), suite().length) : 0; return [P.rendus.length ? `${pl(P.rendus.filter((i) => g.sites[i].kind !== 'pont').length, 'lieu')} à vous ou à vos alliés vous reviennent.` : '', n ? `${pl(n, 'pont')} ou forts enfermés suivront.` : ''].filter(Boolean).join(' '); };
    const lieux = (P) => {
      const e = P.sites.find((x) => x.i === M.cur);
      const f = e ? this.ficheLieu(e.i, `<b class="t-prix">${e.cost} pt${e.cost > 1 ? 's' : ''}</b>`, `<p class="small muted">${e.par ? `Occupé${e.par === me ? '' : ` par ${esc(POLITIES[e.par].short)}`} : moitié prix. Non choisi, il sera rendu.` : e.capital ? 'Leur capitale.' : ''}${M.mot ? ` <span class="neg">${esc(M.mot)}</span>` : ''}</p>`) : `<p class="small">Touchez un lieu pour l’exiger ou le retirer. Le chiffre est son prix, selon ses habitants et ses revenus.</p>`;
      const s = suiteMot(P); return `${f}${s ? `<p class="small muted">${s}</p>` : ''}<div class="btns">${tenus ? '<button data-cact="occ">Garder nos prises</button>' : ''}<button data-cact="conseil">Conseil</button>${ids.size ? '<button data-cact="vide">Effacer</button>' : ''}</div>`;
    };
    const clauses = (P) => `<div class="t-conds">${P.conds.map((c) => { const on = conds.has(c.c), non = !on && (c.why || (c.cost > P.left ? `Il manque ${c.cost - P.left} points` : '')); return `<button class="t-cond ${on ? 'on' : ''} ${non ? 'dis' : ''}" data-cact="c" data-c="${c.c}"><span>${on ? '☑' : '☐'}</span><span class="grow"><b>${esc(c.nom)}</b><small>${esc(non || c.dit)}</small></span><b>${c.cost}</b></button>`; }).join('')}</div>`;
    openCarte(g, Object.defineProperties({
      title: P0.seul ? `${POLITIES[chef].short} quitte la guerre` : `Paix avec ${POLITIES[chef].short}${autres ? ` et ${pl(autres, 'allié')}` : ''}`,
      hint: () => { const P = plan(); return `Score ${P.gap}/100 · ${P.impose ? 'vous imposez' : `il accepte jusqu’à ${P.peut}`}`; },
      focus: P0.sites.map((e) => g.sites[e.i]), 
      dots: () => { const P = plan(); return P.sites.map((e) => ({ i: e.i, on: ids.has(e.i), ok: !e.why && e.cost <= P.left, cur: e.i === M.cur, label: String(e.cost), img: M.vue === 'res' ? g.sites[e.i].kind !== 'pont' && g.sites[e.i].res : null })); },
      tapSite: (i) => {
        if (!garde.has(i)) return; const P = plan(), e = P.sites.find((x) => x.i === i); M.cur = i; M.mot = ''; M.page = 'lieux'; if (!e) return; if (ids.has(i)) ids.delete(i); else if (e.why) M.mot = `${e.why}.`; else if (e.cost > P.left) M.mot = `Il vous reste ${Math.max(0, P.left)} points.`; else ids.add(i); change();
      },
      panel: () => {
        const P = plan(), b = `<div class="t-barre"><i style="width:${Math.min(100, P.total)}%"></i><u style="left:${P.peut}%"></u></div><div class="row t-tot"><small>Demandé <b class="${P.left < 0 ? 'neg' : ''}">${P.total}</b> sur ${P.peut}</small><small>reste ${Math.max(0, P.left)}</small></div>`;
        const on = `<div class="btns t-onglets"><button data-cact="p" data-v="lieux" class="${M.page === 'lieux' ? 'on' : ''}">Lieux${ids.size ? ` (${ids.size})` : ''}</button><button data-cact="p" data-v="conds" class="${M.page === 'conds' ? 'on' : ''}">Conditions${conds.size ? ` (${conds.size})` : P.conds.some((c) => c.par && !c.why) ? ' !' : ''}</button></div>`;
        const signe = P.ready ? `${fin().map((o) => `<p class="small neg">${esc(g.polityName(o))} disparaîtra.</p>`).join('')}<div class="btns"><button data-cact="gold" class="${M.or ? 'on' : ''}">${M.or ? '☑' : '☐'} ${n0(P.gold)} or pour le reste</button><button class="primary" data-cact="sign">Signer</button></div>` : `<p class="small neg">${esc(name)} refuse encore : menez de ${P.seuil} points (ici ${P.brut}), ou attendez qu’il s’épuise.</p>`;
        return b + on + (M.page === 'lieux' ? lieux(P) : clauses(P)) + signe;
      },
      act: (a, el) => {
        const P = plan();
        if (a === 'vue') this.vueSuivante(M); else if (a === 'p') M.page = el.dataset.v; else if (a === 'gold') M.or = !M.or;
        else if (a === 'vide') { ids.clear(); M.cur = null; change(); }
        else if (a === 'occ') { let x = P.left; for (const e of P.sites.filter((y) => y.par && !y.pont && !ids.has(y.i)).sort((u, v) => u.cost - v.cost)) if (e.cost <= x) { ids.add(e.i); x -= e.cost; } change(); }
        else if (a === 'conseil') { ids.clear(); const K = P.conds.reduce((s, c) => s + (conds.has(c.c) ? c.cost : 0), 0); let x = P.peut - K; for (const i of g.traiteConseil(chef, me, P0.seul)) { const c = P0.sites.find((e) => e.i === i).cost; if (c > x) break; ids.add(i); x -= c; } M.cur = null; change(); }
        else if (a === 'c') { const c = el.dataset.c, K = P.conds.find((x) => x.c === c); if (conds.has(c)) conds.delete(c); else if (K.why) return this.toast(K.why); else if (K.cost > P.left) return this.toast(`Il vous reste ${Math.max(0, P.left)} points`); else { conds.add(c); const ok = g.condsNet([...conds]); if (!ok.includes(c)) conds.delete(c); for (const x of [...conds]) if (!ok.includes(x)) conds.delete(x); if (!conds.has(c)) this.toast('Ne va pas avec une autre condition déjà choisie'); } change(); }
        else if (a === 'sign') {
          const L = [...ids].map((i) => g.sites[i].name), C = P.conds.filter((c) => conds.has(c.c)).map((c) => c.nom), rend = P.sites.filter((e) => e.par && !e.pont && !ids.has(e.i)).length;
          if (!confirm(`${P0.seul ? `Faire sortir ${name} de la guerre ?` : `Signer la paix avec ${cibles.map((o) => g.polityName(o)).join(', ')} ?`}${fin().map((o) => `\n${g.polityName(o)} disparaîtra.`).join('')}\n${L.length ? `Lieux obtenus : ${L.slice(0, 12).join(', ')}${L.length > 12 ? ` et ${L.length - 12} autres` : ''}.` : 'Aucun lieu cédé.'}${rend ? `\n${pl(rend, 'lieu')} occupés seront rendus.` : ''}${C.length ? `\nConditions : ${C.join(', ')}.` : ''}${M.or && P.gold ? `\nIls paient ${n0(P.gold)} or.` : ''}`)) return;
          const r = g.demand(chef, [...ids], M.or, me, P0.seul, [...conds]); if (!r.ok) return this.toast(r.reason, 3000);
          $('carte').remove(); this.toast(P0.seul ? `${name} quitte la guerre` : 'La paix est signée'); this.renderSheet(); this.renderer.requestDraw(); this.partageVoir();
        }
      },
    }, Object.getOwnPropertyDescriptors(this.vuesCarte(M, proprio, garde))));
  },

  // ---------- partager les conquêtes ----------
  /** Ouvre le partage s'il y en a un à faire : inutile sans allié. */
  partageVoir() {
    const g = this.g, B = g.partageDu, me = g.player, S = g.sites; if (!B || B.t !== g.t) return false; if (!B.dus.some((d) => g.polities[d.q]?.alive)) { g.partager(g.partageDepart(B)); this.renderSheet(); return false; }
    const A = g.partageDepart(B), M = { vue: 'pays', cur: null }, L = B.L.filter((x) => S[x.i].kind !== 'pont' && !g.cachee(S[x.i])), de = new Map(L.map((x) => [x.i, x])), recl = B.recl || {}, garde = new Set(de.keys()), a = (i) => (A[i] === 'rendre' ? de.get(i).de : A[i] || me);
    const proprio = (s) => (de.has(s.index) ? a(s.index) : s.owner), choix = (i) => [me, ...B.dus.map((d) => d.q).filter((q) => g.polities[q]?.alive), ...(g.polities[de.get(i).de]?.alive ? ['rendre'] : [])], met = (i, v) => { if (v === me) delete A[i]; else A[i] = v; };
    const humeur = (h) => { const R = L.filter((x) => recl[x.i] === h.q), faute = R.filter((x) => A[x.i] !== h.q), or = g.compenser(B, A, h.q); return `<div class="row t-allie"><span class="grow">${flag(h.q)} <b>${esc(POLITIES[h.q].short)}</b> <b class="${h.rel > 0 ? 'pos' : h.rel < 0 ? 'neg' : 'muted'}">${h.dit}${h.rel ? ` (${h.rel > 0 ? '+' : '−'}${Math.abs(h.rel)})` : ''}</b><small>${faute.length ? `Réclame ${faute.slice(0, 5).map((x) => esc(S[x.i].name)).join(', ')}${faute.length > 5 ? '…' : ''}` : R.length ? 'A reçu ce qu’il réclamait' : or && !h.or ? 'Aucun lieu à sa portée : il demande de l’or' : 'Ne réclame aucun lieu'}${h.or ? ` · ${n0(h.or)} or promis` : ''}</small></span>${h.or ? `<button class="mini on" data-cact="or" data-q="${h.q}">☑ Or</button>` : or ? `<button class="mini" data-cact="or" data-q="${h.q}">${n0(or)} or</button>` : ''}</div>`; };
    openCarte(g, Object.defineProperties({
      title: 'Le partage des conquêtes', hint: () => `${pl(L.length, 'lieu')} · touchez-en un`, focus: L.map((x) => S[x.i]), 
      dots: () => L.map((x) => ({ i: x.i, on: x.i === M.cur, ok: true, cur: x.i === M.cur, label: recl[x.i] && A[x.i] !== recl[x.i] ? '!' : '', img: M.vue === 'res' ? S[x.i].res : null })),
      tapSite: (i) => { if (de.has(i)) M.cur = i; },
      panel: () => {
        const i = M.cur, x = de.get(i), f = x ? this.ficheLieu(i, '', `${recl[i] ? `<p class="small">Réclamé par <b>${esc(POLITIES[recl[i]].short)}</b>${S[i].culture === g.cultOf(recl[i]) ? ', dont c’est la culture' : ''}.</p>` : ''}<div class="btns t-qui">${choix(i).map((v) => `<button data-cact="qui" data-v="${v}" class="${(A[i] || me) === v ? 'on' : ''}">${v === 'rendre' ? 'Rendre' : v === me ? 'Nous' : `${flag(v)} ${esc(POLITIES[v].short)}`}</button>`).join('')}</div>`) : '<p class="small">Ce que personne ne reçoit est à vous. Un « ! » marque un lieu réclamé par un allié.</p>';
        return `${f}${g.humeurAllies(B, A).filter((h) => g.polities[h.q]?.alive).map(humeur).join('')}<div class="btns"><button data-cact="juste">Accorder ce qu’ils réclament</button><button data-cact="tout">Tout garder</button><button class="primary" data-cact="signer">Signer le partage</button></div>`;
      },
      act: (k, el) => {
        if (k === 'vue') this.vueSuivante(M); else if (k === 'qui') met(M.cur, el.dataset.v); else if (k === 'tout') for (const i of Object.keys(A)) delete A[i]; else if (k === 'juste') { for (const i in recl) A[i] = recl[i]; let t = g.polities[me].gold; for (const d of B.dus) { const v = g.compenser(B, A, d.q); if (v && v <= t && g.polities[d.q]?.alive) { A[`$${d.q}`] = v; t -= v; } } }
        else if (k === 'or') { const q = el.dataset.q, c = `$${q}`; if (A[c]) delete A[c]; else { const v = g.compenser(B, A, q); if (v > g.polities[me].gold) return this.toast('Votre trésor n’y suffit pas'); A[c] = v; } }
        else if (k === 'signer') { const r = g.partager(A), f = r?.H.filter((h) => h.rel < 0).length || 0; $('carte').remove(); this.toast(!r ? 'Déjà partagé' : f ? `Partage signé : ${pl(f, 'allié')} mécontent${f > 1 ? 's' : ''}` : 'Partage signé'); this.renderSheet(); this.renderer.requestDraw(); }
      },
      onClose: () => { this.renderSheet(); this.renderer.requestDraw(); },
    }, Object.getOwnPropertyDescriptors(this.vuesCarte(M, proprio, garde))));
    return true;
  },
  /** Les exclusivités en vigueur, pour l'onglet des guerres. */
  exclusHtml() { const g = this.g; return Object.keys(g.exclus || {}).map((q) => [q, g.exclu(q)]).filter(([q, x]) => x && (x.by === g.player || q === g.player)).map(([q, x]) => `<div class="row"><span class="grow">${flag(q)} <b>${esc(NETS[x.k].name)}</b><small>Exclusivité chez ${esc(POLITIES[q].short)} : encore ${x.until - g.t} mois</small></span></div>`).join(''); },
};
export const actsPartage = () => ({ ptOuvrir() { this.partageVoir(); } });
