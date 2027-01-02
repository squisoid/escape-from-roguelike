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
function bulletSolid(m, tx, ty) { if (!inb(m, tx, ty)) return true; const b = m.block[ty * m.w + tx]; return !!b && b !== 'fence' && b !== 'barrier' && b !== 'water' && b !== 'low' && !WIN_OF[b]; }
// палатки уже своих клеток: сколько пикселей мира пусто слева и справа от стенок. По этому контуру идут и шаги, и пули, и взгляд со светом
const NARROW = { s_mtent: [4, 2] };
// карта собрана: правим преграды под картинки предметов
function fitBlocks(m) {
  m.narrow = new Map(); // клетка → [левый, правый край преграды], пиксели мира
  for (const o of m.objs) {
    // мешки с песком — низкое укрытие: пройти нельзя, стрелять поверх можно. Одно правило на все карты, как бы их ни поставили
    if (o.spr === 'd_sandbags') { const n = o.cells || (o.x > o.tx * T + T / 2 ? 2 : 1); for (let i = 0; i < n; i++) { const q = o.ty * m.w + o.tx + i; if (m.block[q] === 'o') m.block[q] = 'low'; } }
    const N = NARROW[o.spr]; if (N) for (const [tx, a, b] of [[o.tx, N[0], 0], [o.tx + o.cells - 1, 0, N[1]]]) m.narrow.set(o.ty * m.w + tx, [tx * T + a, (tx + 1) * T - b]);
  }
}
const narrowAt = (m, tx, ty) => m.narrow && m.narrow.size ? m.narrow.get(ty * m.w + tx) : undefined;
// то же, что solidAt и bulletSolid, но для точки: учитывает контур узких предметов
function pastNarrow(m, x, y) { const q = narrowAt(m, Math.floor(x / T), Math.floor(y / T)); return !!q && (x < q[0] || x >= q[1]); }
function bulletPx(m, x, y) { return bulletSolid(m, Math.floor(x / T), Math.floor(y / T)) && !pastNarrow(m, x, y); }
function solidPx(m, x, y) { return solidAt(m, Math.floor(x / T), Math.floor(y / T)) && !pastNarrow(m, x, y); }
// Что не заслоняет обзор и свет, хотя пройти и прострелить нельзя: низкое (бочки, шины), решётчатое (тележка, качели) и тонкие столбы.
// Новый такой предмет — добавить сюда; остальное закрывает вид целой клеткой
const SEE_PAST = new Set(['barrel', 'firebarrel', 'lamp', 'd_cart', 'd_bollard', 'd_pallets', 'd_tires', 'd_hedgehog', 'd_sleepers', 'd_pipes', 'd_sandbags', 'd_well', 'd_billboard', 'd_signal',
  's_planks', 's_coal', 's_sand', 's_swing', 's_slide', 's_crane', 's_flag', 'q_tap', 'q_buoy', 'q_ant']);
