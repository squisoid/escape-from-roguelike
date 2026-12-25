# Предметы для мест и домов (img/world/i_*, n_*, s_*): режет листы из Gemini. Сами листы — item-style/obj-*.png в файлах проекта, 1152x864.
# Запуск: python3 tools/cut_props.py ПАПКА_С_ЛИСТАМИ [имена]   — без имён режутся все. Ширина в точках: 25,6 точки на метр, 32 на клетку.
import sys, os
import numpy as np
from PIL import Image
from cut_world import unpink, save
from cut_items import cut
SHEETS = {
    'obj-1-furniture': (4, 3, [('i_bed', 60), ('i_sofa', 64), ('i_stove', 29), ('i_wardrobe', 46), ('i_table', 54), ('i_tv', 38), ('i_books', 44), ('i_sink', 30), ('i_oven', 66), ('i_cooler', 34), ('i_counter', 62), ('i_clothes', 60)]),
    'obj-2-workshop': (4, 3, [('i_lathe', 92), ('i_press', 54), ('i_bench', 64), ('i_panel', 60), ('i_rack', 90), ('i_boxes', 60), ('i_bunk', 64), ('i_lockers', 56), ('i_rifles', 46), ('i_map', 62), ('i_ticket', 92), ('i_mannequin', 20)]),
    'obj-3-yard': (4, 3, [('n_planter', 46), ('n_atm', 30), ('n_tribune', 100), ('s_bench', 46), ('s_stall0', 74), ('s_stall1', 74), ('s_pump', 34), ('s_swing', 76), ('s_slide', 72), ('s_sandbox', 72), ('s_sand', 84), ('s_coal', 100)]),
    'obj-4-industry': (4, 3, [('i_seats', 64), ('n_forklift', 80), ('n_reel', 46), ('n_gas', 38), ('n_compressor', 72), ('n_trafo', 86), ('n_cubes', 86), ('n_outhouse', 46), ('n_hive', 36), ('n_woodpile', 66), ('n_scare', 50), ('n_boat', 90)]),
    'obj-5-street': (4, 3, [('n_phone', 36), ('n_trash', 26), ('n_column', 42), ('n_anchor', 48), ('n_net', 68), ('n_kitchen', 78), ('n_ammo', 58), ('n_clock', 46), ('n_hydrant', 54), ('n_luggage', 68), ('n_wheels', 72), ('n_umbrella', 70)]),
    'obj-6-camp': (4, 3, [('s_grave0', 34), ('s_grave1', 34), ('s_grave2', 34), ('s_planks', 80), ('s_shelf0', 64), ('s_shelf1', 64), ('s_statue', 56), ('s_tent0', 68), ('s_tent1', 68), ('s_fountain', 108), ('s_radar', 118), ('s_tractor', 92)]),
    'obj-7-vehicles': (3, 2, [('n_tram', 214), ('n_ural', 178), ('n_van', 116), ('n_ship', 134), ('n_howitzer', 136), ('n_carousel', 108)]),
    'obj-8-big': (3, 2, [('s_canopy', 244), ('s_crane', 190), ('s_flag', 84), ('s_mtent', 128), ('s_tank0', 130), ('i_sched', 68)]),
    'obj-9-command': (3, 2, [('c_uaz', 104), ('c_truck', 164), ('c_crater', 112), ('c_desk', 62), ('c_safe1', 38), ('c_rug', 120)]),
    'obj-10-office': (4, 3, [('c_safe0', 38), ('c_chair', 28), ('c_trophy', 34), ('c_banner', 32), ('c_coat', 28), ('c_map', 46), ('c_side', 24), ('c_books', 46), ('c_boxes', 56), ('c_debris', 58), ('c_tyre', 32), ('c_sign', 28)]),
}
PALE = 's_shelf0', 's_shelf1', 'i_bed', 'i_cooler', 'i_oven', 'i_stove', 'n_planter', 's_canopy', 's_tank0'  # белое на листе в тёмном мире светится: приглушить
def islands(on):                                               # связные куски рисунка: номер куска в каждой точке, 0 — фон
    h, w = on.shape; lab = np.zeros((h, w), int); n = 0
    for sy, sx in zip(*np.where(on)):
        if lab[sy, sx]: continue
        n += 1; Q = [(sy, sx)]; lab[sy, sx] = n
        while Q:
            y, x = Q.pop()
            for v in range(max(0, y - 1), min(h, y + 2)):
                for u in range(max(0, x - 1), min(w, x + 2)):
                    if on[v, u] and not lab[v, u]: lab[v, u] = n; Q.append((v, u))
    return lab, n
