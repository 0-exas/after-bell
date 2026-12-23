// 踩地雷。封面：鍵帽鋪成的雷區，黃色笑臉彎著腰插旗。規則用 1cto 引擎（MIT）。
// 典故分四拍，每一拍都看得見：掀開格子撿到 X Y Z Z Y → 按 Shift＋Enter → 左上角一顆像素亮起並放大 → 光打在游標下的格子，白的安全、黑的有雷。
Reels.mines=(kit,show)=>{
 const {T,V,PI,put,group,mats,rbox,paint,clamp,mix,smooth,near,sfx,print,decal,sheet}=kit,{input}=show,E=window.MinesEngine;
 const WORD='XYZZY',INK=['','#1f49d8','#1c8f45','#cc2f2a','#5b2a9c','#8a3218','#13808a','#22242e','#555b68'];
 const world=kit.world({mist:[0,12.5],mistColor:0x050a36,fov:32,reach:11,power:2.5,env:.34,fill:.5,from:[-8,11,5],back:{top:0x0c1f86,mid:0x070f4a,low:0x04082c,horizon:.62,rays:1,cells:1}});
 const {scene,camera}=world;
 const at=i=>[(i%9)-4,Math.floor(i/9)-4],cell=i=>({row:Math.floor(i/9),col:i%9});
 // 底座與外圍一望無際的鍵帽。
 put(scene,rbox(9.5,.5,9.5,.12),paint(0x1c3796,{roughness:.35,metalness:.3}),0,-.62,0);
 put(scene,rbox(9.6,.05,9.6,.02),kit.lit(0x5c93ff,.8),0,-.38,0).castShadow=false;
 const far=[];for(let z=-22;z<9;z++)for(let x=-21;x<=21;x++)if(Math.abs(x)>5||z<-5||z>5)far.push([x,z]);
 const sea=new T.InstancedMesh(rbox(.93,.6,.93,.11,.78),paint(0xb9ae99,{roughness:.6}),far.length),M=new T.Matrix4();sea.receiveShadow=true;scene.add(sea);
 far.forEach(([x,z],i)=>{const r=Math.sin(x*12.9+z*78.2)*43758.5,h=(r-Math.floor(r));M.makeTranslation(x*1.02,-.75-.28*h,z*1.02);sea.setMatrixAt(i,M);sea.setColorAt(i,new T.Color().setScalar(.34+.4*h))});
 const flagOf=parent=>{const g=group(parent);put(g,kit.rod(.028,.028,.95,8),mats.steel,0,.45,0);put(g,kit.ball(.055,12),mats.steel,0,.94,0);const c=put(g,kit.keep('flag',()=>{const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(.3,.06,.56,-.2);s.quadraticCurveTo(.28,-.24,0,-.4);return new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false})}),paint(0xe32a26,{roughness:.55,side:T.DoubleSide}),.02,.9,-.015);g.userData.cloth=c;return g};
 for(const [x,z,s] of [[-8.2,-7,1],[8.8,-9,1],[-12,-13,1.1],[13,-6,1]]){const f=flagOf(scene);f.position.set(x,-.45,z);f.scale.setScalar(s)}
 function mineOf(parent){const g=group(parent),m=paint(0x1b2033,{metalness:.55,roughness:.28});put(g,kit.ball(.3),m);for(const [x,y,z] of [[0,1,0],[1,.1,0],[-1,.1,0],[0,.1,1],[0,.1,-1],[.7,.7,.2],[-.7,.7,.2]]){const s=put(g,kit.rod(.045,.065,.16,10),m);s.position.set(x,y,z).normalize().multiplyScalar(.34);s.quaternion.setFromUnitVectors(V(0,1,0),V(x,y,z).normalize())}return g}
 // ── 81 格。每格一顆鍵帽、一張數字；雷與旗用到才出現。
 const capMat=mats.ivory,hot=paint(0xfff0c6,{roughness:.4,emissive:0xffb43a,emissiveIntensity:.35}),glass=paint(0xcfd8ff,{transparent:true,opacity:.34,roughness:.2,depthWrite:false}),floor=paint(0x9cabd6,{roughness:.62,clearcoat:.1});
 const cells=Array.from({length:81},(_,i)=>{const [x,z]=at(i),g=group(scene,x*1.02,0,z*1.02);put(g,rbox(.95,.12,.95,.05),floor,0,-.33,0);const k=put(g,rbox(.95,.62,.95,.12,.78),capMat);
  const n=put(g,sheet(.78,.78),decal(print('1')),0,-.262,0);n.rotation.x=-PI/2;n.visible=false;return {g,k,n,lift:0,push:0,fly:0,v:V(),spin:V(),flag:null,mine:null,letter:''}});
 // ── 笑臉
 const face=group(scene);face.scale.setScalar(1.5);const body=group(face),yellow=paint(0xffc91c,{roughness:.32,clearcoat:.8}),navy=paint(0x1b2553),orange=paint(0xe9731f,{roughness:.5});
 put(body,kit.ball(.52),yellow,0,.95,0);const eye=kit.eyes(body,.17,1.05,.44,.13);const brows=[-1,1].map(s=>{const b=put(body,kit.pill(.022,.13),mats.black,s*.19,1.27,.42);b.rotation.z=PI/2-s*.3;return b});
 const sweat=put(body,kit.ball(.07),mats.ice,.36,1.2,.36,[.8,1.3,.8]);
 const mouth=put(body,kit.donut(.13,.026,PI),mats.black,0,.8,.47);
 const legs=[-1,1].map(s=>{const p=kit.limb(body,s*.2,.52,0,.06,.24,navy);put(p,kit.ball(.17),orange,0,-.36,.06,[.95,.66,1.35]);put(p,kit.rod(.12,.13,.12),orange,0,-.26,0);return p});
 const arms=[-1,1].map(s=>{const p=kit.limb(body,s*.48,.92,.05,.055,.26,navy);put(p,kit.ball(.13),mats.white,0,-.38,0);return p});
 const spare=flagOf(arms[1]);spare.position.set(0,-.38,.05);spare.rotation.x=PI;spare.scale.setScalar(.8);
 const shade=kit.blob(scene,1.3);
 const bug=kit.butterfly(scene),fx=kit.sparks(scene,320);
 // 從畫面左上角打到格子的一道光。
 const beam=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,uniforms:{k:{value:0},dark:{value:0},t:{value:0}},
  vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float k,dark,t;void main(){float e=smoothstep(0.,.32,u.x)*smoothstep(1.,.68,u.x);float a=e*k*(.62-.3*u.y)*(.93+.07*sin(u.y*40.-t*9.));vec3 c=mix(vec3(.75,.87,1.)*1.25,vec3(.02,.0,.02),dark);gl_FragColor=vec4(c*a,a*mix(.12,.86,dark));}'}));
 beam.frustumCulled=false;beam.renderOrder=50;scene.add(beam);
 const spot=new T.SpotLight(0xe6f0ff,0,40,.075,.4,0);spot.position.set(-6,9,3);scene.add(spot,spot.target);
 let board,hover=-1,cursor=40,keyboard=false,lamp=null,lens=0,mode=0,typed=0,time=0,used=0,wait=0,peek=null,home=[-6.3,-1.9],goal=home.slice(),pos=home.slice(),hop=0,mood=0,boom=null,push=0,told={};
 const got=[false,false,false,false,false];
 const alive=()=>show.state==='play'&&board.status!=='won'&&board.status!=='lost';
 function reset(c){c.k.visible=true;c.k.position.set(0,0,0);c.k.rotation.set(0,0,0);c.k.scale.setScalar(1);c.k.material=capMat;c.fly=0;c.lift=0;c.n.visible=false;c.letter='';if(c.flag)c.flag.visible=false;if(c.mine)c.mine.visible=false}
 function start(){
  board=E.newGame(E.BEGINNER,{random:Math.random});cells.forEach(reset);hover=-1;boom=null;mood=0;wait=0;goal=home.slice();time=0;
  if(mode===2)mode=1;if(lamp){lamp.remove();lamp=null}beam.material.uniforms.k.value=0;spot.intensity=0;lens=0;peek=null;push=0;
  show.score(10,'顆雷');tell();
 }
 function tell(){
  const n=got.filter(Boolean).length;
  if(mode>=2)return show.hint('白的安全，黑的有雷。跟著這顆像素清完這一盤');
  if(n===5)return show.hint('組成密語了。按下 [Shift] + [Enter]','組成密語了，點上面的 [Shift Enter]');
  if(n)return show.hint('有幾格底下藏著字，把它們找齊');
  show.hint('點一下掀開，右鍵插旗。數字是周圍八格的雷','點一下掀開，按住插旗。數字是周圍八格的雷');
 }
 // 第一次掀開後才決定字母藏在哪：全部是還沒掀開的安全格，由近到遠，靠推理就挖得到。
 function hide(){
  const free=cells.map((_,i)=>i).filter(i=>!board.mines.has(i)&&!board.revealed.has(i)),rim=i=>{let n=0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const c=i%9+dx,r=Math.floor(i/9)+dz;if(c>=0&&c<9&&r>=0&&r<9&&board.revealed.has(r*9+c))n++}return n+Math.random()};
  free.sort((a,b)=>rim(b)-rim(a));[...WORD].forEach((ch,i)=>{if(!got[i]&&free.length)cells[free.shift()].letter=ch+i});
 }
 function rack(){
  if(show.slots.children.length)return;show.slots.hidden=false;
  [...WORD].forEach(ch=>{const b=document.createElement('button');b.type='button';b.tabIndex=-1;b.textContent=ch;show.slots.append(b)});
 }
 function collect(i){
  if(got[i])return;got[i]=true;rack();show.slots.children[i].classList.add('on');sfx.coin();
  if(got.every(Boolean)){const b=document.createElement('button');b.type='button';b.className='on go';b.textContent='Shift  ↵';b.onclick=unlock;show.slots.append(b)}
  if(!told.a){told.a=1;show.say('格子底下藏著一個字。')}tell();
 }
 function open(i){
  if(!alive())return;const before=board.revealed,was=board.mines;
  if(mode===2&&board.mines?.has(i)&&!board.revealed.has(i)&&board.markers.get(i)!=='flag'){flag(i);if(!told.b){told.b=1;show.say('那顆是黑的，旗子先插好了。')}return}
  const type=board.revealed.has(i)?'chord':'reveal';board=E.applyAction(board,{type,cell:cell(i),now:Math.round(time*1000),questionsEnabled:false});
  if(!was&&board.mines)hide();
  const [cx,cz]=at(i);let n=0;
  for(const j of board.revealed)if(!before.has(j)){const c=cells[j],[x,z]=at(j),d=Math.hypot(x-cx,z-cz);c.fly=-d*.045-.001;c.v.set((x-cx)*.8+(Math.random()-.5)*2,6.5+Math.random()*2.5,2+(z-cz)*.5);c.spin.set(Math.random()*9-4,Math.random()*5,Math.random()*9-4);n++;
   const clue=E.cellView(board,cell(j)).clue;if(clue){c.n.material=decal(print(String(clue),{color:INK[clue],font:'800 112px CircleTC'}));c.n.visible=true}
   if(c.letter){const k=+c.letter[1],ch=c.letter[0];c.letter='';const [px,pz]=at(j);fx.burst(px,.4,pz,{n:16,power:4,up:4});setTimeout(()=>collect(k),d*45+160)}}
  if(n){sfx.key();n>6&&sfx.land();if(mode===2)used+=1}
  if(!told.c&&board.revealed.size&&!got.some(Boolean)){told.c=1;show.hint('')}
  if(board.status==='lost')blow([...board.exploded][0]??i);else if(board.status==='won')win();
  show.score(E.mineCounter(board),'顆雷');
 }
 function flag(i){
  if(!alive()||board.revealed.has(i)||!board.mines)return;
  board=E.applyAction(board,{type:'cycleMarker',cell:cell(i),now:0,questionsEnabled:false});const c=cells[i],on=board.markers.get(i)==='flag';
  if(on){c.flag??=flagOf(c.g);c.flag.position.y=.3;c.flag.scale.setScalar(.01);const [x,z]=at(i);goal=[x*1.02-.72,z*1.02-.35];hop=1;sfx.jump()}else sfx.key();
  if(c.flag)c.flag.visible=on;show.score(E.mineCounter(board),'顆雷');
 }
 function blow(i){
  const [x,z]=at(i);boom={i,t:0};mood=-1;sfx.boom();world.shake(3);show.effect('flash',.5);fx.burst(x,.3,z,{n:90,color:0xff8a2e,power:11,up:7,size:.2,life:1.1});fx.burst(x,.3,z,{n:50,color:0xd8cfba,power:9,up:6,size:.26,glow:.8,life:1.2});
  for(const m of board.mines)shell(m,.15+.05*Math.hypot(at(m)[0]-x,at(m)[1]-z));
  cells.forEach((c,j)=>{const [a,b]=at(j),d=Math.hypot(a-x,b-z);if(d<3.2&&!board.revealed.has(j)&&!board.mines.has(j)){c.lift=1.6/(1+d)}});
  show.over(got.some(Boolean)&&mode<2?'踩到了。找到的字還在，':'踩到了一顆雷');
 }
 function shell(i){const c=cells[i];c.mine??=mineOf(c.g);c.mine.visible=true;c.mine.position.y=.02;c.k.visible=false}
 function win(){
  mood=1;sfx.found();for(const m of board.mines){const c=cells[m];c.flag??=flagOf(c.g);c.flag.visible=true;c.flag.position.y=.3}
  for(let k=0;k<6;k++)setTimeout(()=>fx.burst((Math.random()-.5)*9,1,(Math.random()-.5)*7,{n:22,power:6,up:7,life:1.2}),k*160);
  const had=mode===2;if(had){mode=3;if(proved)show.over('71 格全部安全');else{proved=true;show.over('早期 Windows 的踩地雷，就藏著這組密語。');show.learn()}}else show.over('全部掀開了');
 }
 // ── 密語生效
 function unlock(){
  show.begin();if(mode===2||!alive())return;if(!board.mines){open(40)}rack();[...show.slots.children].forEach(b=>b.classList.add('on'));got.fill(true);mode=2;wait=0;used=0;show.hush();show.hint('');sfx.found();goal=home.slice();
  lamp=document.createElement('i');lamp.className='lamp dot';lamp.setAttribute('aria-hidden','true');show.props.append(lamp);
  setTimeout(()=>{show.slots.hidden=true;show.slots.replaceChildren()},900);
  show.say('看左上角。整個螢幕最邊邊，有一顆像素亮了。',3.4,()=>setTimeout(()=>lamp?.classList.remove('dot'),900));
  show.say('把它放大來看：白色，游標底下安全；變黑，底下就是雷。',5.2,()=>{lens=1});tell();
 }
 let proved=false;
 function proof(){if(proved)return;proved=true;show.say('早期 Windows 的踩地雷，就藏著這組密語。');show.say('那顆像素只有一個點大，知道的人才會看它。',0,()=>show.learn())}
 // ── 指到哪一格
 const ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),-.25),hit=V();
 function pick(){ray.setFromCamera({x:input.x,y:input.y},camera);if(!ray.ray.intersectPlane(plane,hit))return -1;const c=Math.round(hit.x/1.02)+4,r=Math.round(hit.z/1.02)+4;return c<0||c>8||r<0||r>8?-1:r*9+c}
 let armed=-1,held=0,holding=-1;
 function point(type,e,o){
  if(type==='move'){if(e.pointerType!=='touch'){keyboard=false;hover=pick()}return}
  if(type==='down'){keyboard=false;hover=pick();if(hover>=0)cells[hover].push=1;if(e.pointerType==='touch'){holding=hover;held=0}else if(e.button===2)flag(hover);return}
  if(type==='up'){
   const i=pick();if(e.pointerType==='touch'){const long=holding<0;holding=-1;if(long||o?.moved||i<0)return;if(mode===2&&armed!==i){armed=i;hover=i;return}open(i);armed=-1;return}
   if(e.button===0&&i>=0&&!o?.moved)open(i);
  }
 }
 function type(e){
  if(e.code==='Enter'&&e.shiftKey){if(got.every(Boolean)||typed===5)unlock();return true}
  const m=/^Key([A-Z])$/.exec(e.code);if(!m||e.repeat)return false;
  if(m[1]==='F'&&!'XYZ'.includes('F')&&typed===0){if(show.state==='play'&&hover>=0)flag(hover);return true}
  if(mode!==2){typed=WORD[typed]===m[1]?typed+1:m[1]==='X'?1:0;if(typed===5){typed=0;got.fill(true);rack();[...show.slots.children].forEach(b=>b.classList.add('on'));if(!show.slots.querySelector('.go')){const b=document.createElement('button');b.type='button';b.className='on go';b.textContent='Shift  ↵';b.onclick=unlock;show.slots.append(b)}tell()}}
  return 'XYZ'.includes(m[1]);
 }
 function animate(t,dt){
  cells.forEach((c,i)=>{
   const covered=!board.revealed.has(i);
   if(c.fly!==0){c.fly+=dt;if(c.fly>0){c.v.y-=26*dt;c.k.position.addScaledVector(c.v,dt);c.k.rotation.x+=c.spin.x*dt;c.k.rotation.y+=c.spin.y*dt;c.k.rotation.z+=c.spin.z*dt;c.k.scale.setScalar(clamp(1.35-c.fly*1.6,.001,1));if(c.fly>.85){c.k.visible=false;c.fly=0}}}
   else if(covered&&c.k.visible){
    const on=i===hover&&show.state==='play';c.push=near(c.push,0,10,dt);c.lift=near(c.lift,on?.13:0,on?18:7,dt);c.k.position.y=c.lift-.16*c.push;
    c.k.material=peek===i?glass:on?hot:capMat;
   }
   if(c.flag?.visible){c.flag.scale.setScalar(near(c.flag.scale.x,.86,12,dt));c.flag.position.y=.3+c.k.position.y;c.flag.userData.cloth.rotation.y=.25*Math.sin(t*4+i)}
   if(c.mine?.visible&&board.status==='lost')c.mine.position.y=.02+.05*Math.abs(Math.sin(t*5+i));
  });
  // 笑臉：平常站在棋盤邊看著游標，插旗時跳過去。
  const d=Math.hypot(goal[0]-pos[0],goal[1]-pos[1]);pos[0]=near(pos[0],goal[0],6,dt);pos[1]=near(pos[1],goal[1],6,dt);hop=near(hop,0,3,dt);
  if((goal[0]!==home[0]||goal[1]!==home[1])&&d<.15&&hop<.05&&show.state==='play'){wait+=dt;if(wait>1.6){goal=home.slice();wait=0;hop=1}}else wait=0;
  const y=(d>.2?Math.abs(Math.sin(t*9))*.55:0)+(mood>0?Math.abs(Math.sin(t*7))*.6:0),ground=Math.abs(pos[0])<5&&Math.abs(pos[1])<5?.32:-.05;
  face.position.set(pos[0],ground+y,pos[1]);shade.position.set(pos[0],ground+.02,pos[1]);
  const [hx,hz]=hover>=0?at(hover):[0,3],yaw=Math.atan2(hx-pos[0],hz-pos[1]+3);face.rotation.y=near(face.rotation.y,mood?0:clamp(yaw,-1.2,1.2),7,dt);
  body.rotation.z=.05*Math.sin(t*2.1);body.scale.y=1+.025*Math.sin(t*3.2);mouth.rotation.z=mood<0?0:PI;mouth.position.y=mood<0?.7:.8;brows.forEach((b,i)=>b.position.y=1.27+(mood<0?-.03:.03*Math.sin(t*1.3)));
  arms[0].rotation.z=mood>0?-2.6:-.45;arms[1].rotation.z=mood>0?2.6:.35;arms[1].rotation.x=-.5-(d>.2?.6:0);legs.forEach((l,i)=>l.rotation.x=d>.2?Math.sin(t*16+i*PI)*.8:0);
  // 金蝶停在最近一個還沒挖到的字母上方；密語齊了就去左上角。
  const next=cells.findIndex((c,i)=>c.letter&&!board.revealed.has(i));let b=[4.9,2+.3*Math.sin(t),-5];
  if(mode===2)b=[-6.5,2.6,-4.5];else if(next>=0&&show.state==='play'){const [x,z]=at(next);b=[x*1.02,1.15,z*1.02]}bug.update(t,dt,...b);
  if(boom){boom.t+=dt;show.effect('flash',Math.max(0,.5-boom.t*2.2))}
  light(t,dt);fx.update(dt);
 }
 function light(t,dt){
  const u=beam.material.uniforms;u.t.value=t;const on=mode===2&&lens&&hover>=0&&!board.revealed.has(hover)&&show.state==='play';
  const mine=on&&board.mines.has(hover);peek=null;
  if(lamp)lamp.classList.toggle('black',!!mine);
  u.k.value=near(u.k.value,on?1:0,14,dt);u.dark.value=near(u.dark.value,mine?1:0,20,dt);spot.intensity=near(spot.intensity,on&&!mine?26:0,14,dt);
  if(on){
   const [x,z]=at(hover),c=cells[hover],v=V(x*1.02,.3,z*1.02);spot.target.position.copy(v);spot.target.updateMatrixWorld();
   if(mine){c.mine??=mineOf(c.g);c.mine.visible=true;c.mine.position.y=-.02;peek=hover}
   // 光束兩端：左上角的像素，和格子在畫面上的寬度。
   v.project(camera);const p=beam.geometry.attributes.position,s=.07*9.6/Math.max(9.6,world.view.w)*2.1,A=world.camera.aspect,dx=v.x+1,dy=(v.y-1)/A,l=Math.hypot(dx,dy)||1,nx=-dy/l*s*1.15,ny=dx/l*s*1.15*A;
   p.setXYZ(0,-1+nx*.35,1+ny*.35,0);p.setXYZ(1,-1-nx*.35,1-ny*.35,0);p.setXYZ(2,v.x+nx,v.y+ny,0);p.setXYZ(3,v.x-nx,v.y-ny,0);p.needsUpdate=true;
  }
  cells.forEach((c,i)=>{if(c.mine?.visible&&i!==peek&&board.status!=='lost')c.mine.visible=false});
 }
 return {peek:()=>({board,cells,mode,got,camera,hover,used,lamp}),world,keys:['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Enter'],start,point,type,
  begin(){if(show.input.seen&&!keyboard)hover=pick()},
  update(dt,t){
   time+=dt;const k=input.tap,m=(code,d,ok)=>{if(k.has(code)){keyboard=true;if(ok)cursor+=d;hover=cursor;sfx.key()}};
   if(keyboard||k.size){if(!keyboard&&hover>=0)cursor=hover;m('ArrowLeft',-1,cursor%9>0);m('ArrowRight',1,cursor%9<8);m('ArrowUp',-9,cursor>8);m('ArrowDown',9,cursor<72);if((k.has('Space')||k.has('Enter'))&&hover>=0)open(hover)}
   if(holding>=0){held+=dt;if(held>.38){flag(holding);holding=-1}}
   if(mode===2&&used>=4)proof();push=near(push,mode===2?1:0,2,dt);animate(t,dt);
  },
  rest(dt,t){animate(t,dt)},
  fit(A){const tall=A<1,h=tall?[-3.1,-6.5]:[-6.3,-1.9];if(h[0]!==home[0]){if(goal[0]===home[0]&&goal[1]===home[1])goal=h.slice();if(show.state==='ready')pos=h.slice();home=h}world.frame({w:tall?10.6:15.5,h:tall?14:10.6,x:tall?0:-.5-.3*push,z:tall?.9:.75-.2*push,tilt:tall?60:50,aspect:A})}};
};
