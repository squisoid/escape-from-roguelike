// «Жетоны», место QUEST_PLACES.convoy: что происходит на разбитой колонне. Карта — buildConvoy (world.js), задание tags — quests.js.
// Борис: снял жетон — сработала ловушка мародёров. Грузовик: его обдирает бригада Старьёвщика.
// Рыжий: жетона нет, его носит Старьёвщик. Осмотрел Рыжего — мародёры едут назад: мотоциклы, УАЗ, грузовик с главарём. В мешках стоит «Утёс» с колонны.
// Обычный рейд, не отдельная сцена: снятые жетоны остаются, уйти можно когда угодно. Погиб или ушёл без последнего — бой у грузовика начнётся заново.

LOOKS.guards.convoy = [
  { beanie: '#6a5a2a', skin: '#b88a64', top: '#5a4a34', coat: '#3a3226', vest: null, pants: '#33322c', boots: '#15120e' },
  { mask: '#4a3a24', goggles: '#a8782a', skin: '#c4956c', top: '#6a4a2a', vest: '#2c2a24', vest2: '#8a6a30', pants: '#2e2c28', boots: '#15120e' },
  { cap: '#3a2e20', skin: '#b88a64', top: '#7a5a2c', vest: null, pants: '#2a2c30', boots: '#15120e' }];
LOOKS.bosses.convoy = { helmet: '#6a5038', skin: '#b88a64', goggles: '#d08a2a', top: '#4a3a2a', camo: '#3a2c1e', vest: '#5c5f62', vest2: '#a8703a', pants: '#2c2822', boots: '#110f0c' };
HUNT.convoy = { name: 'Старьёвщик', say: 'Мои железки! И твой жетон тоже будет мой!', hp: 420, w: 'saiga', helm: 'helm2', mods: {}, acc: 1, spd: 0.95, nades: 1, sight: 300, loot: [['a12', 24], ['medkit', 1], ['chain', 1], ['vest2', 1, 80]],
  crew: { name: 'Мародёр', w: ['toz', 'kedr', 'mp133', 'aks74u', 'kedr'], hp: 55, armor: 0, nades: 0, say: ['Это наша колонна!', 'Он к железу лезет!', 'Снимай с него ботинки!', 'Ещё один с жетоном!'], loot: [['bolts', 3, 0.5], ['wires', 1, 0.4], ['tape', 1, 0.3], ['stew', 1, 0.2]] } };
MUSIC.TRACKS.convoyFight = 'm-siege';

// w, h — кузов в точках мира; hp; v — скорость; n — сколько внутри на средней сложности
const CV_CAR = {
  moto: { spr: 'v_moto', n2: 'Мотоцикл', w: 26, h: 20, hp: 80, v: 165 },
  uaz: { spr: 'uaz', n2: 'УАЗ', w: 52, h: 30, hp: 320, v: 120, n: 4 },
  ural: { spr: 'n_ural', n2: 'Грузовик', w: 88, h: 46, hp: 800, v: 95, n: 5 },
};
const CV = { lane: 40.8 * T, west: 8 * T, east: 28.5 * T, bags: 0.45, next: 26, dmg: 0.55 }; // полоса, где встают машины; доля урона за мешками у «Утёса»; через сколько секунд приедет грузовик, даже если прежние живы; доля урона рядовых мародёров: их много

