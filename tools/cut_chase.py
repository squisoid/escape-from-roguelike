# Машины погони (src/chase.js): img/world/v_*.png, 2 точки картинки на пиксель мира.
# Запуск: python3 tools/cut_chase.py ПАПКА_С_ЛИСТАМИ   (листы Gemini: world-exits1, world-decor1, world-decor2, obj-7-vehicles, chase-moto, chase-gun, chase-fpv)
# Колёса вырезаны из кузовов и лежат отдельными лентами по 8 поворотов: в игре они крутятся, а кузов подпрыгивает. Печатает места колёс для VEH в chase.js.
import sys, os
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_world import unpink, cell, OUT
from cut_items import cut
MG, LINE, DARK = (255, 0, 255), (15, 16, 19), (20, 20, 22)
SRC = sys.argv[1]; opn = lambda n: Image.open(os.path.join(SRC, n + '.png')).convert('RGB')

def shrink(im, k, sat=1.0, dim=1.0):                           # как cut() в cut_items.py, но рамка не подрезается: слои и колёса должны совпасть
    a = np.asarray(im).astype(float); solid = ~((a[..., 0] - a[..., 1] > 45) & (a[..., 2] - a[..., 1] > 45))
    w, h = round(im.width * k), round(im.height * k)
    ch = [np.asarray(Image.fromarray(c).resize((w, h), Image.BOX)) for c in [(a[..., i] * solid).astype('float32') for i in range(3)] + [(solid * 255.).astype('float32')]]
    on = ch[3] >= 110; rgb = np.dstack(ch[:3]) / np.maximum(ch[3], 1)[..., None] * 255
    p = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), 'edge'); blur = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4
    rgb = rgb + (rgb - blur) * .45 * np.pad(on, 0)[..., None]; g = rgb.mean(2, keepdims=True); rgb = np.clip((g + (rgb - g) * sat) * dim, 0, 255)
    o = np.zeros((h, w, 4), 'uint8'); o[..., :3] = rgb; o[..., 3] = on * 255
    e = np.zeros_like(on); e[1:] |= on[:-1]; e[:-1] |= on[1:]; e[:, 1:] |= on[:, :-1]; e[:, :-1] |= on[:, 1:]; o[e & ~on] = LINE + (255,); o[o[..., 3] == 0] = 0
    return Image.fromarray(o, 'RGBA')
def save(im, n): im.save(os.path.join(OUT, n + '.png')); print(n, im.size)
def wheel(im, cx, cy, r, k, name):                             # лента из 8 поворотов
    b = im.crop((cx - r, cy - r, cx + r, cy + r)); m = Image.new('L', (2 * r * 4,) * 2); ImageDraw.Draw(m).ellipse((0, 0, 8 * r - 1, 8 * r - 1), fill=255)
    m = m.resize(b.size, Image.BOX).point(lambda v: 255 if v > 127 else 0); n = round(2 * r * k) + 2; S = Image.new('RGBA', (n * 8, n))
    for i in range(8):
        big = b.resize((8 * r,) * 2, Image.BICUBIC).rotate(-45 * i, Image.BICUBIC).resize(b.size, Image.LANCZOS); q = Image.new('RGB', (2 * r + 8,) * 2, MG); q.paste(big, (4, 4), m)
        w = shrink(q, n / (2 * r + 8)); S.paste(w, (n * i, 0))
    save(S, name)
def arches(im, W, y0):                                         # колёса долой: в арке темно, ниже кузова пусто
    a = np.asarray(im).copy(); Y, X = np.mgrid[:im.height, :im.width]
    for cx, cy, r in W: q = (X - cx) ** 2 + (Y - cy) ** 2 < (r + 3) ** 2; a[q & (Y < y0)] = DARK; a[(abs(X - cx) < r + 4) & (Y >= y0)] = MG
    return Image.fromarray(a)
def places(n, W, k, im): print('  колёса', n, [[round(x * k / 2 - im.width * k / 4, 1), round((im.height - y) * k / 2, 1)] for x, y, r in W], 'размер', round(im.width * k / 2, 1), round(im.height * k / 2, 1))

# ---------- Джип Шмеля: открытый кузов длиннее, крыши нет, дверь закрыта ----------
j = unpink(opn('world-exits1').crop((40, 140, 350, 325))); J0 = j.copy(); a = np.asarray(j).copy()
for y in range(89, 120):                                       # шов задней двери закрасить соседним бортом
    for x in range(92, 117): a[y, x] = a[y, 234 - x]
