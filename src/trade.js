// ---------- Торговля: стол сделки ----------
// Клик или перетаскивание только кладёт вещь на стол. Сами вещи до кнопки под столом лежат где лежали, деньги не тратятся:
// закрыл окно — ничего не случилось. Всю сделку проводит dealRun.
// give: { id, it — сама вещь, n — сколько отдаём }, take: { id, it — товар из SHOP, n — сколько покупок по it.n штук }
// side — что открыто слева (stash / bag), to — куда сложить покупки
const DEAL = { give: [], take: [], side: 'stash', to: 'stash', done: '' };
const dealClear = () => { DEAL.give = []; DEAL.take = []; DEAL.done = ''; };
const trading = () => !!(S && S.ui && S.ui.kind === 'trader' && S.ui.tab === 'shop');
// где сейчас лежит вещь со стола; null — её уже нет (сложили с другой пачкой, переложили)
const dealAt = it => SAVE.stash.includes(it) ? 'stash' : SAVE.backpack.includes(it) ? 'bag' : EQUIP.find(s => SAVE[s] === it) || null;
const giveGain = e => sellPrice(Object.assign({}, e.it, { n: e.n }));
const takeCost = e => buyCost(e.it) * e.n;
const giveSum = () => DEAL.give.reduce((s, e) => s + giveGain(e), 0), takeSum = () => DEAL.take.reduce((s, e) => s + takeCost(e), 0);
const dealNet = () => giveSum() - takeSum();
const onTable = (k, it) => DEAL[k].find(e => e.it === it);
// вещи за это время могли уйти или уменьшиться
function dealTidy() {
  DEAL.give = DEAL.give.filter(e => dealAt(e.it) && (e.n = Math.min(e.n, e.it.n || 1)) > 0);
  DEAL.take = DEAL.take.filter(e => !shopLocked(e.id) && (e.n = Math.min(e.n, stockLeft(e.id))) > 0);
}
// свою вещь — на стол: n штук сверх того, что уже там; без n — всю, а если она там уже вся — обратно
function dealGive(src, i, n) {
  const it = src.startsWith('slot:') ? SAVE[src.slice(5)] : (invOf(src) || [])[i]; if (!it) return;
  const T = ITEMS[it.id].type, all = it.n || 1, e = onTable('give', it);
  if (T === 'quest' || T === 'money') { dragNote(T === 'quest' ? 'Это вещь для задания, она ещё нужна' : 'Деньги не продаются', true, 2500); return; }
  DEAL.done = ''; SFX.pick();
  if (e) { if (n) e.n = Math.min(all, e.n + n); else if (e.n < all) e.n = all; else DEAL.give.splice(DEAL.give.indexOf(e), 1); }
  else DEAL.give.push({ id: it.id, it, n: Math.min(all, n || all) });
  DEAL.see = it;
}
function dealTake(i) {
  const it = SHOP[i]; if (!it) return; const e = onTable('take', it);
  const why = shopLocked(it.id) || (stockLeft(it.id) <= (e ? e.n : 0) ? (e ? 'Больше у него нет — завезут после рейда' : 'Нет в наличии — завезут после следующего рейда') : '');
  if (why) { dragNote(why, true, 2500); return; }
  DEAL.done = ''; SFX.pick(); if (e) e.n++; else DEAL.take.push({ id: it.id, it, n: 1 });
  DEAL.see = it;
}
// долистать стол до вещи, которую только что положили; зовётся после перерисовки окна
function dealSee() {
  const it = DEAL.see; DEAL.see = null; if (!it || !trading()) return;
  for (const k of ['give', 'take']) { const i = DEAL[k].findIndex(e => e.it === it), el = i >= 0 && $('panel').querySelector(`.dr[data-src="${k}|${i}"]`); if (!el) continue;
    for (const b of [el.closest('.sc'), el.closest('.dls')]) { const a = el.getBoundingClientRect(), c = b.getBoundingClientRect(), d = a.bottom > c.bottom ? a.bottom - c.bottom : a.top < c.top ? a.top - c.top : 0; if (d) b.scrollTop += d / UI + Math.sign(d) * 2; } }
}
const dealMax = (k, e) => k === 'give' ? e.it.n || 1 : Math.min(99, stockLeft(e.id));
function dealSet(k, i, n) { const e = DEAL[k][i]; if (!e) return; e.n = Math.min(n, dealMax(k, e)); if (e.n <= 0) DEAL[k].splice(i, 1); }

