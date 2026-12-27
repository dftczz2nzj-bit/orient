"""Portraits à garder sur l'appareil : l_<faction>[_m|_f]_<1 à 15>. Atelier seul, jamais au catalogue publié. Les textes viennent de fac.py (tools/factions/textes.json, refait si /tmp/newp.py et /tmp/facts.json existent). Relançable. Puis : python3 tools/mk_atelier.py"""
import json, os, re
J = 'tools/factions/textes.json'
if not os.path.exists(J):
    s = open('tools/factions/fac.py').read(); i = s.index("print('sans texte travaillé',k,n)") + len("print('sans texte travaillé',k,n)"); ns = {}; exec(s[:i], ns)
    json.dump([[k, nm, T] for _, nm, k, _, _, T in ns['DOC']], open(J, 'w'), ensure_ascii=False, indent=0)
FA = json.loads(os.popen("node --input-type=module -e \"import {FACT} from './js/data/factions.js';console.log(JSON.stringify(Object.fromEntries(Object.values(FACT).map(f=>[f.id,[f.a,f.s,f.name]]))))\"").read())
CAT = dict(royale='Royauté', noblesse='Noblesse', militaire='Militaires', lettres='Lettrés', religieux='Religieux', marchand='Marchands', marin='Marins', bourgeois='Bourgeois et artisans', aventurier='Aventuriers et agents', courtisane='Dames de cour et artistes', eunuque='Eunuques du palais')
ORD = list(CAT); T = {k: (nm, t) for k, nm, t in json.load(open(J))}; L = []
for f, (a, s, nm) in FA.items():
    for g in ('mf' if s == 'x' else s):
        k = f + ('_' + g if s == 'x' else ''); assert k in T, k
        n, t = T[k]; assert 'adult' in t and 'years old' in t, k
        L.append([(g == 'f', ORD.index(a), k), ['l_' + k, n, '★ Pour mon iPhone · ' + CAT[a], t, 'portraits', 15]])
L = [e for _, e in sorted(L, key=lambda x: x[0])]; print(len(L), 'groupes,', 15 * len(L), 'portraits')
F = 'tools/src/atelier_src.html'; s = open(F).read()
esc = json.dumps(L, ensure_ascii=False, separators=(',', ':')).replace('\\', '\\\\').replace("'", "\\'").replace('[', '\\u005b').replace(']', '\\u005d'); P = []; i = 0
while i < len(esc):
    j = i + 95
    if j < len(esc): j -= next((d for d in range(1, 7) if '\\' in esc[j - d:j]), 0)
    P.append(esc[i:j]); i = j
blk = "// portraits locaux (tools/factions/locaux.py)\nvar LOCAUX=JSON.parse(''\n+'" + "'\n+'".join(P) + "'\n);\n// fin portraits locaux\n"
if '// fin portraits locaux\n' in s: s = s[:s.index('// portraits locaux (')] + blk + s[s.index('// fin portraits locaux\n') + len('// fin portraits locaux\n'):]
else: s = s.replace('function setItems(arr){', blk + 'function setItems(arr){', 1)
def sub(a, b):
    global s
    if b in s: return
    assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
sub("['portraits','Portraits'],", "['ph','Portraits · hommes'],['pf','Portraits · femmes'],")
sub("function tabOf(it){return isPD(it)?'pdev':it.f;}", "// deux rayons de portraits, hommes et femmes, d'après le texte du portrait\nfunction femP(it){return /^p_\\w+_(gf|af)$|^[lp]_\\w+_f$/.test(it.k)||(!/_m$|_(gm|am)$/.test(it.k)&&/\\b(woman|female|lady|princess|empress|queen|hostess|dancer)\\b/i.test(String(it.p).slice(0,260)));}\nfunction tabOf(it){return isPD(it)?'pdev':it.f==='portraits'?(femP(it)?'pf':'ph'):it.f;}")
sub("  items=sortItems(arr.concat(custom)", "  var vuL={};arr.forEach(function(x){vuL[x.k]=1;if(x.f==='portraits'&&!/^l_/.test(x.k)&&!/^En ligne/.test(x.g||''))x.g='En ligne · '+String(x.g||'Divers').split(' · ')[0];});\n  arr=LOCAUX.map(function(x){return {k:x[0],l:x[1],g:x[2],p:x[3],f:x[4],n:x[5]};}).filter(function(x){return !vuL[x.k];}).concat(arr);\n  items=sortItems(arr.concat(custom)")
open(F, 'w').write(s)
