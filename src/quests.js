// Задания: список, проверка целей и задания-действия в рейде (поставить, запустить, вывести человека).

// goal.type: fetch — принести на базу, kill, boss, extract, build,
//   siege — оборона базы (siege.js), train — бронепоезд (train.js), captive — побег из плена (captive.js), sniper — прикрыть Деда с крыши (sniper.js), final — прорыв с отрядом (final.js),
//   do — сделать на локации (goal.step одинаковый n раз или goal.steps по порядку), escort — найти человека (FRIENDS[who]) и вывести с собой, hunt — прийти на встречу, отбиться от засады и убить того, кто есть только в этом задании (HUNT[who]), crew — убить охрану босса, а его самого оставить живым и уйти, story — вынести предмет из сюжетного рейда STORY[k] и отдать
// Шаг: spr/after — спрайт до и после, act — подсказка, work — подпись полосы, t — секунд работы, item — тратится из рюкзака,
//   on — где стоит (rail — на рельсах, shore — на причале, wall — снаружи у стены дома, room — внутри у стены, без on — на открытом месте, но не на дороге; flat — в самой стене, пройти не мешает; w — ширина в клетках; spot — на местах самой карты, m.spots: { id, x, y, spr, after, act }; какие уже сделаны, помнит st.got), hold — сколько секунд потом держать точку, wave — сколько бандитов прибежит,
//   boom — взрыв через столько секунд, light — чем светит после, end — слова, когда точка удержана, loud — на сколько слышно, stay — на том же месте, что и прошлый шаг
// call — чья рация звучит перед текстом задания: [кто, слова]
// goal.night — рейд ночью, goal.quiet — провал, если поднимут тревогу (quietTick)
// id не менять: по ним в сохранении помнится, что сдано. done — слова при сдаче, who — кто их говорит
const QUESTS = {
  ded: [
    { id: 'light', name: 'Свет в конце', text: 'Без света мы тут как кроты. Запусти генератор — канистра и провода у тебя в рюкзаке.', goal: { type: 'build', m: 'generator', l: 1, hint: 'почини генератор, нужны канистра и 2 провода (в рюкзаке или схроне)' }, reward: { money: 300, items: [['bandage', 3]] },
      done: 'Гудит, родимый! Я уж забыл, как стены выглядят. Держи бинты, пригодятся.' },
    { id: 'scout', name: 'Разведка боем', text: 'Сходи на Окраину, глянь, что там творится, и вернись живым. Мне нужен глаз.', goal: { type: 'extract', loc: 'forest' }, reward: { money: 500, items: [['a9', 40]] },
      done: 'Вернулся на своих двоих, уже хорошо. Глаз у тебя есть, теперь и патроны будут.' },
    { id: 'ambush', name: 'Место засады', text: 'Колонна, в которой ты ехал, шла не просто так. У командира был планшет, я слышал о нём по рации. Найди на Окраине место засады, обыщи машину командира и принеси планшет мне.', goal: { type: 'story', k: 0 }, reward: { money: 2000, items: [['medkit', 1]] },
      done: 'Так… маршрут до военной базы и пометка: «Груз „Сокол“. Не допустить потери любой ценой». Твой позывной, сынок. В совпадения я не верю. И засаду вам готовили: кто-то знал маршрут.' },
    { id: 'bench', name: 'Верстак', text: 'Руки без инструмента — пустые. Собери верстак, будем мастерить.', goal: { type: 'build', m: 'workbench', l: 1 }, reward: { money: 400, items: [['tape', 2]] },
      done: 'Вот это дело. На изоленте, сынок, полстраны держится. Бери, не жалко.' },
    { id: 'aid', name: 'Аптечка на чёрный день', text: 'Принеси спирт и пару бинтов. Медпункт сам себя не соберёт.', goal: { type: 'fetch', items: { alcohol: 2, bandage: 3 } }, reward: { money: 600, items: [['medkit', 1]] },
      done: 'Спирт на раны, я сказал. Ну, почти весь. А это тебе, собрал по карманам.' },
    { id: 'purge', name: 'Чистка промзоны', text: 'Бандиты на промзоне совсем обнаглели: три схрона со стволами натаскали, скоро к нам пойдут. Я тот двор с закрытыми глазами обойду и всё пожгу. А вот обратно без прикрытия не выйду. Сядешь на крышу с моей винтовкой?', goal: { type: 'sniper', loc: 'sniper' }, reward: { money: 2000, items: [['vest1', 1]] },
      give: 'Винтовка моя, армейская, пристреляна. Кто на крыше блеснёт стеклом, того бей первым. А я по низу.',
      done: 'Три костра, и я на своих ногах. Глаз у тебя верный. Надень броню, в другой раз на крышу могут и не пустить.' },
    { id: 'pump', name: 'Живая вода', text: 'Воды осталось на два дня. На Промзоне старый водовод, он идёт прямо под нами. Открой три вентиля, и пойдёт самотёком. Скрипят они громко, так что не зевай.',
      goal: { type: 'do', loc: 'zone', n: 3, text: 'Открыть вентили водовода', step: { spr: 'q_valve', after: 'q_valve_on', act: 'Открыть вентиль', work: 'Кручу вентиль…', t: 4, on: 'wall', loud: 220 } }, reward: { money: 1500, items: [['water', 3], ['stew', 3]] },
      done: 'Слышишь, капает? Нет, не крыша. Из крана! Сегодня чай пьём без экономии.' },
    { id: 'foreman', name: 'Голова Бригадира', text: 'Бригадир — главный у них. Пока он жив, покоя не будет.', goal: { type: 'boss', loc: 'zone', n: 1 }, reward: { money: 3000, items: [['pack2', 1]] },
      done: 'Без головы и руки притихнут. Рюкзак его людей, крепкий. Теперь твой.' },
    { id: 'tracks', name: 'Конец ветки', text: 'Перехватил разговор: по железке бандитам гонят бронепоезд. Дойдёт сюда, и нам конец. Ведёт его Машинист. У водокачки поезд сбавляет ход, там и запрыгнешь на хвост. Пройди по вагонам до паровоза, сунь шашку под тендер и прыгай.', give: 'Шашка у тебя за пазухой. Не урони.',
      goal: { type: 'train', loc: 'train' }, reward: { money: 5000, items: [['grenade', 4], ['a545', 60]] },
      done: 'Аж кружка подпрыгнула! Был бронепоезд, стал металлолом. Конечная, дальше не идёт. А вот вагон связи на станции остался, туда мы ещё заглянем.' },
    { id: 'cipher', name: 'Позывной «Сокол»', text: 'На станции застрял вагон связи. Если там остался шифроблокнот, прочтём, что было на планшете. Там ещё шастают путейцы Машиниста, осторожно. Блокнот неси мне.', goal: { type: 'story', k: 1 }, reward: { money: 4000, items: [['pso', 1]] },
      done: 'Расшифровал. «Сокол» — это кейс. И твой позывной, сынок: груз записали на тебя, а тебе не сказали. Колонну сдал свой: штаб ЧВК договорился с Полковником. Кейс сейчас на военной базе. Прицел возьми, пригодится.' },
    { id: 'kira', name: 'Свои не бросают', text: 'Поймал слабый сигнал из Города. Это Кира, связистка из твоей колонны. Живая! Прячется там с самой засады. Найди её и выведи, одна она не дойдёт. Брони на ней нет: одна пуля, и всё.',
      goal: { type: 'escort', loc: 'city', who: 'kira', text: 'Вывести Киру живой' }, reward: { money: 4000, items: [['reddot', 1], ['medkit', 2]] }, who: 'kira',
      done: 'Я думала, из колонны никого не осталось. Спасибо, что пришёл. Возьми прицел, я берегла его для своих. Рацией теперь займусь я.' },
    { id: 'radio', name: 'Голос в эфире', text: 'Кира говорит, на Военной базе стоит целая радиостанция, только без питания. Оттащи туда генератор, запусти и держись, пока она не выйдет в эфир. На шум сбегутся все.', give: 'Генератор в схроне. Тяжёлый, зараза, лишнего не бери.',
      goal: { type: 'do', loc: 'military', text: 'Запустить радиостанцию', steps: [
        { spr: 'q_radio', w: 3, act: 'Подключить генератор', work: 'Подключаю генератор…', t: 5, item: 'qgen', loud: 160, say: 'Кира: «Вижу питание! Теперь включай передатчик, я подхвачу.»' },
        { spr: 'q_radio_gen', w: 3, after: 'q_radio_on', stay: true, act: 'Включить передатчик', work: 'Включаю передатчик…', t: 2, hold: 40, wave: 3, loud: 700, light: '90,220,130', holdT: 'Передача', say: 'Кира: «Пошёл сигнал! Сорок секунд, не дай им подойти к станции!»' }] },
      reward: { money: 6000, items: [['a545bp', 60], ['stim', 2]] }, who: 'kira',
      done: 'Нам ответили! Слышишь? Там, снаружи, есть живые. Они спросили наш позывной, и я сказала: «Сокол».' },
    { id: 'colonel', name: 'Последний приказ', text: 'Полковник с военной базы — самый опасный из них. Справишься с ним — справишься с кем угодно.', goal: { type: 'boss', loc: 'military', n: 1 }, reward: { money: 6000, items: [['akm', 1], ['pso', 1]] },
      done: 'Значит, всё. Он ведь меня когда-то в сержанты произвёл… Забирай автомат, заслужил. Но кейс его ещё там.' },
    { id: 'falcon', name: 'Последний рейс', text: 'Полковника больше нет, но кейс ещё на базе: лежит в сейфе у него в кабинете. Это наш билет отсюда. Забери кейс и уходи живым. И сразу ко мне.', goal: { type: 'story', k: 2 }, reward: { money: 10000, items: [['vest3', 1], ['svd', 1]] },
      done: 'Вот он, твой тёзка. И наш билет. За эти документы штаб отдаст что угодно. Теперь торговаться будем мы! Броня и винтовка твои, лучшее, что у меня было.' },
    { id: 'signal', name: 'Условный знак', text: 'Штаб готов говорить о кейсе. Их катер подойдёт к Порту ночью и будет ждать знака: три огня на причалах. Там старые маяки, лампы в них давно сгорели. Зажги их факелами. Только огонь увидят не одни они.', give: 'Факелы в схроне.',
      goal: { type: 'do', loc: 'port', n: 3, night: true, text: 'Зажечь сигнальные маяки', step: { spr: 'q_buoy', after: 'q_buoy_fire', act: 'Зажечь маяк', work: 'Разжигаю…', t: 4, item: 'qflare', on: 'shore', loud: 380, wave: 1, light: '255,120,60' } }, reward: { money: 12000, items: [['helm4', 1], ['a762bp', 60]] },
      done: 'Видел? С моря три раза мигнули. Придут говорить, и говорить будут с нами. Садись, Сокол, сегодня чай наливаю я.' },
  ],
  trader: [
    { id: 'stew', name: 'Первая сделка', text: 'Ты новенький? Принеси пару банок тушёнки — проверю, что ты не трепло.', goal: { type: 'fetch', items: { stew: 2 } }, reward: { money: 400 },
      done: 'Не трепло. Приятно иметь дело. Деньги перевёл, банки уже открыл.' },
    { id: 'wiring', name: 'Проводка', text: 'Мне нужны провода и изолента. Много. Ну, сколько найдёшь — нет, ровно столько.', goal: { type: 'fetch', items: { wires: 3, tape: 2 } }, reward: { money: 900, items: [['a545', 30]] },
      done: 'Ровно столько. Считать умеешь, это редкость. Патроны сверху, за точность.' },
    { id: 'rivals', name: 'Конкуренты', text: 'Бандиты с Окраины перехватывают мои посылки. Трое — и мы в расчёте.', goal: { type: 'kill', loc: 'forest', n: 3 }, reward: { money: 1000, items: [['pack1', 1]] },
      done: 'Посылки снова доходят. Одна как раз для тебя: сумка. Почти не ношеная.' },
    { id: 'caches', name: 'Закладки', text: 'Есть три свёртка и три тайника в Городе. Это дыры в стенах домов, рядом мелом крестик. Разложи и уходи. Что внутри, тебе знать не надо. И не нюхай.', give: 'Свёртки уже в схроне.',
      goal: { type: 'do', loc: 'city', n: 3, text: 'Разложить свёртки по тайникам', step: { spr: 'q_cache', after: 'q_cache_on', act: 'Спрятать свёрток', work: 'Прячу свёрток…', t: 3, item: 'qparcel', on: 'wall', flat: true } }, reward: { money: 2200, items: [['tlight', 1]] },
      done: 'Клиенты довольны, вопросов нет. Ладно, скажу: там был чай. Настоящий, цейлонский. Знаешь, сколько он теперь стоит?' },
    { id: 'iron', name: 'Железо', text: 'Покупатель ищет видеокарту и аккумулятор. Не спрашивай зачем.', goal: { type: 'fetch', items: { gpu: 1, battery: 1 } }, reward: { money: 4500 },
      done: 'Работает! Он сказал, что будет играть. В такое время. Уважаю.' },
    { id: 'sniper', name: 'Лесной стрелок', text: 'Лесник на Окраине снимает моих курьеров с трёхсот шагов. Убери его.', goal: { type: 'boss', loc: 'forest', n: 1 }, reward: { money: 2500, items: [['sks', 1]] },
      done: 'Курьеры пьют за твоё здоровье. Карабин тебе, у меня от него глаз дёргается.' },
    { id: 'gold', name: 'Золотая лихорадка', text: 'Цепи. Золотые. Две штуки. Плачу больше, чем на прилавке.', goal: { type: 'fetch', items: { chain: 2 } }, reward: { money: 2600, items: [['vest2', 1]] },
      done: 'Блестят! На зуб попробовал, настоящие. Бронежилет в придачу, чтобы ты и дальше носил мне красоту.' },
    { id: 'tapes', name: 'Скрытая камера', text: 'В Торговом центре остались записи с камер. На них я, и мне это не нравится. Включи щиток, доберись до сервера на другом конце и сотри всё. Пока стирается, никого не подпускай.',
      goal: { type: 'do', loc: 'mall', text: 'Стереть записи с камер', steps: [
        { spr: 'q_panel', after: 'q_panel_on', act: 'Включить щиток', work: 'Включаю питание…', t: 3, on: 'room', loud: 160, light: '120,230,140', say: 'Барахольщик: «Свет есть. Теперь ищи сервер, он на другом конце, иди по стрелке.»' },
        { spr: 'q_server', after: 'q_server_on', act: 'Стереть записи', work: 'Запускаю удаление…', t: 2, on: 'room', hold: 25, wave: 2, loud: 450, light: '90,180,255', holdT: 'Стираю', say: 'Барахольщик: «Пошло! Сработала сирена, встречай гостей.»' }] }, reward: { money: 5000, items: [['laser', 1]] },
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
  // открываются, когда Кира спасена (GIVER.kira.open): что стало с колонной и кто её завёл в засаду
  kira: [
    { id: 'ears', name: 'Уши', text: 'Из колонны могли выжить не только мы. Но антенна тут одна, и та из вешалки. Поставь в Городе ещё три, подальше друг от друга, и я услышу весь район.', give: 'Антенны в схроне. Ставь ровно, я потом проверю.',
      goal: { type: 'do', loc: 'city', n: 3, text: 'Поставить антенны', step: { spr: 'q_ant', after: 'q_ant_on', act: 'Поставить антенну', work: 'Ставлю антенну…', t: 4, item: 'qant', loud: 120 } }, reward: { money: 2500, items: [['a545', 60], ['energy', 2]] },
      done: 'Слышу! Помехи, бандиты, чей-то футбол… И наша частота. Кто-то нажимает кнопку и молчит. Значит, свои ещё есть.' },
    { id: 'tags', name: 'Жетоны', text: 'Прежде чем искать живых, надо знать, кого уже нет. Ребята остались на той дороге, где вас подбили: Борис у контейнеров, остальные у грузовика. Принеси их жетоны, четыре штуки.',
      goal: { type: 'do', loc: 'convoy', n: 4, text: 'Собрать жетоны отряда', step: { act: 'Снять жетон', work: 'Снимаю жетон…', t: 3, on: 'spot' } }, reward: { money: 3000, items: [['medkit', 2]] },
      done: 'Борис. Док. Студент. Рыжий… Прощайте, ребята. А жетона Грома нет. Это наш командир. Может, жив? Он бы нас не бросил.' },
    { id: 'solder', name: 'Тонкая работа', text: 'Если Гром жив, он в эфире, но под шифром. Соберу дешифратор. Нужны две микросхемы и аккумулятор. Паять умею. Не из чего.', goal: { type: 'fetch', items: { chip: 2, battery: 1 } }, reward: { money: 3500, items: [['cobra', 1]] },
      done: 'Работает. Дымит, но работает. Держись, командир, скоро мы тебя найдём.' },
    { id: 'wave', name: 'Чужая волна', text: 'Бандиты на Ж/Д станции говорят по проводу, отсюда не слышно. Подключи ночью мой жучок к их линии и будь рядом, пока я пишу. Тридцать секунд, не меньше.', give: 'Жучок в схроне. Маленький, не потеряй.',
      goal: { type: 'do', loc: 'rail', n: 1, night: true, text: 'Записать разговор бандитов', step: { spr: 'q_tap', after: 'q_tap_on', act: 'Подключить жучок', work: 'Подключаю жучок…', t: 4, item: 'qbug', hold: 30, wave: 2, loud: 420, light: '120,220,255', holdT: 'Запись',
        say: 'Кира: «Есть линия! Пишу. Тридцать секунд, не подпускай их.»', end: 'Кира: «Стоп. Я знаю этот голос… Возвращайся. Расскажу на базе.»' } }, reward: { money: 4500, items: [['a545bp', 60]] },
      done: 'Это Гром. Я этот голос два года слушала. Только он не в плену. Он приказывает, а бандиты отвечают: «Есть». Почему они его слушаются?' },
    { id: 'shmel', name: 'Ещё один голос', text: 'Тот, кто нажимал кнопку, ответил. Это Шмель, наш водитель! Ранен, лежит где-то на Окраине. Отнеси ему аптечку и вывези: у него там УАЗ спрятан. И спроси про Грома.', give: 'Аптечка в схроне. Она для него, сам не трогай.',
      goal: { type: 'escort', loc: 'forest', who: 'shmel', item: 'qmed', text: 'Вывезти Шмеля на его УАЗе' }, reward: { money: 5000, items: [['sup', 1], ['stim', 1]] }, who: 'shmel',
      done: 'Гром ехал со мной в головной. За минуту до взрыва велел встать, вышел, сказал: дорогу проверит. И рукой махнул, езжай, мол. А потом рвануло.' },
    { id: 'quiet', name: 'Тихий час', text: 'Гром нас продал. Хочу знать, где он сидит, но две глушилки на Военной базе забивают его частоту. Отключи обе тихо. Поднимут тревогу, и он сразу сменит место. Да, я знаю, кого прошу.', give: 'Заметили? Успей убрать того, кто видел, или спрячься. Глушитель возьми.',
      goal: { type: 'do', loc: 'military', n: 2, quiet: true, text: 'Отключить глушилки без тревоги', step: { spr: 'q_jam', after: 'q_jam_on', act: 'Отключить глушилку', work: 'Отключаю глушилку…', t: 4 } }, reward: { money: 6000, items: [['a762bp', 40], ['repkit', 1]] },
      done: 'В эфире тишина, и его слышно как на ладони. Он в Городе… Погоди. Он сам вышел на нашу частоту. Сокол, он вызывает тебя.' },
    { id: 'grom', name: 'Гром', text: 'Зовёт поговорить, ночью, на проспекте. Не верю ни слову, но другого случая не будет. Борис, Док, Студент, Рыжий. Возьми побольше патронов и убей Грома.',
      call: ['grom', 'Сокол, это Гром. Не стреляй, дай сказать. Меня подставили так же, как вас. Приходи ночью на проспект, один. Я всё объясню.'],
      goal: { type: 'grom', loc: 'grom' }, reward: { money: 12000, items: [['vest3', 1], ['a762bp', 60]] },
      done: 'Значит, всё. Его жетон я положу отдельно, не к ребятам. Спасибо, Сокол. Частота колонны свободна. Теперь она наша.' },
  ],
};
const GIVER = { ded: { n: 'Дед', to: 'Деду', by: 'Дедом', gen: 'Деда' }, trader: { n: 'Барахольщик', to: 'Барахольщику', by: 'Барахольщиком по рации', gen: 'Барахольщика' },
  kira: { n: 'Кира', to: 'Кире', by: 'Кирой', gen: 'Киры', open: () => !!qState('ded').done.kira } };
const giverOpen = g => !GIVER[g].open || GIVER[g].open(); // задания даёт уже сейчас

// ---------- Что открывается в продаже ----------
// id задания: товары Барахольщика (TRADER в data.js), на витрине их не видно, пока оно не сдано. Чего здесь нет — продаётся сразу.
// Не закрывать то, что нужно для построек (PARTS) и для целей «принести»: задания встанут
const SHOP_OPEN = {
  stew: ['kedr', 'grenade'],
  wiring: ['obrez', 'tlight', 'tlight_p', 'comp_p', 'comp_smg'],
  rivals: ['aps', 'mp133', 'helm1'],
  caches: ['aks74u', 'grip', 'mag_p', 'mag_smg'],
  iron: ['ak74', 'reddot'],
  sniper: ['sks', 'comp_r'],
  purge: ['mosin'],
  gold: ['bizon', 'vest2', 'helm2'],
  tapes: ['mp5', 'a919', 'laser', 'laser_p', 'cobra'],
  jack: ['deagle', 'a50', 'a939', 'sup', 'sup_p', 'sup_smg', 'sup_r'],
  secrets: ['key_city', 'key_port', 'key_rail', 'key_mall', 'key_military'],
  beacons: ['rpk', 'mag_mg', 'comp_mg'],
  bosun: ['saiga', 'pack3'],
  antiques: ['ump', 'a45', 'helm3'],
  owner: ['m16', 'a556', 'vest3'],
  foreman: ['pack2'],
  cipher: ['pso'],
  tracks: ['akm', 'extmag', 'comp'],
  colonel: ['svd', 'mag_r'],
  shmel: ['pkm'],
  quiet: ['val'],
};
const SHOP_LOCK = {}; // товар: [кто даёт задание, само задание]
for (const g in QUESTS) for (const q of QUESTS[g]) for (const id of SHOP_OPEN[q.id] || []) SHOP_LOCK[id] = [g, q];
// почему товар ещё не продаётся; пусто — продаётся
function shopLocked(id) {
  if (ITEMS[id].type === 'key' && !locOpen(ITEMS[id].loc)) return `Появится, когда откроется локация «${LOCATIONS[ITEMS[id].loc].name}»`; // ключ от закрытой локации не нужен
  const L = SHOP_LOCK[id]; return L && !qState(L[0]).done[L[1].id] ? `Появится после задания ${GIVER[L[0]].gen} «${L[1].name}»` : '';
}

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
  if (!st.line) { // один раз на сохранение: «Конец ветки» был на две шашки и отдельно от «Стрелочника», теперь это одна миссия, бронепоезд
    st.line = 1; if (st.cur === 'tracks' && st.prog < 2) st.prog = 0;
    if (g === 'ded' && st.cur === 'switchman' && st.active && st.done.tracks) { SAVE.money = (SAVE.money || 0) + 3500; giveHome('grenade', 3); st.done.switchman = 1; Object.assign(st, { cur: null, active: false, prog: 0 }); } // поезд сдан, взятый «Стрелочник» исчезает: награда за него сразу
  }
  if (g === 'ded' && !st.sn) { st.sn = 1; if (st.cur === 'purge') st.prog = st.prog >= 5 ? 1 : 0; } // «Чистка» раньше была на пятерых убитых
  if (g === 'kira' && st.done.grom) st.done.captive = 1; // «Плен» про поиски Грома: кто его уже убил, туда не идёт
  // сюжетные рейды раньше засчитывались сами: пройденные главы считаются сданными
  if (g === 'ded') STORY.forEach((s, k) => { if ((SAVE.story || 0) > k) st.done[s.id] = 1; });
  return st;
}
// ---------- Порядок: Дед и Кира дают задания по очереди ----------
// Paul: после каждых двух обычных заданий идёт одно крутое, с новым опытом (последнее в строке). Барахольщик вне очереди: его задания открывают товары.
// Нового задания Деда или Киры без строки здесь не увидят
const LINE = [
  'light', 'scout', 'ambush',
  'bench', 'aid', 'purge',
  'pump', 'foreman', 'tracks',
  'cipher', 'kira', 'siege',
  'ears', 'tags', 'captive',
  'solder', 'wave', 'shmel',
  'radio', 'colonel', 'falcon',
  'signal', 'quiet', 'grom',
  'final',
];
const lineGiver = id => QUESTS.ded.some(q => q.id === id) ? 'ded' : 'kira';
const lineNext = () => LINE.find(id => !qState(lineGiver(id)).done[id]);
// задание, после которого появится q: [кто даёт, задание]
function questAfter(g, q) {
  if (g === 'trader') { const i = QUESTS.trader.indexOf(q); return i > 0 ? [g, QUESTS.trader[i - 1]] : null; }
  const id = LINE[LINE.indexOf(q.id) - 1]; return id ? [lineGiver(id), QUESTS[lineGiver(id)].find(x => x.id === id)] : null;
}
// у этого пока нет задания, потому что очередь другого: что сказать игроку; пусто — всё сделано
function waitsFor(g) {
  const id = g !== 'trader' && lineNext(); if (!id || !QUESTS[g].some(q => !qState(g).done[q.id])) return '';
  const h = lineGiver(id); return `Сейчас задание у ${GIVER[h].gen}: «${QUESTS[h].find(q => q.id === id).name}».`;
}
const questDoneN = g => QUESTS[g].filter(q => qState(g).done[q.id]).length;
// взятое задание, а если не взято — следующее доступное
function curQuest(g) {
  if (!giverOpen(g)) return; const st = qState(g);
  if (st.active) { const q = QUESTS[g].find(q => q.id === st.cur); if (q) return q; Object.assign(st, { active: false, cur: null, prog: 0 }); } // взятого задания больше нет в игре
  if (g === 'trader') return QUESTS[g].find(q => !st.done[q.id]);
  const id = lineNext(); return QUESTS[g].find(q => q.id === id);
}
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
  const G = q.goal, p = st ? st.prog : 0, ok = done => done ? ': выполнено' : ''; // у целей без счёта пишем только «выполнено»
  if (G.type === 'siege') return 'Отстоять базу' + ok(p);
  if (G.type === 'sniper') return 'Прикрыть Деда с крыши' + ok(p);
  if (G.type === 'captive') return 'Сходить на встречу у трассы' + ok(p);
  if (G.type === 'grom') return 'Убить Грома' + ok(p);
  if (G.type === 'train') return 'Взорвать бронепоезд' + ok(p);
  if (G.type === 'final') return 'Прорваться с отрядом к нашим за мостом';
  if (G.type === 'kill') return `Убить бандитов (${placeOf(G.loc).name}): ${p}/${G.n}`;
  if (G.type === 'boss') return `Убить босса ${BOSSES[G.loc].name} (${placeOf(G.loc).name}): ${p}/${G.n}`;
  if (G.type === 'hunt') return `${G.text} (${placeOf(G.loc).name}): ${p}/1`;
  if (G.type === 'extract') return `Выбраться живым с локации ${placeOf(G.loc).name}${ok(p)}`;
  if (G.type === 'story') { const s = STORY[G.k]; return `Вынести и отдать Деду «${ITEMS[s.item].name}» (${LOCATIONS[s.loc].name})${ok(st && homeCount(s.item))}`; }
  if (G.type === 'escort' || G.type === 'crew') return `${G.text} (${placeOf(G.loc).name})${ok(p)}`;
  if (G.type === 'do') return `${G.text} (${placeOf(G.loc).name}): ${p}/${goalN(q)}`;
  if (G.type === 'build') return `Построить ${MODULES[G.m].name} ур. ${G.l}${ok(SAVE.modules[G.m] >= G.l)}`;
  return 'Принести на базу: ' + Object.entries(G.items).map(([k, v]) => `${ITEMS[k].name} ${Math.min(homeCount(k), v)}/${v}`).join(', ');
}
// коротко, после названия задания: счёт, «выполнено» или сама цель, если считать нечего
function goalShort(q, st) { const t = goalText(q, st), i = t.lastIndexOf(': '); return i < 0 ? t[0].toLowerCase() + t.slice(1) : t.slice(i + 2); }
// строка задания в HUD: в рейде — что делать прямо сейчас
function questLine(g) {
  const q = curQuest(g), st = qState(g), G = q.goal, n = goalN(q);
  if (G.type === 'story' && S.kind === 'raid') { const n = ITEMS[STORY[G.k].item].name; return `• ${q.name}: ` + (invCount(SAVE.backpack, STORY[G.k].item) ? `«${n}» у тебя, неси Деду` : `найди «${n}» (синяя стрелка)`); }
  if (questReady(g)) return `• ${q.name}: выполнено, вернись к ${GIVER[g].to}`;
  if (S.kind === 'raid' && G.type === 'hunt' && S.trap) return `• ${q.name}: ` + ['иди на место встречи', `засада! Отбейся, осталось ${trapLeft()}`, G.text.toLowerCase().replace('убить', 'убей').replace(HUNT[G.who].name.toLowerCase(), HUNT[G.who].name)][S.trap.stage];
  if (S.kind === 'raid' && G.quiet && S.alarm > 0) return `• ${q.name}: ТРЕВОГА! Убери того, кто видит, или спрячься`;
  if (S.cv && cvLine()) return `• ${q.name}: ${cvLine()} (${st.prog}/${n})`;
  if (S.kind === 'raid' && G.type === 'do') { const h = S.hold; return `• ${q.name}: ` + (h && h.g === g ? (holdNear() ? 'удержи точку' : 'вернись к точке!') : `${stepOf(q, st).act.toLowerCase()} ${st.prog}/${n}`); }
  if (S.kind === 'raid' && G.type === 'escort') return `• ${q.name}: ` + (S.friend && !S.friend.hidden ? S.friend.stay ? FRIENDS[G.who].wait : `веди к ${S.jeep ? 'джипу' : 'выходу'} и береги` : 'найди и поговори');
  if (S.kind === 'raid' && G.type === 'crew') { const n = crewLeft().length; return `• ${q.name}: ` + (n ? `охраны осталось ${n}, ${BOSSES[S.loc].name} нужен живым` : `охраны нет. Уходи, ${BOSSES[S.loc].name} нужен живым`); }
  if (G.hint) return `• ${q.name}: ${G.hint}`;
  return `• ${q.name}: ${goalShort(q, st)}`;
}
// сюжетный рейд k открыт, пока его задание взято, а предмет ещё не принесён
const storyDone = k => (SAVE.story || 0) > k;
// «!» на метке сюжетного рейда: его задание сейчас у Деда, взятое или ещё нет, и предмет не вынесен
const storyWaits = k => { const q = curQuest('ded'); return !!q && q.goal.type === 'story' && q.goal.k === k && !questReady('ded'); };
const storyOpen = k => { const q = curQuest('ded'); return !!q && qState('ded').active && q.goal.type === 'story' && q.goal.k === k && !questReady('ded'); };
// почему рейд закрыт
function storyWhy(k) {
  const q = curQuest('ded'), s = STORY[k];
  if (q && q.id === s.id) return qState('ded').active ? `«${ITEMS[s.item].name}» уже у тебя. Отдай Деду.` : `Возьми у Деда задание «${s.name}».`;
  const [g, a] = questAfter('ded', QUESTS.ded.find(x => x.id === s.id)); return `Откроется после задания ${GIVER[g].gen} «${a.name}».`;
}

