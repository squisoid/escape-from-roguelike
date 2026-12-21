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
  // модули оружия: slot — куда ставится; fits — классы оружия (WEAPONS[].cls), на которые встаёт; fam — семейство (одна роль в разных классах)
  // spread/move/range/cone/look — множители, quiet — тише выстрел, magx — ёмкость магазина
  // прицелы, рукоятка, фонарь и ЛЦУ для длинного ствола ставятся на планку — общие; магазины и дульные — у каждого класса свои
  sup:     { name: 'Глушитель ПБС (автомат)',       type: 'mod', stack: 1, slot: 'muzzle', fam: 'sup', fits: ['ar'], quiet: 0.35 },
  sup_p:   { name: 'Глушитель пистолетный',         type: 'mod', stack: 1, slot: 'muzzle', fam: 'sup', fits: ['pistol'], quiet: 0.35 },
  sup_smg: { name: 'Глушитель для ПП',              type: 'mod', stack: 1, slot: 'muzzle', fam: 'sup', fits: ['smg'], quiet: 0.35 },
  sup_r:   { name: 'Глушитель винтовочный',         type: 'mod', stack: 1, slot: 'muzzle', fam: 'sup', fits: ['rifle'], quiet: 0.35 },
  comp:    { name: 'ДТК (автомат)',                 type: 'mod', stack: 1, slot: 'muzzle', fam: 'comp', fits: ['ar'], kick: 0.55 },
  comp_p:  { name: 'Компенсатор пистолетный',       type: 'mod', stack: 1, slot: 'muzzle', fam: 'comp', fits: ['pistol'], kick: 0.55 },
  comp_smg: { name: 'Компенсатор для ПП',           type: 'mod', stack: 1, slot: 'muzzle', fam: 'comp', fits: ['smg'], kick: 0.55 },
  comp_mg: { name: 'ДТК пулемётный',                type: 'mod', stack: 1, slot: 'muzzle', fam: 'comp', fits: ['mg'], kick: 0.55 },
  comp_r:  { name: 'Пламегаситель винтовочный',     type: 'mod', stack: 1, slot: 'muzzle', fam: 'comp', fits: ['rifle'], kick: 0.55 },
  reddot:  { name: 'Коллиматор',           type: 'mod', stack: 1, slot: 'sight', fam: 'reddot', fits: ['smg', 'ar', 'mg', 'rifle', 'shotgun'], spread: 0.8 },
  pso:     { name: 'Прицел ПСО',           type: 'mod', stack: 1, slot: 'sight', fam: 'pso', fits: ['ar', 'mg', 'rifle'], spread: 0.6, range: 1.2, look: 1.7 },
  grip:    { name: 'Тактическая рукоятка', type: 'mod', stack: 1, slot: 'grip', fam: 'grip', fits: ['ar'], move: 0.5 },
  tlight:  { name: 'Тактический фонарь',   type: 'mod', stack: 1, slot: 'light', fam: 'tlight', fits: ['smg', 'ar', 'mg', 'rifle', 'shotgun'], cone: 1.45 },
  tlight_p: { name: 'Пистолетный фонарь',  type: 'mod', stack: 1, slot: 'light', fam: 'tlight', fits: ['pistol'], cone: 1.45 },
  cobra:   { name: 'Прицел «Кобра»',       type: 'mod', stack: 1, slot: 'sight', fam: 'cobra', fits: ['smg', 'ar', 'mg', 'rifle', 'shotgun'], spread: 0.72, look: 1.2 },
  laser:   { name: 'ЛЦУ',                  type: 'mod', stack: 1, slot: 'light', fam: 'laser', fits: ['smg', 'ar', 'mg', 'rifle', 'shotgun'], spread: 0.85 },
  laser_p: { name: 'ЛЦУ пистолетный',      type: 'mod', stack: 1, slot: 'light', fam: 'laser', fits: ['pistol'], spread: 0.85 },
  extmag:  { name: 'Магазин АК на 45',     type: 'mod', stack: 1, slot: 'mag', fam: 'mag', fits: ['ar'], magx: 1.5 },
  mag_p:   { name: 'Удлинённый пистолетный магазин', type: 'mod', stack: 1, slot: 'mag', fam: 'mag', fits: ['pistol'], magx: 1.5 },
  mag_smg: { name: 'Магазин ПП на 30',     type: 'mod', stack: 1, slot: 'mag', fam: 'mag', fits: ['smg'], magx: 1.5 },
  mag_mg:  { name: 'Барабан РПК на 75',    type: 'mod', stack: 1, slot: 'mag', fam: 'mag', fits: ['mg'], magx: 75 / 45 },
  mag_r:   { name: 'Магазин СВД на 20',    type: 'mod', stack: 1, slot: 'mag', fam: 'mag', fits: ['rifle'], magx: 2 },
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
  // шлем гасит урон только от попаданий в голову (HEAD); cone — множитель луча фонаря, как у модулей
  helm0:   { name: 'Строительная каска', type: 'helmet', stack: 1, prot: 0.2, dur: 20 },
  helm1:   { name: 'Каска СШ-68',     type: 'helmet', stack: 1, prot: 0.35, dur: 40 },
  helm2:   { name: 'Шлем 6Б47',       type: 'helmet', stack: 1, prot: 0.5,  dur: 70 },
  helm3:   { name: 'Шлем оператора',  type: 'helmet', stack: 1, prot: 0.55, dur: 90, cone: 1.35 },
  helm4:   { name: 'Шлем «Алтын»',    type: 'helmet', stack: 1, prot: 0.75, dur: 140 },
  vest1:   { name: 'Бронежилет 6Б2',  type: 'armor', stack: 1, prot: 0.25, dur: 40 },
  vest2:   { name: 'Бронежилет 6Б13', type: 'armor', stack: 1, prot: 0.4,  dur: 80 },
  vest3:   { name: 'Штурмовой 6Б43',  type: 'armor', stack: 1, prot: 0.5,  dur: 120 },
  pack1:   { name: 'Сумка-мешок',     type: 'pack',  stack: 1, slots: 6 },
  pack2:   { name: 'Рейдовый рюкзак', type: 'pack',  stack: 1, slots: 18 },
  pack3:   { name: 'Тактический рюкзак', type: 'pack', stack: 1, slots: 30 },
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
  helm0: 'Оранжевый пластик со стройки. От осколка спасёт, от пули вряд ли.', helm1: 'Старая стальная каска. Лучше, чем ничего.', helm2: 'Армейский шлем в чехле, с очками. Держит автоматную пулю.', helm3: 'Лёгкий тактический шлем с ночником. Луч фонаря достаёт дальше.', helm4: 'Титановый шлем с забралом. Тяжёлый, зато голову почти не пробить. В продаже не бывает.',
  vest1: 'Лёгкий бронежилет. Гасит часть урона, пока цел.', vest2: 'Тяжёлая броня. Держит автоматную пулю.',
  pack1: 'Простой мешок с лямками.', pack2: 'Вместительный армейский рюкзак.', pack3: 'Большой тактический рюкзак с подсумками.', vest3: 'Тяжёлый штурмовой бронежилет. Держит почти всё.',
  aps: 'Автоматический пистолет Стечкина. Очередь из пистолетного слота.', mp133: 'Помповый дробовик. Шесть патронов, страшен вблизи.',
  rpk: 'Ручной пулемёт. Большой магазин, долго перезаряжать.', svd: 'Снайперская винтовка Драгунова. Огромный урон и дальность.',
  comp: 'Дульный компенсатор. Отдача почти вдвое меньше.', cobra: 'Коллиматор «Кобра». Разброс −28%, обзор чуть дальше.',
  laser: 'Лазерный целеуказатель. Разброс −15%.', extmag: 'Удлинённый магазин для АК-74 и АКМ: 45 патронов вместо 30.',
  sup_p: 'Глушитель на ствол ПМ или АПС. Враги слышат выстрел гораздо ближе.', sup_smg: 'Глушитель для «Кедра». Враги слышат выстрел гораздо ближе.',
  sup_r: 'Глушитель для СКС и СВД. Враги слышат выстрел гораздо ближе.',
  comp_p: 'Компенсатор с окнами на пистолет. Отдача почти вдвое меньше.', comp_smg: 'Компенсатор для «Кедра». Отдача почти вдвое меньше.',
  comp_mg: 'Дульный тормоз-компенсатор для РПК. Отдача почти вдвое меньше.', comp_r: 'Щелевой пламегаситель для СКС и СВД. Отдача почти вдвое меньше.',
  tlight_p: 'Компактный фонарь под ствол пистолета. Луч длиннее и шире.', laser_p: 'Компактный лазер под ствол пистолета. Разброс −15%.',
  mag_p: 'Магазин с удлинителем, торчит из рукояти. ПМ: 12 патронов вместо 8, АПС: 30 вместо 20.', mag_smg: 'Длинный магазин для «Кедра»: 30 патронов вместо 20.',
  mag_mg: 'Барабанный магазин для РПК: 75 патронов вместо 45.', mag_r: 'Сдвоенный магазин для СВД: 20 патронов вместо 10.',
  stew: 'Сытная тушёнка. Утоляет голод, чуть лечит.', water: 'Чистая вода. Утоляет жажду.', splint: 'Фиксирует перелом руки или ноги.',
};
for (const k in DESC) ITEMS[k].desc = DESC[k];
for (const k in KEYS) ITEMS['key_' + k].desc = `Открывает двери ${KEYS[k][0]} ${KEYS[k][1]}. Внутри — сейфы. Не тратится.`;
// цена у торговца за штуку; продажа — 40% (броня — с учётом прочности)
const VALUE = { grenade: 450, kedr: 1600, sks: 2200, akm: 3400, a762: 14, sup: 1400, reddot: 900, pso: 1800, grip: 600, tlight: 500, pm: 300, ak74: 2600, toz: 900, a9: 4, a545: 9, a12: 12, bandage: 60, medkit: 260, stew: 50, bolts: 30, wires: 60, tape: 50, powder: 70,
  alcohol: 80, fuel: 320, battery: 420, gpu: 2600, chain: 900, helm0: 150, helm1: 450, helm2: 1500, helm3: 3600, helm4: 6500, vest1: 700, vest2: 2200, pack1: 300, pack2: 1300, water: 40, splint: 180, tablet: 0, cipher: 0, falcon: 0, aps: 1400, mp133: 1500, rpk: 4200, svd: 6500, comp: 800, cobra: 1100, laser: 700, extmag: 1000, sup_p: 1100, sup_smg: 1200, sup_r: 1700, comp_p: 600, comp_smg: 700, comp_mg: 900, comp_r: 900, tlight_p: 450, laser_p: 650, mag_p: 600, mag_smg: 800, mag_mg: 2200, mag_r: 1400, vest3: 5000, pack3: 3200,
  key_zone: 2500, key_forest: 2000, key_city: 3000, key_port: 3500, key_military: 6000, key_rail: 3000, key_mall: 4500 };
