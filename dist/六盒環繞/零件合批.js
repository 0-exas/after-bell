// 只有手機用。電腦由一百多個零件組成，原本一件畫一次，一格要一百五十次，影子再畫一輪。
// 這裡把寫法相同的零件併成幾個大零件，一次畫完。每個零件的位置、顏色、粗糙度照樣逐格讀原本的那一件，動作與外觀不變。
// 白話說，原本是一箱一箱分開搬，現在同一路線的併成一車。原本的零件收在旁邊，仍負責點擊判定。
(() => {
 if (!window.Quality?.light) return;
 const PART = 'partBody(partSlot.x)';
 function setup(ctx) {
  const { T, scene, renderer, rigs } = ctx;
  const Keyboard = rigs.get('KeyboardPivot'), all = [...rigs.values()].flatMap(r => r.meshes.map(o => ({ o, board: r === Keyboard })));
  // 每一格 0 號留給沒有併進來的零件。
  const nodes = [null], slotOf = node => { let i = nodes.indexOf(node); if (i < 0) i = nodes.push(node) - 1; return i; };
  const same = m => m.elements.every((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) < 1e-7);
  const bodyOf = o => (o.updateMatrix(), same(o.matrix) && o.parent ? o.parent : o);
  const plain = m => m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.transparent && !m.userData.lamp && !m.map && !m.normalMap && !m.emissiveMap && m.side === T.DoubleSide;
  const mine = all.filter(({ o }) => o.visible && o.geometry.index && !o.children.length && plain(o.material) && o.geometry.attributes.scanPath);
  const casts = all.filter(({ o }) => o.visible && o.geometry.index && o.castShadow && o.name !== 'Screen');
  if (!mine.length) return;

  // 所有頂點放進同一份資料，每一組只記住自己要畫哪一段。
  const list = [...new Set([...mine, ...casts].map(e => e.o))], start = new Map(), looks = [], lookOf = m => { let i = looks.indexOf(m); if (i < 0) i = looks.push(m) - 1; return i; };
  let total = 0; for (const o of list) { start.set(o, total); total += o.geometry.attributes.position.count; }
  const data = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3), scanPath: new Float32Array(total * 4), follower: new Float32Array(total), partSlot: new Uint8Array(total * 4) };
  const size = { position: 3, normal: 3, scanPath: 4, follower: 1, partSlot: 4 };
  const flipped = new Set();
  for (const o of list) {
   const at = start.get(o), g = o.geometry.attributes, n = g.position.count, body = slotOf(bodyOf(o)), look = plain(o.material) ? lookOf(o.material) : 0;
   for (const name of ['position', 'normal', 'scanPath', 'follower']) {
    const a = g[name], s = size[name]; if (!a) continue;
    for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) data[name][(at + i) * s + c] = a.getComponent(i, c);
   }
   for (let i = at; i < at + n; i++) { data.partSlot[4 * i] = body; data.partSlot[4 * i + 1] = look; }
   if (o.matrixWorld.determinant() < 0) flipped.add(o);
  }
  const shared = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, new T.BufferAttribute(v, size[k])]));
  const index = [], pieces = new Map(), chunk = items => {
   const from = index.length;
   for (const { o } of items) {
    const f = o.geometry.index, at = start.get(o), turn = flipped.has(o);
    const own = new Uint32Array(f.count);
    for (let i = 0; i < f.count; i += 3) { own[i] = at + f.getX(i); own[i + 1] = at + f.getX(i + (turn ? 2 : 1)); own[i + 2] = at + f.getX(i + (turn ? 1 : 2)); }
    pieces.set(o, own); for (const v of own) index.push(v);
   }
   return [from, index.length - from];
  };

  // 分組：著色器寫法相同、同樣先後的併在一起。鍵盤排在機身前面，發光刻字另有一組。
  const groups = new Map();
  for (const e of mine) {
   const m = e.o.material, kind = m.customProgramCacheKey().replace(/\/(river|relay|batch)/g, ''), legend = e.board && /legend/i.test(m.name);
   const id = [kind, e.board, legend, e.o.renderOrder].join('|');
   if (!groups.has(id)) groups.set(id, []);
   groups.get(id).push(e);
  }
  // 半透明的段落看得出誰先畫。原本照材質編號：電線、機身、螢幕。併好的零件排回同樣的先後。
  const turnOf = items => items.reduce((n, e) => n + e.o.material.id, 0) / items.length;
  const ranges = [...groups.values()].sort((a, b) => turnOf(a) - turnOf(b)).map(items => (items.sort((a, b) => a.o.material.id - b.o.material.id), [items, chunk(items)]));
  const dark = [true, false].map(board => casts.filter(e => e.board === board)).filter(items => items.length).map(items => [items, chunk(items)]);
  const faces = new T.BufferAttribute(new Uint32Array(index), 1);
  const wires = lines();
  // 所有零件的位置與材質寫在一張一列高的資料圖裡，由著色器查表。
  // 不能用一般的著色器變數傳：要九百多個，iPhone 上限約一千，規格只保證 256 個，超過整台會畫不出來。
  const table = new Float32Array(nodes.length * 16 + looks.length * 8), sent = new Float32Array(table.length), pose = table.subarray(0, nodes.length * 16), skin = table.subarray(pose.length);
  const sheet = { value: new T.DataTexture(table, table.length / 4, 1, T.RGBAFormat, T.FloatType) };
  const head = `attribute vec4 partSlot;uniform highp sampler2D partSheet;
vec4 partRow(int i){return texelFetch(partSheet,ivec2(i,0),0);}
mat4 partBody(float slot){int i=4*int(slot+.5);return mat4(partRow(i),partRow(i+1),partRow(i+2),partRow(i+3));}
`;
  new T.Matrix4().toArray(pose, 0);
  const put = (mesh, order = 0) => { mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.raycast = () => {}; scene.add(mesh); return mesh; };
  function cut([from, count], names) {
   const g = new T.BufferGeometry(); for (const n of names) g.setAttribute(n, shared[n]);
   g.setIndex(faces); g.setDrawRange(from, count); return g;
  }

  const blend = ['blending', 'blendSrc', 'blendDst', 'blendSrcAlpha', 'blendDstAlpha', 'depthWrite', 'depthTest', 'colorWrite', 'visible'];
  const bodies = ranges.map(([items, range], turn) => {
   // 挑一個寫法最單純的當代表，顏色與質感改從表裡讀。
   const rank = m => (items[0].board ? 0 : /river/.test(m.customProgramCacheKey()) ? 2 : 0) + (/batch/.test(m.customProgramCacheKey()) ? 1 : 0);
   const from = items.map(e => e.o.material).sort((a, b) => rank(a) - rank(b))[0], m = from.clone(), key = from.customProgramCacheKey();
   m.name = '合批 ' + from.name; m.onBeforeRender = from.onBeforeRender; m.customProgramCacheKey = () => key + '/parts';
   m.onBeforeCompile = function (s, r) {
    from.onBeforeCompile.call(this, s, r);
    s.uniforms.partSheet = sheet;
    s.vertexShader = head + 'flat varying vec4 partSkin,partGlow;\n' + s.vertexShader
     .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nmat4 partPose=${PART};objectNormal=mat3(partPose)*objectNormal;`)
     .replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed=(partPose*vec4(transformed,1.)).xyz;int partKind=${nodes.length * 4}+2*int(partSlot.y+.5);partSkin=partRow(partKind);partGlow=partRow(partKind+1);`);
    s.fragmentShader = 'flat varying vec4 partSkin,partGlow;\n' + s.fragmentShader
     .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( partSkin.rgb, opacity );')
     .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = partGlow.rgb;')
     .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = partSkin.a;')
     .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = partGlow.a;');
   };
   const mesh = put(new T.Mesh(cut(range, ['position', 'normal', 'scanPath', 'follower', 'partSlot']), m), items[0].o.renderOrder - .001 + turn * 1e-5);
   mesh.name = '合批機身'; mesh.receiveShadow = true;
   return { mesh, m, from, items, range, order: '' };
  });

  // 影子只需要外形，機身與鍵盤各畫一次。只在畫影子的那一刻出現。
  const caster = dark.map(([items, range]) => {
   const from = items[0].o.customDepthMaterial, m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
   m.customProgramCacheKey = () => 'parts-shadow' + (from ? '/thin' : '');
   m.onBeforeCompile = function (s, r) {
    from?.onBeforeCompile.call(this, s, r); s.uniforms.partSheet = sheet;
    s.vertexShader = head + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed=(${PART}*vec4(transformed,1.)).xyz;`);
   };
   const mesh = put(new T.Mesh(cut(range, ['position', 'normal', 'partSlot']), new T.MeshBasicMaterial({ side: T.DoubleSide })));
   mesh.name = '合批影子'; mesh.customDepthMaterial = m; mesh.castShadow = true; mesh.visible = false; scene.remove(mesh); mesh.updateMatrixWorld(true);
   return { mesh, items };
  });
  const top = (n => { while (n.parent !== scene) n = n.parent; return n; })(Keyboard.node), screen = all.find(({ o }) => o.name === 'Screen')?.o;
  const paint = renderer.shadowMap.render, cast = new T.Object3D();
  renderer.shadowMap.render = function (lights, from, camera) {
   if (from !== scene) return paint.call(this, lights, from, camera);
   cast.children = [...scene.children.filter(o => o !== top && o.visible), ...(screen ? [screen] : []), ...caster.map(c => c.mesh)];
   for (const c of caster) c.mesh.visible = c.items[0].o.castShadow && c.items[0].o.visible;
   paint.call(this, lights, cast, camera);
   for (const c of caster) c.mesh.visible = false;
   cast.children = [];
  };

  // 待機與透視時的線框，原本一件兩條。
  function lines() {
   const owner = new Map(), sets = new Map();
   scene.traverse(o => owner.set(o.matrixWorld, o));
   scene.traverse(o => { if (o.isLineSegments && o.visible && !o.matrixAutoUpdate && owner.has(o.matrix) && o.name !== '合批線框') sets.has(o.material) ? sets.get(o.material).push(o) : sets.set(o.material, [o]); });
   return [...sets].map(([material, items]) => {
    const count = items.reduce((n, o) => n + o.geometry.attributes.position.count, 0), at = new Float32Array(count * 3), slot = new Uint8Array(count * 4);
    let n = 0;
    for (const o of items) {
     const p = o.geometry.attributes.position, body = slotOf(bodyOf(owner.get(o.matrix)));
     at.set(p.array.subarray(0, p.count * 3), n * 3); for (let i = n; i < n + p.count; i++) slot[4 * i] = body; n += p.count;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('partSlot', new T.BufferAttribute(slot, 4));
    return { material, items, g };
   });
  }
  for (const { material, items, g } of wires) {
   material.uniforms.partSheet = sheet;
   material.vertexShader = head + material.vertexShader.replaceAll('vec4(position,1.)', `(${PART}*vec4(position,1.))`); material.needsUpdate = true;
   const first = items[0], mesh = new T.LineSegments(g, material), home = first.parent;
   mesh.name = '合批線框'; mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.renderOrder = first.renderOrder; mesh.onBeforeRender = first.onBeforeRender;
   for (const o of items) o.removeFromParent(); home.add(mesh);
  }

  for (const o of scene.children) if (/Cable$/.test(o.name) && o.isMesh) o.renderOrder = -.002;

  // 原本的零件離開畫面，不再逐格走訪。點擊判定仍用得到它們。
  const parked = mine.map(({ o }) => ({ o, still: same(o.matrix) }));
  for (const { o } of parked) o.parent.children.splice(o.parent.children.indexOf(o), 1);
  const place = ({ o, still }) => { if (still) o.matrixWorld.copy(o.parent.matrixWorld); else { o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); } };

  // 半透明時近的先畫，遮住後面的內部零件。不透明的時候先後看不出來，不必排。
  const eye = new T.Matrix4(), point = new T.Vector4();
  function arrange(camera) {
   eye.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
   for (const g of bodies) {
    if (!g.mesh.visible || g.items[0].board) continue;
    const row = g.items.map(({ o }) => [o.material.id, point.setFromMatrixPosition(o.matrixWorld).applyMatrix4(eye).z, o]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), order = row.map(r => r[2].id).join();
    if (order === g.order) continue;
    g.order = order; let at = g.range[0];
    for (const [, , o] of row) { const own = pieces.get(o); faces.array.set(own, at); at += own.length; }
    faces.addUpdateRange(...g.range); faces.needsUpdate = true; window.PartBatch.sorts++;
   }
  }
  const before = scene.onBeforeRender;
  scene.onBeforeRender = function (r, s, camera, ...rest) {
   before.call(this, r, s, camera, ...rest);
   parked.forEach(place);
   for (let i = 1; i < nodes.length; i++) nodes[i].matrixWorld.toArray(pose, 16 * i);
   looks.forEach((m, i) => { const k = 8 * i; m.color.toArray(skin, k); skin[k + 3] = m.roughness; const e = m.emissive, p = m.emissiveIntensity; skin[k + 4] = e.r * p; skin[k + 5] = e.g * p; skin[k + 6] = e.b * p; skin[k + 7] = m.metalness; });
   // 停著沒動就不重送。
   if (table.some((v, i) => v !== sent[i])) { sent.set(table); sheet.value.needsUpdate = true; }
   for (const { mesh, m, from, items } of bodies) { mesh.visible = items[0].o.visible; for (const k of blend) m[k] = from[k]; }
   if (ctx.ghost > 0 && ctx.vanish < .999) arrange(camera);
  };
  window.PartBatch = { bodies, caster, wires, nodes, looks, sorts: 0 };
 }
 (window.MeadowActorExtensions ||= []).push(setup);
})();
