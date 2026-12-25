# Обстановка в img/world, 2 точки на пиксель мира, 25,6 точки на метр: i_* — мебель и станки внутри домов, n_* — предметы на улице.
# Где что стоит — src/props.js. Кисти общие с draw_quest.py. Запуск: python3 tools/draw_props.py [имена]
import sys
import numpy as np
import draw_quest as D
from draw_quest import Art, box, seg, rod, wood, plank, case, tube, lamp, noise, STEEL, IRON, RED, DARK, WOOD, OLIVE, WHITE, YELLOW, GREEN, BLACK
C = lambda *c: np.array(c, float)
BLUE, CLOTH, BRICK, GREY, SKIN, GLASS, CREAM, RUBBER, LIGHTW = C(66, 112, 158), C(150, 140, 120), C(140, 82, 62), C(128, 130, 128), C(206, 170, 140), C(70, 96, 108), C(200, 190, 160), C(48, 48, 51), C(164, 122, 78)
def size(w, h):
    global X, Y, W, H
    D.size(w, h); X, Y, W, H = D.X, D.Y, w, h; return Art()
def ell(x, y, rx, ry): return (np.hypot((X - x) / rx, (Y - y) / ry) - 1) * min(rx, ry)
def poly(*P):
    d = np.full(X.shape, -1e9)
    for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1]): d = np.maximum(d, ((x1 - x0) * -(Y - y0) + (y1 - y0) * (X - x0)) / np.hypot(x1 - x0, y1 - y0))
    return d
def flat(s, x0, y0, x1, y1, col, k=1., line=0, rust=2): s.put(box(x0, y0, x1, y1), k, col, rust, line)
def wheel(s, x, y, r, col=IRON): q = np.hypot(X - x, Y - y); s.put(q - r, 1.1 - (Y - y) / 50, RUBBER, 2); s.put(q - r * .5, 1.1 - (Y - y) / 30, col, .66, .6); s.put(q - r * .16, 1.2, STEEL, 2, .3)
def glass(s, x0, y0, x1, y1): flat(s, x0, y0, x1, y1, GLASS, .95, .6); s.put(seg(x0 + 2, y1 - 2, min(x1, x0 + y1 - y0) - 2, y0 + 2, .5), 1.6, GLASS, 2, 0)
def shadowed(x0, x1, k=.25): return 1.08 - (X - x0) / (x1 - x0) * k
A = {}
def art(w, h):
    def deco(f): A[f.__name__] = lambda: (lambda s: (f(s), s.save(f.__name__)))(size(w, h)); return f
    return deco

# --- жильё
@art(62, 36)
def i_bed(s):
    wood(s, 2, 4, 6, 33, 1.05, True); wood(s, 56, 10, 60, 33, .9, True); flat(s, 5, 25, 57, 30, WOOD, .8, .7)
    s.put(poly((6, 12), (57, 12), (57, 26), (6, 26)), 1.05, CREAM, 2); s.put(poly((22, 11), (57, 11), (57, 27), (22, 27)), 1 + np.sin((X + Y * .6) / 4) * .1, C(122, 66, 60), 2); s.put(box(8, 10, 19, 18), 1.12 - (Y - 10) / 30, WHITE, 2)
    for x in (30, 40, 50): flat(s, x, 11, x + 2, 27, C(180, 150, 90), 1)
@art(62, 38)
def i_sofa(s):
    c = C(104, 112, 84); s.put(box(6, 4, 56, 22), 1.05 - (Y - 4) / 40, c, 2); s.put(box(6, 19, 56, 33), 1.1 - (Y - 19) / 30, c, 2)
    for x in (22.6, 39.4): flat(s, x - .4, 5, x + .4, 32, c, .55)
    for x in (2, 53): s.put(np.maximum(box(x, 13, x + 7, 34), 0 * X - 9), shadowed(x, x + 7), c * .9, 2)
    s.put(poly((41, 9), (51, 11), (49, 21), (39, 19)), 1.1, C(170, 96, 56), 2); flat(s, 8, 26, 55, 27, c, .7)
@art(32, 42)
def i_stove(s):
    case(s, 3, 9, 25, 39, 4, WHITE, .74); flat(s, 6, 20, 22, 33, DARK, 1, .7); flat(s, 8, 23, 20, 30, GLASS, .7, .3); flat(s, 7, 18, 21, 19.4, STEEL, 1.2, .3)
    for x in (7, 11, 15, 19): s.put(np.hypot(X - x - .6, Y - 14) - 1.3, 1, DARK, 2, .3)
    for x in (9, 19): s.put(ell(x, 7.4, 4, 1.3), 1, DARK, 2, .3)
    s.put(ell(21, 3.6, 5, 2), 1.2, RED, .8, .7); flat(s, 16, 3, 26, 7, RED, 1, .5)
@art(64, 60)
def i_wardrobe(s):
    case(s, 3, 7, 55, 56, 6, C(122, 82, 52), 2)
    for x in (5, 30): wood(s, x, 10, x + 23, 53, 1.05, True); flat(s, x + 3, 14, x + 20, 30, C(110, 72, 44), 1, .4); flat(s, x + 3, 34, x + 20, 50, C(110, 72, 44), .95, .4)
    for x in (26, 31): s.put(np.hypot(X - x, Y - 32) - 1.1, 1.3, YELLOW, 2, .4)
@art(66, 40)
def i_table(s):
    for x in (14, 48): wood(s, x, 16, x + 3.4, 36, .85, True)
    s.put(poly((10, 7), (56, 7), (61, 19), (5, 19)), 1.15 - (Y - 7) / 60, LIGHTW, 2); flat(s, 5, 19, 61, 22, WOOD, .8, .6)
    s.put(ell(24, 12, 5, 2.4), 1.15, WHITE, 2, .5); s.put(box(37, 5, 41, 13), tube((X - 39) / 2), C(74, 116, 80), 2, .5); flat(s, 38.2, 1.6, 39.8, 5, C(74, 116, 80), 1.1, .5); s.put(box(46, 9, 50, 14), 1.1, STEEL, .7, .5)
    for x in (2, 54): flat(s, x, 25, x + 11, 28, C(150, 76, 52), 1.1, .7); [flat(s, x + q, 28, x + q + 1.8, 38, WOOD, .8, .5) for q in (1, 8)]
@art(38, 48)
def i_tv(s):
    case(s, 3, 27, 31, 44, 4, C(116, 78, 50), 2); flat(s, 16.6, 29, 17.4, 43, WOOD, .5)
    case(s, 5, 9, 28, 25, 4, C(92, 62, 42), 2); s.put(box(7, 11, 21, 23), 1 - (Y - 11) / 60, C(60, 74, 74), 2, .5); s.put(seg(9, 20, 13, 13, .7), 1.6, C(70, 90, 92), 2, 0)
    for y in (13, 17): s.put(np.hypot(X - 24.6, Y - y) - 1.2, 1.1, STEEL, 2, .3)
    rod(s, 16, 7, 9, 1, .5); rod(s, 17, 7, 25, 1, .5)
