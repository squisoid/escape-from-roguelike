// Плен: задание Киры между «Жетонами» и «Тонкой работой». Герой просыпается в камере без единой вещи.
// Выбраться тихо, забрать у старшего и у связиста два ключа, вернуть своё снаряжение и уйти через двор.
// Охрана в покое ходит по маршрутам и видит только то, что в её луче (capFoe); подняли тревогу — дальше обычный ИИ бандитов.
// Снаряжение на время миссии лежит в SAVE.capGear: закрыли игру посреди побега — capBack вернёт его на базе.
// Провал — погиб; сохранение возвращается, как было до выхода (S.cap.snap).

QUESTS.kira.splice(QUESTS.kira.findIndex(q => q.id === 'tags') + 1, 0, { id: 'captive', name: 'Плен', reward: { money: 5000, items: [['medkit', 2], ['a545', 60]] }, goal: { type: 'captive', loc: 'captive' },
  text: 'На частоте колонны отозвался человек. Говорит, видел Грома живым и расскажет, где. Просит прийти одному, к старому отделению милиции у трассы. Мне это не нравится, но другой ниточки нет. Сходишь?',
  give: 'Оставь рацию включённой. Замолчишь надолго, начну волноваться.',
  done: 'Живой… Прости, это я тебя туда послала. Он говорил под дулом, теперь я это слышу. Одно не пойму: откуда бандиты знают частоту нашей колонны?' });
SPECIAL.captive = { g: 'kira', name: 'Встреча', at: 'left:48%;top:42%' };
MUSIC.TRACKS.captive = 'm-captive';
OBJ.cap_dot = cnv(1, 1); // невидимая точка: к ней привязана подсказка [E]

