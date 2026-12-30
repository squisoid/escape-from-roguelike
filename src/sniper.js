// Чистка промзоны: задание Деда после аптечки. Дед обходит двор и поджигает три схрона, герой прикрывает его с крыш.
// Paul: миссия должна быть весёлой, а не наказывать («духота, сложно и не весело» про миномёт, слепые зоны и упреждение снайперов — их тут больше нет).
// Крыш три, между ними мостки, на каждой своё оружие: на левой ящик с ракетами, на средней стреляют из СВД Деда, на правой пулемётное гнездо.
// Пули летят поверх домов. СВД бьёт навылет, бочки, схроны и грузовики взрываются (snBlast), своих взрывы не задевают.
// Бандиты охотятся на Деда (e.foe), в героя бьют только снайперы на крышах: луч ведёт, замирает и бьёт туда, где герой был. Стенки закрывают от них (snStop).
// Дед работает и идёт под огнём; [E] — замереть в укрытии или идти дальше. Без попаданий и он, и герой сами приходят в себя.
// Своё оружие и патроны не тратятся: оружие миссии лежит в S.sn.gun. Провал — погиб герой или Дед; сохранение возвращается (S.sn.snap).

SPECIAL.sniper = { g: 'ded', name: 'Чистка', at: 'left:65%;top:36%' };
MUSIC.TRACKS.sniper = 'zone';

