# Бронепоезд (src/train.js): img/world/tr_*.png, 2 точки картинки на пиксель мира.
# Запуск: python3 tools/cut_train.py ПАПКА_С_ЛИСТАМИ   (лист Gemini train.png: сверху паровоз, снизу бронеплощадка с башней)
import sys, os
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_world import unpink, OUT
from cut_items import cut
MG = (255, 0, 255)
S = unpink(Image.open(os.path.join(sys.argv[1], 'train.png')).convert('RGB')); K = 512 / 1056   # бронеплощадка — 16 клеток
def save(im, n): im.save(os.path.join(OUT, n + '.png')); print(n, im.size)
def dim(im, v=.8): a = np.asarray(im).copy(); a[..., :3] = a[..., :3] * v; return Image.fromarray(a)
save(dim(cut(S.crop((0, 0, 1155, 425)), 700)), 'tr_loco')
# башня: крыша вагона под ней срезана
t = S.crop((280, 500, 740, 625)); m = Image.new('L', t.size, 0); d = ImageDraw.Draw(m)
d.polygon([(0, 55), (165, 55), (165, 97), (195, 97), (212, 118), (385, 118), (404, 88), (445, 78), (445, 0), (0, 0)], fill=255)
q = Image.new('RGB', t.size, MG); q.paste(t, (0, 0), m); save(dim(cut(q, 200)), 'tr_turret')
# борт: полоса с бойницами (высота стены 18 точек мира) и низ с тележками
x0 = 53; y0 = 432 + 236
f = S.crop((x0, y0, x0 + 1056, y0 + round(36 / K))).resize((512, 36), Image.BOX); a = np.asarray(f).astype(int); bg = (a[..., 0] - a[..., 1] > 30) & (a[..., 2] - a[..., 1] > 30)
a = a * .8; a[bg] = (60, 66, 46); save(Image.fromarray(a.astype('uint8')), 'tr_side')
f = S.crop((x0 + 30, 432 + 204, x0 + 30 + 132, 432 + 232)).resize((64, 14), Image.BOX); a = np.asarray(f).astype(float) * .72; save(Image.fromarray(a.astype('uint8')), 'tr_edge')
save(dim(cut(S.crop((8, 432 + 330, 1150, 857)), 552)), 'tr_under')
b = Image.open(os.path.join(OUT, 'w_box0.png')); save(b.crop((0, 95, b.width, b.height)), 'tr_boxunder')