// ---------- Карта ----------
const CAP_W = 64, CAP_H = 46, CAP_LOCK = [11, 12], CAP_STORE = [43, 12], CAP_OUT = [30, 42];
// маршруты охраны: точки в клетках, у каждой охранник стоит и смотрит в сторону look. Одна точка — пост
const CAP_FOES = [
  { w: 'pm', way: [[10, 14, 'd'], [24, 14, 'l']] },
  { w: 'pm', way: [[47, 14, 'l'], [34, 14, 'd'], [41, 22, 'l'], [40, 29, 'd'], [46, 24, 'r']] },
  { w: 'kedr', way: [[31, 9, 'u']], key: true },
  { w: 'pm', way: [[12, 20, 'l'], [19, 20, 'd']] },
  { w: 'toz', way: [[14, 27, 'd']] },
  // кухня: двое смотрят друг на друга, снимать, когда один отойдёт
  { w: 'pm', way: [[28, 27, 'r']] },
  { w: 'kedr', way: [[33, 27, 'l'], [33, 20, 'u'], [26, 21, 'd']] },
  { w: 'ak74', way: [[54, 34, 'd'], [40, 38, 'l'], [54, 38, 'r']] },
  { w: 'kedr', way: [[12, 37, 'r'], [26, 37, 'd']] },
  // казарма: связист у рации, у него второй ключ, и двое дремлют у коек
  { w: 'pm', way: [[17, 29, 'd']], radio: true },
  { w: 'pm', way: [[12, 19, 'd']], nap: true },
  { w: 'toz', way: [[12, 23, 'd']], nap: true },
  { w: 'pm', way: [[47, 28, 'l']] },
  { w: 'mp133', way: [[30, 40, 'u'], [33, 37, 'r']] },
];
function buildCaptive() {
  const m = newMap(CAP_W, CAP_H, '"'), r = R(4242), W = 'wall', put = (spr, x, y, n = 1) => { const o = obj(m, 'decor', x, y, { spr }); if (n > 1) { o.x = x * T + n * T / 2; blocks(m, x, y, n, 1, 'o'); } return o; };
  const lamp = (x, y, rr = 74, c = '255,220,160') => m.lights.push({ x: x * T, y: y * T, r: rr, c, gy: y * T + 4 });
  Object.assign(m, { name: 'Старое отделение', tod: 'ночь', ambient: 0.56, rain: true, seed: 4242, danger: 1 });
  for (let i = 0; i < 40; i++) fill(m, r() * CAP_W | 0, r() * CAP_H | 0, 2 + r() * 5 | 0, 1 + r() * 3 | 0, ',');
  fill(m, 8, 34, 48, 7, '.'); road(m, 27, 41, 8, 5, 'v');
  box(m, 8, 6, 43, 27, 'brick'); fill(m, 9, 7, 41, 25, '_');
  // камеры с решётками, кабинет старшего, склад
  for (const x of [14, 20, 26, 37]) blocks(m, x, 7, 1, 5, W); blocks(m, 9, 12, 17, 1, 'fence'); blocks(m, 26, 12, 24, 1, W);
  gap(m, 17, 12); gap(m, 23, 12); gap(m, 31, 12, 2); blocks(m, ...CAP_STORE, 1, 1, 'door');
  // коридор и три комнаты к югу от него; посередине коридор заложен, из камер к кабинету дорога через казарму и кухню
  blocks(m, 26, 13, 1, 3, W);
  blocks(m, 9, 16, 41, 1, W); gap(m, 18, 16, 2); gap(m, 29, 16, 2); gap(m, 40, 16, 2);
  blocks(m, 22, 17, 1, 15, W); gap(m, 22, 28, 1, 2); blocks(m, 36, 17, 1, 15, W); gap(m, 36, 20, 1, 2); gap(m, 42, 32, 3);
  // забор и ворота
  blocks(m, 3, 2, 58, 1, 'fence'); blocks(m, 3, 42, 58, 1, 'fence'); blocks(m, 3, 2, 1, 41, 'fence'); blocks(m, 60, 2, 1, 41, 'fence'); gap(m, 29, 42, 4, 1, '.');
  // обстановка
  put('b_bunk', 9, 7, 2); put('b_bunk', 15, 7, 2); put('b_bunk', 21, 7, 2); put('s_bench', 24, 10, 2);
  put('b_desk', 30, 7, 2); cont(m, 'cabinet', 28, 7); m.block[7 * CAP_W + 28] = 'o'; put('b_map', 34, 7); put('b_rack', 48, 7); put('b_shelf', 39, 7, 2); put('b_crates', 45, 9, 2); cont(m, 'crate', 39, 10, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }, { id: 'grenade', n: 2 }]); m.block[10 * CAP_W + 39] = 'o';
  put('b_table', 11, 25, 3); put('b_bunk', 9, 18, 2); put('b_bunk', 9, 22, 2); put('b_tv', 14, 30, 2); put('b_stove', 20, 30); cont(m, 'medbag', 20, 17, [{ id: 'bandage', n: 2 }, { id: 'medkit', n: 1 }]);
  put('b_kitchen', 24, 17, 3); put('b_table', 30, 24, 3); put('b_fridge', 34, 17); put('d_pallets', 26, 24); put('d_pallets', 34, 30); put('b_barrel0', 24, 25); obj(m, 'barrel', 33, 30, { v: 1 }); // красная взрывается, как везде
  put('b_crates', 45, 18, 2); put('d_pallets', 39, 25); put('b_shelf', 47, 30, 2); put('b_junk', 45, 27, 2); put('d_tires', 38, 30);
  put('d_sedan', 18, 39, 3); put('d_pallets', 36, 36); put('d_sandbags', 46, 36, 2); put('d_barrel', 10, 40); put('d_sandbags', 34, 39, 2); put('d_dumpster', 50, 40, 2); put('d_pallets', 22, 35);
  for (const o of m.objs) if (!OBJ[o.spr]) o.spr = 'd_pallets';
  for (const [x, y] of [[12, 14], [23, 14], [33, 14], [45, 14], [31, 9], [44, 9], [15, 22], [29, 21], [29, 28], [43, 22], [43, 29]]) lamp(x, y);
  lamp(11.5, 9.5, 34, '150,170,210');
  for (const x of [8, 30, 56]) obj(m, 'lamp', x, 36, { light: { r: 90, c: '255,220,150' } });
  const spot = (act, [x, y], dy = 0) => obj(m, 'decor', x, y, { spr: 'cap_dot', solid: false, interact: 'cap', act, y: y * T + 14 + dy });
  spot('bar', [10, 8], 4); spot('lock', CAP_LOCK, -6); spot('store', CAP_STORE, 4);
  const g = obj(m, 'decor', 41, 7, { spr: 'cabinet', interact: 'cap', act: 'gear', solid: false }); blocks(m, 41, 7, 1, 1, 'o'); g.spr = OBJ.cabinet ? 'cabinet' : 'b_safe';
  for (let i = 0; i < 90; i++) { const x = r() * CAP_W | 0, y = r() * CAP_H | 0; if ((x < 3 || x > 60 || y < 2 || y > 43) && (x < 25 || x > 36) && !solidAt(m, x, y)) obj(m, 'tree', x, y, { v: r() * 5 | 0 }); }
  for (const f of CAP_FOES) enemy(m, f.way[0][0], f.way[0][1], { w: f.w });
  m.start = { x: 12 * T, y: 10 * T };
  return m;
}

