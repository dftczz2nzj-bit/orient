"""Les bâtiments des fiches, dans le style à plat de la carte (voir carte_villes.py, qui les écrit dans l'atelier).
Clés : b_cmosq_<style>_<n> mosquées, b_cegl_<pays|et>_<n> églises, b_ctemp_<culture>_<n> autres cultes ; b_cport_<style|eu+pays>_<n>, b_cwall_<région|eu+pays>_<n>, b_cpal_<bâtiment>_<région|eu+pays> ; et l'ancienne clé avec un c devant pour monuments, habitants (eu+pays pour les Européens), quartiers, ateliers, relais, eaux, ressources.
Chaque niveau suit le nom que le jeu lui donne (js/data/europe.js, cultures2.js)."""
import json, os, re
ICI = os.path.dirname(os.path.abspath(__file__)); S = {o[0]: o[3] for o in json.load(open(ICI + '/../sprites.json'))}
PAYS = {'pt': 'Portugal', 'nl': 'Hollande', 'gb': 'Angleterre', 'fr': 'France', 'es': 'Espagne', 'ru': 'Russie'}
# architecture de chaque puissance
ARCH = {
 'pt': ('Portuguese', 'white walls with carved grey stone trim and panels of blue and white tiles, tile red roofs'),
 'nl': ('Dutch', 'brick red walls with white stone bands, stepped gables, tall white windows with green shutters, orange tiled roofs'),
 'gb': ('English Georgian', 'brick red walls with white columns, white sash windows and a triangular pediment, slate blue roofs'),
 'fr': ('French classical', 'cream stone walls with tall windows and blue shutters, steep slate blue mansard roofs'),
 'es': ('Spanish colonial', 'ochre walls with long white arcades, green wooden balconies, iron grilles, tile red roofs'),
 'ru': ('old Russian', 'white and brick red walls with carved blue window frames, dark green roofs and small golden domes'),
}
REG = {
 'pm': ('Persian and Arab', 'sand yellow walls with pointed arches and bands of turquoise tiles, flat roofs and small domes', 'Perse et Moyen-Orient'),
 'in': ('Indian', 'brick red sandstone walls with scalloped arches, green shutters and little white domed kiosks', 'Inde'),
 'ea': ('Chinese and East Asian', 'white walls with red wooden columns, blue grey tiled roofs with upturned eaves', 'Asie de l’Est'),
 'sea': ('Siamese and Malay', 'brown carved teak walls on low stilts, steep vermilion red and golden thatched roofs', 'Asie du Sud-Est'),
}
ROM = ['', 'I', 'II', 'III', 'IV', 'V']
# ---------- mosquées : peuple, murs, petit dôme, grands dômes, minaret, minarets, noms
MOSQ = {
 'ar': ('Arabo-ottomane', 'Ottoman Arab', 'honey stone walls with red and white striped arches', 'one small grey lead dome', 'a cascade of wide grey and green domes', 'one white pencil shaped minaret', 'four tall white pencil shaped minarets', ['Petite mosquée', 'Mosquée', 'Médersa', 'Grande mosquée-université', 'Observatoire']),
 'pe': ('Persane', 'Persian', 'ochre brick walls with a tall pointed portal covered in blue tiles', 'one small turquoise dome', 'large bulbous turquoise tiled domes', 'one slender blue tiled minaret', 'two slender blue tiled minarets', ['Mosquée de quartier', 'Mosquée à iwan', 'Médersa', 'Grande mosquée-université', 'Observatoire']),
 'mu': ('Moghole', 'Mughal Indian', 'brick red sandstone walls with white marble inlay and scalloped arches', 'one small white onion dome with a golden crescent', 'three large white marble onion domes', 'one red and white minaret topped with a little kiosk', 'four red and white minarets topped with little kiosks', ['Mosquée de quartier', 'Mosquée', 'Madrasa', 'Grande mosquée-université', 'Observatoire']),
 'as': ('Bengalie', 'Bengali', 'terracotta red brick walls carved with flowers, under a gently curved cornice', 'one low white dome', 'two rows of many low white domes', 'two short round corner turrets', 'six round corner turrets', ['Mosquée de quartier', 'Mosquée', 'Madrasa', 'Grande mosquée-université', 'Observatoire']),
 'ma': ('Insulindienne', 'Javanese Malay', 'brown carved timber walls with an open pillared porch on a low red brick base', 'a small two tiered pyramid roof of brown palm thatch', 'a huge five tiered pyramid roof of terracotta red tiles with a golden finial', 'a little wooden drum pavilion', 'a thick red brick tower and a red brick split gate', ['Petit sanctuaire', 'Mosquée', 'Grande mosquée à toit étagé', 'Pesantren', 'Grande mosquée-université']),
 'af': ('Swahilie', 'Swahili East African', 'white coral stone walls with carved arched doors and blue painted niches', 'a flat roof with white stepped crenellations', 'several pointed white domes and white barrel vaults', 'one short conical white minaret', 'two tall white minarets with green bands', ['Petite mosquée', 'Mosquée de corail', 'Médersa', 'Grande mosquée', 'Grande mosquée-université']),
}
def mosquee(l, q, w, d, D, m, M):
    return {1: f'a tiny {q} neighbourhood mosque, one single prayer room with one arched door, {w}, {d}',
            2: f'a {q} mosque with five arches across the front, {w}, {d}, {m}',
            3: f'a {q} madrasa school, a long two storey front with two rows of arched student cells and a tall portal in the middle, {w}, {d} behind, {m}',
            4: f'a great {q} mosque and university, a very wide front with long arcades on both sides of a high portal, {w}, {D}, {M}',
            5: f'a splendid {q} royal mosque with an observatory, {w}, {D}, {M}, on one side a round stone observatory tower carrying a big brass armillary sphere'}[l]
