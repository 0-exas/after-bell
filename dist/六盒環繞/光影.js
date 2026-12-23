// 放學前的窗光。頁首的頂光往下捲就斜成一扇百葉窗的光，掃過鍵帽、桌面與機身，
// 隨捲動慢慢移位，像最後十分鐘過去。背景的光柱、機身的亮條、輪廓光都來自同一扇窗，繞到機背時位置仍然正確。
// 白話說，場景外面放了一扇固定的窗，所有表面自己算「這裡照不照得到」，不多開燈，也不多畫影子。
const DAYLIGHT={
 from:[-.56,.60,-.72], // 窗在電腦的左後上方
 slat:6.4,             // 百葉一格多寬（公分）
 pane:50,              // 一扇窗格多寬（公分）
 drift:[.62,-.34],     // 每捲 1% 光斑移動多少公分（沿百葉、沿窗格）
 shafts:1,             // 背景光柱
 blinds:1,             // 機身與桌面上的亮條
 rim:1,                // 輪廓光
 rainbow:1,            // 光碟經過時掃在機殼上的彩虹
 fill:1.35,            // 選片時主機朝光碟那一側的冷藍補光，六片都一樣
 dip:.55,              // 換片途中窗光暗下去幾成
 // 各段的強弱 [頁面百分比, 背景光柱, 亮條, 輪廓光, 彩虹]。充能那段讓開，把暗處留給能量。
 score:[[9,0,0,0,0],[13.5,1,1,.6,0],[34.5,1,1,.6,0],[37.6,.28,.12,.35,0],[45.5,.25,.08,.45,0],[50.5,.85,.85,1,0],[57,.7,.5,.9,0],[63.5,.7,.45,.9,0],
   [68.5,.95,.85,1,0],[76,.8,.7,1,.25],[79.5,1,.95,1.1,.55],[82,1,.95,1.1,1],[85.5,1,.95,1.1,1],[89,.62,.55,.9,.18],[100,.62,.55,.9,.18]]
};
function createDaylight({T,scene,camera,rigs},cases,low){
 const V=(...a)=>new T.Vector3(...a),clamp=x=>Math.max(0,Math.min(1,x));
 const strength=Number(new URLSearchParams(location.search).get('light')??1);
 const day=V(...DAYLIGHT.from).normalize(),side=V(0,1,0).cross(day).normalize(),up=day.clone().cross(side);
 const boxes=['Breath','Tower'].map(n=>({rig:rigs.get(n),box:new T.Box3()}));
 const u={
  day:{value:day},daySide:{value:side},dayUp:{value:up},
  dayLevel:{value:new T.Vector4()},      // 光柱、亮條、輪廓、彩虹
  dayShift:{value:new T.Vector2()},
  dayGrid:{value:new T.Vector2(1/DAYLIGHT.slat,1/DAYLIGHT.pane)},
  blockLow:{value:boxes.map(()=>V())},blockHigh:{value:boxes.map(()=>V())},blocked:{value:0},
  glass:{value:V()},glassOut:{value:V(0,0,1)},glassPower:{value:0},
  disc:{value:[0,1,2].map(()=>new T.Vector4())},discRay:{value:[0,1,2].map(()=>V(0,0,1))},
  cover:{value:new T.Vector4()},dayHue:{value:1}
 };
 const names='uniform vec3 day,daySide,dayUp,glass,glassOut,blockLow[2],blockHigh[2],discRay[3];uniform vec4 dayLevel,disc[3],cover;uniform vec2 dayShift,dayGrid;uniform float blocked,glassPower,dayHue;\nvec3 tone(vec3 c){return mix(vec3(dot(c,vec3(.28,.46,.26))),c,dayHue);}\n';
 const field=names+`
  // 百葉與窗格。三色各錯開一點，亮條邊緣才有和頁首大字相同的細色邊。
  vec3 blinds(vec3 p,float soft){
    float s=(dot(p,dayUp)-dayShift.x)*dayGrid.x,h=(dot(p,daySide)-dayShift.y)*dayGrid.y;
    vec3 w=abs(fract(s+vec3(-.05,0.,.05))-.5)*2.;
    vec3 slat=1.-smoothstep(vec3(.46-soft),vec3(.60+soft),w);
    float x=abs(fract(h)-.5)*2.,pane=1.-smoothstep(.90-soft*.3,.95+soft*.3,x);
    // 遠近不同的窗格亮度略有差別，不會整片一樣。
    return slat*pane*(.72+.28*sin(floor(h)*2.4+1.));
  }
  // 從這一點往窗的方向看，有沒有被螢幕或主機擋住。
  float clearTo(vec3 p){
    float open=1.;
    for(int i=0;i<2;i++){
      vec3 a=(blockLow[i]-p)/day,b=(blockHigh[i]-p)/day,n=min(a,b),f=max(a,b);
      float near=max(max(n.x,n.y),n.z),far=min(min(f.x,f.y),f.z);
      if(near>.2)open*=1.-blocked*smoothstep(0.,5.,far-near);
      // 主機肚子裡（托盤、磁碟機）照不到窗。
      else if(i==1)open*=1.-blocked*smoothstep(3.,8.,far);
    }
    return open;
  }
  // 盤面的細溝把白光拆成好幾道光譜，離鏡射方向越遠越淡、越寬。三色相鄰出現，不會只剩一種顏色。
  vec3 rainbow(float turn){
    vec3 sum=vec3(0.);
    for(int k=0;k<4;k++){
      float o=float(k);
      vec3 x=(vec3(turn)-(.20+o*.40)-vec3(.150,.085,.020)*(1.+o*.18))/(.052+.012*o);
      sum+=exp(-x*x)/(1.+.38*o);
    }
    return sum+vec3(.5,.55,.7)*exp(-turn*turn*90.);
  }`;
 // 加在每種機身材質的最後一步。底光收一點，亮條才讀得出來。
 const surface=`
  if(dayLevel.y+dayLevel.z>0.){
    vec3 nW=inverseTransformDirection(normalize(normal),viewMatrix),eyeW=normalize(cameraPosition-hillPoint);
    float toward=dot(nW,day),open=toward>0.?clearTo(hillPoint):0.;
    vec3 body=diffuseColor.rgb*.85+.03,sheet=(blinds(hillPoint,.09)*.86+.12)*open*max(0.,toward)*(1.-.38*toward); // 正對窗的面收一點，條紋才不會變成斑馬紋
    // 背窗的那一面沉下去，越靠近桌面越暗，平的側板才有轉折。
    float sink=mix(.30,.52,smoothstep(.15,-.6,toward))*mix(1.15,.8,smoothstep(0.,42.,hillPoint.y));
    gl_FragColor.rgb*=1.-min(.7,sink*dayLevel.y);
    vec3 gleam=normalize(day+eyeW);
    gl_FragColor.rgb+=dayLevel.y*sheet*(body*tone(vec3(.66,.88,1.36))*.95+tone(vec3(.5,.62,.9))*pow(max(0.,dot(nW,gleam)),48.));
    float grazing=1.-abs(dot(nW,eyeW));
    gl_FragColor.rgb+=dayLevel.z*pow(grazing,3.4)*smoothstep(-.45,.5,toward)*tone(vec3(.13,.24,.86)+vec3(.24,.30,.34)*pow(grazing,3.));
    // 螢幕亮著，前面的鍵盤與滑鼠吃到它的光。
    vec3 g=glass-hillPoint;float far=length(g);g/=far;
    gl_FragColor.rgb+=glassPower*body*tone(vec3(.20,.62,.80))*max(0.,dot(nW,g))*smoothstep(0.,.5,dot(-g,glassOut))/(1.+far*far/420.);
    if(dayLevel.w>0.)for(int i=0;i<3;i++)if(disc[i].w>0.){
      vec3 d=hillPoint-disc[i].xyz;float r=length(d);d/=r;
      float turn=acos(clamp(dot(d,discRay[i]),-1.,1.)),face=smoothstep(0.,.55,dot(nW,-d));
      gl_FragColor.rgb+=dayLevel.w*disc[i].w*face*rainbow(turn)*exp(-r/30.)*(.22+.95*body)*vec3(1.15,1.05,1.5);
    }
    if(cover.w>0.){
      vec3 d=cover.xyz-hillPoint;float r=length(d);
      gl_FragColor.rgb+=cover.w*tone(vec3(.069,.205,1.))*body*(.25+.75*max(0.,dot(nW,d/r)))*exp(-r/20.);
    }
  }
  #include <tonemapping_fragment>`;
 const seen=new Set();
 scene.traverse(o=>{
  const m=o.material;
  if(!o.geometry?.attributes.scanPath||!m?.isMeshStandardMaterial||m.userData.crt||seen.has(m))return;
  seen.add(m);
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'/day';
  m.onBeforeCompile=function(sh,r){
   prev.call(this,sh,r);
   if(!sh.fragmentShader.includes('hillPoint'))return;
   Object.assign(sh.uniforms,u);
   // hillPoint 在前面宣告過，光影的函式接在 main 前面。
   sh.fragmentShader=sh.fragmentShader.replace('void main() {',field+'\nvoid main() {').replace('#include <tonemapping_fragment>',surface);
  };
  m.needsUpdate=true;
 });

 // 桌面上的窗影與主片映光。和 桌面.js 的影子同一個平面。
 const table=new T.Mesh(new T.PlaneGeometry(250,214),new T.ShaderMaterial({
  uniforms:{...u,level:{value:0}},...lightBlend(T),
  vertexShader:'varying vec3 at;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:lightOut+'varying vec3 at;uniform float level;'+field+`
   void main(){
     vec2 e=(at.xz-vec2(5.,-2.))/vec2(118.,100.);
     float reach=smoothstep(0.,1.,1.-length(e));
     vec3 c=blinds(at,.10)*clearTo(at+vec3(0.,.1,0.))*dayLevel.y*vec3(.075,.135,.36);
     if(dayLevel.w>0.)for(int i=0;i<3;i++)if(disc[i].w>0.){
       vec3 d=at-disc[i].xyz;float r=length(d);d/=r;
       c+=dayLevel.w*disc[i].w*.34*smoothstep(0.,.6,-d.y)*rainbow(acos(clamp(dot(d,discRay[i]),-1.,1.)))*exp(-r/34.);
     }
     float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5;
     // 白底的桌面不印窗影，保持乾淨。
     if(noon>.5)discard;
     gl_FragColor=glowing(max(vec3(0.),c*reach*level+grain/300.));
   }`
 }));
 table.rotation.x=-Math.PI/2;table.position.y=-.025;table.renderOrder=-1.5;scene.add(table);

 // 空氣裡的光柱。方向算在場景裡，鏡頭繞行時會經過窗前，機身因此有一刻逆光。
 const air=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{...u,clock:{value:0},lens:{value:new T.Vector2(1,1)},turn:{value:new T.Matrix4()}},...lightBlend(T),
  vertexShader:'uniform vec2 lens;uniform mat4 turn;varying vec3 dir;void main(){dir=mat3(turn)*vec3(position.xy*lens,-1.);gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:lightOut+'varying vec3 dir;uniform float clock;'+names+`
   vec3 beam(vec3 a){
     vec3 n=.52+.27*sin(a*11.+clock*.05)+.17*sin(a*23.-clock*.08+1.7)+.12*sin(a*41.+clock*.06+.6);
     return n*n*n;
   }
   void main(){
     vec3 d=normalize(dir);
     float away=acos(clamp(dot(d,day),-1.,1.));
     float th=atan(dot(d,dayUp),dot(d,daySide))+dayShift.x*.012;
     vec3 c=beam(th+vec3(-.012,0.,.012))*exp(-away*1.55)*smoothstep(.03,.5,away)*vec3(.17,.36,1.28);
     c+=vec3(.16,.31,1.)*.42*exp(-away*away*5.5)+vec3(.55,.68,1.)*.34*exp(-away*away*34.);
     float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5;
     gl_FragColor=glowing(max(vec3(0.),c*dayLevel.x+grain/200.));
   }`
 }));
 air.frustumCulled=false;air.renderOrder=-90;scene.add(air);
 air.visible=table.visible=false;

 const n=V(),q=new T.Quaternion(),center=V(10,18,-6),order=cases.map((g,i)=>({g,i,far:0}));
 const row=[0,0,0,0];
 function sample(page){
  const s=DAYLIGHT.score,last=s.length-1;
  let i=0;while(i<last-1&&s[i+1][0]<page)i++;
  let k=clamp((page-s[i][0])/(s[i+1][0]-s[i][0]));k=k*k*(3-2*k);
  for(let c=0;c<4;c++)row[c]=s[i][c+1]+(s[i+1][c+1]-s[i][c+1])*k;
  return row;
 }
 return {
  uniforms:u,
  // 機身姿勢與鏡頭都定下來之後呼叫。desk 是桌面出現幾成，glow 是螢幕亮幾成，phase 是選片位置。
  update({page,desk,glow,frame,phase,choose,now,look}){
   const on=page>9&&strength>0;
   air.visible=on;table.visible=on&&desk>.001;
   if(!on){u.dayLevel.value.set(0,0,0,0);u.glassPower.value=0;return}
   const [a,b,c,d]=sample(page);
   u.dayLevel.value.set(a*DAYLIGHT.shafts*strength,Math.min(1.6,b*DAYLIGHT.blinds*strength),c*DAYLIGHT.rim*strength,d*DAYLIGHT.rainbow*strength);
   u.dayHue.value=look.hue;u.dayLevel.value.x*=look.shafts;u.dayLevel.value.z*=look.rim;
   u.dayShift.value.set((page-9)*DAYLIGHT.drift[0],(page-9)*DAYLIGHT.drift[1]);
   table.material.uniforms.level.value=desk;
   u.blocked.value=desk;
   if(desk>0)boxes.forEach(({rig,box},i)=>{box.copy(rig.box).applyMatrix4(rig.node.matrixWorld);u.blockLow.value[i].copy(box.min).addScalar(1.2);u.blockHigh.value[i].copy(box.max).addScalar(-1.2)});
   u.glass.value.setFromMatrixPosition(frame);u.glassOut.value.set(0,0,1).transformDirection(frame);
   u.glassPower.value=.95*glow*desk*strength;
   air.material.uniforms.clock.value=low.matches?0:now*.001;
   const e=camera.projectionMatrix.elements;air.material.uniforms.lens.value.set(1/e[0],1/e[5]);
   air.material.uniforms.turn.value.copy(camera.matrixWorld);
   // 只算離電腦最近的三片，快要被第四片換掉的先淡下去。盤面把窗光鏡射出去，彩虹沿鏡射方向展開，盒子一轉就掃過機殼。
   if(d>0){
    for(const o of order)o.far=o.g.visible?o.g.position.distanceTo(center):1e6;
    order.sort((x,y)=>x.far-y.far);
    for(let i=0;i<3;i++){
     const {g,far}=order[i],slot=u.disc.value[i];
     n.set(0,0,1).applyQuaternion(g.quaternion);
     const facing=n.dot(day);if(facing<0)n.negate();
     slot.set(g.position.x,g.position.y,g.position.z,far<1e5?.95*Math.min(1,.35+Math.abs(facing))*clamp((order[3].far-far)/9):0);
     u.discRay.value[i].copy(n).multiplyScalar(2*Math.abs(facing)).sub(day).normalize();
    }
   }
   // 選片：光色不跟著封面變。每換一片，窗影移一格，途中亮度落一次再回來，像雲經過。
   const at=Math.floor(phase),k=phase-at,s=k*k*(3-2*k);
   u.dayShift.value.x+=(at+s)*DAYLIGHT.slat;
   if(choose>0){
    const p=OrbitPath.now.ring.at(0);u.cover.value.set(p[0],p[1],p[2],choose*DAYLIGHT.fill*strength);
    const dip=low.matches?0:DAYLIGHT.dip*choose*Math.sin(Math.PI*k)**2;
    u.dayLevel.value.x*=1-dip*.8;u.dayLevel.value.y*=1-dip;
   }else u.cover.value.w=0;
  }
 };
}
