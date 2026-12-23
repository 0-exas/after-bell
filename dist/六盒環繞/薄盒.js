// 取自 164 與 167，只保留單片實體和棚光。
function makeCases({T,scene,camera,rigs,renderer}){
const root=new T.Group(); scene.add(root);
  const make = (parent, geo, mat, x = 0, y = 0, z = 0) => {
    let o = new T.Mesh(geo, mat);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const lampRig = () => {
    const room = new T.Scene();
    room.background = new T.Color(0x111833);
    const lamp = (x, y, z, w, h, col, power, angle) => {
      const l = make(
        room,
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({
          color: new T.Color(col).multiplyScalar(power),
          side: T.DoubleSide,
        }),
        x,
        y,
        z,
      );
      l.lookAt(0, 0, 0);
      l.rotateZ(angle);
    };
    lamp(0, 7, 2, 15, 2.7, 0xe4f5ff, 6, 0.18);
    lamp(-6, 1, 3, 1.8, 12, 0xc5dbff, 9, -0.5);
    lamp(7, -1, 0, 2, 12, 0x4765ff, 8, 0.1);
    lamp(0, -4, 6, 18, 0.35, 0x899aff, 5, 0.1);
    lamp(3, 2, 7, 1.3, 14, 0xfff8ef, 4, 0.65);
    lamp(-1, 1, -3, 5, 3, 0x7494ff, 3, 0.25);
    const gen = new T.PMREMGenerator(renderer),
      target = gen.fromScene(room, 0.012, 0.1, 50);
    gen.dispose();
    return target.texture;
  };
  const env = lampRig();
  const surface = (color, metalness, roughness, spec = {}) =>
    new T.MeshPhysicalMaterial({
      color,
      metalness,
      roughness,
      envMap: env,
      envMapIntensity: 1.1,
      ...spec,
    });
  const cache = new Map();
  const baseMat = surface(0x101323, 0.16, 0.28),
    dark = surface(0x172644, 0.48, 0.2),
    polished = surface(0xb9c5de, 0.82, 0.16, { envMapIntensity: 0.36 });
  const glass = surface(0x99a9cc, 0.08, 0.11, {
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    clearcoat: 0.65,
    ior: 1.55,
    envMapIntensity: 0.64,
  });
  const pane = surface(0xb2ceff, 0.0, 0.06, {
    transparent: true,
    opacity: 0.035,
    depthWrite: false,
    clearcoat: 0.7,
    clearcoatRoughness: 0.05,
    ior: 1.55,
    envMapIntensity: 0.54,
  });
  const lip = surface(0x94a1b2, 0.44, 0.16, {
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    clearcoat: 0.96,
    envMapIntensity: 0.55,
  });
  const silver = surface(0xced9f6, 0.86, 0.24, {
    iridescence: 1,
    iridescenceIOR: 1.45,
    iridescenceThicknessRange: [160, 550],
    envMapIntensity: 0.4,
  });
  // 刻紋沿著圓周，反射方向和刻紋法線決定不同波長的反光。
  silver.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec2 discXY;varying vec3 discR;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ndiscXY=position.xy;discR=normalize(mat3(modelViewMatrix)*vec3(normalize(position.xy),0.));",
      );
    shader.fragmentShader =
      "varying vec2 discXY;varying vec3 discR;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
 vec3 eye=normalize(vViewPosition),r=normalize(discR);
 vec3 refl=reflect(-eye,normal);
 vec3 stripe=vec3(0.);
 for(int k=0;k<3;k++){
 float nm=0.4+float(k)*.104;
 vec3 ray=normalize(refl+nm*r*.84);
 vec3 ray2=normalize(refl-nm*r*.84);
 vec3 first=getIBLRadiance(eye,normalize(eye+ray),.18);
 vec3 second=getIBLRadiance(eye,normalize(eye+ray2),.18);
 stripe[2-k]=(first+second)[2-k];
 }
 outgoingLight=outgoingLight*.51+.66*stripe;
 #include <opaque_fragment>`,
      );
  };
  function rounded(w, h, r) {
    const s = new T.Shape(),
      x = w / 2,
      y = h / 2;
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r);
    s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y);
    s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  }
  // 手機上光碟盒很小，圓角與圓環少切幾段。
  const lite = !!window.Quality?.light;
  function bevel(w, h, d, r = 0.45, b = 0.16, wall = 0) {
    const k = [w, h, d, r, b, wall].join(",");
    if (!cache.has(k)) {
      const sh = rounded(w - 2 * b, h - 2 * b, r);
      if (wall)
        sh.holes.push(
          rounded(
            w - 2 * wall + 2 * b,
            h - 2 * wall + 2 * b,
            Math.max(0.1, r - wall),
          ),
        );
      const geo = new T.ExtrudeGeometry(sh, {
        depth: Math.max(0.01, d - 2 * b),
        bevelEnabled: true,
        bevelThickness: b,
        bevelSize: b,
        bevelSegments: lite ? 1 : 3,
        curveSegments: lite ? 2 : 4,
      });
      geo.center();
      cache.set(k, geo);
    }
    return cache.get(k);
  }
  const box = (g, m, x, y, z, ...a) => make(g, bevel(...a), m, x, y, z);
  const ring = (g, m, ri, ro, z, x = 7) =>
    make(g, new T.RingGeometry(ri, ro, lite ? 76 : 152), m, x, 0, z);
  const coverLoader = new T.TextureLoader();
  function cdCase(i, print = true) {
    const tray = new T.Group(),
      hinge = new T.Group(),
      lid = new T.Group();
    root.add(tray);
    tray.add(hinge);
    hinge.position.set(-55, 0, 2.5);
    hinge.add(lid);
    lid.position.set(55, 0, -2.5);
    box(tray, glass, 0, 0, -4.55, 142, 125, 0.9, 1.6, 0.26);
    box(tray, lip, 0, 0, -2.6, 142, 125, 4.8, 1.6, 0.32, 1.32);
    box(tray, glass, 0, 0, -1.7, 139, 121, 2.3, 1, 0.24, 0.95);
    box(tray, glass, 7, 0, -3.2, 123, 121, 1.4, 1.6, 0.36);
    box(tray, baseMat, -62.5, 0, -0.4, 14, 121, 7.6, 1.1, 0.42);
    for (let k = 0; k < 21; k++)
      box(
        tray,
        k % 2 ? dark : polished,
        -68.6 + k * 0.595,
        0,
        3.5,
        0.28,
        119,
        0.62,
        0.055,
        0.065,
      );
    for (let s of [-1, 1]) {
      box(tray, dark, -69.75, 0, -0.1, 1, 120.8, 7.2, 0.4, 0.2);
      box(tray, lip, -62.5, s * 57, 3.9, 15.5, 7.9, 1.6, 0.8, 0.36);
      box(tray, glass, 69.8, s * 32, 1, 1, 43, 3.3, 0.44, 0.21);
      box(tray, glass, 7, s * 60.7, -0.6, 119, 1, 4, 0.42, 0.18);
      const axle = make(
        tray,
        new T.CylinderGeometry(1.62, 1.62, 5, lite ? 12 : 24),
        polished,
        -55,
        s * 59,
        2.5,
      );
      box(lid, lip, -55, s * 60.4, 2.55, 14, 3.5, 4.1, 1.6, 0.55);
      for (const x of [-34, 48]) {
        box(lid, glass, x, 58 * s, 2.4, 12, 4, 1.5, 1.65, 0.32);
        box(lid, lip, x, 57.1 * s, 2.2, 9.2, 0.94, 1.7, 0.2, 0.19);
      }
      for (let k = 0; k < 7; k++)
        box(lid, lip, 69.4, s * (14 + k * 0.93), 2, 1.8, 0.46, 3.3, 0.16, 0.09);
    }
    for (let y of [-38, 38])
      for (let x of [-38, 38]) {
        const clip = make(
          tray,
          new T.TorusGeometry(13, 1.1, lite ? 5 : 9, lite ? 20 : 40, Math.PI * 0.81),
          glass,
          x + 7,
          y,
          -1.3,
        );
        clip.rotation.z = Math.atan2(y, x) - 1.26;
      }
    make(tray, new T.TorusGeometry(60, 0.83, lite ? 5 : 10, lite ? 76 : 152), lip, 7, 0, -1.2);
    const disc = new T.Group();
    tray.add(disc);
    disc.position.x=7;
    Object.assign(tray.userData,{disc,hinge,lid});
    ring(disc, glass, 7.55, 60, -0.9,0);
    ring(disc, silver, 16.3, 59.5, -0.45,0);
    ring(disc, polished, 59, 59.7, -0.3,0);
    ring(disc, lip, 15.8, 16.4, -0.3,0);
    ring(disc, glass, 7.5, 15.8, -0.3,0);
    ring(disc, polished, 10.2, 10.7, -0.2,0);
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      box(
        tray,
        lip,
        7 + 6.7 * Math.cos(a),
        6.7 * Math.sin(a),
        -0.2,
        2.5,
        1.66,
        4,
        0.43,
        0.25,
      ).rotation.z = a;
    }
    // 紙封僅存印刷內容。外蓋的高光由立體表面反射棚燈。
    const tex = coverLoader.load(GameArchive.covers[GameArchive.games[i].key], () => {
      window.dispatchEvent(new Event('scorechange'));
    });
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 12;
    const paper = new T.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      roughness: 0.82,
      metalness: 0,
      envMap: env,
      envMapIntensity: i === 0 ? 0.68 : 0.29,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: i === 0 ? 0.3 : 0.12,
      side: T.DoubleSide,
    });
    // 手機的畫布較小，封面改取大半級的縮圖，圖樣才不會先被縮糊。
    if (lite) {
      paper.customProgramCacheKey = () => "cover-crisp";
      paper.onBeforeCompile = (sh) => {
        const crisp = (name) => T.ShaderChunk[name].replace(/(v\w+Uv) \)/, "$1, -0.6 )");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <map_fragment>", crisp("map_fragment"))
          .replace("#include <emissivemap_fragment>", crisp("emissivemap_fragment"));
      };
    }
    if (print) {
      box(lid, baseMat, 7, 0, 2, 121, 118.8, 0.55, 0.3, 0.1);
      make(lid, new T.PlaneGeometry(120.7, 118.6), paper, 7, 0, 2.4);
    } else {
      const face = ring(tray, paper, 16.5, 49, -0.1);
      const uv = face.geometry.attributes.uv,
        xyz = face.geometry.attributes.position;
      for (let j = 0; j < uv.count; j++)
        uv.setXY(j, xyz.getX(j) / 120 + 0.5, xyz.getY(j) / 120 + 0.34);
    }
    box(lid, glass, 7.9, 0, 2.1, 125.6, 124.8, 5.2, 1.6, 0.45, 1.8);
    box(lid, lip, 7.9, 0, 4.32, 125.6, 124.8, 1.15, 1.38, 0.23, 1.02);
    box(lid, pane, 7.9, 0, 4.35, 124, 123.5, 1, 1.1, 0.22);
    box(lid, lip, -54, 0, 3.8, 1.24, 121, 2, 0.35, 0.21);
    return { tray, lid, hinge };
  }
      const rim = surface(0xe0ebff, 0.57, 0.15, {
        clearcoat: 0.9,
        envMapIntensity: 0.48,
      });
      const crystal = surface(0xe3f4ff, 0.04, 0.1, {
        transparent: true,
        opacity: 0.19,
        depthWrite: false,
        clearcoat: 0.82,
        envMapIntensity: 0.52,
      });
      lip.opacity = 0.48;
      glass.opacity = 0.11;
      glass.clearcoat = 0.23;
      lip.roughness = 0.12;
      const hub = surface(0xb2c3ed, 0.55, 0.18, {
        envMapIntensity: 0.53,
        clearcoat: 1,
      });
      function original(i) {
        const { tray, lid } = cdCase(i, true);
        // 保留明暗交替的雙層薄邊。短壓片夾在封套前，盤托不超過盒蓋。
        for (const s of [-1, 1]) {
          box(lid, crystal, 7, s * 61.4, 4.86, 118, 0.82, 0.65, 0.17, 0.15);
          box(tray, rim, 0, s * 61.75, -3.82, 133, 0.38, 0.72, 0.12, 0.12);
          box(tray, glass, s * 70.75, 0, -2.09, 0.67, 112, 4, 0.18, 0.14);
          for (const x of [-33, 48]) {
            const arc = make(
              lid,
              new T.TorusGeometry(5.1, 0.52, lite ? 5 : 8, lite ? 14 : 32, Math.PI),
              crystal,
              x,
              58.68 * s,
              3.6,
            );
            arc.rotation.z = s > 0 ? Math.PI : 0;
            box(lid, glass, x, s * 58.65, 3.55, 10, 0.8, 0.55, 0.15, 0.11);
          }
          box(tray, crystal, -62, 57.7 * s, 4.94, 14.6, 6.4, 0.47, 0.37, 0.15);
          box(tray, polished, -56, 57.7 * s, 4.99, 0.64, 6, 0.35, 0.1, 0.1);
        }
        for (let j = 0; j < 16; j++) {
          const a = (j * Math.PI) / 8;
          box(
            tray,
            hub,
            7 + 7.53 * Math.cos(a),
            7.53 * Math.sin(a),
            1.76,
            1.85,
            1.34,
            0.74,
            0.26,
            0.19,
          ).rotation.z = a;
        }
        for (const [r, z] of [
          [11.4, 0.11],
          [14.65, 0.08],
          [59.76, -0.14],
        ])
          make(tray, new T.TorusGeometry(r, 0.145, lite ? 4 : 8, lite ? 62 : 124), rim, 7, 0, z);
        return tray;
      }
