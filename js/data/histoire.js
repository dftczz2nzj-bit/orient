// Quatre cents événements tirés de l'histoire. Chaque partie n'en retient qu'une moitié, dans un ordre et à des dates au hasard (engine/histoire.js).
// Une ligne : année | où (latitude,longitude,rayon en km ; ou royaumes, le premier encore debout) | famille | titre | texte | effets
// Effets sur les lieux : p population % · c contentement · f mois de vivres · t technologie (ville principale) · q prospérité · d mois de disette · mur ouvrages abîmés (mur+1 : bâtis) · urb centre urbain · rev lieux qui font sécession
// Effets sur le royaume : o mois de revenus · rep réputation · L loyauté de la cour · m moral des armées · inf unités · mer navires · col colons · g:a>b guerre · paix:a=b · rel:a=b+n
// Ajouter à la fin seulement : la place d'une ligne sert d'identifiant dans les sauvegardes.
export const HISTOIRE = `
# Chine
1556|34.5,109.7,260|seisme|Le séisme du Shaanxi|Collines de lœss et maisons creusées s’effondrent en une nuit. C’est le tremblement de terre le plus meurtrier que l’on connaisse.|p-14 c-10 mur
1679|39.9,117,200|seisme|La terre tremble près de Pékin|Sanhe et Pinggu sont détruites, et l’empereur dort sous la tente.|p-7 c-7 mur
1668|35.3,118.6,260|seisme|Le séisme de Tancheng|Le Shandong est secoué jusqu’à la mer et des murailles entières se couchent.|p-9 c-8 mur
1739|38.5,106.3,180|seisme|Yinchuan renversée|Le canal se rompt, l’eau gèle dans les rues et le feu prend dans les ruines.|p-9 c-7 mur
1833|25,103,200|seisme|Le séisme de Songming|Le Yunnan tremble et les mines de cuivre s’arrêtent.|p-6 c-6 o-0.5
1605|19.9,110.3,150|seisme|Des villages engloutis à Hainan|Près de Qiongshan, la côte s’affaisse et la mer garde les maisons.|p-10 c-8
1642|34.8,114.3,160|crue|Les digues de Kaifeng|On ouvre les digues du fleuve Jaune pour briser un siège, et la ville assiégée est noyée.|p-20 c-12 mur
1887|34.9,113.7,300|crue|Le fleuve Jaune rompt ses digues|L’eau couvre la plaine à perte de vue près de Zhengzhou.|p-12 f-4 c-10
1855|34.9,115,350|crue|Le fleuve Jaune change de lit|Il quitte le sud et rejoint la mer au nord du Shandong. Le Grand Canal s’ensable.|p-6 f-3 o-1 c-6
1870|30,111,350|crue|La grande crue du Yangzi|Au-dessus des gorges, l’eau grave des marques que personne n’a revues depuis.|p-6 f-3 c-6
1569|30.6,120.5,220|typhon|Marée de tempête sur le Jiangnan|La mer entre dans les rizières et laisse du sel.|p-5 f-3 c-5
1628|36.6,109.5,300|secheresse|La faim au Shaanxi|Les pluies manquent plusieurs années. Soldats sans solde et paysans sans grain prennent la route.|d+10 p-7 c-12 rev+1
1640|35,114,400|secheresse|La sécheresse de la fin des Ming|Une des pires sécheresses du millénaire : les sauterelles passent, puis plus rien.|d+12 p-9 c-12
1877|36.5,112,380|secheresse|La grande famine du Nord|Trois étés sans pluie au Shanxi et au Henan. Les gens du Jiangnan envoient des secours.|d+12 p-13 c-10
1743|38.5,116,250|secheresse|Des secours bien organisés|La sécheresse frappe le Zhili, mais les greniers publics s’ouvrent à temps.|d+6 c+4 f+1
1641|32,119,330|peste|L’épidémie des grandes villes|Elle suit le canal de ville en ville. Le médecin Wu Youxing décrit un mal qui passe par la bouche et le nez.|p-9 c-6
1894|23,113.3,200|peste|La peste à Canton|Elle descend du Yunnan et gagne les ports. Des chercheurs en trouvent le bacille à Hong Kong.|p-7 c-7 o-0.6
1910|45.8,126.6,300|peste|La peste de Mandchourie|Elle voyage en train avec les chasseurs de marmottes. Le docteur Wu Lien-teh impose le masque de gaze.|p-6 c-5 t+1
1654|30,120,350|froid|Le lac Tai gelé|Les hivers sont si rudes que les orangers du Jiangxi meurent.|f-3 c-4
1584|mg/mc|reforme|L’impôt en un seul fouet|Corvées et redevances se paient désormais en une fois, en argent.|o+2 c+3
1567|25.9,118.1,330|commerce|La mer rouverte au Fujian|Depuis Yuegang, les jonques repartent avec un permis et reviennent pleines d’argent.|o+2 q+5 c+4
1661|24.5,118,330|reforme|La côte évacuée|Pour affamer un ennemi venu de la mer, on ordonne aux villages de reculer de plusieurs lieues.|p-7 c-14 o-1
1684|26,119,380|commerce|La fin de l’interdit maritime|Quatre douanes ouvrent, et les chantiers de jonques ne désemplissent plus.|o+2 q+5 c+5
1757|23.1,113.3,200|commerce|Tout le commerce à Canton|Les marchands étrangers n’ont plus qu’un port et des marchands agréés, les Hong.|o+2.5 q+6
1793|mc|ambassade|L’ambassade Macartney|Horloges, lunettes et carrosse : la cour admire et n’ouvre aucun port.|rel:mc=gb-10 rep+2
1656|mc/mg|ambassade|Un plan de Pékin pour Amsterdam|Les envoyés hollandais font le salut demandé et repartent avec le droit de revenir tous les huit ans.|rel:mc=nl+15 o+0.5
1601|mg|savoir|Matteo Ricci à Pékin|Le jésuite offre deux horloges. Il faut un étranger pour les remonter : il restera.|t+1 rel:mg=pt+10
1607|mg|savoir|Euclide en chinois|Xu Guangqi et Matteo Ricci traduisent les six premiers livres de géométrie.|t+1
1637|28.7,115.9,250|savoir|Les merveilles de la nature et du travail|Song Yingxing dessine pas à pas la forge, le tissage, la saline et le moulin.|t+1 q+4
1578|30.2,115.4,250|savoir|La grande matière médicale|Li Shizhen passe vingt-sept ans à vérifier chaque plante et chaque remède.|t+1 c+3
1639|mg|savoir|Un traité complet d’agriculture|Le livre de Xu Guangqi paraît après sa mort : patate douce, coton, canaux, tout y est.|f+3 t+1
1644|mc|savoir|Le calendrier d’Adam Schall|Une éclipse annoncée à la minute près lui donne la direction de l’observatoire.|t+1
1708|mc|savoir|La grande carte de l’empire|Les jésuites mesurent les provinces à la chaîne et au soleil pour l’empereur Kangxi.|t+1 rep+2
1782|mc|savoir|La bibliothèque complète des Quatre trésors|Des milliers de copistes recopient les livres de l’empire. D’autres livres sont brûlés.|t+1 c-3 rep+2
1716|mc|savoir|Le dictionnaire de Kangxi|Quarante-sept mille caractères, rangés par clés.|t+1 rep+1
1594|26.1,119.3,330|plante|La patate douce arrive au Fujian|Un marchand la cache, dit-on, dans un cordage venu de Luçon. Elle pousse là où le riz refuse.|f+5 p+5 c+3
1550|24,102,400|plante|Le maïs grimpe les montagnes|Il monte sur les pentes du Yunnan et du Sichuan, et les colons avec lui.|f+4 p+5
1700|30.7,104,300|plante|Le piment au Sichuan|D’abord fleur de jardin, il finit dans toutes les marmites.|c+4 p+2
1725|29.3,117.2,160|art|Les fours de Jingdezhen|Tang Ying dirige la fabrique impériale et retrouve les émaux anciens.|o+2 q+6 t+1
1725|24,113,420|reforme|Les gens de peu affranchis|L’empereur Yongzheng efface les statuts héréditaires de plusieurs groupes méprisés.|c+6 L-3
1712|mc|reforme|L’impôt par tête gelé|Kangxi fixe pour toujours le nombre d’imposés. Les familles osent enfin se déclarer.|c+6 p+4 o-0.6
1673|25,102.7,420|revolte|La révolte des Trois Feudataires|Wu Sangui garde le Sud pour lui et défie le trône.|rev+3 c-8 o-1
1644|30.6,104,380|revolte|Zhang Xianzhong au Sichuan|Le chef rebelle se proclame roi du Grand Ouest. La province se vide.|rev+2 p-12 c-10
1519|28.7,115.9,260|revolte|La révolte du prince de Ning|Wang Yangming, philosophe et général, la brise en quarante-trois jours.|rev+1 c-6 L+4
1796|31.5,109.5,330|revolte|Le Lotus blanc|Dans les montagnes de trois provinces, des fidèles attendent un âge nouveau et refusent l’impôt.|rev+2 c-10 o-1.5
1851|23.5,110.5,380|revolte|Le Royaume céleste de la Grande Paix|Hong Xiuquan annonce un monde sans rentes ni opium. Ses colonnes remontent vers Nankin.|rev+4 p-8 c-12 o-2
1900|37,116.5,300|revolte|Les Boxeurs|Dans la sécheresse, des écoles de boxe promettent l’invulnérabilité et visent les étrangers.|rev+1 c-9 o-1
1855|25,101,300|revolte|Le sultanat de Dali|Du Wenxiu rassemble musulmans, Yi, Bai et Han contre des officiers injustes.|rev+2 c-8
1786|23.5,120.5,160|revolte|Lin Shuangwen à Taïwan|La société du Ciel et de la Terre prend les bourgs de la plaine.|rev+1 c-8
1813|mc|revolte|Les Huit Trigrammes au palais|Une poignée d’hommes entre dans la Cité interdite avec l’aide d’eunuques.|c-5 L-6
1898|mc|reforme|Cent jours de réformes|Kang Youwei conseille le jeune empereur : écoles, budget, examens nouveaux. La cour s’inquiète.|t+1 L-8 c+2
1867|31.2,121.4,200|savoir|L’arsenal du Jiangnan|On y coule des canons et on y traduit des manuels de chimie.|t+1 inf+2 o-0.5
1839|23.1,113.3,250|commerce|L’opium détruit à Humen|Lin Zexu noie vingt mille caisses dans la chaux. Londres demande réparation.|c+6 g:gb>mc rep+3
1477|mg|ouvrage|Les archives de Zheng He|La cour demande les cartes des grandes flottes. Un fonctionnaire jure qu’elles sont introuvables.|o+1 rep-1 L+2
1865|31.2,121.4,250|commerce|Les banques de Shanghai|Le port grandit au bord de la vase, et l’argent y dort rarement.|o+2.5 q+7
1555|30.5,121,300|pirates|Les wokou sur la côte|Marchands interdits, marins sans emploi et rônins pillent ensemble. Qi Jiguang entraîne une troupe neuve.|c-8 o-1 inf+1
1647|24.5,118.1,220|pirates|Koxinga prend la mer|Fils d’un pirate amiral et d’une Japonaise, il refuse de se rendre et arme des centaines de jonques.|o-1 c-4 mer+2
# Japon
1586|36,137,260|seisme|Le séisme de Tenshō|Un château et sa ville disparaissent sous un glissement de montagne.|p-5 c-6 mur
1596|34.9,135.7,200|seisme|Le château de Fushimi s’écroule|La veille de recevoir une ambassade, la grande tour tombe.|p-4 c-6 mur
1703|35.3,139.6,220|seisme|Le séisme de Genroku|Edo brûle et la mer monte dans la baie de Sagami.|p-7 c-7 mur
1707|33.8,135.5,420|seisme|Le séisme de Hōei|Tout le sud de l’archipel tremble, et la vague suit.|p-8 c-8 mur
1855|35.7,139.8,150|seisme|Le séisme d’Edo|On vend partout des images du poisson-chat géant qui secoue la terre.|p-5 c-5 mur
1611|39.6,141.9,260|seisme|La vague du Sanriku|La mer se retire loin, puis revient sur les villages de pêcheurs.|p-7 c-6
1896|39.3,141.9,220|seisme|Un soir de fête au Sanriku|La secousse était légère. La vague, elle, dépasse les toits.|p-8 c-7
1792|32.8,130.3,160|volcan|Le mont Unzen s’effondre|Un pan de montagne tombe dans la mer et la vague traverse la baie.|p-9 c-7
1783|36.4,138.5,220|volcan|Le mont Asama|La cendre couvre les mûriers et les rizières. La faim de Tenmei commence.|p-6 f-5 c-7 d+8
1707|35.4,138.7,160|volcan|La cendre du Fuji|Deux semaines durant, il fait nuit à midi sur Edo.|f-4 c-5
1782|40.5,141,330|secheresse|La famine de Tenmei|L’été reste froid et le riz ne monte pas en épi dans le Nord.|d+12 p-10 c-9
1732|33.5,131.5,330|secheresse|La famine de Kyōhō|Des nuages d’insectes dévorent le riz de l’Ouest.|d+9 p-6 c-7
1833|39,140.5,400|secheresse|La famine de Tenpō|Pluies et froid durent plusieurs années. Les villages présentent des suppliques.|d+10 p-6 c-9
1642|36,138,380|secheresse|La famine de Kan’ei|Le shogunat découvre qu’un royaume en paix peut avoir faim, et légifère sur les champs.|d+8 p-4 c-5
1657|35.7,139.8,120|feu|Le grand incendie de Meireki|Un kimono en flammes, raconte-t-on, aurait tout commencé. Edo est à rebâtir avec des rues plus larges.|p-12 c-8 mur
1788|35,135.8,120|feu|Kyoto en cendres|Le feu court deux jours et prend jusqu’au palais impérial.|p-8 c-7 mur
1543|30.5,131,220|savoir|Des arquebuses à Tanegashima|Deux Portugais, une jonque égarée et un seigneur curieux. Un forgeron copie l’arme dans l’année.|t+1 inf+2
1549|31.6,130.5,220|culte|François Xavier à Kagoshima|Le jésuite débarque avec Anjirō, qui l’a guidé jusque-là.|c-2 o+1 rel:sm/ty=pt+15
1582|ty/sm/od|ambassade|Quatre garçons à Rome|Des adolescents de Kyūshū partent voir le pape. Ils rentreront huit ans plus tard avec une presse.|t+1 rep+2
1587|33,130.5,300|culte|Les missionnaires priés de partir|L’édit est sévère, l’application prudente : on tient au commerce.|c-5 rel:ty/ak=pt-15
1637|32.6,130.2,180|revolte|La révolte de Shimabara|Paysans écrasés d’impôts et chrétiens persécutés tiennent un vieux château tout un hiver.|rev+1 p-6 c-10
1488|36.6,136.7,200|revolte|Les ligues Ikkō de Kaga|Des paysans et des moines gouvernent la province sans seigneur.|rev+2 c-6
1837|34.7,135.5,150|revolte|Ōshio Heihachirō à Osaka|Un ancien policier vend ses livres pour nourrir les pauvres, puis se soulève.|c-8 p-3 L-3
1877|31.6,130.6,240|revolte|La rébellion de Satsuma|Saigō Takamori prend la tête d’anciens samouraïs sans emploi.|rev+2 c-6 inf+1
1582|35,135.8,200|trone|Trahison au Honnō-ji|Le maître du Japon est surpris dans un temple par un de ses généraux.|L-12 c-6 o-1
1600|35.4,136.5,220|guerre|Sekigahara|Deux coalitions se cherchent dans le brouillard du matin.|c-5 L-5 m+6
1590|ho/ty|trone|Le siège d’Odawara|Un siège de trois mois, avec marchands, danseurs et cérémonies du thé.|L-6 o-1
1635|ty|reforme|La résidence alternée|Chaque seigneur passe un an sur deux à Edo et y laisse sa famille. Les routes s’animent.|o+2 q+5 L-4
1641|32.8,129.9,120|commerce|Dejima|Les Hollandais n’ont plus qu’une île en éventail, et le Japon garde une fenêtre.|o+1.5 t+1 rel:ty=nl+10
1720|ty|savoir|Les livres étrangers permis|Yoshimune lève l’interdit sur les ouvrages de science. Les études hollandaises commencent.|t+1
1774|35.7,139.8,150|savoir|Le nouveau livre d’anatomie|Sugita Genpaku et ses amis traduisent un traité hollandais presque sans dictionnaire.|t+1
1735|35.7,139.8,250|plante|La patate douce contre la faim|Aoki Konyō en plante dans les jardins d’Edo et convainc le shogunat.|f+4 c+3
1697|34.7,135.5,150|commerce|La bourse du riz de Dōjima|À Osaka, on achète et on vend un riz qui n’est pas encore récolté.|o+2.5 q+6
1603|35,135.8,150|art|Okuni danse au bord de la rivière|Une danseuse du sanctuaire d’Izumo invente un théâtre : le kabuki.|c+7 q+3
1587|35,135.8,150|art|Le thé de Sen no Rikyū|Une hutte, un bol de terre, et tout l’empire veut boire du thé ainsi.|c+4 rep+2
1689|38.3,141,300|art|La sente étroite du Bout-du-Monde|Bashō part à pied vers le Nord avec un disciple et un pinceau.|c+5 rep+1
1831|35.7,139.8,200|art|Trente-six vues d’une montagne|Hokusai a soixante-dix ans et un bleu nouveau venu de Prusse.|c+4 o+0.8
1821|ty|savoir|La carte d’Inō Tadataka|Il a commencé à cinquante-cinq ans et mesuré les côtes à pied.|t+1 rep+1
1526|35.4,132.4,160|mine|L’argent d’Iwami|Une veine affleure à Ōmori. Une méthode coréenne permet de l’affiner.|o+3 p+4
1601|38,138.4,120|mine|L’or de Sado|L’île se couvre de galeries et de porteurs.|o+3 p+5
1853|35.3,139.7,200|ambassade|Les navires noirs|Quatre bateaux à vapeur entrent dans la baie. On leur demande de revenir plus tard ; ils reviendront.|c-4 t+1 L-5
1867|ty|trone|Le shogun rend le pouvoir|Le quinzième Tokugawa remet sa charge à l’empereur, en espérant rester indispensable.|L-10 t+1 c-4
1872|35.6,139.7,120|ouvrage|Le premier chemin de fer|De Shinbashi à Yokohama en moins d’une heure, et l’on ôte ses chaussures avant de monter.|o+2 q+6 t+1
1609|26.2,127.7,200|guerre|Satsuma à Ryūkyū|Trois mille hommes débarquent. Le royaume gardera son roi, et deux suzerains.|g:sm/ty>ry c-6
1867|35,136.9,260|culte|« N’est-ce pas bien ainsi ? »|Des amulettes tombent du ciel, dit-on, et des villes entières dansent dans les rues.|c+5 o-0.5
# Corée
1592|35.1,129,300|guerre|Les débarquements de Busan|Une armée demande le passage vers la Chine. On le lui refuse.|g:ty/sm/od>jo c-6 m+4
1592|34.7,126.5,250|ouvrage|Les bateaux-tortues|L’amiral Yi Sun-sin fait couvrir ses navires d’un toit hérissé de pointes.|mer+3 t+1 m+6
1627|jo|guerre|Les cavaliers mandchous au Yalou|La cour se réfugie sur une île.|g:mc>jo c-6
1610|jo|savoir|Le miroir de la médecine orientale|Heo Jun achève en exil un traité qui cite surtout des plantes du pays.|t+1 c+4 p+2
1708|jo|reforme|L’impôt payé en riz pour tous|Plus de tributs en fourrures ou en poissons que l’on n’a pas : du riz, et selon la terre.|c+8 o+1
1750|jo|reforme|Le service allégé|Le roi Yeongjo sort interroger la foule devant la porte du palais, puis divise la taxe par deux.|c+8 o-0.8
1670|36.5,128,350|secheresse|La famine de Gyeongsin|Froid, grêle, épizooties : deux années où tout manque en même temps.|d+12 p-10 c-8
1695|37.5,127.5,350|secheresse|La faim sous Sukjong|Les récoltes gèlent, et la cour fait venir du grain de Chine.|d+9 p-7 c-6
1681|37.9,129,250|seisme|La côte est tremble|Les statues du mont Seorak tombent et la mer bouillonne.|p-2 c-5
1519|jo|trone|La purge des lettrés|Des réformateurs trop pressés boivent le poison envoyé par le roi.|L-10 c-4
1545|jo|trone|La quatrième purge|Deux oncles de deux princes se disputent une régence.|L-9 c-3
1762|jo|trone|Le prince dans le coffre|Le roi condamne son propre fils. La cour se divise pour trente ans.|L-10 rep-3
1776|jo|savoir|La bibliothèque royale de Jeongjo|Le roi y nomme des fils de concubines pour leur seul talent.|t+1 L-2 rep+2
1796|37.3,127,120|ouvrage|La forteresse de Hwaseong|Jeong Yakyong dessine une grue qui épargne des milliers de journées. Les ouvriers sont payés.|urb+1 t+1 c+5 o-0.8
1801|jo|culte|Les catholiques condamnés|Lettrés et artisans avaient appris la doctrine dans des livres, sans prêtre.|c-6 L-4
1811|39.8,125.5,250|revolte|Hong Gyeong-nae|Le Nord, tenu loin des charges, se soulève derrière un lettré recalé.|rev+2 c-8
1894|35.6,126.9,260|revolte|Les paysans du Donghak|Ils réclament des juges honnêtes et la fin des registres d’esclaves.|rev+2 c-10 L-4
1862|35.2,128.1,220|revolte|La colère de Jinju|Les paysans brûlent les registres de grain truqués.|c-10 o-1
1886|jo|reforme|La servitude héréditaire abolie|Un enfant d’esclave ne naîtra plus esclave.|c+6 L-5
1653|33.4,126.5,150|ambassade|Le naufrage de Hendrick Hamel|Trente-six Hollandais s’échouent sur Jeju. On les garde treize ans.|t+1 rel:jo=nl-5
1765|35.8,128.6,300|plante|Patates douces de Tsushima|Un ambassadeur en rapporte dans ses bagages et les fait planter au sud.|f+4 c+2
1770|jo|savoir|Le pluviomètre remis en service|On recompte la pluie dans tous les cantons, au même vase de fer.|f+2 t+1
# Steppes, Tibet, Sibérie, Mandchourie
1578|mn|culte|Un titre pour Sonam Gyatso|Altan Khan donne au moine tibétain un nom mongol : dalaï, l’océan.|c+6 rep+2 L+3
1586|47.2,102.8,300|culte|Erdene Zuu|Un monastère s’élève avec les pierres de Karakorum.|c+6 urb+1 o-0.5
1642|29.65,91.1,350|culte|Le cinquième dalaï-lama à Lhassa|Il reçoit l’autorité sur le Tibet et rêve d’un palais sur la colline rouge.|c+7 L+4
1645|ti|ouvrage|Le Potala|Des milliers d’ouvriers montent la pierre à dos d’homme. On chante pour tasser la terre.|urb+1 c+4 o-1
1696|ti|trone|La mort cachée|Le régent a tu pendant quinze ans la mort du cinquième dalaï-lama.|L-9 rep-3
1717|29.65,91.1,300|guerre|Les Dzoungars marchent sur Lhassa|Six mille cavaliers traversent le plateau le plus haut du monde.|g:dz>ti c-6
1716|ti|savoir|Ippolito Desideri à Lhassa|Un jésuite apprend le tibétain, étudie au monastère de Sera et débat en vers.|t+1 rep+1
1904|ti|guerre|L’expédition de Younghusband|Des soldats venus de l’Inde montent vers Lhassa pour signer un traité avec quelqu’un.|rel:gb=ti-25 c-6 o-1
1640|dz/mn/kz|reforme|Le grand code des steppes|Mongols et Oïrats s’entendent sur les vols de bétail, les dots et l’entraide.|c+7 rep+3 rel:dz=mn+15
1648|dz/mn|savoir|L’écriture claire|Zaya Pandita crée un alphabet où chaque son a sa lettre.|t+1 c+3
1634|dz/mn|trone|Un khan pour les Oïrats|Erdeni Batur bâtit une ville, sème des jardins et rassemble les tribus.|urb+1 L+4 c+3
1688|dz|guerre|Galdan en Mongolie|Le khan dzoungar pousse ses troupeaux et ses chameaux porteurs de canons vers l’est.|g:dz>mn m+4
1690|dz|guerre|Galdan contre les Qing|Ses chameaux couchés servent de rempart aux fusiliers.|g:mc>dz c-4
1723|kz|guerre|Les années du grand désastre|Les Dzoungars surprennent les campements kazakhs au printemps.|g:dz>kz p-6 c-8
1731|kz|ambassade|Un serment à Saint-Pétersbourg|Aboulkhaïr cherche un protecteur et ses rivaux crient à la trahison.|rel:kz=ru+25 L-6
1680|kz|reforme|Les sept chartes de Taouké|Le khan met par écrit l’usage des steppes avec trois sages des trois hordes.|c+7 L+3
1771|48.5,80,400|ambassade|Le retour des Torgouts|Partis de la Volga en plein hiver, ils ont marché jusqu’à l’Ili. Ceux qui arrivent demandent des terres.|p+10 c+2 o-0.6
1755|dz|trone|Amoursana|Deux princes se disputent le khanat, et l’un d’eux appelle les Qing.|L-12 rev+2 c-6
1757|44,82,450|peste|La variole en Dzoungarie|Le mal court de yourte en yourte pendant que la guerre ferme les pâturages.|p-16 c-9
1581|ru|decouverte|Yermak passe l’Oural|Quelques centaines de cosaques descendent des rivières sans nom russe.|col+300 o+1
1639|ru|decouverte|La mer d’Okhotsk|Ivan Moskvitine voit le premier le Pacifique depuis la Sibérie.|o+1 rep+1
1648|ru|decouverte|Dejnev tourne le cap|Sept kotchs partent de la Kolyma. Un seul équipage prouve, sans le savoir, que l’Asie a une fin.|o+0.8 rep+1
1728|ru|decouverte|Le détroit de Béring|Le brouillard cache l’Amérique, mais la mer est libre au nord.|t+1 rep+2
1689|mc/ru|ambassade|Le traité de Nertchinsk|Deux empires tracent une frontière, avec des jésuites pour traduire en latin.|paix:mc=ru rel:mc=ru+30 o+1
1727|mc/ru|commerce|Kiakhta|Un village de planches devient le marché du thé et des fourrures.|rel:mc=ru+15 o+2.5
1685|ru|guerre|Albazine|Un fort cosaque sur l’Amour, trois mille assiégeants.|g:mc>ru c-3
1903|ru|ouvrage|Le Transsibérien|On traverse l’empire en moins de deux semaines, si la neige le veut bien.|o+2 q+6 t+1
1908|44.5,125,300|plante|Le soja de Mandchourie|Il part par trains entiers vers des usines qui en font de l’huile.|o+2 f+2 q+4
# Asie du Sud-Est
1511|ml|guerre|Albuquerque devant Malacca|Des navires ronds barrent le détroit aux épices.|g:pt>ml c-5
1521|10.3,123.9,300|ambassade|Magellan aux Visayas|Un roi se fait baptiser, un chef de Mactan refuse, et l’expédition perd son capitaine.|rep+2 t+1
1511|tn|commerce|Les Portugais aux îles du girofle|Ternate et Tidore se disputent leur alliance.|o+2 rel:tn=pt+10
1570|tn|revolte|Le sultan assassiné|Le meurtre de Hairun par des officiers portugais soulève les Moluques.|g:tn>pt c-4 m+6
1621|-4.5,129.9,200|guerre|Le malheur de Banda|Pour la muscade, la Compagnie vide les îles de leurs habitants.|p-18 c-12 rep-6 o+1.5
1607|ac|trone|Iskandar Muda|Un jeune sultan rassemble éléphants, galères et juges.|L+5 inf+2 mer+1 o+1
1629|ac|guerre|Aceh assiège Malacca|Toute une flotte remonte le détroit contre la forteresse portugaise.|g:ac>pt m+4
1628|jv|guerre|Sultan Agung devant Batavia|L’armée de Mataram détourne la rivière et manque de riz.|g:jv>nl m+4
1633|jv|savoir|Un calendrier pour Java|Sultan Agung marie l’année lunaire de l’islam aux siècles javanais.|t+1 c+6
1677|jv|revolte|Le prince Trunajaya|Le prince de Madura prend le kraton et ses trésors.|rev+2 L-8 c-6
1740|-6.2,106.8,160|revolte|La colère de Batavia|Des milliers de Chinois de la ville sont tués, et Java prend les armes.|p-10 c-12 rev+1 rep-5
1755|jv|trone|Un royaume partagé en deux|Surakarta et Yogyakarta auront chacune leur cour et leur orchestre.|L-6 rev+1 c+2
1825|-7.8,110.4,250|revolte|La guerre de Java|Le prince Diponegoro refuse une route tracée sur un tombeau.|rev+2 c-9 o-1.5
1815|-8.25,118,420|volcan|Le Tambora|La montagne perd le tiers de sa hauteur. L’année d’après, l’été ne vient nulle part.|p-12 f-7 c-10 d+10
1883|-6.1,105.4,300|volcan|Le Krakatoa|Le bruit s’entend jusqu’à Maurice, et la mer balaie les deux rives.|p-9 c-9 mur
1586|-7.9,112.3,160|volcan|Le Kelud déborde|Le lac du cratère descend d’un coup sur les rizières.|p-5 f-2 c-5
1672|-7.5,110.4,160|volcan|Le Merapi|Des nuées brûlantes dévalent vers les villages.|p-4 c-5
1814|13.3,123.7,180|volcan|Le Mayon ensevelit Cagsawa|Seul le clocher dépasse encore.|p-4 c-5
1797|-1,100.4,250|seisme|Une vague à Padang|Un navire anglais se retrouve dans la ville, à un kilomètre du rivage.|p-3 c-5
1863|14.6,121,150|seisme|La cathédrale de Manille tombe|C’est la veille de la Fête-Dieu, et l’église est pleine.|p-4 c-6 mur
1571|es|decouverte|Manille|Legazpi fonde une ville dans l’embouchure d’une rivière déjà très fréquentée.|o+1.5 urb+1
1565|es|commerce|Le galion de Manille|Un moine trouve enfin les vents du retour : la soie part, l’argent arrive.|o+3.5 q+5
1603|14.6,121,150|revolte|Le Parian de Manille|La peur tourne au massacre des marchands et artisans chinois.|p-9 c-10 o-1.5 rep-4
1762|es|guerre|Les Anglais devant Manille|La flotte arrive avant la nouvelle de la guerre.|g:gb>es c-3
1896|es|revolte|Le Katipunan|Des sociétés secrètes déchirent leurs papiers d’impôt et crient à la liberté.|rev+3 c-9 L-3
1638|sl|guerre|Jolo assiégée|Les Espagnols mettent trois mois à prendre quatre collines.|g:es>sl m+4
1578|br|guerre|La guerre de Castille|Manille attaque Brunei, puis s’en va, chassée par la maladie.|g:es>br c-3
1841|br|trone|Un rajah blanc au Sarawak|James Brooke aide à calmer une révolte et reçoit une province en remerciement.|rev+1 rel:br=gb+10 L-4
1819|1.3,103.8,200|commerce|Singapour port libre|Pas de droits de douane : les jonques et les praos arrivent par centaines.|o+3 q+6 p+6
1669|bg|guerre|La chute de Somba Opu|Cooper Speelman et Arung Palakka de Bone viennent à bout des remparts de Makassar.|g:nl>bg c-5
1605|bg|culte|Gowa adopte l’islam|Le roi et son ministre prononcent la profession de foi, et invitent les voisins à les suivre.|c+5 L+3 rep+1
1640|bg|savoir|Les globes de Karaeng Pattingalloang|Le ministre de Makassar lit le latin et commande un globe plus grand que celui des rois.|t+1 rep+2
1569|sy|guerre|Bayinnaung devant Ayutthaya|Le roi birman vient avec une armée plus grande que la ville.|g:bm>sy c-5
1593|sy|guerre|Le duel d’éléphants|Naresuan affronte un prince birman sur le dos d’une bête de guerre.|m+12 c+6 L+4
1767|sy|guerre|Ayutthaya en péril|Une armée birmane passe deux saisons des pluies sous les murs.|g:bm>sy c-8 mur
1685|sy|ambassade|Siamois à Versailles|Kosa Pan note tout : les jardins, les plats et le nombre de lits.|t+1 rel:sy=fr+20 rep+2
1688|sy|trone|La révolution de Siam|Le roi Narai se meurt, son conseiller grec est exécuté et les Français sont priés de partir.|L-10 rel:sy=fr-25 c+3
1855|sy|ambassade|Le traité Bowring|Le roi Mongkut, moine et astronome, ouvre ses ports pour garder son royaume.|o+2 rel:sy=gb+15 t+1
1874|sy|reforme|Les enfants d’esclaves libres|Le roi Chulalongkorn choisit une abolition lente, étalée sur une vie.|c+6 L-3
1539|bm|trone|Tabinshwehti|Un roi de vingt ans unit Taungû et Pégou, et se fait couper les cheveux à la mode môn.|L+4 inf+2 c+3
1752|bm|trone|Alaungpaya|Un chef de village refuse de prêter serment et fonde une dynastie.|inf+3 L+4 m+6 c+4
1765|bm|guerre|Les Qing en Birmanie|Quatre campagnes, et la fièvre plus forte que les canons.|g:mc>bm m+6
1824|bm|guerre|La première guerre anglo-birmane|Pour l’Assam et l’Arakan, des vapeurs remontent l’Irrawaddy.|g:gb>bm c-5
1839|21.9,96,250|seisme|Le séisme d’Ava|La capitale birmane s’écroule, et l’on cherche un autre site.|p-4 c-6 mur
1868|bm|culte|Le plus grand livre du monde|Le roi Mindon fait graver les textes bouddhiques sur sept cent vingt-neuf dalles.|c+6 rep+3 o-0.6
1558|lx|guerre|Le Lanna change de maître|Setthathirath retire le Bouddha d’émeraude vers Vientiane.|urb+1 c+3 o-0.5
1637|lx|reforme|Le long règne de Sourigna Vongsa|Il fait juger son propre fils. Cinquante-sept ans de paix suivront.|c+9 L+3 rep+3
1707|lx|trone|Trois Laos|À la mort du roi, Luang Prabang, Vientiane et Champassak se séparent.|rev+2 L-10
1594|kh|guerre|Lovek|Les Siamois auraient semé des pièces d’argent dans la haie de bambous pour que les Khmers la coupent.|g:sy>kh c-5
1550|kh|decouverte|Angkor retrouvé|Le roi Ang Chan suit un éléphant et découvre les temples sous les arbres.|c+6 rep+2
1620|kh|trone|Une reine venue de Hué|Le mariage amène des marchands vietnamiens et une douane à Prey Nokor.|o+1 rel:kh=dv+20 L-3
1527|dv|trone|Mạc Đăng Dung prend le trône|Un ancien pêcheur devenu général dépose les Lê.|L-12 rev+2 c-5
1627|dv|trone|Trịnh contre Nguyễn|Deux familles servent le même roi et construisent chacune leur mur.|rev+2 L-7 c-5
1651|dv|savoir|Un dictionnaire de Rome|Alexandre de Rhodes publie un lexique vietnamien, portugais et latin.|t+1
1771|13.9,109,260|revolte|Les frères Tây Sơn|« Prendre aux riches pour donner aux pauvres » : le marché suit.|rev+3 c-8 L-5
1789|dv|guerre|La victoire du Têt|Quang Trung fête la nouvelle année en avance pour surprendre une armée plus nombreuse.|m+14 c+7 inf+1
1820|dv|savoir|Le conte de Kiều|Nguyễn Du écrit trois mille vers que des gens sans école savent par cœur.|c+7 rep+2
1858|dv|guerre|Les canons de Tourane|Une escadre franco-espagnole jette l’ancre.|g:fr>dv c-5
1471|dv|decouverte|La marche vers le sud|Des familles de paysans et de soldats descendent vers les terres du Champa.|col+400 rel:dv=kh-10
# Inde, Ceylan, Himalaya
1504|27.2,78,220|seisme|Agra tremble|Le chroniqueur écrit que les montagnes ont bougé.|p-4 c-5 mur
1819|23.8,69.2,250|seisme|Le mur de Dieu|Dans le Kutch, le sol se soulève en une digue de quatre-vingts kilomètres.|p-4 c-6 mur
1897|26,91,350|seisme|Le grand séisme d’Assam|Des pierres sautent du sol comme des pois sur un tambour.|p-4 c-6 mur
1905|32.1,76.3,200|seisme|Le séisme du Kangra|Les temples et les bazars de la vallée tombent à l’aube.|p-8 c-6 mur
1555|33.9,75,180|seisme|Le séisme du Cachemire|Des villages changent de rive, disent les vieux livres.|p-5 c-5
1833|27.8,85.5,200|seisme|Katmandou secouée|Deux fortes secousses avaient fait sortir les gens, ce qui les a sauvés.|p-2 c-4 mur
1584|22.3,91,250|typhon|Cinq heures de tempête au Bengale|Seul un temple, sur une hauteur, garde des vivants.|p-10 f-3 c-7
1737|22.3,88.4,250|typhon|Le cyclone de l’Hooghly|Des navires sont retrouvés dans les champs.|p-9 f-3 c-6 o-0.6
1876|22.5,90.8,250|typhon|Le cyclone de Backergunge|La vague passe de nuit sur les îles du delta.|p-11 f-3 c-7
1630|20.5,74.5,450|secheresse|La grande famine du Deccan|La mousson manque au Gujarat et au Deccan. Les tisserands de Surat s’en vont.|d+12 p-13 c-10 o-1
1770|24,87.8,400|secheresse|La famine du Bengale|L’impôt est levé comme si de rien n’était.|d+12 p-18 c-13 rep-5
1791|17.5,77,400|secheresse|La famine des crânes|On ne brûle plus les morts, ils sont trop nombreux.|d+12 p-10 c-9
1876|14.5,77,450|secheresse|La famine du Dekkan et du Mysore|Le grain part par les ports pendant que les camps se remplissent.|d+12 p-10 c-11 rep-4
1618|28.6,77.2,400|peste|La peste sous Jahangir|L’empereur note dans ses mémoires que les souris meurent d’abord.|p-7 c-5
1817|23.2,89.2,450|peste|Le choléra part de Jessore|Il prend les routes, les fleuves et les navires, et fera le tour du monde.|p-8 c-7
1896|18.95,72.8,250|peste|La peste à Bombay|On fouille les maisons, et la ville se vide. Haffkine met au point un vaccin.|p-6 c-9 t+1
1526|mu/su|trone|Les jardins de Babur|Il se plaint des melons, du climat et de la poussière, et reste.|c+4 rep+1
1540|mu|revolte|Sher Shah Suri|Un chef afghan chasse l’empereur et gouverne mieux que lui.|rev+4 L-8 o-1
1541|su/mu|ouvrage|La Grande Route|Puits, arbres et auberges tous les deux kos, du Bengale à l’Indus.|o+2 q+5 c+4
1542|su/mu|reforme|La roupie d’argent|Une monnaie au poids juste, acceptée d’un bout à l’autre du pays.|o+2 q+4
1564|mu|reforme|La jizya supprimée|Akbar renonce à l’impôt des non-musulmans.|c+10 o-0.8 rep+3
1575|mu|culte|La maison d’adoration|Sunnites, chiites, brahmanes, jaïns, parsis et jésuites discutent le jeudi soir devant Akbar.|t+1 c+4 rep+3
1580|mu|reforme|Le cadastre de Todar Mal|On mesure les champs avec des bambous cerclés de fer, puis on fixe l’impôt sur dix ans.|o+2.5 c+3
1571|mu|ouvrage|Fatehpur Sikri|Une capitale de grès rouge naît autour d’un saint. L’eau manquera.|urb+1 o-1 rep+2
1605|mu|plante|Le tabac à la cour moghole|On en offre à l’empereur dans une pipe ornée. Les médecins sont divisés.|o+1.5 c+2
1632|27.2,78,220|ouvrage|Un tombeau de marbre|Vingt mille ouvriers, mille éléphants et une seule femme pleurée.|urb+1 o-1.5 c+3 rep+4
1657|mu|trone|Quatre fils pour un trône|Shah Jahan tombe malade, et chaque prince se met en marche.|L-12 rev+1 c-5 o-1.5
1669|27.5,77.7,200|revolte|Les paysans jats|Près de Mathura, un propriétaire nommé Gokula refuse l’impôt.|rev+1 c-7
1672|28.1,76.9,180|revolte|Les Satnamis|Artisans et cultivateurs d’une confrérie tiennent tête à une armée.|rev+1 c-6
1674|ma/de|trone|Le couronnement de Shivaji|Le maître des forts du Maharashtra se fait roi, selon un rite retrouvé pour lui.|inf+2 L+5 m+6 c+5
1663|18.5,73.85,250|revolte|Un raid de nuit à Pune|Shivaji entre dans la ville avec une noce, et le gouverneur y perd trois doigts.|c-4 o-0.8 rev+1
1699|31.2,76.5,250|culte|Le Khalsa|Guru Gobind Singh demande cinq volontaires de castes différentes et leur donne un même nom.|c+5 inf+1 m+4
1710|30.6,76.4,250|revolte|Banda Singh Bahadur|Il distribue la terre à ceux qui la labourent.|rev+2 c-5
1801|sk|trone|Ranjit Singh, maharadjah|Un homme d’un seul œil rassemble les Sikhs, et nomme ministres des hommes de toutes les religions.|L+6 inf+2 c+5
1739|mu|guerre|Nader Shah à Delhi|Le trône du Paon part sur un chameau.|g:sa>mu o-2.5 c-8
1757|be/mu|guerre|Plassey|Quelques canons, beaucoup de promesses, et un général qui ne bouge pas.|g:gb>be L-10 o-1
1761|ma/mu|guerre|La troisième bataille de Panipat|Deux armées affamées s’attendent depuis des mois.|g:af>ma m-6 c-5
1764|25.6,84,250|guerre|Buxar|Trois princes alliés ne parviennent pas à combattre ensemble.|c-5 o-1 L-4
1780|my|savoir|Les fusées de Mysore|Un tube de fer, de la poudre et un sabre : l’arme effraie les chevaux.|t+1 inf+2 m+6
1799|my|guerre|Seringapatam|Tipu Sultan préfère un jour de tigre à cent ans de mouton.|g:gb>my c-4
1857|28.6,77.2,450|revolte|Le grand soulèvement|Des cipayes marchent sur Delhi et demandent au vieil empereur poète de les conduire.|rev+4 c-12 L-5 o-2
1806|12.9,79.1,160|revolte|La mutinerie de Vellore|Un nouveau couvre-chef, une nuit de juillet et une garnison perdue.|c-6 m-10
1855|24.8,87.4,200|revolte|Le Hul des Santals|Deux frères appellent leurs villages à chasser les usuriers.|rev+1 c-7
1859|23.5,88.8,220|revolte|La révolte de l’indigo|Les paysans du Bengale refusent de semer la plante bleue.|c-7 o-1
1800|9,76.9,200|revolte|Les chefs du Sud|Poligars et rajahs cachent leurs fusils dans la forêt.|rev+1 c-5
1498|11.25,75.8,200|ambassade|Vasco de Gama à Calicut|Ses cadeaux font sourire le zamorin : du sucre, des bonnets et de l’huile.|o+1 rel:ke=pt-5 t+1
1510|pt|guerre|Goa|Albuquerque prend la ville, la perd, puis revient.|g:pt>de o+1
1559|15.5,73.9,160|culte|L’Inquisition à Goa|Le tribunal surveille jusqu’aux cuisines.|c-9 p-4 L+2
1565|vi|guerre|Talikota|Les sultans du Deccan s’allient contre Vijayanagara.|g:de>vi L-6 c-5
1520|vi|savoir|Le roi poète|Krishnadevaraya écrit en télougou et entretient huit éléphants de la littérature.|c+6 rep+3
1512|de/gu|plante|Des piments plein les jardins|Les Portugais ont apporté une graine rouge. En deux générations, elle aura l’air d’avoir toujours été là.|c+5 o+1
1591|17.4,78.5,160|ouvrage|Hyderabad et ses quatre minarets|La cour de Golconde quitte ses murs et trace une ville neuve au bord de la Musi.|urb+1 c+5 o-0.8
1690|16.5,80,220|mine|Les diamants de Kollur|Soixante mille personnes creusent, trient et lavent la terre rouge.|o+3.5
1670|21.2,72.8,200|commerce|Les indiennes à la mode|L’Europe veut des cotons peints qui se lavent sans passer.|o+3 q+7
1615|mu|ambassade|Thomas Roe à la cour|Jahangir s’intéresse aux chiens et aux miniatures anglaises plus qu’au traité.|rel:mu=gb+15 o+1
1612|21.2,72.6,160|guerre|Combat en rade de Surat|Deux navires anglais et quatre galions portugais, sous les yeux des marchands.|rel:gb=pt-25 o-0.3
1690|22.6,88.4,160|commerce|Trois villages sur l’Hooghly|Job Charnock s’installe à Sutanuti sous un grand arbre : c’est le début de Calcutta.|o+1.5 p+5 urb+1
1674|11.9,79.8,120|commerce|Pondichéry|François Martin achète un village de pêcheurs et y trace des rues.|o+1.5 urb+1 rel:fr=vi+5
1741|8.2,77.3,200|guerre|Colachel|Le roi de Travancore bat les Hollandais et engage leur capitaine pour former ses troupes.|m+10 inf+2 rel:tv=nl-20
1784|22.6,88.4,200|savoir|La Société asiatique|William Jones note que le sanskrit, le grec et le latin sont cousins.|t+1 rep+1
1817|22.6,88.4,200|savoir|Le Collège hindou de Calcutta|Des familles du Bengale fondent elles-mêmes une école de sciences et d’anglais.|t+2
1727|26.9,75.8,160|savoir|L’astronome de Jaipur|Jai Singh trace une ville en damier et des cadrans hauts comme des maisons.|t+1 urb+1 rep+2
1853|19,73,200|ouvrage|Le train de Bombay à Thane|Vingt et un coups de canon, quatorze voitures, trente-quatre kilomètres.|o+2 q+5 t+1
1829|gb|reforme|Le sati interdit|Ram Mohan Roy a plaidé pendant dix ans, textes sacrés en main.|c+3 rep+3
1848|18.5,73.85,150|savoir|L’école de Savitribai Phule|Elle enseigne aux filles et emporte un sari de rechange pour les jours où l’on jette de la boue.|t+1 c+3
1865|13,76,350|plante|Le quinquina et le thé|Des plants voyagent en caisses de verre vers les collines du Sud.|o+1.5 p+2
1823|26.8,94.2,250|plante|Le thé d’Assam|Le chef singpho Bessa Gam montre des feuilles que son peuple boit depuis longtemps.|o+2.5 q+4
1671|as|guerre|Saraighat|Lachit Borphukan, malade, se fait porter sur sa barque et bat la flotte moghole.|g:mu>as m+12 c+5
1769|as|revolte|Le soulèvement des Moamoria|Des disciples méprisés prennent la capitale ahom.|rev+2 c-8 L-5
1768|ne|trone|Prithvi Narayan Shah|Le roi de Gorkha entre à Katmandou un jour de fête.|inf+2 L+5 c+3
1814|ne|guerre|La guerre anglo-népalaise|Les assiégeants admirent tant les Gurkhas qu’ils les engageront.|g:gb>ne m+8
1505|la|ambassade|Une tempête pousse les Portugais à Ceylan|On décrit au roi des hommes qui mangent de la pierre et boivent du sang : du pain et du vin.|o+1 rel:la=pt+5
1638|la|ambassade|Kandy appelle les Hollandais|« Donner du gingembre et recevoir du piment », dira le proverbe.|g:nl>pt rel:la=nl+15
1815|la|trone|La convention de Kandy|Les chefs livrent leur roi et gardent leur religion par traité.|L-10 rel:la=gb+15 c-4
1869|7,80.7,200|plante|La rouille du café|Une poudre orange couvre les feuilles de Ceylan. On plantera du thé.|o-2 c-4 f-1
1753|7.3,80.6,160|culte|Des moines venus de Siam|Kandy fait venir d’Ayutthaya de quoi rendre vie à son ordre monastique.|c+7 rel:la=sy+25
1586|ka|guerre|Akbar veut le Cachemire|Les montagnes, le safran et les lacs sont à trois cols de là.|g:mu>ka c-3
1550|ka|art|Habba Khatoun|La paysanne devenue reine chante en cachemiri ce que la cour disait en persan.|c+7
1516|or/su/go|culte|Chaitanya à Puri|Il danse dans les rues en chantant le nom de Krishna, et toutes les castes le suivent.|c+7 L-2
1574|25.3,83,250|art|Tulsidas écrit pour tous|Il raconte l’histoire de Rama dans la langue du marché.|c+7
1540|26.5,74,250|art|Mirabai quitte le palais|La princesse rajpoute chante Krishna sur les routes.|c+5 L-2
1576|ra|guerre|Haldighati|Rana Pratap refuse de se rendre à la cour moghole et dort dans la forêt.|g:mu>ra m+8
1564|go|guerre|La reine Durgavati|Montée sur son éléphant, elle défend le Gondwana elle-même.|g:mu>go m+10
1535|gu|ambassade|Le sultan et le vice-roi|Bahadur Shah cède Diu contre une alliance, puis le regrette.|o+1 rel:gu=pt-10
1555|si|pirates|Le sac de Thatta|Des mercenaires portugais mal payés se paient sur la ville.|p-5 o-1.5 c-6
1783|si|guerre|Halani|Les Talpurs, éleveurs et disciples d’un saint, renversent les Kalhoras.|L-10 c-4 m+4
1784|aw|ouvrage|Le grand Imambara de Lucknow|Le nawab fait bâtir le jour et, dit-on, démolir la nuit, pour que personne ne manque de travail pendant la famine.|urb+1 c+10 o-1.2
1798|ni|ambassade|Une alliance qui coûte cher|Le Nizam loge et paie des troupes anglaises pour sa protection.|o-1 inf+2 rel:ni=gb+25
1887|13,77.6,160|savoir|Des écoles au Mysore|Le maharadjah et ses ministres ouvrent des classes de filles et un collège.|t+1 c+3
# Perse, Caucase, Asie centrale
1721|38.1,46.3,220|seisme|Tabriz s’effondre|Une capitale de caravanes est à terre, et la frontière est toute proche.|p-9 c-7 mur
1780|38.1,46.3,200|seisme|Un hiver de ruines à Tabriz|La secousse frappe la nuit, et le froid fait le reste.|p-9 c-7 mur
1853|29.6,52.5,180|seisme|Chiraz tremble|La ville des poètes perd ses coupoles.|p-6 c-6 mur
1902|40.8,72.3,180|seisme|Le séisme d’Andijan|La ville du coton tombe un matin de décembre.|p-5 c-5 mur
1887|43.25,76.9,180|seisme|Verny détruite|La cathédrale, rebâtie en bois sans un clou, tiendra au séisme suivant.|p-3 c-4 mur
1514|sa/ot|guerre|Tchaldiran|Les canons enchaînés du sultan arrêtent une cavalerie qui se croyait invincible.|g:ot>sa m-6
1555|sa/ot|ambassade|La paix d’Amasya|Cadeaux, pèlerins et frontières : tout est écrit.|paix:sa=ot rel:sa=ot+35 c+4
1598|sa|ouvrage|Ispahan, moitié du monde|Shah Abbas trace une place où l’on joue au polo entre la mosquée et le bazar.|urb+1 c+6 o-1 rep+3
1605|32.6,51.6,200|commerce|La Nouvelle-Djoulfa|Les Arméniens déplacés de force bâtissent un faubourg qui vend la soie jusqu’à Amsterdam.|o+3 q+6 p+5
1602|26.2,50.6,200|guerre|Les perles de Bahreïn|Le shah envoie ses troupes dans l’île des pêcheurs de perles.|g:sa>pt o+0.6
1622|27.1,56.4,180|guerre|La prise d’Ormuz|Perses à terre, navires anglais en mer : la clé du golfe change de main.|g:sa>pt rel:sa=gb+20
1590|sa|reforme|Les esclaves du roi en armes|Géorgiens, Circassiens et Arméniens forment une armée qui ne doit rien aux tribus.|inf+3 L-5 o-0.5
1611|sa|art|Les pages de Reza Abbasi|Reza Abbasi peint des jeunes gens en turban et des vieux penseurs.|c+4 rep+2
1630|29.6,52.5,200|savoir|Mollah Sadra|Il enseigne que toute chose est en mouvement, jusqu’à sa substance.|t+1 c-1
1722|sa|revolte|Les Afghans devant Ispahan|Mahmoud Hotaki assiège la capitale six mois. On y mange le cuir des chaussures.|rev+4 p-8 c-12 L-10
1736|sa|trone|Nader Shah|Un berger devenu général se fait élire roi dans la plaine de Moghan.|inf+3 L-4 m+8 o-0.8
1709|31.6,65.7,220|revolte|Mir Wais à Kandahar|Il revient d’un voyage à La Mecque avec une idée d’indépendance, et invite le gouverneur à dîner.|rev+1 c-6
1747|af/sa|trone|Une couronne de blé|Une assemblée choisit Ahmad Khan, qui avait parlé le moins.|inf+2 L+5 m+5
1842|gb/af|guerre|La retraite de Kaboul|Seize mille personnes partent dans la neige. Un médecin arrive à Jalalabad.|m-10 o-1.5 rep-3
1891|qa|revolte|La révolte du tabac|Un avis religieux suffit : plus personne ne fume, pas même au palais.|o-1 c+4 L-4 rel:qa=gb-15
1906|qa|reforme|Une constitution pour la Perse|Des milliers de bazaris campent dans un jardin d’ambassade jusqu’à obtenir un parlement.|c+9 L-5 t+1
1851|qa|savoir|Dar al-Fonoun|Amir Kabir ouvre une école de sciences, treize jours avant d’être assassiné.|t+2 L-4
1871|qa|secheresse|La grande famine de Perse|Deux hivers sans neige, puis un hiver qui ferme les cols.|d+12 p-13 c-9
1908|32,49.3,160|mine|Une odeur de soufre à Masjed Soleyman|Le télégramme qui arrête les recherches arrive trop tard : l’huile jaillit.|o+4 t+1
1501|39.65,66.97,280|trone|Le dernier des Timourides|Babur n’a pas vingt ans et perd Samarcande pour la deuxième fois.|L-6 rev+1
1583|uz|trone|Abdallah Khan|Il unit les Ouzbeks et sème la route de caravansérails et de citernes.|L+4 o+1.5 q+4
1620|39.65,66.97,160|ouvrage|Les lions du Registan|Un émir de Samarcande fait peindre des soleils à visage humain.|urb+1 c+4 o-0.5
1865|uz|guerre|Tachkent|Le général Tcherniaïev attaque sans en avoir l’ordre.|g:ru>uz c-5
1881|38,58.2,250|guerre|Géok-Tépé|Une forteresse de terre résiste trois semaines aux mines et aux canons.|p-9 c-8
1861|40.4,71.8,350|plante|La fièvre du coton|Les usines lointaines manquent de fibre, et Ferghana remplace son blé.|o+3 f-3 q+4
# Empire ottoman, Arabie, Levant, Égypte
1509|41,29,200|seisme|La petite apocalypse|À Constantinople, minarets et remparts tombent dans la Corne d’Or.|p-7 c-6 mur
1766|41,29,180|seisme|La coupole de Fatih s’écroule|La ville prie trois mois sous des tentes.|p-4 c-5 mur
1688|38.4,27.1,180|seisme|Smyrne à rebâtir|Le port des figues et du coton brûle après la secousse.|p-8 c-6 mur o-0.6
1759|33.7,36,220|seisme|Le séisme de la Bekaa|Damas perd ses minarets, et Baalbek trois de ses colonnes.|p-7 c-6 mur
1822|36.2,37.1,200|seisme|Alep la grise|Les khans de la soie tombent sur leurs marchands.|p-9 c-7 mur o-0.7
1837|32.97,35.5,140|seisme|Safed et Tibériade|La colline s’affaisse, maison sur maison.|p-9 c-6
1660|ot|feu|L’incendie d’Istanbul|Les maisons de bois se transmettent les flammes, et les pompiers sont encore à inventer.|p-4 c-5 o-1
1778|41,29,220|peste|La peste d’Istanbul|On ferme les bains, puis les portes.|p-9 c-6
1791|30,31.2,220|peste|La peste du Caire|Elle emporte Ismaïl Bey et presque toute sa maison.|p-10 c-6
1865|21.4,39.8,250|peste|Le choléra au pèlerinage|Il repart avec les vapeurs de Suez et touche trois continents.|p-7 c-5
1784|30,31.2,330|secheresse|Le Nil trop bas|L’eau ne monte pas jusqu’aux canaux. Les paysans vont vers le Caire.|d+10 p-7 c-8
1694|30,31.2,300|secheresse|La faim au Caire|La foule jette des pierres à la citadelle.|d+8 p-5 c-10
1606|ot|secheresse|Le grand froid d’Anatolie|La sécheresse et la neige vident les villages : on appelle cela la grande fuite.|d+8 p-7 f-3 c-7
1516|ot|guerre|Un sultan regarde vers le Sud|Sélim a promis de marcher sur la Perse, mais ses canons prennent la route de Syrie.|g:ot>mk m+4
1517|21.4,39.8,160|culte|Les clés de La Mecque|Le chérif envoie son fils au Caire porter les clés du sanctuaire au plus fort.|rep+3 c+3 L+2
1520|ot|trone|Soliman|Un prince de vingt-cinq ans qui écrit des vers et relit les lois.|L+5 c+5 rep+2
1545|ot|reforme|Les codes de Soliman|Ebussuud Efendi accorde la loi du sultan et celle de l’islam.|c+6 o+1
1557|41,29,160|ouvrage|Sinan et la Süleymaniye|Cuisines, hôpital et écoles d’abord ; la mosquée, au milieu de tout cela.|urb+1 c+6 rep+3 o-1
1513|ot|savoir|La carte de Piri Reis|Un marin dessine l’Amérique d’après les cartes d’un prisonnier.|t+1 mer+1
1577|41,29,160|savoir|L’observatoire de Taqi al-Din|Des horloges à minutes, une comète, et des ennemis à la cour.|t+1 L-2
1727|ot|savoir|La presse d’Ibrahim Müteferrika|Un Hongrois converti imprime des dictionnaires et des cartes en turc.|t+1
1603|ot|revolte|Les Celali d’Anatolie|Soldats licenciés et étudiants sans poste prennent les routes.|rev+3 c-10 o-1
1622|ot|trone|Le sultan et les janissaires|Osman II voulait une autre armée. Celle qu’il a l’enferme aux Sept Tours.|L-12 m-8
1638|ot|guerre|Bagdad|Mourad IV marche lui-même à la tête de l’armée, habillé en simple soldat.|g:ot>sa m+4
1639|ot/sa|ambassade|Le traité de Qasr-i Chirin|La frontière tracée ce jour-là bougera à peine ensuite.|paix:ot=sa rel:ot=sa+35 c+3
1718|ot|art|L’ère des Tulipes|On paie un bulbe le prix d’un jardin, et des tortues portent des bougies.|c+5 q+4 o-0.8
1730|41,29,120|revolte|Patrona Halil|Un marchand de vêtements d’occasion met fin à la fête.|L-10 c-7 o-1
1793|ot|reforme|Le nouvel ordre|Sélim III crée des régiments à l’européenne, et les anciens renversent leurs marmites.|inf+3 L-8 t+1 o-0.8
1826|ot|reforme|La fin des janissaires|Quelques salves sur une caserne, et un corps vieux de cinq siècles disparaît.|L-5 m-6 t+1 c+4
1839|ot|reforme|L’édit de Gülhane|Vie, honneur et biens garantis à tous les sujets, quelle que soit leur religion.|c+7 rep+4 L-3
1876|ot|reforme|Une constitution à Istanbul|Le parlement se réunit, pose des questions et sera vite renvoyé.|c+5 L-5
1798|30.5,31,250|guerre|Bonaparte en Égypte|Des soldats en laine, cent soixante savants et une pierre gravée.|t+1 c-8 o-1
1811|30,31.2,160|trone|Le dîner de la citadelle|Méhémet Ali invite les chefs mamelouks à une cérémonie. La porte se referme.|L-6 o+1.5 rep-4 c-2
1821|30.2,31.1,250|plante|Le coton à longue fibre|Louis Jumel en remarque un plant dans un jardin du Caire.|o+3 q+4 f-1
1869|30.5,32.3,200|ouvrage|Le canal de Suez|Dix ans de pelles, de corvées et de machines, puis un cortège de navires.|o+4 q+6 p-2
1881|30,31.2,250|revolte|Ourabi le paysan|Un colonel né dans un village parle au nom des Égyptiens.|rev+1 c-5 L-6
1511|30,31.2,160|commerce|Le café fait parler|On l’interdit à La Mecque, on le rétablit au Caire, et les maisons où l’on en boit ne désemplissent pas.|o+1.5 c+4
1720|15,43.8,250|commerce|Moka au sommet|L’Europe ne jure que par le café du Yémen, et Java commence à en planter.|o+3 q+6
1597|ye/ot|revolte|L’imam Qasim au Yémen|Il prêche de village en village et descend des montagnes contre les pachas.|rev+2 c-6
1650|om|guerre|Mascate reprise|L’imam Sultan bin Saif chasse les Portugais et garde leurs navires.|g:om>pt mer+2 m+6
1746|24.7,46.6,300|culte|Le pacte de Dariya|Mohammed ben Saoud et un prédicateur, Ibn Abd al-Wahhab, se prêtent serment.|inf+1 L+2 c-4
1803|21.4,39.8,200|revolte|Les lieux saints changent de gardiens|Les hommes du Nedjd entrent à La Mecque et abattent des coupoles.|rev+1 c-8
# Afrique de l'Est
1527|ad|guerre|L’imam Ahmad Gragn|Il unit les Somalis et les Afars et marche vers les hauts plateaux.|g:ad>et inf+2 m+6
1541|et|ambassade|Les mousquets de Cristóvão da Gama|Quatre cents Portugais montent de Massaoua, avec le fils du navigateur à leur tête.|inf+2 rel:et=pt+25 t+1
1543|et|guerre|Wayna Daga|Une seule balle, et l’armée de l’imam se disperse.|m+10 c+5 L+3
1520|et|ambassade|Le prêtre Jean existe|Francisco Álvares passe six ans à la cour et décrit chaque église.|rep+3 rel:et=pt+20
1567|9.3,42.1,100|ouvrage|Les murs de Harar|L’émir Nur ibn Mujahid entoure la ville de remparts et de cinq portes.|urb+1 c+4 o-0.5
1550|7.5,39.5,350|revolte|Les Oromo montent vers le nord|Organisés en classes d’âge, éleveurs et cavaliers s’installent sur les plateaux.|p+7 rev+2 c-3
1636|12.6,37.45,130|ouvrage|Gondar|Fasiladas choisit une capitale en pierre, avec des bains que l’on remplit une fois l’an.|urb+1 c+5 rep+2 o-0.8
1622|et|culte|Le roi se fait catholique|Susneyos suit les jésuites, les campagnes refusent, et il finira par abdiquer.|rev+1 c-10 L-7
1632|et|culte|La vieille foi rétablie|Fasiladas rappelle les prêtres et renvoie les jésuites.|c+9 L+4 rel:et=pt-25
1681|et|savoir|Une histoire de l’Éthiopie à Francfort|Hiob Ludolf publie ce que le moine Gorgoryos lui a appris.|t+1 rep+2
1769|et|trone|Le temps des princes|Les empereurs changent à chaque saison, et les seigneurs restent.|rev+3 L-10 c-4
1855|et|trone|Téwodros II|Un chef de bande bat un à un les seigneurs et rêve d’une armée payée.|inf+2 L+2 t+1 o-0.5
1889|et|peste|La peste bovine|Neuf bœufs sur dix meurent. Sans labour, la faim vient vite.|f-7 p-10 c-9 d+8
1896|et|guerre|Adoua|Cent mille hommes se lèvent à l’appel de Ménélik et de Taytu.|m+15 c+8 rep+5 inf+2
1886|9.03,38.74,160|ouvrage|Une fleur nouvelle|L’impératrice Taytu aime des sources chaudes et y fait bâtir une maison : Addis-Abeba.|urb+1 p+4 c+4
1880|13.5,39.5,250|trone|Yohannes et ses rivaux|Trois rois, une couronne, et l’Égypte à la frontière.|L-5 inf+1
1505|-6.2,39.2,420|guerre|La flotte d’Almeida|Kilwa puis Mombasa voient arriver des bombardes.|o-1 c-7 p-3 mur
1589|-4.05,39.67,220|guerre|Les corsaires de Mombasa|Un amiral ottoman, une flotte portugaise et une armée venue de l’intérieur se croisent devant l’île.|p-7 c-6 o-0.6
1593|-4.05,39.67,120|ouvrage|Le fort Jésus|Il a la forme d’un homme couché, vu du ciel.|mur+1 c-3 o-0.4
1696|sw/om|guerre|Un siège de trois ans|Les Omanais attendent devant Mombasa, et la fièvre tient les deux camps.|g:om>pt c-3
1840|-6.16,39.2,200|commerce|Le sultan s’installe à Zanzibar|Saïd fait planter des girofliers et déplace sa cour au soleil des alizés.|o+3 q+6 urb+1
1873|-6.16,39.2,200|reforme|Le marché aux esclaves fermé|Une cathédrale est bâtie sur la place où l’on vendait des gens.|c+6 rep+3 o-1
1905|-9,38,380|revolte|Maji-Maji|Une eau sacrée doit changer les balles en pluie. Vingt peuples refusent de semer le coton de force.|rev+2 p-7 c-9
1896|-1.3,36.8,350|ouvrage|Le chemin de fer de l’Ouganda|Trente-deux mille ouvriers venus d’Inde, et deux lions à Tsavo.|o+2 q+4 p+2
1821|15.6,32.5,300|guerre|Les canons sur le Nil|Les troupes d’Égypte remontent les cataractes à la recherche d’or et de soldats.|p-5 c-8 o-1
1881|13.2,32.7,400|revolte|Le Mahdi|Mohammed Ahmed appelle les tribus du Soudan depuis l’île d’Aba.|rev+3 c-8 o-1
1504|15.6,32.5,350|trone|Les sultans de Sennar|Les Funj et les Arabes de la plaine s’entendent pour régner ensemble.|L+4 c+5 urb+1
1700|-8,33,450|plante|Le manioc et le maïs|Venus d’Amérique par les ports, ils entrent dans les jardins de l’intérieur.|f+5 p+6 c+2
`.split('\n').filter((l) => l && l[0] !== '#').map((l) => { const [an, ou, fam, titre, texte, fx] = l.split('|'); return { an: Number(an), ou, fam, titre, texte, fx }; });
