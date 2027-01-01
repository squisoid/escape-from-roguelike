// ---------- Музыка: готовые свободные треки, свой на каждую локацию ----------
// Файлы в music/ (m-*.mp3 — треки особых миссий из Gemini, назначаются в файле миссии), авторы и лицензии — в MUSIC.CREDITS (показываются в главном меню) и в CREDITS.md.
// Играет через <audio>, поэтому работает и при открытии index.html с диска.
// Треки зациклены с перекрёстным затуханием. Кнопка ♪ в правом верхнем углу или клавиша M — выключить/включить (запоминается).
const MUSIC = {
  TRACKS: { base: 'hideout', prologue: 'forest', convoy: 'forest', forest: 'forest', zone: 'zone', rail: 'rail', city: 'city', mall: 'mall', port: 'port', military: 'military' },
  CREDITS: [
    ['Убежище', 'Equatorial Complex', 'Kevin MacLeod (incompetech.com)', 'CC BY 4.0'],
    ['Окраина, пролог', 'Wind', 'Alexandr Zhelanov (soundcloud.com/alexandr-zhelanov)', 'CC BY 3.0'],
    ['Промзона', 'Insistent', 'yd (opengameart.org)', 'CC0'],
    ['Ж/Д станция', 'Station', 'Alexandr Zhelanov (soundcloud.com/alexandr-zhelanov)', 'CC BY 3.0'],
    ['Город', 'Dirt City', 'Alexandr Zhelanov (soundcloud.com/alexandr-zhelanov)', 'CC BY 3.0'],
    ['Торговый центр', 'Apocalyptic Loop I', 'RUOK (ruok2000.itch.io)', 'CC BY 4.0'],
    ['Порт', 'Space Graveyard', 'TinyWorlds (opengameart.org)', 'CC0'],
    ['Военная база', 'Stay the Course', 'Kevin MacLeod (incompetech.com)', 'CC BY 4.0'],
    ['Особые миссии', '8 треков', 'Google Gemini', 'сгенерировано ИИ'],
  ],
  VOL: { base: 0.38, raid: 0.35 }, FADE: 2.5, XF: 4, // громкость, затухание при смене, нахлёст на стыке петли (с)
  on: localStorage.getItem('efr_music') !== '0', ready: false, want: null, cur: null, deck: [], d: 0, timer: 0,

  boot() { // вызывается при первом жесте игрока (браузер не даёт играть звук раньше)
    if (this.ready) return; this.ready = true;
    this.deck = [0, 1].map(() => { const el = new Audio(); el.preload = 'auto'; return { el, v: 0, to: 0, name: null }; });
    this.timer = setInterval(() => this.tick(), 50);
    this.scene(this.want); this.btn();
  },

  // какую музыку играть: зовётся из startScene; локацию рейда берём из S.loc
  scene(kind) {
    this.want = kind;
    if (!this.ready) return;
    const name = kind === 'raid' && typeof S !== 'undefined' && S && S.loc === 'range' ? null : kind === 'raid' ? this.TRACKS[typeof S !== 'undefined' && S && S.loc] || 'zone' : this.TRACKS[kind] || null;
    if (name === this.cur) return;
    this.cur = name; this.vol = this.VOL[kind === 'base' ? 'base' : 'raid'];
    this.start(name, this.FADE);
  },
  // запустить трек на свободной деке, текущую плавно погасить
  start(name, fade) {
    const old = this.deck[this.d], nw = this.deck[this.d ^= 1];
    old.to = 0; old.rate = fade;
    if (!name) return;
    nw.name = name; nw.v = 0; nw.to = 1; nw.rate = fade;
    if (!nw.el.src.endsWith(`music/${name}.mp3`)) nw.el.src = `music/${name}.mp3`;
    nw.el.currentTime = 0; nw.el.volume = 0;
    if (this.on) nw.el.play().catch(() => {});
  },

  toggle() {
    this.on = !this.on; localStorage.setItem('efr_music', this.on ? '1' : '0'); this.btn();
    if (!this.ready) return;
    const c = this.deck[this.d];
    if (this.on && this.cur) { if (c.name !== this.cur) this.start(this.cur, 1); else c.el.play().catch(() => {}); }
  },
  creditsHTML() {
    return `<div class="box"><h1>МУЗЫКА И ЗВУКИ</h1><div class="stats" style="grid-template-columns:1fr">${[...this.CREDITS, ...SFX_CREDITS].map(([w, t, by, lic]) =>
      `<div style="display:grid;grid-template-columns:140px 1fr;gap:8px"><span>${w}</span><b style="text-align:left">«${t}» — ${by}, ${lic}</b></div>`).join('')}</div>
      <p class="dim">CC BY: creativecommons.org/licenses/by/4.0 и /by/3.0 · CC0: общественное достояние.</p><button data-a="title">Назад</button></div>`;
  },
  btn() { const b = document.getElementById('musicBtn'); if (b) { b.classList.toggle('off', !this.on); b.title = this.on ? 'Музыка: вкл (M)' : 'Музыка: выкл (M)'; } },

  duck: 1, // музыка тише, пока говорят по рации
  tick() {
    const c = this.deck[this.d];
    this.duck += ((VOICE.talking() ? VOICE.DUCK : 1) - this.duck) * 0.15;
    // петля: за XF секунд до конца запускаем тот же трек с начала на второй деке
    if (this.on && c.name && c.to === 1 && c.el.duration && c.el.currentTime > c.el.duration - this.XF) this.start(c.name, this.XF);
    for (const k of this.deck) {
      const goal = this.on ? k.to : 0, step = 0.05 / (k.rate || 1);
      k.v = k.v < goal ? Math.min(goal, k.v + step) : Math.max(goal, k.v - step);
      k.el.volume = Math.max(0, Math.min(1, k.v * k.v * (this.vol || 0.4) * this.duck)); // квадрат — затухание звучит ровнее
      if (k.v === 0 && !k.el.paused) k.el.pause();
    }
  },
};
addEventListener('keydown', e => { if (e.code === 'KeyM' && !e.repeat && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) MUSIC.toggle(); });
addEventListener('DOMContentLoaded', () => {
  const b = document.createElement('button'); b.id = 'musicBtn'; b.textContent = '♪';
  b.addEventListener('mousedown', e => e.stopPropagation());
  b.addEventListener('click', e => { e.stopPropagation(); MUSIC.boot(); MUSIC.toggle(); b.blur(); });
  document.body.appendChild(b); MUSIC.btn();
});
