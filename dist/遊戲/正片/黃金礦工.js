// 黃金礦工。封面：白鬍礦工伏在絞盤上，兩片彎爪扣住金塊，木架坑道深處有燈。
// 典故：鉤起停著金蝶的魚化石 → 礦坑淹水、金塊變回魚 → 用同一支鉤釣三條 → 水退，魚又成了金塊。
Reels.gold=(kit,show)=>{
 const {T,V,PI,put,group,mats,rbox,rod,ball,pill,cone,stone,paint,lit,clamp,mix,near,sfx,link}=kit,{input}=show;
 const TUNE={time:60,goal:650,more:900,swing:1.24,beat:1.7,cast:12,haul:10.5,fish:3};
 const world=kit.world({mist:[-4,24],fov:28,reach:14,key:0xffdba6,power:2.7,env:.42,fill:.55,from:[-5,12,11],back:{top:0x0b1f86,mid:0x060d42,low:0x02041a,rays:.75,cells:.7}}),{scene}=world;
 const TOP=3.55,FLOOR=-5.9;let W=20;
 // ── 坑道：三道木架往深處退，牆是大塊藍黑岩石，夾著水晶。
 const rock=paint(0x232c62,{roughness:.62,clearcoat:.3}),rockFar=paint(0x141c4c,{roughness:.7}),crystal=paint(0x2f7dff,{roughness:.1,clearcoat:1,emissive:0x0a3cff,emissiveIntensity:.8}),wood=mats.wood,oldWood=paint(0x4c3040,{roughness:.8});
 const rnd=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5;return x-Math.floor(x)};
 for(let i=0;i<34;i++){const m=put(scene,stone(i%7+1),i%3?rockFar:rock,(rnd(i)-.5)*36,-7+rnd(i,2)*14,-9-rnd(i,3)*6,1.6+rnd(i,4)*2.2);m.rotation.set(rnd(i,5)*6,rnd(i,6)*6,0)}
 const lamps=[];
 for(let k=0;k<4;k++){const g=group(scene,-4.6+k*1.1,0,-4.5-k*4),s=1;for(const x of [-3.4,3.4])put(g,rbox(.5,12,.5,.08),k?oldWood:wood,x*s,-1.5,0);put(g,rbox(8.4,.55,.6,.08),k?oldWood:wood,0,3.2,0);for(const x of [-1,1]){const b=put(g,rbox(.32,2.3,.34,.06),k?oldWood:wood,x*2.6,2.3,0);b.rotation.z=x*-.75}
  const l=group(g,2.1,2.1,.3);put(l,rod(.02,.02,.7,6),mats.iron,0,.6,0);put(l,rod(.2,.24,.42,10),lit(0xffa94a,2.4));put(l,cone(.3,.2,10),mats.iron,0,.3,0);l.userData.glow=kit.halo(l,0xff9a3c,3.4,.6);lamps.push(l)}
 const edge=[];for(let i=0;i<46;i++){const m=put(scene,stone(i%7+1),rock,0,0,0,.75+rnd(i,4)*.95);m.rotation.set(rnd(i,5)*6,rnd(i,6)*6,0);edge.push(m)}
 const gems=[];for(let i=0;i<9;i++){const g=group(scene);for(let j=0;j<4;j++){const c=put(g,kit.keep('shard',()=>{const s=new T.CylinderGeometry(.0,.24,1.3,5,1);return s}),crystal,(j-1.5)*.28,rnd(i,j)*.2,rnd(j,i)*.3,.7+rnd(i+j,3)*.7);c.rotation.z=-(j-1.5)*.35}gems.push(g)}
 // ── 平台、絞盤與礦工
 const deck=group(scene);put(deck,rbox(44,.62,1.9,.1),wood,0,4.05,-.1);for(let i=-9;i<10;i++){put(deck,ball(.1,12),mats.steel,i*1.9,4.05,.88)}
 for(const x of [-1,1]){const b=put(deck,rbox(.5,3.4,.6,.08),wood,x*4.4,3,-.5);b.rotation.z=x*.75;put(deck,rbox(.9,.9,1.95,.06),mats.iron,x*3.2,4.05,-.1)}
 const winch=group(scene,0,4.66,.45);winch.scale.setScalar(.86);put(winch,rbox(2.1,.24,1.1,.06),mats.iron,0,-.32,0);
 const drum=group(winch);put(drum,rod(.36,.36,1.1,24),mats.iron).rotation.z=PI/2;for(let i=0;i<9;i++)put(drum,kit.donut(.37,.06),mats.steel,-.48+i*.12,0,0).rotation.y=PI/2;
 for(const x of [-1,1]){put(winch,rbox(.16,.95,.9,.07),mats.iron,x*.72,0,0)}
 const crank=[-1,1].map(s=>{const g=group(winch,s*.95,0,0);put(g,rod(.05,.05,.35,8),mats.steel).rotation.z=PI/2;put(g,rbox(.08,.72,.12,.03),mats.steel,s*.15,.3,0);const grip=group(g,s*.32,.6,0);put(grip,rod(.07,.07,.32,10),wood).rotation.z=PI/2;return {g,grip}});
 const key=kit.cap(winch,'↓',.62);key.position.set(0,-.02,.62);key.rotation.x=PI/2;key.scale.setScalar(.62);
 const miner=group(scene,0,5.05,-.75);miner.scale.setScalar(1.12);const head=group(miner,0,1.02,.25),skin=paint(0xf2a87c,{roughness:.55,sheen:.4,sheenColor:0xff8060}),fur=paint(0xf4f1ea,{roughness:.8}),denim=paint(0x2c4f8f,{roughness:.8}),cloth=paint(0xcdbfa4,{roughness:.85}),glove=paint(0x6b3820,{roughness:.6});
 put(miner,ball(.86),cloth,0,-.12,0,[1.12,.95,.8]);put(miner,ball(.8),denim,0,-.42,.1,[1.12,.8,.84]);for(const s of [-1,1]){const b=put(miner,rbox(.2,.95,.1,.04),denim,s*.42,.1,.62);b.rotation.set(-.35,0,s*.16);put(miner,ball(.08,12),mats.gold,s*.4,-.02,.75)}
 put(head,ball(.6),skin,0,0,0,[1,.94,.92]);put(head,ball(.17),paint(0xf0705a,{roughness:.4}),0,-.02,.58,[1.15,1,1]);for(const s of [-1,1]){put(head,ball(.12),skin,s*.6,-.02,0);put(head,ball(.15),paint(0xf08a6a,{roughness:.6}),s*.33,-.1,.42,[1,.7,.5])}
 kit.eyes(head,.2,.13,.5,.125);const brows=[-1,1].map(s=>{const b=put(head,pill(.055,.17),fur,s*.23,.33,.5);b.rotation.z=PI/2+s*.25;return b});
 const mouth=put(head,ball(.17),paint(0x7a1e26,{roughness:.6}),0,-.38,.46,[1.1,1,.5]);
 for(const s of [-1,1]){for(let i=0;i<4;i++){const t=put(head,pill(.105-.012*i,.2),fur,s*(.13+i*.135),-.19-.025*i*i*.6,.55-.045*i*i*.7);t.rotation.z=PI/2-s*(.35-.28*i)}
  for(let i=0;i<5;i++){const h=put(head,cone(.13,.36,8),fur,s*(.55-.04*i),-.02-i*.12,.12+.06*i);h.rotation.z=s*(-2.1-i*.22)}}
 for(let i=0;i<7;i++){const a=(i-3)*.3,h=put(head,cone(.15,.4,8),fur,Math.sin(a)*.42,-.52-.08*Math.cos(a),.22+.1*Math.cos(a));h.rotation.set(.2,0,PI+a*.7)}
 put(head,kit.keep('helm',()=>new T.SphereGeometry(.66,32,16,0,PI*2,0,PI*.5)),mats.gold,0,.16,-.03,[1,.95,1]);put(head,rod(.78,.8,.07,32),mats.gold,0,.18,.04);put(head,rbox(.13,.12,1.2,.04),mats.gold,0,.74,-.03,[1,1,.75]);
 const lampHead=group(head,0,.5,.6);put(lampHead,rod(.2,.24,.2,24),mats.gold).rotation.x=PI/2;put(lampHead,rod(.16,.16,.05,24),lit(0xffe2a0,3.2),0,0,.1).rotation.x=PI/2;kit.halo(lampHead,0xffcf7a,2.4,.7).position.z=.3;
 const arms=[-1,1].map(s=>({s,up:put(scene,rod(.2,.24,1,14),cloth),low:put(scene,rod(.15,.19,1,14),skin),cuff:put(scene,ball(.23),cloth),hand:put(scene,ball(.23),glove)}));
 // ── 鉤
 const rope=put(scene,rod(.045,.045,1,8),mats.steel),claw=group(scene);put(claw,rbox(.42,.4,.42,.08),mats.steel,0,-.1,0);put(claw,ball(.13,16),mats.gold,0,-.1,.22);put(claw,kit.donut(.12,.045),mats.steel,0,.18,0);
 const fang=kit.keep('fang',()=>{const s=new T.Shape();s.moveTo(.06,-.06);s.bezierCurveTo(-.62,.02,-.98,-.72,-.16,-1.34);s.bezierCurveTo(-.46,-.86,-.4,-.44,.06,-.34);const g=new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelSize:.05,bevelThickness:.06,bevelSegments:2,curveSegments:16});g.translate(0,0,-.1);return g});
 const jaws=[1,-1].map(s=>{const g=group(claw,0,-.08,0),m=put(g,fang,mats.steel);m.scale.x=s;return g});
 const bug=kit.butterfly(scene),fx=kit.sparks(scene);
 // ── 礦物
 const nugget=paint(0xffd049,{metalness:.7,roughness:.2,clearcoat:.8,clearcoatRoughness:.15,envMapIntensity:2.2,emissive:0xb86a00,emissiveIntensity:.42}),dull=paint(0x5f6684,{roughness:.8});
 const KIND={big:{r:1.12,value:500,weight:3.6},mid:{r:.72,value:250,weight:1.7},small:{r:.44,value:100,weight:.7},rock:{r:.86,value:20,weight:4},pebble:{r:.55,value:10,weight:2},gem:{r:.42,value:600,weight:.35},fossil:{r:.78,value:0,weight:1}};
 function fishOf(r){const g=group(null),m=paint(0xffb52e,{metalness:.55,roughness:.25,emissive:0x8a4300,emissiveIntensity:.6});put(g,ball(1),m,0,0,0,[r*1.15,r*.72,r*.5]);const tail=group(g,-r*1.05,0,0);const f=put(tail,cone(r*.6,r*.9,4),m,-r*.3,0,0,[1,1,.25]);f.rotation.z=-PI/2;const fin=put(g,cone(r*.36,r*.7,4),m,-r*.1,r*.72,0,[1,1,.22]);fin.rotation.z=.5;
  for(const s of [-1,1]){put(g,ball(r*.17),mats.white,r*.62,r*.14,s*r*.34);put(g,ball(r*.09),mats.black,r*.68,r*.14,s*(r*.34+r*.12))}for(let i=0;i<3;i++)put(g,kit.donut(r*.3,r*.03,PI),paint(0xffe08a,{metalness:.6,roughness:.3}),r*(.18-.36*i),-r*.02,r*.46).rotation.z=PI/2;g.userData.tail=tail;return g}
 function make(kind,x,y,i){
  const k=KIND[kind],g=group(scene,x,y,0),o={kind,x,y,g,...k,swim:Math.random()<.5?-1:1,pace:1.4+Math.random()*1.6,ph:Math.random()*9,in:0,gold:['big','mid','small'].includes(kind)};
  if(o.gold){o.body=put(g,stone(i%7+1),nugget,0,0,0,k.r*.98);o.star=kit.halo(g,0xfff0b0,.1,1);o.star.position.set(-k.r*.4,k.r*.5,k.r*.85)}
  else if(kind==='gem'){o.body=put(g,kit.keep('octa',()=>new T.OctahedronGeometry(1,0)),mats.ice,0,0,0,[.42,.52,.36]);o.star=kit.halo(g,0xbfe8ff,.1,1);o.star.position.z=.5;kit.halo(g,0x3fa0ff,1.9,.45)}
  else if(kind==='fossil'){o.body=put(g,stone(3),paint(0x8d7f6d,{roughness:.9}),0,0,0,[.98,.7,.42]);const b=paint(0xf7ecd2,{roughness:.6});const q=group(g,0,0,.44);put(q,pill(.035,.8),b).rotation.z=PI/2;for(let j=0;j<5;j++)put(q,pill(.026,.36-.05*Math.abs(j-1)),b,.22-j*.14,0,0).rotation.z=.25;put(q,ball(.16),b,.5,0,0,[1.1,.95,.4]);put(q,ball(.045),mats.black,.55,.04,.07);for(const s of [-1,1])put(q,pill(.03,.2),b,-.5,s*.08,0).rotation.z=PI/2-s*.7}
  else o.body=put(g,stone(i%7+2),dull,0,0,0,k.r);
  g.rotation.z=o.gold||kind==='rock'?Math.random()*6:0;list.push(o);return o;
 }
 // ── 聲音。定案的音效各有各的事件，沒備好的那一個改用原本的電子音。
 const snd=(()=>{
  const mine=SOUND.miner!=='原本'&&kit.clips!==null,take=(key,o)=>mine?Clips.play('黃金礦工',key,o):null,still=(group,tau)=>Clips.quiet(tau,group);
  // 水影是抓到金塊時那幾顆音，金塊的尾韻幾乎都是它。SOUND.ring 是 1 就照定案整顆播，響到自己結束。
  // 調小時，抓得越深唱得越完整，剛唱過就先收斂，最少留 ring 成。near、far 是繩長，rest 是幾秒後完全恢復。
  const RING={near:3,far:6.2,rest:4};let sung=-99,haul=null,plan;
  const ringing=()=>{const now=performance.now()/1000,k=clamp((len-RING.near)/(RING.far-RING.near))*clamp((now-sung-1)/(RING.rest-1));if(k<.15)return SOUND.ring;sung=now;return mix(SOUND.ring,1,k)},hush=()=>SOUND.ring<1&&still('ring',.09);
  const small=()=>take('抓石頭-小',{gain:.45})||sfx.land();
  return {
   cast(){hush();take('放鉤',{group:'cast'})||sfx.jump()},
   grab(o){still('cast',mix(.04,.065,clamp((len-3)/3)));
    if(o.gold){const z={big:'大',mid:'中',small:'小'}[o.kind],k=ringing();if(!take('抓金塊-'+z))return sfx.key();if(k)take('水影-'+z,{gain:k,group:'ring'})}
    else if(o.kind==='gem')take('抓藍寶石')||sfx.hit();
    else take(o.kind==='pebble'?'抓石頭-小':'抓石頭-大',{rate:o.kind==='fossil'?1.16:1})||sfx.hit()},
   miss(){still('cast',.04);small()},
   bag(o,fish){hush();if(kit.clips!==null&&!(fish?SOUND.fishBag:SOUND.bag))return;fish?take('魚入袋')||sfx.coin():o.value>90?take('入袋-'+{big:'大',mid:'中',small:'小',gem:'藍寶石'}[o.kind])||sfx.coin():small()},
   flood(){if(take('淹水',{most:1}))Music.duck(.6,1.5);else sfx.boom()},
   // 收線跟著鉤子走：越遠，起來和停下都越慢。快到之前先開始減速，到了以後尾巴再慢慢收完，也蓋得住入袋的起頭。暫停後回來會自己接上。
   reel(dt,up){
    if(!up){if(haul?.settle&&!haul.done)haul.settle(plan.fade);haul=null;return}
    const heavy=load?load.weight:0,left=(len-1.1)*(1+heavy*.72)/TUNE.haul;
    if(!haul){const k=clamp((left-.42)/.48),f=lore===1;plan={fade:f?.28:mix(.16,.38,k),over:f?.15:mix(.08,.23,k)};
     if(left>.12)haul=mine?Clips.loop('黃金礦工',heavy>2.5?'收線-重':'收線-輕',{group:'reel',wait:f?.05:mix(.04,.11,k),rise:f?.2:mix(.12,.34,k)}):null}
    if(haul?.silent)haul=null;else if(!haul){if(!(mine&&Clips.ready('黃金礦工','收線-重'))&&Math.random()<dt*(6+heavy*3))sfx.reel()}else if(!haul.done&&left<=plan.fade-plan.over)haul.settle(plan.fade);
    else if(haul.done&&left>plan.fade)haul=null},
   end(){still('reel',.05);haul=null}
  };
 })();
 let list=[],phase=0,ang=0,len=1.1,mode='swing',load=null,money=0,goal=TUNE.goal,left=TUNE.time,level=1,lore=0,caught=0,wet=0,cheer=0,turn=0,shake=0;
 function clear(){list.forEach(o=>o.g.removeFromParent());list=[];load=null}
 function dig(){
  clear();const n=clamp(W/20,.5,1.1),plan=[];const q=(k,c)=>{for(let i=0;i<Math.round(c*n);i++)plan.push(k)};
  if(!lore)plan.push('fossil');q('big',2);q('mid',3);q('small',5);q('gem',1+level*.6);q('rock',2+level*.5);q('pebble',3);
  plan.forEach((k,i)=>{const r=KIND[k].r;for(let t=0;t<90;t++){let x=(Math.random()-.5)*(W-2.4),y=mix(1.3,FLOOR+1.2,k==='big'||k==='gem'?.45+.55*Math.random():Math.random());if(k==='fossil'){x=W*.2;y=-1.3}
   if(Math.hypot(x,y-TOP)<3||Math.abs(Math.atan2(x,TOP-y))>TUNE.swing-.04)continue;if(list.some(o=>Math.hypot(o.x-x,o.y-y)<o.r+r+.25))continue;make(k,x,y,i);break}});if(lore===1)for(const o of list)if(o.gold)swap(o,true); // 淹水中過關，新一層的金塊也是魚
 }
 function start(){money=0;goal=TUNE.goal;left=TUNE.time;level=1;lore=0;caught=0;wet=0;show.effect('wet',0);mode='swing';len=1.1;cheer=0;dig();hud();show.hint('[空白鍵] 放鉤','點一下放鉤')}
 function hud(){lore===1?show.score(caught,'/ 3 條魚'):show.score(money,'/ '+goal);show.pips(Math.ceil(left/TUNE.time*10),10)}
 // 淹水：剩下的金塊就地變成魚，數量不夠就補幾條。
 function flood(){
  lore=1;caught=0;show.hush();show.say('礦坑進水了。金塊，一條一條游了起來。');show.say('據記載，作者一開始想做的，是捕魚遊戲。釣三條上來。');world.shake(1);snd.flood();
  while(list.filter(o=>o.gold).length<7)make(['mid','small','mid'][list.length%3],(Math.random()-.5)*(W-4),mix(.6,FLOOR+1.4,Math.random()),list.length);
  for(const o of list)if(o.gold)swap(o,true);hud();
 }
 function swap(o,fish){o.g.rotation.z=0;if(fish){o.fish??=fishOf(Math.max(.5,o.r*.85));o.g.add(o.fish)}else o.fish?.removeFromParent();o.body.visible=!fish;o.star.visible=!fish;fx.burst(o.x,o.y,.6,{n:7,color:fish?0x9fe0ff:0xffd070,power:3,up:1.5,size:.1})}
 function drain(){lore=2;list.forEach(o=>o.gold&&swap(o,false));show.hush();show.say('水流走了，魚又變回金塊。');show.say('後來作者想到淘金熱，水裡的魚就換成了地底的金塊。釣線和鉤子，留到現在。',0,()=>show.learn());hud()}
 function deliver(){
  const o=load;load=null;if(!o)return;list.splice(list.indexOf(o),1);o.g.removeFromParent();cheer=1.1;
  if(o.kind==='fossil'){fx.burst(0,TOP-1,.6,{n:30,color:0xd8c8a4,power:6});return flood()}
  if(lore===1&&o.gold){caught++;snd.bag(o,true);fx.burst(0,TOP-1,.6,{n:16,color:0x9fe0ff,power:5});hud();if(caught>=TUNE.fish)drain();return}
  money+=o.value;snd.bag(o);fx.burst(0,TOP-.8,.7,{n:o.value>90?22:6,power:5,up:4});hud();
  if(money>=goal){level++;goal+=TUNE.more+level*150;left=TUNE.time;sfx.found();show.say('數量到了，往下一層。');dig();hud()}
  else if(!list.some(o=>o.value>0))dig();
 }
 const tip=()=>[Math.sin(ang)*(len+.75),TOP-Math.cos(ang)*(len+.75)];
 function cast(){if(mode==='swing'&&show.state==='play'){mode='down';snd.cast();if(!show.talking)show.hint('')}}
 function animate(dt,t){
  if(mode==='swing'){phase+=dt*TUNE.beat;ang=TUNE.swing*Math.sin(phase);len=near(len,1.1,10,dt)}
  const pull=mode==='up'?1:0,heavy=load?load.weight:0;turn+=dt*(mode==='down'?-16:pull?14/(1+heavy*.6):0);
  drum.rotation.x=turn;crank.forEach((c,i)=>c.g.rotation.x=mode==='swing'?near(c.g.rotation.x%(PI*2),i?.5:-.5,6,dt):turn+(i?0:PI));
  cheer=Math.max(0,cheer-dt);miner.position.y=5.05+(cheer?Math.abs(Math.sin(t*13))*.22:.03*Math.sin(t*2))+(pull&&heavy>2?.05*Math.sin(t*34):0);miner.rotation.x=pull?-.1-.05*heavy:.05;miner.rotation.z=.05*Math.sin(t*1.7);
  head.rotation.z=-ang*.18;head.rotation.y=ang*.35;head.rotation.x=.16;mouth.scale.y=cheer?1.5:pull&&heavy>2?.45:.95;brows.forEach((b,i)=>b.position.y=.33+(cheer?.07:pull?-.03:.015*Math.sin(t*1.3)));
  miner.updateMatrixWorld(true);winch.updateMatrixWorld(true);
  arms.forEach((a,i)=>{const sh=V(a.s*.82,.18,.1).applyMatrix4(miner.matrixWorld),h=cheer&&mode==='swing'?V(a.s*1.5,6.9+.2*Math.sin(t*14+i),.2):crank[i].grip.getWorldPosition(V()),el=sh.clone().lerp(h,.52).add(V(a.s*.34,-.16,.12));link(a.up,sh,el);link(a.low,el,h);a.cuff.position.copy(el);a.hand.position.copy(h)});
  const [tx,ty]=tip(),hx=Math.sin(ang)*len,hy=TOP-Math.cos(ang)*len;link(rope,V(0,4.62,.35),V(hx,hy,.12));claw.position.set(hx,hy-.0,.12);claw.rotation.z=ang;
  const grip=load?-.12+Math.min(.5,load.r*.34):mode==='up'?.02:.3;jaws[0].rotation.z=near(jaws[0].rotation.z,-grip,16,dt);jaws[1].rotation.z=-jaws[0].rotation.z;
  if(load){load.x=Math.sin(ang)*(len+.62+load.r*.62);load.y=TOP-Math.cos(ang)*(len+.62+load.r*.62)}
  for(const o of list){o.in=Math.min(1,o.in+dt*2.4);const s=1-(1-o.in)**3;
   if(lore===1&&o.gold&&o!==load){o.x+=o.swim*o.pace*dt;o.y+=Math.sin(t*1.6+o.ph)*.35*dt;if(Math.abs(o.x)>W/2-1.1)o.swim=-Math.sign(o.x);o.fish.rotation.y=near(o.fish.rotation.y,o.swim>0?-.25:PI+.25,6,dt);o.fish.userData.tail.rotation.y=.6*Math.sin(t*9+o.ph)}
   if(o.fish&&o===load){o.fish.rotation.z=.35*Math.sin(t*22);o.fish.userData.tail.rotation.y=.8*Math.sin(t*26)}
   o.g.position.set(o.x,o.y+(1-s)*3,0);o.g.scale.setScalar(Math.max(.01,s));if(o.star){const k=Math.max(0,Math.sin(t*1.7+o.ph)-.8)*5;o.star.scale.setScalar(.05+k*k*1.5*Math.min(1,o.r+.3));o.star.material.rotation=t}}
  const f=list.find(o=>o.kind==='fossil');f?bug.update(t,dt,f.x+.35,f.y+.95,1):lore===1?bug.update(t,dt,tx+.9,ty+.6,1.2):bug.update(t,dt,W/2-2,1.8,1);
  wet=near(wet,lore===1?1:0,2.2,dt);show.effect('wet',wet);if(wet>.5&&Math.random()<dt*9)fx.burst((Math.random()-.5)*W,FLOOR+Math.random()*4,1,{n:1,color:0x9fdcff,power:.4,up:2.4,g:-1.5,size:.12,life:2.4,glow:1});
  lamps.forEach((l,i)=>{l.rotation.z=.1*Math.sin(t*1.1+i);l.userData.glow.material.opacity=.5+.08*Math.sin(t*7+i*2)});fx.update(dt);
 }
 function update(dt,t){
  if(input.tap.has('Space')||input.tap.has('ArrowDown')||input.tap.has('Enter'))cast();
  if(lore!==1&&!show.talking||lore===2&&caught<3)left-=dt;else if(lore!==1)left-=dt*.35;
  if(mode==='down'){
   len+=TUNE.cast*dt;const [x,y]=tip(),o=list.find(o=>Math.hypot(o.x-x,o.y-y)<o.r*.92+.22);
   if(o){load=o;mode='up';snd.grab(o);world.shake(Math.min(1.2,o.weight*.3));fx.burst(x,y,.7,{n:12,color:o.gold?0xffc45c:0x9fb0ff,power:4})}
   else if(y<FLOOR||Math.abs(x)>W/2){mode='up';snd.miss()}
  }else if(mode==='up'){len-=TUNE.haul/(1+(load?load.weight*.72:0))*dt;if(len<=1.1){len=1.1;mode='swing';deliver()}}
  show.pips(Math.max(0,Math.ceil(left/TUNE.time*10)),10);animate(dt,t);
  snd.reel(dt,mode==='up');
  if(left<=0){snd.end();sfx.boom();show.over('時間到，拿到 '+money)}
 }
 return {world,keys:['Space','ArrowDown','Enter'],start,update,begin(){},point(type){if(type==='down')cast()},rest(dt,t){animate(dt,t)},get lore(){return lore},
  peek:()=>({mode,ang,len,list,TOP,lore,caught,money,goal,cast}),
  fit(A){const w=clamp(A*13.4*.98,8.8,23);if(Math.abs(w-W)>.6){W=w;if(show.state==='ready')start()}W=w;const tall=A<1;
   edge.forEach((m,i)=>{const a=i/edge.length;if(a<.5)m.position.set((a*2-.5)*(W+7),FLOOR-.55-rnd(i,7)*.7,-.9+rnd(i,8)*1.1);else{const s=i%2?1:-1;m.position.set(s*(W/2+.75+rnd(i,7)*1),FLOOR+(a-.5)*2*9.6,-1.2+rnd(i,8)*1.2)}});
   gems.forEach((g,i)=>{const s=i%2?1:-1;i<5?g.position.set((i/4-.5)*W*.95+.6,FLOOR-.12,-.4):g.position.set(s*(W/2-.05),-4+i*.95,-.3);g.rotation.z=i<5?0:s*1.1});
   world.frame({w:W,h:14.3,y:.86,tilt:4,aspect:A});}};
};
