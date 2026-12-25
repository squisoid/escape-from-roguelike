// ---------- Нарисованный мир рейда ----------
// Картинки из img/world (tools/cut_world.py): 2 точки картинки на пиксель мира. Пока они не загрузились, мир рисуется кодом из art.js.
const WORLD_OBJ = ['barrel0', 'barrel1', 'barrel2', 'firebarrel', 'crate', 'crateOpen', 'toolbox', 'medbag', 'lamp', 'd_tires', 'd_pipes', 'd_transformer', 'tree0', 'tree1', 'tree2', 'spruce0', 'spruce1', 'safe', 'pc', 'jacket0', 'jacket1',
  'd_haystack', 'd_well', 'd_logs', 'd_dumpster', 'd_kiosk', 'd_sedan', 'd_bollard', 'd_pallets', 'd_sandbags', 'd_wreck', 'd_hedgehog', 'd_container', 'd_signal', 'd_sleepers', 'd_cistern', 'd_cart', 'd_billboard', 'd_vending', 'uaz', 'airdrop', 'fridge', 'dresser', 'cabinet',
  'ex_car', 'ex_gate', 'ex_fence', 'ex_boat', 'ex_tower', 'ex_metro', 'ex_trail', 'ex_sewer', 'ex_bus', 'ex_bridge', 'ex_door', 'ex_rail', 'ex_heli',
  'q_valve', 'q_valve_on', 'q_panel', 'q_panel_on', 'q_server', 'q_server_on',
  'q_radio', 'q_radio_gen', 'q_radio_on', 'q_ant', 'q_ant_on', 'q_tap', 'q_tap_on', 'q_jam', 'q_jam_on', 'q_buoy', 'q_buoy_on', 'q_fire', 'q_fire_on', 'q_meet', 'q_charge', 'q_crater', // tools/draw_quest.py
  's_tank0', 's_tank1', 's_tent0', 's_tent1', 's_mtent', 's_grave0', 's_grave1', 's_grave2', 's_swing', 's_slide', 's_sandbox', 's_stall0', 's_stall1', 's_pump', 's_canopy', 's_statue', 's_bench', 's_coal', 's_sand', 's_crane', 's_radar', 's_flag', 's_tractor', 's_shelf0', 's_shelf1', 's_planks', 's_fountain', // tools/cut_props.py
  'i_bed', 'i_bench', 'i_books', 'i_boxes', 'i_bunk', 'i_clothes', 'i_cooler', 'i_counter', 'i_lathe', 'i_lockers', 'i_mannequin', 'i_map', 'i_oven', 'i_panel', 'i_press', 'i_rack', 'i_rifles', 'i_sched', 'i_seats', 'i_sink', 'i_sofa', 'i_stove', 'i_table', 'i_ticket', 'i_tv', 'i_wardrobe', 'n_ammo', 'n_anchor', 'n_atm', 'n_boat', 'n_carousel', 'n_clock', 'n_column', 'n_compressor', 'n_cubes', 'n_forklift', 'n_gas', 'n_hive', 'n_howitzer', 'n_hydrant', 'n_kitchen', 'n_luggage', 'n_net', 'n_outhouse', 'n_phone', 'n_planter', 'n_reel', 'n_scare', 'n_ship', 'n_trafo', 'n_tram', 'n_trash', 'n_tribune', 'n_umbrella', 'n_ural', 'n_van', 'n_wheels', 'n_woodpile', // tools/cut_props.py
  'c_uaz', 'c_truck', 'c_crater', 'c_desk', 'c_safe0', 'c_safe1', 'c_rug', 'c_chair', 'c_trophy', 'c_banner', 'c_coat', 'c_map', 'c_side', 'c_books', 'c_boxes', 'c_debris', 'c_tyre', 'c_sign']; // сюжетные места, tools/cut_props.py
