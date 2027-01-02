// Сетка инвентаря: у предмета есть размер в ячейках (ITEMS[].size) и место {x, y, r} в своём контейнере, r — повёрнут.
// Контейнер — обычный массив предметов; ширина сетки постоянная, вместимость cap — число ячеек (последний ряд может быть неполным).
const BAG_W = 6, STASH_W = 10, CONT_W = 6, SHOP_W = 8, NO_CAP = 999; // NO_CAP — без предела: контейнеры в рейде, награды в схрон
const sizeOf = (it, r = it.r) => { const [w, h] = ITEMS[it.id].size; return r ? [h, w] : [w, h]; };
const area = it => ITEMS[it.id].size[0] * ITEMS[it.id].size[1];
const SHOP = []; // витрина Барахольщика: предметы из TRADER, уложенные в сетку (заполняется ниже)
const gridW = inv => inv.table ? inv.table : inv === SHOP ? SHOP_W : inv === SAVE.backpack ? BAG_W : inv === SAVE.stash ? STASH_W : CONT_W;
const gridRows = (W, cap) => cap >= NO_CAP ? 200 : Math.ceil(cap / W);
const usedCells = inv => inv.reduce((s, it) => s + area(it), 0);

function eachCell(W, x, y, w, h, f) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (f(j * W + i) === false) return false; return true; }
// влезает ли прямоугольник: в пределах сетки и все ячейки свободны
const cellsFree = (occ, W, cap, x, y, w, h) => x >= 0 && y >= 0 && x + w <= W && eachCell(W, x, y, w, h, c => (cap >= NO_CAP || c < cap) && !occ.has(c));
const occupy = (occ, W, it) => eachCell(W, it.x, it.y, ...sizeOf(it), c => { occ.add(c); });
function setPos(it, p) { it.x = p.x; it.y = p.y; if (p.r) it.r = 1; else delete it.r; }
// первое свободное место: сначала как лежит, потом повернув; from — с какого ряда искать
function findSpot(occ, W, cap, it, from = 0) {
  const [a, b] = ITEMS[it.id].size;
  for (const r of a === b ? [0] : it.r ? [1, 0] : [0, 1]) {
    const [w, h] = sizeOf(it, r);
    for (let y = from; y < from + gridRows(W, cap); y++) for (let x = 0; x + w <= W; x++) if (cellsFree(occ, W, cap, x, y, w, h)) return { x, y, r };
  }
  return null;
}
// расставить предметы без места (новые, из старых сохранений). Что не влезло — рядами ниже сетки, чтобы ничего не пропало.
// Возвращает занятые ячейки и сколько предметов не влезло
function tidy(inv, cap, W = gridW(inv), skip = null) {
  const occ = new Set(), loose = [];
  for (const it of inv) { if (it === skip) continue; if (it.x != null && cellsFree(occ, W, cap, it.x, it.y, ...sizeOf(it))) occupy(occ, W, it); else loose.push(it); }
  let over = 0;
  for (const it of loose.sort((a, b) => area(b) - area(a))) {
    let p = findSpot(occ, W, cap, it);
    if (!p) { over++; p = findSpot(occ, W, NO_CAP, it, gridRows(W, cap)); }
    setPos(it, p); occupy(occ, W, it);
  }
  return { occ, over };
}
// положить предмет: на место at, если оно свободно, иначе на первое подходящее. false — не влез
function putItem(inv, it, cap, at) {
  const W = gridW(inv), { occ } = tidy(inv, cap, W);
  const p = at && cellsFree(occ, W, cap, at.x, at.y, ...sizeOf(it, at.r)) ? at : findSpot(occ, W, cap, it);
  if (!p) return false;
  setPos(it, p); inv.push(it); return true;
}
// ближайшее к (x0, y0) место; внутри освободившегося прямоугольника w0×h0 — в первую очередь, поворот меняется только если иначе никак ближе
function nearSpot(occ, W, cap, it, x0, y0, w0, h0) {
  const [a, b] = ITEMS[it.id].size; let best = null, bd = 1e9;
  for (const r of a === b ? [0] : it.r ? [1, 0] : [0, 1]) {
    const [w, h] = sizeOf(it, r);
    for (let y = 0; y < Math.min(gridRows(W, cap), y0 + 30); y++) for (let x = 0; x + w <= W; x++) {
      const d = Math.abs(x - x0) + Math.abs(y - y0) + (x >= x0 && y >= y0 && x + w <= x0 + w0 && y + h <= y0 + h0 ? 0 : 100);
      if (d < bd && cellsFree(occ, W, cap, x, y, w, h)) { bd = d; best = { x, y, r }; }
    }
  }
  return best;
}
// обмен местами: it из from ложится в inv на первое подходящее место из spots, а всё, что там лежало, уходит туда, где лежал it.
// Возвращает { at, out: [[вещь, её новое место]] }; null — не хватает места. Сам ничего не двигает
function swapPlan(it, from, inv, spots, capFrom, cap) {
  const W = gridW(inv), FW = gridW(from), none = new Set(); tidy(inv, cap, W, it); if (from !== inv) tidy(from, capFrom, FW, it);
  for (const at of spots) {
    const [w, h] = sizeOf(it, at.r); if (!cellsFree(none, W, cap, at.x, at.y, w, h)) continue;
    const out = inv.filter(o => { const [a, b] = sizeOf(o); return o !== it && o.x < at.x + w && at.x < o.x + a && o.y < at.y + h && at.y < o.y + b; });
    if (!out.length) continue;
    const occ = new Set(), res = []; for (const o of from) if (o !== it && !out.includes(o)) occupy(occ, FW, o);
    if (from === inv) eachCell(W, at.x, at.y, w, h, c => { occ.add(c); });
    for (const o of out.sort((a, b) => area(b) - area(a))) {
      const p = nearSpot(occ, FW, capFrom, o, it.x || 0, it.y || 0, ...sizeOf(it)); if (!p) break;
      eachCell(FW, p.x, p.y, ...sizeOf(o, p.r), c => { occ.add(c); }); res.push([o, p]);
    }
    if (res.length === out.length) return { at, out: res };
  }
  return null;
}
// переложить всё плотно, крупное вперёд (group — сперва по разделам); false — не вышло, места не тронуты
function repack(items, W, cap, group = () => 0) {
  const cl = items.map(it => ({ id: it.id })), occ = new Set();
  for (const i of items.map((_, i) => i).sort((a, b) => group(items[a]) - group(items[b]) || area(items[b]) - area(items[a]) || a - b)) {
    const p = findSpot(occ, W, cap, cl[i]); if (!p) return false;
    setPos(cl[i], p); occupy(occ, W, cl[i]);
  }
  items.forEach((it, i) => setPos(it, cl[i])); return true;
}
// влезут ли все предметы в сетку на cap ячеек; если да — расставляет их
function fitAll(items, W, cap) {
  const cl = items.map(it => ({ id: it.id, x: it.x, y: it.y, r: it.r }));
  if (tidy(cl, cap, W).over) return repack(items, W, cap);
  items.forEach((it, i) => setPos(it, cl[i])); return true;
}
// разделы вещей: [ключ, название, предмет на значке]; порядок — и для сортировки
const CATS = [['gun', 'Оружие', 'ak74'], ['mod', 'Модули', 'reddot'], ['ammo', 'Патроны', 'a545'], ['gear', 'Защита и рюкзаки', 'vest2'], ['med', 'Медицина', 'medkit'], ['food', 'Еда и вода', 'stew'],
  ['part', 'Материалы', 'bolts'], ['val', 'Ценности', 'chain'], ['misc', 'Ключи и прочее', 'key_zone']];
