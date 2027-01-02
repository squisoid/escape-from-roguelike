// Достижения, как в Steam. Общие на все сейвы: хранятся отдельно от них, в localStorage 'efr_ach'. Смотреть — полка трофеев на базе (openTrophies).
// Новое достижение — строка в ACH: id (он же API Name в Steam, после выхода не менять), t — раздел, n и d — название и условие, art — картинка (achArt).
//   Как открывается: of — [сколько есть, сколько надо], сверяется раз в секунду; без of — только вызовом achGot(id) из игры. hide — скрытое, условие видно после открытия.
// Счётчики, которых нет в сейве, копит achAdd(имя), читает achSt(имя).
// Steam: оболочка игры (Electron и подобные) до загрузки скриптов задаёт window.steamAch = id => …активировать. Тогда открытые достижения уходят туда,
//   всплывашку показывает сам Steam, а наша молчит. Полученные раньше отправляются при запуске.
// В повторе из альбома (REPLAY) ничего не открывается; в тестовой игре (TEST) и с ?test= открывается понарошку и не записывается.

const achDone = id => { const g = Object.keys(QUESTS).find(k => QUESTS[k].some(q => q.id === id)); return [qState(g).done[id] ? 1 : 0, 1]; };
const achKeys = o => Object.keys(o || {}).length;
const ACH_T = { story: 'Сюжет', fight: 'Бой', raid: 'Рейды', base: 'База', hide: 'Скрытые' };
const ACH = [
  { id: 'HOME', t: 'story', n: 'Ты дома', d: 'Доберись до бункера', art: 's:2', of: () => [SAVE.prologue ? 1 : 0, 1] },
  { id: 'LIGHT', t: 'story', n: 'Да будет свет', d: 'Запусти генератор', art: 's:light', of: () => [Math.min(1, SAVE.modules.generator), 1] },
  { id: 'PURGE', t: 'story', n: 'Ангел-хранитель', d: 'Прикрой Деда в Промзоне', art: 'a:8', of: () => achDone('purge') },
  { id: 'TRAIN', t: 'story', n: 'Конечная', d: 'Взорви бронепоезд', art: 'a:2', of: () => achDone('tracks') },
  { id: 'SIEGE', t: 'story', n: 'Мой дом — моя крепость', d: 'Отбей осаду бункера', art: 'a:1', of: () => achDone('siege') },
  { id: 'CAPTIVE', t: 'story', n: 'Без конвоя', d: 'Сбеги из плена', art: 'a:3', of: () => achDone('captive') },
  { id: 'CHASE', t: 'story', n: 'Не догонят', d: 'Вывези Шмеля и уйди от погони', art: 'a:4', of: () => achDone('shmel') },
  { id: 'HELI', t: 'story', n: 'Нелётная погода', d: 'Сбей вертолёт и принеси Деду кейс', art: 'a:5', of: () => achDone('falcon') },
  { id: 'GROM', t: 'story', n: 'После грома', d: 'Рассчитайся с предателем', art: 'a:6', of: () => achDone('grom') },
  { id: 'FINAL', t: 'story', n: 'К своим', d: 'Прорвись через мост и пройди игру', art: 'a:7', of: () => [SAVE.finished ? 1 : 0, 1] },
  { id: 'QUESTS', t: 'story', n: 'Никому не должен', d: 'Сдай все задания Деда, Киры и Барахольщика', art: 'medal', of: () => [Object.keys(QUESTS).reduce((s, g) => s + questDoneN(g), 0), Object.values(QUESTS).flat().length] },

  { id: 'KILL_100', t: 'fight', n: 'Сотня', d: 'Убей 100 врагов', art: 'g:ak74', of: () => [SAVE.kills, 100] },
  { id: 'KILL_500', t: 'fight', n: 'Гроза Северогорска', d: 'Убей 500 врагов', art: 'g:pkm', of: () => [SAVE.kills, 500] },
  { id: 'KILL_1000', t: 'fight', n: 'Тысяча и один патрон', d: 'Убей 1000 врагов', art: 'g:rpk', of: () => [SAVE.kills, 1000] },
  { id: 'HEADS_50', t: 'fight', n: 'Точно в лоб', d: 'Попади в голову 50 раз', art: 'helm1', of: () => [achSt('heads'), 50] },
  { id: 'HEADS_300', t: 'fight', n: 'Шлем не поможет', d: 'Попади в голову 300 раз', art: 'helm4', of: () => [achSt('heads'), 300] },
  { id: 'FAR', t: 'fight', n: 'С трёхсот шагов', d: 'Убей врага пулей почти с края видимости', art: 'g:svd' },
  { id: 'TRIPLE', t: 'fight', n: 'Трое одним махом', d: 'Убей троих одним взрывом', art: 'grenade' },
  { id: 'BARREL', t: 'fight', n: 'Огнеопасно', d: 'Убей 10 врагов взрывом красной бочки', art: 'o:barrel1', of: () => [achSt('barrel'), 10] },
  { id: 'GUNS', t: 'fight', n: 'Оружейная комната', d: 'Убей врагов из 12 разных стволов', art: 'g:deagle', of: () => [Object.keys(achData().st).filter(k => k.startsWith('gun_')).length, 12] },
  { id: 'PMC', t: 'fight', n: 'Бывшие коллеги', d: 'Убей бойца ЧВК в рейде', art: 'vest3' },
  { id: 'BOSS_1', t: 'fight', n: 'Первый трофей', d: 'Убей главаря любой локации', art: 'o:b_tr_zone', of: () => [achKeys(SAVE.wanted), 1] },
  { id: 'BOSS_ALL', t: 'fight', n: 'Полная полка', d: 'Убей всех главарей', art: 'o:b_tr_military', of: () => [achKeys(SAVE.wanted), Object.keys(BOSSES).length] },

  { id: 'EXIT_1', t: 'raid', n: 'Туда и обратно', d: 'Вернись живым из рейда', art: 'pack1', of: () => [SAVE.extracts, 1] },
  { id: 'EXIT_25', t: 'raid', n: 'Постоянный маршрут', d: 'Вернись живым из 25 рейдов', art: 'pack2', of: () => [SAVE.extracts, 25] },
  { id: 'EXIT_100', t: 'raid', n: 'Знаю все тропы', d: 'Вернись живым из 100 рейдов', art: 'pack3', of: () => [SAVE.extracts, 100] },
  { id: 'MAP', t: 'raid', n: 'Вся округа', d: 'Вернись живым с каждой локации', art: 'm', of: () => [Object.keys(LOCATIONS).filter(k => achSt('exit_' + k)).length, Object.keys(LOCATIONS).length] },
  { id: 'RICH', t: 'raid', n: 'Удачный день', d: 'Вынеси из рейда прибыль в 30 000 ₽', art: 'chain' },
  { id: 'CLEAN', t: 'raid', n: 'Ни царапины', d: 'Убей пятерых и выйди из рейда, не получив ни одной пули', art: 'vest2' },
  { id: 'GHOST', t: 'raid', n: 'Меня тут не было', d: 'Обыщи 8 мест и выйди, никого не убив', art: 'o:safe' },
  { id: 'LAST_HP', t: 'raid', n: 'На честном слове', d: 'Выйди из рейда, когда здоровья осталось не больше 10', art: 'bandage' },
  { id: 'LAST_SEC', t: 'raid', n: 'Последний автобус', d: 'Выйди из рейда за 30 секунд до конца времени', art: 'watch' },

  { id: 'BASE_MAX', t: 'base', n: 'Евроремонт', d: 'Построй и улучши на базе всё', art: 'o:generator2', of: () => [Object.keys(MODULES).reduce((s, k) => s + SAVE.modules[k], 0), Object.values(MODULES).reduce((s, M) => s + M.max, 0)] },
  { id: 'FOLK', t: 'base', n: 'Коммуналка', d: 'Посели в убежище всех соседей', art: 'p:luba', of: () => [folkIds().length, Object.keys(FOLK).length] },
  { id: 'CRAFT', t: 'base', n: 'Очумелые ручки', d: 'Сделай своими руками 30 вещей', art: 'repkit', of: () => [achSt('craft'), 30] },
  { id: 'PLANS', t: 'base', n: 'Инженер', d: 'Изучи все чертежи', art: 'bp_reddot', of: () => [achKeys(SAVE.bp), BLUEPRINTS.length] },
  { id: 'LEVEL_10', t: 'base', n: 'Бывалый', d: 'Дойди до 10 уровня', art: 'cigs', of: () => [charLvl(), 10] },
  { id: 'PERKS', t: 'base', n: 'Мастер на все руки', d: 'Открой все перки', art: 'o:b_guitar', of: () => [achKeys(SAVE.perks), Object.keys(PERKS).length] },
  { id: 'SKILL_10', t: 'base', n: 'Предел возможного', d: 'Прокачай любой навык до 10', art: 'o:b_bag', of: () => [Math.max(...Object.keys(SKILLS).map(lvl)), 10] },
  { id: 'MONEY', t: 'base', n: 'Подпольный миллионер', d: 'Накопи на счету 1 000 000 ₽', art: 'cash', of: () => [SAVE.money || 0, 1e6] },
  { id: 'CLOTHES', t: 'base', n: 'По одёжке встречают', d: 'Собери в гардеробе все вещи', art: 'o:b_wardrobe', of: () => { const L = CLOTH_CATS.flatMap(c => Object.keys(WARDROBE[c].L).map(k => [c, k])); return [L.filter(x => clothHas(...x)).length, L.length]; } },
  { id: 'RANGE', t: 'base', n: 'Твёрдая рука', d: 'Выбей в тире 90 из 100', art: 'o:b_target0', of: () => [SAVE.rangeBest || 0, 90] },

  { id: 'CAT', t: 'hide', hide: 1, n: 'Мурчит, значит дом', d: 'Погладь кота 20 раз', art: 'o:b_cat0', of: () => [achSt('cat'), 20] },
  { id: 'BAG', t: 'hide', hide: 1, n: 'Груша ни в чём не виновата', d: 'Ударь по груше 50 раз подряд', art: 'o:b_bag' },
  { id: 'OWN_NADE', t: 'hide', hide: 1, n: 'Своя ноша', d: 'Подорвись на собственном взрыве', art: 'o:barrel_x1' },
  { id: 'LATE', t: 'hide', hide: 1, n: 'Пять минут, и домой', d: 'Останься в рейде, пока не выйдет время', art: 'o:lamp' },
  { id: 'SECOND', t: 'hide', hide: 1, n: 'Ещё поживём', d: 'Выйди из рейда после второго дыхания', art: 'stim' },
  { id: 'HEAVY', t: 'hide', hide: 1, n: 'Своё не тянет', d: 'Выйди из рейда с перегрузом', art: 'samovar' },
];
const achOf = id => ACH.find(a => a.id === id);