const TRUNK_R = 4, SPR_W = {}; // ствол дерева — круг, а не клетка; SPR_W — сколько клеток занимает декор
// клетки с такими предметами: номер → радиус (0 — видно насквозь); пересчёт, когда на карте появился новый предмет
function seeCells(m) {
  if (m.see && m.seeN === m.objs.length) return m.see;
  if (!SPR_W.d_pipes) for (const l of Object.values(DECOR)) for (const [k, w] of l) SPR_W[k] = w;
  m.see = new Map(); m.seeN = m.objs.length;
  for (const o of m.objs) {
    const k = o.type === 'decor' ? o.spr : o.type, r = k === 'tree' ? TRUNK_R : SEE_PAST.has(String(k).replace(/_(on|gen|fire)$/, '')) ? 0 : -1; if (r < 0) continue;
    const n = o.cells || SPR_W[k] || 1, x0 = Math.round((o.x - n * T / 2) / T); for (let i = 0; i < n; i++) m.see.set(o.ty * m.w + x0 + i, r);
  }
  return m.see;
}
// закрывает ли клетка вид: −1 целиком, 0 нет, больше 0 — только круг этого радиуса в середине
function sightCell(m, tx, ty) {
  if (!bulletSolid(m, tx, ty)) return 0; if (!inb(m, tx, ty) || m.block[ty * m.w + tx] !== 'o') return -1;
  return m.seeFurn ? 0 : seeCells(m).get(ty * m.w + tx) ?? -1;
}
// расстояние до первой преграды для взгляда и света по лучу (обход сетки DDA), не дальше R
function sightDist(m, ox, oy, c, s, R) {
  let tx = Math.floor(ox / T), ty = Math.floor(oy / T);
  const stx = c > 0 ? 1 : -1, sty = s > 0 ? 1 : -1, ddx = Math.abs(T / (c || 1e-9)), ddy = Math.abs(T / (s || 1e-9));
  let mx = (c > 0 ? (tx + 1) * T - ox : ox - tx * T) / Math.abs(c || 1e-9), my = (s > 0 ? (ty + 1) * T - oy : oy - ty * T) / Math.abs(s || 1e-9);
  for (;;) {
    let d; if (mx < my) { d = mx; mx += ddx; tx += stx; } else { d = my; my += ddy; ty += sty; }
    if (d >= R) return R;
    const r = sightCell(m, tx, ty);
    if (r < 0) {
      const q = narrowAt(m, tx, ty); if (!q) return d;
      // узкий предмет: где луч входит в его контур, если входит до выхода из клетки
      const x = ox + c * d; if (x >= q[0] && x <= q[1]) return d;
      const e = (((x < q[0]) ? q[0] : q[1]) - ox) / (c || 1e-9); if (e > d && e < Math.min(mx, my)) return Math.min(e, R);
      continue;
    }
    if (r) { const qx = tx * T + T / 2 - ox, qy = ty * T + T - 5 - oy, side = qx * s - qy * c; if (Math.abs(side) < r) { d = qx * c + qy * s - Math.sqrt(r * r - side * side); if (d > 0) return Math.min(d, R); } }
  }
}
// видно ли точку: то же, что закрывает свет и туман
function los(m, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, R = Math.hypot(dx, dy) - 4; return R <= 0 || sightDist(m, x0, y0, dx / (R + 4), dy / (R + 4), R) >= R; }
// долетит ли пуля или осколок: шаги по 4px, забор и барьеры не мешают. Видно бывает и то, что прикрыто бочкой
function shotClear(m, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 4);
  for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (bulletPx(m, x, y)) return false; }
  return true;
}
// BFS по тайлам, 8 направлений без срезания углов
// клетки, куда можно встать, чтобы оказаться у цели: сама клетка, а если она занята (сервер, шкаф, бочка) — ближайшие свободные вокруг
function besideOf(m, tx, ty) {
  if (!solidAt(m, tx, ty)) return [tx + ty * m.w];
  for (const R of [[[0, 1], [1, 0], [-1, 0], [0, -1]], [[1, 1], [-1, 1], [1, -1], [-1, -1]], [[0, 2], [2, 0], [-2, 0], [0, -2]]]) {
    const out = R.map(([dx, dy]) => [tx + dx, ty + dy]).filter(([x, y]) => !solidAt(m, x, y)); if (out.length) return out.map(([x, y]) => x + y * m.w);
  }
  return [];
}
// путь по клеткам в обход стен; [] — уже на месте, null — дороги нет
function findPath(m, sx, sy, tx, ty) {
  const W = m.w, goals = besideOf(m, tx, ty), s = sx + sy * W; if (!goals.length || !inb(m, sx, sy)) return null;
  if (goals.includes(s)) return [];
  const prev = new Int32Array(m.w * m.h).fill(-1), q = [s]; prev[s] = s; let goal = -1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h]; if (goals.includes(c)) { goal = c; break; }
    const cx = c % W, cy = (c / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy;
      if (solidAt(m, nx, ny) || (dx && dy && (solidAt(m, cx + dx, cy) || solidAt(m, cx, cy + dy)))) continue;
      const n = nx + ny * W; if (prev[n] < 0) { prev[n] = c; q.push(n); }
    }
  }
  if (goal < 0) return null;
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
  enemy(m, 61, 11, { boss: true, w: 'toz', bag: [{ id: 'ak74', n: 1, mag: 30 }, { id: 'a545', n: 60 }] }); /* АК у Бригадира в вещах: достаётся герою */ enemy(m, 47, 10, { w: 'pm' }); enemy(m, 67, 13, { w: 'toz' });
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
  cont(m, 'body', 13, 20, [{ id: 'kedr', n: 1, mag: 20 }, { id: 'a9', n: 50 }, { id: 'a9', n: 50 }, { id: 'a9', n: 50 }, { id: 'bandage', n: 1 }, { id: 'pack1', n: 1 }]);
  enemy(m, 11, 15, { w: 'pm' }); enemy(m, 23, 20, { w: 'pm' }); enemy(m, 14, 25, { w: 'toz' });
  cont(m, 'crate', 24, 15); cont(m, 'toolbox', 6, 24); cont(m, 'jacket', 20, 30);
  obj(m, 'barrel', 14, 15, { v: 2 }); obj(m, 'barrel', 25, 26, { v: 0 }); obj(m, 'firebarrel', 19, 20, { light: { r: 60, c: '255,140,50' } });
  // сторожка
  box(m, 2, 3, 8, 6, 'brick'); gap(m, 5, 8, 2, 1);
  cont(m, 'medbag', 3, 4); cont(m, 'safe', 8, 4, [{ id: 'gpu', n: 1 }, { id: 'chain', n: 1 }]); cont(m, 'jacket', 4, 6);
  enemy(m, 10, 10, { w: 'pm' });
  // место крушения
  obj(m, 'uaz', 7, 41, { solid: true }); m.block[41 * m.w + 6] = 'o'; m.block[41 * m.w + 8] = 'o';
  m.uaz = { x: 7 * T + 8, y: 41 * T + 4 };
  cont(m, 'uaz', 7, 42, [{ id: 'a9', n: 24 }, { id: 'medkit', n: 1 }, { id: 'bandage', n: 4 }, { id: 'stew', n: 1 }]); m.conts[m.conts.length - 1].y = 42 * T - 1; // добыча в кузове, а не на земле перед ним
  Object.assign(obj(m, 'firebarrel', 4, 41, { light: { r: 70, c: '255,120,40' }, hidden: true, fire: true }) || m.objs[m.objs.length - 1], { x: 6 * T + 4 }); // горит мотор УАЗа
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
  Object.assign(m, { name: L.name, seed: p.seed, danger: L.danger, rain: r() < .5, ambient: r() < .5 ? 0.2 : 0.48 }); m.tod = m.ambient < .3 ? 'день' : 'сумерки'; m.sun = true;
  for (let i = 0; i < 22; i++) fill(m, r() * D | 0, r() * m.h | 0, 2 + r() * 5 | 0, 2 + r() * 4 | 0, ',');
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { m.ground[y * W + x + D] = p.ground[y * p.w + x]; m.block[y * W + x + D] = p.block[y * p.w + x]; }
  const mv = o => { o.x += D * T; o.tx += D; return o; };
  m.objs = p.objs.map(mv); m.objs.find(o => o.interact === 'door').interact = null;
  m.roads = p.roads.map(q => q.d === 'h' ? { ...q, w: q.w + D } : { ...q, x: q.x + D }); fill(m, 0, 37, D, 4, '.');
  // что было выложено для пролога, герой уже забрал: в ящиках случайное
  m.conts = p.conts.filter(c => c.type !== 'body' && c.type !== 'uaz').map(c => { mv(c); delete c.items; return c; });
  m.blds = [{ x: D + 28, y: 17, w: 16, h: 12 }, { x: D + 2, y: 3, w: 8, h: 6 }]; // склад и сторожка
  // грузовик съехал с дороги и сгорел, груз вокруг. Полоса рядом с ним пустая: по ней приезжают мародёры (src/convoy.js)
  const put = (spr, x, y, n = 1, b = 'low') => { const o = obj(m, 'decor', x, y, { spr, solid: false }); o.cells = n; o.x = x * T + n * T / 2; if (b) blocks(m, x, y, n, 1, b); return o; };
  put('c_truck', 11, 38, 5, 'o'); put('c_tyre', 18, 38, 1, 0); put('c_debris', 8, 37, 2); put('c_boxes', 11, 35, 2);
  obj(m, 'firebarrel', 15, 37, { light: { r: 80, c: '255,120,40' }, hidden: true, fire: true });
  cont(m, 'crate', 14, 34); cont(m, 'crate', 7, 35); cont(m, 'medbag', 18, 42, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }]); cont(m, 'medbag', D + 15, 21, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 1 }]); obj(m, 'barrel', 9, 36, { v: 1 }); obj(m, 'barrel', 21, 36, { v: 0 }); blocks(m, 23, 36, 2, 1, 'barrier');
  // пулемёт с колонны в мешках, к нему патроны
  m.nest = put('h_nest', 21, 43, 1, 0); m.nest.interact = 'cvgun'; cont(m, 'crate', 24, 44, []); m.conts[m.conts.length - 1].ammo = true;
  // отряд: вид тел — LOOKS.squad в art.js. У Рыжего жетон уже сорвали
  m.spots = [['boris', 'Борис', D + 13, 20], ['doc', 'Док', 10, 42], ['student', 'Студент', 18, 36], ['red', 'Рыжий', 17, 33]].map(([id, n, x, y]) => ({ id, x, y, spr: 'b_' + id, after: 'b_' + id + '_on', act: 'Снять жетон: ' + n }));
  Object.assign(m.spots[3], { spr: 'b_red_on', act: 'Осмотреть: Рыжий', work: 'Осматриваю Рыжего…', t: 2 });
  // от бункера к колонне и обратно, или дальше по дороге. Бункер — дверь в стене, своей картинки у выхода нет
  m.start = { x: (D + 61) * T + 8, y: 12 * T + 10 };
  m.extracts = [{ x: (D + 61) * T + 8, y: 8 * T + 12, name: 'Бункер', kind: 'none' }, { x: 2 * T + 8, y: 43 * T + 12, name: 'Старая трасса', kind: 'trail' }];
  m.enemies = p.enemies.map(e => ({ tx: e.tx + D, ty: e.ty })).filter(e => Math.hypot(e.tx - D - 61, e.ty - 12) > 18);
  for (const [x, y] of [[D + 9, 35], [D + 33, 34]]) enemy(m, x, y);
  // мародёры у грузовика и двое на дороге к нему
  ['mp133', 'kedr', 'toz', 'aks74u', 'kedr', 'toz', 'kedr'].forEach((w, i) => { const [x, y] = [[9, 39], [16, 35], [13, 41], [12, 33], [20, 38], [D + 1, 38], [D + 4, 36]][i]; enemy(m, x, y, { w, guard: 'convoy' }); });
  const pool = Object.entries(DANGER[L.danger].w), sum = pool.reduce((a, x) => a + x[1], 0);
  for (const e of m.enemies) { let q = r() * sum; e.w = e.guard ? e.w : pool.find(x => (q -= x[1]) < 0)[0]; }
  scatterTrees(m, r, 70, (x, y) => x < D && !m.spots.some(s => Math.abs(s.x - x) < 3 && Math.abs(s.y - y) < 3) && !m.enemies.some(e => e.tx === x && e.ty === y) && !(x < 5 && y > 40) && !(y > 32 && y < 47));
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
        if (b && b !== 'o' && b !== 'barrier' || g === '.' || g === '~' || g === '_' || inSite(m, tx, ty)) { ok = false; break; }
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

