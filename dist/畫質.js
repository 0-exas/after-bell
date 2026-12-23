// 手機與平板的輕量設定。電腦維持完整畫質，下面的數字都不影響電腦。
// 網址加 ?light=1 可在電腦上看手機的畫法，?light=0 可在手機上看完整畫法。
const PHONE = {
  density: 1.5,    // 立體畫面的解析度上限（倍）。越小越順也越軟，電腦是 2。文字與按鈕不受影響
  wall: .8,        // 背景字符牆的解析度（倍），電腦是 1.25
  wallGap: 30,     // 捲動時字符牆最快每幾毫秒重畫一次，電腦是 20
  wallRest: 66,    // 停著時每幾毫秒重畫一次
  glide: .11       // 捲動的滑順程度（秒）。畫面用這段時間追上手指，0 是完全跟手
};
window.Quality = (() => {
  const query = new URLSearchParams(location.search), ask = query.get('light');
  const light = ask === null ? matchMedia('(pointer: coarse)').matches : ask !== '0';
  const q = { ...PHONE, light };
  // 試作：?look=a 景深、b 底片、c 兩者。遠牆或立體畫面會再省一級，見 dist/景深試作.js。
  const look = light && query.get('look');
  if (['a', 'b', 'c'].includes(look)) {
    q.look = look;
    if (look !== 'b') q.wall = .5;
    if (look !== 'a') q.density = 1.25;
    addEventListener('DOMContentLoaded', () => document.body.append(Object.assign(document.createElement('script'), { src: 'dist/景深試作.js' })));
  }
  // 手機實測面板，見 dist/手機檢測.js。
  if (query.has('check')) addEventListener('DOMContentLoaded', () => document.body.append(Object.assign(document.createElement('script'), { src: 'dist/手機檢測.js' })));
  if (!light) return Object.assign(q, { density: 2, wall: 1.25, wallGap: 20, wallRest: 36, glide: 0 });
  document.documentElement.classList.add('light');
  // 手機的網址列收合時，可視高度會一直變。舞台固定用最大的高度，畫布不必重新配置，捲動位置也不會被拉走。
  // 按鈕仍貼著實際看得到的下緣。只有轉向才重算。
  const real = Object.getOwnPropertyDescriptor(window, 'innerHeight')?.get;
  if (real) {
    const seen = () => real.call(window), ruler = document.createElement('div');
    ruler.style.cssText = 'position:fixed;top:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
    let width = 0, tall = 0;
    const measure = () => {
      if (innerWidth !== width) { width = innerWidth; tall = 0; }
      const next = Math.max(tall, seen(), ruler.isConnected ? ruler.offsetHeight : 0);
      if (next !== tall) { tall = next; document.documentElement.style.setProperty('--tall', tall + 'px'); }
      return tall;
    };
    addEventListener('DOMContentLoaded', () => { document.body.append(ruler); measure(); });
    addEventListener('resize', measure, { capture: true });
    measure();
    Object.defineProperty(window, 'innerHeight', { configurable: true, get: measure });
    Object.defineProperty(q, 'seen', { get: seen });
  }
  // 電腦螢幕裡的草丘改播預先畫好的循環。還沒載入好之前照舊即時畫。
  const script = document.createElement('script');
  script.src = 'dist/螢幕草丘.js'; script.async = true;
  script.onload = () => { const film = new Image(); film.src = ScreenLoop; film.decode().then(() => q.film = film, () => {}); };
  document.head.append(script);
  // 手機跑不動時自動降一級解析度，最多兩級。降了沒有變快就還原，例如省電模式本來就鎖在每秒 30 格。
  let last = 0, gaps = [], before = 0, step = 0, done = false;
  const levels = [[q.density, q.wall], [Math.min(q.density, 1.25), Math.min(q.wall, .7)], [1, Math.min(q.wall, .6)]];
  const set = n => { step = n; [q.density, q.wall] = levels[n]; dispatchEvent(new Event('qualitychange')); gaps = []; last = 0; };
  requestAnimationFrame(function watch(now) {
    if (done) return;
    requestAnimationFrame(watch);
    // 只看開機後正常瀏覽的時候，載入、遊戲與切到背景都不算。
    if (document.hidden || !window.MeadowScore?.active || document.body.classList.contains('in-game')) { last = 0; gaps = []; return; }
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
