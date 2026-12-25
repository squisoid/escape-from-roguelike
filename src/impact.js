// ---------- Сочность стрельбы: дырки от пуль, вспышки, пыль и щепки, толчок камеры ----------
const HOLES_TILE = 18, HOLES_ALL = 900; // на один блок и на всю карту; старые стираются первыми
const BLK_MAT = { concrete: 'stone', brick: 'stone', paint: 'stone', barrier: 'stone', wood: 'wood', cont: 'metal', door: 'metal', fence: 'metal' };
const WOOD_SPR = /pallet|logs|sleepers|crate|bench|cart|well|table|shelf|kiosk|bed|board|box/, SOFT_SPR = /haystack|sandbag|sofa|bag/;
function objMat(o) { if (o.type === 'tree') return 'wood'; const s = o.spr || ''; return SOFT_SPR.test(s) ? 'dirt' : WOOD_SPR.test(s) && !/billboard/.test(s) ? 'wood' : 'metal'; }
const CHIP = { stone: ['#a9a596', '#8b887c', '#6d6a62'], wood: ['#c79a62', '#9c7345', '#6e4e2e'], metal: ['#ffe9a8', '#ffc45a', '#ff9a3a'], dirt: ['#6b5a42', '#54472f', '#8a7a5a'] };
const PUFF = { stone: '#b5b1a4', wood: '#a88a62', metal: '#8f9296', dirt: '#7d6e54' };

