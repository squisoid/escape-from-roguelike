// Чистка промзоны: задание Деда после аптечки. Дед обходит двор и поджигает три схрона, герой прикрывает его с крыши из его же СВД.
// Крыш три, между ними мостки. Видно весь двор, пули летят поверх контейнеров, но не сквозь цеха (m.tall): каждый схрон прикрывать с «его» крыши.
// Стенки на крышах держат пули в обе стороны (snStop): за ними прячутся от снайперов. С одной крыши долго не постреляешь: засекут и накроют из миномёта (C.heat).
// Бандиты охотятся на Деда (e.foe), в героя бьют только снайперы на крышах: луч ведёт с упреждением, замирает и бьёт туда, куда смотрел.
// [E] — Дед замирает в укрытии или идёт дальше. Видит врага — сам останавливается и отстреливается.
// Своё оружие и патроны не тратятся: винтовка миссии лежит в S.sn.gun. Провал — погиб герой или Дед; сохранение возвращается (S.sn.snap).

SPECIAL.sniper = { g: 'ded', name: 'Чистка', at: 'left:65%;top:36%' };
MUSIC.TRACKS.sniper = 'zone';

// ---------- Настройка ----------
const SN = { W: 64, H: 30, roof: 25, hp: 240, dmg: .38, duck: .45, work: 15, aim: 2.2, lock: .3, shot: .78, vel: 1.7, heat: .085, cool: .035, shells: 6 }; // dmg — доля урона по Деду, duck — ещё меньше, когда он в укрытии; shot — урон снайпера, vel — во сколько раз его пуля быстрее; heat — насколько выстрел выдаёт крышу, cool — остывает в секунду, shells — мин в залпе
const SN_GATE = { left: [2, 21], right: [61, 21], top1: [23, 2], top2: [46, 2], left2: [2, 10], right2: [61, 10] };
const SN_FROM = { left: 'слева, из ворот', right: 'справа, из ворот', top1: 'сверху, между цехами', top2: 'сверху, между цехами', left2: 'слева, через пролом', right2: 'справа, через пролом' };
const SN_MINE = [3, 24, 45], SN_MW = 16, SN_NAME = ['левой', 'средней', 'правой']; // свои крыши: левый край и ширина
const snMine = x => x < 21.5 * T ? 0 : x < 42.5 * T ? 1 : 2;
const SN_ROOFS = [[5, 2, 11], [29, 2, 12], [50, 2, 10]]; // x, y, ширина; высота у всех 6 клеток
// этапы: куда идёт Дед, патруль на его пути, кто сбегается к схрону, на каких крышах снайперы
const SN_LEGS = [
  { at: [8, 13], idle: [[14, 13, 'pm'], [6, 14, 'toz'], [11, 21, 'pm']], wave: [['left2', 'pm', 'mp133'], ['top1', 'kedr']], roofs: [1], best: 0 },
  { at: [34, 13], idle: [[25, 13, 'kedr'], [36, 14, 'toz'], [31, 20, 'pm']], wave: [['top1', 'ak74', 'pm'], ['top2', 'kedr', 'mp133']], roofs: [0], best: 1 },
  { at: [56, 13], idle: [[48, 13, 'ak74'], [54, 14, 'kedr'], [45, 21, 'mp133']], wave: [['right2', 'ak74', 'kedr'], ['top2', 'ak74', 'mp133', 'pm']], roofs: [1], best: 2 },
  { at: [62, 21], idle: [], wave: [['right', 'ak74', 'kedr'], ['left', 'ak74', 'ak74']], roofs: [1, 2], boss: 'right', best: 2 },
];

