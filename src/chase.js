// Погоня: Шмель спасён, на Окраине спрятан его УАЗ. Герой садится в кузов — и сразу начинается отдельная сцена: Шмель за рулём, сзади бандиты на мотоциклах и машинах.
// Всё считается относительно джипа: он стоит на месте карты (CH_X), а земля, деревья и дым уезжают назад. Поэтому пули, прицел и враги работают как в рейде.
// Провал возвращает к посадке в джип (chaseRun.snap) или на базу, какой она была до рейда (chaseRun.snap0).

const CH_L = 2048, CH_X = 1130, CH_V = 250; // длина петли дороги, место джипа, скорость (пикселей мира в секунду; 12,8 — метр)
const CH_TOP = 278, CH_BOT = 366, CH_MID = 322; // дорога по высоте: верхний и нижний край для колёс, середина
const CH_ACC = 2.6, CH_JEEP = 0.105; // враги трясутся в машинах и мажут чаще; доля урона пули, которую получает джип (у него 100)
const CH_WARN = 7; // секунд до первой волны
// пулемёт на турели: CH_POST — где стойка от середины джипа, CH_ARM — от стойки до груди стрелка. Свои стволы и патроны в погоне не нужны
const CH_POST = -11, CH_ARM = 6;
Object.assign(ITEMS, { utes: { name: 'НСВ «Утёс»', type: 'weapon', stack: 1, size: [5, 2], kg: 0 }, a127: { name: 'Патроны 12.7', type: 'ammo', stack: 100, size: [1, 1], kg: 0 } });
WEAPONS.utes = { cls: 'mg', kick: 0.8, ammo: 'a127', mag: 100, dmg: 40, rate: 0.1, spread: 0.06, pellets: 1, auto: true, reload: 4, life: 1.1, snd: 1, slots: [], belt: true }; // belt — лента не из рюкзака, короба не кончаются
GANCH.utes = { muzzle: [211, 26], sight: [40, 12], light: [140, 38], grip: [100, 40] }; GHOLD.utes = { k: 7, g: [5, 31], f: [26, 52], out: 5, up: 5 };
ICON.utes = 'img/guns/utes.png'; (GIMG.utes = new Image()).src = ICON.utes;
let chaseRun = null; // с чем герой сел в джип: { snap, snap0, st, kills, timer, t, seed, tod, ambient, rain, fog, meal, body }

// ---------- Джип на Окраине ----------
// зовётся из questSetup, когда взято задание со Шмелём: джип стоит с самого начала рейда, но без Шмеля никуда не поедет
function jeepSetup() {
  const m = S.m, s = m.start, seen = reach(m, s.x / T | 0, s.y / T | 0), C = [];
  const wild = m.block.map(b => b === 'o' || b === 'barrier'), fr = S.friend || s;
  for (let y = 4; y < m.h - 5; y++) for (let x = 5; x < m.w - 6; x++) {
    let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -2; i <= 2; i++) { const n = (y + j) * m.w + x + i; if (m.block[n] && !wild[n] || m.ground[n] === 'w' || m.ground[n] === '_' || indoors(m, x + i, y + j)) { ok = false; break; } }
    if (!ok || !seen[(y + 1) * m.w + x] || (m.sites || []).some(q => x > q.x - 4 && x < q.x + q.w + 4 && y > q.y - 3 && y < q.y + q.h + 3)) continue;
    if (m.extracts.some(o => Math.hypot(o.x / T - x, o.y / T - y) < 12) || [...S.conts, ...m.objs.filter(o => o.interact)].some(o => Math.abs(o.x / T - x) < 5 && Math.abs(o.y / T - y) < 4)) continue;
    const far = Math.min(Math.hypot(x - s.x / T, y - s.y / T) / 24, Math.hypot(x - fr.x / T, y - fr.y / T) / 22, 1);
    C.push([x, y, far + (onRoad(m, x, y) && onRoad(m, x - 2, y) && onRoad(m, x + 2, y) ? 0.5 : 0) + Math.random() * 0.1]); // на дороге и не под носом
  }
  if (!C.length) return; const [x, y] = C.sort((a, b) => b[2] - a[2])[0];
  clearRect(m, x - 2, y - 1, 5, 3);
  const o = { type: 'decor', spr: 'v_parked', x: x * T + 8, y: y * T + 14, tx: x, ty: y, cells: 5, interact: 'jeep' }; m.objs.push(o); blocks(m, x - 2, y, 5, 1, 'o');
  S.jeep = o; S.jeepSnap = JSON.stringify(SAVE);
}
// Шмель идёт с героем: уйти с ним можно только на джипе
const jeepOn = () => !!S.jeep && !!S.friend && !S.friend.dead && !S.friend.hidden;
const jeepText = () => 'Доведи Шмеля до его УАЗа и садись в кузов\n• Пешком ему до выхода не дойти';
const jeepPrompt = () => !jeepOn() ? 'УАЗ Шмеля. Ключи у хозяина' : friendNear() ? '[E] Сесть в кузов и ехать' : 'Без водителя не уехать: дождись Шмеля';
// true — обычный выход закрыт, пока Шмель рядом. Оставить его ждать и уйти одному можно
function jeepHold() {
  if (!jeepOn() || !friendNear()) return false;
  if (!(S.jeepNote > S.t)) { S.jeepNote = S.t + 8; log('Шмель: «Пешком я далеко не уйду. Мой УАЗ на ходу, давай к нему.»', 'radio'); }
  return true;
}
function jeepUse() {
  if (!jeepOn() || !friendNear()) { log(jeepPrompt(), 'red'); return; }
  const p = S.player; closePanel(); S.heal = S.search = null; SAVE.hp = Math.max(1, Math.round(p.hp));
  chaseRun = { snap: JSON.stringify(SAVE), snap0: S.jeepSnap, st: JSON.stringify(S.st), kills: S.kills, timer: S.timer, t: S.t, tod: S.m.tod, ambient: S.ambient, rain: S.m.rain, fog: S.fogEv, meal: S.meal,
    body: { bleed: p.bleed, leg: p.leg, arm: p.arm, food: p.food, water: p.water } };
  chaseGo();
}
function chaseGo() { SAVE = JSON.parse(chaseRun.snap); hideScreen(); startScene('raid', { loc: 'chase', snap: chaseRun.snap }); }

// ---------- Карта: кусок дороги, который повторяется ----------
MUSIC.TRACKS.chase = 'm-chase';
function buildChase() {
  const W = CH_L / T + 4, H = 40, m = newMap(W, H, '"'), r = R(4242), Q = chaseRun;
  Object.assign(m, { name: 'Дорога к бункеру', tod: Q.tod, ambient: Math.max(0.22, Q.ambient), rain: Q.rain, seed: 4242, danger: 2 });
  for (let i = 0; i < 70; i++) fill(m, r() * W | 0, r() * H | 0, 2 + r() * 6 | 0, 1 + r() * 3 | 0, ',');
  fill(m, 0, 16, W, 1, ','); fill(m, 0, 23, W, 1, ','); road(m, 0, 17, W, 6, 'h');
  const put = (type, x, y, o) => obj(m, type, x, y, Object.assign({ solid: false }, o));
  for (let i = 0; i < 230; i++) { const x = r() * 128, y = r() < .62 ? r() * 14.5 : 27.5 + r() * 12; put('tree', x, y | 0, { v: r() * 5 | 0 }); }
  for (let i = 0; i < 6; i++) { const y = 15 + (i % 2) * 9; put('lamp', 8 + i * 21, i % 2 ? 26 : 15, { light: { r: 85, c: '255,220,150' }, v: y }); }
  for (const [spr, x, y] of [['d_haystack', 14, 14], ['d_logs', 40, 14], ['d_haystack', 47, 13], ['d_billboard', 66, 15], ['d_well', 84, 13], ['d_sleepers', 101, 14], ['d_haystack', 118, 14], ['d_logs', 74, 26]]) put('decor', x, y, { spr });
  m.start = { x: CH_X, y: CH_MID };
  return m;
}
// земля без шва: начало петли плавно переходит в её продолжение
function chaseLoop(src) {
  const q = src.width / (CH_L + 4 * T), n = 4 * T, c = cnv(CH_L * q, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const e = cnv(n * q, src.height), h = e.getContext('2d'); h.drawImage(src, -CH_L * q, 0); h.globalCompositeOperation = 'destination-in';
  const f = h.createLinearGradient(0, 0, n * q, 0); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); h.fillStyle = f; h.fillRect(0, 0, n * q, src.height); g.drawImage(e, 0, 0); return c;
}

