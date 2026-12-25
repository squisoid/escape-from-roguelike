// ---------- Дома с верхом ----------
// Снаружи дом целый: фасад, верхние этажи, крыша. Герой вошёл — верх тает. С улицы крыша прорезана только там, куда падает взгляд через двери и окна.
// Включается полями в профиле карты (GEN в world.js): floors — сколько этажей, от и до, у домов из каждого материала; look — вид построек:
// city — жилые дома, village — деревенские, plant — цеха, ware — склады из профлиста, barrack — казармы, station — вокзал и пристанционные дома.
// Картинка занимает место дома на карте и выходит за его северную стену всего на up пикселей, поэтому улицу позади почти не закрывает.
const FLOOR_H = 32;                                   // этаж, пикселей мира: 2,5 метра
const WIN_OF = { winb: 'brick', winw: 'wall', wind: 'wood' };       // клетка-окно: пройти нельзя, взгляд, свет и пули проходят
const isWin = b => !!WIN_OF[b], WIN_FOR = { brick: 'winb', wall: 'winw', wood: 'wind' };
for (const k in WIN_OF) BLK[k] = Object.assign({}, BLK[WIN_OF[k]]);
const H_SIDE = 10, H_TOP = 16;                        // поля картинки вокруг дома: козырьки боковых дверей, трубы и антенны

// колонки окон: через клетку, зеркально от краёв к середине
function winCols(w) { const C = []; for (let c = 1; c <= (w - 1) / 2; c += 2) { C.push(c); if (w - 1 - c !== c) C.push(w - 1 - c); } return C.sort((a, b) => a - b); }
// вызывается, когда карта готова; своя последовательность случайных чисел — сами карты от домов не меняются
function makeHouses(m, G) {
  if (!G.floors) return;
  const W = m.w, r = R(m.seed + 991), at = (x, y) => m.block[y * W + x], K = m.lockedRoom;
  const big = Math.max(...m.blds.map(b => b.w)); // самое длинное здание станции — вокзал
  m.houses = m.blds.filter(b => b !== m.wagon && !b.open).map((b, i) => {
    const mat = at(b.x, b.y), hall = G.look === 'station' && b.w === big, [lo, hi] = hall ? [2, 2] : G.floors[mat], fl = Math.min(lo + r() * (hi - lo + 1) | 0, b.h >> 1), q = { x: b.x, y: b.y, w: b.w, h: b.h, own: b.own, mat, fl, up: [0, 14, 20, 28][fl], n: m.seed % 9973 + i * 131, look: G.look, main: hall, doors: [], cut: 0 };
    // двери — просветы и запертые створки в стенах: сторона 0 север, 1 восток, 2 юг, 3 запад; a — первая клетка вдоль стены, n — длина
    for (const s of [0, 1, 2, 3]) for (let a = 1, L = s % 2 ? b.h : b.w; a < L; a++) {
      const p = k => s % 2 ? at(s === 1 ? b.x + b.w - 1 : b.x, b.y + k) : at(b.x + k, s ? b.y + b.h - 1 : b.y), hole = k => k < L - 1 && (!p(k) || p(k) === 'door');
      if (hole(a)) { let n = 1; while (hole(a + n)) n++; q.doors.push({ s, a, n }); a += n; }
    }
    if (b === K) return q; // в запертый дом не заглянуть: окна заколочены
    const win = (s, max, p) => { // настоящие окна: не у двери, снаружи свободно
      const C = s % 2 ? Array.from({ length: b.h - 4 }, (_, i) => i + 2) : winCols(b.w), ok = C.filter(a => !q.doors.some(d => d.s === s && a >= d.a - 1 && a <= d.a + d.n) && !(s === 2 && m.extracts.some(e => Math.abs(e.x / T - b.x - a - .5) < 2.5 && Math.abs(e.y / T - b.y - b.h) < 2))); let n = 0; // дверь служебного выхода стоит у стены
      while (n < max && ok.length && r() < p) { const a = ok.splice(r() * ok.length | 0, 1)[0], x = s % 2 ? (s === 1 ? b.x + b.w - 1 : b.x) : b.x + a, y = s % 2 ? b.y + a : s ? b.y + b.h - 1 : b.y; m.block[y * W + x] = WIN_FOR[mat]; n++; }
    };
    win(2, b.w > 14 ? 3 : b.w > 9 ? 2 : 1, .85); if (!b.own) win(0, 1, .7); win(1, 1, .45); win(3, 1, .45); // у своей обстановки северная стена занята
    return q;
  });
}
function houseAt(x, y) { const H = S.m.houses; if (H) for (const q of H) if (x > q.x * T && x < (q.x + q.w) * T && y > q.y * T && y < (q.y + q.h) * T) return q; return null; }
const inSight = (x, y) => { const p = S.player; return Math.hypot(x - p.x, y - p.y) < (S.fogEv ? 150 : 300) && (los(S.m, p.x, p.y - 4, x, y - 4) || los(S.m, p.x, p.y - 2, x, y - 2)); }; // вторая линия — та, по которой героя видит враг
// точка под крышей дома, в котором героя нет, и взгляд до неё не достаёт
function roofed(x, y) { const q = houseAt(x, y); return !!q && q !== houseAt(S.player.x, S.player.y) && !inSight(x, y); }

