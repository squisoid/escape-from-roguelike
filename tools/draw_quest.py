# Предметы заданий в img/world, 2 точки на пиксель мира: вентиль водовода («Живая вода»), щиток и сервер («Скрытая камера»). С _on — после дела.
# Рисуются формулами в 8 раз крупнее и уменьшаются, поэтому свет, ржавчина и контур такие же, как у предметов с листов Gemini.
# Запуск: python3 tools/draw_quest.py
import os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'world')
K = 8
LINE = np.array([15, 16, 19.])
STEEL, IRON, RED, RUST = (np.array(c, float) for c in ((142, 148, 148), (104, 112, 112), (172, 48, 38), (138, 76, 44)))

def noise(step, seed):                                         # плавный шум 0..1
    r = np.random.default_rng(seed).random((int(H / step) + 3, int(W / step) + 3)); y, x = Y / step, X / step
    j, i = y.astype(int), x.astype(int); v, u = y - j, x - i; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (r[j, i] * (1 - u) + r[j, i + 1] * u) * (1 - v) + (r[j + 1, i] * (1 - u) + r[j + 1, i + 1] * u) * v
def size(w, h):                                                # размер картинки в точках; X, Y — координаты в ней
    global W, H, X, Y, SPOT, GRAIN
    W, H = w, h; Y, X = (np.mgrid[0:H * K, 0:W * K] + .5) / K
    SPOT = noise(5, 4) * .6 + noise(2, 9) * .4; GRAIN = np.kron(np.random.default_rng(1).random((H, W)), np.ones((K, K))) - .5
def tube(t): return .5 + .75 * np.clip(1 - np.abs(t + .42) / .95, 0, 1) - .28 * np.clip(t - .35, 0, 1)   # t: -1 — освещённый край трубы, 1 — теневой

class Art:
    def __init__(s): s.rgb = np.zeros((H * K, W * K, 3)); s.a = np.zeros((H * K, W * K), bool)
    def put(s, d, light, col, rust=.62, line=.9):              # d — расстояние до края в точках, внутри меньше нуля
        s.rgb[d < line] = LINE; s.a |= d < line
        c = col * np.broadcast_to(light, d.shape)[..., None]; k = np.clip((SPOT - rust) / .06, 0, 1)[..., None] * .85
        c = c * (1 - k) + RUST * np.broadcast_to(light, d.shape)[..., None] * k + GRAIN[..., None] * 12
        s.rgb[d < 0] = c[d < 0]
    def save(s, name):
        n = lambda a: a.reshape(H, K, W, K, -1).mean((1, 3)); al = n(s.a.astype(float))[..., 0]; on = al > .5
        rgb = n(s.rgb * s.a[..., None]) / np.maximum(al, .01)[..., None]
        p = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), 'edge'); rgb = rgb + (rgb - (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:]) / 4) * .45
        q = np.pad(on, 1); edge = on & ~(q[:-2, 1:-1] & q[2:, 1:-1] & q[1:-1, :-2] & q[1:-1, 2:]); rgb[edge] = LINE
        Image.fromarray(np.dstack([rgb.clip(0, 255), on * 255]).astype('uint8'), 'RGBA').save(os.path.join(OUT, name + '.png')); print(name, (W, H))

def box(x0, y0, x1, y1): return np.maximum(np.maximum(x0 - X, X - x1), np.maximum(y0 - Y, Y - y1))
CX, PY, R = 31, 33, 5.2                                        # ось вентиля, ось трубы, радиус трубы

