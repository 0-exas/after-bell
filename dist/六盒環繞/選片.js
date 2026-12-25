// 換一片的時間（毫秒）。工作室試換片用同一個值。
const PICK_TIME=620;
// 連續滾動最多先記住幾片，觸控板每滑過多少像素換下一片。
const PICK_AHEAD=3,PICK_GLIDE=170;
function createPicker(ctx,low,ease,cases){
 const box=document.createElement('aside');
 box.id='liner';box.hidden=true;
 box.innerHTML='<div class="words"><h2 aria-live="polite"></h2><small></small><p></p></div><ol aria-label="六片目錄">'+
   GameArchive.games.map(g=>`<li><button><i></i>${g.title}</button></li>`).join('')+'</ol><nav class="acts" aria-label="換片與開盒"><div class="steps"><button aria-label="上一片">←</button><button aria-label="下一片">→</button></div><button id="unseal" class="milk">開盒遊玩　↗</button></nav>';
 document.getElementById('score-stage').append(box);
 const [words,shelf,acts]=box.children,[title,code,copy]=words.children,rows=[...shelf.querySelectorAll('button')];
 const names=['NS-Shaft','Gold Miner','Icy Tower','Minesweeper','Volley','Dad ’n Me'];
 // 片名、說明與按鈕在載入時先排一次看不見的。留到第一次現身才排，87% 會停約 60 毫秒。
 document.getElementById('disc-title').hidden=true;
 discTitle.warm(names);
 let warming=8;
 const rehearse=()=>{
   if(enabled||last>=0)return box.classList.remove('rehearse');
   box.classList.toggle('rehearse',warming>0);box.hidden=warming<=0;
   if(!warming--)return;
   const g=GameArchive.games[warming%6];code.textContent='0123456789 / ';title.textContent=g.title;copy.textContent=g.appeal;
   requestAnimationFrame(rehearse);
 };
 let target=0,position=0,from=0,speed=0,started=0,duration=PICK_TIME,enabled=false,last=-1,born=0,drawn='',chars=[];
 let resting=0,wheelTime=-1e4,inside=false,acc=0,dir=0,quota=0,peak=0,spot=[0,0],gesture;
 const corner=new ctx.T.Vector3();
 const album=createAlbum(ctx,cases,low,ease);
 const [prev,next,open]=acts.querySelectorAll('button');
 [acts.firstChild,open].forEach(Glass.fit);
 // 找到過典故的片子，目錄裡停一隻金蝶。
 const wings=()=>rows.forEach((b,i)=>{if(ReelSave.has(GameArchive.games[i].key)){b.firstChild.className='wing';b.title='找到這一片的典故了'}});
 wings();addEventListener('reelsaved',wings);
 // 從最近的方向轉到第 i 片。
 const turn=i=>seek(target+((i-target)%6+9)%6-3);
 const choose=i=>{
   if(!enabled||album.busy)return;
   turn(i);
   album.open(i);
 };
 rows.forEach((b,i)=>b.onclick=()=>{if(enabled&&!album.busy)turn(i)});
 prev.onclick=()=>move(-1);next.onclick=()=>move(1);open.onclick=()=>choose(last);
 addEventListener('click',e=>{
   if(!enabled||album.busy||e.target.closest('button,input,aside,dialog,a,.glass-dock'))return;
   const i=album.pick(e.clientX,e.clientY);
   if(i>=0)choose(i);
 });
 const inRing=(x,y)=>{
   if(!enabled||album.busy)return false;
   // 滑鼠停在前面幾片或緊鄰的空隙，滾輪就換片，其他地方照常捲頁。
   return cases.some(g=>{
     if(!g.visible||!g.userData.selectable)return false;
     let l=1e9,r=-1e9,a=1e9,b=-1e9;
     for(const u of [-71,71])for(const v of [-62.5,62.5]){
       corner.set(u,v,0).applyMatrix4(g.matrixWorld).project(ctx.camera);
       const px=(1+corner.x)*innerWidth/2,py=(1-corner.y)*innerHeight/2;
       l=Math.min(l,px);r=Math.max(r,px);a=Math.min(a,py);b=Math.max(b,py);
     }
     const pad=.2*(r-l);
     return x>l-pad&&x<r+pad&&y>a-pad&&y<b+pad;
   });
 };
 // 給定時刻的位置與速度（每毫秒幾片）。兩端平滑，起步速度由 speed 決定。
 function travel(now){
   const u=(now-started)/duration;
   if(low.matches||u>=1)return [target,0];
   if(u<=0)return [from,speed];
   const gap=target-from,m=speed*duration;
   return [from+m*(u-2*u*u+u*u*u)+gap*(3*u*u-2*u*u*u),(m*(1-4*u+3*u*u)+gap*6*(u-u*u))/duration];
 }
 function seek(next){
   if(next===target)return;
   // 接著目前的速度往下走。連續換片時不會每片都從靜止重新起步，滾得越急跑得越快。
   const now=performance.now(),v=travel(now)[1];
   from=position=travel(now)[0];target=next;started=now;
   const gap=target-from;
   duration=PICK_TIME*(1+.12*Math.min(3,Math.max(0,Math.abs(gap)-1)));
   // 原速度已經夠快時縮短時間，避免衝過頭再退回來。
   if(v*gap>0)duration=Math.min(duration,2.8*gap/v);
   speed=v;
   dispatchEvent(new Event("scorechange"));
 }
 const move=n=>seek(target+n);
 Promise.all(['CircleTC','"AB Fill"','"AB Icons"'].map(f=>document.fonts.load('420 18px '+f,'選片←'))).finally(rehearse);
 addEventListener('wheel',e=>{
   if(album.busy||e.ctrlKey||e.target.closest('button,input,[data-backstage],dialog'))return;
   const time=performance.now(),v=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
   if(!v)return;
   const sign=Math.sign(v);
   if(time-wheelTime>155||sign!==dir){
     // 換片途中盒子會從游標下移開。游標沒動就當作還在盒子上，避免突然變成捲頁。
     const held=inside&&time-started<duration+350&&Math.hypot(e.clientX-spot[0],e.clientY-spot[1])<30;
     inside=held||inRing(e.clientX,e.clientY);spot=[e.clientX,e.clientY];
     acc=0;quota=26;peak=0;
   }
   wheelTime=time;dir=sign;
   if(!inside||!enabled)return;
   e.preventDefault();
   const push=Math.abs(v)*(e.deltaMode===1?33:e.deltaMode===2?innerHeight:1);
   peak=Math.max(peak,push);
   // 滑鼠滾輪一格換一片。觸控板放手後的餘速只收尾，不再換片。
   if(e.deltaMode===1||push>=30&&e.wheelDelta%120===0)acc=quota;else if(push>.45*peak||acc<quota&&quota===26)acc+=push;
   if(acc<quota)return;
   acc=0;quota=PICK_GLIDE;
   if(Math.abs(target+sign-travel(time)[0])<=PICK_AHEAD)move(sign);
 },{capture:true,passive:false});
 addEventListener('keydown',e=>{
   if(album.busy)return;
   if(enabled&&e.key==='Enter'&&!e.repeat&&!e.target.closest('button,input,select,textarea,dialog,a')){
     e.preventDefault();choose(last);return;
   }
   if(!enabled||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea,dialog')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();if(!e.repeat)move(e.key==='ArrowRight'?1:-1);
 },true);
 addEventListener('touchstart',e=>{
   const p=e.touches[0];gesture=!e.target.closest("[data-backstage]")&&e.touches.length===1&&inRing(p.clientX,p.clientY)?{x:p.clientX,y:p.clientY}:null;
 },{passive:true});
 addEventListener('touchmove',e=>{
   if(!gesture||e.touches.length!==1)return;
   const p=e.touches[0],dx=gesture.x-p.clientX,dy=p.clientY-gesture.y;
   if(!gesture.axis&&Math.max(Math.abs(dx),Math.abs(dy))>6)gesture.axis=Math.abs(dx)>Math.abs(dy)?'x':'y';
   if(gesture.axis!=='x')return;
   if(e.cancelable)e.preventDefault();
   if(Math.abs(dx)>32&&!gesture.moved){move(Math.sign(dx));gesture.moved=true}
 },{passive:false});
 function hide(){enabled=false;if(warming<0)box.hidden=true;document.getElementById('disc-title').hidden=true;drawn='';last=-1}
 return {hide,present:album.present,theatre:album.theatre,get busy(){return album.busy},update(t,n,now){
   enabled=t>=86.94&&!MeadowScore.editing;
   const framing=MeadowScore.composing;
   acts.inert=shelf.inert=!enabled;
   // 工作室的出片列有固定片名，預覽回到原始順序，離開時仍保留觀眾的選片。
   const editing=MeadowScore.editing&&!framing;
   if(t<84.65){hide();position=from=target;speed=0;return editing?0:position}
   // 起步先讓主片沿鍵盤前緣繞出，再從電腦後方補位。
   position=travel(now)[0];
   const phase=editing?0:framing?position+SelectionFrame.step:position;
   const i=(Math.round(phase)%6+6)%6;
   if(i!==last){
     last=i;born=now;
     // 停在這一片、頁面也停穩了，才備它的內頁與紙雕。鏡頭還在走時不做事，免得頓。
     clearTimeout(resting);let seat=-1;
     const settle=()=>{const y=HomeScroll.top();if(Math.abs(y-seat)>.5){seat=y;resting=setTimeout(settle,240)}else album.prepare?.(last)};
     resting=setTimeout(settle,420);
     const g=GameArchive.games[i];
     rows.forEach((b,j)=>j===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
     code.textContent='0'+(i+1)+' / 06　　'+g.year;
     title.textContent=g.title;
     chars=[];
     copy.replaceChildren(...Phrases(g.appeal,t=>Array.from(t,ch=>{const el=document.createElement('span');el.textContent=ch;chars.push(el);return el})));
   }
   const k=ease(85.8,88.15,t),read=low.matches?1:Math.min(k,ease(0,900,now-born));
   const state=[innerWidth,innerHeight,i,k,read,LightInk.value].join('/');
   if(state!==drawn){
     drawn=state;box.hidden=false;box.style.setProperty('--in',k);
     chars.forEach((s,j)=>s.style.opacity=.24+.76*ease(j,j+1,read*chars.length));
     // 電腦版片名放大到左上角當刊頭，左緣和頁首商標對齊。
     const w=n?Math.min(.45,(i===4?.17:.32)*innerHeight/innerWidth):Math.min(i===4?.222:.4,(i===4?.4:.72)*innerHeight/innerWidth);
     const edge=Math.min(70,Math.max(20,.0335*innerWidth))/innerWidth;
     document.getElementById('disc-title').hidden=false;
     // 手機的片名疊在說明上方，跟著說明的高度走，矮螢幕才不會蓋到字。
     const y=n?100*(words.offsetTop-.2*w*innerWidth-8)/innerHeight-50:-29;
     discTitle(names[i],w,100*(edge+w/2-.5),y,low.matches?1:k);
   }
   return phase;
 }};
}
