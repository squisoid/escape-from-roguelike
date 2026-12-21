// Данные игры: предметы, оружие, лут, модули базы, навыки.
// Все балансные числа живут здесь, код их только читает.

const ITEMS = {
  pm:      { name: 'ПМ',            type: 'weapon', stack: 1 },
  ak74:    { name: 'АК-74',         type: 'weapon', stack: 1 },
  toz:     { name: 'ТОЗ-34',        type: 'weapon', stack: 1 },
  kedr:    { name: 'ПП-91 «Кедр»',  type: 'weapon', stack: 1 },
  sks:     { name: 'СКС',           type: 'weapon', stack: 1 },
  akm:     { name: 'АКМ',           type: 'weapon', stack: 1 },
  aps:     { name: 'АПС',           type: 'weapon', stack: 1 },
  mp133:   { name: 'МР-133',        type: 'weapon', stack: 1 },
  rpk:     { name: 'РПК',           type: 'weapon', stack: 1 },
  svd:     { name: 'СВД',           type: 'weapon', stack: 1 },
  a762:    { name: 'Патроны 7.62',  type: 'ammo',  stack: 40 },
  grenade: { name: 'Граната РГД-5', type: 'throw', stack: 3 },
  // модули оружия: slot — куда ставится; spread/move/range/cone/look — множители, quiet — тише выстрел
  sup:     { name: 'Глушитель',            type: 'mod', stack: 1, slot: 'muzzle', quiet: 0.35 },
  reddot:  { name: 'Коллиматор',           type: 'mod', stack: 1, slot: 'sight', spread: 0.8 },
  pso:     { name: 'Прицел ПСО',           type: 'mod', stack: 1, slot: 'sight', spread: 0.6, range: 1.2, look: 1.7 },
  grip:    { name: 'Тактическая рукоятка', type: 'mod', stack: 1, slot: 'grip', move: 0.5 },
  tlight:  { name: 'Тактический фонарь',   type: 'mod', stack: 1, slot: 'light', cone: 1.45 },
  comp:    { name: 'Компенсатор',          type: 'mod', stack: 1, slot: 'muzzle', kick: 0.55 },
  cobra:   { name: 'Прицел «Кобра»',       type: 'mod', stack: 1, slot: 'sight', spread: 0.72, look: 1.2 },
  laser:   { name: 'ЛЦУ',                  type: 'mod', stack: 1, slot: 'light', spread: 0.85 },
  extmag:  { name: 'Магазин увеличенный',  type: 'mod', stack: 1, slot: 'mag', magx: 1.5 },
  a9:      { name: 'Патроны 9x18',  type: 'ammo',  stack: 50 },
  a545:    { name: 'Патроны 5.45',  type: 'ammo',  stack: 60 },
  a12:     { name: 'Дробь 12к',     type: 'ammo',  stack: 20 },
  bandage: { name: 'Бинт',          type: 'med',   stack: 5, heal: 15, stopBleed: true, time: 1.5 },
  medkit:  { name: 'Аптечка',       type: 'med',   stack: 2, heal: 60, stopBleed: true, time: 3 },
  stew:    { name: 'Тушёнка',       type: 'med',   stack: 3, heal: 12, food: 45, time: 2 },
  water:   { name: 'Бутылка воды',  type: 'med',   stack: 3, heal: 0, drink: 60, time: 1.5 },
  splint:  { name: 'Шина',          type: 'med',   stack: 2, heal: 0, fix: true, time: 3 },
  bolts:   { name: 'Болты',         type: 'part',  stack: 20 },
  wires:   { name: 'Провода',       type: 'part',  stack: 10 },
  tape:    { name: 'Изолента',      type: 'part',  stack: 10 },
  powder:  { name: 'Порох',         type: 'part',  stack: 10 },
  alcohol: { name: 'Спирт',         type: 'part',  stack: 5 },
  fuel:    { name: 'Канистра',      type: 'part',  stack: 3 },
  battery: { name: 'Аккумулятор',   type: 'part',  stack: 3 },
  gpu:     { name: 'Видеокарта',    type: 'valuable', stack: 3 },
  chain:   { name: 'Золотая цепь',  type: 'valuable', stack: 5 },
  vest1:   { name: 'Бронежилет 6Б2',  type: 'armor', stack: 1, prot: 0.25, dur: 40 },
  vest2:   { name: 'Бронежилет 6Б13', type: 'armor', stack: 1, prot: 0.4,  dur: 80 },
  vest3:   { name: 'Штурмовой 6Б43',  type: 'armor', stack: 1, prot: 0.5,  dur: 120 },
  pack1:   { name: 'Сумка-мешок',     type: 'pack',  stack: 1, slots: 4 },
  pack2:   { name: 'Рейдовый рюкзак', type: 'pack',  stack: 1, slots: 8 },
  pack3:   { name: 'Тактический рюкзак', type: 'pack', stack: 1, slots: 12 },
  tablet:  { name: 'Планшет командира', type: 'quest', stack: 1, desc: 'Сюжетный предмет. Вынеси из рейда.' },
  cipher:  { name: 'Шифроблокнот',      type: 'quest', stack: 1, desc: 'Сюжетный предмет. Вынеси из рейда.' },
  falcon:  { name: 'Кейс «Сокол»',      type: 'quest', stack: 1, desc: 'Сюжетный предмет. Вынеси из рейда.' },
};
// ключи от запертых комнат: по одному на локацию, не тратятся
const KEYS = { // [от чего, где]
  zone: ['склада ГСМ', 'на Промзоне'], forest: ['дачи председателя', 'на Окраине'], city: ['квартиры 17', 'в Городе'], port: ['таможни', 'в Порту'],
  military: ['оружейки', 'на Военной базе'], rail: ['кассы вокзала', 'на Ж/Д станции'], mall: ['кабинета директора', 'в Торговом центре'],
};
for (const k in KEYS) ITEMS['key_' + k] = { name: 'Ключ от ' + KEYS[k][0], type: 'key', stack: 1, loc: k };
const DESC = {
  kedr: 'Компактный пистолет-пулемёт под 9x18. Быстро стреляет, но разброс большой.', sks: 'Самозарядный карабин. Мощный и точный, медленный.',
  akm: 'Калашников под 7.62. Бьёт сильнее АК-74, отдача больше.', a762: 'Мощные патроны для СКС и АКМ.',
  sup: 'Глушит выстрел: враги слышат его гораздо ближе.', reddot: 'Красная точка. Разброс −20%.', pso: 'Оптика. Разброс −40%, дальность пули +20%, камера смотрит дальше.',
  grip: 'Вертикальная рукоятка. Разброс в движении вдвое меньше.', tlight: 'Подствольный фонарь. Луч длиннее и шире.',
  grenade: 'Осколочная граната. [G] — бросить в сторону прицела. Взрыв через 2 секунды, задевает и тебя.',
  pm: 'Пистолет Макарова. Надёжный, но слабый.', ak74: 'Автомат Калашникова. Стреляет очередями.', toz: 'Двустволка. Сносит вблизи, бесполезна вдали.',
  a9: 'Пистолетные патроны.', a545: 'Автоматные патроны.', a12: 'Дробовые патроны.',
  bandage: 'Останавливает кровотечение, немного лечит.', medkit: 'Лечит много и останавливает кровь. Долго накладывать.', stew: 'Сытная тушёнка. Чуть восстанавливает здоровье.',
  bolts: 'Метизы. Нужны для построек и патронов.', wires: 'Медный провод. Электрика базы.', tape: 'Изолента. Чинит всё.', powder: 'Сырьё для патронов.',
  alcohol: 'Медицинский спирт. Сырьё для бинтов и аптечек.', fuel: 'Топливо для генератора.', battery: 'Автомобильный аккумулятор.',
  gpu: 'Ценная электроника для высоких уровней модулей.', chain: 'Золото. Нужна для поздних построек.',
  vest1: 'Лёгкий бронежилет. Гасит часть урона, пока цел.', vest2: 'Тяжёлая броня. Держит автоматную пулю.',
  pack1: 'Простой мешок с лямками.', pack2: 'Вместительный армейский рюкзак.', pack3: 'Большой тактический рюкзак с подсумками.', vest3: 'Тяжёлый штурмовой бронежилет. Держит почти всё.',
  aps: 'Автоматический пистолет Стечкина. Очередь из пистолетного слота.', mp133: 'Помповый дробовик. Шесть патронов, страшен вблизи.',
  rpk: 'Ручной пулемёт. Большой магазин, долго перезаряжать.', svd: 'Снайперская винтовка Драгунова. Огромный урон и дальность.',
  comp: 'Дульный компенсатор. Отдача почти вдвое меньше.', cobra: 'Коллиматор «Кобра». Разброс −28%, обзор чуть дальше.',
  laser: 'Лазерный целеуказатель. Разброс −15%.', extmag: 'Магазин на 50% больше патронов.',
  stew: 'Сытная тушёнка. Утоляет голод, чуть лечит.', water: 'Чистая вода. Утоляет жажду.', splint: 'Фиксирует перелом руки или ноги.',
};
for (const k in DESC) ITEMS[k].desc = DESC[k];
for (const k in KEYS) ITEMS['key_' + k].desc = `Открывает двери ${KEYS[k][0]} ${KEYS[k][1]}. Внутри — сейфы. Не тратится.`;
// цена у торговца за штуку; продажа — 40% (броня — с учётом прочности)
const VALUE = { grenade: 450, kedr: 1600, sks: 2200, akm: 3400, a762: 14, sup: 1400, reddot: 900, pso: 1800, grip: 600, tlight: 500, pm: 300, ak74: 2600, toz: 900, a9: 4, a545: 9, a12: 12, bandage: 60, medkit: 260, stew: 50, bolts: 30, wires: 60, tape: 50, powder: 70,
  alcohol: 80, fuel: 320, battery: 420, gpu: 2600, chain: 900, vest1: 700, vest2: 2200, pack1: 300, pack2: 1300, water: 40, splint: 180, tablet: 0, cipher: 0, falcon: 0, aps: 1400, mp133: 1500, rpk: 4200, svd: 6500, comp: 800, cobra: 1100, laser: 700, extmag: 1000, vest3: 5000, pack3: 3200,
  key_zone: 2500, key_forest: 2000, key_city: 3000, key_port: 3500, key_military: 6000, key_rail: 3000, key_mall: 4500 };
