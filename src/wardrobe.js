// Гардероб: во что одет герой. Только внешний вид, на характеристики не влияет.
// SAVE.look: { suit, face, hat, rig } — что надето, SAVE.looks: { 'suit-black': 1 } — что куплено, SAVE.lookSeen — какие награды уже видел

// ---------- Одежда ----------
// l — поля внешности для humanFrame (art.js). Как получить: ничего — есть сразу, pay — цена, boss — трофей с босса, open + need — за дела
const DED_FRIEND = 6; // сколько дел Деда надо сделать, чтобы он отдал свою ушанку
const WARDROBE = {
  suit: { n: 'Форма', L: {
    op:      { n: 'Песчаный камуфляж', d: 'Твоя форма с первого дня. Засада, лес, бункер: всё в ней.', l: { top: '#8f7d58', camo: '#6b5f40', camo2: '#a8966c', glove: '#2a2c2c', pants: '#85744f', knee: '#3a3a30', boots: '#4a3a28' } },
    flora:   { n: 'Лесной камуфляж', d: 'Старая армейская форма из запасов Деда.', l: { top: '#5a6440', camo: '#3a4228', camo2: '#7a7450', glove: '#2a2c2c', pants: '#5a6440', boots: '#1c1a16' } },
    civil:   { n: 'Свитер и джинсы', d: 'Вязаный свитер. Почти как до войны.', pay: 3000, l: { top: '#7a4a34', knit: '#94614a', pants: '#3a4a68', boots: '#4a3222' } },
    track:   { n: 'Спортивный костюм', d: 'Три полоски и полная свобода движений. Бандиты примут за своего. Ненадолго.', pay: 5000, l: { top: '#25335c', stripe: '#d8d8d8', pants: '#25335c', boots: '#d8d8d8' } },
    black:   { n: 'Чёрная форма', d: 'Чёрная с ног до головы. Для ночных дел.', pay: 8000, l: { top: '#26282c', camo: '#1e2023', camo2: '#303338', glove: '#17181a', pants: '#222428', knee: '#121315', boots: '#0e0e0f' } },
    gorka:   { n: 'Горный костюм', d: 'Плотный брезент с тёмными накладками. Любят те, кто неделями живёт в лесу.', pay: 10000, l: { top: '#8a8058', patch: '#4a4c34', glove: '#3a3020', pants: '#8a8058', knee: '#4a4c34', boots: '#2a2018' } },
    urban:   { n: 'Городской камуфляж', d: 'Серый по серому: бетон, пыль и ещё раз бетон.', pay: 12000, l: { top: '#7a7e84', camo: '#4a4e55', camo2: '#a4a8ac', glove: '#2a2c30', pants: '#6e7278', knee: '#33363b', boots: '#1c1c1e' } },
    winter:  { n: 'Зимний маскхалат', d: 'Белый с серыми кляксами. Снега пока нет, зато все оборачиваются.', pay: 18000, l: { top: '#d4d8da', camo: '#a4acb2', camo2: '#eef0f0', glove: '#c4c8ca', pants: '#ccd0d2', boots: '#8a8e92' } },
    zone:    { n: 'Кожанка Бригадира', d: 'Кожа, цепь, запах табака. Хозяину больше не нужна.', boss: 'zone', l: { top: '#2e211a', stripe: '#45342a', pants: '#1e1e22', boots: '#111111', chain: true } },
    forest:  { n: 'Лохматый халат Лесника', d: 'Листья, мешковина и нитки. Два метра в сторону, и тебя нет.', boss: 'forest', l: { top: '#4a5a30', camo: '#33401f', ghil: ['#5e7040', '#33401f', '#7a7448'], glove: '#3a4228', pants: '#3a4228', boots: '#24221e' } },
    rail:    { n: 'Жилет Машиниста', d: 'Оранжевый, чтобы поезд заметил. И все остальные тоже.', boss: 'rail', l: { top: '#2c3440', vest: '#d0702a', vest2: '#e0c040', pants: '#2c3440', boots: '#1a1a1a' } },
    city:    { n: 'Пиджак Валета', d: 'Красный пиджак карточного шулера. В рукаве нашёлся туз.', boss: 'city', l: { top: '#8a2420', stripe: '#1a1a1a', pants: '#1e1e22', boots: '#111111' } },
    mall:    { n: 'Костюм Хозяина', d: 'Тройка на заказ и галстук. Магазин закрыт, а стиль остался.', boss: 'mall', l: { top: '#2a2a32', suit: '#a8261f', glove: '#17181a', pants: '#2a2a32', boots: '#0c0c0c' } },
    port:    { n: 'Тельняшка Боцмана', d: 'Полосатая, на два размера больше. Подвернул рукава, и ладно.', boss: 'port', l: { top: '#e4e4e0', tel: '#25335c', pants: '#1e2a44', boots: '#141414' } },
    military: { n: 'Китель Полковника', d: 'Китель с погонами. Честь отдавать никто не будет.', boss: 'military', l: { top: '#56603f', epaul: '#d8b84a', medals: ['#c8352a', '#d8b84a'], pants: '#4a5038', stripe: '#8a2420', boots: '#111111' } },
    parade:  { n: 'Парадная форма', d: 'Белая. Для того, кто вышел из зоны и вернулся сам.', open: () => SAVE.finished, need: 'Пройди «Последний рейс»', l: { top: '#dcdcd4', epaul: '#e0b84a', medals: ['#c8352a', '#e0b84a', '#4a7ab0'], glove: '#f0f0ea', pants: '#1e2230', boots: '#0c0c0c' } },
  } },
  face: { n: 'Лицо', L: {
    bal:     { n: 'Серая балаклава', d: 'Лица не видно, глаза видно. Рабочий вариант.', l: { mask: '#3c403c' } },
    short:   { n: 'Без маски', d: 'Просто Сокол. Тёмные волосы, усталый взгляд.', l: { hair: '#2a2018' } },
    blond:   { n: 'Светлые волосы', d: 'Без маски, волосы светлые.', l: { hair: '#c09a58' } },
    shaved:  { n: 'Бритый', d: 'Мыться быстрее, мёрзнуть чаще.', l: { hair: '#9a7250' } },
    beard:   { n: 'Борода', d: 'Неделю не брился. Потом ещё одну.', l: { hair: '#3a2818', beard: '#4a3422' } },
    red:     { n: 'Рыжая борода', d: 'Кира говорит, что похож на лесоруба.', l: { hair: '#8a4422', beard: '#a85a2c' } },
    black:   { n: 'Чёрная балаклава', d: 'Классика.', pay: 2000, l: { mask: '#1d1d1f' } },
    sand:    { n: 'Песчаная балаклава', d: 'В цвет старой формы.', pay: 2000, l: { mask: '#9a885e' } },
    band:    { n: 'Бандана', d: 'Красный платок на пол-лица. От пыли и от свидетелей.', pay: 3000, l: { hair: '#2a2018', band: '#a8302a' } },
    skull:   { n: 'Балаклава с черепом', d: 'Рисовал сам Барахольщик. Гордится, просит дорого.', pay: 9000, l: { mask: '#1d1d1f', skull: '#dcdccc' } },
  } },
  hat: { n: 'Убор', L: {
    ears:    { n: 'Наушники', d: 'Активные наушники. Надеваются и под шлем.', l: { ears: '#23262a' } },
    none:    { n: 'Ничего', d: 'Голова открыта.', l: {} },
    beanie:  { n: 'Вязаная шапка', d: 'Тёплая, чуть колючая.', l: { beanie: '#33383c' } },
    cap:     { n: 'Кепка и наушники', d: 'Козырёк от солнца, наушники от выстрелов.', pay: 2500, l: { cap: '#6b5f40', ears: '#23262a' } },
    boonie:  { n: 'Панама', d: 'Широкие поля. Дождь стекает мимо воротника.', pay: 4000, l: { boonie: '#6c7048' } },
    gog:     { n: 'Тактические очки', d: 'Очки и наушники. Пыль в глаза больше не летит.', pay: 6000, l: { goggles: '#1a1d20', ears: '#23262a' } },
    beret:   { n: 'Чёрный берет', d: 'Набок, как положено.', pay: 7000, l: { beret: '#22242a' } },
    ushanka: { n: 'Ушанка Деда', d: 'Дед отдал свою запасную. Сказал: «Не потеряй».', open: () => questDoneN('ded') >= DED_FRIEND, need: `Сделай ${DED_FRIEND} дел для Деда`, l: { ushanka: '#5a4a34', fur: '#8a7a5e' } },
  } },
  rig: { n: 'Разгрузка', L: {
    olive:   { n: 'Оливковая', d: 'Лямки и подсумки. Вся в заплатках.', l: { strap: '#4a4630' } },
    none:    { n: 'Без разгрузки', d: 'Магазины по карманам.', l: {} },
    black:   { n: 'Чёрная', d: 'Чёрные лямки, чёрные подсумки.', pay: 3000, l: { strap: '#1e2024' } },
    sand:    { n: 'Песчаная', d: 'Выгорела на солнце ещё до тебя.', pay: 3000, l: { strap: '#8a7448' } },
    medic:   { n: 'Белая, медика', d: 'Такую носил Док. Белая, стирается плохо.', pay: 5000, l: { strap: '#c8c8bc' } },
    red:     { n: 'Красная', d: 'Барахольщик уверяет, что в красной бегают быстрее. Врёт.', pay: 5000, l: { strap: '#8a2a22' } },
  } },
};
const CLOTH_CATS = Object.keys(WARDROBE), clothOf = (cat, id) => WARDROBE[cat].L[id];
const worn = cat => { const id = (SAVE.look || {})[cat]; return clothOf(cat, id) ? id : Object.keys(WARDROBE[cat].L)[0]; }; // первая вещь списка — то, в чём герой начинает игру
const clothFree = c => !c.pay && !c.boss && !c.open;
const clothOpen = c => !!(c.boss ? (SAVE.wanted || {})[c.boss] : c.open && c.open()); // награда заслужена
const clothHas = (cat, id) => { const c = clothOf(cat, id); return clothFree(c) || (c.pay ? !!(SAVE.looks || {})[cat + '-' + id] : clothOpen(c)); };

