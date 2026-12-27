"""Ajoute à l'atelier et au catalogue les images des audiences et du ravitaillement (e_a_*, e_disette…). Relançable. Puis : python3 tools/mk_atelier.py"""
import json, re
G = '★ Événements · audiences'; END = ' No text, no border. One clear scene filling the whole picture, wide framing, main subject in the centre, readable at small size.'
L = [
 ('a_grenier', 'La ville a faim', 'An almost empty stone granary, a few spilled grains on the floor, three elderly adult villagers with empty baskets waiting at the open door.'),
 ('a_canal', 'Un canal', 'A long straight irrigation canal being dug across dry fields, adult workers with baskets and hoes, green rice growing where the water already flows.'),
 ('a_foire', 'La foire', 'A great open air market fair in front of a town gate, colourful awnings, stacks of cloth, spices and pottery, camels and carts arriving.'),
 ('a_impot', 'Trop d’impôts', 'A tax table with scales and an open account book, a tired adult peasant turning out an empty purse before two clerks.'),
 ('a_savant', 'Le savant', 'A scholar with a grey beard in a study full of books, a brass astrolabe, a celestial globe and an open window on the stars.'),
 ('a_refugies', 'Les réfugiés', 'A long line of families with carts, bundles and donkeys waiting before the closed gate of a walled town at dusk.'),
 ('a_incendie', 'L’incendie', 'A town quarter burning at night, people passing buckets of water in a line, orange smoke above the roofs.'),
 ('a_epidemie', 'La fièvre', 'An empty street of an old town, closed shutters, smoke of herbs burning in braziers, one physician with a lantern knocking at a door.'),
 ('a_brigands', 'Les brigands', 'A caravan stopped in a narrow rocky pass, armed adult bandits on the rocks above, one overturned cart.'),
 ('a_volontaires', 'Les volontaires', 'Adult men in work clothes lining up before a recruiting officer at a table, spears stacked beside a drum, fields behind them.'),
 ('a_solde', 'La prime', 'An army camp at night, grumbling soldiers around a fire, an officer opening an empty pay chest.'),
 ('a_querelle', 'La querelle', 'Two richly dressed elderly courtiers arguing face to face in a palace hall, other courtiers watching behind columns.'),
 ('a_fete', 'La grande fête', 'Fireworks above a palace and its lake at night, lanterns, boats and a crowd of guests on the terrace.'),
 ('a_travaux', 'Grands travaux', 'A paved road and a stone well under construction in front of a new caravanserai, masons, ropes and wooden cranes.'),
 ('a_academie', 'L’académie', 'The bright courtyard of an academy, adult scholars around a large globe and maps, shelves of books under the arcades.'),
 ('a_grain', 'Demande de grain', 'A foreign envoy in travelling clothes pointing at an empty grain sack, before a ruler seated beside full sacks of grain.'),
 ('a_frontiere', 'Incident de frontière', 'Two groups of adult villagers shouting at each other across a boundary stone, a herd of cattle straying between them.'),
 ('a_cadeau', 'Les présents', 'An open chest of silks and silver on a carpet, two hooded falcons on a perch, a bowing ambassador beside them.'),
 ('disette', 'La disette', 'A wide cracked dry field under a white sun, withered crops, a dry well, one thin ox.'),
 ('greniers', 'Les greniers s’ouvrent', 'Large state granaries with open doors, porters carrying sacks of grain to waiting carts, a clerk counting.'),
 ('convois', 'Convois coupés', 'Cavalry raiding a convoy of grain carts on a country road, sacks split open on the ground, a walled city far away.')]
C = json.load(open('tools/sprites.json')); K = {e[0] for e in C}; new = [[f'e_{k}', n, G, p + END, 'evenements', 1] for k, n, p in L if f'e_{k}' not in K]
C += new; json.dump(C, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
F = 'tools/src/atelier_src.html'; s = open(F).read(); a = s.index("var EXTRA=JSON.parse(''"); m = re.compile(r"\\u005d'\n?\);").search(s, a); add = [e for e in new if e[0] not in s]
if add:
    t = ',' + json.dumps(add, ensure_ascii=False, separators=(',', ':'))[1:-1]; t = t.replace('\\', '\\\\').replace("'", "\\'").replace('[', '\\u005b').replace(']', '\\u005d')
    P = []; i = 0
    while i < len(t): j = i + 95; j -= next((d for d in range(1, 7) if '\\' in t[j - d:j]), 0) if j < len(t) else 0; P.append(t[i:j]); i = j
    s = s[:m.start()] + "'\n+'" + "'\n+'".join(P) + "'\n+'" + s[m.start():]
open(F, 'w').write(s); print(len(new), 'au catalogue,', len(add), 'dans l’atelier')
