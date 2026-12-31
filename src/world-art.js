// ---------- Нарисованный мир рейда ----------
// Картинки из img/world (tools/cut_world.py): 2 точки картинки на пиксель мира. Пока они не загрузились, мир рисуется кодом из art.js.
const WORLD_OBJ = ['barrel0', 'barrel1', 'barrel2', 'barrel_x0', 'barrel_x1', 'barrel_x2', 'firebarrel', 'crate', 'crateOpen', 'toolbox', 'medbag', 'lamp', 'd_tires', 'd_pipes', 'd_transformer', 'tree0', 'tree1', 'tree2', 'spruce0', 'spruce1', 'safe', 'pc', 'jacket0', 'jacket1',
  'd_haystack', 'd_well', 'd_logs', 'd_dumpster', 'd_kiosk', 'd_sedan', 'd_bollard', 'd_pallets', 'd_sandbags', 'd_wreck', 'd_hedgehog', 'd_container', 'd_signal', 'd_sleepers', 'd_cistern', 'd_cart', 'd_billboard', 'd_vending', 'uaz', 'airdrop', 'fridge', 'dresser', 'cabinet',
  'ex_car', 'ex_gate', 'ex_fence', 'ex_boat', 'ex_tower', 'ex_metro', 'ex_trail', 'ex_sewer', 'ex_bus', 'ex_bridge', 'ex_door', 'ex_rail', 'ex_heli',
  'q_valve', 'q_valve_on', 'q_panel', 'q_panel_on', 'q_server', 'q_server_on',
  'q_radio', 'q_radio_gen', 'q_radio_on', 'q_ant', 'q_ant_on', 'q_tap', 'q_tap_on', 'q_jam', 'q_jam_on', 'q_buoy', 'q_buoy_on', 'q_fire', 'q_fire_on', 'q_meet', 'q_charge', 'q_crater', // tools/cut_code_art.py
  's_tank0', 's_tank1', 's_tent0', 's_tent1', 's_mtent', 's_grave0', 's_grave1', 's_grave2', 's_swing', 's_slide', 's_sandbox', 's_stall0', 's_stall1', 's_pump', 's_canopy', 's_statue', 's_bench', 's_coal', 's_sand', 's_crane', 's_radar', 's_flag', 's_tractor', 's_shelf0', 's_shelf1', 's_planks', 's_fountain', // tools/cut_props.py
  'i_bed', 'i_bench', 'i_books', 'i_boxes', 'i_bunk', 'i_clothes', 'i_cooler', 'i_counter', 'i_lathe', 'i_lockers', 'i_mannequin', 'i_map', 'i_oven', 'i_panel', 'i_press', 'i_rack', 'i_rifles', 'i_sched', 'i_seats', 'i_sink', 'i_sofa', 'i_stove', 'i_table', 'i_ticket', 'i_tv', 'i_wardrobe', 'n_ammo', 'n_anchor', 'n_atm', 'n_boat', 'n_carousel', 'n_clock', 'n_column', 'n_compressor', 'n_cubes', 'n_forklift', 'n_gas', 'n_hive', 'n_howitzer', 'n_hydrant', 'n_kitchen', 'n_luggage', 'n_net', 'n_outhouse', 'n_phone', 'n_planter', 'n_reel', 'n_scare', 'n_ship', 'n_trafo', 'n_tram', 'n_trash', 'n_tribune', 'n_umbrella', 'n_ural', 'n_van', 'n_wheels', 'n_woodpile', // tools/cut_props.py
  'c_uaz', 'c_truck', 'c_crater', 'c_desk', 'c_safe0', 'c_safe1', 'c_rug', 'c_chair', 'c_trophy', 'c_banner', 'c_coat', 'c_map', 'c_side', 'c_books', 'c_boxes', 'c_debris', 'c_tyre', 'c_sign', // сюжетные места, tools/cut_props.py
  'h_glass', 'h_curtain', 'h_broken', 'h_board', 'h_open', 'h_vglass', 'h_vboard', 'h_vopen', 'h_factory', 'h_factory1', 'h_slit', 'h_balc0', 'h_balc1', 'h_door', 'h_lock', 'h_canopy', 'h_booth', 'h_vent', 'h_tv', 'h_chimney', 'h_fan', 'h_pipe', 'h_sky', 'h_star', 'h_clock', 'h_fence', 'h_leaf', 'g_track', // детали домов, tools/cut_code_art.py
  'q_cache', 'q_cache_on', 'depot', 'ex_deck']; // tools/cut_code_art.py
