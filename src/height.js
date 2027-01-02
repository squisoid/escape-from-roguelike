// Высота: штурм трёх линий окопов и бункера с огнемётом.
// Бруствер держит пули снаружи (flStop), а струя льётся через него и растекается по дну траншеи за углы (flIgnite). Кто загорелся, бросает оружие, бежит и поджигает соседей.
// Ходы (stage): 0 первая траншея, 1 вторая и пулемёт, 2 контратака с отсчётом, 3 двор бункера и три амбразуры, 4 комендант, 5 поджечь снаряды, 6 бежать до взрыва, 7 победа.
// В сюжете её нет: это бонус альбома (album.js, строка с bonus), поэтому задания у неё нет и запускается она только оттуда.
// Возврат — heightCp { save, kills, stage } после каждой взятой линии. Провал — погиб; сохранение возвращается (S.fl.snap). Проверка: ?test=height

MUSIC.TRACKS.height = 'military';
LOOKS.guards.height = LOOKS.guards.grom;
LOOKS.bosses.height = { mask: '#2a2c2a', goggles: '#1c1e1c', skin: '#b88a64', top: '#5c5a48', camo: '#4a4838', vest: '#2a2a24', vest2: '#8a5a24', pants: '#4a4838', boots: '#15140f' };
HUNT.height = { name: 'Комендант', say: 'Огнемётчик? Ко мне его, живого! Хотя нет.', hp: 420, w: 'pkm', helm: 'helm3', mods: {}, acc: .9, spd: .85, nades: 0, sight: 260, loot: [['medkit', 2], ['a762bp', 40]],
  crew: { name: 'Окопник', w: ['ak74', 'kedr', 'aks74u', 'mp133'], hp: 55, acc: 1.6, armor: null, helm: 'helm1', nades: 0, mods: {}, say: ['Лезут! К брустверу!', 'Огнемёт! У него огнемёт!', 'Не подпускай его!', 'Держать траншею!'], loot: [['a545', 30, .5], ['bandage', 2, .4], ['medkit', 1, .2]] } };
const FL = { W: 128, H: 36, tank: 100, use: 10, hold: 60, run: 18, bx: 94, by: 4, bw: 22, bh: 10, door: 101, mgDmg: 7, pass: 60 };
// tank и use — запас огнесмеси и расход в секунду; hold — контратака, run — до взрыва бункера; bx–bh — бункер в клетках, door — первая из трёх клеток двери; pass — сколько пуля из окопа летит над своим бруствером
const FL_SLIT = [97.4, 107.5, 112.6]; // амбразуры, в клетках
const FL_IMG = ['fl_bunker', 'fl_wall', 'fl_floor', 'fl_bags', 'fl_wire', 'fl_pack', 'fl_tank', 'fl_tank0', 'fl_door', 'fl_shells', 'fl_crater'];
for (const k of FL_IMG) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
for (const k of ['fl_wire', 'fl_tank', 'fl_tank0', 'fl_shells', 'fl_door']) SEE_PAST.add(k);
Object.assign(ITEMS, { flame: { name: 'Огнемёт', type: 'weapon', stack: 1, size: [5, 2], kg: 0 }, napalm: { name: 'Огнесмесь', type: 'ammo', stack: 1, size: [1, 1], kg: 0 } });
WEAPONS.flame = { cls: 'mg', kick: 0, ammo: 'napalm', mag: 100, dmg: 0, rate: .03, spread: .02, pellets: 1, auto: true, reload: 1, life: 1, snd: 1, slots: [], belt: true };
GANCH.flame = { muzzle: [212, 11], sight: [90, 8], light: [140, 30], grip: [100, 34] }; GHOLD.flame = { k: 8, g: [68, 36], f: [144, 32], out: 5 };
ICON.flame = 'img/guns/flame.png'; (GIMG.flame = new Image()).src = ICON.flame;
const FL_GLOW = cnv(32, 32); // жар на дне под огнём
[[15, 'rgba(255,90,20,.13)'], [11, 'rgba(255,120,30,.2)'], [7, 'rgba(255,170,60,.28)']].forEach(([r, c]) => disc(FL_GLOW.getContext('2d'), 16, 16, r, c));

