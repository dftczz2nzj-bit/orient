"""Villes et forts de la carte, dessinés à plat (style retenu : gravure coloriée, façade de face, couleur attachée à chaque partie). Cinq niveaux, 13 civilisations et 6 puissances européennes.
Clés : b_curb_<culture>_<niveau> ville ouverte, b_cfort_<culture>_<niveau> ville murée, b_cdef_<style>_<niveau> fort ; pour le reste de la carte, l'ancienne clé avec un c devant (b_pont_hm_1 → b_cpont_hm_1, b_ferme_in_2 → b_cferme_in_2…). Fond blanc, sans le style commun de l'atelier.
Déjà reçus à l'essai (Lot0102-0836) : b_essai_c<culture>_1 = b_curb_…_1 et b_essai_c<culture>_4 = b_cfort_…_4. Après europe_img.py. Puis : python3 tools/mk_atelier.py"""
import sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from manquants_img import ecrire, F
# nom, peuple, maisons, verdure, petit monument, grand monument, palais, mur, clôture du hameau
C = {
 'mu': ('Moghole', 'Mughal Indian', 'brick red and ochre houses with flat roofs and dark green doors', 'dark green mango trees', 'a little white mosque with an onion dome and a golden crescent', 'a great mosque with white onion domes and two red and white minarets', 'a pink sandstone palace with small domed kiosks', 'brick red sandstone wall with a pointed arch gate', 'a low brick red mud wall'),
 'hi': ('Hindoue', 'Hindu Indian', 'saffron orange and pink houses with terracotta red tiled roofs and blue doors', 'green banana trees', 'a little Hindu temple with a tall curved beehive shaped tower in yellow ochre and a red pennant', 'three tall curved beehive shaped temple towers in yellow ochre with red pennants', 'a white and pink palace with blue balconies', 'ochre stone wall with a carved gate', 'a low ochre mud wall'),
 'sk': ('Sikhe', 'Punjabi Sikh', 'warm brick orange and cream houses with flat roofs and blue doors', 'green acacia trees', 'a little white Sikh gurdwara with a golden fluted dome', 'a large white Sikh gurdwara with golden fluted domes and blue pennants', 'a brick palace with white arcades and blue shutters', 'brick orange wall with an arched gate', 'a low brick orange wall'),
 'ar': ('Arabe et ottomane', 'Arab Ottoman', 'cube shaped sand yellow, white and rose houses with flat roofs and turquoise doors', 'green date palms', 'a little white mosque with a green dome and a short minaret', 'a great mosque with wide green domes and two white pencil shaped minarets', 'a white palace with red and cream striped arches', 'sand yellow wall with a gate between two round towers', 'a low sand yellow mud wall'),
 'pe': ('Persane', 'Persian', 'ochre mud brick houses with little round domed roofs, blue doors and square wind towers', 'dark green cypress trees', 'a little mosque with a turquoise dome', 'a great mosque with large turquoise domes and a tall blue tiled portal', 'a pillared palace with a blue tiled facade', 'ochre mud brick wall with a pointed arch gate covered in blue tiles', 'a low ochre mud brick wall'),
 'as': ('Bengale et Assam', 'Bengali', 'huts with curved golden yellow thatched roofs and reddish mud walls', 'green banana plants', 'a little terracotta red Bengali temple with a curved roof', 'terracotta red temples with curved roofs and a brick mosque with small white domes', 'a long terracotta red palace with curved eaves', 'low terracotta red brick wall with an arched gate', 'a green and yellow bamboo fence'),
 'zh': ('Chinoise', 'Chinese', 'white houses with blue grey tiled roofs with upturned eaves and red doors', 'green pine trees', 'a little red Chinese shrine with a yellow tiled roof', 'a tall red pagoda with green roofs', 'a red palace hall with a golden yellow roof', 'grey brick crenellated wall with a red two storey gate tower', 'a low white wall topped with blue grey tiles'),
 'ko': ('Coréenne', 'Korean', 'low white houses with rounded golden straw roofs and blue grey curved tiled roofs', 'green pine trees', 'a little Korean pavilion with a blue grey tiled roof and red and green painted beams', 'a large Korean temple hall with a jade green double roof and a stone pagoda', 'a royal hall with a double curved jade green roof and red columns', 'low grey stone wall with a gate pavilion with red and green painted beams', 'a low wall of round grey stones'),
 'ja': ('Japonaise', 'Japanese', 'wooden townhouses with indigo blue tiled roofs, white paper windows and golden brown thatched farmhouses', 'pink cherry trees', 'a little vermilion red torii shrine gate', 'a vermilion red five storey pagoda', 'a white castle keep with stacked indigo blue roofs', 'grey sloping stone wall with a dark wooden gate', 'a brown bamboo fence'),
 'no': ('Nomade des steppes', 'Mongolian steppe', 'round white felt yurts with red and blue patterned bands and orange doors', 'blue and yellow prayer flags on poles', 'a little white stupa with a golden top', 'a white Mongolian monastery with a red upper floor and a green and gold roof', 'a very large white and gold royal yurt with red banners', 'ochre earth wall with a red wooden gate', 'a brown wooden fence'),
 'bu': ('Indochinoise', 'Siamese and Burmese', 'brown teak stilt houses with steep vermilion red and green roofs', 'green palm trees', 'a little golden bell shaped stupa', 'temple halls with layered red and green pointed roofs and tall golden bell shaped stupas', 'a white and gold palace with a tall tiered spire', 'low white wall with a tiered gate', 'a brown teak palisade'),
 'ma': ('Insulindienne', 'Javanese Malay', 'wooden stilt houses with sweeping brown palm thatch roofs and red and ochre walls', 'green coconut palms', 'a little mosque with a three tiered terracotta red pyramid roof', 'a great mosque with a three tiered terracotta red pyramid roof', 'a white and gold pillared palace hall with a wide brown roof', 'low red brick wall with a split gate', 'a brown bamboo palisade'),
 'af': ('Est-africaine', 'Ethiopian highland', 'round houses with conical golden straw roofs and reddish earth walls', 'dark green juniper trees', 'a little round Ethiopian church with red, yellow and green painted walls and a conical straw roof', 'a large round church with red, yellow and green painted walls', 'a tawny stone castle with round domed towers', 'brown stone wall with an arched gate', 'a brown thorn fence'),
 'eupt': ('Portugaise', 'Portuguese colonial', 'white, pink and yellow houses with blue window frames and tile red roofs', 'green palm trees', 'a little white chapel with yellow trim and a bell gable', 'a white church with two square bell towers', 'a white palace with blue tile panels', 'whitewashed wall with a yellow trimmed gate and round sentry boxes', 'a low whitewashed wall'),
 'eunl': ('Néerlandaise', 'Dutch colonial', 'narrow brick red, brown and cream houses with stepped gables, white windows and green shutters', 'round green trees', 'a little windmill with white sails', 'a cream town hall with a blue grey domed clock tower and two windmills', 'a brick red governor house with a white portico', 'low brick red rampart with grass on top and a white gate', 'a brown wooden palisade'),
 'eugb': ('Britannique', 'English colonial', 'brick red Georgian houses with white sash windows and slate blue roofs', 'round green trees', 'a little white church with a pointed slate blue steeple', 'a large white church with a tall pointed steeple', 'a white columned government house with a green copper dome', 'grey stone wall with a plain arched gate', 'a white wooden fence'),
 'eufr': ('Française', 'French colonial', 'pale yellow and cream houses with blue shutters and steep slate blue roofs', 'clipped green trees', 'a little cream church with a pointed slate blue bell tower', 'a cream church with a gilded blue dome', 'a long palace with a slate blue mansard roof', 'cream stone wall with a classical gate', 'a low cream stone wall'),
 'eues': ('Espagnole', 'Spanish colonial', 'ochre, white and rose houses with green wooden balconies and tile red roofs', 'green palm trees', 'a little ochre mission church with a bell wall', 'a large ochre baroque cathedral with two bell towers and a blue tiled dome', 'a white palace with a long arcade and a tile red roof', 'ochre stone wall with an arched gate and domed sentry boxes', 'a low ochre mud wall'),
 'euru': ('Russe', 'Russian', 'brown log houses with carved blue and white window frames and dark green roofs', 'dark green fir trees', 'a little wooden church with one golden onion dome', 'a white cathedral with golden and blue onion domes', 'a red and white palace with a green tent shaped roof', 'brick red kremlin wall with green tent shaped tower roofs and a gate', 'a brown palisade of pointed logs'),
}
HV = {1: 'hameau', 2: 'village', 3: 'bourg', 4: 'ville', 5: 'grande cité'}
def ouverte(l, q, h, v, m, M, pal):
    return {1: f'a tiny {q} hamlet: one single row of five {h}, {m} in the middle',
            2: f'a {q} village: two stacked rows of about ten {h}, {v}, {m} at the top in the middle',
            3: f'a small {q} market town: three stacked rows of about eighteen {h}, {v}, a little market with striped coloured awnings at the bottom, {m} at the top in the middle',
            4: f'a {q} town: four stacked rows of about thirty {h}, {v}, a market with striped coloured awnings at the bottom, at the top {M}',
            5: f'a great {q} city, wide and dense: five stacked rows of very many small {h}, {v}, {pal} in the middle, at the top {M}'}[l]