for (const k in VALUE) ITEMS[k].value = VALUE[k];
// ассортимент Барахольщика: [id, сколько за покупку]
const TRADER = [['a9', 30], ['a545', 30], ['a762', 20], ['a12', 10], ['bandage', 1], ['medkit', 1], ['splint', 1], ['stew', 1], ['water', 1], ['bolts', 1], ['tape', 1], ['wires', 1], ['powder', 1], ['fuel', 1],
  ['pm', 1], ['toz', 1], ['kedr', 1], ['sks', 1], ['ak74', 1], ['akm', 1], ['grenade', 1], ['aps', 1], ['mp133', 1], ['rpk', 1], ['svd', 1], ['grip', 1], ['tlight', 1], ['laser', 1], ['comp', 1], ['extmag', 1], ['reddot', 1], ['cobra', 1], ['sup', 1], ['pso', 1], ['vest1', 1], ['vest2', 1], ['vest3', 1], ['pack1', 1], ['pack2', 1], ['pack3', 1], ...Object.keys(KEYS).map(k => ['key_' + k, 1])];

// rate: пауза между выстрелами, life: дальность в секундах полёта пули
const WEAPONS = {
  pm:   { kick: 1, ammo: 'a9',   mag: 8,  dmg: 21, rate: 0.2,  spread: 0.05,  pellets: 1, auto: false, reload: 1.3, life: 0.55, snd: 0, slots: ['muzzle', 'light'], pistol: true },
  aps:  { kick: 0.9, ammo: 'a9', mag: 20, dmg: 17, rate: 0.09, spread: 0.075, pellets: 1, auto: true,  reload: 1.5, life: 0.55, snd: 0, slots: ['muzzle', 'light', 'mag'], pistol: true },
  mp133: { kick: 3, ammo: 'a12', mag: 6,  dmg: 14, rate: 0.6,  spread: 0.17,  pellets: 7, auto: false, reload: 2.6, life: 0.42, snd: 2, slots: ['sight', 'light'] },
  rpk:  { kick: 1.2, ammo: 'a545', mag: 45, dmg: 25, rate: 0.095, spread: 0.065, pellets: 1, auto: true, reload: 3.4, life: 0.9, snd: 1, slots: ['muzzle', 'sight', 'light', 'mag'] },
  svd:  { kick: 3, ammo: 'a762', mag: 10, dmg: 70, rate: 0.5,  spread: 0.012, pellets: 1, auto: false, reload: 2.8, life: 1.25, snd: 1, slots: ['muzzle', 'sight', 'mag'] },
  kedr: { kick: 0.9, ammo: 'a9',   mag: 20, dmg: 12, rate: 0.085, spread: 0.1,  pellets: 1, auto: true,  reload: 1.6, life: 0.5,  snd: 0, slots: ['muzzle', 'sight', 'light', 'mag'] },
  ak74: { kick: 1, ammo: 'a545', mag: 30, dmg: 24, rate: 0.1,  spread: 0.06,  pellets: 1, auto: true,  reload: 2.2, life: 0.8,  snd: 1, slots: ['muzzle', 'sight', 'grip', 'light', 'mag'] },
  akm:  { kick: 1.6, ammo: 'a762', mag: 30, dmg: 32, rate: 0.12, spread: 0.075, pellets: 1, auto: true,  reload: 2.4, life: 0.85, snd: 1, slots: ['muzzle', 'sight', 'grip', 'light', 'mag'] },
  sks:  { kick: 2.2, ammo: 'a762', mag: 10, dmg: 44, rate: 0.32, spread: 0.025, pellets: 1, auto: false, reload: 2.6, life: 1.0,  snd: 1, slots: ['muzzle', 'sight', 'light'] },
  toz:  { kick: 3, ammo: 'a12',  mag: 2,  dmg: 13, rate: 0.3,  spread: 0.2,   pellets: 6, auto: false, reload: 2.0, life: 0.38, snd: 2, slots: ['light'] },
};

