// Задания: список, проверка целей и задания-действия в рейде (поставить, запустить, вывести человека).

// goal.type: fetch — принести на базу, kill, boss, extract, build,
//   do — сделать на локации (goal.step одинаковый n раз или goal.steps по порядку), escort — найти человека и вывести с собой, crew — убить охрану босса, а его самого оставить живым и уйти, story — вынести предмет из сюжетного рейда STORY[k] и отдать
// Шаг: spr/after — спрайт до и после, act — подсказка, work — подпись полосы, t — секунд работы, item — тратится из рюкзака,
//   on — где стоит (rail — на рельсах, shore — на причале), hold — сколько секунд потом держать точку, wave — сколько бандитов прибежит,
//   boom — взрыв через столько секунд, light — чем светит после, loud — на сколько слышно, stay — на том же месте, что и прошлый шаг
// id не менять: по ним в сохранении помнится, что сдано. done — слова при сдаче, who — кто их говорит
const QUESTS = {
  ded: [
    { id: 'light', name: 'Свет в конце', text: 'Без света мы тут как кроты. Запусти генератор — канистра и провода у тебя в рюкзаке.', goal: { type: 'build', m: 'generator', l: 1 }, reward: { money: 300, items: [['bandage', 3]] },
      done: 'Гудит, родимый! Я уж забыл, как стены выглядят. Держи бинты, пригодятся.' },
    { id: 'scout', name: 'Разведка боем', text: 'Сходи на Окраину, глянь, что там творится, и вернись живым. Мне нужен глаз.', goal: { type: 'extract', loc: 'forest' }, reward: { money: 500, items: [['a9', 40]] },
      done: 'Вернулся на своих двоих, уже хорошо. Глаз у тебя есть, теперь и патроны будут.' },
    { id: 'ambush', name: 'Место засады', text: 'Колонна, в которой ты ехал, шла не просто так. У командира был планшет, я слышал о нём по рации. Найди тайник у места засады на Окраине и принеси планшет мне.', goal: { type: 'story', k: 0 }, reward: { money: 2000, items: [['medkit', 1]] },
      done: 'Так… маршрут до военной базы и пометка: «Груз „Сокол“. Не допустить потери любой ценой». Твой позывной, сынок. В совпадения я не верю. И засаду вам готовили: кто-то знал маршрут.' },
    { id: 'bench', name: 'Верстак', text: 'Руки без инструмента — пустые. Собери верстак, будем мастерить.', goal: { type: 'build', m: 'workbench', l: 1 }, reward: { money: 400, items: [['tape', 2]] },
      done: 'Вот это дело. На изоленте, сынок, полстраны держится. Бери, не жалко.' },
    { id: 'aid', name: 'Аптечка на чёрный день', text: 'Принеси спирт и пару бинтов. Медпункт сам себя не соберёт.', goal: { type: 'fetch', items: { alcohol: 2, bandage: 3 } }, reward: { money: 600, items: [['medkit', 1]] },
      done: 'Спирт на раны, я сказал. Ну, почти весь. А это тебе, собрал по карманам.' },
    { id: 'purge', name: 'Чистка промзоны', text: 'Бандиты на промзоне совсем обнаглели. Убери пятерых.', goal: { type: 'kill', loc: 'zone', n: 5 }, reward: { money: 1200, items: [['vest1', 1]] },
      done: 'Пятеро, и ни царапины? Врёшь ведь. Надень броню, в другой раз может не повезти.' },
    { id: 'pump', name: 'Живая вода', text: 'Воды осталось на два дня. На Промзоне старый водовод, он идёт прямо под нами. Открой три вентиля, и пойдёт самотёком. Скрипят они громко, так что не зевай.',
      goal: { type: 'do', loc: 'zone', n: 3, text: 'Открыть вентили водовода', step: { spr: 'q_valve', after: 'q_valve_on', act: 'Открыть вентиль', work: 'Кручу вентиль…', t: 4, loud: 220 } }, reward: { money: 1500, items: [['water', 3], ['stew', 3]] },
      done: 'Слышишь, капает? Нет, не крыша. Из крана! Сегодня чай пьём без экономии.' },
    { id: 'foreman', name: 'Голова Бригадира', text: 'Бригадир — главный у них. Пока он жив, покоя не будет.', goal: { type: 'boss', loc: 'zone', n: 1 }, reward: { money: 3000, items: [['pack2', 1]] },
      done: 'Без головы и руки притихнут. Рюкзак его людей, крепкий. Теперь твой.' },
    { id: 'tracks', name: 'Конец ветки', text: 'Перехватил разговор: по железке бандитам гонят бронепоезд. Дойдёт сюда, и нам конец. Заложи две шашки на рельсы и отбегай, фитиль короткий.', give: 'Шашки в схроне. Не урони.',
      goal: { type: 'do', loc: 'rail', n: 2, text: 'Взорвать пути', step: { spr: 'q_rail', after: 'q_charge', act: 'Заложить шашку', work: 'Закладываю шашку…', t: 4, item: 'qcharge', on: 'rail', boom: 7 } }, reward: { money: 3000, items: [['grenade', 4], ['a545', 60]] },
      done: 'Аж кружка подпрыгнула! Теперь их бронепоезд ржаветь будет. А вот вагон связи на станции остался, туда мы ещё заглянем.' },
    { id: 'cipher', name: 'Позывной «Сокол»', text: 'На станции застрял вагон связи. Если там остался шифроблокнот, прочтём, что было на планшете. Там Машинист шастает, осторожно. Блокнот неси мне.', goal: { type: 'story', k: 1 }, reward: { money: 4000, items: [['pso', 1]] },
      done: 'Расшифровал. «Сокол» — это кейс. И твой позывной, сынок: груз записали на тебя, а тебе не сказали. Колонну сдал свой: штаб ЧВК договорился с Полковником. Кейс сейчас на военной базе. Прицел возьми, пригодится.' },
    { id: 'switchman', name: 'Стрелочник', text: 'На станции засел Машинист, швыряет гранаты во всё, что движется. Останови его.', goal: { type: 'boss', loc: 'rail', n: 1 }, reward: { money: 3500, items: [['grenade', 3]] },
      done: 'Конечная, поезд дальше не идёт. Гранаты его, вернём по адресу.' },
    { id: 'kira', name: 'Свои не бросают', text: 'Поймал слабый сигнал из Города. Это Кира, связистка из твоей колонны. Живая! Прячется там с самой засады. Найди её и выведи, одна она не дойдёт. Брони на ней нет: одна пуля, и всё.',
      goal: { type: 'escort', loc: 'city', who: 'kira', text: 'Вывести Киру живой' }, reward: { money: 4000, items: [['reddot', 1], ['medkit', 2]] }, who: 'kira',
      done: 'Я думала, из колонны никого не осталось. Спасибо, что пришёл. Возьми прицел, я берегла его для своих. Рацией теперь займусь я.' },
    { id: 'radio', name: 'Голос в эфире', text: 'Кира говорит, на Военной базе стоит целая радиостанция, только без питания. Оттащи туда генератор, запусти и держись, пока она не выйдет в эфир. На шум сбегутся все.', give: 'Генератор в схроне. Тяжёлый, зараза, лишнего не бери.',
      goal: { type: 'do', loc: 'military', text: 'Запустить радиостанцию', steps: [
        { spr: 'q_radio', act: 'Подключить генератор', work: 'Подключаю генератор…', t: 5, item: 'qgen', loud: 160, say: 'Кира: «Вижу питание! Теперь включай передатчик, я подхвачу.»' },
        { spr: 'q_radio_gen', after: 'q_radio_on', stay: true, act: 'Включить передатчик', work: 'Включаю передатчик…', t: 2, hold: 40, wave: 3, loud: 700, light: '90,220,130', holdT: 'Передача', say: 'Кира: «Пошёл сигнал! Сорок секунд, не дай им подойти к станции!»' }] },
      reward: { money: 6000, items: [['a545bp', 60], ['stim', 2]] }, who: 'kira',
      done: 'Нам ответили! Слышишь? Там, снаружи, есть живые. Они спросили наш позывной, и я сказала: «Сокол».' },
    { id: 'colonel', name: 'Последний приказ', text: 'Полковник с военной базы — самый опасный из них. Справишься с ним — справишься с кем угодно.', goal: { type: 'boss', loc: 'military', n: 1 }, reward: { money: 6000, items: [['akm', 1], ['pso', 1]] },
      done: 'Значит, всё. Он ведь меня когда-то в сержанты произвёл… Забирай автомат, заслужил. Но кейс его ещё там.' },
    { id: 'falcon', name: 'Последний рейс', text: 'Полковника больше нет, но кейс ещё на базе. Это наш билет отсюда. Забери «Сокол» и уходи живым. Кейс сразу ко мне.', goal: { type: 'story', k: 2 }, reward: { money: 10000, items: [['vest3', 1], ['svd', 1]] },
      done: 'Вот он, твой тёзка. И наш билет. За эти документы штаб отдаст что угодно. Теперь торговаться будем мы! Броня и винтовка твои, лучшее, что у меня было.' },
    { id: 'signal', name: 'Условный знак', text: 'Штаб готов говорить о кейсе. Их катер подойдёт к Порту ночью и будет ждать знака: три огня на причалах. Зажги их. Только огонь увидят не одни они.', give: 'Факелы в схроне.',
      goal: { type: 'do', loc: 'port', n: 3, night: true, text: 'Зажечь сигнальные огни', step: { spr: 'q_fire', after: 'q_fire_on', act: 'Зажечь огонь', work: 'Разжигаю…', t: 4, item: 'qflare', on: 'shore', loud: 380, wave: 1, light: '255,120,60' } }, reward: { money: 12000, items: [['helm4', 1], ['a762bp', 60]] },
      done: 'Видел? С моря три раза мигнули. Придут говорить, и говорить будут с нами. Садись, Сокол, сегодня чай наливаю я.' },
  ],
  trader: [
    { id: 'stew', name: 'Первая сделка', text: 'Ты новенький? Принеси пару банок тушёнки — проверю, что ты не трепло.', goal: { type: 'fetch', items: { stew: 2 } }, reward: { money: 400 },
      done: 'Не трепло. Приятно иметь дело. Деньги перевёл, банки уже открыл.' },
    { id: 'wiring', name: 'Проводка', text: 'Мне нужны провода и изолента. Много. Ну, сколько найдёшь — нет, ровно столько.', goal: { type: 'fetch', items: { wires: 3, tape: 2 } }, reward: { money: 900, items: [['a545', 30]] },
      done: 'Ровно столько. Считать умеешь, это редкость. Патроны сверху, за точность.' },
    { id: 'rivals', name: 'Конкуренты', text: 'Бандиты с Окраины перехватывают мои посылки. Трое — и мы в расчёте.', goal: { type: 'kill', loc: 'forest', n: 3 }, reward: { money: 1000, items: [['pack1', 1]] },
      done: 'Посылки снова доходят. Одна как раз для тебя: сумка. Почти не ношеная.' },
    { id: 'caches', name: 'Закладки', text: 'Есть три свёртка и три тайника в Городе. Разложи и уходи. Что внутри, тебе знать не надо. И не нюхай.', give: 'Свёртки уже в схроне.',
      goal: { type: 'do', loc: 'city', n: 3, text: 'Разложить свёртки по тайникам', step: { spr: 'q_cache', after: 'q_cache_on', act: 'Спрятать свёрток', work: 'Прячу свёрток…', t: 3, item: 'qparcel' } }, reward: { money: 2200, items: [['tlight', 1]] },
      done: 'Клиенты довольны, вопросов нет. Ладно, скажу: там был чай. Настоящий, цейлонский. Знаешь, сколько он теперь стоит?' },
    { id: 'iron', name: 'Железо', text: 'Покупатель ищет видеокарту и аккумулятор. Не спрашивай зачем.', goal: { type: 'fetch', items: { gpu: 1, battery: 1 } }, reward: { money: 4500 },
      done: 'Работает! Он сказал, что будет играть. В такое время. Уважаю.' },
    { id: 'sniper', name: 'Лесной стрелок', text: 'Лесник на Окраине снимает моих курьеров с трёхсот шагов. Убери его.', goal: { type: 'boss', loc: 'forest', n: 1 }, reward: { money: 2500, items: [['sks', 1]] },
      done: 'Курьеры пьют за твоё здоровье. Карабин тебе, у меня от него глаз дёргается.' },
    { id: 'gold', name: 'Золотая лихорадка', text: 'Цепи. Золотые. Две штуки. Плачу больше, чем на прилавке.', goal: { type: 'fetch', items: { chain: 2 } }, reward: { money: 2600, items: [['vest2', 1]] },
      done: 'Блестят! На зуб попробовал, настоящие. Бронежилет в придачу, чтобы ты и дальше носил мне красоту.' },
    { id: 'tapes', name: 'Скрытая камера', text: 'В Торговом центре остались записи с камер. На них я, и мне это не нравится. Включи щиток, доберись до сервера на другом конце и сотри всё. Пока стирается, никого не подпускай.',
      goal: { type: 'do', loc: 'mall', text: 'Стереть записи с камер', steps: [
        { spr: 'q_panel', after: 'q_panel_on', act: 'Включить щиток', work: 'Включаю питание…', t: 3, loud: 160, light: '120,230,140', say: 'Барахольщик: «Свет есть. Теперь ищи сервер, он на другом конце, иди по стрелке.»' },
        { spr: 'q_server', after: 'q_server_on', act: 'Стереть записи', work: 'Запускаю удаление…', t: 2, hold: 25, wave: 2, loud: 450, light: '90,180,255', holdT: 'Стираю', say: 'Барахольщик: «Пошло! Сработала сирена, встречай гостей.»' }] }, reward: { money: 5000, items: [['laser', 1]] },
      done: 'Нет записи, нет и Барахольщика. Что я там делал? Примерял шубу. Всё, забыли.' },
    { id: 'jack', name: 'Карточный долг', text: 'Валет в Городе мне должен. Долг он уже не вернёт, так что верни мне его голову.', goal: { type: 'boss', loc: 'city', n: 1 }, reward: { money: 3500, items: [['sup', 1]] },
      done: 'Карта бита. Глушитель тебе. Почти новый. Нет, правда новый.' },
    { id: 'secrets', name: 'Чужие секреты', text: 'Есть покупатель на информацию. Пара жёстких дисков и смартфон — и я не спрашиваю, чьи они.', goal: { type: 'fetch', items: { hdd: 2, phone: 1 } }, reward: { money: 5500, items: [['stim', 1]] },
      done: 'Покупатель в восторге. На одном диске только рецепты солений, но он и за них заплатил.' },
    { id: 'beacons', name: 'Огни фарватера', text: 'Мой катер третью ночь не может войти в Порт: навигационные огни погасли. Поменяй две лампы на причалах, и товар пойдёт.', give: 'Лампы в схроне. Стеклянные, между прочим.',
      goal: { type: 'do', loc: 'port', n: 2, text: 'Починить навигационные огни', step: { spr: 'q_buoy', after: 'q_buoy_on', act: 'Поменять лампу', work: 'Меняю лампу…', t: 5, item: 'qlamp', on: 'shore', loud: 180, light: '90,220,255' } }, reward: { money: 4500, items: [['repkit', 1], ['energy', 3]] },
      done: 'Катер вошёл как по маслу. Рулевой передаёт привет и энергетик. Много энергетика.' },
    { id: 'bosun', name: 'Мокрое дело', text: 'Боцман в порту перекрыл мне контрабанду. Он здоровый, бери патронов побольше.', goal: { type: 'boss', loc: 'port', n: 1 }, reward: { money: 4000, items: [['vest2', 1]] },
      done: 'Концы в воду. Порт дышит свободно, и я вместе с ним.' },
    { id: 'antiques', name: 'Антиквариат', text: 'Один коллекционер сходит с ума по старине. Икона и самовар — и он не торгуется.', goal: { type: 'fetch', items: { icon: 1, samovar: 1 } }, reward: { money: 14000, items: [['helm4', 1]] },
      done: 'Коллекционер плакал. Я тоже, когда считал свою долю. Держи «Алтын», тоже почти антиквариат.' },
    { id: 'warning', name: 'Последнее предупреждение', text: 'Хозяин Торгового центра думает, что за охраной он как за стеной. Убери всю его охрану за один заход, а самого не трогай. Живой и напуганный он платит, а мёртвый нет. Умрёт он, и сделки не будет.',
      goal: { type: 'crew', loc: 'mall', text: 'Убить охрану Хозяина, а его оставить живым' }, reward: { money: 6000, items: [['stim', 2], ['a762bp', 40]] },
      done: 'Звонил мне. Голос дрожит, зовёт по имени-отчеству, а я ведь не представлялся. Заплатил за три месяца вперёд. Вот твоя доля.' },
    { id: 'owner', name: 'Смена владельца', text: 'Торговый центр будет моим. Осталось убрать Хозяина.', goal: { type: 'boss', loc: 'mall', n: 1 }, reward: { money: 5000, items: [['gpu', 1]] },
      done: 'Теперь у меня есть эскалатор! Не работает, но мой. Ты лучший, с кем я имел дело.' },
  ],
};
const GIVER = { ded: { n: 'Дед', to: 'Деду', by: 'Дедом', gen: 'Деда' }, trader: { n: 'Барахольщик', to: 'Барахольщику', by: 'Барахольщиком по рации', gen: 'Барахольщика' } };

