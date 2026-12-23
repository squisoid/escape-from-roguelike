# Картинки мира для рейда: img/world, 2 точки картинки на пиксель мира (32 точки на клетку).
# Запуск: python3 tools/cut_world.py предметы.png земля.png стены.png деревья.png   (листы из Gemini, 1152x864)
import sys, os
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_items import cut
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'world')
os.makedirs(OUT, exist_ok=True)

def save(im, name): im.save(os.path.join(OUT, name + '.png')); print(name, im.size)
def cell(sheet, cols, rows, i):
    c, r = i % cols, i // cols; w, h = sheet.width / cols, sheet.height / rows
    return sheet.crop([round(v) for v in (c * w, r * h, (c + 1) * w, (r + 1) * h)])

def unpink(im):
    # Край рисунка на листе смешан с пурпурным фоном: простое вычитание оставляет розовую кайму. Здесь для каждой точки у фона берётся самый чистый
    # сосед, по нему считается доля фона k (пурпур прибавляет красному и синему поровну), и фон вычитается: цвет = (точка - k * фон) / (1 - k)
    a = np.asarray(im.convert('RGB')).astype(float); h, w, _ = a.shape; R = 9
    u, v = a[..., 0] - a[..., 1], a[..., 2] - a[..., 1]; bg = (u > 45) & (v > 45); near = (u > 20) & (v > 20)
    for _ in range(6): n = np.pad(near, 1); near = near | n[:-2, 1:-1] | n[2:, 1:-1] | n[1:-1, :-2] | n[1:-1, 2:]
    score = np.pad(np.where(bg, 1e9, u + v), R, constant_values=1e9); U, V = np.pad(u, R), np.pad(v, R)
    best, bu, bv = np.full((h, w), 1e9), u.copy(), v.copy()
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            if dx * dx + dy * dy > R * R: continue
            sl = (slice(R + dy, R + dy + h), slice(R + dx, R + dx + w)); q = score[sl] < best
            best[q] = score[sl][q]; bu[q] = U[sl][q]; bv[q] = V[sl][q]
    k = np.where(near & ~bg, np.clip(np.minimum(u - bu, v - bv) / 255, 0, 1), 0); bg |= k > .4; k = np.minimum(k, .4)[..., None]
    a = np.clip((a - k * np.array([255, 0, 255])) / (1 - k), 0, 255); a[bg] = (255, 0, 255)
    return Image.fromarray(a.astype('uint8'), 'RGB')

def objects(path, cols, rows, specs):
    sheet = Image.open(path)
    for i, s in enumerate(specs):
        if not s[0]: continue
        name, size = s; src = cell(sheet, cols, rows, i)
        if name.startswith('jacket'): src = src.resize((src.width, round(src.height * .8)), Image.LANCZOS)   # лежит на земле: приплюснуть
        im = cut(src if name == 'ex_bus' else unpink(src), round(size * M))   # у остановки пурпур просвечивает сквозь стекло, его правит строка ниже
        if name == 'lamp':                                     # столб должен стоять по центру картинки
            a = np.asarray(im)[-6:, :, 3]; xs = np.where(a.any(0))[0]; px = (xs[0] + xs[-1]) / 2
            w = round(2 * max(px, im.width - px)); o = Image.new('RGBA', (w, im.height)); o.paste(im, (round(w / 2 - px), 0)); im = o
        if name.startswith('crate'):                           # ящики армейские: увести жёлтое дерево в оливковый
            a = np.asarray(im).astype(float); a[..., :3] *= (.8, .9, .95); im = Image.fromarray(a.astype('uint8'), 'RGBA')
        if name == 'ex_bus':                                   # стекло просвечивало фоном: сиреневое — в серо-голубое
            a = np.asarray(im).astype(int); q = (a[..., 0] - a[..., 1] > 8) & (a[..., 2] - a[..., 1] > 8); a[q, 0] = a[q, 1] * .85; a[q, 2] = a[q, 1] * 1.08; im = Image.fromarray(a.astype('uint8'), 'RGBA')
        save(im, name)

