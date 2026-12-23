# Вагоны для путей Ж/Д станции в img/world, 2 точки на пиксель мира: крытые, полувагон с углём, платформы пустые и с грузом (цистерна d_cistern нарисована раньше).
# Рисуются формулами в 8 раз крупнее и уменьшаются; БТР и брёвна — готовые картинки из img/world на нарисованной раме.
# Длина 7 клеток (8,75 м), колёса стоят на нижней кромке картинки. Запуск: python3 tools/draw_wagons.py
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'world')
K, W = 8, 224   # W — ширина рисунка, 7 клеток; у вагона связи своя
LINE = np.array([15, 16, 19.])
STEEL, IRON, DARK, RUST, OXIDE, GREEN, GREY, COAL, WOOD, WHITE = (np.array(c, float) for c in (
    (142, 148, 148), (74, 78, 80), (34, 36, 40), (112, 68, 46), (134, 66, 48), (84, 102, 78), (98, 104, 108), (44, 46, 52), (120, 90, 60), (200, 196, 182)))

def noise(step, seed):                                         # плавный шум 0..1
    r = np.random.default_rng(seed).random((int(H / step) + 3, int(W / step) + 3)); y, x = Y / step, X / step
    j, i = y.astype(int), x.astype(int); v, u = y - j, x - i; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (r[j, i] * (1 - u) + r[j, i + 1] * u) * (1 - v) + (r[j + 1, i] * (1 - u) + r[j + 1, i + 1] * u) * v
def box(x0, y0, x1, y1): return np.maximum(np.maximum(x0 - X, X - x1), np.maximum(y0 - Y, Y - y1))
def disc(x, y, r): return np.hypot(X - x, Y - y) - r
def seg(x0, y0, x1, y1, r):
    dx, dy = x1 - x0, y1 - y0; t = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy), 0, 1); return np.hypot(X - x0 - t * dx, Y - y0 - t * dy) - r

