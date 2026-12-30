# Вертолёт, гнёзда с «Утёсами» и аэродром (src/heli.js): img/world/h_*.png, 2 точки картинки на пиксель мира.
# Запуск: python3 tools/cut_heli.py ПАПКА_С_ЛИСТАМИ   (листы Gemini: heli-1, heli-2, heli-3, heli-rpg-1, heli-rpg-2)
# Целый и подбитый вертолёт режутся одной рамкой, чтобы не прыгал при смене. Печатает места винтов для HROT в heli.js.
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_world import unpink, OUT
MG, LINE, DARK = (255, 0, 255), (15, 16, 19), (20, 20, 22)
SRC = sys.argv[1]
def opn(n):                                                    # по краю листа осталась тёмная рамка от окна Gemini
    a = np.asarray(Image.open(os.path.join(SRC, n + '.png')).convert('RGB')).copy(); a[:4] = a[-4:] = MG; a[:, :4] = a[:, -4:] = MG; return Image.fromarray(a)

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

def save(im, n): im.save(os.path.join(OUT, n + '.png')); print(n, im.size)
def tight(im):
    q = (np.asarray(im) != MG).any(2); ys, xs = np.where(q); x0, x1 = np.percentile(xs, [.05, 99.95]).astype(int); y0, y1 = np.percentile(ys, [.05, 99.95]).astype(int)
    return im.crop((x0 - 4, y0 - 4, x1 + 5, y1 + 5))
def piece(sheet, box, w, n, **o): m = tight(unpink(sheet.crop(box))); save(crumbs(shrink(m, w / m.width, **o)), n)

A, B, C = opn('heli-1'), opn('heli-2'), opn('heli-3')
# ---------- Вертолёт ----------
K = .5556; F = (12, 150, 570, 340)
for i, n in ((0, 'h_side'), (576, 'h_side2')):
    m = np.asarray(unpink(A.crop((F[0] + i, F[1], F[2] + i, F[3])))).copy()
    if i: q = m[100:140, 340:385]; q[(q == MG).all(2)] = DARK    # выбитая дверь: внутри темно, а не небо насквозь
    save(crumbs(shrink(Image.fromarray(m), K, dim=.92)), n)
cx, cy = (F[0] + F[2]) / 2, (F[1] + F[3]) / 2
print('  винт', round((341 - cx) * K / 2, 1), round((184 - cy) * K / 2, 1), 'хвост', round((44 - cx) * K / 2, 1), round((192 - cy) * K / 2, 1), 'дуло', round((556 - cx) * K / 2, 1), round((308 - cy) * K / 2, 1))
piece(A, (40, 440, 540, 850), 136, 'h_front', dim=.92); piece(A, (580, 560, 1152, 850), 300, 'h_wreck', sat=.6, dim=.6)
# ---------- Гнездо: тренога ниже, чтобы ствол был на высоте рук ----------
def nest(box, n, low):
    m = np.asarray(unpink(B.crop(box))).copy()
    if low:
        x0, x1, y0, y1 = 138, 246, 138, 262; t = Image.fromarray(m[y0:y1, x0:x1].copy()); m[y0:y1, x0:x1] = MG; h = round((y1 - y0) * .58)
        m[y1 - h:y1, x0:x1] = np.asarray(t.resize((x1 - x0, h), Image.NEAREST))
    m = tight(Image.fromarray(m)); save(crumbs(shrink(m, 92 / m.width, dim=.9)), n)
nest((0, 0, 384, 432), 'h_nest', True)
# ---------- Винты и ракета ----------
for i, n in (((768, 0, 1152, 432), 'h_rotor0'), ((0, 432, 384, 864), 'h_rotor1')):   # вид почти с ребра: приплюснуть
    m = tight(unpink(B.crop(i))); m = m.resize((m.width, round(m.height * .36)), Image.NEAREST); save(shrink(m, 330 / m.width, dim=.8), n)
piece(B, (384, 432, 768, 864), 58, 'h_tail', dim=.8); piece(B, (768, 432, 1152, 864), 40, 'h_rocket')
# ---------- Аэродром ----------
piece(C, (0, 0, 440, 432), 384, 'h_hangar', dim=.8); piece(C, (460, 0, 700, 432), 112, 'h_tower', dim=.85); piece(C, (735, 0, 1152, 432), 264, 'h_plane', dim=.85)
piece(C, (0, 432, 480, 864), 180, 'h_fuel', dim=.85); piece(C, (520, 432, 768, 864), 84, 'h_sock', dim=.9); piece(C, (768, 432, 1152, 864), 54, 'h_ammo', dim=.9)

# ---------- Гранатомёт: ствол лежит с остальным оружием, ящик на землю ----------
m = tight(unpink(opn('heli-rpg-1'))); g = shrink(m, 212 / m.width); g.save(os.path.join(OUT, '..', 'guns', 'rpg.png')); print('rpg', g.size)
m = tight(unpink(opn('heli-rpg-2'))); save(crumbs(shrink(m, 72 / m.width, dim=.9)), 'h_rpg')
