"""Nouveaux portraits pour le jeu : groupes « ★ Portraits · <civilisation> », clés p_<faction>[_<pays>][_m|_f]_<n>. Chaque faction est portée à 25 visages en tout (BUT), visages communs compris ; une faction européenne a au moins 10 visages à elle par pays.
Textes : ceux des factions (textes.json, europe_img.py), rendus bien plus variés (carrure, âge, teint, traits, regard, pose) ; le costume reste celui de la faction, à un détail près. rcTurn (atelier) fait tourner les listes d'une version à l'autre : leurs longueurs sont premières entre elles, deux visages ne reçoivent pas les mêmes traits.
Écrit aussi la liste « Pour mon iPhone » (LOCAUX) avec ces textes et les factions européennes. Après carte_villes.py. Puis : python3 tools/mk_atelier.py"""
import json, os, re, sys
ICI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, ICI); os.chdir(ICI + '/../..')
from manquants_img import ecrire, F
import europe_img as E
TX = {k: (n, t) for k, n, t in json.load(open(ICI + '/textes.json'))}
EU = {x[0][2:]: (x[1], x[3]) for x in E.L if x[0].startswith('p_eu_')}
HAVE = set(json.load(open('assets/v2/portraits/manifest.json'))); PF = dict(re.findall(r'"(\w+)": "([^"]*)"', open('js/data/portraits_factions.js').read()))
ARC = json.loads(os.popen("node --input-type=module -e \"import {FACT} from './js/data/factions.js';console.log(JSON.stringify(Object.fromEntries(Object.values(FACT).map(f=>[f.id,f.a]))))\"").read())
CIV = {'ar': 'Arabo-ottomane', 'pe': 'Perso-turque', 'hi': 'Hindoue', 'sk': 'Sikhe', 'zh': 'Chinoise', 'ko': 'Coréenne', 'ja': 'Japonaise', 'no': 'Steppes', 'bu': 'Indochine', 'ma': 'Insulinde', 'af': 'Afrique de l’Est'}
o = lambda *a: '{' + '|'.join(a) + '}'
# 11 carrures et âges, tous adultes et mûrs
PM = o('a lean wiry man of about thirty five', 'a stout heavy man of about fifty', 'a thin old man of about seventy with deep wrinkles and white hair', 'a broad shouldered man of about forty with a thick neck', 'a slender refined man of about thirty eight', 'a robust weathered man of about forty five with grey temples', 'a gaunt man of about fifty five with hollow cheeks', 'a plump jovial man of about fifty with a double chin', 'a tall bony man of about sixty five with grey hair', 'a short stocky man of about forty two', 'a handsome strong man of about thirty six')
PW = o('a slender elegant woman of about thirty six', 'a stately full figured woman of about fifty', 'an elderly woman of about sixty eight with silver hair and fine wrinkles', 'a sturdy round faced woman of about forty five', 'a tall thin woman of about forty', 'a mature woman of about fifty five with grey streaks in the hair', 'a strong broad faced woman of about thirty eight', 'a delicate fine boned woman of about forty two', 'a plump cheerful woman of about forty eight', 'a severe gaunt woman of about sixty', 'a graceful woman of about thirty seven with strong features')
VM = o('a thin angular face', 'a broad round face', 'a long narrow face', 'a square heavy jaw', 'very high cheekbones', 'NEZ', 'a small receding chin', 'a wide flat face', 'a heart shaped face')
VW = o('a thin angular face', 'a broad round face', 'a long oval face', 'a strong square jaw', 'high cheekbones', 'NEZ', 'a small pointed chin', 'full round cheeks', 'a heart shaped face')
NEZ = {'e': 'a broad flat nose', 'w': 'a strong hooked nose'}
TEINT = {'eu': o('pale ruddy skin', 'fair freckled skin', 'tanned olive skin', 'rosy skin', 'sunburnt skin'), 'ar': o('light olive skin', 'warm brown skin', 'deep tanned skin', 'pale olive skin', 'dark brown skin'), 'pe': o('light olive skin', 'warm brown skin', 'pale skin', 'tanned skin', 'golden brown skin'),
 'hi': o('light brown skin', 'dark brown skin', 'warm brown skin', 'very dark skin', 'golden brown skin'), 'sk': o('light brown skin', 'warm brown skin', 'tanned skin', 'golden brown skin', 'dark brown skin'), 'zh': o('pale ivory skin', 'warm golden skin', 'tanned weathered skin', 'ruddy skin', 'light golden skin'),
 'no': o('windburnt red cheeks', 'dark tanned skin', 'golden skin', 'ruddy weathered skin', 'bronze skin'), 'bu': o('golden brown skin', 'warm brown skin', 'pale golden skin', 'dark tanned skin', 'bronze skin'), 'af': o('deep brown skin', 'very dark skin', 'warm brown skin', 'dark bronze skin', 'rich black skin')}
