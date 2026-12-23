// 狂扁小朋友。封面：紫色壯漢戴白骷髏面具，一拳打碎 A 鍵帽，黃昏操場的鐵網、鞦韆與塗鴉。
// 典故：重擊打下停著金蝶的 Comic-Con 招牌 → 操場變城堡、鍵帽變騎士 → 三塊招牌裡打下當年的暫稱 → 它後來叫 Castle Crashers。
Reels.dad=(kit,show)=>{
 const {T,V,PI,put,group,mats,rbox,rod,ball,pill,cone,donut,stone,paint,lit,clamp,mix,near,sfx,canvas,visor,print,decal,sheet,link}=kit,{input}=show;
 const TUNE={walk:6.6,hp:8,signAt:6,light:1,heavy:2.4,wave:2.6};
 const world=kit.world({fov:28,reach:15,key:0xffb27a,power:2.8,rim:0x7a5cff,rimPower:3.6,sky:0x8a70ff,ground:0x4a1f4a,fill:.85,env:.42,from:[8,10,9],back:{top:0x141a7c,mid:0xe0563a,low:0x4a2266,horizon:.5,rays:.45,cells:.6,sun:[.6,.56,.0,.8],sunny:0xff8a3a}}),{scene}=world;let A=1.78,W=20,camX=0;
 const NEAR=2.6,FAR=-2.4,END=11;
 // ── 操場
 const yard=group(scene),night=paint(0x1c1850,{roughness:.9,clearcoat:0}),dim=paint(0x2a1f5a,{roughness:.85,clearcoat:0});
 const slab=(name,base,draw)=>{const m=canvas(name,1024,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<9000;i++){g.fillStyle=r()<.5?'#ffffff12':'#00000022';g.fillRect(r()*w,r()*h,2,2)}draw(g,w,h,r)});m.wrapT=T.RepeatWrapping;m.repeat.y=2;return new T.MeshStandardMaterial({map:m,roughness:.88})};
 const asphalt=kit.keep('asphalt',()=>slab('asphalt','#5a4a7c',(g,w,h,r)=>{g.strokeStyle='#2c2250';g.lineWidth=2.5;for(let i=0;i<16;i++){let x=r()*w,y=r()*h;g.beginPath();g.moveTo(x,y);for(let j=0;j<6;j++)g.lineTo(x+=(r()-.4)*50,y+=(r()-.5)*34);g.stroke()}
  g.strokeStyle='#f6d9e8c8';g.fillStyle='#f6d9e8c8';g.lineWidth=5;g.lineJoin='round';g.font='600 34px CircleTC';g.textAlign='center';const x0=640,y0=316;[[0,0],[1,0],[2,-.5],[2,.5],[3,0],[4,-.5],[4,.5]].forEach(([c,q],i)=>{const x=x0+c*56,y=y0+q*52;g.strokeRect(x,y,56,52);g.fillText(i+1,x+28,y+38)});g.beginPath();g.arc(250,350,64,0,7);g.stroke()}));
 const ground=put(yard,new T.PlaneGeometry(40,34),asphalt,0,0,9.5);ground.rotation.x=-PI/2;ground.castShadow=false;
 const link_=canvas('wire',256,256,(g)=>{g.strokeStyle='#c8c0e8';g.lineWidth=5;for(let i=-256;i<512;i+=32){g.beginPath();g.moveTo(i,0);g.lineTo(i+256,256);g.moveTo(i+256,0);g.lineTo(i,256);g.stroke()}});link_.wrapS=link_.wrapT=T.RepeatWrapping;link_.repeat.set(15,1.6);
 const FZ=-5.6;const fence=put(yard,new T.PlaneGeometry(36,3.6),new T.MeshStandardMaterial({map:link_,alphaTest:.45,transparent:true,side:T.DoubleSide,roughness:.4,metalness:.5}),0,2.2,FZ);fence.castShadow=false;for(let i=-6;i<7;i++)put(yard,rod(.08,.08,4.2,10),mats.steel,i*3,2.1,FZ);put(yard,rod(.07,.07,36,10),mats.steel,0,4.05,FZ).rotation.z=PI/2;
 const skull=(g,x,y,s,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,s,0,7);g.fill();g.fillRect(x-s*.62,y+s*.4,s*1.24,s*.8);g.fillStyle='#1b1440';for(const d of [-1,1]){g.beginPath();g.moveTo(x+d*s*.12,y+s*.12);g.lineTo(x+d*s*.74,y-s*.28);g.lineTo(x+d*s*.6,y+s*.4);g.lineTo(x+d*s*.24,y+s*.42);g.fill()}g.fillRect(x-s*.08,y+s*.5,s*.16,s*.2);for(let i=-1;i<2;i++)g.fillRect(x+i*s*.36-3,y+s*.86,6,s*.36)};
 const brick=canvas('graffiti',1024,256,(g,w,h)=>{g.fillStyle='#4e3c86';g.fillRect(0,0,w,h);g.strokeStyle='#38296a';g.lineWidth=4;for(let y=0;y<h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();for(let x=(y/32%2)*32;x<w;x+=64){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+32);g.stroke()}}skull(g,190,104,64,'#d8cfff');g.strokeStyle='#ff7ac8';g.lineWidth=13;g.lineCap='round';g.beginPath();g.moveTo(330,180);g.bezierCurveTo(400,20,470,240,560,80);g.stroke();g.strokeStyle='#5ce0ff';g.beginPath();g.moveTo(760,70);g.lineTo(820,190);g.lineTo(880,70);g.moveTo(930,70);g.lineTo(930,190);g.stroke()});
 put(yard,new T.BoxGeometry(12,1.9,.5),new T.MeshStandardMaterial({map:brick,roughness:.8}),-8.6,.95,FZ+.45);
 for(let i=0;i<26;i++){const h=2+((i*37)%11)*.62,x=(i-13)*2.4,b=put(yard,new T.BoxGeometry(2+(i%3)*.4,h,1.4),night,x,h/2-.6,-24-(i%4));b.castShadow=false;for(let j=0;j<5;j++)if((i*7+j*3)%4<2)put(yard,sheet(.2,.28),lit(0xffb45a,1.3),x-.6+(j%3)*.55,.6+j*.55<h-1?.6+j*.55:.6,-23.2-(i%4))}
 for(const [x,s] of [[-14,1.3],[-11,1],[11.6,1.15],[15,1.5],[4,.8]]){const t=group(yard,x,0,-9.5);put(t,rod(.18,.3,2.6,9),night,0,1.3,0);for(let i=0;i<7;i++)put(t,stone(i+1),dim,Math.sin(i*2.4)*1.1,3+Math.cos(i*1.7)*.9,Math.sin(i)*.5,1.05);t.scale.setScalar(s)}
 const swing=group(yard,7.8,0,-4.2);for(const x of [-2,2])for(const z of [-.7,.7]){const m=put(swing,rod(.08,.08,1,10),paint(0xe8722a,{roughness:.4}));link(m,V(x,3.6,0),V(x*1.06,0,z))}put(swing,rod(.09,.09,4.4,12),paint(0xe8722a,{roughness:.4}),0,3.6,0).rotation.z=PI/2;
 const seats=[-1,1].map(s=>{const g=group(swing,s*.95,3.6,0);for(const x of [-.32,.32])put(g,rod(.02,.02,2.5,5),mats.steel,x,-1.25,0);put(g,rbox(.8,.09,.36,.03),mats.black,0,-2.5,0);return g});
 // ── 壯漢。兩個人共用：前面這個歸你，後面抱胸的那位在看。
 const hide=paint(0x8b39dc,{roughness:.4,clearcoat:.6}),deep=paint(0x6a22b4,{roughness:.45}),bone=paint(0xf6f1e4,{roughness:.4}),mane=paint(0xa91fc0,{roughness:.45,clearcoat:.5}),leather=paint(0x17131f,{roughness:.42,clearcoat:.4});
 const mask=canvas('mask',256,256,(g,w,h)=>{g.fillStyle='#f6f1e4';g.fillRect(0,0,w,h);g.fillStyle='#0c0a14';for(const d of [-1,1]){g.save();g.translate(128,118);g.scale(d,1);g.beginPath();g.moveTo(14,14);g.lineTo(92,-34);g.quadraticCurveTo(98,30,58,38);g.quadraticCurveTo(24,42,14,14);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(50,8,9,0,7);g.fill();g.restore();g.fillStyle='#0c0a14'}g.beginPath();g.moveTo(128,146);g.lineTo(114,172);g.lineTo(142,172);g.fill();for(let i=-2;i<3;i++)g.fillRect(128+i*24-3,206,7,50)});
 function brute(hair){
  const root=group(scene),body=group(root),o={root,body};put(body,ball(.62),hide,0,1.5,0,[1.34,1,.95]);put(body,ball(.5),deep,0,1,0,[1.02,.86,.86]);put(body,ball(.5),leather,0,.82,0,[1.06,.62,.92]);
  if(!hair){for(const s of [-1,1]){const v=put(body,ball(.6),leather,s*.42,1.42,.02,[.82,1.02,1.02]);v.rotation.z=s*.12}put(body,rbox(.26,.2,.12,.04),mats.gold,0,.82,.46)}
  const head=o.head=group(body,0,2.14,.24);put(head,ball(.46),hide);put(head,visor(.485,2.5,2.2),kit.keep('maskMat',()=>new T.MeshPhysicalMaterial({map:mask,roughness:.38,clearcoat:.5})));
  if(hair)for(let i=0;i<11;i++){const a=i/10,h=put(head,cone(.17,.78-.2*Math.abs(a-.4),7),i%2?mane:paint(0x7a18a8,{roughness:.4}),Math.sin(i*2.6)*.13,.42-.26*a*a,.28-a*.66);h.rotation.set(-.55-a*1.15,0,Math.sin(i*2.6)*-.4)}
  o.legs=[-1,1].map(s=>{const p=group(body,s*.36,.74,0);put(p,rod(.23,.26,.3,14),leather,0,-.1,0);put(p,rod(.15,.17,.3,12),hide,0,-.3,0);put(p,rod(.2,.22,.3,14),leather,0,-.46,0);put(p,ball(.24),leather,0,-.6,.1,[.92,.6,1.45]);put(p,rbox(.44,.1,.68,.04),mats.black,0,-.7,.1);return p});
  o.arms=[-1,1].map(s=>({s,up:put(root,ball(.5),hide),low:put(root,ball(.5),hide),fist:group(root)}));o.arms.forEach(a=>{put(a.fist,ball(.42),hide,0,0,0,[1,.94,1.02]);for(let i=0;i<4;i++)put(a.fist,ball(.15),hide,(i-1.5)*.17,.1,.32,[.9,1.25,.9]);const th=put(a.fist,pill(.12,.2),hide,a.s*-.26,-.16,.3);th.rotation.z=a.s*1});
  // 手臂由肩到拳頭架兩顆拉長的球，拳頭想去哪就去哪。
  const lay=(m,p,q,r)=>{link(m,p,q);m.scale.set(r,m.scale.y*1.28,r)};
  o.reach=(i,hx,hy,hz)=>{const a=o.arms[i],sh=V(a.s*.84,1.74,0).applyAxisAngle(V(0,1,0),body.rotation.y).add(body.position),h=V(hx,hy,hz),el=sh.clone().lerp(h,.5).add(V(a.s*.2,-.16,-.06));lay(a.up,sh,el,.56);lay(a.low,el,h,.48);a.fist.position.copy(h)};return o;
 }
 const me=brute(true),pal=brute(false);pal.root.position.set(-4.6,0,-4.1);pal.root.scale.setScalar(1.45);pal.root.rotation.y=.22;pal.arms.forEach(a=>a.fist.scale.setScalar(.8));
 const arc=put(scene,donut(1.25,.17,PI*.95),kit.keep('arc',()=>new T.MeshBasicMaterial({color:new T.Color(0xc860ff).multiplyScalar(1.5),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false})));
 const stomp=kit.blob(scene,2.7),bug=kit.butterfly(scene),fx=kit.sparks(scene,320);
 // ── 鍵帽小兵。城堡裡戴上鐵盔就是騎士。
 const NAMES=['A','S','D','F','W','Q'],pool=[],foes=[];
 function minion(){
  const root=group(scene),body=group(root,0,.98,0),o={root,body};o.cap=put(body,rbox(1.16,1.1,.78,.17,1),mats.ivory);const top=put(body,rbox(.92,.88,.2,.09),paint(0xe6ddc8,{roughness:.42}),0,.02,.36);o.mark=put(body,sheet(.52,.52),decal(print('A',{font:'800 104px CircleTC'})),0,-.17,.47);
  o.eyes=[-1,1].map(s=>{const e=group(body,s*.19,.22,.46);put(e,ball(.115),mats.white,0,0,0,[1,1.1,.45]);put(e,ball(.06),mats.black,-s*.02,-.02,.05,[1,1.1,.5]);const b=put(e,rbox(.26,.06,.06,.02),mats.black,0,.13,.05);b.rotation.z=s*.38;return e});
  o.legs=[-1,1].map(s=>{const p=group(body,s*.28,-.5,0);put(p,rod(.07,.07,.24,8),mats.black,0,-.12,0);put(p,ball(.15),paint(0x2a5fd8,{roughness:.4}),0,-.3,.06,[1,.7,1.4]);return p});
  o.arms=[-1,1].map(s=>{const p=group(body,s*.6,.0,.1);put(p,pill(.06,.24),mats.black,s*.08,-.14,0).rotation.z=s*.4;put(p,ball(.15),mats.white,s*.16,-.32,.05);return p});
  o.helm=group(body,0,.5,0);put(o.helm,kit.keep('casque',()=>new T.SphereGeometry(.66,24,12,0,PI*2,0,PI/2)),mats.steel,0,-.08,0,[1,.8,.78]);put(o.helm,rbox(1.3,.12,.95,.04),mats.gold,0,-.08,0);for(let i=0;i<4;i++)put(o.helm,cone(.12,.44,7),paint(0xe23a4a,{roughness:.5}),0,.56-.05*i,-.14*i,[1,1,1]).rotation.x=-.4-i*.35;o.helm.visible=false;
  o.sword=group(o.arms[1],.16,-.3,.1);put(o.sword,rbox(.1,.95,.05,.02),mats.steel,0,.6,0);put(o.sword,rbox(.36,.08,.1,.03),mats.gold,0,.12,0);o.sword.visible=false;return o;
 }
 function spawn(){
  const o=pool.pop()||minion(),side=Math.random()<.5?-1:1,big=castle?false:kos>8&&Math.random()<.2;scene.add(o.root);o.mark.material=decal(print(big?'Esc':NAMES[Math.floor(Math.random()*6)],{font:'800 '+(big?62:104)+'px CircleTC'}));
  Object.assign(o,{x:camX+side*(W/2+1.4),z:mix(FAR,NEAR,Math.random()),y:0,vx:0,vy:0,hp:big?6:2.2,big,scale:big?1.5:1,state:'walk',t:0,wind:0,hurt:0,face:-side,spin:0,pace:(big?1.7:2.5)+Math.random()*.9});o.helm.visible=o.sword.visible=castle;o.body.rotation.set(0,0,0);foes.push(o);
 }
 const gone=(o,i)=>{o.root.removeFromParent();foes.splice(i,1);pool.push(o)};
 // ── 招牌與城堡
 const board=(name,w,h,draw)=>{const g=group(scene),swingy=group(g,0,h/2+.5,0);put(swingy,rbox(w,h,.24,.07),mats.wood,0,-h/2-.5,0);put(swingy,rbox(w-.2,h-.2,.06,.03),paint(0x241a5c,{roughness:.6}),0,-h/2-.5,.12);put(swingy,sheet(w-.24,h-.24),kit.keep('sign'+name,()=>new T.MeshBasicMaterial({map:canvas('sign'+name,768,Math.round(768*(h-.24)/(w-.24)),draw),transparent:true})),0,-h/2-.5,.16);for(const x of [-w*.36,w*.36])put(swingy,rod(.03,.03,.55,6),mats.steel,x,-.25,0);g.userData.hang=swingy;g.visible=false;return g};
 const type=(g,w,h,lines,c='#ffe2a6')=>{g.textAlign='center';g.textBaseline='middle';lines.forEach(([t,size,y,f])=>{g.font=(f||'')+' '+size+'px '+(f==='i'?'Ins,serif':'CircleTC,"AB Fill",sans-serif');if(f==='i')g.font=size+'px Ins,serif';g.fillStyle=c;const m=g.measureText(t).width,k=Math.min(1,w*.9/m);g.save();g.translate(w/2,h*y);g.scale(k,1);g.fillText(t,0,0);g.restore()})};
 const comic=board('comic',3.7,1.9,(g,w,h)=>type(g,w,h,[['Comic-Con',190,.4,'i'],['2005 / 7',84,.78,'700']]));
 const GUESS=[['Knight Shift',false],['Ye Olde Side-Scroller',true],['Four Crowns',false]],guess=GUESS.map(([n])=>board(n,4.5,1.7,(g,w,h)=>type(g,w,h,[[n,n.length>14?112:140,.52,'i']])));
 const keep_=group(scene);keep_.visible=false;{const rock=paint(0x4b4590,{roughness:.8,clearcoat:.1}),dark=paint(0x322c6e,{roughness:.85,clearcoat:.1}),roof=paint(0x8c2a6a,{roughness:.5});
  const cobble=kit.keep('cobble',()=>slab('cobble','#463c78',(g,w,h,r)=>{for(let y=0;y<h;y+=42)for(let x=-40+(y/42%2)*34;x<w;x+=68){g.fillStyle=`hsl(${248+r()*18} 32% ${33+r()*13}%)`;g.beginPath();g.roundRect(x+3,y+3,62,36,12);g.fill()}}));const f=put(keep_,new T.PlaneGeometry(40,34),cobble,0,0,9.5);f.rotation.x=-PI/2;f.castShadow=false;
  for(let y=0;y<5;y++)for(let x=-9;x<10;x++)put(keep_,rbox(1.96,.96,1,.12),(x*3+y*5)%4?rock:dark,x*2+(y%2),y+.5,FZ-.4);for(let x=-9;x<10;x+=1)if(x%2)put(keep_,rbox(1.3,1,1,.12),rock,x*1.4,5.4,FZ-.4);
  for(const x of [-10.5,10.5]){put(keep_,rod(2,2.2,8.6,18),rock,x,4.3,FZ-1);put(keep_,cone(2.6,3.4,18),roof,x,10.2,FZ-1);put(keep_,rbox(.7,1.3,.2,.1),lit(0xffb45a,1.8),x,5.6,FZ+1.02)}
  for(const x of [-7,-2.4,2.4,7]){const t=group(keep_,x,3.1,FZ+.35);put(t,rod(.06,.05,.7,8),mats.wood);t.userData.fire=put(t,cone(.2,.62,9),lit(0xffa030,3),0,.6,0);kit.halo(t,0xff8a2c,3.4,.65).position.y=.6}
  for(const x of [-4.7,0,4.7]){put(keep_,rbox(1.25,2.6,.07,.03),paint(0x9c2fd0,{roughness:.8}),x,3.4,FZ+.18);const m=put(keep_,sheet(.95,.95),decal(canvas('badge',128,128,g=>skull(g,64,56,36,'#f6e9ff'))),x,3.6,FZ+.24)}}
 let p,hp,kos,combo,comboT,next,lore,castle,signs=[],flash=0,stop=0,asked=0;
 function start(){
  while(foes.length)gone(foes[0],0);p={x:0,z:.4,vx:0,face:1,act:'',t:0,hurt:0,chain:0,hit:false,swing:0};hp=TUNE.hp;kos=combo=0;comboT=0;next=.6;lore=0;castle=false;camX=0;asked=0;stage(false);signs=[];comic.visible=false;guess.forEach(g=>g.visible=false);
  tally();show.hint('方向鍵移動，[A] 輕拳，[S] 重拳','方向鍵移動，A 輕拳，S 重拳');
 }
 const tally=()=>{show.score(kos,combo>2?'顆　連打 '+combo:'顆');show.pips(Math.max(0,hp),TUNE.hp)};
 function stage(on){castle=on;yard.visible=!on;keep_.visible=on;pal.root.visible=!on;const u=world.back;u.top.value.set(on?0x0c1460:0x141a7c);u.mid.value.set(on?0x4a2a9c:0xe0563a);u.sun.value.w=on?0:.8;world.key.color.set(on?0xffc890:0xffb27a);foes.forEach(f=>f.helm.visible=f.sword.visible=on)}
 function hangSign(g,x,z,data){g.visible=true;g.position.set(x,2.5,z);g.rotation.set(0,0,0);signs.push({g,x,z,y:2.5,drop:1,fall:0,v:0,sway:0,...data})}
 function smash(s){
  if(s.fall)return;s.fall=1;s.v=5;sfx.boom();world.shake(1.4);fx.burst(s.x,2.6,s.z+.4,{n:40,color:0xd89a5a,power:8,up:4,size:.2,glow:1});
  if(s.kind==='comic'){flash=.9;lore=2;stage(true);show.hush();show.say('2005 年 7 月，Dad ’n Me 上線。同一個月，同一個團隊在 Comic-Con 展出新的遊戲。');show.say('那時它還沒有正式的名字。三塊看板裡，哪一塊是當時的暫稱？用 [S] 打下來。');guess.forEach((g,i)=>hangSign(g,(i-1)*(W<14?4.7:6),-3.3,{kind:'guess',i}))}
  else if(GUESS[s.i][1]){lore=3;flash=.6;sfx.found();fx.burst(s.x,3,s.z+.5,{n:80,color:0xffc45c,power:11,up:6,size:.18});show.hush();show.say('就是這塊，當時的暫稱叫 Ye Olde Side-Scroller。');show.say('後來它換了名字，叫 Castle Crashers。',0,()=>show.learn());show.hint('')}
  else if(lore===2){show.hush();show.say('不是這塊，這是我們放上來的。')}
 }
 function hurtFoe(f,power,dir){
  f.hp-=power;f.hurt=1;f.state='air';f.t=0;f.wind=0;const h=power>2;f.vx=dir*(h?11:4.5);f.vy=h?8.5:4.4;f.spin=(h?9:3)*-dir;combo++;comboT=1.8;h?(sfx.boom(),world.shake(1.5)):(sfx.hit(),world.shake(.5));stop=h?.085:.045;
  const x=mix(p.x,f.x,.72);fx.burst(x,1.5+f.y,f.z+.6,{n:h?26:11,color:h?0xffd45e:0xffe9b0,power:h?10:6,up:2,size:h?.2:.13});
  if(f.hp<=0){f.state='dead';f.vx*=1.25;f.vy+=3;f.spin*=1.6;fx.burst(f.x,1.4+f.y,f.z,{n:16,color:0xd8cfba,power:7,up:5,size:.26,glow:.85,life:1});kos++;if(kos%8===0)hp=Math.min(TUNE.hp,hp+1);if(kos===3)show.hint('')}
  tally();
 }
 function swing_(kind){
  if(p.act&&p.t<(p.act==='S'?.4:.17))return;p.chain=kind==='A'?(p.chainT>0?p.chain+1:1):0;p.act=kind;p.t=0;p.hit=false;p.arm=kind==='A'?p.chain%2:1;p.chainT=.6;sfx.jump();
 }
 function strike(){
  const h=p.act==='S',range=h?2.9:2.35,power=h?TUNE.heavy:TUNE.light+(p.chain%4===0?1.4:0);let n=0;
  for(const f of foes)if(f.state!=='dead'&&(f.x-p.x)*p.face>-.6&&(f.x-p.x)*p.face<range+(f.big?.5:0)&&Math.abs(f.z-p.z)<(h?1.7:1.25)&&f.y<2.4){hurtFoe(f,power,p.face);n++}
  if(h)for(const s of signs)if(!s.fall&&Math.abs(s.x-p.x-p.face*1.1)<2.5&&p.z<.2){smash(s);n++;break}
  if(!h)for(const s of signs)if(!s.fall&&Math.abs(s.x-p.x-p.face)<2.2&&p.z<-.4){s.sway=1;sfx.land()}
  if(!n)world.shake(.12);
 }
 function pose(t,dt){
  const run=Math.min(1,Math.hypot(p.vx,p.vz||0)/4),w=t*11,k=p.act?clamp(p.t/(p.act==='S'?.52:.24)):1,f=p.face,h=p.act==='S';
  me.root.position.set(p.x,0,p.z);me.turn=near(me.turn??1,f,18,dt);me.root.rotation.y=me.turn*.72;me.root.scale.setScalar(1.16);const b=me.body;
  const wind=h?clamp(k/.34):clamp(k/.2),out=h?clamp((k-.34)/.16):clamp((k-.2)/.25),back=clamp((k-.68)/.32),go=out*(1-back);
  b.rotation.y=p.act?(p.arm?1:-1)*((h?.75:.35)*wind*(1-out)-(h?.85:.5)*go):0;b.rotation.x=.1+.22*go;b.position.y=run*Math.abs(Math.sin(w))*.1+.03*Math.sin(t*3);b.position.z=.34*go;me.head.rotation.y=-b.rotation.y*.7;me.head.rotation.x=p.hurt>0?-.4:.02;
  me.legs.forEach((l,i)=>l.rotation.x=p.act?(i?-.5:.45)*go:Math.sin(w+i*PI)*.85*run);
  for(let i=0;i<2;i++){const s=i?1:-1,rest=[s*1.12,1.2+.05*Math.sin(t*3+i),.52+.35*Math.sin(w+i*PI)*run];let to=rest;if(p.act&&p.arm===i){const pull=[s*1.35,h?1.95:1.5,h?-.85:-.2],hit=[s*.12,h?1.45:1.6,h?2.35:2];to=rest.map((v,j)=>mix(mix(mix(v,pull[j],wind),hit[j],out),v,back))}me.reach(i,...to);me.arms[i].fist.scale.setScalar(p.act&&p.arm===i?1+(h?.75:.3)*go:1)}
  me.root.visible=!(p.hurt>0&&Math.sin(t*50)>.3);arc.material.opacity=h?go*.55:0;arc.position.set(p.x+f*.9,1.75,p.z+.4);arc.rotation.set(.5,0,f>0?-1.1:1.1+PI*.95-PI*.95);arc.scale.set(f*1.3,1.3,1);stomp.position.set(p.x,.03,p.z);
  // 後面那位：抱胸、點頭、看你打。
  pal.body.position.y=.03*Math.sin(t*1.6);pal.reach(0,.46,1.36,.74);pal.reach(1,-.46,1.56,.8);pal.head.rotation.x=combo>3?.18*Math.sin(t*9):.05*Math.sin(t*1.6);pal.head.rotation.y=clamp((p.x+4.6)*.08,-.5,.6);
 }
 function draw(dt,t){
  pose(t,dt);
  for(const f of foes){const w=t*12+f.pace*9;f.root.position.set(f.x,f.y,f.z);f.root.scale.setScalar(f.scale*(f.state==='dead'?clamp((1.5-f.t)*2,.01,1):1));f.root.rotation.y=near(f.root.rotation.y,f.face*.75,9,dt);const walk=f.state==='walk'&&!f.wind;
   f.body.position.y=.98+(walk?Math.abs(Math.sin(w))*.12:0);if(f.state==='walk'){f.body.rotation.x=near(f.body.rotation.x,f.wind?-.35:.08,14,dt);f.body.rotation.z=near(f.body.rotation.z,walk?.08*Math.sin(w):0,14,dt)}else{f.body.rotation.z+=f.spin*dt}
   f.legs.forEach((l,i)=>l.rotation.x=walk?Math.sin(w+i*PI)*.9:.3);f.arms.forEach((a,i)=>a.rotation.x=f.wind?(i?-2.6*Math.min(1,f.wind*3):-.4):-.3+Math.sin(w+i*PI)*.5);f.cap.material=f.hurt>.5?kit.paint(0xffffff,{emissive:0xffe0a0,emissiveIntensity:.8}):mats.ivory;f.hurt=Math.max(0,f.hurt-dt*5)}
  for(const s of signs){s.drop=near(s.drop,0,4,dt);s.sway=near(s.sway,0,2,dt);if(s.fall){s.v-=26*dt;s.y+=s.v*dt;s.g.rotation.z+=1.7*dt;if(s.y<-4)s.g.visible=false}s.g.position.y=s.y+s.drop*6;s.g.userData.hang.rotation.z=.04*Math.sin(t*1.4+s.x)+s.sway*.3*Math.sin(t*14)}
  seats.forEach((s,i)=>s.rotation.x=.3*Math.sin(t*1.5+i));keep_.children.forEach(c=>c.userData.fire&&c.userData.fire.scale.set(1,1+.22*Math.sin(t*13+c.position.x),1));
  const at=signs.find(s=>!s.fall&&(s.kind==='comic'||lore===2&&GUESS[s.i][1]&&asked>14));at?bug.update(t,dt,at.x+1.7,at.y+1.6,at.z+.8):bug.update(t,dt,camX+W/2-2.4,5+.3*Math.sin(t),-1);
  camX=near(camX,clamp(p.x*.5,-3.2,3.2),4,dt);flash=Math.max(0,flash-dt*1.6);show.effect('flash',flash);fx.update(dt);
 }
 function update(dt0,t){
  // 打中的那一瞬間停一下，拳頭才有重量。
  stop-=dt0;const dt=stop>0?dt0*.06:dt0,h=k=>input.held.has(k)?1:0;p.chainT=(p.chainT||0)-dt;
  if(input.tap.has('KeyS')||input.tap.has('KeyX'))swing_('S');else if(['KeyA','KeyZ','Space'].some(k=>input.tap.has(k)))swing_('A');
  const dx=h('ArrowRight')-h('ArrowLeft'),dz=h('ArrowDown')-h('ArrowUp'),slow=p.act?(p.act==='S'?.15:.4):1;p.vx=dx*TUNE.walk*slow;p.vz=dz*4.6*slow;p.x=clamp(p.x+p.vx*dt,-END,END);p.z=clamp(p.z+p.vz*dt,FAR,NEAR);if(dx&&!p.act)p.face=dx;
  if(p.act){p.t+=dt;const s=p.act==='S';if(!p.hit&&p.t>(s?.22:.075)){p.hit=true;strike()}if(p.t>(s?.52:.24))p.act=''}
  p.hurt-=dt;comboT-=dt;if(comboT<=0&&combo){combo=0;tally()}
  next-=dt;const cap=lore===2?2:Math.min(6,2+Math.floor(kos/5));if(next<=0&&foes.filter(f=>f.state!=='dead').length<cap){spawn();next=Math.max(.7,TUNE.wave-kos*.05)}
  if(lore===0&&kos>=TUNE.signAt){lore=1;hangSign(comic,camX>0?-1.6:2.2,-3.2,{kind:'comic'});show.say('圍欄上多了一塊看板。走近，用 [S] 把它打下來。')}if(lore===2)asked+=dt;
  for(let i=foes.length-1;i>=0;i--){const f=foes[i];f.t+=dt;
   if(f.state==='walk'){const ex=p.x-f.x,ez=p.z-f.z,reach=f.big?2.1:1.65;f.face=Math.sign(ex)||1;
    if(f.wind){f.wind+=dt;if(f.wind>.62){f.wind=0;f.t=-.7;if(Math.abs(p.x-f.x)<reach+.35&&Math.abs(p.z-f.z)<1.1&&p.hurt<=0){hp-=f.big?2:1;p.hurt=1.1;combo=0;sfx.hurt();world.shake(1.1);fx.burst(p.x,1.6,p.z+.6,{n:12,color:0xff5a48,power:5});tally()}}}
    else if(Math.abs(ex)<reach&&Math.abs(ez)<.8){if(f.t>0)f.wind=.01}else{f.x+=clamp(ex-Math.sign(ex)*reach*.8,-1,1)*f.pace*dt;f.z+=clamp(ez,-1,1)*f.pace*.62*dt}
    for(const o of foes)if(o!==f&&o.state==='walk'){const a=f.x-o.x,b=f.z-o.z,d=Math.hypot(a,b);if(d<1.2&&d>.01){f.x+=a/d*dt*2;f.z=clamp(f.z+b/d*dt*2,FAR,NEAR)}}
   }else{f.vy-=24*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.y<=0&&f.vy<0){f.y=0;if(f.state==='air'){f.vy*=-.3;f.vx*=.4;if(Math.abs(f.vy)<1.6){f.state='walk';f.t=-.35;f.body.rotation.z=0}}else{f.vy*=-.45;f.vx*=.6;sfx.land()}}if(f.state==='dead'&&f.t>1.5)gone(f,i)}
  }
  draw(dt,t);if(hp<=0){sfx.boom();show.over('打飛 '+kos+' 顆按鍵')}
 }
 return {world,keys:['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyS','KeyZ','KeyX','Space'],pad:[['ArrowLeft','←'],['ArrowUp','↑'],['ArrowDown','↓'],['ArrowRight','→'],['KeyA','A'],['KeyS','S']],start,update,rest(dt,t){draw(dt,t)},peek:()=>({p,foes,signs,lore,hp,kos,camX}),
  fit(a){A=a;const tall=a<1;W=tall?11.5:19.5;world.frame({w:W,h:tall?10:10.4,x:camX,y:tall?2.6:3.3,tilt:11,aspect:a});world.back.horizon.value=tall?.56:.6;world.back.sun.value.y=tall?.58:.62}};
};