def muree(l, q, h, v, m, M, pal, w, c):
    return {1: f'a tiny {q} hamlet: {c} all along the bottom with a simple opening, one single row of five {h} behind it, {m} in the middle',
            2: f'a fortified {q} village: one low plain {w} all along the bottom, two stacked rows of about ten {h} above it, {m} at the top in the middle',
            3: f'a fortified {q} town: one long {w} and two small towers all along the bottom, three stacked rows of about eighteen {h} above it, {v}, {m} at the top in the middle',
            4: f'a {q} city: one long {w} all along the bottom, above it rows of {h}, {v}, at the top {M}',
            5: f'a great {q} capital city, wide and dense: two stacked tiers of high {w}, with six tall towers flying plain coloured pennants, all along the bottom, above them five rows of very many small {h}, {pal} in the middle, at the top {M}'}[l]
# forts : nom, style, murs et tours, caserne
D = {
 'ar': ('Arabe et ottoman', 'Arab Ottoman', 'sand yellow walls with rounded crenellations and round towers', 'a little white mosque with a green dome'),
 'mu': ('Indien et persan', 'Mughal Indian', 'brick red sandstone walls with pointed merlons and round towers capped with small white domes', 'a cream palace hall with flat roofs'),
 'zh': ('Chinois', 'Chinese', 'grey brick crenellated walls and square towers with blue grey upturned roofs and red columns', 'a red hall with a golden yellow roof'),
 'ja': ('Japonais', 'Japanese', 'sloping grey stone bases, white plaster walls and turrets with indigo blue tiled roofs', 'a white keep with stacked indigo blue roofs'),
 'hi': ('Hindou', 'Hindu Rajput', 'ochre stone walls with rounded merlons and round bastions topped with small saffron domed kiosks', 'a pink palace hall with blue balconies'),
 'sk': ('Sikh', 'Punjabi Sikh', 'warm brick orange walls with pointed merlons and round towers with cream tops', 'a little white Sikh gurdwara with a golden fluted dome'),
 'pe': ('Persan', 'Persian', 'ochre mud brick walls with a band of turquoise tiles and tapering round towers', 'a pillared hall with a turquoise dome'),
 'as': ('Bengali', 'Bengali', 'low terracotta red brick walls with round towers capped with curved golden yellow thatched roofs', 'a terracotta red hall with a curved roof'),
 'ko': ('Coréen', 'Korean', 'low walls of grey stone blocks and open wooden pavilions with red and green painted beams and blue grey curved tiled roofs', 'a low white hall with a jade green double roof'),
 'no': ('Des steppes', 'Mongolian steppe', 'thick ochre rammed earth walls with brown timber palisades and square wooden watchtowers with red cloth banners', 'a large round white felt yurt with red and blue bands'),
 'bu': ('Indochinois', 'Siamese and Burmese', 'white walls with leaf shaped merlons and brown teak towers with tiered vermilion red and green pointed roofs', 'a teak hall with a layered red and green roof and a golden spire'),
 'ma': ('Insulindien', 'Javanese Malay', 'red brick walls and brown wooden stockades with towers under sweeping brown palm thatch roofs', 'an open wooden hall with a three tiered terracotta red roof'),
 'af': ('Est-africain', 'Ethiopian highland', 'tawny brown stone walls with rounded crenellations and round towers with domed stone tops', 'a tawny stone keep with a golden conical straw roof beside it'),
 'eupt': ('Portugais', 'Portuguese', 'whitewashed walls with yellow corner stones and round sentry boxes with red caps', 'a white chapel with a tile red roof'),
 'eunl': ('Néerlandais', 'Dutch', 'low brick red ramparts with grass on top and white stone corners', 'a brick red barracks with stepped gables and an orange roof'),
 'eugb': ('Britannique', 'English', 'grey stone ramparts with square cannon openings', 'a brick red barracks with white windows and a slate blue roof'),
 'eufr': ('Français', 'French', 'cream stone ramparts with sharp corners and small round sentry boxes with blue caps', 'a pale yellow barracks with a steep slate blue roof'),
 'eues': ('Espagnol', 'Spanish', 'thick ochre stone walls with domed sentry boxes', 'a white barracks with an arcade and a tile red roof'),
 'euru': ('Russe', 'Russian', 'brown log walls and square log towers with dark green tent shaped roofs', 'a brown log barracks with a green roof and a small golden onion dome'),
}
FN = {1: 'tour de guet', 2: 'fortin', 3: 'fort', 4: 'forteresse', 5: 'citadelle'}
def fort(l, q, w, k):
    return {1: f'one single small {q} watchtower with a short piece of wall on each side, {w}, one plain red pennant on top',
            2: f'a small {q} fort: one wall with one gate and two towers, {w}, one plain red pennant on top',
            3: f'a {q} fort: one long wall with one gate and four towers, {w}, {k} rising behind the wall, plain red pennants',
            4: f'a large {q} fortress: two stacked tiers of walls, one strong gate and six towers, {w}, {k} rising behind them, bronze cannons in the openings, plain red pennants',
            5: f'a huge {q} citadel, wide and powerful: three stacked tiers of walls, one monumental gate and ten tall towers, {w}, {k} at the top in the middle, bronze cannons in the openings, many plain red pennants'}[l]