for (const k in VALUE) ITEMS[k].value = VALUE[k];
// ассортимент Барахольщика: [id, сколько за покупку]
const TRADER = [['a9', 30], ['a545', 30], ['a762', 20], ['a12', 10], ['bandage', 1], ['medkit', 1], ['splint', 1], ['stew', 1], ['water', 1], ['bolts', 1], ['tape', 1], ['wires', 1], ['powder', 1], ['fuel', 1],
  ['pm', 1], ['toz', 1], ['kedr', 1], ['sks', 1], ['ak74', 1], ['akm', 1], ['grenade', 1], ['aps', 1], ['mp133', 1], ['rpk', 1], ['svd', 1], ['grip', 1], ['tlight', 1], ['laser', 1], ['tlight_p', 1], ['laser_p', 1], ['comp', 1], ['comp_p', 1], ['comp_smg', 1], ['comp_mg', 1], ['comp_r', 1], ['extmag', 1], ['mag_p', 1], ['mag_smg', 1], ['mag_mg', 1], ['mag_r', 1], ['reddot', 1], ['cobra', 1], ['sup', 1], ['sup_p', 1], ['sup_smg', 1], ['sup_r', 1], ['pso', 1], ['helm0', 1], ['helm1', 1], ['helm2', 1], ['helm3', 1], ['vest1', 1], ['vest2', 1], ['vest3', 1], ['pack1', 1], ['pack2', 1], ['pack3', 1], ...Object.keys(KEYS).map(k => ['key_' + k, 1])];