// ---------- Карта ----------
const rnd = (a, b) => a + Math.random() * (b - a + 1) | 0, mix = a => a.slice().sort(() => Math.random() - .5);
function buildHeight() {
  const { W, H } = FL, m = newMap(W, H, ','); Object.assign(m, { name: 'Высота', tod: 'перед рассветом', ambient: .34, rain: false, seed: 4242, danger: 4 });
  m.tr = new Uint8Array(W * H); m.para = new Uint8Array(W * H); m.crater = new Uint8Array(W * H); m.digs = []; m.pits = []; const at = (x, y) => y * W + x, ramp = new Set();
  for (let i = 0; i < 70; i++) fill(m, rnd(0, W), rnd(0, H), rnd(2, 6), rnd(1, 4), '"');
  blocks(m, 0, 0, W, 2, 'fence'); blocks(m, 0, H - 2, W, 2, 'fence'); blocks(m, 0, 0, 1, H, 'fence'); blocks(m, W - 1, 0, 1, H, 'fence');
  const dig = (x, y, w, h, z) => { m.digs.push([x, y, w, h, z]); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) m.tr[at(i, j)] = 1; };
  // линия сверху вниз: четыре колена через одно сдвинуты на три клетки. mid — средний ряд колена, x — его левый край
  const line = (x0, z) => { const f = rnd(0, 1), L = []; for (let i = 0; i < 4; i++) { const x = x0 + ((i + f) % 2) * 3, y = 3 + i * 7; dig(x, y, 3, 7, z); L.push({ x, mid: y + 2 }); if (i) dig(x0, y - 1, 6, 3, z); } return L; };
  const A = line(rnd(28, 30), 1), B = line(rnd(58, 60), 2), a = rnd(0, 3), b = (a + rnd(1, 3)) % 4, c = rnd(1, 3);
  const pass = (x0, y0, xm, x1, y1, z) => { dig(x0, y0, xm - x0 + 3, 3, z); dig(xm, Math.min(y0, y1), 3, Math.abs(y1 - y0) + 3, z); dig(xm, y1, x1 - xm, 3, z); }; // ход сообщения с коленом
  pass(A[a].x + 3, A[a].mid, 46, B[b].x, B[b].mid, 2); pass(B[c].x + 3, B[c].mid, 76, 98, 24, 3); dig(96, 24, 3, 5, 3); dig(96, 26, 22, 3, 3);
  // выходы из окопов: там, где нет хода сообщения
  const open = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) ramp.add(at(i, j)); };
  for (const i of mix([0, 1, 2, 3]).slice(0, 3)) open(A[i].x - 1, A[i].mid, 1, 3); for (const i of mix([0, 1, 2, 3].filter(i => i !== a)).slice(0, 2)) open(A[i].x + 3, A[i].mid, 1, 2);
  const nest = mix([0, 1, 2, 3].filter(i => i !== b))[0]; for (const i of [0, 1, 2, 3].filter(i => i !== b && i !== nest)) open(B[i].x - 1, B[i].mid, 1, 2); for (const i of [0, 1, 2, 3].filter(i => i !== c)) open(B[i].x + 3, B[i].mid, 1, 2);
  open(84, 23, 2, 1); open(91, 23, 2, 1); open(101, 25, 3, 1); open(109, 25, 2, 1); open(114, 25, 2, 1); open(86, 27, 2, 1);
  for (let y = 2; y < H - 2; y++) for (let x = 1; x < W - 1; x++) { if (m.tr[at(x, y)]) { m.block[at(x, y)] = 0; m.ground[at(x, y)] = ','; continue; } if (ramp.has(at(x, y))) continue;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (m.tr[at(x + i, y + j)]) { m.para[at(x, y)] = 1; m.block[at(x, y)] = 'low'; } }
  // бункер: коробка, внутри стена с проходом в склад снарядов
  box(m, FL.bx, FL.by, FL.bw, FL.bh, 'wall'); blocks(m, 109, FL.by, 1, FL.bh, 'wall'); gap(m, 109, 8, 1, 3); blocks(m, 98, 7, 1, 1, 'wall'); blocks(m, 98, 10, 1, 1, 'wall'); blocks(m, 105, 7, 1, 1, 'wall'); blocks(m, 105, 10, 1, 1, 'wall');
  const put = (spr, x, y, n = 1, bl = 'o') => { const o = obj(m, 'decor', x, y, { spr, solid: false }); o.cells = n; o.x = x * T + n * T / 2; if (bl) blocks(m, x, y, n, 1, bl); return o; };
  m.shells = put('fl_shells', 111, 7, 3);
  const free = (x, y, w, h, pad = 1) => { for (let j = y - pad; j < y + h + pad; j++) for (let i = x - pad; i < x + w + pad; i++) if (!inb(m, i, j) || m.block[at(i, j)] || m.tr[at(i, j)] || m.crater[at(i, j)] || ramp.has(at(i, j)) || ramp.has(at(i - 1, j)) || ramp.has(at(i + 1, j)) || ramp.has(at(i, j + 1))) return false; return true; };
  const scatter = (x0, x1, y0, y1, n, w, h, f, pad) => { for (let k = 0; k < n * 40 && n > 0; k++) { const x = rnd(x0, x1 - w), y = rnd(y0, y1 - h); if (free(x, y, w, h, pad)) { f(x, y); n--; } } };
  const pit = (x, y) => { m.pits.push([x, y]); for (let j = y; j < y + 3; j++) for (let i = x; i < x + 5; i++) if (!((i === x || i === x + 4) && j !== y + 1)) m.crater[at(i, j)] = 1; };
  // гнездо с пулемётом перед второй линией: держит поле под огнём
  const N = B[nest]; m.nest = { x: (N.x - 3) * T + 8, y: (N.mid + 2) * T }; blocks(m, N.x - 4, N.mid + 1, 3, 1, 'low');
  scatter(9, 27, 3, 32, 6, 5, 3, pit); scatter(37, 56, 3, 32, 6, 5, 3, pit); scatter(68, 92, 3, 22, 5, 5, 3, pit); scatter(94, 118, 15, 23, 4, 5, 3, pit, 0);
  for (const [x0, x1, y0, y1, n] of [[18, 27, 3, 32, 4], [40, 55, 3, 32, 7], [68, 92, 3, 22, 4]]) scatter(x0, x1, y0, y1, n, 4, 1, (x, y) => put('fl_wire', x, y, 4, 'low'));
  for (const [x0, x1, y0, y1, n] of [[14, 27, 3, 32, 4], [37, 56, 3, 32, 5], [66, 92, 3, 22, 4], [66, 74, 24, 33, 2]]) scatter(x0, x1, y0, y1, n, 1, 1, (x, y) => put('d_hedgehog', x, y));
  scatter(10, 24, 4, 31, 1, 3, 1, (x, y) => put('d_wreck', x, y, 3)); scatter(40, 54, 4, 31, 1, 3, 1, (x, y) => put('d_wreck', x, y, 3)); scatter(70, 90, 4, 21, 2, 2, 1, (x, y) => put('d_logs', x, y, 2));
  for (const [x0, x1, y0, y1, n] of [[20, 27, 4, 31, 2], [48, 57, 4, 31, 3], [66, 80, 4, 31, 3], [94, 117, 15, 22, 2]]) scatter(x0, x1, y0, y1, n, 1, 1, (x, y) => obj(m, 'barrel', x, y, { v: 1 }), 0);
  for (const [x, y] of [[96, 5], [103, 5], [107, 12]]) obj(m, 'barrel', x, y, { v: 1 });
  // заправка, медицина, патроны
  m.tanks = []; const tank = (x, y) => m.tanks.push(Object.assign(put('fl_tank', x, y, 2, 0), { full: 0 })), med = (x, y) => cont(m, 'medbag', x, y, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }]);
  tank(7, 15); tank(A[(a + 1) % 4].x, A[(a + 1) % 4].mid - 1); tank(A[a].x, A[a].mid + 2); tank(47, Math.round((A[a].mid + B[b].mid) / 2) + 1); tank(B[b].x, B[b].mid - 1); tank(B[c].x, B[c].mid + 3); tank(78, 26); tank(92, 26); tank(106, 28); tank(100, 11);
  med(A[(a + 2) % 4].x + 2, A[(a + 2) % 4].mid); med(B[(b + 2) % 4].x + 2, B[(b + 2) % 4].mid); med(89, 24); med(113, 27); med(96, 12); cont(m, 'crate', B[b].x + 2, B[b].mid - 1, [{ id: 'grenade', n: 3 }]); cont(m, 'crate', A[a].x + 2, A[a].mid - 2, [{ id: 'grenade', n: 2 }]);
  for (const [x, y] of [[96, 9], [103, 9], [111, 11]]) m.lights.push({ x: x * T + 8, y: y * T, r: 90, c: '255,200,120', gy: y * T + 8 });
  for (const [x, y] of [[A[2].x + 4, 2], [B[1].x + 4, 33]]) obj(m, 'firebarrel', x, y, { light: { r: 70, c: '255,140,50' } });
  // гарнизон окопов: случайные места на дне
  const men = (z, n) => { const C = []; for (const [x, y, w, h, q] of m.digs) if (q === z) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) C.push([i, j]); let L = []; for (const [x, y] of mix(C)) if (L.length < n && L.every(q => Math.hypot(q[0] - x, q[1] - y) > 2.5)) L.push([x, y]); for (const [x, y] of L) enemy(m, x, y, { w: pick(HUNT.height.crew.w), guard: 'height', z }); };
  men(1, moreFoes(10)); men(2, moreFoes(14)); men(3, moreFoes(6));
  m.start = { x: 5 * T, y: 18 * T }; m.lineA = A; m.lineB = B; return m;
}

