# Вентиль водовода для задания «Живая вода»: img/world/q_valve.png (закрыт) и q_valve_on.png (открыт), 2 точки на пиксель мира.
# Рисуется формулами в 8 раз крупнее и уменьшается, поэтому свет, ржавчина и контур такие же, как у предметов с листов Gemini.
# Запуск: python3 tools/draw_valve.py
import os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'world')
W, H, K = 62, 46, 8
Y, X = (np.mgrid[0:H * K, 0:W * K] + .5) / K
LINE = np.array([15, 16, 19.])
STEEL, IRON, RED, RUST = (np.array(c, float) for c in ((142, 148, 148), (104, 112, 112), (172, 48, 38), (138, 76, 44)))

def noise(step, seed):                                         # плавный шум 0..1
    r = np.random.default_rng(seed).random((int(H / step) + 3, int(W / step) + 3)); y, x = Y / step, X / step
    j, i = y.astype(int), x.astype(int); v, u = y - j, x - i; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (r[j, i] * (1 - u) + r[j, i + 1] * u) * (1 - v) + (r[j + 1, i] * (1 - u) + r[j + 1, i + 1] * u) * v
SPOT = noise(5, 4) * .6 + noise(2, 9) * .4
GRAIN = np.kron(np.random.default_rng(1).random((H, W)), np.ones((K, K))) - .5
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
    s = Art()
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
valve('q_valve', False); valve('q_valve_on', True)