def valve(name, on):
    size(62, 46); s = Art()
    for side in (-1, 1):                                       # труба выходит из земли и поворачивает к вентилю
        ex = CX + side * 17; vx = ex + side * 6                # центр поворота и ось стояка
        s.put(box(vx - R, PY + 5, vx + R, 43), tube((X - vx) / R), STEEL)
        q = np.hypot(X - ex, Y - (PY + 6)); el = np.where((side * (X - ex) >= 0) & (Y <= PY + 6), np.abs(q - 6) - R, 9)
        s.put(el, tube(np.where(side > 0, -(q - 6) / R * np.where(X > ex + 5, -.6, 1), -(q - 6) / R)), STEEL)
        s.put(box(vx - 6.6, 41, vx + 6.6, 44.4), tube((X - vx) / 7) * .95, IRON)
    s.put(box(CX - 17, PY - R, CX + 17, PY + R), tube((Y - PY) / R), STEEL)
    s.put(np.maximum(np.hypot((X - CX) / 1.15, Y - PY) - 8, np.abs(X - CX) - 8), tube((Y - PY) / 8 * .8 + (X - CX) / 26), IRON, .66)
    for x in (CX - 11, CX + 11):                               # фланцы с болтами
        s.put(box(x - 2, PY - 7.4, x + 2, PY + 7.4), tube((Y - PY) / 7.4), IRON, .58)
        for y in (PY - 5, PY, PY + 5): s.put(np.hypot(X - x, Y - y) - .9, 1.25, STEEL, 2, .4)
    s.put(box(CX - 3.4, 15, CX + 3.4, PY - 5), tube((X - CX) / 3.4), IRON, .6)
    # маховик: спицы, обод, ступица
    wy = 14.5; r = np.hypot(X - CX, Y - wy); lit = 1.02 - (Y - wy) / 46 - (X - CX) / 70
    for k in range(4):
        a = np.pi / 2 * k + (np.pi / 4 if on else 0); u = (X - CX) * np.cos(a) + (Y - wy) * np.sin(a); v = -(X - CX) * np.sin(a) + (Y - wy) * np.cos(a)
        s.put(np.maximum(np.abs(v) - 1.15, np.maximum(-u, u - 11)), lit * .92, RED, .7, .8)
    s.put(np.abs(r - 11) - 1.75, lit * (1 + .32 * np.clip(-(r - 11) * np.where(Y < wy, -1, 1) / 1.75, -1, 1)), RED, .7)
    s.put(r - 3, lit * (1.1 - (r / 3) * .15), RED, 2); s.put(np.hypot(X - CX, Y - wy) - 1.2, 1.2, STEEL, 2, .5)
    if on:                                                     # пошла вода: капает с фланцев
        for x, y in ((CX - 11, 42), (CX + 11, 43.5), (CX + 10, 41.4)): s.put(np.hypot((X - x) * 1.2, Y - y) - 1.3, 1.1, np.array([120, 178, 205.]), 2, .5)
    s.save(name)

GREEN, DARK, BLACK, YELLOW = (np.array(c, float) for c in ((112, 128, 116), (34, 38, 42), (58, 63, 71), (214, 164, 52)))
def lamp(s, x, y, col, r=1.3): s.put(np.hypot(X - x, Y - y) - r, 1.15, np.array(col, float), 2, .7)
# короб: лицо x0..x1, y0..y1, сверху и справа видны грани глубиной d
def case(s, x0, y0, x1, y1, d, col, rust):
    up = np.maximum(np.maximum(y0 - d * .8 - Y, Y - y0), np.maximum(x0 + (y0 - Y) * 1.25 - X, X - x1 - (y0 - Y) * 1.25)); s.put(up, 1.32, col, rust)
    q = (X - x1) * .8; s.put(np.maximum(np.maximum(x1 - X, X - x1 - d), np.maximum(y0 - q - Y, Y - y1 + q)), .6, col, rust)
    s.put(box(x0, y0, x1, y1), 1.04 - (Y - y0) / (y1 - y0) * .22, col, rust); s.put(box(x0 + .8, y0 + .6, x1 - .8, y0 + 1.6), 1.35, col, 2, -.1)