// ---------- Начало ----------
let heightCp = null; // { save, kills, stage }
function heightSetup(snap, cp) {
  const p = S.player, m = S.m; S.timer = S.timer0 = 25 * 60; p.aim = 0;
  const F = S.fl = { snap, stage: 0, t: 0, fuel: FL.tank, on: true, gun: { id: 'flame', n: 1, mag: FL.tank, mods: {} }, drops: [], fire: new Map(), said: {}, calm: 0, wave: 0, heat: 0, cut: 0, boil: 0, lamps: [] };
  S.enemies.forEach((e, i) => Object.assign(e, { z: m.enemies[i].z, dug: true, dmgMul: e.dmgMul * .65, state: 'idle', still: Math.random() < .6, aim: Math.PI }));
  const gunner = (x, y) => Object.assign(mkEnemy({ tx: 1, ty: 1, w: 'pkm', guard: 'height' }, 'raid'), { x, y, aim: Math.PI, raise: 1 });
  F.mg = [{ x: m.nest.x, y: m.nest.y - 12, gx: m.nest.x + 4, a: Math.PI, R: 300, z: 1, c: gunner(m.nest.x + 6, m.nest.y - 3) }, ...FL_SLIT.map(x => ({ x: x * T, y: 14 * T - 20, a: Math.PI / 2, R: 250, z: 3, slit: true }))];
  for (const q of F.mg) Object.assign(q, { mode: 'wait', t: 1 + Math.random(), heat: 0, src: { team: 1, bname: 'Пулемёт', x: q.x, y: q.y } });
  for (let i = 0; i < 7; i++) { const l = { x: -999, y: -999, r: .01, c: '255,140,50', gy: 0, poly: ring(i ? 70 : 90, .75), flick: true }; F.lamps.push(l); S.lights.push(l); }
  syncHand();
  if (cp) { S.kills = cp.kills; p.hp = p.max; p.bleed = false; for (const [id, n] of [['medkit', 2], ['bandage', 2]]) { const k = invCount(SAVE.backpack, id); if (k < n) invAdd(SAVE.backpack, id, n - k, bagSlots()); } flSkip(cp.stage); return; }
  log('Дед: «Вон она, высота. Три траншеи и бункер наверху. В баллонах моя смесь: жги от души, заправка ждёт в окопах.»', 'radio'); log('Держи огонь. Пули бруствер не берут, а пламя затекает внутрь', 'acc');
}
// вернулся на ход st: всё, что раньше, уже взято
function flSkip(st) {
  const F = S.fl, p = S.player, m = S.m, to = st === 1 ? { x: m.lineA[1].x + 1, y: m.lineA[1].mid } : st < 4 ? { x: m.lineB[1].x + 1, y: m.lineB[1].mid } : { x: 102, y: 27 };
  for (const e of S.enemies) if (e.z < (st === 1 ? 2 : st < 4 ? 3 : 9)) e.dead = e.gone = true; p.x = to.x * T + 8; p.y = to.y * T + 12; F.said = { fuel: 1, pit: 1 };
  for (const q of F.mg) if (q.z < (st === 1 ? 1 : st < 4 ? 3 : 9)) q.dead = true;
  F.stage = st; if (st === 2) flHold(); if (st === 4) flDoor(true);
}
const flSay = (k, t, c = 'radio') => { const F = S.fl; if (F.said[k]) return; F.said[k] = 1; log(t, c); };
const flMark = st => { heightCp = { save: gromSave(), kills: S.kills, stage: st }; log('Погибнешь дальше, начнёшь отсюда', 'acc'); };
const flCell = (x, y) => (y / T | 0) * S.m.w + (x / T | 0);
const inTrench = c => !!S.m.tr[flCell(c.x, c.y - 2)], inPit = c => !!S.m.crater[flCell(c.x, c.y - 2)];
const inBunker = (c, pad = 0) => c.x > FL.bx * T - pad && c.x < (FL.bx + FL.bw) * T + pad && c.y > FL.by * T - pad && c.y < (FL.by + FL.bh) * T + pad;

// ---------- Огнемёт ----------
function flFire() {
  const F = S.fl, p = S.player, a = p.aim; p.cool = .03;
  if (F.fuel <= 0) { if (mouse.pressed || !F.dry) { F.dry = 1; SFX.dry(); log('Баллоны пусты. Заправка: жёлтая стрелка', 'red'); } p.cool = .2; return; }
  F.dry = 0; F.fuel = Math.max(0, F.fuel - FL.use * .03); F.gun.mag = Math.ceil(F.fuel); F.hot = S.t + .12; const mz = gunPose(F.gun, a, p.raise).muz;
  for (let i = 0; i < 2; i++) { const b = a + (Math.random() - .5) * .2, t = .5 + Math.random() * .1, v = 330 + Math.random() * 50, q = { k: 'fire', x: p.x + Math.cos(a) * mz, y: p.y + Math.sin(a) * mz, z: GUN_Y, dx: 0, dy: 0, up: -4, r: 1 + Math.random() * 1.2, t, T: t, ux: Math.cos(b) * v, uy: Math.sin(b) * v }; S.parts.push(q); F.drops.push(q); }
  if (SFX.rare('flame', .09)) { SFX.noise(.28, 750, .2); SFX.noise(.2, 2400, .05, 'bandpass', 1); }
  S.shake = Math.max(S.shake, .8); if ((F.loud || 0) < S.t) { F.loud = S.t + .6; alertEnemies(p.x, p.y, 190); }
}
// капли летят над бруствером, загораются там, где упали; стена и враг их останавливают
function flDrops(dt) {
  const F = S.fl; F.drops = F.drops.filter(q => {
    const f = Math.exp(-1.6 * dt), n = Math.ceil(Math.hypot(q.ux, q.uy) * dt / 6); q.r += dt * 5;
    for (let i = 0; i < n; i++) {
      q.x += q.ux * dt / n; q.y += q.uy * dt / n; const tx = q.x / T | 0, ty = q.y / T | 0;
      if (F.stage === 5 && Math.hypot(q.x - S.m.shells.x, q.y - S.m.shells.y + 6) < 30) { F.boil += .0008; }
      for (const g of F.mg) if (!g.dead && Math.hypot(q.x - g.x, q.y - g.y - 16) < (g.slit ? 22 : 26)) flHeat(g, .03);
      if (bulletSolid(S.m, tx, ty)) { const o = S.m.objs.find(o => o.tx === tx && o.ty === ty && isFuel(o)); if (o) lightBarrel(o, S.player, 'flame', .25); q.t = Math.min(q.t, .12); flIgnite(flCell(q.x - q.ux * dt, q.y - q.uy * dt), 1); return false; }
      for (const e of S.enemies) if (!e.dead && Math.abs(e.x - q.x) < 9 && Math.abs(e.y - 2 - q.y) < 10) flCatch(e);
    }
    q.ux *= f; q.uy *= f; if (q.t > dt * 1.5) return true; flIgnite(flCell(q.x, q.y), 5); return false;
  });
}
// клетка загорелась; g — на сколько клеток огонь ещё растечётся по траншее. На открытой земле не растекается
function flIgnite(i, g) {
  const F = S.fl, m = S.m, o = F.fire.get(i); if (i < 0 || m.block[i] && m.block[i] !== 'low' || m.para[i]) return; const tr = m.tr[i] || m.ground[i] === '_';
  if (!tr) g = 0; if (o) { if (g > o.g) { o.g = g; o.s = .12; } o.t = Math.max(o.t, tr ? 3 : 1.6); return; }
  F.fire.set(i, { t: tr ? 3.6 : 2, g, s: .12 });
}
function flBlaze(dt) {
  const F = S.fl, m = S.m, p = S.player, sx = S.cx - 30, sy = S.cy - 30; let room = 210 - S.parts.length;
  for (const [i, o] of [...F.fire]) {
    o.t -= dt; if (o.t <= 0) { F.fire.delete(i); const g = S.ground.getContext('2d'); g.globalAlpha = .22; disc(g, i % m.w * T + 8, (i / m.w | 0) * T + 9, 7, '#14110e'); g.globalAlpha = 1; continue; }
    if (o.g > 0 && (o.s -= dt) <= 0) { for (const d of [1, -1, m.w, -m.w]) { const q = F.fire.get(i + d); if ((m.tr[i + d] || m.ground[i + d] === '_') && (!q || q.g < o.g - 1)) flIgnite(i + d, o.g - 1); } o.g = 0; }
    const x = i % m.w * T, y = (i / m.w | 0) * T; if (x < sx || y < sy || x > sx + VW + 60 || y > sy + VH + 60) continue;
    if (room > 0 && Math.random() < dt * 4) { const t = .3 + Math.random() * .3; S.parts.push({ k: 'fire', x: x + Math.random() * 16, y: y + 2 + Math.random() * 14, z: 1, dx: 0, dy: 0, up: 24 + Math.random() * 18, r: 1.4 + Math.random() * 2, t, T: t }); room--; }
    if (room > 60 && Math.random() < dt * .5) { S.parts.push({ k: 'puff', c: '#2b2927', a: .4, x: x + 8, y: y + 8, z: 12, dx: 4, dy: 0, up: 22, t: 1.1, T: 1.1, r: 3 }); room--; }
  }
  for (const e of S.enemies) if (!e.dead && !e.burn && F.fire.has(flCell(e.x, e.y - 2))) flCatch(e);
  // героя спасает брезентовый костюм: в огне больно, но не насмерть
  const o = F.fire.get(flCell(p.x, p.y - 2)); if (o && o.t > .4 && !p.dead) { p.hp = Math.max(Math.min(p.hp, 8), p.hp - 9 * dt); F.calm = 0; S.flash = Math.max(S.flash, .22); flSay('hot', 'Ты стоишь в огне. Отойди, он прогорит за три секунды', 'red'); }
}
// подожгли человека; командир в огне прикрывается и стреляет урывками
function flCatch(e) {
  if (e.boss) { e.hotT = S.t + 2.2; return; } if (e.burn) return; e.burn = S.t; e.state = 'combat'; e.dir = Math.random() * 6.28; S.st.hits++;
  bark(e, null, pick(['Горю! А-а-а!', 'Снимите с меня!', 'Воды! Воды!', 'А-а-а!'])); const h = hear(e.x, e.y, 400); if (SFX.rare('scream', .25)) SFX.tone(520 + Math.random() * 160, .7, .07 * h.v, 'sawtooth', 300, h.pan);
}
const flBody = (e, n) => { if (S.parts.length < 230 && Math.random() < n) { const t = .25 + Math.random() * .25; S.parts.push({ k: 'fire', x: e.x + (Math.random() - .5) * 8, y: e.y, z: 3 + Math.random() * 14, dx: 0, dy: 0, up: 30, r: 1.2 + Math.random() * 1.8, t, T: t }); } };
const flKill = e => { S.lastGun = 'flame'; damage(e, 9999, { vx: 0, vy: 0, team: 0, src: S.player, gun: 'flame', blast: true }); };
// вместо обычного поведения врага; true — остальное не нужно
function flFoe(e, dt) {
  const F = S.fl, p = S.player;
  if (e.hotT > S.t) { e.hp -= 32 * dt; flBody(e, dt * 26); if (e.hp <= 1) { flKill(e); return true; } if (S.t % 1.8 < 1) return true; }
  if (e.burn) { // мечется и поджигает тех, на кого налетел
    e.hp -= e.max * .5 * dt; flBody(e, dt * 30); e.raise = 0; e.moving = true; e.anim += dt * 14; if (Math.random() < dt * 4) e.dir += (Math.random() - .5) * 3;
    if (!moveChar(e, Math.cos(e.dir) * 92 * dt, Math.sin(e.dir) * 92 * dt)) e.dir += 1.2 + Math.random() * 2; e.aim = e.dir;
    if (Math.random() < dt * 5) flIgnite(flCell(e.x, e.y - 2), 1); for (const q of S.enemies) if (q !== e && !q.dead && !q.burn && dist(q, e) < 14) flCatch(q);
    if (e.hp <= 1) flKill(e); return true;
  }
  if (!e.dug) return false; const d = dist(e, p); if (d < 85) { e.dug = false; return false; }
  if (e.state === 'idle' || e.state === 'combat' && los(S.m, e.x, e.y - 2, p.x, p.y - 2)) return false; // своё место в окопе не бросает
  if (e.last) turnTo(e, Math.atan2(e.last.y - e.y, e.last.x - e.x), dt, 6); raiseTo(e, true, dt); e.lost = (e.lost || 0) + dt; if (e.lost > 7) { e.lost = 0; e.state = 'idle'; } return true;
}
// пуля встретила бруствер или край воронки; h — её высота над землёй
function flStop(b, h) {
  if (b.ox == null) { b.ox = b.x; b.oy = b.y; b.low = inTrench({ x: b.x, y: b.y + 10 }); } const m = S.m, i = flCell(b.x, b.y + h);
  const hit = m.para[i] && !b.mark && !(b.low && Math.hypot(b.x - b.ox, b.y - b.oy) < FL.pass) || b.team && m.crater[i] && !m.crater[flCell(b.ox, b.oy + 8)] && inPit(S.player) && (b.pit ??= Math.random() < .75);
  if (hit) { impactFx('dirt', b.x, b.y + h, 3, -b.vx * .2, -b.vy * .2, .7); SFX.impact('dirt', hear(b.x, b.y, 260)); } return !!hit;
}