// ---------- Спрайты героя ----------
const outfit = (over = {}) => Object.fromEntries(CLOTH_CATS.map(k => [k, over[k] || worn(k)]));
const outfitKey = o => CLOTH_CATS.map(k => o[k]).join('-');
const _hero = new Map();
function heroIn(o) {
  const k = outfitKey(o);
  if (!_hero.has(k)) _hero.set(k, makeCharSprites(Object.assign({ side: true, skin: LOOKS.player.skin }, ...CLOTH_CATS.map(c => clothOf(c, o[c]).l)), 1));
  return _hero.get(k);
}

// ---------- Новые награды ----------
const rewardIds = () => CLOTH_CATS.flatMap(cat => Object.keys(WARDROBE[cat].L).filter(id => { const c = clothOf(cat, id); return !c.pay && !clothFree(c) && clothOpen(c); }).map(id => cat + '-' + id));
const clothMark = () => rewardIds().some(k => !(SAVE.lookSeen || {})[k]); // «!» на шкафу и на кнопке
// убил босса — его одежда ждёт в шкафу
function clothTrophy(boss) { for (const cat of CLOTH_CATS) for (const c of Object.values(WARDROBE[cat].L)) if (c.boss === boss) log(`Новая одежда в гардеробе: ${c.n}`, 'acc'); }

