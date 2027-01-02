// Игра на телефоне: стики, кнопки, помощь в прицеливании, долгое нажатие вместо правой кнопки мыши.
// Включается, если главный указатель — палец. На компьютере TOUCH = false, и всё ниже ничего не меняет.
// Проверить на компьютере: ?touch=1 в адресе; выключить на телефоне: ?touch=0.
const TOUCH = (() => { const q = /[?&]touch=(\d)/.exec(location.search); return q ? q[1] === '1' : matchMedia('(pointer: coarse)').matches; })();

// ---------- Тексты: вместо клавиш — кнопки на экране ----------
const TOUCH_TEXT = [
  [/<p class="dim">Клик[\s\S]*?<\/p>/g, ''], // памятка про мышь под окнами: на телефоне то же самое есть в настройках
  [/\[E\] \/ ЛКМ — стукнуть/g, 'Стукнуть'], [/\[E\] рядом/g, 'Кнопка действия рядом'], [/нажми \[E\]/g, 'нажми кнопку действия'],
  [/\[(H|Бинт)\] — бинт/g, 'Нажми на бинт внизу'], [/\[X\] — бросить в сторону прицела\./g, 'Потяни за её значок внизу и отпусти, чтобы бросить.'],
  [/ или \[T\] в рейде, чтобы зарядить/g, ', чтобы зарядить. В рейде — держи кнопку перезарядки'],
  [/ЛКМ — огонь, ПКМ — прицел\./g, 'Правый стик: слегка — прицел, до края — огонь.'], [/ или клавишу E/g, ''],
  [/клик по метке — выбрать/g, 'нажми на метку, чтобы выбрать'], [/Клик по/g, 'Нажатие по'], [/Клик/g, 'Нажать'],
  [/\[(E|F|H|X|T|R|K|J|Esc|Tab|Backspace|Пробел)\] /g, ''], [/ ?\[(E|F|H|X|T|R|K|J|Esc|Tab|Backspace|Пробел)\]/g, ''],
];
const forTouch = s => TOUCH ? TOUCH_TEXT.reduce((t, [a, b]) => t.replace(a, b), s) : s;
// список управления для телефона; начало описаний то же, что в CONTROLS: по нему подсказки ищут свою кнопку (keyOf). Неразрывный пробел — чтобы название не делилось на две клавиши
const TOUCH_CONTROLS = [
  ['Движение и бой', [
    ['Левый стик', 'идти'], ['Левый стик дальше', 'бежать: уведи палец за круг. Тратит выносливость'], ['Правый стик', 'целиться: прицел сам ложится на врага рядом с линией'], ['Правый стик до края', 'стрелять'],
    ['Подержать прицел', 'на враге: перейдёт на голову, это крит'], ['Круглая стрелка', 'перезарядить; держать — сменить тип патронов'], ['Граната', 'бросить гранату: нажми или потяни в нужную сторону и отпусти. Вернул палец назад — отмена']]],
  ['Панель внизу', [
    ['Ствол', 'взять его в руки'], ['Аптечка', 'аптечка'], ['Бинт', 'лечиться тем, что нужнее: бинт, аптечка, шина']]],
  ['Мир и меню', [
    ['Рука', 'обыскать, открыть, поговорить, построить'], ['Рюкзак', 'рюкзак и снаряжение, задания, навыки'], ['Шестерёнка', 'настройки: управление и сложность'], ['Задача', 'нажми на неё, чтобы развернуть текст'], ['Рация', 'нажми на неё, чтобы закрыть']]],
  ['Вещи в окнах', [
    ['Нажать', 'надеть, использовать, переложить'], ['Держать', 'описание и меню: осмотреть, взять часть, повернуть, выкинуть'], ['Держать и тянуть', 'переложить, надеть на слот или поменять вещи местами']]],
].map(([t, L]) => [t, L.map(([k, d]) => [k.replace(/ /g, '\u00a0'), d])]);

