# Предметы особых мест на картах рейда (SITES в src/sites.js): img/world/s_*.png, 2 точки на пиксель мира, 25,6 точки на метр.
# Кисти, свет и ржавчина общие с draw_quest.py. Нижний край картинки — земля. Запуск: python3 tools/draw_sites.py
import numpy as np
import draw_quest as D
from draw_quest import Art, box, seg, rod, wood, plank, case, tube, lamp, noise, STEEL, IRON, RED, DARK, WOOD, OLIVE, WHITE, YELLOW, GREEN, BLACK
def size(w, h):
    global X, Y, W, H
    D.size(w, h); X, Y, W, H = D.X, D.Y, w, h
C = lambda *c: np.array(c, float)
def ell(x, y, rx, ry): return (np.hypot((X - x) / rx, (Y - y) / ry) - 1) * min(rx, ry)
def poly(*P):                                                  # выпуклый многоугольник, вершины по часовой стрелке
    d = np.full(X.shape, -1e9)
    for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1]): n = np.hypot(x1 - x0, y1 - y0); d = np.maximum(d, ((x1 - x0) * -(Y - y0) + (y1 - y0) * (X - x0)) / n)
    return d

def tank(name, col, band):                                     # топливный бак: 5 м в поперечнике, 4,5 м высотой
    size(132, 146); s = Art(); c, r, t, b = 66, 63, 34, 120
    side = np.maximum(np.abs(X - c) - r, np.maximum(t - Y, Y - b - 22 * np.sqrt(np.clip(1 - ((X - c) / r) ** 2, 0, 1))))
    light = tube((X - c) / r) * (1.02 - (Y - t) / 500); s.put(side, light, col, .7)
    curve = 22 * np.sqrt(np.clip(1 - ((X - c) / r) ** 2, 0, 1))
    for y in (55, 78, 101): s.put(np.maximum(np.abs(X - c) - r + .6, np.abs(Y - y - curve * .9) - .55), light * .6, col, 2, 0)   # сварные швы
    s.put(np.maximum(np.abs(X - c) - r + .6, np.abs(Y - 66 - curve * .9) - 4), light, band, .7, 0)
    s.put(ell(c, t, r, 22), 1.12 - (Y - t) / 90 - (X - c) / 420, col, .74); s.put(ell(c, t, r - 5, 18), 1.0 - (Y - t) / 120, col, .72, .4)
    s.put(ell(c + 14, t - 2, 9, 4), 1.2, IRON, .6); s.put(box(c - 26, t - 10, c - 20, t - 1), tube((X - c + 23) / 3), STEEL, .6)
    for a in np.linspace(0, 2 * np.pi, 15): x, y = c + (r - 2) * np.cos(a), t + 20 * np.sin(a); rod(s, x, y, x, y - 9, .5, IRON, 2, .4)
    s.put(np.abs(ell(c, t - 9, r - 2, 20)) - .7, 1.1, STEEL, .7, .4)                                 # перила
    for x in (92, 101): rod(s, x, t + 12, x, 136, .8, STEEL, .66, .6)
    for y in range(52, 136, 6): rod(s, 92, y, 101, y, .5, STEEL, 2, .4)
    s.put(box(14, 126, 30, 133), tube((Y - 129.5) / 3.5), IRON, .6); s.put(np.hypot(X - 14, Y - 129.5) - 5, 1.05, RED, .7); s.put(np.hypot(X - 14, Y - 129.5) - 2, 1, DARK, 2, .4); s.save(name)

def tent(name, col):                                           # двускатная туристская палатка
    size(68, 42); s = Art(); s.put(poly((14, 6), (46, 3), (64, 37), (34, 39)), .72 - (X - 40) / 300, col, 2)
    s.put(poly((14, 6), (35, 39), (2, 39)), 1.08 - (Y - 6) / 120, col, 2); s.put(poly((14, 13), (24, 39), (11, 39)), .8, DARK, 2, .5); s.put(poly((14, 13), (15.5, 13), (12, 39), (6, 39)), 1.25, col, 2, .3)
    s.put(seg(14, 5.4, 46, 2.6, .8), 1.4, col, 2, .5); rod(s, 14, 5, 14, 1, .6, STEEL, 2, .4)
    for x in (24, 34, 44, 54): s.put(seg(x - 6, 5 + (46 - x) * .02, x + 4, 38, .35), .55, col, 2, 0)
    for x in (2, 34, 65): s.put(box(x - .8, 36, x + .8, 41), 1, WOOD, 2, .4)
    s.save(name)