// куда ставить дырку на блоке: x от левого края тайла, y от верха картинки (сначала верхняя грань 16, потом фасад)
function addHole(list, h) { list.push(h); if (list.length > HOLES_TILE) list.shift(); }
function holesOf(key) { // отметины блока; лишние на карте — забываем самый старый блок
  const H = S.holes || (S.holes = new Map()); let l = H.get(key); if (l) return l;
  if (H.size > HOLES_ALL / 6) H.delete(H.keys().next().value);
  H.set(key, l = []); return l;
}
function mkHole(mat, size) { return { mat, s: size, r: Math.random() * 4 | 0 }; }
// пуля упёрлась: (x, y) — точка у земли в твёрдом тайле, h — высота, (ox, oy) — где была шагом раньше
function bulletImpact(b, x, y, h, ox, oy) {
  const m = S.m, tx = Math.floor(x / T), ty = Math.floor(y / T), oty = Math.floor(oy / T), back = oty < ty, front = oty > ty, vy = y - h - (b.up || 0);
  const blk = inb(m, tx, ty) ? m.block[ty * m.w + tx] : 0, W = WEAPONS[b.gun], size = b.shrap || (W && W.pellets > 1 && b.dmg < 30) ? 0.7 : W && (W.cls === 'rifle' || W.pellets > 1) ? 1.5 : 1;
  let mat = 'stone', px = x, py = vy;
  if (blk === 'o') {
    const o = tileObj(tx, ty); mat = o ? objMat(o) : 'metal';
    if (o && !back && !o.fx && !o.holes) { const p = spotOnObj(o, x, vy, b); if (p) { addHole(o.bh || (o.bh = []), { ...mkHole(mat, size), x: p[0], y: p[1] }); o.bhN = (o.bhN || 0) + 1; px = o.x + p[0]; py = o.y - (o.z || 0) + p[1]; } }
  } else if (blk && BLK[blk]) {
    const B = BLK[blk]; mat = BLK_MAT[B.k] || 'stone';
    let hx = clamp(x - tx * T, 1, 15), hy = vy - (ty * T - B.h);
    if (front) hy = clamp(hy + (Math.random() - .5) * 5, 17, 14 + B.h);
    else if (back) hy = 1 + Math.random() * 2; // с тыла видно только скол на верхней кромке
    else hx = hx < 8 ? 0.5 + Math.random() : 15 - Math.random(), hy = clamp(hy, 2, 14 + B.h);
    addHole(holesOf(ty * m.w + tx), { ...mkHole(mat, size), x: hx, y: hy }); px = tx * T + hx; py = ty * T - B.h + hy;
  }
  impactFx(mat, px, py + h, h, -b.vx, front ? Math.abs(b.vy) : -b.vy, size);
  SFX.impact(mat, hear(x, y, b.team === 0 ? 420 : 300));
}
function tileObj(tx, ty) {
  let best = null, bd = 1e9; const cx = tx * T + 8;
  for (const o of S.m.objs) { if (o.type === 'door' || Math.abs(o.y - (ty * T + T - 1)) > 6) continue; const i = objImg(o); if (!i) continue; const d = Math.abs(o.x - cx); if (d <= Math.max(8, i.width / (i.hd || 1) / 2) && d < bd) { bd = d; best = o; } }
  return best;
}
// непрозрачные точки картинки; на file:// картинки из img/ читать нельзя — тогда null
function objMask(img) {
  if (img.mask !== undefined) return img.mask;
  try { const c = cnv(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, img.width, img.height).data; img.mask = { w: img.width, h: img.height, k: img.hd || 1, d }; } catch (e) { img.mask = null; }
  return img.mask;
}
// точка на картинке предмета, куда вошла пуля: идём по её пути до первого непрозрачного места. Ответ — от основания предмета
function spotOnObj(o, x, y, b) {
  const img = objImg(o); if (!img) return null;
  const k = img.hd || 1, w = img.width / k, h = img.height / k, M = objMask(img), v = Math.hypot(b.vx, b.vy) || 1, dx = b.vx / v, dy = b.vy / v;
  const lx = x - o.x, ly = y - (o.y - (o.z || 0)) + (Math.random() - .5) * 4, jy = clamp(ly, 4 - h, -2);
  if (!M) return [clamp(lx, 3 - w / 2, w / 2 - 3), jy];
  for (let i = -4; i < 18; i++) {
    const qx = lx + dx * i, qy = clamp(ly + dy * i, 2 - h, -1), a = Math.floor((qx + w / 2) * k), c = Math.floor((qy + h - 1) * k);
    if (a >= 0 && c >= 0 && a < M.w && c < M.h && M.d[(c * M.w + a) * 4 + 3] > 200) return [qx + dx * 1.5, clamp(qy + dy * 1.5, 2 - h, -1)];
  }
  return null;
}
// сама отметина; g рисует в точках мира, d — точек холста на точку мира
function drawHole(g, q, x, y, d) {
  const u = 1 / d, k = v => Math.round(v * d) / d, s = Math.max(u, k(q.s * 1.1)), X = k(x - s / 2), Y = k(y - s / 2), r = q.r;
  if (q.mat === 'metal') { P(g, 'rgba(206,212,218,.8)', X - u, Y - u, s + u, u); P(g, 'rgba(206,212,218,.8)', X - u, Y - u, u, s + u); P(g, 'rgba(0,0,0,.45)', X, Y + s, s + u, u); P(g, '#08090a', X, Y, s, s); }
  else if (q.mat === 'wood') { P(g, '#c69a64', X - (r & 1 ? u : 0), Y - u * 2, u, s + u * 3); P(g, '#a87c4a', X + s - (r & 2 ? u : 0), Y - u, u, s + u * 3); P(g, '#1a0f08', X, Y, s, s); }
  else if (q.mat === 'dirt') { P(g, 'rgba(0,0,0,.3)', X - u, Y - u, s + u * 2, s + u * 2); P(g, '#1c160e', X, Y, s, s); }
  else { // бетон, кирпич: светлый скол вокруг, трещинка
    P(g, 'rgba(203,198,184,.6)', X - u, Y - u, s + u * 2, s + u * 2); P(g, 'rgba(203,198,184,.45)', r & 1 ? X - u * 2 : X + s + u, r & 2 ? Y - u : Y + s - u, u, u * 2);
    P(g, 'rgba(203,198,184,.45)', X + (r & 2 ? 0 : u), r & 1 ? Y + s + u : Y - u * 2, u * 2, u); P(g, '#121314', X, Y, s, s);
    if (r === 3) for (let i = 1; i < 4; i++) P(g, 'rgba(10,10,12,.5)', X + s + i * u, Y + s + (i >> 1) * u, u, u);
  }
}
// отметины блока поверх его картинки
function drawBlockHoles(tx, ty, x, top) { const l = S.holes && S.holes.get(ty * S.m.w + tx); if (l) for (const q of l) drawHole(ctx, q, x + q.x, top + q.y, DN); }
// картинка предмета вместе с дырками: дырки ложатся только на непрозрачное, готовый холст хранится до следующего попадания
function holedImg(o, img) {
  const s = o.bhS; if (s && s.img === img && s.dn === DN && s.n === o.bhN) return s.c;
  const k = img.hd || 1, w = img.width / k, h = img.height / k, c = cnv(Math.round(w * DN), Math.round(h * DN)), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  if (img.hd) g.drawImage(hdSprite(img, DN), 0, 0); else g.drawImage(img, 0, 0, c.width, c.height);
  g.setTransform(DN, 0, 0, DN, 0, 0); g.globalCompositeOperation = 'source-atop';
  for (const q of o.bh) drawHole(g, q, q.x + w / 2, q.y + h - 1, DN);
  o.bhS = { img, dn: DN, n: o.bhN, c }; return c;
}