// ---------- Карта ----------
function buildSniper() {
  const { W, H, roof } = SN, m = newMap(W, H, '"'), r = R(7711), lamp = (x, y) => obj(m, 'lamp', x, y, { light: { r: 90, c: '255,220,150' } });
  Object.assign(m, { name: 'Промзона', tod: 'вечер', ambient: .36, rain: true, seed: 7711, danger: 2 });
  fill(m, 2, 2, 60, 22, '.'); for (let i = 0; i < 30; i++) fill(m, 2 + r() * 56 | 0, 2 + r() * 20 | 0, 2 + r() * 4 | 0, 1 + r() * 2 | 0, ',');
  road(m, 0, 20, W, 3, 'h'); road(m, 22, 0, 4, 20, 'v');
  blocks(m, 1, 1, 62, 1, 'fence'); blocks(m, 1, 24, 62, 1, 'fence'); blocks(m, 1, 1, 1, 24, 'fence'); blocks(m, 62, 1, 1, 24, 'fence');
  gap(m, 22, 1, 4, 1); gap(m, 45, 1, 3, 1); for (const x of [1, 62]) { gap(m, x, 20, 1, 3); gap(m, x, 9, 1, 3); }
  m.tops = SN_ROOFS.map(([x, y, w], i) => ({ x, y, w, h: 6, fl: 2, mat: i % 2 ? 'wall' : 'brick', look: 'depot' }));
  m.tops.push({ x: 12, y: 15, w: 8, h: 4, fl: 1, mat: 'wall', look: 'plant' }, { x: 43, y: 15, w: 8, h: 4, fl: 1, mat: 'wall', look: 'plant' });
  m.tall = m.tops.slice(3);
  for (const q of m.tops) blocks(m, q.x, q.y, q.w, q.h, q.mat);
  for (const [x, y, w, h, b] of [[17, 10, 5, 2, 'cr'], [27, 16, 6, 2, 'cu'], [36, 16, 5, 2, 'cg'], [41, 10, 5, 2, 'cg'], [4, 16, 5, 2, 'cu'], [53, 16, 6, 2, 'cr'], [28, 11, 2, 3, 'cu']]) blocks(m, x, y, w, h, b);
  // крыши героя: по ним ходят, край держит низкий парапет, между крышами мостки в две доски
  m.mine = SN_MINE.map((x, i) => ({ x, y: roof, w: SN_MW, h: 9, fl: 2, mat: i === 1 ? 'brick' : 'wall', look: 'depot', bare: true }));
  blocks(m, 0, roof, W, H - roof, 'low');
  for (const x of SN_MINE) { gap(m, x + 1, roof + 1, SN_MW - 2, 3); for (const d of [3, 10]) blocks(m, x + d, roof + 1, 3, 1, 'brick'); }
  for (const x of [SN_MINE[0], SN_MINE[1]]) gap(m, x + SN_MW - 1, roof + 2, SN_MINE[1] - SN_MINE[0] - SN_MW + 2, 2);
  for (const L of SN_LEGS.slice(0, 3)) { const o = obj(m, 'decor', L.at[0], L.at[1] - 2, { spr: OBJ.b_crates ? 'b_crates' : 'd_pallets' }); o.x += T / 2; blocks(m, L.at[0], L.at[1] - 2, 2, 1, 'o'); (m.caches = m.caches || []).push(o); }
  for (const [spr, x, y] of [['d_tires', 26, 8], ['d_pipes', 13, 10], ['d_pallets', 48, 10], ['d_transformer', 60, 6], ['d_tires', 40, 19], ['d_pallets', 21, 18], ['d_dumpster', 33, 19], ['d_wreck', 50, 23], ['d_pallets', 10, 19], ['d_sandbags', 57, 19]]) if (OBJ[spr]) obj(m, 'decor', x, y, { spr });
  for (const [x, y] of [[4, 19], [21, 13], [39, 13], [52, 13], [27, 19], [60, 19]]) lamp(x, y);
  obj(m, 'firebarrel', 15, 13, { light: { r: 70, c: '255,140,50' } }); obj(m, 'firebarrel', 47, 14, { light: { r: 70, c: '255,140,50' } });
  m.start = { x: 32 * T, y: 27 * T + 8 };
  return m;
}
// верх зданий рисует houseArt, как в городе; картинка готовится один раз, когда поверхности загружены
function snTop(q) {
  if (q.img && q.ok) return q.img; const ok = !!worldReady(); if (q.img && !ok) return q.img;
  const h = Object.assign({ up: [0, 14, 20, 28][q.fl], n: 4400 + q.x * 31, own: 0, main: false, doors: [], cut: 0 }, q); q.up = h.up; q.ok = ok; return q.img = houseArt(h, false);
}
function snDraw(L, sx, sy) {
  const put = (q, k) => L.push([k, () => { const i = hdSprite(snTop(q), DN); ctx.drawImage(i, q.x * T - H_SIDE - sx, q.y * T - q.up - H_TOP - sy, i.width / DN, i.height / DN); }]);
  for (const q of S.m.tops) put(q, (q.y + q.h) * T + 1);
  for (const q of S.m.mine) put(q, SN.roof * T + 2);
  L.push([SN.roof * T + 3, () => {
    for (const q of S.m.mine) for (const [k, x, y] of [['h_vent', 7.2, 1.7], ['h_pipe', 13.8, 1.6]]) { const i = OBJ[k]; if (i) ctx.drawImage(i, (q.x + x) * T - sx, (q.y + y) * T - sy - i.height / 2, i.width / 2, i.height / 2); }
    for (const x0 of [SN_MINE[0], SN_MINE[1]]) { // мостки
      const x = (x0 + SN_MW) * T - 8 - sx, y = (SN.roof + 2) * T + 1 - sy, w = (SN_MINE[1] - SN_MINE[0] - SN_MW) * T + 16, t = WTEX.wood_side;
      P(ctx, 'rgba(0,0,0,.45)', x + 8, y + 32, w - 16, 7); for (const k of [0, 15]) { P(ctx, '#15110d', x, y + k, w, 14); if (t) ctx.drawImage(t, 0, 20 + k, w * 2, 24, x + 1, y + k + 1, w - 2, 12); else P(ctx, '#6a5236', x + 1, y + k + 1, w - 2, 12); }
      for (const k of [3, w - 6]) P(ctx, '#2c2418', x + k, y - 1, 3, 31);
    }
  }]);
}

