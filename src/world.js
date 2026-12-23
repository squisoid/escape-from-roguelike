// Карты: пролог (ручная сборка), процедурные рейды (база — в base.js). Коллизии, прямая видимость, поиск пути.

function newMap(w, h, g) { return { w, h, ground: new Array(w * h).fill(g), block: new Array(w * h).fill(0), objs: [], enemies: [], conts: [], extracts: [], lights: [], roads: [] }; }
function inb(m, x, y) { return x >= 0 && y >= 0 && x < m.w && y < m.h; }
function fill(m, x, y, w, h, g) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j)) m.ground[j * m.w + i] = g; }
function blocks(m, x, y, w, h, b) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j)) m.block[j * m.w + i] = b; }
function road(m, x, y, w, h, d) { fill(m, x, y, w, h, '.'); m.roads.push({ x, y, w, h, d }); }
function box(m, x, y, w, h, b, floor = '_') { fill(m, x, y, w, h, floor); blocks(m, x, y, w, 1, b); blocks(m, x, y + h - 1, w, 1, b); blocks(m, x, y, 1, h, b); blocks(m, x + w - 1, y, 1, h, b); }
function gap(m, x, y, w = 1, h = 1, floor = '_') { blocks(m, x, y, w, h, 0); fill(m, x, y, w, h, floor); }
// объект: якорь внизу по центру тайла; solid помечает тайл как препятствие
function obj(m, type, tx, ty, o = {}) {
  const ob = Object.assign({ type, x: tx * T + T / 2, y: ty * T + T - 1, tx, ty }, o);
  if (o.solid !== false && SOLID_OBJ[type]) m.block[ty * m.w + tx] = 'o';
  m.objs.push(ob); return ob;
}
const SOLID_OBJ = { tree: 1, barrel: 1, firebarrel: 1, lamp: 1, uaz: 1, module: 1, decor: 1 };
function cont(m, type, tx, ty, items) { m.conts.push({ type, tx, ty, x: tx * T + T / 2, y: ty * T + T - 2, items }); }
function enemy(m, tx, ty, o = {}) { m.enemies.push(Object.assign({ tx, ty }, o)); }

function solidAt(m, tx, ty) { return !inb(m, tx, ty) || !!m.block[ty * m.w + tx]; }
function bulletSolid(m, tx, ty) { if (!inb(m, tx, ty)) return true; const b = m.block[ty * m.w + tx]; return !!b && b !== 'fence' && b !== 'barrier' && b !== 'water' && b !== 'low'; }
function solidPx(m, x, y) { return solidAt(m, Math.floor(x / T), Math.floor(y / T)); }
// прямая видимость: шаги по 4px, забор и барьеры не мешают
function los(m, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (bulletSolid(m, Math.floor(x / T), Math.floor(y / T))) return false; }
  return true;
}
// BFS по тайлам, 8 направлений без срезания углов
function findPath(m, sx, sy, tx, ty, maxN = 3000) {
  if (solidAt(m, tx, ty) || (sx === tx && sy === ty)) return null;
  const W = m.w, prev = new Int32Array(m.w * m.h).fill(-1), q = [sx + sy * W], goal = tx + ty * W; prev[q[0]] = q[0];
  for (let h = 0; h < q.length; h++) {
    const c = q[h]; if (c === goal) break; if (h > maxN) return null;
    const cx = c % W, cy = (c / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy;
      if (solidAt(m, nx, ny) || (dx && dy && (solidAt(m, cx + dx, cy) || solidAt(m, cx, cy + dy)))) continue;
      const n = nx + ny * W; if (prev[n] < 0) { prev[n] = c; q.push(n); }
    }
  }
  if (prev[goal] < 0) return null;
  const pts = []; for (let c = goal; c !== prev[c]; c = prev[c]) pts.push({ x: (c % W) * T + T / 2, y: ((c / W) | 0) * T + T / 2 + 4 });
  return pts.reverse();
}
function reach(m, sx, sy) { // карта достижимости от точки
  const seen = new Uint8Array(m.w * m.h), q = [sx + sy * m.w]; seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % m.w, cy = (c / m.w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy, n = nx + ny * m.w; if (!solidAt(m, nx, ny) && !seen[n]) { seen[n] = 1; q.push(n); } } }
  return seen;
}

