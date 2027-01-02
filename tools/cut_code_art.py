# То, что раньше рисовалось кодом: детали домов, предметы заданий, вагоны, мелочи базы, полы, вода и щебень. Режет листы из Gemini.
# Листы 1152x864 — item-style/ в файлах проекта. Запуск: python3 tools/cut_code_art.py ПАПКА_С_ЛИСТАМИ [имена]
# Число у имени — ширина в точках (32 на клетку, 25,6 на метр); пара чисел — ширина и высота.
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from cut_world import unpink, wrap, tone, img, hx, OUT
from cut_items import cut
from cut_props import pieces, tidy
BASE = os.path.join(OUT, '..', 'base')
SHEETS = {
    'house-1-windows': (4, 3, [('h_glass', 34), ('h_curtain', 34), ('h_broken', 34), ('h_board', 34), ('h_open', 34), ('h_vglass', 38), ('h_vboard', 38), ('h_vopen', 38), ('h_factory', (46, 52)), ('h_slit', 44), ('h_balc0', 48), ('h_balc1', 48)]),
    'house-2-doors-roof': (4, 3, [None, None, ('h_canopy', 86), None, ('h_booth', 44), ('h_vent', 24), ('h_tv', 40), ('h_chimney', 26), ('h_fan', 26), ('h_pipe', 15), ('h_star', 22), ('h_clock', 26)]),
    'quest-1': (4, 3, [('q_valve', 62), ('q_valve_on', 62), ('q_panel', 60), ('q_panel_on', 60), ('q_server', 34), ('q_server_on', 34), ('q_jam', 46), ('q_jam_on', 46), ('q_buoy', 40), ('q_buoy_on', 40), ('q_fire', 50), ('q_fire_on', 50)]),
    'quest-2': (4, 2, [('q_radio', 72), ('q_radio_gen', 92), ('q_radio_on', 92), ('q_ant_on', 50), ('q_tap', 72), ('q_tap_on', 72), ('q_meet', 34), ('q_ant', 36)]),
    'small-items': (4, 3, [('b_tr_zone', 14), ('b_tr_forest', 16), ('b_tr_city', 10), ('b_tr_port', 13), ('b_tr_military', 9), ('b_tr_rail', 10), ('b_tr_mall', 14), ('q_charge', 22), ('q_crater', 84), ('q_cache', 20), ('q_cache_on', 20), None]),
    'base-small': (4, 3, [('b_stool', 22), ('b_chest', 46), ('b_guitar', 22), ('b_bag', 20), None, None, ('b_target0', 31), ('b_target1', 31), ('b_sofa', 96), ('b_wardrobe', 56), None, None]),
    'wagons-1': (2, 3, [('w_box0', 224), ('w_box1', 224), ('w_coal', 224), ('w_logs', 224), ('w_btr', 224), ('w_flat', 224)]),
}
# бесшовные поверхности: лист, сетка, номер, размер плитки до сшивки, нахлёст, цвет, контраст
TEX = {
    't_slate': ('house-tex', 2, 2, 0, (240, 180), 0, None, 1), 't_siding': ('house-tex', 2, 2, 1, (220, 165), 0, None, 1), 't_felt': ('house-tex', 2, 2, 2, (264, 198), 20, '3a3d40', 1.1), 't_plaster': ('house-tex', 2, 2, 3, (240, 180), 24, None, 1),
    'g_water': ('ground-2', 2, 3, 0, (288, 144), 28, '1f3947', .9), 'g_gravel': ('ground-2', 2, 3, 1, (230, 115), 14, '4b4946', .95),
}
FLOOR = {'f_steel': (2, (256, 128), '454b52', .85), 'f_tile': (3, (128, 64), '727f79', .7), 'f_wood': (4, (256, 128), '5c4632', .85), 'f_slab': (5, (256, 128), '4e5257', .75)}
def put(im, name, folder=None):
    folder = folder or (BASE if name.startswith(('b_', 'f_')) else OUT); im.save(os.path.join(folder, name + '.png')); print(name, im.size)