def mtent(name):                                               # армейская палатка: 5 м, вход посередине торца
    size(130, 80); s = Art(); c = OLIVE * .95
    s.put(poly((12, 10), (118, 10), (128, 44), (2, 44)), 1.12 - (Y - 10) / 90, c, 2); s.put(box(5, 44, 125, 76), .82 - (Y - 44) / 160, c, 2)
    for x in range(20, 120, 15): s.put(seg(x + (65 - x) * .06, 11, x, 44, .4), .7, c, 2, 0); s.put(box(x - .4, 45, x + .4, 75), .55, c, 2, 0)
    s.put(box(3, 42, 127, 46), 1.25, c, 2, .4); s.put(box(12, 7.6, 118, 11), 1.35, c, 2, .6)
    s.put(poly((56, 46), (74, 46), (77, 77), (53, 77)), .6, DARK, 2, .6); s.put(poly((51, 46), (58, 46), (55, 77), (47, 77)), 1.2, c, 2, .6); s.put(poly((72, 46), (79, 46), (83, 77), (75, 77)), 1.0, c, 2, .6)
    for x in (22, 95): s.put(box(x, 53, x + 13, 63), .7, DARK, 2, .6); s.put(box(x + 5.8, 53, x + 7, 63), 1, c, 2, 0); s.put(box(x, 57.6, x + 13, 58.6), 1, c, 2, 0)
    s.save(name)

def grave(name, k):                                            # могилы: деревянный крест, плита, памятник со звездой
    size(34, 40); s = Art(); earth = C(84, 70, 52)
    s.put(ell(17, 34, 15, 5), 1.05 - (Y - 34) / 20, earth, 2)
    if k == 0:
        wood(s, 15, 3, 19, 34, 1.05, True); wood(s, 7, 11, 27, 14.6, 1.1); wood(s, 11, 5.4, 23, 8, 1.1); s.put(seg(11, 24, 23, 20.6, 1.2), 1, WOOD, 2, .7)
    elif k == 1:
        s.put(np.maximum(box(7, 8, 25, 34), np.hypot(X - 16, (Y - 17) * 1.0) - 11.5 - (Y > 17) * 99), 1.1 - (X - 7) / 60, C(120, 122, 120), .75); s.put(box(24.5, 13, 27.5, 34), .6, C(120, 122, 120), 2, .5)
        s.put(ell(16, 17, 3.6, 4.4), 1.05, WHITE, 2, .5); [s.put(box(10, y, 22, y + .9), .5, STEEL, 2, 0) for y in (24.6, 27.4)]
    else:
        s.put(poly((13, 9), (20, 9), (24, 34), (9, 34)), 1.1 - (X - 9) / 40, C(98, 112, 128), .68); rod(s, 16.5, 8.6, 16.5, 5, .5)
        for a in range(5): q = -np.pi / 2 + a * 2 * np.pi / 5; s.put(seg(16.5, 4.6, 16.5 + 3.2 * np.cos(q), 4.6 + 3.2 * np.sin(q), .8), 1.15, RED, 2, .4)
        s.put(box(13, 18, 20, 23), 1, WHITE * .9, 2, .4)
    for x, c in ((8, (196, 72, 60)), (12, (220, 190, 90)), (24, (206, 120, 150))): s.put(np.hypot(X - x, Y - 35) - 1.4, 1.1, C(*c), 2, .4)
    s.save(name)

BLUE, YEL = C(66, 112, 158), C(206, 160, 60)
def swing(name):                                               # качели на две доски
    size(70, 60); s = Art()
    for x, q in ((9, -6), (61, 6)):
        for z in (q, -q): rod(s, x, 6, x + z, 57, 1.5, BLUE, .7)
    rod(s, 6, 6, 64, 6, 1.7, YEL, .72)
    for x, dy in ((24, 0), (46, 2)):
        for z in (-6, 6): rod(s, x + z, 7, x + z + dy, 43, .45, STEEL, 2, .4)
        s.put(box(x - 8 + dy, 42, x + 8 + dy, 45.4), 1.1, RED, .72)
    s.save(name)
