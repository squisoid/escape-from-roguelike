# Режет листы мебели базы (пурпурный фон) в img/base/<имя>.png: 2 точки картинки на пиксель мира.
# Запуск: python3 tools/cut_base.py ПАПКА_С_ЛИСТАМИ   — листы лежат в файлах проекта, base/sheets
# Каждый предмет ищется в своей клетке сетки; ширина — в точках без контура, у всех уровней станции одинаковая.
import sys, os
import numpy as np
from PIL import Image, ImageEnhance
from cut_items import cut

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'base')
# лист: (колонки, ряды, [(имя, ширина в точках, None или доля ширины клетки x0..x1)])
SHEETS = {
    'workbench': (2, 2, [('workbench0', 98), ('workbench1', 98), ('workbench2', 98), ('workbench3', 98)]),
    'generator': (2, 2, [('generator0', 94), ('generator1', 94), ('generator2', 94), ('b_lathe', 66)]),
    'med': (2, 2, [('medstation0', 98), ('medstation1', 98), ('medstation2', 98), ('medstation3', 98)]),
    'range': (2, 2, [('range0', 98), ('range1', 94), ('range2', 94), ('b_kitchen', 94)]),
    'store': (3, 2, [('b_shelf', 56), ('b_crates', 62), ('b_safe', 34), ('b_junk', 58), ('b_tires', 44), None]),
    'comms': (3, 2, [('b_comms', 96), ('b_rack', 32), ('b_mast', 24), ('b_table', 74), None, ('b_curtain', 44)]),
    'wall': (3, 3, [('b_peg', 64), ('b_guns', 54), ('b_panel', 26), ('b_pipes', 78), ('b_map', 44), ('b_poster', 24), ('b_eyes', 24), ('b_shelfwall', 92), ('board', 62)]),
    'living': (3, 2, [None, ('b_bunk', 64), ('b_desk', 64), ('b_tv', 46), ('b_stove', 38), ('b_fridge', 32)]),
    'album': (1, 1, [('b_album', 54)]),
    'big': (2, 2, [('stash5', 92), None, None, None]),
}
# отдельные куски, которые не попадают в сетку: (лист, рамка в точках листа, имя, ширина)
EXTRA = [('store', (860, 590, 1220, 770), 'b_bags', 48), ('store', (860, 590, 1220, 770), 'b_bags2', 72),
         ('big', (40, 500, 540, 830), 'b_rug0', 160), ('big', (600, 540, 1130, 800), 'b_rug1', 156), ('big', (630, 40, 1100, 450), 'b_gate', 116),
         ('comms', (470, 540, 622, 795), 'b_barrel0', 24), ('comms', (626, 540, 780, 795), 'b_barrel1', 24)]

def save(im, name):
    im = ImageEnhance.Color(im).enhance(.82)  # чуть приглушить: в комнате свет тёплый, дерево уходит в рыжий
    im.save(os.path.join(OUT, name + '.png')); print(name, im.size)

def fit(cell, w):  # cut() мерит по длинной стороне, а здесь задана ширина
    probe = cut(cell, 400); k = (probe.width - 2) / max(probe.width - 2, probe.height - 2)
    return cut(cell, max(8, round(w / k)))

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); D = sys.argv[1]
    for sheet, (cols, rows, items) in SHEETS.items():
        path = os.path.join(D, sheet + '.png')
        if not os.path.exists(path): print('нет листа', sheet); continue
        im = Image.open(path).convert('RGB'); W, H = im.size
        for i, it in enumerate(items):
            if not it: continue
            c, r = i % cols, i // cols
            out = fit(im.crop((round(c * W / cols), round(r * H / rows), round((c + 1) * W / cols), round((r + 1) * H / rows))), it[1])
            if it[0] == 'stash5':  # шкафчики одинаковой ширины: меньше уровень — меньше шкафчиков
                for n in range(2, 6): save(out.crop((0, 0, 1 + round((out.width - 2) * n / 5) + (n == 5), out.height)), 'stash%d' % n)
            else: save(out, it[0])
    for sheet, box, name, w in EXTRA:
        im = Image.open(os.path.join(D, sheet + '.png')).convert('RGB').crop(box)
        if name == 'b_gate':  # створки ниже, чем на листе: стена бункера невысокая. Вынимаем две полосы с петлями, кратные шагу жёлто-чёрной разметки
            a = np.asarray(im); y = [0, 90, 152, 300, 362, a.shape[0]]
            im = Image.fromarray(np.vstack([a[y[0]:y[1]], a[y[2]:y[3]], a[y[4]:y[5]]]))
        out = fit(im, w); save(out, name)
        if name == 'b_rug1': r, g, b, a = out.split(); save(Image.merge('RGBA', (r, b, g, a)), 'b_rug2')  # третий коврик: тот же, перекрашен в синий