def load(d, f): return Image.open(os.path.join(d, f + '.png')).convert('RGB').crop((0, 0, 1152, 864))
def sprite(src, w):
    if isinstance(w, tuple): src = src.crop(cut(src, max(src.size)) and src.getbbox()); b = np.asarray(src).astype(int); q = ~((b[..., 0] - b[..., 1] > 45) & (b[..., 2] - b[..., 1] > 45)); y, x = np.where(q); src = src.crop((x.min(), y.min(), x.max() + 1, y.max() + 1)).resize((500, round(500 * w[1] / w[0])), Image.LANCZOS); w = w[0]
    im = cut(src, 200); return tidy(cut(src, round(w * max(1, im.height / im.width)), thin=72))
def doors(d):                                                  # проём 64x52 точки с рамой; боковой навес
    s = load(d, 'house-2-doors-roof'); B = lambda *v: s.crop([round(q * 1152 / 1500) for q in v])
    for n, x in (('h_door', 48), ('h_lock', 423)):
        a = np.asarray(B(x + 14, 60, x + 266, 321).resize((86, 62), Image.BOX)).astype(float); a *= .8; a[[0, -1]] = a[:, [0, -1]] = (15, 16, 19)
        put(img(a), n)
def comms(d):                                                  # вагон связи: на листе дверь левее, чем в игре, — кузов собирается из кусков, тележки не тянутся
    s = load(d, 'wagon-comms'); K = 352 / 870
    def part(x0, x1, y0, y1, w, h): return np.asarray(cut0(s.crop((x0, y0, x1, y1)), w, h))
    def cut0(c, w, h):                                         # как cut(), но без обрезки по рисунку
        a = np.asarray(unpink(c)).astype(float); q = ~((a[..., 0] - a[..., 1] > 45) & (a[..., 2] - a[..., 1] > 45)); m = Image.fromarray(np.dstack([a * q[..., None], q * 255]).astype('uint8'), 'RGBA')
        z = [np.asarray(v.resize((w, h), Image.BOX)).astype(float) for v in m.split()]; on = z[3] > 100
        return Image.fromarray(np.dstack([np.dstack(z[:3]) / np.maximum(z[3], 1)[..., None] * 255 * on[..., None], on * 255]).clip(0, 255).astype('uint8'), 'RGBA')
    for n, top, mid, bot, y0 in (('w_comms', 26, 372, 434, 26), ('w_comms_in', 488, 754, 816, 26)):
        im = Image.new('RGBA', (352, 168)); H = 140 if n == 'w_comms' else 114; Y = 168 - 28 - H
        im.paste(cut0(s.crop((140, mid, 1010, bot)), 352, 28), (0, 140))
        a = np.asarray(im).copy(); a[143:, 216:248] = 0; im = Image.fromarray(a)                                 # лесенка переезжает под дверь
        im.paste(cut0(s.crop((672, mid, 756, bot - 12)), 60, 23), (226, 140))
        if n == 'w_comms':
            for x0, x1, X, w in ((140, 645, 0, 214), (645, 782, 214, 84), (854, 1010, 298, 54)): im.paste(cut0(s.crop((x0, top, x1, mid)), w, H), (X, Y))
        else: im.paste(cut0(s.crop((144, top, 1006, mid)), 352, H), (0, Y))
        if n == 'w_comms': a = np.asarray(im).copy(); a[87:133, 227:285] = 0; im = Image.fromarray(a)  # в проём видно, кто внутри
        put(im, n)
def depot(d):
    s = load(d, 'depot').crop((94, 80, 1058, 787)); im = tidy(cut(unpink(s), 254)); g = ImageDraw.Draw(im)
    F = {'Д': '01110 01010 01010 01010 01010 11111 10001', 'Е': '11111 10000 10000 11110 10000 10000 11111', 'П': '11111 10001 10001 10001 10001 10001 10001', 'О': '01110 10001 10001 10001 10001 10001 01110'}
    for i, c in enumerate('ДЕПО'):                             # надпись на пустой табличке
        for y, r in enumerate(F[c].split()):
            for x, b in enumerate(r):
                if b == '1': g.point((116 + i * 7 + x, 83 + y), (222, 222, 212, 255))
    put(im, 'depot')