// ---------- Размер окна ----------
// Safari при повороте и при скрытии своих панелей присылает resize со старыми размерами, а потом молчит.
// Поэтому размер берём у слоя, растянутого на всё видимое окно, и сверяем каждый кадр.
const touchSize = () => { const f = document.getElementById('fx'); return [f.clientWidth || innerWidth, f.clientHeight || innerHeight]; };
let fitKey = '';
function touchFit() {
  if (!TOUCH) return;
  const k = touchSize().join() + ',' + devicePixelRatio; if (k === fitKey) return;
  const first = !fitKey; fitKey = k; resize(); touchCell(); touchDrop(); scrollTo(0, 0);
  if (S && !first) { S.scope = 0; camera(0, true); } // герой сразу в центре нового кадра
}
// размер ячейки: чтобы колонки окна встали рядом
function touchCell() {
  const cs = getComputedStyle(document.getElementById('turn')), W = touchSize()[0] - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), s = document.body.style;
  const px = (v, a, b) => Math.floor(Math.max(a, Math.min(b, v))) + 'px'; s.setProperty('--c16', px((W - 262) / 16, 30, 44)); s.setProperty('--c12', px((W - 262) / 12, 34, 46));
}

// ---------- Стики ----------
const STICK = 46; // радиус круга на экране, px
const TC = { mx: 0, my: 0, L: null, R: null, N: null, ang: 0, ox: 40, oy: 0, tgt: null, lockT: 0, shotT: 0, hold: 0, done: false, lite: false, ft: 16, fn: 0, at: 0 }; // L — ходьба, R — прицел, N — граната; ox, oy — прицел относительно героя
const stickVec = s => { const dx = s.x - s.x0, dy = s.y - s.y0; return { d: Math.hypot(dx, dy), a: Math.atan2(dy, dx) }; };
const shootOk = () => S.kind !== 'base' || inRange();
const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)); // кратчайший поворот от a к b
const NADE_K = 1.6; // сколько точек карты в одном px протяжки гранаты

