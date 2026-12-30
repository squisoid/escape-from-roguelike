// ---------- Озвучка: записанные реплики по рации ----------
// Файлы voice/*.mp3 уже с эффектом рации (tools/radio_voice.py). Играют через <audio>, поэтому работают и при открытии index.html с диска.
// Ключ — точный текст реплики: если поменять слова в игре, реплика станет немой, пока её не перезапишут и не поправят здесь.
const VOICE = {
  LINES: {
    'Сокол, это Дед. Если живой, иди к старому бункеру на северо-востоке. Там теперь наша база. Приём.': 'ded-intro',
    'Сокол, приём! Живой? Проверь, целы ли ноги, и осмотри машину.': 'ded-legs',
    'Сокол, приём! Живой? Обыщи машину, там был боезапас.': 'ded-uaz',
    'Правее машины один стоит, спиной к тебе. Подойди и сними его, пока не обернулся.': 'ded-guard',
    'Борис лежит у контейнеров, при нём был «Кедр». Там бандиты, не геройствуй.': 'ded-boris',
    'Сокол, на шум двое бегут! Прячься за контейнер и бей короткими.': 'ded-runners',
    'Генератор на базе сдох. На складе в шкафу было топливо и провода, тащи.': 'ded-depot',
    'Двор бункера держат люди Бригадира. Пробивайся, дверь открою.': 'ded-bunker',
  },
  VOL: 0.9, DUCK: 0.45, // громкость голоса и во сколько раз тише музыка, пока он говорит
  el: null, set: {},
  get(text) { const f = this.LINES[text]; return f ? this.set[f] || (this.set[f] = Object.assign(new Audio(`voice/${f}.mp3`), { preload: 'auto' })) : null; },
  preload() { for (const t in this.LINES) this.get(t); },
  say(text) {
    this.stop(); const el = this.get(text); if (!el) return;
    this.el = el; el.currentTime = 0; el.volume = this.VOL; el.play().catch(() => {});
  },
  stop() { if (this.el) this.el.pause(); this.el = null; },
  talking() { return !!this.el && !this.el.paused && !this.el.ended; },
  ms(text) { const el = this.get(text); return el && el.duration > 0 ? el.duration * 1000 : 0; }, // длительность, 0 — неизвестна или реплика без озвучки
};
