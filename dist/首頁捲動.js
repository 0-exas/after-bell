// 固定的 3D 舞台留在外層，網頁只負責提供捲動距離。
// 白話說：手指和滾輪照瀏覽器原本的方式捲，畫面像掛著一塊有重量的東西跟在後面。
// 平常跟得很近，大力甩時最快只走到 speed，甩太遠的部分留到 carry 為止，其餘不算，停下後捲動位置悄悄對回畫面。
// 電腦與手機同一套。要在手機上試手感，網址加 ?feel。
const FEEL = {
  soft: .35,      // 阻尼（秒）。越大越有重量、也越晚停
  speed: 1.5,     // 速度上限：畫面每秒最多走幾個螢幕高
  carry: 2,       // 放手後最多再滑幾個螢幕高
  rest: 160       // 停手幾毫秒後，把捲動位置對回畫面
};
(() => {
  'use strict';
  const wrapper = document.getElementById('story-wrapper');
  const distance = document.getElementById('story-distance');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // at 是畫面走到哪裡，goal 是要去哪裡，seen 是上次看到的瀏覽器捲動位置，單位都是像素。
  let screens = 0, at = 0, goal = 0, seen = 0, pace = 0, last = 0, stirred = 0, timer = 0, running = false, touching = false, free = false;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const length = () => Math.max(1, Math.round(screens * innerHeight));
  const progress = () => clamp((screens ? at : scrollY) / length(), 0, 1);
  // iPhone 捲到頭尾會多拉出一截再彈回，那一截不算。
  const range = () => Math.max(0, document.documentElement.scrollHeight - (window.Quality?.seen ?? innerHeight));
  const native = () => clamp(scrollY, 0, range());

  // 各層沿同一個百分比往返，回到草丘原位時沒有偏移。數字是 [走完的進度, 移動幾 %]。
  const layers = ['mast', 'memory-title', 'meadow', 'hill-actor'].map(id => document.getElementById(id));
  function parallax() {
    const p = progress(), part = end => Math.min(1, p / end), [mast, title, meadow, actor] = layers;
    mast.style.transform = `translateY(${-6 * part(.18)}%)`;
    if (title) title.style.transform = `translateY(${-4 * part(.3)}%)`;
    meadow.style.transform = `translateY(${-.9 * part(.43)}%) scale(${1 + .026 * part(.43)})`;
    actor.style.transform = `translateY(${1.2 * (p < .55 ? p / .55 : (1 - p) / .45)}%)`;
  }
  function paint() {
    if (screens && !reduced.matches) parallax();
    dispatchEvent(new Event('scorechange'));
  }
  // 有重量的跟隨：起步與停下都平順，離目標再遠也不超過速度上限。
  function step(now) {
    if (!screens) { running = false; return; }
    const dt = clamp((now - last) / 1000, .001, .06), soft = Math.max(.01, FEEL.soft), w = 2 / soft, x = w * dt; last = now;
    const reach = free ? Infinity : FEEL.speed * innerHeight * soft, gap = clamp(at - goal, -reach, reach);
    const fade = 1 / (1 + x + .48 * x * x + .235 * x * x * x), push = (pace + w * gap) * dt, before = at;
    pace = (pace - w * push) * fade;
    at = at - gap + (gap + push) * fade;
    if ((goal - before) * (goal - at) <= 0 && Math.abs(goal - before) > 1e-3) { at = goal; pace = 0; }
    if (Math.abs(goal - at) < .25 && Math.abs(pace) < 4) { at = goal; pace = 0; running = free = false; } else requestAnimationFrame(step);
    paint();
  }
  function follow() {
    if (running) return;
    running = true; last = performance.now(); requestAnimationFrame(step);
  }
  // 觀眾停手後才對位。畫面是固定的舞台，所以看不到這一下。
  function settle() {
    clearTimeout(timer);
    if (!screens) return;
    if (touching || performance.now() - stirred < FEEL.rest) { timer = setTimeout(settle, FEEL.rest); return; }
    if (Math.abs(goal - seen) > 1) { window.scrollTo({ top: goal, behavior: 'instant' }); seen = native(); }
  }
  addEventListener('scroll', () => {
    if (!screens) return;
    const y = native(), moved = y - seen; seen = y;
    if (!moved) return;
    if (reduced.matches) { at = goal = y; pace = 0; paint(); return; }
    const most = FEEL.carry * innerHeight;
    goal = free ? y : clamp(clamp(goal + moved, at - most, at + most), 0, range());
    stirred = performance.now(); clearTimeout(timer); timer = setTimeout(settle, FEEL.rest);
    follow();
  }, { passive: true });
  for (const type of ['touchstart', 'touchend', 'touchcancel']) addEventListener(type, e => { touching = e.touches.length > 0; stirred = performance.now(); }, { passive: true, capture: true });
  // Home 與 End 是要直接到頭尾，不受上限限制。
  addEventListener('keydown', e => { if (screens && ['Home', 'End'].includes(e.key) && !e.target.closest?.('input,textarea,select,dialog')) free = true; }, true);

  function place(y) {
    window.scrollTo({ top: y, behavior: 'instant' });
    seen = native();
  }
  function layout() { distance.style.height = length() + 'px'; }
  function start(count) {
    screens = count; wrapper.hidden = false; layout();
    layers[1] ??= document.getElementById('memory-title');
    at = goal = seen = native(); pace = 0; free = false; paint();
  }
  function stop() {
    screens = 0; at = goal = seen = pace = 0; clearTimeout(timer); wrapper.hidden = true;
    for (const el of layers) if (el) el.style.transform = '';
  }
  // 直接換到那一格，畫面不追。
  function jump(y) { place(y); at = goal = seen; pace = 0; free = false; paint(); }
  // 從現在的位置滑過去。
  function glide(y) { place(y); goal = seen; if (reduced.matches) at = goal; follow(); }
  function backToTop() {
    jump(0);
    document.getElementById('hill-actor').focus({ preventScroll: true });
  }
  reduced.addEventListener('change', () => { if (!screens) return; for (const el of layers) if (el) el.style.transform = ''; jump(at); });
  window.HomeScroll = { feel: FEEL, start, stop, layout, length, progress, jump, glide, backToTop, top: () => screens ? at : scrollY, get state() { return { at, goal, seen, pace, free }; } };
})();