def slide(name):                                               # горка
    size(80, 64); s = Art()
    for x in (14, 28): rod(s, x, 5, x, 60, 1.3, BLUE, .7)
    for y in range(26, 60, 6): rod(s, 14, y, 28, y, .8, STEEL, .7, .5)
    s.put(box(12, 19, 32, 23), 1.05, YEL, .7); rod(s, 14, 6, 28, 6, 1.1, BLUE, .7); rod(s, 14, 12, 28, 12, .8, BLUE, 2)
    m = C(168, 174, 176); s.put(poly((29, 18), (34, 16), (69, 50), (66, 58), (29, 26)), .95 - (Y - 18) / 200, m, .7); s.put(poly((64, 49), (78, 53), (78, 58), (64, 58)), 1.05, m, .7)
    s.put(seg(30, 15, 66, 49, 1.6), 1.1, RED, .72, .7); rod(s, 58, 54, 58, 61, 1.1, BLUE, .7); s.save(name)
def sandbox(name):                                             # песочница с грибком
    size(70, 60); s = Art(); sand = C(176, 150, 102)
    s.put(poly((12, 36), (58, 36), (67, 54), (3, 54)), 1.02 + (noise(6, 3) - .5) * .25, sand, 2); s.put(ell(20, 46, 9, 4), 1.18, sand, 2, 0)
    wood(s, 11, 34, 59, 37); plank(s, 11, 36, 3, 54, 1.6); plank(s, 59, 36, 67, 54, 1.6); wood(s, 2, 53, 68, 58, 1.15)
    s.put(box(33.4, 18, 37, 46), tube((X - 35) / 2), WHITE, 2); s.put(np.maximum(ell(35, 20, 22, 17), Y - 21), 1.15 - (X - 35) / 70 - (Y - 4) / 70, RED, 2)
    for x, y, r in ((24, 14, 2.4), (36, 9, 2.6), (47, 15, 2.2), (32, 17, 1.6)): s.put(ell(x, y, r, r * .8), 1.1, WHITE, 2, 0)
    s.put(box(48, 44, 53, 49), 1.1, BLUE, 2, .6); s.save(name)

def stall(name, a, goods):                                     # рыночный прилавок под полосатым навесом
    size(72, 66); s = Art()
    for x in (5, 65): rod(s, x, 12, x, 62, 1.2, STEEL, .7)
    s.put(box(6, 22, 66, 40), .55, C(70, 74, 70), 2, .4)
    wood(s, 4, 44, 68, 48, 1.15); [wood(s, 5 + i * 15.5, 48, 20 + i * 15.5, 63, .9 - i * .03, True) for i in range(4)]
    r = np.random.default_rng(5)
    for i in range(4):
        x = 6 + i * 15.5; s.put(box(x, 38, x + 13, 45), .95, WOOD * 1.1, 2, .6)
        for _ in range(9): u, v = x + 2 + r.random() * 9, 38 - r.random() * 2.6; s.put(np.hypot(X - u, Y - v) - 1.7, 1.15 - (Y - v) / 6, C(*goods[i % len(goods)]), 2, .5)
    for i in range(8):
        x0, x1 = 6 + i * 7.5, 13.5 + i * 7.5; y0, y1 = 1 + i * 8.75, 9.75 + i * 8.75; col = a if i % 2 == 0 else WHITE
        s.put(poly((x0, 3), (x1, 3), (y1, 19), (y0, 19)), 1.12 - (Y - 3) / 60, col, .78, .3); s.put(np.maximum(box(y0, 19, y1, 24), np.hypot(X - (y0 + y1) / 2, Y - 20) - 4.6), .85, col, 2, .4)
    s.save(name)

