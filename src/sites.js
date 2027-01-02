// ---------- Особые места ----------
// У каждой локации пять особых мест; в рейд попадают два-три, каждый раз другие и на новом месте. По ним рейды и отличаются друг от друга.
// SITES[id]: n — название в сводке, w и h — размер в клетках, make(k) — расстановка (координаты от левого верхнего угла места), paint(g, x, y, s) — разметка на земле, в пикселях мира.
// Место может лечь зеркально: make пишется один раз, координаты переворачивает siteKit. Предметы img/world/s_*.png рисует tools/cut_props.py.
const LOC_SITES = {
  zone: ['tanks', 'scrap', 'build', 'power', 'coal'], forest: ['graves', 'farm', 'sawmill', 'camp', 'tents', 'yard'], city: ['play', 'market', 'gas', 'square', 'build', 'tram'],
  port: ['maze', 'tanks', 'crane', 'pallets', 'scrap', 'dock'], military: ['parade', 'tents', 'motor', 'radar', 'tanks', 'guns'],
  rail: ['coal', 'goods', 'timber', 'cisterns', 'power2'], mall: ['market', 'gas', 'parking', 'play', 'square', 'fun'],
};
// сдвиг картинки, у которой основание не посередине, пикселей мира
const SITE_DX = { s_crane: 10, s_radar: 2 };

function siteKit(m, r, X, Y, w, h, flip) {
  const fx = (x, n = 1) => X + (flip ? w - x - n : x);
  const k = {
    r, w, h, loots: 0, foes: 0,
    // предмет: x — левая клетка, y — клетка у земли, n — ширина и d — глубина в клетках, b — чем загораживает: 'o' глухо, 'low' можно стрелять поверх, 0 — не мешает
    put(spr, x, y, n = 1, d = 1, b = 'o') { const tx = fx(x, n), o = obj(m, 'decor', tx, Y + y, { spr, solid: false }); o.cells = n; o.x = tx * T + n * T / 2 + (SITE_DX[spr] || 0); if (b) blocks(m, tx, Y + y - d + 1, n, d, b); return o; },
    ground(g, x = 0, y = 0, a = w, b = h) { fill(m, fx(x, a), Y + y, a, b, g); },
    wall(b, x, y, a, c = 1) { blocks(m, fx(x, a), Y + y, a, c, b); },
    // забор по краю места; ворота — [сторона, начало, длина], стороны как у дверей: 0 север, 1 восток, 2 юг, 3 запад
    fence(gates) {
      k.wall('fence', 0, 0, w); k.wall('fence', 0, h - 1, w); k.wall('fence', 0, 0, 1, h); k.wall('fence', w - 1, 0, 1, h);
      for (const [s, a, n] of gates) s % 2 ? k.wall(0, s === 1 ? w - 1 : 0, a, 1, n) : k.wall(0, a, s ? h - 1 : 0, n);
    },
    loot(t, x, y) { cont(m, t, fx(x), Y + y); k.loots++; }, foe(x, y) { if (k.foes++ && r() < .5) return; enemy(m, fx(x), Y + y); },
    tree(x, y, v = r() * 5 | 0) { obj(m, 'tree', fx(x), Y + y, { v }); }, barrel(x, y) { obj(m, 'barrel', fx(x), Y + y, { v: r() * 3 | 0 }); },
    lamp(x, y) { obj(m, 'lamp', fx(x), Y + y, { light: { r: 90, c: '255,220,150' } }); }, fire(x, y) { obj(m, 'firebarrel', fx(x), Y + y, { light: { r: 70, c: '255,140,50' } }); },
    car(x, y) { if (r() < .5) k.put('d_sedan', x, y, 3); else { obj(m, 'uaz', fx(x, 3) + 1, Y + y, {}); k.wall('o', x, y, 3); } },
    guard(x, y) { enemy(m, fx(x), Y + y); },
    own(t, x, y, o) { cont(m, t, fx(x), Y + y); Object.assign(m.conts[m.conts.length - 1], o, { story: true }); }, // ящик с сюжетным предметом
    light(x, y, R, c) { m.lights.push({ x: fx(x) * T, y: (Y + y) * T, r: R, c, gy: (Y + y) * T }); },
    // дом с крышей (houses.js), но со своей обстановкой: door — [первая клетка, длина] в южной стене
    house(b, x, y, a, c, door) { box(m, fx(x, a), Y + y, a, c, b); gap(m, fx(x, a) + door[0] - x, Y + y + c - 1, door[1]); m.own = { x: fx(x, a), y: Y + y, w: a, h: c, own: true }; },
    one: L => L[r() * L.length | 0],
  };
  return k;
}
const line = (g, x, y, w, h, a = .5) => P(g, `rgba(200,198,180,${a})`, x, y, w, h);

