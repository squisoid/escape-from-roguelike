'use strict';
// Освещение: Holographic Radiance Cascades на WebGL2. Свет от фонарей, огня, ламп, вспышек и пуль честно расходится по карте,
// огибает препятствия мягкими тенями и отражается от освещённых мест. Плюс солнце с длинными тенями, облака и свечение в воздухе.
//
// Сам метод (шейдеры seed / extend / merge / resolve / smooth и раскладка буферов) перенесён с PSL на GLSL из библиотеки pixi-rcgi 0.3.1:
//   MIT License. Copyright (c) 2026 pixi-rcgi contributors
//   Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal
//   in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
//   copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
//   The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
//   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
//   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
// Описание метода: https://arxiv.org/abs/2505.02041
//
// Нет WebGL2, слабая видеокарта или выключено в настройках — игра рисует прежний простой свет (renderLights в game.js).

const LE = 256, LN = 8;                       // сторона карты света в точках и число каскадов (2^LN = LE)
const LT = { gl: null, on: localStorage.getItem('efr_light') !== 'off', slow: false, dead: false, n: 0, ft: 16, fn: 0, at: 0, ox: 0, oy: 0, px: 2.5 };

const L_VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const L_HEAD = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o;
`;
const L_FRUSTUM = `uniform float uF; const float E = ${LE}.;
vec2 frustum(vec2 p){ vec2 r = mod(uF, 2.) > .5 ? p.yx : p; return mod(uF, 3.) > .5 ? E - r : r; }
`;
const L_FETCH = `vec4 fetch(sampler2D t, float x, float y){ ivec2 q = ivec2(floor(vec2(x, y))), s = textureSize(t, 0); return x < 0. || y < 0. || q.x >= s.x || q.y >= s.y ? vec4(0, 0, 0, 1) : texelFetch(t, q, 0); }
vec4 join(vec4 a, vec4 b){ return vec4(a.rgb + b.rgb * a.a, a.a * b.a); }
`;
const L_FS = {
  seed: L_FRUSTUM + `uniform sampler2D uEmi, uOcc;
void main(){ vec2 q = frustum(vec2(floor(gl_FragCoord.x * .5) + .5, gl_FragCoord.y)) / E; o = vec4(texture(uEmi, q).rgb, 1. - texture(uOcc, q).a); }`,
  extend: L_FETCH + `uniform sampler2D uPrev; uniform float uI;
vec4 ext(float c, float y, float lo, float hi, float h, float s){ return join(fetch(uPrev, c * s + lo, y), fetch(uPrev, (c + 1.) * s + hi, y - h + lo * 2.)); }
void main(){ float r = uI + 1., x = floor(gl_FragCoord.x), y = gl_FragCoord.y, pl = floor(x / r), i = x - pl * r, h = uI * .5, s = h + 1., c = pl * 2., a = floor(i * .5), b = ceil(i * .5);
  o = mix(ext(c, y, a, b, h, s), ext(c, y, b, a, h, s), .5); }`,
  merge: L_FETCH + `uniform sampler2D uRays, uCones; uniform float uI, uTop;
vec4 cone(float x, float y){ return uTop > .5 ? vec4(0, 0, 0, 1) : fetch(uCones, x, y); }
vec3 edge(float pl, float y, float col, float i, float side){
  float c = i * 2. + side, r = i + side, s = uI + 1., al = 2. - mod(pl, 2.), rise = r * 2. - uI, off = c - uI, w = .5 * atan(uI / (uI * uI + off * (off + 1.)));
  vec4 a = fetch(uRays, pl * s + r, y); vec3 far = cone(col + uI * al + c, y + rise * al).rgb;
  if (al < 1.5) return a.rgb * w + far * a.a;
  vec4 b = join(a, fetch(uRays, (pl + 1.) * s + r, y + rise)); return mix(b.rgb * w + far * b.a, cone(col + c, y).rgb, .5); }
void main(){ float x = floor(gl_FragCoord.x), pl = floor(x / uI), i = x - pl * uI, col = pl * uI; o = pl < 1. ? vec4(0) : vec4(edge(pl, gl_FragCoord.y, col, i, 0.) + edge(pl, gl_FragCoord.y, col, i, 1.), 1); }`,
  resolve: L_FRUSTUM + `uniform sampler2D uCones, uOcc;
