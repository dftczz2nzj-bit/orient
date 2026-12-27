"""Icônes peintes de l'interface (u_*), deux bâtiments du palais et un quartier à refaire. Relançable ; à lancer après places_img.py. Puis : python3 tools/mk_atelier.py"""
import json, re, sys
C0 = json.load(open('tools/sprites.json')); C1 = {e[0]: e for e in C0 if len(e) > 3}
Z = ', one single object, bold simple silhouette, thick dark outline, rich gold and deep brown colours with one accent colour, strong contrast, very few details, readable at tiny size, fills most of the frame, centered, object only, empty flat colour all around it'
G = '★ Interface · icônes du jeu'
I = [('royaume', 'Royaume (barre du bas)', 'a small Asian royal palace with a big golden dome and two slender towers, front view, accent deep green'),
 ('armees', 'Armées (barre du bas)', 'two crossed curved sabres with golden hilts in front of a round dark shield, accent crimson'),
 ('tour', 'Fin de tour (barre du bas)', 'an hourglass with golden sand and dark carved wooden frame, front view, accent ivory'),
 ('diplo', 'Diplomatie (barre du bas)', 'a rolled parchment treaty with a big red wax seal and a golden ribbon, accent red'),
 ('cour', 'Cour (barre du bas)', 'an ornate golden throne with a crimson cushion under a small round parasol, front view, accent crimson'),
 ('apercu', 'Aperçu', 'a brass spyglass, extended, seen at an angle, accent dark blue'),
 ('provinces', 'Provinces', 'an old folded map with a red route and a small golden compass on it, accent red'),
 ('commerce', 'Commerce', 'a standing camel in profile loaded with two big colourful bales, accent orange'),
 ('finances', 'Finances', 'an open small chest full of gold coins, accent dark red wood'),
 ('gold', 'Or (bandeau)', 'a small pile of three large gold coins, blank faces, accent bronze'),
 ('food', 'Vivres (bandeau)', 'a sheaf of golden wheat tied with a red cord, accent red'),
 ('crown', 'Poids en Orient (bandeau)', 'a golden royal crown with rounded points and a single green gem, accent green'),
 ('bell', 'Alertes', 'a golden hand bell, front view, accent dark wood handle'),
 ('layers', 'Calques', 'three stacked square map sheets seen from above at an angle, parchment, green and blue, golden edges'),
 ('inf', 'Infanterie', 'a flintlock musket crossed with a short sword, accent steel grey'),
 ('cav', 'Cavalerie', 'a horse head in profile with a golden bridle and a red tassel, accent red'),
 ('art', 'Artillerie', 'a bronze field cannon on a wooden carriage, side view, accent dark green'),
 ('ship', 'Navires', 'a three masted sailing ship in profile with cream sails, accent red pennants'),
 ('spe', 'Éléphants de guerre', 'an elephant head seen from the front with a golden forehead ornament, accent crimson cloth')]
NEW = [[f'u_{k}', n, G, p + Z, 'resources', 1] for k, n, p in I]
B = ' Three quarter view from slightly above, the whole subject standing complete and centered as one compact cut-out object with a clean outline, empty flat colour all around it.'
NEW += [['b_pal_interpretes', 'École des interprètes', G, 'A school of interpreters of an Asian royal court, an open pavilion with low writing desks, shelves of books and scrolls, a small garden court, flags of several countries at the gate.' + B, 'buildings', 1],
 ['b_pal_cabinet', 'Cabinet noir', G, 'A discreet stone and wood pavilion at night in a palace garden, closed shutters with a thin lamp light, a small guarded door, pigeon loft on the roof, sealed letters on a table under the porch.' + B, 'buildings', 1]]
r = list(C1['b_quart_huis_4']); r[2] = G; r[0] = 'b_quart_huis_4'
if 'wide empty margin' not in r[3]: r[3] = r[3].replace('empty flat colour all around it.', 'the whole square visible and not cut, wide empty margin on every side, empty flat colour all around it.')
KS = {e[0] for e in NEW}; json.dump([e for e in C0 if e[0] not in KS], open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
F0 = 'tools/src/atelier_src.html'; s0 = open(F0).read(); a0 = s0.find("'\n+',\\u005b\"u_royaume\"")
if a0 > 0: s0 = s0[:a0] + s0[re.compile(r"'\n?\+?'?\\u005d'\n?\);|\\u005d'\n?\);").search(s0, a0).start():]
open(F0, 'w').write(s0)
src = open('tools/factions/audiences_img.py').read(); code = src[src.index('C = json.load'):]
code = code.replace("new = [[f'e_{k}', n, G, p + END, 'evenements', 1] for k, n, p in L if f'e_{k}' not in K]", 'new = [e for e in NEW if e[0] not in K]').replace('add = [e for e in new if', 'add = [e for e in NEW if')
exec(code)
# le quartier Huis IV : même clé, nouvelle consigne
C2 = json.load(open('tools/sprites.json')); json.dump([r if e[0] == 'b_quart_huis_4' else e for e in C2], open('tools/sprites.json', 'w'), ensure_ascii=False, separators=(',', ':'))
s = open(F).read(); src = open('tools/factions/refaire4.py').read(); exec(src[src.index('def bloc'):src.index('if sys.argv')])
esc = lambda t: json.dumps(t, ensure_ascii=False)[1:-1].replace('\\', '\\\\').replace("'", "\\'").replace('[', '\\u005b').replace(']', '\\u005d'); cut = r"(?:'\s*\+\s*')?"; o = C1['b_quart_huis_4'][3]
if o != r[3]:
    s, m = re.subn(cut.join(re.escape(c) for c in esc(o)), lambda _: esc(r[3]), s); print('quartier Huis', m)
V = lire(s, 'REV2'); H = 'b_quart_huis_4_1'; s = bloc(s, 'RECU', [k for k in lire(s, 'RECU') if k not in (H, 'b_quart_huis_4')]); s = bloc(s, 'REV2', V if H in V else V + [H]); i = s.index('function rev2Once'); s = s[:i] + s[i:].replace("'#7'", "'#8'"); open(F, 'w').write(s)