const WORLD_TEX = ['g_dirt', 'g_asphalt', 'g_grass', 'g_floor', 'cr_side', 'cg_side', 'cu_side', 'cr_top', 'cg_top', 'cu_top', 'wall_side', 'wall_top', 'brick_side', 'wood_side'];
const WTEX = {};
const WORLD_V = (document.currentScript.src.split('?')[1] || ''); // номер кэша скрипта — и картинкам, иначе браузер покажет старые
const loadWorld = (k, f) => { const i = new Image(); i.onload = () => { i.hd = 2; f(i); }; i.src = 'img/world/' + k + '.png?' + WORLD_V; };
for (const k of WORLD_OBJ) loadWorld(k, i => { OBJ[k] = i; if (k === 'ex_boat') mirrorBoat(); if (k === 'ex_fence') fencePanel(); });
function mirrorBoat() { const i = OBJ.ex_boat, c = cnv(i.width, i.height), g = c.getContext('2d'); g.translate(i.width, 0); g.scale(-1, 1); g.drawImage(i, 0, 0); if (i.hd) c.hd = i.hd; OBJ.ex_boat_l = c; } // лодка у левого берега
mirrorBoat();
// пролёт забора — правая секция картинки с дырой, такими пролётами забор тянется вдоль края карты
function fencePanel() { const i = OBJ.ex_fence, hd = i.hd || 1, c = cnv(27 * hd, i.height), g = c.getContext('2d'); if (hd > 1) { g.drawImage(i, 106, 0, 53, 75, 0, 0, 53, 75); g.drawImage(i, 158, 0, 1, 75, 53, 0, 1, 75); } else for (let x = 0; x < 27; x += 9) g.drawImage(i, 0, 0, 9, i.height, x, 0, 9, i.height); if (hd > 1) c.hd = 2; OBJ.fence_panel = c; }
fencePanel();
// пролёт моста: настил и перила, от лестницы до края карты
OBJ.ex_deck = (() => {
  const c = cnv(40, 92), g = c.getContext('2d'); c.hd = 2; P(g, '#0f1013', 4, 0, 32, 92);
  for (let y = 0; y < 92; y++) for (let x = 5; x < 35; x++) P(g, y % 18 === 0 ? '#7f8a8c' : y % 18 === 1 ? '#3c4247' : (x + y) % 4 === 0 ? '#70797b' : hash(x >> 2, y >> 2) % 23 === 0 ? '#6d5a4c' : '#596165', x, y, 1, 1);
  for (const x of [0, 35]) { P(g, '#0f1013', x, 0, 5, 92); P(g, '#5b6468', x + 1, 0, 3, 92); P(g, '#a3adab', x + 1, 0, 1, 92); for (let y = 6; y < 92; y += 18) { P(g, '#0f1013', x, y, 5, 5); P(g, '#8a9594', x + 1, y + 1, 3, 3); } }
  return c;
})();
for (const k of WORLD_TEX) loadWorld(k, i => { WTEX[k] = i; if (k === 'brick_side') OBJ.depot = depotArt(); });
// с диска (file://) браузер не даёт читать точки картинок — тогда земля и стены рисуются кодом, как раньше
let _wready = null;
const worldReady = () => {
  if (_wready == null && WORLD_TEX.every(k => WTEX[k])) try { texData(WORLD_TEX[0]); _wready = true; } catch (e) { _wready = false; }
  return !!_wready;
};
const texData = k => WTEX[k].data || (WTEX[k].data = (() => { const i = WTEX[k], c = cnv(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); })());
for (const k of ['w_box0', 'w_box1', 'w_coal', 'w_btr', 'w_logs', 'w_flat']) loadWorld(k, i => OBJ[k] = i); // вагоны, tools/draw_wagons.py