const WORLD_TEX = ['g_dirt', 'g_asphalt', 'g_grass', 'g_floor', 'cr_side', 'cg_side', 'cu_side', 'cr_top', 'cg_top', 'cu_top', 'wall_side', 'wall_top', 'brick_side', 'wood_side', 't_slate', 't_siding', 't_felt', 't_plaster', 'g_water', 'g_gravel'];
const WTEX = {};
const WORLD_V = (document.currentScript.src.split('?')[1] || ''); // номер кэша скрипта — и картинкам, иначе браузер покажет старые
const loadWorld = (k, f) => { const i = new Image(); i.onload = () => { i.hd = 2; f(i); }; i.src = 'img/world/' + k + '.png?' + WORLD_V; };
const houseParts = { n: 0 }; // сколько картинок для домов уже загружено
for (const k of WORLD_OBJ) loadWorld(k, i => { OBJ[k] = i; if (k.startsWith('h_')) houseParts.n++; if (k === 'ex_boat') mirrorBoat(); if (k === 'ex_fence') fencePanel(); });
function mirrorBoat() { const i = OBJ.ex_boat, c = cnv(i.width, i.height), g = c.getContext('2d'); g.translate(i.width, 0); g.scale(-1, 1); g.drawImage(i, 0, 0); if (i.hd) c.hd = i.hd; OBJ.ex_boat_l = c; } // лодка у левого берега
mirrorBoat();
// пролёт забора — правая секция картинки с дырой, такими пролётами забор тянется вдоль края карты
function fencePanel() { const i = OBJ.ex_fence, hd = i.hd || 1, c = cnv(27 * hd, i.height), g = c.getContext('2d'); if (hd > 1) { g.drawImage(i, 106, 0, 53, 75, 0, 0, 53, 75); g.drawImage(i, 158, 0, 1, 75, 53, 0, 1, 75); } else for (let x = 0; x < 27; x += 9) g.drawImage(i, 0, 0, 9, i.height, x, 0, 9, i.height); if (hd > 1) c.hd = 2; OBJ.fence_panel = c; }
fencePanel();
for (const k of WORLD_TEX) loadWorld(k, i => { WTEX[k] = i; houseParts.n++; });
// с диска (file://) браузер не даёт читать точки картинок — тогда земля и стены рисуются кодом, как раньше
let _wready = null;
const worldReady = () => {
  if (_wready == null && WORLD_TEX.every(k => WTEX[k]) && ['g_track', 'h_fence', 'h_leaf'].every(k => OBJ[k])) try { texData(WORLD_TEX[0]); _wready = true; } catch (e) { _wready = false; }
  return !!_wready;
};
const texData = k => WTEX[k].data || (WTEX[k].data = (() => { const i = WTEX[k], c = cnv(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); })());
for (const k of ['w_box0', 'w_box1', 'w_coal', 'w_btr', 'w_logs', 'w_flat']) loadWorld(k, i => OBJ[k] = i); // вагоны, tools/cut_code_art.py