def heli():                                                    # вертолётная площадка: бетон со стен, разметка и огни по углам
    from PIL import ImageDraw
    W, H = 208, 176; t = Image.open(os.path.join(OUT, 'wall_top.png')).convert('RGB'); im = Image.new('RGB', (W, H))
    for y in range(0, H, t.height):
        for x in range(0, W, t.width): im.paste(t, (x, y))
    a = np.asarray(im).astype(float) * .72; m = Image.new('L', (W * 4, H * 4)); d = ImageDraw.Draw(m); e = lambda *v: [q * 4 for q in v]
    d.ellipse(e(26, 10, 182, 166), outline=255, width=20); d.rectangle(e(76, 54, 86, 122), fill=255); d.rectangle(e(122, 54, 132, 122), fill=255); d.rectangle(e(76, 83, 132, 93), fill=255)
    k = np.asarray(m.resize((W, H), Image.BOX)).astype(float)[..., None] / 255; r = np.random.default_rng(3); k = (k > .5) * (r.random((H, W, 1)) > .14) * (.62 + a.mean(2, keepdims=True) / 400)
    a = a * (1 - k) + np.array([206, 200, 178]) * k; im = Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGB'); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W - 1, H - 1), outline=(15, 16, 19)); d.line((1, 1, W - 2, 1), fill=(150, 152, 146))
    for x in (6, W - 13):
        for y in (6, H - 13): d.rectangle((x, y, x + 6, y + 6), fill=(15, 16, 19)); d.rectangle((x + 1, y + 1, x + 5, y + 5), fill=(170, 120, 40)); d.rectangle((x + 2, y + 2, x + 3, y + 3), fill=(255, 224, 130))
    save(im.convert('RGBA'), 'ex_heli')

def tone(a, rgb, contrast=1.0):                                # средний цвет плитки — в палитру игры
    m = a.reshape(-1, 3).mean(0); return np.clip((a / m - 1) * contrast * np.array(rgb) + np.array(rgb), 0, 255)
def wrap(a, n):                                                # бесшовно: край плавно переходит в противоположный
    t = (np.arange(n) + .5) / n
    b = a[:, :-n].copy(); b[:, :n] = a[:, :n] * t[None, :, None] + a[:, -n:] * (1 - t[None, :, None])
    c = b[:-n].copy(); c[:n] = b[:n] * t[:, None, None] + b[-n:] * (1 - t[:, None, None]); return c
def img(a): return Image.fromarray(np.clip(a, 0, 255).astype('uint8'), 'RGB')
def hx(s): return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))

def ground(path):
    s = Image.open(path).convert('RGB')
    for i, name, col, con in ((0, 'dirt', '50473a', 1), (1, 'asphalt', '3e4348', 1), (2, 'grass', '3b4a31', .9)):
        a = np.asarray(cell(s, 2, 2, i).crop((6, 6, 570, 426)).resize((288, 214), Image.BOX)).astype(float)
        save(img(tone(wrap(a, 32)[:, :], hx(col), con)), 'g_' + name)
    a = np.asarray(cell(s, 2, 2, 3).resize((256, 192), Image.BOX)).astype(float)
    save(img(tone(a, hx('585b5e'), .85)), 'g_floor')           # плиты: одна плита = 2 клетки

