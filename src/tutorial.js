'use strict';
// Пролог: порядок событий у места аварии (часовой спиной, засада по пути к Борису, двое на шум) и обучение поверх них.
// Карточка обучения (CARDS) показывает клавиши для того, что нужно сделать прямо сейчас; между ними — короткие советы (TIPS), каждый один раз.
// События идут и без обучения: пропуск убирает только карточки и обязательное ранение.
// Ниже — такие же карточки для первого прихода на базу (BASE_CARDS).

// клавиша действия — из списка управления, чтобы подсказки не разошлись с настройками
const keyOf = what => CONTROLS.flatMap(c => c[1]).find(r => r[1].startsWith(what))[0];
let tutKnown = new Set(), tutSkip = false; // показанные карточки и отказ от обучения: после смерти не повторяем

// ---------- События ----------
const PRO = { guard: [19, 39], barrel: [20, 37], ambush: [14, 25], yard: [[11, 15], [23, 20], [14, 25]] }; // часовой на дороге правее УАЗа; красная бочка рядом с ним: рванёт — убьёт и его; засада; кто стоит во дворе на карте (в прологе вместо них засада и двое бегущих)
const proFoes = m => m.enemies.filter(e => !PRO.yard.some(([x, y]) => e.tx === x && e.ty === y));
function proFoe(tx, ty, o) { const e = mkEnemy({ tx, ty, w: 'pm' }, 'prologue'); Object.assign(e, o); S.enemies.push(e); return e; }
const proBarrel = m => obj(m, 'barrel', ...PRO.barrel, { v: 1 }); // только в прологе: на карте задания «Жетоны» её нет
function proSetup() {
  S.pro = { calm: true, guard: proFoe(...PRO.guard, { hp: 1, max: 1, blind: true, aim: 0 }), // calm — пока бой учебный, шум не поднимает остальных бандитов
    ambush: proFoe(...PRO.ambush, { still: true, aim: Math.PI / 2, sight: 170 }), run: null };
}
// двое бегут на шум сверху: выходят из-за верхнего края карты, поэтому не появляются на глазах при любом размере окна
const PRO_IN = 2; // до этой строки идут прямо вниз: клетки над ней должны быть свободны
function proRunners() {
  const p = S.player, m = S.m, ok = reach(m, p.x / T | 0, (p.y - 2) / T | 0), C = [];
  for (let tx = 1; tx < m.w - 1; tx++) if ([...Array(PRO_IN + 1).keys()].every(ty => ok[ty * m.w + tx])) C.push(tx);
  C.sort((a, b) => Math.abs(a * T + 8 - p.x) - Math.abs(b * T + 8 - p.x)); const a = C[0], b = C.find(x => Math.abs(x - a) >= 3);
  return [a, b].map((tx, i) => proFoe(tx, -1 - i * 2, { hp: 40, max: 40, spd: 1.5, acc: 1.3, dmgMul: 0.45, enter: true })); // второй чуть позади
}
function proEnter(e, dt) { e.y += 69 * dt; e.aim = Math.PI / 2; e.moving = true; e.anim += dt * 8; if (e.y >= PRO_IN * T + 12) e.enter = false; }
// первый выстрел из засады ранит всегда: на этом показываем лечение
function proWound(e) {
  const p = S.player, a = Math.atan2(p.y - e.y, p.x - e.x);
  damage(p, 1, { vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, team: 1, src: e, gun: 'pm' });
  p.hp = Math.min(p.hp, p.max * 0.65); if (!p.bleed) { p.bleed = true; log(`Кровотечение! [${keyOf('лечиться')}] — бинт`, 'red'); }
  S.pro.wound = true; Object.assign(e, { sure: false, acc: 2.4, dmgMul: 0.25 }); // дальше мажет: дать время перевязаться
}
function updatePro(dt) {
  const P0 = S.pro, p = S.player, e = P0 && P0.ambush; if (!P0 || p.dead) return;
  if (!e.dead) {
    if (e.state === 'idle' && dist(e, p) < 150 && los(S.m, e.x, e.y - 2, p.x, p.y - 2)) { e.state = 'combat'; e.react = 0.35; e.last = { x: p.x, y: p.y }; } // с какой стороны ни подойди
    if (e.sure) {
      if (P0.hitT == null && e.shotT > S.t) P0.hitT = dist(e, p) / 430;
      else if (P0.hitT != null && (P0.hitT -= dt) <= 0) proWound(e);
      if (e.hp < e.max && (P0.sureT = (P0.sureT || 0) + dt) > 3) e.sure = false; // выстрелить так и не смог
    }
  }
  if (P0.wound && !S.st.heals && !tutSkip) p.hp = Math.max(p.hp, 30); // пока учимся лечиться, не умираем
  if (!P0.run && hasItem('kedr') && !S.ui) P0.run = proRunners();
  if (P0.run && P0.calm) {
    for (const r of P0.run) if (!r.dead && r.state !== 'combat') { r.state = 'search'; r.last = { x: p.x, y: p.y }; }
    if (P0.run.every(r => r.dead)) P0.calm = false;
  }
}