def panel(name, on):                                           # щиток: дверца распахнута влево, внутри автоматы и рубильник
    size(44, 50); s = Art(); x0, x1 = 13, 37
    for x in (x0 + 2, x1 - 5): s.put(box(x, 42, x + 3.4, 48), .8, IRON, .5)
    s.put(box(22, 1, 25, 9), tube((X - 23.5) / 1.5), STEEL, .7)                                      # ввод кабеля сверху
    case(s, x0, 9, x1, 44, 5, GREEN, .64)
    s.put(box(x0 + 2.4, 12, x1 - 2.4, 41), .8 - (X - x0) / 70, DARK, 2)
    for k, y in enumerate((16, 23)):                           # два ряда автоматов
        s.put(box(17, y, 33, y + 4.4), .95, np.array([150, 152, 144.]), 2, .5)
        for i in range(4): x = 18.2 + i * 3.8; s.put(box(x, y + (.7 if on else 2.3), x + 2, y + (2.2 if on else 3.8)), 1, DARK, 2, .1)
    s.put(box(17, 31, 27, 38.6), .9, IRON, .6, .6); h = -1 if on else 1; s.put(box(20.6, min(34.8, 34.8 + h * 4.4), 23.4, max(34.8, 34.8 + h * 4.4)), 1.1, RED, 2, .7)   # рубильник
    lamp(s, 30.6, 33, (96, 235, 110) if on else (52, 70, 54), 1.7); lamp(s, 30.6, 37.6, (92, 40, 34) if on else (236, 74, 52), 1.2)
    sk = (13 - X) * .32; s.put(np.maximum(np.maximum(3 - X, X - 12.4), np.maximum(10 - sk * .4 - Y, Y - 43 - sk)), .9 + (X - 3) / 60, GREEN, .64)   # дверца
    ty = Y - 20 - sk * .3; s.put(np.maximum(ty - 5, np.abs(X - 7.6) * 1.75 - ty) - .2, 1.05, YELLOW, 2, .6)
    s.put(np.maximum(np.abs(X - 7.6 + (ty - 2.6) * .25) - .55, np.abs(ty - 2.8) - 1.5), 1, LINE, 2, 0); s.put(box(4.4, 29, 5.6, 33), 1.1, STEEL, 2, .5)
    s.save(name)

def server(name, on):                                          # серверная стойка: блоки с дисками, лампочки, вентиляция, экран
    size(42, 58); s = Art(); x0, x1, r = 3, 32, np.random.default_rng(7)
    for x in (x0 + 2, x1 - 6): s.put(box(x, 53, x + 4, 56), .8, DARK, 2)
    case(s, x0, 9, x1, 54, 6, BLACK, 2)
    for y in range(16, 50, 5): s.put(box(x1 + 1.6, y - 2.6, x1 + 4.6, y - 1.6), .5, DARK, 2, 0)       # щели на боку
    s.put(box(x0 + 2.4, 12, x1 - 2.4, 51.4), .75, DARK, 2)
    for i in range(6):
        y = 13 + i * 6.4; s.put(box(6.2, y, 28.8, y + 5), 1.12 - (Y - y) / 14, np.array([84, 91, 100.]), 2, .6)
        if i == 1:                                             # экран
            s.put(box(8, y + .9, 21, y + 4.1), 1, np.array([24, 74, 92.] if on else [24, 30, 32.]), 2, .3)
            if on: s.put(box(9.2, y + 2, 9.2 + 8, y + 3), 1, np.array([140, 232, 255.]), 2, 0)
        elif i % 2: [s.put(box(x, y + 1.1, x + 1.1, y + 3.9), .7, DARK, 2, 0) for x in np.arange(8, 21, 2.1)]   # решётка
        else: [s.put(box(x, y + .9, x + 3.4, y + 4.1), 1.15 - (Y - y) / 16, np.array([118, 125, 132.]), 2, .4) for x in (8, 12.4, 16.8)]   # диски
        for k, x in enumerate((24, 26.8)):
            c = ((84, 214, 255), (98, 232, 118))[(i + k) % 2] if on else ((206, 116, 48), (58, 62, 60))[int(k > 0 or i % 3 == 2)]; s.put(np.hypot(X - x, Y - y - 2.5) - .95, 1.1, np.array(c, float), 2, .2)
    s.save(name)

