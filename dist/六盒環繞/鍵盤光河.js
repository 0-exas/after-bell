// 消掉的行碎成光粒，落進鍵縫，沿兩道弧線匯入左後方的出線口。
// 兩次消行走同一條河，第一次只流到一小段就熄，留下餘光。座標一律用落塊的格子（一格 = 1，鍵帽頂面 y = 0）。
// 位置與亮度都由捲動值算出。只有波光的細微流動和快速捲過時的震波依時間走。
const RIVER={
 light:1,      // 鍵縫與鍵帽側面的亮度
 haze:1,       // 鍵面上方的光霧
 dusk:[.34,.7],// 蓄力時鍵盤壓暗幾成，讓光當主角（第一次、最後兩行）
 lift:.2,      // 光經過時鍵帽被托起的高度（公分，按下的行程是 .34）
 shard:.27,    // 光粒邊長（格）
 reach:.33,    // 第一次消行流到全程的幾成
 // 下排與上排各走一道，在左半邊交錯後一起抵達。
 paths:[
  [[3,-.1],[3.1,2.9],[1,5.9],[-3.6,6.9],[-8,5.3],[-11.6,3],[-14.7,1.5],[-13.4,-1.5]],
  [[7,-.1],[8.2,3],[6.7,6.2],[2.2,6.5],[-2.2,3.6],[-6.6,2.9],[-10.6,5.3],[-14.7,4.9],[-15.8,1.6],[-13.4,-1.5]]
 ]
};
// 光加在畫面上，透明處補上剛好的不透明度。已有機身的地方不再累加，才不會改到底下的色調。
const lightBlend=T=>({transparent:true,premultipliedAlpha:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
 blendSrcAlpha:T.OneMinusDstAlphaFactor,blendDstAlpha:T.OneFactor,
 onBeforeCompile(sh){sh.uniforms.noon=LightInk;LightInk.T=T;LightInk.materials.add(this);LightInk.dress(this)}});