// ---------- Какие локации открыты ----------
// SAVE.locs = { id: 1 }: сначала только LOC_FIRST, остальные — когда у кого-то появилось задание на них (взято или ещё нет). Открытая больше не закрывается
const LOC_FIRST = 'forest';
const questLoc = q => q.goal.type === 'story' ? STORY[q.goal.k].loc : q.goal.loc;
const questLocs = () => Object.keys(QUESTS).map(curQuest).filter(Boolean).map(questLoc).filter(k => LOCATIONS[k]);
function openedLocs() {
  if (SAVE.locs) return SAVE.locs;
  // сохранение старше этого правила: открыто всё, где игрок бывал. Журнал рейдов вёлся не всегда; если в нём не все рейды, бывал он где угодно — ничего не закрываем
  const L = { [LOC_FIRST]: 1 }, add = k => { if (LOCATIONS[k]) L[k] = 1; }, runs = SAVE.runs || [];
  runs.forEach(r => add(r.loc)); Object.keys(SAVE.wanted || {}).forEach(add); questLocs().forEach(add);
  for (const g in QUESTS) for (const q of QUESTS[g]) if (qState(g).done[q.id]) add(questLoc(q));
  if (new Set(runs.map(r => r.n)).size < SAVE.raids) Object.keys(LOCATIONS).forEach(add);
  return SAVE.locs = L;
}
const locOpen = k => !LOCATIONS[k] || !!openedLocs()[k];
// открыть локации, на которых появились задания; возвращает только что открытые
function openLocs() {
  const L = openedLocs(), fresh = [...new Set(questLocs())].filter(k => !L[k]);
  for (const k of fresh) { L[k] = 1; log(`Открыта новая локация: ${LOCATIONS[k].name}`, 'acc'); }
  if (fresh.length) writeSave(); return fresh;
}
// чем открыть закрытую: задание, после которого у кого-то появится первое задание на ней
function locWhy(loc) {
  const first = LINE.map(id => [lineGiver(id), QUESTS[lineGiver(id)].find(q => q.id === id)]).find(([, q]) => q && questLoc(q) === loc), own = QUESTS.trader.find(q => questLoc(q) === loc);
  const by = [first, own && ['trader', own]].filter(Boolean).map(([g, q]) => questAfter(g, q)).filter(Boolean).map(([g, q]) => `${GIVER[g].gen} «${q.name}»`);
  return `Откроется после задания ${by.join(' или ')}.`;
}