// ---------- Хранение: d — когда открыто, st — счётчики, best — лучший прогресс из всех сейвов, seen — уже видел в окне ----------
const achBlank = () => ({ d: {}, st: {}, best: {}, seen: {} }), ACH_FAKE = /[?&]test=/.test(location.search);
const achReal = (() => { try { return Object.assign(achBlank(), JSON.parse(localStorage.getItem('efr_ach'))); } catch (e) { return achBlank(); } })();
let achTmp = null, achDirty = false; // achTmp — понарошку, для тестовой игры
function achData() { if (TEST || ACH_FAKE) return achTmp || (achTmp = achBlank()); achTmp = null; return achReal; }
function achSave() { achDirty = false; if (!achTmp) localStorage.setItem('efr_ach', JSON.stringify(achReal)); }
const achSt = k => achData().st[k] || 0;
function achAdd(k, n = 1) { if (REPLAY) return; const D = achData(); D.st[k] = (D.st[k] || 0) + n; achDirty = true; }

// ---------- Открытие ----------
const achSteam = id => { try { window.steamAch(id); } catch (e) { console.warn('steam', id, e); } };
if (window.steamAch) Object.keys(achReal.d).forEach(achSteam);
function achGot(...ids) {
  const D = achData(), L = REPLAY ? [] : ids.filter(id => !D.d[id]); if (!L.length) return;
  for (const id of L) { D.d[id] = Date.now(); if (window.steamAch && !achTmp) achSteam(id); }
  achSave(); if (window.steamAch && !achTmp) return;
  // старое сохранение открывает сразу пачку: одна всплывашка на всех
  if (L.length > 3) achPop({ art: 'medal', n: `Открыто достижений: ${L.length}`, d: 'Смотри на полке трофеев на базе' }); else L.forEach(id => achPop(achOf(id)));
}
// прогресс [есть, надо]; на новом сейве не падает
function achProg(a) { const [n, m] = a.of(), D = achData(); return [D.d[a.id] ? m : Math.min(m, Math.max(n, D.best[a.id] || 0)), m]; }
let achNext = 0;
function achTick(now) { // из frame: окна ставят игру на паузу, а задания сдаются в них
  if (now < achNext) return; achNext = now + 1000;
  if (!S || REPLAY || !$('screen').classList.contains('hidden') && $('screen').querySelector('.title')) return;
  const D = achData(), L = [];
  if (!D.runs) { D.runs = 1; for (const r of SAVE.runs || []) if (r.end === 'exit' && LOCATIONS[r.loc]) D.st['exit_' + r.loc] = 1; achDirty = true; } // рейды до появления достижений
  for (const a of ACH) if (a.of && !D.d[a.id]) { const [n, m] = a.of(); if (n > (D.best[a.id] || 0)) { D.best[a.id] = n; achDirty = true; } if (n >= m) L.push(a.id); }
  if (L.length) achGot(...L); else if (achDirty) achSave();
}