tex = a[89:144, 118:137].copy(); two = np.concatenate([tex, tex[:, ::-1]], 1)
for x in range(140, 200): a[89:144, x] = two[:, (x - 140) % 38]
a[144:158, 176:202] = MG
for x0 in (143, 197): a[90:138, x0:x0 + 2] = LINE               # новая дверь водителя
a[136:138, 143:199] = LINE; a[94:101, 180:193] = np.asarray(J0)[94:101, 99:112]
back = np.full_like(a, 255); back[..., 1] = 0
for y in range(0, 89):
    x1 = 184 if y < 50 else int(184 + (y - 50) * .42); a[y, 30:x1] = MG
a[87:89, 31:200] = LINE; a[89:91, 34:199] = (150, 160, 120)
a[0:87, 34:200][(a[0:87, 34:200] != MG).any(2) & (np.arange(34, 200)[None, :] < 183)] = MG
ADD = 24; ins = np.concatenate([two] * 3, 1)[:, :ADD]
def widen(a):
    m = np.full((a.shape[0], ADD, 3), 255, 'uint8'); m[..., 1] = 0; return m
mid = widen(a); mid[89:144] = ins; mid[87:89] = LINE; mid[89:91] = (150, 160, 120); mid[138:144] = a[138:144, 128:129]
body = np.concatenate([a[:, :118], mid, a[:, 118:]], 1)
bk = np.full_like(body, 255); bk[..., 1] = 0                   # дальний борт и спинка сиденья: рисуются до людей
bk[70:92, 36:138 + ADD] = (44, 48, 36); bk[72:75, 36:138 + ADD] = (112, 122, 88); bk[70:72, 36:138 + ADD] = LINE; bk[76:92, 60:138 + ADD:27] = (32, 34, 28)
seat = np.asarray(J0)[54:90, 143:160]; s = (seat != MG).any(2) & (seat[..., 0] > seat[..., 2] + 4); tgt = bk[54:90, 143 + ADD:160 + ADD]; tgt[s] = seat[s]
JW = [(76, 147, 28), (247 + ADD, 147, 28)]; K = .36
body = arches(Image.fromarray(body), JW, 143)
save(shrink(body, K), 'v_jeep'); save(shrink(Image.fromarray(bk), K), 'v_jeep_in'); places('jeep', JW, K, body)
wheel(J0, 76, 147, 28, K, 'v_wheel')
q = shrink(Image.fromarray(bk), K); q.alpha_composite(shrink(body, K)); w8 = Image.open(os.path.join(OUT, 'v_wheel.png')); n = w8.height   # стоящий джип целиком: выход на Окраине
for x, y, r in JW: q.alpha_composite(w8.crop((0, 0, n, n)), (round(x * K - n / 2), round(y * K - n / 2)))
q = q.crop((0, 0, q.width, round((147 + 28) * K) + 1))
# пулемёт: ствол с коробом лежит с остальным оружием, стойка отдельно. На стоящем джипе они нарисованы сразу
G = cell(opn('chase-gun'), 2, 2, 0); B = cell(opn('chase-gun'), 2, 2, 2); B = B.resize((round(B.width * .3), round(B.height * .3)), Image.LANCZOS)
b = np.asarray(B).astype(int); m = Image.fromarray((~((b[..., 0] - b[..., 1] > 45) & (b[..., 2] - b[..., 1] > 45)) * 255).astype('uint8')); ys, xs = np.where(np.asarray(m)); G.paste(B, (172 - xs.min(), 238 - ys.min()), m)
g = cut(G, 210); g.save(os.path.join(OUT, '..', 'guns', 'utes.png')); print('utes', g.size)
P = unpink(cell(opn('chase-fpv'), 2, 2, 3)); a = np.asarray(P); ys, xs = np.where((a != MG).any(2)); P = P.crop((xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5)); P = shrink(P, 40 / P.height); save(P, 'v_post')
UP = 34; w = Image.new('RGBA', (q.width, q.height + UP)); px = q.width // 2 - 22; by = w.height - 20                      # -22 точки = CH_POST в chase.js
w.alpha_composite(P, (px - P.width // 2, by - P.height)); s = 60 / g.width; g2 = g.transpose(Image.FLIP_LEFT_RIGHT).resize((60, round(g.height * s)), Image.LANCZOS); g2.putalpha(g2.getchannel('A').point(lambda v: 255 if v > 120 else 0))
w.alpha_composite(g2, (max(0, px - 44), by - P.height - 6)); w.alpha_composite(q, (0, UP)); save(w, 'v_parked')

# ---------- УАЗ бандитов: зад каркаса срезан, там стоит стрелок ----------
u = unpink(cell(opn('world-decor2'), 4, 3, 6)).transpose(Image.FLIP_LEFT_RIGHT).crop((0, 40, 243, 200)); a = np.asarray(u).copy()
for y in range(0, 75): a[y, 0:max(0, int(60 + (75 - y) * .36))] = MG
a[72:75, 16:64][(a[72:75, 16:64] == MG).all(2)] = LINE; a[75:77, 18:62] = (120, 122, 100)
UW = [(53, 130, 26), (194, 130, 26)]; KU = .465; a[120:160, 80:168][(np.mgrid[120:160, 80:168][0] > 127)] = MG
u = arches(Image.fromarray(a), UW, 126); save(shrink(u, KU), 'v_uaz'); places('uaz', UW, KU, u)

# ---------- Легковушка ----------
s = unpink(cell(opn('world-decor1'), 4, 3, 5)).transpose(Image.FLIP_LEFT_RIGHT); b = np.asarray(s); q = (b != MG).any(2); ys, xs = np.where(q); s = s.crop((xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5))
KS = 108 / s.width
SW = [(58, 90, 15), (195, 90, 15)]
wheel(s, *SW[0], KS, 'v_wheels'); s2 = arches(s, SW, SW[0][1] + 2); save(shrink(s2, KS, .75, .85), 'v_sedan'); places('sedan', SW, KS, s2)

# ---------- «Урал»: тент снят, в кузове стоят стрелки ----------
t = unpink(opn('obj-7-vehicles').crop((470, 190, 810, 385))); T0 = t.copy(); a = np.asarray(t).copy()
a[0:101, 0:184] = MG; a[101:103, 9:179] = LINE; a[103:105, 10:178] = (146, 150, 112)
for y in range(105, 110): a[y, 10:178] = a[111, 10:178]
a[100:122, 178:183] = LINE
bk = np.full_like(a, 255); bk[..., 1] = 0; bk[86:106, 12:180] = (42, 44, 34); bk[86:88, 12:180] = LINE; bk[88:91, 12:180] = (108, 112, 84)
TW = [(65, 159, 27), (124, 159, 27), (277, 159, 27)]; KT = .56
t2 = arches(Image.fromarray(a), TW, 150); save(shrink(t2, KT), 'v_ural'); save(shrink(Image.fromarray(bk), KT), 'v_ural_in'); places('ural', TW, KT, t2)
wheel(T0, 65, 159, 27, KT, 'v_wheelt')

def crumbs(im, least=26):                                      # обрывки проволоки и мусор мельче least точек долой
    a = np.asarray(im).copy(); left = a[..., 3] > 0
    while left.any():
        y, x = np.argwhere(left)[0]; st = [(y, x)]; left[y, x] = False; got = []
        while st:
            y, x = st.pop(); got.append((y, x))
            for v, u in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= v < a.shape[0] and 0 <= u < a.shape[1] and left[v, u]: left[v, u] = False; st.append((v, u))
        if len(got) < least: a[tuple(np.array(got).T)] = 0
    return Image.fromarray(a, 'RGBA')

# ---------- Мотоциклы, сгоревший мотоцикл, завал: лист 2x2, всё носом вправо ----------
for i, (n, w, sat, dim) in enumerate([('v_moto', 56, 1, 1), ('v_moto2', 56, 1, 1), ('v_motow', 58, .8, .9), ('v_block', 92, .85, .8)]):   # ширина в точках: 56 = 2,2 м
    m = unpink(cell(opn('chase-moto'), 2, 2, i)); q = (np.asarray(m) != MG).any(2); ys, xs = np.where(q)
    m = m.crop((xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5)); save(crumbs(shrink(m, w / m.width, sat, dim)), n)

# ---------- Броневик: целый, подбитый, башенка. Лист chase-bron — три полосы по 266 точек; дальние колёса закрашены, чтобы вид был строго сбоку ----------
BW = [(104, 200, 46), (346, 205, 46)]; KB = .345
for i, n in enumerate(['v_bron', 'v_bron2']):
    m = unpink(opn('chase-bron').crop((20, 266 * i + 28, 484, 266 * i + 260))); W = [(x - 20, y - 28, r) for x, y, r in BW]; a = np.asarray(m).copy()
    if not i: wheel(m, *W[0], KB, 'v_wheelb')
    a[178:, 126:214] = MG; a[180:, 364:464] = MG
    m = arches(Image.fromarray(a), W, 176); save(shrink(m, KB), n); places(n, W, KB, m)
m = unpink(opn('chase-bron').crop((110, 532 + 55, 385, 532 + 190))); save(crumbs(shrink(m, KB * .58)), 'v_tur')

# ---------- FPV-дрон: ровно, в пике, сбитый ----------
for i, (n, w) in enumerate([('v_fpv', 30), ('v_fpv2', 30), ('v_fpvx', 28)]):
    m = unpink(cell(opn('chase-fpv'), 2, 2, i)); q = (np.asarray(m) != MG).any(2); ys, xs = np.where(q)
    m = m.crop((xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5)); save(crumbs(shrink(m, w / m.width, 1.2, 1.7 if n != 'v_fpvx' else 1.1), 9), n)

# ---------- Обломки завала, который протаранил «Урал» (src/final.js): куски вырезаны из рисунка самого завала, изломы светлые ----------
B = unpink(cell(opn('chase-moto'), 2, 2, 3)); xs = np.where((np.asarray(B) != MG).any(2))[1]; KB = 92 / (xs.max() - xs.min() + 9)
def piece(shape, holes=(), breaks=()):                         # shape: контур; holes: дыры, сквозь которые был виден завал; breaks: изломы (точки ломаной)
    Z = 4; k = Image.new('L', (B.width * Z, B.height * Z)); d = ImageDraw.Draw(k)
    def put(s, v): d.ellipse([c * Z for c in s], fill=v) if len(s) == 4 and not isinstance(s[0], tuple) else d.polygon([(x * Z, y * Z) for x, y in s], fill=v)
    put(shape, 255)
    for h in holes: put(h, 0)
    im = B.copy(); g = ImageDraw.Draw(im)
    for q in breaks:                                           # щепа: светлая полоса вдоль излома с тёмными волокнами
        g.line(q, fill=(176, 128, 82), width=11, joint='curve')
        for x, y in q: g.line((x - 9, y + 2, x + 9, y - 1), fill=(84, 56, 36), width=2)
    a = np.dstack([np.asarray(im), np.asarray(k.resize(B.size, Image.BOX))]); a[(np.asarray(B) == MG).all(2)] = 0
    q = Image.fromarray(a, 'RGBA'); return q.crop(q.getbbox())
P0 = lambda s: [(x - 575, y) for x, y in s]
BR = P0([(858, 190), (870, 200), (852, 208), (866, 218), (850, 228), (862, 238), (846, 252)]); BR2 = P0([(990, 158), (1002, 166), (992, 174), (1006, 182), (996, 192), (1000, 206)])
SB = P0([(770, 205), (760, 216), (776, 224), (762, 234), (774, 246), (764, 254), (768, 268)]); SE = P0([(668, 262), (676, 272), (664, 280), (674, 292), (662, 304), (668, 322)])
LOG = piece(BR + BR2[::-1], breaks=[BR, BR2])
STUB = piece(P0([(678, 240), (684, 228), (700, 222), (735, 219), (742, 210), (756, 212)]) + SB + P0([(715, 274), (700, 277), (686, 270), (679, 256)]), breaks=[SB])
END = piece(P0([(614, 292), (618, 278), (634, 270), (650, 268)]) + SE + P0([(636, 331), (622, 322), (614, 306)]), breaks=[SE])
CROSS = piece(P0([(771, 238), (788, 223), (858, 263), (928, 312), (962, 290), (966, 303), (938, 321), (973, 335), (970, 342), (950, 356), (922, 334), (900, 359), (883, 350), (884, 342), (908, 322), (850, 288)]))
POST = piece(P0([(1040, 129), (1054, 127), (1064, 137), (1022, 233), (1000, 233)]))
TYRE = piece([1017 - 575 - 57, 232, 1017 - 575 + 56, 351], [P0([(1001, 271), (1008, 262), (1018, 262), (1030, 276), (1038, 292), (1037, 308), (1030, 314), (1016, 309), (1005, 294)])])
TWO = piece(P0([(668, 300), (676, 287), (700, 279), (742, 279), (752, 265), (770, 259), (800, 259), (826, 268), (846, 284), (858, 302), (861, 318), (854, 338), (838, 354), (815, 359), (785, 355), (766, 345), (730, 353), (700, 350), (680, 340), (670, 322)]), [P0([(789, 289), (806, 289), (826, 298), (838, 310), (838, 317), (822, 319), (803, 312), (790, 299)])])
def heap(name, w, h, *L):                                      # L: кусок, x, y середины, поворот, отразить
    im = Image.new('RGB', (w, h), MG)
    for p, x, y, a, f in L:
        q = p.transpose(Image.FLIP_LEFT_RIGHT) if f else p; q = q.rotate(a, Image.BICUBIC, expand=True); im.paste(q.convert('RGB'), (round(x - q.width / 2), round(y - q.height / 2)), q.getchannel('A').point(lambda v: 255 if v > 127 else 0))
    q = (np.asarray(im) != MG).any(2); ys, xs = np.where(q); im = im.crop((xs.min() - 4, ys.min() - 4, xs.max() + 5, ys.max() + 5)); save(crumbs(shrink(im, KB, .85, .8)), name)
heap('v_brk1', 360, 240, (POST, 215, 105, -62, 0), (LOG, 150, 130, -12, 0), (TYRE, 245, 140, 0, 0))
heap('v_brk2', 360, 240, (STUB, 110, 110, 14, 0), (CROSS, 190, 140, 0, 0))
heap('v_brk3', 360, 240, (POST, 130, 90, 78, 0), (TWO, 170, 140, 0, 1))
heap('v_brk4', 360, 240, (LOG, 180, 110, 26, 1), (END, 110, 135, -8, 0))
