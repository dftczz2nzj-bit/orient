"""Ajoute à l'atelier et au catalogue les tableaux d'en-tête des écrans (f_*) et l'ultimatum naval. Relançable. Puis : python3 tools/mk_atelier.py"""
import re
src = open('tools/factions/audiences_img.py').read()
G = '★ Tableaux · '; END = ' No text, no border. Very wide panorama, main subject in the horizontal middle band of the picture, plain sky above and plain ground or water below.'
R = [('soie', 'Route de la soie', 'A long camel caravan crossing golden dunes towards a turquoise domed oasis city, snowy mountains far away.'),
 ('gtr', 'Grand Trunk Road', 'A broad shaded road across the Ganges plain, bullock carts, elephants and travellers, a Mughal milestone tower and a caravanserai.'),
 ('royale', 'Voie royale d’Orient', 'An ancient royal road across Anatolian and Persian plateaus, a mounted courier at full gallop, ruined columns, a relay station.'),
 ('encens', 'Route de l’encens', 'Camels loaded with frankincense passing at the foot of a rose sandstone canyon with carved tomb facades.'),
 ('romaine', 'Voie romaine', 'A paved Roman road along the Levant coast, milestones, a ruined arch, mule drivers, blue sea on the horizon.'),
 ('tokaido', 'Tōkaidō', 'A coastal road lined with old pines, porters and travellers in straw hats, a post station, a snow capped volcano across the bay.'),
 ('the', 'Route du thé et des chevaux', 'Mules and porters carrying tall loads of tea bricks along a narrow cliff path above a deep green gorge.'),
 ('karakoram', 'Route du Karakoram', 'Yaks and ponies crossing a high snowy pass between immense jagged peaks, prayer flags in the wind.'),
 ('canal', 'Grand Canal', 'Rows of grain barges on a great straight canal, an arched stone bridge, willow trees and grey tiled houses.'),
 ('hajj', 'Route du Hajj', 'A vast caravan of pilgrims crossing a desert plain at dawn, tents, camels with litters, a desert fort beside a cistern.'),
 ('mandarine', 'Route mandarine', 'A coastal road between rice fields and green karst hills, a gate tower on a pass above the sea, palanquin bearers.'),
 ('deccan', 'Route du Deccan', 'Ox caravans with cotton bales on a dry red plateau, a great hill fortress with long walls on the horizon.'),
 ('epices', 'Route des épices', 'Dhows and large ships under sail leaving a tropical spice port, sacks of pepper and cinnamon on the quay.'),
 ('mousson', 'Route de la mousson', 'A fleet of dhows with full triangular sails running before a strong wind, dark monsoon clouds, an African coral town on the shore.'),
 ('mersud', 'Route des mers du Sud', 'Great Chinese junks with ribbed sails between green tropical islands, small boats around them.'),
 ('moluques', 'Route des Moluques', 'Outrigger boats and one large ship before a smoking volcanic island covered with clove trees.'),
 ('nagasaki', 'Route de la nef de Chine', 'A huge black Portuguese carrack entering a narrow Japanese bay between wooded hills, small rowing boats greeting it.'),
 ('mer', 'Route fondée, par mer', 'Three merchant ships of different countries following one another on a calm blue sea at sunrise.'),
 ('terre', 'Route fondée, par terre', 'A newly cleared road winding across hills, workers placing the last milestone, a first caravan setting out.'),
 ('nouvelle', 'Projet de route', 'A large old map unrolled on a table with a compass, dividers, a brass astrolabe and an oil lamp, mountains seen through the window.')]
T = [('lieux', 'Lieux du royaume', 'A wide view of a prosperous country, several walled towns, farms, a river and roads between them.'),
 ('gens', 'La cour', 'A throne hall with many richly dressed adult courtiers standing in groups, tall columns, carpets.'),
 ('libres', 'Gens à engager', 'An inn courtyard where adult adventurers, scholars and captains wait to be hired, bags and swords on the ground.'),
 ('chantiers', 'Chantiers', 'A great building site, wooden scaffolding around a half built tower, stone cutters, cranes and carts.'),
 ('forces', 'Forces du royaume', 'An army lined up on a plain, infantry, cavalry, cannons and war elephants, banners in the wind.'),
 ('palais', 'Le palais', 'A splendid palace with gardens, long pools, pavilions and fountains, late afternoon light.'),
 ('regions', 'Régions', 'A governor on horseback looking over a wide valley with villages, terraces and a distant town.'),
 ('commerce', 'Commerce', 'A busy harbour market, merchants weighing goods on scales, bales, porcelain, spices, masts behind.'),
 ('tresor', 'Trésor', 'A vaulted treasury room, open chests of gold coins, a clerk writing in a ledger, two guards.'),
 ('eco', 'Économie', 'A counting house with an abacus, ledgers, sample sacks of grain and rolls of silk on a long table.')]
