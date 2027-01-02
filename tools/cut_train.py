# Бронепоезд (src/train.js): img/world/tr_*.png, 2 точки картинки на пиксель мира.
# Запуск: python3 tools/cut_train.py ПАПКА_С_ЛИСТАМИ   (листы Gemini train-*.png)
import sys, os
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_world import unpink, OUT
from cut_items import cut
MG = (255, 0, 255)
def save(im, n): im.save(os.path.join(OUT, n + '.png')); print(n, im.size)
def dim(im, v=.8): a = np.asarray(im).copy(); a[..., :3] = a[..., :3] * v; return Image.fromarray(a)
# вагоны: листы train-wagon.png (броневой: снаружи и в разрезе), train-box.png (товарный в разрезе и платформа), train-roof.png (оба с крышей, вид сверху-сбоку).
# Лишняя длина вырезается из середины по швам: spans — какие куски листа по x остаются. На выходе ширина ровно в клетки вагона, 32 точки на клетку
D = sys.argv[1]
def sheet(n): return np.asarray(unpink(Image.open(os.path.join(D, n)).convert('RGB')))
def part(a, spans, y0, y1, w, h, v=.85, fill=None):
    q = np.concatenate([a[y0:y1, l:r] for l, r in spans], 1).astype(float); bg = (q[..., 0] - q[..., 1] > 45) & (q[..., 2] - q[..., 1] > 45)
    if fill: q[bg] = fill; bg[:] = False
    q[bg] = 0; al = Image.fromarray((~bg * 255).astype('uint8')).resize((w, h), Image.BOX); al = np.asarray(al).astype(float)
    rgb = np.dstack([np.asarray(Image.fromarray(q[..., c].astype('uint8')).resize((w, h), Image.BOX)).astype(float) for c in range(3)]) / np.maximum(al, 1)[..., None] * 255
    pad = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), 'edge'); blur = (pad[:-2, 1:-1] + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:]) / 4
    rgb = np.clip(np.clip(rgb + (rgb - blur) * .45, 0, 255) * v, 0, 255); on = al > 110; return Image.fromarray(np.dstack([rgb * on[..., None], on * 255]).astype('uint8'), 'RGBA')
def stack(*r): o = Image.new('RGBA', (r[0].width, sum(i.height for i in r))); y = 0; [(o.paste(i, (0, sum(j.height for j in r[:k])))) for k, i in enumerate(r)]; return o
A, B, C = sheet('train-wagon.png').copy(), sheet('train-box.png').copy(), sheet('train-roof.png').copy()
def norail(y0, y1, under):   # рельсы на листе не нужны: в игре свои
    for l, r in ((0, 148), (362, 788), (1003, 1152)): B[y0 if (l, r) == (362, 788) else under:y1, l:r] = MG
norail(386, 437, 380); norail(765, 804, 748)
NIGHT = (22, 27, 34)
for n, wall, front, roof, side in ((16, [(135, 990)], [(120, 1090)], [(150, 430), (724, 1001)], [(150, 490), (746, 1001)]), (14, [(135, 310), (400, 990)], [(120, 487), (610, 1090)], [(150, 430), (796, 1001)], [(150, 405), (746, 1001)])):
    w = n * 32; save(part(A, wall, 470, 647, w, 96, fill=NIGHT), f'tr_in{n}'); save(part(A, front, 262, 420, w, 83), f'tr_front{n}')
    save(stack(part(C, roof, 74, 226, w, 134), part(C, side, 226, 372, w, 130)), f'tr_roof{n}')
save(part(A, [(140, 1000)], 652, 748, 512, 56), 'tr_floor'); save(part(B, [(350, 800)], 268, 348, 256, 192), 'tr_deck')
BX = [(150, 332), (505, 658), (819, 1001)]
save(part(B, [(180, 972)], 74, 266, 448, 96), 'tr_boxin'); save(part(C, BX, 432 + 43, 432 + 345, 448, 264), 'tr_boxroof')
save(stack(part(C, [(150, 1001)], 432 + 270, 432 + 343, 448, 36), part(B, [(97, 1055)], 356, 437, 448, 42)), 'tr_boxfront')
for n, sp in ((16, [(95, 1057)]), (14, [(95, 470), (590, 1057)]), (12, [(95, 455), (695, 1057)])): save(part(B, sp, 670, 803, n * 32, 71), f'tr_flat{n}')
save(part(B, [(163, 990)], 573, 613, 512, 26), 'tr_board')