// ---------- Что открывается в продаже ----------
// id задания: товары Барахольщика (TRADER в data.js), на витрине их не видно, пока оно не сдано. Чего здесь нет — продаётся сразу.
// Не закрывать то, что нужно для построек (PARTS) и для целей «принести»: задания встанут
const SHOP_OPEN = {
  stew: ['kedr', 'grenade'],
  wiring: ['tlight', 'tlight_p', 'comp_p', 'comp_smg'],
  rivals: ['aps', 'mp133', 'helm1'],
  caches: ['grip', 'mag_p', 'mag_smg'],
  iron: ['ak74', 'reddot'],
  sniper: ['sks', 'comp_r'],
  gold: ['vest2', 'helm2'],
  tapes: ['laser', 'laser_p', 'cobra'],
  jack: ['sup', 'sup_p', 'sup_smg', 'sup_r'],
  secrets: ['key_city', 'key_port', 'key_rail', 'key_mall', 'key_military'],
  beacons: ['rpk', 'mag_mg', 'comp_mg'],
  bosun: ['pack3'],
  antiques: ['helm3'],
  owner: ['vest3'],
  foreman: ['pack2'],
  cipher: ['pso'],
  switchman: ['akm', 'extmag', 'comp'],
  colonel: ['svd', 'mag_r'],
};
const SHOP_LOCK = {}; // товар: [кто даёт задание, само задание]
for (const g in QUESTS) for (const q of QUESTS[g]) for (const id of SHOP_OPEN[q.id] || []) SHOP_LOCK[id] = [g, q];
// почему товар ещё не продаётся; пусто — продаётся
function shopLocked(id) { const L = SHOP_LOCK[id]; return L && !qState(L[0]).done[L[1].id] ? `Появится после задания ${GIVER[L[0]].gen} «${L[1].name}»` : ''; }
const opensText = q => SHOP_OPEN[q.id] ? `<p class="opn">Откроет в продаже: ${SHOP_OPEN[q.id].map(id => ITEMS[id].name).join(', ')}</p>` : '';