@art(64, 60)
def i_books(s):
    case(s, 3, 6, 55, 56, 5, C(112, 74, 46), 2); flat(s, 5, 9, 53, 54, DARK, 1, .4); r = np.random.default_rng(4)
    for y in (22, 37, 52):
        x = 6.
        while x < 49:
            w, h = 2.2 + r.random() * 2, 8 + r.random() * 3.6
            if r.random() < .84: flat(s, x, y - h, x + w, y, C(*((146, 58, 48), (64, 92, 120), (92, 116, 72), (184, 152, 86), (110, 74, 104))[r.integers(5)]), 1.05, .35)
            x += w + .7
        flat(s, 4, y, 54, y + 2.4, C(140, 96, 60), 1.15, .5)
@art(34, 46)
def i_sink(s):
    case(s, 3, 22, 26, 42, 4, C(176, 178, 168), .84); flat(s, 14, 24, 14.8, 41, GREY, .6); s.put(ell(16, 19.4, 10, 2.6), .7, STEEL, 2, .5); rod(s, 15, 19, 15, 12, .9); rod(s, 15, 12, 19, 13, .9)
    flat(s, 6, 1.5, 25, 10, C(120, 150, 160), 1.05, .8); s.put(seg(9, 9, 15, 2.6, .5), 1.5, C(120, 150, 160), 2, 0)
@art(66, 84)
def i_oven(s):                                                 # русская печь с лежанкой
    w = C(204, 198, 182); case(s, 3, 34, 55, 80, 8, w, .86); s.put(box(16, 2, 34, 28), shadowed(16, 34), w, .84); flat(s, 14, 2, 36, 6, w, 1.1, .8)
    s.put(np.maximum(box(14, 46, 40, 66), np.hypot(X - 27, Y - 59) - 13.6), .8, DARK, 2); s.put(ell(27, 64, 9, 2.6), 1.1, C(196, 84, 36), 2, .2); flat(s, 10, 66, 44, 69, GREY, 1.1, .6)
    flat(s, 18, 72, 34, 80, DARK, 1, .5); s.put(box(40, 26, 58, 32), 1.1, C(150, 70, 60), 2, .6); s.put(box(45, 58, 51, 66), tube((X - 48) / 3), C(58, 60, 62), 2, .5)
    for y in (39, 43): [flat(s, x, y, x + 5, y + .7, BRICK, 1.1) for x in range(5, 52, 8)]
