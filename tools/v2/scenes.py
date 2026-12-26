"""Prépare les images à décor complet (fonds de ville, événements) : retire marges de papier, filets et légendes, puis accorde la lumière (hiver, défaite)."""
import numpy as np
from PIL import Image
def side(g, lim):
    """Largeur à retirer d'un bord : jusqu'après le dernier filet continu, ou la fin d'une marge unie."""
    n = max(6, int(g.shape[0] * lim)); d = np.abs(np.diff(g[:n + 2], axis=0)); m = g[:, int(g.shape[1] * .12):int(g.shape[1] * .88)]; cut = 0
    for i in range(1, n):
        line = d[max(0, i - 1):i + 1].max(0); mid = line[int(len(line) * .1):int(len(line) * .9)]
        if (mid > 14).mean() > .72: cut = i + 3
    k = 0
    while k < n and m[k].std() < 7 and m[k].mean() > 150: k += 1
    return max(cut, k + 3 if k > 3 else 0)
def trim(im, name=''):
    g = np.asarray(im.convert('L')).astype(np.float32); h, w = g.shape
    t, b, l, r = side(g, .12), side(g[::-1], .16), side(g.T, .1), side(g.T[::-1], .1)
    if name.startswith('f_') and t < 8: t = 0   # un ciel uni n'est pas une marge
    return im.crop((l or 3, t or 3, w - (r or 3), h - (b or 3)))
def grade(im, name):
    a = np.asarray(im).astype(np.float32); l = a @ [.3, .59, .11]
    if name.startswith('e_defaite') and l.mean() > 95: a = a * .38 + l[..., None] * .62; a = (a * .78 - 6) * [.86, .95, 1.12]
    elif '_h_' in name and name.startswith('f_'): a = a * .45 + l[..., None] * .55; a = (a * .8 + 58) * [.95, .99, 1.05]
    else: return im
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
