"""Quinze façons de dessiner la même ville à plat, pour choisir le style des villes de la carte. Groupe « ★ Essai · Ville en 2D », clés b_essai_01 à _15, fond blanc (on pourra les fondre dans la carte), sans le style commun de l'atelier. Après europe_img.py. Puis : python3 tools/mk_atelier.py"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from manquants_img import ecrire, F
V = 'a walled city of old north India with one gate, about twenty five small flat roofed houses, one mosque with a bulbous white dome and two slender minarets'
W = ' Small map symbol, compact shape a little wider than tall, the whole city visible and centered, calm muted colours of an old hand painted map, pale ochre, sand, faded brick red and soft grey, thin brown outlines. Isolated on a plain pure white background, no ground, no cast shadow, no landscape, no sky, no people, no text, no frame.'
X = [
 ('Silhouette gravée, de face', f'Flat front elevation drawing of {V}, seen exactly from the front at eye level like a skyline, houses side by side and stacked in two or three rows behind the wall, fine copperplate engraving lines with a light watercolour wash.'),
 ('Aquarelle douce, de face', f'Soft watercolour front view of {V}, seen exactly from the front like a skyline, loose light washes, very few ink lines, pale and airy, the bottom edge of the wall fading softly into white.'),
 ('Symbole de carte du XVIe siècle', f'Town symbol cut from a 16th century European printed map, {V}, drawn as a tight little cluster of tiny houses and towers in side view, simple thin ink lines, roofs touched with flat faded red wash, walls left cream.'),
 ('Plan vu du dessus, gravé', f'Top down plan of {V}, seen exactly from directly above, irregular round city wall with small towers, blocks of flat rooftops, narrow streets, the mosque dome seen as a circle in its courtyard, fine engraved ink lines and flat pale washes.'),
 ('Plan vu du dessus, aquarelle', f'Hand painted watercolour town plan of {V}, seen exactly from directly above, rooftops as little irregular flat shapes in sand, ochre and brick red, streets left white, a thin brown line for the wall, like an 18th century military survey map.'),
 ('Vue cavalière à plat', f'Flat cavalier view of {V} in the manner of a 17th century town atlas, seen from high above, every house the same small size, parallel lines, flat pale colours, no perspective depth, no dark shading.'),
 ('Miniature ottomane', f'City from a 16th century Ottoman topographical miniature, {V}, completely flat drawing without perspective, each building seen from the front and placed one above the other inside the wall drawn from above, clean thin outlines, flat soft pastel colours with a few touches of gold.'),
 ('Miniature moghole', f'City detail from a Mughal miniature painting, {V}, flat decorative composition, delicate brush outlines, pink sandstone walls, white marble dome, fine patterned parapets, flat matte colours.'),
 ('Encre sépia seule', f'Small sepia ink pen drawing of {V}, front view, only brown ink lines on white with a very light single tone beige wash, sketchy and elegant like a travel notebook.'),
 ('Gravure sur bois, deux couleurs', f'Old woodcut print of {V}, front view, bold simple brown lines, only two flat colours, faded brick red and pale sand, slightly rough edges, very readable at tiny size.'),
 ('Papier découpé', f'Flat layered silhouette of {V}, front view, simple clean shapes without outlines, three or four matte tones of sand, terracotta and warm grey, like cut paper, minimal detail, very readable at tiny size.'),
 ('Signe de carte militaire', f'Conventional town sign from a late 18th century hand drawn survey map, {V} reduced to an irregular ring wall and tightly packed small solid red and ochre blocks seen from directly above, a small drawn mosque standing upright in the middle, thin precise ink lines, flat watercolour tint.'),
 ('Rouleau peint chinois', f'City detail from an old Chinese painted map scroll, {V}, buildings drawn in simple flat side view inside a crenellated wall shown as a soft oval, fine even ink outlines, light mineral colours, lots of empty white between houses.'),
 ('Vignette aux bords fondus', f'Delicate engraved vignette of {V}, slightly raised front view, fine pale brown hatching, faint watercolour tint, all the lower and side edges dissolving gradually into the white paper, light and low in contrast.'),
 ('Emblème simple', f'Simple emblem standing for {V}, only the arched gate between two round towers with the dome and the two minarets rising behind it and four small houses on each side, flat front view, clean even brown outlines, flat muted colours, very readable at tiny size.'),
]
N = 2; G = '★ Essai · Ville en 2D'
L = [[f'b_essai_{i + 1:02d}', f'{i + 1}. {n}', G, p + W, 'buildings', N] for i, (n, p) in enumerate(X)]
assert len(L) == 15
NEG = '3d render, three quarter view, photo, realistic lighting, dark shadow, cast shadow, ground, rocks, cliff, island, pedestal, landscape, sky, clouds, trees, people, animals, text, letters, signature, frame, border, parchment, coloured background, blurry, modern buildings'
if __name__ == '__main__':
    s = open(F, encoding='utf-8').read(); D0, D1 = '// début essai ville\n', '// fin essai ville\n'
    if D0 in s: s = s[:s.index(D0)] + s[s.index(D1) + len(D1):]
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
