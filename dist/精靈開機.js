(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const stage=$('spirit-stage'),canvas=$('spirit-film'),skip=$('spirit-enter'),motion=matchMedia('(prefers-reduced-motion: reduce)');
  const meadow=window.meadowOpening, key='game-paradise.spirits.v1';
  const duration=6, impact=3.62;
  const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
  const smooth=v=>{const t=clamp(v);return t*t*(3-2*t);};
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const paths=[
    [
      {"p":[0.29280266917307934,0.019083968512982823],"out":[0.25354415310105755,-0.013631406080702017],"in":[0.2928026691730801,0.01908396851298346],"t":0},
      {"p":[0.1357689376829921,0.07142851794317857],"in":[0.1924755536989125,-0.017993472666426664],"out":[0.05612850502509166,0.19701538102244043],"t":0.7},
      {"p":[-0.20228993311841792,0.2720829984900123],"in":[-0.024516727884825368,0.3387479993577196],"out":[-0.6559431940437811,0.10196290084375109],"t":0.898},
      {"p":[-0.019083968512982823,-0.3560523850675867],"in":[-0.43755203621298283,-0.46066925946758636],"out":[0.10305339668701718,-0.32551808536758636],"t":0.95308},
      {"p":[0.13794992937610442,-0.08560529674640867],"in":[0.21278995104103338,-0.192108488965492],"out":[0.08124331336018403,-0.004907356108752729],"t":0.9779476},
      {"p":[0,-0.018],"in":[0.0082209628,-0.019765984599999998],"out":[0,-0.018],"t":1}
    ],
    [
      {"p":[-0.2197381994613165,-0.2797164694159054],"out":[-0.19581921933374774,-0.27463799673639294],"in":[-0.21973819946131629,-0.27971646941590483],"t":0},
      {"p":[-0.16521257513850846,-0.0681570304035101],"in":[-0.11452239938335923,-0.22754187305099574],"out":[-0.20277148503496806,0.04993924454558689],"t":0.7},
      {"p":[-0.06924744305056624,0.3135223398561464],"in":[-0.27064359882109734,0.2052084935789727],"out":[0.19029456200580017,0.45310788820283504],"t":0.898},
      {"p":[0.21646679512114805,-0.10959653816864422],"in":[0.46632921574191943,0.14881641191534456],"out":[0.14353999359867498,-0.18501896413905894],"t":0.95308},
      {"p":[0.015812564172814347,-0.1466739793480537],"in":[0.04680594291845068,-0.17296281599571983],"out":[-0.059201633386841035,-0.08304632531038608],"t":0.9779476},
      {"p":[0,-0.018],"in":[-0.002150911561423238,-0.024668795773639035],"out":[0,-0.018],"t":1}
    ],
    [
      {"p":[0.07013486383257027,0.3532704254862074],"out":[0.04398739759950308,0.33995508686738274],"in":[0.07013486383257027,0.3532704254862074],"t":0},
      {"p":[0.0781672569017706,0.13886974888385917],"in":[-0.030090482312871383,0.30787097242049793],"out":[0.15838088032826397,0.013648211963010137],"t":0.7},
      {"p":[0.2368940613276342,-0.23783959312806235],"in":[0.2923248527464962,-0.05624949922865647],"out":[0.1290543579330951,-0.5911201682569897],"t":0.898},
      {"p":[-0.2637758809095746,0.03405023444838118],"in":[-0.47313552744618514,-0.3430820400865128],"out":[-0.20267053600929227,0.14412301155873267],"t":0.95308},
      {"p":[-0.04308463896489749,0.13297361862218185],"in":[-0.08717426685174609,0.1538192861057364],"out":[0.06362680034073959,0.08252022903860515],"t":0.9779476},
      {"p":[0,-0.018],"in":[0.00042193160775057356,-0.00960208926668055],"out":[0,-0.018],"t":1}
    ],
    [
      {"p":[-0.4455245105834489,0.06616183659908437],"out":[-0.3789530890435161,0.04307520993521837],"in":[-0.4455245105834489,0.06616183659908437],"t":0},
      {"p":[-0.18824369866063098,0.07580070828212473],"in":[-0.32224630662859566,-0.00708834780186505],"out":[-0.03647929531565988,0.16967655391806863],"t":0.7},
      {"p":[0.2638075117536749,0.26627287359316093],"in":[0.04589939907438784,0.33278982329579543],"out":[0.6877442019083876,0.1368652295197141],"t":0.898},
      {"p":[-0.062460281338057394,-0.33453105709148945],"in":[0.3844056514757969,-0.5348964078865471],"out":[-0.2003128298536192,-0.27272085359849024],"t":0.95308},
      {"p":[-0.14340232540938522,0.038713143349493724],"in":[-0.21319505798297955,-0.05507091384583615],"out":[-0.01880196744233674,0.20614500433614033],"t":0.9779476},
      {"p":[0.09651042161097029,0.036532151656381406],"in":[0.09869141330408261,0.08887670108657715],"out":[0.09202818879037797,-0.071042974913831],"t":0.991620088},
      {"p":[0,-0.018],"in":[-0.003829447294393669,-0.017807599186865735],"out":[0,-0.018],"t":1}
    ]
  ];
  const finish=paths[0].at(-1).p;
  const flatHeights=()=>paths.map(path=>path.map(()=>0));
  const baseColor='#a6d6ff';
  const fields=[
    ['tilt','運鏡傾角',0,-55,55,1,'°'],
    ['rate','貼紙切換速度',3,.5,10,.25,' 張/秒'],
    ['curl','貼紙彎曲程度',.65,0,1.8,.05,''],
    ['blur','換圖動態模糊',.45,0,1,.05,''],
    ['bloom','Bloom 發光強度',1.1,0,3,.05,''],
    ['spin','自旋幅度',48,0,180,1,'°'],
    ['openingSpeed','片頭速度',1,.25,3,.05,'×'],
    ['pixelSize','像素大小',100,20,400,1,'%'],
    ['pixelBend','彎曲判定',20,0,180,1,'°'],
    ['pixelRadius','圓角幅度',22,0,50,1,'%'],
    ['lightWidth','光尾粗細',100,20,400,1,'%'],
    ['lightLength','光尾長度',.5,.05,1.5,.05,' 秒'],
    ['lightHead','圓形光點大小',100,0,400,1,'%'],
    ['markScale','大小',100,50,125,1,'%'],
    ['markX','左右位置',0,-15,15,1,'%'],
    ['markY','上下位置',0,-15,15,1,'%']
  ];
  const defaults={...Object.fromEntries(fields.map(([id,,v])=>[id,v])),pixelFilter:true};
  const settings={...defaults,bloomColor:baseColor,motion:'tumble',heights:flatHeights()};
  const motions=['tumble','yaw','pitch'];
  try{
    const saved=Home.settings('spirits',key);
    for(const [id,,,min,max] of fields)if(Number.isFinite(saved[id]))settings[id]=clamp(saved[id],min,max);
    if(typeof saved.pixelFilter==='boolean')settings.pixelFilter=saved.pixelFilter;
    if(motions.includes(saved.motion))settings.motion=saved.motion;
    if(/^#[0-9a-f]{6}$/i.test(saved.bloomColor))settings.bloomColor=saved.bloomColor;
    if(Array.isArray(saved.heights))settings.heights=settings.heights.map((row,i)=>row.map((_,j)=>
      j<row.length-1&&Number.isFinite(saved.heights[i]?.[j])?clamp(saved.heights[i][j],-.8,.8):0));
  }catch{}
  Home.spirits=settings;
  function save(){if(Home.shared)return;try{localStorage.setItem(key,JSON.stringify(settings));}catch{}}
  const dock=document.querySelector('.glass-dock');
  let render,active=false,playing=false,time=0,previous=null,request=0;
  // 後台的精靈調校接在這裡。hooks 沒掛時就是單純播放。
  let editing=false;
  const hooks={};
  function segment(path,j,u){
    const a=path[j],b=path[j+1];
    const left=mix(a.p,a.out,u),middle=mix(a.out,b.in,u),right=mix(b.in,b.p,u);
    const incoming=mix(left,middle,u),outgoing=mix(middle,right,u);
    return {left,right,incoming,outgoing,p:mix(incoming,outgoing,u)};
  }
  function project(p,atTime=time){
    const w=canvas.clientWidth||1,h=canvas.clientHeight||1,short=Math.min(w,h);
    // Orbit about the landing point; the lens looks down -Z at zero tilt.
    const angle=settings.tilt*Math.PI/180*Math.sin(Math.PI*clamp(atTime/impact));
    const y=p[1]-finish[1],z=p[2]||0,c=Math.cos(angle),s=Math.sin(angle);
    const lens=2.5/(2.5-y*s-z*c);
    return [(finish[0]+(p[0]-finish[0])*lens)*short/w,(finish[1]+(y*c-z*s)*lens)*short/h,lens];
  }
  function position(path,j,u){
    const h=settings.heights[paths.indexOf(path)];
    return [...segment(path,j,u).p,h[j]+(h[j+1]-h[j])*smooth(u)];
  }
  const lengths=new WeakMap(),steps=256;
  function at(path,t,atTime=time){
    let table=lengths.get(path);
    if(!table){
      table=new Float64Array((path.length-1)*steps+1);
      let prev=position(path,0,0);
      for(let i=1;i<table.length;i++){
        const j=Math.floor((i-1)/steps),p=position(path,j,(i-j*steps)/steps);
        table[i]=table[i-1]+Math.hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2]);prev=p;
      }
      lengths.set(path,table);
    }
    if(t<=0)return project(position(path,0,0),atTime);
    if(t>=1)return project(finish,atTime);
    const distance=t*table.at(-1);
    let lo=0,hi=table.length-1;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(table[mid]<distance)lo=mid;else hi=mid;
    }
    const f=(distance-table[lo])/(table[hi]-table[lo]||1),j=Math.floor(lo/steps);
    return project(position(path,j,(lo%steps+f)/steps),atTime);
  }
  function flight(t){return clamp(t/impact);}
  const emitters=paths.map(path=>t=>at(path,flight(t),t));
  const cells=window.createSpiritRenderer.markRows.flatMap((row,y)=>[...row].flatMap((v,x)=>{
    if(v!=='1')return [];
    const distance=Math.hypot(x-3.1,y-2.4);
    const arrival=x>=6?.38+.021*(x-6+y-4):.075+.075*distance+.015*((x+2*y)%3);
    return [{x:x+.5,y:y+.5,index:y*8+x,arrival}];
  }));
  // born 是重新整理的短版：不畫精靈飛行，只留光點、字符與方塊，字符也提早散完。
  function makeFrame(time,born=false){
    const open=clamp((time-impact)/.58);
    const origin=project(finish).slice(0,2);
    const markOrigin=origin.map((v,i)=>v+(i?settings.markY:settings.markX)/50);
    const markScale=settings.markScale/100;
    const frame={time,open,markOrigin,markScale,pixelSize:settings.pixelSize,pixelBend:settings.pixelBend,
      pixelFilter:settings.pixelFilter&&!born,cornerRadius:settings.pixelRadius/100,bloom:settings.bloom,color:settings.bloomColor,points:[],sprites:[]};
    const short=Math.min(canvas.clientWidth,canvas.clientHeight);
    const dot=(p,size,alpha,color,symbol=-1)=>frame.points.push(...p,size,alpha,symbol,...color);
    const age=time-impact;
    if(age>0&&open<1){
      frame.growth=new Float32Array(48);
      for(const cell of cells)frame.growth[cell.index]=smooth((age-cell.arrival)/.115);
    }
    const glowEnd=Math.min(settings.lightLength,.58);
    if(!born&&!settings.pixelFilter&&age<glowEnd){
      const tint=[1,3,5].map(i=>parseInt(settings.bloomColor.slice(i,i+2),16)/255);
      const head=Math.min(time,impact);
      const tailFade=glowEnd<settings.lightLength?1-smooth(age/glowEnd):1;
      const width=short*settings.lightWidth/100;
      const headSize=short*.027*settings.lightHead/100;
      for(const emit of emitters){
        for(let i=0;i<=Math.ceil(settings.lightLength*120);i++){
          const t=head-i/120,weight=1-(time-t)/settings.lightLength;
          if(t<0||weight<=0)break;
          const p=emit(t).slice(0,2);
          dot(p,width*(.007+.023*weight),.13*weight**2*tailFade,tint);
        }
        if(headSize>0&&age<.18){
          dot(emit(head).slice(0,2),headSize,.8*(1-smooth(age/.18)),tint);
        }
      }
    }
    if(age>-.24&&age<.6){
      const pulse=age<0?smooth(1+age/.24):1-smooth(age/.6);
      // 短版沒有精靈的藍光蓋著，光點自己帶藍、收小一點，才不像灰霧。
      if(born){dot(origin,short*(.05+.15*pulse),.62*pulse*settings.bloom,[.16,.32,1]);dot(origin,short*(.012+.045*pulse),.8*pulse*settings.bloom,[.62,.8,1]);}
      else dot(origin,short*(.08+.22*pulse),.55*pulse*settings.bloom,[.72,.87,1]);
    }
    if(age>-.38&&age<1.13){
      const dusk=born?1-smooth((age-.46)/.28):1;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      const cell=Math.min(w*.065,h*.052)*markScale;
      const tint=[1,3,5].map(i=>parseInt(settings.bloomColor.slice(i,i+2),16)/255);
      cells.forEach(({x,y,arrival},i)=>{
        const launch=arrival-.45;
        const from=emitters[i%emitters.length](impact+Math.min(-.035,launch)).slice(0,2);
        const to=[markOrigin[0]+2*(x-4)*cell/w,markOrigin[1]+2*(y-3)*cell/h];
        const join=smooth((age-launch)/.45);
        const fade=smooth((age-launch)/.11)*(1-smooth((age-arrival)/.11));
        dot(mix(from,to,join),Math.max(2,short*(.006+i%5*.0013)),fade*dusk*.85,tint,(i*11)%16);
        // Each arrival sheds three motes into the same light as the opening.
        for(let n=0;n<3;n++){
          const life=(age-arrival+.11-n*.036)/.62;
          if(life<=0||life>=1)continue;
          const angle=i*2.39996+n*2.08;
          const radius=cell*(.16+(1.4+(i%5)*.29)*life);
          const pos=[to[0]+2*Math.cos(angle+life*.33)*radius/w,to[1]+2*(Math.sin(angle)*radius-cell*.65*life*life)/h];
          const light=Math.sin(Math.PI*life)*(1-life)*settings.bloom;
          dot(pos,Math.max(2.4,cell*(.16+.10*(n%2))),light*dusk*1.7,tint);
        }
      });
    }
    return frame;
  }
  let loading=true,skipRequested=false;
  let idle=0,passage=0,flying=false,held=-1,legacyFlight=false;
  const formed=impact+.58;
  let automatic=true,holdTime=0;
  // 103 的兩跳共 0.78 秒。停留較短時等比壓縮，第二次落地才穿入。
  function doubleHop(phase){
    const arc=(start,span)=>{const u=clamp((phase-start)/span);return 4*u*(1-u);};
    return .62*arc(0,.42)+.30*arc(.48,.30);
  }
  // 重新整理：不等精靈飛來，直接從光裡長出 s.。頁首準備好就穿過去，還沒好時句點一邊跳一邊等，落地才走。
  // 這時主程式正忙著讀大檔，即時畫會頓。所以一上場先用同一支畫法把這一小段畫成連續小圖，交給瀏覽器自己播，
  // 播完停在最後一格，等主程式畫好完全相同的一格再換手。
  const BORN=[-.2,.80],SHOTS=40,PLAY=800,COLS=8;
  let reel=null;
  const awake=()=>document.documentElement.classList.remove('waking');
  function shoot(){
    stage.hidden=false;
    const w=canvas.clientWidth,h=canvas.clientHeight,full=Math.min(devicePixelRatio||1,1.6),soft=Math.min(full,Math.sqrt(6e4/(w*h)));
    const {markOrigin:[x,y],markScale}=makeFrame(standing),cell=Math.min(w*.065,h*.052)*markScale;
    // 光鋪滿全畫面，本來就柔，小張放大即可。s. 本體另外用原解析度，邊緣羽化疊上去。
    const left=Math.max(0,Math.round((w*(1+x)/2-7.5*cell)*full)),top=Math.max(0,Math.round((h*(1+y)/2-6*cell)*full));
    const wide=Math.min(Math.round(w*full)-left,Math.round(15*cell*full)),tall=Math.min(Math.round(h*full)-top,Math.round(12*cell*full));
    const layers=[{dpr:soft,box:[0,0,Math.round(w*soft),Math.round(h*soft)],place:[0,0,w,h]},
      {dpr:full,clip:true,box:[left,top,wide,tall],place:[left,top,wide,tall].map(v=>v/full)}];
    reel=document.createElement('div');reel.className='spirit-reel';reel.setAttribute('aria-hidden','true');
    const plays=[];
    for(const {dpr,clip,box:[bx,by,bw,bh],place:[px,py,pw,ph]} of layers){
      const frame=document.createElement('div'),strip=document.createElement('canvas'),rows=Math.ceil(SHOTS/COLS);
      frame.style.cssText=`left:${px}px;top:${py}px;width:${pw}px;height:${ph}px`;if(clip)frame.className='sharp';
      strip.width=bw*COLS;strip.height=bh*rows;strip.style.cssText=`width:${pw*COLS}px;height:${ph*rows}px`;
      const ink=strip.getContext('2d',{alpha:false}),steps=[];
      for(let i=0;i<SHOTS;i++){
        const age=BORN[0]+(BORN[1]-BORN[0])*i/(SHOTS-1),shot=makeFrame(impact+age,true),cx=i%COLS,cy=Math.floor(i/COLS);
        render(Object.assign(shot,{transition:Home.transition,window:1,hop:0,shimmer:standing-BORN[1]+age,passage:0,dpr,clip:clip&&[bx,by,bw,bh]}));
        ink.drawImage(canvas,bx,by,bw,bh,cx*bw,cy*bh,bw,bh);
        steps.push({offset:i/SHOTS,transform:`translate(${-cx*pw}px,${-cy*ph}px)`,easing:'steps(1,end)'});
      }
      steps.push({...steps.at(-1),offset:1});
      frame.append(strip);reel.append(frame);plays.push([strip,steps]);
    }
    stage.append(reel);
    const runs=plays.map(([strip,steps])=>strip.animate(steps,{duration:PLAY,fill:'both'}));
    reel.animate([{opacity:0},{opacity:1}],{duration:140,easing:'ease-out'});
    Promise.all(runs.map(run=>run.finished)).then(()=>{if(reel)reel.done=true;},()=>{});
  }
  function unreel(){reel?.remove();reel=null;}
  const back=Home.back,standing=impact+1.2,beat=2.05;
  const rested=()=>holdTime<0?holdTime>-.04:holdTime%beat<.02||holdTime%beat>.8;
  const arrived=()=>back?Home.greetedAt>0&&performance.now()-Home.greetedAt>150&&rested():holdTime>=Home.config().hold;
  function landing(seconds){
    if(back)return doubleHop(seconds%beat);
    const hold=Home.config().hold,span=Math.min(.78,hold);
    if(!span||seconds>=hold)return 0;
    return doubleHop(.78*(seconds-hold+span)/span);
  }
  function hopping(t){
    return doubleHop(Math.max(0,t-formed-.5)%2.45);
  }
  function draw(){
    if(!active||!render)return;
    const visual=time+idle;
    const hop=motion.matches?0:!legacyFlight&&['signal','dot'].includes(Home.transition)?landing(automatic?holdTime:visual-formed):hopping(visual);
    const frame=makeFrame(time);
    Object.assign(frame,{transition:Home.transition,window:back?1:0,hop,shimmer:motion.matches?0:visual,passage,legacyFlight});
    render(frame);hooks.frame?.();
    if(!flying&&held!==time&&time>=impact-.30){
      held=time;meadow.hold(.68+.26*clamp((time-impact)/(duration-impact)),smooth((time-impact+.30)/.88));
    }
  }
  function queue(){if(!flying&&(playing||(time===duration&&!editing&&!motion.matches))&&active&&!request&&!document.hidden)request=requestAnimationFrame(tick);}
  function tick(now){
    request=0;
    if(reel){
      previous=now;
      if(reel.done){draw();unreel();}
      queue();return;
    }
    if(previous!==null){const dt=(now-previous)/1000;if(playing){
        const step=Math.min(.08,dt)*settings.openingSpeed;
        if(loading){
          time=Math.min(Home.progress*impact,time+step*1.15);
          if(Home.progress===1&&time>=impact)loading=false;
        }else time+=automatic&&time>=formed?Math.min(.08,dt):step;
      }else idle+=dt;
      if(automatic&&time>=formed&&!loading)holdTime+=Math.min(.1,dt);
    }
    previous=now;
    if(time>=duration){
      if(!automatic&&playing&&film.loop)time%=duration;
      else {time=duration;playing=false;}
    }
    draw();
    if(automatic&&!editing&&!loading&&time>=formed&&arrived()){enter();return;}
    queue();
  }
  function seek(t,run){
    cancelAnimationFrame(request);request=0;previous=null;idle=0;time=t;playing=run;
    if(time<impact-.30){held=-1;meadow.hold(.68);}
    draw();queue();
  }
  function start(withEditor=false){
    if(!render)return;
    automatic=!withEditor;holdTime=reel?-.14:0;legacyFlight=false;
    if(Home.progress===1)loading=false;
    active=true;stage.hidden=false;awake();dock.inert=true;dock.hidden=true;
    editing=withEditor;hooks.start?.();
    if(back&&!withEditor)loading=false;
    seek(withEditor?1:back?standing:0,!withEditor);
  }
  function leave(){
    if(!active)return;
    automatic=false;unreel();
    flying=false;passage=0;held=-1;stage.classList.remove('in-flight');
    active=false;playing=false;cancelAnimationFrame(request);request=0;previous=null;
    stage.hidden=true;editing=false;dock.inert=false;dock.hidden=false;hooks.leave?.();
    meadow.release();
  }
  function enter(preview=false){
    if(flying||!active||Home.progress<1)return;
    if(motion.matches&&!preview){meadow.unlock();leave();return;}
    legacyFlight=preview;flying=true;playing=false;cancelAnimationFrame(request);request=0;previous=null;
    const entryTime=time,entryIdle=idle;
    editing=false;hooks.enter?.();stage.classList.add('in-flight');
    meadow.fly((progress,t)=>{
      time=Math.min(duration,entryTime+t);idle=entryIdle+Math.max(0,entryTime+t-duration);
      if(preview)hooks.flight?.(t);
      passage=progress;
      stage.hidden=passage>=1.055;if(!stage.hidden)draw();
    },leave,preview);
  }
  skip.onclick=()=>{
    meadow.unlock();
    if(Home.progress<1){skipRequested=true;skip.textContent=skip.ariaLabel='準備中…';skip.ariaBusy='true';return;}
    leave();
  };
  addEventListener('homeprepared',()=>{
    if(skipRequested||motion.matches){loading=false;skip.textContent='↗';skip.ariaLabel='略過片頭';skip.ariaBusy=null;settle();}
  });
  // 減少動態又是重新整理時，靜止的 s. 停到頁首真的畫好才換，不會閃過開機前的線框。
  function settle(){
    if(!back||!motion.matches||Home.greetedAt>0||Home.failed)return leave();
    requestAnimationFrame(settle);
  }
  window.addEventListener('keydown',e=>{if(active&&e.key==='Escape'&&!hooks.escape?.(e)){e.stopPropagation();skip.click();}},true);
  document.addEventListener('visibilitychange',()=>{
    previous=null;
    if(document.hidden){cancelAnimationFrame(request);request=0;}else queue();
  });
  motion.addEventListener('change',()=>{if(motion.matches){if(Home.progress===1)leave();else seek(0,false);}});
  new ResizeObserver(draw).observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();leave();render=null;});
  const film=window.SpiritFilm={canvas,fields,settings,defaults,baseColor,flatHeights,paths,lengths,duration,impact,formed,hooks,loop:false,
    makeFrame,position,project,at,flight,landing,save,draw,seek,start,leave,enter,
    get render(){return render;},get active(){return active;},get passing(){return flying||!active;},get playing(){return playing;},get time(){return time;},
    get editing(){return editing;},set editing(on){editing=on;previous=null;draw();queue();}};
  async function prepare(){
    try{const painter=window.createSpiritRenderer(canvas,null,emitters,impact);await painter.ready();render=painter;}
    catch(error){console.warn('精靈開機無法啟動',error);stage.hidden=true;awake();meadow.release();return;}
    if(back&&!motion.matches)try{shoot();}catch(error){console.warn('重整的成形無法預先畫好',error);unreel();}
    start();
    if(motion.matches){seek(back?standing:0,false);if(Home.progress===1)settle();}
  }
  canvas.addEventListener('webglcontextrestored',prepare);
  if(meadow && !$('meadow').hidden){
    meadow.hold(.68);
    prepare();
  }else awake();
})();
