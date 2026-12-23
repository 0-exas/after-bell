// 皮卡丘打排球。封面：黃色機器人躍起扣球，紅色對手撲救，夕陽、棕櫚與海。
// 典故：球碰到網頂的金蝶 → 時間放慢，世界拆成線框，看見球的落點和對手怎麼想 → 接三球 → 還原。
Reels.volley=(kit,show)=>{
 const {T,V,PI,put,group,mats,rbox,rod,ball,pill,cone,donut,paint,lit,clamp,mix,near,sfx,canvas,visor}=kit,{input}=show;
 const TUNE={win:5,walk:7.8,rival:5,ballG:11.4,g:24,jump:10,bump:9.5,spike:14.5,slow:.55,learn:3,idle:3};
 const R=.62,HALF=8.6,NET=2.5;
 const world=kit.world({fov:28,reach:13,key:0xffc48a,power:2.9,rim:0x4d7dff,rimPower:3,sky:0x6a8cff,ground:0x7a3a2a,fill:.9,env:.5,from:[7,9,9],back:{top:0x0a1c86,mid:0xd8543a,low:0x0a2f7a,horizon:.53,rays:.35,cells:.55,sun:[.68,.565,.052,1],sunny:0xff9a48}}),{scene}=world;let A=1.78;
 // ── 海、沙灘、棕櫚
 const set=group(scene),sea=put(set,new T.PlaneGeometry(160,60,1,1),new T.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:'varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader:`varying vec3 p;uniform float t;float h(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}float n(vec2 a){vec2 i=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float d=clamp((-p.z-7.)/46.,0.,1.);float w=n(vec2(p.x*.5+t*.4,p.z*1.5+t))*.6+n(vec2(p.x*1.4-t*.5,p.z*3.4))*.4;vec3 c=mix(vec3(.015,.24,.42),vec3(.02,.07,.3),d);c+=vec3(.06,.22,.34)*smoothstep(.55,.85,w)*(1.-d*.6);
   float path=exp(-pow((p.x-9.-(-p.z)*.16)/(2.2+(-p.z)*.09),2.));c+=vec3(1.,.42,.16)*path*smoothstep(.46,.74,w)*1.5;
   float shore=p.z+8.2+sin(p.x*.5+t*.6)*.5+sin(p.x*1.3-t*.4)*.2;for(int i=0;i<3;i++){float k=abs(shore+float(i)*1.5+.4*sin(t*.5+float(i)*2.));c+=vec3(.8,.9,1.)*smoothstep(.34,.0,k)*(.35+.65*n(p.xz*vec2(2.,4.)))*(1.-float(i)*.28);}
   gl_FragColor=vec4(c,1.);}`}),0,-.32,-37);sea.rotation.x=-PI/2;sea.receiveShadow=sea.castShadow=false;
 const sandMap=canvas('sand',512,512,(g,w,h)=>{g.fillStyle='#dba566';g.fillRect(0,0,w,h);let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<9000;i++){g.fillStyle=r()<.5?'#f3c98a55':'#9a643855';g.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}for(let i=0;i<90;i++){g.strokeStyle='#a56c3c3c';g.lineWidth=3;g.beginPath();const y=r()*h,x=r()*w;g.moveTo(x,y);g.quadraticCurveTo(x+40,y-9,x+90,y+3);g.stroke()}});sandMap.wrapS=sandMap.wrapT=T.RepeatWrapping;sandMap.repeat.set(9,4);
 const sandMat=kit.keep('sandMat',()=>new T.MeshStandardMaterial({map:sandMap,roughness:.95}));const beach=put(set,new T.PlaneGeometry(90,20,60,12),sandMat,0,-.02,1.4);beach.rotation.x=-PI/2;const front=put(set,new T.PlaneGeometry(90,40),sandMat,0,-.12,31);front.rotation.x=-PI/2;front.castShadow=false;beach.castShadow=false;{const p=beach.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,(y<-3.2||y>3.2||Math.abs(x)>10?.22*Math.sin(x*.9+y)+.14*Math.sin(x*2.1-y*1.4):0)-(y>7.5?(y-7.5)*.22:0))}beach.geometry.computeVertexNormals()}
 const rope=paint(0xf6efe0,{roughness:.8}),court=group(scene);for(const z of [-2.3,2.3])put(court,rbox(HALF*2+.6,.05,.13,.02),rope,0,.02,z);for(const x of [-HALF-.25,HALF+.25])put(court,rbox(.13,.05,4.6,.02),rope,x,.02,0);
 const dusk=paint(0x101a4a,{roughness:.9,clearcoat:0});
 const leaf=kit.keep('leaf',()=>{const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(1.2,1.1,2.9,-.7);for(let i=0;i<8;i++){const x=2.7-i*.34;s.lineTo(x,-.1-.7*Math.sin(i*.42+.3)-.12);s.lineTo(x-.14,.12)}s.lineTo(0,0);return new T.ShapeGeometry(s,10)}),leafMat=kit.keep('leafMat',()=>new T.MeshStandardMaterial({color:0x123a52,roughness:.8,side:T.DoubleSide,emissive:0x061030}));
 const palms=[[-12.5,-7.5,1.35,.14],[-9.8,-9.5,1,-.1],[-15,-10,1.6,.2],[14.2,-9.5,1.25,-.16],[17,-12,1.5,.1]].map(([x,z,s,lean])=>{const g=group(set,x,-.1,z);g.scale.setScalar(s);let px=0;for(let i=0;i<8;i++){const m=put(g,rod(.15-.007*i,.18-.007*i,.82,9),dusk,px,i*.74+.35,0);m.rotation.z=-lean*i*.32;px+=lean*i*.24}const top=group(g,px,6.1,0);for(let i=0;i<9;i++){const l=put(top,leaf,leafMat,0,0,0,[1,1,1]);l.rotation.set(0,i/9*PI*2,.1+.24*Math.sin(i*2.1));l.castShadow=false}g.userData.top=top;return g});
 // ── 網
 const netMap=canvas('net',512,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#fff8e8';g.lineWidth=5;for(let x=0;x<=w;x+=32){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}for(let y=0;y<=h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}});
 const net=group(scene);for(const z of [-2.5,2.5]){put(net,rod(.09,.11,NET+.3,14),mats.steel,0,(NET+.3)/2,z);put(net,ball(.13),mats.gold,0,NET+.32,z)}
 const mesh=put(net,new T.PlaneGeometry(5,1.5),kit.keep('netMat',()=>new T.MeshStandardMaterial({map:netMap,transparent:true,alphaTest:.3,side:T.DoubleSide,roughness:.9})),0,NET-.75,0);mesh.rotation.y=PI/2;put(net,rbox(.09,.17,5,.03),paint(0xe5392f,{roughness:.6}),0,NET,0);
 // ── 機器人
 const face=(mood,red)=>canvas('bot'+mood+red,256,192,(g,w,h)=>{g.fillStyle='#05070f';g.fillRect(0,0,w,h);g.fillStyle='#5cf4ff';g.shadowColor='#2fd8ff';g.shadowBlur=14;const px=(x,y,m)=>m.forEach((r,j)=>[...r].forEach((c,i)=>c==='1'&&g.fillRect(x+i*11,y+j*11,9,9)));
  const eye=mood==='win'?['.111.','1...1','1...1']:mood==='sad'?['1....','.11..','.111.','.111.']:['....1','..111','.1111','.111.','.111.'];px(44,48,eye);px(158,48,eye.map(r=>[...r].reverse().join('')));px(106,124,mood==='sad'?['.11.','1..1']:mood==='win'?['1111','1111','.11.']:['1..1','.11.']);});
 function bot(color,red,dir){
  const root=group(scene),body=group(root,0,1.08,0),shell=paint(color,{roughness:.24,clearcoat:1,metalness:.1}),white=paint(0xf2ede2,{roughness:.35}),accent=paint(0xe23a34,{roughness:.35}),joint=mats.iron;
  put(body,ball(.72),shell,0,0,0,[1,.96,.94]);put(body,visor(.735,1.75,1.15),mats.black,0,.08,-.01);const screen=put(body,visor(.745,1.6,1.02),kit.keep('face'+color,()=>new T.MeshBasicMaterial({map:face('go',red)})),0,.08,-.01);
  for(const s of [-1,1]){const e=put(body,rod(.24,.26,.16,24),red?white:accent,s*.68,.05,0);e.rotation.z=PI/2;put(body,rod(.14,.14,.2,20),shell,s*.7,.05,0).rotation.z=PI/2;const f=put(body,cone(.13,.34,4),shell,s*.3,.72,0,[.7,1,1.4]);f.rotation.z=-s*.3}
  for(let i=0;i<3;i++)put(body,rbox(.34,.035,.04,.012),joint,.2,-.36-i*.08,.6-i*.05).rotation.x=.4;
  const arm=s=>{const p=group(body,s*.68,-.12,0),fore=[];for(let i=0;i<3;i++)put(p,rod(.105,.105,.13,14),i%2?joint:white,0,-.08-i*.14,0);const g=group(p,0,-.58,0);put(g,ball(.23),white);put(g,ball(.2),accent,0,.02,-.07);for(let i=0;i<3;i++)put(g,pill(.06,.12),white,(i-1)*.12,-.2,0);const th=put(g,pill(.06,.1),white,-s*.2,-.05,.05);th.rotation.z=s*.9;return p},arms=[arm(-1),arm(1)];
  const legs=[-1,1].map(s=>{const p=group(body,s*.28,-.6,0);put(p,rod(.12,.1,.2,14),joint,0,-.06,0);put(p,rod(.17,.2,.26,16),white,0,-.24,0);put(p,ball(.21),accent,0,-.4,.07,[.95,.55,1.4]);put(p,ball(.21),white,0,-.35,.05,[.9,.55,1.25]);return p});
  let turn=dir;return {root,body,screen,mood:m=>screen.material.map=face(m,red),pose(t,dt,p){const air=p.y>.02,w=t*14,k=Math.min(1,Math.abs(p.vx||0)/4);turn=near(turn,dir,8,dt);root.position.set(p.x,p.y,0);root.rotation.y=turn*.72;root.scale.setScalar(1.12);
   body.position.y=1.08+(air?0:Math.abs(Math.sin(w))*.08*k+.02*Math.sin(t*3));body.rotation.x=air?.1:.12*k*dir*(p.vx>0?1:-1);body.rotation.z=air?-dir*.16:0;p.swing=near(p.swing||0,0,7,dt);
   arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.x=air?-2.2-p.swing*1.1:p.swing>.05?-1.5*p.swing-.3:-.5+Math.sin(w+i*PI)*.8*k;a.rotation.z=s*(air?.5:.35)});legs.forEach((l,i)=>l.rotation.x=air?(i?.9:-.35):Math.sin(w+i*PI)*.8*k);
   root.scale.y=1.12*(1-.16*(p.squash=near(p.squash||0,0,10,dt)))}};
 }
 const me={o:bot(0xffb81e,false,1),side:-1},cpu={o:bot(0xd8332e,true,-1),side:1};
 const skin=canvas('ballskin',512,256,(g,w,h)=>{const c=['#f4ede0','#f0b52a','#e2433a'];for(let i=0;i<9;i++){g.fillStyle=c[i%3];g.beginPath();g.moveTo(i*w/9,0);g.bezierCurveTo(i*w/9+40,h*.33,i*w/9-40,h*.66,i*w/9,h);g.lineTo((i+1)*w/9,h);g.bezierCurveTo((i+1)*w/9-40,h*.66,(i+1)*w/9+40,h*.33,(i+1)*w/9,0);g.fill();g.strokeStyle='#8a6a4a88';g.lineWidth=3;g.stroke()}});
 const orb=put(scene,ball(R),kit.keep('orb',()=>new T.MeshPhysicalMaterial({map:skin,roughness:.5,clearcoat:.4}))),shades=[1.5,1.5,1.1].map(s=>kit.blob(scene,s)),trail=Array.from({length:9},()=>kit.halo(scene,0xffc06a,1,0)),bug=kit.butterfly(scene),fx=kit.sparks(scene);
 // ── 拆解狀態的標示：預測路徑、落點圈、對手腦中的判斷。
 const wire=new T.MeshBasicMaterial({color:new T.Color(0x3fd0ff).multiplyScalar(1.1),wireframe:true,transparent:true,opacity:.13}),hotWire=new T.MeshBasicMaterial({color:new T.Color(0xffc24a).multiplyScalar(1.7),wireframe:true,transparent:true,opacity:.5}),marks=group(scene),dots=Array.from({length:30},()=>put(marks,rbox(.13,.13,.13,.03),lit(0xffd070,1.8)));
 const ring=put(marks,donut(.75,.05),lit(0xffc24a,2));ring.rotation.x=PI/2;const floor=new T.GridHelper(44,44,0x2f7dff,0x173f9a);floor.position.y=.01;marks.add(floor);
 const note=()=>{const c=document.createElement('canvas');c.width=768;c.height=128;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false}));s.scale.set(5.4,.9,1);marks.add(s);let last='';return {s,set(text,color='#bff2ff'){if(text===last)return;last=text;const g=c.getContext('2d');g.clearRect(0,0,768,128);g.font='600 50px CircleTC,"AB Fill",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(text,384,66);t.needsUpdate=true}}},where=note(),mind=note();
 const solid=[];[me.o.root,cpu.o.root,orb,net].forEach(g=>g.traverse(m=>m.isMesh&&solid.push([m,m.material,g===orb])));
 function xray(on){solid.forEach(([m,own,hot])=>m.material=on?hot?hotWire:wire:own);set.visible=court.visible=!on;marks.visible=on;const back=world.back;back.sun.value.w=on?0:1;back.rays.value=on?.25:.35;[['top',0x0a1c86,0x0a1a70],['mid',0xd8543a,0x050b38],['low',0x0a2f7a,0x02041a]].forEach(([k,day,cut])=>back[k].value.set(on?cut:day));shades.forEach(s=>s.visible=!on)}
 let b,p1=0,p2=0,wait=0,lore=0,saves=0,hits=0,idle=0,flash=0,touch=0,think='',rally=0,after=0;
 const g=TUNE.ballG;
 function serve(side){for(const p of [me,cpu])Object.assign(p,{x:p.side*5.2,y:0,v:0,vx:0,cool:0,smash:0});b={x:side*5.2,y:5.4,vx:0,vy:0,spin:0,hot:0};wait=.8;rally=0}
 function start(){p1=p2=0;lore=saves=hits=0;idle=0;xray(false);serve(-1);me.o.mood('go');cpu.o.mood('go');board();show.hint('[←] [→] 移動，[空白鍵] 起跳。在空中再按一次，扣球','左右移動，按跳。在空中再按一次，扣球')}
 const board=()=>show.score(p1,': '+p2);
 // 往前推算球的路，電腦對手和標示共用同一份結果。
 function predict(steps){const q={x:b.x,y:b.y,vx:b.vx,vy:b.vy},out=[];let t=0;for(let i=0;i<260&&q.y>R;i++){roll(q,.02);t+=.02;if(steps&&i%6===0&&out.length<steps)out.push([q.x,q.y])}return {x:q.x,t,out}}
 function roll(q,dt){
  const ox=q.x,oy=q.y;q.vy-=g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;let hit=false;if(q.y>10.2){q.y=10.2;q.vy=-Math.abs(q.vy)*.6}
  if(Math.abs(q.x)>HALF+.1-R*.3){q.x=Math.sign(q.x)*(HALF+.1-R*.3);q.vx*=-.96;hit=true}
  if(Math.abs(q.x)<R*.75&&q.y<NET+R&&oy>=NET+R*.5&&q.vy<0){q.y=NET+R;q.vy=Math.abs(q.vy)*.7+1;if(Math.abs(q.vx)<1.2)q.vx=(q.x>=0?1:-1)*1.6;hit='net'}
  else if(q.y<NET+R*.4&&(Math.abs(q.x)<R*.8||ox*q.x<0)){q.x=(ox<0?-1:1)*R*.82;q.vx*=-.7;hit='net'}
  return hit;
 }
 function strike(p){
  if(p.cool>0||Math.hypot(b.x-p.x,b.y-p.y-1.35)>1.72)return;const dir=-p.side,high=p.y>.5;p.cool=.32;p.swing=1;b.y=Math.max(b.y,p.y+2.15);
  if(p.smash>0&&high){const s=TUNE.spike,time=Math.abs(b.x)/s;b.vx=dir*s;b.vy=Math.min(2.5,(NET+R+.35-b.y)/Math.max(.08,time)+.5*g*time);b.hot=1;p.smash=0;sfx.hit();sfx.boom();world.shake(1.1);flash=.18;fx.burst(b.x,b.y,.5,{n:26,color:0xffe08a,power:8,up:1})}
  else{b.vx=dir*(high?6.3:5.3)+(b.x-p.x)*1.25;b.vy=high?TUNE.bump+.6:TUNE.bump;b.hot=0;sfx.hit();fx.burst(b.x,b.y-.4,.5,{n:7,color:0xffe9c0,power:3})}
  rally++;hits++;if(p===me&&lore===1){saves++;show.score(saves,'/ 3 球');if(saves>=TUNE.learn)reveal()}
 }
 function leap(p){if(p.y<=0){p.v=TUNE.jump;p.y=.01;p.squash=-1;sfx.jump();if(lore!==1)fx.burst(p.x,.1,.3,{n:8,color:0xe8b878,power:2.6,up:2.4,size:.1,glow:.7})}else if(p.smash<=0)p.smash=.42}
 // 電腦的判斷只有三條，拆解時照原樣寫在它頭上。
 function brain(p,dt,speed){
  const mine=l=>l.x*p.side>0,l=predict();let goal=p.side*5.2;
  if(mine(l)){goal=l.x+p.side*.35;think=Math.abs(goal-p.x)<.4?'到位了，等球落下':goal>p.x?'落在我這邊，往右':'落在我這邊，往左'}else think='落在對面，回中間';
  const d=clamp(goal-p.x,-speed*dt,speed*dt);p.x+=d;p.vx=dt?d/dt:0;
  if(mine(l)&&b.vy<0&&b.x*p.side>0&&Math.abs(b.x-p.x)<1.2&&b.y>2.6&&b.y<4.7&&p.y<=0&&Math.abs(b.x)<6){think='高度到了，起跳';leap(p)}
  if(p.y>.7&&p.smash<=0&&Math.abs(b.x)<5.5&&rally%3===2)p.smash=.3;
 }
 function reveal(){lore=2;xray(false);flash=.7;sfx.found();show.hush();show.say('原作沒有公開程式。');show.say('gorisanson 拆開執行檔，把球的算法和電腦的判斷，一條條找了回來。',0,()=>show.learn());board()}
 function enter(){lore=1;saves=0;xray(true);flash=.7;world.shake(1);sfx.boom();show.hush();show.say('畫面被拆開了。球要落在哪，對手在想什麼，全都看得見。');show.say('站到金色圓環裡，接到三球。');show.score(0,'/ 3 球')}
 function point(){
  const left=b.x<0;fx.burst(b.x,.2,.3,{n:26,color:0xe8b878,power:5,up:5,glow:.8});sfx.land();world.shake(.5);
  if(lore===1)return serve(-1);
  left?p2++:p1++;board();(left?cpu:me).o.mood('win');(left?me:cpu).o.mood('sad');after=1.2;b.dead=true;
  if(p1>=TUNE.win||p2>=TUNE.win){left?sfx.boom():sfx.found();show.over(left?'電腦先拿到 '+TUNE.win+' 分':'你拿下這場，'+p1+' 比 '+p2)}
 }
 function body(p,dt){p.v-=TUNE.g*dt;p.y=Math.max(0,p.y+p.v*dt);if(p.y===0){if(p.v<-3)p.squash=1;p.v=0}p.cool-=dt;p.smash-=dt;p.x=p.side<0?clamp(p.x,-HALF+.4,-1):clamp(p.x,1,HALF-.4)}
 function draw(dt,t){
  me.o.pose(t,dt,me);cpu.o.pose(t,dt,cpu);orb.position.set(b.x,b.y,0);orb.rotation.z-=b.vx*dt*.9;orb.rotation.x=.4;
  shades[0].position.set(me.x,.04,0);shades[1].position.set(cpu.x,.04,0);shades[2].position.set(b.x,.05,0);for(let i=trail.length-1;i>0;i--){trail[i].position.lerp(trail[i-1].position,Math.min(1,dt*34));}trail[0].position.set(b.x,b.y,-.2);trail.forEach((h,i)=>{h.material.opacity=near(h.material.opacity,b.hot?.5*(1-i/9):0,12,dt);h.scale.setScalar(1.9-i*.12)});
  sea.material.uniforms.t.value=t;palms.forEach((g,i)=>{g.userData.top.rotation.z=.06*Math.sin(t*1.1+i);g.userData.top.rotation.x=.05*Math.sin(t*.8+i*2)});
  let y=NET+1.15+.25*Math.sin(t);if(lore===0&&(p1+p2>=2||hits>6)&&Math.abs(b.x)<5&&b.x*b.vx<0){const k=Math.abs(b.x/b.vx);y=clamp(b.y+b.vy*k-.5*g*k*k,NET+.6,7)}lore===0?bug.update(t,dt*1.6,0,y,0):bug.update(t,dt,lore===1?0:A<1?3:7,lore===1?NET+1.1:5.6,.4);
  if(lore===1){const l=predict(30);dots.forEach((d,i)=>{const o=l.out[i];d.visible=!!o;if(o)d.position.set(o[0],o[1],0)});ring.position.set(l.x,.08,0);ring.scale.setScalar(1+.12*Math.sin(t*8));where.set('落點　'+(l.x<0?'左':'右')+' '+Math.abs(l.x).toFixed(1)+' 公尺，'+l.t.toFixed(1)+' 秒後','#ffd98a');where.s.position.set(clamp(b.x,A<1?-5:-6.2,A<1?5:6.2),b.y+1.25,0);mind.set(think);mind.s.position.set(clamp(cpu.x,-9,A<1?4:6.6),cpu.y+3.1,0)}
  flash=Math.max(0,flash-dt*1.8);show.effect('flash',flash);fx.update(dt);
 }
 function update(dt0,t){
  const dt=lore===1?dt0*TUNE.slow:dt0,h=k=>input.held.has(k)?1:0,dir=h('ArrowRight')-h('ArrowLeft'),act=['Space','ArrowUp'].some(k=>input.tap.has(k));idle=dir||act?0:idle+dt0;
  if(after>0){after-=dt0;if(after<=0){me.o.mood('go');cpu.o.mood('go');serve(b.x<0?-1:1)}body(me,dt);body(cpu,dt);return draw(dt,t)}
  if(idle>TUNE.idle&&lore!==1)brain(me,dt,6.4);else{me.x+=dir*TUNE.walk*dt0;me.vx=dir*TUNE.walk;if(act){leap(me);if(p1+p2>0)show.hint('')}}
  brain(cpu,dt,TUNE.rival+Math.min(1.4,(p1-p2)*.35));body(me,dt);body(cpu,dt);
  if(wait>0){wait-=dt0;b.y=5.4+.12*Math.sin(t*5);return draw(dt,t)}
  const hit=roll(b,dt);b.hot*=.995;if(hit)sfx.land();strike(me);strike(cpu);
  if(lore===0&&(Math.hypot(b.x-bug.root.position.x,b.y-bug.root.position.y)<1.25||hit==='net'&&p1+p2>=3&&b.y>NET))enter();
  if(b.y<R){b.y=R;point()}
  draw(dt,t);
 }
 return {world,keys:['ArrowLeft','ArrowRight','ArrowUp','Space'],pad:[['ArrowLeft','←'],['ArrowRight','→'],['Space','跳']],start,update,rest(dt,t){if(b.dead)after=0;draw(dt,t)},peek:()=>({me,cpu,b,predict,lore,saves,p1,p2}),
  fit(a){A=a;const tall=a<1;world.frame({w:tall?18:20.5,h:10.6,y:tall?3.2:3.75,yaw:tall?6:9,tilt:7,aspect:a});world.back.horizon.value=tall?.58:.6;world.back.sun.value.y=tall?.6:.635}};
};