// ---------- Настройка ----------
const SN = { W: 64, H: 30, roof: 25, hp: 240, dmg: .08, duck: .5, work: 13, aim: 2.4, lock: .35, shot: .5, vel: 1.4, gun: 2, blast: 78, rpgT: 9, truck: 3 };
// dmg — доля урона по Деду, duck — ещё меньше, когда он залёг; shot — урон снайпера, vel — во сколько раз его пуля быстрее; gun — множитель урона героя;
// blast — радиус взрывов; rpgT — через сколько секунд в ящике новая ракета; truck — сколько попаданий СВД держит грузовик
const SN_GATE = { left: [2, 21], right: [61, 21], top1: [23, 2], top2: [46, 2], left2: [2, 10], right2: [61, 10] };
const SN_FROM = { left: 'слева, из ворот', right: 'справа, из ворот', top1: 'сверху, между цехами', top2: 'сверху, между цехами', left2: 'слева, через пролом', right2: 'справа, через пролом' };
const SN_MINE = [3, 24, 45], SN_MW = 16; // свои крыши: левый край и ширина
const SN_ROOFS = [[5, 2, 11], [29, 2, 12], [50, 2, 10]]; // x, y, ширина; высота у всех 6 клеток
// этапы: куда идёт Дед, патруль на его пути, кто сбегается к схрону, на каких крышах снайперы
const SN_LEGS = [
  { at: [8, 13], idle: [[14, 13, 'pm'], [6, 14, 'toz'], [11, 21, 'pm']], wave: [['left2', 'pm', 'mp133', 'pm', 'toz'], ['top1', 'kedr', 'pm', 'pm']], roofs: [] },
  { at: [34, 13], idle: [[25, 13, 'kedr'], [36, 14, 'toz'], [31, 20, 'pm']], wave: [['top1', 'ak74', 'pm', 'pm', 'kedr'], ['top2', 'kedr', 'mp133', 'pm', 'pm']], roofs: [1], trucks: ['right'] },
  { at: [56, 13], idle: [[48, 13, 'ak74'], [54, 14, 'kedr'], [45, 21, 'mp133']], wave: [['right2', 'ak74', 'kedr', 'pm', 'pm'], ['top2', 'ak74', 'mp133', 'pm', 'pm']], roofs: [0], trucks: ['left'] },
  { at: [62, 21], idle: [], wave: [['right2', 'ak74', 'kedr', 'pm', 'mp133', 'pm', 'kedr'], ['top2', 'ak74', 'pm', 'mp133', 'pm', 'kedr', 'pm'], ['left', 'ak74', 'pm', 'pm', 'kedr', 'pm']], roofs: [1], trucks: ['right', 'left'], boss: 'right' },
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
  for (const q of m.tops) blocks(m, q.x, q.y, q.w, q.h, q.mat);
  for (const [x, y, w, h, b] of [[17, 10, 5, 2, 'cr'], [27, 16, 6, 2, 'cu'], [36, 16, 5, 2, 'cg'], [41, 10, 5, 2, 'cg'], [4, 16, 5, 2, 'cu'], [53, 16, 6, 2, 'cr'], [28, 11, 2, 3, 'cu']]) blocks(m, x, y, w, h, b);
  // крыши героя: по ним ходят, край держит низкий парапет, между крышами мостки в две доски
  m.mine = SN_MINE.map((x, i) => ({ x, y: roof, w: SN_MW, h: 9, fl: 2, mat: i === 1 ? 'brick' : 'wall', look: 'depot', bare: true }));
  blocks(m, 0, roof, W, H - roof, 'low');
  for (const x of SN_MINE) { gap(m, x + 1, roof + 1, SN_MW - 2, 3); for (const d of [3, 10]) blocks(m, x + d, roof + 1, 3, 1, 'brick'); }
  for (const x of [SN_MINE[0], SN_MINE[1]]) gap(m, x + SN_MW - 1, roof + 2, SN_MINE[1] - SN_MINE[0] - SN_MW + 2, 2);
  for (const L of SN_LEGS.slice(0, 3)) { const o = obj(m, 'decor', L.at[0], L.at[1] - 2, { spr: OBJ.b_crates ? 'b_crates' : 'd_pallets' }); o.x += T / 2; blocks(m, L.at[0], L.at[1] - 2, 2, 1, 'o'); (m.caches = m.caches || []).push(o); }
  for (const [spr, x, y] of [['d_tires', 26, 8], ['d_pipes', 13, 10], ['d_pallets', 48, 10], ['d_transformer', 60, 6], ['d_tires', 40, 19], ['d_pallets', 21, 18], ['d_dumpster', 33, 19], ['d_pallets', 10, 19], ['d_sandbags', 57, 19]]) if (OBJ[spr]) obj(m, 'decor', x, y, { spr });
  // бочки с горючим там, где бандиты бегут толпой
  for (const [x, y] of [[4, 10], [6, 20], [11, 14], [23, 6], [24, 14], [30, 14], [38, 14], [46, 5], [48, 12], [52, 14], [59, 10], [58, 19], [35, 20], [18, 20]]) if (!solidAt(m, x, y)) obj(m, 'barrel', x, y, { v: 1 });
  // своё оружие на крайних крышах
  m.rpg = { x: (SN_MINE[0] + 8) * T, y: (roof + 2) * T + 12, spr: 'h_rpg' }; m.nest = { x: (SN_MINE[2] + 7.5) * T, y: (roof + 2) * T + 14, spr: 'h_nest' };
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
    const o = S.m.rpg; snPic(S.sn.rpgT > 0 ? 'h_ammo' : 'h_rpg', o.x - sx, o.y - sy);
  }]);
  L.push([S.m.nest.y + 1, () => snPic('h_nest', S.m.nest.x - sx, S.m.nest.y - sy)]);
  for (const t of S.sn.wrecks) L.push([t.y, () => { ctx.save(); ctx.translate(Math.round(t.x - sx), Math.round(t.y - sy + 4)); if (t.dir < 0) ctx.scale(-1, 1); ctx.filter = 'brightness(.28) saturate(.5)'; snPic('n_ural', 0, 0); ctx.restore(); }]);
  for (const t of S.sn.trucks) L.push([t.y, () => { ctx.save(); ctx.translate(Math.round(t.x - sx), Math.round(t.y - sy + (t.stop ? 0 : Math.sin(S.t * 30) * .5))); if (t.dir < 0) ctx.scale(-1, 1); snPic('n_ural', 0, 0); if (t.hit > S.t) { ctx.globalAlpha = .5; ctx.globalCompositeOperation = 'lighter'; snPic('n_ural', 0, 0); } ctx.restore(); }]);
}

