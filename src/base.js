// База: бункер из комнат вокруг общего зала. Планировка, спрайты мебели, анимация и подсказки над объектами.

// ---------- Полы и стены ----------
Object.assign(GPAL, {
  D: ['#5a4530', '#614b35', '#68523a', '#523f2b'], // доски: зал и спальня
  K: ['#7d857f', '#848c86', '#8b938d', '#767e78'], // кафель: медпункт
  M: ['#3f444a', '#444a50', '#4a5056', '#3a3f45'], // стальной лист: генераторная, шлюз
});
for (const k of ['D', 'K', 'M']) GPAL_RGB[k] = GPAL[k].map(hx);
// советская покраска: белёный верх, крашеный низ
Object.assign(BLK, {
  bw: { h: 14, top: '#62665f', front: '#8d8f80', k: 'paint', low: '#4d6a5c' },
  bn: { h: 22, top: '#62665f', front: '#8d8f80', k: 'paint', low: '#4d6a5c' },
});
function floorTile(g, ch, x, y, r) {
  if (ch === 'D') for (let k = 0; k < 2; k++) { const yy = y + k * 8; P(g, 'rgba(0,0,0,.3)', x, yy, T, 1); P(g, 'rgba(255,220,160,.05)', x, yy + 1, T, 1); P(g, 'rgba(0,0,0,.3)', x + ((x / T * 5 + k * 9 + y / T * 3) % 16), yy, 1, 8); if (r() < .3) P(g, 'rgba(0,0,0,.15)', x + r() * 10 | 0, yy + 4, 5, 1); }
  if (ch === 'K') { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if ((i + j) % 2) P(g, 'rgba(30,60,56,.22)', x + i * 8, y + j * 8, 8, 8); P(g, 'rgba(0,0,0,.14)', x, y, T, 1); P(g, 'rgba(0,0,0,.14)', x, y, 1, T); if (r() < .1) P(g, 'rgba(20,20,20,.35)', x + r() * 10 | 0, y + r() * 12 | 0, 4, 1); }
  if (ch === 'M') { P(g, 'rgba(0,0,0,.3)', x, y, T, 1); P(g, 'rgba(0,0,0,.3)', x, y, 1, T); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) P(g, 'rgba(190,205,220,.13)', x + 3 + i * 5, y + 3 + j * 5, (i + j) % 2 ? 2 : 1, (i + j) % 2 ? 1 : 2); }
}

// ---------- Пиксельные надписи ----------
const CYR = {
  А: '010 101 111 101 101', В: '110 101 110 101 110', Г: '111 100 100 100 100', Д: '01110 01010 01010 11111 10001', Е: '111 100 110 100 111', З: '110 001 010 001 110',
  К: '101 101 110 101 101', Л: '011 101 101 101 101', М: '10001 11011 10101 10001 10001', Н: '101 101 111 101 101', О: '111 101 101 101 111', П: '111 101 101 101 101',
  И: '1001 1001 1011 1101 1001', Р: '111 101 111 100 100', С: '111 100 100 100 111', Т: '111 010 010 010 010', У: '101 101 111 001 110', Х: '101 101 010 101 101',
  Ы: '10001 10001 11101 10101 11101', Ь: '100 100 110 101 110', Я: '011 101 011 101 101', '<': '00100 01000 11111 01000 00100', '>': '00100 00010 11111 00010 00100', '^': '00100 01110 10101 00100 00100', ' ': '00 00 00 00 00',
};
const cyrW = s => [...s].reduce((a, c) => a + CYR[c].indexOf(' ', c === ' ' ? 1 : 0) + 1, -1);
function cyr(g, s, x, y, col) { g.fillStyle = col; for (const c of s) { const rows = CYR[c].split(' '); rows.forEach((row, j) => [...row].forEach((b, i) => b === '1' && g.fillRect(x + i, y + j, 1, 1))); x += rows[0].length + 1; } }

