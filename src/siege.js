// Оборона базы: задание Киры перед «Прорывом». Двор бункера из пролога, волны врагов с четырёх сторон, герой один, Дед подсказывает по рации, откуда идут.
// Провал — погиб герой или выломали дверь; сохранение возвращается, как было до выхода (S.siege.snap).

QUESTS.kira.push({ id: 'siege', name: 'Осада', who: 'ded', reward: { money: 8000, items: [['medkit', 2], ['a545bp', 60]] }, goal: { type: 'siege', loc: 'siege' },
  call: ['ded', 'Сокол, к мониторам! Фонари в лесу, много. Люди Грома нашли бункер и идут за нами. Со всех сторон идут.'],
  text: 'Шмель ещё хромает, я держу связь, Дед смотрит в камеры. Снаружи будешь ты один. Он скажет, откуда идут. Не подпускай их к двери: выломают, и всё.',
  give: 'Патроны я сложила у двери. Возьми свои тоже.',
  done: 'Дверь цела! Я её сам варил, между прочим. Но теперь они знают, где мы. Сидеть тут больше нельзя, сынок. Пора уходить.' });
MUSIC.TRACKS.siege = 'zone';

// ---------- Карта: пролог, к которому с севера и востока добавлен лес ----------
const SG = { N: 12, E: 14 }; // сколько клеток добавлено
function buildSiege() {
  const p = buildPrologue(), { N, E } = SG, m = newMap(p.w + E, p.h + N, '"'), r = R(909);
  Object.assign(m, { name: 'Двор бункера', tod: 'ночь', ambient: 0.55, rain: true, seed: 909, danger: 2 });
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { m.ground[(y + N) * m.w + x] = p.ground[y * p.w + x]; m.block[(y + N) * m.w + x] = p.block[y * p.w + x]; }
  m.roads = p.roads.map(o => Object.assign({}, o, { y: o.y + N }));
  m.objs = p.objs.map(o => Object.assign(o, { y: o.y + N * T, ty: o.ty + N, interact: null }));
  for (let i = 0; i < 30; i++) { const x = r() * m.w | 0, y = r() * m.h | 0; if (y < N - 1 || x > p.w) fill(m, x, y, 2 + r() * 5 | 0, Math.min(3, N - y > 0 ? N - y : 3), ','); }
  const Y = N; // дальше координаты двора — как в прологе, плюс Y
  // двор: проходы в заборе с запада и востока, укрытия
  blocks(m, 44, Y + 11, 1, 2, 0); blocks(m, 72, Y + 8, 1, 9, 'fence'); blocks(m, 72, Y + 11, 1, 2, 0);
  blocks(m, 53, Y + 12, 1, 2, 'barrier'); blocks(m, 67, Y + 13, 2, 1, 'barrier'); blocks(m, 51, Y + 9, 2, 1, 'barrier');
  for (const [x, y] of [[59, 11], [63, 11], [69, 10], [47, 14]]) obj(m, 'decor', x, Y + y, { spr: 'd_sandbags' });
  obj(m, 'lamp', 46, Y + 9, { light: { r: 80, c: '255,220,150' } }); obj(m, 'lamp', 70, Y + 9, { light: { r: 80, c: '255,220,150' } });
  cont(m, 'crate', 59, Y + 8, []); cont(m, 'medbag', 63, Y + 8, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 3 }, { id: 'splint', n: 1 }]);
  m.door = { x: 61 * T + 8, y: (Y + 8) * T + 8 };
  m.start = { x: 61 * T + 8, y: (Y + 10) * T };
  scatterTrees(m, r, 90, (x, y) => y < Y - 1 || x > 74);
  return m;
}