const snPic = (k, x, y) => { const i = OBJ[k]; if (i && i.width > 2) ctx.drawImage(i, x - i.width / 4, y - i.height / 2, i.width / 2, i.height / 2); };

// ---------- Начало ----------
function snSetup(snap) {
  const p = S.player; S.timer = S.timer0 = 30 * 60; p.aim = -Math.PI / 2;
  const D = mkAlly(Object.assign({}, SQUAD[2], { hp: SN.hp, dmg: .3 }), SN_GATE.left[0] * T + 8, 21 * T + 12, { aim: 0 });
  S.allies = [D]; S.sn = { snap, D, leg: -1, hold: false, work: 0, state: 'go', calm: 9, wait: 7, burn: [], extra: 2, trucks: [], wrecks: [], shots: [], rpgT: 0, kills: 0, combo: 0, comboT: 0, hurtT: 0, hp: p.hp, guns: { svd: { id: 'svd', mag: 10, mods: { sight: 'pso' } }, pkm: { id: 'pkm', mag: 100, mods: {} }, rpg: { id: 'rpg', mag: 1, mods: {} } }, gun: null, tip: 0 }; S.sn.gun = S.sn.guns.svd; syncHand();
  for (const L of SN_LEGS) for (const [x, y, w] of L.idle) snAdd(x, y, w, { sight: 130 });
  log('Дед: «Я у ворот. Бей по бочкам, их тут полно! На левой крыше у меня ящик с ракетами, на правой пулемёт. Гуляй!»', 'radio');
}
function snAdd(tx, ty, w, o = {}) {
  const e = mkEnemy({ tx, ty, w }, 'raid'); Object.assign(e, { foe: S.sn.D, foeT: 1e9, pack: null }, o); if (e.crew) e.crew = null; S.enemies.push(e); return e;
}
const snAlive = () => S.enemies.filter(e => !e.dead);
function snWave(L) {
  const C = S.sn, D = C.D, dirs = [];
  for (const [g, [gate, ...guns]] of L.wave.entries()) { // вторая группа отстаёт на 6 секунд
    dirs.push(SN_FROM[gate]); const [gx, gy] = SN_GATE[gate], n = moreFoes(guns.length);
    for (let i = 0; i < n; i++) snAdd(gx + (gx < 5 ? i % 2 : gx > 58 ? -(i % 2) : i % 3), gy + (gx < 5 || gx > 58 ? (i % 3) - 1 : 0), guns[i % guns.length], { hunt: true, spd: 1.35, state: 'search', last: { x: D.x, y: D.y }, late: (i / 3 | 0) * 2.2 + i % 3 * .25 + g * 5 });
  }
  if (L.boss) { const [x, y] = SN_GATE[L.boss], e = snAdd(x - 2, y, 'rpk', { hunt: true, spd: .85, state: 'search', last: { x: D.x, y: D.y }, bname: 'Пулемётчик', hp: 300, max: 300 }); e.armor = { id: 'vest2', dur: ITEMS.vest2.dur }; e.dmgMul *= .7; }
  for (const k of L.roofs) snRoof(k); (L.trucks || []).forEach((g, i) => snTruck(g, 3 + i * 7));
  log(`Дед: «Идут! ${dirs.join('; ').replace(/^./, c => c.toUpperCase())}!${L.boss ? ' Бегом на правую крышу, к пулемёту!' : ''}»`, 'radio');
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
// снайпер на крыше: водит лучом, замирает и бьёт туда, где герой был в этот миг. За стенкой он ждёт, держа угол
function snShooter(e, dt) {
  const p = S.player; e.cool -= dt; const hid = snHidden(e, p); e.aimT += dt; if (hid && e.aimT < SN.aim + .01) e.aimT = Math.min(e.aimT, SN.aim * .55); const q = e.aimT; raiseTo(e, q > 0, dt);
  if (q < SN.aim) { e.mark = { x: p.x, y: p.y }; turnTo(e, Math.atan2(e.mark.y - e.y, e.mark.x - e.x), dt, 8); }
  if (q > 0 && (e.gl = (e.gl || 0) - dt) <= 0) { e.gl = .35; S.parts.push({ k: 'glint', x: e.x + Math.cos(e.aim) * 9, y: e.y, z: 11, t: .16 }); }
  if (q >= SN.aim + SN.lock) {
    const M = e.mark, n = S.bullets.length; e.aim = Math.atan2(M.y - e.y, M.x - e.x); fire(e, e.aim, WEAPONS.svd, .004); e.weapon.mag = 10; e.aimT = -1.2 - Math.random() * 1.4;
    for (const b of S.bullets.slice(n)) { b.vx *= SN.vel; b.vy *= SN.vel; }
  }
}
// что держит пулю поверх домов: стенки на крыше героя (от снайперов), бочка, грузовик
function snStop(b, tx, ty) {
  if (b.src !== S.player) return ty >= SN.roof && bulletSolid(S.m, tx, ty);
  const o = S.m.objs.find(o => isFuel(o) && Math.abs(b.x - o.x) < 7 && b.y > o.y - 20 && b.y < o.y + 2); if (o) { lightBarrel(o, S.player, b.gun, .02); return true; }
  const t = S.sn.trucks.find(t => Math.abs(b.x - t.x) < 44 && b.y > t.y - 42 && b.y < t.y); if (t) { snTruckHit(t, b.gun === 'svd' ? 1 : .12); return true; }
  return false;
}
function snHidden(e, p) { const n = 60; for (let i = 1; i < n; i++) { const Y = p.y + (e.y - p.y) * i / n; if (Y < SN.roof * T) return false; if (bulletSolid(S.m, (p.x + (e.x - p.x) * i / n) / T | 0, Y / T | 0)) return true; } return false; }

// ---------- Взрывы, ракета, грузовик ----------
// взрыв от рук героя: шире обычного и сквозь стены. Зовётся из explode
function snBlast(x, y) {
  S.shake = Math.min(8, S.shake + 2); for (let i = 0; i < 5; i++) { const a = Math.random() * 6.3, d = 14 + Math.random() * 26; S.parts.push({ k: 'flash', cls: 'boom', lr: 90, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * .7, t: .14 + i * .03, a: 0, z: 0 }); }
  for (const e of snAlive()) { const d = Math.hypot(e.x - x, e.y - y); if (d < SN.blast) { const a = Math.atan2(e.y - y, e.x - x); damage(e, e.boss || e.max > 200 ? 160 : 400, { vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, team: 0, src: S.player, gun: 'grenade', blast: true }); } }
  for (const o of S.m.objs) if (isFuel(o) && Math.hypot(o.x - x, o.y - y) < SN.blast) lightBarrel(o, S.player, 'grenade', .12 + Math.random() * .12);
  for (const t of S.sn.trucks.slice()) if (Math.hypot(t.x - x, t.y - 14 - y) < SN.blast + 20 && !t.dead) snTruckHit(t, 9);
}
function snRocket() {
  const C = S.sn, p = S.player, x = aimX() + S.cx, y = aimY() + S.cy + 8, a = p.aim; C.shots.push({ x: p.x + Math.cos(a) * 20, y: p.y - GUN_Y + Math.sin(a) * 20, tx: x, ty: y, v: 180 });
  S.st.shots++; S.st.pellets++; gunSt('rpg').shots++; SFX.shot('toz'); SFX.noise(.5, 1400, .35); S.shake = 6; kickCam(-Math.cos(a) * 4, -Math.sin(a) * 4); puff(p.x - Math.cos(a) * 14, p.y - 12 - Math.sin(a) * 14, 12, '#a9a69c', 3, .5, -Math.cos(a) * 60, .7);
  C.rpgT = SN.rpgT; snTake('svd'); p.cool = .4;
}
function snTake(k) { const C = S.sn; if (C.gun === C.guns[k]) return; C.gun = C.guns[k]; S.player.reload = S.player.raise = 0; syncHand(); SFX.pick(); }
// что в руках: у гнезда пулемёт, у ящика ракета, иначе винтовка
function snArms(dt) {
  const C = S.sn, p = S.player, near = (o, r) => Math.hypot(o.x - p.x, o.y - 6 - p.y) < r; C.rpgT -= dt; C.guns.pkm.mag = 100;
  if (near(S.m.nest, 24)) snTake('pkm'); else if (C.gun === C.guns.pkm) snTake('svd');
  if (C.rpgT <= 0 && C.gun === C.guns.svd && near(S.m.rpg, 24)) { snTake('rpg'); log('Ракета в стволе. Бей в самую гущу или по грузовику', 'acc'); }
  for (const q of C.shots.slice()) {
    q.v = Math.min(420, q.v + 900 * dt); const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy), v = q.v * dt; q.a = Math.atan2(dy, dx); puff(q.x, q.y, 2, '#b9b4a8', 2, .5, 0, .5);
    if (d <= v) { C.shots.splice(C.shots.indexOf(q), 1); explode(q.tx, q.ty, S.player, { gun: 'rpg' }); } else { q.x += dx / d * v; q.y += dy / d * v; }
  }
}
// грузовик с бандитами: влетает в ворота, тормозит у Деда и высаживает всех. Взорвать раньше — минус все разом
function snTruck(gate, wait) { S.sn.trucks.push({ gate, wait, dir: gate === 'left' ? 1 : -1, x: gate === 'left' ? -60 : SN.W * T + 60, y: 22 * T + 12, hp: SN.truck, n: moreFoes(6), v: 105 }); }
function snTruckHit(t, n) {
  const C = S.sn; if (t.dead) return; t.hp -= n; t.hit = S.t + .07; SFX.tone(700, .08, .08, 'square', 300); for (let k = 0; k < 6; k++) S.parts.push({ k: 'spark', x: t.x + (Math.random() - .5) * 50, y: t.y, z: 18, vx: (Math.random() - .5) * 120, vy: (Math.random() - .5) * 60, vz: 60, t: .4 });
  if (t.hp > 0) return; t.dead = true; C.trucks.splice(C.trucks.indexOf(t), 1); const inside = t.stop ? 0 : t.n; S.kills += inside; if (!REPLAY) { SAVE.kills += inside; gainExp(EXP.kill * inside); }
  t.y0 = S.t; C.wrecks.push(t); // остов догорает на месте
  S.m.objs.push({ type: 'firebarrel', x: t.x, y: t.y - 8, hidden: true });
  for (const [dx, dy] of [[0, -12], [-30, -6], [28, -8]]) explode(t.x + dx, t.y + dy, S.player, { gun: 'grenade' }); S.slow = .35; log(inside ? 'Дед: «Вот это фейерверк! Весь кузов!»' : 'Дед: «Красиво горит!»', 'radio');
}
function snTrucks(dt) {
  const C = S.sn, D = C.D;
  for (const t of C.trucks) {
    if (t.wait > 0) { if ((t.wait -= dt) <= 0) log(`Дед: «Грузовик ${t.gate === 'left' ? 'слева' : 'справа'}! Рви его, пока не выгрузились!»`, 'radio'); continue; }
    if (t.stop) { t.stop += dt; if (t.n > 0 && t.stop > .6) { t.stop = .25; t.n--; snAdd(clamp((t.x - t.dir * 52) / T | 0, 1, SN.W - 2), 21 + t.n % 2, ['ak74', 'pm', 'kedr', 'pm'][t.n % 4], { hunt: true, spd: 1.3, state: 'search', last: { x: D.x, y: D.y } }); } continue; }
    const to = clamp(D.x - t.dir * 150, 110, SN.W * T - 110), left = (to - t.x) * t.dir; if (left < 4) { t.stop = .01; continue; } t.x += t.dir * Math.min(t.v, 30 + left * 1.5) * dt; if (Math.random() < dt * 14) puff(t.x - t.dir * 46, t.y, 3, '#8a8478', 3, .5, -t.dir * 20, .5);
  }
}
// серии: несколько убитых подряд. Ради них и бочки, и толпы
function snCombo(dt) {
  const C = S.sn, p = S.player, n = S.kills - C.kills; C.kills = S.kills; if (C.comboT > 0 && (C.comboT -= dt) <= 0) { C.best = Math.max(C.best || 0, C.combo); C.combo = 0; }
  if (n > 0) { C.combo += n; C.comboT = 2.2; if (C.combo > 1) { C.show = S.t + 1.6; SFX.tone(420 + Math.min(12, C.combo) * 70, .12, .07, 'triangle', 900); } if (n >= 2) S.slow = Math.max(S.slow || 0, .22); if (n >= 3) bark(C.D, null, ['Ух! Разом!', 'Во даёт!', 'Так их!', 'Снайпер от бога!'][Math.random() * 4 | 0]); }
  if (p.hp < C.hp) C.hurtT = S.t; if (S.t - C.hurtT > 5 && !p.bleed) p.hp = Math.min(p.max, p.hp + 7 * dt); C.hp = p.hp;
}

