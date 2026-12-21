// ---------- Музыка (WebAudio, без файлов) ----------
// Убежище — ретро-синт: пиксельное арпеджио, мягкий бас, пэд и простая мелодия (Dm · B♭ · C · A).
//   Пока нет генератора, звучит глухо, «из-за стены».
// Рейд — напряжённая электроника: ровный бит, басовое остинато, тикающие хэты. В бою добавляются малый барабан и частые хэты.
// Кнопка ♪ в правом верхнем углу или клавиша M — выключить/включить (запоминается).
const MUSIC = {
  ac: null, out: null, rev: null, nb: null, pulse: null, layers: {}, want: null, cur: null, timer: 0,
  on: localStorage.getItem('efr_music') !== '0', VOL: 0.2,

  boot(ac) {
    if (this.ac || !ac) return;
    this.ac = ac;
    this.out = ac.createGain(); this.out.gain.value = this.on ? this.VOL : 0; this.out.connect(ac.destination);
    const n = ac.sampleRate * 2.5, ir = ac.createBuffer(2, n, ac.sampleRate); // реверб
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
    this.rev = ac.createConvolver(); this.rev.buffer = ir; this.rev.connect(this.out);
    this.nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const K = 32, re = new Float32Array(K), im = new Float32Array(K); for (let k = 1; k < K; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * 0.25); // пульс 25%
    this.pulse = ac.createPeriodicWave(re, im);
    this.layers.base = this.layer(0.75, 0.45, 900, 92); this.layers.raid = this.layer(0.85, 0.25, 0, 100);
    this.timer = setInterval(() => this.tick(), 200);
    this.scene(this.want); this.btn();
  },

  // какую музыку играть: 'raid' | 'prologue' | 'base'
  scene(kind) {
    this.want = kind;
    if (!this.ac) return;
    const k = kind === 'base' ? 'base' : kind ? 'raid' : null, t = this.ac.currentTime;
    if (k === this.cur) return;
    for (const id in this.layers) { const g = this.layers[id].g.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(id === k ? 1 : 0, t + (id === k ? 2.5 : 1.5)); }
    this.cur = k; if (k) Object.assign(this.layers[k], { next: t + 0.6, k: 0 });
  },

  toggle() {
    this.on = !this.on; localStorage.setItem('efr_music', this.on ? '1' : '0'); this.btn();
    if (!this.ac) return;
    const g = this.out.gain, t = this.ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(this.on ? this.VOL : 0, t + 0.5);
  },
  btn() { const b = document.getElementById('musicBtn'); if (b) { b.classList.toggle('off', !this.on); b.title = this.on ? 'Музыка: вкл (M)' : 'Музыка: выкл (M)'; } },

  // ---- инструменты ----
  hz: m => 440 * Math.pow(2, (m - 69) / 12),
  env(g, t, vol, atk, dur, rel) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.setValueAtTime(vol, t + Math.max(atk, dur - rel)); g.gain.linearRampToValueAtTime(0, t + dur); },
  // нота: осциллятор → фильтр → огибающая → (панорама) → слой
  note(L, midi, t, dur, vol, o = {}) {
    const a = this.ac, osc = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
    if (o.type === 'pulse') osc.setPeriodicWave(this.pulse); else osc.type = o.type || 'sine';
    osc.frequency.value = this.hz(midi);
    if (o.vib) { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 5; lg.gain.value = o.vib; l.connect(lg).connect(osc.detune); l.start(t); l.stop(t + dur + 0.05); }
    f.type = 'lowpass'; f.frequency.value = o.lp || 4000;
    if (o.decay) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, o.decay); }
    else this.env(g, t, vol, o.atk || 0.01, dur, o.rel || 0.05);
    osc.connect(f).connect(g); this.pan(g, o.pan, L.in); osc.start(t); osc.stop(t + dur + 0.05);
    return f;
  },
  pan(node, p, dest) { if (p && this.ac.createStereoPanner) { const s = this.ac.createStereoPanner(); s.pan.value = Math.max(-1, Math.min(1, p)); node.connect(s).connect(dest); } else node.connect(dest); },
  hit(L, t, vol, o) { // шумовой удар: хэт или малый
    const a = this.ac, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = this.nb; f.type = o.hp ? 'highpass' : 'lowpass'; f.frequency.value = o.hp || o.lp;
    g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t, o.decay);
    s.connect(f).connect(g); this.pan(g, o.pan, L.in); s.start(t, Math.random() * 0.5); s.stop(t + o.decay * 6);
  },
  kick(L, t, vol) {
    const a = this.ac, o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(135, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t, 0.11);
    o.connect(g).connect(L.in); o.start(t); o.stop(t + 0.6);
  },
  layer(dry, wet, lp, bpm) { // слой: вход → (фильтр) → громкость → сухой + реверб
    const a = this.ac, g = a.createGain(), d = a.createGain(), w = a.createGain(); g.gain.value = 0; d.gain.value = dry; w.gain.value = wet;
    let inp = g, f = null; if (lp) { f = inp = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.connect(g); }
    g.connect(d).connect(this.out); g.connect(w).connect(this.rev);
    return { g, in: inp, f, s16: 60 / bpm / 4, next: 0, k: 0 };
  },

  // ---- убежище: ретро-синт, 92 bpm ----
  baseStep(L, t, k) {
    const s16 = L.s16, prog = [[50, [62, 65, 69, 72]], [46, [62, 65, 70, 74]], [48, [64, 67, 72, 76]], [45, [61, 64, 69, 73]]];
    const [b, ar] = prog[(k >> 5) % 4];
    this.note(L, ar[[0, 1, 2, 3, 2, 1][k % 6]], t, 0.25, 0.1, { type: 'pulse', lp: 2500, decay: 0.09, pan: Math.sin(k / 6) * 0.4 });
    if (k % 8 === 0) this.note(L, b - 12, t, s16 * 7, 0.4, { type: 'triangle', lp: 600, atk: 0.01, rel: 0.1 });
    if (k % 32 === 0) ar.forEach((m, i) => this.note(L, m - 12, t, s16 * 32 + 1, 0.035, { type: 'sawtooth', lp: 900, atk: 1.2, rel: 1.5, vib: 7, pan: (i - 1.5) * 0.25 }));
    // мелодия: на каждом втором круге из четырёх аккордов
    const lead = [[74, 4], [72, 2], [69, 6], [0, 4], [77, 4], [76, 2], [72, 6], [0, 4], [74, 4], [76, 2], [77, 4], [76, 2], [73, 8], [0, 4]];
    const cyc = k % 256; if (cyc >= 128) { let p = 0; for (const [m, l] of lead) { if (cyc - 128 === p && m) this.note(L, m, t, s16 * l * 2, 0.06, { type: 'square', lp: 1800, atk: 0.03, rel: 0.15, vib: 10, pan: 0.1 }); p += l * 2; } }
  },
  // ---- рейд: напряжённая электроника, 100 bpm ----
  raidStep(L, t, k, fight) {
    const bass = [38, 38, 50, 38, 38, 41, 38, 39];
    if (k % 8 === 0) this.kick(L, t, 0.8);
    if (k % 2 === 1 || fight) this.hit(L, t, k % 2 ? 0.1 : 0.05, { hp: 7000, decay: k % 4 === 3 ? 0.03 : 0.012, pan: k % 4 === 1 ? -0.3 : 0.3 });
    if (fight && k % 16 === 12) this.hit(L, t, 0.22, { lp: 2500, decay: 0.08 });
    if (k % 2 === 0) { const f = this.note(L, bass[(k >> 1) % 8], t, 0.35, 0.45, { type: 'sawtooth', decay: 0.12 }); f.frequency.value = 300 + 250 * (1 + Math.sin(t * 0.5)) + (fight ? 300 : 0); }
    if (k % 64 === 32) { const ch = [[62, 65, 69], [63, 67, 70], [62, 66, 69]][Math.random() * 3 | 0]; ch.forEach((m, i) => this.note(L, m, t, 9, 0.04, { type: 'sawtooth', lp: 1100, atk: 3, rel: 3, vib: 5, pan: (i - 1) * 0.5 })); }
    if (k % 48 === 40 && Math.random() < 0.6) this.note(L, [81, 82, 86][Math.random() * 3 | 0], t, 3, 0.07, { decay: 0.8, pan: 0.4 });
  },

  tick() {
    if (!this.ac || !this.cur || this.ac.state !== 'running') return;
    const t = this.ac.currentTime, end = t + 1.0, L = this.layers[this.cur];
    if (L.next < t) L.next = t + 0.05; // вкладка спала — не догонять пропущенное
    if (this.cur === 'base') {
      const gen = typeof SAVE !== 'undefined' && SAVE && SAVE.modules && SAVE.modules.generator;
      L.f.frequency.setTargetAtTime(gen ? 12000 : 900, t, 1.5); // без света — глухо
    }
    const fight = this.cur === 'raid' && typeof S !== 'undefined' && S && S.enemies && S.enemies.some(e => !e.dead && e.state === 'combat');
    while (L.next < end) { this.cur === 'base' ? this.baseStep(L, L.next, L.k) : this.raidStep(L, L.next, L.k, fight); L.k++; L.next += L.s16; }
  },
};
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) MUSIC.toggle(); });
addEventListener('DOMContentLoaded', () => {
  const b = document.createElement('button'); b.id = 'musicBtn'; b.textContent = '♪';
  b.addEventListener('mousedown', e => e.stopPropagation());
  b.addEventListener('click', e => { e.stopPropagation(); if (typeof SFX !== 'undefined') SFX.init(); MUSIC.toggle(); b.blur(); });
  document.body.appendChild(b); MUSIC.btn();
});
