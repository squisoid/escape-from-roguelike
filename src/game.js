'use strict';
// Ядро: цикл, игрок, бандиты, стрельба, лут, база, интерфейс.
let VW = 480, VH = 270; // логический размер кадра; подстраивается под окно в resize()
const cv = document.getElementById('c'), ctx0 = cv.getContext('2d');
let ctx = ctx0; // куда рисуем; на время отрисовки силуэта игрока — отдельный холст (ghost)
const lcv = cnv(VW, VH), lctx = lcv.getContext('2d'), fcv = cnv(VW, VH), fctx = fcv.getContext('2d');
ctx.imageSmoothingEnabled = false; // поворот оружия без мыла: ближайший пиксель
const $ = id => document.getElementById(id);
const keys = {}, mouse = { x: VW / 2, y: VH / 2, down: false, pressed: false };
const SPR = { kira: makeCharSprites(LOOKS.kira, 3), shmel: makeCharSprites(LOOKS.shmel, 4), pmc: makeCharSprites({ helmet: '#2a2c30', skin: '#c4956c', top: '#6a6048', camo: '#4e4634', vest: '#24262a', vest2: '#3a3c40', pants: '#4e4634', boots: '#1a1a1a', goggles: '#8a2a20' }, 50), player: makeCharSprites(LOOKS.player, 1), bandits: LOOKS.bandits.map((l, i) => makeCharSprites(l, 10 + i)), boss: makeCharSprites(LOOKS.boss, 20), bosses: Object.fromEntries(Object.entries(LOOKS.bosses).map(([k, l], i) => [k, makeCharSprites(l, 40 + i)])), guards: Object.fromEntries(Object.entries(LOOKS.guards).map(([k, ls], i) => [k, ls.map((l, j) => makeCharSprites(l, 70 + i * 5 + j))])), ded: makeCharSprites({ hair: '#c8c8c0', ushanka: '#5a4a38', fur: '#8a7a60', beard: '#b4b4ac', skin: '#b88a64', top: '#5a4e38', camo: '#4a4030', pants: '#3a3a30', boots: '#24221e' }, 30) };
const heroSpr = () => withHelm(heroIn(outfit()), SAVE.helmet && SAVE.helmet.id); // герой в своей одежде (wardrobe.js) и в надетом шлеме
// три сейва; первый лежит под прежним именем, поэтому игра, начатая до появления сейвов, оказывается в нём
const SLOTS = [0, 1, 2], slotKey = (name, i) => name + (i ? '-' + (i + 1) : '');
let slot = lastSlot(); // сейв, в который пишет writeSave
let SAVE = loadSave(slot), S = null, scale = 2, DN = 1, panel = null, screenOn = true;
// вскидка оружия: raise плавно идёт к 1 (целится) или к 0
const raiseTo = (c, on, dt, up = 7) => { c.raise += clamp((on ? 1 : 0) - c.raise, -dt * 5, dt * up); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- Сохранение и прогресс ----------
function newSave() {
  return { v: 1, prologue: false, stash: [], backpack: [{ id: 'bandage', n: 1 }], weapon: null, pistol: { id: 'pm', mag: 8 }, sling: null, hand: 'pistol', armor: { id: 'vest1', dur: ITEMS.vest1.dur / 2 }, helmet: null, pack: null, money: 0, hp: 100,
    modules: { generator: 0, workbench: 0, medstation: 0, stash: 0, range: 0 },
    skills: { shooting: 0, endurance: 0, strength: 0, search: 0, vitality: 0 }, raids: 0, kills: 0, extracts: 0, deaths: 0, exp: 0, perks: {}, skillPts: 0, bp: {}, slow: 1, runs: [], locs: { [LOC_FIRST]: 1 } };
}
// старые сохранения: модуль, который не встаёт на класс оружия, меняется на модуль того же семейства для этого класса, а если такого нет — снимается в схрон
function fixMods(s) {
  const loose = [];
  const walk = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(walk); return; }
    if (WEAPONS[o.id] && o.mods) for (const sl in o.mods) { const m = o.mods[sl]; if (!ITEMS[m]) { delete o.mods[sl]; continue; } if (modFits(o.id, m)) continue;
      const alt = modAlt(o.id, m); if (alt) o.mods[sl] = alt; else { delete o.mods[sl]; loose.push({ id: m, n: 1 }); } }
    for (const k in o) if (k !== 'mods') walk(o[k]); };
  walk(s); if (loose.length && s.stash) s.stash.push(...loose);
}
// прокачка стала медленнее: опыт старых сохранений пересчитывается, чтобы уровни, перки и доля до следующего уровня не изменились
function slowExp(s) {
  if (s.slow) return;
  s.slow = 1; s.exp *= EXP_LVL / 80; for (const k in SKILL_EXP) s.skills[k] *= SKILL_EXP[k] / 25;
}
// сейв, в котором играли последним; если его нет — первый занятый
function lastSlot() {
  const i = +localStorage.getItem('efr_slot') || 0, busy = k => loadSave(k).prologue;
  return SLOTS.includes(i) && busy(i) ? i : Math.max(0, SLOTS.findIndex(busy));
}
function loadSave(i) {
  try { const s = JSON.parse(localStorage.getItem(slotKey('efr-save', i))); if (s && s.v === 1) { if (s.money == null) s.money = s.prologue ? 500 : 0; if (s.weapon && WEAPONS[s.weapon.id].pistol && !s.pistol) { s.pistol = s.weapon; s.weapon = null; } s.sling = s.sling || null; s.exp = s.exp || 0; s.perks = s.perks || {}; s.skillPts = s.skillPts || 0; s.bp = s.bp || {}; if (s.deaths == null) s.deaths = s.raids > s.extracts ? 1 : 0; s.runs = s.runs || []; slowExp(s); fixMods(s); return s; } } catch (e) { }
  return newSave();
}
// сложность хранится отдельно от сохранения: миссии с откатом возвращают SAVE целиком, а выбор игрока должен остаться
const loadDiff = i => { const d = localStorage.getItem(slotKey('efr_diff', i)); return DIFF[d] ? d : 'mid'; };
let diffId = loadDiff(slot);
const diff = () => DIFF[diffId];
function setDiff(id) { diffId = id; if (SAVE.prologue && !TEST) localStorage.setItem(slotKey('efr_diff', slot), id); }
// сколько врагов вместо n; дробная часть — шанс на ещё одного
const moreFoes = n => { const x = n * diff().foes; return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); };
// до конца пролога сейв не пишется: если бросить новую игру в прологе, прежняя игра в этом сейве останется цела
function writeSave() {
  if (REPLAY || TEST) return; // повтор из альбома (album.js) идёт на копии сохранения, тестовая игра (testsave.js) не пишется вовсе
  if (!SAVE.prologue) return;
  localStorage.setItem(slotKey('efr-save', slot), JSON.stringify(SAVE));
  localStorage.setItem(slotKey('efr_diff', slot), diffId); localStorage.setItem('efr_slot', slot);
}
function openSlot(i) { slot = i; SAVE = loadSave(i); diffId = loadDiff(i); localStorage.setItem('efr_slot', i); }
const lvl = s => Math.min(10, Math.floor(Math.sqrt(SAVE.skills[s] / SKILL_EXP[s])));
function xp(s, n) {
  if (REPLAY) return;
  if (s === 'shooting') n *= [1, 1.5, 2][SAVE.modules.range];
  const a = lvl(s); SAVE.skills[s] += n; const b = lvl(s);
  if (b > a) log(`Навык «${SKILLS[s].name}» повышен до ${b}`, 'acc');
}
const maxHP = () => 100 + 5 * lvl('vitality') + (SAVE.modules.medstation >= 3 ? 25 : 0) + mealFx('hp');
const bagSlots = () => BAG_CELLS + lvl('strength') + (SAVE.pack ? ITEMS[SAVE.pack.id].slots : 0);
// доп. поля экземпляра предмета: магазин оружия, прочность брони
// множитель свойства k по модулям и доработкам оружия w (ничего нет — 1)
function modStat(w, k) { let v = w && w.tune ? tuneStat(w, k) : 1; if (w && w.mods) for (const id of Object.values(w.mods)) if (ITEMS[id][k] != null) v *= ITEMS[id][k]; return v; }
const aimT = w => AIM_T[WEAPONS[w.id].cls] * (WEAPONS[w.id].aim || 1) * modStat(w, 'aim'); // время прицеливания, с
const SLOT_N = { muzzle: 'Дульное', sight: 'Прицел', grip: 'Рукоятка', light: 'Фонарь', mag: 'Магазин' };
const magOf = w => Math.round(WEAPONS[w.id].mag * modStat(w, 'magx')); // ёмкость с учётом магазина
function ex(it) { const o = {}; if (it.mag != null) o.mag = it.mag; if (it.ammo) o.ammo = it.ammo; if (it.dur != null) o.dur = it.dur; if (it.mods && Object.keys(it.mods).length) o.mods = Object.assign({}, it.mods); if (it.tune) o.tune = Object.assign({}, it.tune); if (it.nick) o.nick = it.nick; return Object.keys(o).length ? o : null; }
const stashSlots = () => STASH_SLOTS[SAVE.modules.stash];
const stamMax = () => (3 + 0.5 * lvl('endurance')) * clothB('stam') + mealFx('stam');
// перки и уровень персонажа: сколько опыта на уровень — EXP_LVL в data.js
const perk = k => !!SAVE.perks[k];
const expFor = L => EXP_LVL / 2 * L * (L + 1);
const charLvl = (s = SAVE) => { let L = 0; while (s.exp >= expFor(L + 1)) L++; return L; };
const perkPts = () => charLvl() - Object.keys(SAVE.perks).length - SAVE.skillPts; // skillPts — очки, вложенные в навыки
const perkMark = () => perkPts() > 0 && (Object.keys(SAVE.perks).length < Object.keys(PERKS).length || Object.keys(SKILLS).some(k => lvl(k) < 10)); // есть очко и есть куда его деть
// очко перка в навык: ровно +1 уровень, накопленная доля до следующего уровня сохраняется
function boostSkill(k) {
  if (!SKILLS[k] || perkPts() <= 0 || lvl(k) >= 10) return false;
  const L = lvl(k), at = n => SKILL_EXP[k] * n * n, part = (SAVE.skills[k] - at(L)) / (at(L + 1) - at(L));
  const add = at(L + 1) + part * (at(L + 2) - at(L + 1)) - SAVE.skills[k];
  SAVE.skills[k] += add; SAVE.skillPts++; if (S.player) S.player.max = maxHP();
  if (S.st) S.st.skills[k] += add; // в отчёте о рейде — только опыт от действий
  return true;
}
function gainExp(n) { if (REPLAY) return; n = Math.floor(n * clothB('exp') + Math.random()); /* дробная часть — шанс на ещё одно очко */ const a = charLvl(); SAVE.exp += n; if (charLvl() > a) log(`Уровень ${charLvl()}! Очко — на перк или навык [K]`, 'acc'); }
// вес: стопка (патроны — за штуку) плюс модули на оружии
const kgOf = it => (it.n || 1) * ITEMS[it.id].kg + Object.values(it.mods || {}).reduce((s, m) => s + ITEMS[m].kg, 0);
const carryKg = () => SAVE.backpack.reduce((s, it) => s + kgOf(it), 0) + EQUIP.reduce((s, k) => s + (SAVE[k] ? kgOf(SAVE[k]) : 0), 0);
const kgMax = () => BASE_KG + 2 * lvl('strength') + (perk('mule') ? 8 : 0) + clothB('kg') + mealFx('kg');
const kgTxt = () => `${carryKg().toFixed(1)}/${kgMax()} кг`;

// ---------- Инвентарь: массив стеков {id, n, mag?} ----------
function invCount(inv, id) { return inv.reduce((s, it) => s + (it.id === id ? it.n : 0), 0); }
// max — вместимость в ячейках (NO_CAP — без предела); возвращает, сколько влезло
function invAdd(inv, id, n, max, extra) {
  const st = ITEMS[id].stack; let left = n;
  if (st > 1) for (const it of inv) if (it.id === id && it.n < st) { const k = Math.min(st - it.n, left); it.n += k; left -= k; if (!left) break; }
  while (left > 0) { const k = Math.min(st, left); if (!putItem(inv, Object.assign({ id, n: k }, extra || {}), max)) break; left -= k; }
  return n - left;
}
function invTake(inv, id, n) {
  let t = 0;
  for (let i = inv.length - 1; i >= 0 && t < n; i--) { const it = inv[i]; if (it.id !== id) continue; const k = Math.min(it.n, n - t); it.n -= k; t += k; if (!it.n) inv.splice(i, 1); }
  return t;
}
// на базе в дело идёт и схрон, и рюкзак; берётся сперва из схрона
const homeCount = id => invCount(SAVE.stash, id) + (S && S.kind === 'base' ? invCount(SAVE.backpack, id) : 0);
function homeTake(id, n) { const k = invTake(SAVE.stash, id, n); if (k < n) invTake(SAVE.backpack, id, n - k); }
// награды: в схрон, что не влезло — в рюкзак, и только если и там нет места — в схрон сверх предела
function giveHome(id, n, extra) {
  n -= invAdd(SAVE.stash, id, n, stashSlots(), extra); if (n) n -= invAdd(SAVE.backpack, id, n, bagSlots(), extra);
  if (n) invAdd(SAVE.stash, id, n, NO_CAP, extra);
}
function rollLoot(type, count) {
  const t = LOOT[type] || LOOT.crate, tot = t.reduce((s, e) => s + e[3], 0), out = [], n = count || 1 + Math.random() * 4 | 0;
  for (let i = 0; i < n; i++) {
    let q = Math.random() * tot;
    for (const e of t) {
      q -= e[3]; if (q > 0) continue;
      if (!e[0]) break;
      const I = ITEMS[e[0]], k = e[1] + (Math.random() * (e[2] - e[1] + 1) | 0), same = I.stack > 1 && out.find(o => o.id === e[0]);
      if (same) same.n += k; else out.push(I.dur ? { id: e[0], n: 1, dur: I.dur } : { id: e[0], n: k });
      break;
    }
  }
  return out;
}

// сейф под ключом: дорогие вещи, пока их нельзя продать дороже порога локации, плюс одна обычная находка из сейфа
function rollVault(loc) {
  const out = []; let sum = 0;
  while (sum < vaultMin(loc)) {
    const it = rollLoot('vault', 1)[0], same = out.find(o => o.id === it.id), st = ITEMS[it.id].stack;
    if (same && same.n + it.n > st) continue; // без одинаковых вещей в разных ячейках
    if (same) same.n += it.n; else out.push(it);
    sum += it.id === 'cash' ? it.n : ITEMS[it.id].value * 0.4 * it.n;
  }
  const x = rollLoot('safe', 1)[0]; if (!out.some(o => o.id === x.id)) out.push(x);
  return out;
}

// слышимость точки: громкость, панорама, глухо ли из-за стены
function hear(x, y, R) { const p = S.player, d = Math.hypot(x - p.x, y - p.y); return { v: Math.max(0, 1 - d / R), pan: clamp((x - p.x) / 180, -1, 1), muff: d > 40 && !los(S.m, p.x, p.y - 4, x, y - 4) }; }
// реплика над головой
function bark(e, kind, text) {
  if ((e.barkT || 0) > S.t || e.dead) return; e.barkT = S.t + 5;
  S.bubbles.push({ c: e, t: 2.4, text: text || BARKS[kind][Math.random() * BARKS[kind].length | 0], boss: !!e.boss });
  const h = hear(e.x, e.y, 340); SFX.voice(0.07 * h.v, h.pan);
}

// ---------- Сцены ----------
function mkChar(x, y, spr, team) { return { x, y, spr, team, hp: 100, max: 100, aim: 0, moving: false, anim: 0, flash: 0, cool: 0, reload: 0, raise: 0, dead: false }; }
// ЧВК иногда приходит с редким стволом; пусто — с тем, что выдала карта
function pmcGun() { const r = Math.random(); return S.m.danger >= 4 ? r < 0.3 ? 'val' : r < 0.6 ? 'm16' : '' : r < 0.2 ? 'mp5' : r < 0.4 ? 'ump' : ''; }
function mkEnemy(e, kind) {
  const pro = kind === 'prologue', bk = e.boss === true ? 'zone' : e.boss, B = bk && bossOf(bk), C = e.guard && bossOf(e.guard) && bossOf(e.guard).crew;
  const gs = C && SPR.guards[e.guard], c = mkChar(e.tx * T + 8, e.ty * T + 12, B ? SPR.bosses[bk] || SPR.boss : gs ? gs[Math.random() * gs.length | 0] : SPR.bandits[Math.random() * SPR.bandits.length | 0], 1);
  c.max = c.hp = B ? (pro ? 140 : B.hp) : C ? C.hp : (pro ? 50 : FOE.hp);
  const w = e.pmc && kind === 'raid' && pmcGun() || e.w || 'pm', mods = B && !pro ? Object.assign({}, B.mods) : C ? Object.assign({}, C.mods) : {};
  if (B) Object.assign(c, { bk, bname: B.name, spd: B.spd || 1, acc: B.acc || 1, nades: pro ? 0 : B.nades || 0 });
  if (C) Object.assign(c, { crew: C, bname: C.name, spd: C.spd || 1, acc: C.acc || 1, nades: C.nades || 0 });
  if (e.bag && pro) c.stash = e.bag.map(i => Object.assign({}, i));
  if (e.pmc) { Object.assign(c, { spr: SPR.pmc, pmc: true, bname: 'ЧВК', bag: [], looted: 0, spd: 1.1, acc: FOE.pmcAcc }); c.max = c.hp = FOE.pmcHp; mods.sight = 'reddot'; mods.grip = 'grip'; }
  for (const sl in mods) if (!modFits(w, mods[sl])) { const alt = modAlt(w, mods[sl]); if (alt) mods[sl] = alt; else delete mods[sl]; } // только то, что встаёт на этот ствол
  if (kind === 'raid' && !B) for (const sl of WEAPONS[w].slots) if (Math.random() < DANGER[S.m.danger].mods) { const ok = Object.keys(ITEMS).filter(k => ITEMS[k].slot === sl && modFits(w, k)); if (!ok.length) continue; mods[sl] = ok[Math.random() * ok.length | 0]; }
  if (kind === 'raid') { // снаряжение по опасности; роль по оружию
    const d = S.m.danger, r = Math.random();
    if (C && C.armor !== undefined) { if (C.armor) c.armor = { id: C.armor, dur: ITEMS[C.armor].dur }; }
    else if (B || e.pmc || r < 0.08 * d) c.armor = { id: B || e.pmc || r < 0.025 * d ? (d >= 4 ? 'vest3' : 'vest2') : 'vest1' }, c.armor.dur = ITEMS[c.armor.id].dur;
    // шлем: у охраны и боссов свой, у бандитов — по опасности; кто нарисован в каске, тот её и носит
    let h = e.pmc ? 'helm3' : B ? B.helm : C && C.helm;
    if (!B && !C && !e.pmc && (c.spr.look.helmet || Math.random() < 0.06 * d)) { const ok = HELM_POOL.filter(x => d >= x[1]); let q = Math.random() * ok.reduce((s, x) => s + x[2], 0); h = (ok.find(x => (q -= x[2]) < 0) || ok[0])[0]; }
    if (h) { c.helmet = { id: h, dur: ITEMS[h].dur }; c.spr = withHelm(c.spr, h); }
    const own = B && B.loot.find(l => ITEMS[l[0]].type === 'pack'); // рюкзак из добычи главаря надет на нём
    if (own) c.pack = own[0]; else if (e.pmc || Math.random() < 0.1 * d) c.pack = d >= 4 && Math.random() < .4 ? 'pack3' : Math.random() < .5 ? 'pack2' : 'pack1';
    if (!B && !e.pmc && !C) { if (WEAPONS[w].cls === 'rifle') Object.assign(c, { sight: 300, acc: 0.7 }); else if (WEAPONS[w].cls === 'shotgun') c.spd = 1.25; else if (WEAPONS[w].cls === 'mg') { c.max = c.hp = FOE.gunnerHp; c.spd = 0.85; } }
  }
  const ap = kind === 'raid' && Math.random() < (e.pmc || B && S.m.danger >= 3 ? FOE.eliteAp : B ? 0 : Math.max(0, S.m.danger - 3) * FOE.ap) && AP_OF[WEAPONS[w].ammo];
  return Object.assign(c, { weapon: Object.assign({ id: w, mag: magOf({ id: w, mods }), mods }, ap ? { ammo: ap } : {}), boss: !!e.boss, home: { x: c.x, y: c.y }, state: 'idle', path: null, repath: 0, react: 0,
    wait: Math.random() * 2, strafe: 0, sdir: 0, last: null, lost: 0, dmgMul: pro ? 0.6 : B ? FOE.bossDmg : FOE.dmg, sight: c.sight || (B ? B.sight || 240 : e.pmc ? 260 : 200), spd: c.spd || 1, acc: c.acc || 1, burst: 0, aim: Math.random() * 6 });
}
// добавка врагов на карту: каждый новый стоит рядом с кем-то из своих, с тем же оружием
function addFoes(m) {
  let n = moreFoes(m.enemies.length) - m.enemies.length; if (n <= 0) return;
  const sx = m.start.x / T | 0, sy = m.start.y / T | 0, seen = reach(m, sx, sy), src = m.enemies.filter(e => !e.boss && !e.pmc).sort(() => Math.random() - 0.5);
  for (const e of src) {
    if (n <= 0) break; const C = [], d0 = Math.min(18, Math.hypot(e.tx - sx, e.ty - sy));
    for (let y = e.ty - 3; y <= e.ty + 3; y++) for (let x = e.tx - 3; x <= e.tx + 3; x++) if (inb(m, x, y) && seen[y * m.w + x] && Math.hypot(x - sx, y - sy) >= d0 && !m.enemies.some(o => o.tx === x && o.ty === y)) C.push([x, y]);
    if (!C.length) continue;
    const [tx, ty] = C[Math.random() * C.length | 0]; m.enemies.push(Object.assign({}, e, { tx, ty })); n--;
  }
}
// надписи HUD живут на странице, а не в сцене: без уборки реплики прошлой карты остались бы на экране навсегда
function clearHud(next) { $('hud').classList.remove('cine', 'mute');
  for (const el of document.querySelectorAll('#hud .bubble')) el.remove();
  if (S && (S.kind !== 'base' || next === 'prologue')) { radioCut(); $('rpop').classList.add('off'); $('qfail').classList.add('hidden'); } // с базы слова Деда о задании дозвучат и в рейде
}
function startScene(kind, opt = {}) {
  rrLeave(); if (kind === 'base') { replayEnd(); capBack(); } // игру закрыли посреди побега из плена
  const m = kind === 'prologue' ? buildPrologue() : kind === 'base' ? buildBase(SAVE) : opt.loc === 'final' ? buildFinal() : opt.loc === 'siege' ? buildSiege() : opt.loc === 'chase' ? buildChase() : opt.loc === 'heli' ? buildHeli() : opt.loc === 'train' ? buildTrain() : opt.loc === 'captive' ? buildCaptive() : opt.loc === 'sniper' ? buildSniper() : opt.loc === 'grom' ? buildGrom() : opt.loc === 'height' ? buildHeight() : opt.loc === 'fire' ? buildFire() : opt.loc === 'range' ? buildRange() : buildRaid(opt.loc, opt.seed, opt.story != null, SAVE.raids >= PMC_FROM);
  if (opt.loc !== 'range') fitBlocks(m); // в звуковом тире мешки — мишень: по ним слушают попадания
  if (kind === 'raid' && questNight(opt.loc)) { m.ambient = 0.72; m.tod = 'ночь'; }
  if (kind === 'prologue') proBarrel(m);
  clearHud(kind); chaseHum(false); heliHum(0); heliBar(false);
  S = { kind, m, t: 0, bullets: [], nades: [], parts: [], enemies: [], conts: [], cam: { x: 0, y: 0 }, cx: 0, cy: 0, shake: 0, flash: 0, hitT: 0,
    search: null, heal: null, ui: null, objIdx: 0, extractT: 0, bubbles: [], timer: kind === 'raid' ? 12 * 60 : 0, loc: opt.loc, kills: 0, ambient: m.ambient };
  if (kind === 'base') residents(m); else if (kind === 'raid') mealStart(!!opt.snap);
  S.ground = renderGround(m, m.seed);
  if (m.houses) readyHouses(m);
  // статистика рейда для экрана итогов
  S.st = { shots: 0, pellets: 0, hits: 0, dmg: 0, taken: 0, absorbed: 0, heals: 0, heads: 0, searched: 0, dist: 0, gun: {}, ammo: {}, skills: Object.assign({}, SAVE.skills), value0: gearValue(), exp0: SAVE.exp };
  const p = S.player = mkChar(m.start.x, m.start.y, SPR.player, 0);
  p.max = maxHP(); p.hp = Math.min(SAVE.hp + mealFx('hp'), p.max); p.weapon = null; syncHand(); p.stam = stamMax(); p.bleed = false; p.food = p.water = 100; p.recoil = 0;
  if (kind === 'prologue') m.enemies = proFoes(m);
  if (kind !== 'base') addFoes(m);
  for (const e of m.enemies) S.enemies.push(mkEnemy(e, kind));
  if (kind === 'prologue') proSetup();
  for (const c of m.conts) S.conts.push(Object.assign({}, c, { searched: false, label: c.name, name: CONT_NAMES[c.type], items: c.items ? c.items.map(i => Object.assign({}, i)) : (c.vault ? rollVault(c.vault) : rollLoot(c.type)).concat(kind === 'raid' && perk('lucky') && Math.random() < 0.4 ? rollLoot(c.type).slice(0, 1) : []) }));
  S.lights = m.lights.concat(m.objs.filter(o => o.light).map(o => ({ x: o.x, y: o.y - (o.type === 'lamp' ? 28 : 10), r: o.light.r, c: o.light.c, flick: o.type === 'firebarrel', gy: o.y - 2 })));
  for (const o of m.objs) if (o.type === 'lamp') S.lights.push({ x: o.x + 26, y: o.y - 72, r: 15, c: o.light ? o.light.c : '255,220,150', gy: o.y - 72 }); // сам плафон
  for (const e of m.extracts) S.lights.push({ x: e.x, y: e.y - 12, r: 56, c: e.cost ? '227,179,65' : '90,220,90', gy: e.y });
  for (const l of S.lights) l.poly = lightPoly(l);
  S.rain = m.rain ? Array.from({ length: 260 }, () => ({ x: Math.random() * VW, y: Math.random() * VH, s: 200 + Math.random() * 120 })) : [];
  SFX.amb(m.rain);
  MUSIC.scene(kind);
  if (opt.loc === 'final') finalSetup(opt.snap, opt.cp); else if (opt.loc === 'siege') siegeSetup(opt.snap); else if (opt.loc === 'chase') chaseSetup(); else if (opt.loc === 'heli') heliSetup(); else if (opt.loc === 'train') trainSetup(opt.snap, opt.cp); else if (opt.loc === 'captive') capSetup(opt.snap); else if (opt.loc === 'sniper') snSetup(opt.snap); else if (opt.loc === 'grom') gromSetup(opt.snap, opt.cp); else if (opt.loc === 'height') heightSetup(opt.snap, opt.cp); else if (opt.loc === 'fire') fireSetup(opt.cp); else if (opt.loc === 'range') rrSetup(); else if (kind === 'raid') { raidEvent(); S.snap0 = JSON.stringify(SAVE); } // snap0 — каким герой вышел в рейд: для провала боя с вертолётом
  if (opt.story != null) { // сюжет: предмет в своём месте на карте (сейф вагона связи), а где такого нет — в самом дальнем от старта контейнере, до которого можно дойти без ключа
    const seen = reach(m, m.start.x / T | 0, m.start.y / T | 0), st = STORY[S.story = opt.story], own = S.conts.find(c => c.story), c = own || S.conts.filter(c => c.type !== 'body' && seen[c.ty * m.w + c.tx]).sort((a, b) => Math.hypot(b.x - m.start.x, b.y - m.start.y) - Math.hypot(a.x - m.start.x, a.y - m.start.y))[0];
    c.items = [{ id: st.item, n: 1 }]; c.name = own ? own.label || 'Сейф связиста' : 'Тайник'; S.storyCont = c; log(st.intro, 'radio');
  }
  if (kind === 'raid') questSetup(); else if (kind === 'base') { firstQuest(); openLocs(); questGear(); }
  questComicLoad();
  closePanel(); camera(1, true);
}

// ---------- События рейда ----------
function raidEvent() {
  const ev = ['drop', 'fight', 'fog', 'drop', null][Math.random() * 5 | 0], p = S.player;
  if (ev === 'fog') { S.fogEv = true; }
  if (ev === 'drop') S.dropT = 60 + Math.random() * 150;
  if (ev === 'fight') {
    const far = S.enemies.filter(e => !e.boss && !e.crew && !e.pmc && dist(e, p) > 320); if (!far.length) return;
    const c = far[Math.random() * far.length | 0]; S.fight = { x: c.x, y: c.y, t: 18 };
    for (let k = 0; k < 3; k++) { const x = c.x + (Math.random() - .5) * 60, y = c.y + (Math.random() - .5) * 40; if (solidPx(S.m, x, y)) continue; const w = ['pm', 'toz'][k % 2];
      S.conts.push({ type: 'body', x, y, searched: false, name: 'Тело', body: { spr: SPR.bandits[k] }, items: [{ id: w, n: 1, mag: 0 }, ...rollLoot('bandit')] }); bloodDecal(S.ground, x, y - 3, true); }
    for (const e of far.filter(e => dist(e, c) < 120).slice(0, 3)) { e.hp = 25; e.state = 'search'; e.last = { x: c.x, y: c.y }; }
    log('Где-то идёт перестрелка. Бандиты делят территорию.', 'radio');
  }
}
function spawnDrop() {
  const pts = S.conts.filter(c => c.type !== 'body' && c.type !== 'pile' && !indoors(S.m, c.x / T | 0, c.y / T | 0)); if (!pts.length) return;
  const b = pts[Math.random() * pts.length | 0]; let x = b.x, y = b.y;
  for (const [dx, dy] of [[24, 0], [-24, 0], [0, 24], [0, -24]]) if (!solidPx(S.m, b.x + dx, b.y + dy) && !indoors(S.m, (b.x + dx) / T | 0, (b.y + dy) / T | 0)) { x = b.x + dx; y = b.y + dy; break; }
  const c = { type: 'airdrop', x, y, searched: false, name: CONT_NAMES.airdrop, items: [...rollLoot('airdrop'), ...rollLoot('airdrop')] };
  S.conts.push(c); S.drop = c;
  const l = { x, y: y - 10, r: 70, c: '255,70,50', gy: y, flick: true }; l.poly = lightPoly(l); S.lights.push(l);
  alertEnemies(x, y, 500); SFX.tone(90, 2, 0.08, 'sawtooth', 60);
  log('Самолёт сбросил груз! Ищи красный дым.', 'radio');
}

// ---------- Цикл ----------
let last = performance.now();
function frame(now) {
  let dt = clamp((now - last) / 1000, 0, 0.05); last = now; touchFit();
  if (S && S.slow > 0) { S.slow -= dt; dt *= 0.2; } // короткая задержка кадра на убийстве
  if (S && !screenOn && !touchPause()) update(dt); else if (S && S.chase) chaseHush(true); else heliHush();
  if (S) { S.fogDt = dt; render(dt); }
  achTick(now);
  requestAnimationFrame(frame);
}
function update(dt) {
  S.t += dt; touchTick(dt); stormTick(dt); dayTick(dt);
  const p = S.player;
  if (!p.dead) updatePlayer(p, dt);
  for (const e of S.enemies) if (!e.dead) updateEnemy(e, dt);
  separate(); updateBullets(dt); updateNades(dt); updateBarrels(dt); updateParts(dt);
  for (let i = S.bubbles.length - 1; i >= 0; i--) { const b = S.bubbles[i]; b.t -= dt; if (b.t <= 0 || b.c.dead) { if (b.el) b.el.remove(); S.bubbles.splice(i, 1); } }
  if (S.dropT > 0 && (S.dropT -= dt) <= 0) spawnDrop();
  if (S.fight && S.fight.t > 0) { S.fight.t -= dt; if (Math.random() < dt * 4) { const h = hear(S.fight.x, S.fight.y, 1400); SFX.shot(['pm', 'ak74', 'mp133'][Math.random() * 3 | 0], { v: h.v * 0.55, pan: h.pan, muff: true }); } }
  S.shake = Math.max(0, S.shake - dt * 18); { const k = Math.exp(-13 * dt); S.kx = (S.kx || 0) * k; S.ky = (S.ky || 0) * k; } S.flash = Math.max(0, S.flash - dt * 1.5); S.hitT -= dt;
  p.flash -= dt; for (const e of S.enemies) e.flash -= dt;
  if (S.kind === 'raid' && !p.dead) { S.timer -= dt; if (S.timer <= 0 && !S.siege) die('Время рейда вышло. Ты пропал без вести.'); else updateExtract(dt); updateQuest(dt); }
  if (S.final) updateFinal(dt); if (S.siege) updateSiege(dt); if (S.chase) updateChase(dt); if (S.heli) updateHeli(dt); if (S.train) updateTrain(dt); if (S.cap) updateCaptive(dt); if (S.sn) updateSniper(dt); if (S.grom) updateGrom(dt); if (S.fl) updateHeight(dt); if (S.ff) updateFire(dt); if (S.cv) updateConvoy(dt);
if (S.rr) updateRR(dt);
  if (S.kind === 'prologue') { updatePro(dt); updateObjectives(); updateTut(dt); }
  if (S.kind === 'base') updateBaseTut(dt);
  // медпункт: медленное восстановление на базе
  if (S.kind === 'base' && !p.dead) {
    const l = SAVE.modules.medstation;
    if (l && p.hp < p.max) { p.hp = Math.min(p.max, p.hp + 0.5 * l * dt); p.bleed = false; }
    if (SAVE.hp !== p.hp) { SAVE.hp = p.hp; if ((S.t | 0) !== ((S.t - dt) | 0)) { writeSave(); if (S.ui && S.ui.kind === 'module' && S.ui.tab !== 'items') medLive(); else if (S.ui && S.ui.kind !== 'trader' && S.ui.kind !== 'folk' && !TOUCH) refreshPanel(); /* на телефоне перерисовка сорвала бы палец с вещи; здоровье обновит updateHUD */ } }
  }
  if (S.ui && S.ui.cont && contDist(S.ui.cont, p) > 34) closePanel();
  if (S.ui && S.ui.kind === 'pay' && dist(p, S.ui.e) > 34) closePanel();
  mouse.pressed = false;
  camera(dt);
}

