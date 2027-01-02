// Босс-вертолёт: за кейсом «Сокол» прилетает Ми-24. Герой уходит от Военной базы на старый аэродром и сбивает его из гранатомётов (ящики по всему полю, подбираются на бегу) и из «Утёсов».
// Отдельная сцена, как погоня: heliRun помнит, с чем герой пришёл. Ставится куда угодно: heliFrom() из любого рейда, дальше бой, потом тот же выход.
// Провал возвращает к началу боя (heliRun.snap) или на базу, какой она была до рейда (heliRun.snap0).

let heliRun = null; // { snap, snap0, st, kills, timer, t, loc, story, name, body }
const HL = {
  hp: 6000, own: 0.45, // здоровье вертолёта; доля урона обычных пуль: броню берёт только 12,7 (бронебойные добавляют свою долю)
  z: 58, z2: 40,      // высота полёта и высадки
  gun: 5, runDmg: 9, // урон пули носового пулемёта и урон прохода с пушкой
  dodge: [0.3, 0.45, 0.6], flare: [0.3, 0.4, 0.5], flareT: 1.8, flareCd: 9, // по фазам: шанс увернуться от ракеты и ответить ловушками; сколько горят и как часто
  out: 340, // на сколько может вылететь за край карты
  rpgV: 390, rpgFar: 430, // скорость и дальность ракеты
  men: 2, menT: 30, menHp: 30, menAcc: 2.5, menDmg: 0.45, menSee: 150, dropDmg: 0.6, // солдаты с края карты: сколько в группе на средней, раз в сколько секунд, живы прежние или нет; слабее десанта: без брони, мажут, урон меньше (dropDmg — урон десанта); menSee — видят недалеко, чтобы не стреляли из-за кадра
  rpg: 1000, rpgT: 14, // урон попадания из гранатомёта; через сколько секунд ящик снова полон
  bags: 0.5,          // доля урона пуль, пока герой за мешками у пулемёта
};
// откуда берётся бой: какое сюжетное задание им кончается (id из STORY)
const HELI_AFTER = 'falcon';
MUSIC.TRACKS.heli = 'm-heli';
LOOKS.guards.heli = LOOKS.guards.grom;
HUNT.heli = { name: 'Вертолёт', crew: { name: 'Десантник', w: ['ak74', 'aks74u', 'm16'], hp: 50, acc: 2.6, armor: 'vest1', helm: 'helm2', nades: 0, mods: { grip: 'grip' }, say: ['Кейс у него!', 'Прижать огнём!', 'Вертушка, прикрой!'], loot: [['a545', 30, 0.6], ['bandage', 2, 0.5]] }, loot: [] };
for (const k of ['h_side', 'h_side2', 'h_front', 'h_wreck', 'h_nest', 'h_rpg', 'h_rotor0', 'h_rotor1', 'h_tail', 'h_rocket', 'h_plane', 'h_tower', 'h_sock', 'h_hangar', 'h_fuel', 'h_ammo']) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
SEE_PAST.add('h_nest'); SEE_PAST.add('h_rpg'); SEE_PAST.add('h_sock'); SEE_PAST.add('h_ammo');

// гранатомёт: один выстрел, летит прямо, по вертолёту надо бить с упреждением
Object.assign(ITEMS, { rpg: { name: 'РПГ-7', type: 'weapon', stack: 1, size: [5, 2], kg: 0 }, pg7: { name: 'Выстрел ПГ-7', type: 'ammo', stack: 1, size: [1, 1], kg: 0 } });
WEAPONS.rpg = { cls: 'mg', kick: 3, ammo: 'pg7', mag: 1, dmg: 0, rate: 0.5, spread: 0.02, pellets: 1, auto: false, reload: 1, life: 1, snd: 1, slots: [], belt: true };
GANCH.rpg = { muzzle: [211, 24], sight: [90, 8], light: [140, 30], grip: [100, 34] }; GHOLD.rpg = { k: 7, g: [116, 40], f: [94, 36], out: 5, up: 5 };
ICON.rpg = 'img/guns/rpg.png'; (GIMG.rpg = new Image()).src = ICON.rpg;

// ---------- Когда прилетает ----------
// зовётся из extractDone: вынес кейс с Военной базы — уйти просто так не дадут
const heliDue = () => !S.heli && !S.heliWon && S.story != null && STORY[S.story].id === HELI_AFTER && invCount(SAVE.backpack, STORY[S.story].item) > 0;
function heliFrom() {
  const p = S.player; closePanel(); S.heal = S.search = null; p.hp = Math.max(p.hp, p.max * 0.6); SAVE.hp = Math.round(p.hp); // по дороге перевязался
  heliRun = { snap: JSON.stringify(SAVE), snap0: S.snap0 || JSON.stringify(SAVE), st: JSON.stringify(S.st), kills: S.kills, timer: S.timer, t: S.t, loc: S.loc, story: S.story, name: S.m.name, body: { bleed: false, leg: p.leg, arm: p.arm, food: Math.max(25, p.food), water: Math.max(25, p.water) } };
  heliGo();
}
function heliGo() { SAVE = JSON.parse(heliRun.snap); hideScreen(); startScene('raid', { loc: 'heli', snap: heliRun.snap }); }

