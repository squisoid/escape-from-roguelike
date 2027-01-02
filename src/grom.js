// Гром: последняя встреча с предателем. Ночной проспект, Гром приехал на БТР и гоняет по нему героя.
// Пули броню не берут: нужны гранатомёты из ящиков во дворах и бочки с горючим. БТР стреляет очередями (сначала видна линия), бьёт из пушки
// (красный круг, стены в нём рушатся), таранит по проспекту и высаживает наёмников. После второй ракеты прёт за героем прямо через дома.
// После третьей ракеты трубы кончаются (gromLure): БТР надо заманить тараном в красные бочки с горючим (gromFuel).
// На половине прочности БТР миссия запоминается в первый раз, на поединке во второй. Подбит — Гром вылезает сам, дальше бой лицом к лицу.
// После победы миссия не кончается: можно обыскать тела и ящики, домой — через выход в начале проспекта (gromWon, конец — gromDone из extractDone).
// Возврат — gromCp (mid — середина боя с БТР). Провал — погиб; сохранение возвращается (S.grom.snap).

SPECIAL.grom = { g: 'kira', name: 'Гром', at: 'left:52%;top:44%' };
MUSIC.TRACKS.grom = 'm-grom';
const GR = { W: 88, H: 42, y0: 18, y1: 24, hp: 6, side: .5, ram: 28, shell: 1.25, rpgT: 9, duel: 460, dmg: 6 };
// y0–y1 — проспект; hp — сколько ракет держит БТР, side — доля от бочки или гранаты; ram — урон тарана; shell — сколько секунд виден круг; rpgT — когда в ящике новая ракета; duel — здоровье Грома
const GR_RPG = [[24, 9], [42, 13], [62, 9], [28, 32], [48, 29], [68, 33]];
const GR_DUMPS = 4, GR_FAR = 18, GR_EDGE = 13; // складов горючего за бой, клеток между ними и от левого и правого края
const GR_HOUSE = [[8, 5, 10, 8], [30, 5, 9, 8], [48, 5, 10, 8], [70, 5, 10, 8], [10, 29, 10, 8], [34, 29, 9, 8], [54, 29, 10, 8], [73, 29, 9, 8]]; // дома: x, y, ширина, высота
// места складов каждый бой случайные: любой свободный пятачок во дворе или на проспекте, но не в доме и не у края карты
function gromSpots(m) {
  const busy = [...m.objs.map(o => [o.tx, o.ty]), ...m.conts.map(o => [o.tx, o.ty])], can = [];
  for (let y = 8; y <= m.h - 9; y++) for (let x = GR_EDGE; x <= m.w - GR_EDGE - 3; x++) {
    let ok = !GR_HOUSE.some(([a, b, w, h]) => x > a - 3 && x < a + w && y >= b && y < b + h) && !busy.some(([a, b]) => a > x - 4 && a < x + 4 && Math.abs(b - y) < 2);
    for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 3 && ok; i++) if (solidAt(m, x + i, y + j)) ok = false; if (ok) can.push([x, y]);
  }
  let out = []; for (let k = 0; k < 300 && out.length < GR_DUMPS; k++) { out = []; for (let n = 0; n < 60 && out.length < GR_DUMPS; n++) { const q = can[Math.random() * can.length | 0]; if (out.every(o => Math.hypot(o[0] - q[0], o[1] - q[1]) >= GR_FAR)) out.push(q); } }
  return out;
}
for (const k of ['btr_body', 'btr_turret', 'btr_gun']) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
for (const k of ['gr_fuel0', 'gr_fuel1']) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
const GR_WALL = new Set(['wall', 'brick', 'wood', 'cr', 'cg', 'cu', 'barrier']); // что рушит пушка

// ---------- Карта ----------
function buildGrom() {
  const { W, H, y0 } = GR, m = newMap(W, H, '.'), r = R(6161);
  Object.assign(m, { breaks: true, name: 'Проспект', tod: 'ночь', ambient: .3, rain: true, seed: 6161, danger: 2 });
  for (let i = 0; i < 60; i++) { const y = r() < .5 ? 3 + r() * 12 | 0 : 27 + r() * 10 | 0; fill(m, r() * W | 0, y, 2 + r() * 5 | 0, 1 + r() * 3 | 0, ','); }
  road(m, 0, y0, W, 7, 'h');
  blocks(m, 0, 0, W, 3, 'brick'); blocks(m, 0, H - 3, W, 3, 'brick'); blocks(m, 0, 0, 2, H, 'brick'); blocks(m, W - 2, 0, 2, H, 'brick'); gap(m, 0, y0, 2, 7, '.'); blocks(m, 0, y0, 1, 7, 'fence'); gap(m, W - 2, y0, 2, 7, '.'); blocks(m, W - 1, y0, 1, 7, 'fence');
  const put = (spr, x, y, n = 1, b = 'o') => { const o = obj(m, 'decor', x, y, { spr, solid: false }); o.cells = n; o.x = x * T + n * T / 2; if (b) blocks(m, x, y, n, 1, b); return o; };
  // дома-коробки во дворах: внутри можно переждать, пока стены целы
  for (const [x, y, w, h, b, D] of [[8, 5, 10, 8, 'brick', [[12, 12], [17, 8]]], [30, 5, 9, 8, 'wall', [[34, 12], [30, 8]]], [48, 5, 10, 8, 'brick', [[52, 12], [57, 8]]], [70, 5, 10, 8, 'wall', [[74, 12], [70, 8]]],
    [10, 29, 10, 8, 'wall', [[14, 29], [19, 33]]], [34, 29, 9, 8, 'brick', [[38, 29], [34, 33]]], [54, 29, 10, 8, 'wall', [[58, 29], [63, 33]]], [73, 29, 9, 8, 'brick', [[77, 29], [73, 33]]]]) { box(m, x, y, w, h, b); for (const [dx, dy] of D) gap(m, dx, dy, dy === y || dy === y + h - 1 ? 2 : 1, dy === y || dy === y + h - 1 ? 1 : 2); }
  // стенки вдоль проспекта: из-за них стрелять, их и ломает пушка
  for (const [x, y, w] of [[20, 15, 5], [40, 16, 5], [59, 15, 6], [6, 16, 4], [81, 15, 4], [22, 26, 6], [44, 27, 5], [65, 26, 6], [6, 27, 4], [82, 27, 4]]) blocks(m, x, y, w, 1, 'wall');
  for (const [x, y, w, h, b] of [[21, 5, 5, 2, 'cg'], [41, 7, 5, 2, 'cr'], [60, 12, 5, 2, 'cu'], [23, 35, 5, 2, 'cr'], [46, 34, 5, 2, 'cg'], [66, 29, 5, 2, 'cu']]) blocks(m, x, y, w, h, b);
  // брошенные машины: БТР их давит
  m.cars = [['d_sedan', 18, 19, 3], ['d_sedan', 37, 23, 3], ['d_sedan', 55, 19, 3], ['d_sedan', 70, 22, 3]].map(([s, x, y, n]) => Object.assign(put(s, x, y, n), { c0: x, cy: y }));
  for (const [x, y] of [[26, 20], [26, 23], [46, 20], [46, 23], [64, 18], [64, 24], [33, 15], [54, 26], [12, 25], [77, 16]]) obj(m, 'barrel', x, y, { v: (x + y) % 2 * 2 }); // красные здесь только те, что для тарана
  for (const [s, x, y, n] of [['d_dumpster', 28, 14, 2], ['d_kiosk', 66, 14, 2], ['d_dumpster', 51, 27, 2], ['d_tires', 32, 27, 1], ['d_pallets', 43, 10, 1], ['d_pallets', 26, 30, 1], ['d_sandbags', 36, 15, 2], ['d_sandbags', 60, 27, 2]]) put(s, x, y, n);
  for (const [x, y] of [[14, 17], [30, 25], [47, 17], [62, 25], [78, 17], [24, 11], [44, 31], [66, 11], [68, 36]]) obj(m, 'lamp', x, y, { light: { r: 90, c: '255,220,150' } });
  for (const [x, y] of [[40, 14], [50, 25]]) obj(m, 'firebarrel', x, y, { light: { r: 70, c: '255,140,50' } });
  m.rpgs = GR_RPG.map(([x, y]) => Object.assign(put('h_rpg', x, y, 1, 0), { full: 0 }));
  const med = () => [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }]; for (const [x, y] of [[10, 7], [55, 7], [39, 35], [78, 34]]) cont(m, 'medbag', x, y, med());
  for (const [x, y] of [[36, 7], [16, 34], [72, 7], [60, 34]]) cont(m, 'crate', x, y, [{ id: 'grenade', n: 2 }]);
  // склады горючего: на второй половине боя БТР надо заманить в них тараном
  m.fuel = gromSpots(m).map(([x, y]) => { const o = put('gr_fuel0', x, y, 3); m.lights.push({ x: o.x, y: o.y - 14, r: 46, c: '255,120,80', gy: o.y + 2 }); return o; });
  m.start = { x: 8 * T, y: 22 * T };
  return m;
}

