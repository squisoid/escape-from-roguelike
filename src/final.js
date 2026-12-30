// Финал: последнее задание Киры, карта прорыва к мосту, отряд (Кира, Шмель, Дед) в бою и заставка «игра пройдена».
// Задание появляется после «Грома». Погиб — всё возвращается, как было до выхода (S.final.snap), прорыв можно начать снова.

QUESTS.kira.push({ id: 'final', name: 'Прорыв', reward: {}, goal: { type: 'final', loc: 'final' },
  call: [null, 'Сокол, это второй отряд. Слышали, как вы сняли Грома. Штаб списал нас так же, как вас. Стоим за рекой, у моста. На вашем берегу заслон, к вам не пробиться. Ждём до рассвета.'],
  text: 'Наши! Живые! До моста рукой подать, но всё забито людьми Грома. Один не пройдёшь, так что идём все: я, Шмель и Дед. Он уже чистит карабин и делает вид, что не волнуется.',
  give: 'Возьми побольше патронов и аптечек. Мы готовы, ждём только тебя.' });
// взято особое задание со своей картой: 'siege' (siege.js) или 'final'
const SPECIAL = { siege: { g: 'ded', name: 'Осада', at: 'left:27%;top:56%' }, final: { g: 'kira', name: 'Прорыв', at: 'left:88.5%;top:15%' } }; // g — кто даёт, at — где метка на карте района
const specialOn = t => { const g = SPECIAL[t] && SPECIAL[t].g, q = g && curQuest(g); return !!q && q.goal.type === t && qState(g).active && !questReady(g); };

// ---------- Кто где ----------
MUSIC.TRACKS.final = 'military';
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
const FIN = { W: 134, H: 36, road: 16, river: 98, bank: 118 }; // дорога в 4 клетки, вода от river до bank
function buildFinal() {
  const { W, H, road: ry, river, bank } = FIN, m = newMap(W, H, '"'), r = R(5150);
  Object.assign(m, { name: 'Прорыв к мосту', tod: 'перед рассветом', ambient: 0.6, rain: true, seed: 5150, danger: 3 });
  for (let i = 0; i < 90; i++) fill(m, r() * W | 0, r() * H | 0, 2 + r() * 6 | 0, 2 + r() * 4 | 0, ',');
  fill(m, 43, 5, 25, 26, ','); fill(m, 72, 7, 24, 22, '.'); fill(m, bank, 6, W - bank, 24, ',');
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
  // заслон у моста: бетон, мешки, прожекторы, пулемётчик Рубеж
  blocks(m, 76, 2, 1, 12, 'wall'); blocks(m, 76, 22, 1, 12, 'wall'); blocks(m, 76, 14, 1, 2, 'fence'); blocks(m, 76, 20, 1, 2, 'fence');
  box(m, 82, 7, 9, 6, 'wall'); gap(m, 85, 12, 2, 1); box(m, 82, 24, 8, 6, 'wall'); gap(m, 85, 24, 2, 1);
  blocks(m, 80, 16, 1, 2, 'barrier'); blocks(m, 84, 18, 1, 2, 'barrier'); blocks(m, 90, 16, 1, 2, 'barrier'); blocks(m, 94, 18, 1, 2, 'barrier');
  bags(80, 21); bags(82, 21); bags(88, 15); bags(93, 21); obj(m, 'decor', 78, 15, { spr: 'd_hedgehog' }); obj(m, 'decor', 78, 21, { spr: 'd_hedgehog' });
  lamp(77, 13); lamp(77, 22); lamp(92, 14); fire(87, 21); obj(m, 'uaz', 94, 25, {}); blocks(m, 93, 25, 3, 1, 'o');
  cont(m, 'crate', 88, 9, [{ id: 'a545bp', n: 40 }, { id: 'a762bp', n: 20 }, { id: 'grenade', n: 2 }]); cont(m, 'medbag', 84, 27, [{ id: 'medkit', n: 2 }, { id: 'stim', n: 1 }]);
  for (const [x, y] of [[79, 19], [81, 14], [83, 21], [86, 17], [89, 21], [92, 16]]) merc(x, y); enemy(m, 91, 18, { boss: 'block', w: 'rpk' });
  // река и мост
  for (let y = 0; y < H; y++) for (let x = river; x < bank; x++) { const on = y >= ry && y < ry + 4; m.ground[y * W + x] = on ? '_' : 'w'; m.block[y * W + x] = on ? 0 : 'water'; }
  for (let x = river; x < bank; x += 2) for (const y of [ry - 1, ry + 4]) m.block[y * W + x] = 'barrier'; // перила
  for (const [x, y] of [[102, 16], [106, 19], [111, 17], [114, 18]]) blocks(m, x, y, 1, 1, 'barrier');
  obj(m, 'decor', 108, 16, { spr: 'd_wreck' }); blocks(m, 105, 16, 6, 1, 'o'); m.objs[m.objs.length - 1].x -= T / 2; obj(m, 'firebarrel', 109, 16, { hidden: true, light: { r: 80, c: '255,120,40' } });
  // наши
  for (const [x, y] of [[120, 14], [122, 14], [120, 21], [122, 21]]) bags(x, y);
  for (const [x, y] of [[129, 12], [129, 24]]) { obj(m, 'uaz', x, y, {}); blocks(m, x - 1, y, 3, 1, 'o'); }
  lamp(124, 13); lamp(124, 22); fire(127, 14); fire(127, 21);
  m.ours = [[121, 13], [123, 15], [121, 22], [123, 20], [128, 16]];
  m.extracts.push({ x: 126 * T, y: 18 * T, name: 'Наши', kind: 'none' });
  scatterTrees(m, r, 150, (x, y) => (x < 43 || x > 119) && Math.abs(y - ry - 1.5) > 4 && !(x > 123 && y > 9 && y < 26));
  m.start = { x: 5 * T + 8, y: 18 * T };
  return m;
}

