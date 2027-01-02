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
    'quest-3': (4, 2, [('q_valve', 62), ('q_valve_on', 62), ('q_panel', 60), ('q_panel_on', 60), ('q_server', 34), ('q_server_on', 34), ('q_jam', 42), ('q_jam_on', 42)]),
    'quest-4': (4, 1, [('q_buoy', 50), ('q_buoy_on', 50), ('q_tap', 50), ('q_tap_on', 54)]),
    'quest-5': (4, 2, [None, None, ('q_meet', 32), ('q_ant', 38), ('q_ant_on', 46), None, ('q_crater', 84), None]),
    'quest-items': (4, 2, [None, ('q_charge', 24), None, None, None, None, None, None]),  # остальные клетки — иконки, tools/cut_items.py
    'quest-radio': (3, 1, [('q_radio', 63), ('q_radio_gen', 74), ('q_radio_on', 74)]),
    'small-items': (4, 3, [('b_tr_zone', 14), ('b_tr_forest', 16), ('b_tr_city', 10), ('b_tr_port', 13), ('b_tr_military', 9), ('b_tr_rail', 10), ('b_tr_mall', 14), None, None, None, None, None]),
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
def load(d, f): im = Image.open(os.path.join(d, f + '.png')).convert('RGB'); return im.crop((0, 0, 1152, min(864, im.height)))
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
def depot(d):                                                  # одни ворота с тепловозом в полный рост (нос вдвое выше человека с лишним); боковые пристройки срезаны
    a = np.asarray(load(d, 'depot-2')).copy(); m = Image.new('L', (1152, 864)); ImageDraw.Draw(m).polygon([(574, 24), (886, 138), (908, 362), (893, 366), (897, 752), (802, 752), (802, 782), (348, 782), (348, 752), (255, 752), (259, 366), (242, 362), (266, 138)], 255)
    a[np.asarray(m) == 0] = (255, 0, 255); a[738:, 462:690] = (255, 0, 255)                                         # рельсы дорисует ветка
    im = tidy(cut(unpink(Image.fromarray(a)), 290)); g = ImageDraw.Draw(im)
    F = {'Д': '01110 01010 01010 01010 01010 11111 10001', 'Е': '11111 10000 10000 11110 10000 10000 11111', 'П': '11111 10001 10001 10001 10001 10001 10001', 'О': '01110 10001 10001 10001 10001 10001 01110'}
    for i, c in enumerate('ДЕПО'):                             # надпись на пустой табличке
        for y, r in enumerate(F[c].split()):
            for x, b in enumerate(r):
                if b == '1': g.point((im.width // 2 - 13 + i * 7 + x, 122 + y), (222, 222, 212, 255))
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
def cache(d):                                                  # дыра в цоколе: низ стены на 24-й точке; во второй картинке внутри свёрток
    a = np.asarray(load(d, 'quest-5').crop((948, 408, 1060, 546))).copy(); m = Image.new('L', (112, 138)); ImageDraw.Draw(m).polygon([(30, 8), (62, 2), (70, 12), (92, 14), (94, 40), (108, 44), (106, 92), (94, 98), (92, 128), (56, 134), (50, 126), (24, 124), (20, 98), (6, 92), (8, 50), (22, 44)], 255)
    a[np.asarray(m) == 0] = (255, 0, 255); k = tidy(cut(Image.fromarray(a), 22)); p = tidy(cut(unpink(load(d, 'quest-items').crop((880, 40, 1130, 260))), 11))
    for n in ('q_cache', 'q_cache_on'):
        o = Image.new('RGBA', (k.width, 38)); o.paste(k, (0, 24 - k.height))
        if n == 'q_cache_on': o.alpha_composite(p, ((k.width - p.width) // 2, 21 - p.height))
        v = np.asarray(o).astype(float); v[..., :3] *= .8; put(Image.fromarray(v.astype('uint8'), 'RGBA'), n)
def buoy_fire(im):                                             # тот же маяк, но вместо голубой лампы внутри огонь
    a = np.asarray(im).astype(float); h = np.arange(a.shape[0])[:, None]; l = a[..., :3].mean(2); k = ((a[..., 2] - a[..., 0] + 6) / 30).clip(0, 1) * (h < 46) * (l > 40)
    q = (l / 255)[..., None] ** np.array([.62, 1.15, 2.6]) * np.array([250, 205, 150]); a[..., :3] += (q - a[..., :3]) * k[..., None]
    return Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGBA')
def beds(d):                                                   # грядки двора, пашня, рельсы в асфальте
    s = load(d, 'beds')
    for i, (y0, y1) in enumerate(((18, 152), (172, 314), (336, 476))):    # середина листа пропущена: грядка короче, растения крупнее
        c = Image.new('RGB', (640, y1 - y0)); c.paste(s.crop((8, y0, 448, y1)), (0, 0)); c.paste(s.crop((944, y0, 1144, y1)), (440, 0)); a = np.asarray(soft(unpink(c), 192, 42, .45, 1)).astype(float); a[..., :3] *= .9; put(Image.fromarray(a.astype('uint8'), 'RGBA'), 'n_bed%d' % i)
    a = tone(np.asarray(s.crop((0, 506, 1150, 610)).resize((486, 44), Image.BOX)).astype(float), hx('3a4047'), 1.5); k = np.minimum(np.arange(44), np.arange(44)[::-1]).clip(0, 9) / 9 * 255
    put(Image.fromarray(np.dstack([a, np.repeat(k[:, None], 486, 1)]).clip(0, 255).astype('uint8'), 'RGBA'), 'g_tram')
    put(img(np.asarray(load(d, 'field').crop((0, 0, 576, 288)).resize((192, 96), Image.BOX)).astype(float) * .85), 'g_field')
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
        P = pieces(Image.fromarray(a), cols, rows)
        for q, p in zip(L, P):
            if not q or not ok(q[0]): continue
            n, w = q; im = sprite(unpink(p), w)
            if n.startswith('q_tap'):                          # ствол посередине картинки: провода и дверца торчат в разные стороны
                x = np.where(np.asarray(im)[round(im.height * .55), :, 3])[0]; x = (x[0] + x[-1]) // 2; h = max(x, im.width - x); o = Image.new('RGBA', (h * 2, im.height)); o.paste(im, (h - x, 0)); im = o
            if n == 'q_radio': o = Image.new('RGBA', (76, im.height)); o.paste(im); im = o    # без генератора справа пусто: шкаф не должен прыгать
            if n.startswith(('h_', 'q_radio', 'q_tap')) and n not in ('h_tv', 'h_star', 'h_fan', 'h_booth', 'h_chimney'): a = np.asarray(im).astype(float); a[..., :3] *= .8; im = Image.fromarray(a.astype('uint8'), 'RGBA')  # светлое в тёмном мире светится
            put(im, n)
            if n == 'q_buoy_on': put(buoy_fire(im), 'q_buoy_fire')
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
    for n, f in (('h_door', doors), ('w_comms', comms), ('depot', depot), ('h_sky', parts), ('b_cat0', small), ('h_cuts', cuts), ('n_bed0', beds), ('q_cache', cache)):
        if ok(n) and os.path.exists(os.path.join(d, {'h_door': 'house-2-doors-roof', 'w_comms': 'wagon-comms', 'depot': 'depot-2', 'h_sky': 'parts-2', 'b_cat0': 'base-small', 'h_cuts': 'cut-windows-h', 'n_bed0': 'beds', 'q_cache': 'quest-5'}[n] + '.png')): f(d)
