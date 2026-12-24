// 每台裝置用哪一種畫法、多高的解析度，都在這裡決定。
// 白話說：手機一律用省力的畫法。電腦在載入最前面先畫一小張圖測速，跑得動就維持完整畫質，
// 跑不動就省背景、影子更新和解析度，瀏覽時還是慢再一級一級降解析度，並記住結果給下次用。
// 電腦主機的模型與高光不論哪一級都是完整的，質感靠這兩樣，不拿來換速度。
// 網址加 ?light=1 可在電腦上看手機的畫法，?light=0 可在手機上看完整畫法。?tier=light 或 full 指定電腦的畫法。
const PHONE = {
  density: 1.5,    // 立體畫面的解析度上限（倍）。越小越順也越軟，電腦是 2。文字與按鈕不受影響
  floor: 1.25,     // 跑不動時最低降到幾倍。215 是 1，光碟盒會糊
  wall: .8,        // 背景字符牆的解析度（倍），電腦是 1.25
  wallGap: 48,     // 捲動時字符牆最快每幾毫秒重畫一次，電腦是 20。一次分三格畫，中間仍每格跟著鏡頭走
  wallRest: 66     // 停著時每幾毫秒重畫一次
};
// 電腦的分級。數字由內建顯示卡（Intel UHD）與 RTX 4060 實測得到。
const DESK = {
  weak: 2,         // 測速超過幾毫秒就改用省力畫法。RTX 4060 約 1，Intel UHD 約 2.5～7，沒開硬體加速約 80
  steps: [[2, 1.25], [1.25, .8], [1, .75], [.8, .65]], // 由清楚到最順：[畫面解析度, 字符牆解析度]。牆降到 .5 背景星點會看不見
  last: [.5, .4],  // 沒開硬體加速時才用的最低一級
  slow: 20,        // 較慢的四成超過幾毫秒就再降一級
  // 名稱裡有這些字的是獨立顯示卡或 Apple 晶片，一律從完整畫質開始。測速遇到顯示卡剛醒或正在忙會量錯，RTX 4060 量過 9 毫秒。
  strong: /NVIDIA|GeForce|Quadro|Radeon (RX|Pro)|Arc.{0,6} [AB]\d{3}|Apple M\d/i,
  soft: /SwiftShader|llvmpipe|Basic Render|Software/i, // 沒開硬體加速
  keep: 3          // 降級的結果記幾天
};
window.Quality = (() => {
  const query = new URLSearchParams(location.search), ask = query.get('light');
  // phone 管版面與操作（網址列、傾斜、柔焦），light 只管省不省力。電腦也可能是 light。
  const phone = ask === null ? matchMedia('(pointer: coarse)').matches : ask !== '0';
  const desk = phone ? null : gauge(), light = phone || desk.light;
  const q = { ...PHONE, light, phone, version: 235 };
  // 手機實測面板 ?check=1，見 dist/手機檢測.js。逐項診斷 ?check=2，見 dist/手機診斷.js。
  if (query.has('check')) document.head.append(Object.assign(document.createElement('script'), { src: query.get('check') === '2' ? 'dist/手機診斷.js' : 'dist/手機檢測.js' }));
  if (query.has('feel')) addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('script'), { src: 'dist/捲動手感.js' })));
  document.documentElement.classList.toggle('light', light);
  document.documentElement.classList.toggle('phone', phone);
  if (light) {
    // 電腦螢幕裡的草丘改播預先畫好的循環。還沒載入好之前照舊即時畫。
    const script = document.createElement('script');
    script.src = 'dist/螢幕草丘.js'; script.async = true;
    script.onload = () => { const film = new Image(); film.src = ScreenLoop; film.decode().then(() => q.film = film, () => {}); };
    document.head.append(script);
  }
  if (!phone) return tune();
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

  // 電腦測速：在看不見的小畫布上算一張 1024 見方的圖，取最快的一次。畫面越大門檻越嚴。
  function gauge() {
    const KEY = 'after-bell-quality', tier = query.get('tier');
    let saved = null, cost = 0, card = '';
    try { saved = JSON.parse(localStorage.getItem(KEY)); if (!(saved?.v === 2 && Date.now() - saved.at < DESK.keep * 864e5)) saved = null; } catch {}
    try {
      const gl = document.createElement('canvas').getContext('webgl2', { antialias: false, depth: false });
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      card = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      const program = gl.createProgram(), px = new Uint8Array(4);
      for (const [type, body] of [[gl.VERTEX_SHADER, 'void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0.,1.);}'],
        [gl.FRAGMENT_SHADER, 'precision highp float;out vec4 o;uniform float k;void main(){vec3 v=vec3(gl_FragCoord.xy*.01,k);for(int i=0;i<48;i++)v=fract(v.yzx*1.37+sin(v.zxy*3.1+float(i))*.5);o=vec4(v,1.);}']]) {
        const shader = gl.createShader(type); gl.shaderSource(shader, '#version 300 es\n' + body); gl.compileShader(shader); gl.attachShader(program, shader);
      }
      gl.linkProgram(program); gl.useProgram(program);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1024, 1024);
      const target = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
      gl.viewport(0, 0, 1024, 1024);
      const k = gl.getUniformLocation(program, 'k'), start = performance.now();
      cost = 1e9;
      // 顯示卡剛醒來時特別慢，多跑幾次取最快的。很慢的機器跑兩次就夠，不拖住載入。
      for (let n = 0; n < 6 && (n < 2 || performance.now() - start < 260); n++) {
        const t = performance.now();
        for (let i = 0; i < 2; i++) { gl.uniform1f(k, n * 2 + i); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        cost = Math.min(cost, performance.now() - t);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {}
    const ratio = Math.min(devicePixelRatio, 2, 2560 / innerWidth || 1, 1600 / innerHeight || 1), load = cost * Math.max(1, innerWidth * innerHeight * ratio * ratio / 1.75e6) ** .7;
    // 測速只用來分辨看不出強弱的顯示卡。強的要實際瀏覽連續兩次都慢，才會記下來改省力。
    const strong = DESK.strong.test(card), slow = tier ? tier === 'light' : !strong && load > DESK.weak || !!saved?.light;
    return { KEY, cost, load, card, strong, light: slow, step: tier ? 0 : saved?.light && slow ? saved.step : 0, crawl: DESK.soft.test(card) };
  }

  // 電腦瀏覽時的自動降級。省電模式把畫面鎖在每秒 30 格時，降了也不會變快，就還原。
  function tune() {
    // 螢幕本身的倍率比那一級低時，那一級等於沒降，跳過。
    const levels = DESK.steps.slice(light ? 1 : 0).concat(desk.crawl ? [DESK.last] : []).map(([d, w]) => [Math.min(d, devicePixelRatio), w]).filter(([d], i, all) => !i || d < all[i - 1][0] - .05);
    const begin = desk.crawl ? levels.length - 1 : Math.min(levels.length - 1, desk.step || (light && !desk.strong && desk.load > 4.5 ? 1 : 0));
    let step = begin, last = 0, skip = 0, gaps = [], first = null, done = false, doubt = desk.strong;
    const set = n => { step = n; [q.density, q.wall] = levels[n]; gaps = []; last = 0; skip = 4; dispatchEvent(new Event('qualitychange')); };
    const save = () => { try { localStorage.setItem(desk.KEY, JSON.stringify({ v: 2, light: true, step: Math.max(0, light ? step : step - 1), at: Date.now() })); } catch {} };
    if (!light) Object.assign(q, { wallGap: 20, wallRest: 36 });
    [q.density, q.wall] = levels[begin]; q.desk = { cost: desk.cost, load: desk.load, get step() { return step; } };
    if (!query.has('tier')) requestAnimationFrame(function watch(now) {
      if (done) return;
      requestAnimationFrame(watch);
      // 待機等人開機時就先量，開始捲動前多半已經降到合適的一級。
      if (q.hold || document.hidden || !(window.MeadowScore?.active || window.Home?.canWake) || document.body.classList.contains('in-game')) { last = 0; gaps = []; return; }
      if (skip) { skip--; last = now; return; }
      if (last) gaps.push(now - last); last = now;
      if (gaps.length < 60 && !(gaps.length > 24 && gaps.reduce((a, b) => a + b) > 1500)) return;
      gaps.sort((a, b) => a - b);
      const n = gaps.length, mid = gaps[Math.floor(n * .6)], spread = gaps[Math.floor(n * .9)] - gaps[Math.floor(n * .1)]; gaps = [];
      if (mid <= DESK.slow) { if (!first) doubt = desk.strong; return; }
      if (doubt) { doubt = false; return; }
      first ??= { mid, spread };
      if (step < levels.length - 1) { set(step + 1); save(); return; }
      done = true;
      if (step > begin && spread < 2 && first.spread < 2 && Math.abs(mid - first.mid) < 1.5) { set(begin); try { localStorage.removeItem(desk.KEY); } catch {} }
    });
    return q;
  }
})();
