// Картинки-комиксы сюжетных заданий: показываются, как только цель выполнена, а не при сдаче. Ключ — название задания, img — файл в img/story
const QUEST_COMICS = {
  'Свет в конце': { img: 'light', text: 'Генератор чихнул, закашлялся и загудел. Лампы под потолком загорелись одна за другой, и старый бункер впервые за годы стал похож на дом.' },
  'Место засады': { img: 'ambush', text: 'УАЗ командира всё ещё дымил у дороги. На экране планшета светился маршрут колонны, и точка засады была отмечена на нём заранее.' },
  'Конец ветки': { img: 'tracks', text: 'Ты скатился по насыпи и успел обернуться. Паровоз вспыхнул изнутри, и вагоны полезли друг на друга. До бункера бронепоезд не доедет.' },
  'Позывной «Сокол»': { img: 'cipher', text: 'Вагон связи пах сыростью и горелой проводкой. В сейфе лежал блокнот, исписанный шифром, и на каждой странице повторялось одно слово: «Сокол». Твой позывной.' },
  'Свои не бросают': { img: 'kira', text: 'Кира просидела в подвале с самой ночи засады и уже не ждала, что за ней придут. Из колонны вас осталось двое.' },
  'Голос в эфире': { img: 'radio', text: 'Сорок секунд под огнём, и мёртвая станция заговорила. Кира повторяла позывной снова и снова, пока сквозь помехи не пробился чужой голос.' },
  'Последний приказ': { img: 'colonel', text: 'Дождь заливал плац. От человека, который продал колонну, остались фуражка в луже и приказ, который больше некому выполнять.' },
  'Последний рейс': { img: 'falcon', text: 'Сирена выла на всю базу, прожекторы шарили по лужам. Кейс с соколом на крышке наконец ехал домой, только не к тем, кто его ждал.' },
  'Условный знак': { img: 'signal', text: 'Три огня на берегу, и три вспышки в ответ с тёмной воды. Впервые за долгое время к вам шли не стрелять, а говорить.' },
};
let questComicNext = null; // что показать, когда картинку закроют; null — картинки на экране нет
// первые мгновения заставка не слушает клавиши и клики: игрок ещё жмёт E на генераторе или стреляет у выхода
const COMIC_HOLD = 700; let comicAt = 0; // мс; когда заставка появилась
const comicEarly = () => performance.now() - comicAt < COMIC_HOLD;
const questComicSrc = c => `img/story/${c.img}.webp`;
// взятое задание, у которого есть ещё не показанная картинка. Показанные помнит SAVE.comics = { id задания: 1 }
const comicWaits = g => { const q = curQuest(g); return q && qState(g).active && QUEST_COMICS[q.name] && !(SAVE.comics || {})[q.id] ? q : null; };
// заранее грузит картинки взятых заданий
function questComicLoad() { for (const g in QUESTS) { const q = comicWaits(g); if (q) new Image().src = questComicSrc(QUEST_COMICS[q.name]); } }
// цель выполнена; вынесенный предмет на экране итогов ещё в рюкзаке, а questReady вне базы смотрит только в схрон
const comicReady = g => { const G = comicWaits(g) && curQuest(g).goal; return !!G && (G.type === 'story' ? invCount(SAVE.stash, STORY[G.k].item) + invCount(SAVE.backpack, STORY[G.k].item) > 0 : questReady(g)); };
// цель сюжетного задания выполнена — показывает его картинку, потом вызывает next; показывать нечего — сразу next.
// Звать там, где герой уже в безопасности: после постройки, на выходе из рейда, перед базой (смерть в рейде, старое сохранение)
function questComic(next) {
  const g = Object.keys(QUESTS).find(comicReady); if (!g) { next(); return; }
  const q = curQuest(g), c = QUEST_COMICS[q.name];
  // показанной считается закрытая картинка: если игру закрыли посреди неё, она появится снова
  questComicNext = () => { (SAVE.comics = SAVE.comics || {})[q.id] = 1; writeSave(); next(); };
  comicAt = performance.now();
  showScreen(`<div class="comic" data-a="qcomic"><img src="${questComicSrc(c)}" alt=""><div class="ccap"><p><b class="cname">${q.name}</b>${c.text}</p>
    <div class="cnav"><span></span><button data-a="qcomic">Дальше [Пробел]</button></div></div></div>`);
}
function questComicClose() { if (comicEarly()) return; const f = questComicNext; questComicNext = null; if (f) f(); }
