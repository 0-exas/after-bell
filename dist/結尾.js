// 結尾：穿進螢幕 → 草丘 → 立體 s.。接在 100% 之後另外加長，前面各段的百分比都不變。
// 螢幕的玻璃是軟的：s. 從玻璃裡鼓出來，先只看得到草丘被它折彎，拉斷脫離後體內才聚起白光。
(() => {
'use strict';
// 可調的數值。時刻是結尾自己的百分比（0～100）。
const PLAN = {
  screens: 3.8,           // 加長幾個視窗高
  face: [0, 19],         // 光碟讓開、鏡頭轉正
  push: [2, 34],         // 推到螢幕佔滿畫面
  sharp: [19, 28],       // 玻璃裡的草丘由螢幕畫質換成實景
  walk: [27, 78],        // 走進草丘
  rise: [28, 43],        // s. 從玻璃裡鼓出來
  snap: [39, 47],        // 拉斷脫離
  fill: [41, 59],        // 體內聚起白光
  settle: [44, 66],      // 退到草丘上方，轉一圈半途
  bud: [53, 59],         // 句點從 s. 身上擠出來
  hop: [59, 68, 73],     // 一大跳、一小跳、落定
  read: [72, 84],        // 致謝讀亮
  size: .43,             // s. 佔畫面高度
  swing: 40              // 停穩後左右轉幾度
};
const ROWS = ['01111000', '11000000', '01110000', '00011000', '11011011', '01110011'];
const clamp = x => Math.min(1, Math.max(0, x)), mix = (a, b, k) => a + (b - a) * k;
const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const { PI, tan, atan, sin, cos, exp, log } = Math, rad = PI / 180;
const low = matchMedia('(prefers-reduced-motion:reduce)');
const FOV = 36, HALF = tan(FOV * rad / 2);
let e = 0, ctx, overlay, lastCrt = null, crtAt = 0, startZ = 0, pointer = [0, 0], follow = [0, 0];
// 玻璃四周被邊框蓋住一圈，再推近一點才不會露出來。頁面上的草丘照這個距離對位。
const INSIDE = .87;
const nearest = () => INSIDE * Math.min(12.34 / HALF, 16.19 / (HALF * innerWidth / innerHeight));
const glassZ = () => startZ ? exp(mix(log(startZ), log(nearest()), ease(...PLAN.push, e))) : nearest();
const outside = () => e > PLAN.push[1];
// 螢幕畫面和實景的對位，量山稜線得到的。
const FIT = { scale: .988, up: 0 };

const tail = document.createElement('div'); tail.id = 'ending-distance';
document.getElementById('story-distance').after(tail);
let sized = '';
// 手機網址列收合不算換尺寸，innerHeight 由 畫質.js 固定。
const size = () => { const key = innerWidth + '/' + innerHeight; if (key === sized) return; sized = key; tail.style.height = Math.round(PLAN.screens * innerHeight) + 'px'; window.ScrollTrigger?.refresh(); };
size(); addEventListener('resize', size);
const top = () => window.HomeScroll?.top?.() ?? scrollY;
function read() {
  if (!window.HomeScroll || document.getElementById('story-wrapper').hidden) { e = 0; return; }
  e = 100 * clamp((top() - HomeScroll.length()) / (PLAN.screens * innerHeight));
}
const goto = p => HomeScroll.jump(p < 0 ? HomeScroll.length() * (100 + p) / 100 : HomeScroll.length() + PLAN.screens * innerHeight * p / 100);
addEventListener('scroll', () => dispatchEvent(new Event('scorechange')), { passive: true });
// 結尾開始後，滾輪、方向鍵、Enter 與點擊都不再換片或開盒。
addEventListener('wheel', ev => { if (e > .3) ev.stopImmediatePropagation(); }, { capture: true, passive: true });
addEventListener('keydown', ev => { if (e > .3 && ['ArrowLeft', 'ArrowRight', 'Enter'].includes(ev.key) && !ev.target.closest?.('button,a,input,dialog')) ev.stopImmediatePropagation(); }, true);
addEventListener('click', ev => { if (e > .3 && !ev.target.closest?.('button,a,input,dialog')) ev.stopImmediatePropagation(); }, true);
addEventListener('pointermove', ev => { pointer = [2 * ev.clientX / innerWidth - 1, 2 * ev.clientY / innerHeight - 1]; }, { passive: true });

// ── 文字與返回
const copy = document.createElement('section'); copy.id = 'ending-copy';
copy.innerHTML = '<div class="words"><p></p></div><nav class="acts"><button>回到開頭　↑</button><button class="milk">再玩一下</button></nav>';
document.querySelector('main').append(copy);
const lines = ['鐘響了，今天先玩到這裡。', '回家路上小心，明天見。'].map(line => [...line].map(ch => { const s = document.createElement('span'); s.textContent = ch; return s; }));
const chars = lines.flat();
copy.querySelector('p').append(...lines[0], document.createElement('br'), ...lines[1]);
const [home, again] = copy.querySelectorAll('button');
again.onclick = ev => PageTurn.discs(again, !ev.detail); home.onclick = () => PageTurn.top(home);
[again, home].forEach(b => Glass.fit(b));

// ── 草丘。玻璃裡和頁面上是同一片，玻璃佔滿時兩邊的鏡頭對成同一格。
function glassView() {
  const s = Home.meadow;
  return { ...s, cameraHeight: s.cameraHeight + .5, pan: s.pan - 9, tilt: s.tilt - 9 };
}
function outdoorView() {
  const s = glassView(), still = low.matches, k = still ? +(e > 50) : ease(...PLAN.walk, e), slow = still ? k : ease(PLAN.walk[0], 100, e);
  const wide = Math.tan(s.fov * rad / 2) * glassZ() * HALF / 12.34 * FIT.scale;
  const pan = s.pan + 8 * k, far = 21 * slow, h = pan * rad;
  // 鏡頭還在推進就開始往前走，速度不中斷。
  return { ...s, fov: 2 * atan(exp(mix(log(wide), log(tan(26 * rad)), k))) / rad, pan, tilt: mix(s.tilt + FIT.up, 5, k),
    cameraX: s.cameraX + sin(h) * far, cameraZ: s.cameraZ + cos(h) * far, cameraHeight: s.cameraHeight + 3.6 * k * k };
}
let ready = false, compiled = false, field = null, calm = 0, helper = null;
// 進到首頁一秒後開始。輪廓交給背景執行緒算，文字和按鈕先淡到看不見畫一次，顯示卡程式在背景編譯。
function prepare(now) {
  if (overlay || !ctx || !window.HomeScroll || document.getElementById('story-wrapper').hidden) return;
  if (!now && performance.now() < (calm ||= performance.now() + 1200)) return;
  if (!field && !now && helper !== false) {
    if (helper) return;
    rehearse();
    try {
      const code = `const ROWS=${JSON.stringify(ROWS)},T_W=${T_W},T_H=${T_H},SPAN=[${SPAN}],clamp=${clamp},mix=${mix};${outline};postMessage(outline())`;
      const url = URL.createObjectURL(new Blob([code])); helper = new Worker(url);
      helper.onmessage = m => { field ||= m.data; helper.terminate(); URL.revokeObjectURL(url); };
      helper.onerror = () => helper = false;
    } catch { helper = false; }
    return;
  }
  field ||= outline();
  overlay = createOverlay(ctx.T);
  overlay.compile().then(() => compiled = true, () => compiled = true);
}
function rehearse() {
  if (e > 0) return;
  copy.style.cssText = 'visibility:visible;opacity:.004;--read:1;--exit:1';
  setTimeout(() => { shown = ''; present(); }, 400);
}
const make = window.createLandscape;
window.createLandscape = async (...args) => {
  const draw = await make(...args);
  const outdoors = (state, dt, view = outdoorView()) => draw(view, { ...state, archive: 0, opening: false, nightWave: 0, workCamera: null, fitPortrait: 0, coverWeight: 0, cameraRoll: 0, lookX: 0, lookY: 0, lawnIn: 1, rainIn: 1, cloudIn: 1, cloudBody: 1, grassFeather: .15, shortWave: true, tourTime: -1 }, dt);
  const render = (s, state, dt) => {
    if (state.crt) { lastCrt = state; return draw(s, state, dt); }
    read(); present();
    // 片頭過後才在背景備料，分成幾步，不和開場搶時間。直接跳到結尾時當場補齊。
    prepare(e > 0);
    // 先把結尾的草丘和 s. 各畫一次再蓋掉，走到時才不會停頓。
    if (overlay && !ready && (e > 0 || compiled)) {
      ready = true; const at = e; e = 60;
      outdoors(state, 0); overlay.draw(performance.now()); e = at; overlay.draw(performance.now());
    }
    if (e <= 0) { overlay?.hide(); return draw(s, state, dt); }
    const now = performance.now();
    // 原本捲到底就停止更新螢幕裡的草丘，這裡接手，讓它活到完全換成實景。
    if (lastCrt && e < PLAN.sharp[1] && now - crtAt >= 40) {
      const c = document.getElementById('meadow'), width = 4 * Math.max(1, Math.floor(Math.min(Home.windowCanvas.width / 4, c.width / 4, c.height / 3)));
      draw(glassView(), { ...lastCrt, crt: { context: Home.windowCanvas.getContext('2d'), width, height: width * 3 / 4 }, codeTime: state.codeTime, age: state.age, drift: state.drift }, 0);
      Home.windowRevision = now; crtAt = now;
    }
    if (e >= PLAN.sharp[0]) {
      const view = outdoorView();
      // s. 落在草上的柔影，跟著它的高低變化。
      const c = draw.view?.contacts, k = low.matches ? +(e > 50) : ease(52, 68, e);
      c?.fill(0);
      if (c && outside()) {
        const h = view.pan * rad, d = 11.5, y = dotPose().y + 4;
        c.set([view.cameraX + sin(h) * d - .4 * cos(h), view.cameraZ + cos(h) * d + .4 * sin(h), 1.7, .62 * k], 0);
        c.set([view.cameraX + sin(h) * d + 1.55 * cos(h), view.cameraZ + cos(h) * d - 1.55 * sin(h), .55 + .1 * y, .6 * k * ease(...PLAN.bud, e) / (1 + .4 * y)], 4);
      }
      outdoors(state, dt, view);
      overlay?.take(view);
      // 還在玻璃裡時，頁面背景仍是夜色。
      if (!outside()) draw(s, state, 0);
    } else draw(s, state, dt);
    overlay?.draw(now);
  };
  for (const k of ['view', 'groundAt', 'firstLanding']) Object.defineProperty(render, k, { get: () => draw[k], configurable: true });
  return render;
};

// ── 電腦：光碟往兩旁讓開，鏡頭轉正，推到玻璃佔滿畫面。
function approach(bounds, camera) {
  if (e <= 0 || !ctx) return;
  const { T, parts } = ctx, V = (...a) => new T.Vector3(...a);
  const frame = parts('Screen').matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(0, 17.2, 12.74));
  const at = V().setFromMatrixPosition(frame), front = new T.Quaternion().setFromRotationMatrix(frame), back = front.clone().invert();
  const from = camera.position.clone().sub(at).applyQuaternion(back);
  const face = ease(...PLAN.face, e), push = ease(...PLAN.push, e), fov = mix(camera.fov, FOV, face);
  const half = tan(fov * rad / 2), near = INSIDE * Math.min(12.34 / half, 16.19 / (half * camera.aspect));
  const z = exp(mix(log(from.z), log(near), push)), keep = 1 - face; startZ = from.z;
  bounds.forEach((g, i) => {
    // 依離鏡頭的遠近先後出發，邊轉邊退到畫面外。
    const k = ease(i * .9, 14 + i * 1.1, e), p = g.position.clone().sub(at).applyQuaternion(back);
    p.x += (p.x < 0 ? -1 : 1) * 78 * k * k; p.y += (i % 2 ? 26 : -10) * k; p.z += 24 * k;
    g.position.copy(p.applyQuaternion(front).add(at)); g.rotateY((p.x < 0 ? -1 : 1) * 1.7 * k); g.updateMatrixWorld(true);
    if (k > .995) g.visible = false;
  });
  camera.position.set(from.x / from.z * z * keep, from.y / from.z * z * keep, z).applyQuaternion(front).add(at);
  camera.quaternion.slerp(front, face); camera.fov = fov;
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
}
const setup = c => {
  ctx = c;
  // 走出玻璃後電腦已看不到，不再畫它。
  const paint = c.renderer.render;
  c.renderer.render = function (...a) { if (ready && outside() && e < 100.1 && document.body.classList.contains('outdoors')) return; return paint.apply(this, a); };
  return () => {};
};
if (window.MeadowActor?.extend) MeadowActor.extend(setup); else (window.MeadowActorExtensions ||= []).push(setup);

// ── 句點：從 s. 身上擠出來，一大跳、一小跳。落地時壓扁，s. 跟著一沉。單位是 s. 的半格。
function dotPose() {
  const [a, b, c] = PLAN.hop;
  if (low.matches) return { x: 6, y: -4, s: e > 50 ? 1 : 0, squash: 0, nudge: 0, spin: 0 };
  const out = ease(...PLAN.bud, e), big = clamp((e - a) / (b - a)), small = clamp((e - b) / (c - b));
  const hit = (at, w) => exp(-(((e - at) / w) ** 2)), over = ease(0, 1, big);
  const y = big < 1 ? 7.4 * 4 * big * (1 - big) : 2.2 * 4 * small * (1 - small);
  return { x: mix(mix(-.2, 3.4, out), 6, over), y: mix(mix(-2.2, -3.4, out), -4, over) + (e > a ? y : 0), s: mix(.62, 1, ease(PLAN.bud[0], a + 3, e)) * +(e > PLAN.bud[0] - 1),
    squash: .22 * hit(a - .3, .9) + .32 * hit(b, .75) + .15 * hit(c, .7), nudge: .7 * hit(a + .4, 1.1) + hit(b + .5, 1.1) + .35 * hit(c + .4, 1), spin: PI * over };
}

// s. 的輪廓距離表：凸角凹角用同一個半徑，和片頭的 s. 相同。每格 2 單位。
const T_W = 288, T_H = 240, SPAN = [24, 20];
function outline() {
  const on = (x, y) => ROWS[y]?.[x] === '1' && x < 6, next = new Map();
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) if (on(x, y)) {
    if (!on(x, y - 1)) next.set(x + ',' + y, [x + 1, y]);
    if (!on(x + 1, y)) next.set((x + 1) + ',' + y, [x + 1, y + 1]);
    if (!on(x, y + 1)) next.set((x + 1) + ',' + (y + 1), [x, y + 1]);
    if (!on(x - 1, y)) next.set(x + ',' + (y + 1), [x, y]);
  }
  const loop = [], first = next.keys().next().value; let key = first;
  do { loop.push(key.split(',').map(Number)); key = next.get(key).join(','); } while (key !== first && loop.length < 200);
  const at = ([x, y]) => [2 * x - 8, 6 - 2 * y];
  const pts = loop.filter((p, i) => { const a = loop.at(i - 1), b = loop[(i + 1) % loop.length]; return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]); }).map(at);
  const line = [], r = .7;
  pts.forEach((p, i) => {
    const step = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * r / d, p[1] + (q[1] - p[1]) * r / d]; };
    const s = step(pts.at(i - 1)), t = step(pts[(i + 1) % pts.length]);
    for (let k = 0; k <= 6; k++) { const u = k / 6, v = 1 - u; line.push([v * v * s[0] + 2 * u * v * p[0] + u * u * t[0], v * v * s[1] + 2 * u * v * p[1] + u * u * t[1]]); }
  });
  const data = new Float32Array(T_W * T_H);
  for (let j = 0; j < T_H; j++) for (let i = 0; i < T_W; i++) {
    const x = ((i + .5) / T_W - .5) * SPAN[0], y = ((j + .5) / T_H - .5) * SPAN[1]; let best = 1e9, inside = false;
    for (let n = 0, m = line.length - 1; n < line.length; m = n++) {
      const [ax, ay] = line[m], [bx, by] = line[n], dx = bx - ax, dy = by - ay, u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
      best = Math.min(best, (x - ax - u * dx) ** 2 + (y - ay - u * dy) ** 2);
      if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    }
    data[j * T_W + i] = Math.sqrt(best) * (inside ? -1 : 1);
  }
  // 鼓面的高度像撐起的薄膜，中央最高、沒有稜線。先在半解析度求，再放大。
  const w = T_W / 2, h = T_H / 2, film = new Float32Array(w * h), inside = new Uint8Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) inside[j * w + i] = +(data[2 * j * T_W + 2 * i] < 0);
  for (let n = 0; n < 160; n++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const c = j * w + i; if (inside[c]) film[c] += 1.7 * ((film[c - 1] + film[c + 1] + film[c - w] + film[c + w] + 1) / 4 - film[c]); }
  const top = film.reduce((a, b) => Math.max(a, b), 0), both = new Float32Array(T_W * T_H * 2);
  const at2 = (i, j) => film[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  for (let j = 0; j < T_H; j++) for (let i = 0; i < T_W; i++) {
    const x = (i - .5) / 2, y = (j - .5) / 2, a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b;
    both[2 * (j * T_W + i)] = data[j * T_W + i];
    both[2 * (j * T_W + i) + 1] = Math.pow(Math.max(0, mix(mix(at2(a, b), at2(a + 1, b), u), mix(at2(a, b + 1), at2(a + 1, b + 1), u), v)) / top, .7);
  }
  return both;
}

