// Взрыв бронепоезда (финал задания «Конец ветки», src/train.js). Картинки: tr_boom — 8 кадров взрыва, tr_wreck — разорванный паровоз, ff_fire* — огонь.
// Q.fx живёт с первого взрыва: blasts — взрывы, bits — куски брони, smoke — клубы дыма, emb — искры, fires — где горит, rings — ударная волна.
// Взрывы, дым и огонь рисуются поверх темноты (trBoomDraw зовётся после света и тумана), куски и сам паровоз — среди предметов.
OBJ.tr_boom = cnv(2, 2); OBJ.tr_boom.hd = 1; loadWorld('tr_boom', i => OBJ.tr_boom = i); OBJ.tr_wreck = cnv(2, 2); OBJ.tr_wreck.hd = 2; loadWorld('tr_wreck', i => OBJ.tr_wreck = i);
const TR_BW = 336, TR_BH = 378, TR_BT = [.05, .08, .12, .2, .32, .45, .6, .6]; // кадр на листе; сколько секунд держится каждый
// ход финала: [секунда, что]. Секунды после того, как УАЗ отстал. x — от начала тендера, y — от земли вверх, s — размер
const TR_SHOW = [
  [2.2, { x: 30, y: 34, s: .6, shake: 8 }], [2.5, { x: 120, y: 50, s: .7, shake: 8 }], [2.8, { x: 205, y: 70, s: .55, shake: 6 }],
  [3.2, { main: 1, x: 373, y: 90, s: 1.35, shake: 20 }], [3.3, { x: 275, y: 60, s: .85 }], [3.38, { x: 480, y: 56, s: .85 }], [3.55, { x: 150, y: 74, s: 1, shake: 12 }],
  [4.2, { car: 1, x: -168, y: 60, s: 1.05, shake: 14 }], [4.75, { x: 440, y: 50, s: .6, shake: 7 }], [5.15, { x: -60, y: 46, s: .6, shake: 7 }], [5.8, { x: -250, y: 60, s: .8, shake: 9 }], [6.5, { x: 365, y: 86, s: .95, shake: 12 }], [7.3, { x: 110, y: 50, s: .55, shake: 6 }],
];
const TR_END = 9.2;
// где горит после взрыва: x от тендера, y от земли вверх, размер, с какой секунды после главного взрыва
const TR_FIRES = [[140, 20, 1.9, .5], [232, 70, 1.5, .7], [372, 34, 2.6, .1], [466, 92, .8, .8], [512, 14, 1.2, 1.1], [40, 84, .9, 1.3], [300, 0, 1, .6], [196, -3, .8, 1.2], [-120, 34, 1.5, 1.25], [-196, 36, 1.9, 1.2], [-262, 34, 1.2, 1.5]];
// куски брони вырезаются из целого паровоза: [x, y, w, h] на картинке, в какую сторону летит, скорость вверх
const TR_BITS = [[380, 2, 163, 120, -70, 300], [926, 12, 52, 66, 150, 330], [748, 22, 56, 62, 20, 380], [842, 30, 48, 50, 90, 290], [434, 22, 58, 46, -130, 250], [546, 44, 46, 28, -40, 340], [638, 182, 88, 64, -95, 200], [760, 180, 92, 62, 60, 210], [918, 226, 66, 62, 180, 230], [556, 196, 70, 42, -150, 180], [650, 40, 60, 40, 5, 300], [334, 90, 46, 50, -190, 220], [700, 96, 84, 44, 120, 260], [1002, 60, 50, 60, 230, 190]];
function trBit([x, y, w, h], n) { // рваный край, копоть и тёмный контур
  const k = TR_BITS[n]; if (k.img) return k.img; const src = OBJ.tr_loco; if (src.width < 9) return null;
  const c = cnv(w, h), g = c.getContext('2d'), r = R(n * 31 + 7), P2 = []; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = .8 + r() * .35; P2.push([w / 2 + clamp(Math.cos(a) * 1.25, -1, 1) * w / 2 * q, h / 2 + clamp(Math.sin(a) * 1.25, -1, 1) * h / 2 * q]); }
  const path = () => { g.beginPath(); for (const q of P2) g.lineTo(q[0], q[1]); g.closePath(); };
  g.save(); path(); g.clip(); g.drawImage(src, x, y, w, h, 0, 0, w, h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,12,8,.45)'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8a4a26'; g.lineWidth = 6; path(); g.stroke(); g.strokeStyle = '#0c0a09'; g.lineWidth = 3; path(); g.stroke(); g.restore();
  return k.img = c;
}
const trFx = () => S.train.fx || (S.train.fx = { t: 0, blasts: [], bits: [], smoke: [], emb: [], rings: [], lamps: [], white: 0, glow: 0, main: null, car: null, hop: 9 });
// x, y — середина взрыва на мировой карте
function trBoom(x, y, s, shake = 0) {
  const F = trFx(); F.blasts.push({ x, y, s, t: 0, flip: Math.random() < .5, v: .9 + Math.random() * .25 }); F.glow = Math.min(1, F.glow + s * .6); if (shake) S.shake = Math.max(S.shake, shake);
  SFX.boom({ v: Math.min(1, .45 + s * .45), pan: clamp((x - S.cam.x) / VW * 2 - 1, -1, 1) * .6, muff: false });
  for (let i = 0, n = 10 + s * 22; i < n; i++) { const a = -Math.random() * Math.PI, v = (80 + Math.random() * 230) * Math.sqrt(s); F.emb.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 1.1, g: 190, t: .7 + Math.random() * 1.1, w: Math.random() < .3 ? 2 : 1 }); }
}
function trMain(lx) { // рвёт котёл
  const Q = S.train, F = trFx(); F.main = F.t; F.hop = 0; F.white = 1; S.slow = .3; F.rings.push({ x: lx + 373, y: 18 * T + 6, t: 0 });
  TR_BITS.forEach((b, n) => { const img = trBit(b, n); if (!img) return; const back = n % 4 === 3; F.bits.push({ img, x: lx + (b[0] + b[2] / 2) / 2, y: 17 * T, to: back ? 9.5 * T : (20 + n * 37 % 60 / 10) * T, z: 110 - b[1] / 3, vx: b[4] * (.85 + Math.random() * .3), vz: b[5] * (.9 + Math.random() * .2), a: 0, va: (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 6) * (n ? 1 : .35), hot: 1.6 + Math.random() }); });
  for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, v = 190 + Math.random() * 170, t = .6 + Math.random() * .5; S.parts.push({ k: 'puff', c: '#8a7f6c', a: .5, x: lx + 373 + Math.cos(a) * 90, y: 18 * T + 6 + Math.sin(a) * 20, z: 2, dx: Math.cos(a) * v * 2, dy: Math.sin(a) * v * .7, up: 10, t, T: t, r: 3 + Math.random() * 3 }); }
  SFX.thunder(0, .08); SFX.tone(46, 1.6, .5, 'sine', 20); SFX.noise(1.8, 220, .5);
}
const trShow = (lx, e) => { if (e.main) trMain(lx); if (e.car) { trFx().car = trFx().t; S.train.wag[TR_LAST].burnt = true; } trBoom(lx + e.x, 18 * T - e.y, e.s, e.shake); };
// не успел спрыгнуть: всё рвётся сразу
function trFail(lx, p) { trFx(); trShow(lx, { car: 1, x: -168, y: 60, s: 1.05 }); trShow(lx, TR_SHOW[3][1]); trBoom(p.x + 20, p.y - 10, .9); }
// v — на сколько поезд уехал за этот ход: огонь, взрывы и дым едут вместе с ним
function trFxTick(dt, v) {
  const Q = S.train, F = Q.fx; if (!F) return; F.t += dt; F.hop += dt; F.white = Math.max(0, F.white - dt * 6); F.glow += ((F.main != null ? .4 : .1) - F.glow) * Math.min(1, dt * 1.3);
  const lx = TR_LOCO * T + Q.away, since = F.main == null ? -1 : F.t - F.main;
  for (const b of F.blasts) { b.t += dt * b.v; b.x += v; } F.blasts = F.blasts.filter(b => b.t < 2.42);
  for (const r of F.rings) r.t += dt; F.rings = F.rings.filter(r => r.t < .75);
  for (const b of F.bits) {
    if (b.rest) continue; b.hot -= dt; b.x += b.vx * dt; b.vz -= 330 * dt; b.z += b.vz * dt; b.a += b.va * dt; b.y += (b.to - b.y) * Math.min(1, dt * 1.6);
    if (b.hot > 0 && Math.random() < dt * 34) F.smoke.push({ x: b.x, y: b.y - b.z, s: .1, g: .16, up: 10, vx: 0, t: 0, T: .7, a: .7, f: 0 }); if (b.hot > 0 && Math.random() < dt * 26) F.emb.push({ x: b.x, y: b.y - b.z, vx: b.vx * .3, vy: 10, g: 120, t: .5, w: 1 });
    if (b.z < 0) { b.z = 0; puff(b.x, b.y, 2, '#7d7464', 5, .6, 0, .6); if (b.vz < -90) { b.vz *= -.3; b.vx *= .5; b.va *= .5; S.shake = Math.max(S.shake, 3); SFX.noise(.12, 260, .22); } else b.rest = true; }
  }
  if (since > 0) for (const [x, y, s, t0] of TR_FIRES) { if (since < t0 || x < -80 && F.car == null) continue;
    if (Math.random() < dt * s * .5) F.smoke.push({ x: lx + x + (Math.random() - .5) * 16, y: 18 * T - y - 38 * s, s: .12 * s, g: .2 * s, up: 62 + Math.random() * 26, vx: -14 - Math.random() * 12, t: 0, T: 2.2 + Math.random(), a: .8, f: Math.random() < .5 });
    if (Math.random() < dt * 3) F.emb.push({ x: lx + x, y: 18 * T - y - 16, vx: (Math.random() - .6) * 40, vy: -40 - Math.random() * 50, g: -12, t: 1 + Math.random() * 1.4, w: Math.random() < .25 ? 2 : 1 }); }
  if (v > .2 && since > 0) for (let i = 0; i < 2; i++) F.emb.push({ x: lx + Math.random() * 520, y: 19 * T, vx: -60 - Math.random() * 120, vy: -30 - Math.random() * 60, g: 260, t: .35, w: 1 }); // тащит по рельсам юзом
  for (const q of F.smoke) { q.t += dt; q.y -= q.up * dt; q.x += q.vx * dt + v * .5; q.s += q.g * dt; } F.smoke = F.smoke.filter(q => q.t < q.T); if (F.smoke.length > 50) F.smoke.splice(0, F.smoke.length - 50);
  for (const q of F.emb) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; } F.emb = F.emb.filter(q => q.t > 0); if (F.emb.length > 260) F.emb.splice(0, F.emb.length - 260);
  // свет: два пожара вдоль паровоза и один в вагоне
  if (!F.lamps.length) for (const x of [100, 373, -168]) { const l = { dx: x, x: lx + x, y: 17 * T, gy: 18 * T, r: 1, c: '255,104,34', poly: ring(420) }; F.lamps.push(l); S.lights.push(l); }
  for (const l of F.lamps) { l.x = lx + l.dx; l.r = l.dx < 0 && F.car == null ? 1 : Math.max(1, (70 + 250 * F.glow) * (.93 + Math.random() * .1)); }
  S.ambient = Math.max(0, S.ambient * (1 - F.glow * .8));
}
// паровоз: после главного взрыва подпрыгивает, садится носом и стоит разорванный
function trLoco(img, i, lx, y, sx, sy) {
  const F = S.train.fx; if (!F || F.main == null || OBJ.tr_wreck.width < 9) { img(i, lx, y); return; }
  const k = Math.min(1, F.hop / .45), up = Math.sin(k * Math.PI) * 13; ctx.save(); ctx.translate(half(lx - sx), half(y - sy + 140 - up)); ctx.rotate(.016 * k - Math.sin(k * Math.PI) * .02); ctx.drawImage(hdSprite(OBJ.tr_wreck, DN), 0, -140, 544, 152); ctx.restore();
}
function trBits(L, sx, sy) {
  const F = S.train.fx; if (F) for (const b of F.bits) if (b.x > sx - 90 && b.x < sx + VW + 90) L.push([b.y, () => {
    const w = b.img.width / 2, h = b.img.height / 2, f = b.rest ? .75 : 1, k = Math.max(.25, 1 - b.z / 260); ctx.fillStyle = `rgba(0,0,0,${.4 * k})`; ctx.beginPath(); ctx.ellipse(b.x - sx, b.y - sy, w * .5 * k, h * .2 * k, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(half(b.x - sx), half(b.y - b.z - sy - h * .22)); ctx.scale(1, f); ctx.rotate(b.a); ctx.drawImage(b.img, -w / 2, -h / 2, w, h); ctx.restore();
  }]);
}
// пожар: языки стоят вплотную, крайние выше средних, и низ огня получается неровным; под ним отсвет на железе
function trFire(x, y, s, n) {
  if (x < -60 || x > VW + 60) return; const q = ctx.createRadialGradient(x, y - 8 * s, 0, x, y - 8 * s, 34 * s); q.addColorStop(0, 'rgba(255,120,30,.38)'); q.addColorStop(1, 'rgba(255,90,20,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = q; ctx.fillRect(x - 34 * s, y - 42 * s, 68 * s, 68 * s); ctx.globalCompositeOperation = 'source-over';
  for (const [dx, dy, q] of [[-9, -6, .95], [8, -7, 1.1], [-1, -5, 1.3], [-16, -4, .6], [16, -5, .65], [-10, -1, .6], [10, 0, .7], [3, 3, .75], [-4, 2, .6]]) {
    const i = OBJ['ff_fire' + ((S.t * 10 + n * 1.7 + dx + 20 | 0) % 4)]; if (!i || i.width < 3) return; const k = q * s * (.93 + .07 * Math.sin(S.t * 9 + n * 2 + dx)), w = i.width / 2 * k, h = 30 * k;
    ctx.drawImage(i, 0, 0, i.width, 60, Math.round(x + dx * s - w / 2), Math.round(y + dy * s - h), w, h);
  }
}
function trBoomDraw(sx, sy) {
  const Q = S.train, F = Q.fx; if (!F) return; const lx = TR_LOCO * T + Q.away - sx, B = OBJ.tr_boom, gy = 18 * T - sy, since = F.main == null ? -1 : F.t - F.main;
  for (const r of F.rings) { const k = r.t / .75, e = 1 - (1 - k) ** 2; for (const [w, c, d] of [[16, '255,190,120', 0], [5, '255,244,220', 6]]) { ctx.strokeStyle = `rgba(${c},${(1 - k) * .55})`; ctx.lineWidth = w * (1 - k * .6); ctx.beginPath(); ctx.ellipse(r.x - sx, r.y - sy, 40 + e * 560 - d, 14 + e * 170 - d, 0, 0, 7); ctx.stroke(); } }
  if (since > 0) TR_FIRES.forEach(([x, y, s, t0], n) => { if (since < t0 || x < -80 && F.car == null) return; const k = Math.min(1, (since - t0) / .5); trFire(lx + x, gy - y, s * k, n); });
  if (B.width > 9) {
    // клуб дыма — шапка седьмого кадра
    for (const q of F.smoke) { const k = q.t / q.T, w = 290 * q.s, h = 190 * q.s, X = q.x - sx, Y = q.y - sy; if (X < -w || X > VW + w || Y < -h) continue; ctx.globalAlpha = q.a * Math.min(1, k * 8) * (1 - k) ** .7; ctx.save(); ctx.translate(X, Y); if (q.f) ctx.scale(-1, 1); ctx.drawImage(B, 6 * TR_BW + 20, 48, 290, 190, -w / 2, -h / 2, w, h); ctx.restore(); }
    for (const b of F.blasts) {
      let i = 0, t = b.t; while (i < 7 && t > TR_BT[i]) t -= TR_BT[i++]; const k = Math.min(1, t / TR_BT[i]), s = b.s * (i < 4 ? .86 + .14 * k : 1 + (b.t - .45) * .09), up = i > 3 ? (b.t - .45) * 16 : 0; // дым всплывает
      ctx.globalAlpha = i < 6 ? 1 : i === 6 ? 1 - k * .35 : .65 * (1 - k); ctx.save(); ctx.translate(Math.round(b.x - sx), Math.round(b.y - up - sy)); if (b.flip) ctx.scale(-1, 1); ctx.drawImage(B, i * TR_BW, 0, TR_BW, TR_BH, -TR_BW / 2 * s, -195 * s, TR_BW * s, TR_BH * s); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  for (const q of F.emb) P(ctx, q.t > .8 ? '#ffe9a8' : q.t > .35 ? '#ffab42' : '#d8541c', Math.round(q.x - sx), Math.round(q.y - sy), q.w, q.w);
  if (F.white > 0) { ctx.fillStyle = `rgba(255,240,208,${Math.min(.85, F.white)})`; ctx.fillRect(0, 0, VW, VH); } // одна вспышка, не мигает
}
