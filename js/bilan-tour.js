// Le bilan de début de tour : ce qui touche le joueur d'abord, le reste du monde ensuite.
export const RUBRIQUES = {
  'Guerre et armées': ['battle', 'siege', 'capture', 'revolt', 'move', 'supply', 'enemy'],
  Diplomatie: ['diplo'],
  'Mon royaume': [],   // les lieux perdus, puis tout le reste
};
export const RUBRIQUE_TYPES = new Set(Object.values(RUBRIQUES).flat());

/** Les nouvelles d'une rubrique. Un lieu qu'on perd va dans « Mon royaume », en tête. */
export function rubrique(notes, types, g) {
  const perdu = (n) => n.lost === g.player;
  if (types.length) return notes.filter((n) => !perdu(n) && types.includes(n.type));
  return [...notes.filter(perdu), ...notes.filter((n) => !perdu(n) && !RUBRIQUE_TYPES.has(n.type))];
}

/** Une nouvelle concerne le joueur : il en est partie, elle se passe chez lui, elle parle de ses forces ou le nomme. */
export function concerns(n, g) {
  const me = g.player;
  if (n.lost === me || n.p?.includes(me)) return true;
  if (n.force && g.forces.get(n.force)?.owner === me) return true;
  if (n.person && g.gen.get(n.person)?.owner === me) return true;
  if (n.site != null && g.sites[n.site]?.owner === me) return true;
  if (n.text?.includes(g.polityName(me))) return true;
  return !n.p && n.site == null;
}

/** Les sièges du moment (l'état, pas les nouvelles) : ceux que je mène et mes places assiégées. */
export function sieges(g) {
  const me = g.player, A = new Map(), D = new Map();
  for (const f of g.forces.values()) {
    if (f.mode !== 'siege' || f.at == null) continue; const s = g.sites[f.at];
    const M = f.owner === me ? A : s.owner === me ? D : null; if (!M) continue;
    const e = M.get(s.index) || M.set(s.index, { s, mois: s.siege?.months || 0, qui: new Set() }).get(s.index); e.qui.add(f.owner === me ? s.owner : f.owner);
  }
  const trie = (M) => [...M.values()].sort((a, b) => b.mois - a.mois);
  return { miens: trie(A), chezMoi: trie(D) };
}
/** Mes batailles, une ligne par lieu, adversaire et issue ; les défaites d'abord. */
export function batailles(notes) {
  const M = new Map(); let gagnees = 0, perdues = 0;
  for (const n of notes) {
    if (!n.bt) continue; if (n.won) gagnees++; else perdues++;
    const k = `${n.bt.lieu}|${n.bt.contre}|${n.won}`, e = M.get(k) || M.set(k, { lieu: n.bt.lieu, contre: n.bt.contre, won: n.won, site: n.site, n: 0, moi: 0, eux: 0 }).get(k);
    e.n++; e.moi += n.bt.moi; e.eux += n.bt.eux;
  }
  return { gagnees, perdues, L: [...M.values()].sort((a, b) => a.won - b.won || b.n - a.n) };
}
/** Ce que j'ai pris et ce que j'ai perdu ce tour. */
export function territoires(notes, g) {
  const me = g.player, pris = [], perdus = [];
  for (const n of notes) {
    if (n.lost === me) perdus.push(n); else if (n.type === 'capture' && n.p?.[0] === me) pris.push(n);
  }
  return { pris, perdus };
}
/** Recrues et chantiers regroupés par sorte : combien, et où. */
export function groupes(notes, cle) {
  const M = new Map();
  for (const n of notes) {
    if (n[cle] == null) continue;
    const e = M.get(n[cle]) || M.set(n[cle], { nom: n[cle], n: 0, men: 0, lieux: new Map() }).get(n[cle]);
    e.n++; e.men += n.men || 0; e.lieux.set(n.site, (e.lieux.get(n.site) || 0) + 1);
  }
  return [...M.values()].sort((a, b) => b.n - a.n);
}
const SORTES = { move: 'Mouvements d’armées', supply: 'Ravitaillement', enemy: 'Ennemis en approche', battle: 'Combats et incidents', siege: 'Assauts et dégâts', capture: 'Conquêtes', revolt: 'Révoltes', diplo: 'Messages des cours', gov: 'Cour et provinces', gold: 'Or et commerce', tech: 'Technologie', build: 'Travaux', recruit: 'Troupes' };
// ce qu'on ne replie jamais : la guerre, la paix, les morts, la chute d'un pays ou d'une capitale
const GRAVE = /guerre|\bpaix\b|meurt|a disparu|capitale/i;
/** Les nouvelles d'une rubrique rangées par sorte : les graves une à une, puis les paquets (trois ou plus se replient). */
export function parSorte(notes) {
  const seules = [], M = new Map();
  for (const n of notes) {
    if (GRAVE.test(n.text || '')) { seules.push(n); continue; }
    const t = SORTES[n.type] || 'Divers'; (M.get(t) || M.set(t, []).get(t)).push(n);
  }
  const paquets = [];
  for (const [titre, L] of M) if (L.length < 3) seules.push(...L); else paquets.push({ titre, L });
  return { seules, paquets };
}
/** Les nouvelles déjà dites par les cartes ci-dessus. */
export const resumee = (n, g) => n.unite != null || n.fait != null || !!n.bt || !!n.sg || n.lost === g.player || (n.type === 'capture' && n.p?.[0] === g.player);
