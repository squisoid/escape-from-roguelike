# Режет листы модулей (пурпурный фон, из Gemini) в img/mods: <id>.png — иконка, <id>_s.png — в масштабе стволов (~1.7 px/см).
# Печатает точки крепления (MODA) для src/art.js.
# Запуск: python3 tools/cut_mods.py лист.png КОЛОНКИ РЯДЫ id:иконка:на_стволе:слот ...   (размеры — длинная сторона в точках без контура; слот muzzle | light | mag)
import sys, os, json
from PIL import Image
from cut_items import cut

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'mods')

if __name__ == '__main__':
    sheet = Image.open(sys.argv[1]); cols, rows = int(sys.argv[2]), int(sys.argv[3]); moda = {}
    for i, spec in enumerate(sys.argv[4:]):
        if spec == '-': continue
        id, big, small, slot = spec.split(':'); c, r = i % cols, i // cols
        cell = sheet.crop([round(v) for v in (c * sheet.width / cols, r * sheet.height / rows, (c + 1) * sheet.width / cols, (r + 1) * sheet.height / rows)])
        cut(cell, int(big)).save(os.path.join(OUT, id + '.png'))
        im = cut(cell, int(small)); im.save(os.path.join(OUT, id + '_s.png'))
        moda[id] = {'muzzle': [1, im.height // 2], 'light': [im.width // 2, 1], 'mag': [1, 1]}[slot]; print(id, im.size)
    print(json.dumps(moda, separators=(',', ':')))
