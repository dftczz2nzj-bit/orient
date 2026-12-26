"""Groupe « ★ Revue » de l'atelier : sprites précis à refaire, avec un nouveau prompt. À relancer après chaque lot reçu (les clés déjà livrées sont à retirer de T)."""
import json,re
END='Drawn as one compact cut-out object with a clean continuous outline, whole subject visible, empty flat colour all around it.'
BUST='colorized antique engraving, bust portrait of one adult man, %s. Three quarter view, close head and shoulders framing, a human face with natural skin, the clothing continuing past the bottom edge. Behind him only plain pure white, empty and even, blank paper with nothing written on it'
T={
'd_ponton_peche':([2,3],'A small wooden fishing hut on thick dark stilts above a patch of shallow teal water, solid brown planks, thatched roof, drying nets and one lantern, strong dark ink outlines. '),
'd_colline_mediterraneenne':([4],'One compact hill of pale limestone and dry grass with olive trees and three cypresses standing close together on it, strong colours, dark ink outlines. '),
'd_colline_boreale':([4],'One compact rocky hill densely covered with dark green conifers, solid strong colours, dark ink outlines. '),
'd_desert_thar':([4],'One compact golden sand dune with three thorny khejri trees and low scrub growing on it, strong colours, dark ink outlines. '),
'd_fluyt':([2],'A Dutch fluyt merchant ship with a rounded brown wooden hull, three masts and full cream coloured sails, solid opaque sails, small waves touching the hull. '),
'b_pont_1':([1],'A complete small arched wooden bridge seen in three quarter view, both ends resting on short grey stone abutments, brown timber deck and railings, a little blue water below the arch. '),
'ship_zh_3':([1],'A complete Chinese armed war junk seen from the side, large solid dark wooden hull with a painted bow and gun ports, high stern, three masts with ribbed red brown sails, hull fully visible from keel to deck. '),
'ship_ko':([1],'A Korean turtle ship of the 16th century: a wide wooden rowing warship with a long hull, rows of oars on the side, a curved roof of iron plates with spikes covering the whole deck, a carved dragon head at the bow, two square sails. A boat built of planks, manned by sailors. Side view. '),
'd_h_cafe_arabe':([3],'Three bearded Arab men in turbans and long robes sitting around a low brass coffee table on one carpet, a coffee pot and a hookah. No wall behind them. '),
'd_h_chaikhana':([2],'Four bearded men in Persian robes sitting in a circle on one red carpet and drinking tea around a brass samovar. No room, no wall behind them. '),
'd_s_nouvel_an_dragon':([2],'Six Chinese dancers in the street clothes of the Ming era carrying a long red and gold paper dragon on poles, seen from the side, two red lanterns on sticks. No street, no houses. '),
'd_h_village_coreen':([3],'Three thatched Korean cottages with earthen walls and gourds on the roofs, grouped closely on a small patch of brown earth, a woman carrying a jar on her head beside them. '),
'd_s_saigas_migration':([1],'Five saiga antelopes walking in line, sandy tan coat, swollen drooping nose, short ringed horns, on a thin strip of dry grass. '),
'd_dvp_malaisie_bain_riviere':([1],'Three Malay women in long sarongs and long sleeved jackets filling baskets and washing cloth at the edge of a river, a small patch of water with stones. '),
'd_dvp_siberie_forcats':([1],'Four bearded men in heavy fur coats and hats walking in the snow with bundles on their backs, one guard with a staff. No sky behind them. '),
'd_dvp_syrie_hammam_damas':([1],'Four women in long robes and headscarves sitting and talking on the marble edge of a small fountain basin, a copper jug beside them. No room, no wall. '),
'd_dvp_yemen_cafe':([1],'Three Yemeni farmers in white robes and turbans picking red coffee cherries from two bushes and spreading them on a mat. No mountains, no sky. '),
'd_s_aigle_chasse':([1,2],'A Kazakh hunter with a human face, moustache, fur hat and quilted coat, riding a brown horse in side view, one gloved arm stretched out with a golden eagle perched on the glove, a thin patch of snow under the hooves. '),
'd_s_lac_peche_glace_siberien':([1,2],'One wide sheet of ice with a round hole, three small Siberian fishermen in reindeer fur parkas sitting on sledges and holding lines, a cone shaped tent, all figures the same small size, seen from slightly above. '),
'd_s_lac_peche_glace_tibetain':([1,2],'One wide sheet of ice with a round hole, three small Tibetan fishermen in dark red sheepskin robes holding lines, a black yak hair tent and a sledge, all figures the same small size, seen from slightly above. '),
'd_compas':([1,2,3,4],'A nautical chart divider: two straight slim brass legs joined at the top by one round hinge, opened in a narrow V shape, each leg ending in a sharp steel point resting on the ground, the tool of a navigator for measuring distances. '),
'd_chameau_bactriane':([1,2,3,4],'A Bactrian camel with TWO separate humps on its back, one above the shoulders and one above the hips, a deep dip between them, thick shaggy brown winter wool on neck, humps and forelegs, standing in side view. '),
'd_onagre':([3,4],'An onager, a wild ass shaped like a slim donkey, long ears, short upright dark mane, sandy coat, white belly, hooves, tufted tail, standing in side view. '),
'd_yack':([1,4],'A Tibetan yak in side view, very long black hair hanging like a skirt from belly and flanks almost to the ground, humped shoulders, bushy tail like a horse, curved upward horns. '),
'd_requin_marteau':([1,2,3],'A hammerhead shark seen from above and the side, the head flattened into a very wide T shaped hammer with one eye at each far end, tall dorsal fin, grey back. '),
'd_poisson_scie':([1,2,3],'A sawfish seen from above, flat ray like body with two pairs of wide fins, and a very long flat straight snout with a row of teeth along both sides like a saw, one third of the whole length. '),
'd_poisson_volant':([1,2,3,4],'Three flying fish gliding in the air, slender blue bodies, each with two very long fins spread wide open like transparent wings, blue green ink tones. '),
'd_poissons_volants_banc':([1,2,3],'Seven flying fish gliding above two small wave crests, each fish with two very long fins spread wide open like transparent wings. '),
'd_lamassu':([1,2],'An Assyrian lamassu: a winged bull whose head is the face of a bearded man with long curled beard, human eyes and nose, wearing a tall cylindrical horned crown, large feathered wings, bull legs, side view, lapis blue and gold. '),
'd_centaure':([1],'A centaur: the body and four legs of a brown horse, and in place of the horse neck and head the upper body, arms and bearded head of an adult man wearing a leather breastplate and drawing a bow, side view. '),
'd_cynocephale':([1],'A dog headed man of medieval travel books, standing upright on two human legs, human body in a long brown tunic with a belt, human hands holding a staff, the head of a dog with a long muzzle and pointed ears. '),
'd_ningyo':([1,2,3],'A Japanese ningyo: a large carp covered with red and gold scales whose head is the calm face of an adult man with long black hair and thin moustache, fish fins and fish tail, swimming in side view. '),
'd_kitsune':([1],'A Japanese kitsune: a sitting orange and white fox with exactly nine long fluffy tails spread behind it like an open fan, red markings on the face. '),
'd_s_nuage_bas_sichuan':([1,2],'A long low grey rain cloud lying across a compact piece of green rice terraces, the cloud touching the hills. '),
'r_petrole':([1],'Two old wooden barrels and a clay jar of black oil, a small black puddle in front, an oil lamp with an orange flame, 19th century still life, object only. '),
'p_lebna':([1],BUST%'the Ethiopian emperor Lebna Dengel, dark brown skin, short curly beard, a crown over a band of tawny fur, white robe closed at the neck with gold embroidery, a round hide shield and a spear beside the shoulder'),
'p_alauddin_husain':([1],BUST%'the sultan of Bengal Alauddin Husain Shah around 1500, brown skin, full black beard, large red turban, steel armor, a sword hilt beside the shoulder'),
'p_prataparudra':([1],BUST%'the Indian king Prataparudra of Orissa around 1510, brown skin, black moustache and beard, red turban with one dark feather, steel armor, a sword hilt beside the shoulder'),
}
C=json.load(open('tools/sprites.json'));D={x[0]:x for x in C};G=[];V=[]
for k,(v,p) in T.items():
    x=D[k];tab=x[4];p=p if tab=='portraits' else p+('Engraved illustration, natural colours. ' if 'colour' not in p else 'Engraved illustration. ')+END
    p=re.sub(r' No [^.]*\.','',p);x[3]=p;n=max([x[5] if len(x)>5 else 4]+v)
    G.append([k,x[1],'★ Revue · '+{'portraits':'portraits','buildings':'bâtiments','units':'navires','resources':'ressources'}.get(tab,'bêtes et scènes'),p,tab,n]);V+=[f'{k}_{i}' for i in v]
