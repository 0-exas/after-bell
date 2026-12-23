// 蓄力、命中、爆開、匯聚、傳遞、餘光。消行與落塊在 電腦課落塊.js，鍵盤上的河在 鍵盤光河.js，
// 這裡接上時間，並讓光沿電線走到主機與螢幕。全部由同一個捲動值控制。
const CHARGE={
 gather:45.5,   // 兩道光抵達出線口的頁面百分比，之後交給電線
 bulge:1.25,    // 光在線裡經過時，線被撐粗幾倍
 star:1         // 出線口匯聚的亮點
};
function createCharge({T,scene,parts,rigs,keys},ease){
 const {stack,spill,clears,clearAt,crack,shock}=LessonBlocks,{hit}=LessonBlocks.CLEAR;
 const V=(...a)=>new T.Vector3(...a),{sin,cos,PI,exp}=Math,sq=x=>x*x;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const at={value:0};

 const river=createRiver({T,scene,keys},ease),board=river.board;
 board.updateWorldMatrix(true,false);
 const port=board.worldToLocal(parts('KeyboardLeadSocket').getWorldPosition(V()));
 // 常駐於鍵盤原坐標，電腦課開關只改亮度，避免初次出現時重編所有機身材質。
 board.add(spill);spill.intensity=0;
 // 讓星芒流程在相同的繪製目標預熱方塊材質，不額外畫出物件。
 const seed=new T.Mesh(stack.children[0].geometry,LessonBlocks.blockMaterial);
 seed.visible=false;board.add(seed);

 const under=`
   if(surfacePass&&gl_FrontFacing&&abs(route.w-.5)<.1&&(dusk>.001||flood.y>.001||flood.z>.001||pour.z>.001||ringA.z>.001||ringB.z>.001)){
     // 光在鍵帽底下。鍵縫與側面由下往上變暗，頂面只透一點，刻字像背光鍵盤那樣亮起。
     vec3 b=(route.xyz-keyGrid)/cellSize;
     vec3 f=river(b.xz),n=normalize(vNormal),eye=-normalize(vViewPosition);
     float level=dot(inverseTransformDirection(n,viewMatrix),boardUp);
     float cap=smoothstep(.72,.96,level)*smoothstep(-.30,-.14,b.y);
     float low=smoothstep(.04,-.62,b.y);
     float under=(1.-cap)*mix(.42,1.3,low);
     vec3 blue=vec3(.008,.1,1.25),ice=vec3(.10,.70,1.9);
     vec3 lit=under*(blue*f.x*1.05+mix(blue,ice,.7)*f.z*.8+ice*f.y*.7);
     lit+=cap*(blue*f.x*.24+mix(blue,ice,.4)*f.y*.26+mix(blue,ice,.6)*f.z*.10);
     lit+=lamp*(ice*min(1.3,f.x*.8+f.y+f.z*.4));
     // 前緣帶著一圈酸性折射，只留在鍵帽倒角。
     float curve=smoothstep(.03,.7,length(fwidth(n))/max(.001,length(fwidth(b))));
     vec3 prism=dispersion(route.xyz,n,eye,.21+.05*sin(b.x*.4+b.z*.7)-flood.x*.8);
     lit+=prism*vec3(.55,.8,1.35)*curve*(f.y*.62+f.x*.10);
     gl_FragColor.rgb=gl_FragColor.rgb*(1.-dusk)*(1.-.3*min(1.,f.x*.7+f.y*.5))+lit*riverLight;
   }
 `;
 // 讓原本的酸性折射只通過一次。在鍵帽倒角、主機轉折及玻璃外框保留分色。
 const up={value:V(0,1,0)},seen=new Set();
 for(const [name,rig] of rigs)for(const o of rig.meshes){
   const a=o.geometry.attributes.scanPath;
   if(!a)continue;
   const code=name==='MousePlay'?4:name.startsWith('Speaker')?3:0;
   if(code){
     const lane=new T.BufferAttribute(new Float32Array(a.count).fill(code),1);
     o.geometry.setAttribute('follower',lane);
   }
 }
 // 主機外殼的貼圖格已經用滿，河只接到鍵盤的材質。
 const keyed=new Set(rigs.get('KeyboardPivot').meshes.map(o=>o.material));
 scene.traverse(o=>{
   const m=o.material;
   if(!o.geometry?.attributes.scanPath||!m?.isMeshStandardMaterial||seen.has(m))return;
   seen.add(m);
   const prev=m.onBeforeCompile,key=m.customProgramCacheKey(),wet=keyed.has(m);
   m.customProgramCacheKey=()=>key+(wet?'/river':'/relay');
   m.onBeforeCompile=function(sh,r){
     prev.call(this,sh,r);
     sh.uniforms.relayTime=at;
     if(wet)Object.assign(sh.uniforms,river.uniforms,{keyGrid:{value:board.position},cellSize:{value:board.scale.x},boardUp:up,
       lamp:{value:/legend/i.test(m.name)?1:0},riverLight:{value:RIVER.light}});
     sh.vertexShader='attribute float follower;varying float part;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npart=follower;');
     sh.fragmentShader='varying float part;uniform float relayTime;\n'+(wet?'uniform float cellSize,lamp,riverLight,dusk;uniform vec3 keyGrid,boardUp;\n'+river.field:'')+
       sh.fragmentShader.replace('#include <tonemapping_fragment>',`
       ${wet?under:''}
       if(relayTime>49.&&relayTime<66.&&surfacePass&&gl_FrontFacing&&route.w!=0.){
         vec3 p=route.xyz;
         float t=relayTime;
         float wake=0.,width=1.,keep=0.;
         if(route.w<0.){
           float r=length(vec3((p.x-6.)*.62,p.y-22.,(p.z+22.)*.52));
           wake=t-50.61-.111*r-.17*sin(.28*p.y-.14*p.x);
           width=1.04;
           keep=1.-smoothstep(54.1,57.5,t);
         }else if(abs(route.w-1.)<.1){
           float r=length(vec3(p.xy-vec2(0.,20.),.78*(p.z+23.)));
           wake=t-57.53-.088*r-.21*sin(p.y*.26+.13*p.x);
           if(part>2.)wake=t-59.48+.069*p.y;
           width=1.06;
           keep=1.-smoothstep(61.2,65.72,t);
         }else{
           wake=99.;
         }
         float u=wake/width;
         float front=exp(-u*u*2.1);
         float trail=exp(-pow(max(0.,u-.2),2.)*.64)*smoothstep(-.05,.25,u);
         float charge=keep*smoothstep(-.1,1.,u);
         vec3 n=normalize(vNormal),eye=-normalize(vViewPosition);
         float rim=1.-abs(dot(n,eye));
         float bend=smoothstep(.025,.72,length(fwidth(n))/max(.001,length(fwidth(p))));
         float edge=min(1.,bend*.79+rim*.69);
         float phase=.24*u+.21+.06*sin(p.x*.24+p.z*.41);
         vec3 prism=dispersion(p,n,eye,phase);
         float line=exp(-abs(u-.13*dot(n,vec3(.1,.48,.55)))*15.);
         vec3 blue=vec3(.015,.16,.97),mint=vec3(.13,.81,1.55);
         vec3 chroma=mix(blue,prism*1.43,.87*edge);
         vec3 light=front*(blue*.37+chroma*(.42+1.54*edge))+line*(.32+edge)*mint;
         light+=trail*(edge*chroma+.08*blue)+charge*(.17+edge*.51)*blue;
         float alpha=1.-smoothstep(64.5,66.,t);
         gl_FragColor.rgb=gl_FragColor.rgb*(1.-.59*front*alpha)+alpha*light*(part>3.5?.095:part>2.5?.31:route.w<0.?.37:.48);
       }
       #include <tonemapping_fragment>`);
   };
   m.needsUpdate=true;
 });
 const headLight=new T.PointLight(0x328cff,0,37,2);
 const bodyLight=new T.PointLight(0x3d6bff,0,56,2);
 scene.add(headLight,bodyLight);

 // 帶面沿曲線的法向展開。邊緣、內部絲光和脈衝都在曲線上，不穿透前方機件。
 function ribbon(parent,count,kind){
   const geo=new T.BufferGeometry(),attr=(n,size)=>{
     const a=new T.BufferAttribute(new Float32Array((count+1)*2*size),size);
     geo.setAttribute(n,a);return a;
   };
   const pos=attr('position',3),direction=attr('tangentPath',3),st=attr('uv',2);
   const indices=[];
   for(let i=0;i<=count;i++){
     const k=2*i;st.setXY(k,i/count,-1);st.setXY(k+1,i/count,1);
     if(i)indices.push(k-2,k-1,k,k,k-1,k+1);
   }
   geo.setIndex(indices);
   const uniforms={clock:at,head:{value:0},span:{value:.46},gain:{value:0},size:{value:1},kind:{value:kind}};
   const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms,transparent:true,premultipliedAlpha:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`
     uniform float head,span,size,kind,clock;
     attribute vec3 tangentPath;
     varying vec3 band;
     void main(){
       vec4 v=modelViewMatrix*vec4(position,1.);
       vec3 tangent=mat3(modelViewMatrix)*tangentPath;
       vec3 side=normalize(cross(tangent,normalize(v.xyz))+vec3(.00001));
       float age=(head-uv.x)/span;
       float fade=smoothstep(-.07,.04,age)*(1.-smoothstep(.22,1.,age));
       float swell=.58+.42*sin(uv.x*29.-clock*1.97+kind*1.93);
       v.xyz+=side*uv.y*size*mix(.34+.66*swell,.89,step(1.5,kind))*(.44+.56*fade);
       band=vec3(uv,age);gl_Position=projectionMatrix*v;
     }`,
    fragmentShader:`
      uniform float gain,kind,clock;
      varying vec3 band;
      void main(){
       float u=band.x,v=band.y,age=band.z;
       float amp=smoothstep(-.06,.05,age)*(1.-smoothstep(.16,1.,age));
       float wave=sin(u*23.-clock*2.1+kind*3.)*.13;
       float filament=.32*sin(u*25.-clock*2.6+kind);
       float cord=step(1.5,kind);
       float a=abs(v-wave*(1.-cord));
       float hot=exp(-a*18.),bloom=exp(-a*4.1);
       float edge=exp(-abs(v-filament)*36.)*(1.-cord);
       float peak=exp(-pow(abs(age-.08)*5.,2.));
       vec3 ink=mix(vec3(.035,.16,1.),vec3(.04,.49,1.),.5+.5*sin(u*15.-clock*2.));
       vec3 c=ink*(.55+1.3*peak)*bloom+vec3(.36,.85,1.2)*hot+vec3(.23,.54,1.)*edge;
       c+=vec3(.20,.06,.73)*exp(-abs(v+.26*cos(u*14.+clock))*15.)*(1.-cord);
       float heat=gain*amp*(1.-smoothstep(.66,1.,abs(v)));
       gl_FragColor=vec4(c*heat,min(1.,c.b*heat));
      }`
   }));
   LightInk.adopt(T,mesh.material);mesh.material.forceSinglePass=true;mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=7;parent.add(mesh);
   const dir=V();
   return {mesh,draw(points,head,span,gain,width){
     mesh.visible=gain>.001;
     if(!mesh.visible)return;
     uniforms.head.value=head;uniforms.span.value=span;uniforms.gain.value=gain;uniforms.size.value=width;
     for(let i=0;i<=count;i++){
       dir.subVectors(points[Math.min(i+1,count)],points[Math.max(i-1,0)]).normalize();
       const p=points[i];
       for(let j=i*2;j<=i*2+1;j++){
         pos.setXYZ(j,p.x,p.y,p.z);
         direction.setXYZ(j,dir.x,dir.y,dir.z);
       }
     }
     pos.needsUpdate=direction.needsUpdate=true;
   }};
 }


 // 兩道光匯入出線口時，亮點先收緊再放進電線。
 const star=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
   uniforms:{gain:{value:0},tight:{value:1}},...lightBlend(T),
   vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;
     vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*9.;v.z+=1.6;gl_Position=projectionMatrix*v;}`,
   fragmentShader:lightOut+`varying vec2 q;uniform float gain,tight;void main(){
     float r=length(q),edge=1.-smoothstep(.6,1.,r);
     vec3 c=vec3(.03,.2,1.)*exp(-r*3.4)+vec3(.2,.85,1.9)*exp(-r*r*46.*tight)+vec3(1.1,1.15,1.)*exp(-r*r*300.*tight);
     gl_FragColor=glowing(c*gain*edge);}`
 }));
 star.position.copy(port).add(V(.1,.55,-.1));star.renderOrder=9;star.visible=false;star.frustumCulled=false;board.add(star);

 const spot=V();
 // 頁面走到 t，兩次消行各自在哪一步。第一次的河只流到三分之一就熄，留一點餘光等第二次。
 function pour(t){
   river.begin();
   const a=clearAt(0),b=clearAt(1),[one,two]=clears,set={};
   const wave=shock.age<1.6?[shock.center,19*(1-exp(-shock.age*2.7)),shock.amp*exp(-shock.age*3.1),1.15]:null;
   star.visible=false;
   if(t<9||a<=0||t>=48.4){river.set({});return}
   if(b<.02){
     const u=clamp((a-.52)/.95),head=RIVER.reach*(1-(1-u)**2.2),q=a-hit;
     set.head=head;set.gain=.85*ease(.5,.64,a)*(1-ease(1.15,1.95,a));
     set.ember=.5*ease(.7,1.3,a)*(1-.52*ease(1.5,3.6,a));
     set.pour=[one.center,gone(one,a),.95*ease(hit,.5,a)*(1-ease(.95,1.5,a))];
     set.dusk=RIVER.dusk[0]*ease(.02,.3,a)*(1-ease(1.1,2,a));
     if(q>0)set.ring=[one.center,q*17,.62*exp(-q*4.2),.95];
     river.scatter({rows:one.rows,center:one.center,c:a,crack:d=>crack(one,d),fall:[.2,.5],head,fade:1-ease(1.05,1.6,a)});
   }else{
     const u=(t-pourAt())/(CHARGE.gather-pourAt()),head=u<0?0:u*(.82+.18*u),q=b-hit;
     set.head=Math.min(1.3,head);
     set.gain=1.12*ease(.5,.66,b)*(1-ease(CHARGE.gather-.3,CHARGE.gather+2,t));
     set.ember=.24*(1-ease(.5,.9,b));
     set.pour=[two.center,gone(two,b),1.25*ease(hit,.46,b)*(1-ease(1,1.7,b))];
     set.dusk=RIVER.dusk[1]*ease(.02,.34,b)*(1-ease(CHARGE.gather-1.5,CHARGE.gather+2.4,t));
     if(q>0)set.ring=[two.center,q*24,.95*exp(-q*2.7),1.2];
     river.scatter({rows:two.rows,center:two.center,c:b,crack:d=>crack(two,d),fall:[.2,.46],head,fade:1});
     // 真光源跟著下排那道走，鍵帽與桌面吃得到。
     const lamp=set.gain*ease(.02,.12,head)*(1-ease(CHARGE.gather,CHARGE.gather+1.1,t));
     river.paths[0].at(head,spot);spot.y=1.1;
     headLight.position.copy(board.localToWorld(spot));headLight.intensity=46*lamp;
     const near=ease(CHARGE.gather-1.7,CHARGE.gather,t)*(1-ease(CHARGE.gather+.1,CHARGE.gather+1.5,t));
     star.visible=near>.001;
     star.material.uniforms.gain.value=CHARGE.star*near;
     star.material.uniforms.tight.value=.45+1.3*ease(CHARGE.gather-1.5,CHARGE.gather+.2,t);
   }
   if(wave)set.shock=wave;
   river.set(set);
 }
 const gone=(e,c)=>c<hit?0:(c-hit)/(LessonBlocks.CLEAR.crack-hit)*Math.max(1,e.far-.5)+.5;
 // 最後兩行碎開到一半，河才開始往外流。
 const pourAt=()=>LessonBlocks.pageOf((clears[1].t+1)/(LessonBlocks.plan.beats+1)*100)+LessonBlocks.CLEAR.last*.5;

 const slack=createSlack(scene,ease);
 const wires=['KeyboardLeadCable','VideoLeadCable','MouseLeadCable'].map((name,j)=>{
   const cable=scene.getObjectByName(name),{position:a,scanPath:path}=cable.geometry.attributes;
   const count=a.count/8-1,points=Array.from({length:count+1},()=>V());
   const strip=j===2?null:ribbon(scene,count,2),shape=cordShape(count,true),swap=cordSwap(cable.geometry),{at:line}=shape;
   const device=['Keyboard','Video','Mouse'][j],from=parts(device+'LeadSocket'),to=parts(device+'End'),tower=parts('Tower');
   const F=V(),B=V(),back=V(),radius=[.16,.21,.18][j];
   let swollen=false;
   const core=j===2?null:new T.Mesh(cable.geometry,new T.ShaderMaterial({
     uniforms:strip.mesh.material.uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
     vertexShader:`
       attribute vec4 scanPath;varying float station;
       void main(){
         station=scanPath.z;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*.032,1.);
       }`,
     fragmentShader:`
       uniform float head,gain,span;varying float station;
       void main(){
         float age=(head-station)/span;
         float hot=smoothstep(-.054,.05,age)*(1.-smoothstep(.12,.92,age));
         vec3 col=vec3(.27,.91,2.3)+vec3(.87,.67,.4)*exp(-abs(age-.12)*6.);
         gl_FragColor=vec4(col,gain*(hot+.14*smoothstep(0.,.04,age)));
       }`
   }));
   if(core){
     LightInk.adopt(T,core.material);core.frustumCulled=false;core.renderOrder=6;core.visible=false;scene.add(core);
     for(let i=0;i<=count;i++)for(let k=0;k<8;k++)path.setZ(i*8+k,j?1-i/count:i/count);
     path.needsUpdate=true;
   }
   return {
     reset(){
       swap.restore();
       if(core)strip.mesh.visible=core.visible=false;
     },
     send(t){
       const bend=ease(15,21,t);
       if(!bend)return;
       swap.keep();
       cordEnd(from,F);cordEnd(to,B);
       back.set(0,0,-1).transformDirection(tower.matrixWorld);
       const u=(t-(j?54.22:45.67))/(j?4.33:5.22),headAt=u*1.03;
       const load=core?ease(-.02,.05,u)*(1-ease(.96,1.03,u)):0;
       if(bend<1){shape.spoil();swap.forget()}
       const moved=shape.lay(deskRoute(j,F,B,back,V));
       if(moved){
         for(let i=1;i<line.length;i+=3)line[i]=Math.max(radius+.01,line[i]);
         if(bend<1)cordBlend(line,a.array,1-bend);
         for(let i=0;i<=count;i++)points[j?count-i:i].set(line[3*i],line[3*i+1],line[3*i+2]);
       }
       // 光經過時線被撐鼓，前面略收，像把一大口能量吞過去。
       const swell=load>0;
       if(moved||swell||swollen)shape.wrap(radius,swell?i=>{
         const here=(j?1-i/count:i/count)-headAt;
         return 1+load*(CHARGE.bulge*exp(-sq((here+.015)/.022))-.12*exp(-sq((here-.05)/.03)));
       }:null);
       swap.put(shape,moved||swell||swollen);swollen=swell;
       if(!core)return;
       const gain=ease(-.06,.09,u)*(1-ease(1.03,1.30,u));
       if(gain>0){
         const head=u*1.03;
         strip.draw(points,head,.42,gain*1.45,2.7);
         river.thread(points,head,gain,radius);
         core.visible=true;
         const index=clamp(head)*count,left=Math.floor(index);
         headLight.position.copy(points[left]).lerp(points[Math.min(count,left+1)],index-left);
         headLight.intensity=260*gain;
       }
     }
   };
 });

 return {
   head:headLight,
   // hidden：手機在電腦整台隱去的段落（約 6～39%），六條線都看不見，不算也不送。
   before(t,hidden){
     // 六條線都換成桌面走線之後，播放器不必再算垂線（自適應電線.js，只有手機看這個）。
     Home.deskCords=t>=21.5||hidden;
     if(seed.parent&&t>0)board.remove(seed);
     at.value=t;
     if(!LessonBlocks.grid.visible)spill.intensity=0;
     slack.forEach(w=>w.reset());
     headLight.intensity=bodyLight.intensity=0;
     for(const w of wires)w.reset();
     up.value.set(0,1,0).transformDirection(board.matrixWorld);
     pour(t);
   },
   after(t,frame,hidden){
     if(t<9)return;
     if(!hidden){for(const w of slack)w.send(t);for(const w of wires)w.send(t)}
     if(t<36.32||t>84)return;
     // 光到接頭後經機殼的折射傳過去。沒有跨過實體外殼的發亮捷徑。
     if(t<57.9){
       const k=ease(50.15,54.86,t);
       bodyLight.position.copy(parts('Tower').localToWorld(V(13-26*k,20+10*sin(k*PI),-18+43*sin(k*PI))));
       bodyLight.intensity=205*ease(49.2,51.65,t)*(1-ease(54.65,56.57,t));
     }else{
       const k=ease(58,62.7,t);
       bodyLight.position.copy(V(21*(1-k),-16+6*k,-18+14*k).applyMatrix4(frame));
       bodyLight.intensity=240*ease(58,60.1,t)*(1-ease(60.8,63.1,t))+7*ease(61,64,t)*(1-ease(81,84,t));
     }
   }
 };
}