// ---------- События из игры ----------
function achKill(e) { // враг убит героем
  if (S.kind !== 'raid' || REPLAY) return;
  const g = S.lastGun, p = S.player;
  if (e.byBarrel) achAdd('barrel'); else if (!e.byBlast && WEAPONS[g]) achAdd('gun_' + g);
  if (e.byBlast) { const q = S.achB = S.achB && S.achB.t === S.t ? S.achB : { t: S.t, n: 0 }; if (++q.n === 3) achGot('TRIPLE'); }
  else if (!S.sn && !S.chase && Math.hypot(e.x - p.x, e.y - p.y) >= 300) achGot('FAR');
  if (e.pmc) achGot('PMC');
}
function achExit() { // вышел из обычного рейда; звать, пока вещи и деньги ещё на нём
  if (REPLAY) return; const st = S.st, hp = S.player.hp;
  if (LOCATIONS[S.loc]) achAdd('exit_' + S.loc);
  if (gearValue() - st.value0 >= 30000) achGot('RICH');
  if (S.kills >= 5 && !st.taken && !st.absorbed) achGot('CLEAN');
  if (!S.kills && st.searched >= 8) achGot('GHOST');
  if (hp <= 10) achGot('LAST_HP');
  if (S.timer <= 30) achGot('LAST_SEC');
  if (S.second) achGot('SECOND');
  if (carryKg() > kgMax()) achGot('HEAVY');
}
function achDie(blast) { if (S.kind !== 'raid') return; if (S.timer <= 0 && !S.siege) achGot('LATE'); else if (blast) achGot('OWN_NADE'); }