const cvFoes = () => S.cv.foes.filter(e => !e.dead);
const cvMan = at => ({ ...at, w: pick(HUNT.convoy.crew.w), guard: 'convoy' });
const cvSoft = e => { e.dmgMul *= CV.dmg; return e; };
function cvSetup() {
  S.enemies.filter(e => e.crew === HUNT.convoy.crew).forEach(cvSoft);
  const got = qState('kira').got || [];
  S.cv = { stage: got.includes('red') ? 'done' : 'loot', t: 0, foes: [], cars: [], plan: [], on: null, gun: null, held: false, boss: null, tag: null, said: {} };
  const cr = OBJ.c_crater; if (cr && cr.hd) { const g = S.ground.getContext('2d'); g.save(); g.filter = 'brightness(.42) saturate(.7)'; g.drawImage(cr, 16.5 * T - cr.width / cr.hd / 2, 39.2 * T, cr.width / cr.hd, cr.height / cr.hd); g.restore(); } // воронка от фугаса
  const c = S.conts.find(c => c.ammo); if (c) { c.items = []; for (const g of new Set(GUN_SLOTS.map(s => SAVE[s]).filter(Boolean).map(w => WEAPONS[w.id].ammo))) c.items.push({ id: g, n: Math.min(ITEMS[g].stack, 60) }); c.items.push({ id: 'grenade', n: 2 }, { id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }); }
  if (!got.length) log('Кира: «Борис ближе всех, у контейнеров. Остальные у грузовика, дальше на запад. Сокол… там кто-то есть. Слышу чужие рации.»', 'radio');
}
function cvSay(k, text) { const C = S.cv; if (C.said[k]) return; C.said[k] = 1; radioCut(); log(text, 'radio'); }