def pieces(sheet, cols, rows):                                 # предмет может вылезти за свою клетку: каждый кусок целиком идёт в ту клетку, где его середина
    a = np.asarray(sheet).astype(int); lab, n = islands(~((a[..., 0] - a[..., 1] > 45) & (a[..., 2] - a[..., 1] > 45))); H, W = lab.shape
    ys, xs = np.nonzero(lab); k = lab[ys, xs]; m = np.bincount(k, minlength=n + 1); home = np.zeros(n + 1, int) - 1
    cy, cx = np.bincount(k, ys, n + 1) / np.maximum(m, 1), np.bincount(k, xs, n + 1) / np.maximum(m, 1)
    ok = m > 5; home[ok] = (cy[ok] * rows // H * cols + cx[ok] * cols // W).astype(int)
    for i in range(cols * rows): home[(home == i) & (m < m[home == i].max() * .004)] = -1                                       # соринки листа растягивают рамку и сбивают размер
    own = home[lab]; out = []
    for i in range(cols * rows):
        q = own == i; y, x = np.where(q); b = np.where(q[..., None], a, (255, 0, 255))
        near = q.copy()
        for _ in range(4): z = np.pad(near, 1); near = near | z[:-2, 1:-1] | z[2:, 1:-1] | z[1:-1, :-2] | z[1:-1, 2:]
        b = np.where(near[..., None] & (own < 0)[..., None], a, b)  # родная кайма нужна, чтобы вычесть пурпур
        out.append(Image.fromarray(b[max(0, y.min() - 12):y.max() + 13, max(0, x.min() - 12):x.max() + 13].astype('uint8')))
    return out
def tidy(im):                                                  # после уменьшения от верёвок остаются отдельные крошки: убрать всё мельче 3% предмета
    a = np.asarray(im).copy(); lab, n = islands(a[..., 3] > 0); m = np.bincount(lab.ravel()); a[(m[lab] < max(14, m[1:].max() * .03))] = 0
    return Image.fromarray(a, 'RGBA').crop(Image.fromarray(a, 'RGBA').getbbox())
if __name__ == '__main__':
    only = sys.argv[2:]
    for f, (cols, rows, L) in SHEETS.items():
        p = os.path.join(sys.argv[1], f + '.png')
        if not os.path.exists(p): print('нет листа', f); continue
        sheet = Image.open(p).convert('RGB').crop((0, 0, 1152, 864))
        a = np.asarray(sheet).copy(); a[-3:] = a[:, -3:] = (255, 0, 255); sheet = Image.fromarray(a)  # край снимка
        P = pieces(sheet, cols, rows)
        for i, (n, w) in enumerate(L):
            if only and n not in only: continue
            src = unpink(P[i]); im = cut(src, 200); im = tidy(cut(src, round(w * max(1, im.height / im.width)), thin=72))  # размер задан по ширине
            if n in ('n_clock', 'n_hydrant', 's_flag'):        # столб сбоку: основание должно стоять посередине картинки
                xs = np.where(np.asarray(im)[-6:, :, 3].any(0))[0]; c = (xs[0] + xs[-1] + 1) / 2; W = round(2 * max(c, im.width - c)); o = Image.new('RGBA', (W, im.height)); o.paste(im, (round(W / 2 - c), 0)); im = o
            if n in PALE: b = np.asarray(im).astype(float); b[..., :3] *= (.8, .8, .77); im = Image.fromarray(b.astype('uint8'), 'RGBA')
            save(im, n)
            if n == 's_tank0':                                 # второй бак — тот же, но зеленоватый
                b = np.asarray(im).astype(float); b[..., :3] *= (.8, .98, .86); save(Image.fromarray(b.clip(0, 255).astype('uint8'), 'RGBA'), 's_tank1')
