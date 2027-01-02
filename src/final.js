// Финал: последнее задание Киры, карта прорыва к мосту, отряд (Кира, Шмель, Дед) в бою и заставка «игра пройдена».
// Путь: посёлок, промзона, автобаза (держать двор, пока Шмель заводит «Урал»), трасса (герой в кузове за пулемётом, finRide), заслон, длинный мост под миномётами (finMortar), наши.
// Задание появляется после «Грома». Погиб — всё возвращается, как было до выхода (S.final.snap); дошёл до автобазы — «Ещё раз» начинает от неё (finalCp).

QUESTS.kira.push({ id: 'final', name: 'Прорыв', reward: {}, goal: { type: 'final', loc: 'final' },
  call: [null, 'Сокол, это второй отряд. Слышали, как вы сняли Грома. Штаб списал нас так же, как вас. Стоим за рекой, у моста. На вашем берегу заслон, к вам не пробиться. Ждём до рассвета.'],
  text: 'Наши! Живые! До моста рукой подать, но всё забито людьми Грома. Один не пройдёшь, так что идём все: я, Шмель и Дед. Он уже чистит карабин и делает вид, что не волнуется.',
  give: 'Возьми побольше патронов и аптечек. Мы готовы, ждём только тебя.' });
// взято особое задание со своей картой: 'siege' (siege.js) или 'final'
const SPECIAL = { siege: { g: 'ded', name: 'Осада', at: 'left:27%;top:56%' }, final: { g: 'kira', name: 'Прорыв', at: 'left:88.5%;top:15%' } }; // g — кто даёт, at — где метка на карте района
const specialOn = t => { const g = SPECIAL[t] && SPECIAL[t].g, q = g && curQuest(g); return !!q && q.goal.type === t && qState(g).active && !questReady(g); };

// ---------- Кто где ----------
MUSIC.TRACKS.final = 'm-final';
LOOKS.guards.block = LOOKS.guards.grom; // остатки наёмников Грома
LOOKS.bosses.block = { cap: '#8a2420', hair: '#2a2018', skin: '#c4956c', top: '#4c4e52', camo: '#3a3c40', vest: '#1a1c20', vest2: '#a8261f', pants: '#3a3c40', boots: '#111' };
HUNT.block = { name: 'Рубеж', say: 'К мосту никого не пускать! Огонь!', hp: 300, w: 'rpk', helm: 'helm2', mods: { muzzle: 'comp_mg' }, acc: 0.75, spd: 0.85, nades: 2, sight: 260, loot: [['a545bp', 40], ['medkit', 1]],
  crew: { name: 'Наёмник', w: ['ak74', 'akm', 'm16'], hp: 80, acc: 0.9, armor: 'vest1', helm: 'helm2', nades: 1, mods: { grip: 'grip' }, say: ['Это они! Держать мост!', 'За Грома!', 'Не дать им уйти!'], loot: [['a545', 30, 0.6], ['medkit', 1, 0.35], ['bandage', 2, 0.4]] } };
// отряд: at — место в строю относительно героя, dmg — доля урона оружия (главная сила — герой), say — выкрики в бою, hurt — упал, up — встал
const SQUAD = [
  { n: 'Кира', v: 'ранена', spr: () => SPR.kira, w: 'ak74', mods: { sight: 'reddot', grip: 'grip' }, hp: 130, dmg: 0.5, spd: 1.05, at: [14, -26], say: ['Слева чисто!', 'Вижу его!', 'Не останавливаемся!', 'Прикрываю, Сокол!'], hurt: 'Меня зацепило…', up: 'Я в строю.' },
  { n: 'Шмель', v: 'ранен', spr: () => SPR.shmel, w: 'rpk', mods: {}, hp: 170, dmg: 0.4, spd: 0.95, at: [8, 26], say: ['Кому добавки?', 'Лента длинная, всем хватит!', 'А нога-то прошла!', 'Дорогу водителю!'], hurt: 'Опять в ту же ногу!', up: 'Ехать могу. И идти могу.' },
  { n: 'Дед', v: 'ранен', spr: () => SPR.ded, w: 'sks', mods: { sight: 'pso' }, hp: 150, dmg: 0.8, spd: 0.95, at: [-32, 4], say: ['Есть ещё порох!', 'Я в твои годы… Ложись!', 'Чай остывает, шевелись!', 'Попал! Вы видели? Попал!'], hurt: 'Перекур, сынок…', up: 'Рано меня списали.' },
];