// ---------- Начало ----------
function snSetup(snap) {
  const p = S.player; S.timer = S.timer0 = 30 * 60; p.aim = -Math.PI / 2;
  const D = mkAlly(Object.assign({}, SQUAD[2], { hp: SN.hp, dmg: .3 }), SN_GATE.left[0] * T + 8, 21 * T + 12, { aim: 0 });
  S.allies = [D]; S.sn = { snap, D, leg: -1, hold: false, work: 0, state: 'go', calm: 9, wait: 7, burn: [], heat: [0, 0, 0], shells: [], extra: 3, vx: 0, vy: 0, px: p.x, py: p.y, gun: { id: 'svd', mag: 10, mods: { sight: 'pso' } }, tip: 0 }; syncHand();
  for (const L of SN_LEGS) for (const [x, y, w] of L.idle) snAdd(x, y, w, { sight: 130 });
  log('Дед: «Я у ворот. Гляди в оба: патруль снимай заранее, на шум они сбегутся ко мне, а не к тебе.»', 'radio');
}
function snAdd(tx, ty, w, o = {}) {
  const e = mkEnemy({ tx, ty, w }, 'raid'); Object.assign(e, { foe: S.sn.D, foeT: 1e9, pack: null }, o); if (e.crew) e.crew = null; S.enemies.push(e); return e;
}
const snAlive = () => S.enemies.filter(e => !e.dead);
function snWave(L) {
  const C = S.sn, D = C.D, dirs = [];
  for (const [g, [gate, ...guns]] of L.wave.entries()) { // вторая группа отстаёт на 6 секунд
    dirs.push(SN_FROM[gate]); const [gx, gy] = SN_GATE[gate], n = moreFoes(guns.length);
    for (let i = 0; i < n; i++) snAdd(gx + (gx < 5 ? i % 2 : gx > 58 ? -(i % 2) : i % 3), gy + (gx < 5 || gx > 58 ? (i % 3) - 1 : 0), guns[i % guns.length], { hunt: true, spd: 1.2, state: 'search', last: { x: D.x, y: D.y }, late: i * .7 + g * 6 });
  }
  if (L.boss) { const [x, y] = SN_GATE[L.boss], e = snAdd(x - 2, y, 'rpk', { hunt: true, spd: .85, state: 'search', last: { x: D.x, y: D.y }, bname: 'Пулемётчик', hp: 260, max: 260 }); e.armor = { id: 'vest2', dur: ITEMS.vest2.dur }; e.dmgMul *= .7; }
  for (const k of L.roofs) snRoof(k);
  log(`Дед: «Идут! ${dirs.join('; ').replace(/^./, c => c.toUpperCase())}!${L.boss ? ' И пулемётчик у ворот!' : ''}»`, 'radio');
}
function snRoof(k) {
  const [x, y, w] = SN_ROOFS[k], n = S.sn.D, e = snAdd(x + 2, y, 'svd', { roof: true, bname: 'Снайпер', armor: null });
  Object.assign(e, { foe: S.player, x: (x + w * (.3 + Math.random() * .4)) * T, y: y * T - 20 + 46, still: true, state: 'combat', aimT: -2 - Math.random() * 1.5, dmgMul: SN.shot * FOE.dmg, hp: 60, max: 60 }); e.weapon.mods = { sight: 'pso' }; e.home = { x: e.x, y: e.y };
}

