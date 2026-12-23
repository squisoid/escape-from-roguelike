# Вагоны для путей Ж/Д станции в img/world, 2 точки на пиксель мира: крытые, полувагон с углём, платформы пустые и с грузом (цистерна d_cistern нарисована раньше).
# Рисуются формулами в 8 раз крупнее и уменьшаются; БТР и брёвна — готовые картинки из img/world на нарисованной раме.
# Длина 7 клеток (8,75 м), колёса стоят на нижней кромке картинки. Запуск: python3 tools/draw_wagons.py
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'world')
K, W = 8, 224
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
    def __init__(s, h, seed):
        global H, X, Y
        H = h; Y, X = (np.mgrid[0:H * K, 0:W * K] + .5) / K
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
        s.put(box(70, b - 16, 154, b - 8), .5, DARK, 2)        # тормозной бак и тяги под рамой
        s.put(box(84, b - 15, 112, b - 7), 1.25 - (Y - b + 15) / 9, IRON, .62); s.put(seg(116, b - 10, 150, b - 10, .7), 1, STEEL, .6, .5)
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
            m = Image.new('L', (W, H)); ImageDraw.Draw(m).text((x, y), t, 255, ImageFont.load_default(size)); k = (np.asarray(m) / 255. * .75)[..., None]; rgb = rgb * (1 - k) + WHITE * k
        return Image.fromarray(np.dstack([rgb.clip(0, 255), on * 255]).astype('uint8'), 'RGBA')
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
