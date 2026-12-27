"""Places de commerce (4e niveau des quartiers marchands) et scènes des peuples (émeute, exode, nouveau quartier, ville qui change, audiences). Relançable ; à lancer après peuples_img.py. Puis : python3 tools/mk_atelier.py"""
import json, re
C1 = {e[0]: e for e in json.load(open('tools/sprites.json'))}
B = ' Three quarter view from slightly above, the whole subject standing complete and centered as one compact cut-out object with a clean outline, empty flat colour all around it.'
P = {
 'juifs': 'honey sandstone mansions with carved wooden balconies and arcades around a paved exchange court, a domed synagogue with round windows and a tall arched door, blue awnings',
 'armeniens': 'rich brick mansions of New Julfa with painted porches around a garden court, a great domed brick church with a bell tower, bolts of raw silk, orange awnings',
 'chinois': 'south Chinese merchant mansions with curved ridge roofs around a paved court, a splendid guild temple with a double swallowtail roof, red columns and gilded ornaments, porcelain jars, red lanterns',
 'banians': 'tall Gujarati haveli mansions with finely carved wooden fronts around a court, a white marble Jain temple with many small spires, stacks of cotton cloth, yellow awnings',
 'hadramis': 'very tall white and ochre mud brick tower mansions of Hadramaut with carved doors around a court, a white mosque with a slender round minaret, incense sacks, teal awnings',
 'parsis': 'elegant pastel mansions with columned verandas around a court with a fountain, a stone fire temple with a columned porch, bales and ship timber, violet awnings',
 'marakkars': 'large Tamil mansions with pillared porches and red tiled roofs around a court, a stone mosque in Tamil style with many carved pillars and small corner towers, pepper sacks, turquoise awnings',
 'bugis': 'great carved wooden stilt mansions with crossed gable ends around a wooden quay, a vast meeting hall with a many layered gable roof, a finished sailing ship beside it, brown awnings',
 'boukhariotes': 'a great caravanserai with a high portal of turquoise tiles, domed covered bazaar streets, brick mansions with carved wooden columns, rolled carpets, furs, camels, deep blue awnings',
 'multanis': 'fine brick mansions covered with blue glazed tiles and wooden screens around a court, a large banking house with a tiled gate, a tall carved temple spire, indigo sacks, crimson awnings',
 'huis': 'grey brick courtyard mansions with sweeping eaves, a splendid mosque built like a Chinese palace pavilion with a five tiered tower, tea bricks, pack mules, green awnings'}
G2 = '★ Quartiers · places de commerce'
NEW = [[f'b_quart_{k}_4', C1[f'b_quart_{k}_3'][1].replace(' III', ' IV'), G2, 'A magnificent and wealthy trading square, much richer than an ordinary quarter: ' + t + ', a two storey exchange hall with arches, big warehouses, crowds of traders.' + B, 'buildings', 1] for k, t in P.items()]
E = ' One clear scene filling the whole picture, wide framing, main subject in the centre, readable at small size.'
G3 = '★ Événements · peuples'
S = [
 ('e_emeute', 'Émeute dans un quartier', 'Old India, a narrow street of brick houses at dusk: a crowd of angry adult townsmen in turbans and tunics with raised fists and torches behind a barricade of carts and baskets, a line of guards with round shields facing them.'),
 ('e_exode', 'Exode', 'Central Asia, a long line of tired adult travellers in robes and shawls walking away from a walled city on a dusty road, loaded ox carts, donkeys with bundles and cooking pots, grey sky, silent and sad mood.'),
 ('e_quartier', 'Un nouveau quartier', 'Malacca in old times: newly arrived Chinese families, all adults, unload chests and jars from a junk at a river quay, carpenters raise the wooden frames of new houses, Malay neighbours on stilt house verandas greet them.'),
 ('e_visage', 'La ville change de visage', 'A lively old Asian street where two styles meet: on the left mud brick houses with small domes, on the right new Chinese shops with curved tiled roofs and red lanterns, adult passers-by in turbans and in silk robes mixing in the middle.'),
 ('e_a_peuple', 'Un courtisan plaide pour les siens', 'Mughal throne hall: an old Indian courtier with a white beard and a turban kneels before a seated ruler and points to a group of poor adult villagers waiting humbly at the door, carpets, scalloped arches.'),
 ('e_a_elites', 'Offre de services', 'Asian palace hall: three richly dressed adult local nobles in silk robes and turbans bow and present a sword, a sealed scroll and a bowl of jewels to a ruler seated on a low throne under a canopy.')]
NEW += [[k, n, G3, p + E, 'evenements', 1] for k, n, p in S]
KS = {e[0] for e in NEW}
C0 = json.load(open('tools/sprites.json')); json.dump([e for e in C0 if e[0] not in KS], open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
F0 = 'tools/src/atelier_src.html'; s0 = open(F0).read(); a0 = s0.find("'\n+',\\u005b\"b_quart_juifs_4\"")
if a0 > 0: s0 = s0[:a0] + s0[re.compile(r"'\n?\+?'?\\u005d'\n?\);|\\u005d'\n?\);").search(s0, a0).start():]
if 'emeute|exode' not in s0: s0 = s0.replace('|volontaires)|e_convois|', '|volontaires|peuple|elites)|e_(emeute|exode|quartier|visage)|e_convois|', 1)
open(F0, 'w').write(s0)
src = open('tools/factions/audiences_img.py').read(); code = src[src.index('C = json.load'):]
code = code.replace("new = [[f'e_{k}', n, G, p + END, 'evenements', 1] for k, n, p in L if f'e_{k}' not in K]", 'new = [e for e in NEW if e[0] not in K]').replace('add = [e for e in new if', 'add = [e for e in NEW if')
exec(code)
