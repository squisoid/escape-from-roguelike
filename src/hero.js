// Главный герой в высоком разрешении: та же плотность точек, что у оружия в руках.
// Рисуется векторно в координатах humanFrame (x 2…14, y 0…20, центр x = 8), потом усредняется до DN точек на пиксель мира.
const HERO = (() => {
  const A = 8, W = 18, H = 22, UP = 5; // A — точек черновика на пиксель мира
  const C = { a: '#9c8659', b: '#6e5c3c', c: '#c2aa76', d: '#4c3e28', rig: '#4a4630', rigHi: '#77704a', rigDk: '#24221a', mask: '#3a3f42', skin: '#c4956c', glove: '#2c2f30', pad: '#3d3c32', boot: '#5a4630', ear: '#2a2d32', sand: '#8a7a54' };
  const layer = (w = W, h = H) => { const c = cnv(w * A, h * A), g = c.getContext('2d', { willReadFrequently: true }); g.scale(A, A); g.translate(1, 1); g.lineCap = g.lineJoin = 'round'; return [c, g]; };
  const poly = (g, col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); };
  const rr = (g, col, x, y, w, h, r = 0.4) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const el = (g, col, x, y, rx, ry = rx, a = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
  const ln = (g, col, w, ...p) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); };
  // деталь: своя светотень (свет сверху слева) и тёмный шов по контуру, чтобы читалась поверх соседних
  function part(dst, fn, o = {}) {
    const w = dst.canvas.width / A, h = dst.canvas.height / A, [c, g] = layer(w, h); g.setTransform(dst.getTransform()); g.save(); fn(g); g.restore();
    const [x, y, bw, bh] = o.box, k = o.k ?? 1, t = g.getTransform(), M = 2.2; // работаем только с окрестностью детали, а не со всем холстом
    const cx = [], cy = []; for (const [u, v] of [[x - M, y - M], [x + bw + M, y - M], [x - M, y + bh + M], [x + bw + M, y + bh + M]]) { cx.push(t.a * u + t.c * v + t.e); cy.push(t.b * u + t.d * v + t.f); }
    const X = Math.max(0, Math.floor(Math.min(...cx))), Y = Math.max(0, Math.floor(Math.min(...cy))), PW = Math.min(c.width, Math.ceil(Math.max(...cx))) - X, PH = Math.min(c.height, Math.ceil(Math.max(...cy))) - Y; if (PW <= 0 || PH <= 0) return;
    g.globalCompositeOperation = 'source-atop';
    let s = g.createLinearGradient(x, 0, x + bw, 0); s.addColorStop(0, `rgba(255,232,186,${.34 * k})`); s.addColorStop(.35, 'rgba(255,232,186,0)'); s.addColorStop(.55, 'rgba(12,8,22,0)'); s.addColorStop(1, `rgba(12,8,22,${.6 * k})`); g.fillStyle = s; g.fillRect(x - M, y - M, bw + 2 * M, bh + 2 * M);
    s = g.createLinearGradient(0, y, 0, y + bh); s.addColorStop(0, `rgba(255,236,196,${.3 * k})`); s.addColorStop(.3, 'rgba(255,236,196,0)'); s.addColorStop(.6, 'rgba(12,8,22,0)'); s.addColorStop(1, `rgba(12,8,22,${.5 * k})`); g.fillStyle = s; g.fillRect(x - M, y - M, bw + 2 * M, bh + 2 * M);
    const e = (o.seam ?? 0.26) * 1.15;
    dst.save(); dst.setTransform(1, 0, 0, 1, 0, 0);
    if (e) { const m = cnv(PW, PH), q = m.getContext('2d', { willReadFrequently: true }); q.drawImage(c, -X, -Y); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#0d0b0d'; q.fillRect(0, 0, PW, PH);
      dst.globalAlpha = .95; for (let i = 0; i < 12; i++) dst.drawImage(m, X + Math.cos(i / 6 * Math.PI) * e * A, Y + Math.sin(i / 6 * Math.PI) * e * A); dst.globalAlpha = 1; }
    dst.drawImage(c, X, Y, PW, PH, X, Y, PW, PH); dst.restore();
  }
  // камуфляж: пятна трёх цветов внутри уже нарисованной формы
  function camo(g, seed, x, y, w, h, n = 1) {
    const r = R(seed); g.save(); g.globalCompositeOperation = 'source-atop';
    for (let i = 0, N = w * h * 0.42 * n; i < N; i++) { const px = x + r() * w, py = y + r() * h, col = [C.b, C.c, C.d, C.b, C.c][i % 5], s = i % 5 === 2 ? .55 : 1; for (let k = 0; k < 3; k++) el(g, col, px + (r() - .5) * 1.5 * s, py + (r() - .5) * .6, (.45 + r() * .55) * s, (.2 + r() * .3) * s, (r() - .5) * .9); }
    g.restore();
  }
  const STEPS = [.045, .1, .165, .24, .33, .43, .54, .66, .8, .95]; // ступени яркости
  // черновик → холст с dn точками на пиксель: среднее по площади, край без полупрозрачности, контур в одну точку
  function bake(src, dn, line = '#0a090b') {
    const w = src.width / A * dn | 0, h = src.height / A * dn | 0, s = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, o = cnv(w, h), g = o.getContext('2d'), im = g.createImageData(w, h), d = im.data, q = A / dn;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let n = 0, a = 0, cr = 0, cg = 0, cb = 0;
      for (let v = Math.floor(j * q); v < (j + 1) * q; v++) for (let u = Math.floor(i * q); u < (i + 1) * q; u++) { const p = (v * src.width + u) * 4, al = s[p + 3]; n++; a += al; cr += s[p] * al; cg += s[p + 1] * al; cb += s[p + 2] * al; }
      if (a / n < 120) continue; const p = (j * w + i) * 4; cr /= a; cg /= a; cb /= a; const l = Math.max(1, cr * .3 + cg * .59 + cb * .11), t = l / 255, k = STEPS.reduce((m, v) => Math.abs(v - t) < Math.abs(m - t) ? v : m) * 255 / l;
      d[p] = Math.min(255, cr * k); d[p + 1] = Math.min(255, cg * k); d[p + 2] = Math.min(255, cb * k); d[p + 3] = 255;
    }
    g.putImageData(im, 0, 0); return line ? outline(o, line) : o;
  }

  // ---------- Тело ----------
  // Пропорции — около четырёх голов в росте: детали головы и корпуса нарисованы в старых координатах и вписаны сюда
  const within = (g, sx, sy, dy, f) => { g.save(); g.translate(8 - 8 * sx, dy); g.scale(sx, sy); f(); g.restore(); };
  const HEAD = (g, f) => within(g, .77, .77, -1.05, f), CHEST = (g, f) => within(g, 1.06, 1.16, -3.75, f);
  // ph — фаза шага −1…1: какая нога поднята
  function leg(g, side, lift, back) { // широкая стойка: бедро от таза, голень чуть наружу
    const X = v => 8 + side * v, L = lift, pts = p => p.map(([x, y]) => [X(x), y]), box = (x0, x1, y, h) => [Math.min(X(x0), X(x1)), y, x1 - x0, h];
    part(g, q => { // ботинок
      poly(q, C.boot, pts([[1.75, 17 - L], [4.15, 17 - L], [4.3, 18.8 - L], [5, 19.4 - L], [5, 19.95 - L], [1.6, 19.95 - L], [1.6, 18.8 - L]]));
      ln(q, '#17120d', .42, [X(1.6), 19.85 - L], [X(5), 19.85 - L]);
      if (!back) for (let i = 0; i < 3; i++) ln(q, '#c9b083', .2, [X(2.5), 17.5 - L + i * .55], [X(3.6), 17.55 - L + i * .55]); else ln(q, '#2e2114', .3, [X(2.9), 17.3 - L], [X(2.9), 19.2 - L]);
    }, { box: box(1.6, 5, 16.8 - L, 3.1) });
    part(g, q => { // штанина
      poly(q, C.a, pts([[-.1, 12], [3.95, 12], [4.35, 14.2 - L * .5], [4.25, 15.6 - L], [4.35, 17.5 - L], [1.6, 17.6 - L], [1.55, 15.6 - L], [.25, 13.9]]));
      camo(q, side < 0 ? 31 : 47, Math.min(X(0), X(4.4)), 11.8, 4.4, 6, 1.15);
      ln(q, 'rgba(24,16,10,.75)', .24, [X(.4), 13.6], [X(1.7), 14.3 - L * .5], [X(2.4), 14.2 - L * .5]); ln(q, 'rgba(24,16,10,.7)', .22, [X(1.8), 17 - L], [X(3), 16.8 - L], [X(4.1), 17.1 - L]); ln(q, 'rgba(255,232,186,.35)', .2, [X(2.2), 16.6 - L], [X(3.4), 16.5 - L]);
    }, { box: box(0, 4.4, 12, 5.6) });
    part(g, q => { rr(q, C.b, Math.min(X(3.2), X(4.55)), 12.9 - L * .3, 1.35, 1.9, .2); ln(q, '#1c150c', .22, [X(3.25), 13.5 - L * .3], [X(4.5), 13.5 - L * .3]); }, { box: box(3.2, 4.55, 12.9 - L * .3, 1.9), seam: .2 }); // карман
    if (!back) part(g, q => { poly(q, C.pad, pts([[1.75, 14.9 - L], [4, 14.8 - L], [4.1, 16.1 - L], [3.4, 16.6 - L], [2.3, 16.6 - L], [1.65, 16.1 - L]])); rr(q, '#77745c', Math.min(X(2.2), X(3.5)), 15.1 - L, 1.3, .55, .2); }, { box: box(1.65, 4.1, 14.8 - L, 1.8), seam: .22 });
    else ln(g, C.rigDk, .34, [X(1.7), 15.7 - L], [X(4.1), 15.7 - L]);
  }
  function sleeve(g, side, up) { // рука вдоль тела, чуть отведена
    const X = v => 8 + side * v, U = -up, pts = p => p.map(([x, y]) => [X(x), y + U]), bx = x0 => Math.min(X(x0), X(x0 + 2.4));
    part(g, q => { rr(q, C.glove, bx(4.75), 11.7 + U, 2.2, 2.5, .8); ln(q, '#5b6264', .22, [X(5.2), 12.6 + U], [X(6.5), 12.6 + U]); rr(q, '#121314', bx(4.7), 11.4 + U, 2.3, .65, .15); }, { box: [bx(4.7), 11.4 + U, 2.4, 2.8] });
    part(g, q => { poly(q, C.a, pts([[3.3, 5.5], [4.8, 5.1], [6.2, 5.8], [6.7, 7.4], [6.9, 9.6], [6.95, 11.7], [4.8, 11.8], [4.6, 9.8], [3.7, 8.4]])); camo(q, side < 0 ? 61 : 83, bx(4), 5 + U, 3.6, 7, 1.25);
      ln(q, 'rgba(24,16,10,.75)', .24, [X(4.7), 9.3 + U], [X(5.7), 9.1 + U], [X(6.7), 9.5 + U]); ln(q, 'rgba(24,16,10,.6)', .2, [X(4.9), 10.6 + U], [X(6.4), 10.4 + U]);
      if (side < 0) { rr(q, '#4c5540', bx(4.6), 6.6 + U, 1.5, 1.2, .12); rr(q, '#c9b98a', bx(4.6) + .3, 7 + U, .9, .3, 0); } }, { box: [bx(4.4), 5.1 + U, 3, 6.7] });
  }
  function torso(g, back) {
    part(g, q => {
      poly(q, C.a, [[5.2, 7.4], [10.8, 7.4], [12.1, 8.2], [12.3, 9.6], [11.9, 14.3], [4.1, 14.3], [3.7, 9.6], [3.9, 8.2]]); camo(q, 21, 3.6, 7.4, 9, 7);
      ln(q, 'rgba(30,24,14,.45)', .22, [4.6, 12.9], [6, 13.2]); ln(q, 'rgba(30,24,14,.45)', .22, [11.4, 12.6], [10.2, 13]);
      if (!back) ln(q, 'rgba(30,24,14,.6)', .2, [8, 8.4], [8, 14]);
    }, { box: [3.7, 7.4, 8.6, 7] });
    part(g, q => { rr(q, '#2b261d', 4, 13.55, 8, .95, .2); if (!back) rr(q, '#9a8f74', 7.4, 13.65, 1.2, .75, .15); else rr(q, '#3a3428', 5, 13.4, 1.6, 1.2, .2); }, { box: [4, 13.5, 8, 1], seam: .15 });
  }
  function rig(g, back) { // разгрузка
    if (back) {
      part(g, q => { ln(q, C.rig, .85, [5.3, 7.9], [6.6, 10.4], [6.3, 12.6]); ln(q, C.rig, .85, [10.7, 7.9], [9.4, 10.4], [9.7, 12.6]); rr(q, C.rig, 6, 9.7, 4, 1.5, .3); rr(q, C.rig, 4, 12, 8, .8, .2); ln(q, C.rigHi, .16, [6.3, 10.1], [9.7, 10.1]); ln(q, C.rigHi, .16, [6.3, 10.7], [9.7, 10.7]); }, { box: [4, 8, 8, 5], seam: .2 });
      return;
    }
    part(g, q => { ln(q, C.rig, .95, [5.4, 7.8], [5.7, 11]); ln(q, C.rig, .95, [10.6, 7.8], [10.3, 11]); rr(q, C.rig, 4, 10.5, 8, 2.9, .3); }, { box: [4, 7.8, 8, 5.6], seam: .2 });
    for (let i = 0; i < 3; i++) { const x = 4.55 + i * 1.75;
      part(g, q => { rr(q, '#23252a', x + .25, 9.75, 1, 1.4, .15); ln(q, '#5a6068', .16, [x + .45, 9.95], [x + 1.05, 9.95]); }, { box: [x, 9.7, 1.5, 1.5], seam: .14 }); // магазин
      part(g, q => { rr(q, C.rigHi, x, 10.6, 1.5, 2.5, .22); rr(q, C.rig, x, 10.6, 1.5, .85, .22); el(q, '#a89c70', x + .75, 11.2, .16); }, { box: [x, 10.6, 1.5, 2.5], seam: .18 }); }
    part(g, q => { rr(q, '#25282b', 9.9, 9.3, 1.35, 3.3, .2); rr(q, '#3c4145', 10.1, 10.2, .95, .7, .1); ln(q, '#25282b', .28, [11, 9.4], [11.1, 7.7]); el(q, '#d0503f', 10.3, 9.7, .16); }, { box: [9.9, 9.3, 1.4, 3.3], seam: .18 }); // рация
  }
  // ---------- Лицо ----------
  const slit = (q, y, h, dx = 0) => { // прорезь балаклавы: край ткани, кожа, тень сверху
    const f = (col, o) => { q.fillStyle = col; q.beginPath(); q.moveTo(5.9 + dx - o, y + h * .45); q.quadraticCurveTo(6.2 + dx, y - o, 8.4 + dx, y + .12 - o); q.quadraticCurveTo(10.6, y - o, 10.9 + o, y + h * .4); q.quadraticCurveTo(10.6, y + h + o, 9.2, y + h + o); q.quadraticCurveTo(8.4, y + h - .25 + o, 7.6, y + h + o); q.quadraticCurveTo(6.2 + dx, y + h + o, 5.9 + dx - o, y + h * .45); q.fill(); };
    f('#1a1c1b', .3); f(C.skin, 0);
    q.save(); q.beginPath(); q.rect(5, y - .4, 6.6, h * .36 + .4); q.clip(); f('#7d5539', 0); q.restore();
  };
  const face = q => { slit(q, 3.25, 1.65); // прищур: тяжёлые брови, глаза без белков во всю ширину
      for (const [x, s] of [[7.15, 1], [9.75, -1]]) { poly(q, '#231710', [[x - .75 * s, 3.45], [x + .75 * s, 3.8], [x + .72 * s, 4.12], [x - .8 * s, 3.85]]); rr(q, '#161311', x - .42, 3.98, .95, .46, .18); rr(q, '#cfc4b0', x + .22, 4.08, .22, .22, .05); ln(q, 'rgba(110,70,44,.8)', .16, [x - .4, 4.62], [x + .4, 4.62]); }
    poly(q, '#d6a67b', [[8.3, 4], [8.75, 4], [8.95, 4.9], [8.15, 4.9]]); };
  function head(g, back, helm) {
    part(g, q => rr(q, C.mask, 6, 6.6, 4, 1.8, .7), { box: [5.5, 6.4, 5, 2], seam: .2 }); // шея
    part(g, q => {
      q.fillStyle = C.mask; q.beginPath(); q.moveTo(4.9, 4); q.bezierCurveTo(4.8, 1.4, 6.2, .7, 8, .7); q.bezierCurveTo(9.9, .7, 11.2, 1.5, 11.1, 4); q.bezierCurveTo(11.1, 6, 10.6, 7.7, 8.4, 7.8); q.bezierCurveTo(6, 7.8, 5, 6.4, 4.9, 4); q.fill();
      q.save(); q.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 9; i++) ln(q, i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.16)', .2, [4.6, 1.2 + i * .8], [8, 1.5 + i * .8], [11.4, 1.2 + i * .8]); // вязка
      if (back) ln(q, 'rgba(0,0,0,.4)', .25, [8, .7], [8, 7.6]); q.restore();
      if (!back) {
        face(q);
      }
    }, { box: [4.8, .6, 6.4, 7.3], k: 1.1 });
    const cup = (x, w) => part(g, q => { rr(q, C.ear, x, 2.9, w, 2.9, .6); rr(q, C.sand, x + .3, 3.35, w - .6, 1.7, .35); ln(q, 'rgba(20,16,10,.7)', .16, [x + .5, 4.2], [x + w - .5, 4.2]); }, { box: [x, 2.9, w, 2.9], seam: .2 });
    if (!helm) part(g, q => { q.strokeStyle = C.ear; q.lineWidth = .75; q.beginPath(); q.moveTo(4.8, 3.6); q.bezierCurveTo(4.6, -.4, 11.4, -.4, back ? 11.2 : 10.9, back ? 3.6 : 2.6); q.stroke(); }, { box: [4.6, 0, 7, 3.6], seam: .16 });
    cup(3.95, 1.75); if (back) cup(10.3, 1.75); else { ln(g, '#15171a', .34, [4.9, 5.6], [5.8, 6.5], [7.2, 6.75]); el(g, '#15171a', 7.4, 6.75, .42, .32); }
    if (helm) HELM[helm](g, back);
  }

  // ---------- Шлемы ----------
  const dome = (q, col, low = 3.5) => { q.fillStyle = col; q.beginPath(); q.moveTo(3.9, low); q.bezierCurveTo(3.6, .4, 5.4, -.5, 8, -.5); q.bezierCurveTo(10.7, -.5, 12.4, .4, 12.1, low); q.closePath(); q.fill(); };
  const DB = { box: [3.7, -.5, 8.6, 4.4], k: 1.25 };
  const HELM = {
    helm0: (g, back) => { part(g, q => { dome(q, '#d8702a', 2.9); for (const x of [6.3, 8, 9.7]) ln(q, '#f09a50', .4, [x, -.2], [x, 2.3]); }, DB); part(g, q => rr(q, '#c4622a', back ? 3.6 : 3.7, 2.6, back ? 8.8 : 9.4, .75, .35), DB); },
    helm1: g => { part(g, q => { dome(q, '#5a6448', 3.2); el(q, 'rgba(210,220,180,.35)', 6.3, .8, 1.1, .5, -.4); el(q, '#3b422f', 4.9, 2.2, .18); el(q, '#3b422f', 11.1, 2.2, .18); ln(q, 'rgba(60,40,24,.6)', .2, [9, 1], [9.7, 1.5]); }, DB); part(g, q => rr(q, '#4c5540', 3.5, 2.8, 9, .7, .3), DB); },
    helm2: (g, back) => { part(g, q => { dome(q, '#66704a'); const r = R(5); q.save(); q.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 26; i++) rr(q, ['#454d31', '#7f8a5e', '#38402a'][i % 3], 3.6 + r() * 8.4, -.5 + r() * 4, .8, .4, 0); q.restore(); }, DB);
      part(g, q => { rr(q, '#1e2124', 3.8, 1.5, 8.4, .7, .1); if (!back) { rr(q, '#1e2124', 5.6, .7, 5.6, 2, .7); rr(q, '#4d6c7c', 6, 1, 4.8, 1.35, .5); poly(q, '#9cc4d4', [[6.5, 1.1], [7.6, 1.1], [7, 2.2], [6.2, 2.2]]); } else rr(q, '#343a30', 7.2, 1.2, 1.6, 1.3, .2); }, { ...DB, seam: .16 }); },
    helm3: (g, back) => { part(g, q => { dome(q, '#9a855a', 3.3); camo(q, 77, 3.6, -.5, 8.6, 4, 1.1); ln(q, 'rgba(30,24,14,.5)', .16, [4.4, 2.4], [11.6, 2.4]); rr(q, '#2c2a22', 4.4, 1.5, 2.4, .5, .1); }, DB);
      if (back) part(g, q => { rr(q, '#22252a', 6.8, .9, 2.4, 1.7, .3); el(q, '#5fd08a', 8, 1.3, .16); }, { box: [6.8, .9, 2.4, 1.7], seam: .16 });
      else part(g, q => { rr(q, '#24272b', 8.1, .6, 1.4, 1.4, .15); rr(q, '#1c1f22', 8, -1, 1.35, 1.9, .3); rr(q, '#1c1f22', 9.7, -1, 1.35, 1.9, .3); rr(q, '#1c1f22', 8.6, -.3, 2, .7, .1); el(q, '#2f7a52', 8.65, -.55, .42); el(q, '#2f7a52', 10.35, -.55, .42); el(q, '#8ff0b8', 8.5, -.7, .18); el(q, '#8ff0b8', 10.2, -.7, .18); }, { box: [8, -1, 3, 3], seam: .16 }); },
    helm4: (g, back) => { part(g, q => { q.fillStyle = '#7d8890'; q.beginPath(); q.moveTo(4, 7.4); q.lineTo(3.7, 3); q.bezierCurveTo(3.6, .2, 5.4, -.5, 8, -.5); q.bezierCurveTo(10.8, -.5, 12.4, .3, 12.3, 3); q.lineTo(11.9, 7.4); q.closePath(); q.fill(); el(q, 'rgba(230,240,248,.4)', 6.2, .9, 1.2, .5, -.4); }, { box: [3.7, -.5, 8.6, 8], k: 1.2 });
      if (!back) part(g, q => { rr(q, '#69757e', 5.2, 2, 7.2, 5.2, .7); rr(q, '#0e1215', 5.9, 2.8, 6.2, 1.6, .3); poly(q, '#5f8ea8', [[6.4, 3], [8.4, 3], [7.9, 4.1], [6.3, 4.1]]); for (let i = 0; i < 3; i++) ln(q, '#3e474e', .24, [7.4 + i * 1.2, 5.4], [7.4 + i * 1.2, 6.4]); el(q, '#4a545c', 5.7, 2.5, .2); }, { box: [5.2, 2, 7.2, 5.2], seam: .2 });
      else ln(g, '#4a545c', .3, [4.4, 4.4], [11.6, 4.4]); },
  };

  // ---------- Бронежилеты и рюкзаки ----------
  const VST = { vest1: ['#5a6440', '#6c7850', '#3f472c'], vest2: ['#434c36', '#5a6446', '#2b3122'], vest3: ['#35422f', '#4c5a40', '#1f271b'] };
  function vest(g, id, back) {
    const [c, hi, dk] = VST[id], big = id !== 'vest1', B = { box: [3.8, 7.6, 8.4, 6], seam: .24 };
    if (id === 'vest3') for (const x of [2.7, 10.9]) part(g, q => { rr(q, c, x, 7.9, 2.4, 2.4, .7); ln(q, hi, .18, [x + .4, 9.7], [x + 2, 9.7]); }, { box: [x, 7.9, 2.4, 2.4], seam: .2 }); // наплечники
    part(g, q => { poly(q, c, [[4.8, 7.6], [6.4, 7.6], [6.9, 8.6], [9.1, 8.6], [9.6, 7.6], [11.2, 7.6], [11.8, 9.2], [12.1, 9.8], [12, big ? 13.6 : 12.9], [4, big ? 13.6 : 12.9], [3.9, 9.8], [4.2, 9.2]]);
      for (let y = 9.5; y < (back ? 12.6 : 10.6); y += .75) { ln(q, dk, .16, [4.6, y], [11.4, y]); for (let x = 5; x < 11.4; x += 1.05) ln(q, dk, .12, [x, y], [x, y + .4]); } }, B); // стропы MOLLE
    if (back) { part(g, q => { rr(q, hi, 6.6, 8.7, 2.8, .7, .2); }, { ...B, seam: .14 }); return; }
    const n = id === 'vest1' ? 2 : 3, w = id === 'vest1' ? 2.3 : 1.95, x0 = 8 - (n * w + (n - 1) * .25) / 2;
    for (let i = 0; i < n; i++) { const x = x0 + i * (w + .25); part(g, q => { rr(q, hi, x, 10.6, w, big ? 2.6 : 2, .25); rr(q, c, x, 10.6, w, .9, .25); rr(q, '#1b1d18', x + w / 2 - .2, 11.2, .4, .5, .1); }, { box: [x, 10.6, w, 2.6], seam: .2 }); }
    if (big) part(g, q => { rr(q, dk, 4.6, 9, 2.4, 1.1, .15); rr(q, id === 'vest3' ? '#c8a24a' : '#8a8c74', 4.85, 9.3, 1.9, .35, 0); }, { ...B, seam: .12 });
    if (id === 'vest3') part(g, q => { rr(q, c, 6.7, 13.3, 2.6, 2.3, .4); ln(q, hi, .18, [7, 14.2], [9, 14.2]); }, { box: [6.7, 13.3, 2.6, 2.3], seam: .2 }); // паховая пластина
  }
  const PCK = { pack1: ['#7a6a48', '#94845e', '#4c4129', 5.6, 6], pack2: ['#4f5f3c', '#687a50', '#303b23', 7.4, 8.2], pack3: ['#424936', '#5b644a', '#272d1f', 9, 9.6] };
  function pack(g, id, back) { // back — вид со спины; иначе то, что торчит из-за плеч
    const [c, hi, dk, w, h] = PCK[id], x = 8 - w / 2, y = 6.2 - (id === 'pack3' ? .6 : 0), B = { box: [x, y, w, h], seam: .26 };
    if (!back) { part(g, q => rr(q, c, x - .9, y - .3, w + 1.8, h - .5, 1.2), { ...B, box: [x - .9, y, w + 1.8, h] }); return; }
    if (id === 'pack3') part(g, q => { rr(q, '#8a7a54', x + .6, y - 1.3, w - 1.2, 1.7, .8); ln(q, '#5a4e34', .25, [x + 2, y - 1.2], [x + 2, y + .3]); ln(q, '#5a4e34', .25, [x + w - 2, y - 1.2], [x + w - 2, y + .3]); }, { box: [x, y - 1.3, w, 1.7], seam: .22 }); // скатка
    if (id !== 'pack1') for (const s of [x - .7, x + w - .8]) part(g, q => { rr(q, c, s, y + 3.4, 1.5, h - 4.2, .4); ln(q, dk, .2, [s + .2, y + 4.3], [s + 1.3, y + 4.3]); }, { box: [s, y + 3, 1.5, 4], seam: .2 });
    part(g, q => { rr(q, c, x, y, w, h, 1); ln(q, dk, .16, [x + .5, y + h - .7], [x + w - .5, y + h - .7]); }, B);
    part(g, q => { rr(q, hi, x + .15, y + .1, w - .3, h * .38, .9); }, { box: [x, y, w, h * .4], seam: .2 }); // клапан
    part(g, q => { rr(q, c, x + w * .16, y + h * .5, w * .68, h * .38, .4); ln(q, dk, .18, [x + w * .22, y + h * .59], [x + w * .78, y + h * .59]); }, { box: [x + w * .16, y + h * .5, w * .68, h * .38], seam: .2 });
    for (const s of w > 6 ? [x + w * .3, x + w * .7] : [8]) { ln(g, dk, .34, [s, y + .6], [s, y + h * .47]); rr(g, '#b8a878', s - .3, y + h * .34, .6, .5, .1); }
  }
  function straps(g) { for (const [a, b] of [[4.9, 5.2], [11.1, 10.8]]) part(g, q => { ln(q, '#38352a', .85, [a, 7.7], [b, 9.6], [a - (a < 8 ? .5 : -.5), 11.6]); rr(q, '#8a8468', b - .35, 9.5, .7, .4, .1); }, { box: [a - 1, 7.6, 2, 4], seam: .16 }); }

  // ---------- Сборка и кэш ----------
  const _c = {}, memo = (k, f) => _c[k] || (_c[k] = f());
  const FR = 8; // кадров в цикле шага
  function body(back, fr, armed, dn, helm, only) { // only: 'head' — одна голова, 'body' — без неё
    return memo(['b', back, fr, armed, dn, helm, only].join(), () => { const [c, g] = layer(W, H + UP); g.translate(0, UP - 1);
      const s = fr < 0 ? 0 : Math.sin(fr / FR * Math.PI * 2), l = Math.max(0, s) * 1.3, r = Math.max(0, -s) * 1.3;
      if (only !== 'head') { leg(g, -1, l, back); leg(g, 1, r, back); if (!armed) { sleeve(g, -1, r * .7); sleeve(g, 1, l * .7); } CHEST(g, () => { torso(g, back); rig(g, back); }); if (armed) for (const x of [2.5, 11.1]) part(g, q => { rr(q, C.a, x, 5.3, 2.4, 3, 1.1); camo(q, x * 9 | 0, x, 5.3, 2.4, 3, 1.3); }, { box: [x, 5.2, 2.4, 3.1] }); }
      if (only !== 'body') HEAD(g, () => head(g, back, helm));
      return bake(c, dn); });
  }
  const gear = (k, back, dn) => memo(['g', k, back, dn].join(), () => { const [c, g] = layer(W, H + UP); g.translate(0, UP - 1); CHEST(g, () => { if (k === 'straps') straps(g); else if (VST[k]) vest(g, k, back); else pack(g, k, back); }); return bake(c, dn); });
  const _w = new WeakMap(), white = c => { if (!_w.has(c)) _w.set(c, whiteOf(c)); return _w.get(c); };
  // рука от плеча (0,0) к кисти (dx,dy): плечо, локоть вниз, предплечье; в пикселях мира
  const AR = 11;
  function arm(dx, dy, dn) {
    return memo(['a', dx, dy, dn].join(), () => { const [c, g] = layer(AR * 2, AR * 2); g.translate(AR - 1, AR - 1); const x = dx, y = dy, L = Math.hypot(x, y), sag = Math.max(.5, Math.sqrt(Math.max(0, 19 - L * L / 4)) * .55), e = [x * .48, y * .48 + sag];
      const lim = (a, b, w1, w2, col, sd) => part(g, q => { const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / n, ny = (b[0] - a[0]) / n; el(q, col, a[0], a[1], w1); el(q, col, b[0], b[1], w2); poly(q, col, [[a[0] + nx * w1, a[1] + ny * w1], [b[0] + nx * w2, b[1] + ny * w2], [b[0] - nx * w2, b[1] - ny * w2], [a[0] - nx * w1, a[1] - ny * w1]]); camo(q, sd, Math.min(a[0], b[0]) - 1.2, Math.min(a[1], b[1]) - 1.2, Math.abs(a[0] - b[0]) + 2.4, Math.abs(a[1] - b[1]) + 2.4, 2.2); ln(q, 'rgba(24,16,10,.6)', .2, [b[0] - (b[1] - a[1]) / n * .7, b[1] + (b[0] - a[0]) / n * .7], [b[0] + (b[1] - a[1]) / n * .5, b[1] - (b[0] - a[0]) / n * .5]); }, { box: [Math.min(a[0], b[0]) - 1, Math.min(a[1], b[1]) - 1, Math.abs(a[0] - b[0]) + 2, Math.abs(a[1] - b[1]) + 2], seam: .24, k: 1.1 });
      lim([0, 0], e, 1.3, 1.12, C.a, 61); lim(e, [x, y], 1.12, .92, C.a, 83);
      const t = Math.atan2(y - e[1], x - e[0]); part(g, q => { q.translate(x, y); q.rotate(t); rr(q, '#1b1d1e', -1, -.95, .8, 1.9, .2); }, { box: [x - 1, y - 1, 2, 2], seam: .14 }); // манжета перчатки
      return bake(c, dn, null); });
  }
  function hand(step, r, dn) { // кисть на оружии, повёрнута по стволу
    return memo(['h', step, r, dn].join(), () => { const [c, g] = layer(6, 6); g.translate(2, 2); part(g, q => { q.rotate(step / 32 * Math.PI); if (!r) q.scale(1, -1); rr(q, C.glove, -1.05, -.95, 2.1, 1.9, .65); for (let i = 0; i < 3; i++) ln(q, '#15171a', .16, [-.5 + i * .55, -.7], [-.5 + i * .55, .5]); ln(q, '#5a6062', .22, [-.8, -.6], [.7, -.6]); }, { box: [-1, -1, 2, 2], seam: .22 }); return bake(c, dn, null); });
  }
  // слои одного кадра спереди или сзади, снизу вверх; ими же собирается портрет в инвентаре
  const layers = (back, fr, armed, dn, helm, vst, pk) => [pk && !back && [gear(pk, false, dn)], [body(back, fr, armed, dn, null, 'body')], vst && [gear(vst, back, dn)], pk && !back && [gear('straps', false, dn)], [body(back, 0, armed, dn, helm, 'head'), 1], pk && back && [gear(pk, true, dn)]].filter(Boolean);
  const url = (helm, vst, pk) => memo(['u', helm, vst, pk].join(), () => { const c = cnv(W * 6, (H + UP) * 6), g = c.getContext('2d'); for (const [im] of layers(false, -1, false, 6, helm, vst, pk)) g.drawImage(im, 0, 0); return c.toDataURL(); });
  // кадры шага готовятся заранее в свободное время, чтобы первый шаг не подтормаживал
  let _warm = 0;
  function warm(dn) {
    if (_warm === dn) return; _warm = dn; const q = [], idle = window.requestIdleCallback || (f => setTimeout(f, 30));
    for (const armed of [true, false]) for (const back of [false, true]) for (let fr = -1; fr < FR; fr++) q.push(() => body(back, fr, armed, dn, null, 'body'));
    const next = () => { if (_warm !== dn || !q.length) return; q.shift()(); idle(next); }; idle(next);
  }
  return { warm, W, H: H + UP, FR, AR, layers, arm, hand, white, url };
})();