// ---------- Жетоны ----------
// зовётся из questUse, когда герой закончил у тела. true — жетона тут не было
function cvTake(o) {
  const id = o.step.id, C = S.cv;
  if (id === 'boris') { cvSay('boris', 'Мародёр по рации Бориса: «Клюнул! У контейнеров! Зажимай его с двух сторон!»'); questWave(o, moreFoes(3), cvMan).forEach(cvSoft); SFX.tone(160, 0.6, 0.1, 'sawtooth', 80); return false; }
  if (id !== 'red') return false;
  o.interact = null; log('Цепочка сорвана, жетона Рыжего нет', 'red'); cvCall(); return true;
}
function cvCall() {
  const C = S.cv; C.stage = 'fight'; C.t = 0; MUSIC.scene('convoyFight');
  cvSay('call', 'Кира: «Сорвана? Значит, жетон снял Старьёвщик, их главарь. Сокол, моторы на трассе! Они едут к тебе. Там в мешках «Утёс» с нашей колонны, встань к нему!»');
  C.plan = [
    [7, () => { cvCar('moto', 1); cvCar('moto', -1, 1.5); if (moreFoes(3) > 3) cvCar('moto', 1, 3); }],
    [15, () => { cvSay('uaz', 'Кира: «С востока машина! Бей, пока не выгрузились!»'); cvCar('uaz', -1); }],
  ];
}
// ---------- Машины ----------
// dir: 1 — едет с запада, -1 — с востока
function cvCar(k, dir, wait = 0, boss = false) {
  const K = CV_CAR[k], x = dir > 0 ? -60 : Math.max(50 * T, S.player.x + VW / 2 + 60), moto = k === 'moto', v = { k, dir, wait, boss, x, y: moto ? CV.lane - 6 : CV.lane, hp: K.hp, max: K.hp, n: K.n ? moreFoes(K.n) : 0, stop: 0, pass: 0, ramT: 0, ph: Math.random() * 9, bname: K.n2 + ' мародёров', team: 1 };
  if (moto) { const e = v.rider = mkEnemy({ tx: 1, ty: 1, w: pick(['kedr', 'aks74u']), guard: 'convoy' }, 'raid'); Object.assign(e, { x, y: v.y, ride: v, state: 'combat', react: 1, hp: 55, max: 55 }); cvSoft(e); S.enemies.push(e); S.cv.foes.push(e); }
  v.lamp = { x, y: v.y, r: 74, c: '255,236,190', gy: v.y, poly: ring(74, 0.6) }; S.lights.push(v.lamp); S.cv.cars.push(v); return v;
}
function cvDrop(v, x, boss) {
  const p = S.player, e = mkEnemy(boss ? { tx: 1, ty: 1, boss: 'convoy', w: HUNT.convoy.w } : cvMan({ tx: 1, ty: 1 }), 'raid');
  let y = v.y + (v.n % 2 ? 12 : -14); if (solidPx(S.m, x, y - 2)) y = v.y; if (solidPx(S.m, x, y - 2)) { const q = standNear({ x: clamp(x, 40, S.m.w * T), y: v.y }, 0, 70); if (q) { x = q.x; y = q.y; } }
  Object.assign(e, { x, y, home: { x, y }, state: 'search', last: { x: p.x, y: p.y }, wait: 0, hunt: 4 }); S.enemies.push(e); S.cv.foes.push(e);
  if (!boss) cvSoft(e);
  if (boss) { S.cv.boss = e; bark(e, null, HUNT.convoy.say); } return e;
}
function cvCarHit(v, n) {
  const K = CV_CAR[v.k]; if (v.dead || v.wait > 0) return; v.hp -= n; v.hit = S.t + .07;
  for (let i = 0; i < 4; i++) S.parts.push({ k: 'spark', x: v.x + (Math.random() - .5) * K.w * .7, y: v.y, z: 8 + Math.random() * K.h * .5, vx: (Math.random() - .5) * 120, vy: (Math.random() - .5) * 60, vz: 60, t: .4 });
  if (v.hp > 0) return; v.dead = true; v.stop = v.stop || .01;
  if (v.rider && !v.rider.dead && v.rider.ride) { v.rider.ride = null; v.rider.hp = 0; killEnemy(v.rider, true); }
  const inside = v.n; v.n = 0; if (inside) { S.kills += inside; if (!REPLAY) { SAVE.kills += inside; gainExp(EXP.kill * inside); } } // кто не успел выпрыгнуть
  if (v.boss) { v.boss = false; const e = cvDrop(v, v.x - v.dir * 60, true); e.hp = e.max * .7; }
  cvBang(v); if (v.k !== 'moto') { S.slow = .3; S.m.objs.push({ type: 'firebarrel', x: v.x + v.dir * K.w * .28, y: v.y - 6, tx: 0, ty: 0, hidden: true }); v.lamp.c = '255,120,40'; v.lamp.flick = true; v.lamp.x = v.x; cvSay('boom', 'Кира: «Ого. Слышно даже без рации. Так их.»'); } else v.lamp.r = .01;
  log(`${K.n2}: готово!`, 'acc');
}
// взрыв машины бьёт по мародёрам рядом; героя вплотную не калечит
function cvBang(v) { if (Math.hypot(v.x - S.player.x, v.y - S.player.y) < 62 || v.k === 'moto') { boomFx(v.x, v.y - 4); SFX.boom(hear(v.x, v.y, 900)); } else explode(v.x, v.y - 2, S.player, { gun: 'grenade' }); }
// из updateBullets: пуля героя попала в машину
function cvHit(b) {
  if (b.team !== 0) return false; const v = S.cv.cars.find(v => !v.dead && v.k !== 'moto' && Math.abs(b.x - v.x) < CV_CAR[v.k].w / 2 && b.y > v.y - CV_CAR[v.k].h * .8 && b.y < v.y + 2); if (!v) return false;
  cvCarHit(v, b.dmg); S.hitT = .1; S.hitHead = false; return true;
}
function cvBlast(x, y, own) { if (!own.team) for (const v of S.cv.cars) if (Math.hypot(Math.max(0, Math.abs(v.x - x) - CV_CAR[v.k].w / 2), v.y - 8 - y) < 46) cvCarHit(v, 260); }
function cvCars(dt) {
  const C = S.cv, p = S.player;
  for (const v of C.cars) {
    const K = CV_CAR[v.k]; if (v.wait > 0) { v.wait -= dt; continue; }
    if (v.dead) { if (Math.random() < dt * 7) puff(v.x + (Math.random() - .5) * K.w * .6, v.y - K.h * .5, 5, '#1f2022', 1, 1.2, 0, .5); continue; }
    if (v.k === 'moto') { cvMoto(v, dt); continue; }
    if (v.stop) { v.stop += dt; if ((v.n > 0 || v.boss) && v.stop > .55) { v.stop = .15; if (v.n > 0) { v.n--; cvDrop(v, v.x - v.dir * (K.w / 2 + 8 + v.n % 3 * 7)); } else { v.boss = false; cvDrop(v, v.x + v.dir * (K.w / 2 + 10), true); } } continue; }
    const left = ((v.dir > 0 ? CV.west : CV.east) - v.x) * v.dir; if (left < 3) { v.stop = .01; cvPark(v); SFX.noise(.25, 900, .15 * hear(v.x, v.y, 700).v); continue; }
    v.x += v.dir * Math.min(K.v, 26 + left * 1.4) * dt; cvRam(v, dt); v.lamp.x = v.x + v.dir * (K.w / 2 + 34); v.lamp.y = v.lamp.gy = v.y;
    if (Math.random() < dt * 14) puff(v.x - v.dir * K.w * .5, v.y, 3, '#8a8478', 3, .5, -v.dir * 20, .5);
  }
}
// стоящая машина — преграда и укрытие; если под ней кто-то есть, клетку не занимаем
function cvPark(v) {
  const ty = (v.y - 4) / T | 0; for (let x = Math.ceil((v.x - CV_CAR[v.k].w / 2) / T); x < (v.x + CV_CAR[v.k].w / 2) / T - .5; x++) { const on = c => !c.dead && Math.abs(c.x - x * T - 8) < 15 && Math.abs(c.y - ty * T - 10) < 15; if (x > 0 && !on(S.player) && !S.enemies.some(on) && !S.m.block[ty * S.m.w + x]) { S.m.block[ty * S.m.w + x] = 'low'; } }
}
function cvRam(v, dt) {
  const p = S.player; v.ramT -= dt; if (v.ramT > 0 || p.dead || Math.abs(p.x - v.x) > CV_CAR[v.k].w / 2 + 5 || Math.abs(p.y - v.y + 4) > 11) return;
  v.ramT = 1.2; damage(p, 14, { vx: v.dir * 160, vy: 80, team: 1, src: v, gun: 'ram', blast: true }); cvLeave(); for (let i = 0; i < 5; i++) moveChar(p, 0, 4);
}
// мотоциклист носится мимо героя и стреляет на ходу, после четырёх проездов слезает
function cvMoto(v, dt) {
  const e = v.rider, p = S.player;
  if (e.dead) { v.slide = (v.slide || 0) + dt; v.x += v.dir * 110 * Math.max(0, 1 - v.slide * 1.6) * dt; if (v.slide > .6) cvCarHit(v, 1e4); return; }
  const far = v.pass % 2 ? 215 : 250, edge = clamp(p.x + v.dir * far, 24, 60 * T); cvRam(v, dt);
  if ((v.x - edge) * v.dir > 0) { v.dir *= -1; v.pass++; }
  if (v.pass >= 4 && Math.abs(v.x - p.x) < 170 && Math.abs(v.x - p.x) > 90 && !solidPx(S.m, v.x, v.y + 8)) { e.ride = null; e.x = v.x; e.y = v.y + 8; v.stop = 1; v.dead = true; v.left = true; v.lamp.r = .01; return; }
  const ty = clamp(p.y + (v.pass % 2 ? -34 : 30), 37.4 * T + 8, CV.lane + 2), slot = v.x > 10 * T && v.x < 17 * T ? CV.lane - 2 : ty; v.y += clamp(slot - v.y, -55 * dt, 55 * dt); // объезжает остов
  v.x += v.dir * CV_CAR.moto.v * dt; v.lamp.x = v.x + v.dir * 46; v.lamp.y = v.lamp.gy = v.y;
  if (Math.random() < dt * 12) puff(v.x - v.dir * 12, v.y, 2, '#8a8478', 2, .4, -v.dir * 20, .5);
}
// из updateEnemy: true — за бойца всё решено здесь
function cvFoe(e, dt) {
  const p = S.player, v = e.ride;
  if (e.hunt && e.state !== 'combat' && (e.hunt -= dt) <= 0) { e.hunt = 4; e.state = 'search'; e.last = { x: p.x, y: p.y }; } // приехали за героем: не теряют его надолго
  if (!v) return false; if (v.wait > 0) return true;
  e.x = v.x - v.dir * 2; e.y = v.y - 1; e.moving = false; e.aim = Math.atan2(p.y - e.y, p.x - e.x); raiseTo(e, true, dt);
  const d = dist(e, p); if (p.dead || d > 230 || e.react > 0 || e.cool > 0 || !shotClear(S.m, e.x, e.y - 2, p.x, p.y - 2)) return true;
  const wd = WEAPONS[e.weapon.id]; e.weapon.mag = magOf(e.weapon); fire(e, e.aim, wd, wd.spread * 1.6 + .13); if (++e.burst >= 4) { e.burst = 0; e.cool = .9 + Math.random() * .5; } else e.cool = wd.rate * 1.5; return true;
}

