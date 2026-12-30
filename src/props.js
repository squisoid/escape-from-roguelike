// ---------- Обстановка в домах ----------
// Дома обставляются, когда карта уже готова: своя последовательность случайных чисел, поэтому сама карта от мебели не меняется.
// Картинки img/world/i_*.png и n_*.png вырезает из листов Gemini tools/cut_props.py.
// PROP[id]: [ширина в клетках, чем загораживает]: 'o' — укрытие, 'low' — видно и можно стрелять поверх
const PROP = {
  i_bed: [2, 'low'], i_sofa: [2, 'low'], i_stove: [1, 'o'], i_wardrobe: [2, 'o'], i_table: [2, 'low'], i_tv: [1, 'low'], i_books: [2, 'o'], i_sink: [1, 'low'], i_oven: [2, 'o'],
  i_lathe: [3, 'low'], i_press: [2, 'o'], i_bench: [2, 'low'], i_panel: [2, 'o'], i_rack: [3, 'o'], i_boxes: [2, 'o'], n_forklift: [2, 'o'], d_pallets: [1, 'low'],
  i_bunk: [2, 'o'], i_lockers: [2, 'o'], i_rifles: [2, 'low'], i_map: [2, 'o'], i_ticket: [3, 'o'], i_seats: [2, 'low'], i_sched: [2, 'o'], d_vending: [1, 'o'],
  i_counter: [2, 'low'], i_clothes: [2, 'low'], i_mannequin: [1, 'low'], i_cooler: [1, 'o'], s_shelf0: [2, 'o'], s_shelf1: [2, 'o'], n_atm: [1, 'o'], n_gas: [1, 'o'], n_luggage: [2, 'low'], n_planter: [1, 'low'],
};
// wall — вдоль северной стены, mid — посреди комнаты; повтор в списке значит «чаще», one — такая вещь в комнате только одна
const ROOM_KITS = {
  flat: { wall: ['i_wardrobe', 'i_books', 'i_stove', 'i_sink', 'i_tv', 'i_bed'], mid: ['i_table', 'i_sofa', 'i_bed'], one: ['i_stove', 'i_sink', 'i_tv'] },
  hut: { wall: ['i_oven', 'i_wardrobe', 'i_bed', 'i_sink', 'i_books'], mid: ['i_table', 'i_bed'], one: ['i_oven', 'i_sink', 'i_books'] },
  grocery: { wall: ['i_cooler', 'i_cooler', 's_shelf0', 's_shelf1'], mid: ['i_counter', 's_shelf0', 's_shelf1'], one: ['i_counter'] },
  clothes: { wall: ['i_clothes', 'i_clothes', 'i_mannequin', 'i_wardrobe'], mid: ['i_counter', 'i_clothes', 'i_mannequin'], one: ['i_counter', 'i_wardrobe'] },
  books: { wall: ['i_books', 'i_books', 'n_planter'], mid: ['i_counter', 'i_table', 'i_books'], one: ['i_counter', 'i_table'] },
  plant: { wall: ['i_panel', 'i_press', 'i_bench', 'i_lockers', 'n_gas', 'i_rack'], mid: ['i_lathe', 'i_lathe', 'i_bench', 'i_press', 'd_pallets'], one: ['i_lockers', 'n_gas'] },
  ware: { wall: ['i_rack', 'i_rack', 'i_boxes'], mid: ['i_rack', 'i_boxes', 'd_pallets', 'n_forklift'], one: ['n_forklift'] },
  barrack: { wall: ['i_bunk', 'i_bunk', 'i_lockers', 'i_rifles', 'i_map'], mid: ['i_bunk', 'i_table'], one: ['i_rifles', 'i_map'] },
  station: { wall: ['i_ticket', 'i_sched', 'd_vending', 'i_books', 'n_planter'], mid: ['i_seats', 'i_seats', 'i_seats', 'n_luggage'], one: ['i_ticket', 'i_sched', 'i_books'] },
};
const LOOK_KITS = { city: ['flat'], village: ['hut', 'hut', 'flat'], plant: ['plant'], ware: ['ware'], barrack: ['barrack'], station: ['flat', 'ware'] };

