# Лесной пожар (src/fire.js): img/world/ff_*.png, 2 точки картинки на пиксель мира.
# Запуск: python3 tools/cut_fire.py ПАПКА_С_ЛИСТАМИ   (листы Gemini fire-animals.png, fire-trees.png, fire-flames.png)
import sys, os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'world'); D = sys.argv[1]
def sheet(n): # фон в прозрачность: маджента и розовая кайма
    a = np.asarray(Image.open(os.path.join(D, n)).convert('RGB')).astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return a, ~((r - g > 60) & (b - g > 60))
def cut(a, ok, x0, x1, y0, y1, h=None, w=None, v=.9):
    m = ok[y0:y1, x0:x1]; ys = np.where(m.sum(1) > 1)[0]; xs = np.where(m.sum(0) > 1)[0]; x0, x1, y0, y1 = x0 + xs[0], x0 + xs[-1] + 1, y0 + ys[0], y0 + ys[-1] + 1
    m = ok[y0:y1, x0:x1]; k = (h / (y1 - y0)) if h else w / (x1 - x0); size = (max(1, round((x1 - x0) * k)), max(1, round((y1 - y0) * k)))
    al = np.asarray(Image.fromarray((m * 255).astype('uint8')).resize(size, Image.BOX)).astype(float)
    rgb = np.dstack([np.asarray(Image.fromarray((a[y0:y1, x0:x1, c] * m).astype('uint8')).resize(size, Image.BOX)).astype(float) for c in range(3)]) / np.maximum(al, 1)[..., None] * 255 * v
    p = (rgb[..., 0] - rgb[..., 1] > 10) & (rgb[..., 2] - rgb[..., 1] > 4); rgb[p] = rgb[p][:, 1:2] + np.array([8, 2, 0]) # сиреневая кайма на тонких ветках и рогах
    return Image.fromarray(np.dstack([rgb.clip(0, 255), (al > 120) * 255]).astype('uint8'), 'RGBA'), k
def save(im, n): im.save(os.path.join(OUT, n + '.png')); print(n, im.size)
a, ok = sheet('fire-animals.png') # звери: оба кадра в одном масштабе, размер по первому
for n, x, y, w in (('deer', 0, 0, 62), ('boar', 671, 0, 46), ('hare', 0, 400, 25), ('fox', 671, 400, 36)):
    im, k = cut(a, ok, x, x + 336, y, y + 350, w=w); save(im, f'ff_{n}0'); m = ok[y:y + 350, x + 336:x + 671]; ys = np.where(m.sum(1) > 1)[0]; save(cut(a, ok, x + 336, x + 671, y, y + 350, h=(ys[-1] - ys[0] + 1) * k)[0], f'ff_{n}1')
a, ok = sheet('fire-trees.png')
for n, x0, x1, h in (('burnt0', 10, 285, 138), ('burnt1', 286, 612, 128), ('stump', 560, 790, 40), ('pack', 800, 1040, 28), ('shield', 1060, 1310, 44)): save(cut(a, ok, x0, x1, 480 if n == 'stump' else 0, 740, h=h)[0], f'ff_{n}')
if os.path.exists(os.path.join(D, 'fire-flames.png')):
    a, ok = sheet('fire-flames.png'); c = np.convolve(ok.sum(0) > 2, np.ones(9), 'same') > 0; e = np.flatnonzero(np.diff(np.r_[0, c.astype(int), 0])); R = [(s, t) for s, t in zip(e[::2], e[1::2]) if t - s > 40]; print('языков', len(R), R)
    for i, (s, t) in enumerate(R[:6]): save(cut(a, ok, s, t, 0, a.shape[0] - 10, h=64 if i < 4 else None, w=None if i < 4 else 40, v=1)[0], f'ff_fire{i}')
