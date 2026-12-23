// 全站共用的玻璃。控制列、藥丸按鈕與遊戲裡的返回鍵都用這一份，背後是什麼就折什麼。
// 白話說：把每顆按鈕當成一塊邊緣磨圓的厚玻璃，先算好光從正面穿進去、從背面穿出來會偏多少，
// 再請瀏覽器照這張偏移表搬動按鈕背後的畫面。紅光偏得少、藍光偏得多，彩邊是這樣分出來的，沒有另外上色。
// 邊緣往內折的弧面參考 React Bits 的 GlassSurface，各色光用不同折射率參考 FluidGlass（MIT＋Commons Clause）。
// 兩者都是自己畫一塊 3D 畫布，這裡改用瀏覽器內建濾鏡重寫，才能折到網頁上所有東西。
const GLASS = {
  ior: 1.48,          // 折射率。水 1.33、玻璃 1.5，越大邊緣彎得越多
  dispersion: .14,    // 紅與藍的折射率各差多少，越大彩邊越寬
  bevel: .5,          // 磨圓的邊有多寬，佔高度的幾成
  height: 1.05,       // 弧面有多鼓，1 是正圓
  depth: 28,          // 玻璃背面離後方畫面多遠（像素），越遠搬得越多
  frost: .8,          // 中央的霧面（像素），讓圖示在複雜背景上讀得清楚
  shine: 1,           // 反光強度
  caustic: .75        // 對角的彩光散得多開
};
const Glass = (() => {
  const NS = 'http://www.w3.org/2000/svg', root = document.documentElement;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
  const calm = matchMedia('(prefers-reduced-motion:reduce)'), opaque = matchMedia('(prefers-reduced-transparency:reduce)');
  // Safari 與 Firefox 還不能拿自訂濾鏡處理背後的畫面，改用霧面，反光照畫。
  const agent = navigator.userAgent, bends = /Chrom(e|ium)\//.test(agent) && CSS.supports('backdrop-filter', 'url(#a)');
  // 五段波長由紅到藍。每段搬一次，再照比例合回紅綠藍，中間的顏色才連續。
  const TAPS = [-1, -.5, 0, .5, 1], MIX = [[.62, .38, 0, 0, 0], [0, .28, .44, .28, 0], [0, 0, 0, .38, .62]];
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
  const items = new Map(); let count = 0;

  // 離邊 d 像素的地方，光往內偏幾像素。先進弧面折一次，走到平的背面再折一次。
  function profile(bevel, n) {
    const rows = 256, out = new Float32Array(rows + 1), H = bevel * GLASS.height;
    for (let i = 0; i <= rows; i++) {
      const u = 1 - i / rows; if (u <= 0) continue;
      const round = Math.sqrt(Math.max(1e-4, 1 - u * u)), into = Math.atan(H / bevel * u / round);
      const turn = into - Math.asin(Math.sin(into) / n), leave = Math.min(.94, n * Math.sin(turn));
      out[i] = Math.tan(turn) * (H * round + 3) + GLASS.depth * leave / Math.sqrt(1 - leave * leave);
    }
    return out;
  }
  // 到邊的距離與朝外的方向。圓角用四次曲線，直邊接圓弧時沒有折痕。
  function field(w, h, r, x, y) {
    const px = x - w / 2, py = y - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
    const ax = Math.max(qx, 0), ay = Math.max(qy, 0), len = Math.hypot(ax, ay);
    let nx = 0, ny = 0;
    if (len > 1e-4) { nx = ax / len; ny = ay / len; } else if (qx > qy) nx = 1; else ny = 1;
    return [r - len - Math.min(Math.max(qx, qy), 0), nx * Math.sign(px || 1), ny * Math.sign(py || 1)];
  }
  const paint = (w, h, each) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), img = g.createImageData(w, h); each(img.data); g.putImageData(img, 0, 0); return c.toDataURL();
  };

  function build(item) {
    const { w, h, r, bevel, id } = item, scale = 2;                    // 偏移表用兩倍解析度，邊緣才順
    const lines = TAPS.map(t => profile(bevel, GLASS.ior + t * GLASS.dispersion)), most = Math.max(...lines.map(l => Math.max(...l))), W = w * scale, H = h * scale;
    const cells = new Float32Array(W * H * 3);
    for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 3) { const f = field(w, h, r, (x + .5) / scale, (y + .5) / scale); cells[k] = f[0]; cells[k + 1] = f[1]; cells[k + 2] = f[2]; }
    const maps = lines.map(line => paint(W, H, data => {
      for (let i = 0, k = 0; k < cells.length; i += 4, k += 3) {
        const at = clamp(cells[k] / bevel) * 256, j = Math.min(255, at | 0), s = (line[j] + (line[j + 1] - line[j]) * (at - j)) / most;
        data[i] = 127.5 - 127.5 * cells[k + 1] * s; data[i + 1] = 127.5 - 127.5 * cells[k + 2] * s; data[i + 2] = 0; data[i + 3] = 255;
      }
    }));
    // 中央的霧面範圍。邊緣留清楚的折射。
    const core = paint(W, H, data => { for (let i = 0, k = 0; k < cells.length; i += 4, k += 3) data[i + 3] = 255 * smooth((cells[k] / bevel - .55) / .6); });
    const image = (href, name) => `<feImage href="${href}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="${name}"/>`;
    let body = '';
    TAPS.forEach((_, i) => {
      const [a, b, c] = MIX.map(row => row[i]);
      body += image(maps[i], 'm' + i) + `<feDisplacementMap in="SourceGraphic" in2="m${i}" scale="${2 * most}" xChannelSelector="R" yChannelSelector="G"/>` +
        `<feColorMatrix values="${a} 0 0 0 0 0 ${b} 0 0 0 0 0 ${c} 0 0 0 0 0 1 0" result="t${i}"/>`;
      if (i) body += `<feComposite in="${i > 1 ? 'sum' : 't0'}" in2="t${i}" operator="arithmetic" k2="1" k3="1" result="sum"/>`;
    });
    body += image(core, 'core') + `<feGaussianBlur in="SourceGraphic" stdDeviation="${GLASS.frost}" result="soft"/><feComposite in="soft" in2="core" operator="in" result="heart"/><feMerge><feMergeNode in="sum"/><feMergeNode in="heart"/></feMerge>`;
    let filter = item.filter;
    if (!filter) { filter = item.filter = document.createElementNS(NS, 'filter'); filter.id = id; svg.append(filter); }
    for (const [k, v] of Object.entries({ filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h, 'color-interpolation-filters': 'sRGB' })) filter.setAttribute(k, v);
    filter.innerHTML = body;
  }

  // 反光。越貼近邊、玻璃越斜，映到周圍的光越多，這也是暗處還看得出厚度的原因。
  function light(item) {
    const { w, h, r, bevel, lamp } = item, scale = Math.min(2, Math.max(1.5, devicePixelRatio)), W = Math.round(w * scale), H = Math.round(h * scale);
    if (lamp.width !== W || lamp.height !== H) { lamp.width = W; lamp.height = H; item.cells = null; }
    if (!item.cells) {
      const c = item.cells = new Float32Array(W * H * 5);
      for (let y = 0, k = 0; y < H; y++) for (let x = 0; x < W; x++, k += 5) {
        const [d, nx, ny] = field(w, h, r, (x + .5) / scale, (y + .5) / scale), u = clamp(1 - d / bevel), s = u / Math.sqrt(1.0001 - u * u) * GLASS.height, z = 1 / Math.hypot(1, s);
        c[k] = d; c[k + 1] = nx * s * z; c[k + 2] = ny * s * z; c[k + 3] = z; c[k + 4] = .04 + .96 * (1 - z) ** 5;
      }
    }
    const g = lamp.getContext('2d'), img = g.createImageData(W, H), data = img.data, c = item.cells, noon = root.classList.contains('noon') && !document.body.classList.contains('outdoors') && item.el.dataset.glass !== 'dark';
    // 主燈在左上。光穿過玻璃會聚到對角，紅綠藍聚的位置錯開一點，暗背景上的彩光就是這樣來的。游標靠近時燈跟著走。
    let lx = -.52 + .5 * item.x, ly = -.74 + .4 * item.y, l = Math.hypot(lx, ly, .62); lx /= l; ly /= l; const lz = .62 / l, flat = Math.hypot(lx, ly) || 1;
    const fan = [-1, 0, 1].map(t => { const a = Math.atan2(-ly, -lx) + t * GLASS.dispersion * GLASS.caustic; return [Math.cos(a), Math.sin(a), .80 + t * GLASS.dispersion * GLASS.caustic * .28]; });
    for (let i = 0, k = 0; i < data.length; i += 4, k += 5) {
      const d = c[k]; if (d < -.6) continue;
      const nx = c[k + 1], ny = c[k + 2], z = c[k + 3], F = c[k + 4], edge = clamp(d + .6), side = Math.sqrt(1 - z * z), ex = nx / (side || 1), ey = ny / (side || 1);
      const toward = (ex * lx + ey * ly) / flat, line = Math.exp(-((d - .7) ** 2) / .5);
      if (noon) { const a = clamp(.10 * line + .30 * F + .08 * Math.exp(-((d - bevel * .3) ** 2) / (bevel * bevel * .04)) * (1 - toward) * .5) * edge; data[i] = 24; data[i + 1] = 30; data[i + 2] = 44; data[i + 3] = 255 * a; continue; }
      const key = Math.max(0, nx * lx + ny * ly + z * lz) ** 30 * .62 * side, sky = F * (.30 + .45 * clamp(-ey * .8 + .3)), ring = line * (.12 + .60 * Math.max(0, toward) ** 2 + .20 * Math.max(0, -toward) ** 2);
      const base = (key + sky + ring) * GLASS.shine;
      let most = 0; const out = fan.map(([fx, fy, tilt]) => { const v = base + GLASS.shine * .34 * Math.max(0, ex * fx + ey * fy) ** 7 * Math.exp(-((side - tilt) ** 2) / .02); most = Math.max(most, v); return v; });
      // 亮的蓋在暗的上面，合成一層。
      const a = clamp(most), b = .16 * F * (1 - a), all = a + b; if (all < .002) continue;
      for (let q = 0; q < 3; q++) data[i + q] = 255 * clamp(out[q] / most) * a / all;
      data[i + 3] = 255 * all * edge;
    }
    g.putImageData(img, 0, 0);
  }

  function measure(item) {
    const { el } = item, w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
    if (w === item.w && h === item.h) return;
    const r = Math.min(h / 2, w / 2, parseFloat(getComputedStyle(el).borderRadius) || h / 2);
    Object.assign(item, { w, h, r, bevel: Math.min(24, h * GLASS.bevel, r), cells: null });
    if (bends && !opaque.matches) { build(item); el.style.setProperty('--glass', `url(#${item.id})`); }
    light(item);
  }
  const later = new Set(); let queued = 0;
  const redraw = item => { later.add(item); queued ||= requestAnimationFrame(() => { queued = 0; for (const i of later) if (i.w) light(i); later.clear(); }); };
  const watch = new ResizeObserver(list => list.forEach(e => items.has(e.target) && measure(items.get(e.target))));

  function fit(el) {
    if (items.has(el)) return el;
    if (!svg.isConnected) document.body.append(svg);
    const lamp = document.createElement('canvas'); lamp.className = 'glass-light'; lamp.setAttribute('aria-hidden', 'true');
    const item = { el, lamp, id: 'glass-' + ++count, x: 0, y: 0 };
    items.set(el, item); el.classList.add('glass'); el.prepend(lamp);
    el.addEventListener('pointermove', e => {
      if (calm.matches || e.pointerType === 'touch') return;
      const b = el.getBoundingClientRect(); item.x = 2 * (e.clientX - b.left) / b.width - 1; item.y = 2 * (e.clientY - b.top) / b.height - 1; redraw(item);
    }, { passive: true });
    el.addEventListener('pointerleave', () => { item.x = item.y = 0; redraw(item); });
    measure(item); watch.observe(el, { box: 'border-box' });
    return el;
  }
  const refresh = () => items.forEach(redraw);
  addEventListener('themechange', refresh);
  root.classList.toggle('glass-flat', !bends);
  document.querySelectorAll('[data-glass]').forEach(fit);
  // 調過 GLASS 的數值後呼叫 Glass.rebuild() 就會套用。
  return { fit, refresh, rebuild() { items.forEach(i => { i.w = 0; measure(i); }); }, bends };
})();
