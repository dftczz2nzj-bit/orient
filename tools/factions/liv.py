import json,re,subprocess
H=json.load(open('tools/sprites_have.json'));O=json.loads(subprocess.check_output(['git','show','HEAD:tools/sprites_have.json']));liv=sorted(k for k in H if k not in O and not re.match(r'p_[a-z]+_e[mf]_',k))
END=' Three quarter view from slightly above, the whole subject standing complete and centered as one compact cut-out object with a clean outline, empty flat colour all around it.'
R=[['b_pal_gouverneurs','École des gouverneurs','★ À refaire · Bâtiments','A colonial college of administrators, two storeys with white columns, a wide staircase and a small bell tower, no trees, no garden, no sky.'+END,'buildings',1],['b_pal_karkhana','Karkhana','★ À refaire · Bâtiments','An imperial Mughal workshop building seen from outside, red sandstone, open arcades on two storeys with weavers and bales of silk under the arches, flat roof with two small domed pavilions.'+END,'buildings',1],['b_bac_hm','Bac Himalaya et Tibet','★ À refaire · Bâtiments','A Tibetan river ferry floating on the water, a large flat square wooden barge with a carved horse head at the prow, two travellers in long coats and a yak standing on the deck, a boatman with a long pole, no wheels. It floats on a compact block of dark blue water with a clean continuous edge, like a small model.'+END,'buildings',1]]
red={x[0]+'_1' for x in R}|{'e_defaite_%s_1'%f for f in 'ar pe hi no zh ja se af eu'.split()}|{'e_%s_af_1'%k for k in('guerre','prise','revolte','siege')};red|={'p_bu_cornacs_1','p_bu_cornacs_2','p_ar_rais_2','p_af_ras_4','p_ko_naesi_8','p_ko_naesi_9','p_ko_naesi_10'}|{'p_zh_bureaux_%d'%q for q in range(1,11)};liv=[k for k in liv if k not in red]
s=open('tools/src/atelier_src.html',encoding='utf-8').read();i=s.index('var EXTRA=JSON.parse(');j=s.index("');",i)
txt=''.join(re.findall(r"'((?:[^'\\]|\\.)*)'",s[i+len('var EXTRA=JSON.parse('):j+1]));E=json.loads(re.sub(r'\\u(005b|005d|007b|007d|007c|0027)',lambda m:chr(int(m.group(1),16)),txt))
ks={x[0] for x in R};E=[x for x in E if x[0] not in ks and not re.match('★ À refaire · (Bâtiments|Ports)',x[2])]+R;print('extra',len(E),'livrées',len(liv))
t=json.dumps(E,ensure_ascii=False,separators=(',',':')).replace("'","\\u0027");assert '\\"' not in t
for q in '{}[]|': t=t.replace(q,'\\u%04x'%ord(q))
def cutl(t):
    out=[];cur=''
    for tok in re.findall(r'\\u[0-9a-f]{4}|.',t):
        cur+=tok
        if len(cur)>100: out.append(cur);cur=''
    return out+([cur] if cur else [])
s=s[:i]+"var EXTRA=JSON.parse(''\n+'"+"'\n+'".join(cutl(t))+"');"+s[j+3:]
s=re.sub(r"// images déjà reçues.*?\.split\(' '\);\n",'',s,flags=re.S);lv="// images déjà reçues, même si le jeu en ligne ne les a pas encore\nvar LIVRE=(''\n+'"+"'\n+'".join(cutl(' '.join(liv)))+"').split(' ');\n"
k=s.index('// images existantes à refaire');s=s[:k]+lv+s[k:]
a="EXTRA.forEach(function(x){if(!kk[x[0]]||REDO[x[0]])a.push(x);});redoOnce();";assert s.count(a)==1
if 'LIVRE.forEach' not in s: s=s.replace(a,"LIVRE.forEach(function(k){if(!have[k])have[k]=1;});"+a)
open('tools/src/atelier_src.html','w',encoding='utf-8').write(s)
p='tools/sprites.json';c=json.load(open(p));D={x[0]:x for x in R};c=[[x[0],x[1],x[2],D[x[0]][3],x[4],x[5]] if x[0] in D else x for x in c];json.dump(c,open(p,'w'),ensure_ascii=False,separators=(',',':'))