// ================= МЕСТА ВЫХОДОВ =================
// Выход ставится туда, где он уместен: дыра — в забор вдоль края карты, КПП — на конец дороги, дрезина — на рельсы, дверь — в стену здания.
// blds — здания [{x, y, w, h}], far — сколько клеток до входа не меньше, taken — уже расставленные выходы
function siteExit(m, e, blds, taken, r) {
  const W = m.w, H = m.h, k = e.kind, N = e.name, wild = m.block.map(b => b === 'o' || b === 'barrier' || b === 'cr' || b === 'cg' || b === 'cu');
  for (const o of m.objs) for (let i = 0; i < (o.cells || 0); i++) wild[o.ty * W + o.tx + i] = true; // вагоны, в том числе платформы ('low')
  const roadsV = m.roads.filter(q => q.d === 'v'), roadsH = m.roads.filter(q => q.d === 'h'), onRoad = (x, y) => m.roads.some(q => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
  // прямоугольник без зданий, воды, рельсов, костров, входа и других выходов; деревья, бочки, ящики и контейнеры из него потом убираются
  const ok = (x, y, w, h, o = {}) => {
    if (x < 0 || y < 0 || x + w > W || y + h > H) return false;
    if ((m.sites || []).some(s => x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + h > s.y)) return false; // особые места остаются целыми
    const V = m.wagon; if (V && x < V.x + V.w + 2 && x + w > V.x - 2 && y < V.y + V.h + 2 && y + h > V.y - 2) return false; // вагон связи из сюжетного рейда
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const n = j * W + i, b = m.block[n]; if (b && !wild[n] || m.ground[n] === 'w' || m.ground[n] === '=' && !o.rail || !o.road && onRoad(i, j) || !o.edge && blds.some(q => i >= q.x && i < q.x + q.w && j >= q.y && j < q.y + q.h)) return false; }
    const hit = (px, py) => px / T > x - 1 && px / T < x + w + 1 && py / T > y - 1 && py / T < y + h + 1;
    return !hit(m.start.x, m.start.y) && !taken.some(q => hit(q.x, q.y)) && !m.objs.some(q => q.type === 'firebarrel' && hit(q.x, q.y));
  };
  // из мест-кандидатов [x, y, данные] — случайное, но не ближе 30 клеток к входу и 22 к другому выходу; если таких нет, пороги ниже
  const pick = C => { for (const f of [1, .8, .65]) { const G = C.filter(c => Math.hypot(c[0] - m.start.x / T, c[1] - m.start.y / T) > 30 * f && taken.every(q => Math.hypot(c[0] - q.x / T, c[1] - q.y / T) > 22 * f)); if (G.length) return G[r() * G.length | 0]; } return null; };
  const grid = f => { const C = []; for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const c = f(x, y); if (c) C.push([x, y, c]); } return C; };
  const edge = (x, y, d) => Math.min(x, y, W - 1 - x, H - 1 - y) <= d;
  const at = (x, y) => (Object.assign(e, { x, y }), true), mid = c => c[0] * T + 8;

  if (k === 'fence' || k === 'bridge') { // забор, река или пути — вдоль всего северного края
    const top = k === 'fence' ? 3 : 5, c = pick(Array.from({ length: W - 16 }, (_, i) => [i + 8, top]).filter(c => !roadsV.some(q => c[0] > q.x - 4 && c[0] < q.x + q.w + 3) && ok(c[0] - 2, 0, 5, top + 2))); if (!c) return false;
    // вход или другой выход у самого края сдвигается от него внутрь карты
    for (const q of [m.start, ...taken]) if (q.y < 4 * T) { const x = q.x / T | 0; let y = 4; while (y < 12 && (solidAt(m, x, y) || solidAt(m, x + 1, y) || solidAt(m, x, y + 1))) y++; if (y > 11) return false; q.y = y * T + 10; }
    clearRect(m, 0, 0, W, 3); clearRect(m, c[0] - 2, 0, 5, top + 2);
    at(mid(c), k === 'fence' ? 54 : 86);
    const deco = (spr, x, y) => Object.assign(obj(m, 'decor', 0, 0, { spr, solid: false, flat: true }), { x, y, k: y - 8, tx: Math.max(0, Math.min(W - 1, x / T | 0)), ty: y / T | 0 });
    if (k === 'fence') {
      blocks(m, 0, 0, W, 3, 'low');
      for (let x = e.x + 39; x < W * T; x += 27) deco('fence_panel', x + 13, e.y - 5);
      for (let x = e.x - 68; x > -27; x -= 27) deco('fence_panel', x + 13, e.y - 5);
    } else {
      if (/реку/.test(N)) { m.river = true; fill(m, 0, 0, W, 2, 'w'); blocks(m, 0, 0, W, 2, 'water'); for (const q of roadsV) { blocks(m, q.x, 2, q.w, 1, 'barrier'); q.h -= 3 - q.y; q.y = 3; } }
      else { fill(m, 0, 1, W, 1, '='); (m.rails = m.rails || []).push({ y: 1 }); }
      deco('ex_deck', e.x, e.y - 42);
    }
    return true;
  }
  if (k === 'gate') { // будка слева от дороги, шлагбаум поперёк
    let C = []; for (const q of roadsV) for (const y of [4, H - 4]) if (y >= q.y && y < q.y + q.h && ok(q.x - 3, y - 3, 6, 5, { road: true })) C.push([q.x, y]);
    let c = pick(C);
    if (!c) { // дороги к краю нет — короткий подъезд
      for (let x = 5; x < W - 6; x++) for (const y of [4, H - 4]) if (ok(x - 3, y < 9 ? 0 : H - 9, 6, 9, { road: true })) C.push([x, y]);
      if (!(c = pick(C))) return false; const y = c[1] < 9 ? 0 : H - 9; clearRect(m, c[0] - 3, y, 6, 9); road(m, c[0], y, 3, 9, 'v');
    }
    clearRect(m, c[0] - 3, c[1] - 3, 6, 5); at(c[0] * T + 4, c[1] * T + 10); blocks(m, c[0] - 2, c[1] - 1, 2, 1, 'low');
    for (const y of [6, 7, H - 8, H - 7]) for (let i = 0; i < 3; i++) if (m.block[y * W + c[0] + i] === 'wall' && !blds.some(b => c[0] + i >= b.x && c[0] + i < b.x + b.w && y >= b.y && y < b.y + b.h)) m.block[y * W + c[0] + i] = 0; // проезд в стене военной базы
    return true;
  }
  if (k === 'car') { // машина на дороге у края карты; у торгового центра — на стоянке
    if (/Парковка|рампа/.test(N)) {
      const ramp = /рампа/.test(N), c = ramp && pick(blds.filter(b => b.w > 11).flatMap(b => Array.from({ length: b.w - 10 }, (_, i) => [b.x + 5 + i, b.y + b.h + 2])).filter(c => ok(c[0] - 4, c[1] - 2, 10, 4, { road: true, edge: true }) && [-1, 0, 1].every(i => m.block[(c[1] - 3) * W + c[0] + i]))) || pick(grid((x, y) => edge(x, y, 9) && ok(x - 5, y - 2, 11, 4)));
      if (!c) return false; clearRect(m, c[0] - 5, c[1] - 2, 11, 4); fill(m, c[0] - 5, c[1] - 2, 11, 4, '.'); (m.bays = m.bays || []).push({ x: mid(c) - 88, y: (c[1] - 2) * T + 4, n: 3, w: 58, h: 52 }); return at(mid(c), c[1] * T + 14);
    }
    const C = roadsH.flatMap(q => [[4, q.y + 1], [W - 5, q.y + 1]]).concat(roadsV.flatMap(q => [[q.x + 1, q.y + 4], [q.x + 1, q.y + q.h - 4]])).filter(c => ok(c[0] - 2, c[1] - 1, 5, 3, { road: true })), c = pick(C); if (!c) return false;
    clearRect(m, c[0] - 2, c[1] - 1, 5, 3); return at(mid(c), c[1] * T + 14);
  }
  if (/^Депо/.test(N)) { // здание депо к северу от путей, от путей в ворота заходит ветка с поворотом
    const C = []; for (const q of m.rails || []) for (let len = 3; len < 7; len++) for (let x = 7; x < W - 7; x++) for (const dir of [1, -1]) {
      const b = q.y - len; if (b < 8 || dir < 0 && x < 9) continue; // b — первая строка перед воротами, x — столбец ветки
      if (ok(x - 4, b - 7, 9, 7) && ok(x - 4, b, 9, len, { road: true }) && ok(dir > 0 ? x - 1 : x - 4, b, 6, len + 1, { road: true, rail: true })) C.push([x, b, { dir, y: q.y }]);
    }
    const c = pick(C); if (!c) return false; const [x, b, { dir, y }] = c;
    clearRect(m, x - 5, b - 8, 11, 8 + y - b); clearRect(m, dir > 0 ? x - 1 : x - 4, b, 6, y - b + 1);
    blocks(m, x - 4, b - 7, 9, 7, 'o');
    m.objs = m.objs.filter(o => { const hide = /^(tree|lamp)$/.test(o.type) && Math.abs(o.tx - x - dir) < 5 && o.ty >= b && o.ty < y + 6; if (hide) m.block[o.ty * W + o.tx] = 0; return !hide; }); // поворот ветки не закрыт деревьями
    const sp = { x: x * T + 8, y0: b * T - 8, y1: y * T + 7.25, r: 34, dir }; (m.spurs = m.spurs || []).push(sp);
    for (let ty = b; ty < y; ty++) for (let tx = x - 3; tx <= x + 3; tx++) if (spurPath(sp).some(p => Math.hypot(p.x - tx * T - 8, p.y - ty * T - 8) < 10)) m.ground[ty * W + tx] = '=';
    Object.assign(obj(m, 'decor', 0, 0, { spr: 'depot', solid: false, flat: true }), { x: x * T + 8, y: b * T + 2, tx: x, ty: b - 1, k: b * T - 2 });
    e.kind = 'none'; return at(x * T + 8, b * T + 10);
  }
  if (k === 'door') { // дверь в южной стене здания
    const c = pick(blds.flatMap(b => Array.from({ length: Math.max(0, b.w - 4) }, (_, i) => [b.x + 2 + i, b.y + b.h])).filter(c => ok(c[0] - 1, c[1], 3, 2, { road: true, edge: true }) && [-1, 0, 1].every(i => { const b = m.block[(c[1] - 1) * W + c[0] + i]; return b && b !== 'door'; }))); if (!c) return false;
    clearRect(m, c[0] - 1, c[1], 3, 2); return at(mid(c), c[1] * T + 9); // чуть впереди стены, иначе стена закроет дверь
  }
  if (k === 'rail') { // дрезина на путях у края карты
    const c = pick((m.rails || []).flatMap(q => [3, 4, 5, 6, W - 7, W - 6, W - 5, W - 4].map(x => [x, q.y + 1])).filter(c => ok(c[0] - 2, c[1] - 2, 5, 4, { rail: true, road: true }))); if (!c) return false;
    clearRect(m, c[0] - 2, c[1] - 2, 5, 4); return at(mid(c), c[1] * T + 4);
  }
  if (k === 'sewer') { const c = pick(grid((x, y) => onRoad(x, y) && ok(x - 1, y - 1, 3, 3, { road: true }))); if (!c) return false; clearRect(m, c[0] - 1, c[1] - 1, 3, 3); return at(mid(c), c[1] * T + 10); }
  if (k === 'bus') { const c = pick(roadsH.flatMap(q => Array.from({ length: W - 8 }, (_, i) => [i + 4, q.y])).filter(c => ok(c[0] - 2, c[1] - 3, 5, 3) && ok(c[0] - 2, c[1], 5, 1, { road: true }))) || pick(roadsV.flatMap(q => Array.from({ length: q.h - 8 }, (_, i) => [[q.x - 3, q.y + 4 + i], [q.x + 5, q.y + 4 + i]]).flat()).filter(c => ok(c[0] - 2, c[1] - 3, 5, 4))) || pick(grid((x, y) => edge(x, y, 8) && ok(x - 2, y - 3, 5, 4))); if (!c) return false; clearRect(m, c[0] - 2, c[1] - 3, 5, 4); fill(m, c[0] - 2, c[1] - 2, 5, 2, '_'); return at(mid(c), c[1] * T + 4); }
  if (k === 'trail') { // тропа уходит за край карты, указатель стоит у неё
    const C = grid((x, y) => edge(x, y, 4) && !edge(x, y, 3) && ok(x - 1, y - 2, 4, 4)), c = pick(C); if (!c) return false;
    const [x, y] = c, d = [y, W - 1 - x, H - 1 - y, x], s = d.indexOf(Math.min(...d)), [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][s]; clearRect(m, x - 1, y - 2, 4, 4);
    for (let i = -7; i <= d[s]; i++) { const w = Math.round(Math.sin((i + x) / 2.3) * 1.2) * (i < 0 ? 1 : 0), px = x + 1 + dx * i + (dy ? w : 0), py = y + dy * i + (dx ? w + 1 : 0); if (i < 0 && !ok(px, py, 2, 2)) break; if (i >= 0 && !ok(px, py, 1, 1)) continue; clearRect(m, px, py, dy ? 2 : 1, dx ? 2 : 1); fill(m, px, py, dy ? 2 : 1, dx ? 2 : 1, ','); }
    return at(mid(c), y * T + 12);
  }
  // отдельно стоящие: вход в метро на мощёной площадке, вертолётка и вышка на расчищенном месте
  const [w, h, below, pave] = { metro: [7, 5, 1, '_'], heli: [9, 9, 4, 0], tower: [5, 4, 1, 0] }[k] || [3, 3, 1, 0];
  const top = h - below - 1, c = pick(grid((x, y) => (k === 'heli' || edge(x, y, 10)) && ok(x - (w >> 1), y - top, w, h))) || pick(grid((x, y) => ok(x - (w >> 1), y - top, w, h))); if (!c) return false;
  clearRect(m, c[0] - (w >> 1), c[1] - top, w, h); if (pave) fill(m, c[0] - (w >> 1), c[1] - top, w, h, pave);
  return at(mid(c), c[1] * T + 12);
}
// ось ветки: прямо от ворот, потом дугой на главный путь. Точки через 1 пиксель, a — направление
function spurPath(s) {
  const P = [], ye = s.y1 - s.r; for (let y = s.y0; y < ye; y++) P.push({ x: s.x, y, a: Math.PI / 2 });
  for (let t = 0; t <= 1; t += 1 / (s.r * 1.57)) { const q = t * Math.PI / 2; P.push({ x: s.x + s.dir * s.r * (1 - Math.cos(q)), y: ye + s.r * Math.sin(q), a: Math.PI / 2 - s.dir * q }); }
  return P;
}
// деревья и фонари прямо перед выходом закрывали бы его
function openView(m) {
  m.objs = m.objs.filter(o => {
    const hide = (o.type === 'tree' || o.type === 'lamp') && m.extracts.some(e => Math.abs(o.x - e.x) < 44 && o.y > e.y - 4 && o.y < e.y + 84); if (hide) m.block[o.ty * m.w + o.tx] = 0; return !hide;
  });
}
// клетка внутри здания или в его стене
function indoors(m, x, y) { return (m.blds || []).some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h); }
// убрать всё, что стоит в прямоугольнике; контейнеры и широкий декор — целиком
function clearRect(m, x, y, w, h) {
  const W = m.w, inR = (i, j) => i >= x && i < x + w && j >= y && j < y + h, drop = [];
  m.objs = m.objs.filter(o => {
    if (o.spr && /^ex_|^fence_|^depot/.test(o.spr)) return true; const D = o.type === 'decor' && Object.values(DECOR).flat().find(d => d[0] === o.spr), n = o.cells || (D ? D[1] : 1), x0 = o.type === 'uaz' ? o.tx - 1 : o.tx, k = o.type === 'uaz' ? 3 : n;
    let on = false; for (let i = 0; i < k; i++) on = on || inR(x0 + i, o.ty); if (on) for (let i = 0; i < k; i++) if (m.block[o.ty * W + x0 + i] === 'o' || o.cells && m.block[o.ty * W + x0 + i] === 'low') m.block[o.ty * W + x0 + i] = 0; return !on;
  });
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j) && /^(c[rgu]|barrier)$/.test(m.block[j * W + i])) drop.push([i, j, m.block[j * W + i]]);
  while (drop.length) { const [i, j, b] = drop.pop(); if (!inb(m, i, j) || m.block[j * W + i] !== b) continue; m.block[j * W + i] = 0; drop.push([i + 1, j, b], [i - 1, j, b], [i, j + 1, b], [i, j - 1, b]); }
  m.conts = m.conts.filter(c => !inR(c.tx, c.ty)); m.enemies = m.enemies.filter(e => !inR(e.tx, e.ty));
}

