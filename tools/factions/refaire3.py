"""Propositions du 27/12 : bâtiments cohérents par civilisation et décors louches. Groupes « ★ Revue · … » de l'atelier. Usage : python3 tools/factions/refaire3.py puis mk_atelier.py"""
import json,re,os
END='Drawn as one compact cut-out object with a clean continuous outline, whole subject visible, empty flat colour all around it, wide empty margin on every side.'
VUE='Seen from the same slightly raised three quarter angle, soft even daylight, fine ink outlines. '+END
# civilisation : (matériau commun, repère qui grandit, couleurs)
CIV={
'pe':('Safavid Persian','low cream mud brick houses with flat roofs and small arched doors','a turquoise tiled dome mosque with a tall arched iwan','cream mud brick walls, turquoise blue tiles only on domes and gates'),
'ar':('Arab and Ottoman','low ochre stone houses with flat roofs and small wooden balconies','a green domed mosque with one slender minaret','dark yellow stone, green domes'),
'mu':('Mughal Indian','red sandstone houses with flat terraces and small arched windows','a white marble domed palace with four small corner kiosks','red sandstone, white marble domes'),
'hi':('Hindu Indian','pink sandstone and ochre houses with flat roofs and carved wooden balconies','a tall carved stone temple tower','pink sandstone, ochre, a few saffron flags'),
'sk':('Punjabi Sikh','white plastered brick houses with flat terraces','a white marble gurdwara with one golden dome','white walls, golden domes, small saffron flags'),
'bu':('Siamese and Burmese','dark teak houses on short posts with steep red tiled roofs','a tall golden stupa with a slender spire','teak brown, red roofs, gold spires'),
'zh':('Chinese','grey brick courtyard houses with curved grey tiled roofs','a red pillared drum tower with a double curved roof','grey tiles, grey brick, red pillars'),
'no':('Mongol and Turkic steppe','round white felt yurts with red and blue painted doors','a large ochre earthen hall with a blue tiled gate','white felt, ochre earth, red and blue patterns'),
'af':('East African','round houses of warm ochre earth with thatched cone roofs','a round thatched church hall with a carved door','warm ochre earth, golden thatch'),
'ko':('Korean','low houses with white plaster walls and curved dark grey tiled roofs','a two storey wooden palace hall painted red and green','white plaster, dark grey tiles, red and green wood'),
}
def ville(c,l,fort):
    n,m,r,col=CIV[c]
    t={1:f'A tiny {n} hamlet: only four {m}, standing close together, no monument, no tower',
       2:f'A small {n} village: about ten {m}, around a well, no monument, no tower',
       3:f'A small {n} town: about twenty five {m}, around a market square with cloth awnings, and {r} of modest size',
       4:f'A dense {n} city: about fifty {m} in dense streets, {r} standing high in the middle and one palace',
       5:f'A great {n} capital: more than a hundred small {m} in very dense streets, {r}, very tall in the middle, and two large palaces'}[l]
    w={1:', inside a low wooden palisade with one simple gate',2:', inside a low wall with one gate and two small towers',3:', inside a stone wall with a gatehouse and four towers',
       4:', inside a high wall with a great gatehouse and eight towers',5:', inside a double ring of high walls with many towers and a monumental gate'}[l] if fort else ', no wall, open to the fields'
    if fort:t=t.replace(', no tower','')
    if l<3:col=col.split(',')[0]
    return f'{t}{w}. Colours: {col}. {VUE}'
NOM={'pe':'perse','ar':'arabo-ottomane','mu':'moghole','hi':'hindoue','sk':'sikhe','bu':'siamoise et birmane','zh':'chinoise','no':'nomade','af':'est-africaine','ko':'coréenne'};RO=['','I','II','III','IV','V']
T=[]   # clé, nom, groupe, prompt, onglet, versions
for c in('pe','bu','sk'):
    for l in range(1,6):T.append((f'b_fort_{c}_{l}',f'Ville fortifiée {NOM[c]} {RO[l]}','bâtiments 1 : forteresses manquantes',ville(c,l,1),'buildings',[1]))
for c,ls in(('ar',[1]),('pe',[1]),('mu',[1]),('hi',[1,3,4]),('sk',[1]),('bu',[1]),('zh',[1,2,3]),('no',[4,5])):
    for l in ls:T.append((f'b_urb_{c}_{l}',f'Ville {NOM[c]} {RO[l]}','bâtiments 2 : évolution de 1 à 5',ville(c,l,0),'buildings',[1]))
for c,ls in(('no',[1,2,3,4,5]),('af',[1]),('ko',[4])):
    for l in ls:T.append((f'b_fort_{c}_{l}',f'Ville fortifiée {NOM[c]} {RO[l]}','bâtiments 2 : évolution de 1 à 5',ville(c,l,1),'buildings',[1]))