# паровоз: той же высоты, что вагоны (верх крыши и колёса на одном уровне)
save(part(sheet('train-loco.png'), [(50, 1486)], 126, 526, 1088, 304), 'tr_loco')
# он же после взрыва: лист — правка train-loco.png в том же чате Gemini, поэтому вырезается по тем же координатам
save(part(sheet('train-wreck.png'), [(50, 1486)], 126, 526, 1088, 304), 'tr_wreck')
# взрыв котла: 8 кадров в ряд по 336x378. Дым на листе полупрозрачный: доля пурпура в точке становится прозрачностью
q = np.asarray(Image.open(os.path.join(D, 'train-boom.png')).convert('RGB')).astype(float); k = np.clip(np.minimum(q[..., 0], q[..., 2]) - q[..., 1], 0, 255) / 255; k[k < .08] = 0; k[k > .8] = 1
rgb = np.clip((q - k[..., None] * np.array(MG)) / np.maximum(1 - k, .2)[..., None], 0, 255); q = Image.fromarray(np.dstack([rgb, 255 * (1 - k)]).astype('uint8'), 'RGBA'); o = Image.new('RGBA', (8 * 336, 378))
for i in range(8): o.paste(q.crop((i % 4 * 336, i // 4 * 378, i % 4 * 336 + 336, i // 4 * 378 + 378)), (i * 336, 0))
save(o.quantize(160, method=Image.FASTOCTREE).convert('RGBA'), 'tr_boom')
# орудие в пяти направлениях: 0 — вправо, 1 — вправо-вниз, 2 — вниз, 3 — вправо-вверх, 4 — вверх; влево — зеркало. Низ тумбы у всех в одной точке: середина нижнего края
G = sheet('train-gun.png')
for k, (cx, l, r, y) in enumerate([(185, 0, 435, 0), (624, 435, 866, 0), (1040, 866, 1248, 0), (208, 0, 435, 416), (624, 435, 866, 416)]):
    q = np.zeros((384, 480, 3), 'uint8'); q[:] = MG; a, b = max(l, cx - 240), min(r, cx + 240); q[:, a - cx + 240:b - cx + 240] = G[y:y + 384, a:b]; save(part(q, [(0, 480)], 0, 384, 218, 174), f'tr_gun{k}')

# «Урал» без тента: n_uralo — весь, n_uralf — только ближний борт, он рисуется поверх людей в кузове
U = part(sheet('ural-open.png'), [(50, 995)], 94, 528, 208, 96); save(U, 'n_uralo')
F = np.zeros_like(np.asarray(U)); y0 = round((301 - 94) / 434 * 96); y1 = round((384 - 94) / 434 * 96); x1 = round((565 - 50) / 945 * 208); F[y0:y1, :x1] = np.asarray(U)[y0:y1, :x1]; save(Image.fromarray(F, 'RGBA'), 'n_uralf')
# склад горючего для «Грома»: целый и сгоревший
def red(im): # жёлтая краска становится красной, чёрные полосы остаются
    a = np.asarray(im).astype(float).copy(); r, g, b = a[..., 0], a[..., 1], a[..., 2]; k = np.clip((np.minimum(r, g) - b) / 60, 0, 1); a[..., 0] = r * (1 - .14 * k); a[..., 1] = g * (1 - .7 * k); a[..., 2] = b * (1 - k) + (r * .2) * k; return Image.fromarray(a.clip(0, 255).astype('uint8'))
for k, (l, r, y0, y1) in enumerate([(28, 384, 68, 406), (438, 794, 68, 406)]): save(red(part(sheet('fuel-dump.png'), [(l, r)], y0, y1, 104, 98, v=.9 - k * .3)), f'gr_fuel{k}')

# БТР Грома из d_wreck.png: корпус, башня и её пулемёт отдельно, чтобы ствол поворачивался. Нос смотрит влево, ствол в отдельной картинке — вправо
B = Image.open(os.path.join(OUT, 'd_wreck.png')).convert('RGBA'); a = np.asarray(B).copy(); yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
gun = (xx >= 28) & (xx < 55) & (yy <= 10) & (yy < 1 + (xx - 28) * .48 + 2.6); tur = ~gun & (yy <= 18) & (xx >= 49) & (xx <= 88) & (yy < 19 - np.abs(xx - 68) * .08) & (yy >= np.maximum(0, 57 - xx) * 1.3) & (yy >= np.maximum(0, xx - 78) * 1.05) & ((yy < 15) | (((xx - 68) / 19.5) ** 2 + ((yy - 14) / 4.5) ** 2 < 1))
q = a.copy(); q[~gun] = 0; g = Image.fromarray(q[0:12, 27:56]); g = g.resize((29 * 16, 12 * 16), 0).rotate(15, Image.BICUBIC, expand=True).transpose(Image.FLIP_LEFT_RIGHT); g = g.crop(g.getbbox()); save(g.resize((round(g.width / 16), round(g.height / 16)), Image.BOX), 'btr_gun')
q = a.copy(); q[~tur] = 0; save(Image.fromarray(q[0:19, 48:89]), 'btr_turret')
q = a.copy(); q[gun | (tur & (yy < 11))] = 0; m = tur & (yy >= 11); q[m] = a[14, 45]; q[m & (yy == 11)] = a[11, 45]; save(Image.fromarray(q), 'btr_body')

# решётка камер в «Плене»: секция на 4 клетки (16 прутьев), закрытая дверь, распахнутая (створка поджата, чтобы в проём было видно)
J = sheet('cell-bars.png')
save(part(J, [(33, 517)], 117, 474, 128, 70, v=1.35), 'cap_bars'); save(part(J, [(570, 770)], 115, 474, 36, 71, v=1.35), 'cap_door')
a, b = part(J, [(818, 944)], 103, 502, 16, 78, v=1.35), part(J, [(944, 1019)], 103, 502, 20, 78, v=1.35); o = Image.new('RGBA', (36, 78)); o.paste(a, (0, 0)); o.paste(b, (16, 0)); save(o, 'cap_open')