D = [('ar', 'Diplomatie · Arabes et Ottomans', 'An Ottoman council chamber with blue tiles, a sultan on a divan receiving a foreign ambassador.'),
 ('pe', 'Diplomatie · Persans et Indo-persans', 'A Mughal marble audience hall, an emperor on a jeweled throne, an ambassador bowing.'),
 ('hi', 'Diplomatie · Inde', 'An Indian pillared hall with carved stone, a raja on a low throne receiving envoys with gifts.'),
 ('no', 'Diplomatie · Steppes', 'Inside a great felt tent, a khan on a carved seat, envoys on carpets, a fire in the middle.'),
 ('zh', 'Diplomatie · Chine et Corée', 'A Chinese throne hall with red columns and dragons, officials in rows, a foreign envoy presenting a scroll.'),
 ('ja', 'Diplomatie · Japon', 'A Japanese castle reception room with golden painted screens, a lord on a raised floor, seated retainers.'),
 ('se', 'Diplomatie · Asie du Sud-Est', 'A Siamese gilded audience hall, a king on a tall throne under a tiered parasol, kneeling envoys.'),
 ('af', 'Diplomatie · Afrique', 'An Ethiopian stone palace hall, an emperor under a canopy, envoys in white cotton cloaks.'),
 ('eu', 'Diplomatie · Européens', 'A European council room with a globe and tall windows on a harbour, a governor and envoys around a table.'),
 ('guerre', 'Diplomatie · en guerre', 'Two armies facing each other across a river under a stormy sky, a white flag in the middle.'),
 ('liste', 'Diplomatie · le monde', 'Many ambassadors from different countries of Asia gathered in one great hall, each in his own costume, banners above.')]
A = [('a_terre', 'Armée en marche', 'A long column of soldiers, horses and cannons marching across a plain, banners, dust.'),
 ('a_mer', 'Flotte en mer', 'A war fleet in line under full sail on a rough sea, gun ports open.'),
 ('a_siege', 'Siège', 'A besieging camp with tents, trenches and cannons firing at the walls of a great city.'),
 ('alertes', 'À traiter', 'A royal desk covered with sealed letters and maps, a messenger waiting at the door, candle light.'),
 ('mer_large', 'Carrefour en mer', 'The open sea with ships crossing in several directions, seabirds, a faint island on the horizon.'),
 ('mer_detroit', 'Détroit', 'A narrow strait between two rocky capes, a fort on one side, many ships passing one behind another.'),
 ('era_1', 'Époque 1515', 'A Portuguese carrack anchored off an Indian port city in the early sixteenth century, dhows around.'),
 ('era_2', 'Époque 1610', 'A Japanese castle town in the early seventeenth century, merchants and samurai in the streets, a foreign ship in the bay.'),
 ('era_3', 'Époque 1700', 'The great camp of a Mughal emperor, hundreds of tents and elephants around a red pavilion.'),
 ('era_4', 'Époque 1800', 'Company soldiers in red coats marching past an Indian fortress, tall ships on the river.'),
 ('era_5', 'Époque 1880', 'A steamship passing through the Suez canal, camels and palm trees on the bank, telegraph poles.'),
 ('titre', 'Écran de départ', 'A grand panorama of Asia, a caravan on the left, junks and dhows on the sea in the centre, a volcano and pagodas on the right.'),
 ('fin_gloire', 'Fin : gloire', 'A triumphal procession entering a golden city, elephants, banners, cheering crowds, flower petals.'),
 ('fin_chute', 'Fin : chute', 'A deserted palace at dusk, broken columns, a fallen banner, crows in a red sky.')]
L = [('f_v_' + k, n, G + 'grandes routes', p + END, 'fonds', 1) for k, n, p in R] + [('f_t_' + k, n, G + 'écrans du royaume', p + END, 'fonds', 1) for k, n, p in T] + [('f_d_' + k, n, G + 'diplomatie', p + END, 'fonds', 1) for k, n, p in D] + [('f_' + k, n, G + 'armées, mer, époques', p + END, 'fonds', 1) for k, n, p in A]
L.append(('e_a_canonniere', 'Sous les canons', '★ Événements · audiences', 'Foreign warships anchored in a line before a small Asian port, gun ports open, a tense group of adult officials on the quay. No text, no border. One clear scene filling the whole picture, wide framing, main subject in the centre, readable at small size.', 'evenements', 1))
code = src[src.index("C = json.load"):].replace("new = [[f'e_{k}', n, G, p + END, 'evenements', 1] for k, n, p in L if f'e_{k}' not in K]", "new = [list(e) for e in L if e[0] not in K]").replace("add = [e for e in new if e[0] not in s]", "add = [list(e) for e in L if e[0] not in s]")
import json; exec(code)