// ---------- «Утёс» ----------
function cvGunUse(o) {
  const C = S.cv, p = S.player; S.heal = null; p.reload = 0; C.on = o; C.held = true; p.x = o.x; p.y = o.y - 5; p.moving = false; C.gun = C.gun0 = C.gun0 || { id: 'utes', n: 1, mag: 100, mods: {} }; syncHand(); SFX.reload();
  if (!C.said.gun) { C.said.gun = 1; log(`Лента на 100 выстрелов${TOUCH ? '' : ', [R]: новая'}. Любой шаг: отойти от пулемёта`, 'acc'); }
}
function cvLeave() { const C = S.cv; if (!C || !C.on) return; C.on = C.gun = null; S.player.reload = 0; syncHand(); }
function cvHold(mv) { const C = S.cv; if (!C.on) return false; if (!mv) C.held = false; if (mv && !C.held) { cvLeave(); return false; } return true; }

// ---------- Ход ----------
function updateConvoy(dt) {
  const C = S.cv, p = S.player; cvCars(dt); if (p.dead) return;
  if (C.stage === 'loot' && Math.hypot(p.x - 13 * T, p.y - 39 * T) < 420) {
    const e = S.enemies.filter(e => !e.dead && e.crew === HUNT.convoy.crew && e.home.x < 26 * T).sort((a, b) => dist(a, p) - dist(b, p))[0];
    if (e && !C.said.loot) { bark(e, null, 'Шевелись! Старьёвщик вернётся, а тут ещё колёса целые!'); cvSay('loot', 'Кира: «Мародёры. Обдирают наших. Гони их оттуда, Сокол.»'); }
  }
  if (C.stage === 'fight') {
    C.t += dt; while (C.plan.length && C.t >= C.plan[0][0]) C.plan.shift()[1]();
    if (!C.plan.length && !C.truck) { C.calm = (C.calm || 0) + dt; const ready = C.calm > 4 && !C.cars.some(v => v.n > 0) && cvFoes().length < 2; if (ready || C.calm > CV.next) { C.truck = 1; cvSay('ural', 'Старьёвщик в мегафон: «Кто там пришёл за жетончиками? Стой, где стоишь, я сам заберу и твой!»'); cvCar('ural', 1, 0, true); cvCar('moto', -1, 5); } }
  }
  const G = C.tag; if (G) { if (Math.random() < dt * 5) S.parts.push({ k: 'glint', x: G.x + (Math.random() - .5) * 5, y: G.y - 3, z: 0, t: .25 });
    if (dist(G, p) < 20) { C.tag = null; C.stage = 'done'; MUSIC.scene('raid'); stepDone({ g: 'kira', tx: G.x / T | 0, ty: G.y / T | 0, step: { id: 'red' } }); const all = questReady('kira'); cvSay('end', all ? 'Кира: «Все четверо. Спасибо, Сокол. Старая трасса рядом, на западе. Уходи.»' : 'Кира: «Жетон Рыжего у тебя. Забери остальные, не оставляй их там.»'); } }
}
// из killEnemy
function cvKill(e) { const C = S.cv; if (e !== C.boss) return; C.tag = { x: e.x + 12, y: e.y + 2 }; if (solidPx(S.m, C.tag.x, C.tag.y - 2)) C.tag = { x: e.x, y: e.y }; cvSay('dead', 'Кира: «Готов? Жетон Рыжего должен быть на нём. Забери.»'); }
// что делать сейчас: строка задания; пусто — обычная
function cvLine() {
  const C = S.cv; if (C.tag) return 'подбери жетон Рыжего'; if (C.stage !== 'fight') return ''; if (C.boss) return 'убей Старьёвщика, жетон Рыжего у него';
  return C.cars.some(v => !v.dead && v.k !== 'moto' && !(v.wait > 0)) ? 'взорви машину мародёров!' : 'мародёры едут сюда, встань к «Утёсу»';
}

