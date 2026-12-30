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
// картинки деталей — img/world/h_*, поверхности — t_* (листы из Gemini, tools/cut_code_art.py). Не загрузилась — деталь пропускается
const housePut = (g, k, x, y, w, h) => { const i = OBJ[k]; if (i) g.drawImage(i, Math.round(x), Math.round(y), w || i.width, h || i.height); };
// картинка другой ширины: края шириной e остаются как есть, тянется середина. rows — сколько верхних строк взять
function houseWide(g, k, x, y, w, e, rows) { const i = OBJ[k]; if (!i) return; const h = rows || i.height, m = i.width - 2 * e; g.drawImage(i, 0, 0, e, h, x, y, e, h); g.drawImage(i, e, 0, m, h, x + e, y, w - 2 * e, h); g.drawImage(i, i.width - e, 0, e, h, x + w - e, y, e, h); }
// фонарь цеха: края и повторяющаяся середина из двух секций
function skylight(g, x, y, w) {
  const i = OBJ.h_sky, e = 43, m = i && i.width - 2 * e; if (!i) return 0; const n = Math.max(0, (w - 2 * e) / m | 0), W = 2 * e + n * m; x += (w - W) >> 1;
  P(g, 'rgba(0,0,0,.35)', x + 5, y + i.height, W - 6, 6); g.drawImage(i, 0, 0, e, i.height, x, y, e, i.height); for (let k = 0; k < n; k++) g.drawImage(i, e, 0, m, i.height, x + e + k * m, y, m, i.height); g.drawImage(i, i.width - e, 0, e, i.height, x + W - e, y, e, i.height);
}
const _tint = {};
function tinted(k, col) { // поверхность, перекрашенная в цвет col
  const t = WTEX[k]; if (!t || !col) return t; const key = k + col; if (_tint[key]) return _tint[key];
  const c = cnv(t.width, t.height), g = c.getContext('2d'); g.drawImage(t, 0, 0); g.globalCompositeOperation = 'multiply'; P(g, col, 0, 0, c.width, c.height); return _tint[key] = c;
}
function houseTile(g, k, col, sx, sy, x, y, w, h, tint) { // залить кусок поверхностью; пока её нет — ровным цветом
  const t = tinted(k, tint); if (!t) { P(g, col, x, y, w, h); return; }
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let j = y - sy % t.height; j < y + h; j += t.height) for (let i = x - sx % t.width; i < x + w; i += t.width) g.drawImage(t, i, j); g.restore();
}
function houseArt(q, lock) {
  const W = q.w * 32, H = (q.h * T + q.up) * 2, F = q.fl * FLOOR_H * 2, RH = H - F, c = cnv(W + H_SIDE * 4, H + H_TOP * 2), g = c.getContext('2d'), r = R(q.n), LN = HD_LINE, brick = q.mat === 'brick', wood = q.mat === 'wood', look = q.look; c.hd = 2;
  g.translate(H_SIDE * 2, H_TOP * 2);
  const box = (x, y, w, h, f) => { P(g, LN, x, y, w, h); P(g, f, x + 1, y + 1, w - 2, h - 2); };
  const tile = (k, col, sx, sy, x, y, w, h, tint) => houseTile(g, k, col, sx, sy, x, y, w, h, tint), put = (k, x, y, w, h) => housePut(g, k, x, y, w, h);
  // --- крыша
  const slate = look === 'village' || wood || look === 'ware' || look === 'barrack' || look === 'plant' || brick && q.fl === 1; // у одноэтажных кирпичных — двускатная, из шифера; у остальных плоская, под рубероидом
  if (slate) {
    const rust = r() < .5, dig = look === 'plant' || look === 'ware' || look === 'barrack', A = look === 'barrack' ? '#7f9474' : look === 'plant' ? (rust ? '#ad8d78' : '#98a3aa') : look === 'ware' ? ['#84a4b5', '#b5806a', '#a9b1b0'][q.n % 3] : look === 'village' ? ['#b57a62', '#aeb2b2', '#86a48c', '#c26e5a'][q.n % 4] : rust ? '#b57a62' : '#aeb2b2', mid = RH * .42 | 0;
    P(g, LN, 0, 0, W, RH + 6); tile('t_slate', '#5d6468', q.n % 11 * 16, q.n % 60, 1, 1, W - 2, mid, A); P(g, 'rgba(6,8,12,.42)', 1, 1, W - 2, mid); tile('t_slate', '#6c7072', q.n % 7 * 16, 60 - (RH + 3 - mid) % 60, 1, mid, W - 2, RH + 4 - mid, A);
    const s = g.createLinearGradient(0, mid, 0, RH); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,.24)'); g.fillStyle = s; g.fillRect(1, mid, W - 2, RH + 4 - mid);
    box(0, mid - 3, W, 7, sh(A, .62)); P(g, sh(A, .95), 1, mid - 2, W - 2, 2); P(g, 'rgba(0,0,0,.45)', 1, RH + 3, W - 2, 1);
    if (dig) roofTop(g, q, W, RH, mid, A, r); else put('h_chimney', W * (.2 + r() * .55), mid - 38);
  } else {
    P(g, LN, 0, 0, W, RH); tile('t_felt', '#3c4044', q.n % 90, q.n % 70, 7, 7, W - 14, RH - 10); P(g, 'rgba(0,0,0,.42)', 7, 7, W - 14, 6); P(g, 'rgba(0,0,0,.42)', 7, 7, 6, RH - 12);
    // парапет
    const rim = (x, y, w, h) => tile('wall_top', '#85877f', x % 90, y % 40, x, y, w, h);
    rim(1, 1, W - 2, 6); rim(1, 1, 6, RH - 2); rim(W - 7, 1, 6, RH - 2); P(g, 'rgba(255,255,255,.2)', 1, 1, W - 2, 1); P(g, 'rgba(255,255,255,.14)', 1, 1, 1, RH); P(g, LN, 7, 7, W - 14, 1); P(g, LN, 7, 7, 1, RH - 8); P(g, LN, W - 8, 7, 1, RH - 8);
    // будка выхода на крышу, вентиляция, антенна: низ картинки на линии yb
    const S0 = q.bare ? [[-1e4, 2e4]] : [], yb = Math.min(RH - 8, 24 + (RH - 34) * .55) | 0;
    const stand = (k, dy) => { const im = OBJ[k]; if (!im) return; const w = im.width; for (let t = 0; t < 30; t++) { const x = 16 + r() * (W - 32 - w) | 0; if (S0.every(p => x + w + 6 < p[0] || x > p[0] + p[1] + 6)) { S0.push([x, w]); if (k !== 'h_tv') P(g, 'rgba(0,0,0,.35)', x + w, yb + dy - im.height * .6, 7, im.height * .6); put(k, x, yb + dy - im.height); return; } } };
    stand('h_booth', 4); for (let i = 0, n = 1 + (W > 280); i < n; i++) stand(r() < .65 ? 'h_vent' : 'h_pipe', -r() * 8 | 0); if (r() < .75) stand('h_tv', 6);
  }
  // --- фасад
  const y0 = RH, open = cl => q.doors.some(d => d.s === 2 && cl >= d.a && cl < d.a + d.n), row = q.y + q.h - 1, real = cl => isWin(S.m.block[row * S.m.w + q.x + cl]), cols = winCols(q.w), plain = !brick && !wood && look !== 'ware' && look !== 'barrack';
  P(g, LN, 0, y0, W, F);
  if (brick) tile('brick_side', '#6d4034', q.n % 40, 6, 1, y0 + 1, W - 2, F - 2); else if (wood) woodWall(g, q, W, y0, F, tile);
  else if (look === 'ware') tile('t_siding', '#5a6a70', q.n % 9 * 16, 165 - (F - 40) % 165, 1, y0 + 1, W - 2, F - 2, ['#7f9fb0', '#b57a66', '#93a68f'][(q.n >> 2) % 3]);
  else if (look === 'barrack') tile('t_plaster', '#8e7a4e', q.n % 200, q.n % 150, 1, y0 + 1, W - 2, F - 2, '#b3ada0');
  else tile('wall_side', '#54585b', 0, 0, 1, y0 + 1, W - 2, F - 2);
  if (brick) P(g, 'rgba(20,14,12,.16)', 1, y0, W - 2, F);
  for (let k = 1; k < q.fl; k++) { if (look === 'ware') break; const y = y0 + k * 64 - 2; if (brick) { P(g, 'rgba(0,0,0,.35)', 1, y + 5, W - 2, 2); tile('wall_top', '#7d6a5e', 30, 20, 1, y, W - 2, 5); P(g, 'rgba(255,255,255,.22)', 1, y, W - 2, 1); } else { P(g, 'rgba(0,0,0,.55)', 1, y, W - 2, 2); P(g, 'rgba(255,255,255,.1)', 1, y + 2, W - 2, 1); } }
  if (plain) for (let x = 64; x < W - 20; x += 64) { P(g, 'rgba(0,0,0,.5)', x - 1, y0 + 1, 2, F - 2); P(g, 'rgba(255,255,255,.09)', x + 1, y0 + 1, 1, F - 2); }
  for (let x = 1; x < W - 1; x++) { const L = vnoise((x + q.n) / 7, 3) * 46 | 0; if (L > 22) P(g, 'rgba(8,10,12,.16)', x, y0 + 6, 1, L); } // подтёки из-под крыши
  { const h = 14, y = H - h; tile('wall_side', '#54585b', 11, 40, 1, y, W - 2, h - 1); P(g, 'rgba(0,0,0,.28)', 1, y, W - 2, h - 1); P(g, 'rgba(255,255,255,.2)', 1, y, W - 2, 1); } // цоколь
  // окно: x, y — левый верхний угол проёма 24×34. kind: glass — стекло, broken — разбито, board — заколочено, open — настоящее, без стекла
  const window_ = (x, y, kind) => {
    P(g, 'rgba(0,0,0,.3)', x - 4, y + 41, 32, 2);
    if (look === 'village' || wood) put('h_v' + (kind === 'broken' ? 'glass' : kind), x - 8, y - 9); else put('h_' + (kind === 'glass' && hash(x, y) % 3 === 0 ? 'curtain' : kind), x - 6, y - 3);
  };
  const balc = look === 'city' && q.fl > 1 && r() < .6 ? cols.filter((_, i) => i % 2 === (q.n & 1)) : [];
  for (let k = 0; k < q.fl; k++) for (const cl of cols) {
    const x = cl * 32 + 4, y = y0 + k * 64 + 10, low = k === q.fl - 1, t = r();
    if (low) { if (!open(cl)) window_(x, y, real(cl) ? 'open' : 'board'); continue; }
    if (look === 'plant') { P(g, 'rgba(0,0,0,.35)', x - 11, y + 52, 46, 3); { const v = hash(cl + q.n, k), i = v >> 2 & 3 ? OBJ.h_factory1 : OBJ.h_factory; if (i) { g.save(); g.translate(x + 12, y + 25); g.scale(v & 1 ? -1 : 1, v & 2 ? -1 : 1); g.drawImage(i, -24, -27); g.restore(); } } continue; } // повёрнутая картинка — другие битые стёкла
    if (look === 'ware') { put('h_slit', x - 11, y + 4); continue; }
    window_(x, y, t < .5 ? 'glass' : t < .85 ? 'broken' : 'board');
    if (balc.includes(cl)) { const b = 'h_balc' + hash(cl, k + q.n) % 2; P(g, 'rgba(0,0,0,.4)', x - 10, y + 48, 46, 6); if (OBJ[b]) put(b, x - 13, y + 49 - OBJ[b].height); }
  }
  // двери фасада: открытый проём или запертая створка, над ними козырёк
  for (const d of q.doors) if (d.s === 2) {
    const x = d.a * 32, w = d.n * 32, y = H - 62;
    if (lock) put('h_lock', x - 11, y, w + 22); else houseWide(g, 'h_door', x - 11, y, w + 22, 16);
    P(g, 'rgba(0,0,0,.4)', x - 12, y + 12, w + 24, 4); houseWide(g, 'h_canopy', x - 16, y - 5, w + 32, 20, 17);
    const S0 = signOf(q); if (S0 && !lock && !q.sign && (look !== 'city' || q.shop)) { // вывеска
      const [t, col] = S0, tw = t.length * 10 + 8, X = clamp(x + w / 2 - tw / 2, 4, W - tw - 4) | 0, Y = y - 25; q.sign = 1; box(X, Y, tw, 21, col); P(g, 'rgba(255,255,255,.25)', X + 2, Y + 2, tw - 4, 1);
      [...t].forEach((ch, i) => [...SIGN_F[ch]].forEach((hxd, j) => { for (let b = 0; b < 4; b++) if (parseInt(hxd, 16) >> (3 - b) & 1) P(g, hash(i * 9 + b, j) % 11 ? '#e4e0cf' : '#8f8c7e', X + 5 + i * 10 + b * 2, Y + 4 + j * 2, 2, 2); }));
    }
  }
  // карниз, водосток, края
  if (!slate) { tile('wall_top', '#85877f', 20, 10, 1, y0 - 6, W - 2, 8); P(g, LN, 0, y0 - 7, W, 1); P(g, 'rgba(255,255,255,.25)', 1, y0 - 6, W - 2, 1); P(g, LN, 0, y0 + 2, W, 1); P(g, 'rgba(0,0,0,.35)', 1, y0 + 3, W - 2, 4); } else P(g, 'rgba(0,0,0,.4)', 1, y0 + 6, W - 2, 6);
  if (look === 'barrack' || look === 'station' && q.main) emblem(g, q, W, y0);
  if (look !== 'village' && !wood && look !== 'ware') { const x = r() < .5 ? 6 : W - 13; box(x, y0 + 4, 7, F - 8, '#6c7274'); P(g, '#969c9d', x + 1, y0 + 5, 2, F - 10); for (let y = y0 + 20; y < H - 10; y += 40) P(g, LN, x - 1, y, 9, 2); }
  P(g, 'rgba(255,255,255,.12)', 1, y0 + 3, 1, F - 4); P(g, 'rgba(0,0,0,.28)', W - 4, y0 + 3, 3, F - 4); P(g, LN, 0, 0, 1, H); P(g, LN, W - 1, 0, 1, H); P(g, LN, 0, H - 1, W, 1);
  // двери в боковых стенах с улицы не видны: над ними торчит козырёк
  for (const d of q.doors) if (d.s % 2) {
    const y = (d.a * T + q.up - 12) * 2, h = d.n * 32, x = d.s === 1 ? W - 1 : -15; box(x, y, 16, h, '#74787a'); tile('wall_top', '#74787a', 40, 12, x + 1, y + 1, 14, h - 2); P(g, 'rgba(255,255,255,.22)', x + 1, y + 1, 14, 1); box(x, y + h - 1, 16, 7, '#54585a');
    if (lock) for (let i = 1; i < 15; i++) for (let j = 0; j < 5; j++) P(g, (i + j) >> 2 & 1 ? '#c99a2c' : '#1c1c1c', x + i, y + h + j, 1, 1);
  }
  return c;
}