// ---------- Карта: заброшенный аэродром ----------
const HNESTS = [[17, 15], [49, 14], [33, 33]], HRPG = [[8, 22], [26, 23], [41, 22], [57, 21], [20, 34], [46, 35], [24, 14], [44, 10]];
function buildHeli() {
  const W = 68, H = 46, m = newMap(W, H, '"'), r = R(7071);
  Object.assign(m, { name: 'Старый аэродром', tod: 'сумерки', ambient: 0.3, rain: false, seed: 7071, danger: 4 });
  for (let i = 0; i < 70; i++) fill(m, r() * W | 0, r() * H | 0, 2 + r() * 6 | 0, 1 + r() * 3 | 0, ',');
  road(m, 0, 21, W, 6, 'h'); fill(m, 26, 8, 16, 13, '.'); fill(m, 28, 27, 11, 9, '.');
  const put = (spr, x, y, n = 1, d = 1, b = 'o') => { const o = obj(m, 'decor', x, y, { spr, solid: false }); o.cells = n; o.x = x * T + n * T / 2; if (b) blocks(m, x, y - d + 1, n, d, b); return o; };
  for (let x = 0; x < W; x++) for (const y of [0, 1, H - 2, H - 1]) obj(m, 'tree', x, y, { v: r() * 5 | 0 });
  for (let y = 2; y < H - 2; y++) for (const x of [0, W - 1]) if (y < 21 || y > 26) obj(m, 'tree', x, y, { v: r() * 5 | 0 });
  blocks(m, 0, 21, 1, 6, 'fence'); blocks(m, W - 1, 21, 1, 6, 'fence');
  // укрытия: ангар, вышка, старые самолёты, контейнеры. За ними вертолёт не достаёт
  put('h_hangar', 28, 11, 12, 4); put('h_tower', 23, 10, 3, 2);
  put('h_plane', 6, 12, 8, 2); put('h_plane', 52, 34, 8, 2); put('h_fuel', 44, 19, 5, 1); put('h_fuel', 14, 29, 5, 1); put('h_sock', 60, 18); put('h_sock', 9, 31);
  for (const [x, y, w, h, b] of [[22, 16, 5, 2, 'cg'], [41, 13, 5, 2, 'cu'], [55, 13, 2, 4, 'cg'], [11, 18, 5, 1, 'wall'], [23, 31, 5, 2, 'cr'], [40, 31, 5, 2, 'cg'], [30, 24, 4, 1, 'wall'], [46, 25, 4, 1, 'wall'], [16, 23, 4, 1, 'wall'], [58, 24, 1, 3, 'wall'], [8, 35, 5, 2, 'cu'], [26, 38, 5, 2, 'cg'], [44, 39, 6, 2, 'cr'], [36, 17, 4, 1, 'wall']]) blocks(m, x, y, w, h, b);
  for (const [x, y] of [[21, 28], [38, 28], [52, 20], [8, 20], [30, 19]]) blocks(m, x, y, 2, 1, 'barrier');
  for (const [x, y] of [[10, 15], [20, 37], [55, 29], [36, 40], [60, 37], [48, 8], [15, 7]]) put('d_pallets', x, y);
  for (const [x, y] of [[13, 20], [32, 28], [50, 28], [62, 28]]) obj(m, 'lamp', x, y, { light: { r: 80, c: '255,220,150' } });
  obj(m, 'firebarrel', 25, 20, { light: { r: 70, c: '255,140,50' } }); obj(m, 'firebarrel', 43, 29, { light: { r: 70, c: '255,140,50' } });
  m.nests = HNESTS.map(([x, y]) => { const o = put('h_nest', x, y, 1, 1, 0); o.x = x * T + 8; o.interact = 'utes'; put('h_ammo', x + 3, y); return o; });
  m.rpgs = HRPG.map(([x, y]) => Object.assign(put('h_rpg', x, y, 1, 1, 0), { full: 0 }));
  const med = () => [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }]; cont(m, 'medbag', 24, 18, med()); cont(m, 'medbag', 46, 16, med()); cont(m, 'medbag', 30, 35, med()); cont(m, 'medbag', 9, 24, [{ id: 'bandage', n: 2 }, { id: 'splint', n: 1 }]);
  cont(m, 'crate', 27, 19, []); cont(m, 'crate', 42, 34, []);
  scatterTrees(m, r, 45, (x, y) => (y < 8 && (x < 20 || x > 44)) || y > 38 || (x > 60 && (y < 17 || y > 29)));
  m.start = { x: 5 * T + 8, y: 24 * T };
  return m;
}

// ---------- Начало ----------
function heliSetup() {
  const Q = heliRun, p = S.player, H = S.heli = { x: S.m.w * T + 260, y: 20 * T, z: HL.z, vx: 0, vy: 0, hp: HL.hp, max: HL.hp, bname: 'Вертолёт «Крокодил»', team: 1, dir: -1, turn: -1, tilt: 0, ph: 1,
    mode: 'wait', t: 7, orb: 0, spin: 1, list: [], fires: [], rockets: [], trc: [], ropes: [], shots: [], flares: [], flT: 0, flCd: 5, flGo: 0, flN: 0, flE: 0, mvT: 2, menT: 14, zt: HL.z, jk: 0, jw: 0, rpg: null, nav: 0, on: null, gun: null, flash: 0, note: -99, wreck: null, said: {} };
  S.st = JSON.parse(Q.st); S.kills = Q.kills; S.timer = 1e6; S.meal = null; Object.assign(p, Q.body); p.aim = 0;
  // патроны к оружию героя: против десанта
  for (const c of S.conts) if (c.type === 'crate') { for (const g of new Set(GUN_SLOTS.map(s => SAVE[s]).filter(Boolean).map(w => WEAPONS[w.id].ammo))) c.items.push({ id: g, n: Math.min(ITEMS[g].stack, 60) }); c.items.push({ id: 'grenade', n: 1 }); }
  H.lamp = { x: H.x, y: H.y, r: 62, c: '215,230,255', gy: H.y, poly: ring(62, 0.62) }; H.flLamp = { x: H.x, y: H.y, r: 0.01, c: '255,205,120', gy: H.y, poly: ring(130, 0.7) }; S.lights.push(H.lamp, H.flLamp);
  heliBar(true);
  log('Дед: «Сокол, слышу винты! За кейсом прислали вертушку. На аэродроме полно ящиков с гранатомётами: хватай на бегу и лупи!»', 'radio');
}
const HSAY = {
  run: ['Дед: «Заходит на тебя! Уйди с красной полосы!»'], rocket: ['Дед: «Ракеты! Где красные круги, там не стой!»'], gun: ['Дед: «Пулемёт в носу! Прячься за стену или беги, пока догоняет!»'],
  flare: ['Дед: «Ловушки! Пока горят, ракета уйдёт на них. Подожди!»'],
  drop: ['Дед: «Высаживает десант! Пока висит, бей по нему!»'],
};
function heliSay(k) { const H = S.heli; if (H.said[k]) return; H.said[k] = 1; radioCut(); log(HSAY[k][0], 'radio'); }