// rate: пауза между выстрелами, life: дальность в секундах полёта пули
// классы оружия: от класса зависит, какие модули встают (ITEMS[].fits)
const CLASS_N = { pistol: 'Пистолет', smg: 'Пистолет-пулемёт', ar: 'Автомат', mg: 'Пулемёт', rifle: 'Винтовка', shotgun: 'Дробовик' };
const WEAPONS = {
  pm:   { cls: 'pistol', kick: 1, ammo: 'a9',   mag: 8,  dmg: 21, rate: 0.2,  spread: 0.05,  pellets: 1, auto: false, reload: 1.3, life: 0.55, snd: 0, slots: ['muzzle', 'light', 'mag'], pistol: true },
  aps:  { cls: 'pistol', kick: 0.9, ammo: 'a9', mag: 20, dmg: 17, rate: 0.09, spread: 0.075, pellets: 1, auto: true,  reload: 1.5, life: 0.55, snd: 0, slots: ['muzzle', 'light', 'mag'], pistol: true },
  mp133: { cls: 'shotgun', kick: 3, ammo: 'a12', mag: 6,  dmg: 14, rate: 0.6,  spread: 0.17,  pellets: 7, auto: false, reload: 2.6, life: 0.42, snd: 2, slots: ['sight', 'light'] },
  rpk:  { cls: 'mg', kick: 1.2, ammo: 'a545', mag: 45, dmg: 25, rate: 0.095, spread: 0.065, pellets: 1, auto: true, reload: 3.4, life: 0.9, snd: 1, slots: ['muzzle', 'sight', 'light', 'mag'] },
  svd:  { cls: 'rifle', kick: 3, ammo: 'a762', mag: 10, dmg: 70, rate: 0.5,  spread: 0.012, pellets: 1, auto: false, reload: 2.8, life: 1.25, snd: 1, slots: ['muzzle', 'sight', 'mag'] },
  kedr: { cls: 'smg', kick: 0.9, ammo: 'a9',   mag: 20, dmg: 12, rate: 0.085, spread: 0.1,  pellets: 1, auto: true,  reload: 1.6, life: 0.5,  snd: 0, slots: ['muzzle', 'sight', 'light', 'mag'] },
  ak74: { cls: 'ar', kick: 1, ammo: 'a545', mag: 30, dmg: 24, rate: 0.1,  spread: 0.06,  pellets: 1, auto: true,  reload: 2.2, life: 0.8,  snd: 1, slots: ['muzzle', 'sight', 'grip', 'light', 'mag'] },
  akm:  { cls: 'ar', kick: 1.6, ammo: 'a762', mag: 30, dmg: 32, rate: 0.12, spread: 0.075, pellets: 1, auto: true,  reload: 2.4, life: 0.85, snd: 1, slots: ['muzzle', 'sight', 'grip', 'light', 'mag'] },
  sks:  { cls: 'rifle', kick: 2.2, ammo: 'a762', mag: 10, dmg: 44, rate: 0.32, spread: 0.025, pellets: 1, auto: false, reload: 2.6, life: 1.0,  snd: 1, slots: ['muzzle', 'sight', 'light'] },
  toz:  { cls: 'shotgun', kick: 3, ammo: 'a12',  mag: 2,  dmg: 13, rate: 0.3,  spread: 0.2,   pellets: 6, auto: false, reload: 2.0, life: 0.38, snd: 2, slots: ['light'] },
};

// модуль m встаёт на оружие w: есть такой слот и класс оружия в списке fits модуля
const modFits = (w, m) => WEAPONS[w].slots.includes(ITEMS[m].slot) && ITEMS[m].fits.includes(WEAPONS[w].cls);
// модуль той же роли (fam), но для класса оружия w — или undefined
const modAlt = (w, m) => Object.keys(ITEMS).find(k => ITEMS[k].fam && ITEMS[k].fam === ITEMS[m].fam && modFits(w, k));