// [id, мин, макс, вес]
const LOOT = {
  crate:   [['a9', 8, 16, 3], ['a545', 10, 30, 2], ['a12', 4, 8, 2], ['powder', 1, 2, 2], ['bandage', 1, 2, 2], ['stew', 1, 1, 2], ['tape', 1, 1, 1], ['vest1', 1, 1, 0.4], ['pack1', 1, 1, 0.5], ['a762', 10, 20, 1.5], ['grenade', 1, 2, 0.8], ['reddot', 1, 1, 0.3], ['grip', 1, 1, 0.3], ['tlight', 1, 1, 0.3], ['comp', 1, 1, 0.3], ['cobra', 1, 1, 0.2], ['laser', 1, 1, 0.3], ['extmag', 1, 1, 0.2], ['mp133', 1, 1, 0.15], ['aps', 1, 1, 0.15]],
  toolbox: [['bolts', 2, 5, 4], ['wires', 1, 2, 3], ['tape', 1, 2, 3], ['battery', 1, 1, 1], ['powder', 1, 1, 1]],
  medbag:  [['bandage', 1, 3, 4], ['medkit', 1, 1, 2], ['alcohol', 1, 2, 3], ['stew', 1, 2, 2], ['splint', 1, 1, 2], ['water', 1, 1, 2]],
  jacket:  [['a9', 4, 10, 2], ['chain', 1, 1, 1], ['alcohol', 1, 1, 1], ['stew', 1, 1, 2], ['water', 1, 1, 2], ['wires', 1, 1, 1], ['tape', 1, 1, 1]],
  safe:    [['gpu', 1, 1, 2], ['chain', 1, 2, 3], ['battery', 1, 1, 1], ['vest2', 1, 1, 0.6], ['pack2', 1, 1, 0.6], ['sup', 1, 1, 0.5], ['pso', 1, 1, 0.4], ['vest3', 1, 1, 0.2], ['pack3', 1, 1, 0.2], ['svd', 1, 1, 0.1], ...Object.keys(KEYS).map(k => ['key_' + k, 1, 1, 0.12])],
  airdrop: [['akm', 1, 1, 1], ['vest2', 1, 1, 1], ['pso', 1, 1, 1], ['sup', 1, 1, 1], ['gpu', 1, 2, 1.5], ['medkit', 1, 2, 2], ['a762', 30, 40, 2], ['grenade', 2, 3, 1.5], ['pack2', 1, 1, 0.7], ['svd', 1, 1, 0.6], ['rpk', 1, 1, 0.6], ['vest3', 1, 1, 0.5], ['pack3', 1, 1, 0.5]],
  bandit:  [['bandage', 1, 1, 2], ['stew', 1, 1, 2], ['chain', 1, 1, 0.5], ['alcohol', 1, 1, 1], ['bolts', 1, 2, 1], ['powder', 1, 1, 1], ['tlight', 1, 1, 0.2], ['comp', 1, 1, 0.1], ['laser', 1, 1, 0.1], ['grip', 1, 1, 0.15], ['grenade', 1, 1, 0.4]],
};