# ---------- églises, pays par pays
EGL = {
 'pt': [('Ermida', 'a tiny whitewashed Portuguese wayside chapel, one bell in an open gable, a front of blue and white tiles, a tile red roof'),
        ('Igreja', 'a white Portuguese village church with carved grey stone trim, one square bell tower, a blue tiled front and a tile red roof'),
        ('Sé', 'a white Portuguese baroque cathedral with two square bell towers, a round window, carved grey stone scrolls and a tile red roof'),
        ('Collège Saint-Paul', 'a Portuguese college with a church front of pale stone carved in three storeys in the middle, and on each side a long white wing with arcades, blue tile panels and tile red roofs'),
        ('Académie royale', 'a grand Portuguese royal academy, a long white palace with carved grey stone, a tall bell and clock tower in the middle, a chapel with a tiled dome, blue tile panels, tile red roofs')],
 'nl': [('Oratoire', 'a tiny plain Dutch brick red chapel with a stepped gable, two clear white windows and a small wooden bell turret'),
        ('Kerk', 'a Dutch brick red village church with tall clear windows, an orange tiled roof and one small square tower with a slate blue cap'),
        ('Grote Kerk', 'a large sober Dutch brick red church with very tall clear windows, white stone bands, stepped gables and one slender open spire with a golden clock'),
        ('École latine', 'a Dutch latin school, a brick red front with three stepped gables, white windows with green shutters, a carved stone doorway and a little clock turret'),
        ('Société des arts et sciences', 'a Dutch learned society house, a wide cream and brick red front with tall white windows, a balustrade with globes, a round blue grey domed observatory on the roof')],
 'gb': [('Chapelle', 'a tiny English grey flint country chapel with one pointed window and a low square tower'),
        ('Église paroissiale', 'an English parish church of warm grey stone with pointed windows, a red door and a square tower with four pinnacles'),
        ('Cathédrale anglicane', 'a large white English neoclassical church with a columned portico and a very tall pointed steeple with a golden clock'),
        ('College', 'an English college, a long grey stone front with pointed windows, a gatehouse with two octagonal towers, a chapel with tall windows on one side'),
        ('Asiatic Society', 'an English learned society house in Calcutta, a grand white front with tall columns, a pediment, green shutters and a green copper dome')],
 'fr': [('Chapelle', 'a tiny French cream stone chapel with one round window and a pointed slate blue belfry'),
        ('Église', 'a French village church of cream stone with a porch, three pointed windows and a square bell tower with a tall slate blue spire'),
        ('Cathédrale', 'a large French classical cathedral of cream stone with a two storey columned front, two round topped towers and a ribbed slate blue dome'),
        ('Collège royal', 'a French royal college, a long cream stone front with tall windows, steep slate blue roofs, a chapel with a small gilded dome in the middle'),
        ('Académie des sciences', 'a French academy of sciences, a curved cream stone palace with columns, a tall gilded blue dome in the middle, a round observatory with a brass telescope on one wing')],
 'es': [('Ermita', 'a tiny Spanish mission chapel of whitewashed adobe with a bell wall pierced by three arches and a wooden cross'),
        ('Iglesia', 'a Spanish village church with an ochre front, a carved white doorway, a tile red roof and one bell tower'),
        ('Catedral', 'a large fortified Spanish stone cathedral, ochre front with twisted columns, huge curved buttresses, two bell towers and a blue and white tiled dome'),
        ('Colegio', 'a Spanish college, a long ochre front with two storeys of white arcades, green balconies, a carved stone portal and a small church with a bell wall'),
        ('Universidad', 'a Spanish university, a grand ochre palace with a richly carved stone portal, two square towers, a long white arcade and a blue and white tiled dome')],
 'ru': [('Tchassovnia', 'a tiny Russian log chapel with a steep dark green roof and one golden onion dome'),
        ('Église à bulbes', 'a Russian wooden church of brown logs with stacked pointed gables, three green shingled onion domes and a covered porch'),
        ('Sobor', 'a large white Russian orthodox cathedral with arched blind arcades, five golden and blue starred onion domes and a tented bell tower'),
        ('Séminaire', 'a Russian seminary, a long white and brick red monastery front with green roofs, a church with three golden onion domes in the middle'),
        ('Académie des sciences', 'a Russian imperial academy of sciences, a long pale blue and white palace with columns and a round tiered central tower crowned with an armillary sphere, one small golden onion dome chapel on the side')],
 'et': [('Chapelle', 'a tiny Ethiopian chapel, a round reddish stone hut with a golden conical straw roof and a carved cross on top'),
        ('Église ronde', 'an Ethiopian round church with red, yellow and green painted walls, a circle of wooden pillars, a wide conical golden straw roof and a large carved cross'),
        ('Monastère', 'an Ethiopian monastery, a round painted church in the middle with a conical straw roof, between two rows of small brown stone cells with straw roofs, behind a low stone wall'),
        ('Église taillée dans le roc', 'an Ethiopian church carved out of pink red rock, a tall monolithic block with cross shaped windows, stone bands and a flat roof decorated with three nested crosses, seen from the front'),
        ('Grand monastère royal', 'a great Ethiopian royal monastery, a wide tawny stone church with a red, yellow and green painted front and a golden domed roof, two round towers with small domes, rows of stone cells with straw roofs')],
}
TEMP = {
 'hi': ('Hindou', [('Petit sanctuaire', 'a tiny Hindu roadside shrine of ochre stone with a small curved tower, a red pennant and marigold garlands'), ('Temple de village', 'a small Hindu temple with one curved yellow ochre tower, a pillared porch painted red and white and a red pennant'), ('Temple à shikhara', 'a Hindu temple with a tall curved beehive shaped tower of carved ochre stone, a pillared hall with a stepped pyramid roof and saffron pennants'), ('Grand temple', 'a large Hindu temple, one very tall carved tower between four smaller ones, a long pillared hall in pink and ochre stone, saffron pennants'), ('Cité-temple', 'a south Indian temple city, three towering stepped gateways covered with rows of brightly painted carved niches in blue, green, pink and yellow, long red and white striped walls between them')]),
 'sk': ('Sikh', [('Salle de prière', 'a small plain white Sikh prayer hall with a flat roof and a tall pole wrapped in saffron cloth'), ('Petit gurdwara', 'a small white gurdwara with one fluted cream dome, arched windows and a saffron pennant'), ('Gurdwara', 'a white gurdwara of two storeys with one golden fluted dome, four small corner kiosks and saffron pennants'), ('Grand gurdwara', 'a large white marble gurdwara with a big golden fluted dome, four golden kiosks, long white arcades on both sides and two tall saffron poles'), ('Temple d’or', 'a splendid golden gurdwara of two storeys, gilded walls above white marble, a golden fluted dome and many golden kiosks, a white marble gateway on each side')]),
 'bu': ('Bouddhiste', [('Petit autel', 'a tiny Siamese wooden spirit shrine on a post with a steep golden and red roof and flower garlands'), ('Stupa', 'a small white bell shaped stupa with a golden tip between two little red roofed pavilions'), ('Temple au stupa', 'a Siamese temple hall with a steep layered orange and green roof and gilded gables, next to a white stupa with a golden spire'), ('Grande pagode', 'a large Burmese wooden monastery with a seven tiered carved red and gold roof between two golden stupas'), ('Grand temple d’or', 'a great golden pagoda temple, one giant golden bell shaped stupa surrounded by many small golden spires and red roofed pavilions, two white guardian lion statues at the gate')]),
 'zh': ('Chinois', [('Sanctuaire de bord de route', 'a tiny Chinese roadside shrine with red walls and a yellow tiled roof and a bronze incense burner'), ('Temple de village', 'a Chinese village temple with red doors, white walls and a curved blue grey tiled roof with dragon ridge ornaments and two red lanterns'), ('Temple confucéen', 'a Confucian temple, a long hall with red columns and a double yellow tiled roof on a white stone terrace, a carved stone gateway in front'), ('Grand temple bouddho-taoïste', 'a large Chinese temple, three halls side by side with red walls and golden yellow roofs and a seven storey pagoda with green roofs behind'), ('Temple impérial', 'an imperial Chinese round temple with a triple deep blue tiled conical roof and a golden ball on top, red and gold walls, three white marble terraces')]),
 'ko': ('Coréen', [('Sanctuaire', 'a tiny Korean shrine with a red wooden gate of two posts with arrows and a small tiled roof altar house'), ('Temple', 'a small Korean temple hall with a blue grey curved roof, eaves painted in green, red and blue, and a small stone lantern'), ('Temple confucéen', 'a Korean Confucian shrine, a long low hall with many red columns and a long blue grey tiled roof on a pale stone terrace'), ('Grande académie', 'a Korean academy, a two storey wooden lecture pavilion with painted green and red eaves between two low white halls with blue grey roofs'), ('Temple royal', 'a great Korean royal temple, a three storey hall with painted green and red eaves and blue grey roofs between two pale stone pagodas on a high stone terrace with stairs')]),
 'ja': ('Japonais', [('Petit sanctuaire shinto', 'a small vermilion red torii gate in front of a tiny wooden Japanese shrine with a thatched roof and a white rope'), ('Sanctuaire de village', 'a Japanese village shrine with a curved golden brown thatched roof, white and red walls, a red torii gate and stone lanterns'), ('Temple bouddhiste', 'a Japanese Buddhist temple with a large indigo blue tiled roof, dark wooden columns and white walls, and a three storey red pagoda'), ('Grand complexe de temples', 'a large Japanese temple, a two storey vermilion red gate, a long main hall with an indigo blue roof and a tall five storey vermilion red pagoda'), ('Grand temple-forteresse', 'a Japanese fortress temple on high sloping grey stone walls, a huge white hall with stacked indigo blue roofs, white turrets and a golden pagoda')]),
 'no': ('Des steppes', [('Cairn sacré', 'a Mongolian sacred cairn, a cone of piled grey stones with a tall pole wrapped in blue, white and yellow silk scarves'), ('Temple de yourtes', 'a temple yurt of white felt with red and gold painted patterns and a little golden finial, between two lines of coloured prayer flags'), ('Sanctuaire du Ciel', 'a steppe sky shrine, a big stone cairn with blue silk scarves between two carved wooden pillars and a small wooden altar house painted blue and red'), ('Monastère tibétain', 'a Tibetan monastery with sloping white walls, rows of black framed windows, a dark red upper band and two golden roofs'), ('Grand monastère lamaïste', 'a great Tibetan palace monastery, tier upon tier of sloping white walls with many windows, a dark red palace in the middle and several golden roofs, long white stairs')]),
}
MON = {
 'af': 'the castle of Gondar in Ethiopia, tawny stone walls with battlements, four round corner towers with small domes', 'ar': 'a great Ottoman imperial mosque, a cascade of grey domes rising to one huge dome, six white pencil shaped minarets, honey stone walls',
 'bu': 'a giant golden bell shaped pagoda surrounded by dozens of small golden spires and red roofed pavilions', 'eu': 'a great Gothic cathedral of pale stone with two tall towers, flying buttresses and a blue and red rose window',
 'hi': 'a vast south Indian temple with four towering gateways covered with brightly painted carvings', 'ja': 'an immense Japanese castle, a white seven storey keep with indigo blue roofs and golden ornaments on huge grey stone walls',
 'ko': 'the throne hall of a Korean royal palace, a double blue grey roof with green and red painted eaves on two wide pale stone terraces', 'ma': 'a great Javanese mosque with a wide open porch, a five tiered terracotta red pyramid roof with a golden crown and a red brick split gate',
 'no': 'the golden tent of a Mongol khan, an immense round tent of gold brocade with red and blue patterns on a wheeled platform, tall horsetail standards', 'pe': 'the royal square of Isfahan, long ochre arcades on both sides of a high blue tiled portal with a great turquoise dome and two minarets',
 'sk': 'the golden temple of Amritsar, a gilded two storey shrine with a golden dome on a white marble causeway', 'zh': 'the great hall of a Chinese imperial palace, a double golden yellow roof, red columns, three tiers of white marble terraces',
 'eu_pt': 'a great Portuguese Manueline monastery church of white limestone, carved portal with ropes, corals and armillary spheres, two bell towers, tile red roof', 'eu_nl': 'a great Dutch town hall, cream sandstone front with rows of tall white windows, a pediment and a blue grey domed clock tower with a golden ship weather vane',
 'eu_gb': 'a grand English government house, white stucco with a wide columned portico, two curved wings with colonnades and a low green dome', 'eu_fr': 'a French royal square, a row of identical cream stone mansions with arcades and steep slate blue roofs around a bronze equestrian statue',
 'eu_es': 'a great Spanish baroque cathedral, richly carved ochre front, two ornate bell towers, a blue and white tiled dome', 'eu_ru': 'a great Russian kremlin, brick red crenellated walls with tall green tented towers, and a white cathedral with five golden onion domes rising inside',
}
MN = {'af': 'Grand palais', 'ar': 'Grande mosquée impériale', 'bu': 'Grande pagode', 'eu': 'Grande cathédrale', 'hi': 'Grand temple', 'ja': 'Grand château', 'ko': 'Grand palais', 'ma': 'Grande mosquée', 'no': 'Tente d’or', 'pe': 'Place royale', 'sk': 'Temple d’or', 'zh': 'Palais impérial', 'eu_pt': 'Grande Sé', 'eu_nl': 'Grand hôtel de ville', 'eu_gb': 'Palais du Gouvernement', 'eu_fr': 'Place royale', 'eu_es': 'Grande cathédrale', 'eu_ru': 'Grand kremlin'}
# ---------- ports : peuple, bâtiments, navires
NAV = {'pt': 'caravels with white sails marked with a red cross', 'nl': 'round hulled ships with cream sails and orange and white pennants', 'gb': 'black and yellow ships with white sails and red pennants', 'fr': 'blue and gold ships with white sails and white pennants', 'es': 'red and gold galleons with cream sails and a red ragged cross', 'ru': 'green and white ships with cream sails and blue pennants'}
PORT = {'eu' + p: (PAYS[p], ARCH[p][0], 'buildings with ' + ARCH[p][1], NAV[p]) for p in PAYS}
PORT.update({'ar': ('Arabie et Swahili', 'Arabian and Swahili', 'flat roofed white coral stone buildings with carved doors and green palms', 'brown dhows with cream triangular sails'), 'in': ('Inde', 'west Indian', 'ochre buildings with carved blue wooden balconies and terracotta roofs, cotton bales', 'brown ships with striped red and cream sails'),
 'ja': ('Japon', 'Japanese', 'white plastered storehouses with indigo blue tiled roofs and stone lanterns', 'brown coastal ships with one square white sail'), 'ma': ('Insulinde et Siam', 'Malay', 'brown stilt buildings with curved golden thatched roofs, baskets of spices', 'outrigger boats with woven golden sails and red prows'), 'zh': ('Chine', 'Chinese', 'grey brick buildings with upturned blue grey roofs and red lanterns', 'brown junks with ribbed russet sails')})