// ================= ПРОЛОГ =================
function buildPrologue() {
  const m = newMap(72, 48, '"'), r = R(7);
  m.name = 'Пролог: Дорога домой'; m.ambient = 0.2; m.rain = true; m.seed = 7;
  for (let i = 0; i < 50; i++) fill(m, r() * 72 | 0, r() * 48 | 0, 2 + r() * 5 | 0, 2 + r() * 4 | 0, ',');
  road(m, 0, 37, 62, 4, 'h'); road(m, 52, 8, 4, 33, 'v');
  fill(m, 44, 8, 27, 8, '.'); fill(m, 6, 11, 21, 22, ','); fill(m, 24, 15, 24, 16, '.');
  // бункер (база) и двор
  blocks(m, 56, 1, 12, 7, 'wall'); m.block[7 * m.w + 61] = 'door';
  m.door = obj(m, 'door', 61, 8, { solid: false, interact: 'door' });
  m.doorPos = { x: 61 * T + 8, y: 8 * T + 6 };
  blocks(m, 44, 16, 8, 1, 'fence'); blocks(m, 57, 16, 15, 1, 'fence'); blocks(m, 44, 8, 1, 8, 'fence');
  blocks(m, 48, 12, 2, 1, 'barrier'); blocks(m, 58, 13, 2, 1, 'barrier'); blocks(m, 64, 10, 2, 1, 'barrier');
  obj(m, 'firebarrel', 57, 11, { light: { r: 70, c: '255,140,50' } }); obj(m, 'lamp', 57, 15, { light: { r: 80, c: '255,220,150' } });
  enemy(m, 61, 11, { boss: true, w: 'ak74' }); enemy(m, 47, 10, { w: 'pm' }); enemy(m, 67, 13, { w: 'toz' });
  // склад
  box(m, 28, 17, 16, 12, 'wall'); gap(m, 28, 22, 1, 2); gap(m, 35, 28, 2, 1); gap(m, 43, 20, 1, 2);
  blocks(m, 32, 20, 1, 1, 'wall'); blocks(m, 39, 20, 1, 1, 'wall'); blocks(m, 32, 25, 1, 1, 'wall'); blocks(m, 39, 25, 1, 1, 'wall');
  m.cabinet = { x: 41 * T + 8, y: 18 * T + 14 };
  cont(m, 'cabinet', 41, 18, [{ id: 'fuel', n: 1 }, { id: 'wires', n: 2 }, { id: 'tape', n: 1 }]);
  cont(m, 'crate', 30, 18); cont(m, 'toolbox', 42, 26, [{ id: 'bolts', n: 4 }, { id: 'tape', n: 1 }]); cont(m, 'medbag', 30, 27, [{ id: 'bandage', n: 2 }, { id: 'alcohol', n: 1 }]);
  enemy(m, 34, 22, { w: 'toz' }); enemy(m, 40, 23, { w: 'pm' }); enemy(m, 47, 24, { w: 'pm' });
  obj(m, 'barrel', 45, 18, { v: 0 }); obj(m, 'barrel', 46, 18, { v: 1 }); cont(m, 'crate', 47, 29);
  obj(m, 'firebarrel', 36, 23, { light: { r: 60, c: '255,140,50' } });
  // контейнерный двор
  const ctr = (x, y, w, h, c) => blocks(m, x, y, w, h, c);
  ctr(8, 12, 6, 2, 'cr'); ctr(16, 12, 6, 2, 'cg'); ctr(7, 17, 5, 2, 'cu'); ctr(15, 17, 7, 2, 'cr');
  ctr(9, 22, 4, 2, 'cg'); ctr(18, 22, 6, 2, 'cu'); ctr(7, 27, 5, 2, 'cr'); ctr(16, 27, 5, 2, 'cg');
  m.body = { x: 13 * T + 8, y: 20 * T + 14 };
  cont(m, 'body', 13, 20, [{ id: 'ak74', n: 1, mag: 30 }, { id: 'a545', n: 60 }, { id: 'a545', n: 60 }, { id: 'a545', n: 30 }, { id: 'bandage', n: 1 }, { id: 'pack1', n: 1 }]);
  enemy(m, 11, 15, { w: 'pm' }); enemy(m, 23, 20, { w: 'pm' }); enemy(m, 14, 25, { w: 'toz' });
  cont(m, 'crate', 24, 15); cont(m, 'toolbox', 6, 24); cont(m, 'jacket', 20, 30);
  obj(m, 'barrel', 14, 15, { v: 2 }); obj(m, 'barrel', 25, 26, { v: 0 }); obj(m, 'firebarrel', 19, 20, { light: { r: 60, c: '255,140,50' } });
  // сторожка
  box(m, 2, 3, 8, 6, 'brick'); gap(m, 5, 8, 2, 1);
  cont(m, 'medbag', 3, 4); cont(m, 'safe', 8, 4, [{ id: 'gpu', n: 1 }, { id: 'chain', n: 1 }]); cont(m, 'jacket', 4, 6);
  enemy(m, 10, 10, { w: 'pm' });
  // место крушения
  obj(m, 'uaz', 7, 41, { solid: true }); m.block[41 * m.w + 6] = 'o'; m.block[41 * m.w + 8] = 'o';
  m.uaz = { x: 7 * T + 8, y: 42 * T + 6 };
  cont(m, 'uaz', 7, 42, [{ id: 'a9', n: 24 }, { id: 'medkit', n: 1 }, { id: 'bandage', n: 4 }, { id: 'stew', n: 1 }]);
  obj(m, 'firebarrel', 4, 41, { light: { r: 70, c: '255,120,40' }, hidden: true, fire: true });
  m.start = { x: 11 * T + 8, y: 43 * T + 8 };
  // обстановка
  blocks(m, 20, 41, 2, 1, 'barrier'); blocks(m, 38, 36, 2, 1, 'barrier'); blocks(m, 56, 28, 1, 2, 'barrier');
  for (const [x, y] of [[15, 36], [30, 36], [45, 36], [51, 30], [51, 20]]) obj(m, 'lamp', x, y, { light: { r: 80, c: '255,220,150' } });
  obj(m, 'barrel', 26, 34, { v: 1 }); obj(m, 'barrel', 27, 34, { v: 0 }); obj(m, 'barrel', 5, 30, { v: 2 });
  for (let i = 0; i < 26; i++) { const x = r() * 72 | 0, y = r() * 48 | 0; if (m.ground[y * m.w + x] === '.' && !m.block[y * m.w + x]) m.ground[y * m.w + x] = '~'; }
  scatterTrees(m, r, 140, (x, y) => !(x > 42 && y < 18) && !(x > 26 && x < 46 && y > 15 && y < 31));
  return m;
}
function scatterTrees(m, r, n, ok) {
  for (let i = 0; i < n; i++) {
    const x = 1 + r() * (m.w - 2) | 0, y = 1 + r() * (m.h - 2) | 0;
    if (!ok(x, y)) continue;
    let free = true; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (m.block[(y + j) * m.w + x + k] || m.ground[(y + j) * m.w + x + k] === '.' || m.ground[(y + j) * m.w + x + k] === '_') free = false;
    if (free && !m.conts.some(c => Math.abs(c.tx - x) < 2 && Math.abs(c.ty - y) < 2)) obj(m, 'tree', x, y, { v: r() * 5 | 0 });
  }
}