const SITES = {
  // --- топливо, металл, стройка
  tanks: { n: 'Нефтебаза', w: 17, h: 13, make(k) {
    k.ground('.'); k.fence([[2, 7, 3], [0, 3, 2], [1, 6, 2]]);
    k.put('s_tank0', 2, 5, 4, 2); k.put('s_tank1', 10, 5, 4, 2); k.put(k.one(['s_tank0', 's_tank1']), 2, 10, 4, 2); k.put('d_pipes', 7, 5, 3); k.put('d_pipes', 10, 9, 3);
    for (const [x, y] of [[14, 9], [14, 10], [7, 9]]) k.barrel(x, y); k.lamp(8, 1); k.loot('toolbox', 7, 7); k.loot('crate', 12, 10); k.foe(8, 8); k.foe(8, 3);
  } },
  scrap: { n: 'Автосвалка', w: 17, h: 11, make(k) {
    k.ground(','); k.fence([[2, 3, 3], [1, 4, 3], [0, 11, 2]]);
    for (const y of [2, 5, 8]) for (let x = 2; x < 13; x += 4) { const q = k.r(); if (y === 8 && x < 6) continue; q < .7 ? k.car(x, y) : (k.put('d_tires', x, y), k.put('d_tires', x + 1, y)); }
    k.put('n_cubes', 1, 9, 3); k.put('d_tires', 1, 4); k.fire(14, 7); k.loot('toolbox', 14, 3); k.loot('toolbox', 9, 6); k.loot('crate', 5, 3); k.foe(13, 7); k.foe(4, 7);
  } },
  build: { n: 'Стройка', w: 16, h: 12, make(k) {
    k.ground(','); k.ground('_', 2, 1, 9, 7);
    // недостроенный дом: стены с проёмами, крыши нет
    for (const [x, y, a, b] of [[2, 1, 3, 1], [7, 1, 4, 1], [2, 1, 1, 3], [2, 6, 1, 2], [10, 1, 1, 2], [10, 5, 1, 3], [2, 7, 2, 1], [6, 7, 2, 1], [6, 3, 1, 2]]) k.wall('wall', x, y, a, b);
    k.put('s_sand', 12, 3, 3); k.put('s_planks', 12, 6, 3); k.put('d_pallets', 4, 5); k.put('d_pallets', 8, 3); k.put('s_planks', 2, 10, 3); k.put('s_sand', 8, 10, 3, 1, 'low'); k.put('n_compressor', 13, 9, 2);
    k.loot('toolbox', 4, 2); k.loot('toolbox', 8, 5); k.loot('crate', 12, 10); k.foe(5, 4); k.foe(11, 8);
  } },
  power: { n: 'Подстанция', w: 13, h: 9, make(k) {
    k.ground('.'); k.fence([[2, 5, 2], [3, 3, 2]]);
    k.put('n_trafo', 2, 4, 3); k.put('n_trafo', 7, 4, 3); for (const x of [2, 4, 7, 9]) k.put('d_transformer', x, 7); k.put('q_tap', 11, 6); k.lamp(6, 1); k.loot('toolbox', 6, 3); k.loot('toolbox', 3, 5); k.foe(5, 5);
  }, paint(g, x, y, s) { for (const q of [4, 7]) line(g, x + 24, y + q * T + 4, s.w * T - 56, 1, .3); } },
  power2: { n: 'Подстанция', w: 13, h: 5, make(k) {
    k.ground('.'); k.fence([[2, 5, 2], [0, 5, 2], [3, 1, 3], [1, 2, 1]]); for (const x of [2, 4, 8, 10]) k.put('d_transformer', x, 2); k.loot('toolbox', 6, 1); k.loot('toolbox', 5, 3); k.foe(6, 2);
  } },
  coal: { n: 'Угольный склад', w: 15, h: 5, make(k) {
    k.ground(','); k.wall('wall', 0, 0, 7); k.wall('wall', 9, 0, 6); k.put('s_coal', 0, 2, 3, 2); k.put('s_coal', 4, 1, 3); k.put('s_coal', 9, 2, 3, 2); k.put('s_coal', 5, 4, 3); k.put('s_coal', 12, 4, 3);
    k.loot('toolbox', 13, 2); k.loot('crate', 3, 4); k.foe(8, 2);
  }, paint(g, x, y, s) { for (let i = 0; i < 260; i++) { const a = hash(i, x), b = hash(i, y + 7); P(g, 'rgba(18,18,20,.5)', x + a % (s.w * T), y + 10 + b % (s.h * T - 12), 1 + a % 3, 1); } } },
  // --- Окраина
  graves: { n: 'Кладбище', w: 15, h: 11, make(k) {
    k.ground('"'); k.ground(',', 7, 1, 2, 9); k.fence([[2, 7, 2], [0, 7, 2], [1, 5, 1]]);
    for (const y of [2, 4, 6, 8]) for (const x of [2, 4, 6, 9, 11, 13]) if (k.r() < .82) k.put('s_grave' + (k.r() * 3 | 0), x, y, 1, 1, 'low');
    k.tree(1, 9, 2); k.tree(13, 9, 2); k.loot('jacket', 3, 5); k.loot('jacket', 10, 7); k.foe(8, 4); k.foe(8, 7);
  } },
  farm: { n: 'Поле с трактором', w: 19, h: 11, make(k) {
    k.ground(','); for (const [x, y] of [[2, 2], [7, 3], [13, 2], [4, 7], [10, 6], [15, 7]]) k.put('d_haystack', x, y, 2); k.put('n_scare', 9, 5, 1, 1, 'low');
    k.put('s_tractor', 11, 9, 3); k.put('d_well', 1, 9); k.loot('toolbox', 14, 9); k.loot('crate', 6, 8); k.loot('jacket', 9, 3); k.foe(9, 8); k.foe(12, 4);
  }, paint(g, x, y, s) { // борозды
const i = OBJ.g_field; if (!i) return; const w = s.w * T * 2, h = s.h * T * 2, c = cnv(w, h), f = c.getContext('2d'); for (let Y = 0; Y < h; Y += i.height) for (let X = 0; X < w; X += i.width) f.drawImage(i, X, Y);
    for (let X = 0; X < w; X += 4) { const a = 2 + hash(X >> 3, x) % 9, b = 2 + hash(X >> 3, y + 5) % 9; f.clearRect(X, 0, 4, a + hash(X, 3) % 4); f.clearRect(X, h - b - hash(X, 4) % 4, 4, 20); } // рваный край
    for (let Y = 0; Y < h; Y += 4) { const a = 2 + hash(Y >> 3, x + 7) % 12, b = 2 + hash(Y >> 3, y + 9) % 12; f.clearRect(0, Y, a + hash(Y, 5) % 4, 4); f.clearRect(w - b - hash(Y, 6) % 4, Y, 20, 4); }
    g.drawImage(c, x, y, w / 2, h / 2);
  } },
  sawmill: { n: 'Лесопилка', w: 16, h: 10, make(k) {
    k.ground(','); for (const [x, y] of [[1, 2], [5, 2], [1, 8]]) k.put('d_logs', x, y, 3); for (const [x, y] of [[10, 2], [10, 5], [5, 8]]) k.put('s_planks', x, y, 3); k.put('s_sand', 2, 5, 3, 1, 'low'); // опилки
    k.wall('wood', 14, 1, 1, 5); k.wall('wood', 9, 0, 6); k.put('d_logs', 11, 8, 3); k.loot('toolbox', 12, 3); k.loot('crate', 9, 7); k.fire(7, 5); k.foe(8, 5); k.foe(6, 6);
  } },
  camp: { n: 'Лагерь туристов', w: 12, h: 9, make(k) {
    k.ground(',', 3, 2, 6, 5); k.put('s_tent0', 1, 2, 2); k.put('s_tent1', 5, 1, 2); k.put(k.one(['s_tent0', 's_tent1']), 9, 3, 2); k.put('s_tent1', 1, 7, 2); k.fire(5, 5); k.put('s_bench', 4, 7, 1, 1, 'low'); k.put('s_bench', 7, 7, 1, 1, 'low');
    k.loot('jacket', 3, 3); k.loot('medbag', 8, 2); k.loot('jacket', 3, 6); k.foe(6, 4); k.foe(8, 5); k.tree(10, 7);
  } },
  // --- Город
  play: { n: 'Детская площадка', w: 13, h: 10, make(k) {
    k.ground('"'); k.ground(',', 2, 2, 9, 6); k.put('s_swing', 2, 3, 2); k.put('s_slide', 7, 3, 3); k.put('s_sandbox', 3, 6, 2, 1, 'low'); k.put('s_swing', 8, 7, 2);
    for (const x of [2, 6, 10]) k.put('s_bench', x, 9, 1, 1, 'low'); k.tree(0, 1); k.tree(12, 1); k.tree(0, 8); k.tree(12, 8); k.lamp(6, 1); k.loot('jacket', 5, 4); k.loot('jacket', 6, 7); k.foe(5, 7);
  } },
  market: { n: 'Рынок', w: 17, h: 11, make(k) {
    k.ground('.'); for (const y of [2, 5, 8]) for (let x = 1; x < 15; x += 3) if (x !== 7 && k.r() < .85) k.put('s_stall' + (k.r() * 2 | 0), x, y, 2);
    k.put('d_kiosk', 7, 1, 2); k.put('d_pallets', 15, 9); k.put('d_dumpster', 1, 10, 2); k.lamp(8, 6); k.loot('crate', 3, 3); k.loot('crate', 12, 6); k.loot('jacket', 6, 9); k.foe(8, 4); k.foe(5, 7);
  } },
  gas: { n: 'Заправка', w: 15, h: 10, make(k) {
    k.ground('.'); const c = k.put('s_canopy', 3, 5, 7, 1, 0); k.wall('o', 4, 5, 1); k.wall('o', 8, 5, 1); c.x = c.tx * T + 56; c.y -= 2;
    k.put('s_pump', 5, 6); k.put('s_pump', 7, 6); k.car(4, 8); k.put('d_kiosk', 12, 3, 2); k.put('d_vending', 11, 3); k.car(11, 7); k.barrel(1, 2); k.barrel(1, 3); k.lamp(1, 8); k.loot('toolbox', 6, 4); k.loot('crate', 13, 4); k.foe(9, 7); k.foe(6, 3);
  }, paint(g, x, y, s) { P(g, 'rgba(150,150,144,.35)', x + (s.flip ? 5 : 3) * T, y + 5 * T + 4, 7 * T, 24); } },
  square: { n: 'Сквер с памятником', w: 15, h: 11, make(k) {
    k.ground('"'); k.ground('_', 6, 0, 3, 11); k.ground('_', 0, 5, 15, 2); k.ground('_', 5, 4, 5, 4); k.put('s_statue', 6, 5, 2);
    for (const [x, y] of [[3, 4], [11, 4], [3, 8], [11, 8]]) k.put('s_bench', x, y, 1, 1, 'low'); for (const [x, y] of [[1, 2], [4, 1], [10, 1], [13, 2], [1, 9], [4, 10], [11, 10], [13, 9]]) k.tree(x, y); k.lamp(5, 9); k.lamp(9, 2);
    k.loot('jacket', 4, 4); k.loot('medbag', 12, 8); k.foe(8, 7); k.foe(4, 6);
  } },
  // --- Порт
  maze: { n: 'Контейнерный терминал', w: 23, h: 14, make(k) {
    k.ground('.'); for (const y of [0, 4, 8, 12]) for (let x = k.r() * 2 | 0; x < 20;) { const n = Math.min(4 + k.r() * 3 | 0, 23 - x); if (k.r() < .86) k.wall(k.one(['cr', 'cg', 'cu']), x, y, n, 2); x += n + 2; } // проходы шириной в две клетки
    k.loot('crate', 5, 3); k.loot('crate', 15, 7); k.loot('toolbox', 10, 10); k.lamp(11, 7); k.foe(8, 2); k.foe(17, 3); k.foe(6, 7);
  } },
  crane: { n: 'Портовый кран', w: 17, h: 11, shore: true, make(k) {
    k.ground('.'); const c = k.put('s_crane', 5, 8, 5, 1, 0); k.wall('o', 5, 8, 1); k.wall('o', 9, 8, 1); c.cells = 5;
    k.wall('cu', 0, 1, 5, 2); k.wall('cr', 11, 1, 5, 2); k.wall('cg', 11, 5, 5, 2); k.put('d_pallets', 1, 5); k.put('d_pallets', 2, 5); k.put('d_pallets', 2, 8); k.put('n_forklift', 12, 9, 2); k.put('n_reel', 15, 9);
    k.loot('crate', 3, 6); k.loot('crate', 7, 3); k.loot('toolbox', 13, 8); k.foe(7, 9); k.foe(9, 4);
  }, paint(g, x, y, s) { const f = s.flip ? s.w - 10 : 5; tramRails(g, x, y + 8.65 * T, s.w * T); for (let i = 0; i < 10; i++) P(g, 'rgba(206,166,60,.45)', x + f * T + i * 8, y + 3 * T, 5, 2); } },
  pallets: { n: 'Грузовой двор', w: 15, h: 10, make(k) {
    k.ground('.'); for (const y of [2, 5, 8]) for (const x of [1, 2, 3, 6, 7, 10, 11, 12]) if (k.r() < .78) k.put('d_pallets', x, y); k.put('n_forklift', 8, 4, 2); k.barrel(14, 2); k.barrel(14, 3); k.loot('crate', 4, 3); k.loot('crate', 8, 6); k.loot('crate', 13, 8); k.foe(11, 4); k.foe(5, 7);
  }, paint(g, x, y) { for (const q of [1, 6, 10]) for (const j of [1, 4, 7]) { const w = (q === 6 ? 2 : 3) * T; line(g, x + q * T - 2, y + j * T, w + 4, 1, .4); line(g, x + q * T - 2, y + j * T + 34, w + 4, 1, .4); } } },
  // --- Военная база
  parade: { n: 'Плац', w: 18, h: 12, make(k) {
    k.ground('.'); k.put('s_flag', 8, 1); k.put('n_tribune', 4, 1, 3); k.lamp(1, 1); k.lamp(16, 1); for (const x of [2, 14]) k.put('d_sandbags', x, 10, 2, 1, 'low'); k.put('d_sandbags', 8, 6, 2, 1, 'low');
    k.put('d_wreck', k.r() < .5 ? 2 : 11, 4, 5); k.loot('crate', 12, 1); k.loot('crate', 4, 10); k.foe(8, 4); k.foe(5, 7); k.foe(12, 8);
  }, paint(g, x, y, s) { const w = s.w * T, h = s.h * T; line(g, x + 12, y + 44, w - 24, 2); line(g, x + 12, y + h - 12, w - 24, 2); line(g, x + 12, y + 44, 2, h - 56); line(g, x + w - 14, y + 44, 2, h - 56); for (let i = 40; i < w - 30; i += 24) for (const j of [76, 108, 140]) line(g, x + i, y + j, 8, 1.5, .4); } },
  tents: { n: 'Палаточный лагерь', w: 17, h: 12, make(k) {
    k.ground(',', 1, 1, 15, 10); for (const y of [3, 9]) for (const x of [1, 6, 12]) k.put('s_mtent', x, y, 4, 2); k.fire(8, 6); k.put('n_kitchen', 10, 6, 2); k.put('n_ammo', 3, 6, 2); k.put('d_sandbags', 2, 11, 2, 1, 'low'); k.put('d_sandbags', 13, 11, 2, 1, 'low');
    k.loot('medbag', 5, 4); k.loot('crate', 11, 9); k.loot('crate', 3, 5); k.foe(9, 5); k.foe(7, 6); k.foe(13, 5);
  } },
  motor: { n: 'Автопарк', w: 20, h: 11, make(k) {
    k.ground('.'); for (const y of [3, 6, 9]) { if (k.r() < .85) k.put('d_wreck', 1, y, 5); k.r() < .5 ? k.put('d_wreck', 13, y, 5) : k.r() < .5 ? k.put('n_ural', 13, y, 6) : k.car(14, y); } k.put('s_tank0', 8, 2, 4, 2); k.put('d_tires', 7, 5); k.barrel(12, 4); k.barrel(7, 9);
    k.loot('toolbox', 8, 5); k.loot('toolbox', 11, 8); k.loot('crate', 9, 9); k.foe(9, 7); k.foe(10, 4);
  }, paint(g, x, y, s) { for (const q of [0, 12]) { const X = x + (s.flip ? s.w - q - 7 : q) * T + 6; for (let j = 0; j < 4; j++) line(g, X, y + 20 + j * 48, 6.5 * T, 1.5); } } },
  radar: { n: 'Позиция РЛС', w: 14, h: 10, make(k) {
    k.ground(','); k.put('s_radar', 5, 5, 3, 1); k.put('n_compressor', 10, 4, 2); k.put('n_reel', 3, 6); for (const [x, y] of [[1, 2], [3, 1], [9, 1], [11, 2], [2, 8], [4, 9], [8, 9], [10, 8]]) k.put('d_sandbags', x, y, 2, 1, 'low');
    for (const [x, y] of [[0, 5], [13, 5], [7, 0]]) k.put('d_hedgehog', x, y); k.loot('crate', 3, 5); k.loot('toolbox', 10, 6); k.foe(6, 7); k.foe(9, 6);
  } },
  // --- станция: между путями места мало, поэтому длинные и узкие
  goods: { n: 'Товарный двор', w: 15, h: 5, make(k) {
    k.ground('_'); for (const y of [1, 3]) for (const x of [1, 2, 5, 6, 9, 12, 13]) if (k.r() < .75) k.put(x === 5 || x === 9 ? 'n_reel' : 'd_pallets', x, y); k.put('n_luggage', 7, 3, 2); k.lamp(7, 0); k.loot('crate', 3, 1); k.loot('crate', 10, 3); k.loot('crate', 8, 1); k.foe(4, 2); k.foe(11, 2);
  } },
  timber: { n: 'Лесной склад', w: 16, h: 5, make(k) {
    k.ground(','); k.put('d_logs', 0, 1, 3); k.put('d_logs', 4, 1, 3); k.put('s_planks', 9, 1, 3); k.put('s_planks', 13, 1, 3); k.put('s_planks', 1, 4, 3); k.put('d_logs', 7, 4, 3); k.put('d_logs', 12, 4, 3); k.loot('toolbox', 5, 3); k.loot('jacket', 11, 3); k.foe(8, 2);
  } },
  cisterns: { n: 'Склад топлива', w: 14, h: 5, make(k) {
    k.ground('.'); k.put('s_tank1', 1, 3, 4, 2); k.put('s_tank0', 8, 3, 4, 2); k.put('d_pipes', 5, 3, 3); k.barrel(13, 2); k.barrel(13, 3); k.loot('toolbox', 6, 1); k.loot('crate', 12, 4); k.foe(6, 4);
  } },
  // --- трамвай, лодки, пушки, карусель, двор
  tram: { n: 'Трамвайная остановка', w: 18, h: 9, make(k) {
    k.ground('.'); k.put('n_tram', 3, 4, 7); k.put('d_kiosk', 13, 2, 2); k.put('n_column', 12, 7); k.put('s_bench', 4, 7, 1, 1, 'low'); k.put('s_bench', 8, 7, 1, 1, 'low'); k.put('n_trash', 6, 7, 1, 1, 'low'); k.put('n_phone', 15, 7); k.lamp(10, 7);
    k.loot('jacket', 5, 6); k.loot('jacket', 12, 3); k.foe(9, 6); k.foe(14, 5);
  }, paint(g, x, y, s) { tramRails(g, x, y + 4.7 * T, s.w * T); } }, // рельсы в асфальте
  dock: { n: 'Лодочная стоянка', w: 17, h: 11, make(k) {
    k.ground(','); k.put('n_ship', 1, 4, 4); k.put('n_ship', 7, 4, 4); k.put('n_boat', 13, 3, 3); k.put('n_boat', 13, 6, 3); k.put('n_ship', 2, 9, 4); k.put('n_net', 8, 7, 2, 1, 'low'); k.put('n_net', 12, 9, 2, 1, 'low'); k.put('n_anchor', 6, 7); k.put('n_reel', 15, 9); k.barrel(11, 7);
    k.loot('toolbox', 6, 5); k.loot('crate', 10, 9); k.loot('toolbox', 12, 4); k.foe(9, 9); k.foe(6, 6);
  } },
  guns: { n: 'Артиллерийская позиция', w: 19, h: 11, make(k) {
    k.ground(','); for (const [x, y] of [[2, 4], [11, 4]]) { k.put('n_howitzer', x, y, 4); k.put('n_ammo', x, y + 2, 2); for (const i of [0, 2, 4]) k.put('d_sandbags', x + i, y - 3, 2, 1, 'low'); }
    k.put('n_ural', 1, 9, 6); k.put('n_ammo', 9, 9, 2); k.put('i_map', 14, 8, 2); k.put('d_hedgehog', 9, 2); k.loot('crate', 5, 6); k.loot('crate', 14, 6); k.loot('medbag', 12, 8); k.foe(8, 6); k.foe(12, 7);
  } },
  fun: { n: 'Карусель', w: 15, h: 11, make(k) {
    k.ground('.'); k.ground('_', 4, 1, 7, 6); k.put('n_carousel', 6, 5, 4, 2); for (const [x, y] of [[1, 4], [12, 4], [2, 8], [6, 9], [11, 9]]) k.put('n_umbrella', x, y, 2); for (const [x, y] of [[4, 2], [11, 2], [4, 7], [10, 7]]) k.put('n_planter', x, y, 1, 1, 'low');
    k.put('d_vending', 14, 7); k.put('n_trash', 9, 9, 1, 1, 'low'); k.loot('jacket', 3, 5); k.loot('jacket', 12, 7); k.foe(8, 8); k.foe(5, 8);
  } },
  yard: { n: 'Заброшенный двор', w: 16, h: 11, make(k) {
    k.ground(','); k.fence([[2, 7, 3], [1, 4, 2]]); k.put('n_outhouse', 2, 3); k.put('n_woodpile', 4, 2, 2); k.put('n_woodpile', 6, 2, 2); for (const [x, y] of [[10, 3], [12, 3], [10, 5], [12, 5]]) k.put('n_hive', x, y); k.put('d_well', 7, 5); k.put('n_scare', 4, 7, 1, 1, 'low'); k.put('n_boat', 11, 8, 3); k.tree(1, 8); k.tree(14, 1);
    k.loot('toolbox', 3, 3); k.loot('crate', 9, 7); k.loot('jacket', 3, 5); k.foe(8, 6); k.foe(6, 4);
  }, paint(g, x, y, s) { for (let j = 0; j < 3; j++) onGround(g, 'n_bed' + (j + (hash(x, y) % 3)) % 3, s.flip ? x + s.w * T - 124 : x + 28, y + 94 + j * 20); } }, // грядки
  // --- торговый центр
  parking: { n: 'Парковка', w: 21, h: 9, make(k) {
    k.ground('.'); for (const y of [2, 7]) for (let x = 1; x < 19; x += 4) { const q = k.r(); if (q < .7) k.car(x, y); else if (q < .85) k.put('d_cart', x + 1, y); } k.put('d_cart', 10, 4); k.put('d_cart', 11, 4); k.put('d_cart', 15, 5); k.lamp(8, 4);
    k.loot('jacket', 5, 4); k.loot('toolbox', 14, 4); k.foe(8, 5); k.foe(16, 4);
  }, paint(g, x, y) { for (const j of [.6, 5.6]) { line(g, x + 8, y + j * T, 20 * T, 1.5); for (let i = 0; i < 6; i++) line(g, x + 8 + i * 4 * T, y + j * T, 1.5, 2.2 * T); } } },
};

