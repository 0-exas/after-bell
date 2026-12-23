// React Bits / NeonGlyphs © 2026 David Haz • MIT + Commons Clause，見 React Bits 授權.md
// https://github.com/DavidHDev/react-bits/tree/main/src/content/Backgrounds/NeonGlyphs
// 保留 WebGL 著色、光暈與游標互動，改由首頁的開機與捲動時間軸驅動。
window.NeonGlyphs = (()=>{
const MAX_COLORS = 8;
const MAX_CLICKS = 4;
const CLICK_SLOTS = MAX_CLICKS + 1; // 最後一格只供出字，保留四次手動點擊。
const MAX_STEPS = 56;
const MAX_RENDER_DIM = 2400;
const BLOOM_LEVELS = 6;
const INTRO_SECONDS = 2.4;
const CLICK_SECONDS = 1.6;
const CLICK_SPEED = 16;
const ATLAS_CELL = 64;
const ATLAS_COLUMNS = 16;

const DEFAULT_CHARACTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+=<>?!';
const DEFAULT_FONT = '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const SCENE = `#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform vec2 uRes;
uniform vec2 uAtlasGrid;
uniform float uCount;
uniform float uCell;
uniform mat3 uBasis;
uniform float uFocal;
uniform float uDepth;
uniform float uTime;
uniform float uGlyphTime;
uniform float uDensity;
uniform float uFlicker;
uniform float uBrightness;
uniform float uSeed;
uniform vec3 uColors[${MAX_COLORS}];
uniform float uColorCount;
uniform vec4 uHover;
uniform vec4 uClicks[${CLICK_SLOTS}];
uniform float uIntro;
uniform vec3 uCenter;
out vec4 outColor;

float h21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float h31(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

vec3 pick(float h) {
  return uColors[int(min(floor(h * uColorCount), uColorCount - 1.0))];
}

float glyph(float id, vec2 local, float lod) {
  vec2 q = (floor(clamp(local, 0.0, 0.999) * 14.0) + 0.5) / 14.0;
  float index = min(floor(id * uCount), uCount - 1.0);
  float column = mod(index, uAtlasGrid.x);
  float row = floor(index / uAtlasGrid.x);
  vec2 uv = vec2((column + q.x) / uAtlasGrid.x, (row + 1.0 - q.y) / uAtlasGrid.y);
  return textureLod(uAtlas, uv, lod).a;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;
  vec3 rd = normalize(vec3(p, -uFocal));
  vec3 U = uBasis[0];
  vec3 V = uBasis[1];
  vec3 N = uBasis[2];
  vec3 C = uCenter;
  float half_ = 0.5 * uDepth * uCell;
  float dn = dot(rd, N);
  float cn = dot(C, N);
  float tNear = 0.0;
  float tFar = 40.0 * uFocal;
  if (abs(dn) > 1e-5) {
    float ta = (cn - half_) / dn;
    float tb = (cn + half_) / dn;
    tNear = max(min(ta, tb), 0.0);
    tFar = max(ta, tb);
  } else if (abs(cn) > half_) {
    outColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  if (tFar <= tNear) {
    outColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  float stepLen = 0.5 * uCell;
  float count = min(ceil((tFar - tNear) / stepLen), ${MAX_STEPS.toFixed(1)});
  vec3 right = normalize(cross(rd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, rd);
  float jitter = fract(52.9829189 * fract(dot(frag, vec2(0.06711056, 0.00583715))));
  float t = tNear + stepLen * jitter;
  vec3 P0 = rd * t - C;
  vec3 L = vec3(dot(P0, U), dot(P0, V), dot(P0, N)) / uCell;
  vec3 dL = vec3(dot(rd, U), dot(rd, V), dot(rd, N)) * 0.5;
  float depthScale = uFocal * uRes.y * uCell / max(-rd.z, 0.05);
  vec3 flow = vec3(0.9 * sin(uTime * 0.05), uTime * 0.22, 0.6 * sin(uTime * 0.037));
  vec3 accum = vec3(0.0);
  // 九成格子是空的。沒有游標和點擊時先判斷有沒有字，空格不再算顏色與亮度，畫面相同。
  bool stirred = uHover.w > 0.001;
  for (int c = 0; c < ${CLICK_SLOTS}; c++) stirred = stirred || uClicks[c].w > 0.0;
  bool whole = uIntro >= 2.395;
  float seen = 1e9;
  vec3 shift = vec3(0.0);

  for (int i = 0; i < ${MAX_STEPS}; i++) {
    if (float(i) >= count) break;
    float tt = t + float(i) * stepLen;
    float layer = floor(L.z);
    if (layer != seen) {
      seen = layer;
      shift = vec3(h21(vec2(layer, 5.3) + uSeed), h21(vec2(layer, 8.1) + uSeed), 0.0);
    }
    vec3 Lp = L + shift - flow;
    vec3 cell = floor(Lp);
    float appear = whole ? 1.0 : clamp((uIntro - min(1.34, abs(cell.x) * 0.012 + abs(cell.y) * 0.016) - h31(cell + uSeed + 19.0) * 0.7) / 0.35, 0.0, 1.0);
    if (appear > 0.0) {
      float cycle = uTime * (0.06 + 0.07 * h31(cell + uSeed + 2.7)) + h31(cell + uSeed + 4.9);
      float slot = floor(cycle);
      float phase = cycle - slot;
      vec3 id = cell + slot * 31.0;
      bool present = h31(id + uSeed + 13.7) < uDensity;
      if (!present && !stirred) {
        L += dL;
        continue;
      }
      float power = present ? (1.0 + 1.6 * h31(id + uSeed + 9.0)) * smoothstep(0.0, 0.2, phase) * (1.0 - smoothstep(0.7, 1.0, phase)) : 0.0;
      vec3 color = pick(h31(id + uSeed + 3.0));
      float rate = 4.0;
      if (uHover.w > 0.001) {
        vec2 hv = (cell.xy + 0.5 - uHover.xy) / uHover.z;
        float w = exp(-dot(hv, hv)) * uHover.w;
        if (present) {
          power *= 1.0 + 1.2 * w;
          rate += 10.0 * w;
        } else if (w > 0.02 && h31(cell + uSeed + 63.0) < w * 0.25) {
          present = true;
          power = 1.4 * w;
          rate = 12.0;
        }
      }
      for (int c = 0; c < ${CLICK_SLOTS}; c++) {
        vec4 click = uClicks[c];
        if (click.w <= 0.0) continue;
        float reach = length(cell.xy + 0.5 - click.xy) * click.w - click.z * ${CLICK_SPEED.toFixed(1)};
        float fade = 1.0 - click.z / ${CLICK_SECONDS.toFixed(1)};
        float ring = exp(-reach * reach / 5.0) * fade * fade;
        if (ring < 0.03) continue;
        if (present) {
          power *= 1.0 + 2.5 * ring;
          color = mix(color, vec3(1.0), 0.4 * ring);
          rate = max(rate, 16.0);
        } else if (h31(cell + uSeed + float(c) * 5.1 + 71.0) < ring * 0.5) {
          present = true;
          power = 2.0 * ring;
          color = mix(color, vec3(1.0), 0.3);
          rate = 16.0;
        }
      }
      if (present && power > 0.001) {
        vec3 bob = 0.1 * sin(uTime * (0.4 + 0.5 * vec3(h31(id + 1.1), h31(id + 2.2), h31(id + 3.3))) + 6.2831 * vec3(h31(id + 4.4), h31(id + 5.5), h31(id + 6.6)));
        vec3 offset = (Lp - cell - 0.5 - bob) / 0.8;
        vec3 world = U * offset.x + V * offset.y + N * offset.z;
        vec2 local = vec2(dot(world, right), dot(world, up)) + 0.5;
        if (local.x > 0.0 && local.x < 1.0 && local.y > 0.0 && local.y < 1.0) {
          float pixels = depthScale / tt * 0.8;
          float lod = clamp(log2(64.0 / max(pixels, 1.0)), 2.0, 6.0);
          float seedHash = h31(id + uSeed + 11.0);
          float charId = h31(id * 1.31 + floor(uGlyphTime * rate + seedHash * 9.0) * 17.17 + uSeed);
          float ink = glyph(charId, local, lod);
          float cover = smoothstep(0.25, 0.45, ink) * ink;
          if (cover > 0.0) {
            float beat = floor(uTime * 3.5 + seedHash * 3.0);
            if (h31(id * 0.73 + beat * 9.13 + uSeed) > 1.0 - uFlicker) {
              power *= 5.5;
              color = mix(color, vec3(1.0), 0.4);
            }
            color = mix(color, pick(fract(seedHash + 0.37 + uTime * 0.05 + Lp.y * 0.012)), 0.25);
            float fog = exp(-tt / uCell * 0.0086);
            accum += color * cover * power * appear * fog * smoothstep(1.5, 4.0, pixels);
          }
        }
      }
    }
    L += dL;
  }

  outColor = vec4(accum * 0.3 * uBrightness, 1.0);
}`;

const DOWN = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTexel;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy * 2.0 * uTexel;
  vec3 c = texture(uSource, uv + vec2(-0.5, -0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(0.5, -0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(-0.5, 0.5) * uTexel).rgb;
  c += texture(uSource, uv + vec2(0.5, 0.5) * uTexel).rgb;
  outColor = vec4(min(c * 0.25, vec3(2.0)), 1.0);
}`;

const BLUR = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uStep;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec3 c = texture(uSource, uv).rgb * 0.2270270;
  c += texture(uSource, uv + uStep * 1.3846154).rgb * 0.3162162;
  c += texture(uSource, uv - uStep * 1.3846154).rgb * 0.3162162;
  c += texture(uSource, uv + uStep * 3.2307692).rgb * 0.0702703;
  c += texture(uSource, uv - uStep * 3.2307692).rgb * 0.0702703;
  outColor = vec4(c, 1.0);
}`;

const UP = `#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform sampler2D uBase;
uniform vec2 uSize;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  outColor = vec4(texture(uBase, uv).rgb + texture(uSource, uv).rgb * 0.8, 1.0);
}`;

const ACCUM = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform sampler2D uPrev;
uniform vec2 uRes;
uniform float uGlow;
uniform float uBlend;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 bloom = texture(uBloom, uv).rgb;
  vec3 current = texture(uScene, uv).rgb + bloom * uGlow;
  vec3 previous = texture(uPrev, uv).rgb;
  outColor = vec4(mix(previous, current, uBlend), 1.0);
}`;

const COMPOSITE = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform float uFade;
uniform float uAberration;
uniform float uLightMode;
uniform float uOpacity;
uniform vec4 uRipple;
uniform vec4 uFront;
uniform vec4 uPlane;
out vec4 outColor;

// 在既有的字符和泛光合成之後調亮。波前之外仍是待機的牆，掃過後留下亮度。
float illumination(vec2 uv){
  float t=uFront.w;
  if(t<=0.)return .31;
  if(t>=1.)return 1.;
  float lit=smoothstep(0.,1.,t);
  if(uFront.z>0.){
    vec2 size=uRes/uRes.y;
    float distanceToLight=length((uv-uFront.xy)*size);
    if(uPlane.w>0.){
      // 原生點擊依傾斜牆面量距，與 project 共用牆心、法線和焦距。
      vec3 ray=vec3((uv-.5)*size,-uPlane.w);
      vec3 origin=vec3((uFront.xy-.5)*size,-uPlane.w);
      vec3 N=uPlane.xyz;
      distanceToLight=length(ray/dot(ray,N)-origin/dot(origin,N))*abs(uPlane.w*N.z);
    }
    float width=.14*min(size.x,1.);
    lit=smoothstep(-.3*width,width,uFront.z-distanceToLight)*smoothstep(0.,.09,t);
    lit=mix(lit,1.,smoothstep(.68,1.,t));
  }
  return mix(.31,1.,lit);
}

float feather(float x, float w) {
  if (w <= 0.0) return 1.0;
  float t = clamp(min(x, 1.0 - x) / w, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float mask(vec2 uv) {
  return feather(uv.x, uFade * 0.34) * feather(uv.y, uFade * 0.44);
}

vec3 lightAt(vec2 uv) {
  return texture(uScene, uv).rgb;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float m = mask(uv);
  float level=illumination(uv);
  vec2 dir = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
  // 光流抵達後只傳一次。讓同一批亮點被波前推開、回落，停在時間尺上不累積位移。
  float crest=0.0,haze=0.0;
  if(uRipple.w>0.0){
    vec2 delta=(uv-uRipple.xy)*uRes;
    float dist=length(delta);
    float extent=length(max(uRipple.xy,1.0-uRipple.xy)*uRes);
    float front=uRipple.z*extent;
    float width=min(uRes.x,uRes.y)*(.042+.078*uRipple.z);
    float q=(dist-front)/width;
    float wake=q+1.34;
    crest=uRipple.w*exp(-q*q);
    float trail=uRipple.w*exp(-wake*wake*.65);
    haze=uRipple.w*exp(-.2*(q+.55)*(q+.55));
    uv-=delta/max(dist,1.)*width*(.54*crest-.21*trail)/uRes;
  }
  float edge = 1.0 - m;
  vec2 shift = dir * uAberration * (0.004 + 0.05 * edge * edge) / vec2(uRes.x / uRes.y, 1.0);
  vec2 ur = uv + shift;
  vec2 ub = uv - shift;
  vec3 c = vec3(lightAt(ur).r * mask(ur), lightAt(uv).g * m, lightAt(ub).b * mask(ub));
  c*=1.+3.5*crest+.85*haze;
  c+=vec3(.16,.35,.90)*m*(.21*haze+.065*crest);
  float peak = max(max(c.r, c.g), c.b);
  if (peak <= 0.0005) {
    outColor = vec4(0.0);
    return;
  }
  float mapped = peak < 0.75 ? peak : 0.75 + 0.25 * (1.0 - exp(-(peak - 0.75) / 0.25));
  vec3 col = c * (mapped / peak);
  col = mix(col, vec3(mapped), smoothstep(0.9, 2.6, peak) * 0.55);
  float alpha;
  if (uLightMode > 0.5) {
    vec3 hue = c / peak;
    float lum = dot(hue, vec3(0.2126, 0.7152, 0.0722));
    hue = clamp(mix(vec3(lum), hue, 1.7), 0.0, 1.0);
    lum = dot(hue, vec3(0.2126, 0.7152, 0.0722));
    vec3 ink = clamp(hue * (0.46 / max(lum, 0.2)), 0.0, 1.0);
    float lift = max(peak - 0.14, 0.0) / 0.86;
    alpha = (1.0 - exp(-3.2 * lift)) * 0.95;
    col = ink * alpha;
  } else {
    alpha = max(max(col.r, col.g), col.b);
  }
  outColor = vec4(col, alpha) * (uOpacity*level);
}`;

const SCENE_UNIFORMS = [
  'uAtlas',
  'uRes',
  'uAtlasGrid',
  'uCount',
  'uCell',
  'uBasis',
  'uFocal',
  'uDepth',
  'uTime',
  'uGlyphTime',
  'uDensity',
  'uFlicker',
  'uBrightness',
  'uSeed',
  'uColors',
  'uColorCount',
  'uHover',
  'uClicks',
  'uCenter', 'uIntro'
];

const PROGRAMS = {
  scene: { source: SCENE, uniforms: SCENE_UNIFORMS },
  down: { source: DOWN, uniforms: ['uSource', 'uTexel'] },
  blur: { source: BLUR, uniforms: ['uSource', 'uStep', 'uSize'] },
  up: { source: UP, uniforms: ['uSource', 'uBase', 'uSize'] },
  accum: { source: ACCUM, uniforms: ['uScene', 'uBloom', 'uPrev', 'uRes', 'uGlow', 'uBlend'] },
  composite: { source: COMPOSITE, uniforms: ['uScene', 'uRes', 'uFade', 'uAberration', 'uLightMode', 'uOpacity','uRipple','uFront','uPlane'] }
};

// 手機把一次重畫拆成三格做，中間每格依鏡頭把上一張牆推到現在的透視，牆不會慢半拍，也不會有一格特別重。
// 電腦維持一次畫完，著色器不變。
const SPLIT = Boolean(window.Quality?.light);
if (SPLIT) {
  const warp = `uniform mat3 uWarp;
vec2 follow(vec2 uv){vec2 a=vec2(uRes.x/uRes.y,1.);vec3 q=uWarp*vec3((uv-.5)*a,1.);return q.xy/max(q.z,1e-3)/a+.5;}
`;
  PROGRAMS.composite.source = COMPOSITE.replace('out vec4 outColor;', 'out vec4 outColor;\n' + warp).replace('texture(uScene, uv)', 'texture(uScene, follow(uv))');
  PROGRAMS.accum.source = ACCUM.replace('out vec4 outColor;', 'out vec4 outColor;\n' + warp).replace('texture(uPrev, uv)', 'texture(uPrev, follow(uv))');
  PROGRAMS.composite.uniforms.push('uWarp');
  PROGRAMS.accum.uniforms.push('uWarp');
}
// 牆心平面上的點：牆面座標 → 畫面。兩個鏡頭的這張表相接，就是舊畫面推到新鏡頭的位移。
const sight = ([U, V], C, f) => [f * U[0], f * V[0], f * C[0], f * U[1], f * V[1], f * C[1], -U[2], -V[2], -C[2]];
const shiftView = (from, to) => {
  const [a, b, c, d, e, f, g, h, i] = from, A = e * i - f * h, B = f * g - d * i, D = d * h - e * g, k = 1 / (a * A + b * B + c * D);
  const inv = [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, D, b * g - a * h, a * e - b * d].map(v => v * k);
  const m = (r, s) => to[r * 3] * inv[s] + to[r * 3 + 1] * inv[3 + s] + to[r * 3 + 2] * inv[6 + s];
  return [m(0, 0), m(1, 0), m(2, 0), m(0, 1), m(1, 1), m(2, 1), m(0, 2), m(1, 2), m(2, 2)];
};
const STILL = [1, 0, 0, 0, 1, 0, 0, 0, 1];

const NAMES = Object.keys(PROGRAMS);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const compileShader = (gl, type, source) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
};

const startProgram = (gl, source) => {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, source);
  const program = vertex && fragment ? gl.createProgram() : null;
  if (!vertex || !fragment || !program) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  return { program, vertex, fragment };
};

const finishProgram = (gl, job, names) => {
  const { program, vertex, fragment } = job;
  const linked = gl.getProgramParameter(program, gl.LINK_STATUS);
  if (!linked && !gl.isContextLost()) {
    const broken = [vertex, fragment].filter(shader => !gl.getShaderParameter(shader, gl.COMPILE_STATUS));
    if (broken.length) broken.forEach(shader => console.error(gl.getShaderInfoLog(shader)));
    else console.error(gl.getProgramInfoLog(program));
  }
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!linked) {
    gl.deleteProgram(program);
    return null;
  }
  const uniforms = {};
  for (const name of names) uniforms[name] = gl.getUniformLocation(program, name);
  return { program, uniforms };
};

const buildAtlas = (gl, characters, fontFamily) => {
  const list = [...new Set([...characters].filter(char => char.trim()))];
  if (!list.length) list.push('#');
  const columns = Math.min(ATLAS_COLUMNS, list.length);
  const rows = Math.ceil(list.length / columns);
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_CELL * columns;
  canvas.height = ATLAS_CELL * rows;
  const context = canvas.getContext('2d');
  if (context) {
    context.font = `500 ${Math.round(ATLAS_CELL * 0.74)}px ${fontFamily}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#fff';
    list.forEach((char, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      context.fillText(char, column * ATLAS_CELL + ATLAS_CELL / 2, row * ATLAS_CELL + ATLAS_CELL / 2 + 2);
    });
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { texture, count: list.length, grid: [columns, rows] };
};

const planeBasis = (tilt, turn, rotation) => {
  const a = (tilt * Math.PI) / 180;
  const b = (turn * Math.PI) / 180;
  const c = (rotation * Math.PI) / 180;
  const roll = v => [v[0] * Math.cos(c) - v[1] * Math.sin(c), v[0] * Math.sin(c) + v[1] * Math.cos(c), v[2]];
  const pitch = v => [v[0], v[1] * Math.cos(a) + v[2] * Math.sin(a), -v[1] * Math.sin(a) + v[2] * Math.cos(a)];
  const yaw = v => [v[0] * Math.cos(b) + v[2] * Math.sin(b), v[1], -v[0] * Math.sin(b) + v[2] * Math.cos(b)];
  const apply = v => yaw(pitch(roll(v)));
  return [apply([1, 0, 0]), apply([0, 1, 0]), apply([0, 0, 1])];
};

function create(canvas){
    const container=canvas;
    const settings={
      colors:['#a6f3fa','#0062ff','#4a82ff','#ffb44e','#3b95dd'],
      characters:DEFAULT_CHARACTERS, fontFamily:DEFAULT_FONT,
      cellSize:10,depth:15,tilt:0,turn:0,rotation:0,perspective:100,sway:.45,fade:.87,
      speed:.15,density:.1,trails:.25,glow:.75,flicker:.5,scramble:.5,brightness:1,aberration:.5,
      variation:0,opacity:1,intro:true,mouseInteraction:true,burstOnClick:true,lightMode:false,paused:false
    };
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'default'
    });
    if (!gl) return undefined;
    const parallel = gl.getExtension('KHR_parallel_shader_compile');
    const floatTargets = Boolean(gl.getExtension('EXT_color_buffer_float'));
    const jobs = {};
    const programs = {};
    let broken = false;
    for (const name of NAMES) {
      const job = startProgram(gl, PROGRAMS[name].source);
      if (!job) broken = true;
      else jobs[name] = job;
    }
    const finishAll = () => {
      for (const name of NAMES) {
        const job = jobs[name];
        if (!job) continue;
        delete jobs[name];
        const done = finishProgram(gl, job, PROGRAMS[name].uniforms);
        if (done) programs[name] = done;
        else broken = true;
      }
      return !broken;
    };
    if (!parallel) finishAll();
    const vao = gl.createVertexArray();
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    const probeContext = probe.getContext('2d', { willReadFrequently: true });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const colorData = new Float32Array(MAX_COLORS * 3);
    const clickData = new Float32Array(CLICK_SLOTS * 4);
    const state = {
      time: 0,
      glyphTime: 0,
      clock: 0,
      intro: 0,
      width: 1,
      height: 1,
      ratio: 1,
      paletteKey: '',
      colorCount: 1,
      atlas: null,
      atlasKey: '',
      targets: null,
      flip: 0,
      taken: null, shown: null, step: 0, began: 0, since: 0,
      fresh: true,
      pointer: { x: 0, y: 0, inside: false },
      hover: { x: 0, y: 0, vx: 0, vy: 0, presence: 0, placed: false },
      lean: { x: 0, y: 0, vx: 0, vy: 0 },
      angles: { tilt: 0, turn: 0 },
      clicks: []
    };
    let last = 0;
    const toRgb = value => {
      if (!probeContext || !value) return [1, 1, 1];
      const css = /^[0-9a-f]{3,8}$/i.test(value) ? `#${value}` : value;
      probeContext.clearRect(0, 0, 1, 1);
      probeContext.fillStyle = '#000000';
      probeContext.fillStyle = css;
      probeContext.fillRect(0, 0, 1, 1);
      const [r, g, b] = probeContext.getImageData(0, 0, 1, 1).data;
      return [r / 255, g / 255, b / 255];
    };

    const syncPalette = s => {
      const key = s.colors.join('|');
      if (key === state.paletteKey) return;
      state.paletteKey = key;
      colorData.fill(0);
      s.colors.forEach((color, index) => colorData.set(toRgb(color), index * 3));
      state.colorCount = s.colors.length;
    };

    const syncAtlas = s => {
      const key = `${s.fontFamily}|${s.characters}`;
      if (key === state.atlasKey && state.atlas) return;
      state.atlasKey = key;
      if (state.atlas) gl.deleteTexture(state.atlas.texture);
      state.atlas = buildAtlas(gl, s.characters, s.fontFamily);
      document.fonts?.load?.(`500 64px ${s.fontFamily}`, s.characters).then(
        () => {
          if (state.atlasKey !== key || gl.isContextLost()) return;
          if (state.atlas) gl.deleteTexture(state.atlas.texture);
          state.atlas = buildAtlas(gl, s.characters, s.fontFamily);

        },
        () => {}
      );
    };

    const makeTarget = (width, height) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        floatTargets ? gl.RGBA16F : gl.RGBA8,
        width,
        height,
        0,
        gl.RGBA,
        floatTargets ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
        null
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const framebuffer = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { texture, framebuffer, width, height };
    };

    const freeTarget = target => {
      gl.deleteTexture(target.texture);
      gl.deleteFramebuffer(target.framebuffer);
    };

    const freeTargets = () => {
      if (!state.targets) return;
      freeTarget(state.targets.scene);
      state.targets.trail.forEach(freeTarget);
      state.targets.levels.forEach(level => {
        freeTarget(level.a);
        freeTarget(level.b);
      });
      state.targets = null;
    };

    const syncTargets = () => {
      const w = canvas.width;
      const h = canvas.height;
      if (state.targets && state.targets.width === w && state.targets.height === h) return;
      freeTargets();
      const quality = Math.min(1, 1.5 / Math.max(state.ratio, 1));
      const sw = Math.max(1, Math.round(w * quality));
      const sh = Math.max(1, Math.round(h * quality));
      const levels = [];
      let lw = sw;
      let lh = sh;
      for (let i = 0; i < BLOOM_LEVELS; i++) {
        lw = Math.max(1, Math.round(lw / 2));
        lh = Math.max(1, Math.round(lh / 2));
        levels.push({ a: makeTarget(lw, lh), b: makeTarget(lw, lh) });
      }
      state.targets = {
        width: w,
        height: h,
        scene: makeTarget(sw, sh),
        trail: [makeTarget(w, h), makeTarget(w, h)],
        levels
      };
      state.flip = 0;
      state.fresh = true;
    };

    const syncAngles = () => {
      const s = settings;
      const t = state.clock;
      state.angles.tilt = s.tilt + s.sway * 4 * Math.sin(t * 0.17 + 1.1) + state.lean.y;
      state.angles.turn = s.turn + s.sway * 9 * Math.sin(t * 0.11) + state.lean.x;
    };

    // 一整面無邊界的 15 層字符。相機移動時重算每條視線穿過哪些格子。
    // 游標和影像共用同一組軸、焦距與牆心，移動後仍能對準字符。
    const focal0=1/Math.tan(settings.perspective*Math.PI/360);
    let focal=focal0,center=[0,0,-focal0],axes;
    function aimWall(camera){
      const local=planeBasis(state.angles.tilt,state.angles.turn,settings.rotation);
      if(!camera){axes=local;focal=focal0;center=[0,0,-focal0];return;}
      const {x,y,z,tilt,turn,roll,zoom}=camera;
      focal=focal0*zoom;
      const [X,Y,Z]=planeBasis(tilt,turn,roll);
      const rotate=([a,b,c])=>X.map((v,i)=>a*v+b*Y[i]+c*Z[i]);
      axes=local.map(rotate);
      // 平移沿牆的兩條軸走。即使相機橫移很遠，牆的輕微擺動也不會把整面移到身後。
      const distance=focal0-Math.min(.57,z);
      center=Z.map((v,i)=>-distance*v-x*axes[0][i]-y*axes[1][i]);
    }
    const project = (px, py) => {
      const s = settings;
      const [U,V,N] = axes;
      const d = [(px - state.width / 2) / state.height, (state.height / 2 - py) / state.height, -focal];
      const dn = d[0] * N[0] + d[1] * N[1] + d[2] * N[2];
      if (dn > -1e-5) return null;
      const t = (center[0]*N[0]+center[1]*N[1]+center[2]*N[2]) / dn;
      const P = d.map((v,i)=>v*t-center[i]);
      const cell = s.cellSize / state.height;
      return {
        x: (P[0] * U[0] + P[1] * U[1] + P[2] * U[2]) / cell,
        y: (P[0] * V[0] + P[1] * V[1] + P[2] * V[2]) / cell
      };
    };

    const draw = (program, target, width, height) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
      gl.viewport(0, 0, width, height);
      gl.useProgram(program.program);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const bind = (unit, texture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    };

    // split 是這一格要做到哪一步：undefined 一次畫完，0、1 各畫半面，2 做光暈，3 只跟鏡頭。
    const render = (dt,flash,split) => {
      const { scene, down, blur, up, accum, composite } = programs;
      if (!scene || !down || !blur || !up || !accum || !composite || broken || gl.isContextLost()) return;
      const s = settings;
      syncPalette(s);
      syncAtlas(s);
      syncTargets();
      if (!state.atlas || !state.targets) return;
      const targets = state.targets;
      const w = canvas.width;
      const h = canvas.height;
      gl.disable(gl.BLEND);
      gl.bindVertexArray(vao);

      let front=0;
      const [U, V, N] = axes, view = SPLIT ? sight(axes, center, focal) : null;
      if (split === undefined || split === 0) {
      state.taken = view;
      const u = scene.uniforms;
      gl.useProgram(scene.program);
      bind(0, state.atlas.texture);
      gl.uniform1i(u.uAtlas, 0);
      gl.uniform2f(u.uRes, targets.scene.width, targets.scene.height);
      gl.uniform2f(u.uAtlasGrid, state.atlas.grid[0], state.atlas.grid[1]);
      gl.uniform1f(u.uCount, state.atlas.count);
      const cell = s.cellSize / state.height;
      gl.uniform1f(u.uCell, cell);
      gl.uniform3fv(u.uCenter,center);
      gl.uniformMatrix3fv(u.uBasis, false, [...U, ...V, ...N]);
      gl.uniform1f(u.uFocal, focal);
      gl.uniform1f(u.uDepth, s.depth);
      gl.uniform1f(u.uTime, state.time);
      gl.uniform1f(u.uGlyphTime, state.glyphTime);
      gl.uniform1f(u.uDensity, s.density);
      gl.uniform1f(u.uFlicker, s.flicker * 0.07 * (1 - .75 * (state.calm || 0)));
      gl.uniform1f(u.uBrightness, s.brightness);
      gl.uniform1f(u.uSeed, (s.variation % 1000) * 13.37);
      gl.uniform3fv(u.uColors, colorData);
      gl.uniform1f(u.uColorCount, state.colorCount);
      gl.uniform4f(u.uHover, state.hover.x, state.hover.y, 5.5, state.hover.presence);
      clickData.fill(0);
      state.clicks.forEach((click, index) => {
        clickData[index * 4] = click.x;
        clickData[index * 4 + 1] = click.y;
        clickData[index * 4 + 2] = state.clock - click.start;
        clickData[index * 4 + 3] = 1;
      });
      if(flash?.click>=0){
        // 和手動點擊走同一個牆面投影及字符發光。只把波的尺度放大到首屏。
        const origin=project(flash.x*state.width,(1-flash.y)*innerHeight-state.top);
        if(origin){
          const span=Math.max(state.width,state.height)/s.cellSize;
          const scale=Math.max(1,span/(CLICK_SPEED*CLICK_SECONDS));
          front=flash.click*CLICK_SECONDS*CLICK_SPEED*scale*cell;
          clickData.set([origin.x,origin.y,flash.click*CLICK_SECONDS,1/scale],MAX_CLICKS*4);
        }
      }
      gl.uniform4fv(u.uClicks, clickData);
      gl.uniform1f(u.uIntro, state.intro);
      }
      if (split === undefined) draw(scene, targets.scene, targets.scene.width, targets.scene.height);
      else if (split < 2) {
        const { width, height } = targets.scene, half = height >> 1;
        bind(0, state.atlas.texture);
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, split * half, width, split ? height - half : half);
        draw(scene, targets.scene, width, height);
        gl.disable(gl.SCISSOR_TEST);
      }

      if (split === undefined || split === 2) {
      let source = targets.scene;
      targets.levels.forEach(level => {
        gl.useProgram(down.program);
        bind(0, source.texture);
        gl.uniform1i(down.uniforms.uSource, 0);
        gl.uniform2f(down.uniforms.uTexel, 1 / source.width, 1 / source.height);
        draw(down, level.a, level.a.width, level.a.height);
        gl.useProgram(blur.program);
        gl.uniform1i(blur.uniforms.uSource, 0);
        gl.uniform2f(blur.uniforms.uSize, level.a.width, level.a.height);
        bind(0, level.a.texture);
        gl.uniform2f(blur.uniforms.uStep, 1 / level.a.width, 0);
        draw(blur, level.b, level.a.width, level.a.height);
        bind(0, level.b.texture);
        gl.uniform2f(blur.uniforms.uStep, 0, 1 / level.a.height);
        draw(blur, level.a, level.a.width, level.a.height);
        source = level.a;
      });
      for (let i = targets.levels.length - 2; i >= 0; i--) {
        const level = targets.levels[i];
        gl.useProgram(up.program);
        bind(0, targets.levels[i + 1].a.texture);
        bind(1, level.a.texture);
        gl.uniform1i(up.uniforms.uSource, 0);
        gl.uniform1i(up.uniforms.uBase, 1);
        gl.uniform2f(up.uniforms.uSize, level.b.width, level.b.height);
        draw(up, level.b, level.b.width, level.b.height);
        const swap = level.a;
        level.a = level.b;
        level.b = swap;
      }

      const read = targets.trail[state.flip];
      const write = targets.trail[1 - state.flip];
      const au = accum.uniforms;
      gl.useProgram(accum.program);
      bind(0, targets.scene.texture);
      bind(1, targets.levels[0].a.texture);
      bind(2, read.texture);
      gl.uniform1i(au.uScene, 0);
      gl.uniform1i(au.uBloom, 1);
      gl.uniform1i(au.uPrev, 2);
      gl.uniform2f(au.uRes, w, h);
      gl.uniform1f(au.uGlow, s.glow * (s.lightMode ? 0.25 : 1.8));
      const tau = s.trails * 0.15;
      gl.uniform1f(au.uBlend, state.fresh || tau <= 0.001 ? 1 : 1 - Math.exp(-Math.max(dt, 1 / 240) / tau));
      if (SPLIT) gl.uniformMatrix3fv(au.uWarp, false, state.fresh || !state.shown ? STILL : shiftView(state.taken, state.shown));
      draw(accum, write, w, h);
      state.flip = 1 - state.flip;
      state.fresh = false;
      state.shown = state.taken;
      }

      const cu = composite.uniforms;
      gl.useProgram(composite.program);
      bind(0, targets.trail[state.flip].texture);
      if (SPLIT) gl.uniformMatrix3fv(cu.uWarp, false, split === undefined ? STILL : shiftView(view, state.shown));
      gl.uniform1i(cu.uScene, 0);
      gl.uniform2f(cu.uRes, w, h);
      gl.uniform1f(cu.uFade, s.fade);
      gl.uniform1f(cu.uAberration, s.aberration);
      gl.uniform1f(cu.uLightMode, s.lightMode ? 1 : 0);
      gl.uniform1f(cu.uOpacity, s.opacity);
      // 直幅的字符牆從畫面下方開始，折回它自己的座標。
      const x=flash?.x??.5,y=1-((1-(flash?.y??.5))*innerHeight-state.top)/state.height;
      if(flash?.wave>0){
        front=flash.radius*Math.hypot(Math.max(x,1-x)*w/h,Math.max(y,1-y));
        gl.uniform4f(cu.uRipple,x,y,flash.radius,flash.wave);
      }else gl.uniform4f(cu.uRipple,0,0,0,0);
      gl.uniform4f(cu.uPlane,...N,flash?.click>=0?focal:0);
      gl.uniform4f(cu.uFront,x,y,front,flash?.sweep??1);
      draw(composite, null, w, h);
      gl.bindVertexArray(null);
    };

    const resize = () => {
      const s = settings;
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      const base = Math.min(devicePixelRatio, window.Quality?.wall ?? 1.25, Math.sqrt(900000/(width*height)));
      const longest = Math.max(width, height) * base;
      const ratio = longest > MAX_RENDER_DIM ? (base * MAX_RENDER_DIM) / longest : base;
      const pixelWidth = Math.max(1, Math.round(width * ratio));
      const pixelHeight = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
      }
      state.width = width;
      state.wall = window.Quality?.wall;
      state.height = height;
      state.top = canvas.offsetTop;
      state.ratio = pixelHeight / height;
      state.fresh = true;
      state.shown = null;
    };

    // 直接跳到別段時，舊畫面推不過去，改成當場整張重畫。
    const near = view => {
      const m = shiftView(view, state.shown), a = state.width / state.height / 2;
      const ok = [[-a, -.5], [a, -.5], [-a, .5], [a, .5]].every(([x, y]) => {
        const z = m[2] * x + m[5] * y + m[8];
        return z > .3 && Math.hypot((m[0] * x + m[3] * y + m[6]) / z - x, (m[1] * x + m[4] * y + m[7]) / z - y) < .3;
      });
      if (!ok) state.fresh = true;
      return ok;
    };

    const pending = () => NAMES.filter(name => jobs[name]);

    const compiling = () =>
      NAMES.some(name => {
        const job = jobs[name];
        return Boolean(job && parallel && !gl.getProgramParameter(job.program, parallel.COMPLETION_STATUS_KHR));
      });

    const ready = () => {
      if (broken) return false;
      const waiting = pending();
      if (!waiting.length) return true;
      if (!parallel || compiling()) return false;
      return finishAll();
    };

    // calm 0～1（154）：捲進讀字段落時放慢字符流動與換字、壓低閃爍，不搶文字。
    // gap 只有手機分格時會傳：隔多少毫秒才重新起筆。still 是畫面停著，沒輪到起筆就不用跟鏡頭。
    const frame = (now, progress, camera, flash, calm = 0, gap, still) => {
      if (!ready()) return;
      if (state.width !== canvas.clientWidth || state.height !== canvas.clientHeight || state.wall !== window.Quality?.wall || !state.targets) resize();
      state.intro = progress * INTRO_SECONDS;
      const s = settings;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const moving = !s.paused && !reduce.matches;
      if (moving) {
        state.clock += dt;

        const pace = 1 - .72 * calm;
        state.time += dt * s.speed * pace;
        state.glyphTime += dt * s.scramble * pace;
        state.calm = calm;
        state.clicks = state.clicks.filter(click => state.clock - click.start < CLICK_SECONDS);
      } else if (state.intro < INTRO_SECONDS) {
        state.intro = INTRO_SECONDS;
      }
      const { pointer, hover, lean } = state;
      const leaning = s.mouseInteraction && pointer.inside && !reduce.matches;
      const tip = window.Tilt?.now;
      const leanX = tip ? tip.x * 5 * Tilt.set.wall : leaning ? ((pointer.x / state.width) * 2 - 1) * 5 : 0;
      const leanY = tip ? -tip.y * 3 * Tilt.set.wall : leaning ? ((pointer.y / state.height) * 2 - 1) * 3 : 0;
      if (dt > 0) {
        lean.vx += (40 * (leanX - lean.x) - 12 * lean.vx) * dt;
        lean.vy += (40 * (leanY - lean.y) - 12 * lean.vy) * dt;
        lean.x += lean.vx * dt;
        lean.y += lean.vy * dt;
      }
      syncAngles();
      aimWall(camera);
      const target = leaning ? project(pointer.x, pointer.y) : null;
      if (target) {
        if (!hover.placed) {
          hover.x = target.x;
          hover.y = target.y;
          hover.vx = 0;
          hover.vy = 0;
          hover.placed = true;
        }
        if (dt > 0) {
          hover.vx += (90 * (target.x - hover.x) - 18 * hover.vx) * dt;
          hover.vy += (90 * (target.y - hover.y) - 18 * hover.vy) * dt;
          hover.x += hover.vx * dt;
          hover.y += hover.vy * dt;
        }
      }
      const goal = target ? 1 : 0;
      hover.presence += (goal - hover.presence) * (1 - Math.exp(-dt / (goal > hover.presence ? 0.25 : 0.6)));
      if (!target && hover.presence < 0.001) hover.placed = false;
      state.since += dt;
      let split;
      if (gap !== undefined && SPLIT && state.shown && near(sight(axes, center, focal))) {
        if (state.step) split = state.step;
        else if (now - state.began >= gap) split = 0;
        else if (still) return;
        else split = 3;
      }
      if (!split) state.began = now;
      state.step = split < 2 ? split + 1 : 0;
      render(Math.min(0.05, state.since),flash,split);
      if (split === undefined || split === 2) state.since = 0;
    };
    const locate = event => {
      const rect = container.getBoundingClientRect();
      const x = (event.clientX-rect.left)*state.width/rect.width;
      const y = (event.clientY-rect.top)*state.height/rect.height;
      return { x, y, inside: x >= 0 && y >= 0 && x <= state.width && y <= state.height };
    };

    const onPointerMove = event => {
      const spot = locate(event);
      state.pointer.x = spot.x;
      state.pointer.y = spot.y;
      state.pointer.inside = spot.inside;

    };

    const onPointerDown = event => {
      const s = settings;
      if (!s.mouseInteraction || !s.burstOnClick || event.button !== 0 || reduce.matches || s.paused || !Number(canvas.style.opacity)) return;
      if (
        event.target instanceof Element &&
        event.target.closest('a, button, input, textarea, select, label, [role="button"]')
      )
        return;
      const spot = locate(event);
      if (!spot.inside||!axes) return;
      const point = project(spot.x, spot.y);
      if (!point) return;
      state.clicks.push({ x: point.x, y: point.y, start: state.clock });
      while (state.clicks.length > MAX_CLICKS) state.clicks.shift();

    };

    const onPointerLeave = () => {
      state.pointer.inside = false;

    };

    window.addEventListener('pointermove',onPointerMove,{passive:true});
    window.addEventListener('pointerdown',onPointerDown,{passive:true});
    document.documentElement.addEventListener('pointerleave',onPointerLeave);
    window.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')onPointerLeave()});
    frame.prepare=async()=>{
      while(!ready()&&!broken&&!gl.isContextLost())await new Promise(requestAnimationFrame);
      frame(performance.now(),1,null,{sweep:0});
    };
    return frame;
}
create.clickSeconds=CLICK_SECONDS;
return create;
})();