// враг рядом с линией прицела; прежняя цель держится крепче, чтобы прицел не прыгал
function touchTarget(ang) {
  const p = S.player; let best = null, bs = 1e9;
  const see = (o, x, y, cone, r) => {
    const sx = x - S.cx, sy = y - S.cy, d = Math.hypot(x - p.x, y - p.y + GUN_Y); if (d > r || sx < 2 || sy < 2 || sx > VW - 2 || sy > VH - 2) return;
    const off = Math.abs(angTo(ang, Math.atan2(y - p.y + GUN_Y, x - p.x))) * (o === TC.tgt ? 0.6 : 1), s = off + d / 1500;
    if (off < cone + Math.min(0.25, 6 / d) && s < bs) { bs = s; best = o; }
  };
  if (inRange()) for (const o of S.m.targets || []) see(o, o.x, o.y - o.cy, 0.06, 1e9);
  else for (const e of S.enemies) if (!e.dead && seen(e)) see(e, e.x, e.y - 10, 0.26, 1e9);
  if (S.chase && S.chase.bron && !S.chase.bron.out) see(S.chase.bron, S.chase.bron.x, S.chase.bron.y - 14, 0.3, 1e9);
  if (S.heli && heliUp()) see(S.heli, S.heli.x, S.heli.y - S.heli.z, 0.3, 1e9);
  if (S.train) { const Q = S.train; for (const c of Q.cars) if (!c.dead && !c.leave) see(c, c.x, c.y - 14, 0.2, 1e9); if (Q.gun && !Q.door && !Q.cars.length) see(Q.doorT ||= { x: 118.5 * T, y: 15 * T }, 118.5 * T, 15 * T, 0.2, 1e9); }
  if (S.grom && gromUp()) see(S.grom.V, S.grom.V.x, S.grom.V.y - 14, .3, 1e9);
  if (S.fl) for (const g of S.fl.mg) if (!g.dead) see(g, g.x, g.y, .2, 260);
  if (S.sn) for (const t of S.sn.trucks) if (!(t.wait > 0)) see(t, t.x, t.y - 18, 0.2, 1e9);
  if (S.cv) for (const v of S.cv.cars) if (!v.dead && v.k !== 'moto' && !(v.wait > 0)) see(v, v.x, v.y - 14, 0.2, 1e9);
  if (S.chase) for (const d of S.chase.fpv) see(d, d.x, d.y, 0.26, 1e9);
  return best;
}
function touchAimAt(x, y) { mouse.x = clamp(x - S.cx, 0, VW - 1); mouse.y = clamp(y - S.cy, 0, VH - 1); }
// каждый кадр перед расчётом героя: положение пальцев → движение, прицел, огонь
function touchTick(dt) {
  if (!TOUCH) return;
  // не тянет (в среднем меньше 32 кадров в секунду) — рисуем проще, до конца игры
  const now = performance.now(), fd = now - TC.at; TC.at = now; if (!TC.lite && fd < 200) { TC.ft += (fd - TC.ft) * 0.02; if (++TC.fn > 240 && TC.ft > 31) { TC.lite = true; resize(); } }
  const p = S.player; if (S.cx == null) return;
  if (panel || p.dead) touchDrop();
  TC.mx = TC.my = 0; let run = false;
  if (TC.L) { const v = stickVec(TC.L); if (v.d > 9) { TC.mx = Math.cos(v.a); TC.my = Math.sin(v.a); run = v.d > STICK * 1.3; } }
  keys.ShiftLeft = run;
  if (TC.R && !shootOk()) TC.R = null;
  const R = TC.R, N = TC.N, vr = R && stickVec(R), vn = N && stickVec(N);
  let tx, ty, fire = false;
  if (R) {
    TC.hold += dt; if (vr.d > 10) TC.ang = vr.a;
    const t = touchTarget(TC.ang); if (t) TC.done = false; else if (TC.tgt && TC.tgt.dead) TC.done = true; // цель убита, а палец ещё у края: не жечь патроны впустую, пока его не вернут
    if (vr.d < STICK * 0.8) TC.done = false; if (t !== TC.tgt) { TC.tgt = t; TC.lockT = 0; } else if (t && p.raise > 0.9) TC.lockT += dt;
    fire = vr.d > STICK * 0.8 && TC.hold > 0.1 && !TC.done;
    if (t && t === S.heli) { const f = Math.hypot(t.x - p.x, t.y - t.z - p.y) / (p.weapon && p.weapon.id === 'rpg' ? HL.rpgV * 0.9 : 430); tx = t.x + t.vx * f - p.x; ty = t.y - t.z + t.vy * f - p.y; }
    else if (t && t.cy != null) { tx = t.x - p.x; ty = t.y - t.cy - p.y; }
    else if (t) { tx = t.x - p.x; ty = t.y - p.y - 10 - 7 * clamp((TC.lockT - 0.5) * 4, 0, 1); } // подержал на цели — прицел поднимается на голову
    else { const far = Math.min(VW, VH * 1.3) * (0.24 + 0.16 * Math.min(1, vr.d / STICK)); tx = Math.cos(TC.ang) * far; ty = Math.sin(TC.ang) * far - GUN_Y; }
  } else {
    TC.hold = 0; TC.done = false; TC.tgt = null; TC.lockT = 0;
    if (N && vn.d > 14) { TC.ang = vn.a; const d = Math.min(150, vn.d * NADE_K); tx = Math.cos(vn.a) * d; ty = Math.sin(vn.a) * d - 8; }
    else { if (TC.mx || TC.my) TC.ang += angTo(TC.ang, Math.atan2(TC.my, TC.mx)) * Math.min(1, dt * 12); tx = Math.cos(TC.ang) * 46; ty = Math.sin(TC.ang) * 46 - GUN_Y; }
  }
  const k = 1 - Math.exp(-dt * (R || N ? 20 : 10)); TC.ox += (tx - TC.ox) * k; TC.oy += (ty - TC.oy) * k;
  touchAimAt(p.x + TC.ox, p.y + TC.oy);
  mouse.aim = !!R;
  // пока прицел доворачивается, не стреляем; одиночные повторяются сами, пока стик у края
  const on = fire && Math.abs(angTo(Math.atan2(TC.oy + GUN_Y, TC.ox), Math.atan2(ty + GUN_Y, tx))) < 0.12;
  mouse.down = on; if (on && p.cool <= 0 && S.t - TC.shotT > 0.16) { mouse.pressed = true; TC.shotT = S.t; }
}
function touchDrop() { TC.L = TC.R = TC.N = null; mouse.down = mouse.aim = false; keys.ShiftLeft = false; }
// бросок: тянул — туда, где прицел; просто нажал — в ближайшего врага, а если никого, то вперёд
function touchNade() {
  const p = S.player, N = TC.N, v = stickVec(N); TC.N = null; if (S.cx == null || p.dead) return;
  if (v.d > 14) { const d = Math.min(150, v.d * NADE_K); touchAimAt(p.x + Math.cos(v.a) * d, p.y + Math.sin(v.a) * d - 8); throwGrenade(); return; }
  if (N.far) return; // потянул и вернул — передумал
  const e = S.enemies.filter(e => !e.dead && seen(e) && dist(e, p) < 170).sort((a, b) => dist(a, p) - dist(b, p))[0];
  if (e) touchAimAt(e.x, e.y - 8); else touchAimAt(p.x + Math.cos(TC.ang) * 100, p.y + Math.sin(TC.ang) * 100 - 8);
  throwGrenade();
}
const touchPause = () => { if (!TOUCH) return false; const [w, h] = touchSize(); return h > w; }; // телефон вертикально: игра ждёт, пока повернут
const touchCross = () => !TOUCH || !!TC.R || !!(TC.N && stickVec(TC.N).d > 14); // показывать ли прицел

