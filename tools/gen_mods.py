# Рисует модели модулей оружия по классам (img/mods/<id>_s.png — масштаб стволов ~1.7 px/см, <id>.png — иконка ×2).
# Печатает точки крепления (MODA) для src/art.js. Запуск: python3 tools/gen_mods.py
import math, random, json, os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', 'img', 'mods')
LINE = (15, 16, 19, 255)
STEEL = [(26, 28, 34), (38, 41, 50), (52, 56, 66), (74, 79, 92), (112, 118, 132)]   # тень → блик
POLY = [(20, 21, 24), (30, 31, 36), (42, 44, 50), (58, 60, 68), (86, 89, 98)]       # чёрный пластик
PAD = 1

class Pic:
    def __init__(s, w, h):
        s.w, s.h = w, h; s.px = [[None] * w for _ in range(h)]
    def put(s, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h: s.px[y][x] = c
    def get(s, x, y): return s.px[y][x] if 0 <= x < s.w and 0 <= y < s.h else None
    def rect(s, x, y, w, h, c):
        for j in range(h):
            for i in range(w): s.put(x + i, y + j, c)
    def poly(s, pts, c):
        m = Image.new('L', (s.w, s.h), 0); ImageDraw.Draw(m).polygon([(round(x), round(y)) for x, y in pts], fill=255)
        for y in range(s.h):
            for x in range(s.w):
                if m.getpixel((x, y)): s.px[y][x] = c
    def disc(s, cx, cy, r, c):
        for y in range(s.h):
            for x in range(s.w):
                if (x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r: s.px[y][x] = c
    def shade(s, pal, noise=0.0, seed=1):
        # верхний край светлее, нижний и правый — темнее; лёгкий шум как у остальных моделей
        rnd = random.Random(seed); src = [row[:] for row in s.px]
        for y in range(s.h):
            for x in range(s.w):
                c = src[y][x]
                if c is None or not isinstance(c, int): continue
                k = c
                if src[y - 1][x] is None if y else True: k = min(4, c + 1)
                elif y + 1 >= s.h or src[y + 1][x] is None: k = max(0, c - 1)
                if noise and rnd.random() < noise: k = max(0, min(4, k + rnd.choice((-1, 1))))
                s.px[y][x] = pal[k]
    def image(s, outline=True):
        im = Image.new('RGBA', (s.w + 2 * PAD, s.h + 2 * PAD), (0, 0, 0, 0))
        for y in range(s.h):
            for x in range(s.w):
                c = s.px[y][x]
                if c is not None: im.putpixel((x + PAD, y + PAD), tuple(c[:3]) + (255,))
        if outline:
            a = im.copy()
            for y in range(im.height):
                for x in range(im.width):
                    if a.getpixel((x, y))[3]: continue
                    if any(0 <= x + dx < im.width and 0 <= y + dy < im.height and a.getpixel((x + dx, y + dy))[3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        im.putpixel((x, y), LINE)
        return im

MODA = {}
def save(id, pic, attach):
    im = pic.image()
    im.save(os.path.join(OUT, id + '_s.png'))
    im.resize((im.width * 2, im.height * 2), Image.NEAREST).save(os.path.join(OUT, id + '.png'))
    MODA[id] = [attach[0] + PAD, attach[1] + PAD]

# ---------- магазины: точка крепления — левый верхний угол (там, где магазин входит в ствольную коробку) ----------
def curved_mag(id, w, L, a0, curve, pal, ribs=4, seed=1, base=2):
    # осевая линия идёт вниз и загибается вперёд (вправо); верх срезан по горизонтали
    pts, x, y, a = [], 0.0, -4.0, a0
    for i in range(int(L) + 5):
        pts.append((x, y, a)); x += math.sin(a); y += math.cos(a); a += curve
    left = [(px - math.cos(a) * w / 2, py + math.sin(a) * w / 2) for px, py, a in pts]
    right = [(px + math.cos(a) * w / 2, py - math.sin(a) * w / 2) for px, py, a in pts]
    xs = [p[0] for p in left + right]; ox = -min(xs) + 1; W = int(max(xs) + ox) + 3; H = int(max(p[1] for p in left + right)) + 3
    p = Pic(W, H)
    p.poly([(px + ox, py) for px, py in left] + [(px + ox, py) for px, py in reversed(right)], 2)
    # подаватель-пятка: толще на последних base рядах вдоль оси
    px_, py_, a_ = pts[-1]; bx, by = px_ + ox, py_
    p.poly([(bx - math.cos(a_) * (w / 2 + 1), by + math.sin(a_) * (w / 2 + 1)), (bx + math.cos(a_) * (w / 2 + 1), by - math.sin(a_) * (w / 2 + 1)),
            (bx + math.cos(a_) * (w / 2 + 1) - math.sin(a_) * base, by - math.sin(a_) * (w / 2 + 1) - math.cos(a_) * base),
            (bx - math.cos(a_) * (w / 2 + 1) - math.sin(a_) * base, by + math.sin(a_) * (w / 2 + 1) - math.cos(a_) * base)], 1)
    # рёбра жёсткости поперёк и светлая грань у задней стенки
    for i, (qx, qy, qa) in enumerate(pts):
        if i < 5: continue
        lx, ly = qx + ox - math.cos(qa) * (w / 2 - 1.5), qy + math.sin(qa) * (w / 2 - 1.5)
        if p.get(int(lx), int(ly)) is not None: p.put(lx, ly, 3)
        if (i - 5) % ribs == 0 and i < len(pts) - base - 2:
            for t in range(1, int(w) - 2):
                rx, ry = qx + ox - math.cos(qa) * (w / 2 - t), qy + math.sin(qa) * (w / 2 - t)
                if p.get(int(rx), int(ry)) is not None: p.put(rx, ry, 1)
    # срезать всё выше нуля
    crop = Pic(W, H - 4); crop.px = p.px[4:]
    crop.shade(pal, 0.12, seed)
    top = [x for x in range(crop.w) if crop.px[0][x] is not None]
    return crop, (top[0], 0)

def box_mag(w, h, slant, pal, ribs='v', seed=1):
    p = Pic(w + abs(slant) + 3, h + 2)
    p.poly([(0, 0), (w, 0), (w + slant, h), (slant, h)], 2)
    p.poly([(slant - 1, h - 1), (w + slant + 1, h - 1), (w + slant + 1, h + 2), (slant - 1, h + 2)], 1)  # пятка
    for y in range(2, h - 2):
        off = slant * y / h
        if ribs == 'v':
            for x in (2, w // 2, w - 3): p.put(x + off, y, 1)
        elif y % 4 == 0:
            for x in range(1, w - 1): p.put(x + off, y, 1)
        p.put(1 + off, y, 3)
    p.shade(pal, 0.1, seed)
    return p

# АК на 45: длиннее и круче изогнут, чёрный пластик
pic, at = curved_mag('extmag', 11, 37, 0.22, 0.0105, POLY, seed=3); save('extmag', pic, at)
# СВД на 20: прямой, чуть наклонён вперёд, сталь с поперечными рёбрами
pic = box_mag(16, 30, 3, STEEL, ribs='h', seed=4); save('mag_r', pic, (0, 0))
# Кедр на 30: длинный прямой, сталь с продольными рёбрами
pic = box_mag(9, 36, 0, STEEL, ribs='v', seed=5); save('mag_smg', pic, (0, 0))
# пистолетный удлинитель: торчит из рукояти, с пяткой и упором для мизинца
p = Pic(19, 8)
p.rect(0, 0, 17, 5, 2); p.rect(0, 5, 18, 2, 3); p.rect(13, 4, 5, 2, 2)
for x in range(2, 15, 3): p.put(x, 2, 1)
p.shade(STEEL, 0.06, 6); save('mag_p', p, (0, 0))
# барабан РПК на 75: горловина и круглый корпус
p = Pic(32, 36)
p.poly([(0, 0), (11, 0), (13, 8), (2, 8)], 2)
p.disc(12.5, 20, 13, 2); p.disc(12.5, 20, 10.5, 1); p.disc(12.5, 20, 9.5, 2); p.disc(12.5, 20, 3, 3); p.disc(12.5, 20, 1.5, 1)
for k in range(8):
    a = k * math.pi / 4
    for r in range(5, 9): p.put(12.5 + math.cos(a) * r, 20 + math.sin(a) * r, 1)
p.shade(STEEL, 0.08, 7); save('mag_mg', p, (0, 0))

# ---------- дульные: крепление — левая середина (у дула) ----------
def can(w, h, bands, pal, seed):
    p = Pic(w, h); p.rect(0, 1, 2, h - 2, 1); p.rect(2, 0, w - 2, h, 2)
    for b in bands: p.rect(b, 0, 1, h, 1)
    p.rect(w - 1, 1, 1, h - 2, 0)
    for x in range(3, w - 2): p.put(x, 1, 3)
    p.shade(pal, 0.05, seed); return p
for id, w, h, bands, seed in (('sup_p', 22, 5, (6, 15), 11), ('sup_smg', 27, 6, (7, 14, 21), 12), ('sup_r', 36, 7, (8, 17, 26, 31), 13)):
    pic = can(w, h, bands, STEEL, seed); save(id, pic, (0, h // 2))
def brake(w, h, ports, pal, seed, slant=0, slots=False):
    p = Pic(w, h); p.rect(0, 1, 2, h - 2, 1)
    p.poly([(2, 0), (w - slant, 0), (w, h), (2, h)], 2)
    for x in ports:
        if slots: p.rect(x, 1, 1, h - 2, None)
        else: p.rect(x, 0, 2, 2, 0)
    p.shade(pal, 0.04, seed)
    for y in range(h):
        for x in ports:
            if slots and 0 < y < h - 1: p.px[y][x] = None
    return p
save('comp_p', brake(9, 4, (3, 6), STEEL, 21), (0, 2))
save('comp_smg', brake(11, 5, (3, 6, 8), STEEL, 22), (0, 2))
save('comp_mg', brake(13, 5, (3, 6, 9), STEEL, 23, slant=2), (0, 2))
save('comp_r', brake(15, 4, (4, 7, 10, 13), STEEL, 24, slots=True), (0, 2))

# ---------- пистолетные фонарь и ЛЦУ: крепление — середина верхнего края (защёлка на рамку) ----------
p = Pic(15, 6); p.rect(3, 0, 8, 1, 1); p.rect(0, 1, 15, 4, 2); p.rect(12, 0, 3, 6, 2); p.rect(4, 5, 4, 1, 1)
p.shade(STEEL, 0.04, 31)
for y in range(1, 5): p.px[y][14] = (232, 224, 160)
save('tlight_p', p, (7, 0))
p = Pic(12, 5); p.rect(2, 0, 7, 1, 1); p.rect(0, 1, 12, 3, 2); p.rect(4, 4, 3, 1, 1)
p.shade(STEEL, 0.04, 32); p.px[2][11] = (255, 42, 42); p.px[2][10] = (140, 30, 30)
save('laser_p', p, (6, 0))

print('const MODA = ' + json.dumps(MODA, separators=(',', ':')) + ';')