def pump(name):                                                # топливная колонка
    size(30, 50); s = Art(); s.put(box(2, 44, 28, 48), 1, C(130, 130, 126), .8); case(s, 5, 8, 21, 45, 4, C(190, 58, 44), .74)
    s.put(box(7, 11, 19, 20), 1, C(28, 36, 38), 2, .5); [s.put(box(8.6, y, 17.4, y + 2.4), 1, C(150, 200, 150), 2, 0) for y in (12.6, 16.4)]
    s.put(box(5, 24, 21, 30), 1.05, WHITE, .76, 0); s.put(box(6, 3, 24, 7), 1.1, WHITE, .8)
    s.put(np.maximum(np.abs(np.hypot((X - 24) * 1.6, Y - 32) - 7) - 1, 24 - X), .9, C(44, 46, 50), 2, .4); s.put(seg(24, 22, 26.6, 27, 1.4), 1, STEEL, 2, .6); s.save(name)
def canopy(name):                                              # навес заправки: 8 м, две опоры
    size(208, 128); s = Art()
    for x in (44, 164): s.put(box(x - 5, 40, x + 5, 124), tube((X - x) / 5), WHITE * .85, .7); s.put(box(x - 9, 118, x + 9, 126), 1, C(120, 120, 116), .8)
    s.put(poly((10, 3), (198, 3), (206, 26), (2, 26)), 1.0 - (Y - 3) / 110 + (noise(14, 4) - .5) * .2, C(118, 122, 124), .72)
    s.put(box(2, 26, 206, 42), 1.05 - (Y - 26) / 60, WHITE, .74); s.put(box(2, 36, 206, 41), 1, RED, .72, 0)
    r = {'А': (6, 9, 9, 15, 9, 9, 9), 'З': (14, 1, 1, 6, 1, 1, 14), 'С': (7, 8, 8, 8, 8, 8, 7)}
    for i, ch in enumerate('АЗС'):
        for j, row in enumerate(r[ch]):
            for k in range(4):
                if row >> (3 - k) & 1: q, z = 92 + i * 9 + k * 1.6, 27.4 + j * 1.15; s.put(box(q, z, q + 1.6, z + 1.15), 1, RED * .8, 2, 0)
    s.save(name)

def statue(name):                                              # солдат на постаменте, 4 м
    size(56, 112); s = Art(); g, b = C(128, 126, 120), C(92, 104, 92); c = 28
    s.put(box(3, 100, 53, 109), 1.05 - (Y - 100) / 40, g, .8); s.put(box(9, 60, 47, 101), 1.02 - (X - 9) / 110, g, .8); s.put(box(6, 55, 50, 61), 1.15, g, .8)
    s.put(box(16, 70, 40, 84), 1.05, C(150, 122, 66), .78); [s.put(box(19, y, 37, y + 1.2), .6, C(120, 92, 46), 2, 0) for y in (73, 76.4, 79.8)]
    for x in (-4, 4): s.put(seg(c + x, 38, c + x * 1.3, 53, 3), 1.05 - (X - c) / 30, b, .8)
    s.put(poly((c - 7, 20), (c + 7, 20), (c + 10, 44), (c - 10, 44)), 1.1 - (X - c) / 26, b, .8)      # шинель
    s.put(seg(c - 8, 22, c - 11, 36, 2.4), 1.15, b, 2); s.put(seg(c + 8, 22, c + 5, 32, 2.4), .85, b, 2)
    rod(s, c + 1, 34, c + 13, 6, 1.1, b * .8, 2); s.put(np.hypot(X - c, Y - 13) - 4.4, 1.1 - (X - c) / 16, b, 2); s.put(np.maximum(ell(c, 11.4, 6.4, 5.6), Y - 12), 1.15 - (X - c) / 20, b, 2)
    s.save(name)
def bench(name):                                               # скамейка 1,6 м
    size(44, 26); s = Art()
    for x in (6, 36): s.put(box(x, 4, x + 2.6, 24), .9, IRON, .7)
    for y in (3, 7.4): wood(s, 2, y, 42, y + 3.2, 1.05)
    wood(s, 1, 14, 43, 18, 1.2); s.save(name)