// ---------- Дед ----------
// враг, который Деда видит: пока такой есть, Дед стоит в укрытии и отстреливается
const snThreat = D => { let b = null, bd = 210; for (const e of S.enemies) { if (e.dead || e.roof || e.late > 0 || e.state === 'idle' && dist(e, D) > 90) continue; const d = dist(e, D); if (d < bd && shotClear(S.m, D.x, D.y - 2, e.x, e.y - 2)) { b = e; bd = d; } } return b; };
function snHit(a, dmg, b) {
  const C = S.sn; if (C.over || C.done || b.blast) return; a.hp -= dmg * SN.dmg * diff().dmg * (C.duck ? SN.duck : 1); a.flash = .08; a.hurtT = S.t; SFX.hit(); bloodDecal(S.ground, a.x + b.vx * .02, a.y + b.vy * .02, false);
  if (a.hp < a.max * .4 && !C.cry) { C.cry = true; bark(a, null, 'Зажали меня!'); log('Дед: «Зажали! Сними их с меня, сынок!»', 'radio'); }
  if (a.hp <= 0) { a.hp = 0; a.dead = true; bloodDecal(S.ground, a.x, a.y - 3, true); snOver('Дед погиб.'); }
}
function snOver(reason) { const C = S.sn, s = S; if (C.over) return; C.over = true; radioCut(); setTimeout(() => { if (S === s && !S.player.dead) showDeath(reason); }, 1400); }
function snDed(dt) {
  const C = S.sn, D = C.D, L = SN_LEGS[C.leg]; D.flash -= dt; D.cool -= dt; D.repath -= dt; D.moving = false;
  if (D.reload > 0 && (D.reload -= dt) <= 0) D.weapon.mag = magOf(D.weapon);
  const e = snThreat(D); C.calm = e ? 0 : C.calm + dt; C.duck = C.hold;
  if (S.t - D.hurtT > 3) D.hp = Math.min(D.max, D.hp + 12 * dt); if (D.hp > D.max * .7) C.cry = false;
  raiseTo(D, !!e && D.reload <= 0, dt);
  if (e) {
    turnTo(D, Math.atan2(e.y - D.y, e.x - D.x), dt, 8); const wd = WEAPONS[D.weapon.id];
    if (D.raise > .8 && D.cool <= 0 && D.reload <= 0) { if (D.weapon.mag > 0) { fire(D, D.aim, wd, wd.spread * 1.5 + .06); D.weapon.mag--; D.cool = wd.rate * 3 + Math.random() * .8; alertEnemies(D.x, D.y, 150); } else D.reload = wd.reload; }
  }
  if (!L || C.hold) return;
  const gx = L.at[0] * T + 8, gy = L.at[1] * T + 12;
  if (C.state === 'go') {
    const last = C.leg === 3; if (goTo(D, gx, gy, (last ? 62 : 72) * (e ? .7 : 1), dt)) { if (last) { C.done = true; snDone(); return; } C.state = 'work'; C.work = 0; snWave(L); }
    D.anim += dt * 9; if (!e && D.walkA != null) turnTo(D, D.walkA, dt, 8);
  } else { if (!e) turnTo(D, -Math.PI / 2, dt, 6); C.work += dt; if (C.work >= SN.work) { C.burn.push({ i: C.leg, t: 4.5 }); snNext(); } }
}
function snNext() {
  const C = S.sn; C.leg++; C.state = 'go'; const say = ['Пошёл к левому схрону. Не скучай там.', 'Горит! Иду ко второму. Слышу мотор, гляди на дорогу!', 'И этот готов! Остался правый.', 'Всё, ухожу через правые ворота! Дай им жару!'][C.leg]; log(`Дед: «${say}»`, 'radio');
  if (C.leg === 3) snWave(SN_LEGS[3]);
}
// схрон занимается не сразу: Дед успевает отойти
function snFire(i) {
  const o = S.m.caches[i], x = o.x, y = o.y; S.shake = 4; boomFx(x, y); SFX.boom(hear(x, y, 1400));
  snBlast(x, y); S.m.objs.splice(S.m.objs.indexOf(o), 1); for (const k of [-8, 8]) S.m.objs.push(Object.assign({}, o, { type: 'firebarrel', spr: undefined, x: x + k, hidden: true }));
  const l = { x, y: y - 6, r: 120, c: '255,140,50', flick: true, gy: y }; l.poly = lightPoly(l); S.lights.push(l);
}
function snHold() { const C = S.sn; C.hold = !C.hold; C.tip = 99; SFX.pick(); log(C.hold ? 'Дед: «Залёг. Жду.»' : 'Дед: «Пошёл.»'); }

