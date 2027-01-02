# Огонь игры: горячий газ поднимается, сужается и рвётся вихрями; печёт листы кадров img/world/fx_fire_*.png, 2 точки на пиксель мира.
# Запуск: python3 tools/bake_fire.py [t s g m l puff]   (нужны numpy и Pillow). Вихри и очаги повторяются ровно через FN кадров, поэтому круг без шва: FN штук в ряд по FC.
import sys, os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img', 'world'); FN, FC = 24, 8
# от остывшего края к раскалённой середине, цвета приглушены под мир игры
RAMP = [(.10, (58, 22, 16, 120)), (.16, (96, 30, 16, 200)), (.24, (142, 44, 18, 255)), (.34, (186, 66, 20, 255)), (.46, (218, 98, 28, 255)), (.59, (236, 136, 42, 255)), (.73, (244, 176, 74, 255)), (.87, (250, 214, 128, 255)), (1.02, (255, 240, 190, 255))]
def paint(d):
    o = np.zeros(d.shape + (4,), 'uint8')
    for lo, c in RAMP: o[d >= lo] = c
    return o
def bil(f, x, y): # выборка с заворотом по x и зажимом по y
    h, w = f.shape; y = np.clip(y, 0, h - 1.001); x0 = np.floor(x).astype(int); y0 = y.astype(int); a = x - x0; b = y - y0; x1 = (x0 + 1) % w; x0 = x0 % w; y1 = y0 + 1
    return (f[y0, x0] * (1 - a) + f[y0, x1] * a) * (1 - b) + (f[y1, x0] * (1 - a) + f[y1, x1] * a) * b
def noise(r, h, w, s): # гладкий шум без швов по обеим осям, s — размер клубка
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None]; n = np.fft.ifft2(np.fft.fft2(r.normal(size=(h, w))) * np.exp(-(fx ** 2 + fy ** 2) * (s * 3.2) ** 2)).real; return (n - n.mean()) / n.std()
def curl(r, h, w, s): # вихри: поле скоростей без сжатия
    p = noise(r, h, w, s); u, v = (np.roll(p, -1, 0) - np.roll(p, 1, 0)) / 2, -(np.roll(p, -1, 1) - np.roll(p, 1, 1)) / 2; k = np.sqrt((u ** 2 + v ** 2).mean()); return u / k, v / k
