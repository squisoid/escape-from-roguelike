// Лесной пожар: конец задания «Место засады». Планшет у героя, и поджигатели палят лес, чтобы тот не вышел.
// Отдельная сцена, как вертолёт: fireFrom() зовётся из extractDone, дальше бег от огня, потом тот же выход из рейда (fireDone).
// Огонь идёт слева сплошной стеной (F.x — её край в пикселях) и подстраивается под героя: далеко отстал — догоняет, рядом — ползёт. Насмерть не давит, в огне убывает здоровье.
// Ходы (stage): 0 бежать до ручья, 1 лагерь поджигателей и ранец с водой, 2 горящие полосы леса, 3 встречный пал: поджечь три копны, 4 Спичка, 5 к лодке.
// Вода — на [X], пока она есть в ранце (ffSplash). Клетка горит, пока burn[i] > S.t; char[i] — выгорела; wet[i] — мокрая до этого времени.
// Возврат — fireCp { save, kills, stage }: после ручья, перед поляной, перед Спичкой.

let fireRun = null, fireCp = null; // fireRun — как heliRun: с чем герой пришёл и куда вернуться
const FF = { W: 232, H: 36, brook: 64, camp: 74, belts: [[108, 5], [122, 5], [136, 6], [150, 6]], glade: 162, plow: 180, heapX: 174, heaps: [8, 18, 28], boss: 192, shore: 222,
  hot: 11, count: 50, water: 5, cone: 92, tree: 20, boar: 8 };
// hot — урон в огне за секунду; count — за сколько огонь доходит до копен; water — зарядов в ранце; cone — на сколько бьёт вода; tree и boar — урон от дерева и кабана
MUSIC.TRACKS.fire = 'military';
LOOKS.guards.fire = [{ beanie: '#7a2a1c', skin: '#b88a64', top: '#3a3630', coat: '#2c2a26', vest: null, pants: '#2a2c30', boots: '#15120e' }, { cap: '#20201e', skin: '#c4956c', top: '#5a3a20', vest: null, pants: '#33302a', boots: '#15120e' }];
LOOKS.bosses.fire = { mask: '#1c1a18', goggles: '#c8641e', skin: '#b88a64', top: '#6a2418', camo: '#4a1a12', vest: '#26221e', vest2: '#c8862a', pants: '#26221e', boots: '#12100c' };
HUNT.fire = { name: 'Спичка', say: 'Планшет сюда! Или сгоришь вместе с ним!', hp: 230, w: 'kedr', helm: 0, mods: {}, acc: 1.3, spd: 1.15, nades: 0, sight: 280, loot: [['a9', 40], ['medkit', 1]],
  crew: { name: 'Поджигатель', w: ['pm', 'toz', 'kedr', 'pm'], hp: 42, acc: 2, armor: null, helm: 0, nades: 0, mods: {}, say: ['Вон он! С планшетом!', 'Не выпускай его!', 'Жги, жги давай!', 'За него заплатят!'], loot: [['a9', 16, .6], ['bandage', 1, .5]] } };
for (const k of ['fire0', 'fire1', 'fire2', 'fire3', 'fire4', 'fire5', 'deer0', 'deer1', 'boar0', 'boar1', 'hare0', 'hare1', 'fox0', 'fox1', 'burnt0', 'burnt1', 'stump', 'pack', 'shield']) { OBJ['ff_' + k] = cnv(2, 2); OBJ['ff_' + k].hd = 2; loadWorld('ff_' + k, i => OBJ['ff_' + k] = i); }
SEE_PAST.add('ff_shield'); SEE_PAST.add('ff_stump');

// ---------- Когда начинается ----------
const fireDue = () => !S.ff && !S.ffWon && S.story != null && STORY[S.story].id === 'ambush' && invCount(SAVE.backpack, STORY[S.story].item) > 0;
function fireFrom() {
  const p = S.player; closePanel(); S.heal = S.search = null; p.hp = Math.max(p.hp, p.max * .7); SAVE.hp = Math.round(p.hp); fireCp = null;
  fireRun = { snap: JSON.stringify(SAVE), snap0: S.snap0 || JSON.stringify(SAVE), st: JSON.stringify(S.st), kills: S.kills, timer: S.timer, t: S.t, loc: S.loc, story: S.story, name: S.m.name, body: { bleed: false, leg: false, arm: p.arm, food: Math.max(25, p.food), water: Math.max(25, p.water) } };
  fireGo();
}
function fireGo() { SAVE = JSON.parse(fireCp ? fireCp.save : fireRun.snap); hideScreen(); startScene('raid', { loc: 'fire', snap: fireRun.snap, cp: fireCp }); }

