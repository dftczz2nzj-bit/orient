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