// ---------- Частицы попаданий ----------
// (x, y) — у земли, z — высота; (nx, ny) — куда отлетает
function impactFx(mat, x, y, z, nx, ny, size = 1) {
  const C = CHIP[mat], l = Math.hypot(nx, ny) || 1, n = Math.round((mat === 'metal' ? 7 : 6) * size); nx /= l; ny /= l;
  for (let i = 0; i < n; i++) { const v = 20 + Math.random() * 70; S.parts.push({ k: 'chip', c: C[Math.random() * 3 | 0], hot: mat === 'metal', x, y, z, vx: nx * v + (Math.random() - .5) * 60, vy: ny * v * .6 + (Math.random() - .5) * 30, vz: 15 + Math.random() * 55, t: mat === 'metal' ? 0.15 + Math.random() * 0.2 : 0.35 + Math.random() * 0.4 }); }
  if (mat === 'metal') S.parts.push({ k: 'glint', x, y, z, t: 0.05 });
  else puff(x + nx * 2, y, z, PUFF[mat], 2, 0.4, nx * 10, 0.45 * size);
}
// облачко: растёт и тает
function puff(x, y, z, c, n, t, vx = 0, a = 0.4) { for (let i = 0; i < n; i++) S.parts.push({ k: 'puff', c, a, x: x + (Math.random() - .5) * 3, y, z: z + (Math.random() - .5) * 3, dx: vx * (0.5 + Math.random()) + (Math.random() - .5) * 6, t: t * (0.7 + Math.random() * 0.6), T: t * 1.3, r: 1 + Math.random() }); }
// пуля на излёте ушла в землю
function groundHit(b) {
  const tx = Math.floor(b.x / T), ty = Math.floor((b.y + 8) / T); if (!inb(S.m, tx, ty) || S.m.block[ty * S.m.w + tx]) return;
  P(S.ground.getContext('2d'), 'rgba(12,10,8,.55)', b.x | 0, b.y + 8 | 0, 1, 1); impactFx('dirt', b.x, b.y + 8, 0, b.vx * .3, b.vy * .3, 0.6); SFX.impact('dirt', hear(b.x, b.y, 260));
}

// ---------- Вспышка у дула ----------
// вид вспышки: длина и ширина языка, боковые языки (пламегаситель, компенсатор)
const FLASH = { pistol: [6, 2.6, 0], smg: [7, 2.8, .6], ar: [10, 3, .9], mg: [11, 3.4, .95], rifle: [12, 3.4, .65], shotgun: [13, 5.5, 0] };
const _fl = {};
function flashSprite(cls, v, ang) { // 4 рисунка на вид, 32 направления, точки в плотности холста
  const n = Math.round(ang / (Math.PI / 16)) & 31, key = cls + v + '_' + n + '_' + DN; if (_fl[key]) return _fl[key];
  const [L, W, side] = FLASH[cls] || FLASH.ar, r = R(v * 71 + L * 13), jag = Array.from({ length: 24 }, () => 0.7 + r() * 0.4), len = L * (0.8 + r() * 0.4), D = Math.ceil(L * 1.3 + 3) * 2, c = cnv(D * DN, D * DN), g = c.getContext('2d');
  const a = n * Math.PI / 16, ca = Math.cos(a), sa = Math.sin(a), ws = side * L * 0.5 * (0.8 + r() * 0.4);
  const tongue = (u, w, l, q) => { if (u < -1 || u > l) return 0; const k = Math.max(0, u / l), half = q * (0.35 + 1.5 * Math.sqrt(k)) * (1 - k) * jag[(u * 0.8 + 2 | 0) % 24] * 1.4 + 0.3; return Math.abs(w) < half ? (1 - Math.abs(w) / half) * (1 - k * 0.75) + 0.12 : 0; };
  for (let py = 0; py < D * DN; py++) for (let px = 0; px < D * DN; px++) {
    const x = (px + .5) / DN - D / 2, y = (py + .5) / DN - D / 2, u = x * ca + y * sa, w = -x * sa + y * ca;
    let f = tongue(u, w, len, W);
    if (side) for (const s of [-1, 1]) f = Math.max(f, tongue(u * .42 + w * s * .91, u * .91 - w * s * .42, ws, W * .55) * .9);
    f = Math.max(f, 1.1 - Math.hypot(u - 1, w) / (W * .7));
    if (f > 0) P(g, f > .62 ? '#fffbe6' : f > .36 ? '#ffe08a' : f > .16 ? '#ffab42' : 'rgba(240,96,30,.75)', px, py);
  }
  return _fl[key] = c;
}
function drawFlash(q, x, y) {
  if (q.cls === 'boom') return; // взрыв рисуют boomFx и drawFire, здесь только свет
  const s = flashSprite(q.cls, (q.v + (q.t > 0.025 ? 0 : 1)) & 3, q.a), w = s.width / DN, k = v => Math.round(v * DN) / DN;
  ctx.drawImage(s, k(x - w / 2), k(y - w / 2), w, w);
}
// вспышка, дым и толчок при выстреле
function muzzleFx(c, x, y, ang, wd, quiet) {
  const ca = Math.cos(ang), sa = Math.sin(ang), L = (FLASH[wd.cls] || FLASH.ar)[0];
  if (quiet >= 1) S.parts.push({ k: 'flash', cls: wd.cls, v: Math.random() * 4 | 0, lr: 45 + L * 5, x, y, t: 0.05, a: ang, z: 0 });
  puff(x + ca * 4, y + sa * 4, 0, '#b9b7ae', quiet < 1 || wd.cls === 'shotgun' ? 3 : 1, 0.55, ca * 22, 0.22);
  c.recT = S.t; c.recK = Math.min(3, 1.1 + wd.kick * 0.6);
}
// отдача в руках: 1 в момент выстрела, 0 через 0.1 с
function recoilOf(c) { const k = 1 - (S.t - (c.recT ?? -9)) / 0.1; return k > 0 ? k * c.recK : 0; }
// камеру толкает против выстрела (или от взрыва), и она возвращается
function kickCam(dx, dy) { const x = (S.kx || 0) + dx, y = (S.ky || 0) + dy, l = Math.hypot(x, y), k = l > 6 ? 6 / l : 1; S.kx = x * k; S.ky = y * k; }