// ---------- Игрок ----------
// куда смотрит ствол: указатель плюс качка джипа в погоне (chase.js)
const aimX = () => S.chase ? clamp(mouse.x + S.chase.swx, 0, VW - 1) : mouse.x, aimY = () => S.chase ? clamp(mouse.y + S.chase.swy, 0, VH - 1) : mouse.y;
const numb = p => p.numb > S.t; // обезболен: переломы не мешают
function playerSpread(wd) {
  const p = S.player;
  return (p.recoil || 0) + (p.arm && !numb(p) ? 1.35 : 1) * wd.spread * modStat(p.weapon, 'spread') * (1 - 0.04 * lvl('shooting')) * (SAVE.modules.range >= 2 ? 0.85 : 1) * (p.moving ? 1 + (p.sprint ? 1.2 : 0.4) * modStat(p.weapon, 'move') : 1) * (1 + (0.45 * modStat(p.weapon, 'ads') - 1) * p.raise); // p.raise — насколько вскинул: точность прицела приходит за aimT
}
function updatePlayer(p, dt) {
  let dx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), dy = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  if (TC.mx || TC.my) { dx = TC.mx; dy = TC.my; } // стик телефона
  if (S.chase || S.final && S.final.ride || S.train && (S.train.out || trainHold(!!(dx || dy))) || S.heli && utesHold(!!(dx || dy)) || S.cv && cvHold(!!(dx || dy))) dx = dy = 0; // стоит у пулемёта; прыгнул с поезда
  const mv = !!(dx || dy); if (mv) { const l = Math.hypot(dx, dy); dx /= l; dy /= l; }
  p.ads = mouse.aim && !S.ui && (S.kind !== 'base' || inRange()); // ПКМ: прицеливание
  // перегруз: до 150% лимита — медленнее и выносливость тратится быстрее, дальше бег недоступен
  const over = p.over = S.kind === 'base' ? 0 : carryKg() / kgMax(), adr = p.adr > S.t;
  const sprint = mv && (keys.ShiftLeft || keys.ShiftRight) && p.stam > 0 && !S.heal && !p.ads && !(p.leg && !numb(p)) && over <= 1.5;
  let sp = 62;
  if (sprint) { sp = 100 * clothB('run'); if (!adr) p.stam -= dt * (over > 1 ? 1.5 : 1); xp('endurance', dt * 0.6); } else p.stam = Math.min(stamMax(), p.stam + dt * (p.water < 20 ? 0.25 : 0.5) * clothB('regen') * (over > 1 ? 0.5 : 1));
  if (over > 1) { sp *= Math.max(0.6, 1 - (over - 1) * 0.8); if (mv) xp('strength', dt * 0.3); }
  if (adr) sp *= 1.15;
  if (p.leg && !numb(p)) sp *= 0.65;
  p.recoil *= Math.exp(-5 * dt);
  // голод и жажда: только в рейде
  if (S.kind === 'raid' && !S.chase) {
    const hung = (perk('camel') ? 0.65 : 1) * clothB('food') * mealFx('hung', 1); p.food = Math.max(0, p.food - 0.07 * hung * dt); p.water = Math.max(0, p.water - (sprint ? 0.22 : 0.1) * hung * dt);
    if (!p.food || !p.water) { p.hp -= 0.6 * dt; if (p.hp <= 0) return die(p.water ? 'Умер от истощения.' : 'Умер от обезвоживания.'); }
  }
  if (S.heal) sp *= 0.5;
  if (p.ads) sp *= 0.55;
  if (mv && S.search) S.search = null;
  moveChar(p, dx * sp * dt, dy * sp * dt);
  p.moving = mv; p.sprint = sprint; if (mv) p.anim += dt * (sprint ? 12 : 8);
  const w = { x: aimX() + S.cx, y: aimY() + S.cy };
  p.aim = Math.atan2(w.y - (p.y - GUN_Y), w.x - p.x);
  if (p.bleed) { p.hp -= dt * 1.2; if (Math.random() < dt * 1.5) bloodDecal(S.ground, p.x, p.y, false); if (p.hp <= 0) return die('Истёк кровью.'); }
  raiseTo(p, p.ads && p.reload <= 0 && !S.heal && !S.chase, dt, p.weapon ? 1 / (aimT(p.weapon) * clothB('aim')) : 7);
  p.cool -= dt;
  if (p.reload > 0) { p.reload -= dt; if (p.reload <= 0) finishReload(p); }
  if (S.heal) { S.heal.t += dt; if (S.heal.t >= S.heal.dur) finishHeal(); }
  if (S.search) { S.search.t += dt; if (S.search.t >= S.search.dur && S.search.done) { const f = S.search.done; S.search = null; f(); } else if (S.search.t >= S.search.dur) { const c = S.search.c; S.search = null; c.searched = true; S.st.searched++; xp('search', 4); if (S.kind === 'raid') { dailyEvent('search', {}); gainExp(EXP.search); } openLoot(c); } }
  const wd = p.weapon && WEAPONS[p.weapon.id];
  if (S.kind === 'base') { updateRange(p, wd); updateBag(p, dt); }
  if (wd && mouse.down && !S.ui && !(S.train && S.train.out) && S.kind !== 'base' && p.cool <= 0 && p.reload <= 0 && !S.heal && (wd.auto || mouse.pressed)) {
    if (p.weapon.id === 'flame') flFire(); else if (p.weapon.id === 'rpg') S.chase ? chaseRocket() : S.sn ? snRocket() : S.train ? trainShot() : S.grom ? gromRocket() : rpgFire(); else if (p.weapon.mag > 0) { fire(p, p.aim, wd, playerSpread(wd)); p.weapon.mag--; p.cool = wd.rate + (S.rr ? Math.max(p.cool, -.02) : 0); }
    else { SFX.dry(); p.cool = 0.3; startReload(p); }
  }
}
function moveChar(c, dx, dy) {
  const m = S.m, hit = (x, y) => solidPx(m, x - 4, y - 5) || solidPx(m, x + 4, y - 5) || solidPx(m, x - 4, y) || solidPx(m, x + 4, y);
  let ok = true;
  if (dx) { c.x += dx; if (hit(c.x, c.y)) { c.x -= dx; ok = false; } }
  if (dy) { c.y += dy; if (hit(c.x, c.y)) { c.y -= dy; ok = false; } }
  return ok;
}
function separate() {
  if (S.chase) return; // в погоне все сидят по местам
  const all = [S.player, ...S.enemies, ...(S.allies || [])].filter(c => !c.dead);
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < 9 && d > 0.01) { const k = (9 - d) / 2 / d; moveChar(a, -dx * k, -dy * k); moveChar(b, dx * k, dy * k); }
  }
}
// патроны: в оружии w.ammo — заряженный тип (нет поля — обычные). Перезарядка берёт тот же тип, если он кончился — другой того же калибра
const ammoOf = w => w.ammo || WEAPONS[w.id].ammo;
const ammoTypes = w => { const b = WEAPONS[w.id].ammo; return AP_OF[b] ? [b, AP_OF[b]] : [b]; };
const reloadT = w => WEAPONS[w.id].reload * modStat(w, 'rel') * (perk('quick') ? 0.8 : 1) * clothB('rel');
function setAmmo(w, id) { if (id === WEAPONS[w.id].ammo) delete w.ammo; else w.ammo = id; }
// вернуть патроны из магазина в inv (не влезло — на землю в рейде)
function returnRounds(w, inv, cap) { if (!w.mag) return; const id = ammoOf(w), n = invAdd(inv, id, w.mag, cap); if (n < w.mag && S.kind !== 'base') dropToGround({ id, n: w.mag - n }); w.mag = 0; }
function startReload(p, want) {
  const w = p.weapon; if (!w || p.reload > 0 || w.id === 'flame') return; // огнемёт заправляют у баллонов
  if (inRange()) { rangeReload(p); return; }
  if (WEAPONS[w.id].belt || S.sn || S.rr) { if (w.mag < magOf(w)) { p.reload = p.reloadDur = reloadT(w); SFX.reloadGun(w, p.reload, 1, null, () => p.reload > 0 && p.weapon === w && !p.dead); } return; }
  const cur = ammoOf(w), am = want || (invCount(SAVE.backpack, cur) ? cur : ammoTypes(w).find(k => invCount(SAVE.backpack, k)));
  if (!want && w.mag >= magOf(w)) return;
  if (!am) { log('Нет патронов: ' + ITEMS[WEAPONS[w.id].ammo].name, 'red'); return; }
  p.reload = p.reloadDur = reloadT(w); p.reloadAmmo = am;
  SFX.reloadGun(w, p.reload, Math.min(magOf(w) - w.mag, invCount(SAVE.backpack, am)), null, () => p.reload > 0 && p.weapon === w && !p.dead);
}
function finishReload(p) {
  if (p.reloadAmmo === 'range') { S.rng.mag = magOf(p.weapon); return; }
  const w = p.weapon, am = p.reloadAmmo || ammoOf(w); if (WEAPONS[w.id].belt || S.sn || S.rr) { w.mag = magOf(w); return; }
  if (am !== ammoOf(w)) { returnRounds(w, SAVE.backpack, bagSlots()); setAmmo(w, am); }
  w.mag += invTake(SAVE.backpack, am, magOf(w) - w.mag);
}
// [T] — зарядить другой тип патронов того же калибра
function switchAmmo() {
  const p = S.player, w = p.weapon; if (!w || p.reload > 0) return;
  const next = ammoTypes(w).find(k => k !== ammoOf(w) && invCount(SAVE.backpack, k));
  if (!next) { log('В рюкзаке нет других патронов к ' + ITEMS[w.id].name); return; }
  log('Заряжаю: ' + ITEMS[next].name); startReload(p, next);
}
function startHeal(id, inv = SAVE.backpack) {
  const p = S.player; if (S.heal || p.dead) return;
  const has = k => invCount(inv, k) > 0;
  if (!id) {
    if (p.bleed && has('tourniquet') && !has('bandage')) id = 'tourniquet';
    else if (p.hp < p.max * 0.6 && has('medkit')) id = 'medkit';
    else if (has('bandage') && (p.bleed || p.hp < p.max)) id = 'bandage';
    else if (has('medkit') && p.hp < p.max) id = 'medkit';
    else if ((p.leg || p.arm) && has('splint')) id = 'splint';
    else if (has('stew') && p.hp < p.max) id = 'stew';
  }
  if (!id || !has(id)) { log(p.hp < p.max || p.bleed ? 'Нет медицины' : 'Здоровье в норме'); return; }
  if (ITEMS[id].repair && !wornOut()) { log('Чинить нечего: надетая защита цела'); return; }
  S.heal = { id, t: 0, dur: ITEMS[id].time * (perk('medic') ? 0.7 : 1) * clothB('heal'), inv };
}
// самая изношенная из надетых вещей — её чинит ремкомплект
const wornOut = () => Object.keys(WORN).map(s => SAVE[s]).filter(o => o && o.dur < ITEMS[o.id].dur).sort((a, b) => a.dur / ITEMS[a.id].dur - b.dur / ITEMS[b.id].dur)[0];
function finishHeal() {
  const h = S.heal, p = S.player; S.heal = null;
  const R = ITEMS[h.id].repair, w = R && wornOut(); if (R && !w) return; // защиту сняли или потеряли, пока чинили
  if (!invTake(h.inv, h.id, 1)) return;
  const it = ITEMS[h.id];
  if (R) { w.dur = Math.min(ITEMS[w.id].dur, w.dur + R); SFX.reload(); log(`Починено: ${ITEMS[w.id].name}, ${Math.ceil(w.dur)}/${ITEMS[w.id].dur}`); if (S.kind === 'base') writeSave(); refreshPanel(); return; }
  if (it.boost) p.adr = Math.max(p.adr || 0, S.t + it.boost); if (it.numb) p.numb = Math.max(p.numb || 0, S.t + it.numb);
  S.st.heals++; p.hp = Math.min(p.max, p.hp + it.heal); if (it.stopBleed) p.bleed = false;
  if (it.fix) p.leg = p.arm = false; if (it.food) p.food = Math.min(100, p.food + it.food); if (it.drink) p.water = clamp(p.water + it.drink, 0, 100);
  xp('vitality', 2); log('Использовано: ' + it.name); refreshPanel();
}
// слот: основное оружие / оружие на ремне / пистолет / броня / рюкзак; старая вещь уходит в inv
const EQUIP = ['weapon', 'sling', 'pistol', 'helmet', 'armor', 'pack'];
const WORN = { armor: 'Бронежилет разбит', helmet: 'Шлем разбит' }; // защита с прочностью
// сколько процентов урона гасит надетое в слоте s
const protOf = s => SAVE[s] && SAVE[s].dur > 0 ? Math.round(ITEMS[SAVE[s].id].prot * 100) : 0;
const slotOf = it => ITEMS[it.id].type === 'weapon' && WEAPONS[it.id].pistol ? 'pistol' : ITEMS[it.id].type;
const GUN_SLOTS = ['weapon', 'sling', 'pistol'], LONG_SLOTS = ['weapon', 'sling']; // LONG_SLOTS — слоты, между которыми длинный ствол можно перевешивать
const fitsSlot = (it, s) => slotOf(it) === s || (s === 'sling' && slotOf(it) === 'weapon');
// куда вещь наденется сама: второй длинный ствол — на свободный ремень
const wearSlot = it => { const s = slotOf(it); return s === 'weapon' && SAVE.weapon && !SAVE.sling ? 'sling' : s; };
// пустой слот, в который вещь сама наденется, когда её подбирают или покупают
const freeSlot = it => { const s = wearSlot(it); return EQUIP.includes(s) && !SAVE[s] ? s : null; };
// длинные стволы, которые сейчас не в руках, — висят за спиной
const slung = () => S.fl ? [] : LONG_SLOTS.filter(s => (s !== SAVE.hand || S.chase || S.heli && S.heli.gun || S.cv && S.cv.gun || S.grom && S.grom.gun || S.final && S.final.gun) && SAVE[s]).map(s => SAVE[s]);
function swapSling() { [SAVE.weapon, SAVE.sling] = [SAVE.sling, SAVE.weapon]; syncHand(); SFX.pick(); }
// в руках — выбранный слот, а если он пуст — другой
function syncHand() {
  if (S && S.chase) { S.player.weapon = S.chase.gun; return; } // в погоне в руках всегда пулемёт
  if (S && S.train && S.train.gun) { S.player.weapon = S.train.gun; return; } // у пушки бронепоезда
  if (S && S.final && S.final.gun) { S.player.weapon = S.final.gun; return; } // пулемёт в кузове
  if (S && S.grom && S.grom.gun) { S.player.weapon = S.grom.gun; return; } // труба из ящика
  if (S && S.fl && S.fl.on) { S.player.weapon = S.fl.gun; return; } // огнемёт на высоте
  if (S && S.sn) { S.player.weapon = S.sn.gun; return; } // винтовка Деда
  if (S && S.rr) { S.player.weapon = S.rr.gun; return; } // звуковой тир
  if (S && S.cv && S.cv.gun) { S.player.weapon = S.cv.gun; return; } // «Утёс» у разбитой колонны
  if (S && S.heli && S.heli.gun) { S.player.weapon = S.heli.gun; return; } // стоит у «Утёса» на аэродроме
  if (!SAVE[SAVE.hand]) SAVE.hand = GUN_SLOTS.find(s => SAVE[s]) || 'pistol';
  if (S && S.player && S.player.weapon !== SAVE[SAVE.hand]) { S.player.weapon = SAVE[SAVE.hand]; S.player.reload = S.player.raise = 0; }
}
function setHand(h) {
  if (S.chase) { log('Ты за пулемётом: свой ствол не нужен'); return; }
  if (S.final && S.final.gun) return;
  if (S.fl && (S.fl.on ? SAVE[h] : SAVE.hand === h)) { flSwap(S.fl.on && h); return; }
  if (S.grom && S.grom.gun) { S.grom.gun = null; syncHand(); if (SAVE.hand === h) return; }
  if (S.cv && S.cv.on) { cvLeave(); if (SAVE.hand === h) return; }
  if (S.heli && S.heli.rpg) { rpgDrop(); if (!S.heli.on && SAVE.hand === h) return; } if (S.heli && S.heli.on) { utesLeave(); if (SAVE.hand === h) return; }
  if (!SAVE[h]) { log({ weapon: 'Нет основного оружия', sling: 'На ремне ничего нет', pistol: 'Нет пистолета' }[h]); return; }
  if (SAVE.hand === h) return;
  SAVE.hand = h; syncHand(); SFX.click(); log('В руках: ' + ITEMS[SAVE[h].id].name); refreshPanel();
}
function equip(it, inv = SAVE.backpack, s = wearSlot(it)) {
  const old = SAVE[s], back = old && Object.assign({ id: old.id, n: 1 }, ex(old));
  if (s === 'pack') {
    const after = bagSlots() - (old ? ITEMS[old.id].slots : 0) + ITEMS[it.id].slots, own = inv === SAVE.backpack;
    if (!fitAll(back && own ? [...SAVE.backpack, back] : SAVE.backpack, BAG_W, after)) { log('Сначала разгрузи рюкзак', 'red'); return false; }
    if (back && own) inv.push(back); else if (back && !putItem(inv, back, capFor(inv), it)) { log(`Некуда положить: ${ITEMS[back.id].name}`, 'red'); return false; }
  } else if (back && !putItem(inv, back, capFor(inv), it)) { // прежняя вещь — на место новой, если влезает
    if (!overflow(back)) { log(`Некуда положить: ${ITEMS[back.id].name}`, 'red'); return false; }
  }
  SAVE[s] = Object.assign({ id: it.id }, ex(it));
  if (GUN_SLOTS.includes(s)) { if (SAVE[s].mag == null) SAVE[s].mag = 0; if (S.player.weapon === old || !S.player.weapon) SAVE.hand = s; S.player.weapon = null; syncHand(); }
  if (WORN[s] && SAVE[s].dur == null) SAVE[s].dur = ITEMS[it.id].dur;
  log((s === 'sling' ? 'На ремне: ' : 'Надето: ') + ITEMS[it.id].name); return true;
}
// рюкзак снимается, только если вещи (и он сам, когда кладём внутрь) влезут без него
function packOff(own) {
  const o = SAVE.pack, it = Object.assign({ id: o.id, n: 1 }, ex(o));
  if (!fitAll(own ? [...SAVE.backpack, it] : SAVE.backpack, BAG_W, bagSlots() - ITEMS[o.id].slots)) { log('Сначала разгрузи рюкзак', 'red'); return null; }
  return it;
}
function equipAt(inv, i, s) { const it = inv.splice(i, 1)[0]; if (it && !equip(it, inv, s)) inv.splice(i, 0, it); }
function unequip(s, inv, max, at) {
  const o = SAVE[s], own = inv === SAVE.backpack; if (!o) return;
  if (s === 'pack') { const it = packOff(own); if (!it) return; if (own) inv.push(it); else if (!putItem(inv, it, max, at)) { log('Нет места', 'red'); return; } SAVE.pack = null; return; }
  const it = Object.assign({ id: o.id, n: 1 }, ex(o));
  if (!putItem(inv, it, max, at)) { if (!own || S.kind === 'base') { log('Нет места', 'red'); return; } dropToGround(it); }
  SAVE[s] = null; syncHand();
}
function swapWeapon() {
  if (S.chase) { setHand(); return; } if (S.fl) { flSwap(); return; }
  const have = GUN_SLOTS.filter(s => SAVE[s]); // по кругу: основное, на ремне, пистолет
  if (have.length > 1) { setHand(have[(have.indexOf(SAVE.hand) + 1) % have.length]); return; }
  const i = SAVE.backpack.findIndex(it => ITEMS[it.id].type === 'weapon');
  if (i < 0) { log('В рюкзаке нет другого оружия'); return; }
  const s = wearSlot(SAVE.backpack[i]); equipAt(SAVE.backpack, i, s); if (SAVE[s]) setHand(s); refreshPanel();
}

// ---------- Стрельба ----------
// голова на спрайте: x-5..x+4, от y-21 до y-12 (со шлемом)
function onHead(e, x, y) { return Math.abs(x - e.x + 0.5) <= 5 && y >= e.y - 22 && y <= e.y - 12; }
// враг, чья голова под точкой; стоящий ближе к камере перекрывает остальных
function headUnder(x, y) { let r = null; for (const e of S.enemies) if (!e.dead && onHead(e, x, y) && (!r || e.y > r.y)) r = e; return r; }
// крит: курсор был на голове в момент выстрела (или голова сама пришла в эту точку) и разброс не увёл пулю мимо
function headshot(c, b) {
  if (!b.aim || c !== b.mark && !onHead(c, b.aim.x, b.aim.y)) return false;
  return Math.abs((c.x - b.x) * b.vy - (c.y - 17 - b.y) * b.vx) / Math.hypot(b.vx, b.vy) <= 5;
}
function fire(c, ang, wd, spread) {
  const ox = c.x + Math.cos(ang) * 11, oy = c.y - GUN_Y + Math.sin(ang) * 11;
  const mul = (S.sn && c === S.player ? SN.gun : 1) * (c.team === 0 ? (SAVE.modules.workbench >= 3 ? 1.15 : 1) : c.dmgMul), rng = c.team === 0 ? modStat(c.weapon, 'range') : 1, quiet = gunQuiet(c.weapon);
  const ps = c.weapon ? gunPose(c.weapon, ang, c.raise) : { muz: 11, up: 0 }, gl = ps.muz; // вспышка — у дула нарисованного ствола
  // тип патронов: бронебойные режут броню, пуля 12к — один тяжёлый снаряд вместо дроби
  const A = ITEMS[c.weapon ? ammoOf(c.weapon) : wd.ammo], slug = A.slug && wd.pellets > 1, n = slug ? 1 : wd.pellets;
  const dmg = (slug ? wd.dmg * wd.pellets * 0.6 : wd.dmg * (A.dmg || 1)) * mul, pen = (A.pen || 0) + (c.team === 0 && perk('pierce') ? 0.15 : 0);
  const aim = c.team === 0 && S.kind !== 'base' ? { x: aimX() + S.cx, y: aimY() + S.cy } : null, mark = aim && headUnder(aim.x, aim.y);
  const far = mark ? Math.max(1, Math.hypot(aim.x - ox, aim.y - oy)) : 0, lift = mark ? mark.y - aim.y - 8 : 0; // пуля в голову поднимается к ней: иначе врага у стены спасала бы стена
  const air = c === S.player && (S.sn || heliAimed(aim)) || c.roof; // по вертолёту пули летят поверх стен
  const fast = c === S.player && wd.vel ? wd.vel / 430 : 1; // у врагов пуля прежняя: от неё ещё можно уйти
  for (let i = 0; i < n; i++) {
    const a = ang + (Math.random() - 0.5) * 2 * spread * (slug ? 0.4 : 1), v = 430 * fast * (0.9 + Math.random() * 0.2);
    S.bullets.push({ x0: c.x + Math.cos(ang) * gl, y0: c.y - GUN_Y + Math.sin(ang) * gl, aim, mark, far, lift, fly: 0, up: ps.up, x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: wd.life * rng * (slug ? 1.7 : 1) * (0.85 + Math.random() * 0.3) / fast, dmg, pen, air, team: c.team, src: c, gun: c.weapon && c.weapon.id });
  }
  if (c.team === 0) { S.st.shots++; S.st.pellets += n; gunSt(c.weapon.id).shots++; if (c === S.player) spent(ammoOf(c.weapon)); }
  muzzleFx(c, c.x + Math.cos(ang) * gl, c.y - GUN_Y - ps.up + Math.sin(ang) * gl, ang, wd, quiet);
  S.parts.push({ k: 'casing', x: c.x, y: c.y, z: 8, vx: -Math.sin(ang) * 40 + (Math.random() - .5) * 20, vy: Math.cos(ang) * 20, vz: 50, t: 1.2, c: wd.snd === 2 ? '#b0402c' : wd.snd ? '#c8a24a' : '#b8a060', w: wd.snd === 2 ? 3 : 2, ring: 1 });
  const id = c.weapon && c.weapon.id;
  if (c === S.player) { SFX.shot(id, null, quiet); if (id === 'mp133') SFX.pump(); else if (wd.bolt) SFX.boltAct(); } else { if (c.team !== 0) c.shotT = S.t + 1.5; SFX.shot(id, hear(c.x, c.y, 900), quiet, c); }
  if (c.team === 0) { const kick = wd.kick * modStat(c.weapon, 'kick') * (perk('steady') ? 0.8 : 1) * clothB('kick'); S.shake = Math.min(5, S.shake + kick * (c.ads ? 0.9 : 1.4)); { const k = kick * (c.ads ? 0.8 : 1.2); kickCam(-Math.cos(ang) * k, -Math.sin(ang) * k); } c.recoil = Math.min(0.07, c.recoil + kick * 0.006 * (wd.auto ? 1.7 : 1) * (c.ads ? 0.5 : 1)); /* очередь раскачивает сильнее одиночных */ alertEnemies(c.x, c.y, 300 * quiet); }
}
// ---------- Гранаты ----------
function throwGrenade() {
  if (S && S.cap && !S.cap.gear) { capStone(); return; } if (S && S.ff && S.ff.water > 0) { ffSplash(); return; }
  const p = S.player;
  if (p.dead || (p.throwCd || 0) > S.t) return;
  if (S.kind === 'base') { log('На базе гранаты не бросают'); return; }
  if (S.ui) closePanel();
  if (S.heal) { log('Сначала закончи лечение'); return; }
  if (!invTake(SAVE.backpack, 'grenade', 1)) { log('Нет гранат в рюкзаке', 'red'); return; }
  lob(p, mouse.x + S.cx, mouse.y + S.cy + 8);
  p.throwCd = S.t + 0.8; SFX.click(); log('Граната!', 'red');
  if (S.st) { gunSt('grenade').shots++; spent('grenade'); }
}
function lob(c, tx, ty) {
  const d = Math.min(150, Math.hypot(tx - c.x, ty - c.y)), a = Math.atan2(ty - c.y, tx - c.x), fly = 0.35 + d / 400;
  S.nades.push({ x: c.x, y: c.y, vx: Math.cos(a) * d / fly, vy: Math.sin(a) * d / fly, z: 10, vz: 120 * fly - 10 / fly, fuse: 2.1, own: c });
}
// один шаг полёта; им же считается путь вперёд, который видно на экране (nadeAhead)
function nadeStep(n, dt) {
  const nx = n.x + n.vx * dt, ny = n.y + n.vy * dt;
  // отскок от стен
  if (bulletSolid(S.m, Math.floor(nx / T), Math.floor(n.y / T))) n.vx *= -0.4; else n.x = nx;
  if (bulletSolid(S.m, Math.floor(n.x / T), Math.floor(ny / T))) n.vy *= -0.4; else n.y = ny;
  n.vz -= 240 * dt; n.z += n.vz * dt;
  if (n.z <= 0) { n.z = 0; if (n.vz < -30) { n.vz = -n.vz * 0.3; n.vx *= 0.45; n.vy *= 0.45; } else n.vz = 0; }
  if (!n.z && !n.vz) { const f = Math.exp(-7 * dt); n.vx *= f; n.vy *= f; } // катится и останавливается
}
function updateNades(dt) {
  for (let i = S.nades.length - 1; i >= 0; i--) {
    const n = S.nades[i]; n.fuse -= dt;
    nadeStep(n, dt); nadeTrail(n);
    if (n.fuse <= 0) { S.nades.splice(i, 1); if (n.quest) n.quest.spr = 'q_crater'; explode(n.x, n.y, n.own); }
  }
}
// ---------- Красные бочки ----------
// красная бочка (v: 1) взрывается от пули и от любого взрыва рядом; остаётся рваная, пройти нельзя, но стрелять поверх можно
const isFuel = o => o.type === 'barrel' && o.v === 1 && !o.burnt && !o.lit;
// own — кто подорвал, gun — из чего; соседние рвутся по очереди, а не разом
function lightBarrel(o, own, gun, t) { o.lit = true; (S.lit || (S.lit = [])).push({ o, own, gun, t }); }
function shotBarrel(tx, ty, b) { const o = S.m.objs.find(q => q.tx === tx && q.ty === ty && isFuel(q)); if (o) lightBarrel(o, b.src, b.gun, 0.04); }
function updateBarrels(dt) {
  for (const q of (S.lit || []).slice()) {
    if ((q.t -= dt) > 0) continue;
    const o = q.o; S.lit.splice(S.lit.indexOf(q), 1);
    o.burnt = true; o.bh = null; S.m.block[o.ty * S.m.w + o.tx] = 'low'; // сначала клетка открывается, иначе бочка заслонила бы всех от своего же взрыва
    explode(o.x, o.y - 6, q.own, { gun: q.gun, barrel: true });
  }
}
// долетит ли взрыв до предмета: его собственная клетка не мешает
function blastReach(x, y, o) {
  const ex = o.x, ey = o.ty * T + T / 2, n = Math.ceil(Math.hypot(ex - x, ey - y) / 4);
  for (let i = 1; i < n; i++) { const tx = Math.floor((x + (ex - x) * i / n) / T), ty = Math.floor((y + (ey - y) * i / n) / T); if (tx === o.tx && ty === o.ty) return true; if (bulletSolid(S.m, tx, ty)) return false; }
  return true;
}
function explode(x, y, own = S.player, by = { gun: 'grenade' }) {
  const R = own.r || 52;
  S.shake = Math.min(8, S.shake + 7); S.flash = Math.min(0.6, S.flash + 0.3); SFX.boom(hear(x, y, 900)); { const p = S.player, d = Math.max(20, Math.hypot(p.x - x, p.y - y)), k = Math.max(0, 1 - d / 320) * 6; kickCam((p.x - x) / d * k, (p.y - y) / d * k); }
  S.parts.push({ k: 'flash', cls: 'boom', lr: 130, x, y: y - 4, t: 0.12, a: 0, z: 0 }); boomFx(x, y);
  const cut = {}; for (let i = 0; i < 26; i++) { // осколки оставляют отметины на том, что рядом
    const a = i / 26 * 6.283 + Math.random() * 0.2, vx = Math.cos(a), vy = Math.sin(a);
    for (let d = 4; d < 60; d += 3) if (bulletSolid(S.m, Math.floor((x + vx * d) / T), Math.floor((y + vy * d) / T))) { const q = Math.floor((x + vx * d) / T) + ',' + Math.floor((y + vy * d) / T); if ((cut[q] = (cut[q] || 0) + 1) < 5) bulletImpact({ vx: vx * 400, vy: vy * 400, dmg: 1, team: 1, shrap: 1 }, x + vx * d, y + vy * d, 4 + Math.random() * 8, x + vx * (d - 3), y + vy * (d - 3)); break; }
  }
  for (let k = 0; k < 40; k++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 140; S.parts.push({ k: 'spark', x, y, z: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: 40 + Math.random() * 80, t: 0.4 }); }
  const g = S.ground.getContext('2d'); g.globalAlpha = 0.5; disc(g, x, y, 9, '#141412'); g.globalAlpha = 0.35; disc(g, x, y, 14, '#1c1c1a'); g.globalAlpha = 1;
  if (!own.mort) alertEnemies(x, y, 360); if (S.sn && !own.team) snBlast(x, y); if (S.train) trainBlast(x, y, own); if (S.grom) gromBlast(x, y, own); if (S.fl) flBlast(x, y, own); if (S.chase) chaseBlast(x, y, own); if (S.cv) cvBlast(x, y, own);
  for (const o of S.m.objs) if (isFuel(o)) { const d = Math.hypot(o.x - x, o.y - 6 - y); if (d <= R && blastReach(x, y, o)) lightBarrel(o, own, by.gun, 0.1 + d / R * 0.15); }
  for (const c of [S.player, ...S.enemies, ...(S.friend ? [S.friend] : []), ...(S.allies || [])]) {
    if (c.dead) continue;
    const d = Math.hypot(c.x - x, c.y - y); if (d > R || !shotClear(S.m, x, y - 2, c.x, c.y - 2)) continue;
    const a = Math.atan2(c.y - y, c.x - x), dmg = 110 * (1 - d / R) + 10;
    damage(c, dmg * (own.team ? FOE.nade : 1), { vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, team: own.team, src: own, gun: by.gun, blast: true, barrel: by.barrel });
  }
}
const canAlert = e => !e.dead && e.state !== 'combat' && !(S.final && e.hold > S.final.far) && !trainDeaf(e);
function alertEnemies(x, y, r) {
  if (S.pro && S.pro.calm) return; // первые бои пролога не поднимают остальных
  for (const e of S.enemies) if (canAlert(e) && Math.hypot(e.x - x, e.y - y) < r) { e.state = 'search'; e.last = { x, y }; e.path = null; e.lost = 0; }
}
// Пуля рядом: глушитель прячет сам выстрел, но не свист над ухом, не удар в стену и не упавшего соседа.
// Откуда стреляли, враг понимает примерно, с каждой новой пулей точнее
const NEAR = { pass: 40, hit: 80, wall: 45, far: 300 }; // пролёт мимо; попадание на виду; попадание за стеной; дальше far (как слышен обычный выстрел) к стрелку не бегут, осматриваются у себя
function nearShot(e, b) {
  if (e.nearT > S.t) return;
  const q = b.src, n = e.nearN = S.t - (e.nearT || -99) < 12 ? e.nearN + 1 : 1, err = Math.hypot(q.x - e.x, q.y - e.y) * 0.35 / n; e.nearT = S.t + 0.7;
  if (e.state === 'search' && e.last && Math.hypot(e.last.x - q.x, e.last.y - q.y) <= err) return; // уже знает точнее
  const d = Math.hypot(q.x - e.x, q.y - e.y), far = d > NEAR.far; let to = far ? { x: e.x, y: e.y } : { x: q.x, y: q.y };
  if (far) { const x = e.x + (q.x - e.x) / d * 50, y = e.y + (q.y - e.y) / d * 50; if (e.state === 'search') return; if (!e.still && !solidPx(S.m, x, y - 2)) to = { x, y }; }
  else for (let k = 0; k < 6; k++) { const a = Math.random() * 6.283, l = err * Math.sqrt(Math.random()), x = q.x + Math.cos(a) * l, y = q.y + Math.sin(a) * l; if (!solidPx(S.m, x, y - 2)) { to = { x, y }; break; } }
  if (e.state === 'idle') { e.startle = S.t + 0.4 + Math.random() * 0.5; if (!e.pmc && Math.random() < .6) bark(e, 'near'); }
  e.state = 'search'; e.last = to; e.path = null; e.lost = 0; e.wait = 0; e.goal = null; e.walkA = Math.atan2(q.y - e.y, q.x - e.x);
}
// x0, y0 — где пуля была в начале кадра; end — в этом кадре она во что-то попала или упала
function nearBullet(b, x0, y0, end) {
  if (S.pro && S.pro.calm) return;
  const dx = b.x - x0, dy = b.y - y0, l = Math.hypot(dx, dy) || 1, bx = b.x - dx / l * 5, by = b.y - dy / l * 5;
  for (const e of S.enemies) {
    if (!canAlert(e)) continue;
    const ex = e.x - x0, ey = e.y - 9 - y0, k = (ex * dx + ey * dy) / l; // сколько пуле лететь до ближайшей к врагу точки
    if (k >= 0 && k < l && Math.abs(ex * dy - ey * dx) / l < NEAR.pass && los(S.m, x0 + dx / l * k, y0 + dy / l * k, e.x, e.y - 2)) { nearShot(e, b); continue; }
    if (!end) continue;
    const d = Math.hypot(e.x - b.x, e.y - 9 - b.y); if (d < NEAR.wall || d < NEAR.hit && los(S.m, bx, by, e.x, e.y - 2)) nearShot(e, b);
  }
}
function updateBullets(dt) {
  const targets = [S.player, ...S.enemies]; if (S.friend) targets.push(S.friend); if (S.allies) targets.push(...S.allies);
  const pal = (c, b) => c.ally ? b.team === 0 : b.src.ally && c.team === 0; // отряд и герой друг друга не задевают
  for (let i = S.bullets.length - 1; i >= 0; i--) {
    const b = S.bullets[i], bx0 = b.x, by0 = b.y; b.life -= dt;
    const steps = Math.ceil(Math.hypot(b.vx, b.vy) * dt / 4); let dead = b.life <= 0;
    for (let s = 0; s < steps && !dead; s++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps;
      const h = b.hi ? 8 + (b.hi - 8) * Math.max(0, 1 - (b.fly += Math.hypot(b.vx, b.vy) * dt / steps) / b.far) : b.far ? 8 + b.lift * Math.min(1, (b.fly += Math.hypot(b.vx, b.vy) * dt / steps) / b.far) : 8; // высота пули над землёй
      if (b.shot && rangeHit(b, b.y - b.vy * dt / steps)) { dead = true; break; }
      if (S.fl && flStop(b, h)) { dead = true; break; }
      if (b.air ? S.sn && snStop(b, Math.floor(b.x / T), Math.floor((b.y + h) / T)) : bulletPx(S.m, b.x, b.y + h)) {
        bulletImpact(b, b.x, b.y + h, h, b.x - b.vx * dt / steps, b.y + h - b.vy * dt / steps); shotBarrel(Math.floor(b.x / T), Math.floor((b.y + h) / T), b);
        dead = true; break;
      }
      for (const c of targets) if (c.team !== b.team && !c.dead && !pal(c, b) && Math.abs(b.x - c.x) < 5 && b.y > c.y - (c === b.mark ? 22 : 17) && b.y < c.y - 1) { if (b.thru && b.thru.includes(c)) continue; damage(c, b.dmg, b); if (S.sn && b.gun === 'svd' && b.src === S.player) { (b.thru = b.thru || []).push(c); continue; } dead = true; break; }
      if (!dead && (S.chase && chaseHit(b) || S.heli && heliHit(b) || S.train && trainHit(b) || S.grom && gromHit(b) || S.fl && flHit(b) || S.cv && cvHit(b))) dead = true;
    }
    if (b.team !== 0 && !b.whiz && !S.player.dead && Math.hypot(b.x - S.player.x, b.y - S.player.y + 9) < 22) { b.whiz = 1; if (!dead) SFX.whiz(clamp((b.x - S.player.x) / 20, -1, 1)); }
    if (b.life <= 0 && !b.shot) groundHit(b);
    if (b.team === 0 && !b.shot && b.src) nearBullet(b, bx0, by0, dead);
    if (dead) { S.bullets.splice(i, 1); if (b.shot) rangeDone(b.shot); }
  }
}
function damage(c, dmg, b) {
  if (S.chase && c === S.player) { heroShield(dmg, b); return; }
  if (S.rr) { c.flash = 0.08; SFX.hit(c); return; } // в звуковом тире никто не ранен
  if (S.final && S.final.ride && c === S.player) dmg *= b.blast ? .15 : .3; // борта кузова: увернуться там нельзя
  if (b.src && b.src.mort) { if (c.ally) return; if (c === S.player) dmg *= .3; c.byMort = S.t; } // мина на мосту; своих не валит, иначе герой только и бегает их поднимать
  if (S.grom && b.src === S.grom.V.shellBy && c === S.player) dmg *= .6; // снаряд БТР: больно, но не насмерть
  if (S.grom && S.grom.boom && c === S.player) dmg *= .1; // БТР взрывается тремя взрывами сразу: героя оглушит, но не убьёт в миг победы
  if (S.fl && S.fl.stage === 7 && c === S.player) return; // высота взята: догорающие бочки победу не отнимут
  if (S.train && S.train.gun && c === S.player) dmg *= .35; // за бронёй башни
  if (S.cv && S.cv.on && c === S.player && !b.blast) dmg *= CV.bags;
  if (S.heli && S.heli.on && c === S.player && b.gun !== 'grenade') dmg *= HL.bags; // мешки вокруг «Утёса»
  if (c === S.friend) { friendHit(c, b); return; }
  if (c.ally) { allyHit(c, dmg, b); return; }
  { const v = Math.hypot(b.vx, b.vy); if (v > 480) b = Object.assign({}, b, { vx: b.vx / v * 430, vy: b.vy / v * 430 }); } // от быстрой пули кровь и искры летят не дальше обычного
  if (c.team === 0) dmg *= diff().dmg;
  // попадание в голову — только пулей; взрыв бьёт по корпусу
  const head = !b.blast && (c.team === 0 ? Math.random() < HEAD.foe : headshot(c, b)), part = head ? 'helmet' : 'armor';
  const arm = c.team === 0 ? SAVE[part] : c[part]; if (head) dmg *= c.team === 0 ? HEAD.foeDmg : HEAD.crit;
  if (arm && arm.dur > 0) {
    const full = dmg * ITEMS[arm.id].prot, ab = full * (1 - Math.min(1, b.pen || 0)); arm.dur = Math.max(0, arm.dur - full); dmg -= ab;
    if (c.team === 0) { S.st.absorbed += ab; if (!arm.dur) log(WORN[part], 'red'); }
    if (head) { SFX.tone(1500, 0.12, 0.08, 'triangle', 700); for (let k = 0; k < 5; k++) S.parts.push({ k: 'spark', x: c.x, y: c.y, z: 17, vx: -b.vx * .1 + (Math.random() - .5) * 70, vy: (Math.random() - .5) * 50, vz: 30 + Math.random() * 40, t: 0.25 }); } // звон и искры
  }
  const real = Math.min(dmg, Math.max(0, c.hp));
  if (c.team === 0) { S.st.taken += real; S.killer = b.src; } else if (b.team === 0) { const g = gunSt(b.gun); if (!b.barrel) { S.st.hits++; g.hits++; } S.st.dmg += real; g.dmg += real; S.lastGun = b.gun; }
  c.hp -= dmg; c.byBarrel = b.barrel; c.byBlast = b.blast; c.flash = 0.08; SFX.hit(c); if (c.sure && c.hp <= 0) c.hp = 1; // засада пролога успевает выстрелить
  for (let k = 0; k < 6; k++) S.parts.push({ k: 'blood', x: c.x, y: c.y, z: 8, vx: b.vx * .08 + (Math.random() - .5) * 50, vy: b.vy * .08 + (Math.random() - .5) * 30, vz: 20 + Math.random() * 40, t: 0.6 });
  puff(c.x + b.vx * .01, c.y, 9, '#7a1a1a', 2, 0.3, b.vx * .05, 0.5);
  bloodDecal(S.ground, c.x + b.vx * .02, c.y + b.vy * .02, false);
  if (c.team === 0) {
    S.shake = Math.min(5, S.shake + 3); S.flash = Math.min(0.8, S.flash + 0.4); if (!S.ff) S.search = null;
    xp('vitality', dmg / 5);
    const tough = (perk('tough') ? 0.5 : 1) * clothB('bleed');
    if (!c.bleed && Math.random() < (arm && arm.dur > 0 ? 0.15 : 0.3) * tough * diff().bleed) { c.bleed = true; log('Кровотечение! [H] — бинт', 'red'); }
    if (dmg >= 12 && Math.random() < 0.1 * tough) { if (Math.random() < .5) { if (!c.leg) { c.leg = true; log('Перелом ноги! Хромаешь, бег недоступен. Нужна шина', 'red'); } } else if (!c.arm) { c.arm = true; log('Ранена рука! Разброс больше. Нужна шина', 'red'); } }
    if (c.hp <= 0 && S.kind === 'raid' && perk('second') && !S.second) { S.second = true; c.hp = 25; c.bleed = false; log('Второе дыхание! Последний шанс — уходи.', 'acc'); }
    if (c.hp <= 0) die(b.barrel ? 'Рядом взорвалась бочка с горючим.' : 'Убит в перестрелке.');
  } else {
    const mine = b.team === 0; if (mine) { S.hitT = head ? 0.3 : 0.15; S.hitHead = head; if (head) { S.st.heads++; achAdd('heads'); S.parts.push({ k: 'crit', x: c.x, y: c.y, z: 30, t: 0.7 }); if (!arm) SFX.tone(1100, 0.1, 0.07, 'triangle', 1700); } xp('shooting', 1.5); }
    if (!c.pmc && c.hp > 0 && c.hp < c.max * 0.4 && !c.hurt) { c.hurt = 1; bark(c, 'hurt'); }
    if (c.state !== 'combat') { c.state = 'combat'; c.react = 0.2; }
    const by = b.src && b.src.ally ? b.src : S.player; c.last = { x: by.x, y: by.y };
    if (c.hp <= 0) killEnemy(c, mine, b.src && b.src.ally);
  }
}
function killEnemy(e, mine = true, ally) { // ally — кто из отряда убил
  e.dead = true; crewKill(e); huntKill(e); if (S.cv) cvKill(e); const locBoss = e.boss && BOSSES[e.bk]; // босс локации, а не цель задания из HUNT
  if (mine) { S.slow = 0.05; S.kills++; SAVE.kills++; xp('shooting', 8); if (S.kind === 'raid') gainExp(e.boss ? EXP.boss : e.pmc ? EXP.pmc : EXP.kill); if (perk('adren')) S.player.adr = S.t + 4; if (S.lastGun) gunSt(S.lastGun).kills++; if (e.boss) S.st.boss = e.bname; achKill(e); }
  if (S.chase) { chaseKill(e); return; }
  bloodDecal(S.ground, e.x, e.y - 3, true);
  const wd = WEAPONS[e.weapon.id];
  const items = [Object.assign({ id: e.weapon.id, n: 1 }, ex(e.weapon)), { id: ammoOf(e.weapon), n: WEAPONS[e.weapon.id].mag === 2 ? 4 + Math.random() * 5 | 0 : 8 + Math.random() * 16 | 0 }, ...rollLoot('bandit')];
  // броня из добычи главаря — та же, что на нём: вторую не кладём, но надетая достаётся не хуже обещанной
  if (e.boss) for (const [id, n, dur] of bossOf(e.bk).loot) {
    const type = ITEMS[id].type, own = type === 'armor' ? e.armor : type === 'helmet' ? e.helmet : null;
    if (own) own.dur = Math.max(own.dur, dur || 0); else if (type !== 'pack' || !e.pack) items.push(dur ? { id, n, dur } : { id, n });
  }
  if (e.crew) for (const [id, n, ch] of e.crew.loot) if (Math.random() < ch) items.push({ id, n });
  if (locBoss && S.kind === 'raid' && Math.random() < 0.5) items.push({ id: 'key_' + e.bk, n: 1 });
  if (e.boss && S.kind === 'raid' && Math.random() < 0.4) items.push({ id: BLUEPRINTS[Math.random() * BLUEPRINTS.length | 0], n: 1 });
  if (locBoss && S.kind === 'raid' && mine) { SAVE.wanted = SAVE.wanted || {}; if (!SAVE.wanted[e.bk] && !REPLAY) { SAVE.wanted[e.bk] = 1; log('Цель ликвидирована — награда ждёт на доске в базе', 'acc'); clothTrophy(e.bk); } }
  if (e.armor) items.push({ id: e.armor.id, n: 1, dur: e.armor.dur }); if (e.pack) items.push({ id: e.pack, n: 1 });
  if (e.helmet) items.push({ id: e.helmet.id, n: 1, dur: e.helmet.dur });
  if (S.kind === 'raid' && (e.boss || e.pmc)) items.push({ id: 'cash', n: Math.round((e.boss ? 500 : 300) * S.m.danger * (0.7 + Math.random() * 0.6)) }); // у главарей и ЧВК деньги всегда при себе
  if (e.stash) items.push(...e.stash); // вещи при себе, не в руках
  if (e.pmc) items.push(...e.bag, { id: 'medkit', n: 1 }, { id: 'water', n: 1 });
  S.conts.push({ type: 'body', x: e.x, y: e.y, items, searched: false, name: e.bname || 'Бандит', body: e });
  log(((e.bname || 'Бандит') + (e.byFire ? ' сгорел' : ' убит')) + (e.byBarrel ? ' взрывом бочки' : '') + (mine ? '!' : ally ? ` (${ally.n})` : e.byBarrel || e.byFire || e.byTree ? '' : e.byMort === S.t ? ' своей же миной' : ' своей же гранатой'), e.boss ? 'acc' : '');
  if (S.kind === 'raid' && mine) { questEvent('kill', { loc: S.loc }); if (locBoss) questEvent('boss', { loc: S.loc }); const g = S.lastGun; if (g === 'grenade') dailyEvent('nkill', {}); else if (WEAPONS[g] && WEAPONS[g].pistol) dailyEvent('pkill', {}); }
}
function die(reason) {
  const p = S.player; if (p.dead) return;
  achDie(p.byBlast && S.killer === p);
  p.dead = true; p.hp = 0; bloodDecal(S.ground, p.x, p.y - 3, true); S.heal = S.search = null; closePanel();
  setTimeout(() => showDeath(reason), 1400);
}

