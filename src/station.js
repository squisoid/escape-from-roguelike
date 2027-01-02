// Окна станций базы: верстак и медпункт (крафт, ремонт, улучшение), тир, генератор и схрон.
// S.ui: { kind: 'module', id, tab: craft | fix | up, sel — номер рецепта в RECIPES, q — сколько раз сделать }

// ---------- Рецепты ----------
const recKnown = r => !r.bp || !!SAVE.bp[r.bp];
const recOpen = r => SAVE.modules[r.m] >= r.l && recKnown(r);
const recMax = r => Math.min(...Object.entries(r.in).map(([k, v]) => Math.floor(homeCount(k) / v))); // на сколько раз хватит деталей
const recNew = r => !recKnown(r) && homeCount(r.bp) > 0; // чертёж лежит на базе, но не изучен
const hd = id => isHD(id) ? ' class="hd"' : '';
// что показать первым: новый чертёж, потом то, на что хватает деталей
function firstRec(id) {
  const L = RECIPES.filter(r => r.m === id);
  return RECIPES.indexOf(L.find(recNew) || L.find(r => recOpen(r) && recMax(r) > 0) || L.find(recOpen) || L[0]);
}
function recTile(r) {
  const [id, n] = r.out, k = RECIPES.indexOf(r), open = recOpen(r), m = recMax(r), l = SAVE.modules[r.m];
  const st = recNew(r) ? '<em class="new">изучи</em>' : !recKnown(r) ? '<em class="bpn">чертёж</em>' : l < r.l ? `<em>ур. ${r.l}</em>` : m ? `<em class="can">можно ${m}</em>` : '';
  return `<div class="rc t-${ITEMS[id].type}${open ? '' : ' lock'}${S.ui.sel === k ? ' on' : ''}" data-a="rec:${k}"><img src="${ICON[id]}" draggable="false"${hd(id)}><span>${ITEMS[id].name}</span>
    <div>${n > 1 ? `×${n} ` : ''}${Object.entries(r.in).map(([i, v]) => `<img src="${ICON[i]}" draggable="false" class="${homeCount(i) >= v ? '' : 'no'}">`).join('')}${st}</div></div>`;
}
// деталь: сколько есть и сколько нужно; если её делают на этой же станции — клик открывает её рецепт
function ingRow(id, need, m) {
  const have = homeCount(id), r = m && RECIPES.find(r => r.m === m && r.out[0] === id && recOpen(r)), no = have < need;
  return `<div class="ing${no ? ' no' : ''}" ${r ? `data-a="rec:${RECIPES.indexOf(r)}"` : ''} data-t="${esc(tipHTML({ id, n: 1 }))}"><img src="${ICON[id]}" draggable="false"${hd(id)}><span>${ITEMS[id].name}${no ? `<small>не хватает ${need - have}${r ? ' · можно сделать здесь' : ''}</small>` : ''}</span><b class="${no ? 'bad' : 'ok'}">${have}/${need}</b></div>`;
}
function recDetail(r) {
  const [id, n] = r.out, I = ITEMS[id], M = MODULES[r.m], l = SAVE.modules[r.m], m = recMax(r), open = recOpen(r), q = S.ui.q = clamp(S.ui.q || 1, 1, Math.max(1, m));
  const st = itemStats({ id, n: 1 }).filter(x => !/^Перетащи|^Магазин/.test(x));
  let go;
  if (recNew(r)) go = `<p>Чертёж у тебя. Изучишь — он израсходуется, а рецепт останется навсегда.</p><div class="row"><button class="main" data-a="study:${r.bp}" ${l ? '' : 'disabled'}>${l ? 'Изучить чертёж' : 'Сначала построй'}</button></div>`;
  else if (!recKnown(r)) go = '<p class="bad">Нужен чертёж.</p><p class="dim">Ищи в сейфах, грузах с самолёта, ящиках и у боссов.</p>';
  else if (l < r.l) go = `<p class="bad">Нужен ${M.name.toLowerCase()} ур. ${r.l}, сейчас ${l}.</p><div class="row"><button class="main" data-a="mtab:up">${l ? 'К улучшению' : 'К постройке'}</button></div>`;
  else go = `<div class="row"><div class="qty"><button data-a="qty:-1" ${q > 1 ? '' : 'disabled'}>−</button><b>${q}</b><button data-a="qty:1" ${q < m ? '' : 'disabled'}>+</button></div><button class="main" data-a="craft:${RECIPES.indexOf(r)}" ${m ? '' : 'disabled'}>${m ? `Создать${n * q > 1 ? ' ×' + n * q : ''}` : 'Мало деталей'}</button></div>`;
  return `<div class="rd"><div class="rpic t-${I.type}${open ? '' : ' lock'}" data-t="${esc(tipHTML(Object.assign({ id, n: 1 }, I.type === 'weapon' ? { mag: 0 } : null)))}"><img src="${ICON[id]}" draggable="false"${hd(id)}>${n > 1 ? `<b>×${n}</b>` : ''}</div>
    <h3>${I.name}</h3><small class="dim">${I.tn || TYPE_N[I.type]} · на базе: ${homeCount(id)}</small><p>${I.desc}</p>${st.length ? `<ul>${st.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
    <h5>Детали из схрона и рюкзака</h5>${Object.entries(r.in).map(([k, v]) => ingRow(k, v * q, r.m)).join('')}<div class="rgo">${go}</div></div>`;
}
function craftHTML(id) {
  const L = RECIPES.filter(r => r.m === id), bp = L.filter(r => r.bp);
  return `<div class="craft"><div class="sc" data-sc="craft">${CATS.map(([k, n]) => {
    const R = L.filter(r => catOf({ id: r.out[0] }) === k).sort((a, b) => !!a.bp - !!b.bp || a.l - b.l);
    return R.length ? `<h4>${n}</h4><div class="rcs">${R.map(recTile).join('')}</div>` : '';
  }).join('')}<p class="dim">Чертежей изучено: ${bp.filter(recKnown).length}/${bp.length}. Готовое ложится в схрон.</p></div>${recDetail(RECIPES[S.ui.sel])}</div>`;
}

// ---------- Ремонт (расчёт цены и сам ремонт — fixCost, fixItems в game.js) ----------
function fixHTML() {
  const L = wornList(), money = SAVE.money || 0, all = L.reduce((s, e) => s + fixCost(e[0]), 0);
  if (!SAVE.modules.workbench) return '<p class="empty0">Для ремонта нужен верстак. Построй его на вкладке «Улучшение».</p>';
  if (!L.length) return '<p class="empty0">Вся броня и шлемы целы. Чинить нечего.</p>';
  return `<div class="fixs">${L.map(([it, where, key]) => {
    const I = ITEMS[it.id], k = it.dur / I.dur, c = fixCost(it);
    return `<div class="fx" data-t="${esc(tipHTML(it))}"><img src="${iconOf(it)}" draggable="false"${hd(it.id)}><div><span>${I.name}</span><small>${where}</small></div>
      <div><div class="bar" style="flex:1"><i class="${k < 0.3 ? 'low' : ''}" style="width:${k * 100}%"></i></div><b class="${k < 0.3 ? 'bad' : ''}">${Math.ceil(it.dur)}/${I.dur}</b></div>
      <div><b class="pay ${money >= c ? '' : 'bad'}">${c} ₽</b><button data-a="fix:${key}" ${money >= c ? '' : 'disabled'}>Починить</button></div></div>`;
  }).join('')}</div>` + (L.length > 1 ? `<div class="fixall"><span>Всего вещей: ${L.length}</span><button data-a="fix:all" ${money >= all ? '' : 'disabled'}>Починить всё за ${all} ₽</button></div>` : '');
}

// ---------- Улучшение ----------
// какие рецепты открывает уровень
function lvRecipes(id, n) {
  const R = RECIPES.filter((r, i, A) => r.m === id && r.l === n && A.findIndex(o => o.m === id && o.l === n && o.out[0] === r.out[0]) === i);
  return R.length ? `<div class="lvr"><small>Рецепты</small>${R.map(r => { const o = r.out[0]; return `<i class="t-${ITEMS[o].type}" data-t="${esc(`<b>${ITEMS[o].name}</b><p>${recKnown(r) ? ITEMS[o].desc : 'Нужен ещё чертёж.'}</p>`)}"><img src="${ICON[o]}" draggable="false"${hd(o)}></i>`; }).join('')}</div>` : '';
}
// картинка станции на уровне n; у схрона спрайты названы по числу шкафов: stash2 — уровень 0
const lvSpr = (id, n) => id + (id === 'stash' ? n + 2 : n);
function levelsHTML(id) {
  const M = MODULES[id], l = SAVE.modules[id];
  return `${l ? '' : `<p>${id === 'stash' ? 'Сейчас ' : ''}${M.desc[0]}</p>`}<div class="lvls">${M.cost.map((cost, i) => {
    const n = i + 1, st = n <= l ? 'done' : n === l + 1 ? 'next' : 'later', req = Object.entries(M.req[i]).filter(([k, v]) => SAVE.modules[k] < v);
    return `<div class="lv ${st}"><div class="lvp"><img src="${thumb(lvSpr(id, n))}" draggable="false"></div><div class="lvh"><b>Уровень ${n}</b>${st === 'done' ? `<span class="ok">${n === l ? 'сейчас' : 'построен'}</span>` : ''}</div><p>${M.desc[n]}</p>${lvRecipes(id, n)}`
      + (st === 'done' ? '' : req.map(([k, v]) => `<div class="ing no"><img src="${thumb(lvSpr(k, v))}" draggable="false"><span>${MODULES[k].name} ур. ${v}<small>сначала построй</small></span></div>`).join('') + Object.entries(cost).map(([k, v]) => ingRow(k, v)).join(''))
      + (st === 'next' ? `<button data-a="build:${id}" ${canBuild(id) ? '' : 'disabled'}>${l || id === 'stash' ? 'Улучшить' : 'Построить'}${canBuild(id) ? ' <kbd>E</kbd>' : ''}</button>` : '') + '</div>';
  }).join('')}</div>`;
}

// ---------- Здоровье в медпункте: обновляется на месте, без перерисовки окна (иначе раз в секунду терялись бы клики) ----------
function medState() {
  const l = SAVE.modules.medstation, max = maxHP(), left = max - SAVE.hp, t = Math.ceil(left / (0.5 * l));
  return { hp: `${Math.ceil(SAVE.hp)}/${max}`, k: clamp(SAVE.hp / max * 100, 0, 100), ok: left <= 0, note: left <= 0 ? 'Здоров' : !l ? 'Без медпункта не лечишься' : `+${0.5 * l} ед/с · ещё ${t / 60 | 0}:${String(t % 60).padStart(2, '0')}` };
}
const medHTML = () => { const m = medState(); return `<div class="med"><span>Здоровье</span><div class="bar"><i id="medB" style="width:${m.k}%"></i></div><b id="medN">${m.hp}</b><small id="medT" class="${m.ok ? 'ok' : ''}">${m.note}</small></div>`; };
function medLive() {
  if (!$('medB')) return; const m = medState();
  $('medB').style.width = m.k + '%'; $('medN').textContent = m.hp; $('medT').textContent = m.note; $('medT').className = m.ok ? 'ok' : '';
}

// E на вкладке улучшения строит (см. interact), тогда закрывает только Esc
const stnX = () => xBtn(S.ui.tab === 'up' && canBuild(S.ui.id) ? 'Esc' : 'E');

function openModule(id, tab) {
  if (id === 'stash') return openStash(tab);
  const M = MODULES[id], craft = RECIPES.some(r => r.m === id);
  S.ui = { kind: 'module', id, tab: tab || (craft && SAVE.modules[id] ? 'craft' : 'up'), sel: craft ? firstRec(id) : null, q: 1, t: S.t };
  showPanel(() => {
    const l = SAVE.modules[id], t = S.ui.tab, worn = id === 'workbench' && l ? wornList().length : 0, bps = l ? newBps(id).length : 0, cnt = n => n ? `<span class="cnt">${n}</span>` : '';
    const tabs = !craft ? [] : [['craft', 'Крафт', cnt(bps)], ...(id === 'workbench' ? [['fix', 'Ремонт', cnt(worn)]] : []), ['up', l ? 'Улучшение' : 'Постройка', canBuild(id) ? '<i class="up">▲</i>' : '']];
    return `<div class="stn ${id}"><div class="ph"><span class="mname">${M.name}<small>ур. ${l}/${M.max}</small></span>${tabs.length ? `<div class="itabs">${tabs.map(([k, n, mark]) => `<button data-a="mtab:${k}" class="${t === k ? 'on' : ''}">${n}${mark}</button>`).join('')}</div>` : ''}${t === 'fix' ? `<span class="money"><b>${SAVE.money || 0} ₽</b></span>` : ''}${stnX()}</div>`
      + (id === 'medstation' ? medHTML() : id === 'range' && TEST ? '<p><button data-a="rrgo">Звуковой тир: послушать варианты</button></p>' : '') + (t === 'craft' ? craftHTML(id) : t === 'fix' ? fixHTML() : levelsHTML(id)) + '</div>';
  }, 3);
}
// схрон: первая вкладка — снаряжение, рюкзак и сетка схрона, вторая — улучшение, как у остальных станций
function openStash(tab) {
  S.ui = { kind: 'module', id: 'stash', tab: tab || 'items', t: S.t };
  showPanel(() => {
    const M = MODULES.stash, t = S.ui.tab;
    const tabs = [['items', 'Хранение', ''], ['up', 'Улучшение', canBuild('stash') ? '<i class="up">▲</i>' : '']];
    return `<div class="stn stash"><div class="ph"><span class="mname">${M.name}<small>ур. ${SAVE.modules.stash}/${M.max}</small></span><div class="itabs">${tabs.map(([k, n, mark]) => `<button data-a="mtab:${k}" class="${t === k ? 'on' : ''}">${n}${mark}</button>`).join('')}</div>${stnX()}</div>`
      + `<div class="tabbox"><div class="${t === 'up' ? 'off' : ''}">${stashHTML()}</div>${t === 'up' ? `<div>${levelsHTML('stash')}</div>` : ''}</div></div>`; // сетка под улучшением невидима, но держит размер окна
  }, 3);
}
