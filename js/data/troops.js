// Classes de troupes. effectif = hommes par unité ; k = puissance par centaine d'hommes ; entretien en or par mois.
export const CLASSES = {
  inf:  { name: 'Infanterie', cost: 40,  men: 500, k: 1.0, up: 5,  speed: 235, months: 1 },
  cav:  { name: 'Cavalerie',  cost: 80,  men: 300, k: 3.0, up: 9,  speed: 340, months: 2 },
  art:  { name: 'Artillerie', cost: 120, men: 150, k: 8.0, up: 12, speed: 160,  months: 3 },
  spe:  { name: 'Spécialité', cost: 100, men: 300, k: 3.5, up: 10, speed: 235, months: 2 },
  ship: { name: 'Navire',     cost: 150, men: 300, k: 3.0, up: 12, speed: 1200, months: 3 },
};
/** Trois navires dans la classe « ship » : prix, puissance, vitesse et entretien relatifs ; hold = soldats embarqués ; canon = peut bombarder. */
export const NAVS = {
  leg: { name: 'Navire léger', cost: 0.7, k: 0.75, speed: 1.3, up: 0.7, hold: 300, text: 'rapide : course, escorte, interception', names: ['Boutre armé', 'Brigantin', 'Corvette', 'Aviso', 'Canonnière à vapeur'] },
  gue: { name: 'Navire de guerre', cost: 1.35, k: 1.45, speed: 0.85, up: 1.25, hold: 1000, canon: true, text: 'canons : lui seul bombarde les ports et les armées' },
  tra: { name: 'Transport', cost: 0.6, k: 0.3, speed: 1, up: 0.5, hold: 2500, text: 'porte 2 500 soldats, se défend mal', names: ['Boutre de charge', 'Flûte', 'Navire marchand', 'Transport', 'Transport à vapeur'] },
};
export const navOf = (u) => NAVS[u.nav] || NAVS.gue;
/** Un navire va plus vite à chaque niveau de technologie, et un équipage aguerri gagne encore un peu. */
export const navSpeed = (u) => navOf(u).speed * (1 + 0.022 * ((u.tech || 1) - 1)) * (1 + 0.05 * (u.vet || 0));
export const CLASS_IDS = Object.keys(CLASSES);
// le triangle : l'infanterie bat la cavalerie, la cavalerie bat l'artillerie, l'artillerie bat l'infanterie
export const BEATS = { inf: 'cav', cav: 'art', art: 'inf' };
export const TECH_ART_MIN = 6;
