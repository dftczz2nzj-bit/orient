// Les grands tournants : chutes, naissances et partages de royaumes, et secousses du commerce mondial (engine/tournants.js).
// Une ligne : [clé, année, genre, qui, de qui, zone, titre, texte]. zone : [lat min, lat max, lon min, lon max] ou null pour tout le royaume.
// prend : « qui » prend la zone à « de qui » (un ou plusieurs) · nait : « qui » se détache · eclate : la zone de « de qui » devient libre · succede : « qui » remplace « de qui » · vassal : « de qui » passe sous la protection de « qui » · union / rompt : alliance nouée ou défaite
// monde : [[royaumes, nature or ou viv, force par mois], …, années]
const T = `
moghols|1526|nait|mu|su|24,40,70,81|Panipat : Babur fonde l’Empire moghol|Douze mille hommes, des canons liés par des lanières, et le sultanat de Delhi perd son roi et ses villes.
ottomans_egypte|1516|prend|ot|mk||La chute des Mamelouks|Marj Dabiq, puis Le Caire. Deux siècles et demi de sultanat finissent sous les canons ottomans.
chaldiran_tabriz|1534|prend|ot|sa|29,37.6,41,46.6|Bagdad devient ottomane|Soliman entre dans la ville des califes sans que le shah livre bataille.
bagdad_sa|1623|prend|sa|ot|29,37.2,42.5,48.5|Shah Abbas reprend Bagdad|Un officier ouvre les portes, et la Mésopotamie change de prière du vendredi.
bagdad_ot|1638|prend|ot|sa|29,37.2,41,46.6|Bagdad, encore|Mourad IV reprend la ville après quarante jours de siège.
yemen_ot|1538|prend|ot|ye||Le Yémen ottoman|Une flotte partie de Suez pour l’Inde prend Aden au passage.
yemen_libre|1635|nait|ye|ot|11,17.8,42,50|L’imamat chasse les pachas|Les derniers soldats ottomans embarquent à Moka.
talikota|1565|prend|de|vi|13.6,20,73,82|La fin de Vijayanagara|Les sultans du Deccan s’unissent une seule fois. La capitale est vidée pendant cinq mois.
vijaya_fin|1614|eclate||vi|8,13.6,74,81|Les Nayaks ne répondent plus|Madurai, Tanjore et Gingee gardent leurs impôts pour elles.
gujarat_mu|1573|prend|mu|gu||Akbar prend le Gujarat|Huit cents kilomètres en onze jours à dos de chameau, et la mer s’ouvre à l’empire.
bengale_mu|1576|prend|mu|be||Le Bengale moghol|Daoud Khan perd la bataille de Rajmahal, et l’empire gagne son grenier.
cachemire_mu|1586|prend|mu|ka||Le Cachemire aux Moghols|Le dernier sultan part en exil au Bihar.
sind_mu|1591|prend|mu|si||Le Sind aux Moghols|Akbar, né à Umarkot, récupère le pays de sa naissance.
gond_mu|1564|prend|mu|go||Le Gondwana soumis|Après la reine Durgavati, les forts tombent un à un.
rajput_mu|1568|vassal|mu|ra||Les Rajputs au service de l’empire|Chittor est tombée. Les autres princes préfèrent les mariages et les hauts commandements.
orissa_be|1568|prend|be|or||L’Orissa perdue|Kalapahar descend jusqu’à Puri avec l’armée du Bengale.
sur|1540|succede|su|mu||Sher Shah chasse Humayun|L’empereur moghol passe le désert avec une poignée de fidèles et une femme enceinte.
sur_fin|1555|succede|mu|su||Le retour des Moghols|Quinze ans d’exil, puis Delhi. Humayun n’en profitera que six mois.
deccan_mu|1687|prend|mu|de||Bijapur et Golconde tombent|Aurangzeb conquiert tout, et ne rentrera jamais chez lui.
marathes|1674|nait|ma|de/mu|15.3,20.6,72.7,75.8|La naissance de l’État marathe|Shivaji se fait couronner à Raigad. Ses forts ne dépendent plus de personne.
rajputs_libres|1708|nait|ra|mu|24,29.5,70,76.6|Les Rajputs reprennent leurs clés|Trois maisons rivales jurent de ne plus obéir à Delhi.
bengale_nawab|1717|nait|be|mu|21,26.6,85,92.6|Le nawab du Bengale|Murshid Quli Khan envoie encore le tribut, mais plus les comptes.
carnatic|1710|nait|pr|mu/de/vi|10,15.5,77.8,80.8|Le nawab d’Arcot|Un gouverneur moghol oublie de rentrer.
awadh|1722|nait|aw|mu|25.4,28.6,79.4,83.6|L’Awadh à part|Saadat Khan gouverne pour l’empereur, puis pour lui-même.
nizam|1724|nait|ni|mu/de|15,20.6,75.9,81.5|Le Nizam s’installe à Hyderabad|Le plus habile ministre de Delhi préfère le Deccan.
mysore|1761|nait|my|vi/mu/ma/de/pr|11,15,74.4,78|Haidar Ali prend Mysore|Un soldat qui ne sait pas lire retient tout, et prend le pouvoir.
sikhs|1799|nait|sk|mu/af/ma|29.8,34.6,70.6,76.8|L’empire de Lahore|Ranjit Singh entre dans la ville, et les douze confréries sikhes n’en font plus qu’une.
travancore|1741|nait|tv|ke|8,9.7,76,78|Le Travancore|Marthanda Varma dépose son épée devant son dieu et règne en son nom.
afghans|1747|nait|af|sa/mu/uz/qa|30,36.8,61,71.6|La naissance de l’Afghanistan|Nader Shah est mort. Ses cavaliers afghans rentrent avec le trésor et choisissent un roi.
qajars|1794|succede|qa|sa||Les Qajars|Agha Mohammad Khan règle ses comptes avec les Zand et installe sa cour à Téhéran.
ispahan|1722|eclate||sa|31,37,57,66|L’empire safavide se défait|Ispahan capitule, et les provinces de l’Est cessent d’obéir.
caucase_ru|1813|prend|ru|qa/sa|38.9,43,43,50.5|Le Caucase devient russe|Par le traité de Golestan, la Perse perd Bakou et Gandja.
mandchous|1616|nait|mc|mg|41,50,120,135|Nurhaci unit les Mandchous|Huit bannières et une écriture neuve, derrière la Grande Muraille.
pekin_1644|1644|prend|mc|mg|34.5,45,100,125|Pékin tombe|Un rebelle prend la ville, un général ouvre la passe, et les Mandchous restent.
fin_ming|1662|prend|mc|mg||La fin des Ming|Le dernier prétendant est livré par les Birmans.
mongols_qing|1691|prend|mc|mn||Les Khalkhas se rallient aux Qing|À Dolon Nor, les khans se prosternent pour être protégés des Dzoungars.
coree_qing|1637|vassal|mc|jo||La Corée change de suzerain|Le roi s’incline neuf fois dans la neige, sur la rive de la Han.
tibet_qing|1720|vassal|mc|ti||Des résidents à Lhassa|Une armée ramène le septième dalaï-lama, et laisse une garnison.
dzoungars|1757|prend|mc|dz||La fin des Dzoungars|Le dernier empire des steppes disparaît en deux campagnes et une épidémie.
amour_ru|1860|prend|ru|mc|42.5,55,130,142|La Russie au bord du Pacifique|Un traité signé dans un Pékin occupé. On fonde Vladivostok.
taiwan_ja|1895|prend|ty|mc|21.8,25.5,119.9,122.2|Taïwan cédée au Japon|Les notables de l’île proclament une république qui dure cinq mois.
oda|1560|nait|od|ak|34.5,35.7,136,137.6|Oda Nobunaga surprend le Japon|À Okehazama, trois mille hommes et un orage viennent à bout d’une grande armée.
takeda_fin|1582|prend|od|ta||La fin des Takeda|La plus belle cavalerie du Japon avait chargé contre des arquebuses.
tokugawa|1603|succede|ty|ak/od/ho/ta/ue/dt/mr/sm||Le Japon réuni|Après Sekigahara, un seul homme distribue les fiefs. La paix durera deux siècles et demi.
ryukyu_sm|1609|vassal|sm/ty|ry||Ryūkyū sous tutelle|Le royaume envoie désormais deux tributs et n’en parle à personne.
ryukyu_fin|1879|prend|ty|ry||Okinawa|Le dernier roi quitte Shuri en palanquin.
coree_ja|1910|prend|ty|jo||L’annexion de la Corée|L’empereur refuse de signer. Ses ministres signent.
siberie|1582|nait|ru|kz/uz|52,62,58,82|Les cosaques en Sibérie|Le khanat de Koutchoum tombe, et la Russie met un pied en Asie.
kazakhs_ru|1847|prend|ru|kz||La steppe kazakhe devient russe|Kenessary, dernier khan, avait tenu dix ans.
ouzbeks_ru|1868|prend|ru|uz||Samarcande aux Russes|La ville de Tamerlan ouvre ses portes au général Kaufmann.
malacca_nl|1641|prend|nl|pt|1,4,101,104|Malacca change de maître|Cinq mois de siège, la faim et la peste : les Hollandais héritent d’une ville vide.
bagan|1539|prend|bm|sy|14.8,20.5,92,99|Pégou aux Birmans|Les villes môns du delta passent à Taungû.
ayutthaya|1767|prend|bm|sy|15.5,21,98,105|La chute d’Ayutthaya|Quatre siècles de capitale brûlent en une nuit. Un général sort des lignes avec cinq cents hommes.
bangkok|1782|prend|sy|bm|13,20.6,98,106|Le Siam renaît|Taksin, puis Rama Ier, repoussent les Birmans et bâtissent une capitale neuve.
siam_birmanie|1564|vassal|bm|sy||Le Siam vassal|Quatre éléphants blancs et un prince en otage.
laos|1707|eclate||lx|13,18.5,100,108|Le Lan Xang se brise|Le royaume du million d’éléphants se partage en trois.
dai_viet|1627|eclate||dv|8,17.6,103,110|Deux Vietnam|Les Nguyễn cessent d’envoyer l’impôt et dressent un mur à Đồng Hới.
cambodge_sy|1594|vassal|sy|kh||Le Cambodge sous le Siam|Lovek est tombée, et le roi a fui au Laos.
aceh_ml|1629|prend|ac|ml|3.5,7,99,104|Aceh prend la côte malaise|Iskandar Muda ramène à Sumatra des milliers d’habitants de Kedah et de Perak.
mataram|1625|prend|jv|bt|-8,-6.4,107.5,114|Mataram unit Java|Surabaya cède quand la rivière est détournée.
batavia|1619|nait|nl|bt/jv|-6.8,-5.7,106.2,107.6|La naissance de Batavia|Jan Pieterszoon Coen brûle Jayakarta et trace des canaux comme à Amsterdam.
ambon|1605|prend|nl|pt/tn|-5,0,126,131|Ambon aux Hollandais|Le fort portugais se rend sans tirer. Le girofle change de drapeau.
makassar|1669|prend|nl|bg||La fin de Gowa|Les marchands de Makassar partent en mer, jusqu’au Siam.
banten_nl|1684|vassal|nl|bt||Banten sous contrat|Un fils appelle la Compagnie contre son père.
java_nl|1830|prend|nl|jv||Java hollandaise|Diponegoro est arrêté pendant une négociation.
aceh_nl|1904|prend|nl|ac||La fin du sultanat d’Aceh|Trente ans de guerre, et Cut Nyak Dhien se bat encore.
surat_gb|1612|nait|gb|mu/gu|20.4,21.6,72,73.4|Les Anglais à Surat|Une maison, un entrepôt et un permis de l’empereur.
pondichery|1674|nait|fr|vi/de/mu/pr|11.4,12.4,79.2,80.3|Les Français à Pondichéry|François Martin débarque avec soixante hommes et des graines.
union_iberique|1580|union|es|pt||Un seul roi à Madrid et à Lisbonne|Les ennemis de l’Espagne deviennent ceux du Portugal, et ses comptoirs avec.
restauration|1640|rompt|es|pt||Lisbonne reprend sa couronne|Une matinée suffit. Il faudra dix mois pour que Goa l’apprenne.
ormuz_sa|1622|prend|sa|pt|26,28,55.5,58|Ormuz perdue pour le Portugal|La perle du golfe devient un désert de sel, et Bandar Abbas un port.
ceylan_nl|1658|prend|nl|pt|5.5,10,79.5,82|Ceylan aux Hollandais|Jaffna est le dernier fort portugais à tomber.
kerala_nl|1663|prend|nl|pt|8,12.6,74.5,77|Cochin aux Hollandais|Le poivre du Malabar change de facture.
mascate|1650|prend|om|pt|20,26.5,54,60.5|Mascate aux Omanais|Une flotte arabe naît des navires pris au port.
swahili_om|1698|prend|om|sw/pt|-11,0.5,38.5,43|Les Omanais sur la côte swahilie|Après trente-trois mois, treize hommes vivants rendent le fort Jésus.
adal_et|1529|prend|ad|et|5,12.5,39,44|L’Adal déferle sur l’Éthiopie|À Chembra Kouré, l’imam Ahmad bat l’armée du négus.
et_adal|1543|prend|et|ad|8,12.5,39,42|L’Éthiopie se relève|L’imam est mort, et les hauts plateaux reprennent leurs églises une à une.
princes_et|1769|eclate||et|5,13.9,36,42|Le Temps des princes|Chaque province a son seigneur, et le roi des rois n’a plus que son palais.
negus_neuf|1889|prend|et|ad/mk/ot|5,12.5,38,44|Ménélik agrandit l’empire|Harar, le Kaffa et l’Ogaden entrent dans l’Éthiopie moderne.
plassey|1757|prend|gb|be||Le Bengale à la Compagnie|Une société de marchands lève l’impôt de trente millions de personnes.
carnatic_gb|1801|prend|gb|pr||Le Carnatic annexé|On découvre des lettres, et un nawab de trop.
mysore_gb|1799|prend|gb|my||La chute de Tipu Sultan|Seringapatam est prise d’assaut en plein midi.
ceylan_gb|1796|prend|gb|nl|5.5,10,79.5,82|Ceylan aux Anglais|La Hollande est occupée par la France : Londres prend ses ports en garde.
kandy|1815|prend|gb|la||Le dernier roi de Kandy|Les chefs signent, et un moine arrache le drapeau hissé trop tôt.
marathes_gb|1818|prend|gb|ma||La fin des Marathes|Le peshwa reçoit une pension au bord du Gange.
nizam_gb|1798|vassal|gb|ni||Hyderabad sous protection|Le premier grand prince à signer l’alliance subsidiaire.
rajputs_gb|1818|vassal|gb|ra||Les Rajputs signent avec Londres|Un résident s’installe dans chaque capitale.
travancore_gb|1795|vassal|gb|tv||Le Travancore sous traité|La peur de Tipu fait signer vite.
sind_gb|1843|prend|gb|si||Le Sind annexé|On prête au général Napier un jeu de mots en latin.
sikhs_gb|1849|prend|gb|sk||La fin de l’empire sikh|Un prince de dix ans signe et donne le Koh-i-Noor.
awadh_gb|1856|prend|gb|aw||L’Awadh annexé|Wajid Ali Shah part pour Calcutta avec ses musiciens, et ses soldats sans travail.
assam_gb|1826|prend|gb|as/bm|24,28.5,89.8,97|L’Assam aux Anglais|Par le traité de Yandabo, la Birmanie renonce à la vallée.
birmanie_gb|1885|prend|gb|bm||La fin du royaume birman|Le roi Thibaw quitte Mandalay dans un char à bœufs.
malaisie_gb|1874|vassal|gb|ml||Un résident à Perak|Pangkor : on demandera son avis sur tout, sauf la religion et la coutume.
egypte_gb|1882|prend|gb|ot|22,31.7,29,35|L’Égypte occupée|Tell el-Kébir se joue en une heure. L’occupation devait être provisoire.
oman_partage|1861|eclate||om|-11,0.5,38,43|Zanzibar se sépare d’Oman|Deux frères, deux sultanats et un arbitrage.
cochinchine|1862|prend|fr|dv|8,12,103,109.5|La Cochinchine française|Saïgon cédée, le delta suivra.
cambodge_fr|1863|vassal|fr|kh||Le Cambodge sous protectorat|Norodom signe pour échapper à deux voisins.
tonkin|1885|prend|fr|dv||L’Annam et le Tonkin|Le jeune empereur Hàm Nghi prend le maquis.
laos_fr|1893|prend|fr|lx/sy|13.9,22.5,101.8,107|Le Laos aux Français|Des canonnières remontent jusqu’au palais de Bangkok.
la_mecque_ot|1517|vassal|ot|hj||La Mecque reconnaît Istanbul|Le sultan se dira serviteur des deux lieux saints.
philippines|1571|prend|es|br|12,19,119,125|Manille espagnole|Rajah Sulayman perd sa palissade et ses canons.
kandahar_mu|1595|prend|mu|sa|30.5,33,64,67.6|Kandahar passe aux Moghols|Son gouverneur, fâché avec le shah, apporte les clés lui-même.
kandahar_sa|1622|prend|sa|mu|30.5,33,64,67.6|Kandahar repasse à la Perse|La ville changera douze fois de mains.
`.trim().split('\n').map((l) => { const [id, an, genre, a, b, z, titre, texte] = l.split('|'); return { id, an: Number(an), genre, a: a ? a.split('/') : [], b: b ? b.split('/') : [], z: z ? z.split(',').map(Number) : null, titre, texte }; });
const M = [
  ['cap', 1530, [[['pt'], 'or', 0.14], [['mk', 'ot', 'ye', 'hj', 'gu'], 'or', -0.07]], 12, 'Les épices font le tour de l’Afrique', 'La route du Cap coupe Alexandrie et Le Caire du poivre. Les caravanes attendent des navires qui ne viennent plus.'],
  ['potosi', 1575, [[['mg', 'es'], 'or', 0.1], [['ot', 'sa'], 'or', -0.05]], 12, 'L’argent des Amériques', 'Il passe par Manille et finit en Chine. Ailleurs, les prix montent et les soldes ne suivent pas.'],
  ['sans_argent', 1640, [[['mg', 'mc', 'es', 'ot', 'mu', 'pt'], 'or', -0.1]], 6, 'L’argent ne vient plus', 'Les galions se perdent, le Japon ferme ses ports, et tous les empires manquent de monnaie en même temps.'],
  ['glace', 1645, [[30, 'viv', -0.3]], 5, 'Le petit âge glaciaire', 'Étés sans soleil et hivers sans fin : au nord du trentième parallèle, les récoltes se perdent d’année en année.'],
  ['compagnies', 1612, [[['nl', 'gb'], 'or', 0.12], [['pt', 'es'], 'or', -0.07]], 10, 'Le temps des compagnies', 'Des marchands réunissent leur capital pour vingt ans, et arment des flottes que les rois n’ont pas.'],
  ['caravanes', 1700, [[['uz', 'dz', 'kz', 'sa', 'ti'], 'or', -0.08], [['ru', 'gb', 'nl'], 'or', 0.05]], 12, 'Les caravanes se taisent', 'La mer coûte moins cher que le désert. Boukhara et Samarcande perdent leurs marchands de loin.'],
  ['epices_fin', 1720, [[['nl', 'tn', 'bt'], 'or', -0.08], [['ye', 'fr', 'gb'], 'or', 0.05]], 10, 'Le poivre ne vaut plus rien', 'L’Europe préfère le café, le thé et les étoffes. Les entrepôts d’épices se vident à perte.'],
  ['manchester', 1815, [[['mu', 'be', 'ma', 'my', 'ni', 'ra', 'aw', 'pr', 'tv', 'gu'], 'or', -0.1], [['gb'], 'or', 0.12]], 12, 'Les cotons de Manchester', 'Des machines filent plus vite que cent villages. Les tisserands de l’Inde posent leurs navettes.'],
  ['opium', 1825, [[['mc'], 'or', -0.09], [['gb'], 'or', 0.1]], 10, 'L’argent quitte la Chine', 'L’opium paie le thé. Pour la première fois depuis des siècles, la monnaie coule dans l’autre sens.'],
  ['suez', 1869, [[['gb', 'fr', 'hj', 'ot'], 'or', 0.1], [['om', 'ye'], 'or', -0.06]], 12, 'Suez raccourcit le monde', 'Londres et Bombay se rapprochent de sept mille kilomètres. Les vapeurs remplacent les voiliers de mousson.'],
  ['krach', 1873, [[['gb', 'fr', 'nl', 'ru', 'ot', 'es', 'ty'], 'or', -0.1]], 5, 'La grande déflation', 'Une banque tombe à Vienne, puis les prix tombent partout. La Sublime Porte ne paie plus ses créanciers.'],
  ['caoutchouc', 1908, [[['gb', 'nl', 'fr', 'ml'], 'or', 0.12]], 10, 'La fièvre du caoutchouc', 'Des graines du Brésil, semées à Singapour, habillent les roues du monde entier.'],
  ['choc_soie', 1720, [[['mc', 'jo', 'ty'], 'or', 0.08]], 8, 'La Chine à la mode', 'Porcelaine, laque, thé et soie : l’Europe entière veut vivre dans un paravent.'],
  ['the_noir', 1784, [[['mc'], 'or', 0.1], [['gb'], 'or', 0.06]], 10, 'Londres baisse la taxe sur le thé', 'De cent dix-neuf à douze et demi pour cent : les contrebandiers se reconvertissent.'],
].map(([id, an, L, ans, titre, texte]) => ({ id, an, genre: 'monde', L, ans, titre, texte, a: [], b: [] }));
// Confréries : l'une s'efface, l'autre prend ses places marchandes. [clé, année, ancienne, nouvelle ('' : personne), zone, part des places perdues, titre, texte]
const C = [
  ['djoulfa', 1605, '', 'armeniens', [25, 40, 44, 62], 1, 'Les Arméniens de Djoulfa prennent la soie', 'Déplacés par le shah, ils reçoivent le monopole de la soie et des maisons dans chaque port.'],
  ['expulses', 1516, '', 'juifs', [30, 42, 26, 45], 1, 'Les exilés d’Espagne ouvrent boutique', 'Médecins, imprimeurs et changeurs s’installent dans les ports du Levant.'],
  ['cochin_juifs', 1565, 'marakkars', 'juifs', [8, 13, 74, 78], 0.6, 'La rue des bijoutiers de Cochin', 'Le raja donne un terrain contre son palais, et le poivre change de mains.'],
  ['kunjali', 1600, 'marakkars', 'banians', [8, 23, 70, 78], 0.7, 'La chute de Kunjali Marakkar', 'Le zamorin et les Portugais s’allient contre le dernier amiral de Calicut. Ses marins perdent leurs ports.'],
  ['hokkiens_manille', 1572, '', 'chinois', [-9, 20, 95, 127], 1, 'Les jonques d’Amoy partout', 'Chaque mousson amène des maçons, des libraires et des épiciers dans les ports du Sud.'],
  ['massacre_batavia', 1740, 'chinois', 'bugis', [-9, 5, 95, 125], 0.6, 'Les Hokkiens quittent Java', 'Après les massacres, les survivants ferment boutique, et les Bugis reprennent le cabotage.'],
  ['bugis_diaspora', 1670, '', 'bugis', [-6, 7, 99, 125], 1, 'La dispersion des Bugis', 'Makassar est tombée : ses marins s’installent à Riau, à Bornéo et sur la côte malaise.'],
  ['parsis_bombay', 1736, 'banians', 'parsis', [17.5, 23.5, 70, 74.5], 0.7, 'Les Parsis à Bombay', 'Un charpentier nommé Wadia quitte Surate pour un chantier naval. Les Banians le suivront trop tard.'],
  ['parsis_chine', 1830, 'armeniens', 'parsis', [20, 25, 110, 120], 1, 'Les Parsis à Canton', 'Jamsetjee Jejeebhoy expédie coton et opium sur ses propres navires.'],
  ['hadramis_java', 1750, '', 'hadramis', [-9, 7, 95, 120], 1, 'Les sayyids du Hadramaout', 'Ils débarquent en marchands et deviennent gendres, conseillers, parfois sultans.'],
  ['hadramis_hyd', 1800, 'multanis', 'hadramis', [15, 20, 74, 82], 0.5, 'Des Hadramis à Hyderabad', 'Gardes du palais le jour, prêteurs le soir.'],
  ['multanis_perse', 1620, 'armeniens', 'multanis', [25, 37, 48, 68], 0.5, 'Les changeurs de Multan en Perse', 'Douze mille, dit un voyageur. Ils prêtent à ceux qui vendaient.'],
  ['shikarpur', 1770, 'multanis', 'boukhariotes', [30, 42, 58, 72], 0.5, 'La route de Kaboul se dérobe', 'Les maisons de Multan se replient sur Shikarpur, et Boukhara reprend ses caravanes.'],
  ['boukhara_sib', 1595, '', 'boukhariotes', [45, 58, 55, 90], 1, 'Les Boukhariotes en Sibérie', 'Le tsar leur offre des terres et des exemptions pour qu’ils amènent leurs étoffes.'],
  ['boukhara_fin', 1868, 'boukhariotes', 'juifs', [36, 46, 58, 75], 0.5, 'Boukhara perd ses privilèges', 'Sous la loi russe, d’autres marchands obtiennent enfin le droit d’acheter des maisons.'],
  ['huis_yunnan', 1680, '', 'huis', [21, 29, 97, 106], 1, 'Les caravanes huis du Yunnan', 'Mules, cloches et fer-blanc : elles relient Dali à Mandalay et à Chiang Mai.'],
  ['huis_1873', 1873, 'huis', 'chinois', [21, 41, 97, 110], 0.7, 'Les caravansérails vides', 'Après la répression, les marchés du Nord-Ouest et du Yunnan changent de tenanciers.'],
  ['banians_zanzibar', 1830, 'hadramis', 'banians', [-11, 3, 38, 43], 0.7, 'Les Banians tiennent la douane de Zanzibar', 'Jairam Shivji afferme les taxes, et le sultan lui emprunte.'],
  ['banians_moka', 1650, 'hadramis', 'banians', [11, 27, 42, 60], 0.5, 'Les courtiers banians de Moka', 'Pas une balle de café ne se vend sans eux.'],
  ['armeniens_ruine', 1747, 'armeniens', 'multanis', [28, 42, 44, 62], 0.8, 'La Nouvelle-Djoulfa pillée', 'Les taxes de Nader Shah font fuir les grandes familles vers l’Inde, Venise et Astrakhan.'],
  ['armeniens_madras', 1690, 'marakkars', 'armeniens', [10, 24, 78, 91], 0.5, 'Les Arméniens à Madras et Calcutta', 'La Compagnie leur promet une église dès qu’ils seront quarante.'],
  ['cantonais', 1850, 'chinois', 'chinois', [-5, 12, 98, 110], 0, 'Les sociétés de Penang et de Singapour', 'Hokkiens et Cantonais se disputent l’étain, et s’organisent mieux que l’administration.'],
].map(([id, an, k1, k2, z, part, titre, texte]) => ({ id: `c_${id}`, an, genre: 'reseau', k1, k2, z, part, titre, texte, a: [], b: [] }));