// ---------- Снаряжение ----------
const CAP_KEEP = ['weapon', 'sling', 'pistol', 'armor', 'helmet', 'pack', 'backpack'];
function capTake() { const G = SAVE.capGear = {}; for (const k of CAP_KEEP) { G[k] = SAVE[k]; SAVE[k] = k === 'backpack' ? [] : null; } G.hand = SAVE.hand; SAVE.hand = 'pistol'; }
// вернуть своё; что герой подобрал по дороге, остаётся при нём, пока хватает места
function capBack() {
  const G = SAVE.capGear; if (!G) return; const found = SAVE.backpack; delete SAVE.capGear;
  for (const k of ['weapon', 'sling', 'pistol', 'armor', 'helmet', 'pack']) if (SAVE[k]) found.push(Object.assign({ n: 1 }, SAVE[k]));
  for (const k of CAP_KEEP) SAVE[k] = G[k]; SAVE.hand = G.hand;
  for (const it of found) invAdd(SAVE.backpack, it.id, it.n, bagSlots(), ex(it));
}

// ---------- Начало ----------
const CAP_DIR = { u: -Math.PI / 2, d: Math.PI / 2, l: Math.PI, r: 0 };
function capSetup(snap) {
  S.cap = { snap, bar: false, key: false, gear: false, siren: 0 }; S.timer = S.timer0 = 15 * 60; syncHand();
  S.enemies.forEach((e, i) => { const f = CAP_FOES[i]; if (!f) return; Object.assign(e, { way: f.way, wi: 0, wait: 1 + Math.random() * 2, seeT: 0, aim: CAP_DIR[f.way[0][2]], armor: null, helmet: null, key: f.key, radio: f.radio, nap: f.nap, bname: f.key ? 'Старший' : f.radio ? 'Связист' : e.bname }); });
  log('Ты в камере, и у тебя забрали всё.', 'red');
  S.cap.say = 4;
}
function capShout(x, y) { for (const e of S.enemies) if (!e.dead && !e.nap && e.state === 'idle' && Math.hypot(e.x - x, e.y - y) < 150) { e.state = 'search'; e.last = { x, y }; e.path = null; e.wait = 0; } }