// ---------- Состояние ----------
// SAVE.q[кто] = { done: {id: 1}, cur: id взятого, active, prog }. Раньше хранился номер в списке (i): порядок с тех пор поменялся, номера переводятся в id
const OLD_ORDER = {
  ded: ['light', 'scout', 'bench', 'aid', 'purge', 'foreman', 'switchman', 'colonel'],
  trader: ['stew', 'wiring', 'rivals', 'iron', 'gold', 'sniper', 'jack', 'bosun', 'owner', 'secrets', 'antiques'],
};
function qState(g) {
  SAVE.q = SAVE.q || {}; const st = SAVE.q[g] = SAVE.q[g] || { done: {}, cur: null, active: false, prog: 0 };
  if (!st.done) {
    st.done = {}; for (const id of OLD_ORDER[g].slice(0, st.i)) st.done[id] = 1;
    st.cur = st.active ? OLD_ORDER[g][st.i] || null : null; if (!st.cur) { st.active = false; st.prog = 0; } delete st.i;
  }
  // сюжетные рейды раньше засчитывались сами: пройденные главы считаются сданными
  if (g === 'ded') STORY.forEach((s, k) => { if ((SAVE.story || 0) > k) st.done[s.id] = 1; });
  return st;
}
const questDoneN = g => Object.keys(qState(g).done).length;
// взятое задание, а если не взято — следующее доступное
function curQuest(g) { const st = qState(g); return QUESTS[g].find(q => st.active ? q.id === st.cur : !st.done[q.id]); }
const goalN = q => q.goal.n || (q.goal.steps ? q.goal.steps.length : 1);
const stepOf = (q, st) => q.goal.steps ? q.goal.steps[st.prog] : q.goal.step;
function questReady(g) {
  const q = curQuest(g), st = qState(g); if (!q || !st.active) return false;
  const G = q.goal;
  if (G.type === 'fetch') return Object.entries(G.items).every(([k, v]) => homeCount(k) >= v);
  if (G.type === 'story') return homeCount(STORY[G.k].item) > 0;
  if (G.type === 'build') return SAVE.modules[G.m] >= G.l;
  return st.prog >= goalN(q);
}
function questMark(g) { const q = curQuest(g); return !!q && (!qState(g).active || questReady(g)); }
function goalText(q, st) {
  const G = q.goal, p = st ? st.prog : 0;
  if (G.type === 'kill') return `Убить бандитов (${LOCATIONS[G.loc].name}): ${p}/${G.n}`;
  if (G.type === 'boss') return `Убить босса ${BOSSES[G.loc].name} (${LOCATIONS[G.loc].name}): ${p}/${G.n}`;
  if (G.type === 'extract') return `Выбраться живым с локации ${LOCATIONS[G.loc].name}: ${p ? 'да' : 'нет'}`;
  if (G.type === 'story') { const s = STORY[G.k]; return `Вынести и отдать Деду «${ITEMS[s.item].name}» (${LOCATIONS[s.loc].name}): ${st && homeCount(s.item) ? 'да' : 'нет'}`; }
  if (G.type === 'escort' || G.type === 'crew') return `${G.text} (${LOCATIONS[G.loc].name}): ${p ? 'да' : 'нет'}`;
  if (G.type === 'do') return `${G.text} (${LOCATIONS[G.loc].name}): ${p}/${goalN(q)}`;
  if (G.type === 'build') return `Построить ${MODULES[G.m].name} ур. ${G.l}: ${SAVE.modules[G.m] >= G.l ? 'да' : 'нет'}`;
  return 'Принести на базу: ' + Object.entries(G.items).map(([k, v]) => `${ITEMS[k].name} ${Math.min(homeCount(k), v)}/${v}`).join(', ');
}
// строка задания в HUD: в рейде — что делать прямо сейчас
function questLine(g) {
  const q = curQuest(g), st = qState(g), G = q.goal, n = goalN(q);
  if (G.type === 'story' && S.kind === 'raid') { const n = ITEMS[STORY[G.k].item].name; return `• ${q.name}: ` + (invCount(SAVE.backpack, STORY[G.k].item) ? `«${n}» у тебя, неси Деду` : `найди «${n}» (синяя стрелка)`); }
  if (questReady(g)) return `• ${q.name}: готово, вернись к ${GIVER[g].to}`;
  if (S.kind === 'raid' && G.type === 'do') { const h = S.hold; return `• ${q.name}: ` + (h && h.g === g ? (holdNear() ? `удержи точку, ${Math.ceil(h.dur - h.t)} с` : 'вернись к точке!') : `${stepOf(q, st).act.toLowerCase()} ${st.prog}/${n}`); }
  if (S.kind === 'raid' && G.type === 'escort') return `• ${q.name}: ` + (S.friend && !S.friend.hidden ? S.friend.stay ? 'Кира ждёт, вернись за ней' : 'веди к выходу и береги' : 'найди и поговори');
  if (S.kind === 'raid' && G.type === 'crew') { const n = crewLeft().length; return `• ${q.name}: ` + (n ? `охраны осталось ${n}, ${BOSSES[S.loc].name} нужен живым` : `охраны нет. Уходи, ${BOSSES[S.loc].name} нужен живым`); }
  return `• ${q.name}: ${goalText(q, st).split(': ').pop()}`;
}
function rewardText(q) { return [q.reward.money ? q.reward.money + ' ₽' : '', ...(q.reward.items || []).map(([k, n]) => `${ITEMS[k].name}${n > 1 ? ' x' + n : ''}`)].filter(Boolean).join(', '); }
// сюжетный рейд k открыт, пока его задание взято, а предмет ещё не принесён
const storyDone = k => (SAVE.story || 0) > k;
const storyOpen = k => { const q = curQuest('ded'); return !!q && qState('ded').active && q.goal.type === 'story' && q.goal.k === k && !questReady('ded'); };
// почему рейд закрыт
function storyWhy(k) {
  const q = curQuest('ded'), s = STORY[k];
  if (q && q.id === s.id) return qState('ded').active ? `«${ITEMS[s.item].name}» уже у тебя. Отдай Деду.` : `Возьми у Деда задание «${s.name}».`;
  return `Откроется после задания Деда «${QUESTS.ded[QUESTS.ded.findIndex(x => x.id === s.id) - 1].name}».`;
}