// задание у того, кто его даёт: слова — в рамке с портретом, дело — в карточке под ней
function questHTML(g, line) {
  const st = qState(g), q = curQuest(g), live = { live: g !== 'trader' };
  if (!q) return radioCall(g, line, live) + `<p class="${waitsFor(g) ? 'dim' : 'ok'}">${waitsFor(g) || `Все задания ${GIVER[g].gen} выполнены.`}</p>`;
  const type = q.goal.type, ready = questReady(g);
  const foot = specialOn(type) ? `<button data-a="gofinal:${type}">Собраться и выйти</button>` : !st.active ? `<button data-a="qtake:${g}">Взять задание</button>`
    : ready ? `<button data-a="qdone:${g}">${['fetch', 'story'].includes(type) ? 'Сдать' : 'Получить награду'}</button>` : '';
  return (q.call ? radioCall(q.call[0], q.call[1]) : '') + radioCall(g, q.text, live) + questCard(g, { lore: true, foot });
}
function questTake(g) {
  const q = curQuest(g), st = qState(g); if (!q || st.active) return;
  Object.assign(st, { active: true, cur: q.id, prog: 0, got: [] }); questGear(true); writeSave(); log(`Взято задание «${q.name}»`, 'acc'); if (q.give) log(`${GIVER[g].n}: «${q.give}»`, 'radio');
}
// первое задание Деда берётся само, как только герой на базе: генератор всё равно чинить первым делом
function firstQuest() { const q = curQuest('ded'); if (q && q.id === 'light') questTake('ded'); }
const rewardExtra = id => ITEMS[id].type === 'weapon' ? { mag: 0 } : ITEMS[id].dur ? { dur: ITEMS[id].dur } : null;
function giveReward(r) { SAVE.money = (SAVE.money || 0) + (r.money || 0); for (const [k, n] of r.items || []) giveHome(k, n, rewardExtra(k)); }
function questDone(g) {
  if (!questReady(g)) return;
  if (comicWaits(g)) { questComic(() => questDone(g)); return; } // цель была выполнена ещё до взятия задания: картинку показать было негде
  const q = curQuest(g), st = qState(g);
  if (q.goal.type === 'fetch') for (const [k, v] of Object.entries(q.goal.items)) homeTake(k, v);
  if (q.goal.type === 'story') { homeTake(STORY[q.goal.k].item, 1); SAVE.story = q.goal.k + 1; }
  giveReward(q.reward);
  st.done[q.id] = 1; Object.assign(st, { active: false, cur: null, prog: 0 }); gainExp(EXP.quest);
  if (S.kind === 'base') residents(S.m);
  writeSave();
  const nx = curQuest(g), locs = openLocs();
  showReward({ name: q.name, who: q.who || g, live: g !== 'trader', text: q.done, reward: q.reward, opens: SHOP_OPEN[q.id], locs, next: nx ? `Следующее задание ${GIVER[g].gen}: «${nx.name}».` : waitsFor(g).replace('Сейчас', 'Следующее') });
  for (const who of folkCame(g, q.id)) showReward({ folk: who }); // новый сосед — своим окном, после награды
}

