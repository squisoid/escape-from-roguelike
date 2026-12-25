// ТОЛЬКО ТЕСТОВАЯ СБОРКА, в PR не переносить. Записывает расход патронов по волнам осады и итог каждого рейда с номером сборки.
// Запись уходит запросом на свой же локальный сервер и остаётся в его журнале на этом компьютере.
{
  const AMMO = Object.keys(ITEMS).filter(k => ITEMS[k].type === 'ammo').concat('grenade');
  const pack = f => { const o = {}; for (const k of AMMO) { const n = f(k); if (n) o[k] = n; } return o; };
  const crate = () => S.conts.find(c => c.type === 'crate' && dist(c, S.m.door) < 60);
  const inBox = () => { const c = crate(); return pack(k => c ? invCount(c.items, k) : 0); };
  const have = () => pack(k => invCount(SAVE.backpack, k) + GUN_SLOTS.reduce((s, g) => s + (SAVE[g] && ammoOf(SAVE[g]) === k ? SAVE[g].mag || 0 : 0), 0));
  const safe = f => { try { f(); } catch (e) { console.warn('siege log', e); } };
  let R = null, cur = null;
  const open = wave => { cur = { wave, diff: diffId, t0: Math.round(S.t), foes: 0, have0: have(), box0: inBox(), spent: {}, put: {} }; R.waves.push(cur); };
  const close = () => { if (!cur) return; cur.sec = Math.round(S.t) - cur.t0; cur.have1 = have(); cur.box1 = inBox(); cur.taken = pack(k => (cur.box0[k] || 0) + (cur.put[k] || 0) - (cur.box1[k] || 0)); cur.killed = S.kills; cur.hp = Math.round(S.player.hp); cur.door = Math.ceil(S.siege.door); };
  const send = ev => { R.ev = ev; fetch('test.html?siegelog=' + encodeURIComponent(JSON.stringify(R)), { keepalive: true, cache: 'no-store' }).catch(() => {}); };
  const end = how => { if (!R || R.end) return; close(); R.end = how; send('end'); R = cur = null; };
  const wrap = (f, before, after) => function (...a) { if (before) safe(() => before(...a)); const r = f.apply(this, a); if (after) safe(() => after(...a)); return r; };
  siegeSetup = wrap(siegeSetup, () => { R = { id: Date.now(), waves: [], guns: GUN_SLOTS.map(s => SAVE[s] && SAVE[s].id).filter(Boolean) }; open(0); }, () => send('start')); // волна 0 — до первой волны
  let b0; siegeAmmo = wrap(siegeAmmo, () => { b0 = inBox(); }, () => { if (!cur) return; const b = inBox(); for (const k of AMMO) { const n = (b[k] || 0) - (b0[k] || 0); if (n) cur.put[k] = (cur.put[k] || 0) + n; } });
  siegeSpawn = wrap(siegeSpawn, () => { if (!R) return; close(); open(S.siege.wave + 1); }, W => { if (!R) return; cur.foes = Object.values(W.from).reduce((a, b) => a + b, 0); send('wave'); });
  const spend = k => { if (R && cur && S.siege) cur.spent[k] = (cur.spent[k] || 0) + 1; };
  fire = wrap(fire, c => { if (c === S.player) spend(ammoOf(c.weapon)); });
  lob = wrap(lob, c => { if (c === S.player) spend('grenade'); });
  siegeDone = wrap(siegeDone, () => end('победа'));
  missionFail = wrap(missionFail, (snap, title, reason) => { if (S.siege) end('поражение: ' + reason); });
  addEventListener('pagehide', () => safe(() => { if (S && S.siege) end('страницу закрыли или обновили'); }));
  // итог рейда: та же запись, что в SAVE.runs, номер сборки и что было надето
  const build = +(document.currentScript.src.match(/v=(\d+)/) || [])[1];
  logRun = wrap(logRun, null, () => fetch('test.html?runlog=' + encodeURIComponent(JSON.stringify({ at: Date.now(), build, run: SAVE.runs[SAVE.runs.length - 1], gear: EQUIP.map(k => SAVE[k] && SAVE[k].id).filter(Boolean) })), { keepalive: true, cache: 'no-store' }).catch(() => {}));
}
