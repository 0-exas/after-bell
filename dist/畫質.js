// 手機與平板的輕量設定。電腦維持完整畫質，下面的數字都不影響電腦。
// 網址加 ?light=1 可在電腦上看手機的畫法，?light=0 可在手機上看完整畫法。
const PHONE = {
  density: 1.5,    // 立體畫面的解析度上限（倍）。越小越順也越軟，電腦是 2。文字與按鈕不受影響
  floor: 1.25,     // 跑不動時最低降到幾倍。215 是 1，光碟盒會糊
  wall: .8,        // 背景字符牆的解析度（倍），電腦是 1.25
  wallGap: 48,     // 捲動時字符牆最快每幾毫秒重畫一次，電腦是 20。一次分三格畫，中間仍每格跟著鏡頭走
  wallRest: 66,    // 停著時每幾毫秒重畫一次
  glide: .11       // 捲動的滑順程度（秒）。畫面用這段時間追上手指，0 是完全跟手
};
window.Quality = (() => {
  const query = new URLSearchParams(location.search), ask = query.get('light');
  const light = ask === null ? matchMedia('(pointer: coarse)').matches : ask !== '0';
  const q = { ...PHONE, light, version: 217 };
  // 手機實測面板 ?check=1，見 dist/手機檢測.js。逐項診斷 ?check=2，見 dist/手機診斷.js。
  if (query.has('check')) document.head.append(Object.assign(document.createElement('script'), { src: query.get('check') === '2' ? 'dist/手機診斷.js' : 'dist/手機檢測.js' }));
  if (!light) return Object.assign(q, { density: 2, wall: 1.25, wallGap: 20, wallRest: 36, glide: 0 });
  document.documentElement.classList.add('light');
  // 手機的網址列收合時，可視高度會一直變。舞台固定用最大的高度，畫布不必重新配置，捲動位置也不會被拉走。
  // 按鈕仍貼著實際看得到的下緣。只有轉向才重算。
  const real = Object.getOwnPropertyDescriptor(window, 'innerHeight')?.get;
  if (real) {
    const seen = () => real.call(window), ruler = document.createElement('div');
    ruler.style.cssText = 'position:fixed;top:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
    // short 是頁首看得到的高度，電腦與文字都照它排。只在捲到最頂、高度停穩後才採用，
    // 載入途中短暫變矮、捲動時網址列收放、兩指放大都不算數。換值時滑過去，不瞬間跳。
    let width = 0, tall = 0, short = 0, aim = 0, held = 0, since = 0, eased = 0;
    const measure = () => {
      if (innerWidth !== width) { width = innerWidth; tall = short = 0; }
      const t = performance.now(), s = seen();
      if (!short) short = aim = s;
      if (s !== held) { held = s; since = t; }
      else if (t - since > 400 && scrollY < 2 && !(visualViewport?.scale > 1.01)) aim = s;
      const next = Math.max(tall, seen(), ruler.isConnected ? ruler.offsetHeight : 0);
      if (next !== tall) { tall = next; document.documentElement.style.setProperty('--tall', tall + 'px'); }
      return tall;
    };
    addEventListener('DOMContentLoaded', () => { document.body.append(ruler); measure(); });
    addEventListener('resize', measure, { capture: true });
    measure();
    // 每量一次，瀏覽器都要重新排版。尺寸變動時立刻量，其餘時候每四分之一秒才確認一次。
    let checked = -1e9;
    const known = () => { const t = performance.now(); if (t - checked > 250) { checked = t; measure(); } return tall; };
    Object.defineProperty(window, 'innerHeight', { configurable: true, get: known });
    Object.defineProperty(q, 'seen', { get: seen });
    Object.defineProperty(q, 'short', { get: () => {
      known();
      const t = performance.now(), gap = (short - aim) * Math.exp((eased - t) / 130); eased = t;
      return short = Math.abs(gap) < .5 ? aim : aim + gap;
    } });
  }
  // 電腦螢幕裡的草丘改播預先畫好的循環。還沒載入好之前照舊即時畫。
  const script = document.createElement('script');
  script.src = 'dist/螢幕草丘.js'; script.async = true;
  script.onload = () => { const film = new Image(); film.src = ScreenLoop; film.decode().then(() => q.film = film, () => {}); };
  document.head.append(script);
  // 手機跑不動時自動降一級解析度，最多兩級。降了沒有變快就還原，例如省電模式本來就鎖在每秒 30 格。
  let last = 0, gaps = [], before = 0, step = 0, done = false;
  const levels = [[q.density, q.wall], [Math.min(q.density, 1.25), Math.min(q.wall, .7)], [Math.min(q.density, q.floor), Math.min(q.wall, .6)]];
  const set = n => { step = n; [q.density, q.wall] = levels[n]; dispatchEvent(new Event('qualitychange')); gaps = []; last = 0; };
  requestAnimationFrame(function watch(now) {
    if (done) return;
    requestAnimationFrame(watch);
    // 只看開機後正常瀏覽的時候，載入、遊戲與切到背景都不算。
    if (q.hold || document.hidden || !window.MeadowScore?.active || document.body.classList.contains('in-game')) { last = 0; gaps = []; return; }
    if (last) gaps.push(now - last); last = now;
    if (gaps.length < 150) return;
    const mid = gaps.sort((a, b) => a - b)[90]; gaps = [];
    if (before) { if (mid > before * .92) { set(step - 1); done = true; return; } before = 0; }
    if (mid <= 20) return;
    if (step === 2) { done = true; return; }
    before = mid; set(step + 1);
  });
  return q;
})();