PN = ['', 'Embarcadère', 'Port', 'Grand port', 'Arsenal', 'Port de guerre']
def port(l, q, b, n):
    return {1: f'a tiny {q} landing, one short wooden jetty and one small building, {b}, one of the {n}',
            2: f'a small {q} port, a stone quay with two buildings and barrels, {b}, two {n}',
            3: f'a {q} port, a long stone quay with a big warehouse, a wooden crane and three buildings, {b}, three {n}',
            4: f'a large {q} arsenal port, a long stone quay with two big warehouses, a watchtower and a ship under construction on wooden stocks, {b}, four {n}',
            5: f'a great {q} naval port, a fortified sea gate with two towers and cannons, long warehouses, a lighthouse, a big crane and a ship under construction, {b}, five large {n}'}[l]
# ---------- enceintes
MUR = {'eupt': ['a Portuguese palisade of pointed brown logs with a small gate', 'a whitewashed Portuguese wall with yellow corner stones, merlons and an arched gate', 'a Portuguese bastioned wall, white and ochre sloping walls with sharp corners, round sentry boxes with red caps and a carved gate with an armillary sphere'],
 'eunl': ['a Dutch palisade of brown stakes on a green earth bank with a white gate', 'a Dutch earth rampart, a green grass bank with a low brick red base and a white wooden gate', 'a Dutch bastioned rampart, brick red sloping walls with white stone corners and grass on top, a brick gatehouse with a stepped gable'],
 'eugb': ['an English palisade of brown stakes with a small wooden blockhouse gate', 'an English brick red town wall with a plain arched gate and a white parapet', 'an English bastioned wall of grey stone with square cannon openings, brass cannons and a pedimented gate'],
 'eufr': ['a French palisade of pointed brown logs with a gate under a slate blue roof', 'a French cream stone wall with a round tower with a slate blue cap on each side of the gate', 'a French Vauban wall, cream stone sloping walls with sharp bastions, a grassy bank and a classical gate with a slate blue roof'],
 'eues': ['a Spanish palisade of brown stakes with an adobe gate', 'a Spanish ochre stone wall with merlons and an arched gate under a carved shield shape', 'a Spanish bastioned wall, thick grey and ochre sloping walls with domed sentry boxes, bronze cannons and a heavy carved gate'],
 'euru': ['a Russian palisade of tall pointed logs with a square log gate tower', 'a brick red Russian wall with swallow tail merlons and two towers with green tented roofs', 'a Russian bastioned wall, brick red and white sloping walls with a tall gate tower with a green tented roof and a golden tip, bronze cannons'],
 'pm': ['a brown palisade and mud wall of old Persia with a wooden gate', 'an ochre mud brick wall with rounded merlons, two round towers and a pointed gate with blue tiles', 'a double ochre wall of old Persia with many round towers, a deep ditch and a monumental gate covered in turquoise tiles'],
 'in': ['a bamboo and thorn palisade of old India with a wooden gate', 'a brick red sandstone wall with pointed merlons and a scalloped arch gate', 'a double brick red sandstone wall with big round bastions, white domed kiosks and a huge spiked gate'],
 'ea': ['a bamboo palisade of old China with a small tiled gate', 'a grey brick crenellated wall with a red gate pavilion with an upturned roof', 'a very high grey brick wall with corner towers and a three storey red gate tower with blue grey roofs'],
 'sea': ['a brown teak and bamboo stockade with a small thatched gate', 'a low white and brick red wall with leaf shaped merlons and a tiered gate', 'a double brick red and white wall with teak watchtowers under red and green roofs and a tall golden spired gate']}