// ---------- Враги ----------
// true — обычный ИИ не нужен
function snFoe(e, dt) {
  const C = S.sn, D = C.D; if (C.over || S.player.dead) return true;
  if (e.roof) { snShooter(e, dt); return true; }
  if (e.late > 0) { e.late -= dt; return true; }
  e.foe = D; e.foeT = 1e9;
  if (e.last && e.last.y > 24 * T) { const x = e.x + (Math.random() - .5) * 90, y = e.y + (Math.random() - .5) * 60; e.last = solidPx(S.m, x, y - 2) ? { x: e.x, y: e.y } : { x, y }; e.path = null; } // до крыши не добраться: мечется на месте
  if (e.hunt && (e.huntT = (e.huntT || 0) - dt) <= 0) { e.huntT = .7; if (e.state !== 'combat' || e.lost > 0) { e.last = { x: D.x, y: D.y }; if (e.state === 'idle') e.state = 'search'; } }
  return false;
}
// снайпер на крыше: луч упреждает движение, замирает и бьёт туда, где замер. Увидел яркий луч — остановись или поверни. За стенкой он ждёт, держа угол
function snShooter(e, dt) {
  const p = S.player, C = S.sn; e.cool -= dt; const hid = snHidden(e, p); e.aimT += dt; if (hid && e.aimT < SN.aim + .01) e.aimT = Math.min(e.aimT, SN.aim * .55); const q = e.aimT; raiseTo(e, q > 0, dt);
  if (q < SN.aim) { const k = (SN.lock + dist(e, p) / (430 * SN.vel)) * .9; e.mark = { x: p.x + C.vx * k, y: p.y + C.vy * k }; turnTo(e, Math.atan2(e.mark.y - e.y, e.mark.x - e.x), dt, 8); }
  if (q > 0 && (e.gl = (e.gl || 0) - dt) <= 0) { e.gl = .35; S.parts.push({ k: 'glint', x: e.x + Math.cos(e.aim) * 9, y: e.y, z: 11, t: .16 }); }
  if (q >= SN.aim + SN.lock) {
    const M = e.mark, n = S.bullets.length; e.aim = Math.atan2(M.y - e.y, M.x - e.x); fire(e, e.aim, WEAPONS.svd, .004); e.weapon.mag = 10; e.aimT = -1.2 - Math.random() * 1.4;
    for (const b of S.bullets.slice(n)) { b.vx *= SN.vel; b.vy *= SN.vel; }
  }
}
// что держит пулю: стенки на крыше героя держат всех, цеха — только героя
function snStop(b, tx, ty) { return ty >= SN.roof ? bulletSolid(S.m, tx, ty) : b.src === S.player && snTall(tx, ty); }
const snTall = (tx, ty) => S.m.tall.some(q => tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h);
// первая преграда на пути пули героя к точке x, y; null — путь чист
function snBlock(x, y) {
  const p = S.player, b = { src: p }, x0 = p.x, y0 = p.y, n = Math.ceil(Math.hypot(x - x0, y - y0) / 5);
  for (let i = 2; i <= n; i++) { const X = x0 + (x - x0) * i / n, Y = y0 + (y - y0) * i / n; if (snStop(b, X / T | 0, Y / T | 0)) return { x: X, y: Y }; } return null;
}
function snHidden(e, p) { const n = 60; for (let i = 1; i < n; i++) { const Y = p.y + (e.y - p.y) * i / n; if (Y < SN.roof * T) return false; if (bulletSolid(S.m, (p.x + (e.x - p.x) * i / n) / T | 0, Y / T | 0)) return true; } return false; }