// ---------- Начало ----------
let gromCp = null; // { save, kills } — вещи на начало поединка
function gromSetup(snap, cp) {
  const p = S.player; S.timer = S.timer0 = 20 * 60; p.aim = 0;
  const G = S.grom = { snap, stage: 0, t: 0, gun: null, shots: [], marks: [], said: {}, menT: 16, calm: 0, V: null };
  const V = G.V = { x: 62 * T, y: 22 * T, dir: -1, hp: GR.hp, team: 1, bname: 'БТР Грома', mode: 'wait', t: 0, gunA: Math.PI, vx: 0, hit: 0, burst: 0 };
  V.lamp = { x: V.x, y: V.y, r: .01, c: '235,240,255', gy: V.y, poly: ring(70, .62) }; S.lights.push(V.lamp);
  for (const c of S.conts) if (c.type === 'crate') for (const g of new Set(GUN_SLOTS.map(s => SAVE[s]).filter(Boolean).map(w => WEAPONS[w.id].ammo))) c.items.push({ id: g, n: Math.min(ITEMS[g].stack, 60) });
  if (cp && cp.mid) { S.kills = cp.kills; p.x = 30 * T; p.y = 22 * T; V.x = 60 * T; V.hp = 3; V.mode = 'cruise'; V.t = 3; G.stage = 2; G.t = 7; G.said = { hi: 1, breach: 1, mid: 1 }; gromLure(true); return; }
  if (cp) { S.kills = cp.kills; p.x = 30 * T; p.y = 22 * T; V.x = 56 * T; V.y = 21.5 * T; V.hp = 0; V.mode = 'dead'; gromCar(V); gromDuel(true); return; }
  log('Кира: «Проспект пустой. Слишком пустой… Он назначил встречу у фонаря, впереди. Палец на крючке держи.»', 'radio');
}
const gromSay = (k, t, c = 'radio') => { const G = S.grom; if (G.said[k]) return; G.said[k] = 1; radioCut(); log(t, c); };
const gromBoss = () => S.enemies.find(e => e.bk === 'grom');
const gromUp = () => S.grom && !['wait', 'dead'].includes(S.grom.V.mode);
// наёмники: выходят из-за кадра или из люка
function gromMen(n, at) {
  const p = S.player; for (let i = 0; i < n; i++) {
    const q = at ? standNear(at, 30, 70) : standNear(p, 270, 380); if (!q) continue;
    const e = mkEnemy({ tx: 1, ty: 1, w: pick(['ak74', 'kedr', 'mp133', 'aks74u']), guard: 'grom' }, 'raid'); Object.assign(e, { x: q.x, y: q.y, home: q, hp: 55, max: 55, armor: null, nades: 0, acc: 1.5, dmgMul: (e.dmgMul || 1) * .55, state: 'search', last: { x: p.x, y: p.y }, wait: 0 }); S.enemies.push(e);
    if (!i) bark(e, null, pick(HUNT.grom.crew.say));
  }
}

