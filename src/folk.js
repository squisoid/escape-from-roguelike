// Соседи по убежищу, у которых есть чем торговать: тётя Люба (еда на рейд), Кузьмич (доработка стволов), Профессор (обмен без денег).
// Барахольщика не повторяют: он продаёт вещи, а здесь — услуги и обмен.
// SAVE.met: { кто: 1 } — с кем уже говорил, SAVE.meal — что съел перед рейдом, SAVE.swap: { raid, done: { id: 1 } } — что уже выменял у Профессора
// На оружии (ex в game.js): tune: { вид доработки: ступень }, nick — выбитое имя

// q — после чьего и какого задания приходит, home — где стоит в убежище, look — поля для humanFrame (art.js)
const FOLK = {
  luba: { n: 'Тётя Люба', to: 'с тётей Любой', job: 'повар', fem: 1, q: ['ded', 'pump'], home: [23, 11], came: 'Вода пошла, значит, будет и кухня.', gives: 'Готовит еду перед рейдом. Одно блюдо даёт прибавку на весь следующий рейд.',
    look: { cap: '#a8322a', hair: '#7a5636', skin: '#dcae8e', top: '#6a4a5a', vest: '#e4dccb', vest2: '#cfc6b2', pants: '#5a3e4c', boots: '#2a2018' },
    hello: 'Это ты воду пустил? Тогда садись, накормлю. Я тётя Люба. Продукты твои, руки мои.',
    say: ['Кастрюлю помой, потом спасай мир.', 'Голодный боец никуда не добежит. Проверено на Деде.', 'Крупа своя, соль своя. Тушёнку неси ты.', 'Кто опять кормил кота с моей тарелки?'] },
  kuz: { n: 'Кузьмич', to: 'с Кузьмичом', job: 'оружейник', q: ['ded', 'switchman'], home: [14, 5], came: 'Чинил Машинисту бронепоезд под дулом. Теперь свободен.', gives: 'Дорабатывает оружие: кучность, отдача, перезарядка. Может выбить имя на стволе.',
    look: { cap: '#3a3a34', hair: '#8a8780', beard: '#8a8780', skin: '#c4906a', top: '#3e4a58', vest: '#6a4428', vest2: '#7d5333', pants: '#2e3640', boots: '#1c1a16' },
    hello: 'Кузьмич. Полгода чинил Машинисту бронепоезд, а он мне дулом в спину. Спасибо тебе. Клади ствол, посмотрю.',
    say: ['Ствол не виноват. Виноват тот, кто его песком чистил.', 'Быстро, дёшево, хорошо. Я делаю хорошо.', 'Не дыши на пружину. Улетит, вместе искать будем.', 'Имя на стволе дисциплинирует. Безымянный и потерять не жалко.'] },
  prof: { n: 'Профессор', to: 'с Профессором', job: 'меняла', q: ['trader', 'antiques'], home: [17, 11], came: 'Тот самый коллекционер. Приехал со своим самоваром.', gives: 'Меняет ценности на редкие вещи, чертежи и ключи. Денег не берёт.',
    look: { cap: '#3a3034', hair: '#b4b0a8', beard: '#b4b0a8', skin: '#cfa283', top: '#4c3e34', badge: '#d8a83a', pants: '#35291f', boots: '#1a1412' },
    hello: 'Так это вы нашли мою икону! Голубчик, я плакал. Денег не возьму и не дам, а вот поменяться могу.',
    say: ['Деньги? Голубчик, ими скоро печку топить будут.', 'Эта монета пережила трёх царей. Переживёт и нас.', 'Не трите орден рукавом, умоляю.', 'Барахольщик даёт вам меньше половины цены? Какой острый ум.'] },
};
const folkHere = who => { const [g, id] = FOLK[who].q; return !!qState(g).done[id]; };
const folkIds = () => Object.keys(FOLK).filter(folkHere);
const folkNew = who => folkHere(who) && !(SAVE.met || {})[who];
const folkMark = () => folkIds().some(folkNew);
const folkCame = (g, id) => Object.keys(FOLK).filter(k => FOLK[k].q[0] === g && FOLK[k].q[1] === id); // кто приходит после этого задания
// окно «Новый сосед»: показывает очередь наград (showReward в quests.js)
const folkCard = who => { const F = FOLK[who]; return `<div class="box rwd fkn"><h1 class="ok">${F.fem ? 'НОВАЯ СОСЕДКА' : 'НОВЫЙ СОСЕД'}</h1><img src="${PORTRAITS[who]}" draggable="false"><b>${F.n}</b><small>${F.job}</small><p>${F.came}</p><p class="rwx">${F.gives}</p><button data-a="rwok">Хорошо [Пробел]</button></div>`; };
function placeFolk(m) {
  for (const who of folkIds()) {
    if (m.objs.some(o => o.who === who)) continue;
    const [tx, ty] = FOLK[who].home; OBJ['q_' + who] = OBJ['q_' + who] || makeCharSprites(FOLK[who].look, 9).front[0];
    m.objs.push({ type: 'decor', spr: 'q_' + who, x: tx * T + 8, y: ty * T + 12, tx, ty, interact: 'folk', who });
  }
}