// на телефоне листаются сами колонки окна: запомнить прокрутку до перерисовки и вернуть после
const TSCR = '.cols, .cols > div, .rd, .dls';
function touchScroll(P) {
  if (!TOUCH) return () => {};
  const key = () => S.ui && S.ui.kind + (S.ui.id || '') + (S.ui.tab || ''), k = key(), at = P.dataset.k === k ? [...P.querySelectorAll(TSCR)].map(e => [e.scrollLeft, e.scrollTop]) : [];
  return () => { P.dataset.k = k; P.querySelectorAll(TSCR).forEach((e, i) => { if (at[i]) { e.scrollLeft = at[i][0]; e.scrollTop = at[i][1]; } }); };
}

// ---------- Кнопки поверх карты ----------
const TIC = { // значки кнопок
  hand: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11m0-6.500V4a1.5 1.5 0 0 1 3 0v7m0-5.500a1.5 1.5 0 0 1 3 0V12m0-3.500a1.5 1.5 0 0 1 3 0V15c0 4-2.5 6.5-6.5 6.5-3 0-4.5-1.2-6-3.500L4.3 13.700a1.6 1.6 0 0 1 2.6-1.800L8 13.5"/>',
  reload: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.500M19.5 3v4.500H15"/>',
  bag: '<path d="M6 9a6 6 0 0 1 12 0v10.500a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM9.5 3.500V2.800h5v.7M8.5 14h7v6.500M8.5 14v6.500M10 9.500h4"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
};
const tic = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${TIC[k]}</svg>`;
function touchHUD(it) {
  if (!TOUCH) return;
  const p = S.player, w = p.weapon, show = (el, s, run) => {
    el.classList.toggle('live', !!s); if (!s) { el.style.left = el.style.top = ''; el.firstChild.style.transform = ''; el.classList.remove('hot'); return; }
    const v = stickVec(s), d = Math.min(v.d, STICK); el.style.left = s.x0 + 'px'; el.style.top = s.y0 + 'px';
    el.firstChild.style.transform = `translate(${Math.cos(v.a) * d}px, ${Math.sin(v.a) * d}px)`; el.classList.toggle('hot', v.d > STICK * run);
  };
  show($('tL'), TC.L, 1.3); show($('tR'), TC.R, 0.8);
  $('tR').classList.toggle('hidden', !shootOk()); $('tRel').classList.toggle('hidden', !shootOk() || !w);
  $('tUse').classList.toggle('on', !!it && !p.dead);
  const a = w ? (p.reload > 0 ? '··' : inRange() ? rangeMag(w) : w.mag) + '/' + (inRange() || S.sn || WEAPONS[w.id].belt ? '∞' : invCount(SAVE.backpack, ammoOf(w))) : '', am = $('tAmmo'); if (am.textContent !== a) am.textContent = a;
  $('tRel').classList.toggle('low', !!w && p.reload <= 0 && !inRange() && w.mag <= magOf(w) / 4);
  document.body.classList.toggle('atrange', inRange());
}
function touchFull() {
  const el = document.documentElement; if (document.fullscreenElement || !el.requestFullscreen) return;
  el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); // не вышло — играем в окне браузера
}

if (TOUCH) {
  const by = id => document.getElementById(id), hud = by('hud'), cvs = by('c');
  document.documentElement.classList.add('touchpage'); document.body.classList.add('touch');
  if (!document.documentElement.requestFullscreen && !navigator.standalone) document.body.classList.add('bars'); // iPhone: полного экрана у страниц нет, панели браузера остаются
  hud.insertAdjacentHTML('beforeend', `<div id="tL" class="tstick"><i></i></div><div id="tR" class="tstick"><i></i></div>
    <button id="tUse" class="tbtn" aria-label="Действие">${tic('hand')}</button><button id="tRel" class="tbtn" aria-label="Перезарядить">${tic('reload')}<b id="tAmmo"></b></button>
    <button id="tBag" aria-label="Рюкзак">${tic('bag')}</button>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="turn"><div><i></i><p>Поверни телефон набок</p>${document.documentElement.requestFullscreen ? '<button>На весь экран</button>' : ''}</div></div>`);
  by('turn').addEventListener('click', touchFull);
  by('screen').addEventListener('click', e => { if (e.target.closest('button')) touchFull(); }); // полный экран браузер даёт только по нажатию

  // палец на карте: слева — ходьба, справа — прицел
  const S0 = e => ({ id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
  cvs.addEventListener('pointerdown', e => {
    e.preventDefault(); if (screenOn || !S || panel || S.player.dead) return;
    if (e.clientX < touchSize()[0] * 0.45) { if (!TC.L) TC.L = S0(e); } else if (!TC.R && shootOk()) { TC.R = S0(e); TC.hold = 0; }
  });
  cvs.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // iOS: без событий мыши вслед за пальцем
  addEventListener('pointermove', e => {
    for (const k of ['L', 'R', 'N']) { const s = TC[k]; if (!s || s.id !== e.pointerId) continue; s.x = e.clientX; s.y = e.clientY;
      const d = Math.hypot(s.x - s.x0, s.y - s.y0), max = STICK * 1.7; if (k === 'N') { if (d > 14) s.far = true; } else if (d > max) { s.x0 += (s.x - s.x0) * (1 - max / d); s.y0 += (s.y - s.y0) * (1 - max / d); } } // круг тянется за пальцем: назад не надо возвращаться через весь экран
  });
  const up = e => { for (const k of ['L', 'R']) if (TC[k] && TC[k].id === e.pointerId) TC[k] = null; if (TC.N && TC.N.id === e.pointerId) { if (e.type === 'pointerup' && !panel && !screenOn) touchNade(); else TC.N = null; } };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);

  const tap = (id, f) => by(id).addEventListener('pointerdown', e => { e.preventDefault(); if (screenOn || !S) return; SFX.init(); f(e); });
  tap('tUse', () => interact()); tap('tBag', () => openInv()); tap('prompt', () => interact());
  tap('obj', () => by('obj').classList.toggle('open')); tap('rpop', () => { typeSkip(); radioClose(); });
  let relT = 0; tap('tRel', () => { clearTimeout(relT); relT = setTimeout(() => { relT = 0; switchAmmo(); }, 420); });
  by('tRel').addEventListener('pointerup', () => { if (relT) { clearTimeout(relT); relT = 0; startReload(S.player); } }); by('tRel').addEventListener('pointercancel', () => { clearTimeout(relT); relT = 0; });
  // панель внизу: порядок ячеек — как в updateHUD
  const HOT = [() => setHand('weapon'), () => setHand('sling'), () => setHand('pistol'), () => startHeal(invCount(SAVE.backpack, 'medkit') ? 'medkit' : null), () => startHeal()];
  tap('hotbar', e => { const b = e.target.closest('.hk'), i = b ? [...by('hotbar').querySelectorAll('.hk')].indexOf(b) : -1; if (i < 0 || S.player.dead) return; if (HOT[i]) HOT[i](); else TC.N = S0(e); });

  // ---------- Вещи в окнах: держать — описание и меню, держать и тянуть — перенос ----------
  // Дальше работает тот же код, что и для мыши: ему отправляются события мыши
  const send = (el, type, x, y, buttons = 0) => el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons, button: type === 'contextmenu' ? 2 : 0 }));
  let hold = null; // { el, x, y, t — таймер, on — вещь уже в руке, moved }
  const holdEnd = () => { if (hold) clearTimeout(hold.t); hold = null; };
  const pan = by('panel');
  pan.addEventListener('touchstart', e => {
    if (hold && hold.on && e.touches.length > 1) { e.preventDefault(); if (drag && drag.el) dragTurn(); return; } // второй палец — повернуть вещь
    holdEnd(); const el = e.target.closest('[data-src], [data-t]'), q = e.touches[0]; if (!el || e.touches.length > 1) return;
    hold = { el, x: q.clientX, y: q.clientY, on: false, moved: false };
    hold.t = setTimeout(() => { hold.on = true; el.classList.add('held'); if (navigator.vibrate) navigator.vibrate(15); if (el.dataset.src) send(el, 'mousedown', hold.x, hold.y, 1); }, 320);
  }, { passive: false });
  addEventListener('touchmove', e => {
    if (!hold) return; const q = e.touches[0], d = Math.hypot(q.clientX - hold.x, q.clientY - hold.y);
    if (!hold.on) { if (d > 9) holdEnd(); return; } // это прокрутка
    if (e.cancelable) e.preventDefault(); if (d > 9) hold.moved = true; if (hold.moved && hold.el.dataset.src) send(window, 'mousemove', q.clientX, q.clientY, 1);
  }, { passive: false });
  addEventListener('touchend', e => {
    if (!hold) return; const h = hold; if (!h.on) { holdEnd(); return; } if (e.touches.length) return;
    e.preventDefault(); holdEnd(); document.querySelectorAll('.held').forEach(x => x.classList.remove('held')); const q = e.changedTouches[0];
    if (h.el.dataset.src) send(window, 'mouseup', q.clientX, q.clientY);
    if (!h.moved && h.el.isConnected) touchInfo(h.el, h.x, h.y);
  }, { passive: false });
  addEventListener('touchcancel', () => { if (hold && hold.on) dragEnd(); holdEnd(); });
  // описание вещи и под ним её меню
  function touchInfo(el, x, y) {
    const m = by('cmenu'), own = el.closest('[data-src]') === el; m.innerHTML = ''; m.onclick = null; ptr.x = x; ptr.y = y;
    fitAmmo(el); if (own) send(el, 'contextmenu', x, y);
    if (el.dataset.t) m.insertAdjacentHTML('afterbegin', `<div class="tinfo">${el.dataset.t}</div>`);
    if (m.childElementCount) placeMenu(x + 14, y - 30);
  }
  // меню браузера по долгому нажатию не нужно, своё открываем сами
  addEventListener('contextmenu', e => { if (e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('dblclick', e => e.preventDefault()); addEventListener('gesturestart', e => e.preventDefault()); // iOS: без увеличения страницы

  // звонок или другое приложение: музыка молчит, пока игра не на экране; палец «отпускаем»
  document.addEventListener('visibilitychange', () => { touchDrop(); if (!MUSIC.ready) return; const c = MUSIC.deck[MUSIC.d]; if (document.hidden) MUSIC.deck.forEach(k => k.el.pause()); else if (MUSIC.on && c.name && c.to === 1) c.el.play().catch(() => {}); });
  addEventListener('pointerup', () => SFX.init()); // iOS глушит звук после звонка: будим касанием
}