// ---------- Ход ----------
function updateGrom(dt) {
  const G = S.grom, p = S.player, V = G.V; G.t += dt; gromArms(dt);
  if (G.relit) for (const l of G.relit) { l.poly = lightPoly(l); G.relit.delete(l); break; } // свет после обвала: по одному фонарю за кадр
  if (G.fog) gromFog(dt);
  if (S.parts.length > 260) S.parts.splice(0, S.parts.length - 260); // дым и осколки копятся и тормозят
  for (const q of G.marks.slice()) if ((q.t -= dt) <= 0) { G.marks.splice(G.marks.indexOf(q), 1); if (q.go) gromShell(q.x, q.y); }
  if (p.dead) return;
  if (p.hp < (G.hp ?? p.hp) - .5) G.calm = 0; else G.calm += dt; if (G.calm > 3 && !p.bleed && p.hp < p.max * .75) p.hp += 10 * dt; G.hp = p.hp; // в затишье герой приходит в себя
  if (G.stage === 0) { V.lamp.r = .01;
    if (p.x > 34 * T) { G.stage = 1; G.t = 0; gromSay('hi', 'Гром: «Пришёл всё-таки. Один, как просил. Ты всегда верил на слово, Сокол, как и все в отряде.»'); SFX.tone(70, 1.6, .16, 'sawtooth', 50); SFX.noise(1.4, 240, .2); S.shake = 5; } return; }
  if (G.stage === 1) { V.lamp.r = 70 * Math.min(1, G.t * 2); gromLamp(); if (G.t > 2.2) { G.stage = 2; V.mode = 'cruise'; V.t = 2.5; radioCut(); log('Кира: «У него БТР! Пули броню не возьмут! Во дворах ящики с гранатомётами, хватай и бей!»', 'radio'); gromMen(moreFoes(1)); } return; }
  if (G.stage === 2) { gromDrive(dt); if ((G.menT -= dt) <= 0) { G.menT = 26; const live = S.enemies.filter(e => !e.dead).length; if (live < 2) gromMen(moreFoes(2)); } return; }
  // поединок
  const b = gromBoss(); if (!b) return;
  if (!b.dead) { if (b.hp < b.max * (.75 - .25 * (G.smoke || 0)) && (G.smoke || 0) < 3) gromSmoke(b); return; }
  if (!G.win) gromWon();
}
// Гром убит: открывается выход там, откуда герой пришёл. Уйти можно сразу, а можно сперва всё обыскать
function gromWon() {
  const G = S.grom; G.win = true; S.slow = 1.1; for (const e of S.enemies) if (!e.dead) e.state = 'idle';
  const e = { x: 4 * T, y: 22 * T, name: 'Начало проспекта', kind: 'trail' }, l = { x: e.x, y: e.y - 12, r: 56, c: '90,220,90', gy: e.y }; S.m.extracts.push(e); l.poly = lightPoly(l); S.lights.push(l);
  radioCut(); log('Кира: «Его частота замолчала… Всё. Забери у него, что пригодится, и возвращайся, Сокол. Выход там, откуда пришёл.»', 'radio'); MUSIC.scene('base');
}
const gromBody = () => S.conts.find(c => c.body && c.body.bk === 'grom' && !c.searched);
// ---------- БТР ----------
function gromLamp() { const V = S.grom.V, p = S.player, l = V.lamp; l.x += (p.x - l.x) * .06; l.y += (p.y - l.y) * .06; l.gy = l.y; }
function gromDrive(dt) {
  const G = S.grom, V = G.V, p = S.player, rage = 1 + (GR.hp - V.hp) * .05; V.t -= dt; G.turn = V.mode === 'fire' ? .55 : 1.9; /* во время очереди ствол ведёт медленно: от неё можно убежать вбок */ gromLamp(); G.next = (G.next || 0);
  { const g = gromGun(), d = Math.atan2(p.y - 9 - g.y, p.x - g.x) - V.gunA; V.gunA += clamp(Math.atan2(Math.sin(d), Math.cos(d)), -G.turn * dt, G.turn * dt); }
  const lane = clamp(p.y, 19.6 * T, 24.6 * T), to = (x, v) => { V.vx += (clamp((x - V.x) * 1.4, -v, v) - V.vx) * Math.min(1, dt * 2.5); };
  if (V.mode === 'cruise') {
    V.side ??= V.x > p.x ? 1 : -1; to(clamp(p.x + V.side * 150, 6 * T, 82 * T), 95 * rage); { const v = (Math.abs(lane - V.y) > 30 ? 80 : 22) * dt; V.y += clamp(lane - V.y, -v, v); } if (Math.abs(V.vx) > 12) V.dir = V.vx > 0 ? 1 : -1;
    if (V.t <= 0) {
      const onRoad = p.y > 18 * T && p.y < 25.4 * T; V.k = (V.k || 0) + 1; V.mode = (G.lure ? V.k % 2 : V.k % 2 && (onRoad || V.hp <= 4)) ? 'horn' : V.k % 3 === 2 ? 'shell' : 'aim';
      if (V.mode === 'horn') { V.t = G.lure ? 1.15 : onRoad ? .85 : 1.05; V.wild = !onRoad || !!G.lure; V.dir = p.x > V.x ? 1 : -1; V.a = V.dir > 0 ? 0 : Math.PI; SFX.tone(210, .7, .16, 'sawtooth', 200); gromSay('ram', 'Кира: «Сейчас попрёт! Уходи с дороги!»'); }
      if (V.mode === 'shell') { V.t = 3.2; V.n = 3; V.shT = 0; gromSay('shell', 'Кира: «Бьёт разрывными! Где красный круг, там не стой. Стены его не держат!»'); }
      if (V.mode === 'aim') { V.t = .95; SFX.tone(900, .1, .06, 'square'); }
    }
  } else if (V.mode === 'horn') { V.vx *= 1 - dt * 4; if (!V.wild) V.y += clamp(lane - V.y, -60 * dt, 60 * dt); else if (V.t > .6) { V.a = Math.atan2(p.y - V.y, p.x - V.x); V.dir = p.x > V.x ? 1 : -1; } if (V.t <= 0) { V.mode = 'ram'; V.t = 2.6; V.far = Math.hypot(p.x - V.x, V.wild ? p.y - V.y : 0) + (V.wild ? 80 : 130); V.sp = 0; V.hitP = false; SFX.noise(1.6, 320, .3); } }
  else if (V.mode === 'ram') { // по прямой через всё: в дворы пробивается сквозь дома
    V.sp = Math.min(290 * rage, V.sp + 560 * dt); V.vx = Math.cos(V.a) * V.sp; V.y = clamp(V.y + Math.sin(V.a) * V.sp * dt, 5 * T, 37 * T); V.far -= V.sp * dt;
    if (V.t <= 0 || V.far <= 0 || !V.wild && (V.x < 6 * T && V.dir < 0 || V.x > 82 * T && V.dir > 0)) /* у края карты таран во дворы скользит вдоль забора, иначе не достать бочки в углах */ { V.mode = 'cruise'; V.t = 1.5 / rage; V.side = -V.dir; S.shake = Math.max(S.shake, 3); } }
  else if (V.mode === 'aim') { to(V.x, 20); if (V.t <= 0) { V.mode = 'fire'; V.n = 9 + Math.round((GR.hp - V.hp)); V.t = 9; V.shT = 0; } }
  else if (V.mode === 'fire') { to(V.x, 20); if ((V.shT -= dt) <= 0) { V.shT = .1; V.n--; gromBullet(); if (V.n <= 0) { V.mode = 'cruise'; V.t = 1.8 / rage; V.side = Math.random() < .5 ? 1 : -1; } } }
  else if (V.mode === 'shell') { to(clamp(p.x + (V.side || 1) * 160, 6 * T, 82 * T), 50); if ((V.shT -= dt) <= 0 && V.n > 0) { V.shT = .55; V.n--; const L = V.n % 2 && G.pv ? .6 : 0; G.marks.push({ x: p.x + L * (G.pv ? G.pv.x : 0) + (Math.random() - .5) * 26, y: p.y + L * (G.pv ? G.pv.y : 0) + (Math.random() - .5) * 18, t: GR.shell, T: GR.shell, go: true }); { const g = gromGun(); S.parts.push({ k: 'flash', cls: 'mg', lr: 80, x: g.mx, y: g.my, t: .08, a: V.gunA, z: 0 }); puff(g.mx, g.my, 3, '#a9a69c', 3, .4, 0, .6); SFX.noise(.25, 500, .3); } } if (V.t <= 0) { V.mode = 'cruise'; V.t = 1.3 / rage; } }
  { const q = G.pp || p, k = Math.min(1, dt * 6), v = G.pv || (G.pv = { x: 0, y: 0 }); if (dt > 0) { v.x += ((p.x - q.x) / dt - v.x) * k; v.y += ((p.y - q.y) / dt - v.y) * k; } G.pp = { x: p.x, y: p.y }; } // куда бежит герой: каждый второй снаряд ложится туда
  V.x = clamp(V.x + V.vx * dt, 5.5 * T, 82.5 * T); if (Math.abs(V.vx) > 20 && Math.random() < dt * 20) puff(V.x - V.dir * 40, V.y, 2, '#6a665e', 2, .5, -V.dir * 20, .5);
  if (V.hp <= 3 && Math.random() < dt * (V.hp <= 1.5 ? 26 : 12)) S.parts.push({ k: 'puff', c: V.hp <= 1.5 && Math.random() < .25 ? '#c8602a' : '#2a2b2e', a: .5, x: V.x - V.dir * 20 + (Math.random() - .5) * 20, y: V.y, z: 34, dx: 0, dy: 0, up: 24, t: 1, T: 1, r: 4 });
  gromCrush(); gromFuel();
  // давит машины, бочки и людей; героя таранит один раз за заход, стоячий БТР просто не пускает
  for (const c of S.m.cars) if (!c.flat && Math.abs(c.x - V.x) < 62 && Math.abs(c.y - 6 - V.y) < 20) { c.flat = true; blocks(S.m, c.c0, c.cy, 3, 1, 'low'); explode(c.x, c.y - 8, V); c.spr = 'd_tires'; }
  if (Math.abs(V.vx) > 60) for (const o of S.m.objs) if (isFuel(o) && Math.abs(o.x - V.x) < 52 && Math.abs(o.y - 6 - V.y) < 18) lightBarrel(o, S.player, 'grenade', .05);
  for (const c of [p, ...S.enemies]) if (!c.dead && Math.abs(c.x - V.x) < 45 && c.y > V.y - 13 && c.y < V.y + 9) {
    if (c === p && V.mode === 'ram' && !V.hitP) { V.hitP = true; damage(p, GR.ram, { vx: V.dir * 400, vy: 0, team: 1, src: V, gun: 'btr', blast: true }); S.shake = 8; }
    const d = c.y > V.y ? 1 : -1; moveChar(c, 0, d * 190 * dt); }
}
// пулемёт в башне: x, y — ось башни на экране, mx, my — дуло, z — высота дула над землёй
function gromGun() { const V = S.grom.V, c = Math.cos(V.gunA), s = Math.sin(V.gunA), x = V.x + V.dir * 8.5, y = V.y - 28; return { x, y, bx: x + c * 6, by: y + s * 3, mx: x + c * 22, my: y + s * 19, z: 26 + s * 14 }; }
function gromBullet() {
  const V = S.grom.V, a = V.gunA + (Math.random() - .5) * .26, g = gromGun(), x = g.mx, y = g.my, p = S.player, h = hear(V.x, V.y, 900);
  S.bullets.push({ x, y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, dmg: GR.dmg, team: 1, life: 1, gun: 'btr', src: V, pen: .2, hi: g.z, far: Math.max(40, Math.hypot(p.x - x, p.y - 9 - y)), fly: 0 }); SFX.shot('pkm', { v: h.v * .8, pan: h.pan, muff: false }); S.parts.push({ k: 'flash', cls: 'mg', lr: 60, x, y, t: .05, a, z: 0 }); S.shake = Math.max(S.shake, 1.5);
}
// стена рушится: клетка пустеет, летит крошка
function gromBreak(i, j) { S.m.block[j * S.m.w + i] = 0; const D = S.grom.dirt ||= [i, j, i, j]; D[0] = Math.min(D[0], i); D[1] = Math.min(D[1], j); D[2] = Math.max(D[2], i); D[3] = Math.max(D[3], j); if (S.parts.length < 160) for (let k = 0; k < 3; k++) S.parts.push({ k: 'chip', c: ['#8a8478', '#6a5a4c', '#a89a86'][k % 3], x: i * T + 8, y: j * T + 12, z: 8, vx: (Math.random() - .5) * 130, vy: (Math.random() - .5) * 80, vz: 60 + Math.random() * 60, t: .8 }); }
function gromBroken(x, y) { const V = S.grom.V; S.reach = null; const G = S.grom, Q = G.relit ||= new Set(); for (const l of S.lights) if (l !== V.lamp && Math.hypot(l.x - x, l.y - y) < l.r + 60) Q.add(l); if (S.parts.length < 200) puff(x, y, 6, '#a89f90', 5, .9, 0, .8);
  if (G.dirt) { reshade(S.ground.getContext('2d'), S.m, ...G.dirt); G.dirt = null; } }
