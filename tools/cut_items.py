# Режет лист предметов (сетка COLSxROWS на пурпурном фоне #FF00FF) на иконки img/items/<id>.png в стиле стволов.
# Запуск: python3 tools/cut_items.py лист.png КОЛОНКИ РЯДЫ id1:размер id2:размер ...   (размер — длинная сторона в точках, «-» вместо id — пропустить;
# id:размер:rrggbb — покрасить белую бирку ключа)
import sys, os
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'items')
LINE = (15, 16, 19)

def cut(cell, size, tag=None, thin=110):                      # thin — сколько точки должно быть закрыто рисунком: меньше — целее тонкие прутья
    a = np.asarray(cell.convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    solid = ~((r - g > 45) & (b - g > 45))                    # всё пурпурное, включая кайму, — фон
    near = ~solid                                             # полоса в 3 точки у фона
    for _ in range(3):
        n = near.copy(); n[1:] |= near[:-1]; n[:-1] |= near[1:]; n[:, 1:] |= near[:, :-1]; n[:, :-1] |= near[:, 1:]; near = n
    sp = np.clip(np.minimum(r, b) - g, 0, None) * near        # пурпурный отсвет на контуре
    a = np.dstack([r - sp, g, b - sp])
    if tag:                                                   # бирка на ключе: светлые бесцветные точки справа красятся в цвет tag
        lum = a.mean(2); on = solid & (lum > 125) & (a.max(2) - a.min(2) < 75) & (np.arange(a.shape[1]) > a.shape[1] * .51)
        a[on] = (lum[on][:, None] / 235 * np.array([int(tag[i:i + 2], 16) for i in (0, 2, 4)])).clip(0, 255)
    ys, xs = np.where(solid)
    # одиночные точки мусора у краёв не должны растягивать рамку
    x0, x1 = np.percentile(xs, [.05, 99.95]).astype(int); y0, y1 = np.percentile(ys, [.05, 99.95]).astype(int)
    a, solid = a[y0:y1 + 1, x0:x1 + 1], solid[y0:y1 + 1, x0:x1 + 1]
    k = size / max(a.shape[:2]); w, h = max(1, round(a.shape[1] * k)), max(1, round(a.shape[0] * k))
    pm = Image.fromarray(np.dstack([a * solid[..., None], solid * 255]).astype('uint8'), 'RGBA')
    ch = [np.asarray(c.resize((w, h), Image.BOX)).astype(float) for c in pm.split()]
    al = ch[3]; on = al >= thin
    rgb = np.dstack(ch[:3]) / np.maximum(al, 1)[..., None] * 255
    # после уменьшения вернуть резкость, как у стволов
    pad = np.pad(rgb, ((1, 1), (1, 1), (0, 0)), 'edge'); blur = (pad[:-2, 1:-1] + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:]) / 4
    rgb = np.clip(rgb + (rgb - blur) * .45, 0, 255)
    im = np.zeros((h + 2, w + 2, 4), 'uint8'); body = np.zeros((h + 2, w + 2), bool); body[1:-1, 1:-1] = on
    im[1:-1, 1:-1, :3] = rgb; im[..., 3] = body * 255
    edge = np.zeros_like(body); edge[1:] |= body[:-1]; edge[:-1] |= body[1:]; edge[:, 1:] |= body[:, :-1]; edge[:, :-1] |= body[:, 1:]
    im[edge & ~body] = LINE + (255,)
    im[im[..., 3] == 0] = 0
    return Image.fromarray(im, 'RGBA')

if __name__ == '__main__':
    sheet = Image.open(sys.argv[1]); cols, rows = int(sys.argv[2]), int(sys.argv[3])
    for i, spec in enumerate(sys.argv[4:]):
        if spec == '-': continue
        id, size, *tag = spec.split(':'); c, r = i % cols, i // cols
        box = [round(v) for v in (c * sheet.width / cols, r * sheet.height / rows, (c + 1) * sheet.width / cols, (r + 1) * sheet.height / rows)]
        im = cut(sheet.crop(box), int(size), *tag); im.save(os.path.join(OUT, id + '.png')); print(id, im.size)
