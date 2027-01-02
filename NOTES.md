# Orient : notes du 27 décembre et relecture du moteur

Rien de ce qui suit n'est codé. Les points « vérifié » ont été mesurés dans une vraie partie ou lus dans le code.

## 1. Erreurs trouvées

| Problème | Preuve | Correction prévue |
|---|---|---|
| 8 cultures sur 11 ne peuvent jamais recruter leur unité spéciale (samouraïs, dromadaires, marins bugis, arbalétriers…) | vérifié : refus même avec tous les bâtiments au niveau 5 | une condition par culture |
| Relief difficile tracé au trait : tout ce qui est au nord du 34e parallèle compte comme montagne | vérifié : 330 lieux de plaine concernés (Pékin, Nankin, Edo, Samarcande), et Lhassa oubliée | se servir de l'altitude, déjà connue du jeu |
| Mousson partout de juin à septembre : vivres des armées divisés par deux, canons affaiblis, fièvre des Européens, même en Sibérie | lu : war.js, trois endroits | se servir de la météo de chaque région |
| Vivres comptés deux fois : 70 % de l'excédent va au grenier d'État et reste aussi dans les villes | vérifié : +211 au grenier et +237 dans les villes pour 324 produits | un vivre va à un seul endroit |
| Statut d'un peuple décidé pour une ville : il reste après la conquête par un autre royaume | vérifié | l'effacer au changement de maître |
| Colons de la métropole ajoutés à toute la ville, pas au quartier européen | lu : colony.js | les verser au quartier européen |
| Convois d'armée à vol d'oiseau depuis un grenier abstrait : ils traversent mers et ennemis | lu : supplyMonth | remplacé par les routes de ravitaillement |
| Commentaire « 16 % » mais coalition à 22 % de la carte | lu : ai.js | choisir une valeur |

## 2. Doublons à fusionner

1. **Avantages nationaux** : priorité de la cour, bâtiments du palais, factions, ressources, gouverneurs, grands disparus et métropole donnent les mêmes bonus. Les grandes charges remplaceraient la priorité de la cour.
2. **La cour existe deux fois** : un coût abstrait (1 014 or pour les Moghols) et des personnes presque gratuites (31 or de salaires). Une seule cour, payée par ses factions.
3. **Colons** : ceux de la métropole, le vivier de volontaires, les soldats-colons. Un seul vivier.
4. **Commerce** : routes marchandes, achats à l'étranger et grain ont trois calculs. Les achats ignorent trajets et blocus. Tout doit passer par les mêmes routes.
5. **Ravitaillement** : grenier, provisions d'armée, convois coupés, flotte de ravitaillement. Un seul système de convois.
6. **Course en mer** : corsaires d'un port et guerre de course d'une flotte.
7. **Statuts** : charte, tolérance, taxe et expulsion des confréries ; protégés, égaux, surtaxés et déportation des peuples. Mêmes mots, même écran.
8. **Changement de maître d'une ville** : écrit à une dizaine d’endroits, avec des effets différents (fuite des habitants, sac, agitation). Une seule fonction.
9. **Impôts d'une ville** : deux copies du même calcul. Égales aujourd'hui, risque d'écart demain.
10. **Six jauges proches** : contentement, humeur, acceptation, loyauté, opinion, relation. À garder, mais avec des noms et des explications clairs.

## 3. Notes de la conversation

### Routes et ravitaillement
- Chaque route de terre a une capacité historique, partagée par le commerce, les vivres et les convois d'armée. On l'améliore contre de l'or, et le dessin de la route le montre.
- Consolidation par un royaume, avec l'accord des pays traversés, ou par une confrérie qui tient la plupart des comptoirs. Les quartiers marchands du trajet montent.
- Vitesse et pertes des armées selon la route, la taille de l'armée et ses canons.
- Convois d'armée comme les routes marchandes : une zone de collecte, un nœud, une route, que l'on coupe ou que l'on garde.
- En mer, pas de niveau de route : la capacité dépend des navires, et les convois ont besoin d'une escorte.
- Déjà en place : équipement d'étapes, prospérité des grandes routes, garde des routes, coupure des convois. À relier, pas à refaire.

### Marchés hors carte
- Sorties : cap de Bonne-Espérance (Lisbonne, Amsterdam), Alep et Alexandrie (Venise), Astrakhan et Kiakhta (Russie), Manille (Acapulco).
- Ouverts à tous. Le prix baisse quand beaucoup de royaumes exportent le même produit. Pas de prix par époque.
- Ressources à mieux répartir. Le Sindh n'a rien à exporter. Treize provinces n’ont que des produits bon marché : Pendjab, Plateau iranien, Baloutchistan, Orissa, Hedjaz, Arabie, Perse, Égypte, Nubie, Cambodge, Siam, Himalaya et Steppe kirghize.

### Cour et factions
- Grandes charges parmi : commerce, production, agriculture, armée, marine, diplomatie, religion et savoir (une seule charge). Intrigue en mode DEV. Chaque civilisation n'en a qu'une partie, selon l'histoire.
- Pas de favori, pas de simulation de vie, pas de réseau religieux. Un peu plus de personnes par faction, à voir avec l'atelier.
- Ambassadeur de la faction qui domine la cour étrangère : gros bonus de relation. Envoyé d'une faction puissante mais écartée : relais locaux pour les intrigues.
- Une partie du peuple, par quartier, est sensible à une faction.
- Plus l'empire grossit, plus factions et cour coûtent cher ; impayées, elles se révoltent.

### Diplomatie
- Solidarité culturelle : un grand royaume défend ses voisins amis de même culture contre un conquérant étranger. Aujourd'hui, la culture commune ne donne que +10 de relation au départ.

### Interface
- Tout refaire à la fin. Chaque chiffre dit d'où il vient, par exemple le moral d'une armée ou le contentement d'une ville.

## 4. Ordre proposé
1. Corriger les erreurs de la partie 1.
2. Fusionner les doublons 2, 3, 8 et 9, qui bloquent la suite.
3. Routes : capacité, armées, convois, puis achats et grain sur les mêmes routes.
4. Marchés hors carte et ressources.
5. Grandes charges, coût des factions, sympathies des quartiers, ambassadeurs.
6. Solidarité culturelle.
7. Interface et explications.

## 5. Notes du 27 décembre, seconde conversation (rien de codé)

- **Portraits** : 15 par groupe de faction, importés sur l'iPhone, rangés en hommes et femmes puis par catégorie. Fait en local, avec l'atelier.
- **Contre-espionnage** : un maître du contre-espionnage nommé à ce poste, et des intrigantes recrutées pour l'aider, chacune avec ses statistiques. Aujourd'hui, seul le plus fin des gens sans poste à la cour gêne les espions : 3 % par point d'intrigue, 30 % au plus.
- **Carrières** : revoir les statistiques et la façon de progresser ; écoles construites au palais ; parcours classique de mandarin ou postes très variés ; missions de formation propres à chaque culture (métropole, Al-Azhar, Qom, grande chasse, études en Chine) ; images d'événements à refaire au besoin.
- **Chefs de faction** : on leur délègue la carrière des leurs, avec un budget mensuel par faction. L'argent reçu améliore la formation et joue sur le contentement de la faction.


## 7. Fait en v2.385 (corrections, fusions, carrières)
- **Convois** (`js/engine/convois.js`) : vraie route depuis une ville amie, vivres pris dans sa province puis au grenier, coupée par l'ennemi, rouverte par une armée amie de force égale. Capacité, attrition et vitesse par type de route : à faire avec les routes.
- **Cour** (`charges.js`) : grandes charges par culture à la place des priorités ; un budget par faction à la place du coût de cour et de l'évaporation du trésor.
- **Commerce** : achats par de vraies routes ; `pathStop` commun. **Course** : une seule règle (`raiders`, `tradeRaids`), piraterie en paix. **Statuts** : Protégés, Égaux, Surtaxés partout. **Raisons** affichées pour contentement, loyauté et moral (listes lues aussi par le calcul).
- **Carrières** (`carrieres.js`) : écoles du palais, missions par culture, homme de métier ou parcours varié, chef de faction qui place les siens, cabinet du renseignement et agentes (DEV).
- Reste : étapes suivantes de la section 5.

## 8. Agentes (DEV), v2.386
`js/engine/agentes.js`, essai `tools/test_agentes.mjs` : spécialité au niveau 5 avec mission réservée, mentorat, couverture ancrée dans un seul pays, salon à l'étranger, renommée, retraite (cour ou Cabinet noir).

