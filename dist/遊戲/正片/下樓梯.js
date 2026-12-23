// 小朋友下樓梯。封面：黃衣男孩從鍵帽平台往下掉，頭上是整排尖刺。
// 規則參考 iPel 網頁重製（Apache 2.0）的平台種類、生命與速度，程式與造型重寫。
// 典故：撿到 500 日圓 → 隔壁綠衣同學坐下來一起掉 → 兩人再下五層。
Reels.shaft=(kit,show)=>{
 const {T,V,PI,put,group,cap,mats,rbox,cone,paint,clamp,near,sfx}=kit,{input}=show;
 const TUNE={rise:2.5,faster:.012,gravity:46,walk:7.2,spring:15.5,row:2.3,coinAt:5,together:5};
 const world=kit.world({fov:26,reach:15,power:2.9,env:.42,fill:.6,back:{top:0x1030a8,mid:0x070f52,low:0x03061f,rays:1.15,cells:1.3}});
 const {scene}=world,H=12.6,TOP=H/2-1.05;let W=20,aspect=1.7;
 // 天花板：一整條鋼梁與尖刺。兩側是往下捲的鍵盤牆。
 const roof=group(scene),N=46,spikes=new T.InstancedMesh(cone(.27,1.15,12),mats.steel,N),M=new T.Matrix4();spikes.castShadow=true;roof.add(spikes);
 for(let i=0;i<N;i++){M.makeRotationX(PI);M.setPosition((i-N/2+.5)*.62,TOP+.42+(i%2)*.1,0);spikes.setMatrixAt(i,M)}
 put(roof,rbox(30,1.6,2.2,.12),mats.iron,0,TOP+1.75,0);for(let i=0;i<24;i++)put(roof,kit.ball(.1,12),mats.steel,(i-11.5)*1.22,TOP+1.5,1.1);
 // 遠處的平台一層層沉進藍光裡。
 const far=Array.from({length:12},(_,i)=>{const g=group(scene,((i*7.7)%30)-15,((i*4.3)%22)-11,-8-(i%4)*5);put(g,rbox(3.6,.5,1.1,.1),paint(0x18308c,{roughness:.5}),0,-.5,0);
  for(let j=0;j<4;j++)put(g,rbox(.8,.5,.9,.1,.8),paint(0x8a94c4,{roughness:.7}),(j-1.5)*.88,0,0);g.scale.setScalar(.8);return g});
 const boy=kit.kid(scene,{shirt:0xffc61e,pants:0x1c2f7c,bag:0xb8202c}),pal=kit.kid(scene,{shirt:0x35c26a,pants:0x29406e,hair:0x3a2418,shoe:0x2a6fe0,bag:0x2b5dc0});
 const bug=kit.butterfly(scene),fx=kit.sparks(scene);
 const coin=group(scene);put(coin,kit.rod(.62,.62,.13,40),mats.gold).rotation.x=PI/2;put(coin,kit.donut(.55,.06),mats.gold,0,0,.05);
 for(const s of [1,-1]){const f=put(coin,kit.sheet(.95,.95),kit.decal(kit.print('500',{color:'#7a4300',font:'700 58px CircleTC'})),0,0,s*.075);if(s<0)f.rotation.y=PI}
 // ── 平台
 const kinds={
  floor:()=>[['','','→',''],['','↓','',''],['','','','']][Math.floor(Math.random()*3)],spring:()=>['Space'],left:()=>['←','←','←','←'],right:()=>['→','→','→','→'],spike:()=>[],fake:()=>['Esc','','']
 };
 const pool={},live=[];
 function make(kind,letters){
  const g=group(null),tray=g.userData.tray=put(g,rbox(3.7,.42,1.5,.1),kind==='spike'?mats.iron:mats.tray,0,-.62,0);put(g,rbox(3.74,.06,1.52,.02),kit.lit(0x6ea6ff,1.1),0,-.44,0).castShadow=false;
  const keys=g.userData.keys=(letters||kinds[kind]()).map((n,i,a)=>{const w=a.length===1?3.5:a.length===3&&i===0?1.7:a.length===3?.9:.88,x=a.length===1?0:a.length===3?[-.92,.42,1.32][i]:(i-1.5)*.9;
   const k=cap(g,n,w,kind==='fake'?paint(0xe8a29a,{roughness:.4,transparent:true,opacity:.82}):mats.ivory);k.position.set(x,-.28,0);k.rotation.x=.3;return k});
  if(kind==='spike')for(let i=0;i<9;i++)put(g,cone(.18,.62,10),mats.steel,(i-4)*.4,-.18,(i%2)*.3-.1);
  if(kind==='spring')for(let i=-1;i<2;i++)for(let j=0;j<3;j++){const c=put(g,kit.donut(.2,.045),mats.steel,i*1.2,-.78-j*.13,0);c.rotation.x=PI/2}
  return g;
 }
 function add(kind,x,y,letters){
  letters??=kind==='floor'?kinds.floor():undefined;const id=kind+(letters||''),g=(pool[id]||=[]).pop()||make(kind,letters);scene.add(g);g.scale.setScalar(1);g.rotation.set(0,0,0);
  const f={kind,id,g,x,y,w:3.7,t:0,on:false,dead:false,seen:new Set(),dip:0};live.push(f);return f;
 }
 const drop=f=>{f.g.removeFromParent();pool[f.id].push(f.g)};
 let speed,lowest,floors,time,lore,coinAt,coinOn,joined=false,shared,out,demo=0;
 const people=[{o:boy},{o:pal}];
 function born(p,x,y){Object.assign(p,{x,y,vx:0,vy:0,on:null,life:10,hurt:0,air:-1,run:0,side:0,gone:0,ai:0})}
 function row(y,first){
  const two=W>13&&Math.random()<.72,span=W/2-2.2;let xs=two?[-span*(.25+.7*Math.random()),span*(.25+.7*Math.random())]:[(Math.random()*2-1)*span];
  if(first)xs=W>13?[0,Math.random()<.5?-span:span]:[0];
  xs.forEach((x,i)=>{const r=Math.random();let kind='floor';
   if(!first&&floors>1)kind=r<.5?'floor':r<.62?'fake':r<.73?'spike':r<.82?'left':r<.91?'right':'spring';
   if(kind==='spike'&&!two)kind='floor';
   const f=joined&&kind==='floor'&&Math.random()<.5?add('floor',x,y,['','Z','X','']):add(kind,x,y);
   if(lore===1&&!coinOn&&i===0){coinOn=f;if(f.kind!=='floor'){drop(live.pop());coinOn=add('floor',x,y);}}
  });
  lowest=y;
 }
 function start(){
  while(live.length)drop(live.pop());speed=TUNE.rise;floors=0;time=0;coinOn=null;shared=0;out=false;lore=joined?2:0;
  for(let y=1.7;y>-H/2-3;y-=TUNE.row)row(y,y>1);
  born(people[0],0,1.7);people[0].on=live[0];born(people[1],1.2,1.7);people[1].on=joined?live[0]:null;pal.root.visible=joined;coin.visible=false;
  show.score(0,'層');show.pips(10,10);show.hint('[←] [→] 往下找平台踩，別被尖刺追上','按左右往下跳，別被尖刺追上');
 }
 function land(p,f){
  p.on=f;p.vy=0;f.t=0;f.dip=1;
  if(!f.seen.has(p)){f.seen.add(p);
   if(p===people[0]){floors++;show.score(floors,'層');if(floors===3)show.hint('','');if(lore===0&&floors===TUNE.coinAt)lore=1;
    if(joined&&lore===2&&!people[1].gone){shared++;if(shared===TUNE.together){lore=3;show.say('原作的 Windows 版，就有這個雙人模式。');show.say('黃衣用方向鍵，綠衣用 [Z] [X]，兩個人擠一個鍵盤。',0,()=>show.learn())}}}
  }
  if(f.kind==='spike'){harm(p,4);sfx.hurt()}else{p.life=Math.min(10,p.life+1);sfx.land();fx.burst(p.x,p.y,.4,{n:4,color:0xbfd4ff,power:1.6,up:1,size:.07,life:.35,glow:1})}
 }
 function harm(p,n){p.life-=n;p.hurt=1;if(p===people[0]){world.shake(1);sfx.hurt()}fx.burst(p.x,p.y+.7,.5,{n:10,color:0xff5a48,power:4})}
 function move(p,dir,dt,t){
  p.run=near(p.run,Math.abs(dir),16,dt);p.side=dir||p.side*.94;
  const belt=p.on?.kind==='left'?-3.1:p.on?.kind==='right'?3.1:0;
  p.x=clamp(p.x+(dir*TUNE.walk+belt)*dt,-W/2+.5,W/2-.5);
  if(p.on){
   const f=p.on;p.y=f.y;f.t+=dt;
   if(Math.abs(p.x-f.x)>f.w/2+.28)p.on=null;
   else if(f.kind==='spring'&&f.t>.13){p.vy=TUNE.spring;p.on=null;sfx.jump();f.dip=-1.6}
   else if(f.kind==='fake'&&f.t>.42){f.dead=true;p.on=null}
  }
  if(!p.on){
   const old=p.y;p.vy=Math.max(-17,p.vy-TUNE.gravity*dt);p.y+=p.vy*dt;
   if(p.vy<=0)for(const f of live)if(!f.dead&&Math.abs(p.x-f.x)<f.w/2+.28&&old>=f.y-speed*dt-.02&&p.y<=f.y){p.y=f.y;land(p,f);break}
  }
  if(p.y+1.8>TOP-.1){p.y=TOP-1.95;p.vy=-2;if(p.on){p.on.dead=p.on.kind==='fake';p.on=null}harm(p,5);p.y-=.35}
  p.air=p.on?0:p.vy>1?1:-1;p.hurt=Math.max(0,p.hurt-dt*1.6);
 }
 // 沒人按 Z、X 時，隔壁同學自己會玩：往下一層離他最近的平台走。
 function think(p){
  const next=live.filter(f=>!f.dead&&f.y<p.y-.6&&f.kind!=='spike').sort((a,b)=>(b.y-a.y)*1.4+Math.abs(a.x-p.x)*.2-Math.abs(b.x-p.x)*.2)[0];
  if(!next)return 0;if(p.on){const edge=next.x>p.on.x?1:-1;return Math.abs(next.x-p.x)<1&&Math.abs(next.x-p.on.x)<1?(p.x>=p.on.x?1:-1):edge}
  const d=next.x-p.x;return Math.abs(d)<.5?0:Math.sign(d);
 }
 function scroll(dt){
  const up=speed*dt;lowest+=up;
  for(let i=live.length-1;i>=0;i--){const f=live[i];f.y+=up;if(f.y>TOP+.6||f.dead&&f.t>1.4){drop(f);live.splice(i,1)}else if(f.dead)f.t+=dt}
  while(lowest>-H/2-3)row(lowest-TUNE.row);
  far.forEach((g,i)=>{g.position.y+=up*(.42-.07*(i%4));if(g.position.y>12)g.position.y-=24});
  world.back.shift.value.y-=up*.02;
 }
 function dress(t,dt){
  for(const f of live){
   f.dip=near(f.dip,0,11,dt);f.g.position.set(f.x,f.y-.09*f.dip,0);
   if(f.dead){f.g.rotation.z=near(f.g.rotation.z,1.35,7,dt);f.g.scale.setScalar(Math.max(.01,1-Math.max(0,f.t-.9)*2.4))}
   if(f.kind==='left'||f.kind==='right'){const s=f.kind==='left'?-1:1;f.g.userData.keys.forEach((k,i)=>{k.position.x=((i*.9+s*t*1.5)%3.6+3.6)%3.6-1.8;k.scale.setScalar(clamp((1.86-Math.abs(k.position.x))*4,.05,1))})}
  }
  people.forEach(p=>{const r=p.o.root;if(p.gone||!r.visible)return;r.position.set(p.x,p.y,p===people[1]?-.25:.1);p.o.pose(t,dt,{run:p.run,air:p.air,side:p.side});r.scale.setScalar(p.hurt>0&&Math.sin(t*46)>.2?1.1:1.3)});
  if(coinOn&&lore===1){coin.visible=true;coin.position.set(coinOn.x,coinOn.y+1.05+.1*Math.sin(t*3),.2);coin.rotation.y=t*2.6}else coin.visible=false;
  const goal=lore===1&&coinOn?[coinOn.x+.8,coinOn.y+2]:[W/2-1.3,H/2-4+Math.sin(t)*.7];bug.update(t,dt,...goal,1);fx.update(dt);
 }
 function update(dt,t){
  time+=dt;speed=Math.min(5.6,TUNE.rise+floors*TUNE.faster*1.6);scroll(dt);
  const h=k=>input.held.has(k)?1:0,[a,b]=people;
  move(a,h('ArrowRight')-h('ArrowLeft'),dt,t);
  if(joined){
   if(b.gone){b.gone-=dt;if(b.gone<=0){const f=live.find(f=>f.y>0&&f.y<3)||live[0];born(b,f.x,TOP-2);pal.root.visible=true}}
   else{const dir=h('KeyX')-h('KeyZ');b.ai=dir?-4:Math.min(0,b.ai+dt);move(b,b.ai<0?dir:think(b),dt,t);if(b.y<-H/2-2||b.life<=0){b.gone=1.6;pal.root.visible=false}}
  }
  if(coinOn&&lore===1&&Math.hypot(a.x-coinOn.x,a.y+.7-coinOn.y-1.05)<1.15){
   lore=2;joined=true;sfx.coin();fx.burst(coinOn.x,coinOn.y+1,.6,{n:34,power:7,up:4});world.shake(.5);people[1].gone=.7;born(people[1],0,0);people[1].gone=.7;pal.root.visible=false;
   show.say('拿到 500 日圓。當年登記這款遊戲，正好是這個數字。');show.say(input.touch?'隔壁的同學坐下來了。一起再下五層。':'隔壁的同學坐下來了，他用 [Z] [X]。一起再下五層。');
  }else if(coinOn&&lore===1&&coinOn.y>TOP-1.5)coinOn=null;
  show.pips(Math.max(0,a.life),10);dress(t,dt);
  if(a.y<-H/2-2||a.life<=0){if(a.life<=0)fx.burst(a.x,a.y+.8,.6,{n:26,color:0xffd45e,power:7});sfx.boom();show.over('下到第 '+floors+' 層')}
 }
 return {peek:()=>({people,live,lore,coinOn,shared,floors}),world,keys:['ArrowLeft','ArrowRight','KeyZ','KeyX'],pad:[['ArrowLeft','←'],['ArrowRight','→']],start,update,
  rest(dt,t,state){if(state==='over'){const a=people[0];if(a.y>-14){a.vy-=30*dt;a.y+=a.vy*dt}}dress(t,dt)},
  fit(A){const w=clamp(A*H*.93,8.4,22);if(Math.abs(w-W)>1){W=w;if(show.state==='ready')start()}W=w;world.frame({w:W,h:H,y:-.1,tilt:7,aspect:A})}};
};