T.append(('b_def_eu_1','Défense européenne I','bâtiments 2 : évolution de 1 à 5','One small square European stone watchtower with a pointed slate roof and a short low wall on each side, one small red pennant. Grey stone, blue slate. '+VUE,'buildings',[1]))
T.append(('b_def_zh_2','Défense chinoise II','bâtiments 2 : évolution de 1 à 5','A Chinese fortified gate: a thick grey brick wall with one arched door and one red pillared watch pavilion with a curved roof on top, larger than a simple tower. Grey brick, red pillars. '+VUE,'buildings',[1]))
T.append(('b_def_ar_5','Défense arabo-ottomane V','bâtiments 2 : évolution de 1 à 5','An immense Ottoman citadel: three rings of thick ochre stone walls stepping up a mound, twelve round towers, a monumental gate and a keep with a green dome on the summit, red banners. Dark yellow stone, green dome. '+VUE,'buildings',[1]))
T.append(('b_hopital','Hôpital','bâtiments 2 : évolution de 1 à 5','A long white plastered hospital building of the seventeenth century with an arcaded gallery, a small bell turret, an inner herb garden and two stretchers leaning by the door, no cross, no writing, white walls, terracotta roof. '+VUE,'buildings',[1]))
# ports posés à plat, sans bloc de mer
PO={'':('European','stone warehouses with stepped gables and red roofs','square rigged ships'),'zh':('Chinese','grey tiled merchant houses with red pillars','junks with ribbed sails'),'ja':('Japanese','white plastered storehouses with dark tiled roofs','small Japanese coasting ships with one square sail'),
'in':('west Indian','ochre buildings with carved wooden balconies','ships with one slanted white sail'),'ar':('Arabian','flat roofed white coral stone buildings and palm trees','dhows with triangular sails'),'ma':('Malay','wooden houses on stilts with high curved roofs','outrigger boats and small junks')}
Q={1:'one short wooden jetty, one house and one small boat',2:'a small stone quay, two houses and two moored boats',3:'a stone quay with a long warehouse and three moored ships',4:'two quays, several warehouses, a watchtower and five moored ships',5:'a great curved harbour with many warehouses, a tall lighthouse tower, cranes and eight moored ships'}
for c,(n,h,b) in PO.items():
    for l in range(1,6):T.append((f'b_port{"_"+c if c else ""}_{l}',f'Port {n} {RO[l]}','bâtiments 3 : ports à plat (facultatif)',f'{"An" if n[0] in "AE" else "A"} {n} harbour: {Q[l]}, {h}, {b}. In front of the quay only a thin shallow fringe of blue water with a soft irregular edge, flat like ink on paper, no block, no cube, no slice of sea, drawn on one flat plane. {VUE}','buildings',[1]))
# décors louches
D='décors louches';SC='Engraved illustration, natural colours. '+END
def dec(k,vs,p,tab='beasts'):T.append((k,None,D,p+' '+SC,tab,vs))
dec('d_requin_marteau',[1,2,3],'A hammerhead shark seen directly from above, like a drawing on a sea chart. Its head is a long straight horizontal bar, as wide as a third of its body, one eye at each end of the bar: the shape of the letter T. Slender grey body, two side fins, long tail.','sea')
dec('d_poisson_scie',[1,2],'A sawfish seen directly from above: a long flat grey brown body, and in front a very long straight flat blade like a two sided saw with many small teeth on both edges, as long as half its body.','sea')
dec('d_narval',[2,4],'One narwhal in side view leaping, grey mottled body, one single long straight spiral tusk pointing forward from its mouth, attached to the head, a few splashes below. Blue green ink tones.','sea')
dec('d_h_village_coreen',[1,2,3],'Two Korean thatched cottages with white earthen walls side by side, round gourds on the straw roofs, a row of large brown clay jars in front, one woman in a white dress and long skirt carrying a basket.')
dec('d_h_potiers_chinois',[2],'Two Chinese potters in blue cotton jackets working at one potter wheel, five large brown clay jars beside them.')
dec('d_joueurs_echecs_arabe',[1],'Two Arab men in turbans and long robes sitting face to face on one red carpet, a chessboard between them, a brass coffee pot beside them.')
dec('d_corsaire_europeen',[1],'A European privateer ship with three masts, white sails and one small black flag, seen from the side, a thin line of dark blue waves under the hull.','ships' )
dec('d_carrelets_chinois',[2],'One large square Chinese fishing net hanging from four bent bamboo poles on a wooden frame, one fisherman pulling the rope, a thin line of blue ripples under the frame.')
dec('d_s_saumons_remontee',[1],'One brown bear standing on a flat rock catching a large silver salmon with its jaws, two more salmon leaping beside it, white foam at its feet.')
dec('d_cedres',[5],'One tall cedar tree with flat dark blue green layers of branches and a thick brown trunk, dense foliage.')
dec('d_tapir',[3,4],'A Malayan tapir in side view, the front half of the body and all four legs black, the back half and belly pure pale grey like a saddle blanket, short soft trunk.')
dec('d_s_lac_peche_glace',[1,2],'One round sheet of white ice with one hole in the middle, two Manchu fishermen in fur lined coats sitting beside the hole and holding short lines, one small sledge with a basket of fish. Seen from above at an angle, no sky.')
for k,p in(('d_s_diwali_diyas','Three rows of small lit clay oil lamps set around one round coloured rangoli pattern of flower petals. Orange, pink and gold.'),('d_s_obon_lanternes','Five square paper lanterns glowing orange, floating on a few blue ripples.'),('d_s_vesak_lanternes','A bamboo arch hung with five round yellow and pink paper lanterns shaped like lotus flowers.'),
  ('d_s_mi_automne','A small low table with a plate of round moon cakes, a teapot and a pomelo, two red round lanterns hanging from a branch above it, one adult couple sitting beside it.'),('d_s_lucioles','One mangrove tree with arched roots, dozens of small yellow glowing points around its leaves.'),('d_s_eclair_nuit','One dark grey storm cloud with a single white forked lightning bolt under it.'),('d_s_mirage','A few palm trees and their pale upside down reflection hanging above a thin line of hot sand, trembling pale blue lines between them.')):dec(k,[1,2],p)