// ---------- Машины ----------
// картинки — tools/cut_chase.py. h — от середины и от земли: половина ширины и высота, куда попадают пули; wh — колёса; seats — [место, высота ног, край, ниже которого человека не видно];
// near, far — где держится за джипом; ag — вёрткость; bed — картинка дальнего борта
const VEH = {
  jeep: { spr: 'v_jeep', bed: 'v_jeep_in', wheel: 'v_wheel', wh: [[-16.4, 5], [18.7, 5]], off: 1.8, h: [28, 17], ag: 1.5 },
  moto: { spr: 'v_moto', wh: [], off: 0, h: [12, 13], hp: 60, seats: [[-3, 6]], near: 45, far: 170, w: ['kedr', 'pm', 'aks74u'], n: 'Мотоцикл', ag: 2 },
  sedan: { spr: 'v_sedan', wheel: 'v_wheels', wh: [[-13.4, 3.5], [18.6, 3.5]], off: 1.2, h: [26, 22], hp: 170, seats: [[-8, 3, 12], [5, 3, 12]], near: 80, far: 190, w: ['kedr', 'toz', 'ak74'], n: 'Легковушка', ram: true, ag: 1.5 },
  uaz: { spr: 'v_uaz', wheel: 'v_wheel', wh: [[-15.9, 5], [16.9, 5]], off: 2, h: [27, 19], hp: 260, seats: [[-19, 9], [-5, 21]], near: 90, far: 200, w: ['ak74', 'aks74u', 'mp133'], n: 'УАЗ', ram: true, ag: 1.3 },
  ural: { spr: 'v_ural', bed: 'v_ural_in', wheel: 'v_wheelt', wh: [[-29.4, 7.5], [-12.9, 7.5], [30, 7.5]], off: 2.6, h: [46, 25], hp: 620, seats: [[-39, 17], [-26, 17], [-13, 17]], near: 125, far: 220, w: ['ak74', 'rpk', 'ak74'], n: 'Грузовик' },
};
for (const k of ['v_jeep', 'v_jeep_in', 'v_parked', 'v_uaz', 'v_sedan', 'v_ural', 'v_ural_in', 'v_moto', 'v_moto2', 'v_motow', 'v_block', 'v_brk1', 'v_brk2', 'v_brk3', 'v_brk4', 'v_post', 'v_fpv', 'v_fpv2', 'v_fpvx', 'v_wheel', 'v_wheels', 'v_wheelt']) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
SEE_PAST.add('v_parked');
// броневик: пуля не берёт, нужны два попадания из РПГ. tur — место башенки от середины и от земли, hurt — картинка после первого попадания
VEH.bron = { spr: 'v_bron', hurt: 'v_bron2', wheel: 'v_wheelb', wh: [[-25.5, 8], [16.2, 7.6]], off: 2.2, h: [39, 35], hp: 2, seats: [], near: 105, far: 200, n: 'Броневик', ram: true, ag: 1.2, armor: true, tur: [-12, 41] };
for (const k of ['v_bron', 'v_bron2', 'v_wheelb', 'v_tur']) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
// фары: [место от середины, высота от земли, дальность]
const LAMPS = { jeep: [26, 13, 1], moto: [9, 13, .8], sedan: [25, 11, 1], uaz: [26, 13, 1], ural: [45, 14, 1.1], bron: [27, 17, 1.15] };
// волны: кто едет и что кричит Шмель. Число мотоциклов растёт со сложностью (moreFoes)
const CH_WAVES = [
  { v: ['moto', 'moto', 'moto'], say: 'Сзади! На мотоциклах! Стреляй, я веду!' },
  { v: ['sedan', 'moto', 'moto', 'moto'], say: 'Легковушка! Из окон лупят, пригнись!' },
  { v: ['moto', 'moto', 'moto', 'moto', 'moto'], say: 'Ещё мотоциклы! Да где они их берут?' },
  { v: ['uaz', 'sedan', 'moto', 'moto'], say: 'УАЗ! Почти как мой, только злой!' },
  { v: ['sedan', 'sedan', 'uaz', 'moto', 'moto'], say: 'Три машины! Сейчас таранить будут, держись!' },
  { v: ['ural', 'uaz', 'moto', 'moto', 'moto'], say: 'Мать честная, грузовик! Сокол, до бункера чуть-чуть, не подпускай!' },
];
const CH_REST = 3, CH_NEXT = 30, CH_LAST = 55; // передышка; через сколько секунд волна сменится, даже если кто-то жив; когда отстанут последние

// ---------- Начало ----------
function chaseSetup() {
  const Q = chaseRun, p = S.player, J = { k: 'jeep', x: CH_X, y: CH_MID, vx: 0, vy: 0, ty: CH_MID, lane: 6, hp: 100, max: 100, ph: 0 };
  const C = S.chase = { J, gun: { id: 'utes', n: 1, mag: 100, mods: {} }, camK: 0.64, swx: 0, swy: 0, svx: 0, svy: 0, bump: 3, fpv: [], fpvN: -1, fpvT: 0, go: 0, scroll: 0, V: 60, wave: -1, t: CH_WARN, veh: [], junk: [], block: [], blockT: 24, end: 0, ground: chaseLoop(S.ground), mg: null, bron: null, rpgT: 0, rockets: [] }; C.mg = C.gun;
  S.ground = cnv(4, 4); // кровь и гильзы на едущей земле не остаются
  S.st = Object.assign(JSON.parse(Q.st)); S.kills = Q.kills; S.timer = 1e6; S.brief = { done: true }; $('brief').classList.add('off'); S.meal = Q.meal; S.fogEv = false; Object.assign(p, Q.body); p.aim = Math.PI;
  p.bleed = false; syncHand(); // в погоне бьют только джип: здоровье, броня, еда и вода героя не тратятся
  for (const o of S.m.objs) o.bx = o.x; for (const l of S.lights) { l.bx = l.x; l.poly = ring(l.r); }
  S.conts = []; C.driver = Object.assign(mkChar(0, 0, SPR.shmel, 2), { weapon: null });
  chasePlace(); chaseHum(true);
  log('Шмель: «Держись, поехали! Становись к пулемёту, лента на сто. Кончится: короба под ногами, меняй!»', 'radio');
}
const ring = (r, flat = 1) => Array.from({ length: 144 }, (_, i) => (i % 2 ? Math.sin((i - 1) / 144 * Math.PI * 2) * flat : Math.cos(i / 144 * Math.PI * 2)) * r);
// всё, что едет в джипе, стоит на своих местах
function chasePlace() {
  const C = S.chase, J = C.J, p = S.player; p.x = J.x + CH_POST - Math.cos(p.aim) * CH_ARM; p.y = J.y - 14 - Math.sin(p.aim) * (Math.sin(p.aim) > 0 ? 2 : 5); p.raise = 0; // ходит вокруг стойки, но не дальше бортов и сиденья водителя
  Object.assign(C.driver, { x: J.x + 5, y: J.y - 4, aim: 0 });
}