// ---------- Миномёт ----------
function snHeat(dt) {
  const C = S.sn, p = S.player, k = snMine(p.x); for (let i = 0; i < 3; i++) C.heat[i] = Math.max(0, C.heat[i] - dt * SN.cool * (i === k ? 1 : 2.5));
  const shot = S.st.shots - (C.shots || 0); C.shots = S.st.shots; // Дед в этот счёт не входит
  if (shot) { C.heat[k] += SN.heat * shot; if (C.heat[k] >= .65 && !C.warn) { C.warn = true; log('Дед: «Тебя засекают! Ещё пара выстрелов, и меняй крышу.»', 'radio'); } }
  if (C.heat[k] < .4) C.warn = false;
  if (C.heat[k] >= 1) {
    C.heat[k] = 0; C.warn = false; log(`Дед: «Миномёт! Уходи с ${SN_NAME[k]} крыши!»`, 'radio'); const x0 = (SN_MINE[k] + 2) * T, w0 = (SN_MW - 4) * T;
    for (let i = 0; i < SN.shells; i++) C.shells.push({ t: 2.6 + i * .7, on: 1.3, x: i % 3 ? x0 + Math.random() * w0 : null, k, y: (SN.roof + 1.8 + Math.random() * 1.6) * T });
  }
  for (const m of C.shells) {
    m.t -= dt; if (m.x == null && m.t <= m.on) { m.x = clamp(p.x, (SN_MINE[m.k] + 1) * T, (SN_MINE[m.k] + SN_MW - 1) * T); m.y = p.y; } // каждая третья — туда, где герой
    if (m.t <= m.on && !m.snd) { m.snd = 1; SFX.tone(1500, m.on, .05, 'sine', 420); }
    if (m.t <= 0) explode(m.x, m.y, { team: 1, bname: 'Миномёт', x: m.x, y: m.y, ally: null });
  }
  C.shells = C.shells.filter(m => m.t > 0);
}

