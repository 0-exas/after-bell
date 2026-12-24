// 首頁共用預覽、實際準備工作與進場節拍。所有特效只跟著主時間軸繪製。
(()=>{
'use strict';
const $=id=>document.getElementById(id), reduced=matchMedia('(prefers-reduced-motion: reduce)');
// 只有後台（?studio）會讀本機草稿，觀眾頁一律照專案檔播放。
const query=new URLSearchParams(location.search),shared=!query.has('studio')||query.has('project');
const portal=new URLSearchParams(location.search).get('portal');
const transition=['crt','tiles','flip','dot'].includes(portal)?portal:'signal';
const showHills=new URLSearchParams(location.search).has('xp');
const scanPreview=new URLSearchParams(location.search).has('scan');
// 這個分頁已經載入過一次，重新整理就不再播片頭和開機：停在 s.，準備好直接穿進已開機的頁首。
// 記在 sessionStorage，關掉分頁就忘記，下次開新分頁照常從頭播。後台與檢測網址一律從頭播。
const SEEN='after-bell-seen';
let back=false,greetedAt=0,ushering=false;
try{back=!/[?&](studio|goto|perf|marks|portal|scan|xp|check)\b/.test(location.search)&&sessionStorage.getItem(SEEN)==='1';}catch{}
document.documentElement.classList.toggle('returning',back);
addEventListener('homeprepared',()=>{try{sessionStorage.setItem(SEEN,'1');}catch{}},{once:true});
const windowCanvas=document.createElement('canvas');
windowCanvas.width=384;windowCanvas.height=288;
const appearance=window.MeadowStoryboard.appearance||{};
function settings(name,key){
  let local;
  try{if(!shared)local=JSON.parse(localStorage.getItem(key));}catch{}
  return {...appearance[name],...local};
}
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
const tasks=new Map(Object.entries({
  clouds:[5,'CLOUD VOLUME'],sky:[showHills?5:7,showHills?'LANDSCAPE':'NIGHT SKY'],...(showHills?{wind:[2,'WIND AUDIO']}:{}),type:[9,'TYPE / AFTER BELL'],source:[16,'PRESARIO'],unpack:[18,'MESH / INFLATE'],
  model:[18,'SCENE / ASSEMBLE'],effects:[9,'LIGHT / FLOW'],wire:[5,'WIRE PASS'],compile:[7,'SHADERS'],frame:[6,'FIRST FRAME']
}));
const log=$('load-log'),meter=$('load-pct'),digits=[];
for(let i=0;i<3;i++){
  const reel=document.createElement('span');reel.textContent='0\n1\n2\n3\n4\n5\n6\n7\n8\n9';
  meter.append(reel);digits.push(reel);
}
meter.append('%');
let percent=0,failed=false;
function complete(key,error=false){
  if(!tasks.has(key))return;
  if(key==='model'&&!error&&extensions.length){assemble();return;}
  const [weight,name]=tasks.get(key);
  tasks.delete(key);percent+=weight;performance.mark('home:'+key);
  const row=document.createElement('div');
  row.textContent='> '+name+(error?'  /  ERROR':'  /  OK');log.append(row);
  if(log.children.length>3)log.firstChild.remove();
  $('load-track').firstChild.style.transform='scaleX('+percent/100+')';
  const value=String(percent).padStart(3,'0');
  digits.forEach((el,i)=>el.style.transform='translateY(-'+value[i]+'em)');
  meter.setAttribute('aria-label',percent+'%');
  if(percent===100){
    document.body.classList.remove('preparing');
    $('load-panel').classList.add('done');
    dispatchEvent(new Event('homeprepared'));
  }
  dispatchEvent(new Event('scorechange'));
}
function fail(){
  if(failed)return;
  failed=true;stage.dataset.fallback='true';
  for(const k of ['source','unpack','model','wire','compile','frame'])complete(k,true);
}
const stage=$('score-stage'),wake=$('wake-pc'),mast=$('mast'),homeTop=$('home-top');
const flow=$('light-flow');
const flash={x:.5,y:.5,gain:0,size:0,radius:0,wave:0,click:-1,sweep:0};
let fibers;
const rays=$('blue-rays'),glyphs=$('neon-field');
let wallLean=[0,0],paintRays,paintGlyphs,lastScroll,lastSweep,lastField=-Infinity;
// 起點鎖在首頁構圖，拖曳時間尺也從相同的參考鏡位計算，不累積滑鼠或滾輪位移。
function wallCamera(view,scroll){
  if(!view||reduced.matches)return null;
  const score=MeadowScore,base=score.settings,first=score.sample(score.document.tracks.find(t=>t.id==='camera'),0);
  const manual=window.MeadowActor?.free.active||document.body.classList.contains('part-editing');
  if(!scroll&&!manual)return null;
  let frame=cover();const rad=Math.PI/180;
  if(frame.rest){
    // 手機頁首的鏡位只用到標題退場。牆的起點跟著換回原本的，後面每一段的牆都不受影響。
    const k=1-clamp(scroll/(score.document.coverEnd??30)),u=k*k*(3-2*k),a=frame.rest,b=frame;
    frame={base:b.base};for(const n of ['fit','tilt','pan','x','y','z'])frame[n]=(a[n]||0)+((b[n]||0)-(a[n]||0))*u;
  }
  const x=base.cameraX+first.x+(frame.x||0),z=base.cameraZ+first.z+(frame.z||0);
  const y=base.cameraHeight+first.y+(frame.y||0)+view.groundAt(...frame.base||[x,z]);
  const yaw=(base.pan+first.ry+frame.pan)*rad,tilt=(base.tilt+first.rx+frame.tilt)*rad;
  const dx=view.eye[0]-x,dy=view.eye[1]-y,dz=view.eye[2]-z;
  const forward=dx*Math.sin(yaw)+dz*Math.cos(yaw);
  const fov=Math.max(8,Math.min(135,base.fov+first.fov));
  // 預設牆距 26 公尺。用視窗高度當捲動單位，牆上移頁面距離的 1/6。
  const follow=manual?1:ease(scroll/5);
  return {
    x:(dx*Math.cos(yaw)-dz*Math.sin(yaw))*follow/26,
    y:(dy*Math.cos(tilt)-forward*Math.sin(tilt))*follow/26-scroll*score.document.length/600,
    z:(forward*Math.cos(tilt)+dy*Math.sin(tilt))*follow/26,
    turn:(view.heading-yaw)*follow/rad,tilt:(view.pitch-tilt)*follow/rad,roll:(view.roll/rad-first.rz)*follow,
    zoom:Math.tan(fov*rad/2)*frame.fit/Math.tan(view.fov*rad/2)
  };
}
function backdrop(now,scroll,visible,view){
  // 標題與光束退場的終點；分鏡未指定時沿用 30%。
  const coverEnd=MeadowScore.document.coverEnd??30;
  const fade=visible*(1-ease(scroll/coverEnd));
  const beam=fade*Math.min(1,config().mist);
  // 整面牆在玻璃露出前就位。開機只改變波經過處的亮度，不再重播字符生成。
  rays.style.opacity=beam;
  // 154：捲進電腦課前一個視窗高起，背景牆壓暗並放慢閃爍，讀字時不搶眼。
  const page=100/(MeadowScore.document.length||20);
  // 162：電腦課暫收時沒有這個標註，背景牆不壓暗。
  const lesson=MeadowScore.document.marks?.find(m=>m.label==='電腦課')?.t;
  const calm=lesson==null?0:ease((scroll-(lesson-page))/page);
  glyphs.style.opacity=visible*(1-.5*calm);
  // 154：背景牆直幅也蓋滿全畫面，不再需要捲離時把下方的牆往上拉開。
  if(beam>0)paintRays?.(now,1);
  // 手機平常把一次重畫拆成三格。開機、點醒的波前仍整張即時畫。
  if(Quality.light&&!Quality.whole&&visible>0&&lastField>0&&!reduced.matches&&!MeadowScore.entryMode&&!MeadowScore.editing&&flash.sweep===lastSweep&&flash.click<0&&!flash.wave){
    // 手機傾斜時牆也要每格跟上，拿穩了就照舊休息。
    const lean=window.Tilt?.now,swing=lean&&Math.hypot(lean.x-wallLean[0],lean.y-wallLean[1])>.004;
    if(swing)wallLean=[lean.x,lean.y];
    const still=scroll===lastScroll&&!swing;
    paintGlyphs?.(now,1,wallCamera(view,scroll),flash,calm,still?Quality.wallRest:Quality.wallGap,still);
    lastScroll=scroll;
    lastField=now;
    return;
  }
  // 停駐時與草丘分幀繪製，運鏡時優先更新透視。
  if(visible>0 && (reduced.matches || MeadowScore.entryMode || flash.sweep!==lastSweep || flash.click>=0 ||
    (scroll!==lastScroll && (MeadowScore.editing||now-lastField>=(Quality.wallGap-2))) || now-lastField>=Quality.wallRest && (Home.windowRevision!==now || now-lastField>68))){
    paintGlyphs?.(now,1,wallCamera(view,scroll),flash,calm);
    lastSweep=flash.sweep;
    lastScroll=scroll;
    lastField=now;
  }
}

const nextFrame=()=>new Promise(requestAnimationFrame);
const paint=()=>nextFrame().then(nextFrame);
// 著色程式先交給顯示卡在背景編譯，好了才往下走。沒好就問結果，整頁會停住等它。
async function linked(gl,programs){
  const parallel=gl.getExtension('KHR_parallel_shader_compile');
  if(parallel)for(const p of programs)
    while(!gl.isContextLost()&&!gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR))await nextFrame();
}
// 電腦載入時先收下各段演出，再一格裝一段，不擠在同一格。全部裝好才算模型就緒。
// 結尾.js 排在這份前面，已經先放進來的要一起收下。
const extensions=[...window.MeadowActorExtensions||[]];
window.MeadowActorExtensions={push:setup=>extensions.push(setup),[Symbol.iterator]:()=>[][Symbol.iterator]()};
// 星芒濾鏡第一次用到時要編譯 0.6 秒。先空跑一次有星芒的畫面，不畫機身，只把濾鏡送去背景編譯。
let rehearsing=false,filter=null;
function rehearse(run){
  rehearsing=true;
  try{run();}finally{rehearsing=false;}
  return filter;
}
extensions.push(({renderer,scene})=>{
  const draw=renderer.render;
  renderer.render=function(object,camera,...rest){
    if(rehearsing&&object===scene)return;
    if(rehearsing&&object.material?.uniforms?.uStreakScale){filter??=renderer.compileAsync(object,camera);return;}
    return draw.call(this,object,camera,...rest);
  };
});
async function assemble(){
  for(const setup of extensions){
    await nextFrame();
    if(failed)return;
    try{window.MeadowActor.extend(setup);}catch(error){console.error(error);dispatchEvent(new Event('actorerror'));return;}
  }
  extensions.length=0;
  await nextFrame();
  complete('model');
}
// 趁精靈畫布完全遮住首頁，先讓瀏覽器畫一次頁眉、按鈕的陰影與玻璃。
function primeUI(){
  const controls=[mast,homeTop,$('score-next'),$('music-sound')];
  for(const el of controls){
    el.inert=true;
    el.hidden=false;
    el.style.opacity=1;
  }
  requestAnimationFrame(()=>{
    for(const el of controls){
      el.hidden=true;
      el.inert=false;
      el.style.opacity='';
    }
  });
}
async function prepare(){
  await paint();
  const script=document.createElement('script');
  // 手機載入減過面的模型，外形相同，檔案不到一半。
  script.src='設計素材/Presario 電腦角色/'+(Quality.light?'角色播放器-手機.js':'角色播放器.js');
  script.onerror=()=>dispatchEvent(new Event('actorerror'));
  script.onload=()=>{if(tasks.has('source'))script.onerror();};
  document.body.append(script);
  dispatchEvent(new Event('homeaudio'));
  paintGlyphs=window.NeonGlyphs(glyphs);
  const beams=window.LightRays(rays).then(draw=>paintRays=draw);
  // 藏在片頭下先完成首次編譯、字圖與光暈緩衝，與模型載入並行。
  if(paintGlyphs)await paintGlyphs.prepare();
  await beams;
  try{
    if(!reduced.matches){
      // 154：只剩一股壓扁的帶子，左右兩半各從畫面外微彎進字心（看起來像兩條線）；點狀纖維、關掉自帶景深。
      fibers=await window.GhostFibers(flow,{glowColor:'#205cf8',secondaryColor:'#2b75c5',lineColor:'#ecc25c',rotation:-10,speed:.25,dpr:1,
        fiberStyle:'dots',layers:1,threads:14,spread:.32,density:.75,particles:0,grain:0,depthOfField:0,brightness:.78,thickness:1.15,
        pathAngle:-.17,pathTurn:.55,pathSway:.12});
      fibers?.(.4);
    }
  }catch(e){console.warn('進場光效不可用',e);}
  complete('effects',!reduced.matches&&!fibers);
}
// 分段控制與觀眾播放共用同一組秒數、曲線和造型參數。
const groups={
  portal:[
    ['hold','字洞停留',1.35,0,6,.05,' 秒'],
    ['pass','穿入時間',1,.5,8,.05,' 秒'],
    ['pull','拉遠時間',1.55,.5,5,.05,' 秒'],
    ['accel','加速曲線',1.8,1,4,.05,' ×'],
    ['inkPrism','s. 字面虹光',1,0,1.6,.05,' ×'],
    ['glassStart','開始透光',34,18,65,1,'%'],
    ['glassEnd','完全透光',84,43,100,1,'%']
  ],
  standby:[
    ['idleCycle','一輪時間',6.3,3,15,.1,' 秒'],
    ['idleWidth','擴散寬度',3.18,.6,7,.01,' cm'],
    ['idleTrail','拖尾長度',10.6,1,25,.1,''],
    ['idleReach','淡出距離',25,5,60,1,' cm']
  ],
  film:[
    ['idlePrism','曲面虹光',1.33,0,3,.01,' ×'],
    ['idleCable','電線亮度',.77,0,2,.01,' ×'],
    ['idleBlue','平面冷藍',.078,0,.3,.001,''],
    ['idleLines','布線提亮',.8,0,1.6,.01,' ×']
  ],
  button:[
    ['idleLamp','鍵面亮度',1,.25,1.2,.01,' ×'],
    ['idleSpill','鍵縫透光',1.25,0,3,.05,' ×'],
    ['idleLift','彈起行程',5.5,0,9,.1,' mm']
  ],
  hint:[
    ['hintSpan','縮一圈的時間',3,.6,6,.1,' 秒'],
    ['hintPace','先快後慢',100,-100,100,5,'%'],
    ['hintWait','等待時間',5,0,30,.5,' 秒'],
    ['hintLight','整體亮度',1,.1,2,.05,' ×'],
    ['hintRim','外圈亮度',.42,0,1,.02,' ×'],
    ['hintLine','線條粗細',2,.5,6,.1,' px'],
    ['hintRough','不規則',1,0,2,.05,' ×'],
    ['hintSize','圈的大小',1,.5,1.6,.05,' ×'],
    ['hintWord','「開機」大小',2,1,4,.1,' px'],
    ['hintWordX','「開機」左右',1.5,0,8,.1,' 鍵'],
    ['hintWordY','「開機」上下',0,-6,8,.1,' 鍵']
  ],
  scan:[
    ['scan','掃描起點',26,10,55,1,'%'],
    ['span','掃描長度',46,15,55,1,'%'],
    ['solid','實體化時間',12,3,24,1,'%'],
    ['mesh','布線亮度',.72,.1,1,.01,''],
    ['code','字元大小',1,.5,2,.05,' ×'],
    ['ambient','暗場補光',.17,.04,1,.02,' ×'],
    ['mist','背景光霧',.85,0,2,.05,' ×']
  ],
  wake:[
    ['dawn','光波起點',15,0,45,1,'%'],
    ['wave','光波長度',49,20,65,1,'%']
  ],
  lens:[
    ['split','邊緣色散',.085,0,.5,.005,' ×'],
    ['defocus','鏡頭模糊',1.15,0,4,.05,' px'],
    ['prism','機殼虹光',1.15,0,4,.05,' ×'],
    ['prismRange','取樣範圍',1,.25,2,.05,' ×']
  ],
  title:[
    ['focus','光流起點',46,20,65,1,'%'],
    ['charge','蓄力長度',28,10,42,1,'%'],
    ['flare','六芒星亮度',.9,0,1.5,.05,' ×'],
    ['print','出字時間',21,6,35,1,'%']
  ]
};
const rows=Object.values(groups).flat();
const prismColors=['#ff27b9','#25ffce','#8160ff'];
function configure(doc){
  if(!doc.opening&&doc.entry.duration===2.4)doc.entry.duration=5.8;
  const cfg=doc.opening??={};
  if(cfg.ripple!=='push')cfg.ripple='click';
  for(const [key,,initial,min,max] of [...rows,['wakeTime','',4.2,1,12]]){
    if(!Number.isFinite(cfg[key]))cfg[key]=initial;
    cfg[key]=Math.max(min,Math.min(max,cfg[key]));
  }
  cfg.prismColors=prismColors.map((fallback,i)=>{
    const color=cfg.prismColors?.[i];
    return typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color)?color:fallback;
  });
  // 舊燈的 pulse、halo 留在原草稿，與新待機互不覆寫。以下只清除退役的臨時導線。
  for(const k of ['count','width','spread','curve','energy','flow','grow','unplug'])delete cfg[k];
  const title=doc.tracks.find(t=>t.id==='title');
  if(title&&title.name!=='After Bell'){
    // 舊版單行中文標題改為英文雙側排版。保留後面的消散節點、圖層與可見度。
    title.name='After Bell';
    const first=title.keys[0];
    if(first.t===0)Object.assign(first,{x:0,y:-1.5,rx:0,ry:0,rz:0,scale:1,bend:0});
  }
  cfg.glassEnd=Math.max(cfg.glassEnd,cfg.glassStart+20);
  cfg.span=Math.min(cfg.span,97-cfg.scan);
  cfg.solid=Math.min(cfg.solid,100-cfg.scan-cfg.span);
  cfg.wave=Math.min(cfg.wave,100-cfg.dawn);
  cfg.charge=Math.min(cfg.charge,94-cfg.focus);
  cfg.print=Math.min(cfg.print,100-cfg.focus-cfg.charge);
}
const config=()=>window.MeadowScore.document.opening;
// 正午主題的白底會把鏡頭分色照成一圈彩邊，交給鏡頭的分色與模糊歸零。
// 手機的主片貼著畫面左緣，正好落在鏡頭柔焦最重的地方。選片時把柔焦收掉，封面才讀得清楚，也少算一次模糊。
const optics=()=>{
  const cfg=config();
  if(document.documentElement.classList.contains('noon'))return {...cfg,split:0,defocus:0};
  const near=Quality.phone&&!MeadowScore.entryMode?ease((MeadowScore.time-80)/5):0;
  if(!near)return cfg;
  if(near!==crisp.near||cfg!==crisp.from)crisp={near,from:cfg,cfg:{...cfg,defocus:cfg.defocus*(1-near)}};
  return crisp.cfg;
};
let crisp={};
function passage(seconds){
  const t=clamp(seconds/config().pass);
  if(transition!=='signal')return 1.06*t**(config().accel/1.8);
  const approach=t**config().accel;
  return 1.06*(1-(1-approach)**1.65);
}
const travel=()=>config().pass+(transition==='signal'&&!back?config().pull:0);
// 趁字形仍覆滿畫面先移鏡。時間尺和實播共用這一小段重疊。
const pullLead=()=>Math.min(.14,config().pull*.12,config().pass*.14);
function pullProgress(seconds){
  if(back)return 1; // 重新整理時 s. 後面就是頁首，沒有從螢幕拉遠這一段
  const lead=pullLead();
  return clamp((seconds-config().pass+lead)/(config().pull+lead));
}
function pullSeconds(percent){
  const c=config(),lead=pullLead();
  return c.hold+c.pass-lead+(c.pull+lead)*percent/100;
}
function pullback(t){
  // 保留穿出藍屏時的起步，在收尾讓速度與加速度一同歸零。
  return 1-(1-t)**3*(1+3*t+3*t*t);
}
let release=0,canWake=false,arrival=1;
function homeFrame(settled,awake,dt,editing,segment,seek,pull){
  const cfg=config();
  if(editing)release=segment==='wake'?seek:segment==='scroll'?1:0;
  else if(!awake)release=0;
  else if(back)release=1;
  else release=reduced.matches?1:clamp(release+dt/cfg.wakeTime);
  canWake=settled&&!editing&&!awake&&!failed;
  arrival=pull===null?1:ease((pull-.69)/.29);
  document.body.classList.toggle('dark-start',!editing&&release===0&&!failed);
  flash.gain=flash.wave=0;
  flash.click=-1;
  flash.sweep=release===1?1:0;
  wake.hidden=!canWake;
  wake.disabled=!canWake;
  stage.inert=!(editing||settled);
  stage.classList.toggle('is-opening',!reduced.matches&&release<1);
  mast.hidden=release===0;
  homeTop.hidden=release<=.5;
  homeTop.disabled=editing||release<1;
  return release;
}
// 216 手機頁首的取景。把鏡頭想成繞著電腦走的攝影師，改這幾個數字就能重新構圖，電腦版不受影響。
const POSTER={
  around:4,      // 往電腦右側繞幾度，負值往左
  above:11,      // 從上方俯看幾度，越大鍵盤和螢幕在畫面上分得越開
  taller:42,     // 畫面越瘦長，再多俯看幾度，用鍵盤和螢幕的上下距離填滿高度
  away:95,       // 離電腦幾公分，越近前後大小差越多
  span:104,      // 畫面寬度裝進幾公分，越小電腦越大、兩側出畫面越多
  x:.5,y:.5,     // 電腦中心落在哪裡。x 是畫面寬度的幾成，y 是刊頭到大標之間的幾成
  clear:16,      // 電腦最高點離導覽列至少幾像素，轉到底、漂到最高時也算
  title:.88      // 大標佔畫面寬度的幾成
};
const issue=mast.querySelector('.issue');
const HUB=[3,20,14],UNIT=.0478; // 電腦中心（公分）與一公分等於場景的幾公尺
// 螢幕漂到最高時的頂端，滑鼠與鍵盤漂到最低時的底端（公分，實測頂點位置）。
const HIGH=[[6,59,8],[9,58.5,1]],LOW=[[30,4,54],[-3.5,-2.5,41.5]];
// 鏡頭繞到 a、b 這個角度時，瞄準點要落在哪個範圍，最高點才不碰導覽列、最低點才不碰大標。
function aimRange(a,b,high,ceil,floor){
  const [sa,ca,sb,cb]=[Math.sin(a),Math.cos(a),Math.sin(b),Math.cos(b)];
  const rise=p=>{const [x,y,z]=p.map((v,i)=>v-HUB[i]);return Math.atan((y*cb-(x*sa+z*ca)*sb)/(POSTER.away-(x*sa+z*ca)*cb-y*sb));};
  return [Math.atan(floor*high)-Math.min(...LOW.map(rise)),Math.atan(ceil*high)-Math.max(...HIGH.map(rise))];
}
// lean 是手機傾斜（傾斜.js），讓鏡頭繞著同一個中心多轉一點，電腦仍留在原位。
function poster(lean){
  const w=innerWidth,h=innerHeight,see=Quality.short??h,P=POSTER,rad=Math.PI/180,{cameraX,cameraZ,cameraHeight,tilt,pan,fov}=MeadowScore.settings;
  const [shot,body,name]=lean?anchors:anchors=['camera','computer','title'].map(id=>MeadowScore.sample(MeadowScore.document.tracks.find(t=>t.id===id),0));
  // 由下往上排：按鈕、副標、大標，剩下的高度全給電腦。高度取網址列展開時看得到的範圍。
  const rail=Math.max(18,Math.min(54,see*.04)),text=see-rail-52-16-76,line=text-8-.098*w;
  const top=Math.max(22,Math.min(60,see*.045))+44,bottom=line-.098*w,cx=2*P.x-1,cy=1-2*(top+(bottom-top)*P.y)/h;
  // 矮螢幕放不下時整組縮小，讓刊頭與大標都不被蓋到。
  const room=(bottom-top)/w,[orbitX,orbitY]=window.Tilt?.set.orbit||[0,0],ceil=1-2*(top-11+P.clear)/h,floor=1-2*(bottom-8)/h;
  const turn=(x,y)=>[(P.around+x*orbitX)*rad,(P.above+y*orbitY+P.taller*Math.max(0,Math.min(.6,room-.9)))*rad];
  let reach=lean?posterView.reach:P.span*Math.max(1,.84/room)/2/P.away;
  // 轉到每個極限都要放得下，放不下就再縮一點。
  if(!lean)for(let i=0;i<30&&[-1,0,1].some(x=>[-1,0,1].some(y=>{const [lo,hi]=aimRange(...turn(x,y),reach*h/w,ceil,floor);return lo>hi;}));i++)reach*=1.01;
  const high=reach*h/w,[a,b]=turn(lean?.x||0,lean?.y||0),[lo,hi]=aimRange(a,b,high,ceil,floor),rise=Math.min(hi,Math.max(lo,Math.atan(cy*high)));
  const eye=[HUB[0]+Math.sin(a)*Math.cos(b)*P.away,HUB[1]+Math.sin(b)*P.away,HUB[2]+Math.cos(a)*Math.cos(b)*P.away];
  return {reach,offset:line/h-.5-name.y/100,heart:(top+bottom)/2/h,gap:0,fit:high/Math.tan(fov*rad/2),width:P.title,text,top,bottom,
    x:body.x+eye[0]*UNIT-cameraX-shot.x,y:eye[1]*UNIT+body.y-cameraHeight-shot.y,z:body.z-eye[2]*UNIT-cameraZ-shot.z,
    tilt:(-b-rise)/rad-tilt-shot.rx,pan:(-a-Math.atan(cx*reach))/rad-pan-shot.ry,base:[body.x,body.z],rest:wide(w/h)};
}
let posterKey,posterView,anchors;
// 窄幅只有標題移到鍵盤下，光流和閃光仍在電腦後方交會。
function cover(lean){
  const w=innerWidth,h=innerHeight,see=Quality.short??h;
  if(w<=720&&w/see<.8&&window.MeadowScore?.settings){
    const key=(w*4096+h)*4096+see;
    if(key!==posterKey){posterKey=key;posterView=poster();mast.style.setProperty('--issue',posterView.text+'px');}
    return lean?poster(lean):posterView;
  }
  if(posterKey){posterKey=null;mast.style.removeProperty('--issue');}
  return wide(w/h);
}
function wide(aspect){
  // 152 手機（越瘦越明顯，平板維持原樣）：機身整組退到兩側留邊、往左補回偏右的重心、往上移填掉上方空白，標題收窄不貼邊。
  if(aspect<1.2){
    const q=Math.min(1,Math.max(0,(.75-aspect)/.25));
    const offset=.248-.048*q;
    // 手機頁首的副標排在大標正下方，跟著同一個下移量。
    if(wide.offset!==offset){wide.offset=offset;document.documentElement.style.setProperty('--cover-offset',offset);}
    return {offset,gap:0,fit:Math.max(1.48,(1.17+.15*q)/aspect),tilt:-4-7*q,pan:1.3*q,width:1-.12*q};
  }
  return {offset:0,gap:.33,fit:Math.max(1,2.13/aspect),tilt:0,pan:1.9};
}
function light(p,u,t,editing){
  const cfg=config(),phase=release*100;
  const charge=clamp((phase-cfg.focus)/cfg.charge);
  // 光流接近時先露細芒。主閃過後回亮一次，拖動時間尺時也能逐格倒看。
  const seconds=(phase-cfg.focus-cfg.charge)*cfg.wakeTime/100;
  const peak=ease(1-Math.abs(seconds)/.135);
  const echo=ease(1-Math.abs(seconds-.21)/.10);
  const strength=reduced.matches?0:cfg.flare*ease((100-phase)/4);
  flash.gain=strength*(peak+.38*echo);
  // 109 的光心原在前景，移到機身後需要讓芒伸出螢幕與主機的輪廓。
  flash.size=.022+.068*ease((seconds+.135)/.135)*(1-ease((seconds-.025)/.15))+.044*echo;
  // 只由主閃帶動。時間尺可停住或倒拖，原生點擊不寫進觀眾的點擊佇列。
  const remaining=(100-cfg.focus-cfg.charge)*cfg.wakeTime/100;
  if(seconds>=0){
    const push=cfg.ripple==='push';
    const duration=Math.min(push ? .98:NeonGlyphs.clickSeconds,remaining);
    const progress=clamp(seconds/duration);
    flash.sweep=progress;
    if(strength>0&&push){
      flash.radius=1-(1-progress)**1.65;
      flash.wave=strength*ease(progress/.075)*(1-ease((progress-.38)/.62));
    }else if(strength>0&&progress<1)flash.click=progress;
  }
  const x=(.5+p.x/100)*innerWidth,y=(cover().heart??.5+p.y/100-(cover().offset ? .035 : 0))*innerHeight;
  flash.x=x/innerWidth;flash.y=1-y/innerHeight;
  if(!reduced.matches&&charge>0&&charge<1&&fibers){
    fibers(charge,x,y);
    flow.style.opacity=.93*ease(charge*10)*ease((1-charge)*19);
  }else flow.style.opacity=0;
  const header=ease((release-.5)*3);
  // 頁眉資訊比標題早退：標題退場點的六成（預設 30% → 18%）。
  const read=header*(1-ease(t/(.6*(MeadowScore.document.coverEnd??30))));
  mast.style.opacity=read;mast.inert=read<.4;
  homeTop.style.opacity=header;
  const printed=ease((phase-cfg.focus-cfg.charge)/cfg.print);
  // 154 手機：副標排在大標正下方，等大標印出來才一起出現，不先單獨掛著。
  issue.style.opacity=innerWidth<=720?printed:'';
  return printed;
}
const source=[.58,.4];
let keySize=0;
function lamp(x,y,size){
  source[0]=x;source[1]=y;keySize=size;
  if(wake.hidden)return;
  wake.style.visibility=x<0||x>1||y<0||y>1||!Number.isFinite(x+y)?'hidden':'';
  wake.style.left=x*100+'%';wake.style.top=y*100+'%';
  wake.style.setProperty('--hit',Math.min(84,size*1.65)+'px');
}
function lampLevel(progress){
  // 僅供實體化以後的電源材質，待機亮度由同一條掃光時間尺控制。
  return progress>0 ? .20+1.3*Math.exp(-progress*46) : 0;
}
// 重新整理後，趁 s. 還蓋著畫面時把電腦直接帶到開機完的樣子。draw 是畫一格電腦，用過去幾秒的時刻連畫幾格，抬頭的動作就跑完了。
function greet(draw){
  if(!back||greetedAt||percent<100||failed)return;
  greetedAt=performance.now();
  // 還沒有人碰過畫面，瀏覽器不准出聲。先不碰音效，等第一次點擊再備好，也不會補響一聲開機音。
  const {unlock,context}=window.Music||{};
  if(window.Music){Music.unlock=()=>{};Music.context=()=>{throw 0;};}
  ushering=true;
  try{window.MeadowActor?.wake();}finally{ushering=false;if(window.Music)Object.assign(Music,{unlock,context});}
  for(let k=5;k>=0;k--)draw(greetedAt-k*900);
  const touched=e=>{
    window.MeadowActor?.prime?.();
    if(e.type==='click')window.Tilt?.ask();
  };
  for(const type of ['pointerup','keydown'])addEventListener(type,touched,{once:true,capture:true});
  addEventListener('click',touched,{once:true,capture:true});
}
document.body.classList.add('preparing');
addEventListener('actorerror',fail);
if(scanPreview){
  // 模型和背景是分開繪製的。模型層中斷時，背景仍然會動，改用實錄保留試映。
  const recording=()=>location.replace('專案文件/設計參考/待機掃光試映.html?fallback');
  $('hill-actor').addEventListener('webglcontextlost',recording,{once:true});
  addEventListener('actorerror',recording,{once:true});
}
// iPhone 要在按下的當下詢問能不能用陀螺儀，詢問視窗會蓋住畫面，等觀眾回答完才開機。
// 聲音也只能在按下的當下解鎖，所以先備好。拒絕、不支援或沒有回應都照常開機。
let asking=false;
wake.onclick=()=>{
  if(!canWake||asking)return;
  const boot=()=>{asking=false;if(canWake)window.MeadowActor?.wake();};
  window.MeadowActor?.prime?.();
  const answer=window.Tilt?.ask();
  if(!answer)return boot();
  asking=true;answer.then(boot,boot);
};
window.Home={windowCanvas,backdrop,source,flash,lampLevel,groups,configure,config:optics,cover,passage,travel,pullback,transition,showHills,lamp,get release(){return release;},get keySize(){return keySize;},shared,settings,complete,linked,rehearse,prepare,homeFrame,light,
  pullProgress,pullSeconds,primeUI,get arrival(){return arrival;},
  get failed(){return failed;},get progress(){return percent/100;},get canWake(){return canWake||ushering;},back,greet,get greetedAt(){return greetedAt;},
  get warm(){return !failed&&tasks.has('frame')&&tasks.size===(tasks.has('wire')?3:1);},
  get compiling(){return tasks.has('compile');},
  get warmWire(){return tasks.has('wire');},
  snapshot(){const music=window.Music?.changes()||{};return {meadow:this.meadow,spirits:this.spirits,grille:this.grille,...(Object.keys(music).length?{music}:{})};}
};
addEventListener('DOMContentLoaded',prepare,{once:true});
})();