def heap(name, w, h, col, seed, big):                          # куча: уголь или песок
    size(w, h); s = Art(); n = noise(7, seed) * 7 + noise(3, seed + 1) * 3; u = (X - w / 2) / (w / 2 - 2)
    top = h - 3 - (h - 10) * np.clip(1 - np.abs(u) ** 1.7, 0, 1); d = np.maximum(top + (n - 5) * .7 - Y, np.maximum(Y - h + 2 - 0 * X, np.abs(u) * (w / 2) - w / 2 + 2))
    s.put(d, .95 - u * .28 - (Y - 8) / h * .2 + (noise(2.4, seed + 3) - .5) * (.9 if big else .22), col, 2)
    r = np.random.default_rng(seed)
    if big:
        for _ in range(46): x = (r.random() - .5) * 1.7; y = h - 4 - r.random() * (h - 14) * (1 - abs(x) ** 1.7 if abs(x) < 1 else 0) * .9; q = 1.3 + r.random() * 1.8; s.put(np.abs(X - w / 2 - x * w / 2.2) * .8 + np.abs(Y - y) - q, 1.35 - (Y - y) / 7, col, 2, .5)
    s.save(name)

def crane(name):                                               # портальный кран: 11 м до кабины, стрела вверх
    size(190, 300); s = Art(); y = YEL * .95
    for x0, x1 in ((22, 40), (128, 110)): s.put(seg(x0, 288, x1, 170, 4.4), 1 - (x0 > 60) * .22, y, .68)
    for x0, x1 in ((46, 54), (104, 96)): s.put(seg(x0, 268, x1, 170, 3), .62, y, .68)
    rod(s, 24, 262, 126, 262, 2, y * .9, .66); rod(s, 30, 262, 108, 176, 1.1, y * .8, .7); rod(s, 120, 262, 42, 176, 1.1, y * .8, .7)
    for x in (22, 128): s.put(box(x - 15, 284, x + 15, 290), .9, IRON, .6); [s.put(np.hypot(X - x - q, Y - 292.5) - 4, 1.05, STEEL, .6) for q in (-9, 0, 9)]
    s.put(box(30, 160, 120, 173), 1.1 - (Y - 160) / 40, y, .68); s.put(box(58, 148, 92, 160), tube((X - 75) / 17), IRON, .62)
    for a, b in (((78, 142), (176, 14)), ((92, 146), (180, 18))): rod(s, *a, *b, 1.9, y, .7)
    for i in range(10): p = lambda t, q: (78 + 98 * t + 14 * q * (1 - t * .7), 142 - 128 * t + 4 * q); rod(s, *p(i / 10, i % 2), *p((i + 1) / 10, (i + 1) % 2), .8, y * .85, 2, .5)
    case(s, 34, 108, 84, 148, 8, C(176, 178, 172), .66); s.put(box(60, 114, 81, 132), .9, C(66, 92, 104), 2, .7); s.put(box(70, 114, 71.4, 132), 1, WHITE, 2, 0); s.put(seg(62, 128, 68, 116, .7), 1.6, C(120, 150, 160), 2, 0)
    for q in (118, 124, 130, 136): s.put(box(38, q, 54, q + 1.6), .5, DARK, 2, 0)
    rod(s, 48, 108, 64, 74, 1.5, y, .7); rod(s, 78, 108, 64, 74, 1.5, y, .7); rod(s, 64, 74, 176, 14, .5, DARK, 2, .3); s.put(np.hypot(X - 178, Y - 15) - 4, 1, IRON, .6)
    rod(s, 180, 18, 180, 92, .5, DARK, 2, .3); s.put(box(175, 92, 185, 100), 1, RED, .7); s.put(np.abs(np.hypot(X - 180, Y - 105) - 4) - 1 + (X < 178) * (Y < 105) * 9, 1.1, STEEL, .7, .6)
    for i in range(9): rod(s, 122 - i * .3, 274 - i * 11, 131 - i * 1.4, 274 - i * 11, .5, STEEL, 2, .3)
    s.save(name)

