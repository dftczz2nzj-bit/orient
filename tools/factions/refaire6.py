"""Après le lot 1053 (82 images) : 16 à refaire. Les « No Europeans » passaient dans la demande positive : prompts uniquement positifs, culture nommée, négatif à part (NAS). Relançable. Puis : python3 tools/mk_atelier.py"""
import json, re, sys
E = ' One clear scene filling the whole picture, wide framing, main subject in the centre, readable at small size.'
P = ' Very wide panorama, main subject in the horizontal middle band of the picture, plain sky above, plain ground below.'
N = {
 'e_a_academie': 'Persia, Isfahan, 17th century: bearded Persian scholars in long robes and large white turbans sit on carpets around a brass astrolabe and open scrolls, blue tiled madrasa courtyard with pointed arches.' + E,
 'e_a_epidemie': 'China, Ming dynasty: an empty lane of low wooden shops with curved grey tile roofs and red paper lanterns, closed shutters, bronze incense burners smoking, one Chinese physician in a long blue robe and black silk cap.' + E,
 'e_a_frontiere': 'Vietnam, rice paddies: two groups of Vietnamese farmers in conical straw hats and brown tunics argue across a carved boundary stone, two water buffaloes between them, bamboo and thatched huts behind.' + E,
 'e_a_grain': 'Mughal India: an Indian envoy with a turban, moustache and white muslin tunic shows an empty sack to a raja with a jewelled turban seated on cushions under a red canopy, full sacks of rice beside him, scalloped arches.' + E,
 'e_a_impot': 'Mughal India: an Indian tax clerk with a red turban sits cross legged on a carpet with brass scales and an account scroll, a thin barefoot Indian farmer in a white dhoti turns out an empty purse, mud village and banyan tree.' + E,
 'e_a_incendie': 'Japan, Edo at night: wooden houses with paper screens and tiled roofs on fire, Japanese firemen in short indigo coats pass wooden buckets in a line, tall fire watch tower, orange smoke.' + E,
 'e_a_querelle': 'China, Qing court: two old Chinese mandarins with long thin white beards, embroidered silk robes and round official hats argue face to face, red lacquered columns and a dragon screen, other mandarins watch.' + E,
 'e_a_savant': 'Samarkand, 15th century: an old Central Asian astronomer with a white beard, large turban and striped silk robe kneels at a low desk with scrolls, brass astrolabe and armillary sphere, pointed arch window open on the stars.' + E,
 'e_a_solde': 'Mughal army camp at night: Indian soldiers with turbans, curved swords and round shields sit grumbling around a fire, an officer in a red turban shows an empty chest, embroidered tents and two war elephants behind.' + E,
 'e_a_volontaires': 'Burma and Siam: barefoot Southeast Asian farmers in sarongs and head cloths queue before a recruiting officer seated on a mat under a parasol, spears and round shields beside a big drum, palm trees and golden pagoda behind.' + E,
 'e_convois': 'Mongol steppe riders in fur hats and long quilted coats, with bows, gallop around a line of ox carts loaded with rice sacks, a Chinese walled city with a tiled gate tower far away.' + E,
 'f_t_palais': 'Mughal palace of red sandstone and white marble in India: onion domes, scalloped arches, small domed kiosks, a long pool, gardens with peacocks and palm trees, late afternoon light.' + P,
 'f_t_regions': 'India: a Mughal governor with a jewelled turban and long tunic sits on a richly harnessed elephant with a howdah, two turbaned riders beside him, overlooking a wide valley with villages, palm trees and a white domed town.' + P,
 'f_t_gens': 'Audience hall of a Mughal emperor: carved red sandstone columns with scalloped arches, hanging carpets, rows of Indian courtiers with coloured turbans, long tunics and sashes standing before a high marble throne.' + P,
 'f_t_chantiers': 'India, 12th century: a half built Hindu stone temple tower wrapped in bamboo poles tied with rope, a long earth ramp, elephants dragging carved stone blocks, barefoot masons in white dhotis, ox carts.' + P,
 'f_t_libres': 'A large empty dirt plot inside a Chinese walled town, marked with wooden stakes and ropes, piles of grey bricks and timber, three Chinese surveyors in long robes, curved tiled roofs and a gate tower around it.' + P}
C = json.load(open('tools/sprites.json')); old = {e[0]: e[3] for e in C}
for e in C:
    if e[0] in N: e[3] = N[e[0]]
json.dump(C, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
F = 'tools/src/atelier_src.html'; s = open(F).read(); src = open('tools/factions/refaire4.py').read()
exec(src[src.index('def bloc'):src.index('if sys.argv')])
esc = lambda t: json.dumps(t, ensure_ascii=False)[1:-1].replace('\\', '\\\\').replace("'", "\\'").replace('[', '\\u005b').replace(']', '\\u005d')
cut = r"(?:'\s*\+\s*')?"; n = 0
for k in N:
    if old[k] == N[k]: continue
    s, m = re.subn(cut.join(re.escape(c) for c in esc(old[k])), lambda _: esc(N[k]), s); n += m
print('prompts changés', n)
V = ['b_pop_no_1_1', 'b_pop_no_3_1'];   # NOMADES : seules images encore à refaire
recu = [k for k in lire(s, 'RECU') if k not in V]
if sys.argv[1:]: recu += [k for k in open(sys.argv[1]).read().split() if k not in V and k not in recu]
s = bloc(s, 'RECU', recu); s = bloc(s, 'REV2', V); i = s.index('function rev2Once'); s = s[:i] + s[i:].replace("'#6'", "'#7'")
def sub(a, b):
    global s
    if b in s: return
    assert s.count(a) == 1, a; s = s.replace(a, b)
# une phrase négative s'arrête au point : la suite redevient positive
sub("t.split(',').forEach(function(s){", "t.replace(/\\.\\s+/g,', ').split(',').forEach(function(s){")
sub("function prefFor(it){", """// scènes d'Asie : la culture passe avant le style, les Européens vont dans le négatif
var ASIE=/^(e_a_(academie|epidemie|frontiere|grain|impot|incendie|querelle|savant|solde|volontaires)|e_convois|f_t_(palais|regions|gens|chantiers|libres))$/;
var NAS='european man, western clothes, breeches, stockings, waistcoat, frock coat, tricorn, brimmed hat, beret, european house, chimney, church, corinthian column, tower crane, crane, vehicle, machine';
var ASTY='hand coloured engraving with fine ink hatching and warm muted watercolour washes, scene filling the whole image to every edge';
var FNEG2='text, letters, caption, signature, frame, border, white margin, vignette, map, book fold, cartoon, childish, flat vector, photo, 3d render, blurry, modern';
function prefFor(it){""")
sub("  var pr=rc([prefFor(it),gpFor(it,'a'),po,", "  var as=ASIE.test(it.k);\n  var pr=rc([as?'':prefFor(it),gpFor(it,'a'),po,as?ASTY:'',")
sub("it.f==='fonds'?FNEG:", "it.f==='fonds'?(/^f_(t|v|d|a|era|mer|titre|fin|alertes)(_|$)/.test(it.k)?FNEG2:FNEG):")
sub("  if($('nomv').checked){\n    var s=splitNo", "  if(as)ng=NAS+', '+ng;\n  if($('nomv').checked){\n    var s=splitNo")
open(F, 'w').write(s)