// ================= РЕЙД (процедурный) =================
// story — сюжетный рейд: своя карта, запертой комнаты с сейфами на ней нет
// pmc — может ли на карте быть дикий ЧВК
function buildRaid(loc, seed, story, pmc = true) {
  if (loc === 'convoy') return buildConvoy(seed);
  for (let a = 0; a < 40; a++) { const m = tryRaid(loc, seed + a * 101, story, pmc); if (m) return m; }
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
  zone: [['d_pipes', 3], ['d_transformer', 1], ['d_tires', 1], ['n_reel', 1], ['n_gas', 1], ['n_compressor', 2]], forest: [['d_haystack', 2], ['d_well', 1], ['d_logs', 3], ['n_outhouse', 1], ['n_hive', 1], ['n_woodpile', 2], ['n_scare', 1]], city: [['d_dumpster', 2], ['d_kiosk', 2], ['d_sedan', 3], ['n_phone', 1], ['n_trash', 1], ['n_column', 1], ['s_bench', 1]],
  port: [['d_bollard', 1], ['d_pallets', 1], ['d_container', 4], ['n_reel', 1], ['n_net', 2], ['n_anchor', 1], ['n_forklift', 2]], military: [['d_sandbags', 2], ['d_wreck', 5], ['d_hedgehog', 1], ['n_ammo', 2], ['n_kitchen', 2], ['n_reel', 1]], rail: [['d_signal', 1], ['d_sleepers', 2], ['n_wheels', 2], ['n_luggage', 2], ['n_reel', 1]], mall: [['d_cart', 1], ['d_billboard', 3], ['d_vending', 1], ['n_planter', 1], ['n_umbrella', 2], ['n_atm', 1], ['n_trash', 1]],
};
// крупные предметы: в рейд попадает один-два, а не россыпью. Высокие часы и гидроколонка — у станции
const DECOR_BIG = {
  zone: [['n_cubes', 3], ['n_forklift', 2]], forest: [['n_boat', 3], ['s_tractor', 3]], city: [['n_van', 4], ['n_van', 4]], port: [['n_ship', 4], ['n_boat', 3]], military: [['n_ural', 6], ['n_howitzer', 4]], rail: [['n_clock', 1], ['n_hydrant', 1]], mall: [['n_van', 4], ['n_carousel', 4]],
};
// вагоны на путях: [спрайт, ширина в клетках, чем загораживает]; через пустую платформу видно и можно стрелять
const WAGONS = [['w_box0', 7, 'o'], ['w_box1', 7, 'o'], ['w_coal', 7, 'o'], ['d_cistern', 6, 'o'], ['w_btr', 7, 'o'], ['w_logs', 7, 'o'], ['w_flat', 7, 'low']];
function wagon(m, r, x, y) {
  const [spr, w, b] = WAGONS[r() * WAGONS.length | 0], o = obj(m, 'decor', x, y, { spr, solid: false });
  o.cells = w; o.x = x * T + w * T / 2; o.y = y * T + 13; blocks(m, x, y, w, 1, b); return w; // колёса на ближнем рельсе
}
// вагон связи («Позывной «Сокол»»): 11 клеток на 3 — задняя стена, проход внутри, рельсы с лесенкой к двери. Рисует его commsWagon() в world-art.js
const WAGON_W = 11, WAGON_DOOR = 7; // дверь — клетки 7 и 8 от левого края
function commsWagonAt(m, x, y) { // y — ряд рельсов
  m.wagon = { x, y: y - 2, w: WAGON_W, h: 3 };
  blocks(m, x, y - 2, WAGON_W, 3, 'o'); blocks(m, x + 1, y - 1, WAGON_W - 2, 1, 0); blocks(m, x + WAGON_DOOR, y, 2, 1, 0);
  cont(m, 'safe', x + 1, y - 1); Object.assign(m.conts[m.conts.length - 1], { x: x * T + 37, y: y * T - 14, story: true });
  m.lights.push({ x: (x + WAGON_DOOR + 1) * T, y: y * T - 8, r: 44, c: '255,205,130', gy: y * T - 8 }); // свет из двери
  for (const dx of [1, 9]) enemy(m, x + dx, y + 2); // двое сторожат снаружи
}
// floors — у домов есть верхние этажи и крыша (houses.js): [от, до] для каждого материала стен; look — вид построек
const GEN = {
  zone: { floors: { wall: [2, 3] }, look: 'plant', ground: ',', patches: ['.', '"'], roadsH: 2, roadsV: 1, bld: [7, 8, 16, 6, 12], mats: ['wall'], floor: '_', tables: ['crate', 'crate', 'toolbox', 'toolbox', 'toolbox', 'medbag', 'jacket', 'pc'], safe: .08,
    conts: 40, barriers: 26, barrels: 22, trees: 60, exits: ['Ж/Д мост', 'Блокпост', 'Дыра в заборе', 'Канализация'] },
  forest: { floors: { brick: [1, 2], wood: [1, 1] }, look: 'village', ground: '"', patches: [','], roadsH: 1, roadsV: 1, bld: [6, 8, 14, 6, 10], mats: ['brick', 'wood'], floor: '_', tables: ['crate', 'toolbox', 'medbag', 'medbag', 'jacket', 'jacket', 'fridge', 'dresser', 'dresser'], safe: .06,
    conts: 10, barriers: 10, barrels: 14, trees: 260, exits: ['Лодочная станция', 'Лесная тропа', 'Старая трасса', 'Вышка'] },
  city: { floors: { brick: [1, 3], wall: [2, 3] }, look: 'city', ground: '.', patches: ['"', ','], roadsH: 2, roadsV: 2, bld: [14, 7, 12, 6, 9], mats: ['brick', 'brick', 'wall'], floor: '_', tables: ['jacket', 'jacket', 'medbag', 'medbag', 'crate', 'toolbox', 'fridge', 'fridge', 'dresser', 'dresser', 'pc'], safe: .12,
    conts: 4, barriers: 30, barrels: 12, trees: 40, cars: 14, exits: ['Переулок', 'Метро', 'Автобусная остановка', 'Мост через реку'] },
  port: { floors: { wall: [2, 2] }, look: 'ware', ground: ',', patches: ['.'], roadsH: 1, roadsV: 2, bld: [4, 14, 20, 8, 11], mats: ['wall'], floor: '_', tables: ['crate', 'crate', 'toolbox', 'toolbox', 'jacket', 'pc'], safe: .1,
    conts: 70, barriers: 16, barrels: 30, trees: 10, sea: true, exits: ['Причал', 'Таможня', 'Портовые ворота', 'Лодка контрабандиста'] },
  military: { floors: { wall: [2, 2] }, look: 'barrack', ground: '"', patches: [',', '.'], roadsH: 1, roadsV: 1, bld: [6, 12, 16, 6, 8], mats: ['wall'], floor: '_', tables: ['crate', 'crate', 'crate', 'medbag', 'toolbox', 'pc'], safe: .15,
    conts: 16, contCols: ['cg'], barriers: 40, barrels: 10, trees: 90, fence: true, exits: ['КПП', 'Вертолётная площадка', 'Пролом в стене', 'Овраг'] },
  rail: { floors: { brick: [1, 2], wood: [1, 1] }, look: 'station', ground: ',', patches: ['"'], roadsH: 0, roadsV: 1, bld: [4, 8, 12, 6, 9], mats: ['brick', 'wood'], floor: '_', tables: ['crate', 'toolbox', 'toolbox', 'jacket', 'medbag', 'fridge', 'pc'], safe: .08,
    conts: 3, barriers: 14, barrels: 18, trees: 80, rails: true, exits: ['Депо', 'Сортировочная', 'Пешеходный мост', 'Водокачка'] },
  mall: { floors: { brick: [1, 2] }, look: 'city', ground: '.', patches: ['"'], roadsH: 1, roadsV: 1, bld: [3, 8, 12, 6, 9], mats: ['brick'], floor: '_', tables: ['jacket', 'jacket', 'medbag', 'toolbox', 'crate', 'fridge', 'dresser', 'pc', 'pc'], safe: .14,
    conts: 6, barriers: 20, barrels: 8, trees: 30, cars: 22, mall: true, exits: ['Парковка', 'Погрузочная рампа', 'Служебный выход', 'Остановка'] },
};
function tryRaid(loc, seed, story, pmc) {
  const L = LOCATIONS[loc], G = GEN[loc], r = R(seed), W = 84, H = 60;
  const m = newMap(W, H, G.ground); m.name = L.name; m.seed = seed;
  const tod = r(); m.ambient = tod < .35 ? 0.18 : tod < .7 ? 0.48 : 0.72; m.tod = tod < .35 ? 'день' : tod < .7 ? 'сумерки' : 'ночь'; m.sun = true; m.rain = r() < .4;
  for (let i = 0; i < 60; i++) fill(m, r() * W | 0, r() * H | 0, 2 + r() * 6 | 0, 2 + r() * 5 | 0, G.patches[r() * G.patches.length | 0]);
  const occ = new Uint8Array(W * H), mark = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j)) occ[j * W + i] = 1; };
  const free = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!inb(m, i, j) || occ[j * W + i] || m.block[j * W + i]) return false; return true; };
  const tables = G.tables, loot = (x, y, out) => { const t = r() < G.safe ? 'safe' : tables[r() * tables.length | 0]; cont(m, out && FURNITURE.includes(t) ? 'jacket' : t, x, y); }; // out — под открытым небом мебели нет
  const noSide = [], rooms = [], piers = []; let mallB = null;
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
    const up = r() < .5, y0 = up ? 18 : 10; // вокзал с перроном — к северу от путей или к югу
    m.rails = []; const wk = story ? 1 + (r() * 2 | 0) : -1; // путь, на котором стоит вагон связи: один из средних
    for (let k = 0; k < 4; k++) {
      const y = y0 + k * 9 + (r() * 3 | 0); fill(m, 0, y, W, 1, '='); m.rails.push({ y }); mark(0, y - 1, W, 3);
      if (k === wk) { const x = 22 + (r() * 22 | 0); commsWagonAt(m, x, y); mark(x - 1, y - 3, WAGON_W + 2, 6); }
      const past = x => k === wk && x + 8 > m.wagon.x && x < m.wagon.x + WAGON_W + 1 ? m.wagon.x + WAGON_W + 1 : x; // состав обходит вагон связи
      // один-два состава по 1-2 вагона, края карты свободны: там выходы и проходы между путями
      for (let x = 10 + (r() * 12 | 0), n = 0; n < 2; n++, x += 14 + (r() * 14 | 0)) for (let q = r() < .4 ? 2 : 1; q > 0 && (x = past(x)) < W - 17; q--) { x += wagon(m, r, x, y); if (q === 1 && r() < .4) loot(x, y, true); }
    }
    const py = up ? 13 : 10 + 4 * 9 + 2, sy = up ? py - 9 : py + 3; fill(m, 4, py, W - 8, 2, '_'); mark(4, py, W - 8, 2);
    const bx = 20 + (r() * 30 | 0); box(m, bx, sy, 20, 8, 'brick'); gap(m, bx + 9, sy, 2, 1); gap(m, bx + 9, sy + 7, 2, 1); gap(m, bx, sy + 3, 1, 2);
    rooms.push({ x: bx, y: sy, w: 20, h: 8, doors: [[bx + 9, sy], [bx + 10, sy], [bx + 9, sy + 7], [bx + 10, sy + 7], [bx, sy + 3], [bx, sy + 4]] });
    for (let k = 0; k < 4; k++) loot(bx + 2 + k * 4, sy + 2 + (k % 2) * 2);
    for (let k = 0; k < 3; k++) enemy(m, bx + 3 + k * 5, sy + 3);
    mark(bx - 1, sy - 1, 22, 10);
  }
  // торговый центр: большое здание с секциями-магазинами
  if (G.mall) {
    const bw = 44, bh = 26, bx = (W - bw) >> 1, by = 12;
    box(m, bx, by, bw, bh, 'brick'); mallB = { x: bx, y: by, w: bw, h: bh, open: true }; // open — без крыши: внутри галереи и магазины
    mallInside(m, r() * 3 | 0, r, bx, by, bw, bh, loot);
    for (let x = bx + 4; x < bx + bw - 4; x += 8) { m.lights.push({ x: x * T + 8, y: (by + (bh >> 1)) * T, r: 70, c: '220,230,255', gy: (by + (bh >> 1)) * T }); // свет под потолком: уличным фонарям в здании не место
      }
    mark(bx - 2, by - 2, bw + 4, bh + 4);
  }
  // дороги
  const hy = G.mall ? (r() < .5 ? 4 : H - 6) : 8 + r() * (H - 19) | 0; // у торгового центра дорога идёт вдоль края: у входов остаётся площадь
  const rowsH = G.roadsH ? Array.from({ length: G.roadsH }, (_, k) => k ? (hy + k * Math.floor((H - 8) / G.roadsH)) % (H - 12) + 4 : hy) : [];
  const colsV = Array.from({ length: G.roadsV }, (_, k) => (8 + r() * (W - 19) + k * 23) % (W - 10) + 3 | 0);
  // дорога не идёт сквозь море и крупные постройки
  const busy = (x, y, w, h) => { let n = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j) && (occ[j * W + i] || m.block[j * W + i])) n++; return n / (w * h); };
  for (const y of rowsH) if (busy(0, y, W, 3) < .2) { road(m, 0, y, W, 3, 'h'); mark(0, y, W, 3); }
  for (const x of colsV) { const yEnd = G.sea ? H - 11 : H; if (busy(x, 0, 3, yEnd) < .2) { road(m, x, 0, 3, yEnd, 'v'); mark(x, 0, 3, yEnd); } }
  const siteLoot = placeSites(m, loc, r, free, mark, G.mall || G.fence || loc === 'city' || r() < .5 ? 2 : 3, G.rails ? 0 : 1, story); // особые места локации (sites.js)
  // здания
  const [want, wmin, wmax, hmin, hmax] = G.bld; let placed = 0;
  for (let i = 0; i < 2500 && placed < want; i++) {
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
  // декор локации: сначала крупный, пока есть место
  for (const [spr, w] of DECOR_BIG[loc]) if (r() < .7) for (let i = 0; i < 60; i++) {
    const x = 3 + r() * (W - w - 6) | 0, y = 5 + r() * (H - 10) | 0; if (!free(x - 1, y - 2, w + 2, 4)) continue;
    const o = obj(m, 'decor', x, y, { spr, solid: false }); o.cells = w; o.x = x * T + w * T / 2; blocks(m, x, y, w, 1, 'o'); mark(x - 1, y - 2, w + 2, 4); break;
  }
  for (let i = 0, n = 0; i < 300 && n < 24; i++) {
    const [spr, w] = DECOR[loc][r() * DECOR[loc].length | 0], x = 2 + r() * (W - 4) | 0, y = 2 + r() * (H - 4) | 0;
    if (free(x - 1, y - 1, w + 2, 3)) { obj(m, 'decor', x, y, { spr }); if (w > 1) blocks(m, x, y, w, 1, 'o'); if (w > 1) m.objs[m.objs.length - 1].x += (w - 1) * T / 2; mark(x - 1, y - 1, w + 2, 3); n++; }
  }
  // лут снаружи; если часть домов не поместилась, их ящики стоят на улице
  for (let i = 0; i < Math.max(2, 10 - siteLoot) + (G.rails ? 0 : (want - placed) * 2); i++) { const x = 2 + r() * (W - 4) | 0, y = 2 + r() * (H - 4) | 0; if (free(x, y, 1, 1)) { loot(x, y, true); mark(x, y, 1, 1); } }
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
    let name = G.exits[m.extracts.length + (r() < .5 ? 0 : 2)];
    if (name === 'Мост через реку' && m.extracts[0].kind === 'fence') name = 'Метро'; // забор и река занимают один и тот же край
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
  const placedEx = m.extracts.filter(e => e.kind === 'none'), rs = R(seed + 77), blds = m.blds = [...rooms, mallB, m.wagon, m.own].filter(Boolean);
  for (const e of m.extracts.filter(e => e.kind !== 'none')) { if (!siteExit(m, e, blds, placedEx, rs)) return null; placedEx.push(e); }
  openView(m);
  sp.x = m.start.x / T | 0; sp.y = m.start.y / T | 0;
  for (let k = rooms.length - 1; k >= 0; k--) { const q = rooms[k]; if (sp.x >= q.x && sp.x < q.x + q.w && sp.y >= q.y && sp.y < q.y + q.h) rooms.splice(k, 1); } // здание, где появился герой, не запирается
  // связность
  const seen = reach(m, sp.x, sp.y);
  for (const e of m.extracts) if (!seen[Math.floor(e.y / T) * W + Math.floor(e.x / T)]) return null;
  if (m.wagon && (!seen[(m.wagon.y + 1) * W + m.wagon.x + 1] || Math.hypot(m.wagon.x + 5 - sp.x, m.wagon.y - sp.y) < 24)) return null; // до вагона связи надо дойти, и не с первых шагов
  const Q = m.storyAt; if (story && STORY_SITE[loc] && (!Q || !m.conts.some(c => c.story && seen[c.ty * W + c.tx] && Math.hypot(c.tx - sp.x, c.ty - sp.y) > 24) || Math.hypot(Q.x - sp.x, Q.y - sp.y) < 24)) return null; // так же и до остальных сюжетных мест
  m.conts = m.conts.filter(c => seen[c.ty * W + c.tx]);
  m.enemies = m.enemies.filter(e => seen[e.ty * W + e.tx] && Math.hypot(e.tx - sp.x, e.ty - sp.y) > 18);
  // оружие бандитов — по рейтингу опасности карты
  const D = DANGER[L.danger], pool = Object.entries(D.w), sum = pool.reduce((a, x) => a + x[1], 0);
  m.enemies.forEach(e => { let q = r() * sum; e.w = pool.find(x => (q -= x[1]) < 0)[0]; });
  // запертая комната: двери на замке, внутри сейфы; открывается ключом этой локации
  const okR = rooms.filter(q => seen[(q.y + 1) * W + q.x + 1] || seen[(q.y + (q.h >> 1)) * W + q.x + (q.w >> 1)]), pick = okR[r() * okR.length | 0], room = story ? null : pick;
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
  const away = (x, y, q) => Math.hypot(q.x / T - x, q.y / T - y), exD = m.conts.map(c => Math.min(...m.extracts.map(e => away(c.tx, c.ty, e))));
  // только под открытым небом: сначала места на дороге, потом рядом с ней, потом любые
  const onRoad = (x, y, d) => m.roads.some(q => x >= q.x - d && x < q.x + q.w + d && y >= q.y - d && y < q.y + q.h + d);
  let car = null, best = 0;
  for (const near of [0, 4, 99]) {
    for (let y = 5; y < H - 5; y++) for (let x = 5; x < W - 5; x++) {
      if (!seen[y * W + x] || inSite(m, x, y, 2) || near < 99 && !onRoad(x, y, near) || away(x, y, m.start) < 18 || m.extracts.some(e => away(x, y, e) < 16)) continue;
      let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -2; i <= 2; i++) if (solidAt(m, x + i, y + j) || '=_'.includes(m.ground[(y + j) * W + x + i]) || indoors(m, x + i, y + j) || m.conts.some(c => c.tx === x + i && c.ty === y + j)) { ok = false; break; }
      const save = ok ? m.conts.reduce((a, c, k) => a + Math.max(0, exD[k] - Math.hypot(c.tx - x, c.ty - y)), 0) : 0;
      if (save > best) { best = save; car = { x, y }; }
    }
    if (car) break;
  }
  if (car) {
    m.extracts.push({ x: car.x * T + 8, y: car.y * T + 12, name: 'Машина проводника', kind: 'car', cost: 400 + L.danger * 250 }); openView(m);
    m.enemies = m.enemies.filter(e => Math.hypot(e.tx - car.x, e.ty - car.y) > 6); // у самой машины никто не стоит
  }
  if (m.wagon && m.extracts.some(e => Math.hypot(e.x / T - m.wagon.x - WAGON_DOOR - 1, e.y / T - m.wagon.y - 3) < 12)) return null; // машина проводника или выход у самой двери вагона связи
  if (Q && m.extracts.some(e => Math.hypot(e.x / T - Q.x, e.y / T - Q.y) < 12)) return null;
  // дикий ЧВК: ходит по карте, лутает и уходит через выход
  const pc = m.enemies.filter(e => Math.hypot(e.tx - sp.x, e.ty - sp.y) > 25);
  if (pmc && L.danger >= 2 && pc.length && r() < 0.65) Object.assign(pc[r() * pc.length | 0], { pmc: true, w: L.danger >= 4 ? 'akm' : 'ak74' });
  // босс локации с охраной
  const B = BOSSES[loc], cand = m.enemies.filter(e => !e.pmc && Math.hypot(e.tx - sp.x, e.ty - sp.y) > 30), bo = (cand.length ? cand : m.enemies)[r() * (cand.length || m.enemies.length) | 0];
  if (bo) {
    Object.assign(bo, { boss: loc, w: B.w });
    const C = B.crew; for (let k = 0, n = 0; C && k < 24 && n < C.n; k++) { const tx = bo.tx + (r() * 5 | 0) - 2, ty = bo.ty + (r() * 5 | 0) - 2; if (!solidAt(m, tx, ty) && seen[ty * W + tx] && !(room && tx >= room.x && tx < room.x + room.w && ty >= room.y && ty < room.y + room.h)) { enemy(m, tx, ty, { w: C.w[r() * C.w.length | 0], guard: loc }); n++; } }
  }
  makeHouses(m, G); furnish(m, G);
  m.danger = L.danger;
  return m;
}