def radar(name):                                               # РЛС: решётчатая антенна на прицепе-кунге
    size(118, 136); s = Art()
    for x in (24, 40, 88): s.put(np.hypot(X - x, Y - 124) - 9, 1 - (Y - 124) / 40, C(44, 46, 48), 2); s.put(np.hypot(X - x, Y - 124) - 4, 1.1, OLIVE, .7, .5)
    case(s, 8, 82, 100, 116, 8, OLIVE, .72); s.put(box(6, 113, 102, 119), .8, DARK, 2)
    s.put(box(70, 86, 84, 113), .9, OLIVE, 2, .6); s.put(box(73, 90, 81, 97), .9, DARK, 2, .5); s.put(box(14, 88, 34, 98), .9, DARK, 2, .5); [s.put(box(x - .5, 88, x + .5, 98), 1, OLIVE, 2, 0) for x in (20.6, 27.4)]
    for q in (102, 105.6, 109): s.put(box(14, q, 60, q + 1.2), .6, OLIVE, 2, 0)
    s.put(box(48, 58, 58, 77), tube((X - 53) / 5), IRON, .64); s.put(box(42, 72, 64, 78), 1.1, OLIVE, .7)
    e = ell(56, 34, 54, 28); s.put(e, .52, C(70, 78, 66), 2)
    for i in range(-8, 9): x = 56 + i * 6.4; h = 27 * np.sqrt(max(0, 1 - (i * 6.4 / 54) ** 2)); rod(s, x, 34 - h, x, 34 + h, .45, C(150, 158, 138), 2, .2)
    for i in range(-4, 5): h = 53 * np.sqrt(max(0, 1 - (i * 6 / 28) ** 2)); rod(s, 56 - h, 34 + i * 6, 56 + h, 34 + i * 6, .45, C(150, 158, 138), 2, .2)
    s.put(np.abs(e + 1.4) - 1.5, 1.15 - (Y - 34) / 90, OLIVE * 1.2, .74, .8); rod(s, 56, 58, 78, 46, 1.2, IRON, .7); s.put(box(74, 41, 84, 49), 1.1, WHITE, .72); s.save(name)

def flag(name):                                                # флагшток 6 м с выцветшим флагом
    size(52, 158); s = Art(); s.put(box(2, 148, 18, 155), 1, C(128, 128, 122), .8); s.put(box(8.6, 5, 11.4, 149), tube((X - 10) / 1.4), WHITE, .72); lamp(s, 10, 4, (214, 170, 80), 2)
    w = np.sin((X - 11) / 6) * 2.4; f = np.maximum(np.maximum(12 - X, X - 46 + (Y % 7) * .5), np.maximum(10 + w - Y, Y - 34 - w)); l = 1.05 + np.cos((X - 11) / 6) * .2
    s.put(f, l, C(150, 50, 42), 2); s.save(name)

def tractor(name):                                             # колёсный трактор с кабиной
    size(90, 68); s = Art(); t = C(50, 50, 52)
    s.put(box(48, 26, 82, 46), 1.1 - (Y - 26) / 60, BLUE, .68); s.put(box(80, 28, 85, 45), .8, IRON, .6); [s.put(box(54, y, 72, y + 1.4), .55, BLUE, 2, 0) for y in (31, 34.6, 38)]
    rod(s, 62, 26, 62, 10, 1.6, IRON, .6); s.put(poly((16, 8), (46, 8), (50, 46), (12, 46)), 1, BLUE, .7); s.put(poly((19, 12), (43, 12), (45, 29), (17, 29)), .95, C(78, 102, 112), 2, .6); s.put(box(30, 12, 31.6, 45), .9, BLUE, 2, .4); s.put(seg(21, 26, 27, 14, .8), 1.5, C(120, 150, 160), 2, 0)
    s.put(box(12, 4, 50, 9), 1.15, WHITE, .72); s.put(box(24, 42, 80, 50), .7, DARK, 2)
    for x, y, r, h in ((25, 46, 19, 9), (73, 54, 11, 5)):
        q = np.hypot(X - x, Y - y); a = np.arctan2(Y - y, X - x); s.put(q - r - (np.sin(a * 16) > 0) * 1.4, 1.1 - (Y - y) / 60, t, 2); s.put(q - h, 1.1 - (Y - y) / 40, C(196, 150, 60), .66); s.put(q - h * .35, .9, IRON, 2, .5)
    s.save(name)