// ---------- Карта ----------
const ffTrail = x => Math.round(18 + 6 * Math.sin(x / 15) * Math.sin(x / 41 + .6)); // середина тропы в клетках
function buildFire() {
  const { W, H } = FF, m = newMap(W, H, '"'), n = Math.random() * 1e5 | 0, r = R(n + 1), at = (x, y) => y * W + x;
  Object.assign(m, { name: 'Горящий лес', tod: 'сумерки', ambient: .34, rain: false, seed: 4101, danger: 2 });
  for (let i = 0; i < 130; i++) fill(m, r() * W | 0, r() * H | 0, 2 + r() * 5 | 0, 1 + r() * 2 | 0, ',');
  const put = (spr, x, y, c = 1, b = 'o') => { const o = obj(m, 'decor', x, y, { spr, solid: false }); o.cells = c; o.x = x * T + c * T / 2; if (b) blocks(m, x, y, c, 1, b); return o; };
  for (let x = 0; x < W; x++) { const y = ffTrail(x); fill(m, x, y - 1, 1, 3, ','); }
  // ручей поперёк леса: перейти можно там, где тропа
  const by = ffTrail(FF.brook + 2); m.brook = FF.brook; for (let y = 0; y < H; y++) for (let x = FF.brook; x < FF.brook + 5; x++) { const on = y >= by - 2 && y <= by + 2; m.ground[at(x, y)] = on ? ',' : 'w'; m.block[at(x, y)] = on ? 0 : 'water'; }
  // озеро в конце и распаханная полоса перед поляной Спички
  for (let y = 0; y < H; y++) for (let x = FF.shore; x < W; x++) { m.ground[at(x, y)] = 'w'; m.block[at(x, y)] = 'water'; }
  fill(m, FF.plow, 0, 4, H, '.');
  const beltAt = x => FF.belts.some(([a, w]) => x >= a - 1 && x < a + w + 1);
  // лагерь: бочки, костёр, припасы
  const C = FF.camp, cy = ffTrail(C + 12); m.camp = [C + 12, cy];
  const clear = (x, y) => Math.abs(y - ffTrail(x)) < 3 || x >= FF.brook - 3 && x < FF.brook + 8 || Math.abs(x - C - 12) < 11 && Math.abs(y - cy) < 7 || x >= FF.glade && x < FF.shore + 3 && y > 3 && y < H - 4 || x < 12 && Math.abs(y - 18) < 4;
  // лес: плотные края сверху и снизу, внутри пореже
  for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) {
    if (m.block[at(x, y)] || m.ground[at(x, y)] === '.') continue; const edge = y < 3 || y > H - 4 || x < 2;
    if (edge ? r() < .62 : !clear(x, y) && r() < (beltAt(x) ? .05 : .13) && !m.block[at(x - 1, y)] && !m.block[at(x, y - 1)]) obj(m, 'tree', x, y, { v: r() * 5 | 0 }); else if (edge) m.block[at(x, y)] = 'low';
  }
  const free = (x, y, w = 1) => { for (let i = -1; i <= w; i++) if (solidAt(m, x + i, y) || solidAt(m, x + i, y + 1) || solidAt(m, x + i, y - 1)) return false; return true; };
  const toss = (spr, k, w, x0, x1) => { for (let i = 0; i < 60 && k; i++) { const x = x0 + r() * (x1 - x0) | 0, y = 5 + r() * (H - 10) | 0; if (free(x, y, w) && Math.abs(y - ffTrail(x)) > 1 && !beltAt(x)) { put(spr, x, y, w); k--; } } };
  toss('d_logs', 5, 2, 16, 60); toss('n_woodpile', 2, 2, 20, 60); toss('d_logs', 6, 2, 98, 160); toss('d_logs', 4, 2, 186, 216); toss('d_sandbags', 2, 2, 188, 212);
  const crate = (x, y) => cont(m, 'crate', x, y, []), med = (x, y) => cont(m, 'medbag', x, y, [{ id: 'medkit', n: 1 }, { id: 'bandage', n: 2 }]);
  put('d_logs', C + 6, cy - 4, 2); put('d_logs', C + 16, cy + 4, 2); put('d_sandbags', C + 9, cy + 3, 2); put('d_pallets', C + 18, cy - 4); obj(m, 'firebarrel', C + 12, cy - 3, { light: { r: 80, c: '255,140,50' } });
  for (const [x, y] of [[7, 2], [15, -2], [20, 2]]) obj(m, 'barrel', C + x, cy + y, { v: 1 }); crate(C + 14, cy - 4); med(C + 17, cy - 4);
  m.shields = []; const shield = (x, y) => { const o = put('ff_shield', x, y, 1); m.shields.push(o); return o; };
  m.pack = put('ff_pack', C + 22, ffTrail(C + 22) - 1, 1, 0); shield(C + 22, ffTrail(C + 22) - 3); for (const x of [129, 143, 165]) shield(x, x === 165 ? 14 : ffTrail(x) - 3);
  med(39, ffTrail(39) + 3); med(130, ffTrail(130) + 3); med(167, 20); crate(168, 12); crate(186, 18); med(187, 20); for (const c of m.conts) m.block[at(c.tx, c.ty)] = m.block[at(c.tx, c.ty)] || 0;
  m.heaps = FF.heaps.map(y => { const o = put('d_haystack', FF.heapX, y, 2); o.hy = y; return o; }); for (const [x, y] of [[170, 11], [178, 23], [196, 10], [203, 25], [212, 13]]) obj(m, 'barrel', x, y, { v: 1 });
  // поджигатели: пары на тропе, лагерь, пары между полосами огня
  const foe = (x, y, w, o) => { for (let k = 0; k < 20; k++) { const X = x + (r() * 5 | 0) - 2, Y = clamp(y + (r() * 7 | 0) - 3, 4, H - 5); if (!solidAt(m, X, Y)) { enemy(m, X, Y, Object.assign({ w, guard: 'fire' }, o)); return; } } };
  foe(36, ffTrail(36), 'pm'); foe(50, ffTrail(50), 'pm'); foe(53, ffTrail(53), 'toz');
  for (const [x, y, w] of [[8, 0, 'kedr'], [12, 2, 'pm'], [15, 1, 'toz'], [19, -1, 'pm'], [13, -2, 'pm']]) foe(C + x, cy + y, w);
  for (const [x, w, v] of [[116, 'pm', 'kedr'], [130, 'toz', 'pm'], [144, 'kedr', 'pm']]) { foe(x, ffTrail(x), w); foe(x + 1, ffTrail(x) + 2, v); }
  // лодка у берега
  m.boat = { x: FF.shore * T, y: 18 * T };
  m.start = { x: 7 * T, y: 18 * T + 8 }; return m;
}

