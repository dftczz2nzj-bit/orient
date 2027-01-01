// Ce que la guerre fait peser : l'entretien des défenses et leur fermeture, les canons qui changent de mains, le butin qu'il faut ramener chez soi.
import { clamp } from './util.js';
import { DEF_COST, WALL_COST, DEF_UP, WALL_UP } from '../data/slots.js';
import { CLASSES } from '../data/troops.js';

/** aise : niveaux de défense tenus sans surcoût (base + par racine du nombre de lieux) ; pas, max : surcoût au-delà ; clos : part d'entretien d'une place fermée ; rouvrir : mois, et part du prix de construction. */
export const DEFENSES = { base: 10, parLieu: 4, pas: 0.5, max: 2, clos: 0.1, rouvrir: 2, prix: 0.15, loin: 3 };
/** tir : brèche d'une batterie par mois ; effet : part du siège qu'une brèche complète épargne ; prise : chance qu'une batterie vaincue change de mains. */
export const CANONS = { tir: 8, effet: 0.85, prise: 0.7 };
/** Le butin ralentit selon son poids par homme, jusqu'à max ; reste : ce qu'on en sauve en le déposant dans une place occupée. */
export const BUTIN = { max: 0.4, reste: 0.5, repris: 0.8 };

export const charroi = {
  // ---------- les défenses ----------
  /** Niveaux qui comptent vraiment : zéro si la place est fermée. */
  defDe(s) { return s.fermee ? 0 : s.lv.def; },
  murDe(s) { return s.fermee ? 0 : s.wall; },
  /** Combien les défenses d'un royaume pèsent : { n, aise, k }. Plus il y en a, plus chacune coûte cher. */
  defPoids(pid = this.player) { return this._dp?.[pid] || { n: 0, aise: DEFENSES.base, k: 1 }; },
  defCompte() {
    const D = this._dp = {}, L = {}; for (const s of this.sites) { const p = s.owner; if (!p) continue; if (s.kind !== 'pont' && !this.cachee(s)) L[p] = (L[p] || 0) + 1; if (!s.fermee) (D[p] ||= { n: 0 }).n += s.lv.def + s.wall; }
    for (const p in D) { const d = D[p]; d.aise = Math.round(DEFENSES.base + DEFENSES.parLieu * Math.sqrt(L[p] || 0)); d.k = d.n <= d.aise ? 1 : Math.min(DEFENSES.max, 1 + DEFENSES.pas * (d.n / d.aise - 1)); } return D;
  },
  defUp(s) { const b = DEF_UP[s.lv.def] + WALL_UP[s.wall]; return b ? b * (s.fermee ? DEFENSES.clos : 1) * (s.owner ? this.defPoids(s.owner).k : 1) : 0; },
  /** Les places fortes loin de tout voisin qui n'est pas un ami, et hors des ports : on peut les fermer sans danger. */
  placesInterieures(pid = this.player) {
    const S = this.sites, D = new Map(), Q = []; for (const s of S) if (s.owner && s.kind !== 'mer' && !this.friendly(pid, s.owner)) { D.set(s.index, 0); Q.push(s.index); }
    for (let k = 0; k < Q.length; k++) { const d = D.get(Q[k]); if (d >= DEFENSES.loin) continue; for (const e of this.adj[Q[k]]) { if (e.kind !== 'land' || D.has(e.to)) continue; const pont = S[e.to].kind === 'pont'; D.set(e.to, d + (pont ? 0.5 : 1)); Q.push(e.to); } }
    return S.filter((s) => s.owner === pid && !s.fermee && s.lv.def + s.wall > 0 && !D.has(s.index) && !(s.coastal && s.lv.port > 0) && !s.siege && !s.rang && this.polities[pid].capital !== s.index).sort((a, b) => this.defUp(b) - this.defUp(a));
  },
  rouvrirPrix(s) { let c = 0; for (let i = 1; i <= s.lv.def; i++) c += DEF_COST[i]; for (let i = 1; i <= s.wall; i++) c += WALL_COST[i]; return Math.round(c * DEFENSES.prix); },
  fermerNon(s, pid = this.player) { return s.owner !== pid ? 'Ce lieu n’est pas à vous' : s.fermee ? 'Déjà fermée' : !(s.lv.def + s.wall) ? 'Aucune défense' : s.siege ? 'Place assiégée' : null; },
  /** Fermer une place : elle ne coûte presque plus rien et ne protège plus. Les murs restent. */
  fermerPlace(i, pid = this.player, calcul = true) { const s = this.sites[i], w = this.fermerNon(s, pid); if (w) return { ok: false, reason: w }; s.fermee = true; s.rouvre = 0; s.queue = s.queue.filter((q) => { if (q.kind !== 'build' || (q.cat !== 'def' && q.cat !== 'wall')) return true; this.polities[pid].gold += Math.round((q.cost || 0) * 0.5); return false; }); if (calcul) { this.recompute(); this.emit(false); } return { ok: true }; },
  rouvrirNon(s, pid = this.player) { return s.owner !== pid ? 'Ce lieu n’est pas à vous' : !s.fermee ? 'Déjà ouverte' : s.rouvre > 0 ? `Réouverture en cours : encore ${s.rouvre} mois` : s.siege ? 'Place assiégée' : this.polities[pid].gold < this.rouvrirPrix(s) ? `Or insuffisant (${this.rouvrirPrix(s)})` : null; },
  rouvrirPlace(i, pid = this.player, calcul = true) { const s = this.sites[i], w = this.rouvrirNon(s, pid); if (w) return { ok: false, reason: w }; this.polities[pid].gold -= this.rouvrirPrix(s); s.rouvre = DEFENSES.rouvrir; if (calcul) { this.recompute(); this.emit(false); } return { ok: true }; },
  /** Chaque mois : les réouvertures avancent ; les autres royaumes ferment ce qui leur coûte trop et rouvrent face à l'ennemi. */
  placesMois(notes = []) {
    for (const s of this.sites) if (s.fermee && s.rouvre > 0 && !s.siege && --s.rouvre <= 0) { s.fermee = false; s.rouvre = 0; if (s.owner === this.player) notes.push({ type: 'build', site: s.index, text: `${s.name} : la place est rouverte` }); }
    Object.keys(this.polities).forEach((pid, n) => {
      const P = this.polities[pid]; if (pid === this.player || !P.alive || (this.t + n) % 3) return; const k = this.defPoids(pid).k;
      if ((P.net || 0) < 0 || k > 1.3) { const I = this.placesInterieures(pid).slice(0, 6), L = I.length || (P.net || 0) >= 0 ? I : this.sites.filter((s) => !this.fermerNon(s, pid) && P.capital !== s.index && !this.neighborsAtWar(pid, s)).sort((a, b) => this.defUp(b) - this.defUp(a)).slice(0, 4); for (const s of L) this.fermerPlace(s.index, pid, false); }
      if (this.warsOf(pid).length) for (const s of this.sites) if (s.owner === pid && s.fermee && !(s.rouvre > 0) && P.gold > 300 + this.rouvrirPrix(s) && (P.net || 0) > this.defUp(s) * 10 && this.neighborsAtWar(pid, s)) this.rouvrirPlace(s.index, pid, false);
    });
  },

  // ---------- les canons ----------
  /** Brèche que les batteries d'une armée ouvrent en un mois. */
  tirMois(f) { const g = this.generalOf(f); return this.forceUnits(f).reduce((a, u) => a + (u.cls === 'art' ? (u.men / CLASSES.art.men) * (1 + 0.03 * u.tech) : 0), 0) * (1 + 0.1 * (g ? g.siege : (this.chiefOf(f)?.siege || 0) * 0.5)) * CANONS.tir; },
  /** Mois qu'une place sans garnison tiendrait : { avec, sans, tir } les canons de cette armée. */
  siegePrevu(f, s) {
    const ap = this.forcePower(f), tir = this.tirMois(f), o = s.siege, b0 = o?.breach || 0, m0 = o?.months || 0, cherche = (t) => { for (let n = 1; n < 60; n++) { s.siege = { breach: b0 + t * n, months: m0 + n, starve: 0 }; if (m0 + n >= this.tientMois(s, ap)) return n; } return 60; }; const r = { avec: cherche(tir), sans: cherche(0), tir }; s.siege = o; return r;
  },
  /** Des batteries changent de maître : à la garnison d'un lieu à lui, sinon dans son armée. Une partie des servants a fui. */
  prendreCanons(U, owner, f = null, s = null) {
    let n = 0; for (const u of U) {
      if (!f && !s) break; if (u.force) { const o = this.forces.get(u.force); if (o) o.units = o.units.filter((x) => x !== u.id); } if (u.site != null) { const x = this.sites[u.site]; x.garrison = x.garrison.filter((k) => k !== u.id); }
      this.units.set(u.id, u); u.owner = owner; u.lentBy = null; u.men = Math.max(20, Math.round(u.men * 0.7)); u.force = null; u.site = null; if (s && s.owner === owner) { u.site = s.index; s.garrison.push(u.id); } else if (f && this.forces.has(f.id)) { u.force = f.id; f.units.push(u.id); } else { this.units.delete(u.id); continue; } n++;
    } return n;
  },

  // ---------- le butin ----------
  /** Terre amie, et pas seulement occupée : on peut y déposer un butin. */
  chezSoi(pid, s) { return !!s && !!s.owner && this.friendly(pid, s.owner) && !this.occupe(s); },
  butinPoids(f) { const B = f.butin; if (!B) return 0; const n = (B.or || 0) + (B.viv || 0) + (B.capt || []).reduce((a, c) => a + c.n, 0); return Math.min(BUTIN.max, n / Math.max(1, this.forceMen(f))); },
  chargerButin(f, { or = 0, viv = 0, capt = [] }, k = 1) { const B = f.butin ||= { or: 0, viv: 0, capt: [] }; B.or += Math.round(or * k); B.viv += Math.round(viv * k); for (const c of capt) { const n = Math.round(c.n * k), x = B.capt.find((y) => y.from === c.from && y.cult === c.cult); if (n > 0) { if (x) x.n += n; else B.capt.push({ ...c, n }); } } },
  encaisser(pid, B, k = 1) { const P = this.polities[pid]; if (!P) return; P.gold += Math.round(B.or * k); P.granary = (P.granary || 0) + Math.round(B.viv * k); for (const c of B.capt || []) this.prendre(pid, c.from, c.cult, Math.round(c.n * k), 1); },
  butinTexte(B) { const n = (B.capt || []).reduce((a, c) => a + c.n, 0), F = (v) => Math.round(v).toLocaleString('fr-FR'); return [B.or ? `${F(B.or)} or` : '', B.viv ? `${F(B.viv)} vivres` : '', n ? `${F(n)} captifs` : ''].filter(Boolean).join(', '); },
  /** Arrivées en terre amie, les armées déposent ce qu'elles ramènent. */
  livrerButins(notes = []) { for (const f of this.forces.values()) if (f.butin && f.at != null && this.chezSoi(f.owner, this.sites[f.at])) { const B = f.butin; f.butin = null; this.encaisser(f.owner, B); if (f.owner === this.player) notes.push({ type: 'gold', site: f.at, force: f.id, text: `${f.name} rapporte son butin à ${this.sites[f.at].name} : ${this.butinTexte(B)}` }); } },
  /** L'armée battue perd son chargement : au vainqueur, ou rendu au maître du lieu. */
  butinPerdu(loseF, winF, maitre = null) { const B = loseF?.butin; if (!B) return; loseF.butin = null; if (winF && this.forces.has(winF.id)) this.chargerButin(winF, B, BUTIN.repris); else if (maitre) this.encaisser(maitre, B, BUTIN.repris); },
  /** Une force disparaît (fusion, garnison) : son butin passe à une armée voisine, ou se dépose sur place. */
  butinSuit(f) { const B = f.butin; if (!B) return; f.butin = null; const s = f.at != null ? this.sites[f.at] : null, o = s && [...this.forces.values()].find((x) => x !== f && x.owner === f.owner && x.at === f.at && x.units.length); if (s && this.chezSoi(f.owner, s)) this.encaisser(f.owner, B); else if (o) this.chargerButin(o, B); else if (s && s.owner === f.owner) this.encaisser(f.owner, B, BUTIN.reste); },
  /** Le lieu ami le plus proche où déposer le butin. */
  butinVers(f) { if (f.at == null) return null; const a = this.sites[f.at], sea = this.isFleet(f); let b = null; for (const s of this.sites.filter((x) => x.kind !== 'pont' && x.kind !== 'mer' && !this.cachee(x) && this.chezSoi(f.owner, x) && (!sea || x.lv.port > 0)).sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y)).slice(0, 5)) { const r = this.route(f.at, s.index, f.owner, sea); if (r && (!b || r.km < b.km)) b = { i: s.index, km: r.km }; } return b?.i ?? null; },
};