// ---------- Окно награды ----------
const rewardQ = []; let rewardW = null; // очередь окон и то, что на экране
function showReward(w) { rewardQ.push(w); if (!rewardW) rewardNext(); }
function rewardNext() {
  const w = rewardW = rewardQ.shift(); if (!w) { rewardW = null; hideScreen(); refreshPanel(); return; }
  if (w.folk) { showScreen(folkCard(w.folk)); SFX.tone(440, 0.12, 0.08, 'triangle'); setTimeout(() => SFX.tone(660, 0.3, 0.08, 'triangle'), 120); return; }
  const r = w.reward; TYPED.delete(w.text); SFX.tone(520, 0.12, 0.08, 'triangle'); setTimeout(() => SFX.tone(780, 0.3, 0.08, 'triangle'), 120);
  showScreen(`<div class="box rwd"><h1 class="ok">КВЕСТ ВЫПОЛНЕН</h1><p class="rwn">«${w.name}»</p>${radioCall(w.who, w.text, { live: w.live })}
    <h3>Твоя награда</h3><div class="rwg">${r.money ? `<div class="rwm"><b>+${r.money} ₽</b><small>на счёт</small></div>` : ''}${(r.items || []).map(([id, n]) => itemCell(Object.assign({ id, n }, rewardExtra(id)))).join('')}</div>
    ${(r.items || []).length ? '<p class="dim">Вещи лежат в схроне.</p>' : ''}${w.locs && w.locs.length ? `<h3>Открыта новая локация</h3>${w.locs.map(k => `<div class="rwl"><b>${LOCATIONS[k].name}</b>${dangerHTML(LOCATIONS[k].danger)}<p>${LOCATIONS[k].desc}</p></div>`).join('')}` : ''}${w.opens ? `<h3>Теперь в продаже у Барахольщика</h3><div class="rwg opn">${w.opens.map(id => itemCell(Object.assign({ id, n: 1 }, rewardExtra(id)))).join('')}</div>` : ''}${w.next ? `<p class="rwx">${w.next}</p>` : ''}<button data-a="rwok">Забрать [Пробел]</button></div>`);
}
function rewardOk() { const w = rewardW; if (!w) return; typeSkip(); $('tip').classList.add('hidden'); rewardNext(); }