// ---------- Обучение ----------
const uazCont = () => S.conts.find(c => c.type === 'uaz');
const lowMag = () => { const w = S.player.weapon; return w && S.player.reload <= 0 && w.mag <= magOf(w) / 4 && invCount(SAVE.backpack, ammoOf(w)) > 0; };
const reloadRow = () => [keyOf('перезарядить'), 'магазин почти пуст, перезаряди'];
// when — пора показать, done — получилось; goal — задача вместо обычной (стрелки тогда нет)
const CARDS = [
  { id: 'heal', goal: 'Тебя ранили! Перевяжись', when: () => S.pro.wound, done: () => S.st.heals > 0 && !S.player.bleed || !['bandage', 'medkit'].some(k => invCount(SAVE.backpack, k)), keys: () => [[keyOf('лечиться'), 'перевязаться'], [keyOf('аптечка'), 'аптечка: для тяжёлых ран']],
    note: 'Отойди за контейнер: пока лечишься, стрелять нельзя. Здоровье — красная полоска слева ' + (TOUCH ? 'вверху' : 'внизу') },
  { id: 'move', goal: 'Осмотрись: пройдись вокруг', when: () => S.objIdx === 0, done: t => t.walk > 70, keys: () => [[keyOf('идти'), 'идти'], [keyOf('бежать'), TOUCH ? 'уведи палец за круг, чтобы бежать' : 'держи на ходу, чтобы бежать']], note: TOUCH ? 'Коснись левой половины экрана и веди палец' : 'W — вверх, S — вниз, A — влево, D — вправо' },
  { id: 'search', when: () => S.objIdx === 0, done: () => S.objIdx > 0, start: () => { radioCut(); $('rpop').classList.add('off'); }, // клавиша обыска ещё и закрывает рацию: первое нажатие должно открыть машину
    keys: () => !S.ui ? [[keyOf('обыскать'), 'обыскать: подойди вплотную']] : uazCont().items.length ? [[TOUCH ? 'Взять\u00a0всё' : keyOf('обыскать'), 'забрать всё']] : [[TOUCH ? 'Закрыть' : keyOf('обыскать'), TOUCH ? 'кнопка справа вверху' : 'закрыть']], note: 'К цели ведёт жёлтая стрелка' },
  { id: 'shoot', when: () => S.objIdx === 1, done: () => S.pro.guard.dead, keys: () => [lowMag() ? reloadRow() : TOUCH ? [keyOf('целиться'), 'веди палец в сторону бандита'] : ['Мышь', 'наведи прицел на бандита'], ...(TOUCH ? [[keyOf('стрелять'), 'выстрелить']] : [['ПКМ', 'держи правую кнопку: прицелиться'], ['ЛКМ', 'левая кнопка: выстрелить']])], note: 'Он стоит спиной и не слышит. Стреляй в него или в красную бочку рядом: она взорвётся. Близко к ней не подходи' },
  { id: 'gun', when: () => S.pro.run && S.pro.calm, done: () => SAVE.hand === 'weapon' && S.tut.burst > 0.5, keys: () => SAVE.hand !== 'weapon' ? [[keyOf('основное оружие'), 'взять «Кедр» в руки'], [keyOf('пистолет'), 'вернуться к пистолету']] : [lowMag() ? reloadRow() : [TOUCH ? keyOf('стрелять') : 'ЛКМ', 'держи: бьёт очередью']], note: 'На тебя бегут двое. Стреляй из-за угла контейнера' },
];
const CARD_N = ['move', 'search', 'shoot', 'heal', 'gun']; // порядок для счётчика
const foeNear = () => S.enemies.some(e => !e.dead && e.state === 'combat' && dist(e, S.player) < 300 && seen(e));
// советы по случаю, первые важнее; t — сколько секунд висит, если совет не выполнили
const TIPS = [
  { id: 'heal', t: 12, when: () => (S.player.bleed || S.player.hp < S.player.max * 0.5) && !S.heal && ['bandage', 'medkit'].some(k => invCount(SAVE.backpack, k)), keys: () => [[keyOf('лечиться'), S.player.bleed ? 'остановить кровь' : 'подлечиться']], note: 'Сначала спрячься: пока лечишься, стрелять нельзя' },
  { id: 'reload', t: 10, when: lowMag, keys: () => [[keyOf('перезарядить'), 'перезарядить']], note: (TOUCH ? 'На ней же видно' : 'Справа внизу') + ': сколько патронов в магазине и сколько в запасе' },
  { id: 'cover', t: 9, when: foeNear, keep: true, text: 'Прячься за стенами и контейнерами: пули их не пробивают. Выглянул, выстрелил, спрятался.' },
  { id: 'nade', t: 10, when: () => invCount(SAVE.backpack, 'grenade') > 0, keys: () => [[keyOf('бросить гранату'), TOUCH ? 'потяни в сторону врага и отпусти' : 'бросить гранату туда, где прицел']], note: 'Взрыв через 2 секунды, задевает и тебя' },
  { id: 'bag', t: 12, when: () => S.objIdx > 3 && !foeNear(), keys: () => [[keyOf('рюкзак'), 'рюкзак и снаряжение'], [keyOf('настройки'), TOUCH ? 'управление и сложность' : 'все клавиши и сложность']] },
];