// ---------- Земля ----------
const GTEX = { '.': 'g_asphalt', '~': 'g_asphalt', ',': 'g_dirt', '"': 'g_grass', '_': 'g_floor' };
// вода и щебень: точка с нарисованной плитки. Ряды плиток сдвинуты друг относительно друга, повтор не бросается в глаза
const texAt = (k, X, Y) => { const t = texData(k), v = Math.floor(Y / t.height), i = (((Y % t.height) + t.height) % t.height * t.width + (X + v * 97 + 9700) % t.width) * 4; return [t.data[i], t.data[i + 1], t.data[i + 2]]; };
const waterHD = (X, Y) => { const p = texAt('g_water', X, Y), k = .86 + vnoise(X / 90, Y / 40) * .3; return [p[0] * k, p[1] * k, p[2] * k]; };
const gravelHD = (X, Y) => texAt('g_gravel', X, Y);
// рельсы: картинка на 10 шпал, 130 точек, повторяется по всей длине (g — в точках картинки)
function railsHD(g, y, W) { const i = OBJ.g_track; if (i) for (let x = 0; x < W; x += i.width) g.drawImage(i, x, y); }
// берег озера: тёмный мокрый ил у воды, дальше голая земля; у самого берега вода мельче и светлее. d — глубина из lakeDepth, null — обычная земля
function shoreHD(d, X, Y, hh, tone) {
  d += (hh & 7) / 7 - .5;
  if (d > 0) {
    const p = waterHD(X, Y), k = d < 5 ? .5 : d < 12 ? .3 : d < 20 ? .13 : 0; // мель ступеньками, как тон воды
    if (d < 1.2 && vnoise(X / 7, Y / 7) > .45) return [104, 122, 122];
    return [p[0] + (74 - p[0]) * k, p[1] + (78 - p[1]) * k, p[2] + (62 - p[2]) * k];
  }
  if (d < -15 - (hh >> 3 & 7)) return null;
  const t = texData('g_dirt'), j = (Y % t.height * t.width + X % t.width) * 4, k = tone * (d > -2 ? .5 : d > -6 ? .68 : .88);
  return [t.data[j] * k, t.data[j + 1] * k, t.data[j + 2] * k];
}
// камыш по берегу и кувшинки на мели (g — в пикселях мира); у мостков чисто
function lakePlants(g, m) {
  const L = m.lake, r = R(m.seed + 5), near = (x, y) => Math.abs(x - L.bx) < 78 && y > L.by - 34 && y < L.by + 50;
  for (let y = 4; y < m.h * T; y += 5) for (let x = 2; x < m.w * T; x += 5) {
    const d = lakeDepth(L, x, y); if (d < -4 || d > 34 || near(x, y)) continue;
    if (d < 11 && vnoise(x / 26 + 60, y / 26) > .5) for (let k = 0; k < 3; k++) {
      const bx = x + r() * 5, h = 7 + r() * 8, lean = (r() - .5) * 3, c = ['#4c5a30', '#5d6a38', '#3b4828'][r() * 3 | 0];
      for (let j = 0; j < h; j += .5) P(g, c, Math.round((bx + lean * (j / h) ** 2) * 2) / 2, y - j, j < h * .6 ? 1 : .5, .5);
      if (r() < .3) { P(g, '#2a1c12', Math.round((bx + lean) * 2) / 2 - .5, y - h - 3, 2, 4.5); P(g, '#6e4a2c', Math.round((bx + lean) * 2) / 2, y - h - 2.5, 1, 3.5); }
    } else if (d > 13 && r() < .16 && vnoise(x / 30, y / 30 + 90) > .55) {
      const w = 2 + r() * 1.5; g.fillStyle = '#16261f'; g.beginPath(); g.ellipse(x, y + .5, w + .5, w * .6 + .5, 0, 0, 7); g.fill();
      g.fillStyle = r() < .5 ? '#3f5c34' : '#4a6a3b'; g.beginPath(); g.moveTo(x, y); g.ellipse(x, y, w, w * .6, 0, .5, 6); g.fill();
    }
  }
}
// ветка в депо: те же рельсы, узкие ломтики картинки ложатся вдоль дуги (g — в пикселях мира)
function drawSpur(g, sp) {
  const i = OBJ.g_track; if (!i) return; let d = 0, o = null;
  for (const p of spurPath(sp)) {
    if (o) d += Math.hypot(p.x - o.x, p.y - o.y); o = p; const x = d * 2 % (i.width - 4) | 0;
    g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.drawImage(i, x, 0, 4, i.height, -.5, -i.height / 4, 2, i.height / 2); g.restore();
  }
}
// пиксели земли, 2 точки на пиксель мира; вода и щебень — плитки g_water, g_gravel
function groundHD(m, seed, a, W) {
  const w = m.w * T, h = m.h * T, tex = {}; for (const c in GTEX) tex[c] = texData(GTEX[c]);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const n1 = vnoise(px / 9 + seed % 97, py / 9), n2 = vnoise(px / 9, py / 9 + 300), big = vnoise(px / 60, py / 60 + 70), tone = .9 + vnoise(px / 34 + 50, py / 34) * .2, deep = m.lake ? lakeDepth(m.lake, px, py) : -99;
    for (let q = 0; q < 4; q++) {
      const X = px * 2 + (q & 1), Y = py * 2 + (q >> 1), hh = hash(X + seed, Y);
      // граница травы и земли — рваная, у бетонного пола и воды — ровная
      const at = (x, y) => { const c = m.ground[Math.max(0, Math.min(m.h - 1, y / T | 0)) * m.w + Math.max(0, Math.min(m.w - 1, x / T | 0))]; return GPAL_RGB[c] ? c : c === '~' ? '~' : '.'; };
      const sh = deep > -24 && shoreHD(deep, X, Y, hh, tone);
      if (sh) { const i = (Y * W + X) * 4; a[i] = sh[0]; a[i + 1] = sh[1]; a[i + 2] = sh[2]; a[i + 3] = 255; continue; }
      let c = at(px, py); if (c !== '_' && c !== 'w') { const d = at(px + (n1 - .5) * 16 + ((hh & 7) - 3.5) * .5, py + (n2 - .5) * 16 + ((hh >> 3 & 7) - 3.5) * .5); if (d !== '_' && d !== 'w') c = d; }
      const i = (Y * W + X) * 4, t = tex[c];
      if (t) {
        const B = c !== '_' && big + (hh & 63) / 640 > .55, j = ((Y + (B ? 71 : 0)) % t.height * t.width + (X + (B ? 113 : 0)) % t.width) * 4; // два сдвига одной плитки: повтор не бросается в глаза
        a[i] = t.data[j] * tone; a[i + 1] = t.data[j + 1] * tone; a[i + 2] = t.data[j + 2] * tone;
      } else { const p = c === 'w' ? waterHD(X, Y) : c === '=' ? gravelHD(X, Y) : GPAL_RGB[c][(hh >> 8) & 3]; a[i] = p[0]; a[i + 1] = p[1]; a[i + 2] = p[2]; }
      a[i + 3] = 255;
    }
  }
}