def small(d):                                                  # кот: оба кадра в одной рамке, чтобы двигался только хвост; лампа без подвесов
    s = load(d, 'base-small')
    for i in (0, 1):
        a = np.asarray(soft(unpink(s.crop((38 + i * 288, 376, 246 + i * 288, 508))), 38, 24, .5)).copy(); on = np.pad(a[..., 3] > 0, 1); a = np.pad(a, ((1, 1), (1, 1), (0, 0)))
        rim = ~on & (np.roll(on, 1, 0) | np.roll(on, -1, 0) | np.roll(on, 1, 1) | np.roll(on, -1, 1)); a[on, 3] = 255; a[rim] = (20, 16, 16, 255); put(Image.fromarray(a), 'b_cat%d' % i)
    put(soft(s.crop((598, 706, 842, 742)), 32, 8, .5), 'b_lamp')
def soft(c, w, h, low=.08, pink=0):                                             # тонкая сетка: доля фона становится прозрачностью
    a = np.asarray(c).astype(float); k = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]).clip(0, 255) / 255; k = np.where(k > .12, k, 0); on = 1 - k; rgb = (a - k[..., None] * np.array([255, 0, 255])).clip(0, 255)
    z = np.dstack([np.asarray(Image.fromarray(v.astype('float32'), 'F').resize((w, h), Image.BOX)) for v in (*np.moveaxis(rgb, 2, 0), on)]); al = z[..., 3]; z[..., :3] /= np.maximum(al, .02)[..., None]
    if pink: z[..., 0] = np.minimum(z[..., 0], z[..., 1] * 1.22); z[..., 2] = np.minimum(z[..., 2], z[..., 1])      # на краях остаётся розовый отсвет
    z[..., 3] = np.where(al > .75, 1, np.where(al < low, 0, al ** .75)) * 255; return Image.fromarray(z.clip(0, 255).astype('uint8'), 'RGBA')
def cuts(d):                                                   # окна в срезе стены: шесть видов; сверху — стена вдоль экрана (32x20), снизу — сверху вниз (20x32)
    im = Image.new('RGBA', (192, 52)); H, V = load(d, 'cut-windows-h'), load(d, 'cut-windows-v')
    for i in range(6):
        x, y = i % 3 * 384, i // 3 * 384
        im.paste(soft(H.crop((x + 50, y + 143, x + 334, y + 278)), 32, 20, .3, 1), (i * 32, 0)); im.paste(soft(V.crop((x + 126, y + 84, x + 258, y + 336)), 20, 32, .3, 1), (i * 32, 20))
    a = np.asarray(im).astype(float); a[..., :3] = ((a[..., :3] - 105) * 1.55 + 78).clip(12, 205)    # подоконник темнее крыши стены, рама светлее
    a[[0, 19]] = (15, 16, 19, 255); a[20:, [i * 32 + k for i in range(6) for k in (0, 19)]] = (15, 16, 19, 255); put(Image.fromarray(a.astype('uint8'), 'RGBA'), 'h_cuts')
