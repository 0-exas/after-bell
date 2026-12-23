// 冰塔跳躍。封面：紅帽、綠外套、橘圍巾的男孩在圓塔裡蹬冰而上，井底泛著青光。
// 典故：第 6 層冰封著一台學校電腦 → 碰到它，整座塔變成黑底像素的 Xjump → 往上跳 8 層 → 顏色回來。
Reels.tower=(kit,show)=>{
 const {T,V,PI,put,group,mats,rbox,cone,ball,paint,lit,clamp,near,sfx}=kit,{input}=show;
 const TUNE={row:2.6,accel:40,top:11.5,grip:26,jump:15.4,boost:.92,gravity:38,scroll:.95,hurry:.022,fastest:3.8,pcAt:6,climb:8};
 const world=kit.world({mist:[0,27],fov:38,reach:13,key:0xe8f4ff,power:2.3,rim:0x2ff0d8,rimPower:3,sky:0x7fd0ff,ground:0x0a6a78,fill:1,env:.5,from:[-6,12,10],back:{top:0x0b2a9a,mid:0x063a66,low:0x04707c,rays:.9,cells:.8}}),{scene}=world;scene.fog=new T.Fog(0x052a5c,19,46);
 const H=13;let W=13,cam=0;
 // ── 塔身：從裡面看的圓筒，磚牆與拱窗畫成貼圖，隨高度往下捲。
 const wall=(glow)=>kit.canvas('ice'+glow,1024,1024,(g,w,h)=>{g.fillStyle=glow?'#000':'#0c3a72';g.fillRect(0,0,w,h);const rnd=i=>{const x=Math.sin(i*78.2)*43758.5;return x-Math.floor(x)};
  if(!glow)for(let y=0,n=0;y<16;y++)for(let x=-1;x<8;x++,n++){const k=rnd(n+3);g.fillStyle=`hsl(${206+k*14} 72% ${15+k*11}%)`;g.beginPath();g.roundRect(x*128+(y%2)*64+3,y*64+3,122,58,7);g.fill();g.fillStyle='#8fe8ff1c';g.fillRect(x*128+(y%2)*64+8,y*64+5,110,4)}
  for(const [x,y] of [[190,150],[700,640]]){const arch=(m)=>{g.beginPath();g.moveTo(x-m,y+190+m*.2);g.lineTo(x-m,y+m);g.arc(x+64,y+m*0+64,64+m,PI,0);g.lineTo(x+128+m,y+190+m*.2);g.closePath()};
   if(!glow){g.fillStyle='#16528c';arch(26);g.fill();g.strokeStyle='#0a2a58';g.lineWidth=4;g.stroke()}
   const q=g.createLinearGradient(0,y,0,y+190);q.addColorStop(0,'#1fd8d0');q.addColorStop(1,'#0a5c9a');g.fillStyle=q;arch(0);g.fill();g.fillStyle=glow?'#000':'#0b2f62';g.fillRect(x+58,y,12,194);for(let i=1;i<4;i++)g.fillRect(x,y+i*48,128,8)}});
 const maps=[0,1].map(i=>{const t=wall(i);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,3);return t});
 const shell=group(scene,0,0,-2.5),R=14.5,SPAN=43;const drumWall=put(shell,kit.keep('drum',()=>new T.CylinderGeometry(R,R,SPAN,72,1,true)),kit.keep('drumMat',()=>new T.MeshStandardMaterial({map:maps[0],emissiveMap:maps[1],emissive:0xffffff,emissiveIntensity:1.15,roughness:.5,side:T.BackSide})));drumWall.castShadow=false;
 // 塔壁上的螺旋冰階，往深處繞。
 const steps=Array.from({length:18},(_,i)=>{const g=group(shell);put(g,rbox(3,.4,1.5,.12),mats.ice);put(g,rbox(3,.12,1.55,.05),mats.snow,0,.22,0);for(let j=0;j<5;j++){const c=put(g,cone(.13,.7+.4*(j%2),7),mats.ice,(j-2)*.55,-.5,.4);c.rotation.x=PI}return g});
 const aurora=new T.Mesh(new T.PlaneGeometry(19,9),new T.ShaderMaterial({transparent:true,depthWrite:false,fog:false,blending:T.AdditiveBlending,uniforms:{t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 u;uniform float t;float h(float x){return fract(sin(x*91.7)*43758.5);}float n(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}void main(){float w=.32+.13*sin(u.x*7.+t*.35)+.07*sin(u.x*17.-t*.5),d=u.y-w;float a=exp(-abs(d)*(d<0.?30.:4.6))*(.35+.65*n(u.x*46.+t*.8))*smoothstep(0.,.36,u.x)*smoothstep(1.,.64,u.x);gl_FragColor=vec4(mix(vec3(.05,.95,.6),vec3(.2,.4,1.),clamp(d*2.,0.,1.))*a*.75,1.);}'}));scene.add(aurora);
 // ── 兩側冰柱
 const columns=[];for(let i=0;i<20;i++)for(const s of [-1,1]){const b=put(scene,rbox(1.3,1.26,1.9,.14),i%3?mats.ice:paint(0x5fb8f0,{roughness:.25,emissive:0x07407c,emissiveIntensity:.6}));columns.push({b,s,i})}
 // ── 冰階
 const pool={},live=[];
 function make(n){const w=n*.8,g=group(null),ice=g.userData.ice=group(g);put(ice,rbox(w,.52,1.8,.16),mats.ice,0,-.32,0);put(g,rbox(w+.08,.17,1.88,.08),mats.snow,0,-.07,0);const c=Math.round(w*2.6);for(let i=0;i<c;i++){const l=.35+.75*Math.abs(Math.sin(i*2.7+n)),m=put(ice,cone(.13,l,7),mats.ice,(i/(c-1)-.5)*(w-.35),-.55-l/2,.25+.45*Math.sin(i*1.9));m.rotation.x=PI}
  g.userData.lump=[-1,1].map(s=>put(ice,ball(.22),mats.snow,s*(w/2-.3),0,.2,[1.5,.5,1.2]));return g}
 function add(i){
  let n=i===0?20:Math.round(clamp(7.2-i*.035,3.6,8)*(.7+.5*Math.random())/.8),x=0;if(i&&i%25===0)n=16;if(i===pcAt)n=9;n=Math.min(n,Math.floor((i&&W<10?W*.66:W+1)/.8));
  const w=n*.8;if(i&&n<14&&i!==pcAt)x=(Math.random()*2-1)*(W/2-w/2);
  const g=(pool[n]||=[]).pop()||make(n);scene.add(g);g.userData.ice.visible=!mono;g.position.set(x,i*TUNE.row,-.45);const f={i,n,g,x,w,y:i*TUNE.row,tag:null};
  if(i&&i%5===0){f.tag=group(g,Math.min(w/2-.55,1.6),0,.93);const q=put(f.tag,rbox(1.05,.62,.12,.05),mats.ivory,0,-.36,0);put(f.tag,kit.sheet(.8,.8),kit.decal(kit.print(String(i))),0,-.36,.075)}
  else if(i%4===1&&i>1){f.tag=kit.cap(g,'↑',.8);f.tag.position.set((i%2?1:-1)*(w/2-.55),.2,-.35);f.tag.rotation.x=.35}
  if(f.tag)f.tag.visible=!mono;live.push(f);return f;
 }
 const drop=f=>{f.tag?.removeFromParent();f.g.removeFromParent();pool[f.n].push(f.g)};
 // ── 冰封的學校電腦
 const pc=group(scene),beige=mats.ivory;put(pc,rbox(1.35,1.15,1.05,.12),beige,0,1.18,0);put(pc,kit.sheet(.98,.76),lit(0x0a1a10,1),0,1.22,.531);const glyphs=put(pc,kit.sheet(.9,.68),kit.decal(kit.canvas('xj',90,68,(g)=>{g.fillStyle='#dfffe8';for(const [x,y,w] of [[8,58,40],[44,46,34],[12,34,30],[50,22,32],[20,10,26]])g.fillRect(x,y,w,3);g.fillRect(54,37,5,8);g.fillRect(52,40,9,2)})),0,1.22,.54);put(pc,rbox(1.8,.42,1.2,.08),beige,0,.36,0);put(pc,rbox(1.7,.12,.6,.05),beige,0,.1,.95);put(pc,rbox(.5,.06,.05,.02),mats.black,.45,.42,.61);
 const cube=put(pc,rbox(2.3,2.2,2,.2),paint(0xa8eaff,{roughness:.06,clearcoat:1,transparent:true,opacity:.3,depthWrite:false,emissive:0x1a90d0,emissiveIntensity:.35}),0,1.05,.15);
 const kid=kit.kid(scene,{cap:0xd6252f,shirt:0x14764a,pants:0x2b4d92,scarf:0xff7a1e,bag:0x8a6a45,long:true,shoe:0xd42f3c}),shade=kit.blob(scene,1.4),bug=kit.butterfly(scene),fx=kit.sparks(scene,260);
 let p,time,best,last,combo,lore=0,from=0,made,pcAt=TUNE.pcAt,buffer,flip,pix=0,flashing=0,mono=false;
 function start(){
  while(live.length)drop(live.pop());cam=H/2-2.2;time=0;best=0;last=0;combo=0;made=0;buffer=0;flip=0;lore=0;pcAt=TUNE.pcAt;look(false);
  p={x:0,y:0,vx:0,vy:0,on:null,side:0,air:0};while(made*TUNE.row<cam+H)add(made++);p.on=live[0];pc.visible=true;pc.scale.setScalar(1);show.effect('pix',pix=0);
  show.score(0,'層');show.hint('[←] [→] 助跑，[空白鍵] 起跳。跑得越快，跳得越高','左右助跑，跑得越快跳得越高');
 }
 // 像素段只留雪面、白色的人和兩條邊線，其餘都退掉，主角才認得出來。
 const inks=[],chalk=lit(0xffffff,1.6),soot=lit(0x000000,1);kid.root.traverse(m=>{if(m.isMesh){const c=m.material.color.getHex();inks.push([m,m.material,[0x151626,0x14141c,0xff7a1e,0x8a6a45,0x8c2430,0xd6252f].includes(c)?soot:chalk])}});
 function look(on){mono=on;inks.forEach(([m,own,flat])=>m.material=mono?flat:own);live.forEach(f=>{f.g.userData.ice.visible=!mono;if(f.tag)f.tag.visible=!mono});columns.forEach(({b})=>b.scale.x=mono?.1:1);bug.glow.visible=!mono;shell.visible=aurora.visible=!mono;world.back.out_.value=mono?0:1;scene.fog.color.set(mono?0x000000:0x052a5c)}
 function jump(){
  const v=TUNE.jump+Math.abs(p.vx)*TUNE.boost;p.vy=v;p.on=null;buffer=0;sfx.jump();flip=v>21.5?(Math.sign(p.vx)||1):0;p.spin=0;fx.burst(p.x,p.y+.1,.5,{n:flip?18:8,color:0xe4fbff,power:3.4,up:2.4,size:.12,glow:1.1});
 }
 function land(f){
  p.on=f;p.y=f.y;p.vy=0;p.spin=0;flip=0;const d=f.i-last;last=f.i;sfx.land();if(d>1){combo+=d;fx.burst(p.x,p.y+.5,.6,{n:10+d*7,color:[0xffc45c,0x5ce0ff,0xff7ac8,0x8dff9a][d%4],power:4+d,up:4});if(d>2)world.shake(.5)}else combo=0;
  if(f.i>best){best=f.i;if(best===3)show.hint('')}
  show.score(best,combo>2?'層　連跳 '+combo:'層');
  if(lore===1&&f.i-from>=TUNE.climb)finish();
 }
 function enter(){
  lore=1;from=last;sfx.boom();world.shake(1.6);fx.burst(p.x,p.y+1,.8,{n:60,color:0xbff4ff,power:8,up:5,size:.2});pc.visible=false;look(true);show.effect('pix',pix=1);flashing=.7;
  show.hush();show.say('冰裡是學校的電腦，螢幕上開著一款老遊戲，叫 Xjump。');show.say('一樣是往上跳。再上 8 層，看它後來變成了什麼。');
 }
 function finish(){lore=2;look(false);show.effect('pix',pix=0);flashing=.8;sfx.found();world.shake(1);fx.burst(p.x,p.y+1,.8,{n:70,color:0x7fe9ff,power:9,up:6});show.hush();show.say('變成了這座冰塔。');show.say('作者在訪談裡提過，靈感來自學校電腦裡的 Xjump。',0,()=>show.learn())}
 function draw(dt,t){
  world.view.y=cam;world.key.position.y=cam+12;world.key.target.position.y=cam;world.rim.position.y=cam-6;
  shell.position.y=cam;maps.forEach(m=>m.offset.y=(cam*.62/SPAN*3)%1);aurora.position.set(0,cam+4.6,-13);aurora.material.uniforms.t.value=t;world.back.shift.value.y=cam*.05;
  steps.forEach((g,i)=>{const y=((i*2.4-cam*.62)%43.2+43.2)%43.2-21.6,a=(i*2.4)*.32;g.position.set(Math.sin(a)*(R-1.6),y,-Math.abs(Math.cos(a))*(R-1.6));g.rotation.y=-Math.atan2(Math.sin(a),Math.abs(Math.cos(a)))*.9});
  columns.forEach(({b,s,i})=>{const y=((i*1.3-cam)%26+26)%26-13;b.position.set(s*(W/2+.72+(i%2)*.06),cam+y,-.1)});
  const q=live.find(f=>f.i===pcAt);if(q&&lore===0){pc.position.set(q.x,q.y,-.2);cube.scale.setScalar(1+.012*Math.sin(t*3))}else if(lore)pc.visible=false;
  const r=kid.root;kid.pose(t,dt,{run:Math.abs(p.vx)/8,air:p.on?0:p.vy>1?1:-1,side:p.side});if(flip&&!p.on)p.spin=Math.max(-PI*2,p.spin-dt*9.5);const a=flip?p.spin*Math.sign(flip):0,c=1.1;r.rotation.z=a;r.position.set(p.x+Math.sin(a)*c,p.y+c-Math.cos(a)*c,.6);r.scale.setScalar(1.42);
  shade.visible=!!p.on;shade.position.set(p.x,p.y+.03,.45);if(combo>2&&!p.on&&Math.random()<dt*50)fx.burst(p.x,p.y+.8,.2,{n:1,color:[0xffc45c,0x5ce0ff,0xff7ac8,0x8dff9a][Math.floor(Math.random()*4)],power:1,up:0,size:.16,g:3});
  const goal=lore===0&&q&&q.y<cam+H*.62?[q.x+.9,q.y+2.5]:(f=>f?[f.x+.6,f.y+1.5]:[W/2-1.6,cam+3])(live.find(f=>f.i===last+3));bug.update(t,dt,...goal,.9);fx.update(dt);
 }
 function update(dt,t){
  time+=dt;const h=k=>input.held.has(k)?1:0,dir=h('ArrowRight')-h('ArrowLeft');
  if(dir)p.vx=clamp(p.vx+dir*TUNE.accel*(p.vx*dir<0?1.9:p.on?1:.8)*dt,-TUNE.top,TUNE.top);else if(p.on)p.vx-=Math.sign(p.vx)*Math.min(Math.abs(p.vx),TUNE.grip*dt);
  p.side=dir||(Math.abs(p.vx)>1?Math.sign(p.vx):p.side*.9);
  p.x+=p.vx*dt;if(Math.abs(p.x)>W/2-.4){p.x=Math.sign(p.x)*(W/2-.4);if(Math.abs(p.vx)>4){fx.burst(p.x,p.y+.8,.4,{n:6,color:0xbff4ff,power:3,size:.1});sfx.land()}p.vx*=-.92}
  if(['Space','ArrowUp'].some(k=>input.tap.has(k)))buffer=.13;else buffer-=dt;
  if(p.on&&(buffer>0||h('Space')||h('ArrowUp')))jump();
  if(p.on){if(Math.abs(p.x-p.on.x)>p.on.w/2+.22){p.on=null}}
  if(!p.on){const old=p.y;p.vy=Math.max(-20,p.vy-TUNE.gravity*dt);p.y+=p.vy*dt;if(p.vy<=0)for(const f of live)if(old>=f.y&&p.y<=f.y&&Math.abs(p.x-f.x)<f.w/2+.22){land(f);break}}
  if(lore===0&&last===pcAt&&p.on){const f=p.on;if(Math.abs(p.x-f.x)<1.7)enter()}
  if(best>=4)cam+=Math.min(TUNE.fastest,TUNE.scroll+time*TUNE.hurry)*(lore===1?.6:1)*dt;cam=Math.max(cam,near(cam,p.y+.6,5,dt));
  while(made*TUNE.row<cam+H)add(made++);while(live[0]&&live[0].y<cam-H)drop(live.shift());
  draw(dt,t);flashing=Math.max(0,flashing-dt*2);show.effect('flash',flashing);
  if(p.y<cam-H/2-1.2){sfx.boom();show.over('跳到第 '+best+' 層')}
 }
 return {world,keys:['ArrowLeft','ArrowRight','ArrowUp','Space'],pad:[['ArrowLeft','←'],['ArrowRight','→'],['Space','跳']],start,update,rest(dt,t,s){if(s==='over'){p.vy-=38*dt;p.y=Math.max(cam-20,p.y+p.vy*dt)}draw(dt,t)},peek:()=>({p,live,last,best,lore,cam,W}),
  fit(A){const w=clamp(A*H*.62,7.6,14.5);if(Math.abs(w-W)>.5){W=w;if(show.state==='ready')start()}W=w;world.frame({w:A<1?W+1.6:W,h:A<1?14:H,y:cam-(A<1?1:0),tilt:5,aspect:A})}};
};