## 9. État des routes, v2.387
`js/engine/routes.js`, essai `tools/test_routes.mjs`.
- Cinq niveaux par tronçon (sentier, piste, chemin, route, grande route). Départ : routes de l'histoire, puis abords des grandes villes ; un cran de moins en montagne.
- Capacité commune : convois d'armée d'abord, marchands et grain ensuite. Trop chargé, tout passe moins bien (`jamOf`), et les marchands contournent. En mer, le port et ses navires fixent la capacité.
- Travaux par tronçon, par trajet (accord des voisins, confrérie qui paie la moitié ou tout) ou en masse sur les tronçons encombrés ; entretien des niveaux ajoutés.
- Armées : vitesse, embourbement des canons, colonnes trop longues, traînards. Convois en mer : pris par les corsaires, protégés par une patrouille.
- À voir : les Européens restent entre 9 et 15 % des lieux après 12 ans dans les essais.

## 10. Monde, factions, solidarité, interface, v2.388
Essai : `tools/test_monde.mjs`.
- **Marchés hors carte** (`js/data/marches.js`, `js/engine/marches.js`) : Lisbonne et Amsterdam (large de la côte swahilie), Venise (Alep, Alexandrie), Russie (Astrakhan, Kiakhta), Acapulco (Manille). Routes avec `mk` ; prix selon la demande et le nombre de vendeurs.
- **Ressources** (`FORCED3`) : au moins un produit de valeur dans chaque province.
- **Factions et rue** (`js/engine/sympathies.js`) : chaque quartier penche pour une faction ; humeur, influence, révolte des factions mal payées, coût de cour selon l'étendue, ambassadeur proche du pouvoir ou relais des mécontents.
- **Solidarité** (`js/engine/solidarite.js`) : voisins amis de même culture contre un attaquant d'une autre culture ; même règle pour tous.
- **Interface** (`js/engine/bilan.js`) : Aperçu, Provinces, Cour, Commerce, Finances ; chaque grand chiffre donne ses raisons ; « À régler ».
- À surveiller : Européens entre 6 et 17 % des lieux après 12 ans selon les essais.
- Reste : images (École des interprètes, Cabinet noir, `b_quart_huis_4`), plus de personnes par faction avec l'atelier.

## 11. Interface, suite, v2.389
- Barre du bas : Royaume, Armées, Fin de tour, Diplomatie, Cour. La sélection de lieux passe dans le menu des calques et dans Provinces, Lieux.
- Cour : `vCour`, tous les personnages (`tGens`) avec filtres, tri, liste ou portraits.
- Icônes : `js/data/icones.js`, dessins de game-icons.net (CC BY 3.0, crédit dans le menu des calques). Une image `u_<nom>_1` dans `assets/v2/resources` remplace le dessin toute seule.
- Atelier : `tools/factions/interface_img.py` (19 icônes, École des interprètes, Cabinet noir, quartier Huis IV).
- Principes retenus : cibles de 44 points, un mot sous chaque icône, information séparée des actions, chaque chiffre explicable.
- **Rester en place** (`js/reste.js`, essai `tools/test_place.py`) : après une action, les volets ouverts le restent et l'élément touché garde sa place à l'écran. Position retrouvée en revenant d'une fiche ou en rouvrant un menu.
- Les icônes gravées sont gardées : pas de sprites d'icônes à faire.

## 12. Portraits personnels (v2.390)
`js/zips.js` : un dossier (iOS 18.4 ou plus), des zips ou des images. Lecture morceau par morceau, zips imbriqués, reprise sans refaire ce qui est déjà là. Bouton « Mes portraits… » dans le menu des calques.

Les portraits de factions importés passent avant ceux du jeu (`famUrl`). Frontières affinées dans `overlay.js` (`provTint`, `drawProvinces`).

Icônes peintes `u_<nom>_1` : liste `HAVE` et doublures `SAME` dans `data/icones.js`, dessin gravé sinon.

## 13. Intrigantes de toutes les cultures, parties entières
- `lureCults()` : notre culture puis chaque peuple présent dans nos villes. `lureList` et `agentPool` proposent trois femmes par culture, six s'il n'y en a qu'une ; chacune connaît l'intrigue de sa culture (`w.m`). Même culture que la cible : +8 % (intrigue), +5 % (agente).
- Parties de 480 mois : le royaume `player` ne reçoit jamais `aiMonth` ; pour un essai tout ordinateur, prendre un petit royaume et appeler `g.aiMonth(g.player, [])` après chaque tour, sinon il s'effondre.
- `aiBuild` : un royaume riche cherche jusqu'à trouver où bâtir. `aiRelief` : 4 % par mois du trésor au-delà de 20 000 or va aux villes mécontentes.
- Contrôle du palais : 6 bâtiments permis (monument dans la capitale).

## 14. Écran, cache
- `js/plein.js` : en application iPhone (`navigator.standalone`), `--low` = bande manquante sous la page ; tout ce qui tient au bas de l'écran la retranche. `camera.cover` : la carte remplit l'écran à l'ouverture.
- « Vider le cache » : `dropAll` (`zips.js`) supprime les deux bases d'images sans les ouvrir, arrête un import en cours, puis recharge les fichiers. La sauvegarde `inde2_save` et les réglages restent. `game.live` : une vraie partie est en cours, seule condition pour sauvegarder au rechargement.

## 15. Noms des armées et des flottes
`forceName` (`war.js`) : armée, détachement, flotte ou escadre + lieu de départ, numéroté si le nom existe déjà dans le royaume. `renameOld` reprend les sauvegardes sans `fn`. Essai `tools/test_noms.mjs`. Le joueur peut renommer (`forceNom`) et former une flotte depuis la garnison.

## 16. Guerres, réunions, à bâtir, corsaires
- `guerres.js` : `pair.wl` = journal de la guerre (batailles, morts 60 % et blessés 40 % des pertes, lieux pris) ; `warsPast` = guerres finies du joueur ; `p.wear` = morts hors combat. Écran : Armées > Guerres (`warsHtml`). `unite` réunit des forces au même endroit. La lassitude du joueur n'a encore aucun effet ; celle des autres les pousse à la paix à partir de 10.
- `batir.js` : `buildables` est la seule source de « À bâtir », de l'aperçu et de `openSlots`. Essai exhaustif `tools/test_batir.mjs`.
- Corsaires : `routeName`, `note.rt`, `r.hit` ; `showRoute` montre la route sur la carte.

## 17. Effectifs par type et transferts à curseurs
`js/engine/effectifs.js` : le joueur voit des totaux par type (jamais de régiments) ; `transfer(lieu, A, B, d)` coupe et recolle les unités en coulisse. Casernes comptées en effectif. Test : `tools/test_effectifs.mjs`.

## 18. Population, recrutement par province
Population de départ et plafonds doublés, croissance x3 ; or par habitant divisé par deux (voir `pop / 200`). La réserve d’hommes est commune à la province (`levyPool`). Anciennes parties : population doublée une fois (`pop2`). Armées > Recruter ; bouton « Acheter maintenant » dans Vivres.

## 19. Grands chantiers, carte des décisions, rangement (v2.499)
- `js/engine/chantiers.js` (essai `tools/test_chantiers.mjs`) : `ouvragePlan` / `financer` pour tout ouvrage (canal, isthme, lit, fleuve, lien, ville, cite, monument, faubourg, lot, route). Non soldé, l'ouvrage porte `gc` et n'avance que si `gcFeu` le permet ; `gcs` est sauvegardé. Soldats au travail : `u.site` nul, rendus par `rendreBras`. Taux dans `GC`.
- `js/carte_detail.js` : scène vectorielle, `sousLeDoigt` ; `js/carte.js` : zoom libre, image déplacée pendant le geste ; `js/ui_chantiers.js` : financement, onglets Travaux, `openAtlas`.
- `ARBRE` (ui.js) range les écrans : royaume, travaux, monde, cour ; `importance()` (frontieres.js) : dans les données, le rang 1 est la plus grande ville.

## 20. Saisons instantanées (v2.500)
- `renderer.photoFond` : le fond (tout sauf pays, routes, lieux) est figé en deux photos (`bas` sous les pays, `haut` dessus), un peu plus grandes que l'écran. Au repos, `preparer` charge, décode et dessine le mois suivant ; `endTurn` n'a plus qu'à échanger. Toute image du fond qui arrive doit passer par `majFond()` ou `fondNeuf()`, pas par `requestDraw`.
- `assets/v2/saisons` : neige et mer de chaque mois, cuites par `tools/cuire_saisons.mjs` (à relancer si `climat.js` change).
- L'affichage fluide garde maintenant le relief et les saisons.

