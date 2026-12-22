// Процедурный пиксель-арт: все спрайты рисуются кодом при старте, файлов картинок нет.
const T = 16;

function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
// детерминированный ГСЧ (mulberry32)
function R(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0; }
function hx(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
function sh(c, f) { return '#' + hx(c).map(v => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join(''); }
function P(g, col, x, y, w = 1, h = 1) { g.fillStyle = col; g.fillRect(x, y, w, h); }
function disc(g, cx, cy, r, col) { g.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }

// тёмная обводка вокруг непрозрачных пикселей
function rim(c, k = 0.32) {
  const g = c.getContext('2d'), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H), a = d.data, L = [184, 200, 216];
  const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 0, hit = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (op(x, y) && (!op(x, y - 1) || !op(x - 1, y))) hit.push((y * W + x) * 4);
  for (const i of hit) for (let j = 0; j < 3; j++) a[i + j] += (L[j] - a[i + j]) * k;
  g.putImageData(d, 0, 0); return c;
}
function outline(c, col = '#0f1011') {
  const g = c.getContext('2d'), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H), a = d.data, [r, gg, b] = hx(col), o = [];
  const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!op(x, y) && (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1))) o.push(y * W + x);
  for (const i of o) { a[i * 4] = r; a[i * 4 + 1] = gg; a[i * 4 + 2] = b; a[i * 4 + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
}
// белая копия спрайта для вспышки попадания
function whiteOf(c) { const w = cnv(c.width, c.height), g = w.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; P(g, '#ffffff', 0, 0, c.width, c.height); return w; }

// ---------- Персонажи ----------
const LOOKS = {
  // оператор: балаклава и активные наушники; шлем — отдельный предмет, см. HELMS
  player: { side: true, mask: '#3c403c', ears: '#23262a', skin: '#c4956c', top: '#8f7d58', camo: '#6b5f40', camo2: '#a8966c', strap: '#4a4630', glove: '#2a2c2c', pants: '#85744f', knee: '#3a3a30', boots: '#4a3a28' },
  bandits: [
    { mask: '#1d1d1f', skin: '#c4956c', top: '#25335c', stripe: '#d8d8d8', pants: '#25335c', boots: '#1c1c1c' },
    { mask: '#1d1d1f', skin: '#b88a64', top: '#1e1e22', stripe: '#c83a3a', pants: '#1e1e22', boots: '#1c1c1c' },
    { hair: '#2a2018', cap: '#3a3a3a', skin: '#c4956c', top: '#4a3426', pants: '#2e2e36', boots: '#1c1c1c' },
    { mask: '#3a4a2a', skin: '#b88a64', top: '#5a5a40', camo: '#46462f', pants: '#3a3a30', boots: '#24221e' },
    { hair: '#8a6a3a', skin: '#c4956c', top: '#6a6a6e', stripe: '#3a3a40', pants: '#2a3a5a', boots: '#1c1c1c' },
    { mask: '#5a2a20', skin: '#c4956c', top: '#3a2a22', camo: '#2a1e18', pants: '#2e2e30', boots: '#1a1a1a' },
    { cap: '#c8a24a', hair: '#1a1410', skin: '#b88a64', top: '#2a4a3a', stripe: '#e0e0e0', pants: '#1e1e22', boots: '#1c1c1c' },
    { helmet: '#3a3a36', skin: '#c4956c', top: '#4a4a40', camo: '#3a3a32', pants: '#3a3a32', boots: '#1c1c1c', goggles: '#1a1a1a' },
  ],
  kira: { hair: '#b8522a', long: true, ears: '#23262a', skin: '#d8a888', top: '#3e5238', strap: '#5a4a34', pants: '#3a3a40', boots: '#2a2018' },
  shmel: { hair: '#c89a4a', skin: '#d0a07a', top: '#5a6048', camo: '#454a36', strap: '#e8e4d8', pants: '#4a4a3c', boots: '#2a2018' },
  boss: { hair: '#1a1410', cap: '#151515', skin: '#c4956c', top: '#18181b', stripe: '#2c2c30', pants: '#222226', boots: '#111', chain: true },
  bosses: {
    forest:   { hair: '#5a4020', cap: '#3a4a2a', skin: '#b88a64', top: '#4a5a30', camo: '#33401f', pants: '#3a4228', boots: '#24221e' },
    city:     { hair: '#141414', cap: '#141414', skin: '#c4956c', top: '#8a2420', stripe: '#1a1a1a', pants: '#1e1e22', boots: '#111', chain: true },
    port:     { hair: '#3a2a1a', cap: '#1e2a44', skin: '#c88f68', top: '#d8d8d8', tel: '#25335c', stripe: '#25335c', pants: '#25335c', boots: '#1a1a1a' },
    military: { helmet: '#4a5a3a', skin: '#c4956c', top: '#56603f', camo: '#3c4430', vest: '#2e3426', vest2: '#40482f', pants: '#4a5038', boots: '#1c1a16', goggles: '#1a1d20' },
    rail:     { hair: '#2a2018', cap: '#2a2a2e', skin: '#c4956c', top: '#2c3440', vest: '#d0702a', vest2: '#e0a040', pants: '#2c3440', boots: '#1a1a1a' },
    mall:     { hair: '#0e0e0e', skin: '#d0a07a', top: '#2a2a30', stripe: '#c8c8cc', pants: '#2a2a30', boots: '#0c0c0c', chain: true },
    grom:     { hair: '#6a6a68', skin: '#b88a64', top: '#6a6048', camo: '#4e4634', vest: '#1e2024', vest2: '#a8261f', pants: '#4e4634', boots: '#1a1a1a' },
  },
  // охрана боссов: у каждой банды своя форма
  guards: {
    zone: [ // братва Бригадира: кожанки, цепи, коротко стриженные
      { hair: '#1a1410', skin: '#c4956c', top: '#2a1e18', stripe: '#3a2a20', pants: '#1e1e22', boots: '#111', chain: true },
      { hair: '#2a2018', skin: '#b88a64', top: '#1c1612', pants: '#25335c', stripe: '#d8d8d8', boots: '#111', chain: true },
    ],
    city: [ // «масти» Валета: чёрное с красным, балаклавы
      { mask: '#141414', skin: '#c4956c', top: '#141416', stripe: '#a8261f', pants: '#141416', boots: '#0c0c0c' },
      { hair: '#141414', cap: '#8a2420', skin: '#b88a64', top: '#1a1a1e', stripe: '#8a2420', pants: '#1a1a1e', boots: '#0c0c0c' },
    ],
    port: [ // морячки Боцмана: тельняшки, вязаные шапки, бушлатные штаны
      { cap: '#1e2a44', hair: '#3a2a1a', skin: '#c88f68', top: '#e4e4e0', tel: '#25335c', pants: '#1e2a44', boots: '#141414' },
      { hair: '#6a4a2a', skin: '#c4956c', top: '#e4e4e0', tel: '#25335c', pants: '#2a2a30', boots: '#141414' },
      { cap: '#141418', hair: '#1a1410', skin: '#b88a64', top: '#e4e4e0', tel: '#25335c', pants: '#1e2a44', boots: '#141414' },
    ],
    military: [ // солдаты Полковника: камуфляж, каски, очки
      { helmet: '#4a5a3a', skin: '#c4956c', top: '#5a6440', camo: '#3a4228', camo2: '#7a7450', pants: '#5a6440', boots: '#1c1a16', goggles: '#1a1d20' },
      { cap: '#4a5236', skin: '#b88a64', top: '#5a6440', camo: '#3a4228', camo2: '#7a7450', pants: '#5a6440', boots: '#1c1a16' },
    ],
    rail: [ // путейцы Машиниста: оранжевые сигнальные жилеты
      { hair: '#2a2018', cap: '#e07a2a', skin: '#c4956c', top: '#2c3440', vest: '#d0702a', vest2: '#e0c040', pants: '#2c3440', boots: '#1a1a1a' },
      { hair: '#5a4020', skin: '#b88a64', top: '#2c3440', vest: '#d0702a', vest2: '#e0c040', pants: '#2c3440', boots: '#1a1a1a' },
    ],
    mall: [ // ЧОП Хозяина: чёрная форма с жёлтой нашивкой
      { hair: '#0e0e0e', cap: '#16161a', skin: '#c4956c', top: '#1e1e24', badge: '#e0b84a', pants: '#1e1e24', boots: '#0c0c0c' },
      { hair: '#3a2a1a', skin: '#d0a07a', top: '#1e1e24', badge: '#e0b84a', pants: '#1e1e24', boots: '#0c0c0c', goggles: '#141414' },
    ],
    grom: [ // наёмники Грома: серая форма, чёрные разгрузки, балаклавы
      { mask: '#24262a', skin: '#c4956c', top: '#5a5c5e', camo: '#434548', vest: '#1a1c20', vest2: '#2e3034', pants: '#434548', boots: '#111' },
      { mask: '#1a1a1c', skin: '#b88a64', top: '#4c4e52', camo: '#3a3c40', vest: '#1a1c20', vest2: '#a8261f', pants: '#3a3c40', boots: '#111' },
    ],
  },
};

// шлемы на герое: c — купол, spot — пятна чехла, eq — что закреплено спереди
const HELMS = {
  helm0: { c: '#d8702a', eq: 'ridge' },
  helm1: { c: '#5a6448' },
  helm2: { c: '#66704a', spot: '#454d31', eq: 'goggles' },
  helm3: { c: '#9a855a', spot: '#776644', eq: 'nvg' },
  helm4: { c: '#7d8890', eq: 'visor' },
};
function drawHelm(g, h, back) { // поверх головы: x 4–12, y 0–3
  P(g, h.c, 5, 0, 6, 1); P(g, h.c, 4, 1, 8, 3); P(g, sh(h.c, 1.3), 5, 0, 4, 1); P(g, sh(h.c, 0.65), 4, 3, 8, 1);
  if (h.spot) for (const [x, y] of [[5, 1], [9, 1], [7, 2], [10, 2]]) P(g, h.spot, x, y, 2, 1);
  if (h.eq === 'ridge') { P(g, sh(h.c, 1.45), 7, 0, 2, 3); if (!back) P(g, sh(h.c, 0.8), 4, 3, 9, 1); return; }
  if (h.eq === 'visor') { // «Алтын»: закрывает всю голову, спереди забрало со стеклом
    P(g, h.c, 4, 1, 8, 7); P(g, sh(h.c, 1.3), 5, 1, 4, 1); P(g, sh(h.c, 0.7), 4, 7, 8, 1); P(g, sh(h.c, 0.75), 4, 5, 1, 2);
    if (back) P(g, sh(h.c, 0.8), 5, 4, 6, 1); else { P(g, sh(h.c, 0.8), 6, 2, 6, 1); P(g, '#101418', 6, 3, 6, 2); P(g, '#5f8ea8', 7, 3, 2, 1); P(g, sh(h.c, 0.6), 8, 6, 3, 1); }
    return;
  }
  if (back) { P(g, sh(h.c, 0.8), 5, 4, 6, 1); if (h.eq) P(g, '#22252a', 7, 2, 2, 2); return; }
  if (h.eq === 'goggles') { P(g, '#1e2124', 4, 2, 8, 1); P(g, '#1e2124', 6, 1, 5, 2); P(g, '#7fa6b8', 7, 1, 1, 1); P(g, '#4d6c7c', 8, 1, 2, 1); }
  if (h.eq === 'nvg') { P(g, '#1c1f22', 8, 0, 3, 2); P(g, '#5fd08a', 10, 1, 1, 1); P(g, '#1c1f22', 8, 2, 1, 1); }
}

function humanFrame(L, back, frame, seed, noArms) {
  const c = cnv(18, 22), g = c.getContext('2d'); g.translate(1, 1);
  const r = R(seed);
  const lL = frame === 1 ? 1 : 0, rL = frame === 2 ? 1 : 0;
  P(g, L.pants, 5, 14, 3, 5 - lL); P(g, L.pants, 8, 14, 3, 5 - rL);
  P(g, L.boots, 5, 18 - lL, 3, 2); P(g, L.boots, 8, 18 - rL, 3, 2);
  P(g, L.top, 4, 8, 8, 7);
  const aL = frame === 2 ? 1 : 0, aR = frame === 1 ? 1 : 0;
  P(g, L.top, 2, 9 - aL, 2, 5); P(g, L.top, 12, 9 - aR, 2, 5);
  P(g, L.glove || L.skin, 2, 14 - aL, 2, 1); P(g, L.glove || L.skin, 12, 14 - aR, 2, 1);
  if (L.camo) for (let i = 0; i < 7; i++) P(g, L.camo, 4 + (r() * 7 | 0), 8 + (r() * 6 | 0), 2, 1);
  if (L.camo2) { // пятнистый камуфляж: второй цвет на торсе, руках и штанах
    for (let i = 0; i < 6; i++) P(g, L.camo2, 4 + (r() * 7 | 0), 8 + (r() * 6 | 0), 2, 1);
    P(g, L.camo2, 2, 10 - aL, 2, 1); P(g, L.camo2, 12, 12 - aR, 2, 1); P(g, L.camo, 2, 12 - aL, 1, 1); P(g, L.camo, 13, 10 - aR, 1, 1);
    P(g, L.camo2, 5, 15, 2, 1); P(g, L.camo, 6, 17 - lL, 2, 1); P(g, L.camo, 8, 15, 2, 1); P(g, L.camo2, 9, 17 - rL, 2, 1);
  }
  if (L.knee) { P(g, L.knee, 5, 16 - lL, 2, 1); P(g, L.knee, 9, 16 - rL, 2, 1); }
  if (L.tel) { // тельняшка: поперечные полосы через грудь и рукава
    for (let y = 9; y < 14; y += 2) P(g, L.tel, 4, y, 8, 1);
    for (let y = 9; y < 13; y += 2) { P(g, L.tel, 2, y - aL, 2, 1); P(g, L.tel, 12, y - aR, 2, 1); }
  }
  if (L.badge && !back) P(g, L.badge, 9, 9, 2, 1), P(g, sh(L.badge, 0.7), 9, 10, 2, 1);
  if (L.stripe) { P(g, L.stripe, 2, 9 - aL, 1, 5); P(g, L.stripe, 13, 9 - aR, 1, 5); P(g, L.stripe, 5, 14, 1, 4 - lL); P(g, L.stripe, 10, 14, 1, 4 - rL); if (!back) P(g, sh(L.top, 1.5), 7, 8, 1, 7); }
  if (L.vest) { P(g, L.vest, 4, 9, 8, 5); P(g, sh(L.vest, 1.2), 4, 9, 8, 1); if (!back) { P(g, L.vest2, 5, 11, 2, 2); P(g, L.vest2, 9, 11, 2, 2); P(g, L.vest2, 7, 11, 2, 2); } else P(g, L.vest2, 5, 10, 6, 3); }
  if (L.strap) { // разгрузка: лямки и подсумки
    if (back) { P(g, L.strap, 5, 8, 1, 5); P(g, L.strap, 10, 8, 1, 5); P(g, L.strap, 6, 10, 4, 1); }
    else { P(g, L.strap, 5, 8, 1, 3); P(g, L.strap, 10, 8, 1, 3); P(g, L.strap, 4, 11, 8, 3); for (const x of [5, 7, 9]) P(g, sh(L.strap, 1.5), x, 11, 1, 2); }
  }
  P(g, '#26231e', 4, 14, 8, 1);
  P(g, L.skin, 5, 2, 6, 6); P(g, sh(L.skin, 0.8), 5, 7, 6, 1);
  if (back) P(g, L.mask || L.hair || L.helmet || L.skin, 5, 2, 6, 6);
  else if (L.mask) { P(g, L.mask, 5, 2, 6, 6); P(g, L.skin, 6, 4, 4, 1); P(g, '#151515', 6, 4, 1, 1); P(g, '#151515', 9, 4, 1, 1); }
  else { P(g, '#151515', 6, 4, 1, 1); P(g, '#151515', 9, 4, 1, 1); if (L.hair) P(g, L.hair, 5, 2, 6, 1); P(g, sh(L.skin, 0.75), 7, 6, 2, 1); }
  if (L.goggles && !back) P(g, L.goggles, 5, 4, 6, 1), P(g, '#6c8aa0', 6, 4, 1, 1);
  if (L.helmet) { P(g, L.helmet, 4, 1, 8, 3); P(g, L.helmet, 5, 0, 6, 1); P(g, sh(L.helmet, 1.3), 5, 1, 3, 1); P(g, sh(L.helmet, 0.7), 4, 3, 8, 1); }
  if (L.cap) { P(g, L.cap, 4, 1, 8, 2); P(g, L.cap, 5, 0, 6, 1); if (!back) P(g, sh(L.cap, 0.7), 4, 3, 8, 1); }
  if (L.side && L.mask) { // балаклава: взгляд в сторону прицела, а не в камеру
    P(g, L.mask, 6, 1, 4, 1); P(g, sh(L.mask, 1.35), 6, 1, 3, 1); P(g, sh(L.mask, 0.75), 5, 7, 6, 1);
    if (!back) { P(g, L.mask, 5, 2, 6, 3); P(g, L.skin, 6, 4, 5, 1); P(g, '#151515', 7, 4, 1, 1); P(g, '#151515', 9, 4, 1, 1); P(g, sh(L.mask, 1.25), 8, 5, 2, 1); }
  }
  if (L.long) { P(g, L.hair, 5, 1, 6, 2); P(g, sh(L.hair, 1.25), 6, 1, 3, 1); P(g, L.hair, 4, 2, 1, 7); P(g, L.hair, 11, 2, 1, 7); if (back) P(g, sh(L.hair, 0.85), 5, 7, 6, 3); }
  if (L.ears) { // наушники: дуга через темя и чашки
    if (!L.helm) { P(g, L.ears, 5, 1, 1, 2); P(g, L.ears, 6, 0, 4, 1); P(g, L.ears, 10, 1, 1, 2); }
    P(g, L.ears, 4, 3, 2, 3); P(g, '#8a7a54', 4, 4, 1, 1); if (back) { P(g, L.ears, 10, 3, 2, 3); P(g, '#8a7a54', 11, 4, 1, 1); }
  }
  if (L.helm) drawHelm(g, HELMS[L.helm], back);
  if (L.beard && !back) { // седые брови, усы и борода
    P(g, sh(L.beard, 1.12), 6, 3, 1, 1); P(g, sh(L.beard, 1.12), 9, 3, 1, 1); P(g, L.beard, 5, 6, 6, 2); P(g, sh(L.beard, 1.12), 6, 6, 4, 1); P(g, '#7a5a40', 7, 7, 2, 1); P(g, sh(L.beard, 0.88), 6, 8, 4, 1);
  }
  if (L.ushanka) { P(g, L.ushanka, 5, 0, 6, 1); P(g, L.ushanka, 4, 1, 8, 1); P(g, L.fur, 4, 2, 8, 1); P(g, L.ushanka, 3, 3, 2, 3); P(g, L.ushanka, 11, 3, 2, 3); if (!back) P(g, '#c8a24a', 7, 1, 2, 1); }
  if (L.chain && !back) { P(g, '#e0b84a', 6, 8, 4, 1); P(g, '#e0b84a', 7, 9, 2, 1); }
  if (noArms) { g.clearRect(0, 11, 4, 5); g.clearRect(12, 11, 4, 5); } // остаются только плечи
  return outline(rim(c));
}
// набор кадров: front/back x [стоит, шаг1, шаг2], труп, белые копии
function makeCharSprites(L, seed) {
  const s = { front: [0, 1, 2].map(f => humanFrame(L, false, f, seed)), back: [0, 1, 2].map(f => humanFrame(L, true, f, seed)) };
  s.whiteF = whiteOf(s.front[0]); s.whiteB = whiteOf(s.back[0]);
  // с оружием: тело без рук, руки рисует drawArm в game.js — от плеча до ствола
  const armed = s.armed = { front: [0, 1, 2].map(f => humanFrame(L, false, f, seed, true)), back: [0, 1, 2].map(f => humanFrame(L, true, f, seed, true)) };
  armed.whiteF = whiteOf(armed.front[0]); armed.whiteB = whiteOf(armed.back[0]); s.look = L; s.seed = seed;
  const d = cnv(22, 18), g = d.getContext('2d'); g.translate(11, 9); g.rotate(-Math.PI / 2); g.drawImage(s.front[0], -9, -11); s.dead = d;
  return s;
}

// тот же персонаж в шлеме id: свою каску, кепку и очки прячем. Наборы кадров рисуются один раз
const _helmed = new Map();
function withHelm(spr, id) {
  if (!id) return spr;
  let m = _helmed.get(spr); if (!m) _helmed.set(spr, m = {});
  return m[id] || (m[id] = makeCharSprites({ ...spr.look, helmet: undefined, cap: undefined, goggles: undefined, helm: id }, spr.seed));
}
// с трупа сняли шлем: голова без каски и того, что было на ней; маска остаётся, без маски видны волосы
const _bare = new Map();
function bareHead(spr) {
  if (!_bare.has(spr)) _bare.set(spr, makeCharSprites({ ...spr.look, hair: spr.look.hair || '#2a2018', helmet: undefined, cap: undefined, goggles: undefined, helm: undefined }, spr.seed));
  return _bare.get(spr);
}

// ---------- Оружие (смотрит вправо, рукоять около x=2) ----------
const GUNS = {};
(function () {
  let c = cnv(8, 4), g = c.getContext('2d');
  P(g, '#2b2d30', 0, 0, 8, 2); P(g, '#45484c', 1, 0, 6, 1); P(g, '#3a2c22', 1, 2, 2, 2); GUNS.pm = c;
  c = cnv(17, 6); g = c.getContext('2d');
  P(g, '#2c2c2e', 0, 1, 4, 2); P(g, '#1e1e20', 0, 3, 2, 1); P(g, '#232528', 4, 0, 7, 3); P(g, '#3a3d41', 4, 0, 7, 1);
  P(g, '#343436', 9, 1, 4, 2); P(g, '#18191b', 13, 1, 4, 1); P(g, '#2a2b2e', 7, 3, 2, 2); P(g, '#2a2b2e', 8, 5, 2, 1); P(g, '#1e1e20', 5, 3, 1, 2); GUNS.ak74 = c;
  c = cnv(18, 4); g = c.getContext('2d');
  P(g, '#6e4a2c', 0, 1, 6, 2); P(g, '#5a3a20', 0, 3, 3, 1); P(g, '#5c6066', 6, 0, 3, 3); P(g, '#2a2a2c', 9, 0, 9, 1); P(g, '#38383b', 9, 1, 9, 1); P(g, '#7a5232', 9, 2, 4, 1); GUNS.toz = c;
  c = cnv(12, 5); g = c.getContext('2d');
  P(g, '#3a3d41', 0, 0, 6, 1); P(g, '#2a2b2e', 2, 0, 8, 3); P(g, '#45484c', 3, 0, 6, 1); P(g, '#18191b', 10, 1, 2, 1); P(g, '#232528', 6, 3, 2, 2); P(g, '#2a2b2e', 3, 3, 2, 2); GUNS.kedr = c;
  c = cnv(20, 4); g = c.getContext('2d');
  P(g, '#7a4c2c', 0, 1, 10, 2); P(g, '#5a3620', 0, 3, 3, 1); P(g, '#2a2b2e', 7, 0, 6, 2); P(g, '#45484c', 8, 0, 4, 1); P(g, '#8a5a34', 10, 1, 6, 2); P(g, '#18191b', 13, 0, 7, 1); P(g, '#2a2b2e', 9, 3, 2, 1); GUNS.sks = c;
  c = cnv(17, 6); g = c.getContext('2d');
  P(g, '#9a6234', 0, 1, 4, 2); P(g, '#7a4c2c', 0, 3, 2, 1); P(g, '#2a2b2e', 4, 0, 7, 3); P(g, '#45484c', 4, 0, 7, 1);
  P(g, '#9a6234', 9, 1, 4, 2); P(g, '#18191b', 13, 1, 4, 1); P(g, '#6a2a20', 7, 3, 2, 2); P(g, '#6a2a20', 8, 5, 2, 1); P(g, '#3a2c22', 5, 3, 1, 2);
  GUNS.akm = c;
  c = cnv(10, 4); g = c.getContext('2d'); // АПС
  P(g, '#2b2d30', 0, 0, 10, 2); P(g, '#45484c', 1, 0, 8, 1); P(g, '#3a2c22', 1, 2, 2, 2); P(g, '#2b2d30', 4, 2, 1, 1); GUNS.aps = c;
  c = cnv(20, 5); g = c.getContext('2d'); // МР-133
  P(g, '#1e1f22', 0, 1, 5, 2); P(g, '#1e1f22', 0, 3, 2, 1); P(g, '#2a2b2e', 5, 0, 5, 3); P(g, '#45484c', 5, 0, 5, 1); P(g, '#38383b', 10, 0, 10, 1); P(g, '#2a2a2c', 10, 1, 9, 1); P(g, '#4a3424', 11, 2, 5, 2); P(g, '#2a2b2e', 6, 3, 1, 2); GUNS.mp133 = c;
  c = cnv(22, 7); g = c.getContext('2d'); // РПК
  P(g, '#6a4228', 0, 1, 5, 3); P(g, '#5a3620', 0, 4, 2, 1); P(g, '#232528', 5, 0, 7, 3); P(g, '#3a3d41', 5, 0, 7, 1); P(g, '#7a4c2c', 10, 1, 4, 2); P(g, '#18191b', 14, 1, 8, 1);
  P(g, '#2a2b2e', 8, 3, 3, 2); P(g, '#2a2b2e', 9, 5, 3, 2); P(g, '#3a2c22', 6, 3, 1, 2); P(g, '#2a2b2e', 18, 2, 1, 4); P(g, '#2a2b2e', 20, 2, 1, 4); GUNS.rpk = c;
  c = cnv(25, 5); g = c.getContext('2d'); // СВД
  P(g, '#7a4c2c', 0, 1, 2, 3); P(g, '#7a4c2c', 2, 1, 4, 1); P(g, '#7a4c2c', 2, 3, 4, 1); P(g, '#232528', 6, 0, 7, 3); P(g, '#3a3d41', 6, 0, 7, 1); P(g, '#8a5a34', 12, 1, 5, 2); P(g, '#18191b', 17, 1, 8, 1);
  P(g, '#2a2b2e', 9, 3, 2, 2); P(g, '#3a2c22', 7, 3, 1, 2); GUNS.svd = c;
})();
// где рисовать оружие на иконке 16x16
const GUN_OFS = { pm: [4, 6], ak74: [0, 5], toz: [-1, 6], kedr: [2, 6], sks: [-2, 6], akm: [0, 5], aps: [3, 6], mp133: [-2, 6], rpk: [-3, 5], svd: [-5, 6] };
// ---------- Земля (попиксельно, с размытыми краями) ----------
const GPAL = {
  '.': ['#363b40', '#3b4045', '#41464b', '#30353a'],
  ',': ['#463e31', '#4b4334', '#534a3a', '#3e372b'],
  '"': ['#33412c', '#384731', '#3f4f36', '#2c3926'],
  '_': ['#4e5154', '#535659', '#585b5e', '#4a4d50'],
  'w': ['#1c3446', '#203a4e', '#244258', '#18303f'],
  '=': ['#6a665e', '#726d64', '#7a756b', '#625e56'],
};
const GPAL_RGB = {}; for (const k in GPAL) GPAL_RGB[k] = GPAL[k].map(hx);
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const v = (a, b) => (hash(a, b) & 1023) / 1023;
  const s = t => t * t * (3 - 2 * t), u = s(xf), w = s(yf);
  return (v(xi, yi) * (1 - u) + v(xi + 1, yi) * u) * (1 - w) + (v(xi, yi + 1) * (1 - u) + v(xi + 1, yi + 1) * u) * w;
}
function renderGround(m, seed) {
  const W = m.w * T, H = m.h * T, c = cnv(W, H), g = c.getContext('2d'), img = g.createImageData(W, H), a = img.data, r = R(seed), jk = m.paint ? 0 : 0.45; // на базе границы полов ровные
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const h = hash(px + seed, py);
    const jx = ((h & 15) - 7.5) * jk, jy = (((h >> 4) & 15) - 7.5) * jk;
    const tx = Math.max(0, Math.min(m.w - 1, ((px + jx) / T) | 0)), ty = Math.max(0, Math.min(m.h - 1, ((py + jy) / T) | 0));
    let ch = m.ground[ty * m.w + tx]; if (!GPAL_RGB[ch]) ch = '.';
    const n = vnoise(px / 22, py / 22) * 0.6 + ((h >> 8) & 255) / 255 * 0.4;
    const col = GPAL_RGB[ch][n < 0.3 ? 3 : n < 0.55 ? 0 : n < 0.8 ? 1 : 2];
    const i = (py * W + px) * 4; a[i] = col[0]; a[i + 1] = col[1]; a[i + 2] = col[2]; a[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
    const ch = m.ground[ty * m.w + tx], x = tx * T, y = ty * T;
    if (ch === '_') { P(g, 'rgba(0,0,0,.16)', x, y, T, 1); P(g, 'rgba(0,0,0,.16)', x, y, 1, T); if (r() < .15) P(g, '#6a6d70', x + r() * 14, y + r() * 14, 1, 1); }
    if (ch === '.' && r() < .1) { let cx = x + r() * 16, cy = y + r() * 16; for (let k = 0; k < 9; k++) { P(g, '#2a2e32', cx | 0, cy | 0); cx += r() * 2 - .7; cy += r() * 2 - 1; } }
    if (ch === '.' && r() < .04) { g.fillStyle = 'rgba(10,10,12,.28)'; g.beginPath(); g.ellipse(x + 8, y + 8, 4 + r() * 5, 2 + r() * 3, 0, 0, 7); g.fill(); }
    if (ch === '"' && r() < .55) for (let k = 0; k < 3; k++) { const bx = x + r() * 15 | 0, by = y + r() * 14 | 0; P(g, r() < .5 ? '#4f633f' : '#27331f', bx, by, 1, 2); P(g, '#5a7048', bx + 1, by - 1, 1, 2); }
    if (ch === ',' && r() < .3) P(g, '#665c4a', x + r() * 15, y + r() * 15, 1, 1);
    if (ch === 'w' && r() < .5) P(g, '#3a6078', x + r() * 12 | 0, y + r() * 15 | 0, 3 + r() * 3 | 0, 1);
    if (ch === 'w' && ty > 0 && m.ground[(ty - 1) * m.w + tx] !== 'w') P(g, '#8aa8b8', x, y, T, 1);
    if (ch === 'D' || ch === 'K' || ch === 'M') floorTile(g, ch, x, y, r); // полы базы
    if (ch === '~') {
      g.fillStyle = '#242e37'; g.beginPath(); g.ellipse(x + 8, y + 8, 7 + r() * 4, 3 + r() * 2, 0, 0, 7); g.fill();
      P(g, '#4c5f70', x + 4, y + 7, 4, 1); P(g, '#3a4a58', x + 9, y + 9, 3, 1);
    }
  }
  if (m.rain) { // мокро: лужи с бликом по верхнему краю, битый бетон, общее затемнение
    g.fillStyle = 'rgba(8,16,26,.14)'; g.fillRect(0, 0, W, H);
    for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
      const ch = m.ground[ty * m.w + tx], x = tx * T, y = ty * T; if (m.block[ty * m.w + tx] || !(ch === '.' || ch === ',' || ch === '_')) continue;
      if (r() < .07) { const cx = x + 8, cy = y + 8, rx = 5 + r() * 9, ry = 2 + r() * 4;
        g.fillStyle = '#1b232b'; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(120,145,165,.35)'; g.fillRect(cx - rx * .6 | 0, cy - ry + 1 | 0, rx | 0, 1); P(g, 'rgba(170,190,210,.4)', cx + 2 | 0, cy | 0, 2, 1); }
      if (r() < .05) for (let k = 0; k < 4; k++) { const bx = x + r() * 14 | 0, by = y + r() * 14 | 0; P(g, '#5a5d60', bx, by, 2, 1); P(g, '#3a3d40', bx, by + 1, 2, 1); }
      if (r() < .04) P(g, 'rgba(150,170,190,.25)', x + r() * 14 | 0, y + r() * 15 | 0, 1, 1);
    }
  }
  // рельсы: шпалы и две нитки
  for (const rl of m.rails || []) { const y0 = rl.y * T; for (let x = 0; x < W; x += 5) P(g, '#2e241a', x, y0 + 1, 3, 14); P(g, '#8a8f96', 0, y0 + 4, W, 1); P(g, '#8a8f96', 0, y0 + 11, W, 1); P(g, '#5a5e64', 0, y0 + 5, W, 1); P(g, '#5a5e64', 0, y0 + 12, W, 1); }
  for (const rd of m.roads || []) {
    g.fillStyle = 'rgba(160,150,100,.45)';
    if (rd.d === 'h') { const cy = rd.y * T + rd.h * T / 2 - 1; for (let x = rd.x * T; x < (rd.x + rd.w) * T; x += 16) g.fillRect(x, cy, 8, 1); }
    else { const cx = rd.x * T + rd.w * T / 2 - 1; for (let y = rd.y * T; y < (rd.y + rd.h) * T; y += 16) g.fillRect(cx, y, 1, 8); }
  }
  if (m.paint) m.paint(g);
  // тени от блоков на юг
  for (let ty = 0; ty < m.h - 1; ty++) for (let tx = 0; tx < m.w; tx++) {
    const b = m.block[ty * m.w + tx];
    if (b && b !== 'o' && b !== 'low' && b !== 'fence' && b !== 'water' && !m.block[(ty + 1) * m.w + tx]) P(g, 'rgba(0,0,0,.3)', tx * T + 3, (ty + 1) * T, T, 4);
  }
  return c;
}
// постоянная лужа крови на земле
function bloodDecal(ground, x, y, big) {
  const g = ground.getContext('2d'), r = R(x * 7 + y);
  for (let i = 0; i < (big ? 26 : 4); i++) { const a = r() * 7, d = r() * (big ? 9 : 4); P(g, r() < .5 ? '#5a1414' : '#3e0e0e', x + Math.cos(a) * d | 0, y + Math.sin(a) * d * .6 | 0, 2, 1); }
}