function updateSniper(dt) {
  const C = S.sn, p = S.player; if (C.over || C.done || p.dead) return; C.tip += dt;
  snCombo(dt); snArms(dt); snTrucks(dt);
  if (C.leg > 0 && C.extra > 0 && !C.done && !S.enemies.some(e => e.roof && !e.dead)) { if ((C.gapT = (C.gapT || 0) + dt) > 18) { C.gapT = 0; C.extra--; const R = [0, 1, 2]; snRoof(R[Math.random() * 3 | 0]); log('Дед: «На крыше новый стрелок, гляди!»', 'radio'); } }
  if (C.wait > 0) { if ((C.wait -= dt) <= 0) snNext(); }
  snDed(dt); if (C.done) return;
  for (const b of C.burn) if (b.t > 0 && (b.t -= dt) <= 0) snFire(b.i);
}
function snText() {
  const C = S.sn, n = C.burn.length, tr = C.trucks.some(t => !(t.wait > 0)), sn = S.enemies.some(e => e.roof && !e.dead);
  return (C.leg === 3 ? 'Прикрой отход Деда к правым воротам' : `Прикрой Деда: схронов подожжено ${n} из 3`) + (tr ? '\n• Взорви грузовик!' : '') + (sn ? '\n• Снайпер на крыше: луч замер — отойди' : '') + (tr || sn ? '' : '\n• Левая крыша: ракеты, правая: пулемёт') + `\n• [E] ${C.hold ? 'Деду: иди' : 'Деду: замри'}`;
}
function snMarks(sx, sy) {
  const C = S.sn, D = C.D, p = S.player; if (p.dead) return;
  for (const e of S.enemies) { // луч снайпера: бледный, пока ведёт, яркий, когда замер
    if (e.dead || !e.roof || e.aimT <= 0) continue; const lock = e.aimT > SN.aim, M = e.mark; ctx.strokeStyle = lock ? 'rgba(255,60,50,.95)' : `rgba(255,70,60,${.12 + .4 * e.aimT / SN.aim})`; ctx.lineWidth = lock ? 1.5 : 1;
    ctx.beginPath(); ctx.moveTo(e.x + Math.cos(e.aim) * 9 - sx, e.y - 9 - sy); ctx.lineTo(M.x - sx, M.y - 8 - sy); ctx.stroke();
    arrowTo(e.x, e.y - 14, sx, sy, '#ff5a4a');
  }
  for (const q of C.shots) { ctx.save(); ctx.translate(q.x - sx, q.y - sy); ctx.rotate(q.a || 0); const i = OBJ.h_rocket; if (i) ctx.drawImage(i, -i.width / 4, -i.height / 4, i.width / 2, i.height / 2); disc(ctx, -12, 0, 3, '#ffb04a'); disc(ctx, -11, 0, 1.5, '#fff3c0'); ctx.restore(); }
  if (C.rpgT <= 0 && C.gun !== C.guns.rpg) arrowTo(S.m.rpg.x, S.m.rpg.y - 10, sx, sy, '#e3b341'); if (C.gun !== C.guns.pkm) arrowTo(S.m.nest.x, S.m.nest.y - 14, sx, sy, '#e3b341');
  for (const t of C.trucks) if (!(t.wait > 0)) { arrowTo(t.x, t.y - 44, sx, sy, '#ff9a4a'); const w = 40, x = Math.round(t.x - sx) - w / 2, y = Math.round(t.y - sy) - 56; P(ctx, '#0f1013', x, y, w, 4); P(ctx, '#ff9a4a', x + 1, y + 1, Math.round((w - 2) * Math.max(0, t.hp) / SN.truck), 2); }
  if (C.show > S.t && C.combo > 1) { const k = Math.min(1, (C.show - S.t) * 2), z = 16 + Math.min(14, C.combo * 2); ctx.save(); ctx.globalAlpha = k; ctx.font = `bold ${z}px "Press Start 2P", monospace`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#15110d'; ctx.fillStyle = C.combo > 4 ? '#ff6a3a' : '#ffd23a'; const x = VW / 2, y = VH * .24; ctx.strokeText('×' + C.combo, x, y); ctx.fillText('×' + C.combo, x, y); ctx.restore(); }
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
const sniperHTML = () => `<div class="loc sel story"><b>Чистка промзоны</b>${dangerHTML(2)}<p>Дед обходит двор и жжёт три схрона с оружием. Ты прикрываешь его с крыш из его винтовки.</p><p class="dim">Оружие даёт Дед, твоё не тратится. На левой крыше ящик с ракетами, на правой пулемёт. Бочки и грузовики отлично взрываются.</p></div>`;
// проверка без прохождения: адрес игры с ?test=sniper. Настоящее сохранение не меняется
function snTest() {
  writeSave = () => {}; SAVE = JSON.parse(JSON.stringify(SAVE)); SAVE.prologue = true;
  for (const id of LINE) { if (id === 'purge') break; qState(lineGiver(id)).done[id] = 1; } const d = qState('ded'); delete d.done.purge; Object.assign(d, { active: true, cur: 'purge', prog: 0 }); if (SAVE.comics) delete SAVE.comics.purge;
  if (!SAVE.armor) SAVE.armor = { id: 'vest1', dur: ITEMS.vest1.dur }; if (!invCount(SAVE.backpack, 'medkit')) invAdd(SAVE.backpack, 'medkit', 2, bagSlots()); SAVE.hp = maxHP(); snStart();
}