function questHTML(g) {
  const st = qState(g), q = curQuest(g), Q = QUESTS[g];
  if (!q) return `<p class="ok">Все задания ${GIVER[g].gen} выполнены.</p>`;
  let h = `<div class="quest"><b>${q.name}</b> <small class="dim">${questDoneN(g) + 1}/${Q.length}</small><p class="radio">${q.text}</p><p>Цель: ${goalText(q, st.active ? st : null)}</p>${carryHTML(q, st)}<p>Награда: ${rewardText(q)}</p>${opensText(q)}`;
  h += !st.active ? `<button data-a="qtake:${g}">Взять задание</button>` : `<button data-a="qdone:${g}" ${questReady(g) ? '' : 'disabled'}>${['fetch', 'story'].includes(q.goal.type) ? 'Сдать' : 'Получить награду'}</button>`;
  if (q.goal.type === 'story' && storyOpen(q.goal.k)) h += `<button data-a="gostory">Открыть карту</button><p class="dim">Рейд отмечен синей меткой на карте.</p>`;
  return h + '</div>';
}
function questTake(g) {
  const q = curQuest(g), st = qState(g); if (!q || st.active) return;
  Object.assign(st, { active: true, cur: q.id, prog: 0 }); questGear(); writeSave(); log(`Взято задание «${q.name}»`, 'acc'); if (q.give) log(`${GIVER[g].n}: «${q.give}»`, 'radio');
}
const rewardExtra = id => ITEMS[id].type === 'weapon' ? { mag: 0 } : ITEMS[id].dur ? { dur: ITEMS[id].dur } : null;
function giveReward(r) { SAVE.money = (SAVE.money || 0) + (r.money || 0); for (const [k, n] of r.items || []) giveHome(k, n, rewardExtra(k)); }
function questDone(g) {
  if (!questReady(g)) return;
  const q = curQuest(g), st = qState(g);
  if (q.goal.type === 'fetch') for (const [k, v] of Object.entries(q.goal.items)) homeTake(k, v);
  if (q.goal.type === 'story') { homeTake(STORY[q.goal.k].item, 1); SAVE.story = q.goal.k + 1; }
  giveReward(q.reward);
  st.done[q.id] = 1; Object.assign(st, { active: false, cur: null, prog: 0 }); gainExp(EXP.quest);
  if (q.id === 'kira' && S.kind === 'base') kiraHome(S.m);
  writeSave();
  const nx = curQuest(g);
  showReward({ name: q.name, who: q.who || g, live: g === 'ded', text: q.done, reward: q.reward, opens: SHOP_OPEN[q.id], next: nx ? `Следующее задание ${GIVER[g].gen}: «${nx.name}».` : '' });
}

