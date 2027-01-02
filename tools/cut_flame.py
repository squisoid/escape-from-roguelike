# «Высота» (src/height.js): img/world/fl_*.png и img/guns/flame.png, 2 точки картинки на пиксель мира; комикс и фото альбома.
# Запуск: python3 tools/cut_flame.py ПАПКА   (листы Gemini: flame-bunker, flame-trench, flame-props, comic, album .jpg)
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_world import unpink, OUT
from cut_items import cut
D = sys.argv[1]; IMG = os.path.join(OUT, '..')
def opn(n): return Image.open(os.path.join(D, n + '.jpg')).convert('RGB')
def sheet(n): return np.asarray(unpink(opn(n)))
def save(im, n, d='world'): im.save(os.path.join(IMG, d, n + '.png')); print(n, im.size)
def dim(im, v): a = np.asarray(im).copy(); a[..., :3] = a[..., :3] * v; return Image.fromarray(a)
def part(a, x0, x1, y0, y1, w, h, thin=110, v=.9):            # кусок листа ровно в w x h: так полосы стыкуются по клеткам
    q = a[y0:y1, x0:x1].astype(float); bg = (q[..., 0] - q[..., 1] > 45) & (q[..., 2] - q[..., 1] > 45); q[bg] = 0
    box = lambda c: np.asarray(Image.fromarray(c.astype('float32')).resize((w, h), Image.BOX)); al = box(~bg * 255.)
    rgb = np.dstack([box(q[..., c]) for c in range(3)]) / np.maximum(al, 1)[..., None] * 255
    p = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), 'edge'); blur = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4
    on = al > thin; return Image.fromarray(np.dstack([np.clip((rgb + (rgb - blur) * .45) * v, 0, 255) * on[..., None], on * 255]).astype('uint8'), 'RGBA')
save(part(sheet('flame-bunker'), 70, 2620, 470, 1047, 704, 128), 'fl_bunker')
t = sheet('flame-trench')
save(part(t, 84, 2604, 92, 378, 384, 44, v=.8), 'fl_wall'); save(part(t, 84, 1344, 464, 755, 256, 96, v=.62), 'fl_floor')
save(part(t, 84, 2604, 832, 1073, 384, 38, v=.72), 'fl_bags'); save(part(t, 84, 700, 1172, 1430, 128, 54, 60), 'fl_wire')
p = Image.fromarray(sheet('flame-props'))
def item(c, r, size): return cut(p.crop((c * 672, r * 756, c * 672 + 672, r * 756 + 756)), size)
save(item(0, 0, 212), 'flame', 'guns'); save(item(1, 0, 32), 'fl_pack'); tank = item(2, 0, 64); save(tank, 'fl_tank'); save(dim(tank, .38), 'fl_tank0')
save(item(3, 0, 96), 'fl_door'); save(item(1, 1, 96), 'fl_shells'); save(item(2, 1, 168), 'fl_crater')
opn('comic').save(os.path.join(IMG, 'story', 'height.webp'), quality=86); opn('album').resize((640, 360), Image.LANCZOS).save(os.path.join(IMG, 'album', '9.webp'), quality=88)
