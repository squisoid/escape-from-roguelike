'use strict';
// ---------- Смена дня и ночи ----------
// В обычном рейде время суток идёт по кругу: день → сумерки → ночь → рассвет. Свет меняется плавно, без новых слоёв: только сила и цвет той же темноты.
// Особые миссии живут со своим светом: m.sun ставят лишь карты рейдов (tryRaid, buildConvoy).
const DAY = [ // a — сила темноты, c — её цвет
  { n: 'день', a: 0.18, c: [5, 9, 20], say: 'Рассвело' },
  { n: 'сумерки', a: 0.48, c: [34, 15, 12], say: 'Темнеет' },
  { n: 'ночь', a: 0.72, c: [5, 9, 20], say: 'Наступила ночь' },
  { n: 'рассвет', a: 0.48, c: [24, 15, 34], say: 'Светает' },
];
const DAY_HOLD = 90, DAY_TURN = 150; // секунд свет стоит, секунд переходит в следующий
function dayTick(dt) {
  const m = S.m; if (!m.sun) return;
  const q = S.sun || (S.sun = { t: 0, i: Math.max(0, DAY.findIndex(d => d.n === m.tod)), a0: m.ambient, chk: 0, hold: false });
  // ночное задание ещё не сделано — ночь не кончается
  if ((q.chk -= dt) <= 0) { q.chk = 1; q.hold = m.tod === 'ночь' && questNight(S.loc); }
  if (q.hold) q.t = 0; else q.t += dt;
  if (q.t >= DAY_HOLD + DAY_TURN) { q.t -= DAY_HOLD + DAY_TURN; q.i = (q.i + 1) % DAY.length; q.a0 = DAY[q.i].a; }
  const A = DAY[q.i], B = DAY[(q.i + 1) % DAY.length], x = clamp((q.t - DAY_HOLD) / DAY_TURN, 0, 1), k = x * x * (3 - 2 * x);
  S.ambient = q.a0 + (B.a - q.a0) * k;
  S.tint = A.c.map((v, j) => Math.round(v + (B.c[j] - v) * k)).join(',');
  const now = k > 0.5 ? B : A; if (now.n !== m.tod) { m.tod = now.n; log(now.say); }
}