// ---------- «Утёс» на треноге ----------
const utesPrompt = () => '[E] Встать к «Утёсу»';
function utesUse(o) {
  const H = S.heli, p = S.player;
  S.heal = null; p.reload = 0; H.on = o; H.held = true; p.x = o.x; p.y = o.y - 5; p.moving = false; H.gun = { id: 'utes', n: 1, mag: 100, mods: {} }; syncHand(); SFX.reload();
  if (!H.told) { H.told = 1; log(`Лента на 100 выстрелов${TOUCH ? '' : ', [R]: новая'}. Любой шаг: отойти от пулемёта`, 'acc'); }
}
function utesLeave() { const H = S.heli; if (!H || !H.on) return; H.on = null; H.gun = H.rpg; S.player.reload = 0; syncHand(); }
// ---------- Гранатомёт ----------
function rpgTake(dt) {
  const H = S.heli, p = S.player; for (const o of S.m.rpgs) { o.full -= dt; o.spr = o.full > 0 ? 'h_ammo' : 'h_rpg'; if (o.full > 0 || H.rpg || H.on || p.dead || Math.hypot(o.x - p.x, o.y - 4 - p.y) > 20) continue; o.full = HL.rpgT; S.heal = null; p.reload = 0; p.cool = 0.25; H.gun = H.rpg = { id: 'rpg', n: 1, mag: 1, mods: {} }; syncHand(); SFX.reload(); if (!H.told2) { H.told2 = 1; log('РПГ-7: ракета летит прямо, бери упреждение', 'acc'); } }
}
function rpgDrop() { const H = S.heli; H.rpg = null; if (!H.on) H.gun = null; syncHand(); }
function rpgFire() {
  // рядом с прицелом десант — рвётся там, на земле; иначе летит по вертолёту: поверх стен, пока не кончится дальность
  const H = S.heli, p = S.player, x = aimX() + S.cx, y = aimY() + S.cy, a = p.aim, x0 = p.x + Math.cos(a) * 20, y0 = p.y - GUN_Y + Math.sin(a) * 20;
  const low = !heliBox(x, y, 20) && S.enemies.some(e => !e.dead && Math.hypot(e.x - x, e.y - 8 - y) < 36), d = low ? Math.max(50, Math.hypot(x - x0, y - y0)) : HL.rpgFar;
  H.shots.push({ x: x0, y: y0, a, low, left: d, t: 0 });
  if (!low && heliUp() && H.mode !== 'drop') { const k = H.ph - 1, l = Math.hypot(H.x - p.x, H.y - H.z - p.y); if (l < 330) { if (H.flCd <= 0 && Math.random() < HL.flare[k]) H.flGo = 0.2; else if (Math.random() < HL.dodge[k]) heliJink(0.18, a); } }
  S.st.shots++; S.st.pellets++; gunSt('rpg').shots++; SFX.shot('toz'); SFX.noise(0.5, 1400, 0.35); S.shake = Math.min(6, S.shake + 3); kickCam(-Math.cos(a) * 4, -Math.sin(a) * 4);
  puff(p.x - Math.cos(a) * 14, p.y - 12 - Math.sin(a) * 14, 12, '#a9a69c', 3, 0.5, -Math.cos(a) * 60, 0.7); rpgDrop(); p.cool = 0.35;
}
function rpgFly(dt) {
  const H = S.heli;
  for (let i = H.shots.length - 1; i >= 0; i--) {
    const q = H.shots[i]; q.t += dt; const v = Math.min(q.left, HL.rpgV * Math.min(1, 0.55 + q.t * 2.5) * dt); let lure = null;
    // горят ловушки: ракету рядом с вертолётом уводит к ближайшей
    if (!q.low && H.flT > 0 && Math.hypot(q.x - H.x, q.y - H.y + H.z) < 115) { lure = H.flares.reduce((b, f) => !b || Math.hypot(f.x - q.x, f.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y) ? f : b, null); if (lure) q.a = Math.atan2(lure.y - q.y, lure.x - q.x); }
    q.left -= v; q.x += Math.cos(q.a) * v; q.y += Math.sin(q.a) * v;
    S.parts.push({ k: 'puff', c: '#c9c4b8', a: 0.5, x: q.x, y: q.y, z: 0, dx: 0, dy: 0, up: 4, t: 0.6, T: 0.6, r: 2 });
    if (lure && Math.hypot(lure.x - q.x, lure.y - q.y) < 9) { H.shots.splice(i, 1); heliBang(q.x, q.y); } else if (!q.low && !lure && heliBox(q.x, q.y, -5)) { H.shots.splice(i, 1); rpgHit(q); } else if (q.left <= 0) { H.shots.splice(i, 1); if (q.low) explode(q.x, q.y + 8); else heliBang(q.x, q.y); }
  }
}
// ---------- Манёвры и ловушки ----------
// рывок поперёк полёта ракеты (или куда попало), через wait секунд
function heliJink(wait, a = Math.random() * 6.28) { const H = S.heli, s = Math.random() < .5 ? 1 : -1; H.jw = wait; H.jk = 0.55; H.jx = -Math.sin(a) * s * 620; H.jy = Math.cos(a) * s * 420; if (Math.abs(H.jx) < 260) H.jx = 260 * (Math.random() < .5 ? 1 : -1); }
function heliMoves(dt) {
  const H = S.heli, p = S.player; H.flCd -= dt; H.flT -= dt;
  // сам по себе: меняет сторону, рыскает, то выше, то ниже
  if (H.mode === 'orbit' && (H.mvT -= dt) <= 0) { H.mvT = 0.9 + Math.random() * 1.3; const k = Math.random(); if (k < 0.35) H.spin *= -1; else if (k < 0.75) heliJink(0); H.zt = HL.z + (Math.random() - .5) * 44; }
  if (H.jk > 0 && ['orbit', 'gun', 'rocket'].includes(H.mode)) { if (H.jw > 0) H.jw -= dt; else { H.jk -= dt; H.vx += H.jx * dt; H.vy += H.jy * dt; } } else H.jk = 0;
  H.x = clamp(H.x, -HL.out, S.m.w * T + HL.out); /* за край карты вылетать можно: он в воздухе, а проход по прямой должен доходить до конца */ H.y = clamp(H.y, 60, S.m.h * T + 30);
  if (H.rpg && H.mode === 'orbit' && H.flCd <= 0 && !(H.flGo > 0) && Math.random() < dt * 0.12) H.flGo = 0.01; // увидел трубу — отстрелил заранее
  if (H.flGo > 0 && (H.flGo -= dt) <= 0) { H.flCd = HL.flareCd; H.flT = HL.flareT; H.flN = 14; H.flE = 0; heliSay('flare'); }
  if (H.flN > 0 && (H.flE -= dt) <= 0) { H.flE = 0.05; H.flN--; const s = H.flN % 2 ? 1 : -1; H.flares.push({ x: H.x - H.turn * 10, y: H.y - H.z + 6, vx: s * (60 + Math.random() * 90) + H.vx * 0.4, vy: -35 - Math.random() * 30, t: HL.flareT }); SFX.noise(0.12, 2600, 0.1 * hear(H.x, H.y, 900).v); }
  for (let i = H.flares.length - 1; i >= 0; i--) { const f = H.flares[i]; if ((f.t -= dt) <= 0 || H.flT <= 0) { H.flares.splice(i, 1); continue; } f.vx *= 1 - dt * 1.3; f.vy += 70 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (Math.random() < dt * 14) S.parts.push({ k: 'puff', c: '#d8d2c6', a: 0.35, x: f.x, y: f.y, z: 0, dx: 0, dy: 0, up: 8, t: 0.9, T: 0.9, r: 2 }); }
  const l = H.flLamp; l.x = H.x; l.y = l.gy = H.y; l.r = H.flT > 0 ? 130 * Math.min(1, H.flT * 2) : 0.01;
}
// попадание сбивает вертолёт с атаки: его ведёт в сторону, заход срывается
function rpgHit(q) {
  const H = S.heli; heliBang(q.x, q.y); S.hitT = 0.25; S.hitHead = false; H.flash = 0.15; H.tilt = H.dir * -0.45; H.vx += Math.cos(q.a) * 130; H.vy += Math.sin(q.a) * 60;
  for (let k = 0; k < 14; k++) S.parts.push({ k: 'spark', x: q.x, y: H.y, z: H.z, vx: (Math.random() - .5) * 200, vy: (Math.random() - .5) * 80, vz: 40 + Math.random() * 90, t: 0.8 });
  S.st.hits++; S.st.dmg += HL.rpg; const g = gunSt('rpg'); g.hits++; g.dmg += HL.rpg; H.hp -= HL.rpg; if (H.hp <= 0) { H.hp = 0; heliDown(); return; }
  if (['gun', 'aim', 'run', 'rocket'].includes(H.mode)) { H.zone = null; H.rockets = H.rockets.filter(r => r.t <= r.fly); heliCalm(); H.t += 0.8; }
}
// зовётся из updatePlayer: true — герой у пулемёта и стоит. Клавиши, зажатые при подходе, не сбивают: сначала их надо отпустить
function utesHold(mv) {
  const H = S.heli; if (!H.on) return false;
  if (!mv) H.held = false; if (mv && !H.held) { utesLeave(); return false; }
  return true;
}

