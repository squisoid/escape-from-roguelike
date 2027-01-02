// Бронепоезд: задание Деда «Конец ветки». Герой запрыгнул на хвост идущего поезда, пробивается по вагонам к Машинисту, минирует паровоз и прыгает под откос.
// Поезд стоит на месте карты, а земля, деревья и встречные вагоны уезжают назад: стены, пути и пули работают как в обычном рейде.
// Отцепленный хвост и поезд после прыжка едут по-настоящему: вагон сдвигается целиком, со всем, что на нём (moveWagon).
// По дороге: за поездом гонятся грузовики (Q.cars: стрелки в кузове и десант на платформу), дверь арсенала заварена (Q.weld), на орудийной
// платформе герой сам встаёт к пушке (Q.gun) и вышибает ею дверь, у Машиниста на половине здоровья экстренное торможение.
// На орудийной платформе миссия запоминается (trainCp): «Ещё раз» начинает оттуда.
// Провал — погиб, остался в отцепленном хвосте или не успел спрыгнуть; сохранение возвращается, как было до выхода (S.train.snap).

SPECIAL.train = { g: 'ded', name: 'Бронепоезд', at: 'left:76%;top:78%' };
MUSIC.TRACKS.train = 'm-train';
BLK.trn = { h: 18, top: '#5a6148', front: '#454c36', k: 'cont' }; // броня. Стены вагонов рисует trainDraw, а не общий рисовальщик блоков
BLK.trw = { h: 18, top: '#5a452f', front: '#5a432c', k: 'wood' }; // дощатая стена грузового вагона
for (const k of ['tr_loco', 'tr_gun0', 'tr_gun1', 'tr_gun2', 'tr_gun3', 'tr_gun4', 'tr_in16', 'tr_in14', 'tr_front16', 'tr_front14', 'tr_roof16', 'tr_roof14', 'tr_floor', 'tr_deck', 'tr_boxin', 'tr_boxfront', 'tr_boxroof', 'tr_flat16', 'tr_flat14', 'tr_flat12', 'tr_board']) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
OBJ.tr_dot = cnv(1, 1); // невидимая точка: к ней привязана подсказка [E]

// ---------- Вагоны ----------
// в клетках: x — левый край, w — длина; все вагоны занимают ряды TR_Y…TR_Y+5, внутри можно ходить по четырём средним. link — длина мостика к следующему
// open — платформа без стен: пуля пролетает над бортом
const TR_Y = 12, TR_RAIL = 18.625;
const WAG = [
  { n: 'Хвостовая платформа', x: 16, w: 14, link: 2, open: true },
  { n: 'Грузовой вагон', x: 32, w: 14, link: 2, wall: 'trw' },
  { n: 'Вагон охраны', x: 48, w: 16, link: 2, wall: 'trn' },
  { n: 'Платформа с горючим', x: 66, w: 16, link: 2, open: true },
  { n: 'Арсенал', x: 84, w: 14, link: 2, wall: 'trn' },
  { n: 'Орудийная платформа', x: 100, w: 16, link: 2, open: true },
  { n: 'Спальный вагон', x: 118, w: 16, link: 2, wall: 'trn' },
  { n: 'Платформа с лесом', x: 136, w: 12, link: 2, open: true },
  { n: 'Вагон Машиниста', x: 150, w: 16, link: 3, wall: 'trn' },
];
const TR_LAST = WAG.length - 1, TR_GUN = 5, TR_JUMP = 7, TR_ARS = 4, TR_W = 210, TR_LAND = CH_L / T + 4; // последний вагон, орудие, откуда прыгать, арсенал; ширина карты и петли земли
const TR_LOCO = 168.5, TR_V = 300; // клетка, где начинается тендер; скорость, пикселей мира в секунду
const TR_CAR = { y: 22.4 * T, hp: 230, gun: 2.4, near: 46 }; // грузовики погони: дорога, прочность, разброс стрелков, как близко ровняются
const TR_CUT = 20, TR_FUSE = 24, TR_TUN = 4300; // секунд до отцепки хвоста, до взрыва; длина тоннеля в пикселях
const wagOf = x => { const tx = x / T; for (let i = WAG.length - 1; i >= 0; i--) if (tx >= WAG[i].x - 1) return i; return 0; };
function buildTrain() {
  const W = TR_W, H = 34, m = newMap(W, H, '"'), r = R(7331), Y = TR_Y;
  Object.assign(m, { name: 'Бронепоезд', tod: 'сумерки', ambient: 0.36, rain: true, seed: 7331, danger: 1 });
  // земля вокруг: лес, насыпь, вторая колея
  for (let i = 0; i < 70; i++) fill(m, r() * W | 0, r() * H | 0, 2 + r() * 6 | 0, 1 + r() * 3 | 0, ',');
  fill(m, 0, 7, W, 3, '='); fill(m, 0, 17, W, 5, '='); m.rails = [{ y: 7.8 }, { y: TR_RAIL }];
  const by = (type, x, y, o) => obj(m, type, x, y, Object.assign({ solid: false, by: true }, o));
  for (let i = 0; i < 230; i++) { const x = r() * 128, y = r() < .5 ? r() * 6 : 24 + r() * 10; by('tree', x, y | 0, { v: r() * 5 | 0 }); }
  for (let i = 0; i < 5; i++) by('lamp', 9 + i * 25.6, i % 2 ? 23 : 6, { light: { r: 85, c: '255,220,150' } });
  for (const [spr, x] of [['w_box0', 12], ['w_coal', 19.4], ['d_cistern', 27], ['w_box1', 70], ['w_logs', 77.4], ['w_btr', 84.8]]) by('decor', x, 8, { spr, y: 7.8 * T + 13 });
  for (const [spr, x, y] of [['d_signal', 40, 22], ['d_sleepers', 58, 22], ['d_signal', 104, 22], ['d_sleepers', 118, 22], ['d_logs', 33, 24], ['d_billboard', 92, 24]]) by('decor', x, y, { spr });
  m.wild = m.ground.slice();
  // всё, кроме вагонов, непроходимо, но видно и прострелить можно
  m.block.fill('low'); m.wag = WAG.map(w => Object.assign({ off: 0 }, w));
  for (const w of WAG) {
    blocks(m, w.x, Y, w.w, 6, w.wall || 'low'); blocks(m, w.x + (w.open ? 0 : 1), Y + 1, w.w - (w.open ? 0 : 2), 4, 0); fill(m, w.x, Y, w.w, 6, '_');
    if (!w.open) { blocks(m, w.x, Y + 2, 1, 2, 0); blocks(m, w.x + w.w - 1, Y + 2, 1, 2, 0); }
    blocks(m, w.x + w.w, Y + 2, w.link, 2, 0); fill(m, w.x + w.w, Y + 2, w.link, 2, '_');
  }
  // укрытия. spot — предмет занимает клетки и останавливает пули
  const put = (spr, x, y, n = 1) => { const o = obj(m, 'decor', x, y, { spr, solid: false }); o.x = x * T + n * T / 2; o.cells = n; blocks(m, x, y, n, 1, 'o'); return o; };
  const box = (type, x, y, items) => { cont(m, type, x, y, items); blocks(m, x, y, 1, 1, 'o'); };
  const lamp = (x, y, r = 62, c = '255,214,150') => m.lights.push({ x: x * T, y: y * T, r, c, gy: y * T + 4 });
  // хвост
  put('d_sandbags', 20, 15, 2); put('d_sandbags', 26, 15, 2); put('d_tires', 24, 13); box('crate', 17, 13, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }, { id: 'grenade', n: 2 }]); lamp(28, 13.5, 50);
  // грузовой
  for (const [x, y] of [[35, 13], [36, 13], [35, 14], [39, 16], [40, 16], [43, 13]]) put('d_pallets', x, y); box('crate', 38, 13, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }, { id: 'a9', n: 30 }]); box('toolbox', 42, 16); lamp(37, 13.5); lamp(43, 14.5);
  // охрана: койки и столы вдоль стен
  put('s_bench', 51, 13, 2); box('dresser', 54, 13); box('cabinet', 57, 13); box('fridge', 61, 13); put('d_pallets', 53, 16); put('d_sandbags', 56, 15, 2); put('d_pallets', 60, 16); box('medbag', 50, 16, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }, { id: 'splint', n: 1 }]); lamp(52, 13.5); lamp(60, 13.5);
  // горючее: бочки рвутся от пуль
  for (const [x, y] of [[71, 13], [75, 16], [79, 13]]) obj(m, 'barrel', x, y, { v: 1 }); put('d_sandbags', 68, 16, 2); put('d_sandbags', 73, 13, 2); put('d_pallets', 78, 16); box('crate', 80, 16, [{ id: 'bandage', n: 2 }, { id: 'grenade', n: 2 }, { id: 'a545', n: 60 }]); lamp(69, 13.5, 50); lamp(80, 13.5, 50);
  // арсенал: восточная дверь заварена
  put('i_rifles', 86, 13, 2); put('n_ammo', 89, 13, 2); put('d_pallets', 88, 16); put('d_sandbags', 91, 16, 2); box('crate', 94, 13, [{ id: 'medkit', n: 2 }, { id: 'bandage', n: 2 }, { id: 'grenade', n: 3 }]); box('crate', 86, 16, [{ id: 'a545', n: 60 }, { id: 'a762', n: 60 }, { id: 'a9', n: 60 }, { id: 'a12', n: 20 }]); lamp(88, 13.5); lamp(95, 13.5);
  blocks(m, 97, 14, 1, 2, 'trn');
  // спальный вагон: темно
  put('b_bunk', 120, 13, 2); put('b_bunk', 124, 13, 2); put('b_bunk', 128, 16, 2); put('d_pallets', 123, 16); put('s_bench', 126, 16, 2); put('b_bunk', 130, 13, 2); box('medbag', 132, 16, [{ id: 'medkit', n: 2 }, { id: 'bandage', n: 3 }]); lamp(121, 14.5, 34);
  blocks(m, 118, 14, 1, 2, 'trn');
  // лес
  put('d_logs', 138, 13, 2); put('d_logs', 141, 16, 2); put('d_sandbags', 144, 13, 2); box('crate', 146, 16, [{ id: 'medkit', n: 1 }, { id: 'a545', n: 60 }, { id: 'a762', n: 40 }]); lamp(142, 13.5, 50);
  // орудие на тумбе посередине (рисует trainGun), проходы по краям
  blocks(m, 106, 14, 4, 2, 'o');
  put('d_sandbags', 102, 13, 2); put('d_sandbags', 112, 16, 2); box('crate', 113, 13, [{ id: 'medkit', n: 2 }, { id: 'a545', n: 60 }, { id: 'a762', n: 60 }, { id: 'grenade', n: 2 }]); lamp(114, 13.5, 50); lamp(101, 13.5, 50);
  // Машинист
  box('safe', 163, 13); box('pc', 158, 13); box('cabinet', 154, 13); put('d_sandbags', 153, 15, 2); put('d_sandbags', 157, 16, 2); put('d_pallets', 161, 15); box('crate', 152, 16, [{ id: 'a545', n: 40 }, { id: 'a762', n: 30 }, { id: 'medkit', n: 1 }]); lamp(154, 13.5); lamp(162, 13.5, 62, '255,190,120');
  for (const [x, y, w] of [[25, 14, 'pm'], [28, 13, 'pm'], [41, 14, 'pm'], [55, 14, 'kedr'], [61, 14, 'toz'], [80, 14, 'kedr'], [88, 14, 'pm'], [93, 14, 'mp133'],
    [111, 13, 'ak74'], [122, 15, 'pm'], [127, 14, 'mp133'], [131, 15, 'kedr'], [143, 14, 'ak74']]) enemy(m, x, y, { w });
  enemy(m, 157, 14, { guard: 'rail', w: 'kedr' }); enemy(m, 162, 14, { boss: 'rail', w: 'ak74' });
  m.start = { x: 17 * T + 8, y: 15 * T + 8 };
  return m;
}