const CONT_NAMES = { airdrop: 'Груз с самолёта', crate: 'Военный ящик', toolbox: 'Ящик с инструментами', medbag: 'Медсумка', jacket: 'Куртка', safe: 'Сейф', cabinet: 'Шкаф', uaz: 'Разбитый УАЗ', body: 'Тело' };

// cost[i] / req[i]: переход с уровня i на i+1
const MODULES = {
  generator: {
    name: 'Генератор', max: 2,
    desc: ['Сломан. На базе темно.', 'Свет и питание. Можно строить модули.', 'Стабильное питание. Открывает 3-и уровни модулей.'],
    cost: [{ fuel: 1, wires: 2 }, { fuel: 2, battery: 1, bolts: 4 }],
    req: [{}, {}],
  },
  workbench: {
    name: 'Верстак', max: 3,
    desc: ['Не построен.', 'Крафт патронов 9x18.', 'Крафт 5.45 и дроби, сборка ТОЗ-34.', 'Тюнинг оружия: урон +15%.'],
    cost: [{ bolts: 4, tape: 1 }, { bolts: 8, wires: 2, powder: 2 }, { gpu: 1, bolts: 10, battery: 1 }],
    req: [{ generator: 1 }, { generator: 1 }, { generator: 2 }],
  },
  medstation: {
    name: 'Медпункт', max: 3,
    desc: ['Не построен. Между рейдами лечишься только до 60%.', 'На базе здоровье восстанавливается: 0.5 ед/с. Крафт бинтов.', 'Восстановление 1 ед/с. Крафт аптечек.', 'Восстановление 1.5 ед/с. Макс. здоровье +25.'],
    cost: [{ bandage: 2, alcohol: 1 }, { alcohol: 3, tape: 2, wires: 1 }, { gpu: 1, medkit: 2, chain: 2 }],
    req: [{ generator: 1 }, { generator: 1 }, { generator: 2 }],
  },
  stash: {
    name: 'Схрон', max: 3,
    desc: ['20 мест.', '35 мест.', '60 мест.', '100 мест.'],
    cost: [{ bolts: 3 }, { bolts: 6, tape: 2 }, { chain: 3, bolts: 10 }],
    req: [{}, { generator: 1 }, { generator: 2 }],
  },
  range: {
    name: 'Тир', max: 2,
    desc: ['Не построен.', 'Опыт стрельбы x1.5.', 'Опыт стрельбы x2, разброс -15%.'],
    cost: [{ bolts: 5, a9: 30 }, { a545: 60, tape: 2, wires: 2 }],
    req: [{ generator: 1 }, { generator: 2 }],
  },
};
// детали для построек: у Барахольщика по 1 шт каждой, завоз — после каждого рейда
const PARTS = new Set(Object.values(MODULES).flatMap(m => m.cost.flatMap(c => Object.keys(c))).filter(k => ['part', 'valuable'].includes(ITEMS[k].type)));
const STASH_SLOTS = [20, 35, 60, 100];