// ---------- Полёт ----------
const heliUp = () => S.heli && !['wait', 'fall', 'dead'].includes(S.heli.mode);
function heliFly(H, tx, ty, v, dt, k = 2.2) {
  const dx = tx - H.x, dy = ty - H.y, l = Math.hypot(dx, dy) || 1, s = Math.min(v, l * 1.8);
  H.vx += (dx / l * s - H.vx) * Math.min(1, dt * k); H.vy += (dy / l * s - H.vy) * Math.min(1, dt * k); H.x += H.vx * dt; H.y += H.vy * dt;
}
function updateHeli(dt) {
  const H = S.heli, p = S.player, m = S.m; H.t -= dt; H.flash -= dt;
  for (let i = H.trc.length - 1; i >= 0; i--) if ((H.trc[i].t -= dt) <= 0) H.trc.splice(i, 1);
  rpgTake(dt); rpgFly(dt); heliRockets(dt); heliRopes(dt); heliHum(H.mode === 'dead' ? 0 : clamp(1.15 - Math.hypot(H.x - p.x, H.y - p.y) / 620, 0.05, 1), clamp((H.x - p.x) / 260, -1, 1));
  if (H.mode === 'dead') return;
  if (H.mode === 'wait') { if (H.t < 5) { H.y = p.y; } if (H.t <= 0) { H.mode = 'orbit'; H.t = 5; } heliLamp(); return; }
  if (H.mode === 'fall') { heliFall(dt); return; }
  if (p.dead) { H.fires = []; H.zone = null; heliFly(H, H.x + H.dir * 200, H.y, 90, dt); heliPose(H, dt); heliLamp(); return; }
  // фазы: чем меньше здоровья, тем злее; на переходе — десант
  const k = H.hp / H.max, ph = k > 0.66 ? 1 : k > 0.33 ? 2 : 3; if (ph > H.ph) { H.ph = ph; if (ph === 2) H.list.unshift('drop'); /* десант один за бой */ log(ph === 2 ? 'Дед: «Задымил! Бей, не давай уйти!»' : 'Дед: «Горит! Ещё немного, Сокол, дожимай!»', 'radio'); }
  const fast = [1, 1.12, 1.25][H.ph - 1];
  if (H.mode === 'orbit') {
    // кружит вокруг героя, оставаясь в кадре
    H.orb += dt * 0.7 * H.spin * fast; const a = H.orb; heliFly(H, clamp(p.x + Math.cos(a) * VW * 0.31, 40, m.w * T - 40), clamp(p.y + HL.z - 38 + Math.sin(a) * VH * 0.2, 70, m.h * T + 20), 165 * fast, dt);
    if (H.t <= 0) heliNext();
  } else if (H.mode === 'gun') { // очередь идёт за героем: шагом не уйти, бегом можно; за стеной не достаёт
    heliFly(H, H.gx, H.gy, 60, dt);
    if (H.t < H.T - 0.7) {
      const dx = p.x - H.ax, dy = p.y - H.ay, l = Math.hypot(dx, dy) || 1, v = 66 * fast; H.ax += dx / l * Math.min(l, v * dt); H.ay += dy / l * Math.min(l, v * dt);
      H.fireT = (H.fireT || 0) - dt; if (H.fireT <= 0) { H.fireT = 0.085; heliShot(H.ax + (Math.random() - .5) * 20, H.ay + (Math.random() - .5) * 13, HL.gun, 7); }
    }
    if (H.t <= 0) heliCalm();
  } else if (H.mode === 'aim') { // встаёт на прямую; полоса уже видна
    heliFly(H, H.sx, H.zone.y, 230 * fast, dt, 4); if (H.t > 0.85) H.zone.y += clamp(p.y - H.zone.y, -70 * dt, 70 * dt);
    if (H.t <= 0) { H.mode = 'run'; H.t = 4; H.last = H.x; }
  } else if (H.mode === 'run') { // проход с пушкой вдоль полосы
    const Z = H.zone; H.vx += (Z.d * 300 * fast - H.vx) * Math.min(1, dt * 5); H.vy = 0; H.x += H.vx * dt; H.y += (Z.y - H.y) * Math.min(1, dt * 4);
    const hx = H.x + Z.d * 74; H.fireT = (H.fireT || 0) - dt; if (H.fireT <= 0 && Math.abs(hx - Z.x) < 250) { H.fireT = 0.05; for (const s of [-1, 1]) heliShot(hx + (Math.random() - .5) * 16, Z.y + s * 7 + (Math.random() - .5) * 8, HL.runDmg, 10); }
    if ((H.x - Z.x) * Z.d > 215 || H.t <= 0) { H.zone = null; heliCalm(); }
  } else if (H.mode === 'rocket') { heliFly(H, H.gx, H.gy, 50, dt); if (H.t <= 0) heliCalm(); }
  else if (H.mode === 'drop') { // летит к месту, снижается, люди спускаются по тросам
    heliFly(H, H.gx, H.gy, 150, dt, 3); const near = Math.hypot(H.gx - H.x, H.gy - H.y) < 14; H.z += ((near || H.down ? HL.z2 : HL.z) - H.z) * Math.min(1, dt * 2);
    if (near && !H.down) { H.down = true; H.t = 5.5; H.left = moreFoes(H.ph); H.ropeT = 0.8; heliSay('drop'); }
    if (H.down) { H.ropeT -= dt; if (H.left > 0 && H.ropeT <= 0) { H.ropeT = 0.75; H.left--; H.ropes.push({ s: H.left % 2 ? -1 : 1, k: 0, say: !H.left }); } if (H.t <= 0) { H.down = false; heliCalm(); } }
    else if (H.t < -6) heliCalm();
  }
  if (H.mode !== 'drop') H.z += ((H.zt || HL.z) - H.z) * Math.min(1, dt * 1.8);
  heliMen(dt); heliMoves(dt); heliPose(H, dt); heliLamp(); heliSmoke(dt);
}
// куда смотрит: на героя, на проходе — вперёд. turn плавно идёт от −1 к 1, посередине виден нос
function heliPose(H, dt) {
  const w = H.zone ? H.zone.d : S.player.x > H.x + 25 ? 1 : S.player.x < H.x - 25 ? -1 : H.dir; H.dir = w; H.turn += clamp(w - H.turn, -dt * 3.2, dt * 3.2);
  const t = clamp(H.vx / 260, -1, 1) * 0.2; H.tilt += (t - H.tilt) * Math.min(1, dt * 4);
}
// прожектор ползёт за героем
function heliLamp() {
  const H = S.heli, l = H.lamp, p = S.player, on = heliUp(), x = H.x + H.dir * 90, y = H.y + 10, d = Math.hypot(p.x - H.x, p.y - H.y) < 300;
  const tx = d ? p.x : x, ty = d ? p.y : y; l.x += (tx - l.x) * 0.05; l.y += (ty - l.y) * 0.05; l.gy = l.y; l.r = on ? 62 : 0.01;
}
function heliSmoke(dt) {
  const H = S.heli, k = H.hp / H.max; if (k > 0.66) return; const hot = k < 0.33;
  if (Math.random() < dt * (hot ? 34 : 16)) S.parts.push({ k: 'puff', c: hot ? (Math.random() < .2 ? '#c8602a' : '#1f2022') : '#55585a', a: 0.5, x: H.x + H.turn * 8 + (Math.random() - .5) * 14, y: H.y, z: H.z + 16, dx: -H.vx * 0.3, dy: 0, up: 22, t: 1.1, T: 1.1, r: hot ? 4 : 3 });
}