// палуба поезда на холсте земли; если картинки ещё не загрузились, trainGround позовёт ещё раз
function trainDeck(deck, m) {
  const g = deck.getContext('2d'); g.globalCompositeOperation = 'source-over'; deck.raw = OBJ.tr_deck.width < 9 || OBJ.tr_floor.width < 9;
  for (const w of m.wag) {
    const x = w.x * T, y = TR_Y * T, iron = w.wall === 'trn'; // доски или стальной настил
    const top = w.open ? 14 : 0, F = OBJ.tr_floor, D = OBJ.tr_deck, n = w.w * T; // у платформы настил начинается от заднего борта
    if (D.width < 9) P(g, iron ? '#4a4d50' : '#4e4030', x, y + top, n, 6 * T - top);
    else { g.save(); g.beginPath(); g.rect(x, y + top, n, 6 * T - top); g.clip();
      if (iron) for (let j = 0; j < 4; j++) { g.save(); g.translate(j % 2 ? x + 256 : x, y + 12 + j * 28); g.scale(j % 2 ? -1 : 1, 1); g.drawImage(F, 0, 0, 256, 28); g.restore(); }
      else for (let i = 0; i < 2; i++) { g.save(); g.translate(i ? x + 256 : x, y); g.scale(i ? -1 : 1, 1); g.drawImage(D, 0, 0, 128, 96); g.restore(); }
      g.restore(); }
    const lx = x + w.w * T, ly = (TR_Y + 2) * T; P(g, '#1b1d1f', lx, ly + 1, w.link * T, 30); P(g, '#3f4346', lx, ly + 2, w.link * T, 28); for (let i = 0; i < w.link * T; i += 4) for (let j = 0; j < 28; j += 4) P(g, (i + j) / 4 % 2 ? '#565b5f' : '#34383b', lx + i + 1, ly + 3 + j, 2, 1);
  }
  g.globalCompositeOperation = 'source-atop'; if (worldReady()) blockShade(g, m);
}

// ---------- Начало ----------
// зовётся из startScene: земля карты уходит на петлю, а S.ground становится палубой поезда — кровь и гильзы ложатся только на неё
function trainSetup(snap, cp) {
  const m = S.m, W = m.w * T * 2, H = m.h * T * 2, deck = cnv(W, H), g = deck.getContext('2d'); g.scale(2, 2);
  const wild = []; for (let y = 0; y < m.h; y++) for (let x = 0; x < TR_LAND; x++) wild.push(m.wild[y * m.w + x]);
  const back = Object.assign({}, m, { w: TR_LAND, ground: wild, block: new Array(TR_LAND * m.h).fill(0), objs: [] });
  S.train = { snap, t: 0, land: chaseLoop(renderGround(back, m.seed)), V: TR_V, away: 0, far: 0, scroll: 0, cut: null, fuse: null, tun: null, dark: 0, clack: 0, out: null, say: 0, wag: m.wag, cars: [], shells: [], waves: [], col: 0 };
  S.ground = deck; trainDeck(deck, m);
  const inTrain = o => m.wag.findIndex(w => o.x >= (w.x - .5) * T && o.x < (w.x + w.w + w.link) * T);
  for (const o of m.objs) { if (o.by) o.bx = o.x; else o.wg = inTrain(o); }
  for (const c of S.conts) c.wg = inTrain(c);
  for (const e of S.enemies) e.wg = inTrain(e);
  for (const l of S.lights) { const y = l.gy ?? l.y; if (y > 11 * T && y < 19 * T) { l.wg = inTrain(l); l.poly = lightPoly(l); } else { l.bx = l.x; l.poly = ring(l.r); } }
  S.timer = S.timer0 = 20 * 60; S.player.aim = 0; trainScenery();
  { const b = trainBoss(); if (b) b.max = b.hp = Math.round(b.hp * 1.2); }
  if (cp) { trainResume(cp); return; }
  log('Дед: «Запрыгнул? Молодец, сынок! Паровоз впереди, пробивайся по вагонам. Шашка у тебя за пазухой, её под тендер.»', 'radio');
}

