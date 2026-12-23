// 電腦課：鍵盤自己玩落塊（分鏡 8%～26%，滿行停到 28%）。145 試排、146 搬進正式版。
// 方塊照片頭 s. 的「方格聯集」外形，由鍵盤最後一排鍵縫往上投射成光體（144 定稿材質）。
// 劇本由分鏡「電腦課」軌的效果進度驅動：每一步在整數拍跳格，停住就停、倒捲逐步退回；
// 只有餘輝、Q 彈、衝擊等幾百毫秒的小動作依時間收尾，且只在往前越過時觸發。
(() => {

  // 調整值：以一格鍵距為 1。
  const SHAPE = {
    corner: .22,   // 正面看到的轉角半徑（凸角、凹角相同）
    rim: .2,       // 前後緣倒圓半徑
    arc: 12,       // 每個轉角的取樣
    ring: 10       // 每段倒圓的取樣
  };
  const LOOK = {
    deep: 0x0f34e5,       // 片頭 s. 的亮克萊茵藍，格面上方
    near: 0x2f72ff,       // 靠近鍵縫投射源的亮藍
    rows: 8,              // 光幕高度（格）
    density: 1,           // 光體濃度
    curtain: .4,          // 光幕亮度
    spill: 3,             // 照在鍵帽上的藍色反光
    cell: .8              // 一格是幾個鍵距：0.8 讓出塊到落地都留在 16% 的畫面裡
  };
  const FEEL = {
    fly: .55,        // 飛落佔幾拍（越小越快）
    trail: .16,      // 餘輝秒數
    bounce: .07,     // 落地時整體下沉（格）
    squash: .16,     // 落地壓扁比例
    impact: .22      // 滿行衝擊時投影下沉（格）
  };
  // 消行的節奏，兩次共用，進度 0～1：先亮滿 → 停一拍 → 從缺口往兩端碎開 → 上方落下。
  const CLEAR = {
    first: 6.4,      // 第一次消行佔幾拍（一拍約 0.36% 頁面）
    last: 3.4,       // 最後兩行佔頁面的百分之幾
    full: .3,        // 整行亮滿
    hit: .38,        // 命中，開始碎開
    crack: .72,      // 最遠的一格碎開
    drop: .74,       // 上方殘格開始落
    dim: .62,        // 蓄力時其他方塊壓暗多少
    sink: [.2, .36], // 命中時整片下沉幾格（第一次、最後兩行）
    keep: .5         // 第一次消行後，投影光源留下多少餘亮
  };

  // 七種方塊（左下為 0,0），旋轉為順時針，向上鍵一次轉 90°。
  const BASE = {
    I: [[0, 0], [1, 0], [2, 0], [3, 0]], O: [[0, 0], [1, 0], [0, 1], [1, 1]], T: [[0, 0], [1, 0], [2, 0], [1, 1]],
    S: [[0, 0], [1, 0], [1, 1], [2, 1]], Z: [[1, 0], [2, 0], [0, 1], [1, 1]], J: [[0, 0], [1, 0], [2, 0], [0, 1]],
    L: [[0, 0], [1, 0], [2, 0], [2, 1]]
  };
  const normal = cells => {
    const mx = Math.min(...cells.map(c => c[0])), my = Math.min(...cells.map(c => c[1]));
    return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  };
  const shapeOf = (type, rot) => { let c = BASE[type]; for (let i = 0; i < rot; i++) c = c.map(([x, y]) => [y, -x]); return normal(c); };
  // 程式驗算過的堆法：每塊都能從上方直落，過程無空洞、最高四行；第 7 塊 J 轉向後消一行，最後 O 落進中縫消兩行。
  // style：think 出塊後想幾拍、double 連點、overshoot 多走一格再修回、slide 落地後最後一刻滑進、pause 轉向之間停頓。
  const PLAY = [
    { type: 'I', rot: 0, x: 4, think: 2 },
    { type: 'L', rot: 1, x: 2, think: 1, overshoot: true },
    { type: 'L', rot: 3, x: 2, think: 1, double: true, pause: true },
    { type: 'Z', rot: 0, x: 7, think: 0, double: true },
    { type: 'S', rot: 1, x: 8, think: 1, slide: true },
    { type: 'T', rot: 1, x: 6, think: 2, double: true },
    { type: 'J', rot: 3, x: 0, think: 1, pause: true, double: true },
    { type: 'I', rot: 1, x: 0, think: 1, overshoot: true },
    { type: 'O', rot: 0, x: 4, think: 2 }
  ];
  const W = 10, SPAWN = 7, KEY = { left: 'Key_ArrowLeft', right: 'Key_ArrowRight', up: 'Key_ArrowUp', down: 'Key_ArrowDown', start: 'Key_Enter' };

  function outline(cells) {
    const id = (x, y) => x + ',' + y, filled = new Set(cells.map(([x, y]) => id(x, y))), next = new Map();
    for (const [x, y] of cells) {
      // 逆時針走外框：內部永遠在左手邊。
      if (!filled.has(id(x, y - 1))) next.set(id(x, y), [x + 1, y]);
      if (!filled.has(id(x + 1, y))) next.set(id(x + 1, y), [x + 1, y + 1]);
      if (!filled.has(id(x, y + 1))) next.set(id(x + 1, y + 1), [x, y + 1]);
      if (!filled.has(id(x - 1, y))) next.set(id(x, y + 1), [x, y]);
    }
    const start = next.keys().next().value, loop = [];
    let at = start;
    do { const p = at.split(',').map(Number); loop.push(p); at = id(...next.get(at)); } while (at !== start);
    // 只留轉角。
    const corners = [];
    for (let i = 0; i < loop.length; i++) {
      const a = loop[(i + loop.length - 1) % loop.length], p = loop[i], b = loop[(i + 1) % loop.length];
      const d0 = [p[0] - a[0], p[1] - a[1]], d1 = [b[0] - p[0], b[1] - p[1]];
      if (d0[0] * d1[1] - d0[1] * d1[0]) corners.push({ p, d0, d1, convex: d0[0] * d1[1] - d0[1] * d1[0] > 0 });
    }
    return corners;
  }

  // 內縮 rim 後的外框，再沿法線掃出前後倒圓；法線直接由掃掠方向算，曲面接縫完全連續。
  function blockGeometry(T, cells, arc = SHAPE.arc, ring = SHAPE.ring) {
    const r = SHAPE.corner, b = SHAPE.rim, c = [], m = [];
    for (const { p, d0, d1, convex } of outline(cells)) {
      const l0 = [-d0[1], d0[0]], l1 = [-d1[1], d1[0]];
      const P = [p[0] + b * (l0[0] + l1[0]), p[1] + b * (l0[1] + l1[1])];
      const R = convex ? Math.max(r - b, 1e-3) : r + b, n = convex ? l0 : [-l0[0], -l0[1]];
      const t0 = [P[0] - d0[0] * R, P[1] - d0[1] * R];
      for (let i = 0; i <= arc; i++) {
        const q = i / arc * Math.PI / 2, s = Math.sin(q), k = Math.cos(q);
        c.push([t0[0] + (d0[0] * s + n[0] * (1 - k)) * R, t0[1] + (d0[1] * s + n[1] * (1 - k)) * R]);
        const t = [d0[0] * k + n[0] * s, d0[1] * k + n[1] * s];
        m.push([t[1], -t[0]]);
      }
    }
    const h = .5 - b, rings = [];
    for (let k = 0; k <= ring; k++) { const q = -Math.PI / 2 + k / ring * Math.PI / 2; rings.push([Math.cos(q), -h + b * Math.sin(q), Math.sin(q)]); }
    for (let k = 0; k <= ring; k++) { const q = k / ring * Math.PI / 2; rings.push([Math.cos(q), h + b * Math.sin(q), Math.sin(q)]); }
    const pos = [], nor = [], index = [], J = c.length, K = rings.length;
    for (let j = 0; j < J; j++) for (const [w, z, nz] of rings) {
      pos.push(c[j][0] + m[j][0] * b * w, c[j][1] + m[j][1] * b * w, z);
      nor.push(m[j][0] * w, m[j][1] * w, nz);
    }
    for (let j = 0; j < J; j++) for (let k = 0; k < K - 1; k++) {
      const a = j * K + k, e = ((j + 1) % J) * K + k;
      index.push(a, e, e + 1, a, e + 1, a + 1);
    }
    // 前後兩面。
    const contour = c.map(([x, y]) => new T.Vector2(x, y));
    const faces = T.ShapeUtils.triangulateShape(contour, []);
    for (const side of [-1, 1]) {
      const base = pos.length / 3;
      for (const [x, y] of c) { pos.push(x, y, side * (h + b)); nor.push(0, 0, side); }
      for (let [i, j, k] of faces) {
        const area = (c[j][0] - c[i][0]) * (c[k][1] - c[i][1]) - (c[j][1] - c[i][1]) * (c[k][0] - c[i][0]);
        if ((area > 0) !== (side > 0)) [j, k] = [k, j];
        index.push(base + i, base + j, base + k);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setIndex(index);
    return g;
  }
  // 頁首機身化成的落塊用同一份外形，改這裡兩邊一起變。
  window.BlockForm = { BASE, geometry: blockGeometry };

  // ── 劇本：把每一拍的動作排成事件，任何進度的畫面都由事件重算。
  function script() {
    const events = [], presses = [];
    const board = new Map();          // "x,y" → 第幾塊
    const key = (x, y) => x + ',' + y;
    const free = (cells, x, y) => cells.every(([a, b]) => x + a >= 0 && x + a < W && y + b >= 0 && !board.has(key(x + a, y + b)));
    const landY = (cells, x) => { let y = SPAWN + 2; while (free(cells, x, y - 1)) y--; return y; };
    const press = (name, t, hold = .32) => presses.push({ name, t, until: t + hold });
    let c = 0;
    press(KEY.start, c, .45); c += 1.5;                 // 鍵盤先自己敲下開局
    PLAY.forEach((p, index) => {
      let rot = 0, cells = shapeOf(p.type, 0), x = 3, y = SPAWN;
      const at = (t, kind, extra) => events.push({ t, kind, index, type: p.type, rot, x, y, ...extra });
      at(c, 'spawn');
      const fall = () => { if (y - 1 >= 4 && free(cells, x, y - 1)) { y--; at(c, 'step'); } };
      // 想一想：照固定節拍往下掉。
      for (let i = 0; i < p.think; i++) { c += 1; fall(); }
      // 轉向。
      for (let i = 0; i < p.rot; i++) {
        c += i && p.pause ? 1.1 : .9;
        rot = (rot + 1) % 4; cells = shapeOf(p.type, rot); x = Math.min(x, W - Math.max(...cells.map(q => q[0])) - 1);
        press(KEY.up, c); at(c, 'step');
        if (i % 2) { c += .6; fall(); }
      }
      // 移動：連點時兩下相隔半拍；多走一格時停一下再按回來。
      let target = p.x, slideFrom = null;
      if (p.slide) for (const d of [1, -1]) {
        const sx = p.x + d;
        if (sx >= 0 && free(cells, sx, landY(cells, sx)) && landY(cells, sx) === landY(cells, p.x) && free(cells, p.x, landY(cells, p.x))) { slideFrom = sx; break; }
      }
      if (slideFrom !== null) target = slideFrom;
      const path = [];
      const dir = Math.sign(target - x);
      for (let k = x; k !== target; k += dir) path.push(dir);
      if (p.overshoot && path.length && free(cells, target + dir, y)) path.push(dir, -dir);
      path.forEach((d, i) => {
        c += p.double && i % 2 ? .38 : (p.overshoot && i === path.length - 1 ? 1.2 : .9);
        x += d; press(d > 0 ? KEY.right : KEY.left, c, .22); at(c, 'step');
        if (!p.double && i % 2) { c += .5; fall(); }
      });
      // 飛落：按住向下鍵，一拍內加速落到底。
      c += .8;
      const from = y, to = landY(cells, x);
      press(KEY.down, c, FEEL.fly + .25);
      at(c, 'fly', { from, to, dur: FEEL.fly });
      y = to; c += FEEL.fly;
      at(c, 'land');
      if (slideFrom !== null) { c += .45; x = p.x; press(slideFrom > p.x ? KEY.left : KEY.right, c, .22); at(c, 'step'); }
      c += .5;
      for (const [a, b] of cells) board.set(key(x + a, y + b), index);
      at(c, 'lock', { cells: cells.map(([a, b]) => [x + a, y + b]) });
      // 消行。
      const full = [];
      for (let r = 0; r < 10; r++) { let n = 0; for (let q = 0; q < W; q++) n += board.has(key(q, r)); if (n === W) full.push(r); }
      if (full.length) {
        const center = x + Math.max(...cells.map(q => q[0])) / 2 + .5;
        const last = index === PLAY.length - 1;
        at(c, 'clear', { rows: full, center, last });
        if (!last) {
          // 前段：亮滿、碎進鍵縫，上面的行再落下。
          c += CLEAR.first;
          const moved = new Map();
          for (const [k2, v] of board) {
            const [q, r] = k2.split(',').map(Number);
            if (full.includes(r)) continue;
            moved.set(key(q, r - full.filter(f => f < r).length), v);
          }
          board.clear(); for (const [k2, v] of moved) board.set(k2, v);
          at(c, 'drop');
          c += .6;
        } else c += .8;
      }
      c += .7;
    });
    // 事件附上當下整個盤面，重算時直接取用。
    return { events, presses, beats: c };
  }

  function setup({ T, rigs, keys, renderer, camera }) {
    const rig = rigs.get('KeyboardPivot');
    if (!rig) return;
    const board3d = rig.node;
    board3d.updateWorldMatrix(true, true);
    const local = name => board3d.worldToLocal(keys.get(name).node.getWorldPosition(new T.Vector3()));
    const left = local('Key_ArrowLeft'), down = local('Key_ArrowDown');
    const pitch = left.distanceTo(down);
    const caps = new T.Box3(), toBoard = board3d.matrixWorld.clone().invert(), m = new T.Matrix4();
    for (const [name, k] of keys) if (name.startsWith('Key_')) k.node.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.boundingBox || o.geometry.computeBoundingBox();
      caps.union(o.geometry.boundingBox.clone().applyMatrix4(m.multiplyMatrices(toBoard, o.matrixWorld)));
    });
    // 格面：十欄，中線對準方向鍵；底線是最後一排鍵帽的後緣。
    const grid = new T.Group();
    const cell = pitch * LOOK.cell;
    grid.position.set(down.x - 5 * cell, caps.max.y, caps.min.z - .6 * cell);
    grid.scale.setScalar(cell);
    board3d.add(grid);
    const stack = new T.Group();        // 投影本身：落地與衝擊時整片微沉再彈回
    grid.add(stack);

    const prism = (window.MeadowStoryboard?.opening?.prismColors || ['#fd085d', '#adfe16', '#ffea00']).map(h => new T.Color(h));
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const common = {
      time: { value: 0 }, toGrid: { value: new T.Matrix4() }, rows: { value: LOOK.rows },
      deep: { value: new T.Color(LOOK.deep) }, near: { value: new T.Color(LOOK.near) }, prism: { value: prism },
      clearLo: { value: -9 }, clearHi: { value: -9 }, clearCenter: { value: 5 }, clearT: { value: 0 }, clearHot: { value: 0 }, clearGone: { value: 0 }, clearDim: { value: 0 }, boost: { value: 0 }
    };
    const vertex = `
      uniform mat4 toGrid;
      varying vec3 vGrid; varying vec3 vNormal; varying vec3 vView;
      void main(){
        vec4 world = modelMatrix * vec4(position, 1.);
        vGrid = (toGrid * world).xyz;
        vec4 view = viewMatrix * world;
        vView = -view.xyz; vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * view;
      }`;
    const head = `
      uniform float time, rows, clearLo, clearHi, clearCenter, clearT, clearHot, clearGone, clearDim, boost; uniform vec3 deep, near, prism[3];
      varying vec3 vGrid; varying vec3 vNormal; varying vec3 vView;
      vec3 hue(float t){ t = fract(t);
        return t < .333 ? mix(prism[0], prism[1], t * 3.) : t < .667 ? mix(prism[1], prism[2], t * 3. - 1.) : mix(prism[2], prism[0], t * 3. - 2.); }
      float lift(){ return clamp(vGrid.y / rows, 0., 1.); }
      float scanAt(){ return pow(.5 + .5 * sin((vGrid.y - time * .9) * 31.4), 8.); }
      float sweepAt(){ return exp(-pow((fract(vGrid.y / (rows + 2.) - time * .16) - .5) * 9., 2.)); }`;
    const tail = `#include <tonemapping_fragment>
      #include <colorspace_fragment>`;
    const blockMaterial = new T.ShaderMaterial({
      uniforms: { ...common, density: { value: LOOK.density }, ghost: { value: 0 }, flash: { value: 0 }, baseY: { value: 0 } },
      vertexShader: vertex, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      fragmentShader: head + `
        uniform float density, ghost, flash, baseY;
        void main(){
          float h = lift();
          float edge = 1. - abs(dot(normalize(vNormal), normalize(vView)));
          float rim = pow(edge, 1.7);
          vec3 base = mix(near, deep, smoothstep(0., .9, h));
          vec2 px = fract(vGrid.xy * 5.) - .5;
          float dots = smoothstep(.42, .18, length(px));
          vec2 cell = abs(fract(vGrid.xy) - .5);
          float seam = smoothstep(.43, .5, max(cell.x, cell.y));
          float scan = scanAt(), sweep = sweepAt();
          vec3 flow = hue(vGrid.x * .07 + vGrid.y * .05 - time * .05 + edge * .5);
          float fade = 1. - .55 * h;
          // 滿行：從補上的缺口往兩端一格一格亮滿，再照同樣順序碎開。
          float inRow = step(clearLo, vGrid.y + .02) * step(vGrid.y - .02, clearHi);
          float column = abs(floor(clamp(vGrid.x, 0., 9.99)) + .5 - clearCenter);
          if (inRow > .5 && column < clearGone) discard;
          float lit = inRow * smoothstep(0., .9, clearT - column);
          float crisp = inRow * (clearHot + exp(-pow((clearT - column - .7) / .8, 2.)) * step(.01, clearT) * .55
            + smoothstep(1.3, .2, column - clearGone) * step(.01, clearGone) * .55);
          // 鎖定：光從方塊底邊往上閃一下。
          float lock = flash * exp(-max(vGrid.y - baseY, 0.) * 1.6);
          vec3 col = base * (.55 + .45 * dots + rim * 1.2) + flow * rim * rim * .35 + near * (scan * .25 + sweep * .35 + seam * .4)
            + near * (lit * (1.2 + seam * 1.5 + dots * .6) + lock * 1.4 + boost * (scan * 1.4 + seam * .8))
            + vec3(.45, .85, 1.) * crisp * (.5 + seam * .6 + rim * .5);
          float a = (.12 + .45 * rim + .06 * dots + .08 * scan + .1 * sweep + .15 * seam) * density * fade
            + (lit * .55 + crisp * .4 + lock * .45 + boost * .25 * (scan + seam)) * density;
          a *= 1. - clearDim * (1. - inRow);
          a *= mix(1., rim * .6, ghost);
          gl_FragColor = vec4(col, a);
          ` + tail + `
        }`
    });
    const curtainMaterial = new T.ShaderMaterial({
      uniforms: { ...common, glow: { value: LOOK.curtain } },
      vertexShader: vertex, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      fragmentShader: head + `
        uniform float glow;
        void main(){
          float h = lift();
          float source = exp(-vGrid.y * 4.) * 1.2 + exp(-vGrid.y * .7) * .3;
          float col = smoothstep(.48, .5, abs(fract(vGrid.x) - .5)) * .25;
          float scan = scanAt() * (.25 + boost * 1.6);
          float side = smoothstep(0., .6, vGrid.x) * smoothstep(10., 9.4, vGrid.x);
          float a = (source * (1. + boost * 1.5) + (col + scan) * (1. - h)) * side * glow;
          gl_FragColor = vec4(mix(near, deep, h), a);
          ` + tail + `
        }`
    });
    LightInk.adopt(T, blockMaterial); LightInk.adopt(T, curtainMaterial, .3);
    const curtain = new T.Mesh(new T.PlaneGeometry(10, LOOK.rows), curtainMaterial);
    curtain.position.set(5, LOOK.rows / 2, 0);
    curtain.renderOrder = 1;
    // 格子座標等整組擺好、真正要畫時才算。早一步算會用到上一刻的位置，光幕就爆成整片白。
    curtain.onBeforeRender = () => common.toGrid.value.copy(grid.matrixWorld).invert();
    stack.add(curtain);
    const spill = new T.PointLight(0x2f5bff, LOOK.spill, 0, 2);
    spill.position.set(5, .6, 1.2);
    grid.add(spill);
    const worldPitch = cell * new T.Vector3().setFromMatrixScale(board3d.matrixWorld).x;
    const spillBase = LOOK.spill * worldPitch * worldPitch;
    spill.intensity = spillBase;

    // ── 網格與材質池
    const geometries = new Map();
    const geometryOf = cells => {
      const n = normal(cells), id = n.join(';');
      if (!geometries.has(id)) geometries.set(id, blockGeometry(T, n));
      return geometries.get(id);
    };
    const pool = [];
    let used = 0;
    const meshFor = () => {
      if (used === pool.length) {
        const material = blockMaterial.clone();
        LightInk.adopt(T, material);
        Object.assign(material.uniforms, common);
        const mesh = new T.Mesh(undefined, material);
        mesh.renderOrder = 2; stack.add(mesh); pool.push(mesh);
      }
      const mesh = pool[used++];
      mesh.visible = true; mesh.scale.set(1, 1, 1);
      const u = mesh.material.uniforms;
      u.density.value = LOOK.density; u.ghost.value = 0; u.flash.value = 0; u.baseY.value = 0;
      return mesh;
    };
    // 放一組格子：cells 是格座標；squash 依底邊壓扁、stretch 拉長。
    const place = (cells, { density = 1, ghost = 0, flash = 0, sy = 1, dy = 0 } = {}) => {
      const mesh = meshFor(), minX = Math.min(...cells.map(c => c[0])), minY = Math.min(...cells.map(c => c[1]));
      const maxX = Math.max(...cells.map(c => c[0])) + 1;
      mesh.geometry = geometryOf(cells);
      const sx = 1 + (1 - sy) * .55, w = maxX - minX;
      mesh.scale.set(sx, sy, 1);
      mesh.position.set(minX + w * (1 - sx) / 2, minY + dy, 0);
      const u = mesh.material.uniforms;
      u.density.value = LOOK.density * density; u.ghost.value = ghost; u.flash.value = flash; u.baseY.value = minY + dy;
      return mesh;
    };
    // 依塊別切成相連的格群，每群一個聯集網格。
    const groups = cellMap => {
      const byPiece = new Map();
      for (const [k, v] of cellMap) { if (!byPiece.has(v)) byPiece.set(v, []); byPiece.get(v).push(k.split(',').map(Number)); }
      const out = [];
      for (const [piece, list] of byPiece) {
        const left = new Set(list.map(c => c.join(',')));
        while (left.size) {
          const first = left.values().next().value; left.delete(first);
          const part = [first.split(',').map(Number)], queue = [part[0]];
          while (queue.length) {
            const [x, y] = queue.pop();
            for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
              const id = (x + a) + ',' + (y + b);
              if (left.has(id)) { left.delete(id); const c = [x + a, y + b]; part.push(c); queue.push(c); }
            }
          }
          out.push({ piece, cells: part });
        }
      }
      return out;
    };

    // ── 劇本與逐拍狀態
    const plan = buildPlan();
    const keyOf = (x, y) => x + ',' + y;
    // 某一拍的盤面、正在動的方塊、正在消的行。
    function stateAt(b) {
      let active = null, clearing = null, cells = new Map(), lastLand = null;
      for (const e of plan.events) {
        if (e.t > b) break;
        if (e.kind === 'spawn' || e.kind === 'step') active = { ...e, cells: shapeOf(e.type, e.rot) };
        if (e.kind === 'fly') active = { ...e, cells: shapeOf(e.type, e.rot) };
        if (e.kind === 'land') { active = { ...e, cells: shapeOf(e.type, e.rot) }; lastLand = e; }
        if (e.kind === 'lock') { for (const [x, y] of e.cells) cells.set(keyOf(x, y), e.index); active = null; }
        if (e.kind === 'clear') clearing = e;
        if (e.kind === 'drop') { cells = new Map(e.board); clearing = null; }
      }
      return { active, clearing, cells, lastLand };
    }
    function buildPlan() {
      const s = script();
      // 把每次消行後的盤面也算好，倒捲時直接取用。
      const cells = new Map();
      for (const e of s.events) {
        if (e.kind === 'lock') for (const [x, y] of e.cells) cells.set(x + ',' + y, e.index);
        if (e.kind === 'clear') e.before = new Map(cells);
        if (e.kind === 'drop') {
          const rows = [...s.events].reverse().find(q => q.kind === 'clear' && q.t <= e.t).rows;
          const next = new Map();
          for (const [k, v] of cells) {
            const [x, y] = k.split(',').map(Number);
            if (rows.includes(y)) continue;
            next.set(x + ',' + (y - rows.filter(r => r < y).length), v);
          }
          cells.clear(); for (const [k, v] of next) cells.set(k, v);
          e.board = [...next];
        }
      }
      return s;
    }

    // ── 依時間收尾的小動作（只在往前越過時觸發）
    const pulses = [];          // { kind, born, index }
    const trails = [];          // { cells, born }
    let lastBeat = -1, lastActive = null;
    const spring = (t, amp, decay, period) => t < 0 ? 0 : amp * Math.exp(-t / decay) * Math.cos(2 * Math.PI * t / period);

    const state = window.LessonBlocks = { grid, stack, blockMaterial, curtainMaterial, common, spill, caps, pitch, worldPitch, plan, beat: -1, CLEAR, clears: [], shock: { age: 1e9, center: 5, amp: 0 }, clearAt, pageOf };
    const ease = (a, z, x) => { const q = Math.min(1, Math.max(0, (x - a) / (z - a))); return q * q * (3 - 2 * q); };
    // 兩次消行：缺口、最遠幾格，以及各自的進度。進度直接由頁面百分比換算，倒捲同位。
    for (const e of plan.events) if (e.kind === 'clear') state.clears.push(Object.assign(e, { far: Math.max(e.center, 10 - e.center) - .5 }));
    // 消行時切開的方塊外形先建好，第一次捲到不停頓。
    for (const e of plan.events) {
      if (e.kind === 'drop') for (const { cells } of groups(new Map(e.board))) geometryOf(cells);
      if (e.kind !== 'clear') continue;
      const cut = [new Map(), new Map()];
      for (const [k, v] of e.before) cut[+e.rows.includes(+k.split(',')[1])].set(k, v);
      for (const part of cut) for (const { cells } of groups(part)) geometryOf(cells);
    }
    // 第 d 格（離缺口幾格）在哪個進度碎開。
    state.crack = (e, d) => CLEAR.hit + (CLEAR.crack - CLEAR.hit) * (d - .5) / Math.max(1, e.far - .5);
    function clearAt(i) {
      const e = state.clears[i], from = pageOf((e.t + 1) / (plan.beats + 1) * 100);
      const to = e.last ? from + CLEAR.last : pageOf((e.t + CLEAR.first + 1) / (plan.beats + 1) * 100);
      return (page - from) / (to - from);
    }
    let lastClear = [-1, -1], drawn = -1;
    // 先把兩種光體材質編譯好，第一次捲到電腦課不卡。
    {
      const warm = new T.Scene(), box = new T.Mesh(blockGeometry(T, [[0, 0]]), blockMaterial);
      warm.add(box, new T.Mesh(curtain.geometry, curtainMaterial));
      try { renderer.compile(warm, camera); } catch {}
    }

    return now => {
      // 電腦課開局前（劇本起點前 0.6%）請金蝶碰完當下那顆鍵就離開。
      const score = window.MeadowScore, start = lessonStart();
      // 減少動態時只在捲動時重畫，星芒又隔一格才更新。停下後補畫一格，不留上一個畫面的光。
      if (still.matches && page !== drawn) requestAnimationFrame(() => window.dispatchEvent(new Event('scorechange')));
      drawn = page;
      window.MeadowActor?.dismiss?.(!!score && !score.editing && start !== null && score.time >= start - .6);
      grid.visible = vanishLevel() > .9;
      if (!grid.visible) { state.beat = -1; return; }
      const sec = now / 1000;
      if (!still.matches) common.time.value = sec;

      // 效果進度 0 → 尚未開局；100 → 最後一拍（滿行停住）。
      const b = state.beat = lesson <= 0 ? -1 : Math.min(plan.beats, lesson / 100 * (plan.beats + 1) - 1);
      // 往前越過的事件觸發收尾動作；倒捲不重播。
      if (b > lastBeat && !still.matches) for (const e of plan.events) {
        if (e.t <= lastBeat || e.t > b) continue;
        if (e.kind === 'land' || e.kind === 'drop') pulses.push({ kind: 'land', born: sec, index: e.index });
        if (e.kind === 'lock') pulses.push({ kind: 'lock', born: sec, index: e.index });
      }
      lastBeat = b;
      // 命中：往前越過才出一次震波，快速捲過也看得到。倒捲立刻收掉。
      const steps = state.clears.map((e, i) => clearAt(i));
      steps.forEach((c, i) => {
        if (c < lastClear[i]) { for (let k = pulses.length - 1; k >= 0; k--) if (pulses[k].kind === 'impact') pulses.splice(k, 1); }
        else if (lastClear[i] < CLEAR.hit && c >= CLEAR.hit && c < 6 && !still.matches) pulses.push({ kind: 'impact', born: sec, index: i });
      });
      lastClear = steps;

      used = 0;
      const { active, clearing, cells } = b < 0 ? { cells: new Map() } : stateAt(b);
      const age = kind => { let best = null; for (const q of pulses) if (q.kind === kind && (!best || q.born > best.born)) best = q; return best ? sec - best.born : 1e9; };
      const pieceAge = (kind, index) => { let best = null; for (const q of pulses) if (q.kind === kind && q.index === index && (!best || q.born > best.born)) best = q; return best ? sec - best.born : 1e9; };

      // 整體微沉回彈：落地小、滿行衝擊大。消行的蓄力與下沉跟著捲動，停在哪裡都看得到。
      const landAge = age('land'), impactAge = age('impact');
      const impact = pulses.findLast(q => q.kind === 'impact');
      Object.assign(state.shock, impact ? { age: impactAge, center: state.clears[impact.index].center, amp: impact.index ? 1 : .8 } : { age: 1e9 });
      stack.position.y = -spring(landAge, FEEL.bounce, .1, .24);
      steps.forEach((c, i) => {
        if (c <= 0 || c > 2) return;
        const q = Math.max(0, c - CLEAR.hit);
        stack.position.y += .09 * ease(.04, CLEAR.hit, c) * (1 - ease(CLEAR.hit, CLEAR.hit + .06, c)) - CLEAR.sink[i] * 1.9 * Math.exp(-q * 9) * Math.sin(q * 15);
      });

      // 盤面（消行時把那幾行另外拆出來，好讓它們縮回鍵縫）。
      let rest = cells, rowCells = null, step = -1, fall = 0, sunk = 0;
      if (clearing) {
        rest = new Map(); rowCells = new Map();
        for (const [k, v] of clearing.before) (clearing.rows.includes(+k.split(',')[1]) ? rowCells : rest).set(k, v);
        step = steps[state.clears.indexOf(clearing)];
        common.clearLo.value = Math.min(...clearing.rows); common.clearHi.value = Math.max(...clearing.rows) + 1;
        common.clearCenter.value = clearing.center;
        common.clearT.value = Math.max(0, step) / CLEAR.full * (clearing.far + 1.5);
        common.clearHot.value = ease(CLEAR.full - .02, CLEAR.hit, step) * (.62 - .5 * ease(CLEAR.hit, CLEAR.hit + .12, step));
        common.clearGone.value = step < CLEAR.hit ? 0 : .51 + (step - CLEAR.hit) / (CLEAR.crack - CLEAR.hit) * Math.max(1, clearing.far - .5);
        common.clearDim.value = CLEAR.dim * ease(.02, CLEAR.full, step) * (1 - ease(CLEAR.crack, 1, step));
        // 殘格越落越快。最後兩行落定後，剩下的也沿同一道鍵縫收走。
        fall = clearing.rows.length * Math.min(1, Math.max(0, (step - CLEAR.drop) / (1 - CLEAR.drop))) ** 2.2;
        if (clearing.last) sunk = ease(1, 1.34, step);
      } else {
        common.clearLo.value = common.clearHi.value = -9;
        common.clearT.value = common.clearHot.value = common.clearGone.value = common.clearDim.value = 0;
      }
      const stored = ease(CLEAR.crack, 1.1, steps[0]) * (1 - .45 * ease(1.4, 3.4, steps[0]));
      curtainMaterial.uniforms.glow.value = LOOK.curtain * (1 + CLEAR.keep * stored) * (1 - ease(.9, 1.34, steps[1]));
      for (const { piece, cells: part } of groups(rest)) {
        const t = pieceAge('land', piece), lt = pieceAge('lock', piece);
        place(part, { sy: (1 - spring(t, FEEL.squash, .09, .2)) * (1 - .7 * sunk), dy: -fall - 1.1 * sunk, density: 1 - sunk, flash: lt < 1 ? Math.exp(-lt / .18) : 0 });
      }
      if (rowCells) {
        if (step < CLEAR.crack) for (const { cells: part } of groups(rowCells)) place(part);
      }
      // 正在動的方塊、落點預告與餘輝。
      if (active) {
        let y = active.y, sy = 1;
        if (active.kind === 'fly') {
          const f = Math.min(1, (b - active.t) / active.dur);
          y = active.from + (active.to - active.from) * f * f * f;   // 越落越快，像用飛的
          sy = 1 + .22 * Math.sin(Math.min(1, f * 1.15) * Math.PI) ;
        }
        const shape = active.cells.map(([a, c]) => [active.x + a, c]);
        const tLand = pieceAge('land', active.index);
        if (active.kind !== 'fly' && tLand < 1) sy = 1 - spring(tLand, FEEL.squash, .09, .2);
        place(shape, { sy, dy: y });
        // 落點預告：還在空中才顯示。
        if (active.kind === 'spawn' || active.kind === 'step') {
          let gy = active.y;
          const occupied = (x, yy) => yy < 0 || cells.has(keyOf(x, yy));
          while (!active.cells.some(([a, c]) => occupied(active.x + a, gy - 1 + c))) gy--;
          if (gy < active.y) place(active.cells.map(([a, c]) => [active.x + a, gy + c]), { ghost: 1, density: .45 });
        }
        // 每跳一格在舊位置留下餘輝；飛落時沿路每格都留。
        const sig = active.index + ':' + active.x + ':' + Math.round(y) + ':' + active.rot;
        if (lastActive && lastActive.sig !== sig && !still.matches) {
          const fromY = lastActive.y, toY = Math.round(y);
          const n = Math.max(1, Math.abs(fromY - toY));
          for (let i = 0; i < n; i++) trails.push({ cells: lastActive.cells.map(([a, c]) => [lastActive.x + a, fromY + (toY - fromY) * i / n + c]), born: sec });
        }
        lastActive = { sig, x: active.x, y: Math.round(y), cells: active.cells };
      } else lastActive = null;
      for (let i = trails.length - 1; i >= 0; i--) {
        const k = (sec - trails[i].born) / FEEL.trail;
        if (k >= 1 || trails.length > 24) { trails.splice(i, 1); continue; }
        place(trails[i].cells, { density: .5 * (1 - k) * (1 - k), ghost: .4 });
      }
      for (let i = pulses.length - 1; i >= 0; i--) if (sec - pulses[i].born > 3) pulses.splice(i, 1);
      for (let i = used; i < pool.length; i++) pool[i].visible = false;

      // 滿行衝擊：投影掃描爆亮、鍵帽藍光閃一下。
      common.boost.value = impactAge < 2 ? Math.exp(-impactAge / .35) : 0;
      spill.intensity = spillBase * (1 + 2.4 * common.boost.value + (clearing ? 1.6 * ease(0, CLEAR.hit, step) * (1 - ease(CLEAR.crack, 1.1, step)) : 0) + .35 * stored) * (1 - ease(.9, 1.34, steps[1]));

      // 按鍵：在按下的那段拍數內保持壓下與金光，放開後照原本速度退。
      for (const q of plan.presses) if (b >= q.t && b < q.until) { const k = keys.get(q.name); if (k) k.charge = 1; }
    };
  }
  let vanishLevel = () => 0, lesson = 0, page = 0;
  // 效果進度對應的頁面百分比，跟著分鏡的「電腦課」軌走。
  function pageOf(amount) {
    const keys = window.MeadowScore?.document?.tracks?.find(t => t.id === 'lesson')?.keys || [];
    for (let i = 0; i + 1 < keys.length; i++) {
      const a = keys[i].amount ?? 0, z = keys[i + 1].amount ?? 0;
      if (z > a && amount <= z) return keys[i].t + (amount - a) / (z - a) * (keys[i + 1].t - keys[i].t);
    }
    return keys.length ? keys[keys.length - 1].t : 100;
  }
  // 劇本起點：電腦課軌最後一個效果進度為 0、下一格開始增加的關鍵幀。
  function lessonStart() {
    const keys = window.MeadowScore?.document?.tracks?.find(t => t.id === 'lesson')?.keys;
    if (!keys) return null;
    for (let i = 0; i + 1 < keys.length; i++) if ((keys[i].amount ?? 0) <= 0 && (keys[i + 1].amount ?? 0) > 0) return keys[i].t;
    return null;
  }
  window.MeadowScore?.register({
    id: 'lesson', kind: 'effect', name: '電腦課',
    seek: ({ amount }, { percent }) => { lesson = amount; page = percent; },
    reset: () => { lesson = page = 0; }
  });
  // 播放器建好時（預熱前）掛上，光源與材質一起編譯。
  const hook = ctx => { vanishLevel = () => ctx.vanish; return setup(ctx); };
  if (window.MeadowActor?.extend) window.MeadowActor.extend(hook);
  else (window.MeadowActorExtensions ||= []).push(hook);
})();