// Задание «Жетоны»: место пролога, каким его находят потом. Карта пролога, продлённая на запад по дороге: там грузовик колонны, до которого в прологе не дойти
function buildConvoy(seed) {
  const D = 28, p = buildPrologue(), m = newMap(p.w + D, p.h, '"'), r = R(seed), W = m.w, L = QUEST_PLACES.convoy;
  Object.assign(m, { name: L.name, seed: p.seed, danger: L.danger, rain: r() < .5, ambient: r() < .5 ? 0.2 : 0.48 }); m.tod = m.ambient < .3 ? 'день' : 'сумерки';
  for (let i = 0; i < 22; i++) fill(m, r() * D | 0, r() * m.h | 0, 2 + r() * 5 | 0, 2 + r() * 4 | 0, ',');
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { m.ground[y * W + x + D] = p.ground[y * p.w + x]; m.block[y * W + x + D] = p.block[y * p.w + x]; }
  const mv = o => { o.x += D * T; o.tx += D; return o; };
  m.objs = p.objs.map(mv); m.objs.find(o => o.interact === 'door').interact = null;
  m.roads = p.roads.map(q => q.d === 'h' ? { ...q, w: q.w + D } : { ...q, x: q.x + D }); fill(m, 0, 37, D, 4, '.');
  // что было выложено для пролога, герой уже забрал: в ящиках случайное
  m.conts = p.conts.filter(c => c.type !== 'body' && c.type !== 'uaz').map(c => { mv(c); delete c.items; return c; });
  // грузовик съехал с дороги и сгорел, груз вокруг
  obj(m, 'decor', 13, 38, { spr: 'd_truck', solid: false }); blocks(m, 11, 38, 5, 1, 'o');
  obj(m, 'firebarrel', 15, 37, { light: { r: 80, c: '255,120,40' }, hidden: true, fire: true });
  cont(m, 'crate', 8, 39); cont(m, 'medbag', 18, 41); obj(m, 'barrel', 9, 37, { v: 1 }); obj(m, 'barrel', 20, 36, { v: 0 }); blocks(m, 22, 38, 2, 1, 'barrier'); blocks(m, 4, 40, 2, 1, 'barrier');
  // отряд: вид тел — LOOKS.squad в art.js
  m.spots = [['boris', 'Борис', D + 13, 20], ['doc', 'Док', 10, 41], ['student', 'Студент', 17, 39], ['red', 'Рыжий', 15, 34]].map(([id, n, x, y]) => ({ id, x, y, spr: 'b_' + id, after: 'b_' + id + '_on', act: 'Снять жетон: ' + n }));
  // от бункера к колонне и обратно, или дальше по дороге
  m.start = { x: (D + 61) * T + 8, y: 12 * T + 10 };
  m.extracts = [{ x: (D + 61) * T + 8, y: 8 * T + 12, name: 'Бункер', kind: 'home' }, { x: 2 * T + 8, y: 42 * T + 12, name: 'Старая трасса', kind: 'trail' }];
  m.enemies = p.enemies.map(e => ({ tx: e.tx + D, ty: e.ty })).filter(e => Math.hypot(e.tx - D - 61, e.ty - 12) > 18);
  for (const [x, y] of [[7, 37], [19, 35], [14, 42], [D + 9, 35], [D + 33, 34]]) enemy(m, x, y);
  const pool = Object.entries(DANGER[L.danger].w), sum = pool.reduce((a, x) => a + x[1], 0);
  for (const e of m.enemies) { let q = r() * sum; e.w = pool.find(x => (q -= x[1]) < 0)[0]; }
  scatterTrees(m, r, 70, (x, y) => x < D && !m.spots.some(s => Math.abs(s.x - x) < 3 && Math.abs(s.y - y) < 3) && !m.enemies.some(e => e.tx === x && e.ty === y) && !(x < 5 && y > 40));
  return m;
}

// ================= ОЗЕРО И ЛОДКА =================
// Глубина озера в пикселях мира: больше нуля — вода, меньше — берег. Озеро — овал с неровным краем, центр у края карты, поэтому вода уходит за край
function lakeDepth(L, x, y) {
  return (1 - Math.hypot((x / T - L.cx) / L.rx, (y / T - L.cy) / L.ry)) * L.ry * T + (vnoise(x / 40 + L.n, y / 40) - .5) * 40 + (vnoise(x / 12, y / 12 + L.n) - .5) * 9;
}
// лодка — отдельный объект на воде, точка выхода — на берегу у края мостков. dir: 1 — берег справа от лодки, -1 — слева
function moor(m, e, x, y, dir) {
  Object.assign(e, { x: x + dir * 13, y: y + 6, kind: 'none' });
  const o = obj(m, 'decor', 0, 0, { spr: dir > 0 ? 'ex_boat' : 'ex_boat_l', solid: false, flat: true });
  Object.assign(o, { x: x - dir * 21, y: y + 27, k: y - 4 }); o.tx = o.x / T | 0; o.ty = o.y / T | 0;
}
// озеро у края s (0 север, 1 восток, 2 юг, 3 запад): место без построек, дорог и костров, где пропадёт меньше всего лута и врагов
function placeLake(m, s, e, far) {
  const W = m.w, H = m.h, dir = s === 1 ? -1 : 1; let best = null;
  for (const k of [1, .85, .7]) {
    for (let t = 8; t < (s % 2 ? H : W) - 8; t++) {
      const L = { cx: s === 1 ? W : s === 3 ? 0 : t, cy: s === 0 ? 1 : s === 2 ? H - 1 : t, rx: 14 * k, ry: 9.5 * k, n: (m.seed + t * 7) % 500 }, cells = [];
      const y = Math.round((s === 0 ? 5 : s === 2 ? H - 5 : t) * T); let x = L.cx * T + dir; while (x > 0 && x < W * T && lakeDepth(L, x, y) > 0) x += dir;
      if (x < 6 * T || x > (W - 6) * T || Math.hypot(x / T - m.start.x / T, y / T - m.start.y / T) < far) continue;
      let cost = 0, ok = true;
      for (let ty = 0; ty < H && ok; ty++) for (let tx = 0; tx < W; tx++) {
        const d = lakeDepth(L, tx * T + 8, ty * T + 8), land = tx * T + 8 - x, quay = land * dir > -5 * T && land * dir < 4 * T && ty * T > y - 3 * T && ty * T < y + 6 * T; // quay — у мостков: деревья не заслоняют лодку
        if (d < -20 && !quay) continue;
        const b = m.block[ty * W + tx], g = m.ground[ty * W + tx];
        if (b && b !== 'o' && b !== 'barrier' || g === '.' || g === '~' || g === '_') { ok = false; break; }
        cells.push([tx, ty, d]);
      }
      if (!ok) continue;
      const hit = new Set(cells.map(c => c[1] * W + c[0])), on = o => hit.has(o.ty * W + o.tx);
      if (m.objs.some(o => on(o) && o.type === 'firebarrel')) continue;
      cost = m.conts.filter(on).length * 2 + m.enemies.filter(on).length * 2 + m.objs.filter(o => on(o) && o.type !== 'tree').length;
      if (!best || cost < best.cost) best = { cost, L, cells, on, x, y };
    }
    if (best) break;
  }
  if (!best) return false;
  const wide = o => { const D = o.type === 'decor' && Object.values(DECOR).flat().find(d => d[0] === o.spr); return D ? D[1] : 1; };
  m.objs = m.objs.filter(o => { // широкий декор убирается целиком, даже если в воде только его край
    const w = wide(o); let gone = false; for (let i = 0; i < w; i++) gone = gone || best.on({ tx: o.tx + i, ty: o.ty });
    if (gone && m.block[o.ty * W + o.tx] === 'o') blocks(m, o.tx, o.ty, w, 1, 0); return !gone;
  });
  m.conts = m.conts.filter(c => !best.on(c)); m.enemies = m.enemies.filter(q => !best.on(q));
  for (const [tx, ty, d] of best.cells) { const wet = d > 0; m.block[ty * W + tx] = wet ? 'water' : 0; if (wet) m.ground[ty * W + tx] = 'w'; }
  m.lake = Object.assign(best.L, { bx: best.x, by: best.y });
  moor(m, e, best.x, best.y, dir);
  return true;
}