const RECIPES = [
  { m: 'workbench',  l: 1, out: ['a9', 24],    in: { powder: 1, bolts: 1 } },
  { m: 'workbench',  l: 2, out: ['a545', 30],  in: { powder: 2, bolts: 1 } },
  { m: 'workbench',  l: 2, out: ['a12', 10],   in: { powder: 1, bolts: 1 } },
  { m: 'workbench',  l: 2, out: ['toz', 1],    in: { bolts: 6, tape: 2 } },
  { m: 'workbench',  l: 1, out: ['pack1', 1],  in: { tape: 2, wires: 1 } },
  { m: 'workbench',  l: 3, out: ['vest1', 1],  in: { bolts: 8, tape: 3 } },
  { m: 'medstation', l: 1, out: ['bandage', 2], in: { alcohol: 1 } },
  { m: 'medstation', l: 2, out: ['medkit', 1], in: { alcohol: 2, bandage: 2 } },
];

const SKILLS = {
  shooting:  { name: 'Стрельба',     desc: 'Разброс -4% за уровень' },
  endurance: { name: 'Выносливость', desc: 'Бег +0.5 с за уровень' },
  strength:  { name: 'Сила',         desc: '+1 слот рюкзака за уровень' },
  search:    { name: 'Поиск',        desc: 'Обыск быстрее на 6% за уровень' },
  vitality:  { name: 'Живучесть',    desc: '+5 к макс. здоровью за уровень' },
};