// ---------- Отряд ----------
function mkAlly(A, x, y, o = {}) {
  const c = mkChar(x, y, A.spr(), 2), mods = Object.assign({}, A.mods);
  return Object.assign(c, { ally: A, hp: A.hp, max: A.hp, weapon: { id: A.w, mods, mag: magOf({ id: A.w, mods }) }, dmgMul: A.dmg, spd: A.spd, acc: 1, repath: 0, scan: Math.random() * 0.3, strafe: 0, sdir: 0, burst: 0, hurtT: -9, down: 0, far: 0 }, o);
}
// зовётся из startScene
function finalSetup(snap) {
  SPR.ours = SPR.ours || makeCharSprites({ helmet: '#6b5f40', skin: '#c4956c', top: '#8f7d58', camo: '#6b5f40', camo2: '#a8966c', strap: '#4a4630', pants: '#85744f', boots: '#4a3a28' }, 61);
  const p = S.player, m = S.m; S.final = { snap, stage: 0, far: 0, note: 0 };
  p.aim = 0;
  for (const e of S.enemies) e.hold = e.home.x / T - 15; // на шум сбегаются, только когда герой подошёл: иначе вся карта соберётся в первом бою
  S.squad = SQUAD.map(A => mkAlly(A, p.x + A.at[0], p.y + A.at[1]));
  const O = { n: 'Второй отряд', spr: () => SPR.ours, w: 'ak74', mods: { sight: 'reddot' }, hp: 220, dmg: 0.45, spd: 1, say: ['Сюда! К нам!', 'Прикрываем мост!', 'Давай, давай, давай!'] };
  S.allies = [...S.squad, ...m.ours.map(([x, y]) => mkAlly(O, x * T + 8, y * T + 12, { post: true, aim: Math.PI }))];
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
  if (a.down > 0) return;
  a.hp -= dmg * 0.6; a.flash = 0.08; a.hurtT = S.t; SFX.hit(); bloodDecal(S.ground, a.x + b.vx * .02, a.y + b.vy * .02, false);
  if (a.hp > 0) return;
  a.hp = 0; a.down = 25; a.dead = true; a.raise = 0; bloodDecal(S.ground, a.x, a.y - 3, true); // dead — пока лежит: в него не целятся
  if (!a.post) { log(`${a.ally.n} ${a.ally.v}! Подойди и нажми [E], чтобы поднять`, 'red'); SFX.tone(300, 0.4, 0.1, 'sawtooth', 140); }
}
function allyUp(a, k) { a.down = 0; a.dead = false; a.hp = a.max * k; a.path = null; if (a.ally.up) S.bubbles.push({ c: a, t: 2.5, text: a.ally.up }); }
const downNear = () => (S.squad || []).find(a => a.down > 0 && dist(a, S.player) < 26);
function raiseAlly(a) { S.search = { t: 0, dur: 2, label: `Поднимаю: ${a.ally.n}…`, done: () => { if (a.down > 0) { allyUp(a, 0.7); SFX.pick(); } } }; }
function updateAlly(a, dt) {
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
  // место в строю — Кира и Шмель по бокам, Дед сзади; в бою отряд держится свободнее
  let gx = p.x + A.at[0], gy = p.y + A.at[1]; if (solidPx(m, gx, gy - 2)) { gx = p.x; gy = p.y; }
  const gd = Math.hypot(gx - a.x, gy - a.y);
  if (gd > (e ? 100 : 16) || a.catch) {
    a.catch = gd > (e ? 45 : 16);
    goTo(a, gx, gy, gd > 70 ? 104 : 66, dt); a.anim += dt * (gd > 70 ? 12 : 8); if (!e && a.walkA != null) turnTo(a, a.walkA, dt, 8);
  } else if (e) {
    a.strafe -= dt; if (a.strafe <= 0) { a.strafe = 0.5 + Math.random(); a.sdir = [-1, 0, 1][Math.random() * 3 | 0]; }
    if (a.sdir) { if (!moveChar(a, -Math.sin(a.aim) * a.sdir * 36 * dt, Math.cos(a.aim) * a.sdir * 36 * dt)) a.sdir = -a.sdir; a.moving = true; a.anim += dt * 8; }
  } else turnTo(a, p.aim, dt, 4);
  a.far = d > 260 ? a.far + dt : 0; if (a.far > 4) { a.x = p.x; a.y = p.y; a.path = null; a.far = 0; } // застрял — догоняет
}