// ---------- Картинки: вся графика уже есть в игре ----------
function achArt(a) {
  const [k, v] = a.art.split(':'), ph = src => `<img class="pic" src="${src}" alt="" draggable="false">`, px = src => `<img src="${src}" alt="" draggable="false">`;
  return k === 'a' ? ph(`img/album/${v}.webp`) : k === 's' ? ph(`img/story/${v}.webp`) : k === 'm' ? ph('img/map/region.webp') : k === 'p' ? ph(PORTRAITS[v])
    : k === 'g' ? px(ICON[v]).replace('<img', '<img class="gun"') : px(k === 'o' ? thumb(v) : ICON[k]);
}
const achIcon = (a, off) => `<i class="ai ${a.t || 'story'}${off ? ' off' : ''}">${achArt(a)}</i>`;

// ---------- Всплывашка ----------
const achQ = []; let achOn = false;
function achPop(a) { achQ.push(a); if (!achOn) achShow(); }
function achShow() {
  const a = achQ.shift(), el = $('achpop'); achOn = !!a; if (!a) return;
  el.innerHTML = `${achIcon(a)}<div><small>Достижение открыто</small><b>${a.n}</b><span>${a.d}</span></div>`; el.classList.add('on');
  [523, 659, 784].forEach((f, i) => setTimeout(() => SFX.tone(f, i === 2 ? 0.45 : 0.12, 0.07, 'triangle'), i * 110));
  setTimeout(() => el.classList.remove('on'), 4600); setTimeout(achShow, 5100);
}

