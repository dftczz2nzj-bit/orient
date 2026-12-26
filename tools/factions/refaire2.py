"""Seconde liste de décors à refaire (images ratées des lots du 27/12) : sujets réduits à quelques figures, sans foule ni paysage."""
import json,re
END='Engraved illustration, natural colours. Drawn as one compact cut-out object with a clean continuous outline, whole subject visible, empty flat colour all around it, wide empty margin on every side.'
P='all kneeling side by side in one short row on small woven prayer rugs, hands resting on their knees, seen from three quarters behind. Only these figures and their rugs. '
T={
'd_s_eid_priere_arabe':(2,'Four adult Arab men in festive white robes and turbans, '+P),
'd_s_eid_priere_nubien':(2,'Four adult Nubian men, very dark skin, in festive white robes and white turbans, '+P),
'd_s_eid_priere_somali':(2,'Four adult Somali men, tall and slender, dark brown skin, in festive white wrapped cloths and embroidered caps, '+P),
'd_h_priere_cour_somali':(1,'Three adult Somali men, tall and slender, dark brown skin, in pale wrapped cloths and embroidered caps, '+P),
'd_s_cueillette_the_assamais':(2,'Two adult Assamese women in red and white wrapped dresses and wide bamboo hats, each with a tall basket on her back, picking leaves from one single round tea bush that stands between them. '),
'd_s_cueillette_the_japonais':(1,'Two adult Japanese women in indigo kimonos with red sleeve cords and white head scarves, each with a basket at her hip, picking leaves from one single round tea bush that stands between them. '),
'd_s_cueillette_the_vietnamien':(1,'Two adult Vietnamese women in brown tunics and conical palm hats, each with a basket on her arm, picking leaves from one single round tea bush that stands between them. '),
'd_s_songkran_eau':(2,'Three adult Thai people in colourful wrappers and shirts laughing and throwing water from silver bowls at each other, around one large clay water jar, splashes of blue water between them. '),
'd_s_saigas_migration':(1,'Three saiga antelopes walking closely one behind the other in side view, sandy tan coat, swollen drooping nose, short ringed horns, long thin legs. '),
'd_poisson_volant':(1,'One single large flying fish gliding, seen from the side, slender blue body, two very long side fins spread wide open like transparent wings, blue green ink tones. '),
'd_chameau_bactriane':(3,'A Bactrian camel in side view whose back has the shape of the letter M: a tall pointed hump above the shoulders, then a deep empty dip, then a second tall pointed hump above the hips. Thick shaggy brown winter wool on neck, humps and forelegs. '),
}
C=json.load(open('tools/sprites.json'));D={x[0]:x for x in C};f='tools/src/atelier_src.html';s=open(f,encoding='utf-8').read()
i=s.index('var EXTRA=JSON.parse(');j=s.index("');",i);txt=''.join(re.findall(r"'((?:[^'\\]|\\.)*)'",s[i+21:j+1]))
E=json.loads(re.sub(r'\\u(005b|005d|007b|007d|007c|0027)',lambda m:chr(int(m.group(1),16)),txt));old={x[0]:x for x in E};E=[x for x in E if x[0] not in T];V=[]
for k,(v,p) in T.items():
    x=D[k];x[3]=p+END;n=max(v,x[5] if len(x)>5 else 1,old[k][5] if k in old else 1);E.append([k,x[1],'★ Revue · 2e essai',x[3],x[4],n]);V.append(f'{k}_{v}')
V+=['i_sk_1_5','i_in_1_4']   # portraits galants écartés : trop jeune, silhouette d'enfant au fond
json.dump(C,open('tools/sprites.json','w'),ensure_ascii=False,separators=(',',':'))
def cut(t,w):
    out=[];cur=''
    for tok in re.findall(r'\\u[0-9a-f]{4}|.',t):
        cur+=tok
        if len(cur)>w:out.append(cur);cur=''
    return out+([cur] if cur else [])
J="'\n+'"
t=json.dumps(E,ensure_ascii=False,separators=(',',':')).replace("'","\\u0027");assert '\\"' not in t
for q in '{}[]|':t=t.replace(q,'\\u%04x'%ord(q))
s=s[:i]+"var EXTRA=JSON.parse(''\n+'"+J.join(cut(t,100))+"');"+s[j+3:]
s=re.sub(r"// ★ second essai.*?// fin second essai\n",'',s,flags=re.S)
B="// ★ second essai : ratées des lots reçus, remises à faire une seule fois dans le navigateur\nvar REV2=(''\n+'"+J.join(cut(' '.join(V),95))+"""').split(' ');
function rev2Once(){
  var vu=lsGet('pa2_rev2K',{});
  REV2.forEach(function(k){
    var b=k.replace(/_1$/,'');delete have[k];if(b!==k)delete have[b];
    if(!vu[k]){delete dl[k];delete rm[k];delete az[k];discard(k);try{localStorage.removeItem('pa2_p_'+k.replace(/_\\d+$/,''));}catch(e){} vu[k]=1;}
  });
  lsSet('pa2_rev2K',vu);lsSet('pa2_dl',dl);lsSet('pa2_rm',rm);lsSet('pa2_az',az);
}
// fin second essai
"""
s=s.replace("function setItems(arr){",B+"function setItems(arr){",1)
if 'recuOnce();rev2Once();' not in s:s=s.replace("revueOnce();recuOnce();","revueOnce();recuOnce();rev2Once();",1)
assert 'recuOnce();rev2Once();' in s
open(f,'w',encoding='utf-8').write(s);print(len(V),'images')