// ---------- Депо ----------
// Локомотивное депо: 10 метров по фасаду, левые ворота открыты, в них заходит ветка и виден нос тепловоза; правые закрыты
function depotArt() {
  const W = 256, H = 196, c = cnv(W, H), g = c.getContext('2d'), B = WTEX.brick_side, R0 = 54; c.hd = 2;
  const LN = '#0f1013', box = (x, y, w, h, f) => { P(g, LN, x, y, w, h); P(g, f, x + 1, y + 1, w - 2, h - 2); };
  // крыша: ржавый профлист, световой фонарь посередине
  P(g, LN, 0, 8, W, R0); for (let x = 1; x < W - 1; x++) { const k = x % 8; P(g, k === 0 ? '#33363a' : k < 3 ? '#6d7276' : k < 6 ? '#575c60' : '#474b4f', x, 9, 1, R0 - 9); }
  for (let y = 9; y < R0; y++) for (let x = 1; x < W - 1; x++) { const n = vnoise(x / 13, y / 21 + 5) + (hash(x, y) % 20) / 160; if (n > .7) P(g, n > .84 ? 'rgba(104,58,34,.75)' : 'rgba(118,76,48,.45)', x, y, 1, 1); }
  for (const y of [24, 40]) { P(g, 'rgba(0,0,0,.4)', 1, y, W - 2, 1); P(g, 'rgba(255,255,255,.12)', 1, y + 1, W - 2, 1); }
  box(58, 0, 140, 26, '#4a4f53'); P(g, '#7d8386', 59, 1, 138, 3); P(g, '#2b2f33', 59, 4, 138, 1);
  for (let i = 0; i < 8; i++) { const x = 63 + i * 17; box(x, 7, 13, 15, ['#31464f', '#2a3c45', '#3a525b'][hash(i, 8) % 3]); P(g, 'rgba(190,215,220,.35)', x + 2, 9, 4, 1); P(g, 'rgba(190,215,220,.22)', x + 2, 10, 2, 5); P(g, LN, x + 6, 8, 1, 13); if (i === 2 || i === 5) P(g, '#0d1114', x + 7, 14, 5, 7); }
  P(g, 'rgba(0,0,0,.45)', 58, 26, 142, 3);
  // фасад
  P(g, LN, 0, R0, W, H - R0); if (B) { for (let y = R0 + 8; y < H; y += 60) for (let x = 0; x < W; x += 160) g.drawImage(B, 0, 6, 160, 60, x, y, 160, 60); } else P(g, '#6a3d30', 1, R0 + 8, W - 2, H - R0 - 9);
  P(g, 'rgba(20,14,12,.25)', 1, R0 + 8, W - 2, H - R0 - 9);
  const pil = x => { if (B) g.drawImage(B, 20, 6, 14, 60, x, R0 + 8, 14, 60), g.drawImage(B, 20, 6, 14, 60, x, R0 + 68, 14, 60); P(g, 'rgba(255,225,200,.10)', x, R0 + 8, 14, 134); P(g, 'rgba(255,240,220,.3)', x, R0 + 8, 1, 134); P(g, 'rgba(0,0,0,.5)', x + 13, R0 + 8, 2, 134); box(x - 2, H - 16, 18, 16, '#74777a'); P(g, '#94979a', x - 1, H - 15, 16, 2); };
  // ворота: проём 100x112
  const gate = x => { box(x - 5, H - 122, 110, 12, '#7d8082'); P(g, '#9b9e9f', x - 4, H - 121, 108, 2); P(g, 'rgba(0,0,0,.35)', x - 4, H - 113, 108, 2); P(g, LN, x, H - 110, 100, 110); };
  const G1 = 18, G2 = 138; gate(G1); gate(G2);
  { // открытые: темнота, нос тепловоза, рельсы внутрь
    const x = G1, y = H - 110; const d = g.createLinearGradient(0, y, 0, H); d.addColorStop(0, '#07080a'); d.addColorStop(.7, '#0d0f12'); d.addColorStop(1, '#24262a'); g.fillStyle = d; g.fillRect(x + 1, y, 98, 110);
    P(g, '#121b17', x + 25, y + 24, 50, 64); P(g, '#1a2720', x + 27, y + 26, 46, 60); P(g, '#23342a', x + 27, y + 26, 46, 2); P(g, '#0a1013', x + 31, y + 32, 17, 14); P(g, '#0a1013', x + 52, y + 32, 17, 14); P(g, '#2c4048', x + 32, y + 33, 7, 2); P(g, '#2c4048', x + 53, y + 33, 7, 2);
    P(g, '#7a2a20', x + 27, y + 56, 46, 5); P(g, '#a58a3a', x + 27, y + 61, 46, 2); for (const q of [31, 64]) { P(g, '#0d1210', x + q - 1, y + 66, 7, 7); P(g, '#c9b878', x + q, y + 67, 5, 5); P(g, '#efe6b8', x + q + 1, y + 68, 2, 2); }
    P(g, '#17191b', x + 23, y + 80, 54, 8); P(g, '#2b2e31', x + 23, y + 80, 54, 1); P(g, '#0c0d0f', x + 46, y + 78, 8, 9);
    for (let k = 0; k < 3; k++) { P(g, '#1d1712', x + 35, y + 91 + k * 7, 30, 4); P(g, '#2b2119', x + 35, y + 91 + k * 7, 30, 1); }
    for (const q of [42, 57]) { P(g, '#0c0d0e', x + q - 1, y + 88, 4, 22); P(g, '#4a3b31', x + q, y + 88, 2, 22); P(g, '#83888d', x + q, y + 96, 1, 14); }
    for (const [lx, s] of [[x - 1, 1], [x + 87, -1]]) { box(lx, y + 2, 14, 108, '#33463b'); P(g, '#48604f', s > 0 ? lx + 1 : lx + 12, y + 3, 1, 106); for (const q of [8, 52, 96]) P(g, '#1d2a23', lx + 1, y + q, 12, 3); P(g, 'rgba(0,0,0,.35)', s > 0 ? lx + 9 : lx + 1, y + 3, 4, 106); } // створки распахнуты
  }
  { // закрытые: две створки с раскосами
    const x = G2, y = H - 110;
    for (const lx of [x + 1, x + 50]) { box(lx, y + 1, 49, 109, '#3c5245'); for (let i = 1; i < 6; i++) { P(g, 'rgba(0,0,0,.35)', lx + i * 8, y + 2, 1, 107); P(g, 'rgba(255,255,255,.07)', lx + i * 8 + 1, y + 2, 1, 107); }
      for (const q of [5, 52, 99]) { P(g, '#28382f', lx + 1, y + q, 47, 6); P(g, '#5c7565', lx + 1, y + q, 47, 1); } for (let i = 0; i < 41; i++) { P(g, '#28382f', lx + 4 + i, y + 11 + i, 4, 1); P(g, '#5c7565', lx + 4 + i, y + 11 + i, 1, 1); P(g, '#28382f', lx + 41 - i, y + 58 + i, 4, 1); P(g, '#5c7565', lx + 41 - i, y + 58 + i, 1, 1); } }
    for (let j = 0; j < 109; j++) for (let i = 1; i < 99; i++) if (vnoise((x + i) / 9, j / 14 + 30) > .76) P(g, 'rgba(110,62,36,.5)', x + i, y + j, 1, 1);
    P(g, '#9aa0a2', x + 43, y + 62, 3, 9); P(g, '#9aa0a2', x + 54, y + 62, 3, 9); P(g, '#1b1c1e', x + 45, y + 66, 10, 3);
    for (let i = 0; i < 98; i++) for (let j = 0; j < 5; j++) P(g, ((i + j) >> 2) & 1 ? '#b08a2c' : '#1c1c1c', x + 1 + i, H - 6 + j, 1, 1);
  }
  pil(1); pil(121); pil(241);
  // карниз, вывеска, номера, фонарь над открытыми воротами
  box(0, R0, W, 9, '#85888a'); P(g, '#a9acad', 1, R0 + 1, W - 2, 2); P(g, 'rgba(0,0,0,.4)', 1, R0 + 9, W - 2, 3);
  const F = { 'Д': ['01110', '01010', '01010', '01010', '01010', '11111', '10001'], 'Е': ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], 'П': ['11111', '10001', '10001', '10001', '10001', '10001', '10001'], 'О': ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'], '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'] };
  const text = (t, x, y, k, col) => { for (const ch of t) { F[ch].forEach((r, j) => [...r].forEach((b, i) => b === '1' && P(g, col, x + i * k, y + j * k, k, k))); x += 6 * k; } };
  box(98, R0 + 1, 60, 22, '#24435e'); P(g, '#d5d8d2', 100, R0 + 3, 56, 1); P(g, '#d5d8d2', 100, R0 + 19, 56, 1); text('ДЕПО', 105, R0 + 5, 2, '#e8eae4');
  for (const [t, x] of [['1', G1 + 44], ['2', G2 + 44]]) { box(x, H - 125, 12, 15, '#d5d2c4'); text(t, x + 4, H - 121, 1, '#22252a'); }
  P(g, LN, G1 + 70, H - 131, 10, 8); P(g, '#4fae57', G1 + 71, H - 129, 8, 5); P(g, '#b7f0b0', G1 + 73, H - 128, 3, 2);
  P(g, 'rgba(255,255,255,.14)', 1, R0 + 9, 1, H - R0 - 10); P(g, LN, 0, R0, 1, H - R0); P(g, LN, W - 1, R0, 1, H - R0); P(g, LN, 0, H - 1, G1, 1); P(g, LN, G1 + 100, H - 1, W - G1 - 100, 1);
  return c;
}
OBJ.depot = depotArt();