// ---------- Атаки ----------
function heliCalm() { const H = S.heli; H.mode = 'orbit'; H.t = [3, 2.6, 2.2][H.ph - 1] + Math.random() * 0.8 + (S.enemies.filter(e => !e.dead).length > 1 ? 1 : 0); /* рядом пехота — вертолёт бьёт реже */ H.spin = Math.random() < .5 ? 1 : -1; H.orb = Math.atan2((H.y - S.player.y - HL.z) / 65, (H.x - S.player.x) / 150); }
function heliNext() {
  const H = S.heli, p = S.player; if (!H.list.length) H.list = [['gun', 'rocket', 'run'], ['run', 'rocket', 'gun', 'rocket'], ['rocket', 'run', 'run', 'gun', 'rocket']][H.ph - 1].slice();
  const a = H.list.shift(), side = H.x >= p.x ? 1 : -1; H.mode = a; if (a !== 'drop') heliSay(a);
  if (a === 'gun') { H.T = H.t = 3.6 + H.ph * 0.3; const q = Math.random() * 6.28; H.gx = p.x + side * 130; H.gy = clamp(p.y + HL.z - 62, 70, S.m.h * T); H.ax = p.x + Math.cos(q) * 75; H.ay = p.y + Math.sin(q) * 55; }
  if (a === 'run') { H.mode = 'aim'; H.t = 1.9; H.zone = { x: p.x, y: p.y, d: -side }; H.sx = p.x + side * 215; }
  if (a === 'rocket') { H.gx = p.x + side * 140; H.gy = clamp(p.y + HL.z - 50, 70, S.m.h * T); H.t = 2.2; heliSalvo([5, 7, 10][H.ph - 1]); }
  if (a === 'drop') { H.t = 0; H.down = false; const C = standNear(p, 130, 200); if (!C) { heliCalm(); return; } H.gx = C.x; H.gy = C.y; }
}
// свободное место на расстоянии от d0 до d1 от героя, до которого можно дойти
function standNear(p, d0, d1) {
  const m = S.m, ok = S.reach = S.reach || reach(m, m.start.x / T | 0, m.start.y / T | 0);
  for (let i = 0; i < 200; i++) { const a = Math.random() * 6.28, d = d0 + Math.random() * (d1 - d0), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.6, tx = x / T | 0, ty = y / T | 0; if (inb(m, tx, ty) && ty > 4 && ok[ty * m.w + tx] && ok[ty * m.w + tx + 1] && ok[ty * m.w + tx - 1]) return { x: tx * T + 8, y: ty * T + 12 }; }
  return null;
}
// закрыт ли герой от вертолёта: стена, контейнер или самолёт вплотную с его стороны
function heliCover(p) { const H = S.heli, a = Math.atan2(H.y - p.y, H.x - p.x); return !shotClear(S.m, p.x, p.y - 2, p.x + Math.cos(a) * 30, p.y - 2 + Math.sin(a) * 30); }
function heliShot(x, y, dmg, r) {
  const H = S.heli, p = S.player, nx = H.x + H.turn * 73, ny = H.y - H.z + 17; H.trc.push({ x0: nx, y0: ny, x, y, t: 0.07 }); H.mz = 0.05;
  const h = hear(H.x, H.y, 900); SFX.shot('pkm', { v: h.v * 0.7, pan: h.pan, muff: false });
  const tx = x / T | 0, ty = y / T | 0; if (bulletSolid(S.m, tx, ty)) { for (let i = 0; i < 3; i++) S.parts.push({ k: 'spark', x, y, z: 14, vx: (Math.random() - .5) * 90, vy: (Math.random() - .5) * 50, vz: 40, t: 0.25 }); }
  else { for (let i = 0; i < 3; i++) S.parts.push({ k: 'chip', c: Math.random() < .5 ? '#8a7f68' : '#5a5344', x, y, z: 1, vx: (Math.random() - .5) * 50, vy: (Math.random() - .5) * 30, vz: 50 + Math.random() * 50, t: 0.4 }); puff(x, y, 3, '#8d8370', 1, 0.35, 0, 0.35); }
  if (p.dead || Math.hypot(x - p.x, (y - p.y) * 1.2) > r || heliCover(p)) return;
  damage(p, dmg, { vx: (p.x - H.x) * 1.5, vy: 60, team: 1, src: H, gun: 'heli' });
}
// ракеты: красный круг на земле, через полторы секунды прилетает
function heliSalvo(n) {
  const H = S.heli, p = S.player, C = [[p.x, p.y]];
  for (let i = 0; C.length < n && i < 200; i++) { const a = Math.random() * 6.28, d = 45 + Math.random() * 105, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.75; if (x > 30 && y > 40 && x < S.m.w * T - 30 && y < S.m.h * T - 40 && C.every(q => Math.hypot(q[0] - x, q[1] - y) > 34)) C.push([x, y]); }
  C.forEach(([x, y], i) => H.rockets.push({ x, y, t: 1.5 + i * 0.16, s: i % 2 ? 1 : -1, fly: 0.45 }));
}
function heliRockets(dt) {
  const H = S.heli;
  for (let i = H.rockets.length - 1; i >= 0; i--) {
    const q = H.rockets[i], was = q.t; q.t -= dt;
    if (was > q.fly && q.t <= q.fly) { if (!heliUp()) { H.rockets.splice(i, 1); continue; } q.x0 = H.x + H.turn * 14; q.y0 = H.y - H.z + 6; const h = hear(H.x, H.y, 900); SFX.noise(0.35, 1600, 0.25 * h.v); }
    if (q.x0 != null && q.t > 0) { const k = 1 - q.t / q.fly; S.parts.push({ k: 'puff', c: '#b9b4a8', a: 0.4, x: q.x0 + (q.x - q.x0) * k, y: q.y0 + (q.y - q.y0) * k, z: 0, dx: 0, dy: 0, up: 5, t: 0.5, T: 0.5, r: 1.5 }); }
    if (q.t > 0) continue; H.rockets.splice(i, 1); explode(q.x, q.y, H);
  }
}
function heliRopes(dt) {
  const H = S.heli;
  for (let i = H.ropes.length - 1; i >= 0; i--) {
    const q = H.ropes[i]; if (!heliUp()) { H.ropes.splice(i, 1); continue; } q.k += dt / 0.9; if (q.k < 1) continue; H.ropes.splice(i, 1);
    let x = H.x + q.s * 16, y = H.y; if (solidPx(S.m, x, y - 2)) x = H.x; if (solidPx(S.m, x, y - 2)) { const c = standNear(H, 0, 40); if (!c) continue; x = c.x; y = c.y; }
    const e = mkEnemy({ tx: 1, ty: 1, w: pick(HUNT.heli.crew.w), guard: 'heli' }, 'raid'); Object.assign(e, { x, y, home: { x, y }, state: 'search', last: { x: S.player.x, y: S.player.y }, wait: 0, sight: 190, dmgMul: e.dmgMul * HL.dropDmg }); S.enemies.push(e);
    if (q.say) bark(e, null, pick(HUNT.heli.crew.say));
  }
}