def flame(name, W, H, src, seed, up, cool, big, small, pinch, sub=6, fps=16):
    # src: очаги (x, y, полуширина, полувысота, жар); up — скорость подъёма; big и small — сила крупных и мелких вихрей; pinch — как сильно языки сходятся к верхушке
    r = np.random.default_rng(seed); w, h = W, H; Y, X = np.mgrid[0:h, 0:w].astype(float); cx, base = (w - 1) / 2, h - 4; t = np.zeros((h, w)); dt = 1 / fps / sub; T = FN / fps
    h1, h2 = round(up * .62 * T / 1), round(up * .85 * T / 2); w1 = w + 8; A, B = curl(r, h1, w1, 8), curl(r, h2, w1, 3.4); ph = r.random((len(src), 4)) * 6.28; k0 = 6.283 / T; fr = []
    for n in range(FN * 2):
        for j in range(sub):
            z = (n * sub + j) * dt; q = np.clip((base - Y) / h, 0, 1)
            for (x, y, rx, ry, p), a in zip(src, ph):
                c = x + rx * .22 * np.sin(k0 * 2 * z + a[2]); m = np.clip(1.3 - ((X - cx - c) / rx) ** 2 - ((Y - base + y) / ry) ** 2, 0, 1); t = np.maximum(t, m * p * (.82 + .13 * np.sin(k0 * 3 * z + a[0]) + .13 * np.sin(k0 * 5 * z + a[1])))
            a, b = bilw(A, X, Y + z * h1 / T), bilw(B, X, Y + z * h2 * 2 / T); g = np.minimum(1, .25 + q * 2.6)
            u = big * g * a[0] + small * g * b[0] - pinch * (X - cx) * np.clip(q * 3, 0, 1); v = -up * (.55 + .6 * np.minimum(1, q * 3) + .25 * t) + big * .6 * g * a[1] + small * g * b[1]
            t = bil(t, X - dt * u, Y - dt * v); t = np.maximum(0, t - dt * (cool[0] + cool[1] * q)); t[:, :2] *= .8; t[:, -2:] *= .8; t[:3] *= .7
        if n >= FN: fr.append(t.copy())
    im = np.zeros((H * (FN // FC), W * FC, 4), 'uint8')
    low = base + 3 - 2.2 * ((X[0] - cx) / (w * .36)) ** 2 + 1.1 * np.sin(X[0] * .55 + 1) + .9 * np.sin(X[0] * 1.13) # низ неровный, огонь не стоит на линейке
    for i, d in enumerate(fr): o = paint(d); o[Y > low] = 0; o[-1] = 0; im[i // FC * H:i // FC * H + H, i % FC * W:i % FC * W + W] = o
    Image.fromarray(im).save(os.path.join(OUT, f'fx_fire_{name}.png')); print(name, im.shape, 'край', round(max(max(d[:, 1].max(), d[:, -2].max(), d[1].max()) for d in fr), 2))
def bilw(F, x, y): # выборка с заворотом по обеим осям
    h, w = F[0].shape; x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int); a, b = x - x0, y - y0; x1, y1, x0, y0 = (x0 + 1) % w, (y0 + 1) % h, x0 % w, y0 % h
    return [(f[y0, x0] * (1 - a) + f[y0, x1] * a) * (1 - b) + (f[y1, x0] * (1 - a) + f[y1, x1] * a) * b for f in F]
def puff(seed=5, n=10, S=56, kinds=4): # клуб огня от вспышки до копоти: для взрывов, огнемёта и горящих людей
    im = np.zeros((S * kinds, S * n, 4), 'uint8'); Y, X = np.mgrid[0:S, 0:S] - (S - 1) / 2
    for k in range(kinds):
        r = np.random.default_rng(seed + k); a, b, c = noise(r, 96, 96, 6), noise(r, 96, 96, 3), noise(r, 96, 96, 7)
        for i in range(n):
            e = i / (n - 1); R = 9 + 16 * (1 - (1 - e) ** 2.2); z = 1 + .9 * (1 - e) # клуб растёт, рисунок внутри растёт вместе с ним
            sx, sy = X * z + 48 + 2 * c[40:40 + S, 20:20 + S], Y * z + 48 + 9 * e; N = bilw((a, b), sx, sy); d = np.hypot(X, Y * 1.06) / R
            f = (1.5 - 1.25 * d ** 2) * (1 - .55 * e) + (.2 + .25 * e) * N[0] + (.06 + .12 * e) * N[1] - .5 * e ** 1.6; f = f * (1.1 - .72 * e ** 1.3); im[k * S:(k + 1) * S, i * S:(i + 1) * S] = paint(np.where(d < 1.12, f, 0))
    Image.fromarray(im).save(os.path.join(OUT, 'fx_fire_puff.png')); print('puff', im.shape)
A = sys.argv[1:] or ['t', 's', 'g', 'm', 'l', 'puff']
if 's' in A: flame('s', 40, 60, [(-5, 0, 5, 4, 1.05), (4, 1, 5, 4, 1.1), (0, 2, 6, 4, 1.2)], 3, 100, (1.3, 1.9), 30, 24, 1.5) # бочка
if 't' in A: flame('t', 16, 24, [(-2, 0, 3, 2, 1.05), (2, 0, 3, 2, 1.1)], 9, 52, (1.5, 2.2), 11, 9, 1.5) # маяк, печка
if 'g' in A: flame('g', 56, 46, [(-16, 0, 6, 3, .95), (-6, 2, 7, 4, 1.15), (6, 1, 7, 4, 1.1), (16, 0, 6, 3, .95)], 8, 90, (1.5, 2.2), 30, 26, .6) # горит земля
if 'm' in A: flame('m', 76, 92, [(-20, 0, 7, 4, .95), (-8, 2, 9, 5, 1.15), (5, 3, 10, 6, 1.25), (19, 1, 7, 4, 1)], 4, 130, (1.05, 1.9), 42, 34, 1) # костёр, дерево, мотоцикл
if 'l' in A: flame('l', 128, 112, [(-42, 0, 10, 5, 1), (-22, 2, 13, 7, 1.15), (2, 4, 15, 9, 1.3), (25, 2, 12, 7, 1.15), (43, 0, 10, 5, 1)], 6, 146, (.95, 1.65), 42, 34, .7) # машина, вагон
if 'puff' in A: puff()
