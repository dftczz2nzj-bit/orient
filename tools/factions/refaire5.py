"""Après le lot du 27/12 (85 images) : 20 images à refaire, prompts récrits (scènes d'Asie, sans Européens ni objets modernes). Relançable. Puis : python3 tools/mk_atelier.py"""
import json, re, sys
AS = ' All people are Asian, in clothing of old Asia: turbans, robes, conical hats, sarongs. Buildings of Asia. No Europeans, no hats with brims, no modern machines.'
E = AS + ' No text, no border, not a book page. One clear scene filling the whole picture, wide framing, main subject in the centre, readable at small size.'
F_ = AS + ' No text, no border, not a book page, no fold line. Very wide panorama, main subject in the horizontal middle band of the picture, plain sky above and plain ground or water below.'
N = {
 'e_a_academie': 'The bright courtyard of a madrasa and academy of old Asia, robed adult scholars around a brass astrolabe and unrolled scrolls, carved arcades.' + E,
 'e_a_epidemie': 'An empty lane of an old Asian town with wooden and mud brick houses, closed doors, incense and herbs smoking in braziers, one robed physician with a lantern.' + E,
 'e_a_frontiere': 'Two groups of adult Asian villagers in turbans and straw conical hats shouting at each other across a boundary stone, water buffaloes straying between them.' + E,
 'e_a_grain': 'A foreign Asian envoy in a turban showing an empty grain sack to a raja seated on a low throne beside full sacks of rice.' + E,
 'e_a_impot': 'An Asian tax collector in a robe with scales and an account scroll on a low table, a tired adult rice farmer turning out an empty purse.' + E,
 'e_a_incendie': 'A quarter of an old Asian town with curved tiled roofs burning at night, people passing buckets of water in a line, orange smoke.' + E,
 'e_a_querelle': 'Two elderly richly dressed Asian courtiers in silk robes and turbans arguing face to face in a palace hall with carved columns, other courtiers watching.' + E,
 'e_a_savant': 'An old Asian astronomer with a long white beard and a turban in a study with scrolls, a brass astrolabe and an armillary sphere, a window open on the stars.' + E,
 'e_a_solde': 'An Asian army camp at night, grumbling soldiers with turbans and round shields around a fire, an officer opening an empty chest, war elephants behind.' + E,
 'e_a_volontaires': 'Adult Asian farmers lining up before a recruiting officer seated on a carpet, spears and round shields stacked beside a drum, rice fields behind.' + E,
 'e_convois': 'Steppe horsemen with bows raiding a convoy of ox carts full of rice sacks on a country road, a walled Asian city far away.' + E,
 'f_t_palais': 'A splendid Asian palace with carved pavilions, marble terraces, long pools and gardens with peacocks, late afternoon light.' + F_,
 'f_t_regions': 'A turbaned governor on horseback with two guards looking over a wide valley with villages, rice terraces and a distant domed town.' + F_,
 'f_t_gens': 'A great Asian throne hall open on a garden, many adult courtiers in silk robes and turbans standing in groups, red columns, carpets.' + F_,
 'f_t_chantiers': 'A great building site of old Asia: a half built stone temple tower wrapped in bamboo scaffolding, masons, elephants pulling blocks, ox carts.' + F_,
 'f_t_forces': 'An Asian army lined up on a plain: spearmen, horse archers, cannons on carts and a row of war elephants, plain coloured banners.' + F_,
 'f_t_libres': 'Empty building land beside an Asian walled town, surveyors with ropes and stakes marking out plots, piles of bricks and timber.' + F_,
 'f_v_soie': 'A long camel caravan crossing golden dunes towards a turquoise domed oasis city, snowy mountains far away.' + F_,
 'f_v_mousson': 'A fleet of dhows with full triangular sails running before a strong wind, dark monsoon clouds, an African coral town on the shore.' + F_,
 'f_v_deccan': 'Ox caravans with cotton bales on a dry red plateau, a great hill fortress with long walls on the horizon.' + F_}
C = json.load(open('tools/sprites.json')); old = {e[0]: e[3] for e in C}
for e in C:
    if e[0] in N: e[3] = N[e[0]]
    if e[0] == 'f_t_libres': e[1] = 'Emplacements libres'
json.dump(C, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
F = 'tools/src/atelier_src.html'; s = open(F).read(); src = open('tools/factions/refaire4.py').read()
exec(src[src.index('def bloc'):src.index('if sys.argv')])
esc = lambda t: json.dumps(t, ensure_ascii=False)[1:-1].replace('\\', '\\\\').replace("'", "\\'").replace('[', '\\u005b').replace(']', '\\u005d')
cut = r"(?:'\s*\+\s*')?"; n = 0
for k in N:
    if old[k] == N[k]: continue
    pat = cut.join(re.escape(c) for c in esc(old[k])); s, m = re.subn(pat, lambda _: esc(N[k]), s); n += m
print('prompts changés', n)
V = [k + '_1' for k in N]; recu = [k for k in lire(s, 'RECU') if k not in V]
if sys.argv[1:]: recu += [k for k in open(sys.argv[1]).read().split() if k not in V and k not in recu]
s = bloc(s, 'RECU', recu); s = bloc(s, 'REV2', V); i = s.index('function rev2Once'); s = s[:i] + s[i:].replace("'#4'", "'#5'"); open(F, 'w').write(s)