// ---------- Ход погони ----------
function updateChase(dt) {
  const C = S.chase, J = C.J, p = S.player;
  chaseHush(false); C.go += dt; C.V += ((p.dead ? 0 : CH_V) - C.V) * Math.min(1, dt * (p.dead ? 1.2 : 0.7)); const dx = C.V * dt; C.scroll += dx;
  // мимо едет всё, что стоит на земле
  const off = Math.round(C.scroll) % CH_L, wrap = x => { const q = ((x - off + 300) % CH_L + CH_L) % CH_L - 300; return q < CH_X - 1000 ? q + CH_L : q; };
  for (const o of S.m.objs) if (o.bx != null) o.x = wrap(o.bx); for (const l of S.lights) if (l.bx != null) l.x = wrap(l.bx);
  for (const q of S.parts) if (q.k === 'puff' || q.k === 'smoke' || q.k === 'fire') q.x -= dx * (q.own ?? 0.75); else if (q.k !== 'flash' && q.k !== 'crit') q.x -= dx * (q.z > 0 ? 0.45 : 1);
  for (const n of S.nades) if (n.z <= 0 || C.veh.some(v => !v.out && inVeh(v, n.x, n.y - n.z))) n.fuse = 0; // граната рвётся от удара: иначе осталась бы далеко позади
  chaseBlocks(dt, dx);
  // джип: Шмель виляет и объезжает
  J.lane -= dt; if (J.lane <= 0) { J.lane = 1.7 + Math.random() * 2.2; const s = J.y > CH_MID ? -1 : 1; J.ty = CH_MID + s * (8 + Math.random() * 28); if (C.wave >= 0 && !C.end && Math.random() < .12) S.bubbles.push({ c: C.driver, t: 1.4, text: pick(['Виляю!', 'Держись за ручки!', 'Крепче стой!']) }); }
  steer(J, dt, dodge(J, J.ty)); chasePlace(); dust(J, dt); chaseSway(dt); chaseDrones(dt);
  if (J.hp < 45 && Math.random() < dt * (J.hp < 22 ? 26 : 10)) S.parts.push({ k: 'puff', c: J.hp < 22 ? '#26282a' : '#8b9092', a: 0.45, x: J.x + 24, y: J.y, z: 20, dx: 0, dy: 0, up: 26, own: 0.55, t: 0.9, T: 0.9, r: 2 });
  C.camK += clamp((C.veh.some(v => !v.out && v.x > J.x + 20) || C.fpv.some(d => d.x > J.x + 40) ? 0.48 : 0.64) - C.camK, -dt * 0.12, dt * 0.07); // есть кто-то впереди — камера открывает дорогу вперёд
  for (const v of C.veh) updateVeh(v, dt); chaseBron(dt); C.veh = C.veh.filter(v => v.x > CH_X - 700 || !v.out);
  S.enemies = S.enemies.filter(e => !e.dead && !e.gone);
  for (const b of C.junk) { b.t += dt; b.x -= dx * Math.min(1, b.t * (b.x > J.x ? 1.2 : 2.2)); if (!b.body && b.x > J.x - 30 && Math.abs(b.y - J.y) < 28) b.y += (b.y >= J.y ? 1 : -1) * 110 * dt; /* обломки впереди сносит с пути джипа */ if (b.z > 0 || b.vz > 0) { b.vz -= 260 * dt; b.z = Math.max(0, b.z + b.vz * dt); } if (b.fire && Math.random() < dt * 30) S.parts.push({ k: 'puff', c: Math.random() < .5 ? '#1c1d1f' : '#3a3835', a: 0.5, x: b.x + (Math.random() - .5) * 20, y: b.y, z: 14, dx: 0, dy: 0, up: 30, own: 1, t: 1, T: 1, r: 3 }); }
  C.junk = C.junk.filter(b => b.x > CH_X - 900);
  if (p.dead) { chaseHum(false); return; }
  if (J.hp <= 0) { chaseBang(J.x, J.y - 8); C.junk.push({ x: J.x, y: J.y, car: 'jeep', z: 0, vz: 0, t: 0, fire: true }); C.jeepOut = true; die('Джип взорвали.'); return; }
  // волны
  if (C.end) { C.end -= dt; if (C.end <= 0) chaseDone(); return; }
  const left = C.veh.filter(v => !v.out).length, over = C.wave === CH_WAVES.length - 1; if (C.wave >= 0 || !S.ui) C.t -= dt; // пока открыт рюкзак, первая волна ждёт
  if (C.wave >= 0 && !left && !C.rest) { C.rest = true; if (over) { if (!C.bron) bronGo(); else if (C.fpvN < 0) { C.fpvN = moreFoes(FPV_N); C.fpvT = 4; C.t = 1e9; log('Шмель: «Слышишь, жужжит? Дроны! Сбивай, пока не долетели!»', 'radio'); } return; } C.t = Math.min(C.t, CH_REST); }
  if (C.fpvN === 0 && !C.fpv.length) { C.end = 6; log('Шмель: «Оторвались! Все целы? Деду скажи, пусть ворота открывает, мы с ветерком!»', 'radio'); return; }
  if (over) { if (C.t <= 0 && left) { for (const v of C.veh) if (!v.out) leave(v); log('Шмель: «Отстают! Не тянет ихний драндулет!»', 'radio'); } return; }
  if (C.t <= 0 && left < 4) chaseWave(CH_WAVES[++C.wave]);
}
function chaseWave(W) {
  const C = S.chase, L = [...W.v]; for (let n = moreFoes(W.v.length) - W.v.length; n > 0; n--) L.push('moto');
  C.rest = false; C.t = C.wave === CH_WAVES.length - 1 ? CH_LAST : CH_NEXT; log(`Шмель: «${W.say}»`, 'radio'); SFX.tone(660, 0.18, 0.07, 'square');
  // со второй волны каждая третья машина выезжает спереди; грузовик всегда сзади
  let F = C.wave ? Math.max(1, Math.round(L.length / 3)) : 0, f = 0; L.reverse().forEach((k, i) => { const front = F > 0 && k !== 'ural' && (F--, true), n = front ? f++ : i; addVeh(k, front ? CH_X + VW * 0.6 + 90 + n * 80 : CH_X - VW * 0.62 - 90 - i * 75, [300, 346, 322][i % 3], front); });
  if (f && Math.random() < .7) S.bubbles.push({ c: C.driver, t: 2, text: pick(['Спереди тоже едут!', 'Впереди! Бей вперёд!', 'Навстречу подрезают!']) });
}
function addVeh(k, x, y, front = false) {
  const V = VEH[k], v = { k, x, y, vx: 0, vy: 0, ty: y, dx: front ? V.h[0] + 110 : -V.far, t: 1 + Math.random() * 2, hp: V.hp, max: V.hp, ph: Math.random() * 9, ramT: 7 + Math.random() * 6, riders: [], front, spr: k === 'moto' && Math.random() < .5 ? 'v_moto2' : V.spr };
  V.seats.forEach(([sx, h], i) => { const e = mkEnemy({ tx: 1, ty: 1, w: V.w[k === 'ural' ? i : Math.random() * V.w.length | 0] }, 'raid'); Object.assign(e, { car: v, sx, h, state: 'combat', cool: 0.6 + Math.random(), nades: 0, aim: 0 }); v.riders.push(e); S.enemies.push(e); });
  S.chase.veh.push(v); seat(v); return v;
}
function seat(v) { for (const e of v.riders) { e.x = v.x + e.sx; e.y = v.y - e.h; } }
// рулёжка: плавно к полосе ty
function steer(v, dt, ty) { const q = VEH[v.k].ag || 1; v.vy += ((ty - v.y) * 5 * q * q - v.vy * 3.6 * q) * dt; v.vy = clamp(v.vy, -70 * q, 70 * q); v.y = clamp(v.y + v.vy * dt, CH_TOP - 4, CH_BOT + 4); }
// объезд завалов: если впереди на этой полосе что-то стоит — взять выше или ниже
function dodge(v, ty) { for (const b of S.chase.block) if (b.x > v.x - 45 && b.x < v.x + 330 && Math.abs(ty - b.y) < 30) return b.y > CH_MID ? b.y - 36 : b.y + 36; return ty; }
function chaseBlocks(dt, dx) {
  const C = S.chase; C.blockT -= dt; for (const b of C.block) b.x -= dx; C.block = C.block.filter(b => b.x > CH_X - 900);
  if (C.blockT > 0 || C.end) return; C.blockT = 13 + Math.random() * 9;
  C.block.push({ x: CH_X + 720, y: Math.random() < .5 ? CH_TOP + 16 : CH_BOT - 14, spr: ['v_block', 'd_wreck', 'v_block'][Math.random() * 3 | 0] });
  if (Math.random() < .6) S.bubbles.push({ c: C.driver, t: 1.6, text: pick(['Держись!', 'Завал, объезжаю!', 'Ух, ямы!']) });
}
function updateVeh(v, dt) {
  const C = S.chase, J = C.J, V = VEH[v.k];
  if (v.out) { v.x -= (v.slow = Math.min(C.V, (v.slow || 0) + 130 * dt)) * dt; v.y += v.vy * dt * 0.3; if (v.x > J.x - 40 && Math.abs(v.y - J.y) < 28) v.y += (v.y >= J.y ? 1 : -1) * 80 * dt; seat(v); return; }
  v.t -= dt; v.ramT -= dt; v.jukeT = (v.jukeT || 0) - dt; const q = V.ag || 1;
  if (v.t <= 0) { v.t = (2.2 + Math.random() * 3) / q; v.ram = false; if (q > 1 && !V.armor && C.wave > 0 && Math.random() < .3) v.front = !v.front; v.dx = v.front ? V.h[0] + 50 + Math.random() * 90 : -(V.near + Math.random() * (V.far - V.near)); /* обгоняет или отстаёт */ v.ty = CH_TOP + Math.random() * (CH_BOT - CH_TOP); if (V.ram && !v.front && v.ramT <= 0) { v.ram = true; v.t = 4; v.ramT = 10 + Math.random() * 6; } }
  // под прицелом или под пулями бросает машину в сторону; тяжёлый грузовик так не умеет
  if (q > 1 && !v.ram && v.jukeT <= 0 && (S.t - (v.hitT ?? -9) < 0.2 || mouse.down && Math.abs(aimX() + S.cx - v.x) < V.h[0] + 6 && Math.abs(aimY() + S.cy - v.y + 10) < 22)) {
    v.jukeT = (1.6 + Math.random() * 1.4) / q; const s = v.y < CH_TOP + 22 ? 1 : v.y > CH_BOT - 22 ? -1 : Math.random() < .5 ? -1 : 1; v.ty = clamp(v.y + s * (26 + Math.random() * 30), CH_TOP, CH_BOT); v.dx = v.front ? clamp(v.dx + (Math.random() - .5) * 60, V.h[0] + 45, V.h[0] + 140) : clamp(v.dx + (Math.random() - .5) * 90, -V.far, -V.near); v.t = Math.max(v.t, 0.7);
  }
  let tx = J.x + v.dx, ty = v.ty + (q > 1 && !v.ram ? Math.sin(S.t * (1.6 + q * 0.7) + v.ph) * 5 * q : 0); const w = V.h[0] + 34;
  if (v.ram) { tx = J.x - w + 6; ty = J.y; } else if (Math.abs(v.x - J.x) < w + 8 && Math.abs(ty - J.y) < 27) ty = J.y + (v.y >= J.y ? 27 : -27) * (J.y > CH_BOT - 24 && v.y >= J.y || J.y < CH_TOP + 24 && v.y < J.y ? -1 : 1);
  if (!v.ram && v.x < J.x - w && tx > J.x - w && Math.abs(v.y - J.y) < 22) tx = J.x - w - 8; // сначала встаёт на свободную полосу, потом обгоняет
  v.vx += clamp((tx - v.x) * 1.6 * q - v.vx * 2.2 * Math.sqrt(q), -170 * q, 170 * q) * dt; v.x += v.vx * dt;
  for (const o of C.veh) if (o !== v && !o.out && Math.abs(o.x - v.x) < VEH[o.k].h[0] + V.h[0] && Math.abs(o.y - v.y) < 20) { const s = (v.y - o.y || v.ph - o.ph) > 0 ? 1 : -1; v.vy += s * 150 * dt; v.vx += (v.x < o.x ? -1 : 1) * 60 * dt; }
  steer(v, dt, dodge(v, ty)); dust(v, dt); seat(v);
  if (v.ram && v.x > J.x - w - 1 && Math.abs(v.y - J.y) < 16) { // удар в задний борт
    v.ram = false; v.t = 2.5; v.dx = -V.far; v.vx = -120; J.vy += (Math.random() - .5) * 90; jeepHurt(V.armor ? 7 : 5); S.shake = 7; SFX.noise(0.25, 420, 0.5); SFX.play('metal0', 0.6); for (let i = 0; i < 14; i++) S.parts.push({ k: 'spark', x: J.x - 34, y: J.y, z: 8, vx: -Math.random() * 120, vy: Math.random() * 60 - 30, vz: 60, t: 0.4 });
    S.bubbles.push({ c: C.driver, t: 1.8, text: pick(['Таранит, гад!', 'Мой бампер!', 'Сними его!']) });
  }
  for (const b of C.block) if (Math.abs(b.x - v.x) < V.h[0] + 14 && Math.abs(b.y - v.y) < 13) { if (V.armor) { C.block.splice(C.block.indexOf(b), 1); SFX.play('metal0', 0.6); puff(b.x, b.y, 12, '#6b5a40', 4, 0.6, -60, 0.8); } else wreck(v); break; } // броневик завалы сносит
  if (v.hp < v.max * 0.6 && Math.random() < dt * 14) S.parts.push({ k: 'puff', c: '#3c3d3e', a: 0.45, x: v.x + V.h[0] * 0.6, y: v.y, z: V.h[1], dx: 0, dy: 0, up: 22, own: 0.6, t: 0.8, T: 0.8, r: 2 });
}
function dust(v, dt) {
  if (Math.random() > dt * 13) return; const V = VEH[v.k], [x, r] = V.wh[Math.random() * V.wh.length | 0] || [-10, 4], t = 0.4 + Math.random() * 0.3;
  S.parts.push({ k: 'puff', c: S.m.rain ? '#9aa8b2' : '#8d8370', a: 0.28, x: v.x + x - r, y: v.y + 1, z: 1, dx: 0, dy: (Math.random() - .5) * 14, up: 9, own: 0.8, t, T: t, r: 1.5 });
}
// последний стрелок убит: машина отстаёт; мотоцикл без водителя падает
function leave(v) { if (v.out) return; v.out = true; for (const e of v.riders) if (!e.dead) e.gone = true; }
function wreck(v) { // взорвалась
  if (v.out) return; v.out = v.boom = true; chaseBang(v.x, v.y - 6); for (const e of v.riders) if (!e.dead) { e.hp = 0; killEnemy(e, true); }
  S.chase.junk.push({ x: v.x, y: v.y, spr: 'v_motow', car: v.k !== 'moto' && v.k, hurt: v.spr, z: 0, vz: v.k === 'moto' ? 90 : 60, t: 0, fire: true }); log(`${VEH[v.k].n}: готово!`, 'acc');
}
function chaseBang(x, y) { S.shake = Math.min(8, S.shake + 5); S.flash = Math.min(0.4, S.flash + 0.15); SFX.boom(hear(x, y, 900)); S.parts.push({ k: 'flash', cls: 'boom', lr: 130, x, y, t: 0.12, a: 0, z: 0 }); boomFx(x, y); }
// зовётся из killEnemy: тело падает на дорогу, вещей с него не взять
function chaseKill(e) {
  const v = e.car; if (!v) return; S.chase.junk.push({ x: e.x, y: e.y + e.h, body: e.spr, z: e.h, vz: 40, t: 0 });
  if (v.out || v.riders.some(q => !q.dead)) return;
  v.out = true; if (v.k === 'moto') { v.boom = true; S.chase.junk.push({ x: v.x, y: v.y, spr: 'v_motow', z: 0, vz: 50, t: 0 }); } log(`${VEH[v.k].n}: стрелять больше некому`, 'acc');
}

