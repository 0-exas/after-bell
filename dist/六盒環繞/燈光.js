// 電腦身上的燈。夜間主題從電腦課開始，由頁首的藍燈換成背後一道白光勾邊；正午主題全程用白棚的柔光。
// 白話說，機殼本來就是米白塑膠，之前被一盞很強的藍燈染藍。換掉那盞燈，材質才看得見。
// key 主光、fill 補光、sky 上下環境色、env 反光板的亮度、shell／keys 塑膠與鍵帽的粗糙度。from 是光從哪裡來 [右, 上, 前]。
const STUDIO={
 enter:[4.8,9],   // 夜間主題在頁面哪一段換燈，之前是頁首原本的燈
 night:{key:{color:'#ffffff',power:2.7,from:[4,6,-7]},fill:{color:'#c9d6f2',power:.66,from:[-5,4,7]},sky:['#aebbd6','#0a0c14',.16],env:.1,shell:.6,keys:.52,hue:.28,shafts:1,rim:.8,point:1,
  wall:'#050608',panels:[[-6,6,-8,9,2.4,'#ffffff',9],[9,4,-6,1.6,10,'#ffffff',7],[-9,1,6,1,8,'#c9d2e0',1.6]]},
 noon:{key:{color:'#fffaf2',power:2.1,from:[-4,8,5]},fill:{color:'#dfe8f5',power:.6,from:[7,3,3]},sky:['#ffffff','#a9a49a',.55],env:.09,shell:.6,keys:.52,hue:0,shafts:0,rim:.12,point:.5,
  wall:'#b9bcc0',panels:[[0,10,2,14,10,'#ffffff',3.4],[-10,3,4,3,14,'#ffffff',3.6],[10,2,2,2,12,'#ffffff',1.6]]}
};
// 會發光的特效在深底是「往上加亮」，在白底加不上去，改成「把墨印上去」。所有光效共用這個開關。
const LightInk={value:0,materials:new Set(),
 set(on){this.value=on?1:0;for(const m of this.materials)this.dress(m)},
 dress(m){
  const {T}=this;if(!T)return;
  m.userData.glow??={blending:m.blending,blendSrc:m.blendSrc,blendDst:m.blendDst,blendSrcAlpha:m.blendSrcAlpha,blendDstAlpha:m.blendDstAlpha,premultipliedAlpha:m.premultipliedAlpha};
  Object.assign(m,this.value?{blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor}:m.userData.glow);
 },
 // 沒有用共用寫法的光效從這裡接上：在最後一步把顏色換成墨。
 adopt(T,m,strength=1){
  this.T=T;this.materials.add(m);
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey?.(),weight=m.premultipliedAlpha?'1.':'min(1.,gl_FragColor.a)';
  m.customProgramCacheKey=()=>key+'/ink';
  m.onBeforeCompile=function(sh,r){
   prev?.call(this,sh,r);
   sh.uniforms.noon=LightInk;
   const end=sh.fragmentShader.lastIndexOf('}');
   sh.fragmentShader='uniform float noon;\n'+inkTone+sh.fragmentShader.slice(0,end)+`
    if(noon>.5)gl_FragColor=inked(gl_FragColor.rgb*${weight}*${strength.toFixed(2)});\n}`;
  };
  this.dress(m);m.needsUpdate=true;
 }
};
const inkTone=`vec4 inked(vec3 c){
  float m=max(c.r,max(c.g,c.b));if(m<=.0005)return vec4(0.);
  vec3 h=c/m;float a=1.-exp(-1.25*m);
  // 同一個色相壓深：藍光變深藍墨，白光變近黑的藍。
  vec3 ink=h*h*vec3(.10,.20,.74)+vec3(.015,.03,.09);
  return vec4(ink*a,a*.92);
 }\n`;
function createStage({T,scene,renderer}){
 const mix=(a,b,k)=>a+(b-a)*k,V=(...a)=>new T.Vector3(...a);
 const dirs=[],skies=[],points=[],shell=new Set(),keys=new Set();
 scene.traverse(o=>{
  if(o.isDirectionalLight)dirs.push(o);else if(o.isHemisphereLight)skies.push(o);else if(o.isPointLight)points.push(o);
  for(const m of [].concat(o.material||[]))if(m.roughness!==undefined){if(/Keytops/.test(m.name))keys.add(m);else if(/ABS|enclosure seam/.test(m.name))shell.add(m)}
 });
 const rough=new Map([...shell,...keys].map(m=>[m,m.roughness]));
 // 反光板只畫一次，存成環境反射。尺寸必須和頁首原本那張相同，不同時所有材質會重新編譯，第一次往下捲卡住 5 秒。
 const size=(scene.environment?.image?.height||128)/4;
 function reflect({wall,panels}){
  const room=new T.Scene();room.background=new T.Color(wall);
  for(const [x,y,z,w,h,color,power] of panels){
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide}));
   m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m);
  }
  const g=new T.PMREMGenerator(renderer),map=g.fromScene(room,.03,.1,60,{size}).texture;g.dispose();
  room.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});
  return map;
 }
 const looks={};
 for(const name of ['night','noon']){
  const s=STUDIO[name];
  looks[name]={...s,map:reflect(s),lamps:[s.key,s.fill].map(l=>({color:new T.Color(l.color),power:l.power,from:V(...l.from).normalize()})),sky:s.sky.slice(0,2).map(c=>new T.Color(c)),dome:s.sky[2]};
 }
 const aim=V(),way=V(),far=V();
 let kept=null;
 return {
  look(){return looks[LightInk.value?'noon':'night']},
  // 每一格先讓原本的燈照常算，再往目標燈光靠。畫完由 restore 還原，下一格從原值重新開始。
  light(k){
   if(kept||k<=0)return;
   const L=this.look();
   kept=[scene.environment,scene.environmentIntensity,dirs.map(d=>[d,d.color.clone(),d.intensity,d.position.clone()]),skies.map(s=>[s,s.color.clone(),s.groundColor.clone(),s.intensity]),points.map(p=>[p,p.intensity])];
   if(k<.5)scene.environmentIntensity*=1-2*k;
   else{scene.environment=L.map;scene.environmentIntensity=L.env*(2*k-1)}
   dirs.forEach((d,i)=>{
    const lamp=L.lamps[i];
    if(!lamp){d.intensity*=1-k;return}
    d.color.lerp(lamp.color,k);d.intensity=mix(d.intensity,lamp.power,k);
    d.target.getWorldPosition(aim);far.copy(d.position).sub(aim);
    const reach=far.length()||10;
    way.copy(far).normalize().lerp(lamp.from,k).normalize();
    d.position.copy(aim).addScaledVector(way,reach);d.updateMatrixWorld();
   });
   for(const s of skies){s.color.lerp(L.sky[0],k);s.groundColor.lerp(L.sky[1],k);s.intensity=mix(s.intensity,L.dome,k)}
   for(const p of points)p.intensity*=mix(1,L.point,k);
   for(const [m,r] of rough)m.roughness=mix(r,keys.has(m)?L.keys:L.shell,k);
  },
  restore(){
   if(!kept)return;
   const [map,power,d,s,p]=kept;kept=null;
   scene.environment=map;scene.environmentIntensity=power;
   for(const [o,c,i,at] of d){o.color.copy(c);o.intensity=i;o.position.copy(at)}
   for(const [o,c,g,i] of s){o.color.copy(c);o.groundColor.copy(g);o.intensity=i}
   for(const [o,i] of p)o.intensity=i;
   for(const [m,r] of rough)m.roughness=r;
  }
 };
}
