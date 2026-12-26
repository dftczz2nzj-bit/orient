import json,re
exec(open('/tmp/fac.py').read())
p='tools/sprites.json';c=json.load(open(p));fa=lambda x:'Factions' in x[2] or (x[4]=='portraits' and x[2] in('Hommes','Femmes'));old=[x for x in c if fa(x)];c=[x for x in c if not fa(x)]+OUT
# scènes à refaire : un petit groupe détouré, pas une foule avec décor
FIX={'d_s_eid_priere_arabe','d_s_eid_priere_nubien','d_s_eid_priere_somali','d_h_priere_cour_somali'}
for x in c:
    if x[0] in FIX:
        if 'eight people' not in x[3]: x[3]='a compact group of eight people praying on small rugs, seen as one cut-out object, no sky, no wall, no landscape, '+x[3]
json.dump(c,open(p,'w'),ensure_ascii=False,separators=(',',':'));ks=[x[0] for x in c];assert len(ks)==len(set(ks))
N=[x for x in OUT if '_dv' not in x[0]];print('factions concernées',len(N),'images',sum(x[5] for x in N),'| anciens',sum(x[5] for x in old if '_dv' not in x[0]))
s=open('tools/src/atelier_src.html',encoding='utf-8').read();i=s.index('var EXTRA=JSON.parse(');j=s.index("');",i)
txt=''.join(re.findall(r"'((?:[^'\\]|\\.)*)'",s[i+len('var EXTRA=JSON.parse('):j+1]));E=json.loads(re.sub(r'\\u(005b|005d|007b|007d|007c|0027)',lambda m:chr(int(m.group(1),16)),txt))
E=[x for x in E if not fa(x)]+OUT;t=json.dumps(E,ensure_ascii=False,separators=(',',':')).replace("'","\\u0027");assert '\\"' not in t
for q in '{}[]|': t=t.replace(q,'\\u%04x'%ord(q))
out=[];cur=''
for tok in re.findall(r'\\u[0-9a-f]{4}|.',t):
    cur+=tok
    if len(cur)>100: out.append(cur);cur=''
if cur: out.append(cur)
s=s[:i]+"var EXTRA=JSON.parse(''\n+'"+"'\n+'".join(out)+"');"+s[j+3:]
# les entrées « Factions » du catalogue en ligne (ancienne liste) cèdent la place à celles de la page
s=s.replace("x[2].indexOf('Ambassadeurs')<0;});","x[2].indexOf('Ambassadeurs')<0&&x[2].indexOf('Factions')<0;});kk={};a.forEach(function(x){kk[x[0]]=1;});")
open('tools/src/atelier_src.html','w',encoding='utf-8').write(s)
o=['# Prompts des factions\n','Objectif : dix visages par faction, cinq hommes et cinq femmes dans les factions mixtes. Les mots entre accolades sont les variantes : l’atelier en change à chaque image.\n'];g=None
for civ,nm,k,h,n,T in DOC:
    if civ!=g:g=civ;o.append('\n## '+civ+'\n')
    o.append('### %s\n%d visages, %s · `p_%s`\n\n%s\n'%(nm,h,'complet' if not n else 'manque %d'%n,k,T))
open('/tmp/Prompts factions.md','w').write('\n'.join(o))
