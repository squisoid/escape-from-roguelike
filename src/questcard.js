// Карточка задания: слова того, кто его даёт, отдельно, а под ними строки «Задача», «Локация», «С собой», «Награда».
// Одна и та же у Деда, Киры и Барахольщика, в журнале и в ежедневных.

const RUNG = (have, n) => n > 1 && n <= 10 ? `<span class="qbar">${Array.from({ length: n }, (_, i) => `<i class="${i < have ? 'on' : ''}"></i>`).join('')}</span>` : '';
// строка задачи: галочка, что сделать, сколько уже есть
const taskRow = (text, have, n, icon) => `<li class="${have >= n ? 'ok' : ''}"><i class="qck">${have >= n ? '✓' : ''}</i>${icon ? `<img src="${icon}">` : ''}<span>${text}</span>${n > 1 ? `<b>${have}/${n}</b>` : ''}${RUNG(have, n)}</li>`;
const qRow = (name, html, cls = '') => html ? `<div class="qr ${cls}"><h4>${name}</h4><div>${html}</div></div>` : '';

// из чего состоит цель: [что сделать, сделано, сколько надо, картинка]. st — состояние взятого задания, без него всё впереди
function questTasks(q, st) {
  const G = q.goal, p = st ? st.prog : 0;
  if (G.type === 'fetch') return Object.entries(G.items).map(([id, n]) => [`Принести: ${ITEMS[id].name}`, Math.min(homeCount(id), n), n, iconOf({ id })]);
  if (G.type === 'story') { const s = STORY[G.k], has = st && homeCount(s.item) ? 1 : 0; const n = ITEMS[s.item].name; return [[`Найти и вынести: ${n}`, has, 1, iconOf({ id: s.item })], ['Отдать Деду', 0, 1]]; }
  if (G.steps) return G.steps.map((s, i) => [s.act + (s.hold ? ` и продержаться ${s.hold} с` : ''), p > i ? 1 : 0, 1]);
  if (G.type === 'build') return [[`Построить: ${MODULES[G.m].name}, ур. ${G.l}`, SAVE.modules[G.m] >= G.l ? 1 : 0, 1]];
  // остальное: та же строка, что в HUD, без места и счёта — они показаны отдельно
  let t = goalText(q, null).replace(/: \d+\/\d+$/, ''); const L = placeOf(G.loc);
  if (G.type === 'extract') t = 'Выбраться живым'; else if (G.type === 'boss') t = `Убить босса: ${BOSSES[G.loc].name}`; else if (L) t = t.replace(` (${L.name})`, '');
  return [[t + (G.step && G.step.hold ? ` и продержаться ${G.step.hold} с` : ''), Math.min(p, goalN(q)), goalN(q)]];
}
const placeHTML = (L, note = '') => `<b>${L.name}</b>${note ? ` <span>${note}</span>` : ''}${dangerHTML(L.danger)}`;
function questWhere(q) {
  const G = q.goal, L = G.type === 'story' ? LOCATIONS[STORY[G.k].loc] : placeOf(G.loc);
  if (L) return placeHTML(L, G.night ? 'ночью' : '');
  if (G.type === 'fetch') return '<b>Любая</b> <span>вещи отдать на базе</span>';
  if (G.type === 'final') return '<b>Мост</b> <span>отдельная вылазка</span>';
  if (G.type === 'sniper') return '<b>Промзона</b> <span>отдельная вылазка</span>';
  if (G.type === 'height') return '<b>Холм над портом</b> <span>отдельная вылазка</span>';
  if (G.type === 'grom') return '<b>Проспект</b> <span>отдельная вылазка</span>'; if (G.type === 'train') return '<b>Железная дорога</b> <span>отдельная вылазка</span>'; if (G.type === 'captive') return '<b>Отделение у трассы</b> <span>отдельная вылазка</span>';
  return '<b>База</b>';
}
const rewardHTML = r => (r.money ? `<span class="qpay">${r.money} ₽</span>` : '') + (r.items || []).map(([id, n]) => { const it = Object.assign({ id, n }, rewardExtra(id)); return `<span class="qit t-${ITEMS[id].type}" data-t="${esc(tipHTML(it))}"><img src="${iconOf(it)}"${isHD(id) ? ' class="hd"' : ''}><span>${ITEMS[id].name}${n > 1 ? ` <b>x${n}</b>` : ''}</span></span>`; }).join('');
const opensHTML = q => (SHOP_OPEN[q.id] || []).map(id => ITEMS[id].name).join(', ');

// o.lore — слова уже показаны в рамке рации, здесь не повторять; o.foot — кнопки
function questCard(g, o = {}) {
  const q = curQuest(g), st = qState(g), on = st.active, ready = questReady(g), G = q.goal;
  const map = !on || ready || S.kind !== 'base' || specialOn(G.type) ? '' : G.type === 'story' ? (storyOpen(G.k) ? 'gostory' : '') : placeOf(G.loc) ? `qmap:${g}` : '';
  const state = ready ? ['ok', 'Выполнено'] : on ? ['on', 'В работе'] : ['', 'Не взято'];
  return `<div class="quest qc"><div class="qh"><b>${q.name}</b><small>${questDoneN(g) + 1}/${QUESTS[g].length}</small><em class="${state[0]}">${state[1]}</em></div>
    ${o.lore ? '' : `<p class="qlore">«${q.text}»</p>`}
    ${qRow('Задача', `<ul>${questTasks(q, on ? st : null).map(t => taskRow(...t)).join('')}</ul>`, 'task')}
    ${qRow('Локация', questWhere(q) + (map ? `<button class="qmap" data-a="${map}">На карте</button>` : ''), 'where')}
    ${qRow('С собой', carryHTML(q, st))}
    ${qRow('Награда', rewardHTML(q.reward), 'rew')}
    ${qRow('Откроет', opensHTML(q) && `${opensHTML(q)} <span>в продаже</span>`, 'opn')}
    ${o.foot || ''}</div>`;
}
// ежедневное: те же строки, foot — кнопка награды
function dailyCard(d, foot = '') {
  const L = d.loc && LOCATIONS[d.loc], have = Math.min(d.prog, d.n), state = d.got ? ['', 'Получено'] : have >= d.n ? ['ok', 'Выполнено'] : ['on', 'В работе'];
  return `<div class="quest qc"><div class="qh"><b>На сегодня</b><em class="${state[0]}">${state[1]}</em></div>
    ${qRow('Задача', `<ul>${taskRow(dailyShort(d), have, d.n)}</ul>`, 'task')}
    ${qRow('Локация', L ? placeHTML(L) : '<b>Любая</b>', 'where')}
    ${qRow('Награда', rewardHTML({ money: d.pay }), 'rew')}${foot}</div>`;
}
const dailyCards = (list, foot = () => '') => `<div class="qdays">${list.map((d, k) => dailyCard(d, foot(d, k))).join('')}</div>`;