# --- цех
@art(98, 56)
def i_lathe(s):                                                # токарный станок
    for x in (6, 74): case(s, x, 34, x + 17, 53, 2, GREEN, .68)
    flat(s, 5, 29, 92, 35, GREEN, .95, .8, .7); case(s, 4, 9, 31, 30, 4, GREEN, .7); s.put(np.hypot(X - 38, Y - 19) - 5.6, 1.1 - (Y - 19) / 20, STEEL, .74); s.put(box(41, 17, 72, 21), tube((Y - 19) / 2), STEEL, .8, .6)
    s.put(poly((72, 19), (78, 13), (90, 13), (90, 30), (76, 30)), 1, GREEN, .7); s.put(box(50, 21, 61, 31), 1.05, IRON, .66); s.put(np.abs(np.hypot(X - 55.5, Y - 33) - 4) - .8, 1.1, STEEL, .7, .5)
    for x in (9, 15, 21): s.put(np.hypot(X - x, Y - 15) - 1.6, 1.1, (RED, YELLOW, STEEL)[(x - 9) // 6], 2, .4)
    rod(s, 12, 24, 20, 21, .9); flat(s, 28, 45, 73, 49, IRON, .7, .7, .5); [s.put(np.hypot(X - x, Y - 45) - 1.4, 1.2, STEEL, 2, .2) for x in (40, 46, 54, 62)]
@art(50, 86)
def i_press(s):                                                # гидравлический пресс
    for x in (4, 36): s.put(box(x, 12, x + 9, 82), shadowed(x, x + 9), C(64, 100, 126), .68)
    case(s, 3, 6, 45, 20, 3, C(64, 100, 126), .68); s.put(box(18, 20, 31, 40), tube((X - 24.5) / 6.5), STEEL, .74); flat(s, 14, 40, 35, 46, IRON, 1.1, .8, .62); flat(s, 3, 60, 46, 70, C(64, 100, 126), 1, .8, .66); flat(s, 14, 56, 35, 60, IRON, 1.15, .7, .6)
    [flat(s, 4 + i * 5, 61 + 0, 6.4 + i * 5, 63.4, YELLOW, 1) for i in range(8)]; s.put(np.hypot(X - 39, Y - 32) - 3, 1.1, WHITE, 2, .6); rod(s, 39, 32, 40.6, 30.4, .3, RED, 2, 0)
@art(68, 46)
def i_bench(s):                                                # верстак с тисками
    case(s, 5, 22, 24, 43, 2, C(84, 106, 124), .7); [flat(s, 7, y, 22, y + 5, C(84, 106, 124), 1.1, .3) for y in (24, 30.6, 37)]; [flat(s, 12, y + 1.6, 17, y + 2.8, STEEL, 1.2) for y in (24, 30.6, 37)]
    for x in (56,): flat(s, x, 20, x + 4, 43, IRON, 1, .7, .6)
    wood(s, 2, 16, 65, 21, 1.1); s.put(box(44, 7, 58, 16), 1.05, C(64, 100, 126), .66); flat(s, 42, 8, 45, 14, STEEL, 1.1, .5); rod(s, 60, 7, 60, 15, .8)
    rod(s, 10, 14, 24, 13, 1, STEEL, .7); s.put(box(24, 10.6, 28, 15.4), 1, IRON, 2, .5); s.put(box(31, 11, 38, 16), 1, RED, .74, .6)
@art(66, 64)
def i_panel(s):                                                # пульт цеха
    case(s, 3, 7, 56, 60, 6, C(128, 142, 134), .72); flat(s, 29, 9, 29.8, 59, GREY, .5)
    for x in (8, 17, 34, 44): s.put(np.hypot(X - x - 3, Y - 16) - 3.6, 1.1, WHITE, 2, .5); rod(s, x + 3, 16, x + 4.6, 14, .35, RED, 2, 0)
    for i, x in enumerate((8, 14, 20, 34, 40, 46)): lamp(s, x, 25, ((98, 226, 118), (92, 44, 36), (236, 176, 64))[i % 3], 1.4); flat(s, x - 1, 30, x + 1.4, 35, (DARK, RED)[i % 2], 1.2, .4)
    s.put(poly((10, 42), (16, 42), (13, 47)), 1.05, YELLOW, 2, .6); [flat(s, 34, y, 50, y + 1.2, GREY, .5) for y in (42, 46, 50, 54)]
# --- склад
@art(98, 86)
def i_rack(s):                                                 # складской стеллаж
    r = np.random.default_rng(9); flat(s, 4, 6, 92, 80, C(44, 46, 48), 1)
    for y in (28, 54, 79):
        for i in range(4):
            x = 8 + i * 21
            if r.random() < .8: h = 11 + r.random() * 7; c = (LIGHTW, C(176, 140, 96), OLIVE, C(120, 134, 146))[r.integers(4)]; s.put(box(x, y - h, x + 17, y), shadowed(x, x + 17), c, 2, .7); flat(s, x + 7, y - h, x + 9.4, y, WHITE, .95)
        flat(s, 2, y, 95, y + 3.6, C(206, 112, 44), 1.05, .7, .72)
    for x in (2, 90): s.put(box(x, 2, x + 5, 84), shadowed(x, x + 5), C(58, 92, 136), .7)
@art(68, 58)
def i_boxes(s):                                                # картонные коробки
    c = C(172, 134, 88)
    for x0, y0, x1, y1 in ((3, 31, 28, 54), (33, 29, 59, 54), (12, 9, 36, 28)): case(s, x0, y0, x1, y1, 4, c, 2); m = (x0 + x1) / 2; flat(s, m - 1.6, y0, m + 1.6, y1, C(204, 176, 128), 1); flat(s, x0 + 3, y1 - 8, x0 + 9, y1 - 4, WHITE, .9)
@art(76, 68)
def n_forklift(s):                                             # погрузчик
    y = C(214, 156, 46); flat(s, 60, 6, 64, 62, IRON, 1, .8, .6); flat(s, 54, 4, 58, 60, IRON, .9, .8, .6); flat(s, 62, 59, 75, 62, STEEL, 1, .8)
    s.put(poly((8, 32), (22, 28), (52, 36), (54, 56), (6, 56)), 1.05 - (Y - 28) / 90, y, .68); flat(s, 8, 50, 52, 52, DARK, 1); rod(s, 12, 31, 18, 6, 1.2, DARK, 2); rod(s, 46, 38, 42, 6, 1.2, DARK, 2); flat(s, 15, 4, 46, 8, DARK, 1.6, .8)
    s.put(box(22, 26, 32, 38), 1, RUBBER * 1.5, 2); s.put(box(18, 18, 23, 37), 1.1, RUBBER * 1.5, 2); rod(s, 41, 36, 37, 25, .8, DARK, 2); wheel(s, 15, 57, 8.4, y); wheel(s, 45, 57, 8.4, y)
# --- казарма
@art(66, 62)
def i_bunk(s):                                                 # двухъярусная койка
    for x in (3, 59): s.put(box(x, 4, x + 3, 59), tube((X - x - 1.5) / 1.5), STEEL, .7)
    for y in (17, 42): flat(s, 5, y - 5, 60, y, CREAM, 1.02, .6); s.put(box(20, y - 6, 60, y + 3), 1.02 + np.sin(X / 3.5) * .06, OLIVE, 2); s.put(box(7, y - 8.6, 18, y - 2), 1.1, WHITE, 2); flat(s, 5, y + 3, 60, y + 5.4, STEEL, .85, .5, .7); [flat(s, x, y - 6, x + 2, y + 3, WHITE, .75) for x in (48, 53)]
    for y in (26, 32, 38, 50): rod(s, 54, y, 60, y, .6)
@art(66, 60)
def i_lockers(s):
    c = C(104, 118, 110)
    case(s, 3, 7, 57, 56, 5, c, .7)
    for i in range(3):
        x = 4.6 + i * 17.6; flat(s, x, 9, x + 16, 54, c, 1.08 - i * .05, .5, .74); [flat(s, x + 4, y, x + 12, y + 1, c, .5) for y in (13, 16, 19)]; s.put(box(x + 12, 30, x + 14, 35), 1.2, STEEL, 2, .4); flat(s, x + 5, 23, x + 11, 26, WHITE, .95)
@art(64, 52)
def i_rifles(s):                                               # пустеющая оружейная пирамида
    case(s, 3, 30, 56, 48, 4, WOOD, 2); wood(s, 3, 8, 6, 34, 1, True); wood(s, 53, 8, 56, 34, 1, True); wood(s, 3, 12, 56, 16, 1.05)
    for x in (12, 21, 39): rod(s, x, 31, x, 5, .8, IRON, 2, .6); s.put(poly((x - 1.6, 20), (x + 1.6, 20), (x + 2.6, 34), (x - 2.6, 34)), 1, WOOD * 1.1, 2, .6); s.put(seg(x + 1, 21, x + 4.4, 27, 1.2), 1, DARK, 2, .4)
    flat(s, 8, 36, 51, 37, WOOD, .6); s.put(box(26, 39, 33, 43), 1.1, STEEL, .7, .5)
@art(64, 60)
def i_map(s):                                                  # доска с картой
    for x in (9, 51): wood(s, x, 6, x + 3, 57, .9, True)
    wood(s, 2, 3, 62, 43, 1.0); s.put(box(5, 6, 59, 40), 1.02 + (noise(9, 5) - .5) * .3, C(172, 178, 138), 2, .4)
    s.put(np.abs(Y - 24 - np.sin(X / 7) * 5) - 1.2 + (box(5, 6, 59, 40) > -1) * 9, 1, C(88, 128, 160), 2, 0); s.put(np.abs(ell(40, 18, 8, 6)) - .8, 1, RED, 2, 0); rod(s, 14, 34, 31, 23, .7, RED, 2, 0); s.put(poly((36, 19), (31, 19.6), (33.6, 25)), 1, RED, 2, 0)
    for x, y in ((10, 11), (50, 32), (22, 14)): s.put(np.hypot(X - x, Y - y) - 1.4, 1.1, C(60, 80, 160), 2, .3)
# --- вокзал
LET = {'К': '9ACCAA9', 'А': '699F999', 'С': '6988896', 'Ч': '9997111', 'Х': '9966699', 'Б': 'F88E99E', 'Н': '999F999', 'М': '9FF9999', 'Т': 'F666666', 'Л': '7555559', 'Е': 'F88E88F'}
def text(s, t, x, y, k, col):
    for ch in t:
        for j, h in enumerate(LET[ch]):
            for i in range(4):
                if int(h, 16) >> (3 - i) & 1: flat(s, x + i * k, y + j * k, x + (i + 1) * k, y + (j + 1) * k, col)
        x += 5 * k
@art(98, 74)
def i_ticket(s):                                               # билетная касса
    case(s, 3, 9, 89, 70, 6, C(126, 88, 58), 2); flat(s, 6, 22, 86, 44, C(60, 70, 72), 1, .6); [flat(s, x, 22, x + 2.4, 44, WOOD, 1.1, .4) for x in (32, 58)]
    for x in (8, 35, 61): glass(s, x, 24, x + 22, 40); s.put(np.maximum(ell(x + 11, 40, 5, 5), Y - 41), .8, DARK, 2, .5)
    flat(s, 2, 44, 91, 48, LIGHTW, 1.15, .7); [flat(s, x, 51, x + 23, 67, C(108, 74, 48), 1.05, .4) for x in (6, 34, 62)]; flat(s, 28, 10.5, 64, 20.5, C(34, 62, 88), 1, .6); text(s, 'КАССА', 31, 12, 1.2, CREAM)
@art(66, 38)
def i_seats(s):                                                # ряд кресел в зале ожидания
    for i in range(3): x = 3 + i * 20; c = C(196, 112, 50); s.put(box(x, 4, x + 18, 20), 1.1 - (Y - 4) / 50, c, .82); s.put(poly((x + 1, 19), (x + 17, 19), (x + 18, 26), (x, 26)), 1.2, c, .82); flat(s, x, 26, x + 18, 28, c, .7, .5)
    flat(s, 4, 28, 60, 30, STEEL, .9, .5, .7); [flat(s, x, 30, x + 2.4, 36, STEEL, .9, .6, .7) for x in (10, 52)]
@art(68, 72)
def i_sched(s):                                                # табло с расписанием
    for x in (8, 56): flat(s, x, 40, x + 3, 69, STEEL, 1, .7, .7)
    case(s, 3, 7, 60, 45, 4, C(48, 54, 60), 2); r = np.random.default_rng(3); flat(s, 6, 10, 57, 14, YELLOW, .95)
    for y in range(17, 43, 5):
        x = 7
        while x < 54:
            w = 2 + r.random() * 6
            if r.random() < .8: flat(s, x, y, x + w, y + 2.4, C(210, 190, 110), 1)
            x += w + 1.6
# --- магазин
@art(66, 48)
def i_counter(s):                                              # прилавок с кассой
    case(s, 3, 22, 57, 45, 5, C(168, 160, 142), 2); flat(s, 3, 27, 57, 31, C(168, 58, 46), 1); [flat(s, x, 32, x + .8, 45, GREY, .7) for x in (21, 39)]
    case(s, 34, 9, 50, 19, 3, C(190, 186, 170), 2); flat(s, 36, 4, 46, 8.6, C(34, 52, 44), 1, .7); flat(s, 37.4, 5.4, 43, 7, C(120, 220, 140), 1); [flat(s, 36 + i * 3.4, 12 + j * 2.6, 38 + i * 3.4, 13.4 + j * 2.6, DARK, 1.4) for i in range(4) for j in range(2)]
    s.put(ell(16, 17, 8, 2.6), 1.1, STEEL, .8, .6); flat(s, 12, 18, 20, 20, STEEL, .8, .5)
@art(66, 56)
def i_clothes(s):                                              # вешало с одеждой
    for x in (6, 58): rod(s, x, 5, x, 52, 1.1); rod(s, x - 4, 53, x + 4, 53, 1.1)
    rod(s, 5, 5, 59, 5, 1.1)
    for i, c in enumerate(((150, 60, 52), (70, 88, 110), (186, 172, 140), (84, 106, 74), (110, 74, 104), (60, 62, 68), (176, 118, 58))): x = 11 + i * 7; s.put(poly((x, 8), (x + 3, 8), (x + 6.4, 13), (x + 5.4, 34 + i % 3 * 4), (x - 1.6, 34 + i % 3 * 4), (x - 2.6, 13)), 1.1 - (X - x) / 24, C(*c), 2, .7)
@art(26, 54)
def i_mannequin(s):
    c = C(214, 200, 182); flat(s, 12, 38, 14, 50, STEEL, 1, .5); s.put(ell(13, 50.6, 9, 2.4), 1, STEEL, .74, .7)
    s.put(poly((6, 13), (20, 13), (22, 34), (4, 34)), shadowed(4, 22), C(150, 54, 56), 2); s.put(poly((5, 33), (21, 33), (24, 42), (2, 42)), 1, C(56, 60, 74), 2); [s.put(seg(x, 15, x + q, 30, 1.7), 1.05, c, 2, .7) for x, q in ((5, -2), (21, 2))]
    s.put(ell(13, 6.4, 4, 5), shadowed(9, 17), c, 2); flat(s, 11.6, 11, 14.4, 13, c, .9, .4)
@art(66, 60)
def i_cooler(s):                                               # холодильная витрина
    case(s, 3, 7, 57, 56, 5, C(196, 200, 198), .8); flat(s, 5, 9, 55, 15, C(48, 104, 150), 1.05, .4); r = np.random.default_rng(12)
    for x in (6, 31):
        flat(s, x, 18, x + 23, 51, C(58, 78, 86), 1, .6)
        for y in (28, 39, 50): flat(s, x, y, x + 23, y + 1, STEEL, 1.1); [flat(s, x + 2 + i * 4, y - 6.6, x + 4.6 + i * 4, y, C(*((90, 140, 90), (180, 80, 60), (200, 170, 90), (120, 90, 60))[r.integers(4)]), 1.05, .3) for i in range(5) if r.random() < .6]
        s.put(seg(x + 4, 44, x + 16, 22, .6), 1.5, C(100, 130, 140), 2, 0)
# --- улица: Промзона
@art(48, 46)
def n_reel(s):                                                 # катушка кабеля
    for x, k in ((31, .75), (16, 1.05)):
        s.put(ell(x, 23, 13, 20.6), k, LIGHTW * .95, 2)
        if x > 20: s.put(poly((16, 9), (31, 9), (31, 37), (16, 37)), .8 + np.sin(X * 2.2) * .25, C(46, 48, 52), 2)
    for y in (11, 17, 23, 29, 35): s.put(np.maximum(ell(16, 23, 12.4, 20), np.abs(Y - y) - .35), .6, WOOD, 2, 0)
    s.put(ell(16, 23, 4, 6), .6, WOOD, 2, .6); s.put(ell(16, 23, 2, 3.4), 1, DARK, 2, .2); s.put(seg(34, 41, 44, 43, 1.2), 1, C(46, 48, 52), 2, .5)
@art(40, 52)
def n_gas(s):                                                  # газовые баллоны
    flat(s, 2, 40, 38, 47, IRON, .8, .7, .6)
    for x, c in ((8, C(66, 110, 156)), (20, C(176, 56, 44)), (31, C(188, 184, 168))): s.put(np.maximum(box(x - 5, 10, x + 5, 47), ell(x, 28, 7, 20.6)), tube((X - x) / 5), c, .72); s.put(box(x - 2, 4, x + 2, 9.4), tube((X - x) / 2), IRON, .6, .7); s.put(box(x - 3.6, 3, x + 3.6, 5), 1.1, STEEL, 2, .5)
    flat(s, 2, 25, 37, 27, STEEL, 1.1, .5, .7)
@art(72, 54)
def n_compressor(s):                                           # прицепной компрессор
    rod(s, 1, 44, 14, 38, 1.4, IRON, .6); case(s, 10, 12, 62, 40, 5, C(206, 146, 44), .68); [flat(s, x, 17, x + 2, 34, DARK, 1.2) for x in range(15, 34, 4)]; flat(s, 40, 16, 58, 26, C(206, 146, 44), .85, .5); s.put(np.hypot(X - 45, Y - 33) - 2.4, 1.1, WHITE, 2, .5); lamp(s, 54, 33, (92, 44, 36), 1.5)
    wheel(s, 24, 43, 8); wheel(s, 48, 43, 8); rod(s, 57, 9, 57, 3, 1.5, IRON, .6)
@art(98, 84)
def n_trafo(s):                                                # большой силовой трансформатор
    for x in (22, 46, 70): s.put(box(x - 2, 8, x + 2, 34), tube((X - x) / 2), C(150, 84, 60), 2); [s.put(ell(x, y, 5, 1.7), 1.1, C(168, 98, 70), 2, .5) for y in range(12, 34, 5)]; s.put(np.hypot(X - x, Y - 6) - 2, 1.1, STEEL, 2, .6)
    s.put(box(58, 14, 92, 24), tube((Y - 19) / 5), C(136, 146, 140), .7); flat(s, 84, 24, 87, 36, C(136, 146, 140), .8, .6)
    case(s, 10, 38, 82, 76, 6, C(136, 146, 140), .7); [s.put(box(x, 42, x + 3.4, 74), tube((X - x - 1.7) / 1.7), C(124, 134, 128), .7, .6) for x in range(13, 48, 6)]; s.put(poly((66, 44), (74, 57), (58, 57)), 1.05, YELLOW, 2, .7); s.put(seg(67, 47, 65, 51, .7), 1, DARK, 2, 0); s.put(seg(65, 51, 66.4, 55, .7), 1, DARK, 2, 0)
    flat(s, 6, 76, 90, 81, GREY, .95, .8, .8)
@art(100, 74)
def n_cubes(s):                                                # спрессованные машины
    r = np.random.default_rng(6)
    for i, (x, y, c) in enumerate(((3, 42, (146, 60, 46)), (50, 40, (70, 98, 126)), (24, 9, (190, 178, 148)))):
        c = C(*c); case(s, x, y + 2, x + 39, y + 29, 6, c, .56)
        for j in range(6): yy = y + 5 + j * 4 + r.random() * 2; s.put(seg(x + 1, yy, x + 38, yy + (r.random() - .5) * 5, .7), .5, c, 2, 0)
        s.put(ell(x + 8 + r.random() * 20, y + 20, 5, 2.4), .9, RUBBER, 2, .5); s.put(box(x + 22, y + 10, x + 31, y + 13), 1.3, GLASS, 2, .4)
# --- Окраина
@art(42, 70)
def n_outhouse(s):                                             # деревенский туалет
    [wood(s, 5 + i * 6.4, 14, 11 + i * 6.4, 66, 1.05 - i * .05, True) for i in range(5)]; s.put(poly((37, 14), (40, 11), (40, 62), (37, 66)), .55, WOOD, 2); s.put(poly((3, 5), (38, 3), (41, 12), (1, 15)), 1.0 + (Y - 4) / 60, C(96, 100, 98), .66)
    [flat(s, 11, y, 32, y + 3, WOOD, 1.2, .4) for y in (22, 56)]; s.put(np.minimum(np.minimum(np.hypot(X - 19.6, Y - 34) - 2.4, np.hypot(X - 23.6, Y - 34) - 2.4), poly((17.6, 35), (25.6, 35), (21.6, 40))), 1, DARK, 2, .2); s.put(box(29, 42, 31, 46), 1.2, STEEL, .6, .4)
@art(38, 40)
def n_hive(s):                                                 # улей
    c = C(88, 136, 160); [flat(s, x, 32, x + 3, 38, WOOD, .8, .6) for x in (6, 26)]; case(s, 4, 12, 31, 33, 3, c, .8); flat(s, 4, 22, 31, 23, c, .6); s.put(poly((3, 4), (32, 4), (36, 11), (1, 11)), 1.1, STEEL, .7); flat(s, 11, 28, 24, 30, DARK, 1, .3); flat(s, 9, 30, 26, 32, LIGHTW, 1.1, .4)
    for x, y in ((8, 27), (28, 25), (17, 17), (34, 19)): s.put(np.hypot(X - x, Y - y) - .9, 1.1, YELLOW, 2, .3)
@art(70, 46)
def n_woodpile(s):                                             # поленница
    r = np.random.default_rng(2)
    for j in range(5):
        for i in range(9 - j % 2): x, y = 7 + i * 6.8 + j % 2 * 3.4, 40 - j * 6.4; q = 3.1 + r.random() * .5; s.put(np.hypot(X - x, Y - y) - q, 1.12 - r.random() * .25, C(186, 146, 96), 2, .8); s.put(np.abs(np.hypot(X - x, Y - y) - q * .55) - .3, .7, WOOD, 2, 0)
    s.put(poly((4, 5), (64, 3), (68, 10), (1, 12)), 1.05, C(96, 100, 98), .64); [wood(s, x, 8, x + 2.6, 44, .85, True) for x in (1.4, 65)]
@art(48, 64)
def n_scare(s):                                                # пугало
    wood(s, 22, 10, 25.4, 61, .95, True); wood(s, 3, 21, 45, 24, 1.05); c = C(104, 84, 70)
    s.put(poly((14, 20), (33, 20), (36, 44), (12, 44)), 1.05 + np.sin(X / 3) * .08, c, 2); [s.put(box(x0, 18.6, x1, 27), 1, c, 2) for x0, x1 in ((5, 15), (32, 43))]; s.put(poly((18, 30), (24, 30), (24, 36), (18, 36)), 1.05, C(150, 90, 60), 2, .4)
    s.put(ell(23.6, 13, 6, 6.4), 1.1, CREAM, 2); [s.put(np.hypot(X - x, Y - 12) - .9, 1, DARK, 2, 0) for x in (21, 26)]; s.put(seg(20.6, 16, 26.4, 16, .4), 1, DARK, 2, 0); s.put(ell(23.6, 8, 11, 2.2), 1, C(130, 104, 60), 2); s.put(poly((18, 2), (29, 2), (31, 8), (16, 8)), 1.05, C(130, 104, 60), 2)
    [s.put(seg(x, 26, x + q, 32, .4), 1.1, YELLOW, 2, 0) for x, q in ((6, -2), (8, 0), (40, 0), (42, 2))]
@art(84, 40)
def n_boat(s):                                                 # перевёрнутая лодка
    c = C(82, 122, 128); s.put(np.maximum(ell(42, 34, 39, 28), Y - 35), 1.15 - (Y - 6) / 50 + (np.abs((Y - 6) % 7 - 3.5) < .6) * -.3, c, .7); s.put(seg(8, 28, 42, 5.6, .9), 1.2, WOOD, 2, .6); s.put(seg(42, 5.6, 76, 28, .9), 1, WOOD, 2, .6); [wood(s, x, 33, x + 7, 38, .9) for x in (16, 60)]; s.put(ell(54, 20, 4, 3), .7, DARK, 2, .5)
# --- Город
@art(40, 68)
def n_phone(s):                                                # телефонная будка
    c = C(170, 54, 44); case(s, 4, 9, 32, 64, 4, c, .7); flat(s, 4, 9, 32, 15, c, 1.15, .6); glass(s, 7, 18, 29, 48); [flat(s, x, 18, x + 1.2, 48, c, 1) for x in (14, 21)]; [flat(s, 7, y, 29, y + 1.2, c, 1) for y in (27, 37)]; s.put(box(17, 25, 26, 36), 1, C(70, 74, 78), 2, .5); s.put(seg(18, 27, 18, 33, 1), 1.2, DARK, 2, .4); flat(s, 7, 51, 29, 61, c, .85, .4)
@art(214, 104)
def n_tram(s):                                                 # брошенный трамвай
    c = C(176, 58, 46); rod(s, 92, 18, 112, 4, .9, IRON, .6); rod(s, 124, 18, 112, 4, .9, IRON, .6); rod(s, 98, 4, 126, 4, 1, IRON, .6); s.put(poly((12, 12), (202, 12), (210, 24), (4, 24)), 1.05, C(150, 152, 146), .68)
    s.put(box(4, 24, 210, 90), 1.06 - (Y - 24) / 260, CREAM, .76); s.put(box(4, 58, 210, 90), 1.0 - (Y - 58) / 160, c, .7, .3); flat(s, 5, 56, 209, 59, C(110, 40, 34), 1)
    for i in range(7):
        x = 12 + i * 28
        if i in (1, 5): flat(s, x, 28, x + 20, 88, C(94, 100, 100), 1, .8, .7); glass(s, x + 2, 31, x + 9, 60); glass(s, x + 11, 31, x + 18, 60)
        elif i == 3: flat(s, x - 2, 31, x + 22, 53, DARK, 1, .8); s.put(poly((x - 2, 31), (x + 8, 31), (x + 2, 42), (x - 2, 46)), 1.1, GLASS, 2, .3)
        else: glass(s, x - 2, 31, x + 22, 53)
    flat(s, 8, 88, 206, 94, DARK, 1, .7); [wheel(s, x, 94, 7.4) for x in (34, 54, 160, 180)]; s.put(np.hypot(X - 10, Y - 72) - 3.4, 1.1, C(230, 220, 170), 2, .7); flat(s, 176, 25, 196, 30, DARK, 1, .4)
    for x, h in ((70, 9), (75, 12), (80, 8), (85, 11)): s.put(seg(x, 80, x + 2, 80 - h, 1.1), 1, C(60, 84, 130), 2, 0)
@art(30, 38)
def n_trash(s):                                                # урна
    s.put(box(6, 12, 23, 34), tube((X - 14.5) / 8.5), C(84, 110, 92), .68); [flat(s, x, 14, x + 1, 32, DARK, 1.3) for x in (9, 12.6, 16.2, 19.8)]; s.put(ell(14.5, 12, 9, 2.8), .8, DARK, 2, .8); s.put(ell(12, 10, 4, 3), 1.1, WHITE, 2, .5); s.put(ell(18, 9.6, 3, 3.6), 1, C(90, 120, 150), 2, .5); s.put(ell(25, 34, 3, 1.6), 1, C(180, 150, 100), 2, .4)
@art(44, 76)
def n_column(s):                                               # афишная тумба
    s.put(box(5, 16, 38, 70), tube((X - 21.5) / 16.5), C(150, 148, 138), .84)
    for x, y, w, h, c in ((7, 22, 12, 17, (178, 74, 56)), (21, 20, 14, 14, (196, 176, 116)), (9, 43, 14, 16, (92, 124, 142)), (25, 38, 11, 20, (176, 172, 156))): s.put(box(x, y, x + w, y + h), tube((X - 21.5) / 16.5) * 1.05, C(*c), .8, .3); [s.put(box(x + 2, y + q, x + w - 2, y + q + 1), .5, C(*c), 2, 0) for q in (4, 8, 11)]
    s.put(ell(21.5, 15, 19, 4), 1, C(96, 116, 104), .7); s.put(np.maximum(ell(21.5, 14, 14, 11), Y - 14), shadowed(8, 36), C(96, 116, 104), .7); flat(s, 3, 69, 40, 73, GREY, 1, .8)
@art(116, 64)
def n_van(s):                                                  # «буханка» скорой помощи
    s.put(poly((5, 16), (12, 7), (102, 7), (110, 18), (112, 48), (4, 48)), 1.1 - (Y - 7) / 120, WHITE, .7); flat(s, 5, 34, 111, 38, C(178, 60, 48), 1); [glass(s, x, 13, x + w, 26) for x, w in ((12, 20), (37, 20), (62, 14), (83, 19))]
    for x in (34, 59, 80, 105): flat(s, x, 11, x + .8, 47, GREY, .6)
    flat(s, 45, 3, 57, 7, C(70, 110, 170), 1.1, .7); flat(s, 5, 48, 111, 52, DARK, 1, .7); wheel(s, 26, 51, 10); wheel(s, 89, 51, 10); s.put(np.hypot(X - 108, Y - 31) - 2.4, 1.1, C(230, 220, 170), 2, .6); s.put(box(83, 29, 87, 30.6), 1.2, STEEL, 2, .3)
# --- Порт
@art(50, 54)
def n_anchor(s):
    c = C(78, 82, 86); s.put(np.abs(np.hypot(X - 25, Y - 7) - 4) - 1, 1.1, c, .6); s.put(box(23, 11, 27, 48), tube((X - 25) / 2.4), c, .58); s.put(seg(14, 16, 36, 16, 1.6), 1.05, c, .6); s.put(np.maximum(np.abs(np.hypot(X - 25, Y - 28) - 19) - 2.2, 34 - Y), 1.05, c, .58)
    for q in (-1, 1): s.put(poly(*((25 + q * 23, 38), (25 + q * 13, 34), (25 + q * 19, 28))[::q]) if q > 0 else poly((6, 28), (12, 34), (2, 38)), 1.1, c, .6)
@art(70, 34)
def n_net(s):                                                  # куча сетей с поплавками
    t = 7 + np.abs(X - 34) ** 1.5 / 9 + (noise(7, 4) - .5) * 5; s.put(np.maximum(np.maximum(t - Y, Y - 31), np.abs(X - 34) - 31), 1 + np.sin((X + Y) * 1.1) * np.sin((X - Y) * 1.1) * .45, C(70, 112, 98), 2)
    for x, y in ((14, 24), (25, 16), (37, 12), (46, 20), (57, 26), (32, 25)): s.put(ell(x, y, 3.2, 2.6), 1.15 - (Y - y) / 9, C(214, 112, 48), 2, .6)
@art(134, 82)
def n_ship(s):                                                 # катер на кильблоках
    for x in (30, 92): s.put(poly((x, 58), (x + 12, 58), (x + 17, 78), (x - 5, 78)), .9, WOOD, 2)
    s.put(poly((3, 34), (131, 30), (112, 64), (12, 64)), 1.08 - (Y - 34) / 90, WHITE * .95, .72); s.put(poly((8, 51), (119, 51), (112, 65), (12, 65)), .95, C(150, 60, 48), .7, 0); s.put(seg(3, 36, 130, 31, 1.4), 1.1, BLUE, .8, .6)
    case(s, 34, 16, 70, 34, 5, WHITE * .95, .78); glass(s, 38, 20, 50, 29); glass(s, 54, 20, 66, 29); rod(s, 48, 11, 48, 1, .8); s.put(np.abs(np.hypot(X - 84, Y - 42) - 5) - 1.6, 1.1, C(204, 82, 50), 2, .6); rod(s, 104, 33, 104, 24, .7); rod(s, 118, 31, 118, 22, .7); rod(s, 104, 24, 118, 22, .6)
# --- Военная база
@art(74, 74)
def n_kitchen(s):                                              # полевая кухня
    rod(s, 1, 60, 14, 52, 1.5, IRON, .6); s.put(box(44, 3, 50, 28), tube((X - 47) / 3), IRON, .56); s.put(box(41, 1, 53, 4), 1.1, IRON, .6); case(s, 10, 28, 62, 56, 5, OLIVE, .7)
    for x in (22, 38): s.put(ell(x, 26, 9, 3), 1.15, STEEL, .8); s.put(np.hypot(X - x, Y - 22.6) - 1.4, 1, DARK, 2, .4)
    flat(s, 14, 34, 28, 48, OLIVE, .85, .6); flat(s, 33, 38, 45, 46, DARK, 1, .6); s.put(ell(39, 44, 4, 1.4), 1.2, C(206, 96, 40), 2, 0); flat(s, 50, 34, 58, 48, OLIVE, .85, .6); wheel(s, 22, 60, 10, OLIVE); wheel(s, 50, 60, 10, OLIVE)
@art(136, 60)
def n_howitzer(s):                                             # гаубица
    s.put(seg(4, 53, 58, 38, 2.2), .95, OLIVE, .7); s.put(seg(10, 56, 62, 44, 2.2), 1.05, OLIVE, .7); s.put(seg(62, 28, 132, 9, 2.2), 1.1, OLIVE, .74); s.put(seg(124, 11.2, 133, 8.8, 3.4), 1, OLIVE * .8, .7); s.put(seg(58, 33, 92, 24, 3.4), .9, OLIVE, .7); s.put(poly((74, 10), (82, 8), (86, 46), (72, 48)), 1.1, OLIVE, .7)
    s.put(box(50, 27, 64, 38), 1, IRON, .66); wheel(s, 74, 45, 12.4, OLIVE); s.put(poly((2, 46), (9, 44), (9, 57), (2, 57)), 1, IRON, .6)
@art(66, 42)
def n_ammo(s):                                                 # снарядные ящики
    for x0, y0 in ((3, 24), (12, 7)):
        case(s, x0, y0, x0 + 45, y0 + 14, 3, OLIVE, 2); flat(s, x0, y0 + 4, x0 + 45, y0 + 4.8, OLIVE, .55); [flat(s, x0 + q, y0, x0 + q + 3, y0 + 14, OLIVE, .8, .3) for q in (6, 36)]; [flat(s, x0 + 13 + i * 3, y0 + 7, x0 + 15 + i * 3, y0 + 10, WHITE, .9) for i in range(6)]
@art(178, 90)
def n_ural(s):                                                 # армейский грузовик
    c = OLIVE; s.put(np.maximum(box(6, 6, 112, 52), np.hypot(X - 59, (Y - 66) * 1.0) - 80), 1.05 - (Y - 6) / 130 + np.sin(X / 5.6) * .04, C(92, 98, 72), 2); [flat(s, x, 7, x + .8, 50, OLIVE, .55) for x in (28, 50, 72, 94)]; flat(s, 5, 50, 113, 64, c, 1, .8, .7); [flat(s, x, 51, x + 1, 63, c, .6) for x in (32, 59, 86)]
    s.put(poly((117, 14), (146, 14), (152, 34), (152, 64), (117, 64)), 1.05, c, .7); s.put(poly((122, 18), (143, 18), (148, 34), (122, 34)), .95, GLASS, 2, .7); s.put(seg(126, 31, 134, 21, .6), 1.5, GLASS, 2, 0); s.put(poly((151, 36), (170, 39), (174, 64), (151, 64)), 1.08, c, .7); [flat(s, x, 44, x + 1.4, 58, DARK, 1.2) for x in (155, 159, 163)]; s.put(np.hypot(X - 170, Y - 50) - 3.2, 1.1, C(226, 216, 168), 2, .6)
    flat(s, 5, 64, 172, 69, DARK, 1, .7); flat(s, 168, 64, 176, 69, IRON, 1.1, .7, .6); [wheel(s, x, 74, 13, c) for x in (32, 62, 154)]; flat(s, 124, 40, 128, 42, STEEL, 1.1, .3); flat(s, 82, 66, 108, 76, c, .85, .7, .7)
@art(110, 74)
def n_tribune(s):                                              # трибуна у плаца
    c = C(168, 162, 148); s.put(poly((86, 34), (106, 70), (86, 70)), .7, c, .84); [flat(s, 86, 38 + i * 8, 89 + i * 4.4, 46 + i * 8, c, 1.1 - i * .03, .6) for i in range(4)]
    s.put(box(4, 30, 87, 70), 1.05 - (Y - 30) / 160, c, .82); flat(s, 2, 27, 89, 32, c, 1.2, .8); flat(s, 8, 36, 83, 62, C(150, 50, 42), 1, .6, .84); s.put(np.hypot(X - 45.5, Y - 49) - 4, 1.05, YELLOW, .8, .4)
    for a in range(5): q = -np.pi / 2 + a * 2 * np.pi / 5; e = [(45.5 + z * np.cos(q + b), 49 + z * np.sin(q + b)) for z, b in ((10, 0), (4.4, np.pi / 5), (4.4, -np.pi / 5))]; s.put(poly(*e), 1.05, YELLOW, .8, 0)
    [rod(s, x, 27, x, 12, .8) for x in (5, 25, 45, 65, 85)]; rod(s, 5, 12, 85, 12, 1.1); rod(s, 5, 20, 85, 20, .7); rod(s, 45, 12, 45, 5, .7, DARK, 2); s.put(ell(45, 4, 2.4, 2.8), 1, DARK, 2, .5)
# --- станция
@art(40, 106)
def n_clock(s):                                                # перронные часы на столбе
    s.put(box(18, 30, 22, 100), tube((X - 20) / 2), C(60, 78, 72), .72); s.put(box(14, 88, 26, 101), tube((X - 20) / 6), C(60, 78, 72), .7); flat(s, 11, 100, 29, 104, GREY, 1, .8); s.put(np.hypot(X - 20, Y - 17) - 15, 1, C(60, 78, 72), .72); s.put(np.hypot(X - 20, Y - 17) - 12, 1.1, WHITE, 2, .6)
    for a in range(12): q = a * np.pi / 6; s.put(np.hypot(X - 20 - 10 * np.cos(q), Y - 17 - 10 * np.sin(q)) - .8, 1, DARK, 2, 0)
    rod(s, 20, 17, 20, 9, .7, DARK, 2, 0); rod(s, 20, 17, 26, 20, .9, DARK, 2, 0); [s.put(seg(20 + q * 3, 34, 20 + q * 9, 30, .9), 1, C(60, 78, 72), 2, .6) for q in (-1, 1)]
@art(72, 116)
def n_hydrant(s):                                              # гидроколонка для паровозов
    c = C(74, 90, 104); s.put(box(13, 22, 23, 104), tube((X - 18) / 5), c, .66); [s.put(box(11, y, 25, y + 4), tube((X - 18) / 7), c, .6) for y in (30, 60, 90)]; s.put(box(18, 13, 62, 21), tube((Y - 17) / 4), c, .66); s.put(np.hypot(X - 18, Y - 19) - 7, 1.05, c, .64); s.put(box(54, 20, 62, 42), tube((X - 58) / 4), C(96, 84, 66), 2); rod(s, 20, 34, 50, 21, .9, IRON, .6)
    flat(s, 6, 103, 31, 111, GREY, 1, .8); s.put(np.abs(np.hypot(X - 18, Y - 76) - 7) - 1.2, 1.1, RED, .7, .7); rod(s, 11, 76, 25, 76, .7, RED, 2, .3); s.put(np.hypot(X - 18, Y - 7) - 4, 1, c, .7)
@art(72, 46)
def n_luggage(s):                                              # багажная тележка
    rod(s, 63, 33, 69, 9, 1, IRON, .6); flat(s, 4, 32, 64, 36, WOOD, 1.1, .8); case(s, 8, 16, 29, 31, 3, C(130, 78, 50), 2); [flat(s, x, 16, x + 1.6, 31, C(90, 54, 36), 1) for x in (12, 23)]; case(s, 34, 20, 56, 31, 3, C(70, 92, 112), 2); s.put(ell(20, 10, 9, 3.6), 1.05, C(150, 120, 80), 2); s.put(np.abs(ell(45, 17, 4, 3)) - .5, 1, DARK, 2, .3); wheel(s, 15, 38, 5.6); wheel(s, 53, 38, 5.6)
@art(76, 40)
def n_wheels(s):                                               # колёсные пары
    for x in (12, 48): s.put(box(x, 17, x + 18, 21), tube((Y - 19) / 2), STEEL, .6); [s.put(ell(x + q, 20, 7, 17), 1.05 - q / 90, STEEL * .8, .54) for q in (18, 0)]; s.put(ell(x, 20, 4.4, 12), .8, IRON, .56, .4); s.put(ell(x, 20, 2, 4), 1.2, STEEL, .7, .4)
# --- торговый центр
@art(72, 72)
def n_umbrella(s):                                             # столик кафе под зонтом
    [flat(s, x, 50, x + 11, 53, C(190, 186, 172), 1.1, .7) or [flat(s, x + q, 53, x + q + 1.6, 64, STEEL, .9, .4) for q in (1, 8)] for x in (4, 56)]; rod(s, 36, 14, 36, 66, 1.1); s.put(ell(36, 67, 8, 2.4), 1, GREY, 2); s.put(ell(36, 45, 17, 5), 1.1, WHITE, .84)
    for i in range(6): x0, x1 = 3 + i * 11, 14 + i * 11; s.put(poly((36 + (i - 3) * 1.4, 3), (36 + (i - 2) * 1.4, 3), (x1, 25), (x0, 25)), 1.12 - i * .05, (C(190, 72, 52), CREAM)[i % 2], .86, .5)
    s.put(box(30, 40, 33, 45), 1, C(180, 60, 50), 2, .4)
@art(50, 54)
def n_planter(s):                                              # вазон с кустом
    r = np.random.default_rng(8); s.put(poly((6, 30), (44, 30), (39, 50), (11, 50)), shadowed(6, 44, .35), C(154, 148, 136), .82); flat(s, 4, 27, 46, 32, C(154, 148, 136), 1.15, .8)
    for i in range(34): a, q = r.random() * 6.3, r.random() ** .5; x, y = 25 + np.cos(a) * q * 17, 17 + np.sin(a) * q * 12; s.put(ell(x, y, 4.2, 3.4), 1.2 - (y - 5) / 40 - (Y - y) / 14, C(92, 116, 62) if i % 5 else C(140, 116, 60), 2, .8 if i < 20 else .3)
@art(34, 54)
def n_atm(s):                                                  # банкомат
    c = C(74, 124, 96); case(s, 3, 7, 26, 50, 4, c, .76); flat(s, 6, 9, 23, 13, WHITE, 1, .3); s.put(box(6, 16, 20, 25), .9, C(34, 48, 60), 2, .6); s.put(seg(8, 23, 16, 17.6, .5), 1.7, GLASS, 2, 0); [flat(s, 7 + i * 3.4, 29 + j * 2.8, 9.2 + i * 3.4, 30.8 + j * 2.8, WHITE, .9) for i in range(4) for j in range(3)]; flat(s, 6, 40, 23, 43, DARK, 1, .4); s.put(poly((20, 16), (24, 14), (22, 24)), .5, DARK, 2, .3)
@art(120, 108)
def n_carousel(s):                                             # детская карусель с лошадками
    s.put(ell(60, 92, 56, 12), .75, C(130, 90, 60), .84); s.put(ell(60, 88, 56, 12), 1.1, C(176, 132, 84), 2); s.put(box(54, 30, 66, 90), tube((X - 60) / 6), CREAM, .84); [flat(s, 54, y, 66, y + 3, RED, 1) for y in (42, 56, 70)]
    for x, y, c in ((22, 74, (186, 184, 176)), (94, 74, (150, 92, 58)), (40, 82, (92, 82, 78)), (80, 82, (196, 172, 128))):
        c = C(*c); rod(s, x, 32, x, y + 8, .7, YELLOW, .84); s.put(ell(x, y, 8, 4.4), 1.1 - (Y - y) / 14, c, .88); s.put(seg(x + 6, y - 1, x + 10, y - 8, 2), 1.1, c, 2); s.put(seg(x + 10, y - 8, x + 13, y - 6, 1.6), 1.1, c, 2); [s.put(seg(x + q, y + 3, x + q * 1.4, y + 9, .9), .95, c, 2, .5) for q in (-6, -3, 4, 7)]; flat(s, x - 3, y - 5, x + 3, y - 2, RED, 1, .4); s.put(seg(x - 8, y - 1, x - 11, y + 4, 1), .8, c, 2, .4)
    for i in range(10): x0, x1 = 3 + i * 11.4, 14.4 + i * 11.4; s.put(poly((60 + (i - 5) * 1.6, 5), (60 + (i - 4) * 1.6, 5), (x1, 29), (x0, 29)), 1.12 - i * .03, (C(186, 66, 52), CREAM)[i % 2], .84, .4); s.put(np.maximum(box(x0, 29, x1, 35), np.hypot(X - (x0 + x1) / 2, Y - 29) - 6), .9, (C(186, 66, 52), CREAM)[i % 2], 2, .5)
    s.put(np.hypot(X - 60, Y - 4) - 3, 1.1, YELLOW, .8, .7)

if __name__ == '__main__':
    for k in sys.argv[1:] or A: A[k]()