for a, b in (('ko', 'zh'), ('ja', 'zh'), ('ma', 'bu')): TEINT[a] = TEINT[b]
MM = o('bushy eyebrows', 'deep set dark eyes', 'a scar on one cheek', 'heavy tired eyelids', 'a crooked broken nose', 'deep lines around the mouth', 'large ears', 'a mole beside the nose', 'narrow piercing eyes', 'thin arched eyebrows', 'a cleft chin', 'pockmarked cheeks', 'thick lips')
MW = o('fine arched eyebrows', 'deep set dark eyes', 'heavy eyelids', 'laugh lines around the eyes', 'strong straight eyebrows', 'a beauty mark on the cheek', 'large bright eyes', 'a high bare forehead', 'narrow piercing eyes', 'a thin scar on the brow', 'full lips', 'a dimple in the chin', 'thin pressed lips')
EX = o('a sharp wary gaze', 'a calm wise look', 'a slight ironic smile', 'a severe frown', 'a dreamy thoughtful look', 'a proud raised chin', 'a warm open smile', 'tired but steady eyes', 'a hard cold stare', 'an amused raised eyebrow', 'a worried look', 'a stern tight mouth', 'a gentle kind expression', 'a sly sideways glance', 'a determined look', 'a melancholy look', 'a haughty look')
POSE = o('Three quarter view turned to the left', 'Three quarter view turned to the right', 'Facing the viewer directly', 'Near profile view turned to the left', 'Three quarter view turned to the right with the head slightly tilted', 'Near profile view turned to the right', 'Facing the viewer with the head slightly lowered')
# le costume est l'uniforme de la faction : le même pour tous, à un détail près
COUL = o('worn exactly like this', 'in a slightly lighter shade', 'a little worn and faded', 'in a slightly darker shade', 'clean and new', 'with one small extra ornament')
UNI = {'{white|red} turban': 'white turban', '{crimson|peacock blue|gold|emerald} silk': 'crimson silk', '{gold|blue|crimson} brocade': 'gold brocade', '{saffron|ochre|dark orange} robe': 'saffron robe'}   # couleurs fixées
AGES = '{about thirty years old|'
def varier(t, c, arch):
    f = ' adult woman, ' in t; m = re.search(r'(?:He|She) is (.*?)(, with .*?)? and (\{a sharp[^}]*\})\. Every', t); assert m, t[:200]
    tete, age, mil = t[:m.start()], m[1], m[2] or ''
    role = re.sub(r'^Engraved portrait of one adult (man|woman), ', '', tete).strip().rstrip('.')
    for a, b in UNI.items(): role = role.replace(a, b)
    visage = (VW if f else VM).replace('NEZ', NEZ['e' if c in ('zh', 'ko', 'ja', 'no', 'bu', 'ma') else 'w'])
    reste = re.sub(r'^, with \{[^}]*\},? ?', '', mil)          # la barbe de la faction ; chez les femmes un simple teint, remplacé
    if 'hair' in reste and f: reste = re.search(r'\{[^}]*\} hair|[^,]*hair', reste)[0]
    elif f: reste = ''
    vieux = 'sixty years old|about fifty' in age               # moines et sages : ils restent âgés
    qui = (PW if f else PM) if not vieux else o('a thin old man of about seventy with deep wrinkles', 'a heavy man of about fifty five', 'a gaunt man of about sixty five', 'a broad faced man of about sixty', 'a small frail man of about seventy five')
    return (f'Engraved portrait of one adult {"woman" if f else "man"}, {qui}, {role}. {"She" if f else "He"} has {visage}, {'' if 'skin' in role else TEINT[c] + ', '}{MW if f else MM}{", " + reste if reste else ""} and {EX}. '
            + f'The costume is the same for every member of this group, {COUL}. ' + 'Every layer of clothing is worn closed and covers the neck line, chest and shoulders. ' + POSE +
            ', close head and shoulders framing, the face large and evenly lit, the shoulders spanning the whole width of the picture and the clothing continuing past the bottom edge. A distinct individual with a memorable face. Behind the figure only plain pure white, empty and even')
def n_own(k): return sorted(i for i in range(1, 41) if f'p_{k}_{i}' in HAVE)
BUT = 25   # visages visés par faction, tous compris
def commun(k):
    """Visages européens communs à toutes les puissances, qui complètent ceux du pays."""
    b = re.sub(r'_(pt|nl|gb|fr|es|ru)(?=_|$)', '', k); return len([q for q in PF.get(b, '').split() if q in HAVE]) + len(n_own(b))
L, LOC = [], []
for c, nom in CIV.items():
    for k in TX:
        if k[:2] != c: continue
        b = re.sub(r'_[mf]$', '', k); n, t = TX[k]; v = varier(t, c, ARC[b]); com = len([q for q in PF.get(k, '').split() if q in HAVE]); O = n_own(k)
        L.append([f'p_{k}', n, f'★ Portraits · {nom}', v, 'portraits', max([BUT - com, 10] + O)]); LOC.append((k, n, v, ARC[b]))
for p, nom in E.NOM.items():
    for k, (n, t) in EU.items():
        if k.split('_')[2] != p: continue
        v = varier(t, 'eu', ARC['_'.join(k.split('_')[:2])]); L.append([f'p_{k}', n, f'★ Portraits · {nom}', v, 'portraits', max([BUT - commun(k), 10] + n_own(k))]); LOC.append((k, n, v, ARC['_'.join(k.split('_')[:2])]))