// ---------- Начало ----------
function fireSetup(cp) {
  const Q = fireRun, p = S.player, m = S.m, N = m.w * m.h; S.st = JSON.parse(Q.st); S.kills = cp ? cp.kills : Q.kills; S.timer = 1e6; S.meal = null; Object.assign(p, Q.body, { aim: 0 });
  const F = S.ff = { stage: 0, x: -20, col: new Int16Array(m.h).fill(-1), burn: new Float32Array(N), char: new Uint8Array(N), wet: new Float32Array(N), live: new Set(), trees: new Map(), falls: [], zoo: [], mol: [], back: [], water: 0, lit: 0, said: {}, fallT: 5, zooT: 2.5, t: 0, lamps: [], calm: 0, wave: 0 };
  for (const o of m.objs) if (o.type === 'tree') F.trees.set(o.ty * m.w + o.tx, o);
  for (const c of S.conts) if (c.type === 'crate') { for (const g of new Set(GUN_SLOTS.map(s => SAVE[s]).filter(Boolean).map(w => WEAPONS[w.id].ammo))) c.items.push({ id: g, n: Math.min(ITEMS[g].stack, 50) }); c.items.push({ id: 'grenade', n: 1 }); }
  for (let i = 0; i < 6; i++) { const l = { x: -999, y: -999, r: .01, c: '255,140,50', gy: 0, poly: ring(150, .8), flick: true }; F.lamps.push(l); S.lights.push(l); }
  S.enemies.forEach((e, i) => { e.dmgMul *= .6; e.sight = 170; if (i % 2) e.mol = 2 + Math.random() * 4; });
  for (const o of m.heaps) Object.assign(o, { interact: 'fire', act: 'heap' });
  for (const [x, w] of FF.belts) for (let y = 1; y < m.h; y++) for (let i = 0; i < w; i++) if (Math.random() < .93) ffBurn(y * m.w + x + i + Math.round(Math.sin(y * .6 + x) * 1.2), 1e6);
  if (cp) { ffSkip(cp.stage); return; }
  log('Спичка: «Планшет у него! Палите лес, сам выбежит!»', 'radio'); log('Дед: «Сокол, весь лес горит! Беги на восток, к озеру, там лодка! Только не стой!»', 'radio'); log('Беги направо, огонь идёт следом', 'red');
}
// с точки возврата: что позади, уже сделано
function ffSkip(st) {
  const F = S.ff, p = S.player, x = st === 1 ? FF.brook + 7 : st === 3 ? FF.glade + 2 : FF.plow + 5; F.stage = st; p.x = x * T; p.y = ffTrail(x) * T + 8; if (st > 1) p.y = 18 * T; F.said = { tree: 1, zoo: 1, hot: 1 };
  for (const e of S.enemies) if (e.x < p.x + 20) e.dead = e.gone = true; p.hp = Math.max(p.hp, p.max * .75);
  if (st >= 3) { F.water = FF.water; S.m.pack.hidden = true; S.m.pack.spr = 'tr_dot'; } F.x = st === 1 ? (FF.brook - 9) * T : st === 3 ? 0 : (FF.glade - 2) * T; if (st === 3) ffGlade(); if (st === 4) { F.done = 1; for (const o of S.m.heaps) ffHeap(o, true); F.stop = true; F.stage = 4; }
}
const ffSay = (k, t, c = 'radio') => { const F = S.ff; if (F.said[k]) return; F.said[k] = 1; if (c === 'radio') radioCut(); log(t, c); };
const ffMark = st => { fireCp = { save: gromSave(), kills: S.kills, stage: st }; log('Погибнешь дальше, начнёшь отсюда', 'acc'); };
const ffAt = (x, y) => (y / T | 0) * S.m.w + (x / T | 0), ffHot = c => S.ff.burn[ffAt(c.x, c.y - 2)] > S.t;

