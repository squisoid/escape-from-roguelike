// Карты: пролог (ручная сборка), база, процедурные рейды. Коллизии, прямая видимость, поиск пути.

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
function bulletSolid(m, tx, ty) { if (!inb(m, tx, ty)) return true; const b = m.block[ty * m.w + tx]; return !!b && b !== 'fence' && b !== 'barrier'; }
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
  m.name = 'Пролог: Дорога домой'; m.ambient = 0.6; m.rain = true; m.seed = 7;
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
  cont(m, 'body', 13, 20, [{ id: 'ak74', n: 1, mag: 30 }, { id: 'a545', n: 60 }, { id: 'bandage', n: 1 }, { id: 'pack1', n: 1 }]);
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
  cont(m, 'uaz', 7, 42, [{ id: 'a9', n: 24 }, { id: 'bandage', n: 1 }, { id: 'stew', n: 1 }]);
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

// ================= БАЗА =================
function buildBase(save) {
  const m = newMap(26, 16, '_'), g = save.modules.generator;
  m.name = 'База'; m.ambient = g ? 0.3 : 0.72; m.rain = false; m.seed = 3;
  blocks(m, 0, 0, 26, 1, 'wall'); blocks(m, 0, 1, 26, 1, 'wall'); blocks(m, 0, 15, 26, 1, 'wall'); blocks(m, 0, 0, 1, 16, 'wall'); blocks(m, 25, 0, 1, 16, 'wall');
  m.block[15 * m.w + 13] = 'door';
  const mod = (id, tx, ty, w) => { for (let i = 0; i < w; i++) m.block[ty * m.w + tx + i] = 'o'; return obj(m, 'module', tx, ty, { solid: false, id, interact: 'module', x: tx * T + w * 8, w }); };
  mod('generator', 2, 3, 2); mod('workbench', 8, 3, 2); mod('medstation', 14, 3, 2); mod('range', 20, 3, 2); mod('stash', 2, 11, 2);
  obj(m, 'decor', 22, 11, { spr: 'journal', interact: 'journal' }); obj(m, 'decor', 11, 11, { spr: 'bed' }); obj(m, 'decor', 16, 11, { spr: 'radio', interact: 'trader' }); obj(m, 'decor', 19, 11, { spr: 'ded', sit: true }); obj(m, 'decor', 19, 11, { spr: 'table', interact: 'ded' }).y += 3;
  m.door = obj(m, 'door', 13, 14, { solid: false, interact: 'exit' });
  m.start = { x: 13 * T + 8, y: 13 * T + 8 };
  if (g) for (const x of [5, 13, 20]) m.lights.push({ x: x * T, y: 7 * T, r: 110, c: '255,225,170' });
  else m.lights.push({ x: 13 * T, y: 13 * T, r: 60, c: '255,170,80' }, { x: 3 * T + 8, y: 3 * T, r: 56, c: '255,90,50' });
  return m;
}