// ---------- Ход прорыва ----------
// x — клетка, до которой дошёл герой: что звучит и что происходит
const FIN_STAGES = [
  { x: 0, say: ['Дед: «Держимся вместе. Кто упал, того поднимаем. Кто отстал, того я лично догоню.»'] },
  { x: 14, say: ['Кира: «Впереди посёлок, вижу фонари. Нас там ждут.»'] },
  { x: 42, say: ['Шмель: «Промзона. Я тут колонну вёл. Теперь обратно, пешком и с пулемётом.»'] },
  { x: 70, say: ['Кира: «Заслон! За ним мост. Последние, Сокол!»'] },
  { x: 97, say: ['Рация: «Вижу вас на мосту! Второй отряд, прикрыть! Бегите к нам!»', 'Дед: «Сзади ещё идут! Не стой, сынок, бегом!»'], wave: 6 },
];
function updateFinal(dt) {
  const F = S.final, p = S.player; for (const a of S.allies) updateAlly(a, dt);
  if (p.dead) return;
  F.far = Math.max(F.far, p.x / T); S.ambient = S.m.ambient - 0.42 * clamp(F.far / FIN.bank, 0, 1); // светает по мере пути
  const st = FIN_STAGES[F.stage]; if (!st || F.far < st.x || S.t < 1) return;
  F.stage++; st.say.forEach(s => log(s, 'radio')); if (st.wave) chase(moreFoes(st.wave));
}
// погоня: наёмники выбегают на дорогу позади, за краем экрана
function chase(n) {
  const m = S.m, seen = reach(m, m.start.x / T | 0, m.start.y / T | 0), x0 = S.player.x / T | 0;
  for (let k = 0; k < 400 && n > 0; k++) {
    const x = x0 - 24 - (Math.random() * 10 | 0), y = 13 + (Math.random() * 10 | 0); if (!inb(m, x, y) || !seen[y * m.w + x]) continue;
    const e = mkEnemy({ tx: x, ty: y, w: pick(HUNT.block.crew.w), guard: 'block' }, 'raid'); Object.assign(e, { state: 'search', last: { x: S.player.x, y: S.player.y }, wait: 0 }); S.enemies.push(e); n--;
  }
}
// у наших ждут, пока подойдут все: своих не бросаем
function finalReady() {
  const L = squadLeft(); if (!L.length) return true;
  if (S.final.note < S.t) { S.final.note = S.t + 6; log(`Ждём своих: ${L.map(a => a.ally.n).join(', ')}`, 'red'); }
  return false;
}
function finalText() {
  const L = S.squad.filter(a => a.down > 0).map(a => a.ally.n), x = S.player.x / T;
  return 'Прорвись с отрядом к нашим за мостом' + (L.length ? `\n• Подними: ${L.join(', ')}` : x > FIN.bank ? '\n• Встань у машин и дождись всех' : x > FIN.river - 28 ? '\n• Пробей заслон и беги через мост' : '\n• Иди по дороге на восток');
}
// полоски здоровья над отрядом и стрелки к раненым
function finalMarks(sx, sy) {
  for (const a of S.squad) {
    if (a.down > 0) { arrowTo(a.x, a.y, sx, sy, '#ff5a4a'); continue; }
    const x = Math.round(a.x - sx) - 6, y = Math.round(a.y - sy) - 27; P(ctx, 'rgba(0,0,0,.6)', x - 1, y - 1, 14, 3); P(ctx, a.hp < a.max * 0.35 ? '#ff5a4a' : '#6fd36f', x, y, Math.ceil(12 * a.hp / a.max), 1);
  }
}