function createOverlay(T) {
  const canvas = document.createElement('canvas'); canvas.id = 'ending'; canvas.setAttribute('aria-hidden', 'true');
  document.getElementById('score-stage').after(canvas);
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' });
  gl.outputColorSpace = T.LinearSRGBColorSpace; gl.setClearColor(0, 0);
  const shape = new T.DataTexture(Uint16Array.from(field, v => T.DataUtils.toHalfFloat(v)), T_W, T_H, T.RGFormat, T.HalfFloatType); shape.minFilter = shape.magFilter = T.LinearFilter; shape.needsUpdate = true;
  const meadow = document.getElementById('meadow');
  const scene = new T.CanvasTexture(meadow); scene.colorSpace = T.NoColorSpace; scene.generateMipmaps = false; scene.minFilter = T.LinearFilter;
  const u = Object.fromEntries(Object.entries({ shape, scene, view: new T.Vector2(), pane: new T.Vector3(), sun: new T.Vector3(), inv: new T.Matrix4(), turn: new T.Matrix3(),
    lift: 0, skin: 0, neck: 0, milk: 0, glow: 0, puff: 1, wob: new T.Vector2(), dotAt: new T.Vector3(), dotScale: new T.Vector4(), dotNeck: 0, live: 0, pix: 0 }).map(([k, value]) => [k, { value }]));
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: T.NoBlending,
    vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
precision highp float;
uniform sampler2D shape,scene;uniform vec2 view,wob;uniform vec3 pane,sun,dotAt;uniform vec4 dotScale;uniform mat4 inv;uniform mat3 turn;
uniform float lift,skin,neck,milk,glow,puff,dotNeck,live,pix;varying vec2 q;
const float T=1.25,R=.42;
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/max(k,1e-4);return min(a,b)-h*h*h*k/6.;}
float slab(float d,float dome,float z){float t=T*(1.-.34*puff)+puff*1.25*dome;vec2 w=vec2(d+R,abs(z)-t+R);return min(max(w.x,w.y),0.)+length(max(w,0.))-R;}
float body(vec3 p){
  p.xy+=wob.x*vec2(sin(p.y*.36+.5),.45*cos(p.x*.34));
  vec2 c=p.xy/vec2(${SPAN[0]}.,${SPAN[1]}.)+.5;
  vec2 f=texture2D(shape,c).rg;float d=slab(f.x,f.y,p.z-lift);
  if(dotScale.w>.5){
    vec3 o=(p-dotAt-vec3(0.,0.,lift))/dotScale.xyz;float a=dotScale.w-1.,cs=cos(a),sn=sin(a);o.xz=mat2(cs,sn,-sn,cs)*o.xz;
    vec2 b=abs(o.xy)-1.3;float d2=length(max(b,0.))+min(max(b.x,b.y),0.)-.7;
    d=smin(d,slab(d2,.8*max(0.,1.-o.x*o.x*.25)*max(0.,1.-o.y*o.y*.25),o.z)*min(dotScale.x,min(dotScale.y,dotScale.z)),dotNeck);
  }
  return d;
}
float map(vec3 p){float d=body(p);return skin>.5?smin(d,p.z+T,neck):d;}
vec3 normal(vec3 p){vec2 e=vec2(.07,-.07);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
vec3 flare(vec2 n){
  vec2 d=(n-sun.xy)*vec2(view.x/view.y,1.);float r=length(d),a=atan(d.y,d.x);
  float star=pow(abs(cos(a*3.+.35)),26.)*exp(-r*7.)+.5*pow(abs(cos(a*3.+1.92)),40.)*exp(-r*11.);
  return sun.z*(vec3(1.,.99,.96)*1.5*exp(-r*r*260.)+vec3(.62,.78,1.)*(.46*exp(-r*9.)+.06*exp(-r*2.6))+vec3(.8,.9,1.)*star*.34);
}
vec3 land(vec2 n){return texture2D(scene,clamp(n*.5+.5,.001,.999)).rgb+flare(n);}
void main(){
  // 玻璃範圍：還沒走出去時，只在螢幕那一塊把畫面換成實景。
  vec2 m=smoothstep(pane.xy,pane.xy*.955,abs(q));float open=pane.z*m.x*m.y;
  vec3 col=vec3(0.);float a=0.;
  if(open>0.&&open<1.){col=land(q);a=open;}
  else if(open>=1.){col=land(q);a=1.;}
  if(live>.5){
    vec3 ro=(inv*vec4(0.,0.,0.,1.)).xyz,rd=normalize((inv*vec4(q*view*vec2(1.,1.),-1.,0.)).xyz);
    vec3 lo=vec3(-12.5,-10.,skin>.5?-T-.02:lift-5.),hi=vec3(12.5,13.,lift+5.);
    vec3 i0=(lo-ro)/rd,i1=(hi-ro)/rd,n0=min(i0,i1),n1=max(i0,i1);
    float t=max(max(n0.x,n0.y),max(n0.z,0.)),end=min(n1.x,min(n1.y,n1.z)),near=1e3,at=t,miss=1e3;bool hit=false;
    if(t<end){
      for(int i=0;i<64;i++){float d=map(ro+rd*t);miss=min(miss,d);float s=d/(t*pix);if(s<near){near=s;at=t;}if(d<.0025*t*.1+.002){hit=true;at=t;break;}t+=d*.82;if(t>end)break;}
      float cover=hit?1.:clamp(1.-near,0.,1.);
      if(!hit){float g=exp(-max(miss,0.)*1.15)*smoothstep(3.,0.,miss)*glow;col=mix(col,col*.9+vec3(.22,.70,1.)*.62,g*.75)*(1.);if(a<1.)col+=vec3(.20,.62,1.)*g*.5*(1.-a);a=max(a,0.);}
      if(cover>0.){
        vec3 p=ro+rd*at,n=normal(p),nv=normalize(turn*n),eye=normalize(vec3(-q*view,1.));
        // 走到另一側，量厚度和出口的面。
        vec3 r2=refract(rd,n,.76),s=p-n*.03;float path=0.;
        for(int i=0;i<18;i++){float d=map(s);if(skin>.5)d=max(d,-(s.z+T));if(d>-.004&&i>0)break;float k=max(-d,.09);s+=r2*k;path+=k;}
        vec3 back=skin>.5&&s.z<-T+.1?vec3(0.,0.,-1.):normal(s);
        vec2 bend=-(nv+normalize(turn*back)).xy*(.10+.03*min(path,3.));
        vec2 to=bend/vec2(view.x/view.y,1.);
        vec3 glass=vec3(land(q+to*.93).r,land(q+to).g,land(q+to*1.08).b);
        float shape3=clamp(length(nv+normalize(turn*back))*1.6,0.,1.);
        float rim=pow(1.-clamp(dot(nv,eye),0.,1.),2.6);
        vec3 key=normalize(vec3(-.42,.72,.55)),half3=normalize(key+eye);
        float spec=pow(max(dot(nv,half3),0.),110.);
        glass+=shape3*(rim*vec3(.16,.30,.44)+spec*vec3(1.,.98,.94));
        glass=mix(glass,glass*vec3(.80,.93,1.04),shape3*.5);
        // 白面、深藍側邊往後淡掉、外圈青光，照規範 08。
        float z=clamp((p.z-lift+T)/(2.*T),0.,1.),front=smoothstep(.45,.93,n.z),rear=smoothstep(.45,.93,-n.z);
        vec3 face=mix(vec3(1.),vec3(.80,.875,1.),clamp((p.x-p.y)*.05+.5,0.,1.));
        face*=.90+.12*max(dot(nv,key),0.);
        vec3 side=mix(vec3(.02,.07,.34),vec3(.10,.36,1.),z*z*(3.-2.*z));
        side+=vec3(.05,.22,.42)*max(nv.y,0.)*z+vec3(.20,.62,1.)*pow(z,7.)*.5;
        vec3 solid=mix(side,face,max(front,rear*.8));
        solid+=spec*.25+rim*front*vec3(-.10,-.02,.02);
        float dense=1.-exp(-milk*(.12+path*path*.55));
        dense*=mix(mix(.62,1.,smoothstep(0.,.75,z)),1.,max(front,rear));
        vec3 lit=mix(glass,solid,dense)+(1.-dense)*smoothstep(0.,.5,dense)*vec3(.10,.24,.34);
        col=mix(col,lit,cover);a=mix(a,1.,cover);
      }
    }
  }
  if(a<=0.&&dot(col,col)<=0.)discard;
  gl_FragColor=vec4(col*(a>0.&&live<.5?a:1.),a);
}`
  }));
  mesh.frustumCulled = false;
  const stage = new T.Scene(); stage.add(mesh); const lens = new T.Camera();
  const M = new T.Matrix4(), P = new T.Vector3(), E = new T.Euler(), O = new T.Quaternion(), S = new T.Vector3(1, 1, 1);
  let w = 0, h = 0, ratio = 0, then = 0, taken = '';
  return {
    compile: () => gl.compileAsync(stage, lens),
    hide() { canvas.style.visibility = 'hidden'; },
    // 草丘剛畫好就收下這一格，之後頁面背景可以再蓋回夜色。
    take(view) {
      // 視窗換了大小要重建貼圖，沿用舊尺寸只會蓋掉左下角。
      const from = scene.image.width + 'x' + scene.image.height; if (from !== taken) { scene.dispose(); taken = from; }
      scene.needsUpdate = true; gl.initTexture(scene);
      // 太陽掛在天上固定的方位，鏡頭轉動時跟著走。
      const f = tan(view.fov * rad / 2), az = SUN[0] * rad - view.pan * rad, el = SUN[1] * rad, tilt = view.tilt * rad;
      const x = sin(az) * cos(el), y0 = sin(el), z0 = cos(az) * cos(el), y = y0 * cos(tilt) - z0 * sin(tilt), z = z0 * cos(tilt) + y0 * sin(tilt);
      u.sun.value.set(x / z / f / (innerWidth / innerHeight), y / z / f, z > 0 ? 1 : 0);
    },
    draw(now) {
      const dt = Math.min(.1, (now - then) / 1000); then = now;
      const show = e >= PLAN.sharp[0]; canvas.style.visibility = show ? 'visible' : 'hidden';
      if (!show) return;
      const r = Math.min(1.5, devicePixelRatio);
      if (w !== innerWidth || h !== innerHeight || r !== ratio) { w = innerWidth; h = innerHeight; ratio = r; gl.setPixelRatio(r); gl.setSize(w, h, false); }
      const aspect = w / h, still = low.matches, t = now / 1000, z = glassZ() * HALF;
      u.view.value.set(HALF * aspect, HALF); u.pix.value = 2 * HALF / (h * r);
      if (outside()) u.pane.value.set(9, 9, 1); else u.pane.value.set(16.19 / (z * aspect), 12.34 / z, still ? +(e > PLAN.sharp[1]) : ease(...PLAN.sharp, e));
      const up = still ? +(e > 50) : ease(...PLAN.rise, e), snap = still ? +(e > 50) : ease(...PLAN.snap, e), go = still ? +(e > 50) : ease(...PLAN.settle, e), idle = still ? 0 : ease(62, 84, e), d = dotPose();
      u.live.value = +(still ? e > 50 : e > PLAN.rise[0]);
      u.neck.value = mix(mix(1.5, 3, ease(0, .5, up)), 1.2, snap); u.lift.value = mix(-4.9, 0, up) + 4.6 * snap;
      // 離開玻璃夠遠才收掉那層玻璃，這時它已經完全平了。
      u.skin.value = +(!still && u.lift.value < u.neck.value + 1.1);
      u.puff.value = mix(1, .16, ease(47, 65, still ? 100 : e));
      u.milk.value = still ? 9 : 9 * ease(...PLAN.fill, e) ** 3; u.glow.value = still ? .42 : .42 * ease(45, 63, e);
      const ring = still ? 0 : clamp((e - 46) / 26);
      u.wob.value.x = ring > 0 && ring < 1 ? .55 * sin(ring * 19) * exp(-ring * 4.2) * (1 - ring) : 0;
      const lean = window.Tilt?.now, lead = lean ? [lean.x * Tilt.set.ending, -lean.y * Tilt.set.ending] : pointer;
      follow = follow.map((v, i) => v + (lead[i] * idle - v) * (1 - exp(-dt * 4)));
      const fit = size => Math.max(12 / (2 * HALF * size), 16 / (2 * HALF * aspect * .8 * size / PLAN.size * .95));
      const first = fit(.60), rest = Math.max(fit(PLAN.size), 16 / (2 * HALF * aspect * .7)), away = exp(mix(log(first), log(rest), go)), tall = 2 * away * HALF;
      // s. 單獨出現時自己置中，句點出來才讓出位置。
      P.set(still ? 0 : 2 * (1 - ease(PLAN.bud[0], PLAN.hop[1], e)), tall * (aspect < 1.12 ? .10 : .055) * go + .34 * sin(t * 1.1) * idle - .45 * d.nudge, -away);
      E.set((-5 * go + 6 * follow[1] + 8 * sin(t * .8) * idle - 9 * sin(PI * go) + 1.2 * d.nudge) * rad,
        (-22 * go * (1 - idle) - 34 * sin(PI * go) + (PLAN.swing * sin(t * .55) + 14 * follow[0]) * idle) * rad, (1.6 * go * (1 - idle) - 1.6 * d.nudge) * rad);
      // 還連著玻璃時不轉，脫離後才開始。
      M.compose(P, O.setFromEuler(E), S);
      // 以自身中心轉動，抬起的高度留在物件裡。
      u.turn.value.setFromMatrix4(M); M.multiply(new T.Matrix4().makeTranslation(0, 0, -u.lift.value * go)); u.inv.value.copy(M).invert();
      const k = d.s; u.dotScale.value.set(k * (1 + .5 * d.squash), k * (1 - d.squash), k * (1 + .5 * d.squash), k > 0 ? 1 + d.spin : 0);
      u.dotAt.value.set(d.x, d.y - 2 * k * d.squash, 0); u.dotNeck.value = 1.9 * (1 - ease(PLAN.hop[0], PLAN.hop[1], e)) + .02;
      gl.render(stage, lens);
    }
  };
}
// 太陽的方位與仰角（度），由螢幕裡太陽的位置換算。
const SUN = [-19.6, 19.9];

let shown = '';
function present() {
  const key = [e.toFixed(3), innerWidth, innerHeight].join(); if (key === shown) return; shown = key;
  const body = document.body.classList;
  body.toggle('ending', e > 0); if (body.contains('outdoors') !== outside()) { body.toggle('outdoors', outside()); Glass.refresh(); } body.toggle('through-glass', e > PLAN.sharp[0] - 4);
  const liner = document.getElementById('liner'); if (liner) liner.inert = e > .3;
  document.documentElement.style.setProperty('--leave', 1 - ease(0, 7, e));
  const k = low.matches ? +(e > PLAN.read[0]) : clamp((e - PLAN.read[0]) / (PLAN.read[1] - PLAN.read[0])), seen = ease(PLAN.read[0] - 5, PLAN.read[0], e);
  copy.style.visibility = seen > 0 ? 'visible' : 'hidden'; copy.style.opacity = ''; copy.inert = e < PLAN.read[1] - 3;
  copy.style.setProperty('--read', seen); copy.style.setProperty('--exit', ease(PLAN.read[1] - 5, PLAN.read[1], e));
  chars.forEach((c, i) => c.style.opacity = .3 + .7 * ease(i, i + 1.5, k * (chars.length + 1)));
}

// leave 是選片退場幾成，窗光的封面映色跟著收掉。
window.Ending = { PLAN, goto, approach, get at() { return e; }, get leave() { return ease(...PLAN.face, e); } };
})();