// 正午主題的白底加不上光，glowing 改交出同色相的墨（見 燈光.js）。
const lightOut='uniform float noon;\n'+inkTone+`vec4 glowing(vec3 c){if(noon>.5)return inked(c);return vec4(c,min(1.,max(c.r,max(c.g,c.b))));}`;
function createRiver({T,scene,keys},ease){
 const V=(...a)=>new T.Vector3(...a),{sin,cos,PI,abs,min,max,exp,hypot,floor}=Math;
 const clamp=x=>max(0,min(1,x)),sq=x=>x*x,N=180;
 const {grid,common}=LessonBlocks;
 const board=new T.Group();
 board.position.copy(grid.position);board.scale.copy(grid.scale);grid.parent.add(board);

 // 每條弧線等距取樣，查任一點的「走了幾成」與「離中線多遠」。
 const paths=RIVER.paths.map(list=>{
   const curve=new T.CatmullRomCurve3(list.map(([x,z])=>V(x,0,z)),false,'centripetal');
   const points=curve.getSpacedPoints(N);
   return {points,near(x,z){
     let best=1e9,k=0;
     for(let i=0;i<=N;i++){const p=points[i],d=(p.x-x)**2+(p.z-z)**2;if(d<best){best=d;k=i}}
     const a=points[max(0,k-1)],b=points[min(N,k+1)],dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz);
     const along=((x-points[k].x)*dx+(z-points[k].z)*dz)/l;
     return [clamp((k+along/(curve.getLength()/N))/N),((x-a.x)*dz-(z-a.z)*dx)/l];
   },at(s,out){
     const f=clamp(s)*N,i=min(N-1,floor(f));
     return out.copy(points[i]).lerp(points[i+1],f-i);
   }};
 });
 const box={x:-19,z:-3.4,w:34,d:13.6},W=272,H=112;
 const half=T.DataUtils?.toHalfFloat,texels=new (half?Uint16Array:Float32Array)(W*H*4);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const x=box.x+(i+.5)/W*box.w,z=box.z+(j+.5)/H*box.d;
   paths.forEach((p,k)=>{
     const [s,d]=p.near(x,z);
     texels[(j*W+i)*4+k*2]=half?half(s):s;texels[(j*W+i)*4+k*2+1]=half?half(d):d;
   });
 }
 const map=new T.DataTexture(texels,W,H,T.RGBAFormat,half?T.HalfFloatType:T.FloatType);
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;

 const uniforms={
   riverMap:{value:map},riverBox:{value:new T.Vector4(box.x,box.z,1/box.w,1/box.d)},
   flood:{value:new T.Vector4()},   // 前緣、強度、留在縫裡的餘光、波光時鐘
   pour:{value:new T.Vector4()},    // 缺口、已碎開的半徑、強度
   dusk:{value:0},
   ringA:{value:new T.Vector4()},ringB:{value:new T.Vector4()} // 中心、半徑、強度、厚度
 };
 const field=`
 uniform sampler2D riverMap;uniform vec4 riverBox,flood,pour,ringA,ringB;
 float bankWidth(float s){return mix(2.3,1.45,smoothstep(0.,.4,s))*(1.-.7*smoothstep(.84,1.,s));}
 // 回傳：河面、前緣、河心的光絲。
 vec3 strand(vec2 at,float seed){
   float s=at.x,age=flood.x-s,q=at.y/bankWidth(s);
   float sway=.34*sin(s*17.+seed*2.1-flood.w*.55)+.15*sin(s*39.-flood.w*1.1+seed);
   float body=exp(-1.55*pow(q-.4*sway,2.));
   float fil=exp(-abs(q-sway)*8.)+.62*exp(-abs(q+.52-.6*sway)*10.)+.5*exp(-abs(q-.6+.5*sway)*11.);
   float on=smoothstep(-.012,.018,age);
   float tail=.16+.84*exp(-max(0.,age-.05)*4.6);
   float beat=.78+.22*sin(s*88.-flood.w*5.+q*2.2+seed*3.);
   float peak=exp(-pow((age-.022)/.034,2.));
   return vec3(body*on*tail*beat,body*peak,fil*on*tail*beat);
 }
 float ringAt(vec2 xz,vec4 r){
   float d=length((xz-vec2(r.x,0.))*vec2(1.,1.12));
   return r.z*exp(-pow((d-r.y)/r.w,2.));
 }
 vec3 river(vec2 xz){
   vec4 m=texture2D(riverMap,(xz-riverBox.xy)*riverBox.zw);
   vec3 f=(strand(m.xy,0.)+strand(m.zw,1.7))*flood.y;
   // 碎開的欄位先把光倒進正下方的鍵縫。
   float open=smoothstep(pour.y+.3,pour.y-.5,abs(xz.x-pour.x))*smoothstep(-1.1,.8,xz.x)*smoothstep(11.1,9.2,xz.x);
   float spill=pour.z*open*exp(-max(0.,xz.y-.2)*.85-max(0.,-xz.y-.3)*1.6);
   float ring=ringAt(xz,ringA)+ringAt(xz,ringB);
   float ember=flood.z*(exp(-1.1*pow(m.y/2.2,2.))*(1.-smoothstep(.2,.42,m.x))+exp(-1.1*pow(m.w/2.2,2.))*(1.-smoothstep(.2,.42,m.z)));
   // 光只在鍵區裡，不爬到外殼的前緣和兩側。
   float inside=smoothstep(9.3,8.7,xz.y)*smoothstep(-17.,-16.4,xz.x);
   return inside*(f+vec3(spill*.95+ring*.8+ember,ring+spill*.35,spill*.55+ring*.3));
 }`;

 // 光霧分三層疊在鍵面上，側看有厚度。貼近鍵帽的一層最亮。
 const layers=[.06,.42,.95],sheet=new T.BufferGeometry(),corner=[],face=[];
 layers.forEach((y,k)=>{
   for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]])corner.push(box.x+u*box.w,y,box.z+v*box.d);
   face.push(k*4,k*4+2,k*4+1,k*4+1,k*4+2,k*4+3);
 });
 sheet.setAttribute('position',new T.Float32BufferAttribute(corner,3));sheet.setIndex(face);
 const haze=new T.Mesh(sheet,new T.ShaderMaterial({
   uniforms:{...uniforms,amount:{value:RIVER.haze}},...lightBlend(T),side:T.DoubleSide,
   vertexShader:`varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:lightOut+field+`
   varying vec3 at;uniform float amount;
   void main(){
     vec3 f=river(at.xz+vec2(0.,.12*at.y));
     float thin=exp(-at.y*1.9)*smoothstep(-1.5,.7,at.z)*smoothstep(9.9,8.2,at.z)*smoothstep(-18.,-15.6,at.x)*smoothstep(13.4,11.,at.x);
     vec3 c=vec3(.008,.075,.8)*f.x*.42+vec3(.03,.3,1.2)*f.y*.36+vec3(.05,.42,1.35)*f.z*.42;
     gl_FragColor=glowing(c*thin*amount);
   }`
 }));
 haze.frustumCulled=false;haze.renderOrder=5;haze.visible=false;board.add(haze);

 // 一格碎成 3 × 3 塊。兩行共 180 塊，第一次消行只用前 90 塊，匯入電線後再借 48 塊沿線走。
 const PER=9,COUNT=180,tone=new T.InstancedBufferAttribute(new Float32Array(COUNT*2),2);
 const cube=new T.BoxGeometry(1,1,1);cube.setAttribute('tone',tone);
 const shards=new T.InstancedMesh(cube,new T.ShaderMaterial({
   ...lightBlend(T),
   vertexShader:`attribute vec2 tone;varying vec2 heat;varying vec3 n,q;
   void main(){heat=tone;q=position*2.;n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:lightOut+`varying vec2 heat;varying vec3 n,q;
   void main(){
     vec3 a=abs(q);float edge=max(min(max(a.x,a.y),max(a.y,a.z)),min(max(a.x,a.z),max(a.x,a.y)));
     float face=.45+.55*abs(normalize(n).z),line=smoothstep(.62,.98,edge);
     vec3 c=mix(vec3(.03,.2,1.05),vec3(.32,.95,1.9),heat.x)*(.42*face+.8*line)+vec3(.6,.7,.7)*pow(heat.x,3.)*face;
     gl_FragColor=glowing(c*heat.y);
   }`
 }),COUNT);
 shards.frustumCulled=false;shards.renderOrder=8;shards.visible=false;shards.matrixAutoUpdate=false;scene.add(shards);
 const hash=(i,k)=>{const x=sin(i*127.1+k*311.7)*43758.5453;return x-floor(x)};
 const seeds=Array.from({length:COUNT},(_,i)=>[0,1,2,3,4,5].map(k=>hash(i+1,k)));
 const m4=new T.Matrix4(),pos=V(),next=V(),dir=V(),size=V(),turn=new T.Quaternion(),flat=new T.Quaternion(),fore=V(1,0,0),spin=new T.Euler();
 const boardTurn=new T.Quaternion(),boardScale=V(),boardAt=V();

 // 鍵帽記住自己在河裡的位置，光從底下經過時被托起。
 const caps=[];
 for(const [name,k] of keys)if(name.startsWith('Key_')&&k.cap)caps.push({k,name});
 let located=false,lifted=false;
 function locate(){
   located=true;
   const inv=board.matrixWorld.clone().invert(),b=new T.Box3(),c=V();
   for(const o of caps){
     b.setFromObject(o.k.node);o.k.spare?.forEach(m=>b.expandByObject(m));   // 併掉的鍵帽已離開畫面，另外算進來
     b.getCenter(c).applyMatrix4(inv);
     Object.assign(o,{x:c.x,z:c.z,rest:o.k.rest,f:paths.map(p=>p.near(c.x,c.z))});
   }
 }
 const bank=s=>(2.3+(1.45-2.3)*ease(0,.4,s))*(1-.7*ease(.84,1,s));
 function carry(){
   const {flood,ringA,ringB}=uniforms,on=flood.value.y>.001||ringA.value.z>.001||ringB.value.z>.001;
   if(!on&&!lifted)return;
   for(const o of caps){
     let y=0;
     for(const [s,d] of o.f){const age=flood.value.x-s;y+=flood.value.y*exp(-1.5*sq(d/bank(s))-sq((age-.03)/.045))}
     for(const {value:r} of [ringA,ringB])y+=.75*r.z*exp(-sq((hypot(o.x-r.x,o.z*1.12)-r.y)/r.w));
     o.k.rest=o.rest+RIVER.lift*min(1.2,y);
   }
   lifted=on;
 }

 const state={
   board,uniforms,field,paths,shards,
   // 由充能程式設定。clear：{center,rows,c,times} 時間表，head：河的前緣，gain：強度。
   set({head=0,gain=0,ember=0,pour=null,ring=null,shock=null,dusk=0}){
     uniforms.dusk.value=dusk*(LightInk.value?.3:1); // 白底不靠壓暗鍵盤襯光
     uniforms.flood.value.set(head,gain,ember,common.time.value);
     if(pour)uniforms.pour.value.set(...pour,0);else uniforms.pour.value.z=0;
     if(ring)uniforms.ringA.value.set(...ring);else uniforms.ringA.value.z=0;
     if(shock)uniforms.ringB.value.set(...shock);else uniforms.ringB.value.z=0;
     haze.visible=gain>.001||ember>.001||uniforms.pour.value.z>.001||uniforms.ringA.value.z>.001||uniforms.ringB.value.z>.001;
     if(!located&&haze.visible){board.updateWorldMatrix(true,false);locate()}
     if(located)carry();
   },
   begin(){
     shards.visible=false;
     board.updateWorldMatrix(true,false);board.matrixWorld.decompose(boardAt,boardTurn,boardScale);
   },
   // 光粒：從方格原位彈開、掉進鍵縫、排進河裡。c 是消行進度，crack(d) 給出距缺口 d 格的方格何時碎開。
   scatter({rows,center,c,crack,fall,head,fade}){
     let n=0,any=false;
     const [a,b]=fall;
     for(const row of rows)for(let x=0;x<10;x++){
       const age=c-crack(abs(x+.5-center));
       for(let i=0;i<PER;i++,n++){
         const e=seeds[n],gx=x+(i%3+.5)/3,gy=row+(floor(i/3)+.5)/3;
         const born=age>0?1:0,late=.35*e[0]*(b-a);
         const s=head-.012-.44*e[1]**1.5,path=paths[row?1:0];
         const alpha=born*fade*(1-ease(.93,.985,s))*(.55+.45*e[2]);
         if(alpha<=.002){hide(n);continue}
         any=true;
         const place=(when,to,out)=>{
           const open=1-(1-clamp(when/a))**3,drop=clamp((when-a*.7-late)/(b-a)),k=drop*drop;
           // 爆開：離缺口的方向彈出，近的先走。
           out.set(gx+(gx-x-.5)*1.3*open+(e[3]-.5)*.9*open,gy+(.25+.9*e[4])*open*(1-k)-(gy+.12)*k,((e[5]-.5)*1.9+.35)*open*(1-.75*k));
           const ride=ease(.72,1.35,(when-a*.7-late)/(b-a));
           if(ride>0){
             path.at(to,dir);const w=bank(clamp(to));
             dir.x+=(e[3]-.5)*1.1*w;dir.z+=(e[5]-.5)*1.1*w;
             dir.y=.14+.5*e[4]*(.4+.6*abs(sin(to*23+e[0]*6)))*(1-.6*ease(.85,1,to));
             out.lerp(dir,ride);
           }
           return out;
         };
         place(age,s,pos);place(age+.012,s+.006,next);
         const speed=min(2.4,next.distanceTo(pos)*6),hot=clamp(1.15-age*2.6)+.3*exp(-sq((head-s-.03)/.04));
         const w=RIVER.shard*(1.12-.45*clamp(age*1.6)*e[2]);
         dir.subVectors(next,pos);
         spin.set(e[0]*6*clamp(age*3),e[1]*5*clamp(age*3),0);
         if(speed>.12)turn.setFromUnitVectors(fore,dir.normalize());else turn.setFromEuler(spin);
         write(n,pos,turn,size.set(w*(1+1.5*speed),w/(1+.95*speed),w/(1+.95*speed)),hot,alpha);
       }
     }
     for(;n<COUNT;n++)hide(n);
     flush(any);
   },
   // 沿線的光粒貼著管身打轉，前緣最密。points 為世界座標，由起點排到終點。
   thread(points,head,gain,radius){
     const last=points.length-1;let any=false;
     for(let i=0;i<COUNT;i++){
       if(i>=48){hide(i);continue}
       const e=seeds[i],s=head-.3*e[0]*e[0]+.012,alpha=gain*exp(-(head-s)*6)*(.5+.5*e[2]);
       if(s<=0||s>=1||alpha<.004){hide(i);continue}
       any=true;
       const f=s*last,k=min(last-1,floor(f));
       pos.copy(points[k]).lerp(points[k+1],f-k);dir.subVectors(points[k+1],points[k]).normalize();
       turn.setFromUnitVectors(fore,dir);
       const q=e[1]*2*PI+s*26,r=radius*(1.6+2.4*e[3]);
       pos.add(next.set(0,cos(q)*r,sin(q)*r).applyQuaternion(turn));
       const w=.16+.2*e[4];
       m4.compose(pos,turn,size.set(w*2.6,w,w));shards.setMatrixAt(i,m4);tone.setXY(i,.35+.6*exp(-(head-s)*14),alpha);
     }
     flush(any);
   }
 };
 function write(i,p,q,s,hot,alpha){
   p.multiply(boardScale).applyQuaternion(boardTurn).add(boardAt);
   m4.compose(p,flat.copy(boardTurn).multiply(q),s.multiply(boardScale));
   shards.setMatrixAt(i,m4);tone.setXY(i,min(1.1,hot),alpha);
 }
 function hide(i){m4.makeScale(0,0,0);shards.setMatrixAt(i,m4);tone.setXY(i,0,0)}
 function flush(any){shards.visible=any;if(any)shards.instanceMatrix.needsUpdate=tone.needsUpdate=true}
 return state;
}