// ---------- Качка ----------
// ствол отстаёт от джипа: на вираже прицел уводит вбок от поворота, на яме подбрасывает. Перекрестие показывает, куда ствол смотрит на самом деле
const CH_SWAY = 0.42;
function chaseSway(dt) {
  const C = S.chase, J = C.J, on = C.wave >= 0 && !C.end, q = TOUCH ? 0.4 : 1; C.bump -= dt; // на телефоне прицел наводится сам, поправить его пальцем трудно
  if (C.bump <= 0) { C.bump = 1.4 + Math.random() * 2.4; if (on) { C.svy -= (90 + Math.random() * 110) * q; C.svx += (Math.random() - .5) * 220 * q; S.shake = Math.max(S.shake, 1.6); for (let i = 0; i < 6; i++) S.parts.push({ k: 'chip', c: '#6b6353', x: J.x - 16 + Math.random() * 30, y: J.y, z: 2, vx: -60 - Math.random() * 60, vy: (Math.random() - .5) * 30, vz: 30 + Math.random() * 40, t: 0.5 }); } }
  const tx = on ? Math.sin(S.t * 1.9) * 5 + Math.sin(S.t * 3.7) * 2 : 0, ty = on ? -J.vy * CH_SWAY * q + Math.sin(S.t * 2.6) * 3 : 0;
  C.svx += ((tx - C.swx) * 60 - C.svx * 9) * dt; C.svy += ((ty - C.swy) * 60 - C.svy * 9) * dt; C.swx += C.svx * dt; C.swy += C.svy * dt;
}

