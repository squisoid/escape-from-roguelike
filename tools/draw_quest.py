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
for f, n in ((valve, 'q_valve'), (panel, 'q_panel'), (server, 'q_server')): f(n, False); f(n + '_on', True)
