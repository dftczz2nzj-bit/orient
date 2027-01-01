// Chaque nouvelle mène à son objet : la ville, l'armée, la personne, le royaume ou la page qui permet de s'en occuper.
import { concerns } from './bilan-tour.js';

export const JOURNAL = { mois: 12, max: 200 };
const PAGE = { gold: 'tresor', tech: 'techno', build: 'encours', recruit: 'forces', move: 'forces', supply: 'forces', battle: 'forces', siege: 'guerres', capture: 'guerres', enemy: 'forces', gov: 'gens', diplo: 'royaumes', revolt: 'lieux', unrest: 'lieux' };
const dit = (text, nom) => { const i = nom && nom.length > 3 ? text.indexOf(nom) : -1; return i >= 0 && !/[\p{L}]/u.test(text[i + nom.length] || ' ') && !/[\p{L}]/u.test(text[i - 1] || ' '); };
const plusLong = (L, text, nom) => { let b = null; for (const x of L) { const n = nom(x); if (dit(text, n) && (!b || n.length > nom(b).length)) b = x; } return b; };

/** { a : geste, d : ses données } */
export function cibleNote(n, g) {
  const me = g.player, text = n.text || '', lieu = (i) => ({ a: 'goSite', d: { i } }), autre = (L) => L?.find((q) => q && q !== me && g.polities[q]?.alive);
  if (n.rv != null && g.voies?.[n.rv]) return { a: 'voieMap', d: { id: n.rv } }; if (n.rt) return { a: 'sumGo', d: { r: `${n.rt.o}|${n.rt.a}|${n.rt.b}`, i: n.site ?? '' } };
  if (n.force && g.forces.get(n.force)?.owner === me) return { a: 'openForce', d: { f: n.force } }; if (n.person && g.gen.get(n.person)) return { a: 'openPerson', d: { g: n.person } };
  if (n.hist) return n.site != null && g.sites[n.site]?.owner === me ? lieu(n.site) : { a: 'tab', d: { t: 'chronique' } };
  if (/éclaireurs/.test(text) && n.type === 'build') return { a: 'tab', d: { t: 'fonder' } }; if (n.type === 'diplo' && autre(n.p)) return { a: 'diploWith', d: { p: autre(n.p) } };
  const vu = (s) => s && (s.owner === me || g.isKnown?.(s.index)) && !g.cachee?.(s); if (n.site != null && vu(g.sites[n.site])) return lieu(n.site);
  // rien d'attaché : on cherche de qui ou de quoi parle la phrase
  const f = plusLong([...g.forces.values()].filter((x) => x.owner === me), text, (x) => x.name); if (f) return { a: 'openForce', d: { f: f.id } }; const x = plusLong([...g.gen.values()].filter((q) => q.owner === me), text, (q) => q.name); if (x) return { a: 'openPerson', d: { g: x.id } };
  const s = plusLong(g.sites.filter((q) => q.kind !== 'mer' && vu(q)), text, (q) => q.name); if (s) return lieu(s.index); const q = plusLong(Object.keys(g.polities).filter((k) => k !== me && g.polities[k].alive), text, (k) => g.polityName(k)); if (q || autre(n.p)) return { a: 'diploWith', d: { p: q || autre(n.p) } };
  return { a: 'tab', d: { t: PAGE[n.type] || 'apercu' } };
}
/** L'objet existe-t-il encore ? */
export const cibleVive = (c, g) => (c.a === 'openForce' ? g.forces.has(c.d.f) : c.a === 'openPerson' ? !!g.gen.get(c.d.g) : c.a === 'diploWith' ? !!g.polities[c.d.p]?.alive : c.a === 'voieMap' ? !!g.voies?.[c.d.id] : true);
/** Garde sous la cloche les nouvelles du mois qui regardent le joueur. */
export function noterMois(g, notes) {
  const J = (g.journal ||= []); for (const n of notes) { if (!concerns(n, g) && n.hist !== 2) continue; const c = cibleNote(n, g); J.push({ n: (g.journalN = (g.journalN || 0) + 1), t: g.t, k: n.type, x: n.text, a: c.a, d: c.d }); n.jn = g.journalN; }
  g.journal = J.filter((e) => g.t - e.t < JOURNAL.mois).slice(-JOURNAL.max);
}