# ---------- palais et institutions
PAL = {
 'academie': ('Académie militaire', 'a military academy with a parade gate, crossed swords above the door, red pennants and two bronze cannons in front'), 'cartes': ('Atelier de cartes marines', 'a chart makers house with large windows, a big brass armillary sphere and a painted compass rose on the roof terrace'),
 'gouverneurs': ('École des gouverneurs', 'a college of administrators with a wide staircase, two long wings and a small bell turret'), 'interpretes': ('École des interprètes', 'a school of interpreters with an open arcade, shelves of books and scrolls inside, and coloured flags over the gate'),
 'cabinet': ('Cabinet noir', 'a discreet secret office with closed shutters, one golden lit window, a small iron door and a pigeon loft on the roof'), 'monnaie': ('Hôtel des monnaies', 'a mint with thick walls, barred windows, an iron door, a smoking chimney and chests full of gold coins in front'),
 'arsenal': ('Arsenal royal', 'an arsenal with a great arched gate, a row of bronze cannons and pyramids of cannonballs in front'), 'bourse': ('Bourse de commerce', 'a merchant exchange with a long open arcade, bales and barrels, and a tall clock tower'), 'sciences': ('Académie des sciences', 'an academy of sciences with a round domed observatory and a long brass telescope on the roof'),
}
PNOM = {'pt': ['École des fidalgos', 'Armazém des cartes', 'École des capitaines', 'Maison des línguas', 'Table du secret', 'Casa da Moeda', 'Arsenal de la Ribeira', 'Maison du poivre', 'Académie royale de Lisbonne'], 'nl': ['École du prince Maurice', 'Cabinet des cartes', 'Collège des résidents', 'École de malais', 'Cabinet du fiscal', 'Munt', 'Arsenal de la Compagnie', 'Bourse des actions', 'Cabinet de Leyde'],
 'gb': ['École d’Addiscombe', 'Bureau hydrographique', 'Collège de Haileybury', 'Collège de Fort William', 'Bureau du Secret', 'The Mint', 'Arsenal de Woolwich', 'Royal Exchange', 'Royal Society'], 'fr': ['École des Cadets', 'Dépôt des cartes', 'École des intendants', 'Jeunes de langue', 'Secret du Roi', 'Hôtel des monnaies', 'Arsenal du Roi', 'Hôtel de la Compagnie', 'Académie royale des sciences'],
 'es': ['École des cadets', 'Padrón Real', 'École des corregidores', 'Maison des lenguas', 'Bureau du chiffre', 'Casa de Moneda', 'Maestranza', 'Consulado', 'Académie royale de Madrid'], 'ru': ['Corps des Cadets', 'École de navigation', 'École des voïvodes', 'Bureau des ambassadeurs', 'Chancellerie secrète', 'Cour des monnaies', 'Cour des canons', 'Gostiny Dvor', 'Académie de Saint-Pétersbourg']}
