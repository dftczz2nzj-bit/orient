import { REL_NAMES } from './cultures.js';
import { RESOURCES } from './resources.js';
import { PAYS_EU } from './europe.js';

// Cinq catégories d'emplacements. Chaque emplacement porte une catégorie au choix, avec 5 niveaux.
export const CATS = {
  res:  { name: 'Ressource', icon: 'R' },
  urb:  { name: 'Urbain', icon: 'U' },
  def:  { name: 'Défense', icon: 'D' },
  rel:  { name: 'Religieux', icon: 'T' },
  port: { name: 'Port', icon: 'P' },
};
export const COST = [0, 60, 120, 250, 500, 1000];
export const PORT_COST = [0, 80, 160, 320, 640, 1200];
// Fortifications : les grandes places sont hors de prix (achat et entretien), mais redoutables.
export const DEF_COST = [0, 60, 200, 700, 2200, 6000];
export const WALL_COST = [0, 80, 600, 2500];
/** Relais d'étape : bœufs frais et magasins ; les armées qui partent d'ici vont plus vite. Embarcadère : on y charge les barges. */
export const RELAY_COST = [0, 80, 240, 600], RELAY_MUL = [1, 1.5, 2, 2.5], RELAY_TECH = [0, 0, 3, 8], RELAY_MONTHS = [0, 2, 3, 4], RELAY_UP = [0, 1, 2, 4];
export const HORS_EMPLACEMENT = { wall: 'Enceintes', relais: 'Relais d’étape', quai: 'Embarcadères' };
export const DEF_UP = [0, 2, 5, 12, 25, 50], WALL_UP = [0, 2, 6, 15];
export const DEF_BONUS = [0, 0.08, 0.2, 0.5, 0.9, 1.3], WALL_BONUS = [0, 0.1, 0.35, 0.7];
export const BUILD_MONTHS = [0, 1, 2, 3, 4, 6];
export const TECH_REQ = [0, 1, 3, 8, 16, 26];
/** Les lieux d'étude s'ouvrent plus tôt que le reste : c'est par eux qu'on avance. */
export const TECH_ETUDE = [0, 1, 2, 5, 11, 19];
export const techReq = (cat, lv) => (cat === 'rel' ? TECH_ETUDE : TECH_REQ)[lv];
export const POP_MAX = [400, 1000, 3000, 8000, 20000, 50000];

const URB = ['Hameau', 'Village', 'Bourg', 'Ville', 'Grande ville'];
const URB_EU = ['Factorerie', 'Comptoir fortifié', 'Port marchand', 'Arsenal et chantier', 'Siège de compagnie'];
const DEF = ['Poste fortifié', 'Fort', 'Forteresse', 'Citadelle', 'Place forte majeure'];
const WALL = ['', 'Palissade', 'Mur', 'Remparts bastionnés'];
const PORT = ['Embarcadère', 'Port', 'Grand port', 'Arsenal', 'Port de guerre'];

export function costOf(cat, lv) { return cat === 'port' ? PORT_COST[lv] : cat === 'def' ? DEF_COST[lv] : COST[lv]; }

export function slotName(cat, lv, { culture = 'hi', owner = 'hi', res = 'riz', pays = null } = {}) {
  if (!lv) return 'Libre'; const E = owner === 'eu' && PAYS_EU[pays]; if (E && E[cat] && (cat !== 'rel' || culture === 'eu')) return E[cat][lv - 1];   // chaque puissance européenne a ses mots
  if (cat === 'urb') return (owner === 'eu' ? URB_EU : URB)[lv - 1];
  if (cat === 'def') return DEF[lv - 1];
  if (cat === 'port') return PORT[lv - 1];
  if (cat === 'rel') return REL_NAMES[culture][lv - 1];
  if (cat === 'res') return `${RESOURCES[res].noun} niv. ${lv}`;
  return '';
}
export const wallName = (w, pays = null) => (w && PAYS_EU[pays]?.mur[w - 1]) || WALL[w];

/** Bâtiment d'affichage pour le moteur de rendu, déduit des emplacements. */
export function displayBuilding(site) {
  const u = site.lv.urb || 0, d = site.lv.def || 0, r = site.lv.res || 0, p = site.lv.port || 0;
  if (d >= 4 && u <= 2) return 'fortress';
  if (d >= 3 && u <= 1) return 'fortress';
  if (u >= 4) return 'city';
  if (u === 3) return 'town';
  if (u >= 1 && p) return 'port';
  if (u >= 1) return 'village';
  if (d >= 2) return 'fort';
  if (d === 1) return 'fort';
  if (p) return 'port';
  if (r) return site.kind === 'ville' ? 'village' : (r >= 3 ? 'rural2' : 'rural1');
  if (site.lv.rel) return 'village';
  return 'none';
}