// ---------- Ход ----------
const trainBoss = () => S.enemies.find(e => e.boss && !e.dead);
const trainSpot = (act, x, y) => { const o = { type: 'decor', spr: 'tr_dot', x, y, tx: x / T | 0, ty: y / T | 0, interact: 'train', act, wg: wagOf(x) }; S.m.objs.push(o); return o; };
// мимо едет всё, что стоит на земле; каждый предмет один раз на петле и рядом с кадром. В тоннеле за стенами ничего нет
function trainScenery() {
  const Q = S.train, x0 = S.cam.x - 300, off = Math.round(Q.scroll), wrap = x => x0 + ((x - off - x0) % CH_L + CH_L) % CH_L, U = Q.tun;
  for (const o of S.m.objs) if (o.bx != null) { o.x = wrap(o.bx); if (U && o.x > U.a - 30 && o.x < U.b + 30) o.x = -9999; }
  for (const l of S.lights) if (l.bx != null) { l.x = wrap(l.bx); if (U && l.x > U.a - 30 && l.x < U.b + 30) l.x = -9999; }
}
// под открытым небом: 0 — в вагоне, 1 — на платформе или мостике, 2 — не на поезде
function trainAir(x, y) { if (y < TR_Y * T || y > (TR_Y + 6) * T) return 2; const w = S.train.wag.find(w => x >= w.x * T + w.off && x < (w.x + w.w) * T + w.off); return w && !w.open ? 0 : 1; }
function moveWagon(i, dx) {
  const w = S.train.wag[i]; w.off += dx;
  for (const L of [S.m.objs, S.conts, S.enemies, S.lights]) for (const o of L) if (o.wg === i) o.x += dx;
}
// вагон отцеплен: всё, что в нём, едет вместе с ним
function freeWagon(i) {
  const m = S.m, w = S.train.wag[i]; if (w.cells) return; w.cells = [];
  for (let y = TR_Y; y < TR_Y + 6; y++) for (let x = w.x; x < w.x + w.w + w.link; x++) { const n = y * m.w + x, b = m.block[n]; if (BLK[b]) w.cells.push([x, y, b]); }
  for (const e of S.enemies) e.wg = wagOf(e.x); for (const c of S.conts) c.wg = wagOf(c.x);
}
function sealWagon(i) { const w = S.train.wag[i]; blocks(S.m, w.x, TR_Y, w.w + w.link, 6, 'low'); if (S.reach) S.reach = null; for (const e of S.enemies) if (e.wg === i) e.away = true; }
function updateTrain(dt) {
  const Q = S.train, p = S.player, m = S.m, dx = Q.V * dt; Q.scroll += dx; Q.t += dt;
  if (Q.tun) { Q.tun.a -= dx; Q.tun.b -= dx; if (Q.tun.b < S.cam.x - 200) Q.tun = null; }
  trainScenery();
  for (const q of S.parts) { if (q.k === 'flash' || q.k === 'crit') continue; const a = trainAir(q.x, q.y); if (a === 2) q.x -= dx * (q.k === 'puff' ? .8 : 1); else if (a && (q.k === 'puff' || q.k === 'smoke')) q.x -= dx * .35; }
  for (const n of S.nades) if (trainAir(n.x, n.y) === 2) n.x -= dx;
  // стук колёс и дым из трубы
  Q.clack -= dt * Q.V / TR_V; if (Q.clack <= 0) { Q.clack = Q.beat ? 0.42 : 0.13; Q.beat = !Q.beat; SFX.noise(0.05, 170, 0.16); S.ky = (S.ky || 0) + 0.7; }
  const lx = TR_LOCO * T + Q.away; if (!Q.boom && Math.random() < dt * 16) S.parts.push({ k: 'puff', c: Math.random() < .5 ? '#4a4d50' : '#2c2e30', a: 0.32, x: lx + 474, y: 18 * T, z: 122, dx: 0, dy: 0, up: 22, t: 1.6, T: 1.6, r: 4 });
  const mid = p.x + VW * .1; Q.dark += ((Q.tun && Q.tun.a < mid && Q.tun.b > mid ? 1 : 0) - Q.dark) * Math.min(1, dt * 7); S.ambient = m.ambient + (0.9 - m.ambient) * Q.dark;
  if (Q.gone) for (const i of [0, 1]) { Q.gone += dt; const v = Math.min(TR_V, Q.gone * 22); if (Q.wag[i].off > -1500) moveWagon(i, -v * dt); if (p.dead && Q.lost) p.x -= i ? v * dt : 0; }
  if (Q.gone) for (const e of S.enemies) if (e.away && e.x < S.cam.x - 60) e.dead = e.gone = true;
  if (Q.out) { trainJump(dt); return; }
  if (p.dead) return;
  Q.far = Math.max(Q.far, wagOf(p.x));
  if (Q.cut == null && p.x > 36 * T) { Q.cut = TR_CUT; radioCut(); log('Машинист: «Чужой на поезде! Отцепляйте хвост, пусть в лесу погуляет!»', 'radio'); log('Хвост отцепляют! Беги в следующий вагон', 'red'); }
  if (Q.cut > 0 && (Q.cut -= dt) <= 0) {
    freeWagon(0); freeWagon(1); Q.gone = 0.01; SFX.noise(0.25, 500, 0.4); S.shake = 4;
    if (p.x < 47.7 * T) { Q.lost = true; die('Хвост отцепили вместе с тобой. Поезд ушёл.'); } sealWagon(0); sealWagon(1);
    if (!Q.lost) log('Дед: «Хвост отстал. Ну, теперь только вперёд, сынок.»', 'radio');
  }
  trainEvents(dt); if (p.dead) return;
  if (!Q.tunOn && p.x > 119 * T) { Q.tunOn = true; const a = S.cam.x + VW + 420; Q.tun = { a, b: a + TR_TUN }; log('Дед: «Впереди тоннель! Темно будет, как у меня в погребе. Башку береги.»', 'radio'); }
  if (!Q.bossDown && !trainBoss()) { Q.bossDown = true; radioCut(); log('Дед: «Машинист готов? Тогда шашку под тендер, и бегом назад, на платформу с лесом. Оттуда прыгнешь.»', 'radio'); Q.bomb = trainSpot('bomb', TR_LOCO * T - 5, 15 * T + 6); }
  const next = Q.fuse != null ? Q.jump : Q.bomb; if (radioT && next && dist(next, p) < 40) { // E здесь нужна для дела
    radioQ.length = 0; radioClose(); }
  trainJeep(dt);
  if (Q.fuse != null) {
    if (!Q.last && Q.fuse < TR_FUSE - 3) { Q.last = 1; trainCar('gun', 142); }
    const s = Math.ceil(Q.fuse); Q.fuse -= dt; if (Math.ceil(Q.fuse) < s && s <= 10) SFX.tone(980, 0.06, 0.07, 'square');
    if (Q.fuse <= 0) { Q.fuse = null; chaseBang(lx + 20, 16 * T); chaseBang(p.x + 20, p.y); die('Взорвался вместе с бронепоездом.'); }
  }
}
const trainPrompt = o => ({ bomb: '[E] Заложить шашку под тендер', jump: '[E] Прыгать в УАЗ!', weld: '[E] Заложить заряд под дверь', gun: S.train.gun ? '[E] Отойти от орудия' : '[E] Встать к орудию' })[o.act];
function trainUse(o) {
  const Q = S.train;
  if (o.act === 'gun') { trainMan(!Q.gun); return; }
  if (o.act === 'weld') { S.search = { t: 0, dur: 2, label: 'Закладываю заряд…', done: () => { m1(o); Q.weld = 16; Q.weldT = 16; SFX.tone(660, .2, .08, 'square'); log('Дверь рванёт через 16 секунд. С хвоста лезут, держись!', 'red'); trainCar('board', 74); Q.waves.push({ t: 6, a: ['board', 78] }); } }; return; }
  if (o.act === 'bomb') { S.search = { t: 0, dur: 3, label: 'Закладываю шашку…', done: () => {
    m1(o); S.m.objs.push({ type: 'decor', spr: 'q_charge', x: o.x + 3, y: o.y - 2, tx: o.tx, ty: o.ty, wg: TR_LAST }); Q.fuse = TR_FUSE; if (Q.tun) Q.tun.b = Math.min(Q.tun.b, S.cam.x + VW + 600); Q.jump = trainSpot('jump', 143 * T, 17 * T - 3); Q.jeep = { x: Math.min(S.cam.x - 80, 136 * T), y: 21.6 * T, t: 0, lamp: { x: 0, y: 0, r: 80, c: '255,235,190', poly: ring(80) } }; S.lights.push(Q.jeep.lamp); for (const c of Q.cars) c.leave = true; SFX.tone(660, 0.2, 0.08, 'square');
    log('Фитиль горит! Беги на платформу с лесом и прыгай в УАЗ', 'red'); log('Шмель: «Эй, на поезде! Я Шмель, водила из вашей колонны! УАЗ внизу, у платформы с брёвнами. Прыгай ко мне!»', 'radio');
    for (let i = 0, n = moreFoes(2); i < n; i++) { const e = mkEnemy({ tx: 124 + i * 2, ty: 14 + i % 2, w: ['kedr', 'mp133', 'ak74'][i % 3] }, 'raid'); Object.assign(e, { wg: 6, state: 'search', last: { x: 152 * T, y: 15 * T }, wait: 0 }); S.enemies.push(e); } } }; return; }
  // прыжок
  const p = S.player; S.heal = S.search = null; closePanel(); m1(o); p.reload = 0; Q.fuse = null; Q.out = { t: 0, x: p.x, y: p.y }; S.bullets = []; for (let i = 0; i < WAG.length; i++) freeWagon(i); S.m.block.fill('low');
  for (const e of S.enemies) e.away = true; radioCut(); SFX.noise(0.3, 900, 0.2);
}
const m1 = o => S.m.objs.splice(S.m.objs.indexOf(o), 1);
// УАЗ Шмеля идёт вровень с платформой: то обгоняет, то отстаёт. Прыгать надо, когда он под бортом, место прыжка едет вместе с ним
const TR_BED = -14, TR_RIDE = 1.7; // где в кузове стоит герой; сколько секунд едут рядом с поездом после прыжка
function trainJeep(dt) {
  const Q = S.train, J = Q.jeep, p = S.player; if (!J) return; J.t += dt;
  if (!Q.out) { const to = clamp(p.x, 139 * T, 145 * T) + Math.sin(J.t * 1.5) * 40; J.x += clamp((to - J.x) * 2, -140, 170) * dt; Q.jump.x = clamp(J.x + TR_BED, 137 * T, 147 * T); Q.jump.tx = Q.jump.x / T | 0; }
  Object.assign(J.lamp, { x: J.x + 34, y: J.y - 8, gy: J.y }); // фары: в тоннеле УАЗ видно
  if (Q.V > 40 && Math.random() < dt * 22) puff(J.x - 26, J.y, 2, '#8a8478', 3, .5, -60, .5);
}
// герой в кузове, УАЗ отстаёт от поезда, камера догоняет паровоз, взрыв, конец
function trainJump(dt) {
  const Q = S.train, O = Q.out, p = S.player, J = Q.jeep, was = O.t - TR_RIDE; O.t += dt; const t1 = O.t - TR_RIDE; p.hp = Math.max(p.hp, 1); p.bleed = false; p.moving = false; trainJeep(dt);
  const k = Math.min(1, O.t / .55), jolt = k === 1 && Q.V > 40 ? Math.sin(S.t * 30) * .5 : 0; p.x = O.x + (J.x + TR_BED - O.x) * k; p.y = O.y + (J.y - 9 - O.y) * k - Math.sin(k * Math.PI) * 18 + jolt; p.aim = -.5;
  for (const c of Q.cars) { c.x -= 170 * dt; for (const e of S.enemies) if (e.car === c) e.x -= 170 * dt; }
  if (!O.in && k === 1) { O.in = true; SFX.noise(0.15, 300, 0.4); S.shake = 5; log('Шмель: «Поймал! Держись, отваливаю!»', 'radio'); }
  if (!O.bye && t1 > 3.9) { O.bye = true; radioCut(); log('Шмель: «Красиво горит… Дальше ты пешком: за мной хвост, уведу его к Окраине. Свидимся, Сокол!»', 'radio'); }
  Q.V = TR_V * clamp(1 - t1 / .9, 0, 1); let v = TR_V - Q.V; if (Q.boom) v *= Math.max(0, 1 - (t1 - Q.boom) / 1.6);
  for (let i = 0; i < Q.wag.length; i++) if (!(Q.gone && i < 2)) moveWagon(i, v * dt); Q.away += v * dt;
  const lx = TR_LOCO * T + Q.away, bang = [2.4, 2.6, 2.8, 3, 3.3, 3.5, 3.8, 4.1, 4.6, 5.1];
  bang.forEach((t, i) => { if (was < t && t1 >= t) { Q.boom = Q.boom || t1; chaseBang(lx + [40, 230, 410, -30, 320, 140, 490, 30, 270, 380][i], 18 * T - [6, 44, 10, 4, 60, 30, 50, 40, 8, 40][i]); S.flash = 0; if (!i) for (const k of [50, 240, 440]) S.lights.push({ x: lx + k, y: 17 * T, r: 170, c: '255,150,60', poly: ring(170), fire: true }); } });
  for (const l of S.lights) if (l.fire) { l.x += v * dt; l.r = 150 + Math.random() * 25; }
  if (Q.boom && Math.random() < dt * 60) S.parts.push({ k: 'puff', c: Math.random() < .5 ? '#1c1d1f' : '#3a3835', a: 0.5, x: lx + Math.random() * 520, y: 18 * T, z: 20 + Math.random() * 30, dx: 0, dy: 0, up: 34, t: 1.3, T: 1.3, r: 4 });
  if (t1 > 8 && !O.done) { O.done = true; trainDone(); }
}
// враг в ещё не открытом вагоне не бежит на шум через весь поезд
// и не замечает героя издалека через открытые двери, пока тот не подошёл или не попал в него
const trainIdle = e => !!S.train && !e.dead && e.wg > S.train.far && e.hp >= (e.max || e.hp) && dist(e, S.player) > 100;
const trainDeaf = e => !!S.train && !e.boss && e.wg > S.train.far || !!S.train && e.boss && S.train.far < TR_LAST;
// обратный отсчёт в большом окошке эвакуации: [заголовок, секунды, доля, подпись]
function trainClock() {
  const Q = S.train; if (!Q || S.player.dead) return null;
  if (Q.fuse != null) return ['ВЗРЫВ ЧЕРЕЗ', Q.fuse, Q.fuse / TR_FUSE, 'Беги на платформу с лесом и прыгай в УАЗ'];
  if (Q.weld > 0) return ['ДВЕРЬ РВАНЁТ', Q.weld, Q.weld / Q.weldT, 'Держись, лезут с хвоста'];
  if (Q.cut > 0) return ['ХВОСТ ОТЦЕПЛЯЮТ', Q.cut, Q.cut / TR_CUT, S.player.x < 47.7 * T ? 'Беги вперёд, в следующий вагон' : 'Ты успел, назад не ходи']; // идёт сам, где бы ни был герой
  return null;
}
function trainText() {
  const Q = S.train; if (Q.out) return 'Бронепоезд уходит без вас';
  if (Q.fuse != null) return 'Прыгай к Шмелю в УАЗ, пока не рвануло\n• Он едет вдоль платформы с лесом';
  if (Q.bossDown) return 'Машинист мёртв\n• Заложи шашку под тендер паровоза';
  if (Q.gun) return 'Бей из орудия по грузовикам' + (Q.door ? '' : '\n• Выбей дверь спального вагона') + '\n• [E] отойти';
  if (Q.far === TR_GUN && !Q.door) return 'Дверь впереди заперта\n• Встань к орудию и выбей её';
  if (Q.weldSpot && !Q.weldOk) return Q.weld > 0 ? 'Держись, пока не рванёт дверь' : 'Дверь заварена\n• Заложи заряд';
  return `Доберись до паровоза\n• Вагон ${wagOf(S.player.x) + 1} из ${WAG.length}: ${WAG[wagOf(S.player.x)].n.toLowerCase()}` + (Q.far >= TR_LAST ? '\n• Убей Машиниста' : '');
}
function trainMarks(sx, sy) {
  const Q = S.train; if (Q.out || S.player.dead) return; const o = Q.fuse != null ? Q.jump : Q.bomb || (!Q.weldOk && !(Q.weld > 0) && Q.weldSpot) || (Q.far === TR_GUN && !Q.door && !Q.gun && Q.gunSpot);
  for (const c of Q.cars) if (c.x < sx + 10) arrowTo(c.x, c.y - 30, sx, sy, '#ff9a4a');
  for (const q of Q.shells) { ctx.save(); ctx.translate(q.x - sx, q.y - sy); ctx.rotate(q.a); P(ctx, '#ffdf9a', -9, -2, 10, 3); P(ctx, '#ff9a3a', -16, -1, 7, 2); ctx.restore(); }
  if (o) arrowTo(o.x, o.y, sx, sy, Q.fuse != null ? '#ff5a4a' : '#e3b341'); else if (Q.gun && !Q.door) arrowTo(118.5 * T, 15 * T, sx, sy, '#e3b341'); else if (Q.far < TR_LAST && !Q.gun) { const w = WAG[wagOf(S.player.x)]; arrowTo((w.x + w.w + 1) * T, 15 * T, sx, sy, '#e3b341'); }
}

