"""Détoure les images à plat de la carte (b_curb_, b_cfort_, b_cdef_, b_cpont_…) et les livre : python3 -I tools/factions/fondre_villes.py <zip> [<zip>…]
Cadre coupé, papier retiré depuis les bords, teinte du papier de la carte, bas qui s'efface. Essai b_essai_c<culture>_<1|4> : pris comme ville ouverte 1 et ville murée 4. Met à jour manifest.json."""
import zipfile, io, re, sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); D = R + '/assets/v2/buildings/'
FAM = 'urb|fort|def|pont|pontons|glace|gue|bac|quai|camp|prosp|car|ferme|mine|plant|foret|perles|saline|mosq|egl|temp|mon|port|wall|pal|pop|quart|atel|relais|eau|res'
VIDE = re.compile(r'b_c(pont|pontons|gue|bac|quai|perles)(_|$)')   # rien sous le tablier : le fleuve passe dessous
TROUS = {'b_cmosq_ma_1', 'b_cmosq_ma_4', 'b_cmosq_ma_5', 'b_cport_eufr_3', 'b_cport_in_3', 'b_cport_in_5', 'b_cport_ma_3', 'b_cport_zh_2', 'b_cport_zh_3', 'b_cpop_ma_1', 'b_cpop_ma_2', 'b_cpop_ma_4', 'b_cpop_no_1', 'b_cpop_bu_1', 'b_cpop_euru_1', 'b_cpop_zh_2', 'b_cwall_in_1', 'b_cpal_cabinet_sea', 'b_cpal_cartes_sea', 'b_cpal_cartes_ea', 
 'b_cplant_pm_1', 'b_cplant_sea_1', 'b_cplant_in_2', 'b_ccar_in', 'b_ccar_af', 'b_ccar_sea', 'b_cforet_in_1', 'b_cforet_in_2', 'b_cforet_pm_1', 'b_cforet_pm_2', 'b_cforet_sea_1', 'b_cforet_sea_2', 'b_cforet_st_1', 'b_cforet_st_2', 'b_cforet_ea_2', 'b_cferme_in_2', 'b_cferme_af_1', 'b_cferme_pm_1', 'b_cprosp_ea', 'b_cquai_sea_2', 'b_cquai_in_3', 'b_cquai_af_2',
 'b_curb_ma_2', 'b_curb_ar_1', 'b_curb_as_1', 'b_curb_hi_2', 'b_curb_ma_1', 'b_curb_bu_1'}   # du ciel enfermé entre les palmiers
DEUX = {'b_cmosq_ma_1', 'b_cegl_et_5', 'b_cmon_bu', 'b_cmon_ko', 'b_cmon_eu_nl', 'b_cmon_eu_fr', 'b_catel_luxe_in', 'b_cport_eugb_3', 'b_ctemp_ko_1', 'b_cpont_eu_2', 'b_cforet_sea_2', 'b_cmine_af_2', 'b_cpont_in_1', 'b_cfort_ma_1', 'b_curb_ja_3'}   # une seconde feuille de papier derrière la ville
COUPE = {'b_ceau_irrig': 14, 'b_cdef_as_3': 16, 'b_cperles_2': (14, 14, 0, 14), 'b_cferme_ea_1': (62, 28, 0, 28), 'b_cforet_ea_2': (92, 8, 0, 8), 'b_cferme_pm_1': (16, 16, 12, 16), 'b_cplant_st_2': (138, 6, 0, 6), 'b_cquai_sea_3': (98, 8, 0, 8), 'b_cquai_sea_1': (146, 8, 0, 8), 'b_cfort_bu_1': 16, 'b_curb_ko_2': 22}   # reste de cadre ou bord déchiré
BAS = {'b_cres_1': .74, 'b_cdef_as_3': .795, 'b_cpont_eu_2': .71, 'b_cpont_eu_3': .835, 'b_cquai_eu_1': .755, 'b_cquai_eu_2': .745, 'b_cquai_eu_3': .765, 'b_cpontons': .655, 'b_cperles_2': .635, 'b_csaline_2': .655, 'b_cbac_ea': .755, 'b_cbac_hm': .66, 'b_cbac_pm': .71, 'b_cbac_sea': .605, 'b_cpont_af_3': .83, 'b_cpont_pm_2': .815, 'b_cpont_pm_3': .74, 'b_cperles_1': .59,
 'b_cquai_af_1': .785, 'b_cquai_af_2': .80, 'b_cquai_af_3': .675, 'b_cquai_ea_1': .70, 'b_cquai_ea_2': .645, 'b_cquai_ea_3': .58, 'b_cquai_in_1': .685, 'b_cquai_in_2': .61, 'b_cquai_in_3': .70, 'b_cquai_pm_1': .69, 'b_cquai_pm_2': .665, 'b_cquai_pm_3': .64, 'b_cquai_sea_1': .73, 'b_cquai_sea_2': .655, 'b_cquai_sea_3': .65,
 'b_cferme_ea_1': .76, 'b_cforet_ea_2': .79, 'b_cplant_st_2': .735,
 'b_cdef_ja_3': .775, 'b_cgue_af': .69, 'b_cbac_af': .80, 'b_cpont_ea_2': .715, 'b_cpont_ea_3': .77, 'b_cpont_hm_2': .755, 'b_cpont_in_2': .795, 'b_cpont_sea_2': .665, 'b_cpont_sea_3': .835, 'b_cgue_hm': .85, 'b_cfort_af_3': .74}   # eau ou terrain en trop : on coupe à cette hauteur