// Factions de cour : l'une tombe, l'autre prend sa place. [clé, année, royaumes, ancienne, nouvelle ('' : personne), titre, texte]
const F = [
  ['mamelouks_citadelle', 1811, 'ot/mk', 'ar_mamelouks', 'ar_porte', 'Les Mamelouks massacrés', 'Une invitation à la citadelle, une porte qui se ferme. Des scribes prennent leurs bureaux.'],
  ['mamelouks_rang', 1517, 'ot/mk', 'ar_mamelouks', 'ar_janissaires', 'Les janissaires au Caire', 'Les cavaliers achetés enfants cèdent la citadelle aux fusiliers du sultan.'],
  ['heureux', 1826, 'ot', 'ar_janissaires', 'ar_porte', 'L’Heureux Événement', 'Le corps des janissaires est dissous en une journée. La Porte gouverne seule.'],
  ['kira', 1600, 'ot', 'ar_kiras', 'ar_noirs', 'La chute d’Esperanza Malchi', 'Les cavaliers, payés en mauvaise monnaie, s’en prennent à la messagère du harem. Les eunuques gardent désormais les portes.'],
  ['harem_haut', 1623, 'ot', 'ar_beys', 'ar_harem', 'Le sultanat des femmes', 'Kösem gouverne pour un fils de onze ans, et les princes attendent dans leur cage dorée.'],
  ['kopru', 1656, 'ot', 'ar_harem', 'ar_porte', 'Les Köprülü', 'Un vieux vizir accepte le poste à une condition : que personne ne le contredise.'],
  ['ghulams', 1590, 'sa', 'pe_qizilbash', 'pe_mirzas', 'Les Qizilbash écartés', 'Shah Abbas retire les provinces aux chefs de tribus et nomme des administrateurs.'],
  ['soufis_sa', 1615, 'sa', 'pe_soufis', 'pe_mirzas', 'Les soufis perdent le palais', 'Ils avaient fait les shahs. On les emploie désormais comme gardiens de prison.'],
  ['zenana', 1611, 'mu', 'pe_timurides', 'pe_zenana', 'Nur Jahan', 'La monnaie porte son nom, et les princes du sang demandent audience à sa famille.'],
  ['aurangzeb_poetes', 1668, 'mu', 'pe_poetes', 'pe_soufis', 'Aurangzeb renvoie les musiciens', 'Ils enterrent, dit-on, la musique en grande pompe. « Creusez profond », répond l’empereur.'],
  ['rajputs_pe', 1562, 'mu', 'pe_emirs', 'hi_rajputs', 'Les Rajputs à la cour d’Akbar', 'L’empereur épouse une princesse d’Amber, et son beau-frère commande l’aile droite.'],
  ['peshwas', 1713, 'ma', 'hi_lignees', 'hi_brahmanes', 'Le temps des peshwas', 'Le roi reste à Satara. Son ministre, à Pune, gouverne.'],
  ['nayaks_vi', 1530, 'vi/ke', 'hi_lignees', 'hi_nayaks', 'Les Nayaks deviennent princes', 'Des capitaines payés en terres oublient qu’on pouvait les leur reprendre.'],
  ['bhakti', 1530, 'vi/or/ra/go', 'hi_brahmanes', 'hi_bhaktas', 'Les poètes au palais', 'Des chants dans la langue de tous entrent à la cour sans passer par les textes sacrés.'],
  ['khalsa', 1805, 'sk', 'sk_misls', 'sk_khalsa', 'La fin des misls', 'Ranjit Singh abolit les grandes assemblées des chefs et paie une armée régulière.'],
  ['officiers_nap', 1822, 'sk', 'sk_akalis', 'sk_fortune', 'Allard et Ventura à Lahore', 'Deux vétérans de Waterloo dressent des régiments au pas français.'],
  ['ranis', 1843, 'sk', 'sk_sarkar', 'sk_ranis', 'La rani Jindan', 'Elle préside le conseil le visage découvert, au nom de son fils.'],
  ['eunuques_ming', 1624, 'mg', 'zh_hanlin', 'zh_bureaux', 'Wei Zhongxian', 'L’eunuque le plus puissant de l’histoire fait bâtir des temples à sa propre gloire.'],
  ['donglin', 1628, 'mg', 'zh_bureaux', 'zh_hanlin', 'Le retour des lettrés du Donglin', 'Un nouvel empereur, et les protégés de l’eunuque changent d’avis en une nuit.'],
  ['bannieres', 1644, 'mc', 'zh_bureaux', 'zh_bannieres', 'Les Huit Bannières au palais', 'Les vingt-quatre bureaux des eunuques ferment, et des gardes mandchous tiennent les portes.'],
  ['shanxi', 1823, 'mc', 'zh_bannieres', 'zh_shanxi', 'Les billets du Shanxi', 'Des banquiers transportent l’impôt sur un papier. Les bannières leur doivent trois ans de solde.'],
  ['cixi', 1861, 'mc', 'zh_clan', 'zh_concubines', 'Derrière le rideau', 'Deux veuves et un prince renversent huit régents. Cixi écoute le conseil, assise derrière une soie jaune.'],
  ['triades_fin', 1900, 'mc', 'zh_lotus', 'zh_lanternes', 'Les Lanternes rouges', 'Des jeunes filles vêtues de rouge promettent de marcher sur l’eau et d’éteindre les incendies.'],
  ['hiei', 1571, 'ak/od/ty', 'ja_hiei', 'ja_daimyos', 'L’incendie du mont Hiei', 'Huit siècles de monastères brûlent en deux jours. Les moines-guerriers ne menaceront plus Kyoto.'],
  ['iga', 1581, 'od/ty', 'ja_iga', 'ja_hatamoto', 'L’invasion d’Iga', 'La province sans seigneur est prise vallée par vallée. Les survivants se mettent au service d’un maître.'],
  ['ronin', 1615, 'ty', 'ja_ronin', 'ja_hatamoto', 'Osaka, dernier siège', 'Cent mille rōnins avaient trouvé un château. Il n’en reste rien.'],
  ['ooku', 1630, 'ty', 'ja_maisons', 'ja_ooku', 'Dame Kasuga', 'La nourrice du shogun organise l’Ōoku, mille femmes et un règlement.'],
  ['sakai', 1569, 'ak/od', 'ja_maisons', 'ja_sakai', 'Sakai achète sa paix', 'La ville des marchands paie vingt mille kan, et fournit désormais les arquebuses.'],
  ['rangaku', 1811, 'ty', 'ja_hatamoto', 'ja_rangaku', 'Le bureau des livres étrangers', 'Le shogunat ouvre un service de traduction. Les savants battent les sabreurs d’une courte tête.'],
  ['seowon_triomphe', 1567, 'jo', 'ko_merite', 'ko_seowon', 'Les lettrés au pouvoir', 'Après quatre purges, les académies l’emportent sur les sujets méritants.'],
  ['seowon_fin', 1871, 'jo', 'ko_seowon', 'ko_yi', 'Six cents académies fermées', 'Le régent Heungseon n’en garde que quarante-sept, et le clan royal respire.'],
  ['jungin', 1882, 'jo', 'ko_muban', 'ko_jungin', 'Interprètes et réformateurs', 'Ceux qu’on tenait entre nobles et paysans parlent chinois, japonais, et bientôt anglais.'],
  ['lamas', 1586, 'mn/dz/ti', 'no_chamans', 'no_lamas', 'Les lamas remplacent les chamans', 'On brûle les figures de feutre, et l’on garde en secret les chants du ciel.'],
  ['ortogh', 1650, 'mn/dz/uz', 'no_ortogh', 'no_noyans', 'Les marchands du khan s’en vont', 'Plus de grandes caravanes à financer : les chefs de clan reprennent le conseil.'],
  ['gia_long', 1806, 'dv', 'bu_hue', 'bu_van', 'Le concours des lettrés rouvert', 'Gia Long limite les eunuques à sept rangs subalternes, et bâtit un temple à Confucius.'],
  ['mercenaires', 1688, 'sy', 'bu_ayutthaya', 'bu_khlon', 'Les mercenaires congédiés', 'Japonais, Malais et Français partent. Des femmes gardent le palais intérieur, et personne n’y entre.'],
  ['sangha_sy', 1782, 'sy/bm/kh', 'bu_nats', 'bu_sangha', 'La réforme du Sangha', 'Un concile relit tous les textes, et la cour se méfie des esprits.'],
  ['aceh_reines', 1641, 'ac', 'ma_hulubalang', 'ma_estri', 'Quatre reines à Aceh', 'Pendant cinquante-neuf ans, le pays est gouverné par des femmes, et gardé par elles.'],
  ['inong', 1873, 'ac', 'ma_orangkaya', 'ma_inong', 'Les veuves reprennent les armes', 'Les marchands négocient. L’Inong Balee, non.'],
  ['peranakan', 1755, 'jv/bt/ml', 'ma_orangkaya', 'ma_peranakan', 'Les fermiers de l’impôt', 'Ponts, marchés, opium : les Peranakan achètent les péages que les nobles ne savent plus lever.'],
  ['ras', 1784, 'et', 'af_salomon', 'af_ras', 'Le roi sans royaume', 'Tekle Giyorgis est monté six fois sur le trône. Les ras décident de la septième.'],
  ['mentewab', 1730, 'et', 'af_ras', 'af_itegues', 'L’itégué Mentewab', 'Elle se fait couronner avec son fils, et bâtit sa propre ville sur la colline de Qusquam.'],
  ['chewa', 1555, 'et', 'af_chewa', 'af_debre', 'Les régiments dispersés', 'Trente ans de guerre ont fondu les chewa. Les monastères nourrissent ce qu’il reste du royaume.'],
  ['nakhodas', 1740, 'sw/om', 'af_swahilis', 'af_nakhodas', 'Les nakhodas au conseil', 'Ceux qui commandent les boutres commandent aussi les prix.'],
  ['jesuites_eu', 1773, 'pt/es/fr', 'eu_jesuites', 'eu_macons', 'La fin des Jésuites', 'Le pape dissout la Compagnie de Jésus. Ses collèges se vident, d’autres prennent la place.'],
  ['compagnies_eu', 1600, 'nl/gb/fr', 'eu_epee', 'eu_compagnies', 'Les actionnaires avant les gentilshommes', 'Le conseil se réunit le mardi, et l’on parle dividendes.'],
  ['compagnie_fin', 1858, 'gb', 'eu_compagnies', 'eu_maison', 'La Couronne reprend les Indes', 'Après le soulèvement, Victoria remplace les actionnaires.'],
  ['freres_eu', 1720, 'gb/fr/nl', 'eu_freres', 'eu_epee', 'Les derniers forbans pendus', 'Madagascar n’est plus un refuge. La marine royale a enfin des frégates rapides.'],
].map(([id, an, q, f1, f2, titre, texte]) => ({ id: `f_${id}`, an, genre: 'faction', qui: q.split('/'), f1, f2, titre, texte, a: [], b: [] }));

