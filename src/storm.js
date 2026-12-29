'use strict';
// ---------- Гроза ----------
// В дождь время от времени бьёт молния: одна-три вспышки подряд освещают карту, потом гремит гром — чем дальше молния, тем он позже и глуше.
// Молния только ослабляет темноту на экране: враги видят героя так же, как обычно.
function stormTick(dt) {
  if (!S.m.rain || S.kind === 'base') return;
  const q = S.storm || (S.storm = { next: 5 + Math.random() * 9, t: 9, far: 1, hits: [] }); q.t += dt;
  if ((q.next -= dt) > 0) return;
  q.next = 16 + Math.random() * 28; q.t = 0; q.far = Math.random(); // 0 — рядом, 1 — у горизонта
  q.hits = [[0, .75]]; if (Math.random() < .75) q.hits.push([.13 + Math.random() * .08, 1]); if (Math.random() < .35) q.hits.push([.42 + Math.random() * .15, .5]);
  SFX.thunder(q.far, .25 + q.far * 2.6);
}
// сила вспышки сейчас, 0…1
function stormLight() {
  const q = S.storm; if (!q || q.t > 1.6) return 0; let v = 0;
  for (const [at, a] of q.hits) if (q.t >= at) v = Math.max(v, a * Math.exp(-(q.t - at) * 7)); v *= 1 - q.far * .5; return v < .02 ? 0 : v;
}
// холодный отсвет поверх кадра
function stormFlash(v) { if (!v) return; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(120,145,195,${v * .34})`; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over'; }