// ---------- Погоня, орудие, двери ----------
// грузовик догоняет поезд по дороге и ровняется с клеткой at. gun — двое стрелков над кузовом, board — десант прыгает на платформу и грузовик отстаёт
function trainCar(kind, at) {
  const Q = S.train, c = { kind, at: at * T, x: Math.min(S.cam.x, at * T - 300) - 130, y: TR_CAR.y, hp: TR_CAR.hp, t: 0, v: 0, wob: Math.random() * 6 }; Q.cars.push(c);
  if (kind === 'gun') for (const k of [-34, -10]) { const e = mkEnemy({ tx: 1, ty: 1, w: k < -20 ? 'ak74' : 'kedr' }, 'raid'); Object.assign(e, { car: c, k, wg: -1, x: c.x + k, y: c.y - URAL_BED, still: true, state: 'combat', fireT: 1 + Math.random(), armor: null }); S.enemies.push(e); }
  SFX.noise(.8, 180, .14);
}
// ход врага на грузовике и в прыжке; true — обычный ИИ не нужен
function trainFoe(e, dt) {
  const p = S.player;
  if (e.hop) { const h = e.hop; h.t += dt; const k = Math.min(1, h.t / .55); e.x = h.x0 + (h.x1 - h.x0) * k; e.y = h.y0 + (h.y1 - h.y0) * k - Math.sin(k * Math.PI) * 22; e.moving = true; e.anim += dt * 6; if (k >= 1) { e.hop = null; e.y = h.y1; e.home = { x: e.x, y: e.y }; SFX.noise(.06, 240, .2); } return true; }
  if (!e.car) return false; const c = e.car; e.x = c.x + e.k; e.y = c.y - URAL_BED; e.cool -= dt; e.fireT -= dt; if (e.reload > 0) { e.reload = 0; e.weapon.mag = magOf(e.weapon); }
  const on = !p.dead && !c.leave && c.x > S.cam.x - 10 && dist(e, p) < 330 && shotClear(S.m, e.x, e.y - 2, p.x, p.y - 2); raiseTo(e, on, dt); turnTo(e, Math.atan2(p.y - e.y, p.x - e.x), dt, 8);
  if (on && e.fireT <= 0 && e.cool <= 0 && e.raise > .8) { const wd = WEAPONS[e.weapon.id]; fire(e, e.aim, wd, wd.spread * 1.6 + .06 * TR_CAR.gun); e.weapon.mag = 20; e.cool = wd.rate * 1.4; if (++e.burst >= 5) { e.burst = 0; e.fireT = 1.1 + Math.random() * .9; } }
  return true;
}
function trainCarHit(c, dmg) { if (c.dead) return; c.hp -= dmg; c.hit = S.t + .06; if (c.hp > 0) return; c.dead = true; c.leave = true; chaseBang(c.x, c.y - 10); chaseBang(c.x - 24, c.y - 16); S.slow = .2; for (const e of S.enemies) if (e.car === c && !e.dead) killEnemy(e); S.kills++; bodyOff(); }
const bodyOff = () => { S.conts = S.conts.filter(c => !(c.body && c.body.car)); }; // убитый в кузове остаётся в кузове
// пуля героя попала в грузовик
function trainHit(b) { if (b.team !== 0) return false; const c = S.train.cars.find(c => !c.dead && Math.abs(b.x - c.x) < 45 && b.y > c.y - 40 && b.y < c.y - 2 && !(b.y < c.y - 26 && b.x < c.x)); if (!c) return false; trainCarHit(c, b.dmg); for (let i = 0; i < 3; i++) S.parts.push({ k: 'spark', x: b.x, y: b.y + 8, z: 8, vx: (Math.random() - .5) * 90, vy: 20, vz: 40, t: .25 }); return true; }
function trainBlast(x, y, own) {
  const Q = S.train; if (own.team) return; for (const c of Q.cars) if (Math.hypot(c.x - x, c.y - 16 - y) < 74) trainCarHit(c, 400);
  if (!Q.door && Math.hypot(118.5 * T - x, 15 * T - y) < 56) { Q.door = true; trainOpen(118); log('Дверь вынесло! Дальше спальный вагон', 'acc'); if (Q.gun) trainMan(false); }
}
function trainOpen(x) { blocks(S.m, x, 14, 1, 2, 0); S.reach = null; for (const l of S.lights) if (l.bx == null) l.poly = lightPoly(l); chaseBang(x * T + 8, 15 * T); }
// герой у пушки: снаряд рвётся там, куда навёл
function trainMan(on) { const Q = S.train; Q.gun = on ? { id: 'rpg', mag: 1, mods: {} } : null; Q.held = true; if (on) { S.player.x = 108 * T; S.player.y = 16 * T + 13; } S.heal = S.search = null; S.player.reload = 0; syncHand(); SFX.pick(); if (on && !Q.manned) { Q.manned = true; log('Дед: «Вот это калибр! Целься по грузовикам, а потом дверь вышиби.»', 'radio'); } }
function trainHold(mv) { const Q = S.train; if (!Q.gun) return false; if (!mv) Q.held = false; if (mv && !Q.held) { trainMan(false); return false; } return true; }
function trainShot() {
  const Q = S.train, p = S.player, tx = aimX() + S.cx, ty = aimY() + S.cy + 6, o = gunPose8(gunLook()), x = o.mx, y = o.my, b = Math.atan2(ty - y, tx - x); Q.shells.push({ x, y, tx, ty, a: b });
  S.st.shots++; S.st.pellets++; p.cool = .95; Q.kick = 1; SFX.boom({ v: .6, pan: 0, muff: false }); S.shake = 6; kickCam(-Math.cos(b) * 5, -Math.sin(b) * 5); S.parts.push({ k: 'flash', cls: 'boom', lr: 90, x, y, t: .09, a: 0, z: 0 }); puff(x, y, 6, '#b9b4a8', 4, .5, 0, .7);
}
function trainEvents(dt) {
  const Q = S.train, p = S.player, at = wagOf(p.x); Q.kick = Math.max(0, (Q.kick || 0) - dt * 4);
  if (p.hp < (Q.hp ?? p.hp) - .5) Q.calm = 0; else Q.calm = (Q.calm || 0) + dt; if (Q.calm > 3.5 && !p.bleed && p.hp < p.max * .8) p.hp += 9 * dt; Q.hp = p.hp; // в затишье герой приходит в себя: поезд длинный
  for (const w of Q.waves) if ((w.t -= dt) <= 0) trainCar(...w.a); Q.waves = Q.waves.filter(w => w.t > 0);
  // платформа с горючим: первая погоня
  if (!Q.ev3 && p.x > 68 * T) { Q.ev3 = 1; trainCar('gun', 72); Q.waves.push({ t: 5, a: ['board', 77] }); log('Дед: «За вами хвост! Грузовики по насыпи! Бей по кабине. И не стой у бочек, рванут.»', 'radio'); }
  if (!Q.weldSpot && Q.far >= TR_ARS) { Q.weldSpot = trainSpot('weld', 96.5 * T, 15 * T + 6); }
  if (Q.weld > 0 && (Q.weld -= dt) <= 0) { Q.weldOk = true; trainOpen(97); log('Дверь вынесло! Вперёд, к орудию', 'acc'); }
  // орудие: колонна грузовиков
  if (!Q.gunSpot && p.x > 101 * T) {
    Q.gunSpot = trainSpot('gun', 108 * T, 16 * T + 12); trainCp = { save: trainSave(), kills: S.kills }; log('Половина пути: погибнешь дальше, начнёшь отсюда', 'acc');
    const n = moreFoes(5); for (let i = 0; i < n; i++) Q.waves.push({ t: 3 + i * 6.5, a: [i === 3 ? 'board' : 'gun', [103, 111, 106, 113, 104][i % 5]] }); log('Дед: «Целая колонна! А у тебя под носом пушка, вот и вставай к ней!»', 'radio');
  }
  // Машинист тормозит
  const b = trainBoss(); if (b && !Q.brake && Q.far >= TR_LAST && b.hp < b.max * .55) { Q.brake = 2.4; radioCut(); log('Машинист: «Экстренное! Держись, гнида!»', 'radio'); SFX.noise(1.6, 2600, .22); SFX.tone(1900, 1.4, .05, 'sawtooth', 700);
    for (let i = 0, n = moreFoes(2); i < n; i++) trainHop(137 * T, 20 * T, (138 + i * 3) * T, 14.7 * T, ['kedr', 'pm', 'kedr'][i % 3], { x: 152 * T, y: 15 * T }, 7); }
  if (Q.brake > 0) { Q.brake -= dt; const k = Q.brake > 1.2 ? 1 : Q.brake / 1.2; Q.V = TR_V * (1 - .65 * Math.max(0, k)); S.shake = Math.max(S.shake, 3 * k); if (Q.brake > 1.5) for (const c of [p, ...S.enemies]) if (!c.dead && !c.car && !c.hop && Math.abs(c.x - p.x) < 300) moveChar(c, 95 * dt, 0); if (Q.brake <= 0) Q.V = TR_V; }
  // снаряды
  for (const q of Q.shells.slice()) { const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy), v = 760 * dt; if (d <= v) { Q.shells.splice(Q.shells.indexOf(q), 1); explode(q.tx, q.ty, S.player, { gun: 'rpg' }); } else { q.x += dx / d * v; q.y += dy / d * v; } }
  // грузовики
  for (const c of Q.cars) {
    c.t += dt; if (c.dead) { c.x -= Q.V * dt; if (Math.random() < dt * 40) S.parts.push({ k: 'puff', c: '#24262a', a: .5, x: c.x, y: c.y, z: 26, dx: 0, dy: 0, up: 30, t: 1, T: 1, r: 4 }); continue; }
    if (c.kind === 'gun' && c.t > 2 && !S.enemies.some(e => e.car === c && !e.dead) || c.t > 26 || Q.tun && Q.tun.a < c.x + 260) c.leave = true;
    if (c.leave) { c.v = Math.max(-240, c.v - 160 * dt); c.x += c.v * dt; continue; }
    let to = c.at + Math.sin(c.t * .7 + c.wob) * 14; for (const o of Q.cars) { if (o === c) break; if (!o.leave && Math.abs(to - o.x) < 106) to = o.x + (to < o.x ? -106 : 106); } const d = to - c.x; c.x += clamp(d * 1.6, -120, 190) * dt; c.y = TR_CAR.y + Math.sin(c.t * 9) * .7; if (Math.random() < dt * 16) S.parts.push({ k: 'puff', c: '#8a8478', a: .35, x: c.x - 44, y: c.y, z: 2, dx: 0, dy: 0, up: 8, t: .7, T: .7, r: 3 });
    if (c.kind === 'board' && Math.abs(d) < TR_CAR.near) { c.ready = (c.ready || 0) + dt; if (c.ready > .7) { const n = moreFoes(2); bodyOff(); for (let i = 0; i < n; i++) trainHop(c.x - 30 + i * 14, c.y - 24, c.x - 30 + i * 22, 16.8 * T, ['kedr', 'pm', 'mp133'][i % 3], { x: p.x, y: p.y }, wagOf(c.x)); c.leave = true; log('Прыгают на поезд!', 'red'); } }
  }
  for (const c of Q.cars) if (c.x < S.cam.x - 260 && (c.dead || c.leave)) { c.gone = true; for (const e of S.enemies) if (e.car === c && !e.dead) e.dead = e.gone = true; }
  Q.cars = Q.cars.filter(c => !c.gone); if (S.conts.length && S.conts.some(c => c.body && c.body.car)) bodyOff();
}
function trainHop(x0, y0, x1, y1, w, last, wg) { const m = S.m; let x = x1; for (let i = 0; i < 6 && solidPx(m, x, y1 - 3); i++) x += T; const e = mkEnemy({ tx: x / T | 0, ty: y1 / T | 0, w }, 'raid'); Object.assign(e, { x: x0, y: y0, wg, state: 'search', last, wait: 0, hop: { t: -Math.random() * .4, x0, y0, x1: x, y1 } }); S.enemies.push(e); return e; }