// --- места сюжетных предметов: встают только в своём сюжетном рейде, картинки c_* — tools/cut_props.py
// ящик с story: true получает предмет задания (game.js), name — его название, look — картинки [предмет внутри, пусто]
const STORY_SITE = { forest: 'command', military: 'office' };
// рельсы в асфальте: полоса картинки g_tram, cy — её середина
function tramRails(g, x, cy, w) { const i = OBJ.g_tram; if (i) for (let X = 0; X < w * 2; X += i.width) { const a = Math.min(i.width, w * 2 - X); g.drawImage(i, 0, 0, a, i.height, x + X / 2, cy - i.height / 4, a / 2, i.height / 2); } }
const onGround = (g, spr, x, y) => { const i = OBJ[spr]; if (i) g.drawImage(i, x, y, i.width / i.hd, i.height / i.hd); }; // плоская вещь лежит на земле, по ней ходят
Object.assign(SITES, {
  command: { n: 'Место засады', w: 20, h: 11, door: [8, 6], make(k) { // головная машина колонны подорвалась, грузовик за ней сгорел
    k.ground(',', 1, 2, 18, 6); const u = k.put('c_uaz', 7, 5, 3), t = k.put('c_truck', 13, 5, 5); u.y -= 2; t.y -= 2;
    k.put('c_tyre', 5, 8, 1, 1, 0); k.put('c_debris', 10, 8, 2, 1, 'low'); k.put('c_boxes', 15, 8, 2, 1, 'low'); k.put('c_sign', 2, 2); k.put('d_sandbags', 4, 1, 2, 1, 'low'); k.put('d_sandbags', 12, 1, 2, 1, 'low'); k.fire(11, 2);
    for (const [x, y] of [[0, 0], [9, 0], [19, 1], [0, 9], [19, 9]]) k.tree(x, y);
    k.own('uaz', 8, 6, { x: u.x - 4, y: u.y, name: 'Машина командира' }); k.loot('crate', 16, 9); k.loot('jacket', 3, 9); k.guard(10, 3); k.guard(12, 7); k.guard(5, 3);
  }, paint(g, x, y) { onGround(g, 'c_crater', x + 2.4 * T, y + 4 * T); } },
  office: { n: 'Штаб', w: 17, h: 12, door: [8, 9], make(k) { // кабинет Полковника: домик с одной комнатой, дверь на юг
    k.ground('.', 1, 8, 15, 3); k.house('wall', 1, 0, 15, 8, [7, 3]);
    const back = (spr, x, n, b) => { k.put(spr, x, 1, n, 1, b).y -= 3; }; // у северной стены
    back('c_books', 2, 2, 'o'); back('c_trophy', 4, 1, 'o'); back('c_coat', 11, 1, 'o'); back('c_banner', 10, 1, 'low');
    const map = k.put('c_map', 7, 0, 2, 1, 0); map.k = map.y + 1; map.flat = true;
    k.put('c_chair', 7, 2, 2, 1, 'low').y += 2; k.put('c_desk', 7, 3, 2, 1, 'low'); k.put('c_side', 13, 5, 1, 1, 'low'); k.put('i_sofa', 2, 5, 2, 1, 'low');
    k.own('safe', 13, 1, { name: 'Сейф Полковника', look: ['c_safe1', 'c_safe0'] });
    k.light(8, 3, 60, '170,230,160'); k.light(8, 5, 90, '255,214,150'); k.light(13, 2, 40, '255,214,150');
    k.put('s_flag', 4, 10); k.put('n_planter', 6, 9, 1, 1, 'low'); k.put('n_planter', 10, 9, 1, 1, 'low'); k.put('d_sandbags', 12, 10, 2, 1, 'low'); k.lamp(0, 11); k.loot('crate', 14, 9); k.guard(4, 4); k.guard(11, 5); k.guard(6, 11); k.guard(10, 11);
  }, paint(g, x, y) { onGround(g, 'c_rug', x + 8 * T - 30, y + 2 * T + 12); } },
});