// провести сделку. Всё делается на копиях схрона и рюкзака; не вышло или commit не задан — остаётся как было. Возвращает причину отказа, пусто — можно
function dealRun(commit) {
  const keep = { stash: SAVE.stash, backpack: SAVE.backpack }, L = [...DEAL.give], buys = []; for (const s of EQUIP) keep[s] = SAVE[s];
  const net = dealNet(), end = why => { if (why || !commit) Object.assign(SAVE, keep); return why; };
  if ((SAVE.money || 0) + net < 0) return `Не хватает ${-net - (SAVE.money || 0)} ₽`;
  const copy = inv => inv.map(it => { const e = L.find(g => g.it === it), c = Object.assign({}, it); if (e) c.n = (it.n || 1) - e.n; return c; }).filter(c => c.n !== 0);
  SAVE.stash = copy(keep.stash); SAVE.backpack = copy(keep.backpack);
  for (const s of EQUIP) if (L.some(e => e.it === keep[s])) SAVE[s] = null;
  for (const e of DEAL.take) { // снаряжение — сразу в пустой слот
    let n = e.n * e.it.n; e.worn = false; const s = freeSlot(e.it);
    if (s) { SAVE[s] = Object.assign({ id: e.id }, ex(e.it)); if (GUN_SLOTS.includes(s) && SAVE[s].mag == null) SAVE[s].mag = 0; if (WORN[s] && SAVE[s].dur == null) SAVE[s].dur = ITEMS[e.id].dur; e.worn = true; n--; }
    if (n) buys.push([e, n]);
  }
  if (SAVE.pack !== keep.pack && !fitAll(SAVE.backpack, BAG_W, bagSlots())) return end('Сначала разгрузи рюкзак: без него вещи не влезут');
  const inv = invOf(DEAL.to), cap = capOf(DEAL.to);
  for (const [e, n] of buys.sort((a, b) => area(b[0].it) - area(a[0].it))) if (invAdd(inv, e.id, n, cap, ex(e.it)) < n) {
    const [w, h] = ITEMS[e.id].size; return end(`${DEAL.to === 'stash' ? 'В схроне' : 'В рюкзаке'} нет места${w * h > 1 ? ` ${w}×${h}` : ''}: ${ITEMS[e.id].name}`);
  }
  if (!commit) return end('');
  SAVE.money = (SAVE.money || 0) + net; SAVE.sold = SAVE.sold || {};
  for (const e of DEAL.take) if (STOCK[e.id]) SAVE.sold[e.id] = (SAVE.sold[e.id] || 0) + e.n;
  return '';
}
function dealGo() {
  dealTidy(); if (!DEAL.give.length && !DEAL.take.length) return;
  const g = giveSum(), t = takeSum(), why = dealRun(true); if (why) { dragNote(why, true, 2500); return; }
  const done = [g && `продано на ${g} ₽`, t && `куплено на ${t} ₽`].filter(Boolean).join(', ');
  dealClear(); DEAL.done = `Готово: ${done}`; syncHand(); writeSave(); SFX.pick(); log('Сделка: ' + done);
}