// ---------- FPV-дроны ----------
// налетают после последней волны парами; от пули заряд рвётся в воздухе и цепляет соседей, иначе взрываются о джип
const FPV_N = 14, FPV_GAP = 1.1;
function chaseDrones(dt) {
  const C = S.chase, J = C.J, p = S.player; if (C.fpvN < 0 || p.dead) { chaseBuzz(0, 0); return; }
  C.fpvT -= dt;
  if (C.fpvN > 0 && C.fpvT <= 0) {
    C.fpvN--; C.fpvT = C.fpvN % 2 ? 0.4 : FPV_GAP + Math.random() * 0.8; const k = Math.random(), y = k < .62 ? S.cy + VH * (0.12 + Math.random() * 0.6) : S.cy - 14, x = k < .4 ? S.cx - 14 : k < .62 ? S.cx + VW + 14 : S.cx + VW * (0.05 + Math.random() * 0.9); // сзади, спереди или сверху
    C.fpv.push({ x, y, vx: 0, vy: 0, hp: 30, cy: 0, bname: 'FPV-дрон', ph: Math.random() * 9, t: 0, off: (Math.random() - .5) * 14 }); const d = C.fpv[C.fpv.length - 1], l = d.l = { r: 30, c: '255,96,70', x, y, gy: y, poly: ring(30) }; S.lights.push(l); // красный огонёк: видно в темноте
  }
  let near = 1e9, pan = 0;
  for (const d of C.fpv) {
    d.t += dt; const tx = J.x + d.off, ty = J.y - 16, L = Math.hypot(tx - d.x, ty - d.y) || 1, v = Math.min(175, 95 + d.t * 28), w = Math.min(1, L / 110) * 62 * Math.sin(d.t * 4.2 + d.ph); // рыскает поперёк пути, вблизи идёт прямо
    const ux = (tx - d.x) / L, uy = (ty - d.y) / L; d.vx += ((ux * v - uy * w) - d.vx) * Math.min(1, dt * 5); d.vy += ((uy * v + ux * w) - d.vy) * Math.min(1, dt * 5); d.l.x = d.x += d.vx * dt; d.l.y = d.l.gy = d.y += d.vy * dt;
    if (L < near) { near = L; pan = clamp((d.x - J.x) / 240, -1, 1); }
    if (L < 13) { d.dead = true; jeepHurt(8); chaseBang(d.x, d.y + 8); C.svy -= 160; }
  }
  C.fpv = C.fpv.filter(d => !d.dead); S.lights = S.lights.filter(l => l.c !== '255,96,70' || C.fpv.some(d => d.l === l)); chaseBuzz(C.fpv.length ? clamp(1.25 - near / 420, 0.15, 1) : 0, pan);
}
function fpvBoom(d) { // взрыв в воздухе: огонь, дым, обломок падает; соседний дрон и машина рядом тоже получают
  d.dead = true; const C = S.chase, h = Math.max(4, CH_MID - d.y + 20); chaseBang(d.x, d.y);
  C.junk.push({ x: d.x, y: d.y + h, spr: 'v_fpvx', z: h, vz: 30, t: 0, fire: true });
  chaseBlast(d.x, d.y, S.player); for (const q of C.fpv) if (!q.dead && Math.hypot(q.x - d.x, q.y - d.y) < 34) fpvBoom(q);
}
function fpvHit(b) {
  for (const d of S.chase.fpv) if (Math.abs(b.x - d.x) < 8 && Math.abs(b.y - d.y) < 7) {
    d.hp -= b.dmg; S.hitT = 0.15; S.hitHead = false; S.st.hits++; metalHit(b, b.y); if (d.hp > 0) return true;
fpvBoom(d); return true;
  }
  return false;
}
function drawFpv(sx, sy) {
  for (const d of S.chase.fpv) {
    const x = Math.round(d.x - sx), y = Math.round(d.y - sy), i = OBJ[Math.hypot(d.vx, d.vy) > 130 ? 'v_fpv2' : 'v_fpv'], w = i.width / 2, h = i.height / 2, l = d.vx < 0;
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, Math.max(y + 12, Math.round(S.chase.J.y - sy)), 6, 2, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(x, y); if (l) ctx.scale(-1, 1); ctx.drawImage(hdSprite(i, DN), -half(w / 2), -half(h / 2), w, h); ctx.restore();
    if ((S.t * 8 + d.ph | 0) % 2) P(ctx, '#ff4a3a', x + (l ? 3 : -4), y - 1, 2, 2);
  }
}
let buzN = null; // жужжание: чем ближе дрон, тем громче и выше
function chaseBuzz(k, pan) {
  const a = SFX.ac; if (!a || !k && !buzN) return;
  if (!buzN) { const g = a.createGain(), f = a.createBiquadFilter(), q = a.createStereoPanner(), o = a.createOscillator(), o2 = a.createOscillator(); o.type = o2.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.8; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g).connect(q).connect(a.destination); o.start(); o2.start(); buzN = { g, q, o, o2 }; }
  const B = buzN, t = a.currentTime; B.g.gain.setTargetAtTime(k * 0.16, t, 0.06); B.q.pan.setTargetAtTime(pan, t, 0.1); B.o.frequency.setTargetAtTime(330 + k * 170, t, 0.08); B.o2.frequency.setTargetAtTime(347 + k * 190, t, 0.08);
  if (!k) { B.o.stop(t + 0.5); B.o2.stop(t + 0.5); buzN = null; }
}