// ---------- Карта ----------
// слева направо: выход из бункера, посёлок, промзона, заслон у моста, река с мостом, наши
const FK0 = 90; // на сколько клеток заслон и мост дальше от промзоны: между ними автобаза и трасса
const FIN = { W: 194 + FK0, H: 36, road: 16, river: 98 + FK0, bank: 178 + FK0, base: 73, car: 83, end: 158, stops: [112, 136], hold: 45, v: 64 }; // дорога в 4 клетки, вода от river до bank; автобаза, где стоит «Урал», где его подорвут, завалы на трассе, сколько секунд держать двор, скорость «Урала»
function buildFinal() {
  const { W, H, road: ry, river, bank } = FIN, m = newMap(W, H, '"'), r = R(5150);
  Object.assign(m, { breaks: true, name: 'Прорыв к мосту', tod: 'перед рассветом', ambient: 0.6, rain: true, seed: 5150, danger: 3 });
  for (let i = 0; i < 90; i++) fill(m, r() * W | 0, r() * H | 0, 2 + r() * 6 | 0, 2 + r() * 4 | 0, ',');
  fill(m, 43, 5, 25, 26, ','); fill(m, 72 + FK0, 7, 24, 22, '.'); fill(m, bank, 6, W - bank, 24, ',');
  road(m, 0, ry, W, 4, 'h');
  // края карты закрыты лесом, чтобы не обойти бой по кромке
  for (let x = 0; x < W; x++) if (x < river - 1 || x > bank) for (const y of [0, 1, H - 2, H - 1]) if (!m.block[y * W + x]) obj(m, 'tree', x, y, { v: r() * 5 | 0 });
  const lamp = (x, y) => obj(m, 'lamp', x, y, { light: { r: 80, c: '255,220,150' } }), fire = (x, y) => obj(m, 'firebarrel', x, y, { light: { r: 70, c: '255,140,50' } });
  const bags = (x, y) => obj(m, 'decor', x, y, { spr: 'd_sandbags' }), merc = (x, y) => enemy(m, x, y, { w: HUNT.block.crew.w[r() * 2 | 0], guard: 'block' });
  // посёлок: дома по обе стороны дороги, бандиты
  for (const [x, y, w, h, b, dx, dy] of [[18, 6, 9, 7, 'brick', 22, 12], [30, 5, 9, 8, 'wood', 33, 12], [17, 23, 10, 7, 'wood', 21, 23], [31, 23, 8, 7, 'brick', 34, 23]]) { box(m, x, y, w, h, b); gap(m, dx, dy, 2, 1); }
  cont(m, 'medbag', 20, 8, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 3 }]); cont(m, 'fridge', 37, 7); cont(m, 'dresser', 19, 26); cont(m, 'crate', 36, 27, [{ id: 'grenade', n: 2 }, { id: 'a545', n: 60 }, { id: 'a762', n: 30 }]);
  for (const [x, y, w] of [[24, 14, 'ak74'], [28, 17, 'mp133'], [34, 9, 'sks'], [30, 21, 'ak74'], [22, 26, 'kedr'], [38, 18, 'ak74']]) enemy(m, x, y, { w });
  blocks(m, 27, 16, 2, 1, 'barrier'); blocks(m, 32, 19, 2, 1, 'barrier'); fire(29, 15); lamp(16, 15); lamp(40, 15);
  // промзона: контейнеры, баррикада, перекрёстный огонь
  for (const [x, y, w, h, b] of [[45, 7, 6, 2, 'cr'], [54, 6, 7, 2, 'cu'], [47, 11, 5, 2, 'cg'], [57, 11, 6, 2, 'cr'], [45, 23, 6, 2, 'cu'], [54, 22, 5, 2, 'cg'], [48, 28, 7, 2, 'cr'], [60, 26, 6, 2, 'cu'], [64, 8, 2, 5, 'cg']]) blocks(m, x, y, w, h, b);
  blocks(m, 52, 16, 1, 2, 'barrier'); blocks(m, 58, 18, 1, 2, 'barrier'); blocks(m, 63, 16, 1, 2, 'barrier');
  fire(55, 15); fire(61, 21); lamp(50, 20); obj(m, 'barrel', 53, 14, { v: 0 }); obj(m, 'barrel', 66, 22, { v: 1 }); obj(m, 'barrel', 52, 25, { v: 2 });
  cont(m, 'crate', 56, 9, [{ id: 'a545bp', n: 30 }, { id: 'a762', n: 40 }, { id: 'grenade', n: 1 }]); cont(m, 'medbag', 52, 27, [{ id: 'medkit', n: 1 }, { id: 'tourniquet', n: 1 }, { id: 'splint', n: 1 }]); cont(m, 'toolbox', 44, 13);
  for (const [x, y, w] of [[53, 18, 'ak74'], [56, 14, 'mp133'], [50, 26, 'ak74'], [62, 24, 'sks'], [60, 9, 'kedr']]) enemy(m, x, y, { w });
  merc(60, 17); merc(65, 15); merc(57, 21);
  // автобаза: двор с гаражами, посреди него «Урал»
  fill(m, 72, 6, 22, 24, '.'); blocks(m, 73, 5, 21, 1, 'fence'); blocks(m, 73, 30, 21, 1, 'fence'); for (const x of [73, 93]) { blocks(m, x, 5, 1, 10, 'wall'); blocks(m, x, 21, 1, 10, 'wall'); }
  box(m, 76, 7, 7, 6, 'brick'); gap(m, 79, 12, 2, 1); box(m, 85, 7, 7, 6, 'wall'); gap(m, 88, 12, 2, 1); box(m, 76, 24, 8, 5, 'wall'); gap(m, 79, 24, 2, 1); gap(m, 83, 5, 2, 1); gap(m, 86, 30, 3, 1);
  bags(75, 15); bags(75, 21); bags(91, 15); bags(91, 21); blocks(m, 87, 25, 4, 2, 'cg'); obj(m, 'barrel', 74, 13, { v: 1 }); obj(m, 'barrel', 95, 15, { v: 1 }); obj(m, 'barrel', 95, 21, { v: 1 }); obj(m, 'barrel', 70, 15, { v: 1 });
  cont(m, 'medbag', 78, 9, [{ id: 'medkit', n: 2 }, { id: 'bandage', n: 3 }]); cont(m, 'crate', 88, 9, [{ id: 'a545', n: 60 }, { id: 'a762', n: 60 }, { id: 'a9', n: 60 }, { id: 'a12', n: 20 }, { id: 'grenade', n: 3 }]); lamp(77, 14); lamp(90, 22); fire(84, 22); blocks(m, FIN.car - 3, 18, 6, 1, 'o');
  for (const [x, y, w] of [[80, 15, 'kedr'], [88, 20, 'mp133']]) enemy(m, x, y, { w });
  // трасса: два завала, засады по обочинам, бочки у каждой
  for (const [k, x] of FIN.stops.entries()) {
    const o = obj(m, 'decor', x, 18, { spr: 'v_block', solid: false }), o2 = obj(m, 'decor', x, 16, { spr: 'v_block', solid: false }); (m.stops = m.stops || []).push([o, o2]); blocks(m, x, ry, 1, 4, 'barrier');
    for (const [dx, y] of [[-6, 11], [-1, 10], [5, 12], [-4, 24], [2, 25], ...(k ? [[7, 23]] : [])]) merc(x + dx, y); bags(x - 6, 12); bags(x + 5, 13); bags(x - 4, 23); bags(x + 2, 24); fire(x + 3, 13);
    for (const [dx, y] of [[-3, 11], [3, 11], [0, 25], [-6, 25]]) obj(m, 'barrel', x + dx, y, { v: 1 }); lamp(x - 2, 14);
  }
  for (const [x, y, w] of [[100, 11, 'ak74'], [103, 24, 'kedr'], [122, 11, 'ak74'], [125, 24, 'mp133'], [128, 12, 'kedr'], [147, 11, 'ak74'], [149, 24, 'ak74']]) enemy(m, x, y, { w }); for (const [x, y] of [[101, 12], [124, 11], [126, 25], [148, 12]]) obj(m, 'barrel', x, y, { v: 1 });
  // заслон у моста: бетон, мешки, прожекторы, пулемётчик Рубеж
  blocks(m, 166, 2, 1, 12, 'wall'); blocks(m, 166, 22, 1, 12, 'wall'); blocks(m, 166, 14, 1, 2, 'fence'); blocks(m, 166, 20, 1, 2, 'fence');
  box(m, 172, 7, 9, 6, 'wall'); gap(m, 175, 12, 2, 1); box(m, 172, 24, 8, 6, 'wall'); gap(m, 175, 24, 2, 1);
  blocks(m, 170, 16, 1, 2, 'barrier'); blocks(m, 174, 18, 1, 2, 'barrier'); blocks(m, 180, 16, 1, 2, 'barrier'); blocks(m, 184, 18, 1, 2, 'barrier');
  bags(170, 21); bags(172, 21); bags(178, 15); bags(183, 21); obj(m, 'decor', 168, 15, { spr: 'd_hedgehog' }); obj(m, 'decor', 168, 21, { spr: 'd_hedgehog' });
  lamp(167, 13); lamp(167, 22); lamp(182, 14); fire(177, 21); obj(m, 'uaz', 184, 25, {}); blocks(m, 183, 25, 3, 1, 'o');
  cont(m, 'crate', 178, 9, [{ id: 'a545bp', n: 40 }, { id: 'a762bp', n: 20 }, { id: 'grenade', n: 2 }]); cont(m, 'medbag', 174, 27, [{ id: 'medkit', n: 2 }, { id: 'stim', n: 1 }]);
  for (const [x, y] of [[169, 19], [171, 14], [173, 21], [176, 17], [179, 21], [182, 16]]) merc(x, y); enemy(m, 181, 18, { boss: 'block', w: 'rpk' });
  // река и мост
  for (let y = 0; y < H; y++) for (let x = river; x < bank; x++) { const on = y >= ry && y < ry + 4; m.ground[y * W + x] = on ? '_' : 'w'; m.block[y * W + x] = on ? 0 : 'water'; }
  for (let x = river; x < bank; x += 2) for (const y of [ry - 1, ry + 4]) m.block[y * W + x] = 'barrier'; // перила
  const B = river, car = (spr, x, y, n) => { const o = obj(m, 'decor', x, y, { spr, solid: false }); o.x = x * T + n * T / 2; blocks(m, x, y, n, 1, 'o'); };
  for (const [x, y] of [[4, 16], [8, 19], [13, 17], [27, 16], [32, 17], [41, 16], [46, 19], [55, 16], [63, 19], [69, 17], [76, 16]]) blocks(m, B + x, y, 1, 1, 'barrier');
  car('d_sedan', B + 21, 17, 3); car('d_sedan', B + 36, 19, 3); car('d_sedan', B + 51, 18, 3); car('d_sedan', B + 65, 16, 3); for (const [x, y] of [[29, 19], [44, 17], [60, 18], [73, 19]]) bags(B + x, y); for (const [x, y] of [[23, 19], [38, 16], [55, 19], [67, 18]]) obj(m, 'barrel', B + x, y, { v: 1 });
  for (const x of [6, 26, 48, 70]) { m.lights.push({ x: (B + x) * T, y: 18 * T, r: 84, c: '255,220,150', gy: 18 * T }); } fire(B + 30, 16); fire(B + 58, 19);
  cont(m, 'medbag', B - 6, 21, [{ id: 'medkit', n: 2 }, { id: 'bandage', n: 2 }]);
  cont(m, 'medbag', B + 40, 19, [{ id: 'medkit', n: 2 }, { id: 'bandage', n: 2 }]); cont(m, 'crate', B + 42, 19, [{ id: 'a545', n: 60 }, { id: 'a762', n: 60 }, { id: 'a9', n: 60 }, { id: 'a12', n: 20 }]);
  for (const [x, y] of [[19, 17], [32, 19], [34, 16], [48, 17], [50, 19], [59, 18], [68, 19], [73, 17]]) merc(B + x, y);
  obj(m, 'decor', 198, 16, { spr: 'd_wreck' }); blocks(m, 195, 16, 6, 1, 'o'); m.objs[m.objs.length - 1].x -= T / 2; obj(m, 'firebarrel', 199, 16, { hidden: true, light: { r: 80, c: '255,120,40' } });
  // наши
  for (const [x, y] of [[270, 14], [272, 14], [270, 21], [272, 21]]) bags(x, y);
  for (const [x, y] of [[279, 12], [279, 24]]) { obj(m, 'uaz', x, y, {}); blocks(m, x - 1, y, 3, 1, 'o'); }
  lamp(274, 13); lamp(274, 22); fire(277, 14); fire(277, 21);
  m.ours = [[271, 13], [273, 15], [271, 22], [273, 20], [278, 16]];
  m.extracts.push({ x: 276 * T, y: 18 * T, name: 'Наши', kind: 'none' });
  scatterTrees(m, r, 240, (x, y) => (x < 43 || x > FIN.bank + 1 || x > 96 && x < 164) && Math.abs(y - ry - 1.5) > 4 && !(x > FIN.bank + 5 && y > 9 && y < 26));
  m.start = { x: 5 * T + 8, y: 18 * T };
  return m;
}