// ---------- Блоки (верхняя грань + фасад) ----------
const BLK = {
  wall:    { h: 14, top: '#6a6d70', front: '#4a4d50', k: 'concrete' },
  brick:   { h: 14, top: '#5d5a55', front: '#7a4636', k: 'brick' },
  wood:    { h: 12, top: '#4e4a44', front: '#5a432c', k: 'wood' },
  cr:      { h: 18, top: '#86402e', front: '#6a3022', k: 'cont' },
  cg:      { h: 18, top: '#4d6b48', front: '#3b5438', k: 'cont' },
  cu:      { h: 18, top: '#3d5d7c', front: '#2f4862', k: 'cont' },
  barrier: { h: 7,  top: '#9a998f', front: '#76766d', k: 'barrier' },
  fence:   { h: 14, k: 'fence' },
  door:    { h: 14, top: '#6a6d70', front: '#4a4d50', k: 'door' },
};
const _blk = {};
function blockTex(b, v) {
  const key = b + v; if (_blk[key]) return _blk[key];
  const s = BLK[b], h = s.h, c = cnv(16, 16 + h), g = c.getContext('2d'), r = R(v * 97 + b.charCodeAt(0) * 13);
  if (s.k === 'fence') {
    for (let y = 6; y < 16 + h; y++) for (let x = 0; x < 16; x++) if ((x + y) % 4 === 0 || (x - y + 64) % 4 === 0) P(g, 'rgba(140,148,156,.55)', x, y);
    P(g, '#5f6469', 0, 3, 2, 13 + h); P(g, '#8a9096', 0, 3, 16, 1); P(g, '#8a9096', 0, 15 + h, 16, 1);
    return _blk[key] = c;
  }
  P(g, s.top, 0, 0, 16, 16);
  for (let i = 0; i < 18; i++) P(g, sh(s.top, .85 + r() * .3), r() * 16 | 0, r() * 16 | 0);
  if (s.k === 'cont') for (let x = 1; x < 16; x += 3) P(g, sh(s.top, .82), x, 0, 1, 16);
  if (s.k === 'brick' || s.k === 'wood') { P(g, sh(s.top, .85), 0, 7, 16, 1); }
  if (r() < .35 && s.k === 'concrete') P(g, '#4f5c3e', r() * 12 | 0, r() * 12 | 0, 3, 2); // мох
  P(g, sh(s.top, 1.2), 0, 15, 16, 1);
  P(g, s.front, 0, 16, 16, h);
  if (s.k === 'concrete' || s.k === 'door') { P(g, sh(s.front, .8), 0, 16, 1, h); P(g, sh(s.front, .9), 0, 16 + (h >> 1), 16, 1); for (let i = 0; i < 3; i++) P(g, sh(s.front, .85), r() * 16 | 0, 16, 1, 2 + r() * (h - 2) | 0); }
  if (s.k === 'paint') { const y0 = 16 + (h >> 1) - 1; P(g, s.low, 0, y0, 16, 16 + h - y0); P(g, sh(s.low, .7), 0, y0, 16, 1); P(g, sh(s.low, .6), 0, 14 + h, 16, 1); P(g, sh(s.front, .8), 0, 16, 16, 1); for (let i = 0; i < 3; i++) P(g, sh(s.front, .86), r() * 15 | 0, 17, 1, 2 + r() * 4 | 0); if (v === 1) { P(g, '#8d8f80', 5, y0 + 2, 3, 2); P(g, '#6f7264', 6, y0 + 3, 3, 1); } }
  if (s.k === 'brick') for (let y = 16; y < 16 + h; y += 3) { P(g, '#5a3327', 0, y, 16, 1); const o = ((y - 16) / 3) % 2 ? 0 : 4; for (let x = o; x < 16; x += 8) P(g, '#5a3327', x, y, 1, 3); }
  if (s.k === 'wood') for (let y = 16; y < 16 + h; y += 3) { P(g, '#3a2a1a', 0, y, 16, 1); if (r() < .5) P(g, '#8a8a80', r() * 15 | 0, y + 1); }
  if (s.k === 'cont') { for (let x = 0; x < 16; x += 2) P(g, sh(s.front, x % 4 ? .8 : 1.12), x, 16, 1, h); for (let i = 0; i < 4; i++) P(g, '#7a4e26', r() * 15 | 0, 16 + r() * (h - 2) | 0, 1 + (r() * 2 | 0), 1 + (r() * 3 | 0)); }
  if (s.k === 'barrier') { for (let x = 0; x < 16; x++) if (((x >> 2) & 1)) P(g, '#a8392c', x, 18, 1, 3); P(g, sh(s.front, .8), 0, 16, 16, 1); }
  if (s.k === 'door') {
    P(g, '#3a4046', 2, 16, 12, h); P(g, '#4a5158', 3, 17, 10, h - 1); P(g, '#2a2e33', 8, 17, 1, h - 1); P(g, '#9aa0a6', 10, 22, 2, 1);
    for (let x = 0; x < 16; x++) P(g, (x >> 1) % 2 ? '#d9a62a' : '#1a1a1a', x, 13, 1, 3);
  }
  P(g, 'rgba(0,0,0,.35)', 0, 15 + h, 16, 1);
  return _blk[key] = c;
}