// ---------- Детали по виду построек ----------
const SIGNS_OF = { plant: q => ['ЦЕХ ' + (1 + q.n % 4), '#3c4a54'], ware: q => ['СКЛАД ' + (1 + q.n % 4), '#2f4152'], barrack: q => q.w > 12 && ['КАЗАРМА', '#6a2a24'], station: q => q.main && ['ВОКЗАЛ', '#24435e'], city: q => SHOP_SIGNS[q.n % SHOP_SIGNS.length] };
function signOf(q) { const f = SIGNS_OF[q.look], s = f && f(q); return s && s[0].length * 10 + 16 < q.w * 32 ? s : null; }
// верх промышленной крыши: у цеха световой фонарь по коньку, у казармы скаты с торцов и вентиляция, у склада вентиляторы
function roofTop(g, q, W, RH, mid, A, r) {
  const shade = (x, y, w, h) => P(g, 'rgba(0,0,0,.35)', x, y, w, h);
  if (q.look === 'barrack') {
    const k = Math.min(W * .22, 60) | 0;
    for (const [sx, e] of [[1, 1], [W - 2, -1]]) for (let i = 0; i < k; i++) { const u = i / k, a = mid * u | 0, b = RH + 3 - (RH + 3 - mid) * u | 0; P(g, e > 0 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.28)', sx + e * i, a, 1, b - a); P(g, sh(A, .95), sx + e * i, a, 1, 2); P(g, sh(A, .95), sx + e * i, b - 2, 1, 2); }
    for (const x of [W * .36 | 0, W * .62 | 0]) { shade(x + 25, mid - 4, 5, 16); housePut(g, 'h_vent', x, mid - 16); }
  } else if (q.look === 'plant') skylight(g, 20, mid - 14, W - 40);
  else for (let i = 0, n = 1 + W / 200 | 0; i < n; i++) { const x = 24 + (W - 76) * (i + .3 + r() * .4) / n | 0; shade(x + 27, mid - 4, 6, 14); housePut(g, i % 2 ? 'h_pipe' : 'h_fan', x, i % 2 ? mid - 28 : mid - 15); }
}
// бревенчатая стена с торцами брёвен по углам
function woodWall(g, q, W, y0, F, tile) {
  tile('wood_side', '#5a432c', q.n % 50, 0, 1, y0 + 1, W - 2, F - 2); const paint = [null, 'rgba(58,92,84,.42)', 'rgba(120,84,40,.35)', 'rgba(66,86,112,.42)'][q.n % 4]; if (paint) P(g, paint, 1, y0 + 1, W - 2, F - 2);
  for (const x of [1, W - 13]) for (let y = y0 + 8; y < y0 + F - 14; y += 8) { P(g, HD_LINE, x, y, 12, 8); P(g, '#6e5236', x + 1, y + 1, 10, 6); P(g, '#8d6c48', x + 2, y + 1, 8, 2); P(g, '#3f2d1c', x + 5, y + 4, 2, 2); }
}
// звезда на казарме, часы на вокзале — над входом или посередине фасада
function emblem(g, q, W, y0) {
  const d = q.doors.find(d => d.s === 2), x = Math.round(q.look === 'station' || !d ? W / 2 : clamp(d.a * 32 + d.n * 16, 20, W - 20));
  if (q.look === 'station') housePut(g, 'h_clock', x - 14, y0 - 20); else housePut(g, 'h_star', x - 12, y0 - 13);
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
// готовая картинка дома; заново — только если догрузились картинки деталей (houseParts.n в world-art.js)
function houseImg(q, m, lock) {
  const key = lock + '/' + houseParts.n, A = q.arts || (q.arts = {});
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
