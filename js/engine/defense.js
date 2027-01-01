// Le grand projet de défense : des forts sur les routes des frontières, ceux qui existent renforcés, et des ports capables de se défendre.
import { FORTS, FORT } from './forts.js';
import { project } from '../geo.js';
import { KM } from './util.js';

const kmL = (a, b) => 111 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(a.lat * Math.PI / 180));
export const DEFENSE = { ecart: 45, pareil: 6 };   // km entre deux forts ; en deçà, c'est le même
/** Comment on range un lieu quand on commande ses défenses : par rang, sinon fort, pont ou ville ordinaire. */
export const classeDef = (s) => s.rang || (s.ft ? 'ft' : s.kind === 'pont' ? 'pont' : '');

export const defense = {
  /** Les voisins par qui une route entre chez vous, les plus inquiétants d'abord : [[royaume, routes]]. */
  voisinsRoutes(pid = this.player) {
    const S = this.sites, N = new Map(); for (const s of S) if (s.owner === pid && s.kind !== 'mer') for (const e of this.adj[s.index]) { const o = S[e.to].owner; if (e.kind === 'land' && o && o !== pid) N.set(o, (N.get(o) || 0) + 1); }
    return [...N].sort((a, b) => this.menaceDe(b[0], pid) - this.menaceDe(a[0], pid));
  },
  menaceDe(o, pid = this.player) { const r = this.pair(pid, o); return (r.war ? 6 : 0) - r.rel / 25 + 1.5 * Math.min(2, this.power(o) / Math.max(1, this.power(pid))) - (this.friendly(pid, o) ? 4 : 0); },
  /** Où fermer les routes : juste devant un lieu frontière, sinon juste derrière. [{ lat, lon, t, route, mere, cost, months }]. */
  routesAFermer({ contre = null, t = 'mixte', n = 8 } = {}, pid = this.player) {
    const S = this.sites, R = [], vus = new Set(), deja = [...S.filter((s) => s.ft && s.owner === pid), ...(this.fondations || []).filter((f) => f.ft && f.owner === pid)], n0 = this.fortsDe(pid), out = [];
    for (const s of S) { if (s.owner !== pid || s.kind === 'mer' || s.siege) continue; for (const e of this.adj[s.index]) { const b = S[e.to], o = b.owner; if (e.kind !== 'land' || !o || o === pid || (contre ? o !== contre : this.friendly(pid, o)) || s.ft) continue; const m = this.menaceDe(o, pid) + 0.5 * this.weight(s); R.push({ v: m, a: s, b, T: [0.35, 0.2, 0.5] }); for (const f of this.adj[s.index]) { const k = `${s.index}|${f.to}`; if (f.kind === 'land' && S[f.to].owner === pid && !vus.has(k)) { vus.add(k); R.push({ v: m - 3 + 0.5 * this.weight(S[f.to]), a: s, b: S[f.to], T: [0.5] }); } } } }
    for (const c of R.sort((a, b) => b.v - a.v)) {
      if (out.length >= n) break; for (const x of c.T) {
        const k = t === 'mixte' ? (out.length < Math.ceil(n / 3) ? 'fort' : 'fortin') : t, essai = (q) => this.sansCompter(() => this.fortPlan(c.a.lat + (c.b.lat - c.a.lat) * x, c.a.lon + (c.b.lon - c.a.lon) * x, q, true, pid), pid)[0]; let q = k, P = essai(k); if (!P.ok && k === 'fort' && t === 'mixte') { q = 'fortin'; P = essai(q); } if (!P.ok || [...deja, ...out].some((f) => kmL(f, P) < DEFENSE.ecart)) continue;
        out.push({ lat: P.lat, lon: P.lon, t: q, route: P.route, mere: P.mere, months: P.months, cost: Math.round(FORTS[q].or * (1 + FORT.plus * (n0 + out.length)) / 10) * 10 }); break;
      }
    } return out;
  },
  /** F : { contre: royaume ou null (tous ceux qui ne sont pas vos amis), t: 'mixte' | 'fortin' | 'fort', n: nombre de forts, vieux: niveau des forts déjà bâtis, ports: niveau de défense des ports }. */
  defensePlan({ contre = null, t = 'mixte', n = 8, vieux = 2, ports = 2 } = {}, pid = this.player) {
    const S = this.sites, peut = (s, cat) => { const P = this.canBuild(s.index, cat, this.lvOf(s, cat) + 1, pid); return P.ok || /Or insuffisant|Chantier/.test(P.reason || ''); }, niv = (nom, V, cat, to) => { const L = V.filter((s) => this.lvOf(s, cat) < to && peut(s, cat)).map((s) => [s.index, cat]); return L.length ? { k: 'niv', q: { L, to }, nom, vue: L.map((x) => x[0]) } : null; };
    const W = this.routesAFermer({ contre, t, n }, pid).map((f) => ({ k: 'fort', q: { lat: f.lat, lon: f.lon, t: f.t, colle: true }, nom: `${FORTS[f.t].nom} sur ${f.route}`, vue: [f.mere], pt: project(f.lat, f.lon), mere: f.mere, cost: f.cost, months: f.months }));
    const F = S.filter((s) => s.ft && s.owner === pid && !s.siege), mer = S.filter((s) => s.owner && s.owner !== pid && s.coastal && s.lv.port > 0 && !this.friendly(pid, s.owner)), expo = (s) => mer.reduce((a, x) => Math.min(a, Math.hypot(x.x - s.x, x.y - s.y) * KM), 9999), P = S.filter((s) => s.owner === pid && s.coastal && s.lv.port > 0 && !s.siege).sort((a, b) => b.lv.port - a.lv.port || expo(a) - expo(b) || b.pop - a.pop).slice(0, 14);
    const a = W.filter((w) => w.q.t === 'fort'), b = W.filter((w) => w.q.t === 'fortin'), T = [['Forts sur les grandes routes des frontières', a], ['Fortins sur les autres routes', b], ['Forts et fortins déjà bâtis', vieux ? [niv(`Défenses de niveau ${vieux}`, F, 'def', vieux), niv(`Enceintes de niveau ${Math.max(1, vieux - 1)}`, F.filter((s) => s.lv.def > 0), 'wall', Math.min(3, Math.max(1, vieux - 1)))] : []], ['Défense des ports', ports ? [niv(`Défenses de niveau ${ports}`, P, 'def', ports), ports > 1 ? niv(`Enceintes de niveau ${Math.min(3, ports - 1)}`, P.filter((s) => s.lv.def > 0), 'wall', Math.min(3, ports - 1)) : null] : []]];
    return this.dessein('defense', contre ? `Grande défense face à ${this.polityName(contre)}` : 'Grande défense du royaume', `${W.length ? `${W.length} route${W.length > 1 ? 's' : ''} de frontière fermée${W.length > 1 ? 's' : ''} par un fort` : 'Vos places renforcées'}${P.length && ports ? `, ${P.length} port${P.length > 1 ? 's' : ''} mis en défense` : ''}`, T, pid);
  },
  /** L'état d'un fort de projet. Un emplacement devenu impossible (trop près d'un autre, terre perdue) ne bloque pas le projet. */
  etatFort(w, pid = this.player) {
    const f = (this.fondations || []).find((x) => x.ft && x.owner === pid && kmL(x, w.q) < DEFENSE.pareil); if (f) return { e: 'cours', reste: f.reste, tot: 0 };
    if (this.sites.some((s) => s.ft && Math.abs(s.lat - w.q.lat) < 0.2 && kmL(s, w.q) < DEFENSE.pareil)) return { e: 'fait', tot: 0 };
    const P = this.ouvragePlan('fort', w.q, pid); return P.ok ? { e: 'pret', cost: P.cost, months: P.months, tot: P.cost } : /Trop près|pas chez vous|Trop loin|Aucune route/.test(P.reason || '') ? { e: 'fait', tot: 0 } : { e: 'attend', why: P.reason, cost: w.cost, tot: w.cost };
  },
};