// ---------- Объекты ----------
const OBJ = {};
function mkObj(name, w, h, fn, out = true) { const c = cnv(w, h), g = c.getContext('2d'); fn(g, R(name.length * 31 + w)); OBJ[name] = out ? outline(rim(c, 0.22)) : c; }

(function buildObjects() {
  for (let v = 0; v < 3; v++) mkObj('tree' + v, 28, 34, (g, r) => {
    r = R(v * 11 + 5);
    // ствол начинается под кроной, чтобы крона не висела в воздухе
    P(g, '#3a2a1e', 12, 16, 4, 17); P(g, '#2a1e16', 14, 16, 2, 17); P(g, '#3a2a1e', 10, 31, 8, 2);
    disc(g, 14, 15, 8, '#263521');
    for (let i = 0; i < 7; i++) disc(g, 14 + (r() - .5) * 12, 13 + (r() - .5) * 10, 6 + r() * 2 | 0, '#263521');
    for (let i = 0; i < 5; i++) disc(g, 11 + (r() - .5) * 10, 10 + (r() - .5) * 8, 3 + r() * 2 | 0, '#34482b');
    for (let i = 0; i < 14; i++) P(g, '#486139', 6 + r() * 14 | 0, 4 + r() * 12 | 0);
  });
  for (let v = 0; v < 2; v++) mkObj('spruce' + v, 22, 36, (g, r) => {
    P(g, '#2e2016', 10, 30, 3, 6);
    for (let t = 0; t < 4; t++) { const w = 20 - t * 4, y0 = 22 - t * 6 - v; for (let k = 0; k < 9; k++) { const ww = Math.round(w * (k + 1) / 9); P(g, '#1f3222', 11 - (ww >> 1), y0 + k, ww, 1); P(g, '#2c4430', 11 - (ww >> 1), y0 + k, 1, 1); P(g, '#16261a', 11, y0 + k, ww >> 1, 1); } }
  });
  const barrel = (g, col) => { P(g, col, 0, 2, 10, 11); P(g, sh(col, 1.25), 2, 2, 2, 11); P(g, sh(col, .7), 0, 5, 10, 1); P(g, sh(col, .7), 0, 9, 10, 1); P(g, sh(col, .6), 1, 0, 8, 3); P(g, sh(col, .85), 2, 1, 6, 1); };
  ['#3a5370', '#7a3a2a', '#4a5a34'].forEach((col, i) => mkObj('barrel' + i, 10, 13, g => { barrel(g, col); P(g, '#7a5a30', 6, 7, 2, 3); }));
  mkObj('firebarrel', 10, 13, g => { barrel(g, '#4a3a30'); P(g, '#1a1210', 2, 0, 6, 2); P(g, '#ff9a3a', 3, 1, 4, 1); });
  mkObj('lamp', 10, 34, g => { P(g, '#4a4f55', 4, 4, 2, 30); P(g, '#5a6066', 4, 3, 6, 1); P(g, '#2a2e33', 6, 3, 4, 2); P(g, '#ffe9a8', 7, 5, 2, 1); P(g, '#3a3e44', 3, 32, 4, 2); });
  mkObj('crate', 16, 14, g => { P(g, '#5d6a3e', 0, 0, 16, 6); P(g, '#6a784a', 0, 0, 16, 1); P(g, '#4c5833', 0, 3, 16, 1); P(g, '#4a5532', 0, 6, 16, 8); P(g, '#3a4426', 0, 9, 16, 1); P(g, '#2a2f1e', 2, 8, 2, 2); P(g, '#2a2f1e', 12, 8, 2, 2); P(g, '#c9c08a', 6, 10, 4, 1); P(g, '#c9c08a', 7, 11, 2, 1); });
  mkObj('crateOpen', 16, 14, g => { P(g, '#1e2216', 0, 0, 16, 6); P(g, '#5d6a3e', 0, 0, 16, 1); P(g, '#4a5532', 0, 6, 16, 8); P(g, '#3a4426', 0, 9, 16, 1); P(g, '#2a2f1e', 2, 8, 2, 2); P(g, '#2a2f1e', 12, 8, 2, 2); });
  mkObj('toolbox', 14, 9, g => { P(g, '#9a2e26', 0, 3, 14, 6); P(g, '#b8413a', 0, 3, 14, 2); P(g, '#1a1a1a', 4, 0, 6, 1); P(g, '#1a1a1a', 4, 0, 1, 3); P(g, '#1a1a1a', 9, 0, 1, 3); P(g, '#b0b4b8', 6, 6, 2, 1); });
  mkObj('medbag', 12, 9, g => { P(g, '#55603f', 0, 2, 12, 7); P(g, '#66724c', 0, 2, 12, 2); P(g, '#3a4228', 3, 0, 6, 2); P(g, '#e8e4d8', 4, 4, 4, 4); P(g, '#c8352a', 5, 4, 2, 4); P(g, '#c8352a', 4, 5, 4, 2); });
  mkObj('jacket', 14, 8, g => { P(g, '#5a4430', 2, 1, 10, 7); P(g, '#5a4430', 0, 2, 3, 4); P(g, '#5a4430', 11, 3, 3, 4); P(g, '#6e5640', 3, 1, 4, 2); P(g, '#2a2018', 7, 1, 1, 7); });
  mkObj('airdrop', 18, 18, g => { P(g, '#3a5a8a', 0, 0, 18, 3); P(g, '#5a7aaa', 2, 0, 14, 1); P(g, '#8a8f96', 3, 3, 1, 4); P(g, '#8a8f96', 14, 3, 1, 4); P(g, '#4a5a3a', 1, 7, 16, 11); P(g, '#5a6a48', 1, 7, 16, 2); P(g, '#2a3020', 1, 12, 16, 1); P(g, '#d0453a', 7, 13, 4, 3); });
  mkObj('safe', 14, 16, g => { P(g, '#4a4f56', 0, 0, 14, 4); P(g, '#3a3e44', 0, 4, 14, 12); P(g, '#2a2d32', 1, 5, 12, 10); P(g, '#a8acb2', 5, 8, 3, 3); P(g, '#2a2d32', 6, 9, 1, 1); P(g, '#a8acb2', 10, 9, 1, 3); });
  mkObj('fridge', 14, 25, g => { P(g, '#c4c8bc', 0, 0, 14, 25); P(g, '#e0e4d8', 0, 0, 14, 3); P(g, '#9a9e92', 0, 10, 14, 1); P(g, '#7a7e84', 11, 5, 1, 4); P(g, '#7a7e84', 11, 12, 1, 6); P(g, '#a8ac9e', 0, 3, 1, 22); P(g, '#e3b341', 3, 13, 3, 3); P(g, '#c8352a', 5, 18, 2, 2); P(g, '#8a6a4a', 1, 22, 3, 2); });
  mkObj('dresser', 18, 16, g => { P(g, '#8a5a34', 0, 0, 18, 4); P(g, '#a06c40', 0, 0, 18, 1); P(g, '#6e4426', 0, 4, 18, 12); for (const y of [5, 9, 13]) { P(g, '#7e5230', 1, y, 16, 3); P(g, '#c8a24a', 5, y + 1, 1, 1); P(g, '#c8a24a', 12, y + 1, 1, 1); } P(g, '#e8e4d8', 3, 1, 4, 2); P(g, '#3a6a8a', 13, 0, 2, 3); });
  mkObj('pc', 18, 18, g => { P(g, '#6a5236', 0, 9, 18, 3); P(g, '#7e6446', 0, 9, 18, 1); P(g, '#4a3824', 0, 12, 2, 6); P(g, '#4a3824', 16, 12, 2, 6); P(g, '#c4bfa8', 2, 0, 10, 8); P(g, '#dcd8c4', 2, 0, 10, 1); P(g, '#14261c', 3, 1, 8, 5); P(g, '#5ad15a', 4, 2, 4, 1); P(g, '#5ad15a', 4, 4, 2, 1); P(g, '#a8a38c', 5, 8, 4, 1); P(g, '#b0ab94', 3, 9, 7, 1); P(g, '#c4bfa8', 11, 12, 4, 6); P(g, '#3a3a34', 12, 13, 2, 1); P(g, '#5ad15a', 12, 15, 1, 1); });
  mkObj('cabinet', 14, 24, g => { P(g, '#6a7480', 0, 0, 14, 4); P(g, '#55606c', 0, 4, 14, 20); P(g, '#3a424c', 7, 4, 1, 20); for (let y = 6; y < 11; y += 2) { P(g, '#3a424c', 2, y, 4, 1); P(g, '#3a424c', 9, y, 4, 1); } P(g, '#c0c6cc', 5, 14, 1, 3); P(g, '#c0c6cc', 9, 14, 1, 3); });
  mkObj('uaz', 38, 26, (g, r) => {
    P(g, '#3f4a2f', 1, 12, 36, 9); P(g, '#5f6b47', 6, 3, 22, 10); P(g, '#56623f', 28, 7, 9, 6); P(g, '#4e5a3a', 1, 6, 6, 7);
    P(g, '#1a2026', 27, 4, 2, 9); P(g, '#1a2026', 9, 13, 7, 4); P(g, '#1a2026', 18, 13, 7, 4); P(g, '#7a8a90', 10, 13, 2, 1);
    P(g, '#151515', 5, 19, 8, 6); P(g, '#151515', 26, 19, 8, 6); P(g, '#3a3a3a', 7, 21, 4, 2); P(g, '#3a3a3a', 28, 21, 4, 2);
    P(g, '#151515', 0, 8, 2, 7);
    for (let i = 0; i < 9; i++) disc(g, 4 + r() * 30, 4 + r() * 14, 1 + r() * 2 | 0, '#22241c');
    for (let i = 0; i < 6; i++) P(g, '#0d0d0d', 3 + r() * 32 | 0, 12 + r() * 6 | 0);
  });
  mkObj('extract', 8, 26, g => { P(g, '#6a6f75', 1, 2, 2, 24); P(g, '#5ad15a', 3, 2, 5, 4); P(g, '#3aa13a', 3, 5, 5, 1); });
  // ---- выходы: у каждого свой вид
  const exitSign = (g, x, y) => { P(g, '#2a7a2a', x, y, 9, 5); P(g, '#7aff7a', x + 1, y + 1, 7, 1); P(g, '#7aff7a', x + 1, y + 3, 4, 1); };
  mkObj('ex_car', 34, 20, (g, r) => { // джип с открытой дверью
    P(g, '#4a5a34', 1, 8, 32, 7); P(g, '#5a6a40', 7, 1, 18, 8); P(g, '#6a7a4c', 7, 1, 18, 1); P(g, '#1a2430', 9, 2, 6, 5); P(g, '#1a2430', 17, 2, 6, 5); P(g, '#7a8a90', 10, 2, 2, 1);
    P(g, '#3a4628', 25, 5, 8, 4); P(g, '#e8e0a0', 31, 9, 2, 2); P(g, '#c8453a', 1, 9, 1, 2); P(g, '#2a3020', 13, 9, 1, 5);
    P(g, '#141414', 4, 13, 7, 6); P(g, '#141414', 23, 13, 7, 6); P(g, '#4a4a4a', 6, 15, 3, 2); P(g, '#4a4a4a', 25, 15, 3, 2); P(g, '#5a6a40', 33, 4, 1, 8); });
  mkObj('ex_gate', 36, 26, g => { // будка КПП и шлагбаум
    P(g, '#6a6d70', 0, 6, 12, 20); P(g, '#8a8d90', 0, 4, 13, 3); P(g, '#1a2430', 2, 9, 8, 6); P(g, '#5a7a9a', 3, 10, 2, 1); P(g, '#4a4d50', 4, 18, 5, 8);
    P(g, '#3a3a3a', 13, 14, 3, 12); for (let x = 16; x < 36; x += 4) { P(g, '#e8e8e0', x, 15, 2, 2); P(g, '#c8453a', x + 2, 15, 2, 2); } exitSign(g, 1, 0); });
  mkObj('ex_fence', 34, 22, g => { // бетонный забор с проломом
    P(g, '#7a7d80', 0, 4, 11, 18); P(g, '#8a8d90', 0, 3, 11, 2); P(g, '#7a7d80', 23, 4, 11, 18); P(g, '#8a8d90', 23, 3, 11, 2);
    for (const x of [11, 12, 21, 22]) P(g, '#6a6d70', x, 8 + (x % 3) * 3, 1, 14 - (x % 3) * 3); for (let i = 0; i < 9; i++) P(g, '#5a5d60', 12 + i, 19 + (i % 2), 2, 2);
    P(g, '#3a3020', 4, 10, 4, 1); P(g, '#3a3020', 26, 12, 5, 1); P(g, '#2a7a2a', 14, 0, 6, 3); });
  mkObj('ex_sewer', 18, 12, g => { disc(g, 9, 6, 5, '#2a2c2e'); disc(g, 9, 6, 4, '#4a4d50'); P(g, '#2a2c2e', 6, 5, 7, 1); P(g, '#2a2c2e', 6, 7, 7, 1); P(g, '#5a5d60', 15, 4, 3, 5); P(g, '#3aa13a', 0, 0, 3, 3); });
  mkObj('ex_boat', 34, 16, g => { // лодка у мостков
    P(g, '#6a5034', 0, 6, 14, 3); P(g, '#4a3424', 2, 9, 2, 7); P(g, '#4a3424', 10, 9, 2, 7);
    P(g, '#2a4a6a', 14, 8, 20, 8); P(g, '#3a5a7a', 14, 8, 20, 1); P(g, '#b0b4b8', 16, 4, 16, 6); P(g, '#d8d8d8', 16, 4, 16, 1); P(g, '#5a5d60', 29, 2, 4, 4); P(g, '#c8453a', 18, 6, 10, 1); });
  mkObj('ex_trail', 16, 24, g => { P(g, '#5a4026', 7, 6, 2, 18); P(g, '#7a5a34', 1, 3, 14, 6); P(g, '#5a4026', 1, 8, 14, 1); P(g, '#e8e0c0', 4, 5, 8, 1); P(g, '#e8e0c0', 10, 4, 2, 3); P(g, '#2a3a20', 0, 20, 5, 4); P(g, '#2a3a20', 11, 21, 5, 3); });
  mkObj('ex_tower', 20, 44, g => { // вышка
    for (const x of [2, 16]) P(g, '#5a4a34', x, 12, 2, 32); P(g, '#4a3a28', 4, 22, 12, 1); P(g, '#4a3a28', 4, 32, 12, 1); for (let y = 24; y < 44; y += 3) P(g, '#6a5a40', 8, y, 4, 1);
    P(g, '#6a5a40', 0, 8, 20, 5); P(g, '#7a6a4c', 0, 8, 20, 1); P(g, '#3a3a2a', 1, 1, 18, 7); P(g, '#5a5a40', 0, 0, 20, 2); P(g, '#1a1a1a', 4, 3, 12, 3); });
  mkObj('ex_metro', 26, 26, g => { P(g, '#5a5d60', 11, 4, 2, 22); disc(g, 12, 5, 5, '#c8453a'); P(g, '#fff', 9, 3, 1, 5); P(g, '#fff', 15, 3, 1, 5); P(g, '#fff', 10, 4, 1, 1); P(g, '#fff', 14, 4, 1, 1); P(g, '#fff', 11, 5, 1, 1); P(g, '#fff', 13, 5, 1, 1);
    P(g, '#2a2c2e', 0, 16, 26, 10); for (let y = 18; y < 26; y += 2) P(g, '#4a4d50', 2, y, 22, 1); P(g, '#7a7d80', 0, 15, 26, 2); });
  mkObj('ex_bus', 30, 26, g => { // остановка
    P(g, '#5a5d60', 1, 4, 2, 22); P(g, '#5a5d60', 27, 4, 2, 22); P(g, '#3a6a8a', 0, 2, 30, 4); P(g, '#5a8aaa', 0, 2, 30, 1);
    P(g, 'rgba(160,200,220,.5)', 3, 6, 24, 12); P(g, '#6a5034', 5, 19, 20, 2); P(g, '#4a3424', 6, 21, 2, 5); P(g, '#4a3424', 22, 21, 2, 5); P(g, '#e3b341', 24, 7, 4, 5); });
  mkObj('ex_bridge', 34, 18, g => { // начало моста: перила и настил
    P(g, '#4a4d50', 0, 8, 34, 10); for (let x = 1; x < 34; x += 4) P(g, '#3a3d40', x, 8, 1, 10); P(g, '#8a8d90', 0, 2, 34, 2); for (let x = 0; x < 34; x += 6) P(g, '#6a6d70', x, 2, 2, 7); P(g, '#c8453a', 0, 4, 34, 1); });
  mkObj('ex_heli', 36, 22, g => { disc(g, 18, 11, 10, '#4a4d50'); disc(g, 18, 11, 9, '#5a5d60'); P(g, '#e8e8e0', 13, 6, 2, 10); P(g, '#e8e8e0', 21, 6, 2, 10); P(g, '#e8e8e0', 13, 10, 10, 2);
    for (const [x, y] of [[4, 4], [31, 4], [4, 18], [31, 18]]) P(g, '#e3b341', x, y, 2, 2); });
  mkObj('ex_door', 20, 28, g => { P(g, '#6a6d70', 0, 4, 20, 24); P(g, '#4a5a68', 4, 8, 12, 20); P(g, '#3a4a58', 4, 8, 12, 1); P(g, '#c8a24a', 13, 17, 2, 2); exitSign(g, 5, 0); });
  mkObj('ex_rail', 30, 16, g => { // дрезина на путях
    P(g, '#2e241a', 0, 13, 30, 3); P(g, '#8a8f96', 0, 13, 30, 1); P(g, '#c8702a', 3, 6, 24, 5); P(g, '#e0a040', 3, 6, 24, 1); P(g, '#3a3a3a', 12, 1, 2, 6); P(g, '#3a3a3a', 8, 1, 10, 2);
    P(g, '#141414', 5, 10, 5, 5); P(g, '#141414', 20, 10, 5, 5); });
  // ---- декор локаций
  mkObj('d_pipes', 32, 12, g => { for (let i = 0; i < 3; i++) { P(g, ['#6a6d70', '#7a5a3a', '#5a6a70'][i], 0, 2 + i * 3, 32, 3); P(g, '#2a2c2e', 0, 2 + i * 3, 2, 3); P(g, 'rgba(255,255,255,.15)', 0, 2 + i * 3, 32, 1); } P(g, '#3a3020', 2, 11, 28, 1); });
  mkObj('d_transformer', 18, 22, g => { P(g, '#5a6a5a', 1, 6, 16, 16); P(g, '#6a7a6a', 1, 6, 16, 1); for (let x = 3; x < 16; x += 3) P(g, '#4a5a4a', x, 8, 1, 12); P(g, '#8a8d90', 4, 1, 2, 5); P(g, '#8a8d90', 12, 1, 2, 5); P(g, '#e3b341', 6, 13, 6, 5); P(g, '#1a1a1a', 8, 14, 2, 3); });
  mkObj('d_haystack', 20, 14, (g, r) => { disc(g, 10, 9, 8, '#a8904a'); for (let i = 0; i < 20; i++) P(g, r() < .5 ? '#c8b060' : '#8a7038', 3 + r() * 14 | 0, 3 + r() * 10 | 0, 2, 1); P(g, '#5a4a26', 2, 13, 16, 1); });
  mkObj('d_well', 16, 20, g => { P(g, '#6a6a64', 1, 10, 14, 10); P(g, '#7a7a74', 1, 10, 14, 2); P(g, '#1a1a1a', 3, 11, 10, 1); P(g, '#5a4026', 2, 2, 2, 9); P(g, '#5a4026', 12, 2, 2, 9); P(g, '#7a5a34', 0, 0, 16, 3); P(g, '#5a4026', 7, 3, 1, 5); P(g, '#6a6d70', 6, 7, 3, 3); });
  mkObj('d_dumpster', 22, 16, g => { P(g, '#3a5a3a', 1, 4, 20, 12); P(g, '#2a4a2a', 1, 2, 20, 3); P(g, '#4a6a4a', 1, 4, 20, 1); P(g, '#2a2a2a', 3, 14, 3, 2); P(g, '#2a2a2a', 16, 14, 3, 2); P(g, '#8a7a5a', 5, 0, 4, 3); P(g, '#5a5a5a', 12, 1, 5, 2); });
  mkObj('d_kiosk', 22, 26, g => { P(g, '#3a5a7a', 0, 6, 22, 20); P(g, '#c8453a', 0, 0, 22, 6); P(g, '#e8e0c0', 3, 2, 16, 1); P(g, 'rgba(160,200,220,.6)', 2, 8, 18, 8); P(g, '#e3b341', 4, 10, 3, 4); P(g, '#5ad15a', 9, 11, 3, 3); P(g, '#2a3a4a', 2, 17, 18, 2); });
  mkObj('d_bollard', 8, 10, g => { P(g, '#2a2c2e', 1, 3, 6, 7); P(g, '#4a4d50', 0, 1, 8, 3); P(g, '#e3b341', 1, 6, 6, 1); });
  mkObj('d_pallets', 18, 12, g => { for (let i = 0; i < 3; i++) { P(g, '#8a6a40', 0, 2 + i * 3, 18, 2); P(g, '#5a4026', 1, 4 + i * 3, 2, 1); P(g, '#5a4026', 8, 4 + i * 3, 2, 1); P(g, '#5a4026', 15, 4 + i * 3, 2, 1); } P(g, '#3a5370', 3, 0, 10, 3); });
  mkObj('d_sandbags', 22, 12, (g, r) => { for (let row = 0; row < 3; row++) for (let x = row % 2 * 3; x < 22 - 3; x += 6) { P(g, '#8a7a50', x, 8 - row * 3, 6, 4); P(g, '#a8985e', x, 8 - row * 3, 6, 1); P(g, '#5a4e30', x + 5, 8 - row * 3, 1, 4); } });
  mkObj('d_wreck', 34, 18, (g, r) => { // сгоревший БТР
    P(g, '#3a3a30', 1, 6, 32, 8); P(g, '#4a4a3a', 4, 3, 24, 4); P(g, '#2a2a24', 12, 0, 8, 4); P(g, '#2a2a24', 20, 1, 12, 1);
    for (let x = 3; x < 32; x += 7) P(g, '#141414', x, 13, 5, 5); for (let i = 0; i < 12; i++) P(g, r() < .5 ? '#1a1410' : '#6a3a1a', 2 + r() * 30 | 0, 3 + r() * 10 | 0, 2, 1); });
  mkObj('d_signal', 10, 30, g => { P(g, '#5a5d60', 4, 8, 2, 22); P(g, '#2a2c2e', 1, 0, 8, 10); disc(g, 5, 3, 1, '#d0453a'); disc(g, 5, 7, 1, '#3a6a3a'); P(g, '#2a2c2e', 2, 28, 6, 2); });
  mkObj('d_sleepers', 20, 10, g => { for (let i = 0; i < 3; i++) { P(g, '#3a2a1a', i, 6 - i * 3, 19 - i, 3); P(g, '#5a4026', i, 6 - i * 3, 19 - i, 1); } });
  mkObj('d_cart', 14, 12, g => { P(g, '#a8acb2', 1, 2, 11, 1); P(g, '#a8acb2', 1, 2, 1, 6); P(g, '#a8acb2', 11, 2, 1, 6); P(g, '#a8acb2', 1, 7, 11, 1); for (let x = 3; x < 11; x += 2) P(g, '#7a7e84', x, 3, 1, 4); P(g, '#5a5d60', 12, 0, 2, 3); P(g, '#1a1a1a', 2, 9, 2, 2); P(g, '#1a1a1a', 9, 9, 2, 2); });
  mkObj('d_tires', 20, 14, g => { for (const [x, y] of [[0, 6], [8, 6], [4, 1]]) { disc(g, x + 6, y + 4, 5, '#1a1a1a'); disc(g, x + 6, y + 4, 2, '#3a3a3a'); P(g, '#2e2e2e', x + 2, y + 1, 3, 1); } });
  mkObj('d_logs', 30, 14, g => { for (let i = 0; i < 3; i++) { P(g, '#6a4a2c', 0, 9 - i * 4, 30, 4); P(g, '#7a5a38', 0, 9 - i * 4, 30, 1); disc(g, 28, 11 - i * 4, 2, '#c8a070'); } });
  mkObj('d_sedan', 34, 18, (g, r) => { P(g, '#5a6a7a', 1, 7, 32, 7); P(g, '#6a7a8a', 8, 2, 16, 6); P(g, '#1a2430', 10, 3, 5, 4); P(g, '#1a2430', 17, 3, 5, 4); P(g, '#e8e0a0', 31, 8, 2, 2); P(g, '#141414', 4, 12, 6, 6); P(g, '#141414', 24, 12, 6, 6); for (let i = 0; i < 8; i++) P(g, '#6a3a1a', 2 + r() * 30 | 0, 7 + r() * 6 | 0, 2, 1); });
  mkObj('d_container', 34, 22, g => { P(g, '#2a5a8a', 0, 2, 34, 20); P(g, '#3a6a9a', 0, 2, 34, 2); for (let x = 2; x < 34; x += 3) P(g, '#1e4a7a', x, 4, 1, 18); P(g, '#c8c8c8', 4, 8, 10, 2); });
  mkObj('d_hedgehog', 16, 14, g => { for (let i = 0; i < 12; i++) { P(g, '#5a5d60', i + 1, 13 - i, 2, 1); P(g, '#4a4d50', 13 - i, 13 - i, 2, 1); } P(g, '#5a5d60', 7, 2, 2, 12); });
  mkObj('d_cistern', 36, 20, g => { P(g, '#2e241a', 0, 17, 36, 3); P(g, '#1a1a1a', 4, 14, 6, 5); P(g, '#1a1a1a', 26, 14, 6, 5); P(g, '#3a3a3a', 1, 12, 34, 3); P(g, '#2a2a2a', 2, 2, 32, 11); P(g, '#3a3a3a', 2, 2, 32, 2); P(g, '#e3b341', 14, 6, 8, 3); P(g, '#2a2a2a', 16, 0, 4, 2); });
  mkObj('d_vending', 14, 24, g => { P(g, '#b0362a', 0, 2, 14, 22); P(g, '#c8483a', 0, 2, 14, 2); P(g, 'rgba(160,200,220,.7)', 2, 5, 7, 12); for (let y = 6; y < 16; y += 3) P(g, ['#e3b341', '#5ad15a', '#4a9ad0', '#e0e0e0'][y % 4], 3, y, 5, 1); P(g, '#1a1a1a', 10, 7, 2, 4); P(g, '#1a1a1a', 2, 19, 10, 3); });
  mkObj('board', 30, 22, g => { // доска розыска: пробка, листовки, кнопки
    P(g, '#5a4028', 0, 0, 30, 20); P(g, '#a8804a', 1, 1, 28, 18); P(g, '#5a4028', 3, 20, 2, 2); P(g, '#5a4028', 25, 20, 2, 2);
    for (const [x, y, red] of [[3, 3, 0], [11, 2, 1], [19, 3, 0], [6, 11, 1], [15, 10, 0], [22, 11, 0]]) { P(g, '#e8e4d8', x, y, 6, 7); P(g, '#5a5a5a', x + 1, y + 1, 4, 3); P(g, '#8a8a8a', x + 1, y + 5, 4, 1); if (red) P(g, '#c8352a', x, y + 3, 6, 1); P(g, '#c8352a', x + 2, y - 1, 2, 1); } });
  // ---- объекты заданий
  for (const on of [0, 1]) {
    const s = on ? '_on' : '';
    mkObj('q_valve' + s, 22, 18, g => { P(g, '#5a6a70', 0, 11, 22, 5); P(g, '#7a8a90', 0, 11, 22, 1); P(g, '#3a464c', 3, 10, 2, 7); P(g, '#3a464c', 17, 10, 2, 7); P(g, '#5a6a70', 10, 6, 2, 5); disc(g, 10, 4, 4, on ? '#4aa06a' : '#c8352a'); disc(g, 10, 4, 2, '#1e2224'); P(g, on ? '#4aa06a' : '#c8352a', 7, 4, 8, 1); P(g, on ? '#4aa06a' : '#c8352a', 10, 1, 1, 7); if (on) { P(g, '#8ac8e8', 5, 16, 3, 2); P(g, '#8ac8e8', 14, 16, 2, 2); } });
    mkObj('q_cache' + s, 16, 12, g => { P(g, '#6a4a3a', 0, 2, 16, 10); for (let y = 4; y < 12; y += 3) P(g, '#4a3228', 0, y, 16, 1); for (let x = 3; x < 16; x += 5) P(g, '#4a3228', x, 2, 1, 10); if (on) { P(g, '#b8925a', 4, 5, 8, 5); P(g, '#8a3a2a', 7, 5, 1, 5); } else P(g, '#0c0a08', 4, 5, 8, 5); P(g, '#e8e4d8', 1, 0, 2, 1); P(g, '#e8e4d8', 13, 0, 2, 1); });
    mkObj('q_buoy' + s, 12, 30, g => { P(g, '#c84a3a', 3, 10, 6, 20); P(g, '#e8e4d8', 3, 15, 6, 4); P(g, '#e8e4d8', 3, 24, 6, 3); P(g, '#2a2c2e', 1, 28, 10, 2); P(g, '#2a2c2e', 2, 9, 8, 1); P(g, on ? '#c8f4ff' : '#3a4448', 3, 3, 6, 6); P(g, '#2a2c2e', 5, 3, 1, 6); P(g, '#2a2c2e', 2, 1, 8, 2); });
    mkObj('q_panel' + s, 14, 24, g => { P(g, '#6a7076', 0, 0, 14, 20); P(g, '#8a9096', 0, 0, 14, 1); P(g, '#2a2e32', 2, 3, 10, 13); for (let y = 5; y < 14; y += 4) { P(g, on ? '#5ad15a' : '#7a2a22', 4, y, 2, 2); P(g, '#b0b4b8', 8, on ? y : y + 1, 2, 2); } P(g, '#e3b341', 5, 17, 4, 2); P(g, '#4a4e52', 3, 20, 2, 4); P(g, '#4a4e52', 9, 20, 2, 4); });
    mkObj('q_server' + s, 18, 28, g => { P(g, '#24282e', 0, 0, 18, 28); P(g, '#40464e', 0, 0, 18, 1); for (let y = 3; y < 25; y += 5) { P(g, '#363c44', 2, y, 14, 4); P(g, on ? '#4ac8ff' : '#5a2a22', 3, y + 1, 2, 1); P(g, on ? '#5ad15a' : '#2a2a2a', 6, y + 1, 1, 1); P(g, '#14161a', 9, y + 1, 6, 2); } });
    mkObj('q_fire' + s, 18, 14, g => { P(g, '#5a4026', 1, 9, 16, 3); P(g, '#7a5836', 2, 7, 14, 2); P(g, '#4a3420', 4, 5, 10, 2); P(g, '#8a6a46', 3, 9, 2, 1); P(g, '#8a6a46', 11, 8, 3, 1); P(g, '#6a6d70', 0, 12, 18, 2); if (on) { P(g, '#e8552a', 4, 2, 10, 6); P(g, '#ff9a3a', 6, 0, 6, 7); P(g, '#ffdf6a', 7, 3, 4, 4); } });
  }
  for (const on of [0, 1]) {
    const s = on ? '_on' : '';
    mkObj('q_ant' + s, 20, 40, g => { // антенна: сложенная в ящике, потом мачта с растяжками
      if (!on) { P(g, '#4a5a3a', 1, 32, 18, 7); P(g, '#5e704a', 1, 32, 18, 1); P(g, '#2a3420', 1, 38, 18, 1); for (const x of [4, 8, 12]) P(g, '#b0b4b8', x, 28 + x % 3, 1, 5); P(g, '#e3b341', 8, 35, 4, 1); return; }
      P(g, '#b0b4b8', 9, 1, 2, 37); P(g, '#e4e8ec', 9, 1, 1, 37); for (const [y, w] of [[3, 14], [7, 18], [11, 12]]) P(g, '#b0b4b8', 10 - w / 2, y, w, 1); for (let i = 0; i < 9; i++) { P(g, '#6a6e74', 8 - i, 20 + i * 2, 1, 2); P(g, '#6a6e74', 11 + i, 20 + i * 2, 1, 2); } P(g, '#ff5a3a', 9, 0, 2, 1); P(g, '#2a2c30', 6, 37, 8, 2); });
    mkObj('q_tag' + s, 16, 24, g => { // могила бойца: холмик, автомат штыком вниз, каска, жетон на ней
      P(g, '#4a3c2a', 1, 19, 14, 4); P(g, '#5e4c36', 3, 18, 10, 2); P(g, '#3a2e20', 1, 22, 14, 1); P(g, '#1e2024', 7, 7, 2, 12); P(g, '#7a4a2a', 6, 8, 4, 4); P(g, '#1e2024', 9, 12, 3, 2);
      P(g, '#5a6448', 4, 2, 8, 4); P(g, '#6e7a58', 5, 1, 6, 2); P(g, '#454d38', 3, 5, 10, 1); if (!on) { P(g, '#8a8f96', 5, 6, 1, 4); P(g, '#f0f4f8', 4, 10, 3, 3); P(g, '#a8b0b8', 5, 11, 1, 1); } });
    mkObj('q_tap' + s, 16, 32, g => { // столб связи с распределительной коробкой
      P(g, '#5a4430', 7, 0, 3, 32); P(g, '#7a5e42', 7, 0, 1, 32); P(g, '#5a4430', 1, 3, 14, 2); for (const x of [2, 12]) P(g, '#c8d0d4', x, 1, 2, 2); P(g, '#1a1a1a', 10, 5, 1, 11); P(g, '#6a7076', 4, 15, 9, 10); P(g, '#8a9096', 4, 15, 9, 1); P(g, '#24282c', 5, 17, 7, 6); P(g, '#c8a24a', 6, 19, 5, 1);
      if (on) { P(g, '#1a1c20', 6, 20, 5, 4); P(g, '#7adfff', 7, 21, 2, 1); P(g, '#7adfff', 13, 13, 1, 3); P(g, '#7adfff', 15, 11, 1, 7); } });
    mkObj('q_jam' + s, 24, 32, g => { // глушилка: ящик с тремя штырями
      P(g, '#3a4430', 2, 14, 20, 17); P(g, '#4e5a40', 2, 14, 20, 2); P(g, '#242a1e', 2, 29, 20, 2); for (const x of [5, 11, 17]) { P(g, '#1a1c1e', x, 1, 2, 13); P(g, on ? '#3a3c3e' : '#ff5a3a', x, 0, 2, 2); }
      P(g, '#14180f', 5, 18, 9, 5); P(g, on ? '#2a3428' : '#ff8a4a', 6, on ? 20 : 19, 7, 1); if (!on) { P(g, '#ff8a4a', 7, 21, 2, 1); P(g, '#ff8a4a', 10, 18, 2, 1); } P(g, on ? '#3a3a30' : '#c8352a', 17, 19, 2, 2); for (let x = 5; x < 20; x += 3) P(g, '#242a1e', x, 25, 2, 2); });
  }
  mkObj('q_meet', 18, 16, g => { P(g, '#6a4c30', 1, 8, 16, 8); P(g, '#8a6a46', 1, 8, 16, 1); P(g, '#4a3420', 1, 12, 16, 1); P(g, '#4a3420', 8, 9, 1, 7); P(g, '#2a2c2e', 7, 0, 5, 1); P(g, '#ffdf8a', 7, 2, 5, 5); P(g, '#fff6d0', 9, 3, 1, 3); P(g, '#2a2c2e', 6, 7, 7, 1); P(g, '#2a2c2e', 6, 1, 1, 6); P(g, '#2a2c2e', 12, 1, 1, 6); }); // фонарь на ящике
  mkObj('q_rail', 18, 8, g => { P(g, '#e3b341', 0, 0, 5, 1); P(g, '#e3b341', 0, 0, 1, 3); P(g, '#e3b341', 13, 0, 5, 1); P(g, '#e3b341', 17, 0, 1, 3); P(g, '#e3b341', 0, 7, 5, 1); P(g, '#e3b341', 0, 5, 1, 3); P(g, '#e3b341', 13, 7, 5, 1); P(g, '#e3b341', 17, 5, 1, 3); });
  mkObj('q_charge', 14, 9, g => { for (const y of [2, 5]) { P(g, '#b0362a', 1, y, 11, 3); P(g, '#d0503a', 1, y, 11, 1); } P(g, '#1a1a1a', 5, 2, 2, 6); P(g, '#d8c8a0', 12, 1, 1, 3); P(g, '#ffdf6a', 12, 0, 2, 1); });
  mkObj('q_crater', 24, 10, g => { P(g, '#1c1a16', 3, 2, 18, 6); P(g, '#0e0d0b', 6, 3, 12, 4); P(g, '#8a8f96', 0, 1, 6, 1); P(g, '#8a8f96', 1, 0, 1, 1); P(g, '#8a8f96', 18, 2, 6, 1); P(g, '#5a4a3a', 2, 7, 4, 2); P(g, '#5a4a3a', 17, 7, 5, 2); });
  for (const [s, gen, on] of [['', 0, 0], ['_gen', 1, 0], ['_on', 1, 1]]) mkObj('q_radio' + s, 42, 58, g => { // мачта, аппаратная, рядом генератор
    P(g, '#8a8f96', 9, 0, 1, 50); P(g, '#8a8f96', 15, 14, 1, 36); for (let y = 4; y < 48; y += 6) { P(g, '#6a6e74', 9, y, 6, 1); P(g, '#5a5e64', 10 + (y % 5), y + 3, 3, 1); } P(g, '#b0b4b8', 3, 4, 13, 1); P(g, '#b0b4b8', 5, 9, 9, 1); P(g, on ? '#ff5a3a' : '#5a2a22', 8, 0, 3, 2);
    P(g, '#4a5a3a', 2, 36, 22, 21); P(g, '#5e704a', 2, 36, 22, 2); P(g, '#1a1e18', 4, 40, 18, 7); P(g, on ? '#6af08a' : '#2a3428', 5, 41, 8, 5); P(g, on ? '#e3b341' : '#3a3a30', 15, 41, 2, 2); P(g, on ? '#5ad15a' : '#3a3a30', 18, 41, 2, 2); for (let x = 5; x < 21; x += 4) P(g, '#8a907c', x, 50, 2, 2); P(g, '#2a3420', 2, 55, 22, 2);
    if (gen) { P(g, '#c8352a', 28, 45, 13, 2); P(g, '#a88a34', 28, 47, 13, 9); P(g, '#1e2024', 30, 49, 5, 5); P(g, on ? '#5ad15a' : '#c8352a', 37, 49, 2, 2); P(g, '#2a2c30', 28, 56, 13, 2); P(g, '#1a1a1c', 24, 53, 4, 1); }
    else { P(g, '#1a1a1c', 24, 53, 5, 1); P(g, '#c8453a', 29, 52, 2, 3); } });
  mkObj('d_billboard', 30, 30, g => { P(g, '#5a5d60', 6, 14, 2, 16); P(g, '#5a5d60', 22, 14, 2, 16); P(g, '#e8e0c0', 0, 0, 30, 15); P(g, '#c8453a', 1, 1, 28, 6); P(g, '#fff', 3, 3, 12, 2); P(g, '#3a6a8a', 1, 7, 28, 7); P(g, '#e3b341', 18, 9, 9, 3); });
})();

