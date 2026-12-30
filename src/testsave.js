// Тестовая игра для Paul: сюжет пройден, миллион на счету, всё открыто.
// Вход: меню → «Новая игра» → на экране выбора сейва кликнуть по левому ботинку солдата на фоне.
// Каждый вход собирает её заново. Пока TEST включён, writeSave и setDiff ничего не записывают: три настоящих сейва не меняются.
// Новые задания, перки, модули, чертежи, одежда и соседи попадают сюда сами; новое поле SAVE, которое что-то открывает, дописать в testSave.
let TEST = false;

// ботинок в долях картинки img/story/menu.webp: слева, сверху, справа, снизу; поменялась картинка — поправить
const BOOT = { w: 2688, h: 1512, box: [0.735, 0.835, 0.815, 0.95] };
function bootHit(e) {
  const bg = $('screen').querySelector('.tbg[data-boot]'); if (!bg || e.target.closest('button')) return false;
  // фон лежит как background: 75% 50% / cover (index.html, .tbg)
  const r = bg.getBoundingClientRect(), k = Math.max(r.width / BOOT.w, r.height / BOOT.h), w = BOOT.w * k, h = BOOT.h * k;
  const x = (e.clientX - r.left - (r.width - w) * 0.75) / w, y = (e.clientY - r.top - (r.height - h) * 0.5) / h, [a, b, c, d] = BOOT.box;
  return x >= a && x <= c && y >= b && y <= d;
}
function testStart() {
  TEST = true; SAVE = testSave(); diffId = 'mid'; radioQ.length = 0; SFX.init(); SFX.pick();
  hideScreen(); startScene('base'); log('Тестовая игра: прогресс не сохраняется', 'acc');
}
// настоящий сейв обратно; зовётся перед главным меню
function testEnd() { if (!TEST) return; TEST = false; SAVE = loadSave(slot); diffId = loadDiff(slot); }

function testSave() {
  const all = ids => Object.fromEntries(ids.map(k => [k, 1])), s = newSave(), L = 30, gun = (id, mods = {}) => { const w = { id, mods }; w.mag = magOf(w); return w; };
  Object.assign(s, { prologue: true, finished: 1, money: 1e6, raids: 60, extracts: 48, kills: 420, story: STORY.length, btut: { off: 1 },
    exp: expFor(L), perks: all(Object.keys(PERKS)), skillPts: L - Object.keys(PERKS).length, bp: all(BLUEPRINTS), locs: all(Object.keys(LOCATIONS)),
    modules: Object.fromEntries(Object.keys(MODULES).map(k => [k, MODULES[k].max])), skills: Object.fromEntries(Object.keys(SKILLS).map(k => [k, SKILL_EXP[k] * 100])),
    q: Object.fromEntries(Object.keys(QUESTS).map(g => [g, { done: all(QUESTS[g].map(q => q.id)), cur: null, active: false, prog: 0, line: 1 }])),
    comics: all(Object.values(QUESTS).flat().map(q => q.id)), album: all(ALBUM.map(A => A.id)), met: all(Object.keys(FOLK)),
    wanted: Object.fromEntries(Object.keys(BOSSES).map(k => [k, 2])), // 2 — награда за босса уже получена
    looks: all(CLOTH_CATS.flatMap(c => Object.keys(WARDROBE[c].L).map(id => c + '-' + id))) });
  s.lookSeen = s.looks;
  Object.assign(s, { weapon: gun('akm', { muzzle: 'comp', sight: 'cobra', grip: 'grip', light: 'tlight', mag: 'extmag' }), sling: gun('svd', { sight: 'pso', mag: 'mag_r' }), pistol: gun('aps', { mag: 'mag_p', light: 'laser_p' }), hand: 'weapon',
    armor: { id: 'vest3', dur: ITEMS.vest3.dur }, helmet: { id: 'helm4', dur: ITEMS.helm4.dur }, pack: { id: 'pack3' }, backpack: [], stash: [] });
  const put = (inv, cap, list) => list.forEach(([id, n = 1, x]) => invAdd(inv, id, n, cap, x));
  SAVE = s; // дальше нужны размеры рюкзака и схрона этого сохранения
  s.hp = maxHP();
  put(s.backpack, bagSlots(), [['medkit', 4], ['bandage', 5], ['splint', 2], ['stim', 2], ['grenade', 6], ['a762', 160], ['a9', 50], ['water', 2], ['stew', 2]]);
  put(s.stash, stashSlots(), [...['ak74', 'm16', 'val', 'pkm', 'saiga', 'mp5'].map(id => [id, 1, { mag: magOf({ id }) }]),
    ...Object.keys(ITEMS).filter(id => ITEMS[id].type === 'mod').map(id => [id]), ...Object.keys(ITEMS).filter(id => ITEMS[id].type === 'ammo' && ITEMS[id].value).map(id => [id, ITEMS[id].stack * 2]),
    ...Object.keys(KEYS).map(k => ['key_' + k]), ...[...PARTS].map(id => [id, ITEMS[id].stack]), ['grenade', 6], ['medkit', 6], ['bandage', 10], ['repkit', 2], ['stew', 3], ['water', 3]]);
  return s;
}