PR='all kneeling side by side in one short row on small woven prayer rugs, hands resting on their knees, seen from three quarters behind. Only these figures and their rugs.'
for k,h in(('','Ottoman Turkish men in festive robes and white turbans'),('_afghan','Pashtun men in long shirts and loose turbans'),('_baloutche','Baloch men in long loose tunics and large white turbans'),('_cachemiri','Kashmiri men in long woollen pheran robes and skullcaps'),('_caucasien','Caucasian highlanders in long dark coats and tall fur hats'),('_moghol','Mughal Indian men in fine white robes and turbans'),('_persan','Persian men in long robes and turbans'),('_soudanais','Sudanese men in wide white robes and white turbans')):
    dec('d_s_eid_priere'+k,[1,2],f'Four adult {h}, {PR}')
C=json.load(open('tools/sprites.json'));M={x[0]:x for x in C};f='tools/src/atelier_src.html';s=open(f,encoding='utf-8').read()
i=s.index('var EXTRA=JSON.parse(');j=s.index("');",i);txt=''.join(re.findall(r"'((?:[^'\\]|\\.)*)'",s[i+21:j+1]))
E=json.loads(re.sub(r'\\u(005b|005d|007b|007d|007c|0027)',lambda m:chr(int(m.group(1),16)),txt));ks={t[0] for t in T};old={x[0]:x for x in E};E=[x for x in E if x[0] not in ks];V=[]
for k,nom,g,p,tab,vs in T:
    p=re.sub(r'\s+',' ',p);x=M.get(k)
    if x:nom=nom if k.startswith('b_fort_') and not x[1] else x[1];tab=x[4]
    n=max(vs+[x[5] if x and len(x)>5 else 1,old[k][5] if k in old else 1])
    if not x:C.append([k,nom,'Villes fortifiées · '+{'pe':'Perse','bu':'Siam et Birmanie','sk':'Sikhs'}[k.split('_')[2]],p,tab,1])
    elif 'facultatif' not in g:x[3]=p
    E.append([k,nom,'★ Revue · '+g,p,tab,n]);V+=[f'{k}_{v}' for v in vs]
json.dump(C,open('tools/sprites.json','w'),ensure_ascii=False,separators=(',',':'))
def cut(t,w):
    out=[];cur=''
    for tok in re.findall(r'\\u[0-9a-f]{4}|.',t):
        cur+=tok
        if len(cur)>w:out.append(cur);cur=''
    return out+([cur] if cur else [])
J="'\n+'";t=json.dumps(E,ensure_ascii=False,separators=(',',':')).replace("'","\\u0027");assert '\\"' not in t
for q in '{}[]|':t=t.replace(q,'\\u%04x'%ord(q))
s=s[:i]+"var EXTRA=JSON.parse(''\n+'"+J.join(cut(t,100))+"');"+s[j+3:]
m=re.search(r"var REV2=\(''\n(.*?)\)\.split\(' '\);",s,re.S);cur=''.join(re.findall(r"'([^']*)'",m.group(1))).split();cur+=[v for v in V if v not in cur]
s=s[:m.start()]+"var REV2=(''\n+'"+J.join(cut(' '.join(cur),95))+"').split(' ');"+s[m.end():]
m=re.search(r"var RECU=\(''\n(.*?)\)\.split\(' '\);",s,re.S);r=''.join(re.findall(r"'([^']*)'",m.group(1))).split();r+=[v for v in 'e_defaite_eu_1 e_defaite_no_1 e_g_bu_1 e_g_chantage_1 e_g_eu_1'.split() if v not in r]
s=s[:m.start()]+"var RECU=(''\n+'"+J.join(cut(' '.join(r),95))+"').split(' ');"+s[m.end():]
open(f,'w',encoding='utf-8').write(s)
from collections import Counter
print(len(V),Counter(t[2] for t in T for _ in t[5]))