// ---------- Стрельба ----------
// весь урон погони забирает джип: и пули в кузов, и пули в стрелка
function jeepHurt(n) { const J = S.chase.J; n *= Math.min(1.15, diff().dmg); J.hp -= n; S.st.taken += n; S.flash = Math.min(0.35, S.flash + n * 0.04); }
function heroShield(dmg, b) { if (b.team === 0 || S.chase.jeepOut) return; jeepHurt(dmg * CH_JEEP); metalHit(b, S.player.y - 8); }
const inVeh = (v, x, y) => Math.abs(x - v.x) < VEH[v.k].h[0] && y > v.y - VEH[v.k].h[1] && y < v.y - 1;
// пуля попала в машину; людей проверяют раньше (updateBullets)
function chaseHit(b) {
  const C = S.chase, y = b.y + 0; if (b.team !== 0) { if (C.jeepOut || !inVeh(C.J, b.x, y)) return false; jeepHurt(b.dmg * CH_JEEP); metalHit(b, y); return true; }
  if (fpvHit(b)) return true;
  for (const v of C.veh) if (!v.out && inVeh(v, b.x, y)) { if (VEH[v.k].armor) { bronPing(b, y); return true; } v.hp -= b.dmg; v.hitT = S.t; S.hitT = 0.12; S.hitHead = false; S.st.hits++; metalHit(b, y); if (v.hp <= 0) wreck(v); return true; }
  return false;
}
function metalHit(b, y) { SFX.impact('metal', hear(b.x, y, 420)); for (let i = 0; i < 4; i++) S.parts.push({ k: 'spark', x: b.x, y: y + 8, z: 8, vx: -b.vx * .1 + (Math.random() - .5) * 80, vy: (Math.random() - .5) * 60, vz: 20 + Math.random() * 40, t: 0.22 }); }
function chaseBlast(x, y, own) { if (own.team === 0) for (const v of [...S.chase.veh]) { if (VEH[v.k].armor) continue; const d = Math.hypot(Math.max(0, Math.abs(v.x - x) - VEH[v.k].h[0]), v.y - 8 - y); if (!v.out && d < 60) { v.hp -= 260 * (1 - d / 60); if (v.hp <= 0) wreck(v); } } }
function chaseFoe(e, dt) {
  const C = S.chase, p = S.player, v = e.car; e.cool -= dt; e.moving = false; if (e.reload > 0 && (e.reload -= dt) <= 0) e.weapon.mag = magOf(e.weapon);
  if (p.dead || !v || v.out) { raiseTo(e, false, dt); return; }
  if (!(e.tgtT > S.t)) { e.tgtT = S.t + 1.5 + Math.random() * 2; e.low = Math.random() < 0.4; } // часть очередей — по джипу
  const tx = e.low ? C.J.x - 14 : p.x, ty = e.low ? C.J.y : p.y; turnTo(e, Math.atan2(ty - e.y, tx - e.x), dt, 9); raiseTo(e, e.reload <= 0, dt);
  if (e.cool > 0 || e.reload > 0 || dist(e, p) > 270 || e.x < S.cx - 5 || e.x > S.cx + VW + 5) return; // из-за края кадра не стреляют
  const wd = WEAPONS[e.weapon.id]; if (e.weapon.mag <= 0) { e.reload = wd.reload * 1.5; return; }
  fire(e, e.aim, wd, (wd.spread * 1.6 + 0.06) * e.acc * CH_ACC); e.weapon.mag--;
  if (wd.auto && ++e.burst < 3 + Math.random() * 3) e.cool = wd.rate * 1.4; else { e.burst = 0; e.cool = wd.auto ? 0.9 + Math.random() * 1.1 : wd.rate * 2.5 + 0.4 + Math.random() * 0.8; }
}

