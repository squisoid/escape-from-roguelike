// Весь живой огонь игры. Кадры считает tools/bake_fire.py: img/world/fx_fire_*.png, по 24 кадра без шва, 2 точки на пиксель мира.
// flame(вид, x, y, размер, n): x, y — середина низа на экране; n — чем огни рядом отличаются друг от друга.
// Виды: t — маяк и печка, s — бочка, g — горит земля, m — костёр, дерево, мотоцикл, l — машина или вагон.
const FLAMES = { t: [16, 24], s: [40, 60], g: [56, 46], m: [76, 92], l: [128, 112] }, FL_N = 24, FL_COL = 8, FL_FPS = 16;
for (const k of [...Object.keys(FLAMES), 'puff']) loadWorld('fx_fire_' + k, i => OBJ['fx_fire_' + k] = i);
// отсвет на том, что рядом: один раз нарисован, дальше только растягивается
const FLAME_GLOW = (() => { const c = cnv(64, 64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,120,40,.42)'); q.addColorStop(.45, 'rgba(255,96,26,.15)'); q.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return c; })();
// лист, отражённый слева направо: готовая копия дешевле, чем поворачивать холст ради каждого из сотен языков
function flameBack(I) { const c = I.back || (I.back = {}); if (c[DN]) return c[DN]; const A = hdSprite(I, DN), b = cnv(A.width, A.height), g = b.getContext('2d'); g.translate(A.width, 0); g.scale(-1, 1); g.drawImage(A, 0, 0); return c[DN] = b; }
function flame(k, x, y, s = 1, n = 0, glow = 1) {
  const I = OBJ['fx_fire_' + k]; if (!I) return; const [W, H] = FLAMES[k], w = W / 2 * s, h = H / 2 * s; if (x < -w * 2 || x > VW + w * 2 || y < -4 || y > VH + h * 1.5) return;
  n = Math.abs(Math.round(n)); const i = (S.t * FL_FPS * (.94 + n % 5 * .03) + n * 7 | 0) % FL_N, A = n & 1 ? flameBack(I) : hdSprite(I, DN), q = DN / 2;
  if (glow) { const r = w * 1.15, a = ctx.globalAlpha; ctx.globalAlpha = a * glow * (.85 + .15 * Math.sin(S.t * 11 + n)); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(FLAME_GLOW, x - r, y - h * .45 - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a; }
  ctx.drawImage(A, (n & 1 ? FL_COL - 1 - i % FL_COL : i % FL_COL) * W * q, (i / FL_COL | 0) * H * q, W * q, H * q, Math.round((x - w / 2) * DN) / DN, Math.round((y - h + 1.5 * s) * DN) / DN, w, h);
  if (!glow || k === 't' || k === 'g') return; // искры: у каждой свой путь вверх
  for (let j = 0, N = k === 'l' ? 6 : k === 'm' ? 3 : 2; j < N; j++) { const t = S.t * (.5 + j % 3 * .13) + j * .37 + n * .21, e = t % 1, z = hash((t | 0) + n, j) % 100 / 100; if (e > .85) continue; P(ctx, e < .35 ? '#ffe9a8' : e < .6 ? '#ffab42' : '#b8461c', Math.round((x + (z - .5) * w * .6 + Math.sin(t * 9 + j) * 3 * s) * 2) / 2, Math.round((y - h * (.35 + e * 1.05)) * 2) / 2, .5 + (j % 3 === 0 ? .5 : 0), .5 + (j % 3 === 0 ? .5 : 0)); }
}
// догорающая машина: два языка по краям и большой между ними. w — ширина пожара в пикселях мира
function wreckFire(x, y, w = 56, n = 0) {
  const s = w / 58; if (s > .6) { flame('m', x - w * .3, y - 1, .62 * Math.min(1.2, s), n + 3, 0); flame('m', x + w * .32, y - 1, .55 * Math.min(1.2, s), n + 6, 0); }
  flame('l', x, y, s, n);
}
// клубы огня: взрывы, струя огнемёта, горящие люди. Размер подбирается из готовых, чтобы точки не мылились
const PUFF_S = [.22, .34, .5, .72, 1, 1.35], PUFF_R = 12.5, puffFit = {};
function puffSheet(z) {
  const key = z + '|' + DN; if (puffFit[key]) return puffFit[key]; const I = OBJ.fx_fire_puff; if (!I) return null; const d = Math.max(4, Math.round(28 * PUFF_S[z] * DN)), c = cnv(d * 10, d * 4), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 10; x++) g.drawImage(I, x * 56, y * 56, 56, 56, x * d, y * d, d, d); c.d = d; return puffFit[key] = c;
}
// остывшие клубы снизу, свежие сверху
function drawFire(sx, sy) {
  const F = S.parts.filter(q => q.k === 'fire'); if (!F.length) return; F.sort((a, b) => a.t / a.T - b.t / b.T);
  for (const q of F) {
    const x = q.x - sx, y = q.y - q.z - sy; if (x < -20 || y < -20 || x > VW + 20 || y > VH + 20) continue; const k = clamp(1 - q.t / q.T, 0, .999), s = q.r * 2.3 / PUFF_R; if (q.v == null) q.v = Math.random() * 8 | 0;
    let z = 0; while (z < PUFF_S.length - 1 && PUFF_S[z] * 1.2 < s) z++; const A = puffSheet(z); if (!A) return; const w = A.d / DN;
    ctx.save(); ctx.translate(Math.round(x * DN) / DN, Math.round(y * DN) / DN); if (q.v > 3) ctx.scale(-1, 1); ctx.drawImage(A, (k * 10 | 0) * A.d, q.v % 4 * A.d, A.d, A.d, -w / 2, -w / 2, w, w); ctx.restore();
  }
}