// ---------- Огонь ----------
function ffBurn(i, dur, free) { // free — горит и там, где гореть нечему (бутылка с бензином)
  const F = S.ff, m = S.m; if (i < 0 || i >= m.w * m.h || F.wet[i] > S.t || F.burn[i] > S.t + dur) return; const g = m.ground[i]; if (g === 'w' || !free && (g === '_' || g === '.' || F.char[i])) return;
  F.burn[i] = S.t + dur; F.live.add(i); const o = F.trees.get(i); if (o && !o.hot) o.hot = S.t;
}
function ffChar(i) { // клетка прогорела: чёрная земля, от дерева остаётся обугленный ствол
  const F = S.ff, m = S.m, x = i % m.w * T + 8, y = (i / m.w | 0) * T + 8; F.live.delete(i); F.burn[i] = 0;
  if (!F.char[i]) { F.char[i] = 1; const g = S.ground.getContext('2d'); g.globalAlpha = .28; for (let k = 0; k < 3; k++) disc(g, x + (Math.random() - .5) * 12, y + (Math.random() - .5) * 12, 6 + Math.random() * 5, '#12100e'); g.globalAlpha = .35; disc(g, x + (Math.random() - .5) * 8, y + (Math.random() - .5) * 8, 6, '#2c2824'); g.globalAlpha = 1; }
  const o = F.trees.get(i); if (o) ffTree(o);
}
function ffTree(o) { if (o.type !== 'tree') return; o.type = 'decor'; o.spr = Math.random() < .2 ? 'ff_stump' : 'ff_burnt' + (o.v & 1); o.fade = 1; }
function ffFront(dt) {
  const F = S.ff, p = S.player, m = S.m, gap = p.x - F.x; let v = gap > 330 ? 105 : gap > 230 ? 66 : gap > 130 ? 46 : 32;
  if (F.stage === 3) v = F.late ? 60 : F.v; if (F.stop || F.t < 4 && F.stage === 0) v = 0; if (F.stage < 3 && F.x > (FF.glade - 20) * T) v = Math.min(v, 30);
  const brook = F.x > FF.brook * T && F.x < (FF.brook + 6) * T; if (brook) v = Math.min(v, 9); // через ручей огонь перебирается не сразу
  if (F.stage === 1) { F.t1 = (F.t1 || 0) + dt; if (F.x > (FF.brook + 1) * T && F.t1 < 45) v = 0; } // пока герой в лагере, ручей держит огонь
  F.x += v * dt; if (F.late) F.x = Math.min(F.x, 196 * T);
  for (let y = 1; y < m.h; y++) { const to = Math.min(m.w - 1, (F.x + 16 * Math.sin(y * .7 + S.t * .5) + 12 * Math.sin(y * 1.9 - S.t * .8)) / T | 0); while (F.col[y] < to) ffBurn(y * m.w + ++F.col[y], 6 + Math.random() * 3); }
  // искры перелетают вперёд
  if (F.stage < 3 && Math.random() < dt * .5) { const x = F.x + 60 + Math.random() * 90, y = S.cy + Math.random() * VH; if (Math.hypot(x - p.x, y - p.y) > 64) ffBlot(x, y, 1.2, 4); }
  for (const b of F.back) { b.x -= 34 * dt; while (b.c * T > b.x && b.c > FF.glade - 14) { b.c--; for (let y = b.y0; y < b.y1; y++) ffBurn(y * m.w + b.c, 5 + Math.random() * 2); } } // встречный пал
}
function ffBlot(x, y, r, dur, free) { const m = S.m, X = x / T, Y = y / T; for (let j = Y - r | 0; j <= Y + r; j++) for (let i = X - r | 0; i <= X + r; i++) if (inb(m, i, j) && Math.hypot(i + .5 - X, j + .5 - Y) <= r) ffBurn(j * m.w + i, dur + Math.random(), free); }
function ffLive(dt) {
  const F = S.ff, p = S.player, m = S.m, x0 = S.cx - 30, x1 = S.cx + VW + 30, y0 = S.cy - 20, y1 = S.cy + VH + 40; let near = [], room = 190 - S.parts.length;
  for (const i of F.live) {
    if (F.burn[i] <= S.t) { ffChar(i); continue; } const o = F.trees.get(i); if (o && o.type === 'tree' && S.t - o.hot > 3) ffTree(o);
    const x = i % m.w * T + 8, y = (i / m.w | 0) * T + 8; if (x < x0 || x > x1 || y < y0 || y > y1) continue;
    near.push(i); if (room > 0 && Math.random() < dt * .35) { S.parts.push({ k: 'puff', c: Math.random() < .3 ? '#6a625a' : '#2b2927', a: .45, x, y, z: 22, dx: 14, dy: 0, up: 30, t: 1.6, T: 1.6, r: 4 }); room--; }
    if (room > 0 && Math.random() < dt * .25) { S.parts.push({ k: 'spark', x, y, z: 12, vx: 30 + Math.random() * 50, vy: (Math.random() - .5) * 30, vz: 70 + Math.random() * 50, t: .9 }); room--; }
  }
  // свет: шесть ламп по ближним огням
  for (const [k, l] of F.lamps.entries()) { let b = null, bd = 1e9; for (const i of near) { const x = i % m.w * T + 8, y = (i / m.w | 0) * T + 8, d = Math.hypot(x - p.x, y - p.y) + (F.lamps.slice(0, k).some(q => q.r > 1 && Math.hypot(q.x - x, q.y - y) < 95) ? 1e6 : 0); if (d < bd) { bd = d; b = [x, y]; } } if (b && bd < 1e6) { const s = Math.hypot(l.x - b[0], l.y - b[1]) > 120 ? 1 : Math.min(1, dt * 5); l.x += (b[0] - l.x) * s; l.y += (b[1] - l.y) * s; l.gy = l.y; l.r = 150; } else l.r = .01; }
  F.heat = near.length;
  if (SFX.rare('crackle', .16) && near.length) { const v = Math.min(1, near.length / 60); SFX.noise(.2, 500 + Math.random() * 900, .05 * v); if (Math.random() < .3) SFX.noise(.04, 2600, .07 * v); }
  // герой в огне
  if (!p.dead && ffHot(p)) { p.hp -= FF.hot * diff().dmg * dt; S.st.taken += FF.hot * dt; F.calm = 0; S.flash = Math.max(S.flash, .2); ffSay('hot', F.water ? 'Жжёт! Плесни водой: [X]' : 'Жжёт! Выбегай из огня', 'red'); if (S.parts.length < 230 && Math.random() < dt * 22) S.parts.push({ k: 'fire', x: p.x + (Math.random() - .5) * 8, y: p.y, z: 2 + Math.random() * 12, dx: 0, dy: 0, up: 30, r: 1.5, t: .35, T: .35 }); if (p.hp <= 0) return die('Сгорел в лесу.'); }
}

// ---------- Вода из ранца ----------
function ffSplash() {
  const F = S.ff, p = S.player, m = S.m, a = p.aim; if (p.dead || (p.throwCd || 0) > S.t) return; if (S.ui) closePanel(); p.throwCd = S.t + .45; F.water--; let n = 0;
  for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const x = ((p.x / T | 0) + i) * T + 8, y = (((p.y - 2) / T | 0) + j) * T + 8, d = Math.hypot(x - p.x, y - p.y), k = ffAt(x, y); if (d > FF.cone || d > 22 && Math.abs(angTo(a, Math.atan2(y - p.y, x - p.x))) > .5 || !inb(m, x / T | 0, y / T | 0)) continue;
    F.wet[k] = S.t + 9; if (F.burn[k] > S.t) { ffChar(k); n++; if (S.parts.length < 260) S.parts.push({ k: 'puff', c: '#c9ced0', a: .22, x: x + Math.random() * 12 - 6, y: y + Math.random() * 10 - 5, z: 4, dx: 8, dy: 0, up: 26, t: .7 + Math.random() * .8, T: 1.5, r: 3 + Math.random() * 3 }); } }
  for (let k = 0; k < 46; k++) { const b = a + (Math.random() - .5) * .9, v = 120 + Math.random() * 130; S.parts.push({ k: 'chip', c: k % 3 ? '#8fc4e0' : '#dff2fa', x: p.x + Math.cos(a) * 10, y: p.y + Math.sin(a) * 8, z: 10, vx: Math.cos(b) * v, vy: Math.sin(b) * v, vz: 20 + Math.random() * 50, t: .6 }); }
  for (const e of S.enemies) if (!e.dead && dist(e, p) < FF.cone && Math.abs(angTo(a, Math.atan2(e.y - p.y, e.x - p.x))) < .55) { e.burn = 0; e.react = 1.2; moveChar(e, Math.cos(a) * 14, Math.sin(a) * 14); }
  SFX.noise(.35, 1500, .3); if (n) SFX.noise(.9, 3800, .14); if (!F.water) log('Ранец пуст. Вода есть у красных щитов', 'red');
}