// ---------- Полёт гранаты ----------
// сплошной след там, где она пролетела, точки там, где полетит, и метка на месте взрыва. Свои светлые, вражеские красные
const NADE_TAIL = 0.9; // столько секунд держится след: дуга видна целиком, когда граната уже упала
const NADE_COL = { own: ['255,214,120', '#fff3cf'], foe: ['255,84,50', '#ffc2a8'] };
// чужую гранату видно только там, куда герой может смотреть; сквозь крыши не видно никакую
function nadeSeen(n, x, y) {
  const p = S.player; if (S.m.houses && roofed(x, y)) return false;
  if (n.own.team === 0 || p.dead) return true;
  const d = Math.hypot(x - p.x, y - p.y); return d < 60 || d < (S.fogEv ? 150 : 300) && los(S.m, p.x, p.y - 4, x, y - 4);
}
function nadeTrail(n) {
  if (n.quest) return; // заложенная шашка не летит
  const R = n.tr || (n.tr = []), l = R[R.length - 1];
  while (R.length && S.t - R[0].t > NADE_TAIL) R.shift();
  if (!l || Math.hypot(n.x - l.x, n.y - n.z - l.y + l.z) > 0.7) R.push({ x: n.x, y: n.y, z: n.z, t: S.t });
}
// путь до взрыва, с отскоками
function nadeAhead(n) {
  const q = { x: n.x, y: n.y, z: n.z, vx: n.vx, vy: n.vy, vz: n.vz }, R = [];
  for (let t = n.fuse; t > 0; t -= 1 / 60) { nadeStep(q, 1 / 60); R.push({ x: q.x, y: q.y, z: q.z }); if (!q.z && !q.vz && Math.hypot(q.vx, q.vy) < 1) break; }
  return R;
}
function drawNadePaths(sx, sy) {
  for (const n of S.nades) {
    if (n.quest || !n.tr) continue;
    const [rgb, core] = NADE_COL[n.own.team === 0 ? 'own' : 'foe'], A = nadeAhead(n), end = A[A.length - 1] || n;
    let px = n.x, py = n.y - n.z, go = 0;
    for (const q of A) { // точка через каждые 6 пикселей пути
      const y = q.y - q.z; go += Math.hypot(q.x - px, y - py); px = q.x; py = y;
      if (go >= 6) { go = 0; if (nadeSeen(n, q.x, q.y)) P(ctx, `rgba(${rgb},.6)`, Math.round(q.x - sx), Math.round(y - sy) - 2, 1, 1); }
    }
    if (nadeSeen(n, end.x, end.y)) { // метка на земле
      const x = Math.round(end.x - sx), y = Math.round(end.y - sy), k = (S.t * 6 | 0) % 2, c = `rgba(${rgb},.8)`;
      for (const d of [-1, 1]) { P(ctx, c, x + d * (6 + k) - (d > 0 ? 2 : 0), y, 3, 1); P(ctx, c, x, y + d * (3 + k), 1, 1); }
    }
    ctx.lineCap = 'round';
    for (const [w, al] of [[4, .22], [1.5, .9]]) for (let i = 1; i < n.tr.length; i++) { // свечение, потом сама линия; к хвосту тоньше и бледнее
      const a = n.tr[i - 1], b = n.tr[i], k = 1 - (S.t - b.t) / NADE_TAIL; if (k <= 0 || !nadeSeen(n, b.x, b.y)) continue;
      ctx.strokeStyle = `rgba(${rgb},${al * k})`; ctx.lineWidth = w * (0.4 + 0.6 * k); ctx.beginPath(); ctx.moveTo(a.x - sx, a.y - a.z - sy - 2); ctx.lineTo(b.x - sx, b.y - b.z - sy - 2); ctx.stroke();
    }
    ctx.lineCap = 'butt';
    if (nadeSeen(n, n.x, n.y)) { // сама граната: светлый ободок, чтобы не терялась на тёмной земле
      const x = n.x - sx | 0, y = (n.y - sy | 0) - (n.z | 0);
      P(ctx, core, x - 2, y - 3, 5, 3); P(ctx, core, x - 1, y - 4, 3, 5); P(ctx, '#3a4a2a', x - 1, y - 3, 3, 3); P(ctx, '#8a8f96', x, y - 4, 1, 1);
      if (n.fuse < 0.6 && (S.t * 12 | 0) % 2) P(ctx, '#ff4a2a', x, y - 2, 1, 1);
    }
  }
}