FIN = {'b_cdef_bu_1': 12, 'b_cdef_bu_3': 12, 'b_cdef_bu_4': 12, 'b_ccar_st': 8, 'b_cfort_zh_1': 9, 'b_curb_ko_2': 10, 'b_cfort_eues_1': 8, 'b_cfort_bu_2': 10, 'b_cfort_no_2': 10, 'b_cfort_no_1': 10, 'b_cferme_st_1': 9, 'b_cplant_st_1': 8, 'b_cplant_ea_2': 9}   # mur presque blanc : tolérance réduite
CHOIX = {'b_cpontons': '1', 'b_cgue_ea': '2', 'b_cgue_st': '2'}   # version retenue, du lot Lot0102-0946 (les lots d'avant en avaient de ratées : ne pas les repasser ensuite)
FICHE = re.compile(r'b_c(mosq|egl|temp|mon|port|wall|pal|pop|quart|atel|relais|eau|res)(_|$)')   # images des fiches : plus petites, sans bas qui s'efface
# petites croix mal venues sur des lieux qui ne sont pas chrétiens (x0, y0, x1, y1), à effacer
EFFACE = {'b_cmosq_af_1': [(244, 124, 272, 147), (114, 162, 140, 182), (356, 68, 382, 92), (380, 168, 406, 192)], 'b_cquart_juifs_3': [(247, 55, 269, 73)], 'b_cquart_juifs_4': [(246, 18, 270, 42), (90, 109, 112, 127), (386, 108, 408, 127), (459, 129, 481, 151)],
 'b_cpal_academie_pm': [(162, 36, 198, 65)], 'b_cpal_caravanserail': [(242, 97, 265, 124)], 'b_cport_in_1': [(342, 181, 363, 201)], 'b_cport_in_2': [(248, 116, 270, 134), (140, 160, 161, 177)], 'b_ceau_aqueduc': [(352, 106, 375, 128)]}
def cle(n):
    m = re.fullmatch(r'b_essai_c([a-z]+)_([14])_1\.jpg', n)
    if m: return f'b_cfort_{m[1]}_4' if m[2] == '4' else f'b_curb_{m[1]}_1'
    m = re.fullmatch(rf'(b_c(?:{FAM})(?:_[a-z]+){{0,2}}(?:_[1-5])?)_(\d)\.(?:jpg|png)', n); return m and m[1]
def cadre(A, bas=True):
    """Coupe les filets et les marges d'un cadre, côté par côté."""
    for _ in range(2):
        for t in range(4):
            if t == 2 and not bas: continue   # bas déjà coupé à la main
            B = np.rot90(A, t); g = B.mean(2); n = 0
            for i in range(1, 34):
                v = g[i, 20:-20]; f = np.median(g[max(0, i - 7):i + 8, 20:-20], 0) - v   # une ligne plus sombre que ce qui l'entoure, sur presque toute la largeur
                if (f > 9).mean() > .6: n = i + 4
            A = np.rot90(B[n:], -t)
    return A