// ---------- Середина пути ----------
let trainCp = null; // { save, kills } — вещи и патроны на орудийной платформе
const trainSave = () => { const hp = SAVE.hp; SAVE.hp = Math.max(Math.round(S.player.hp), Math.round(S.player.max * .7)); const s = JSON.stringify(SAVE); SAVE.hp = hp; return s; };
function trainResume(cp) {
  const Q = S.train, p = S.player; Q.cut = -1; Q.far = TR_GUN; Q.ev3 = 1; Q.weldOk = true; Q.weldSpot = {}; Q.t = 2; S.kills = cp.kills; p.x = 101.6 * T; p.y = 15 * T + 6; blocks(S.m, 97, 14, 1, 2, 0);
  for (const e of S.enemies) if (e.wg < TR_GUN) e.dead = e.gone = true; for (const i of [0, 1]) { freeWagon(i); sealWagon(i); moveWagon(i, -1600); } log('Дед: «Очухался? Ты у орудия. Работаем дальше.»', 'radio');
}

// ---------- Отрисовка ----------
function trainGround(sx, sy) {
  const Q = S.train, c = Q.land, q = c.width / CH_L; let u = ((sx + Math.round(Q.scroll)) % CH_L + CH_L) % CH_L;
  for (let x = 0; x < VW;) { const w = Math.min(VW - x, CH_L - u); ctx.drawImage(c, u * q, sy * q, w * q, VH * q, x, 0, w, VH); x += w; u = 0; }
  if (Q.tun) { // тоннель: бетонные стены по обе стороны пути, дальше порода
    const a = Math.max(0, Q.tun.a - sx), b = Math.min(VW, Q.tun.b - sx), y1 = 11 * T - sy - 30, y2 = 21 * T - sy, t = WTEX.wall_side;
    if (b > a) {
      P(ctx, '#0b0c0d', a, 0, b - a, Math.max(0, y1)); P(ctx, '#0b0c0d', a, y2, b - a, VH); if (t) { ctx.save(); ctx.beginPath(); ctx.rect(a, y1, b - a, 46); ctx.clip(); const n = t.width / 2, o = ((sx + Math.round(Q.scroll)) % n + n) % n; for (let x = -o; x < VW; x += n) ctx.drawImage(t, x, y1, n, 46); ctx.restore(); }
      P(ctx, '#6a6d70', a, y1 - 3, b - a, 3); P(ctx, 'rgba(0,0,0,.5)', a, y1 + 40, b - a, 6); P(ctx, '#55585b', a, y2, b - a, 5); P(ctx, '#2a2c2e', a, y2 + 5, b - a, 2);
      for (const x of [Q.tun.a - sx, Q.tun.b - sx - 14]) if (x > -14 && x < VW) { P(ctx, '#7d8083', x, y1 - 14, 14, 62); P(ctx, '#4a4d50', x + 11, y1 - 14, 3, 62); P(ctx, '#7d8083', x, y2 - 4, 14, 16); }
    }
  }
  if (S.ground.raw && OBJ.tr_deck.width > 9 && OBJ.tr_floor.width > 9) trainDeck(S.ground, S.m);
  for (const w of Q.wag) { // под вагоном темно, сверху палуба
    const x = w.x * T + w.off - sx, y = TR_Y * T, n = (w.w + w.link) * T; if (x + n < 0 || x > VW) continue;
    P(ctx, 'rgba(0,0,0,.6)', x + 4, y + 5 * T - sy, w.w * T - 8, 33); ctx.drawImage(S.ground, w.x * T * 2, y * 2, n * 2, 6 * T * 2, x, y - sy, n, 6 * T);
  }
}
// орудие на тумбе: пять картинок и зеркало дают восемь сторон, герой сидит на площадке за щитом и поворачивается вместе с ним
// m — где дуло, s — где ноги героя, от середины нижнего края тумбы; back — герой между камерой и щитом
const TR_GX = 108 * T, TR_GY = 16 * T + 3, TR_AIM = [{ m: [47, -46], s: [-26, -21], back: 1 }, { m: [36, -28], s: [-27, -27] }, { m: [0, -20], s: [0, -30] }, { m: [36, -68], s: [-19, -17], back: 1 }, { m: [0, -77], s: [0, -13], back: 1 }];
function gunPose8(a) { const n = (Math.round(a / (Math.PI / 4)) + 8) % 8, k = [0, 1, 2, 1, 0, 3, 4, 3][n], f = n > 2 && n < 6 ? -1 : 1, q = TR_AIM[k]; return { k, f, back: q.back, mx: TR_GX + q.m[0] * f, my: TR_GY + q.m[1], hx: TR_GX + q.s[0] * f, hy: TR_GY + q.s[1] }; }
const gunLook = () => Math.atan2(aimY() + S.cy - TR_GY + 40, aimX() + S.cx - TR_GX);
function trainGun(L, sx, sy) {
  const Q = S.train, p = S.player; if (TR_GX < sx - 80 || TR_GX > sx + VW + 80) return; if (Q.gun && !p.dead) Q.gunA = gunLook();
  const a = Q.gunA ?? 0, o = gunPose8(a), i = OBJ['tr_gun' + o.k], w = i.width / 2, h = i.height / 2, kx = Q.gun ? -Math.cos(a) * 3 * (Q.kick || 0) : 0;
  const hero = () => { const keep = [p.x, p.y, p.aim, p.weapon, p.moving]; p.x = o.hx; p.y = o.hy; p.aim = a; p.weapon = null; p.moving = false; drawChar(p, sx, sy); [p.x, p.y, p.aim, p.weapon, p.moving] = keep; };
  L.push([16 * T, () => { ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(TR_GX - sx + 3, TR_GY - 9 - sy, 27, 11, 0, 0, 7); ctx.fill(); const on = Q.gun && !p.dead; if (on && !o.back) hero();
    ctx.save(); ctx.translate(half(TR_GX - sx + kx), half(TR_GY - sy)); if (o.f < 0) ctx.scale(-1, 1); ctx.drawImage(hdSprite(i, DN), half(-w / 2), -h, w, h); ctx.restore(); if (on && o.back) hero(); }]);
}
function trainDraw(L, sx, sy) {
  const Q = S.train, y0 = TR_Y * T, img = (i, x, y, w = i.width / 2) => ctx.drawImage(hdSprite(i, DN), half(x - sx), half(y - sy), half(w), half(i.height / 2));
  for (let i = 0; i < Q.wag.length; i++) {
    const w = Q.wag[i], x = w.x * T + w.off, n = (w.w + w.link) * T; if (x + n < sx - 20 || x > sx + VW + 20) continue;
    trainWagon(L, w, x, sx, sy, img);
  }
  for (const c of Q.cars) { drawUral(L, c.x, c.y, sx, sy, { dead: c.dead, hit: c.hit > S.t }); if (c.dead) L.push([c.y + 2, () => { for (let k = 0; k < 16; k++) P(ctx, ['#ffdf6a', '#ff9a3a', '#e8552a'][Math.random() * 3 | 0], c.x - sx - 44 + Math.random() * 80 | 0, c.y - sy - 26 - Math.random() ** 2 * 26 | 0, 2, 3); }]); }
  if (Q.jeep) { const J = Q.jeep, i = OBJ.v_parked, x = J.x - sx, y = J.y - sy + (Q.V > 40 ? Math.sin(S.t * 32) * .5 : 0); L.push([J.y, () => { P(ctx, 'rgba(0,0,0,.4)', x - 28, J.y - 2 - sy, 56, 4); ctx.drawImage(SPR.shmel.front[0], 0, 0, 18, 13, half(x - 1), half(y - 32), 18, 13); img(i, x + sx - i.width / 4, y + sy - i.height / 2 + 1); }]); }
  trainGun(L, sx, sy);
  const lx = TR_LOCO * T + Q.away, i = OBJ.tr_loco, bot = y0 + 6 * T + 24; if (lx < sx + VW + 20) L.push([y0 + 6 * T + 2, () => {
    P(ctx, 'rgba(0,0,0,.55)', lx - sx + 8, 18 * T - sy, 520, 22); 
    { const x = 166 * T + Q.away - sx - 2, y = 18 * T - sy; P(ctx, '#0f1013', x, y - 1, lx - 166 * T - Q.away + 8, 7); P(ctx, '#575b41', x, y, lx - 166 * T - Q.away + 8, 2); P(ctx, '#3a3e30', x, y + 2, lx - 166 * T - Q.away + 8, 3); P(ctx, '#0f1013', x + 16, y - 3, 9, 11); P(ctx, '#6b7157', x + 17, y - 2, 7, 3); P(ctx, '#454935', x + 17, y + 1, 7, 6); } // сцепка с вагоном Машиниста
    img(Q.boom ? toned(i, 'dark') : i, lx, bot - i.height / 2); if (Q.boom) for (let k = 0; k < 60; k++) P(ctx, ['#ffdf6a', '#ff9a3a', '#e8552a'][Math.random() * 3 | 0], lx - sx + 20 + Math.random() * 500 | 0, 18 * T - sy - 80 - Math.random() ** 2 * 50 | 0, 2, 3); }]);
}
// вагон в разрезе: высокая задняя стена, торцы с проёмами, низкий передний борт с тележками. Крытый вагон снаружи накрыт крышей,
// она тает, когда герой у двери или внутри либо внутри видно врага
const TR_H = 32; // высота стен вагона
function trainWagon(L, w, x, sx, sy, img) {
  const y = TR_Y * T, bot = y + 6 * T + 24, n = w.w, iron = w.wall === 'trn', O = k => OBJ['tr_' + k], N = n * T;
  const front = w.open ? O('flat' + n) : iron ? O('front' + n) : O('boxfront'); L.push([y + 6 * T + 1, () => img(front, x, bot - front.height / 2)]);
  if (w.open) { const b = O('board'), h = b.height / 2; L.push([y + T, () => { ctx.drawImage(b, 0, 0, n * 32, b.height, half(x - sx), half(y + 15 - h - sy), N, h); for (const q of [0, N - 4]) { P(ctx, '#0f1013', x + q - sx, y + 14 - h - sy, 4, 5 * T); P(ctx, '#575b41', x + q + 1 - sx, y + 15 - h - sy, 2, 5 * T - 2); } }]); return; }
  const wall = iron ? O('in' + n) : O('boxin'), roof = iron ? O('roof' + n) : O('boxroof'), c = iron ? ['#6b7157', '#4d5340', '#343a2c'] : ['#7a5a40', '#5a402c', '#3a291c'];
  L.push([y + T, () => img(wall, x, y - TR_H)]);
  // торец: верх стены уходит вглубь, лицом к нам — её край у проёма
  const end = (ex, a, b, h, face) => { const X = ex - sx, A = a - h - sy, B = b - h - sy; P(ctx, '#0f1013', X, A, 10, B - A + face); P(ctx, c[0], X + 1, A + 1, 8, B - A - 1); P(ctx, c[1], X + 6, A + 1, 3, B - A - 1); for (let i = A + 5; i < B - 2; i += 7) P(ctx, c[2], X + 3, i, 1, 1); if (face) { P(ctx, c[1], X + 1, B, 8, face - 1); P(ctx, c[2], X + 6, B, 3, face - 1); P(ctx, c[0], X + 1, B, 8, 1); } };
  for (const [ex, tx] of [[x, w.x], [x + N - 10, w.x + n - 1]]) {
    const shut = !w.cells && S.m.block[(TR_Y + 2) * S.m.w + tx] === 'trn';
    L.push([y + 2 * T, () => end(ex, y, y + 2 * T, TR_H, TR_H)], [y + 6 * T, () => end(ex, y + 4 * T, y + 6 * T, 13, 0)]);
    if (shut) L.push([y + 4 * T, () => { end(ex, y + 2 * T, y + 4 * T, TR_H, TR_H); P(ctx, '#c9a23a', ex + 2 - sx, y + 4 * T - TR_H + 5 - sy, 6, 2); P(ctx, '#c9a23a', ex + 2 - sx, y + 4 * T - 7 - sy, 6, 2); }]);
  }
  const p = S.player, open = !w.cells && p.x > x - 2.6 * T && p.x < x + N + 2.6 * T || S.enemies.some(e => !e.dead && e.x > x && e.x < x + N && seen(e));
  w.lid = clamp((w.lid ?? (open ? 0 : 1)) + (open ? -.07 : .05), 0, 1);
  if (w.lid > 0) L.push([y + 6 * T + 2, () => { ctx.globalAlpha = w.lid; img(roof, x, y - TR_H); ctx.globalAlpha = 1; }]);
}

