"""Essai « encre et parchemin » : style retenu n° 9 (encre sépia), niveaux 1 et 4 de chaque civilisation et des six puissances européennes. Groupe « ★ Essai · Encre et parchemin », clés b_essai_<culture>_<niveau> (eupt, eunl… pour l'Europe), fond blanc pour le détourage, sans le style commun de l'atelier. Après europe_img.py. Puis : python3 tools/mk_atelier.py"""
import sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from manquants_img import ecrire, F
# (nom, encres de couleur, hameau du niveau 1, grande ville murée du niveau 4)
C = {
 'mu': ('Moghole', 'madder red and pale ochre', 'five or six small flat roofed brick houses, a well and a tiny white mosque with one small dome', 'a walled city of old Mughal north India with one tall arched gate, rows of flat roofed houses, a palace pavilion with small domed kiosks, a great mosque with a bulbous dome and two slender minarets'),
 'hi': ('Hindoue', 'saffron ochre and brick red', 'five or six low mud houses with tiled or thatched roofs around a small stone shrine with a curved spire', 'a walled city of old Hindu India with one carved gate, rows of houses with tiled roofs and little balconies, a great temple with several tall curved carved spires'),
 'sk': ('Sikhe', 'golden yellow and pale indigo', 'five or six flat roofed brick farmhouses of Punjab and one small white shrine with a fluted golden dome', 'a walled city of old Punjab with one arched brick gate, rows of flat roofed brick houses, a great white shrine with a fluted golden dome and four small corner domes beside a square pool'),
 'ar': ('Arabe et ottomane', 'burnt sienna and verdigris green', 'five or six cube shaped mud brick houses, two date palms and a tiny mosque with one short minaret', 'a walled old Arab city with one gate between two round towers, rows of cube shaped houses with flat roofs, a covered market with small domes, a great mosque with a wide low dome and two pencil shaped minarets'),
 'pe': ('Persane', 'turquoise blue and warm ochre', 'five or six mud brick houses with little round domed roofs and a tall wind tower', 'a walled old Persian city with one high pointed arch gate, rows of mud brick houses with small domed roofs and wind towers, a great mosque with a large turquoise dome and a tall tiled portal'),
 'as': ('Bengale et Assam', 'leaf green and terracotta red', 'five or six bamboo huts with curved thatched roofs, a small pond and a few banana plants', 'a walled old Bengal city with low brick walls and one gate, rows of houses with curved thatched roofs, terracotta temples with curved eaves, a brick mosque with several small domes'),
 'zh': ('Chinoise', 'slate blue grey and faded vermilion', 'five or six low farmhouses with grey tiled gabled roofs, a little gate and one pine tree', 'a walled old Chinese city with a high crenellated wall and a two storey gate tower with upturned eaves, orderly rows of grey tiled roofs, a drum tower and a tall pagoda'),
 'ko': ('Coréenne', 'pale jade green and soft brown', 'five or six low houses with rounded straw thatched roofs, stone garden walls and a row of clay jars', 'a walled old Korean city with a low stone wall and a gate with a wide curved tiled roof, rows of dark tiled and thatched low houses, a royal hall with a double curved roof in the middle'),
 'ja': ('Japonaise', 'indigo blue and light grey', 'five or six wooden farmhouses with steep thatched roofs and a small red shrine gate', 'an old Japanese castle town with low sloping stone walls and one wooden gate, rows of low dark tiled townhouses, a white castle keep of four storeys with stacked curved roofs'),
 'no': ('Nomade des steppes', 'madder red and cream', 'five or six round white felt yurts, a wooden cart and a small fence', 'an old steppe town with a low rammed earth wall and one simple gate, many round white felt yurts mixed with low mud brick houses, one Mongolian monastery with a white wall and a tiled roof'),
 'bu': ('Indochinoise', 'gold ochre and faded vermilion', 'five or six wooden stilt houses with steep palm leaf roofs and one small golden stupa', 'a walled old Siamese and Burmese city with a low brick wall and one tiered gate, rows of steep roofed wooden houses, temple halls with layered pointed roofs, tall golden bell shaped stupas'),
 'ma': ('Insulindienne', 'umber brown and leaf green', 'five or six wooden stilt houses with sweeping saddle shaped palm thatch roofs and two coconut palms', 'an old Javanese and Malay walled city with a low brick wall and a split gate, many wooden houses with sweeping thatched roofs, a great mosque with a three tiered pyramid roof, an open pillared palace hall'),
 'af': ('Est-africaine', 'earth ochre and dark umber', 'five or six round stone and mud houses with conical thatched roofs inside a thorn fence', 'an old Ethiopian highland city with a stone wall and one gate, many round houses with conical thatched roofs, a castle with round domed corner towers, a round church with a wide thatched roof and a cross'),
 'eupt': ('Portugaise', 'tile red and azulejo blue', 'four or five small whitewashed houses with red tiled roofs and a small chapel with a bell gable', 'a walled Portuguese colonial city with low angled bastions and one gate, rows of whitewashed houses with red tiled roofs, a white church with two square bell towers'),
 'eunl': ('Néerlandaise', 'brick red and blue green', 'four or five narrow brick houses with stepped gables and a small windmill', 'a walled Dutch colonial city with low ramparts and a drawbridge gate, rows of tall narrow brick houses with stepped and bell gables, a town hall with a domed clock tower, a windmill'),
 'eugb': ('Britannique', 'brick red and slate grey', 'four or five small red brick houses with white sash windows, slate roofs and verandas', 'a walled English colonial city with low stone ramparts and one plain gate, rows of red brick Georgian houses with slate roofs, a columned government house, a white church with a pointed steeple'),
 'eufr': ('Française', 'slate blue and pale yellow', 'four or five cream stone houses with steep blue slate roofs and a small church with a pointed bell tower', 'a walled French colonial city with low pale stone ramparts and one classical gate, rows of cream stone houses with steep blue slate roofs, a domed church and a long palace with a mansard roof'),
 'eues': ('Espagnole', 'ochre yellow and tile red', 'four or five ochre houses with wooden balconies and red tiled roofs and a small mission church', 'a walled Spanish colonial city with thick stone walls, domed sentry boxes and one arched gate, rows of ochre houses with wooden balconies and red tiled roofs, a large baroque cathedral with two bell towers'),
 'euru': ('Russe', 'dark green and faded gold', 'four or five dark log houses with steep wooden roofs and a tiny wooden church with one onion dome', 'an old walled Russian city with a brick wall, square towers with pointed tent roofs and one gate, rows of log houses with steep roofs, a white cathedral with five golden onion domes'),
}
T = {1: ('Village', 'a tiny open hamlet without any wall, {}, close together'), 4: ('Grande ville', '{}, about forty buildings packed closely together')}
def texte(enc, v):
    return ('Antique pen and ink drawing of a town symbol cut from a hand drawn 18th century map: ' + v + '. Slightly raised front view, low compact shape about twice as wide as tall. '
            'Irregular sepia brown iron gall ink lines and light pen hatching. Every wall and roof keeps the warm buff colour of aged parchment, tinted with thin transparent washes of old ink, mostly sepia with small touches of faded ' + enc + '. '
            'Matte, soft and low in contrast, like ink soaked into old paper. Simple large details readable at tiny size. '
            'The foot of the town fades out in a few loose pen strokes. The whole town visible and centered, alone on a plain empty white background, no landscape, no sky, no people, no text, no frame.')