// ---------- Окно награды ----------
const rewardQ = []; let rewardW = null; // очередь окон и то, что на экране
function showReward(w) { rewardQ.push(w); if (!rewardW) rewardNext(); }
function rewardNext() {
  const w = rewardW = rewardQ.shift(); if (!w) { rewardW = null; hideScreen(); refreshPanel(); return; }
  questComicLoad(w.name);
  const r = w.reward; TYPED.delete(w.text); SFX.tone(520, 0.12, 0.08, 'triangle'); setTimeout(() => SFX.tone(780, 0.3, 0.08, 'triangle'), 120);
  showScreen(`<div class="box rwd"><h1 class="ok">КВЕСТ ВЫПОЛНЕН</h1><p class="rwn">«${w.name}»</p>${radioCall(w.who, w.text, { live: w.live })}
    <h3>Твоя награда</h3><div class="rwg">${r.money ? `<div class="rwm"><b>+${r.money} ₽</b><small>на счёт</small></div>` : ''}${(r.items || []).map(([id, n]) => itemCell(Object.assign({ id, n }, rewardExtra(id)))).join('')}</div>
    ${(r.items || []).length ? '<p class="dim">Вещи лежат в схроне.</p>' : ''}${w.opens ? `<h3>Теперь в продаже у Барахольщика</h3><div class="rwg opn">${w.opens.map(id => itemCell(Object.assign({ id, n: 1 }, rewardExtra(id)))).join('')}</div>` : ''}${w.next ? `<p class="rwx">${w.next}</p>` : ''}<button data-a="rwok">Забрать [Пробел]</button></div>`);
}
// окно награды закрыто; name — название квеста, next — что показать дальше. Для сюжетных заданий сначала картинка-комикс (comics.js)
function rewardClosed(name, next) { questComic(name, next); }
function rewardOk() { const w = rewardW; if (!w) return; typeSkip(); $('tip').classList.add('hidden'); rewardClosed(w.name, rewardNext); }