// [id, мин, макс, вес]
const LOOT = {
  crate:   [['a9', 8, 16, 3], ['a545', 10, 30, 2], ['a12', 4, 8, 2], ['powder', 1, 2, 2], ['bandage', 1, 2, 2], ['stew', 1, 1, 2], ['tape', 1, 1, 1], ['vest1', 1, 1, 0.4], ['helm1', 1, 1, 0.4], ['pack1', 1, 1, 0.5], ['a762', 10, 20, 1.5], ['grenade', 1, 2, 0.8], ['reddot', 1, 1, 0.3], ['grip', 1, 1, 0.3], ['tlight', 1, 1, 0.3], ['comp', 1, 1, 0.3], ['cobra', 1, 1, 0.2], ['laser', 1, 1, 0.3], ['extmag', 1, 1, 0.2], ['mag_p', 1, 1, 0.25], ['mag_smg', 1, 1, 0.2], ['comp_p', 1, 1, 0.2], ['comp_smg', 1, 1, 0.15], ['tlight_p', 1, 1, 0.2], ['laser_p', 1, 1, 0.15], ['mp133', 1, 1, 0.15], ['aps', 1, 1, 0.15]],
  toolbox: [['bolts', 2, 5, 4], ['wires', 1, 2, 3], ['tape', 1, 2, 3], ['battery', 1, 1, 1], ['powder', 1, 1, 1], ['helm0', 1, 1, 0.5]],
  medbag:  [['bandage', 1, 3, 4], ['medkit', 1, 1, 2], ['alcohol', 1, 2, 3], ['stew', 1, 2, 2], ['splint', 1, 1, 2], ['water', 1, 1, 2]],
  jacket:  [['a9', 4, 10, 2], ['chain', 1, 1, 1], ['alcohol', 1, 1, 1], ['stew', 1, 1, 2], ['water', 1, 1, 2], ['wires', 1, 1, 1], ['tape', 1, 1, 1]],
  safe:    [['gpu', 1, 1, 2], ['chain', 1, 2, 3], ['battery', 1, 1, 1], ['vest2', 1, 1, 0.6], ['helm2', 1, 1, 0.4], ['helm4', 1, 1, 0.12], ['pack2', 1, 1, 0.6], ['sup', 1, 1, 0.5], ['sup_r', 1, 1, 0.3], ['sup_p', 1, 1, 0.3], ['mag_r', 1, 1, 0.3], ['mag_mg', 1, 1, 0.2], ['pso', 1, 1, 0.4], ['vest3', 1, 1, 0.2], ['pack3', 1, 1, 0.2], ['svd', 1, 1, 0.1], ...Object.keys(KEYS).map(k => ['key_' + k, 1, 1, 0.12])],
  airdrop: [['akm', 1, 1, 1], ['vest2', 1, 1, 1], ['helm3', 1, 1, 0.6], ['helm4', 1, 1, 0.35], ['pso', 1, 1, 1], ['sup', 1, 1, 1], ['sup_smg', 1, 1, 0.6], ['comp_mg', 1, 1, 0.6], ['comp_r', 1, 1, 0.6], ['mag_mg', 1, 1, 0.5], ['mag_r', 1, 1, 0.5], ['gpu', 1, 2, 1.5], ['medkit', 1, 2, 2], ['a762', 30, 40, 2], ['grenade', 2, 3, 1.5], ['pack2', 1, 1, 0.7], ['svd', 1, 1, 0.6], ['rpk', 1, 1, 0.6], ['vest3', 1, 1, 0.5], ['pack3', 1, 1, 0.5]],
  bandit:  [['bandage', 1, 1, 2], ['stew', 1, 1, 2], ['chain', 1, 1, 0.5], ['alcohol', 1, 1, 1], ['bolts', 1, 2, 1], ['powder', 1, 1, 1], ['tlight', 1, 1, 0.2], ['comp', 1, 1, 0.1], ['comp_p', 1, 1, 0.1], ['mag_p', 1, 1, 0.15], ['laser', 1, 1, 0.1], ['grip', 1, 1, 0.15], ['grenade', 1, 1, 0.4]],
};

const CONT_NAMES = { airdrop: 'Груз с самолёта', crate: 'Военный ящик', toolbox: 'Ящик с инструментами', medbag: 'Медсумка', jacket: 'Куртка', safe: 'Сейф', cabinet: 'Шкаф', fridge: 'Холодильник', dresser: 'Комод', pc: 'Компьютер', uaz: 'Разбитый УАЗ', body: 'Тело' };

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
    desc: ['60 ячеек.', '100 ячеек.', '160 ячеек.', '240 ячеек.'],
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
const STASH_SLOTS = [60, 100, 160, 240]; // ячеек, по 10 в ряду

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
  strength:  { name: 'Сила',         desc: '+1 ячейка рюкзака и +2 кг к переносимому весу за уровень' },
  search:    { name: 'Поиск',        desc: 'Обыск быстрее на 6% за уровень' },
  vitality:  { name: 'Живучесть',    desc: '+5 к макс. здоровью за уровень' },
};