// ---------- Вещи для задания ----------
// что ещё понадобится для оставшихся шагов: { id: сколько }
function questNeeds(q, st) {
  const o = {}, G = q.goal; if (G.item && !st.prog) o[G.item] = 1; if (G.type !== 'do') return o;
  for (let i = st.prog; i < goalN(q); i++) { const s = G.steps ? G.steps[i] : G.step; if (s.item) o[s.item] = (o[s.item] || 0) + 1; }
  return o;
}
// на базе: выдать вещи задания, которых не хватает (потерял в рейде — Дед с Барахольщиком найдут ещё)
// fresh — задание только что взято, иначе вещи потеряны и об этом скажет по рации тот, кто их выдаёт
const LOST = { ded: 'Потерял? Бывает. Нашёл ещё, лежит в схроне:', trader: 'Потерял мой товар? Ладно, нашлось ещё. Забирай в схроне:', kira: 'Ничего, главное, сам цел. Собрала ещё, лежит в схроне:' };
function questGear(fresh) {
  for (const g in QUESTS) { const q = curQuest(g), st = qState(g), out = []; if (!q || !st.active) continue;
    for (const [id, n] of Object.entries(questNeeds(q, st))) { const k = n - homeCount(id); if (k > 0) { giveHome(id, k); out.push(ITEMS[id].name + (k > 1 ? ' x' + k : '')); } }
    if (out.length) log(fresh ? `В схроне: ${out.join(', ')}` : `${GIVER[g].n}: «${LOST[g]} ${out.join(', ')}.»`, fresh ? 'acc' : 'radio'); }
}
// чего для взятых заданий не хватает в рюкзаке: { id: сколько }; loc — только для этой локации
function questMissing(loc) {
  const out = {}; for (const g in QUESTS) { const q = curQuest(g), st = qState(g); if (!q || !st.active || loc && q.goal.loc !== loc) continue;
    for (const [id, n] of Object.entries(questNeeds(q, st))) { const k = n - invCount(SAVE.backpack, id); if (k > 0) out[id] = k; } }
  return out;
}
// переложить вещи заданий из схрона в рюкзак
function questPack(loc) {
  for (const [id, n] of Object.entries(questMissing(loc))) { const k = Math.min(n, invCount(SAVE.stash, id)), got = invAdd(SAVE.backpack, id, k, bagSlots()); invTake(SAVE.stash, id, got);
    if (got) log(`В рюкзаке: ${ITEMS[id].name}${got > 1 ? ' x' + got : ''}`, 'acc'); if (got < k) log(`Нет места в рюкзаке: ${ITEMS[id].name}`, 'red'); }
  writeSave();
}
const packBtn = loc => `<button data-a="qpack:${loc}">Положить в рюкзак</button>`;
const carryHTML = (q, st) => { const L = Object.entries(questNeeds(q, st.active ? st : { prog: 0 })); return L.length ? `${L.map(([id, n]) => ITEMS[id].name + (n > 1 ? ' x' + n : '')).join(', ')}${st.active ? '' : ' <span>выдадут</span>'}${st.active && S.kind === 'base' && L.some(([id]) => questMissing(q.goal.loc)[id]) ? `<p class="bad">Лежит в схроне</p>${packBtn(q.goal.loc)}` : ''}` : ''; };
// чего для заданий на loc нет в рюкзаке — предупреждение перед рейдом
function questForgot(loc) {
  const out = Object.entries(questMissing(loc)).map(([id, k]) => ITEMS[id].name + (k > 1 ? ' x' + k : ''));
  return out.length ? `<p class="bad">Для задания нужно взять из схрона: ${out.join(', ')}</p>${packBtn(loc)}` : '';
}