// ---------- Охрана ----------
const CAP_SEE = 125, CAP_HALF = .62; // длина и половина угла луча
// охранник в покое: ходит по маршруту и замечает героя не сразу. true — обычный ИИ не нужен
function capFoe(e, dt) {
  const C = S.cap, p = S.player, m = S.m, shut = capHid(p); if (shut && !C.gear && e.way && e.state !== 'idle') { e.state = 'idle'; e.path = null; } // пленный за решёткой: шум и беготня никого не волнуют
  if (e.state !== 'idle') e.nap = false; if (e.state !== 'idle' || C.gear && C.siren > 0 || !e.way) { e.seeT = 0; return false; }
  if (e.nap) { // дремлет: будят бег рядом и камешек, просыпается сонный
    e.moving = false; e.seeT = 0; if (!p.dead && !shut && p.sprint && p.moving && dist(e, p) < 60) { e.nap = false; e.wait = 3; e.aim = Math.atan2(p.y - e.y, p.x - e.x); bark(e, null, 'А? Кто тут?'); } return true; }
  const d = dist(e, p), toP = Math.atan2(p.y - e.y, p.x - e.x), a = Math.abs(Math.atan2(Math.sin(toP - e.aim), Math.cos(toP - e.aim)));
  const sees = !p.dead && d < CAP_SEE && a < CAP_HALF && los(m, e.x, e.y - 2, p.x, p.y - 2) && !shut;
  if (!shut && p.sprint && p.moving && d < 80 && los(m, e.x, e.y - 2, p.x, p.y - 2)) { e.state = 'search'; e.last = { x: p.x, y: p.y }; e.path = null; e.wait = 0; bark(e, null, 'Кто там?'); return false; } // бег за спиной слышно
  for (const c of S.conts) if (c.type === 'body' && !c.capSeen && dist(c, e) < 95 && Math.abs(Math.atan2(Math.sin(Math.atan2(c.y - e.y, c.x - e.x) - e.aim), Math.cos(Math.atan2(c.y - e.y, c.x - e.x) - e.aim))) < CAP_HALF && los(m, e.x, e.y - 2, c.x, c.y - 2)) { c.capSeen = true; bark(e, null, 'Эй, вставай… Тревога!'); capShout(c.x, c.y); return false; }
  e.seeT = clamp(e.seeT + (sees ? dt / (.55 + d / CAP_SEE * 1.1) : -dt * .5), 0, 1);
  if (e.seeT >= 1) { e.seeT = 0; e.state = 'combat'; e.react = FOE.react + .3; e.last = { x: p.x, y: p.y }; e.lost = 0; bark(e, null, 'Пленный сбежал!'); capShout(p.x, p.y); return false; }
  if (sees) { turnTo(e, toP, dt, 3); if (e.seeT > .3) bark(e, null, 'Кто здесь?'); return true; }
  if (e.seeT > .25) return true; // всматривается
  if (e.lure) { // пошёл на стук камешка: дошёл, постоял, вернулся на пост
    const q = e.lure; q.t -= dt; if (!q.on) { if (goTo(e, q.x, q.y, 38, dt) || q.t < 0) { q.on = true; q.t = 2.6; q.a = e.aim; e.moving = false; } else if (e.walkA != null) turnTo(e, e.walkA, dt, 6); } else { turnTo(e, q.a + Math.sin(S.t * 1.6) * .5, dt, 3); if (q.t <= 0) { e.lure = null; e.path = null; e.wait = 0; } }
    if (e.moving) e.anim += dt * 8; return true; }
  const w = e.way[e.wi];
  if (e.wait > 0) { e.wait -= dt; turnTo(e, CAP_DIR[w[2]] + Math.sin(S.t * .9 + e.wi) * .45, dt, 3); if (e.wait <= 0) { if (e.way.length > 1) e.wi = (e.wi + 1) % e.way.length; else e.wait = 3; } }
  else { if (goTo(e, w[0] * T + 8, w[1] * T + 12, 30, dt)) e.wait = 2 + Math.random() * 2; if (e.walkA != null) turnTo(e, e.walkA, dt, 6); }
  if (e.moving) e.anim += dt * 8;
  return true;
}
// в запертой камере пленный на месте: это никого не беспокоит
const capHid = p => S.m.block[CAP_LOCK[1] * CAP_W + CAP_LOCK[0]] && p.x < 14 * T && p.y < 12 * T;
// камешек вместо гранаты: охрана рядом идёт на стук. Бросать, чтобы развести пару или отвернуть пост
const CAP_STONE = 120; // как далеко слышно
function capStone() {
  const C = S.cap, p = S.player; if (p.dead || S.search || C.stone || (C.stoneT || 0) > S.t) return; if (capHid(p)) { log('Сначала выберись из камеры'); return; }
  lob(p, mouse.x + S.cx, mouse.y + S.cy + 8); C.stone = S.nades.pop(); C.stoneT = S.t + 1.5; SFX.click();
}
function capStoneStep(dt) {
  const C = S.cap, n = C.stone; if (!n) return; nadeStep(n, dt); if (n.z > 0 || n.vz > 0) return; C.stone = null; SFX.tone(1500, .04, .09, 'square', 900); SFX.noise(.05, 1800, .12); C.ring = { x: n.x, y: n.y, t: .7 };
  for (const e of S.enemies) if (!e.dead && e.state === 'idle' && e.way && Math.hypot(e.x - n.x, e.y - n.y) < CAP_STONE) { if (e.nap) { if (Math.hypot(e.x - n.x, e.y - n.y) < 30) { e.nap = false; e.wait = 2; } continue; } e.lure = { x: n.x, y: n.y, t: 7 }; e.path = null; bark(e, null, pick(['Что там?', 'Крысы, что ли…', 'Слышал?'])); }
}
// связист: услышал стрельбу или крик — вызывает подмогу, пока его не остановят
const CAP_CALL = 12;
function capRadio(dt) {
  const C = S.cap, e = S.enemies.find(q => q.radio), on = e && !e.dead && !C.called && !C.gear && S.enemies.some(q => !q.dead && q.state === 'combat'); if (e && e.dead) { C.call = 0; return; }
  if (on && !C.call) { C.call = CAP_CALL; log('Связист вызывает подмогу! Останови его', 'red'); } if (!(C.call > 0) || C.gear) return;
  if ((C.call -= dt) <= 0) { C.called = true; C.call = 0; log('Подмога приехала', 'red'); capMen(2); }
}
function capMen(k) { for (let i = 0, n = moreFoes(k); i < n; i++) { const e = mkEnemy({ tx: 28 + i % 5, ty: 40 - (i / 5 | 0), w: ['ak74', 'kedr', 'mp133'][i % 3] }, 'raid'); Object.assign(e, { state: 'search', last: { x: S.cap.gear ? 43 * T : S.player.x, y: S.cap.gear ? 34 * T : S.player.y }, wait: 0 }); S.enemies.push(e); } }
// кого можно вырубить: стоит спиной и ничего не подозревает
function capVictim() {
  if (!S.cap || !S.cap.bar || S.player.dead) return null; const p = S.player;
  return S.enemies.find(e => { if (e.dead || e.state !== 'idle' || dist(e, p) > 21) return false; if (e.nap) return shotClear(S.m, e.x, e.y - 2, p.x, p.y - 2); const a = Math.atan2(p.y - e.y, p.x - e.x) - e.aim; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.25 && shotClear(S.m, e.x, e.y - 2, p.x, p.y - 2); }) || null;
}
function capHit(e) { SFX.noise(0.12, 260, 0.35); S.shake = 2.5; killEnemy(e); if (e.key || e.radio) capKey(); }
const capHas = k => S.enemies.some(e => e[k] && e.dead); // k: 'key' — ключ старшего, 'radio' — ключ связиста
function capKey() { const C = S.cap, n = capHas('key') + capHas('radio'); if (n === (C.keys || 0)) return; C.keys = n; C.key = n > 1; SFX.pick(); log(C.key ? 'Оба ключа у тебя. Вещи за железной дверью в конце коридора' : capHas('key') ? 'Один ключ есть. Второй у связиста в казарме' : 'Один ключ есть. Второй у старшего в кабинете', 'acc'); }

