# Режет мебель базы из картинок на пурпурном фоне в img/base/<имя>.png: 2 точки картинки на пиксель мира.
# Запуск: python3 tools/cut_base.py имя:ширина:файл.png ...   (ширина — в точках; у всех уровней одной станции одинаковая, чтобы стол не «прыгал»)
import sys, os
from PIL import Image, ImageEnhance
from cut_items import cut

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'base')

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for spec in sys.argv[1:]:
        name, size, path = spec.split(':', 2)
        im = cut(Image.open(path), int(size))
        im = ImageEnhance.Color(im).enhance(.82)  # чуть приглушить: в комнате свет тёплый, дерево уходит в рыжий
        im.save(os.path.join(OUT, name + '.png')); print(name, im.size)