// ---------- ИИ бандитов ----------
// true — пришёл или дороги нет вовсе (тогда e.noWay): в стену никто не упирается
function goTo(e, x, y, sp, dt) {
  if (Math.hypot(x - e.x, y - e.y) < 7) { e.noWay = false; return true; }
  const key = (x / T | 0) + ',' + (y / T | 0);
  if (e.repath <= 0 || !e.path || e.pathKey !== key) { const p = findPath(S.m, e.x / T | 0, (e.y - 2) / T | 0, x / T | 0, (y - 2) / T | 0); e.noWay = !p; e.path = p || []; e.repath = 0.8; e.pathKey = key; }
  if (e.noWay || !e.path.length && solidAt(S.m, x / T | 0, (y - 2) / T | 0)) return true; // сама точка занята предметом — хватит клетки рядом
  const pt = e.path[0] || { x, y }, dx = pt.x - e.x, dy = pt.y - e.y, l = Math.hypot(dx, dy);
  if (l < 3) { e.path.shift(); return false; }
  if (!moveChar(e, dx / l * sp * (e.spd || 1) * dt, dy / l * sp * (e.spd || 1) * dt)) e.repath = 0;
  e.moving = true; e.walkA = Math.atan2(dy, dx);
  return false;
}
function turnTo(e, a, dt, k = 8) { let d = a - e.aim; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; e.aim += d * Math.min(1, dt * k); }
function updateEnemy(e, dt) {
  if (S.chase) { chaseFoe(e, dt); return; }
  if (e.enter) { proEnter(e, dt); return; } // входит из-за края карты
  if (e.blind) return; // часовой в прологе: стоит спиной и ничего не замечает
  const p = S.allies ? foeOf(e) : S.player, m = S.m;
  e.cool -= dt; e.react -= dt; e.repath -= dt; e.moving = false;
  if (S.cap && capFoe(e, dt) || S.sn && snFoe(e, dt) || S.train && trainFoe(e, dt) || S.fl && flFoe(e, dt) || S.ff && ffFoe(e, dt) || S.cv && cvFoe(e, dt)) return;
  if (S.rr) { rrFoe(e, dt); return; }
  if (S.siege && siegeWalk(e, dt) || e.away || S.train && (S.train.t < 2 || trainIdle(e))) return; // away — едет в отцепленном вагоне; первые секунды на поезде героя не ждали
  if (e.reload > 0) { e.reload -= dt; if (e.reload <= 0) e.weapon.mag = magOf(e.weapon); }
  const d = dist(e, p), toP = Math.atan2(p.y - e.y, p.x - e.x);
  const df = toP - e.aim, fov = Math.abs(Math.atan2(Math.sin(df), Math.cos(df))) < 1.3;
  const sight = e.sight * (1 - S.ambient * 0.3) * (S.fogEv ? 0.55 : 1) * modStat(p.weapon, 'vis') * (p === S.player ? clothB('vis') : 1); // фонарь и лазер выдают игрока, одежда прячет
  const sees = !p.dead && d < sight && (d < 50 || fov || e.state === 'combat') && los(m, e.x, e.y - 2, p.x, p.y - 2), clear = sees && shotClear(m, e.x, e.y - 2, p.x, p.y - 2); // видит поверх бочки, но пуля в ней застрянет
  raiseTo(e, sees && e.reload <= 0, dt); // вскинул — сейчас будет стрелять
  if (sees) {
    if (e.state !== 'combat') { e.state = 'combat'; e.react = FOE.react + Math.random() * 0.4; alertEnemies(e.x, e.y, 160); if (e.boss) bark(e, null, bossOf(e.bk).say); else if (e.crew) bark(e, 'spot', e.crew.say[Math.random() * e.crew.say.length | 0]); else if (!e.pmc && Math.random() < .6) bark(e, 'spot'); }
    e.last = { x: p.x, y: p.y }; e.lost = 0;
  }
  if (e.pmc) { e.srchT = e.state === 'search' ? (e.srchT || 0) + dt : 0; if (e.srchT > 25) { e.state = 'idle'; e.srchT = 0; } } // не дошёл до места шума — возвращается к своим делам
  if (e.state === 'idle' && e.pmc) pmcRoam(e, dt);
  else if (e.state === 'idle' && !e.still) {
    e.wait -= dt;
    if (e.wait <= 0) {
      if (!e.goal) { for (let k = 0; k < 8; k++) { const tx = (e.home.x / T | 0) + (Math.random() * 9 | 0) - 4, ty = (e.home.y / T | 0) + (Math.random() * 9 | 0) - 4; if (!solidAt(m, tx, ty)) { e.goal = { x: tx * T + 8, y: ty * T + 12 }; break; } } }
      if (!e.goal || goTo(e, e.goal.x, e.goal.y, 26, dt)) { e.goal = null; e.wait = 1.5 + Math.random() * 3; }
    } else if (Math.random() < dt * 0.5) e.walkA = e.aim + (Math.random() - .5) * 2;
    if (e.walkA != null) turnTo(e, e.walkA, dt, 4);
  } else if (e.state === 'idle') { /* в засаде: не бродит */ } else if (e.state === 'search') {
    const near = Math.hypot(e.last.x - e.x, e.last.y - e.y) < 26 && shotClear(m, e.x, e.y - 2, e.last.x, e.last.y - 2); // толпе на одной клетке не встать: хватит подойти вплотную
    if (e.startle > S.t) e.wait = 0; // замер и обернулся на выстрел
    else if (near || goTo(e, e.last.x, e.last.y, 46, dt)) { e.wait -= dt; e.walkA = e.aim + Math.sin(S.t * 2) * 0.1 + dt * 2; if (e.wait < -4) { e.state = 'idle'; e.wait = 1; e.goal = null; } }
    else e.wait = 0;
    if (e.walkA != null) turnTo(e, e.walkA, dt, 6);
  } else {
    if (sees) {
      turnTo(e, toP, dt, 10);
      if (clear && e.react <= 0 && e.cool <= 0 && e.reload <= 0) {
        const wd = WEAPONS[e.weapon.id];
        if (e.weapon.mag > 0) {
          fire(e, e.aim, wd, (wd.spread * 1.6 + 0.05 + (e.moving ? 0.04 : 0)) * e.acc); e.weapon.mag--;
          if (wd.auto) { e.burst++; if (e.burst >= 3 + Math.random() * 3) { e.burst = 0; e.cool = 0.6 + Math.random() * 0.6; } else e.cool = wd.rate * 1.4; }
          else e.cool = wd.rate * 2.5 + Math.random() * 0.5;
        } else { e.reload = wd.reload * modStat(e.weapon, 'rel') * 1.3; SFX.reloadGun(e.weapon, e.reload, 4, hear(e.x, e.y, 260), () => e.reload > 0 && !e.dead); if (!e.pmc && Math.random() < .4) bark(e, 'reload'); }
      }
      if (e.nades > 0 && d > 60 && d < 150 && Math.random() < dt * 0.25 && !(S.final && !finNade())) { e.nades--; lob(e, p.x + (Math.random() - .5) * 30, p.y + (Math.random() - .5) * 30); bark(e, 'nade'); log(e.bname + ' бросил гранату!', 'red'); }
      e.strafe -= dt;
      if (e.strafe <= 0) { e.strafe = 0.5 + Math.random() * 1.2; e.sdir = [-1, 0, 1][Math.random() * 3 | 0]; }
      const ax = (p.x - e.x) / d, ay = (p.y - e.y) / d; let mx = -ay * e.sdir, my = ax * e.sdir;
      if (d > 150) { mx += ax; my += ay; } else if (d < 70) { mx -= ax; my -= ay; }
      const l = Math.hypot(mx, my);
      if (!clear || d > 150 && S.t < e.roundT) goTo(e, p.x, p.y, 40, dt); // обходит укрытие
      else if (l) {
        const ox = e.x, oy = e.y;
        if (!moveChar(e, mx / l * 40 * e.spd * dt, my / l * 40 * e.spd * dt) && !(S.t < e.bumpT)) { // упёрся: шагает вбок, а издалека идёт в обход по клеткам
          e.sdir = -e.sdir || (Math.random() < .5 ? -1 : 1); e.bumpT = S.t + .4; e.strafe = .4 + Math.random() * .6; if (d > 150) e.roundT = S.t + 1.5;
        }
        e.moving = Math.hypot(e.x - ox, e.y - oy) > .1; // стоя на месте, ногами не перебирает
      }
    } else {
      e.lost += dt;
      if (goTo(e, e.last.x, e.last.y, 52, dt) || e.lost > 8) { e.state = 'search'; e.wait = 0; if (!e.pmc && Math.random() < .4) bark(e, 'lost'); }
      if (e.walkA != null) turnTo(e, e.walkA, dt, 8);
    }
  }
  if (e.moving) {
    e.anim += dt * 8; e.stepT = (e.stepT || 0) - dt * e.spd;
    if (e.stepT <= 0) { e.stepT = 0.36; const h = hear(e.x, e.y, 200 * clothB('hear')); if (h.v > 0) SFX.step(0.3 * h.v, h.pan, h.muff); } // шаги: слышно и за стеной, но глухо
  }
}
// ЧВК: 5 минут ходит по карте, между обходами забирает лут из 4 контейнеров, потом уходит через ближайший выход
const PMC_STAY = 300;
const PMC_FROM = 5; // с какого по счёту рейда ЧВК может появиться: новичку сначала дают освоиться
// свободная клетка рядом с целью: сами контейнеры часто стоят в непроходимой клетке, и путь к ним не строится
function standAt(o) {
  const m = S.m, ok = S.reach = S.reach || reach(m, m.start.x / T | 0, m.start.y / T | 0), cx = o.x / T | 0, cy = (o.y - 2) / T | 0; let b = null, bd = 1e9;
  for (let ty = cy - 2; ty <= cy + 2; ty++) for (let tx = cx - 2; tx <= cx + 2; tx++) {
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h || !ok[tx + ty * m.w]) continue;
    const x = tx * T + 8, y = ty * T + 12, d = Math.hypot(x - o.x, y - o.y); if (d < bd) { bd = d; b = { x, y }; }
  }
  return b;
}
function pmcRoam(e, dt) {
  if (e.rest > 0) { e.rest -= dt; e.aim += Math.sin(S.t * 1.5) * dt; return; } // стоит, осматривается
  e.tgtT = (e.tgtT || 0) + dt;
  if (!e.tgt || (e.tgt.items && e.tgt.searched) || e.tgtT > 30) {
    if (e.tgt && e.tgt.items && e.tgtT > 30) (e.skip = e.skip || []).push(e.tgt);
    const left = S.conts.filter(c => !c.searched && !['body', 'pile', 'airdrop'].includes(c.type) && c !== S.storyCont && standAt(c) && !(e.skip || []).includes(c));
    const near = arr => arr.reduce((b, c) => !b || dist(c, e) < dist(b, e) ? c : b, null);
    if (S.t >= PMC_STAY) e.tgt = near(freeExits());
    else if (!e.roam && e.looted < 4 && left.length) { e.tgt = near(left); e.roam = true; }
    else { const far = S.conts.filter(c => dist(c, e) > 150 && standAt(c)), c = far[Math.random() * far.length | 0]; e.tgt = c ? { x: c.x, y: c.y, walk: true } : null; e.roam = false; } // просто переходит в другую часть карты
    e.tgtT = 0; e.stand = e.tgt && (standAt(e.tgt) || e.tgt);
  }
  if (!e.tgt) return;
  // застрял на углу: сначала к центру своей клетки, не помогло — другая цель
  e.stuck = (e.stuck || 0) + dt;
  if (e.stuck > 1.5) {
    const mv = Math.hypot(e.x - (e.px || 0), e.y - (e.py || 0)); e.stuck = 0; e.px = e.x; e.py = e.y;
    if (mv < 10) {
      e.fails = (e.fails || 0) + 1;
      e.toC = 0.5; e.repath = 0; if (e.fails % 2 === 0) e.tgtT = 99;
      if (e.fails > 8 && S.t >= PMC_STAY && dist(e, S.player) > 400) { e.dead = e.gone = true; return; }
    }
  }
  if (e.toC > 0) {
    const dx = (e.x / T | 0) * T + 8 - e.x, dy = ((e.y - 2) / T | 0) * T + 12 - e.y, l = Math.hypot(dx, dy); e.toC -= dt;
    if (l > 1) { moveChar(e, dx / l * 34 * dt, dy / l * 34 * dt); e.moving = true; return; } e.toC = 0;
  }
  if (goTo(e, e.stand.x, e.stand.y, 34, dt)) {
    if (e.noWay) { e.tgtT = 99; return; }
    e.fails = e.stuck = 0; e.px = -99;
    if (e.tgt.items) { e.bag.push(...e.tgt.items); e.tgt.items = []; e.tgt.searched = true; e.looted++; e.tgt = null; e.rest = 2 + Math.random() * 3; }
    else if (e.tgt.walk) { e.tgt = null; e.rest = 3 + Math.random() * 5; }
    else e.dead = e.gone = true;
  } else e.moving = true;
  if (e.path && e.path[0]) e.aim = Math.atan2(e.path[0].y - e.y, e.path[0].x - e.x);
}

// ---------- Частицы ----------
function updateParts(dt) {
  for (let i = S.parts.length - 1; i >= 0; i--) {
    const q = S.parts[i]; q.t -= dt;
    if (q.vx != null) { q.x += q.vx * dt; q.y += q.vy * dt; }
    if (q.vz != null) { q.z += q.vz * dt; q.vz -= 260 * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.3; q.vx *= 0.5; q.vy *= 0.5; } }
    if (q.k === 'puff' || q.k === 'fire') { const f = Math.exp(-5 * dt); q.z += (q.up ?? 7) * dt; q.x += q.dx * dt; q.dx *= f; if (q.dy) { q.y += q.dy * dt; q.dy *= f; } }
    if (q.ring && q.z === 0) { q.ring = 0; SFX.brass(q.w === 3, hear(q.x, q.y, 160)); }
    if (q.k === 'smoke') { q.z += 12 * dt; q.x += Math.sin(S.t + i) * 4 * dt; }
    if (q.t <= 0) { if (q.k === 'casing') P(S.ground.getContext('2d'), q.c, q.x | 0, q.y | 0, q.w, 1); S.parts.splice(i, 1); } // гильзы остаются на земле
  }
  if (S.drop && Math.random() < 0.3) S.parts.push({ k: 'smoke', x: S.drop.x + (Math.random() - .5) * 4, y: S.drop.y - 4, z: 16, t: 3, c: Math.random() < .5 ? '#d0453a' : '#a83a2a' });
  for (const e of S.m.extracts) if (Math.random() < 0.15) S.parts.push({ k: 'smoke', x: e.x + 2 + (Math.random() - .5) * 4, y: e.y - 2, z: 22, t: 2.5, c: e.cost ? (Math.random() < .5 ? '#e3b341' : '#b08428') : Math.random() < .5 ? '#6fd36f' : '#4aa04a' });
}

// ---------- Взаимодействие ----------
// до контейнера; у машины — до ближайшего края кузова, обыскать можно с любой стороны
const contDist = (c, p) => c.type === 'uaz' ? Math.hypot(Math.max(0, Math.abs(c.x - p.x) - 20), Math.max(0, Math.abs(c.y - 7 - p.y) - 4)) : dist(c, p);
function nearestInteract() {
  const p = S.player; let best = null, bd = 1e9;
  if (S.heli && S.heli.on || S.cv && S.cv.on) return null;
  if (S.sn) return S.sn.D.dead ? null : { kind: 'snded', x: S.sn.D.x, y: S.sn.D.y };
  if (S.cap) { const e = capVictim(); if (e) return { kind: 'stun', e, x: e.x, y: e.y }; }
  if (S.jeep && Math.abs(S.jeep.x - p.x) < 42 && Math.abs(S.jeep.y - 4 - p.y) < 24) return { kind: 'jeep', o: S.jeep, x: S.jeep.x, y: S.jeep.y };
  for (const c of S.conts) { if (S.m.houses && roofed(c.x, c.y)) continue; const d = contDist(c, p); if (d < 20 && d < bd) { best = { kind: 'cont', c, x: c.x, y: c.y }; bd = d; } }
  for (const o of S.m.objs) if (o.interact && !(S.m.houses && o.interact === 'quest' && roofed(o.x, o.y))) { const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < (o.interact === 'module' ? 30 : 24) && d < bd) { best = { kind: o.interact, o, x: o.x, y: o.y }; bd = d; } }
  if (S.kind === 'raid') { const e = paidExit(), d = e ? Math.hypot(e.x - p.x, e.y - p.y) : 1e9; if (d < 28 && d < bd) best = { kind: 'pay', e, x: e.x, y: e.y }; }
  const dn = downNear(); if (dn) best = { kind: 'ally', a: dn, x: dn.x, y: dn.y }; // раненый важнее лута
  const f = S.friend; if (!best && f && !f.dead && !f.hidden && dist(f, p) < 24) best = { kind: 'friend', x: f.x, y: f.y }; // приказ спутнику — если рядом нечего обыскать
  return best;
}
function promptText(it) {
  if (it.kind === 'pay') return `[E] Уехать с проводником: ${it.e.cost} ₽`;
  if (it.kind === 'cont') return (it.c.searched ? '[E] Осмотреть: ' : '[E] Обыскать: ') + it.c.name;
  if (it.kind === 'door' || it.kind === 'bunker') return '[E] Войти в бункер';
  if (it.kind === 'lock') return invCount(SAVE.backpack, it.o.key) ? `[E] Открыть: ${ITEMS[it.o.key].name} (одноразовый)` : `Заперто. Нужен «${ITEMS[it.o.key].name}»`;
  if (it.kind === 'exit') return '[E] Выход в рейд';
  if (it.kind === 'quest') return questPrompt(it.o);
  if (it.kind === 'jeep') return jeepPrompt();
  if (it.kind === 'utes' || it.kind === 'cvgun') return utesPrompt(it.o);
  if (it.kind === 'train') return trainPrompt(it.o); if (it.kind === 'final') return finalPrompt(it.o); if (it.kind === 'fire') return ffPrompt(it.o);
  if (it.kind === 'cap') return capPrompt(it.o);
  if (it.kind === 'stun') return '[E] Вырубить'; if (it.kind === 'snded') return S.sn.hold ? '[E] Деду: иди' : '[E] Деду: замри';
  if (it.kind === 'ally') return `[E] Поднять: ${it.a.ally.n}`;
  if (it.kind === 'friend') return `[E] ${FRIENDS[S.friend.who].n}: ${S.friend.stay ? 'за мной' : 'жди здесь'}`;
  if (it.kind === 'kira') return '[E] Поговорить с Кирой' + (questMark('kira') ? ' (!)' : '');
  if (it.kind === 'shmel') return '[E] Поговорить со Шмелём';
  if (it.kind === 'folk') return `[E] Поговорить ${FOLK[it.o.who].to}` + (folkNew(it.o.who) ? ' (!)' : '');
  if (it.kind === 'journal') return '[E] Журнал: навыки и перки' + (perkMark() ? ' (!)' : '');
  if (it.kind === 'wardrobe') return '[E] Гардероб' + (clothMark() ? ' (!)' : '');
  if (it.kind === 'album') return '[E] Альбом: сыграть миссию' + (albumNew() ? ' (!)' : '');
  if (it.kind === 'cat') return '[E] Погладить кота';
  if (it.kind === 'bag') return '[E] / ЛКМ — стукнуть грушу';
  if (it.kind === 'trophy') return '[E] Трофеи и достижения' + (achFresh() ? ' (!)' : '');
  if (it.kind === 'wanted') return '[E] Доска розыска';
  if (it.kind === 'trader') return '[E] Рация: Барахольщик' + (questMark('trader') ? ' (!)' : '');
  if (it.kind === 'ded') return '[E] Поговорить с Дедом' + (questMark('ded') ? ' (!)' : '');
  if (it.kind === 'module') return '[E] ' + MODULES[it.o.id].name + ' (ур. ' + SAVE.modules[it.o.id] + ')';
  return '';
}
const SEARCH_T = { airdrop: 3, body: 1.2, uaz: 1.5, cabinet: 1.5, safe: 3, fridge: 1.4, dresser: 1.6, pc: 1.8, crate: 1.6, toolbox: 1.3, medbag: 1, jacket: 1 };
function interact() {
  // в луте: первое E забирает всё, второе закрывает
  if (S.ui && S.ui.kind === 'loot' && !S.ui.took && S.ui.cont.items.length) { act('takeall'); return; }
  if (S.ui && S.ui.kind === 'pay' && cashOn() >= S.ui.e.cost) { if (S.t - S.ui.t > 0.4) payExit(); return; } // пауза — от случайного двойного нажатия
  if (S.ui && S.ui.kind === 'module' && S.ui.tab === 'up') { // E строит, пока есть на что, иначе закрывает; пауза — от случайного двойного нажатия
    if (S.t - S.ui.t > 0.4) { if (canBuild(S.ui.id)) act('build:' + S.ui.id); else closePanel(); }
    return;
  }
  if (S.ui) { closePanel(); return; }
  if (radioHeld() && !TOUCH && !S.chase && !S.heli && !(S.ff && nearestInteract())) { radioClose(); return; } // на телефоне рацию закрывают нажатием на неё; одно нажатие — одно дело: сначала рация, потом предмет рядом
  const it = nearestInteract(); if (!it || S.player.dead) return;
  if (it.kind === 'cont') { const c = it.c; if (c.searched) openLoot(c); else S.search = { c, t: 0, dur: (SEARCH_T[c.type] || 1.4) * (1 - 0.06 * lvl('search')) * (perk('eye') ? 0.75 : 1) * clothB('search') * mealFx('find', 1) }; }
  else if (it.kind === 'pay') openPay(it.e);
  else if (it.kind === 'door') finishPrologue();
  else if (it.kind === 'bunker') siegeDone();
  else if (it.kind === 'lock') {
    const o = it.o; if (!invCount(SAVE.backpack, o.key)) { log(`Заперто. Нужен «${ITEMS[o.key].name}»`, 'red'); return; }
    invTake(SAVE.backpack, o.key, 1); // ключ одноразовый, зато открывает сразу все двери комнаты
    for (const q of S.m.objs.filter(q => q.interact === 'lock' && q.key === o.key)) {
      for (const [tx, ty] of q.doors) { S.m.block[ty * S.m.w + tx] = 0; S.m.ground[ty * S.m.w + tx] = '_'; }
      S.m.objs.splice(S.m.objs.indexOf(q), 1);
    }
    SFX.reload(); log('Дверь открыта, ключ сломался в замке. Внутри что-то ценное.', 'acc');
  }
  else if (it.kind === 'exit') openRaid();
  else if (it.kind === 'quest') questUse(it.o);
  else if (it.kind === 'jeep') jeepUse();
  else if (it.kind === 'utes') utesUse(it.o); else if (it.kind === 'cvgun') cvGunUse(it.o);
  else if (it.kind === 'train') trainUse(it.o); else if (it.kind === 'final') finalUse(it.o); else if (it.kind === 'fire') ffUse(it.o);
  else if (it.kind === 'cap') capUse(it.o);
  else if (it.kind === 'stun') capHit(it.e); else if (it.kind === 'snded') snHold();
  else if (it.kind === 'friend') friendOrder();
  else if (it.kind === 'ally') raiseAlly(it.a);
  else if (it.kind === 'kira') openKira();
  else if (it.kind === 'shmel') shmelTalk();
  else if (it.kind === 'folk') openFolk(it.o.who);
  else if (it.kind === 'module') openModule(it.o.id);
  else if (it.kind === 'journal') openSkills();
  else if (it.kind === 'wardrobe') openWardrobe();
  else if (it.kind === 'album') openAlbum();
  else if (it.kind === 'trophy') openTrophies();
  else if (it.kind === 'cat') petCat();
  else if (it.kind === 'bag') punchBag(it.o);
  else if (it.kind === 'wanted') openWanted();
  else if (it.kind === 'trader') openTrader();
  else if (it.kind === 'ded') openDed();
}
function hasItem(id) { return EQUIP.some(s => SAVE[s] && SAVE[s].id === id) || invCount(SAVE.backpack, id) > 0; }

// ---------- Задачи пролога ----------
const OBJECTIVES = [
  { text: 'Обыщи разбитый УАЗ', pos: () => S.m.uaz, done: () => uazCont().searched && !S.ui,
    radio: 'Дед: «Сокол, приём! Живой? Обыщи машину, там был боезапас.»' },
  { text: 'Сними часового на дороге, правее УАЗа', pos: () => S.pro.guard, done: () => S.pro.guard.dead || hasItem('kedr'),
    radio: 'Дед: «Правее машины один стоит, спиной к тебе. Подойди и сними его, пока не обернулся.»' },
  { text: 'Забери оружие Бориса у контейнеров', pos: () => S.m.body, done: () => !!S.pro.run,
    radio: 'Дед: «Борис лежит у контейнеров, при нём был «Кедр». Там бандиты, не геройствуй.»' },
  { text: 'Отбейся: на шум бегут двое', pos: () => S.pro.run.find(e => !e.dead), done: () => !S.pro.calm,
    radio: 'Дед: «Сокол, на шум двое бегут! Прячься за контейнер и бей короткими.»' },
  { text: 'Найди канистру и 2 провода на складе', pos: () => S.m.cabinet, done: () => invCount(SAVE.backpack, 'fuel') >= 1 && invCount(SAVE.backpack, 'wires') >= 2,
    radio: 'Дед: «Генератор на базе сдох. На складе в шкафу было топливо и провода, тащи.»' },
  { text: 'Доберись до бункера на северо-востоке', pos: () => S.m.doorPos, done: () => false,
    radio: 'Дед: «Двор бункера держат люди Бригадира. Пробивайся, дверь открою.»' },
];
function updateObjectives() {
  const was = S.objIdx; while (S.objIdx < OBJECTIVES.length - 1 && OBJECTIVES[S.objIdx].done()) S.objIdx++;
  if (S.objIdx > was) { radioCut(); log(OBJECTIVES[S.objIdx].radio, 'radio'); } // прежние слова уже не о том
}
function objectiveTarget() {
  { const c = baseCard(); if (c) return baseSpot(c); }
  if (tutGoal()) return null;
  if (S.kind === 'prologue') return OBJECTIVES[S.objIdx].pos();
  if (S.kind === 'base' && !SAVE.modules.generator) return S.m.objs.find(o => o.id === 'generator');
  return null;
}
function objectiveText() {
  if (tutGoal()) return tutGoal();
  if (S.kind === 'prologue') return OBJECTIVES[S.objIdx].text;
  if (S.rr) return 'Стреляй по мишеням и сравнивай звуки на панели справа.\n[1]–[5] — вариант, колесо мыши — оружие.';
  if (S.final) return finalText(); if (S.siege) return siegeText(); if (S.chase) return chaseText(); if (S.heli) return heliText(); if (S.train) return trainText(); if (S.cap) return capText(); if (S.sn) return snText(); if (S.grom) return gromText(); if (S.fl) return heightText(); if (S.ff) return ffText();
  const ql = questLines(S.kind === 'raid' ? S.loc : null), q = ql ? '\n' + ql : '';
  if (S.kind === 'base') return SAVE.modules.generator ? (inRange() ? rangeText() : 'Улучшай базу. Станции — кнопками справа или подойди и нажми [E].') + q : ql; // до генератора на базе одно дело — первое задание Деда
  if (jeepOn()) return jeepText() + q;
  return 'Найди лут и выберись: ' + freeExits().map(e => e.name).join(' / ') + (paidExit() ? `\nПлатный выход: ${paidExit().cost} ₽ (есть ${cashOn()} ₽)` : '') + q;
}

// сводка при заходе: титр справа вверху — печатается по буквам, висит BRIEF_HOLD секунд и гаснет
const BRIEF_CPS = 26, BRIEF_LINE = 0.35, BRIEF_START = 0.6, BRIEF_HOLD = 5; // букв в секунду, пауза между строками, пауза до начала
function briefLines() {
  const sky = [S.m.tod, S.m.rain ? 'дождь' : !S.fogEv && 'ясно', S.fogEv && 'густой туман'].filter(Boolean).join(', '), pe = paidExit();
  return [S.m.name, sky, S.m.extracts.length > 0 && 'Выходы:', ...freeExits().map(e => '• ' + e.name), pe && `• Машина проводника: ${pe.cost} ₽ наличными`].filter(Boolean);
}
function updateBrief() {
  const el = $('brief'), off = () => el.classList.add('off');
  if (S.kind !== 'raid' || S.extractT > 0) { if (S.brief) S.brief.done = true; off(); return; } // отсчёт эвакуации важнее сводки
  const b = S.brief || (S.brief = { L: briefLines(), n: -1 }); if (b.done) return;
  // сколько букв набрано к этому моменту: at — секунда, когда начинается строка
  let at = BRIEF_START, n = 0, cur = 0;
  b.L.forEach((l, i) => { if (S.t >= at) { cur = i; n += Math.min(l.length, Math.floor((S.t - at) * BRIEF_CPS)); } at += l.length / BRIEF_CPS + BRIEF_LINE; });
  if (S.t > at + BRIEF_HOLD) { b.done = true; off(); return; }
  if (n === b.n) return;
  if (n > b.n && n % 2) SFX.key();
  b.n = n; let left = n; const full = n === b.L.join('').length;
  el.innerHTML = b.L.map((l, i) => { const k = Math.min(l.length, left); left -= k; return `<div>${l.slice(0, k)}${i === cur ? `<i${full ? ' class="bl"' : ''}></i>` : ''}<u>${l.slice(k)}</u></div>`; }).join('');
  el.classList.remove('off');
}

// ---------- Рейд: эвакуация ----------
const EXTRACT_T = 5;
// деньги при себе — в ячейках рюкзака; проводник берёт только их, счёт на базе не в счёт
const cashOn = () => invCount(SAVE.backpack, 'cash');
const freeExits = () => S.m.extracts.filter(e => !e.cost), paidExit = () => S.m.extracts.find(e => e.cost);
// платный выход: спрашиваем, прежде чем взять деньги; уезжаем сразу, без отсчёта
function openPay(e) {
  if (jeepHold()) return;
  S.ui = { kind: 'pay', e, t: S.t };
  showPanel(() => { const have = cashOn(), ok = have >= e.cost;
    return `<h2>${ok ? 'Заплатить за выход?' : 'Не хватает на выход'}</h2><p>Проводник: «${ok ? 'Деньги вперёд, и едем прямо сейчас. Ждать никого не будем.' : 'Нет денег, нет поездки. В долг не вожу.'}»</p>
      <p>Цена: <b>${e.cost} ₽</b> · при себе: <b class="${ok ? 'ok' : 'bad'}">${have} ₽</b></p><p class="dim">${ok ? 'Уедешь сразу, без ожидания.' : 'Берёт только наличные из рюкзака. Ищи деньги в рейде или иди к бесплатному выходу.'}</p>
      <div class="row">${ok ? `<button data-a="pay">Заплатить ${e.cost} ₽ и уехать [E]</button>` : ''}<button data-a="close" class="alt">${ok ? 'Остаться' : 'Закрыть'} [Esc]</button></div>`; });
}
function payExit() {
  const e = S.ui && S.ui.kind === 'pay' && S.ui.e; if (!e || S.player.dead || cashOn() < e.cost) return;
  invTake(SAVE.backpack, 'cash', e.cost); closePanel(); log(`Заплачено за выход: ${e.cost} ₽`);
  extractDone({ name: `${e.name}, заплачено ${e.cost} ₽` });
}
// вернулся на базу — вынесенные деньги ложатся на счёт
function bankCash() { if (REPLAY) return; const n = invTake(SAVE.backpack, 'cash', cashOn()); if (n) { SAVE.money = (SAVE.money || 0) + n; log(`Вынесено денег: ${n} ₽, теперь они на счету`, 'acc'); } }
function updateExtract(dt) {
  const p = S.player; let near = null;
  for (const e of freeExits()) if (Math.hypot(e.x - p.x, e.y - p.y) < 26) near = e;
  if (near && (S.final && !finalReady() || jeepHold())) near = null;
  if (near) { S.extractT += dt; S.extractAt = near; if (S.extractT >= EXTRACT_T) extractDone(near); } else S.extractT = 0;
}
function extractDone(e) {
  if (S.final) { finalDone(); return; } if (S.heli) { heliDone(e); return; } if (S.grom) { gromDone(); return; } if (heliDue()) { heliFrom(); return; } if (S.ff) { fireDone(e); return; }
  let report = raidReport(true, e.name); achExit();
  const st = S.story != null && STORY[S.story];
  if (st) report = report.replace('</h1>', `</h1><div class="storyend"><b>${st.name}</b><p>${invCount(SAVE.backpack, st.item) ? `«${ITEMS[st.item].name}» у тебя. Отдай Деду на базе, у него и награда.` : `«${ITEMS[st.item].name}» не вынесен. Рейд можно повторить.`}</p></div>`);
  SAVE.extracts++; SAVE.deaths = 0; gainExp(EXP.extract); questEvent('extract', { loc: S.loc }); if (friendNear()) questEvent('escort', { loc: S.loc }); if (crewDone()) questEvent('crew', { loc: S.loc }); xp('strength', SAVE.backpack.length * 1.5);
  SAVE.hp = Math.max(1, Math.round(S.player.hp));
  logRun('exit'); bankCash(); arriveBase();
  questComic(() => showScreen(report));
}
const spent = id => { S.st.ammo[id] = (S.st.ammo[id] || 0) + 1; };
// журнал рейдов для настройки баланса, в игре не виден: SAVE.runs, последние RUNS_MAX. Звать до bankCash и до потери вещей.
// end: exit, dead, win или fail (особые задания); n — номер рейда: пропуск в номерах значит, что игру закрыли посреди рейда
// gain — насколько подорожало всё, что на герое, вместе с деньгами; ammo — потрачено; waves — потрачено к началу каждой волны осады, нарастающим итогом
const RUNS_MAX = 60;
function logRun(end) {
  const st = S.st, r = Math.round, val = gearValue();
  SAVE.runs = [...(SAVE.runs || []), { n: SAVE.raids, loc: S.loc, end, cp: S.fromCp, diff: diffId, t: r(S.t), lvl: charLvl(), exp: SAVE.exp - st.exp0, skills: Object.fromEntries(Object.keys(SKILLS).map(k => [k, r(SAVE.skills[k] - st.skills[k])])),
    kills: S.kills, boss: st.boss, dmg: r(st.dmg), taken: r(st.taken), absorbed: r(st.absorbed), heals: st.heals, searched: st.searched, ammo: st.ammo, waves: st.waves, val, gain: val - st.value0, money: SAVE.money || 0 }].slice(-RUNS_MAX);
}
function gunSt(id) { return S.st.gun[id] = S.st.gun[id] || { shots: 0, hits: 0, dmg: 0, kills: 0 }; }
// стоимость всего, что на тебе и в рюкзаке
function gearValue() { return [...SAVE.backpack, ...EQUIP.map(s => SAVE[s] && Object.assign({ n: 1 }, SAVE[s]))].filter(Boolean).reduce((v, it) => v + worth(it) * it.n, 0); }
function raidReport(ok, sub) {
  if (REPLAY && ok) return replayReport();
  const st = S.st, val = gearValue(), t = (S.timer0 || 12 * 60) - S.timer;
  const acc = st.pellets ? Math.round(st.hits / st.pellets * 100) : 0;
  const fav = Object.entries(st.gun).sort((a, b) => b[1].dmg - a[1].dmg || b[1].shots - a[1].shots)[0];
  const k = S.killer && S.killer !== S.player ? (S.killer.bname || 'бандит') + (S.killer.weapon ? ' из ' + ITEMS[S.killer.weapon.id].name : '') : '';
  const xpGain = Object.keys(SKILLS).map(s => [s, SAVE.skills[s] - st.skills[s]]).filter(x => x[1] >= 1).map(([s, n]) => `${SKILLS[s].name} +${Math.round(n)}`).join(' · ');
  const row = (a, b, cls = '') => `<div><span>${a}</span><b class="${cls}">${b}</b></div>`;
  const items = ok ? SAVE.backpack : [...EQUIP.map(s => SAVE[s] && Object.assign({ n: 1 }, SAVE[s])).filter(Boolean), ...SAVE.backpack];
  return `<div class="box report"><h1 class="${ok ? 'ok' : 'bad'}">${ok ? 'ЭВАКУАЦИЯ' : 'ПОГИБ'}</h1>
    <p>${S.m.name} · ${ok ? 'выход: ' + sub : sub}${!ok && k ? ' Убийца: ' + k + '.' : ''}</p>
    <div class="stats">
      ${row('Время в рейде', `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`)}
      ${row('Врагов убито', S.kills + (st.boss ? ` (+${st.boss})` : ''))}
      ${row('Урона нанесено', Math.round(st.dmg))}
      ${row('Урона получено', Math.round(st.taken) + (st.absorbed ? ` (броня −${Math.round(st.absorbed)})` : ''))}
      ${row('Выстрелов', st.shots)}
      ${row('Точность', acc + '%' + (st.heads ? ` · в голову: ${st.heads}` : ''))}
      ${row('Любимое оружие', fav ? `${ITEMS[fav[0]].name} · ${Math.round(fav[1].dmg)} урона, ${fav[1].kills} убийств` : '—')}
      ${row('Лечений', st.heals)}
      ${row(ok ? 'Вынесено (всё на тебе)' : 'Потеряно', val + ' ₽', ok ? 'ok' : 'bad')}
      ${ok ? row('Прибыль за рейд', (val - st.value0 >= 0 ? '+' : '') + (val - st.value0) + ' ₽', val >= st.value0 ? 'ok' : 'bad') : ''}
    </div>
    ${xpGain || SAVE.exp > st.exp0 ? `<p class="dim">Опыт: ${[SAVE.exp > st.exp0 ? `персонаж +${SAVE.exp - st.exp0} (ур. ${charLvl()})` : '', xpGain].filter(Boolean).join(' · ')}</p>` : ''}
    <h3>${ok ? 'Добыча' : 'Потеряно'} <small>${items.length} шт.</small></h3>
    <div class="grid">${items.map(it => itemCell(it)).join('') || '<p class="dim">Ничего</p>'}</div>
    <p class="dim">${ok ? 'Добыча осталась в рюкзаке.' : 'Снаряжение и рюкзак потеряны. Опыт навыков сохранён.'}</p><!--gift-->
    <button data-a="tobase">На базу${TOUCH ? '' : ' [E]'}</button></div>`;
}
// возвращение: добыча остаётся в рюкзаке, раскладывает игрок сам
function arriveBase() {
  if (REPLAY) return;
  S.meal = null; SAVE.hp = Math.min(SAVE.hp, maxHP()); // прибавка от еды кончается вместе с рейдом
  for (const id of BLUEPRINTS) if (!SAVE.bp[id] && invCount(SAVE.backpack, id)) log(`${ITEMS[id].name} — изучи: ${MODULES[ITEMS[id].m].name}`, 'acc');
  SAVE.hp = Math.max(SAVE.hp, Math.round(maxHP() * 0.6)); // дальше медпункт лечит постепенно
  marketTick();
  writeSave();
}
function finishPrologue() {
  if (S.kind !== 'prologue') return;
  SAVE.prologue = true; SAVE.hp = Math.max(1, Math.round(S.player.hp)); SAVE.money = (SAVE.money || 0) + 500;
  bankCash(); arriveBase();
  showScreen(`<div class="box"><h1 class="ok">ТЫ ДОМА</h1>
    <p>Дверь бункера лязгает за спиной. Дед светит фонарём в лицо и хрипло смеётся:</p>
    ${radioCall('ded', 'Живой, чертяка. Добро пожаловать на базу. Генератор за мастерской — запускай, и начнём обживаться. Дальше будешь ходить в рейды: промзона, окраина. Что принесёшь — то и построим. Вот 500 рублей на первое время, у рации можно связаться с Барахольщиком.', { live: true })}
    <button data-a="tobase">На базу</button></div>`);
}