// ---------- Пулемёты ----------
function flHeat(g, k) { g.heat += k; g.hotT = S.t; if (g.heat >= 1 && !g.dead) flMgDown(g); }
function flMgDown(g) {
  const F = S.fl; g.dead = true; if (F.busy === g) F.busy = null; S.kills++; chaseBang(g.x, g.y + (g.slit ? 14 : 4)); S.slow = .25; S.lights.push({ x: g.x, y: g.y, r: 60, c: '255,130,50', gy: g.y + 24, flick: true, poly: ring(60, .8) });
  const left = F.mg.filter(q => q.slit && !q.dead).length; if (g.slit) { log(left ? `Амбразура выжжена! Осталось: ${left}` : 'Все амбразуры молчат!', 'acc'); } else log('Пулемётное гнездо сожжено!', 'acc');
}
function flGuns(dt) {
  const F = S.fl, p = S.player;
  for (const g of F.mg) {
    if (g.dead) { if (S.parts.length < 200 && Math.random() < dt * 9) { const t = .5; S.parts.push({ k: 'fire', x: g.x + (Math.random() - .5) * 22, y: g.y + 2, z: 0, dx: 0, dy: 0, up: 30, r: 2, t, T: t }); } continue; }
    if (S.t - (g.hotT || 0) > 1) g.heat = Math.max(0, g.heat - .25 * dt); g.t -= dt;
    const to = Math.atan2(p.y - 9 - g.y, p.x - g.x), turn = v => { const d = angTo(g.a, to); g.a += clamp(d, -v * dt, v * dt); if (g.slit) g.a = clamp(g.a, .35, Math.PI - .35); if (g.c) g.c.aim = g.a; };
    const sees = !p.dead && F.stage >= (g.slit ? 3 : 0) && Math.hypot(p.x - g.x, p.y - g.y) < g.R && (g.slit ? p.y > 14.5 * T : p.x < g.x + 10) && (!F.busy || F.busy === g);
    if (g.mode === 'wait') { turn(1.5); if (g.t <= 0 && sees && shotClear(S.m, g.x, g.slit ? 14 * T + 4 : g.y + 12, p.x, p.y - 2)) { g.mode = 'aim'; g.t = 1; F.busy = g; SFX.tone(900, .1, .06, 'square'); } }
    else if (g.mode === 'aim') { turn(1.4); if (g.t <= 0) { g.mode = 'fire'; g.n = 14; g.sh = 0; } }
    else { turn(.3); if ((g.sh -= dt) <= 0) { g.sh = .075; flShot(g); if (--g.n <= 0) { g.mode = 'wait'; g.t = (g.slit ? 2.2 : 1.4) + Math.random(); F.busy = null; } } }
  }
}
function flShot(g) {
  const a = g.a + (Math.random() - .5) * .13, x = g.x + Math.cos(a) * 12, y = g.y + Math.sin(a) * 8, p = S.player, h = hear(g.x, g.y, 900);
  S.bullets.push({ x, y, x0: x, y0: y, up: 0, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, dmg: g.slit ? 5 : FL.mgDmg, team: 1, life: 1, gun: 'pkm', src: g.src, pen: .2, hi: g.slit ? 24 : 14, far: Math.max(40, Math.hypot(p.x - x, p.y - 9 - y)), fly: 0 });
  SFX.shot('pkm', { v: h.v * .8, pan: h.pan, muff: false }); S.parts.push({ k: 'flash', cls: 'mg', lr: 60, x, y, t: .05, a, z: 0 });
}
// пули героя по пулемётчику и взрывы рядом
function flHit(b) { if (b.team !== 0) return false; for (const g of S.fl.mg) if (!g.dead && Math.abs(b.x - g.x) < (g.slit ? 15 : 9) && Math.abs(b.y - g.y) < 9) { flHeat(g, g.slit ? .05 : .09); S.hitT = .12; return true; } return false; }
function flBlast(x, y, own) { const F = S.fl; if (own.team) return; for (const g of F.mg) if (!g.dead && Math.hypot(g.x - x, g.y + (g.slit ? 20 : 8) - y) < 46) flHeat(g, g.slit ? .5 : 1); if (F.stage === 5 && dist({ x, y }, S.m.shells) < 60) F.boil = 1; if (!inBunker({ x, y }) || F.stage > 3) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) flIgnite(flCell(x + i * T, y + j * T), 2); }