PSEUL = {'jesuites': ('Mission jésuite', 'the Jesuit mission of Beijing, a small grey stone baroque church front between two Chinese halls with red columns, bronze astronomical instruments on a terrace'), 'examens': ('Bureau des examens', 'a Chinese examination hall, long rows of small white cells with blue grey roofs on both sides of a tall red watchtower'), 'rangaku': ('École des études hollandaises', 'a Japanese school of Dutch studies, a wooden house with indigo blue roofs and open screens showing books, a globe, a brass telescope and glass bottles'),
 'daimyos': ('Résidences des daimyōs', 'a lord residence in Edo, a long black and white wall, a grand wooden gate with golden crests and mansions with layered indigo blue roofs'), 'janissaires': ('Caserne des janissaires', 'an Ottoman janissary barracks, honey stone arcades, a grey lead dome, three huge copper cauldrons and red and yellow banners'), 'caravanserail': ('Grand caravansérail', 'a great caravanserai, a long ochre front of two storeys of arches, a tall blue tiled gate, round corner towers and bales of goods'),
 'karkhana': ('Ateliers impériaux', 'a Mughal imperial workshop, two storeys of red sandstone arcades with looms, carpets and bales of bright silk under the arches, two white domed kiosks'), 'temple': ('Temple royal', 'a royal Indian temple with a tall golden carved tower, a pillared hall and bathing steps in front'), 'monastere': ('Monastère royal', 'a royal Buddhist monastery, a large hall with stacked golden and red roofs, a white stupa and small cells on both sides'),
 'haras': ('Haras royaux', 'a royal stud farm, long low stables with many arches and green doors, golden hay, saddles with red silk covers hanging on a rail'), 'khalsa': ('Assemblée du Khalsa', 'a Sikh assembly hall, a wide white building with a golden dome and arcades, two tall poles wrapped in saffron cloth'), 'syahbandar': ('Maître du port', 'the harbour master house of a Malay port, a raised wooden pavilion with a curved red roof, a bronze gong, big brass scales and a flag mast')}