// ---------- Картинка дома ----------
// 2 точки на пиксель мира. Снизу фасад по этажам, над ним крыша
const SIGN_F = { 'П': 'F999999', 'Р': 'E99E888', 'О': '6999996', 'Д': '75555F9', 'У': '9997116', 'К': '9ACCAA9', 'Т': 'F666666', 'Ы': '999DBBD', 'Х': '9966699', 'Л': '7555559', 'Е': 'F88E88F', 'Б': 'F88E99E', 'В': 'E99E99E', 'Ь': '888E99E', 'Н': '999F999', 'И': '99BFD99', 'Г': 'F888888' }; // буквы 4x7, строка — шестнадцатеричная цифра
Object.assign(SIGN_F, { 'З': 'E11611E', 'А': '699F999', 'С': '6988896', 'Ц': '99999F1', 'М': '9FF9999', '1': '2622227', '2': '691248F', '3': 'E11711E', '4': '999F111', ' ': '0000000' });
const SHOP_SIGNS = [['ПРОДУКТЫ', '#2c5a3c'], ['ХЛЕБ', '#7a3a22'], ['ОБУВЬ', '#2a4766'], ['КНИГИ', '#5a2c3c']];
// пятна по точкам: соседние точки одного цвета кладутся одним прямоугольником, так в разы быстрее. col возвращает цвет или пусто
function specks(g, x0, x1, y0, y1, col) {
  for (let y = y0; y < y1; y++) for (let x = x0, a = x0, c = null; x <= x1; x++) { const n = x < x1 ? col(x, y) : null; if (n !== c) { if (c) P(g, c, a, y, x - a, 1); c = n; a = x; } }
}
function houseArt(q, lock) {
  const W = q.w * 32, H = (q.h * T + q.up) * 2, F = q.fl * FLOOR_H * 2, RH = H - F, c = cnv(W + H_SIDE * 4, H + H_TOP * 2), g = c.getContext('2d'), r = R(q.n), LN = HD_LINE, brick = q.mat === 'brick', wood = q.mat === 'wood', look = q.look; c.hd = 2;
  g.translate(H_SIDE * 2, H_TOP * 2);
  const box = (x, y, w, h, f) => { P(g, LN, x, y, w, h); P(g, f, x + 1, y + 1, w - 2, h - 2); };
  const tile = (k, col, sx, sy, x, y, w, h) => { // залить кусок текстурой; пока её нет — ровным цветом
    const t = WTEX[k]; if (!t) { P(g, col, x, y, w, h); return; }
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let j = y - sy; j < y + h; j += t.height) for (let i = x - sx; i < x + w; i += t.width) g.drawImage(t, i, j); g.restore();
  };
  // --- крыша
  const slate = look === 'village' || wood || look === 'ware' || look === 'barrack' || look === 'plant' || brick && q.fl === 1; // у одноэтажных кирпичных — двускатная, из шифера; у остальных плоская, под рубероидом
  if (slate) {
    const rust = r() < .5, dig = look === 'plant' || look === 'ware' || look === 'barrack', A = look === 'barrack' ? '#4c5b45' : look === 'plant' ? (rust ? '#6a5548' : '#5d6468') : look === 'ware' ? ['#4f6470', '#6e4a3a', '#69706f'][q.n % 3] : look === 'village' ? ['#6e4636', '#6c7072', '#4c6350', '#7c3f33'][q.n % 4] : rust ? '#6e4636' : '#6c7072', mid = RH * .42 | 0; P(g, LN, 0, 0, W, RH + 6);
    const im = g.createImageData(W - 1, RH + 3), D = im.data, C = hx(A); // шифер: точки пишутся сразу в картинку
    for (let y = 1; y < RH + 4; y++) { const back = y < mid, d = back ? .62 : 1.04 - (y - mid) / (RH - mid) * .2; for (let x = 1; x < W - 1; x += 2) { const k = x % 10, v = k < 2 ? .72 : k < 5 ? 1.12 : k < 7 ? 1 : .86; const f = v * d * (1 + (hash(x + q.n, y >> 1) % 9 - 4) / 90); for (let e = 0; e < 2 && x + e < W; e++) { const j = ((y - 1) * (W - 1) + x - 1 + e) * 4; for (let b = 0; b < 3; b++) D[j + b] = Math.round(C[b] * f); D[j + 3] = 255; } } }
    g.putImageData(im, H_SIDE * 2 + 1, H_TOP * 2 + 1);
    for (let y = mid + 18; y < RH; y += 22) { P(g, 'rgba(0,0,0,.38)', 1, y, W - 2, 1); P(g, 'rgba(255,255,255,.12)', 1, y + 1, W - 2, 1); }
    specks(g, 1, W - 1, 1, RH + 4, (x, y) => { const n = vnoise((x + q.n) / 17, y / 12); return n > .82 ? 'rgba(58,70,40,.5)' : n > .72 ? 'rgba(40,46,32,.28)' : null; }); // мох
    box(0, mid - 3, W, 7, sh(A, .9)); P(g, sh(A, 1.4), 1, mid - 2, W - 2, 2);
    for (let i = 0; i < 2; i++) { const x = 12 + r() * (W - 60) | 0, y = mid + 10 + r() * Math.max(1, RH - mid - 34) | 0; P(g, '#0b0c0e', x, y, 13, 9); P(g, '#3b2c1e', x, y + 3, 13, 2); P(g, sh(A, 1.3), x - 1, y + 9, 15, 1); } // выбитые листы
    P(g, 'rgba(0,0,0,.45)', 1, RH + 3, W - 2, 1);
    if (dig) roofTop(g, q, W, RH, mid, A, r, box); else {
    const cx = W * (.2 + r() * .55) | 0; box(cx, mid - 26, 20, 30, '#6d4034'); tile('brick_side', '#6d4034', cx, 8, cx + 1, mid - 25, 18, 28); P(g, 'rgba(0,0,0,.3)', cx + 13, mid - 25, 6, 28); box(cx - 2, mid - 30, 24, 7, '#8b8d8e'); P(g, '#101113', cx + 4, mid - 28, 12, 3); }
  } else {
    P(g, LN, 0, 0, W, RH); tile('g_asphalt', '#3c4044', q.n % 90, q.n % 70, 7, 7, W - 14, RH - 10); P(g, 'rgba(78,74,66,.30)', 7, 7, W - 14, RH - 10);
    for (let y = 30; y < RH - 8; y += 26) { P(g, 'rgba(0,0,0,.30)', 7, y, W - 14, 1); P(g, 'rgba(255,255,255,.07)', 7, y + 1, W - 14, 1); } // полосы рубероида
    for (let i = 0; i < 3; i++) { const x = 14 + r() * (W - 70) | 0, y = 14 + r() * Math.max(1, RH - 44) | 0, w = 18 + r() * 26 | 0; P(g, 'rgba(0,0,0,.34)', x, y, w, 15); P(g, 'rgba(255,255,255,.08)', x, y, w, 1); } // заплаты
    specks(g, 8, W - 8, 8, RH - 4, (x, y) => vnoise((x + q.n) / 24, y / 13 + 9) > .74 ? 'rgba(120,132,140,.20)' : null); // сырые пятна
    P(g, 'rgba(0,0,0,.42)', 7, 7, W - 14, 6); P(g, 'rgba(0,0,0,.42)', 7, 7, 6, RH - 12);
    // парапет
    const rim = (x, y, w, h) => { tile('wall_top', '#85877f', x % 90, y % 40, x, y, w, h); };
    rim(1, 1, W - 2, 6); rim(1, 1, 6, RH - 2); rim(W - 7, 1, 6, RH - 2); P(g, 'rgba(255,255,255,.2)', 1, 1, W - 2, 1); P(g, 'rgba(255,255,255,.14)', 1, 1, 1, RH); P(g, LN, 7, 7, W - 14, 1); P(g, LN, 7, 7, 1, RH - 8); P(g, LN, W - 8, 7, 1, RH - 8);
    // будка выхода на крышу, вентиляция, антенна
    const S0 = []; const spot = w => { for (let k = 0; k < 30; k++) { const x = 16 + r() * (W - 32 - w) | 0; if (S0.every(p => x + w + 6 < p[0] || x > p[0] + p[1] + 6)) { S0.push([x, w]); return x; } } return -1; };
    const yb = Math.min(RH - 8, 24 + (RH - 34) * .55) | 0;
    { const x = spot(40), y = yb - 34; if (x > 0) { P(g, 'rgba(0,0,0,.35)', x + 40, y + 12, 9, 25); box(x, y, 40, 14, '#777a7c'); P(g, 'rgba(255,255,255,.18)', x + 1, y + 1, 38, 1); box(x, y + 13, 40, 24, brick ? '#6d4034' : '#5d6163'); if (brick) tile('brick_side', '#6d4034', 0, 6, x + 1, y + 14, 38, 22); P(g, 'rgba(0,0,0,.25)', x + 1, y + 14, 38, 3); box(x + 12, y + 17, 15, 20, '#46525a'); P(g, '#6b7880', x + 13, y + 18, 13, 1); P(g, '#b9bdbd', x + 23, y + 27, 2, 2); } }
    for (let i = 0, n = 1 + (W > 280); i < n; i++) { const x = spot(18), y = yb - 12 - r() * 10 | 0; if (x > 0) { P(g, 'rgba(0,0,0,.35)', x + 18, y + 6, 6, 14); box(x, y, 18, 8, '#8a8d8d'); box(x + 1, y + 7, 16, 13, '#6a6e70'); for (let k = 0; k < 4; k++) P(g, '#191b1d', x + 4 + k * 3, y + 10, 1, 7); } }
    if (r() < .75) { const x = spot(12), y = yb - 4, h = Math.min(y + 22, 46); if (x > 0) { P(g, LN, x + 5, y - h, 3, h); P(g, '#8b9194', x + 6, y - h, 1, h); for (const k of [2, 8, 14]) { P(g, LN, x - 3 + k / 3, y - h + k, 19 - k, 3); P(g, '#a4aaac', x - 3 + k / 3, y - h + k, 19 - k, 1); } } }
  }
  // --- фасад
  const y0 = RH, open = cl => q.doors.some(d => d.s === 2 && cl >= d.a && cl < d.a + d.n), row = q.y + q.h - 1, real = cl => isWin(S.m.block[row * S.m.w + q.x + cl]), cols = winCols(q.w);
  P(g, LN, 0, y0, W, F);
  if (brick) tile('brick_side', '#6d4034', q.n % 40, 6, 1, y0 + 1, W - 2, F - 2); else if (wood) woodWall(g, q, W, y0, F, tile); else if (look === 'ware') siding(g, q, W, y0, F); else tile('wall_side', '#54585b', 0, 0, 1, y0 + 1, W - 2, F - 2);
  if (brick) P(g, 'rgba(20,14,12,.16)', 1, y0, W - 2, F);
  for (let k = 1; k < q.fl; k++) { if (look === 'ware') break; const y = y0 + k * 64 - 2; if (brick) { P(g, 'rgba(0,0,0,.35)', 1, y + 5, W - 2, 2); P(g, '#7d6a5e', 1, y, W - 2, 5); P(g, '#a08c7c', 1, y, W - 2, 1); } else { P(g, 'rgba(0,0,0,.55)', 1, y, W - 2, 2); P(g, 'rgba(255,255,255,.1)', 1, y + 2, W - 2, 1); } }
  if (look === 'barrack') plaster(g, q, W, y0, F);
  if (!brick && !wood && look !== 'ware' && look !== 'barrack') for (let x = 64; x < W - 20; x += 64) { P(g, 'rgba(0,0,0,.5)', x - 1, y0 + 1, 2, F - 2); P(g, 'rgba(255,255,255,.09)', x + 1, y0 + 1, 1, F - 2); }
  for (let x = 1; x < W - 1; x++) { const L = vnoise((x + q.n) / 7, 3) * 46 | 0; if (L > 22) P(g, 'rgba(8,10,12,.16)', x, y0 + 6, 1, L); } // подтёки из-под крыши
  { const h = 14, y = H - h; tile('wall_side', '#54585b', 11, 40, 1, y, W - 2, h - 1); P(g, 'rgba(0,0,0,.28)', 1, y, W - 2, h - 1); P(g, 'rgba(255,255,255,.2)', 1, y, W - 2, 1); } // цоколь
  // окно: x, y — левый верхний угол проёма 24×34. kind: glass — стекло, broken — разбито, board — заколочено, open — настоящее, без стекла
  const window_ = (x, y, kind) => {
    box(x - 3, y - 3, 30, 40, brick ? '#8d857a' : '#7a7f80'); P(g, 'rgba(255,255,255,.22)', x - 2, y - 2, 28, 1); P(g, LN, x, y, 24, 34); P(g, '#0a0c0f', x + 1, y + 1, 22, 32);
    if (kind === 'glass') { P(g, '#22313a', x + 1, y + 1, 22, 32); P(g, '#2d404b', x + 1, y + 1, 22, 13); for (let i = 0; i < 12; i++) P(g, 'rgba(170,196,206,.28)', x + 3 + i, y + 15 - i, 3, 1); if (hash(x, y) % 3 === 0) { P(g, '#7d705c', x + 1, y + 1, 6, 32); P(g, '#5f5546', x + 5, y + 1, 1, 32); P(g, '#7d705c', x + 17, y + 1, 6, 32); P(g, '#5f5546', x + 18, y + 1, 1, 32); } } // занавески
    if (kind !== 'board' && kind !== 'open') { P(g, '#a5a294', x + 1, y + 1, 22, 2); P(g, '#a5a294', x + 1, y + 1, 2, 32); P(g, '#8b887b', x + 21, y + 1, 2, 32); P(g, '#a5a294', x + 11, y + 1, 2, 32); P(g, '#a5a294', x + 1, y + 11, 22, 2); }
    if (kind === 'broken') { for (const [a, b, w, h] of [[3, 13, 3, 6], [3, 26, 7, 6], [15, 28, 6, 4], [19, 13, 2, 9]]) { P(g, '#3b525d', x + a, y + b, w, h); P(g, 'rgba(190,212,220,.5)', x + a, y + b, w, 1); } }
    if (kind === 'open') { P(g, '#15191d', x + 1, y + 18, 22, 15); for (const [a, b, w, h] of [[1, 27, 3, 6], [4, 30, 4, 3], [20, 24, 3, 9], [1, 1, 3, 5], [18, 1, 5, 3]]) { P(g, '#5d7a86', x + a, y + b, w, h); P(g, 'rgba(214,232,238,.7)', x + a, y + b, w, 1); } }
    if (kind === 'board') for (let k = 0; k < 4; k++) { const Y = y + 1 + k * 8, d = hash(x + k, y) % 3 - 1; for (let i = 0; i < 28; i++) { const yy = Y + (i * d >> 4); P(g, LN, x - 2 + i, yy - 1, 1, 8); P(g, ['#7a5f42', '#6b5239', '#84694a'][hash(k, x) % 3], x - 2 + i, yy, 1, 6); P(g, 'rgba(255,225,180,.2)', x - 2 + i, yy, 1, 1); } P(g, '#1c1510', x + 1, Y + 2, 1, 1); P(g, '#1c1510', x + 22, Y + 2, 1, 1); }
    if (look === 'village' || wood) carved(g, x, y, q.n);
    box(x - 5, y + 35, 34, 5, brick ? '#9a958a' : '#8a8f90'); P(g, 'rgba(255,255,255,.3)', x - 4, y + 36, 32, 1); P(g, 'rgba(0,0,0,.3)', x - 4, y + 40, 32, 2);
  };
  const balc = look === 'city' && q.fl > 1 && r() < .6 ? cols.filter((_, i) => i % 2 === (q.n & 1)) : [];
  if (look === 'plant') for (const cl of cols) if (cl + 1 < q.w - 1) bandWindow(g, cl * 32 - 6, y0 + 16, 44, (q.fl - 1) * 64 - 26, r, box);
  for (let k = 0; k < q.fl; k++) for (const cl of cols) {
    const x = cl * 32 + 4, y = y0 + k * 64 + 10, low = k === q.fl - 1, t = r();
    if (low) { if (!open(cl)) window_(x, y, real(cl) ? 'open' : 'board'); continue; }
    if (look === 'plant') continue; if (look === 'ware') { slit(g, x, y + 2, r, box); continue; }
    window_(x, y, t < .5 ? 'glass' : t < .85 ? 'broken' : 'board');
    if (balc.includes(cl)) { // балкон
      const X = x - 8, Y = y + 20, col = ['#4f6068', '#5c6a4c', '#75583f'][hash(cl, k + q.n) % 3]; P(g, 'rgba(0,0,0,.4)', X + 3, Y + 26, 40, 8); box(X, Y, 40, 22, col); P(g, 'rgba(255,255,255,.25)', X + 1, Y + 1, 38, 2); for (let i = 4; i < 38; i += 5) { P(g, 'rgba(0,0,0,.3)', X + i, Y + 3, 1, 18); P(g, 'rgba(255,255,255,.09)', X + i + 1, Y + 3, 1, 18); } box(X - 1, Y + 21, 42, 6, '#8d9090');
      if (hash(k, cl + q.n) % 2) { P(g, '#b3aa92', X + 6, Y - 9, 9, 12); P(g, '#8a836f', X + 13, Y - 9, 2, 12); P(g, '#6a7f8c', X + 19, Y - 8, 12, 9); P(g, '#526572', X + 28, Y - 8, 3, 9); P(g, '#c9c5b6', X + 2, Y - 10, 36, 1); } // бельё
    }
  }
  // двери фасада: открытый проём или запертая створка, над ними козырёк
  for (const d of q.doors) if (d.s === 2) {
    const x = d.a * 32, w = d.n * 32, h = 52, y = H - h; box(x - 3, y - 4, w + 6, h + 4, '#83868a'); P(g, 'rgba(255,255,255,.2)', x - 2, y - 3, w + 4, 1); P(g, LN, x, y, w, h);
    if (lock) { for (const i of [0, 1]) { const X = x + i * (w / 2); box(X, y, w / 2, h, '#4b545a'); P(g, '#69757c', X + 1, y + 1, w / 2 - 2, 1); P(g, '#5b666c', X + 4, y + 6, w / 2 - 8, 16); P(g, '#3f474c', X + 4, y + 26, w / 2 - 8, 20); } P(g, '#c9a94a', x + w / 2 - 5, y + 26, 10, 9); P(g, '#5e4c18', x + w / 2 - 1, y + 29, 2, 4); P(g, '#aeb2b3', x + w / 2 - 4, y + 21, 8, 2); for (let i = 1; i < w - 1; i++) for (let j = 0; j < 5; j++) P(g, (i + j) >> 2 & 1 ? '#c99a2c' : '#1c1c1c', x + i, H - 7 + j, 1, 1); }
    else { const s = g.createLinearGradient(0, y, 0, H); s.addColorStop(0, '#050607'); s.addColorStop(.6, '#0d1013'); s.addColorStop(1, '#2a2f34'); g.fillStyle = s; g.fillRect(x + 1, y + 1, w - 2, h - 1); }
    box(x - 9, y - 12, w + 18, 9, '#74787a'); P(g, '#a3a8a9', x - 8, y - 11, w + 16, 2); P(g, 'rgba(0,0,0,.45)', x - 6, y - 3, w + 12, 4);
    const S0 = signOf(q); if (S0 && !lock && !q.sign && (look !== 'city' || q.shop)) { // вывеска
      const [t, col] = S0, tw = t.length * 10 + 8, X = clamp(x + w / 2 - tw / 2, 4, W - tw - 4) | 0, Y = y - 32; q.sign = 1; box(X, Y, tw, 21, col); P(g, 'rgba(255,255,255,.25)', X + 2, Y + 2, tw - 4, 1);
      [...t].forEach((ch, i) => [...SIGN_F[ch]].forEach((hxd, j) => { for (let b = 0; b < 4; b++) if (parseInt(hxd, 16) >> (3 - b) & 1) P(g, hash(i * 9 + b, j) % 11 ? '#e4e0cf' : '#8f8c7e', X + 5 + i * 10 + b * 2, Y + 4 + j * 2, 2, 2); }));
    }
  }
  // карниз, водосток, края
  if (!slate) { tile('wall_top', '#85877f', 20, 10, 1, y0 - 6, W - 2, 8); P(g, LN, 0, y0 - 7, W, 1); P(g, 'rgba(255,255,255,.25)', 1, y0 - 6, W - 2, 1); P(g, LN, 0, y0 + 2, W, 1); P(g, 'rgba(0,0,0,.35)', 1, y0 + 3, W - 2, 4); } else P(g, 'rgba(0,0,0,.4)', 1, y0 + 6, W - 2, 6);
  if (look === 'barrack' || look === 'station' && q.main) emblem(g, q, W, y0, F, box);
  if (look !== 'village' && !wood && look !== 'ware') { const x = r() < .5 ? 6 : W - 13; box(x, y0 + 4, 7, F - 8, '#6c7274'); P(g, '#969c9d', x + 1, y0 + 5, 2, F - 10); for (let y = y0 + 20; y < H - 10; y += 40) P(g, LN, x - 1, y, 9, 2); }
  P(g, 'rgba(255,255,255,.12)', 1, y0 + 3, 1, F - 4); P(g, 'rgba(0,0,0,.28)', W - 4, y0 + 3, 3, F - 4); P(g, LN, 0, 0, 1, H); P(g, LN, W - 1, 0, 1, H); P(g, LN, 0, H - 1, W, 1);
  // двери в боковых стенах с улицы не видны: над ними торчит козырёк
  for (const d of q.doors) if (d.s % 2) {
    const y = (d.a * T + q.up - 12) * 2, h = d.n * 32, x = d.s === 1 ? W - 1 : -15; box(x, y, 16, h, '#74787a'); P(g, 'rgba(255,255,255,.22)', x + 1, y + 1, 14, 1); box(x, y + h - 1, 16, 7, '#54585a');
    if (lock) for (let i = 1; i < 15; i++) for (let j = 0; j < 5; j++) P(g, (i + j) >> 2 & 1 ? '#c99a2c' : '#1c1c1c', x + i, y + h + j, 1, 1);
  }
  return c;
}