// ---------- Иконки предметов (16x16 → dataURL для интерфейса) ----------
const ICON = {};
(function buildIcons() {
  const draw = {
    kedr: g => g.drawImage(GUNS.kedr, 2, 6), sks: g => g.drawImage(GUNS.sks, -2, 6), akm: g => g.drawImage(GUNS.akm, 0, 5),
    a762: g => { P(g, '#5a4a3a', 2, 8, 12, 6); P(g, '#6a5a48', 2, 8, 12, 2); for (let x = 3; x < 13; x += 3) { P(g, '#c8a24a', x, 1, 2, 7); P(g, '#6a6a6a', x, 0, 2, 1); } },
    sup: g => { P(g, '#2a2b2e', 1, 6, 14, 4); P(g, '#45484c', 1, 6, 14, 1); P(g, '#1a1a1c', 4, 6, 1, 4); P(g, '#1a1a1c', 11, 6, 1, 4); P(g, '#0e0e10', 15, 7, 1, 2); },
    reddot: g => { P(g, '#2a2b2e', 2, 11, 12, 2); P(g, '#232528', 4, 3, 8, 8); P(g, '#5a8a9a', 5, 4, 6, 6); P(g, '#7aaaba', 5, 4, 2, 2); P(g, '#ff3a2a', 8, 7, 1, 1); },
    pso: g => { P(g, '#232528', 1, 7, 14, 3); P(g, '#2a2b2e', 0, 6, 4, 5); P(g, '#2a2b2e', 11, 5, 5, 6); P(g, '#2a2b2e', 7, 4, 2, 3); P(g, '#3a6a8a', 15, 6, 1, 4); P(g, '#45484c', 1, 7, 14, 1); P(g, '#1a1a1c', 5, 11, 2, 2); },
    grip: g => { P(g, '#45484c', 3, 2, 10, 2); P(g, '#2a2b2e', 6, 4, 4, 10); P(g, '#1a1a1c', 6, 7, 4, 1); P(g, '#1a1a1c', 6, 10, 4, 1); P(g, '#3a3d41', 6, 4, 1, 10); },
    tlight: g => { P(g, '#2a2b2e', 2, 6, 10, 4); P(g, '#3a3d41', 11, 5, 4, 6); P(g, '#f0e8a0', 14, 6, 1, 4); P(g, '#1a1a1c', 4, 5, 2, 1); P(g, '#45484c', 2, 6, 10, 1); },
    pm: g => g.drawImage(GUNS.pm, 4, 6), ak74: g => g.drawImage(GUNS.ak74, 0, 5), toz: g => g.drawImage(GUNS.toz, -1, 6),
    a9: g => { P(g, '#8a7a4a', 2, 7, 12, 7); P(g, '#a08e5a', 2, 7, 12, 2); for (let x = 4; x < 12; x += 3) { P(g, '#c8a24a', x, 3, 2, 4); P(g, '#8a8f96', x, 2, 2, 1); } },
    a545: g => { P(g, '#4a5a3a', 2, 7, 12, 7); P(g, '#5a6a48', 2, 7, 12, 2); for (let x = 3; x < 13; x += 3) { P(g, '#c8a24a', x, 2, 2, 5); P(g, '#6a6a6a', x, 1, 2, 1); } },
    a12: g => { for (let i = 0; i < 3; i++) { P(g, '#a83228', 2 + i * 4, 3, 3, 9); P(g, '#c84a3a', 2 + i * 4, 3, 1, 9); P(g, '#c8a24a', 2 + i * 4, 12, 3, 2); } },
    bandage: g => { disc(g, 8, 8, 5, '#e8e4d8'); disc(g, 8, 8, 2, '#b8b4a8'); P(g, '#e8e4d8', 10, 11, 5, 3); },
    medkit: g => { P(g, '#b8352a', 2, 4, 12, 10); P(g, '#d8453a', 2, 4, 12, 2); P(g, '#f0f0e8', 7, 6, 2, 6); P(g, '#f0f0e8', 5, 8, 6, 2); P(g, '#3a3a3a', 6, 2, 4, 2); },
    stew: g => { P(g, '#8a8f96', 3, 3, 10, 11); P(g, '#b0b4b8', 3, 3, 10, 2); P(g, '#a03a2a', 3, 7, 10, 5); P(g, '#e3b341', 6, 9, 4, 1); },
    bolts: g => { const r = R(3); for (let i = 0; i < 6; i++) { const x = 2 + r() * 10 | 0, y = 3 + r() * 9 | 0; P(g, '#8a8f96', x, y, 3, 3); P(g, '#b8bcc2', x, y, 2, 1); P(g, '#4a4e54', x + 1, y + 1); } },
    wires: g => { for (let a = 0; a < 6.28; a += .2) { P(g, '#c8453a', 8 + Math.cos(a) * 5 | 0, 8 + Math.sin(a) * 5 | 0); P(g, '#3a6ac8', 8 + Math.cos(a) * 3 | 0, 8 + Math.sin(a) * 3 | 0); } P(g, '#c8a24a', 13, 4, 2, 1); },
    tape: g => { disc(g, 8, 8, 6, '#2a5aa8'); disc(g, 8, 8, 3, '#1a1a1a'); disc(g, 8, 8, 2, '#c8b88a'); P(g, '#3a6ac8', 4, 4, 3, 1); },
    powder: g => { P(g, '#3a3a3a', 4, 2, 8, 12); P(g, '#5a5a5a', 4, 2, 8, 1); P(g, '#d86a2a', 4, 6, 8, 4); P(g, '#1a1a1a', 6, 7, 4, 2); },
    alcohol: g => { P(g, '#a8c0c8', 5, 5, 6, 9); P(g, '#c8e0e8', 5, 5, 2, 9); P(g, '#a8c0c8', 7, 1, 2, 4); P(g, '#3a3a3a', 7, 0, 2, 1); P(g, '#e8e4d8', 5, 8, 6, 3); },
    fuel: g => { P(g, '#b0362a', 2, 3, 12, 11); P(g, '#c8483a', 2, 3, 12, 2); P(g, '#8a2a20', 5, 6, 6, 6); P(g, '#1a1a1a', 10, 1, 3, 2); P(g, '#1a1a1a', 4, 1, 4, 2); },
    battery: g => { P(g, '#2a2a2e', 2, 5, 12, 9); P(g, '#3a3a40', 2, 5, 12, 2); P(g, '#c8453a', 4, 3, 2, 2); P(g, '#8a8f96', 10, 3, 2, 2); P(g, '#e3b341', 5, 9, 6, 2); },
    gpu: g => { P(g, '#2a6a3a', 1, 4, 14, 9); P(g, '#3a2a2a', 1, 4, 14, 2); disc(g, 6, 9, 3, '#1a1a1a'); disc(g, 6, 9, 1, '#5a5a5a'); P(g, '#c8a24a', 2, 13, 10, 1); P(g, '#8a8f96', 11, 7, 3, 4); },
    helm1: g => { P(g, '#5a6448', 4, 3, 8, 2); P(g, '#5a6448', 3, 5, 10, 4); P(g, '#5a6448', 2, 8, 12, 2); P(g, '#76825f', 5, 3, 4, 1); P(g, '#76825f', 4, 4, 2, 3); P(g, '#3b422f', 2, 9, 12, 1); P(g, '#3a2c20', 4, 10, 1, 3); P(g, '#3a2c20', 11, 10, 1, 3); P(g, '#3a2c20', 5, 13, 6, 1); },
    helm2: g => { P(g, '#66704a', 4, 2, 8, 2); P(g, '#66704a', 3, 4, 10, 5); P(g, '#66704a', 2, 7, 3, 5); P(g, '#66704a', 11, 7, 3, 5); P(g, '#7f8a5e', 5, 2, 4, 1); for (const [x, y] of [[4, 4], [8, 3], [10, 5], [3, 8], [12, 9]]) P(g, '#454d31', x, y, 2, 1); P(g, '#1e2124', 2, 6, 12, 1); P(g, '#1e2124', 4, 5, 8, 3); P(g, '#4d6c7c', 5, 6, 6, 1); P(g, '#7fa6b8', 5, 6, 2, 1); P(g, '#2a2620', 4, 12, 1, 2); P(g, '#2a2620', 11, 12, 1, 2); P(g, '#2a2620', 5, 13, 6, 1); },
    helm3: g => { P(g, '#9a855a', 4, 4, 8, 2); P(g, '#9a855a', 3, 6, 10, 3); P(g, '#9a855a', 2, 8, 3, 3); P(g, '#b8a274', 5, 4, 3, 1); for (const [x, y] of [[4, 6], [10, 7], [3, 9]]) P(g, '#776644', x, y, 2, 1); P(g, '#6b5c3c', 5, 9, 8, 1); P(g, '#23262a', 3, 10, 3, 3); P(g, '#8a7a54', 4, 11, 1, 1); P(g, '#1c1f22', 9, 1, 2, 5); P(g, '#1c1f22', 11, 1, 4, 3); P(g, '#5fd08a', 14, 2, 1, 1); P(g, '#2a2620', 6, 12, 1, 2); P(g, '#2a2620', 7, 13, 5, 1); },
    vest1: g => { P(g, '#5a6440', 3, 2, 10, 12); P(g, '#5a6440', 2, 1, 4, 2); P(g, '#5a6440', 10, 1, 4, 2); P(g, '#2a2a20', 6, 1, 4, 4); P(g, '#6c7850', 3, 5, 10, 1); P(g, '#454e30', 4, 9, 3, 3); P(g, '#454e30', 9, 9, 3, 3); },
    vest2: g => { P(g, '#3c4530', 2, 2, 12, 13); P(g, '#3c4530', 2, 0, 4, 2); P(g, '#3c4530', 10, 0, 4, 2); P(g, '#1e221a', 6, 0, 4, 4); P(g, '#55603f', 4, 5, 8, 4); P(g, '#2e3424', 3, 10, 3, 4); P(g, '#2e3424', 7, 10, 2, 4); P(g, '#2e3424', 10, 10, 3, 4); },
    pack1: g => { disc(g, 8, 9, 5, '#7a6a48'); P(g, '#7a6a48', 6, 2, 4, 3); P(g, '#5a4e34', 5, 4, 6, 1); P(g, '#8a7a56', 5, 7, 2, 3); P(g, '#3a3022', 3, 6, 1, 7); },
    pack2: g => { P(g, '#4a5a38', 3, 3, 10, 12); P(g, '#5a6a48', 3, 2, 10, 4); P(g, '#3a4628', 3, 6, 10, 1); P(g, '#3a4628', 1, 8, 2, 6); P(g, '#3a4628', 13, 8, 2, 6); P(g, '#c8a24a', 7, 5, 2, 1); P(g, '#3a4628', 5, 9, 6, 4); },
    chain: g => { for (let a = 0.2; a < 3; a += .3) { const x = 8 + Math.cos(a) * 6, y = 5 + Math.sin(a) * 7; P(g, '#e0b84a', x | 0, y | 0, 2, 2); P(g, '#fff0a0', x | 0, y | 0); } },
    grenade: g => { disc(g, 8, 10, 5, '#3a4a2a'); disc(g, 7, 9, 2, '#4f6338'); P(g, '#8a8f96', 6, 2, 4, 4); P(g, '#c8a24a', 10, 3, 4, 1); P(g, '#c8a24a', 13, 3, 1, 4); },
    water: g => { P(g, '#6a9ac8', 5, 4, 6, 11); P(g, '#a8d0f0', 6, 5, 1, 9); P(g, '#3a6a98', 5, 9, 6, 2); P(g, '#2a5a9a', 6, 1, 4, 3); },
    splint: g => { P(g, '#c8a878', 2, 3, 3, 11); P(g, '#c8a878', 11, 3, 3, 11); P(g, '#e8e4d8', 1, 5, 14, 2); P(g, '#e8e4d8', 1, 10, 14, 2); },
  };
  // ключи: общий вид, цвет бородки свой у каждой локации
  Object.keys(KEYS).forEach((k, i) => { draw['key_' + k] = g => { disc(g, 5, 8, 4, '#c8a24a'); disc(g, 5, 8, 2, '#0000'); g.clearRect(4, 7, 2, 2); P(g, '#c8a24a', 8, 7, 7, 2); P(g, ['#d0453a', '#5ad15a', '#4a9ad0', '#e0e0e0', '#8a5ad0', '#e07a30', '#e0d040'][i], 11, 9, 2, 3); P(g, '#c8a24a', 14, 9, 1, 2); }; });
  for (const k in GUN_OFS) if (!draw[k]) draw[k] = g => g.drawImage(GUNS[k], ...GUN_OFS[k]);
  Object.assign(draw, {
    tablet: g => { P(g, '#2a2b2e', 2, 2, 12, 12); P(g, '#3a6a8a', 3, 3, 10, 9); P(g, '#5ad15a', 5, 5, 4, 1); P(g, '#e3b341', 5, 7, 6, 1); P(g, '#c8352a', 9, 9, 2, 2); P(g, '#45484c', 7, 12, 2, 1); },
    cipher: g => { P(g, '#5a2a20', 3, 2, 10, 12); P(g, '#7a3a2a', 3, 2, 10, 1); P(g, '#e8e4d8', 5, 4, 6, 8); for (let y = 5; y < 11; y += 2) P(g, '#3a3a3a', 6, y, 4, 1); P(g, '#c8a24a', 12, 6, 1, 4); },
    falcon: g => { P(g, '#8a8f96', 1, 5, 14, 9); P(g, '#b0b4b8', 1, 5, 14, 2); P(g, '#3a3a3a', 6, 2, 4, 3); P(g, '#e3b341', 7, 8, 2, 2); P(g, '#c8352a', 2, 12, 12, 1); },
    qgen: g => { P(g, '#c8352a', 1, 2, 14, 2); P(g, '#c8352a', 1, 2, 1, 11); P(g, '#c8352a', 14, 2, 1, 11); P(g, '#a88a34', 3, 5, 10, 8); P(g, '#c8a84a', 3, 5, 10, 1); P(g, '#1e2024', 4, 7, 4, 4); P(g, '#e8e4d8', 10, 7, 2, 2); P(g, '#5ad15a', 10, 10, 1, 1); P(g, '#2a2c30', 2, 13, 12, 2); },
    qcharge: g => { for (const x of [3, 6, 9]) { P(g, '#b0362a', x, 4, 3, 10); P(g, '#d0503a', x, 4, 1, 10); } P(g, '#1a1a1a', 3, 7, 9, 2); P(g, '#d8c8a0', 9, 1, 1, 3); P(g, '#d8c8a0', 10, 1, 3, 1); P(g, '#ffdf6a', 13, 0, 2, 2); },
    qflare: g => { P(g, '#c8352a', 6, 6, 4, 9); P(g, '#e0584a', 6, 6, 1, 9); P(g, '#e8e4d8', 6, 10, 4, 1); P(g, '#ff9a3a', 6, 2, 4, 4); P(g, '#ffdf6a', 7, 1, 2, 4); },
    qparcel: g => { P(g, '#b8925a', 2, 4, 12, 10); P(g, '#d0aa70', 2, 4, 12, 2); P(g, '#8a3a2a', 7, 4, 2, 10); P(g, '#8a3a2a', 2, 8, 12, 1); P(g, '#a84a38', 6, 2, 4, 2); },
    qant: g => { P(g, '#b0b4b8', 7, 1, 2, 14); P(g, '#e4e8ec', 7, 1, 1, 14); P(g, '#b0b4b8', 2, 3, 12, 1); P(g, '#b0b4b8', 1, 6, 14, 1); P(g, '#b0b4b8', 3, 9, 10, 1); P(g, '#2a2c30', 5, 14, 6, 2); P(g, '#ff5a3a', 7, 0, 2, 1); },
    qbug: g => { P(g, '#1a1c20', 4, 6, 8, 7); P(g, '#3a3e44', 4, 6, 8, 1); P(g, '#7adfff', 6, 8, 2, 2); P(g, '#c8a24a', 10, 9, 1, 2); P(g, '#c8453a', 2, 12, 3, 1); P(g, '#c8453a', 1, 13, 1, 2); P(g, '#8a8f96', 11, 1, 1, 5); },
    qmed: g => { P(g, '#5a6a40', 1, 4, 14, 10); P(g, '#728452', 1, 4, 14, 2); P(g, '#3a4428', 1, 13, 14, 1); P(g, '#3a4428', 6, 2, 4, 2); P(g, '#e8e4d8', 5, 6, 6, 6); P(g, '#c8352a', 7, 7, 2, 4); P(g, '#c8352a', 6, 8, 4, 2); },
    qlamp: g => { disc(g, 8, 6, 5, '#a8d8e8'); disc(g, 6, 4, 1, '#f0fcff'); P(g, '#e3b341', 7, 6, 2, 4); P(g, '#8a8f96', 5, 11, 6, 4); P(g, '#5a5e64', 5, 12, 6, 1); P(g, '#5a5e64', 5, 14, 6, 1); },
    comp: g => { P(g, '#3a3d41', 3, 5, 10, 6); P(g, '#55585c', 3, 5, 10, 1); for (let x = 5; x < 12; x += 2) P(g, '#151517', x, 7, 1, 2); },
    cobra: g => { P(g, '#2a2b2e', 2, 11, 12, 2); P(g, '#232528', 3, 4, 10, 7); P(g, '#5a8a6a', 5, 5, 6, 5); P(g, '#5ad15a', 8, 7, 1, 1); P(g, '#232528', 12, 2, 2, 3); },
    laser: g => { P(g, '#2a2b2e', 2, 6, 10, 4); P(g, '#45484c', 2, 6, 10, 1); P(g, '#ff2a2a', 12, 7, 3, 1); P(g, '#ff8a7a', 12, 7, 1, 1); },
    extmag: g => { P(g, '#2a2b2e', 5, 1, 6, 4); for (let i = 0; i < 9; i++) P(g, '#2a2b2e', 5 + (i / 3 | 0), 5 + i, 6, 1); P(g, '#45484c', 5, 1, 1, 13); },
    vest3: g => { P(g, '#2e3a2a', 2, 2, 12, 13); P(g, '#2e3a2a', 1, 0, 5, 3); P(g, '#2e3a2a', 10, 0, 5, 3); P(g, '#151a12', 6, 0, 4, 4); P(g, '#45523a', 3, 5, 10, 4); for (let x = 3; x < 13; x += 3) P(g, '#20281c', x, 10, 2, 4); P(g, '#c8a24a', 7, 6, 2, 1); },
    pack3: g => { P(g, '#3a4030', 2, 2, 12, 13); P(g, '#4a5238', 2, 1, 12, 4); P(g, '#2a3020', 2, 5, 12, 1); P(g, '#2a3020', 0, 6, 2, 8); P(g, '#2a3020', 14, 6, 2, 8); P(g, '#2a3020', 4, 8, 3, 5); P(g, '#2a3020', 9, 8, 3, 5); P(g, '#c8a24a', 7, 3, 2, 1); },
  });
  // шлемы и новый лут
  const can = (c, hi, band) => g => { P(g, c, 5, 2, 6, 12); P(g, hi, 6, 3, 1, 10); P(g, '#b8bcc2', 5, 1, 6, 1); P(g, '#8a8f96', 5, 14, 6, 1); P(g, band, 5, 6, 6, 3); };
  Object.assign(draw, {
    helm0: g => { P(g, '#d8702a', 4, 3, 8, 2); P(g, '#d8702a', 3, 5, 10, 5); P(g, '#f09a50', 4, 4, 2, 4); P(g, '#f0a868', 7, 2, 2, 8); P(g, '#a8501a', 1, 10, 14, 1); P(g, '#c8642a', 1, 9, 14, 1); P(g, '#3a3a34', 4, 11, 1, 2); P(g, '#3a3a34', 11, 11, 1, 2); P(g, '#3a3a34', 5, 13, 6, 1); },
    helm4: g => { P(g, '#7d8890', 4, 1, 8, 2); P(g, '#7d8890', 2, 3, 12, 10); P(g, '#a6b2ba', 4, 2, 4, 1); P(g, '#a6b2ba', 3, 3, 1, 5); P(g, '#5a646c', 2, 12, 12, 2); P(g, '#68737b', 4, 5, 10, 7); P(g, '#101418', 5, 6, 9, 3); P(g, '#5f8ea8', 6, 6, 4, 1); P(g, '#3e474e', 7, 10, 5, 1); P(g, '#3e474e', 3, 9, 1, 2); },
    energy: can('#2a2c34', '#5ad15a', '#7ae03a'),
    choco: g => { P(g, '#5a2e1a', 2, 4, 12, 9); P(g, '#c8352a', 2, 4, 7, 9); P(g, '#e85a4a', 2, 4, 7, 1); P(g, '#e8c060', 3, 7, 5, 2); P(g, '#e0e0d8', 9, 4, 1, 9); for (const x of [10, 12]) for (const y of [5, 8, 11]) P(g, '#7a4428', x, y, 2, 2); },
    galety: g => { P(g, '#6a7048', 2, 2, 12, 12); P(g, '#828a5c', 2, 2, 12, 2); P(g, '#d8b878', 4, 6, 8, 6); for (const x of [5, 7, 9]) for (const y of [7, 9]) P(g, '#9a7844', x, y, 1, 1); P(g, '#e8cc90', 4, 6, 8, 1); },
    milk: g => { P(g, '#2a5ab0', 3, 3, 10, 11); P(g, '#f0f0e8', 3, 6, 10, 4); P(g, '#c8ccd0', 3, 2, 10, 2); P(g, '#3a72d0', 4, 10, 3, 3); P(g, '#2a5ab0', 6, 7, 4, 2); P(g, '#8a8f96', 3, 13, 10, 1); },
    tourniquet: g => { P(g, '#c8642a', 2, 5, 12, 3); P(g, '#e0803a', 2, 5, 12, 1); P(g, '#c8642a', 2, 5, 3, 7); P(g, '#c8642a', 2, 10, 10, 3); P(g, '#a04a1a', 2, 12, 10, 1); P(g, '#1a1a1c', 7, 3, 2, 11); P(g, '#45484c', 7, 3, 1, 11); },
    analgin: g => { P(g, '#c8ccd0', 2, 4, 12, 9); P(g, '#e4e8ea', 2, 4, 12, 1); for (const x of [4, 7, 10]) for (const y of [6, 9]) { P(g, '#f8f8f4', x, y, 2, 2); P(g, '#9aa0a6', x, y + 2, 2, 1); } P(g, '#3a72d0', 2, 12, 12, 1); },
    stim: g => { for (let i = 0; i < 8; i++) P(g, i < 5 ? '#d8e4d8' : '#e8a03a', 4 + i, 11 - i, 3, 3); P(g, '#5ad15a', 6, 9, 2, 2); P(g, '#5ad15a', 7, 8, 2, 2); P(g, '#8a8f96', 3, 13, 1, 1); P(g, '#8a8f96', 2, 14, 1, 1); P(g, '#c8352a', 12, 2, 3, 3); },
    repkit: g => { P(g, '#4a5a3a', 1, 5, 14, 9); P(g, '#5e704a', 1, 5, 14, 2); P(g, '#2a3020', 5, 3, 6, 1); P(g, '#2a3020', 5, 3, 1, 2); P(g, '#2a3020', 10, 3, 1, 2); P(g, '#b0b6bc', 4, 9, 7, 2); P(g, '#b0b6bc', 3, 8, 2, 1); P(g, '#b0b6bc', 3, 11, 2, 1); P(g, '#e3b341', 11, 9, 2, 2); },
    cloth: g => { P(g, '#7a6a8a', 2, 9, 12, 5); P(g, '#5a6a8a', 2, 5, 12, 4); P(g, '#7a8aaa', 2, 5, 12, 1); P(g, '#9a8aaa', 2, 9, 12, 1); P(g, '#a8664a', 3, 2, 10, 3); P(g, '#c4826a', 3, 2, 10, 1); P(g, '#4a5a78', 12, 5, 2, 4); },
    chip: g => { P(g, '#2a6a3a', 2, 3, 12, 10); P(g, '#3a8a4a', 2, 3, 12, 1); P(g, '#1a1a1c', 5, 5, 5, 5); P(g, '#3a3d41', 5, 5, 5, 1); for (let y = 5; y < 10; y += 2) { P(g, '#c8ccd0', 4, y); P(g, '#c8ccd0', 10, y); } P(g, '#c8a24a', 3, 12, 10, 1); P(g, '#c8a24a', 12, 5, 1, 3); },
    cash: g => { P(g, '#4a7a4a', 3, 3, 12, 6); P(g, '#5f9a5c', 1, 6, 13, 7); P(g, '#86c07e', 1, 6, 13, 1); P(g, '#3e6a40', 1, 12, 13, 1); disc(g, 7, 9, 2, '#a8d89c'); P(g, '#3e6a40', 7, 8, 1, 3); P(g, '#e8dcb0', 10, 6, 2, 7); P(g, '#c8b888', 10, 12, 2, 1); },
    cigs: g => { P(g, '#e8e4d8', 4, 5, 8, 9); P(g, '#c8352a', 4, 8, 8, 6); P(g, '#e3b341', 7, 10, 2, 2); P(g, '#f4f0e4', 5, 1, 2, 4); P(g, '#f4f0e4', 8, 2, 2, 3); P(g, '#d8903a', 5, 1, 2, 1); P(g, '#d8903a', 8, 2, 2, 1); },
    lighter: g => { P(g, '#b0b6bc', 5, 7, 6, 7); P(g, '#d4dade', 5, 7, 2, 7); P(g, '#8a8f96', 5, 6, 6, 1); P(g, '#8a8f96', 10, 2, 3, 4); P(g, '#5a5e64', 6, 4, 4, 2); P(g, '#ff9a3a', 7, 1, 2, 3); P(g, '#ffe06a', 7, 2, 1, 2); P(g, '#8a8f96', 8, 10, 2, 2); },
    coins: g => { for (const [x, y] of [[5, 11], [10, 11], [8, 7]]) { disc(g, x, y, 3, '#a07a3a'); disc(g, x, y, 2, '#d8b05a'); P(g, '#f4dc90', x - 1, y - 1, 1, 1); P(g, '#a07a3a', x, y, 1, 1); } },
    ring: g => { disc(g, 8, 10, 5, '#e0b84a'); g.clearRect(6, 7, 5, 6); g.clearRect(5, 8, 7, 4); P(g, '#fff0a0', 4, 7, 1, 3); P(g, '#a8d8f0', 6, 1, 4, 3); P(g, '#e8f8ff', 7, 1, 1, 2); P(g, '#c8983a', 6, 4, 4, 1); },
    watch: g => { P(g, '#5a3a24', 6, 0, 4, 16); P(g, '#7a5236', 6, 0, 1, 16); disc(g, 8, 8, 5, '#b0b6bc'); disc(g, 8, 8, 3, '#1e2a24'); P(g, '#e8e4d8', 8, 6, 1, 3); P(g, '#e8e4d8', 8, 8, 2, 1); P(g, '#d0453a', 7, 10, 2, 1); P(g, '#8a8f96', 13, 7, 1, 2); },
    phone: g => { P(g, '#1a1b1e', 4, 1, 8, 14); P(g, '#2a4a6a', 5, 2, 6, 11); P(g, '#4a7aa0', 5, 2, 6, 3); P(g, '#a8c8e0', 9, 3, 1, 2); P(g, '#a8c8e0', 8, 5, 1, 2); P(g, '#a8c8e0', 7, 7, 1, 2); P(g, '#a8c8e0', 9, 7, 2, 1); P(g, '#45484c', 7, 14, 2, 1); },
    hdd: g => { P(g, '#8a9098', 2, 2, 12, 12); P(g, '#aab0b8', 2, 2, 12, 1); disc(g, 7, 7, 4, '#d0d6dc'); disc(g, 7, 7, 1, '#5a6068'); P(g, '#3a3f46', 9, 9, 4, 1); P(g, '#3a3f46', 12, 9, 1, 3); P(g, '#2a6a3a', 2, 12, 12, 2); P(g, '#c8a24a', 4, 13, 6, 1); },
    camera: g => { P(g, '#b0b6bc', 1, 4, 14, 3); P(g, '#c8ced4', 4, 2, 5, 2); P(g, '#3a2a20', 1, 7, 14, 6); P(g, '#8a8f96', 1, 13, 14, 1); disc(g, 8, 9, 3, '#8a8f96'); disc(g, 8, 9, 2, '#1a2430'); P(g, '#6a9ac8', 7, 8, 1, 1); P(g, '#1a1a1c', 11, 5, 2, 1); P(g, '#c8a24a', 2, 3, 2, 1); },
    laptop: g => { P(g, '#2a2c30', 2, 2, 12, 8); P(g, '#3a5a8a', 3, 3, 10, 6); P(g, '#5a82b8', 3, 3, 10, 2); P(g, '#e8e4d8', 4, 6, 4, 1); P(g, '#e8e4d8', 4, 7, 6, 1); P(g, '#8a8f96', 1, 11, 14, 3); P(g, '#a8aeb4', 1, 11, 14, 1); P(g, '#3a3d41', 3, 12, 10, 1); P(g, '#5a5e64', 6, 13, 4, 1); },
    medal: g => { P(g, '#c8352a', 5, 0, 6, 6); P(g, '#e8c04a', 7, 0, 2, 6); disc(g, 8, 10, 3, '#c8983a'); P(g, '#e8c04a', 7, 5, 2, 10); P(g, '#e8c04a', 3, 9, 10, 2); P(g, '#c8352a', 7, 9, 2, 2); P(g, '#fff0a0', 7, 6, 1, 2); },
    icon: g => { P(g, '#6a4420', 3, 0, 10, 16); P(g, '#c8983a', 4, 1, 8, 14); disc(g, 8, 6, 3, '#f0d070'); P(g, '#8a5a3a', 7, 4, 3, 4); P(g, '#4a2a1a', 7, 3, 3, 1); P(g, '#8a2a24', 5, 9, 6, 5); P(g, '#2a4a7a', 7, 10, 2, 4); P(g, '#e8c890', 6, 10, 1, 2); },
    samovar: g => { P(g, '#c87a34', 4, 4, 8, 7); P(g, '#e09a50', 5, 4, 2, 7); P(g, '#a85a20', 4, 10, 8, 1); P(g, '#c87a34', 6, 11, 4, 2); P(g, '#a85a20', 4, 13, 8, 2); P(g, '#e09a50', 6, 2, 4, 2); P(g, '#3a3a3a', 7, 0, 2, 2); P(g, '#a85a20', 2, 5, 2, 1); P(g, '#a85a20', 2, 5, 1, 3); P(g, '#a85a20', 12, 5, 2, 1); P(g, '#a85a20', 13, 5, 1, 3); P(g, '#e3b341', 7, 8, 2, 3); },
  });
  // бронебойные: пачка того же калибра, полоса и носики пуль окрашены
  for (const [id, base, col] of [['a9p', 'a9', '#c83a2a'], ['a545bp', 'a545', '#1a1a1a'], ['a762bp', 'a762', '#1a1a1a']]) draw[id] = g => { draw[base](g); P(g, col, 2, 11, 12, 2); for (let x = 3; x < 13; x += 3) P(g, col, x, base === 'a9' ? 2 : base === 'a545' ? 1 : 0, 2, 1); };
  draw.a12s = g => { for (let i = 0; i < 3; i++) { P(g, '#2a5aa8', 2 + i * 4, 3, 3, 9); P(g, '#3a6ac8', 2 + i * 4, 3, 1, 9); P(g, '#c8a24a', 2 + i * 4, 12, 3, 2); P(g, '#8a8f96', 2 + i * 4, 2, 3, 1); } };
  // чертёж: синий лист с сеткой и белым контуром детали
  for (const id of BLUEPRINTS) draw[id] = g => { P(g, '#2a5a9a', 1, 2, 14, 12); P(g, '#3a6ab0', 1, 2, 14, 1); for (let x = 3; x < 15; x += 3) P(g, '#4a7ac0', x, 3, 1, 11); for (let y = 5; y < 14; y += 3) P(g, '#4a7ac0', 1, y, 14, 1); P(g, '#e8f0ff', 4, 6, 7, 1); P(g, '#e8f0ff', 4, 6, 1, 5); P(g, '#e8f0ff', 10, 6, 1, 3); P(g, '#e8f0ff', 4, 10, 4, 1); P(g, '#e8f0ff', 12, 11, 2, 2); };
  for (const id in draw) { const c = cnv(16, 16), g = c.getContext('2d'); draw[id](g); outline(c, '#0a0a0a'); ICON[id] = c.toDataURL(); }
})();

