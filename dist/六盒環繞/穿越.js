// 光碟盒穿出玻璃。盒子在玻璃後的部分裁掉，玻璃本身分成方塊，從盒子的切面一格格往外隆起。
// 方塊是螢幕的一部分：頂面仍是草丘，只有側面、倒角和縫隙吃到切面的光。單位為公分。
const GLASS_BLOCKS={
 height:1,     // 隆起高度，1 約為切面旁 1.2 公分、貼近邊框 0.3 公分
 light:1,      // 切面照在方塊上的光，也包含縫隙和亮邊
 speed:10,     // 出一片的時間裡，波往外走幾公分。越小，同時看得到的圈越多
 shadow:.55,    // 高的方塊在矮處投下的影子
 lens:.10      // 升起的方塊把底下畫面放大多少
};
function glassPass({T,scene,parts,renderer},cases){
 const screen=parts('Screen'),calm=matchMedia('(prefers-reduced-motion:reduce)');
 // 沿用建立模型.py 的凸面與開機顯影的 16×12 格。小格是大格的一半，從大格頂面再推出第二階。
 const W=32.38,H=24.68,NX=32,NY=24;
 const {exp,min,max,hypot,abs}=Math,S=(a,b,x)=>(x=min(1,max(0,(x-a)/(b-a))),x*x*(3-2*x));
 const data=new Float32Array(NX*NY*4),field=new T.DataTexture(data,NX,NY,T.RGBAFormat,T.FloatType);
 field.needsUpdate=true;
 const glass=`
 uniform highp sampler2D field;
 float crt(vec2 p){
   vec2 r=p/vec2(16.19,12.34);
   return 1.22*((1.-r.x*r.x)*(1.-r.y*r.y)-1.);
 }
 vec4 cellAt(vec2 p){
   return texelFetch(field,ivec2(clamp((p/vec2(${W},${H})+.5)*vec2(${NX}.,${NY}.),vec2(0.),vec2(${NX-1}.,${NY-1}.))),0);
 }
 float topAt(vec2 p){vec4 c=cellAt(p);return c.r+c.g;}`;
 const inverse={value:new T.Matrix4()},clipping={value:0};
 const u={
   field:{value:field},toCase:{value:new T.Matrix4()},energy:{value:0},power:{value:0},
   slit:{value:new T.Vector4(-6,0,6,0)},glow:{value:0},shadowing:{value:GLASS_BLOCKS.shadow},lens:{value:GLASS_BLOCKS.lens}
 };
 const mats=new Set();
 for(const g of [...cases,cases.batch].filter(Boolean))g.traverse(o=>{
   const m=o.material;
   if(!m||mats.has(m))return;
   mats.add(m);
   const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'/crt';
   m.onBeforeCompile=function(sh,r){
     prev.call(this,sh,r);
     Object.assign(sh.uniforms,{toScreen:inverse,clipCase:clipping,crossing:u.glow,field:u.field});
     sh.vertexShader='uniform mat4 toScreen; varying vec3 onGlass;\n'+sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nonGlass=(toScreen*modelMatrix*vec4(transformed,1.)).xyz;');
     sh.fragmentShader='varying vec3 onGlass;uniform float clipCase,crossing;\n'+glass+'\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
       if(clipCase>0. && abs(onGlass.x)<15.8 && abs(onGlass.y)<12.2){
         float dz=onGlass.z-crt(onGlass.xy);
         if(dz<0.) discard;
         // 亮邊落在方塊頂面與盒身相接的地方，方塊升多高它就跟到多高。
         if(crossing>0.&&dz<5.){
           float off=abs(dz-topAt(onGlass.xy));
           outgoingLight+=crossing*(vec3(.42,1.05,2.2)*exp(-off*8.)+vec3(.02,.16,.62)*exp(-off*1.5));
         }
       }
       #include <opaque_fragment>`);
   };
 });

 // 封面圖在載入時就解開並送進顯示卡，一次一張。留到盒子現身才送，每出一盒會停約 35 毫秒。
 // 等材質編譯完才送，免得排在編譯後面一起塞住。圖先在背景轉好方向，送的當下不佔時間。
 const frameEnd=()=>new Promise(requestAnimationFrame);
 renderer.capabilities.getMaxAnisotropy();
 (async()=>{
   while(Home.compiling)await frameEnd();
   for(const map of new Set([...mats].map(m=>m.map).filter(Boolean))){
     for(let i=0;i<600&&!map.image?.complete;i++)await frameEnd();
     try{
       const {image,flipY}=map,bitmap=await createImageBitmap(image,{imageOrientation:flipY?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});
       map.image=bitmap;map.flipY=false;
       try{renderer.initTexture(map)}finally{map.image=image;map.flipY=flipY}
     }catch{}
     await frameEnd();
   }
 })();

 // 圓角方塊的外形：頂面、倒角外緣、底部三圈，每圈 12 點。
 function blocks(){
   const relief=[],plan=[],index=[],position=[],uv=[],ring=[];
   for(let c=0;c<4;c++)for(const a of [0,45,90]){
     const r=(c*90+a)*Math.PI/180,m=(c*90+45)*Math.PI/180;
     ring.push([Math.sign(Math.cos(m)),Math.sign(Math.sin(m)),Math.cos(r),Math.sin(r)]);
   }
   for(const tier of [1,2]){
     const step=3-tier;
     for(let j=0;j<NY;j+=step)for(let i=0;i<NX;i+=step){
       const n=relief.length/4;
       for(let level=0;level<3;level++)for(const p of ring){
         relief.push(i+step/2,j+step/2,tier,level);plan.push(...p);
         position.push(0,17.2,12);uv.push((i+step/2)/NX,(j+step/2)/NY);
       }
       for(let k=1;k<11;k++)index.push(n,n+k,n+k+1);
       for(let l=0;l<2;l++)for(let k=0;k<12;k++){
         const a=n+l*12+k,b=n+l*12+(k+1)%12;
         index.push(a,a+12,b,b,a+12,b+12);
       }
     }
   }
   const g=new T.BufferGeometry(),put=(name,v,n)=>g.setAttribute(name,new T.Float32BufferAttribute(v,n));
   put('position',position,3);put('normal',position.map((_,i)=>+(i%3===2)),3);put('uv',uv,2);put('relief',relief,4);put('plan',plan,4);
   g.setIndex(index);
   return g;
 }
 // 螢幕原本的玻璃沒有 relief 這組資料，讀到 0，形狀完全不變。
 const vertex=`
 attribute vec4 relief,plan;
 uniform float lens;
 varying vec3 onScreen;varying vec4 body;
 `+glass+`
 vec3 blockPoint,blockNormal;float blockRise;
 void block(){
   vec4 c=texelFetch(field,ivec2(relief.xy),0);
   float small=step(1.5,relief.z);
   blockRise=c.r+c.g*small;
   float rise=small>0.?(c.g>.02?blockRise:0.):blockRise;
   vec2 cell=vec2(${W/NX},${H/NY})*(2.-small),mid=(relief.xy/vec2(${NX}.,${NY}.)-.5)*vec2(${W},${H});
   float bevel=min(.24-.10*small,rise*.42),R=.42-.18*small;
   vec2 half_=cell*(.5-.022*(1.+small)*smoothstep(0.,.3,rise));
   // 頂面比底部小一圈，正面看也讀得到側壁。
   vec2 p=mid+plan.xy*(half_-R)+plan.zw*(R-(relief.w<.5?bevel+.13*rise:relief.w<1.5?.13*rise:0.));
   float foot=small>0.?max(0.,c.r-.1):-.06;
   float z=relief.w<.5?rise:relief.w<1.5?rise-bevel:foot;
   // 沒升起時收在玻璃下方，升起是從玻璃裡頂出來，不必淡入。
   blockPoint=vec3(p,crt(p)+z-.035);
   // 剛升起時和玻璃同一個反光，升高後每格各自微傾，反光才會錯落。
   vec2 k=p/vec2(16.19,12.34),lean=(vec2(fract(dot(relief.xy,vec2(.37,.71))),fract(dot(relief.xy,vec2(.83,.29))))-.5)*.34*rise;
   vec3 flat_=vec3(2.44*k*(1.-k.yx*k.yx)/vec2(16.19,12.34)+lean,1.);
   blockNormal=normalize(relief.w<.5?flat_+vec3(plan.zw*.25*min(1.,rise*4.),0.):vec3(plan.zw,relief.w<1.5?.45:.12));
 }`;
 const fragment=`
 uniform float energy,power,glow,shadowing;uniform mat4 toCase;uniform vec4 slit;
 varying vec3 onScreen;varying vec4 body;
 `+glass+`
 vec3 lit(vec3 picture){
   vec2 p=onScreen.xy,ab=slit.zw-slit.xy;
   vec2 to=slit.xy+ab*clamp(dot(p-slit.xy,ab)/dot(ab,ab),0.,1.)-p;
   float d=length(to),own=max(0.,onScreen.z-crt(p)),heat=cellAt(p).b;
   vec2 L=to/max(d,.001);
   // 光從切面貼著玻璃照出來，高的方塊在背光側拖出影子。
   // 逐格走到下一條格線再比高度，影子邊緣才會貼著方塊，不會疊出階梯。
   float shade=0.;
   vec2 cell=vec2(${W/NX},${H/NY}),q=p/cell+vec2(${NX/2}.,${NY/2}.),dir=L/cell;
   dir+=vec2(1e-5)*(1.-step(1e-5,abs(dir)));
   vec2 tile=floor(q+dir*1e-3),next=(tile+step(0.,dir)-q)/dir,stride=abs(1./dir);
   for(int i=0;i<4;i++){
     float s=min(next.x,next.y);
     if(s>min(d,3.2))break;
     vec2 hop=step(next,next.yx);if(hop.x+hop.y>1.5)hop.y=0.;
     tile+=hop*sign(dir);next+=hop*stride;
     vec4 t=texelFetch(field,ivec2(clamp(tile,vec2(0.),vec2(${NX-1}.,${NY-1}.))),0);
     shade=max(shade,smoothstep(.0,.42,t.r+t.g-own-s*.30));
   }
   float side=clamp(body.w,0.,1.),depth=clamp(body.w-1.,0.,1.);
   float face=dot(body.xy,L);
   float wall=smoothstep(.45,1.,side),edge=exp(-abs(body.w-.82)*5.5)*step(.5,body.z);
   float reach=glow*exp(-d*.19),light=reach+heat;
   vec3 deep=vec3(.016,.11,.64),ice=vec3(.09,.74,1.9),hot=vec3(.77,1.25,2.3);
   vec3 c=picture*mix(vec3(1.),vec3(.18,.36,.72),shadowing*shade*(1.-.5*wall))*(1.-wall*(.66-.40*max(face,0.)));
   // 頂面只染一點光，草丘留得住。朝切面的側壁最亮，背面留深藍。
   // 頂面朝切面的半邊亮、另一半暗，方塊才有體積。
   vec2 inTile=(fract((p/vec2(${W},${H})+.5)*vec2(16.,12.))-.5)*2.;
   float slope=dot(inTile,L)*smoothstep(.05,.5,own)*(1.-wall);
   c*=1.+.20*slope;c+=ice*max(0.,slope)*light*.13;
   // 波峰整塊透出冷光，落下就回到清透的草丘。遠看讀到的是一塊塊的起伏，不是格線。
   float crown=heat*(1.-wall)*smoothstep(.02,.22,own);
   c=mix(c,c*vec3(.55,.74,1.)+ice*.20+deep*.42,min(.72,crown*.62));
   c+=mix(deep*.35,ice,smoothstep(-.1,.9,face))*wall*light*(.85-.35*depth)*(1.-.6*shade);
   vec3 prism=.5+.5*cos(6.2832*(dot(body.xy,vec2(.21,.34))+own*.35+vec3(.02,.42,.68)));
   float rimlit=max(face,0.);
   c+=edge*(ice*(.05+.95*rimlit)+prism*vec3(.8,.32,.95)*.5*rimlit)*light*(1.-.5*shade);
   // 縫隙透出底下的能量。
   vec2 f=abs(fract((p/vec2(${W},${H})+.5)*vec2(16.,12.))-.5);
   float seam=smoothstep(.43,.5,max(f.x,f.y))*(1.-step(.5,body.z));
   c+=seam*mix(deep,ice,min(1.,light))*light*.55*smoothstep(.05,.35,topAt(p));
   // 亮邊沿盒身的實際切面，在方塊頂面、側壁和玻璃上是同一條。
   if(power>0.){
     vec3 q=abs((toCase*vec4(onScreen,1.)).xyz)-vec3(7.1,6.25,.5);
     float D=abs(length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.));
     c+=glow*(hot*exp(-D*7.)+vec3(.05,.42,1.3)*exp(-D*2.1)*.8);
   }
   return mix(picture,c,energy);
 }`;
 let tuned;
 function tune(material){
   if(!material.userData.reveal||material===tuned)return;
   tuned=material;
   const prev=material.onBeforeCompile,key=material.customProgramCacheKey();
   material.customProgramCacheKey=()=>key+'/blocks';
   material.onBeforeCompile=function(sh,r){
     prev.call(this,sh,r);
     Object.assign(sh.uniforms,u);
     sh.vertexShader=vertex+'\n'+sh.vertexShader
      .replace('#include <uv_vertex>',`#include <uv_vertex>
       body=vec4(0.);
       if(relief.z>.5){
         block();
         vec2 at=blockPoint.xy/vec2(${W},${H})+.5,mid=relief.xy/vec2(${NX}.,${NY}.);
         vec2 seen=mix(at,mid,lens*smoothstep(0.,.8,blockRise));
         vEmissiveMapUv=vec2(seen.x,1.-seen.y);
         body=vec4(plan.zw,relief.z,relief.w);
       }`)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif(relief.z>.5)objectNormal=blockNormal;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nif(relief.z>.5)transformed=blockPoint+vec3(0.,17.2,12.74);\nonScreen=transformed-vec3(0.,17.2,12.74);');
     sh.fragmentShader=fragment+'\n'+sh.fragmentShader.replace('#include <opaque_fragment>',
      'if(energy>0.)outgoingLight=lit(outgoingLight);\n#include <opaque_fragment>');
   };
   material.needsUpdate=true;
   mesh.material=material;
 }
 const mesh=new T.Mesh(blocks(),screen.material);
 mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;mesh.receiveShadow=screen.receiveShadow;
 mesh.raycast=()=>{};scene.add(mesh);
 tune(screen.material);

 // 每格的中心、到螢幕邊框的距離與固定的亂數。亂數讓方塊不整齊地先後升起，和開機顯影同一條算式。
 const fract=x=>x-Math.floor(x);
 const cells=[1,2].flatMap(tier=>{
   const step=3-tier,out=[];
   for(let j=0;j<NY;j+=step)for(let i=0;i<NX;i+=step){
     const x=((i+step/2)/NX-.5)*W,y=((j+step/2)/NY-.5)*H,a=(i+step/2)/2,b=(j+step/2)/2;
     const seed=fract(Math.sin(a*12.73+b*49.31)*1923),drift=1.1*Math.sin(a*.93+b*.51)+.8*Math.sin(b*1.27-a*.64);
     out.push({tier,i,j,x,y,seed,late:2.1*seed+.55*drift,
       rim:.42+.58*S(1,5.2,min(W/2-abs(x),H/2-abs(y)))});
   }
   return out;
 });
 const waves=Array.from({length:6},()=>({on:false,a:0,r:0,ring:0,press:0,flash:0}));
 const now={t:NaN,rise:0,heat:0,d:0};
 const STRENGTH=[1.12,.74,.8,.88,.96,1.25];
 // 波經過一格：很快頂起，慢慢落下，落下後略低一點，把後到的波壓住。
 const pulse=x=>x<=0?0:S(0,1.5,x)*exp(-max(0,x-1.2)/1.6)-.3*S(2.6,4.6,x)*exp(-max(0,x-4.6)/3);
 const crest=x=>exp(-(((x-.8)/1.15)**2));
 function toSlit(x,y){
   const s=u.slit.value,ax=s.z-s.x,ay=s.w-s.y,k=min(1,max(0,((x-s.x)*ax+(y-s.y)*ay)/(ax*ax+ay*ay)));
   return hypot(x-s.x-ax*k,y-s.y-ay*k);
 }
 const lead={from:0,arrive:0,gather:0,hold:0};
 function sample(c){
   const d=toSlit(c.x,c.y),mx=toSlit((c.x<0?-W:W)-c.x,c.y),my=toSlit(c.x,(c.y<0?-H:H)-c.y);
   let rise=0,heat=0;
   // 能量從螢幕後下方進來，先掃過一次，再往出片的位置收攏。
   if(lead.arrive>0){
     const x=lead.from-hypot(c.x-4,c.y+13.5)-c.late;
     rise+=lead.arrive*.42*pulse(x);heat+=lead.arrive*.5*crest(x);
   }
   if(lead.gather>0){
     for(let k=0;k<2;k++){
       const v=min(1,lead.gather*1.35-k*.35);if(v<=0)continue;
       // 第二圈收到切面後繃著不放，直到第一盒頂穿才交出去。
       const hold=k?lead.hold:1-S(.86,1,v);if(hold<=0)continue;
       const x=d-13.5*(1-v)+c.late-1,g=S(0,.2,v)*hold;
       rise+=g*(.16+.3*v)*exp(-((x/1.7)**2));heat+=g*(.18+.4*v)*exp(-((x/1.4)**2));
     }
   }
   for(const w of waves){
     if(!w.on)continue;
     const near=w.press*exp(-((max(0,d+.45*c.late-.4)/3)**1.6));
     rise+=near*(.62+.55*c.seed);heat+=near*.5+w.flash*exp(-d/4.5);
     if(calm.matches||w.ring<=0)continue;
     const x=w.r-d-c.late;
     rise+=w.ring*pulse(x);heat+=w.ring*.85*crest(x);
     // 碰到邊框彈回來，和下一片的波交錯。
     const bx=w.r-mx-c.late,by=w.r-my-c.late;
     rise+=.4*w.ring*(pulse(bx)+pulse(by));heat+=.3*w.ring*(crest(bx)+crest(by));
   }
   now.d=d;now.heat=min(1.25,max(0,heat));
   now.rise=c.rim*(.78+.44*c.seed)*Math.tanh(max(0,rise));
 }
 function move(t,launches){
   const first=launches[0].start,gap=launches[1].start-first||launches[0].cross;
   lead.from=30*(t-61)/3.1;
   lead.arrive=calm.matches?0:S(61,61.5,t)*(1-S(63.6,65.4,t));
   lead.gather=calm.matches?0:min(1,max(0,(t-63.6)/(first-63.6)));
   lead.hold=1-S(-.02,.3,(t-first)/gap);
   let stage=0;
   for(let j=0;j<6;j++){
     const w=waves[j],a=w.a=(t-launches[j].start)/gap;
     w.on=a>-.3&&a<2.6;stage+=S(0,.4,a);
     w.r=GLASS_BLOCKS.speed*a;
     w.ring=a>0?STRENGTH[j]*1.05*exp(-w.r/26)*(1-S(1.8,2.5,a)):0;
     // 盒角抵住玻璃以前先鼓起，頂穿那一下最高，離開後回縮。
     w.flash=.85*STRENGTH[j]*exp(-(((a-.1)/.12)**2));
     w.press=S(-.3,.04,a)*(1-S(.74,1.2,a))*(.82+.05*j)+.42*STRENGTH[j]*exp(-(((a-.1)/.13)**2));
   }
   const done=S(.8,2.2,waves[5].a),reach=1.6+2*stage,gain=GLASS_BLOCKS.height;
   for(const c of cells){
     sample(c);
     if(c.tier===1){
       const h=now.rise*gain,e=now.heat*GLASS_BLOCKS.light;
       for(let k=0;k<4;k++){const n=4*((c.j+(k>>1))*NX+c.i+(k&1));data[n]=h;data[n+1]=0;data[n+2]=e;data[n+3]=1}
     }else{
       // 第二階只在切面附近，每出一片往外多長一圈，六片時大半個螢幕都有層次。
       const n=4*(c.j*NX+c.i),room=1-S(reach-1.4,reach+1.4,now.d);
       data[n+1]=.42*data[n]*S(.42,.8,c.seed+.18*now.heat)*room*S(.12,.4,data[n])*(1-done);
     }
   }
   field.needsUpdate=true;
   window.inspectGlass?.(t,data,u.slit.value,u.toCase.value);
 }

 // 切面在哪裡由出片路線決定：路線與玻璃的交點，寬度就是盒身的寬。
 const a=new T.Vector3(),b=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3(0,1,0),eye=new T.Vector3();
 let route,line;
 function cut(){
   if(route!==OrbitPath.now){route=OrbitPath.now;line=[route.path.at(6),route.path.at(9)]}
   a.fromArray(line[0]);b.fromArray(line[1]);
   across.subVectors(b,a).cross(up).normalize().transformDirection(inverse.value).multiplyScalar(6.25);
   a.applyMatrix4(inverse.value);b.applyMatrix4(inverse.value);
   a.lerp(b,-a.z/(b.z-a.z||1));
   u.slit.value.set(a.x-across.x,a.y-across.y,a.x+across.x,a.y+across.y);
 }
 const scale=new T.Matrix4().makeScale(.1,.1,.1);
 let warm=3;
 return (frame,g,charge,power,phase,camera)=>{
   clipping.value=+!!g;
   inverse.value.copy(frame).invert();
   tune(screen.material);
   if(g){
     g.updateWorldMatrix(true,true);
     u.toCase.value.copy(g.matrixWorld).invert().multiply(frame).premultiply(scale);
   }
   const energy=min(1,charge/.2);
   u.power.value=power;u.glow.value=power*GLASS_BLOCKS.light;
   u.shadowing.value=GLASS_BLOCKS.shadow;u.lens.value=GLASS_BLOCKS.lens;
   // 鏡頭繞到機背後就不畫。載入時先畫幾格，第一次出片才不用臨時準備。
   const facing=!camera||eye.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.value).z>-1.3;
   const shown=energy>0&&facing;
   u.energy.value=shown?energy:0;
   mesh.visible=(shown||warm>0)&&!!screen.material.userData.reveal;
   if(warm>0&&mesh.visible)warm--;
   mesh.matrixWorld.copy(screen.matrixWorld);
   if(!shown)return;
   cut();
   const t=phase+60;
   move(t,OrbitPath.now.launches);
 };
}
