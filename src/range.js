// ---------- Звуковой тир: послушать варианты звуков в самой игре и выбрать ----------
// Вход: ?test=range или кнопка «Звуковой тир» у станции «Тир» в тестовой игре (src/testsave.js). Сейв не меняется.
// Записи вариантов лежат в src/range-data.js и грузятся только при входе. Здесь же подменяются SFX.shot, impact, whiz и hit; при выходе из тира всё возвращается.
// Когда Paul выберет звуки: перенести выбранное в src/sfx.js и sfx-data.js, а этот файл и range-data.js можно удалить.
const RR_VARS = { 0: 'Сейчас', A: 'А', B: 'Б', C: 'В', T: 'Sonniss' };
const RR_SHOT = { 0: 'как в игре', A: 'живая запись и раскат', B: 'она же, но тяжелее', C: 'другие записи', T: 'плотный удар, затвор, раскат улицы' };
const RR_IMP = { 0: 'как в игре', A: 'чёткие', B: 'тяжёлые' }, RR_SUP = { 0: 'как в игре', A: 'настоящая запись с глушителем', B: 'хлопок газов и затвор', C: 'винтовка и «Де Лизл» с глушителем, у ствола' }, RR_HE = { 0: 'как в игре', A: 'плотный шлепок', B: 'мокрый', C: 'глухой и тяжёлый' }, RR_HM = { 0: 'как в игре', A: 'глухой удар в грудь', B: 'резкий и мокрый', C: 'удар и стон' }, RR_WHIZ = { 0: 'как в игре', A: 'пролёт', B: 'пролёт со свистом', C: 'хлопок' };
// оружие → [запись для А и Б, скорость, запись для В, скорость]
const RR_GUN = {
  pm: ['pm', 1, 'pm', 1], aps: ['aps', 1, 'pm', 1.06], deagle: ['m44', .9, 'pm', .74], kedr: ['smg', 1.06, 'smg', 1], bizon: ['smg', .96, 'smg', .94], mp5: ['mp5', 1, 'smg', 1.07], ump: ['c45', 1, 'smg', .87],
  ak74: ['ak', 1.06, 'ak74', 1], aks74u: ['ak', 1.14, 'ak74', 1.08], rpk: ['ak', 1.02, 'ak74', .95], akm: ['ak', .97, 'akm', 1], val: ['blk', 1, 'akm', 1.1], m16: ['ar15', 1, 'ak74', 1.12], pkm: ['mosin', 1.05, 'pkm', 1],
  sks: ['sks', 1, 'akm', 1.06], svd: ['svd', 1, 'svd', 1], mosin: ['mosin', 1, 'mosin', 1], mp133: ['m12', 1, 'shot', 1], saiga: ['moss', 1, 'shot', 1.05], toz: ['nova', 1, 'shot', .95], obrez: ['nova', .92, 'shot', .9],
};
const RR_FOES = { off: 'Нет', near: 'Вблизи', far: 'Издали', wall: 'За стеной', all: 'Все' };
const RR = { buf: {}, ready: false, pick: { shot: {}, imp: '0', whiz: '0', sup: 'A', he: 'A', hm: 'A' }, gun: 'ak74', foeGun: 'akm', foe: 'off', tab: 'guns', old: null, last: {}, gains: {} };
try { const s = JSON.parse(localStorage.getItem('efr-range') || 'null'); if (s) Object.assign(RR.pick, s); } catch (e) { /* выбора ещё нет */ }