// ---------- Портреты ----------
Object.assign(PORTRAITS, (function () {
  const face=(g,skin,dark)=>{P(g,dark,27,36,10,8); P(g,skin,23,15,18,22); P(g,skin,25,37,14,2); P(g,dark,39,16,2,21); P(g,skin,21,24,2,5); P(g,dark,41,24,2,5); P(g,dark,31,26,2,4); };
  const eyes=(g,c,brow)=>{P(g,brow,26,21,5,1); P(g,brow,33,21,5,1); P(g,'#f0ece4',26,23,5,3); P(g,'#f0ece4',33,23,5,3); P(g,c,28,23,2,3); P(g,c,35,23,2,3); P(g,'#141414',28,24,1,1); P(g,'#141414',35,24,1,1); };
  const glo=(g,x,y,r,cols)=>cols.forEach((c,i)=>disc(g,x,y,r*(1-i/cols.length)|0,c));
  const body=(g,c)=>{P(g,c,10,46,44,18); P(g,c,15,42,34,5); P(g,sh(c,1.25),15,42,34,1); P(g,sh(c,.65),16,52,1,12); P(g,sh(c,.65),47,52,1,12); };
  const specs=(g,c)=>{for(const x of[25,33]){P(g,c,x,22,7,1); P(g,c,x,26,7,1); P(g,c,x,22,1,5); P(g,c,x+6,22,1,5); }P(g,c,22,23,3,1); P(g,c,40,23,2,1); };
  const mk = f => { const c = cnv(64, 64); f(c.getContext('2d')); return c.toDataURL(); };
  return {
    luba: mk(g => {
      // кухня: полка с банками, пар, косынка, фартук
      P(g,'#221c16',0,0,64,64); glo(g,32,26,28,['#2c241a','#3a2e1e','#4a3a24']);
      for(const y of[12,30]){P(g,'#5a4028',0,y,16,2); P(g,'#5a4028',49,y,15,2); for(const[x,c]of[[2,'#a8362a'],[8,'#6a7a3a'],[51,'#c8923a'],[57,'#a8362a']]){P(g,c,x,y-7,5,7); P(g,'#d8d0b8',x,y-8,5,1); P(g,sh(c,1.4),x,y-6,1,5); }}
      body(g,'#6a4a5a'); P(g,'#e4dccb',19,48,26,16); P(g,'#c8bfac',19,48,26,1); P(g,'#e4dccb',21,42,3,7); P(g,'#e4dccb',40,42,3,7); P(g,'#c8bfac',26,55,12,1);
      face(g,'#dcae8e','#bf8d6c'); P(g,'#dcae8e',22,28,20,7); P(g,'#bf8d6c',40,28,2,7);
      P(g,'#7a5636',23,14,18,4); P(g,'#96704a',24,15,8,2);
      P(g,'#a8322a',21,7,22,8); P(g,'#c4463a',23,6,17,3); P(g,'#a8322a',20,12,4,14); P(g,'#a8322a',40,12,4,14); P(g,'#8a2620',27,40,10,5); P(g,'#a8322a',29,41,6,6);
      for(const[x,y]of[[25,9],[31,8],[37,10],[29,12],[21,17],[42,18],[31,44]])P(g,'#ecdcb4',x,y,2,2);
      eyes(g,'#5a7a4a','#7a5636'); P(g,'#d08a76',24,28,4,3); P(g,'#d08a76',36,28,4,3); P(g,'#9a4438',28,32,8,2); P(g,'#f0ece4',29,32,6,1);
      P(g,'#4a4e50',44,51,16,11); P(g,'#6a7074',44,51,16,2); P(g,'#a8322a',46,50,12,1); P(g,'#8a9094',42,54,2,3); for(const[x,y]of[[48,46],[49,43],[48,40],[54,47],[55,44],[54,41]])P(g,'rgba(230,225,210,.45)',x,y,2,3);
    }),
    kuz: mk(g => {
      // мастерская: стволы на стене, седая борода, лупа на лбу, кожаный фартук
      P(g,'#1e1a17',0,0,64,64); glo(g,46,16,24,['#2a231b','#3a2e20','#4e3c26']);
      for(const y of[8,17,26]){P(g,'#6a4426',1,y,8,3); P(g,'#3a3e42',9,y,11,2); P(g,'#26292c',7,y+2,3,3); }P(g,'#6a4426',47,8,3,14); P(g,'#8a9094',45,5,8,4); P(g,'#8a9094',56,7,2,16); P(g,'#a8322a',55,20,4,7);
      body(g,'#3e4a58'); P(g,'#6a4428',18,48,28,16); P(g,'#835836',18,48,28,1); P(g,'#6a4428',21,42,3,7); P(g,'#6a4428',40,42,3,7); P(g,'#4a2e1a',24,55,16,1); P(g,'#8a9094',27,52,1,5); P(g,'#c8a24a',30,53,1,4); P(g,'#c8a24a',32,53,1,4);
      face(g,'#c4906a','#9c6c4a'); P(g,'#8a8780',21,16,3,10); P(g,'#6e6b64',40,16,3,10);
      P(g,'#3a3a34',21,8,22,7); P(g,'#4c4c44',22,7,19,3); P(g,'#2a2a26',20,14,25,2);
      P(g,'#1a1c1e',21,11,22,2); P(g,'#a88a4a',32,8,9,7); P(g,'#5a8a98',33,9,7,5); P(g,'#b8e0e8',34,9,2,2);
      eyes(g,'#4a5a4a','#8a8780'); P(g,'#8a8780',25,20,6,2); P(g,'#8a8780',33,20,6,2); P(g,'#9c6c4a',31,24,2,5); P(g,'#9c6c4a',30,28,4,1);
      P(g,'#8a8780',24,29,16,4); P(g,'#a5a299',26,29,12,2); P(g,'#8a8780',23,32,18,6); P(g,'#77746c',25,38,14,4); P(g,'#77746c',28,42,8,3); P(g,'#5a3428',29,32,6,1); for(const x of[27,31,35])P(g,'#a5a299',x,34,1,6);
    }),
    prof: mk(g => {
      // меняла: иконы и самовар за спиной, шляпа, круглые очки, бородка, шарф
      P(g,'#1c1720',0,0,64,64); glo(g,14,20,22,['#261e22','#342826','#46342a']);
      P(g,'#4a3422',0,30,15,2); P(g,'#4a3422',49,30,15,2); P(g,'#a87a2a',3,14,10,16); P(g,'#d8a83a',4,15,8,14); P(g,'#5a2a1e',6,20,4,9); disc(g,8,19,2,'#c08a5a'); P(g,'#b8702a',52,16,9,11); P(g,'#d89048',53,17,2,8); P(g,'#8a4e1c',54,27,5,3); P(g,'#b8702a',55,12,3,4); P(g,'#8a4e1c',50,20,2,2);
      body(g,'#4c3e34'); P(g,'#35291f',22,42,4,22); P(g,'#35291f',38,42,4,22); P(g,'#d0c8b4',27,46,10,18); P(g,'#6a2a34',24,40,16,6); P(g,'#83394a',24,40,16,1); P(g,'#6a2a34',34,45,5,14); P(g,'#83394a',35,50,3,1); P(g,'#83394a',35,54,3,1);
      face(g,'#cfa283','#a67c60'); P(g,'#b4b0a8',20,17,4,12); P(g,'#928e86',40,17,4,12);
      P(g,'#3a3034',22,4,20,10); P(g,'#52444a',24,3,14,2); P(g,'#6a2a34',22,11,20,3); P(g,'#2a2226',16,14,32,3); P(g,'#42363c',17,14,28,1);
      eyes(g,'#5a4a30','#b4b0a8'); specs(g,'#d8a83a'); P(g,'#b4b0a8',26,30,12,2); P(g,'#cac6be',28,30,8,1); P(g,'#7a3e34',29,32,6,1); P(g,'#b4b0a8',28,34,8,5); P(g,'#928e86',29,39,6,3);
      P(g,'#cfa283',45,47,6,7); P(g,'#e0b84a',46,43,5,5); P(g,'#fff0a0',47,44,2,2);
    }),
  };
})());

