// Альбом в спальне: фото «крутых» сюжетных миссий. Пройденную можно сыграть заново.
// Повтор идёт на копии сохранения (REPLAY.real — настоящее): в игру не переходит ничего, ни добыча, ни опыт, ни потери, ни задания.
// Пока REPLAY не пуст, writeSave молчит; любое возвращение на базу или в меню кладёт настоящее сохранение обратно (replayEnd).
// Новая миссия — строка в ALBUM: id — её задание (им же открывается), n — номер фото img/album/<n>.webp, go — как её начать.
// До go задание уже взято (replaySave), снаряжение и патроны выданы

const ALBUM = [
  { id: 'purge', n: 8, name: 'Чистка промзоны', where: 'Промзона', danger: 2, text: 'Дед жжёт схроны внизу, ты на крышах: винтовка, ракеты и пулемёт.', go: () => snStart() },
  { id: 'tracks', n: 2, name: 'Бронепоезд', where: 'Железная дорога', danger: 3, text: 'Пробейся по вагонам к паровозу, заложи шашку и прыгай.', go: () => trainStart() },
  { id: 'siege', n: 1, name: 'Осада', where: 'Двор бункера', danger: 3, text: 'Шесть волн с разных сторон. Не дай выломать дверь.', go: () => siegeStart() },
  { id: 'captive', n: 3, name: 'Плен', where: 'Старое отделение', danger: 2, text: 'Камера, ни одной вещи, охрана с фонарями. Выберись тихо.', go: () => capStart() },
  { id: 'shmel', n: 4, name: 'Погоня', where: 'Дорога к бункеру', danger: 3, text: 'Шмель за рулём, ты за пулемётом. Не дай догнать УАЗ.', go: () => replayChase() },
  { id: 'falcon', n: 5, name: 'Вертолёт', where: 'Аэродром', danger: 4, text: 'Кейс у тебя, но с неба спускается боевой вертолёт.', go: () => replayHeli() },
  { id: 'grom', n: 6, name: 'Гром', where: 'Проспект, ночь', danger: 4, text: 'Встреча с предателем. Гром приехал на БТР.', go: () => gromStart() },
  { id: 'final', n: 7, name: 'Прорыв', where: 'Мост', danger: 5, text: 'Всем отрядом к своим: посёлок, промзона, автобаза, трасса, мост.', go: () => finalStart() },
  { id: 'height', n: 9, bonus: 1, name: 'Высота', where: 'Холм над портом', danger: 4, text: 'Три линии окопов, бункер и огнемёт у тебя в руках.', go: () => heightStart() },
  { id: 'fire', n: 10, bonus: 1, name: 'Лесной пожар', where: 'Окраина, лес', danger: 4, text: 'Лес горит за спиной, деревья падают. Беги к озеру и не стой.', go: () => replayFire() },
];
// bonus — миссия вне сюжета, задания у неё нет: открывается после последней миссии сюжета
const albumOpen = A => { const id = A.bonus ? LINE[LINE.length - 1] : A.id; return !!qState(lineGiver(id)).done[id]; };
const albumNew = () => ALBUM.some(A => albumOpen(A) && !(SAVE.album || {})[A.id]); // «!» на кнопке: есть фото, которого ещё не видели

// ---------- Окно ----------
function openAlbum() {
  const seen = SAVE.album || {}, fresh = ALBUM.filter(A => albumOpen(A) && !seen[A.id]).map(A => A.id);
  if (fresh.length) { SAVE.album = Object.assign({}, seen, Object.fromEntries(fresh.map(k => [k, 1]))); writeSave(); }
  const first = ALBUM.find(A => fresh.includes(A.id)) || ALBUM.find(albumOpen);
  S.ui = { kind: 'album', sel: first ? first.id : null };
  showPanel(() => {
    const A = ALBUM.find(a => a.id === S.ui.sel), n = ALBUM.filter(albumOpen).length;
    // отпечаток на уголках; непройденная миссия — пустое место с одними уголками
    const card = (a, i) => `<div class="alb${albumOpen(a) ? '' : ' lock'}${S.ui.sel === a.id ? ' on' : ''}" style="--r:${[-1.6, 1.2, -.7, 1.8, -1.3, .8, -1.9, 1.4, -.5][i % 9]}deg"${albumOpen(a) ? ` data-a="albsel:${a.id}"` : ''}>
      <div class="aph"><i></i>${albumOpen(a) ? `<img src="img/album/${a.n}.webp" alt="" draggable="false">` : ''}</div><span>${albumOpen(a) ? a.name : '…'}</span>${fresh.includes(a.id) ? '<em>новое</em>' : ''}</div>`;
    const page = A ? `<div class="aph big"><i></i><img src="img/album/${A.n}.webp" alt=""></div><h3>${A.name}</h3><p class="hand">${A.bonus ? 'Бонус. ' : ''}${A.where}. ${A.text}</p><div class="adng">${dangerHTML(A.danger)}</div>
      <p class="anote">Снаряжение своё, патроны и аптечки выдадут. ${A.bonus ? 'После миссии' : 'После повтора'} всё останется как было: добыча и опыт не считаются, вещи не теряются.</p><button data-a="albgo:${A.id}" class="main">${A.bonus ? 'Сыграть' : 'Пройти ещё раз'}</button>`
      : '<h3>Пока пусто</h3><p class="hand">Пройди особую миссию по сюжету, и здесь появится её фото. По нему миссию можно сыграть заново.</p>';
    return `<div class="stn album"><div class="ph"><span class="mname">Альбом</span><span class="money">фото: ${n} из ${ALBUM.length}</span>${xBtn('E')}</div>
      <div class="craft abook"><div class="sc apage" data-sc="album"><div class="albs">${ALBUM.map(card).join('')}</div></div><div class="rd apage">${page}</div></div></div>`;
  }, 3);
}