const gromSolid = (i, j) => inb(S.m, i, j) && i > 1 && i < S.m.w - 2 && j > 2 && j < S.m.h - 3 && GR_WALL.has(S.m.block[j * S.m.w + i]);
// БТР едет сквозь стены
function gromCrush() {
  const V = S.grom.V; let n = 0; for (let j = (V.y - 14) / T | 0; j <= (V.y + 5) / T; j++) for (let i = (V.x - 42) / T | 0; i <= (V.x + 42) / T; i++) if (gromSolid(i, j)) { gromBreak(i, j); n++; }
  if (n) { gromBroken(V.x + V.dir * 30, V.y); S.shake = Math.max(S.shake, 5); if ((V.cr || 0) < S.t) { V.cr = S.t + .18; SFX.noise(.35, 380, .35); } }
}
// снаряд: рвётся в круге и выносит стены вокруг
function gromShell(x, y) {
  const V = S.grom.V, m = S.m, tx = x / T | 0, ty = y / T | 0; if (!gromUp()) return; SFX.boom(hear(V.x, V.y, 900)); let n = 0;
  for (let j = ty - 2; j <= ty + 2; j++) for (let i = tx - 2; i <= tx + 2; i++) if (Math.hypot(i - tx, j - ty) < 2.4 && gromSolid(i, j)) { gromBreak(i, j); n++; }
  if (n) gromBroken(x, y);
  explode(x, y, V.shellBy ||= { team: 1, bname: 'БТР Грома', x: 0, y: 0 });
}
// подбили: БТР по инерции въезжает в дом и встаёт
function gromHurt(n, fuel) {
  if (S.grom.lure ? !fuel : fuel && S.grom.V.hp <= 3) return; // на второй половине берёт только горючее
  const G = S.grom, V = G.V, was = Math.ceil(V.hp - .01); if (!gromUp()) return; V.hp = Math.max(0, V.hp - n); V.hit = S.t + .12; S.hitT = .25; S.hitHead = false; S.shake = 8; if (n >= 1 && ['aim', 'fire', 'shell', 'horn', 'ram'].includes(V.mode)) { V.mode = 'cruise'; V.t = 1.1; }
  for (let k = 0; k < 14; k++) S.parts.push({ k: 'spark', x: V.x + (Math.random() - .5) * 50, y: V.y, z: 22, vx: (Math.random() - .5) * 200, vy: (Math.random() - .5) * 80, vz: 40 + Math.random() * 90, t: .8 });
  if (V.hp < .05) { V.hp = 0; V.mode = 'dead'; V.lamp.r = .01; S.slow = .9; G.boom = true; for (const [dx, dy] of [[0, -12], [-28, -6], [26, -8]]) explode(V.x + dx, V.y + dy, p0(), { gun: 'rpg' }); G.boom = false; gromCar(V); G.marks = []; gromDuel(false); return; }
  const now = Math.ceil(V.hp - .01); if (now < was) { log(G.lure ? `БТР горит! Осталось взрывов: ${now}` : `Броня пробита! Осталось попаданий: ${now}`, 'acc'); if (now === 4) { gromSay('breach', 'Гром: «Думаешь, за стенкой отсидишься? Я эти дома вместе с тобой сложу!»'); log('Кира: «Он через дома прёт! Не стой во дворе!»', 'radio'); } if (now === 3 && !gromCp) { gromCp = { save: gromSave(), kills: S.kills, mid: true }; log('Половина пути: погибнешь дальше, начнёшь отсюда', 'acc'); } if (now === 3) gromLure(); if (now === 4) gromMen(moreFoes(2), V); if (now === 2) { gromSay('men', 'Гром: «Десант, наружу! Достаньте его из этой норы!»'); gromMen(moreFoes(2), V); } if (now === 1) gromSay('low', 'Кира: «Весь в огне! Ещё раз в бочки, Сокол, и ему конец!»'); }
}
const p0 = () => S.player;
// вторая половина: ракеты кончились, БТР прёт за героем напролом, и его надо подставить под склады горючего
function gromLure(again) {
  const G = S.grom, V = G.V, left = S.m.fuel.filter(o => !o.burnt).length; G.lure = true; if (G.gun) { G.gun = null; syncHand(); } V.mode = 'cruise'; V.t = 2.5; V.k = 0;
  log('Гром: «Всё, Сокол, кончились твои трубы! Раздавлю!»', 'radio'); log('Кира: «Ракет больше нет! Ищи красные бочки с топливом, они раскиданы по дворам. Встань за ними, дождись, пока он попрёт, и в сторону!»', 'radio'); if (!again) log('Замани БТР в красные бочки', 'red');
}
// таран пришёлся в склад: взрыв, БТР теряет ход
function gromFuel() {
  const G = S.grom, V = G.V; if (V.mode !== 'ram') return;
  for (const o of S.m.fuel) if (!o.burnt && Math.abs(o.x - V.x) < 62 && o.y > V.y - 26 && o.y < V.y + 26) {
    o.burnt = true; o.spr = 'gr_fuel1'; blocks(S.m, o.tx, o.ty, 3, 1, 'low'); S.reach = null; for (const [dx, dy] of [[0, -8], [-18, -2], [20, -14]]) chaseBang(o.x + dx, o.y + dy); S.slow = .5; S.lights.push({ x: o.x, y: o.y - 8, r: 80, c: '255,130,50', gy: o.y, flick: true, poly: ring(80, .7) });
    for (const e of S.enemies) if (!e.dead && Math.hypot(e.x - o.x, e.y - o.y) < 60) damage(e, 200, { vx: 0, vy: 0, team: 0, src: S.player, gun: 'grenade', blast: true });
    V.vx *= .2; V.mode = 'cruise'; V.t = 2.6; V.side = -V.dir; gromHurt(1, true);
    if (gromUp() && G.lure && !S.m.fuel.some(q => !q.burnt)) { G.lure = false; log('Кира: «Бочки кончились! Бери трубы, добивай!»', 'radio'); } return; }
}
function gromCar(V) { S.m.objs.push({ type: 'firebarrel', x: V.x, y: V.y - 6, hidden: true }); S.lights.push({ x: V.x, y: V.y - 10, r: 100, c: '255,130,50', gy: V.y, flick: true, poly: ring(100, .7) }); const x = (V.x - 34) / T | 0; blocks(S.m, x, V.y / T | 0, 5, 1, 'low'); S.reach = null; for (const c of [S.player, ...S.enemies]) if (!c.dead) for (let i = 0; i < 30 && solidPx(S.m, c.x, c.y - 2); i++) c.y += 2; }
// ---------- Поединок ----------
function gromDuel(again) {
  const G = S.grom, V = G.V, p = S.player; G.stage = 3; if (G.gun) { G.gun = null; syncHand(); } const q = standNear(V, 40, 90) || { x: V.x, y: V.y + 40 };
  if (!again) { gromCp = { save: gromSave(), kills: S.kills }; log('Погибнешь дальше, начнёшь отсюда', 'acc'); } gromSay('out', 'Гром: «Живучий ты… Ладно. Всё приходится делать самому.»');
  const b = mkEnemy({ tx: 1, ty: 1, boss: 'grom', w: 'akm' }, 'raid'); Object.assign(b, { x: q.x, y: q.y, home: q, max: GR.duel, hp: GR.duel, state: 'search', last: { x: p.x, y: p.y }, wait: 0, react: 1.2, dmgMul: (b.dmgMul || 1) * .8 }); S.enemies.push(b); gromMen(moreFoes(1), V);
}
const gromSave = () => { const hp = SAVE.hp; SAVE.hp = Math.max(Math.round(S.player.hp), Math.round(S.player.max * .75)); const s = JSON.stringify(SAVE); SAVE.hp = hp; return s; };
// Дымовая завеса: объёмные клубы, а не кружки. Каждый клуб — готовая картинка с освещённым верхом и тёмным низом, стоит на земле в своём ряду по глубине,
// поэтому люди оказываются то перед дымом, то внутри него. Клубов мало (до 60), и рисуются они без поворота и сглаживания: с ними кадр дороже в четыре раза.
const SMOKE = [];
function smokeArt() {
  const r = R(77), N = 128; for (let k = 0; k < 4; k++) {
    const c = cnv(N, N), g = c.getContext('2d'), ball = (x, y, q, col, a) => { const d = g.createRadialGradient(x - q * .2, y - q * .35, q * .1, x, y, q); d.addColorStop(0, `rgba(${col},${a})`); d.addColorStop(.55, `rgba(${col},${a * .7})`); d.addColorStop(1, `rgba(${col},0)`); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); };
    for (const [n, far, q0, q1, dy, col, a] of [[12, 30, 24, 32, 8, '84,90,98', .9], [14, 32, 15, 23, 1, '132,138,145', .8], [16, 31, 9, 16, -7, '176,181,186', .65], [13, 27, 5, 11, -14, '222,224,224', .55]])
      for (let i = 0; i < n; i++) { const t = r() * 6.283, d = Math.sqrt(r()) * far; ball(N / 2 + Math.cos(t) * d, N / 2 + Math.sin(t) * d * .8 + dy, q0 + r() * (q1 - q0), col, a); }
    SMOKE.push(c);
  }
}
// n клубов расходятся от точки на far пикселей и держатся около life секунд
function gromCloud(x, y, n, far, life) {
  if (!SMOKE.length) smokeArt(); const F = S.grom.fog ||= [];
  for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / n), low = i % 3 === 0, T = life * (.75 + Math.random() * .4);
    F.push({ x, y, dx: Math.cos(a) * d * far * 2.6, dy: Math.sin(a) * d * far * 1.35, z: low ? 5 : 10 + (1 - d) * far * .6, up: low ? .5 : 2 + Math.random() * 3, R: (low ? 26 : 20) + Math.random() * 9, flat: low ? .6 : .88, im: i % 4, w: Math.random() * 6.3, s: Math.random() < .5 ? -1 : 1, t: 0, T, wait: Math.random() * .18 }); }
  if (F.length > 60) F.splice(0, F.length - 60);
}
function gromFog(dt) {
  const G = S.grom, L = [S.player, ...S.enemies].filter(c => !c.dead), f = Math.exp(-2.6 * dt);
  for (const q of G.fog) { if ((q.wait -= dt) > 0) continue; q.t += dt; q.x += (q.dx + 5) * dt; q.y += q.dy * dt; q.dx *= f; q.dy *= f; q.z += q.up * dt;
    for (const c of L) { const x = q.x - c.x, y = (q.y - c.y) * 1.6, d = Math.hypot(x, y); if (d < 20 && d > .1 && c.moving) { q.dx += x / d * 70 * dt; q.dy += y / d * 40 * dt; } } } // бегущий раздвигает дым
  G.fog = G.fog.filter(q => q.t < q.T);
}
function gromFogDraw(L, sx, sy) {
  const F = S.grom.fog, p = S.player; if (!F || !F.length) return;
  L.push([-1, () => { ctx.fillStyle = 'rgba(0,0,0,.07)'; for (const q of F) if (q.wait <= 0) { const k = Math.min(1, q.t * 2) * Math.min(1, (q.T - q.t) / 2); ctx.beginPath(); ctx.ellipse(q.x - sx, q.y - sy, q.R * k, q.R * .4 * k, 0, 0, 7); ctx.fill(); } }]);
  for (const q of F) if (q.wait <= 0) L.push([q.y + 4, () => {
    const k = q.t / q.T, W = q.R * (.35 + .65 * (1 - Math.exp(-q.t * 5)) + k * .55) * (1 + Math.sin(q.t * 1.3 + q.w) * .04), H = W * q.flat * (1 + Math.cos(q.t * 1.7 + q.w) * .07), x = q.x - sx, y = q.y - q.z - sy;
    let a = Math.min(1, q.t * 8) * Math.min(1, (1 - k) / .6) * .8; if (q.y + 4 > p.y && Math.abs(q.x - p.x) < W && Math.abs(q.y - q.z - p.y + 10) < H) a *= .4; // себя в дыму видно
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(q.s, 1); ctx.drawImage(SMOKE[q.im], -W, -H, W * 2, H * 2); ctx.restore();
  }]);
}
// ранен — кидает дым и выходит с другой стороны
function gromSmoke(b) {
  const G = S.grom, p = S.player; G.smoke = (G.smoke || 0) + 1; gromCloud(b.x, b.y, 26, 46, 7); SFX.noise(.18, 420, .35); SFX.noise(2.2, 1500, .2);
  const q = standNear(p, 110, 170); if (q) { b.x = q.x; b.y = q.y; b.path = null; b.home = q; b.state = 'search'; b.last = { x: p.x, y: p.y }; b.wait = 0; } gromCloud(b.x, b.y, 10, 24, 3);
  log(G.smoke === 1 ? 'Гром: «Я тебя учил, Сокол. Всему, кроме этого.»' : G.smoke === 3 ? 'Гром: «Хорошо бьёшься… Жаль, не на той стороне.»' : 'Гром: «Они бы всё равно погибли! Так хоть кто-то выжил!»', 'radio'); gromMen(moreFoes(G.smoke > 1 ? 2 : 1));
}