// задняя стена выше, чем достают лучи: внутри вагона туман с неё снимается, а лампы на картинке светят. В спальном вагоне они не горят
const TR_LAMPS = { 16: [32, 131, 227], 14: [32, 102, 196], trw: [31, 112, 192] };
function trainWallFog(g, sx, sy, light) {
  const p = S.player; S.train.wag.forEach((w, i) => {
    if (w.open || w.cells || !(w.lid < 1)) return; const x = w.x * T + w.off, n = w.w * T, X = x - sx, Y = TR_Y * T - TR_H - sy, k = 1 - w.lid; if (X > VW || X + n < 0) return;
    if (!light) { if (p.x > x && p.x < x + n) { g.fillStyle = `rgba(0,0,0,${k})`; g.fillRect(X, Y, n, TR_H + T); } return; }
    if (i === 6) return; g.save(); g.beginPath(); g.rect(X, Y, n, TR_H + T); g.clip(); g.fillStyle = `rgba(0,0,0,${k * .35})`; g.fillRect(X, Y, n, TR_H + T);
    for (const q of TR_LAMPS[w.wall === 'trw' ? 'trw' : w.w]) { const c = g.createRadialGradient(X + q, Y + 14, 0, X + q, Y + 14, 52); c.addColorStop(0, `rgba(0,0,0,${k})`); c.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = c; g.fillRect(X, Y, n, TR_H + T); }
    g.restore();
  });
}

