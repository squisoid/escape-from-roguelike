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

def objects(path, cols, rows, specs):
    sheet = Image.open(path)
    for i, s in enumerate(specs):
        if not s: continue
        name, size = s; im = cut(cell(sheet, cols, rows, i), size)
        if name == 'lamp':                                     # столб должен стоять по центру картинки
            a = np.asarray(im)[-6:, :, 3]; xs = np.where(a.any(0))[0]; px = (xs[0] + xs[-1]) / 2
            w = round(2 * max(px, im.width - px)); o = Image.new('RGBA', (w, im.height)); o.paste(im, (round(w / 2 - px), 0)); im = o
        if name.startswith('crate'):                           # ящики армейские: увести жёлтое дерево в оливковый
            a = np.asarray(im).astype(float); a[..., :3] *= (.8, .9, .95); im = Image.fromarray(a.astype('uint8'), 'RGBA')
        save(im, name)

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

P = [('barrel0', 32), ('barrel1', 32), ('barrel2', 32), ('firebarrel', 32), ('crate', 38), ('crateOpen', 38), ('toolbox', 30), ('medbag', 28), ('lamp', 68), ('d_tires', 46), ('d_pipes', 70), ('d_transformer', 58)]
F = [('tree0', 88), ('tree1', 88), ('tree2', 84), ('spruce0', 100), ('spruce1', 92), ('safe', 38), ('pc', 46), ('jacket', 32)]
D1 = [('d_haystack', 48), ('d_well', 56), ('d_logs', 62), ('d_dumpster', 48), ('d_kiosk', 64), ('d_sedan', 86), ('d_bollard', 24), ('d_pallets', 48), ('d_sandbags', 50), ('d_wreck', 92), ('d_hedgehog', 40), ('d_container', 90)]
D2 = [('d_signal', 78), ('d_sleepers', 48), ('d_cistern', 96), ('d_cart', 34), ('d_billboard', 66), ('d_vending', 54), ('uaz', 86), ('airdrop', 44), ('fridge', 52), ('dresser', 40), ('cabinet', 50), (None, 64)]
if __name__ == '__main__':
    # остальные листы — по имени: decor1=… decor2=…
    extra = dict(a.split('=', 1) for a in sys.argv if '=' in a); sys.argv = [a for a in sys.argv if '=' not in a]
    for k, sp in (('decor1', D1), ('decor2', D2)):
        if k in extra: objects(extra[k], 4, 3, sp)
    if len(sys.argv) < 4: sys.exit()
    objects(sys.argv[1], 4, 3, P); ground(sys.argv[2]); walls(sys.argv[3])
    if len(sys.argv) > 4: objects(sys.argv[4], 4, 2, F)
