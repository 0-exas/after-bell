// 六款遊戲共用的攝影棚：燈、布景、鍵帽、角色、金蝶與火花。造型都對著光碟封面做，全部由程式建模。
// 白話說，封面上的小男孩、礦工、鍵帽平台，在這裡各有一個可以動的立體版，六款遊戲從這裡借。
window.Reels={};
function createKit({T,renderer}){
 const {PI,sin,cos,min,max,abs,random,exp,hypot}=Math;
 const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,k)=>a+(b-a)*k,smooth=x=>(x=clamp(x),x*x*(3-2*x));
 const near=(a,b,rate,dt)=>mix(a,b,1-exp(-rate*dt));
 const V=(...a)=>new T.Vector3(...a);
 const cache=new Map(),keep=(k,f)=>cache.has(k)?cache.get(k):(cache.set(k,f()),cache.get(k));

 // ── 反光板。藍色大光從上方來，配一條暖光，塑膠和金屬才有封面那種亮邊。
 const env=(()=>{
  const room=new T.Scene();room.background=new T.Color(0x0b1238);
  for(const [x,y,z,w,h,c,p] of [[0,8,2,14,5,0xdfeaff,5],[-8,2,4,3,12,0xfff1dc,5],[8,1,-2,3,12,0x3f66ff,8],[0,-6,2,14,6,0x18268a,2],[3,3,9,2,8,0xffffff,3]]){
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(p),side:T.DoubleSide}));
   m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m);
  }
  const g=new T.PMREMGenerator(renderer),map=g.fromScene(room,.03,.1,60).texture;g.dispose();return map;
 })();

 // ── 材質
 const paint=(color,o={})=>keep('m'+color+JSON.stringify(o),()=>new T.MeshPhysicalMaterial({color,roughness:.52,metalness:0,clearcoat:.25,clearcoatRoughness:.45,...o}));
 const mats={
  ivory:paint(0xd8cfba,{roughness:.46,clearcoat:.4}),ivoryDark:paint(0x9d957f),
  tray:paint(0x2446a8,{roughness:.3,metalness:.35,clearcoat:.7}),
  steel:paint(0xaebbd4,{metalness:.9,roughness:.26}),iron:paint(0x39435e,{metalness:.8,roughness:.4}),
  gold:paint(0xffb52e,{metalness:.86,roughness:.27,emissive:0x8a4300,emissiveIntensity:.5}),
  wood:paint(0x7c4a2a,{roughness:.75,clearcoat:.1}),
  black:paint(0x14141c,{roughness:.4}),white:paint(0xf4f3ef,{roughness:.4}),
  ice:paint(0x7fdcff,{roughness:.16,metalness:.05,clearcoat:1,clearcoatRoughness:.1,emissive:0x0b5c9c,emissiveIntensity:.55}),
  snow:paint(0xe9fbff,{roughness:.6,emissive:0x2c7bb8,emissiveIntensity:.25})
 };
 const lit=(color,power=1)=>keep('l'+color+power,()=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power)}));

 // ── 形體
 // 圓角方塊：每面中央是平的，邊角各切三段。top 讓上緣內縮，就是鍵帽。
 function rbox(w,h,d,r=.08,top=1){
  return keep(['r',w,h,d,r,top].join(),()=>{
   const n=5,g=new T.BoxGeometry(1,1,1,n,n,n).toNonIndexed(),p=g.attributes.position,q=g.attributes.normal,v=V(),half=.5/n;
   const b=[w/2-r,h/2-r,d/2-r];
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);const s=[Math.sign(v.x),Math.sign(v.y),Math.sign(v.z)];
    v.set(v.x-s[0]*half,v.y-s[1]*half,v.z-s[2]*half).normalize();
    const y=b[1]*s[1]+v.y*r,k=mix(1,top,smooth(y/h+.5));
    p.setXYZ(i,(b[0]*s[0]+v.x*r)*k,y,(b[2]*s[2]+v.z*r)*k);q.setXYZ(i,v.x,v.y+(1-top)*.35*(1-abs(v.y)),v.z);
   }
   q.needsUpdate=true;g.normalizeNormals();return g;
  });
 }
 const ball=(r=1,n=28)=>keep('b'+r+n,()=>new T.SphereGeometry(r,n,Math.ceil(n*.7)));
 const pill=(r,l)=>keep('p'+r+','+l,()=>new T.CapsuleGeometry(r,l,6,16));
 const cone=(r,h,n=20)=>keep('c'+r+','+h+n,()=>new T.ConeGeometry(r,h,n));
 const rod=(a,b,h,n=20)=>keep('o'+[a,b,h,n],()=>new T.CylinderGeometry(a,b,h,n));
 const donut=(r,t,arc=PI*2)=>keep('d'+[r,t,arc],()=>new T.TorusGeometry(r,t,12,36,arc));
 // 石塊：把球面往不同方向推凹凸，再用平面著色切出稜角。
 const stone=(seed=1)=>keep('s'+seed,()=>{
  const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,v=V();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const a=sin(v.x*3.1+seed)*.12+sin(v.y*4.3+seed*2.1)*.1+sin(v.z*3.7+seed*3.3)*.12;v.multiplyScalar(1+a);p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();return g;
 });
 function put(parent,geo,mat,x=0,y=0,z=0,s=1){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);Array.isArray(s)?m.scale.set(...s):m.scale.setScalar(s);
  m.castShadow=m.receiveShadow=!mat.transparent&&!mat.isMeshBasicMaterial;parent.add(m);return m;
 }
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g};

 // ── 字：鍵帽刻字、招牌、數字都畫成貼圖
 function print(text,{size=128,color='#1d1f2b',font='600 88px CircleTC,"AB Fill",sans-serif',w=1,glow}={}){
  return keep('t'+[text,size,color,font,w,glow],()=>{
   const c=document.createElement('canvas');c.height=size;c.width=size*w;const g=c.getContext('2d');
   g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;if(glow){g.shadowColor=glow;g.shadowBlur=size*.12}
   const m=g.measureText(text).width;g.translate(c.width/2,size*.53);if(m>c.width*.92)g.scale(c.width*.92/m,c.width*.92/m);g.fillText(text,0,0);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  });
 }
 // 自己畫一張貼圖：臉、招牌、磚牆、球皮都走這裡。
 const canvas=(name,w,h,draw)=>keep('v'+name,()=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t});
 // 貼在球面上的臉：只取球面正前方那一塊。
 const visor=(r,wide=1.7,tall=1.3)=>keep('i'+[r,wide,tall],()=>new T.SphereGeometry(r,32,24,PI/2-wide/2,wide,PI/2-tall/2,tall));
 // 把一段桿子架在兩點之間，用來做手臂和繩子。geo 的高要是 1。
 const UP=V(0,1,0),gap=V();
 function link(m,a,b){gap.subVectors(b,a);const l=gap.length()||.001;m.position.addVectors(a,b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UP,gap.multiplyScalar(1/l));m.scale.y=l;return m}
 const decal=(map,o={})=>keep('q'+map.uuid+JSON.stringify(o),()=>new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,...o}));
 const sheet=(w,h)=>keep('f'+w+','+h,()=>new T.PlaneGeometry(w,h));

 // 方向鍵的箭頭用圖形畫，避免字型沒有。
 function legend(name){
  if(!'←→↑↓'.includes(name)||!name)return print(name,{w:name.length>2?2:1});
  return keep('a'+name,()=>{
   const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#1d1f2b';
   g.translate(64,64);g.rotate({'↑':0,'→':PI/2,'↓':PI,'←':-PI/2}[name]);
   g.beginPath();g.moveTo(0,-38);g.lineTo(32,0);g.lineTo(12,0);g.lineTo(12,36);g.lineTo(-12,36);g.lineTo(-12,0);g.lineTo(-32,0);g.fill();
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  });
 }
 // 一顆鍵帽，頂面朝上。寬 w，深 1，高 .56。
 function cap(parent,name='',w=1,mat=mats.ivory){
  const g=group(parent);g.userData.body=put(g,rbox(w*.95,.56,.95,.11,.78),mat);
  if(name){const s=min(.62,w*.62);g.userData.mark=put(g,sheet(name.length>2?s*1.5:s,name.length>2?s*.75:s),decal(legend(name)),0,.286,0);g.userData.mark.rotation.x=-PI/2}
  return g;
 }

 // ── 角色
 const limb=(parent,x,y,z,r,l,mat)=>{const p=group(parent,x,y,z);put(p,pill(r,l),mat,0,-l/2,0);return p};
 function eyes(parent,x,y,z,r=.085,look=1){
  return [-1,1].map(s=>{const e=group(parent,s*x,y,z);put(e,ball(r),mats.white,0,0,0,[.86,1.12,.5]);put(e,ball(r*.56),mats.black,s*-.012*look,-.01,r*.36,[.9,1.15,.5]);put(e,ball(r*.18),lit(0xffffff,1.3),.02,.03,r*.62);return e});
 }
 // 封面的小學生。look 決定衣服、頭髮與配件，兩款遊戲、三個人共用。腳底在原點，高約 1.5。
 function kid(parent,look){
  const root=group(parent),body=group(root),o={root,body};
  const skin=paint(0xf3b98c,{roughness:.6,sheen:.4,sheenColor:0xff9a70}),shirt=paint(look.shirt,{roughness:.8}),pants=paint(look.pants,{roughness:.8}),hair=paint(look.hair||0x151626,{roughness:.36,clearcoat:.6}),shoe=paint(look.shoe||0xd42f3c,{roughness:.45});
  o.torso=put(body,pill(.2,.17),shirt,0,.66,0,[1.08,1,.92]);put(body,pill(.185,.02),pants,0,.5,0,[1.08,.8,.95]);
  o.legs=[-1,1].map(s=>{const p=limb(body,s*.115,.46,0,.085,.24,look.long?pants:skin);if(!look.long)put(p,rod(.12,.135,.17),pants,0,-.06,0);else put(p,rod(.1,.12,.27),pants,0,-.12,0);
   put(p,rod(.088,.088,.07),mats.white,0,-.27,0);put(p,ball(.13),shoe,0,-.35,.055,[.86,.68,1.36]);put(p,ball(.13),mats.white,0,-.405,.055,[.92,.32,1.46]);return p});
  o.arms=[-1,1].map(s=>{const p=limb(body,s*.23,.82,0,.068,.24,look.long?shirt:skin);put(p,rod(.1,.115,.15),shirt,0,-.04,0);put(p,ball(.09),skin,0,-.33,0);return p});
  const head=o.head=group(body,0,1.18,0);put(head,ball(.35),skin,0,0,0,[1,.95,.94]);
  for(const s of [-1,1])put(head,ball(.075),skin,s*.345,-.03,0,[.6,1,.8]);
  o.eyes=eyes(head,.125,-.01,.3,.088);put(head,ball(.03),paint(0xe59a70),0,-.085,.34);
  o.mouth=put(head,ball(.06),paint(0x8c2430,{roughness:.7}),0,-.18,.29,[1.1,.6,.4]);
  for(const s of [-1,1]){const b=put(head,pill(.017,.08),hair,s*.13,.13,.315);b.rotation.z=PI/2+s*.25}
  if(look.cap){
   put(head,keep('dome',()=>new T.SphereGeometry(.375,28,14,0,PI*2,0,PI*.5)),paint(look.cap),0,.06,-.01);const peak=put(head,rod(.27,.27,.035,28),paint(look.cap),0,.1,-.3,[1,1,.9]);peak.rotation.x=.2;
   for(let i=0;i<6;i++){const h=put(head,cone(.075,.2,8),hair,-.24+i*.096,.13,.29);h.rotation.set(1.2,0,(i-2.5)*.24)}
  }else{
   put(head,keep('hair',()=>new T.SphereGeometry(.385,28,18,0,PI*2,0,PI*.56)),hair,0,.045,-.045).rotation.x=-.28;
   for(let i=0;i<13;i++){const a=i/13*PI*2,h=put(head,cone(.1,.26,8),hair,sin(a)*.3,.21+.1*cos(i*2.3),cos(a)*.27-.03);h.rotation.set(cos(a)*1.15,0,-sin(a)*1.15)}
   for(let i=0;i<5;i++){const h=put(head,cone(.08,.22,8),hair,-.2+i*.1,.2,.28);h.rotation.set(2.5,0,(i-2)*.22)}
  }
  if(look.bag){const b=group(body,-.27,.52,-.1);put(b,rbox(.17,.24,.27,.05),paint(look.bag));put(b,rbox(.185,.1,.285,.04),paint(look.bag,{roughness:.35}),0,.08,0);const s=put(body,donut(.3,.022),paint(look.bag),-.02,.7,0,[.9,1.15,1]);s.rotation.set(0,PI/2-.2,.5)}
  if(look.scarf){const m=paint(look.scarf,{roughness:.85});put(body,donut(.17,.07),m,0,.93,0).rotation.x=PI/2;o.scarf=[0,1,2,3].map(()=>put(body,rbox(.17,.1,.05,.02),m,0,.9,-.2))}
  // t 是秒，run 是跑步強度，air 是 -1 落下、1 上升，0 在地上。side 是面向。
  let turn=0;
  o.pose=(t,dt,{run=0,air=0,side=0,sway=0})=>{
   turn=near(turn,side*1.05,14,dt);root.rotation.y=turn;
   const w=t*13,k=min(1,run);
   o.legs.forEach((l,i)=>{const s=i?1:-1;l.rotation.x=air?(air>0?s*.75-.2:s*.5-.35):sin(w)*s*.95*k;l.rotation.z=air<0?s*.42:0});
   o.arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.x=air?(air>0?-2.5*(i?1:.4):-.5):-sin(w)*s*1.1*k;a.rotation.z=s*(air<0?1.95+.25*sin(t*22+i):air>0?.4:.16+.03*sin(t*2.2))});
   body.position.y=air?0:abs(sin(w))*.07*k+(k<.1?.012*sin(t*2.6):0);body.rotation.x=air?0:.2*k;
   head.rotation.x=air<0?.18:air>0?-.22:0;o.mouth.scale.y=air?1.25:.55;
   o.scarf?.forEach((p,i)=>{const d=.13*(i+1),wave=sin(t*9-i*.8)*.05*(i+1);p.position.set(-.03*i,.92-(.03+.05*(1-min(1,run+abs(air))))*i*1.5+(air<0?.12*i:0)+wave,-.15-d*(.4+.6*min(1,run+abs(air))));p.rotation.x=wave*3});
  };
  return o;
 }

 // 金蝶：網站各處帶路的那一隻。遊戲裡它停在哪裡，典故就在哪裡。
 function butterfly(parent){
  const g=group(parent),shape=keep('wing',()=>{const s=new T.Shape();s.moveTo(0,0);s.bezierCurveTo(.1,.34,.44,.52,.56,.36);s.bezierCurveTo(.62,.18,.4,.04,.12,-.02);s.bezierCurveTo(.36,-.06,.42,-.28,.26,-.34);s.bezierCurveTo(.12,-.36,.04,-.16,0,0);return new T.ShapeGeometry(s,14)});
  const m=keep('wingmat',()=>new T.MeshBasicMaterial({color:new T.Color(0xffc044).multiplyScalar(2.1),side:T.DoubleSide,transparent:true,opacity:.94}));
  const w=[1,-1].map(s=>{const p=group(g);const q=put(p,shape,m);q.scale.x=s;return p});put(g,pill(.026,.24),lit(0xfff0c0,1.6));
  const glow=halo(g,0xffb63e,1.9,.5);
  return {root:g,glow,update(t,dt,x,y,z=.6){g.position.x=near(g.position.x,x+.3*sin(t*1.7),3.4,dt);g.position.y=near(g.position.y,y+.18*sin(t*2.9),3.4,dt);g.position.z=near(g.position.z,z+.2*cos(t*1.3),3.4,dt);
   const f=sin(t*15)*.95;w[0].rotation.y=-f;w[1].rotation.y=f;g.rotation.z=.25*sin(t*1.7);g.rotation.x=-.25}};
 }
 const softDot=keep('dot',()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#fff');r.addColorStop(.22,'#ffffff8a');r.addColorStop(.55,'#ffffff20');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)});
 function halo(parent,color,size,opacity=.6){
  const s=new T.Sprite(new T.SpriteMaterial({map:softDot,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(size);parent.add(s);return s;
 }
 // 腳下的柔影，讓角色踩得住地。
 const blob=(parent,w=1)=>{const m=put(parent,sheet(1,1),keep('blob',()=>new T.MeshBasicMaterial({map:softDot,color:0x000414,transparent:true,opacity:.6,depthWrite:false})),0,0,0,[w,w*.5,1]);m.rotation.x=-PI/2;return m};

 // ── 布景：一片永遠蓋滿畫面的底，光束從上方灑下，遠處飄著和封面相同的彩色小字符。
 function backdrop(scene,o={}){
  const u={top:{value:new T.Color(o.top??0x0a1a78)},mid:{value:new T.Color(o.mid??0x0a1150)},low:{value:new T.Color(o.low??0x050825)},ray:{value:new T.Color(o.ray??0x4f8dff)},
   rays:{value:o.rays??1},cells:{value:o.cells??1},horizon:{value:o.horizon??.5},sun:{value:new T.Vector4(...(o.sun||[0,0,0,0]))},sunny:{value:new T.Color(o.sunny??0xffb060)},aurora:{value:o.aurora??0},t:{value:0},shift:{value:new T.Vector2()},aspect:{value:1.78},out:{value:1}};
  const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:`varying vec2 q;uniform vec3 top,mid,low,ray,sunny;uniform vec4 sun;uniform vec2 shift;uniform float rays,cells,horizon,aurora,t,aspect,out_;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(vec2(i,3.)),h(vec2(i+1.,3.)),f);}
   vec3 field(vec2 p,float s,float seed){vec2 g=p*s,i=floor(g),f=fract(g)-.5;float r=h(i+seed);if(r<.9)return vec3(0.);
     vec2 d=(f+vec2(.24,.4))*vec2(8.4,7.5),e=abs(fract(d)-.5);float b=step(abs(f.x),.24)*step(abs(f.y),.4)*(1.-smoothstep(.26,.4,max(e.x,e.y)))*(.12+.88*step(.45,h(floor(d)+i+seed)));vec3 c=.55+.45*cos(6.283*(h(i+seed+9.)+vec3(0.,.33,.67)));
     return mix(vec3(.3,.55,1.),c,.75)*b*(.45+.55*sin(t*(.7+r*2.)+r*90.));}
   void main(){
     float y=q.y;vec3 c=y>horizon?mix(mid,top,smoothstep(horizon,1.,y)):mix(low,mid,smoothstep(0.,max(horizon,.001),y));
     vec2 p=vec2((q.x-.5)*aspect,q.y);
     float a=p.x/(1.5-q.y)*3.4;float beam=pow(n(a*1.7+t*.05),3.)*.9+pow(n(a*4.1-t*.08+7.),5.)*.8;
     c+=ray*beam*rays*smoothstep(.12,1.05,y)*(1.-.5*abs(q.x-.5));
     c+=cells*(field(p+shift*.35,17.,1.)+.6*field(p*1.02+shift*.18,29.,5.))*.55;
     if(aurora>0.){float w=.76+.06*sin(p.x*3.+t*.3)+.05*sin(p.x*7.1-t*.22);float d=y-w;c+=aurora*vec3(.08,.9,.62)*exp(-abs(d)*(d<0.?26.:7.))*(.5+.5*n(p.x*26.+t));}
     if(sun.w>0.){float d=length((q-sun.xy)*vec2(aspect,1.));c+=sunny*(smoothstep(sun.z,sun.z*.86,d)*1.4+.55*exp(-d*3.4))*sun.w;}
     gl_FragColor=vec4(c*out_,1.);
   }`}));
  u.out_=u.out;delete u.out;
  m.frustumCulled=false;m.renderOrder=-1000;scene.add(m);m.userData.u=u;return m;
 }
 // 一個遊戲一個世界：場景、鏡頭、三盞燈。
 function world(o={}){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(o.fov??28,1.6,.1,400);scene.environment=env;scene.environmentIntensity=o.env??.55;
  const back=backdrop(scene,o.back),key=new T.DirectionalLight(o.key??0xfff0dc,o.power??2.6),rim=new T.DirectionalLight(o.rim??0x4d7dff,o.rimPower??3.2),sky=new T.HemisphereLight(o.sky??0x7ea2ff,o.ground??0x1a1240,o.fill??.9);
  key.position.set(...(o.from||[-6,12,12]));rim.position.set(7,8,-10);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0006;key.shadow.normalBias=.03;
  const r=o.reach??14;Object.assign(key.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:60});
  scene.add(key,key.target,rim,sky);
  const at=V(),shaker={n:0};
  const w={scene,camera,key,rim,sky,back:back.userData.u,view:{w:10,h:10},shake:n=>{shaker.n=max(shaker.n,n)},
   // 讓 w×h 的場地完整入鏡。tilt 是俯角（度），aspect 不同時自動退遠。
   frame({w:W,h:H,x=0,y=0,z=0,tilt=0,aspect,yaw=0}){
    const half=Math.tan(camera.fov*PI/360),d=max(H/2/half,W/2/(half*aspect)),a=tilt*PI/180,b=yaw*PI/180;
    camera.aspect=aspect;at.set(x,y,z);
    camera.position.set(x+sin(b)*cos(a)*d+shaker.n*sin(shaker.n*91+performance.now()*.09)*.22,y+sin(a)*d+shaker.n*cos(performance.now()*.11)*.22,z+cos(b)*cos(a)*d);camera.lookAt(at);
    if(o.mist){scene.fog??=new T.Fog(o.mistColor??0x050a34);scene.fog.near=d+o.mist[0];scene.fog.far=d+o.mist[1]} // 霧跟著鏡頭距離走，直幅退遠時不會把場地蓋掉
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);w.view.h=2*d*half;w.view.w=w.view.h*aspect;w.back.aspect.value=aspect;
   },
   tick(t,dt){shaker.n*=exp(-7*dt);if(shaker.n<.01)shaker.n=0;w.back.t.value=t}};
  return w;
 }
 // 火花：網站點擊時迸出的那種圓角小方塊，一池 220 顆輪流用。
 function sparks(scene,count=220){
  const mesh=new T.InstancedMesh(rbox(1,1,1,.2),new T.MeshBasicMaterial(),count),M=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),c=new T.Color(),list=Array.from({length:count},()=>({life:0,p:V(),v:V(),s:0,spin:0,age:1,g:9}));
  mesh.frustumCulled=false;let head=0;for(let i=0;i<count;i++)mesh.setColorAt(i,c.set(1,1,1));scene.add(mesh);
  return {burst(x,y,z,{n=12,color=0xffc45c,power=5,size=.12,up=2,life=.7,g=11,glow=1.8}={}){
    for(let i=0;i<n;i++){const k=head=(head+1)%count,o=list[k],a=random()*PI*2,b=random();o.p.set(x,y,z);o.v.set(cos(a)*power*b,sin(a)*power*b+up,(random()-.4)*power*.6);o.life=o.age=life*(.6+random()*.6);o.s=size*(.5+random());o.spin=random()*9;o.g=g;mesh.setColorAt(k,c.set(color).multiplyScalar(glow))}
    mesh.instanceColor.needsUpdate=true;
   },update(dt){for(let i=0;i<count;i++){const o=list[i];if(o.life>0){o.life-=dt;o.v.y-=o.g*dt;o.p.addScaledVector(o.v,dt)}const s=o.life>0?o.s*min(1,o.life/o.age*2):0;M.compose(o.p,q.setFromEuler(e.set(o.spin*o.life,o.spin,0)),V(s,s,s));mesh.setMatrixAt(i,M)}mesh.instanceMatrix.needsUpdate=true}};
 }

 // ── 短音效，即時合成。重擊聲有錄製版，還沒備好時用這裡的 oldBoom（音效.js 的 SOUND.boom 可以整個切回來）。
 // 跟著控制列的喇叭開關，關掉就沒有聲音。和背景音樂共用同一個已解鎖的出口（音樂.js）。
 let audio;
 const audible=()=>document.getElementById('music-sound')?.getAttribute('aria-pressed')==='true';
 function tone(f,to,len,type='triangle',gain=.07,delay=0){
  if(!audible())return;try{audio??=Music.context();if(audio.state!=='running')audio.resume();const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(max(20,to),t+len);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0004,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len)}catch{}
 }
 const sfx={jump:()=>tone(300,620,.14),land:()=>tone(190,120,.08,'sine',.09),key:()=>tone(880,760,.04,'square',.025),coin:()=>{tone(990,990,.07,'square',.035);tone(1320,1320,.22,'square',.035,.07)},hit:()=>tone(160,55,.16,'sawtooth',.08),hurt:()=>tone(240,70,.3,'square',.05),boom:()=>{Music.duck(.65,.35);Clips.play('重擊-'+SOUND.boom,'重擊',{most:1})||sfx.thud()},thud:()=>{tone(110,28,.7,'sawtooth',.14);tone(70,24,.9,'square',.08)},found:()=>{Music.duck();[523,659,784,1047].forEach((f,i)=>tone(f,f,.3,'triangle',.055,i*.085))},reel:()=>tone(420,400,.03,'square',.014)};

 return {canvas,visor,link,T,renderer,PI,V,clamp,mix,smooth,near,paint,mats,lit,rbox,ball,pill,cone,rod,donut,stone,put,group,print,decal,sheet,legend,cap,limb,eyes,kid,butterfly,halo,blob,softDot,world,sparks,sfx,keep};
}