// Les Européens absents de la carte : d'où ils peuvent venir, à partir de quand. points : où ils cherchent à s'installer.
export const ARRIVEES = {
  pt: { de: 1498, an: 1505, titre: 'Des voiles portugaises', texte: 'Trois navires ronds cherchent du poivre et des chrétiens.', points: [[11.9, 75.4], [15.5, 73.8], [-15, 40.7], [2.2, 102.2], [7, 79.9], [22.2, 113.5]] },
  es: { de: 1521, an: 1565, titre: 'Les Espagnols arrivent par l’est', texte: 'Ils ont traversé un océan que personne ne croyait si large.', points: [[10.3, 123.9], [14.6, 121], [0.8, 127.4], [25, 121.5]] },
  nl: { de: 1596, an: 1600, titre: 'Les navires de la Compagnie hollandaise', texte: 'De l’argent, des contrats rédigés d’avance, et beaucoup de canons pour des marchands.', points: [[-6.1, 106.8], [-3.7, 128.2], [-5.1, 119.4], [9.97, 76.2], [6, 80.2], [23, 120.2]] },
  gb: { de: 1600, an: 1612, titre: 'Les Anglais demandent un entrepôt', texte: 'Ils n’ont rien à vendre que du drap de laine, mais ils reviennent chaque année.', points: [[21.2, 72.8], [13.1, 80.3], [19, 72.8], [22.6, 88.4], [5.4, 100.3], [-5.8, 102.3]] },
  fr: { de: 1642, an: 1668, titre: 'Les Français cherchent un port', texte: 'Un ministre à Versailles veut sa part des Indes, et envoie six navires.', points: [[11.9, 79.8], [22.9, 88.4], [11.7, 75.5], [10.8, 106.7], [16.1, 108.2], [-12.3, 49.3]] },
  ru: { de: 1581, an: 1590, titre: 'Les cosaques descendent les fleuves', texte: 'Ils cherchent des zibelines et bâtissent des forts en rondins.', points: [[56.5, 61], [55, 73], [53, 83], [52, 104], [51.5, 58]], terre: 1 },
};
export const TOURNANTS = [...T, ...M, ...C, ...F];