// ---------- Вещи для задания ----------
// что ещё понадобится для оставшихся шагов: { id: сколько }
function questNeeds(q, st) {
  const o = {}, G = q.goal; if (G.type !== 'do') return o;
  for (let i = st.prog; i < goalN(q); i++) { const s = G.steps ? G.steps[i] : G.step; if (s.item) o[s.item] = (o[s.item] || 0) + 1; }
  return o;
}
// на базе: выдать вещи задания, которых не хватает (потерял в рейде — Дед с Барахольщиком найдут ещё)
function questGear() {
  for (const g in QUESTS) { const q = curQuest(g), st = qState(g); if (!q || !st.active) continue;
    for (const [id, n] of Object.entries(questNeeds(q, st))) { const k = n - homeCount(id); if (k > 0) { giveHome(id, k); log(`В схроне: ${ITEMS[id].name}${k > 1 ? ' x' + k : ''}`, 'acc'); } } }
}
const carryHTML = (q, st) => { const L = Object.entries(questNeeds(q, st.active ? st : { prog: 0 })); return L.length ? `<p>Взять с собой: ${L.map(([id, n]) => ITEMS[id].name + (n > 1 ? ' x' + n : '')).join(', ')}${st.active ? '' : ' (выдадут)'}</p>` : ''; };
// чего для заданий на loc нет в рюкзаке — предупреждение перед рейдом
function questForgot(loc) {
  const out = []; for (const g in QUESTS) { const q = curQuest(g), st = qState(g); if (!q || !st.active || q.goal.loc !== loc) continue;
    for (const [id, n] of Object.entries(questNeeds(q, st))) { const k = n - invCount(SAVE.backpack, id); if (k > 0) out.push(`${ITEMS[id].name}${k > 1 ? ' x' + k : ''}`); } }
  return out.length ? `<p class="bad">Для задания переложи из схрона в рюкзак: ${out.join(', ')}</p>` : '';
}