// q — комната вместе со стенами {x, y, w, h}. Проходы, ящики, люди, двери и окна остаются свободными, комната не делится на недоступные части
function furnishRoom(m, q, kit, r) {
  const W = m.w, K = ROOM_KITS[kit], at = (x, y) => m.block[y * W + x], used = {}, keep = new Set(), add = (x, y, d) => { for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) keep.add((y + j) * W + x + i); };
  for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (x === q.x || y === q.y || x === q.x + q.w - 1 || y === q.y + q.h - 1) { const b = at(x, y); if (!b || b === 'door' || isWin(b)) add(x, y, 1); } // проёмы и окна
  for (const c of m.conts) keep.add(c.ty * W + c.tx).add((c.ty + 1) * W + c.tx); // и клетка перед ящиком: мебель его не закроет
  for (const e of m.enemies) add(e.tx, e.ty, 0); for (const e of [m.start, ...m.extracts]) add(e.x / T | 0, e.y / T | 0, 2);
  const parts = () => { // на сколько частей распадается свободное место
    const seen = new Set(); let n = 0;
    for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) {
      if (seen.has(y * W + x) || at(x, y) && at(x, y) !== 'door') continue; n++; const Q = [[x, y]]; seen.add(y * W + x);
      while (Q.length) { const [a, b] = Q.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = a + i, v = b + j, k = v * W + u; if (u < q.x || v < q.y || u >= q.x + q.w || v >= q.y + q.h || seen.has(k) || at(u, v) && at(u, v) !== 'door') continue; seen.add(k); Q.push([u, v]); } }
    }
    return n;
  };
  { // кусок северной стены в три клетки остаётся пустым: сюда ложатся предметы заданий
    const C = []; for (let x = q.x + 2; x < q.x + q.w - 2; x++) if ([-1, 0, 1].every(i => !isWin(at(x + i, q.y)) && at(x + i, q.y) && at(x + i, q.y) !== 'door' && !at(x + i, q.y + 1) && !at(x + i, q.y + 2))) C.push(x);
    if (C.length) add(C[r() * C.length | 0], q.y + 1, 1);
  }
  let whole = parts();
  const put = (id, x, y, gap) => { // высокая вещь посреди комнаты требует двух пустых рядов за собой, иначе закроет соседнюю
    const [n, b] = PROP[id]; if (x + n > q.x + q.w - 1 || y > q.y + q.h - 2) return false;
    for (let i = -gap; i < n + gap; i++) for (let j = gap && b === 'o' ? -2 : -gap; j <= gap; j++) { const u = x + i, v = y + j, own = i >= 0 && i < n && !j; if (own ? at(u, v) || keep.has(v * W + u) : at(u, v) && u > q.x && u < q.x + q.w - 1 && v > q.y && v < q.y + q.h - 1) return false; }
    blocks(m, x, y, n, 1, b); if (parts() !== whole) { blocks(m, x, y, n, 1, 0); return false; }
    const o = obj(m, 'decor', x, y, { spr: id, solid: false }); o.cells = n; o.x = x * T + n * T / 2; if (y === q.y + 1) o.y = y * T + 12; used[id] = (used[id] || 0) + 1; return true;
  };
  const pick = L => { const C = L.filter(id => !(used[id] && K.one.includes(id)) && !(used[id] > 1 && id === 'i_mannequin')); return C[r() * C.length | 0]; };
  for (let x = q.x + 1 + (r() * 2 | 0); x < q.x + q.w - 1;) { const id = pick(K.wall); x += put(id, x, q.y + 1, 0) ? PROP[id][0] + (r() < .45 ? 1 : 0) : 1; }
  const want = Math.round((q.w - 2) * (q.h - 3) / 17); for (let k = 0, n = 0; k < want * 12 && n < want; k++) if (put(pick(K.mid), q.x + 1 + r() * (q.w - 2) | 0, q.y + 3 + r() * Math.max(1, q.h - 5) | 0, 1)) n++;
}
function furnish(m, G) {
  const r = R(m.seed + 313), big = m.houses && Math.max(...m.houses.map(q => q.w));
  for (const q of m.houses || []) {
    if (q.own) continue; // уже обставлен (sites.js)
    const L = LOOK_KITS[G.look], sign = G.look === 'city' && r() < .5 && signOf(q); q.shop = !!sign; // магазин узнаётся по вывеске: внутри то, что на ней написано
    furnishRoom(m, q, G.rails && q.w === big ? 'station' : sign ? { 'ОБУВЬ': 'clothes', 'КНИГИ': 'books' }[sign[0]] || 'grocery' : L[r() * L.length | 0], r);
  }
  for (const q of m.shops || []) furnishRoom(m, q, ['grocery', 'clothes', 'clothes', 'books'][r() * 4 | 0], r);
}
