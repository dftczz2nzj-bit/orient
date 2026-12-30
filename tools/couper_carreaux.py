# Coupe les planches de cuire_carreaux.mjs en carreaux webp : assets/v2/carreaux/<finesse>/<mois>/<colonne>_<ligne>.webp
import sys, os, glob
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
PX, Q = 480, int(sys.argv[2]) if len(sys.argv) > 2 else 74
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'v2', 'carreaux')
def un(f):
    K, m, i0, j0 = map(int, os.path.basename(f)[:-4].split('_')); im = Image.open(f).convert('RGB'); t = 0
    d = os.path.join(OUT, str(K), str(m)); os.makedirs(d, exist_ok=True)
    for j in range(im.height // PX):
        for i in range(im.width // PX):
            p = os.path.join(d, f'{i0 + i}_{j0 + j}.webp'); im.crop((i * PX, j * PX, (i + 1) * PX, (j + 1) * PX)).save(p, 'WEBP', quality=Q, method=5); t += os.path.getsize(p)
    return t, K
if __name__ == '__main__':
    T = {}
    with ProcessPoolExecutor(2) as ex:
        for t, K in ex.map(un, sorted(glob.glob(os.path.join(sys.argv[1], '*.png')))): T[K] = T.get(K, 0) + t
    print({k: f'{v / 1e6:.1f} Mo' for k, v in T.items()})