// ---------- Интерфейс: панели ----------
const TYPE_N = { mod: 'Модуль оружия', weapon: 'Оружие', ammo: 'Патроны', med: 'Медицина', part: 'Материал', valuable: 'Ценность', armor: 'Броня', helmet: 'Шлем', pack: 'Рюкзак', bp: 'Чертёж', key: 'Ключ', quest: 'Сюжетный предмет', throw: 'Граната', money: 'Наличные' };
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
// характеристики самого предмета, без веса, цены и того, где он нужен
function itemStats(it) {
  const I = ITEMS[it.id], st = [];
  if (I.type === 'weapon') { const w = WEAPONS[it.id]; st.push(`Урон ${w.dmg}${w.pellets > 1 ? '×' + w.pellets : ''} · ${w.auto ? 'авто' : 'одиночный'}`, `Магазин ${it.mag ?? 0}/${magOf(it)} · ${ITEMS[ammoOf(it)].name}`, w.quiet ? 'Встроенный глушитель' : '', 'Слоты: ' + (w.slots.length ? '' : 'нет') + w.slots.map(sl => SLOT_N[sl] + (it.mods && it.mods[sl] ? ': ' + ITEMS[it.mods[sl]].name : '')).join(', ')); }
  if (it.tune) st.push('Работа Кузьмича: ' + Object.keys(it.tune).map(k => fxTag(k, tuneStat(it, k))).join(', '));
  if (I.type === 'mod') st.push(...modFx(null, it.id), `Слот: ${SLOT_N[I.slot]}`, 'Класс: ' + I.fits.map(c => CLASS_N[c]).join(', '), 'Подходит: ' + Object.keys(WEAPONS).filter(k => modFits(k, it.id)).map(k => ITEMS[k].name).join(', '), 'Перетащи на оружие, чтобы поставить');
  if (I.heal) st.push(`Лечит +${I.heal}${I.stopBleed ? ', останавливает кровь' : ''}`);
  else if (I.stopBleed) st.push('Останавливает кровь');
  if (I.food) st.push(`Сытость +${I.food}`); if (I.drink) st.push(`Жажда ${I.drink > 0 ? 'утоляется' : 'растёт'}: вода ${I.drink > 0 ? '+' : ''}${I.drink}`);
  if (I.boost) st.push(`${I.boost} с быстрого бега без усталости`); if (I.numb) st.push(`${I.numb} с переломы не мешают`); if (I.repair) st.push(`Возвращает ${I.repair} прочности`);
  if (I.cone && I.type === 'helmet') st.push(`Луч фонаря длиннее на ${Math.round((I.cone - 1) * 100)}%`);
  if (WORN[I.type]) st.push(`Поглощает ${Math.round(I.prot * 100)}% урона ${I.type === 'helmet' ? 'в голову' : 'в корпус'}`, `Прочность ${Math.ceil(it.dur ?? I.dur)}/${I.dur}` + (S && S.kind === 'base' && isWorn(it) ? ` · ремонт ${fixCost(it)} ₽` : ''));
  if (I.type === 'pack') st.push(`+${I.slots} ячеек рюкзака`);
  if (I.type === 'ammo') st.push('Для: ' + Object.keys(WEAPONS).filter(k => WEAPONS[k].ammo === calOf(it.id)).map(k => ITEMS[k].name).join(', '));
  if (I.pen) st.push(`Пробивает ${Math.round(I.pen * 100)}% брони` + (I.dmg ? ` · урон ×${I.dmg}` : ''), 'Перетащи на оружие или [T] в рейде, чтобы зарядить');
  return st;
}
// текст подсказки: описание, характеристики и где предмет нужен
function tipHTML(it) {
  const I = ITEMS[it.id], st = itemStats(it);
  if (I.type === 'bp') st.push(SAVE.bp[it.id] ? '✓ Рецепт уже изучен — чертёж можно продать' : `Не изучен. Где изучить: ${MODULES[I.m].name}`);
  const use = [...Object.keys(MODULES).filter(k => MODULES[k].cost.some(c => c[it.id])).map(k => MODULES[k].name), ...RECIPES.filter(r => r.in[it.id]).map(r => 'крафт ' + ITEMS[r.out[0]].name)];
  if (use.length) st.push('Нужно: ' + [...new Set(use)].join(', '));
  if (area(it) > 1) st.push(`Размер ${I.size.join('×')} ячеек`);
  if (I.type === 'money') st.push(`${it.n} ₽`, `В ячейке до ${I.stack} ₽`);
  else st.push(`Вес ${kgOf(Object.assign({}, it, { n: 1 })).toFixed(ITEMS[it.id].kg < 0.1 ? 3 : 1)} кг/шт${it.n > 1 ? ` · всего ${kgOf(it).toFixed(1)} кг` : ''}`);
  if (I.type !== 'money' && I.type !== 'quest') st.push(`Цена ${worth(it)} ₽/шт · продажа ${sellPrice(Object.assign({}, it, { n: 1 }))} ₽/шт`);
  return `<b${kzCls(it)}>${nameOf(it)}</b><i>${I.tn || TYPE_N[I.type]}</i><p>${I.desc}</p><ul>${st.filter(Boolean).map(x => `<li>${x}</li>`).join('')}</ul>`;
}
// чертежи на базе, которые ещё не изучены на этой станции
const newBps = m => BLUEPRINTS.filter(id => ITEMS[id].m === m && !SAVE.bp[id] && homeCount(id) > 0);
// галочка на миниатюре: рецепт этого чертежа уже изучен
const bpTick = id => SAVE.bp[id] ? '<span class="bpk">✓</span>' : '';
// карточка предмета с названием: итоги рейда
function itemCell(it) {
  const I = ITEMS[it.id], gun = I.type === 'weapon', wear = I.dur && it.dur != null ? clamp(it.dur / I.dur * 100, 0, 100) : null;
  const cnt = gun ? `<span class="n mg">${it.mag || 0}/${magOf(it)}</span>` : it.n > 1 ? `<span class="n">${it.n}</span>` : '';
  return `<div class="cell t-${I.type}" data-t="${esc(tipHTML(it))}"><img src="${iconOf(it)}" draggable="false"${gun ? ` class="w${isHD(it.id) ? ' hd' : ''}"` : ''}>${bpTick(it.id)}${cnt}<span class="nm">${shortName(it)}</span>${wear == null ? '' : `<span class="dur${wear < 30 ? ' low' : ''}"><i style="width:${wear}%"></i></span>`}</div>`;
}
// картинка предмета в сетке; повёрнутая — на бок
function itemImg(it, r = it.r) { return `<span class="im${r ? ' rot' : ''}"><img src="${iconOf(it)}" draggable="false"${isHD(it.id) ? ' class="hd"' : ''}></span>`; }
const CAL_N = { a9: '9x18', a545: '5.45', a762: '7.62', a12: '12к', a939: '9x39', a919: '9x19', a45: '.45', a50: '.50', a556: '5.56' };
// сетка-место: loc = bag / stash / cont (пусто — только смотреть), клик выполняет act + индекс, cap — вместимость в ячейках
// tag(it, i) — ценник: { html, cls, tip }; с ним количество стоит сверху, патроны в магазине не показываются
// only — номера показываемых предметов: раздел укладывается отдельно, настоящие места в inv не меняются
function grid(inv, act, loc, cap, tag, only) {
  const W = gridW(inv); if (only) cap = NO_CAP; else tidy(inv, cap, W);
  const pos = only ? only.map(i => ({ id: inv[i].id })) : inv; if (only) repack(pos, W, cap);
  const low = pos.reduce((m, it) => Math.max(m, it.y + sizeOf(it)[1]), 0), rows = cap >= NO_CAP ? Math.max(only ? 1 : 5, low) : gridRows(W, cap), H = Math.max(rows, low), rest = cap < NO_CAP && cap % W;
  const cells = pos.map((at, k) => {
    const i = only ? only[k] : k, it = inv[i];
    const I = ITEMS[it.id], gun = I.type === 'weapon', [w, h] = sizeOf(at), one = area(it) === 1, P = tag && tag(it, i), wear = I.dur && it.dur != null ? clamp(it.dur / I.dur * 100, 0, 100) : null;
    const cap1 = one ? (I.type === 'ammo' ? `<span class="nm">${CAL_N[calOf(it.id)]}${I.pen && calOf(it.id) !== it.id ? '<b>+</b>' : ''}</span>` : '') : `<span class="nm">${shortName(it)}</span>`;
    return `<div class="ti t-${I.type}${one ? '' : h === 1 ? ' big flat' : ' big'}${at.y >= rows ? ' out' : ''}${P ? ' tagged ' + P.cls : ''}" data-r="${at.r ? 1 : 0}" style="--x:${at.x};--y:${at.y};--w:${w};--h:${h}" ${act ? `data-a="${act}${i}"` : ''} ${loc ? `data-src="${loc}|${i}"` : ''} ${only && gun && loc !== 'shop' && !inv.table ? `data-drop="load:${loc}|${i}"` : ''} data-t="${esc(tipHTML(it) + (P ? P.tip : ''))}">${itemImg(it, at.r)}${bpTick(it.id)}${cap1}${P ? `<span class="pr">${P.html}</span>` : ''}`
      + (gun && !P ? `<span class="n mg">${it.mag || 0}/${magOf(it)}</span>` : it.n > 1 ? `<span class="n">${P ? '×' : ''}${it.n}</span>` : '') + (wear == null ? '' : `<span class="dur${wear < 30 ? ' low' : ''}"><i style="width:${wear}%"></i></span>`) + '</div>';
  }).join('');
  return `<div class="tg" data-w="${W}" ${loc && !only ? `data-drop="${loc}"` : ''} style="--w:${W};--h:${H}">${rest ? `<i class="tb" style="--x:${rest};--y:${rows - 1};--w:${W - rest};--h:1"></i>` : ''}${H > rows ? `<i class="tb" style="--x:0;--y:${rows};--w:${W};--h:${H - rows}"></i>` : ''}${cells}</div>`
    + (H > rows ? `<p class="bad">Не помещается: ${inv.filter(it => it.y >= rows).length}. Нажми «Сортировать» или убери лишнее.</p>` : '');
}
// разделы: выбранный раздел схрона и витрины, полоска значков
const FILT = { stash: 'all', shop: 'all' };
// товары, которые ещё не открыты заданием, на витрину не попадают
const catList = (inv, c) => inv.map((it, i) => i).filter(i => catOf(inv[i]) === c && !(inv === SHOP && shopLocked(inv[i].id)));
function catBar(loc) {
  const inv = invOf(loc), cur = FILT[loc];
  return `<div class="cats"><button data-a="cat:${loc}-all" class="${cur === 'all' ? 'on' : ''}">Всё</button>${CATS.map(([k, n, ic]) => { const c = catList(inv, k).length;
    return `<button data-a="cat:${loc}-${k}" class="${cur === k ? 'on' : ''}${c ? '' : ' none'}" data-t="${esc(`<b>${n}</b><p>Вещей: ${c}</p>`)}"><img src="${ICON[ic]}" draggable="false"${isHD(ic) ? ' class="hd"' : ''}></button>`; }).join('')}</div>`;
}
const catName = loc => FILT[loc] === 'all' ? '' : ' · ' + CATS.find(c => c[0] === FILT[loc])[1];
// схрон: целиком — со своими местами, раздел — отдельной укладкой
function stashGrid(act, tag) {
  const c = FILT.stash, only = c === 'all' ? null : catList(SAVE.stash, c);
  const cap = gridRows(STASH_W, stashSlots()), rows = SAVE.stash.reduce((m, it) => Math.max(m, (it.y || 0) + sizeOf(it)[1]), cap);
  return `${catBar('stash')}<div class="sc" data-sc="stash" style="--rows:${rows};--warn:${rows > cap ? 45 : 5}px">${only && !only.length ? '<p class="dim">В этом разделе пусто</p>' : grid(SAVE.stash, act, 'stash', stashSlots(), tag, only)}</div>`;
}
function shopGrid(tag) {
  return `${catBar('shop')}<div class="sc" data-sc="shop">${CATS.filter(c => FILT.shop === 'all' || FILT.shop === c[0]).map(([k, n]) => { const l = catList(SHOP, k); return l.length ? `<h4>${n}</h4>${grid(SHOP, 'buy:', 'shop', NO_CAP, tag, l)}` : ''; }).join('') || '<p class="dim">Таких товаров пока нет</p>'}</div>`;
}
const sortBtn = loc => `<button class="x" data-a="sort:${loc}" data-t="${esc('<b>Сортировать</b><p>Сложить стопки и уложить вещи плотно.</p>')}">Сортировать</button>`;
const price = id => Math.round(ITEMS[id].value * ((SAVE.mkt || {})[id] || 1));
// рынок: после каждого рейда цены на расходники и ценности чуть плывут
function marketTick() {
  const mk = SAVE.mkt = SAVE.mkt || {};
  for (const id in ITEMS) if (ITEMS[id].value && ['valuable', 'part', 'ammo', 'med', 'throw'].includes(ITEMS[id].type)) {
    const v = (mk[id] || 1) * Math.exp((Math.random() - .5) * 0.35); mk[id] = Math.round(clamp(1 + (v - 1) * 0.85, 0.6, 1.7) * 100) / 100;
  }
}
const trend = id => { const k = (SAVE.mkt || {})[id] || 1; return k > 1.08 ? ' <i class="up">▲</i>' : k < 0.92 ? ' <i class="dn">▼</i>' : ''; };
// цена экземпляра: оружие стоит вместе с модулями
const worth = it => price(it.id) + Object.values(it.mods || {}).reduce((s, m) => s + price(m), 0);
const buyPrice = id => Math.round(price(id) * (perk('haggle') ? 0.9 : 1) * clothB('buy'));
function sellPrice(it) { const I = ITEMS[it.id]; return Math.max(1, Math.floor(worth(it) * 0.4 * (perk('haggle') ? 1.2 : 1) * clothB('sell') * it.n * (I.dur && it.dur != null ? 0.3 + 0.7 * it.dur / I.dur : 1))); }
// портрет в инвентаре: герой и стволы у него за спиной
const _portrait = {}, PK = 6, PW = 18; // PK — точек картинки на пиксель спрайта, PW — ширина в пикселях спрайта
function portrait() {
  const sl = slung(), k = outfitKey(outfit()) + (SAVE.helmet ? SAVE.helmet.id : '') + JSON.stringify(sl.map(it => [it.id, it.mods]));
  if (_portrait[k]) return _portrait[k];
  const b = heroSpr().front[0], c = cnv(PW * PK, b.height * PK), g = c.getContext('2d'), x = PW / 2, y = 21; g.imageSmoothingEnabled = false; g.scale(PK, PK);
  drawSlung(g, sl, x, y, 1, PK, 0.75); g.drawImage(b, x - 9, 0); if (sl.length) drawSling(g, x, y, 1);
  let url; try { url = c.toDataURL(); } catch (e) { return b.toDataURL(); } // file:// — холст с картинками не прочитать, остаётся один герой
  if (sl.every(gunReady)) _portrait[k] = url; // картинки ещё грузятся — не запоминать
  return url;
}
// состояние персонажа; в открытом окне обновляется вместе с HUD
function vitHTML() {
  const p = S.player, raid = S.kind === 'raid', hp = Math.max(0, Math.ceil(S.kind === 'base' ? SAVE.hp : p.hp));
  const row = (n, v, max, c, low) => `<div class="vt ${c}${low ? ' low' : ''}"><span>${n}</span><b>${v}</b><u><i style="width:${clamp(v / max * 100, 0, 100)}%"></i></u></div>`;
  const bad = [p.bleed && 'Кровотечение', p.leg && 'Перелом ноги', p.arm && 'Ранена рука'].filter(Boolean);
  return row('Здоровье', hp, maxHP(), 'hp', hp < maxHP() * 0.3) + (raid ? row('Еда', Math.ceil(p.food), 100, 'food', p.food < 20) + row('Вода', Math.ceil(p.water), 100, 'water', p.water < 20) : '')
    + `<div class="vt"><span>Голова</span><b>${protOf('helmet')}%</b></div><div class="vt"><span>Тело</span><b>${protOf('armor')}%</b></div>` + bad.map(t => `<em>${t}</em>`).join('');
}
// схема персонажа: слоты принимают перетаскивание, клик по слоту — снять
// mini — только слоты, для торговли и выхода в рейд
function dollHTML(mini) {
  const slot = (s, label, key) => {
    const o = SAVE[s], I = o && ITEMS[o.id], gun = GUN_SLOTS.includes(s), wear = WORN[s] && o ? clamp(o.dur / I.dur * 100, 0, 100) : null;
    const info = !o ? '' : gun ? `${o.mag}/${magOf(o)}` : WORN[s] ? `${Math.ceil(o.dur)}/${I.dur}` : `+${I.slots} ячеек`;
    return `<div class="slot s-${s}${gun ? ' gun' : ''}${o ? '' : ' none'}${gun && o && SAVE.hand === s ? ' hand' : ''}${o && onTable('give', o) ? ' ont' : ''}" data-drop="slot:${s}" ${o ? `data-a="unequip:${s}" data-src="slot:${s}|0" data-t="${esc(tipHTML(Object.assign({ n: 1 }, o)) + (mini && S.ui.kind === 'trader' ? `<p>Продать: ${sellPrice(Object.assign({ n: 1 }, o))} ₽</p>` : ''))}"` : ''}><small>${label}${key ? ` <kbd>${key}</kbd>` : ''}${gun && o && SAVE.hand === s ? '<em>в руках</em>' : ''}</small>`
      + (o ? `<img src="${iconOf(o)}" draggable="false"${isHD(o.id) ? ' class="hd"' : ''}><div class="si"><span>${shortName(o)}</span><b>${info}</b></div>` : '<span class="dim">пусто</span>')
      + (wear == null ? '' : `<span class="dur${wear < 30 ? ' low' : ''}"><i style="width:${wear}%"></i></span>`)
      + (gun && o ? `<div class="mods">${WEAPONS[o.id].slots.map(sl => { const m = o.mods && o.mods[sl]; return m
        ? `<i data-a="unmod:${s}-${sl}" data-t="${esc(tipHTML({ id: m, n: 1 }) + '<p>Клик — снять</p>')}"><img src="${ICON[m]}" draggable="false"></i>`
        : `<i data-a="noop" class="empty" data-t="${esc('<b>' + SLOT_N[sl] + '</b><p>Пустой слот. Перетащи сюда модуль.</p>')}">${SLOT_N[sl][0]}</i>`; }).join('')}</div>` : '') + '</div>';
  };
  return `<div class="doll${mini ? ' mini' : ''}">${mini ? '' : `<div class="fig"><img src="${portrait()}" data-t="${esc(`<b>Одежда</b><ul>${outfitBonus().map(t => `<li>${t}</li>`).join('')}</ul><p>Сменить: шкаф в спальне убежища.</p>`)}"><div class="vit">${vitHTML()}</div></div>`}${slot('weapon', 'Основное', 1)}${slot('sling', mini ? 'На ремне' : 'На ремне, за спиной', 2)}${slot('pistol', 'Пистолет', 3)}${slot('helmet', 'Шлем')}${slot('armor', 'Броня')}${slot('pack', 'Рюкзак')}</div>`;
}
function bagHTML(act, loc = 'bag', tag) {
  const kg = carryKg(), max = kgMax(), over = kg > max;
  return `<h3 class="hd2">Рюкзак <small>${usedCells(SAVE.backpack)}/${bagSlots()}</small>${loc ? sortBtn('bag') : ''}</h3><div class="kgrow${over ? ' bad' : ''}"><span>${over ? 'Перегруз' : 'Вес'}</span><span>${kgTxt()}</span></div><div class="kgbar${over ? ' low' : ''}" data-t="${esc('<b>Вес</b><p>Считается всё: рюкзак, оружие, броня. Больше лимита — ходишь медленнее, выносливость тает.</p>')}"><i style="width:${Math.min(100, kg / max * 100)}%"></i></div><div class="sc" data-sc="bag">${grid(SAVE.backpack, act, loc, bagSlots(), tag)}</div>`;
}
const xBtn = key => `<button class="x" data-a="close">Закрыть <kbd>${key}</kbd></button>`;
function showPanel(fn, wide) { panel = fn; $('panel').classList.remove('hidden'); $('panel').classList.toggle('wide', !!wide); $('panel').classList.toggle('w3', wide === 3); refreshPanel(); $('panel').scrollTop = 0; }
function refreshPanel() {
  if (!panel) return;
  const P = $('panel'), at = {}; P.querySelectorAll('[data-sc]').forEach(e => at[e.dataset.sc] = e.scrollTop); const back = touchScroll(P); // прокрутка сеток переживает перерисовку
  P.innerHTML = forTouch(panel()); P.querySelectorAll('[data-sc]').forEach(e => { if (at[e.dataset.sc]) e.scrollTop = at[e.dataset.sc]; }); back(); dealSee();
  typeIn(P); if (drag && drag.el) dragShow(); fitAmmo(document.elementFromPoint(ptr.x, ptr.y));
}
// курсор на надетом оружии — в открытых сетках выделяются патроны его калибра, обычные и бронебойные
let fitEl = null;
function fitAmmo(e) {
  const el = !(drag && drag.el) && e && e.closest && e.closest('#panel .slot.gun[data-src]') || null; if (el === fitEl) return;
  fitEl = el; $('panel').querySelectorAll('.ti.fit').forEach(c => c.classList.remove('fit'));
  const w = el && SAVE[el.dataset.src.split('|')[0].slice(5)]; if (!w) return;
  $('panel').querySelectorAll('.ti.t-ammo[data-src]').forEach(c => { const [src, i] = c.dataset.src.split('|'), it = (invOf(src) || [])[i]; if (it && calOf(it.id) === WEAPONS[w.id].ammo) c.classList.add('fit'); });
}
function closePanel() {
  closeMenu(); dragEnd();
  const c = S && S.ui && S.ui.cont;
  if (c && c.type === 'pile' && !c.items.length) S.conts.splice(S.conts.indexOf(c), 1);
  panel = null; if (S) S.ui = null; $('panel').classList.add('hidden'); $('tip').classList.add('hidden'); FILT.stash = FILT.shop = 'all'; dealClear();
}