// ---------- Повтор ----------
let REPLAY = null; // { A, real } — что переигрываем и настоящее сохранение строкой
const REPLAY_NOTE = 'Миссия из альбома: вещи, деньги, опыт и задания остались такими, какими были.';
// копия сохранения, в которой задание этой миссии взято, а остальные не мешают
function replaySave(A) {
  SAVE = JSON.parse(REPLAY.real); const g = lineGiver(A.id); delete SAVE.capGear; SAVE.meal = null;
  for (const k in QUESTS) Object.assign(qState(k), { active: false, cur: null, prog: 0 });
  if (!A.bonus) { const st = qState(g); delete st.done[A.id]; Object.assign(st, { active: true, cur: A.id, prog: 0 }); }
  if (SAVE.comics) delete SAVE.comics[A.id]; // картинка после победы покажется снова
  // своё снаряжение, целое и заряженное; чего нет, выдаётся
  if (!SAVE.weapon) SAVE.weapon = { id: 'ak74', mods: {} };
  if (!SAVE.armor) SAVE.armor = { id: 'vest2' }; if (!SAVE.helmet) SAVE.helmet = { id: 'helm2' }; if (!SAVE.pack) SAVE.pack = { id: 'pack2' };
  for (const k of WORN_KEYS) SAVE[k].dur = ITEMS[SAVE[k].id].dur;
  for (const k of GUN_SLOTS) if (SAVE[k]) SAVE[k].mag = magOf(SAVE[k]);
  SAVE.hand = 'weapon'; SAVE.hp = maxHP(); SAVE.backpack = [];
  const add = (id, n) => invAdd(SAVE.backpack, id, n, bagSlots());
  add('medkit', 3); add('bandage', 4); add('grenade', 2); add(ammoOf(SAVE.weapon), 180); if (SAVE.sling) add(ammoOf(SAVE.sling), 40); if (SAVE.pistol) add(ammoOf(SAVE.pistol), 30);
}
const WORN_KEYS = ['armor', 'helmet'];
function replayStart(id) {
  const A = ALBUM.find(a => a.id === id); if (!A || !albumOpen(A) || S.kind !== 'base') return;
  writeSave(); closePanel(); REPLAY = { A, real: JSON.stringify(SAVE) }; replayGo();
}
function replayGo() { replaySave(REPLAY.A); radioQ.length = 0; REPLAY.A.go(); log((REPLAY.A.bonus ? 'Бонус' : 'Повтор') + ' из альбома: добыча и опыт не сохранятся', 'acc'); }
// настоящее сохранение обратно; зовётся перед базой и перед главным меню
function replayEnd() { if (!REPLAY) return; SAVE = JSON.parse(REPLAY.real); REPLAY = null; radioQ.length = 0; }
const blankSt = () => JSON.stringify(Object.assign({}, S.st, { shots: 0, pellets: 0, hits: 0, dmg: 0, taken: 0, absorbed: 0, heals: 0, heads: 0, searched: 0, dist: 0, gun: {}, ammo: {}, boss: undefined, skills: SAVE.skills, exp0: SAVE.exp }));
// погоня и вертолёт в сюжете начинаются посреди рейда: здесь собрано то, с чем герой до них доходит
function replayChase() {
  const s = JSON.stringify(SAVE); S.jeepSnap = s;
  chaseRun = { snap: s, snap0: s, st: blankSt(), kills: 0, timer: 12 * 60, t: 0, tod: 'сумерки', ambient: 0.3, rain: false, body: { food: 100, water: 100 } }; chaseGo();
}
function replayHeli() {
  invAdd(SAVE.backpack, 'falcon', 1, bagSlots()); const s = JSON.stringify(SAVE);
  heliRun = { snap: s, snap0: s, st: blankSt(), kills: 0, timer: 12 * 60, t: 0, loc: 'military', story: STORY.findIndex(q => q.id === 'falcon'), name: LOCATIONS.military.name, body: { bleed: false, food: 100, water: 100 } }; heliGo();
}
// итог победы вместо отчёта о рейде: без добычи, денег и опыта. Заголовок потом меняет сама миссия (БАЗА ОТБИТА и так далее)
function replayReport() {
  const st = S.st, t = (S.timer0 || 12 * 60) - S.timer, row = (a, b) => `<div><span>${a}</span><b>${b}</b></div>`;
  return `<div class="box report replay"><h1 class="ok">ЭВАКУАЦИЯ</h1><p>${REPLAY.A.name} · ${REPLAY.A.bonus ? 'бонус' : 'повтор'} из альбома${REPLAY.A.id === 'grom' && !qState('kira').prog ? '. Гром остался жив' : ''}</p>
    <div class="stats">${row('Время', `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`)}${row('Врагов убито', S.kills)}${row('Урона нанесено', Math.round(st.dmg))}${row('Урона получено', Math.round(st.taken))}${row('Точность', (st.pellets ? Math.round(st.hits / st.pellets * 100) : 0) + '%')}${row('В голову', st.heads)}</div>
    <p class="dim">${REPLAY_NOTE}</p><button data-a="tobase">На базу</button><button data-a="albgo:again" class="alt">Ещё раз</button></div>`;
}
// погиб в обычном рейде повтора (Гром): у остальных миссий свой экран провала
function replayDeath(reason) {
  radioQ.length = 0;
  showScreen(`<div class="box"><h1 class="bad">ПОГИБ</h1><p>${reason} Врагов убито: ${S.kills}.</p><p class="dim">${REPLAY_NOTE}</p><button data-a="albgo:again">Ещё раз</button><button data-a="tobase" class="alt">На базу</button></div>`);
}
