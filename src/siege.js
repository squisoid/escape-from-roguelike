// Оборона базы: задание Деда. Двор бункера из пролога, волны врагов с четырёх сторон, герой один, Дед подсказывает по рации, откуда идут.
// Провал — погиб герой или выломали дверь; сохранение возвращается, как было до выхода (S.siege.snap).

// Сразу после спасения Киры: по их следам пришли бандиты
QUESTS.ded.splice(QUESTS.ded.findIndex(q => q.id === 'kira') + 1, 0, { id: 'siege', name: 'Осада', reward: { money: 5000, items: [['medkit', 2], ['a545', 60]] }, goal: { type: 'siege', loc: 'siege' },
  text: 'Беда, Сокол. Вас с Кирой от самого Города вели, по следам и пришли. На камерах фонари, со всех сторон. Кира еле на ногах стоит, так что снаружи ты один. Я сяду за камеры и скажу по рации, откуда лезут. К двери не подпускай: выломают, и всё.',
  give: 'Патроны в ящике у двери. Иди, сынок, я на связи.',
  done: 'Дверь цела! Сам варил, между прочим. Кто вас выследил, уже никому не расскажет, где мы живём. А следы от Города я песком засыплю, хватит с нас гостей.' });
MUSIC.TRACKS.siege = 'm-siege';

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
// at — откуда входят: [x, y, ш, в], полоса клеток у края карты; out — за сколько клеток до края начинают путь; mark — место, куда показывает стрелка и через которое все идут к двери
const SIDES = {
  n: { t: 'с севера', at: [50, 0, 22, 1], out: [0, -10], mark: [61, 4] },
  s: { t: 'с юга', at: [47, 59, 14, 1], out: [0, 6], mark: [54, 40] },
  w: { t: 'с запада', at: [0, 18, 1, 14], out: [-6, 0], mark: [30, 24] },
  e: { t: 'с востока', at: [85, 17, 1, 14], out: [10, 0], mark: [80, 24] },
};
// from: сторона → сколько на средней сложности; say — слова Деда, из них же игрок узнаёт число; gift — после волны Дед подкинет патронов
const SG_NUM = ['', 'один', 'двое', 'трое', 'четверо', 'пятеро', 'шестеро', 'семеро', 'восьмеро', 'девятеро', 'десятеро'], sgNum = n => SG_NUM[n] || 'целая толпа', sgCap = s => s[0].toUpperCase() + s.slice(1);
const WAVES = [
  { from: { s: 4 }, say: f => `С юга идут, по дороге! ${sgCap(sgNum(f.s))}.` },
  { from: { w: 5 }, say: f => `Теперь с запада, через дыру в заборе! ${sgCap(sgNum(f.w))}.`, gift: true },
  { from: { n: 6 }, say: f => `С севера, из леса, ${sgNum(f.n)}! Обходят бункер, смотри по обе стороны!`, gift: true },
  { from: { e: 4, s: 2 }, say: f => `С востока ${sgNum(f.e)}! И с юга ${f.s > 1 ? sgNum(f.s) + ' крадутся' : 'один крадётся'}, не зевай!`, gift: true },
  { from: { w: 4, n: 4 }, say: f => `С запада ${sgNum(f.w)}, с севера ${sgNum(f.n)}! Ко мне, к двери!`, gift: true },
  { from: { s: 4, e: 4, w: 4 }, say: () => 'Последние! С юга, с востока, с запада! Держись, сынок, больше у них никого!' },
];
const SG_ACC = 1.8; // герой один против всех, поэтому в дождь и темноте враги мажут чаще
const SG_WARN = 9, SG_REST = 12, SG_GAP = 2, SG_LAG = 5, SG_MAX = 60; // сколько горят стрелки, передышка между волнами, промежуток между бойцами, на сколько второе направление позже первого, самое долгое ожидание следующей волны
const sgMore = n => typeof moreFoes === 'function' ? moreFoes(n) : n; // число врагов по выбранной сложности
function siegeSetup(snap) {
  S.siege = { snap, wave: -1, t: 9, warn: null, door: 100, foes: [], end: false, hitT: 0 }; S.player.aim = Math.PI / 2; siegeAmmo(0);
  log('Дед: «Вижу тебя на камере. Стой у двери, скажу, откуда полезут. Север у нас за спиной, за бункером.»', 'radio');
}
const siegeLeft = () => S.siege.foes.filter(e => !e.dead).length;
// патроны к оружию героя в ящик у двери
// SG_SPENT — сколько патронов 5.45 уходит до следующего пополнения: [на волны 1–2, на 3-ю, 4-ю, 5-ю, 6-ю]. Замер настоящей игры на средней сложности: 21, 54, 46, 36, 81, 96 по волнам
const SG_SPENT = [75, 46, 36, 81, 96], SG_SPARE = 1.2; // запас сверх расхода
function siegeAmmo(k, armor) { // k — после какой по счёту волны, 0 — перед началом
  const c = S.conts.find(c => c.type === 'crate' && dist(c, S.m.door) < 60); if (!c) return;
  for (const g of new Set(GUN_SLOTS.map(s => SAVE[s]).filter(Boolean).map(w => WEAPONS[w.id].ammo))) {
    const st = ITEMS[g].stack; // редкие калибры лежат пачками меньше, их и кладут меньше
    for (let n = Math.round(SG_SPENT[k] * SG_SPARE * diff().foes * Math.min(st, 60) / 60); n > 0; n -= st) c.items.push({ id: g, n: Math.min(st, n) });
  }
  c.items.push({ id: 'grenade', n: 1 }, { id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }); if (armor) c.items.push({ id: 'vest2', n: 1, dur: ITEMS.vest2.dur }, { id: 'helm1', n: 1, dur: ITEMS.helm1.dur });
  c.searched = false;
}
// фонарь у каждого: есть гнездо — стоит на стволе (вместо ЛЦУ), нет — просто светит
function siegeLamp(e) { const k = Object.keys(ITEMS).find(k => ITEMS[k].fam === 'tlight' && modFits(e.weapon.id, k)); if (k) e.weapon.mods.light = k; else e.lamp = true; }
// вся волна начинает путь за краем карты, как только Дед заговорил: край → место под стрелкой → дверь
function siegeSpawn(W) {
  const m = S.m, G = S.siege, seen = reach(m, m.start.x / T | 0, m.start.y / T | 0); let side = 0;
  for (const k in W.from) {
    const { at: [ax, ay, aw, ah], out: [ox, oy] } = SIDES[k]; let lag = SG_LAG * side++;
    for (let n = W.from[k], i = 0; n > 0 && i < 400; i++) {
      const x = ax + Math.random() * aw | 0, y = ay + Math.random() * ah | 0; if (!seen[y * m.w + x]) continue;
      const e = mkEnemy({ tx: x, ty: y, w: raidGun() }, 'raid'), far = lag * SG_SPD / T; // кто идёт позже, начинает дальше
      Object.assign(e, { side: k, way: 'out', gate: { x: e.x, y: e.y }, x: e.x + (ox + Math.sign(ox) * far) * T, y: e.y + (oy + Math.sign(oy) * far) * T, state: 'search' });
      siegeLamp(e); e.acc *= SG_ACC; e.last = e.gate; e.wait = 0; S.enemies.push(e); G.foes.push(e); lag += SG_GAP; n--;
    }
  }
}
// за краем карты нет ни стен, ни путей: идёт по прямой до своей клетки у края. true — обычный ИИ пока не нужен
const SG_SPD = 46;
function siegeWalk(e, dt) {
  if (e.way !== 'out') return false;
  const dx = e.gate.x - e.x, dy = e.gate.y - e.y, l = Math.hypot(dx, dy), k = Math.min(l, SG_SPD * dt);
  if (l > 1) { e.x += dx / l * k; e.y += dy / l * k; e.aim = Math.atan2(dy, dx); e.moving = true; e.anim += dt * 8; return true; }
  e.way = 'mark'; siegeGo(e); return false;
}
// куда идти: сначала место под стрелкой, потом дверь
function siegeGo(e) {
  const D = S.m.door, dx = (e.home.x + e.home.y) % 5 - 2, [mx, my] = SIDES[e.side].mark;
  Object.assign(e, { state: 'search', last: e.way === 'mark' ? { x: mx * T + 8, y: my * T + 12 } : { x: D.x + dx * 7, y: D.y + 6 }, wait: 0, path: null });
}
function updateSiege(dt) {
  const G = S.siege, D = S.m.door; if (S.player.dead || G.end) return;
  // кто потерял героя, снова идёт к двери; у двери — ломает
  let hit = 0;
  for (const e of G.foes) {
    if (e.dead || e.way === 'out') continue;
    const M = SIDES[e.side].mark; if (e.way === 'mark' && Math.hypot(e.x - M[0] * T - 8, e.y - M[1] * T - 12) < 45) { e.way = 'door'; if (e.state === 'search') siegeGo(e); }
    if (e.state === 'combat') continue;
    if (dist(e, D) < 34) { hit++; e.wait = 0; e.aim = -Math.PI / 2; } else if (e.state === 'idle' || (e.wait < -1 && dist(e, D) > 40)) siegeGo(e);
  }
  if (hit) {
    G.door -= hit * 2.5 * dt; G.hitT -= dt;
    if (G.hitT <= 0) { G.hitT = 0.7; SFX.noise(0.12, 300, 0.3); for (let i = 0; i < 4; i++) S.parts.push({ k: 'spark', x: D.x + Math.random() * 8 - 4, y: D.y - 4, z: 8, vx: Math.random() * 60 - 30, vy: 20, vz: 40, t: 0.3 }); }
    if (!G.cried || S.t - G.cried > 15) { G.cried = S.t; log('Дед: «Они у двери! Ломают! Сними их!»', 'radio'); }
    if (G.door <= 0) { G.end = true; S.player.dead = true; S.heal = S.search = null; closePanel(); setTimeout(() => siegeFail('Дверь выломали, бункер захвачен.'), 900); return; }
  }
  G.t -= dt; const left = siegeLeft();
  if (G.warn) { if (G.t <= 0) { G.warn = null; G.t = SG_MAX; } return; }
  if (G.wave >= 0 && !left && !G.rest) { // волна отбита
    G.rest = true; G.t = SG_REST;
    if (G.wave === WAVES.length - 1) { G.end = true; S.m.objs.push({ type: 'door', x: D.x, y: D.y, interact: 'bunker' }); log('Все волны отбиты! Вернись в бункер', 'acc'); radioCut(); log('Дед: «Всё… Никого больше. Отбился! Один! Заходи, открываю.»', 'radio'); return; }
  }
  if (G.wave >= 0 && WAVES[G.wave].gift && G.gift !== G.wave && (G.rest || G.t <= 0)) { G.gift = G.wave; const a = G.wave === 3; siegeAmmo(G.wave, a); log(`В ящик у двери положили патроны${a ? ', аптечку, целый жилет и шлем' : ' и аптечку'}`, 'acc'); }
  if (G.t <= 0 && G.wave < WAVES.length - 1) {
    (S.st.waves = S.st.waves || []).push(Object.assign({}, S.st.ammo));
    const B = WAVES[++G.wave], from = {}; for (const k in B.from) from[k] = sgMore(B.from[k]); // число — до реплики, чтобы Дед назвал настоящее
    G.warn = { from }; G.t = SG_WARN; G.rest = false; radioCut(); log(`Дед: «${B.say(from)}»`, 'radio'); SFX.tone(660, 0.18, 0.07, 'square'); siegeSpawn(G.warn);
  }
}
function siegeText() {
  const G = S.siege, W = WAVES[G.wave], left = siegeLeft(), dir = W && Object.keys(W.from).map(k => SIDES[k].t).join(', ');
  if (G.end) return 'База отбита\n• Собери трофеи и войди в бункер';
  return `Не дай выломать дверь бункера: ${Math.max(0, Math.ceil(G.door))}%\n• Волна ${Math.max(1, G.wave + 1)} из ${WAVES.length}: ` + (G.warn ? `идут ${dir}!` : left ? `${dir}, осталось ${left}` : 'передышка, проверь ящик у двери');
}
// стрелки: откуда идёт волна, где дверь; полоса прочности над дверью
function siegeMarks(sx, sy) {
  const G = S.siege, D = S.m.door; if (G.end) { arrowTo(D.x, D.y, sx, sy, '#6fd36f'); return; }
  const W = G.warn; if (W) for (const k in W.from) arrowTo(SIDES[k].mark[0] * T, SIDES[k].mark[1] * T, sx, sy, '#ff5a4a');
  const x = Math.round(D.x - sx) - 12, y = Math.round(D.y - sy) - 32; P(ctx, 'rgba(0,0,0,.6)', x - 1, y - 1, 26, 4); P(ctx, G.door < 35 ? '#ff5a4a' : '#e3b341', x, y, Math.ceil(24 * Math.max(0, G.door) / 100), 2);
  if (dist(S.player, D) > 170) arrowTo(D.x, D.y, sx, sy, '#e3b341');
}