N = 2; G = '★ Essai · Encre et parchemin'
L = [[f'b_essai_{k}_{l}', f'{n} · {T[l][0]} (niveau {l})', G, texte(enc, T[l][1].format(a if l == 1 else b)), 'buildings', N] for k, (n, enc, a, b) in C.items() for l in (1, 4)]
assert len(L) == 38
NEG = '3d render, photo, realistic lighting, glossy, saturated colours, dark shadow, cast shadow, solid ground, rocks, cliff, island, pedestal, landscape, sky, clouds, people, animals, text, letters, signature, frame, border, sheet of paper, scroll, torn paper, coloured background, blurry, modern buildings'
if __name__ == '__main__':
    s = open(F, encoding='utf-8').read(); D0, D1 = '// début essai ville\n', '// fin essai ville\n'
    if D0 in s: s = s[:s.index(D0)] + s[s.index(D1) + len(D1):]
    s = re.sub(r"var ESSNEG='.*?';\n", '', s, flags=re.S)
    i = s.index('var NEUF={};EXTRA.forEach'); s = s[:i] + D0 + "var ESSAI=JSON.parse(''\n+'" + ecrire(L) + "'\n);\nEXTRA=ESSAI.concat(EXTRA);\n" + D1 + s[i:]
    def r(a, b):
        global s
        if b in s: return
        assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
    r("x[2].indexOf('\\u2605 Europe')===0)NEUF", "x[2].indexOf('\\u2605 Europe')===0||x[2].indexOf('\\u2605 Essai')===0)NEUF")
    r("  var p=pfor(it);\n  if(p.indexOf('chroma-key')>=0)return 'own';", "  var p=pfor(it);\n  if(/^b_essai_/.test(it.k))return '';   // essais de villes : fond blanc, pour les fondre dans la carte\n  if(p.indexOf('chroma-key')>=0)return 'own';")
    r("function prefFor(it){\n", "function prefFor(it){\n  if(/^b_essai_/.test(it.k))return '';   // chaque essai porte tout son style\n")
    r("var ng=it.f==='fonds'?", "var ng=/^b_essai_/.test(it.k)?ESSNEG:it.f==='fonds'?")
    r("function prefFor(it){", "var ESSNEG='" + NEG.replace(', rocks', ",'\n+'rocks").replace(', people', ",'\n+'people") + "';\nfunction prefFor(it){")
    r("(/^l_/.test(it.k)&&it.l?", "(/^(l|b_essai)_/.test(it.k)&&it.l?")
    r("return {k:x[0],p:x[3],f:x[4],g:x[2],n:x[5]||0};", "return {k:x[0],l:/^b_essai_/.test(x[0])?x[1]:'',p:x[3],f:x[4],g:x[2],n:x[5]||0};")
    r("var r=function(x){return x.g.indexOf('\\u2605 Europe 0')===0?0:", "var r=function(x){return x.g.indexOf('\\u2605 Essai')===0?-1:x.g.indexOf('\\u2605 Europe 0')===0?0:")
    r("var et=function(x){return x.indexOf('\\u2605 Europe')===0?0:", "var et=function(x){return x.indexOf('\\u2605 Essai')===0?-1:x.indexOf('\\u2605 Europe')===0?0:")
    open(F, 'w', encoding='utf-8').write(s); print(len(L), 'prompts,', len(L) * N, 'images')