// ---------- Вид ----------
function dealRow(k, e, i) {
  const it = e.it, at = k === 'give' && dealAt(it), many = dealMax(k, e) > 1, n = k === 'give' ? e.n : e.n * it.n, gun = ITEMS[e.id].type === 'weapon';
  const mods = Object.keys(it.mods || {}).length, sub = [at && (at === 'bag' ? 'из рюкзака' : at === 'stash' ? '' : 'надето на тебе'), mods && `с модулями: ${mods}`, k === 'take' && e.worn && 'сразу наденешь'].filter(Boolean).join(' · ');
  return `<div class="dr t-${ITEMS[e.id].type}" data-src="${k}|${i}" data-t="${esc(tipHTML(Object.assign({}, it, { n })))}"><span class="di"><img src="${iconOf(it)}" draggable="false"${isHD(e.id) ? ' class="hd"' : ''}></span>
    <div class="dn"><b>${nameOf(it)}</b>${sub ? `<small>${sub}</small>` : ''}${gun && at && tuned(it) ? '<small class="bad">Работа Кузьмича пропадёт</small>' : ''}</div>
    <div class="dq">${many ? `<button data-a="dless:${k}-${i}">−</button><button class="q" data-a="dnum:${k}-${i}" data-t="${esc('<b>Сколько</b><p>Клик — выбрать ползунком</p>')}">${n}</button><button data-a="dmore:${k}-${i}" ${e.n >= dealMax(k, e) ? 'disabled' : ''}>+</button>` : ''}</div>
    <span class="dp">${k === 'give' ? giveGain(e) : takeCost(e)} ₽</span><button class="dx" data-a="dback:${k}-${i}" aria-label="Убрать со стола">✕</button></div>`;
}
function dealHTML() {
  const g = giveSum(), t = takeSum(), net = g - t, any = DEAL.give.length + DEAL.take.length, why = any ? dealRun(false) : '', G = DEAL.give, B = DEAL.take;
  const sec = (k, name, sum, hint) => `<section><h4>${name}<b>${DEAL[k].length ? sum + ' ₽' : ''}</b></h4><div class="sc" data-sc="${k}">${DEAL[k].map((e, i) => dealRow(k, e, i)).join('') || `<p class="dh">${hint}</p>`}</div></section>`;
  const go = !any ? 'Стол пуст' : !B.length ? `Продать за ${g} ₽` : !G.length ? `Купить за ${t} ₽` : net > 0 ? `Обмен: получишь ${net} ₽` : net < 0 ? `Обмен: доплатишь ${-net} ₽` : 'Обменять';
  return `<div class="deal" data-drop="deal"><div class="din"><h3 class="hd2">Стол${any ? '<button class="x" data-a="dclear">Убрать всё</button>' : ''}</h3>
    <div class="dls">${sec('give', 'Отдаёшь', g, 'Выбери свою вещь слева')}${sec('take', 'Берёшь', t, 'Выбери товар справа')}</div>
    <div class="dft">${B.length ? `<div class="dto"><span>Покупки сложить</span><button data-a="dto:stash" class="${DEAL.to === 'stash' ? 'on' : ''}">В схрон</button><button data-a="dto:bag" class="${DEAL.to === 'bag' ? 'on' : ''}">В рюкзак</button></div>` : ''}
      <p class="${why ? 'bad' : DEAL.done ? 'ok' : 'dim'}">${why || DEAL.done || (any ? `После сделки останется ${(SAVE.money || 0) + net} ₽` : 'Пока не нажмёшь кнопку, ничего не продаётся')}</p>
      <button class="dgo" data-a="dgo" ${any && !why ? '' : 'disabled'}>${go}</button></div></div></div>`;
}
function tradeHTML() {
  dealTidy(); const deal = dealHTML(), budget = (SAVE.money || 0) + dealNet(), side = DEAL.side;
  const buyTag = it => {
    const e = onTable('take', it), out = soldOut(it.id), c = buyCost(it), craft = RECIPES.some(r => r.out[0] === it.id);
    return { html: out ? 'нет' : c + trend(it.id), cls: out ? 'sold' : (e ? 'ont ' : '') + (budget < c ? 'poor' : ''), tip: out ? `<p class="bad">Раскупил — завоз после рейда</p>${craft ? '<p>Можно сделать самому на базе.</p>' : ''}`
      : `<p>Цена${it.n > 1 ? ` за ${it.n} шт.` : ''}: ${c} ₽</p>` + (e ? `<p class="ok">На столе: ${e.n * it.n} шт.</p>` : '') + (STOCK[it.id] ? `<p class="dim">До завоза осталось: ${stockLeft(it.id) * it.n} шт. Ещё можно найти в рейде${craft ? ' или сделать на базе' : ''}.</p>` : '') };
  };
  const sellTag = it => { const e = onTable('give', it), all = it.n || 1; return { html: sellPrice(it) + trend(it.id), cls: e ? 'ont' + (e.n >= all ? ' gone' : '') : '', tip: `<p>Продать${it.n > 1 ? ' всё' : ''}: ${sellPrice(it)} ₽</p>` + (e ? `<p class="ok">На столе: ${e.n} из ${all}</p>` : '') }; };
  const tab = (k, n, u, c) => `<button data-a="dside:${k}" data-drop="${k}" class="${side === k ? 'on' : ''}">${n} <small>${u}/${c}</small></button>`;
  return `<div class="cols trade desk"><div class="own" data-drop="${side}"><div class="mtabs">${tab('stash', 'Схрон', usedCells(SAVE.stash), stashSlots())}${tab('bag', 'Рюкзак', usedCells(SAVE.backpack), bagSlots())}</div>
      ${side === 'stash' ? `<h3 class="hd2">Схрон <small>${catName('stash').slice(3)}</small>${sortBtn('stash')}</h3>${stashGrid('sell:', sellTag)}` : `<div class="onme">${dollHTML(true)}<div>${bagHTML('sellbag:', 'bag', sellTag)}</div></div>`}</div>
    ${deal}<div class="other" data-drop="shop"><h3 class="hd2">Товары <small>${catName('shop').slice(3)}</small></h3>${shopGrid(buyTag)}</div></div>
    <p class="dim">Клик или перетаскивание кладёт вещь на стол, второй клик по своей вещи убирает её обратно. Ctrl+клик — одна штука из пачки. Сделка совершится только по кнопке под столом. Патронов, лекарств, деталей и тюнинга мало, завоз после рейда: недостающее делай на верстаке и в медпункте.</p>`;
}
// перетаскивание в окне торговли: что и откуда ни тяни через стол или к чужим товарам — вещь ложится на стол, со стола — обратно.
// Возвращает { el, drop, say } или null — обычное перекладывание своих вещей
function dealDrag(src, ref, t) {
  const z = t && t.closest('[data-drop]'), to = z && z.dataset.drop, mine = to && to !== 'deal' && to !== 'shop'; if (!z) return null;
  if (src === 'give' || src === 'take') return to === 'deal' ? {} : { el: z, drop: 'back', say: { ok: true, why: 'Убрать со стола' } };
  if (src === 'shop' ? to === 'shop' : mine) return src === 'shop' ? {} : null;
  return { el: $('panel').querySelector('.deal'), drop: 'deal', say: { ok: true, why: 'Положить на стол' } };
}
function dealAct(k, v, x, y) {
  const [w, i] = (v || '').split('-'), e = DEAL[w] && DEAL[w][+i];
  if (k === 'dgo') dealGo(); else if (k === 'dclear') dealClear(); else if (k === 'dside') DEAL.side = v; else if (k === 'dto') DEAL.to = v;
  else if (!e) return;
  else if (k === 'dback') dealSet(w, +i, 0); else if (k === 'dless') dealSet(w, +i, e.n - 1); else if (k === 'dmore') dealSet(w, +i, e.n + 1);
  else if (k === 'dnum') partPick(dealMax(w, e), e.n, w === 'take' ? e.it.n : 1, [['Готово', n => dealSet(w, DEAL[w].indexOf(e), n)]], x, y);
}