// расставить места на пустой карте с дорогами: до домов, чтобы хватило простора. want — сколько, pad — отступ от соседей. Возвращает число ящиков в них
function placeSites(m, loc, r, free, mark, want, pad, story) {
  const ids = LOC_SITES[loc].map(id => [r(), id]).sort((a, b) => a[0] - b[0]).map(q => q[1]), own = story && STORY_SITE[loc]; if (own) ids.unshift(own); let loots = 0; m.sites = [];
  for (const id of ids) {
    if (m.sites.length >= want) break; const D = SITES[id], { w, h } = D; let at = null;
    for (let i = 0; i < 1500 && !at; i++) {
      const x = 7 + r() * (m.w - w - 14) | 0, y = D.shore && i < 120 ? m.h - 13 - h : 7 + r() * (m.h - h - 13) | 0; // кран стоит у воды
      if (free(x - pad, y - pad, w + pad * 2, h + pad * 2) && m.sites.every(s => Math.hypot(s.x + s.w / 2 - x - w / 2, s.y + s.h / 2 - y - h / 2) > (i < 200 ? 26 : 18))) at = { x, y };
    }
    if (!at) continue; const s = { id, n: D.n, x: at.x, y: at.y, w, h, flip: r() < .5 && id !== own }, k = siteKit(m, r, s.x, s.y, w, h, s.flip);
    D.make(k); mark(s.x - pad, s.y - pad, w + pad * 2, h + pad * 2); loots += k.loots; m.sites.push(s); if (id === own) m.storyAt = { x: s.x + D.door[0], y: s.y + D.door[1] }; // к сюжетному месту подходят отсюда
  }
  return loots;
}
const inSite = (m, x, y, d = 0) => (m.sites || []).some(s => x >= s.x - d && x < s.x + s.w + d && y >= s.y - d && y < s.y + s.h + d);
function paintSites(g, m) { for (const s of m.sites || []) { const D = SITES[s.id]; if (D.paint) D.paint(g, s.x * T, s.y * T, s); } }

