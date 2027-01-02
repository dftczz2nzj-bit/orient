"""Ajoute à l'atelier et au catalogue les visites des onze confréries (e_a_conf_*). Relançable. Puis : python3 tools/mk_atelier.py"""
import json, re
G = '★ Événements · confréries'; END = ' Adult delegates, dignified, natural faces, standing and greeting the viewer as guests at an audience. No coins, no text, no border. One clear scene filling the whole picture, wide framing, main subject in the centre, readable at small size.'
L = [
 ('a_conf_chinois', 'Hokkiens et Cantonais : la visite', 'Three Chinese merchants in plain dark blue silk gowns, in a harbour hall, unrolling a sea chart beside crates of porcelain and tea; a large junk through the open arcade.'),
 ('a_conf_juifs', 'Réseaux juifs : la visite', 'Three Jewish merchants from Cochin and Baghdad, in long striped robes with sashes and small turbans, presenting a sealed letter and sacks of pepper on a carpet; palm trees and a quiet harbour behind.'),
 ('a_conf_armeniens', 'Arméniens de Djoulfa : la visite', 'Three Armenian merchants in long dark coats with fur edges and tall felt hats, showing bales of raw silk in a vaulted caravanserai hall; loaded camels in the courtyard behind.'),
 ('a_conf_banians', 'Banians du Gujarat : la visite', 'Three Gujarati merchants in white cotton robes and folded red turbans, spreading printed cotton cloth before the viewer in a carved wooden merchant hall; dhows in the port behind.'),
 ('a_conf_hadramis', 'Hadramis : la visite', 'Three Hadrami merchants in light robes, shawls and turbans, offering frankincense in woven baskets; tall mud brick towers of Shibam and a desert valley behind.'),
 ('a_conf_parsis', 'Parsis : la visite', 'Three Parsi merchants in long white coats and dark tall caps, standing by a model of a ship on a table in a shipyard office; a teak hull under construction through the window.'),
 ('a_conf_marakkars', 'Marakkars : la visite', 'Three Mappila Muslim merchants of Malabar in white waist cloths, light jackets and caps, beside heaps of pepper and coconuts on a river quay; slender sailing boats behind.'),
 ('a_conf_bugis', 'Bugis : la visite', 'Three Bugis merchants in checked silk sarongs, short jackets and head cloths, on the deck of a large pinisi sailing ship, showing nutmeg and sandalwood; a green volcanic island behind.'),
 ('a_conf_boukhariotes', 'Boukhariotes : la visite', 'Three merchants of Bukhara in bright ikat coats and white turbans, in front of a blue tiled caravanserai gate, presenting folded carpets and dried fruit; camels resting behind.'),
 ('a_conf_multanis', 'Multanis : la visite', 'Three merchants of Multan in long cotton coats, shawls and turbans, in a blue tiled hall, showing bolts of indigo cloth; a mountain pass with a caravan through the arch.'),
 ('a_conf_huis', 'Huis : la visite', 'Three Hui merchants in plain long robes and white caps, by a tea stall at a desert gate of the Great Wall, showing tea bricks; horses and camels waiting behind.')]
C = json.load(open('tools/sprites.json')); K = {e[0] for e in C}; new = [[f'e_{k}', n, G, p + END, 'evenements', 1] for k, n, p in L if f'e_{k}' not in K]
C += new; json.dump(C, open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
F = 'tools/src/atelier_src.html'; s = open(F).read(); a = s.index("var EXTRA=JSON.parse(''"); m = re.compile(r"\\u005d'\n?\);").search(s, a); add = [e for e in new if e[0] not in s]
if add:
    t = ',' + json.dumps(add, ensure_ascii=False, separators=(',', ':'))[1:-1]; t = t.replace('\\', '\\\\').replace("'", "\\'").replace('[', '\\u005b').replace(']', '\\u005d')
    P = []; i = 0
    while i < len(t): j = i + 95; j -= next((d for d in range(1, 7) if '\\' in t[j - d:j]), 0) if j < len(t) else 0; P.append(t[i:j]); i = j
    s = s[:m.start()] + "'\n+'" + "'\n+'".join(P) + "'\n+'" + s[m.start():]
open(F, 'w').write(s); print(len(new), 'au catalogue,', len(add), 'dans l’atelier')