// ---------- Вагон связи ----------
// q — m.wagon в клетках. Две картинки одна поверх другой: внутренность и корпус с открытой дверью. Герой вошёл — корпус тает; кто-то прошёл позади вагона — бледнеет всё
for (const k of ['w_comms', 'w_comms_in']) loadWorld(k, i => OBJ[k] = i);
const wagonBox = q => { const w = 176, h = 84; return { x: q.x * T, y: (q.y + 2) * T + 14 - h, w, h }; }; // место картинки в мире, 2 точки на пиксель
const inWagon = (q, c) => c.x > q.x * T && c.x < (q.x + q.w) * T && c.y > (q.y + 1) * T && c.y < (q.y + 3) * T - 4;
function commsWagon(q, L, hid, sx, sy, dt) {
  const out = OBJ.w_comms, ins = OBJ.w_comms_in; if (!out || !ins) return;
  const b = wagonBox(q), X = b.x - sx, Y = b.y - sy, to = (v, on) => clamp((v ?? 0) + (on ? 5 : -5) * dt, 0, 1); if (X > VW || X + b.w < 0 || Y > VH || Y + b.h < 0) return;
  q.cut = to(q.cut, inWagon(q, S.player)); q.dim = to(q.dim, hid.some(c => c.x > b.x && c.x < b.x + b.w && c.y > b.y + 6 && c.y <= (q.y + 1) * T));
  const put = (img, a) => { if (a <= 0) return; ctx.globalAlpha = a; ctx.drawImage(hdSprite(img, DN), X, Y, b.w, b.h); ctx.globalAlpha = 1; };
  drawShade(out, X, Y, true);
  L.push([(q.y + 1) * T + 1, () => put(ins, 1 - q.dim * (1 - q.cut))], [(q.y + 3) * T - 3, () => put(out, (1 - q.cut) * (1 - q.dim * .6))]);
}
// внутри видно весь вагон: туман и темнота над ним рассеиваются (g — слой, из которого вырезают)
function wagonFog(q, g, sx, sy) {
  if (!q.cut) return; const b = wagonBox(q); g.fillStyle = `rgba(0,0,0,${q.cut})`; g.fillRect(b.x - sx + 2, b.y - sy + 14, b.w - 4, 58);
}