// ---------- Спрайты ----------
const SIGNS = { work: 'МАСТЕРСКАЯ', med: 'МЕДПУНКТ', stash: 'СХРОН', sleep: 'СПАЛЬНЯ', range: 'ТИР', radio: 'СВЯЗЬ' };
const TROPHY = { // трофей за каждого убитого босса
  zone: g => { for (let i = 0; i < 6; i++) { P(g, '#e0b84a', i, [0, 2, 4, 4, 2, 0][i], 1, 2); } P(g, '#fff0a0', 2, 5, 2, 2); },
  forest: g => { P(g, '#8a6a46', 2, 4, 2, 3); for (const x of [0, 5]) P(g, '#d8d0b0', x, 0, 1, 4); P(g, '#d8d0b0', 1, 3, 4, 1); P(g, '#d8d0b0', 1, 1, 1, 1); P(g, '#d8d0b0', 4, 1, 1, 1); },
  city: g => { P(g, '#f0ece0', 0, 0, 5, 7); P(g, '#c8352a', 1, 1, 1, 2); P(g, '#c8352a', 2, 3, 2, 2); P(g, '#c8352a', 3, 5, 1, 1); },
  port: g => { P(g, '#b0b8c0', 2, 0, 2, 7); P(g, '#b0b8c0', 1, 2, 4, 1); P(g, '#b0b8c0', 0, 4, 1, 2); P(g, '#b0b8c0', 5, 4, 1, 2); P(g, '#b0b8c0', 1, 6, 4, 1); },
  military: g => { P(g, '#c8352a', 1, 0, 4, 2); P(g, '#e3b341', 2, 2, 2, 5); P(g, '#e3b341', 0, 3, 6, 2); P(g, '#fff0a0', 2, 3, 1, 1); },
  rail: g => { P(g, '#5a5d60', 2, 0, 2, 1); P(g, '#3a3d40', 0, 1, 6, 6); P(g, '#ff8a3a', 1, 2, 4, 4); P(g, '#ffe08a', 2, 3, 2, 2); },
  mall: g => { P(g, '#e0b84a', 0, 1, 6, 5); P(g, '#fff0a0', 0, 1, 6, 1); P(g, '#2a2620', 2, 0, 2, 1); P(g, '#8a6a2a', 2, 3, 2, 1); },
};
(function buildBaseArt() {
  const legs = (g, w, y, h, col = '#4a3420') => { P(g, col, 1, y, 2, h); P(g, col, w - 3, y, 2, h); };
  const bench = (g, w, y, h) => { P(g, '#7a5a38', 0, y, w, 5); P(g, '#94724c', 0, y, w, 1); P(g, '#5a4028', 0, y + 5, w, 2); legs(g, w, y + 7, h); };
  const boxc = (g, x, y, w, h, c) => { P(g, c, x, y, w, h); P(g, sh(c, 1.25), x, y, w, 1); P(g, sh(c, .7), x, y + h - 1, w, 1); P(g, sh(c, .75), x + (w >> 1), y + 1, 1, h - 2); };

  // генератор: дизель с радиатором, щитком и выхлопной трубой; ур. 2 — блок аккумуляторов
  for (const l of [0, 1, 2]) mkObj('generator' + l, 46, 32, (g, r) => {
    const c = l ? '#a88a34' : '#5a5038', d = sh(c, .72);
    P(g, '#2a2c30', 1, 28, 44, 4); P(g, '#3c4046', 1, 28, 44, 1);
    P(g, d, 2, 14, 30, 14); P(g, c, 2, 11, 30, 5); P(g, sh(c, 1.25), 2, 11, 30, 1);
    P(g, '#1e2024', 4, 17, 11, 9); for (let x = 5; x < 15; x += 2) P(g, l ? '#6a6e74' : '#45433c', x, 18, 1, 7);
    P(g, '#2a2c30', 17, 17, 13, 9); P(g, '#e8e4d8', 19, 19, 3, 3); P(g, '#c8352a', 20, 20, 1, 1); P(g, '#e8e4d8', 24, 19, 3, 3); P(g, '#1a1a1a', 25, 19, 1, 2);
    P(g, l ? '#5ad15a' : '#5a1a1a', 19, 24, 2, 1); P(g, l ? '#e3b341' : '#3a3a34', 23, 24, 2, 1);
    P(g, '#4a4e54', 6, 7, 8, 4); P(g, '#5e636a', 6, 7, 8, 1); P(g, '#5a5d60', 22, 0, 3, 11); P(g, '#7a7e84', 22, 0, 1, 11); P(g, '#3a3d40', 21, 4, 5, 1);
    if (l < 2) { P(g, '#b0362a', 36, 18, 8, 10); P(g, '#c8483a', 36, 18, 8, 1); P(g, '#7a2018', 38, 21, 4, 4); P(g, '#2a2a2a', 38, 16, 4, 2); if (!l) P(g, '#7a2018', 36, 26, 8, 2); }
    else { P(g, '#2e3a48', 34, 8, 11, 20); P(g, '#46566a', 34, 8, 11, 1); for (let y = 11; y < 26; y += 5) { P(g, '#1a222c', 35, y, 9, 4); P(g, '#5ad15a', 36, y + 1, 2, 1); P(g, '#5ad15a', 39, y + 1, 1, 1); } P(g, '#c8453a', 32, 13, 2, 1); }
    if (!l) { for (let i = 0; i < 16; i++) P(g, '#7a4a26', 2 + r() * 28 | 0, 12 + r() * 15 | 0, 2, 1); P(g, '#c8453a', 30, 22, 4, 1); P(g, '#c8453a', 33, 23, 1, 5); P(g, '#3a6ac8', 31, 25, 1, 4); }
  });

  // верстак: обломки → стол с тисками → пресс и лампа → оружейный стол
  mkObj('workbench0', 46, 18, (g, r) => { P(g, '#5a4530', 2, 9, 26, 3); P(g, '#6a5238', 2, 9, 26, 1); P(g, '#4a3420', 4, 12, 2, 6); for (let i = 0; i < 8; i++) P(g, '#5a4530', 26 + i, 10 + i, 4, 2); P(g, '#7a6440', 32, 8, 11, 10); P(g, '#8a7450', 32, 8, 11, 1); P(g, '#c8b88a', 37, 8, 1, 10); for (let i = 0; i < 14; i++) P(g, ['#6a6a6a', '#5a4530', '#4a4a4a'][i % 3], 8 + r() * 24 | 0, 15 + r() * 3 | 0, 2, 1); });
  for (const l of [1, 2, 3]) mkObj('workbench' + l, 48, 26, g => {
    bench(g, 48, 11, 8); P(g, '#4a3420', 4, 22, 40, 1);
    P(g, '#5a6066', 3, 7, 7, 4); P(g, '#7a8088', 3, 7, 7, 1); P(g, '#3a3e44', 5, 5, 3, 2); P(g, '#9aa0a6', 1, 8, 2, 1); // тиски
    P(g, '#8a8f96', 14, 13, 7, 1); P(g, '#6a4228', 21, 13, 3, 1); P(g, '#b0362a', 16, 19, 9, 4); P(g, '#d0503a', 16, 19, 9, 1); // молоток, ящик
    if (l > 1) { P(g, '#3a5a8a', 38, 1, 7, 10); P(g, '#5a7aaa', 38, 1, 7, 1); P(g, '#c0c6cc', 41, 5, 1, 4); P(g, '#1a1a1a', 39, 9, 5, 2); P(g, '#c8352a', 45, 2, 2, 1); P(g, '#2a2c30', 27, 3, 1, 8); P(g, '#2a2c30', 24, 2, 4, 1); P(g, '#ffe9a0', 23, 3, 3, 1); P(g, '#c8a24a', 30, 9, 1, 2); P(g, '#c8a24a', 32, 9, 1, 2); P(g, '#c8a24a', 34, 9, 1, 2); }
    if (l > 2) { P(g, '#4a5a3a', 12, 11, 18, 4); g.drawImage(GUNS.ak74, 12, 9); P(g, '#3a6a8a', 29, 19, 12, 4); P(g, '#5a8aaa', 29, 19, 12, 1); }
  });

  // медпункт: ржавая каталка → шкаф и койка → капельница → монитор
  mkObj('medstation0', 46, 26, (g, r) => { P(g, '#6a6a60', 1, 5, 13, 21); P(g, '#4a4a42', 2, 6, 5, 19); P(g, '#7a7a70', 8, 6, 5, 19); P(g, '#7a2a22', 9, 12, 3, 1); P(g, '#7a2a22', 10, 11, 1, 3); P(g, '#5a5a48', 19, 16, 26, 4); P(g, '#4a3a2a', 26, 16, 8, 3); legs(g, 46, 20, 6, '#4a4a48'); P(g, '#4a4a48', 20, 20, 2, 6); for (let i = 0; i < 10; i++) P(g, '#7a7a70', 14 + r() * 30 | 0, 23 + r() * 3 | 0, 2, 1); });
  for (const l of [1, 2, 3]) mkObj('medstation' + l, 48, 30, g => {
    P(g, '#d0d2c8', 0, 6, 14, 24); P(g, '#eceee4', 0, 6, 14, 1); P(g, '#a8aaa0', 7, 8, 1, 21); P(g, '#c8352a', 2, 13, 4, 2); P(g, '#c8352a', 3, 12, 2, 4); P(g, 'rgba(120,170,180,.9)', 9, 9, 4, 9); P(g, '#5a8a6a', 9, 12, 2, 2); P(g, '#c8783a', 11, 15, 2, 2);
    P(g, '#c8ccc4', 18, 17, 29, 5); P(g, '#e8ebe2', 18, 17, 29, 1); P(g, '#f4f4ee', 19, 15, 7, 4); P(g, '#5a8a84', 28, 17, 19, 5); P(g, '#74a49e', 28, 17, 19, 1); P(g, '#8a8f96', 18, 22, 29, 1); P(g, '#8a8f96', 19, 23, 1, 6); P(g, '#8a8f96', 45, 23, 1, 6); P(g, '#1a1a1a', 18, 29, 2, 1); P(g, '#1a1a1a', 45, 29, 2, 1); P(g, '#8a8f96', 47, 13, 1, 9);
    if (l > 1) { P(g, '#b0b4b8', 16, 2, 1, 28); P(g, '#b0b4b8', 14, 2, 5, 1); P(g, '#a8302a', 17, 4, 4, 6); P(g, '#d0584a', 17, 4, 1, 6); P(g, '#a8302a', 19, 10, 1, 6); }
    if (l > 2) { P(g, '#e0e2d8', 32, 2, 14, 10); P(g, '#10201a', 33, 3, 12, 7); P(g, '#8a8f96', 38, 12, 2, 5); }
  });

  // тир: стойка из мешков; мишени стоят отдельно в глубине
  mkObj('range0', 46, 14, g => { for (let x = 0; x < 30; x += 9) { P(g, '#7a6a48', x, 8, 8, 6); P(g, '#8a7a56', x, 8, 8, 1); P(g, '#5a4e34', x + 7, 8, 1, 6); } P(g, '#5a4530', 30, 11, 16, 3); P(g, '#6a5238', 30, 11, 16, 1); });
  for (const l of [1, 2]) mkObj('range' + l, 48, 18, g => {
    for (let k = 0; k < 2; k++) for (let x = k * 4; x < 47; x += 9) { const w = Math.min(8, 48 - x); P(g, '#7a6a48', x, 13 - k * 5, w, 5); P(g, '#94845e', x, 13 - k * 5, w, 1); P(g, '#5a4e34', x + w - 1, 13 - k * 5, 1, 5); }
    P(g, '#6a4c30', 0, 5, 48, 3); P(g, '#8a6a46', 0, 5, 48, 1); P(g, '#3a4a2a', 3, 1, 7, 5); P(g, '#c8a24a', 4, 2, 5, 1); g.drawImage(GUNS[l > 1 ? 'sks' : 'pm'], l > 1 ? 14 : 20, 1); P(g, '#c8a24a', 38, 4, 1, 1); P(g, '#c8a24a', 41, 4, 1, 1); if (l > 1) { P(g, '#1a1a1a', 40, 0, 6, 4); P(g, '#c8352a', 40, 1, 6, 1); }
  });
  for (const v of [0, 1]) mkObj('b_target' + v, 16, 28, g => { P(g, '#4a3420', 3, 20, 1, 8); P(g, '#4a3420', 12, 20, 1, 8); P(g, '#e4dcbc', 1, 0, 14, 20); if (v) { P(g, '#2a2c2e', 5, 2, 6, 6); P(g, '#2a2c2e', 2, 8, 12, 11); disc(g, 8, 13, 3, '#e4dcbc'); disc(g, 8, 13, 1, '#c8352a'); } else { disc(g, 7, 9, 6, '#2a2c2e'); disc(g, 7, 9, 4, '#e4dcbc'); disc(g, 7, 9, 2, '#c8352a'); } for (const [x, y] of [[4, 6], [10, 11], [8, 15], [11, 5]]) P(g, '#0a0a0a', x, y); });
  mkObj('b_bags', 16, 14, g => { for (let k = 0; k < 2; k++) for (let x = 0; x < 16; x += 8) { P(g, '#7a6a48', x, 8 - k * 5, 8, 5); P(g, '#94845e', x, 8 - k * 5, 8, 1); P(g, '#5a4e34', x + 7, 8 - k * 5, 1, 5); } });

  // схрон: шкафчики, стеллаж, ящики, сейф
  for (let n = 2; n <= 5; n++) mkObj('stash' + n, n * 9 + 2, 28, g => { for (let i = 0; i < n; i++) { const x = i * 9, c = ['#56606a', '#4a5a48', '#56606a', '#6a5a40', '#56606a'][i]; P(g, c, x, 0, 9, 28); P(g, sh(c, 1.25), x, 0, 9, 1); P(g, sh(c, .65), x, 0, 1, 28); for (let y = 4; y < 9; y += 2) P(g, sh(c, .6), x + 3, y, 4, 1); P(g, '#d0d4d8', x + 7, 14, 1, 3); P(g, '#e8e4d8', x + 3, 11, 3, 2); } });
  mkObj('b_shelf', 32, 30, (g, r) => { P(g, '#5a5d60', 0, 0, 2, 30); P(g, '#5a5d60', 30, 0, 2, 30); for (const y of [9, 19, 28]) { P(g, '#7a7e84', 0, y, 32, 2); let x = 3; while (x < 26) { const w = 4 + r() * 5 | 0, h = 4 + r() * 4 | 0; boxc(g, x, y - h, Math.min(w, 29 - x), h, ['#6a5030', '#4a5a38', '#7a6440', '#8a3a2a', '#3a5a7a'][r() * 5 | 0]); x += w + 1; } } });
  mkObj('b_crates', 30, 26, g => { boxc(g, 0, 13, 15, 13, '#5a6440'); boxc(g, 15, 14, 15, 12, '#7a5e38'); boxc(g, 6, 2, 15, 12, '#66522f'); P(g, '#e3d9a8', 3, 18, 6, 2); P(g, '#c8352a', 11, 6, 5, 1); });
  mkObj('b_safe', 16, 20, g => { P(g, '#3e464e', 0, 0, 16, 20); P(g, '#5a646e', 0, 0, 16, 1); P(g, '#2e353c', 2, 3, 12, 14); disc(g, 7, 9, 3, '#9aa0a6'); disc(g, 7, 9, 1, '#2a2c30'); P(g, '#e3b341', 11, 6, 1, 6); });
  mkObj('b_junk', 28, 12, (g, r) => { for (let i = 0; i < 26; i++) P(g, ['#5a5d60', '#6a4a30', '#4a4438', '#7a5030'][i % 4], 1 + r() * 23 | 0, 4 + r() * 7 | 0, 3, 1 + (r() * 2 | 0)); P(g, '#5a5d60', 6, 1, 1, 9); P(g, '#6a4a30', 14, 3, 10, 2); });

  // спальня
  mkObj('b_bunk', 32, 32, g => { for (const x of [0, 30]) P(g, '#5a5f66', x, 0, 2, 32); for (const [y, c] of [[4, '#4a5a3a'], [19, '#5a4a3a']]) { P(g, '#e8e4d8', 2, y, 8, 5); P(g, c, 10, y, 20, 6); P(g, sh(c, 1.25), 10, y, 20, 1); P(g, sh(c, 1.35), 12, y + 3, 16, 1); P(g, '#3e4248', 2, y + 6, 28, 2); } for (let y = 9; y < 30; y += 4) P(g, '#7a8088', 26, y, 4, 1); });
  mkObj('b_desk', 32, 24, g => { bench(g, 32, 10, 7); P(g, '#5a4028', 20, 15, 9, 7); P(g, '#c8a24a', 24, 18, 1, 1); P(g, '#e8e4d8', 5, 9, 6, 4); P(g, '#d4cdb4', 12, 9, 6, 4); P(g, '#6a2a22', 4, 13, 15, 1); P(g, '#6a2a22', 11, 9, 1, 4); for (const y of [10, 12]) { P(g, '#8a8a80', 6, y, 4, 1); P(g, '#8a8a80', 13, y, 4, 1); } P(g, '#2a6a3a', 22, 3, 8, 3); P(g, '#4a9a5a', 22, 3, 8, 1); P(g, '#fff0b0', 23, 6, 6, 1); P(g, '#c8a24a', 25, 7, 2, 3); });
  mkObj('b_chest', 22, 12, g => { boxc(g, 0, 0, 22, 12, '#4a5a38'); P(g, '#2a3420', 0, 4, 22, 1); P(g, '#c8a24a', 10, 4, 3, 3); });
  mkObj('b_guitar', 10, 26, g => { P(g, '#3a2414', 4, 0, 2, 12); P(g, '#b0b4b8', 3, 0, 4, 2); disc(g, 4, 15, 3, '#a8642a'); disc(g, 4, 20, 4, '#a8642a'); disc(g, 4, 17, 1, '#1a1008'); P(g, '#e8e0c0', 4, 4, 1, 17); });

  // связь
  mkObj('b_comms', 48, 30, g => { bench(g, 48, 15, 8); P(g, '#3e4634', 2, 2, 22, 13); P(g, '#56604a', 2, 2, 22, 1); P(g, '#12160f', 4, 4, 9, 5); disc(g, 17, 7, 2, '#b0b4a8'); P(g, '#1a1a1a', 17, 5, 1, 2); for (let x = 4; x < 22; x += 3) P(g, '#8a907c', x, 11, 2, 2); P(g, '#2a2c30', 27, 4, 14, 11); P(g, '#0e1a12', 28, 5, 12, 8); P(g, '#1a1a1a', 43, 11, 4, 4); P(g, '#8a8f96', 44, 5, 1, 6); P(g, '#1a1a1a', 43, 3, 3, 3); P(g, '#e8e4d8', 10, 17, 7, 2); });
  mkObj('b_rack', 16, 34, g => { P(g, '#26292e', 0, 0, 16, 34); P(g, '#40454c', 0, 0, 16, 1); for (let y = 3; y < 31; y += 5) { P(g, '#3a3f46', 2, y, 12, 4); P(g, '#15171a', 3, y + 2, 6, 1); } });
  mkObj('b_mast', 14, 38, g => { P(g, '#8a8f96', 6, 0, 1, 34); for (let y = 6; y < 32; y += 5) { P(g, '#6a6e74', 4, y, 5, 1); } P(g, '#8a8f96', 1, 3, 11, 1); P(g, '#8a8f96', 3, 6, 7, 1); P(g, '#5a5d60', 2, 34, 9, 3); P(g, '#ff4a3a', 6, 0, 1, 1); });

  // общий зал
  mkObj('b_table', 42, 18, g => { P(g, '#7a5a3a', 0, 3, 42, 6); P(g, '#94724c', 0, 3, 42, 1); P(g, '#5a4028', 0, 9, 42, 2); legs(g, 42, 11, 7); P(g, '#d8d0b8', 14, 4, 12, 4); P(g, '#a8c0a0', 15, 5, 4, 2); P(g, '#7a9ab0', 20, 4, 3, 2); P(g, '#c8352a', 23, 6, 1, 1); P(g, '#e8e4d8', 4, 2, 3, 3); P(g, '#8a8f96', 32, 2, 4, 5); P(g, '#a03a2a', 32, 4, 4, 2); P(g, '#5a7a4a', 8, 0, 2, 5); P(g, '#e8e4d8', 38, 3, 2, 2); });
  mkObj('b_stool', 10, 10, g => { P(g, '#7a5a3a', 0, 1, 10, 3); P(g, '#94724c', 0, 1, 10, 1); P(g, '#4a3420', 1, 4, 1, 6); P(g, '#4a3420', 8, 4, 1, 6); });
  mkObj('b_kitchen', 48, 22, g => { P(g, '#b8baa8', 0, 6, 32, 3); P(g, '#7a8a7a', 0, 9, 32, 13); for (const x of [0, 11, 22]) { P(g, '#66766a', x, 9, 1, 13); P(g, '#d0d4c8', x + 5, 12, 3, 1); } P(g, '#8a9098', 3, 6, 8, 2); P(g, '#c0c6cc', 6, 2, 1, 4); P(g, '#c0c6cc', 6, 2, 4, 1); P(g, '#c8a878', 14, 4, 7, 2); P(g, '#a03a2a', 24, 2, 3, 4); P(g, '#5a7a4a', 28, 1, 3, 5); P(g, '#d8d8cc', 33, 6, 15, 16); P(g, '#1a1a1a', 34, 6, 13, 2); P(g, '#2a2c30', 36, 12, 9, 7); P(g, '#c8783a', 37, 14, 7, 3); P(g, '#8a9098', 36, 0, 9, 6); P(g, '#b0b6bc', 36, 0, 9, 1); P(g, '#3a6ab0', 39, 5, 3, 1); });
  mkObj('b_fridge', 16, 30, g => { P(g, '#c4c8bc', 0, 0, 16, 30); P(g, '#e0e4d8', 0, 0, 16, 1); P(g, '#9a9e92', 0, 10, 16, 1); P(g, '#8a8f96', 13, 4, 1, 4); P(g, '#8a8f96', 13, 13, 1, 7); P(g, '#e3b341', 3, 14, 4, 3); P(g, '#c8352a', 6, 19, 3, 3); });
  mkObj('b_stove', 18, 40, g => { P(g, '#3a3d40', 7, 0, 4, 22); P(g, '#55595e', 7, 0, 1, 22); P(g, '#2e3034', 1, 21, 16, 14); P(g, '#4a4e54', 0, 20, 18, 2); P(g, '#ff9a3a', 5, 26, 8, 5); P(g, '#1a1a1a', 7, 26, 1, 5); P(g, '#1a1a1a', 10, 26, 1, 5); P(g, '#1e2024', 2, 35, 2, 5); P(g, '#1e2024', 14, 35, 2, 5); });
  mkObj('b_tv', 26, 26, g => { boxc(g, 0, 17, 26, 9, '#66522f'); P(g, '#5a3a22', 2, 4, 22, 13); P(g, '#7a5232', 2, 4, 22, 1); P(g, '#10141a', 4, 6, 14, 9); P(g, '#c8a24a', 20, 7, 2, 1); P(g, '#c8a24a', 20, 10, 2, 1); P(g, '#8a8f96', 9, 0, 1, 4); P(g, '#8a8f96', 14, 1, 1, 3); });
  mkObj('b_sofa', 48, 20, g => { P(g, '#7a3a2e', 0, 6, 48, 13); P(g, '#96503e', 4, 0, 40, 8); P(g, '#aa6450', 4, 0, 40, 1); P(g, '#5e2a20', 4, 8, 40, 1); P(g, '#96503e', 0, 5, 5, 13); P(g, '#96503e', 43, 5, 5, 13); P(g, '#5e2a20', 23, 1, 1, 7); P(g, '#4a5a3a', 28, 0, 12, 10); P(g, '#5e704a', 28, 0, 12, 1); P(g, '#2a1a14', 2, 19, 3, 1); P(g, '#2a1a14', 43, 19, 3, 1); });
  mkObj('b_bag', 12, 38, g => { P(g, '#6a6e74', 5, 0, 1, 10); P(g, '#8a2a22', 1, 10, 10, 22); P(g, '#a8402f', 1, 10, 3, 22); P(g, '#1a1a1a', 1, 14, 10, 1); P(g, '#1a1a1a', 1, 27, 10, 1); });
  mkObj('b_hooks', 28, 16, g => { P(g, '#5a4028', 0, 0, 28, 2); P(g, '#4a5a38', 2, 2, 8, 13); P(g, '#5e7048', 2, 2, 2, 13); P(g, '#6a4a30', 12, 2, 6, 11); P(g, '#2e3234', 21, 3, 5, 5); P(g, '#7a9a9a', 22, 5, 3, 2); });
  for (const f of [0, 1]) mkObj('b_cat' + f, 16, 11, g => { P(g, '#c87a34', 2, 5, 10, 5); P(g, '#e09a50', 3, 5, 7, 1); P(g, '#8a4a1a', 5, 5, 1, 3); P(g, '#8a4a1a', 8, 5, 1, 3); P(g, '#c87a34', 9, 2, 5, 5); P(g, '#c87a34', 9, 1, 1, 1); P(g, '#c87a34', 13, 1, 1, 1); P(g, '#1a2a1a', 10, 4, 1, 1); P(g, '#1a2a1a', 12, 4, 1, 1); P(g, '#f0d8c0', 11, 5, 2, 2); if (f) { P(g, '#c87a34', 0, 3, 2, 4); P(g, '#f0d8c0', 0, 2, 2, 1); } else { P(g, '#c87a34', 0, 7, 3, 2); P(g, '#f0d8c0', 0, 6, 1, 2); } });

  // настенное
  mkObj('b_gate', 58, 33, g => { // гермодверь: рама в полосу, створки, штурвал
    P(g, '#2a2d31', 0, 0, 58, 33); for (let i = 0; i < 58; i++) for (let j = 0; j < 4; j++) P(g, ((i + j) >> 2) % 2 ? '#d9a62a' : '#1a1a1a', i, j); for (let j = 4; j < 33; j++) for (let i = 0; i < 4; i++) { P(g, ((i + j) >> 2) % 2 ? '#d9a62a' : '#1a1a1a', i, j); P(g, ((i + j) >> 2) % 2 ? '#d9a62a' : '#1a1a1a', 54 + i, j); }
    P(g, '#59636c', 5, 5, 48, 28); P(g, '#74808a', 5, 5, 48, 1); P(g, '#1a1c20', 28, 5, 2, 28); for (const x of [8, 32]) { P(g, '#4a535b', x, 9, 18, 21); P(g, '#6a757e', x, 9, 18, 1); for (const [a, b] of [[1, 2], [16, 2], [1, 19], [16, 19]]) P(g, '#9aa4ac', x + a, 8 + b, 1, 1); }
    disc(g, 28, 18, 7, '#8a2a22'); disc(g, 28, 18, 5, '#4a535b'); P(g, '#8a2a22', 22, 17, 14, 2); P(g, '#8a2a22', 28, 11, 2, 14); disc(g, 28, 18, 2, '#b0b8c0'); });
  mkObj('b_panel', 18, 18, g => { P(g, '#5a646e', 0, 0, 18, 18); P(g, '#76828c', 0, 0, 18, 1); P(g, '#2a2e34', 2, 3, 14, 6); for (let x = 3; x < 15; x += 3) P(g, '#c8ccd0', x, 4, 1, 3); P(g, '#e3b341', 6, 11, 5, 5); P(g, '#1a1a1a', 8, 12, 1, 2); P(g, '#1a1a1a', 8, 15, 1, 1); });
  mkObj('b_pipes', 40, 8, g => { P(g, '#7a4a34', 0, 1, 40, 3); P(g, '#9a6448', 0, 1, 40, 1); P(g, '#5a6a72', 0, 5, 40, 2); P(g, '#7a8c94', 0, 5, 40, 1); for (const x of [8, 26]) P(g, '#3a3d40', x, 0, 2, 8); disc(g, 17, 3, 2, '#c8352a'); });
  mkObj('b_peg', 44, 15, g => { P(g, '#6a5236', 0, 0, 44, 15); P(g, '#7e6446', 0, 0, 44, 1); for (let y = 3; y < 14; y += 3) for (let x = 2; x < 43; x += 3) P(g, '#4a3824', x, y); P(g, '#b0b6bc', 4, 2, 2, 10); P(g, '#b0b6bc', 3, 2, 4, 2); P(g, '#c8453a', 10, 6, 2, 7); P(g, '#b0b6bc', 10, 2, 2, 4); P(g, '#b0b6bc', 15, 3, 9, 3); P(g, '#7a4a26', 23, 3, 3, 5); P(g, '#e3b341', 30, 5, 2, 7); P(g, '#b0b6bc', 30, 2, 2, 3); P(g, '#3a3d40', 36, 2, 4, 4); P(g, '#7a4a26', 37, 6, 2, 7); });
  mkObj('b_guns', 38, 17, g => { P(g, '#5a4028', 0, 0, 38, 17); P(g, '#7a5a3a', 0, 0, 38, 1); g.drawImage(GUNS.akm, 4, 1); g.drawImage(GUNS.mp133, 4, 6); g.drawImage(GUNS.svd, 3, 11); });
  mkObj('b_lathe', 30, 24, g => { P(g, '#3a6a5a', 0, 8, 30, 8); P(g, '#54897a', 0, 8, 30, 1); P(g, '#2a4a40', 1, 16, 7, 8); P(g, '#2a4a40', 22, 16, 7, 8); P(g, '#3a6a5a', 0, 1, 9, 8); P(g, '#54897a', 0, 1, 9, 1); P(g, '#c0c6cc', 9, 4, 13, 2); P(g, '#3a6a5a', 22, 2, 5, 6); P(g, '#c8352a', 3, 3, 2, 2); disc(g, 25, 12, 2, '#9aa0a6'); });
  mkObj('b_map', 34, 16, g => { P(g, '#d0c8a0', 0, 0, 34, 16); P(g, '#a8b888', 2, 2, 12, 7); P(g, '#a8b888', 20, 7, 11, 7); for (let y = 0; y < 16; y++) P(g, '#6a9ab8', 16 + Math.round(Math.sin(y / 3) * 2), y, 2, 1); P(g, '#c8352a', 6, 5, 2, 2); P(g, '#c8352a', 24, 10, 2, 2); P(g, '#c8352a', 27, 3, 2, 2); P(g, '#8a5a3a', 8, 6, 16, 1); });
  mkObj('b_poster', 14, 16, g => { P(g, '#c8352a', 0, 0, 14, 16); P(g, '#e8d8a8', 1, 1, 12, 10); P(g, '#2a2c30', 4, 3, 6, 8); P(g, '#c4956c', 5, 3, 4, 3); P(g, '#e8d8a8', 2, 13, 10, 1); });
  mkObj('b_eyes', 14, 16, g => { P(g, '#f0f0e8', 0, 0, 14, 16); P(g, '#1a1a1a', 5, 2, 4, 3); P(g, '#1a1a1a', 3, 7, 2, 2); P(g, '#1a1a1a', 8, 7, 2, 2); for (let x = 3; x < 12; x += 2) P(g, '#1a1a1a', x, 11, 1, 1); for (let x = 2; x < 12; x += 2) P(g, '#5a5a5a', x, 13, 1, 1); });
  mkObj('b_lamp', 12, 5, g => { P(g, '#3a3d40', 0, 0, 12, 2); P(g, '#fff2c0', 1, 2, 10, 2); });
  mkObj('b_curtain', 16, 30, g => { P(g, '#8a8f96', 0, 0, 16, 1); for (let x = 0; x < 16; x += 4) { P(g, '#7aa09a', x, 1, 4, 25); P(g, '#94b8b2', x, 1, 1, 25); P(g, '#5e847e', x + 3, 1, 1, 25); } P(g, '#8a8f96', 0, 1, 1, 29); P(g, '#8a8f96', 15, 1, 1, 29); });
  mkObj('b_shelfwall', 46, 13, g => { P(g, '#6a4c30', 0, 10, 46, 2); P(g, '#8a6a46', 0, 10, 46, 1); P(g, '#4a3420', 4, 12, 2, 1); P(g, '#4a3420', 40, 12, 2, 1); }, false);
  for (const k in SIGNS) { const w = cyrW(SIGNS[k]) + 6; mkObj('b_sign_' + k, w, 9, g => { P(g, '#26303a', 0, 0, w, 9); P(g, '#c8b98a', 0, 0, w, 1); P(g, '#c8b98a', 0, 8, w, 1); cyr(g, SIGNS[k], 3, 2, '#f0e6bc'); }, false); }
})();

