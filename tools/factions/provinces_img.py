"""Un tableau par province (f_p_*), derrière ses villes et en tête de sa fiche. Relançable. Puis : python3 tools/mk_atelier.py"""
import json, re, unicodedata
P = '''Égypte|the Nile with feluccas, palm groves, green fields and three far pyramids
Nubie|the Nile between black rocks, sandstone cliffs and small steep Nubian pyramids
Soudan|a wide savanna by the meeting of two rivers, thatched huts, acacias, long horned cattle
Abyssinie|high green plateau with deep gorges, flat topped mountains and a rock hewn church
Somalie|a dry coast with white coral houses, acacia trees, camels and turquoise water
Côte swahilie|a coral stone town among coconut palms, mangroves and dhows on a lagoon
Hedjaz|barren dark mountains, a caravan track, a walled oasis town with date palms
Arabie|great orange dunes, a mud brick desert fort and a small oasis
Yémen|terraced mountains with tall tower houses decorated in white, clouds below
Oman|a bay between bare ochre cliffs, a round watch tower, dhows at anchor
Syrie|orchards and a river, an ancient colonnade, a citadel on a round hill far away
Mésopotamie|broad marshes and reeds, palm groves, a ruined brick ziggurat on the plain
Anatolie|golden steppe hills with poplars, strange rock cones and a snowy volcano
Caucase|green valleys under huge snowy peaks, a stone church and defence towers
Perse|a desert plain with a turquoise domed garden, cypress trees and pink mountains
Khorassan|dry hills with a long adobe caravanserai, pistachio trees and grazing sheep
Transoxiane|cotton fields and poplars by a river, blue domes on the horizon
Steppe kirghize|endless grassland with white felt tents, horses and faraway snowy hills
Turkestan oriental|an oasis of poplars and vineyards at the edge of a great dune desert, ice mountains behind
Tibet|a vast high plateau with a blue lake, prayer flags, yaks and white peaks
Gobi|a stony desert with red cliffs, two humped camels and a small well
Mongolie|rolling green steppe, a winding river, felt tents and herds of horses
Mandchourie|birch and pine forest by a wide river, wooden log houses, light snow
Corée|misty granite mountains with pines, rice fields and a tiled pavilion
Japon|a snow capped volcano above a bay, pines, rice terraces and a red shrine gate
Chine du Nord|a yellow earth plain with wheat fields and the great wall running over the ridges
Chine du Sud|green rice paddies, bamboo, a canal with an arched bridge and white houses
Sichuan|deep misty gorges, terraced fields, bamboo forest and a hanging bridge
Yunnan|shimmering stepped rice terraces under blue mountains, a three pagoda temple
Annam|a narrow green coast between the sea and jungle hills, a brick Cham tower
Tonkin|limestone peaks rising from a calm green bay, sampans and rice fields
Cambodge|a great lotus pond, sugar palms and stone temple towers in the forest
Siam|a wide river with stilt houses, golden temple spires and rice fields
Birmanie|a dry plain with hundreds of brick temples, palm trees and a broad river
Malaisie|jungle hills, a river mouth with stilt villages, coconut palms and boats
Sumatra|a volcano above a large lake, houses with curved horned roofs, jungle
Java|terraced rice fields under two smoking volcanoes, a stone temple
Bornéo|a brown river through giant rainforest, a long wooden longhouse on stilts
Célèbes|steep green hills, boat shaped roofs, clove trees and a coral bay
Philippines|carved rice terraces, a stone church among palms and a volcano cone
Formose|high forested cliffs falling into the sea, camphor trees, fishing boats
Nouvelle-Guinée|dense rainforest mountains, a river, tall thatched spirit houses
Sibérie|endless larch forest and a frozen river, a wooden fort, snow
Plateau iranien|a salt desert with bare folded mountains, wind catching towers and an adobe village
Hindoustan|a wide river plain with mango groves, a red sandstone fortress far away
Pendjab|five rivers country, golden wheat, wells with ox wheels, a white domed shrine
Rajputana|a huge honey coloured fortress on a hill above a dry plain, a small lake
Gujarat|white salt flats and cotton fields, a carved stepwell, a harbour far away
Malwa|a high plateau with teak trees, a ruined palace between two lakes
Deccan|dry red land with giant boulders, a round hill fort and millet fields
Carnatic|palm fringed rice fields with tall painted temple towers near the sea
Bengale|a flooded green delta with many channels, thatched boats, jute and banana trees
Assam|tea green hills by a very wide river, one horned rhinoceros in tall grass
Orissa|a long beach and lagoon, a tall curved stone temple tower, casuarina trees
Malabar|backwaters with coconut palms, pepper vines, houseboats and blue hills
Sindh|a great river through desert, brick tombs with blue tiles, date palms
Cachemire|a mirror lake with lotus and wooden boats, plane trees, snowy mountains
Afghanistan|a high dry valley with orchards, mud brick forts and snowy ranges
Baloutchistan|barren eroded cliffs by a pale sea, black goat hair tents, camels
Népal|stepped fields, brick temples with several roofs, the highest snowy peaks behind
Ceylan|a giant flat topped rock above jungle, a white round stupa, tea hills
Himalaya|enormous icy peaks above a deep valley, a cliff monastery, rhododendrons'''.split('\n')
slug = lambda n: re.sub('[^a-z]+', '_', unicodedata.normalize('NFD', n.lower()).encode('ascii', 'ignore').decode()).strip('_')
L = []
for r in P: n, t = r.split('|'); L.append(('f_p_' + slug(n), n, '★ Tableaux · provinces', t[0].upper() + t[1:] + '. Very wide open view at eye level, horizon a little above the middle, the main scenery in the central band of the picture, a calm empty foreground of bare ground in the middle where a town could stand, soft pale sky. No text, no border.', 'fonds', 1))
src = open('tools/factions/bandeaux.py').read(); s0 = open('tools/factions/audiences_img.py').read()
code = s0[s0.index("C = json.load"):].replace("new = [[f'e_{k}', n, G, p + END, 'evenements', 1] for k, n, p in L if f'e_{k}' not in K]", "new = [list(e) for e in L if e[0] not in K]").replace("add = [e for e in new if e[0] not in s]", "add = [list(e) for e in L if e[0] not in s]")
exec(code)