// ---------- Задания-действия в рейде ----------
const questNight = loc => Object.keys(QUESTS).some(g => { const q = curQuest(g); return q && qState(g).active && !questReady(g) && q.goal.loc === loc && q.goal.night; });
// подходящие клетки: достижимые, не в запертой комнате, не у входа и выхода, n штук подальше друг от друга
// from — точка прошлого шага: новая будет как можно дальше от неё, хотя бы через полкарты
function questSpots(n, on, from) {
  const m = S.m, W = m.w, sx = m.start.x / T | 0, sy = m.start.y / T | 0, seen = reach(m, sx, sy), K = m.lockedRoom, C = [];
  for (let y = 2; y < m.h - 2; y++) for (let x = 2; x < W - 2; x++) {
    if (!seen[y * W + x] || Math.hypot(x - sx, y - sy) < 16 || Math.hypot(x - S.player.x / T, y - S.player.y / T) < 7) continue;
    if (K && x >= K.x - 1 && x <= K.x + K.w && y >= K.y - 1 && y <= K.y + K.h) continue;
    if (on === 'rail' ? m.ground[y * W + x] !== '=' : on === 'shore' ? !(y >= m.h - 11 && m.ground[y * W + x] === '_') : false) continue;
    if (!on) { let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1; i++) if (solidAt(m, x + i, y + j)) { ok = false; break; } if (!ok) continue; }
    if (S.conts.some(c => Math.hypot(c.x / T - x, c.y / T - y) < 2.5) || m.extracts.some(e => Math.hypot(e.x / T - x, e.y / T - y) < 5) || m.objs.some(o => o.interact && Math.hypot(o.x / T - x, o.y / T - y) < 3)) continue;
    C.push({ x, y });
  }
  if (from) { // от FAR клеток; если таких мест нет — порог понижается
    let far = QUEST_FAR, F = []; for (; far > 0 && !F.length; far -= 5) F = C.filter(c => Math.hypot(c.x - from.tx, c.y - from.ty) >= far);
    if (F.length) C.splice(0, C.length, ...F);
  }
  const out = [];
  for (let gap = 20; out.length < n && gap >= 0; gap -= 4) for (let k = 0; k < 60 && out.length < n && C.length; k++) { const c = C[Math.random() * C.length | 0]; if (!out.includes(c) && out.every(o => Math.hypot(o.x - c.x, o.y - c.y) >= gap)) out.push(c); }
  if (on && out.length < n) out.push(...questSpots(n - out.length, null, from)); // причалы заняты — куда получится
  return out;
}
const QUEST_FAR = 40; // клеток между шагами задания (карта 84×60)
// у каждой точки бродит хотя бы один бандит, иногда двое; если рядом уже кто-то живёт — хватит его
function questGuard(o) {
  const m = S.m, seen = reach(m, m.start.x / T | 0, m.start.y / T | 0), near = S.enemies.filter(e => !e.dead && !e.pmc && Math.hypot(e.home.x - o.x, e.home.y - o.y) < 6 * T).length;
  let n = (Math.random() < 0.35 ? 2 : 1) - near; const C = [];
  for (let y = o.ty - 5; y <= o.ty + 5; y++) for (let x = o.tx - 5; x <= o.tx + 5; x++) { const d = Math.hypot(x - o.tx, y - o.ty); if (inb(m, x, y) && seen[y * m.w + x] && d >= 2 && d <= 5) C.push([x, y]); }
  for (; n > 0 && C.length; n--) { const [x, y] = C.splice(Math.random() * C.length | 0, 1)[0]; S.enemies.push(mkEnemy({ tx: x, ty: y, w: raidGun() }, 'raid')); }
}
// случайный ствол по опасности локации
function raidGun() { const D = Object.entries(DANGER[S.m.danger].w); let r = Math.random() * D.reduce((a, x) => a + x[1], 0); return D.find(v => (r -= v[1]) < 0)[0]; }
function putQuest(g, step, at) { const o = { type: 'decor', spr: step.spr, x: at.x * T + 8, y: at.y * T + 13, tx: at.x, ty: at.y, interact: 'quest', g, step }; S.m.objs.push(o); questGuard(o); if (!step.on && !step.escort) S.m.block[at.y * S.m.w + at.x] = 'o'; return o; }
function questSetup() {
  for (const g in QUESTS) {
    const q = curQuest(g), st = qState(g); if (!q || !st.active || questReady(g) || q.goal.loc !== S.loc) continue;
    const G = q.goal;
    if (G.type === 'escort') { const [at] = questSpots(1); if (at) { S.friend = Object.assign(mkChar(at.x * T + 8, at.y * T + 13, SPR.kira, 2), { g, repath: 0, spd: 1, far: 0, hidden: true, stay: true }); putQuest(g, { spr: '', act: 'Поговорить: Кира', escort: G.who }, at); } }
    if (G.type === 'crew') crewFill();
    if (G.type !== 'do') continue;
    const step = stepOf(q, st); for (const at of questSpots(G.steps ? 1 : goalN(q) - st.prog, step.on)) putQuest(g, step, at);
  }
}
// охрана босса этой локации; если на карте встала не вся — добавить рядом с ним
const crewLeft = () => S.enemies.filter(e => !e.dead && e.crew && e.crew === BOSSES[S.loc].crew);
function crewFill() {
  const m = S.m, C = BOSSES[S.loc].crew, b = S.enemies.find(e => e.boss && !e.dead); if (!b) return;
  const bx = b.x / T | 0, by = b.y / T | 0, seen = reach(m, m.start.x / T | 0, m.start.y / T | 0);
  for (let k = 0, n = C.n - crewLeft().length; k < 300 && n > 0; k++) { const x = bx + (Math.random() * 9 | 0) - 4, y = by + (Math.random() * 9 | 0) - 4; if (inb(m, x, y) && seen[y * m.w + x]) { S.enemies.push(mkEnemy({ tx: x, ty: y, w: C.w[Math.random() * C.w.length | 0], guard: S.loc }, 'raid')); n--; } }
}
const crewTask = () => S.kind === 'raid' && Object.keys(QUESTS).find(g => { const q = curQuest(g); return q && qState(g).active && q.goal.type === 'crew' && q.goal.loc === S.loc && !questReady(g); });
function crewKill(e) { // любой погибший в рейде: охранник приближает к цели, смерть босса проваливает
  const g = crewTask(); if (!g) return;
  if (e.boss) { failQuest(g, `${e.bname} погиб, а был нужен живым.`, 'Барахольщик: «Я же просил живым! Кто мне теперь платить будет? Ладно, у него найдётся сменщик. Приходи, попробуем ещё раз.»'); return; }
  if (e.crew && !crewLeft().length) log(`Охраны больше нет. Уходи, ${BOSSES[S.loc].name} нужен живым`, 'acc');
}
const crewDone = () => !!crewTask() && !crewLeft().length;
const questPrompt = o => { const i = o.step.item; return `[E] ${o.step.act}` + (i && !invCount(SAVE.backpack, i) ? ` (нужно: ${ITEMS[i].name})` : ''); };
function questUse(o) {
  const s = o.step;
  if (s.escort) { takeFriend(o); return; }
  if (s.item && !invCount(SAVE.backpack, s.item)) { log(`Нужно: ${ITEMS[s.item].name}. Возьми на базе из схрона`, 'red'); return; }
  S.search = { t: 0, dur: s.t, label: s.work, done: () => {
    if (s.item && !invTake(SAVE.backpack, s.item, 1)) return;
    if (s.after) o.spr = s.after; o.interact = null; SFX.reload();
    if (s.light) { const l = { x: o.x, y: o.y - 10, r: 74, c: s.light, gy: o.y, flick: /fire/.test(s.after) }; l.poly = lightPoly(l); S.lights.push(l); }
    if (s.loud) alertEnemies(o.x, o.y, s.loud);
    if (s.boom) { S.nades.push({ x: o.x, y: o.y, vx: 0, vy: 0, z: 0, vz: 0, fuse: s.boom, own: S.player, quest: o }); log(`Фитиль горит, ${s.boom} секунд. Отбегай!`, 'red'); }
    if (s.say) log(s.say, 'radio');
    if (s.wave) questWave(o, s.wave);
    if (s.hold) S.hold = { g: o.g, o, s, t: 0, dur: s.hold, wave: false }; else stepDone(o);
  } };
}
function stepDone(o) {
  const g = o.g, q = curQuest(g), st = qState(g); if (!q || !st.active) return;
  st.prog++; SFX.pick(); log(`Задание «${q.name}»: ${st.prog}/${goalN(q)}`, 'acc');
  if (questReady(g)) { log(`Задание «${q.name}» сделано. Выбирайся и вернись к ${GIVER[g].to}`, 'acc'); return; }
  if (q.goal.steps) { const s = stepOf(q, st); if (s.stay) Object.assign(o, { step: s, spr: s.spr, interact: 'quest' }); else { const [at] = questSpots(1, s.on, o); if (at) putQuest(g, s, at); } }
}
// бандиты сбегаются на шум: появляются вне поля зрения и идут к точке
function questWave(o, n) {
  const m = S.m, p = S.player, seen = reach(m, p.x / T | 0, p.y / T | 0);
  for (let k = 0; k < 400 && n > 0; k++) {
    const x = 1 + Math.random() * (m.w - 2) | 0, y = 1 + Math.random() * (m.h - 2) | 0, d = Math.hypot(x - o.tx, y - o.ty);
    if (!seen[y * m.w + x] || d < 17 || d > 30 || los(m, p.x, p.y - 4, x * T + 8, y * T + 8)) continue;
    const e = mkEnemy({ tx: x, ty: y, w: raidGun() }, 'raid');
    Object.assign(e, { state: 'search', last: { x: o.x, y: o.y + 6 }, wait: 0, pathN: 6000 }); S.enemies.push(e); n--;
  }
}
const holdNear = () => dist(S.player, S.hold.o) < 110;
const holdJob = () => S.hold && holdNear() ? { t: S.hold.t, dur: S.hold.dur, label: `${S.hold.s.holdT}: ${Math.ceil(S.hold.dur - S.hold.t)} с` } : null;
function updateQuest(dt) {
  const h = S.hold;
  if (h && !S.player.dead && holdNear()) {
    h.t += dt; if (!h.wave && h.t > h.dur * 0.45) { h.wave = true; questWave(h.o, h.s.wave); alertEnemies(h.o.x, h.o.y, 300); }
    if (h.t >= h.dur) { S.hold = null; stepDone(h.o); }
  }
  if (S.friend) updateFriend(S.friend, dt);
}
// спутник: идёт следом или ждёт. Бандиты целятся в героя, но шальная пуля и взрыв его убивают
function takeFriend(o) {
  S.m.objs.splice(S.m.objs.indexOf(o), 1);
  S.friend.hidden = S.friend.stay = false;
  S.bubbles.push({ c: S.friend, t: 3.5, text: 'Сокол?! Живой! Веди, я за тобой.' }); SFX.pick(); log('Кира идёт за тобой. [E] рядом с ней: ждать или идти следом', 'acc');
}
const friendNear = () => { const f = S.friend; return !!f && !f.dead && !f.stay && dist(f, S.player) < 140; }; // рядом и уйдёт вместе с героем
function friendOrder() { const f = S.friend; f.stay = !f.stay; f.far = 0; f.path = null; S.bubbles.push({ c: f, t: 2, text: f.stay ? 'Жду здесь.' : 'Иду!' }); SFX.click(); }
// любое попадание — пуля бандита, своя или граната — и задание провалено: его надо взять у Деда заново
function friendHit(f, b) {
  f.dead = true; f.hp = 0; SFX.hit(); bloodDecal(S.ground, f.x, f.y - 3, true);
  S.m.objs = S.m.objs.filter(o => !(o.step && o.step.escort));
  failQuest(f.g, b.gun === 'grenade' ? 'Кира погибла от взрыва.' : b.team === 0 ? 'Ты попал в Киру.' : 'Киру застрелили.', 'Дед: «Не уберегли… Возвращайся. Возьмёшь задание у меня и пройдёшь заново.»');
}
// провал: задание снимается, его надо взять заново
function failQuest(g, why, radio) { const q = curQuest(g); Object.assign(qState(g), { active: false, cur: null, prog: 0 }); questFail(q.name, why); log(radio, 'radio'); }
// крупная надпись посреди экрана
let failT = 0;
function questFail(name, why) {
  const el = $('qfail'); el.innerHTML = `<b>МИССИЯ ПРОВАЛЕНА</b><span>«${name}». ${why}</span>`; el.classList.remove('hidden');
  SFX.tone(220, 0.5, 0.12, 'sawtooth', 90); clearTimeout(failT); failT = setTimeout(() => el.classList.add('hidden'), 5000);
}
function updateFriend(f, dt) {
  const p = S.player, d = dist(f, p); f.repath -= dt; f.moving = false; if (f.dead) return;
  if (f.stay) { f.aim = Math.atan2(p.y - f.y, p.x - f.x); return; }
  if (d > 24) { goTo(f, p.x, p.y, d > 60 ? 104 : 64, dt); f.anim += dt * (d > 60 ? 12 : 8); if (f.walkA != null) f.aim = f.walkA; } else f.aim = Math.atan2(p.y - f.y, p.x - f.x);
  f.far = d > 260 ? f.far + dt : 0; if (f.far > 5) { f.x = p.x; f.y = p.y; f.path = null; f.far = 0; } // застряла — догоняет
}
// Кира поселилась в бункере, у рации
function kiraHome(m) { if (!qState('ded').done.kira || m.objs.some(o => o.interact === 'kira')) return; OBJ.q_kira = SPR.kira.front[0]; m.objs.push({ type: 'decor', spr: 'q_kira', x: 34 * T + 8, y: 16 * T + 12, tx: 34, ty: 16, interact: 'kira' }); }
const KIRA_LINES = ['Тише, ловлю волну. Кто-то живой на 146-й.', 'Дед храпит так, что эфир глушит.', 'Если услышишь меня в рейде, слушай внимательно. Два раза не повторяю.', 'Кот спит на передатчике. Зато тёплый.'];
function kiraTalk() { log(`Кира: «${KIRA_LINES[(S.kiraN = (S.kiraN || 0) + 1) % KIRA_LINES.length]}»`, 'radio'); }