// fresh — новая игра, иначе повтор после смерти
function tutBegin(fresh) {
  if (fresh) { tutKnown = new Set(); tutSkip = false; }
  S.tut = { cur: null, tip: null, walk: 0, burst: 0, x: S.player.x, y: S.player.y, seen: new Set(), okT: 0 };
  S.pro.ambush.sure = !tutSkip && !tutKnown.has('heal');
  if (tutSkip || tutKnown.has('move')) log(OBJECTIVES[0].radio, 'radio');
  else log('Дед: «Сокол, приём! Живой? Проверь, целы ли ноги, и осмотри машину.»', 'radio');
  tutPick();
}
const tutOn = () => !!(S.tut && S.tut.cur && !tutSkip);
function tutPick() {
  const t = S.tut, c = tutSkip ? null : CARDS.find(c => !tutKnown.has(c.id) && c.when() && !c.done(t)) || null;
  if (c !== t.cur) { t.cur = c; if (c) { t.tip = null; if (c.start) c.start(); } }
}
function tutStop() {
  if (S.kind === 'base') { baseTutStop(); return; }
  if (!tutOn() || S.player.dead) return;
  tutSkip = true; S.tut.cur = S.tut.tip = null; S.pro.ambush.sure = false; SFX.click();
  if (S.objIdx === 0) { radioCut(); log(OBJECTIVES[0].radio, 'radio'); }
}
function updateTut(dt) {
  const t = S.tut, p = S.player; if (!t || tutSkip || p.dead) return;
  t.walk += Math.hypot(p.x - t.x, p.y - t.y); t.x = p.x; t.y = p.y;
  if (SAVE.hand === 'weapon' && mouse.down && !S.ui && p.reload <= 0 && p.weapon.mag) t.burst += dt;
  if (t.okT > 0) { t.okT -= dt; if (t.okT > 0 && !(S.pro.wound && t.cur.id !== 'heal' && !tutKnown.has('heal'))) return; t.okT = 0; tutPick(); return; }
  if (t.cur && t.cur.done(t)) { tutKnown.add(t.cur.id); t.okT = 0.9; SFX.tone(880, 0.12, 0.05, 'triangle', 1320); return; }
  tutPick(); if (t.cur) return;
  const c = t.tip;
  if (S.ui) { if (S.ui.kind === 'inv') { t.seen.add('bag'); if (c && c.id === 'bag') t.tip = null; } return; } // окно закрывает карточку: время совета не идёт
  if (c) { t.tipT -= dt; if (t.tipT <= 0 || (!c.keep && !c.when())) t.tip = null; else return; }
  const n = TIPS.find(x => !t.seen.has(x.id) && x.when()); if (n) { t.seen.add(n.id); t.tip = n; t.tipT = n.t; }
}
// ---------- Обучение на базе ----------
// По одной карточке на станцию: сначала привести к ней, потом, пока окно открыто, объяснить, что тут делают; закрыл окно — следующая.
// Помнит SAVE.btut: { id карточки или совета: 1, off: 1 — пропущено }. Кто уже ходил в рейды до появления обучения, его не видит.
const baseTut = () => SAVE.btut || (SAVE.btut = SAVE.raids ? { off: 1 } : {});
const benchHow = () => 'Крафт: выбери рецепт и нажми «Создать». Детали берутся из схрона и рюкзака, готовое ложится в схрон. На вкладке «Ремонт» чинится броня.';
// st — станция (STATIONS в base.js), go — как подойти, how — что в окне; done — если закрыть окно мало, нужно дело
const BASE_CARDS = [
  { id: 'gen', st: 'generator', goal: 'Запусти генератор', go: 'подойти и открыть генератор', how: () => canBuild('generator') ? 'Канистра и провода у тебя есть. Нажми «Построить» или клавишу E.' : 'Нужны канистра и 2 провода: купи у Барахольщика по рации.', done: () => SAVE.modules.generator > 0 },
  { id: 'ded', st: 'ded', goal: 'Поговори с Дедом', go: 'поговорить: Дед сидит за столом в зале', done: () => { const s = qState('ded'); return !!s.done.light && (s.active || questDoneN('ded') > 1); },
    how: () => questReady('ded') ? 'Дед даёт задания и платит за них. Дело сделано: нажми «Получить награду».' : 'Теперь возьми следующее задание. Знак «!» над Дедом: есть новое задание или награда.' },
  { id: 'bench', st: 'workbench', goal: 'Осмотри верстак', go: 'открыть верстак: он в мастерской',
    how: () => SAVE.modules.workbench ? benchHow() : 'На верстаке делают патроны и снаряжение, чинят броню. Сначала его надо собрать: детали ищи в рейдах или покупай по рации.' },
  { id: 'radio', st: 'trader', goal: 'Свяжись с Барахольщиком', go: 'включить рацию: она в комнате связи', how: () => 'Барахольщик покупает и продаёт. Клик по товару или своей вещи кладёт её на стол, сделка — по кнопке под столом. Ещё он даёт свои задания.' },
  { id: 'stash', st: 'stash', goal: 'Загляни в схрон', go: 'открыть схрон', how: () => 'Тут лежат твои вещи, сюда приходят покупки и награды. Клик — переложить. Погибнешь в рейде — рюкзак пропадёт, а схрон останется.' },
];
// советы после карточек, каждый один раз; t — сколько секунд висит
const BASE_TIPS = [
  { id: 'craft', t: 25, when: () => SAVE.modules.workbench > 0 && stationOf(S.ui) === 'workbench', text: benchHow },
  { id: 'raid', t: 14, when: () => !SAVE.raids && !S.ui, keys: () => [[keyOf('обыскать'), 'выйти в рейд: гермодверь наверху, в шлюзе']], note: 'Перед выходом возьми из схрона патроны и бинты' },
];
let baseOpen = null, baseOk = null, baseTip = null; // карточка, чьё окно открыто; { c, t } — «Получилось»; { c, t } — совет. Не в S: после постройки сцена базы создаётся заново
const baseCard = () => S.kind === 'base' && SAVE.prologue && !baseTut().off && !baseOk && BASE_CARDS.find(c => !baseTut()[c.id]) || null;
function updateBaseTut(dt) {
  const B = baseTut(), at = stationOf(S.ui); if (B.off) return;
  if (baseOk) { if ((baseOk.t -= dt) <= 0) baseOk = null; return; }
  const c = baseCard();
  if (c) {
    if (at === c.st) baseOpen = c;
    if (c.done ? c.done() : baseOpen === c && at !== c.st) {
      B[c.id] = 1; if (c.id === 'bench' && SAVE.modules.workbench) B.craft = 1;
      writeSave(); baseOpen = null; baseOk = { c, t: 0.9 }; SFX.tone(880, 0.12, 0.05, 'triangle', 1320);
    }
    return;
  }
  if (baseTip) { if ((baseTip.t -= dt) <= 0 || !baseTip.c.when()) baseTip = null; return; }
  const n = BASE_TIPS.find(x => !B[x.id] && x.when()); if (n) { B[n.id] = 1; writeSave(); baseTip = { c: n, t: n.t }; }
}
function baseTutStop() { if (!baseCard() && !baseOk) return; baseTut().off = 1; baseOk = baseOpen = null; writeSave(); SFX.click(); }
// что показать: { c: { keys, text, note }, n — номер карточки, ok }
function baseView() {
  const c = baseOk ? baseOk.c : baseCard(), n = BASE_CARDS.indexOf(c) + 1, at = stationOf(S.ui);
  if (!c) return baseTip && { c: baseTip.c };
  return { n, of: BASE_CARDS.length, ok: !!baseOk, c: at === c.st ? { text: c.how, keys: () => c.done ? [] : [[TOUCH ? 'Закрыть' : 'Esc', 'закрыть окно и идти дальше']] }
    : S.ui ? { keys: () => [[TOUCH ? 'Закрыть' : 'Esc', 'закрыть окно']], text: 'Дальше: ' + c.goal[0].toLowerCase() + c.goal.slice(1) }
    : { keys: () => [[keyOf('обыскать'), c.go]], note: 'Или нажми кнопку станции справа, она мигает' } };
}
// задача и стрелка вместо обычных: на базе — к станции, в прологе — goal карточки без стрелки
const tutGoal = () => { const c = baseCard() || tutOn() && S.tut.cur; return c && c.goal || null; };
const baseSpot = c => S.m.objs.find(o => o.id === c.st || o.interact === c.st);

// карточка вверху по центру; когда открыто окно — внизу, поверх него
function drawTut() {
  const t = S.tut, el = $('tut'), pro = t && !S.player.dead && !tutSkip && (t.cur || (S.ui ? null : t.tip)); let h = '';
  const v = S.kind === 'base' ? baseView() : pro && { c: pro, n: tutOn() ? CARD_N.indexOf(pro.id) + 1 : 0, of: CARD_N.length, ok: tutOn() && t.okT > 0 };
  if (v) {
    const c = v.c, rows = c.keys ? c.keys() : [], text = typeof c.text === 'function' ? c.text() : c.text;
    h = `<header>${v.n ? `<b>ОБУЧЕНИЕ ${v.n}/${v.of}</b><button data-skip>Пропустить [Backspace]</button>` : '<b>СОВЕТ</b>'}</header>`
      + (v.ok ? '<p class="tok">✓ Получилось</p>' : (text ? `<p>${text}</p>` : '') + rows.map(([k, d]) => `<div class="tk"><span>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}</span><p>${d}</p></div>`).join('') + (c.note && !S.ui ? `<small>${c.note}</small>` : ''));
  }
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = forTouch(h); el.classList.toggle('hidden', !h); }
}