def texte(l, v, sans=''):
    return ('Hand coloured antique map engraving, flat two dimensional drawing like a paper theatre backdrop. Straight front elevation of ' + v + '. Every building faces the viewer squarely, only the front faces visible, everything standing on one thin horizontal ink line. '
            + ('Long low strip, three times as wide as tall. ' if l == 1 and 'tower with' not in v else 'Compact shape, a little wider than tall. ') +
            'Fine sepia ink outlines filled with flat washes of rich coloured ink, each colour clearly visible on roofs, domes and walls, on warm parchment toned stone. Matte aged ink colours, bold simple shapes readable at tiny size. '
            'Centered alone on a plain empty white background, no perspective, no ground, no landscape, no sky, no people, no text, no frame' + sans + '.')
N = 1; G1, G2, G3 = '★ Carte 1 · Villes sans muraille', '★ Carte 2 · Villes fortifiées', '★ Carte 3 · Forts'
RECUS = {k[:-2] for k in __import__('json').load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../assets/v2/buildings/manifest.json')))}   # déjà livrées dans le jeu
L = [[f'b_curb_{k}_{l}', f'{n} · {HV[l]} (niveau {l})', G1, texte(l, ouverte(l, q, h, v, m, M, pal), ', no city wall'), 'buildings', N] for k, (n, q, h, v, m, M, pal, w, c) in C.items() for l in range(1, 6)]
L += [[f'b_cfort_{k}_{l}', f'{n} · {HV[l]} fortifié{"" if l < 4 else "e"} (niveau {l})', G2, texte(l, muree(l, q, h, v, m, M, pal, w, c)), 'buildings', N] for k, (n, q, h, v, m, M, pal, w, c) in C.items() for l in range(1, 6)]
L += [[f'b_cdef_{k}_{l}', f'{n} · {FN[l]} (niveau {l})', G3, texte(l, fort(l, q, w, k2)), 'buildings', N] for k, (n, q, w, k2) in D.items() for l in range(1, 6)]
assert len(L) == 285, len(L)
# ponts, quais, campagnes : mêmes régions et mêmes niveaux que les anciennes images, clé précédée d'un c
RG = {'eu': 'Europe', 'af': 'Afrique de l’Est', 'pm': 'Moyen-Orient', 'in': 'Inde', 'ea': 'Asie de l’Est', 'sea': 'Asie du Sud-Est', 'st': 'Steppe', 'hm': 'Himalaya'}
PONT = {
 'af': ('an old Ethiopian footbridge, a single brown stone arch with a low parapet', 'an old Ethiopian fortified bridge, four round brown stone arches, one round guard tower with a golden straw roof at one end', 'a great Ethiopian fortified bridge, seven round brown stone arches, one tall battlemented gate tower with a red pennant at each end'),
 'pm': ('a simple Persian bridge, two low pointed arches of ochre brick with a turquoise tiled band', 'a fortified Persian bridge, five pointed arches of ochre brick, one square tower with a turquoise dome in the middle', 'a great Persian bridge, two storeys of many pointed ochre brick arches, a tall tower with a turquoise dome at each end'),
 'in': ('a small Indian bridge, flat ochre stone slabs on four short carved pillars', 'a fortified Indian bridge, five brick red stone arches, one gate tower with a small white dome at one end', 'a great Rajput bridge, ten brick red stone arches, a scalloped gate with white domed kiosks at each end'),
 'ea': ('a small humped Chinese wooden bridge with bright red lacquered railings', 'a Chinese moon bridge of pale stone with one high round arch, one red gate pavilion with a blue grey upturned roof at its top', 'a great Chinese covered bridge on grey stone piers, a long red pillared gallery with three tiered blue grey roofs, a red gate tower at each end'),
 'sea': ('a small yellow bamboo bridge on thin stilts with a little golden thatched shelter', 'a brown teak bridge on tall stilts with one guard house with a red pointed roof and a palisade gate', 'a great brown teak bridge on tall stilts, a carved red and gold roofed gate at each end and a roofed pavilion in the middle'),
 'hm': ('a Tibetan rope bridge hanging between two grey stone posts with a line of blue, white, red, green and yellow prayer flags', 'a Himalayan timber cantilever bridge on grey stone piers, one white stone guard tower with a red band and a golden top at one end', 'a great Himalayan covered timber bridge, a tall white stone gate tower with a red band and a golden roof at each end, lines of coloured prayer flags'),
}
PONT_EU = ('a European colonial bridge, two low round arches of pale grey stone with a plain parapet and one iron lantern', 'a European fortified bridge, four round arches of pale grey stone, one square guard house with a slate blue roof and a small red pennant at one end', 'a great European fortified bridge, seven round arches of pale grey stone, a tall square gate tower with a slate blue pointed roof at each end, red pennants')
PN = {1: 'pont simple', 2: 'pont fortifié', 3: 'grand pont fortifié'}
TRAV = [('gue_af', 'Gué · Afrique de l’Est', 'a straight line of flat brown stepping stones between two tall wooden marker poles with red cloth'),
 ('gue_st', 'Gué · Steppe et Moyen-Orient', 'one long low horizontal row of ten separate flat grey stones seen from the side, a stone cairn with a tall pole and a blue cloth at each end, no hills, no horizon, no shore'),
 ('gue_hm', 'Gué · Himalaya', 'a straight line of round grey boulders between two posts joined by a rope with coloured prayer flags'),
 ('gue_ea', 'Gué · Asie de l’Est', 'one long low horizontal row of ten separate square grey stepping stones seen from the side, a tall red wooden lantern post at the left end and a red wooden signpost at the right end, no path, no road'),
 ('bac_af', 'Bac · Afrique et Nil', 'a Nile ferry boat, a wide brown wooden barge with one tall slanted cream sail with a red stripe, loaded with sacks'),
 ('bac_pm', 'Bac · Perse et Inde', 'an Indian ferry boat, a broad brown flat boat with a high carved blue and red stern and a striped awning, loaded with bales'),
 ('bac_hm', 'Bac · Himalaya', 'a Tibetan ferry boat, a long flat brown barge with a carved horse head at the prow and coloured prayer flags, loaded with bundles'),
 ('bac_ea', 'Bac · Asie de l’Est', 'a Chinese ferry boat, a long flat brown sampan with an arched golden bamboo mat roof and red lanterns'),
 ('bac_sea', 'Bac · Asie du Sud-Est', 'a Siamese ferry boat, a long brown canoe with a bamboo platform, a golden thatched shade and a carved red prow'),
 ('pontons', 'Pont de bateaux', 'one long straight wooden plank walkway with rope railings lying directly on the decks of eight small rowing boats, the eight boats packed side by side in one single row underneath the walkway and carrying it, their pointed bows with red and blue painted hulls facing the viewer, no pillars, no posts, no pier'),
 ('glace', 'Passage sur la glace', 'a long flat band of pale blue ice with fine cracks, a row of small green fir branches planted on it, a red wooden sledge in the middle')]
# région : peuple, hangar, arbre, bateau, grue
LIEU = {
 'af': ('Ethiopian and Nile', 'round hut with a golden conical straw roof and a reddish earth wall', 'green acacia trees', 'brown boat with a slanted cream sail'),
 'pm': ('Persian and Mesopotamian', 'ochre mud brick shed with small domes and a blue door', 'green date palms', 'brown boat with a cream triangular sail'),
 'in': ('Indian', 'brick red shed with a terracotta tiled roof and green shutters', 'dark green mango trees', 'brown boat with a carved blue stern'),
 'ea': ('Chinese', 'white shed with a blue grey upturned tiled roof and a red door', 'green pine trees', 'brown junk with ribbed russet sails'),
 'sea': ('Siamese and Malay', 'brown stilt house with a steep golden thatched roof', 'green coconut palms', 'long brown boat with a red carved prow'),
 'st': ('Mongolian and Central Asian', 'round white felt yurt with red and blue bands and an orange door', 'green poplar trees', ''),
}
QN = {1: 'embarcadère', 2: 'halage', 3: 'grand halage'}
def quai(l, q, h, v, b):
    return {1: f'a small {q} boat landing, one short wooden jetty on posts, one {b} beside it and two clay jars',
            2: f'a {q} boat landing, one {h}, a long wooden jetty on posts with a wooden winch, two boats, each a {b}',
            3: f'a large {q} boat harbour, one long stone quay with steps, three warehouses in a row, each a {h}, one tall wooden crane, four boats, each a {b}'}[l]
def camp(q, h, v): return f'a pioneer camp of {q} settlers, two cream tents with red edges, one unfinished house frame of yellow timber, one {h}, stacked brown logs, a brown furrowed strip of earth along the bottom'
def car(q, h, v): return f'a small {q} roadside stop at a crossroads, one tall carved stone waymarker with a red painted top in the middle, one {h} with a striped awning on the left, one of the {v} on the right'
CHAMP = {'af': 'golden sorghum', 'pm': 'golden wheat and green clover', 'in': 'bright green rice', 'ea': 'bright green rice', 'sea': 'bright green rice', 'st': 'golden barley and green pasture'}
def ferme(l, r, q, h, v):
    c = CHAMP[r]
    return f'a small {q} farm, one {h}, one golden haystack, one of the {v}, two flat horizontal strips of {c} along the bottom' if l == 1 else f'a large {q} farm estate, a row of four buildings, the biggest in the middle and each a {h}, a tall round granary, two golden haystacks, {v}, four flat horizontal strips of {c} along the bottom'
PL = {'af': 'round dark green coffee bushes with red berries', 'pm': 'green date palms heavy with orange dates', 'in': 'dark green tea bushes and blue flowering indigo', 'ea': 'rounded dark green tea bushes', 'sea': 'dark green clove trees with red buds', 'st': 'white cotton plants and small apricot trees'}
def plant(l, r, q, h, v):
    c = PL[r]
    return f'a small {q} plantation, one {h} behind one neat straight row of {c}, one thin brown strip of earth along the bottom' if l == 1 else f'a large {q} plantation, a big white planter house in the middle and two drying sheds, each a {h}, three neat straight rows of {c} stacked in flat horizontal bands along the bottom, baskets of harvest'
def mine(l, r, q, h, v):
    return f'a small {q} mine, one dark arched tunnel mouth framed with brown timber in a low flat grey and ochre rock face, one {h} beside it, a small cart of orange ore' if l == 1 else f'a large {q} mining works, three dark tunnel mouths framed with brown timber in a wide flat grey and ochre rock face, two brick red smelting furnaces with orange fire, two sheds, each a {h}, a tall wooden winch, piles of orange and green ore'
AR = {'pm': 'dark green cedar trees', 'in': 'tall green teak trees', 'ea': 'dark green pine trees', 'sea': 'tall green jungle trees and ferns', 'st': 'white birch trees with yellow green leaves'}
CAB = {'st': 'small brown log cabin with a dark green roof'}
def foret(l, r, q, h, v):
    a, h = AR[r], CAB.get(r, h)
    return f'a small {q} woodcutter camp, one {h}, three {a} in a row behind it, one stack of cut orange brown logs in front' if l == 1 else f'a large {q} timber yard, a row of seven {a} behind, one wooden sawmill with a red water wheel in the middle, two sheds, each a {h}, three big stacks of cut orange brown logs in front'
DIV = [('prosp_in', 'Prospecteurs · Inde', 'a small Indian prospecting camp, one tall wooden tripod with a rope and a bucket over a dark pit, one cream tent with red edges, piles of orange and green ore, picks and sieves'),
 ('prosp_ea', 'Prospecteurs · Asie de l’Est', 'a small Chinese prospecting camp, one bamboo hoist with a rope and a basket over a dark pit, one golden straw shelter with a red lantern, piles of orange and green ore, a wooden sluice'),
 ('perles_1', 'Pêcherie de perles I', 'a small pearl fishery, one golden palm frond hut on a wooden pier, one brown boat with a cream sail, two baskets of pale pink shells'),
 ('perles_2', 'Pêcherie de perles II', 'a large pearl fishery, a long wooden pier with four golden palm frond huts, three brown boats with cream and red sails, green date palms, many baskets of pale pink shells and white pearls'),
 ('saline_1', 'Saline I', 'a small salt works, one brown wooden hut with a red tiled roof, three pointed white heaps of salt in a row, one flat strip of pale blue salt pans along the bottom'),
 ('saline_2', 'Saline II', 'a large salt works, a row of three long brown storehouses with red tiled roofs and a small windmill, seven pointed white heaps of salt in a row, three flat strips of pale blue and pink salt pans along the bottom')]
def texte2(v, eau=0):   # eau : le fleuve ou la mer est déjà dessiné sur la carte, on laisse vide dessous
    base = {0: 'lined up on one straight horizontal base', 1: 'with nothing below it', 2: 'the openings under the deck are empty and show the plain white background'}[eau]
    return ('Hand coloured antique map engraving, flat two dimensional drawing like a paper theatre backdrop. Straight side elevation of ' + v + '. Everything is drawn squarely from the side at eye level, ' + base + '. Compact strip, about twice as wide as tall. '
            'Fine sepia ink outlines filled with flat washes of rich coloured ink, each colour clearly visible. Matte aged ink colours, bold simple shapes readable at tiny size. '
            'Centered alone on a plain empty white background, no perspective, no landscape, no sky, no people, no animals, no text, no frame' + (', no water, no river, no waves, no reflection' if eau else '') + '.')
G4, G5, G6 = '★ Carte 4 · Ponts, gués et bacs', '★ Carte 5 · Quais', '★ Carte 6 · Campagnes'
ROM = {1: 'I', 2: 'II'}; M = []
M += [[f'b_cpont_{r}_{l}', f'{RG[r]} · {PN[l]}', G4, texte2(PONT[r][l - 1], 2)] for r in PONT for l in (1, 2, 3)]
M += [[f'b_cpont_eu_{l}', f'Europe · {PN[l]}', G4, texte2(PONT_EU[l - 1], 2)] for l in (1, 2, 3)]
EU = ('European colonial', 'cream warehouse with a slate blue roof and green shutters', 'round green trees', 'brown longboat with a white sail and a red and blue hull')
M += [[f'b_cquai_eu_{l}', f'Europe · {QN[l]} (niveau {l})', G5, texte2(quai(l, *EU), 1)] for l in (1, 2, 3)] + [['b_ccar_eu', 'Carrefour · Europe', G6, texte2(car(*EU[:3]))]]
M += [['b_c' + k, n, G4, texte2(v, 2 if k == 'pontons' else 1)] for k, n, v in TRAV]
M += [[f'b_cquai_{r}_{l}', f'{RG[r]} · {QN[l]} (niveau {l})', G5, texte2(quai(l, *LIEU[r]), 1)] for r in LIEU if r != 'st' for l in (1, 2, 3)]
for nom, k, f in (('Ferme', 'ferme', ferme), ('Plantation', 'plant', plant), ('Mine', 'mine', mine), ('Camp forestier', 'foret', foret)):
    M += [[f'b_c{k}_{r}_{l}', f'{nom} {ROM[l]} · {RG[r]}', G6, texte2(f(l, r, *LIEU[r][:3]))] for r in LIEU if not (k == 'foret' and r == 'af') for l in (1, 2)]
for nom, k, f in (('Camp de défricheurs', 'camp', camp), ('Carrefour', 'car', car)): M += [[f'b_c{k}_{r}', f'{nom} · {RG[r]}', G6, texte2(f(*LIEU[r][:3]))] for r in LIEU]
M += [['b_c' + k, n, G6, texte2(v, k[:6] == 'perles')] for k, n, v in DIV]
BIS = set()   # clés dont on redemande une deuxième version
assert len(M) == 115, len(M); L += [x + ['buildings', 2 if x[0] in BIS else N] for x in M]; assert len({x[0] for x in L}) == 400; from fiches_plates import F as FICHES
L += [x + ['buildings', N] for x in FICHES]; L = [x for x in L if x[0] not in RECUS]
NEG = 'isometric, three quarter view, corner view, side walls, perspective, 3d render, photo, monochrome, sepia only, colourless, realistic lighting, dark shadow, cast shadow, ground slab, rocks, cliff, island, pedestal, landscape, sky, clouds, people, animals, text, letters, signature, frame, border, sheet of paper, scroll, torn paper, coloured background, blurry, modern buildings'
if __name__ == '__main__':
    s = open(F, encoding='utf-8').read(); D0, D1 = '// début essai ville\n', '// fin essai ville\n'
    assert 'ESSNEG' in s, "l'atelier doit déjà porter les crochets du groupe (git show v2.569:tools/factions/essai_ville.py)"
    if D0 in s: s = s[:s.index(D0)] + s[s.index(D1) + len(D1):]
    s = re.sub(r"var ESSNEG='.*?';\n", '', s, flags=re.S); i = s.index('function prefFor(it){')
    s = s[:i] + "var ESSNEG='" + NEG.replace(', rocks', ",'\n+'rocks").replace(', people', ",'\n+'people") + "';\n" + s[i:]
    i = s.index('var NEUF={};EXTRA.forEach'); s = s[:i] + D0 + "var ESSAI=JSON.parse(''\n+'" + ecrire(L) + "'\n);\nEXTRA=ESSAI.concat(EXTRA);\n" + D1 + s[i:]
    s = s.replace('/^b_essai_/', '/^b_(essai|curb|cfort|cdef)_/').replace('/^(l|b_essai)_/', '/^(l|b_essai|b_curb|b_cfort|b_cdef)_/').replace("\\u2605 Essai'", "\\u2605 Carte'")
    CL = 'c(urb|fort|def|pont|pontons|glace|gue|bac|quai|camp|prosp|car|ferme|mine|plant|foret|perles|saline|mosq|egl|temp|mon|port|wall|pal|pop|quart|atel|relais|eau|res)'; OLD = 'c(urb|fort|def|pont|pontons|glace|gue|bac|quai|camp|prosp|car|ferme|mine|plant|foret|perles|saline)'
    s = s.replace('/^b_(essai|curb|cfort|cdef)_/', f'/^b_(essai|{CL})(_|$)/').replace('/^(l|b_essai|b_curb|b_cfort|b_cdef)_/', f'/^(l_|b_(essai|{CL})(_|$))/')
    s = s.replace(f'(essai|{OLD})', f'(essai|{CL})')   # familles ajoutées
    open(F, 'w', encoding='utf-8').write(s); from collections import Counter; print(len(L), 'images', dict(Counter(x[2] for x in L)))
