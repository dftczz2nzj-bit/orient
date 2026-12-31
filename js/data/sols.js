// Les sols et les besoins : fertilité par région, cultures possibles, lieux célèbres déjà exploités au départ, familles de produits que les habitants réclament.
export const FERT = [
  { nom: 'Pauvre', k: 0.6, max: 2 }, { nom: 'Moyen', k: 0.85, max: 3 }, { nom: 'Bon', k: 1.1, max: 4 }, { nom: 'Très bon', k: 1.4, max: 5 },
];
/** Étapes de l'agriculture, puis de la mine : le niveau de l'exploitation. */
export const ETAPES = {
  sol: ['Terres vierges', 'Premiers champs', 'Terres défrichées', 'Champs irrigués', 'Grands domaines', 'Agriculture savante'],
  mine: ['Gisement', 'Fouilles', 'Galeries', 'Mine profonde', 'Grande mine', 'Mine à machines'],
  bois: ['Forêt', 'Premières coupes', 'Coupes réglées', 'Grand chantier', 'Forêt aménagée', 'Forêt savante'],
};
/** Terres que l'histoire connaît pour leur richesse ou leur ingratitude. */
export const TERROIR = {
  'Égypte': 25, Bengale: 25, Java: 22, Pendjab: 12, Hindoustan: 15, Sichuan: 18, 'Chine du Sud': 15, 'Chine du Nord': 8, Siam: 12, Tonkin: 15, Annam: 8, Cambodge: 10, Birmanie: 10, 'Mésopotamie': 12,
  Carnatic: 6, Malwa: 8, Gujarat: 4, Deccan: 2, Ceylan: 5, Malabar: 6, Japon: 5, Abyssinie: 5, 'Yémen': 10, Transoxiane: 5, 'Bornéo': -12, 'Nouvelle-Guinée': -12, Malaisie: -6, 'Sibérie': -20, Mongolie: -12, Gobi: -15, Tibet: -10, Arabie: -8,
};
/** Exploitations rurales attestées par l'histoire : elles travaillent déjà au début de la partie. */
export const CELEBRES = new Set(('mannar negombo ratnapura wayanad kasaragod trichur alleppey kottayam idukki cumbum chikmagalur paithan mandsaur hajipur chapra purnia goalpara panna pampore panjshir iwami sado perlieres_de_bahrein '
  + 'mines_de_cuivre_de_yunnan mines_d_argent_d_iwami mines_d_or_de_sado plantations_d_ambon plantations_de_ternate plantations_de_banten plantations_de_borneo plantations_de_muriers_de_huzhou forets_de_santal_de_timor forets_de_camphre_de_borneo').split(' '));
/** Part des terres rurales déjà mises en valeur selon l'époque où commence la partie. */
export const DEJA = [0, 0, 0.1, 0.22, 0.38, 0.55];