// ---------- Взрыв гранаты ----------
// клубы огня разлетаются, остывают из белого в тёмно-красный и становятся дымом; по земле расходится пыль, летят комья
function boomFx(x, y) {
  for (let i = 0; i < 36; i++) {
    const a = Math.random() * 6.283, v = Math.pow(Math.random(), .6) * 130, t = 0.22 + Math.random() * 0.26;
    S.parts.push({ k: 'fire', x: x + Math.cos(a) * 2, y: y + Math.sin(a), z: 3 + Math.random() * 3, dx: Math.cos(a) * v, dy: Math.sin(a) * v * .55, up: 12 + Math.random() * 46, r: 2 + Math.random() * 3, t, T: t });
  }
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + Math.random() * .25, t = 0.35 + Math.random() * 0.35, v = 70 + Math.random() * 60; S.parts.push({ k: 'puff', c: '#6f6656', a: 0.4, x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 3, z: 1, dx: Math.cos(a) * v, dy: Math.sin(a) * v * .55, t, T: t, r: 1 + Math.random() * 1.5 }); }
  for (let i = 0; i < 16; i++) { const t = 0.8 + Math.random() * 1.1; S.parts.push({ k: 'puff', c: ['#2b2927', '#3d3a36', '#55514a'][i % 3], a: 0.55, x: x + (Math.random() - .5) * 20, y: y + (Math.random() - .5) * 10, z: 6 + Math.random() * 12, dx: (Math.random() - .5) * 26, up: 10 + Math.random() * 14, t, T: t, r: 2 + Math.random() * 2.5 }); }
  for (let i = 0; i < 18; i++) { const a = Math.random() * 6.283, v = 30 + Math.random() * 90; S.parts.push({ k: 'chip', c: CHIP.dirt[i % 3], x, y, z: 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vz: 50 + Math.random() * 90, t: 0.6 + Math.random() * 0.4 }); }
}
const FIRE = [['#fff8dc', '#ffe08a'], ['#ffe08a', '#ffab42'], ['#ffab42', '#e8601e'], ['#d8541c', '#8a2c12'], ['#6a2a18', '#35201a']]; // середина и край, от горячего к остывшему
// сначала края всех клубов, потом середины: огонь выглядит цельным, а не кучей кружков
function drawFire(sx, sy) {
  const F = S.parts.filter(q => q.k === 'fire'); if (!F.length) return;
  for (const pass of [1, 0]) for (const q of F) {
    const k = 1 - q.t / q.T, r = q.r * (k < .35 ? 1 + k * 3 : 2.05 - (k - .35) * 2.2), c = FIRE[Math.min(4, k * 5.5 | 0)];
    if (pass || r > 1.6) disc(ctx, Math.round(q.x - sx), Math.round(q.y - q.z - sy), Math.max(0, Math.round(pass ? r : r - 1.6)), c[pass]);
  }
}
