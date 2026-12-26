// 放映機：遊戲先畫在電腦的螢幕上，鏡頭穿進玻璃後接成全螢幕，離開時原路退出來。
// 白話說，螢幕裡和全螢幕是同一場遊戲、同一格畫面，只是鏡頭越靠越近，所以看不到換頁。
const REEL_TIME={
 light:620,   // 光碟收進去後，螢幕一格格亮起遊戲（毫秒）
 dive:1750,   // 鏡頭從桌前推到全螢幕
 surface:1150 // 離開時退出螢幕
};
// 六則典故的一句話與出處。找到之後，開盒時會寫在說明下方。
const REEL_NOTES={
 shaft:['原作的 Windows 版有雙人模式：黃衣用方向鍵，綠衣用 Z 和 X。當年登記要 500 日圓。','https://nagi-p.com/v1/nssh.html'],
 gold:['據記載，作者最早想做的是捕魚遊戲，後來才把水裡的魚換成地底的金塊。','https://moegirl.uk/index.php?title=黄金矿工&variant=zh'],
 tower:['作者 Johan Peitz 提過，靈感來自學校電腦裡一款叫 Xjump 的跳塔遊戲。','https://en.wikipedia.org/wiki/Icy_Tower'],
 mines:['早期 Windows 的踩地雷藏著密語：輸入 XYZZY，再按 Shift 和 Enter，螢幕左上角的一顆像素會告訴你底下有沒有雷。','https://www.activewin.com/winxp/tips/misc/3.shtml'],
 volley:['原作沒有公開程式。gorisanson 把執行檔一行行拆開，找回球的算法和電腦對手的判斷，在網頁上重製出來。','https://github.com/gorisanson/pikachu-volleyball#game-structure'],
 dad:['2005 年 7 月，同一個團隊也在 Comic-Con 展出下一款遊戲，當時的暫稱是 Ye Olde Side-Scroller，後來叫 Castle Crashers。','https://www.newgrounds.com/bbs/topic/308188/']
};
const ReelSave={
 name:k=>'afterbell.'+k+'.story.v1',session:{},
 has(k){try{return this.session[k]||Number(localStorage.getItem(this.name(k)))===2}catch{return !!this.session[k]}},
 add(k){this.session[k]=true;try{localStorage.setItem(this.name(k),'2')}catch{}dispatchEvent(new Event('reelsaved'))},
 get count(){return Object.keys(REEL_NOTES).filter(k=>this.has(k)).length}
};
function createTheatre(ctx,dialog,low){
 const {T,renderer,parts}=ctx,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ease=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
 const redraw=()=>dispatchEvent(new Event('scorechange')),{tan,PI,exp,log}=Math;
 const HALF_W=16.19,HALF_H=12.34,INSIDE=.87,FOV=36; // 螢幕玻璃的半寬半高（公分），和結尾穿進螢幕同一組數字
 let kit,film,phase='off',key='',game,at=0,then=0,clock=0,cross=0,state='ready',overAt=0,paused=false,loop=0,ticket=0,ready=false,original,cells=0,done;

 // ── 畫面：高動態範圍底片 → 光暈 → 調色。螢幕裡與全螢幕走同一條。
 function lab(){
  const target=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,...o});
  // 螢幕裡與全螢幕各有一套底片，交疊時不必每格重配大小。
  const set=()=>({hdr:target(4,4,{depthBuffer:true,samples:4}),soft:[target(2,2),target(2,2),target(2,2)]}),sets=[set(),set()],crt=target(1024,768,{generateMipmaps:false});
  const vertexShader='varying vec2 uvv;void main(){uvv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
  const shader=(uniforms,fragmentShader,o={})=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:false,...o});
  const down=shader({map:{value:null},px:{value:new T.Vector2()},cut:{value:0}},`varying vec2 uvv;uniform sampler2D map;uniform vec2 px;uniform float cut;
   void main(){vec3 s=vec3(0.);float k=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){float w=exp(-float(i*i+j*j)*.32);s+=w*min(texture2D(map,uvv+vec2(i,j)*px).rgb,vec3(6.));k+=w;}s/=k;
    float l=max(s.r,max(s.g,s.b));if(cut>0.)s*=smoothstep(cut,cut+.7,l);gl_FragColor=vec4(s,1.);}`);
  const u={map:{value:null},a:{value:null},b:{value:null},c:{value:null},res:{value:new T.Vector2()},pix:{value:0},wet:{value:0},t:{value:0},tint:{value:new T.Vector4(1,1,1,0)},flash:{value:0},cells:{value:1},screen:{value:0},alpha:{value:1}};
  const grade=shader(u,`varying vec2 uvv;uniform sampler2D map,a,b,c;uniform vec2 res;uniform vec4 tint;uniform float pix,wet,t,flash,cells,screen,alpha;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   vec3 neutral(vec3 k){float x=min(k.r,min(k.g,k.b)),o=x<.08?x-6.25*x*x:.04;k-=o;float p=max(k.r,max(k.g,k.b));if(p<.76)return k;float d=.24,n=1.-d*d/(p+d-.76);k*=n/p;return mix(k,vec3(n),1.-1./(.15*(p-n)+1.));}
   void main(){
    vec2 v=uvv;if(screen>.5)v.y=1.-v.y;vec2 w=v;
    if(wet>0.)w+=wet*vec2(sin(v.y*21.+t*2.1)*.0032,cos(v.x*17.+t*1.7)*.0042);
    vec2 g=res/max(4.,res.y/180.);vec2 low=(floor(w*g)+.5)/g;
    vec3 s=texture2D(map,pix>.5?low:w).rgb;
    if(pix<1.)s+=texture2D(a,w).rgb*.42+texture2D(b,w).rgb*.34+texture2D(c,w).rgb*.3;
    s=neutral(s*1.04);
    if(pix>0.){float l=dot(s,vec3(.3,.6,.1));vec3 m=vec3(.8,.96,.86)*smoothstep(.2,.24,l);s=mix(s,m,pix);}
    s=mix(s,s*tint.rgb,tint.a);if(wet>0.)s=mix(s,s*vec3(.62,.92,1.12)+vec3(0.,.02,.05),wet);
    vec2 e=v-.5;s*=1.-.42*dot(e,e);s+=flash;
    if(cells<1.){vec2 q=floor(v*vec2(32.,24.));float o=length((q+.5)/vec2(32.,24.)-.5)*.9+h(q)*.28,k=(cells*1.25-o)*9.;s=mix(vec3(.004,.008,.05),s+vec3(.25,.5,1.)*exp(-max(k,0.)*1.6),step(0.,k));}
    if(screen<.5){s=clamp(s,0.,1.);s=mix(s*12.92,1.055*pow(s,vec3(1./2.4))-.055,step(.0031308,s));s+=(h(gl_FragCoord.xy+fract(t))-.5)/255.;}
    gl_FragColor=vec4(s,alpha);}`,{transparent:true});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),grade);quad.frustumCulled=false;const stage=new T.Scene();stage.add(quad);const lens=new T.Camera(),size=new T.Vector2();
  const pass=(m,to)=>{quad.material=m;renderer.setRenderTarget(to);renderer.render(stage,lens)};
  // inside 時畫給電腦螢幕：螢幕是 4:3，比觀眾的視窗多露出上下，中央那塊和全螢幕是同一個取景。
  function shoot(world,inside,opacity=1,to=inside?crt:null){
   const {hdr,soft}=sets[inside?1:0];['a','b','c'].forEach((k,i)=>u[k].value=soft[i].texture);u.map.value=hdr.texture;
   renderer.getDrawingBufferSize(size);const A=innerWidth/innerHeight;
   let w=inside?1024:size.x,h=inside?768:size.y;const k=inside?1:Math.min(1,Math.sqrt(2.6e6/(w*h)));w=Math.round(w*k);h=Math.round(h*k);
   if(hdr.width!==w||hdr.height!==h){hdr.setSize(w,h);soft.forEach((s,i)=>s.setSize(Math.max(2,w>>2+i),Math.max(2,h>>2+i)))}
   const cam=world.camera;
   if(inside){const th=tan(cam.fov*PI/360),fv=INSIDE*Math.min(1,HALF_W/(A*HALF_H)),fh=INSIDE*Math.min(A*HALF_H/HALF_W,1),y=th/fv*cam.near,x=th*A/fh*cam.near;cam.projectionMatrix.makePerspective(-x,x,y,-y,cam.near,cam.far);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()}
   const keep=[renderer.autoClear,renderer.getRenderTarget()];renderer.autoClear=true;
   renderer.setRenderTarget(hdr);renderer.render(world.scene,cam);
   soft.reduce((from,s,i)=>{down.uniforms.map.value=from.texture;down.uniforms.px.value.set(1.6/s.width,1.6/s.height);down.uniforms.cut.value=i?0:.92;pass(down,s);return s},hdr);
   u.res.value.set(w,h);u.t.value=clock;u.screen.value=inside?1:0;u.alpha.value=inside?1:opacity;u.cells.value=inside?cells:1;
   grade.blending=opacity<1&&!inside?T.NormalBlending:T.NoBlending;renderer.autoClear=false;pass(grade,to);
   renderer.autoClear=keep[0];renderer.setRenderTarget(keep[1]);
   if(inside)cam.updateProjectionMatrix();
  }
  return {crt,u,shoot,hdr:sets[0].hdr,warm:()=>[down,grade].forEach(m=>{quad.material=m;renderer.compile(stage,lens)})};
 }

 // ── 介面：只留返回、喇叭、分數、一行提示和觸控鍵。
 const hud=document.createElement('section');hud.className='reel';hud.hidden=true;hud.tabIndex=-1;hud.setAttribute('aria-label','遊戲');
 hud.innerHTML='<output><b></b><small></small><i></i></output><p class="say" aria-live="polite"></p><div class="slots" hidden></div><nav aria-label="觸控操作"></nav><div class="found" hidden><span aria-hidden="true"></span><a target="_blank" rel="noopener">出處 ↗</a></div><div class="props"></div>';
 // 右上角的玻璃列和頁首的控制列同一個位置，不隨遊戲文字淡入，折射才不會中斷。
 const tools=document.createElement('div');tools.className='reel-tools';tools.dataset.glass='dark'; // 遊戲畫面一律是暗的，正午主題也用夜間的玻璃
 tools.innerHTML='<button class="volume-key" aria-label="聲音"></button><button class="out">←　返回選片</button>';
 const [mute,out]=tools.children;
 dialog.append(hud,tools);Glass.fit(tools);
 const [board,line,slots,pad,found,props]=hud.children,[num,unit,pips]=board.children;
 // 喇叭和控制列是同一個開關，遊玩時控制列收起來了，這裡留一個。
 const sound=document.getElementById('music-sound');mute.innerHTML=sound?.querySelector('svg')?.outerHTML||'';mute.hidden=!sound;
 const heard=()=>mute.setAttribute('aria-pressed',sound?.getAttribute('aria-pressed')==='true');heard();if(sound)new MutationObserver(heard).observe(sound,{attributes:true,attributeFilter:['aria-pressed']});
 mute.onclick=()=>{sound.click();hud.focus({preventScroll:true})};
 const input={held:new Set(),tap:new Set(),x:0,y:0,seen:false,touch:matchMedia('(pointer:coarse)').matches};
 let queue=[],hint='',talk=0,shownLine='';
 // 文字像網站的內文那樣一個字一個字讀亮。[ ] 內的字畫成鍵帽。
 function write(text){
  if(text===shownLine)return;shownLine=text;line.replaceChildren();let i=0;
  for(const part of text.split(/(\[[^\]]+\])/)){
   if(!part)continue;const key=part[0]==='[';
   for(const ch of key?[part.slice(1,-1)]:part){const s=document.createElement(key?'kbd':'span');s.textContent=ch;s.style.animationDelay=(low.matches?0:Math.min(i++*24,900))+'ms';line.append(s)}
  }
 }
 function speak(dt){
  if(talk>0){talk-=dt;if(talk>0)return;}
  if(queue.length){const q=queue.shift();write(q.text);talk=q.time;q.then?.()}else write(paused?'暫停中　按 [Enter] 繼續':hint);
 }
 const show={input,
  hint(text,touch){hint=input.touch&&touch!==undefined?touch:text},
  // 重要的話排隊說完，不互相蓋掉。
  say(text,time=0,then){queue.push({text,time:time||1.5+[...text].length*.13,then})},
  hush(){const skipped=queue;queue=[];talk=0;skipped.forEach(q=>q.then?.())}, // 台詞被略過，該發生的事照樣發生
  get talking(){return talk>0||queue.length>0},
  score(n,label=''){const s=String(n);if(num.textContent!==s){num.textContent=s;if(state==='play'&&!low.matches)num.animate([{transform:'scale(1.16)'},{transform:'none'}],{duration:240,easing:'ease-out'})}if(unit.textContent!==label)unit.textContent=label},
  pips(n,of){const s=n+'/'+of;if(pips.dataset.n===s)return;pips.dataset.n=s;pips.replaceChildren(...Array.from({length:of},(_,i)=>{const e=document.createElement('u');if(i<n)e.className='on';return e}))},
  slots,props, // props 放各款自己加的畫面元件，退出和換片時整層清空
  effect:(name,value)=>{film.u[name].value=value},
  over(text){if(state!=='play')return;state='over';Music.scene('over');overAt=clock;show.hush();input.held.clear();hint=text+(input.touch?'　點一下再來':'　[Enter] 再來');},
  begin(){if(state==='ready')wake()}, // 還沒動過就做了特殊操作，也算開始
  get state(){return state},
  // 典故找到了：存起來，右下角飛進一隻金蝶，附出處。
  learn(){
   const fresh=!ReelSave.has(key);ReelSave.add(key);kit.sfx.found();
   found.firstChild.replaceChildren(...Object.keys(REEL_NOTES).map(k=>{const b=document.createElement('i');b.className=ReelSave.has(k)?k===key&&fresh?'on new':'on':'';return b}));
   found.lastChild.href=REEL_NOTES[key][1];found.hidden=false;clearTimeout(done);done=setTimeout(()=>found.hidden=true,14000);
  }
 };

 const wipe=()=>{found.hidden=slots.hidden=true;slots.replaceChildren();props.replaceChildren()};
 // ── 開盒讀說明時就先備好：編譯、貼圖一格傳一張、試畫一次。放入光碟後就不用再等。
 const beat=()=>new Promise(r=>requestAnimationFrame(r));
 async function load(k){
  if(phase==='load'&&key===k)return;
  Music.cue(k); // 這一首也趁讀說明時先備好
  const mine=++ticket;ready=false;key=k;phase='load';state='ready';paused=false;cells=0;cross=0;clock=0;queue=[];hint='';talk=0;shownLine='';line.replaceChildren();wipe();num.textContent=unit.textContent='';pips.replaceChildren();delete pips.dataset.n;
  hud.className='reel '+k+(input.touch?' touch':'');
  await Promise.all(['600 88px CircleTC','600 88px "AB Fill"','88px Ins'].map(f=>document.fonts.load(f,'字A').catch(()=>{})));
  kit??=createKit(ctx);film??=lab();
  if(mine!==ticket)return;
  for(const n of ['pix','wet','flash'])film.u[n].value=0;film.u.tint.value.set(1,1,1,0);
  game=Reels[k](kit,show);game.start(true);
  pad.replaceChildren(...(game.pad||[]).map(([code,label])=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.key=code;
   b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('held');press(code)};
   b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>{b.classList.remove('held');input.held.delete(code)};return b}));
  game.fit(innerWidth/innerHeight);
  const last=renderer.getRenderTarget();renderer.setRenderTarget(film.hdr);
  let compiled;try{compiled=renderer.compileAsync(game.world.scene,game.world.camera)}finally{renderer.setRenderTarget(last)}
  await Promise.race([compiled.catch(()=>{}),new Promise(r=>setTimeout(r,4000))]);
  if(mine!==ticket)return;
  // 提示字第一次畫出來要準備約 0.2 秒，先用看不見的濃度畫一次。
  hud.hidden=false;hud.style.opacity=.004;write(hint);
  const maps=new Set();game.world.scene.traverse(o=>[o.material].flat().forEach(m=>m&&['map','emissiveMap'].forEach(n=>m[n]?.image&&maps.add(m[n]))));
  for(const m of maps){if(mine!==ticket)return;renderer.initTexture(m);await beat()}
  if(mine!==ticket)return;film.warm();await beat();if(mine!==ticket)return;film.shoot(game.world,true);await beat();if(mine===ticket){film.shoot(game.world,false,1,film.crt);ready=true;redraw();
   // 音效排在模型和貼圖之後才讀，不和它們搶同一刻。放入光碟到能玩還有兩秒多，來得及。
   Clips.load(k==='gold'&&SOUND.miner!=='原本'&&'黃金礦工');Clips.load(SOUND.boom!=='原本'&&'重擊-'+SOUND.boom);
  }
 }
 function enter(){
  if(phase!=='load'||!ready)return false;
  document.body.classList.add('diving');hud.hidden=false;hud.classList.remove('live');
  if(low.matches){phase='play';live();return true}
  phase='light';Music.scene('light');at=then=performance.now();original??=parts('Screen').material.emissiveMap;redraw();return true;
 }
 function live(){
  hud.style.opacity='';shownLine='';line.replaceChildren();
  phase='play';Music.scene('play');Clips.open();cross=1;document.body.classList.add('in-game');hud.classList.add('live');hud.focus({preventScroll:true});then=performance.now();cancelAnimationFrame(loop);loop=requestAnimationFrame(frame);
 }
 function step(now){
  const dt=Math.min(.04,Math.max(0,(now-then)/1000));then=now;clock+=dt;
  game.fit(innerWidth/innerHeight);
  if(!paused){
   if(state==='play')game.update(dt,clock);else game.rest(dt,clock,state);
   game.world.tick(clock,dt);
  }
  input.tap.clear();if(phase==='play')speak(dt);
 }
 function frame(now){if(phase!=='play')return;loop=requestAnimationFrame(frame);step(now);film.shoot(game.world,false)}
 // 每格在桌面畫面之前：推進時間，把遊戲畫進電腦螢幕。
 function before(){
  if(!['light','dive','surface'].includes(phase))return;
  const now=performance.now();
  if(phase==='light'){cells=clamp((now-at)/REEL_TIME.light);if(cells===1){phase='dive';Music.scene('dive');at=now}}
  step(now);film.shoot(game.world,true);
  parts('Screen').material.emissiveMap=film.crt.texture;redraw();
 }
 const progress=()=>phase==='dive'?clamp((performance.now()-at)/REEL_TIME.dive):phase==='surface'?1-clamp((performance.now()-at)/REEL_TIME.surface):0;
 // 鏡頭轉正、推到玻璃佔滿畫面，其他光碟往兩旁讓開。寫法和結尾穿進螢幕相同。
 function approach(cases,camera){
  const p=progress();if(!p)return;
  const V=(...a)=>new T.Vector3(...a),screen=parts('Screen'),frame=screen.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(0,17.2,12.74));
  const pos=V().setFromMatrixPosition(frame),front=new T.Quaternion().setFromRotationMatrix(frame),back=front.clone().invert(),from=camera.position.clone().sub(pos).applyQuaternion(back);
  const face=ease(0,.62,p),push=ease(.06,1,p),fov=mix(camera.fov,FOV,face),half=tan(fov*PI/360),close=INSIDE*Math.min(HALF_H/half,HALF_W/(half*camera.aspect));
  const z=exp(mix(log(from.z),log(close),push)),keep=1-face;
  cases.forEach((g,i)=>{const k=ease(i*.03,.5+i*.03,p),q=g.position.clone().sub(pos).applyQuaternion(back);q.x+=(q.x<0?-1:1)*78*k*k;q.y+=(i%2?26:-10)*k;q.z+=24*k;g.position.copy(q.applyQuaternion(front).add(pos));g.updateMatrixWorld(true);if(k>.995)g.visible=false});
  camera.position.set(from.x/from.z*z*keep,from.y/from.z*z*keep,z).applyQuaternion(front).add(pos);camera.quaternion.slerp(front,face);camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  screen.material.emissiveIntensity=mix(screen.material.emissiveIntensity,1.02,face);
 }
 // 玻璃快佔滿時，全螢幕的清晰畫面在同一個取景上疊進來。
 function after(){
  if(phase!=='dive'&&phase!=='surface')return;const p=progress();cross=ease(.8,1,p);
  if(cross>0)film.shoot(game.world,false,cross);
  if(phase==='dive'&&p>=1)live();
  if(phase==='surface'&&p<=0)finish();
 }
 let gone;
 function leave(then_){
  Music.scene('leave');Clips.close();gone=then_;ticket++;paused=false;hud.classList.remove('live');cancelAnimationFrame(loop);document.body.classList.remove('in-game');input.held.clear();clearTimeout(done);found.hidden=true;
  if(phase==='off'||phase==='load'||low.matches||phase==='light')return finish();
  at=performance.now()-(phase==='dive'?(1-progress())*REEL_TIME.surface:0);phase='surface';then=performance.now();redraw();
 }
 function finish(){
  phase='off';cross=0;hud.hidden=true;wipe();hud.style.opacity='';document.body.classList.remove('diving');
  if(original)parts('Screen').material.emissiveMap=original;
  const old=game;game=null;setTimeout(()=>old&&dispose(old),60);const f=gone;gone=null;f?.();redraw();
 }
 // 共用的形體留著，單次用的陰影貼圖還給顯示卡。
 function dispose(g){g.world.key.shadow.map?.dispose();g.world.key.shadow.map=null}

 // ── 操作
 function wake(){
  if(paused){paused=false;Music.scene('play');then=performance.now();write(hint);return true}
  if(state==='ready'){state='play';show.hush();game.begin?.();return true}
  if(state==='over'&&clock-overAt>.55){state='play';Music.scene('play');show.hush();game.start();game.begin?.();return true}
  return false;
 }
 function press(code){if(phase!=='play')return;const was=state;wake();if(state==='play'&&(was!=='over')&&!input.held.has(code))input.tap.add(code);input.held.add(code)}
 function pause(){if(phase==='play'&&state==='play'&&!paused){paused=true;Music.scene('pause');Clips.quiet();input.held.clear()}}
 dialog.addEventListener('keydown',e=>{
  if(phase!=='play'||e.ctrlKey||e.metaKey||e.altKey||e.key==='Escape'||e.key==='Tab')return;
  if(e.target.closest('button,a')&&['Enter','Space'].includes(e.code))return;
  if(game.type?.(e)){e.preventDefault();return}
  if(e.code==='KeyP'&&state==='play'&&!game.keys.includes('KeyP')){e.preventDefault();if(!e.repeat)paused?wake():pause();return}
  const own=game.keys.includes(e.code),go=['Enter','Space'].includes(e.code);
  if(!own&&!go&&!paused)return;e.preventDefault();if(!e.repeat)own?press(e.code):wake();
 });
 dialog.addEventListener('keyup',e=>input.held.delete(e.code));
 addEventListener('blur',()=>{input.held.clear();pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();then=performance.now()});
 let press_;
 const place=e=>{input.x=e.clientX/innerWidth*2-1;input.y=1-e.clientY/innerHeight*2;input.seen=true;if(e.pointerType==='touch')input.touch=true;else if(e.pointerType==='mouse')input.touch=false;hud.classList.toggle('touch',input.touch)};
 hud.addEventListener('pointermove',e=>{place(e);if(press_&&Math.hypot(e.clientX-press_[0],e.clientY-press_[1])>14)press_.moved=true;game?.point?.('move',e)});
 hud.addEventListener('pointerdown',e=>{
  if(phase!=='play'||e.target.closest('button,a'))return;place(e);hud.focus({preventScroll:true});const was=state;
  if(paused||state!=='play'){wake();if(was!=='ready'||!game.point)return}
  press_=[e.clientX,e.clientY];press_.at=performance.now();game.point?.('down',e);
 });
 hud.addEventListener('pointerup',e=>{if(!press_)return;const p=press_;press_=null;if(!e.target.closest('button,a'))game?.point?.('up',e,{moved:!!p.moved,held:performance.now()-p.at})});
 hud.addEventListener('contextmenu',e=>e.preventDefault());
 hud.classList.toggle('touch',input.touch);
 return {load,enter,leave,before,approach,after,out,get phase(){return phase},get game(){return game},get film(){return film},show,get time(){return clock}};
}