// Нарисованные станции (img/base, tools/cut_base.py): 2 точки картинки на пиксель мира. Пока картинка грузится, стоит спрайт из кода
const _thumb = {}; // картинки для кнопок станций
const BASE_ART = ['workbench0', 'workbench1', 'workbench2', 'workbench3'];
for (const k of BASE_ART) { const i = new Image(); i.onload = () => { i.hd = 2; OBJ[k] = i; delete _thumb[k]; }; i.src = 'img/base/' + k + '.png'; }
// та же картинка под плотность холста dn: сначала крупно без сглаживания, потом ровно до размера, чтобы пиксели не были разной ширины
function hdSprite(i, dn) {
  const c = i.fit || (i.fit = {}); if (c[dn]) return c[dn];
  const w = Math.round(i.width / i.hd * dn), h = Math.round(i.height / i.hd * dn), n = Math.ceil(dn / i.hd) * 2;
  const a = cnv(i.width * n, i.height * n), g = a.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(i, 0, 0, a.width, a.height);
  const o = cnv(w, h), q = o.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, w, h); return c[dn] = o;
}

// ---------- Планировка ----------
// верх: генераторная | мастерская | шлюз | медпункт | тир; середина и низ: схрон, спальня | общий зал | связь
function buildBase(save) {
  const m = newMap(38, 21, 'D'), L = save.modules, g = L.generator;
  m.name = 'База'; m.ambient = g ? 0.34 : 0.72; m.rain = false; m.seed = 3;
  fill(m, 1, 2, 8, 6, 'M'); fill(m, 9, 2, 8, 7, '_'); fill(m, 17, 0, 5, 9, 'M'); fill(m, 23, 2, 7, 7, 'K'); fill(m, 30, 2, 7, 11, '_'); fill(m, 1, 9, 9, 5, '_'); fill(m, 30, 14, 7, 6, 'M');
  const W = (x, y, w, h, b = 'bw') => blocks(m, x, y, w, h, b);
  W(0, 0, 38, 1); W(0, 1, 38, 1, 'bn'); W(0, 1, 1, 20); W(37, 1, 1, 20); W(0, 20, 38, 1);
  W(9, 2, 1, 18); W(17, 2, 1, 7); W(22, 2, 1, 7); W(30, 2, 1, 18); W(1, 8, 17, 1); W(22, 8, 8, 1); W(1, 14, 8, 1); W(31, 13, 6, 1);
  const open = (x, y, w, h) => blocks(m, x, y, w, h, 0);
  open(9, 5, 1, 2); open(13, 8, 2, 1); open(25, 8, 2, 1); open(9, 11, 1, 2); open(9, 16, 1, 2); open(30, 10, 1, 2); open(30, 16, 1, 2);

  const mod = (id, tx, ty, w) => { for (let i = 0; i < w; i++) m.block[ty * m.w + tx + i] = 'o'; return obj(m, 'module', tx, ty, { solid: false, id, interact: 'module', x: tx * T + w * 8, w }); };
  const put = (spr, tx, ty, w = 1, o = {}) => { if (o.solid !== false) for (let i = 0; i < w; i++) m.block[ty * m.w + tx + i] = 'o'; return obj(m, 'decor', tx, ty, Object.assign({ spr, solid: false }, o, { x: tx * T + w * 8 })); };
  // на стене: ty — ряд под стеной, z — на сколько поднять; рисуется сразу после стены
  const wall = (spr, tx, ty, w = 1, z = 18, o = {}) => put(spr, tx, ty, w, Object.assign({ solid: false, z, k: ty * T + 1 }, o));

  // генераторная
  mod('generator', 2, 3, 3); wall('b_pipes', 1, 2, 3, 26); wall('b_panel', 6, 2, 1, 17); obj(m, 'barrel', 8, 2, { v: 0 }); obj(m, 'barrel', 8, 3, { v: 1 });
  if (!g) put('b_junk', 2, 6, 2, { solid: false });
  // мастерская
  mod('workbench', 11, 3, 3); wall('b_peg', 11, 2, 3, 19); put('d_tires', 10, 6, 1);
  if (L.workbench >= 2) put('b_lathe', 15, 3, 2); else put('b_junk', 15, 3, 2);
  if (L.workbench >= 3) wall('b_guns', 14, 2, 3, 18); put('b_crates', 15, 6, 2);
  // шлюз с гермодверью
  wall('b_gate', 18, 2, 4, 15, { interact: 'exit', fx: 'gate' }); m.door = m.objs[m.objs.length - 1]; put('b_bags', 18, 4); put('b_bags', 21, 4);
  m.start = { x: 20 * T, y: 4 * T + 8 };
  // медпункт
  mod('medstation', 24, 3, 3).fx = 'med'; wall('b_eyes', 27, 2, 1, 18); wall('b_lamp', 25, 2, 1, 32);
  if (L.medstation) { put('b_curtain', 28, 3); } else put('b_junk', 28, 3, 2);
  // тир
  mod('range', 32, 9, 3);
  if (L.range) {
    put('b_bags', 31, 9); put('b_bags', 35, 9); put('b_bags', 36, 9);
    const tgt = (v, tx, ty, o) => { const t = put('b_target' + v, tx, ty, 1, Object.assign({ fx: 'target', cy: v ? 14 : 18, holes: [], solid: false }, o)); t.x0 = t.x; m.targets.push(t); }; // cy — высота яблочка над полом
    m.targets = []; tgt(0, 32, 3); tgt(1, 34, 3); if (L.range > 1) { tgt(1, 36, 4); tgt(0, 33, 6, { move: 26 }); }
    for (let x = 31; x < 37; x++) m.block[9 * m.w + x] = 'low'; // через стойку стреляют
  }
  else { put('b_junk', 33, 4, 2); put('b_crates', 35, 6, 2); }
  // схрон
  mod('stash', 1, 9, 3); if (L.stash) put('b_shelf', 5, 9, 2); else put('b_junk', 5, 9, 2);
  if (L.stash > 1) put('b_shelf', 7, 9, 2); if (L.stash > 2) put('b_safe', 1, 12); put('b_crates', 3, 12, 2);
  // спальня
  put('b_bunk', 1, 15, 2); put('b_bunk', 4, 15, 2); put('b_desk', 7, 15, 2, { interact: 'journal' }); put('b_chest', 2, 18, 1); put('b_guitar', 5, 18);
  // связь
  put('b_comms', 32, 14, 3, { interact: 'trader', fx: 'comms' }); put('b_rack', 36, 14, 1, { fx: 'rack' }); put('b_mast', 31, 14); put('b_crates', 35, 17, 2); wall('b_map', 32, 14, 3, 31);
  // общий зал: трофеи, розыск, кухня, стол Деда, телевизор
  wall('b_shelfwall', 15, 9, 3, 17, { fx: 'trophy', interact: 'trophy' }); put('board', 28, 9, 2, { interact: 'wanted' });
  put('b_kitchen', 22, 9, 3);
  put('ded', 13, 13, 1, { sit: true }); put('b_table', 12, 13, 3, { interact: 'ded' }).y += 3; put('b_stool', 11, 14, 1, { solid: false }); put('b_stool', 15, 14, 1, { solid: false });
  put('b_stove', 19, 17, 1, { fx: 'stove' }); put('b_tv', 25, 12, 2, { fx: 'tv' }); put('b_sofa', 24, 17, 3); put('b_fridge', 21, 9); put('b_bag', 15, 18, 1, { fx: 'bag', interact: 'bag', ang: 0, av: 0 });
  put('b_cat0', 27, 14, 1, { solid: false, fx: 'cat', interact: 'cat' });
  // вывески
  wall('b_sign_work', 10, 9, 3, 26); wall('b_sign_med', 22, 9, 3, 26); wall('b_sign_sleep', 5, 15, 3, 27).x += 12; wall('b_sign_stash', 7, 9, 2, 26);
  wall('b_poster', 3, 15, 1, 18);

  m.paint = c => { // разметка и следы на полу
    const rug = (x, y, w, h, a, b, d) => { P(c, 'rgba(0,0,0,.25)', x + 1, y + h, w, 1); P(c, a, x, y, w, h); P(c, b, x + 2, y + 2, w - 4, h - 4); P(c, a, x + 4, y + 4, w - 8, h - 8); for (let i = x + 8; i < x + w - 8; i += 8) { P(c, d, i, y + (h >> 1) - 1, 3, 3); P(c, b, i + 1, y + (h >> 1), 1, 1); } for (let j = y; j < y + h; j += 2) { P(c, d, x - 1, j, 1, 1); P(c, d, x + w, j, 1, 1); } };
    rug(24 * T, 13 * T + 2, 78, 44, '#6a2a26', '#a8804a', '#d8c08a'); rug(11 * T, 14 * T + 2, 78, 22, '#2e4a44', '#7a8a5a', '#c8b88a'); rug(3 * T, 17 * T, 52, 18, '#3a3a5a', '#7a6a8a', '#b0a0b0');
    for (let i = 0; i < 64; i++) for (let j = 0; j < 6; j++) if (((i + j) >> 2) % 2) { P(c, 'rgba(217,166,42,.75)', 18 * T + i, 2 * T + 2 + j); P(c, 'rgba(217,166,42,.75)', 18 * T + i, 8 * T + 9 + j); }
    const st = (s, x, y) => cyr(c, s, x, y, 'rgba(235,222,170,.8)');
    st('^ ВЫХОД ^', 20 * T - (cyrW('^ ВЫХОД ^') >> 1), 6 * T + 6); st('< СХРОН', 10 * T + 4, 12 * T); st('< СПАЛЬНЯ', 10 * T + 4, 17 * T - 2);
    st('ТИР >', 30 * T - 4 - cyrW('ТИР >'), 11 * T); st('СВЯЗЬ >', 30 * T - 4 - cyrW('СВЯЗЬ >'), 17 * T - 2); st('< ГЕНЕРАТОР', 10 * T + 3, 5 * T + 8);
    for (const x of [33, 35]) P(c, 'rgba(230,220,170,.3)', x * T, 2 * T, 1, 7 * T); P(c, 'rgba(217,166,42,.6)', 31 * T, 10 * T + 3, 6 * T, 1); // дорожки тира
    const r = R(9); if (L.range) for (let i = 0; i < 26; i++) P(c, '#c8a24a', 31 * T + 4 + r() * 88 | 0, 10 * T + 4 + r() * 20 | 0, 2, 1);
    for (const [x, y, q] of [[4, 5, 9], [12, 5, 6], [7, 6, 5], [16, 5, 5]]) { c.fillStyle = 'rgba(8,8,10,.35)'; c.beginPath(); c.ellipse(x * T, y * T, q, q * .5, 0, 0, 7); c.fill(); } // масло
    for (let x = 5 * T; x < 9 * T; x++) P(c, '#1a1a1c', x, 4 * T + 3 + Math.round(Math.sin(x / 9) * 2), 1, 1); // кабель
  };

  const lt = (x, y, r, c, flick) => m.lights.push({ x: x * T, y: y * T, r, c, flick });
  lt(19.5, 16.6, 62, '255,140,50', true); lt(14, 12.4, 46, '255,190,100', true); // печка и свеча на столе Деда — всегда
  if (g) {
    lt(4.5, 4.5, 92, '255,200,120'); lt(13.5, 4.5, 92, '255,214,150'); lt(20, 4, 80, '255,120,80'); lt(26.5, 4.5, 96, '215,240,255'); lt(34, 4, 80, '255,240,200'); lt(34, 10, 70, '255,225,170');
    lt(4.5, 11, 88, '255,220,160'); lt(5, 17, 80, '255,180,110'); lt(34, 16, 88, '120,230,170'); lt(13.5, 13, 110, '255,205,130'); lt(20, 11, 90, '255,215,150'); lt(26, 14, 105, '255,190,120');
  } else { lt(20, 3.5, 70, '255,70,50', true); lt(3.5, 3.5, 60, '255,90,50', true); lt(8, 15.5, 40, '255,200,110', true); }
  return m;
}
// после постройки комната перестраивается; если игрока зажало мебелью — ставим на ближайшую доступную клетку
function rebuildBase() {
  const { x, y } = S.player, aim = S.player.aim; startScene('base'); const m = S.m, p = S.player, seen = reach(m, m.start.x / T | 0, m.start.y / T | 0);
  let best = null, bd = 1e9; p.aim = aim;
  if (seen[(y / T | 0) * m.w + (x / T | 0)]) { p.x = x; p.y = y; }
  else { for (let i = 0; i < seen.length; i++) if (seen[i]) { const cx = (i % m.w) * T + 8, cy = (i / m.w | 0) * T + 10, d = Math.hypot(cx - x, cy - y); if (d < bd) { bd = d; best = { x: cx, y: cy }; } } p.x = best.x; p.y = best.y; }
  camera(1, true);
}