// ---------- Торговый центр изнутри ----------
// Три планировки: 0 — два ряда магазинов вдоль коридора, 1 — просторный зал с фонтаном и прилавками, 2 — супермаркет со стеллажами и магазины напротив
function mallInside(m, v, r, bx, by, bw, bh, loot) {
  const shop = v === 1 ? 7 : 10, mid = bx + (bw >> 1), top = by + shop, bot = by + bh - 1 - shop; // строки стен, отделяющих магазины от коридора
  const put = (spr, x, y, n = 1, d = 1, b = 'o') => { const o = obj(m, 'decor', x, y, { spr, solid: false }); o.cells = n; o.x = x * T + n * T / 2; blocks(m, x, y - d + 1, n, d, b); };
  const row = (y0, wy, x0, x1) => { // ряд магазинов: перегородки и витрина с проходами
    for (let x = bx + 9; x < bx + bw - 4; x += 9) if (x >= x0 && x <= x1) blocks(m, x, y0, 1, shop - 1, 'wall');
    blocks(m, x0, wy, x1 - x0 + 1, 1, 'wall'); for (let x = bx + 3; x < bx + bw - 3; x += 9) if (x > x0 && x + 3 <= x1 + 1) gap(m, x, wy, 3, 1);
  };
  const L = bx + 1, E = bx + bw - 2, half = bx + 27; row(by + 1, top, L, E); row(bot + 1, bot, v === 2 ? half : L, E);
  if (v === 2) { // супермаркет занимает три секции нижнего ряда
    blocks(m, half, bot, 1, shop + 1, 'wall'); m.block[(by + bh - 1) * m.w + half] = 'brick';
    blocks(m, L, bot, half - L, 1, 'wall'); gap(m, bx + 3, bot, 4, 1); gap(m, bx + 16, bot, 4, 1);
    for (const y of [bot + 3, bot + 6]) for (let x = bx + 3; x < half - 4; x += 5) if (Math.abs(x + 2 - mid) > 3 || y < bot + 5) for (const q of [0, 2]) put('s_shelf' + (r() * 2 | 0), x + q, y, 2);
    for (let x = bx + 4; x < half - 2; x += 7) put('d_cart', x, bot + 8);
  }
  if (v === 1) { // зал: фонтан посередине, скамейки, прилавки
    put('s_fountain', mid - 1, by + (bh >> 1) + 1, 3, 2, 'low');
    for (const x of [mid - 5, mid + 5]) for (const y of [by + (bh >> 1) - 1, by + (bh >> 1) + 2]) put('s_bench', x, y, 1, 1, 'low');
    for (const x of [bx + 6, bx + 11, bx + bw - 13, bx + bw - 8]) for (const y of [by + 11, by + 15]) if (r() < .8) put('s_stall' + (r() * 2 | 0), x, y, 2);
  }
  for (const [x, y, w, h] of [[mid - 2, by, 4, 1], [mid - 2, by + bh - 1, 4, 1], [bx, by + (bh >> 1) - 1, 1, 3], [bx + bw - 1, by + (bh >> 1) - 1, 1, 3]]) gap(m, x, y, w, h);
  m.shops = []; // комнаты магазинов вместе со стенами: их обставит furnish()
  for (let k = 0, x = bx; k < 5; k++, x += 9) { const w = Math.min(k > 3 ? 8 : 10, bx + bw - x); m.shops.push({ x, y: by, w, h: shop + 1 }); if (v !== 2 || x >= half) m.shops.push({ x, y: bot, w, h: shop + 1 }); }
  const spot = (x, y) => { for (const [i, j] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]]) if (!solidAt(m, x + i, y + j) && !m.conts.some(c => c.tx === x + i && c.ty === y + j)) return [x + i, y + j]; return null; };
  for (let x = bx + 2; x < bx + bw - 3; x += 9) for (const y of [by + 3, by + bh - 6]) {
    const a = spot(x + 2, y), b = spot(x + 4, y + (v === 1 && y > by + 3 ? 1 : 2)), e = spot(x + 3, y + 1); if (a) loot(...a); if (b && r() < .6) loot(...b); if (e && r() < .5) enemy(m, ...e);
  }
}
