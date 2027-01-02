"""Villes et forts de la carte, dessinés à plat (style retenu : gravure coloriée, façade de face, couleur attachée à chaque partie). Cinq niveaux, 13 civilisations et 6 puissances européennes.
Clés : b_curb_<culture>_<niveau> ville ouverte, b_cfort_<culture>_<niveau> ville murée, b_cdef_<style>_<niveau> fort. Fond blanc, sans le style commun de l'atelier.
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
RECUS = {f'b_curb_{k}_1' for k in C} | {f'b_cfort_{k}_4' for k in C}
L = [[f'b_curb_{k}_{l}', f'{n} · {HV[l]} (niveau {l})', G1, texte(l, ouverte(l, q, h, v, m, M, pal), ', no city wall'), 'buildings', N] for k, (n, q, h, v, m, M, pal, w, c) in C.items() for l in range(1, 6)]
L += [[f'b_cfort_{k}_{l}', f'{n} · {HV[l]} fortifié{"" if l < 4 else "e"} (niveau {l})', G2, texte(l, muree(l, q, h, v, m, M, pal, w, c)), 'buildings', N] for k, (n, q, h, v, m, M, pal, w, c) in C.items() for l in range(1, 6)]
L += [[f'b_cdef_{k}_{l}', f'{n} · {FN[l]} (niveau {l})', G3, texte(l, fort(l, q, w, k2)), 'buildings', N] for k, (n, q, w, k2) in D.items() for l in range(1, 6)]
L = [x for x in L if x[0] not in RECUS]; assert len(L) == 202, len(L)
NEG = 'isometric, three quarter view, corner view, side walls, perspective, 3d render, photo, monochrome, sepia only, colourless, realistic lighting, dark shadow, cast shadow, ground slab, rocks, cliff, island, pedestal, landscape, sky, clouds, people, animals, text, letters, signature, frame, border, sheet of paper, scroll, torn paper, coloured background, blurry, modern buildings'
if __name__ == '__main__':
    s = open(F, encoding='utf-8').read(); D0, D1 = '// début essai ville\n', '// fin essai ville\n'
    assert 'ESSNEG' in s, "l'atelier doit déjà porter les crochets du groupe (git show v2.569:tools/factions/essai_ville.py)"
    if D0 in s: s = s[:s.index(D0)] + s[s.index(D1) + len(D1):]
    s = re.sub(r"var ESSNEG='.*?';\n", '', s, flags=re.S); i = s.index('function prefFor(it){')
    s = s[:i] + "var ESSNEG='" + NEG.replace(', rocks', ",'\n+'rocks").replace(', people', ",'\n+'people") + "';\n" + s[i:]
    i = s.index('var NEUF={};EXTRA.forEach'); s = s[:i] + D0 + "var ESSAI=JSON.parse(''\n+'" + ecrire(L) + "'\n);\nEXTRA=ESSAI.concat(EXTRA);\n" + D1 + s[i:]
    s = s.replace('/^b_essai_/', '/^b_(essai|curb|cfort|cdef)_/').replace('/^(l|b_essai)_/', '/^(l|b_essai|b_curb|b_cfort|b_cdef)_/').replace("\\u2605 Essai'", "\\u2605 Carte'")
    open(F, 'w', encoding='utf-8').write(s); from collections import Counter; print(len(L), 'images', dict(Counter(x[2] for x in L)))