// ---------- Портреты для диалогов (64×64) ----------
// иконки оружия с модулями (кэш по набору модулей)
const _gi = {};
// рисованные иконки стволов и модулей (img/guns, img/mods — нарезка листов Gemini)
// GANCH — точки крепления модулей на иконке ствола: дуло, верх ствольной коробки, низ цевья; mag — задний верхний угол магазина (у пистолетов — задний край низа рукояти)
const GANCH = {"pm":{"muzzle":[63,6],"sight":[30,1],"light":[51,14],"grip":[39,27],"mag":[2,49]},"aps":{"muzzle":[71,5],"sight":[33,1],"light":[57,13],"grip":[44,15],"mag":[2,48]},"mp133":{"muzzle":[168,3],"sight":[70,1],"light":[135,14],"grip":[104,14]},"rpk":{"muzzle":[176,9],"sight":[66,2],"light":[141,18],"grip":[109,15],"mag":[69,16]},"svd":{"muzzle":[206,10],"sight":[74,3],"light":[165,11],"grip":[128,14],"mag":[75,16]},"kedr":{"muzzle":[79,12],"sight":[34,2],"light":[64,21],"grip":[49,20],"mag":[39,25]},"ak74":{"muzzle":[150,8],"sight":[60,2],"light":[120,11],"grip":[93,13],"mag":[63,15]},"akm":{"muzzle":[149,10],"sight":[61,2],"light":[120,14],"grip":[93,15],"mag":[64,16]},"sks":{"muzzle":[172,5],"sight":[68,2],"light":[138,11],"grip":[107,13]},"toz":{"muzzle":[194,6],"sight":[92,1],"light":[156,13],"grip":[120,16]}};
// MAGCUT — где на иконке ствола штатный магазин: его стирают, когда стоит другой магазин
const MAGCUT = { ak74: [[62, 15], [75, 15], [86, 32], [84, 42], [70, 42], [62, 24]], akm: [[63, 16], [77, 16], [88, 34], [87, 46], [74, 46], [63, 26]],
  rpk: [[68, 16], [82, 16], [96, 36], [95, 50], [82, 50], [68, 26]], svd: [[75, 16], [93, 16], [93, 30], [89, 37], [74, 37]], kedr: [[38, 25], [48, 25], [48, 51], [38, 51]] };
