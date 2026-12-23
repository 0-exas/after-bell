// 手機的陀螺儀。把手機怎麼拿，換成左右、上下各 -1～1 的兩個數字，頁首視差、機身光源、光束、背景牆與結尾都讀這一份。
// 白話說：你習慣的拿法算正中間，手機轉一點，畫面就像隔著一扇窗探頭看進去。換了拿法，過幾秒會自動重新對準正中間。
// 數字只在這支手機的畫面上用，不傳出去，也不儲存。電腦不載入這些動作。
const TILT = {
  reach: 16,      // 手機轉幾度算到底（-1 或 1）。越小越靈敏
  smooth: .12,    // 平滑（秒）。越大越穩、也越慢跟上
  recenter: 4,    // 換了拿法後，大約幾秒重新對準正中間
  orbit: [7, 5],  // 頁首的電腦跟著轉幾度：左右、上下。0 是不動
  light: .8,      // 機身反光跟著移動多少，1 等於電腦版游標移到畫面邊緣
  screen: .3,     // 螢幕轉頭看你的幅度，1 等於電腦版游標移到畫面邊緣
  wall: .7,       // 背景字符牆與上方光束的幅度
  ending: .8,     // 開盒的光碟盒與結尾 s. 的幅度
  scrolling: .25, // 捲動時剩下幾成，讓運鏡做主
  way: [1, 1]     // 方向。左右或上下覺得相反，就把那一個改成 -1
};
window.Tilt = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), rad = Math.PI / 180;
  const REFUSED = 'after-bell-tilt-refused'; // 只記「這次瀏覽拒絕過」，關掉分頁就忘記
  let raw = null, home = null, asked = null, listening = false, last = 0, scrolled = -1e9, gain = 1, pause = 0;
  const now = { x: 0, y: 0 }, held = { x: 0, y: 0 };
  const supported = () => !!window.Quality?.light && !calm.matches && 'DeviceOrientationEvent' in window;

  // 三個角度合成一個方向（四元數）。直拿、斜躺、平放都不會突然跳號。
  function attitude(a, b, g) {
    const [cz, sz, cx, sx, cy, sy] = [a, b, g].flatMap(v => [Math.cos(v * rad / 2), Math.sin(v * rad / 2)]);
    return [cx * cy * cz - sx * sy * sz, sx * cy * cz - cx * sy * sz, cx * sy * cz + sx * cy * sz, cx * cy * sz + sx * sy * cz];
  }
  const unit = q => { const l = Math.hypot(...q) || 1; return q.map(v => v / l); };
  // 把正中間往目前的拿法挪一小步。
  function follow(k) {
    const side = home.reduce((n, v, i) => n + v * raw[i], 0) < 0 ? -1 : 1;
    home = unit(home.map((v, i) => v + (side * raw[i] - v) * k));
  }
  function read(event) {
    if (event.beta == null || event.gamma == null || performance.now() < pause) return;
    raw = attitude(event.alpha || 0, event.beta, event.gamma);
    home ??= raw;
  }
  function reset(wait = 0) { raw = home = null; pause = performance.now() + wait; }
  function listen() {
    if (listening) return;
    listening = true;
    addEventListener('deviceorientation', read);
    // 轉向或切回分頁後，以當下的拿法重新當作正中間。
    const turned = () => reset(350);
    screen.orientation?.addEventListener?.('change', turned); addEventListener('orientationchange', turned);
    document.addEventListener('visibilitychange', () => reset(document.hidden ? 0 : 200));
    addEventListener('scroll', () => { scrolled = performance.now(); }, { passive: true });
  }

  // 按電源的當下呼叫。iPhone 會跳出詢問，要等觀眾回答；其他手機不用問。回傳 null 表示不必等。
  function ask() {
    if (asked || !supported()) return null;
    asked = true;
    const request = DeviceOrientationEvent.requestPermission;
    if (typeof request !== 'function') { listen(); return null; }
    let refused = false;
    try { refused = !!sessionStorage.getItem(REFUSED); } catch {}
    if (refused) return null;
    let answer;
    try { answer = request.call(DeviceOrientationEvent); } catch { return null; }
    const done = Promise.resolve(answer).then(result => {
      if (result === 'granted') listen();
      else try { sessionStorage.setItem(REFUSED, '1'); } catch {}
    }, () => {});
    // 詢問視窗沒有出現或沒有人回答時，最多等這麼久就照常開機。
    return Promise.race([done, new Promise(resolve => setTimeout(resolve, 6000))]);
  }

  // 每格更新一次，由 草丘.js 呼叫。
  function step(time) {
    const dt = Math.min(.1, Math.max(0, (time - last) / 1000)); last = time;
    let x = 0, y = 0;
    if (raw && !calm.matches) {
      follow(1 - Math.exp(-dt / TILT.recenter));
      // 正中間到目前拿法轉了多少，以手機自己的左右軸、上下軸計算。
      const [w, i, j, k] = home, [W, I, J, K] = raw, side = w * W + i * I + j * J + k * K < 0 ? -2 : 2;
      const aboutX = side * (w * I - i * W - j * K + k * J) / rad, aboutY = side * (w * J - j * W - k * I + i * K) / rad;
      // 轉過頭時正中間跟著走，往回轉立刻有反應，不必先轉回來。
      const far = Math.hypot(aboutX, aboutY) / TILT.reach;
      if (far > 1.15) follow(1 - 1.15 / far);
      const turn = (screen.orientation?.angle ?? window.orientation ?? 0) * rad, c = Math.cos(turn), s = Math.sin(turn);
      const right = -aboutY / TILT.reach, up = aboutX / TILT.reach;
      x = right * c - up * s; y = right * s + up * c;
      const soft = v => Math.tanh(v * 1.25) / Math.tanh(1.25);
      x = Math.max(-1, Math.min(1, soft(x))) * TILT.way[0]; y = Math.max(-1, Math.min(1, soft(y))) * TILT.way[1];
    }
    const busy = performance.now() - scrolled < 260;
    gain += ((busy ? TILT.scrolling : 1) - gain) * (1 - Math.exp(-dt / (busy ? .25 : .7)));
    const k = 1 - Math.exp(-dt / TILT.smooth);
    for (const [axis, v] of [['x', x], ['y', y]]) { held[axis] += (v - held[axis]) * k; now[axis] = Math.abs(held[axis]) < 1e-4 ? 0 : held[axis] * gain; }
    return api.now;
  }
  const api = {
    ask, step, set: TILT, get now() { return raw || now.x || now.y ? now : null; },
    get state() { return { asked: !!asked, listening, receiving: !!raw, gain }; }
  };
  return api;
})();