# ---------- habitants européens, niveau par niveau
AISE = ['', 'misérable', 'modeste', 'aisé', 'opulent']
MAIS = {'pt': 'low white houses with blue window frames and tile red roofs', 'nl': 'narrow brick red houses with stepped gables and green shutters', 'gb': 'brick red cottages with white windows and slate blue roofs', 'fr': 'pale yellow houses with blue shutters and steep slate blue roofs', 'es': 'ochre and white houses with wooden balconies and tile red roofs', 'ru': 'brown log houses with carved blue window frames and green roofs'}
def gens(l, p):
    q, a = ARCH[p]; m = MAIS[p]
    return {1: f'five small shabby {q} homes in one row, worn {m}, cracked and patched walls, broken shutters, sagging roofs, washing on a line, faded dull colours',
            2: f'six tidy modest {q} homes in one row, simple {m}, small kitchen gardens and a well',
            3: f'six comfortable {q} town houses in two rows, tall {m}, flower boxes, carved doors and a paved front',
            4: f'four rich {q} mansions side by side, {a}, tall carved doorways, balustrades, a fountain and clipped green trees'}[l]
# ---------- ce que l'on reprend des anciens textes, sans le point de vue en relief, les gens ni les bêtes
SANS = re.compile(r'\b(porters?|traders?|merchants in|artisans|groom|horses?|camels?|mules?|donkeys?|goats?|hens|ox|oxen|yaks?|farmers?)\b')
def ancien(k):
    t = re.split(r'Three quarter view|One small square|One single|It stands on', S[k])[0].strip()
    P = []
    for ph in re.split(r'(?<=[.:]) ', t):
        m = re.split(r', | and (?=(?:a|two|three|many|mules)\b)', ph.rstrip('.')); G = [x for i, x in enumerate(m) if x and (i == 0 or not SANS.search(x))]; P.append(', '.join(G) + ('' if ph.endswith(':') else ''))
    return re.sub(r'\s+', ' ', '. '.join(x for x in P if x).replace(':.', ':')).strip(' .')