# portraits de factions : le prompt des factions, avec l'objet bien tenu
for k,i,a,b in(('p_hi_vishkanyas',1,'a tiny glass vial held between two fingers','one hand closed firmly around a tiny glass vial held against the chest'),('p_sk_khatris',1,'small brass scales held in one hand','an account book held against the chest with both hands')):
    x=D[k];x[3]=x[3].replace(a,b);assert b in x[3];V.append(f'{k}_{i}')
json.dump(C,open('tools/sprites.json','w'),ensure_ascii=False,separators=(',',':'))
p='tools/src/atelier_src.html';s=open(p,encoding='utf-8').read();i=s.index('var EXTRA=JSON.parse(');j=s.index("');",i);txt=''.join(re.findall(r"'((?:[^'\\]|\\.)*)'",s[i+21:j+1]))
E=json.loads(re.sub(r'\\u(005b|005d|007b|007d|007c|0027)',lambda m:chr(int(m.group(1),16)),txt));ks={x[0] for x in G};E=[x for x in E if x[0] not in ks]
for x in E:
    if x[0] in('p_hi_vishkanyas','p_sk_khatris'):x[3]=D[x[0]][3]
E+=G
def cut(t,w):
    out=[];cur=''
    for tok in re.findall(r'\\u[0-9a-f]{4}|.',t):
        cur+=tok
        if len(cur)>w:out.append(cur);cur=''
    return out+([cur] if cur else [])
