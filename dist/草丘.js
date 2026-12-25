(() => {
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('meadow');
const showHills=Home.showHills;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const key = 'game-paradise.meadow.v1';
const {groups,defaults}=window.MeadowControls;
const settings = {...defaults};
let stored = {};
stored=Home.settings('meadow',key);
Home.meadow=settings;
if(stored.waveDirection==='away')settings.waveDirection='away';
const breeze=window.createMeadowBreeze($('wind-sound'),settings);
addEventListener('homeaudio',()=>{
  try{if(showHills)breeze.prime();Home.complete('wind');}catch{Home.complete('wind',true);}
},{once:true});
// 工作室把自由視角換算成鏡頭關鍵幀時，需要收鏡的基準值。
if(window.MeadowScore)window.MeadowScore.settings=settings;
const hex = /^#[0-9a-f]{6}$/i;
for (const [,rows] of groups) for (const [id,,initial,min,max] of rows) {
  const old = stored[id];
  if (typeof initial === 'string' ? typeof old === 'string' && hex.test(old) :
      Number.isFinite(old) && old >= min && old <= max) settings[id] = old;
}
document.documentElement.style.setProperty('--blue',settings.terminalColor);
// 後台的草丘調校接在這裡。tuning 是調校面板打開時，畫面改露出草丘。
let tuning=false;
const hooks={};

let render,frame=0,last=0,position=0,age=0,drift=0;
let explicitReplay=false,paused=false;
const clamp=value=>Math.max(0,Math.min(1,value));
let tour=null,entryClouds=false;
let pointer=null,lookX=0,lookY=0;
function releasePointer(){pointer=null;if(Home.canWake)schedule();}
document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='touch' && !event.target.closest('button:not(#wake-pc),aside,.glass-dock')){
    pointer={x:event.clientX,y:event.clientY};
    if(Home.canWake)schedule();
  }else releasePointer();
},{passive:true});
document.documentElement.addEventListener('pointerleave',releasePointer);
document.addEventListener('pointercancel',releasePointer);
window.addEventListener('blur',releasePointer);
function lookAxis(pixel,extent){
  const n=Math.min(1,Math.max(-1,2*pixel/extent-1));
  return n*(.35+.65*Math.abs(n));
}