def minus(t): return t[0].lower() + t[1:] if t[:2] in ('A ', 'An') or t[:4] == 'The ' else t
def texte3(v, mer=0):
    return ('Hand coloured antique map engraving, flat two dimensional drawing like a paper theatre backdrop. Straight front elevation of ' + v + '. Every building faces the viewer squarely, only the front faces visible, everything lined up on one straight horizontal base' + (', with one thin flat band of blue ink water along the bottom' if mer else '') + '. A little wider than tall. '
            'Fine sepia ink outlines filled with flat washes of rich coloured ink, each colour clearly visible on roofs, domes and walls. Matte aged ink colours, bold simple shapes. '
            'Centered alone on a plain empty white background, no perspective, no landscape, no sky, no people, no animals, no text, no frame.')
G = {k: f'★ Fiches {i} · {n}' for i, (k, n) in enumerate([('mosq', 'Mosquées'), ('egl', 'Églises'), ('temp', 'Temples'), ('mon', 'Monuments'), ('porteu', 'Ports européens'), ('port', 'Ports d’Asie et d’Afrique'), ('mur', 'Enceintes'), ('paleu', 'Palais européens'), ('pal', 'Palais d’Asie et d’Afrique'), ('popeu', 'Habitants européens'), ('pop', 'Habitants'), ('quart', 'Quartiers marchands'), ('div', 'Ateliers, relais, eau, domaines')], 1)}
F = []
def add(k, n, g, v, mer=0): F.append([k, n, G[g], texte3(v, mer)])
for s, (n, q, w, d, D, m, M, N) in MOSQ.items():
    for l in range(1, 6): add(f'b_cmosq_{s}_{l}', f'{n} · {N[l - 1]} ({ROM[l]})', 'mosq', mosquee(l, q, w, d, D, m, M))
for p, E in EGL.items():
    for l, (n, v) in enumerate(E, 1): add(f'b_cegl_{p}_{l}', f'{PAYS.get(p, "Éthiopie")} · {n} ({ROM[l]})', 'egl', v)
for c, (n, E) in TEMP.items():
    for l, (m, v) in enumerate(E, 1): add(f'b_ctemp_{c}_{l}', f'{n} · {m} ({ROM[l]})', 'temp', v)
for c, v in MON.items(): add(f'b_cmon_{c}', f'{MN[c]}{" · " + PAYS[c[3:]] if "_" in c else ""}', 'mon', v)
for s, (n, q, b, nv) in PORT.items():
    for l in range(1, 6): add(f'b_cport_{s}_{l}', f'{n} · {PN[l]} ({ROM[l]})', 'porteu' if s[:2] == 'eu' else 'port', port(l, q, b, nv), 1)