// ---------- Блоки ----------
const HD_LINE = '#0f1013', _bhd = {};
const texMod = (g, k, sx, sy, dx, dy, w, h) => { const t = WTEX[k]; g.drawImage(t, sx % (t.width - w + 1), sy % (t.height - h + 1), w, h, dx, dy, w, h); };
// клетка блока с учётом соседей: контур и края только там, где блок кончается
function blockHD(m, b0, tx, ty) {
  const same = (x, y) => { if (x < 0 || y < 0 || x >= m.w || y >= m.h) return true; const o = WIN_OF[m.block[y * m.w + x]] || m.block[y * m.w + x], b = WIN_OF[b0] || b0; return o === b || (b === 'door' || o === 'door') && !!BLK[o] && BLK[o].h === BLK[b].h; };
  const l = !same(tx - 1, ty), r = !same(tx + 1, ty), u = !same(tx, ty - 1), d = !same(tx, ty + 1);
  const b = WIN_OF[b0] || b0, cont = b[0] === 'c' && b.length === 2, ax = cont ? tx % 3 : tx % 8, ay = cont ? 0 : ty % 3, key = [b0, ax, ay, +l, +r, +u, +d].join();
  if (_bhd[key]) return _bhd[key];
  const F = BLK[b].h * 2, c = cnv(32, 32 + F), g = c.getContext('2d'); c.hd = 2;
  if (b === 'fence') { // сетка на столбах. Участок вдоль экрана виден целиком, участок сверху вниз — с торца, тонкой полосой; углы сходятся на столбе в середине клетки
    const side = !u || !d, x0 = side && l ? 13 : 0, x1 = side && r ? 19 : 32, flat = !side || !l || !r, H = 28 + F;
    const N = OBJ.h_fence, post = x => N && g.drawImage(N, 0, 0, 6, N.height, x, 3, 6, N.height); if (!N) return c; // картинка на две клетки: столб и сетка
    if (side && !d) { P(g, HD_LINE, 13, 6, 6, 26 + F); P(g, '#565d62', 14, 6, 4, 26 + F); P(g, '#7d848a', 14, 6, 1, 26 + F); for (let y = 8; y < 32 + F; y += 4) P(g, '#6f767b', 15, y, 2, 1); }
    if (flat) { const sx = tx % 2 * 32; g.drawImage(N, side ? 32 : sx, 0, x1 - x0, N.height, x0, 3, x1 - x0, N.height); }
    if (side ? flat || u || d || !ay : l) post(side ? 13 : 0); if (!side && r) post(26); // столбы ещё и на углах и концах
    return _bhd[key] = c;
  }
  if (cont) { // четверти: у края — рама и углы, внутри — рёбра
    const t = WTEX[b + '_top'], s = WTEX[b + '_side'], x0 = 32 + ax * 32, xs = [l ? 0 : x0, r ? t.width - 16 : x0 + 16];
    const ys = [u ? 0 : 33, d ? t.height - 16 : 49];
    for (let i = 0; i < 2; i++) { for (let j = 0; j < 2; j++) g.drawImage(t, xs[i], ys[j], 16, 16, i * 16, j * 16, 16, 16); g.drawImage(s, xs[i], 0, 16, F >> 1, i * 16, 32, 16, F >> 1); g.drawImage(s, xs[i], s.height - (F >> 1), 16, F >> 1, i * 16, 32 + (F >> 1), 16, F >> 1); }
  } else {
    texMod(g, 'wall_top', ax * 32 % 224, ay * 32, 0, 0, 32, 32);
    if (b === 'brick') g.drawImage(WTEX.brick_side, (tx % 5) * 32, 6, 32, F, 0, 32, 32, F);
    else if (b === 'wood') { P(g, 'rgba(52,38,24,.45)', 0, 0, 32, 32); g.drawImage(WTEX.wood_side, (tx % 6) * 32, 12, 32, F, 0, 32, 32, F); }
    else { const s = WTEX.wall_side, n = F - 8; g.drawImage(s, ax * 32, 0, 32, n, 0, 32, 32, n); g.drawImage(s, ax * 32, s.height - 8, 32, 8, 0, 32 + n, 32, 8); }
    if (b === 'barrier') { P(g, 'rgba(255,255,245,.14)', 0, 0, 32, 32 + F); for (let y = 0; y < 7; y++) for (let x = 0; x < 32; x++) if (hash(x + tx * 32, y + 9) % 9) P(g, ((x + y) >> 3) & 1 ? '#9c3a2e' : '#b9b5a6', x, 35 + y, 1, 1); }
    if (b === 'door') {
      if (OBJ.h_leaf) g.drawImage(OBJ.h_leaf, 0, 0, 28, 28, 2, 32, 28, F);
      for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) P(g, ((x + y) >> 2) & 1 ? '#c99a2c' : '#1c1c1c', x, 27 + y, 1, 1);
    }
  }
  P(g, 'rgba(255,255,255,.22)', 0, 30, 32, 1); P(g, 'rgba(0,0,0,.45)', 0, 31, 32, 1);       // ребро крыши
  const sh = g.createLinearGradient(0, 32, 0, 32 + F); sh.addColorStop(0, 'rgba(0,0,0,.12)'); sh.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = sh; g.fillRect(0, 32, 32, F);
  if (u) { P(g, HD_LINE, 0, 0, 32, 1); P(g, 'rgba(255,255,255,.12)', 0, 1, 32, 1); }
  if (l) { P(g, HD_LINE, 0, 0, 1, 32 + F); P(g, 'rgba(255,255,255,.12)', 1, 1, 1, 30 + F); }
  if (r) { P(g, HD_LINE, 31, 0, 1, 32 + F); P(g, 'rgba(0,0,0,.25)', 30, 1, 1, 30 + F); }
  P(g, HD_LINE, 0, 31 + F, 32, 1);
  if (b0 !== b) { // окно в срезе стены: проём с рамой и осколками стекла
    const v = l && r; // стена идёт сверху вниз
    const q = (x, y, w, h, c) => v ? P(g, c, y, x, h, w) : P(g, c, x, y, w, h);
    q(0, 5, 32, 20, HD_LINE); q(1, 6, 30, 18, '#2b3136'); q(0, 5, 3, 20, '#8f8b7c'); q(29, 5, 3, 20, '#8f8b7c'); q(3, 13, 26, 4, '#a5a294'); q(3, 16, 26, 1, '#5d5b50');
    for (const [x, y, w, h] of [[4, 11, 5, 3], [11, 15, 3, 4], [18, 10, 4, 4], [23, 15, 5, 3]]) { q(x, y, w, h, '#7fa0ad'); q(x, y, w, 1, '#dcebf0'); }
  }
  return _bhd[key] = c;
}