// ---------- Перемещение предметов ----------
function invOf(loc) { return loc === 'bag' ? SAVE.backpack : loc === 'stash' ? SAVE.stash : loc === 'shop' ? SHOP : loc === 'give' || loc === 'take' ? DEAL[loc] : loc === 'cont' ? S.ui && S.ui.cont && S.ui.cont.items : null; }
const capFor = inv => inv === SAVE.backpack ? bagSlots() : inv === SAVE.stash ? stashSlots() : NO_CAP;
function capOf(loc) { return loc === 'bag' ? bagSlots() : loc === 'stash' ? stashSlots() : NO_CAP; }
// выброшенное ложится кучей у ног — её можно залутать снова
function dropToGround(it) {
  const p = S.player;
  let c = S.conts.find(k => k.type === 'pile' && Math.hypot(k.x - p.x, k.y - p.y) < 14);
  if (!c) { c = { type: 'pile', x: p.x, y: p.y + 1, items: [], searched: true, name: 'Вещи на земле' }; S.conts.push(c); }
  delete it.x; delete it.y; delete it.r; c.items.push(it); log('Выброшено: ' + ITEMS[it.id].name);
}
// куда деть вещь, если места нет: в рейде — на землю, на базе — отказ
function overflow(it) { if (S.kind === 'base') return false; dropToGround(it); return true; }
// зарядить патроны из стопки в оружие (w — объект оружия с mag)
function loadAmmo(from, i, w) {
  const it = from[i], wd = WEAPONS[w.id];
  if (calOf(it.id) !== wd.ammo) { log(`Не те патроны: ${ITEMS[w.id].name} — ${ITEMS[wd.ammo].name}`, 'red'); return; }
  const swap = w.mag && it.id !== ammoOf(w), n = Math.min(it.n, magOf(w) - (swap ? 0 : w.mag || 0)); if (n <= 0) { log('Магазин полон'); return; }
  it.n -= n; if (!it.n) from.splice(i, 1);
  if (swap) returnRounds(w, from, from === SAVE.backpack && S.kind !== 'base' ? bagSlots() : NO_CAP); // другой тип: старые патроны — туда, откуда брали новые
  setAmmo(w, it.id); w.mag = (w.mag || 0) + n;
  if (w === S.player.weapon) S.player.reload = 0;
  SFX.pick(); log(`Заряжено: ${ITEMS[w.id].name} +${n}`);
}
// поставить модуль из стопки на оружие; старый модуль того же слота уходит на место нового
function attachMod(from, i, w) {
  const it = from[i], sl = ITEMS[it.id].slot;
  if (!modFits(w.id, it.id)) { log(`${ITEMS[it.id].name} не ставится на ${ITEMS[w.id].name}`, 'red'); return; }
  w.mods = w.mods || {}; const old = w.mods[sl];
  if (sl === 'mag' && w === S.player.weapon) S.player.reload = 0; // магазин сменили — перезарядка заново
  from.splice(i, 1); w.mods[sl] = it.id; if (old) from.push({ id: old, n: 1 });
  SFX.pick(); log(`${ITEMS[w.id].name}: поставлен модуль «${ITEMS[it.id].name}»`);
}
// снять модуль с оружия (v = "слот-модуль" для оружия на кукле, либо сам объект оружия + sl)
function detachMod(v, sl2) {
  let w, sl; if (typeof v === 'string') { const [ws, s2] = v.split('-'); w = SAVE[ws]; sl = s2; } else { w = v; sl = sl2; }
  const id = w && w.mods && w.mods[sl]; if (!id) return;
  const has = loc => (invOf(loc) || []).includes(w), base = S.kind === 'base';
  let dst = has('cont') ? 'cont' : has('stash') ? 'stash' : 'bag', where = ''; // модуль остаётся там же, где оружие; надетое — это инвентарь
  if (!putItem(invOf(dst), { id, n: 1 }, capOf(dst))) {
    if (!base) dropToGround({ id, n: 1 });
    else if (dst === 'bag' && putItem(SAVE.stash, { id, n: 1 }, stashSlots())) { dst = 'stash'; where = ' — в рюкзаке нет места, убран в схрон'; }
    else { log(dst === 'bag' ? 'Нет места ни в рюкзаке, ни в схроне' : 'Схрон полон', 'red'); return; }
  }
  delete w.mods[sl]; log(`Снят модуль «${ITEMS[id].name}»${where}`);
  const extra = (w.mag || 0) - magOf(w); if (extra <= 0) return;
  // патроны, которые не влезают в обычный магазин, — туда же; остаток не пропадает
  const am = ammoOf(w), left = extra - invAdd(invOf(dst), am, extra, capOf(dst)); w.mag -= extra;
  if (left > 0) { if (base) invAdd(SAVE.stash, am, left, NO_CAP); else dropToGround({ id: am, n: left }); }
}
// ---------- Торговля ----------
// сколько покупок осталось до завоза; SAVE.sold[id] — сколько раз уже куплено.
// Завоз — с каждым новым выходом: счёт покупок помнит номер рейда (soldAt), поэтому особым миссиям достаточно SAVE.raids++
const soldNow = () => SAVE.soldAt === SAVE.raids && SAVE.sold || {};
const stockLeft = id => STOCK[id] ? Math.max(0, STOCK[id] - (soldNow()[id] || 0)) : Infinity;
const soldOut = id => stockLeft(id) <= 0;
const buyCost = it => buyPrice(it.id) * it.n;
function noRoom(it, loc) { const [w, h] = sizeOf(it, 0); log(`${loc === 'stash' ? 'В схроне' : 'В рюкзаке'} нет места${w * h > 1 ? ` ${w}×${h}` : ''}: ${ITEMS[it.id].name}`, 'red'); }
// предмет, на который указывает ячейка сетки
const itemAt = (inv, x, y) => inv.findIndex(o => { const [w, h] = sizeOf(o); return x >= o.x && x < o.x + w && y >= o.y && y < o.y + h; });
// что будет, если отпустить предмет it из src над сеткой loc: at — левый верхний угол и поворот, cx/cy — ячейка под курсором
function dropPlan(it, src, loc, at, cx, cy) {
  const inv = invOf(loc), W = gridW(inv), T = ITEMS[it.id], k = itemAt(inv, cx, cy), o = inv[k];
  if (o && o !== it) {
    if (WEAPONS[o.id] && (T.type === 'mod' ? modFits(o.id, it.id) : T.type === 'ammo' && calOf(it.id) === WEAPONS[o.id].ammo)) return { ok: true, load: k };
    if (o.id === it.id && T.stack > 1 && o.n < T.stack) return { ok: true, merge: o };
  }
  const cap = capOf(loc), occ = tidy(inv, cap, W, it).occ;
  if (cellsFree(occ, W, cap, at.x, at.y, ...sizeOf(it, at.r))) return { ok: true };
  const from = invOf(src), hit = o && o !== it;
  if (!from) return hit && fitsSlot(o, src.slice(5)) && wornFits(it, inv, o, cap) ? { ok: true, wear: k } : { ok: false, why: !hit ? '' : fitsSlot(o, src.slice(5)) ? `Нет места, чтобы снять ${T.name}` : `${ITEMS[o.id].name} сюда не надеть` }; // надетое — на вещь для того же слота
  // место занято — поменять местами. На крупную вещь ложимся в её угол, на мелкую — как держим
  const spots = !hit ? [at] : area(o) >= area(it) ? [{ x: o.x, y: o.y, r: at.r }, at] : [at, { x: o.x, y: o.y, r: at.r }];
  const swap = swapPlan(it, from, inv, spots, capOf(src), cap); return { ok: !!swap, swap, why: swap ? '' : hit ? 'Не хватает места для обмена' : '' };
}
// влезет ли снятая вещь it в inv, если вещь o оттуда надеть
function wornFits(it, inv, o, cap) {
  if (ITEMS[it.id].type === 'pack') { // вместимость сменится вместе с рюкзаком: примерка на копиях
    const own = inv === SAVE.backpack, L = SAVE.backpack.filter(q => q !== o).map(q => Object.assign({}, q)); if (own) L.push({ id: it.id, n: 1 });
    return fitAll(L, BAG_W, bagSlots() - ITEMS[it.id].slots + ITEMS[o.id].slots) && (own || !!findSpot(tidy(inv, cap, gridW(inv), o).occ, gridW(inv), cap, it));
  }
  return !!findSpot(tidy(inv, cap, gridW(inv), o).occ, gridW(inv), cap, it);
}
// что будет, если отпустить предмет над слотом s: ok — встанет, why — подсказка у курсора
const SLOT_FOR = { weapon: 'основное оружие', sling: 'длинное оружие', pistol: 'пистолет', helmet: 'шлем', armor: 'броня', pack: 'рюкзак' };
function slotPlan(it, src, s) {
  const o = SAVE[s], T = ITEMS[it.id].type, N = ITEMS[it.id].name, no = why => ({ ok: false, why });
  if (src === 'slot:' + s) return { ok: true };
  if (o && WEAPONS[o.id] && T === 'mod') return modFits(o.id, it.id) ? { ok: true, why: 'Поставить на ' + ITEMS[o.id].name } : no(`Не ставится на ${ITEMS[o.id].name}`);
  if (o && WEAPONS[o.id] && T === 'ammo') return calOf(it.id) === WEAPONS[o.id].ammo ? { ok: true, why: 'Зарядить ' + ITEMS[o.id].name } : no(`Не те патроны для ${ITEMS[o.id].name}`);
  if (!fitsSlot(it, s) || (src.startsWith('slot:') && !LONG_SLOTS.includes(src.slice(5)))) return no(`Здесь только ${SLOT_FOR[s]}` + (EQUIP.includes(slotOf(it)) ? `. ${N} — в слот «${SLOT_FOR[slotOf(it)]}»` : ''));
  if (!o) return { ok: true, why: 'Надеть: ' + N };
  if (!src.startsWith('slot:') && !wornFits(o, invOf(src), it, capOf(src))) {
    if (s === 'pack') return no('Сначала разгрузи рюкзак: вещи не влезут');
    if (S.kind === 'base') { const [w, h] = sizeOf(o, 0); return no(`Нет места ${w}×${h}, чтобы снять ${ITEMS[o.id].name}`); }
    return { ok: true, why: `Нет места: ${ITEMS[o.id].name} упадёт на землю` };
  }
  return { ok: true, why: `Заменить ${ITEMS[o.id].name} на ${N}` };
}
// подсказка у курсора: что произойдёт или почему нельзя; ms — сама исчезнет
let noteT = 0;
function dragNote(text, bad, ms) {
  const n = $('dnote'); clearTimeout(noteT); n.className = text ? (bad ? 'bad' : '') : 'hidden'; if (!text) return;
  n.textContent = text; const x = (drag ? drag.x : ptr.x) / UI, y = (drag ? drag.y : ptr.y) / UI;
  n.style.left = clamp(x + 18, 4, uiW() - n.offsetWidth - 4) + 'px'; n.style.top = clamp(y + 26, 4, uiH() - n.offsetHeight - 4) + 'px';
  if (ms) noteT = setTimeout(() => n.classList.add('hidden'), ms);
}
function dropAt(it, src, i, loc, at, cx, cy) {
  const p = dropPlan(it, src, loc, at, cx, cy), inv = invOf(loc), from = invOf(src);
  if (!p.ok) return;
  if (p.load != null && from) { moveItem(src, i, `load:${loc}|${p.load}`); return; }
  if (p.wear != null) { equipAt(inv, p.wear, src.slice(5)); return; }
  if (p.swap) {
    if (from !== inv) { from.splice(i, 1); inv.push(it); for (const [o] of p.swap.out) { inv.splice(inv.indexOf(o), 1); from.push(o); } }
    setPos(it, p.swap.at); for (const [o, to] of p.swap.out) setPos(o, to);
    SFX.pick(); return;
  }
  if (!from) { unequip(src.slice(5), inv, capOf(loc), at); return; }
  if (p.merge) { const k = Math.min(ITEMS[it.id].stack - p.merge.n, it.n); p.merge.n += k; it.n -= k; if (!it.n) from.splice(i, 1); SFX.pick(); return; }
  if (from !== inv) { from.splice(i, 1); inv.push(it); SFX.pick(); }
  setPos(it, at);
}
function moveItem(src, i, dst) {
  if (src === 'give' || src === 'take') { if (dst === 'back') dealSet(src, i, 0); return; }
  if (src === 'shop') { if (dst === 'deal') dealTake(i); return; }
  if (dst === 'deal') { const it = src.startsWith('slot:') ? SAVE[src.slice(5)] : invOf(src)[i], e = it && onTable('give', it); if (!e || e.n < (it.n || 1)) dealGive(src, i); return; }
  if (dst.startsWith('load:')) {
    const [tl, ti] = dst.slice(5).split('|'), it = src.startsWith('slot:') ? null : invOf(src) && invOf(src)[i];
    if (it && (ITEMS[it.id].type === 'ammo' || ITEMS[it.id].type === 'mod')) { const w = invOf(tl)[+ti]; if (w) (ITEMS[it.id].type === 'mod' ? attachMod : loadAmmo)(invOf(src), i, w); return; }
    dst = tl; // не патроны — обычное перемещение в ту же сетку
  }
  if (src === dst) return;
  if (src.startsWith('slot:')) {
    const s = src.slice(5);
    if (dst.startsWith('slot:')) { if (LONG_SLOTS.includes(s) && LONG_SLOTS.includes(dst.slice(5))) swapSling(); return; }
    if (dst === 'ground') { if (S.kind !== 'base') { const o = SAVE[s]; if (s === 'pack' && !packOff(false)) return; SAVE[s] = null; syncHand(); dropToGround(Object.assign({ id: o.id, n: 1 }, ex(o))); } return; }
    unequip(s, invOf(dst), capOf(dst)); return;
  }
  const from = invOf(src), it = from && from[i]; if (!it) return;
  if (dst.startsWith('slot:')) { const tw = SAVE[dst.slice(5)], T2 = ITEMS[it.id].type; if (tw && WEAPONS[tw.id] && T2 === 'ammo') { loadAmmo(from, i, tw); return; } if (tw && WEAPONS[tw.id] && T2 === 'mod') { attachMod(from, i, tw); return; } if (!fitsSlot(it, dst.slice(5))) { log('Сюда это не надеть', 'red'); return; } equipAt(from, i, dst.slice(5)); return; }
  if (dst === 'ground') { if (S.kind === 'base') return; from.splice(i, 1); dropToGround(it); return; }
  const to = invOf(dst), add = invAdd(to, it.id, it.n, capOf(dst), ex(it));
  if (!add) { noRoom(it, dst); return; }
  it.n -= add; if (!it.n) from.splice(from.indexOf(it), 1);
  if (src === 'cont') SFX.pick();
}
// перетаскивание мышью: предмет едет за курсором, [R] — повернуть, под ним видно, влезает ли
let drag = null, dragged = false; // dragged — только что тащили: следующий click не считать кликом
const dragOK = () => { const q = invOf(drag.src); return drag.src.startsWith('slot:') ? SAVE[drag.src.slice(5)] === drag.ref : q && q[drag.i] === drag.ref; };
function dragEnd() { dragNote(''); if (drag && drag.el) drag.el.remove(); drag = null; document.querySelectorAll('.over').forEach(x => x.classList.remove('over', 'no')); document.querySelectorAll('.tmark').forEach(x => x.remove()); }
$('panel').addEventListener('mousedown', e => {
  dragged = false; const c = e.button === 0 && e.target.closest('[data-src]'); if (!c) return;
  const [src, i] = c.dataset.src.split('|'), ref = src.startsWith('slot:') ? SAVE[src.slice(5)] : (invOf(src) || [])[+i]; if (!ref) return;
  const b = c.getBoundingClientRect(), grid = c.classList.contains('ti'), r = grid ? +c.dataset.r : 0, [w, h] = sizeOf(ref, r);
  // g — за какое место предмета взяли, в ячейках
  drag = { src, i: +i, ref, r, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, gx: grid ? (e.clientX - b.left) / b.width * w : w / 2, gy: grid ? (e.clientY - b.top) / b.height * h : h / 2 };
});
function dragShow() {
  if (!drag) return;
  if (!dragOK()) { dragEnd(); return; }
  const any = $('panel').querySelector('.tg'), px = any ? any.getBoundingClientRect().width / any.dataset.w : 48, [w, h] = sizeOf(drag.ref, drag.r);
  if (!drag.el) { drag.el = document.createElement('div'); drag.el.id = 'ghost'; document.body.appendChild(drag.el); $('tip').classList.add('hidden'); closeMenu(); }
  drag.el.className = area(drag.ref) > 1 ? 'big' : '';
  if (drag.elR !== drag.r) { drag.el.innerHTML = itemImg(drag.ref, drag.r); drag.elR = drag.r; }
  drag.el.style.cssText = `--c:${px / UI}px;--w:${w};--h:${h};left:${(drag.x - drag.gx * px) / UI}px;top:${(drag.y - drag.gy * px) / UI}px`;
  document.querySelectorAll('.over').forEach(x => x.classList.remove('over', 'no')); document.querySelectorAll('.tmark').forEach(x => x.remove());
  drag.to = null; let say = null;
  const t = document.elementFromPoint(drag.x, drag.y), g = t && t.closest('.tg[data-drop]'), d = t && t.closest('[data-drop]'), deal = trading() && dealDrag(drag.src, drag.ref, t);
  if (deal) { if (deal.el) { deal.el.classList.add('over'); drag.to = { drop: deal.drop }; say = deal.say; } }
  else if (g) {
    const b = g.getBoundingClientRect(), fx = (drag.x - b.left) / px, fy = (drag.y - b.top) / px, loc = g.dataset.drop;
    const at = { x: clamp(Math.round(fx - drag.gx), 0, Math.max(0, g.dataset.w - w)), y: Math.max(0, Math.round(fy - drag.gy)), r: drag.r }, cx = Math.floor(fx), cy = Math.floor(fy);
    const p = dropPlan(drag.ref, drag.src, loc, at, cx, cy), o = p.merge || invOf(loc)[p.load != null ? p.load : p.wear], to = o || (p.swap ? p.swap.at : at);
    const mark = (el, c, x, y, [mw, mh]) => { const m = document.createElement('i'); m.className = 'tmark' + c; m.style.cssText = `--x:${x};--y:${y};--w:${mw};--h:${mh}`; el.appendChild(m); };
    mark(g, !p.ok ? ' bad' : p.swap || p.wear != null ? ' swap' : '', to.x, to.y, o ? sizeOf(o) : [w, h]);
    const home = p.swap && $('panel').querySelector(`.tg[data-drop="${drag.src}"]`); // куда уйдут вещи, с которыми меняемся
    if (home) for (const [q, s] of p.swap.out) mark(home, ' away', s.x, s.y, sizeOf(q, s.r));
    drag.to = { loc, at, cx, cy }; say = p;
  } else if (d) {
    const s = d.dataset.drop; if (s.startsWith('slot:')) say = slotPlan(drag.ref, drag.src, s.slice(5));
    d.classList.add('over'); if (say && !say.ok) d.classList.add('no'); drag.to = { drop: s };
  }
  if (say && !say.ok) drag.to.no = say.why;
  dragNote(say && say.why, say && !say.ok);
}
addEventListener('mousemove', e => {
  if (!drag) return;
  if (!(e.buttons & 1)) { dragEnd(); return; }
  drag.x = e.clientX; drag.y = e.clientY;
  if (drag.el || Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) dragShow();
});
addEventListener('mouseup', e => {
  if (e.button || !drag) return;
  if (!drag.el) { drag = null; return; }
  dragged = true; setTimeout(() => dragged = false); // click приходит сразу за mouseup
  if (panel && dragOK() && drag.to) {
    const { src, i, ref, to } = drag; dragEnd();
    const at = [to.drop, src].find(x => x && x.startsWith('slot:')), slot = at && at.slice(5), was = slot && SAVE[slot];
    if (to.no) dragNote(to.no, true, 2500);
    else if (to.loc) dropAt(ref, src, i, to.loc, to.at, to.cx, to.cy); else moveItem(src, i, to.drop);
    if (S.kind === 'base') writeSave(); refreshPanel();
    const o = slot && SAVE[slot]; // одинаковые вещи на вид не отличить — замену видно по вспышке слота и подписи
    if (o && o !== was) {
      const I = ITEMS[o.id]; SFX.pick(); dragNote(`Надето: ${I.name}${WEAPONS[o.id] ? ` · ${o.mag || 0}/${magOf(o)}` : I.dur ? ` · ${Math.ceil(o.dur)}/${I.dur}` : ''}`, false, 1800);
      const el = $('panel').querySelector(`.slot[data-drop="slot:${slot}"]`); if (el) el.classList.add('fresh');
    }
  } else dragEnd();
});
addEventListener('blur', dragEnd);
$('panel').addEventListener('scroll', () => drag && drag.el && dragShow(), true);
function dragTurn() { drag.r = drag.r ? 0 : 1; [drag.gx, drag.gy] = [drag.gy, drag.gx]; dragShow(); }
// ПКМ по оружию — вынуть патроны из магазина
function unload(src, i) {
  const slot = src.startsWith('slot:'), w = slot ? SAVE[src.slice(5)] : invOf(src) && invOf(src)[i];
  if (!w || !WEAPONS[w.id] || !w.mag) return;
  const dst = slot ? (S.kind === 'base' ? 'stash' : 'bag') : src, inv = invOf(dst), ammo = ammoOf(w);
  let n = invAdd(inv, ammo, w.mag, capOf(dst));
  if (n < w.mag && dst === 'bag' && S.kind !== 'base') { dropToGround({ id: ammo, n: w.mag - n }); n = w.mag; }
  if (!n) { log('Нет места для патронов', 'red'); return; }
  w.mag -= n; if (w === S.player.weapon) S.player.reload = 0;
  log(`Разряжено: ${ITEMS[w.id].name}, ${n} шт. ${ITEMS[ammo].name}`); SFX.pick();
}
// ПКМ по предмету — контекстное меню
// повернуть лежащую вещь: на месте, а если мешают соседи — на ближайшее свободное место
function turnItem(src, i) {
  const inv = invOf(src), it = inv && src !== 'shop' && inv[i]; if (!it || ITEMS[it.id].size[0] === ITEMS[it.id].size[1]) return;
  if (src === 'stash' && FILT.stash !== 'all') { log('Повернуть вещь можно в разделе «Всё»', 'red'); return; }
  const W = gridW(inv), cap = capFor(inv), occ = tidy(inv, cap, W, it).occ, r = it.r ? 0 : 1, [w, h] = sizeOf(it, r); let best = null, bd = 1e9;
  for (let y = 0; y < Math.min(gridRows(W, cap), it.y + 30); y++) for (let x = 0; x + w <= W; x++) {
    const d = Math.abs(x - it.x) + Math.abs(y - it.y); if (d < bd && cellsFree(occ, W, cap, x, y, w, h)) { bd = d; best = { x, y, r }; }
  }
  if (best) { setPos(it, best); SFX.pick(); } else log('Не повернуть: нет места', 'red');
}
// [R] без перетаскивания — вещь под курсором
function turnHover() {
  const e = document.elementFromPoint(ptr.x, ptr.y), c = e && e.closest('.ti[data-src]'); if (!c) return;
  const [src, i] = c.dataset.src.split('|'); turnItem(src, +i); $('tip').classList.add('hidden'); if (S.kind === 'base') writeSave(); refreshPanel();
}
// часть пачки: куда она уходит в этом окне — [место, надпись]
function partTo(src) {
  const k = S.ui && S.ui.kind;
  if (k === 'trader') return ['deal', 'На стол'];
  if (src === 'cont' || src === 'stash') return ['bag', 'В рюкзак'];
  return k === 'loot' ? ['cont', 'Положить'] : S.kind === 'base' ? ['stash', 'В схрон'] : ['ground', 'Выкинуть'];
}
// n штук из пачки: в другую сетку, на землю, на продажу или рядом отдельной стопкой (split)
function movePart(src, it, n, dst) {
  const from = invOf(src); if (!from || !from.includes(it)) return;
  if (dst === 'deal') { dealGive(src, from.indexOf(it), n); return; }
  n = clamp(n, 1, it.n); const part = Object.assign({ id: it.id, n }, ex(it));
  if (dst === 'split') { if (n >= it.n) return; if (!putItem(from, part, capFor(from))) { noRoom(it, src); return; } }
  else if (dst === 'ground') dropToGround(part);
  else { n = invAdd(invOf(dst), it.id, n, capOf(dst), ex(it)); if (!n) { noRoom(it, dst); return; } }
  it.n -= n; if (!it.n) from.splice(from.indexOf(it), 1);
  SFX.pick();
}
// выбор количества: ползунок и кнопки − +. k — штук в одной покупке, opts — [[надпись, что сделать с числом]]
function partPick(max, start, k, opts, x, y) {
  const el = $('cmenu'); let n = start;
  el.innerHTML = `<div class="part"><div><button data-d="-1">−</button><input type="range" min="1" max="${max}" value="${start}"><button data-d="1">+</button></div><p></p></div>${opts.map(([t], i) => `<button data-p="${i}">${t}</button>`).join('')}`;
  const inp = el.querySelector('input'), show = v => { n = clamp(v, 1, max); inp.value = n; el.querySelector('p').innerHTML = `<b>${n * k}</b> шт.`; };
  show(start); inp.oninput = () => show(+inp.value);
  el.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.d) { show(n + +b.dataset.d); return; }
    closeMenu(); opts[+b.dataset.p][1](n); if (S.kind === 'base') writeSave(); if (panel) refreshPanel();
  };
  placeMenu(x, y);
}
function partMenu(src, it, x, y) {
  const [dst, name] = partTo(src);
  partPick(it.n - 1, 1, 1, [[name, n => movePart(src, it, n, dst)], ['Отдельной стопкой', n => movePart(src, it, n, 'split')]], x, y);
}
function placeMenu(x, y) { const el = $('cmenu'); el.classList.remove('hidden'); el.style.left = Math.min(x / UI, uiW() - el.offsetWidth - 4) + 'px'; el.style.top = Math.min(y / UI, uiH() - el.offsetHeight - 4) + 'px'; }
function itemMenu(src, i) {
  const slot = src.startsWith('slot:'), inv = invOf(src), it = slot ? SAVE[src.slice(5)] : inv && inv[i]; if (!it) return [];
  if (src === 'shop') return [[`На стол: ${buyCost(it)} ₽`, () => dealTake(i)]];
  if (src === 'give' || src === 'take') return [['Убрать со стола', () => dealSet(src, i, 0)]];
  const T = ITEMS[it.id].type, raid = S.kind !== 'base', home = raid ? 'bag' : 'stash', m = [];
  if (trading()) { const e = onTable('give', it); m.push([e && e.n >= (it.n || 1) ? 'Убрать со стола' : `На стол: ${sellPrice(Object.assign({ n: 1 }, it))} ₽`, () => dealGive(src, i)]); }
  if (WEAPONS[it.id]) m.push(['Осмотреть', () => inspect(it)]);
  if (!raid && isWorn(it)) m.push([`Починить за ${fixCost(it)} ₽`, () => fixItems([it])]);
  if (T === 'med' && raid && !slot) m.push(['Использовать', () => { closePanel(); startHeal(it.id, inv); }]);
  if (!slot && slotOf(it) === 'weapon') m.push(['Взять как основное', () => equipAt(inv, i, 'weapon')], ['Повесить на ремень', () => equipAt(inv, i, 'sling')]);
  else if (!slot && EQUIP.includes(slotOf(it))) m.push(['Надеть', () => equipAt(inv, i)]);
  if (slot && LONG_SLOTS.includes(src.slice(5))) m.push([src === 'slot:weapon' ? 'Перевесить на ремень' : 'Сделать основным', swapSling]);
  if (!slot && ITEMS[it.id].size[0] !== ITEMS[it.id].size[1]) m.push(['Повернуть [R]', () => turnItem(src, i)]);
  if (!slot && it.n > 1) m.push(['Взять часть…', () => partMenu(src, it, ptr.x, ptr.y)]);
  if (slot) m.push(['Снять', () => moveItem(src, 0, home)]);
  if (WEAPONS[it.id] && it.mag) m.push([`Разрядить (${it.mag})`, () => unload(src, i)]);
  if (src === 'cont') m.push(['Взять', () => takeItem(S.ui.cont, i)]);
  if (raid && src !== 'cont') m.push(['Выкинуть', () => moveItem(src, i, 'ground')]);
  if (!raid) m.push(['Выкинуть', () => { if (!confirm(`Выкинуть «${ITEMS[it.id].name}»${it.n > 1 ? ' x' + it.n : ''}? Вещь пропадёт.`)) return; if (slot) { SAVE[src.slice(5)] = null; syncHand(); } else inv.splice(i, 1); log('Выброшено: ' + ITEMS[it.id].name); }]);
  return m;
}
function closeMenu() { $('cmenu').classList.add('hidden'); }
$('panel').addEventListener('contextmenu', e => {
  const c = e.target.closest('[data-src]'); if (!c) return;
  e.preventDefault(); $('tip').classList.add('hidden');
  const [src, i] = c.dataset.src.split('|'), items = itemMenu(src, +i); if (!items.length) return;
  const el = $('cmenu'); el.innerHTML = items.map(([t], k) => `<button data-m="${k}">${t}</button>`).join('');
  el.onclick = ev => { const b = ev.target.closest('[data-m]'); if (!b) return; closeMenu(); items[+b.dataset.m][1](); if (S.kind === 'base') writeSave(); if (panel) refreshPanel(); };
  placeMenu(e.clientX, e.clientY);
});
addEventListener('mousedown', e => { if (!(e.target.closest && e.target.closest('#cmenu'))) closeMenu(); });
addEventListener('wheel', closeMenu);

// ---------- Осмотр оружия: крупно, характеристики, тюнинг по слотам ----------
const MODFX = { magx: 'Магазин', quiet: 'Шум', kick: 'Отдача', spread: 'Разброс', ads: 'Разброс в прицеле', move: 'Разброс на ходу', range: 'Дальность', look: 'Обзор в прицеле', scope: 'Приближение', cone: 'Луч фонаря', aim: 'Время прицеливания', rel: 'Время перезарядки', vis: 'Заметность для врагов' };
const FX_UP = { magx: 1, range: 1, look: 1, scope: 1, cone: 1 }; // здесь больше — лучше, у остальных лучше меньше
const pct = v => (v > 1 ? '+' : '−') + Math.round(Math.abs(v - 1) * 100) + '%';
const fxTag = (k, v, t = k === 'scope' ? '×' + v : pct(v)) => `<span class="${v > 1 === !!FX_UP[k] ? 'ok' : 'bad'}">${MODFX[k]} ${t}</span>`; // плюс — зелёный, минус — красный
// что модуль даёт стволу w (null — вообще): список строк, сначала плюсы
function modFx(w, id) {
  const I = ITEMS[id], good = k => I[k] > 1 === !!FX_UP[k];
  return Object.keys(MODFX).filter(k => I[k] != null).sort((a, b) => good(b) - good(a))
    .map(k => fxTag(k, I[k], k === 'magx' && w ? `${WEAPONS[w.id].mag} → ${Math.round(WEAPONS[w.id].mag * I.magx)}` : undefined));
}
// откуда можно взять модули: рюкзак, на базе — схрон, при обыске — контейнер
function modSources() { return [['bag', 'рюкзак'], ...(S.kind === 'base' ? [['stash', 'схрон']] : []), ...(S.ui && S.ui.cont ? [['cont', S.ui.cont.name]] : [])]; }
function inspect(w) {
  if (!S.ui) S.ui = { kind: 'inv', tab: 'gear' };
  const back = S.ui.insp ? S.ui.insp.back : panel;
  S.ui.insp = { w, back }; panel = inspHTML; $('tip').classList.add('hidden');
}
function inspBack() { const b = S.ui && S.ui.insp && S.ui.insp.back; if (S.ui) S.ui.insp = null; if (b) panel = b; else closePanel(); }
function inspHTML() {
  const w = S.ui.insp.w, I = ITEMS[w.id], W = WEAPONS[w.id], m = w.mods || {};
  const tot = Object.keys(MODFX).map(k => [k, modStat(w, k)]).filter(([, v]) => Math.abs(v - 1) > 0.004).map(([k, v]) => fxTag(k, v)), sec = v => v.toFixed(2).replace('.', ',');
  let h = `<h2>Осмотр: <span${kzCls(w)}>${nameOf(w)}</span> <small>${CLASS_N[W.cls] || TYPE_N.weapon}</small></h2>
    <div class="insp"><img src="${iconOf(w)}" draggable="false"${isHD(w.id) ? ' class="hd"' : ''}></div>
    <p class="dim">${I.desc}</p>
    <ul class="istat"><li>Урон ${W.dmg}${W.pellets > 1 ? '×' + W.pellets : ''} · ${W.auto ? 'автоматический' : 'одиночный'} огонь</li><li>Магазин ${w.mag ?? 0}/${magOf(w)} · ${ITEMS[ammoOf(w)].name}</li><li>Перезарядка ${sec(reloadT(w))} с · прицеливание ${sec(aimT(w))} с</li>${W.quiet ? '<li>Встроенный глушитель: выстрел слышно гораздо ближе</li>' : ''}
    <li>Вес ${kgOf(Object.assign({ n: 1 }, w)).toFixed(1)} кг · цена ${worth(w)} ₽</li>${tot.length ? `<li>Тюнинг: ${tot.join(', ')}</li>` : ''}</ul><div class="islots">`;
  if (!W.slots.length) h += '<p class="dim">Модули на этот ствол не ставятся</p>';
  for (const sl of W.slots) {
    const cur = m[sl], opts = [];
    for (const [loc, ln] of modSources()) (invOf(loc) || []).forEach((it, i) => { if (ITEMS[it.id].type === 'mod' && ITEMS[it.id].slot === sl && modFits(w.id, it.id)) opts.push([loc, i, it, ln]); });
    h += `<div class="islot"><h3>${SLOT_N[sl]}</h3><div class="icur">`
      + (cur ? `<img src="${ICON[cur]}" draggable="false"><span><b>${ITEMS[cur].name}</b><br><small class="dim">${modFx(w, cur).join(', ')}</small></span><button data-a="iun:${sl}">Снять</button>`
        : '<span class="dim">пусто</span>') + '</div>'
      + (opts.length ? `<div class="iopt">${opts.map(([loc, i, it, ln]) => `<div class="cell" data-a="imod:${loc}|${i}" data-t="${esc(tipHTML(it))}"><img src="${ICON[it.id]}" draggable="false"><span class="nm">${ITEMS[it.id].name}</span><small class="dim">${modFx(w, it.id).join(', ')}<br>из: ${ln}</small><b class="ok">${cur ? 'Заменить' : 'Поставить'}</b></div>`).join('')}</div>`
        : `<p class="dim">${cur ? 'Других подходящих модулей нет' : 'Нет подходящих модулей'} в: ${modSources().map(x => x[1]).join(', ')}</p>`) + '</div>';
  }
  return h + '</div><div class="row"><button data-a="iback">Назад [Esc]</button><button data-a="close">Закрыть</button></div>';
}