// ---------- Ход боя ----------
function updateHeight(dt) {
  const F = S.fl, p = S.player, m = S.m; F.t += dt; flDrops(dt); flBlaze(dt); flGuns(dt); flLamps(dt);
  if (S.parts.length > 280) S.parts = S.parts.filter((q, i) => i >= S.parts.length - 280 || q.ux != null);
  F.cut = clamp(F.cut + (inBunker(p) ? 5 : -5) * dt, 0, 1); if (p.dead) return;
  if (p.hp < (F.hp ?? p.hp) - .5) F.calm = 0; else F.calm += dt; if (F.calm > 3 && !p.bleed && p.hp < p.max * .8) p.hp += 10 * dt; F.hp = p.hp; // в затишье приходит в себя
  for (const o of m.tanks) { o.full -= dt; o.spr = o.full > 0 ? 'fl_tank0' : 'fl_tank'; if (o.full > 0 || F.fuel > 92 || Math.hypot(o.x - p.x, (o.y - 4 - p.y) * 1.3) > 24) continue; o.full = 14; F.fuel = F.gun.mag = FL.tank; F.dry = 0; SFX.reload(); SFX.noise(.6, 1800, .12, 'bandpass', 2); log('Баллоны полные', 'acc'); }
  if (F.fuel < 30) flSay('fuel', 'Смесь кончается. Полные баллоны отмечены жёлтой стрелкой', 'acc'); if (inPit(p)) flSay('pit', 'Воронка укрывает от пуль', 'acc');
  const alive = z => S.enemies.filter(e => !e.dead && e.z === z).length, A = m.lineA[1].x;
  if (F.stage === 0) { if (p.x > (A - 12) * T) flSay('near', 'Кира: «Подойди шагов на десять и заливай прямо через бруствер. За угол огонь сам дотечёт.»'); if (!alive(1)) { F.stage = 1; radioCut(); log('Дед: «Первая наша! Дальше поле под пулемётом. Иди ходом сообщения, он выведет ему в бок.»', 'radio'); flMark(1); } return; }
  if (F.stage === 1) { if (!alive(2) && F.mg[0].dead) { F.stage = 2; radioCut(); flMark(2); flHold(); } return; }
  if (F.stage === 2) {
    if (!flNear()) return; F.hold -= dt; const n = Math.floor((FL.hold - F.hold) / 9); if (n >= F.wave && F.wave < 6) { F.wave++; flWave(moreFoes(3 + (F.wave > 2 ? 1 : 0))); if (F.wave === 3) flSay('w3', 'Кира: «Ещё идут! Поджигай проходы, через огонь они не сунутся!»'); }
    if (F.hold <= 0) { F.stage = 3; radioCut(); log('Дед: «Захлебнулись! Теперь бункер. Три амбразуры, и каждую надо выжечь. Подойди вплотную и лей прямо в щель.»', 'radio'); flMark(3); } return;
  }
  if (F.stage === 3) { if (F.mg.every(g => g.dead)) { F.doorT = (F.doorT || 0) + dt; if (F.doorT > 1.2) { flDoor(); flMark(4); } } return; }
  if (F.stage === 4) { if (F.boss.dead) { F.stage = 5; radioCut(); log('Кира: «Комендант готов. В дальней комнате снаряды. Поджигай и беги!»', 'radio'); } return; }
  if (F.stage === 5) { if (F.fire.size) for (const [i] of F.fire) if (Math.hypot(i % m.w * T + 8 - m.shells.x, (i / m.w | 0) * T + 8 - m.shells.y) < 34) { F.boil += dt * .3; break; }
    if (F.boil >= 1) { F.stage = 6; F.run = FL.run; radioCut(); log('Дед: «Занялось! Ноги, сынок, ноги! В траншею!»', 'radio'); SFX.tone(700, 1.2, .12, 'sawtooth', 500); } return; }
  if (F.stage === 6) {
    F.run -= dt; S.shake = Math.max(S.shake, 1.5); if ((F.bang = (F.bang || 0) - dt) <= 0) { F.bang = .55; const x = (FL.bx + 1 + Math.random() * (FL.bw - 2)) * T, y = (FL.by + 1 + Math.random() * (FL.bh - 2)) * T; if (Math.hypot(x - p.x, y - p.y) > 45) { chaseBang(x, y); flIgnite(flCell(x, y), 2); } }
    if (p.y > 23 * T || !inBunker(p, 130)) flFinale(); else if (F.run <= 0) { for (let i = 0; i < 5; i++) chaseBang(p.x + (Math.random() - .5) * 60, p.y + (Math.random() - .5) * 40); die('Бункер взорвался раньше, чем ты ушёл.'); } return;
  }
  if ((F.bang -= dt) <= 0 && F.win < 2.4) { F.bang = .16; chaseBang((FL.bx + Math.random() * FL.bw) * T, (FL.by + 2 + Math.random() * FL.bh) * T); }
  for (let i = 0; i < 2 && S.parts.length < 240; i++) { const t = .5 + Math.random() * .4; S.parts.push({ k: 'fire', x: (FL.bx + 1 + Math.random() * (FL.bw - 2)) * T, y: (FL.by + 5 + Math.random() * 5) * T, z: 20 + Math.random() * 20, dx: 0, dy: 0, up: 34, r: 2 + Math.random() * 3, t, T: t }); } // бункер горит
  if ((F.win += dt) > 5 && !F.out) { F.out = true; heightDone(); }
}
function flHold() { const F = S.fl; F.hold = FL.hold; F.wave = 0; log('Кира: «Они поднимаются! Контратака с востока! Держи вторую траншею, одну минуту!»', 'radio'); }
const flNear = () => Math.abs(S.player.x / T - S.m.lineB[1].x) < 17; // ушёл от второй траншеи — отсчёт стоит
function flWave(n) {
  const p = S.player, W = S.m.w; for (let i = 0; i < n; i++) { let q = null; for (let k = 0; k < 30 && !(q && q.x > p.x + 110 && q.x < 92 * T); k++) q = standNear(p, 270, 400); if (!q || q.x < p.x) continue;
    const e = mkEnemy({ tx: 1, ty: 1, w: pick(['kedr', 'aks74u', 'mp133', 'ak74']), guard: 'height' }, 'raid'); Object.assign(e, { x: q.x, y: q.y, home: q, z: 8, dmgMul: e.dmgMul * .5, spd: 1.35, state: 'search', last: { x: p.x, y: p.y }, wait: 0 }); S.enemies.push(e); if (!i) bark(e, null, pick(['Вперёд! Выбить его!', 'В атаку! Живее!', 'За мной, в траншею!'])); }
}
function flDoor(again) {
  const F = S.fl, m = S.m, x = (FL.door + 1.5) * T; F.stage = 4; F.open = true; gap(m, FL.door, FL.by + FL.bh - 1, 3, 1); S.reach = null; S.lights.push({ x, y: 13 * T, r: 70, c: '255,130,50', gy: 14 * T + 4, flick: true, poly: ring(70, .8) });
  const o = obj(m, 'decor', FL.door + 3, 15, { spr: 'fl_door', solid: false, flat: true }); o.k = o.y - 30;
  const put = (e, tx, ty) => { Object.assign(e, { x: tx * T + 8, y: ty * T + 12, home: { x: tx * T + 8, y: ty * T + 12 }, z: 4, aim: Math.PI / 2 }); S.enemies.push(e); return e; };
  F.boss = put(mkEnemy({ tx: 1, ty: 1, boss: 'height', w: 'pkm' }, 'raid'), 111, 9); F.boss.dmgMul *= .28; F.boss.still = true;
  for (const [tx, ty] of mix([[96, 7], [97, 11], [100, 6], [106, 6], [107, 9], [103, 11], [101, 8]]).slice(0, moreFoes(4))) Object.assign(put(mkEnemy({ tx: 1, ty: 1, w: pick(HUNT.height.crew.w), guard: 'height' }, 'raid'), tx, ty), { dmgMul: FOE.dmg * .55, still: true });
  if (again) return; for (const d of [0, -18, 16]) chaseBang(x + d, 14 * T - 4 - Math.abs(d) / 3); S.slow = .5; radioCut(); log('Дед: «Рванул боезапас у пулемётов, дверь вынесло! Заходи, там комендант.»', 'radio');
}
function flFinale() { const F = S.fl; F.stage = 7; F.win = 0; F.bang = 0; F.ruin = true; S.slow = .7; S.player.bleed = false; S.player.hp = Math.max(S.player.hp, 30); radioCut(); log('Кира: «Вижу отсюда! Высота горит! Весь берег теперь наш!»', 'radio'); for (const e of S.enemies) if (!e.dead) { e.dead = e.gone = true; } S.bullets = []; }
// свет от огня: несколько ламп переезжают к самым большим кострам, контуры не пересчитываются
function flLamps() {
  const F = S.fl, p = S.player, L = F.lamps, q = F.drops[F.drops.length >> 1]; if (q && F.hot > S.t) Object.assign(L[0], { x: q.x, y: q.y, r: 90 }); else L[0].r = .01;
  if ((F.lt = (F.lt || 0) - 1) > 0) return; F.lt = 12; const C = []; for (const [i, o] of F.fire) { const x = i % S.m.w * T + 8, y = (i / S.m.w | 0) * T + 8; if (C.length < L.length - 1 && o.t > .5 && Math.hypot(x - p.x, y - p.y) < 330 && C.every(c => Math.hypot(c[0] - x, c[1] - y) > 62)) C.push([x, y]); }
  for (let i = 1; i < L.length; i++) if (C[i - 1]) Object.assign(L[i], { x: C[i - 1][0], y: C[i - 1][1], r: 70 }); else L[i].r = .01;
}

