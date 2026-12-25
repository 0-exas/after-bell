// 盒蓋、盤片與封套都在原來的相機內。光碟入托後交給放映機穿進螢幕，退出沿原路合蓋。
function createAlbum(ctx,cases,low,ease){
 const {T,scene,camera,parts}=ctx;
 const seat=parts('OpticalDiscSeat');
 // 放入光碟的節拍。time 全長（毫秒），tray 托盤收進去與 dim 四周亮回來各佔全長的哪一段。
 // 退片是同一段倒著走：rewind 要多久，shut 倒到幾成時開始合蓋。盒內.js 會換成讓紙雕露出來的那一版。
 const pace={time:1320,tray:[.71,.98],dim:[0,.46],rewind:640,shut:.62};
 const dialog=document.createElement('dialog');
 dialog.id='disc-room';
 dialog.setAttribute('aria-label','光碟與遊戲');
 dialog.innerHTML=`<section class="sleeve">
  <div class="words"><h2></h2><p></p><small></small><span></span><p class="note" hidden></p></div>
  <nav class="acts"><button class="eject">返回選片</button><button class="insert milk">放入光碟　↵</button></nav>
 </section><div class="load-disc" hidden><span>正在讀取光碟</span></div>`;
 document.body.append(dialog);
 const [info,loading]=dialog.children;
 const [title,origin,version,keys,note]=info.firstElementChild.children;
 const theatre=window.Theatre=createTheatre(ctx,dialog,low);
 const [exit,play]=info.querySelectorAll('button');
 [play,exit,loading].forEach(Glass.fit);
 const ray=new T.Raycaster(),mouse=new T.Vector2();
 let index=-1,start=0,closing=false,level=0,hold,launchAt=0,tilt=0,load=0,back=0;
 const redraw=()=>dispatchEvent(new Event('scorechange'));
 const filter=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
   color:0x010629,transparent:true,depthWrite:false,opacity:0
 }));
 filter.visible=false;filter.renderOrder=-1;scene.add(filter);
 const card=document.createElement('canvas');card.width=768;card.height=768;
 const pen=card.getContext('2d'),map=new T.CanvasTexture(card);
 map.colorSpace=T.SRGBColorSpace;
 const imprint=new T.Mesh(new T.PlaneGeometry(120,118),new T.MeshBasicMaterial({map}));
 imprint.rotation.y=Math.PI;imprint.position.set(7,0,1.56);
 let stroke=-1;
 function sign(g,k){
   const step=Math.floor(k*50);
   if(step===stroke)return;
   stroke=step;
   pen.fillStyle='#101c59';pen.fillRect(0,0,768,768);
   pen.fillStyle='#b9ccff';pen.font='560 27px CircleTC,"AB Fill"';pen.letterSpacing='2px';
   pen.fillText('AFTER BELL',62,82);pen.textAlign='right';pen.fillText('0'+(index+1)+' / 06',706,82);pen.textAlign='left';pen.letterSpacing='0px';
   pen.save();pen.beginPath();pen.rect(0,0,768*k,768);pen.clip();
   pen.translate(48,463);pen.rotate(-.12);
   pen.font='italic 85px "Segoe Print",cursive';pen.fillStyle='#fff5c3';
   pen.fillText(g.author,0,0,658);
   pen.strokeStyle='#ffe798';pen.lineWidth=4;pen.beginPath();pen.moveTo(34,41);
   pen.quadraticCurveTo(270,8,600,24);pen.stroke();pen.restore();
   pen.font='italic 58px Ins';pen.fillText(g.year+'    /    '+g.english,62,689,644);
   map.needsUpdate=true;
 }
 function pick(x,y){
   ray.setFromCamera(mouse.set(x/innerWidth*2-1,1-y/innerHeight*2),camera);
   const hit=ray.intersectObjects(cases.filter(g=>g.visible&&g.userData.selectable),true).find(h=>h.object.visible);
   if(!hit)return -1;
   let o=hit.object;
   while(o&&!cases.includes(o))o=o.parent;
   return cases.indexOf(o);
 }
 function open(i){
   if(index!==-1)return;
   const g=GameArchive.games[i];
   index=i;start=performance.now();stroke=-1;tilt=0;
   // 夜間蓋一層深藍。正午不能蓋白，會被當成強光炸出星芒，改成把後面擦淡，透出頁面的白。
   Object.assign(filter.material,LightInk.value?{blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor}:{blending:T.NormalBlending});
   title.textContent=g.title;origin.replaceChildren(...Phrases(g.origin));
   version.textContent=g.remake;keys.textContent=g.controls;
   // 找到過的典故留在盒子裡，隨時能再讀。
   note.hidden=!ReelSave.has(g.key);
   if(!note.hidden){const [text,href]=REEL_NOTES[g.key],a=document.createElement("a");a.href=href;a.target="_blank";a.rel="noopener";a.textContent="出處 ↗";note.replaceChildren(text+"　",a)}
   cases[i].userData.lid.add(imprint);
   document.body.classList.add('album-open');
   dialog.showModal();play.focus({preventScroll:true});redraw();
   // 盒蓋停穩、觀眾在讀說明時，先把這片備好。
   setTimeout(()=>{if(index===i&&!closing)theatre.load(g.key)},low.matches?0:920);
 }
 function close(){
   if(index<0||closing)return;
   clearTimeout(hold);loading.hidden=true;closing=true;
   if(!launchAt){theatre.leave();return shut()}
   // 先沿原路退出螢幕，再把放片倒著走：托盤退出、光碟飛回盒裡，盒蓋邊合邊歸位。
   info.hidden=true;start=Infinity;
   theatre.leave(()=>{back=performance.now()-pace.rewind*(1-load);start=back+pace.rewind*pace.shut;document.body.classList.remove('inserting');play.disabled=false;play.classList.remove('holding');redraw()});
 }
 function shut(){
   document.body.classList.remove('inserting');
   start=performance.now()-540*(1-level);
   play.disabled=false;play.classList.remove('holding');redraw();
 }
 function launch(){
   if(launchAt||closing||index<0)return;
   clearTimeout(hold);
   theatre.load(GameArchive.games[index].key);play.disabled=true;
   launchAt=Math.max(performance.now(),start+(low.matches?0:860));
   document.body.classList.add('inserting');Music.scene('insert');
   info.hidden=true;loading.style.setProperty('--read',pace.time+'ms');loading.hidden=false;redraw();
 }
 let holdStart=0,ignoreClick=false;
 play.onpointerdown=e=>{
   if(e.button!==0)return;
   holdStart=e.timeStamp;ignoreClick=false;
   play.setPointerCapture(e.pointerId);play.classList.add('holding');
   hold=setTimeout(launch,970);
 };
 const cancelHold=()=>{clearTimeout(hold);play.classList.remove('holding')};
 play.onpointercancel=play.onlostpointercapture=cancelHold;
 play.onpointerup=e=>{
   if(!play.classList.contains('holding'))return;
   cancelHold();
   if(e.timeStamp-holdStart>300||!play.matches(':hover')&&e.pointerType==='mouse')ignoreClick=true;
 };
 play.onclick=e=>{if(!ignoreClick||!e.detail)launch();ignoreClick=false};
 exit.onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onpointermove=e=>{tilt=e.clientX/innerWidth-.5;redraw()};
 theatre.out.onclick=close;
 function present(){
   if(index<0)return;
   const now=performance.now(),g=cases[index],{hinge,disc}=g.userData;
   const narrow=innerWidth/innerHeight<=1.12;
   level=launchAt&&closing&&!back?1:low.matches?Number(!closing):closing?1-ease(0,540,now-start):ease(0,860,now-start);
   const a=level,b=ease(.24,.98,a);
   load=!launchAt?0:back?low.matches?0:Math.max(0,1-(now-back)/pace.rewind):closing?load:low.matches?1:Math.max(0,Math.min(1,(now-launchAt)/pace.time));
   const w=Math.min(narrow?.40:.23,(narrow?.36:.51)*innerHeight/innerWidth);
   const z=14.2*camera.projectionMatrix.elements[0]/(2*w);
   function at(x,y,d){
     return new T.Vector3((x*2-1)*d/camera.projectionMatrix.elements[0],
       (1-y*2)*d/camera.projectionMatrix.elements[5],-d).applyQuaternion(camera.quaternion).add(camera.position);
   }
   const dest=at(narrow?.65:.796,narrow?.285:.46,z);
   const q=camera.quaternion.clone().multiply(new T.Quaternion().setFromEuler(
     new T.Euler(.085,-.21+(low.matches?0:(window.Tilt?.now?.5*Tilt.now.x*Tilt.set.ending:tilt)*.21),-.105)));
   g.position.lerp(dest,a);g.quaternion.slerp(q,a);
   hinge.rotation.y=-2.83*b;
   sign(GameArchive.games[index],ease(.63,1,a));
   disc.position.set(7,0,6*b+24*ease(0,.22,load));
   disc.rotation.set(-.14*b,.12*b,.26*b);
   g.updateWorldMatrix(true,true);
   if(load){
     const fly=ease(.08,.69,load);
     const world=disc.getWorldPosition(new T.Vector3());
     // 盤片先離開盒底，盒身讓開視線後才水平落座。盤座跟著同一座光碟機收回。
     MeadowActor.tray(1-ease(...pace.tray,load));
     const target=seat.getWorldPosition(new T.Vector3());
     world.lerp(target,fly);
     world.y+=Math.sin(Math.PI*fly)*9;
     g.position.lerp(at(-.1,1.7,z),ease(.04,.55,load));
     g.updateWorldMatrix(true,true);
     disc.position.copy(g.worldToLocal(world));
     const flat=seat.getWorldQuaternion(new T.Quaternion()).multiply(
       new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2));
     disc.quaternion.slerp(g.quaternion.clone().invert().multiply(flat),fly);
     disc.rotateZ(4*ease(0,.75,load));disc.updateWorldMatrix(true,true);
   }
   filter.position.copy(at(.5,.5,z+19));filter.quaternion.copy(camera.quaternion);
   filter.scale.setScalar((z+19)*6);filter.material.opacity=.83*ease(.45,1,a)*(1-ease(...pace.dim,load));
   filter.visible=a>0;filter.updateWorldMatrix(true,false);
   if(closing&&a===0&&!load){
     imprint.removeFromParent();closing=false;index=-1;launchAt=back=load=0;MeadowActor.tray(1);
     document.body.classList.remove('album-open');info.hidden=false;dialog.close();
   }else if(a!==1||launchAt&&theatre.phase==='load'){
     // 光碟收好、遊戲也備妥，螢幕才亮起來。
     if(load===1&&!closing&&theatre.enter())loading.hidden=true;
     redraw();
   }
 }
 return {open,present,pick,theatre,pace,get load(){return load},get busy(){return dialog.open}};
}