// ---------- Старт и конец ----------
function siegeStart() {
  if (!specialOn('siege')) return;
  const snap = JSON.stringify(SAVE); SAVE.raids++; SAVE.hp = Math.max(1, Math.round(SAVE.hp)); hideScreen(); startScene('raid', { loc: 'siege', snap });
}
const siegeFail = reason => missionFail(S.siege.snap, 'БАЗА ПАЛА', reason, 'Живой… Мы ушли через нижний люк, а потом выкурили их дымом. Они вернутся. Давай ещё раз, сынок.', 'siegego');
function siegeDone() {
  qState('ded').prog = 1; radioQ.length = 0; const report = raidReport(true, 'бункер').replace('ЭВАКУАЦИЯ', 'БАЗА ОТБИТА').replace('· выход: бункер', `· волн отбито: ${WAVES.length}`).replace('</h1>', '</h1><div class="storyend"><b>Осада</b><p>Поговори с Дедом на базе: он ждёт с наградой.</p></div>');
  SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.extract); SAVE.hp = Math.max(1, Math.round(S.player.hp)); logRun('win'); bankCash(); arriveBase(); showScreen(report);
}
const siegeHTML = () => `<div class="loc sel story"><b>Осада: двор бункера</b>${dangerHTML(3)}<p>${WAVES.length} волн с разных сторон, ты один. Дед следит по камерам и говорит, откуда идут. Север вверху экрана.</p><p class="dim">Проиграешь, если погибнешь или враги выломают дверь. Патроны и бинты лежат в ящике у двери.</p></div>`;