void main(){ vec2 q = frustum(gl_FragCoord.xy) + vec2(1, 0); float m = 1. - texture(uOcc, gl_FragCoord.xy / E).a; o = vec4(texture(uCones, q / E).rgb * m * .31831, m * .25); }`,
  smooth: `uniform sampler2D uFlu;
void main(){ vec2 u = gl_FragCoord.xy / ${LE}., d = vec2(.5 / ${LE}.), f = vec2(d.x, -d.y); vec4 s = texture(uFlu, u + d) + texture(uFlu, u - d) + texture(uFlu, u + f) + texture(uFlu, u - f); float m = texture(uFlu, u).a; o = vec4(s.rgb * m / max(s.a, 1e-4), m); }`,
};
// фигуры: источники, препятствия, высоты и свечение. a — центр и полуразмеры в пикселях мира, c — цвет, k — форма
const L_SHAPE_VS = `#version 300 es
in vec2 p; in vec4 a; in vec4 c; in float k; uniform vec4 uV; uniform float uFlip; out vec2 v; out vec4 vc; flat out float vk;
void main(){ v = p * 2. - 1.; vc = c; vk = k; vec2 q = (a.xy + v * a.zw - uV.xy) / uV.zw * 2. - 1.; gl_Position = vec4(q.x, uFlip * q.y, 0., 1.); }`;
const L_SHAPE_FS = L_HEAD + `in vec2 v; in vec4 vc; flat in float vk;
void main(){ float d = length(v), f = 1.;
  if (vk > 2.5) { float t = v.y * .5 + .5, w = mix(.1, 1., t); f = (1. - smoothstep(.35, 1., abs(v.x) / w)) * (1. - t) * smoothstep(0., .06, t); } // конус света под фонарём
  else if (vk > 1.5) { f = max(0., 1. - d); f *= f; } // мягкое пятно
  else if (vk > .5) f = step(d, 1.); // круг
  if (f <= 0.) discard; o = vc * f; }`;
// итог: четырёхугольники на экране; s — на какой высоте карты (верх и низ) брать свет для стены: фасад освещён так же, как земля перед ним
const L_OUT_VS = `#version 300 es
in vec2 p; in vec4 a; in vec4 c; in float k; uniform vec4 uV; out vec2 w; out vec2 scr; flat out vec4 vc; flat out float vk; out float up;
void main(){ vec2 q = a.xy + p * a.zw; scr = (q - uV.xy) / uV.zw; w = vec2(q.x, k > 2.5 ? q.y + c.x : k > .5 ? c.x : q.y); up = 1. - p.y; vc = c; vk = k; gl_Position = vec4(scr.x * 2. - 1., 1. - scr.y * 2., 0., 1.); }`;
const L_OUT_FS = L_HEAD + `in vec2 w; in vec2 scr; flat in vec4 vc; flat in float vk; in float up;
uniform sampler2D uFlu, uHei, uBeam; uniform vec4 uB; uniform vec3 uAmb, uSun, uBeamC; uniform float uPart, uHaze, uK, uTime, uCloud;
const vec2 TO = vec2(-.9, .436); // в сторону солнца: слева и чуть спереди, тени ложатся вправо и назад, как на картинках предметов
float h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
vec3 gi(vec2 u){ vec4 s = vec4(0); float k = 1.; for (int l = 0; l < 6; l++) { s += textureLod(uFlu, u, float(l)) * k; k *= .12; } return s.rgb / max(s.a, 1e-5); }
float sun(vec2 q){ vec2 at = (q - uB.xy) / uB.zw; vec4 me = texture(uHei, at); float z = me.r * 128., s = 0.;
  float j = h2(gl_FragCoord.xy); for (int i = 0; i < 44; i++) { float f = float(i) + j, d = 2. + f * (1.1 + f * .075), h = texture(uHei, at + TO * d / uB.zw).r * 128.; s = max(s, smoothstep(0., 5. + d * .08, (h - z) * uK - d)); }
  return (1. - s) * (1. - me.g); }