// ---------- Земля ----------
const GTEX = { '.': 'g_asphalt', '~': 'g_asphalt', ',': 'g_dirt', '"': 'g_grass', '_': 'g_floor' };
// вода: ступеньки тона и тонкие гребни волн
const WATER = ['#142833', '#182e3b', '#1c3543', '#213d4c', '#284756', '#5b7f8c'].map(hx);
function waterHD(X, Y) {
  const n = vnoise(X / 26 + vnoise(X / 40, Y / 18) * 3, Y / 8) * .65 + vnoise(X / 9, Y / 4 + 40) * .35;
  return Math.abs(n - .6) < .012 && vnoise(X / 30 + 9, Y / 30) > .56 ? WATER[5] : WATER[Math.max(0, Math.min(4, n * 7 - 1 | 0))];
}
// щебень: камешки в сетке 4x4 точки, свет слева сверху, между ними тень
function gravelHD(X, Y) {
  const S = 5; let best = 99, h = 0, bx = 0, by = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const cx = (X / S | 0) + i, cy = (Y / S | 0) + j, k = hash(cx + 999, cy + 333), dx = X - (cx + (k & 15) / 16) * S, dy = Y - (cy + (k >> 4 & 15) / 16) * S, d = dx * dx + dy * dy;
    if (d < best) { best = d; h = k; bx = dx; by = dy; }
  }
  const v = best > 7 ? 38 : 74 + (h >> 8 & 31) - (bx + by) * 5; return [v, v * .96, v * .89];
}
// рельсы: шпалы с торцами и две блестящие нитки (g — в точках картинки)
function railsHD(g, y, W) {
  for (let x = 0; x < W; x += 13) {
    const c = ['#3a2c1f', '#33271c', '#41311f'][hash(x, y) % 3], o = hash(x, y + 1) % 3; P(g, 'rgba(0,0,0,.4)', x + 1, y + 3 + o, 7, 28); P(g, '#15110d', x, y + 1 + o, 7, 28); P(g, c, x + 1, y + 2 + o, 5, 26); P(g, 'rgba(255,220,180,.13)', x + 1, y + 2 + o, 1, 26);
    for (let k = 0; k < 5; k++) P(g, 'rgba(0,0,0,.25)', x + 2 + hash(x, k) % 4, y + 3 + hash(k, x) % 22, 1, 4);
  }
  for (const r of [7, 22]) {
    P(g, 'rgba(0,0,0,.45)', 0, y + r + 4, W, 2); P(g, '#121314', 0, y + r - 1, W, 5); P(g, '#a6abb0', 0, y + r, W, 1); P(g, '#6d6259', 0, y + r + 1, W, 1); P(g, '#4a3b31', 0, y + r + 2, W, 1);
    for (let x = 0; x < W; x += 13) { P(g, '#5b5f63', x + 2, y + r - 2, 3, 1); P(g, '#2a2c2e', x + 2, y + r + 4, 3, 1); }
  }
}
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
// ветка в депо: щебень, шпалы поперёк хода и две нитки (g — в пикселях мира)
function drawSpur(g, sp) {
  const L = spurPath(sp), nx = p => -Math.sin(p.a), ny = p => Math.cos(p.a);
  const line = (o, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const p of L) g.lineTo(p.x + nx(p) * o, p.y + ny(p) * o); g.stroke(); };
  for (let i = 3; i < L.length; i += 6.5) { const p = L[i | 0]; g.save(); g.translate(p.x, p.y); g.rotate(p.a); P(g, 'rgba(0,0,0,.4)', -1.2, -7, 3.6, 15); P(g, '#15110d', -1.7, -7.5, 3.5, 14.5); P(g, ['#3a2c1f', '#33271c', '#41311f'][hash(i | 0, 3) % 3], -1.2, -7, 2.5, 13.5); g.restore(); }
  for (const o of [-3.7, 3.7]) { line(o + .8, 1.6, 'rgba(0,0,0,.45)'); line(o, 2.4, '#121314'); line(o + .3, 1.4, '#4a3b31'); line(o - .4, .6, '#a6abb0'); }
}
// пиксели земли, 2 точки на пиксель мира; вода и щебень считаются кодом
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
    if (side && !d) { P(g, HD_LINE, 13, 6, 6, 26 + F); P(g, '#565d62', 14, 6, 4, 26 + F); P(g, '#7d848a', 14, 6, 1, 26 + F); for (let y = 8; y < 32 + F; y += 4) P(g, '#6f767b', 15, y, 2, 1); }
    if (flat) {
      g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, 32 + F); g.clip();
      g.lineWidth = 1; g.strokeStyle = 'rgba(150,158,164,.6)'; g.beginPath(); for (let x = -64; x < 64; x += 8) { g.moveTo(x, 10); g.lineTo(x + F + 22, F + 32); g.moveTo(x + 32, 10); g.lineTo(x + 32 - F - 22, F + 32); } g.stroke();
      P(g, '#3f4448', 0, 6, 32, 4); P(g, '#8a9096', 0, 6, 32, 2); P(g, '#5f6469', 0, H, 32, 3); g.restore();
    }
    const px = side ? 13 : 0; // столбы: в ряду вдоль экрана через клетку, в ряду сверху вниз через три, и всегда на углах и концах
    if (side ? flat || u || d || !ay : tx % 2 === 0 || l) { P(g, HD_LINE, px, 3, 6, 29 + F); P(g, '#6a7075', px + 1, 4, 4, 27 + F); P(g, '#9aa0a5', px + 1, 4, 1, 27 + F); if (side) P(g, '#b4babe', px + 1, 4, 4, 2); }
    if (!side && r) { P(g, HD_LINE, 26, 3, 6, 29 + F); P(g, '#6a7075', 27, 4, 4, 27 + F); P(g, '#9aa0a5', 27, 4, 1, 27 + F); }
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
      P(g, HD_LINE, 2, 32, 28, F); P(g, '#4b545a', 4, 34, 24, F - 2); P(g, '#5f6a70', 4, 34, 24, 1); P(g, '#5f6a70', 4, 34, 1, F - 2); P(g, '#363d42', 15, 34, 2, F - 2);
      for (let y = 38; y < 30 + F; y += 6) { P(g, '#3f474c', 6, y, 8, 1); P(g, '#3f474c', 18, y, 8, 1); } P(g, '#a8adb0', 18, 44, 5, 2); P(g, '#7a4a2c', 5, 28 + F, 4, 3); P(g, '#7a4a2c', 24, 40, 2, 5);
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