const CAT_OF = { weapon: 'gun', throw: 'gun', mod: 'mod', ammo: 'ammo', armor: 'gear', helmet: 'gear', pack: 'gear', med: 'med', part: 'part', valuable: 'val', money: 'val' };
const catOf = it => { const I = ITEMS[it.id]; return I.repair ? 'gear' : I.tn === 'Еда' || I.tn === 'Напиток' ? 'food' : CAT_OF[I.type] || 'misc'; };
const catIdx = it => CATS.findIndex(c => c[0] === catOf(it));
// сортировка: слить стопки и уложить по разделам, а если так не влезает — просто плотно
function sortInv(inv, cap) {
  for (let i = inv.length - 1; i > 0; i--) { const it = inv[i], st = ITEMS[it.id].stack;
    if (st > 1) for (const o of inv) { if (o === it || !it.n) break; if (o.id === it.id && o.n < st) { const k = Math.min(st - o.n, it.n); o.n += k; it.n -= k; } }
    if (!it.n) inv.splice(i, 1); }
  inv.sort((a, b) => catIdx(a) - catIdx(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : b.n - a.n));
  const W = gridW(inv); if (repack(inv, W, cap, catIdx) || repack(inv, W, cap)) return true;
  repack(inv, W, NO_CAP, catIdx); return false; // вещей больше, чем места: лишнее — в самом низу
}
for (const [id, n] of TRADER) SHOP.push(Object.assign({ id, n }, ITEMS[id].type === 'weapon' ? { mag: 0 } : ITEMS[id].dur ? { dur: ITEMS[id].dur } : null));
sortInv(SHOP, NO_CAP);
