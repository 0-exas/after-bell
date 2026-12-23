// 頁首到電腦課（0～9%）的三件事：螢幕與主機各自漂浮、影子跟著機身淡掉、機身化成方塊落進鍵盤。
// 播放器與分鏡的值都不改。沒有累積狀態，每格由捲動位置直接算出，倒捲與跳段會落在同一個畫面。
(() => {
  // ── 調整值
  // 漂浮：strength 是總強度（0 關掉、1 目前）。y 上下幾公分、sec 一個來回幾秒、sway 水平幾公分、tilt [點頭, 左右看, 側傾] 幾度。
  const FLOAT = {
    strength: 1,
    Breath: { y: 1.9, sec: 5.3, sway: .55, tilt: [1.7, 2.4, 1.1], phase: .4 },   // 像頭：輕、快，會點頭和左右看
    Tower: { y: 1.5, sec: 7.9, sway: .4, tilt: [.8, .7, 1.2], phase: 2.6 }        // 重、慢，只微微側傾
  };
  // 方塊：size 機身拆成多大的格子（公分）。時刻都是頁面百分比。
  const BLOCKS = {
    amount: 1,             // 途中方塊的大小（0 關掉）
    keep: .56,             // 鬆開後留下幾成繞著鍵盤飛，其餘散回亮點牆
    size: innerWidth > 720 ? 2.3 : 2.9,
    loose: .94,            // 飛行時的大小，相對於拼在機身上
    born: [3.5, 4.5],      // 機身淡成線條時，格子由下往上接住外形
    leave: [4.25, 5.15],   // 拼在一起的落塊由下往上鬆開
    fly: 1.25,             // 鬆開到繞上鍵盤要多久
    ring: [30, 78],        // 繞著鍵盤的內外半徑（公分）
    lag: 26,               // 每捲 1%，方塊比鍵盤少轉幾度
    land: [6.5, 7.5],     // 開始往格線上方集合
    rain: 27,              // 落進鍵盤的有幾塊，其餘在外圈縮回亮點牆。再多，同一道的前後兩塊會碰到
    gather: .62, fall: .5  // 集合、落下各要多久。最晚一組在 8.6% 文字出現前落完
  };

  const clamp = x => Math.min(1, Math.max(0, x)), ease = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const page = () => MeadowScore.entryMode ? 0 : MeadowScore.time;

  // 螢幕與主機在擺位外面多一層，電線的接點跟著走。擺位本身（使用者的值）不動。
  function floating({ T, rigs }) {
    const parts = [];
    for (const name of ['Breath', 'Tower']) {
      const rig = rigs.get(name), layer = new T.Group();
      rig.pivot.add(layer); layer.add(rig.float);
      parts.push([layer, FLOAT[name]]);
    }
    let awake = 0, clock = 0, last = 0;
    return (now, t) => {
      const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now;
      // 開機的鏡頭停穩後才慢慢飄起來，待機與擺放部件時不動。
      const on = Home.release >= 1 && !still.matches && !document.body.classList.contains('part-editing');
      awake = on ? Math.min(1, awake + dt / 2.6) : 0;
      if (!awake && !parts[0][0].userData.moved) return;
      clock += dt;
      // 和「漂浮幅度」軌同一段收掉，9% 停在原位。
      const k = FLOAT.strength * awake * awake * (3 - 2 * awake) * (1 - ease(4.5, 9, t));
      for (const [layer, f] of parts) {
        const a = clock * 2 * Math.PI / f.sec + f.phase, d = k * Math.PI / 180;
        layer.position.set(k * f.sway * Math.sin(a * .53 + 1.1), k * f.y * (Math.sin(a) + .18 * Math.sin(a * 2.3)), k * .6 * f.sway * Math.sin(a * .37));
        layer.rotation.set(d * f.tilt[0] * Math.sin(a - .9), d * f.tilt[1] * Math.sin(a * .43 + .6), d * f.tilt[2] * Math.sin(a * .71 - .4));
        layer.userData.moved = k > 0;
      }
    };
  }

  // 機身淡掉幾成，投影就用網點鏤空幾成，邊緣由原本的柔影抹平。全隱形時不再投影，也省下整台電腦的陰影繪製。
  function shadows({ T, scene, rigs }) {
    const solid = { value: 1 }, keys = new Set(rigs.get('KeyboardPivot').meshes), casters = [];
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    depth.onBeforeCompile = s => {
      s.uniforms.solid = solid;
      s.fragmentShader = 'uniform float solid;\n' + s.fragmentShader.replace('void main() {',
        'void main() {\n if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=solid)discard;');
    };
    scene.traverse(o => { if (o.isMesh && o.castShadow && !keys.has(o) && !o.isInstancedMesh) { o.customDepthMaterial = depth; casters.push(o); } });
    let cast = true;
    return (ghost, vanish) => {
      solid.value = (1 - ghost) * (1 - vanish);
      const on = solid.value > .004;
      if (on !== cast) { cast = on; for (const o of casters) o.castShadow = on; }
    };
  }

  // 把機身外殼量成一格一格，交給落塊去拼。
  function shell(T, rigs, names, size) {
    const cells = [], v = [0, 1, 2].map(() => new T.Vector3()), p = new T.Vector3(), rel = new T.Matrix4(), inv = new T.Matrix4();
    names.forEach((name, body) => {
      const rig = rigs.get(name), grid = new Map();
      inv.copy(rig.node.matrixWorld).invert();
      for (const mesh of rig.meshes) {
        const pos = mesh.geometry.attributes.position, idx = mesh.geometry.index, n = idx ? idx.count : pos.count;
        const e = rel.multiplyMatrices(inv, mesh.matrixWorld).elements, screen = mesh.name === 'Screen' || mesh.material.userData?.crt;
        const color = mesh.material.color;
        // 面數多的網格每片都很小，抽四千片就夠蓋滿格子；大片的面再切細，外殼不會破洞。
        const skip = 3 * Math.max(1, Math.floor(n / 12000));
        for (let i = 0; i + 2 < n; i += skip) {
          for (let j = 0; j < 3; j++) {
            const q = idx ? idx.getX(i + j) : i + j, x = pos.getX(q), y = pos.getY(q), z = pos.getZ(q);
            v[j].set(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
          }
          const m = Math.min(24, Math.ceil(Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0])) / size * 1.6));
          for (let a = 0; a <= m; a++) for (let b = 0; a + b <= m; b++) {
            p.copy(v[0]).multiplyScalar(1 - (a + b) / m).addScaledVector(v[1], a / m).addScaledVector(v[2], b / m);
            const x = Math.floor(p.x / size), y = Math.floor(p.y / size), z = Math.floor(p.z / size), id = (x + 64) * 16384 + (y + 64) * 128 + z + 64;
            const old = grid.get(id);
            if (!old) grid.set(id, { body, x, y, z, screen, r: color?.r ?? .5, g: color?.g ?? .5, b: color?.b ?? .5 });
            else if (screen) old.screen = true;
          }
        }
      }
      cells.push([...grid.values()].sort((a, b) => a.y - b.y || a.x - b.x || a.z - b.z));
    });
    return cells;
  }

  // 七種落塊各有 24 個朝向。每一種都列出四格相對於第一格的位置，拼的時候直接查。
  function fits(T) {
    const units = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], out = [];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    Object.values(BlockForm.BASE).forEach((cells, type) => {
      const w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1;
      for (const x of units) for (const y of units) {
        if (x[0] * y[0] + x[1] * y[1] + x[2] * y[2]) continue;
        const z = cross(x, y), spin = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(...[x, y, z].map(v => new T.Vector3(...v))));
        const at = (a, b) => [0, 1, 2].map(k => x[k] * a + y[k] * b);
        for (const [ax, ay] of cells) out.push({ type, spin, cells: cells.map(([a, b]) => at(a - ax, b - ay)), mid: at(w / 2 - ax - .5, h / 2 - ay - .5) });
      }
    });
    return out;
  }

  function blocks(ctx) {
    const { T, scene, rigs } = ctx, names = ['Breath', 'Tower', 'MousePlay', 'SpeakerL', 'SpeakerR'], size = BLOCKS.size;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const FORM = Object.values(BlockForm.BASE), ways = fits(T), kinds = FORM.map(() => ({ home: [], spin: [], tone: [], dice: [], land: [] })), all = [];
    const id = (x, y, z) => (x + 64) * 16384 + (y + 64) * 128 + z + 64;
    for (const list of shell(T, rigs, names, size)) {
      const left = new Map(list.map(c => [id(c.x, c.y, c.z), c]));
      for (const first of list) {
        if (!left.has(id(first.x, first.y, first.z))) continue;
        // 從隨機的朝向開始找，第一個四格都還空著的就拼上去。拼不進的零星格子放掉。
        const start = Math.floor(rnd() * ways.length);
        for (let i = 0; i < ways.length; i++) {
          const way = ways[(start + i * 61) % ways.length], ids = way.cells.map(([x, y, z]) => id(first.x + x, first.y + y, first.z + z));
          if (!ids.every(n => left.has(n))) continue;
          const four = ids.map(n => left.get(n)); ids.forEach(n => left.delete(n));
          all.push({ first, way, four });
          break;
        }
      }
    }
    // 均勻挑出要落下的幾塊，左、右、中三道輪流，同一道前後隔開，落塊才不會互相穿過。
    let n = 0;
    all.forEach(({ first, way, four }, i) => {
      const k = kinds[way.type], mean = c => four.reduce((s, q) => s + q[c], 0) / 4, mid = way.mid;
      k.home.push((first.x + .5 + mid[0]) * size, (first.y + .5 + mid[1]) * size, (first.z + .5 + mid[2]) * size, first.body);
      k.spin.push(way.spin.x, way.spin.y, way.spin.z, way.spin.w);
      // 螢幕那幾塊帶著草丘：上半天空、下半草地。
      if (four.filter(c => c.screen).length > 1) { const sky = clamp((mean('y') * size - 14) / 9); k.tone.push(.30 - .16 * sky, .62 - .22 * sky, .05 + .95 * sky, 1); }
      else k.tone.push(mean('r'), mean('g'), mean('b'), 0);
      k.dice.push(rnd(), rnd(), rnd(), rnd());
      const falls = Math.floor((i + 1) * BLOCKS.rain / all.length) > Math.floor(i * BLOCKS.rain / all.length);
      let turn = Math.floor(rnd() * 4); const lane = n % 3, form = FORM[way.type], long = Math.max(...form.map(c => c[0])) + 1, tall = Math.max(...form.map(c => c[1])) + 1;
      if (long === 4 && lane < 2) turn |= 1;   // 長條只有中間放得下橫的
      const [w, h] = turn % 2 ? [tall, long] : [long, tall], [from, room] = [[0, 3], [7, 3], [3, 4]][lane], col = from + Math.floor(rnd() * (room - w + 1));
      k.land.push(col + w / 2, h / 2, falls ? n / (BLOCKS.rain - 1) : -1, turn);
      if (falls) n++;
    });
    const u = {
      t: { value: 0 }, clock: { value: 0 }, axis: { value: new T.Vector3() }, body: { value: names.map(() => new T.Matrix4()) }, bodyQ: { value: names.map(() => new T.Vector4()) },
      grid: { value: new T.Matrix4() }, gridQ: { value: new T.Vector4() }, unit: { value: 1 }, eyeKey: { value: new T.Vector3() }, amount: { value: 1 },
      deep: { value: new T.Color(0x0f34e5) }, near: { value: new T.Color(0x2f72ff) },
      prism: { value: (window.MeadowStoryboard?.opening?.prismColors || ['#fd085d', '#adfe16', '#ffea00']).map(h => new T.Color(h)) }
    };
    const f = n => Number(n).toFixed(4), B = BLOCKS;
    const material = new T.ShaderMaterial({ uniforms: u, vertexShader: `
      attribute vec4 home, spin, tone, dice, land;
      uniform mat4 body[5], grid; uniform vec4 bodyQ[5], gridQ; uniform vec3 axis, eyeKey; uniform float t, clock, unit, amount;
      varying vec3 vN, vV, vBox, vFace, vTone; varying float vLight, vFlash, vRow, vScreen, vFar;
      vec3 turn(vec4 q, vec3 p){ return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
      vec4 blend(vec4 a, vec4 b, float k){ return normalize(mix(a, dot(a, b) < 0. ? -b : b, k)); }
      vec4 mul(vec4 a, vec4 b){ return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
      float go(float a, float len){ return clamp((t - a) / len, 0., 1.); }
      float soft(float x){ return x * x * (3. - 2. * x); }
      void main(){
        int id = int(home.w + .5);
        vec4 bq = mul(bodyQ[id], spin);
        vec3 from = (body[id] * vec4(home.xyz, 1.)).xyz;
        float up = clamp(home.y / 40. + .2 * (dice.x - .5), 0., 1.);
        float born = go(mix(${f(B.born[0])}, ${f(B.born[1])}, up), .42);
        float leave = mix(${f(B.leave[0])}, ${f(B.leave[1])}, clamp(.75 * up + .35 * dice.y, 0., 1.));
        float k = soft(go(leave, ${f(B.fly)}));
        // 鬆開後沿著電腦原本的轉向繼續繞鍵盤，越外圈越慢。
        vec3 rel = from - axis;
        float ang = atan(rel.z, rel.x) + radians(${f(B.lag)}) * max(0., t - leave) * (.55 + .9 * dice.z) + 6.2832 * (dice.y - .5) * k + .05 * k * sin(clock * .4 + 6.3 * dice.w);
        float rad = mix(length(rel.xz), mix(${f(B.ring[0])}, ${f(B.ring[1])}, sqrt(min(1., dice.x / ${f(B.keep)}))), k);
        float high = mix(rel.y, (dice.z - .45) * mix(16., 46., dice.x), k) + 5. * sin(3.1416 * k) * dice.z + k * .8 * sin(clock * .7 + 6.3 * dice.x);
        vec3 at = axis + vec3(cos(ang) * rad, high, sin(ang) * rad);
        float a = k * (1.2 + 3.4 * dice.w + .5 * max(0., t - leave)) + .12 * k * sin(clock * .5 + 6.3 * dice.y);
        vec3 pivot = normalize(vec3(dice.x - .5, dice.z - .3, dice.w - .5) + .001);
        vec4 q = mul(vec4(pivot * sin(a * .5), cos(a * .5)), bq);
        // 落進格線：先集合到上方，對齊欄位，再加速落進鍵縫。
        float call = mix(${f(B.land[0])}, ${f(B.land[1])}, max(0., land.z));
        float stay = step(0., land.z), g = stay * soft(go(call, ${f(B.gather)})), drop = stay * go(call + ${f(B.gather)} * .82, ${f(B.fall)});
        float row = mix(17., -2. * land.y - .2, pow(drop, 1.3));
        vec3 slot = (grid * vec4(land.x, row + land.y, 0., 1.)).xyz;
        at = mix(at, slot, g);
        vec4 quarter = vec4(0., 0., sin(land.w * .7853982), cos(land.w * .7853982));
        q = blend(q, mul(gridQ, quarter), g);
        float cell = mix(mix(${f(size)}, ${f(size * B.loose)}, k), unit, g);
        // 靠近鏡頭的縮掉，擋在鍵盤前面的讓開。
        vec3 eye = (viewMatrix * vec4(at, 1.)).xyz;
        float gap = -eye.z, keyGap = -eyeKey.z;
        float aside = length(eye.xy / max(gap, 1.) - eyeKey.xy / keyGap) * keyGap;
        float clearing = 1. - (1. - smoothstep(20., 30., aside)) * smoothstep(-6., 4., keyGap - gap) * max(k, smoothstep(4.55, 4.95, t)) * (1. - smoothstep(.55, 1., g));
        float big = amount * (born + .35 * sin(3.1416 * born) * (1. - born)) * mix(smoothstep(15., 34., gap), 1., g) * clearing;
        big *= 1. - (1. - stay) * step(${f(B.keep)}, dice.x) * soft(go(leave + .1, .9));
        big *= 1. - (1. - stay) * soft(go(mix(6.5, 7.5, dice.z), .8));
        big *= 1. - step(.999, drop);
        vec3 p = at + turn(q, position * cell * big);
        vec4 view = viewMatrix * vec4(p, 1.);
        vN = normalize(mat3(viewMatrix) * turn(q, normal)); vV = -view.xyz; vBox = position; vFace = normal; vTone = tone.rgb; vScreen = tone.a;
        vLight = clamp(k * 1.5 - .3 * dice.z, 0., 1.);
        vFlash = (1. - born) * step(.001, born) + .6 * exp(-pow((t - leave - .12) * 9., 2.));
        vRow = g > .98 ? row + land.y + turn(quarter, position).y : 9.;
        vFar = smoothstep(keyGap * .9, keyGap * 1.9, gap);
        gl_Position = big < .002 ? vec4(0., 0., 2., 1.) : projectionMatrix * view;
      }`, fragmentShader: `
      uniform vec3 deep, near, prism[3]; uniform vec2 corner;
      varying vec3 vN, vV, vBox, vFace, vTone; varying float vLight, vFlash, vRow, vScreen, vFar;
      vec3 hue(float x){ x = fract(x); return x < .333 ? mix(prism[0], prism[1], x * 3.) : x < .667 ? mix(prism[1], prism[2], x * 3. - 1.) : mix(prism[2], prism[0], x * 3. - 2.); }
      void main(){
        if (vRow < 0.) discard;
        vec3 n = normalize(vN), v = normalize(vV), f = abs(vFace);
        // 網點與格線的密度和投影落塊相同（一格五點），側面也照自己的面鋪，轉到哪一面都有厚度。
        vec2 face = f.z > f.x && f.z > f.y ? vBox.xy + corner : f.x > f.y ? vec2(vBox.z + .5, vBox.y + corner.y) : vec2(vBox.x + corner.x, vBox.z + .5);
        float dots = smoothstep(.42, .18, length(fract(face * 5.) - .5));
        vec2 cell = abs(fract(vBox.xy + corner) - .5);
        float seam = smoothstep(.43, .5, max(cell.x, cell.y)) * smoothstep(.5, .9, f.z) + smoothstep(.43, .5, f.x > f.y ? cell.y : cell.x) * (1. - smoothstep(.5, .9, f.z));
        float rim = pow(1. - max(0., dot(n, v)), 1.7), bevel = smoothstep(.02, .3, 1. - max(f.x, max(f.y, f.z)));
        float key = max(0., dot(n, normalize(vec3(-.45, .75, .5)))), back = max(0., dot(n, normalize(vec3(.7, .25, -.6))));
        vec3 h = normalize(normalize(vec3(-.45, .75, .5)) + v), h2 = normalize(normalize(vec3(.7, .35, -.2)) + v);
        float glint = pow(max(0., dot(n, h)), 60.) + .5 * pow(max(0., dot(n, h2)), 40.);
        // 還拼在機身上：霧面深色，帶一點外殼的本色，亮邊接住原本的線條。
        vec3 solid = vTone * (vec3(.02, .035, .10) + .13 * key * vec3(.8, .9, 1.)) + vec3(.05, .13, .42) * (back * .35 + rim * .7) + near * (rim * .25 + seam * .12);
        solid = mix(solid, vTone * (.34 + .35 * key + .22 * dots) + vTone * rim * .5, vScreen);
        // 鬆開後：和遊玩那段同一種藍、同樣的網點、格線與亮邊。差別只在這裡不透光，由燈塑出明暗。
        vec3 body = mix(deep, near, .1 + .75 * key) * (.13 + .62 * key + .10 * back) * (.82 + .30 * dots) * (1. - .22 * seam);
        vec3 glass = body + near * (rim * .45 + seam * .10 * (.4 + key)) + mix(near, vec3(.62, .82, 1.), .45) * bevel * (.22 + .4 * key + .5 * rim) + hue(vBox.x * .07 + n.x * .25 + n.y * .2 + rim * .5) * rim * rim * .35;
        glass += near * 1.5 * exp(-max(vRow, 0.) * 1.4);
        glass = mix(glass, vTone * (.35 + .8 * key + .3 * dots) + vTone * rim * .7, vScreen * (1. - vLight));
        vec3 col = mix(solid, glass, vLight) + vec3(.72, .86, 1.) * glint * mix(.3, .7, vLight) + mix(near, vec3(.8, .92, 1.), .5) * vFlash * (.10 + .55 * bevel + .3 * rim);
        col = mix(col, vec3(.012, .02, .085), .72 * vFar);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
    // 每種落塊一個網格，外形向遊玩那段借，轉角少切幾段。先畫：淡掉的外殼仍會寫深度，後畫會被看不見的機身擋住。
    const mesh = new T.Group(); mesh.name = 'HomeBlocks'; scene.add(mesh);
    FORM.forEach((cells, type) => {
      const form = BlockForm.geometry(T, cells, 4, 3), k = kinds[type], w = Math.max(...cells.map(c => c[0])) + 1, h = Math.max(...cells.map(c => c[1])) + 1;
      form.translate(-w / 2, -h / 2, 0);
      const g = new T.InstancedBufferGeometry(); g.index = form.index;
      g.setAttribute('position', form.attributes.position); g.setAttribute('normal', form.attributes.normal);
      for (const name in k) g.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(k[name]), 4));
      g.instanceCount = k.home.length / 4;
      const skin = material.clone(); skin.uniforms = { ...u, corner: { value: new T.Vector2(w / 2, h / 2) } };
      const part = new T.Mesh(g, skin); part.frustumCulled = false; part.renderOrder = -50; part.visible = g.instanceCount > 0; mesh.add(part);
    });
    const quat = new T.Quaternion(), pos = new T.Vector3(), scale = new T.Vector3(), keys = rigs.get('KeyboardPivot'), center = keys.box.getCenter(new T.Vector3());
    // 部件在這一格的動畫更新之後才定位，所以在真正畫這個物件前取值。
    const place = (r, s, camera) => {
      names.forEach((n, i) => { const m = rigs.get(n).node.matrixWorld; u.body.value[i].copy(m); m.decompose(pos, quat, scale); u.bodyQ.value[i].copy(quat); });
      const m = LessonBlocks.grid.matrixWorld; u.grid.value.copy(m); m.decompose(pos, quat, scale); u.gridQ.value.copy(quat); u.unit.value = scale.x;
      u.axis.value.copy(center).applyMatrix4(keys.node.matrixWorld);
      u.eyeKey.value.copy(u.axis.value).applyMatrix4(camera.matrixWorldInverse);
    };
    for (const part of mesh.children) part.onBeforeRender = place;
    window.HomeCrossing = { FLOAT, BLOCKS, mesh, pieces: all.length };
    let frames = 0;
    return (now, t) => {
      u.t.value = t; u.amount.value = BLOCKS.amount;
      if (!still.matches) u.clock.value = now / 1000;
      // 載入時先畫幾格大小為零的方塊，第一次捲到不用現場編譯。
      mesh.visible = frames < 4 || t > BLOCKS.born[0] && t < BLOCKS.land[1] + BLOCKS.gather + BLOCKS.fall;
      frames++;
    };
  }

  function setup(ctx) {
    const drift = floating(ctx), shade = shadows(ctx), swarm = blocks(ctx);
    let curtain = null;
    return now => {
      const t = page();
      drift(now, t); shade(ctx.ghost, ctx.vanish); swarm(now, t);
      // 投影光幕由落進鍵縫的方塊點亮，8.6% 起回到落塊原本的亮度。
      const glow = window.LessonBlocks?.curtainMaterial.uniforms.glow;
      if (glow) {
        if (t < 8.8 && t > 4 && BLOCKS.amount > 0) { curtain ??= glow.value; const k = ease(7, 8.5, t); glow.value = curtain * k * (1 + 1.6 * Math.sin(Math.PI * ease(7.1, 8.8, t))); }
        else if (curtain !== null) { glow.value = curtain; curtain = null; }
      }
    };
  }
  if (window.MeadowActor?.extend) MeadowActor.extend(setup); else (window.MeadowActorExtensions ||= []).push(setup);
})();