// ---------- Картинка ----------
// бруствер: мешки лежат вдоль линии, проведённой через его клетки. Углы линии скруглены, поэтому стенки вниз и повороты складываются сами
function flBags(m) {
  const w = m.w, N = i => [i - w, i + 1, i + w, i - 1].filter(j => m.para[j]), R = Array.from({ length: m.h }, () => []), seen = new Set(), key = (a, b) => Math.min(a, b) * 1e5 + Math.max(a, b);
  const up = i => m.tr[i + w] || N(i).length < 3 && N(i).some(j => Math.abs(j - i) === 1 && m.tr[j + w]); // над обшивкой мешки лежат выше, угол поднят вместе с ней
  const node = i => [i % w * T + 8, (i / w | 0) * T + (up(i) ? -16 : 2), i / w | 0];
  const lay = c => {
    const ends = [c[0], c[c.length - 1]], ring = c.length > 2 && ends[0] === ends[1]; let P = c.map(node);
    if (ring) { const [a, b] = P, h = a.map((v, k) => (v + b[k]) / 2); P = [h, ...P.slice(1), h]; } // стык кольца на прямом месте
    else if (P.length < 2) { const [x, y, r] = P[0]; P = [[x - 7, y, r], [x + 7, y, r]]; }
    else for (const [a, b, i] of [[P[0], P[1], ends[0]], [P[P.length - 1], P[P.length - 2], ends[1]]]) if (N(i).length < 2) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); for (const k of [0, 1]) a[k] += (a[k] - b[k]) / d * 6; }
    for (let n = 0; n < 2; n++) P = P.flatMap((p, i) => i === P.length - 1 ? [p] : [...(i ? [] : [p]), ...(i ? [p.map((v, k) => v * .75 + P[i + 1][k] * .25)] : []), ...(i < P.length - 2 ? [p.map((v, k) => v * .25 + P[i + 1][k] * .75)] : [])]);
    const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = D[D.length - 1], n = Math.max(1, Math.round(len / 14));
    const bag = (t, l) => { const s = t / n * len; let i = 1; while (i < P.length - 1 && D[i] < s) i++; const a = P[i - 1], b = P[i], f = (s - D[i - 1]) / (D[i] - D[i - 1] || 1), g = ((Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / Math.PI * 12) % 12) + 12) % 12;
      if (l && g > 3 && g < 9 && t > .6 && t < n - .6) return; // у стенки вниз нижние ряды закрыты верхним
      R[Math.round(a[2] + (b[2] - a[2]) * f)].push({ x: Math.round(a[0] + (b[0] - a[0]) * f), y: Math.round(a[1] + (b[1] - a[1]) * f) + l * 5, a: g, v: (Math.round(t * 2) + c[0]) % 3 + (l ? 3 : 0), l }); };
    for (let t = 0; t < n; t++) { bag(t + .5, 2); bag(t + .5, 0); if (t) bag(t, 1); }
  };
  const walk = (i, j) => { const c = [i, j]; seen.add(key(i, j)); while (N(j).length === 2) { const q = N(j).find(q => !seen.has(key(j, q))); if (q === undefined) break; seen.add(key(j, q)); c.push(j = q); } lay(c); };
  const all = [...m.para.keys()].filter(i => m.para[i]);
  for (const i of all) { const n = N(i); if (!n.length) lay([i]); else if (n.length !== 2) for (const j of n) if (!seen.has(key(i, j))) walk(i, j); }
  for (const i of all) for (const j of N(i)) if (!seen.has(key(i, j))) walk(i, j); // остались замкнутые кольца
  for (const r of R) r.sort((a, b) => b.l - a.l || a.y - b.y); return R;
}
// дно траншей, тени под стенками и воронки ложатся прямо на землю
function flPaint() {
  const g = S.ground.getContext('2d'), m = S.m, f = OBJ.fl_floor; g.save(); g.imageSmoothingEnabled = false;
  for (const [x, y] of m.pits) g.drawImage(OBJ.fl_crater, x * T - 2, y * T - 4, 5 * T + 4, 3 * T + 8);
  const strip = (len, hgt) => { for (let d = 0; d < len; d += 128) { const w = Math.min(128, len - d); g.drawImage(f, 0, 0, w * 2, f.height, d, 0, w, hgt); } };
  for (const [x, y, w, h] of m.digs) { g.save(); g.translate(x * T, y * T); if (h > w) { g.translate(w * T, 0); g.rotate(Math.PI / 2); strip(h * T, w * T); } else strip(w * T, h * T); g.restore(); }
  for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { const i = y * m.w + x; if (!m.tr[i]) continue; const X = x * T, Y = y * T; P(g, 'rgba(8,7,6,.22)', X, Y, T, T); // в глубине темнее
    if (!m.tr[i - 1]) for (let k = 0; k < 4; k++) P(g, 'rgba(0,0,0,.14)', X, Y, 9 - k * 2, T); if (!m.tr[i - m.w]) for (let k = 0; k < 4; k++) P(g, 'rgba(0,0,0,.14)', X, Y, T, 8 - k * 2); if (!m.tr[i + 1]) P(g, 'rgba(0,0,0,.2)', X + 13, Y, 3, T); }
  // бруствер вживается в землю: тень от мешков, кромка досок вдоль боковых стенок и осыпь вместо прямых углов дна
  m.bags = flBags(m); g.fillStyle = 'rgba(8,7,6,.34)'; g.beginPath(); for (const r of m.bags) for (const b of r) if (!b.l) { const t = b.a > 3 && b.a < 9; g.rect(b.x - (t ? 7 : 8), b.y - 5, t ? 17 : 16, t ? 15 : 20); } g.fill();
  for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { const i = y * m.w + x; if (!m.tr[i]) continue; const Y = y * T;
    for (const s of [-1, 1]) if (!m.tr[i + s]) { const e = s < 0 ? x * T : x * T + T; // край дна
      if (m.para[i + s]) { P(g, '#15100b', e - 3, Y, 6, T); P(g, '#3c2f21', e - 2, Y, 3, T); P(g, '#4d3d2b', e - 2, Y, 1, T); P(g, '#2b2016', e - 2, Y + 7, 3, 1); if (y % 2) { P(g, '#15100b', e - 3, Y + 1, 6, 6); P(g, '#4a3a28', e - 2, Y + 2, 4, 4); P(g, '#5e4a34', e - 2, Y + 2, 4, 1); } }
      for (const v of [-1, 1]) if (!m.tr[i + v * m.w]) for (let k = 0; k < 10; k++) { const n = 10 - k - (k * 7 + x + y) % 3; if (n > 0) P(g, k % 3 ? '#2a2018' : '#33271c', s < 0 ? e + 2 : e - 2 - n, v < 0 ? Y + k : Y + T - 1 - k, n, 1); } } }
  g.restore(); S.fl.painted = true;
}
// бункер снаружи: земляная крыша и фасад одной картинкой
function flHull() {
  const F = S.fl, k = F.ruin ? 'ruin' : F.open ? 'open' : 'shut'; if (F.hull && F.hullK === k) return F.hull; const f = OBJ.fl_bunker, w = FL.bw * T, top = FL.bh * T - 18, h = top + f.height / 2, c = cnv(w * 2, h * 2), g = c.getContext('2d');
  g.scale(2, 2); for (let y = 0; y < top; y += 64) for (let x = 0; x < w; x += 64) g.drawImage(WTEX.g_grass || OBJ.fl_bunker, 0, 0, 128, 128, x, y, 64, 64);
  const q = g.createLinearGradient(0, 0, 0, top); q.addColorStop(0, 'rgba(0,0,0,.45)'); q.addColorStop(.25, 'rgba(0,0,0,.05)'); q.addColorStop(.8, 'rgba(255,240,200,.06)'); q.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = q; g.fillRect(0, 0, w, top + 6);
  for (const x of [0, w - 5]) P(g, 'rgba(0,0,0,.3)', x, 0, 5, top); P(g, '#14150f', 0, 0, w, 1); P(g, '#14150f', 0, 0, 1, top); P(g, '#14150f', w - 1, 0, 1, top);
  g.drawImage(f, 0, 0, f.width, f.height, 0, top, w, f.height / 2);
  if (F.open) { const d = (FL.door - FL.bx) * T; P(g, '#0b0a09', d + 1, h - 34, 46, 34); for (let i = 0; i < 26; i++) P(g, 'rgba(10,8,6,.5)', d - 8 + (i * 37) % 62, h - 46 + (i * 23) % 40, 5, 4); }
  for (const s of F.mg) if (s.slit && s.dead) { const x = s.x - FL.bx * T; for (let i = 0; i < 24; i++) P(g, 'rgba(10,8,6,.4)', x - 22 + (i * 29) % 44, h - 46 + (i * 17) % 26, 6, 4); }
  if (F.ruin) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(10,8,7,.72)'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; }
  F.hullK = k; return F.hull = c;
}
function heightDraw(L, sx, sy) {
  const F = S.fl, m = S.m; if (!F.painted && FL_IMG.every(k => OBJ[k].width > 8)) flPaint(); if (!F.painted) return;
  for (const [i, o] of F.fire) { const q = (i * 73 + (i / m.w | 0) * 151) % 97, x = i % m.w * T + 8 - sx, y = (i / m.w | 0) * T + 13 - sy; if (x > -20 && y > -10 && x < VW + 20 && y < VH + 30) L.push([y + sy, () => flame(q % 4 ? 'g' : 's', x + q % 5 - 2, y + q % 11 - 5, (q % 4 ? .85 : .8) * (.35 + .65 * Math.min(1, o.t)), q, 0)]); }
  L.push([-1, () => { for (const [i, o] of F.fire) { const x = i % m.w * T - sx, y = (i / m.w | 0) * T - sy; if (x < -20 || y < -20 || x > VW + 20 || y > VH + 20) continue; ctx.globalAlpha = Math.min(1, o.t * .6) * (.75 + Math.random() * .25); ctx.drawImage(FL_GLOW, x - 8, y - 8); } ctx.globalAlpha = 1; }]);
  const x0 = Math.max(0, sx / T | 0), x1 = Math.min(m.w - 1, (sx + VW) / T | 0), y0 = Math.max(0, sy / T | 0), y1 = Math.min(m.h - 1, ((sy + VH) / T | 0) + 3), W = OBJ.fl_wall, B = OBJ.fl_bags, wh = W.height / 2;
  for (let y = y0; y <= y1; y++) L.push([y * T + T, () => { const Y = y * T + T - sy - wh, wall = x => m.para[y * m.w + x] && m.tr[(y + 1) * m.w + x]; // обшивка видна только на дальней от нас стенке, по краям угловые столбы
    for (let x = x0; x <= x1; x++) if (wall(x)) { const X = x * T - sx; ctx.drawImage(W, x % 12 * 32, 0, 32, W.height, X, Y, T, wh); if (!wall(x - 1)) ctx.drawImage(W, 8, 4, 8, W.height - 4, X - 1, Y + 2, 4, wh - 2); if (!wall(x + 1)) ctx.drawImage(W, 8, 4, 8, W.height - 4, X + 13, Y + 2, 4, wh - 2); }
    for (const b of m.bags[y]) { const X = b.x - sx, Z = b.y - sy; if (X > -20 && X < VW + 20) ctx.drawImage(B, b.a * 40, b.v * 40, 40, 40, X - 10, Z - 10, 20, 20); } }]);
  const N = F.mg[0], n = m.nest; L.push([n.y - 2, () => { if (!N.dead) drawChar(N.c, sx, sy); }]); L.push([n.y + 2, () => { const i = N.dead ? toned(OBJ.h_nest, 'dark') : OBJ.h_nest; ctx.drawImage(i, Math.round(n.x - sx - i.width / 4), Math.round(n.y - sy - i.height / 2 + 6), i.width / 2, i.height / 2); }]);
  if (F.cut < 1) L.push([(FL.by + FL.bh) * T + .5, () => { const c = flHull(); ctx.globalAlpha = 1 - F.cut; ctx.drawImage(c, FL.bx * T - sx, (FL.by + FL.bh) * T - sy - c.height / 2, c.width / 2, c.height / 2); ctx.globalAlpha = 1; }]);
  for (const g of F.mg) if (!g.dead && g.mode === 'aim') L.push([1e6, () => { const c = Math.cos(g.a), s = Math.sin(g.a); ctx.strokeStyle = `rgba(255,70,50,${.4 + .35 * Math.sin(S.t * 30)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(g.x - sx + c * 8, g.y - sy + s * 8); ctx.lineTo(g.x - sx + c * g.R, g.y - sy + s * g.R); ctx.stroke(); }]);
}
// баллоны на спине героя: вид сзади целиком, спереди торчат из-за плеч
function flPack(x, y, back) { const i = OBJ.fl_pack; if (i.width > 8) ctx.drawImage(i, x - i.width / 4, y - (back ? 18 : 19), i.width / 2, i.height / 2); }

// ---------- Экран ----------
function heightText() {
  const F = S.fl, m = S.m, n = z => S.enemies.filter(e => !e.dead && e.z === z).length, fuel = F.on ? '' : '\n• [Q]: снова взять огнемёт';
  if (F.stage === 0) return `Выжги первую траншею\n• Осталось врагов: ${n(1)}\n• Держи огонь, пламя течёт за угол` + fuel;
  if (F.stage === 1) return `Возьми вторую траншею\n• Осталось врагов: ${n(2)}` + (F.mg[0].dead ? '' : '\n• Сожги пулемёт: к нему ведёт ход сообщения') + fuel;
  if (F.stage === 2) return 'Отбей контратаку\n• Поджигай проходы в траншею' + fuel;
  if (F.stage === 3) return `Выжги амбразуры бункера\n• Осталось: ${F.mg.filter(g => !g.dead).length}\n• Красная линия: сейчас ударит очередь` + fuel;
  if (F.stage === 4) return 'Убей коменданта в бункере' + fuel; if (F.stage === 5) return 'Подожги снаряды в дальней комнате' + fuel;
  return F.stage === 6 ? 'Беги в траншею!' : 'Высота взята';
}
function heightClock() { const F = S.fl; return F.stage === 2 ? ['ДЕРЖИ ТРАНШЕЮ', F.hold, 1 - F.hold / FL.hold, flNear() ? 'Контратака с востока' : 'Вернись в траншею, отсчёт стоит'] : F.stage === 6 ? ['БУНКЕР ВЗОРВЁТСЯ ЧЕРЕЗ', F.run, 1 - F.run / FL.run, 'Беги в траншею'] : null; }
function heightMarks(sx, sy) {
  const F = S.fl, m = S.m, p = S.player, red = (x, y) => arrowTo(x, y, sx, sy, '#ff5a4a'), near = z => S.enemies.filter(e => !e.dead && e.z === z).sort((a, b) => dist(a, p) - dist(b, p));
  if (F.stage === 0 || F.stage === 1) { const L = near(F.stage + 1), g = F.mg[0]; if (p.x < (m.lineA[1].x - 6) * T && !F.stage) arrowTo((m.lineA[1].x + 1) * T, m.lineA[1].mid * T, sx, sy, '#c89aff'); else if (L.length && L.length < 4) red(L[0].x, L[0].y - 20); else if (L.length) arrowTo(L[0].x, L[0].y - 20, sx, sy, '#c89aff'); if (F.stage && !g.dead) red(g.x, g.y - 14); }
  if (F.stage === 2 && !flNear()) arrowTo((m.lineB[1].x + 1) * T, m.lineB[1].mid * T, sx, sy, '#c89aff');
  if (F.stage === 3) for (const g of F.mg) if (!g.dead) red(g.x, g.y - 12); if (F.stage === 4) red(...(inBunker(p) ? [F.boss.x, F.boss.y - 20] : [(FL.door + 1.5) * T, 13 * T])); if (F.stage === 5) red(m.shells.x, m.shells.y - 20); if (F.stage === 6) arrowTo((inBunker(p) ? FL.door + 1.5 : 102.5) * T, (inBunker(p) ? 14 : 27) * T, sx, sy, '#6fd36f');
  if (F.fuel < 35) { const o = m.tanks.filter(o => o.full <= 0 && (!inBunker(o) || F.open)).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (o) arrowTo(o.x, o.y - 12, sx, sy, '#e3b341'); }
  for (const g of F.mg) if (!g.dead && g.heat > .02) { const x = Math.round(g.x - sx) - 14, y = Math.round(g.y - sy) - 16; P(ctx, 'rgba(0,0,0,.7)', x - 1, y - 1, 30, 5); P(ctx, '#ff8a3a', x, y, Math.ceil(28 * Math.min(1, g.heat)), 3); }
  if (F.stage === 5 && F.boil > .02) { const x = Math.round(m.shells.x - sx) - 14, y = Math.round(m.shells.y - sy) - 34; P(ctx, 'rgba(0,0,0,.7)', x - 1, y - 1, 30, 5); P(ctx, '#ff8a3a', x, y, Math.ceil(28 * Math.min(1, F.boil)), 3); }
}
// свой ствол или огнемёт: [1][2][3] берут своё, [Q] меняет туда и обратно
function flSwap(h) { const F = S.fl; if (F.on && !GUN_SLOTS.some(s => SAVE[s])) return; F.on = h ? false : !F.on; if (h && SAVE[h]) SAVE.hand = h; S.player.reload = 0; S.player.raise = 0; syncHand(); SFX.click(); refreshPanel(); }

// ---------- Старт и конец ----------
function heightStart(cp) { if (!cp) heightCp = null; cpStart('height', cp); }
const heightFail = reason => missionFail(S.fl.snap, 'ВЫСОТА УСТОЯЛА', reason, heightCp ? 'Живой? Дымишься, но живой. Взятые траншеи за нами, начнёшь от них.' : 'Живой? Дымишься, но живой. Смеси я ещё намешаю, отдышись.', 'heightgo');
function heightDone() {
  radioQ.length = 0; const report = raidReport(true, 'высота').replace('ЭВАКУАЦИЯ', 'ВЫСОТА ВЗЯТА');
  SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.extract); SAVE.hp = Math.max(1, Math.round(S.player.hp)); logRun('win'); bankCash(); arriveBase(); comicScreen('Высота', () => showScreen(report));
}
// проверка карт из консоли: heightCheck() — до каждого врага, заправки и двери бункера можно дойти
function heightCheck(n = 200) {
  for (let k = 0; k < n; k++) {
    const m = buildHeight(), R = reach(m, m.start.x / T | 0, m.start.y / T | 0), ok = (x, y) => R[y * m.w + x];
    console.assert(m.enemies.every(e => ok(e.tx, e.ty)) && ok(FL.door + 1, FL.by + FL.bh) && m.tr.every((t, i) => !t || R[i]) && m.tanks.slice(0, -1).every(o => [-1, 0, 1, 2].some(i => ok(o.tx + i, o.ty) || ok(o.tx + i, o.ty + 1))), 'height map', k);
  }
}