def shelf(name, seed):                                         # магазинный стеллаж 2,5 м, наполовину пустой
    size(66, 54); s = Art(); r = np.random.default_rng(seed); s.put(box(2, 3, 64, 51), .6, C(96, 104, 108), .8)
    for y in (17, 31, 45):
        x = 5.
        while x < 58:
            w, h = 3 + r.random() * 4, 5 + r.random() * 5
            if r.random() < .5: s.put(box(x, y - h, x + w, y), 1.1 - (X - x) / 24, C(*((186, 70, 54), (206, 170, 80), (92, 130, 166), (196, 192, 176), (104, 142, 88))[r.integers(5)]), 2, .5)
            x += w + 1.2
        s.put(box(2, y, 64, y + 2.6), 1.2, C(150, 156, 156), .74, .6)
    for x in (2, 61): s.put(box(x, 2, x + 3, 52), 1.05, C(150, 156, 156), .72, .6)
    s.save(name)

def planks(name):                                              # штабель досок
    size(96, 40); s = Art()
    for x in (14, 76): s.put(box(x, 32, x + 6, 38), .7, WOOD, 2)
    s.put(poly((10, 3), (94, 3), (88, 9), (3, 9)), 1.25, C(166, 128, 82), 2); [s.put(seg(10 - i * 1.7, 3.6 + i * 1.5, 93 - i * 1.6, 3.6 + i * 1.5, .3), .7, WOOD, 2, 0) for i in (1, 2, 3)]
    for i in range(5): y = 9 + i * 4.8; s.put(box(3, y, 88, y + 4), 1.1 - i * .05 + (noise(9, i) - .5) * .25, C(160, 120, 76), 2, .6)
    for x in (22, 66): s.put(box(x, 8, x + 1.8, 33), .9, IRON, 2, .3)
    s.save(name)

def fountain(name):                                            # фонтан без воды, чаша 4 м
    size(108, 74); s = Art(); g = C(138, 134, 126); c = 54
    s.put(np.maximum(np.minimum(ell(c, 50, 52, 21), np.maximum(np.abs(X - c) - 52, np.maximum(40 - Y, Y - 50))), -99 + 0 * X), .78, g, .84); s.put(ell(c, 40, 52, 21), 1.16 - (Y - 40) / 90, g, .84); s.put(ell(c, 41, 45, 16.4), .62 + (Y - 26) / 90, C(92, 108, 108), .8)
    for x, y in ((30, 44), (72, 47), (60, 36)): s.put(ell(x, y, 6, 2), 1, C(110, 86, 48), 2, 0)
    s.put(box(c - 5, 18, c + 5, 44), tube((X - c) / 5), g, .84); s.put(np.maximum(ell(c, 17, 20, 9), 14 - Y), .85, g, .84); s.put(ell(c, 14.4, 20, 5.4), 1.15, g, .84); s.put(ell(c, 14.6, 15, 3.4), .6, g, 2, .3); s.put(box(c - 2, 4, c + 2, 14), tube((X - c) / 2), STEEL, .6); s.save(name)

if __name__ == '__main__':
    tank('s_tank0', C(176, 176, 164), C(172, 96, 46)); tank('s_tank1', C(122, 142, 128), WHITE * .9)
    tent('s_tent0', C(196, 104, 48)); tent('s_tent1', C(70, 118, 132)); mtent('s_mtent')
    for k in range(3): grave('s_grave%d' % k, k)
    swing('s_swing'); slide('s_slide'); sandbox('s_sandbox')
    stall('s_stall0', C(172, 54, 44), ((196, 66, 46), (212, 156, 58), (110, 146, 66), (150, 96, 60))); stall('s_stall1', C(58, 110, 82), ((150, 156, 160), (90, 110, 140), (176, 150, 110)))
    pump('s_pump'); canopy('s_canopy'); statue('s_statue'); bench('s_bench')
    heap('s_coal', 100, 48, C(50, 52, 58), 3, True); heap('s_sand', 84, 38, C(168, 140, 94), 8, False)
    crane('s_crane'); radar('s_radar'); flag('s_flag'); tractor('s_tractor'); shelf('s_shelf0', 2); shelf('s_shelf1', 6); planks('s_planks'); fountain('s_fountain')
