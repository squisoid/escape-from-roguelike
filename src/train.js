// Бронепоезд: задание Деда «Конец ветки». Герой запрыгнул на хвост идущего поезда, пробивается по вагонам к Машинисту, минирует паровоз и прыгает под откос.
// Поезд стоит на месте карты, а земля, деревья и встречные вагоны уезжают назад: стены, пути и пули работают как в обычном рейде.
// Отцепленный хвост и поезд после прыжка едут по-настоящему: вагон сдвигается целиком, со всем, что на нём (moveWagon).
// Провал — погиб, остался в отцепленном хвосте или не успел спрыгнуть; сохранение возвращается, как было до выхода (S.train.snap).

SPECIAL.train = { g: 'ded', name: 'Бронепоезд', at: 'left:76%;top:78%' };
MUSIC.TRACKS.train = 'rail';
BLK.trn = { h: 18, top: '#5a6148', front: '#454c36', k: 'cont' }; // броня: лицо стены — tr_side, верх — tr_edge
BLK.trw = { h: 18, top: '#5a452f', front: '#5a432c', k: 'wood' }; // дощатая стена грузового вагона
for (const k of ['tr_side', 'tr_edge']) loadWorld(k, i => WTEX[k] = i);
for (const k of ['tr_loco', 'tr_turret', 'tr_under', 'tr_boxunder']) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
OBJ.tr_dot = cnv(1, 1); // невидимая точка: к ней привязана подсказка [E]

// ---------- Вагоны ----------
// в клетках: x — левый край, w — длина; все вагоны занимают ряды TR_Y…TR_Y+5, внутри можно ходить по четырём средним. link — длина мостика к следующему
// open — платформа без стен: пуля пролетает над бортом
const TR_Y = 12, TR_RAIL = 18.625;
const WAG = [
  { n: 'Хвостовая платформа', x: 16, w: 14, link: 2, open: true },
  { n: 'Грузовой вагон', x: 32, w: 14, link: 2, wall: 'trw' },
  { n: 'Вагон охраны', x: 48, w: 16, link: 2, wall: 'trn' },
  { n: 'Орудийная платформа', x: 66, w: 14, link: 2, open: true },
  { n: 'Вагон Машиниста', x: 82, w: 16, link: 3, wall: 'trn' },
];
const TR_LOCO = 100.4, TR_V = 300; // клетка, где начинается тендер; скорость, пикселей мира в секунду
const TR_CUT = 20, TR_FUSE = 24, TR_TUN = 4300; // секунд до отцепки хвоста, до взрыва; длина тоннеля в пикселях
const wagOf = x => { const tx = x / T; for (let i = WAG.length - 1; i >= 0; i--) if (tx >= WAG[i].x - 1) return i; return 0; };
function buildTrain() {
  const W = CH_L / T + 4, H = 34, m = newMap(W, H, '"'), r = R(7331), Y = TR_Y;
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
  // орудие: башня посередине, проходы по краям
  const t = obj(m, 'decor', 71, 15, { spr: 'tr_turret', solid: false }); t.x = 73 * T; t.y = 16 * T - 2; t.cells = 4; blocks(m, 71, 14, 4, 2, 'o');
  put('d_sandbags', 68, 13, 2); put('d_sandbags', 77, 16, 2); put('d_sandbags', 68, 16, 2); box('crate', 76, 13, [{ id: 'medkit', n: 2 }, { id: 'a545', n: 60 }, { id: 'grenade', n: 2 }]); lamp(78, 13.5, 50); lamp(67, 13.5, 50);
  // Машинист
  box('safe', 95, 13); box('pc', 90, 13); box('cabinet', 86, 13); put('d_sandbags', 85, 15, 2); put('d_sandbags', 89, 16, 2); put('d_pallets', 93, 15); box('crate', 84, 16, [{ id: 'a545', n: 40 }, { id: 'a762', n: 30 }, { id: 'medkit', n: 1 }]); lamp(86, 13.5); lamp(94, 13.5, 62, '255,190,120');
  for (const [x, y, w] of [[25, 14, 'pm'], [28, 13, 'pm'], [41, 14, 'pm'], [45, 15, 'pm'], [55, 14, 'pm'], [60, 14, 'toz'], [70, 13, 'pm'], [78, 15, 'kedr']]) enemy(m, x, y, { w });
  enemy(m, 89, 14, { guard: 'rail', w: 'kedr' }); enemy(m, 94, 14, { boss: 'rail', w: 'ak74' });
  m.start = { x: 17 * T + 8, y: 15 * T + 8 };
  return m;
}