// опасность 1–5: от неё зависит оружие бандитов и шанс модулей на их стволах
// боссы локаций: hp, оружие с модулями, охрана, скорость/меткость/зрение, гранаты, особый лут
const BOSSES = {
  zone:     { name: 'Бригадир', say: 'Кто пустил чужого? Валите его!', desc: 'Главный у бандитов. Держит при себе двух бойцов.', hp: 240, w: 'akm', mods: {}, guards: 2, loot: [['chain', 1], ['a762', 30], ['medkit', 1], ['vest2', 1, 60]] },
  forest:   { name: 'Лесник', say: 'Тише... Я тебя вижу.', desc: 'Одиночка-снайпер. Видит издалека и стреляет точно.', hp: 190, w: 'sks', mods: { sight: 'pso' }, sight: 330, acc: 0.35, loot: [['pso', 1], ['a762', 40], ['medkit', 1], ['stew', 2]] },
  city:     { name: 'Валет', say: 'Ну что, сыграем?', desc: 'Быстрый и тихий: Кедр с глушителем, двое подручных.', hp: 190, w: 'kedr', mods: { muzzle: 'sup', sight: 'reddot' }, guards: 2, spd: 1.6, loot: [['sup', 1], ['gpu', 1], ['a9', 40], ['medkit', 1]] },
  port:     { name: 'Боцман', say: 'Сейчас я тебя на дно отправлю!', desc: 'Здоровяк с дробовиком. Выдерживает очень много.', hp: 360, w: 'toz', mods: { light: 'tlight' }, guards: 2, spd: 0.8, loot: [['chain', 2], ['a12', 16], ['vest2', 1, 80], ['alcohol', 2]] },
  military: { name: 'Полковник', say: 'Нарушитель на объекте! Огонь!', desc: 'Лучшее снаряжение, трое охранников, бросает гранаты.', hp: 320, w: 'akm', mods: { sight: 'pso', grip: 'grip', light: 'tlight' }, guards: 3, acc: 0.7, nades: 3, loot: [['vest2', 1, 100], ['pack2', 1], ['grenade', 2], ['a762', 60], ['gpu', 1]] },
  rail:     { name: 'Машинист', say: 'Поезд дальше не идёт!', desc: 'Засел у вокзала. Закидывает гранатами, кто подходит.', hp: 260, w: 'ak74', mods: { grip: 'grip' }, guards: 1, nades: 3, loot: [['grenade', 2], ['battery', 1], ['a545', 40], ['medkit', 1]] },
  mall:     { name: 'Хозяин', say: 'Магазин закрыт. Навсегда.', desc: 'Держит торговый центр. Охрана из трёх человек.', hp: 280, w: 'akm', mods: { sight: 'reddot', muzzle: 'sup' }, guards: 3, loot: [['chain', 3], ['gpu', 1], ['reddot', 1], ['medkit', 1]] },
};
// реплики бандитов
const BARKS = {
  spot: ['Вон он!', 'Контакт!', 'Стой, сука!', 'Чужой!', 'Мочи его!', 'Слышь, ты кто?'],
  reload: ['Перезаряжаюсь!', 'Пустой!', 'Прикрой!'],
  hurt: ['Я ранен!', 'Зацепило!', 'А-а-а!'],
  lost: ['Куда делся?', 'Ищите его!', 'Тихо... ушёл?'],
  nade: ['Граната!', 'Ложись!'],
};
// ежедневные задания: шаблоны, тип и число берутся по дате
const DAILY = [
  { type: 'kill', n: [3, 6], text: n => `Убить ${n} бандитов на локации «%L»`, loc: true, pay: 250 },
  { type: 'pkill', n: [2, 4], text: n => `Убить ${n} врагов из пистолета`, pay: 450 },
  { type: 'nkill', n: [1, 2], text: n => `Убить ${n} врагов гранатой`, pay: 700 },
  { type: 'search', n: [6, 12], text: n => `Обыскать ${n} контейнеров`, pay: 120 },
  { type: 'extract', n: [1, 1], text: () => 'Выбраться живым с локации «%L»', loc: true, pay: 1500 },
  { type: 'boss', n: [1, 1], text: () => 'Убить босса на локации «%L»', loc: true, pay: 4000 },
];
const DANGER = {
  1: { name: 'Низкая',     w: { pm: 6, toz: 3, kedr: 1 }, boss: 'kedr', mods: 0.03 },
  2: { name: 'Умеренная',  w: { pm: 5, toz: 3, kedr: 2, ak74: 1, mp133: 1 }, boss: 'ak74', mods: 0.07 },
  3: { name: 'Высокая',    w: { pm: 3, toz: 2, mp133: 2, aps: 1, kedr: 2, ak74: 2, sks: 1 }, boss: 'akm', mods: 0.12 },
  4: { name: 'Очень высокая', w: { toz: 1, mp133: 2, aps: 1, kedr: 2, ak74: 3, sks: 2, akm: 1, rpk: 1, svd: 0.5 }, boss: 'akm', mods: 0.18 },
  5: { name: 'Смертельная', w: { kedr: 1, mp133: 1, ak74: 3, sks: 2, akm: 3, rpk: 2, svd: 1 }, boss: 'akm', mods: 0.27 },
};
const LOCATIONS = {
  zone:  { name: 'Промзона',  desc: 'Контейнеры, цеха, много запчастей. Бандитов много.', ground: ',', enemies: 14, danger: 3, map: { x: 142, y: 38 } },
  forest:{ name: 'Окраина',   desc: 'Лес и дачные домики. Меньше врагов, больше медицины.', ground: '"', enemies: 10, danger: 2, map: { x: 52, y: 30 } },
  rail:  { name: 'Ж/Д станция', desc: 'Пути с брошенными вагонами, перрон и вокзал. Мало укрытий между путями.', ground: ',', enemies: 13, danger: 3, map: { x: 146, y: 97 } },
  city:  { name: 'Город',     desc: 'Кварталы, дворы и брошенные машины. Много квартир с хабаром, много засад.', ground: '.', enemies: 16, danger: 3, map: { x: 84, y: 50 } },
  mall:  { name: 'Торговый центр', desc: 'Огромный ТЦ с магазинами и парковкой. Богатый лут внутри, тесный бой.', ground: '.', enemies: 17, danger: 4, map: { x: 62, y: 80 } },
  port:  { name: 'Порт',      desc: 'Причалы, склады и сотни контейнеров. Море отрезает южный край.', ground: ',', enemies: 17, danger: 4, map: { x: 178, y: 78 } },
  military: { name: 'Военная база', desc: 'Бетонный периметр, казармы и склады. Хорошо вооружённые бандиты, лучшие ящики.', ground: '"', enemies: 20, danger: 5, map: { x: 20, y: 16 } },
};