t=json.dumps(E,ensure_ascii=False,separators=(',',':')).replace("'","\\u0027");assert '\\"' not in t
for q in '{}[]|':t=t.replace(q,'\\u%04x'%ord(q))
s=s[:i]+"var EXTRA=JSON.parse(''\n+'"+"'\n+'".join(cut(t,100))+"');"+s[j+3:]
s=re.sub(r"// ★ revue.*?// fin revue\n",'',s,flags=re.S)
B="// ★ revue : images précises à refaire ; chacune n'est remise à zéro qu'une fois dans le navigateur\nvar REVUE=(''\n+'"+"'\n+'".join(cut(' '.join(V),95))+"').split(' ');\nvar NEUF={};EXTRA.forEach(function(x){if(x[2].indexOf('\\u2605 Revue')===0)NEUF[x[0]]=1;});\nfunction revueOnce(){\n  var vu=lsGet('pa2_revK',{});\n  REVUE.forEach(function(k){\n    var b=k.replace(/_1$/,'');delete have[k];if(b!==k)delete have[b];\n    if(!vu[k]){delete dl[k];delete rm[k];discard(k);try{localStorage.removeItem('pa2_p_'+k.replace(/_\\d+$/,''));}catch(e){} vu[k]=1;}\n  });\n  lsSet('pa2_revK',vu);lsSet('pa2_dl',dl);lsSet('pa2_rm',rm);\n}\n// fin revue\n"
s=s.replace("function setItems(arr){",B+"function setItems(arr){",1)
if 'revueOnce();' not in s.replace(B,''):
    s=s.replace("redoOnce();repriseOnce();","redoOnce();repriseOnce();revueOnce();",1);s=s.replace("a=a.filter(function(x){return !REDO[x[0]]&&","a=a.filter(function(x){return !REDO[x[0]]&&!NEUF[x[0]]&&",1)
assert s.count('revueOnce();')==1 and '!NEUF[' in s;open(p,'w',encoding='utf-8').write(s);print('sprites',len(T)+2,'images',len(V))