// ---------- Волны ----------
// откуда: at — прямоугольник появления [x, y, ш, в] в клетках карты, mark — куда показывает стрелка
const SIDES = {
  n: { t: 'с севера', at: [50, 1, 24, 3], mark: [61, 4] },
  s: { t: 'с юга', at: [50, 39, 8, 4], mark: [54, 40] },
  w: { t: 'с запада', at: [26, 20, 5, 6], mark: [30, 24] },
  e: { t: 'с востока', at: [81, 18, 4, 9], mark: [82, 24] },
};
// from: сторона → сколько; merc — сколько из них наёмники; say — Дед за WARN секунд до появления; gift — после волны Дед подкинет патронов
const WAVES = [
  { from: { s: 2 }, merc: 0, say: 'С юга идут, по дороге! Двое.' },
  { from: { w: 3 }, merc: 0, say: 'Теперь с запада, через дыру в заборе! Трое.', gift: true },
  { from: { n: 3 }, merc: 1, say: 'С севера, из леса! Обходят бункер, смотри по обе стороны!' },
  { from: { e: 2, s: 1 }, merc: 1, say: 'С востока двое! И с юга один крадётся, не зевай!', gift: true },
  { from: { w: 2, n: 2 }, merc: 1, say: 'С запада и с севера разом! Ко мне, к двери!', gift: true },
  { from: { s: 2, e: 2, w: 1 }, merc: 2, say: 'Последние! С юга, с востока, с запада! Держись, сынок, больше у них никого!' },
];
const SG_ACC = 2; // герой один против всех, поэтому в дождь и темноте враги мажут чаще
const SG_WARN = 7, SG_REST = 14, SG_LAG = 7, SG_MAX = 50; // предупреждение, передышка между волнами, на сколько второе направление позже первого, самое долгое ожидание следующей волны
function siegeSetup(snap) {
  S.siege = { snap, wave: -1, t: 9, warn: null, door: 100, foes: [], end: false, hitT: 0 }; S.player.aim = Math.PI / 2; siegeAmmo();
  log('Дед: «Вижу тебя на камере. Стой у двери, скажу, откуда полезут. Север у нас за спиной, за бункером.»', 'radio');
}
const siegeLeft = () => S.siege.foes.filter(e => !e.dead).length;
// патроны к оружию героя в ящик у двери
function siegeAmmo(armor) {
  const c = S.conts.find(c => c.type === 'crate' && dist(c, S.m.door) < 60); if (!c) return;
  for (const g of new Set(GUN_SLOTS.map(s => SAVE[s]).filter(Boolean).map(w => WEAPONS[w.id].ammo))) c.items.push({ id: g, n: Math.min(ITEMS[g].stack, 60) });
  c.items.push({ id: 'grenade', n: 1 }, { id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }); if (armor) c.items.push({ id: 'vest3', n: 1, dur: ITEMS.vest3.dur }, { id: 'helm2', n: 1, dur: ITEMS.helm2.dur });
  c.searched = false;
}
function siegeSpawn(W) {
  const m = S.m, G = S.siege, seen = reach(m, m.start.x / T | 0, m.start.y / T | 0); let mercs = W.merc;
  let lag = 0, side = 0;
  for (const k in W.from) { lag = SG_LAG * side++; for (let n = W.from[k], i = 0; n > 0 && i < 400; i++) { // по одному, а не толпой
    const [ax, ay, aw, ah] = SIDES[k].at, x = ax + Math.random() * aw | 0, y = ay + Math.random() * ah | 0; if (!seen[y * m.w + x]) continue;
    const pro = mercs-- > 0, e = mkEnemy(pro ? { tx: x, ty: y, w: pick(HUNT.block.crew.w), guard: 'block' } : { tx: x, ty: y, w: raidGun() }, 'raid');
    e.pathN = 9000; e.lag = lag; lag += 2.5; e.acc *= SG_ACC; siegeGo(e); S.enemies.push(e); G.foes.push(e); n--;
  } }
}
function siegeGo(e) { Object.assign(e, { state: 'search', last: { x: S.m.door.x + (e.home.x % 5 - 2) * 7, y: S.m.door.y + 6 }, wait: 0 }); } // цель каждого — дверь
function updateSiege(dt) {
  const G = S.siege, D = S.m.door; if (S.player.dead || G.end) return;
  // кто потерял героя, снова идёт к двери; у двери — ломает
  let hit = 0;
  for (const e of G.foes) { if (e.dead || e.state === 'combat') continue; if (e.lag > 0) { e.lag -= dt; e.state = 'idle'; e.path = null; continue; } if (dist(e, D) < 34) { hit++; e.wait = 0; e.aim = -Math.PI / 2; } else if (e.state === 'idle' || (e.wait < -1 && dist(e, D) > 40)) siegeGo(e); }
  if (hit) {
    G.door -= hit * 2.5 * dt; G.hitT -= dt;
    if (G.hitT <= 0) { G.hitT = 0.7; SFX.noise(0.12, 300, 0.3); for (let i = 0; i < 4; i++) S.parts.push({ k: 'spark', x: D.x + Math.random() * 8 - 4, y: D.y - 4, z: 8, vx: Math.random() * 60 - 30, vy: 20, vz: 40, t: 0.3 }); }
    if (!G.cried || S.t - G.cried > 15) { G.cried = S.t; log('Дед: «Они у двери! Ломают! Сними их!»', 'radio'); }
    if (G.door <= 0) { G.end = true; S.player.dead = true; S.heal = S.search = null; closePanel(); setTimeout(() => siegeFail('Дверь выломали, бункер захвачен.'), 900); return; }
  }
  G.t -= dt; const left = siegeLeft();
  if (G.warn) { if (G.t <= 0) { siegeSpawn(G.warn); G.warn = null; G.t = SG_MAX; } return; }
  if (G.wave >= 0 && !left && !G.rest) { // волна отбита
    G.rest = true; G.t = SG_REST;
    if (G.wave === WAVES.length - 1) { G.end = true; S.m.objs.push({ type: 'door', x: D.x, y: D.y, interact: 'bunker' }); log('Все волны отбиты! Вернись в бункер', 'acc'); radioCut(); log('Дед: «Всё… Никого больше. Отбился! Один! Заходи, открываю.»', 'radio'); return; }
  }
  if (G.wave >= 0 && WAVES[G.wave].gift && G.gift !== G.wave && (G.rest || G.t <= 0)) { G.gift = G.wave; const a = G.wave === 3; siegeAmmo(a); log(`В ящик у двери положили патроны${a ? ', аптечку, целый жилет и шлем' : ' и аптечку'}`, 'acc'); }
  if (G.t <= 0 && G.wave < WAVES.length - 1) { const W = G.warn = WAVES[++G.wave]; G.t = SG_WARN; G.rest = false; radioCut(); log(`Дед: «${W.say}»`, 'radio'); SFX.tone(660, 0.18, 0.07, 'square'); }
}
function siegeText() {
  const G = S.siege, W = WAVES[G.wave], left = siegeLeft(), dir = W && Object.keys(W.from).map(k => SIDES[k].t).join(', ');
  if (G.end) return 'База отбита\n• Собери трофеи и войди в бункер';
  return `Не дай выломать дверь бункера: ${Math.max(0, Math.ceil(G.door))}%\n• Волна ${Math.max(1, G.wave + 1)} из ${WAVES.length}: ` + (G.warn ? `идут ${dir}!` : left ? `${dir}, осталось ${left}` : 'передышка, проверь ящик у двери');
}
// стрелки: откуда идёт волна, где дверь; полоса прочности над дверью
function siegeMarks(sx, sy) {
  const G = S.siege, D = S.m.door; if (G.end) { arrowTo(D.x, D.y, sx, sy, '#6fd36f'); return; }
  const W = G.warn || (G.t > SG_MAX - 6 && WAVES[G.wave]); if (W) for (const k in W.from) arrowTo(SIDES[k].mark[0] * T, SIDES[k].mark[1] * T, sx, sy, '#ff5a4a');
  const x = Math.round(D.x - sx) - 12, y = Math.round(D.y - sy) - 32; P(ctx, 'rgba(0,0,0,.6)', x - 1, y - 1, 26, 4); P(ctx, G.door < 35 ? '#ff5a4a' : '#e3b341', x, y, Math.ceil(24 * Math.max(0, G.door) / 100), 2);
  if (dist(S.player, D) > 170) arrowTo(D.x, D.y, sx, sy, '#e3b341');
}