// ---------- Деревья падают, звери бегут ----------
function ffFalls(dt) {
  const F = S.ff, p = S.player; if (F.stage < 3 && F.t > 6 && (F.fallT -= dt) <= 0) {
    F.fallT = 3.4 + Math.random() * 2.4; const C = [...F.trees.values()].filter(o => !o.fell && o.x > p.x + 15 && o.x < p.x + 190 && Math.abs(o.y - p.y) < 85 && Math.abs(o.y - p.y) > 14);
    if (C.length) { const o = pick(C), a = Math.atan2(p.y - o.y + (Math.random() - .5) * 20, p.x + 45 + Math.random() * 30 - o.x); o.fell = 1; o.hot = o.hot || S.t; F.falls.push({ o, a, t: 1.25, x: o.x, y: o.y }); SFX.noise(.9, 300, .22); SFX.tone(140, .8, .1, 'sawtooth', 60); ffSay('tree', 'Дед: «Деревья падают! Красная полоса на земле, туда и ляжет!»'); }
  }
  for (const q of F.falls) { const was = q.t; q.t -= dt; if (was > 0 && q.t <= 0) {
    S.shake = Math.max(S.shake, 6); SFX.noise(.5, 200, .5); ffTree(q.o); q.o.spr = 'ff_stump'; q.o.fade = 1; const hit = c => { for (let d = 8; d < 72; d += 6) if (Math.hypot(q.x + Math.cos(q.a) * d - c.x, q.y + Math.sin(q.a) * d - c.y) < 11) return true; };
    if (!p.dead && hit(p)) { F.calm = 0; damage(p, FF.tree, { vx: 0, vy: 0, team: 1, src: F.by ||= { team: 1, bname: 'Дерево', x: 0, y: 0 }, gun: 'tree', blast: true }); } for (const e of S.enemies) if (!e.dead && hit(e)) ffKill(e, 'byTree');
    for (let d = 12; d < 72; d += 12) { ffBlot(q.x + Math.cos(q.a) * d, q.y + Math.sin(q.a) * d, .8, 3.5); puff(q.x + Math.cos(q.a) * d, q.y + Math.sin(q.a) * d, 2, '#5a524a', 4, .7, 0, .6); } } }
  F.falls = F.falls.filter(q => q.t > -25);
}
const FF_ZOO = { deer: [165, 3], boar: [140, 3], hare: [175, 4], fox: [155, 2] };
function ffZoo(dt) {
  const F = S.ff, p = S.player; if (F.stage < 3 && (F.zooT -= dt) <= 0) {
    F.zooT = 3.5 + Math.random() * 4; const k = pick(['deer', 'deer', 'boar', 'hare', 'fox']), n = 1 + Math.random() * FF_ZOO[k][1] | 0, y = S.cy + 50 + Math.random() * (VH - 70);
    for (let i = 0; i < n; i++) F.zoo.push({ k, x: S.cx - 40 - i * 34, y: clamp(y + (i % 2 ? 20 : -6), 5 * T, 31 * T), v: FF_ZOO[k][0] * (.9 + Math.random() * .2), t: Math.random() }); ffSay('zoo', 'Зверьё бежит к воде. Беги туда же', 'acc');
  }
  for (const z of F.zoo) { z.t += dt; z.x += z.v * dt; let q = 0; if (solidPx(S.m, z.x + 22, z.y)) q = solidPx(S.m, z.x + 22, z.y - 18) ? 1 : -1; else if (z.x > (FF.brook - 6) * T && z.x < FF.brook * T) q = Math.sign(ffTrail(FF.brook + 2) * T + 8 - z.y) * (Math.abs(ffTrail(FF.brook + 2) * T + 8 - z.y) > 24 ? 1.6 : 0); z.y = clamp(z.y + q * 95 * dt, 4 * T, 32 * T);
    if (z.k === 'boar' && !z.hit) for (const c of [p, ...S.enemies]) if (!c.dead && Math.abs(c.x - z.x) < 15 && Math.abs(c.y - z.y) < 9) { z.hit = 1; const s = c.y > z.y ? 1 : -1; moveChar(c, 10, s * 16); bark(c, null, '…!'); if (c === p) damage(p, FF.boar, { vx: 200, vy: s * 120, team: 1, src: F.pig ||= { team: 1, bname: 'Кабан', x: 0, y: 0 }, gun: 'boar', blast: true }); else ffKill(c, 'byTree'); break; }
    if (Math.random() < dt * 5 && S.parts.length < 200) puff(z.x - 14, z.y, 1, '#6a6052', 2, .4, -10, .4); }
  F.zoo = F.zoo.filter(z => z.x < S.cx + VW + 120 && z.x < (FF.glade + 16) * T);
}
const ffKill = (e, how = 'byFire') => { e[how] = true; killEnemy(e, false); };

