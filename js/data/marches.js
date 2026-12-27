// Marchés hors de la carte : villes lointaines que l'on n'atteint que par une porte. Ouverts à tous ; plus il y a de vendeurs d'un même produit, moins il se paie.
// gates : lieux où l'on remet la marchandise (id de lieu) ; want : produits très demandés ; far : kilomètres au-delà de la porte.
export const MARKETS = {
  cap: { name: 'Lisbonne et Amsterdam', via: 'par le cap de Bonne-Espérance', gates: ['mer_cote_swahilie'], sea: 1, far: 11000, size: 1.15, want: ['poivre', 'cannelle', 'girofle', 'muscade', 'porcelaine', 'the', 'coton', 'laque', 'diamants', 'salpetre'], text: 'Les vaisseaux d’Europe embarquent au large de la côte swahilie.' },
  venise: { name: 'Venise et Marseille', via: 'par Alep ou Alexandrie', gates: ['alep', 'alexandrie'], far: 2800, size: 1, want: ['soie', 'cafe', 'coton', 'encens', 'musc', 'indigo', 'perles', 'poivre', 'opium'], text: 'Les échelles du Levant : caravanes d’un côté, galères de l’autre.' },
  russie: { name: 'Moscou et Nijni Novgorod', via: 'par Astrakhan ou Kiakhta', gates: ['astrakhan', 'foret_de_kiakhta'], far: 2500, size: 0.95, want: ['the', 'soie', 'coton', 'porcelaine', 'ginseng', 'chevaux', 'safran', 'turquoise', 'lapis'], text: 'Les foires russes paient en fourrures et en argent.' },
  acapulco: { name: 'Acapulco et Mexico', via: 'par Manille', gates: ['manille'], far: 14000, size: 1.1, want: ['soie', 'porcelaine', 'laque', 'ivoire', 'cannelle', 'girofle', 'perles', 'camphre', 'jade'], text: 'Un galion part chaque année, chargé de soieries et payé en argent du Mexique.' },
};