// ---------- Старт и конец ----------
function siegeStart() {
  if (specialOpen() !== 'siege') return;
  const snap = JSON.stringify(SAVE); SAVE.raids++; SAVE.hp = Math.max(1, Math.round(SAVE.hp)); hideScreen(); startScene('raid', { loc: 'siege', snap });
}
const siegeFail = reason => missionFail(S.siege.snap, 'БАЗА ПАЛА', reason, 'Живой… Мы ушли через нижний люк, а потом выкурили их дымом. Они вернутся. Давай ещё раз, сынок.', 'siegego');
function siegeDone() {
  qState('kira').prog = 1; radioQ.length = 0; const report = raidReport(true, 'бункер').replace('ЭВАКУАЦИЯ', 'БАЗА ОТБИТА').replace('· выход: бункер', `· волн отбито: ${WAVES.length}`).replace('</h1>', '</h1><div class="storyend"><b>Осада</b><p>Поговори с Кирой на базе: там награда и следующее задание.</p></div>');
  SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.extract); SAVE.hp = Math.max(1, Math.round(S.player.hp)); bankCash(); arriveBase(); showScreen(report);
}
const siegeHTML = () => `<div class="loc sel story"><b>Осада: двор бункера</b>${dangerHTML(4)}<p>${WAVES.length} волн с разных сторон, ты один. Дед следит по камерам и говорит, откуда идут. Север вверху экрана.</p><p class="dim">Проиграешь, если погибнешь или враги выломают дверь. Патроны и бинты лежат в ящике у двери.</p></div>`;
