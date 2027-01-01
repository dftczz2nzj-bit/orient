// La saveur de chaque puissance européenne : ses mots pour les mêmes ouvrages, troupes, navires et charges. Les effets, prix et images ne changent pas.
// Cinq niveaux partout (trois pour mur). gue, leg, tra : navires de guerre, légers, de transport.
export const PAYS_EU = {
  pt: {
    urb: ['Feitoria', 'Povoação', 'Vila', 'Cidade', 'Cité royale'], def: ['Tranqueira', 'Fortim', 'Fortaleza', 'Cidadela', 'Praça-forte'], mur: ['Palissade', 'Muralha', 'Enceinte à baluartes'],
    port: ['Cais', 'Port des naus', 'Port de la Carreira', 'Ribeira das Naus', 'Port de guerre royal'], rel: ['Ermida', 'Igreja', 'Sé', 'Collège Saint-Paul', 'Académie royale'],
    inf: ['Piquiers et arbalétriers', 'Espingardeiros', 'Terços da Índia', 'Caçadores', 'Infanterie d’outre-mer'], cav: ['Ginetes', 'Lanciers fidalgos', 'Dragões', 'Hussards', 'Lanceiros'], spe: 'Fuzileiros',
    gue: ['Nau', 'Galeão', 'Nau de linha', 'Fragata', 'Cuirassé à vapeur'], leg: ['Caravelle', 'Fusta', 'Bergantim', 'Corveta', 'Canonnière à vapeur'], tra: ['Nau de charge', 'Urca', 'Nau de la Carreira', 'Charrua', 'Transport à vapeur'], mon: 'Grande Sé',
    pal: { academie: 'École des fidalgos', cartes: 'Armazém des cartes', gouverneurs: 'École des capitaines', interpretes: 'Maison des línguas', cabinet: 'Table du secret', monnaie: 'Casa da Moeda', arsenal: 'Arsenal de la Ribeira', bourse: 'Maison du poivre', sciences: 'Académie royale de Lisbonne' },
    ch: { commerce: 'Feitor en chef', production: 'Vedor da fazenda', armee: 'Capitaine général', marine: 'Capitaine-mor de la mer', diplomatie: 'Secrétaire d’État de l’Inde', intrigue: 'Gardien du secret' },
  },
  nl: {
    urb: ['Loge', 'Factorij', 'Ville à canaux', 'Grande ville à canaux', 'Métropole de la Compagnie'], def: ['Redoute', 'Fort', 'Kasteel', 'Citadelle', 'Vesting'], mur: ['Palissade', 'Rempart de terre', 'Enceinte à la hollandaise'],
    port: ['Steiger', 'Haven', 'Rade de la Compagnie', 'Werf', 'Port de l’Amirauté'], rel: ['Oratoire', 'Kerk', 'Grote Kerk', 'École latine', 'Société des arts et sciences'],
    inf: ['Schutters', 'Mousquetaires de la Compagnie', 'Grenadiers', 'Jagers', 'Armée des Indes'], cav: ['Cavaliers', 'Cuirassiers', 'Dragons', 'Huzaren', 'Cavalerie des Indes'], spe: 'Mariniers',
    gue: ['Hourque armée', 'Spiegelschip', 'Linieschip', 'Fregat', 'Cuirassé à vapeur'], leg: ['Boeier', 'Jacht', 'Pinasse', 'Korvet', 'Canonnière à vapeur'], tra: ['Hourque', 'Fluit', 'Retourschip', 'Transport', 'Transport à vapeur'], mon: 'Grand hôtel de ville',
    pal: { academie: 'École du prince Maurice', cartes: 'Cabinet des cartes de la Compagnie', gouverneurs: 'Collège des résidents', interpretes: 'École de malais', cabinet: 'Cabinet du fiscal', monnaie: 'Munt', arsenal: 'Arsenal de la Compagnie', bourse: 'Bourse des actions', sciences: 'Jardin et cabinet de Leyde' },
    ch: { commerce: 'Directeur général du commerce', production: 'Teneur des livres général', armee: 'Major de la Compagnie', marine: 'Commandeur de la flotte', diplomatie: 'Envoyé de la Haute Régence', intrigue: 'Avocat fiscal' },
  },
  gb: {
    urb: ['Factory', 'Settlement', 'Market town', 'Grande ville', 'Présidence'], def: ['Blockhaus', 'Fort', 'Fort bastionné', 'Citadelle', 'Forteresse de la Couronne'], mur: ['Palissade', 'Mur de brique', 'Enceinte bastionnée'],
    port: ['Wharf', 'Harbour', 'Docks', 'Dockyard', 'Base de la Royal Navy'], rel: ['Chapelle', 'Église paroissiale', 'Cathédrale anglicane', 'College', 'Asiatic Society'],
    inf: ['Archers et hallebardiers', 'Mousquetaires', 'Habits rouges', 'Riflemen', 'Infanterie en kaki'], cav: ['Demi-lances', 'Côtes de fer', 'Light Dragoons', 'Hussards', 'Lancers'], spe: 'Royal Marines',
    gue: ['Great ship', 'Galion de course', 'Man-of-war', 'Frigate', 'Cuirassé à vapeur'], leg: ['Pinnace', 'Brigantine', 'Sloop', 'Cutter', 'Gunboat à vapeur'], tra: ['Hulk', 'Flyboat', 'East Indiaman', 'Troopship', 'Steamer'], mon: 'Palais du Gouvernement',
    pal: { academie: 'École des cadets d’Addiscombe', cartes: 'Bureau hydrographique', gouverneurs: 'Collège de Haileybury', interpretes: 'Collège de Fort William', cabinet: 'Bureau du Secret', monnaie: 'The Mint', arsenal: 'Arsenal de Woolwich', bourse: 'Royal Exchange', sciences: 'Royal Society' },
    ch: { commerce: 'Président du Board of Trade', production: 'Chancelier de l’Échiquier', armee: 'Commandant en chef', marine: 'Premier lord de l’Amirauté', diplomatie: 'Secrétaire politique', intrigue: 'Maître-espion' },
  },
  fr: {
    urb: ['Loge', 'Comptoir', 'Bourg', 'Ville royale', 'Capitale des Établissements'], def: ['Redoute', 'Fort', 'Fort à la Vauban', 'Citadelle', 'Place forte royale'], mur: ['Palissade', 'Muraille', 'Enceinte à la Vauban'],
    port: ['Cale', 'Port', 'Port de la Compagnie', 'Arsenal de marine', 'Port du Roi'], rel: ['Chapelle', 'Église', 'Cathédrale', 'Collège royal', 'Académie des sciences'],
    inf: ['Francs-archers et piquiers', 'Mousquetaires', 'Grenadiers', 'Voltigeurs', 'Chasseurs à pied'], cav: ['Gens d’armes', 'Chevau-légers', 'Dragons', 'Hussards', 'Spahis'], spe: 'Compagnies de la Marine',
    gue: ['Nef de guerre', 'Galion', 'Vaisseau de 74', 'Frégate', 'Cuirassé à vapeur'], leg: ['Pinasse', 'Brigantin', 'Corvette', 'Aviso', 'Canonnière à vapeur'], tra: ['Nef', 'Flûte', 'Vaisseau de la Compagnie', 'Gabare', 'Transport à vapeur'], mon: 'Place royale',
    pal: { academie: 'École des Cadets-gentilshommes', cartes: 'Dépôt des cartes et plans', gouverneurs: 'École des intendants', interpretes: 'École des jeunes de langue', cabinet: 'Secret du Roi', monnaie: 'Hôtel des monnaies', arsenal: 'Arsenal du Roi', bourse: 'Hôtel de la Compagnie', sciences: 'Académie royale des sciences' },
    ch: { commerce: 'Directeur de la Compagnie', production: 'Contrôleur général', armee: 'Maréchal de camp', marine: 'Secrétaire à la Marine', diplomatie: 'Secrétaire aux Affaires étrangères', intrigue: 'Chef du Secret du Roi' },
  },
  es: {
    urb: ['Misión', 'Pueblo', 'Villa', 'Ciudad', 'Ciudad insigne y leal'], def: ['Atalaya', 'Presidio', 'Fortaleza', 'Ciudadela', 'Plaza fuerte'], mur: ['Empalizada', 'Muralla', 'Murailles à baluartes'],
    port: ['Embarcadero', 'Puerto', 'Port du galion', 'Astillero', 'Apostadero'], rel: ['Ermita', 'Iglesia', 'Catedral', 'Colegio', 'Universidad'],
    inf: ['Rodeleros', 'Tercio', 'Fusileros', 'Cazadores', 'Infanterie d’Ultramar'], cav: ['Jinetes', 'Herreruelos', 'Dragones', 'Húsares', 'Lanceros'], spe: 'Infantería de Marina',
    gue: ['Carraca', 'Galeón', 'Navío de línea', 'Fragata', 'Cuirassé à vapeur'], leg: ['Carabela', 'Patache', 'Bergantín', 'Corbeta', 'Cañonero'], tra: ['Nao', 'Urca', 'Galion de Manille', 'Fragata de carga', 'Vapor'], mon: 'Grande cathédrale',
    pal: { academie: 'École des cadets', cartes: 'Padrón Real', gouverneurs: 'École des corregidores', interpretes: 'Maison des lenguas', cabinet: 'Bureau du chiffre', monnaie: 'Casa de Moneda', arsenal: 'Maestranza', bourse: 'Consulado', sciences: 'Académie royale de Madrid' },
    ch: { commerce: 'Prieur du Consulado', production: 'Trésorier royal', armee: 'Mestre de camp', marine: 'Général du galion', diplomatie: 'Secrétaire du Conseil des Indes', intrigue: 'Maître du chiffre' },
  },
  ru: {
    urb: ['Zimovié', 'Sloboda', 'Possad', 'Gorod', 'Ville de gouvernement'], def: ['Zasseka', 'Ostrog', 'Krepost', 'Citadelle', 'Forteresse impériale'], mur: ['Palissade de rondins', 'Mur à tours', 'Enceinte bastionnée'],
    port: ['Pristan', 'Gavan', 'Grand port', 'Verf', 'Port de la Flotte impériale'], rel: ['Tchassovnia', 'Église à bulbes', 'Sobor', 'Séminaire', 'Académie des sciences'],
    inf: ['Pichtchalniki', 'Streltsy', 'Grenadiers de la Garde', 'Iegers', 'Tirailleurs du Turkestan'], cav: ['Cavaliers du tsar', 'Reîtres', 'Dragons', 'Hussards', 'Uhlans'], spe: 'Cosaques',
    gue: ['Kotch armé', 'Galère', 'Vaisseau de ligne', 'Frégate', 'Cuirassé à vapeur'], leg: ['Tchaïka', 'Strug', 'Brigantin', 'Corvette', 'Canonnière à vapeur'], tra: ['Kotch', 'Dochtchanik', 'Navire marchand', 'Transport', 'Transport à vapeur'], mon: 'Grand kremlin',
    pal: { academie: 'Corps des Cadets', cartes: 'École de navigation', gouverneurs: 'École des voïvodes', interpretes: 'Bureau des ambassadeurs', cabinet: 'Chancellerie secrète', monnaie: 'Cour des monnaies', arsenal: 'Cour des canons', bourse: 'Gostiny Dvor', sciences: 'Académie de Saint-Pétersbourg' },
    ch: { commerce: 'Chef des gosti', production: 'Chef du Grand Trésor', armee: 'Grand voïvode', marine: 'Général-amiral', diplomatie: 'Chef du bureau des ambassadeurs', intrigue: 'Chef de la Chancellerie secrète' },
  },
};
