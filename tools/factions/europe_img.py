"""Images propres à chaque puissance européenne (v2.564) : catalogue de l'atelier Perchance, groupes « ★ Europe ». Ajoutées en tête de EXTRA. Relançable. Puis : python3 tools/mk_atelier.py
Clés : b_mon_eu_<pays>, b_<urb|fort|def|rel>_eu_<pays>_<niveau>, p_eu_<faction>_<pays>[_m|_f]. Le jeu s'en sert dès qu'elles existent."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from manquants_img import ecrire, F, B
NOM = {'pt': 'Portugal', 'nl': 'Hollande', 'gb': 'Angleterre', 'fr': 'France', 'es': 'Espagne', 'ru': 'Russie'}
L = []
def bat(k, n, g, d): L.append([k, n, g, d + B, 'buildings', 1])
# 1. grands monuments
G1 = '★ Europe 1 · Monuments'
for p, n, d in (('pt', 'Grande Sé', 'A great Portuguese Manueline cathedral of white limestone, twin square bell towers, portal carved with ropes, corals and armillary spheres, red tiled roof.'),
                ('nl', 'Grand hôtel de ville', 'A great 17th century Dutch town hall, pale sandstone and brick facade with rows of tall white windows, a stepped gable, a central domed clock tower with a weather vane shaped like a ship.'),
                ('gb', 'Palais du Gouvernement', 'A grand English Georgian government house in white stucco, a wide columned portico with a triangular pediment, two curved wings with colonnades, a low dome.'),
                ('fr', 'Place royale', 'A French classical royal square, a horseshoe of identical cream stone mansions with arcades and steep blue slate mansard roofs around a paved court with a bronze equestrian statue.'),
                ('es', 'Grande cathédrale', 'A great Spanish baroque cathedral, ochre stone facade richly carved around the portal, two ornate bell towers, blue and white tiled dome, thick buttresses.'),
                ('ru', 'Grand kremlin', 'A great Russian kremlin, red brick crenellated walls with swallow tail merlons and tall tented gate towers, inside a white cathedral with five golden onion domes.')): bat(f'b_mon_eu_{p}', f'{n} · {NOM[p]}', G1, d)
# 2. villes, villes fortifiées, forts, cultes : niveaux 1, 3 et 5
G2 = '★ Europe 2 · Villes et forts · '
ST = {'pt': ('Portuguese colonial', 'low whitewashed houses with coloured window frames, red tiled roofs and blue tile panels, a few coconut palms', 'whitewashed walls with low angled bastions and round sentry boxes, a stone armillary sphere over the gate'),
      'nl': ('Dutch colonial', 'tall narrow brick houses with stepped and bell gables, white shutters, a straight canal with a drawbridge', 'low brick and earth ramparts with arrow shaped bastions, a wet moat and a wooden drawbridge, a small windmill'),
      'gb': ('English colonial', 'red brick Georgian houses with white sash windows, slate roofs and verandas, a square clock tower', 'grey stone star shaped ramparts with cannon embrasures, neat red brick barracks inside'),
      'fr': ('French colonial', 'cream and yellow stone houses with tall shutters, steep blue slate mansard roofs and wrought iron balconies, a tree lined avenue', 'star shaped Vauban ramparts of pale stone with sharp bastions, grassy glacis and an ornate classical gate'),
      'es': ('Spanish colonial', 'ochre and white houses with wooden balconies, iron grilles, red tiled roofs around a plaza with a church', 'massive grey volcanic stone walls with triangular bastions, domed sentry turrets and a heavy arched gate'),
      'ru': ('old Russian', 'dark log houses with carved window frames and steep wooden roofs, a small church with green onion domes, patches of snow', 'high palisade of sharpened logs and square log towers with tented wooden roofs')}
for p, (s, v, f) in ST.items():
    g = G2 + NOM[p]; fort5 = 'high brick kremlin walls with tented towers' if p == 'ru' else f
    for l, t in ((1, 'A tiny {s} trading settlement, just three or four buildings'), (3, 'A {s} town of about fifteen buildings with a market square'), (5, 'A large prosperous {s} city, dense streets, many roofs, churches and public buildings')):
        bat(f'b_urb_eu_{p}_{l}', f'Ville {l} · {NOM[p]}', g, f'{t.format(s=s)}: {v}.'.replace('A old', 'An old').replace('A English', 'An English').replace('tiny English', 'tiny English'))
    for l, t in ((1, 'A tiny {s} trading settlement of three or four buildings closed inside defences'), (3, 'A {s} town of about fifteen buildings entirely enclosed by defences'), (5, 'A large {s} city, dense roofs and churches, entirely enclosed by powerful defences')):
        bat(f'b_fort_eu_{p}_{l}', f'Ville fortifiée {l} · {NOM[p]}', g, f'{t.format(s=s)}. Houses: {v}. Defences: {fort5 if l == 5 else f}.'.replace('A old', 'An old').replace('A English', 'An English'))
    for l, t in ((1, 'A small {s} guard post, one tower or redoubt with a tiny yard and a single cannon, no houses'), (3, 'A {s} military fort with four corner bastions, barracks, a flagpole without flag and several cannons, no town'), (5, 'A huge {s} fortress with two rings of ramparts, a citadel, arsenal and dozens of cannons, no town')):
        bat(f'b_def_eu_{p}_{l}', f'Fort {l} · {NOM[p]}', g, f'{t.format(s=s)}. Defences: {fort5 if l == 5 else f}.'.replace('A old', 'An old').replace('A English', 'An English'))
RL = {'pt': ('a tiny whitewashed Portuguese wayside chapel with one bell in an open gable and a blue tiled front', 'a white Portuguese baroque cathedral with two bell towers and carved grey stone trim'),
      'nl': ('a tiny plain Dutch brick chapel with a small wooden bell turret, no statues', 'a large sober Dutch brick church with tall clear glass windows, a stepped gable and one slender wooden spire with a clock'),
      'gb': ('a tiny English flint and stone country chapel with a low square tower', 'a large English neoclassical church with a columned portico and a tall white steeple'),
      'fr': ('a tiny French stone chapel with a pointed slate belfry', 'a large French classical church with a two storey columned facade and a ribbed slate dome'),
      'es': ('a tiny Spanish mission chapel of whitewashed adobe with a bell wall pierced by three arches', 'a large Spanish fortified stone church with huge curved buttresses and a separate octagonal bell tower'),
      'ru': ('a tiny Russian log chapel with one shingled onion dome', 'a large white Russian orthodox cathedral with five blue and gold onion domes and a tented bell tower')}
for p, (a, b) in RL.items(): bat(f'b_rel_eu_{p}_1', f'Chapelle · {NOM[p]}', G2 + NOM[p], a[0].upper() + a[1:] + '.'); bat(f'b_rel_eu_{p}_3', f'Cathédrale · {NOM[p]}', G2 + NOM[p], b[0].upper() + b[1:] + '.')
# 3. portraits : 5 visages pour les factions les plus typées, 3 pour les autres
AH = '{about thirty years old|about fifty years old|about forty years old|about thirty five years old|about sixty years old with wrinkles}'; AF = '{about thirty five years old|about forty five years old|about thirty eight years old|about fifty five years old|about forty years old}'
VI = '{a thin angular face|a broad round face|a long narrow face|a square jaw|high cheekbones|a strong hooked nose|a small round chin}'; EX = '{a sharp wary gaze|a calm wise look|a slight ironic smile|a severe expression|a thoughtful look|a proud raised chin|a warm open smile|tired but steady eyes}'
FIN = '. Every layer of clothing is worn closed and covers the neck line, chest and shoulders. Three quarter view, close head and shoulders framing, the face large and evenly lit, the shoulders spanning the whole width of the picture and the clothing continuing past the bottom edge. Behind the figure only plain pure white, empty and even'
BA = {'r': 'smooth clean-shaven face|thin moustache|short trimmed beard|pointed beard|grey moustache', 'n': 'smooth clean-shaven face|long side whiskers|smooth clean-shaven face with a powdered wig tied back', 'l': 'long full brown beard|long white beard|thick black beard|long grey beard|thick red beard', 'm': 'thick dark moustache|long drooping moustache|grey moustache|short beard|stubble on a weathered face'}
CH = '{black|brown|blonde|red|grey} hair'
H = lambda d, b='r': ('h', d, b); W = lambda d, h=CH: ('f', d, h)
P = {
 'maison': {'pt': (H('a 16th century Portuguese prince, black velvet doublet closed to the chin, heavy gold chain with a plain red cross pendant, small white ruff'), W('a 16th century Portuguese infanta and lady of rank, high collared brocade gown, white ruff, pearl net over the hair')),
   'nl': (H('a 17th century prince of Orange, polished black cuirass, wide flat lace collar, orange silk sash'), W('a 17th century princess of Orange, adult court lady, dark satin gown with a broad closed lace collar, orange ribbons, pearls')),
   'gb': (H('an 18th century English royal duke, scarlet coat with gold embroidery, blue sash, white cravat', 'n'), W('an 18th century English princess, adult lady of rank, deep blue silk gown closed with a lace collar, ermine trimmed mantle, small tiara')),
   'fr': (H('a 17th century French prince of the blood, embroidered gold and blue justaucorps, lace cravat, long curled brown wig', 'n'), W('a 17th century French princess of the blood, adult lady of rank, gold brocade gown with a closed lace collar, blue sash, pearls')),
   'es': (H('a 16th century Spanish infante, black velvet suit, stiff white ruff, golden collar of an order', 'r'), W('a 16th century Spanish infanta, adult lady of rank, stiff dark brocade gown, enormous white ruff, jewelled cap with a small feather')),
   'ru': (H('a 19th century Russian grand duke, white dress uniform with golden epaulettes and a pale blue sash', 'm'), W('a 19th century Russian grand duchess, adult lady of rank, high collared velvet court gown, pearl embroidered kokoshnik headdress with a veil'))},
 'epee': {'pt': H('a 16th century Portuguese fidalgo captain, steel breastplate over a dark red doublet, small ruff, flat black cap with a feather'), 'nl': H('a 17th century Dutch country nobleman and cavalry officer, buff coat, steel gorget, wide flat collar, broad felt hat'),
   'gb': H('an 18th century young son of the English gentry in colonial service, plain green riding coat, white cravat, black tricorne', 'n'), 'fr': H('a 17th century Gascon cadet officer, blue cassock with a plain silver trim, leather baldric, large hat with a red plume', 'm'),
   'es': H('a 16th century Spanish hidalgo conquistador, curved steel morion helmet, dark cuirass, small ruff'), 'ru': H('a 17th century Russian boyar, tall cylindrical sable fur hat, long brocade caftan with a wide fur collar', 'l')},
 'fortune': {'pt': H('a 16th century Portuguese soldier of Goa, patched padded jacket, simple steel cap, matchlock musket resting on the shoulder', 'm'), 'nl': H('a 17th century German mercenary in Dutch service, slashed yellow and black sleeves, steel gorget, large hat with a broken feather', 'm'),
   'gb': H('a Scottish Highlander soldier of the late 18th century, scarlet jacket with dark green tartan plaid over the shoulder, blue bonnet with a red and white diced band and black feather', 'n'), 'fr': H('an 18th century French officer of fortune serving an Indian prince, blue military coat with red facings, Indian silk sash, tricorne', 'm'),
   'es': H('a 16th century Spanish veteran of the tercios, dented morion helmet, thick leather jerkin, pike resting on the shoulder', 'm'), 'ru': H('a 17th century Russian strelets guardsman, long red caftan with golden braid loops, pointed fur trimmed cap, long handled axe on the shoulder', 'l')},
 'jesuites': {'pt': H('a 16th century Portuguese Jesuit missionary, plain black cassock closed to the neck, wide flat black hat, small wooden cross in hand', 'l'), 'nl': H('a 17th century Dutch Calvinist pastor, plain black gown, flat white pleated ruff, black skullcap, a closed Bible held to the chest', 'r'),
   'gb': H('an 18th century Anglican chaplain, black coat and gown with two white preaching bands, small grey wig, a closed dictionary under the arm', 'n'), 'fr': H('a 17th century French Jesuit mathematician and astronomer, black cassock, black biretta, holding a brass astrolabe at chest height', 'r'),
   'es': H('a Spanish Jesuit teacher of Manila, black cassock, black biretta, a rolled manuscript in hand', 'r'), 'ru': H('a Russian orthodox archimandrite, black robe, tall black cylindrical hat with a long black veil, large golden pectoral cross', 'l')},
 'compagnies': {'pt': H('a 16th century Portuguese royal spice factor, dark brown doublet, black cap, small merchant scales in hand', 'r'), 'nl': H('a 17th century Dutch East India Company director, sober black suit, wide white collar, tall black hat, a ledger held to the chest', 'r'),
   'gb': H('an 18th century London company director, plum coloured coat, white wig, lace cravat, a sealed letter in hand', 'n'), 'fr': H('an 18th century French shareholder and ship owner, grey silk coat with silver buttons, powdered wig, a rolled contract in hand', 'n'),
   'es': H('a 17th century Spanish merchant of the Manila galleon, black suit, small stiff collar, a piece of Chinese silk over the arm', 'r'), 'ru': H('a 17th century rich Russian merchant of the Stroganov house, dark blue caftan with a fox fur collar, round fur hat, a bundle of sable pelts on the arm', 'l')},
 'macons': {'pt': H('a 16th century Portuguese settler of Goa, white linen shirt closed at the neck, brown waistcoat, straw hat, a mason square in hand', 'm'), 'nl': H('a 17th century Dutch polder engineer, brown woollen coat, plain white collar, a folded map and brass dividers in hand', 'r'),
   'gb': H('an 18th century English freemason merchant of Calcutta, dark blue coat, a small white ornate apron edge and a compass shaped medal on a ribbon', 'n'), 'fr': H('an 18th century French encyclopedist, plain brown coat, loose white cravat closed at the neck, own hair, a goose quill in hand', 'n'),
   'es': H('a 16th century Spanish master builder, dark leather apron over a closed doublet, black cap, a wooden ruler and plumb line in hand', 'r'), 'ru': H('a 17th century Russian fort builder of Siberia, sheepskin coat, fur cap, carpenter axe on the shoulder', 'l')},
 'freres': {'pt': (H('a 16th century Portuguese pilot of the India route, dark wool coat, red cap, sailor astrolabe in hand', 'm'), W('a 16th century Portuguese woman sailor, heavy wool coat closed to the chin, blue headscarf, coiled rope on the shoulder')),
   'nl': (H('a 16th century Dutch Sea Beggar, rough grey coat, a half moon shaped silver medal on a chain, fur cap', 'm'), W('a 16th century Dutch Sea Beggar woman, rough grey coat closed to the chin, white linen cap, half moon shaped silver medal, boarding axe on the shoulder')),
   'gb': (H('an Elizabethan English sea captain, dark green doublet, small ruff, gold earring, hand on a small globe', 'r'), W('an Elizabethan English woman sea captain, dark doublet closed to a small ruff, short cape, hand on a sword hilt')),
   'fr': (H('an 18th century corsair of Saint-Malo, navy blue coat with brass buttons, red waistcoat, bicorne hat, spyglass in hand', 'm'), W('an 18th century corsair woman of Saint-Malo, navy blue coat buttoned to the neck, red scarf, bicorne hat, spyglass in hand')),
   'es': (H('a 16th century Basque navigator, dark wool cloak, flat beret, brass quadrant in hand', 'm'), W('a 17th century Basque woman soldier and adventurer, leather jerkin over a closed doublet, short hair, plain hat')),
   'ru': (H('a 17th century Volga cossack, red coat, tall sheepskin hat with a red top, sabre on the shoulder', 'm'), W('a 17th century Volga cossack woman, quilted dark coat closed to the neck, tall sheepskin hat, sabre on the shoulder'))},
 'salons': {'pt': W('a rich Portuguese Afro-European landowner of Mozambique, brown skin, white lace mantilla, closed silk dress, heavy gold earrings', 'black curled hair'), 'nl': W('a 17th century Dutch poet and glass engraver, black dress with a wide closed white collar, a goblet of engraved glass in hand'),
   'gb': W('an 18th century English bluestocking writer, plain blue gown with a closed muslin scarf, lace cap, an open book in hand'), 'fr': W('an 18th century French salon hostess, grey satin gown closed with a lace scarf, powdered hair, a folded letter in hand', 'powdered white hair'),
   'es': W('an 18th century lady of Madrid hosting a literary circle, dark red gown closed to the neck, black lace mantilla on a high comb, a fan in hand', 'black hair'), 'ru': W('a 17th century Moscow matchmaker, brightly flowered shawl, embroidered closed dress, tied headscarf, cunning eyes', 'grey hair under the scarf')},
 'escadron': {'pt': W('a 16th century Portuguese noblewoman sent to Goa, adult, plain dark travelling gown closed to the neck, white coif, a sealed royal letter in hand'), 'nl': W('a wealthy Eurasian lady of Batavia, light brown skin, fine white closed jacket, patterned batik shawl, pearl pins, a silver betel box in hand', 'black hair in a low bun'),
   'gb': W('a 19th century English lady newly arrived in Calcutta, cream dress with a high closed collar, straw bonnet with ribbons, a visiting card in hand'), 'fr': W('a 16th century French lady in waiting and secret agent, black gown with a high closed lace collar, a small black mask in hand'),
   'es': W('a Spanish tapada of Seville, a full black silk cloak drawn over the head and shoulders and held across the face so that only one dark eye is visible', 'hair hidden by the cloak'), 'ru': W('a 17th century Russian noblewoman of the terem, closed heavy brocade robe, pearl embroidered headdress, white veil, a key ring in hand', 'hair hidden by the veil')},
}
NF = {'maison': ('Infants', 'Maison d’Orange', 'Cour de Saint-James', 'Princes du sang', 'Infants d’Espagne', 'Grands-ducs'), 'epee': ('Fidalgos', 'Jonkers de Gueldre', 'Cadets de la gentry', 'Cadets de Gascogne', 'Hidalgos', 'Boyards'), 'fortune': ('Soldados de Goa', 'Mercenaires allemands', 'Highlanders', 'Officiers de fortune', 'Vieux tercios', 'Garde du tsar'),
      'jesuites': ('Jésuites du Padroado', 'Prédicants calvinistes', 'Chapelains anglicans', 'Jésuites mathématiciens', 'Jésuites de Manille', 'Archimandrites'), 'compagnies': ('Casa da Índia', 'Dix-Sept Messieurs', 'Messieurs de Leadenhall Street', 'Actionnaires de Lorient', 'Marchands du galion', 'Maison Stroganov'),
      'macons': ('Casados', 'Maîtres des polders', 'Loges de Calcutta', 'Encyclopédistes', 'Bâtisseurs d’Intramuros', 'Bâtisseurs d’ostrogs'), 'freres': ('Gens de la Carreira', 'Gueux de mer', 'Chiens de mer', 'Corsaires de Saint-Malo', 'Marins basques', 'Cosaques de la Volga'),
      'salons': ('Donas des prazos', 'Cercle de Muiden', 'Bas-bleus', 'Salonnières', 'Dames des tertulias', 'Marieuses de Moscou'), 'escadron': ('Orphelines du Roi', 'Dames de Batavia', 'Flotte des fiancées', 'Escadron volant', 'Tapadas', 'Dames du terem')}
TYPE = {('jesuites', 'ru'), ('freres', 'ru'), ('epee', 'ru'), ('fortune', 'ru'), ('fortune', 'gb'), ('freres', 'nl'), ('jesuites', 'nl'), ('escadron', 'es'), ('epee', 'es'), ('escadron', 'nl'), ('compagnies', 'ru'), ('salons', 'ru'), ('escadron', 'ru'), ('salons', 'pt')}
PT = []
for f, D in P.items():
    for i, p in enumerate(NOM):
        for x in (D[p] if isinstance(D[p][0], tuple) else (D[p],)):
            s, d, b = x; deux = isinstance(D[p][0], tuple); y = (f, p) in TYPE
            t = f'Engraved portrait of one adult man, {d}. He is {AH}, with {VI}, {{{BA[b]}}} and {EX}' if s == 'h' else f'Engraved portrait of one adult woman, {d}. She is {AF}, with {VI}, {b} and {EX}'
            PT.append([0 if y else 1, [f'p_eu_{f}_{p}' + (('_m' if s == 'h' else '_f') if deux else ''), f'{NF[f][i]} · {NOM[p]}' + ((' (hommes)' if s == 'h' else ' (femmes)') if deux else ''), '★ Europe 3 · Portraits typés' if y else '★ Europe 4 · Portraits · ' + NOM[p], t + FIN, 'portraits', 5 if y else 3]])
L += [x for _, x in sorted(PT, key=lambda z: z[0])]
assert len({x[0] for x in L}) == len(L)
# reçues le 2 janvier 2027 (Lot0101-2353, Lot0102-0018), à intégrer plus tard
RECU = 'b_atel_douceurs_ea_1 b_atel_etoffes_in_1 b_atel_etoffes_pm_1 b_atel_guerre_ea_1 b_atel_guerre_in_1 b_atel_luxe_pm_1 b_camp_af_1 b_camp_ea_1 b_camp_pm_1 b_camp_sea_1 b_camp_st_1 b_car_af_1 b_car_in_1 b_car_pm_1 b_car_sea_1 b_car_st_1 b_eau_deriv_1 b_eau_digue_1 b_eau_irrig_1 b_plant_st_1_1 b_plant_st_2_1 b_prosp_ea_1 b_prosp_in_1 b_quai_af_1_1 b_quai_af_2_1 b_quai_ea_1_1 b_quai_ea_2_1 b_quai_ea_3_1 b_quai_in_2_1 b_quai_pm_1_1 b_quai_pm_2_1 b_quai_pm_3_1 b_quai_sea_1_1 b_quai_sea_2_1 b_quai_sea_3_1 b_relais_af_1_1 b_relais_af_2_1 b_relais_ea_1_1 b_relais_ea_2_1 b_relais_ea_3_1 b_relais_in_2_1 b_relais_in_3_1 b_relais_pm_1_1 b_relais_pm_2_1 b_relais_pm_3_1 b_relais_st_2_1 r_fab_douceurs_1 r_fab_etoffes_1 r_fab_luxe_1 r_fab_outils_1 r_soufre_1 u_port_1 u_wall_1 i_bu_1_3 i_bu_3_1 i_bu_3_3 i_hi_1_4 i_ko_1_2 i_ko_1_3 i_ko_1_5 i_ko_2_5 i_sk_1_2'.split()
if __name__ == '__main__':
    s = open(F, encoding='utf-8').read(); D0, D1 = '// début images Europe\n', '// fin images Europe\n'; R0, R1 = '// début reçues 2\n', '// fin reçues 2\n'
    for a, b in ((D0, D1), (R0, R1)):
        if a in s: s = s[:s.index(a)] + s[s.index(b) + len(b):]
    i = s.index('var NEUF={};EXTRA.forEach'); s = s[:i] + D0 + "var EURO=JSON.parse(''\n+'" + ecrire(L) + "'\n);\nEXTRA=EURO.concat(EXTRA);\n" + D1 + s[i:]
    s = s.replace("x[2].indexOf('\\u2605 Manquantes')===0)NEUF", "x[2].indexOf('\\u2605 Manquantes')===0||x[2].indexOf('\\u2605 Europe')===0)NEUF")
    O, l = [], ''
    for k in RECU:
        if len(l) + len(k) > 95: O.append(l); l = ''
        l += k + ' '
    O.append(l.rstrip()); j = s.index('function recuOnce()'); s = s[:j] + R0 + "RECU=RECU.concat((''\n+'" + "'\n+'".join(O) + "').split(' '));\n" + R1 + s[j:]
    if 'RECU.indexOf(k)>=0)return' not in s: s = s.replace("  REV2.forEach(function(k){\n", "  REV2.forEach(function(k){\n    if(RECU.indexOf(k)>=0)return;\n")
    open(F, 'w', encoding='utf-8').write(s); from collections import Counter; C = Counter()
    for x in L: C[x[2]] += x[5]
    print(len(L), 'sujets', sum(C.values()), 'images'); [print(' ', k, v) for k, v in C.items()]; print(len(RECU), 'reçues')