WOOD, OLIVE, WHITE, SOIL, CORD = (np.array(c, float) for c in ((122, 88, 58), (92, 104, 68), (206, 202, 188), (74, 60, 46), (24, 25, 28)))
def seg(x0, y0, x1, y1, r):                                    # брусок со скруглёнными концами
    dx, dy = x1 - x0, y1 - y0; t = np.clip(((X - x0) * dx + (Y - y0) * dy) / (dx * dx + dy * dy), 0, 1); return np.hypot(X - x0 - t * dx, Y - y0 - t * dy) - r
def rod(s, x0, y0, x1, y1, r=.8, col=STEEL, rust=.75, line=.7, k=1.0): s.put(seg(x0, y0, x1, y1, r), k * (1.12 - (X - min(x0, x1)) / 260), col, rust, line)
def wood(s, x0, y0, x1, y1, k=1.0, across=False):              # доска: волокна вдоль
    u = X if across else Y; f = np.kron(np.random.default_rng(int(x0 * 7 + y0 * 3) % 999).random((H, 1) if not across else (1, W)), np.ones((K, W * K) if not across else (H * K, K)))
    s.put(box(x0, y0, x1, y1), k * (.86 + f * .26), WOOD, 2)
def plank(s, x0, y0, x1, y1, r, k=1.0): s.put(seg(x0, y0, x1, y1, r), k * (1 + .25 * np.sin((X + Y * 3) * .9) * .5), WOOD, 2)
def led(s, x, y, col): s.put(np.hypot(X - x, Y - y) - 1, 1.1, np.array(col, float), 2, .3)

