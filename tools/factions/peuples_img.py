"""Quartiers d'habitation par culture : b_pop_<culture>_<1..4> (misérable, modeste, aisé, opulent). La taille du quartier vient de la répétition du sprite, donc jamais de monument. Relançable. Puis : python3 tools/mk_atelier.py"""
import json, re
G = "★ Quartiers · peuples"
NIV = [('I', 'misérable'), ('II', 'modeste'), ('III', 'aisé'), ('IV', 'opulent')]
END = ' One small square block of houses seen in three quarter view from slightly above, all buildings about the same height, the whole block standing complete and centered as one compact cut-out object with a clean outline, empty flat colour all around it.'
Q = {
 'pe': ('Perse et Turquie', 'Safavid Persian', [
  'Five small cramped flat roofed houses of cracked mud brick, patched walls, faded reed mats over the doors, a clay oven, laundry on a rope. Colours: dull ochre and dusty beige.',
  'Six tidy mud brick houses with low domes and flat roofs, wooden doors painted blue, a water jar stand and a small shared courtyard. Colours: cream mud brick, blue doors.',
  'Six two storey brick houses with wooden lattice balconies, wind catching towers, arched doorways edged with blue tiles, a courtyard with a small pool. Colours: cream brick, turquoise edging.',
  'Four rich mansions of fine brick joined around a garden court, tall painted porches with slender wooden columns, coloured glass windows, turquoise and cobalt tile panels, a long pool. Colours: cream, turquoise, cobalt, gold.']),
 'ar': ('Arabes et Ottomans', 'Ottoman Arab', [
  'Five small cramped houses of rough stone and plaster, crumbling flat roofs patched with palm trunks, torn awnings, a donkey at the door. Colours: grey stone, faded brown.',
  'Six simple whitewashed cube houses with flat roofs, small arched doors, outside stairs, striped awnings and a well. Colours: white plaster, brown wood, blue stripes.',
  'Six tall stone houses in bands of light and dark stone, projecting wooden lattice windows, red tiled roofs, a paved lane with a fountain. Colours: honey stone, dark wood, red tiles.',
  'Four rich mansions around a marble courtyard with a fountain and orange trees, carved wooden bay windows, inlaid stone arches, low lead domes. Colours: honey and white marble, dark wood, green and gold.']),
 'hi': ('Inde du Sud et hindous', 'Hindu Indian', [
  'Five small cramped huts of mud with ragged brown thatch, patched walls, a clay hearth, a goat, washing spread to dry. Colours: earth brown, dull straw.',
  'Six neat mud and brick houses with terracotta tiled roofs, small pillared porches, white chalk patterns on the doorstep, brass pots by a well. Colours: terracotta, white, ochre.',
  'Six two storey houses with carved wooden pillars, wide verandas, tiled roofs, painted doors and an inner courtyard with a brass lamp. Colours: terracotta, saffron, teak brown.',
  'Four rich mansions of carved pink sandstone with hanging balconies, scalloped windows, painted walls, marigold garlands and a pillared courtyard. Colours: pink sandstone, saffron, white, gold.']),
 'bu': ('Siam et Birmanie', 'Siamese and Burmese', [
  'Five small cramped bamboo huts on short stilts, ragged palm leaf roofs, woven walls with holes, baskets and a small boat pulled up beside. Colours: grey bamboo, dull brown.',
  'Six tidy wooden houses on stilts with steep thatched roofs, ladders, woven walls, water jars and hens below. Colours: teak brown, straw yellow.',
  'Six large teak houses on stilts with steep tiled gables, open verandas, carved railings and potted lotus. Colours: dark teak, orange and red tiles.',
  'Four rich teak mansions with double tiered tiled gables, gilded carved gable ends, red lacquered pillars, wide terraces and a lotus basin. Colours: red lacquer, gold, dark teak, green tiles.']),
 'ma': ('Monde malais', 'Malay and Javanese', [
  'Five small cramped bamboo huts on low stilts, torn palm thatch, leaning walls, fishing nets and baskets hung to dry. Colours: grey bamboo, faded brown.',
  'Six neat wooden houses on stilts with thatched saddle shaped roofs, small stairs, woven wall panels, fish drying on racks. Colours: brown wood, golden thatch.',
  'Six large wooden houses on stilts with high curved roofs, carved shutters, wide front verandas and painted panels. Colours: dark wood, red, cream.',
  'Four rich mansions with broad tiered hipped roofs, open pillared halls, carved and gilded panels, a brick gate and a paved courtyard with a pavilion. Colours: dark wood, red brick, gold, blue.']),
 'zh': ('Chine', 'Chinese', [
  'Five small cramped houses of rammed earth with sagging grey tiles and straw patches, paper windows torn, firewood and a handcart. Colours: earth yellow, dull grey.',
  'Six tidy grey brick houses with simple tiled roofs, wooden lattice windows, red paper strips beside the doors and vegetable baskets. Colours: grey brick, brown wood, small red touches.',
  'Six courtyard houses with whitewashed walls, upturned black tiled roofs, red wooden doors, lattice galleries and potted orange trees. Colours: white walls, black tiles, red doors.',
  'Four rich courtyard mansions with sweeping glazed roofs, red lacquered columns, painted beams, a moon gate, silk lanterns and a rock garden with a goldfish pond. Colours: red lacquer, grey tiles, green and gold paint.']),
 'ko': ('Corée', 'Korean', [
  'Five small low houses of mud and straw with sagging rice straw roofs, patched paper doors, stone chimneys and clay jars. Colours: grey straw, earth brown.',
  'Six neat thatched houses with round golden straw roofs tied with ropes, clay walls, paper doors, a row of brown storage jars and a wattle fence. Colours: golden straw, ochre, brown.',
  'Six wooden houses with curved grey tiled roofs, white plaster walls, paper lattice doors, raised wooden floors and a jar terrace. Colours: grey tiles, white, warm wood.',
  'Four rich houses with wide sweeping black tiled roofs, painted eaves in green and red, open wooden halls, low stone walls with tile tops and a lotus pond. Colours: black tiles, white, green, red.']),
 'ja': ('Japon', 'Japanese Edo period', [
  'Five small cramped row houses of weathered boards, roofs of wooden shingles held by stones, patched paper screens, a shared well and washing on poles. Colours: grey wood, faded brown.',
  'Six neat wooden town houses with shingle and tile roofs, paper sliding doors, bamboo blinds and short indigo door curtains. Colours: brown wood, indigo, cream paper.',
  'Six two storey houses with dark tiled roofs, fine wooden lattice fronts, white plastered storehouses with thick shutters, small pine gardens. Colours: dark tiles, white plaster, brown wood.',
  'Four rich residences with large layered tiled roofs, wide wooden galleries, painted sliding screens, a roofed gate and a garden with a pond, stone lantern and red maple. Colours: dark tiles, white, gold leaf, red.']),
 'no': ('Nomades', 'Mongol and Turkic steppe', [
  'Four small worn Mongolian gers, each a low round drum shaped felt house with an upright cylindrical wall and a shallow dome roof, grey patched felt, ropes mended with cloth, dung fuel in a pile, two thin sheep and a broken cart. Colours: grey felt, dull brown.',
  'Five clean white round felt tents with wooden doors, a rope line with two horses, a wooden cart and milk pails. Colours: white felt, orange doors.',
  'Five large Mongolian gers, each a round drum shaped felt house with an upright cylindrical wall and a shallow dome roof, white felt with patterned bands, painted wooden doors, carpets airing on racks, chests, a low mud brick store house. Colours: white felt, red and blue patterns.',
  'Four splendid great round tents of white felt covered with embroidered red and blue cloth, gilded roof crowns, carved doors, carpets on the ground and a silk awning on poles. Colours: white, red, blue, gold.']),
 'af': ("Afrique de l'Est", 'East African', [
  'Five small round mud huts with worn conical thatch, cracked walls, a grinding stone, clay pots and a patched fence of branches. Colours: earth brown, grey straw.',
  'Six neat rectangular houses of mud and coral rubble with high palm leaf roofs, carved wooden doors and a shaded bench. Colours: ochre, golden thatch, brown wood.',
  'Six white plastered coral stone houses with flat roofs, carved wooden doors with brass studs, stone benches and small inner courts. Colours: white, dark wood, brass.',
  'Four rich tall Swahili stone mansions with great carved doors, wooden balconies, plaster niches, crenellated roof terraces and a courtyard with palms. Colours: white coral stone, dark carved wood, blue and gold.']),
 'eu': ('Européens', 'European colonial settlers in Asia, Portuguese and Dutch', [
  'Five small shabby cottages of planks and patched plaster, sagging thatch and broken tiles, barrels, ropes and washing on a line. Colours: grey wood, dull white.',
  'Six tidy whitewashed cottages with red tiled roofs, wooden shutters, brick chimneys and small kitchen gardens. Colours: white, red tiles, green shutters.',
  'Six two storey houses with stepped gables and tiled roofs, tall windows, blue shutters, shaded verandas on wooden posts. Colours: cream plaster, red tiles, blue shutters.',
  'Four rich villas with white columns, wide arched verandas, balustrades, tall windows, tiled hipped roofs and a formal garden with a fountain. Colours: white, pale yellow, red tiles, green garden.'])}