class Art:
    def __init__(s, h, seed, w=224):
        global H, W, X, Y
        H, W = h, w; Y, X = (np.mgrid[0:H * K, 0:W * K] + .5) / K
        s.spot = noise(9, seed) * .55 + noise(3, seed + 1) * .45; s.grain = np.kron(np.random.default_rng(seed).random((H, W)), np.ones((K, K))) - .5
        s.rgb = np.zeros((H * K, W * K, 3)); s.a = np.zeros((H * K, W * K), bool); s.over = []
    def put(s, d, light, col, rust=.68, line=.9):              # d — расстояние до края в точках, внутри меньше нуля
        s.rgb[d < line] = LINE; s.a |= d < line; l = np.broadcast_to(light, d.shape)[..., None]
        k = np.clip((s.spot - rust) / .06, 0, 1)[..., None] * .8; c = col * l * (1 - k) + RUST * l * k + s.grain[..., None] * 12
        s.rgb[d < 0] = c[d < 0]
    def text(s, x, y, t, size=9):                              # трафаретный номер
        s.over.append((x, y, t, size))
    def chassis(s):                                            # рама, автосцепки, две тележки
        b = H - 1
        for x in (3, W - 3): s.put(box(x - 3, b - 22, x + 3, b - 17), .95, IRON, .6)
        o = W / 2 - 112                                        # середина рамы
        s.put(box(70 + o, b - 16, 154 + o, b - 8), .5, DARK, 2)  # тормозной бак и тяги под рамой
        s.put(box(84 + o, b - 15, 112 + o, b - 7), 1.25 - (Y - b + 15) / 9, IRON, .62); s.put(seg(116 + o, b - 10, 150 + o, b - 10, .7), 1, STEEL, .6, .5)
        for c in (40, W - 40):
            s.put(box(c - 30, b - 17, c + 30, b - 6), .45, DARK, 2)
            for x in (c - 17, c + 17):
                r = np.hypot(X - x, Y - b + 11); s.put(r - 10.4, 1.02 - (Y - b + 11) / 34 - (X - x) / 60, IRON, .66)
                s.put(np.abs(r - 8.6) - 1, 1.45 - (Y - b + 11) / 26, STEEL * .8, .72, .3); s.put(r - 2.6, 1.25, STEEL, .6, .7)
            s.put(np.maximum(np.maximum(b - 17 - Y, Y - b + 11 - 3 * np.exp(-((X - c) / 9) ** 2)), np.abs(X - c) - 25), 1.12 - (Y - b + 17) / 16, IRON, .6)   # боковина тележки
            for x in (c - 5, c, c + 5): s.put(box(x - 1.4, b - 15, x + 1.4, b - 9), 1.2, STEEL * .75, .66, .5)
        s.put(box(6, b - 24, W - 6, b - 17), 1.12 - (Y - b + 24) / 14, IRON, .62)
    def image(s):
        n = lambda a: a.reshape(H, K, W, K, -1).mean((1, 3)); al = n(s.a.astype(float))[..., 0]; on = al > .5
        rgb = n(s.rgb * s.a[..., None]) / np.maximum(al, .01)[..., None]
        p = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), 'edge'); rgb = rgb + (rgb - (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4) * .4
        q = np.pad(on, 1); rgb[on & ~(q[:-2, 1:-1] & q[2:, 1:-1] & q[1:-1, :-2] & q[1:-1, 2:])] = LINE
        for x, y, t, size in s.over:
            m = Image.new('L', (W, H)); ImageDraw.Draw(m).text((x, y), t, 255, font(size)); k = (np.asarray(m) / 255. * .75)[..., None]; rgb = rgb * (1 - k) + WHITE * k
        return Image.fromarray(np.dstack([rgb.clip(0, 255), on * 255]).astype('uint8'), 'RGBA')
def font(size):                                                # у встроенного шрифта нет русских букв
    try: return ImageFont.truetype('DejaVuSans-Bold.ttf', size) if size > 9 else ImageFont.load_default(size)
    except OSError: return ImageFont.load_default(size)
def save(i, name): i.save(os.path.join(OUT, name + '.png')); print(name, i.size)
def ribs(x0, x1, n): return [x0 + (x1 - x0) * i / n for i in range(n + 1)]

def boxcar(name, col, seed, num, opened):                      # крытый вагон: скруглённая крыша, стойки, раздвижная дверь
    s = Art(116, seed); s.chassis(); b = H - 25; t = 24; x0, x1 = 7, W - 7
    r = np.maximum(np.maximum(3 - Y, Y - t), np.maximum(x0 - 2 + (t - Y) * .12 - X, X - x1 - 2 + (t - Y) * .12)); s.put(r, .72 + .55 * np.exp(-((Y - 9) / 8) ** 2), col * .55 + GREY * .45, .64)
    for x in ribs(x0 + 14, x1 - 14, 7): s.put(box(x - .6, 4, x + .6, t - 1), .8, GREY, 2, .3)
    for x in (62, 162): s.put(box(x - 6, 7, x + 6, 14), 1.15, GREY, .66)                              # загрузочные люки
    s.put(box(x0, t, x1, b), 1.08 - (Y - t) / (b - t) * .3, col, .66)
    for y in range(t + 9, b, 9): s.put(box(x0 + 1, y - .3, x1 - 1, y + .3), .62, col, 2, 0)           # обшивка
    for x in ribs(x0 + 2, x1 - 2, 12): s.put(box(x - 1.5, t + 1, x + 1.5, b - 1), 1.22 - (Y - t) / 200, col, .62, .8)
    for x in (38, 186): s.put(box(x - 8, t + 8, x + 8, t + 17), .85, DARK, .74); [s.put(box(x - 7, y, x + 7, y + .8), 1.2, GREY, 2, 0) for y in (t + 10, t + 13)]   # люки под крышей
    s.put(box(88, t + 3, 136, b), .55, DARK, 2)                # проём
    if opened: s.put(box(89, b - 14, 104, b - 1), .8, WOOD, 2); s.put(box(91, b - 25, 101, b - 14), .62, WOOD, 2)
    d = 22 if opened else 0
    s.put(box(89 + d, t + 4, 135 + d, b - 1), 1.14 - (Y - t) / 220, col * 1.06, .64)
    for x in (100 + d, 112 + d, 124 + d): s.put(box(x - .7, t + 6, x + .7, b - 3), .7, col, 2, .3)
    for q in ((91, t + 7, 133, b - 5), (91, b - 5, 133, t + 7)): s.put(seg(q[0] + d, q[1], q[2] + d, q[3], 1), 1.22, col, .66, .6)
    s.put(box(92 + d, t + 32, 97 + d, t + 36), 1.1, STEEL, 2, .6); s.put(box(84, t + 1, 162, t + 3.2), 1.2, IRON, .62, .6); s.put(box(84, b - 1, 162, b + 1), 1.1, IRON, .62, .6)
    for y in range(t + 12, b, 8): s.put(box(x1 - 14, y, x1 - 5, y + .9), 1.2, STEEL, .7, .5)          # лесенка
    s.text(24, t + 28, num)
    save(s.image(), name)

def gondola(name):                                             # полувагон с углём
    s = Art(94, 31); s.chassis(); b = H - 25; t = 20; x0, x1 = 7, W - 7
    hump = t - 9 - 5 * np.sin((X - 14) / 62 * np.pi) ** 2 - (noise(7, 3) - .5) * 5
    lumps = noise(3.2, 8); s.put(np.maximum(np.maximum(hump - Y, Y - t - 2), np.maximum(x0 + 3 - X, X - x1 + 3)), .7 + (lumps > .52) * .55 + (lumps > .7) * .5, COAL, 2)
    s.put(box(x0, t, x1, b), 1.06 - (Y - t) / (b - t) * .3, GREY * np.array([.92, .8, .74]), .56)
    for x in ribs(x0 + 3, x1 - 3, 8): s.put(box(x - 2.6, t + 1, x + 2.6, b), 1.2 - np.abs(X - x) * .1 - (Y - t) / 220, GREY * np.array([.95, .84, .78]), .55)
    s.put(box(x0 - 1, t - 1.5, x1 + 1, t + 3), 1.28, GREY, .6)
    s.put(box(x0, b - 5, x1, b), .9, GREY, .55)
    for x in ribs(x0 + 16, x1 - 16, 7): s.put(box(x - 5, b - 3.6, x + 5, b - 1.4), .6, IRON, .6, .5)  # разгрузочные люки
    s.text(38, t + 15, '6207'); save(s.image(), name)

def loaded(name, h, seed, cargo):                              # платформа; cargo: [картинка, x, на сколько точек опустить]
    s = Art(h, seed); s.chassis(); b = H - 25
    s.put(box(6, b - 3, W - 6, b), 1.15, WOOD, 2)
    for x in range(12, W - 8, 9): s.put(box(x - .3, b - 3, x + .3, b), .5, WOOD, 2, 0)
    for x in ribs(14, W - 14, 7): s.put(box(x - 2, b - 1, x + 2, b + 5), 1.1, STEEL * .8, .6, .6)
    i = s.image()
    for n, x, dy in cargo: a = Image.open(os.path.join(OUT, n + '.png')).convert('RGBA'); i.alpha_composite(a, (x, b - 1 - a.height + dy))
    save(i, name)

boxcar('w_box0', OXIDE, 11, '218-4470', False); boxcar('w_box1', GREEN, 23, '231-0956', True); gondola('w_coal')
loaded('w_btr', 108, 7, [('d_wreck', 27, 1)]); loaded('w_logs', 92, 9, [('d_logs', 12, 1), ('d_logs', 114, 1)])
loaded('w_flat', 34, 13, [])

# Вагон связи: 11 клеток, внутрь можно войти. Две картинки одного размера: w_comms снаружи (дверной проём прозрачный) и w_comms_in в разрезе.
# Снизу вверх: рама 24 точки, стена 68 (или пол 48 и задняя стена 68), крыша 48, над ней антенны. Дверь — клетки 7 и 8.
CW, CH, DOOR = 352, 168, (226, 286)
KHAKI, PANEL, FLOOR, AMBER, LIME, PAPER, RED = (np.array(c, float) for c in ((92, 100, 70), (122, 130, 116), (104, 84, 62), (255, 190, 90), (120, 230, 140), (206, 196, 160), (176, 52, 42)))
def steps(s):                                                  # откидная лесенка под дверью
    b = H - 25
    for k in range(3): y = b + 2 + k * 7; s.put(box(DOOR[0] + 4 - k, y, DOOR[1] - 4 + k, y + 5), 1.25 - k * .1 - (Y - y) / 14, STEEL * .85, .66)

def comms_out(name):
    s = Art(CH, 41, CW); s.chassis(); b = H - 25; t = b - 68; r = t - 48; x0, x1 = 6, W - 6
    s.put(box(x0 - 2, r, x1 + 2, t + 1), .98 + .3 * np.exp(-((Y - r - 14) / 12) ** 2) - (Y - r) / 48 * .16, KHAKI * .55 + GREY * .5, .66)   # крыша сверху
    for x in ribs(x0 + 16, x1 - 16, 9): s.put(box(x - .7, r + 2, x + .7, t - 1), .76, GREY, 2, .3)
    for x in (70, 262): s.put(box(x - 11, r + 14, x + 11, r + 30), 1.2 - (Y - r - 14) / 60, GREY, .66); s.put(box(x - 7, r + 18, x + 7, r + 25), .55, DARK, 2)   # вентиляция
    s.put(seg(20, r + 40, 330, r + 40, 1), 1, DARK * 1.6, 2, .5); s.put(seg(166, r + 40, 176, r + 26, 1), 1, DARK * 1.6, 2, .5)                                  # кабель по крыше
    s.put(box(110, r + 18, 134, r + 34), 1.15 - (Y - r - 18) / 50, IRON, .62); s.put(box(119, r - 6, 125, r + 22), 1.1, STEEL, .66)                              # тарелка на опоре
    d = np.hypot((X - 122) / 1.25, Y - r + 2) - 16; s.put(d * 1, 1.25 - (X - 104) / 60 - (Y - r) / 90, STEEL, .72); s.put(np.hypot((X - 124) / 1.25, Y - r) - 11, .72 + (X - 110) / 90, STEEL, .74, .4)
    s.put(seg(124, r, 140, r - 12, 1), 1.1, STEEL, 2, .8); s.put(disc(140, r - 12, 2.4), 1.1, RED, 2)
    for x, y, h in ((30, r + 20, 40), (186, r + 28, 50), (318, r + 20, 42)): s.put(box(x - 4, y - 3, x + 4, y + 5), 1.1, IRON, .6); s.put(seg(x, y, x + 2, y - h, .8), 1.2, STEEL, 2, .7); s.put(disc(x + 2, y - h, 1.6), 1.2, RED, 2, .7)   # штыри
    s.put(box(x0, t, x1, b), 1.08 - (Y - t) / 68 * .3, KHAKI, .67)
    for x in ribs(x0 + 3, x1 - 3, 15): s.put(box(x - 1.3, t + 1, x + 1.3, b - 1), 1.2 - (Y - t) / 200, KHAKI, .62, .7)
    s.put(box(x0, b - 21, x1, b - 17), 1.02, RED * .85, .6, .3); s.put(box(x0 - 2, t - 2, x1 + 2, t + 2), 1.3, KHAKI, .62)
    for x in (30, 74, 178, 328):                               # окна с решёткой, внутри горит свет
        s.put(box(x - 13, t + 13, x + 13, t + 33), 1.1, IRON, .62); s.put(box(x - 10, t + 16, x + 10, t + 30), 1.05 - (Y - t - 16) / 40, AMBER * .8, 2, .5)
        for k in (-5, 0, 5): s.put(box(x + k - .7, t + 16, x + k + .7, t + 30), .8, IRON, 2, .2)
    s.put(box(100, t + 9, 154, t + 28), .92, KHAKI * .8, .8, .7); s.text(105, t + 12, 'СВЯЗЬ', 12); s.text(24, b - 15, '068-1207')
    a, z = DOOR; s.put(box(a - 5, t + 6, z + 5, b), 1.12, IRON, .62)
    s.put(box(z + 2, t + 9, z + 24, b - 1), 1.1 - (Y - t) / 260, KHAKI * 1.08, .64); s.put(box(z + 6, t + 15, z + 19, t + 29), .8, DARK, 2); s.put(box(z + 4, t + 38, z + 8, t + 43), 1.2, STEEL, 2)     # открытая створка
    steps(s); hole = box(a, t + 10, z, b + 1); s.a &= hole > 0; i = np.asarray(s.image()).copy()
    save(Image.fromarray(i), name)

def comms_in(name):
    s = Art(CH, 57, CW); s.chassis(); b = H - 25; f = b - 48; t = f - 68; q = b - 25   # f — задний край пола, q — где стоит мебель
    s.put(box(6, t, W - 6, f + 1), 1.02 - (Y - t) / 68 * .22, PANEL, .8)                                   # задняя стена
    for x in ribs(8, W - 8, 11): s.put(box(x - .5, t + 3, x + .5, f), .8, PANEL, 2, 0)
    s.put(box(6, f - 24, W - 6, f), .82, KHAKI, .78, 0); s.put(box(6, f - 25, W - 6, f - 23.6), 1.2, PANEL, 2, 0)
    for y, c in ((t + 7, DARK * 1.7), (t + 10, RED * .6), (t + 13, DARK * 1.7)): s.put(seg(10, y, W - 10, y, .8), 1, c, 2, .3)      # кабели под потолком
    s.put(box(6, f, W - 6, b), 1.0 - (b - Y) / 48 * .28, FLOOR, .82)                                       # пол
    for y in range(f + 8, b, 8): s.put(box(7, y - .4, W - 7, y + .4), .6, FLOOR, 2, 0)
    for x, y in ((60, 1), (150, 2), (236, 1), (300, 2), (110, 4), (200, 5), (270, 4), (40, 3), (330, 5)): s.put(box(x - .4, f + y * 8, x + .4, f + y * 8 + 8), .55, FLOOR, 2, 0)
    s.put(box(DOOR[0] - 4, b - 14, DOOR[1] + 4, b - 2), .62, KHAKI, .8, .5)                                # коврик у двери
    # дизель-генератор у левой стенки
    s.put(box(11, q - 30, 32, q), 1.15 - (Y - q + 30) / 60, KHAKI * 1.1, .6); s.put(box(14, q - 24, 29, q - 13), .6, DARK, 2, .5); [s.put(box(15, y, 28, y + 1), 1, STEEL, 2, 0) for y in range(q - 22, q - 13, 3)]
    s.put(disc(17, q - 7, 2), 1.1, AMBER, 2); s.put(seg(24, q - 30, 24, t + 10, 1.6), 1, IRON, .6, .7)
    # стойки с аппаратурой
    def rack(x, w, seed, screen):
        top = q - 82; s.put(box(x, top, x + w, q), 1.12 - (X - x) / w * .25, IRON * 1.1, .74); s.put(box(x, top - 4, x + w, top + 1), 1.35, IRON, .8); g = np.random.default_rng(seed)
        for k in range(6):
            y = top + 4 + k * 13; s.put(box(x + 2.5, y, x + w - 2.5, y + 11), 1.05 - (Y - y) / 40, GREY * (.75 if k % 2 else .6), .85, .7)
            if k == screen: s.put(box(x + 5, y + 1.5, x + 19, y + 9.5), .5, LIME * .5, 2, .5); s.put(np.abs(Y - y - 5.5 - 2.6 * np.sin((X - x) * .9)) - .7 + 99 * ((X < x + 6) | (X > x + 18)), 1, LIME, 2, 0)
            else:
                for j in range(4): s.put(disc(x + 7 + j * 5, y + 4, 1.3), 1, [LIME, AMBER, RED, DARK][g.integers(4)], 2, .3)
                s.put(box(x + 5, y + 7.5, x + w - 6, y + 8.7), .5, DARK, 2, 0)
            s.put(disc(x + w - 6, y + 5.5, 2), 1.2, STEEL, 2, .5)
    rack(72, 32, 3, 1); rack(106, 32, 8, 3)
    # стол радиста: приёмник, лампа, ключ, наушники, бумаги; карта над столом
    s.put(box(146, t + 20, 188, t + 46), 1.05, PAPER, 2); [s.put(seg(*c, .5), .7, np.array(k, float), 2, 0) for c, k in (((150, t + 40, 164, t + 28), RED), ((164, t + 28, 184, t + 34), RED), ((149, t + 26, 160, t + 44), (70, 110, 140)), ((170, t + 22, 176, t + 45), (90, 110, 70)))]
    s.put(box(142, q - 25, 212, q - 19), 1.25, WOOD, 2); s.put(box(144, q - 19, 210, q), .4, DARK, 2)
    for x in (144, 206): s.put(box(x, q - 19, x + 4, q), .95, WOOD, 2)
    s.put(box(190, q - 19, 206, q - 2), .9, WOOD, 2); s.put(box(196, q - 13, 200, q - 11), 1.2, STEEL, 2, .4)
    s.put(box(148, q - 45, 180, q - 25), 1.1 - (Y - q + 45) / 50, KHAKI * 1.15, .8); s.put(box(151, q - 42, 167, q - 35), 1, AMBER, 2, .5); s.put(seg(161, q - 41, 157, q - 36, .5), 1, RED, 2, 0)
    for x in (155, 164, 173): s.put(disc(x, q - 30, 2.4), 1.2, DARK * 1.8, 2, .6)
    s.put(disc(173, q - 39, 3.2), .8, STEEL, 2, .6); s.put(np.abs(np.hypot(X - 190, Y - q + 28) - 5) - 1, 1.2, IRON, 2, .5); s.put(disc(185, q - 27, 2.6), 1, DARK * 1.6, 2, .5); s.put(disc(195, q - 27, 2.6), 1, DARK * 1.6, 2, .5)
    s.put(seg(204, q - 25, 204, q - 38, .9), 1, IRON, 2, .5); s.put(seg(204, q - 38, 198, q - 41, 2.6), 1.2, KHAKI, 2, .7); s.put(box(194, q - 24.5, 202, q - 22), 1.1, PAPER, 2, .3)
    s.put(box(160, q - 4, 176, q - 1), 1.1, WOOD, 2); [s.put(seg(x, q - 1, x + d, q + 9, .9), 1, IRON, 2, .5) for x, d in ((162, -1), (174, 1))]                      # табурет
    # у двери: вешалка и огнетушитель
    s.put(box(222, t + 22, 262, t + 25), 1.1, WOOD, 2); s.put(np.maximum(np.maximum(t + 26 - Y, Y - t - 58), np.abs(X - 233) - 6 - (Y - t - 26) * .1), 1.05 - np.abs(X - 231) * .05, KHAKI * .8, 2)
    s.put(np.maximum(np.maximum(t + 26 - Y, Y - t - 36), np.abs(X - 252) - 7), 1.1 - (Y - t - 26) / 30, KHAKI, 2); s.put(box(271, f - 28, 280, f - 6), 1.25 - (X - 271) / 14, RED * 1.15, .9); s.put(box(273, f - 33, 278, f - 28), 1, DARK * 1.6, 2)
    # койки в два яруса
    for y in (q - 50, q - 14): s.put(box(294, y, 342, y + 9), 1.1 - (Y - y) / 20, KHAKI * np.array([.9, .95, 1.1]), 2); s.put(box(328, y - 5, 341, y + 3), 1.2 - (Y - y + 5) / 18, PAPER * .85, 2); s.put(box(293, y + 8, 343, y + 11), 1, STEEL * .8, .66)
    for x in (292, 342): s.put(box(x - 1.6, q - 62, x + 1.6, q), 1.1, STEEL * .8, .66)
    for x in (120, 262): s.put(box(x - 15, t + 1, x + 15, t + 5), 1.25, AMBER * np.array([1, 1.15, 1.6]), 2)   # плафоны
    for x in (6, W - 6): s.put(box(x - 4, t, x + 4, b), 1.15 - (Y - t) / 260, KHAKI, .66)                  # торцы в разрезе
    s.put(box(4, b - 2, W - 4, b), 1.2, IRON, .62, .6); steps(s); save(s.image(), name)
comms_out('w_comms'); comms_in('w_comms_in')
