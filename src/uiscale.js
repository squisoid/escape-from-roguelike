// Размер интерфейса на компьютере: чем больше окно, тем крупнее панели, окна и подписи.
// Вёрстка рассчитана на окно UI_W x UI_H и растягивается целиком (CSS zoom), поэтому новые окна подстраиваются сами.
// На телефоне UI = 1: там своя вёрстка (touch.css).
const UI_W = 1320, UI_H = 680;
let UI = 1; // во сколько раз интерфейс крупнее вёрстки; точку экрана для left/top делить на UI
const uiW = () => innerWidth / UI, uiH = () => innerHeight / UI; // размер окна в единицах вёрстки
const uiMedia = []; // [правило, исходное условие]: пороги @media браузер сверяет с настоящим окном, а нужны единицы вёрстки
if (!TOUCH) {
  // vw и vh внутри увеличенного блока тоже растут, и окно вылезало бы за экран: заменяем на доли окна в единицах вёрстки
  const walk = rules => { for (const r of rules) {
    if (r instanceof CSSMediaRule) uiMedia.push([r, r.media.mediaText]);
    if (r.style && /\dv[wh]\b/.test(r.style.cssText)) r.style.cssText = r.style.cssText.replace(/([\d.]+)(vw|vh)\b/g, 'calc($1 * var(--$2))');
    if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of document.styleSheets) { let rules; try { rules = s.cssRules; } catch (e) { continue; } walk(rules); } // шрифты с чужого адреса не читаются
  addEventListener('resize', uiFit); uiFit();
}
function uiFit() {
  UI = Math.max(1, Math.floor(Math.min(innerWidth / UI_W, innerHeight / UI_H) * 50) / 50);
  const s = document.documentElement.style; s.setProperty('--ui', UI); s.setProperty('--vw', uiW() / 100 + 'px'); s.setProperty('--vh', uiH() / 100 + 'px');
  for (const [r, was] of uiMedia) r.media.mediaText = was.replace(/([\d.]+)px/g, (_, n) => n * UI + 'px');
}