// MODA — точка крепления на картинке модуля (tools/gen_mods.py); у модулей без неё — по старым правилам слота
const MODA = {"extmag":[4,1],"mag_r":[1,1],"mag_smg":[1,1],"mag_p":[1,1],"mag_mg":[1,1],"sup_p":[1,3],"sup_smg":[1,4],"sup_r":[1,4],"comp_p":[1,3],"comp_smg":[1,3],"comp_mg":[1,3],"comp_r":[1,3],"tlight_p":[8,1],"laser_p":[7,1]};
// RAIL — боковое крепление на левой стороне ствольной коробки (СВД, АК, РПК — заводская планка, СКС — боковой кронштейн). Стволы нарисованы справа, поэтому кронштейн уходит за коробку, а труба прицела лежит над крышкой
// у «Кедра» и ружей боковой планки нет: точка подобрана так, чтобы «Кобра» сидела сверху на коробке, низкое крепление спрятано за ней
// RAILA — точка на картинке прицела, которая ложится на планку; прицелы без неё ставятся сверху, в точку sight
const RAIL = { svd: [71, 13], ak74: [58, 12], akm: [59, 12], rpk: [64, 12], sks: [66, 12], kedr: [32, 12], mp133: [66, 11], toz: [86, 11] }, RAILA = { pso: [38, 24], cobra: [8, 19] };
const GIMG = {};
const isHD = id => id in GANCH; // крупная иконка: уменьшать сглаженно, а не по пикселю
for (const id in GANCH) { ICON[id] = 'img/guns/' + id + '.png'; (GIMG[id] = new Image()).src = ICON[id]; }
for (const id of Object.keys(ITEMS).filter(k => ITEMS[k].type === 'mod')) { ICON[id] = 'img/mods/' + id + '.png'; (GIMG[id] = new Image()).src = 'img/mods/' + id + '_s.png'; }
const gunReady = it => [it.id, ...Object.values(it.mods || {})].every(k => GIMG[k] && GIMG[k].complete);
// ствол с навешенными модулями на холсте с полями GPAD: одна и та же картинка для иконки и для оружия в руках
const GPAD = 48;
function gunCanvas(it) {
  // стволы и модули нарезаны в одном масштабе (~1.7 px/см), модули рисуются 1:1
  const m = it.mods || {}, G = GIMG[it.id], A = GANCH[it.id], pd = GPAD, c = cnv(G.width + pd * 2, G.height + pd * 2), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(G, pd, pd);
  if (m.mag && MAGCUT[it.id]) { // стереть штатный магазин
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); MAGCUT[it.id].forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](pd + x, pd + y)); g.fill(); g.restore();
  }
  for (const sl of ['mag', 'grip', 'light', 'muzzle', 'sight']) if (m[sl]) {
    const im = GIMG[m[sl]], [x, y] = A[sl], w = im.width, h = im.height, side = sl === 'sight' && RAIL[it.id] && RAILA[m[sl]], a = MODA[m[sl]];
    if (side) { // под картинку ствола
      g.save(); g.globalCompositeOperation = 'destination-over'; g.drawImage(im, pd + RAIL[it.id][0] - side[0], pd + RAIL[it.id][1] - side[1]); g.restore(); continue;
    }
    const [dx, dy] = a ? [x - a[0], y - a[1]] : sl === 'muzzle' ? [x, y - (h >> 1)] : sl === 'sight' ? [x - (w >> 1), y - h + 1] : [x - (w >> 1), y];
    g.drawImage(im, pd + dx, pd + dy, w, h);
  }
  return c;
}
// иконка ствола с модулями; пока картинки грузятся — голый ствол (без кэша)
function iconOf(it) {
  const m = it.mods; if (!m || !GANCH[it.id] || !Object.keys(m).length) return ICON[it.id];
  if (!gunReady(it)) return ICON[it.id];
  const key = it.id + JSON.stringify(m); if (_gi[key]) return _gi[key];
  const c = gunCanvas(it), g = c.getContext('2d');
  // обрезать пустые поля
  const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const o = cnv(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); return _gi[key] = o.toDataURL();
}

