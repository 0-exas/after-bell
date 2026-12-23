// 鍵帽與印字原本一顆畫一次，一格要兩百多次，手機最吃力。這裡把同材質的鍵併成一個大零件一次畫完。
// 每顆鍵的下壓高度和發光照樣讀原本的鍵，畫面不變。原本的零件離開畫面，仍負責點擊判定。
function mergeKeys({T,scene,keys}){
 const light=!!window.Quality?.light;
 // 併掉的零件離開畫面，不再逐格走訪，點擊判定要用到的那一刻才算位置。
 // 不能只設成看不見：點擊只認看得見的零件，212～214 因此點鍵帽沒有反應。
 const spare=[];
 function rest(o){
  const cast=o.raycast,row=o.parent.children;
  row.splice(row.indexOf(o),1);
  o.raycast=function(...a){this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);cast.apply(this,a)};
 }
 const all=[...keys].filter(([name,k])=>name.startsWith('Key_')&&k.node.parent).map(([,k])=>k);
 if(!all.length)return;
 const board=all[0].node.parent,caps=all.filter(k=>k.node.parent===board);
 // 每顆鍵一組：下壓高度、發光程度。第 0 組留空，給不是鍵帽的零件。
 const state=new Float32Array((caps.length+1)*2),groups=new Map(),glow=caps.find(k=>k.cap)?.cap.emissive.clone()||new T.Color();
 board.updateWorldMatrix(true,true);
 const inverse=board.matrixWorld.clone().invert();
 caps.forEach((key,i)=>{
  key.node.traverse(o=>{
   if(!o.isMesh||!o.visible)return;
   const own=o.material===key.cap,id=own?'cap/'+o.material.name+key.base.getHexString():o.material.uuid;
   if(!groups.has(id))groups.set(id,{own,base:own&&key.base.clone(),items:[]});
   groups.get(id).items.push({o,slot:i+1});(key.spare??=[]).push(o);
  });
 });
 const point=new T.Vector3(),local=new T.Matrix4(),turn=new T.Matrix3(),batches=[];
 for(const {own,base,items} of groups.values()){
  const first=items[0].o,layout=Object.entries(first.geometry.attributes);
  const count=items.reduce((n,{o})=>n+o.geometry.attributes.position.count,0);
  const out=new T.BufferGeometry(),slots=new Float32Array(count),index=[];
  for(const [name,a] of layout)out.setAttribute(name,new T.BufferAttribute(new Float32Array(count*a.itemSize),a.itemSize));
  let start=0;
  for(const {o,slot} of items){
   const g=o.geometry,n=g.attributes.position.count;
   local.multiplyMatrices(inverse,o.matrixWorld);turn.getNormalMatrix(local);
   for(const [name] of layout){
    const from=g.attributes[name],to=out.attributes[name];if(!from)continue;
    for(let i=0;i<n;i++){
     if(name==='position'||name==='normal'){
      point.fromBufferAttribute(from,i);
      if(name==='position')point.applyMatrix4(local);else point.applyMatrix3(turn).normalize();
      to.setXYZ(start+i,point.x,point.y,point.z);
     }else for(let c=0;c<from.itemSize;c++)to.setComponent(start+i,c,from.getComponent(i,c));
    }
   }
   slots.fill(slot,start,start+n);
   const face=g.index,total=face?face.count:n,flip=local.determinant()<0;
   for(let i=0;i<total;i+=3){
    const v=[0,1,2].map(k=>start+(face?face.getX(i+k):i+k));
    index.push(v[0],v[flip?2:1],v[flip?1:2]);
   }
   start+=n;
  }
  out.setAttribute('keySlot',new T.BufferAttribute(slots,1));out.setIndex(index);out.computeBoundingSphere();out.boundingSphere.radius+=3;
  // 整組材質都換成同一支著色器，預熱時不必多編一支。
  for(const m of new Set(items.map(({o})=>o.material)))read(m,own,base);
  const mesh=new T.Mesh(out,first.material);
  mesh.name='合批'+(own?'鍵帽':'印字');mesh.renderOrder=first.renderOrder;mesh.receiveShadow=first.receiveShadow;mesh.castShadow=false;mesh.layers.mask=first.layers.mask;
  board.add(mesh);batches.push(mesh);
  for(const {o} of items){o.updateMatrix();spare.push(o)}
 }
 // 待機線框也是一顆鍵兩條。點醒前鍵帽不動，點醒後鍵盤線框是熄掉的，直接按原位併好。
 const wires=new Map(),owner=new Map();
 for(const k of caps)k.node.traverse(o=>owner.set(o.matrixWorld,o));
 scene.traverse(o=>{if(o.isLineSegments&&owner.has(o.matrix))wires.has(o.material)?wires.get(o.material).push(o):wires.set(o.material,[o])});
 for(const lines of wires.values()){
  const points=[],first=lines[0];
  for(const o of lines){
   const from=o.geometry.attributes.position;local.multiplyMatrices(inverse,o.matrix);
   for(let i=0;i<from.count;i++)points.push(...point.fromBufferAttribute(from,i).applyMatrix4(local).toArray());
  }
  const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(points,3));
  const mesh=new T.LineSegments(out,first.material);
  mesh.name='合批線框';mesh.matrixAutoUpdate=false;mesh.matrix=board.matrixWorld;mesh.renderOrder=first.renderOrder;mesh.onBeforeRender=first.onBeforeRender;
  first.parent.add(mesh);
  for(const o of lines){o.visible=false;if(light)o.updateMatrixWorld=o.updateWorldMatrix=()=>{}}
 }
 spare.forEach(rest);
 function read(m,own,base){
  const prev=m.onBeforeCompile,cache=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>cache+'/batch';
  m.onBeforeCompile=function(s,r){
   prev.call(this,s,r);
   Object.assign(s.uniforms,{keyState:{value:state},keyBase:{value:base||new T.Color()},keyGlow:{value:glow}});
   s.vertexShader=`attribute float keySlot;uniform vec2 keyState[${caps.length+1}];varying float keyCharge;\n`+
    s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 keyNow=keyState[int(keySlot+.5)];transformed.y+=keyNow.x;keyCharge=keyNow.y;');
   if(own)s.fragmentShader='varying float keyCharge;uniform vec3 keyBase,keyGlow;\n'+s.fragmentShader
    .replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( keyBase*(1.-.86*keyCharge), opacity );')
    .replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = keyGlow*2.9*keyCharge;');
  };
  m.needsUpdate=true;
 }
 const level=caps.map(k=>k.node.position.y);
 return {batches,sync(){
  for(let i=0;i<caps.length;i++){
   const k=caps[i];
   state[2*i+2]=k.node.position.y-level[i];
   // 發光寫在鍵帽材質上，讀實際用到的那個值。
   state[2*i+3]=k.cap?k.cap.emissiveIntensity/2.9:0;
  }
 }};
}