// ---------- Отряд ----------
function mkAlly(A, x, y, o = {}) {
  const c = mkChar(x, y, A.spr(), 2), mods = Object.assign({}, A.mods);
  return Object.assign(c, { ally: A, hp: A.hp, max: A.hp, weapon: { id: A.w, mods, mag: magOf({ id: A.w, mods }) }, dmgMul: A.dmg, spd: A.spd, acc: 1, repath: 0, scan: Math.random() * 0.3, strafe: 0, sdir: 0, burst: 0, hurtT: -9, down: 0, far: 0 }, o);
}
// зовётся из startScene
let finalCp = null; // { save, kills } — вещи на автобазе
function finalSetup(snap, cp) {
  SPR.ours = SPR.ours || makeCharSprites({ helmet: '#6b5f40', skin: '#c4956c', top: '#8f7d58', camo: '#6b5f40', camo2: '#a8966c', strap: '#4a4630', pants: '#85744f', boots: '#4a3a28' }, 61);
  const p = S.player, m = S.m; S.timer = S.timer0 = 20 * 60; S.final = { snap, stage: 0, far: 0, note: 0, waves: [], calm: 0, car: { x: (FIN.car) * T, y: 19 * T + 10, v: 0 } };
  p.aim = 0;
  for (const e of S.enemies) e.hold = e.home.x / T - 15; // на шум сбегаются, только когда герой подошёл: иначе вся карта соберётся в первом бою
  if (cp) { S.kills = cp.kills; p.x = 71 * T; p.y = 18 * T; S.final.far = 68; S.final.stage = FIN_STAGES.findIndex(q => q.base); for (const e of S.enemies) if (e.x < 72 * T) e.dead = e.gone = true; if (cp.ride) { S.final.stage++; S.final.hold = 0; }
    if (cp.bridge) { const F = S.final, b = cp.bridge; F.stage = FIN_STAGES.findIndex(q => q.x === b) + 1; F.hold = 0; F.rode = true; F.far = b; p.x = b * T; Object.assign(F.car, { x: FIN.end * T, dead: true }); for (const e of S.enemies) if (e.x < (b + 6) * T) e.dead = e.gone = true; } }
  S.squad = SQUAD.map(A => mkAlly(A, p.x + A.at[0], p.y + A.at[1]));
  const O = { n: 'Второй отряд', spr: () => SPR.ours, w: 'ak74', mods: { sight: 'reddot' }, hp: 220, dmg: 0.45, spd: 1, say: ['Сюда! К нам!', 'Прикрываем мост!', 'Давай, давай, давай!'] };
  S.allies = [...S.squad, ...m.ours.map(([x, y]) => mkAlly(O, x * T + 8, y * T + 12, { post: true, aim: Math.PI }))];
  if (cp && cp.ride) finBoard();
}
const squadLeft = () => S.squad.filter(a => a.down > 0 || dist(a, S.player) > 190);
// кого атакует враг: ближайший из тех, кого видит, иначе ближайший; на отряд отвлекаются охотнее, чем на героя; пересмотр раз в 0.4 с
function foeOf(e) {
  if (e.foe && !e.foe.dead && e.foeT > S.t) return e.foe;
  let b = S.player, bd = 1e9;
  for (const c of [S.player, ...S.allies]) { if (c.dead) continue; const d = dist(c, e) * (shotClear(S.m, e.x, e.y - 2, c.x, c.y - 2) ? 1 : 3) * (c === S.player ? 1.4 : 1); if (d < bd) { bd = d; b = c; } }
  e.foeT = S.t + 0.4; return e.foe = b;
}
function allyHit(a, dmg, b) {
  if (S.sn) { snHit(a, dmg, b); return; }
  if (a.down > 0 || a.ride) return;
  a.hp -= dmg * 0.6; a.flash = 0.08; a.hurtT = S.t; SFX.hit(a); bloodDecal(S.ground, a.x + b.vx * .02, a.y + b.vy * .02, false);
  if (a.hp > 0) return;
  a.hp = 0; a.down = 25; a.dead = true; a.raise = 0; bloodDecal(S.ground, a.x, a.y - 3, true); // dead — пока лежит: в него не целятся
  if (!a.post) { log(`${a.ally.n} ${a.ally.v}! Подойди и нажми [E], чтобы поднять`, 'red'); SFX.tone(300, 0.4, 0.1, 'sawtooth', 140); }
}
function allyUp(a, k) { a.down = 0; a.dead = false; a.hp = a.max * k; a.path = null; if (a.ally.up) S.bubbles.push({ c: a, t: 2.5, text: a.ally.up }); }
const downNear = () => (S.squad || []).find(a => a.down > 0 && dist(a, S.player) < 26);
function raiseAlly(a) { S.search = { t: 0, dur: 2, label: `Поднимаю: ${a.ally.n}…`, done: () => { if (a.down > 0) { allyUp(a, 0.7); SFX.pick(); } } }; }
function updateAlly(a, dt) {
  if (a.hide) return;
  const p = S.player, m = S.m, A = a.ally; a.flash -= dt; a.cool -= dt; a.repath -= dt; a.moving = false;
  if (a.down > 0) { a.down -= dt; if (a.down <= 0) allyUp(a, 0.4); return; } // не дождался помощи — встаёт сам
  if (a.reload > 0) { a.reload -= dt; if (a.reload <= 0) a.weapon.mag = magOf(a.weapon); }
  if (S.t - a.hurtT > 5) a.hp = Math.min(a.max, a.hp + 5 * dt);
  a.scan -= dt;
  if (a.scan <= 0) {
    a.scan = 0.25; let b = null, bd = a.post ? 330 : 220;
    for (const e of S.enemies) { const d = dist(a, e); if (!e.dead && d < bd && shotClear(m, a.x, a.y - 2, e.x, e.y - 2)) { b = e; bd = d; } }
    if (b && !a.tgt) a.react = S.t + 0.3 + Math.random() * 0.4; a.tgt = b;
  }
  const e = a.tgt && !a.tgt.dead ? a.tgt : null, d = dist(a, p);
  raiseTo(a, !!e && a.reload <= 0, dt);
  if (e) {
    turnTo(a, Math.atan2(e.y - a.y, e.x - a.x), dt, 10);
    if (a.react < S.t && a.cool <= 0 && a.reload <= 0) {
      const wd = WEAPONS[a.weapon.id];
      if (a.weapon.mag > 0) {
        fire(a, a.aim, wd, wd.spread * 1.3 + 0.04 + (a.moving ? 0.04 : 0)); a.weapon.mag--; alertEnemies(a.x, a.y, 240);
        if (wd.auto && ++a.burst < 3 + Math.random() * 3) a.cool = wd.rate * 1.3; else { a.burst = 0; a.cool = wd.auto ? 0.6 + Math.random() * 0.7 : wd.rate * 2.5 + Math.random() * 0.6; }
        if (Math.random() < 0.012) bark(a, null, A.say[Math.random() * A.say.length | 0]);
      } else a.reload = wd.reload * 1.2;
    }
  }
  if (a.post) { if (!e) turnTo(a, Math.PI, dt, 3); return; }
  if (a.ride) { const c = S.final.car; a.x = c.x + a.ride; a.y = c.y - URAL_BED; if (!e) turnTo(a, 0, dt, 3); return; }
  // место в строю — Кира и Шмель по бокам, Дед сзади; в бою отряд держится свободнее
  let gx = p.x + A.at[0], gy = p.y + A.at[1]; if (a.fix) { gx = a.fix.x; gy = a.fix.y; } else if (solidPx(m, gx, gy - 2)) { gx = p.x; gy = p.y; }
  const gd = Math.hypot(gx - a.x, gy - a.y);
  if (gd > (e ? 100 : 16) || a.catch) {
    a.catch = gd > (e ? 45 : 16);
    goTo(a, gx, gy, gd > 70 ? 104 : 66, dt); a.anim += dt * (gd > 70 ? 12 : 8); if (!e && a.walkA != null) turnTo(a, a.walkA, dt, 8);
  } else if (e) {
    a.strafe -= dt; if (a.strafe <= 0) { a.strafe = 0.5 + Math.random(); a.sdir = [-1, 0, 1][Math.random() * 3 | 0]; }
    if (a.sdir) { if (!moveChar(a, -Math.sin(a.aim) * a.sdir * 36 * dt, Math.cos(a.aim) * a.sdir * 36 * dt)) a.sdir = -a.sdir; a.moving = true; a.anim += dt * 8; }
  } else turnTo(a, p.aim, dt, 4);
  a.far = d > 260 && !a.fix ? a.far + dt : 0; if (a.far > 4) { a.x = p.x; a.y = p.y; a.path = null; a.far = 0; } // застрял — догоняет
}