// ---------- Оружие в руках: та же картинка, что в инвентаре, уменьшенная и повёрнутая ----------
// пикселей картинки на один пиксель мира. Картинки в разном масштабе: длинные стволы ~1.7 px/см, «Кедр» 2.6, АПС 3.2, ПМ 4, поэтому у коротких свой k в GHOLD.
// Длинные все в одном масштабе (АКМ чуть короче роста персонажа), короткие крупнее реального примерно в полтора раза, иначе их не разглядеть
const GUN_K = 8, gunK = id => GHOLD[id].k || GUN_K;
// GHOLD — где на картинке ствола руки: g — ладонь на рукояти или шейке приклада, f — вторая рука на цевье (у «Кедра» — на магазине)
// out — ствол без приклада: держат на вытянутых руках, число — вынос ладони от груди; остальные упираются прикладом в плечо
const GHOLD = { pm: { k: 11.5, g: [12, 30], f: [17, 36], out: 6.5 }, aps: { k: 10.5, g: [12, 30], f: [17, 36], out: 6.5 }, kedr: { k: 9, g: [16, 36], f: [43, 36], out: 4 },
  ak74: { g: [43, 26], f: [100, 16] }, akm: { g: [44, 27], f: [98, 18] }, rpk: { g: [47, 27], f: [104, 19] }, svd: { g: [52, 24], f: [120, 16] },
  sks: { g: [38, 17], f: [104, 15] }, mp133: { g: [42, 15], f: [118, 14] }, toz: { g: [50, 19], f: [122, 15] } };