// ---------- Отрисовка ----------
function cvDraw(L, sx, sy) {
  const C = S.cv, o = S.m.nest;
  if (o && C.on !== o) L.push([o.y - 1, () => { const g = gunSprite({ id: 'utes', mods: {} }, -0.2, true, DN); if (g) ctx.drawImage(g, half(o.x - sx - g.width / DN / 2), half(o.y - sy - 21 - g.height / DN / 2), g.width / DN, g.height / DN); }]);
  for (const v of C.cars) if (!(v.wait > 0) && v.x > sx - 80 && v.x < sx + VW + 80) L.push([v.y + (v.k === 'moto' ? 1 : 0), () => {
    const i = OBJ[CV_CAR[v.k].spr]; if (!i || i.width < 3) return; const w = i.width / (i.hd || 1), h = i.height / (i.hd || 1), burnt = v.dead && !v.left;
    ctx.save(); ctx.translate(Math.round(v.x - sx), Math.round(v.y - sy + (v.stop ? 0 : Math.sin(S.t * 30 + v.ph) * .5)));
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(0, -1, w * .48, 4, 0, 0, 7); ctx.fill();
    if (v.dir < 0) ctx.scale(-1, 1); if (burnt) ctx.filter = 'brightness(.3) saturate(.5)';
    ctx.drawImage(i, -w / 2, -h + 1, w, h); if (v.hit > S.t) { ctx.globalAlpha = .5; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(i, -w / 2, -h + 1, w, h); } ctx.restore(); }]);
}
function cvMarks(sx, sy) {
  const C = S.cv;
  for (const v of C.cars) { if (v.dead || v.wait > 0) continue; const K = CV_CAR[v.k]; if (v.k === 'moto') { if (v.x < sx || v.x > sx + VW) arrowTo(v.x, v.y - 8, sx, sy, '#ff5a4a'); continue; }
    arrowTo(v.x, v.y - K.h, sx, sy, '#ff9a4a'); const x = Math.round(v.x - sx) - 20, y = Math.round(v.y - sy) - K.h - 12; P(ctx, '#0f1013', x, y, 40, 4); P(ctx, '#ff9a4a', x + 1, y + 1, Math.round(38 * Math.max(0, v.hp) / v.max), 2); }
  if (C.stage === 'fight' && !C.on && !C.boss) arrowTo(S.m.nest.x, S.m.nest.y - 14, sx, sy, '#e3b341');
  if (C.boss && !C.boss.dead) arrowTo(C.boss.x, C.boss.y - 14, sx, sy, '#c89aff'); if (C.tag) arrowTo(C.tag.x, C.tag.y, sx, sy, '#c89aff');
}
// проверка без прохождения: ?test=convoy. Настоящее сохранение не меняется
const cvTest = () => specialTest('kira', 'tags', () => { hideScreen(); startScene('raid', { loc: 'convoy' }); });