for k in TX:
    if k[:2] == 'eu': LOC.append((k, TX[k][0], varier(TX[k][1], 'eu', ARC[re.sub(r'_[mf]$', '', k)]), ARC[re.sub(r'_[mf]$', '', k)]))
MANQUE = sum(x[5] - len(n_own(x[0][2:])) for x in L)
# listes et fins de phrase communes : écrites une seule fois dans l'atelier (~0~, ~1~…), sinon le fichier double de taille
MOTS = [PM, PW, MM, MW, EX, POSE, COUL] + [V.replace('NEZ', z) for V in (VM, VW) for z in NEZ.values()] + list(dict.fromkeys(TEINT.values())) + [
    'Every layer of clothing is worn closed and covers the neck line, chest and shoulders. ', ', close head and shoulders framing, the face large and evenly lit, the shoulders spanning the whole width of the picture and the clothing continuing past the bottom edge. A distinct individual with a memorable face. Behind the figure only plain pure white, empty and even']
def court(t):
    for i, m in enumerate(MOTS): t = t.replace(m, f'~{i}~')
    return t
if __name__ == '__main__':
    from locaux_cat import CAT, ORD
    s = open(F, encoding='utf-8').read(); D0, D1 = '// début portraits\n', '// fin portraits\n'
    if D0 in s: s = s[:s.index(D0)] + s[s.index(D1) + len(D1):]
    i = s.index('var NEUF={};EXTRA.forEach')
    s = s[:i] + D0 + "var MOTS=JSON.parse(''\n+'" + ecrire(MOTS) + "'\n);\nfunction plein(L){L.forEach(function(x){x[3]=x[3].replace(/~(\\d+)~/g,function(m,i){return MOTS[+i];});});return L;}\nvar PORTR=plein(JSON.parse(''\n+'" + ecrire([x[:3] + [court(x[3])] + x[4:] for x in L]) + "'\n));\nEXTRA=PORTR.concat(EXTRA.filter(function(x){return !PORTR.some(function(y){return y[0]===x[0];});}));\n" + D1 + s[i:]
    loc = [[f'l_{k}', n, '★ Pour mon iPhone · ' + CAT[a], v, 'portraits', 15] for k, n, v, a in sorted(LOC, key=lambda x: (x[0].endswith('_f'), ORD.index(x[3]), x[0]))]
    b0 = s.index('// portraits locaux ('); a0, a1 = s.index('\n', b0) + 1, s.index('// fin portraits locaux\n'); s = s[:a0] + "var LOCAUX=JSON.parse(''\n+'" + ecrire([x[:3] + [court(x[3])] + x[4:] for x in loc]) + "'\n);\nLOCAUX.forEach(function(x){x[3]=x[3].replace(/~(\\d+)~/g,function(m,i){return MOTS[+i];});});\n" + s[a1:]
    def r(a, b, n=1):
        global s
        if b in s: return
        assert s.count(a) == n, (s.count(a), a); s = s.replace(a, b)
    r("x[2].indexOf('\\u2605 Carte')===0)NEUF", "x[2].indexOf('\\u2605 Carte')===0||x[2].indexOf('\\u2605 Portraits')===0)NEUF")
    r("!/^En ligne|Europe \\d/.test(x.g||'')", "!/^En ligne|Europe \\d|Portraits \\u00b7/.test(x.g||'')")
    r('<button id="pl">Planche d’essais (1 par prompt)</button>', '<button id="pl">+1 par prompt</button>\n<button id="pl5">+5 par prompt</button>')
    i = s.index("$('pl').onclick=function(){"); j = s.index('};\n', i) + 3
    s = s[:i] + """// n images de plus pour chaque prompt affiché ; un nouveau clic, même pendant la génération, en ajoute autant
function parPrompt(n){
  var c={}, l=todo().filter(function(t){
    if(busy&&inflight[vkey(t[0],t[1])])return false;
    t[2]=c[t[0].k]=(c[t[0].k]||0)+1;return t[2]<=n;
  });
  l=l.map(function(t,i){return [t,i];}).sort(function(a,b){return a[0][2]-b[0][2]||a[1]-b[1];}).map(function(x){return x[0];});   // un tour complet des prompts, puis le suivant
  $('st').textContent='+'+n+' par prompt : '+l.length+' images ajoutées.';
  run(l);
}
$('pl').onclick=function(){parPrompt(1);};
$('pl5').onclick=function(){parPrompt(5);};
""" + (s[j:] if "$('pl5')" not in s[i:j + 400] else s[s.index('\n', s.index("$('pl5').onclick", i)) + 1:])
    open(F, 'w', encoding='utf-8').write(s)
    from collections import Counter; print(len(L), 'factions,', MANQUE, 'portraits à faire ;', len(loc), 'groupes iPhone'); print(Counter({g: sum(x[5] - len(n_own(x[0][2:])) for x in L if x[2] == g) for g in dict.fromkeys(x[2] for x in L)}))