// хват: ось ствола всегда идёт через (0,0) — точку на груди, откуда летят пули; hold — ладонь вдоль оси, up — насколько ось поднята над этой точкой, muz — дуло, gy и f — руки в осях ствола (вдоль, вниз)
// raise 0…1: от «у груди» до вскинутого к глазу
function gunPose(it, aim, raise = 0) {
  const H = GHOLD[it.id], K = gunK(it.id), M = GANCH[it.id].muzzle, mz = it.mods && it.mods.muzzle, hold = H.out ? (H.out - 1.5 + raise) * (1 - 0.35 * Math.abs(Math.sin(aim))) : H.g[0] / K - 4 * Math.abs(Math.cos(aim)); // боком приклад заходит за плечо, вниз и вверх — от груди
  return { hold, up: -1 + raise * (H.out ? 5.5 : 4.5), muz: hold + (M[0] - H.g[0] + (mz && gunReady(it) ? GIMG[mz].width : 0)) / K, gy: (H.g[1] - M[1]) / K, f: [hold + (H.f[0] - H.g[0]) / K, (H.f[1] - M[1]) / K] };
}
// от ладони до середины ствола, в пикселях мира
const gunMid = it => (GIMG[it.id].width / 2 - GHOLD[it.id].g[0]) / gunK(it.id);
function gunPix(it) {
  const G = gunCanvas(it); let src = null;
  try { src = G.getContext('2d').getImageData(0, 0, G.width, G.height).data; } catch (e) { /* игра открыта как file:// — пиксели картинок читать нельзя */ }
  return { G, src };
}
// 64 направления, r — смотрит вправо, dn — точек холста на пиксель мира; кэш. null — картинки ещё грузятся
const _gr = {}, _gc = {}; // _gc — собранный ствол с обвесом и его пиксели
function gunSprite(it, aim, r, dn) {
  const step = Math.round(aim / (Math.PI * 2) * 64) & 63, id = it.id + JSON.stringify(it.mods || {}), key = id + r + step + '/' + dn;
  if (_gr[key]) return _gr[key];
  if (!gunReady(it)) return null;
  const { G, src } = _gc[id] = _gc[id] || gunPix(it), px = GPAD + GHOLD[it.id].g[0], py = GPAD + GANCH[it.id].muzzle[1], q = gunK(it.id) / dn;
  const R = Math.ceil(Math.hypot(Math.max(px, G.width - px), Math.max(py, G.height - py)) / q) + 1, D = R * 2, out = cnv(D, D), o = out.getContext('2d');
  const a = step / 64 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
  if (!src) { o.translate(R, R); o.rotate(a); o.scale(1 / q, (r ? 1 : -1) / q); o.imageSmoothingQuality = 'high'; o.drawImage(G, -px, -py); return _gr[key] = out; }
  // каждый пиксель — среднее по N×N точкам картинки, края без полупрозрачности
  const img = o.createImageData(D, D), d = img.data, N = 4;
  for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) {
    let n = 0, cr = 0, cg = 0, cb = 0;
    for (let v = 0; v < N; v++) for (let u = 0; u < N; u++) {
      const vx = (i + (u + .5) / N - R) * q, vy = (j + (v + .5) / N - R) * q;
      const x = Math.floor(px + vx * ca + vy * sa), y = Math.floor(py + (-vx * sa + vy * ca) * (r ? 1 : -1));
      if (x < 0 || y < 0 || x >= G.width || y >= G.height) continue;
      const s = (y * G.width + x) * 4; if (src[s + 3] < 128) continue;
      n++; cr += src[s]; cg += src[s + 1]; cb += src[s + 2];
    }
    if (n < N * N * 0.33) continue;
    const t = (j * D + i) * 4; d[t] = cr / n; d[t + 1] = cg / n; d[t + 2] = cb / n; d[t + 3] = 255;
  }
  o.putImageData(img, 0, 0); return _gr[key] = out;
}
const PORTRAITS = (function () {
  const mk = f => { const c = cnv(64, 64), g = c.getContext('2d'); f(g); return c.toDataURL(); };
  const glow = (g, x, y, r, cols) => cols.forEach((col, i) => disc(g, x, y, r * (1 - i / cols.length) | 0, col));
  return {
    // Дед: бункер, лампа, сидит за столом с картой и кружкой
    ded: mk(g => {
      P(g, '#1b1c17', 0, 0, 64, 64); for (let x = 0; x < 64; x += 16) P(g, '#22231d', x, 0, 1, 50);
      P(g, '#262720', 0, 14, 64, 1); P(g, '#2e2a22', 46, 8, 14, 10); P(g, '#3a3428', 47, 9, 12, 8); P(g, '#c8b88a', 49, 11, 3, 4); P(g, '#a8c0a0', 53, 10, 4, 5);
      glow(g, 9, 40, 16, ['#2a2418', '#3a3020', '#4a3a24']);
      // плечи и ватник
      P(g, '#4a4030', 12, 42, 40, 12); P(g, '#4a4030', 16, 39, 32, 4); P(g, '#3a3226', 12, 47, 40, 1); P(g, '#3a3226', 31, 41, 2, 12); P(g, '#6a3a2a', 27, 38, 10, 3);
      // голова
      P(g, '#b88a64', 24, 17, 16, 20); P(g, '#9a7050', 37, 18, 3, 18); P(g, '#b88a64', 22, 24, 2, 5); P(g, '#b88a64', 40, 24, 2, 5);
      // ушанка
      P(g, '#5a4a38', 21, 9, 22, 8); P(g, '#4a3c2c', 22, 8, 20, 2); P(g, '#8a7a60', 21, 15, 22, 3); P(g, '#5a4a38', 19, 17, 4, 12); P(g, '#5a4a38', 41, 17, 4, 12); P(g, '#c8a24a', 31, 11, 2, 2);
      // лицо: брови, глаза, нос, усы и борода
      P(g, '#c8c8c0', 26, 21, 5, 1); P(g, '#c8c8c0', 33, 21, 5, 1); P(g, '#1a1a1a', 28, 23, 2, 2); P(g, '#1a1a1a', 34, 23, 2, 2); P(g, '#e8e4d8', 28, 23, 1, 1); P(g, '#e8e4d8', 34, 23, 1, 1);
      P(g, '#9a7050', 31, 24, 2, 5); P(g, '#8a6040', 30, 28, 4, 1);
      P(g, '#c8c8c0', 26, 29, 12, 3); P(g, '#a8a8a0', 25, 31, 14, 4); P(g, '#a8a8a0', 27, 35, 10, 3); P(g, '#c8c8c0', 29, 38, 6, 2); P(g, '#7a5a40', 30, 32, 4, 1);
      // руки на столе
      P(g, '#b88a64', 14, 50, 7, 4); P(g, '#4a4030', 12, 48, 6, 4); P(g, '#b88a64', 43, 50, 7, 4); P(g, '#4a4030', 46, 48, 6, 4);
      // стол: карта, кружка, лампа
      P(g, '#6a4c30', 0, 53, 64, 11); P(g, '#8a6a46', 0, 53, 64, 1); P(g, '#5a4028', 0, 60, 64, 4);
      P(g, '#d8d0b8', 22, 54, 20, 7); P(g, '#a8c0a0', 25, 55, 6, 3); P(g, '#7aa0c0', 33, 57, 6, 2); P(g, '#c8352a', 30, 57, 1, 1); P(g, '#8a8070', 22, 60, 20, 1);
      P(g, '#d8d0b8', 51, 46, 6, 7); P(g, '#e8e4d8', 51, 46, 6, 1); P(g, '#d8d0b8', 57, 48, 2, 3); P(g, '#5a3a20', 52, 47, 4, 1);
      P(g, '#3a3a30', 6, 48, 6, 5); P(g, '#e3b341', 7, 42, 4, 6); P(g, '#fff0a0', 8, 43, 2, 3); P(g, '#3a3a30', 6, 41, 6, 1);
    }),
    // Кира: связистка у стойки с аппаратурой, рыжая, наушники на шее
    kira: mk(g => {
      P(g, '#141a1c', 0, 0, 64, 64); for (const x of [2, 50]) { P(g, '#22282c', x, 4, 12, 50); for (let y = 7; y < 50; y += 7) { P(g, '#30383e', x + 1, y, 10, 5); P(g, ['#5ad15a', '#e3b341', '#4ac8ff'][y % 3], x + 2, y + 1, 2, 1); P(g, '#101416', x + 5, y + 1, 5, 2); } }
      glow(g, 32, 26, 22, ['#18221f', '#1e2b27', '#24342e']);
      // волосы сзади
      P(g, '#8a3a1e', 20, 12, 24, 32); P(g, '#a8482a', 21, 11, 22, 30); P(g, '#8a3a1e', 19, 20, 2, 20); P(g, '#8a3a1e', 43, 20, 2, 20);
      // куртка и ворот
      P(g, '#3e5238', 11, 47, 42, 17); P(g, '#3e5238', 16, 43, 32, 5); P(g, '#52694a', 16, 43, 32, 1); P(g, '#2c3c28', 31, 48, 2, 16); P(g, '#2a2e2c', 26, 42, 12, 6); P(g, '#5a4a34', 15, 49, 4, 15); P(g, '#5a4a34', 45, 49, 4, 15); P(g, '#e3b341', 36, 52, 5, 2);
      // шея и лицо
      P(g, '#c09070', 28, 36, 8, 7); P(g, '#dcae8e', 24, 17, 16, 18); P(g, '#dcae8e', 26, 35, 12, 3); P(g, '#c09070', 38, 18, 2, 17); P(g, '#c09070', 28, 37, 8, 1);
      P(g, '#8a3a1e', 26, 22, 5, 1); P(g, '#8a3a1e', 33, 22, 5, 1); P(g, '#f0ece4', 26, 24, 5, 3); P(g, '#f0ece4', 33, 24, 5, 3); P(g, '#2e7a5a', 28, 24, 2, 3); P(g, '#2e7a5a', 34, 24, 2, 3); P(g, '#101010', 26, 23, 5, 1); P(g, '#101010', 33, 23, 5, 1);
      P(g, '#c09070', 31, 27, 2, 3); P(g, '#a8564a', 29, 32, 6, 1); P(g, '#c87a6a', 30, 33, 4, 1); for (const [x, y] of [[26, 28], [28, 29], [36, 28], [34, 29], [31, 25]]) P(g, '#c88a64', x, y, 1, 1);
      // чёлка и пряди
      P(g, '#c05a30', 22, 10, 20, 7); P(g, '#c05a30', 22, 15, 6, 5); P(g, '#d87040', 24, 10, 12, 2); P(g, '#c05a30', 38, 15, 4, 8); P(g, '#c05a30', 21, 18, 3, 22); P(g, '#c05a30', 40, 18, 3, 22); P(g, '#d87040', 21, 20, 1, 16);
      // наушники на шее
      P(g, '#1a1c1e', 22, 41, 6, 8); P(g, '#1a1c1e', 36, 41, 6, 8); P(g, '#3a4044', 23, 42, 3, 6); P(g, '#3a4044', 38, 42, 3, 6); P(g, '#1a1c1e', 27, 46, 10, 2);
    }),
    // Шмель: водитель, светлый, голова перевязана, улыбается
    shmel: mk(g => {
      P(g, '#1c1a16', 0, 0, 64, 64); for (let x = 0; x < 64; x += 12) P(g, '#25221c', x, 0, 1, 64); glow(g, 32, 28, 24, ['#26221a', '#302a1e', '#3a3224']);
      P(g, '#5a6048', 10, 46, 44, 18); P(g, '#5a6048', 15, 42, 34, 5); P(g, '#454a36', 14, 50, 9, 6); P(g, '#454a36', 40, 54, 10, 6); P(g, '#6e7458', 15, 42, 34, 1); P(g, '#3a3e2c', 31, 47, 2, 17); P(g, '#a8b0a0', 27, 42, 10, 4);
      P(g, '#b0845e', 27, 36, 10, 7); P(g, '#d0a07a', 23, 15, 18, 23); P(g, '#d0a07a', 25, 37, 14, 2); P(g, '#b0845e', 39, 16, 2, 21); P(g, '#d0a07a', 21, 24, 2, 5); P(g, '#b0845e', 41, 24, 2, 5);
      P(g, '#c89a4a', 22, 8, 20, 8); P(g, '#e0b464', 24, 7, 14, 3); P(g, '#c89a4a', 21, 12, 3, 9); P(g, '#c89a4a', 40, 12, 3, 9);
      P(g, '#e8e4d8', 21, 14, 22, 5); P(g, '#c8c4b8', 21, 18, 22, 1); P(g, '#a8362a', 35, 14, 5, 3); P(g, '#e8e4d8', 42, 17, 3, 6);
      P(g, '#8a6428', 26, 21, 5, 1); P(g, '#8a6428', 33, 21, 5, 1); P(g, '#f0ece4', 26, 23, 5, 3); P(g, '#f0ece4', 33, 23, 5, 3); P(g, '#4a7aa0', 28, 23, 2, 3); P(g, '#4a7aa0', 35, 23, 2, 3); P(g, '#1a1a1a', 28, 24, 1, 1); P(g, '#1a1a1a', 35, 24, 1, 1);
      P(g, '#b0845e', 31, 26, 2, 4); P(g, '#c8a070', 26, 31, 12, 5); P(g, '#7a3a30', 28, 32, 8, 2); P(g, '#f0ece4', 29, 32, 6, 1); P(g, '#a8362a', 25, 28, 3, 1);
    }),
    // Гром: командир колонны, седой ёжик, шрам, половина лица в тени
    grom: mk(g => {
      P(g, '#120f10', 0, 0, 64, 64); glow(g, 46, 20, 20, ['#1c1415', '#2a191a', '#3a2020']); for (let y = 6; y < 60; y += 9) P(g, '#1a1617', 0, y, 64, 1);
      P(g, '#5a523e', 8, 46, 48, 18); P(g, '#5a523e', 14, 42, 36, 5); P(g, '#433c2c', 12, 50, 8, 7); P(g, '#433c2c', 44, 52, 8, 8); P(g, '#1e2024', 18, 46, 28, 18); P(g, '#2e3036', 18, 46, 28, 1); P(g, '#a8261f', 21, 50, 6, 3); P(g, '#3a3e44', 36, 50, 7, 8);
      P(g, '#8a6446', 26, 36, 12, 8); P(g, '#b88a64', 22, 14, 20, 23); P(g, '#b88a64', 25, 36, 14, 3); P(g, '#7a5840', 22, 14, 7, 24); P(g, '#8a6446', 27, 15, 3, 22); P(g, '#7a5840', 20, 23, 2, 6); P(g, '#b88a64', 42, 23, 2, 6);
      P(g, '#6a6a68', 22, 8, 20, 7); P(g, '#8a8a86', 28, 7, 13, 3); P(g, '#4a4a48', 21, 11, 3, 7); P(g, '#6a6a68', 40, 11, 3, 7);
      P(g, '#3a3a38', 25, 20, 6, 2); P(g, '#4a4a48', 33, 20, 6, 2); P(g, '#c8c4b8', 26, 23, 4, 2); P(g, '#f0ece4', 34, 23, 4, 2); P(g, '#1a1a1a', 28, 23, 1, 2); P(g, '#1a1a1a', 35, 23, 2, 2);
      P(g, '#8a6446', 31, 24, 3, 6); P(g, '#7a7a76', 25, 31, 15, 6); P(g, '#5a5a58', 25, 31, 5, 6); P(g, '#6a3a30', 29, 32, 7, 1); P(g, '#e0a890', 38, 16, 1, 5); P(g, '#e0a890', 39, 21, 1, 8);
      P(g, '#1a1a1a', 43, 20, 3, 8); P(g, '#1a1a1a', 42, 28, 1, 5); P(g, '#1a1a1a', 37, 33, 6, 1);
    }),
    // Барахольщик: картинка с рации — полки с хламом, гарнитура, помехи
    trader: mk(g => {
      P(g, '#18201a', 0, 0, 64, 64);
      for (const y of [12, 30]) { P(g, '#3a3226', 0, y, 64, 2); for (let x = 2; x < 62; x += 7) P(g, ['#5a4a38', '#4a5a3a', '#6a3a2a', '#3a4a5a'][x % 4], x, y - 5, 5, 5); }
      // куртка с меховым воротником
      P(g, '#5a5a40', 10, 44, 44, 20); P(g, '#5a5a40', 14, 40, 36, 4); P(g, '#8a7a60', 18, 38, 28, 5); P(g, '#a08e70', 20, 38, 24, 2); P(g, '#3a3a2a', 31, 45, 2, 19);
      // лицо, щетина
      P(g, '#c4956c', 23, 16, 18, 22); P(g, '#a87a58', 38, 17, 3, 20); P(g, '#6a5a48', 24, 30, 16, 6); P(g, '#5a4a38', 26, 35, 12, 3); P(g, '#8a4a3a', 29, 32, 6, 1);
      // шапка
      P(g, '#2a2a2e', 22, 8, 20, 10); P(g, '#3a3a40', 22, 14, 20, 3); P(g, '#1e1e22', 23, 7, 18, 2);
      // очки
      P(g, '#c8d0c0', 25, 21, 6, 5); P(g, '#c8d0c0', 33, 21, 6, 5); P(g, '#4a6a6a', 26, 22, 4, 3); P(g, '#4a6a6a', 34, 22, 4, 3); P(g, '#c8d0c0', 31, 22, 2, 1); P(g, '#a8f0e0', 26, 22, 1, 1); P(g, '#a8f0e0', 34, 22, 1, 1);
      P(g, '#a87a58', 31, 26, 2, 4);
      // гарнитура с микрофоном
      P(g, '#1a1a1a', 20, 18, 3, 8); P(g, '#1a1a1a', 21, 12, 2, 7); P(g, '#1a1a1a', 22, 26, 2, 1); P(g, '#1a1a1a', 23, 27, 6, 1); P(g, '#3a3a3a', 28, 26, 3, 3);
      // помехи радиосвязи
      for (let y = 0; y < 64; y += 3) P(g, 'rgba(120,255,140,.06)', 0, y, 64, 1);
      const r = R(77); for (let i = 0; i < 40; i++) P(g, 'rgba(200,255,200,.18)', r() * 64 | 0, r() * 64 | 0, 1 + r() * 3 | 0, 1);
      P(g, '#c8352a', 56, 3, 3, 3); P(g, '#5ad15a', 3, 3, 2, 2);
    }),
  };
})();

// ---------- Карта района для выбора рейда (192×108) ----------
const REGION_MAP = (function () {
  const c = cnv(192, 108), g = c.getContext('2d'), r = R(404);
  P(g, '#3e4a33', 0, 0, 192, 108);
  for (let i = 0; i < 900; i++) P(g, r() < .5 ? '#384430' : '#44513a', r() * 192 | 0, r() * 108 | 0, 1, 1);
  // лес вокруг окраины и по краям
  for (const [cx, cy, n, sp] of [[50, 30, 40, 26], [20, 60, 20, 16], [90, 95, 18, 20], [175, 90, 14, 14], [100, 10, 12, 16]])
    for (let i = 0; i < n; i++) { const x = cx + (r() - .5) * sp * 2, y = cy + (r() - .5) * sp; disc(g, x, y, 2 + r() * 3 | 0, '#2a3a24'); P(g, '#364a2c', x | 0, (y | 0) - 1, 1, 1); }
  // река
  for (let y = 0; y < 108; y++) { const x = 112 + Math.sin(y / 14) * 9 + y * 0.12; P(g, '#2e4a5e', x | 0, y, 5, 1); P(g, '#3e6078', (x | 0) + 1, y, 2, 1); }
  // дороги
  const road = (pts) => { for (let k = 0; k < pts.length - 1; k++) { const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], n = Math.hypot(x1 - x0, y1 - y0) | 0; for (let i = 0; i <= n; i++) P(g, '#7a7462', x0 + (x1 - x0) * i / n | 0, y0 + (y1 - y0) * i / n | 0, 2, 2); } };
  road([[0, 72], [60, 70], [118, 62], [192, 58]]); road([[32, 84], [40, 70]]); road([[60, 70], [56, 36]]); road([[118, 62], [142, 44]]);
  // мост
  P(g, '#8a7a5a', 113, 60, 10, 4); P(g, '#5a4a32', 113, 64, 10, 1);
  // промзона: цеха и контейнеры
  for (const [x, y, w, h] of [[128, 24, 18, 10], [150, 22, 14, 14], [134, 38, 10, 8], [156, 40, 20, 9], [168, 26, 8, 8]]) { P(g, '#5a5a56', x, y, w, h); P(g, '#74746c', x, y, w, 2); P(g, '#3a3a36', x, y + h, w, 1); }
  for (let i = 0; i < 6; i++) P(g, ['#7a3a2a', '#3a5370', '#4a5a34'][i % 3], 128 + i * 6, 52, 5, 2);
  // дачи на окраине
  for (const [x, y] of [[44, 24], [54, 22], [60, 32], [46, 36], [38, 30]]) { P(g, '#6a4a30', x, y, 5, 4); P(g, '#8a5a3a', x, y, 5, 1); }
  // море и порт
  for (let y = 62; y < 108; y++) { const x0 = 186 - (y - 62) * 0.6 | 0; P(g, '#24465e', x0, y, 192 - x0, 1); if (y % 3 === 0) P(g, '#3e6a84', x0 + 2 + (y * 7) % 6, y, 3, 1); }
  for (const [x, y] of [[170, 70], [172, 82], [168, 92]]) { P(g, '#6a6a64', x, y, 8, 5); P(g, '#84847c', x, y, 8, 1); }
  for (let i = 0; i < 8; i++) P(g, ['#7a3a2a', '#3a5370', '#4a5a34'][i % 3], 160 + (i % 4) * 5, 76 + (i >> 2) * 4, 4, 2);
  // железная дорога со станцией
  for (let x = 0; x < 192; x += 2) { P(g, '#5a4a3a', x, 100, 1, 3); } P(g, '#9a9ea4', 0, 101, 192, 1);
  P(g, '#6a4a3a', 138, 92, 16, 6); P(g, '#8a5a3a', 138, 92, 16, 1); for (let i = 0; i < 4; i++) P(g, ['#3a5370', '#7a3a2a'][i % 2], 100 + i * 9, 99, 7, 2);
  // город: кварталы
  for (let by = 42; by < 60; by += 7) for (let bx = 72; bx < 98; bx += 8) { P(g, '#5d5a55', bx, by, 6, 5); P(g, '#7a4636', bx, by + 4, 6, 1); P(g, '#84807a', bx, by, 6, 1); }
  // торговый центр с парковкой
  P(g, '#55524e', 54, 74, 16, 9); P(g, '#7a766e', 54, 74, 16, 1); P(g, '#c84a3a', 59, 76, 6, 2); P(g, '#4a4a46', 52, 84, 20, 4); for (let i = 0; i < 5; i++) P(g, '#8a8f96', 53 + i * 4, 85, 2, 1);
  // военная база: забор и казармы
  for (let x = 6; x < 34; x++) { P(g, '#8a8a80', x, 6, 1, 1); P(g, '#8a8a80', x, 26, 1, 1); } for (let y = 6; y < 27; y++) { P(g, '#8a8a80', 6, y, 1, 1); P(g, '#8a8a80', 33, y, 1, 1); }
  for (const [x, y] of [[10, 9], [10, 15], [22, 9], [22, 20]]) { P(g, '#4d6b48', x, y, 8, 3); P(g, '#5f8058', x, y, 8, 1); }
  // бункер — база
  P(g, '#2a2a26', 28, 84, 8, 6); P(g, '#4a4a42', 28, 84, 8, 1); P(g, '#e3b341', 31, 86, 2, 2);
  // сетка карты
  for (let x = 0; x < 192; x += 24) P(g, 'rgba(0,0,0,.18)', x, 0, 1, 108);
  for (let y = 0; y < 108; y += 24) P(g, 'rgba(0,0,0,.18)', 0, y, 192, 1);
  return c.toDataURL();
})();