// ---------- Карта ----------
// [подпись, что стоит, x]; цель — четыре клетки в ряд
const RR_MAT = [['Дерево', 'wood', 31], ['Металл', 'cr', 36], ['Бетон', 'wall', 41], ['Кирпич', 'brick', 46], ['Ящики', 'd_pallets', 51], ['Мешки', 'd_sandbags', 56], ['Бочки', 'barrel', 61]];
const RR_AT = { near: [37, 16], far: [5, 13], wall: [47, 23] };
function buildRange() {
  const m = newMap(92, 28, '.'), r = R(515); Object.assign(m, { name: 'Звуковой тир', tod: 'день', ambient: 0, rain: false, seed: 515, danger: 1 });
  for (let i = 0; i < 40; i++) fill(m, r() * 90 | 0, r() * 27 | 0, 2 + r() * 4 | 0, 1 + r() * 2 | 0, ',');
  blocks(m, 0, 0, 92, 1, 'wall'); blocks(m, 0, 27, 92, 1, 'wall'); blocks(m, 0, 0, 1, 28, 'wall'); blocks(m, 91, 0, 1, 28, 'wall');
  for (const [, b, x] of RR_MAT) if (BLK[b]) blocks(m, x, 6, 4, 2, b); else for (const d of [0, 1, 2, 3]) obj(m, b === 'barrel' ? 'barrel' : 'decor', x + d, 7, b === 'barrel' ? { v: 0 } : { spr: b });
  blocks(m, 43, 19, 9, 1, 'brick'); // за этой стеной стоит третий стрелок
  m.start = { x: 46 * T, y: 13 * T };
  return m;
}
function rrSetup() {
  S.rr = { foes: {} }; S.player.aim = -Math.PI / 2; S.brief = { done: true, L: [] };
  for (const k in RR_AT) { const e = mkEnemy({ tx: RR_AT[k][0], ty: RR_AT[k][1], w: RR.foeGun }, 'range'); e.hp = e.max = 1e9; e.where = k; e.cool = .5 + Math.random(); e.left = 0; S.rr.foes[k] = e; S.enemies.push(e); }
  rrGun(RR.gun); rrFoeGun(RR.foeGun);
  rrHook(); rrPanel(); rrLoad();
}
function rrStart() {
  if (!TEST) { writeSave = () => {}; SAVE = JSON.parse(JSON.stringify(SAVE)); SAVE.prologue = true; }
  hideScreen(); startScene('raid', { loc: 'range' });
}
// зовётся из startScene перед любой сценой
function rrLeave() {
  const el = $('rrp'); if (el) el.remove(); if (RR.old) { Object.assign(SFX, RR.old); RR.old = null; }
}
// глушитель, который подходит этому стволу в игре; у «Вала» он встроен
function rrSup(id) { return Object.keys(ITEMS).find(k => ITEMS[k].fam === 'sup' && modFits(id, k)); }
function rrMods(id, on) { const k = on && rrSup(id); return k ? { [ITEMS[k].slot]: k } : {}; }
function rrGun(id) { RR.gun = id; S.rr.gun = { id, mods: rrMods(id, RR.sup) }; S.rr.gun.mag = magOf(S.rr.gun); syncHand(); S.player.reload = S.player.raise = 0; }
function rrFoeGun(id) { RR.foeGun = id; for (const e of Object.values(S.rr.foes)) { e.weapon = { id, mods: rrMods(id, RR.fsup) }; e.weapon.mag = magOf(e.weapon); e.left = 0; } }

// ---------- Стрелки ----------
function updateRR(dt) { const p = S.player; S.timer = 3600; p.food = p.water = 100; p.hp = p.max; p.bleed = false; }
function rrFoe(e, dt) {
  const p = S.player, on = RR.foe === 'all' || RR.foe === e.where, wd = WEAPONS[e.weapon.id], toP = Math.atan2(p.y - e.y, p.x - e.x);
  turnTo(e, toP, dt); raiseTo(e, on, dt); if (!on) { e.left = 0; return; }
  if (e.cool > 0) return;
  if (!e.left) e.left = wd.auto ? 3 + Math.random() * 3 | 0 : 1 + Math.random() * 2 | 0;
  // темп — как у врагов в игре (updateEnemy): очередь в 1.4 раза реже, чем у героя
  // большинство пуль проходит рядом с героем: так слышно и выстрел, и пролёт
  const d = dist(e, p), side = (Math.random() < .5 ? -1 : 1) * (6 + Math.random() * 12);
  e.aim = toP; fire(e, toP + Math.atan2(Math.random() < .2 ? 0 : side, d), Object.assign({}, wd, { life: 4 }), wd.pellets > 1 ? .06 : .004);
  e.cool = --e.left ? Math.max(e.cool, -.02) + (wd.auto ? wd.rate * 1.4 : wd.rate * 2.5 + Math.random() * .5) : 1.4 + Math.random() * 1.2;
}