// ---------- Ход прорыва ----------
// x — клетка, до которой дошёл герой: что звучит и что происходит
const FIN_STAGES = [
  { x: 0, say: ['Дед: «Держимся вместе. Кто упал, того поднимаем. Кто отстал, того я лично догоню.»'] },
  { x: 14, say: ['Кира: «Впереди посёлок, вижу фонари. Нас там ждут.»'] },
  { x: 42, say: ['Шмель: «Промзона. Я тут колонну вёл. Теперь обратно, пешком и с пулемётом.»'] },
  { x: 71, base: true, say: ['Шмель: «Автобаза! Вон мой „Урал“, целёхонький! Дайте сорок секунд, заведу. Только прикройте!»'], go: () => finHold() },
  { x: 160, say: ['Кира: «Заслон! За ним мост. Почти дошли, Сокол!»'] },
  { x: FIN.river - 9, say: ['Дед: «Мост пристрелян миномётами! Соберись, сынок: встанешь, накроет. Красный круг увидел, и в сторону!»'], go: () => finSave(FIN.river - 9) },
  { x: FIN.river + 1, say: ['Рация: «Вижу вас на мосту! Держим тот берег, пробивайтесь к нам!»'], wave: 2 },
  { x: FIN.river + 40, say: ['Шмель: «Половина моста! Не сбавляй, Сокол, они пристрелялись!»'], go: () => finSave(FIN.river + 40) },
];
const finSave = x => { finalCp = { save: gromSave(), kills: S.kills, bridge: x }; log('Погибнешь дальше, начнёшь отсюда', 'acc'); };
function updateFinal(dt) {
  const F = S.final, p = S.player; if (F.ride) finRide(dt); finMortar(dt); finPush(dt); for (const a of S.allies) updateAlly(a, dt);
  if (p.dead) return;
  if (p.hp < (F.hp ?? p.hp) - .5) F.calm = 0; else F.calm += dt; if (F.calm > 3.5 && !p.bleed && p.hp < p.max * .8) p.hp += 9 * dt; F.hp = p.hp; // дорога длинная: в затишье герой приходит в себя
  for (const w of F.waves) if ((w.t -= dt) <= 0) chase(moreFoes(w.n), w.side); F.waves = F.waves.filter(w => w.t > 0);
  if (F.hold > 0 && (F.hold -= dt) <= 0) finReady();
  F.far = Math.max(F.far, p.x / T); S.ambient = S.m.ambient - 0.42 * clamp(F.far / FIN.bank, 0, 1); // светает по мере пути
  const st = FIN_STAGES[F.stage]; if (!st || F.far < st.x || S.t < 1) return;
  F.stage++; st.say.forEach(s => log(s, 'radio')); if (st.go) st.go(); if (st.wave) chase(moreFoes(st.wave));
}
// гранаты врагов: в кузов не бросают (там не увернуться), пешком — не чаще одной за 7 секунд на всех
function finNade() { const F = S.final; if (F.ride || S.t < (F.nadeT || 0)) return false; F.nadeT = S.t + 7; return true; }
// погоня: наёмники выбегают на дорогу позади, за краем экрана
// side 1 — впереди
function chase(n, side = -1) {
  const m = S.m, seen = reach(m, m.start.x / T | 0, m.start.y / T | 0), x0 = S.player.x / T | 0;
  for (let k = 0; k < 400 && n > 0; k++) {
    const x = x0 + side * (24 + (Math.random() * 10 | 0)), y = 13 + (Math.random() * 10 | 0); if (!inb(m, x, y) || !seen[y * m.w + x]) continue;
    const e = mkEnemy({ tx: x, ty: y, w: pick(HUNT.block.crew.w), guard: 'block' }, 'raid'); Object.assign(e, { state: 'search', last: { x: S.player.x, y: S.player.y }, wait: 0 }); S.enemies.push(e); n--;
  }
}
// ---------- Автобаза и трасса ----------
function finHold() {
  const F = S.final, a = S.squad[1]; if (F.hold != null) return; finalCp = { save: gromSave(), kills: S.kills }; log('Половина пути: погибнешь дальше, начнёшь отсюда', 'acc');
  F.hold = FIN.hold; a.fix = { x: F.car.x + 52, y: F.car.y + 8 }; F.waves = [{ t: 3, n: 2 }, { t: 14, n: 2, side: 1 }, { t: 25, n: 3 }, { t: 35, n: 2, side: 1 }];
}
function finReady() { const F = S.final; F.hold = 0; radioCut(); log('Шмель: «Завёлся, родимый! Все в кузов, Сокол к пулемёту!»', 'radio'); SFX.tone(60, 1.4, .16, 'sawtooth', 90); SFX.noise(1.2, 260, .2); F.board = { type: 'decor', spr: 'tr_dot', x: F.car.x - 24, y: F.car.y + 12, tx: 0, ty: 0, interact: 'final', act: 'board' }; S.m.objs.push(F.board); }
const finalPrompt = () => '[E] В кузов, к пулемёту';
function finalUse(o) {
  const F = S.final, drop = () => S.m.objs.splice(S.m.objs.indexOf(o), 1);
  drop(); finBoard();
}
function finBoard() {
  const F = S.final; finalCp = { save: gromSave(), kills: S.kills, ride: true }; F.ride = { stop: 0, wait: 0, t: 0 }; F.gun = { id: 'pkm', n: 1, mag: 100, mods: {} }; S.heal = S.search = null; S.player.reload = 0; syncHand(); blocks(S.m, FIN.car - 3, 18, 6, 1, 0);
  S.squad.forEach((a, i) => { if (a.down > 0) allyUp(a, .6); a.fix = null; if (i === 1) a.hide = true; else a.ride = i ? -7 : -38; a.path = null; }); log('Шмель: «Держись крепче! Завалы буду таранить, но сперва уберите тех, кто за ними!»', 'radio');
}
// «Урал» сел на обломки завала: Шмель раскачивает его вперёд-назад, размах растёт. Выезжает через 14 секунд или раньше, если обочины уже чистые
const FIN_STUCK = 14;
function finStuck(dt) {
  const F = S.final, c = F.car, R = F.ride, Q = R.stuck, k = Math.min(1, Q.t * 3), was = Math.sin(Q.a); Q.t += dt; Q.a += dt * 4.2;
  const amp = 2 + Math.min(9, Q.t * .7), now = Math.sin(Q.a); c.x = Q.x0 + (Q.x1 - Q.x0) * k + now * amp * k; c.v = 0;
  if (was < 0 !== now < 0) { SFX.tone(now > 0 ? 74 : 58, .5, .13, 'sawtooth', now > 0 ? 96 : 50); SFX.noise(.35, 300, .16); S.shake = Math.max(S.shake, 1.5); }
  if (Math.random() < dt * 26) puff(c.x + (Math.random() < .5 ? -34 : 30), c.y, 2, '#8a8478', 3, .6, now > 0 ? -46 : 30, .55);
  const n = R.left = S.enemies.filter(e => !e.dead && Math.abs(e.x - c.x) < 13 * T).length;
  if (Q.t > FIN_STUCK || Q.t > 7 && n < 2) { R.stuck = null; R.left = 0; c.v = 60; radioCut(); log('Шмель: «Пошла, родимая! Держись!»', 'radio'); }
}
// миномёты бьют по мосту: круг на земле, свист, взрыв. Залпы разные и вперемешку: одиночная в героя, кучная россыпь, дорожка вдоль моста, дальние разрывы. Мины в залпе падают не разом, круги разного размера и горят разное время.
// В героя целятся не реже, чем в каждом третьем залпе: кто встал, того накроет. Ближе к концу моста чаще. Своих и чужих не разбирают
const FIN_MORT = { mort: true, team: 1, bname: 'миномёт', x: 0, y: 0, r: 36 };
function finMortar(dt) {
  const F = S.final, p = S.player, x = p.x / T, k = clamp((x - FIN.river) / (FIN.bank - FIN.river), 0, 1), M = F.marks || (F.marks = []), Q = F.shells || (F.shells = []), rnd = (a, b) => a + Math.random() * (b - a);
  for (const q of M.slice()) if ((q.t -= dt) <= 0) { M.splice(M.indexOf(q), 1); explode(q.x, q.y, { ...FIN_MORT, r: q.r }); }
  for (const q of Q.slice()) if ((q.wait -= dt) <= 0) { Q.splice(Q.indexOf(q), 1); M.push(q); SFX.tone(rnd(1250, 1750), q.T * .75, .035, 'sine', rnd(360, 480)); }
  { const o = F.pp || p, v = F.pv || (F.pv = { x: 0, y: 0 }), w = Math.min(1, dt * 5); if (dt > 0) { v.x += ((p.x - o.x) / dt - v.x) * w; v.y += ((p.y - o.y) / dt - v.y) * w; } F.pp = { x: p.x, y: p.y }; }
  if (p.dead || x < FIN.river + 2 || x > FIN.bank - 3) { F.mt = 2; Q.length = 0; return; }
  if ((F.mt -= dt) > 0) return;
  const y0 = FIN.road * T + 6, y1 = (FIN.road + 4) * T - 4, any = () => rnd(y0, y1), put = (X, Y, wait = 0, r = rnd(24, 40)) => { const t = rnd(1.2, 1.9) + (r - 24) * .012; Q.push({ x: clamp(X, (FIN.river + 1) * T, (FIN.bank - 1) * T), y: clamp(Y, y0, y1), wait, t, T: t, r }); };
  const aim = wait => put(p.x + F.pv.x * rnd(.2, .9) + rnd(-12, 12), p.y + F.pv.y * .4 + rnd(-10, 10), wait, rnd(30, 40)), side = () => Math.random() < .3 ? -1 : 1;
  let kind; do kind = Math.random() * 4 | 0; while (kind === F.mk); if ((F.mn = (F.mn || 0) + 1) > 2) kind = F.mk === 0 ? 1 : 0; F.mk = kind; if (kind < 2) F.mn = 0;
  if (kind === 0) { aim(0); if (Math.random() < .5) put(p.x + side() * rnd(90, 200), any(), rnd(.2, 1)); }
  else if (kind === 1) { aim(rnd(0, .5)); for (let n = rnd(2, 5) | 0; n > 0; n--) put(p.x + side() * rnd(60, 190), any(), rnd(0, 1.3), rnd(22, 34)); }
  else if (kind === 2) { const d = side(), n = rnd(3, 6) | 0, gap = rnd(34, 52), from = p.x + d * rnd(70, 110) + F.pv.x * .6; for (let i = 0; i < n; i++) put(from + d * gap * i, any(), i * rnd(.16, .3), rnd(22, 30)); }
  else for (let n = rnd(1, 4) | 0; n > 0; n--) put(p.x + side() * rnd(110, 260), any(), rnd(0, .9), rnd(30, 44));
  F.mt = rnd(1, 3.1) - .6 * k;
}
// на мосту поджимают сзади: наёмники по одному-двое выходят с оставленного берега и идут следом за героем. Новые идут, когда прежние убиты, всего waves раз
const FIN_PUSH = { waves: 5, hp: .7, gap: 14 };
function finPush(dt) {
  const F = S.final, p = S.player, x = p.x / T; if (x < FIN.river + 9 || x > FIN.bank - 12) return;
  const L = S.enemies.filter(e => e.push && !e.dead); for (const e of L) if (e.state !== 'combat') { e.state = 'search'; e.last = { x: p.x, y: p.y }; e.wait = 0; }
  if (L.length || (F.pn || 0) >= FIN_PUSH.waves || (F.pt = (F.pt ?? 0) - dt) > 0) return;
  const was = new Set(S.enemies); F.pn = (F.pn || 0) + 1; chase(Math.max(1, moreFoes(F.pn % 2 ? 1 : 2))); for (const e of S.enemies) if (!was.has(e)) { e.push = true; e.hp *= FIN_PUSH.hp; } F.pt = FIN_PUSH.gap * (.7 + Math.random() * .6);
  if (!F.pushed) { F.pushed = true; log('Кира: «Сзади! Идут по мосту за нами! Не дай зажать!»', 'radio'); }
}
// куски разбитых завалов: рисунок, сдвиг от завала, клетка по высоте. У двух завалов они лежат по-разному
// спереди и сзади (между ними «Урал» и раскачивается) и под колёсами; за кузовом не кладём: кажется, что обломок лежит в кузове
const FIN_BRK = [[['v_brk1', 74, 19.4], ['v_brk2', -72, 19.2], ['v_brk4', 36, 20.1], ['v_brk3', -26, 20.2]], [['v_brk3', 75, 19.2], ['v_brk4', -72, 19.5], ['v_brk2', 30, 20.2], ['v_brk1', -32, 20.1]]];
// «Урал» идёт по трассе и с ходу таранит завалы; в конце подрывается на мине
function finRide(dt) {
  const F = S.final, c = F.car, p = S.player, R = F.ride, m = S.m; R.t += dt; F.gun.mag = 100; const sx = FIN.stops[R.stop] * T; let go = FIN.v;
  if (R.stop < FIN.stops.length && c.x > sx - 230 && !R.ram && !R.stuck) { R.ram = true; radioCut(); log('Шмель: «Завал! Держись, таран!»', 'radio'); }
  if (R.ram) go = 170;
  if (R.stuck) finStuck(dt); else { c.v += clamp(go - c.v, -170 * dt, (R.ram ? 210 : 70) * dt); c.x += c.v * dt; }
  if (R.ram && c.x > sx - 44) { // снёс завал и сел на обломки
    for (const o of m.stops[R.stop]) { m.objs.splice(m.objs.indexOf(o), 1); chaseBang(o.x, o.y - 6); } for (const [spr, x, y] of FIN_BRK[R.stop]) m.objs.push({ type: 'decor', spr, x: sx + x, y: y * T, tx: 0, ty: 0 });
    blocks(m, FIN.stops[R.stop], FIN.road, 1, 4, 0); reshade(S.ground.getContext('2d'), m, FIN.stops[R.stop], FIN.road, FIN.stops[R.stop], FIN.road + 3); S.reach = null; S.shake = 8; R.stop++; R.ram = false; R.stuck = { t: 0, x0: c.x, x1: sx + 2, a: 0 }; radioCut(); log('Шмель: «Сели на обломки! Сейчас раскачаю, прикройте!»', 'radio'); chase(moreFoes(2)); chase(moreFoes(1), 1);
  }
  for (const e of S.enemies) if (!e.dead && c.v > 30 && Math.abs(e.x - c.x - 20) < 34 && e.y > c.y - 14 && e.y < c.y + 8) damage(e, 200, { vx: c.v * 2, vy: 0, team: 0, src: p, gun: 'pkm', blast: true });
  if (Math.random() < dt * 14 && c.v > 20) puff(c.x - 48, c.y, 2, '#8a8478', 3, .6, -20, .5);
  p.x = c.x - 22; p.y = c.y - URAL_BED; p.moving = false;
  if (c.x < FIN.end * T || p.dead) return;
  c.dead = true; c.v = 0; F.ride = null; F.gun = null; F.rode = true; syncHand(); S.slow = .6; chaseBang(c.x + 30, c.y - 6); chaseBang(c.x + 10, c.y - 14); m.objs.push({ type: 'firebarrel', x: c.x + 34, y: c.y - 4, hidden: true });
  p.y = c.y + 16; for (const a of S.squad) { a.x = c.x - 40 + S.squad.indexOf(a) * 22; a.y = c.y + 18; a.ride = 0; a.hide = false; a.path = null; } blocks(m, (c.x / T | 0) - 3, c.y / T | 0, 6, 1, 'o'); S.reach = null; radioCut(); log('Шмель: «Мина! Все целы? Эх, „Урал“… Дальше ногами, немного осталось.»', 'radio');
}
function finalDraw(L, sx, sy) {
  if (S.final.marks && S.final.marks.length) L.push([-1, () => { for (const q of S.final.marks) blastRing(q, sx, sy); }]);
  const c = S.final.car; drawUral(L, c.x, c.y, sx, sy, { ride: !!S.final.ride, dead: c.dead, q: c.v > 5 && !c.dead ? Math.sin(S.t * 26) * .5 : 0 });
}
// у наших ждут, пока подойдут все: своих не бросаем
function finalReady() {
  const L = squadLeft(); if (!L.length) return true;
  if (S.final.note < S.t) { S.final.note = S.t + 6; log(`Ждём своих: ${L.map(a => a.ally.n).join(', ')}`, 'red'); }
  return false;
}
function finalText() {
  const F = S.final, L = S.squad.filter(a => a.down > 0).map(a => a.ally.n), x = S.player.x / T;
  if (F.ride) return 'Прорвись по трассе\n• ' + (F.ride.stuck ? `Отбивайся, пока Шмель раскачивает «Урал»: врагов ${F.ride.left}` : 'Бей по обочинам и по бочкам');
  if (F.hold > 0) return `Держи двор, пока Шмель заводит «Урал»` + (L.length ? `\n• Подними: ${L.join(', ')}` : '');
  if (F.hold === 0 && !F.rode) return 'Уезжайте с автобазы\n• Забирайся в кузов «Урала»';
  if (x > FIN.river + 1 && x < FIN.bank - 2) return 'Прорвись через мост\n• Красный круг: сейчас рванёт, уходи\n• Поглядывай назад: идут следом' + (L.length ? `\n• Подними: ${L.join(', ')}` : '');
  return 'Прорвись с отрядом к нашим за мостом' + (L.length ? `\n• Подними: ${L.join(', ')}` : x > FIN.bank ? '\n• Встань у машин и дождись всех' : x > FIN.river - 28 ? '\n• Пробей заслон и беги через мост' : '\n• Иди по дороге на восток');
}
// полоски здоровья над отрядом и стрелки к раненым
function finalMarks(sx, sy) {
  { const F = S.final; if (F.hold === 0 && !F.rode && !F.ride) arrowTo(F.board.x, F.board.y - 40, sx, sy, '#e3b341'); }
  for (const a of S.squad) {
    if (a.hide) continue;
    if (a.down > 0) { arrowTo(a.x, a.y, sx, sy, '#ff5a4a'); continue; }
    const x = Math.round(a.x - sx) - 6, y = Math.round(a.y - sy) - 27; P(ctx, 'rgba(0,0,0,.6)', x - 1, y - 1, 14, 3); P(ctx, a.hp < a.max * 0.35 ? '#ff5a4a' : '#6fd36f', x, y, Math.ceil(12 * a.hp / a.max), 1);
  }
}