// ================= РЕЙД (процедурный) =================
function buildRaid(loc, seed) {
  for (let a = 0; a < 40; a++) { const m = tryRaid(loc, seed + a * 101); if (m) return m; }
  throw new Error('raid gen failed');
}
function tryRaid(loc, seed) {
  const L = LOCATIONS[loc], ind = loc === 'zone', r = R(seed), W = 84, H = 60;
  const m = newMap(W, H, L.ground); m.name = L.name; m.seed = seed;
  const tod = r(); m.ambient = tod < .35 ? 0.18 : tod < .7 ? 0.48 : 0.72; m.tod = tod < .35 ? 'день' : tod < .7 ? 'сумерки' : 'ночь'; m.rain = r() < .4;
  for (let i = 0; i < 60; i++) fill(m, r() * W | 0, r() * H | 0, 2 + r() * 6 | 0, 2 + r() * 5 | 0, ind ? (r() < .5 ? '.' : '"') : ',');
  const occ = new Uint8Array(W * H), mark = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inb(m, i, j)) occ[j * W + i] = 1; };
  const free = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!inb(m, i, j) || occ[j * W + i] || m.block[j * W + i]) return false; return true; };
  const hy = 8 + r() * (H - 19) | 0, vx = 8 + r() * (W - 19) | 0;
  road(m, 0, hy, W, 3, 'h'); road(m, vx, 0, 3, H, 'v'); mark(0, hy, W, 3); mark(vx, 0, 3, H);
  if (ind) { const y2 = (hy + H / 2) % (H - 10) + 4 | 0; if (Math.abs(y2 - hy) > 10) { road(m, 0, y2, W, 3, 'h'); mark(0, y2, W, 3); } }
  const tables = ind ? ['crate', 'crate', 'toolbox', 'toolbox', 'toolbox', 'medbag', 'jacket'] : ['crate', 'toolbox', 'medbag', 'medbag', 'jacket', 'jacket'];
  // здания
  const want = ind ? 7 : 6; let placed = 0;
  for (let i = 0; i < 80 && placed < want; i++) {
    const w = 8 + r() * 8 | 0, h = 6 + r() * 6 | 0, x = 3 + r() * (W - w - 6) | 0, y = 3 + r() * (H - h - 6) | 0;
    if (!free(x - 2, y - 2, w + 4, h + 4)) continue;
    box(m, x, y, w, h, ind ? 'wall' : (r() < .5 ? 'brick' : 'wood'), ind ? '_' : '_');
    const sides = [0, 1, 2, 3].sort(() => r() - .5).slice(0, 2);
    for (const s of sides) {
      if (s < 2) { const dx = x + 2 + r() * (w - 5) | 0, dy = s ? y + h - 1 : y; gap(m, dx, dy, 2, 1); mark(dx, dy + (s ? 1 : -1), 2, 1); }
      else { const dy = y + 2 + r() * (h - 5) | 0, dx = s === 3 ? x + w - 1 : x; gap(m, dx, dy, 1, 2); mark(dx + (s === 3 ? 1 : -1), dy, 1, 2); }
    }
    mark(x - 1, y - 1, w + 2, h + 2);
    if (w > 10 && h > 8) { blocks(m, x + (w >> 1), y + (h >> 1), 1, 1, m.block[y * W + x]); }
    const nl = 2 + r() * 3 | 0;
    for (let k = 0; k < nl; k++) {
      const cx = x + 1 + r() * (w - 2) | 0, cy = y + 1 + r() * (h - 2) | 0;
      if (m.block[cy * W + cx] || m.conts.some(c => c.tx === cx && c.ty === cy)) continue;
      cont(m, r() < .08 ? 'safe' : tables[r() * tables.length | 0], cx, cy);
    }
    const ne = r() * 2.4 | 0;
    for (let k = 0; k < ne; k++) { const ex = x + 1 + r() * (w - 2) | 0, ey = y + 1 + r() * (h - 2) | 0; if (!m.block[ey * W + ex]) enemy(m, ex, ey); }
    placed++;
  }
  // контейнеры
  const cols = ['cr', 'cg', 'cu'];
  for (let i = 0; i < (ind ? 40 : 10); i++) {
    const w = 3 + r() * 5 | 0, h = r() < .5 ? 2 : 1, x = 2 + r() * (W - w - 4) | 0, y = 2 + r() * (H - h - 4) | 0;
    if (free(x - 1, y - 1, w + 2, h + 2)) { blocks(m, x, y, w, h, cols[r() * 3 | 0]); mark(x - 1, y - 1, w + 2, h + 2); }
  }
  // барьеры, бочки, фонари
  for (let i = 0; i < 26; i++) { const x = 2 + r() * (W - 4) | 0, y = 2 + r() * (H - 4) | 0, w = r() < .5 ? 2 : 1; if (free(x - 1, y - 1, w + 2, 3)) { blocks(m, x, y, w, 1, 'barrier'); mark(x - 1, y - 1, w + 2, 3); } }
  for (let i = 0; i < 22; i++) { const x = 2 + r() * (W - 4) | 0, y = 2 + r() * (H - 4) | 0; if (free(x - 1, y - 1, 3, 3)) { obj(m, 'barrel', x, y, { v: r() * 3 | 0 }); mark(x, y, 1, 1); } }
  for (let x = 4; x < W; x += 14) { const y = hy - 1; if (free(x, y, 1, 1)) { obj(m, 'lamp', x, y, { light: { r: 80, c: '255,220,150' } }); mark(x, y, 1, 1); } }
  // лут снаружи
  for (let i = 0; i < 10; i++) { const x = 2 + r() * (W - 4) | 0, y = 2 + r() * (H - 4) | 0; if (free(x, y, 1, 1)) { cont(m, tables[r() * tables.length | 0], x, y); mark(x, y, 1, 1); } }
  // лагеря бандитов
  let need = L.enemies - m.enemies.length;
  for (let i = 0; i < 60 && need > 0; i++) {
    const x = 4 + r() * (W - 8) | 0, y = 4 + r() * (H - 8) | 0; if (!free(x - 2, y - 2, 5, 5)) continue;
    obj(m, 'firebarrel', x, y, { light: { r: 64, c: '255,140,50' } }); mark(x - 2, y - 2, 5, 5);
    const n = 1 + r() * 3 | 0; for (let k = 0; k < n && need > 0; k++, need--) enemy(m, x + [-1, 1, 0, 0][k % 4], y + [0, 0, -1, 1][k % 4]);
    if (r() < .6) cont(m, 'crate', x + 1, y + 1);
  }
  scatterTrees(m, r, ind ? 60 : 260, (x, y) => !occ[y * W + x]);
  for (let i = 0; i < 30; i++) { const x = r() * W | 0, y = r() * H | 0; if (m.ground[y * W + x] === '.' && !m.block[y * W + x]) m.ground[y * W + x] = '~'; }
  // спавн и выходы: противоположные края
  const side = r() * 4 | 0, edgePt = (s) => {
    for (let k = 0; k < 200; k++) {
      const t = 3 + r() * ((s % 2 ? H : W) - 6) | 0, d = 1 + (r() * 3 | 0);
      const x = s === 0 ? t : s === 1 ? W - 1 - d : s === 2 ? t : d, y = s === 0 ? d : s === 1 ? t : s === 2 ? H - 1 - d : t;
      if (!solidAt(m, x, y) && !solidAt(m, x + 1, y) && !solidAt(m, x, y + 1)) return { x, y };
    }
    return null;
  };
  const sp = edgePt(side); if (!sp) return null;
  m.start = { x: sp.x * T + 8, y: sp.y * T + 10 };
  const names = ind ? ['Ж/Д мост', 'Блокпост', 'Дыра в заборе', 'Канализация'] : ['Лодочная станция', 'Лесная тропа', 'Старая трасса', 'Вышка'];
  for (const s of [(side + 2) % 4, (side + 1 + (r() < .5 ? 0 : 2)) % 4]) {
    const p = edgePt(s); if (!p) return null;
    m.extracts.push({ x: p.x * T + 8, y: p.y * T + 12, name: names[m.extracts.length + (r() < .5 ? 0 : 2)] });
  }
  // связность
  const seen = reach(m, sp.x, sp.y);
  for (const e of m.extracts) if (!seen[Math.floor(e.y / T) * W + Math.floor(e.x / T)]) return null;
  m.conts = m.conts.filter(c => seen[c.ty * W + c.tx]);
  m.enemies = m.enemies.filter(e => seen[e.ty * W + e.tx] && Math.hypot(e.tx - sp.x, e.ty - sp.y) > 18);
  // оружие бандитов — по рейтингу опасности карты
  const D = DANGER[L.danger], pool = Object.entries(D.w), sum = pool.reduce((a, x) => a + x[1], 0);
  m.enemies.forEach(e => { let q = r() * sum; e.w = pool.find(x => (q -= x[1]) < 0)[0]; });
  if (m.enemies.length > 3) Object.assign(m.enemies[r() * m.enemies.length | 0], { boss: true, w: D.boss });
  m.danger = L.danger;
  m.lootBias = ind ? 'zone' : 'forest';
  return m;
}
