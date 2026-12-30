# Фото для альбома: вырезки листа 3x3 (по одной сцене, с чёрным полем вокруг) -> img/album/<n>.webp, 640x360.
# python3 tools/cut_album.py ПАПКА   (в папке 1.png … 9.png в порядке листа)
import sys, os
import numpy as np
from PIL import Image
d = sys.argv[1]
for f in sorted(os.listdir(d)):
    n, e = os.path.splitext(f)
    if e != '.png' or not n.isdigit(): continue
    i = Image.open(os.path.join(d, f)).convert('RGB'); a = np.asarray(i).max(2)
    ys, xs = (np.where(np.median(a, k) > 14)[0] for k in (1, 0)); i = i.crop((xs[0] + 2, ys[0] + 2, xs[-1] - 1, ys[-1] - 1))
    w, h = i.size; q = min(w, h * 16 / 9); i = i.crop((round((w - q) / 2), round((h - q * 9 / 16) / 2), round((w + q) / 2), round((h + q * 9 / 16) / 2)))
    i.resize((640, 360), Image.LANCZOS).save(f'img/album/{n}.webp', quality=88); print(n, w, h)