// ---------- Старт, провал, победа ----------
function finalStart(cp) {
  if (!specialOn('final')) return; if (!cp) finalCp = null;
  cpStart('final', cp);
}
const finalFail = reason => missionFail(S.final.snap, 'ПРОРЫВ СОРВАЛСЯ', reason, finalCp && finalCp.bridge ? 'Живой? Дышит! До наших рукой подать. Отдышись, и обратно на мост.' : finalCp && finalCp.ride ? 'Живой? Дышит! „Урал“ на ходу. Отдышись, и сразу в кузов.' : finalCp ? 'Живой? Дышит! До автобазы мы дорогу знаем. Отдышись, и начнём от неё.' : 'Живой? Дышит! Тащите назад, в бункер. Отлежится, и пойдём ещё раз.', 'finalgo');
// провал особого задания: сохранение как до выхода, again — действие кнопки «Ещё раз»
// выход на миссию с начала (cp пуст) или с её середины. Опыт и вещи в отчёте и журнале считаются от состояния до выхода, а не от середины: иначе провал пишет в журнал минус
function cpStart(loc, cp) {
  const snap = JSON.stringify(SAVE), runs = SAVE.runs, st0 = { exp0: SAVE.exp, skills: Object.assign({}, SAVE.skills), value0: gearValue() };
  SAVE.raids++; SAVE.hp = Math.max(1, Math.round(SAVE.hp)); if (cp) { SAVE = JSON.parse(cp.save); SAVE.runs = runs; }
  hideScreen(); startScene('raid', { loc, snap, cp }); if (cp) { Object.assign(S.st, st0); S.fromCp = 1; }
}
function missionFail(snap, title, reason, ded, again) {
  const k = S.kills; radioQ.length = 0; SAVE = JSON.parse(snap); SAVE.raids++; logRun('fail'); SAVE.raids--; writeSave();
  showScreen(`<div class="box"><h1 class="bad">${title}</h1><p>${reason} Врагов убито: ${k}.</p>${radioCall('ded', ded, { live: true })}
    <p class="dim">Снаряжение и рюкзак вернулись такими, какими были до выхода.</p><button data-a="${again}">Ещё раз</button><button data-a="tobase" class="alt">На базу</button></div>`);
}
function finalDone() {
  radioQ.length = 0; const st = qState('kira'), p = S.player; st.done.final = 1; Object.assign(st, { active: false, cur: null, prog: 0 });
  SAVE.finished = 1; SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.quest); SAVE.hp = Math.max(1, Math.round(p.hp));
  const heads = S.st.heads, kills = S.kills, t = S.timer0 - S.timer; logRun('win'); bankCash(); arriveBase(); MUSIC.scene('base');
  const list = FINALE.map(c => Object.assign({}, c)); if (qState('ded').done.falcon) list[2].text += ' Кейс уже у командира: за колонну ответят.';
  const again = REPLAY && replayReport().replace('ЭВАКУАЦИЯ', 'ПРОРЫВ УДАЛСЯ'); playComic(list, again ? () => showScreen(again) : () => finalScreen(kills, heads, t));
}
function finalScreen(kills, heads, t) {
  const row = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`, qn = Object.keys(QUESTS).reduce((s, g) => s + questDoneN(g), 0), qa = Object.values(QUESTS).reduce((s, L) => s + L.length, 0);
  showScreen(`<div class="box report"><h1 class="ok">ИГРА ПРОЙДЕНА</h1><p style="text-align:center">Сокол, Кира, Шмель и Дед дошли до своих.</p>
    <h3>Прорыв</h3><div class="stats">${row('Время', `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`)}${row('Врагов убито тобой', kills)}${row('Попаданий в голову', heads)}${row('Отряд', 'все живы')}</div>
    <h3>Вся игра</h3><div class="stats">${row('Рейдов', SAVE.raids)}${row('Удачных выходов', SAVE.extracts)}${row('Врагов убито', SAVE.kills)}${row('Уровень', charLvl())}${row('Заданий сдано', `${qn} из ${qa}`)}${row('На счету', `${SAVE.money || 0} ₽`)}</div>
    ${radioCall('kira', 'Частота колонны свободна. Спасибо, что дошёл с нами до конца, Сокол.', { live: true })}
    <p class="dim">Дальше свободная игра: база, вещи, рейды на все локации, боссы и незакрытые задания остаются с тобой.</p><button data-a="tobase">Вернуться на базу и играть в свободном режиме</button><button data-a="title" class="alt">В главное меню</button></div>`);
}
// выбор осады или прорыва на экране рейда (S.ui.final — какое из них выбрано)
const finalMark = () => Object.entries(SPECIAL).filter(([t]) => specialOn(t)).map(([t, M]) => `<span class="mk story ${S.ui.final === t ? 'sel' : ''}" data-a="gofinal:${t}" style="${M.at}"><i><u>!</u></i><b>${M.name}</b></span>`).join('');
const finalHTML = () => `<div class="loc sel story"><b>Финал: Прорыв</b>${dangerHTML(5)}<p>Посёлок, промзона, автобаза, трасса и заслон у моста. С тобой идут Кира с АК, Шмель с пулемётом и Дед с карабином. За мостом ждут наши.</p><p class="dim">Упавшего товарища можно поднять: [E] рядом с ним. Перейти к нашим можно только всем вместе.</p></div>`;

// ---------- Заставка ----------
const FINALE = [
  { art: 0, text: 'Мост остался позади. Вслед ещё стреляли, но уже наугад. Дед бежал последним и ругался так, что его слышали на обоих берегах.' },
  { art: 1, text: 'Навстречу вышли люди в такой же форме. Несколько секунд все молчали. Потом Шмель сел прямо на дорогу и засмеялся.', who: 'kira', say: 'Второй, я Кира. Колонна дошла. Вся, сколько осталось.' },
  { art: 2, text: 'Дождь кончился. Кот, которого Дед пронёс под ватником через весь бой, щурился на солнце.', who: 'ded', say: 'Ну вот и дошли, сынок. Чай будешь?' },
];
// сцены рисуются теми же спрайтами, что и игра: кадр 224×104 точки, увеличен в FK раз; герой в своём снаряжении
const FW = 224, FH = 104, FK = 6;
function finaleArt(cnvs, n) {
  cnvs.width = FW * FK; cnvs.height = FH * FK; const t0 = performance.now(), old = DN;
  const step = now => { if (!cnvs.isConnected) return; const g = cnvs.getContext('2d'); g.setTransform(FK, 0, 0, FK, 0, 0); g.imageSmoothingEnabled = false; ctx = g; DN = FK; try { FIN_ART[n](g, (now - t0) / 1000); } finally { ctx = ctx0; DN = old; } requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const finCast = {}; // герои сцены: положение задаёт сцена
function finChar(k, x, y, o = {}) {
  const A = { kira: SQUAD[0], shmel: SQUAD[1], ded: SQUAD[2] }[k];
  const c = finCast[k] = finCast[k] || (k === 'hero' ? mkChar(0, 0, SPR.player, 0) : mkChar(0, 0, A ? A.spr() : SPR.ours, 2));
  if (k === 'hero') c.spr = heroSpr();
  const w = k === 'hero' ? SAVE.weapon || SAVE.sling || SAVE.pistol : A ? { id: A.w, mods: A.mods } : { id: 'ak74', mods: {} };
  Object.assign(c, { x, y, aim: 0, moving: false, anim: 0, raise: 0, weapon: o.bare ? null : w }, o); drawChar(c, 0, 0);
}
const bands = (g, y0, y1, cols) => cols.forEach((c, i) => { const h = (y1 - y0) / cols.length; P(g, c, 0, Math.round(y0 + i * h), FW, Math.ceil(h) + 1); });
const FIN_ART = [
  (g, t) => { // мост: отряд бежит вправо, сзади горит машина и летят трассеры
    bands(g, 0, 52, ['#0e1626', '#121d30', '#18263a', '#213045', '#33394a', '#54424a', '#8a5444', '#c0703c']);
    const hill = (s, h, y, col) => { for (let x = 0; x < FW; x++) { const v = vnoise((x + s) / 26, s) * h | 0; P(g, col, x, y - v, 1, v + 2); } }; hill(7, 14, 50, '#1a2230'); hill(90, 8, 51, '#141b27');
    bands(g, 52, 104, ['#3a3e4c', '#26344a', '#1c2c40', '#16243a']); for (let i = 0; i < 40; i++) P(g, i % 3 ? '#4a5a70' : '#b07048', (hash(i, 3) % FW + t * 4) % FW | 0, 54 + hash(i, 5) % 22, 3 + i % 5, 1);
    const off = t * 46 % 40; // фермы моста уезжают назад
    for (let k = -1; k < 7; k++) { const x = Math.round(k * 40 - off); for (let i = 0; i < 40; i++) { P(g, '#1b2028', x + i, 22 + i, 2, 2); P(g, '#1b2028', x + 40 - i, 22 + i, 2, 2); } P(g, '#222832', x, 20, 3, 46); }
    P(g, '#2a303a', 0, 19, FW, 3); P(g, '#3c434e', 0, 19, FW, 1);
    P(g, '#4a4d50', 0, 62, FW, 30); P(g, '#5c6064', 0, 62, FW, 1); P(g, '#2a2d30', 0, 92, FW, 12); P(g, '#3a3e42', 0, 92, FW, 2); for (let k = -1; k < 8; k++) P(g, '#8a8468', Math.round(k * 34 - t * 46 % 34), 77, 14, 1);
    const cx = Math.round(16 - t * 3), w = OBJ.d_wreck, wk = w.hd || 1; g.drawImage(w, cx - 12, 78 - w.height / wk, w.width / wk, w.height / wk); for (let i = 0; i < 26; i++) P(g, ['#ffdf6a', '#ff9a3a', '#e8552a'][Math.random() * 3 | 0], cx - 6 + Math.random() * 22 | 0, 62 - Math.random() * 16 | 0, 1, 2);
    for (let i = 0; i < 14; i++) { const q = (t * 9 + i * 5) % 60; g.globalAlpha = 0.35 * (1 - q / 60); disc(g, cx + 4 + q * 0.5 + Math.sin(i) * 4 | 0, 48 - q, 3 + q / 12 | 0, '#15171a'); } g.globalAlpha = 1;
    for (const [k, x, y, s] of [['ded', 78, 76, 0], ['kira', 116, 74, 1], ['shmel', 108, 88, 2], ['hero', 146, 84, 3]]) { const back = k === 'shmel' && t % 3 < 1.4; finChar(k, x + Math.sin(t * 1.3 + s) * 3, y, { moving: true, anim: t * 11 + s, aim: back ? Math.PI : 0.05, raise: back ? 1 : 0 }); if (back && t * 14 % 2 < 1) { P(g, '#fff6c0', x - 19, y - 10, 4, 3); P(g, '#ffb040', x - 22, y - 9, 3, 1); } }
    for (let i = 0; i < 5; i++) { const x = (t * 330 + i * 97) % 340 - 40; P(g, '#ffe18c', x | 0, 58 + (i * 13) % 30, 9, 1); }
    for (let i = 0; i < 90; i++) P(g, 'rgba(170,190,215,.28)', (hash(i, 1) + 9999 - t * 60) % FW | 0, (hash(i, 2) + t * 210) % FH | 0, 1, 4);
  },
  (g, t) => { // встреча: свои у машин
    bands(g, 0, 56, ['#1e2c42', '#2a3a52', '#3c4860', '#5c5668', '#8c6660', '#c08058', '#e09a58']);
    for (let x = 0; x < FW; x++) { const v = 6 + vnoise(x / 18, 4) * 12 | 0; P(g, '#1c2430', x, 56 - v, 1, v + 1); }
    P(g, '#3f3a30', 0, 56, FW, 48); for (let i = 0; i < 260; i++) P(g, i % 2 ? '#4b4437' : '#35312a', hash(i, 7) % FW, 57 + hash(i, 8) % 46, 2, 1);
    P(g, '#3b4045', 0, 70, FW, 24); P(g, '#4a4f54', 0, 70, FW, 1); for (let x = 4; x < FW; x += 30) P(g, '#8a8468', x, 81, 14, 1);
    for (const x of [150, 190]) { const u = OBJ.uaz, uk = u.hd || 1; g.drawImage(u, x, 66 - u.height / uk, u.width / uk, u.height / uk); g.globalAlpha = 0.16 + Math.sin(t * 3 + x) * 0.02; g.fillStyle = '#ffe6a8'; g.beginPath(); g.moveTo(x + 2, 56); g.lineTo(x - 70, 78); g.lineTo(x - 50, 92); g.closePath(); g.fill(); g.globalAlpha = 1; }
    const go = Math.min(1, t / 2.5), mv = go < 1; // подходят и останавливаются
    finChar('o1', 152, 75, { aim: Math.PI }); finChar('o2', 172, 72, { aim: Math.PI }); finChar('ded', 46 + go * 26, 76, { moving: mv, anim: t * 7, bare: true }); finChar('kira', 66 + go * 34, 78, { moving: mv, anim: t * 7 + 1, bare: true });
    finChar('hero', 74 + go * 40, 90, { moving: mv, anim: t * 7, bare: true }); finChar('o3', 146 - go * 12, 90, { aim: Math.PI, moving: mv, anim: t * 7, bare: true }); finChar('o4', 184, 90, { aim: Math.PI });
    const sit = t > 3.4 ? 5 : 0, sx = 52 + go * 34; if (!sit) finChar('shmel', sx, 95, { moving: mv, anim: t * 7, bare: true }); else { const b = t < 7 ? (t * 8 | 0) % 2 : 0; P(g, 'rgba(0,0,0,.35)', sx - 7, 94, 16, 2); P(g, '#4a4a3c', sx - 3, 91, 11, 3); P(g, '#2a2018', sx + 7, 90, 2, 4); g.drawImage(SPR.shmel.front[0], 0, 0, 18, 15, sx - 9, 78 + b, 18, 15); }
    for (let i = 0; i < 26; i++) P(g, 'rgba(170,190,215,.2)', (hash(i, 1) + 9999 - t * 40) % FW | 0, (hash(i, 2) + t * 170) % FH | 0, 1, 3); // дождь стихает
  },
  (g, t) => { // рассвет: четверо и кот смотрят на реку
    const up = Math.min(1, t / 9), sy = Math.round(52 - up * 20);
    bands(g, 0, 56, ['#35507a', '#4f6a8c', '#76809a', '#a68c94', '#d49a7a', '#f0b068', '#ffcf80', '#ffe2a0']);
    g.globalAlpha = 0.25; disc(g, 112, sy, 26, '#ffe6a0'); g.globalAlpha = 0.35; disc(g, 112, sy, 19, '#fff0b8'); g.globalAlpha = 1; disc(g, 112, sy, 13, '#fff6d0');
    for (const [x, y, w] of [[20, 14, 40], [70, 9, 26], [150, 17, 46], [182, 8, 30], [40, 24, 24]]) { const cx = Math.round((x + t * 1.5) % (FW + 50) - 25); P(g, '#e8b8a0', cx, y, w, 2); P(g, '#c89a98', cx + 4, y + 2, w - 10, 1); P(g, '#f6d8b0', cx + 5, y - 1, w - 14, 1); }
    for (let x = 0; x < FW; x++) { const v = 3 + vnoise(x / 20, 9) * 11 | 0; P(g, '#4a5268', x, 56 - v, 1, v + 1); }
    bands(g, 56, 84, ['#d8a478', '#a88c86', '#6c7890', '#4a6484']);
    for (let i = 0; i < 34; i++) { const y = 57 + i * 0.8, w = 5 + i * 0.7 + Math.sin(t * 2 + i) * 4; P(g, i % 3 ? '#ffdc98' : '#fff0c8', 112 - w / 2 + Math.sin(t * 1.5 + i * 1.7) * 3 | 0, y | 0, w | 0, 1); } // дорожка на воде
    for (let i = 0; i < 40; i++) P(g, '#8a94a8', (hash(i, 3) + t * 3) % FW | 0, 58 + hash(i, 5) % 24, 3 + i % 4, 1);
    for (let x = 2; x < 74; x += 9) P(g, '#2c3440', x, 47, 1, 9); P(g, '#2c3440', 0, 47, 74, 1); P(g, '#38424f', 0, 54, 74, 2); // мост вдали
    for (let x = 0; x < FW; x++) { const v = 22 + Math.sin(x / 71) * 4 + vnoise(x / 9, 2) * 2 | 0; P(g, '#2f3a26', x, FH - v, 1, v); P(g, '#7a7a46', x, FH - v, 1, 1); if (hash(x, 6) % 3 === 0) P(g, '#46522f', x, FH - v - 1 - hash(x, 4) % 2, 1, 2); }
    for (const [k, x, y] of [['shmel', 74, 86], ['kira', 98, 85], ['hero', 122, 85], ['ded', 148, 86]]) { P(g, 'rgba(20,24,16,.5)', x - 5, y, 10, 14); finChar(k, x, y, { aim: -Math.PI / 2, bare: true }); }
    const c = OBJ['b_cat' + ((t * 1.5 | 0) % 2)]; if (c) { const w = c.width / (c.hd || 1), h = c.height / (c.hd || 1); g.drawImage(c, 135 - (w >> 1), 88 - h, w, h); } // кот базы нарисован вдвое плотнее
    for (let i = 0; i < 5; i++) { const x = (t * 9 + i * 23) % (FW + 40) - 20 | 0, y = 20 + i * 4 + Math.sin(t + i) * 2 | 0, f = (t * 5 + i | 0) % 2; P(g, '#3a4458', x - 2, y - f, 2, 1); P(g, '#3a4458', x, y, 1, 1); P(g, '#3a4458', x + 1, y - f, 2, 1); } // птицы
    if (t < 1.2) { g.globalAlpha = 1 - t / 1.2; P(g, '#06090c', 0, 0, FW, FH); g.globalAlpha = 1; }
  },
];