def radio(name, gen, on):                                      # радиостанция: кунг с аппаратурой, решётчатая мачта 8 м, рядом генератор
    size(100, 206); s = Art(); mx, top, w = 22, 12, 4.6
    for x, y in ((3, 196), (60, 150)): rod(s, mx, 60, x, y, .35, IRON, 2, .35)                         # растяжки
    for y in range(top + 10, 150, 9): z = 1 if (y // 9) % 2 else -1; rod(s, mx - w * z, y, mx + w * z, y + 9, .55, IRON, .7, .5); rod(s, mx - w, y, mx + w, y, .5, IRON, .7, .5)
    for x in (mx - w, mx + w): s.put(box(x - 1, top + 8, x + 1, 160), 1.2 - (x > mx) * .3, STEEL, .66, .7)
    rod(s, mx, 3, mx, top + 9, .9)
    for y, a in ((top + 2, 15), (top + 12, 19), (top + 22, 13)): rod(s, mx - a, y, mx + a, y, .8); [rod(s, mx + q, y - 3, mx + q, y + 3, .6) for q in (-a, a)]
    s.put(np.hypot(X - mx - 9, (Y - 62) * .9) - 8, 1.1 - np.hypot(X - mx - 6, Y - 59) / 26, WHITE, .7); s.put(np.hypot(X - mx - 9, Y - 62) - 1.3, 1, IRON, 2, .5)   # тарелка
    lamp(s, mx, 3, (255, 92, 62) if on else (108, 44, 36), 1.8)
    x0, x1, y0, y1 = 4, 60, 158, 200
    for x in (x0 + 4, x1 - 9): s.put(box(x, 199, x + 6, 204), .8, DARK, 2)
    case(s, x0, y0, x1, y1, 8, OLIVE, .7)
    for x in (22, 41): s.put(box(x - .3, y0 + 2, x + .3, y1 - 1), .55, OLIVE, 2, 0)
    s.put(box(44, y0 + 5, 57, y1 - 1), .92, OLIVE, .72, .6); s.put(box(47, y0 + 9, 54, y0 + 15), .9, np.array([190, 214, 160.] if on else [44, 52, 54.]), 2, .6); s.put(box(45.6, 182, 47.4, 186), 1.1, STEEL, 2, .5)   # дверь
    s.put(box(8, y0 + 6, 39, 182), .8, DARK, 2)                # окно с аппаратурой
    s.put(box(10, y0 + 8, 23, y0 + 17), 1, np.array([40, 92, 58.] if on else [26, 34, 32.]), 2, .4)
    if on: [s.put(seg(11.5 + i * 2.2, y0 + 12.5 + q, 13.7 + i * 2.2, y0 + 12.5 + z, .4), 1.1, np.array([130, 246, 150.]), 2, 0) for i, (q, z) in enumerate(((0, -2.6), (-2.6, 2.4), (2.4, -1), (-1, 1.4), (1.4, 0)))]
    for i in range(3):
        for j in range(2): led(s, 27.5 + i * 4, y0 + 9.6 + j * 4, ((98, 232, 118), (240, 180, 70))[(i + j) % 2] if on else (70, 74, 70))
    for i in range(4): s.put(np.hypot(X - 12 - i * 6.8, Y - 179) - 1.5, 1.2, STEEL, 2, .4)
    for y in (187, 190, 193): s.put(box(9, y, 26, y + 1.2), .5, OLIVE, 2, 0)
    if gen:                                                    # бензогенератор на раме
        for x0_, y0_, x1_, y1_ in ((70, 203, 97, 203), (70, 182, 97, 182), (70, 182, 70, 203), (97, 182, 97, 203)): rod(s, x0_, y0_, x1_, y1_, .9, IRON, 2)
        s.put(box(72, 184, 95, 189.4), 1.2 - (Y - 184) / 14, RED, .72); s.put(box(82, 182.6, 85, 184), 1.1, DARK, 2, .5)
        s.put(box(72.6, 191, 83, 201), tube((Y - 196) / 6), IRON, .66); [s.put(box(74 + i * 2.2, 192.4, 75 + i * 2.2, 199.6), .5, IRON, 2, 0) for i in range(4)]
        s.put(box(85, 191, 95, 201), 1, YELLOW * .8, .72); s.put(np.hypot(X - 88.4, Y - 196) - 1.9, 1, DARK, 2, .4); led(s, 92.6, 194, (98, 232, 118) if on else (214, 60, 44)); rod(s, 85, 200, 66, 203, .7, CORD, 2, .3)
    else: rod(s, 64, 200, 72, 203, .7, CORD, 2, .3); s.put(box(72, 200.6, 76.6, 204.6), 1.1, RED, 2, .6); [rod(s, 77, y, 78.6, y, .4, STEEL, 2, .3) for y in (201.6, 203.6)]
    s.save(name)

def antenna(name, on):                                         # антенна Киры: ящик со сложенными штангами, потом мачта 4,5 м с растяжками
    if not on:
        size(38, 30); s = Art()
        for i, (x, h) in enumerate(((9, 5), (14, 2), (19, 7), (24, 4))): rod(s, x, 20, x + 3 + i, h, .9)
        case(s, 3, 16, 30, 27, 5, OLIVE, .74); [s.put(box(x, 15.4, x + 2.6, 20), 1.1, STEEL, .7, .5) for x in (8, 22)]; s.put(box(13.4, 20.6, 20, 24), 1, WHITE * .85, 2, .3); s.save(name); return
    size(56, 118); s = Art(); c = 28
    for x in (6, 50): rod(s, c, 40, x, 113, .35, IRON, 2, .35); s.put(box(x - 1.2, 111, x + 1.2, 115.4), 1, WOOD, 2, .6)
    for x in (16, 40): rod(s, c, 84, x, 114, 1.05, IRON, .7)
    s.put(box(c - 1.5, 6, c + 1.5, 114), tube((X - c) / 1.5) * 1.05, STEEL, .72); s.put(box(c - 2.4, 58, c + 2.4, 61), tube((X - c) / 2.4), IRON, .5, .6)
    for y, a in ((10, 15), (19, 19), (28, 23)): rod(s, c - a, y, c + a, y, 1.2)
    s.put(box(c + 1, 86, c + 9, 97), 1, OLIVE, .76); led(s, c + 5, 89.6, (98, 232, 118)); s.put(box(c + 3, 92, c + 7, 93), .5, OLIVE, 2, 0); rod(s, c + 2, 86, c + 2, 30, .4, CORD, 2, .2)
    lamp(s, c, 5, (255, 92, 62), 1.6); s.save(name)

def tap(name, on):                                             # столб связи с распределительной коробкой на высоте груди
    size(54, 154); s = Art(); c = 27
    grain = np.kron(np.random.default_rng(5).random((1, W)), np.ones((H * K, K))) * .3 + .84
    s.put(box(c - 3.2, 3, c + 3.2, 151), tube((X - c) / 3.2) * grain, WOOD, 2)
    for y in (40, 71, 139): s.put(box(c - 1.4, y, c + .2, y + 9), .55, WOOD, 2, 0)
    for y in (12, 25):
        for q in (-1, 1): rod(s, c + q * 3, y + 9, c + q * 13, y + 2, .7, IRON, .55, .6)
        wood(s, c - 23, y, c + 23, y + 4, 1.05)
        for x in (-20, -11, 11, 20): s.put(box(c + x - .6, y - 3, c + x + .6, y + 1), .9, IRON, 2, .5); s.put(np.maximum(np.abs(X - c - x) - 1.9 + (Y < y - 5) * .7, np.abs(Y - y + 4.4) - 2.3), 1.1 - (X - c - x) / 12, np.array([178, 200, 200.]), 2, .7)
    rod(s, c + 3.4, 27, c + 3.4, 106, .5, CORD, 2, .2)
    s.put(box(c - 8, 104, c + 8, 126), 1.08 - (Y - 104) / 90, np.array([128, 138, 138.]), .66); s.put(box(c - 6, 107, c + 6, 123), .8, DARK, 2, .3)
    for i, y in enumerate((109, 113, 117)): s.put(box(c - 4.8, y, c + 4.8, y + 1.8), 1, np.array([[190, 150, 70], [150, 70, 56], [84, 120, 150]][i], float), 2, .2)
    if on: s.put(box(c - 3.6, 117.4, c + 4.8, 124.6), 1.1, BLACK * 1.2, 2, .7); led(s, c + 2.6, 121, (122, 226, 255)); rod(s, c - 2, 117, c - 5, 109, .5, STEEL, 2, .4)
    for x in (c + 9.5,): s.put(np.maximum(np.maximum(x - X, X - x - 4), np.maximum(103 + (X - x) * .5 - Y, Y - 127 - (X - x) * .5)), .85, np.array([128, 138, 138.]), .6)   # открытая дверца
    s.save(name)

def jammer(name, on):                                          # глушилка: армейский ящик на ножках, три штыря
    size(38, 50); s = Art()
    for x in (8, 16, 24): rod(s, x, 26, x, 6, .9, BLACK, 2); s.put(box(x - 1.5, 19, x + 1.5, 24), tube((X - x) / 1.5), IRON, 2, .6); lamp(s, x, 4.4, (72, 76, 78) if on else (255, 104, 66), 1.4)
    for x in (6, 24): s.put(box(x, 44, x + 4, 48), .7, DARK, 2)
    case(s, 3, 26, 30, 45, 5, OLIVE, .72)
    s.put(box(6, 29, 17, 36), .9, np.array([26, 32, 26.] if on else [66, 34, 18.]), 2, .6)
    if not on: [s.put(box(7.2 + i * 2, 35 - h, 8.4 + i * 2, 35.2), 1, np.array([255, 150, 74.]), 2, 0) for i, h in enumerate((2, 4.6, 3, 5, 2.4))]
    s.put(box(19.4, 29, 27.6, 36), .85, IRON, 2, .4); a = 3 if on else -3; rod(s, 23.5, 33, 23.5 + a * .8, 30.6, .8, RED, 2, .5); led(s, 26.2, 34.6, (60, 64, 60) if on else (255, 92, 62))
    for y in (39.4, 41.8): s.put(box(6, y, 27.4, y + 1), .5, OLIVE, 2, 0)
    s.save(name)

def beacon(name, on):                                          # навигационный огонь на причале, 2,2 м
    size(24, 58); s = Art(); c = 12
    s.put(box(2.4, 51.4, 21.6, 56), 1.1 - (Y - 51) / 12, IRON, .5); [s.put(np.hypot(X - x, Y - 53.6) - .8, 1.2, STEEL, 2, .3) for x in (5, 19)]
    for y0, y1, col in ((18, 26, RED), (26, 34, WHITE), (34, 42, RED), (42, 51, WHITE)): s.put(box(c - 6, y0, c + 6, y1), tube((X - c) / 6), col, .68, .5)
    s.put(box(c - 7.6, 16, c + 7.6, 18.6), tube((X - c) / 7.6), IRON, .6)
    s.put(box(c - 5, 6.4, c + 5, 16), tube((X - c) / 5) * (1.1 if on else .9) + (.25 if on else 0), np.array([190, 240, 252.] if on else [70, 88, 94.]), 2)
    if on: s.put(np.hypot((X - c) * 1.4, Y - 11.4) - 3, 1.2, np.array([250, 255, 255.]), 2, 0)
    for x in (c - 5, c, c + 5): s.put(box(x - .45, 6, x + .45, 16), .9, IRON, 2, .2)
    s.put(np.maximum(box(c - 7, 2, c + 7, 6.6), np.abs(X - c) * .8 - (Y - 1)), tube((X - c) / 7), RED, .62); s.save(name)

def fire(name, on):                                            # сигнальный костёр: поленья шалашом в камнях
    size(40, 40); s = Art(); g = 33
    for i, (x, y) in enumerate(((8, 31), (14, 29), (26, 29), (32, 31))): s.put(np.hypot((X - x) / 1.25, Y - y) - 2.8, 1.1 - (Y - y) / 8 - i * .04, np.array([112, 112, 108.]), 2)
    s.put(np.hypot((X - 20) / 2.6, Y - g) - 4.4, .8, np.array([70, 44, 30.] if on else [40, 36, 33.]), 2, .3)
    if on: s.put(np.hypot((X - 20) / 1.1, Y - 27) - 7, 1, np.array([214, 82, 34.]), 2, 0)
    for x0, x1, y in ((8, 24, 19), (32, 16, 19), (13, 22, 16), (27, 19, 16)): plank(s, x0, g + 1, x1, y + 2, 1.9, .8 if on else 1.05); s.put(np.hypot(X - x1, Y - y - 2) - 1.2, 1.3, WOOD, 2, .1)
    if on:
        n = noise(4, 11) * 5 + np.sin(Y * .9) * .8
        for col, r, h in (((226, 88, 36), 8.4, 29), ((255, 158, 62), 5.8, 22), ((255, 226, 118), 3.2, 14)): t = np.clip((g - Y) / h, 0, 1); s.put(np.where((Y < g) & (Y > g - h), np.abs(X - 20 - (n - 2.5) * t) - r * np.sqrt(np.clip(1 - t, 0, 1)) * (.72 + t * .55), 9), 1.05, np.array(col, float), 2, .5 if r > 8 else 0)
        for x0, x1 in ((9, 17), (31, 23)): plank(s, x0, g + 1, x1, 25, 1.7, .55)
    for i, (x, y) in enumerate(((6, 35), (12.5, 36.6), (20, 37), (27.5, 36.6), (34, 35))): s.put(np.hypot((X - x) / 1.3, Y - y) - 2.6, 1.15 - (Y - y) / 7 - i * .04, np.array([124, 124, 118.]), 2)
    s.save(name)

def lantern(name):                                             # место встречи: керосиновый фонарь на ящике
    size(36, 44); s = Art(); c = 14.5
    up = np.maximum(np.maximum(20 - Y, Y - 25), np.maximum(3 + (25 - Y) - X, X - 27 - (25 - Y))); s.put(up, 1.25, WOOD, 2)
    s.put(np.maximum(np.maximum(27 - X, X - 32), np.maximum(25 - (X - 27) - Y, Y - 42 + (X - 27))), .6, WOOD, 2)
    for i in range(3): wood(s, 3, 25 + i * 5.7, 27, 30.6 + i * 5.7, 1.02 - i * .06)
    for x in (4, 23): wood(s, x, 25, x + 3.4, 42, 1.12, True); [s.put(np.hypot(X - x - 1.7, Y - y) - .5, 1, DARK, 2, 0) for y in (27.6, 39.4)]
    s.put(np.abs(np.hypot(X - c, (Y - 7) * .95) - 5) - .4 + (Y > 8) * 9, 1, STEEL, 2, .5); s.put(box(c - 4.4, 20, c + 4.4, 23), tube((X - c) / 4.4), IRON, .6)
    s.put(np.maximum(np.abs(X - c) - 3.6 - np.sin((Y - 10) / 10 * np.pi) * .9, np.maximum(9.6 - Y, Y - 20)), 1.05, np.array([255, 206, 110.]), 2); s.put(np.hypot((X - c) * 1.5, Y - 15.4) - 3, 1.1, np.array([255, 246, 206.]), 2, 0)
    for x in (c - 4, c + 4): s.put(box(x - .4, 9, x + .4, 20), .9, IRON, 2, .3)
    s.put(np.maximum(box(c - 4.6, 5.6, c + 4.6, 9.6), np.abs(X - c) * .7 - (Y - 5)), tube((X - c) / 4.6), IRON, .6); s.save(name)

def charge(name):                                              # связка шашек с фитилём, чуть крупнее настоящей
    size(26, 18); s = Art()
    for y in (12.6, 8.4): s.put(np.maximum(np.abs(X - 10.6) - 8.6, np.abs(Y - y) - 2.1), tube((Y - y) / 2.1), RED, 2); s.put(np.maximum(np.abs(X - 18.6) - .6, np.abs(Y - y) - 1.6), 1.1, np.array([200, 170, 124.]), 2, 0)
    for x in (6, 14): s.put(box(x - 1, 5.6, x + 1, 15.2), .9, CORD * 1.6, 2, .3)
    rod(s, 19, 8.4, 22.4, 5, .5, np.array([206, 192, 156.]), 2, .4); lamp(s, 22.8, 4, (255, 214, 96), 1.5); s.save(name)

def crater(name):                                              # взорванный путь: воронка, рваные рельсы, щепки шпал. Рельсы — на тех же рядах, что у railsHD
    size(74, 38); s = Art(); c = 37; r = np.hypot((X - c) / 1.75, Y - 21) + (noise(5, 21) - .5) * 6
    s.put(r - 15.4, .95 + (21 - Y) / 60, SOIL * 1.15, 2, 0); s.put(r - 12, .75 - (Y < 19) * .2, SOIL * .8, 2, 0); s.put(r - 8.4, .8, np.array([26, 23, 20.]), 2, 0)
    for x0, y0, x1, y1 in ((12, 6, 17, 15), (60, 5, 55, 13), (22, 34, 30, 30), (52, 35, 46, 29), (30, 5, 34, 10)): plank(s, x0, y0, x1, y1, 1.5, .62)
    for y, L, R in ((16, (17, 23, 8), (55, 50, 11)), (31, (15, 21, 35), (58, 51, 24))):
        for x0, (a, b, yb) in ((-1, L), (75, R)): rod(s, x0, y, a, y, 1.5, STEEL * .8, .5, .8); rod(s, a, y, b, yb, 1.4, STEEL * .85, .5, .8); rod(s, x0, y - .8, a, y - .8, .35, WHITE, 2, 0)
    for x, y in ((9, 23), (65, 22), (26, 12), (47, 35), (40, 4), (69, 33), (5, 9)): s.put(np.hypot((X - x) / 1.3, Y - y) - 1.3, 1, SOIL * 1.3, 2, .5)
    s.save(name)

if __name__ == '__main__':                                     # другие скрипты берут отсюда кисти
    for f, n in ((valve, 'q_valve'), (panel, 'q_panel'), (server, 'q_server'), (antenna, 'q_ant'), (tap, 'q_tap'), (jammer, 'q_jam'), (beacon, 'q_buoy'), (fire, 'q_fire')): f(n, False); f(n + '_on', True)
    radio('q_radio', 0, 0); radio('q_radio_gen', 1, 0); radio('q_radio_on', 1, 1); lantern('q_meet'); charge('q_charge'); crater('q_crater')