// ---------- Старт, провал, победа ----------
function finalStart() {
  if (!specialOn('final')) return;
  const snap = JSON.stringify(SAVE); SAVE.raids++; SAVE.hp = Math.max(1, Math.round(SAVE.hp)); hideScreen(); startScene('raid', { loc: 'final', snap });
}
const finalFail = reason => missionFail(S.final.snap, 'ПРОРЫВ СОРВАЛСЯ', reason, 'Живой? Дышит! Тащите назад, в бункер. Отлежится, и пойдём ещё раз.', 'finalgo');
// провал особого задания: сохранение как до выхода, again — действие кнопки «Ещё раз»
function missionFail(snap, title, reason, ded, again) {
  const k = S.kills; radioQ.length = 0; SAVE = JSON.parse(snap); SAVE.raids++; logRun('fail'); SAVE.raids--; writeSave();
  showScreen(`<div class="box"><h1 class="bad">${title}</h1><p>${reason} Врагов убито: ${k}.</p>${radioCall('ded', ded, { live: true })}
    <p class="dim">Снаряжение и рюкзак вернулись такими, какими были до выхода.</p><button data-a="${again}">Ещё раз</button><button data-a="tobase" class="alt">На базу</button></div>`);
}
function finalDone() {
  radioQ.length = 0; const st = qState('kira'), p = S.player; st.done.final = 1; Object.assign(st, { active: false, cur: null, prog: 0 });
  SAVE.finished = 1; SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.quest); SAVE.hp = Math.max(1, Math.round(p.hp));
  const heads = S.st.heads, kills = S.kills, t = 12 * 60 - S.timer; logRun('win'); bankCash(); arriveBase(); MUSIC.scene('base');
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
const finalHTML = () => `<div class="loc sel story"><b>Финал: Прорыв</b>${dangerHTML(5)}<p>Посёлок, промзона и заслон у моста. С тобой идут Кира с АК, Шмель с пулемётом и Дед с карабином. За мостом ждут наши.</p><p class="dim">Упавшего товарища можно поднять: [E] рядом с ним. Перейти к нашим можно только всем вместе.</p></div>`;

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