// ---------- Звук ----------
function rrLoad() {
  if (RR.ready || RR.busy) return; RR.busy = true;
  const s = document.createElement('script'); s.src = 'src/range-data.js?v=' + (document.querySelector('script[src*="game.js"]').src.split('v=')[1] || ''); s.onerror = () => { RR.busy = false; RR.err = true; rrPanel(); };
  const next = (n, f) => () => { const q = document.createElement('script'); q.src = s.src.replace('range-data', n); q.onerror = s.onerror; q.onload = f; document.head.appendChild(q); };
  s.onload = () => next('range-tark', next('range-extra', next('range-sonniss', decode)))();
  const decode = async () => {
    SFX.init(); // до первого щелчка браузер держит звук на паузе, но раскодировать записи уже можно
    await Promise.all(Object.keys(RANGE_DATA).map(k => { const b = atob(RANGE_DATA[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      return SFX.ac.decodeAudioData(u.buffer).then(buf => { const d = buf.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .02) i++; RR.buf[k] = { b: buf, at: Math.max(0, i / buf.sampleRate - .001) }; }); }));
    RR.ready = true; if (S.rr) rrPanel();
  };
  document.head.appendChild(s);
}
// громкость начала записи: варианты подгоняются под нынешний звук, чтобы не выигрывал тот, что просто громче
function rrLoud(B) { if (B.l) return B.l; const d = B.b.getChannelData(0), a = B.at * B.b.sampleRate | 0, n = Math.min(d.length - a, .25 * B.b.sampleRate | 0); let s = 0; for (let i = 0; i < n; i++) s += d[a + i] * d[a + i]; return B.l = Math.sqrt(s / n); }
// «Sonniss»: громкость по калибру, а не по нынешнему звуку. Плотная запись при равной громкости казалась бы слабее
const RR_LOUD = { pistol: .11, smg: .115, ar: .155, rifle: .185, mg: .17, shotgun: .18, val: .11, deagle: .155, akm: .165 };
function rrGain(id, v) {
  const key = id + v; if (RR.gains[key]) return RR.gains[key];
  const [n, , vol] = GUN_SND[id], now = SFX.buf[n + 0], G = RR_GUN[id]; if (!now) return .6;
  if (v === 'T') return RR.gains[key] = Math.min(1.6, (RR_LOUD[id] || RR_LOUD[WEAPONS[id].cls]) / rrLoud(RR.buf[`t_${id}_n0`]));
  const nw = v === 'C' ? rrLoud(RR.buf[G[2] + '_f0']) : Math.hypot(rrLoud(RR.buf[G[0] + '_n0']), .6 * rrLoud(RR.buf[G[0] + '_m0'])) * (v === 'B' ? 1.15 : 1);
  return RR.gains[key] = clamp(rrLoud(now) * vol / nw, .2, 1.25);
}
// случайная запись из набора, не та же, что в прошлый раз
function rrTake(base) { let n = 0; while (RR.buf[base + n]) n++; let i = Math.random() * n | 0; if (n > 1 && i === RR.last[base]) i = (i + 1) % n; RR.last[base] = i; return RR.buf[base + i]; }
function rrPlay(B, vol, o = {}) {
  const a = SFX.ac; if (!a || !B || vol < .004) return null;
  const t = o.at || a.currentTime, s = a.createBufferSource(), g = a.createGain(); let q = s; s.buffer = B.b; s.playbackRate.value = o.rate || 1; g.gain.setValueAtTime(vol, t);
  for (const [type, f] of [['lowpass', o.lp], ['highpass', o.hp]]) if (f) { const k = a.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = .5; q.connect(k); q = k; }
  q.connect(g); SFX.out(g, o.pan || 0, SFX.bus); s.start(t, B.at); if (o.cut) { g.gain.setTargetAtTime(0, t + o.cut * .3, o.cut * .25); s.stop(t + o.cut * 2); } return g;
}
const rrCur = id => RR.pick.shot[id] || 'T'; // пока не выбрано, звучит новый вариант
function rrShot(id, h, quiet = 1) {
  if (quiet < 1 && RR.ready && RR.pick.sup !== '0' && RR.buf[`sa_${id}_n0`]) return rrQuiet(id, h);
  const v = rrCur(id), G = RR_GUN[id]; if (v === '0' || !RR.ready || !G) return RR.old.shot.call(SFX, id, h, quiet);
  const n = h ? h.v : 1; if (n <= 0) return;
  const C = v === 'C', r0 = v === 'T' ? .996 + Math.random() * .008 : .985 + Math.random() * .03, vol = .85 * rrGain(id, v), r = (C ? G[3] : G[1]) * (.985 + Math.random() * .03), pan = h ? h.pan : 0, muff = h && h.muff, out = [];
  if (v === 'T') {
    const at = rrWhen(h ? 'foe' + Math.round(pan * 4) : 'me', id), q = quiet < 1, k = 't_' + id, tail = RANGE_TAIL[id], far = h ? 1 - n : 0;
    if (q) { rrPlay(rrTake(k + '_n'), vol * .5 * (h ? .7 * n * n + .1 * n : 1), { rate: r0, at, pan, lp: muff ? 1200 : 4200, cut: .22 }); rrPlay(rrTake(k + '_t'), vol * .12 * n, { rate: r0, at, pan, lp: 1500 }); SFX.play('bolt', vol * .2 * n * n, { rate: 1.6, pan, cut: .12 }); return; }
    // вблизи — удар и раскат, с расстоянием удар уступает записи издали; за стеной остаётся глухой раскат
    const hit = rrPlay(rrTake(k + '_n'), vol * (h ? .75 * n * n * n * (muff ? .3 : 1) : 1), { rate: r0, at, pan, lp: h ? muff ? 1100 : 4000 + 16000 * n * n : 0 });
    const ring = h ? rrPlay(rrTake(k + '_x'), vol * (.04 + .66 * n) * (muff ? .6 : 1) * Math.min(1, n * 5) * Math.min(1, .6 + far * .5), { rate: r0, at, pan: pan * .8, lp: muff ? 900 : 3500 + 12000 * n }) : rrPlay(rrTake(k + '_t'), vol * tail, { rate: r0, at });
    rrChoke(h ? 'foe' + Math.round(pan * 4) : 'me', [[hit, .07], [ring, .14]], WEAPONS[id].auto, at); return;
  }
  if (quiet < 1) { rrPlay(rrTake(C ? G[2] + '_f' : G[0] + '_n'), vol * .5 * (h ? .6 * n * n + .12 * n : 1), { rate: r * 1.1, pan, lp: muff ? 1200 : 3200, cut: .09 }); SFX.play('bolt', vol * .22 * n * n, { rate: 1.5, pan, cut: .12 }); return; }
  if (C) out.push(rrPlay(rrTake(G[2] + '_f'), vol * (h ? .6 * n * n + .15 * n : 1), { rate: r, pan, lp: h ? muff ? 1500 : 2500 + 16000 * n * n : 0 }));
  else {
    // чужой выстрел: удар у ствола с расстоянием уходит быстро, раскат — медленно; за стеной удара почти нет
    const B = v === 'B', k = B ? .92 : 1, near = h ? .65 * n * n * (muff ? .35 : 1) : B ? .9 : 1, far = h ? .5 * n * (.35 + .65 * n) : B ? .85 : .6;
    out.push(rrPlay(rrTake(G[0] + '_n'), vol * near, { rate: r * k, pan, hp: B ? 90 : 0, lp: h ? muff ? 1300 : 3000 + 17000 * n * n : 0 }));
    out.push(rrPlay(rrTake(G[0] + '_m'), vol * far, { rate: r * (B ? .88 : 1), pan: pan * .7, lp: h ? muff ? 1100 : 2500 + 14000 * n : 0 }));
    if (B) out.push(rrPlay(rrTake(G[0] + '_m'), vol * 1.1 * far, { rate: .72 * r, pan: pan * .5, lp: 170 }));
  }
  // в очереди раскат прошлого выстрела гаснет под новым, иначе всё сливается в гул
  rrChoke(h ? 'foe' + Math.round(pan * 4) : 'me', out.map(g => [g, .09]), WEAPONS[id].auto);
}
// выстрел с глушителем: вблизи хлопок и затвор, с расстоянием быстро теряется
const RR_QLOUD = { ar: .07, rifle: .075, pistol: .052, smg: .05, val: .05 };
function rrQuiet(id, h) {
  const n = h ? h.v : 1; if (n <= 0) return; let k = `s${RR.pick.sup.toLowerCase()}_${id}_n`; if (!RR.buf[k + 0]) k = `sa_${id}_n`; const key = h ? 'foe' + Math.round(h.pan * 4) : 'me', at = rrWhen(key, id), K = 'q' + k;
  const g = RR.gains[K] || (RR.gains[K] = Math.min(1, .85 * (RR_QLOUD[id] || RR_QLOUD[WEAPONS[id].cls]) / rrLoud(RR.buf[k + 0])));
  rrChoke(key, [[rrPlay(rrTake(k), g * (h ? .8 * n * n + .1 * n : 1), { rate: .996 + Math.random() * .008, at, pan: h ? h.pan : 0, lp: h ? h.muff ? 1200 : 3500 + 15000 * n * n : 0 }), .05]], WEAPONS[id].auto, at);
}
// попадание по телу: свой звук у врага (с расстоянием тише) и у героя
function rrHit(c) {
  const me = !c || c === S.player, v = RR.pick[me ? 'hm' : 'he']; if (v === '0' || !RR.ready) return RR.old.hit.call(SFX, c);
  if (!SFX.rare(me ? 'hitm' : 'hite', .045)) return;
  const h = me ? { v: 1, pan: 0 } : hear(c.x, c.y, 520); rrPlay(rrTake(`h_${me ? 'm' : 'e'}${v.toLowerCase()}`), me ? .85 : .75 * h.v ** 1.3, { pan: h.pan, rate: .94 + Math.random() * .12, lp: h.muff ? 1700 : 0 });
  if (me && v === 'C' && SFX.rare('oof', 1.1)) rrPlay(rrTake('h_oof'), .3, { rate: .95 + Math.random() * .08, at: SFX.ac.currentTime + .05 });
}
// приглушить то, что ещё звучит от прошлого выстрела: L — [звук, за сколько секунд гаснет]
function rrChoke(key, L, auto, at) { const t = at || SFX.ac.currentTime; for (const [g, k] of RR.last[key] || []) if (g) g.gain.setTargetAtTime(0, t + .01, auto ? k : .3); RR.last[key] = L; }
// Когда звучать выстрелу очереди: игра стреляет на границе кадра, и промежутки гуляют на 10–20 мс. Здесь они ровные, по темпу оружия
function rrWhen(key, id) { const t = SFX.ac.currentTime, W = WEAPONS[id], K = 'w' + key, was = RR.last[K], next = was && was.id === id ? was.t + W.rate * (key === 'me' ? 1 : 1.4) : 0; const i = W.auto && Math.abs(t - next) < .035 ? next : t; RR.last[K] = { id, t: i }; return W.auto ? Math.max(t, i + .016) : t; }
function rrImpact(mat, h) {
  const v = RR.pick.imp; if (v === '0' || !RR.ready) return RR.old.impact.call(SFX, mat, h);
  if (h.v <= 0 || !SFX.rare(mat, .035)) return;
  rrPlay(rrTake(v.toLowerCase() + '_' + mat), { stone: .75, metal: .6, wood: .8, dirt: .7, flesh: .7 }[mat] * h.v * h.v, { pan: h.pan, rate: .9 + Math.random() * .22, lp: h.muff ? 1700 : 0 });
}
function rrWhiz(pan) {
  const v = RR.pick.whiz; if (v === '0' || !RR.ready) return RR.old.whiz.call(SFX, pan);
  if (SFX.rare('whiz', .06)) rrPlay(rrTake(v.toLowerCase() + '_whiz'), .6, { pan, rate: .92 + Math.random() * .2 });
}
function rrHook() {
  if (RR.old) return; RR.old = { shot: SFX.shot, impact: SFX.impact, whiz: SFX.whiz, hit: SFX.hit };
  Object.assign(SFX, { shot: rrShot, impact: rrImpact, whiz: rrWhiz, hit: rrHit });
}

// ---------- Панель ----------
function rrSave() { try { localStorage.setItem('efr-range', JSON.stringify(RR.pick)); } catch (e) { /* без памяти браузера выбор живёт до перезагрузки */ } rrPanel(); }
function rrStep(id, d) { const L = Object.keys(RR_GUN); return L[(L.indexOf(id) + d + L.length) % L.length]; }
function rrPanel() {
  let el = $('rrp'); if (!el) {
    el = document.createElement('div'); el.id = 'rrp'; document.body.appendChild(el);
    el.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); SFX.init(); });
    el.addEventListener('click', e => { const b = e.target.closest('[data-rr]'); if (b) rrAct(...b.dataset.rr.split(':')); });
  }
  const row = (act, V, cur) => `<div class="rrb">${Object.keys(V).map(v => `<button data-rr="${act}:${v}" class="${cur === v ? 'on' : ''}">${act === 'foe' ? V[v] : RR_VARS[v]}</button>`).join('')}</div>${act === 'foe' ? '' : `<i>${V[cur]}</i>`}`;
  const gun = (act, id) => `<div class="rrg"><button data-rr="${act}:-1">◄</button><b>${ITEMS[id].name}</b><button data-rr="${act}:1">►</button></div>`, done = Object.keys(RR_GUN).filter(id => RR.pick.shot[id]).length, cur = rrCur;
  const sup = (act, id, on) => WEAPONS[id].quiet ? '<i>глушитель встроен, звук выбирай ниже</i>' : rrSup(id) ? `<button class="rrw${on ? ' on' : ''}" data-rr="${act}:x">${on ? 'Глушитель надет, снять' : 'Надеть глушитель'}</button>` : '<i>глушитель на него не ставится</i>';
  el.innerHTML = `<h3>Звуковой тир</h3>${RR.err ? '<p>Записи не загрузились, обнови страницу.</p>' : RR.ready ? '' : '<p>Загружаю записи…</p>'}
    <div class="rrb">${[['guns', 'Выстрелы'], ['hits', 'Попадания']].map(([t, n]) => `<button data-rr="tab:${t}" class="${RR.tab === t ? 'on' : ''}">${n}</button>`).join('')}</div>${RR.tab === 'guns' ? `
    <h4>Моё оружие <small>колесо мыши</small></h4>${gun('gun', RR.gun)}<h4>Его выстрел <small>клавиши 1–5</small></h4>${row('shot', RR_SHOT, cur(RR.gun))}${sup('sup', RR.gun, RR.sup)}<button class="rrw" data-rr="all">Этот вариант всему оружию</button>
    <h4>В меня стреляют</h4>${row('foe', RR_FOES, RR.foe)}${gun('fgun', RR.foeGun)}${row('fshot', RR_SHOT, cur(RR.foeGun))}${sup('fsup', RR.foeGun, RR.fsup)}
    <h4>Звук глушителя</h4>${row('qs', RR_SUP, RR.pick.sup)}` : `
    <h4>В меня стреляют</h4>${row('foe', RR_FOES, RR.foe)}
    <h4>Попадание по врагу <small>стреляй по стрелкам</small></h4>${row('he', RR_HE, RR.pick.he)}<h4>Попадание по мне</h4>${row('hm', RR_HM, RR.pick.hm)}
    <h4>Попадания в предметы</h4>${row('imp', RR_IMP, RR.pick.imp)}<h4>Пули мимо меня</h4>${row('whiz', RR_WHIZ, RR.pick.whiz)}`}
    <p class="sv">Выбор сохраняется сам: ${done} из ${Object.keys(RR_GUN).length}</p><div class="rrb end"><button data-rr="exit">На базу</button></div>`;
  rrFit();
}
// панель видна целиком в любом окне: не влезла по высоте — уменьшается, прокрутки нет
function rrFit() { const el = $('rrp'); if (!el) return; el.style.zoom = ''; const b = el.getBoundingClientRect().bottom, k = (innerHeight - 6) / b; if (k < 1) el.style.zoom = UI * k; }
addEventListener('resize', rrFit);
function rrAct(a, v) {
  if (!S.rr) return; const P = RR.pick; if (a === 'tab') { RR.tab = v; rrPanel(); return; }
  if (a === 'gun') { rrGun(rrStep(RR.gun, +v)); rrPanel(); } else if (a === 'fgun') { rrFoeGun(rrStep(RR.foeGun, +v)); rrPanel(); } else if (a === 'foe') { RR.foe = v; rrPanel(); }
  else if (a === 'shot') { P.shot[RR.gun] = v; rrSave(); } else if (a === 'fshot') { P.shot[RR.foeGun] = v; rrSave(); } else if (a === 'all') { const k = rrCur(RR.gun); for (const id in RR_GUN) P.shot[id] = k; rrSave(); }
  else if (a === 'sup') { RR.sup = !RR.sup; rrGun(RR.gun); rrPanel(); } else if (a === 'fsup') { RR.fsup = !RR.fsup; rrFoeGun(RR.foeGun); rrPanel(); } else if (a === 'qs') { P.sup = v; rrSave(); }
  else if (a === 'imp' || a === 'whiz' || a === 'he' || a === 'hm') { P[a] = v; rrSave(); }
  else if (a === 'exit') startScene('base');
}
function rrKey(code) { const v = { Digit1: '0', Digit2: 'A', Digit3: 'B', Digit4: 'C', Digit5: 'T' }[code]; if (!v) return false; rrAct('shot', v); return true; }
addEventListener('wheel', e => { if (S && S.rr && !screenOn && !S.ui && e.deltaY && !(e.target.closest && e.target.closest('#rrp'))) rrAct('gun', e.deltaY > 0 ? 1 : -1); });
// подписи под целями
function rrMarks(sx, sy) {
  ctx.save(); ctx.font = '8px "PT Mono", monospace'; ctx.textAlign = 'center';
  for (const [n, , x] of RR_MAT) { const X = Math.round((x + 2) * T - sx), Y = Math.round(9.4 * T - sy), w = ctx.measureText(n).width + 6; ctx.fillStyle = 'rgba(9,12,15,.75)'; ctx.fillRect(X - w / 2, Y - 7, w, 10); ctx.fillStyle = '#efe6c4'; ctx.fillText(n, X, Y); }
  ctx.restore();
}
