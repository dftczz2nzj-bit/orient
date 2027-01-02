// Illustrations des événements du mois (assets/v2/evenements) : quelle image pour quelle nouvelle. Sans image publiée, rien ne s'affiche.
import { POLITIES } from './data/polities.js';
import { isInde } from './data/intrigues.js';
const EH = new Set(); if (typeof fetch === 'function') fetch('assets/v2/evenements/manifest.json').then((r) => (r.ok ? r.json() : [])).then((a) => a.forEach((k) => EH.add(k))).catch(() => {});
const FAM = { ar: 'ar', pe: 'pe', hi: 'hi', sk: 'hi', no: 'no', zh: 'zh', ko: 'zh', ja: 'ja', bu: 'se', ma: 'se', af: 'af', eu: 'eu' };
/** Neuf familles d'images ; les royaumes indo-persans prennent celle de la Perse. */
export const famOf = (pid, culture) => (pid && isInde(pid) ? 'pe' : FAM[culture || POLITIES[pid]?.culture] || 'pe');
// du plus au moins important ; vrai en 3e : l'image change selon la culture
const RULES = [
  [/^Émeute à/, 'emeute'], [/^Exode :/, 'exode'], [/change de visage/, 'visage'], [/^Un quartier naît/, 'quartier'], [/familles accablées|trouvent asile à/, 'exode'],
  [/Panipat/, 'h_panipat'], [/Nurhaci/, 'h_nurhaci'], [/^Pékin tombe/, 'h_pekin'], [/Syrie mamelouke/, 'h_syrie'], [/^Le Caire tombe/, 'h_caire'],
  [/a disparu$/, 'fin'], [/, capitale de .* tombe/, 'capitale'], [/déclare la guerre/, 'guerre', 1], [/^Paix entre/, 'paix', 1], [/révolté|soulevé à l’appel/, 'revolte', 1],
  [/meurt à|empoisonné|laisse un héritage/, 'deuil', 1], [/empoisonne /, 'poison'], [/versent .* pour sa guerre|vous offrent .* pour lui faire|réunissent des fonds/, 'bourse'],
  [/démasqu|en plein complot|exécuté/, 'demasque'], [/prise par|cède \d+ lieux/, 'prise', 1], [/mutinée|dispersée faute|solde impayée/, 'mutinerie'], [/^Siège de/, 'siege', 1],
  [/grande campagne/, 'campagne'], [/paie le chauth|sous la protection|tribut secret à/, 'tribut'], [/^La flotte de .* revient/, 'presents'], [/expulsés :|trouvent refuge|quittent /, 'exil'],
  [/[Cc]orsaire|^Prise en mer|^Descente de/, 'corsaires'], [/fermé par la neige/, 'neige'], [/la mousson n’est pas venue|la sécheresse brûle/, 'disette'], [/^Vos greniers s’ouvrent/, 'greniers'], [/n’est plus ravitaillée/, 'convois'], [/manque de vivres/, 'vivres'], [/métropole/, 'renforts'], [/^Route .*(perdue|coupée)/, 'route'], [/s’installent à/, 'marchands'], [/: technologie niveau/, 'savoir'],
  [/^Congrès de paix chez .* signent/, 'congres'], [/congrès de paix se sépare/, 'rupture'], [/^Razzia|razzia/, 'razzia'], [/[Pp]risonniers? .*(libér|rentr|rachet)|relâche .* des vôtres/, 'liberes'], [/[Mm]ilice/, 'milice'], [/cesse toute affaire|ferment boutique/, 'greve'],
  [/^L’expédition rentre/, 'expedition'], [/^Expédition vers .* étape/, 'etape'], [/^Vos éclaireurs reviennent/, 'eclaireurs'], [/ est achevé : \d+ ouvrages/, 'ouvrage'], [/maison mère .*s’installe|installe sa maison mère/, 'maison'], [/^Concession terminée/, 'concession'],
  [/^(Canal|Aménagement|Isthme).* est ouvert$/, 'canal'], [/vos barges et vos marchands y chargent/, 'quai'], [/: l’eau (arrive|coule)/, 'eau'], [/^La route .* est ouverte|^Une route est née/, 'chemin'],
  [/on a trouvé .* gisement|: on a trouvé/, 'filon'], [/filon est épuisé/, 'epuise'], [/la mine est ouverte/, 'mine'], [/l’installation a échoué|colonie militaire est abandonnée/, 'abandon'], [/est devenu une ville|^La ville de .* est fondée/, 'bourg'], [/nouveau village se fonde|premiers champs sont cultivés/, 'village'], [/premières récoltes|récoltes \+/, 'recolte'],
];
export const EVENT_KEYS = [...new Set(RULES.map((r) => r[1])), 'victoire', 'defaite', 'naval'];
/** [clé de l'image, rang] d'une nouvelle, ou null. */
export function evOf(n, g) {
  if (n.ev) return [n.ev, 0]; const s = n.site != null ? g.sites[n.site] : null, cul = (k) => `${k}_${s && ['prise', 'siege', 'revolte'].includes(k) ? famOf(s.owner && POLITIES[s.owner]?.culture === s.culture ? s.owner : null, s.culture) : famOf(n.p?.[0] || g.player)}`;
  if (/la milice (tient bon|est débordée)/.test(n.text)) return ['milice', 9]; if (n.won !== undefined) return [n.sea ? 'naval' : `${n.won ? 'victoire' : 'defaite'}_${famOf(g.player)}`, 8]; const i = RULES.findIndex(([re]) => re.test(n.text)); if (i < 0) return null;
  if (/^Marj|Empire ottoman déclare la guerre à Sultanat mamelouk/.test(n.text) && g.date.year < 1518) return ['h_marj', 1]; return [RULES[i][2] ? cul(RULES[i][1]) : RULES[i][1], i];
}
/** Image d'une nouvelle ; les puissances européennes ont parfois leur propre version. */
export const evUrl = (k, pid = null) => { const e = pid && famOf(pid) === 'eu' && EH.has(`e_${k}_eu_1`) ? `${k}_eu` : k; return EH.has(`e_${e}_1`) ? `assets/v2/evenements/e_${e}_1.webp` : ''; };
/** Les nouvelles illustrées du mois, une par image, cinq au plus. */
export function evPick(notes, g) {
  const seen = new Set(), L = []; for (const n of notes) { const e = evOf(n, g), u = e && evUrl(e[0], g.player); if (u && !seen.has(u)) { seen.add(u); L.push([e[1], u, n]); } } return L.sort((a, b) => a[0] - b[0]).slice(0, 5);
}