// ---------- Окно ----------
// S.ui: { kind: 'wardrobe', tab, sel — вещь на примерке, gear — показать в шлеме и броне }
const _clothPic = {};
function clothPic(cat, id) { // герой в этой вещи; для лица и убора — крупно голова
  const o = outfit({ [cat]: id }), k = cat + outfitKey(o); if (_clothPic[k]) return _clothPic[k];
  const head = cat === 'face' || cat === 'hat', c = cnv(18, head ? 11 : 22); c.getContext('2d').drawImage(heroIn(o).front[0], 0, 0);
  return _clothPic[k] = c.toDataURL();
}
const clothNeed = c => c.boss ? `Убей босса: ${BOSSES[c.boss].name}` : c.need;
function clothTile(cat, id) {
  const c = clothOf(cat, id), has = clothHas(cat, id), on = worn(cat) === id, fresh = S.ui.fresh.includes(cat + '-' + id);
  const st = on ? '<em class="can">надето</em>' : fresh ? '<em class="new">новое</em>' : has ? '<em>есть</em>' : c.pay ? `<em class="${SAVE.money >= c.pay ? 'pay' : 'bad'}">${c.pay} ₽</em>` : `<em>${c.boss ? 'трофей' : 'награда'}</em>`;
  return `<div class="wt${has ? '' : ' lock'}${S.ui.sel === id ? ' on' : ''}" data-a="wsel:${id}"><img src="${clothPic(cat, id)}" draggable="false"><span>${c.n}</span>${st}</div>`;
}
function clothDetail(cat, id) {
  const c = clothOf(cat, id), has = clothHas(cat, id), on = worn(cat) === id, money = SAVE.money || 0; let go;
  if (on) go = '<p class="ok">Надето</p>';
  else if (has) go = `<div class="row"><button class="main" data-a="wear:${id}">Надеть</button></div>`;
  else if (c.pay) go = `<div class="row"><button class="main" data-a="wbuy:${id}" ${money >= c.pay ? '' : 'disabled'}>${money >= c.pay ? 'Купить и надеть' : 'Не хватает'} · ${c.pay} ₽</button></div>`;
  else go = `<p class="bad">${clothNeed(c)}</p>`;
  const note = cat === 'hat' && SAVE.helmet && id !== 'none' ? 'Под шлемом видно только наушники.' : cat === 'rig' && SAVE.armor ? 'Бронежилет надевается поверх и закрывает разгрузку.' : '';
  return `<div class="rd"><div class="wview"><canvas id="wview" width="${WV_W * WV_K}" height="${WV_H * WV_K}"></canvas><button data-a="wgear" class="${S.ui.gear ? 'on' : ''}">${S.ui.gear ? 'Без снаряжения' : 'В шлеме и броне'}</button></div>
    <h3>${c.n}</h3><p>${c.d}</p>${note ? `<p class="dim">${note}</p>` : ''}<div class="rgo">${go}</div></div>`;
}
function openWardrobe() {
  const fresh = rewardIds().filter(k => !(SAVE.lookSeen || {})[k]), tab = fresh.length ? fresh[0].split('-')[0] : 'suit';
  S.ui = { kind: 'wardrobe', tab, sel: fresh.length ? fresh[0].slice(tab.length + 1) : worn(tab), gear: false, fresh };
  if (fresh.length) { SAVE.lookSeen = Object.assign({}, SAVE.lookSeen, Object.fromEntries(fresh.map(k => [k, 1]))); writeSave(); }
  showPanel(() => {
    const cat = S.ui.tab, ids = Object.keys(WARDROBE[cat].L);
    return `<div class="stn wardrobe"><div class="ph"><span class="mname">Гардероб</span><div class="itabs">${CLOTH_CATS.map(k => `<button data-a="wtab:${k}" class="${cat === k ? 'on' : ''}">${WARDROBE[k].n}${fresh.some(f => f.startsWith(k + '-')) ? '<i>!</i>' : ''}</button>`).join('')}</div><span class="money"><b>${SAVE.money || 0} ₽</b></span>${xBtn('E')}</div>
      <div class="craft"><div class="sc" data-sc="cloth"><div class="wts">${ids.map(id => clothTile(cat, id)).join('')}</div><p class="dim">Одежда меняет только внешний вид. При гибели не теряется.</p></div>${clothDetail(cat, S.ui.sel)}</div></div>`;
  }, 3);
  const on = document.querySelector('.wt.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  const ui = S.ui, step = now => { if (!S || S.ui !== ui) return; drawFitting(now / 1000); requestAnimationFrame(step); }; requestAnimationFrame(step);
}
// нажатие на вещь примеряет её: видно и то, чего ещё нет
function clothAct(k, v) {
  const u = S.ui; if (!u || u.kind !== 'wardrobe') return;
  if (k === 'wtab') { u.tab = v; u.sel = worn(v); }
  else if (k === 'wsel') { u.sel = v; SFX.click(); }
  else if (k === 'wgear') u.gear = !u.gear;
  else {
    const c = clothOf(u.tab, v); if (!c) return;
    if (k === 'wbuy') { if (clothHas(u.tab, v) || !c.pay || SAVE.money < c.pay) return; SAVE.money -= c.pay; (SAVE.looks = SAVE.looks || {})[u.tab + '-' + v] = 1; log(`Куплено: ${c.n}`, 'acc'); }
    if (!clothHas(u.tab, v)) return;
    SAVE.look = Object.assign(outfit(), { [u.tab]: v }); writeSave(); SFX.pick();
  }
}
// ---------- Примерка: герой поворачивается перед зеркалом ----------
const WV_W = 52, WV_H = 30, WV_K = 6; // размер в пикселях мира и сколько точек холста на пиксель
const FIT_AIMS = [0.35, 0.35, -Math.PI / 2, Math.PI - 0.35]; // вправо, вправо шагом, спиной, влево
let fitChar = null;
function drawFitting(t) {
  const el = $('wview'); if (!el) return;
  const c = fitChar || (fitChar = mkChar(0, 0, SPR.player, 2)), base = heroIn(outfit({ [S.ui.tab]: S.ui.sel })), full = S.ui.gear, n = (t / 1.8 | 0) % FIT_AIMS.length;
  Object.assign(c, { x: WV_W / 2, y: WV_H - 4, aim: FIT_AIMS[n], moving: n === 1, anim: t * 6, spr: full ? withHelm(base, SAVE.helmet && SAVE.helmet.id) : base, armor: full ? SAVE.armor : null, pack: full && SAVE.pack ? SAVE.pack.id : null, weapon: full ? S.player.weapon : null });
  const g = el.getContext('2d'), old = [ctx, DN]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height); g.setTransform(WV_K, 0, 0, WV_K, 0, 0); g.imageSmoothingEnabled = false;
  ctx = g; DN = WV_K; try { drawChar(c, 0, 0); } finally { [ctx, DN] = old; }
}
