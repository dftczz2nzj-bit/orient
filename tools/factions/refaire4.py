"""Atelier après le tri du 27/12 : les images intégrées passent en « déjà faites », huit ratées restent à refaire (prompts simplifiés). Relançable. Puis : python3 tools/mk_atelier.py"""
import json, re, zipfile, sys
V = 'b_fort_sk_2_1 b_port_in_3_1 d_s_mi_automne_1 d_s_mi_automne_2 d_s_obon_lanternes_1 d_s_obon_lanternes_2 d_h_priere_cour_somali_1 e_g_hi_1'.split()
P = [('Five square paper lanterns glowing orange, floating on a few blue ripples.', 'Five small round white paper lanterns, each with a lit candle glowing inside and a pink paper lotus base, floating close together on one small patch of blue water.'),
     ('A small low table with a plate of round moon cakes, a teapot and a pomelo, two red round lanterns hanging from a branch above it, one adult couple sitting beside it.', 'One low wooden table with a plate of round moon cakes and a teapot, one large red round paper lantern standing on each side of the table.'),
     ('Three adult Somali men, tall and slender,', 'Two adult Somali men, tall and slender,'),
     ('A south Indian dance mistress performs before a delighted king and court, drums, tall brass lamps.', 'A south Indian dance mistress aged forty performs before an old bearded king and four grey haired courtiers, drums, tall brass lamps, only these six people.')]
F = 'tools/src/atelier_src.html'; s = open(F).read(); c = open('tools/sprites.json').read()
for a, b in P:
    s = re.sub(''.join(r"(?:'\s*\+\s*')?" + re.escape(ch) for ch in a), lambda _: b, s); c = c.replace(a, b)   # le texte est coupé en morceaux dans l'atelier
json.loads(c); open('tools/sprites.json', 'w').write(c)
def bloc(s, nom, L):
    L = ' '.join(L); m = re.search(r"var %s=\(''\n.*?\)\.split\(' '\);" % nom, s, re.S); return s[:m.start()] + f"var {nom}=(''\n+'" + "'\n+'".join(L[i:i + 95] for i in range(0, len(L), 95)) + "').split(' ');" + s[m.end():]
def lire(s, nom): return ''.join(re.findall(r"'([^']*)'", re.search(r"var %s=\(''\n(.*?)\)\.split\(' '\);" % nom, s, re.S).group(1))).split()
if sys.argv[1:]:   # listes d'images reçues, une par ligne
    recu = lire(s, 'RECU'); neuf = [x for x in open(sys.argv[1]).read().split() if x not in V]; recu = [k for k in recu if k not in V]; recu += [k for k in neuf if k not in recu]; s = bloc(s, 'RECU', recu); print('reçues', len(recu))
s = bloc(s, 'REV2', V); i = s.index('function rev2Once'); s = s[:i] + s[i:].replace('if(!vu[k]){', "if(!vu[k+'#4']){").replace("}vu[k]=1;}", "}vu[k+'#4']=1;}").replace("} vu[k]=1;}", "} vu[k+'#4']=1;}")
open(F, 'w').write(s)