// ---------- Поджигатели ----------
// true — обычный ИИ не нужен
function ffFoe(e, dt) {
  const F = S.ff, p = S.player;
  if (!e.burn && !e.boss && ffHot(e)) { e.burn = S.t; e.dir = Math.random() * 6.28; bark(e, null, pick(['Горю! А-а-а!', 'Туши меня!', 'Воды!'])); }
  if (e.burn) { // загорелся сам: мечется и падает
    e.hp -= e.max * .45 * dt; e.raise = 0; e.moving = true; e.anim += dt * 14; if (Math.random() < dt * 4) e.dir += (Math.random() - .5) * 3; if (!moveChar(e, Math.cos(e.dir) * 90 * dt, Math.sin(e.dir) * 90 * dt)) e.dir += 1.5; e.aim = e.dir;
    if (S.parts.length < 230 && Math.random() < dt * 26) S.parts.push({ k: 'fire', x: e.x + (Math.random() - .5) * 8, y: e.y, z: 3 + Math.random() * 13, dx: 0, dy: 0, up: 30, r: 1.7, t: .35, T: .35 }); if (e.hp <= 1) ffKill(e); return true;
  }
  if (!F.stop && e.x < F.x + 70 && F.stage < 3) { // огонь рядом: бросает всё и бежит
    if (!e.run) { e.run = 1; bark(e, null, pick(['Валим, горит!', 'Бежим, дурак!', 'К воде!'])); } e.moving = true; e.anim += dt * 12; e.aim = 0; if (!moveChar(e, 96 * dt, 0)) moveChar(e, 0, (e.y > p.y ? -60 : 60) * dt); return true; }
  if (e.mol != null && e.state === 'combat' && (e.mol -= dt) <= 0) { const d = dist(e, p); if (d > 55 && d < 210 && F.mol.length < 3) { e.mol = e.boss ? 4.2 : 7 + Math.random() * 3; for (let k = 0; k < (e.boss ? 3 : 1); k++) ffBottle(e, p.x + (k ? (k === 1 ? 46 : -46) : 0) + (Math.random() - .5) * 24, p.y + (k ? (Math.random() - .5) * 70 : 0)); bark(e, null, e.boss ? pick(['Гори, гори ясно!', 'Лови искорку!', 'Мне заплатили за пепел!']) : 'Держи!'); } else e.mol = .6; }
  return false;
}
function ffBottle(e, x, y) { const d = Math.hypot(x - e.x, y - e.y), t = .6 + d / 300; S.ff.mol.push({ x0: e.x, y0: e.y - 12, x, y, t, T: t, r: 24 }); }
function ffBottles(dt) { const F = S.ff; for (const q of F.mol) if ((q.t -= dt) <= 0) { SFX.noise(.3, 1900, .25); SFX.noise(.5, 500, .25); ffBlot(q.x, q.y, 1.6, 3.5, true); } F.mol = F.mol.filter(q => q.t > 0); }
function ffMen(n, x, y0, y1, guns) { const p = S.player; for (let i = 0; i < n; i++) { let q = null; for (let k = 0; k < 20 && !q; k++) { const X = x + (Math.random() - .5) * 50, Y = y0 + Math.random() * (y1 - y0); if (!solidPx(S.m, X, Y) && !solidPx(S.m, X, Y - 5)) q = { x: X, y: Y }; } if (!q) continue;
  const e = mkEnemy({ tx: 1, ty: 1, w: pick(guns), guard: 'fire' }, 'raid'); Object.assign(e, { x: q.x, y: q.y, home: q, sight: 210, dmgMul: e.dmgMul * .6, state: 'search', last: { x: p.x, y: p.y }, wait: 0, mol: i ? null : 3 }); S.enemies.push(e); if (!i) bark(e, null, pick(HUNT.fire.crew.say)); } }

// ---------- Поляна: встречный пал ----------
function ffGlade() {
  const F = S.ff; F.stage = 3; F.x = Math.max(F.x, (FF.glade - 14) * T); F.v = (FF.heapX * T - F.x) / FF.count; F.hold = FF.count;
  radioCut(); log('Дед: «Поляна! Пусти встречный огонь: подпали три копны. Он пойдёт навстречу большому, и гореть станет нечему!»', 'radio'); log('Подожги три копны сена, пока огонь не дошёл', 'red');
}
const ffPrompt = o => o.act === 'heap' ? '[E] Поджечь копну' : '';
function ffUse(o) { if (o.act !== 'heap' || S.ff.stage !== 3) return; S.search = { t: 0, dur: 1.1, label: 'Поджигаю копну…', done: () => ffHeap(o) }; }
function ffHeap(o, quiet) {
  const F = S.ff, k = S.m.heaps.indexOf(o); if (o.lit) return; o.lit = true; o.interact = null; F.lit++; const y0 = [1, 13, 23][k], y1 = [13, 23, FF.H][k];
  F.back.push({ x: FF.heapX * T, c: FF.heapX, y0, y1 }); ffBurn(o.ty * S.m.w + o.tx, 9, true); ffBurn(o.ty * S.m.w + o.tx + 1, 9, true); o.gone = S.t + 8; if (quiet) return; SFX.noise(.8, 600, .3);
  const left = 3 - F.lit; log(left ? `Копна горит! Осталось: ${left}` : 'Встречный огонь пошёл!', 'acc'); if (!left) { F.stop = true; F.win = S.t; }
}