// ---------- Гранатомёт ----------
function gromArms(dt) {
  const G = S.grom, p = S.player;
  for (const o of S.m.rpgs) { o.full -= dt; const on = G.stage < 3 && o.full <= 0 && !G.lure; o.spr = on ? 'h_rpg' : 'h_ammo'; if (!on || G.stage < 2 || G.gun || p.dead || Math.hypot(o.x - p.x, o.y - 4 - p.y) > 20) continue; o.full = GR.rpgT; S.heal = null; p.reload = 0; p.cool = .25; G.gun = { id: 'rpg', n: 1, mag: 1, mods: {} }; syncHand(); SFX.reload(); gromSay('rpg', 'РПГ-7: ракета летит прямо, бери упреждение', 'acc'); }
  for (const q of G.shots.slice()) {
    q.v = Math.min(400, q.v + 900 * dt); puff(q.x, q.y, 2, '#b9b4a8', 2, .5, 0, .5); const n = Math.ceil(q.v * dt / 4);
    for (let i = 0; i < n; i++) { q.x += Math.cos(q.a) * q.v * dt / n; q.y += Math.sin(q.a) * q.v * dt / n; q.left -= q.v * dt / n; const v = gromBox(q.x, q.y); if (v || q.left <= 0 || bulletSolid(S.m, Math.floor(q.x / T), Math.floor((q.y + 8) / T))) { G.shots.splice(G.shots.indexOf(q), 1); if (v) { S.st.hits++; gunSt('rpg').hits++; gromHurt(1); q.done = 1; G.skip = true; } explode(q.x, q.y + 6, p, { gun: 'rpg' }); G.skip = false; break; } }
  }
}
function gromRocket() {
  const G = S.grom, p = S.player, a = p.aim; G.shots.push({ x: p.x + Math.cos(a) * 16, y: p.y - GUN_Y + Math.sin(a) * 16, a, v: 220, left: 460 });
  S.st.shots++; S.st.pellets++; gunSt('rpg').shots++; SFX.shot('toz'); SFX.noise(.5, 1400, .35); S.shake = 6; kickCam(-Math.cos(a) * 4, -Math.sin(a) * 4); puff(p.x - Math.cos(a) * 14, p.y - 12 - Math.sin(a) * 14, 12, '#a9a69c', 3, .5, -Math.cos(a) * 60, .7);
  G.gun = null; syncHand(); p.cool = .4;
}
const gromBox = (x, y) => { const V = S.grom.V; return gromUp() && Math.abs(x - V.x) < 42 && y > V.y - 32 && y < V.y; };
// пуля героя о броню: искры, урона нет
function gromHit(b) { if (b.team !== 0 || !gromBox(b.x, b.y)) return false; for (let k = 0; k < 3; k++) S.parts.push({ k: 'spark', x: b.x, y: b.y + 10, z: 10, vx: -b.vx * .12 + (Math.random() - .5) * 90, vy: 20, vz: 50, t: .3 }); SFX.tone(1300, .05, .04, 'triangle', 700); if (S.grom.t > 6) gromSay('ping', 'Кира: «Пулями не пробить! Ищи ящик с трубой, он отмечен!»'); return true; }
// взрыв рядом с БТР: бочка или граната героя
function gromBlast(x, y, own) { const G = S.grom, V = G.V; if (!own.team && !G.skip && gromUp() && Math.hypot(Math.max(0, Math.abs(x - V.x) - 36), y - V.y + 8) < 36) gromHurt(GR.side); }