// ---------- Детали по виду построек ----------
const SIGNS_OF = { plant: q => ['ЦЕХ ' + (1 + q.n % 4), '#3c4a54'], ware: q => ['СКЛАД ' + (1 + q.n % 4), '#2f4152'], barrack: q => q.w > 12 && ['КАЗАРМА', '#6a2a24'], station: q => q.main && ['ВОКЗАЛ', '#24435e'], city: q => SHOP_SIGNS[q.n % SHOP_SIGNS.length] };
function signOf(q) { const f = SIGNS_OF[q.look], s = f && f(q); return s && s[0].length * 10 + 16 < q.w * 32 ? s : null; }
// верх промышленной крыши: у цеха световой фонарь по коньку, у казармы скаты с торцов, у склада вентиляторы
function roofTop(g, q, W, RH, mid, A, r, box) {
  if (q.look === 'barrack') {
    const k = Math.min(W * .22, 60) | 0;
    for (const [sx, e] of [[1, 1], [W - 2, -1]]) for (let i = 0; i < k; i++) { const u = i / k, a = mid * u | 0, b = RH + 3 - (RH + 3 - mid) * u | 0; P(g, e > 0 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.28)', sx + e * i, a, 1, b - a); P(g, sh(A, 1.35), sx + e * i, a, 1, 2); P(g, sh(A, 1.35), sx + e * i, b - 2, 1, 2); }
    for (const x of [W * .36 | 0, W * .62 | 0]) { P(g, 'rgba(0,0,0,.35)', x + 14, mid - 4, 5, 16); box(x, mid - 16, 14, 26, '#8a8d8d'); box(x - 2, mid - 20, 18, 6, '#6a6e70'); }
  } else if (q.look === 'plant') {
    const x = 26, w = W - 52, h = Math.min(30, RH - mid + 4), y = mid - 14; P(g, 'rgba(0,0,0,.4)', x + 4, y + h, w, 5); box(x, y, w, h, sh(A, .8)); P(g, sh(A, 1.4), x + 1, y + 1, w - 2, 3);
    for (let i = x + 5; i < x + w - 16; i += 18) { box(i, y + 8, 15, h - 11, ['#31464f', '#2a3c45', '#0d1114'][hash(i, q.n) % 5 % 3]); P(g, 'rgba(190,215,220,.3)', i + 2, y + 10, 5, 1); }
  } else for (let i = 0; i < 1 + W / 200 | 0; i++) { const x = 24 + (W - 70) * (i + .3 + r() * .4) / (1 + W / 200 | 0) | 0, y = mid - 12; P(g, 'rgba(0,0,0,.35)', x + 20, y + 6, 6, 14); box(x, y, 20, 20, '#7b8082'); P(g, '#1a1c1e', x + 4, y + 7, 12, 9); for (let k = 0; k < 3; k++) P(g, '#8d9294', x + 4, y + 8 + k * 3, 12, 1); }
}
// бревенчатая стена с торцами брёвен по углам
function woodWall(g, q, W, y0, F, tile) {
  tile('wood_side', '#5a432c', q.n % 50, 0, 1, y0 + 1, W - 2, F - 2); const paint = [null, 'rgba(58,92,84,.42)', 'rgba(120,84,40,.35)', 'rgba(66,86,112,.42)'][q.n % 4]; if (paint) P(g, paint, 1, y0 + 1, W - 2, F - 2);
  for (const x of [1, W - 13]) for (let y = y0 + 8; y < y0 + F - 14; y += 8) { P(g, HD_LINE, x, y, 12, 8); P(g, '#6e5236', x + 1, y + 1, 10, 6); P(g, '#8d6c48', x + 2, y + 1, 8, 2); P(g, '#3f2d1c', x + 5, y + 4, 2, 2); }
}
// профлист склада: вертикальные рёбра, ржавчина понизу
function siding(g, q, W, y0, F) {
  const A = ['#47606e', '#7a4636', '#5a6a58'][(q.n >> 2) % 3];
  for (let x = 1; x < W - 1; x++) { const k = x % 8; P(g, sh(A, k === 0 ? .6 : k < 3 ? 1.15 : k < 6 ? 1 : .84), x, y0 + 1, 1, F - 2); }
  for (let y = 40; y < F - 10; y += 44) { P(g, 'rgba(0,0,0,.4)', 1, y0 + y, W - 2, 1); P(g, 'rgba(255,255,255,.12)', 1, y0 + y + 1, W - 2, 1); }
  specks(g, 1, W - 1, y0 + 1, y0 + F - 1, (x, Y) => { const y = Y - y0 - 1; return vnoise((x + q.n) / 9, y / 15 + 3) + y / F * .14 > .84 ? 'rgba(110,62,36,.55)' : null; });
}
// штукатурка казармы: охра, облупилась до бетона
function plaster(g, q, W, y0, F) {
  specks(g, 1, W - 1, y0 + 1, y0 + F - 14, (x, Y) => { const y = Y - y0, n = vnoise((x + q.n) / 15, y / 12 + 7); return n >= .7 ? null : n > .67 ? 'rgba(70,58,34,.8)' : (hash(x, y) & 7) ? 'rgba(142,122,78,.78)' : 'rgba(128,110,72,.8)'; });
}
// лента цехового остекления: переплёт, часть стёкол выбита
function bandWindow(g, x, y, w, h, r, box) {
  box(x - 2, y - 2, w + 4, h + 4, '#7a7f80'); P(g, HD_LINE, x, y, w, h);
  for (let j = 0; j + 9 < h; j += 11) for (let i = 0; i + 9 < w; i += 11) { const t = r(); P(g, t < .3 ? '#090b0d' : t < .65 ? '#2b3f48' : t < .92 ? '#354a52' : '#6b5239', x + i + 1, y + j + 1, 9, 9); if (t >= .3 && t < .92) { P(g, 'rgba(190,215,220,.3)', x + i + 2, y + j + 2, 4, 1); P(g, 'rgba(190,215,220,.18)', x + i + 2, y + j + 3, 1, 3); } }
  P(g, 'rgba(0,0,0,.35)', x - 2, y + h + 2, w + 4, 2);
}
// узкое окно под крышей склада
function slit(g, x, y, r, box) { box(x - 3, y, 30, 14, '#7a7f80'); P(g, '#0a0c0f', x - 1, y + 2, 26, 10); if (r() < .6) { P(g, '#2b3f48', x - 1, y + 2, 26, 10); P(g, 'rgba(190,215,220,.3)', x + 1, y + 3, 9, 1); } for (const i of [7, 16]) P(g, '#565b5d', x + i, y + 2, 1, 10); }
// наличники деревенского окна
function carved(g, x, y, n) {
  const C = ['#c9ccc2', '#7fa3b4', '#c9ccc2', '#8fae92'][n % 4], D = sh(C, .66); 
  for (const i of [-6, 24]) { P(g, HD_LINE, x + i - 1, y - 4, 8, 42); P(g, C, x + i, y - 3, 6, 40); P(g, D, x + i + 4, y - 3, 2, 40); for (const k of [6, 20]) P(g, D, x + i + 1, y + k, 3, 3); }
  P(g, HD_LINE, x - 9, y - 9, 42, 8); P(g, C, x - 8, y - 8, 40, 6); P(g, D, x - 8, y - 4, 40, 2); P(g, HD_LINE, x + 2, y - 13, 20, 5); P(g, C, x + 3, y - 12, 18, 4); P(g, D, x + 10, y - 11, 4, 4);
}
// звезда на казарме, часы на вокзале — над входом или посередине фасада
function emblem(g, q, W, y0, F, box) {
  const d = q.doors.find(d => d.s === 2), x = Math.round(q.look === 'station' || !d ? W / 2 : clamp(d.a * 32 + d.n * 16, 20, W - 20)), y = y0 + 1;
  if (q.look === 'station') { box(x - 15, y - 20, 30, 30, '#8d857a'); g.fillStyle = HD_LINE; g.beginPath(); g.arc(x, y - 5, 12, 0, 7); g.fill(); g.fillStyle = '#d9d6c8'; g.beginPath(); g.arc(x, y - 5, 10.5, 0, 7); g.fill(); for (let i = 0; i < 12; i++) P(g, '#22252a', Math.round(x + Math.cos(i / 6 * Math.PI) * 8.5 - .5), Math.round(y - 5 + Math.sin(i / 6 * Math.PI) * 8.5 - .5), 1, 1); P(g, '#22252a', x - 1, y - 11, 2, 7); P(g, '#22252a', x - 1, y - 6, 6, 2); return; }
  for (const [R, c] of [[12, HD_LINE], [10, '#a5342a']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? R * .42 : R; g.lineTo(x + Math.cos(a) * k, y - 2 + Math.sin(a) * k); } g.fill(); }
}

// ---------- Земля у домов ----------
// крыльцо у каждой двери показывает вход и там, где саму дверь закрывает крыша; у запертой — жёлтая полоса
function housePorch(g, m) {
  for (const q of m.houses) for (const d of q.doors) {
    const lock = m.block[(d.s % 2 ? q.y + d.a : d.s ? q.y + q.h - 1 : q.y) * m.w + (d.s % 2 ? (d.s === 1 ? q.x + q.w - 1 : q.x) : q.x + d.a)] === 'door', n = d.n * T, L = d.s ? 12 : q.up + 12;
    const [x, y, w, h] = d.s === 0 ? [(q.x + d.a) * T - 2, q.y * T - L, n + 4, L] : d.s === 2 ? [(q.x + d.a) * T - 2, (q.y + q.h) * T, n + 4, L] : [d.s === 1 ? (q.x + q.w) * T : q.x * T - L - 4, (q.y + d.a) * T - 2, L + 4, n + 4];
    P(g, 'rgba(0,0,0,.35)', x + 1, y + 1, w + 1, h + 1); P(g, HD_LINE, x, y, w, h);
    if (WTEX.wall_top) g.drawImage(WTEX.wall_top, q.n % 90, 8, w * 2 - 2, h * 2 - 2, x + .5, y + .5, w - 1, h - 1); else P(g, '#7b7e78', x + .5, y + .5, w - 1, h - 1);
    P(g, 'rgba(20,24,28,.28)', x + .5, y + .5, w - 1, h - 1); P(g, 'rgba(255,255,255,.2)', x + .5, y + .5, w - 1, .5);
    if (lock) { const v = d.s % 2, X = d.s === 3 ? x + 1 : d.s === 1 ? x + w - 4 : x + 1, Y = d.s === 2 ? y + h - 4 : y + 1; for (let i = 0; i < (v ? h : w) - 2; i++) for (let j = 0; j < 3; j++) P(g, (i + j) >> 1 & 1 ? '#a8842c' : '#1c1c1c', v ? X + j : X + i, v ? Y + i : Y + j, 1, 1); }
  }
}
// тень высокого дома: только снаружи, внутри остаются тени низких стен
function houseShade(g, m) {
  g.save(); g.beginPath(); g.rect(0, 0, m.w * T, m.h * T); for (const q of m.houses) g.rect(q.x * T, q.y * T, q.w * T, q.h * T); g.clip('evenodd');
  for (const f of [1, .9, .8]) { g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); for (const q of m.houses) { const x = q.x * T, y = q.y * T, X = x + q.w * T, Y = y + q.h * T, l = (6 + q.fl * 8) * f, e = l * .6; g.moveTo(X, y); g.lineTo(X + l, y + e); g.lineTo(X + l, Y + e); g.lineTo(x + l, Y + e); g.lineTo(x, Y); g.lineTo(X, Y); } g.fill(); }
  g.restore();
}

