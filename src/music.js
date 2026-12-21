// ---------- Музыка: процедурный эмбиент (WebAudio, без файлов) ----------
// Рейд — тёмный дрон в ре-фригийском, редкие ноты и далёкий металл; в бою добавляется пульс.
// Убежище — тёплые медленные аккорды и редкие переборы; без генератора звучит глухо, «из-за стены».
// M — включить/выключить музыку (запоминается).
const MUSIC = {
  ac: null, out: null, rev: null, layers: {}, want: null, cur: null, timer: 0,
  on: localStorage.getItem('efr_music') !== '0', VOL: 0.16,

  boot(ac) {
    if (this.ac || !ac) return;
    this.ac = ac;
    this.out = ac.createGain(); this.out.gain.value = this.on ? this.VOL : 0; this.out.connect(ac.destination);
    // реверб: затухающий стерео-шум, 4 с
    const n = ac.sampleRate * 4, ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    this.rev = ac.createConvolver(); this.rev.buffer = ir;
    const wet = ac.createGain(); wet.gain.value = 0.9; this.rev.connect(wet).connect(this.out);
    this.layers.raid = this.mkRaid(); this.layers.base = this.mkBase();
    this.timer = setInterval(() => this.tick(), 250);
    this.scene(this.want);
  },

  // какую музыку играть: 'raid' | 'prologue' | 'base'
  scene(kind) {
    this.want = kind;
    if (!this.ac) return;
    const k = kind === 'base' ? 'base' : kind ? 'raid' : null, t = this.ac.currentTime;
    if (k === this.cur) return;
    for (const id in this.layers) { const g = this.layers[id].g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(id === k ? 1 : 0, t + (id === k ? 4 : 2.5)); }
    this.cur = k; if (k) this.layers[k].next = t + 1.5;
  },

  toggle() {
    this.on = !this.on; localStorage.setItem('efr_music', this.on ? '1' : '0');
    if (!this.ac) return;
    const g = this.out.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(this.on ? this.VOL : 0, t + 0.8);
  },

  // ---- общие кирпичики ----
  hz: m => 440 * Math.pow(2, (m - 69) / 12),
  // мягкая нота: два расстроенных осциллятора, медленная атака, длинный хвост
  pad(dest, midi, t, dur, vol, type = 'triangle', atk = 2) {
    const a = this.ac, g = a.createGain(), f = this.hz(midi);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.setValueAtTime(vol, t + Math.max(atk, dur - 3)); g.gain.linearRampToValueAtTime(0, t + dur);
    for (const dt of [-6, 6]) { const o = a.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = dt; o.connect(g); o.start(t); o.stop(t + dur + 0.1); }
    g.connect(dest); return g;
  },
  // щипок: быстрая атака, экспоненциальное затухание
  pluck(dest, midi, t, vol, dec = 2.2) {
    const a = this.ac, o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), f = this.hz(midi);
    o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2;
    const g2 = a.createGain(); g2.gain.value = 0.25; o2.connect(g2).connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + dec);
    o.connect(g).connect(dest); for (const x of [o, o2]) { x.start(t); x.stop(t + dec + 0.1); }
  },
  layer(dry, wet, lp) { // слой: громкость → (фильтр) → сухой + реверб
    const a = this.ac, g = a.createGain(), d = a.createGain(), w = a.createGain(); g.gain.value = 0; d.gain.value = dry; w.gain.value = wet;
    let src = g; if (lp) { src = a.createBiquadFilter(); src.type = 'lowpass'; src.frequency.value = lp; g.connect(src); }
    src.connect(d).connect(this.out); src.connect(w).connect(this.rev);
    return { g, f: lp ? src : null, next: 0 };
  },

  // ---- рейд ----
  mkRaid() {
    const a = this.ac, L = this.layer(0.7, 0.5);
    // дрон: D1 + A1, пила через медленно «дышащий» фильтр
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 160; f.Q.value = 3;
    const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.04; lg.gain.value = 90; lfo.connect(lg).connect(f.frequency); lfo.start();
    const dg = a.createGain(); dg.gain.value = 0.32; f.connect(dg).connect(L.g);
    for (const [m, dt] of [[26, -5], [26, 7], [33, 3], [38, -8]]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.hz(m); o.detune.value = dt; o.connect(f); o.start(); }
    // боевой слой: пульс и тревожный кластер
    L.tens = a.createGain(); L.tens.gain.value = 0; L.tens.connect(L.g);
    const cf = a.createBiquadFilter(); cf.type = 'bandpass'; cf.frequency.value = 900; cf.Q.value = 0.8;
    const trem = a.createOscillator(), tg = a.createGain(), cg = a.createGain(); trem.frequency.value = 6; tg.gain.value = 0.035; cg.gain.value = 0.06;
    trem.connect(tg).connect(cg.gain); cf.connect(cg).connect(L.tens); trem.start();
    for (const m of [62, 63, 69]) { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = this.hz(m); o.connect(cf); o.start(); }
    L.beat = 0; L.metal = 0;
    return L;
  },
  raidTick(L, t, end) {
    const scale = [50, 51, 53, 55, 57, 58, 60, 62]; // ре-фригийский
    while (L.next < end) { // редкие ноты-«вздохи»
      const m = scale[Math.random() * scale.length | 0], d = 7 + Math.random() * 5;
      this.pad(L.g, m, L.next, d, 0.05, 'sine', 2.5); if (Math.random() < .35) this.pad(L.g, m - 12, L.next + 0.3, d, 0.04, 'triangle', 3);
      L.next += 5 + Math.random() * 7;
    }
    if (!L.metal || L.metal < t) L.metal = t + 12 + Math.random() * 20;
    else if (L.metal < end) { // далёкий металлический звон: негармонические частоты
      const a = this.ac, g = a.createGain(), w = a.createGain(), b = 180 + Math.random() * 160; w.gain.value = 0.5;
      g.gain.setValueAtTime(0, L.metal); g.gain.linearRampToValueAtTime(0.03, L.metal + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, L.metal + 5);
      for (const r of [1, 2.76, 5.4, 8.93]) { const o = a.createOscillator(); o.frequency.value = b * r; o.connect(g); o.start(L.metal); o.stop(L.metal + 5.1); }
      g.connect(w).connect(this.rev); L.metal = t + 20 + Math.random() * 25;
    }
    // бой: кто-то из врагов в состоянии боя
    const fight = typeof S !== 'undefined' && S && S.enemies && S.enemies.some(e => !e.dead && e.state === 'combat');
    L.tens.gain.setTargetAtTime(fight ? 1 : 0, t, fight ? 0.8 : 3);
    if (fight) { if (L.beat < t) L.beat = t + 0.05; while (L.beat < end) { this.thump(L.tens, L.beat); L.beat += 0.82; } }
  },
  thump(dest, t) {
    const a = this.ac, o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(62, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.3);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g).connect(dest); o.start(t); o.stop(t + 0.4);
  },

  // ---- убежище ----
  mkBase() { const L = this.layer(1.5, 0.8, 900); L.chord = 0; L.pl = 0; return L; },
  baseTick(L, t, end) {
    const gen = typeof SAVE !== 'undefined' && SAVE && SAVE.modules && SAVE.modules.generator;
    L.f.frequency.setTargetAtTime(gen ? 3800 : 750, t, 1.5); // без света — глухо
    const prog = [[41, 57, 60, 64, 69], [45, 55, 60, 64, 67], [38, 57, 60, 65, 69], [43, 55, 59, 62, 67]]; // Fmaj7 · Am7 · Dm9 · G6
    while (L.next < end) {
      const ch = prog[L.chord++ % prog.length], d = 11;
      this.pad(L.g, ch[0], L.next, d, 0.14, 'sine', 3);
      ch.slice(1).forEach((m, i) => this.pad(L.g, m, L.next + i * 0.15, d, 0.055, 'triangle', 3.5));
      L.next += 9;
    }
    if (L.pl < t) L.pl = t + 1;
    while (L.pl < end) { // редкий перебор по пентатонике
      if (Math.random() < .45) { const pen = [60, 62, 64, 67, 69, 72, 74, 76]; this.pluck(L.g, pen[Math.random() * pen.length | 0], L.pl, 0.09); }
      L.pl += [1.2, 1.8, 2.4, 3.6][Math.random() * 4 | 0];
    }
  },

  tick() {
    if (!this.ac || !this.cur || this.ac.state !== 'running') return;
    const t = this.ac.currentTime, end = t + 1.2, L = this.layers[this.cur];
    if (L.next < t) L.next = t + 0.2; // вкладка спала — не догонять пропущенное
    this.cur === 'raid' ? this.raidTick(L, t, end) : this.baseTick(L, t, end);
  },
};
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) MUSIC.toggle(); });