// ---------- Экран ----------
function gromText() {
  const G = S.grom, V = G.V; if (G.stage < 2) return 'Встреться с Громом\n• Иди к фонарю в середине проспекта';
  if (G.stage === 2 && G.lure) return `Замани БТР в красные бочки\n• Осталось взрывов: ${Math.ceil(V.hp - .01)}\n• Встань за бочками и уйди, когда он попрёт`;
  if (G.stage === 2) return `Подбей БТР Грома\n• Осталось попаданий: ${Math.ceil(V.hp - .01)}\n• ${G.gun ? 'Ракета в стволе, стреляй' : 'Возьми гранатомёт из ящика'}`;
  return G.win ? `Гром мёртв. Возвращайся на базу\n${gromBody() ? '• Обыщи тело Грома\n' : ''}• Выход в начале проспекта` : 'Убей Грома';
}
function gromMarks(sx, sy) {
  const G = S.grom, V = G.V, p = S.player;
  if (G.stage === 0) arrowTo(47.5 * T, 21 * T, sx, sy, '#c89aff');
  if (G.lure && G.stage === 2) { const L = S.m.fuel.filter(o => !o.burnt).sort((a, b) => dist(a, p) - dist(b, p)); for (const o of L.slice(0, 2)) arrowTo(o.x, o.y - 40, sx, sy, '#ff7a3a'); }
  if (G.stage === 2) { if (!G.gun && !G.lure) { let b = null, d = 1e9; for (const o of S.m.rpgs) if (o.full <= 0) { const q = Math.hypot(o.x - p.x, o.y - p.y); if (q < d) { d = q; b = o; } } if (b) arrowTo(b.x, b.y - 12, sx, sy, '#e3b341'); } arrowTo(V.x, V.y - 44, sx, sy, '#ff5a4a');
    const x = Math.round(V.x - sx) - 26, y = Math.round(V.y - sy) - 48; P(ctx, 'rgba(0,0,0,.7)', x - 1, y - 1, 54, 5); P(ctx, V.hp <= 1.5 ? '#ff5a4a' : '#e3b341', x, y, Math.ceil(52 * V.hp / GR.hp), 3); }
  if (G.win) { const c = gromBody(); if (c) arrowTo(c.x, c.y - 10, sx, sy, '#e3b341'); }
  if (G.stage === 3 && gromBoss() && !gromBoss().dead) arrowTo(gromBoss().x, gromBoss().y - 20, sx, sy, '#ff5a4a');
}
// красный круг на земле: сюда сейчас прилетит
function blastRing(q, sx, sy) { const k = 1 - q.t / q.T, W = q.r || 40, H = q.r || 28; ctx.strokeStyle = 'rgba(255,70,50,.9)'; ctx.fillStyle = `rgba(255,60,40,${.1 + .2 * k})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(q.x - sx, q.y - sy, W, H, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(q.x - sx, q.y - sy, W * (1 - k), H * (1 - k), 0, 0, 7); ctx.stroke(); }
function gromDraw(L, sx, sy) {
  const G = S.grom, V = G.V; gromFogDraw(L, sx, sy);
  L.push([-1, () => { // круги от пушки, полоса тарана, линия очереди
    for (const q of G.marks) blastRing(q, sx, sy);
    if (V.mode === 'horn') { ctx.fillStyle = `rgba(255,60,40,${.14 + .1 * Math.sin(S.t * 26)})`; ctx.save(); ctx.translate(V.x - sx, V.y - 3 - sy); ctx.rotate(V.a); ctx.fillRect(0, -13, V.wild ? Math.hypot(S.player.x - V.x, S.player.y - V.y) + 80 : 420, 26); ctx.restore(); }
  }]);
  L.push([V.y, () => {
    const x = Math.round(V.x - sx), y = Math.round(V.y - sy + (Math.abs(V.vx) > 15 && gromUp() ? Math.sin(S.t * 34) * .5 : 0)); P(ctx, 'rgba(0,0,0,.45)', x - 40, y - 3, 80, 5);
    // корпус носом туда, куда едет; башня поворачивается к герою, ствол ходит по кругу: вверх — за башней, вниз — перед ней
    const im = k => V.mode === 'dead' ? toned(OBJ[k], 'dark') : V.hit > S.t ? toned(OBJ[k], 'lit') : OBJ[k], g = gromGun(), left = Math.cos(V.gunA) < 0, oy = y - V.y;
    const gun = () => { const i = im('btr_gun'); ctx.save(); ctx.translate(g.bx - sx, g.by + oy); ctx.rotate(V.gunA); if (left) ctx.scale(1, -1); ctx.drawImage(i, 0, -i.height / 3.2, i.width / 1.6, i.height / 1.6); ctx.restore(); };
    { const i = im('btr_body'); ctx.save(); ctx.translate(x, y); if (V.dir > 0) ctx.scale(-1, 1); ctx.drawImage(i, -i.width / 4, -i.height / 2 + 2, i.width / 2, i.height / 2); ctx.restore(); }
    if (Math.sin(V.gunA) < .15) gun();
    { const i = im('btr_turret'); ctx.save(); ctx.translate(Math.round(g.x - sx), y); if (!left) ctx.scale(-1, 1); ctx.drawImage(i, -i.width / 4, -35.5, i.width / 2, i.height / 2); ctx.restore(); }
    if (Math.sin(V.gunA) >= .15) gun();
    if (V.mode === 'aim') { const c = Math.cos(V.gunA), s = Math.sin(V.gunA); ctx.strokeStyle = `rgba(255,70,50,${.35 + .35 * Math.sin(S.t * 30)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(g.mx - sx, g.my + oy); ctx.lineTo(g.mx - sx + c * 420, g.my + oy + s * 420); ctx.stroke(); }
    if (V.mode === 'dead') for (let q = 0; q < 16; q++) P(ctx, ['#ffdf6a', '#ff9a3a', '#e8552a'][Math.random() * 3 | 0], x - 26 + Math.random() * 52 | 0, y - 20 - Math.random() ** 2 * 26 | 0, 2, 3);
  }]);
  for (const q of G.shots) L.push([q.y + 40, () => { ctx.save(); ctx.translate(q.x - sx, q.y - sy); ctx.rotate(q.a); P(ctx, '#2a2c26', -7, -1, 12, 3); P(ctx, '#ffb040', -12, -1, 5, 2); ctx.restore(); }]);
}