// ---------- Ход ----------
function updateFire(dt) {
  const F = S.ff, p = S.player, m = S.m; F.t += dt; ffFront(dt); ffLive(dt); ffBottles(dt); ffZoo(dt); ffFalls(dt); if (p.dead) return;
  if (p.hp < (F.hp ?? p.hp) - .5) F.calm = 0; else F.calm += dt; if (F.calm > 3 && !p.bleed && p.hp < p.max * .8) p.hp += 7 * dt; F.hp = p.hp; // отдышался
  for (const o of m.heaps) if (o.gone && o.gone < S.t) { o.gone = 0; o.spr = 'tr_dot'; blocks(m, o.tx, o.ty, 2, 1, 0); }
  if (!m.pack.hidden && Math.abs(p.x - m.pack.x) < 26 && Math.abs(p.y - m.pack.y) < 40) { m.pack.hidden = true; m.pack.spr = 'tr_dot'; F.water = FF.water; SFX.reload(); log('Пожарный ранец: [X] плеснуть водой туда, куда смотришь', 'acc'); log('Дед: «Ранец лесников! Впереди лес уже горит полосами. Лей и проходи!»', 'radio'); }
  if (m.pack.hidden && F.water < FF.water) for (const o of m.shields) if (Math.hypot(o.x - p.x, o.y - p.y) < 42) { F.water = FF.water; SFX.noise(.5, 900, .2); log('Ранец снова полон', 'acc'); }
  if (F.stage === 0 && p.x > (FF.brook + 6) * T) { F.stage = 1; p.hp = Math.max(p.hp, p.max * .75); log('Умылся в ручье, дышать легче', 'acc'); ffMark(1); radioCut(); log('Дед: «Ручей его придержит. Но впереди их лагерь, они тебя там и ждут.»', 'radio'); }
  if (F.stage === 1 && p.x > (FF.belts[0][0] - 8) * T) { F.stage = 2; if (!F.water && !m.pack.hidden) log('У красного щита позади остался ранец с водой', 'acc'); }
  if (F.stage < 3 && p.x > FF.glade * T) { ffGlade(); ffMark(3); }
  if (F.stage === 3) {
    F.ht = (F.ht || 0) + dt; for (const [k, [t, n]] of [[1, [1.5, 3]], [2, [14, 3]], [3, [29, 4]]]) if (F.wave < k && F.ht > t && !F.stop) { F.wave = k; ffMen(moreFoes(n), (k % 2 ? 190 : 186) * T, (k === 2 ? 6 : 14) * T, (k === 2 ? 14 : 29) * T, ['pm', 'toz', 'kedr', 'pm']); }
    if (!F.stop && !F.late) { F.hold -= dt; if (F.hold <= 0) { F.late = true; for (const o of m.heaps) if (!o.lit) { o.lit = true; o.interact = null; o.gone = S.t + 3; } log('Дед: «Не успел! Он перекинулся через полосу, беги к озеру!»', 'radio'); } }
    if (F.win && S.t - F.win > 3 || F.late && p.x > FF.boss * T) { if (F.win) radioCut(), log('Дед: «Встретились! Сел огонь, сел! Молодец, Сокол! До лодки рукой подать.»', 'radio'); F.stage = 4; p.hp = Math.max(p.hp, p.max * .75); ffMark(4); }
  }
  if (F.stage === 4 && !F.boss && p.x > (FF.plow + 5) * T) {
    const e = F.boss = mkEnemy({ tx: 1, ty: 1, boss: 'fire', w: 'kedr' }, 'raid'), q = [212, 210, 214, 208].map(x => ({ x: x * T, y: 18 * T })).find(q => !solidPx(m, q.x, q.y) && !solidPx(m, q.x, q.y - 5)) || { x: 212 * T, y: 20 * T }; Object.assign(e, { x: q.x, y: q.y, home: q, state: 'combat', last: { x: p.x, y: p.y }, react: 1, mol: 1.5, armor: null, dmgMul: e.dmgMul * .7 }); S.enemies.push(e); bark(e, null, HUNT.fire.say); ffMen(moreFoes(2), 208 * T, 10 * T, 26 * T, ['pm', 'toz']);
    radioCut(); log('Спичка: «Мне заплатили за пепел, а не за тебя. Планшет гори, и ты гори!»', 'radio');
  }
  if (F.stage === 4 && F.boss && F.boss.dead) { // канистры за спиной рвутся
    F.stage = 5; const b = F.boss; chaseBang(b.x, b.y - 8); ffBlot(b.x, b.y, 2.4, 5, true); S.slow = .6; radioCut(); log('Дед: «Всё, дорога чистая. В лодку, и домой. Планшет не намочи!»', 'radio');
    const e = { name: 'Лодка на озере', kind: 'none' }; moor(m, e, m.boat.x + 12, m.boat.y, -1); m.extracts.push(e); const l = { x: e.x, y: e.y - 12, r: 56, c: '90,220,90', gy: e.y }; l.poly = lightPoly(l); S.lights.push(l);
  }
}
function ffText() {
  const F = S.ff, w = S.m.pack.hidden ? `\n• Вода [X]: ${F.water} из ${FF.water}${F.water ? '' : ', набрать у красного щита'}` : '';
  if (F.stage < 3) return ['Беги от огня на восток', 'Пройди лагерь поджигателей', 'Прорвись через горящий лес'][F.stage] + (w || '\n• Красная полоса на земле: сейчас упадёт дерево');
  if (F.stage === 3) return F.late ? 'Беги к озеру' : `Пусти встречный огонь: копны ${F.lit} из 3` + w;
  return F.stage === 4 ? 'Убей Спичку' + w : 'Уплыви на лодке';
}
const ffClock = () => { const F = S.ff; return F.stage === 3 && !F.stop && !F.late ? ['ОГОНЬ ДОЙДЁТ ЧЕРЕЗ', F.hold, 1 - F.hold / FF.count, 'Подожги три копны: жёлтые стрелки'] : null; };
function ffMarks(sx, sy) {
  const F = S.ff, p = S.player; if (p.dead) return;
  if (F.stage < 3) arrowTo(p.x + 400, ffTrail(Math.min(FF.W - 1, p.x / T + 18 | 0)) * T, sx, sy, '#8fd08a');
  if (!S.m.pack.hidden && p.x > FF.camp * T) arrowTo(S.m.pack.x, S.m.pack.y - 18, sx, sy, '#8fc4e0'); if (S.m.pack.hidden && F.water < 2) { const o = S.m.shields.slice().sort((a, b) => dist(a, p) - dist(b, p))[0]; arrowTo(o.x, o.y - 26, sx, sy, '#8fc4e0'); }
  if (F.stage === 3) for (const o of S.m.heaps) if (!o.lit) arrowTo(o.x, o.y - 24, sx, sy, '#ffd23f');
  if (F.boss && !F.boss.dead) arrowTo(F.boss.x, F.boss.y - 20, sx, sy, '#ff5a4a');
}