## 21. Déplacement de la carte (js/glisse.js)
- Pendant un geste, `bouger()` ne redessine rien : il fait glisser `grand` (2 × 2 écrans, tout compris), sur `monde` (carte entière en petit) pour les bords. Les gestes appellent `renderer.bouger()`, jamais `requestDraw`.
- `requestDraw()` = le contenu a changé (`rev`) ; `redessine()` = même contenu. Tout se prépare au repos par étapes courtes (`enchainer`) : mois suivant, puis `grand`, puis `monde`. Un geste interrompt la série.
- `drawPennant` garde une image par drapeau et par taille.
- Brouillard (v2.502) : plus aucun voile dessiné sur la carte normale (c'était 45 % du temps de dessin). Un lieu inconnu, ses routes, ses armées, ses frontières et sa couleur ne sont simplement pas dessinés (`siteShown`, `visibleForces`, `unknownMask`).

## 22. Le fond en carreaux (v2.504)
- Sur téléphone (`parCarreaux()`), mer, côtes, terre, relief, neige, forêts et fleuves viennent de `assets/v2/carreaux/<finesse>/<mois>/<col>_<lig>.webp` (480 px ; 20, 40, 80 pixels par unité). Au-delà de 90 pixels par unité, ou si les réglages de transparence ou de saison ont été changés, et sur ordinateur : ancien fond.
- **À recuire dès que le fond, les calques, la côte, les fleuves ou le climat changent** : `tools/cuire_carreaux.mjs` puis `tools/couper_carreaux.py`, et augmenter `V` dans `js/carreaux.js`. Supprimer d'abord le dossier des planches.
- Les pays teintent les carreaux en mode « multiply ». Le mois suivant se charge d'avance (`apprete`).

## 23. Villes sur la carte (v2.505)
- Taille fixe à l'écran à tous les zooms, selon l'importance : table `LIEU` de renderer.js (dessin, fanion, pastille de loin, nom). `citySize` multiplie villes et fanions, `nameSize` les noms ; `encreV`/`encreE` = trait d'encre rouge. Panneau `#villesBox` (js/main.js), ouvert depuis le menu des cartes.
- Plus de nom de propriétaire sous les villes : le fanion suffit.
- v2.506 : pendant un pincement, `glisser` étire le sol et les villes (`sol`) ; noms et armées sont redessinés (`dessusNoms`, `dessusForces`). Mêmes dessins à tous les zooms, plus de pastilles.
- v2.507 : la taille des villes et des fanions est **fixe sur la carte** (demande du joueur : « comme l'est le fond »), pas à l'écran : `LIEU` en pixels au zoom `REF`, multiplié par le zoom. Noms : pareil, bornés (`nomPx`). Armées : taille fixe à l'écran.

## 24. Vue logistique (v2.507)
- `js/engine/logistique.js` : `logiDe` (temps depuis un ou plusieurs lieux, routes + fleuves + mer, mêmes vitesses que les armées avec un commandant), `logiEtapes`, `logiBilan`, `logiIdees` (essaie routes, relais, embarcadères, routes neuves ; estime puis recalcule vraiment). Test : `tools/test_logistique.mjs`.
- `js/ui_logistique.js` : `openLogi`, ouverte par `data-act="logi"` ; `openCarte` a une option `couche(ctx, V)` pour dessiner sa propre carte.
- v2.508 : fanions à taille fixe **à l'écran** (`drawFanions`, `fanionK`), villes fixées sur la carte ; sprites de lieux en couleurs d'origine (plus de voile parchemin).
- Idées (v2.509) : `logiOuvrages` dresse tous les ouvrages possibles (canaux, fleuves à aménager, cités fluviales, isthmes, grandes voies ; routes, relais, embarcadères), `logiChoix` les trie et les essaie vraiment (`logiEssai`). `logiIdees` juge en temps gagné, `logiAttraits` en or des marchands.

## 25. Marchands et rapidité (v2.509)
- `tempsMarchand(path)` : durée d'un trajet (relief, niveau de route, grande route animée, relais à la racine de leur effet militaire, barges, mer, 180 par escale), en « km de piste » ; 400 par mois. `tradeMap` choisit le plus rapide, péages et encombrement compris (`tm` = durée pure).
- `rapidite(res, a, b, tm)` : 1 pour 1,5 fois la ligne droite, de 0,45 à 1,9 ; exposant selon le prix (`HATE`). À durée proche on prend le plus direct (`DETOUR`), et les tours insensés sont écartés (`insense`). Elle remplace l'ancien bonus d'état des routes ; la distance payée est celle à vol d'oiseau, un raccourci ne fait donc plus perdre.
- Un ouvrage achevé appelle `voieNeuve(...)` ; `revoirRoutes` marque les courants proches, qui recalculent leur trajet dans les mois suivants. Le joueur est prévenu quand des étrangers passent désormais chez lui.

## 26. Aspect des villes et des routes (v2.510)
- Plus d'encre rouge (refusée par le joueur). `detache` : ombre (défaut), halo, socle, liseré à la couleur du pays, ou rien ; intensité `reliefK`. Le flou passe par `shadowBlur` hors champ, car Safari ne connaît pas `ctx.filter`.
- Routes « au trait » par défaut (`tracerRoutes`) : pointillé, tirets, trait, double trait, double trait doré selon le niveau ; largeur `routeK`, netteté `routeA`. Les routes en sprites restent au choix (`routeV = 'dessin'`), leurs textures ne se chargent que là.
- Réglages : panneau `#villesBox`, onglets Villes et Routes (js/main.js).
- v2.511 : `vautMieux` compare le trajet possible au trajet actuel (rapidité, péages, barges, **engorgement** : `gene`, `surPath`) ; on ne change que pour gagner 3 %. `logiAttraits` rejoue ce même choix pour chiffrer un ouvrage. `tradeSea` remet détroits et grandes routes quand le réseau de mer est refait (bug : ils disparaissaient à l'ouverture d'un canal). Canaux à 70 or le km.

## 27. Grands projets (v2.513)
- `js/engine/projets.js` : `chercherProjets` (générateur, rend la main entre deux essais) cherche des ensembles : fleuves aménagés (poids 4), canaux, cités, embarcadères, puis grandes routes au meilleur niveau avec relais. Chaque essai se fait dans `avecOuvrages`, un monde où les ouvrages sont achevés (réseau d'eau refait, niveaux de routes changés puis remis).
- `etapesEntre` : un canal s'arrête dans les villes à vous qu'il longe à moins de 35 km ; il évite celles des autres (12 km). Pas de cité à moins de 40 km d'une ville.
- Projet adopté : `projets_`, tronçons `tr[k].on`, `budget` par mois (null = au plus vite), `garde`, `pause`. L'or versé passe par des chantiers `gcs` marqués `pj`/`tr`, qui avancent à la mesure de ce qui est payé.
- Ouvrage `voie` : route neuve ou refaite niveau par niveau, plus les relais.
- `fleuves.js` : le réseau des cours d'eau est gardé (`socle`), seuls les canaux sont ajoutés ; deux places, le vrai réseau et l'essai en cours.
- Embarcadères à trois niveaux (`QUAI` : I, II halage ×1,4, III grand halage ×1,8, jusqu'à 150 km de chacun ; `halage(i, j, km)`). À niveau égal un canal bat la meilleure route et ses relais. Un embarcadère I reste `quai: true` dans les sauvegardes, au-delà c'est un nombre.
- Grands projets : un canal peut partir d'une cité à naître (`q.i` ou `q.j` = `{ lat, lon }`, voir `lieuP`, `neeIci`, `surPlace`), y compris sur un fleuve qu'on aménage jusque-là (`suite`). `fleuvePlan` accepte un point comme arrêt. `viables` écarte ce qui ne pourrait jamais s'ouvrir.
- Projet dessiné : `ouvrageTrace(outil, a, b, L, …)` → `composer` (ouvrage + embarcadères) → `monterProjet` (tronçons, noms, prix ; `perdus` = ce qui dépendait d'un ouvrage retiré). `mesurer` donne le temps moyen cumulé. Interface : `A.ed` dans `ui_logistique.js` ; brouillon gardé dans `g.brouillon` ; « Enregistrer » = `adopterProjet` sans tronçon lancé.

## 28. Bâtir partout, sans limite de distance (v2.516)
- `aMoi(s)` (places.js) : tout lieu à vous (ville, ferme, mine, saline, plantation, pont…) et les ponts sans maître au bord de vos terres ; `prendrePied` les occupe quand un chantier s'y ouvre. Routes, canaux, fleuves, relais et embarcadères s'y bâtissent.
- Plus de longueur maximale pour canaux, routes neuves, fleuves, cités, villes. `traverse` : au-delà de 300 km, un tracé qui coupe les terres d'un autre demande son accord (`voieAccord`). Les ingénieurs cherchent d'eux-mêmes jusqu'à 550 km (`IDEES`).
- Un canal peut être alimenté par l'un ou l'autre de ses bouts.

## 29. Maître d'œuvre (v2.517)
- `js/engine/oeuvre.js`, écran `js/ui_oeuvre.js` (Travaux → Maître d'œuvre). `polities[pid].oeuvre` = { id, O: { type: niveau visé }, budget, garde, neuf, pause, prio, caisse, log }. Types : urb, res, rel, port, route, relais, quai, et `def|rang`, `wall|rang` (rang : cit, fort, bast, '' ordinaire, pont). Personne : `x.oe`, poste `oeuvre`.
- `oeuvreMois` à chaque fin de tour : priorité d'abord, puis à tour de rôle ; il garde son budget non dépensé pour un ouvrage plus cher, n'entame pas la réserve, attend si `net` < 0.

## 30. Ponts des routes neuves (v2.518)
- `ouvrirLien(l)` : à la fin d'une route neuve, chaque fleuve franchi (`passages`) donne un vrai lieu `pont` (dans `fondees`, avec `kind: 'pont'`) au bâtisseur ; la route est découpée de pont en pont, `l.ponts` garde leurs numéros, `tronconsDe(i, j)` rend les tronçons. `poserPonts` convertit les routes des anciennes sauvegardes.
- `startRoad` donne au bâtisseur les ponts sans maître aux bouts du tronçon.

## 31. Lacs navigables et bilan d'un droit de passage

- `js/lacs.js` : un point au milieu de l'eau par lac ; la rive est la boucle du fond de carte (`LAND_RINGS`) qui l'entoure. `lacs()` maille l'eau, `lacPres(lat, lon, max)` donne la rive la plus proche, `surLaRive` un point à terre. Pas de retenues modernes ni de lacs que la carte ne dessine pas.
- `fleuves.js` : ces mailles entrent dans le réseau (`R.lac`), sans courant (comptées avec la remonte, ×4), reliées aux cours navigables ou aménagés qui les touchent. Une ville à 35 km au plus de la rive y a son port (`auLac`), même en montagne ; un fleuve à portée passe avant le lac.
- `citePlan` pose la cité fluviale sur la rive. `cote` ne compte plus les lacs comme la mer.
- `js/engine/lacustre.js` : douze lieux de lacs fermés étaient « côtiers » (Gondar joignait Massaoua par mer). Ils ont un port fluvial ; au chargement, ports convertis, navires renvoyés à la mer, routes marchandes refaites.
- Baher Dar déplacée à sa vraie place, au sud du lac Tana.
- `js/engine/passage.js` : `passageBilan(q)` compare les trajets depuis la capitale et les cours joignables avec et sans l'accord. Affiché sur l'offre et dans la fiche du royaume. Le passage n'a aucun effet sur le commerce (`canTrade` n'en dépend pas).

## 32. Un seul financement pour les ouvrages et les grands projets

- `js/engine/financement.js` : un chantier (`gcs`) et un projet (`projets_`) portent les mêmes champs, `budget` (or par tour ; 0 : rien, null : au plus vite), `garde` (réserve) et `paye`. `bourseMois`, `verser`, `lever` (avance comptant, à crédit ou en concession) et `moisPourPayer` servent aux deux.
- Un projet a en plus `caisse` (l'avance pas encore dépensée), `men`, `viv`, `corvee` : ses bras vont au premier chantier entamé (`aiderProjet`). À la fermeture, `rendreCaisse` rend l'avance ; celle d'une concession réduit la part cédée.
- Une seule fenêtre (`finOuvre`, dans `ui_chantiers.js`), ouverte par `openFin` (ouvrage neuf), `openFinSuite` (chantier ouvert) et `openFinProjet` (projet, tronçons). Une seule carte dans Travaux (`carteTravaux`).
- Le maître d'œuvre garde son budget à lui : c'est celui d'une personne, pas d'un ouvrage.

## 33. Prisonniers, congrès, expéditions, autres grands projets, rôle des confréries

- `js/engine/prisonniers.js` : `polities[pid].capt` = groupes { from, cult, n, civ }. Pris sur les pertes de bataille (`capturer`), dans les places qui tombent, et par razzia. Ils pèsent au score (`captPts`, dans `warGap` et `warGroup`), la paix les rend. Ils travaillent par `c.pris` sur un chantier (fenêtre de financement). Razzias ouvertes à tous ; `RAZZIEURS` liste les royaumes qui en vivaient, choisis sur leur histoire (steppe, Corne de l'Afrique, Marathes, Cosaques, Portugais…), pas sur un peuple ; toujours payées en relation, réputation et motif de guerre.
- `js/engine/congres.js` : `g.cong` { q, h, L: lieux, O: or }. `congresAvis` dit ce que chacun attend (score × part de puissance) et reçoit ; `congresProjet` est la proposition de l'hôte. `mediation(a, b)` pour deux autres cours.
- `js/engine/expeditions.js` : `polities[me].expes`. Étapes, un choix à certaines (`E`), puis carte, contact (`pair.contact` ouvre l'accès aux ambassades), plantes (`PLANTES`, avantage `farm`, `trade`…) et débouchés (`expeNat`).
- `js/engine/desseins.js` : projets avec `genre` (défense, province, irrigation, capitale, ports), même moteur que `projets_`. Ouvrages neufs : `niv` (lieux menés à un niveau, vague après vague), `rte`, `irrig` (`s.irr`, +25 % de vivres). Les projets à `genre` sont ignorés par la logistique.
- `js/engine/confreries.js` : rang 0 à 4 (confiance, demandes satisfaites `serv`, charte), demandes tirées de la situation réelle (`confTrouver`), missions, maison mère. Mêmes règles pour les onze.
- Écrans dans `js/ui_monde.js`. Test : `tools/test_monde.mjs`.

## 34. Refonte (publiée en v2.525)
- `game.regle` : 2 = règle nouvelle, 1 = parties d'avant (loadData met 1 si absent). Tout est conditionné par `this.regle`.
- `js/data/sols.js`, `js/engine/valeur.js` (sols, friches, gisements, modes etat/pion/conf, accès, vocation, devenirVille), `js/engine/marche.js` (offre, demande, prix par province, porteurs), `js/engine/ateliers.js`, `js/ui_valeur.js`, `tools/test_valeur.mjs`.
- `js/engine/eaux.js` (dérivation `s.eau`, digues `s.dig`, eau de la ville `s.aqua`, projets « Amener l'eau » et « Peupler la province »), `js/engine/envois.js` (convois d'État, `p.envois`), `js/engine/privileges.js` (`nets[k].priv[pid]`, emprise, grève d'un an), mode `mil` et étapes camp-village-bourg-ville dans valeur.js, produits finis `fab_*` (`r.fini` sur les routes), ordre « terre » du maître d'œuvre, `tools/test_valeur2.mjs`.
- `js/engine/villages.js` : ouvrir une terre hors des lieux prévus (`terreLibre`, `ouvrirIci`, `gisementLibre`), même prix plus le chemin ; ensuite un lieu ordinaire (`s.sol` = clé du coin de pays, `fondees[].kind/sol`). Carte principale : toucher la campagne (zoom ≥ 45, rien d'ouvert) ; carte des décisions : mode `village`. `tools/test_villages.mjs`.

## 35. Savoir
- `js/engine/savoirbilan.js` (compte des points, bonus, voisins, gain d'un accord, conseils, paliers) et `js/ui_savoir.js` (Royaume → Finances → Savoir). Il explique sans rien changer : toute nouvelle source de technologie doit y être ajoutée, `tools/test_savoir.mjs` vérifie que l'annoncé égale l'obtenu.
- Accords : `coopPct(pid)` ajoute un % à toute la recherche (COOP : 4 à niveau égal, 10 au plus, 2 au moins, ×0,7 pour chaque accord suivant, moitié pour alliance ou protectorat seuls) si frontière, ports reliés ou commerce ; en plus de l'ancienne diffusion de lieu à lieu.
- Terre vierge : `vierge(s)` (rien de bâti) ; n'accepte que relais et embarcadère avant d'être ouverte, petit losange sur les cartes, fiche réduite.
- Cartes : `cachee(s)` (vierge, sans chantier ni gisement trouvé) n'est pas dessinée ; `cheminsVides()` = routes non dessinées ; calque « Terres à ouvrir ». iPhone : bandeau `#bande` et barre d'état `default` contre le flou d'iOS 26 (icône à réinstaller).

## 36. Éclaireurs et embarcadères aux croisements
- `js/engine/eclaireurs.js` : `coins(région)` (sous-régions autour de vos villes), `envoyerEcl`, `eclMois` → `polities[me].ecl` = { lat, lon, nom, but, left, C: [{ lat, lon, tr }] }. `TRAITS` change prix, délai, risque, habitants (`terreEcl`, `traitPlan`). Toucher la campagne n'ouvre plus une terre : on y envoie des éclaireurs.
- `BAC` (implantations.js) : lieu `pont` avec `s.bac`, né d'une `fondation` avec `bac: [a, b]` (route coupée en deux, `d.coupe`) ou `[]` (rive nue). `croisements(fleuve)` les trouve ; `composer` les ajoute à un fleuve qu'on aménage ; outil `quai` du projet dessiné. Tests `test_bacs.mjs`, `test_eclaireurs.mjs`.

## 37. Défense sans garnison, armées limitées, troupes étrangères, cour à places comptées
- `js/engine/milice.js` : `miliceDe(s)`, `tientMois(s, ap)` (mois sans garnison), `famineMois`, `assautMilice`, `placeDef(s)` (garnison + milice derrière les murs, à employer partout où l'on juge une place). `armee(pid)` = { men, pop, aise, max }, `surArmee` renchérit l'entretien (25 % au plus dans les parties d'avant, `regle` 1).
- `js/engine/etrangers.js` : `forceEtr(u, cadres)` (0,5 ; 0,38 sans cadres ; 0,75 au plus avec un général des leurs), `FACTIONS` (2 à 7 places selon les lieux), `facEntrer(fam, out)`, `facSortir`. Qui arrive quand la cour est pleine rejoint une faction présente.
- Européens : régiments bien plus forts (`quality`), renforts de métropole rares (`colony.js`).
- `petit(pid)` : dix lieux au plus, terres 20 % moins chères. `js/ui_listes.js` : `pli`, `parProvince`. Test : `tools/test_defense.mjs`.

## 38. Savoir : plus de rattrapage
- `js/engine/recherche.js` remplace l'ancienne courbe : `techCout`, `techAllure` (frein ×1,09 par niveau au-delà de `techFront`, rien pour les retardataires), `ETUDE` (points par niveau de lieu de culte ou d'étude : la technologie se gagne avec des bâtiments, jamais avec un budget), `techMetro` (ports des Européens soutenus par la métropole, vers `europe()`), `savoirOr` (±2 % par niveau sur ateliers, ports, produits), `foule(pop)` (armées des très grands pays).
- Niveau du royaume : un lieu sur cinq, au plus 1,5 × √lieux (`TETE`). Départs : écart avec l'Europe croissant selon l'époque (`loinE` dans game.js).
- `techFoule(pid)` = (habitants / 60 000)^0,7, au moins 0,75 : le savoir se dilue dans la population. `TECH_ETUDE` : paliers des lieux d'étude, plus tôt que les autres bâtiments.

## 39. Raccords, rives et menu Travaux
- `js/engine/raccords.js` : `raccords(lat, lon, pid, n)` rend le départ des chemins neufs, sur la route dessinée ou dans le lieu le plus proche. À moins de 7 km, le village coupe la route (`coupe`) ; sinon naît un carrefour (`kind: 'pont', car: 1`), invisible sur la carte tant que rien n'y est bâti. `departLien` fait de même pour une route entre deux lieux ; `l.ponts` garde toute la chaîne.
- Couper une route : les moitiés héritent du tracé, du niveau de base (`l0`), de `dur` et du numéro d'origine `hi`. Ne jamais employer l'indice dans `roads` : il change quand une route est coupée.
- `rivePres`, `rivages` : toutes les rivières nommées, navigables ou non, et les lacs doux. Un lieu fondé au bord de l'eau garde `rv` et compte comme arrosé.
- Éclaireurs : `eclFiche` et `eclTableau` (comparaison), `eclCadre` (zoom). Menu Travaux : En cours, À bâtir (Nouveaux, Améliorer, Quartiers, Maître d'œuvre), Villages, Routes, Projets.

## 40. Forts fondés
- `js/engine/forts.js` : `fortPlan(lat, lon, t, colle)`, `fonderFort`, `poserFort`. Un fort est un lieu de passage (`kind: 'pont', car: 1, ft: 1`) né avec `lv.def` (et une enceinte pour « fort »). `colle` : posé sur la route la plus proche (`surRoute`), qu'il coupe ; sinon relié par un chemin (`raccords`). Chaque fort coûte 10 % de plus que le précédent.
- `weight` d'un carrefour ou d'un fort : 0, pour qu'on ne gagne pas la partie en semant des forts.
- Carte des nations : terres vierges et carrefours nus tus, sauf « Terres à ouvrir ».
- `aiFort` : les royaumes de l'ordinateur en fondent aussi (un pour huit lieux, dix au plus), d'abord sur les routes de l'ennemi. Vingt ans simulés : une centaine de forts, 7 à 17 % de prises en moins.
- `prixPrise` : une ferme, une mine ou une plantation sans défense vaut 1 point de guerre (et 1 de lassitude), un fort 2 + 2 par niveau, une ville 3 × poids. `seuilPaix` : le double la première année de guerre.

## 41. Villages libres et terres vides
- `js/engine/libres.js` : au départ, toute terre vide sans maître devient un village libre de 500 habitants (`vl`). Même culture : il se rallie (`claimable`). Autre culture : `resiste`, puis `soumettre` (un assaut par mois, `assT`). Vaut aussi pour les villes libres.
- Une terre vide d'un royaume (`cachee`) n'est plus un lieu pour le joueur : ni dessinée, ni touchable (`renderer.pick`), ni listée, ni comptée, ni cédée. Elle suit le village voisin (`suivre`). Pour la nommer sur une route : `nomLieu`.
- Toute nouvelle liste de lieux doit écarter `g.cachee(s)`.
- Vieilles parties : converties à la relecture (`vlib`).
- `js/data/cultes.js` : église chez les Éthiopiens, mosquée chez les autres peuples d'Afrique de l'Est.

## 42. Routes inexplorées
- `js/engine/explorer.js` : `ouvertures()` (un bout connu, l'autre non ; on suit terres vides et carrefours jusqu'au premier vrai lieu), `explorerRoute(armée, id, suite)`, `explArrivees` en fin de mois. `f.expl = { to, suite }`, effacé par tout autre ordre.
- `js/ui_explorer.js` : flèche ronde sur la carte, fiche « Route inexplorée », rubrique dans la fiche d'armée. Ne jamais y dire le nom du lieu inconnu.

## 43. Mission « Explorer et rallier », provinces qui se densifient
- `AUTO.rallier` (orders.js), `rallierCibles`, `rallierMois` (explorer.js) : rallie, soumet si la victoire est sûre, sinon explore ; préfère ce qui touche le royaume ; s'arrête quand il n'y a plus rien.
- Vocation de province : `fonderAuto` (valeur.js) fonde des villages une fois les terres en réserve ouvertes (`voc[r].neuf`, 0 pour l'interdire) ; un, deux ou trois chantiers selon l'or.
- Trois chemins ajoutés à la fin de `ROADS` (Addis-Abeba – Jimma, Addis-Abeba – Harar, Dessie – Bati) : le sud de l'Éthiopie n'était relié que par Khartoum.

## 44. L'Histoire : événements et grands tournants
- `data/histoire.js` (400 lignes), `engine/histoire.js` : `histMois`, environ un événement tous les quatre à cinq mois ; la moitié du lot par partie (`histDans`), pondéré par la situation (`histTerrain`) et la proximité. Effets immédiats plus effets durables (`suites`, `DURE`). Chez le joueur : audience `hist_*`.
- `data/tournants.js` (188), `engine/tournants.js` : `tourDate` (vraie date −8 à +12 ans), `tourPeut` (conditions), `tourChance` (chances de 5 à 95 % selon forces, contentement, alliances, guerres). Un échec est noté dans la chronique avec sa raison. `tourOnde` : routes coupées, ambassades et accords perdus, réfugiés.
- Genres : prend, nait, eclate, succede, vassal, union, rompt, monde, reseau (confréries), faction (cour). `ARRIVEES` : puissances d'Europe absentes, 12 % de chances par an chacune.
- Ajouter en fin de liste ; les clés servent dans les sauvegardes (`evDone`, `histo`).

## 45. Nouvelles reliées, guerres des amis
- `js/journal.js` : `cibleNote(n, g)` rend le geste qui ouvre l'objet d'une nouvelle (champs `force`, `person`, `site`, `p`, `rt`, `rv`, sinon les noms cités, sinon une page) ; `noterMois` les garde un an dans `g.journal` (vues : `v`). Affichage : `js/ui_journal.js`, sous la cloche. Toute nouvelle note doit porter si possible `site`, `force`, `person` ou `p`.
- `rejoindrePlan`, `rejoindre`, `guerresAmies` (coalition.js) : entrer dans la guerre d'un allié ou d'un ami (relations 20), dans la même coalition (`gid`).

## 46. Arriver d'Europe
- `start(era, player, seed, regle, port)` : `port` donne une ville côtière à une puissance d'Europe (`debarquable`, `debarquer` dans game.js) : murs, port 2, sept unités, trésor, métropole. Si la puissance existe déjà à cette époque, elle garde ses lieux. Écrans : `js/ui_arrivee.js`.

## 47. Le réseau : plan par étapes, routes vers les ouvrages prévus
- `js/engine/reseau.js` : `reseauPlan({ quoi, region, to, rl, qu, acces })` (projet de genre `reseau`, `p.etapes` : chaque tronçon attend la fin du précédent), `desseinsReseau` (propositions), `conseilsVoies` et `conseilsEau` (un par un, onglet Travaux › Routes). Écrans : `js/ui_reseau.js`.
- Un bout de route peut être `{ lat, lon }` : embarcadère ou cité prévus (`prevus`). `voieReelle(q)` donne les vrais tronçons et ceux qui attendent une naissance. Ne pas nommer une méthode `voieTr` : voies.js s'en sert comme champ.
- Les ingénieurs ajoutent ces routes à leurs systèmes (`acces: 1`, 25 % du prix au plus).
- Un lieu peut naître sur une route en travaux : `couperRoute` garde les travaux des deux côtés, financement compris (`gc`, `m0`).

## 48. Eaux fermées : ni port ni marine
- `LACUSTRES` et `ferme(s)` (engine/lacustre.js) : grands lacs, Caspienne, Aral, hauts fleuves. Jamais `coastal`, port fluvial au plus. La Méditerranée, la mer Noire, le Golfe et la mer Rouge restent ouverts.
- `merKm(lat, lon)` (lacs.js) : distance à la mer ouverte. Un lieu fondé n'est côtier qu'à moins de 30 km ; un ancien, mal classé, devient `clos` à la relecture et ses navires rejoignent un port de mer (`lacsAnciens`).

## 49. Traquer les armées ennemies
- `groupPlan` (marechal.js) : toute armée ennemie dans les provinces confiées, ponts et campagne compris, ou à leurs portes, est une cible ; on vise l'étape où elle arrive (`edge.to`). Les armées trop faibles seules s'attendent ; une armée libre coupe la retraite.
- `f.traque` = l'armée poursuivie ; `rattraper()` (war.js), avant les batailles, la rejoint à portée sur une route voisine, jamais dans ses propres murs. Même règle pour les missions « Défendre une région » et « Traquer ses armées », et pour les autres royaumes.

## 50. Accorder les postes aux peuples
- `planGouverneurs`, `planGeneraux`, `accorderPostes(quoi)` (gouverneurs.js), affectation optimale dans `affecter.js`. Le contentement compte d'abord, pondéré par la population et le mécontentement ; puis l'or, les vivres, le talent. Écran : `js/ui_accord.js` (Gouverneurs et Armées).
- `govEffect` recalcule l'humeur des quartiers (`moods`) pour chaque candidat : avant, la culture du gouverneur n'apparaissait pas dans l'effet affiché.

## 51. Les projets des ingénieurs (ingenieurs.js)
- Un projet = un but + un seul tracé. Buts (`butsDuReseau`) : `region` (population enclavée), `lien` (deux grandes villes), `commerce` (courants de marchands qui traversent le pays, mesurés à l'allure des marchands), `defense` (place forte ↔ deux plus proches + deux villes où lever des troupes).
- `carteDuPossible(o, pid, to)` : graphe de ce qui existe (prix nul) et de ce qu'on peut ajouter (route refaite ou neuve, cours d'eau à aménager, canal de jonction, embarcadère au croisement d'une route). Un canal qui couperait un cours d'eau est écarté : il s'arrête au premier.
- `traces` : plus court chemin en temps + prix / `or` (or qu'on accepte par mois gagné, quatre ambitions `AXE.or`). `enChantiers` en fait des lots ; `viables` et la vraie mesure (`logiDe`) tranchent ; les lots inutiles sont retirés ; `note` choisit. Une seconde version (« par l'eau », « par la route ») si elle vaut la peine.
- Vérification : comparé à l'ancien algorithme et à des tracés au hasard par d'autres villes, sur une vingtaine de royaumes.

## 52. Défense, forts partout, routes neuves, la mer
- `defense.js` : `defensePlan({ contre, t, n, vieux, ports })` (ouvrages `fort` et `niv`), écran `ui_defense.js`. `etatFort` : un emplacement devenu impossible compte comme fait. `classeDef(s)` range un lieu : rang, `ft` (fort), `pont`, ou ville ordinaire ; utilisé par Améliorer, le maître d'œuvre (`def|ft`, `wall|ft`) et la liste des lieux. Les gouverneurs bâtissent aussi l'enceinte des forts.
- `tronconsNeufs(q)` : les tronçons d'une route à ouvrir ; pointillés sur la carte logistique.
- Ingénieurs : passage `port` (un port à bâtir, ouvrage `niv` avec `sorte: 'port'`, simulé par `avecOuvrages`) et but `mer` (`butsMer`), retenu seulement si `gainMarchand` rapporte.

## 53. Relais, routes vers les forts, occupation, partage
- `relaisPour(pid, s)` : niveau de relais utilisable par un royaume ; 0 pour un ennemi, pour l'occupant, et 24 mois après une prise (`s.relP`). `accesForts` (defense.js) : routes et relais de chaque fort vers la ville de levée et le fort voisin ; un bout `{ lat, lon, ft: 1 }` attend la naissance du fort.
- `occupation.js` : `s.occ = { de, t }`, valable tant que `occupe(s)` (guerre en cours avec `de`). Ne produit rien, ne donne ni recrues, ni savoir, ni ressource, seulement des défenses à bâtir. Repris par son maître : rendu en l'état. `occMois` à la paix : acquis, 12 mois d'agitation. Carte : hachures (`occ[n]` dans `partage`).
- Partage : `butin(G)` avant de signer, `partageDu` ensuite (sauvegardé), `humeurAllies`, `partageJuste`, `partager(A)`. Sans réponse avant le mois suivant : on garde tout. Au traité, nos lieux occupés et ceux de nos alliés coûtent 1 point (`demandPlan`, `notre`). Écran : `ui_partage.js`.

## 54. Le traité de paix (remplace en partie le § 53)
- `traite.js`. Score = écart entre les deux camps, borné à 0–100 (`demandPlan` : `brut`, `gap`, `peut`, `impose`). À 100 on impose ; en dessous, il accepte 60 à 100 % du score selon sa lassitude.
- Prix d'un lieu : habitants / 1000 + revenus / 10 (`prixLieu`), moitié s'il est occupé. Pont ou fort : 1 + 2 par niveau de défense ; gratuit s'il se retrouve enfermé (`enclaves`, `suivent`).
- Conditions (`conditions`, `signerConditions`) : tribut (le chauth), protectorat, passage, exclusivité d'une confrérie (`g.exclus[q] = { k, by, until }`, dix ans), expulsion d'une confrérie, fermeture de comptoirs, alliance rompue.
- Paix sans traité (`reglerOcc` dans `makePeace`, pour tous les royaumes) : le vainqueur garde de ses prises ce que son avance paie, d'un seul tenant, sa culture d'abord ; le reste est rendu. Sous 12 points d'écart, tout est rendu.
- Lieu occupé : or, vivres, savoir à zéro pour l'occupant ; il vit de ses champs.
- Un allié qui reprend un de nos lieux occupés nous le rend (`capture`, `memeCamp`). Au traité du joueur, les prises de tout le camp vont au pot commun : `partageDu.L[].par` = qui tient, `partageDu.recl` = ce que les alliés réclament (culture d'abord, jamais un lieu isolé). `A['$uz'] = or` : compensation.
- Écrans : `ui_partage.js` (deux cartes, vue Pays / Cultures / Ressources, fiche du lieu).
- Factions de cour : `rivalesDe(q)` croise nos factions et les siennes selon `RIVALS` ; condition `fac:<id>` réclamée par `par`. Signée : `facSortir`, `polities[q].facBan` dix ans, loyauté +10 pour la nôtre (−10 si la faction chassée est aussi chez nous) ; oubliée alors qu'il restait de quoi la payer : −4 (`voeuxCour`).

## 55. Le poids de la guerre (`charroi.js`, `ui_charroi.js`)
- Défenses : `DEF_UP`, `WALL_UP` doublés ; surcoût du royaume `defPoids(pid).k` (×1 à ×2) au-delà de 10 + 4·√lieux niveaux. Passer toujours par `defUp(s)`.
- Place fermée : `s.fermee` (`s.rouvre` : mois restants). Lire `defDe(s)` et `murDe(s)` pour tout effet militaire, jamais `lv.def` directement. `placesInterieures` : à plus de trois étapes d'un voisin non ami, hors ports, rangs et capitale. Les autres royaumes ferment et rouvrent dans `placesMois`.
- Siège : `tirMois`, `CANONS`. Brèche complète : 85 % de la durée en moins. `siegePrevu(f, s)` pour l'écran.
- Canons : `prendreCanons` après bataille, reddition ou prise d'une place (la garnison d'artillerie ne disparaît plus).
- Butin : `f.butin = { or, viv, capt }` (razzia, ravage, pillage, raid de flotte). Ralentit jusqu'à 40 %, versé par `livrerButins` en terre amie non occupée, perdu si l'armée est battue.

## 56. Tracés naturels et jonctions d'eau
- `tracer.js` : chemin le moins pénible (A* sur une grille de 0,1 unité : relief, mer, fleuves, vallonnement fixe), adouci. Dessin seulement : `km` et durées ne changent pas. Une route neuve est une route dont `path` n'a que deux points (`routeNeuve`). Toujours passer par `pointsRoute` / `traceRoute`, jamais par `r.path`.
- `cours()` : les fleuves tels qu'on les dessine ; à prendre partout pour que bouches et confluents tombent juste.
- `canaux_trait.js` : `formeCanal` (ancré au lit du fleuve, à la côte ou à la ville), `dessinerCanaux` en temps 'rive' → fleuves → 'eau' → côte → 'mer'. Travaux en pointillés. Trois cartes : renderer, frontieres, carte_detail.
- Attention : `s.clos` = lieu d'une mer fermée ; `s.fermee` = place forte fermée.
- Bouches (refait en v2.558) : `dessinerCote` trace la côte et les rives comme un seul contour (rives coupées par la terre, côte coupée par la bouche). `versLaMer` tourne l'arrivée face au large et mesure la place (`large`, `cote`). `raccorder` comble les bouts de fleuve orphelins, avant puis après ce virage. Canaux : `jon` (arrivée d'équerre dans un fleuve), `mer` ; ordre : rives des canaux, rives des fleuves, eau des fleuves, eau des canaux, eau des fleuves. Jamais de trait de rive posé par-dessus la côte.
- v2.560 : huit cours complétés à la main dans `data/relief.js` (Mahanadi, Xiang, Soungari, Nanpan, Sengge Zangbo, Fleuve Jaune, Akobo, Jourdain) ; à refaire si le fichier est régénéré. `bassins.js` : mer Morte et lac Hamoun, dessin seulement.

## 57. Propositions gardées (`propositions.js`)
- `g.propos[cle] = { t, L }` (sauvegardé, six études au plus) ; cle = `arme|départ`, ou `des` pour les autres grands projets. `propositionsDe(cle)` rend la liste à jour : sans les projets adoptés (par nom) ni les ouvrages faits, prix du jour. Une nouvelle étude seulement à la demande (« Refaire l'étude »).

## 58. Limite de villages et vitesse des tours
- `ENCADRE` (valeur.js) : villages fondés (fermes et mines `foundee`) tenus par province = 2 + 2 par ville + 1 par niveau urbain. `villagesProv(r, pid)` → { n, max, villes, plein }. Vaut pour tous : vocation, fondation à la main, éclaireurs, ordinateur. Les villages en trop restent. Un village devenu ville libère sa place. `LIBRE.ia` ne compte plus ceux du joueur.
- Vitesse : `riverNbrs` cherche tous les voisins en barge en un passage (mêmes règles que `riverLeg`, à changer ensemble ; test_encadre compare). `memeEau(fn)` garde ces trajets le temps d'un calcul. `socle` ne redessine plus les lits quand un lieu naît (`BASES`, clé = lieux d'origine + fleuves aménagés).

## 59. Saveur des puissances européennes et cour de départ
- `data/factions_europe.js` (`EUROPE[pays][clé]`) : nom, texte, histoire et lecture des neuf factions `eu_*` pour pt, nl, gb, fr, es, ru. Identifiants, réglages et portraits inchangés. Afficher toujours par `facNom(f, pid)` / `facDe(f, pid)`, pid = la cour où elle siège ; jamais `FACT[f].name`.
- `data/europe.js` (`PAYS_EU`) : ouvrages (`slotName(…, { pays })`, `wallName(w, pays)`), troupes et navires (`unitName`), monument, palais (`palNom`), charges. Seulement si la cour est restée européenne (`paysEu`).
- Européens historiques : faction à la main dans `OWNFAC` (court.js).
- `premiereCour` : 15 personnes à la cour du joueur (`COUR0`). Les ajoutés (`x.prem`) n'ont ni solde ni rancune tant qu'ils sont sans poste, pendant `PREM` mois. `x.pn` : rang de portrait, différent pour chacun dans une même faction.
- Images nationales (v2.564) : `b_mon_eu_<pays>`, `b_<urb|fort|def|rel>_eu_<pays>_<1|3|5>`, `p_eu_<faction>_<pays>[_m|_f]`. `buildingKey(…, pays)` et `famUrl` les prennent dès qu'elles sont livrées, sinon les communes ; `x.visRang` : rang du courtisan dans sa faction, les premiers ont les visages du pays. Catalogue : `tools/factions/europe_img.py`. À intégrer plus tard : `/home/claude/recus/Lot0101-2353.zip` (53 images du lot « Manquantes ») et `Lot0102-0018.zip` (9 portraits refaits).

## 60. Colons, villages et villes
- Un village prend la culture de la ville la plus proche, sauf ouvert par `col` (100 colons) ou `mil` avec 200 colons : alors celle de la cour (`s.mv.c`). Vocation « colons » : attend les volontaires, sans se rabattre.
- `eriger(i)` : village → ville, `ERIGE` (150 colons, 1 500 or, 12 mois), en `s.mv.m = 'ville'`. L'évolution lente (`villeManque`) reste.
- `appeler()` (`APPEL`) : 100 colons contre de l'or tous les 6 mois ; de la métropole pour un Européen, sinon pris dans ses villes. `poolGain` : +0,2 par mois et par village européen (5 au plus).
- Premier lieu de culte : plus de condition. Sous `CULTE_SIEN` (15 %) des vôtres, il est bâti pour les gens du lieu (`relC`).
- `ouvrirIci` : la céréale est réajustée après la création, sinon des villages naissaient morts.

## 61. Chemins des lieux neufs
- `raccords` : greffe aussi sur les routes dont un seul bout est à nous (`routesFrontiere`), de notre côté (le lieu visible le plus proche est à nous). Le second chemin doit mener chez soi et ne pas doubler ce que le réseau relie déjà (`parLaRoute`, `RAC.double`).
- `pointsRoute` rend le trait vraiment dessiné (virages arrondis). `pointsAVenir(a, b)` : tracé d'un chemin à naître, pour tous les aperçus.

## 62. Images de janvier 2027
- Le 2 janvier, lots 0110, 0123 et 0136 intégrés aussi : villes, forts, églises et portraits des six pays, peuples sikhs refaits (194 images). Les douze ratées sont refaites et intégrées.
- Essai de villes en 2D : `tools/factions/essai_ville.py` (`b_essai_01` à `15`, fond blanc), reçu (`/home/claude/recus/Auto0102-0156.zip`) et posé sur la carte ; l'utilisateur a choisi le n° 9, encre sépia. Essai n° 2 (33 images, `/home/claude/recus/Lot0102-0827.zip`) : style bon, mais tout sépia et hameaux en blocs 3D ; saturer après coup ne donne que du doré. Essai n° 3 (`/home/claude/recus/Lot0102-0836.zip`) : style adopté par l'utilisateur, cinq niveaux partout. `b_essai_c<culture>_1` = `b_curb_<culture>_1`, `b_essai_c<culture>_4` = `b_cfort_<culture>_4` ; les 310 autres sont dans `carte_villes.py` (`b_curb_`, `b_cfort_`, `b_cdef_`, et l'ancienne clé avec un c pour ponts, quais et campagnes : `b_cpont_hm_1`). Ponts, gués, bacs et quais sont dessinés sans eau : vider aussi le blanc sous les arches au détourage. Tout est reçu et livré (v2.576). Intégration (v2.570) : `carteKey` / `styleCarte` / `aPlat` (`icons.js`) choisissent l'image à plat au niveau le plus proche ; la fiche d'un lieu montre la même image (`villePlate`, `catIcon(…, s)`), seuls les autres bâtiments restent en relief ; une image à plat n'a pas d'ombre tant que le relief est réglé sur « ombre ». Livrer un zip : `python3 -I tools/factions/fondre_villes.py <zip>` ; les ponts et campagnes prennent leur clé `b_c…` d'eux-mêmes ; `mu` (Inde moghole) et `as` (Bengale) seraient des variantes régionales, le jeu n'a pas ces cultures. Rendu d'essai : sans ombre, teinte papier, bas qui s'efface (`mkst.py`).
- Intégrées : 132 « Manquantes », 6 monuments, la Russie, les portraits typés, 9 galants refaits. À refaire (groupe « Europe 0 · À refaire ») : `RATEES` dans `europe_img.py`.
- `regKey(pre, lieu, n)` (icons.js) : image d'un ouvrage dans le style de la région, sinon d'une région voisine. Carte : camp de défricheurs, prospecteurs, carrefour, embarcadère.
- Nouvelles illustrées : règles dans `evenements.js` ; test_images vérifie les clés.

## 63. Le bâtisseur d'un ouvrage
- Les lieux sans habitants (`kind: 'pont'` : ponts, forts, embarcadères, carrefours) naissaient tous de culture `ar`. Ils retiennent désormais leur bâtisseur : `s.bati = { p, c }` (royaume, culture), posé par `marquerBati` à la construction (fort, bac, pont de route, carrefour, premier ouvrage de défense d'un pont) et par `batisseurs()` pour les anciennes sauvegardes (maître du moment). Un pont naturel sans garde n'a pas de bâtisseur : image de sa région.
- L'image (`villePlate`, `ouvrageDe`), le nom (`slotLabel`) et la fiche (« Bâti par ») le suivent, même après une conquête. Les lieux habités gardent la culture de leur population.
- Images européennes de pont, quai et carrefour (`b_cpont_eu_1..3`, `b_cquai_eu_1..3`, `b_ccar_eu`) livrées (un seul style pour les six puissances). `tools/test_batisseur.mjs`.

## 64. La carte vue de loin
- Sous le zoom 50, une ville rapetisse moins vite que le fond (`spriteW`, puissance 0,45) et sa pastille devient un petit insigne (`fanionR`).
- `serres()` (renderer.js) : jusqu'au zoom 175, les lieux qui se marcheraient dessus sont cachés, les plus importants restent (capitale, villes, forts, ponts gardés, villages, ponts, bacs, terres vierges). Calcul par palier de zoom pour toute la carte, donc rien ne clignote en la déplaçant ; un lieu caché n'a ni nom ni toucher (`aVoir`), un lieu choisi est toujours montré.
- Noms des villages, mines et forts dès 180, des ponts et bacs dès 215, des carrefours dès 245 (le lieu choisi a toujours le sien). Les réglages de taille enregistrés sont remis d'origine une fois (`inde2_plat`).
- Reste en relief, hors carte : 275 images de fiches (temples, ports, quartiers, palais, ateliers, relais).

## 65. Bâtiments des fiches, à plat
- `tools/factions/fiches_plates.py` : 449 images en 13 groupes « ★ Fiches », toutes reçues et livrées (v2.584), écrites dans l'atelier par `carte_villes.py`. Mosquées (6 styles), églises (6 pays + Éthiopie), temples (7), ports, enceintes, palais et habitants par puissance européenne ; un niveau = le nom que le jeu lui donne.
- Le jeu les prend dès leur livraison (`fondre_villes.py <zip>`) : `fichePlate` (culte, port, enceinte, domaine), `palImg`, `popImg`, et `bImg` cherche toujours la version `b_c…` d'abord. Sans elles, les anciennes images restent.
- Anciennes images sans emploi dans le jeu, donc pas redemandées : caserne, chantier, école, entrepôt, hôpital, marché, observatoire, palais, phare, comptoirs, culte tribal.
- Taille selon ce que le lieu est devenu (`GRAND` par niveau urbain : hameau 0,62, village 0,74, ville 1,05…), fermes, mines et ponts 0,66, carrefours et forts 0,5 à 0,84 selon la défense (`OUVRAGE`), donc sous un hameau pour les petits ; le fanion suit. Le nom d'un petit lieu (`petitLieu` : niveau ≤ 2, ferme, mine, ouvrage) ne s'écrit que s'il ne recouvre ni un autre nom ni un autre lieu dessiné ; les capitales passent avant les autres villes.

## 66. Portraits : en ajouter beaucoup
- `tools/factions/portraits_img.py` (après `carte_villes.py`) : groupes « ★ Portraits · <civilisation> » pour le jeu, chaque faction portée à 25 visages en tout (`BUT`), les Européennes aussi, avec les communs et au moins 10 à elles par puissance ; et la liste « Pour mon iPhone » (remplace `locaux.py`), factions européennes comprises (`l_eu_<faction>_<pays>[_m|_f]_<n>`). Prompts variés par version : carrure et âge, traits, teint, regard, pose ; le costume, lui, ne change pas (`UNI`, `COUL` : de petites nuances seulement).
- Atelier : « +1 par prompt » et « +5 par prompt » ajoutent à la file, même pendant la génération.
- Jeu : les portraits importés s'ajoutent à ceux du jeu au lieu de les remplacer ; `visageLibre` donne un rang à chacun, aussi en relisant une ancienne partie (`test_visages`).
- Place : le site publié pèse 836 Mo sur 1 000 permis par GitHub Pages. Livrer les nouveaux portraits en 400 px de large (environ 30 ko) ; les exclure s'ils ont l'air jeunes ou trop décolletés.

## 67. Confréries : choisir ses alliées (`js/engine/alliances.js`)
- **Deux alliées au plus** (`ALLIEES`) : une charte = une alliée ; `polities[pid].confP` = la principale (force 1), l'autre 0,6 (`confForce`). Signer refroidit ses deux `rivales` (−10). Anciennes parties : `chartesDeTrop`, retirer la charte en trop ne coûte rien et n'attend pas.
- **Accord** (`ACCORDS`, `nets[k].acc[pid] = {a,t}`) : transport, credit, ateliers, chantiers, nouvelles ; la même liste pour toutes, 24 mois avant d'en changer.
- **Grandes routes réservées** (`RESERVES`, data/reseaux.js) : Chine, Japon des Tokugawa, Moscou, Venise, galion. `reserveNon` bloque la route (`destStop`, `tradeFrom`) sauf alliée reçue, coopération, alliance, même culture, ou porte tenue. `porteur` prend alors cette alliée.
- **Caisse** (`nets[k].or`, `confCout`) → `confOu` : meilleure place à portée (`confVoies`, `confPas`). Recul : siège, hostilité, manque d'affaires, concurrence. Le joueur peut payer (`confFinancer`).
- **Estimation** `confApport` : calée sur le gain mesuré en accordant la charte.
- **Visites** : audiences `confoffre/confaccord/confcomptoir/confdem`, champ `net` ; images `e_a_conf_<k>` (à défaut, motif `netBg`). La dernière réponse est neutre : se taire ne fâche pas.
- IA : `aiAlliees`, `confDepart` (une alliée au départ). Tests : `tools/test_confreries.mjs`.

## 68. L'or du mois (`js/engine/comptes.js`)
- `endTurn` ouvre `bilanOuvre()` et appelle `note(poste)` après chaque groupe de phases : annoncé (bandeau) + écarts = réel. Une nouvelle phase qui touche à l'or du joueur doit être suivie d'un `PL.note(...)`, sinon elle tombe dans le poste suivant.
- Affichage : `bilanHtml` (ui.js), ouvert si l'écart dépasse 5 %. Test : `tools/test_comptes.mjs`.