// ---------- Старт и конец ----------
function gromStart(cp) {
  if (!specialOn('grom')) return; if (!cp) gromCp = null;
  cpStart('grom', cp);
}
const gromFail = reason => missionFail(S.grom.snap, 'ГРОМ УШЁЛ', reason, gromCp && gromCp.mid ? 'Живой? Половину брони ты с него уже снял. Отдышись, и добивай.' : gromCp ? 'Живой? Коробку его ты уже спалил. Отдышись, и дожми гада.' : 'Кира тебя на себе дотащила. Отлежись. Он никуда не денется, такие сами возвращаются.', 'gromgo');
function gromDone() {
  qState('kira').prog = 1; radioQ.length = 0; const report = raidReport(true, 'проспект').replace('ЭВАКУАЦИЯ', 'ГРОМ МЁРТВ').replace('</h1>', '</h1><div class="storyend"><b>Гром</b><p>Поговори с Кирой на базе.</p></div>');
  SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.extract); SAVE.hp = Math.max(1, Math.round(S.player.hp)); logRun('win'); bankCash(); arriveBase();
  questComic(() => showScreen(report));
}
const gromHTML = () => `<div class="loc sel story"><b>Гром</b>${dangerHTML(4)}<p>Ночной проспект. Гром зовёт поговорить, но приедет не с пустыми руками. Возьми гранаты и аптечки.</p><p class="dim">Если не выйдет, снаряжение вернётся таким, каким было.</p></div>`;
// проверка без прохождения: ?test=grom, ?test=final. Настоящее сохранение не меняется
function specialTest(g, id, start) {
  writeSave = () => {}; SAVE = JSON.parse(JSON.stringify(SAVE)); SAVE.prologue = true; for (const k of LINE) { if (k === id) break; qState(lineGiver(k)).done[k] = 1; } const d = qState(g); delete d.done[id]; Object.assign(d, { active: true, cur: id, prog: 0 });
  if (!SAVE.weapon) SAVE.weapon = { id: 'ak74', mag: 30, mods: {} }; if (!SAVE.armor) SAVE.armor = { id: 'vest2', dur: ITEMS.vest2.dur }; if (!SAVE.helmet) SAVE.helmet = { id: 'helm1', dur: ITEMS.helm1.dur };
  const am = WEAPONS[SAVE.weapon.id].ammo; if (invCount(SAVE.backpack, am) < 120) invAdd(SAVE.backpack, am, 180, bagSlots()); if (!invCount(SAVE.backpack, 'medkit')) invAdd(SAVE.backpack, 'medkit', 3, bagSlots()); SAVE.hp = maxHP(); SAVE.hand = 'weapon'; start();
}
