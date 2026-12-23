'use strict';
// Обучение в прологе: пока бандиты далеко, по одному действию за раз, следующий шаг — когда получился предыдущий.
// После обучения те же карточки дают короткие советы по случаю (TIPS), каждый один раз за пролог.

// клавиша действия — из списка управления, чтобы подсказки не разошлись с настройками
const keyOf = what => CONTROLS.flatMap(c => c[1]).find(r => r[1].startsWith(what))[0];
const TUT_HP = 80, TUT_MAG = 3; // с чем герой приходит в себя: есть что перевязать и что дозарядить
let tutKnown = new Set(), tutSkip = false; // пройденные шаги и отказ от обучения: после смерти не повторяем

const uazCont = () => S.conts.find(c => c.type === 'uaz');
const tutFoe = () => S.tut.foe;
// goal — строка задачи, keys — [клавиши, что делают], note — мелкая строка, start — при начале шага, pos — куда ведёт стрелка
const TUT = [
  { id: 'move', goal: 'Осмотрись: пройдись вокруг', keys: () => [[keyOf('идти'), 'идти']], note: 'W — вверх, S — вниз, A — влево, D — вправо', done: t => t.walk > 70 },
  { id: 'run', goal: 'Попробуй пробежаться', keys: () => [[keyOf('бежать'), 'держи на ходу, чтобы бежать']], note: 'Бег тратит выносливость: это нижняя полоска слева внизу', done: t => t.run > 0.7 },
  { id: 'search', every: true, goal: 'Обыщи разбитый УАЗ', keys: () => uazCont().searched ? [[keyOf('обыскать'), 'забрать всё, что внутри']] : [[keyOf('обыскать'), 'обыскать: подойди к машине вплотную']],
    note: 'К цели всегда ведёт жёлтая стрелка', pos: () => S.m.uaz, start: () => { radioCut(); $('rpop').classList.add('off'); }, // клавиша обыска ещё и закрывает рацию: первое нажатие должно открыть машину
    done: () => uazCont().searched && !uazCont().items.some(i => i.id === 'a9' || i.id === 'bandage') },
  { id: 'heal', goal: 'Перевяжи рану', keys: () => [[keyOf('лечиться'), 'лечиться'], [keyOf('аптечка'), 'аптечка: для тяжёлых ран']], note: 'Здоровье — красная полоска слева внизу. Если пошла кровь, тоже перевяжись',
    start: () => closePanel(), done: () => S.st.heals > 0 || S.player.hp >= S.player.max || !invCount(SAVE.backpack, 'bandage') && !invCount(SAVE.backpack, 'medkit') },
  { id: 'reload', goal: 'Перезаряди пистолет', keys: () => [[keyOf('перезарядить'), 'перезарядить']], note: 'Справа внизу: сколько патронов в магазине и сколько в запасе', start: () => closePanel(),
    done: () => { const w = S.player.weapon; return !w || w.mag >= magOf(w) || !ammoTypes(w).some(k => invCount(SAVE.backpack, k)); } },
  { id: 'shoot', goal: 'Подстрели бандита', pos: () => tutFoe(), done: () => tutFoe().dead,
    keys: () => { const w = S.player.weapon; return w && !w.mag ? [[keyOf('перезарядить'), 'магазин пуст, перезаряди']] : [['Мышь', 'наведи прицел на бандита'], ['ПКМ', 'держи правую кнопку: точнее'], ['ЛКМ', 'левая кнопка: стрелять']]; },
    note: 'Попадание в голову бьёт вдвое сильнее', start: () => { S.tut.foe = tutScout(); log('Дед: «Сокол, к машине кто-то идёт. Он один. Подпусти поближе и стреляй.»', 'radio'); } },
];
const foeNear = () => S.enemies.some(e => !e.dead && e.state === 'combat' && dist(e, S.player) < 300 && seen(e));
// советы по случаю, первые важнее; t — сколько секунд висит, если совет не выполнили
const TIPS = [
  { id: 'heal', t: 12, when: () => (S.player.bleed || S.player.hp < S.player.max * 0.5) && !S.heal && ['bandage', 'medkit'].some(k => invCount(SAVE.backpack, k)), keys: () => [[keyOf('лечиться'), S.player.bleed ? 'остановить кровь' : 'подлечиться']], note: 'Сначала спрячься: пока лечишься, стрелять нельзя' },
  { id: 'gun', t: 20, when: () => SAVE.weapon && SAVE.hand !== 'weapon', keys: () => [[keyOf('основное оружие'), 'взять автомат в руки'], [keyOf('пистолет'), 'вернуться к пистолету']] },
  { id: 'reload', t: 8, when: () => { const w = S.player.weapon; return w && S.player.reload <= 0 && w.mag <= magOf(w) / 4 && invCount(SAVE.backpack, ammoOf(w)); }, keys: () => [[keyOf('перезарядить'), 'перезарядить']], note: 'Лучше за укрытием, до того как магазин опустеет' },
  { id: 'cover', t: 9, when: foeNear, keep: true, text: 'Прячься за стенами и контейнерами: пули их не пробивают. Выглянул, выстрелил, спрятался.' },
  { id: 'nade', t: 10, when: () => invCount(SAVE.backpack, 'grenade') > 0, keys: () => [[keyOf('бросить гранату'), 'бросить гранату туда, где прицел']], note: 'Взрыв через 2 секунды, задевает и тебя' },
  { id: 'bag', t: 12, when: () => SAVE.weapon && !foeNear(), keys: () => [[keyOf('рюкзак'), 'рюкзак и снаряжение'], [keyOf('настройки'), 'все клавиши и сложность']] },
];