def parts(d):                                                  # рельсы, мостки, фонарь цеха, сетка забора, стена базы, дверь в срезе стены
    s = load(d, 'parts-2'); a = np.asarray(s)
    put(soft(s.crop((40, 64, 454, 224)), 130, 29, .45, 1), 'g_track')  # 10 шпал, период 13 точек
    k = soft(s.crop((774, 44, 954, 252)), 40, 46, .45, 1); im = Image.new('RGBA', (40, 92)); im.paste(k, (0, 0)); im.paste(k, (0, 46)); put(im, 'ex_deck')
    put(cut(unpink(s.crop((30, 370, 546, 496))), 138), 'h_sky')
    put(soft(s.crop((611, 338, 853, 534)), 64, 57, .08, 1), 'h_fence')
    put(s.crop((801, 619, 926, 824)).resize((28, 28), Image.BOX), 'h_leaf')
    for h in (28, 44): put(img(wrap(np.asarray(s.crop((40, 619, 536, 822)).resize((144, h), Image.BOX)).astype(float)[np.r_[0:h, 0:16]], 16) * .7), 'f_wall%d' % h)
if __name__ == '__main__':
    d, only = sys.argv[1], sys.argv[2:]; ok = lambda n: not only or n in only
    for f, (cols, rows, L) in SHEETS.items():
        if not os.path.exists(os.path.join(d, f + '.png')) or not any(q and ok(q[0]) for q in L): continue
        a = np.asarray(load(d, f)).copy(); a[-3:] = a[:, -3:] = (255, 0, 255)
        if f == 'quest-2': a = np.vstack([a, np.full((286, 1152, 3), (255, 0, 255), 'uint8')])  # верхний ряд выше нижнего
        P = pieces(Image.fromarray(a), cols, rows)
        for q, p in zip(L, P):
            if not q or not ok(q[0]): continue
            n, w = q; im = sprite(unpink(p), w)
            if n.startswith('q_tap'):                          # столб обрезан краем листа: дотянуть ствол до земли
                a = np.asarray(im); k = a[-24:-6]; im = Image.fromarray(np.vstack([a[:-4], k, k[::-1], k, a[-4:]]))
            if n.startswith(('h_', 'q_radio')) and n not in ('h_tv', 'h_star', 'h_fan', 'h_booth', 'h_chimney'): a = np.asarray(im).astype(float); a[..., :3] *= .8; im = Image.fromarray(a.astype('uint8'), 'RGBA')  # светлое в тёмном мире светится
            if n.startswith('q_cache'): a = np.asarray(im).astype(float); a[..., :3] *= .75; o = Image.new('RGBA', (im.width, 38)); o.paste(Image.fromarray(a.astype('uint8'), 'RGBA'), (0, 24 - im.height)); im = o  # дыра в цоколе: низ стены на 24-й точке
            put(im, n)
            if n == 'h_factory': a = np.asarray(im).copy(); a[19:44, 24:] = a[19:44, 23::-1]; put(Image.fromarray(a), 'h_factory1')  # без фанеры
    for n, (f, cols, rows, i, size, lap, col, con) in TEX.items():
        if not ok(n): continue
        s = load(d, f); w, h = s.width / cols, s.height / rows; x, y = i % cols * w, i // cols * h
        a = np.asarray(s.crop([round(v) for v in (x + 2, y + 2, x + w - 2, y + h - 2)]).resize(size, Image.BOX)).astype(float)
        if n == 'g_water': a *= (a.mean((0, 1)) / a.mean(1, keepdims=True))            # на листе вода темнеет книзу
        if lap: a = wrap(a, lap)
        put(img(tone(a, hx(col), con) if col else a), n)
    for n, (i, size, col, con) in FLOOR.items():
        if not ok(n): continue
        s = load(d, 'ground-2'); x, y = i % 2 * 576, i // 2 * 288
        put(img(tone(np.asarray(s.crop((x, y, x + 576, y + 288)).resize(size, Image.BOX)).astype(float), hx(col), con)), n, BASE)
    for n, f in (('h_door', doors), ('w_comms', comms), ('depot', depot), ('h_sky', parts), ('b_cat0', small), ('h_cuts', cuts)):
        if ok(n) and os.path.exists(os.path.join(d, {'h_door': 'house-2-doors-roof', 'w_comms': 'wagon-comms', 'depot': 'depot', 'h_sky': 'parts-2', 'b_cat0': 'base-small', 'h_cuts': 'cut-windows-h'}[n] + '.png')): f(d)