// ---------- Отрисовка ----------
function chaseGround(sx, sy) {
  const c = S.chase.ground, q = c.width / CH_L; let u = ((sx + Math.round(S.chase.scroll)) % CH_L + CH_L) % CH_L;
  for (let x = 0; x < VW;) { const w = Math.min(VW - x, CH_L - u); ctx.drawImage(c, u * q, sy * q, w * q, VH * q, x, 0, w, VH); x += w; u = 0; }
}
const half = v => Math.round(v * DN) / DN;
function vehImg(k, x, y, off) { const i = OBJ[k], w = i.width / 2, h = i.height / 2; ctx.drawImage(hdSprite(i, DN), half(x - w / 2), half(y - h + off), half(w), half(h)); }
function wheels(V, x, y, way, ph = 0) { const i = V.wheel && OBJ[V.wheel], n = i && i.height; if (n > 2) for (const [wx, r] of V.wh) ctx.drawImage(i, n * ((way / (r * 0.785) + ph | 0) % 8), 0, n, n, half(x + wx - n / 4), half(y - r - n / 4 + 0.5), n / 2, n / 2); }
function drawVeh(v, sx, sy) {
  const V = VEH[v.k], x = Math.round(v.x - sx), y = Math.round(v.y - sy), run = S.chase.V > 40, b = run ? ((S.t * 13 + v.ph * 3 | 0) % 3 ? 0 : 0.5) + (Math.sin(S.t * 3.1 + v.ph) > 0.93 ? 1 : 0) : 0;
  ctx.fillStyle = 'rgba(0,0,0,.34)'; ctx.beginPath(); ctx.ellipse(x + 2, y, V.h[0] + 3, 4.5, 0, 0, 7); ctx.fill();
  if (V.bed) vehImg(V.bed, x, y - b, V.off);
  const J = v === S.chase.J, R = J ? [] : v.riders.filter(e => !e.dead && !e.gone), low = V.seats && V.seats[0] && V.seats[0][2];
  if (J) { ctx.save(); ctx.beginPath(); ctx.rect(x - 60, y - 70, 120, 58); ctx.clip(); drawChar(S.chase.driver, sx, sy + b); ctx.restore(); /* сидит: ноги в кузове */ { const i = OBJ.v_post; ctx.drawImage(hdSprite(i, DN), half(x + CH_POST - i.width / 4), half(y - 10 - i.height / 2 - b), i.width / 2, i.height / 2); } if (S.chase.gun !== S.chase.mg) bareGun(S.chase.mg, -0.5, x + CH_POST, y - 29 - b); if (!S.player.dead) drawChar(S.player, sx, sy + b); } else if (!low) for (const e of R) drawChar(e, sx, sy + b);
  if (v.gunner && !v.out) { bareGun(v.gunner.weapon, v.gunner.aim, x + V.tur[0], y - V.tur[1] - b); vehImg('v_tur', x + V.tur[0], y - V.h[1] - b, 1.5); }
  vehImg(v.spr || V.spr, x, y - b, V.off);
  if (J && !S.player.dead && Math.sin(S.player.aim) > 0.1) { const p = S.player; drawGun(p, Math.round(p.x - sx), Math.round(p.y - sy - b)); } // ствол вниз — поверх борта
  if (low) for (const e of R) { ctx.save(); ctx.beginPath(); ctx.rect(x - 60, y - 60, 120, 60 - low); ctx.clip(); drawChar(e, sx, sy + b); ctx.restore(); } // высунулись из окна
  wheels(V, x, y, S.chase.scroll, v.ph);
  if (!J && !v.out && v.hp < v.max) { P(ctx, 'rgba(0,0,0,.6)', x - 11, y + 3, 22, 3); P(ctx, '#e3b341', x - 10, y + 4, Math.ceil(20 * v.hp / v.max), 1); }
}
// всё, что едет, — в общий список, который рисуется по порядку глубины
function chaseDraw(L, sx, sy, it) {
  const C = S.chase;
  for (const b of C.block) L.push([b.y, () => { const i = OBJ[b.spr]; ctx.drawImage(hdSprite(i, DN), half(b.x - sx - i.width / 4), half(b.y - sy - i.height / 2), i.width / 2, i.height / 2); }]);
  for (const v of C.veh) if (!v.boom) L.push([v.y, () => drawVeh(v, sx, sy)]);
  for (const b of C.junk) L.push([b.y - 1, () => {
    const x = Math.round(b.x - sx), y = Math.round(b.y - sy - b.z); if (b.body) { ctx.drawImage(b.body.dead, x - 11, y - 14); return; }
    if (b.car) { const V = VEH[b.car]; ctx.filter = 'brightness(.32) saturate(.5)'; if (V.bed) vehImg(V.bed, x, y, V.off); vehImg(V.hurt || V.spr, x, y, V.off); wheels(V, x, y, 0); ctx.filter = 'none'; } // сгоревшая машина — та же, но чёрная
    else { const i = OBJ[b.spr]; ctx.drawImage(hdSprite(i, DN), half(x - i.width / 4), half(y - i.height / 2), i.width / 2, i.height / 2); }
    if (b.fire) for (let k = 0; k < 9; k++) P(ctx, ['#ffdf6a', '#ff9a3a', '#e8552a'][Math.random() * 3 | 0], x - 10 + Math.random() * 20 | 0, y - 5 - Math.random() * 14 | 0, 1, 2);
  }]);
  if (C.rockets.length) L.push([1e6, () => { for (const q of C.rockets) { ctx.save(); ctx.translate(q.x - sx, q.y - sy); ctx.rotate(q.a); heliSprite('h_rocket', 0, 0); disc(ctx, -12, 0, 3, '#ffb04a'); disc(ctx, -11, 0, 1.5, '#fff3c0'); ctx.restore(); } }]);
  if (C.fpv.length) L.push([1e6, () => drawFpv(sx, sy)]);
  if (!C.jeepOut) L.push([C.J.y, () => drawVeh(C.J, sx, sy)]); else if (S.player.dead) L.push([C.J.y + 1, () => {}]);
}
// прочность джипа
function chaseMarks(sx, sy) {
  const C = S.chase, J = C.J, x = Math.round(J.x - sx) - 21, y = Math.round(J.y - sy) + 5; if (C.jeepOut) return;
  P(ctx, 'rgba(0,0,0,.6)', x - 1, y - 1, 44, 4); P(ctx, J.hp < 35 ? '#ff5a4a' : '#6fd36f', x, y, Math.ceil(42 * Math.max(0, J.hp) / 100), 2);
}
function chaseText() {
  const C = S.chase, left = C.veh.filter(v => !v.out).length, n = Math.max(0, Math.ceil(C.J.hp));
  if (C.end) return 'Погоня отстала\n• Шмель везёт вас в бункер';
  if (C.bron && !C.bron.out) return `Броневик! Бей из РПГ. Джип: ${n}%\n• Попаданий: ${2 - C.bron.hp} из 2`;
  if (C.fpvN >= 0) return `Сбивай дроны! Джип: ${n}%\n• Осталось: ${C.fpvN + C.fpv.length}`;
  return `Отстреливайся из пулемёта. Джип: ${n}%\n• ` + (C.wave < 0 ? 'Лента на 100 выстрелов, [R]: новая лента' : `Волна ${C.wave + 1} из ${CH_WAVES.length}: ` + (left ? `машин ${left}` : 'передышка, смени ленту [R]'));
}
// ---------- Фары ----------
// пятно света на дороге: от фары вперёд и вниз, шире и бледнее к концу. Картинка одна на всех, рисуется растянутой
const BEAM_L = 250, BEAM_H = 120; let beamC = null;
function beamImg() {
  if (beamC) return beamC; const c = beamC = cnv(BEAM_L, BEAM_H), g = c.getContext('2d'), I = g.createImageData(BEAM_L, BEAM_H), d = I.data;
  for (let x = 0; x < BEAM_L; x++) for (let y = 0; y < BEAM_H; y++) {
    const u = x / BEAM_L, w = 2.5 + x * 0.17, t = (y - BEAM_H / 2) / w, i = (y * BEAM_L + x) * 4;
    d[i] = 255; d[i + 1] = 240; d[i + 2] = 200; d[i + 3] = 255 * Math.exp(-t * t * t * t * 0.9 - t * t * 0.5) * Math.min(1, 0.55 + x / 45) * (1 - u) ** 1.15 * (1 - 0.35 * u);
  }
  g.putImageData(I, 0, 0); return c;
}
// зовётся из renderLights дважды: сначала лучи прогоняют темноту (dark), потом сами светятся
function chaseBeams(g, sx, sy, dark) {
  const C = S.chase, im = beamImg(), a = S.ambient, was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true;
  const dot = (x, y, r, c, k) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${c},${k})`); f.addColorStop(1, `rgba(${c},0)`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
  for (const v of C.jeepOut ? C.veh : [C.J, ...C.veh]) {
    if (v.boom) continue; const [lx, lh, k] = LAMPS[v.k], x = v.x - sx + lx, y = v.y - sy - lh, L = BEAM_L * k, H = BEAM_H * (v.k === 'moto' ? 0.72 : 1); if (x < -L || x > VW + 70) continue;
    g.save(); g.translate(x, y); g.rotate(Math.atan2(lh * 0.9, L * 0.6) + clamp((v.vy || 0) / 260, -0.16, 0.16)); // луч ложится на дорогу и поворачивает вместе с машиной
    g.globalAlpha = dark ? 1 : 0.16 + 0.34 * a; g.drawImage(im, 0, -H / 2, L, H); g.restore();
    if (dark) { dot(x, y, 12, '0,0,0', 0.8); if (v !== C.J) dot(v.x - sx, v.y - sy - 14, VEH[v.k].h[0] + 22, '0,0,0', 0.5); } /* саму машину видно и ночью */ else { dot(x, y, 8, '255,244,215', 0.8); dot(x, y, 2.5, '255,255,245', 1); if (v.k !== 'moto' || v.spr === 'v_moto') dot(v.x - sx - VEH[v.k].h[0] + 1, y + 1, 6, '255,50,35', 0.55); } // стекло и красный огонёк сзади
  }
  g.globalAlpha = 1; g.imageSmoothingEnabled = was;
}

// ---------- Броневик ----------
// выезжает после последней волны. Пулемёт его не берёт: Шмель суёт герою РПГ и подаёт ракеты, пока не будет двух попаданий. Башенка бьёт очередями
const BRON = { rpgV: 290, far: 460, load: 2.8, give: 2.2, burst: 7, pause: 1.9, spread: 0.13, dmg: 0.5, dodge: 0.75 };
function bareGun(w, aim, x, y) { const i = gunSprite(w, aim, Math.cos(aim) >= 0, DN); if (i) ctx.drawImage(i, half(x - i.width / DN / 2), half(y - i.height / DN / 2), i.width / DN, i.height / DN); } // ствол без рук
function bronGo() {
  const C = S.chase, v = C.bron = addVeh('bron', CH_X - VW * 0.62 - 90, CH_MID); C.rest = false; C.t = 1e9; C.rpgT = BRON.give; v.ramT = 9;
  v.gunner = Object.assign(mkEnemy({ tx: 1, ty: 1, w: 'pkm' }, 'raid'), { car: v, aim: 0, cool: 1.5, burst: 0, acc: 1 }); v.gunner.weapon = { id: 'pkm', n: 1, mag: 100, mods: {} }; v.gunner.dmgMul *= BRON.dmg;
  log('Шмель: «Броневик! Его пулемётом не взять! Под лавкой РПГ, держи, две ракеты он не переживёт!»', 'radio'); SFX.tone(440, 0.3, 0.08, 'square');
}
function chaseBron(dt) {
  const C = S.chase, v = C.bron, p = S.player; rocketFly(dt); if (!v || v.out || p.dead) return;
  if (C.rpgT > 0 && (C.rpgT -= dt) <= 0) { p.reload = 0; p.cool = 0.3; C.gun = { id: 'rpg', n: 1, mag: 1, mods: {} }; syncHand(); SFX.reload(); log('РПГ-7: ракета летит не сразу, бери упреждение', 'acc'); }
  const g = v.gunner, V = VEH.bron; g.x = v.x + V.tur[0]; g.y = v.y - V.tur[1] + GUN_Y; if (v.stun > 0) { v.stun -= dt; return; }
  turnTo(g, Math.atan2((g.low ? C.J.y - 6 : p.y - 8) - g.y + GUN_Y, (g.low ? C.J.x - 10 : p.x) - g.x), dt, 2.2); g.cool -= dt;
  if (g.cool > 0 || v.x < S.cx - 10) return; const wd = WEAPONS.pkm; fire(g, g.aim, wd, BRON.spread);
  if (++g.burst < BRON.burst) g.cool = wd.rate * 1.3; else { g.burst = 0; g.low = Math.random() < 0.5; g.cool = BRON.pause + Math.random(); }
}
function chaseRocket() {
  const C = S.chase, p = S.player, a = p.aim; if (p.weapon.mag <= 0) return; p.weapon.mag = 0; C.rockets.push({ x: p.x + Math.cos(a) * 20, y: p.y - GUN_Y + Math.sin(a) * 20, a, left: BRON.far, t: 0 });
  // увидел пуск — бросает машину вбок; дважды подряд не успевает, а сразу после рывка и на таране — лёгкая цель
  const v = C.bron; if (v && !v.out && !v.ram && !(v.dodgeT > S.t) && Math.random() < BRON.dodge) { const s = v.y < CH_MID - 10 ? 1 : v.y > CH_MID + 10 ? -1 : Math.random() < .5 ? -1 : 1; v.dodgeT = S.t + 4; v.jukeT = 1.5; v.vy = s * 84; v.ty = s > 0 ? CH_BOT - 2 : CH_TOP + 2; v.t = Math.max(v.t, 1.2); S.bubbles.push({ c: C.driver, t: 1.2, text: pick(['В сторону пошёл!', 'Виляет! Бери упреждение!']) }); }
  S.st.shots++; S.st.pellets++; gunSt('rpg').shots++; SFX.shot('toz'); SFX.noise(0.5, 1400, 0.35); S.shake = Math.min(6, S.shake + 3); kickCam(-Math.cos(a) * 4, -Math.sin(a) * 4); C.svy -= 60;
  puff(p.x - Math.cos(a) * 14, p.y - 12 - Math.sin(a) * 14, 12, '#a9a69c', 3, 0.5, -Math.cos(a) * 60, 0.7);
  p.reload = p.reloadDur = BRON.load; if (Math.random() < 0.6) S.bubbles.push({ c: C.driver, t: 1.5, text: pick(['Держи ещё одну!', 'Заряжай!', 'Лови ракету!']) });
}
function rocketFly(dt) {
  const C = S.chase, v = C.bron, V = VEH.bron;
  for (let i = C.rockets.length - 1; i >= 0; i--) {
    const q = C.rockets[i]; q.t += dt; let d = Math.min(q.left, BRON.rpgV * Math.min(1, 0.5 + q.t * 2.5) * dt); q.left -= d;
    for (; d > 0; d -= 4) { const s = Math.min(4, d); q.x += Math.cos(q.a) * s; q.y += Math.sin(q.a) * s; if (v && !v.out && Math.abs(q.x - v.x) < V.h[0] && q.y > v.y - V.h[1] - 6 && q.y < v.y) { q.hit = true; break; } }
    S.parts.push({ k: 'puff', c: '#c9c4b8', a: 0.5, x: q.x, y: q.y, z: 0, dx: 0, dy: 0, up: 4, own: 0.3, t: 0.6, T: 0.6, r: 2 });
    if (q.hit) { C.rockets.splice(i, 1); bronHit(q); } else if (q.left <= 0 || q.x < S.cx - 30 || q.y > CH_BOT + 40) { C.rockets.splice(i, 1); chaseBang(q.x, q.y); }
  }
}
function bronHit(q) {
  const C = S.chase, v = C.bron; v.hp--; S.hitT = 0.25; S.hitHead = false; S.st.hits++; gunSt('rpg').hits++; v.hitT = S.t;
  for (let k = 0; k < 18; k++) S.parts.push({ k: 'spark', x: q.x, y: v.y, z: v.y - q.y, vx: (Math.random() - .5) * 220, vy: (Math.random() - .5) * 90, vz: 40 + Math.random() * 90, t: 0.8 });
  if (v.hp > 0) { chaseBang(q.x, q.y); v.spr = VEH.bron.hurt; v.stun = 2.4; v.ram = false; v.vx = -420; v.vy += (Math.random() < .5 ? -1 : 1) * 60; v.dx = -VEH.bron.far - 220; v.t = 3.5; log('Шмель: «Есть! Дымит, но едет! Ещё одну туда же!»', 'radio'); return; }
  S.kills++; S.slow = 0.5; wreck(v); for (const [dx, dy] of [[-26, -4], [24, -12]]) chaseBang(v.x + dx, v.y + dy);
  C.gun = C.mg; C.mg.mag = 100; C.rockets = []; S.player.reload = 0; S.player.cool = 0.4; syncHand(); log('Шмель: «Горит, родимый! Становись обратно к пулемёту!»', 'radio');
}
// пуля о броню: искры и звон, урона нет
function bronPing(b, y) {
  const C = S.chase; metalHit(b, y); SFX.tone(1300, 0.05, 0.04, 'triangle', 700); C.bron.hitT = S.t;
  if (!(C.pingT > S.t)) { C.pingT = S.t + 5; S.bubbles.push({ c: C.driver, t: 1.6, text: pick(['Пули его не берут!', 'Это броня, бей из РПГ!']) }); }
}

// мотор: низкая пила и шум дороги
let humN = null;
function chaseHum(on) {
  const a = SFX.ac; if (!on) { if (humN) { try { humN.g.gain.setTargetAtTime(0, a.currentTime, 0.3); for (const s of humN.s) s.stop(a.currentTime + 1.5); } catch (e) { /* звук уже остановлен */ } humN = null; } return; }
  if (!a || humN) return; const g = a.createGain(), f = a.createBiquadFilter(), o = a.createOscillator(), o2 = a.createOscillator(), n = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain();
  o.type = o2.type = 'sawtooth'; o.frequency.value = 46; o2.frequency.value = 69.7; f.type = 'lowpass'; f.frequency.value = 210; n.buffer = SFX.nb; n.loop = true; nf.type = 'lowpass'; nf.frequency.value = 420; ng.gain.value = 0.7;
  g.gain.value = 0; g.gain.setTargetAtTime(0.075, a.currentTime, 0.8); o.connect(f); o2.connect(f); f.connect(g); n.connect(nf).connect(ng).connect(g); g.connect(a.destination); for (const s of [o, o2, n]) s.start(); humN = { g, s: [o, o2, n] };
}

// пауза: мотор и дроны замолкают, с первым кадром игры возвращаются
let hushed = false;
function chaseHush(on) {
  if (on === hushed || !SFX.ac) return; hushed = on; const t = SFX.ac.currentTime;
  if (humN) humN.g.gain.setTargetAtTime(on ? 0 : 0.075, t, 0.08); if (on && buzN) buzN.g.gain.setTargetAtTime(0, t, 0.05);
}

// ---------- Конец ----------
function chaseDone() {
  const Q = chaseRun, p = S.player; if (p.dead) return; chaseHum(false); S.chase.end = 1e9;
  S.loc = 'forest'; S.m.name = LOCATIONS.forest.name; S.timer = Q.timer - S.t; S.t += Q.t; S.friend = { x: p.x, y: p.y };
  extractDone({ name: 'УАЗ Шмеля, погоня отбита' }); S.friend = null;
}
function chaseFail(reason) {
  const Q = chaseRun, k = S.kills - Q.kills; chaseHum(false); radioQ.length = 0; SAVE = JSON.parse(Q.snap0); SAVE.raids++; logRun('fail'); SAVE.raids--; writeSave();
  showScreen(`<div class="box"><h1 class="bad">НЕ УШЛИ</h1><p>${reason} Врагов убито в погоне: ${k}.</p>${radioCall('shmel', 'Живой? Я тоже. Давай ещё раз, я эту дорогу теперь наизусть знаю.', { live: true })}
    <p class="dim">«Ещё раз»: снова садишься в джип, вещи и патроны те же, что были при посадке. «На базу»: ${REPLAY ? 'повтор закончится, всё останется как было.' : 'всё станет как до выхода в рейд, Шмеля надо будет искать заново.'}</p><button data-a="chasego">Ещё раз</button><button data-a="tobase" class="alt">На базу</button></div>`);
}
// проверка без прохождения: адрес игры с ?test=chase. Настоящее сохранение не меняется
function chaseTest() {
  writeSave = () => {}; SAVE = JSON.parse(JSON.stringify(SAVE)); SAVE.prologue = true; qState('ded').done.kira = 1; const k = qState('kira'); for (const q of QUESTS.kira) if (q.id === 'shmel') break; else k.done[q.id] = 1; Object.assign(k, { active: true, cur: 'shmel', prog: 0 });
  if (!SAVE.armor) SAVE.armor = { id: 'vest2', dur: ITEMS.vest2.dur }; SAVE.hp = maxHP(); S.jeepSnap = JSON.stringify(SAVE);
  chaseRun = { snap: S.jeepSnap, snap0: S.jeepSnap, st: JSON.stringify(S.st), kills: 0, timer: 600, t: 120, tod: 'сумерки', ambient: 0.3, rain: false, body: { food: 80, water: 80 } }; chaseGo();
  if (/[?&]bron\b/.test(location.search)) { S.chase.wave = CH_WAVES.length - 1; S.chase.t = 1e9; } // &bron — сразу к броневику
}