// бандит для первого боя: выходит из-за края экрана, видит недалеко, стреляет плохо и слабо
function tutScout() {
  const p = S.player, m = S.m, far = VW / 2 * 1.25 + 16, ok = reach(m, p.x / T | 0, (p.y - 2) / T | 0); let best = null;
  for (let ty = 37; ty < 44; ty++) for (let tx = 1; tx < 60; tx++) { // дорога и обочина у места аварии
    const d = Math.abs(tx * T + 8 - p.x); if (d < far || !ok[ty * m.w + tx]) continue;
    const k = d + Math.abs(ty - 39) * 8; if (!best || k < best.k) best = { tx, ty, k };
  }
  const e = mkEnemy({ tx: best ? best.tx : 40, ty: best ? best.ty : 39, w: 'pm' }, 'prologue');
  Object.assign(e, { hp: 40, max: 40, spd: 1.5, sight: 130, acc: 2.2, dmgMul: 0.3, pathN: 6000 }); S.enemies.push(e); return e;
}

// fresh — новая игра, иначе повтор после смерти
function tutBegin(fresh) {
  if (fresh) { tutKnown = new Set(); tutSkip = false; }
  const T0 = S.tut = { on: false, walk: 0, run: 0, seen: new Set(), okT: 0 };
  T0.steps = tutSkip || tutKnown.has('shoot') ? [] : TUT.filter(s => s.every || !tutKnown.has(s.id));
  if (!T0.steps.length) { log(OBJECTIVES[0].radio, 'radio'); return; }
  T0.on = true; T0.x = S.player.x; T0.y = S.player.y;
  if (T0.steps.some(s => s.id === 'heal')) S.player.hp = Math.min(S.player.hp, TUT_HP);
  if (T0.steps.some(s => s.id === 'reload') && SAVE.pistol) SAVE.pistol.mag = Math.min(SAVE.pistol.mag, TUT_MAG);
  if (T0.steps[0].id === 'move') log('Дед: «Сокол, приём! Живой? Бандиты далеко, время есть. Проверь, целы ли ноги.»', 'radio');
  tutNext();
}
const tutOn = () => !!(S.tut && S.tut.on);
function tutNext() { const s = S.tut.cur = S.tut.steps.shift(); if (!s) { S.tut.on = false; return; } if (s.start) s.start(); }
// пропуск: герой цел и заряжен, как если бы обучения не было
function tutStop() {
  if (!tutOn() || S.player.dead) return;
  const T0 = S.tut; tutSkip = true; T0.on = false; T0.cur = null; T0.okT = 0;
  if (!S.st.heals && !T0.foe) S.player.hp = S.player.max;
  if (SAVE.pistol && !T0.foe) SAVE.pistol.mag = Math.max(SAVE.pistol.mag, magOf(SAVE.pistol));
  radioCut(); if (!OBJECTIVES[0].done()) log(OBJECTIVES[0].radio, 'radio'); SFX.click();
}
function updateTut(dt) {
  const T0 = S.tut, p = S.player; if (!T0 || p.dead) return;
  if (T0.okT > 0) { T0.okT -= dt; if (T0.okT <= 0 && T0.on) tutNext(); return; }
  if (T0.on) {
    T0.walk += Math.hypot(p.x - T0.x, p.y - T0.y); T0.x = p.x; T0.y = p.y; if (p.sprint) T0.run += dt;
    const e = T0.foe; if (e && !e.dead && e.state !== 'combat') { e.state = 'search'; e.last = { x: p.x, y: p.y }; } // идёт к герою, где бы тот ни был
    if (T0.cur.done(T0)) { tutKnown.add(T0.cur.id); T0.okT = 0.9; SFX.tone(880, 0.12, 0.05, 'triangle', 1320); }
    return;
  }
  if (tutSkip) return;
  const c = T0.tip;
  if (S.ui) { if (S.ui.kind === 'inv') { T0.seen.add('bag'); if (c && c.id === 'bag') T0.tip = null; } return; } // окно закрывает карточку: время совета не идёт
  if (c) { T0.tipT -= dt; if (T0.tipT <= 0 || (!c.keep && !c.when())) T0.tip = null; else return; }
  const n = TIPS.find(t => !T0.seen.has(t.id) && t.when()); if (n) { T0.seen.add(n.id); T0.tip = n; T0.tipT = n.t; }
}
// карточка вверху по центру
function drawTut() {
  const T0 = S.tut, el = $('tut'), c = T0 && !S.player.dead && (T0.on ? T0.cur : !tutSkip && T0.tip); let h = '';
  if (c) {
    const ok = T0.on && T0.okT > 0, rows = c.keys ? c.keys() : [];
    h = `<header>${T0.on ? `<b>ОБУЧЕНИЕ ${TUT.indexOf(c) + 1}/${TUT.length}</b><button data-skip>Пропустить [Backspace]</button>` : '<b>СОВЕТ</b>'}</header>`
      + (ok ? '<p class="tok">✓ Получилось</p>' : rows.map(([k, d]) => `<div class="tk"><span>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}</span><p>${d}</p></div>`).join('') + (c.text ? `<p>${c.text}</p>` : '') + (c.note ? `<small>${c.note}</small>` : ''));
  }
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; el.classList.toggle('hidden', !h); }
}