for s, E in MUR.items():
    for l, v in enumerate(E, 1): add(f'b_cwall_{s}_{l}', f'{PAYS[s[2:]] if s[:2] == "eu" else REG[s][2]} · enceinte {ROM[l]}', 'mur', v)
for i, (k, (n, v)) in enumerate(PAL.items()):
    for p in PAYS: add(f'b_cpal_{k}_eu{p}', f'{PAYS[p]} · {PNOM[p][i]}', 'paleu', f'{v}, {ARCH[p][0]} architecture, {ARCH[p][1]}')
    if k not in ('bourse', 'sciences'):
        for r, (q, a, rn) in REG.items(): add(f'b_cpal_{k}_{r}', f'{n} · {rn}', 'pal', f'{v}, {q} architecture, {a}')
for k, (n, v) in PSEUL.items(): add(f'b_cpal_{k}', n, 'pal', v)
for p in PAYS:
    for l in range(1, 5): add(f'b_cpop_eu{p}_{l}', f'{PAYS[p]} · {AISE[l]} ({ROM[l]})', 'popeu', gens(l, p))
NP = {'ar': 'Arabes et Ottomans', 'pe': 'Perse et Turquie', 'hi': 'Inde du Sud et hindous', 'sk': 'Pendjab sikh', 'bu': 'Siam et Birmanie', 'zh': 'Chine', 'ko': 'Corée', 'ja': 'Japon', 'no': 'Nomades', 'ma': 'Monde malais', 'af': 'Afrique de l’Est'}
for c, n in NP.items():
    for l in range(1, 5): t = ancien(f'b_pop_{c}_{l}'); add(f'b_cpop_{c}_{l}', f'{n} · {AISE[l]} ({ROM[l]})', 'pop', minus(t))
QN = {'armeniens': 'Arméniens', 'banians': 'Banians', 'boukhariotes': 'Boukhariotes', 'bugis': 'Bugis', 'chinois': 'Hokkiens et Cantonais', 'hadramis': 'Hadramis', 'huis': 'Huis', 'juifs': 'Juifs', 'marakkars': 'Marakkars', 'multanis': 'Multanis', 'parsis': 'Parsis'}
for c, n in QN.items():
    for l in range(1, 5): add(f'b_cquart_{c}_{l}', f'{n} ({ROM[l]})', 'quart', minus(ancien(f'b_quart_{c}_{l}')))
AN = {'etoffes': 'Tissage', 'douceurs': 'Raffinerie', 'outils': 'Fonderie', 'luxe': 'Atelier d’art', 'guerre': 'Poudrerie'}
for a, n in AN.items():
    for r in ('pm', 'in', 'ea'): add(f'b_catel_{a}_{r}', f'{n} · {REG[r][2]}', 'div', f"{minus(ancien(f'b_atel_{a}_{r}')).split('. Style')[0]}, {REG[r][0]} architecture, {REG[r][1]}")
for r, n in (('pm', 'Perse et Moyen-Orient'), ('in', 'Inde'), ('ea', 'Asie de l’Est'), ('af', 'Afrique de l’Est'), ('st', 'Steppe')):
    for l in (1, 2, 3): add(f'b_crelais_{r}_{l}', f'Relais {ROM[l]} · {n}', 'div', minus(ancien(f'b_relais_{r}_{l}')))
for k, n in (('aqueduc', 'Eau de la ville'), ('deriv', 'Canal de dérivation'), ('digue', 'Digues'), ('ecluse', 'Écluse'), ('irrig', 'Irrigation')): add(f'b_ceau_{k}', n, 'div', minus(ancien(f'b_eau_{k}')), 1)
for l, v in enumerate(['a tiny farm plot, one golden thatched hut and a few green crops', 'a small farm, a brown barn, a cottage with a red roof and two strips of green and golden crops', 'a farm estate, a long house with a red roof, a round granary, a mine entrance framed with timber and three strips of crops', 'a prosperous estate, a cream manor, workers houses, two storehouses, a mine entrance and four strips of green and golden crops', 'a vast rich estate, a grand white manor with a red roof, long warehouses, a watermill, mine entrances and five strips of bright crops'], 1): add(f'b_cres_{l}', f'Domaine {ROM[l]}', 'div', v)
assert len({x[0] for x in F}) == len(F)
if __name__ == '__main__':
    from collections import Counter; print(len(F), Counter(x[2] for x in F))
    for k in ('b_cpop_ar_1', 'b_cpop_no_4', 'b_cquart_juifs_2', 'b_cquart_juifs_4', 'b_cquart_huis_1', 'b_catel_outils_in', 'b_crelais_st_3', 'b_ceau_ecluse', 'b_cpop_ko_2', 'b_catel_luxe_ea', 'b_crelais_pm_1'): print(k, '|', next(x[3] for x in F if x[0] == k)[130:].split('. Every')[0])