// ---------- Солдаты с края карты ----------
// группа выходит с дороги или из леса, за кадром, и идёт на героя
function heliMen(dt) {
  const H = S.heli, p = S.player, m = S.m, live = S.enemies.filter(e => !e.dead);
  for (const e of live) if (e.edge && e.state !== 'combat' && (e.edge -= dt) <= 0) { e.edge = 4; e.last = { x: p.x, y: p.y }; e.state = 'search'; } // не теряют героя надолго
  if ((H.menT -= dt) > 0) return; H.menT = HL.menT; const n = moreFoes(HL.men);
  const ok = S.reach = S.reach || reach(m, m.start.x / T | 0, m.start.y / T | 0), C = [];
  for (let y = 5; y < m.h - 4; y++) for (let x = 1; x < m.w - 1; x++) { if (x > 4 && x < m.w - 5 && y > 8 && y < m.h - 8 || !ok[y * m.w + x]) continue; const q = { x: x * T + 8, y: y * T + 12 }, dx = Math.abs(q.x - p.x), dy = Math.abs(q.y - p.y); if ((dx > VW / 2 + 20 || dy > VH / 2 + 20) && Math.hypot(dx, dy) < 560) C.push(q); }
  if (!C.length) { H.menT = 4; return; } const a = pick(C), L = C.sort((u, v) => dist(u, a) - dist(v, a)).filter((q, i) => i % 2 === 0).slice(0, n);
  for (const q of L) { const e = mkEnemy({ tx: 1, ty: 1, w: pick(['ak74', 'aks74u', 'kedr']), guard: 'heli' }, 'raid'); Object.assign(e, { armor: null, helmet: null, hp: HL.menHp, max: HL.menHp, acc: HL.menAcc, dmgMul: e.dmgMul * HL.menDmg, x: q.x, y: q.y, home: q, bname: 'Солдат', edge: 4, state: 'search', last: { x: p.x, y: p.y }, wait: 0, sight: HL.menSee }); S.enemies.push(e); }
  const dx = a.x - p.x, dy = a.y - p.y, side = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'с востока' : 'с запада' : dy > 0 ? 'с юга' : 'с севера';
  if (!H.said.men) { H.said.men = 1; radioCut(); log(`Дед: «Пехота ${side}! Не дай зажать себя между ними и вертушкой!»`, 'radio'); } log(`Солдаты ${side}!`, 'red');
}

// ---------- Попадания ----------
const heliBox = (x, y, d = 0) => { const H = S.heli; return heliUp() && Math.abs(x - H.x) < 22 + 46 * Math.abs(H.turn) + d && Math.abs(y - (H.y - H.z)) < 17 + d; };
// выстрел в сторону вертолёта идёт поверх стен: он высоко
const heliAimed = a => !!a && !!S.heli && heliBox(a.x, a.y, 14);
function heliHit(b) {
  if (b.team !== 0 || !heliBox(b.x, b.y)) return false; const H = S.heli, big = b.gun === 'utes', dmg = b.dmg * (big ? 1 : HL.own + (1 - HL.own) * 0.6 * (b.pen || 0));
  S.hitT = 0.15; S.hitHead = false; S.st.hits++; S.st.dmg += dmg; const g = gunSt(b.gun); g.hits++; g.dmg += dmg; metalHit(b, b.y); if (big) H.flash = 0.05;
  if (!big && S.t - H.note > 25) { H.note = S.t; if (H.hp > H.max * 0.35) log('Пули почти не берут броню. Хватай гранатомёт из ящика', 'red'); }
  H.hp -= dmg; if (H.hp <= 0) { H.hp = 0; heliDown(); } return true;
}
// подбит: крутится, теряет высоту и падает подальше от героя
function heliDown() {
  const H = S.heli, p = S.player; H.flLamp.r = 0.01; Object.assign(H, { flares: [], flT: 0, mode: 'fall', t: 3.2, T: 3.2, zone: null, rockets: [], fires: [], z0: H.z, vz: 0 }); S.kills++; SAVE.kills++; gainExp(EXP.boss * 2); S.st.boss = H.bname;
  let b = null, bd = -1; for (let i = 0; i < 25; i++) { const c = standNear(p, 120, 210); if (!c) break; const d = -Math.hypot(c.x - H.x, c.y - H.y); if (!b || d > bd) { b = c; bd = d; } } H.gx = b ? b.x : clamp(H.x, 60, S.m.w * T - 60); H.gy = b ? b.y : H.y; H.fv = Math.max(90, Math.hypot(H.gx - H.x, H.gy - H.y) / 2); // подбили за краем карты — успевает упасть на поле
  heliBang(H.x, H.y - H.z); radioCut(); log('Дед: «Падает! Падает, зараза! В сторону, Сокол!»', 'radio');
}
function heliBang(x, y) { S.shake = Math.min(8, S.shake + 5); S.flash = Math.min(0.3, S.flash + 0.1); SFX.boom(hear(x, y, 1200)); S.parts.push({ k: 'flash', cls: 'boom', lr: 150, x, y, t: 0.12, a: 0, z: 0 }); boomFx(x, y); }
function heliFall(dt) {
  const H = S.heli, k = 1 - Math.max(0, H.t) / H.T; heliFly(H, H.gx, H.gy, H.fv, dt, 2); H.z = H.z0 * (1 - k * k); H.turn = Math.cos(k * k * 26) * (H.dir || 1); H.tilt = Math.sin(k * 9) * 0.25 + k * 0.2; H.lamp.r = 0.01;
  for (let i = 0; i < 2; i++) if (Math.random() < dt * 40) S.parts.push({ k: 'puff', c: Math.random() < .3 ? '#d8702a' : '#1a1b1d', a: 0.55, x: H.x + (Math.random() - .5) * 40, y: H.y, z: H.z + 10, dx: 0, dy: 0, up: 26, t: 1.3, T: 1.3, r: 5 });
  if (Math.random() < dt * 2.5) heliBang(H.x + (Math.random() - .5) * 60, H.y - H.z);
  if (H.t > 0) return;
  H.x = clamp(H.x, 60, S.m.w * T - 60); H.mode = 'dead'; H.z = 0; for (const [a, b] of [[0, 0], [-34, 5], [32, -4]]) explode(H.x + a, H.y + b, H);
  const m = S.m, tx = H.x / T | 0, ty = H.y / T | 0, p = S.player, o = { type: 'decor', spr: 'h_wreck', x: tx * T + 8, y: ty * T + 14, tx, ty, cells: 7 }; m.objs.push(o); H.wreck = o;
  for (let x = tx - 3; x <= tx + 3; x++) if (inb(m, x, ty) && !m.block[ty * m.w + x] && !(Math.abs(x * T + 8 - p.x) < 14 && Math.abs(ty * T + 10 - p.y) < 16)) m.block[ty * m.w + x] = 'o';
  for (const a of [-26, 22]) { const l = { x: o.x + a, y: o.y - 8, r: 80, c: '255,130,50', gy: o.y + 4, flick: true }; l.poly = lightPoly(l); S.lights.push(l); }
  const at = standNear({ x: o.x, y: o.y + 24 }, 0, 40) || { x: o.x, y: o.y + 20 }; S.conts.push({ type: 'airdrop', x: at.x, y: at.y, searched: false, name: 'Ящик из вертолёта', items: [{ id: 'cash', n: 6000 }, { id: 'gpu', n: 1 }, { id: 'a762bp', n: 40 }, ...rollLoot('airdrop')] });
  const e = { x: (m.w - 4) * T, y: 24 * T, name: 'Дорога к бункеру', kind: 'trail' }; m.extracts.push(e); const l = { x: e.x, y: e.y - 12, r: 56, c: '90,220,90', gy: e.y }; l.poly = lightPoly(l); S.lights.push(l);
  heliBar(false); radioCut(); log('Дед: «Есть! Сбил! Вертолёт, один! Забирай из него что уцелело и домой. С кейсом.»', 'radio'); MUSIC.scene('base');
}