// ---------- Старт и конец ----------
function trainStart(cp) {
  if (!specialOn('train')) return; if (!cp) trainCp = null;
  cpStart('train', cp);
}
const trainFail = reason => missionFail(S.train.snap, 'ПОЕЗД УШЁЛ', reason, 'Живой… Я уж думал, увезли. У водокачки он опять сбавит ход. ' + (trainCp ? 'Отдышись, начнёшь от орудия.' : 'Отдышись, и попробуем ещё раз.'), 'traingo');
function trainDone() {
  qState('ded').prog = 1; radioQ.length = 0; const report = raidReport(true, 'прыжок').replace('ЭВАКУАЦИЯ', 'БРОНЕПОЕЗД ВЗОРВАН').replace('</h1>', '</h1><div class="storyend"><b>Конец ветки</b><p>Поговори с Дедом на базе: он ждёт с наградой.</p></div>');
  SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.extract); SAVE.hp = Math.max(1, Math.round(S.player.hp)); logRun('win'); bankCash(); arriveBase();
  questComic(() => showScreen(report));
}
const trainHTML = () => `<div class="loc sel story"><b>Бронепоезд</b>${dangerHTML(3)}<p>${WAG.length} вагонов на ходу, в голове Машинист. Пробейся к паровозу через погоню, встань к орудию, заложи шашку и прыгай, пока не рвануло.</p><p class="dim">Назад дороги нет: выйти можно только прыжком в конце. Возьми патронов на долгий бой в тесноте, пригодится фонарь.</p></div>`;
// проверка без прохождения: адрес игры с ?test=train. Настоящее сохранение не меняется
function trainTest() {
  writeSave = () => {}; SAVE = JSON.parse(JSON.stringify(SAVE)); SAVE.prologue = true; const d = qState('ded'); for (const q of QUESTS.ded) if (q.id === 'tracks') break; else d.done[q.id] = 1; Object.assign(d, { active: true, cur: 'tracks', prog: 0 });
  if (!SAVE.weapon) SAVE.weapon = { id: 'ak74', mag: 30, mods: {} }; if (!SAVE.armor) SAVE.armor = { id: 'vest1', dur: ITEMS.vest1.dur }; if (!SAVE.helmet) SAVE.helmet = { id: 'helm1', dur: ITEMS.helm1.dur };
  const am = WEAPONS[SAVE.weapon.id].ammo; if (invCount(SAVE.backpack, am) < 90) invAdd(SAVE.backpack, am, 120, bagSlots()); if (!invCount(SAVE.backpack, 'medkit')) invAdd(SAVE.backpack, 'medkit', 2, bagSlots()); SAVE.hp = maxHP(); SAVE.hand = 'weapon'; trainStart();
}