void main(){
  vec2 u = (w - uB.xy) / uB.zw; vec4 he = texture(uHei, u); vec3 g = gi(u), L = uAmb * (1. - .12 * he.g * step(vk, .5)); float gain = 1., alpha = 1., S = 0.;
  if (vk > 2.5) { L = uAmb; gain = .9; }                                               // верх стены или контейнера
  else if (vk > 1.5) { gain = 0.; alpha = vc.y; S = 1.; }                                   // крыша
  else if (vk > .5) { gain = mix(vc.z, vc.w, up); alpha = vc.y; }                      // фасад и стены
  g *= gain; float gl = max(g.r, max(g.g, g.b)); g *= 3.8 * gl / (gl + .34) / (1. + .9 * gl); // слабый дальний свет гасим, чтобы ночь оставалась ночью
  if (uSun.r > 0. && (uPart < .5 || uPart > 1.5)) { if (vk < 1.5 || vk > 2.5) S = sun(w); vec2 c = w / 230. + vec2(uTime * .045, uTime * .02); float cl = smoothstep(.36, .62, ns(c) * .65 + ns(c * 2.3) * .35); L += uSun * S * mix(1. - uCloud, 1., cl); }
  float b = 1. - texture(uBeam, scr).a; L += uBeamC * b * max(0., 1. - max(L.r, L.b)) + g;
  float top = max(L.r, max(L.g, L.b)); L *= min(1., 1.6 / top); // общий потолок яркости: оттенок не уходит в зелень
  vec3 r = uPart < .5 ? min(L, 1.) : uPart < 1.5 ? g * uHaze * (vk > .5 ? .5 : 1.) : 1. - 1. / max(L, 1.); // темнее, свечение в воздухе, ярче обычного
  o = vec4(r + (h2(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 255., alpha); }`;

function lightInit() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return false;
  cv.addEventListener('webglcontextlost', () => { LT.dead = true; });
  const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; };
  const prog = (vs, fs) => {
    const p = gl.createProgram(), U = {}; gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); ['p', 'a', 'c', 'k'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('light: ' + gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join(' '));
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; U[n] = gl.getUniformLocation(p, n); } return { p, U };
  };
  const tex = (w, h, fl, lin, mip) => {
    const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.log2(w) + 1 : 1, fl ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : lin ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw Error('light: buffer'); return { t, f, w, h };
  };
  LT.P = Object.fromEntries(Object.entries(L_FS).map(([k, s]) => [k, prog(L_VS, L_HEAD + s)])); LT.P.shape = prog(L_SHAPE_VS, L_SHAPE_FS); LT.P.out = prog(L_OUT_VS, L_OUT_FS);
  LT.emi = tex(LE, LE, 1, 1); LT.occ = tex(LE, LE, 0, 0); LT.hei = tex(LE, LE, 0, 1); LT.flu = tex(LE, LE, 1, 1, 1); LT.tmp = tex(LE, LE, 1, 1); LT.cone = [tex(LE, LE, 1), tex(LE, LE, 1)];
  LT.rays = Array.from({ length: LN }, (_, n) => tex(LE / 2 ** n * (2 ** n + 1), LE, 1));
  LT.beam = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, LT.beam); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  LT.full = gl.createVertexArray(); gl.bindVertexArray(LT.full); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  LT.inst = gl.createVertexArray(); gl.bindVertexArray(LT.inst); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  LT.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, LT.buf);
  [[1, 4, 0], [2, 4, 16], [3, 1, 32]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, at); gl.vertexAttribDivisor(i, 1); });
  LT.gl = gl; LT.cv = cv; return true;
}
// новый свет работает? Первый вызов поднимает WebGL
function lightOn() {
  if (!LT.on || LT.slow || LT.dead || TC.lite) return false;
  if (!LT.gl) try { if (!lightInit()) LT.dead = true; } catch (e) { console.warn(e); LT.dead = true; }
  return !LT.dead;
}
function setLight(on) { LT.on = on; LT.slow = false; LT.fn = 0; LT.ft = 16; localStorage.setItem('efr_light', on ? 'on' : 'off'); }
// игра не тянет (в среднем меньше 36 кадров в секунду) — до конца игры рисуем простой свет
function lightPace() {
  const now = performance.now(), d = now - LT.at; LT.at = now; if (d > 200 || screenOn) return;
  LT.ft += (d - LT.ft) * .02; if (++LT.fn > 240 && LT.ft > 28) { LT.slow = true; log('Свет упрощён, чтобы игра не тормозила.', 'radio'); }
}

function lightUse(name, set = {}, texs = {}) {
  const gl = LT.gl, { p, U } = LT.P[name]; gl.useProgram(p); let i = 0;
  for (const k in texs) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, texs[k].t || texs[k]); gl.uniform1i(U[k], i++); }
  for (const k in set) { const v = set[k]; if (U[k] !== undefined) Array.isArray(v) ? gl['uniform' + v.length + 'fv'](U[k], v) : gl.uniform1f(U[k], v); }
}
function lightPass(name, to, set, texs) { const gl = LT.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); lightUse(name, set, texs); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
function lightInst(A) { const gl = LT.gl; gl.bindVertexArray(LT.inst); gl.bindBuffer(gl.ARRAY_BUFFER, LT.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(A), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, A.length / 9); gl.bindVertexArray(LT.full); }

const rgbOf = (s, k = 1.5) => s.split(',').map(v => (v / 255) ** k); // чуть насыщеннее, чем в старом свете: оттенок виден и на тёмной земле
const flicker = l => { const t = S.t, q = l.x * .37 + l.y * .11; return .86 + .09 * Math.sin(t * 9.1 + q) + .07 * Math.sin(t * 15.7 + q * 2.3) + .05 * Math.sin(t * 27.3 + q * 4.1); };
// лампа за непрозрачным домом или внутри него не светится сквозь крышу
const underRoof = (x, y, gy) => (S.m.houses || []).some(q => q.cut < .5 && x > q.x * T && x < (q.x + q.w) * T && y > q.y * T - q.up && gy < (q.y + q.h) * T);

// источники и препятствия вокруг кадра → карта света
function lightField(sx, sy, torch) {
  const gl = LT.gl, m = S.m, px = LT.px = Math.max(2.5, (Math.max(VW, VH) + 100) / LE), W = LE * px; // запас: фонари за краем кадра тоже светят
  const ox = LT.ox = Math.floor((sx + VW / 2 - W / 2) / px) * px, oy = LT.oy = Math.floor((sy + VH / 2 - W / 2) / px) * px;
  const E = [], O = [], H = [], near = (x, y, r) => x + r > ox && x - r < ox + W && y + r > oy && y - r < oy + W;
  const occ = (x, y, rx, ry, a, k) => O.push(x, y, rx, ry, 0, 0, 0, a, k), hei = (x, y, rx, ry, h, inn, k) => H.push(x, y, rx, ry, h / 128, inn, 0, 1, k);
  const emit = (x, y, rx, ry, c, e, k = 2) => E.push(x, y, rx, ry, c[0] * e, c[1] * e, c[2] * e, 1, k);
  const base = S.kind === 'base', day = clamp(1 - S.ambient / .6, 0, 1), sky = base ? 0 : day * (m.rain ? .5 : .8) + stormLight() * 1.6;
  for (const b of m.blds || []) if (!b.open) hei((b.x + b.w / 2) * T, (b.y + b.h / 2) * T, b.w * T / 2, b.h * T / 2, 0, 1, 0);
  for (const q of m.houses || []) hei((q.x + q.w / 2) * T, (q.y + q.h / 2) * T, q.w * T / 2, q.h * T / 2, q.fl * FLOOR_H * (1 - q.cut), 1, 0);
  for (let ty = Math.max(0, oy / T | 0); ty < Math.min(m.h, (oy + W) / T); ty++) for (let tx = Math.max(0, ox / T | 0); tx < Math.min(m.w, (ox + W) / T); tx++) {
    const b = m.block[ty * m.w + tx]; if (!b || b === 'o' || b === 'low' || b === 'water') continue; const x = tx * T + 8, y = ty * T + 8;
    if (bulletSolid(m, tx, ty)) { occ(x, y, 8, 8, 1, 0); hei(x, y, 8, 8, BLK[b] ? BLK[b].h * 1.3 : 20, 0, 0); }
    else if (WIN_OF[b]) { if (sky) emit(x, y, 8, 8, [.8, .92, 1.1], sky * .55, 0); }
    else if (b === 'barrier') { occ(x, y, 8, 5, .3, 0); hei(x, y, 8, 8, 9, 0, 0); }
  }
  for (const o of m.objs) {
    if (!near(o.x, o.y, 30) || o.z || o.flat || o.hidden || o.type === 'lamp' || o.type === 'firebarrel' || o.type === 'door') continue;
    if (o.type === 'tree') { occ(o.x, o.y - 3, 4, 3, .8, 1); continue; } // тень кроны уже есть у самой картинки
    const i = !m.paint && objImg(o); if (!i || !SOLID_OBJ[o.type] || m.block[o.ty * m.w + o.tx] !== 'o') continue;
    occ(o.x, o.y - 5, Math.min(40, i.width / (i.hd || 1) / 2 - 1), 4, .22, 1);
  }
  for (const c of S.conts) if (c.type !== 'body' && c.type !== 'pile' && c.type !== 'jacket' && near(c.x, c.y, 16)) occ(c.x, c.y - 3, 6, 3, .22, 1);
  const who = [S.player, S.friend, ...(S.allies || []), ...S.enemies.filter(e => !e.dead && near(e.x, e.y, 10) && seen(e))]; // невидимого врага тень не выдаёт
  for (const c of who) if (c && !c.dead) { occ(c.x, c.y - 2, 4, 3, .5, 1); hei(c.x, c.y - 2, 3.5, 3, 21, 0, 1); }

  for (const l of S.lights) {
    if (l.k === 'bulb' || !near(l.x, l.y, 40)) continue; const c = rgbOf(l.c, l.flick ? 1.15 : 1.5), e = l.r / 80 * (l.flick ? flicker(l) : base ? .72 : l.k === 'lamp' ? .5 + S.ambient * 1.1 : 1), y = l.gy ?? l.y;
    if (l.k === 'lamp') emit(l.x + 20, y + 1, 34, 24, c, e * .55); else if (l.k === 'exit') emit(l.x, y, 20, 12, c, e * .5);
    else if (l.flick) emit(l.x, y - 2, 13, 10, c, e * 4.2); else emit(l.x, l.y, 30, 24, c, e * .55);
  }
  for (const q of S.parts) {
    if (q.k === 'flash') emit(q.x, q.y + (q.cls === 'boom' ? 4 : 8), 12, 10, [1, .72, .36], q.lr / 60 * (q.cls === 'boom' ? 14 : 6));
    else if (q.k === 'fire') emit(q.x, q.y, 9, 7, [1, .5, .16], .8 * q.t / q.T);
  }
  for (const b of S.bullets) if (near(b.x, b.y, 6)) emit(b.x, b.y + 6, 6, 5, [1, .75, .4], 1.1);

  gl.bindVertexArray(LT.full); gl.enable(gl.BLEND);
  const V = [ox, oy, W, W], shapes = (to, A, eq) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, LE, LE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendEquation(eq); gl.blendFunc(gl.ONE, gl.ONE); if (!A.length) return; lightUse('shape', { uV: V, uFlip: 1 }); lightInst(A); };
  shapes(LT.occ, O, gl.MAX); shapes(LT.hei, H, gl.MAX); shapes(LT.emi, E, gl.FUNC_ADD); gl.blendEquation(gl.FUNC_ADD);
  if (torch) { // место, куда светит фонарь на оружии, само освещает всё вокруг
    if (!LT.P.bounce) { LT.P.bounce = LT.mkBounce(); } gl.bindFramebuffer(gl.FRAMEBUFFER, LT.emi.f); lightUse('bounce', { uV: V, uS: [sx, sy, VW, VH] }, { uBeam: LT.beam }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  gl.disable(gl.BLEND);
  // каскады: четыре стороны света по очереди
  for (let f = 0; f < 4; f++) {
    lightPass('seed', LT.rays[0], { uF: f }, { uEmi: LT.emi, uOcc: LT.occ });
    for (let n = 1; n < LN; n++) lightPass('extend', LT.rays[n], { uI: 2 ** n }, { uPrev: LT.rays[n - 1] });
    for (let n = LN - 1; n >= 0; n--) lightPass('merge', LT.cone[n & 1], { uI: 2 ** n, uTop: n === LN - 1 ? 1 : 0 }, { uRays: LT.rays[n], uCones: LT.cone[n + 1 & 1] });
    if (!f) { gl.bindFramebuffer(gl.FRAMEBUFFER, LT.tmp.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); lightPass('resolve', LT.tmp, { uF: f }, { uCones: LT.cone[0], uOcc: LT.occ }); gl.disable(gl.BLEND);
  }
  lightPass('smooth', LT.flu, {}, { uFlu: LT.tmp }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, LT.flu.t); gl.generateMipmap(gl.TEXTURE_2D);
}
LT.mkBounce = () => {
  const gl = LT.gl, p = gl.createProgram(), U = {}, sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); };
  sh(gl.VERTEX_SHADER, L_VS); sh(gl.FRAGMENT_SHADER, L_HEAD + `uniform sampler2D uBeam; uniform vec4 uV, uS; void main(){ vec2 s = (uV.xy + gl_FragCoord.xy / ${LE}. * uV.zw - uS.xy) / uS.zw; float b = s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1. ? 0. : 1. - texture(uBeam, s).a; o = vec4(vec3(1., .9, .7) * b * b * .03, 1); }`);
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); for (const n of ['uBeam', 'uV', 'uS']) U[n] = gl.getUniformLocation(p, n); return { p, U };
};

// небо: цвет рассеянного света и солнца по темноте карты (0.18 — день, 0.48 — сумерки, 0.72 — ночь)
const SKY = [[0, [.86, .9, .98], [.7, .56, .32]], [.18, [.70, .75, .88], [.78, .62, .36]], [.48, [.38, .37, .52], [.56, .31, .13]], [.6, [.32, .34, .48], [0, 0, 0]], [.72, [.25, .30, .45], [0, 0, 0]], [1, [.08, .1, .18], [0, 0, 0]]];
function skyAt(a) { let i = 1; while (i < SKY.length - 1 && SKY[i][0] < a) i++; const A = SKY[i - 1], B = SKY[i], k = clamp((a - A[0]) / (B[0] - A[0]), 0, 1), mix = j => A[j].map((v, n) => v + (B[j][n] - v) * k); return [mix(1), mix(2)]; }

// beam — холст, где вырезаны лучи фонарей и ближний свет героя (lcv в game.js); кладёт свет на готовый кадр
function lightDraw(sx, sy, beam, torch) {
  lightPace(); const gl = LT.gl, m = S.m, cv = LT.cv, base = S.kind === 'base';
  if (cv.width !== VW || cv.height !== VH * 3) { cv.width = VW; cv.height = VH * 3; }
  gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, LT.beam); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, beam);
  // свет считается через кадр: карта света привязана к миру, при движении камеры она не дрожит. Вспышка — сразу
  const W0 = LE * LT.px, off = sx < LT.ox || sy < LT.oy || sx + VW > LT.ox + W0 || sy + VH > LT.oy + W0;
  if (LT.n++ % 2 === 0 || off || LT.scene !== S || stormLight() || S.parts.some(q => q.k === 'flash')) { LT.scene = S; lightField(sx, sy, torch); }
  let [amb, sun] = skyAt(S.ambient); const wet = m.rain || S.fogEv;
  if (base) { const k = 1 - S.ambient; amb = [k * .74, k * .74, k * .8]; sun = [0, 0, 0]; } else if (wet) { amb = amb.map((v, i) => v + sun[i] * .22); sun = [0, 0, 0]; } // пасмурно
  const bolt = stormLight(); if (bolt) sun = [1.15 * bolt, 1.25 * bolt, 1.5 * bolt]; // молния светит, как солнце: с тенями
  const Q = [sx, sy, VW, VH, 0, 1, 1, 1, 0], view = (x, y, w, h) => x < sx + VW && x + w > sx && y < sy + VH && y + h > sy;
  for (let ty = Math.max(0, sy / T | 0); ty < Math.min(m.h, (sy + VH) / T + 2); ty++) for (let tx = Math.max(0, sx / T | 0); tx < Math.min(m.w, (sx + VW) / T); tx++) { // верх и видимая сторона низких стен и контейнеров
    const b = m.block[ty * m.w + tx], h = b && BLK[b] && b !== 'fence' && BLK[b].h; if (!h) continue; Q.push(tx * T, ty * T - h, T, T, h, 1, 1, 1, 3);
    const u = inb(m, tx, ty + 1) && m.block[(ty + 1) * m.w + tx]; if (u && BLK[u] && u !== 'fence') continue;
    Q.push(tx * T, ty * T + T - h, T, h, ty * T + T + 4, 1, 1, .75, 1);
  }
  for (const q of m.houses || []) {
    const x = q.x * T, y1 = (q.y + q.h) * T, w = q.w * T, F = q.fl * FLOOR_H, top = q.y * T - q.up; if (q.cut >= 1 || !view(x, top, w, y1 - top)) continue;
    if (y1 - F > top) Q.push(x, top, w, y1 - F - top, y1 + 4, 1 - q.cut, 0, 0, 2); Q.push(x, y1 - F, w, F, y1 + 5, 1 - q.cut, 1.05, .45, 1);
  }
  const haze = (base ? .05 : m.rain ? .1 : .06) + (S.fogEv ? .14 : 0), torchC = torch ? [1.12, 1, .8] : [.8, .82, .84];
  const U = { uV: [sx, sy, VW, VH], uB: [LT.ox, LT.oy, LE * LT.px, LE * LT.px], uAmb: amb, uSun: sun, uBeamC: torchC, uHaze: haze, uK: S.ambient < .3 ? .9 : 2.4, uTime: S.t % 1000, uCloud: bolt ? 0 : S.ambient < .3 ? .55 : .35 };
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.enable(gl.BLEND);
  for (const part of [0, 1, 2]) { gl.viewport(0, (2 - part) * VH, VW, VH); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); lightUse('out', Object.assign(U, { uPart: part }), { uFlu: LT.flu, uHei: LT.hei, uBeam: LT.beam }); lightInst(Q); }
  // свечение: ореолы ламп и огня, конусы света под фонарями, отблеск на мокрой земле
  const G = [], glow = (x, y, rx, ry, c, e, k = 2) => { if (view(x - rx, y - ry, rx * 2, ry * 2)) G.push(x, y, rx, ry, c[0] * e, c[1] * e, c[2] * e, 1, k); }, dark = .35 + S.ambient * .9;
  for (const l of S.lights) {
    const c = rgbOf(l.c, l.flick ? 1.15 : 1.5), gy = l.gy ?? l.y; if (l.k === 'exit' || l.k === 'lamp' || underRoof(l.x, l.y, l.k === 'bulb' ? gy + 72 : gy)) continue;
    if (l.k === 'bulb') { const y = l.y + 2; glow(l.x - 1, y, 44, 38, c, .34 * dark); glow(l.x - 1, y + 1, 11, 7, [1, .95, .8], .9); glow(l.x - 2, y + 38, 38, 38, c, .2 * dark * (wet ? 1.5 : 1), 3); if (m.rain) glow(l.x - 2, y + 92, 9, 34, c, .22 * dark); }
    else if (l.flick) { const f = flicker(l); glow(l.x, l.y - 3, 40, 34, c, .5 * f * dark); glow(l.x, l.y - 3, 12, 11, [1, .7, .3], .55 * f); }
    else if (base) glow(l.x, l.y, l.r * .7, l.r * .5, c, .07);
  }
  for (const q of S.parts) if (q.k === 'flash' && !(m.houses && roofed(q.x, q.y))) glow(q.x, q.y, q.lr * .8, q.lr * .7, [1, .7, .35], q.cls === 'boom' ? .8 : .5);
  if (G.length) { gl.viewport(0, VH, VW, VH); gl.blendFunc(gl.ONE, gl.ONE); lightUse('shape', { uV: [sx, sy, VW, VH], uFlip: -1 }); lightInst(G); }
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
  [['multiply', 0], ['color-dodge', 2], ['lighter', 1]].forEach(([op, i]) => { ctx.globalCompositeOperation = op; ctx.drawImage(cv, 0, i * VH, VW, VH, 0, 0, VW, VH); });
  ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = sm;
}

// ---------- Гроза ----------
// В дождь время от времени бьёт молния: одна-три вспышки подряд, свет с тенями по всей карте, потом гром — чем дальше молния, тем он позже и глуше.
function stormTick(dt) {
  if (!S.m.rain || S.kind === 'base') return;
  const q = S.storm || (S.storm = { next: 5 + Math.random() * 9, t: 9, far: 1, hits: [] }); q.t += dt;
  if ((q.next -= dt) > 0) return;
  q.next = 16 + Math.random() * 28; q.t = 0; q.far = Math.random(); // 0 — рядом, 1 — у горизонта
  q.hits = [[0, .75]]; if (Math.random() < .75) q.hits.push([.13 + Math.random() * .08, 1]); if (Math.random() < .35) q.hits.push([.42 + Math.random() * .15, .5]);
  SFX.thunder(q.far, .25 + q.far * 2.6);
}
function stormLight() {
  const q = S.storm; if (!q || q.t > 1.6) return 0; let v = 0;
  for (const [at, a] of q.hits) if (q.t >= at) v = Math.max(v, a * Math.exp(-(q.t - at) * 7)); v *= 1 - q.far * .5; return v < .02 ? 0 : v;
}
// простой свет: молния ослабляет темноту и подсвечивает кадр
function stormSimple() { const v = stormLight(); if (!v) return; ctx.globalCompositeOperation = 'color-dodge'; ctx.fillStyle = `rgba(120,135,165,${v * .8})`; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over'; }