// ---------- Задания-действия в рейде ----------
const questNight = loc => Object.keys(QUESTS).some(g => { const q = curQuest(g); return q && qState(g).active && !questReady(g) && q.goal.loc === loc && q.goal.night; });
// подходящие клетки: достижимые, не в запертой комнате, не у входа и выхода, n штук подальше друг от друга
// from — точка прошлого шага: новая будет как можно дальше от неё, хотя бы через полкарты
// wall, room — клетка под южной стеной дома: только её лицо видно игроку; дверей, деревьев и фонарей рядом нет
const onRoad = (m, x, y) => m.roads.some(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
function wallSpot(m, x, y, on) {
  for (let i = -1; i <= 1; i++) {
    if (!['brick', 'wall', 'wood'].includes(m.block[(y - 1) * m.w + x + i]) || solidAt(m, x + i, y) || solidAt(m, x + i, y + 1)) return false;
    if ((m.ground[y * m.w + x + i] === '_') !== (on === 'room')) return false;
  }
  return !m.objs.some(o => (o.type === 'tree' || o.type === 'lamp') && Math.abs(o.tx - x) < 4 && o.ty >= y && o.ty < y + 6);
}
const Q_OUT = /^q_(tap|ant|radio|jam)/; // столб связи, антенна и мачта — только под открытым небом
const BUOY_Y = 58; // высота стекла маяка над землёй
function questSpots(n, on, from, out) {
  const m = S.m, W = m.w, sx = m.start.x / T | 0, sy = m.start.y / T | 0, seen = reach(m, sx, sy), K = m.lockedRoom, C = [];
  for (let y = 2; y < m.h - 2; y++) for (let x = 2; x < W - 2; x++) {
    if (!seen[y * W + x] || Math.hypot(x - sx, y - sy) < 16 || Math.hypot(x - S.player.x / T, y - S.player.y / T) < 7) continue;
    if (K && x >= K.x - 1 && x <= K.x + K.w && y >= K.y - 1 && y <= K.y + K.h) continue;
    if (out && indoors(m, x, y)) continue;
    if (on === 'rail' ? !(m.rails || []).some(q => q.y === y) : on === 'shore' ? !(y >= m.h - 11 && m.ground[y * W + x] === '_') : false) continue;
    const wall = on === 'wall' || on === 'room'; if (wall ? !wallSpot(m, x, y, on) && !(on === 'wall' && wallSpot(m, x, y, 'room')) : on !== 'rail' && on !== 'shore' && onRoad(m, x, y)) continue;
    if (!on) { let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1; i++) if (solidAt(m, x + i, y + j)) { ok = false; break; } if (!ok) continue; }
    if (S.conts.some(c => Math.hypot(c.x / T - x, c.y / T - y) < 2.5) || m.extracts.some(e => Math.hypot(e.x / T - x, e.y / T - y) < 5) || m.objs.some(o => o.interact && Math.hypot(o.x / T - x, o.y / T - y) < 3)) continue;
    C.push({ x, y, wall });
  }
  if (from) { // от FAR клеток; если таких мест нет — порог понижается
    let far = QUEST_FAR, F = []; for (; far > 0 && !F.length; far -= 5) F = C.filter(c => Math.hypot(c.x - from.tx, c.y - from.ty) >= far);
    if (F.length) C.splice(0, C.length, ...F);
  }
  const res = [];
  // у стены — сначала только снаружи; если дома слишком близко друг к другу, подойдут и стены внутри
  const choose = (C, min) => { for (let gap = 20; res.length < n && gap >= min; gap -= 4) for (let k = 0; k < 60 && res.length < n && C.length; k++) { const c = C[Math.random() * C.length | 0]; if (!res.includes(c) && res.every(o => Math.hypot(o.x - c.x, o.y - c.y) >= gap)) res.push(c); } };
  if (on === 'wall') choose(C.filter(c => m.ground[c.y * W + c.x] !== '_'), 12);
  choose(C, 0);
  if (on && res.length < n) res.push(...questSpots(n - res.length, null, from, out)); // причалы и стены заняты — куда получится
  return res;
}
const QUEST_FAR = 40; // клеток между шагами задания (карта 84×60)
// у каждой точки бродит хотя бы один бандит, иногда двое; если рядом уже кто-то живёт — хватит его
function questGuard(o) {
  const m = S.m, seen = reach(m, m.start.x / T | 0, m.start.y / T | 0), near = S.enemies.filter(e => !e.dead && !e.pmc && Math.hypot(e.home.x - o.x, e.home.y - o.y) < 6 * T).length;
  let n = moreFoes(Math.random() < 0.35 ? 2 : 1) - near; const C = [];
  for (let y = o.ty - 5; y <= o.ty + 5; y++) for (let x = o.tx - 5; x <= o.tx + 5; x++) { const d = Math.hypot(x - o.tx, y - o.ty); if (inb(m, x, y) && seen[y * m.w + x] && d >= 2 && d <= 5) C.push([x, y]); }
  for (; n > 0 && C.length; n--) { const [x, y] = C.splice(Math.random() * C.length | 0, 1)[0]; S.enemies.push(mkEnemy({ tx: x, ty: y, w: raidGun() }, 'raid')); }
}
// случайный ствол по опасности локации
function raidGun() { const D = Object.entries(DANGER[S.m.danger].w); let r = Math.random() * D.reduce((a, x) => a + x[1], 0); return D.find(v => (r -= v[1]) < 0)[0]; }
function putQuest(g, step, at) {
  const o = { type: 'decor', spr: step.spr, x: at.x * T + 8, y: at.y * T + (at.wall ? 6 : 13), tx: at.x, ty: at.y, interact: 'quest', g, step }; if (step.flat) o.z = 2; // у стены — вплотную к ней
  if (at.wall) o.k = at.y * T + 1; // рисуется сразу после стены: кто подошёл вплотную, тот всегда спереди
  S.m.objs.push(o); questGuard(o); if (at.wall ? !step.flat : !step.on && !step.escort) { const w = step.w || 1; blocks(S.m, at.x - (w >> 1), at.y, w, 1, 'o'); } return o;
}
// шаги на заданных местах карты: сделанные в прошлых рейдах остаются на виду, но уже пустые
function spotSetup(g, step, st) {
  const got = st.got = st.got || []; for (const p of S.m.spots) if (got.length < st.prog && !got.includes(p.id)) got.push(p.id); // взято до того, как места стали запоминаться
  for (const p of S.m.spots) { const o = putQuest(g, { ...step, ...p }, p); if (got.includes(p.id)) Object.assign(o, { spr: p.after, interact: null }); bloodDecal(S.ground, o.x, o.y - 5, true); }
}
function questSetup() {
  for (const g in QUESTS) {
    const q = curQuest(g), st = qState(g); if (!q || !st.active || questReady(g) || q.goal.loc !== S.loc) continue;
    const G = q.goal;
    if (G.type === 'escort') { const [at] = questSpots(1); if (at) { const F = FRIENDS[G.who]; S.friend = Object.assign(mkChar(at.x * T + 8, at.y * T + 13, F.spr(), 2), { g, who: G.who, repath: 0, spd: F.spd || 1, far: 0, hidden: true, stay: true }); putQuest(g, { spr: '', act: F.act, escort: G.who, item: G.item }, at); if (G.who === 'shmel') jeepSetup(); } }
    if (G.type === 'crew') crewFill();
    if (G.type === 'hunt') huntSetup(G.who);
    if (G.type !== 'do') continue;
    const step = stepOf(q, st);
    if (step.on === 'spot') { spotSetup(g, step, st); if (S.loc === 'convoy') cvSetup(); continue; }
    for (const at of questSpots(G.steps ? 1 : goalN(q) - st.prog, step.on, null, Q_OUT.test(step.spr))) putQuest(g, step, at);
  }
}
// охрана босса этой локации; если на карте встала не вся — добавить рядом с ним
const crewLeft = () => S.enemies.filter(e => !e.dead && e.crew && e.crew === BOSSES[S.loc].crew);
function crewFill() {
  const m = S.m, C = BOSSES[S.loc].crew, b = S.enemies.find(e => e.boss && !e.dead); if (!b) return;
  const bx = b.x / T | 0, by = b.y / T | 0, seen = reach(m, m.start.x / T | 0, m.start.y / T | 0);
  for (let k = 0, n = C.n - crewLeft().length; k < 300 && n > 0; k++) { const x = bx + (Math.random() * 9 | 0) - 4, y = by + (Math.random() * 9 | 0) - 4; if (inb(m, x, y) && seen[y * m.w + x]) { S.enemies.push(mkEnemy({ tx: x, ty: y, w: C.w[Math.random() * C.w.length | 0], guard: S.loc }, 'raid')); n--; } }
}
// охота: герой идёт к месту встречи (S.trap), там засада — сначала наёмники, потом с остатком охраны выходит сама цель (S.prey)
function huntSetup(who) {
  const B = HUNT[who], st = S.m.start, [at] = questSpots(1, null, { tx: st.x / T | 0, ty: st.y / T | 0 }); if (!at) return;
  const o = { type: 'decor', spr: 'q_meet', x: at.x * T + 8, y: at.y * T + 13, tx: at.x, ty: at.y }, l = { x: o.x, y: o.y - 8, r: 80, c: '255,190,100', gy: o.y, flick: true };
  S.m.objs.push(o); l.poly = lightPoly(l); S.lights.push(l); S.trap = { who, o, stage: 0, t: 0, foes: [] }; log(B.hint, 'radio');
}
const trapLeft = () => S.trap.foes.filter(e => !e.dead).length;
function trapTick(dt) {
  const R = S.trap; if (!R || S.player.dead) return; const B = HUNT[R.who];
  if (R.stage === 0 && dist(S.player, R.o) < 60) { R.stage = 1; log(B.trap, 'radio'); SFX.tone(160, 0.6, 0.1, 'sawtooth', 80); R.foes = questWave(R.o, moreFoes(B.waves[0]), tx => ({ ...tx, w: pick(B.crew.w), guard: R.who })); }
  if (R.stage !== 1) return;
  R.t += dt; if (trapLeft() > 1 && R.t < 45) return; // почти отбился или тянет время — выходит главный
  R.stage = 2; log(B.enter, 'radio'); R.foes.push(...questWave(R.o, moreFoes(B.waves[1]), tx => ({ ...tx, w: pick(B.crew.w), guard: R.who })));
  [S.prey] = questWave(R.o, 1, tx => ({ ...tx, w: B.w, boss: R.who })); R.foes.push(S.prey);
}
// шифроблокнот взят из сейфа: к вагону идёт главарь станции с охраной, убитых охранников заменяют новые. Главарь уже мёртв — приходят одни путейцы, на одного больше
function cipherTick() {
  const c = S.storyCont; if (S.bookFoes || !c || S.player.dead || STORY[S.story].id !== 'cipher' || c.items.some(i => i.id === 'cipher')) return;
  const V = S.m.wagon, C = BOSSES[S.loc].crew, b = S.enemies.find(e => e.boss && !e.dead), L = crewLeft(), x = (V.x + WAGON_DOOR + 1) * T, y = (V.y + 3) * T + 8;
  for (const e of b ? [b, ...L] : L) { e.home = { x, y }; e.goal = null; if (e.state !== 'combat') Object.assign(e, { state: 'search', last: { x, y }, path: null, wait: 0, lost: 0 }); }
  const add = questWave({ x, y: y - 6, tx: x / T | 0, ty: y / T | 0 }, moreFoes(C.n + (b ? 0 : 1)) - L.length, at => ({ ...at, w: pick(C.w), guard: S.loc })); for (const e of add) e.home = { x, y };
  S.bookFoes = [...(b ? [b] : []), ...L, ...add];
  radioCut(); log(b ? 'Машинист: «Думал, со мной покончено? Моя станция, мой вагон. Путейцы, к вагону связи! Блокнот не выпускать!»' : 'Рация: «Машинист убит! Чужой в вагоне связи! Все к вагону, блокнот не выпускать!»', 'radio');
  log(b ? 'Машинист с охраной идёт к вагону!' : 'Путейцы идут к вагону!', 'red'); SFX.tone(160, 0.6, 0.1, 'sawtooth', 80);
}
const pick = a => a[Math.random() * a.length | 0];
function huntKill(e) {
  if (e !== S.prey) return;
  const g = Object.keys(QUESTS).find(g => { const q = curQuest(g); return q && qState(g).active && q.goal.type === 'hunt' && q.goal.who === e.bk; }); if (!g) return;
  qState(g).prog = 1; log(`Выполнено: за наградой к ${GIVER[g].to}`, 'acc'); log(HUNT[e.bk].dead, 'radio');
}
// тихое задание: кто-то видит героя ALARM_T секунд подряд — тревога и провал. ЧВК тревогу не поднимает
const ALARM_T = 8;
function quietTick(dt) {
  const g = Object.keys(QUESTS).find(g => { const q = curQuest(g); return q && qState(g).active && q.goal.quiet && q.goal.loc === S.loc && !questReady(g); });
  if (!g) { S.alarm = 0; return; }
  const was = S.alarm || 0, seen = S.enemies.some(e => !e.dead && !e.pmc && e.state === 'combat' && e.lost < 0.3);
  S.alarm = seen ? was + dt : Math.max(0, was - dt * 2);
  if (!was && seen) { log(`Тебя заметили! ${ALARM_T} секунд до тревоги`, 'red'); SFX.tone(880, 0.15, 0.08, 'square'); }
  if (S.alarm < ALARM_T) return;
  S.alarm = 0; for (const o of S.m.objs) if (o.interact === 'quest' && o.g === g) o.interact = null;
  S.search = null; alertEnemies(S.player.x, S.player.y, 600);
  failQuest(g, 'Поднята тревога.', 'Кира: «Тревога по всей базе! Уходи, пока цел. Утихнет, и попробуем ещё раз.»');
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
  if (s.item && !invCount(SAVE.backpack, s.item)) { log(`Нужно: ${ITEMS[s.item].name}. Возьми на базе из схрона`, 'red'); return; }
  if (s.escort) { if (s.item) invTake(SAVE.backpack, s.item, 1); takeFriend(o); return; }
  S.search = { t: 0, dur: s.t, label: s.work, done: () => {
    if (s.item && !invTake(SAVE.backpack, s.item, 1)) return;
    if (S.cv && cvTake(o)) return;
    if (s.after) o.spr = s.after; o.interact = null; SFX.reload();
    if (s.light) { const l = { x: o.x, y: Math.max(o.y - 10, o.ty * T + 2), r: 74, c: s.light, gy: o.y, flick: /fire/.test(s.after) }; l.poly = lightPoly(l); S.lights.push(l); if (s.after === 'q_buoy_fire') { const f = { ...l, y: o.y - BUOY_Y, gy: o.y - BUOY_Y, r: 34 }; f.poly = lightPoly(f); S.lights.push(f); } }
    if (s.loud) alertEnemies(o.x, o.y, s.loud);
    if (s.boom) { S.nades.push({ x: o.x, y: o.y, vx: 0, vy: 0, z: 0, vz: 0, fuse: s.boom, own: S.player, quest: o }); log(`Фитиль горит, ${s.boom} секунд. Отбегай!`, 'red'); }
    if (s.say) log(s.say, 'radio');
    if (s.wave) questWave(o, moreFoes(s.wave));
    if (s.hold) S.hold = { g: o.g, o, s, t: 0, dur: s.hold, wave: false }; else stepDone(o);
  } };
}
function stepDone(o) {
  const g = o.g, q = curQuest(g), st = qState(g); if (!q || !st.active) return;
  st.prog++; if (o.step.id) (st.got = st.got || []).push(o.step.id); SFX.pick(); log(`Задание «${q.name}»: ${st.prog}/${goalN(q)}`, 'acc');
  if (questReady(g)) { log(`Задание «${q.name}» сделано. Выбирайся и вернись к ${GIVER[g].to}`, 'acc'); return; }
  if (q.goal.steps) { const s = stepOf(q, st); if (s.stay) Object.assign(o, { step: s, spr: s.spr, interact: 'quest' }); else { const [at] = questSpots(1, s.on, o, Q_OUT.test(s.spr)); if (at) putQuest(g, s, at); } }
}
// бандиты сбегаются на шум: появляются вне поля зрения и идут к точке
// make — кого создать на клетке { tx, ty }, без него — обычных бандитов; возвращает прибежавших
function questWave(o, n, make = at => ({ ...at, w: raidGun() })) {
  const m = S.m, p = S.player, out = [], seen = reach(m, p.x / T | 0, p.y / T | 0);
  for (let k = 0; k < 1200 && n > 0; k++) {
    const x = 1 + Math.random() * (m.w - 2) | 0, y = 1 + Math.random() * (m.h - 2) | 0, d = Math.hypot(x - o.tx, y - o.ty);
    if (!seen[y * m.w + x] || d < 17 || d > 30 + k / 40 || (k < 800 && los(m, p.x, p.y - 4, x * T + 8, y * T + 8))) continue;
    const e = mkEnemy(make({ tx: x, ty: y }), 'raid');
    Object.assign(e, { state: 'search', last: { x: o.x, y: o.y + 6 }, wait: 0 }); S.enemies.push(e); out.push(e); n--;
  }
  return out;
}
const holdNear = () => dist(S.player, S.hold.o) < 110;
// крупный отсчёт по центру экрана, как при эвакуации: [заголовок, секунды, доля полосы, подпись]. Все таймеры миссий и заданий — сюда
function bigClock() {
  if (S.player.dead) return null; const F = S.final, G = S.siege, N = S.sn, h = S.hold; if (S.train) return trainClock(); if (S.fl) return heightClock(); if (S.ff) return ffClock();
  if (F && F.hold > 0) return ['ШМЕЛЬ ЗАВОДИТ «УРАЛ»', F.hold, 1 - F.hold / FIN.hold, 'Держи двор'];
  if (F && F.ride && F.ride.stuck) { const t = FIN_STUCK - F.ride.stuck.t; return ['«УРАЛ» ЗАСТРЯЛ', t, 1 - t / FIN_STUCK, 'Отбивайся, пока Шмель его раскачивает']; }
  if (G && G.rest && !G.end && G.t > 0 && G.wave < WAVES.length - 1) return ['СЛЕДУЮЩАЯ ВОЛНА', G.t, 1 - G.t / SG_REST, 'Перезарядись и займи место'];
  if (N && N.state === 'work' && N.leg < 3) { const t = Math.max(0, SN.work - N.work); return ['ДЕД ПОДЖИГАЕТ СХРОН', t, 1 - t / SN.work, 'Прикрывай его']; }
  if (S.cap && S.cap.call > 0) return ['ПОДМОГА ЧЕРЕЗ', S.cap.call, 1 - S.cap.call / CAP_CALL, 'Связист в казарме, останови его'];
  if (S.alarm > 0) return ['ТРЕВОГА ЧЕРЕЗ', ALARM_T - S.alarm, 1 - S.alarm / ALARM_T, 'Убери того, кто видит, или спрячься'];
  if (h) return [h.s.holdT.toUpperCase(), h.dur - h.t, h.t / h.dur, holdNear() ? 'Не отходи от точки' : 'Вернись к точке, отсчёт стоит'];
  return null;
}
function updateQuest(dt) {
  const h = S.hold; quietTick(dt); trapTick(dt); cipherTick();
  if (h && !S.player.dead && holdNear()) {
    h.t += dt; if (!h.wave && h.t > h.dur * 0.45) { h.wave = true; questWave(h.o, moreFoes(h.s.wave)); alertEnemies(h.o.x, h.o.y, 300); }
    if (h.t >= h.dur) { S.hold = null; if (h.s.end) log(h.s.end, 'radio'); stepDone(h.o); }
  }
  if (S.friend) updateFriend(S.friend, dt);
}
// кого выводят: wait — строка в HUD, hello — первые слова, dead — причины провала, radio — кто и что скажет о гибели, home — место в бункере, talk — фразы там
const FRIENDS = {
  kira: { n: 'Кира', act: 'Поговорить: Кира', spr: () => SPR.kira, hello: 'Сокол?! Живой! Веди, я за тобой.', go: 'Кира идёт за тобой. [E] рядом с ней: ждать или идти следом', wait: 'Кира ждёт, вернись за ней',
    dead: { nade: 'Кира погибла от взрыва.', own: 'Ты попал в Киру.', shot: 'Киру застрелили.' }, radio: 'Дед: «Не уберегли… Возвращайся. Возьмёшь задание у меня и пройдёшь заново.»', home: [34, 16] },
  shmel: { n: 'Шмель', act: 'Отдать аптечку Шмелю', spr: () => SPR.shmel, spd: 0.85, hello: 'Сокол… А я уж с белками прощался. Идём к моему УАЗу, ключи со мной.', go: 'Шмель идёт за тобой к джипу. [E] рядом с ним: ждать или идти следом', wait: 'Шмель ждёт, вернись за ним',
    dead: { nade: 'Шмель погиб от взрыва.', own: 'Ты попал в Шмеля.', shot: 'Шмеля застрелили.' }, radio: 'Кира: «Шмель?.. Шмель, ответь! Нет… Возвращайся. Попробуем ещё раз.»', home: [23, 15] },
};
// спутник: идёт следом или ждёт. Бандиты целятся в героя, но шальная пуля и взрыв его убивают
function takeFriend(o) {
  S.m.objs.splice(S.m.objs.indexOf(o), 1);
  S.friend.hidden = S.friend.stay = false;
  S.bubbles.push({ c: S.friend, t: 3.5, text: FRIENDS[S.friend.who].hello }); SFX.pick(); log(FRIENDS[S.friend.who].go, 'acc');
}
const friendNear = () => { const f = S.friend; return !!f && !f.dead && !f.stay && dist(f, S.player) < 140; }; // рядом и уйдёт вместе с героем
function friendOrder() { const f = S.friend; f.stay = !f.stay; f.far = 0; f.path = null; S.bubbles.push({ c: f, t: 2, text: f.stay ? 'Жду здесь.' : 'Иду!' }); SFX.click(); }
// любое попадание — пуля бандита, своя или граната — и задание провалено: его надо взять заново
function friendHit(f, b) {
  f.dead = true; f.hp = 0; SFX.hit(f); bloodDecal(S.ground, f.x, f.y - 3, true);
  S.m.objs = S.m.objs.filter(o => !(o.step && o.step.escort));
  const F = FRIENDS[f.who]; failQuest(f.g, b.blast ? F.dead.nade : b.team === 0 ? F.dead.own : F.dead.shot, F.radio);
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
  if (d > 24) { goTo(f, p.x, p.y, (d > 60 ? 104 : 64) * f.spd, dt); f.anim += dt * (d > 60 ? 12 : 8); if (f.walkA != null) f.aim = f.walkA; } else f.aim = Math.atan2(p.y - f.y, p.x - f.x);
  f.far = d > 260 ? f.far + dt : 0; if (f.far > 5) { f.x = p.x; f.y = p.y; f.path = null; f.far = 0; } // застряла — догоняет
}
// спасённые живут в бункере: Кира у рации, Шмель у телевизора
function residents(m) {
  placeFolk(m);
  for (const who in FRIENDS) {
    const [tx, ty] = FRIENDS[who].home, q = Object.keys(QUESTS).find(g => QUESTS[g].some(q => q.goal.who === who && qState(g).done[q.id])); if (!q || m.objs.some(o => o.interact === who)) continue;
    OBJ['q_' + who] = FRIENDS[who].spr().front[0]; m.objs.push({ type: 'decor', spr: 'q_' + who, x: tx * T + 8, y: ty * T + 12, tx, ty, interact: who });
  }
}
const KIRA_LINES = ['Тише, ловлю волну. Кто-то живой на 146-й.', 'Дед храпит так, что эфир глушит.', 'Если услышишь меня в рейде, слушай внимательно. Два раза не повторяю.', 'Кот спит на передатчике. Зато тёплый.'];
const SHMEL_LINES = ['Нога заживает. Дед говорит, до свадьбы. Чьей, не говорит.', 'УАЗ мой отъездился: двигатель стуканул у самых ворот. Мне бы новые колёса, я бы вас отсюда за час вывез.', 'Кира меня нашла по тому, как я кнопку жму. Представляешь?', 'Чай у Деда крепкий. Ложка стоит и честь отдаёт.'];
function shmelTalk() { log(`Шмель: «${SHMEL_LINES[(S.shmelN = (S.shmelN || 0) + 1) % SHMEL_LINES.length]}»`, 'radio'); }