// опасность 1–5: от неё зависит оружие бандитов и шанс модулей на их стволах
// боссы локаций: hp, оружие с модулями, скорость/меткость/зрение, гранаты, особый лут
// helm — шлем босса или охраны (нет — без шлема)
// crew — охрана босса: своё имя, форма (LOOKS.guards), оружие, hp, броня (0 — без брони), реплики, лут [id, n, шанс]
const BOSSES = {
  zone:     { name: 'Бригадир', say: 'Кто пустил чужого? Валите его!', desc: 'Главный у бандитов. Рядом всегда двое из братвы в кожанках.', hp: 240, w: 'akm', mods: {}, loot: [['chain', 1], ['a762', 30], ['medkit', 1], ['vest2', 1, 60]], crew: { name: 'Братва', n: 2, w: ['ak74', 'toz', 'pm'], hp: 80, say: ['Бригадир сказал — никого!', 'Слышь, ты попутал?', 'Братва, к бою!'], loot: [['chain', 1, 0.25], ['a545', 20, 0.5]] } },
  forest:   { name: 'Лесник', say: 'Тише... Я тебя вижу.', desc: 'Одиночка-снайпер. Видит издалека и стреляет точно.', hp: 190, w: 'sks', mods: { sight: 'pso' }, sight: 330, acc: 0.35, loot: [['pso', 1], ['a762', 40], ['medkit', 1], ['stew', 2]] },
  city:     { name: 'Валет', say: 'Ну что, сыграем?', desc: 'Быстрый и тихий: Кедр с глушителем. Двое «мастей» в чёрном с красным.', hp: 190, w: 'kedr', mods: { muzzle: 'sup_smg', sight: 'reddot' }, spd: 1.6, loot: [['sup', 1], ['gpu', 1], ['a9', 40], ['medkit', 1]], crew: { name: 'Масть', n: 2, w: ['kedr', 'aps'], hp: 70, spd: 1.3, mods: { muzzle: 'sup_smg' }, say: ['Карта не твоя.', 'Валет занят, иди к нам.', 'Тихо работаем...'], loot: [['a9', 30, 0.6], ['sup_p', 1, 0.15]] } },
  port:     { name: 'Боцман', say: 'Сейчас я тебя на дно отправлю!', desc: 'Здоровяк с дробовиком, выдерживает очень много. С ним трое морячков в тельняшках.', hp: 360, w: 'toz', mods: { light: 'tlight' }, spd: 0.8, loot: [['chain', 2], ['a12', 16], ['vest2', 1, 80], ['alcohol', 2]], crew: { name: 'Морячок', n: 3, w: ['toz', 'mp133'], hp: 95, spd: 0.9, armor: 0, say: ['Полундра!', 'Свистать всех наверх!', 'За Боцмана!'], loot: [['alcohol', 1, 0.6], ['a12', 10, 0.6], ['stew', 1, 0.4]] } },
  military: { name: 'Полковник', helm: 'helm4', say: 'Нарушитель на объекте! Огонь!', desc: 'Лучшее снаряжение, бросает гранаты. Охрана — трое солдат в камуфляже и брониках.', hp: 320, w: 'akm', mods: { sight: 'pso', grip: 'grip', light: 'tlight' }, acc: 0.7, nades: 3, loot: [['vest2', 1, 100], ['pack2', 1], ['grenade', 2], ['a762', 60], ['gpu', 1]], crew: { name: 'Солдат', n: 3, w: ['ak74', 'akm'], hp: 90, acc: 0.8, armor: 'vest1', helm: 'helm2', nades: 1, mods: { grip: 'grip' }, say: ['Стой, стрелять буду!', 'Контакт, сектор два!', 'Прикрываю!'], loot: [['grenade', 1, 0.35], ['a545', 30, 0.6], ['a762', 20, 0.4]] } },
  rail:     { name: 'Машинист', say: 'Поезд дальше не идёт!', desc: 'Засел у вокзала, закидывает гранатами. С ним двое путейцев в сигнальных жилетах.', hp: 260, w: 'ak74', mods: { grip: 'grip' }, nades: 3, loot: [['grenade', 2], ['battery', 1], ['a545', 40], ['medkit', 1]], crew: { name: 'Путеец', n: 2, w: ['sks', 'ak74', 'toz'], hp: 80, armor: 0, nades: 1, say: ['Посторонним вход воспрещён!', 'Перрон закрыт!', 'Отойди от путей!'], loot: [['battery', 1, 0.2], ['wires', 1, 0.5], ['bolts', 2, 0.5]] } },
  mall:     { name: 'Хозяин', say: 'Магазин закрыт. Навсегда.', desc: 'Держит торговый центр. Охрана — трое из ЧОПа в чёрной форме.', hp: 280, w: 'akm', mods: { sight: 'reddot', muzzle: 'sup' }, loot: [['chain', 3], ['gpu', 1], ['reddot', 1], ['medkit', 1]], crew: { name: 'Охранник', n: 3, w: ['mp133', 'kedr', 'aps'], hp: 100, armor: 0, mods: { light: 'tlight' }, say: ['Покиньте помещение!', 'Охрана! Стоять!', 'Пост три, нарушитель!'], loot: [['battery', 1, 0.15], ['tape', 1, 0.5], ['medkit', 1, 0.2]] } },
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

// задания: goal.type = fetch (принести на базу) / kill / boss / extract / build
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
    { name: 'Свет в конце', text: 'Без света мы тут как кроты. Запусти генератор — канистра и провода у тебя в рюкзаке.', goal: { type: 'build', m: 'generator', l: 1 }, reward: { money: 300, items: [['bandage', 3]] } },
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

// ---------- Бронебойные патроны ----------
// cal — калибр (id базовых патронов, его ждёт WEAPONS[].ammo); pen — доля брони, которую пуля игнорирует; dmg — множитель урона
for (const k of ['a9', 'a545', 'a762', 'a12']) ITEMS[k].cal = k;
Object.assign(ITEMS, {
  a9p:    { name: 'Патроны 9x18 ПБМ', type: 'ammo', stack: 50, cal: 'a9',   pen: 0.5,  dmg: 0.9, value: 14, desc: 'Бронебойные пистолетные. Пробивают половину брони, урон чуть ниже.' },
  a545bp: { name: 'Патроны 5.45 БП',  type: 'ammo', stack: 60, cal: 'a545', pen: 0.6,  dmg: 0.92, value: 28, desc: 'Бронебойные автоматные. Пробивают 60% брони.' },
  a762bp: { name: 'Патроны 7.62 БП',  type: 'ammo', stack: 40, cal: 'a762', pen: 0.7,  dmg: 0.95, value: 40, desc: 'Бронебойные винтовочные. Броня почти не спасает.' },
  a12s:   { name: 'Пуля 12к',         type: 'ammo', stack: 20, cal: 'a12',  pen: 0.35, slug: true, value: 30, desc: 'Тяжёлая пуля вместо дроби: один мощный снаряд, бьёт дальше и пробивает треть брони.' },
});
const calOf = id => ITEMS[id].cal || id;
// бронебойные чаще у охраны и боссов на опасных локациях
const AP_OF = { a9: 'a9p', a545: 'a545bp', a762: 'a762bp', a12: 'a12s' };
LOOT.crate.push(['a9p', 8, 16, 0.3], ['a545bp', 10, 20, 0.25], ['a12s', 3, 6, 0.3]);
LOOT.safe.push(['a545bp', 20, 30, 0.6], ['a762bp', 10, 20, 0.5]);
LOOT.airdrop.push(['a545bp', 30, 50, 1], ['a762bp', 20, 30, 1]);

// ---------- Шлемы ----------
// попадание в голову. Игрок: только если навёл курсор на голову врага и пуля туда дошла, урон ×crit.
// Враги курсором не целятся: у них шанс foe, урон ×foeDmg. Голову закрывает шлем, остальное — броня
const HEAD = { crit: 2, foe: 0.15, foeDmg: 1.5 };
// что надето на голову у обычных бандитов: [шлем, с какой опасности, вес]
const HELM_POOL = [['helm0', 1, 2], ['helm1', 1, 4], ['helm2', 3, 3], ['helm3', 4, 1], ['helm4', 5, 0.4]];

// ---------- Больше лута ----------
// tn — подпись типа в подсказке; boost — секунд бега без усталости; numb — секунд, пока не мешают переломы; repair — прочность, которую вернёт ремкомплект
ITEMS.stew.tn = 'Еда'; ITEMS.water.tn = 'Напиток';
Object.assign(ITEMS, {
  energy:  { name: 'Энергетик',        type: 'med', tn: 'Напиток', stack: 3, heal: 0, drink: 25, boost: 20, time: 1.2, value: 90, desc: 'Банка кислотного цвета. Бодрит: 20 секунд бежишь быстрее и не устаёшь.' },
  choco:   { name: 'Шоколад',          type: 'med', tn: 'Еда', stack: 5, heal: 3, food: 20, time: 0.8, value: 35, desc: 'Плитка горького. Перекус на ходу.' },
  galety:  { name: 'Армейские галеты', type: 'med', tn: 'Еда', stack: 5, heal: 0, food: 30, drink: -8, time: 1.5, value: 30, desc: 'Сухие и вечные. Сытно, но потом хочется пить.' },
  milk:    { name: 'Сгущёнка',         type: 'med', tn: 'Еда', stack: 3, heal: 10, food: 35, time: 1.8, value: 70, desc: 'Синяя банка из детства. Сытно и немного лечит.' },
  tourniquet: { name: 'Жгут',          type: 'med', stack: 3, heal: 0, stopBleed: true, time: 0.6, value: 80, desc: 'Останавливает кровь почти мгновенно, но не лечит.' },
  analgin: { name: 'Анальгин',         type: 'med', stack: 4, heal: 0, numb: 90, time: 0.8, value: 110, desc: 'Полторы минуты переломы не мешают бегать и целиться.' },
  stim:    { name: 'Боевой стимулятор', type: 'med', stack: 2, heal: 40, stopBleed: true, boost: 15, numb: 40, time: 0.7, value: 900, desc: 'Шприц-тюбик из армейской аптечки. Ставит на ноги за секунду.' },
  repkit:  { name: 'Ремкомплект брони', type: 'med', tn: 'Инструмент', stack: 1, heal: 0, repair: 50, time: 4, value: 650, desc: 'Чинит надетый шлем или бронежилет: сначала то, что изношено сильнее.' },
  cloth:   { name: 'Ткань',            type: 'part', stack: 10, value: 25, desc: 'Плотная ткань. На бинты, жгуты и подкладку для касок.' },
  chip:    { name: 'Микросхема',       type: 'part', stack: 10, value: 180, desc: 'Плата из старой электроники. Нужна для прицелов и лазеров.' },
  cigs:    { name: 'Сигареты',         type: 'valuable', stack: 10, value: 60, desc: 'Местная валюта. Барахольщик всегда берёт.' },
  lighter: { name: 'Зажигалка',        type: 'valuable', stack: 5, value: 110, desc: 'Бензиновая, с гравировкой.' },
  coins:   { name: 'Старые монеты',    type: 'valuable', stack: 20, value: 130, desc: 'Царские рубли. Мелочь, а копится быстро.' },
  ring:    { name: 'Золотое кольцо',   type: 'valuable', stack: 5, value: 1000, desc: 'Обручальное. Кому-то оно больше не нужно.' },
  watch:   { name: 'Командирские часы', type: 'valuable', stack: 3, value: 650, desc: 'Ещё ходят. Звезда на циферблате светится.' },
  phone:   { name: 'Смартфон',         type: 'valuable', stack: 3, value: 850, desc: 'Экран треснул, но включается. Сети нет.' },
  hdd:     { name: 'Жёсткий диск',     type: 'valuable', stack: 3, value: 1200, desc: 'Чужие данные. Барахольщик найдёт, кому продать.' },
  camera:  { name: 'Фотоаппарат ФЭД',  type: 'valuable', stack: 1, value: 1100, desc: 'Плёночный, в кожаном чехле. Мечта коллекционера.' },
  laptop:  { name: 'Ноутбук',          type: 'valuable', stack: 1, value: 3000, desc: 'Дорогой, но занимает много места.' },
  medal:   { name: 'Орден',            type: 'valuable', stack: 5, value: 1700, desc: 'Боевая награда. Продавать стыдно, но дорого.' },
  icon:    { name: 'Старинная икона',  type: 'valuable', stack: 1, value: 5200, desc: 'Потемневшее дерево и сусальное золото. Редкая находка.' },
  samovar: { name: 'Самовар',          type: 'valuable', stack: 1, value: 3600, desc: 'Тульский, медный. Тяжёлый и громоздкий, но за него дают хорошие деньги.' },
});
TRADER.push(['repkit', 1], ['tourniquet', 1], ['analgin', 1], ['energy', 1], ['choco', 1], ['galety', 1], ['milk', 1], ['cloth', 2], ['chip', 1]);
LOOT.crate.push(['galety', 1, 2, 1], ['tourniquet', 1, 1, 0.8], ['cloth', 1, 3, 0.8], ['repkit', 1, 1, 0.35], ['stim', 1, 1, 0.12], ['helm2', 1, 1, 0.15]);
LOOT.toolbox.push(['cloth', 1, 2, 1], ['chip', 1, 1, 0.8], ['repkit', 1, 1, 0.4], ['lighter', 1, 1, 0.4]);
LOOT.medbag.push(['tourniquet', 1, 2, 2], ['analgin', 1, 2, 2], ['stim', 1, 1, 0.35], ['cloth', 1, 2, 1]);
LOOT.jacket.push(['cigs', 1, 4, 2], ['lighter', 1, 1, 1], ['coins', 1, 4, 1], ['choco', 1, 1, 1.2], ['analgin', 1, 1, 0.6], ['phone', 1, 1, 0.5], ['watch', 1, 1, 0.4], ['ring', 1, 1, 0.25], ['medal', 1, 1, 0.12]);
LOOT.safe.push(['ring', 1, 2, 1.2], ['coins', 3, 10, 1.5], ['watch', 1, 1, 1], ['medal', 1, 2, 0.8], ['hdd', 1, 1, 0.8], ['icon', 1, 1, 0.35], ['stim', 1, 1, 0.3]);
LOOT.airdrop.push(['stim', 1, 2, 1.2], ['repkit', 1, 1, 1], ['galety', 2, 3, 1]);
LOOT.bandit.push(['cigs', 1, 3, 1.5], ['lighter', 1, 1, 0.5], ['coins', 1, 3, 0.4], ['galety', 1, 1, 0.6], ['tourniquet', 1, 1, 0.5], ['analgin', 1, 1, 0.4], ['energy', 1, 1, 0.4], ['watch', 1, 1, 0.12], ['phone', 1, 1, 0.15]);
// мебель в домах: еда, вещи хозяев, электроника
Object.assign(LOOT, {
  fridge:  [['stew', 1, 2, 2], ['water', 1, 2, 3], ['milk', 1, 1, 2], ['energy', 1, 2, 2], ['choco', 1, 2, 2], ['galety', 1, 1, 1], ['alcohol', 1, 1, 0.8]],
  dresser: [['cloth', 1, 3, 3], ['cigs', 1, 3, 1.5], ['coins', 1, 5, 1.2], ['watch', 1, 1, 0.8], ['ring', 1, 1, 0.6], ['camera', 1, 1, 0.6], ['medal', 1, 1, 0.3], ['samovar', 1, 1, 0.3], ['icon', 1, 1, 0.12], ['chain', 1, 1, 0.5], ['pack1', 1, 1, 0.4], ['a12', 2, 6, 0.8]],
  pc:      [['chip', 1, 3, 3], ['wires', 1, 2, 2], ['hdd', 1, 1, 1.2], ['phone', 1, 1, 0.8], ['gpu', 1, 1, 0.5], ['laptop', 1, 1, 0.5], ['battery', 1, 1, 0.4], ['cigs', 1, 2, 0.8]],
});
// деньги: n — рубли, пачка занимает ячейку. В рейде их надо вынести, на базе они сами ложатся на счёт (bankCash)
ITEMS.cash = { name: 'Деньги', type: 'money', stack: 3000, value: 1, desc: 'Мятые купюры. Вынеси из рейда, и они лягут на счёт. Погибнешь — пропадут. Ими же платят за платный выход.' };
LOOT.jacket.push(['cash', 50, 400, 2.5]);
LOOT.bandit.push(['cash', 50, 350, 2]);
LOOT.dresser.push(['cash', 100, 800, 1.5]);
LOOT.crate.push(['cash', 100, 500, 0.5]);
LOOT.safe.push(['cash', 800, 3000, 2.5]);
const FURNITURE = ['fridge', 'dresser', 'pc']; // стоит только в зданиях
RECIPES.push(
  { m: 'medstation', l: 1, out: ['tourniquet', 1], in: { cloth: 2 } },
  { m: 'medstation', l: 1, out: ['bandage', 1],    in: { cloth: 2 } },
  { m: 'workbench',  l: 2, out: ['repkit', 1],     in: { bolts: 4, cloth: 2, tape: 1 } },
  { m: 'workbench',  l: 2, out: ['helm1', 1],      in: { bolts: 6, cloth: 2, tape: 1 } },
  { m: 'workbench',  l: 3, out: ['helm2', 1],      in: { bolts: 8, cloth: 4, tape: 3 }, bp: true },
  { m: 'workbench',  l: 2, out: ['laser', 1],      in: { chip: 2, wires: 1, tape: 1 }, bp: true },
  { m: 'workbench',  l: 2, out: ['reddot', 1],     in: { chip: 3, bolts: 2, battery: 1 }, bp: true },
  { m: 'medstation', l: 3, out: ['stim', 1],       in: { alcohol: 2, medkit: 1 }, bp: true },
);
QUESTS.trader.push(
  { name: 'Чужие секреты', text: 'Есть покупатель на информацию. Пара жёстких дисков и смартфон — и я не спрашиваю, чьи они.', goal: { type: 'fetch', items: { hdd: 2, phone: 1 } }, reward: { money: 5500, items: [['stim', 1]] } },
  { name: 'Антиквариат', text: 'Один коллекционер сходит с ума по старине. Икона и самовар — и он не торгуется.', goal: { type: 'fetch', items: { icon: 1, samovar: 1 } }, reward: { money: 14000, items: [['helm4', 1]] } },
);

// ---------- Чертежи ----------
// рецепт с bp: true открывается только изученным чертежом (предмет bp_<выход>, находится в рейдах)
RECIPES.push(
  { m: 'workbench',  l: 1, out: ['grenade', 1],  in: { powder: 2, bolts: 2 }, bp: true },
  { m: 'workbench',  l: 1, out: ['a12s', 6],     in: { powder: 1, bolts: 2 }, bp: true },
  { m: 'workbench',  l: 2, out: ['a9p', 24],     in: { powder: 2, bolts: 2 }, bp: true },
  { m: 'workbench',  l: 2, out: ['a545bp', 30],  in: { powder: 3, bolts: 2, tape: 1 }, bp: true },
  { m: 'workbench',  l: 2, out: ['comp', 1],     in: { bolts: 5, tape: 1 }, bp: true },
  { m: 'workbench',  l: 2, out: ['extmag', 1],   in: { bolts: 5, wires: 1, tape: 1 }, bp: true },
  { m: 'workbench',  l: 1, out: ['mag_p', 1],    in: { bolts: 3, tape: 1 }, bp: true },
  { m: 'workbench',  l: 2, out: ['mag_smg', 1],  in: { bolts: 4, wires: 1, tape: 1 }, bp: true },
  { m: 'workbench',  l: 3, out: ['a762bp', 20],  in: { powder: 3, bolts: 3, battery: 1 }, bp: true },
  { m: 'workbench',  l: 3, out: ['sup', 1],      in: { bolts: 6, tape: 3, alcohol: 1 }, bp: true },
  { m: 'workbench',  l: 3, out: ['vest2', 1],    in: { bolts: 10, tape: 4, chain: 1 }, bp: true },
  { m: 'medstation', l: 1, out: ['splint', 1],   in: { tape: 1, bolts: 1 }, bp: true },
  { m: 'medstation', l: 2, out: ['water', 2],    in: { alcohol: 1, wires: 1 }, bp: true },
);
const BLUEPRINTS = [];
for (const r of RECIPES) if (r.bp) {
  const id = 'bp_' + r.out[0]; r.bp = id; BLUEPRINTS.push(id);
  ITEMS[id] = { name: 'Чертёж: ' + ITEMS[r.out[0]].name, type: 'bp', stack: 1, out: r.out[0], value: 600 + Math.round(ITEMS[r.out[0]].value * r.out[1] * 0.4),
    desc: 'Изучи на базе — откроется рецепт в модуле «' + MODULES[r.m].name + '» (ур. ' + r.l + '). Изученный чертёж можно продать.' };
}
for (const id of BLUEPRINTS) { LOOT.safe.push([id, 1, 1, 0.25]); LOOT.airdrop.push([id, 1, 1, 0.35]); LOOT.toolbox.push([id, 1, 1, 0.06]); LOOT.crate.push([id, 1, 1, 0.04]); }

// ---------- Размер в сетке инвентаря ----------
// [ширина, высота] в ячейках; чего нет в списке — одна ячейка. BAG_CELLS — карманы без рюкзака, рюкзак добавляет ITEMS[].slots
const SIZE = {
  pm: [2, 1], aps: [2, 1], kedr: [3, 2], ak74: [4, 2], akm: [4, 2], rpk: [5, 2], svd: [5, 2], sks: [5, 1], mp133: [5, 1], toz: [5, 1],
  helm0: [2, 2], helm1: [2, 2], helm2: [2, 2], helm3: [2, 2], helm4: [2, 2],
  laptop: [2, 2], samovar: [2, 2], icon: [1, 2], repkit: [2, 1],
  vest1: [2, 2], vest2: [2, 3], vest3: [3, 3], pack1: [2, 2], pack2: [2, 3], pack3: [3, 3],
};
for (const k in ITEMS) ITEMS[k].size = SIZE[k] || [1, 1];
const BAG_CELLS = 12;

// ---------- Вес ----------
// кг за штуку; для патронов — за патрон. Лимит: 30 кг + 2 за уровень Силы + перк «Ишак»
const WEIGHT = {
  pm: 0.8, aps: 1.2, kedr: 1.6, mp133: 3.4, toz: 3.2, sks: 3.9, ak74: 3.3, akm: 3.6, rpk: 5, svd: 4.3,
  a9: 0.01, a9p: 0.01, a545: 0.012, a545bp: 0.012, a762: 0.016, a762bp: 0.016, a12: 0.045, a12s: 0.045, grenade: 0.3,
  sup: 0.5, reddot: 0.25, pso: 0.6, grip: 0.2, tlight: 0.2, comp: 0.3, cobra: 0.3, laser: 0.15, extmag: 0.5,
  sup_p: 0.25, sup_smg: 0.35, sup_r: 0.6, comp_p: 0.1, comp_smg: 0.15, comp_mg: 0.3, comp_r: 0.25, tlight_p: 0.12, laser_p: 0.1, mag_p: 0.15, mag_smg: 0.3, mag_mg: 1.6, mag_r: 0.6,
  bandage: 0.05, medkit: 0.4, stew: 0.35, water: 0.55, splint: 0.2,
  bolts: 0.1, wires: 0.2, tape: 0.1, powder: 0.3, alcohol: 0.5, fuel: 5, battery: 6, gpu: 0.5, chain: 0.1,
  helm0: 0.4, helm1: 1.5, helm2: 1.2, helm3: 1, helm4: 3.5,
  energy: 0.35, choco: 0.1, galety: 0.25, milk: 0.4, tourniquet: 0.08, analgin: 0.02, stim: 0.05, repkit: 1.5, cloth: 0.1, chip: 0.05,
  cigs: 0.03, lighter: 0.05, coins: 0.02, ring: 0.01, watch: 0.1, phone: 0.2, hdd: 0.4, camera: 0.7, laptop: 2.2, medal: 0.05, icon: 1.2, samovar: 4,
  vest1: 4, vest2: 8, vest3: 10, pack1: 0.6, pack2: 1.2, pack3: 1.8, tablet: 0.6, cipher: 0.3, falcon: 2,
};
for (const k in ITEMS) ITEMS[k].kg = WEIGHT[k] ?? (ITEMS[k].type === 'key' || ITEMS[k].type === 'bp' ? 0.02 : ITEMS[k].type === 'money' ? 0 : 0.2);
const BASE_KG = 30;

// ---------- Перки ----------
// очки: 1 за уровень персонажа (опыт за убийства, обыск, эвакуации, задания). В ветке перки берутся по порядку.
const PERK_TREE = [
  { name: 'Боец', perks: [
    { id: 'steady', name: 'Твёрдая рука', desc: 'Отдача −20%.' },
    { id: 'quick', name: 'Быстрые руки', desc: 'Перезарядка на 20% быстрее.' },
    { id: 'pierce', name: 'Знаток брони', desc: 'Твои пули игнорируют ещё 15% брони цели.' },
    { id: 'adren', name: 'Адреналин', desc: 'После убийства 4 с бег без расхода выносливости и +15% скорости.' },
  ] },
  { name: 'Выживальщик', perks: [
    { id: 'medic', name: 'Санитар', desc: 'Медицина применяется на 30% быстрее.' },
    { id: 'tough', name: 'Крепкий', desc: 'Кровотечения и переломы вдвое реже.' },
    { id: 'camel', name: 'Верблюд', desc: 'Голод и жажда растут на 35% медленнее.' },
    { id: 'second', name: 'Второе дыхание', desc: 'Раз за рейд смертельный урон оставляет 25 здоровья и останавливает кровь.' },
  ] },
  { name: 'Мародёр', perks: [
    { id: 'mule', name: 'Ишак', desc: '+8 кг к переносимому весу.' },
    { id: 'eye', name: 'Намётанный глаз', desc: 'Обыск на 25% быстрее.' },
    { id: 'haggle', name: 'Торгаш', desc: 'Покупка у Барахольщика −10%, продажа +20%.' },
    { id: 'lucky', name: 'Везунчик', desc: 'В контейнерах чаще попадается лишний предмет.' },
  ] },
];
const PERKS = Object.fromEntries(PERK_TREE.flatMap(b => b.perks.map((p, i) => [p.id, Object.assign(p, { branch: b.name, tier: i, prev: i ? b.perks[i - 1].id : null })])));
// опыт персонажа: уровень L нужен 80·L·(L+1)/2 опыта
const EXP = { kill: 15, pmc: 40, boss: 120, search: 3, extract: 60, quest: 50 };
