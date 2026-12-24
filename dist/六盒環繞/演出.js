(() => {
 const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,k)=>a+(b-a)*k;
 const smooth=x=>(x=clamp(x),x*x*(3-2*x)),ease=(a,b,t)=>smooth((t-a)/(b-a));
 const {PI,sin}=Math, rad=x=>x*PI/180;
 const low=matchMedia('(prefers-reduced-motion:reduce)');
 const opts=new URLSearchParams(location.search);
 function setup(ctx){
  const {T,scene,camera,parts,renderer}=ctx,V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion();
  const desk=createDesk(ctx,ease,low);
  const screen=parts('Screen'),grid=LessonBlocks.grid;
  // 鍵帽刻字貼著鍵面，影子和鍵帽重疊，看不出來。不送進影子那一輪，少畫約百次。
  scene.traverse(o=>{if(o.isMesh&&/legend/i.test(o.material?.name))o.castShadow=false});
  const cases=makeCases(ctx),orbit=makeOrbit(T,cases,low);
  const butterfly=parts('ButterflyPerformance');
  const wings=['WingL','WingR'].map(k=>parts(k)?.geometry);
  const render=renderer.render;
  renderer.render=function(obj,...args){
    const wing=obj.material?.uniforms?.uWing;
    if(wing&&t>=9)wing.value.z=0;
    return render.call(this,obj,...args);
  };
  cases.forEach(g=>{g.scale.setScalar(.1);g.visible=false});
  const contact=glassPass(ctx,cases);
  const charge=createCharge(ctx,ease);
  const daylight=createDaylight(ctx,cases,low),studio=createStage(ctx);
  const picker=createPicker(ctx,low,ease,cases),near=nearPass(ctx,cases,ease),edge=createCaseEdge(ctx,cases,low);
  // 草丘前景只遮頁首。離開地景後，窄版的前排盒與下垂線材可能落到舊地平線下。
  const terrain=scene.children.find(o=>o.renderOrder===-100&&o.material?.colorWrite===false);
  const direct=scene.children.find(o=>o.isDirectionalLight);
  const plates=mergeKeys(ctx),light=!!window.Quality?.light;
  let shade=false;
  const unseen=()=>light&&ctx.vanish>=.999;
  if(light){
    // 看不見的草丘只用來擋住沉到地平線下的線材。手機每三格取一點，形狀夠用。
    const grid=window.MeadowWorld,g=terrain?.geometry;
    if(g?.index&&grid&&g.attributes.position.count===grid.nx*grid.nz){
      const pick=[],span=(n,i)=>Math.min(n-1,i+3);
      for(let j=0;j<grid.nz-1;j+=3)for(let k=0;k<grid.nx-1;k+=3){
        const a=j*grid.nx+k,b=span(grid.nz,j)*grid.nx+k,c=j*grid.nx+span(grid.nx,k),d=span(grid.nz,j)*grid.nx+span(grid.nx,k);
        pick.push(a,c,b,c,d,b);
      }
      terrain.material.side=T.DoubleSide;g.setIndex(pick);
    }
    // 螢幕有沒有被畫到，草丘.js 據此決定要不要更新裡面的畫面。
    const seen=screen.onBeforeRender;
    screen.onBeforeRender=function(...a){Home.screenSeen=nowMs;return seen?.apply(this,a)};
  }
  const frame=new T.Matrix4(),origin=V(),front=Q();
  let t=0,page=0,nowMs=0,overKeys=false;
  const manual=()=>window.MeadowActor?.free.active||document.body.classList.contains('part-editing');
  // 電腦課的鍵盤鏡位。
  function deskView(narrow,aspect){
    grid.updateWorldMatrix(true,false);
    const kq=grid.getWorldQuaternion(Q()).multiply(Q().setFromAxisAngle(V(1,0,0),rad(-14)));
    const kt=grid.localToWorld(V(5,-4.2*sin(PI*ease(38.7,46.7,t)),0)).add(V(narrow?0:-6.8,narrow?7:3.55,narrow?Math.max(27,22/aspect):28).applyQuaternion(kq));
    return {kq,kt};
  }
  // 鍵盤帶路：電腦平轉一圈時，鏡頭升高往下看，鍵面一直朝上，邊轉邊靠近，停在電腦課的鍵盤鏡位。
  // lift 途中鏡頭最多抬高幾度，push 轉到這段路的幾成才開始靠近，center 途中把鍵盤往畫面中央帶多少。
  const LEAD={lift:56,push:.443,center:.75};
  const LEAN=.42; // 直幅 39～49.6% 拉近幾成，0 是不拉近
  function follow({start,land,spin}){
    // 鏡頭軌在這段另有動作，只留給背景牆。電腦從平轉起點的頁首鏡位接手。
    const view=MeadowScore.view,unit=MeadowScore.pose.scale/100,track=MeadowScore.document.tracks.find(k=>k.id==='camera');
    const now=MeadowScore.sample(track,t),home=MeadowScore.sample(track,start),d=k=>home[k]-now[k];
    const [ex,,ez]=view.eye,rise=view.groundAt(ex+d('x'),ez+d('z'))-view.groundAt(ex,ez)+d('y');
    camera.position.add(V(d('x')/unit,rise/unit,-d('z')/unit));
    camera.quaternion.setFromEuler(new T.Euler(view.pitch+rad(d('rx')),-view.heading-rad(d('ry')),-view.roll-rad(d('rz')),'YXZ'));
    const half=k=>Math.tan(rad(MeadowScore.settings.fov+k.fov)/2);
    const fov=2*Math.atan(Math.tan(rad(view.fov)/2)*half(home)/half(now))/rad(1);
    const keys=ctx.rigs.get('KeyboardPivot'),axis=keys.box.getCenter(V()).applyMatrix4(keys.node.matrixWorld);
    const from=axis.clone().sub(camera.position).applyQuaternion(camera.quaternion.clone().invert());
    // 只迎向轉完一圈的鍵盤。若瞄準正在自轉的鍵盤，越過半圈會突然反向取短弧。
    const aspect=innerWidth/innerHeight,{kq,kt}=deskView(aspect<=1.12,aspect);
    const undo=Q().setFromAxisAngle(V(0,1,0),rad(spin-MeadowScore.pose.spin));
    kt.sub(axis).applyQuaternion(undo);kq.premultiply(undo);
    const to=kt.negate().applyQuaternion(kq.clone().invert());
    const w=ease(start,land,t),hump=sin(PI*w)**1.4,hold=1-LEAD.center*hump;
    camera.quaternion.slerp(kq,w).multiply(Q().setFromAxisAngle(V(1,0,0),-rad(LEAD.lift)*hump));
    // 鍵盤在畫面上的位置和遠近各走一條平順的線，避免從機背抄近路。
    const far=Math.exp(mix(Math.log(-from.z),Math.log(-to.z),ease(mix(start,land,LEAD.push),land,t)));
    const x=mix(from.x/-from.z,to.x/-to.z,w)*hold,y=mix(from.y/-from.z,to.y/-to.z,w)*hold;
    camera.position.copy(axis).sub(V(x*far,y*far,-far).applyQuaternion(camera.quaternion));
    camera.fov=mix(fov,49,w);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  function stage(now){
    picker.theatre.before();
    nowMs=now;page=flightBeat(MeadowScore.entryMode?0:MeadowScore.time);t=flightProgress(page); // 片頭、待機、開機分頁的時間尺不是捲動進度
    // 開機掃光退去和充能的光不能映進透光塑膠，電腦上這兩段用完整重畫，手機一律走省力的做法。
    const waking=Home.release>0&&Home.release*Home.config().wakeTime<.54;
    renderer.fullTransmission=!light&&(waking||t>49&&t<66);
    const E=(a,b)=>ease(a,b,t);
    desk(t,page);
    const close=t>7.6&&t<40;
    if(close!==overKeys)document.body.classList.toggle('over-keys',overKeys=close);
    if(butterfly)butterfly.visible=t<9;
    if(terrain)terrain.visible=t<9;
    // 出片到繞行之間四周壓暗，只留電腦和六盒。
    const dim=ease(FLIGHT_BEAT[0]-3,FLIGHT_BEAT[1],page)*(1-ease(84.5,87.5,page));
    if(t>4){
      const focus=E(4.8,9);
      direct.intensity*=(1-.27*focus)*(1-.2*dim);scene.environmentIntensity*=(1-.46*focus)*(1-.34*dim);
      document.documentElement.style.setProperty('--wall',(1-.69*focus)*(1-.55*dim)+'');
    }else document.documentElement.style.removeProperty('--wall');
    charge.before(t,unseen());
  }
  const before=scene.onBeforeRender;
  scene.onBeforeRender=function(r,s,cam,...args){
   before.call(this,r,s,cam,...args);
   if(cam!==camera)return;
   plates?.sync();
   // 手機的影子每兩格更新一次。遊戲用同一個繪製器，畫完在 after 還原。
   // 頁首的螢幕轉頭、選片前的電腦轉動，影子慢一格就會整片一明一暗，這兩段每格更新。
   if(light){shade=!shade;renderer.shadowMap.autoUpdate=shade||t<=4||page>80&&page<88;renderer.reuseOpaque=shade}
   studio.light(LightInk.value?1:ease(STUDIO.enter[0],STUDIO.enter[1],t));
   const E=(a,b)=>ease(a,b,t);
   if(t>=9)for(const o of scene.children)if(o.isInstancedMesh&&wings.includes(o.geometry)&&o.material.uniforms?.energy)o.visible=false;
   // 外殼顯形時直接接回頁首正播放的草丘。能量抵達後才沿原畫面提亮。
   if(screen.material.userData.crt&&t>37)screen.material.emissiveIntensity=.82+.14*E(61,65)*(1-E(78,82));
   frame.copy(screen.matrixWorld).multiply(new T.Matrix4().makeTranslation(0,17.2,12.74));
   const turn=MeadowScore.turn;
   if(t>turn.start&&t<turn.land&&!manual())follow(turn);
   if(t<=4){cases.forEach(g=>g.visible=false);cases.batch?.show(false,!!Home.warm&&!Home.warmWire);contact(frame,null,0,0,0);picker.hide();daylight.update({page,phase:0});edge.update({phase:0,choose:0});return}
   charge.after(t,frame,unseen());
   const aspect=innerWidth/innerHeight,narrow=aspect<=1.12;
   function shot(q,v,f,k){
     if(manual())return;
     camera.position.lerp(v,k);camera.quaternion.slerp(q,k);camera.fov=mix(camera.fov,f,k);
   }
   const {kq,kt}=deskView(narrow,aspect);
   if(t>=turn.land)shot(kq,kt,49,1);
   // 原落塊相機與鍵盤共用局部座標。離開鍵盤後逐步取得全景，把能量目的地留在視線上。
   const pull=E(38.7,46.4),hero=E(45.5,51.4)*(1-E(53.55,57.15));
   const angle=(pitch,yaw)=>Q().setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'));
   const returnView=Math.sin(PI*E(52.8,60.4));
   const wide=angle(-.51+.29*E(46,60)-.18*returnView,-.11+.29*E(46,59)-.17*returnView);
   // 直幅畫面窄，光匯進出線口、沿線流走的那一下靠過去看，再退開。
   const lean=narrow?LEAN*E(39,43)*(1-E(46.6,49.6)):0;
   const dist=(108-7*returnView)/Math.min(1,aspect/1.31)*(1-lean);
   const track=V(-7+12*E(43,48),11+7*E(45,59),16-12*E(43,51)).lerp(V(-9,7,14),Math.min(1,1.6*lean));
   const gain=low.matches||charge.head.intensity===0?0:.16*E(37.4,41)*(1-E(45.3,46.1))+.13*E(45.9,46.7)*(1-E(49.7,50.65))+.105*E(54.35,55.3)*(1-E(57.5,58.51));
   track.lerp(charge.head.position,gain);
   shot(wide,track.add(V(0,0,dist).applyQuaternion(wide)),46,pull);
   // 主機和右欄同時可讀；直式則把主機安排在段落下方。
   const detail=angle(-.18,.335),range=narrow?Math.max(117,72/aspect):Math.max(82,94/aspect);
   const height=2*range*Math.tan(rad(21)),offset=narrow?-.027*aspect:Math.min(.17*aspect,.40);
   const aim=V(32,19,-7).add(V(offset*height,(narrow?.122:0)*height,range).applyQuaternion(detail));
   shot(detail,aim,42,hero);
   front.setFromRotationMatrix(frame);origin.setFromMatrixPosition(frame);
   // 接近主機以後，充能、出片、繞行到選片是同一段運鏡。
   const seat=SelectionFrame.seat(T,aspect),watch=MeadowScore.composing&&SelectionFrame.inspect;
   if(watch||page>53){
     const next=watch?SelectionFrame.look(T,aspect,watch):orbit.shot(page,{position:aim,quaternion:detail,fov:42},aspect,seat);
     shot(next.quaternion,next.position,next.fov,1);
   }
   camera.updateProjectionMatrix();
   camera.updateMatrixWorld(true);
   const inside=E(61,65)*(1-E(78,82));
   const phase=picker.update(t,narrow,nowMs);
   const {active,bright,bounds}=orbit.pose(page,phase,nowMs,seat,aspect);
   cases.batch?.show(cases.some(g=>g.visible));
   window.orbitView=MeadowScore.editing?{T,camera,rigs:ctx.rigs,seat,aspect}:null;
   contact(frame,active,inside*.74,bright,t-60,camera);
   picker.present();
   // 對焦在主片。開盒與工作室的旁觀角度不虛化。
   const main=V(...OrbitPath.now.ring.at(0)).sub(seat.position).applyQuaternion(seat.quaternion.clone().invert());
   near.split(-main.z,watch||picker.busy?0:ease(84.6,FLIGHT_BEAT[2],page),SelectionFrame.read(aspect));
   if(opts.has('close')&&t>65){
     camera.position.copy(origin).add(V(opts.has('side')?19:0,1,30).applyQuaternion(front));
     camera.quaternion.copy(front);camera.rotateY(opts.has('side')?.565:0);camera.updateMatrixWorld(true);
   }
   // 結尾把鏡頭帶進螢幕。窗光要等鏡頭定下來再算。
   window.Ending?.approach(bounds,camera);
   // 放入光碟後，同一顆鏡頭穿進螢幕開始玩。
   picker.theatre.approach(cases,camera);
   window.inspectRing?.(bounds,camera);
   const choose=ease(84.6,88.5,page)*(1-(window.Ending?.leave||0));
   daylight.update({page,frame,phase,now:nowMs,desk:E(39.8,46),glow:.35*E(44,48)+.65*E(61,65),choose,look:studio.look()});
   edge.update({phase,now:nowMs,choose:picker.busy||watch?0:ease(86.6,FLIGHT_BEAT[2],page)*choose});
  };
  return {before:stage,after(...a){renderer.shadowMap.autoUpdate=true;renderer.reuseOpaque=false;studio.restore();near.after?.(...a);picker.theatre.after()}};
 }
 document.fonts.load('100px Ins');
 document.fonts.load('420 18px CircleTC');
 if(window.MeadowActor?.extend)MeadowActor.extend(setup);else(window.MeadowActorExtensions||=[]).push(setup);
})();