// ---------- Начало ----------
// зовётся из startScene: земля карты уходит на петлю, а S.ground становится палубой поезда — кровь и гильзы ложатся только на неё
function trainSetup(snap) {
  const m = S.m, W = m.w * T * 2, H = m.h * T * 2, deck = cnv(W, H), g = deck.getContext('2d'); g.scale(2, 2);
  const back = Object.assign({}, m, { ground: m.wild, block: new Array(m.w * m.h).fill(0), objs: [] });
  S.train = { snap, t: 0, land: chaseLoop(renderGround(back, m.seed)), V: TR_V, away: 0, far: 0, scroll: 0, cut: null, fuse: null, tun: null, dark: 0, clack: 0, out: null, say: 0, wag: m.wag };
  const hd = WTEX.wood_side && WTEX.g_floor;
  for (const w of m.wag) {
    const x = w.x * T, y = TR_Y * T, iron = w.wall === 'trn'; // доски или стальной настил
    if (!hd) P(g, iron ? '#4a4d50' : '#4e4030', x, y, w.w * T, 6 * T);
    else for (let i = 0; i < w.w; i += 6) { const n = Math.min(6, w.w - i); if (iron) for (let j = 0; j < 6; j += 6) g.drawImage(WTEX.g_floor, 0, 0, n * 32, 192, x + i * T, y, n * T, 96); else for (let j = 0; j < 6; j += 3) g.drawImage(WTEX.wood_side, 0, 0, n * 32, 96, x + i * T, y + j * T, n * T, 48); }
    P(g, iron ? 'rgba(30,38,26,.3)' : 'rgba(20,14,8,.08)', x, y, w.w * T, 6 * T);
    if (iron) for (let i = 0; i < w.w * 2; i++) for (const q of [y + 2.4 * T, y + 4.3 * T]) P(g, 'rgba(0,0,0,.35)', x + i * 8 + 3, q, 1, 1);
    const lx = x + w.w * T, ly = (TR_Y + 2) * T; P(g, '#1b1d1f', lx, ly + 1, w.link * T, 30); P(g, '#3f4346', lx, ly + 2, w.link * T, 28); for (let i = 0; i < w.link * T; i += 4) for (let j = 0; j < 28; j += 4) P(g, (i + j) / 4 % 2 ? '#565b5f' : '#34383b', lx + i + 1, ly + 3 + j, 2, 1);
  }
  g.globalCompositeOperation = 'source-atop'; S.ground = deck; if (hd) blockShade(g, m);
  const inTrain = o => m.wag.findIndex(w => o.x >= (w.x - .5) * T && o.x < (w.x + w.w + w.link) * T);
  for (const o of m.objs) { if (o.by) o.bx = o.x; else o.wg = inTrain(o); }
  for (const c of S.conts) c.wg = inTrain(c);
  for (const e of S.enemies) e.wg = inTrain(e);
  for (const l of S.lights) { const y = l.gy ?? l.y; if (y > 11 * T && y < 19 * T) l.wg = inTrain(l); else { l.bx = l.x; l.poly = ring(l.r); } }
  S.timer = 12 * 60; S.player.aim = 0; trainScenery();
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
// вагон отцеплен: пройти к нему нельзя, стены рисуются со сдвигом
function freeWagon(i) {
  const m = S.m, w = S.train.wag[i]; if (w.cells) return; w.cells = [];
  for (let y = TR_Y; y < TR_Y + 6; y++) for (let x = w.x; x < w.x + w.w + w.link; x++) { const n = y * m.w + x, b = m.block[n]; if (BLK[b]) w.cells.push([x, y, b]); }
  for (const e of S.enemies) e.wg = wagOf(e.x); for (const c of S.conts) c.wg = wagOf(c.x);
  w.art = w.cells.map(([x, y, b]) => [x, y, blockHD(m, b, x, y)]);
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
  const lx = TR_LOCO * T + Q.away; if (!Q.boom && Math.random() < dt * 16) S.parts.push({ k: 'puff', c: Math.random() < .5 ? '#4a4d50' : '#2c2e30', a: 0.32, x: lx + 299, y: TR_RAIL * T - 24, z: 72, dx: 0, dy: 0, up: 22, t: 1.6, T: 1.6, r: 4 });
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
  if (!Q.tunOn && p.x > 65 * T) { Q.tunOn = true; const a = S.cam.x + VW + 420; Q.tun = { a, b: a + TR_TUN }; log('Дед: «Впереди тоннель! Темно будет, как у меня в погребе. Башку береги.»', 'radio'); }
  if (!Q.bossDown && !trainBoss()) { Q.bossDown = true; radioCut(); log('Дед: «Машинист готов? Тогда шашку под тендер, и бегом назад, к орудию. Оттуда прыгнешь.»', 'radio'); Q.bomb = trainSpot('bomb', TR_LOCO * T - 5, 15 * T + 6); }
  const next = Q.fuse != null ? Q.jump : Q.bomb; if (radioT && next && dist(next, p) < 40) { // E здесь нужна для дела
    radioQ.length = 0; radioClose(); }
  if (Q.fuse != null) {
    const s = Math.ceil(Q.fuse); Q.fuse -= dt; if (Math.ceil(Q.fuse) < s && s <= 10) SFX.tone(980, 0.06, 0.07, 'square');
    if (Q.fuse <= 0) { Q.fuse = null; chaseBang(lx + 20, 16 * T); chaseBang(p.x + 20, p.y); die('Взорвался вместе с бронепоездом.'); }
  }
}
const trainPrompt = o => o.act === 'bomb' ? '[E] Заложить шашку под тендер' : '[E] Прыгать!';
function trainUse(o) {
  const Q = S.train;
  if (o.act === 'bomb') { S.search = { t: 0, dur: 3, label: 'Закладываю шашку…', done: () => {
    m1(o); S.m.objs.push({ type: 'decor', spr: 'q_charge', x: o.x + 3, y: o.y - 2, tx: o.tx, ty: o.ty, wg: 4 }); Q.fuse = TR_FUSE; if (Q.tun) Q.tun.b = Math.min(Q.tun.b, S.cam.x + VW + 600); Q.jump = trainSpot('jump', 74.5 * T, 17 * T - 3); SFX.tone(660, 0.2, 0.08, 'square');
    log('Фитиль горит! Беги к орудийной платформе и прыгай', 'red'); log('Дед: «Горит? Беги, чего стоишь!»', 'radio');
    for (let i = 0, n = moreFoes(2); i < n; i++) { const e = mkEnemy({ tx: 50 + i * 2, ty: 14 + i % 2, w: ['kedr', 'mp133', 'ak74'][i % 3] }, 'raid'); Object.assign(e, { wg: 2, state: 'search', last: { x: 84 * T, y: 15 * T }, wait: 0 }); S.enemies.push(e); } } }; return; }
  // прыжок
  const p = S.player; S.heal = S.search = null; closePanel(); m1(o); p.reload = 0; Q.fuse = null; Q.out = { t: 0, y: p.y }; S.bullets = []; for (let i = 0; i < WAG.length; i++) freeWagon(i); S.m.block.fill('low');
  for (const e of S.enemies) e.away = true; radioCut(); SFX.noise(0.3, 900, 0.2);
}
const m1 = o => S.m.objs.splice(S.m.objs.indexOf(o), 1);
// герой катится по насыпи, камера догоняет паровоз, взрыв, конец
function trainJump(dt) {
  const Q = S.train, O = Q.out, p = S.player, was = O.t; O.t += dt; p.hp = Math.max(p.hp, 1); p.bleed = false; p.moving = false;
  const k = Math.min(1, O.t / .7); p.y = O.y + (22 * T - O.y) * k; O.z = Math.sin(k * Math.PI) * 16; p.aim = O.t < .7 ? O.t * 9 : -0.4;
  Q.V = TR_V * Math.max(0, 1 - O.t / .8); let v = TR_V - Q.V; if (Q.boom) v *= Math.max(0, 1 - (O.t - Q.boom) / 1.6);
  for (let i = 0; i < Q.wag.length; i++) if (!(Q.gone && i < 2)) moveWagon(i, v * dt); Q.away += v * dt;
  if (was < .7 && O.t >= .7) { SFX.noise(0.15, 300, 0.4); S.shake = 4; for (let i = 0; i < 14; i++) S.parts.push({ k: 'puff', c: '#6a6456', a: 0.4, x: p.x + Math.random() * 30 - 15, y: p.y, z: 3, dx: 0, dy: 0, up: 9, t: 0.8, T: 0.8, r: 2 }); }
  const lx = TR_LOCO * T + Q.away, bang = [2.4, 2.6, 2.8, 3, 3.3, 3.5, 3.8, 4.1, 4.6, 5.1];
  bang.forEach((t, i) => { if (was < t && O.t >= t) { Q.boom = Q.boom || O.t; chaseBang(lx + [30, 150, 260, -40, 200, 90, 300, 20, 170, 240][i], 18 * T - [6, 44, 10, 4, 60, 30, 50, 40, 8, 40][i]); S.flash = 0; if (!i) for (const k of [30, 150, 270]) S.lights.push({ x: lx + k, y: 17 * T, r: 170, c: '255,150,60', poly: ring(170), fire: true }); } });
  for (const l of S.lights) if (l.fire) { l.x += v * dt; l.r = 150 + Math.random() * 25; }
  if (Q.boom && Math.random() < dt * 60) S.parts.push({ k: 'puff', c: Math.random() < .5 ? '#1c1d1f' : '#3a3835', a: 0.5, x: lx + Math.random() * 300, y: 18 * T, z: 20 + Math.random() * 30, dx: 0, dy: 0, up: 34, t: 1.3, T: 1.3, r: 4 });
  if (O.t > 6 && !O.done) { O.done = true; trainDone(); }
}
// враг в ещё не открытом вагоне не бежит на шум через весь поезд
// и не замечает героя издалека через открытые двери, пока тот не подошёл или не попал в него
const trainIdle = e => !!S.train && !e.dead && e.wg > S.train.far && e.hp >= (e.max || e.hp) && dist(e, S.player) > 100;
const trainDeaf = e => !!S.train && !e.boss && e.wg > S.train.far || !!S.train && e.boss && S.train.far < 4;
// обратный отсчёт в большом окошке эвакуации: [заголовок, секунды, доля, подпись]
function trainClock() {
  const Q = S.train; if (!Q || S.player.dead) return null;
  if (Q.fuse != null) return ['ВЗРЫВ ЧЕРЕЗ', Q.fuse, Q.fuse / TR_FUSE, 'Беги к орудийной платформе и прыгай'];
  if (Q.cut > 0 && S.player.x < 48 * T) return ['ХВОСТ ОТЦЕПЛЯЮТ', Q.cut, Q.cut / TR_CUT, 'Беги вперёд, в следующий вагон'];
  return null;
}
function trainText() {
  const Q = S.train; if (Q.out) return 'Бронепоезд уходит без тебя';
  if (Q.fuse != null) return 'Прыгай с орудийной платформы, пока не рвануло';
  if (Q.bossDown) return 'Машинист мёртв\n• Заложи шашку под тендер паровоза';
  return `Доберись до паровоза\n• Вагон ${wagOf(S.player.x) + 1} из ${WAG.length}: ${WAG[wagOf(S.player.x)].n.toLowerCase()}` + (Q.far >= 4 ? '\n• Убей Машиниста' : '');
}
function trainMarks(sx, sy) {
  const Q = S.train; if (Q.out || S.player.dead) return; const o = Q.fuse != null ? Q.jump : Q.bomb;
  if (o) arrowTo(o.x, o.y, sx, sy, Q.fuse != null ? '#ff5a4a' : '#e3b341'); else if (Q.far < 4) { const w = WAG[wagOf(S.player.x)]; arrowTo((w.x + w.w + 1) * T, 15 * T, sx, sy, '#e3b341'); }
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
  for (const w of Q.wag) { // под вагоном темно, сверху палуба
    const x = w.x * T + w.off - sx, y = TR_Y * T, n = (w.w + w.link) * T; if (x + n < 0 || x > VW) continue;
    P(ctx, 'rgba(0,0,0,.6)', x, y + 5 * T - sy, w.w * T, 33); ctx.drawImage(S.ground, w.x * T * 2, y * 2, n * 2, 6 * T * 2, x, y - sy, n, 6 * T);
  }
}
function trainDraw(L, sx, sy) {
  const Q = S.train, y0 = TR_Y * T, img = (i, x, y, w = i.width / 2) => ctx.drawImage(hdSprite(i, DN), half(x - sx), half(y - sy), half(w), half(i.height / 2));
  for (let i = 0; i < Q.wag.length; i++) {
    const w = Q.wag[i], x = w.x * T + w.off, n = (w.w + w.link) * T; if (x + n < sx - 20 || x > sx + VW + 20) continue;
    L.push([y0 + 6 * T + 1, () => {
      const y = y0 + 6 * T;
      if (w.wall === 'trn') { img(OBJ.tr_under, x - 10, y - 1); return; }
      const u = w.open ? OBJ.w_flat : OBJ.tr_boxunder; if (u) for (const k of [0, 7]) img(u, x + k * T, y + 23 - u.height / 2);
      if (w.open) trainBoard(x - sx, y - sy - 4, w.w * T, 11); else trainBoard(x - sx, y - sy, w.w * T, 11);
    }]);
    if (w.open) L.push([y0 + 8, () => trainBoard(x - sx, y0 - sy - 2, w.w * T, 8)]);
    if (w.art) for (const [cx, cy, t] of w.art) L.push([cy * T + T, () => { const h = t.height / 2; ctx.drawImage(hdSprite(t, DN), half(cx * T + w.off - sx), cy * T + T - h - sy, T, h); }]);
  }
  const lx = TR_LOCO * T + Q.away, i = OBJ.tr_loco; if (lx < sx + VW + 20) L.push([y0 + 6 * T + 2, () => { P(ctx, 'rgba(0,0,0,.5)', lx - sx + 14, 18 * T - sy, 322, 20); if (Q.boom) ctx.filter = 'brightness(.35) saturate(.5)'; img(i, lx, TR_RAIL * T + 14 - i.height / 2); ctx.filter = 'none'; if (Q.boom) for (let k = 0; k < 40; k++) P(ctx, ['#ffdf6a', '#ff9a3a', '#e8552a'][Math.random() * 3 | 0], lx - sx + 20 + Math.random() * 300 | 0, 18 * T - sy - 52 - Math.random() ** 2 * 40 | 0, 2, 3); }]);
}
// низкий борт платформы
function trainBoard(x, y, w, h) {
  const t = WTEX.wood_side; if (t) for (let i = 0; i < w; i += 96) ctx.drawImage(t, 0, 20, Math.min(96, w - i) * 2, h * 2, x + i, y, Math.min(96, w - i), h); else P(ctx, '#4a3a28', x, y, w, h);
  P(ctx, 'rgba(255,235,200,.16)', x, y, w, 1); P(ctx, '#0f1013', x, y - 1, w, 1); P(ctx, '#0f1013', x, y + h - 1, w, 1); for (let i = 0; i <= w; i += 32) { P(ctx, '#3b3f42', Math.min(x + i, x + w - 3), y - 1, 3, h); }
}

// ---------- Старт и конец ----------
function trainStart() {
  if (!specialOn('train')) return;
  const snap = JSON.stringify(SAVE); SAVE.raids++; SAVE.hp = Math.max(1, Math.round(SAVE.hp)); hideScreen(); startScene('raid', { loc: 'train', snap });
}
const trainFail = reason => missionFail(S.train.snap, 'ПОЕЗД УШЁЛ', reason, 'Живой… Я уж думал, увезли. У водокачки он опять сбавит ход. Отдышись, и попробуем ещё раз.', 'traingo');
function trainDone() {
  qState('ded').prog = 1; radioQ.length = 0; const report = raidReport(true, 'прыжок').replace('ЭВАКУАЦИЯ', 'БРОНЕПОЕЗД ВЗОРВАН').replace('</h1>', '</h1><div class="storyend"><b>Конец ветки</b><p>Поговори с Дедом на базе: он ждёт с наградой.</p></div>');
  SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.extract); SAVE.hp = Math.max(1, Math.round(S.player.hp)); logRun('win'); bankCash(); arriveBase();
  questComic(() => showScreen(report));
}
const trainHTML = () => `<div class="loc sel story"><b>Бронепоезд</b>${dangerHTML(3)}<p>${WAG.length} вагонов на ходу, в голове Машинист. Пробейся к паровозу, заложи шашку и прыгай, пока не рвануло.</p><p class="dim">Назад дороги нет: выйти можно только прыжком в конце. Возьми патронов на долгий бой в тесноте, пригодится фонарь.</p></div>`;
// проверка без прохождения: адрес игры с ?test=train. Настоящее сохранение не меняется
function trainTest() {
  writeSave = () => {}; SAVE = JSON.parse(JSON.stringify(SAVE)); SAVE.prologue = true; const d = qState('ded'); for (const q of QUESTS.ded) if (q.id === 'tracks') break; else d.done[q.id] = 1; Object.assign(d, { active: true, cur: 'tracks', prog: 0 });
  if (!SAVE.weapon) SAVE.weapon = { id: 'ak74', mag: 30, mods: {} }; if (!SAVE.armor) SAVE.armor = { id: 'vest1', dur: ITEMS.vest1.dur }; if (!SAVE.helmet) SAVE.helmet = { id: 'helm1', dur: ITEMS.helm1.dur };
  const am = WEAPONS[SAVE.weapon.id].ammo; if (invCount(SAVE.backpack, am) < 90) invAdd(SAVE.backpack, am, 120, bagSlots()); if (!invCount(SAVE.backpack, 'medkit')) invAdd(SAVE.backpack, 'medkit', 2, bagSlots()); SAVE.hp = maxHP(); SAVE.hand = 'weapon'; trainStart();
}