// ---------- Кадр ----------
const hcv = cnv(16, 16);
const houseView = (q, sx, sy) => (q.x + q.w) * T + H_SIDE > sx && q.x * T - H_SIDE < sx + VW && (q.y + q.h) * T > sy && q.y * T - q.up - H_TOP < sy + VH;
// что видно внутри с места героя: веер лучей по углу, под которым виден дом. Луч, вошедший в дверь или окно, доходит до дальней стены и немного её освещает
function houseCone(g, q, R) {
  const p = S.player, ox = p.x, oy = p.y - 4, x0 = q.x * T, y0 = q.y * T, x1 = x0 + q.w * T, y1 = y0 + q.h * T, mid = Math.atan2((y0 + y1) / 2 - oy, (x0 + x1) / 2 - ox); let lo = 0, hi = 0;
  if (Math.hypot(clamp(ox, x0, x1) - ox, clamp(oy, y0, y1) - oy) > R) return false;
  for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) { let a = Math.atan2(y - oy, x - ox) - mid; if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; lo = Math.min(lo, a); hi = Math.max(hi, a); }
  const n = Math.max(24, Math.ceil((hi - lo) / .014)); let any = false; g.beginPath(); g.moveTo(ox, oy);
  for (let i = 0; i <= n; i++) {
    const a = mid + lo + (hi - lo) * i / n, c = Math.cos(a) || 1e-9, s = Math.sin(a) || 1e-9, far = k => { // вход луча в дом (k = 0) или в комнату за стеной (k = T) и выход из неё
      const ax = (x0 + k - ox) / c, bx = (x1 - k - ox) / c, ay = (y0 + k - oy) / s, by = (y1 - k - oy) / s; return [Math.max(Math.min(ax, bx), Math.min(ay, by), 0), Math.min(Math.max(ax, bx), Math.max(ay, by))]; };
    const [t] = far(0), [i0, i1] = far(T); let d = rayDist(ox, oy, c, s, R);
    if (i1 > i0 && d > i0 + 1) { any = true; d = Math.min(R, d + 13); } else d = Math.min(d, t);
    g.lineTo(ox + c * d, oy + s * d);
  }
  g.closePath(); return any;
}
const houseLocked = (q, m) => q.doors.some(d => m.block[(d.s % 2 ? q.y + d.a : d.s ? q.y + q.h - 1 : q.y) * m.w + (d.s % 2 ? (d.s === 1 ? q.x + q.w - 1 : q.x) : q.x + d.a)] === 'door');
// готовая картинка дома; заново — только если догрузились текстуры
function houseImg(q, m, lock) {
  const key = +lock + 2 * !!WTEX.brick_side + 4 * !!WTEX.wall_side + 8 * !!WTEX.wall_top + 16 * !!WTEX.g_asphalt + 32 * !!WTEX.wood_side, A = q.arts || (q.arts = {});
  if (!A[key]) { q.sign = 0; A[key] = houseArt(q, lock); } return A[key];
}
// все дома рисуются при входе в рейд, у запертого — и открытый вид: в бою рывков нет
function readyHouses(m) { for (const q of m.houses) { hdSprite(houseImg(q, m, false), DN); if (houseLocked(q, m)) hdSprite(houseImg(q, m, true), DN); } }
function drawHouse(q, sx, sy, hid) {
  const m = S.m, img = hdSprite(houseImg(q, m, houseLocked(q, m)), DN), bx = q.x * T - H_SIDE, by = q.y * T - q.up - H_TOP, bw = img.width / DN, bh = img.height / DN, R = S.fogEv ? 150 : 300, p = S.player, x0 = q.x * T, y0 = q.y * T, w = q.w * T, h = q.h * T;
  if (hcv.width < img.width || hcv.height < img.height) { hcv.width = Math.max(hcv.width, img.width); hcv.height = Math.max(hcv.height, img.height); }
  const g = hcv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, img.width, img.height); g.drawImage(img, 0, 0);
  g.setTransform(DN, 0, 0, DN, -bx * DN, -by * DN); // дальше — в координатах карты
  ctx = g; for (let i = 0; i < q.w; i++) drawBlockHoles(q.x + i, q.y + q.h - 1, x0 + i * T, y0 + h - 16 - BLK[q.mat].h); ctx = ctx0; // дырки от пуль на нижней части фасада
  g.globalCompositeOperation = 'destination-out';
  const hole = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(rx, ry); const f = g.createRadialGradient(0, 0, .55, 0, 0, 1); f.addColorStop(0, `rgba(0,0,0,${a})`); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore(); };
  if (!p.dead) {
    // нижний этаж фасада не режется: комната видна выше окон, а под дверью — до порога
    g.save(); g.beginPath(); g.rect(x0, y0 - 14, w, h - 14); for (const d of q.doors) if (d.s === 2) g.rect(x0 + d.a * T, y0 + h - 28, d.n * T, 28); g.clip();
    if (houseCone(g, q, R)) { const f = g.createRadialGradient(p.x, p.y - 4, R * .8, p.x, p.y - 4, R); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; for (const l of [1.5, 3.5]) { g.lineWidth = l; g.stroke(); } }
    g.restore(); g.save(); g.beginPath(); g.rect(x0, y0 - 14, w, h + 14); g.clip();
    // кого видно внутри, того видно целиком
    for (const c of hid) if (c.y > y0 && c.y < y0 + h && c.x > x0 && c.x < x0 + w) c.items ? hole(c.x, c.y - 8, 15, 15, 1) : hole(c.x, c.y - 10, 15, 17, 1);
    g.restore();
  }
  // козырёк боковой двери не закрывает того, кто под ним стоит
  g.save(); g.beginPath(); g.rect(bx, by, H_SIDE, bh); g.rect(x0 + w, by, H_SIDE, bh); g.clip();
  for (const c of hid) if (c.y > y0 && c.y < y0 + h && (c.x <= x0 && c.x > x0 - 18 || c.x >= x0 + w && c.x < x0 + w + 18)) hole(c.x, c.y - 10, 18, 20, .85);
  g.restore();
  // за домом: люди, лут, выходы и цели заданий просвечивают
  g.save(); g.beginPath(); g.rect(bx, by, bw, q.up + H_TOP + 3); g.clip();
  const back = o => o.y <= y0 + 2 && o.y > by && o.x > bx - 8 && o.x < bx + bw + 8;
  for (const c of hid) if (back(c)) hole(c.x, c.y - 9, 17, 19, .85);
  for (const e of m.extracts) if (back(e)) hole(e.x, e.y - 14, 36, 34, .8);
  for (const o of m.objs) if (o.interact && back(o)) hole(o.x, o.y - 10, 20, 22, .85);
  g.restore();
  ctx.globalAlpha = 1 - q.cut; ctx.drawImage(hcv, 0, 0, img.width, img.height, bx - sx, by - sy, bw, bh); ctx.globalAlpha = 1;
}
function houseTops(L, hid, sx, sy, dt) {
  const p = S.player, H = houseAt(p.x, p.y);
  for (const q of S.m.houses) { q.cut = clamp(q.cut + (q === H ? 5 : -5) * dt, 0, 1); if (q.cut < 1 && houseView(q, sx, sy)) L.push([(q.y + q.h) * T + .5, () => drawHouse(q, sx, sy, hid)]); }
}
// крыши и фасады не уходят в туман войны: под ними и так ничего лишнего не видно (g — слой тумана, fill — круг обзора)
function houseFog(g, sx, sy, fill) {
  g.fillStyle = fill; for (const q of S.m.houses) if (q.cut < 1 && houseView(q, sx, sy)) { g.globalAlpha = 1 - q.cut; g.fillRect(q.x * T - sx, q.y * T - q.up - sy, q.w * T, q.h * T + q.up); } g.globalAlpha = 1;
}
// свет на фасадах: фонарь героя и уличные лампы достают до верхних этажей
function houseLight(g, sx, sy, beam, LEN, half) {
  const p = S.player, px = p.x - sx, py = p.y - 8 - sy;
  for (const q of S.m.houses) {
    if (q.cut >= 1 || !houseView(q, sx, sy)) continue; const x0 = q.x * T, x1 = x0 + q.w * T, y1 = (q.y + q.h) * T, F = q.fl * FLOOR_H;
    g.save(); g.beginPath(); g.rect(x0 - sx, y1 - F - sy, x1 - x0, F); g.clip(); g.globalAlpha = 1 - q.cut;
    for (const l of S.lights) if ((l.gy ?? l.y) >= y1 && l.x > x0 - l.r && l.x < x1 + l.r && l.y - l.r < y1) { const f = g.createRadialGradient(l.x - sx, l.y - sy, 0, l.x - sx, l.y - sy, l.r); f.addColorStop(0, 'rgba(0,0,0,.8)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(l.x - sx - l.r, l.y - sy - l.r, l.r * 2, l.r * 2); }
    if (beam && p.y > y1) { g.fillStyle = beam; g.beginPath(); g.moveTo(px, py);
      for (let i = 0; i <= 40; i++) { const a = p.aim - half + 2 * half * i / 40, c = Math.cos(a), s = Math.sin(a); let d = rayDist(p.x, p.y, c, s, LEN); const X = p.x + c * (d + 1), Y = p.y + s * (d + 1); if (Y > y1 - T && Y < y1 && X > x0 && X < x1) d = LEN; g.lineTo(px + c * d, py + s * d); } // луч упёрся в эту стену — идёт вверх по фасаду
      g.closePath(); g.fill(); }
    g.restore();
  }
}