/** Cultures d'exportation : condition sur le climat (T moyenne, ar aridité, lat, lon), puis attrait. */
export const CULTURES_SOL = [
  ['canne', (c) => c.T > 22 && c.ar < 0.5, 4], ['coton', (c) => c.T > 14 && c.ar < 0.85 && c.lat < 43, 5], ['indigo', (c) => c.T > 22 && c.ar < 0.7, 4], ['poivre', (c) => c.T > 24 && c.ar < 0.2 && Math.abs(c.lat) < 14 && c.lon > 72, 4],
  ['tabac', (c) => c.T > 12 && c.ar < 0.6 && c.an >= 1600, 3], ['soie', (c) => c.T > 11 && c.T < 21 && c.ar < 0.6 && c.lat > 25, 3], ['the', (c) => c.T > 12 && c.T < 22 && c.ar < 0.2 && c.lon > (c.an >= 1830 ? 76 : 98) && c.lat > 5, 3],
  ['cafe', (c) => c.T > 17 && c.T < 27 && c.alt >= 3 && Math.abs(c.lat) < 17 && (c.lon < 52 || c.an >= 1700), 3], ['opium', (c) => c.T > 12 && c.T < 27 && c.ar < 0.5 && c.lat > 20 && c.lat < 41 && c.lon < 92, 2], ['chevaux', (c) => c.T < 14 && c.lat > 28 && c.lon < 125, 4], ['laine', (c) => c.T < 17 && c.lat > 24, 5], ['dattes', (c) => c.T > 20 && c.ar > 0.5 && c.lat > 12, 6],
];
/** Ce que l'on peut trouver sous terre, par région. Le premier est le plus probable. */
const G = { japon: ['cuivre', 'argent', 'soufre', 'fer'], chine: ['fer', 'cuivre', 'zinc', 'sel'], yunnan: ['cuivre', 'zinc', 'argent', 'etain'], inde: ['fer', 'sel', 'cuivre', 'salpetre'], asie: ['cuivre', 'or', 'sel', 'fer'], ouest: ['fer', 'cuivre', 'soufre', 'argent'], malais: ['etain', 'or', 'fer', 'soufre'], afrique: ['or', 'sel', 'fer', 'cuivre'], siberie: ['fer', 'argent', 'cuivre', 'or'], perse: ['cuivre', 'fer', 'soufre', 'sel'] };
export const GISEMENTS = (lat, lon) => (lon > 126 && lat > 30 ? G.japon : lat > 48 ? G.siberie : lat < 8 && lon > 94 ? G.malais : lon < 46 && lat < 24 ? G.afrique : lon < 48 && lat >= 24 ? G.ouest : lon < 66 ? G.perse : lon < 97 && lat < 34 ? G.inde : lon < 106 && lat < 32 ? G.yunnan : lon < 104 ? G.asie : G.chine);
/** Ces produits ne s'épuisent pas. */
export const SANS_FIN = new Set(['sel', 'salpetre']);

/** Ce que chaque milieu consomme par mois, pour mille habitants : misérable, modeste, aisé, opulent. */
export const BESOINS = {
  sel: { nom: 'Sel', d: [0.15, 0.2, 0.25, 0.25], base: 0.7 },
  bois: { nom: 'Bois', d: [0.12, 0.18, 0.25, 0.35], base: 0.7 },
  etoffes: { nom: 'Étoffes', d: [0.1, 0.35, 0.5, 0.7], base: 0.45 },
  outils: { nom: 'Métaux et outils', d: [0.05, 0.15, 0.25, 0.35], base: 0.4 },
  douceurs: { nom: 'Sucre, thé, café', d: [0, 0.12, 0.35, 0.6], base: 0.15 },
  epices: { nom: 'Épices', d: [0, 0.1, 0.3, 0.5], base: 0.1 },
  luxe: { nom: 'Soie et objets précieux', d: [0, 0.03, 0.2, 0.7], base: 0.1 },
  parfums: { nom: 'Encens et parfums', d: [0, 0.03, 0.12, 0.3], base: 0.1 },
  guerre: { nom: 'Poudre et chevaux', d: [0, 0, 0, 0], base: 0 },
};
const F = {
  sel: 'sel', bois: 'teck caoutchouc petrole', etoffes: 'coton laine indigo fourrures', outils: 'fer cuivre etain zinc wootz', douceurs: 'canne the cafe tabac opium trepang ginseng', epices: 'poivre cardamome cannelle safran girofle muscade',
  luxe: 'soie porcelaine laque papier perles diamants rubis jade lapis turquoise ivoire argent or', parfums: 'santal encens benjoin camphre bois_aigle musc', guerre: 'salpetre soufre chevaux elephants',
};
export const FAMILLE = Object.fromEntries(Object.entries(F).flatMap(([f, l]) => [...l.split(' '), `fab_${f}`].map((r) => [r, f])));
/** Part perdue par mois de voyage : ce qui se gâte, ce qui se vole. */
export const PERTE = { sel: 0.02, bois: 0.02, etoffes: 0.02, outils: 0.01, douceurs: 0.05, epices: 0.02, luxe: 0.03, parfums: 0.02, guerre: 0.03, vivres: 0.07 };