def walls(path):
    s = Image.open(path).convert('RGB')
    K = 32 / 113                                               # три ребра контейнера на клетку
    for i, part in ((0, 'side'), (5, 'top')):
        a = np.asarray(cell(s, 2, 3, i).resize((round(576 * K), round(288 * K)), Image.BOX)).astype(float)
        rust = np.clip((a[..., 0] - a[..., 2] - 22) / 25, 0, 1)[..., None]; lum = a.mean(2, keepdims=True); lum = lum / lum.mean()
        for col, c in (('cr', '86402e'), ('cg', '4d6b48'), ('cu', '3d5d7c')):
            b = lum * np.array(hx(c)) * (1 if part == 'top' else .85)
            save(img(b * (1 - rust) + a * .75 * rust), col + '_' + part)
    a = np.asarray(cell(s, 2, 3, 1).resize((256, 128), Image.BOX)).astype(float); save(img(tone(a, hx('585b5b'))), 'wall_side')
    a = np.asarray(cell(s, 2, 3, 4).crop((36, 24, 556, 264)).resize((256, 128), Image.BOX)).astype(float); save(img(tone(wrap(a, 32), hx('73756f'), .9)), 'wall_top')
    a = np.asarray(cell(s, 2, 3, 2).resize((160, 80), Image.BOX)).astype(float); save(img(a * .8), 'brick_side')
    a = np.asarray(cell(s, 2, 3, 3).resize((192, 96), Image.BOX)).astype(float); save(img(a * .95), 'wood_side')

# размеры — в метрах по длинной стороне картинки: человек в игре 23 пикселя на 1,8 м, то есть 12,8 пикселя (25,6 точки) на метр.
# Мелочь вроде аптечек и колпаков чуть крупнее настоящей, иначе её не видно; деревья взяты невысокие, 5-6 метров
M = 25.6
P = [('barrel0', 1.1), ('barrel1', 1.1), ('barrel2', 1.1), ('firebarrel', 1.1), ('crate', 1.3), ('crateOpen', 1.3), ('toolbox', .9), ('medbag', .85), ('lamp', 6.2), ('d_tires', 1.6), ('d_pipes', 3.8), ('d_transformer', 2.3)]
F = [('tree0', 5.6), ('tree1', 5.4), ('tree2', 5.2), (None, 1), (None, 1), ('safe', 1.4), ('pc', 1.5), (None, 1)]
T2 = [('spruce0', 6.4), ('spruce1', 5.8), ('jacket0', 1.6), ('jacket1', 1.6)]
D1 = [('d_haystack', 2.2), ('d_well', 2.2), ('d_logs', 3.8), ('d_dumpster', 1.9), ('d_kiosk', 3), ('d_sedan', 4.2), ('d_bollard', .8), ('d_pallets', 1.4), ('d_sandbags', 2.1), ('d_wreck', 6.6), ('d_hedgehog', 1.4), ('d_container', 5.4)]
D2 = [('d_signal', 5), ('d_sleepers', 2.5), ('d_cistern', 7), ('d_cart', 1.15), ('d_billboard', 5.2), ('d_vending', 1.95), ('uaz', 4.1), ('airdrop', 1.6), ('fridge', 1.9), ('dresser', 1.3), ('cabinet', 2), (None, 1)]
E1 = [('ex_car', 4), ('ex_gate', 5.4), ('ex_fence', 6.4), ('ex_boat', 5.4), ('ex_tower', 8.5), ('ex_metro', 5.4)]
E2 = [('ex_trail', 2.3), ('ex_sewer', 1.7), ('ex_bus', 4.2), ('ex_bridge', 3.8), ('ex_door', 3), ('ex_rail', 2.6)]
if __name__ == '__main__':
    # остальные листы — по имени: decor1= decor2= exits1= exits2= trees2=
    extra = dict(a.split('=', 1) for a in sys.argv if '=' in a); sys.argv = [a for a in sys.argv if '=' not in a]
    for k, sp, cols, rows in (('decor1', D1, 4, 3), ('decor2', D2, 4, 3), ('exits1', E1, 3, 2), ('exits2', E2, 3, 2), ('trees2', T2, 2, 2)):
        if k in extra: objects(extra[k], cols, rows, sp)
    if len(sys.argv) < 4: sys.exit()
    objects(sys.argv[1], 4, 3, P); ground(sys.argv[2]); walls(sys.argv[3]); heli()
    if len(sys.argv) > 4: objects(sys.argv[4], 4, 2, F)