// ---------- Объекты заданий ----------
// У них много состояний, поэтому они остаются кодовыми, но получают ту же плотность: гладкое увеличение вдвое (Scale2x), тёмный контур, свет сверху слева и лёгкая фактура
// высокие (столб связи, антенна, радиомачта) вдвое больше остальных: рядом с человеком это 5-9 метров
const Q_TALL = /^q_(tap|ant_on|radio)/;
function scale2x(src) {
  const w = src.width, h = src.height, p = new Uint32Array(src.getContext('2d').getImageData(0, 0, w, h).data.buffer), c = cnv(w * 2, h * 2), g = c.getContext('2d'), img = g.createImageData(w * 2, h * 2), out = new Uint32Array(img.data.buffer);
  const at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : p[y * w + x];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = at(x, y), b = at(x, y - 1), d = at(x - 1, y), f = at(x + 1, y), n = at(x, y + 1), k = b !== n && d !== f, o = y * w * 4 + x * 2;
    out[o] = k && d === b ? d : e; out[o + 1] = k && b === f ? f : e; out[o + w * 2] = k && d === n ? d : e; out[o + w * 2 + 1] = k && n === f ? f : e;
  }
  g.putImageData(img, 0, 0); return c;
}
function finishHD(src, tall) {
  src = scale2x(tall ? scale2x(src) : src);
  const W = src.width + 2, H = src.height + 2, b = cnv(W, H).getContext('2d'); b.drawImage(src, 1, 1); const q = b.getImageData(0, 0, W, H).data;
  const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && q[(y * W + x) * 4 + 3] > 127;
  const c = cnv(W, H), g = c.getContext('2d'), img = g.createImageData(W, H), a = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (!op(x, y)) { if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) { a[i] = 15; a[i + 1] = 16; a[i + 2] = 19; a[i + 3] = 255; } continue; }
    const hot = Math.max(q[i], q[i + 1], q[i + 2]) > 225, k = hot ? 1 : 1.06 - y / H * .22 + (hash(x, y) % 9 - 4) / 90 + (!op(x, y - 1) || !op(x - 1, y) ? .22 : 0) - (!op(x, y + 1) || !op(x + 1, y) ? .22 : 0); // лампочки и огонь не темним
    for (let j = 0; j < 3; j++) a[i + j] = q[i + j] * k; a[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); c.hd = 2; return c;
}
for (const k in OBJ) if (/^(q_|extract$)/.test(k) && k !== 'q_rail') OBJ[k] = finishHD(OBJ[k], Q_TALL.test(k));

// ---------- Тени ----------
// Тень снимается с самой картинки. У земли она повторяет нижний край предмета и чуть уходит вправо-вниз, а cast кладёт на землю весь силуэт — вправо и назад
// (свет на картинках слева сверху). Части, висящие высоко над землёй (крона, стрела фонаря), у земли не тенят.
const SH_L = 2, SH_B = 8;
function shadeOf(img, cast) {
  const key = cast ? 'shCast' : 'shFlat'; if (img[key] !== undefined) return img[key];
  const w = img.width, h = img.height, t = cnv(w, h).getContext('2d'); t.drawImage(img, 0, 0);
  let d; try { d = t.getImageData(0, 0, w, h).data; } catch (e) { return img[key] = null; } // игра открыта с диска: пикселей не прочитать
  const W = w + SH_L + (cast ? Math.ceil(h * .42) : 0) + 10, H = h + SH_B, a = new Float32Array(W * H), op = (x, y) => d[(y * w + x) * 4 + 3] > 127, set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) { const i = y * W + x; if (a[i] < v) a[i] = v; } };
  if (cast) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (op(x, y)) { const k = h - 1 - y, X = SH_L + x + k * .42 | 0, Y = h - 1 - k * .24 | 0; set(X, Y, .24); set(X + 1, Y, .24); }
  const lift = Math.min(h * .5, 34);
  for (let x = 0; x < w; x++) {
    let b = h - 1; while (b >= 0 && !op(x, b)) b--; if (b < h - 1 - lift) continue;
    for (let k = 0; k <= 7; k++) for (let y = b - 7; y <= b + (k * .6 | 0); y++) set(SH_L + x + k, y, k > 5 ? .26 : .42);
  }
  const c = cnv(W, H), g = c.getContext('2d'), o = g.createImageData(W, H); // край мягче на одну точку
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (x + i >= 0 && x + i < W && y + j >= 0 && y + j < H) v += a[(y + j) * W + x + i] * (i || j ? 1 : 2); o.data[(y * W + x) * 4 + 3] = v * 25.5; }
  g.putImageData(o, 0, 0); c.hd = 2; return img[key] = c;
}
// left, top — куда встанет сама картинка, в пикселях мира
function drawShade(img, left, top, cast) {
  const s = img.hd && shadeOf(img, cast), k = img.hd || 1;
  if (s) { const q = hdSprite(s, DN); ctx.drawImage(q, left - SH_L / k, top, q.width / DN, q.height / DN); } else P(ctx, 'rgba(0,0,0,.3)', left + 1, top + Math.round(img.height / k) - 3, img.width / k - 2, 3);
}
// тени стен и контейнеров на земле карты: клетка протягивается вправо-вниз, четыре слоя смягчают край. Точки — 2 на пиксель мира
function blockShade(g, m) {
  keepBare(g, m);
  for (const f of [1, .85, .7, .55]) {
    const c = cnv(m.w * T * 2, m.h * T * 2), q = c.getContext('2d'); q.scale(2, 2);
    for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
      const b = m.block[ty * m.w + tx]; if (!b || !BLK[b] || b === 'fence') continue;
      const l = BLK[b].h * .5 * f, e = l * .7, x = tx * T, y = ty * T; q.beginPath(); q.moveTo(x, y); q.lineTo(x + T, y); q.lineTo(x + T + l, y + e); q.lineTo(x + T + l, y + T + e); q.lineTo(x + l, y + T + e); q.lineTo(x, y + T); q.fill();
    }
    g.globalAlpha = .11; g.drawImage(c, 0, 0, m.w * T, m.h * T); g.globalAlpha = 1;
  }
}