function unlock(){document.body.classList.remove('waiting-for-portal');}
// The opening shares this renderer. Seek only within the cloud-outline phase.
window.meadowOpening={
  hold(fraction,build=0){
    entryClouds=true;
    const times=window.MeadowWorld.openingTimes(settings);
    document.body.classList.add('waiting-for-portal');
    if(!tour){age=0;last=0;}
    tour={elapsed:0,entered:false,build};paused=true;
    position=(.30+(times.firstRain-.30)*clamp(fraction))/times.total;
    breeze.cue(false);schedule();
  },
  unlock,
  fly(progress,done,preview=false){
    if(!preview)unlock();
    tour={elapsed:0,entered:true,short:!preview,preview,build:tour?.build??1,ageAtStart:age,running:!preview,progress,done,start:position};
    paused=true;last=0;schedule();
  },
  preview(t,running=false){
    if(!tour?.preview)return;
    tour.elapsed=t;tour.running=running;last=0;schedule();
  },
  continueFlight(){
    if(!tour?.preview)return;
    unlock();tour.preview=false;tour.running=true;last=0;schedule();
  },
  release(){
    tour=null;document.body.classList.remove('waiting-for-portal');
    finish();last=0;
    schedule();
  }
};
const dock=document.querySelector('.glass-dock');
function schedule() {
  if(render && !frame && !document.hidden)frame=requestAnimationFrame(tick);
}
function finish(){position=1;explicitReplay=false;paused=false;hooks.ready?.();}
let awaitingGPU=false,lastWindow=-Infinity;
function tick(now){
  frame=0;
  if(document.body.classList.contains('in-game')){last=0;return;}
  const elapsed=last?(now-last)/1000:0;
  last=now;
  const lean=window.Tilt?.step(now); // 手機傾斜，沒有陀螺儀時是空的
  const times=window.MeadowWorld.openingTimes(settings);
  const previous=position;
  if(position<1 && !paused){
    position=clamp(position+elapsed*settings.growth/.98);
    if(position===1)finish();
  }
  const short=tour?.short;
  const tourSeconds=short?Home.travel():window.flightRoute.duration;
  let flightTiming;
  if(tour?.entered){
    tour.elapsed=Math.min(tourSeconds,tour.elapsed+(tour.running?(short?Math.min(elapsed,.05):elapsed*window.flightRoute.rate):0));
    const u=tour.elapsed/tourSeconds;
    flightTiming=short?{fraction:u,passage:Home.passage(tour.elapsed)}:window.flightRoute.timing(tour.elapsed);
    position=tour.start+(1-tour.start)*flightTiming.fraction;
  }
  const time=position*times.total;
  const sinceRain=time-times.firstRain;
  const warm=Home.warm&&!awaitingGPU;

  const replayWave=!tour&&position<1;
  const cloudIn=warm||short||replayWave||entryClouds?1:clamp((time-.30)/times.rise);
  const rainIn=warm||short||replayWave?1:clamp(sinceRain/times.rain);
  const lawnIn=warm||short?1:replayWave?position:clamp(sinceRain/times.grassEnd);
  const fade=clamp((sinceRain-times.rain)/times.cloudFade);
  const cloudBody=warm||short||replayWave?1:fade*fade*(3-2*fade);

  const moving=(!motion.matches || explicitReplay) && !paused;
  const ambient=moving||(!motion.matches&&tour&&(!tour.entered||tour.running));
  const dt=ambient?Math.min(.15,elapsed):0;
  const world=window.MeadowWorld, cloudSpeed=world.cloudSpeed(settings.wind);
  if(position<1 || previous<1 || age===0)drift=time*cloudSpeed;
  if(tour?.entered)age=tour.ageAtStart+tour.elapsed;
  else if(tour)age+=dt;
  if(previous===1 && moving){
    age+=dt;drift=(drift+dt*cloudSpeed)%(world.period*world.cloudScale);
  }
  const flightFraction=flightTiming?.fraction||0;
  const networkBuild=short||warm?0:tour?tour.build+(1-tour.build)*clamp(flightFraction/.13):0;
  // 拉遠尾段先接上游標。停穩後沿用已跟上的視角，不從正中再追一次。
  const landing=short&&Home.transition==='signal';
  const pull=landing?Home.pullProgress(tour.elapsed):0;
  if((!landing&&(tour||position<1)) || motion.matches || !settings.lookStrength){
    lookX=lookY=0;
  }else{
    const tracking=pointer && !tuning && document.hasFocus();
    const follow=1-Math.exp(-Math.min(.15,elapsed)/.23);
    const u=landing?clamp((pull-.54)/.36):1;
    const strength=settings.lookStrength*u*u*(3-2*u);
    // 直幅頁首由下面的繞行負責，其他手機與平板才用這裡的平移。
    const drift=lean&&!Home.cover().rest;
    const x=drift?lean.x*strength:tracking?lookAxis(pointer.x,innerWidth)*strength:0;
    const y=drift?lean.y*strength:tracking?-lookAxis(pointer.y,innerHeight)*strength:0;
    lookX+=(x-lookX)*follow;lookY+=(y-lookY)*follow;
    if(Math.abs(x-lookX)<.0001)lookX=x;
    if(Math.abs(y-lookY)<.0001)lookY=y;
  }
  const score=window.MeadowScore;
  const settled=Home.progress===1&&(!tour&&position===1&&($('spirit-stage').hidden||score.editing));
  // 字洞本身負責遮擋，轉場下方先畫好待機畫面。僅在轉場完成後開放按鍵。
  const staging=(Home.transition==='signal'||Home.transition==='dot')&&Home.progress===1&&tour&&!tour.entered;
  const portal=short||staging||(score.editing&&score.segment==='portal');
  const reveal=portal?1:tour?.entered?clamp((flightFraction-.86)/.14):!tour&&$('spirit-stage').hidden?clamp((position-.82)/.18):0;
  const shot=score.frame(settled,reveal,now,short?tour.elapsed:staging?0:null);
  // 片頭仍全遮蔽時先畫過標註和玻璃。拉遠時控制列跟著顯出，互動等原本的解鎖時機。
  const primeControls=warm&&!Home.warmWire&&tour&&!tour.entered&&!$('spirit-stage').hidden&&!motion.matches&&Home.transition==='signal';
  if(primeControls||landing){
    hooks.ready?.();dock.hidden=false;
    dock.style.setProperty('--arrival',primeControls?1:Home.arrival);
  }else if(dock.style.getPropertyValue('--arrival'))dock.style.removeProperty('--arrival');
  const cfg=Home.config(),release=Home.release;
  const dawn=clamp((release*100-cfg.dawn)/cfg.wave);
  const legacy=tour&&(!short&&tour.entered);
  // 保留隱形坡面供鏡頭、零件和電線定位。?xp 或草丘調校可查看舊地景。
  const hills=showHills||legacy||replayWave||tuning;
  const archive=legacy||replayWave||tuning?0:!hills||!settled?1:Math.max(1-dawn,score.entryMode?0:clamp((score.time-21)/22));
  breeze.show(hills&&cloudIn>0);
  breeze.cue(!score.editing&&!tuning&&archive<.98);
  const arriving=(settled||short)&&release<1&&!tuning;
  const cover=Home.cover(lean);let framing=legacy?0:1-clamp((score.entryMode?0:score.time)/(score.document.coverEnd??30));
  // 手機頁首的鏡位離開了原點。高度以電腦腳下的地面為準，再換回目前位置的地面。
  let {x:coverX=0,y:coverY=0,z:coverZ=0,base:foot}=cover;
  if(foot)framing*=framing*(3-2*framing); // 路程比電腦版長，起步與接手都放慢
  coverX*=framing;coverY*=framing;coverZ*=framing;
  if(foot&&framing&&render.view){const at=render.groundAt,cx=settings.cameraX+shot.x+coverX,cz=settings.cameraZ+shot.z+coverZ;coverY+=(at(...foot)-at(cx,cz))*framing;}
  const viewSettings=settled||warm||portal?{...settings,cameraX:settings.cameraX+shot.x+coverX,cameraZ:settings.cameraZ+shot.z+coverZ,
    cameraHeight:settings.cameraHeight+shot.y+coverY,pan:settings.pan+shot.ry+cover.pan*framing,tilt:settings.tilt+shot.rx+cover.tilt*framing,
    fov:Math.max(8,Math.min(135,settings.fov+shot.fov))}:settings;
  if(score.editing)lookX=lookY=0;
  // 不改共用鏡位。從玻璃背後看出去的鏡頭隨視角平移，近草、山脊與雲各有自己的距離。
  // 首次草地繪製與完整機身分到不同幀，避免兩者同時等待顯卡。
  const primeCRT=warm&&!Home.warmWire&&!hills&&lastWindow===-Infinity;
  const showingCRT=release>0&&(score.entryMode||score.time<100);
  if(!hills && (showingCRT||primeCRT) && window.MeadowActor){
    const eye=window.MeadowActor.windowView;
    // 手機播預先畫好的草丘，每秒 8 格，看不到螢幕時不更新。捲到結尾前交還即時的草丘，淡接過去。
    const film=Quality.light&&window.Quality.film,near=film?clamp((score.time-97)/1.5):1;
    const unseen=Quality.light&&lastWindow>0&&now-(Home.screenSeen||now)>400;
    if(unseen);
    else if(now-lastWindow>=(Quality.light?120:40) || motion.matches || score.entryMode){
      const width=4*Math.max(1,Math.floor(Math.min(Home.windowCanvas.width/4,canvas.width/4,canvas.height/3)));
      const crt={context:Home.windowCanvas.getContext('2d'),width,height:width*3/4};
      const x=eye.x,z=eye.y;
      if(near<1){
        const i=Math.floor(now/125)%64,g=crt.context;
        g.drawImage(film,i%8*400+16+15*x,(i>>3)*300+12-11*z,368,276,0,0,384,288);
        g.globalAlpha=near;
      }
      if(near>0)render({...settings,cameraX:settings.cameraX+3.3*x,cameraZ:settings.cameraZ+z*2,
        cameraHeight:settings.cameraHeight+.5+.58*z,pan:settings.pan-9-4*x,tilt:settings.tilt-9-z*2},
        {crt,archive:0,opening:false,cloudIn:1,cloudBody:1,rainIn:1,lawnIn:1,grassFeather:.15,
        flightFraction:0,entryClouds:0,codeTime:time+age,age,drift:drift+settings.cloudOffset,shortWave:true},
        Math.min(.12,(now-lastWindow)/1000));
      crt.context.globalAlpha=1;Home.windowRevision=now;lastWindow=now;
    }
  }
  render(viewSettings,{prewarm:warm&&showHills,opening:arriving,nightWave:hills?0:dawn,legacy,archive:archive*archive*(3-2*archive),workCamera:window.MeadowActor?.workView(score.view,score.pose),fitPortrait:warm||short?1:reveal,coverFit:cover.fit,coverWeight:framing,cameraRoll:settled||portal?shot.rz*Math.PI/180:0,lookX,lookY,flightFraction,networkBuild,entryClouds:Number(entryClouds),cloudIn,cloudBody,rainIn,lawnIn:arriving?dawn:lawnIn,grassFeather:arriving ? .15:.58/(settings.growth*times.grassEnd),
    codeTime:time+age,age,drift:drift+settings.cloudOffset*cloudBody,rainShutter:tour?.entered&&!short ? .032*(1-tour.start)*times.total/times.rain*flightTiming.speed*window.flightRoute.rate/window.flightRoute.times.at(-1):0,tourTime:portal||warm?-1:tour?tour.elapsed:-1,shortWave:!!short||!tour},dt);
  // 光照獨立於鏡頭視差，停止移動鏡頭時仍能以游標掠過材質。
  if(render.view?.light){
    const track=pointer&&!score.editing&&!motion.matches&&document.hasFocus();
    render.view.light.x=lean?lean.x*Tilt.set.light:track?2*pointer.x/innerWidth-1:0;
    render.view.light.y=lean?lean.y*Tilt.set.light:track?1-2*pointer.y/innerHeight:0;
  }
  Home.complete('sky');
  score.draw(render.view,now,reveal);
  if(primeCRT){schedule();return;}
  // 天色讀回來之前先不畫電腦，否則環境光還是空的，材質會編譯成另一種。
  const sampled=render.view?.light;
  if(warm&&window.MeadowActor&&!(sampled?.revision&&sampled.probeRevision)){schedule();return;}
  if(warm&&window.MeadowActor){
    const pose=score.sample(score.document.tracks.find(t=>t.id==='computer'),0);
    const wire=Home.warmWire;
    try{
      // 實體預熱也跑一次亮場，避免按電源後才編譯草地陰影、線材與高光。
      const show=wire=>window.MeadowActor.draw({...render.view,archive:wire||!showHills?1:0},pose,now,{intro:wire ? .4:1,release:0,warmGlass:!showHills&&wire});
      const filter=wire&&Home.rehearse(()=>show(false));
      show(wire);
      if(primeControls)Home.primeUI();
      awaitingGPU=true;
      if(wire)Home.complete('wire');
      // 大批材質送去編譯前，先讓前面排隊的畫面走完。混在一起，連片頭也要跟著等。
      const ready=window.MeadowActor.presented().then(()=>wire&&Promise.all([window.MeadowActor.compile(),filter,window.CaseInside?.inside.prime()]));
      ready.then(()=>{
        awaitingGPU=false;
        Home.complete(wire?'compile':'frame');
      }).catch(e=>{console.error(e);dispatchEvent(new Event('actorerror'));});
    }catch(error){console.error(error);dispatchEvent(new Event('actorerror'));}
    schedule();
  }
  const phase=short||replayWave?'growth':position===1?'ready':cloudBody>0?'clearing':rainIn>.16?'growth':rainIn>0?'rain':cloudIn>0?'outline':'blue';
  canvas.dataset.phase=phase;
  hooks.phase?.(phase,position,paused);
  if(tour?.entered){
    tour.progress(flightTiming.passage,tour.elapsed);
    if(tour.preview){if(tour.elapsed>=tourSeconds)tour.running=false;if(tour.running)schedule();}
    else if(tour.elapsed>=tourSeconds){const done=tour.done;finish();done();}else schedule();
  }
  if(ambient || score.moving || (position<1 && !paused))schedule();
}
motion.addEventListener('change',()=>{if(motion.matches)finish();last=0;schedule();});
window.addEventListener('resize',schedule);
window.addEventListener('scorechange',schedule);
$('wake-pc').addEventListener('focus',schedule);
$('wake-pc').addEventListener('blur',schedule);
window.MeadowStage={settings,groups,defaults,hooks,schedule,finish,
  get tuning(){return tuning;},set tuning(on){tuning=on;schedule();},
  get ready(){return !!render;},
  seek(at){entryClouds=false;position=at;paused=position<1;age=0;drift=0;last=0;schedule();},
  resume(){paused=false;explicitReplay=true;last=0;schedule();},
  replay(){
    entryClouds=false;window.MeadowActor?.rest();
    paused=false;position=0;age=0;drift=0;last=0;explicitReplay=true;schedule();
  }
};
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){releasePointer();lookX=lookY=0;cancelAnimationFrame(frame);frame=0;} else {last=0;schedule();}
});
async function start(){
  try{
    render=await window.createLandscape(canvas,true);
    canvas.hidden=false;$('notice').hidden=true;hooks.start?.(true);
    if(motion.matches)finish();
    last=0;schedule();
  }catch(error){
    console.warn('草丘即時繪製無法啟動',error);
    Home.complete('clouds',true);Home.complete('sky',true);dispatchEvent(new Event('actorerror'));
    $('spirit-stage').hidden=true;dock.hidden=false;dock.inert=false;document.body.classList.remove('waiting-for-portal');
    render=null;hooks.start?.(false);
    breeze.cue(false);breeze.show(false);
    canvas.hidden=true;

    $('notice').hidden=false;
  }
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0;render=null;});
canvas.addEventListener('webglcontextrestored',start);
requestAnimationFrame(()=>requestAnimationFrame(start));
})();