// ---------- Дед ----------
// враг, который Деда видит: пока такой есть, Дед стоит в укрытии и отстреливается
const snThreat = D => { let b = null, bd = 210; for (const e of S.enemies) { if (e.dead || e.roof || e.late > 0 || e.state === 'idle' && dist(e, D) > 90) continue; const d = dist(e, D); if (d < bd && shotClear(S.m, D.x, D.y - 2, e.x, e.y - 2)) { b = e; bd = d; } } return b; };
function snHit(a, dmg, b) {
  const C = S.sn; if (C.over || C.done) return; a.hp -= dmg * SN.dmg * diff().dmg * (C.duck ? SN.duck : 1); a.flash = .08; a.hurtT = S.t; SFX.hit(); bloodDecal(S.ground, a.x + b.vx * .02, a.y + b.vy * .02, false);
  if (a.hp < a.max * .4 && !C.cry) { C.cry = true; bark(a, null, 'Зажали меня!'); log('Дед: «Зажали! Сними их с меня, сынок!»', 'radio'); }
  if (a.hp <= 0) { a.hp = 0; a.dead = true; bloodDecal(S.ground, a.x, a.y - 3, true); snOver('Дед погиб.'); }
}
function snOver(reason) { const C = S.sn, s = S; if (C.over) return; C.over = true; radioCut(); setTimeout(() => { if (S === s && !S.player.dead) showDeath(reason); }, 1400); }
function snDed(dt) {
  const C = S.sn, D = C.D, L = SN_LEGS[C.leg]; D.flash -= dt; D.cool -= dt; D.repath -= dt; D.moving = false;
  if (D.reload > 0 && (D.reload -= dt) <= 0) D.weapon.mag = magOf(D.weapon);
  const e = snThreat(D); C.calm = e ? 0 : C.calm + dt; const free = C.calm > .8; C.duck = C.hold || !free;
  if (S.t - D.hurtT > 4) D.hp = Math.min(D.max, D.hp + 5 * dt); if (D.hp > D.max * .7) C.cry = false;
  raiseTo(D, !!e && D.reload <= 0, dt);
  if (e) {
    turnTo(D, Math.atan2(e.y - D.y, e.x - D.x), dt, 8); const wd = WEAPONS[D.weapon.id];
    if (D.raise > .8 && D.cool <= 0 && D.reload <= 0) { if (D.weapon.mag > 0) { fire(D, D.aim, wd, wd.spread * 1.5 + .06); D.weapon.mag--; D.cool = wd.rate * 3 + Math.random() * .8; alertEnemies(D.x, D.y, 150); } else D.reload = wd.reload; }
  }
  if (!L || !free || C.hold) return;
  const gx = L.at[0] * T + 8, gy = L.at[1] * T + 12;
  if (C.state === 'go') {
    const last = C.leg === 3; if (goTo(D, gx, gy, last ? 66 : 54, dt)) { if (last) { C.done = true; snDone(); return; } C.state = 'work'; C.work = 0; snWave(L); }
    D.anim += dt * 9; if (D.walkA != null) turnTo(D, D.walkA, dt, 8);
  } else { turnTo(D, -Math.PI / 2, dt, 6); C.work += dt; if (C.work >= SN.work) { C.burn.push({ i: C.leg, t: 4.5 }); snNext(); } }
}
function snNext() {
  const C = S.sn; C.leg++; C.state = 'go'; const say = ['Пошёл к левому схрону. С твоей крыши его цех закрывает, перейди по мосткам на левую.', 'Горит! Иду ко второму, он посередине. Возвращайся на среднюю крышу.', 'И этот готов. Остался правый. Перебирайся на правую крышу, иначе цех помешает.', 'Всё, ухожу через правые ворота! Не подпускай их!'][C.leg]; log(`Дед: «${say}»`, 'radio');
  if (C.leg === 3) snWave(SN_LEGS[3]);
}
// схрон занимается не сразу: Дед успевает отойти
function snFire(i) {
  const o = S.m.caches[i], x = o.x, y = o.y; S.shake = 4; boomFx(x, y); SFX.boom(hear(x, y, 1400));
  S.m.objs.splice(S.m.objs.indexOf(o), 1); for (const k of [-8, 8]) S.m.objs.push(Object.assign({}, o, { type: 'firebarrel', spr: undefined, x: x + k, hidden: true }));
  const l = { x, y: y - 6, r: 120, c: '255,140,50', flick: true, gy: y }; l.poly = lightPoly(l); S.lights.push(l);
  for (const e of snAlive()) if (!e.roof && Math.hypot(e.x - x, e.y - y) < 48) damage(e, 90, { vx: e.x - x, vy: e.y - y, team: 2, src: S.sn.D, blast: true, gun: 'grenade' });
}
function snHold() { const C = S.sn; C.hold = !C.hold; C.tip = 99; SFX.pick(); log(C.hold ? 'Дед: «Залёг. Жду.»' : 'Дед: «Пошёл.»'); }