// ---------- Дела ----------
const CAP_ACT = {
  bar: { t: '[E] Выломать прут из койки', w: 'Гну прут…', d: 2.5 },
  lock: { t: '[E] Поддеть замок прутом', w: 'Ломаю замок…', d: 3 },
  store: { t: '[E] Открыть склад', w: 'Открываю…', d: 1 },
  gear: { t: '[E] Забрать свои вещи', w: 'Собираюсь…', d: 2 },
};
function capPrompt(o) {
  const C = S.cap; if (o.act === 'lock' && !C.bar) return 'Заперто. Нужно чем-то поддеть'; if (o.act === 'store' && !C.key) return 'Заперто на два замка. Ключи у старшего и у связиста';
  return CAP_ACT[o.act].t;
}
function capUse(o) {
  const C = S.cap, A = CAP_ACT[o.act]; if (o.act === 'lock' && !C.bar || o.act === 'store' && !C.key) { log(capPrompt(o)); return; }
  S.search = { t: 0, dur: A.d, label: A.w, done: () => {
    S.m.objs.splice(S.m.objs.indexOf(o), 1); if (o.act === 'gear') { const g = obj(S.m, 'decor', o.tx, o.ty, { spr: o.spr, solid: false }); g.x = o.x; g.y = o.y; }
    if (o.act === 'bar') { C.bar = true; SFX.pick(); log('Прут у тебя. Подойди со спины и жми [E], чтобы вырубить. [X] бросает камешек: охрана пойдёт на стук', 'acc'); }
    if (o.act === 'lock') { capDoor(CAP_LOCK); SFX.noise(0.1, 700, 0.2); log('Замок сломан. Иди шагом: бег услышат. Лучи показывают, куда смотрит охрана', 'acc'); }
    if (o.act === 'store') { capDoor(CAP_STORE); SFX.pick(); }
    if (o.act === 'gear') capGear();
  } };
}
function capDoor([x, y]) { S.m.block[y * CAP_W + x] = 0; S.reach = null; for (const l of S.lights) l.poly = lightPoly(l); }
function capGear() {
  const C = S.cap; C.gear = true; capBack(); syncHand(); SFX.reload(); radioCut();
  log('Кира: «Сокол! Ты где пропадал? Я тут чуть с ума не сошла… Так. Потом. Уходи через южные ворота, быстро!»', 'radio'); C.alarmT = capHas('radio') && !C.called ? 16 : 7; // связист молчит — хватятся позже
  C.out = { x: 31 * T, y: 42 * T + 10 };
}
function updateCaptive(dt) {
  const C = S.cap, p = S.player; if (p.dead) return; if (C.siren && !C.done) SFX.siren(.22);
  if (C.say > 0 && (C.say -= dt) <= 0) log('Койка старая, прут в изголовье болтается', 'acc');
  if (!C.key) capKey(); capStoneStep(dt); capRadio(dt); if (C.ring && (C.ring.t -= dt) <= 0) C.ring = null;
  if (C.alarmT > 0 && (C.alarmT -= dt) <= 0) {
    C.siren = 1; log('Камеру нашли пустой! Прорывайся к воротам', 'red');
    for (const e of S.enemies) if (!e.dead && e.state === 'idle') { e.state = 'search'; e.last = { x: p.x, y: p.y }; e.wait = 0; e.path = null; }
    capMen(3);
  }
  if (C.siren) C.siren += dt;
  if (C.gear && !C.done && p.y > 42 * T + 2 && p.x > 28.5 * T && p.x < 33.5 * T) { C.done = true; capDone(); }
}
const capRoof = (x, y) => !!S.cap && x > 8 * T && x < 51 * T && y > 5 * T && y < 32 * T; // под крышей сухо
function capText() {
  const C = S.cap; if (C.gear) return 'Уходи через южные ворота';
  if (C.key) return 'Забери свои вещи со склада'; if (!C.bar) return 'Выберись из камеры\n• Найди, чем поддеть замок';
  if (S.m.block[CAP_LOCK[1] * CAP_W + CAP_LOCK[0]]) return 'Выберись из камеры\n• Сломай замок'; return 'Верни свои вещи\n• Тихо сними: ' + [!capHas('key') && 'старшего в кабинете', !capHas('radio') && 'связиста в казарме'].filter(Boolean).join(' и ') + ', у них ключи\n• [E] со спины, [X] камешек, не бегай рядом';
}
// решётка камер (листы Gemini, tools/cut_train.py): секция на четыре клетки режется по клеткам. x, y — левый нижний угол клетки на экране
for (const k of ['cap_bars', 'cap_door', 'cap_open']) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
function capBars(x, y, door, tx = 0) {
  const i = door ? OBJ.cap_door : OBJ.cap_bars; P(ctx, 'rgba(0,0,0,.35)', x, y - 1, 16, 3); if (i.width < 9) return;
  if (door) ctx.drawImage(i, x - 1, y - 35.5, 18, 35.5); else ctx.drawImage(i, tx % 4 * 32, 0, 32, 70, x, y - 35, 16, 35);
}
function capDraw(L, sx, sy) { const y = CAP_LOCK[1] * T + T, i = OBJ.cap_open; for (const tx of [CAP_LOCK[0], 17, 23]) if (i.width > 9 && !S.m.block[CAP_LOCK[1] * CAP_W + tx]) L.push([y, () => ctx.drawImage(i, tx * T - sx - 1, y - sy - 36.5, 18, 39)]); }
function capMarks(sx, sy) {
  const C = S.cap, p = S.player; if (p.dead) return;
  if (C.ring) { ctx.strokeStyle = `rgba(255,240,190,${C.ring.t})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(C.ring.x - sx, C.ring.y - sy, (1 - C.ring.t / .7) * 46 + 4, (1 - C.ring.t / .7) * 34 + 3, 0, 0, 7); ctx.stroke(); }
  if (C.stone) { P(ctx, 'rgba(0,0,0,.4)', C.stone.x - sx - 1, C.stone.y - sy, 3, 1); P(ctx, '#0f1013', C.stone.x - sx - 2, C.stone.y - C.stone.z - sy - 2, 4, 4); P(ctx, '#a8a294', C.stone.x - sx - 1, C.stone.y - C.stone.z - sy - 1, 2, 2); }
  for (const e of S.enemies) {
    if (!e.dead && e.nap && e.state === 'idle' && seen(e)) { ctx.fillStyle = '#cfe0ea'; ctx.font = '6px "Press Start 2P", monospace'; ctx.textAlign = 'left'; for (let i = 0; i < 3; i++) { const k = (S.t * .5 + i / 3) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * .9; ctx.fillText('z', e.x - sx + 5 + k * 7 + Math.sin(k * 6) * 2, e.y - sy - 20 - k * 16); } ctx.globalAlpha = 1; continue; }
    if (e.dead || e.state !== 'idle' || !e.way || dist(e, p) > 240) continue; e.cone = clamp((e.cone || 0) + (seen(e) ? .12 : -.2), 0, 1); if (!e.cone) continue; // зона обзора видна только вместе с самим охранником
    const q = e.seeT, x = e.x - sx, y = e.y - 4 - sy;
    ctx.beginPath(); ctx.moveTo(x, y); for (let i = 0; i <= 40; i++) { const a = e.aim + (i / 20 - 1) * CAP_HALF, c = Math.cos(a), s = Math.sin(a), d = sightDist(S.m, e.x, e.y - 2, c, s, CAP_SEE); ctx.lineTo(x + c * d, y + s * d); }
    ctx.closePath(); const g = ctx.createRadialGradient(x, y, 4, x, y, CAP_SEE), col = q > .05 ? '255,90,60' : '255,225,130'; g.addColorStop(0, `rgba(${col},${.3 + q * .25})`); g.addColorStop(1, `rgba(${col},.05)`); ctx.fillStyle = g; ctx.globalAlpha = e.cone; ctx.fill(); ctx.globalAlpha = 1;
    if (q > .05) { P(ctx, '#0f1013', x - 9, y - 26, 18, 4); P(ctx, q > .6 ? '#ff5a4a' : '#e3b341', x - 8, y - 25, 16 * q, 2); }
  }
  const at = C.gear ? C.out : C.key ? { x: CAP_STORE[0] * T + 8, y: 12 * T } : C.bar && !S.m.block[CAP_LOCK[1] * CAP_W + CAP_LOCK[0]] ? (S.enemies.filter(e => (e.key || e.radio) && !e.dead).sort((a, b) => dist(a, p) - dist(b, p))[0] || null) : C.bar ? null : C.say > 0 ? null : { x: 10 * T + 8, y: 7 * T };
  const act = C.key && !C.gear && !S.m.block[CAP_STORE[1] * CAP_W + CAP_STORE[0]] ? { x: 41 * T + 8, y: 8 * T } : at; if (act) arrowTo(act.x, act.y, sx, sy, '#e3b341');
}

// ---------- Старт и конец ----------
// вступление: как герой попал в камеру. После провала (capgo) побег начинается сразу, без картинок
const CAP_COMIC = [
  { img: 'captive-1', text: 'Старое отделение милиции у трассы. Кире эта встреча не нравилась, тебе тоже. Но человек, который видел Грома живым, ждал у двери один, как и договаривались.' },
  { img: 'captive-2', text: 'Он вдруг поднял руки: за его спиной стоял бандит с пистолетом. Ты шагнул назад, но сзади уже скрипнула дверь. Засада. Мешок на голову, удар, темнота.' },
  { img: 'captive-3', text: 'Очнулся ты в камере. Оружие, броню и рацию унесли куда-то по коридору. Помощи ждать неоткуда, выбираться придётся самому.' },
];
function capStart() { if (!specialOn('captive')) return; closePanel(); for (const c of CAP_COMIC) new Image().src = `img/story/${c.img}.webp`; playComic(CAP_COMIC, capGo); }
function capGo() { if (!specialOn('captive')) return; const snap = JSON.stringify(SAVE); SAVE.raids++; SAVE.hp = Math.max(1, Math.round(SAVE.hp)); capTake(); hideScreen(); startScene('raid', { loc: 'captive', snap }); if (REPLAY) log('Повтор из альбома: добыча и опыт не сохранятся', 'acc'); }
const capFail = reason => missionFail(S.cap.snap, 'ПОБЕГ НЕ УДАЛСЯ', reason, 'Тихо, тихо. Это был дурной сон. Кира места себе не находит. Давай с начала, только осторожнее.', 'capgo');
function capDone() {
  qState('kira').prog = 1; radioQ.length = 0; const report = raidReport(true, 'ворота').replace('ЭВАКУАЦИЯ', 'ТЫ НА СВОБОДЕ').replace('</h1>', '</h1><div class="storyend"><b>Плен</b><p>Поговори с Кирой на базе.</p></div>');
  SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.extract); SAVE.hp = Math.max(1, Math.round(S.player.hp)); logRun('win'); bankCash(); arriveBase(); questComic(() => showScreen(report));
}
const captiveHTML = () => `<div class="loc sel story"><b>Встреча</b>${dangerHTML(2)}<p>Старое отделение милиции у трассы. Тебя ждёт человек, который видел Грома.</p><p class="dim">Прийти просили одному. Если что-то пойдёт не так, снаряжение вернётся таким, каким было.</p></div>`;
// проверка без прохождения: адрес игры с ?test=captive. Настоящее сохранение не меняется
function capTest() {
  writeSave = () => {}; SAVE = JSON.parse(JSON.stringify(SAVE)); SAVE.prologue = true; delete SAVE.capGear;
  for (const id of LINE) { const g = lineGiver(id); if (id === 'captive') break; qState(g).done[id] = 1; } const k = qState('kira'); delete k.done.captive; Object.assign(k, { active: true, cur: 'captive', prog: 0 });
  if (!SAVE.weapon) SAVE.weapon = { id: 'ak74', mag: 30, mods: {} }; if (!SAVE.armor) SAVE.armor = { id: 'vest2', dur: ITEMS.vest2.dur }; if (!SAVE.helmet) SAVE.helmet = { id: 'helm1', dur: ITEMS.helm1.dur };
  const am = WEAPONS[SAVE.weapon.id].ammo; if (invCount(SAVE.backpack, am) < 90) invAdd(SAVE.backpack, am, 120, bagSlots()); SAVE.hp = maxHP(); SAVE.hand = 'weapon'; capStart();
}