// 同一組裡材質相同的零件先併成一塊，六盒共用。一盒約 150 個零件各畫一次，併完只剩二十來次，形狀與材質不變。
// 盤片、盒蓋、盒底仍各自成組，開盒的動作照舊。封面每盒不同，不併。
const joined=new Map();
function join(group,path){
  for(const [i,child] of [...group.children].entries())if(!child.isMesh)join(child,path+'/'+i);
  const sets=new Map();
  for(const o of group.children)if(o.isMesh&&!o.material.map){
    if(!sets.has(o.material))sets.set(o.material,[]);
    sets.get(o.material).push(o);
  }
  let k=0;
  for(const [material,list] of sets){
    const key=path+':'+k++;
    if(!joined.has(key)){
      // 由後往前排，半透明件疊起來的順序和分開畫時相同。
      list.sort((a,b)=>a.position.z-b.position.z);
      const parts=list.map(o=>{o.updateMatrix();const g=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone());return g.applyMatrix4(o.matrix)});
      const total=parts.reduce((n,g)=>n+g.attributes.position.count,0),geo=new T.BufferGeometry();
      for(const [name,size] of [['position',3],['normal',3],['uv',2]]){
        const data=new Float32Array(total*size);let at=0;
        for(const g of parts){data.set(g.attributes[name].array,at);at+=g.attributes[name].array.length}
        geo.setAttribute(name,new T.BufferAttribute(data,size));
      }
      parts.forEach(g=>g.dispose());geo.computeBoundingSphere();joined.set(key,geo);
    }
    list.forEach(o=>o.removeFromParent());
    const mesh=new T.Mesh(joined.get(key),material);
    mesh.matrixAutoUpdate=false;group.add(mesh);
  }
}
const cases=Array.from({length:6},(_,i)=>original(i));
if(lite)batch(cases);else cases.forEach(g=>join(g,''));
return cases;
// 手機：六盒形狀完全相同，全部併成四個大零件，一次畫完六盒。盒蓋、盤片、盒底各自的動作照樣逐格讀原本的分組。
// 封面每盒不同，仍各畫一次。點選盒子改用一塊看不見的長方體判定。
function batch(list){
  const mats=[],bins={plain:[],coat:[],disc:[],clear:[]},{lid,disc}=list[0].userData,parts=[list[0],lid,disc];
  const kindOf=m=>m===silver?'disc':m.transparent?'clear':m.clearcoat?'coat':'plain';
  // 半透明件由盒底往盒蓋疊，同一組裡由後往前。
  for(const k of [1,2,0]){
    const own=parts[k].children.filter(o=>o.isMesh&&!o.material.map),order=[...new Set(own.map(o=>o.material))];
    own.sort((a,b)=>order.indexOf(a.material)-order.indexOf(b.material)||a.position.z-b.position.z);
    for(const o of own){if(!mats.includes(o.material))mats.push(o.material);bins[kindOf(o.material)].push([o,k,mats.indexOf(o.material)])}
  }
  for(const g of list)for(const group of [g,g.userData.lid,g.userData.disc])for(const o of [...group.children])if(o.isMesh&&!o.material.map)o.removeFromParent();
  const touch=new T.MeshBasicMaterial({visible:false}),shape=new T.BoxGeometry(142,125,10);
  for(const g of list)g.add(new T.Mesh(shape,touch));
  const pose=new Float32Array(18*16),look=new Float32Array(mats.length*12);
  mats.forEach((m,i)=>look.set([m.color.r,m.color.g,m.color.b,m.opacity,m.metalness,m.roughness,m.envMapIntensity,m.ior,m.clearcoat,m.clearcoatRoughness,0,0],12*i));
  const one=new T.Matrix4(),sphere=new T.Sphere(),frustum=new T.Frustum(),seen=[],at=new T.Vector3();
  // 每次畫之前挑出看得見的盒子，由遠到近排好。同一格裡近景虛化也會用這裡單獨畫一盒。
  // primed：載入時先畫一次縮成一點的盒子，顯示卡提前備好材質，第一次捲到選片才不會停一下。
  let stamp=null,shown=0,primed=false;
  function sort(camera){
    seen.length=0;
    frustum.setFromProjectionMatrix(one.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const g of list){
      if(!g.visible)continue;
      at.setFromMatrixPosition(g.matrixWorld);sphere.center.copy(at);sphere.radius=9.6;
      if(frustum.intersectsSphere(sphere))seen.push([at.applyMatrix4(camera.matrixWorldInverse).z,g]);
    }
    seen.sort((a,b)=>a[0]-b[0]);
    seen.forEach(([,g],i)=>[g,g.userData.lid,g.userData.disc].forEach((o,k)=>o.matrixWorld.toArray(pose,16*(3*i+k))));
    return seen.length;
  }
  const meshes=Object.entries(bins).map(([name,items])=>{
    const geo=new T.InstancedBufferGeometry(),flat=items.map(([o])=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();return g.applyMatrix4(o.matrix)});
    const total=flat.reduce((n,g)=>n+g.attributes.position.count,0);
    for(const key of ['position','normal']){const data=new Float32Array(total*3);let n=0;for(const g of flat){data.set(g.attributes[key].array,n);n+=g.attributes[key].array.length}geo.setAttribute(key,new T.BufferAttribute(data,3))}
    const slot=new Uint8Array(total*4);let n=0;
    flat.forEach((g,i)=>{const end=n+g.attributes.position.count;for(;n<end;n++){slot[4*n]=items[i][1];slot[4*n+1]=items[i][2]}g.dispose()});
    geo.setAttribute('caseSlot',new T.BufferAttribute(slot,4));
    const from=items[0][0].material,m=from.clone(),first=from===silver?silver.onBeforeCompile:null;
    if(name==='clear')m.clearcoat=1;
    m.customProgramCacheKey=()=>'case-'+name;
    m.onBeforeCompile=sh=>{
      first?.(sh);
      Object.assign(sh.uniforms,{casePose:{value:pose},caseLook:{value:look}});
      sh.vertexShader=`attribute vec4 caseSlot;uniform mat4 casePose[18];uniform vec4 caseLook[${mats.length*3}];flat varying vec4 caseInk,caseSkin,caseCoat;\n`+sh.vertexShader
        .replace('#include <beginnormal_vertex>','mat4 caseBody=casePose[3*gl_InstanceID+int(caseSlot.x+.5)];\n#include <beginnormal_vertex>\nobjectNormal=mat3(caseBody)*objectNormal;')
        .replace('discR=normalize(mat3(modelViewMatrix)*','discR=normalize(mat3(modelViewMatrix)*mat3(caseBody)*')
        .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=(caseBody*vec4(transformed,1.)).xyz;int caseKind=3*int(caseSlot.y+.5);caseInk=caseLook[caseKind];caseSkin=caseLook[caseKind+1];caseCoat=caseLook[caseKind+2];');
      sh.fragmentShader='flat varying vec4 caseInk,caseSkin,caseCoat;\n'+sh.fragmentShader
        .replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = caseInk;')
        .replace('#include <metalnessmap_fragment>','float metalnessFactor=caseSkin.x;').replace('#include <roughnessmap_fragment>','float roughnessFactor=caseSkin.y;')
        .replace('#include <envmap_common_pars_fragment>','#include <envmap_common_pars_fragment>\n#define envMapIntensity caseSkin.z')
        .replace('#include <lights_physical_fragment>',T.ShaderChunk.lights_physical_fragment.replace('material.ior = ior;','material.ior = caseSkin.w;')
          .replace('material.clearcoat = clearcoat;','material.clearcoat = caseCoat.x;').replace('material.clearcoatRoughness = clearcoatRoughness;','material.clearcoatRoughness = caseCoat.y;'));
    };
    const mesh=new T.Mesh(geo,m);
    mesh.name='合批光碟盒';mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.raycast=()=>{};
    mesh.onBeforeRender=(r,s,camera)=>{if(primed){geo.instanceCount=1;return}const key=camera.uuid+r.info.render.frame+list.map(g=>+g.visible).join('');if(key!==stamp){stamp=key;shown=sort(camera)}geo.instanceCount=shown};
    root.add(mesh);return mesh;
  });
  // 玻璃裁切與近景虛化要認得這幾個零件。
  list.batch={traverse(f){meshes.forEach(f)},show(on,prime=false){primed=prime;for(const m of meshes)m.visible=on||prime}};
}
}