// ---------- Тётя Люба: одно блюдо на следующий рейд ----------
// in — продукты из схрона и рюкзака, pay — за работу. Действие: hp, kg, stam — прибавка, hung и find — множители (меньше — лучше); читает mealFx
const MEALS = {
  borsch: { n: 'Борщ', d: 'Густой, ложка стоит. Свёкла своя, с мешка под плитой.', in: { stew: 1, water: 2 }, pay: 400, hp: 25, fx: '+25 к здоровью' },
  kasha:  { n: 'Гречка с тушёнкой', d: 'После такой порции рюкзак кажется легче.', in: { stew: 2, water: 1 }, pay: 300, kg: 8, fx: '+8 кг к переносимому весу' },
  tea:    { n: 'Чай с чабрецом', d: 'Полный термос. Дыхания хватает надолго.', in: { water: 1, choco: 1 }, pay: 300, stam: 2, fx: '+2 секунды бега' },
  bliny:  { n: 'Блины со сгущёнкой', d: 'Сытные. До вечера про еду не вспомнишь.', in: { galety: 1, milk: 1 }, pay: 350, hung: 0.5, fx: 'голод и жажда вдвое медленнее' },
  coffee: { n: 'Кофе по-любиному', d: 'Рецепт секретный: туда идёт энергетик. Руки сами по карманам летают.', in: { energy: 1, choco: 1 }, pay: 350, find: 0.7, fx: 'обыск на 30% быстрее' },
};
// S.meal — блюдо, которое действует в этом рейде
const mealFx = (k, no = 0) => S && S.meal && MEALS[S.meal][k] || no;
const mealCan = id => !SAVE.meal && Object.entries(MEALS[id].in).every(([k, v]) => homeCount(k) >= v) && (SAVE.money || 0) >= MEALS[id].pay;
function mealStart(keep) { // начало рейда; keep — миссия с откатом, сохранять рано
  const id = SAVE.meal; if (!MEALS[id]) return;
  S.meal = id; SAVE.meal = null; if (!keep) writeSave(); log(`${MEALS[id].n}: ${MEALS[id].fx}`, 'acc');
}
function cook(id) {
  if (!MEALS[id] || !mealCan(id)) return;
  for (const [k, v] of Object.entries(MEALS[id].in)) homeTake(k, v);
  SAVE.money -= MEALS[id].pay; SAVE.meal = id; writeSave(); SFX.pick(); log(`${MEALS[id].n}: действует весь следующий рейд`, 'acc');
}
// строка в окне выхода в рейд
const mealHTML = () => SAVE.meal ? `<p class="ok">${MEALS[SAVE.meal].n}: ${MEALS[SAVE.meal].fx}</p>` : folkHere('luba') ? '<p class="dim">Ты не ел. Тётя Люба накормит: блюдо действует весь рейд.</p>' : '';
const smallIcons = need => Object.keys(need).map(k => `<img src="${ICON[k]}" draggable="false" class="${homeCount(k) >= need[k] ? '' : 'no'}">`).join('');
function lubaHTML() {
  const u = S.ui, sel = MEALS[u.sel] ? u.sel : u.sel = SAVE.meal || Object.keys(MEALS).find(mealCan) || 'borsch', M = MEALS[sel], money = SAVE.money || 0;
  const list = Object.keys(MEALS).map(id => { const m = MEALS[id]; return `<div class="fk${sel === id ? ' on' : ''}" data-a="fsel:${id}"><b>${m.n}</b><span>${m.fx}</span><div>${smallIcons(m.in)}${SAVE.meal === id ? '<em class="can">съедено</em>' : mealCan(id) ? '<em class="can">можно</em>' : ''}</div></div>`; }).join('');
  const go = SAVE.meal === sel ? '<p class="ok">Съедено. Действует весь следующий рейд.</p>' : SAVE.meal ? `<p class="dim">Ты уже сыт: ${MEALS[SAVE.meal].n}. Новое блюдо после рейда.</p>`
    : `<div class="row"><button class="main" data-a="fcook:${sel}" ${mealCan(sel) ? '' : 'disabled'}>${mealCan(sel) ? 'Приготовить' : money < M.pay ? 'Не хватает денег' : 'Не хватает продуктов'} · ${M.pay} ₽</button></div>`;
  return [`<div class="fks">${list}</div><p class="dim">Одно блюдо на один рейд.</p>`, `<h3>${M.n}</h3><p>${M.d}</p><p class="fx1">${M.fx[0].toUpperCase() + M.fx.slice(1)}</p><h5>Продукты из схрона и рюкзака</h5>${Object.entries(M.in).map(([k, v]) => ingRow(k, v)).join('')}<div class="rgo">${go}</div>`];
}