// ---------- Окно у полки трофеев ----------
const achFresh = () => Object.keys(achData().d).some(id => achOf(id) && !achData().seen[id]); // «!» на полке и на кнопке
function openTrophies() {
  const D = achData(), fresh = Object.keys(D.d).filter(id => !D.seen[id]); for (const id of fresh) D.seen[id] = 1; if (fresh.length) achSave();
  S.ui = { kind: 'trophy' };
  const num = n => n.toLocaleString('ru-RU'), date = t => new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const row = a => {
    const t = D.d[a.id], [n, m] = a.of && !t ? achProg(a) : [0, 0];
    return `<div class="ach${t ? ' got' : ''}">${achIcon(a, !t)}<div><b>${a.n}</b>${fresh.includes(a.id) ? '<em>новое</em>' : ''}<span>${a.d}</span>${t ? `<small>${date(t)}</small>` : m > 1 ? `<small class="apr"><u><s style="width:${n / m * 100}%"></s></u>${num(n)} / ${num(m)}</small>` : ''}</div></div>`;
  };
  showPanel(() => {
    const got = ACH.filter(a => D.d[a.id]).length, W = SAVE.wanted || {}, left = ACH.filter(a => a.hide && !D.d[a.id]).length;
    const boss = Object.keys(BOSSES).map(k => `<div class="abs${W[k] ? '' : ' off'}"><img src="${thumb('b_tr_' + k)}" alt="" draggable="false"><b>${W[k] ? BOSSES[k].name : '?'}</b><small>${LOCATIONS[k].name}</small></div>`).join('');
    const part = t => { const L = ACH.filter(a => a.t === t && (!a.hide || D.d[a.id])).sort((a, b) => !D.d[a.id] - !D.d[b.id]); if (t === 'hide' && !L.length && !left) return '';
      return `<h4>${ACH_T[t]}</h4><div class="achs">${L.map(row).join('')}${t === 'hide' && left ? `<div class="ach"><i class="ai off q">?</i><div><b>Осталось скрытых: ${left}</b><span>Условие откроется вместе с достижением</span></div></div>` : ''}</div>`; };
    return `<div class="stn trophies"><div class="ph"><span class="mname">Трофеи</span><span class="money">достижения: ${got} из ${ACH.length}</span>${xBtn('E')}</div>
      <div class="craft"><div class="sc" data-sc="ach"><h4>Трофеи с главарей</h4><div class="abss">${boss}</div>${Object.keys(ACH_T).map(part).join('')}</div></div></div>`;
  }, 3);
}
