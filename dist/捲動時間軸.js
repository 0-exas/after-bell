(() => {
'use strict';
const $=id=>document.getElementById(id), stage=$('score-stage'),actor=$('hill-actor');
const fields={
  gap:['盒距 盒寬',.3,.24,1.2,.02],
  x:['左右',0,-300,300,.1],y:['高度',0,-120,120,.1],z:['前後',0,-150,350,.1],
  rx:['上下翻轉 °',0,-720,720,1],ry:['左右轉向 °',0,-720,720,1],rz:['側傾 °',0,-720,720,1],
  scale:['大小 ×',1,.05,30,.05],opacity:['可見度',1,0,1,.05],
  fov:['視野增減 °',0,-40,72,1],bend:['紙面彎度 °',0,-140,140,1],
  layer:['疊放順序',0,-20,20,1],amount:['效果進度 %',0,0,100,1],
  spin:['平轉 °',0,-720,720,1],vanish:['隱形 %',0,0,100,1]
};
const properties={
  flight:['gap'],
  camera:['x','y','z','rx','ry','rz','fov'],
  model:['x','y','z','scale','rx','ry','rz','opacity','layer'],
  text:['x','y','z','scale','rx','ry','rz','bend','opacity','layer'],
  effect:['amount']
};
// 個別軌多出的欄位：電腦整組繞鍵盤中心的垂直軸平轉；其他部件透視後再整個隱去。
const extras={computer:['spin'],ghost:['vanish']};
const propsOf=track=>extras[track.id]?properties[track.kind].concat(extras[track.id]):properties[track.kind];
properties.card=properties.text;
properties.ui=properties.text;
const bound=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const stamp=n=>Math.round(bound(n,0,100)*10)/10;
function sample(track,t){
  const keys=track.keys;
  // 出片路線的三幀只記時刻，盒距整段共用。
  if(track.kind==='flight')return {gap:keys[0].gap??fields.gap[1]};
  let i=keys.findIndex(k=>k.t>t);
  if(i<0)i=keys.length;
  const a=keys[Math.max(0,i-1)],b=keys[Math.min(keys.length-1,i)];
  const u=b.t===a.t?0:bound((t-a.t)/(b.t-a.t),0,1);
  const mix=a.ease==='hold'?0:a.ease==='linear'?u:u*u*(3-2*u);
  const result={};
  for(const prop of propsOf(track)){
    const v=a[prop]??fields[prop][1],w=b[prop]??fields[prop][1];
    result[prop]=prop==='layer'?v:v+(w-v)*mix;
  }
  return result;
}
const entryDefault=()=>({id:'entry',kind:'model',name:'電腦進場',duration:2.4,keys:[
  {t:0,y:2.4,z:1.2,ry:-9,opacity:1},{t:40,y:.95,z:.5,ry:-4,opacity:1},{t:100}]});
function validate(doc){
  if(doc?.version!==1||!Number.isFinite(doc.length)||doc.length<1||doc.length>40||
    !Array.isArray(doc.tracks)||doc.tracks.length>80)throw Error('分鏡格式或捲動長度有誤');
  for(const key of ['composition','compositionTall'])if(doc[key]!=null)SelectionFrame.validate(doc[key]);
  OrbitPath.validate(doc.orbit);
  if(doc.layout!=null){
    if(typeof doc.layout!=='object'||Array.isArray(doc.layout))throw Error('部件擺位格式有誤');
    for(const id of ['Breath','Tower','KeyboardPivot','MousePlay','SpeakerL','SpeakerR']){
      const a=doc.layout[id];
      if(a!==undefined&&(!Array.isArray(a)||a.length!==7||!a.every(Number.isFinite)))throw Error('部件座標有誤');
    }
    if(doc.layout.cordLengths&&Object.values(doc.layout.cordLengths).some(n=>!Number.isFinite(n)||n<1||n>10000))throw Error('線長有誤');
  }
  if(doc.marks!=null&&(!Array.isArray(doc.marks)||doc.marks.length>60||doc.marks.some(m=>!Number.isFinite(m?.t)||m.t<0||m.t>100||typeof m.label!=='string')))throw Error('分鏡稿標註格式有誤');
  doc.marks??=[];
  const ids=new Set();
  doc.entry??=entryDefault();
  const entry=doc.entry;
  if(entry.id!=='entry'||entry.kind!=='model'||!Number.isFinite(entry.duration)||entry.duration<.2||entry.duration>30||
    entry.keys?.at(0)?.t!==0||entry.keys?.at(-1)?.t!==100)throw Error('進場需要起點、落位和有效片長');
  const end=entry.keys.at(-1);
  if(properties.model.some(p=>(end[p]??fields[p][1])!==fields[p][1]))throw Error('進場末幀須接到捲動起點');
  for(const tr of [entry,...doc.tracks]){
    if(!tr||!Object.hasOwn(properties,tr.kind)||typeof tr.id!=='string'||!tr.id||ids.has(tr.id)||
      typeof tr.name!=='string'||!Array.isArray(tr.keys)||!tr.keys.length||tr.keys.length>1200)throw Error('圖層或關鍵幀格式有誤');
    ids.add(tr.id);
    if(tr.kind==='camera'&&tr.id!=='camera'||(tr.id==='camera'&&tr.kind!=='camera')||
      (tr.id==='computer'&&tr.kind!=='model'))throw Error('鏡頭或電腦軌類型有誤');
    if(['text','card'].includes(tr.kind)&&(typeof tr.text!=='string'||tr.text.length>320))throw Error('文字欄位有誤');
    let last=-1;
    for(const k of tr.keys){
      if(!k||!Number.isFinite(k.t)||k.t!==stamp(k.t)||k.t<=last||
        (k.ease!==undefined&&!['smooth','linear','hold'].includes(k.ease)))throw Error('幀位置必須遞增且不重疊');
      last=k.t;
      for(const p of propsOf(tr)){
        const n=k[p];
        if(n!==undefined&&(!Number.isFinite(n)||n<fields[p][2]||n>fields[p][3]||(p==='layer'&&!Number.isInteger(n))))throw Error('屬性值超出範圍');
      }
    }
  }
  if(!ids.has('camera')||!ids.has('computer'))throw Error('缺少鏡頭或 Presario 軌');
  if(doc.tracks.filter(t=>t.kind==='flight').length!==1||doc.tracks.find(t=>t.kind==='flight').keys.length!==3)throw Error('出片路線要有出屏、離屏、就位三個時刻');
  return doc;
}
const storage='meadow.scroll.score.v1';
const project=validate(structuredClone(window.MeadowStoryboard));
// 大標換過幾種做法（平面文字 → 立體模型 → 螢幕層的像素生命大標）。舊草稿的標題軌類型和專案不同時，換上專案的標題軌，其餘照舊。
function migrate(next){
  const solid=project.tracks.find(t=>t.id==='title');
  const old=next.tracks.findIndex(t=>t.id==='title'&&t.kind!==solid?.kind);
  if(old>=0&&solid)next.tracks[old]=structuredClone(solid);
  if(!next.marks?.length)next.marks=structuredClone(project.marks);
  if(next.entry?.keys?.length===3&&next.entry.keys[0].opacity===0&&next.entry.keys[1].t===40&&next.entry.keys[1].opacity===1)
    next.entry.keys[0].opacity=1;
  for(const mark of next.marks)if(mark.t===30&&mark.label==='標題停留')mark.label='標題消散';
  if(next.flightPath!==3){
    // 189 起六盒圍著電腦飛，舊的逐盒彎點與環形欄位沒有對應的東西。其他物件與選片取景的本機編輯保留。
    const own=t=>['flight','ring'].includes(t.kind)||t.id==='crt-tray';
    next.tracks=next.tracks.filter(t=>!own(t)).concat(structuredClone(project.tracks.filter(own)));
    next.orbit=structuredClone(project.orbit);
    for(const [label,t] of [['出盒',78],['選片',85]]){
      const mark=next.marks.find(m=>m.label===label&&m.t===t),now=project.marks.find(m=>m.label===label);
      if(mark&&now)mark.t=now.t;
    }
    if(next.composition)next.composition=SelectionFrame.upgrade(next.composition);
    next.flightPath=3;
  }
  return next;
}
// 本機草稿記下它是從哪一版專案檔改出來的。專案檔（分鏡稿換算後的 草丘分鏡.js）一旦更新，
// 改用專案檔，舊草稿留給工作室的「復原」，避免舊草稿蓋掉新的分鏡。
const fingerprint=d=>{let h=0;const t=JSON.stringify(d);for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return (h>>>0).toString(36);};
const projectPrint=fingerprint(project);
Home.configure(project);
let doc=project,previousDraft=null,note='';
// 給後台工作室看的訊息。前台沒有人聽，不會出現在畫面上。
function say(text){note=text;dispatchEvent(new Event('scorenote'));}
try{
  const raw=!Home.shared&&localStorage.getItem(storage);
  if(raw){
    const saved=JSON.parse(raw),draft=saved&&saved.doc?saved:{doc:saved,base:null};
    const restored=validate(migrate(draft.doc));Home.configure(restored);
    // 094 → 096 同步字洞設定、替換舊淡入與刻度名稱，繼續使用觀眾已調好的草稿。
    if(draft.base===projectPrint||(draft.base==='px8zn3'&&projectPrint==='1nssuir'))doc=restored;
    else{
      previousDraft=restored;
      // 部件擺位與線長不在分鏡稿裡：專案檔沒有時，沿用使用者在本機調好的擺位。
      if(restored.layout&&!project.layout)doc=validate({...structuredClone(project),layout:restored.layout});
      say('專案分鏡已更新，改用專案版本（保留你的部件擺位）；先前的本機草稿可按復原取回。');
    }
  }
}catch{say('已開啟專案分鏡。先前的本機草稿無法讀取。');}
let release=0,segment='scroll';
function duration(){
  const c=doc.opening;
  if(segment==='standby')return c.idleCycle;
  return segment==='portal'?c.hold+Home.travel():segment==='wake'?c.wakeTime:doc.entry.duration;
}
function modelProgress(){
  // 完整機身從轉場開始就定位，僅在工作室單獨試播線框與掃描。
  return entryMode&&segment==='entry'?entryTime:100;
}
let entryMode=false,entryTime=0,playing=false,loadFailed=false;
let time=0,previous=0,active=false,editing=false,dirty=true,moving=false;
let lastTime=-1,lastReveal=-1,scrollLock=null;
const nodes=new Map(),adapters=new Map();
const notify=()=>window.dispatchEvent(new Event('scorechange'));
const signal=name=>window.dispatchEvent(new Event(name));
addEventListener('actorerror',()=>{loadFailed=true;notify();});
function length(){return editing?Math.round(doc.length*innerHeight):HomeScroll.length();}
function setLength(){
  document.body.style.minHeight=active&&editing?((doc.length+1)*100)+'vh':'';
}
function syncScroll(){
  HomeScroll.stop();
  setLength();
  if(active&&!editing&&release>=1)HomeScroll.start(doc.length);
  if(active)HomeScroll.jump(length()*time/100);
}
function setTime(value){
  if(entryMode){entryTime=stamp(value);dirty=true;notify();signal('scoretime');return;}
  time=stamp(value);scrollLock=time;
  if(active)HomeScroll.jump(length()*time/100);
  dirty=true;notify();signal('scoretime');
}
addEventListener('scroll',()=>{
  // 出片使用局部剪輯尺。關閉首頁平滑捲動時的延遲 scroll 不應把播放頭拉回頁首。
  if(editing&&api.chapterRange)return;
  if(scrollLock!==null&&Math.abs(scrollY-length()*scrollLock/100)>.8)scrollLock=null;
  notify();
},{passive:true});
let sized=innerWidth+'/'+innerHeight;
addEventListener('resize',()=>{
  // 手機網址列收合時尺寸不變（畫質.js），不重排也不拉動捲動位置，滑動的慣性才不會斷。
  const key=innerWidth+'/'+innerHeight,same=key===sized;sized=key;
  if(!active||window.Quality?.phone&&same)return;
  if(!editing){
    HomeScroll.layout();
    // 目錄收起時選片就是頁底。視窗變高仍要留在同一盒，不能退回充能段。
    if(time>=100&&!$('archive').hidden)return;
    // 已走進結尾時留在結尾的同一刻，不要被拉回選片。
    if(window.Ending?.at>0){Ending.goto(Ending.at);dirty=true;notify();return;}
  }
  setTime(entryMode?entryTime:time);
});
function nodeFor(tr){
  let node=nodes.get(tr.id);
  if(!node){
    node=document.createElement('div');node.className='score-surface';node.dataset.track=tr.id;
    const face=document.createElement('div');face.className='score-face';
    node.append(face);nodes.set(tr.id,node);stage.append(node);
  }
  if(node.dataset.copy!==tr.text||node.dataset.kind!==tr.kind){
    node.dataset.kind=tr.kind;node.dataset.copy=tr.text;
    node.replaceChildren(node.firstChild);node.firstChild.textContent=tr.text;
  }
  return node;
}
function curve(node,bend){
  const face=node.firstChild;
  if(!bend){face.style.opacity='';if(node.childElementCount>1)node.replaceChildren(face);return;}
  const slices=12,theta=bend*Math.PI/180;
  if(node.childElementCount===1){
    for(let i=0;i<slices;i++){
      const slice=face.cloneNode(true);slice.classList.add('score-slice');
      slice.setAttribute('aria-hidden','true');slice.style.opacity='1';
      slice.style.clipPath='inset(-4px '+(100-(i+1)*100/slices-.08)+'% -4px '+(i*100/slices-.08)+'%)';
      node.append(slice);
    }
  }
  face.style.opacity='0';
  const width=face.offsetWidth;
  for(let i=0;i<slices;i++){
    const u=(i+.5)/slices-.5,angle=u*theta,slice=node.children[i+1];
    slice.style.transformOrigin=(u+.5)*100+'% 50%';
    slice.style.transform='translate3d('+(width*(Math.sin(angle)/theta-u))+'px,0,'+(width*(Math.cos(angle)-1)/theta)+'px) rotateY('+angle+'rad)';
  }
}
function positionSurface(node,p,reveal){
  node.style.zIndex=String(30+p.layer);
  node.style.opacity=p.opacity*reveal;
  node.hidden=p.opacity*reveal<.001;
  if(node.hidden)return;
  node.style.transform='translate(-50%,-50%) perspective(980px) translate3d('+p.x+'vw,'+p.y+'vh,'+p.z+'px) rotateZ('+p.rz+'deg) rotateY('+p.ry+'deg) rotateX('+p.rx+'deg) scale('+p.scale+')';
}
function surface(tr,p,reveal){
  const node=nodeFor(tr);
  positionSurface(node,p,reveal);
  if(node.hidden)return;
  if(!node.dataset.typing)curve(node,p.bend);
}
let pullback=1,pullTime=1,scanSeconds=0;
const dock=document.querySelector('.glass-dock'),dockMoves=matchMedia('(min-aspect-ratio:17/10) and (min-width:721px)');
function frame(settled,reveal,now,passTime=null){
  const dt=Math.min(.25,Math.max(0,(now-previous)/1000));previous=now;
  const awake=actor.dataset.awake==='true';

  const step=playing?dt*api.rate:0,loop=api.loop;
  if(playing&&entryMode){
    entryTime=Math.min(100,entryTime+step*100/duration());
    if(entryTime===100&&loop)entryTime=0;
    playing=entryTime<100;dirty=true;signal('scoretime');
  }
  if(editing&&segment==='portal'){
    const seconds=duration()*entryTime/100;
    window.spiritStudio?.preview(seconds);
    passTime=seconds-doc.opening.hold;
  }
  const pull=passTime!=null&&Home.transition==='signal'?Home.pullProgress(passTime):null;
  pullTime=pull??1;
  pullback=Home.pullback(pullTime);
  release=Home.homeFrame(settled,awake,dt,editing,segment,entryTime/100,pull);
  // 收鏡是掃光的零秒。拉遠用剩餘秒數倒推，最後一幀鏡頭停穩時光仍走滿一幀。
  if(pull!==null&&(editing||pull<1))scanSeconds=passTime-Home.travel();
  else if(editing)scanSeconds=segment==='standby'||segment==='wake'?duration()*entryTime/100:0;
  else if((settled||pull===1)&&release<1)scanSeconds+=Math.min(.05,dt);
  else scanSeconds=0;
  const unlocked=settled&&(editing||release>=1);
  if(unlocked!==active){
    active=unlocked;syncScroll();
    if(!active){time=0;scrollLock=null;window.scrollTo(0,0);if(editing)api.close();}
    dirty=true;
  }
  const target=active?(scrollLock??(editing?bound(scrollY/length()*100,0,100):HomeScroll.progress()*100)):0;
  const before=time;
  time=target;
  if(editing&&playing&&!entryMode){
    const region=api.chapterRange;
    const end=region?region.b:100;
    time=Math.min(end,time+step*(region?(end-region.a)/4:100/6));if(time===end&&loop)time=region?region.a:0;scrollLock=time;window.scrollTo(0,length()*time/100);
    playing=time<end;dirty=true;signal('scoretime');
  }
  moving=Math.abs(target-time)>.001||playing||(settled&&awake&&release<1);
  if(before!==time)signal('scoretime');
  stage.style.visibility=reveal>0?'visible':'hidden';
  // 音量鍵留在右上，等鍵盤停穩、文字出現時才淡出換到左下。直幅與小視窗本來就不換位。
  const copyAt=turn().copy,near=Math.abs(time-copyAt)/.3;
  document.body.classList.toggle('at-cover',!editing&&time<copyAt);
  dock.style.opacity=!editing&&near<1&&dockMoves.matches?near*near*(3-2*near):'';
  $('score-next').hidden=!active||time>1||editing;
  window.ScrollHint?.frame(now,time,active&&!editing);
  // 電腦開始平轉後金蝶不再開始新一輪來訪，已在飛的照常飛完（電腦課開局前另由 dismiss 請它離開）。
  window.MeadowActor?.hushKeys?.(active&&time>turn().start);
  return sample(doc.tracks.find(t=>t.id==='camera'),entryMode?0:time);
}
let pose;
let lastView;
function draw(view,now,reveal){
  lastView=view;
  if(dirty||time!==lastTime||reveal!==lastReveal){
    const used=new Set(doc.tracks.map(t=>t.id));
    for(const [id,node] of nodes)if(!used.has(id)){node.remove();nodes.delete(id);}
    const progress=modelProgress();
    pose=sample(doc.tracks.find(t=>t.id==='computer'),entryMode?0:time);
    if(progress<100){
      const offset=sample(doc.entry,progress);
      for(const key of ['x','y','z','rx','ry','rz'])pose[key]+=offset[key];
      pose.scale*=offset.scale;pose.opacity*=offset.opacity;
    }
    actor.style.opacity=pose.opacity*reveal;actor.hidden=pose.opacity<.001;actor.style.zIndex=30+pose.layer;
    for(const tr of doc.tracks){
      if(tr.kind==='text'||tr.kind==='card')surface(tr,sample(tr,entryMode?0:time),reveal);
    }
    dirty=false;lastTime=time;lastReveal=reveal;
  }
  const intro=modelProgress()/100;
  const scrollTime=entryMode?0:time;
  // 目錄只透出遠牆，保留原來對前景電腦的遮擋。工作室沒有目錄。
  const archive=$('archive');
  const catalogue=!editing&&active&&!archive.hidden&&scrollTime>100-105/doc.length;
  document.body.classList.toggle('at-catalogue',catalogue);
  const cut=catalogue?archive.getBoundingClientRect().top:innerHeight;
  if(catalogue){
    document.body.style.setProperty('--catalogue-y',Math.round(cut)+'px');
    actor.style.clipPath='inset(0 0 '+Math.max(0,innerHeight-cut)+'px 0)';
  }else if(actor.style.clipPath)actor.style.clipPath='';
  const wallTime=scrollTime+Math.max(0,-cut)/innerHeight*100/doc.length;
  for(const [id,adapter] of adapters){
    const tr=doc.tracks.find(t=>t.id===id);
    if(tr&&view){
      const p=sample(tr,scrollTime);
      const amount=id==='title'?reveal*Home.light(p,intro,scrollTime,editing):reveal;
      adapter.seek(p,{percent:scrollTime,reveal:amount,view});
    }
    else if(adapter.engaged)adapter.reset?.();
    adapter.engaged=!!tr;
  }
  // 先確定本幀出字光心，讓亮點牆與模型讀同一刻的光。
  Home.backdrop(now,wallTime,reveal*(view?.archive??0),view);
  if(reveal>0&&view&&window.MeadowActor&&!actor.hidden&&!loadFailed){
    // 重新整理進場時，金蝶等畫面真的打開才起飛。
    const early=()=>Home.back&&!window.SpiritFilm?.passing;
    Home.greet(at=>window.MeadowActor.draw(view,pose,at,{intro,release:.55,pullback:1,pullTime:1,scanSeconds:0}));
    window.MeadowActor.draw(view,pose,now,{intro,release:early()?Math.min(.55,release):release,pullback,pullTime,scanSeconds});
  }
  window.PowerHint?.frame(now,scanSeconds,{segment:editing?segment:'',release});
  if(editing)signal('scorepaint');
}
function register({id,kind,name,seek,reset}){
  if(!['model','effect','ui'].includes(kind)||typeof seek!=='function'||!id||['camera','computer'].includes(id)||adapters.has(id))throw Error('分鏡軌名稱重複或類型有誤');
  adapters.set(id,{kind,name,seek,reset});signal('scoretracks');dirty=true;notify();
}
// Mount a live HTML panel once. Its controls, focus order and listeners survive scrubbing.
function registerElement({id,name,element}){
  const anchor=document.createComment(name),wrapper=document.createElement('div');
  element.before(anchor);wrapper.className='score-surface score-live';wrapper.dataset.track=id;
  const originalHidden=element.hidden;
  const segments=[...element.querySelectorAll('[data-curve-panel]')];
  let mounted=false;
  register({id,name,kind:'ui',seek(p,{reveal}){
    if(!mounted){wrapper.append(element);stage.append(wrapper);element.hidden=false;mounted=true;}
    positionSurface(wrapper,p,reveal);wrapper.inert=wrapper.hidden||editing;
    if(segments.length){
      const angle=p.bend*Math.PI/180,width=element.offsetWidth;
      segments.forEach((segment,i)=>{
        const u=(i+.5)/segments.length-.5,a=u*angle;
        segment.style.transform=angle?'translate3d('+width*(Math.sin(a)/angle-u)+'px,0,'+
          width*(Math.cos(a)-1)/angle+'px) rotateY('+a+'rad)':'';
      });
    }
  },reset(){
    anchor.after(element);element.hidden=originalHidden;wrapper.remove();mounted=false;
    for(const segment of segments)segment.style.transform='';
  }});
}
// rate 與 loop 是後台試播的速度與循環。
const api=window.MeadowScore={rate:1,loop:false,get note(){return note;},get active(){return active;},length,frame,draw,sample,validate,fields,properties,propsOf,adapters,register,registerElement,stamp,setTime,
  get segment(){return segment;},get duration(){return duration();},get entryMode(){return entryMode;},get playing(){return playing;},get pose(){return pose;},get turn(){return turn();},
  switchMode(mode){
    if(segment==='portal')window.spiritStudio?.preview(null);
    playing=false;segment=mode;entryMode=mode!=='scroll';entryTime=0;
    dirty=true;notify();signal('scoredoc');
  },
  play(){if(!entryMode&&api.chapterRange&&(time>=api.chapterRange.b||time<api.chapterRange.a))setTime(api.chapterRange.a);else if((entryMode?entryTime:time)>=100)setTime(0);playing=!playing;notify();signal('scoretime');},
  get view(){return lastView;},get document(){return doc;},get project(){return project;},get time(){return entryMode?entryTime:time;},get editing(){return editing;},get moving(){return moving;},
  // persist=false：拖曳途中只更新畫面，放手才寫入本機草稿。
  save(next,persist=true){
    Home.configure(next);doc=validate(next);dirty=true;setLength();setTime(entryMode?entryTime:time);
    if(persist&&!Home.shared){
      try{localStorage.setItem(storage,JSON.stringify({base:projectPrint,doc}));say('已暫存在此瀏覽器 · 按「存回專案」寫入檔案');}
      catch{say('目前瀏覽器無法暫存，請按「存回專案」保留調整。');}
    }
    signal('scoredoc');
  },
  get previous(){return previousDraft;},
  open(){editing=true;syncScroll();document.body.classList.add('score-editing');signal('scoreeditor');signal('scoredoc');},
  close(){if(document.body.classList.contains('part-editing'))document.getElementById('edit-layout').click();playing=false;
    if(segment==='portal')window.spiritStudio?.preview(null);
    segment='scroll';api.chapterRange=false;
    if(entryMode){window.MeadowActor?.rest();release=0;time=0;scrollLock=0;window.scrollTo(0,0);}entryMode=false;dirty=true;editing=false;document.body.classList.remove('score-editing');syncScroll();signal('scoreeditor');notify();}
};
// 往下捲的箭頭按鈕前進一個視窗高，不隨總長改變。
$('score-next').onclick=()=>window.scrollTo({top:length()/doc.length,behavior:'instant'});
// 電腦平轉的時刻（找第一段角度改變的關鍵幀），金蝶從 start 起不再開始新一輪。
// start 開始平轉、land 轉完停穩、copy 說明文字出現。鏡頭、文字與音量鍵都讀這裡，拖動電腦軌的關鍵幀會一起跟著走。
function turn(){
  const keys=doc.tracks.find(t=>t.id==='computer')?.keys||[];
  for(let i=0;i+1<keys.length;i++)if((keys[i+1].spin??0)!==(keys[i].spin??0))
    return {start:keys[i].t,land:keys[i+1].t,copy:keys[i+1].t+.2,spin:keys[i+1].spin??0};
  return {start:4,land:9,copy:9,spin:0};
}
register({id:'crt-tray',kind:'effect',name:'光碟托盤',seek:({amount})=>{
  // 選片後由入托動作暫時接手，返回選片即恢復原分鏡。
  if(!document.body.classList.contains('inserting'))window.MeadowActor?.tray(amount/100);
},
  reset:()=>window.MeadowActor?.tray(null)});
// 117 鍵盤抬頭：鍵盤繞自己的中心沿一條斜軸轉。上下翻轉＝轉角（360＝一圈回正），左右轉向、側傾＝斜軸方向，左右／高度／前後＝浮起位移（公尺）。
register({id:'keyboard',kind:'model',name:'鍵盤',seek(p){
  const A=window.MeadowActor;if(!A?.act)return;
  const unit=(api.pose?.scale??4.78)/100;
  A.act('KeyboardPivot',{pivot:[.5,.5,.5],spin:[p.rx,p.ry,p.rz],move:[p.x/unit,p.y/unit,p.z/unit]});
},reset:()=>window.MeadowActor?.act?.('KeyboardPivot',null)});
// 其他部件（螢幕、主機、喇叭、滑鼠、電線）換成待機的透視與酸性虹光，鍵盤留實體。
register({id:'ghost',kind:'effect',name:'其他部件透視',seek:({amount,vanish})=>window.MeadowActor?.ghost?.(amount/100,vanish/100),
  reset:()=>window.MeadowActor?.ghost?.(0)});
// 漂浮幅度：整組與各部件的漂浮一起縮放（100＝原幅度）。151 起進入電腦課的平轉過程收到三成。
register({id:'float',kind:'effect',name:'漂浮幅度',seek:({amount})=>window.MeadowActor?.float?.(amount/100),
  reset:()=>window.MeadowActor?.float?.(null)});
})();