// ================= РЕЙД (процедурный) =================
function buildRaid(loc, seed) {
  if (loc === 'convoy') return buildConvoy(seed);
  for (let a = 0; a < 40; a++) { const m = tryRaid(loc, seed + a * 101); if (m) return m; }
  throw new Error('raid gen failed');
}
// профили генерации: чем застроена локация. pre — особые постройки до общей застройки
// вид выхода по названию
const EXIT_KIND = {
  'Ж/Д мост': 'bridge', 'Блокпост': 'gate', 'Дыра в заборе': 'fence', 'Канализация': 'sewer',
  'Лодочная станция': 'boat', 'Лесная тропа': 'trail', 'Старая трасса': 'car', 'Вышка': 'tower',
  'Переулок': 'fence', 'Метро': 'metro', 'Автобусная остановка': 'bus', 'Мост через реку': 'bridge',
  'Причал': 'boat', 'Таможня': 'gate', 'Портовые ворота': 'gate', 'Лодка контрабандиста': 'boat',
  'КПП': 'gate', 'Вертолётная площадка': 'heli', 'Пролом в стене': 'fence', 'Овраг': 'trail',
  'Депо': 'door', 'Сортировочная': 'rail', 'Пешеходный мост': 'bridge', 'Водокачка': 'tower',
  'Парковка': 'car', 'Погрузочная рампа': 'car', 'Служебный выход': 'door', 'Остановка': 'bus',
};
// декор локаций: [спрайт, ширина в клетках]
const DECOR = {
  zone: [['d_pipes', 3], ['d_transformer', 1], ['d_tires', 1]], forest: [['d_haystack', 2], ['d_well', 1], ['d_logs', 3]], city: [['d_dumpster', 2], ['d_kiosk', 2], ['d_sedan', 3]],
  port: [['d_bollard', 1], ['d_pallets', 1], ['d_container', 4]], military: [['d_sandbags', 2], ['d_wreck', 5], ['d_hedgehog', 1]], rail: [['d_signal', 1], ['d_sleepers', 2], ['d_cistern', 5]], mall: [['d_cart', 1], ['d_billboard', 3], ['d_vending', 1]],
};
const GEN = {
  zone: { ground: ',', patches: ['.', '"'], roadsH: 2, roadsV: 1, bld: [7, 8, 16, 6, 12], mats: ['wall'], floor: '_', tables: ['crate', 'crate', 'toolbox', 'toolbox', 'toolbox', 'medbag', 'jacket', 'pc'], safe: .08,
    conts: 40, barriers: 26, barrels: 22, trees: 60, exits: ['Ж/Д мост', 'Блокпост', 'Дыра в заборе', 'Канализация'] },
  forest: { ground: '"', patches: [','], roadsH: 1, roadsV: 1, bld: [6, 8, 14, 6, 10], mats: ['brick', 'wood'], floor: '_', tables: ['crate', 'toolbox', 'medbag', 'medbag', 'jacket', 'jacket', 'fridge', 'dresser', 'dresser'], safe: .06,
    conts: 10, barriers: 10, barrels: 14, trees: 260, exits: ['Лодочная станция', 'Лесная тропа', 'Старая трасса', 'Вышка'] },
  city: { ground: '.', patches: ['"', ','], roadsH: 2, roadsV: 2, bld: [14, 7, 12, 6, 9], mats: ['brick', 'brick', 'wall'], floor: '_', tables: ['jacket', 'jacket', 'medbag', 'medbag', 'crate', 'toolbox', 'fridge', 'fridge', 'dresser', 'dresser', 'pc'], safe: .12,
    conts: 4, barriers: 30, barrels: 12, trees: 40, cars: 14, exits: ['Переулок', 'Метро', 'Автобусная остановка', 'Мост через реку'] },
  port: { ground: ',', patches: ['.'], roadsH: 1, roadsV: 2, bld: [4, 14, 20, 8, 11], mats: ['wall'], floor: '_', tables: ['crate', 'crate', 'toolbox', 'toolbox', 'jacket', 'pc'], safe: .1,
    conts: 70, barriers: 16, barrels: 30, trees: 10, sea: true, exits: ['Причал', 'Таможня', 'Портовые ворота', 'Лодка контрабандиста'] },
  military: { ground: '"', patches: [',', '.'], roadsH: 1, roadsV: 1, bld: [6, 12, 16, 6, 8], mats: ['wall'], floor: '_', tables: ['crate', 'crate', 'crate', 'medbag', 'toolbox', 'pc'], safe: .15,
    conts: 16, contCols: ['cg'], barriers: 40, barrels: 10, trees: 90, fence: true, exits: ['КПП', 'Вертолётная площадка', 'Пролом в стене', 'Овраг'] },
  rail: { ground: ',', patches: ['"'], roadsH: 0, roadsV: 1, bld: [4, 8, 12, 6, 9], mats: ['brick', 'wood'], floor: '_', tables: ['crate', 'toolbox', 'toolbox', 'jacket', 'medbag', 'fridge', 'pc'], safe: .08,
    conts: 6, barriers: 14, barrels: 18, trees: 80, rails: true, exits: ['Депо', 'Сортировочная', 'Пешеходный мост', 'Водокачка'] },
  mall: { ground: '.', patches: ['"'], roadsH: 1, roadsV: 1, bld: [3, 8, 12, 6, 9], mats: ['brick'], floor: '_', tables: ['jacket', 'jacket', 'medbag', 'toolbox', 'crate', 'fridge', 'dresser', 'pc', 'pc'], safe: .14,
    conts: 6, barriers: 20, barrels: 8, trees: 30, cars: 22, mall: true, exits: ['Парковка', 'Погрузочная рампа', 'Служебный выход', 'Остановка'] },
};
function tryRaid(loc, seed) {
  const L = LOCATIONS[loc], G = GEN[loc], r = R(seed), W = 84, H = 60;
  const m = newMap(W, H, G.ground); m.name = L.name; m.seed = seed;
  const tod = r(); m.ambient = tod < .35 ? 0.18 : tod < .7 ? 0.48 : 0.72; m.tod = tod < .35 ? 'день' : tod < .7 ? 'сумерки' : 'ночь'; m.rain = r() < .4;
  for (let i = 0; i < 60; i++) fill(m, r() * W | 0, r() * H | 0, 2 + r() * 6 | 0, 2 + r() * 5 | 0, G.patches[r() * G.patches.length | 0]);
  const occ = new Uint8Array(W * H), mark = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j)) occ[j * W + i] = 1; };
  const free = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!inb(m, i, j) || occ[j * W + i] || m.block[j * W + i]) return false; return true; };
  const tables = G.tables, loot = (x, y, out) => { const t = r() < G.safe ? 'safe' : tables[r() * tables.length | 0]; cont(m, out && FURNITURE.includes(t) ? 'jacket' : t, x, y); }; // out — под открытым небом мебели нет
  const noSide = [], rooms = [], piers = [];
  // море у порта: нижние ряды — вода с причалами
  if (G.sea) {
    const sy = H - 11; noSide.push(2);
    for (let y = sy; y < H; y++) for (let x = 0; x < W; x++) { m.ground[y * W + x] = 'w'; m.block[y * W + x] = 'water'; }
    for (let x = 6; x < W - 8; x += 14 + (r() * 6 | 0)) { const len = 4 + r() * 5 | 0; gap(m, x, sy, 3, len, '_'); blocks(m, x, sy, 3, len, 0); mark(x, sy, 3, len); piers.push({ x, y: sy }); if (r() < .7) loot(x + 1, sy + len - 1, true); }
    mark(0, sy, W, H - sy);
    for (let x = 2; x < W - 2; x += 5) if (r() < .5) { obj(m, 'barrel', x, sy - 1, { v: r() * 3 | 0 }); mark(x, sy - 1, 1, 1); }
  }
  // военная база: бетонный забор по периметру с проломами
  if (G.fence) {
    const x0 = 6, y0 = 6, x1 = W - 7, y1 = H - 7;
    blocks(m, x0, y0, x1 - x0, 1, 'wall'); blocks(m, x0, y1, x1 - x0 + 1, 1, 'wall'); blocks(m, x0, y0, 1, y1 - y0, 'wall'); blocks(m, x1, y0, 1, y1 - y0, 'wall');
    for (const [x, y, w, h] of [[(W >> 1) - 2, y0, 4, 1], [(W >> 1) - 2, y1, 4, 1], [x0, (H >> 1) - 2, 1, 4], [x1, (H >> 1) - 2, 1, 4], [x0 + 10 + (r() * 20 | 0), y0, 2, 1], [x1, y0 + 8 + (r() * 10 | 0), 1, 2]]) { blocks(m, x, y, w, h, 0); mark(x - 1, y - 1, w + 2, h + 2); }
    for (let i = 0; i < 6; i++) { const x = x0 + 4 + i * 11; if (x < x1 - 4) { obj(m, 'lamp', x, y0 + 1, { light: { r: 90, c: '255,235,190' } }); mark(x, y0 + 1, 1, 1); } }
  }
  // ж/д станция: пути с вагонами и перрон
  if (G.rails) {
    m.rails = [];
    for (let k = 0; k < 4; k++) {
      const y = 10 + k * 9 + (r() * 3 | 0); fill(m, 0, y, W, 1, '='); m.rails.push({ y }); mark(0, y - 1, W, 3);
      for (let x = 2 + (r() * 8 | 0); x < W - 9; x += 10 + (r() * 10 | 0)) if (r() < .6) { const len = 6 + (r() * 3 | 0); blocks(m, x, y, len, 1, ['cr', 'cg', 'cu'][r() * 3 | 0]); if (r() < .4) loot(x + len, y, true); x += len; }
    }
    const py = 10 + 4 * 9 + 2; fill(m, 4, py, W - 8, 2, '_'); mark(4, py, W - 8, 2);
    const bx = 20 + (r() * 30 | 0); box(m, bx, py + 3, 20, 8, 'brick'); gap(m, bx + 9, py + 3, 2, 1); gap(m, bx + 9, py + 10, 2, 1); gap(m, bx, py + 6, 1, 2);
    rooms.push({ x: bx, y: py + 3, w: 20, h: 8, doors: [[bx + 9, py + 3], [bx + 10, py + 3], [bx + 9, py + 10], [bx + 10, py + 10], [bx, py + 6], [bx, py + 7]] });
    for (let k = 0; k < 4; k++) loot(bx + 2 + k * 4, py + 5 + (k % 2) * 2);
    for (let k = 0; k < 3; k++) enemy(m, bx + 3 + k * 5, py + 6);
    mark(bx - 1, py + 2, 22, 10);
  }
  // торговый центр: большое здание с секциями-магазинами
  if (G.mall) {
    const bw = 44, bh = 26, bx = (W - bw) >> 1, by = 12;
    box(m, bx, by, bw, bh, 'brick');
    for (let x = bx + 9; x < bx + bw - 4; x += 9) { blocks(m, x, by + 1, 1, 9, 'wall'); blocks(m, x, by + bh - 10, 1, 9, 'wall'); }
    blocks(m, bx + 1, by + 10, bw - 2, 1, 'wall'); blocks(m, bx + 1, by + bh - 11, bw - 2, 1, 'wall');
    for (let x = bx + 3; x < bx + bw - 3; x += 9) { gap(m, x, by + 10, 3, 1); gap(m, x, by + bh - 11, 3, 1); }
    for (const [x, y, w, h] of [[bx + (bw >> 1) - 2, by, 4, 1], [bx + (bw >> 1) - 2, by + bh - 1, 4, 1], [bx, by + (bh >> 1) - 1, 1, 3], [bx + bw - 1, by + (bh >> 1) - 1, 1, 3]]) gap(m, x, y, w, h);
    for (let x = bx + 2; x < bx + bw - 3; x += 9) for (const y of [by + 3, by + bh - 6]) { loot(x + 2, y); if (r() < .6) loot(x + 4, y + 2); if (r() < .5) enemy(m, x + 3, y + 1); }
    for (let x = bx + 4; x < bx + bw - 4; x += 8) { obj(m, 'lamp', x, by + (bh >> 1), { light: { r: 70, c: '220,230,255' } }); }
    mark(bx - 2, by - 2, bw + 4, bh + 4);
  }
  // дороги
  const hy = 8 + r() * (H - 19) | 0;
  const rowsH = G.roadsH ? Array.from({ length: G.roadsH }, (_, k) => k ? (hy + k * Math.floor((H - 8) / G.roadsH)) % (H - 12) + 4 : hy) : [];
  const colsV = Array.from({ length: G.roadsV }, (_, k) => (8 + r() * (W - 19) + k * 23) % (W - 10) + 3 | 0);
  // дорога не идёт сквозь море и крупные постройки
  const busy = (x, y, w, h) => { let n = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j) && (occ[j * W + i] || m.block[j * W + i])) n++; return n / (w * h); };
  for (const y of rowsH) if (busy(0, y, W, 3) < .2) { road(m, 0, y, W, 3, 'h'); mark(0, y, W, 3); }
  for (const x of colsV) { const yEnd = G.sea ? H - 11 : H; if (busy(x, 0, 3, yEnd) < .2) { road(m, x, 0, 3, yEnd, 'v'); mark(x, 0, 3, yEnd); } }
  // здания
  const [want, wmin, wmax, hmin, hmax] = G.bld; let placed = 0;
  for (let i = 0; i < 400 && placed < want; i++) {
    const w = wmin + r() * (wmax - wmin) | 0, h = hmin + r() * (hmax - hmin) | 0, x = 3 + r() * (W - w - 6) | 0, y = 3 + r() * (H - h - 6) | 0;
    if (!free(x - 2, y - 2, w + 4, h + 4)) continue;
    box(m, x, y, w, h, G.mats[r() * G.mats.length | 0], G.floor);
    const sides = [0, 1, 2, 3].sort(() => r() - .5).slice(0, 2), doors = [];
    for (const s of sides) {
      if (s < 2) { const dx = x + 2 + r() * (w - 5) | 0, dy = s ? y + h - 1 : y; gap(m, dx, dy, 2, 1); mark(dx, dy + (s ? 1 : -1), 2, 1); doors.push([dx, dy], [dx + 1, dy]); }
      else { const dy = y + 2 + r() * (h - 5) | 0, dx = s === 3 ? x + w - 1 : x; gap(m, dx, dy, 1, 2); mark(dx + (s === 3 ? 1 : -1), dy, 1, 2); doors.push([dx, dy], [dx, dy + 1]); }
    }
    rooms.push({ x, y, w, h, doors });
    mark(x - 1, y - 1, w + 2, h + 2);
    if (w > 10 && h > 8) { blocks(m, x + (w >> 1), y + (h >> 1), 1, 1, m.block[y * W + x]); }
    const nl = 2 + r() * 3 | 0;
    for (let k = 0; k < nl; k++) {
      const cx = x + 1 + r() * (w - 2) | 0, cy = y + 1 + r() * (h - 2) | 0;
      if (m.block[cy * W + cx] || m.conts.some(c => c.tx === cx && c.ty === cy)) continue;
      loot(cx, cy);
    }
    const ne = r() * 2.4 | 0;
    for (let k = 0; k < ne; k++) { const ex = x + 1 + r() * (w - 2) | 0, ey = y + 1 + r() * (h - 2) | 0; if (!m.block[ey * W + ex]) enemy(m, ex, ey); }
    placed++;
  }
  // морские контейнеры
  const cols = G.contCols || ['cr', 'cg', 'cu'];
  for (let i = 0; i < G.conts; i++) {
    const w = 3 + r() * 5 | 0, h = r() < .5 ? 2 : 1, x = 2 + r() * (W - w - 4) | 0, y = 2 + r() * (H - h - 4) | 0;
    if (free(x - 1, y - 1, w + 2, h + 2)) { blocks(m, x, y, w, h, cols[r() * cols.length | 0]); mark(x - 1, y - 1, w + 2, h + 2); }
  }
  // брошенные машины
  for (let i = 0; i < (G.cars || 0); i++) { const x = 3 + r() * (W - 6) | 0, y = 3 + r() * (H - 6) | 0; if (free(x - 1, y - 1, 4, 3)) { obj(m, 'uaz', x + 1, y, {}); blocks(m, x, y, 3, 1, 'o'); mark(x - 1, y - 1, 4, 3); if (r() < .3) loot(x + 3, y, true); } }
  // барьеры, бочки, фонари
  for (let i = 0; i < G.barriers; i++) { const x = 2 + r() * (W - 4) | 0, y = 2 + r() * (H - 4) | 0, w = r() < .5 ? 2 : 1; if (free(x - 1, y - 1, w + 2, 3)) { blocks(m, x, y, w, 1, 'barrier'); mark(x - 1, y - 1, w + 2, 3); } }
  for (let i = 0; i < G.barrels; i++) { const x = 2 + r() * (W - 4) | 0, y = 2 + r() * (H - 4) | 0; if (free(x - 1, y - 1, 3, 3)) { obj(m, 'barrel', x, y, { v: r() * 3 | 0 }); mark(x, y, 1, 1); } }
  for (const ry of rowsH) for (let x = 4; x < W; x += 14) { const y = ry - 1; if (free(x, y, 1, 1)) { obj(m, 'lamp', x, y, { light: { r: 80, c: '255,220,150' } }); mark(x, y, 1, 1); } }
  // декор локации
  for (let i = 0, n = 0; i < 300 && n < 24; i++) {
    const [spr, w] = DECOR[loc][r() * DECOR[loc].length | 0], x = 2 + r() * (W - 4) | 0, y = 2 + r() * (H - 4) | 0;
    if (free(x - 1, y - 1, w + 2, 3)) { obj(m, 'decor', x, y, { spr }); if (w > 1) blocks(m, x, y, w, 1, 'o'); if (w > 1) m.objs[m.objs.length - 1].x += (w - 1) * T / 2; mark(x - 1, y - 1, w + 2, 3); n++; }
  }
  // лут снаружи
  for (let i = 0; i < 10; i++) { const x = 2 + r() * (W - 4) | 0, y = 2 + r() * (H - 4) | 0; if (free(x, y, 1, 1)) { loot(x, y, true); mark(x, y, 1, 1); } }
  // лагеря бандитов
  let need = L.enemies - m.enemies.length;
  for (let i = 0; i < 80 && need > 0; i++) {
    const x = 4 + r() * (W - 8) | 0, y = 4 + r() * (H - 8) | 0; if (!free(x - 2, y - 2, 5, 5)) continue;
    obj(m, 'firebarrel', x, y, { light: { r: 64, c: '255,140,50' } }); mark(x - 2, y - 2, 5, 5);
    const n = 1 + r() * 3 | 0; for (let k = 0; k < n && need > 0; k++, need--) enemy(m, x + [-1, 1, 0, 0][k % 4], y + [0, 0, -1, 1][k % 4]);
    if (r() < .6) cont(m, 'crate', x + 1, y + 1);
  }
  scatterTrees(m, r, G.trees, (x, y) => !occ[y * W + x] && m.ground[y * W + x] !== 'w');
  for (let i = 0; i < 30; i++) { const x = r() * W | 0, y = r() * H | 0; if (m.ground[y * W + x] === '.' && !m.block[y * W + x]) m.ground[y * W + x] = '~'; }
  // спавн и выходы: противоположные края (не со стороны моря)
  const sides = [0, 1, 2, 3].filter(s => !noSide.includes(s)), side = sides[r() * sides.length | 0], edgePt = (s) => {
    for (let k = 0; k < 200; k++) {
      const t = 3 + r() * ((s % 2 ? H : W) - 6) | 0, d = 1 + (r() * 3 | 0);
      const x = s === 0 ? t : s === 1 ? W - 1 - d : s === 2 ? t : d, y = s === 0 ? d : s === 1 ? t : s === 2 ? H - 1 - d : t;
      if (!solidAt(m, x, y) && !solidAt(m, x + 1, y) && !solidAt(m, x, y + 1)) return { x, y };
    }
    return null;
  };
  const sp = edgePt(side); if (!sp) return null;
  m.start = { x: sp.x * T + 8, y: sp.y * T + 10 };
  const exSides = [(side + 2) % 4, (side + 1 + (r() < .5 ? 0 : 2)) % 4].map(s => noSide.includes(s) ? (s + 1) % 4 === side ? (s + 3) % 4 : (s + 1) % 4 : s);
  for (const s of exSides) {
    const p = edgePt(s); if (!p) return null;
    const name = G.exits[m.extracts.length + (r() < .5 ? 0 : 2)];
    m.extracts.push({ x: p.x * T + 8, y: p.y * T + 12, name, kind: EXIT_KIND[name], side: s });
  }
  // лодка стоит на воде: в порту — у морского причала, в других местах — на озере
  for (const e of m.extracts.filter(e => e.kind === 'boat')) {
    if (!G.sea) { 
      const other = m.extracts.find(o => o !== e).side, S4 = [e.side, ...[0, 1, 2, 3].filter(s => s !== e.side && s !== side && s !== other)]; // на своём краю места нет — озеро ляжет у свободного
      if (!S4.some(s => placeLake(m, s, e, 30))) return null; continue;
    }
    const D = q => Math.min(Math.hypot(q.x - sp.x, q.y - sp.y), ...m.extracts.filter(o => o !== e).map(o => Math.hypot(q.x - o.x / T, q.y - o.y / T))), q = piers.sort((a, b) => D(b) - D(a))[0];
    if (!q || Math.hypot(q.x - sp.x, q.y - sp.y) < 25) return null;
    moor(m, e, q.x * T - 3, q.y * T + 26, 1);
  }
  // связность
  const seen = reach(m, sp.x, sp.y);
  for (const e of m.extracts) if (!seen[Math.floor(e.y / T) * W + Math.floor(e.x / T)]) return null;
  m.conts = m.conts.filter(c => seen[c.ty * W + c.tx]);
  m.enemies = m.enemies.filter(e => seen[e.ty * W + e.tx] && Math.hypot(e.tx - sp.x, e.ty - sp.y) > 18);
  // оружие бандитов — по рейтингу опасности карты
  const D = DANGER[L.danger], pool = Object.entries(D.w), sum = pool.reduce((a, x) => a + x[1], 0);
  m.enemies.forEach(e => { let q = r() * sum; e.w = pool.find(x => (q -= x[1]) < 0)[0]; });
  // запертая комната: двери на замке, внутри сейфы; открывается ключом этой локации
  const okR = rooms.filter(q => seen[(q.y + 1) * W + q.x + 1] || seen[(q.y + (q.h >> 1)) * W + q.x + (q.w >> 1)]), room = okR[r() * okR.length | 0];
  if (room) {
    const inside = (tx, ty) => tx > room.x && tx < room.x + room.w - 1 && ty > room.y && ty < room.y + room.h - 1;
    m.enemies = m.enemies.filter(e => !inside(e.tx, e.ty));
    for (const [tx, ty] of room.doors) blocks(m, tx, ty, 1, 1, 'door');
    for (let k = 0; k < room.doors.length; k += 2) { const d = room.doors.slice(k, k + 2); const o = obj(m, 'lock', d[0][0], d[0][1], { interact: 'lock', key: 'key_' + loc, doors: d, solid: false }); o.x = (d[0][0] + d[1][0]) / 2 * T + T / 2; o.y = (d[0][1] + d[1][1]) / 2 * T + T - 1; } // замок на каждой двери
    const spots = []; for (let ty = room.y + 1; ty < room.y + room.h - 1; ty++) for (let tx = room.x + 1; tx < room.x + room.w - 1; tx++) if (!m.block[ty * W + tx] && !m.conts.some(c => c.tx === tx && c.ty === ty)) spots.push([tx, ty]);
    spots.sort(() => r() - .5).slice(0, 3).forEach(([tx, ty], k) => { cont(m, k < 2 ? 'safe' : 'crate', tx, ty); if (k < 2) m.conts[m.conts.length - 1].vault = loc; });
    m.lockedRoom = room;
    // запертое здание могло перекрыть единственный проход: тогда карта собирается заново
    const open = reach(m, sp.x, sp.y); if (m.extracts.some(e => !open[Math.floor(e.y / T) * W + Math.floor(e.x / T)])) return null;
  }
  // платный выход: машина проводника там, где она сильнее всего сокращает дорогу от лута до выхода
  const inRoom = (x, y) => room && x >= room.x - 1 && x <= room.x + room.w && y >= room.y - 1 && y <= room.y + room.h;
  const away = (x, y, q) => Math.hypot(q.x / T - x, q.y / T - y), exD = m.conts.map(c => Math.min(...m.extracts.map(e => away(c.tx, c.ty, e))));
  let car = null, best = 0;
  for (let y = 6; y < H - 6; y += 2) for (let x = 6; x < W - 6; x += 2) {
    if (!seen[y * W + x] || inRoom(x, y) || away(x, y, m.start) < 18 || m.extracts.some(e => away(x, y, e) < 16)) continue;
    let ok = true; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (solidAt(m, x + i, y + j) || m.conts.some(c => c.tx === x + i && c.ty === y + j)) ok = false;
    const save = ok ? m.conts.reduce((a, c, k) => a + Math.max(0, exD[k] - Math.hypot(c.tx - x, c.ty - y)), 0) : 0;
    if (save > best) { best = save; car = { x, y }; }
  }
  if (car) {
    m.extracts.push({ x: car.x * T + 8, y: car.y * T + 12, name: 'Машина проводника', kind: 'car', cost: 400 + L.danger * 250 });
    m.enemies = m.enemies.filter(e => Math.hypot(e.tx - car.x, e.ty - car.y) > 6); // у самой машины никто не стоит
  }
  // дикий ЧВК: ходит по карте, лутает и уходит через выход
  const pc = m.enemies.filter(e => Math.hypot(e.tx - sp.x, e.ty - sp.y) > 25);
  if (L.danger >= 2 && pc.length && r() < 0.65) Object.assign(pc[r() * pc.length | 0], { pmc: true, w: L.danger >= 4 ? 'akm' : 'ak74' });
  // босс локации с охраной
  const B = BOSSES[loc], cand = m.enemies.filter(e => !e.pmc && Math.hypot(e.tx - sp.x, e.ty - sp.y) > 30), bo = (cand.length ? cand : m.enemies)[r() * (cand.length || m.enemies.length) | 0];
  if (bo) {
    Object.assign(bo, { boss: loc, w: B.w });
    const C = B.crew; for (let k = 0, n = 0; C && k < 24 && n < C.n; k++) { const tx = bo.tx + (r() * 5 | 0) - 2, ty = bo.ty + (r() * 5 | 0) - 2; if (!solidAt(m, tx, ty) && seen[ty * W + tx] && !(room && tx >= room.x && tx < room.x + room.w && ty >= room.y && ty < room.y + room.h)) { enemy(m, tx, ty, { w: C.w[r() * C.w.length | 0], guard: loc }); n++; } }
  }
  m.danger = L.danger;
  return m;
}