// ---------- Окна ----------
function openLoot(c) {
  S.ui = { kind: 'loot', cont: c };
  showPanel(() => `<div class="ph"><h2>${c.name}</h2>${xBtn('Esc')}</div><div class="cols three"><div data-drop="bag">${dollHTML()}</div><div data-drop="bag">${bagHTML('put:')}</div>
    <div class="other" data-drop="cont"><h3 class="hd2">${c.name} <small>${c.items.length ? c.items.length + ' шт.' : ''}</small></h3><div class="sc" data-sc="cont">${grid(c.items, 'take:', 'cont', NO_CAP)}</div>
      <button data-a="takeall" ${c.items.length ? '' : 'disabled'}>Взять всё [E]</button></div></div>
    <p class="dim">Клик — переложить: из контейнера в рюкзак и обратно; снаряжение надевается само, если слот свободен. ПКМ — меню: использовать, надеть, разрядить, выкинуть. Ctrl+клик — одна штука из пачки. Тяни мышью (вещь на вещь — поменять местами), R — повернуть вещь под курсором.</p>`, 3);
}
function takeItem(c, i) {
  const it = c.items[i], s = freeSlot(it);
  if (s) { equipAt(c.items, i, s); SFX.pick(); return true; }
  const add = invAdd(SAVE.backpack, it.id, it.n, bagSlots(), ex(it));
  if (!add) { noRoom(it, 'bag'); return false; }
  it.n -= add; if (it.n <= 0) c.items.splice(i, 1);
  SFX.pick(); log(`+ ${ITEMS[it.id].name} x${add}`);
  return true;
}
// рюкзак с вкладками: снаряжение, задания, навыки. В рейде колонки те же, что в окне обыска (openLoot): размер окна и ячеек одинаковый
function openInv(tab) {
  S.ui = { kind: 'inv', tab: tab || 'gear' };
  showPanel(() => {
    const t = S.ui.tab, qr = Object.keys(QUESTS).some(g => qState(g).active && questReady(g));
    let h = `<div class="ph"><div class="itabs">${[['gear', 'Снаряжение', 'Tab'], ['quest', 'Задания', 'J', qr], ['skills', 'Навыки', 'K', perkMark()]].map(([k, n, key, mark]) => `<button data-a="itab:${k}" class="${t === k ? 'on' : ''}">${n}${mark ? '<i>!</i>' : ''} <kbd>${key}</kbd></button>`).join('')}</div>${xBtn('Tab')}</div>`;
    if (t === 'quest') h += questsHTML();
    else if (t === 'skills') h += skillsHTML();
    else if (S.kind === 'base') h += stashHTML(); // дома рядом с рюкзаком сразу открыт схрон
    else h += `<div class="cols${TOUCH ? '' : ' three'}"><div>${dollHTML()}</div><div>${bagHTML('use:')}</div>
    ${TOUCH ? '' : '<div class="other"><h3 class="hd2">Земля</h3><div class="ground" data-drop="ground">Перетащи сюда, чтобы бросить на землю</div></div>'}</div>
    <p class="dim">Клик: медицина — лечиться, снаряжение — надеть. Shift+клик — бросить на землю. Ctrl+клик — одна штука из пачки. Тяни мышью (вещь на вещь — поменять местами), R — повернуть вещь под курсором, ПКМ — меню.</p>`;
    return h;
  }, S.ui.tab === 'gear' ? 3 : true);
}
// сводка заданий: только смотреть, брать и сдавать — у Деда и по рации на базе
function questsHTML() {
  const loc = S.kind === 'raid' ? S.loc : null;
  let h = Object.keys(QUESTS).filter(giverOpen).map(g => {
    const q = curQuest(g), st = qState(g);
    if (loc && !(q && st.active && questHere(q, loc))) return '';
    if (!q) return `<h3>${GIVER[g].n}</h3><p class="${waitsFor(g) ? 'dim' : 'ok'}">${waitsFor(g) || 'Все задания выполнены.'}</p>`;
    const s = !st.active ? `<p class="dim">Не взято: поговори с ${GIVER[g].by} на базе.</p>` : questReady(g) ? `<p class="ok">Выполнено: сдай ${GIVER[g].to} на базе.</p>` : '';
    return `<h3>${GIVER[g].n}</h3>${questCard(g, { foot: s })}`;
  }).join('');
  if (loc && !h) h = '<p class="dim">Для этой локации заданий нет.</p>';
  const D = daily().list.filter(d => !loc || !d.loc || d.loc === loc);
  if (D.length) h += '<h3>Ежедневные <small>награда у Барахольщика</small></h3>' + dailyCards(D);
  return h;
}
// снаряжение, рюкзак и сетка схрона: окно схрона и инвентарь на базе
function stashHTML() {
  return `<div class="cols three"><div data-drop="bag">${dollHTML()}</div><div data-drop="bag">${bagHTML('tostash:')}<button data-a="allstash" ${SAVE.backpack.length ? '' : 'disabled'}>Всё в схрон</button></div>
    <div class="other" data-drop="stash"><h3 class="hd2">Схрон <small>${usedCells(SAVE.stash)}/${stashSlots()}${catName('stash')}</small>${sortBtn('stash')}</h3>${stashGrid('tobag:')}</div></div>
    <p class="dim">Клик — переложить между схроном и рюкзаком. Снаряжение из схрона надевается в пустой слот, Shift+клик — заменить. Ctrl+клик — одна штука из пачки. Тяни мышью (вещь на вещь — поменять местами), R — повернуть вещь под курсором, ПКМ — меню.</p>`;
}
// ---------- Ремонт брони и шлемов за деньги: на верстаке или через ПКМ по вещи на базе ----------
const isWorn = it => !!it && !!WORN[slotOf(it)] && it.dur != null && it.dur < ITEMS[it.id].dur;
const fixCost = it => Math.max(1, Math.ceil(buyPrice(it.id) * FIX_RATE * (1 - it.dur / ITEMS[it.id].dur)));
// всё изношенное на базе: [вещь, где лежит, ключ для кнопки]
function wornList() {
  const L = Object.keys(WORN).map(s => [SAVE[s], 'надето', s]);
  for (const [loc, n] of [['bag', 'в рюкзаке'], ['stash', 'в схроне']]) invOf(loc).forEach((it, i) => L.push([it, n, `${loc}-${i}`]));
  return L.filter(e => isWorn(e[0]));
}
function fixItems(list) {
  list = list.filter(isWorn); if (S.kind !== 'base' || !list.length) return;
  if (!SAVE.modules.workbench) { log('Для ремонта нужен верстак', 'red'); return; }
  const cost = list.reduce((s, it) => s + fixCost(it), 0);
  if ((SAVE.money || 0) < cost) { log(`Не хватает денег: ремонт стоит ${cost} ₽`, 'red'); return; }
  SAVE.money -= cost; for (const it of list) it.dur = ITEMS[it.id].dur;
  writeSave(); SFX.reload(); log(`Починено: ${list.length > 1 ? 'вещей — ' + list.length : ITEMS[list[0].id].name}, −${cost} ₽`, 'acc');
}
function canBuild(id) {
  const M = MODULES[id], l = SAVE.modules[id]; if (l >= M.max) return false;
  return Object.entries(M.req[l]).every(([k, v]) => SAVE.modules[k] >= v) && Object.entries(M.cost[l]).every(([k, v]) => homeCount(k) >= v);
}
// доска розыска: фоторобот босса, награда по опасности локации; SAVE.wanted[loc]: 1 — убит, 2 — награда получена
const bounty = loc => LOCATIONS[loc].danger * 2500 + BOSSES[loc].hp * 10;
const bountyMark = () => Object.keys(BOSSES).some(k => (SAVE.wanted || {})[k] === 1); // есть награда, которую ещё не забрали
const _foto = {}, foto = loc => _foto[loc] || (_foto[loc] = (SPR.bosses[loc] || SPR.boss).front[0].toDataURL());
function openWanted() {
  S.ui = { kind: 'wanted' }; const W = SAVE.wanted || {};
  showPanel(() => `<h2>Разыскиваются <small>награда — за подтверждённую ликвидацию</small></h2><div class="wanted">` + Object.keys(BOSSES).map(k => {
    const B = BOSSES[k], L = LOCATIONS[k], st = W[k] || 0;
    return `<div class="wcard ${st ? 'dead' : ''}"><div class="foto"><img src="${foto(k)}">${st ? '<i>ЛИКВИДИРОВАН</i>' : ''}</div><b>${B.name}</b><small>${L.name}${locOpen(k) ? '' : ' (закрыта)'} · ${'★'.repeat(L.danger)}</small><p>${B.desc}</p>
      <p class="pay">${bounty(k)} ₽</p>${st === 1 ? `<button data-a="bounty:${k}">Получить награду</button>` : st === 2 ? '<p class="dim">Награда получена</p>' : ''}</div>`;
  }).join('') + `</div><div class="row"><button data-a="close">Закрыть [E]</button></div>`);
}
function perkHTML() {
  const L = charLvl(), a = expFor(L), b = expFor(L + 1), pts = perkPts();
  return `<h3>Персонаж: ур. ${L} <small>опыт ${SAVE.exp}/${b} · свободных очков: <b class="${pts ? 'ok' : ''}">${pts}</b></small></h3><div class="bar"><i style="width:${(SAVE.exp - a) / (b - a) * 100}%"></i></div>
    <div class="perks">${PERK_TREE.map(br => `<div class="branch"><b>${br.name}</b>${br.perks.map(P => {
      const has = perk(P.id), can = !has && pts > 0 && (!P.prev || perk(P.prev));
      return `<div class="perk ${has ? 'has' : can ? 'can' : 'lock'}" ${can ? `data-a="perk:${P.id}"` : ''} data-t="${esc(`<b>${P.name}</b><p>${P.desc}</p>` + (has ? '<p class="ok">Взят</p>' : P.prev && !perk(P.prev) ? `<p class="bad">Сначала «${PERKS[P.prev].name}»</p>` : !pts ? '<p class="bad">Нет очков: опыт даётся за убийства, обыск, эвакуации и задания</p>' : '<p>Клик — взять</p>'))}"><span>${P.name}</span><small>${P.desc}</small></div>`;
    }).join('')}</div>`).join('')}</div>`;
}
function openSkills() { S.ui = { kind: 'skills' }; showPanel(() => `<h2>Журнал</h2>` + skillsHTML() + `<div class="row"><button data-a="close">Закрыть [E]</button></div>`); }
function skillsHTML() {
  return perkHTML() + '<h3>Навыки <small>растут от действий, а ещё +1 уровень за очко</small></h3>' + Object.entries(SKILLS).map(([k, s]) => {
    const L = lvl(k), x = SAVE.skills[k], a = SKILL_EXP[k] * L * L, b = SKILL_EXP[k] * (L + 1) * (L + 1);
    return `<div class="skill"><b>${s.name}</b> ур. ${L} <small class="dim">${s.desc}</small>${L < 10 && perkPts() > 0 ? `<button data-a="skillup:${k}">+1 ур. за очко</button>` : ''}<div class="bar"><i style="width:${L >= 10 ? 100 : (x - a) / (b - a) * 100}%"></i></div></div>`;
  }).join('') + `<p class="dim">Рейдов: ${SAVE.raids} · Эвакуаций: ${SAVE.extracts} · Убито: ${SAVE.kills}</p>`;
}
function openTrader(tab) {
  S.ui = { kind: 'trader', tab: tab || (S.ui && S.ui.tab) || 'shop' };
  showPanel(() => {
    const t = S.ui.tab, tabs = [['shop', 'Торговля'], ['quest', 'Задания', questMark('trader')], ['daily', 'Ежедневные', daily().list.some(d => !d.got && d.prog >= d.n)]];
    const line = TRADER_LINES[SAVE.raids % TRADER_LINES.length], head = `<div class="ph"><div class="itabs">${tabs.map(([k, n, mark]) => `<button data-a="ttab:${k}" class="${t === k ? 'on' : ''}">${n}${mark ? '<i>!</i>' : ''}</button>`).join('')}</div><span class="money"><b>${SAVE.money || 0} ₽</b></span>${xBtn('E')}</div>`;
    const h = head + radioCall('trader', line, { mini: t !== 'quest' });
    if (t === 'daily') return h + `<p class="dim">Обновляются каждый день. Сегодня: ${daily().day}</p>` + dailyCards(daily().list, (d, k) => !d.got && d.prog >= d.n ? `<button data-a="dclaim:${k}">Забрать</button>` : '');
    if (t === 'quest') return head + questHTML('trader', line);
    return head + tradeHTML();
  }, S.ui.tab === 'shop' ? 3 : true);
}
const DED_LINES = ['Садись, чай остывает. Рассказывай, где был.', 'Карту видишь? Красным — где бандиты. Не лезь туда без брони.', 'Я в твои годы по три рейда за ночь делал. Врал, конечно.', 'Ствол почисти. И голову не подставляй.'];
const TRADER_LINES = ['Приём. Барахольщик на связи. Что берём, что сдаём?', 'Деньги вперёд, товар в схрон. Всё по-честному.', 'Есть глушитель, почти новый. Почти.', 'Слышал, на промзоне опять стреляют. Мне же лучше.'];
function openDed() {
  S.ui = { kind: 'ded' };
  showPanel(() => `<h2>Дед</h2>${questHTML('ded', DED_LINES[SAVE.raids % DED_LINES.length])}<div class="row"><button data-a="close">Закрыть [E]</button></div>`);
}
function openKira() {
  S.ui = { kind: 'kira' };
  showPanel(() => `<h2>Кира</h2>${questHTML('kira', KIRA_LINES[SAVE.raids % KIRA_LINES.length])}<div class="row"><button data-a="close">Закрыть [E]</button></div>`);
}
function dangerHTML(d) { return `<span class="danger" title="Опасность">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= d ? 'on' : ''}"></i>`).join('')}</span> <small class="dim">Опасность: ${DANGER[d].name}</small>`; }
function storyHTML(k) {
  const s = STORY[k], L = LOCATIONS[s.loc], done = storyDone(k);
  if (done) return `<div class="loc sel story"><b>${s.name}</b><p class="ok">Пройдено.</p><p>${QUESTS.ded.find(q => q.id === s.id).done}</p></div>`;
  if (!storyOpen(k)) return `<div class="loc sel story"><b>Сюжет: ???</b><p class="bad">Закрыто.</p><p class="dim">${storyWhy(k)}</p></div>`;
  return `<div class="loc sel story"><b>Сюжет: ${s.name}</b> · ${L.name}${dangerHTML(L.danger)}${radioCall(parseRadio(s.intro).who, parseRadio(s.intro).text)}<p class="dim">Цель: найти «${ITEMS[s.item].name}» (синяя стрелка), эвакуироваться и отдать Деду.</p></div>`;
}
// место из QUEST_PLACES открыто, пока взято его задание
const placeOpen = k => Object.keys(QUESTS).some(g => { const q = curQuest(g); return q && qState(g).active && q.goal.loc === k && !questReady(g); });
// «Собраться в рейд»: из схрона — защита и рюкзак в пустые слоты, потом расходники в рюкзак до нормы KIT.
// Что уже лежит в рюкзаке, засчитывается, поэтому второе нажатие лишнего не берёт
const KIT = { bandage: 5, medkit: 2, ammo: 2 }; // ammo — полных пачек на каждый калибр надетого оружия
// лучшее для слота: защита с учётом износа (разбитое не берём), рюкзак — по вместимости
const wearRate = it => { const I = ITEMS[it.id]; return I.type === 'pack' ? I.slots : I.prot * (it.dur == null ? 1 : it.dur / I.dur); };
function packKit() {
  let got = 0, wear = 0; const none = [], tight = []; // чего нет в схроне и что не влезло
  for (const s of ['pack', 'armor', 'helmet']) { // рюкзак первым: в него влезет остальное
    if (SAVE[s]) continue;
    const it = SAVE.stash.filter(o => slotOf(o) === s && wearRate(o) > 0).sort((a, b) => wearRate(b) - wearRate(a))[0];
    if (it) { equipAt(SAVE.stash, SAVE.stash.indexOf(it)); if (SAVE[s]) wear++; }
  }
  // добрать до n штук; ids — взаимозаменяемые, первые в приоритете. Возвращает [нет в схроне, не влезло]
  const take = (ids, n) => {
    let big = 0, need = n - ids.reduce((a, id) => a + invCount(SAVE.backpack, id), 0);
    for (const id of ids) {
      const k = Math.min(need, invCount(SAVE.stash, id)); if (k <= 0) continue;
      const m = invAdd(SAVE.backpack, id, k, bagSlots()); invTake(SAVE.stash, id, m); need -= m;
      got += m; big += k - m; need -= k - m;
    }
    return [Math.max(0, need), big];
  };
  const cals = {}; for (const s of GUN_SLOTS) { const w = SAVE[s]; if (w && !cals[WEAPONS[w.id].ammo]) cals[WEAPONS[w.id].ammo] = [...new Set([ammoOf(w), ...ammoTypes(w)])]; } // сперва тот тип, что заряжен
  const miss = (id, [a, b]) => { if (a) none.push(`${ITEMS[id].name} ×${a}`); if (b) tight.push(`${ITEMS[id].name} ×${b}`); };
  miss('bandage', take(['bandage'], KIT.bandage)); miss('medkit', take(['medkit'], KIT.medkit));
  for (let p = 1; p <= KIT.ammo; p++) for (const c in cals) { const k = take(cals[c], p * ITEMS[c].stack); if (p === KIT.ammo) miss(c, k); } // по одной пачке каждому стволу, потом по второй
  const any = wear || got; // что взято, видно в рюкзаке и на персонаже; словами — только чего не хватило
  S.ui.kit = (any ? '<p class="ok">Собрано</p>' : !none.length && !tight.length ? '<p class="ok">Всё уже собрано</p>' : '')
    + (tight.length ? `<p class="bad">Не влезло в рюкзак: ${tight.join(', ')}</p>` : '') + (none.length ? `<p class="bad">Нет в схроне: ${none.join(', ')}</p>` : '');
  if (any) SFX.pick();
  writeSave();
}
function openRaid() {
  S.ui = { kind: 'raid', loc: S.ui && S.ui.loc || LOC_FIRST };
  showPanel(() => {
    const w = SAVE.weapon || SAVE.sling || SAVE.pistol, ammo = GUN_SLOTS.map(s => SAVE[s]).filter(Boolean).reduce((a, x) => a + ammoTypes(x).reduce((b, k) => b + invCount(SAVE.backpack, k), 0), 0);
    const Ls = placeOf(S.ui.loc), B = BOSSES[S.ui.loc], shut = S.ui.story == null && !S.ui.final && !locOpen(S.ui.loc);
    return `<div class="ph"><h2>Выход в рейд</h2>${xBtn('E')}</div><div class="cols trade prep"><div><h3>Карта района <small>клик по метке — выбрать, «!» — есть задания</small></h3>
      <div class="rmap"><img src="${REGION_MAP}">
        <span class="mk base" style="left:${38 / 1.92}%;top:${78 / 1.08}%"><i></i><b>База</b></span>
        ${[...Object.entries(LOCATIONS), ...Object.entries(QUEST_PLACES).filter(([k]) => placeOpen(k))].map(([k, L]) => `<span class="mk d${L.danger} ${locOpen(k) ? '' : 'shut'} ${S.ui.story == null && !S.ui.final && S.ui.loc === k ? 'sel' : ''}" data-a="loc:${k}" style="left:${L.map.x / 1.92}%;top:${L.map.y / 1.08}%"><i>${locTasks(k).length ? '<u>!</u>' : ''}</i><b>${L.name}</b></span>`).join('')}
        ${finalMark()}${STORY.map((s, k) => `<span class="mk story ${storyOpen(k) ? '' : 'lock'} ${storyDone(k) ? 'done' : ''} ${S.ui.story === k ? 'sel' : ''}" data-a="story:${k}" style="left:${s.map.x / 1.92}%;top:${s.map.y / 1.08}%"><i>${storyWaits(k) ? '<u>!</u>' : ''}</i><b>${storyOpen(k) || storyDone(k) ? s.name : '???'}</b></span>`).join('')}
      </div>
      ${S.ui.final ? ({ siege: siegeHTML, final: finalHTML, train: trainHTML, captive: captiveHTML, sniper: sniperHTML, grom: gromHTML })[S.ui.final]() : S.ui.story != null ? storyHTML(S.ui.story) + (storyOpen(S.ui.story) ? locQuestsHTML(STORY[S.ui.story].loc) : '') : shut ? `<div class="loc sel"><b>${Ls.name}</b>${dangerHTML(Ls.danger)}<p>${Ls.desc}</p><p><b class="bad">Пока закрыто.</b> ${locWhy(S.ui.loc)}</p></div>` : `<div class="loc sel"><b>${Ls.name}</b>${dangerHTML(Ls.danger)}<p>${Ls.desc}</p><p class="dim">Бандитов: около ${Ls.enemies}${B ? ` · босс: <b>${B.name}</b> (${ITEMS[B.w].name}) — ${B.desc}` : ''}</p></div>` + locQuestsHTML(S.ui.loc)}`
      + questForgot(S.ui.story != null ? STORY[S.ui.story].loc : S.ui.loc) + (!w ? '<p class="bad">Нет оружия в руках.</p>' : !ammo ? '<p class="bad">В рюкзаке нет патронов к оружию.</p>' : '')
      + (SAVE.hp < maxHP() ? `<p class="bad">Здоровье: ${Math.ceil(SAVE.hp)}/${maxHP()}</p>` : '') + mealHTML()
      + `<p class="dim">${S.ui.final ? 'Если не выйдет, снаряжение вернётся таким, каким было.' + (S.ui.final === 'final' ? ' 20 минут до рассвета.' : '') : 'Снаряжение и рюкзак теряются при смерти. 12 минут на рейд.'}</p>
      <div class="row">${S.ui.kit ? `<div class="kit">${S.ui.kit}</div>` : ''}<button data-a="kit" class="alt">Собраться в рейд</button><button data-a="raid" ${shut || S.ui.story != null && !storyOpen(S.ui.story) ? 'disabled' : ''}>В рейд</button></div>`
      + `</div><div class="mine" data-drop="bag">${dollHTML(true)}${bagHTML('tostash:')}</div>
      <div class="other" data-drop="stash"><h3 class="hd2">Схрон <small>${usedCells(SAVE.stash)}/${stashSlots()}${catName('stash')}</small>${sortBtn('stash')}</h3>${stashGrid('tobag:')}</div></div>
      <p class="dim">Клик — переложить между схроном и рюкзаком, снаряжение надевается в пустой слот. Ctrl+клик — одна штука из пачки. Тяни мышью (вещь на вещь — поменять местами), R — повернуть вещь под курсором, ПКМ — меню.</p>`;
  }, 3);
}

// ---------- Задания: события и сводки (список и логика — в quests.js) ----------
// события рейда → прогресс заданий
function daily() {
  const day = new Date().toISOString().slice(0, 10);
  if (!SAVE.daily || SAVE.daily.day !== day || SAVE.daily.list.some(d => d.loc && !locOpen(d.loc))) { // только на открытых локациях
    const r = R(+day.replace(/-/g, '')), locs = Object.keys(LOCATIONS).filter(locOpen);
    SAVE.daily = { day, list: DAILY.slice().sort(() => r() - .5).slice(0, 3).map(d => {
      const n = d.n[0] + (r() * (d.n[1] - d.n[0] + 1) | 0), loc = d.loc ? locs[r() * locs.length | 0] : null;
      return { type: d.type, n, loc, prog: 0, got: false, text: d.text(n).replace('%L', loc ? LOCATIONS[loc].name : ''), pay: d.pay * n + (loc ? LOCATIONS[loc].danger * 200 : 0) };
    }) };
  }
  return SAVE.daily;
}
function dailyEvent(type, info) {
  for (const d of daily().list) if (!d.got && d.type === type && (!d.loc || d.loc === info.loc) && d.prog < d.n) { d.prog++; if (d.prog === d.n) log(`Ежедневное выполнено: ${d.text}. Награда у Барахольщика`, 'acc'); }
}
function questEvent(type, info = {}) {
  dailyEvent(type, info);
  for (const g in QUESTS) {
    const q = curQuest(g), st = qState(g); if (!q || !st.active || q.goal.type !== type) continue;
    if (q.goal.loc && q.goal.loc !== info.loc) continue;
    if (st.prog >= goalN(q)) continue;
    st.prog++; log(`Задание «${q.name}»: ${goalShort(q, st)}`, 'acc'); if (questReady(g)) log(`Выполнено: за наградой к ${GIVER[g].to}`, 'acc');
  }
}
// в рейде (loc) видны только задания на подбор и задания этой локации; без loc — все
const questHere = (q, loc) => !loc || q.goal.type === 'fetch' || (q.goal.type === 'story' && S.story === q.goal.k) || q.goal.loc === loc;
const dailyOpen = d => !d.got && d.prog < d.n;
function questLines(loc) {
  const L = Object.keys(QUESTS).map(g => { const q = curQuest(g), st = qState(g); return q && st.active && questHere(q, loc) ? questLine(g) : ''; });
  if (loc) L.push(...daily().list.filter(d => d.loc === loc && dailyOpen(d)).map(d => `• ${dailyShort(d)}: ${d.prog}/${d.n}`));
  return L.filter(Boolean).join('\n');
}
const dailyShort = d => d.text.replace(/ на локации «.*»| с локации «.*»/, '');
// невыполненные задания, привязанные к локации: взятые, ещё не взятые и ежедневные
function locTasks(loc) {
  const T = [];
  for (const g in QUESTS) {
    const q = curQuest(g), st = qState(g);
    if (q && q.goal.loc === loc && !questReady(g)) T.push({ name: q.name, goal: goalText(q, st.active ? st : null).replace(` (${placeOf(loc).name})`, ''), who: g, off: !st.active, tasks: questTasks(q, st.active ? st : null), reward: q.reward });
  }
  for (const d of daily().list) if (d.loc === loc && dailyOpen(d)) T.push({ name: 'Ежедневное', goal: `${dailyShort(d)}: ${d.prog}/${d.n}`, tasks: [[dailyShort(d), d.prog, d.n]], reward: { money: d.pay } });
  return T;
}
function locQuestsHTML(loc) {
  const T = locTasks(loc), F = Object.keys(QUESTS).filter(g => curQuest(g) && qState(g).active && curQuest(g).goal.type === 'fetch' && !questReady(g));
  const item = (name, tasks, reward, note = '') => `<div class="lqi"><p><b>${name}</b>${note ? ` <small>${note}</small>` : ''}</p><ul>${tasks.map(t => taskRow(...t)).join('')}</ul><div class="lqr">${rewardHTML(reward)}</div></div>`;
  return `<div class="lq"><h3>Задания на локации</h3>${T.map(t => item(t.name, t.tasks, t.reward, t.off ? `не взято, поговори с ${GIVER[t.who].by}` : t.who ? GIVER[t.who].n : '')).join('') || '<p class="dim">Заданий здесь нет.</p>'}
    ${F.length ? `<h3>На подбор <small>на любой локации</small></h3>${F.map(g => item(curQuest(g).name, questTasks(curQuest(g), qState(g)), curQuest(g).reward, GIVER[g].n)).join('')}` : ''}</div>`;
}

function act(a, ev) {
  const [k, v] = a.split(':'), i = +v;
  SFX.init();
  switch (k) {
    case 'close': closePanel(); return;
    case 'pay': payExit(); return;
    case 'take': if (S.ui && S.ui.cont) takeItem(S.ui.cont, i); break;
    case 'put': if (ev && ev.shiftKey && S.kind !== 'base') moveItem('bag', i, 'ground'); else moveItem('bag', i, 'cont'); break;
    case 'takeall': { const c = S.ui && S.ui.cont; if (c) { S.ui.took = true; const wear = it => freeSlot(it) ? worth(it) : 0; /* сначала то, что наденется, лучшее первым */ for (const it of [...c.items].reverse().sort((a, b) => wear(b) - wear(a))) takeItem(c, c.items.indexOf(it)); } break; }
    case 'use': {
      const it = SAVE.backpack[i]; if (!it) break;
      if (ev && ev.shiftKey) { if (S.kind === 'base') moveItem('bag', i, 'stash'); else moveItem('bag', i, 'ground'); break; }
      if (ITEMS[it.id].type === 'med') { closePanel(); startHeal(it.id); return; }
      if (EQUIP.includes(ITEMS[it.id].type)) equipAt(SAVE.backpack, i);
      break;
    }
    case 'buy': dealTake(i); break;
    case 'sell': dealGive('stash', i); break;
    case 'sellbag': dealGive('bag', i); break;
    case 'dgo': case 'dclear': case 'dside': case 'dpick': dealAct(k, v, ev ? ev.clientX : ptr.x, ev ? ev.clientY : ptr.y); break;
    case 'cat': { const [loc, c] = v.split('-'); FILT[loc] = c; const e = $('panel').querySelector(`[data-sc=${loc}]`); if (e) e.scrollTop = 0; break; }
    case 'ttab': openTrader(v); return;
    case 'itab': openInv(v); return;
    case 'perk': { const P = PERKS[v]; if (P && !perk(v) && perkPts() > 0 && (!P.prev || perk(P.prev))) { SAVE.perks[v] = 1; writeSave(); SFX.pick(); log(`Перк «${P.name}» взят`, 'acc'); } break; }
    case 'skillup': if (boostSkill(v)) { writeSave(); SFX.pick(); log(`Навык «${SKILLS[v].name}» повышен до ${lvl(v)}`, 'acc'); } break;
    case 'qtake': questTake(v); closePanel(); return; // взял — окно закрылось, статус виден в журнале и на HUD
    case 'qmap': { const loc = curQuest(v).goal.loc; closePanel(); S.ui = { loc }; openRaid(); return; }
    case 'qdone': questDone(v); return;
    case 'rwok': rewardOk(); return;
    case 'gostory': closePanel(); openRaid(); S.ui.story = curQuest('ded').goal.k; break;
    case 'bounty': { const W = SAVE.wanted || {}; if (W[v] === 1) { W[v] = 2; SAVE.money = (SAVE.money || 0) + bounty(v); writeSave(); SFX.pick(); log(`Награда за ${BOSSES[v].name}: ${bounty(v)} ₽`, 'acc'); } break; }
    case 'dclaim': { const d = daily().list[i]; if (d && !d.got && d.prog >= d.n) { d.got = true; SAVE.money = (SAVE.money || 0) + d.pay; writeSave(); showReward({ name: d.text, who: 'trader', text: ['Быстро. Люблю, когда быстро.', 'Приятно иметь дело. Приходи завтра.', 'Деньги твои, вопросов нет.'][i % 3], reward: { money: d.pay } }); } return; }
    case 'build': {
      if (!canBuild(v)) break;
      for (const [id, n] of Object.entries(MODULES[v].cost[SAVE.modules[v]])) homeTake(id, n);
      SAVE.modules[v]++; S.player.max = maxHP(); writeSave(); SFX.pick();
      log(`${MODULES[v].name}: уровень ${SAVE.modules[v]}`, 'acc');
      rebuildBase(); questComic(() => { hideScreen(); if (v === 'generator') log('Свет есть! База ожила.', 'radio'); openModule(v, 'up'); }); return;
    }
    case 'study': {
      if (S.kind !== 'base' || !SAVE.modules[ITEMS[v].m] || SAVE.bp[v] || !homeCount(v)) break;
      homeTake(v, 1); SAVE.bp[v] = 1; writeSave(); SFX.pick(); log(`Рецепт изучен: ${ITEMS[ITEMS[v].out].name}`, 'acc'); break;
    }
    case 'craft': {
      const r = RECIPES[i], O = ITEMS[r.out[0]], want = Math.min(recMax(r), S.ui && S.ui.q || 1); if (!recOpen(r) || !want) break;
      let made = 0;
      for (; made < want; made++) {
        const extra = O.type === 'weapon' ? { mag: 0 } : O.dur ? { dur: O.dur } : null;
        if (!invAdd(SAVE.stash, r.out[0], r.out[1], stashSlots(), extra)) { log('Схрон полон', 'red'); break; }
        for (const [id, n] of Object.entries(r.in)) homeTake(id, n);
      }
      if (made) { achAdd('craft', made); writeSave(); SFX.pick(); log(`Создано: ${O.name} x${r.out[1] * made}`); S.ui.q = 1; }
      break;
    }
    case 'mtab': S.ui.tab = v; break;
    case 'ftab': openFolk(v); return;
    case 'fsel': case 'fgun': case 'fcook': case 'ftune': case 'fnick': case 'fswap': folkAct(k, v); break;
    case 'wtab': case 'wsel': case 'wgear': case 'wear': case 'wbuy': case 'wset': clothAct(k, v); break;
    case 'rec': S.ui.sel = i; S.ui.q = 1; break;
    case 'qty': S.ui.q = clamp((S.ui.q || 1) + i, 1, Math.max(1, recMax(RECIPES[S.ui.sel]))); break;
    case 'fix': { const L = wornList(); fixItems((v === 'all' ? L : L.filter(e => e[2] === v)).map(e => e[0])); break; }
    case 'tobag': {
      const it = SAVE.stash[i]; if (!it) break; const s = wearSlot(it);
      if (EQUIP.includes(s) && (!SAVE[s] || (ev && ev.shiftKey))) equipAt(SAVE.stash, i); else moveItem('stash', i, 'bag');
      writeSave(); break;
    }
    case 'sort': if (!sortInv(invOf(v), capOf(v))) log('Места на всё не хватает: лишнее внизу', 'red'); if (S.kind === 'base') writeSave(); break;
    case 'tostash': moveItem('bag', i, 'stash'); writeSave(); break;
    case 'unmod': detachMod(v); if (S.kind === 'base') writeSave(); break;
    case 'iun': detachMod(S.ui.insp.w, v); if (S.kind === 'base') writeSave(); break;
    case 'imod': { const [loc, k] = v.split('|'), inv = invOf(loc); if (inv && inv[+k]) attachMod(inv, +k, S.ui.insp.w); if (S.kind === 'base') writeSave(); break; }
    case 'iback': inspBack(); break;
    case 'unequip': if (trading()) { dealGive('slot:' + v, 0); break; } moveItem('slot:' + v, 0, S.kind === 'base' ? 'stash' : 'bag'); if (S.kind === 'base') writeSave(); break;
    case 'trader': openTrader(); return;
    case 'allstash': for (let j = SAVE.backpack.length - 1; j >= 0; j--) moveItem('bag', j, 'stash'); writeSave(); break;
    case 'module': openModule(v); return;
    case 'loc': S.ui.kit = ''; S.ui.loc = v; S.ui.story = null; S.ui.final = false; break;
    case 'story': S.ui.kit = ''; S.ui.story = i; S.ui.final = false; break;
    case 'qpack': questPack(v); break;
    case 'kit': packKit(); break;
    case 'gofinal': if (!S.ui || S.ui.kind !== 'raid') { closePanel(); openRaid(); } S.ui.story = null; S.ui.final = v; break;
    case 'albsel': S.ui.sel = v; SFX.click(); break;
    case 'albgo': if (v !== 'again') replayStart(v); else if (REPLAY) replayGo(); return;
    case 'finalgo': finalStart(finalCp); return;
    case 'siegego': siegeStart(); return;
    case 'traingo': trainStart(trainCp); return;
    case 'gromgo': gromStart(gromCp); return;
    case 'heightgo': heightStart(heightCp); return;
    case 'capgo': capGo(); return;
    case 'sngo': snStart(); return;
    case 'chasego': chaseGo(); return;
    case 'heligo': heliGo(); return; case 'firego': fireGo(); return;
    case 'raid': {
      if (S.ui.final) { ({ siege: siegeStart, final: finalStart, train: trainStart, captive: capStart, sniper: snStart, grom: gromStart })[S.ui.final](); return; }
      const sk = S.ui.story, st = sk != null && STORY[sk]; if (st ? !storyOpen(sk) : !locOpen(S.ui.loc)) break;
      const loc = st ? st.loc : S.ui.loc; SAVE.raids++; SAVE.hp = Math.max(Math.round(SAVE.hp), 1); writeSave();
      startScene('raid', st ? { loc, seed: st.seed, story: sk } : { loc, seed: Date.now() % 1e9 | 0 });
      return;
    }
    // экраны
    case 'new': showTitle('new'); return;
    case 'newslot': showTitle(loadSave(+v).prologue ? 'wipe' : 'diff', +v); return;
    case 'newok': showTitle('diff', +v); return;
    case 'newdiff': newGame(+a.split(':')[2], v); return;
    case 'setdiff': setDiff(v); drawDiff(); return;
    case 'title': showTitle(); return;
    case 'load': showTitle('load'); return;
    case 'cont': openSlot(+v); questComic(() => { hideScreen(); startScene('base'); }); return;
    case 'settings': showSettings(showTitle, 'Назад'); return;
    case 'credits': showScreen(MUSIC.creditsHTML()); return;
    case 'comic': if (!comicEarly()) showComic(comicI + 1); return;
    case 'qcomic': questComicClose(); return;
    case 'comicskip': if (!comicEarly()) showComic(comicSet.length); return;
    case 'ctrlok': closeControls(); return;
    case 'start': hideScreen(); tutBegin(true); return;
    case 'retry': SAVE = newSave(); startScene('prologue'); hideScreen(); tutBegin(false); return;
    case 'rrgo': closePanel(); rrStart(); break;
    case 'tobase': { ctrlNext = null; const home = () => { hideScreen(); startScene('base'); if (!SAVE.modules.generator) log('Дед: «Генераторная слева, через мастерскую. Канистра и провода у тебя в рюкзаке.»', 'radio'); }; if (REPLAY) home(); else questComic(home); return; }
  }
  refreshPanel();
}
addEventListener('click', e => { if (e.target.closest && e.target.closest('.rcall')) typeSkip(); }, true);
// Ctrl+клик — одна штука из пачки
function takeOne(e) {
  const c = (e.ctrlKey || e.metaKey) && e.target.closest('.ti[data-src]'), [src, i] = c ? c.dataset.src.split('|') : [], it = c && !['shop', 'give', 'take'].includes(src) && (invOf(src) || [])[+i];
  if (!it || it.n < 2) return false;
  movePart(src, it, 1, partTo(src)[0]); if (S.kind === 'base') writeSave(); refreshPanel(); return true;
}
$('panel').addEventListener('click', e => { if (dragged || takeOne(e)) return; const a = e.target.closest('[data-a]'); if (a && !a.disabled) act(a.dataset.a, e); });
$('screen').addEventListener('click', e => { if (bootHit(e)) { testStart(); return; } const a = e.target.closest('[data-a]'); if (a) act(a.dataset.a, e); });
// всплывающее описание предмета
const ptr = { x: 0, y: 0 };
addEventListener('mousemove', e => {
  ptr.x = e.clientX; ptr.y = e.clientY; if (panel) fitAmmo(e.target);
  const t = e.target.closest && e.target.closest('[data-t]'), tip = $('tip');
  if (!t || drag) { tip.classList.add('hidden'); return; }
  if (tip.dataset.src !== t.dataset.t) { tip.innerHTML = t.dataset.t; tip.dataset.src = t.dataset.t; }
  tip.classList.remove('hidden');
  const fit = fitEl && [...$('panel').querySelectorAll('.ti.fit')].map(c => c.closest('.tg').getBoundingClientRect().left / UI); // описание оружия не закрывает выделенные патроны
  tip.style.left = Math.max(8, Math.min(e.clientX / UI + 16, uiW() - tip.offsetWidth - 8, ...(fit || []).map(x => x - tip.offsetWidth - 8))) + 'px';
  tip.style.top = Math.min(e.clientY / UI + 16, uiH() - tip.offsetHeight - 8) + 'px';
});

// ---------- Вызов по рации ----------
// говорящая голова в экранчике рации: помехи, частота, текст печатается
const CALLERS = { mach: { name: 'МАШИНИСТ', f: '151.200' }, ded: { name: 'ДЕД', f: '146.500' }, kira: { name: 'КИРА', f: '146.725' }, shmel: { name: 'ШМЕЛЬ', f: '146.725' }, grom: { name: 'ГРОМ', f: '146.725' }, trader: { name: 'БАРАХОЛЬЩИК', f: '151.825' }, luba: { name: 'ТЁТЯ ЛЮБА' }, kuz: { name: 'КУЗЬМИЧ' }, prof: { name: 'ПРОФЕССОР' } };
(function () { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'), im = g.createImageData(96, 96);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255 | 0; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); document.documentElement.style.setProperty('--noise', `url(${c.toDataURL()})`); })();
// «Дед: «текст»» → кто и что
function parseRadio(t) { const m = /^(Дед|Барахольщик|Кира|Шмель|Гром|Машинист|Рация):\s*«?([\s\S]*?)»?$/.exec(t); return m ? { who: { 'Дед': 'ded', 'Барахольщик': 'trader', 'Кира': 'kira', 'Шмель': 'shmel', 'Гром': 'grom', 'Машинист': 'mach' }[m[1]] || null, text: m[2] } : { who: null, text: t }; }
// live — разговор лицом к лицу: та же рамка, но без помех
function radioCall(who, text, o = {}) {
  const C = CALLERS[who] || { name: 'ЭФИР', f: '---.---' };
  return `<div class="rcall ${o.live ? 'live' : ''} ${o.mini ? 'mini' : ''}"><div class="rscr">${PORTRAITS[who] ? `<img src="${PORTRAITS[who]}">` : '<b class="nosig">НЕТ<br>ИЗОБР.</b>'}<i class="nz"></i></div>
    <div class="rbody"><div class="rhead"><b>${C.name}</b>${o.live ? '' : `<span><i class="rdot"></i>ПРИЁМ · ${C.f} МГц</span><span class="sig">▂▄▆█</span>`}</div><p class="rtext">${text}</p></div></div>`;
}
// текст печатается один раз: при перерисовке панели уже показанный текст выводится целиком
const TYPED = new Set(); let typing = [];
function typeIn(root) {
  for (const el of root.querySelectorAll('.rtext')) {
    const full = el.textContent; if (TYPED.has(full)) continue; TYPED.add(full);
    const job = { el, full, n: 0 }; el.textContent = ''; typing.push(job);
    if (!el.closest('.live')) { SFX.radio(); VOICE.say(full); }
  }
}
function typeSkip() { for (const j of typing) j.el.textContent = j.full; typing = []; }
setInterval(() => { typing = typing.filter(j => { j.n = Math.min(j.full.length, j.n + 2); j.el.textContent = j.full.slice(0, j.n); return j.n < j.full.length; }); }, 30);
// всплывающий вызов в HUD, сообщения идут очередью
const radioQ = []; let radioT = 0, radioAt = 0;
function radioPop(t) { radioQ.push(t); if (!radioT) radioNext(); }
function radioCut() { VOICE.stop(); clearTimeout(radioT); radioT = 0; radioQ.length = 0; } // срочное: следующие слова прозвучат сразу, не дожидаясь прежних
// E закрывает вызов и показывает следующий в очереди. Вызов, что пришёл сам, первые 0,4 с не закрывается: игрок жал E ещё на предмет рядом
const radioHeld = () => radioT && performance.now() - radioAt > 400;
function radioClose() { VOICE.stop(); clearTimeout(radioT); typing = typing.filter(j => !$('rpop').contains(j.el)); radioNext(); radioAt = 0; }
// рация внизу по центру; если герой оказался под ней, уезжает вбок и там дозвучит, чтобы не прыгать туда-сюда
function radioDodge() {
  const el = $('rpop'), p = S.player; if (el.classList.contains('off')) return;
  if (TOUCH) { if (toCss(p.x, p.y + 6).y > innerHeight * 0.62) el.classList.add('top'); return; } // по бокам стики: уезжает наверх
  const W = uiW(), a = toCss(p.x - 12, p.y - 30), b = toCss(p.x + 12, p.y + 6), w = el.offsetWidth, sw = Math.min(460, W / 2 - 50), top = el.offsetTop;
  if (b.y < top || a.y > top + el.offsetHeight) return;
  const free = { '': [(W - w) / 2, (W + w) / 2], r: [W - sw - 10, W - 10], l: [10, sw + 10] }, ok = k => b.x < free[k][0] || a.x > free[k][1], now = el.dataset.side || '';
  if (ok(now)) return;
  radioSide(['r', 'l'].find(ok) || now);
}
function radioSide(k) { const el = $('rpop'); el.dataset.side = k; el.classList.toggle('r', k === 'r'); el.classList.toggle('l', k === 'l'); }
function radioNext() {
  const el = $('rpop'), t = radioQ.shift();
  if (t == null) { el.classList.add('off'); radioT = 0; return; }
  radioSide(''); el.classList.remove('top');
  const r = parseRadio(t); TYPED.delete(r.text); el.innerHTML = radioCall(r.who, r.text, { mini: true }) + (TOUCH ? '<div class="rkey">Нажми сюда, чтобы закрыть</div>' : '<div class="rkey">Нажми <kbd>E</kbd> чтобы закрыть</div>'); el.classList.remove('off'); typeIn(el);
  radioAt = performance.now(); radioT = setTimeout(radioNext, Math.max(3500 + r.text.length * 45, VOICE.ms(r.text) + 800));
}

// ---------- Экраны ----------
let screenAt = 0; // когда открыт экран
function showScreen(html) { screenOn = true; screenAt = performance.now(); $('screen').innerHTML = forTouch(html); typeIn($('screen')); $('screen').classList.remove('hidden'); $('hud').classList.add('hidden'); }
function hideScreen() { screenOn = false; $('screen').classList.add('hidden'); $('hud').classList.remove('hidden'); }
// все действия с клавишами: в настройках и перед прологом
const CONTROLS = TOUCH ? TOUCH_CONTROLS : [
  ['Движение и бой', [
    ['W A S D', 'идти'], ['Shift', 'бежать, тратит выносливость'], ['Мышь', 'целиться; курсор на голове врага — крит'], ['ЛКМ', 'стрелять'], ['ПКМ', 'держать: точный прицел; с оптикой ПСО — приближение в круге'],
    ['R', 'перезарядить'], ['T', 'сменить тип патронов'], ['X', 'бросить гранату в прицел']]],
  ['Оружие и лечение', [
    ['1', 'основное оружие'], ['2', 'оружие на ремне, за спиной'], ['3', 'пистолет'], ['Q', 'следующее оружие по кругу'], ['4', 'аптечка'], ['H', 'лечиться тем, что нужнее: бинт, аптечка, шина']]],
  ['Мир и меню', [
    ['E', 'обыскать, открыть, поговорить, построить; после рейда — на базу'], ['F', 'забрать весь лут'], ['Tab', 'рюкзак и снаряжение'], ['J', 'задания'], ['K', 'навыки и перки'],
    ['M', 'музыка вкл/выкл'], ['Esc', 'закрыть окно или открыть настройки'], ['F1', 'настройки: клавиши и сложность']]],
  ['Вещи в рюкзаке', [
    ['ЛКМ', 'надеть или использовать'], ['Shift ЛКМ', 'в рейде выкинуть; в схроне надеть с заменой'], ['Ctrl ЛКМ', 'взять одну штуку из пачки'], ['ПКМ', 'меню: осмотреть, взять часть, разрядить'], ['Тянуть', 'переложить, надеть на слот или поменять вещи местами'], ['R', 'повернуть вещь под курсором или пока тянешь']]],
];
let ctrlNext = null; // что открыть после экрана управления
function showControls(next, btn = 'Дальше', title = 'УПРАВЛЕНИЕ', top = '') {
  ctrlNext = next;
  showScreen(`<div class="box ctrls${top ? ' set' : ''}"><h1>${title}</h1>${top}<div class="cgrid">${CONTROLS.map(([t, L]) => `<section><h3>${t}</h3>${L.map(([k, d]) =>
    `<div class="ck"><span>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}</span><p>${d}</p></div>`).join('')}</section>`).join('')}</div>
    <button data-a="ctrlok">${btn}</button></div>`);
}
// настройки: сложность и клавиши; из меню, в игре по F1, Esc или кнопке ⚙
function showSettings(next, btn) { showControls(next, btn, 'НАСТРОЙКИ', '<div id="diff"></div>' + (REPLAY ? '<button data-a="tobase" class="alt">Бросить повтор и вернуться на базу</button>' : '')); drawDiff(); }
function drawDiff() {
  $('diff').innerHTML = `<h3>Сложность${TEST ? ' · тестовая игра' : SLOTS.filter(k => loadSave(k).prologue).length > 1 ? ` · сейв ${slot + 1}` : ''}</h3><div class="dgrid">${Object.entries(DIFF).map(([id, D]) => `<button data-a="setdiff:${id}" class="${id === diffId ? 'on' : 'alt'}" aria-pressed="${id === diffId}">${D.name}<small>${D.desc}</small></button>`).join('')}</div>
    <p class="dim">Урон меняется сразу${S.kind === 'base' ? '' : ', число врагов — со следующего выхода'}.</p>`;
}
function openSettings() { if (screenOn || !S || S.player.dead) return; closePanel(); showSettings(hideScreen, 'Вернуться в игру'); }
function closeControls() { const f = ctrlNext; ctrlNext = null; if (f) f(); }
const slotInfo = s => `уровень ${charLvl(s)} · ${s.money} ₽ · рейдов: ${s.raids}${s.finished ? ' · игра пройдена' : ''}`;
// стартовый экран; ask: 'load' — какой сейв продолжить, 'new' — в какой сейв начать новую игру,
// 'wipe' — переспросить, прежде чем новая игра займёт сейв i с другой игрой, 'diff' — выбор сложности новой игры в сейве i
function showTitle(ask, i) {
  replayEnd(); testEnd();
  const L = SLOTS.map(loadSave), busy = SLOTS.filter(k => L[k].prologue), back = to => `<button data-a="${to}" class="alt">Назад</button>`;
  const row = (a, k) => `<button data-a="${a}:${k}"${(a === 'cont' ? k === slot : k === SLOTS.find(j => !busy.includes(j))) ? ' data-first' : ' class="alt"'}>Сейв ${k + 1}<small>${busy.includes(k) ? slotInfo(L[k]) : 'пусто'}</small></button>`;
  const menu = ask === 'diff'
    ? `<p class="tnote">Сейв ${i + 1}. Выбери сложность, её можно поменять в настройках в любой момент.</p>${Object.entries(DIFF).map(([id, D]) => `<button data-a="newdiff:${id}:${i}"${id === 'mid' ? ' data-first' : ' class="alt"'}>${D.name}<small>${D.desc}</small></button>`).join('')}${back('new')}`
    : ask === 'wipe'
    ? `<p class="tnote">В сейве ${i + 1} уже есть игра: ${slotInfo(L[i])}. Начать в нём заново? Прежняя игра пропадёт, когда пройдёшь пролог.</p><button data-a="new">Назад</button><button data-a="newok:${i}" class="dngr">Начать заново</button>`
    : ask === 'load' ? `<p class="tnote">Какую игру продолжить?</p>${busy.map(k => row('cont', k)).join('')}${back('title')}`
    : ask === 'new' ? `<p class="tnote">Выбери сейв для новой игры.</p>${SLOTS.map(k => row('newslot', k)).join('')}${back('title')}`
    : `${busy.length ? `<button data-a="${busy.length > 1 ? 'load' : 'cont:' + busy[0]}">Продолжить игру<small>${busy.length > 1 ? 'сохранённых игр: ' + busy.length : slotInfo(L[busy[0]])}</small></button>` : ''}
      <button data-a="new"${busy.length ? ' class="alt"' : ''}>Новая игра</button>
      <button data-a="settings" class="alt">Настройки</button>
      <button data-a="credits" class="alt">Музыка и звуки</button>`;
  showScreen(`<div class="tbg"${ask === 'new' ? ' data-boot' : ''}></div><div class="title"><h1>ESCAPE FROM<br>ROGUELIKE</h1><p class="sub">Рейды · лут · бандиты · своя база</p><nav class="tmenu">${menu}</nav></div>`);
  ($('screen').querySelector('[data-first]') || $('screen').querySelector('.tmenu button:not(:disabled)')).focus({ preventScroll: true });
}
// завязка пролога: три картинки с подписями, листаются кликом, Enter или пробелом, Esc пропускает
const COMIC = [
  { text: 'Северогорск, промзона. Колонна ЧВК возвращалась на базу, когда под головной машиной рванул фугас. Следом из-за контейнеров ударили автоматы.' },
  { text: 'Ты очнулся в кювете у перевёрнутого УАЗа. Из группы, похоже, живых нет. В кармане ПМ и один бинт, а между контейнерами уже шарят фонари: бандиты добивают выживших.' },
  { text: 'Рация на груди вдруг зашипела знакомым голосом.', who: 'ded', say: 'Сокол, это Дед. Если живой, иди к старому бункеру на северо-востоке. Там теперь наша база. Приём.' },
];
let comicSet = COMIC, comicEnd = null; // какие картинки показываем и что после них
let comicI = -1; // номер картинки на экране, −1 — комикс закрыт
function newGame(i, d) { slot = i; SAVE = newSave(); setDiff(d); VOICE.preload(); COMIC.forEach((c, i) => { new Image().src = comicSrc(i); }); playComic(COMIC, () => { startScene('prologue'); showControls(() => act('start'), 'Начать'); }); }
function playComic(list, end) { comicSet = list; comicEnd = end; comicAt = performance.now(); for (const c of list) TYPED.delete(c.say); showComic(0); }
const comicSrc = i => `img/story/${i + 1}.webp`;
function showComic(i) {
  VOICE.stop();
  if (i >= comicSet.length) { comicI = -1; typeSkip(); comicEnd(); return; }
  const c = comicSet[comicI = i];
  showScreen(`<div class="comic" data-a="comic">${c.art != null ? '<canvas></canvas>' : `<img src="${c.img ? `img/story/${c.img}.webp` : comicSrc(i)}" alt="">`}<div class="ccap"><p>${c.text}</p>${c.say ? radioCall(c.who, c.say, { mini: true, live: c.art != null }) : ''}
    <div class="cnav"><button data-a="comicskip" class="alt">Пропустить [Esc]</button><span>${comicSet.map((_, j) => `<i${j === i ? ' class="on"' : ''}></i>`).join('')}</span><button data-a="comic">Дальше [Пробел]</button></div></div></div>`);
  if (c.art != null) finaleArt($('screen').querySelector('.comic canvas'), c.art);
}
function showDeath(reason) {
  if (S.kind === 'prologue') {
    showScreen(`<div class="box"><h1 class="bad">ПОГИБ</h1><p>${reason}</p><p class="dim">Пролог начнётся заново.</p><button data-a="retry">Ещё раз</button></div>`);
    return;
  }
  if (S.final) { finalFail(reason); return; } if (S.siege) { siegeFail(reason); return; } if (S.chase) { chaseFail(reason); return; } if (S.heli) { heliFail(reason); return; } if (S.train) { trainFail(reason); return; } if (S.cap) { capFail(reason); return; } if (S.sn) { snFail(reason); return; } if (S.grom) { gromFail(reason); return; } if (S.fl) { heightFail(reason); return; } if (S.ff) { fireFail(reason); return; }
  if (REPLAY) { replayDeath(reason); return; }
  const report = raidReport(false, reason); logRun('dead');
  S.meal = null;
  SAVE.backpack = []; SAVE.weapon = SAVE.sling = SAVE.pistol = SAVE.armor = SAVE.helmet = SAVE.pack = null; SAVE.hp = Math.round(maxHP() * 0.6);
  // deaths — смерти подряд без эвакуации: со второй Дед даёт «Кедр», если в схроне нет ничего лучше ПМ
  let gift = ''; SAVE.deaths++;
  if (SAVE.deaths >= 2 && !SAVE.stash.some(it => ITEMS[it.id].type === 'weapon' && it.id !== 'pm')) {
    giveHome('kedr', 1, { mag: WEAPONS.kedr.mag }); giveHome('a9', 60); gift = radioCall('ded', 'Опять еле живой. С ПМ ты там не жилец. Держи «Кедр» и патроны, лежат в схроне. Бей короткими.');
  } else if (!SAVE.stash.some(it => ITEMS[it.id].type === 'weapon')) { giveHome('pm', 1, { mag: 8 }); giveHome('a9', 16); gift = radioCall('ded', 'Держи старый ПМ. Не теряй.'); }
  writeSave();
  showScreen(report.replace('<!--gift-->', gift));
}

// ---------- Камера ----------
function camera(dt, snap) {
  const wx = mouse.x + S.cam.x, wy = mouse.y + S.cam.y, z0 = zoom; scopeView(dt);
  if (zoom !== z0) S.holdT = 0.6; else S.holdT = Math.max(0, (S.holdT || 0) - dt); // камера отъезжает или догоняет: точка прицела стоит
  const p = S.player, W = S.m.w * T, H = S.m.h * T;
  const look = 0.25 * modStat(p.weapon, 'look');
  const pad = S.kind === 'base' ? 28 : TOUCH ? 36 : 0; // телефон: у нижнего края карты герой не прячется под рацию и ячейки
  let tx = p.x + (mouse.x - VW / 2) * look - VW / 2, ty = p.y - 8 + (mouse.y - VH / 2) * look - VH / 2;
  tx = W < VW ? (W - VW) / 2 : clamp(tx, 0, W - VW + pad); // на базе карта выезжает из-под панелей HUD
  ty = H < VH ? (H - VH) / 2 : clamp(ty, -pad, H - VH + pad);
  if (S.chase) { const J = S.chase.J; tx = J.x - VW * S.chase.camK + (mouse.x - VW / 2) * look * 0.6; ty = CH_MID + (J.y - CH_MID) * 0.4 - 14 - VH / 2 + (mouse.y - VH / 2) * look * 0.6; } // джип правее середины: погоня идёт слева
  if (S.train && S.train.out) { const q = clamp((S.train.out.t - TR_RIDE - .3) / 1.2, 0, 1); tx += (TR_LOCO * T + S.train.away + 215 - VW * .5 - tx) * q; ty += ((TR_Y + 2) * T - VH * .5 - ty) * q; } // прыгнул: камера догоняет паровоз
  if (S.sn) { const D = S.sn.D; tx = clamp(p.x + (D.x - p.x) * .45 + (mouse.x - VW / 2) * .55 - VW / 2, 0, Math.max(0, W - VW)); ty = clamp(p.y - VH * .72 + (D.y - p.y) * .22 + (mouse.y - VH / 2) * .35, 0, Math.max(0, H - VH)); } // с крыши: взгляд между героем и Дедом
  const k = snap ? 1 : Math.min(1, dt * 8);
  S.cam.x += (tx - S.cam.x) * k; S.cam.y += (ty - S.cam.y) * k;
  if (S.holdT > 0 && !snap) { // у края карты кадр упирается сразу, а сдвиг берёт на себя курсор
    if (W >= VW) S.cam.x = clamp(S.cam.x, 0, W - VW + pad); if (H >= VH) S.cam.y = clamp(S.cam.y, -pad, H - VH + pad);
    holdPoint(wx - S.cam.x, wy - S.cam.y);
  }
}

// ---------- Отрисовка ----------
// видит ли игрок врага
function seen(e) {
  const p = S.player, d = dist(e, p); if (S.kind === 'base' || S.chase || S.sn) return true; if (S.m.houses && p.dead) return true;
  if (S.m.houses ? inSight(e.x, e.y) : d < (S.fogEv ? 150 : 300) && los(S.m, p.x, p.y - 4, e.x, e.y - 4)) return true;
  return !(S.m.houses && roofed(e.x, e.y)) && (e.shotT > S.t || d < 60 && noWall(p, e));
}
// совсем рядом и не за стеной: мебель и деревья вблизи не прячут. Хватает одной из линий — в середину или в край фигуры, чтобы на углу враг не мигал
function noWall(p, e) {
  const d = dist(p, e) || 1, nx = -(e.y - p.y) / d * 5, ny = (e.x - p.x) / d * 5, n = Math.ceil(d / 3);
  return [0, 1, -1].some(k => { for (let i = 1; i <= n; i++) { const x = p.x + (e.x + nx * k - p.x) * i / n, y = p.y - 3 + (e.y + ny * k - p.y) * i / n, tx = Math.floor(x / T), ty = Math.floor(y / T); if (bulletSolid(S.m, tx, ty) && !(inb(S.m, tx, ty) && S.m.block[ty * S.m.w + tx] === 'o')) return false; } return true; });
}
function render(dt) {
  const m = S.m, sx = Math.round(S.cam.x + (S.kx || 0) + (Math.random() - .5) * S.shake), sy = Math.round(S.cam.y + (S.ky || 0) + (Math.random() - .5) * S.shake);
  S.cx = sx; S.cy = sy;
  ctx.fillStyle = '#0a0b0c'; ctx.fillRect(0, 0, VW, VH);
  if (S.chase) chaseGround(sx, sy); else if (S.train) trainGround(sx, sy); else { ctx.imageSmoothingEnabled = S.ground.width > m.w * T && DN % 2 === 1; { const q = S.ground.width / (m.w * T); ctx.drawImage(S.ground, sx * q, sy * q, VW * q, VH * q, 0, 0, VW, VH); } } ctx.imageSmoothingEnabled = false;
  const wart = !m.paint && worldReady();
  const L = [];
  const tx0 = Math.max(0, (sx / T | 0) - 1), tx1 = Math.min(m.w - 1, ((sx + VW) / T | 0) + 1), ty0 = Math.max(0, (sy / T | 0) - 1), ty1 = Math.min(m.h - 1, ((sy + VH) / T | 0) + 3);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const b = m.block[ty * m.w + tx];
    if (S.train && (b === 'trn' || b === 'trw')) { if (ty === TR_Y) L.push([ty * T + T, () => drawBlockHoles(tx, ty, tx * T - sx, ty * T + T - BLK[b].h - sy)]); continue; } // вагоны рисует trainDraw
    if (S.cap && b === 'fence' && ty === CAP_LOCK[1] && tx > 8 && tx < 26) { L.push([ty * T + T, () => capBars(tx * T - sx, ty * T + T - sy, tx === CAP_LOCK[0], tx)]); continue; }
    if (b && b !== 'o' && b !== 'low' && b !== 'water') L.push([ty * T + T, () => { const t = wart ? blockHD(m, b, tx, ty) : blockTex(b, BLK[b].k === 'paint' ? tx % 4 : (tx * 7 + ty * 13) % 3), h = t.height / (t.hd || 1); ctx.drawImage(wart ? hdSprite(t, DN) : t, tx * T - sx, ty * T + T - h - sy, T, h); drawBlockHoles(tx, ty, tx * T - sx, ty * T + T - h - sy); }]);
  }
  const inView = (x, y) => x > sx - 60 && x < sx + VW + 60 && y > sy - 20 && y < sy + VH + 115; // запас — под высокие вышки, фонари и деревья
  // высокое (деревья, кузова, вышки) бледнеет, когда за ним кто-то стоит или лежит лут
  const hid = [S.player, ...S.enemies.filter(e => !e.dead && seen(e)), ...(S.allies || []), ...S.conts.filter(c => !c.searched || c.type === 'body')].filter(c => inView(c.x, c.y) && !(m.houses && roofed(c.x, c.y)));
  const veil = (o, w, h) => { const on = h > 26 && hid.some(c => c.y < o.y - 2 && c.y > o.y - h + 6 && Math.abs(c.x - o.x) < w / 2); o.fade = clamp((o.fade ?? 1) + (on ? -4 : 4) * dt, .4, 1); return o.fade; };
  for (const o of m.objs) if (inView(o.x, o.y)) L.push([o.k ?? o.y, () => { const i = !m.paint && o.type !== 'lamp' && !o.flat && objImg(o); if (i) ctx.globalAlpha = veil(o, i.width / (i.hd || 1) - 8, i.height / (i.hd || 1)); drawObj(o, sx, sy); ctx.globalAlpha = 1; }]);
  // выход: свой спрайт за спиной у точки эвакуации (плоские — люк, вертолётка — под ногами)
  for (const e of m.extracts) if (e.kind !== 'none' && inView(e.x, e.y)) { const img = OBJ['ex_' + e.kind] || OBJ.extract, flat = e.kind === 'heli' || e.kind === 'sewer';
    const k = img.hd || 1, w = img.width / k, h = Math.round(img.height / k);
    L.push([flat ? e.y - 40 : e.y - 8, () => { if (!flat) ctx.globalAlpha = veil(e, w - 8, h); ctx.drawImage(img.hd ? hdSprite(img, DN) : img, Math.round(e.x - sx - w / 2), Math.round(e.y - sy - h + (flat ? h / 2 + 2 : -4)), Math.round(w * DN) / DN, Math.round(img.height / k * DN) / DN); ctx.globalAlpha = 1; }]); }
  // тени — отдельным слоем на земле, до всех предметов: иначе они ложились бы на соседей и на людей
  if (!S.chase && !S.train) drawDrops(sx, sy); if (S.heli) { heliGround(sx, sy); heliList(L, sx, sy); }
  for (const o of m.objs) if (!o.z && !o.sit && o.fx !== 'bag' && inView(o.x, o.y)) { const i = objImg(o); if (i) drawShade(i, Math.round(o.x - sx) - (i.width / (i.hd || 1) >> 1), Math.round(o.y - sy) - Math.round(i.height / (i.hd || 1)) + 1, !m.paint); }
  if (!S.chase) for (const c of S.conts) if (c.type !== 'pile' && c.type !== 'uaz' && c.type !== 'body' && inView(c.x, c.y)) { const i = contImg(c); if (i.hd) drawShade(i, Math.round(c.x - sx) - (i.width / i.hd >> 1), Math.round(c.y - sy) - Math.round(i.height / i.hd) + 2, c.type !== 'jacket'); }
  for (const e of m.extracts) if (e.kind !== 'none' && e.kind !== 'heli' && e.kind !== 'sewer' && inView(e.x, e.y)) { const i = OBJ['ex_' + e.kind] || OBJ.extract; if (i.hd) drawShade(i, Math.round(e.x - sx - i.width / i.hd / 2), Math.round(e.y - sy - Math.round(i.height / i.hd) - 4), true); }
  if (m.wagon) commsWagon(m.wagon, L, hid, sx, sy, dt);
  if (m.houses) houseTops(L, hid, sx, sy, dt);
  const it = !S.player.dead && !screenOn && !(S.bagT > S.t) && !(inRange() && (S.player.ads || S.player.cool > -1.5)) ? nearestInteract() : null;
  if (S.train) trainDraw(L, sx, sy); if (S.cap) capDraw(L, sx, sy); if (S.sn) snDraw(L, sx, sy); if (S.grom) gromDraw(L, sx, sy); if (S.fl) heightDraw(L, sx, sy); if (S.ff) ffDraw(L, sx, sy); if (S.cv) cvDraw(L, sx, sy);
  if (S.chase) chaseDraw(L, sx, sy, it); else {
  for (const c of S.conts) if (inView(c.x, c.y)) L.push([c.type === 'uaz' ? c.y + 1 : c.y - 8, () => drawCont(c, sx, sy, it && it.c === c)]);
  for (const e of S.enemies) if (!e.dead && inView(e.x, e.y) && seen(e)) L.push([e.roof ? e.y + 90 : e.y, () => drawChar(e, sx, sy)]); // на крыше — поверх дома
  if (S.friend) L.push([S.friend.y, () => S.friend.dead ? ctx.drawImage(S.friend.spr.dead, S.friend.x - sx - 11, S.friend.y - sy - 14) : drawChar(S.friend, sx, sy)]);
  if (S.final) finalDraw(L, sx, sy);
  for (const a of S.allies || []) if (!a.hide && inView(a.x, a.y)) L.push([a.y, () => a.dead ? ctx.drawImage(a.spr.dead, a.x - sx - 11, a.y - sy - 14) : drawChar(a, sx, sy)]);
  }
  const p = S.player; if (!p.dead) p.spr = heroSpr();
  if (!S.chase && !(S.train && S.train.gun && !p.dead)) L.push([p.y, () => p.dead ? ctx.drawImage(p.spr.dead, p.x - sx - 11, p.y - sy - 14) : drawChar(p, sx, sy)]);
  L.sort((a, b) => a[0] - b[0]);
  for (const [, f] of L) f();
  if (!p.dead && !S.chase && !(S.train && S.train.gun) && !(S.final && S.final.ride)) ghost(p, sx, sy);
  if (it && it.kind !== 'cont') bracket(it.x - sx, it.y - sy - 10 - (it.o && it.o.z || 0));
  // пули и частицы
  // пуля вылетает из нарисованного дула и за 0.15 с сходится с настоящей траекторией (b.up — только для вида)
  for (const b of S.bullets) b.up *= Math.exp(-15 * dt);
  for (const [col, lw, len] of [['rgba(255,150,50,.28)', 2.5, 0.026], ['rgba(255,225,140,.95)', 1, 0.016], ['#fffbe6', 1, 0.005]]) { // след: рыжее свечение, трасса, яркая голова
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
    for (const b of S.bullets) { const y = b.y - sy - b.up, l = Math.min(len, ((b.x - b.x0) * b.vx + (b.y - b.y0) * b.vy) / (b.vx * b.vx + b.vy * b.vy)); if (l > 0) { ctx.moveTo(b.x - sx, y); ctx.lineTo(b.x - b.vx * l - sx, y - b.vy * l); } } // хвост не длиннее пути от дула
    ctx.stroke();
  }
  for (const q of S.parts) {
    if (m.houses && roofed(q.x, q.y)) continue;
    const x = q.x - sx | 0, y = q.y - q.z - sy | 0;
    if (q.k === 'blood') P(ctx, '#7a1a1a', x, y, 1, 1);
    else if (q.k === 'spark') P(ctx, '#ffd27a', x, y, 1, 1);
    else if (q.k === 'casing') P(ctx, q.c, x, y, q.w, 1);
    else if (q.k === 'smoke') { ctx.globalAlpha = Math.min(1, q.t) * 0.6; P(ctx, q.c, x, y, 2, 2); ctx.globalAlpha = 1; }
    else if (q.k === 'chip') P(ctx, q.c, x, y, 1, 1);
    else if (q.k === 'glint') { P(ctx, '#ffe9a8', x - 2, y, 5, 1); P(ctx, '#ffe9a8', x, y - 2, 1, 5); P(ctx, '#ffffff', x - 1, y - 1, 3, 3); }
    else if (q.k === 'puff') { const k = Math.min(1, q.t / q.T), r = Math.round(q.r + (1 - k) * 3); ctx.globalAlpha = q.a * k; disc(ctx, x, y, r, q.c); ctx.globalAlpha = 1; }
    else if (q.k === 'flash') drawFlash(q, q.x - sx, q.y - sy);
  }
  drawFire(sx, sy);
  for (const n of S.nades) { if (m.houses && roofed(n.x, n.y)) continue; const x = n.x - sx | 0, y = n.y - sy | 0; P(ctx, 'rgba(0,0,0,.35)', x - 1, y, 3, 1); P(ctx, '#3a4a2a', x - 1, y - (n.z | 0) - 3, 3, 3); P(ctx, '#8a8f96', x, y - (n.z | 0) - 4, 1, 1); if (n.fuse < 0.6 && (S.t * 12 | 0) % 2) P(ctx, '#ff4a2a', x, y - (n.z | 0) - 2, 1, 1); }
  renderLights(sx, sy);
  renderFog(sx, sy);
  if (S.train) trBoomDraw(sx, sy); if (S.ff) ffGlow(); if (S.heli) drawHeli(sx, sy); // поверх домов и тумана: он в воздухе
  drawNadePaths(sx, sy); // поверх темноты, иначе ночью гранату не видно
  // дождь
  if (!(S.train && S.train.dark > .5)) for (const d of S.rain) { // в тоннеле сухо
    if (!screenOn) { d.y += d.s * dt; d.x -= d.s * dt * 0.2; if (d.y > VH) { d.y -= VH + 10; d.x = Math.random() * (VW + 60); } if (d.x < 0) d.x += VW; }
    if (!capRoof(d.x + sx, d.y + sy)) P(ctx, 'rgba(170,190,215,.3)', d.x | 0, d.y | 0, 1, 5);
  }
  if (S.rain.length) for (let i = 0; i < 14; i++) { const x = Math.random() * VW | 0, y = Math.random() * VH | 0; if (S.train && (S.train.dark > .5 || !trainAir(x + sx, y + sy)) || capRoof(x + sx, y + sy)) continue; P(ctx, 'rgba(180,200,220,.35)', x - 1, y, 3, 1); P(ctx, 'rgba(180,200,220,.25)', x, y - 1, 1, 1); } // брызги
  grade();
  for (const q of S.parts) if (q.k === 'crit') critText(Math.round(q.x - sx), Math.round(q.y - q.z - sy - (0.7 - q.t) * 14));
  drawMarkers(sx, sy);
  S.lens = null; if (!panel && !screenOn && !(S.train && S.train.out)) { if (S.scope > 0.35) drawScope(); else drawCrosshair(); }
  updateHUD(it);
}
// виньетка
let _vg = null;
function grade() {
  if (!_vg || _vg.w !== VW || _vg.h !== VH) { const g = ctx.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.35, VW / 2, VH / 2, Math.hypot(VW, VH) * 0.55); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,8,14,.55)'); _vg = { g, w: VW, h: VH }; }
  ctx.fillStyle = _vg.g; ctx.fillRect(0, 0, VW, VH);
}
// картинка предмета карты (сидящий Дед и мишени рисуются отдельно)
function objImg(o) {
  if (o.type === 'tree') return o.v < 3 ? OBJ['tree' + o.v] : OBJ['spruce' + (o.v - 3)];
  if (o.type === 'barrel') return OBJ[o.burnt ? 'barrel_x' + (o.tx + o.ty) % 3 : 'barrel' + (o.v || 0)];
  if (o.type === 'firebarrel') return o.hidden ? null : OBJ.firebarrel;
  if (o.type === 'module') { const l = SAVE.modules[o.id]; return OBJ[o.id + (o.id === 'stash' ? 2 + l : l)]; }
  if (o.type === 'decor') return OBJ[o.fx === 'cat' ? 'b_cat' + ((S.t * 1.5 | 0) % 2) : o.spr];
  return o.type === 'door' ? null : OBJ[o.type];
}
function drawObj(o, sx, sy) {
  const x = Math.round(o.x - sx), y = Math.round(o.y - sy) - (o.z || 0) + (o.id === 'generator' && SAVE.modules.generator && (S.t * 14 | 0) % 3 === 0 ? 1 : 0); // z — висит на стене; генератор дрожит
  if (o.sit) { ctx.drawImage(SPR.ded.front[0], 0, 0, 18, 15, x - 9, y - 23 - (OBJ.b_table.hd ? o.sit : 0), 18, 15); return; } // сидит: только верх, ноги под столом
  const img = objImg(o);
  if (o.fx === 'bag') { drawBag(o, x, y, img); return; }
  if (img) {
    const w = img.width / (img.hd || 1), h = img.height / (img.hd || 1);
    if (o.bh) ctx.drawImage(holedImg(o, img), x - (w >> 1), y - Math.round(h) + 1, Math.round(w * DN) / DN, Math.round(h * DN) / DN);
    else if (img.hd) ctx.drawImage(hdSprite(img, DN), x - (w >> 1), y - Math.round(h) + 1, Math.round(w * DN) / DN, Math.round(h * DN) / DN);
    else ctx.drawImage(img, x - (w >> 1), y - h + 1);
    if (o.fx) baseFx(o, x, y, img);
  }
  if (o.spr === 'q_buoy_fire') { // живое пламя за стеклом маяка
    flame('t', x, y - BUOY_Y + 3, .8, o.tx);
  }
  if (o.type === 'firebarrel') { if (!o.hidden) flame('s', x, y - 11, .8, o.tx + o.ty); else if (o.wreck) wreckFire(x, y, o.wreck, o.tx); else flame('m', x, y, .75, o.x | 0); } // hidden — огонь без бочки; wreck — ширина пожара на машине
  if (o.type === 'module') { const l = SAVE.modules[o.id], M = MODULES[o.id]; for (let i = 0; i < M.max; i++) P(ctx, i < l ? '#e3b341' : '#3a3a34', x - M.max * 2 + i * 4, y + 3, 3, 2); }
}
function contImg(c) {
  if (c.type === 'body') { // шлем на голове, пока он лежит в вещах трупа
    const b = c.body, spr = b ? b.spr : SPR.player, off = b && b.helmet && !c.items.some(it => it && it.id === b.helmet.id);
    return (off ? bareHead(spr) : spr).dead;
  }
  if (c.look && OBJ[c.look[0]]) return OBJ[c.look[c.items.some(i => i && ITEMS[i.id].type === 'quest') ? 0 : 1]]; // кейс виден в сейфе, пока его не забрали
  if (c.type === 'crate') return c.searched ? OBJ.crateOpen : OBJ.crate;
  if (c.type === 'jacket') return OBJ['jacket' + (hash(c.x, c.y) & 1)] || OBJ.jacket; // две разные куртки, обе брошены на землю
  return OBJ[c.type];
}
function drawCont(c, sx, sy, hl) {
  const x = Math.round(c.x - sx), y = Math.round(c.y - sy);
  if (c.type === 'uaz') { if (hl) bracket(x, y - 12); return; }
  if (c.type === 'pile') { if (!c.items.length) return; P(ctx, 'rgba(0,0,0,.3)', x - 4, y - 1, 9, 2); P(ctx, '#5a4a30', x - 4, y - 4, 8, 3); P(ctx, '#7a6440', x - 3, y - 6, 5, 2); P(ctx, '#3d4a2e', x, y - 7, 3, 2); if (hl) bracket(x, y - 4); return; }
  const img = contImg(c);
  const w = img.width / (img.hd || 1), h = img.height / (img.hd || 1);
  if (img.hd) ctx.drawImage(hdSprite(img, DN), x - (w >> 1), y - Math.round(h) + 2, Math.round(w * DN) / DN, Math.round(h * DN) / DN);
  else ctx.drawImage(img, x - (w >> 1), y - h + 2);
  if (!c.searched && (S.t * 2 + c.x) % 5 < 0.25) P(ctx, '#fff6c0', x + 3, y - Math.round(h) + 2, 1, 1);
  if (hl) bracket(x, y - (h >> 1));
}
function bracket(x, y) {
  const k = 9 + (Math.sin(S.t * 6) > 0 ? 1 : 0); ctx.fillStyle = '#f0e0a0';
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) { const cx = x + dx * k, cy = y + dy * k; ctx.fillRect(dx < 0 ? cx : cx - 2, cy, 3, 1); ctx.fillRect(cx, dy < 0 ? cy : cy - 2, 1, 3); }
}
// игрок просвечивает сквозь стены и деревья: сначала собирается целиком на своём холсте, иначе сквозь тело видно оружие за спиной
const GH = 120, gcv = cnv(GH, GH);
function ghost(p, sx, sy) {
  const ox = Math.round(p.x - sx) - GH / 2, oy = Math.round(p.y - sy) - GH / 2;
  if (gcv.width !== GH * DN) gcv.width = gcv.height = GH * DN;
  ctx = gcv.getContext('2d'); ctx.setTransform(DN, 0, 0, DN, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, GH, GH);
  drawChar(p, sx + ox, sy + oy);
  ctx = ctx0; ctx.globalAlpha = 0.28; ctx.drawImage(gcv, ox, oy, GH, GH); ctx.globalAlpha = 1;
}
function drawChar(c, sx, sy) {
  if (c.punch > S.t) { drawPunch(c, sx, sy); return; } // бьёт грушу
  const back = Math.sin(c.aim) < -0.35, flip = Math.cos(c.aim) < 0;
  const f = c.moving ? 1 + (Math.floor(c.anim) % 2) : 0;
  const body = c.weapon ? c.spr.armed : c.spr, img = c.flash > 0 ? (back ? body.whiteB : body.whiteF) : (back ? body.back : body.front)[f];
  const x = Math.round(c.x - sx), y = Math.round(c.y - sy);
  P(ctx, 'rgba(0,0,0,.35)', x - 5, y - 1, 10, 2); P(ctx, 'rgba(0,0,0,.35)', x - 4, y + 1, 8, 1);
  const me = c.team === 0, arm = me ? SAVE.armor && SAVE.armor.id : c.armor && c.armor.id, fl = me && S.fl, pk = fl ? null : me ? SAVE.pack && SAVE.pack.id : c.pack, gear = c.flash <= 0 && !c.dead;
  const sl = c === S.player && !c.dead ? slung() : [], side = back === flip ? 1 : -1; // дуло за плечом с той стороны, где не мешает стволу в руках
  if (back) drawGun(c, x, y); else { drawSlung(ctx, sl, x, y, side, DN, 0.75); if (gear && pk) drawPack(pk, x, y, 'behind'); if (fl) flPack(x, y); }
  ctx.save(); if (flip) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); } 
  if (c.weapon && c.raise > 0) { // целится: голова наклоняется к прикладу
    const k = v => Math.round(v * c.raise * DN) / DN; ctx.drawImage(img, 0, 9, 18, 13, x - 9, y - 12, 18, 13); ctx.drawImage(img, 0, 0, 18, 9, x - 9 + k(Math.abs(Math.cos(c.aim))), y - 21 + (back ? 0 : k(1)), 18, 9);
  } else ctx.drawImage(img, x - 9, y - 21);
  ctx.restore();
  if (gear && arm) drawVest(arm, x, y, back);
  if (gear && pk) drawPack(pk, x, y, back ? 'back' : 'straps'); if (fl && back) flPack(x, y, 1);
  if (back) drawSlung(ctx, sl, x, y, side, DN, 0.55); else if (sl.length && c.flash <= 0) drawSling(ctx, x, y, side);
  if (!back) drawGun(c, x, y);
  if (c.boss) P(ctx, '#c8453a', x - 1, y - 25, 3, 2);
}
// снаряжение поверх спрайта: торс 8 пикс. шириной, x-4..x+4, y-12..y-5
const VEST = { vest1: ['#5a6440', '#6c7850', '#454e30'], vest2: ['#3c4530', '#55603f', '#2e3424'], vest3: ['#2e3a2a', '#45523a', '#20281c'] };
function drawVest(id, x, y, back) {
  const [c, hi, dk] = VEST[id], big = id !== 'vest1';
  P(ctx, c, x - 4, y - 12, 8, big ? 6 : 5); P(ctx, hi, x - 4, y - 12, 8, 1);
  if (big) { P(ctx, c, x - 5, y - 12, 1, 2); P(ctx, c, x + 4, y - 12, 1, 2); }
  if (!back) { P(ctx, dk, x - 3, y - 10, 2, 2); P(ctx, dk, x + 1, y - 10, 2, 2); if (id === 'vest3') { P(ctx, dk, x - 1, y - 10, 2, 2); P(ctx, '#c8a24a', x - 1, y - 11, 2, 1); } }
  else P(ctx, dk, x - 3, y - 11, 6, 3);
}
const PACK = { pack1: ['#7a6a48', '#5a4e34', 5, 5], pack2: ['#4a5a38', '#3a4628', 7, 8], pack3: ['#3a4030', '#2a3020', 9, 10] };
function drawPack(id, x, y, mode) { // back — вид со спины; behind — торчит из-за плеч; straps — лямки спереди
  const [c, dk, w, h] = PACK[id], l = x - (w >> 1);
  if (mode === 'back') { P(ctx, c, l, y - 15, w, h); P(ctx, dk, l, y - 15 + (h >> 1), w, 1); P(ctx, dk, l + 1, y - 13 + (h >> 1), w - 2, 2); }
  else if (mode === 'behind') { P(ctx, c, l - 1, y - 15, w + 2, h - 2); P(ctx, dk, l - 1, y - 15, w + 2, 1); }
  else { P(ctx, '#2a2620', x - 3, y - 12, 1, 4); P(ctx, '#2a2620', x + 2, y - 12, 1, 4); }
}
// стволы за спиной: наискось, дулом вверх за плечо side (−1 левое на экране, 1 правое), tilt — наклон (спереди больше, иначе ствол спрячется за телом); второй ложится крест-накрест
function drawSlung(g, guns, x, y, side, dn, tilt) {
  guns.forEach((it, i) => {
    const s = i ? -side : side, a = -Math.PI / 2 + s * tilt, spr = gunSprite(it, a, s > 0, dn); if (!spr) return;
    const w = spr.width / dn, m = gunMid(it), k = v => Math.round(v * dn) / dn; // середина ствола — на лопатках
    g.drawImage(spr, k(x - Math.cos(a) * m) - w / 2, k(y - 12 - Math.sin(a) * m) - w / 2, w, w);
  });
}
// ремень через грудь: от плеча, за которым дуло, к другому боку
function drawSling(g, x, y, side) { for (let i = 0; i < 8; i++) P(g, i % 3 === 1 ? '#4a3c24' : '#241c12', x + (side > 0 ? 3 - i : i - 4), y - 12 + i, 1, 1); }
const GUN_Y = 10; // высота рук над ногами
// оружие и обе руки: рукава от плеч до ствола, поверх ствола — кисти
function drawGun(c, x, y) {
  if (!c.weapon) return;
  const r = Math.cos(c.aim) >= 0, ca = Math.cos(c.aim), sa = Math.sin(c.aim), s = r ? 1 : -1, p = gunPose(c.weapon, c.aim, c.raise), rec = recoilOf(c), cy = y - GUN_Y - p.up;
  p.hold -= rec; p.f[0] -= rec; // ствол отбрасывает назад
  const at = (u, v) => [x + ca * u - sa * v * s, cy + sa * u + ca * v * s]; // точка в осях ствола → экран
  const L = c.spr.look, white = c.flash > 0, tw = 1.5 * c.raise * Math.abs(ca), sh1 = [x + (tw - 4.5) * s, y - 11], sh2 = [x + (4.5 - tw / 2) * s, y - 11], /* целится — корпус доворачивается */ g = at(p.hold, p.gy);
  // вторая рука не длиннее ARM: на длинном стволе сдвигается по цевью к себе
  let u = p.f[0], f = at(u, p.f[1]); while (u > p.hold + 1 && Math.hypot(f[0] - sh2[0], f[1] - sh2[1]) > ARM) f = at(--u, p.f[1]);
  drawArm(L, white, sh1, g, x); drawArm(L, white, sh2, f, x);
  const spr = gunSprite(c.weapon, c.aim, r, DN);
  if (spr) { const w = spr.width / DN, k = v => Math.round(v * DN) / DN; ctx.drawImage(spr, k(x + ca * p.hold) - w / 2, k(cy + sa * p.hold) - w / 2, w, w); }
  for (const [hx, hy] of [g, f]) P(ctx, white ? '#ffffff' : L.glove || L.skin, Math.round(hx) - 1, Math.round(hy) - 1, 2, 2);
}
const ARM = 7; // длина руки
// рука чуть согнута в локте; на фоне тела контур — тень цвета рукава, чёрный только снаружи
function drawArm(L, white, a, b, x) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))), sag = Math.min(1.5, n / 5);
  const pts = []; for (let i = 0; i <= n; i++) pts.push([Math.round(a[0] + (b[0] - a[0]) * i / n) - 1, Math.round(a[1] + (b[1] - a[1]) * i / n + Math.sin(i / n * Math.PI) * sag) - 1]);
  const soft = white ? '#ffffff' : sh(L.top, 0.68), edge = (px, py) => P(ctx, px >= x - 5 && px < x + 5 ? soft : '#0f1011', px, py);
  for (const [px, py] of pts) for (let k = 0; k < 2; k++) { edge(px - 1, py + k); edge(px + 2, py + k); edge(px + k, py - 1); edge(px + k, py + 2); }
  pts.forEach(([px, py], i) => P(ctx, white ? '#ffffff' : L.tel && i % 3 === 1 ? L.tel : L.stripe && !L.tel && i === n - 2 ? L.stripe : L.top, px, py, 2, 2));
}
// область, куда достаёт свет фонаря: лучи по кругу до первой стены (карта статична — считаем один раз)
function lightPoly(l) {
  const gy = l.gy ?? l.y + 8, t0 = Math.floor(l.x / T) + ',' + Math.floor(gy / T), pts = [];
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); let d = 2;
    for (; d < l.r; d += 3) { const tx = Math.floor((l.x + c * d) / T), ty = Math.floor((gy + sn * d) / T); if (tx + ',' + ty !== t0 && bulletSolid(S.m, tx, ty) && S.m.block[ty * S.m.w + tx] !== 'o') break; /* тень дают только стены и контейнеры, не мебель */ }
    if (d < l.r && !S.train) d += 5; // подсветить край стены (в поезде стены светятся отдельно: trainWallFog)
    pts.push(c * d, sn * d);
  }
  return pts;
}
function lightClip(g, l, sx, sy) {
  g.save(); g.beginPath();
  for (let i = 0; i < l.poly.length; i += 2) g.lineTo(l.x - sx + l.poly[i], l.y - sy + l.poly[i + 1]);
  g.closePath(); g.clip();
}
// туман войны: всё, что вне прямой видимости, затемнено; враги там не рисуются
const rayDist = (ox, oy, c, s, R) => sightDist(S.m, ox, oy, c, s, R);
function renderFog(sx, sy) {
  const p = S.player; if (S.kind === 'base' || p.dead || S.chase || S.sn) return;
  const R = S.fogEv ? 150 : 300, px = p.x - sx, py = p.y - 4 - sy;
  fctx.globalCompositeOperation = 'source-over'; fctx.clearRect(0, 0, VW, VH);
  const fk = clamp(1 - (S.ambient - 0.18) * 1.1, 0.35, 1); // ночью туман темнее
  fctx.fillStyle = S.fogEv ? `rgba(${110 * fk | 0},${116 * fk | 0},${122 * fk | 0},.7)` : 'rgba(3,5,9,.3)'; fctx.fillRect(0, 0, VW, VH);
  fctx.globalCompositeOperation = 'destination-out';
  const g = fctx.createRadialGradient(px, py, R * 0.55, px, py, R); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  // лучи считаются точно по сетке (без ступенек), дальность сглаживается во времени, край размыт
  const N = 480, ox = p.x, oy = p.y - 4, D = S.fogD = S.fogD && S.fogD.length === N ? S.fogD : new Float32Array(N).fill(R), k = Math.min(1, (S.fogDt || 0.016) * 14);
  fctx.fillStyle = g; fctx.filter = 'blur(3px)'; fctx.beginPath();
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    let d = rayDist(ox, oy, c, sn, R); if (d < R) d = Math.min(R, d + 10); // стену, о которую упёрся взгляд, видно
    D[i] += (d - D[i]) * (d < D[i] ? Math.max(k, 0.5) : k); // закрывается быстро, открывается плавно
    if (i) fctx.lineTo(px + c * D[i], py + sn * D[i]); else fctx.moveTo(px + c * D[i], py + sn * D[i]);
  }
  fctx.closePath(); fctx.fill(); fctx.filter = 'none'; if (S.m.wagon) wagonFog(S.m.wagon, fctx, sx, sy); if (S.train) trainWallFog(fctx, sx, sy); if (S.m.houses) houseFog(fctx, sx, sy, g); fctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(fcv, 0, 0);
}
// фонарь на стволе: x, y — дуло на экране, gx, gy — точка на земле под ним (у стены дуло не выходит за неё)
// fam — что стоит в гнезде фонаря: tlight или laser. c.lamp — фонарь есть и на стволе без гнезда (враги на «Осаде»)
const gunLight = c => c.weapon ? c.weapon.mods && c.weapon.mods.light ? ITEMS[c.weapon.mods.light].fam : c.lamp ? 'tlight' : '' : '';
function gunTorch(p, sx, sy, fam = 'tlight') {
  const w = p.weapon; if (gunLight(p) !== fam) return null;
  const c = Math.cos(p.aim), s = Math.sin(p.aim), ps = gunPose(w, p.aim, p.raise), m = ps.muz - recoilOf(p), k = Math.min(m, Math.max(0, rayDist(p.x, p.y, c, s, m + 1) - 1));
  return { x: p.x - sx + c * m, y: p.y - sy - GUN_Y - ps.up + s * m, gx: p.x + c * k, gy: p.y + s * k };
}
// веер лучей от точки (x, y) на экране, стены проверяются от (gx, gy) на земле
function beamRays(x, y, gx, gy, aim, half, len) {
  const out = [];
  for (let i = 0; i <= 120; i++) {
    const a = aim - half + 2 * half * i / 120, c = Math.cos(a), s = Math.sin(a), d = rayDist(gx, gy, c, s, len), e = d < len ? d + 5 : len; // подсветить край препятствия
    out.push([x + c * e, y + s * e]);
  }
  return out;
}
// пучок из ствола на своём холсте: вдоль луча гаснет к концу, поперёк — яркая середина и мягкий край
const bcv = cnv(VW, VH), bctx = bcv.getContext('2d');
function drawBeam(t, rays, aim, half, len, box) { // box — [x, y, ш, в], где считать пучок; без него весь кадр
  const g = bctx, [bx, by, bw, bh] = box || [0, 0, VW, VH], nx = -Math.sin(aim) * 1.2, ny = Math.cos(aim) * 1.2; // ширина стекла
  g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip();
  g.globalCompositeOperation = 'source-over'; g.clearRect(bx, by, bw, bh);
  const f = g.createRadialGradient(t.x, t.y, 0, t.x, t.y, len); f.addColorStop(0, 'rgba(255,240,205,1)'); f.addColorStop(0.55, 'rgba(255,240,205,.8)'); f.addColorStop(1, 'rgba(255,240,205,0)');
  g.fillStyle = f; g.beginPath(); g.moveTo(t.x - nx, t.y - ny); for (const [x, y] of rays) g.lineTo(x, y); g.lineTo(t.x + nx, t.y + ny); g.closePath(); g.fill();
  // центр веера чуть позади стекла, чтобы у самого дула пучок не сходился в точку
  const w = half / Math.PI, q = g.createConicGradient(aim - half, t.x - Math.cos(aim) * 3, t.y - Math.sin(aim) * 3);
  for (const [u, v] of [[0, 0], [0.12, 0.2], [0.26, 0.5], [0.4, 0.95], [0.6, 0.95], [0.74, 0.5], [0.88, 0.2], [1, 0]]) q.addColorStop(u * w, `rgba(0,0,0,${v})`);
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = q; g.fillRect(bx, by, bw, bh); g.restore();
}
// часть кадра, которую занимает пучок; null — он весь за краем. На «Осаде» фонарей десяток, считать каждый во весь кадр дорого
function beamBox(t, rays) {
  let x0 = t.x, y0 = t.y, x1 = t.x, y1 = t.y; for (const [x, y] of rays) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2); x1 = Math.min(VW, Math.ceil(x1) + 2); y1 = Math.min(VH, Math.ceil(y1) + 2);
  return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
}
// фонари врагов и своих: все пучки собираются на одном холсте. Свет виден издалека, но не за стеной: только там, куда достаёт взгляд героя
const acv = cnv(VW, VH), actx = acv.getContext('2d');
function otherTorches(sx, sy) {
  const p = S.player, out = [];
  for (const c of [...S.enemies, ...(S.allies || []), S.friend]) {
    if (!c || c.dead || !c.weapon) continue;
    const len = 160 * (c.lamp ? ITEMS.tlight.cone : modStat(c.weapon, 'cone')), x = c.x - sx, y = c.y - sy; if (x < -len || y < -len || x > VW + len || y > VH + len) continue;
    const t = gunTorch(c, sx, sy); if (!t || S.m.houses && !p.dead && roofed(c.x, c.y) && !seen(c)) continue;
    out.push(Object.assign(t, { c, len, lens: p.dead || los(S.m, p.x, p.y - 4, c.x, c.y - 4) }));
  }
  if (!out.length) return out;
  const g = actx; if (acv.width !== lcv.width || acv.height !== lcv.height) { acv.width = lcv.width; acv.height = lcv.height; }
  g.clearRect(0, 0, VW, VH); g.save();
  if (!p.dead) {
    const R = S.fogEv ? 260 : Math.hypot(VW, VH); g.beginPath();
    for (let i = 0; i < 480; i++) { const a = i / 480 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), d = rayDist(p.x, p.y - 4, c, q, R) + 10; g.lineTo(p.x - sx + c * d, p.y - 4 - sy + q * d); }
    g.closePath(); g.clip();
  }
  for (const t of out) { const half = 0.42 * (1 + (t.len / 160 - 1) * 0.4); const rays = beamRays(t.x, t.y, t.gx, t.gy, t.c.aim, half, t.len), b = beamBox(t, rays); if (b) { drawBeam(t, rays, t.c.aim, half, t.len, b); g.drawImage(bcv, ...b, ...b); } }
  g.restore();
  // дома с крышами (src/houses.js): свет с земли не ложится на картинку крыши и фасада
  g.globalCompositeOperation = 'destination-out';
  for (const q of S.m.houses || []) { const F = q.fl * FLOOR_H; g.fillStyle = `rgba(0,0,0,${1 - (q.cut || 0)})`; g.fillRect(q.x * T - sx, q.y * T - F - sy, q.w * T, q.h * T + F); }
  g.globalCompositeOperation = 'source-over'; return out;
}
// ЛЦУ: красная линия от дула туда, куда летят пули (через прицел), до стены или до человека; там точка
const LASER = 420; // дальше луч уже не виден
function drawLaser(c, sx, sy) {
  const t = gunTorch(c, sx, sy, 'laser'); if (!t) return;
  const p = S.player, own = c === p, ca = Math.cos(c.aim), sa = Math.sin(c.aim), R = own && S.fogEv ? 170 : LASER;
  if (!own && (t.x < -R || t.y < -R || t.x > VW + R || t.y > VH + R || S.m.houses && !p.dead && roofed(c.x, c.y) && !seen(c))) return;
  const k = (t.gx - c.x) * ca + (t.gy - c.y) * sa, over = c.roof || own && S.sn; // с крыши луч, как и пули, идёт поверх стен
  let d = over ? R : k + rayDist(t.gx, t.gy, ca, sa, R), hit = d < k + R - 1 && !over;
  for (const e of c.team === 0 ? S.enemies : [p, ...(S.allies || []), S.friend]) {
    if (!e || e === c || e.dead || e.hide || own && !seen(e)) continue;
    const u = (e.x - c.x) * ca + (e.y - c.y) * sa; if (u > k && u < d && Math.abs((e.x - c.x) * sa - (e.y - c.y) * ca) < 6) { d = u; hit = true; }
  }
  const ex = c.x - sx + ca * d, ey = c.y - sy - GUN_Y + sa * d, L = Math.hypot(ex - t.x, ey - t.y); if (L < 3 || d <= k) return;
  // чужой луч виден только там, куда достаёт взгляд героя, и не поверх крыш
  const see = u => { if (own || p.dead) return true; const x = c.x + ca * u, y = c.y + sa * u; return (!S.fogEv || Math.hypot(x - p.x, y - p.y) < 260) && los(S.m, p.x, p.y - 4, x, y - 4) && !(S.m.houses || []).some(q => (q.cut || 0) < .5 && x > q.x * T && x < (q.x + q.w) * T && y - GUN_Y > q.y * T - q.fl * FLOOR_H && y - GUN_Y < (q.y + q.h) * T); };
  const g = ctx, n = own || p.dead ? 1 : Math.ceil(L / 8); g.save(); g.beginPath();
  for (let i = 0, on = false; i < n; i++) { const a = i / n, b = (i + 1) / n, v = see(k + (d - k) * (a + b) / 2); if (v) { if (!on) g.moveTo(t.x + (ex - t.x) * a, t.y + (ey - t.y) * a); g.lineTo(t.x + (ex - t.x) * b, t.y + (ey - t.y) * b); } on = v; }
  const ink = (col, a) => { const q = g.createLinearGradient(t.x, t.y, t.x + (ex - t.x) * R / L, t.y + (ey - t.y) * R / L); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(.6, `rgba(${col},${a * .7})`); q.addColorStop(1, `rgba(${col},0)`); return q; };
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = ink('255,30,20', .3); g.lineWidth = 2; g.stroke();
  g.globalCompositeOperation = 'source-over'; g.strokeStyle = ink('255,58,44', .9); g.lineWidth = .67; g.stroke();
  if (hit && see(d - 2)) { const q = g.createRadialGradient(ex, ey, 0, ex, ey, 5); q.addColorStop(0, 'rgba(255,90,70,.9)'); q.addColorStop(.35, 'rgba(255,40,28,.55)'); q.addColorStop(1, 'rgba(255,30,20,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(ex - 5, ey - 5, 10, 10); g.fillStyle = '#ffd0c4'; g.fillRect(ex - .5, ey - .5, 1, 1); }
  g.restore();
}
function drawLasers(sx, sy) {
  if (S.chase) return; const p = S.player; // в джипе, за пулемётом поезда и в кузове своего ствола в руках нет
  for (const c of [...S.enemies, ...(S.allies || []), S.friend]) if (c && !c.dead && !c.hide) drawLaser(c, sx, sy);
  if (!p.dead && !(S.train && S.train.gun) && !(S.final && S.final.ride)) drawLaser(p, sx, sy);
}
function renderLights(sx, sy) {
  const bolt = stormLight(), a = S.ambient * (1 - bolt * .85); // молния на миг прогоняет темноту
  lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, VW, VH);
  lctx.fillStyle = `rgba(${S.tint || '5,9,20'},${a})`; lctx.fillRect(0, 0, VW, VH);
  lctx.globalCompositeOperation = 'destination-out';
  const hole = (g2, x, y, r, s, col) => { const g = g2.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col ? `rgba(${col},${s})` : `rgba(0,0,0,${s})`); g.addColorStop(1, col ? `rgba(${col},0)` : 'rgba(0,0,0,0)'); g2.fillStyle = g; g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.fill(); };
  const vis = l => l.x - sx > -l.r && l.x - sx < VW + l.r && l.y - sy > -l.r && l.y - sy < VH + l.r;
  for (const l of S.lights) if (vis(l)) { lightClip(lctx, l, sx, sy); hole(lctx, l.x - sx, l.y - sy, l.r * (l.flick ? 0.9 + Math.random() * 0.1 : 1), 1); lctx.restore(); }
  for (const q of S.parts) if (q.k === 'flash' && !(S.m.houses && roofed(q.x, q.y))) hole(lctx, q.x - sx, q.y - sy, q.lr, 0.9);
  const p = S.player, torch = p.dead ? null : gunTorch(p, sx, sy);
  const others = otherTorches(sx, sy); if (others.length) lctx.drawImage(acv, 0, 0); // до луча героя: холст пучка у них общий
  if (!p.dead) {
    const px = p.x - sx, py = p.y - 8 - sy;
    hole(lctx, px, py, 36, 0.75);
    if (S.kind !== 'base' || torch) {
      const cone = modStat(p.weapon, 'cone') * (SAVE.helmet && ITEMS[SAVE.helmet.id].cone || 1), LEN = 160 * cone, HALF = 0.42 * (1 + (cone - 1) * 0.4);
      const g = lctx.createRadialGradient(px, py, 4, px, py, LEN); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(0.7, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      // конус обрывается о стену (заборы свет пропускают, как и пули)
      if (torch) { drawBeam(torch, beamRays(torch.x, torch.y, torch.gx, torch.gy, p.aim, HALF, LEN), p.aim, HALF, LEN); lctx.drawImage(bcv, 0, 0); }
      else {
        lctx.fillStyle = g; lctx.beginPath(); lctx.moveTo(px, py);
        for (const [x, y] of beamRays(px, py, p.x, p.y, p.aim, HALF, LEN)) lctx.lineTo(x, y);
        lctx.closePath(); lctx.fill();
      }
      if (S.m.houses) houseLight(lctx, sx, sy, g, LEN, HALF);
    }
  } else if (S.m.houses) houseLight(lctx, sx, sy);
  if (S.chase) chaseBeams(lctx, sx, sy, true);
  if (S.m.wagon) wagonFog(S.m.wagon, lctx, sx, sy); if (S.train) trainWallFog(lctx, sx, sy, true);
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lcv, 0, 0); stormFlash(bolt);
  ctx.globalCompositeOperation = 'lighter';
  for (const l of S.lights) if (vis(l)) { lightClip(ctx, l, sx, sy); hole(ctx, l.x - sx, l.y - sy, l.r * 0.7, 0.2 * (l.flick ? 0.8 + Math.random() * 0.4 : 1), l.c); ctx.restore(); }
  for (const q of S.parts) if (q.k === 'flash' && !(S.m.houses && roofed(q.x, q.y))) hole(ctx, q.x - sx, q.y - sy, q.lr * 0.75, 0.4, '255,180,80');
  if (S.chase) chaseBeams(ctx, sx, sy);
  const lens = t => { hole(ctx, t.x, t.y, 7, 0.7, '255,244,215'); hole(ctx, t.x, t.y, 2, 1, '255,255,245'); };
  if (others.length) { ctx.globalAlpha = 0.2 + 0.3 * a; ctx.drawImage(acv, 0, 0); ctx.globalAlpha = 1; for (const t of others) if (t.lens) lens(t); }
  if (torch) { ctx.globalAlpha = 0.2 + 0.3 * a; ctx.drawImage(bcv, 0, 0); ctx.globalAlpha = 1; lens(torch); } // сам пучок и горящее стекло: днём бледнее
  ctx.globalCompositeOperation = 'source-over'; drawLasers(sx, sy);
}
// метры и направление маркера — от персонажа, а не от центра экрана: у края карты камера стоит, а персонаж идёт
const PX_M = 12.8; // точек мира в метре: герой 23 точки = 1,8 м
function arrowTo(wx, wy, sx, sy, col, label) {
  const x = wx - sx, y = wy - sy - 14;
  if (x > 8 && x < VW - 8 && y > 8 && y < VH - 8) {
    const b = Math.sin(S.t * 4) * 2 | 0; ctx.fillStyle = col;
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 3 + i, y - 8 + i + b, 7 - i * 2, 1);
    return;
  }
  const p = S.player, top = S.heli ? Math.round(VH * (TOUCH ? 0.26 : 0.16)) : 14, cx = clamp(p.x - sx, 14, VW - 14), cy = clamp(p.y - sy - 14, top, VH - 14), a = Math.atan2(y - cy, x - cx);
  // луч от персонажа до рамки в 14 точках от края экрана (в бою с вертолётом сверху полоса босса)
  const kx = ((Math.cos(a) > 0 ? VW - 14 : 14) - cx) / (Math.cos(a) || 1e-9), ky = ((Math.sin(a) > 0 ? VH - 14 : top) - cy) / (Math.sin(a) || 1e-9), k = Math.min(kx, ky);
  const ax = cx + Math.cos(a) * k, ay = cy + Math.sin(a) * k;
  // стрелка поворачивается попиксельно, чтобы не было сглаживания
  const c = Math.cos(a), s = Math.sin(a); ctx.fillStyle = col;
  for (let i = 0; i < 5; i++) for (let j = -4 + i; j <= 4 - i; j++) ctx.fillRect(Math.round(ax - i * c - j * s), Math.round(ay - i * s + j * c), 1, 1);
  pxText(label || Math.round(Math.hypot(wx - p.x, wy - p.y) / PX_M) + 'м', Math.round(ax - c * 14), Math.round(ay - s * 12) - 2, col);
}
// пиксельный шрифт 3×5 для цифр и «м»: canvas-текст на 480×270 всегда размыт
function pxText(t, cx, y, col) {
  const ch = [...String(t)].filter(k => GLYPH[k]), x0 = cx - (ch.length * 4 - 1 >> 1);
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x0 - 1, y - 1, ch.length * 4 + 1, 7);
  ctx.fillStyle = col; ch.forEach((k, n) => drawGlyph(k, x0 + n * 4, y));
}
// «КРИТ»: буквам нужно больше трёх пикселей, иначе И не читается
const CRIT = ['#..#.###..#...#.#####', '#.#..#..#.#..##...#..', '##...###..#.#.#...#..', '#.#..#....##..#...#..', '#..#.#....#...#...#..'];
function critText(cx, y) {
  const x0 = cx - 10; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x0 - 1, y - 1, 23, 7);
  ctx.fillStyle = '#ffd23a'; CRIT.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === '#') ctx.fillRect(x0 + c, y + r, 1, 1); });
}
function drawGlyph(k, x, y) { const g = GLYPH[k]; for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r] >> (2 - c) & 1) ctx.fillRect(x + c, y + r, 1, 1); }
const GLYPH = { 0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7], 'м': [0, 5, 7, 5, 5] };
function drawMarkers(sx, sy) {
  if (screenOn || S.player.dead) return;
  const t = objectiveTarget(); if (t) arrowTo(t.x, t.y, sx, sy, '#e3b341');
  if (S.kind === 'base') { baseMarks(sx, sy); rangeMarks(sx, sy); }
  if (S.final) finalMarks(sx, sy); if (S.siege) siegeMarks(sx, sy); if (S.chase) chaseMarks(sx, sy); if (S.heli) heliMarks(sx, sy); if (S.train) trainMarks(sx, sy); if (S.cap) capMarks(sx, sy); if (S.sn) snMarks(sx, sy); if (S.grom) gromMarks(sx, sy); if (S.fl) heightMarks(sx, sy); if (S.ff) ffMarks(sx, sy); if (S.cv) cvMarks(sx, sy);
  if (S.rr) rrMarks(sx, sy);
  if (jeepOn()) arrowTo(S.jeep.x, S.jeep.y - 12, sx, sy, '#6fd36f'); else if (S.kind === 'raid') for (const e of S.m.extracts) arrowTo(e.x, e.y, sx, sy, e.cost ? '#e3b341' : '#6fd36f');
  if (S.kind === 'raid') for (const o of S.m.objs) if (o.interact === 'quest') arrowTo(o.x, o.y, sx, sy, '#c89aff');
  if (S.trap && S.trap.stage < 2) arrowTo(S.trap.o.x, S.trap.o.y, sx, sy, '#c89aff');
  if (S.prey && !S.prey.dead) arrowTo(S.prey.x, S.prey.y, sx, sy, '#c89aff');
  if (S.hold) arrowTo(S.hold.o.x, S.hold.o.y, sx, sy, '#c89aff');
  if (S.drop && !S.drop.searched) arrowTo(S.drop.x, S.drop.y, sx, sy, '#ff5a4a');
  if (S.storyCont && S.storyCont.items.some(i => ITEMS[i.id].type === 'quest')) arrowTo(S.storyCont.x, S.storyCont.y, sx, sy, '#4ac8ff');
}
function drawCrosshair() {
  if (!touchCross()) return;
  const p = S.player, w = p.weapon && WEAPONS[p.weapon.id], g = 3 + (w ? playerSpread(w) * 60 : 2) | 0, x = aimX() | 0, y = aimY() | 0;
  const hd = w && S.kind !== 'base' && !p.dead && headUnder(aimX() + S.cx, aimY() + S.cy);
  ctx.fillStyle = hd && seen(hd) ? '#ffd23a' : S.kind === 'base' && !inRange() ? '#8f876c' : '#efe6c4';
  ctx.fillRect(x - g - 3, y, 3, 1); ctx.fillRect(x + g + 1, y, 3, 1); ctx.fillRect(x, y - g - 3, 1, 3); ctx.fillRect(x, y + g + 1, 1, 3); ctx.fillRect(x, y, 1, 1);
  if (S.hitT > 0) { ctx.fillStyle = S.hitHead ? '#ffd23a' : '#ff5a4a'; for (let i = 2; i < (S.hitHead ? 7 : 5); i++) { ctx.fillRect(x - i, y - i, 1, 1); ctx.fillRect(x + i, y - i, 1, 1); ctx.fillRect(x - i, y + i, 1, 1); ctx.fillRect(x + i, y + i, 1, 1); } }
}

// ---------- Оптика ----------
// Прицел с полем scope: пока герой целится, камера отъезжает, а на месте перекрестия — круг с приближением.
// В круге увеличен уже готовый кадр, поэтому в нём видно ровно то, что видит герой: туман, крыши и темнота остаются на месте.
const SCOPE_OUT = 1.5; // во сколько раз больше карты в кадре
const scopeOf = p => p.weapon ? modStat(p.weapon, 'scope') : 1; // 1 — оптики нет
function scopeView(dt) {
  const p = S.player, to = !p.dead && scopeOf(p) > 1 ? p.raise : 0, k = S.scope = (S.scope || 0) + clamp(to - (S.scope || 0), -dt * 5, 1);
  if (k) S.scopeX = scopeOf(p) > 1 ? scopeOf(p) : S.scopeX; // сменил ствол — круг закрывается с прежним увеличением
  zoomTo(1 + (SCOPE_OUT - 1) * k * k * (3 - 2 * k));
}
function drawScope() {
  const p = S.player, w = p.weapon && WEAPONS[p.weapon.id], x = mouse.x, y = mouse.y, u = 1 / DN, k = Math.min(1, (S.scope - 0.35) / 0.5);
  const R = Math.min(VW, VH) * 0.23 * (0.55 + 0.45 * k), M = 1 + (S.scopeX * zoom - 1) * k, q = R / M; // q — сколько карты от центра до края круга
  S.lens = { x, y, R, M, q };
  const wx = x + S.cx, wy = y + S.cy, hd = w && S.kind !== 'base' && !p.dead && headUnder(wx, wy), hot = hd && seen(hd);
  ctx.save(); ctx.globalAlpha = k; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.clip();
  // за край кадра не вылезаем: у холста там чужие точки
  const l = Math.max(0, x - q), t = Math.max(0, y - q), r = Math.min(VW, x + q), b = Math.min(VH, y + q);
  ctx.drawImage(cv, l * DN, t * DN, (r - l) * DN, (b - t) * DN, x + (l - x) * M, y + (t - y) * M, (r - l) * M, (b - t) * M);
  const g = ctx.createRadialGradient(x, y, R * 0.72, x, y, R); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.8)'); ctx.fillStyle = g; ctx.fillRect(x - R, y - R, R * 2, R * 2);
  // сетка: просвет между линиями — настоящий разброс на этом расстоянии
  const gap = clamp((w ? playerSpread(w) : 0) * Math.hypot(wx - p.x, wy - p.y + GUN_Y) * M, 7, R * 0.7), bar = (c, o) => { ctx.fillStyle = c; const h = 2 * u + o * 2, L = R - gap;
    ctx.fillRect(x - R, y - h / 2, L, h); ctx.fillRect(x + gap, y - h / 2, L, h); ctx.fillRect(x - h / 2, y + gap, h, L); ctx.fillRect(x - h / 2, y - R, h, L);
    for (let i = 1; i < 5; i++) { const s = gap + i * (R - gap) / 6, a = i % 2 ? 2 : 3.5; for (const e of [-1, 1]) ctx.fillRect(x + e * s - h / 2, y - a - o, h, a * 2 + o * 2); } };
  bar('rgba(235,235,220,.28)', u); bar('#0c0d0e', 0);
  ctx.strokeStyle = hot ? '#ffd23a' : '#ff4a2e'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(x - 4, y + 5); ctx.lineTo(x, y); ctx.lineTo(x + 4, y + 5); ctx.stroke(); // «галочка» ПСО: пуля идёт в остриё
  if (S.hitT > 0) { ctx.strokeStyle = S.hitHead ? '#ffd23a' : '#ff5a4a'; ctx.beginPath(); const n = S.hitHead ? 13 : 10; for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(x + i * 5, y + j * 5); ctx.lineTo(x + i * n, y + j * n); } ctx.stroke(); }
  ctx.restore(); ctx.save(); ctx.globalAlpha = k;
  for (const [c, lw, rr] of [['#08090a', 5, R + 1], ['#33383a', 1.5, R + 2], ['rgba(190,200,200,.35)', u, R + 3.2]]) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.stroke(); }
  ctx.restore();
}

// ---------- HUD ----------
function log(text, cls = '') {
  text = forTouch(text);
  if (cls === 'radio') { radioPop(text); return; }
  const d = document.createElement('div'); d.className = 'msg ' + cls; d.textContent = text; $('log').prepend(d);
  while ($('log').children.length > 6) $('log').lastChild.remove();
  setTimeout(() => d.classList.add('fade'), 6000); setTimeout(() => d.remove(), 7000);
}
// над головой того, кто виден в круге прицела, — с учётом приближения
function headCss(c, up) {
  const l = S.lens, x = c.x - S.cx, y = c.y - S.cy; if (!l || Math.hypot(x - l.x, y - 12 - l.y) > l.q) return toCss(c.x, c.y - up);
  return toCss(S.cx + l.x + (x - l.x) * l.M, S.cy + Math.max(l.y - l.R, l.y + (y - 22 - l.y) * l.M) - up + 22);
}
function toCss(wx, wy) { const k = scale / zoom / UI; return { x: (wx - S.cx) * k, y: (wy - S.cy) * k }; }
function updateHUD(it) {
  if (screenOn) return;
  const p = S.player, w = p.weapon;
  const ot = forTouch(objectiveText()); if ($('objText').textContent !== ot) { $('objText').textContent = ot; $('hud').style.setProperty('--objH', $('obj').offsetHeight + 'px'); }
  const hpK = S.chase ? S.chase.J.hp / S.chase.J.max : p.hp / p.max; // в погоне полоска показывает джип
  $('hpN').textContent = S.chase ? `Джип ${Math.max(0, Math.ceil(hpK * 100))}%` : Math.max(0, Math.ceil(p.hp)) + '/' + p.max;
  $('hpB').style.width = clamp(hpK * 100, 0, 100) + '%';
  $('hpB').className = hpK < 0.3 ? 'low' : '';
  $('stB').style.width = clamp(p.stam / stamMax() * 100, 0, 100) + '%';
  $('bleed').classList.toggle('hidden', !p.bleed);
  $('leg').classList.toggle('hidden', !p.leg); $('arm').classList.toggle('hidden', !p.arm);
  $('needs').innerHTML = S.kind === 'raid' ? `<span class="${p.food < 20 ? 'bad' : ''}">Еда ${Math.ceil(p.food)}</span> · <span class="${p.water < 20 ? 'bad' : ''}">Вода ${Math.ceil(p.water)}</span> · <span class="${p.over > 1 ? 'bad' : ''}">${p.over > 1.5 ? 'ПЕРЕГРУЗ ' : ''}${Math.round(carryKg())}/${kgMax()}кг</span>` : '';
  // панель быстрых клавиш
  const slot = (k, id, txt, on, src = ICON[id]) => `<div class="hk${on ? ' on' : ''}${id ? '' : ' off'}${WEAPONS[id] ? ' w' : ''}" title="${txt}">${id ? `<img src="${src}"${isHD(id) ? ' class="hd"' : ''}>` : ''}<span>${id && /×/.test(txt) ? txt.replace(/.*×/, '×') : ''}</span><b>[${k}]</b></div>`;
  const wp = SAVE.weapon, sl = SAVE.sling, ps = SAVE.pistol, nMed = invCount(SAVE.backpack, 'medkit'), nNade = invCount(SAVE.backpack, 'grenade'), nBand = invCount(SAVE.backpack, 'bandage');
  const hb = (S.chase ? '' : slot('1', wp && wp.id, wp ? ITEMS[wp.id].name : 'пусто', SAVE.hand === 'weapon' && wp, wp && iconOf(wp)) + slot('2', sl && sl.id, sl ? ITEMS[sl.id].name : 'пусто', SAVE.hand === 'sling' && sl, sl && iconOf(sl)) + slot('3', ps && ps.id, ps ? ITEMS[ps.id].name : 'пусто', SAVE.hand === 'pistol' && ps, ps && iconOf(ps))
    + '<i></i>') + (S.chase ? '' : slot('4', nMed && 'medkit', 'Аптечка ×' + nMed) + slot('H', nBand && 'bandage', 'Бинт ×' + nBand) + '<i></i>') + slot('X', S.kind !== 'base' && nNade && 'grenade', 'Граната ×' + nNade);
  if ($('hotbar').dataset.h !== hb) { $('hotbar').innerHTML = hb; $('hotbar').dataset.h = hb; }
  for (const b of S.bubbles) {
    if (!b.el) { b.el = document.createElement('div'); b.el.className = 'bubble' + (b.boss ? ' boss' : ''); b.el.textContent = b.text; $('hud').prepend(b.el); } // под панелями: реплика не закрывает задачу
    const c = headCss(b.c, 28), w = b.el.offsetWidth, px = v => Math.round(v * UI * devicePixelRatio) / UI / devicePixelRatio; // по целым точкам экрана, чтобы буквы не дрожали на ходу
    const x = c.x - w / 2, seen = c.x > 0 && c.x < uiW(); // говорящий на экране — реплика видна целиком; за экраном её не подтягиваем
    b.el.style.left = px(seen ? clamp(x, 6, Math.max(6, uiW() - w - 6)) : x) + 'px'; b.el.style.top = px(c.y - b.el.offsetHeight) + 'px'; b.el.style.opacity = Math.min(1, b.t * 2);
  }
  const gun = S.train && S.train.gun; $('gunN').textContent = gun ? 'Орудие' : w ? nameOf(w) : 'Без оружия';
  const gi = w && !gun ? iconOf(w) : ''; $('gunI').style.visibility = gun ? 'hidden' : ''; if ($('gunI').getAttribute('src') !== gi) $('gunI').setAttribute('src', gi);
  $('mag').textContent = w ? (p.reload > 0 ? '··' : inRange() ? rangeMag(w) : w.mag) : '-';
  $('res').textContent = w ? (inRange() || gun ? '∞' : w && w.id === 'rpg' && !S.chase ? '0' : w && w.id === 'flame' ? '100' : w && (WEAPONS[w.id].belt || S.sn || S.rr || S.final && S.final.gun) ? '∞' : invCount(SAVE.backpack, ammoOf(w))) : '-';
  stationBar();
  const vt = panel && $('panel').querySelector('.vit'); if (vt) { const h = vitHTML(); if (vt.dataset.h !== h) { vt.innerHTML = h; vt.dataset.h = h; } }
  $('gunS').textContent = (gun ? 'Снаряды · ОДИН' : w ? `${ITEMS[ammoOf(w)].name} · ${WEAPONS[w.id].auto ? 'АВТО' : 'ОДИН'}` : '') + '';
  $('loc').textContent = S.kind === 'raid' ? `${S.m.name} · ${S.m.tod}` : S.kind === 'base' ? `База · ${SAVE.money || 0} ₽` : S.m.name;
  $('tmr').textContent = S.kind === 'raid' && !S.siege && !S.chase && !S.heli && !S.sn && !S.ff && !S.rr ? `${Math.floor(S.timer / 60)}:${String(Math.floor(S.timer % 60)).padStart(2, '0')}` : '';
  heliBarTick(); updateBrief(); drawTut(); radioDodge(); touchHUD(it);
  const ex = S.extractT > 0 && !p.dead, tc = ex ? null : bigClock(); $('ext').classList.toggle('hidden', !ex && !tc); $('ext').firstElementChild.textContent = tc ? tc[0] : 'ЭВАКУАЦИЯ';
  if (tc) { $('extT').textContent = Math.max(0, tc[1]).toFixed(1); $('extB').style.width = clamp(tc[2] * 100, 0, 100) + '%'; $('extN').textContent = tc[3]; }
  if (ex) {
    $('extT').textContent = Math.max(0, EXTRACT_T - S.extractT).toFixed(1); $('extB').style.width = clamp(S.extractT / EXTRACT_T * 100, 0, 100) + '%';
    $('extN').textContent = `${S.extractAt.name} · не выходи из зоны`;
  }
  const pr = $('prompt'), pg = $('prog');
  if (it && !panel && !S.search && !p.dead && (it.kind !== 'snded' || TOUCH || S.sn.tip < 14) && (TOUCH || S.chase || S.heli || S.ff || !radioHeld())) { const c = toCss(p.x, p.y - 30); pr.textContent = forTouch(promptText(it)); pr.style.left = c.x + 'px'; pr.style.top = c.y + 'px'; pr.classList.remove('hidden'); }
  else pr.classList.add('hidden');
  const job = S.search || S.heal || (p.reload > 0 && w ? { t: p.reloadDur - p.reload, dur: p.reloadDur, label: 'Перезарядка' } : null);
  if (job) {
    const c = toCss(p.x, p.y - 30);
    pg.style.left = c.x + 'px'; pg.style.top = c.y + 'px'; pg.classList.remove('hidden');
    pg.firstChild.style.width = clamp(job.t / job.dur * 100, 0, 100) + '%';
    pg.lastChild.textContent = S.search ? S.search.label || 'Обыск…' : S.heal ? ITEMS[S.heal.id].name + '…' : job.label;
  } else pg.classList.add('hidden');
  const low = hpK < 0.3 && !p.dead ? 0.25 + Math.sin(S.t * 5) * 0.1 : 0;
  $('fx').style.boxShadow = `inset 0 0 ${60 + S.flash * 120}px rgba(160,20,10,${Math.max(S.flash, low)})`;
}

// ---------- Ввод и размер ----------
function resize() {
  // целый масштаб в физических пикселях (учёт масштаба Windows 125%/150%), иначе пиксели разной ширины и мыло
  // кадр на весь экран: масштаб — по меньшей стороне относительно 480x270, лишнее окно показывает больше карты
  const dpr = devicePixelRatio || 1, [iw, ih] = TOUCH ? touchSize() : [innerWidth, innerHeight], W = iw * dpr, H = ih * dpr, fit = Math.min(W / 480, H / 270);
  const k = TOUCH ? Math.max(Math.round(fit), Math.ceil(dpr * 1.25)) : Math.max(1, Math.floor(fit)); // на телефоне лучше меньше карты, чем мелкие люди: в низком окне Safari тоже
  VW = VW1 = Math.ceil(W / k); VH = VH1 = Math.ceil(H / k); scale = k / dpr; zoom = 1; // если открыта оптика, следующий кадр отодвинет камеру снова
  // DN — точек холста на пиксель мира: наименьший делитель масштаба, чтобы оружие в руках было чётче, а пиксели оставались ровными
  DN = 1; for (let d = 2; d <= k; d++) if (k % d === 0) { DN = d; break; }
  if (TC.lite) DN = 1; // слабый телефон: холст вчетверо меньше
  canvasSize(VW, VH);
}
function canvasSize(w, h) {
  for (const c of [lcv, fcv, bcv]) { c.width = w; c.height = h; }
  cv.width = w * DN; cv.height = h * DN; ctx0.setTransform(DN, 0, 0, DN, 0, 0);
  ctx0.imageSmoothingEnabled = false;
  cv.style.left = cv.style.top = '0px'; cssSize();
}
function cssSize() { const k = scale / zoom / DN; cv.style.width = cv.width * k + 'px'; cv.style.height = cv.height * k + 'px'; cv.style.imageRendering = zoom > 1 ? 'auto' : ''; } // дробный масштаб без сглаживания даёт точки разной ширины
// Камера отъезжает: в кадр входит больше карты. Холст сразу берётся под самый дальний вид и меняется только его размер на странице.
// Точка карты под курсором остаётся на месте: смещение указателя держит её и тает, пока мышь движется.
let zoom = 1, VW1, VH1;
const ptr0 = { x: innerWidth / 2, y: innerHeight / 2 }, ptrOff = { x: 0, y: 0 };
function zoomTo(z) {
  if (z === zoom) return;
  const w = Math.ceil(VW1 * z), h = Math.ceil(VH1 * z), dx = (w - VW) / 2, dy = (h - VH) / 2, was = zoom;
  VW = w; VH = h; zoom = z; S.cam.x -= dx; S.cam.y -= dy;
  holdPoint(mouse.x + dx, mouse.y + dy);
  if (was === 1) canvasSize(Math.ceil(VW1 * SCOPE_OUT), Math.ceil(VH1 * SCOPE_OUT)); else if (z === 1) canvasSize(VW, VH); else cssSize();
}
function holdPoint(x, y) { const k = scale / zoom; mouse.x = clamp(x, 0, VW - 1); mouse.y = clamp(y, 0, VH - 1); ptrOff.x = mouse.x * k - ptr0.x; ptrOff.y = mouse.y * k - ptr0.y; }
function pointTo(x, y) {
  const f = S && S.ui ? 0 : Math.exp(-Math.hypot(x - ptr0.x, y - ptr0.y) / (innerWidth * 0.2)), k = scale / zoom; ptr0.x = x; ptr0.y = y; ptrOff.x *= f; ptrOff.y *= f;
  mouse.x = clamp((x + ptrOff.x) / k, 0, VW - 1); mouse.y = clamp((y + ptrOff.y) / k, 0, VH - 1);
}
addEventListener('resize', resize); resize();
$('tut').addEventListener('click', e => { if (e.target.closest('[data-skip]')) tutStop(); });
$('setBtn').addEventListener('click', e => { e.currentTarget.blur(); openSettings(); });
addEventListener('mousemove', e => pointTo(e.clientX, e.clientY));
cv.addEventListener('mousedown', e => { if (e.button === 0) { mouse.down = true; mouse.pressed = true; SFX.init(); } if (e.button === 2) mouse.aim = true; });
addEventListener('mouseup', e => { if (e.button === 0) mouse.down = false; if (e.button === 2) mouse.aim = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = mouse.aim = false; });
addEventListener('keydown', e => {
  if (e.target.id === 'nick') { if (['Enter', 'NumpadEnter', 'Escape', 'Tab'].includes(e.code)) { e.preventDefault(); e.target.blur(); } return; } // пишут имя ствола: буквы не должны закрывать окно
  if (e.code === 'Tab' || e.code === 'F1') e.preventDefault();
  if (ctrlNext && !e.repeat && ['Enter', 'Space', 'Escape', 'F1'].includes(e.code)) { e.preventDefault(); closeControls(); return; }
  if (drag && drag.el) { if (e.code === 'KeyR') { e.preventDefault(); if (!e.repeat) dragTurn(); return; } if (e.code === 'Escape') { dragEnd(); return; } }
  if (rewardW && screenOn && document.querySelector('.rwd')) { if (['Enter', 'NumpadEnter', 'Space', 'Escape', 'KeyE'].includes(e.code)) { e.preventDefault(); if (!e.repeat) rewardOk(); } return; }
  // итоги рейда: E или Esc — на базу. Первые полсекунды не считаются: E могли нажать ещё в рейде
  const home = screenOn && !ctrlNext && ['KeyE', 'Escape'].includes(e.code) && document.querySelector('#screen .box > button[data-a=tobase]:not(.alt)');
  if (home) { e.preventDefault(); if (!e.repeat && performance.now() - screenAt > 500) act('tobase'); return; }
  if (questComicNext) { if (['Enter', 'NumpadEnter', 'Space', 'ArrowRight', 'Escape', 'KeyE'].includes(e.code)) { e.preventDefault(); if (!e.repeat) questComicClose(); } return; }
  if (comicI >= 0) {
    if (['Enter', 'NumpadEnter', 'Space', 'ArrowRight', 'Escape'].includes(e.code)) { e.preventDefault(); if (!e.repeat) { if (e.code === 'Escape') act('comicskip'); else if (typing.length) typeSkip(); else act('comic'); } }
    return;
  }
  const menu = screenOn && document.querySelector('.tmenu');
  if (menu) {
    const d = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code], B = [...menu.querySelectorAll('button:not(:disabled)')];
    if (d) { e.preventDefault(); B[(B.indexOf(document.activeElement) + d + B.length) % B.length].focus(); } else if (e.code === 'Escape') showTitle();
    return;
  }
  keys[e.code] = true;
  if (e.repeat || screenOn || !S) return;
  SFX.init(); if (S.rr && rrKey(e.code)) return;
  switch (e.code) {
    case 'F1': openSettings(); break;
    case 'KeyE': interact(); break;
    case 'Backspace': tutStop(); break;
    case 'KeyR': if (panel) { turnHover(); break; } startReload(S.player); break;
    case 'KeyT': switchAmmo(); break;
    case 'KeyH': startHeal(); break;
    case 'KeyQ': swapWeapon(); break;
    case 'Digit1': setHand('weapon'); break;
    case 'Digit2': setHand('sling'); break;
    case 'Digit3': setHand('pistol'); break;
    case 'Digit4': startHeal(invCount(SAVE.backpack, 'medkit') ? 'medkit' : null); break;
    case 'KeyX': throwGrenade(); break; // подальше от лечения (4 и H), чтобы не спутать в бою
    case 'KeyG': log('Граната теперь на [X]'); break; // прежняя клавиша, соседка H
    case 'KeyF': if (S.ui && S.ui.kind === 'loot') act('takeall'); break;
    case 'Tab': S.ui && S.ui.kind === 'inv' ? closePanel() : openInv(); break;
    case 'KeyJ': case 'KeyK': { const t = e.code === 'KeyJ' ? 'quest' : 'skills'; S.ui && S.ui.kind === 'inv' && S.ui.tab === t ? closePanel() : openInv(t); break; }
    case 'Escape': { const menuOpen = !$('cmenu').classList.contains('hidden'); closeMenu(); if (S.ui && S.ui.insp) { inspBack(); refreshPanel(); } else if (S.ui) closePanel(); else if (!menuOpen) openSettings(); break; }
  }
});
addEventListener('keyup', e => { keys[e.code] = false; });

// ---------- Старт ----------
startScene(SAVE.prologue ? 'base' : 'prologue');
if (/[?&]test=chase\b/.test(location.search)) chaseTest(); else if (/[?&]test=heli\b/.test(location.search)) heliTest(); else if (/[?&]test=train\b/.test(location.search)) trainTest(); else if (/[?&]test=captive\b/.test(location.search)) capTest(); else if (/[?&]test=sniper\b/.test(location.search)) snTest(); else if (/[?&]test=grom\b/.test(location.search)) specialTest('kira', 'grom', gromStart); else if (/[?&]test=height\b/.test(location.search)) specialTest('ded', 'height', () => { REPLAY = { A: ALBUM.find(A => A.id === 'height'), real: JSON.stringify(SAVE) }; replayGo(); }); else if (/[?&]test=fire\b/.test(location.search)) specialTest('ded', 'ambush', replayFire); else if (/[?&]test=cipher\b/.test(location.search)) specialTest('ded', 'cipher', () => { hideScreen(); startScene('raid', { loc: 'rail', seed: STORY[1].seed, story: 1 }); }); else if (/[?&]test=range\b/.test(location.search)) rrStart(); else if (/[?&]test=convoy\b/.test(location.search)) cvTest(); else if (/[?&]test=final\b/.test(location.search)) specialTest('kira', 'final', finalStart); else showTitle();
requestAnimationFrame(frame);