// ---------- Отрисовка ----------
function heliGround(sx, sy) { // под ногами: полоса прохода, круги ракет, тень
  const H = S.heli, bl = 0.55 + Math.sin(S.t * 14) * 0.25;
  if (H.zone) { const Z = H.zone, y = Math.round(Z.y - sy); ctx.fillStyle = `rgba(230,50,35,${0.2 * bl + 0.08})`; ctx.fillRect(Math.round(Z.x - sx - 250), y - 14, 500, 28); ctx.fillStyle = `rgba(255,80,60,${bl})`; ctx.fillRect(Math.round(Z.x - sx - 250), y - 14, 500, 1); ctx.fillRect(Math.round(Z.x - sx - 250), y + 13, 500, 1);
    for (let i = -6; i <= 6; i++) { const x = Math.round(Z.x - sx + i * 38 + (S.t * 90 % 38) * Z.d); for (let j = 0; j < 5; j++) { ctx.fillRect(x - j * Z.d, y - j - 1, 2, 1); ctx.fillRect(x - j * Z.d, y + j, 2, 1); } } }
  for (const q of H.rockets) { const x = q.x - sx, y = q.y - sy, k = clamp(1 - q.t / 1.5, 0, 1); ctx.fillStyle = `rgba(230,50,35,${0.14 + 0.16 * k})`; ctx.beginPath(); ctx.ellipse(x, y, 34, 22, 0, 0, 7); ctx.fill(); ctx.strokeStyle = `rgba(255,80,60,${bl})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, 34, 22, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y, 34 * (1 - k), 22 * (1 - k), 0, 0, 7); ctx.stroke(); }
  if (H.mode === 'gun' && H.t < H.T - 0.05) { ctx.strokeStyle = `rgba(255,80,60,${bl})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(H.ax - sx, H.ay - sy, 11, 7, 0, 0, 7); ctx.stroke(); }
  if (H.mode !== 'dead') { ctx.fillStyle = 'rgba(0,0,0,.33)'; const w = 24 + 44 * Math.abs(H.turn); ctx.beginPath(); ctx.ellipse(H.x - sx, H.y - sy, w, 9, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(H.x - sx, H.y - sy, 74, 24, 0, 0, 7); ctx.fill(); }
}
// «Утёсы» без стрелка: ствол лежит на треноге, над мешками
function heliList(L, sx, sy) {
  for (const o of S.m.nests) if (S.heli.on !== o) L.push([o.y - 1, () => { const g = gunSprite({ id: 'utes', mods: {} }, -0.35, true, DN); if (g) ctx.drawImage(g, half(o.x - sx - g.width / DN / 2), half(o.y - sy - 21 - g.height / DN / 2), g.width / DN, g.height / DN); }]);
}
// центр кадра — середина корпуса; ось винта и хвостовой винт в пикселях мира от него
const HROT = { hub: [14, -17], tail: [-68, -14] };
function heliSprite(k, x, y, w = 1) { const i = OBJ[k], a = i.width / 2, b = i.height / 2; ctx.drawImage(hdSprite(i, DN), x - a / 2 * w, y - b / 2, a * w, b); }
function drawHeli(sx, sy) { // поверх всего: он в воздухе
  const H = S.heli, x = H.x - sx, y = H.y - sy - H.z + Math.sin(S.t * 2.3) * 1.5, up = H.mode !== 'dead';
  if (up && x > -160 && x < VW + 160) {
    for (const q of H.ropes) { const rx = x + q.s * 16, ry = y + 8, by = H.y - sy; P(ctx, '#2a2620', Math.round(rx), Math.round(ry), 1, Math.round(by - ry)); const i = SPR.guards.heli[0]; ctx.drawImage(i.front[1], Math.round(rx) - 9, Math.round(ry + (by - ry) * q.k) - 21); }
    if (H.down) for (const s of [-1, 1]) P(ctx, '#2a2620', Math.round(x + s * 16), Math.round(y + 8), 1, Math.round(H.z - 10));
    const a = Math.abs(H.turn), side = a > 0.34, spin = S.t * (H.mode === 'fall' ? 14 : 40);
    ctx.save(); ctx.translate(half(x), half(y)); ctx.rotate(H.tilt * (side ? 1 : 0.4)); if (H.flash > 0) ctx.filter = 'brightness(1.6)';
    if (side) { ctx.scale(Math.sign(H.turn) * a, 1); heliSprite(H.hp < H.max * 0.5 ? 'h_side2' : 'h_side', 0, 0); const [tx, ty] = HROT.tail; ctx.save(); ctx.translate(tx, ty); ctx.rotate(spin); heliSprite('h_tail', 0, 0); ctx.restore(); ctx.scale(Math.sign(H.turn) / a, 1); }
    else heliSprite('h_front', 0, 0);
    ctx.filter = 'none'; const hx = side ? HROT.hub[0] * a : 0, hy = HROT.hub[1];
    ctx.fillStyle = 'rgba(190,200,205,.13)'; ctx.beginPath(); ctx.ellipse(hx, hy, 84, 13, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(220,226,228,.2)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.globalAlpha = 0.85; ctx.save(); ctx.translate(hx, hy); if ((S.t * 30 | 0) % 2) ctx.scale(-1, 1); heliSprite('h_rotor' + ((S.t * 24 | 0) % 2), 0, 0); ctx.restore(); ctx.globalAlpha = 1;
    if (H.mz > 0) { H.mz -= S.fogDt; disc(ctx, 74 * Math.sign(H.turn || 1), 17, 4, '#ffb04a'); disc(ctx, 74 * Math.sign(H.turn || 1), 17, 2, '#fff3c0'); }
    ctx.restore();
    if ((S.t * 1.6 | 0) % 2) P(ctx, '#ff4a3a', Math.round(x - H.turn * 60), Math.round(y - 14), 2, 2); P(ctx, '#58e070', Math.round(x + H.turn * 12), Math.round(y + 6), 1, 1);
  }
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,214,120,.8)'; ctx.beginPath(); for (const q of H.trc) { const k = Math.random() * 0.5; ctx.moveTo(q.x0 + (q.x - q.x0) * k - sx, q.y0 + (q.y - q.y0) * k - sy); ctx.lineTo(q.x - sx, q.y - sy); } ctx.stroke();
  for (const f of H.flares) { const x = f.x - sx, y = f.y - sy, k = 0.8 + Math.random() * 0.4; ctx.globalAlpha = 0.22; disc(ctx, x, y, 9 * k, '#ffb45a'); ctx.globalAlpha = 0.55; disc(ctx, x, y, 4.5 * k, '#ffd27a'); ctx.globalAlpha = 1; disc(ctx, x, y, 2, '#fffbe6'); }
  for (const q of H.shots) { ctx.save(); ctx.translate(q.x - sx, q.y - sy); ctx.rotate(q.a); heliSprite('h_rocket', 0, 0); disc(ctx, -12, 0, 3, '#ffb04a'); disc(ctx, -11, 0, 1.5, '#fff3c0'); ctx.restore(); }
  for (const q of H.rockets) if (q.x0 != null && q.t > 0) { const k = 1 - q.t / q.fly; ctx.save(); ctx.translate(q.x0 + (q.x - q.x0) * k - sx, q.y0 + (q.y - q.y0) * k - sy); ctx.rotate(Math.atan2(q.y - q.y0, q.x - q.x0)); heliSprite('h_rocket', 0, 0); P(ctx, '#ffd27a', -11, -1, 4, 2); ctx.restore(); }
}
function heliMarks(sx, sy) {
  const H = S.heli; if (H.mode === 'dead') { return; }
  { const e = S.enemies.filter(e => !e.dead && (e.x < sx || e.x > sx + VW || e.y < sy || e.y - 16 > sy + VH)).sort((a, b) => dist(a, S.player) - dist(b, S.player))[0]; if (e) arrowTo(e.x, e.y - 4, sx, sy, '#ff9a4a'); }
  if (H.mode !== 'wait' && (H.x < sx - 10 || H.x > sx + VW + 10)) arrowTo(H.x, H.y - H.z + 14, sx, sy, '#ff5a4a');
  if (!H.on && !H.rpg && H.mode !== 'fall') { const p = S.player, q = S.m.rpgs.filter(o => o.full <= 0).reduce((b, o) => !b || dist(o, p) < dist(b, p) ? o : b, null); if (q) arrowTo(q.x, q.y - 10, sx, sy, '#e3b341'); }
}
function heliText() {
  const H = S.heli; if (H.mode === 'dead') return 'Вертолёт сбит\n• Забери трофеи и уходи по дороге на восток';
  const foes = S.enemies.filter(e => !e.dead).length, q = 'Сбей вертолёт';
  return q + (H.mode === 'fall' ? '\n• Падает! В сторону!' : H.on ? '\n• Веди ствол за ним. Красные круги: отойди' : H.rpg ? (H.flT > 0 ? '\n• Ловушки горят: подожди' : '\n• Стреляй с упреждением: ракета летит прямо') : '\n• Хватай гранатомёт: жёлтая стрелка') + (foes ? `\n• Солдат рядом: ${foes}` : '');
}
// полоса босса вверху экрана
function heliBar(on) {
  let el = $('hbar'); if (!el) { el = document.createElement('div'); el.id = 'hbar'; el.innerHTML = '<b>ВЕРТОЛЁТ «КРОКОДИЛ»</b><div><i></i></div>'; $('hud').appendChild(el); }
  el.classList.toggle('hidden', !on);
}
function heliBarTick() { const el = $('hbar'); if (!el) return; if (!S.heli) { el.classList.add('hidden'); return; } const w = (S.heli.hp / S.heli.max * 100).toFixed(1) + '%', i = el.querySelector('i'); if (i.style.width !== w) i.style.width = w; }

// ---------- Звук винтов ----------
let hhN = null;
function heliHum(k, pan) {
  const a = SFX.ac; if (!a || !k && !hhN) return;
  if (!k) { const n = hhN; hhN = null; try { n.g.gain.setTargetAtTime(0, a.currentTime, 0.3); for (const s of n.s) s.stop(a.currentTime + 2); } catch (e) { /* уже остановлен */ } return; }
  if (!hhN) {
    const g = a.createGain(), chop = a.createGain(), lfo = a.createOscillator(), d = a.createGain(), n = a.createBufferSource(), f = a.createBiquadFilter(), o = a.createOscillator(), og = a.createGain(), q = a.createStereoPanner();
    g.gain.value = 0; chop.gain.value = 0.5; lfo.type = 'sawtooth'; lfo.frequency.value = 11.5; d.gain.value = 0.5; lfo.connect(d).connect(chop.gain); n.buffer = SFX.nb; n.loop = true; f.type = 'lowpass'; f.frequency.value = 340; o.type = 'sawtooth'; o.frequency.value = 58; og.gain.value = 0.25;
    n.connect(f); o.connect(og).connect(f); f.connect(chop).connect(g).connect(q).connect(a.destination); for (const s of [lfo, n, o]) s.start(); hhN = { g, q, s: [lfo, n, o] };
  }
  hhN.g.gain.setTargetAtTime(0.22 * k * k, a.currentTime, 0.12); hhN.q.pan.setTargetAtTime(pan * 0.7, a.currentTime, 0.12);
}
function heliHush() { if (hhN && SFX.ac) hhN.g.gain.setTargetAtTime(0, SFX.ac.currentTime, 0.06); } // пауза

// ---------- Конец ----------
function heliDone(e) {
  const Q = heliRun; heliHum(0); heliBar(false); S.heli = null; S.heliWon = true; syncHand(); S.loc = Q.loc; S.story = Q.story; S.m.name = Q.name; S.timer = Q.timer - S.t; S.t += Q.t;
  extractDone({ name: e.name + ', вертолёт сбит' });
}
function heliFail(reason) {
  const Q = heliRun, left = Math.ceil(S.heli.hp / S.heli.max * 100); heliHum(0); heliBar(false); radioQ.length = 0; SAVE = JSON.parse(Q.snap0); logRun('fail'); writeSave(); /* snap0 снят уже в рейде: номер рейда в нём верный */
  showScreen(`<div class="box"><h1 class="bad">ВЕРТОЛЁТ УЛЕТЕЛ</h1><p>${reason} У вертолёта осталось: ${left}%.</p>${radioCall('ded', 'Живой! А вот кейс чуть не увезли. Давай ещё раз: хватай гранатомёты на бегу и не стой, где красное.', { live: true })}
    <p class="dim">«Ещё раз»: снова на аэродром, вещи и патроны те же, что были в начале боя. «На базу»: ${REPLAY ? 'повтор закончится, всё останется как было.' : 'всё станет как до выхода в рейд, за кейсом надо будет идти заново.'}</p><button data-a="heligo">Ещё раз</button><button data-a="tobase" class="alt">На базу</button></div>`);
}
// проверка без прохождения: адрес игры с ?test=heli. Настоящее сохранение не меняется
function heliTest() {
  writeSave = () => {}; SAVE = JSON.parse(JSON.stringify(SAVE)); SAVE.prologue = true; const d = qState('ded'); for (const q of QUESTS.ded) if (q.id === 'falcon') break; else d.done[q.id] = 1; Object.assign(d, { active: true, cur: 'falcon', prog: 0 });
  SAVE.hand = 'weapon'; if (!SAVE.weapon) SAVE.weapon = { id: 'ak74', mag: 30, mods: {} }; if (!SAVE.armor || SAVE.armor.dur < 40) SAVE.armor = { id: 'vest2', dur: ITEMS.vest2.dur }; if (!SAVE.helmet) SAVE.helmet = { id: 'helm2', dur: ITEMS.helm2.dur };
  if (!SAVE.pack) SAVE.pack = { id: 'pack2' }; SAVE.backpack = [{ id: 'falcon', n: 1 }, { id: WEAPONS[SAVE.weapon.id].ammo, n: 60 }, { id: WEAPONS[SAVE.weapon.id].ammo, n: 60 }, { id: 'medkit', n: 2 }, { id: 'bandage', n: 3 }]; SAVE.hp = maxHP();
  const s = JSON.stringify(SAVE); heliRun = { snap: s, snap0: JSON.stringify({ ...SAVE, backpack: SAVE.backpack.slice(1) }), st: JSON.stringify(S.st), kills: 0, timer: 500, t: 200, loc: 'military', story: STORY.findIndex(q => q.id === 'falcon'), name: LOCATIONS.military.name, body: { bleed: false, food: 80, water: 80 } }; heliGo();
}