// Тайник для свёртка: выбитые из стены кирпичи, крестик мелом, вынутые кирпичи на земле. Верхние 28 точек ложатся ровно на лицо стены
for (const on of [0, 1]) {
  const c = cnv(64, 38), g = c.getContext('2d'); c.hd = 2;
  const brick = (x, y, w, col) => { P(g, HD_LINE, x - 1, y - 1, w + 2, 7); P(g, col, x, y, w, 5); P(g, 'rgba(255,225,190,.3)', x, y, w, 1); P(g, 'rgba(0,0,0,.35)', x, y + 4, w, 1); };
  const rows = [[24, 16], [20, 25], [22, 24], [19, 26]]; // ряды кладки: край дыры идёт ступеньками
  rows.forEach(([x, w], i) => { const y = 3 + i * 6; P(g, HD_LINE, x - 6, y - 1, w + 12, 7); P(g, ['#9a5a44', '#84493a'][i & 1], x - 5, y, w + 10, 5); P(g, 'rgba(255,225,190,.28)', x - 5, y, w + 10, 1); });
  rows.forEach(([x, w], i) => P(g, '#050506', x, 3 + i * 6 - (i ? 1 : 0), w, 6));
  P(g, '#3a221b', 20, 23, 24, 3); P(g, '#5c382c', 20, 25, 24, 1);                       // дно ниши
  if (on) { P(g, HD_LINE, 23, 9, 19, 15); P(g, '#b8925a', 24, 10, 17, 13); P(g, '#d8b47a', 24, 10, 17, 2); P(g, '#8a6a3e', 24, 21, 17, 2); P(g, '#8a3a2a', 32, 10, 2, 13); P(g, '#8a3a2a', 24, 15, 17, 1); brick(20, 21, 11, '#9a5a44'); }
  for (let i = 0; i < 11; i++) for (const [x, y] of [[2 + i, 8 + i], [12 - i, 8 + i]]) if (hash(x, y) % 7) P(g, '#ece8dc', x, y, 2, 2); // крестик мелом
  if (!on) brick(21, 31, 11, '#9a5a44'); brick(35, 32, 11, '#84493a'); brick(38, 27, 11, '#a5624a');
  for (const [x, y] of [[16, 33], [33, 30], [50, 34], [52, 31], [18, 36]]) P(g, '#7a4a3a', x, y, 2, 1);
  OBJ['q_cache' + (on ? '_on' : '')] = c;
}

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
  for (const f of [1, .85, .7, .55]) {
    const c = cnv(m.w * T * 2, m.h * T * 2), q = c.getContext('2d'); q.scale(2, 2);
    for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
      const b = m.block[ty * m.w + tx]; if (!b || !BLK[b] || b === 'fence') continue;
      const l = BLK[b].h * .5 * f, e = l * .7, x = tx * T, y = ty * T; q.beginPath(); q.moveTo(x, y); q.lineTo(x + T, y); q.lineTo(x + T + l, y + e); q.lineTo(x + T + l, y + T + e); q.lineTo(x + l, y + T + e); q.lineTo(x, y + T); q.fill();
    }
    g.globalAlpha = .11; g.drawImage(c, 0, 0, m.w * T, m.h * T); g.globalAlpha = 1;
  }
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