function updateSniper(dt) {
  const C = S.sn, p = S.player; if (C.over || C.done || p.dead) return; C.tip += dt;
  { const k = 1 - Math.exp(-dt * 12); C.vx += ((p.x - C.px) / dt - C.vx) * k; C.vy += ((p.y - C.py) / dt - C.vy) * k; C.px = p.x; C.py = p.y; } snHeat(dt);
  if (C.leg > 0 && C.extra > 0 && !C.done && !S.enemies.some(e => e.roof && !e.dead)) { if ((C.gapT = (C.gapT || 0) + dt) > 14) { C.gapT = 0; C.extra--; const R = [0, 1, 2]; snRoof(R[Math.random() * 3 | 0]); log('Дед: «На крыше новый стрелок, гляди!»', 'radio'); } }
  if (C.wait > 0) { if ((C.wait -= dt) <= 0) snNext(); }
  snDed(dt); if (C.done) return;
  for (const b of C.burn) if (b.t > 0 && (b.t -= dt) <= 0) snFire(b.i);
}
function snText() {
  const C = S.sn, n = C.burn.length, L = SN_LEGS[C.leg], k = snMine(S.player.x), go = C.shells.length ? '\n• МИНОМЁТ! Уходи с этой крыши' : L && L.best !== k ? `\n• Деда лучше видно с ${SN_NAME[L.best]} крыши` : ''; if (C.leg === 3) return `Прикрой отход Деда к правым воротам${go}\n• [E] ${C.hold ? 'Деду: иди' : 'Деду: замри'}`;
  return `Прикрой Деда: схронов подожжено ${n} из 3${go}\n• ${S.enemies.some(e => e.roof && !e.dead) ? 'Луч снайпера: спрячься за стенку, выгляни и сними его' : 'Снимай тех, кто идёт к Деду'}\n• [E] ${C.hold ? 'Деду: иди' : 'Деду: замри'}`;
}
function snMarks(sx, sy) {
  const C = S.sn, D = C.D, p = S.player; if (p.dead) return;
  for (const e of S.enemies) { // луч снайпера: бледный, пока ведёт, яркий, когда замер
    if (e.dead || !e.roof || e.aimT <= 0) continue; const lock = e.aimT > SN.aim, M = e.mark; ctx.strokeStyle = lock ? 'rgba(255,60,50,.95)' : `rgba(255,70,60,${.12 + .4 * e.aimT / SN.aim})`; ctx.lineWidth = lock ? 1.5 : 1;
    ctx.beginPath(); ctx.moveTo(e.x + Math.cos(e.aim) * 9 - sx, e.y - 9 - sy); ctx.lineTo(M.x - sx, M.y - 8 - sy); ctx.stroke();
    arrowTo(e.x, e.y - 14, sx, sy, '#ff5a4a');
  }
  for (const m of C.shells) if (m.x != null && m.t <= m.on) { const q = 1 - m.t / m.on, x = m.x - sx, y = m.y - sy; ctx.fillStyle = `rgba(255,60,40,${.12 + q * .22})`; ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, 44, 34, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y, 44 * (1 - q), 34 * (1 - q), 0, 0, 7); ctx.stroke(); }
  { const h = C.heat[snMine(p.x)]; if (h > .25) { const x = Math.round(p.x - sx), y = Math.round(p.y - sy) + 4; P(ctx, '#0f1013', x - 13, y, 26, 4); P(ctx, h > .65 ? '#ff5a4a' : '#e3a13a', x - 12, y + 1, Math.round(24 * Math.min(1, h)), 2); } } // насколько крышу засекли
  if (S.scope > .3 || TOUCH && mouse.aim) { const B = snBlock(aimX() + sx, aimY() + sy + 8); if (B) { // цех или стенка на линии огня
    ctx.setLineDash([3, 3]); ctx.strokeStyle = 'rgba(255,90,74,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x - sx, p.y - 8 - sy); ctx.lineTo(B.x - sx, B.y - 8 - sy); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 2; ctx.beginPath(); for (const k of [-1, 1]) { ctx.moveTo(B.x - sx - 4, B.y - 8 - sy - 4 * k); ctx.lineTo(B.x - sx + 4, B.y - 8 - sy + 4 * k); } ctx.stroke(); } }
  if (D.dead) return; const x = Math.round(D.x - sx), y = Math.round(D.y - sy) - 31, h = D.hp / D.max, w = 26;
  if (D.x < sx || D.x > sx + VW || D.y < sy || D.y > sy + VH) arrowTo(D.x, D.y - 10, sx, sy, '#8fd08a', 'Дед');
  P(ctx, '#0f1013', x - w / 2, y, w, 5); P(ctx, h > .5 ? '#7fc77a' : h > .25 ? '#e3b341' : '#ff5a4a', x - w / 2 + 1, y + 1, Math.round((w - 2) * h), 3);
  if (C.state === 'work' && C.leg < 3) { P(ctx, '#0f1013', x - w / 2, y + 6, w, 4); P(ctx, '#e3a13a', x - w / 2 + 1, y + 7, Math.round((w - 2) * Math.min(1, C.work / SN.work)), 2); }
  if (C.duck) { P(ctx, '#0f1013', x + w / 2 + 2, y - 1, 7, 7); P(ctx, C.hold ? '#e3b341' : '#9fb7c9', x + w / 2 + 3, y, 5, 3); P(ctx, C.hold ? '#e3b341' : '#9fb7c9', x + w / 2 + 4, y + 3, 3, 2); } // щит: Дед в укрытии
  for (const e of S.enemies) if (!e.dead && e.hunt && !(e.late > 0) && (e.x < sx || e.x > sx + VW) && dist(e, D) < 260) arrowTo(e.x, e.y - 8, sx, sy, '#c9584a');
}

// ---------- Старт и конец ----------
function snStart() { if (!specialOn('sniper')) return; const snap = JSON.stringify(SAVE); SAVE.raids++; SAVE.hp = Math.max(1, Math.round(SAVE.hp)); hideScreen(); startScene('raid', { loc: 'sniper', snap }); }
const snFail = reason => missionFail(S.sn.snap, 'ДЕД НЕ ВЕРНУЛСЯ', reason, 'Живой я, живой. Приснится же такое. Чайник вон остыл. Давай ещё раз, и с крыши глаз не спускай.', 'sngo');
function snDone() {
  qState('ded').prog = 1; radioQ.length = 0; const report = raidReport(true, 'правые ворота').replace('ЭВАКУАЦИЯ', 'ПРОМЗОНА ЗАЧИЩЕНА').replace('</h1>', '</h1><div class="storyend"><b>Чистка промзоны</b><p>Все три схрона сгорели. Поговори с Дедом на базе: он ждёт с наградой.</p></div>');
  SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.extract); SAVE.hp = Math.max(1, Math.round(S.player.hp)); logRun('win'); bankCash(); arriveBase(); questComic(() => showScreen(report));
}
const sniperHTML = () => `<div class="loc sel story"><b>Чистка промзоны</b>${dangerHTML(3)}<p>Дед обходит двор и жжёт три схрона с оружием. Ты прикрываешь его с крыш из его винтовки.</p><p class="dim">Винтовку и патроны даёт Дед, твои не тратятся. Возьми аптечки: снайперы бьют больно, а засиженную крышу накроют из миномёта.</p></div>`;
// проверка без прохождения: адрес игры с ?test=sniper. Настоящее сохранение не меняется
function snTest() {
  writeSave = () => {}; SAVE = JSON.parse(JSON.stringify(SAVE)); SAVE.prologue = true;
  for (const id of LINE) { if (id === 'purge') break; qState(lineGiver(id)).done[id] = 1; } const d = qState('ded'); delete d.done.purge; Object.assign(d, { active: true, cur: 'purge', prog: 0 }); if (SAVE.comics) delete SAVE.comics.purge;
  if (!SAVE.armor) SAVE.armor = { id: 'vest1', dur: ITEMS.vest1.dur }; if (!invCount(SAVE.backpack, 'medkit')) invAdd(SAVE.backpack, 'medkit', 2, bagSlots()); SAVE.hp = maxHP(); snStart();
}