// ---------- Кузьмич: доработка одного ствола ----------
// ключ — свойство из modStat, v — множитель за каждую ступень
const TUNES = {
  spread: { n: 'Подгонка ствола', v: 0.9 },
  kick:   { n: 'Доработка приклада', v: 0.85 },
  rel:    { n: 'Полировка затвора', v: 0.88 },
};
const TUNE_MAX = 2, NICK_PAY = 3000, NICK_LEN = 14;
const tuneOf = (w, k) => (w.tune || {})[k] || 0;
const tuneStat = (w, k) => TUNES[k] ? Math.pow(TUNES[k].v, tuneOf(w, k)) : 1; // звать через modStat
const tuneCost = (w, k) => Math.round((5000 + ITEMS[w.id].value * 1.5) * (tuneOf(w, k) + 1) / 100) * 100;
const tuned = w => !!(w.nick || w.tune && Object.keys(w.tune).length);
const nameOf = it => it.nick ? `${ITEMS[it.id].name} «${it.nick}»` : ITEMS[it.id].name;
const kzCls = it => tuned(it) ? ' class="kz"' : ''; // название ствола после Кузьмича — зелёное
const shortName = it => { const n = it.nick ? `«${it.nick}»` : ITEMS[it.id].name; return tuned(it) ? `<em class="kz">${n}</em>` : n; }; // для ячеек, где мало места
const cleanNick = s => String(s).replace(/[^\p{L}\p{N} .!-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NICK_LEN).trim(); // попадает в разметку окон: только буквы, цифры и простые знаки
// всё оружие дома: на герое, в рюкзаке, в схроне
const homeGuns = () => [...GUN_SLOTS.map(s => [SAVE[s], 'на тебе']), ...SAVE.backpack.map(it => [it, 'в рюкзаке']), ...SAVE.stash.map(it => [it, 'в схроне'])].filter(([it]) => it && WEAPONS[it.id]);
const selGun = () => { const G = homeGuns(); return (G.find(([w]) => w === S.ui.gun) || G[0] || [])[0]; };
function tuneGun(k) {
  const w = selGun(); if (!w || !TUNES[k] || tuneOf(w, k) >= TUNE_MAX) return;
  const c = tuneCost(w, k); if ((SAVE.money || 0) < c) return;
  SAVE.money -= c; w.tune = Object.assign({}, w.tune, { [k]: tuneOf(w, k) + 1 }); writeSave(); SFX.reload(); log(`${nameOf(w)}: ${TUNES[k].n.toLowerCase()}, −${c} ₽`, 'acc');
}
function nickGun() {
  const w = selGun(), nick = cleanNick(S.ui.nick || ''); if (!w || !nick || nick === w.nick || (SAVE.money || 0) < NICK_PAY) return;
  SAVE.money -= NICK_PAY; w.nick = nick; S.ui.nick = null; writeSave(); SFX.reload(); log(`Выбито на стволе: «${nick}»`, 'acc');
}
function kuzHTML() {
  const G = homeGuns(), w = selGun(), money = SAVE.money || 0; if (!w) return ['<p class="empty0">Дома нет ни одного ствола. Принеси, тогда поговорим.</p>', ''];
  const lvl = x => Object.keys(TUNES).reduce((s, k) => s + tuneOf(x, k), 0), all = Object.keys(TUNES).length * TUNE_MAX;
  const list = G.map(([x, where], i) => `<div class="fk gun${x === w ? ' on' : ''}" data-a="fgun:${i}"><img src="${iconOf(x)}" draggable="false"${hd(x.id)}><b${kzCls(x)}>${nameOf(x)}</b><div>${where}${lvl(x) ? `<em class="can">${lvl(x)}/${all}</em>` : ''}</div></div>`).join('');
  const rows = Object.entries(TUNES).map(([k, U]) => {
    const l = tuneOf(w, k), c = tuneCost(w, k), now = Math.pow(U.v, l), nx = Math.pow(U.v, l + 1);
    return `<div class="tn"><span>${U.n}<small>${MODFX[k]} ${[l ? pct(now) : '', l < TUNE_MAX ? pct(nx) : ''].filter(Boolean).join(' → ')}</small></span><i>${'▮'.repeat(l)}${'▯'.repeat(TUNE_MAX - l)}</i>${l < TUNE_MAX ? `<button data-a="ftune:${k}" ${money >= c ? '' : 'disabled'}>${c} ₽</button>` : '<b class="ok">готово</b>'}</div>`;
  }).join('');
  const nick = S.ui.nick == null ? w.nick || '' : S.ui.nick;
  return [`<div class="fks two">${list}</div>`, `<div class="rpic t-weapon"><img src="${iconOf(w)}" draggable="false"${hd(w.id)}></div><h3${kzCls(w)}>${nameOf(w)}</h3>${rows}
    <h5>Имя на стволе</h5><div class="nick"><input type="text" id="nick" maxlength="${NICK_LEN}" value="${cleanNick(nick)}" placeholder="Например, Гроза" autocomplete="off" spellcheck="false"><button data-a="fnick" ${money >= NICK_PAY ? '' : 'disabled'}>Выбить · ${NICK_PAY} ₽</button></div>
    <p class="dim">Работа остаётся на этом стволе. Потеряешь его, пропадёт и она.</p>`];
}

// ---------- Профессор: обмен ----------
// чем платят, от дорогого к дешёвому; остаток добирается монетами
const VALUE_OF = id => ITEMS[id].value;
const SWAP_PAY = ['icon', 'samovar', 'medal', 'camera', 'ring', 'chain', 'watch'];
const SWAP_BP = 3, SWAP_KEYS = 2;
// набор ценностей примерно на v рублей по полной цене
function swapPay(v, r) {
  const fit = SWAP_PAY.filter(k => VALUE_OF(k) <= v * 1.15), top = fit.slice(0, 3), main = top.length ? top[r() * top.length | 0] : null, o = {};
  if (main) o[main] = 1;
  const coins = clamp(Math.round((v - (main ? VALUE_OF(main) : 0)) / VALUE_OF('coins')), 0, 20); if (coins || !main) o.coins = Math.max(1, coins);
  return o;
}
// предложения держатся до следующего рейда: зависят только от номера рейда
function swapList() {
  const u = SAVE.swap && SAVE.swap.raid === SAVE.raids ? SAVE.swap : SAVE.swap = { raid: SAVE.raids, done: {}, list: null };
  if (u.list) return u.list;
  const r = R(SAVE.raids * 7919 + 13), mix = a => a.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const L = [{ out: 'helm4', n: 1, in: { icon: 1, medal: 1 } }, { out: 'repkit', n: 2, in: { camera: 1 } }, { out: 'stim', n: 1, in: { watch: 1, coins: 3 } }];
  for (const id of mix(BLUEPRINTS.filter(id => !SAVE.bp[id] && !homeCount(id))).slice(0, SWAP_BP)) L.push({ out: id, n: 1, in: swapPay(VALUE_OF(id), r) });
  for (const k of mix(Object.keys(KEYS).filter(locOpen)).slice(0, SWAP_KEYS)) L.push({ out: 'key_' + k, n: 1, in: swapPay(VALUE_OF('key_' + k), r) });
  u.list = L; writeSave(); return L;
}
const swapCan = o => !SAVE.swap.done[o.out] && Object.entries(o.in).every(([k, v]) => homeCount(k) >= v);
function swapDo(i) {
  const o = swapList()[i]; if (!o || !swapCan(o)) return;
  if (!invAdd(SAVE.stash, o.out, o.n, stashSlots(), rewardExtra(o.out))) { log('Схрон полон', 'red'); return; }
  for (const [k, v] of Object.entries(o.in)) homeTake(k, v);
  SAVE.swap.done[o.out] = 1; writeSave(); SFX.pick(); log(`Обмен: ${ITEMS[o.out].name}${o.n > 1 ? ' x' + o.n : ''}, лежит в схроне`, 'acc');
}
function profHTML() {
  const L = swapList(), i = L[S.ui.sel] ? +S.ui.sel : S.ui.sel = Math.max(0, L.findIndex(swapCan)), o = L[i], I = ITEMS[o.out], done = SAVE.swap.done[o.out];
  const list = L.map((x, j) => { const X = ITEMS[x.out]; return `<div class="rc t-${X.type}${i === j ? ' on' : ''}" data-a="fsel:${j}"><img src="${ICON[x.out]}" draggable="false"${hd(x.out)}><span>${X.name}</span><div>${x.n > 1 ? `×${x.n} ` : ''}${smallIcons(x.in)}${SAVE.swap.done[x.out] ? '<em>обменяно</em>' : swapCan(x) ? '<em class="can">можно</em>' : ''}</div></div>`; }).join('');
  const st = itemStats(Object.assign({ id: o.out, n: 1 }, rewardExtra(o.out)));
  return [`<div class="rcs">${list}</div><p class="dim">Каждый обмен один раз. После рейда предложения меняются.</p>`, `<div class="rpic t-${I.type}"><img src="${ICON[o.out]}" draggable="false"${hd(o.out)}>${o.n > 1 ? `<b>×${o.n}</b>` : ''}</div><h3>${I.name}</h3>
    <h5>Профессор хочет взамен</h5>${Object.entries(o.in).map(([k, v]) => ingRow(k, v)).join('')}<p>${I.desc}</p>${st.length ? `<ul>${st.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<div class="rgo">${done ? '<p class="ok">Обменяно. Вещь в схроне.</p>' : `<div class="row"><button class="main" data-a="fswap:${i}" ${swapCan(o) ? '' : 'disabled'}>${swapCan(o) ? 'Обменять' : 'Не хватает вещей'}</button></div>`}</div>`];
}

// ---------- Окно: одно на всех, вкладка — сосед ----------
// S.ui: { kind: 'folk', who, sel — выбранное блюдо или обмен, gun — ствол у Кузьмича, nick — набранное, но не выбитое имя }
const FOLK_WIN = { luba: lubaHTML, kuz: kuzHTML, prof: profHTML };
function openFolk(who) {
  const here = folkIds(); if (!here.length) return;
  who = here.includes(who) ? who : here.find(folkNew) || here[0];
  const first = folkNew(who); if (first) { (SAVE.met = SAVE.met || {})[who] = 1; writeSave(); }
  S.ui = { kind: 'folk', who }; const F = FOLK[who], line = first ? F.hello : F.say[SAVE.raids % F.say.length];
  showPanel(() => {
    const [list, det] = FOLK_WIN[who]();
    return `<div class="stn folk"><div class="ph"><div class="itabs">${folkIds().map(k => `<button data-a="ftab:${k}" class="${k === who ? 'on' : ''}">${FOLK[k].n}${folkNew(k) ? '<i>!</i>' : ''}</button>`).join('')}</div><span class="money"><b>${SAVE.money || 0} ₽</b></span>${xBtn('E')}</div>
      ${radioCall(who, line, { live: true, mini: true })}<div class="craft"><div class="sc" data-sc="folk">${list}</div><div class="rd">${det}</div></div></div>`;
  }, 3);
}
function folkAct(k, v) {
  const u = S.ui; if (!u || u.kind !== 'folk') return;
  if (k === 'fsel') { u.sel = v; SFX.click(); }
  else if (k === 'fgun') { u.gun = (homeGuns()[+v] || [])[0]; u.nick = null; SFX.click(); }
  else if (k === 'fcook') cook(v);
  else if (k === 'ftune') tuneGun(v);
  else if (k === 'fnick') nickGun();
  else if (k === 'fswap') swapDo(+v);
}
document.getElementById('panel').addEventListener('input', e => { if (e.target.id === 'nick' && S.ui) S.ui.nick = e.target.value; });