// задания: goal.type = fetch (принести в схрон) / kill / boss / extract / build
// сюжетные рейды: открываются по заданиям Деда (need — сколько его заданий выполнено) и по порядку
const STORY = [
  { name: 'Место засады', loc: 'forest', seed: 4101, need: 2, map: { x: 34, y: 52 }, item: 'tablet', reward: { money: 2000, items: [['medkit', 1]] },
    intro: 'Дед: «Колонна, в которой ты ехал, шла не просто так. У командира был планшет — я видел его по рации. Найди тайник у места засады на Окраине и вынеси его.»',
    outro: 'На планшете маршрут до военной базы и пометка: «Груз „Сокол“. Не допустить потери любой ценой». Дед долго молчит: «Значит, засаду ждали. Кто-то знал маршрут.»' },
  { name: 'Позывной «Сокол»', loc: 'rail', seed: 4202, need: 6, map: { x: 118, y: 90 }, item: 'cipher', reward: { money: 4000, items: [['pso', 1]] },
    intro: 'Дед: «На станции застрял вагон связи. Если там остался шифроблокнот — прочтём, что было на планшете. Там Машинист шастает, осторожно.»',
    outro: 'Дед расшифровал записи: колонну сдал свой — штаб ЧВК договорился с Полковником. «Сокол» — это кейс, и он сейчас на военной базе.' },
  { name: 'Последний рейс', loc: 'military', seed: 4303, need: 8, map: { x: 44, y: 8 }, item: 'falcon', reward: { money: 10000, items: [['vest3', 1], ['svd', 1]] },
    intro: 'Дед: «Полковника больше нет, но кейс ещё на базе. Это наш билет отсюда. Забери „Сокол“ и уходи живым.»',
    outro: 'Кейс у вас. Внутри — документы, за которые штаб отдаст что угодно. Дед улыбается впервые: «Теперь торговаться будем мы.» Конец первой главы.' },
];
const QUESTS = {
  ded: [
    { name: 'Свет в конце', text: 'Без света мы тут как кроты. Запусти генератор — канистра и провода у тебя в схроне.', goal: { type: 'build', m: 'generator', l: 1 }, reward: { money: 300, items: [['bandage', 3]] } },
    { name: 'Разведка боем', text: 'Сходи на Окраину, глянь, что там творится, и вернись живым. Мне нужен глаз.', goal: { type: 'extract', loc: 'forest' }, reward: { money: 500, items: [['a9', 40]] } },
    { name: 'Верстак', text: 'Руки без инструмента — пустые. Собери верстак, будем мастерить.', goal: { type: 'build', m: 'workbench', l: 1 }, reward: { money: 400, items: [['tape', 2]] } },
    { name: 'Аптечка на чёрный день', text: 'Принеси спирт и пару бинтов. Медпункт сам себя не соберёт.', goal: { type: 'fetch', items: { alcohol: 2, bandage: 3 } }, reward: { money: 600, items: [['medkit', 1]] } },
    { name: 'Чистка промзоны', text: 'Бандиты на промзоне совсем обнаглели. Убери пятерых.', goal: { type: 'kill', loc: 'zone', n: 5 }, reward: { money: 1200, items: [['vest1', 1]] } },
    { name: 'Голова Бригадира', text: 'Бригадир — главный у них. Пока он жив, покоя не будет.', goal: { type: 'boss', loc: 'zone', n: 1 }, reward: { money: 3000, items: [['pack2', 1]] } },
    { name: 'Стрелочник', text: 'На станции засел Машинист, швыряет гранаты во всё, что движется. Останови его.', goal: { type: 'boss', loc: 'rail', n: 1 }, reward: { money: 3500, items: [['grenade', 3]] } },
    { name: 'Последний приказ', text: 'Полковник с военной базы — самый опасный из них. Справишься с ним — справишься с кем угодно.', goal: { type: 'boss', loc: 'military', n: 1 }, reward: { money: 6000, items: [['akm', 1], ['pso', 1]] } },
  ],
  trader: [
    { name: 'Первая сделка', text: 'Ты новенький? Принеси пару банок тушёнки — проверю, что ты не трепло.', goal: { type: 'fetch', items: { stew: 2 } }, reward: { money: 400 } },
    { name: 'Проводка', text: 'Мне нужны провода и изолента. Много. Ну, сколько найдёшь — нет, ровно столько.', goal: { type: 'fetch', items: { wires: 3, tape: 2 } }, reward: { money: 900, items: [['a545', 30]] } },
    { name: 'Конкуренты', text: 'Бандиты с Окраины перехватывают мои посылки. Трое — и мы в расчёте.', goal: { type: 'kill', loc: 'forest', n: 3 }, reward: { money: 1000, items: [['pack1', 1]] } },
    { name: 'Железо', text: 'Покупатель ищет видеокарту и аккумулятор. Не спрашивай зачем.', goal: { type: 'fetch', items: { gpu: 1, battery: 1 } }, reward: { money: 4500 } },
    { name: 'Золотая лихорадка', text: 'Цепи. Золотые. Две штуки. Плачу больше, чем на прилавке.', goal: { type: 'fetch', items: { chain: 2 } }, reward: { money: 2600, items: [['vest2', 1]] } },
    { name: 'Лесной стрелок', text: 'Лесник на Окраине снимает моих курьеров с трёхсот шагов. Убери его.', goal: { type: 'boss', loc: 'forest', n: 1 }, reward: { money: 2500, items: [['sks', 1]] } },
    { name: 'Карточный долг', text: 'Валет в Городе мне должен. Долг он уже не вернёт, так что верни мне его голову.', goal: { type: 'boss', loc: 'city', n: 1 }, reward: { money: 3500, items: [['sup', 1]] } },
    { name: 'Мокрое дело', text: 'Боцман в порту перекрыл мне контрабанду. Он здоровый, бери патронов побольше.', goal: { type: 'boss', loc: 'port', n: 1 }, reward: { money: 4000, items: [['vest2', 1]] } },
    { name: 'Смена владельца', text: 'Торговый центр будет моим. Осталось убрать Хозяина.', goal: { type: 'boss', loc: 'mall', n: 1 }, reward: { money: 5000, items: [['gpu', 1]] } },
  ],
};