def detoure(im, k):
    if k in EFFACE:
        im = im.convert('RGB')
        for x0, y0, x1, y1 in EFFACE[k]: b = np.asarray(im.crop((x0 - 3, y0 - 3, x1 + 3, y0))).reshape(-1, 3); im.paste(tuple(int(v) for v in np.median(b, 0)), (x0, y0, x1, y1))
    if k in BAS: im = im.crop((0, 0, im.width, round(im.height * BAS[k])))
    A = cadre(np.asarray(im.convert('RGB')).astype(float), k not in BAS); c = COUPE.get(k, 0); h, dr, ba, ga = c if isinstance(c, tuple) else (c, c, 0, c); A = A[h:A.shape[0] - ba, ga:A.shape[1] - dr]; H, W = A.shape[:2]
    bord = np.concatenate([A[1:9].reshape(-1, 3), A[:H * 2 // 3, 1:9].reshape(-1, 3), A[:H * 2 // 3, -9:-1].reshape(-1, 3)]); bg = np.median(bord, 0)
    if bg.mean() < 190: bg = np.array([250, 244, 230.])   # le dessin remplit toute l'image
    d = np.abs(A - bg).max(2); d = np.minimum(d, nd.median_filter(d, 3)); lab, n = nd.label(d < FIN.get(k, 17 if FICHE.match(k) else 30)); b = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); al = ~np.isin(lab, b[b > 0])
    al = nd.binary_opening(al, iterations=1)
    if k in DEUX:
        an = al & ~nd.binary_erosion(al, iterations=9); c = A[an]; c = c[c.min(1) > 170]; b2 = np.median(c, 0); m = (np.abs(A - b2).max(2) < 26) | ~al; l, n = nd.label(m); al &= ~np.isin(l, np.unique(l[~al & (l > 0)])); al = nd.binary_opening(al, iterations=1)
    if (VIDE.match(k) and not re.match(r'b_c(quai|perles)', k)) or k in TROUS:
        l, n = nd.label(((d < 16) | ((np.abs(A - b2).max(2) < 20) if k in DEUX else False)) & al); t = nd.sum(l > 0, l, range(1, n + 1)); al &= ~nd.binary_dilation(np.isin(l, [i + 1 for i in range(n) if t[i] > 150]), iterations=1)
    l, n = nd.label(al); t = nd.sum(al, l, range(1, n + 1)); T = nd.find_objects(l); al = np.isin(l, [i + 1 for i in range(n) if t[i] > .012 * t.max() and T[i][1].stop - T[i][1].start > 9])
    al = nd.gaussian_filter(nd.binary_erosion(al).astype(float), .9)
    B = np.clip(A * 255 / np.maximum(bg, 1), 0, 255); C = B * np.array([246, 236, 212.]) / 255 * .97 + np.array([196, 178, 140.]) * .03
    ys = np.where(al.max(1) > .1)[0]; xs = np.where(al.max(0) > .1)[0]; y0, y1 = ys.min(), ys.max()
    f = 1 if VIDE.match(k) or FICHE.match(k) else np.clip((y1 - np.arange(H)[:, None]) / ((y1 - y0) * .08), 0, 1) * .7 + .3
    o = Image.fromarray(np.dstack([C, al * f * 255]).clip(0, 255).astype('uint8'), 'RGBA').crop((xs.min(), y0, xs.max() + 1, y1 + 1)); o.thumbnail((300, 300) if FICHE.match(k) else (440, 440), Image.LANCZOS); return o
if __name__ == '__main__':
    M = set(json.load(open(D + 'manifest.json'))); N = []
    for z in sys.argv[1:]:
        Z = zipfile.ZipFile(z)
        for i in Z.infolist():
            k = cle(i.filename)
            if not k or (k in CHOIX and i.filename[-5] != CHOIX[k]) or i.file_size > 5e6: continue
            detoure(Image.open(io.BytesIO(Z.read(i.filename))), k).save(f'{D}{k}_1.webp', 'WEBP', quality=86, method=5); M.add(k + '_1'); N.append(k)
    json.dump(sorted(M), open(D + 'manifest.json', 'w')); print(len(N), 'images livrées')