// ---------- Рисунок ----------
function ffImg(k, x, y, s = 1, a = 1) { const i = OBJ['ff_' + k]; if (!i || i.width < 3) return; const w = i.width / 2 * s, h = i.height / 2 * s; if (a < 1) ctx.globalAlpha = a; ctx.drawImage(i, Math.round(x - w / 2), Math.round(y - h), w, h); if (a < 1) ctx.globalAlpha = 1; }
function ffDraw(L, sx, sy) {
  const F = S.ff, m = S.m, fr = S.t * 9 | 0;
  for (const i of F.live) {
    const tx = i % m.w, ty = i / m.w | 0, x = tx * T + 8 - sx, y = ty * T + 14 - sy; if (x < -30 || x > VW + 30 || y < -10 || y > VH + 60) continue;
    const q = (tx * 73 + ty * 151) % 97, left = F.burn[i] - S.t, s = Math.min(1, left / 1.5), big = q % 3 === 0;
    L.push([ty * T + 14, () => ffImg('fire' + (big ? (fr + q) % 4 : 4 + (fr + q) % 2), x + q % 5 - 2, y + 2 + q % 7 - 3, (big ? .85 + q % 4 * .12 : 1.05) * (.35 + .65 * s))]);
    const o = F.trees.get(i); if (o && !o.fell) L.push([o.y + .5, () => { for (let k = 0; k < 3; k++) ffImg('fire' + (fr + q + k * 2) % 4, x + [-7, 6, 0][k], y - [12, 26, 42][k], .8 * (.4 + .6 * s)); }]);
  }
  for (const q of F.falls) if (q.t > 0) L.push([-1, () => { const k = 1 - q.t / 1.25; ctx.save(); ctx.translate(q.x - sx, q.y - 2 - sy); ctx.rotate(q.a); ctx.fillStyle = `rgba(255,60,40,${.14 + .2 * k})`; ctx.fillRect(4, -9, 70, 18); ctx.strokeStyle = 'rgba(255,90,60,.7)'; ctx.lineWidth = 1; ctx.strokeRect(4, -9, 70, 18); ctx.restore(); }]);
  for (const q of F.falls) if (q.t < .4) L.push([q.t > 0 ? q.y + 40 : q.y + Math.max(0, Math.sin(q.a) * 30), () => { // дерево валится, потом лежит бревном
    const k = 1 - clamp(q.t / .4, 0, 1), up = -Math.PI / 2, a = up + angTo(up, q.a) * k * k, i = OBJ.ff_burnt0; ctx.save(); ctx.translate(q.x - sx, q.y - 4 - sy); ctx.rotate(a + Math.PI / 2); ctx.drawImage(i, -i.width / 4, -i.height / 2 - 4, i.width / 2, i.height / 2); ctx.restore(); }]);
  for (const z of F.zoo) L.push([z.y, () => { const x = z.x - sx, y = z.y - sy, hop = Math.abs(Math.sin(z.t * 9)) * 4; P(ctx, 'rgba(0,0,0,.35)', x - 10, y - 2, 20, 3); ffImg(z.k + (z.t * 5.7 % 2 | 0), x, y - hop); }]);
  for (const q of F.mol) { L.push([-1, () => blastRing(Object.assign({}, q, { r: 24 }), sx, sy)]); L.push([1e6, () => { const k = 1 - q.t / q.T, x = q.x0 + (q.x - q.x0) * k - sx, y = q.y0 + (q.y - q.y0) * k - Math.sin(k * Math.PI) * 42 - sy; ctx.save(); ctx.translate(x, y); ctx.rotate(S.t * 14); P(ctx, '#2c4a2a', -2, -4, 4, 7); P(ctx, '#7a9a6a', -1, -6, 2, 2); ctx.restore(); disc(ctx, x, y - 5, 2, '#ffb04a'); }]); }
}
// жар: рыжее зарево со стороны огня, поверх темноты
function ffGlow() {
  const F = S.ff; if (!F.heat) return; const p = S.player, k = clamp(1 - (p.x - F.x - 60) / 330, .12, 1) * Math.min(1, F.heat / 25) * (.85 + .15 * Math.sin(S.t * 7)), g = ctx.createLinearGradient(0, 0, VW * .75, 0); g.addColorStop(0, `rgba(255,110,30,${.3 * k})`); g.addColorStop(1, 'rgba(255,110,30,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over';
  if (ffHot(p)) { const v = ctx.createRadialGradient(VW / 2, VH / 2, VH * .4, VW / 2, VH / 2, Math.hypot(VW, VH) * .55); v.addColorStop(0, 'rgba(255,80,10,0)'); v.addColorStop(1, `rgba(255,80,10,${.55 + .15 * Math.sin(S.t * 20)})`); ctx.fillStyle = v; ctx.fillRect(0, 0, VW, VH); }
}

// ---------- Конец ----------
function fireDone(e) {
  const Q = fireRun; S.ff = null; S.ffWon = true; fireCp = null; S.loc = Q.loc; S.story = Q.story; S.m.name = Q.name; S.timer = Q.timer - S.t; S.t += Q.t; extractDone({ name: e.name });
}
function fireFail(reason) {
  const Q = fireRun; radioQ.length = 0; SAVE = JSON.parse(Q.snap0); logRun('fail'); writeSave();
  showScreen(`<div class="box"><h1 class="bad">НЕ УШЁЛ ОТ ОГНЯ</h1><p>${reason}</p>${radioCall('ded', fireCp ? 'Живой, закопчённый только. Огонь тебя не ждёт: вставай, и дальше к озеру!' : 'Живой! Не стой на месте, он только этого и ждёт. Беги по тропе на восток.', { live: true })}
    <p class="dim">«Ещё раз»: ${fireCp ? 'с последней отметки' : 'с начала пожара'}, вещи и патроны те же, что были тогда. «На базу»: ${REPLAY ? 'повтор закончится, всё останется как было.' : 'всё станет как до выхода в рейд, за планшетом надо будет идти заново.'}</p><button data-a="firego">Ещё раз</button><button data-a="tobase" class="alt">На базу</button></div>`);
}
// из альбома и по ?test=fire: сразу пожар, планшет уже в рюкзаке
function replayFire() {
  invAdd(SAVE.backpack, 'tablet', 1, bagSlots()); const s = JSON.stringify(SAVE); fireCp = null;
  fireRun = { snap: s, snap0: s, st: blankSt(), kills: 0, timer: 12 * 60, t: 0, loc: 'forest', story: STORY.findIndex(q => q.id === 'ambush'), name: LOCATIONS.forest.name, body: { bleed: false, food: 100, water: 100 } }; fireGo();
}