// земля без теней: понадобится, когда стены начнут рушиться. Пока картинки не загрузились, земля вдвое грубее
function keepBare(g, m) { if (!m.breaks) return; m.bare = cnv(g.canvas.width, g.canvas.height); m.bare.getContext('2d').drawImage(g.canvas, 0, 0); }
// стены рухнули: в прямоугольнике клеток земля берётся без теней, и тени ложатся заново от того, что ещё стоит
function reshade(g, m, x0, y0, x1, y1) {
  if (!m.bare) return; x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(m.w, x1 + 3); y1 = Math.min(m.h, y1 + 3); const X = x0 * T, Y = y0 * T, W = (x1 - x0) * T, H = (y1 - y0) * T, c = cnv(W * 2, H * 2), q = c.getContext('2d');
  const k = m.bare.width / (m.w * T); g.save(); g.imageSmoothingEnabled = false; g.drawImage(m.bare, X * k, Y * k, W * k, H * k, X, Y, W, H);
  if (k < 2) { for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) wallFoot(g, m, tx, ty); g.restore(); return; }
  for (const f of [1, .85, .7, .55]) {
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W * 2, H * 2); q.setTransform(2, 0, 0, 2, -X * 2, -Y * 2); q.beginPath();
    for (let ty = Math.max(0, y0 - 2); ty < y1; ty++) for (let tx = Math.max(0, x0 - 2); tx < x1; tx++) {
      const b = m.block[ty * m.w + tx]; if (!b || !BLK[b] || b === 'fence') continue;
      const l = BLK[b].h * .5 * f, e = l * .7, x = tx * T, y = ty * T; q.moveTo(x, y); q.lineTo(x + T, y); q.lineTo(x + T + l, y + e); q.lineTo(x + T + l, y + T + e); q.lineTo(x + l, y + T + e); q.lineTo(x, y + T); q.closePath();
    }
    q.fill(); g.globalAlpha = .11; g.drawImage(c, X, Y, W, H);
  }
  g.restore();
}
// та же картинка темнее (сгорела) или светлее (попали). Раньше это делал ctx.filter, а он на каждом кадре тормозит
function toned(i, k) {
  const c = i.tone || (i.tone = {}); if (c[k]) return c[k]; const o = cnv(i.width, i.height), g = o.getContext('2d'); g.drawImage(i, 0, 0); if (k === 'lit') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .8; g.drawImage(i, 0, 0); } else { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,8,9,.7)'; g.fillRect(0, 0, o.width, o.height); }
  o.hd = i.hd; return c[k] = o;
}
// «Урал» с открытым кузовом: люди в кузове встают между машиной и ближним бортом. x, y — середина и низ колёс; URAL_BED — на сколько выше низа их ноги
const URAL_BED = 27;
for (const k of ['n_uralo', 'n_uralf']) { OBJ[k] = cnv(2, 2); OBJ[k].hd = 2; loadWorld(k, i => OBJ[k] = i); }
function drawUral(L, x, y, sx, sy, { ride = true, dead, hit, q = 0 } = {}) {
  const put = i => { if (i.width < 9) return; const o = dead ? toned(i, 'dark') : hit ? toned(i, 'lit') : i; ctx.drawImage(o, Math.round((x - sx - 52) * 2) / 2, y - sy - 47 + q, 104, 48); };
  L.push([ride ? y - 50 : y, () => { P(ctx, 'rgba(0,0,0,.4)', x - 50 - sx, y - 3 - sy, 100, 5); put(OBJ.n_uralo); }]); if (ride) L.push([y + 1, () => put(OBJ.n_uralf)]);
}