NEW = []
for c, (nom, adj, T) in Q.items():
    for i, t in enumerate(T): END2 = END.replace('block of houses', 'camp of gers').replace('all buildings', 'all gers').replace('whole block', 'whole camp') if c == 'no' else END; NEW.append([f'b_pop_{c}_{i + 1}', f'{nom} {NIV[i][0]} · {NIV[i][1]}', G, f'{adj} homes of old times. {t}{END2}', 'buildings', 1])
# repart d'un catalogue et d'un atelier sans quartiers, pour pouvoir récrire les prompts
C0 = json.load(open('tools/sprites.json')); json.dump([e for e in C0 if e[2] != G], open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
F0 = 'tools/src/atelier_src.html'; s0 = open(F0).read(); a0 = s0.find("'\n+',\\u005b\"b_pop_pe_1\"")
if a0 > 0: s0 = s0[:a0] + s0[re.compile(r"'\n?\+?'?\\u005d'\n?\);|\\u005d'\n?\);").search(s0, a0).start():]; open(F0, 'w').write(s0)
src = open('tools/factions/audiences_img.py').read(); code = src[src.index('C = json.load'):]
code = code.replace("new = [[f'e_{k}', n, G, p + END, 'evenements', 1] for k, n, p in L if f'e_{k}' not in K]", 'new = [e for e in NEW if e[0] not in K]').replace('add = [e for e in new if', 'add = [e for e in NEW if')
exec(code)