// ---------- Анимация и подсказки ----------
function baseFx(o, x, y, img) { // x — центр, y — низ спрайта
  if (o.fx === 'target') { for (const h of o.holes) P(ctx, h.hot > S.t ? '#ffcf4a' : '#0a0a0a', x + h.x, y - o.cy + h.y, 1, 1); return; }
  const l = x - (img.width >> 1), t = y - img.height + 1, on = SAVE.modules.generator, q = S.t;
  if (o.fx === 'gate') { const b = (q * 2 | 0) % 2; for (const dx of [6, 48]) { P(ctx, '#2a2a2a', l + dx, t + 5, 4, 3); P(ctx, b ? '#ff5a3a' : '#7a1a12', l + dx + 1, t + 5, 2, 2); } }
  else if (o.fx === 'med' && SAVE.modules.medstation > 2) for (let i = 0; i < 12; i++) { const k = (i + (q * 14 | 0)) % 12; P(ctx, '#5af08a', l + 33 + i, t + 7 + (k === 5 ? -3 : k === 6 ? 2 : 0), 1, 1); }
  else if (o.fx === 'comms' && on) { for (let i = 0; i < 9; i++) P(ctx, '#6af08a', l + 4 + i, t + 6 + Math.round(Math.sin(q * 6 + i * 1.1) * 1.5), 1, 1); for (let j = 0; j < 4; j++) P(ctx, '#3ac86a', l + 29, t + 6 + j * 2, 3 + (hash(j, q * 2 | 0) % 8), 1); }
  else if (o.fx === 'rack' && on) for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) if (hash(i + j * 7, q * 5 | 0) % 3) P(ctx, ['#5ad15a', '#e3b341', '#4ac8ff'][(i + j) % 3], l + 10 + i, t + 4 + j * 5, 1, 1);
  if (o.fx === 'stove') for (let i = 0; i < 5; i++) P(ctx, ['#ffdf6a', '#ff9a3a', '#e8552a'][Math.random() * 3 | 0], l + 5 + (Math.random() * 7 | 0), t + 26 + (Math.random() * 4 | 0), 1, 2);
  if (o.fx === 'tv' && on) { const c = hash(q * 3 | 0, 5) % 4; P(ctx, ['#4a7aa8', '#7a9ab8', '#5a8a7a', '#8a8aa0'][c], l + 4, t + 6, 14, 9); P(ctx, '#d8e0e8', l + 9, t + 8, 3, 3); P(ctx, '#2a3a4a', l + 7, t + 11, 7, 4); P(ctx, 'rgba(255,255,255,.25)', l + 4, t + 6 + (q * 9 | 0) % 9, 14, 1); }
  if (o.fx === 'trophy') Object.keys(TROPHY).forEach((k, i) => { ctx.save(); ctx.translate(l + 2 + i * 6 + (i >> 1), t + 3); if ((SAVE.wanted || {})[k]) TROPHY[k](ctx); else P(ctx, 'rgba(0,0,0,.35)', 0, 5, 5, 2); ctx.restore(); });
  if (o.fx === 'cat' && S.purr > q) { P(ctx, '#ff7a8a', l + 7, t - 4 - ((S.purr - q) * -3 | 0) % 4, 2, 1); P(ctx, '#ff7a8a', l + 10, t - 4 - ((S.purr - q) * -3 | 0) % 4, 2, 1); P(ctx, '#ff7a8a', l + 7, t - 3 - ((S.purr - q) * -3 | 0) % 4, 5, 1); P(ctx, '#ff7a8a', l + 8, t - 2 - ((S.purr - q) * -3 | 0) % 4, 3, 1); }
}
function petCat() { S.purr = S.t + 2.5; SFX.tone(520, 0.28, 0.05, 'triangle', 760); setTimeout(() => SFX.tone(60, 1.4, 0.05, 'sawtooth', 52), 320); log('Кот мурчит. Стало спокойнее.'); }
// груша: висит на цепи, от удара качается (пружина с затуханием); серия — удары без паузы
function punchBag(o) {
  const p = S.player; if ((p.punchCd || 0) > S.t) return;
  const dx = o.x - p.x, side = Math.abs(dx) > 5 ? Math.sign(dx) : (S.bagN || 0) % 2 ? 1 : -1; // стоишь спереди — бьёшь двойками слева-справа
  S.bagN = S.t < (S.bagT || 0) ? S.bagN + 1 : 1; S.bagT = S.t + 1.2;
  const big = S.bagN % 4 === 0; // каждый четвёртый — с размаху
  p.punch = S.t + 0.16; p.punchCd = S.t + (big ? 0.34 : 0.22); p.punchO = o; p.reload = 0;
  o.av += side * (big ? 5.5 : 3.2); S.shake = Math.min(2, S.shake + (big ? 1.4 : 0.5));
  SFX.noise(big ? 0.14 : 0.09, big ? 320 : 460, big ? 0.4 : 0.28); SFX.tone(big ? 85 : 120, 0.1, big ? 0.2 : 0.12, 'sine', 45);
  for (let i = 0; i < (big ? 7 : 3); i++) S.parts.push({ k: 'smoke', x: o.x + (Math.random() - .5) * 10, y: o.y, z: 8 + Math.random() * 14, vx: side * (10 + Math.random() * 20), vy: 0, t: 0.35 + Math.random() * 0.3, c: '#a89a80' });
}
function updateBag(p, dt) {
  const o = S.bag || (S.bag = S.m.objs.find(o => o.fx === 'bag'));
  o.av += (-46 * o.ang - 1.7 * o.av) * dt; o.ang = clamp(o.ang + o.av * dt, -0.5, 0.5);
  if (mouse.pressed && !S.ui && !S.heal) { const it = nearestInteract(); if (it && it.o === o) punchBag(o); }
}
function drawBag(o, x, y, img) { // построчный сдвиг вместо поворота — пиксели остаются ровными
  const w = img.width, h = img.height, l = x - (w >> 1), t = y - h + 1, off = j => Math.round(Math.sin(o.ang) * j);
  P(ctx, 'rgba(0,0,0,.3)', l + 1 + off(h), y - 1, w - 2, 3);
  for (let j = 0; j < h; j++) ctx.drawImage(img, 0, j, w, 1, l + off(j), t + j, w, 1);
  if (S.bagN > 1 && S.bagT > S.t) pxText(S.bagN, x, t - 9, S.bagN % 4 ? '#efe6c4' : '#ffcf4a');
}
function drawPunch(c, sx, sy) { // оружие за спиной, выпад к груше и кулак
  const o = c.punchO, a = Math.atan2(o.y - 4 - c.y, o.x - c.x), k = Math.sin(Math.min(1, (c.punch - S.t) / 0.16) * Math.PI), ca = Math.cos(a), sa = Math.sin(a), sv = [c.weapon, c.aim, c.punch];
  const lx = sx - Math.round(ca * 3 * k), ly = sy - Math.round(sa * 2 * k), hand = () => {
    const x = Math.round(c.x - lx) + (S.bagN % 2 ? 3 : -3) * (Math.abs(ca) < 0.7 ? 1 : 0), y = Math.round(c.y - ly) - 11, n = Math.round(4 + 6 * k);
    for (let i = 2; i < n; i++) P(ctx, LOOKS.player.top, x + Math.round(ca * i) - 1, y + Math.round(sa * i * 0.7), 3, 3);
    P(ctx, '#14120c', x + Math.round(ca * n) - 2, y + Math.round(sa * n * 0.7) - 1, 5, 5); P(ctx, LOOKS.player.glove, x + Math.round(ca * n) - 1, y + Math.round(sa * n * 0.7), 3, 3);
  };
  c.weapon = null; c.aim = a; c.punch = 0; const back = sa < -0.35;
  if (back) hand(); drawChar(c, lx, ly); if (!back) hand();
  [c.weapon, c.aim, c.punch] = sv;
}
// значки: «!» — есть задание или неизученный чертёж, стрелка — хватает деталей на улучшение
function baseMarks(sx, sy) {
  const b = Math.sin(S.t * 4) > 0 ? 1 : 0;
  for (const o of S.m.objs) {
    const x = Math.round(o.x - sx), y = Math.round(o.y - sy) + b;
    const bp = o.interact === 'module' && SAVE.modules[o.id] && newBps(o.id).length;
    if ((o.interact === 'ded' && questMark('ded')) || (o.interact === 'trader' && questMark('trader')) || (o.interact === 'kira' && questMark('kira')) || bp) { const im = bp && OBJ[o.id + SAVE.modules[o.id]], yy = y - (o.interact === 'ded' ? 40 : Math.max(42, im && im.hd ? im.height / im.hd + 10 : 0)); P(ctx, '#14120c', x - 2, yy - 1, 5, 10); P(ctx, '#ffcf4a', x - 1, yy, 3, 5); P(ctx, '#ffcf4a', x - 1, yy + 6, 3, 2); }
    if (o.interact === 'module' && !bp && canBuild(o.id)) { const im = OBJ[o.id + SAVE.modules[o.id]], yy = y - Math.max(40, im && im.hd ? im.height / im.hd + 9 : 0); P(ctx, '#0e160c', x - 4, yy - 1, 9, 10); for (let i = 0; i < 4; i++) P(ctx, '#7ae06a', x - i, yy + i, i * 2 + 1, 1); P(ctx, '#7ae06a', x - 1, yy + 4, 3, 4); }
  }
}

