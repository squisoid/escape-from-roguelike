// ---------- Звук: записи настоящего оружия (src/sfx-data.js) и немного синтеза (WebAudio) ----------
// Авторы и лицензии — SFX_CREDITS и CREDITS.md. Пока записи не раскодировались, играет запасной синтез.
const SFX_CREDITS = [
  ['Выстрелы', 'GDC Game Audio Bundles', 'Sonniss.com: FLYSOUND, Pole Position Production, Dramatic Cat', 'Sonniss GDC'],
  ['Выстрелы', 'The Free Firearm Sound Library', 'Ben Jaszczak и команда (opengameart.org)', 'CC0'],
  ['Выстрелы', 'AK-74U; Real M16; Real Colt 45 M1911; Maxim machinegun', 'duesto; Carmelomike; poissonmort (freesound.org)', 'CC BY'],
  ['Перезарядка', 'Gun reload sounds', 'SpringySpringo, zer0_sol (opengameart.org)', 'CC0'],
  ['Попадания, глушители', 'freesound.org', 'список авторов — CREDITS.md', 'CC0, CC BY'],
  ['Предметы', '100 CC0 SFX, 25 CC0 bang SFX', 'rubberduck (opengameart.org)', 'CC0'],
  ['Гильзы, помпа', 'Real Foley SFX', 'Sound effects by DailySounds (dailysounds.org)', 'CC BY 4.0'],
  ['Гром', 'Thunder, Very Close, Rain, 01', 'InspectorJ, www.jshaw.co.uk (opengameart.org)', 'CC BY 3.0'],
  ['Дальний гром', 'Rain, long thunder', 'opengameart.org', 'CC0'],
  ['Сирена', 'Air Raid Siren Alarm', 'Poligonstudio (freesound.org)', 'CC0'],
  ['Взрыв', '2 High Quality Explosions', 'Michel Baradari (opengameart.org)', 'CC BY 3.0'],
];
// оружие → запись, скорость (ниже 1 — басовитее), громкость. Записан тот же ствол или ближайший по патрону
const GUN_SND = {
  pm: ['pm', 1, .75], aps: ['aps', 1, .75], kedr: ['smg', 1, .75], ak74: ['ak', 1, .95], akm: ['akm', 1, 1], rpk: ['ak', .95, 1],
  sks: ['sks', 1, 1], svd: ['svd', 1, 1.05], mp133: ['pump', 1, 1.05], toz: ['dbl', 1, 1.05],
  obrez: ['dbl', 1.05, 1.1], aks74u: ['ak', 1.05, .95], bizon: ['smg', .95, .75], mosin: ['svd', 1, 1.05], saiga: ['pump', 1.04, 1.05], val: ['ak', .9, .9], pkm: ['akm', .95, 1.05],
  m16: ['ar15', 1, .95], deagle: ['m44', 1, .95], mp5: ['aps', 1, .75], ump: ['c45', 1, .75], utes: ['akm', .78, 1.1],
};
const SIREN_LOOP = 13.34; // виток сирены в секундах (tools/cut_siren.py)
const SFX = {
  ac: null, nb: null, ambG: null, buf: {}, bus: null, rev: null, last: {},
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    try {
      const a = this.ac = new (window.AudioContext || window.webkitAudioContext)(), n = a.sampleRate;
      this.nb = a.createBuffer(1, n, n); const d = this.nb.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = a.createBufferSource(), f = a.createBiquadFilter(); this.ambG = a.createGain();
      s.buffer = this.nb; s.loop = true; f.type = 'lowpass'; f.frequency.value = 900; this.ambG.gain.value = 0.03;
      s.connect(f).connect(this.ambG).connect(a.destination); s.start();
      // выстрелы и взрывы идут через общий ограничитель: очередь из нескольких стволов не хрипит
      const c = a.createDynamicsCompressor(); c.threshold.value = -6; c.ratio.value = 12; c.attack.value = 0.001; c.release.value = 0.15;
      this.bus = a.createGain(); this.bus.gain.value = 0.72; this.bus.connect(c).connect(a.destination);
      // эхо улицы: затухающий шум вместо записи помещения
      const L = n * 1.3 | 0, ir = a.createBuffer(2, L, n);
      for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < L; i++) { const t = i / L; lp += ((Math.random() * 2 - 1) - lp) * (0.35 - 0.28 * t); q[i] = t < 0.025 ? 0 : lp * Math.pow(1 - t, 3.2); } }
      this.rev = a.createConvolver(); this.rev.buffer = ir; this.rev.connect(this.bus);
      this.load();
      MUSIC.boot();
    } catch (e) { this.ac = null; }
  },
  load() {
    for (const k in SFX_DATA) {
      const b = atob(SFX_DATA[k]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
      this.ac.decodeAudioData(u.buffer, buf => { // MP3 добавляет тишину в начало — её пропускаем, иначе выстрел запаздывает
        const d = buf.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.02) i++;
        this.buf[k] = { b: buf, at: Math.max(0, i / buf.sampleRate - 0.001) };
      }, () => {});
    }
  },
  // запись по имени; o: pan, rate, lp — срез верхов в Гц, echo — доля эха, cut — оборвать через N секунд, wait — задержка, bus — через ограничитель
  play(name, vol, o = {}) {
    const a = this.ac, B = this.buf[name]; if (!a || !B) return false; if (vol < 0.004) return true;
    const t = a.currentTime + (o.wait || 0), s = a.createBufferSource(), g = a.createGain(); let q = s;
    s.buffer = B.b; s.playbackRate.value = o.rate || 1; g.gain.setValueAtTime(vol, t);
    if (o.cut) { g.gain.setTargetAtTime(0, t + o.cut * 0.3, o.cut * 0.25); }
    if (o.lp) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.5; s.connect(f); q = f; }
    q.connect(g); this.out(g, o.pan || 0, o.bus && this.bus);
    if (o.echo) { const e = a.createGain(); e.gain.value = o.echo; g.connect(e).connect(this.rev); }
    s.start(t, B.at); if (o.cut) s.stop(t + o.cut * 2); return g;
  },
  // не чаще раза в gap секунд: дробь не должна звучать семью щелчками сразу
  rare(key, gap) { const t = this.ac ? this.ac.currentTime : 0; if (t - (this.last[key] ?? -9) < gap) return false; this.last[key] = t; return true; },
  noise(dur, freq, vol, type = 'lowpass', q = 1, pan = 0) {
    const a = this.ac; if (!a || vol < 0.01) return;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = this.nb; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    s.connect(f).connect(g); this.out(g, pan); s.start(0, Math.random() * 0.5); s.stop(a.currentTime + dur);
  },
  // вывод с панорамой: pan −1 слева, +1 справа
  out(node, pan, to) { const a = this.ac; to = to || a.destination; if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); node.connect(p).connect(to); } else node.connect(to); },
  tone(f0, dur, vol, type = 'sine', f1, pan = 0) {
    const a = this.ac; if (!a) return;
    const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, a.currentTime);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g); this.out(g, pan); o.start(); o.stop(a.currentTime + dur);
  },
  // выстрел: h — слышимость из hear() (нет — стреляет игрок), quiet < 1 — глушитель, c — кто стреляет
  shot(id, h, quiet = 1, c) {
    if (quiet < 1 ? this.hush(id, h, c) : this.gun(id, h, quiet, c)) return;
    const [n, rate, vol] = GUN_SND[id] || GUN_SND.akm, near = h ? h.v : 1, v = (h ? 0.6 * near * near + 0.12 * near : 0.85) * vol, pan = h ? h.pan : 0;
    if (h && near <= 0) return;
    const r = rate * (0.99 + Math.random() * 0.02), name = n + (Math.random() * 2 | 0);
    const lp = h ? (h.muff ? 1700 : 3500 + 16000 * near * near) : 0; // чем дальше и глуше, тем меньше верхов
    if (quiet < 1) { // глушитель: хлопок без верхов и лязг затвора
      if (this.play(name, v * 0.5, { rate: r * 1.1, pan, lp: Math.min(lp || 1e5, 3200), cut: 0.09, bus: true })) { this.play('bolt', v * 0.22, { rate: 1.5, pan, lp: lp || 0, cut: 0.12 }); return; }
    } else {
      const g = this.play(name, v * Math.min(1.15, quiet), { rate: r, pan, lp, echo: h ? 0.06 + 0.14 * (1 - near) : 0, bus: true });
      if (g) { // очередь: хвост прошлого выстрела гаснет под новым, иначе они сливаются в гул
        if (!h) { const o = this.lastShot, t = this.ac.currentTime; if (o && o.gain) o.gain.setTargetAtTime(0, t + 0.01, 0.04); this.lastShot = g; }
        return;
      }
    }
    const k = { pm: 0, aps: 0, kedr: 0, mp133: 2, toz: 2, obrez: 2, saiga: 2, bizon: 0, mp5: 0, ump: 0, deagle: 0 }[id] ?? 1; // записи ещё не готовы
    this.noise([0.16, 0.22, 0.35][k], [2400, 1600, 900][k] * (h && h.muff ? 0.3 : 1), v * quiet, 'lowpass', 1, pan); this.tone(130, 0.12, v * quiet * 0.5, 'sine', 40, pan);
  },
  // выстрел из двух записей: вблизи удар (g_<ствол>) и раскат улицы (_t), с расстоянием удар уступает записи издали (_x)
  gun(id, h, loud, c) {
    const k = id === 'utes' ? 'pkm' : id, M = GUN_MIX[k], n = h ? h.v : 1; if (!this.ac || !M || !this.buf['g_' + k]) return false; if (n <= 0) return true;
    const own = c || (h ? 'x' + id : 'me'), at = this.beat(own, id, h ? c && c.ally ? 1.3 : 1.4 : 1), wait = at - this.ac.currentTime, rate = (.996 + Math.random() * .008) * (id === 'utes' ? .8 : 1);
    const v = M[0] * Math.min(1.15, loud), pan = h ? h.pan : 0, muff = h && h.muff, o = { wait, rate, bus: true };
    const hit = this.play('g_' + k, v * (h ? .75 * n * n * n * (muff ? .3 : 1) : 1), { ...o, pan, lp: h ? muff ? 1100 : 4000 + 16000 * n * n : 0 });
    const ring = h ? this.play(`g_${M[2]}_x`, v * (.04 + .66 * n) * (muff ? .6 : 1) * Math.min(1, n * 5) * Math.min(1, .6 + (1 - n) * .5), { ...o, pan: pan * .8, lp: muff ? 900 : 3500 + 12000 * n }) : this.play(`g_${k}_t`, v * M[1], o);
    // в очереди прошлый выстрел гаснет под новым, иначе всё сливается в гул
    const W = this.was.get(own), auto = (WEAPONS[id] || {}).auto; for (const [g, s] of W.ring || []) if (g && g.gain) g.gain.setTargetAtTime(0, at + .01, auto ? s : .3); W.ring = [[hit, .07], [ring, .14]]; return true;
  },
  // с глушителем: хлопок и затвор одной записью, с расстоянием быстро теряется
  hush(id, h, c) {
    const V = GUN_QUIET[id], n = h ? h.v : 1; if (!this.ac || !V || !this.buf['q_' + id]) return false; if (n <= 0) return true;
    const own = c || (h ? 'x' + id : 'me'), at = this.beat(own, id, h ? c && c.ally ? 1.3 : 1.4 : 1);
    const g = this.play('q_' + id, V * (h ? .8 * n * n + .1 * n : 1), { wait: at - this.ac.currentTime, rate: .996 + Math.random() * .008, pan: h ? h.pan : 0, lp: h ? h.muff ? 1200 : 3500 + 15000 * n * n : 0, bus: true });
    const W = this.was.get(own), auto = (WEAPONS[id] || {}).auto; for (const [o] of W.ring || []) if (o && o.gain) o.gain.setTargetAtTime(0, at + .01, auto ? .05 : .3); W.ring = [[g, .05]]; return true;
  },
  was: new Map(),
  // Когда звучать выстрелу очереди: игра стреляет на границе кадра, и промежутки гуляют на 10–20 мс.
  // Здесь звук идёт ровным шагом, который сам подстраивается под настоящий темп стрельбы
  beat(own, id, slow) {
    const t = this.ac.currentTime, W = WEAPONS[id], p = this.was.get(own); let at = t, per = W ? W.rate * slow + .006 : 0;
    if (p && p.id === id && W && W.auto) { const next = p.t + p.per, e = t + .01 - next; if (Math.abs(e) < .035) { at = Math.max(t, next + e * .15); per = p.per + e * .12; } }
    if (!p && this.was.size > 60) this.was.clear(); // стрелки прошлых вылазок не копятся
    this.was.set(own, { id, t: at, per, ring: p && p.ring }); return at;
  },
  boom(h) {
    const v = h ? h.v : 1, o = { pan: h ? h.pan : 0, lp: h && h.muff ? 700 : 0, echo: 0.35, bus: true };
    if (!this.play('boom0', 0.85 * v, o)) this.noise(0.5, 700, 0.6 * v); else this.play('boom1', 0.5 * v, { ...o, rate: 0.85 });
    this.tone(70, 0.5, 0.35 * v, 'sine', 28);
  },
  // гром: far 0 — рядом, 1 — у горизонта; wait — через сколько секунд после вспышки
  thunder(far, wait) {
    const near = far < .4, v = near ? .75 - far * .5 : .5 - far * .25, o = { wait, pan: Math.random() * 1.2 - .6, rate: .88 + Math.random() * .2, lp: 9000 - far * 7600, bus: true };
    this.play(near ? 'thun0' : 'thun1', v, o);
  },
  // сирена тревоги: запись по кругу. Звать каждый кадр, пока воет: перестали (пауза, конец миссии, смерть) — сама затихает
  siren(vol) {
    const a = this.ac, B = this.buf.siren; if (!a || !B) return; const t = a.currentTime;
    if (!this.wail) { const s = a.createBufferSource(), g = a.createGain(); s.buffer = B.b; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + SIREN_LOOP; g.gain.value = 0; s.connect(g).connect(a.destination); s.start(t, B.at); this.wail = { s, g, t: -1 }; }
    const W = this.wail; if (t - W.t < .1) return; W.t = t;
    W.g.gain.cancelScheduledValues(t); W.g.gain.setTargetAtTime(vol, t, .25); W.g.gain.setTargetAtTime(0, t + .4, .25);
    clearTimeout(W.off); W.off = setTimeout(() => { W.s.stop(); this.wail = null; }, 3000);
  },
  // пуля попала в предмет: mat — stone, metal, wood, dirt, flesh
  impact(mat, h) {
    if (h.v <= 0 || !this.rare(mat, 0.035)) return;
    const v = h.v * h.v, o = { pan: h.pan, rate: 0.9 + Math.random() * 0.22, lp: h.muff ? 1700 : 0, bus: true };
    if (!this.play((mat === 'flesh' ? 'hit_e' : 'i_' + mat) + (Math.random() * 3 | 0), { stone: .75, metal: .6, wood: .8, dirt: .7, flesh: .7 }[mat] * v, o)) this.noise(0.05, 2600, 0.16 * v, 'bandpass', 0.8, h.pan); // записи ещё не готовы
  },
  whine(vol, pan) { const f = 2600 + Math.random() * 1600; this.tone(f, 0.35 + Math.random() * 0.2, vol, 'triangle', f * 0.35, pan); },
  // пуля просвистела рядом
  whiz(pan) { if (this.rare('whiz', 0.06) && !this.play('i_whiz' + (Math.random() * 3 | 0), .6, { pan, rate: .92 + Math.random() * .2, bus: true })) { this.noise(0.09, 3200 + Math.random() * 1500, 0.3, 'bandpass', 3, pan); this.noise(0.03, 6000, 0.16, 'highpass', 1, pan); } },
  brass(hull, h) { if (h.v > 0 && this.rare('brass', 0.05)) this.play(hull ? 'hull0' : 'brass' + (Math.random() * 3 | 0), 0.11 * h.v, { pan: h.pan, rate: 0.9 + Math.random() * 0.25 }); },
  boltAct() { this.play('bolt', 0.42, { wait: 0.35 }); },
  pump() { this.play('pumpact', 0.4, { wait: 0.2 }); },
  // перезарядка по ходу полоски: магазин вынут, вставлен, затвор. n — сколько патронов досылают в дробовик; alive() — не прервана ли
  reloadGun(w, dur, n, h, alive = () => true) {
    const at = (k, name, vol, rate) => setTimeout(() => { if (alive()) this.play(name, vol * (h ? h.v * 0.7 : 1), { rate: rate || 1, pan: h ? h.pan : 0, lp: h && h.muff ? 1700 : 0 }); }, k * dur * 1000);
    const W = WEAPONS[w.id];
    if (W.cls === 'shotgun' && !W.box) {
      const pumpG = w.id === 'mp133', k = Math.max(1, Math.min(n || 1, Math.floor(dur * 0.8 / 0.3)));
      for (let i = 0; i < k; i++) at(0.04 + i / k * 0.74, 'shell0', 0.42, 0.95 + Math.random() * 0.1);
      at(0.84, pumpG ? 'rack' : 'magin', 0.4);
    } else { const p = W.pistol ? 'p' : ''; at(0.06, p + 'magout', 0.45); at(0.58, p + 'magin', 0.5); at(0.84, p ? 'slide' : 'bolt', p ? 0.3 : 0.42, W.cls === 'mg' ? 0.9 : 1); }
  },
  dry() { if (!this.play('dry', 0.4)) this.click(); },
  radio() { this.noise(0.22, 2200, 0.05, 'bandpass', 1.5); this.tone(1400, 0.06, 0.02, 'square'); },
  step(vol, pan, muff) { this.noise(0.05, muff ? 260 : 650, vol, 'lowpass', 1, pan); },
  voice(vol, pan) { const f = 150 + Math.random() * 80; this.tone(f, 0.09, vol, 'sawtooth', f * 0.8, pan); setTimeout(() => this.tone(f * 1.15, 0.1, vol, 'sawtooth', f * 0.7, pan), 110); },
  // пуля попала в человека c: в героя — глухой удар в грудь, в остальных — плотный шлепок, издали тише
  hit(c) {
    const me = c === S.player; if (!this.rare(me ? 'hitm' : 'hite', .045)) return; // дробь — один удар, а не семь
    const h = me || !c ? { v: 1, pan: 0 } : hear(c.x, c.y, 520), v = me ? .85 : .75 * h.v ** 1.3;
    if (!this.play((me ? 'hit_m' : 'hit_e') + (Math.random() * 3 | 0), v, { pan: h.pan, rate: .94 + Math.random() * .12, lp: h.muff ? 1700 : 0, bus: true })) this.noise(0.08, 500, 0.2);
  },
  click() { this.tone(1800, 0.03, 0.08, 'square'); },
  key() { this.noise(0.025, 2600 + Math.random() * 900, 0.05, 'bandpass', 2); },
  pick() { this.tone(600, 0.06, 0.1, 'triangle', 1100); },
  reload() { this.noise(0.05, 3000, 0.2, 'bandpass', 4); setTimeout(() => this.noise(0.06, 2200, 0.25, 'bandpass', 4), 280); }, // починка, замок, рычаг
  amb(rain) { if (this.ambG) this.ambG.gain.value = rain ? 0.05 : 0.015; },
};
