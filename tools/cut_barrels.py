# Взорванные красные бочки: img/world/barrel_x0..2. Лист 3x2 из Gemini — item-style/barrel-burst.png в файлах проекта.
# Запуск: python3 tools/cut_barrels.py barrel-burst.png
import sys
import numpy as np
from PIL import Image
from cut_world import unpink, cell, save
from cut_items import cut
s = Image.open(sys.argv[1]).convert('RGB')
for i, n, size in ((0, 'barrel_x0', 29), (4, 'barrel_x1', 26), (2, 'barrel_x2', 20)):   # size — длинная сторона в точках; ширина самой бочки как у целой, 17
    im = cut(unpink(cell(s, 3, 2, i)), size)
    a = np.asarray(im).astype(float); a[..., :3] *= (.88, .88, .88)                      # копоть: темнее целой бочки
    save(Image.fromarray(a.astype('uint8'), 'RGBA'), n)