// ---------- Тир: стрельба по мишеням. Патроны казённые, опыт не идёт ----------
const RNG_SERIES = 10;
function inRange() { const p = S.player; return S.kind === 'base' && SAVE.modules.range > 0 && !p.dead && p.x > 31 * T && p.y > 10 * T - 2 && p.y < 13 * T; }
// свой магазин тира: настоящий не тратится
function rangeMag(w) { const r = S.rng || (S.rng = { shots: 0, sum: 0, pops: [] }); if (r.w !== w) { r.w = w; r.mag = magOf(w); } return r.mag; }
function rangeReload(p) { if (rangeMag(p.weapon) >= magOf(p.weapon)) return; p.reload = p.reloadDur = reloadT(p.weapon); p.reloadAmmo = 'range'; SFX.reload(); }
function rangeText() { const r = S.rng, b = SAVE.rangeBest; return `Тир: ЛКМ — огонь, ПКМ — прицел. Патроны бесплатные.\nСерия: ${r ? r.shots : 0}/${RNG_SERIES} · очки ${r ? r.sum : 0}${b ? ' · рекорд ' + b : ''}`; }
function updateRange(p, wd) {
  for (const o of S.m.targets || []) if (o.move) o.x = o.x0 + Math.sin(S.t * 0.9) * o.move;
  if (!inRange()) { if (p.reload > 0 && p.reloadAmmo === 'range') p.reload = 0; return; }
  if (!wd || !mouse.down || S.ui || p.cool > 0 || p.reload > 0 || S.heal || !(wd.auto || mouse.pressed)) return;
  if (rangeMag(p.weapon) <= 0) { SFX.click(); p.cool = 0.3; rangeReload(p); return; }
  const n0 = S.bullets.length; fire(p, p.aim, wd, playerSpread(wd)); S.rng.mag--; p.cool = wd.rate;
  const shot = { left: S.bullets.length - n0, best: 0 }; for (let i = n0; i < S.bullets.length; i++) S.bullets[i].shot = shot;
}
// пуля долетела до высоты яблочка: очки по отклонению от центра
function rangeHit(b, y0) {
  for (const o of S.m.targets || []) {
    const cy = o.y - o.cy, dx = b.x - o.x; if (!(y0 > cy && b.y <= cy) || Math.abs(dx) > 7) continue;
    const pts = Math.max(1, 10 - Math.floor(Math.abs(dx) * 1.3)), h = { x: Math.round(dx), y: Math.round((Math.random() - .5) * Math.min(6, 2 + Math.abs(dx))), hot: S.t + 0.25 };
    o.holes.push(h); if (o.holes.length > 14) o.holes.shift();
    if (pts > b.shot.best) { b.shot.best = pts; b.shot.o = o; }
    S.hitT = 0.12; SFX.tone(pts > 8 ? 1250 : 820, 0.09, 0.05, 'triangle', 600);
    return true;
  }
  return false;
}
function rangeDone(shot) {
  if (--shot.left > 0) return;
  const r = S.rng; if (!r) return;
  if (shot.o) r.pops.push({ o: shot.o, n: shot.best, t: S.t });
  r.shots++; r.sum += shot.best;
  if (r.shots < RNG_SERIES) return;
  const rec = r.sum > (SAVE.rangeBest || 0); if (rec) { SAVE.rangeBest = r.sum; writeSave(); }
  log(`Серия: ${r.sum} из ${RNG_SERIES * 10}${rec ? ' — новый рекорд!' : ''}`, 'acc'); r.shots = r.sum = 0;
}
function rangeMarks(sx, sy) {
  if (!S.rng) return; S.rng.pops = S.rng.pops.filter(q => S.t - q.t < 0.9);
  for (const q of S.rng.pops) pxText(q.n, Math.round(q.o.x - sx), Math.round(q.o.y - sy - 36 - (S.t - q.t) * 10), q.n > 8 ? '#ffcf4a' : q.n > 5 ? '#efe6c4' : '#a39a7f');
}