// ---------- Лужи ----------
// Лужа — несколько слившихся пятен с рваным краем, у каждой свои размер и вытянутость. Вода прозрачная: сквозь неё видна земля, сверху отражается серое небо.
// Рисуем по точкам готовой земли, k точек на пиксель мира. В дождь луж больше; '~' на карте — лужа, которая есть всегда
const PUD_OK = { '.': 1, ',': 1, '"': 1, '~': 1 }; // не под крышей, не на щебне и не на воде
function puddles(g, m, k) {
  const W = m.w * T, H = m.h * T, w = W * k, r = R(m.seed + 77), at = (tx, ty) => m.ground[ty * m.w + tx], wall = b => b && BLK[b] && b !== 'fence';
  const D = new Float32Array(w * H * k).fill(-9), list = [], area = []; // D — глубина в пикселях мира, меньше нуля — сырой край
  for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
    const c = at(tx, ty), p = r(), z = r(); if (wall(m.block[ty * m.w + tx]) || c !== '~' && (!m.rain || !(c === '.' && p < .045 || c === ',' && p < .032))) continue;
    list.push([tx * T + r() * T, ty * T + r() * T, z < .5 ? 3 + r() * 4 : z < .87 ? 7 + r() * 6 : 13 + r() * 9]); // мелкие чаще, большие редко
  }
  for (const [x, y, s] of list) {
    const flat = .42 + r() * .3, tilt = (r() - .5) * .7, blobs = [[0, 0, s]], n = s < 6 ? r() * 2 | 0 : 1 + r() * 3 | 0, sh = r() * 900;
    for (let i = 0; i < n; i++) { const a = r() * 6.3, d = s * (.6 + r() * .7); blobs.push([Math.cos(a) * d, Math.sin(a) * d, s * (.35 + r() * .45)]); }
    const R2 = s * 2.4 + 6, x0 = Math.max(0, (x - R2) * k | 0), x1 = Math.min(w, (x + R2) * k | 0), y0 = Math.max(0, (y - R2) * k | 0), y1 = Math.min(H * k, (y + R2) * k | 0);
    area.push([x0, x1, y0, y1]);
    for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
      const px = X / k, py = Y / k, u = px - x + (vnoise(px / 8 + sh, py / 6) - .5) * s * .9, v = (py - y + (vnoise(px / 8, py / 6 + sh) - .5) * s * .6) / flat - u * tilt;
      let f = 0; for (const b of blobs) { const q = ((u - b[0]) ** 2 + (v - b[1]) ** 2) / (b[2] * b[2]); if (q < 4) f += (1 - q / 4) ** 2; }
      const d = (f - .56) * s * .9 + (vnoise(px / 2.5 + sh, py / 2.5) - .5) * 1.6; if (d > D[Y * w + X]) D[Y * w + X] = d;
    }
  }
  const im = g.getImageData(0, 0, w, H * k), a = im.data, done = new Uint8Array(D.length); m.drops = [];
  for (const [x0, x1, y0, y1] of area) for (let Y = y0; Y < y1; Y++) for (let X = x0; X < x1; X++) {
    const d = D[Y * w + X]; if (d < -1.8 || done[Y * w + X]) continue; done[Y * w + X] = 1;
    const px = X / k, py = Y / k, tx = px / T | 0, ty = py / T | 0; if (!PUD_OK[at(tx, ty)] || wall(m.block[ty * m.w + tx]) || m.lake && lakeDepth(m.lake, px, py) > -24) continue;
    const i = (Y * w + X) * 4;
    if (d <= 0) { const q = d > -.8 ? .72 : .86; a[i] *= q; a[i + 1] *= q; a[i + 2] *= q; continue; } // мокрая земля вокруг
    const up = Y > 0 ? D[(Y - 1) * w + X] : 1, dn = Y < H * k - 1 ? D[(Y + 1) * w + X] : 1;
    const cl = vnoise(px / 24 + 200, py / 3.2), sky = cl < .3 ? .72 : cl < .5 ? .9 : cl < .72 ? 1.06 : 1.3, t = d < .8 ? .1 : d < 1.8 ? .22 : d < 3.2 ? .36 : .5; // отражение облаков ступеньками, у края мельче
    let e = 1; if (up <= 0) e = .7; else if (dn <= 0) e = 1.3; // берег сверху даёт тень, снизу — блик
    else if (d > 1.2 && Math.abs(vnoise(px / 9 + 40, py / 1.6) - .5) < .035 && vnoise(px / 12, py / 5 + 90) > .55) e = 1.28; // рябь
    if (d > 1.8 && hash(X, Y) % 170 === 0) m.drops.push([px, py]);
    a[i] = (a[i] * .8 * (1 - t) + 98 * sky * t) * e; a[i + 1] = (a[i + 1] * .82 * (1 - t) + 112 * sky * t) * e; a[i + 2] = (a[i + 2] * .88 * (1 - t) + 124 * sky * t) * e;
  }
  g.putImageData(im, 0, 0);
}
// круги от капель на лужах: у каждой точки свой ритм, кольцо расходится и гаснет
function drawDrops(sx, sy) {
  const D = S.m.drops; if (!D || !S.rain.length) return;
  for (let i = 0; i < D.length; i++) {
    const x = D[i][0] - sx, y = D[i][1] - sy; if (x < -6 || y < -6 || x > VW + 6 || y > VH + 6) continue;
    const q = (S.t * .9 + i * .618) % 1.6 / .5; if (q >= 1) continue;
    ctx.strokeStyle = `rgba(178,196,210,${.5 * (1 - q)})`; ctx.lineWidth = .5; ctx.beginPath(); ctx.ellipse(x, y, .6 + q * 3.4, .4 + q * 1.8, 0, 0, 7); ctx.stroke();
  }
}