// ---------- Кнопки станций: открыть любую, не подходя ----------
const STATIONS = [
  ['exit', 'В рейд', () => 'b_gate', () => openRaid()],
  ...[['stash', 'Схрон'], ['workbench', 'Верстак'], ['medstation', 'Медпункт'], ['range', 'Тир'], ['generator', 'Генератор']].map(([id, n]) => [id, n, () => id + (id === 'stash' ? 2 + SAVE.modules[id] : SAVE.modules[id]), () => openModule(id)]),
  ['ded', 'Дед', () => null, () => openDed()], ['trader', 'Рация', () => 'b_comms', () => openTrader()], ['kira', 'Кира', () => null, () => openKira()], ['journal', 'Журнал', () => 'b_desk', () => openSkills()], ['wanted', 'Розыск', () => 'board', () => openWanted()],
];
const stationOf = u => u && (u.kind === 'module' ? u.id : { raid: 'exit', skills: 'journal' }[u.kind] || u.kind);
function thumb(k) { return _thumb[k] || (_thumb[k] = PORTRAITS[k] || (OBJ[k].hd ? OBJ[k].src : OBJ[k].toDataURL())); }
function stationBar() {
  const el = $('stations'); if (S.kind !== 'base') { if (el._h) el.innerHTML = el._h = ''; return; }
  const u = S.ui, cur = stationOf(u);
  const h = STATIONS.filter(([id]) => id !== 'kira' || giverOpen(id)).map(([id, name, spr]) => {
    const mark = QUESTS[id] && questMark(id) || id === 'journal' && perkMark() || SAVE.modules[id] && newBps(id).length ? '<b>!</b>' : MODULES[id] && canBuild(id) ? '<b class="up">▲</b>' : '';
    return `<div class="st${id === 'exit' ? ' raid' : ''}${cur === id ? ' on' : ''}" data-st="${id}"><img src="${thumb(spr() || id)}" alt=""><span>${name}</span>${mark}</div>`;
  }).join('');
  if (el._h !== h) { el._h = h; el.innerHTML = h; }
}
document.getElementById('stations').addEventListener('mousedown', e => {
  const b = e.target.closest('[data-st]'); if (!b || e.button || !S || S.kind !== 'base' || screenOn) return;
  e.preventDefault(); SFX.init();
  const id = b.dataset.st, u = S.ui, was = stationOf(u);
  closePanel(); if (was === id) return; // повторное нажатие закрывает
  STATIONS.find(s => s[0] === id)[3](); SFX.click();
});
