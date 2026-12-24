// 背景音樂：首頁一首，六款遊戲各一首。所有音樂的播放、交接與音量都只在這裡。
// 開關仍是控制列的喇叭，由電腦的電源狀態決定（試映互動.js），這裡只聽它的結果。
// 白話說，首頁和遊戲是兩個房間。鏡頭穿進螢幕時，一邊的聲音變遠，另一邊變近，沒有人去按停止鍵。
(()=>{
'use strict';
// 可調的值。後台工作室「音樂」調過並存回專案後，以 草丘分鏡.js 裡的為準。
const MUSIC={
 volume:.085, // 整體音量，0～1
 insert:.55,  // 放入光碟時，首頁音樂剩幾成
 far:.28,     // 螢幕剛亮、鏡頭還沒推進時，遊戲音樂有幾成
 pause:.35,   // 暫停時剩幾成
 over:.55,    // 遊戲結束時剩幾成
 found:.45,   // 找到典故時讓出幾成的位置給音效
 back:2,      // 返回選片時，首頁音樂幾秒回滿
 loop:3,      // 首頁音樂循環時，結尾和開頭重疊幾秒
 // gain 是這首的音量倍數，tail 是檔案最後幾秒不要（通常是淡出後的空白）。工作室可以自動量。
 // next 是放到第幾秒時從頭接下一輪，前一輪的尾音繼續響完。六首的 next 都對準拍子，
 // 由 設計素材/遊戲音樂/處理音樂.py 算出。沒有 next 的就用 loop 交疊。
 tracks:{
  home:{file:'Soft_Interface.mp3',gain:1,tail:.5},
  shaft:{file:'小朋友下樓梯.mp3',gain:1.48,tail:0,next:138.0},
  gold:{file:'黃金礦工.mp3',gain:1.48,tail:0,next:127.06},
  tower:{file:'冰塔跳躍.mp3',gain:1.48,tail:0,next:130.0},
  mines:{file:'踩地雷.mp3',gain:1.48,tail:0,next:142.702},
  volley:{file:'皮卡丘打排球.mp3',gain:1.48,tail:0,next:134.114},
  dad:{file:'狂扁小朋友.mp3',gain:1.48,tail:0,next:135.652}
 }
};
const origin=JSON.parse(JSON.stringify(MUSIC));
function adopt(from){for(const k in from)if(k in MUSIC&&k!=='tracks')MUSIC[k]=from[k];for(const k in from.tracks)if(MUSIC.tracks[k])Object.assign(MUSIC.tracks[k],from.tracks[k])}
adopt(window.Home?.settings('music','after-bell-music')||{});

// 每個場景的首頁音量、遊戲音量與各自的秒數。進出的秒數直接讀放映機，改運鏡時聲音會跟著改。
const reel=(name,fallback)=>(typeof REEL_TIME==='undefined'?fallback:REEL_TIME[name])/1000;
const SCENES={
 home:()=>[1,1.6,0,.9],
 insert:()=>[MUSIC.insert,1.1,0,.9],
 light:()=>[MUSIC.insert*.6,reel('light',620),MUSIC.far,reel('light',620)],
 dive:()=>[0,reel('dive',1750)*.8,1,reel('dive',1750)],
 play:()=>[0,.9,1,.9],
 pause:()=>[0,.9,MUSIC.pause,.5],
 over:()=>[0,.9,MUSIC.over,.9],
 leave:()=>[1,MUSIC.back,0,reel('surface',1150)]
};

// 從網址開啟走混音器，iPhone 只有這條路能改音量。直接開檔時混音器會被瀏覽器消音，改用播放器自己的音量。
const mixer=location.protocol!=='file:'&&!!window.AudioContext;
const clampGain=x=>Math.min(3,Math.max(.2,x)),smooth=x=>x*x*(3-2*x),clamp=x=>Math.min(1,Math.max(0,x));
let ctx,master,bus,home,rooms=[],on=false,built=false,blocked=false,scene='home',since=0,key='',wantedAt=0,timer,dipTimer,hideTimer;
function context(){try{return ctx??=new AudioContext()}catch{return null}}
const clock=()=>mixer&&ctx?ctx.currentTime:performance.now()/1000;

// 一條會平順移動的音量。中途改變主意時，從當下的位置接著走，不會跳。
class Fader{
 constructor(value,node){this.from=this.goal=value;this.at=0;this.span=0;this.param=node?.gain;if(node)node.gain.value=value}
 now(t=clock()){const u=this.span?clamp((t-this.at)/this.span):1;return this.from+(this.goal-this.from)*(this.equal?this.goal>this.from?Math.sin(u*Math.PI/2):1-Math.cos(u*Math.PI/2):smooth(u))}
 get moving(){return this.span>0&&clock()<this.at+this.span}
 to(goal,span=0){
  if(goal===this.goal&&(this.moving||this.now()===goal))return;
  const t=clock(),start=this.now(t);Object.assign(this,{from:start,goal,at:t,span});
  const p=this.param;if(!p)return;
  p.cancelScheduledValues(t);p.setValueAtTime(start,t);
  if(!span)p.setValueAtTime(goal,t);else for(let i=1;i<=24;i++)p.linearRampToValueAtTime(this.now(t+span*i/24),t+span*i/24);
 }
}
const gainTo=out=>{const g=mixer&&ctx?ctx.createGain():null;g?.connect(out);return g};

// 一個房間放一首歌，兩台播放器輪流接，循環時結尾和開頭才能重疊。
class Room{
 constructor(level=0){
  this.key='';this.live=this.failed=false;
  this.trim=gainTo(bus.node);const out=gainTo(this.trim);this.level=new Fader(level,out);
  this.decks=[0,1].map(()=>{
   const el=new Audio(),g=gainTo(out),fade=new Fader(1,g),deck={el,fade,busy:false};fade.equal=true;el.preload='none';
   if(g)ctx.createMediaElementSource(el).connect(g);
   el.addEventListener('playing',()=>{if(deck===this.deck&&!this.live){this.live=true;settle(1.4)}});
   el.addEventListener('error',()=>{if(el.getAttribute('src')){this.failed=true;this.live=false;settle(1.4)}});
   el.addEventListener('ended',()=>{if(deck===this.deck)this.turn()});
   return deck;
  });
  this.deck=this.decks[0];
 }
 get track(){return MUSIC.tracks[this.key]}
 // 放到第幾秒要接下一輪。
 get join(){const {next,tail}=this.track;return next||this.deck.el.duration-tail-MUSIC.loop}
 get other(){return this.decks[this.deck===this.decks[0]?1:0]}
 get playing(){return this.decks.some(d=>!d.el.paused)}
 load(k){
  if(this.key===k&&!this.failed)return;
  this.stop();this.key=k;this.live=this.failed=false;this.fresh=true;
  for(const d of this.decks){d.el.removeAttribute('src');d.ready=false}
  this.fill(this.deck);this.retrim();
 }
 fill(d){if(d.ready)return;d.ready=true;d.el.preload='auto';d.el.src='dist/音樂/'+encodeURIComponent(this.track.file)}
 retrim(){if(this.trim&&this.track)this.trim.gain.setTargetAtTime(this.track.gain,clock(),.03)}
 play(d=this.deck){
  if(d.busy||!d.el.paused||this.failed)return;
  if(!mixer){d.el.volume=0;if(d.el.volume>.1)return} // 改不了音量的裝置寧可安靜，不用原音量嚇人
  if(this.fresh&&d===this.deck){this.fresh=false;d.fade.to(1);if(d.el.currentTime)d.el.currentTime=0}
  d.busy=true;
  d.el.play().then(()=>{blocked=false},e=>{if(e.name!=='NotAllowedError')return;blocked=true;const b=document.getElementById('music-sound');if(b)b.title='背景音樂未播放，點擊重試'}).finally(()=>{d.busy=false;beat()});
 }
 stop(){for(const d of this.decks)d.el.pause()}
 // 兩台播放器交棒：新的從頭開始，舊的把尾音放完。
 turn(){
  const old=this.deck,next=this.other;this.fill(next);this.deck=next;
  if(next.el.currentTime)next.el.currentTime=0;
  if(this.track.next)next.fade.to(1);else{next.fade.to(0);next.fade.to(1,MUSIC.loop);old.fade.to(0,MUSIC.loop)}this.play(next);
 }
 step(want,t){
  const {el}=this.deck,left=this.left=this.join-el.currentTime;
  if(want){if(!blocked)this.play()} // 被瀏覽器擋下就等下一次點擊（retry），馬上重試會無限循環，整頁卡住
  else if(this.playing&&this.level.goal===0&&!this.level.moving){this.stop();if(this!==home){this.fresh=true;this.live=false}}
  if(!el.paused&&this.join>MUSIC.loop){if(left<14)this.fill(this.other);if(left<=.004)this.turn()}
  const old=this.other;if(!old.el.paused&&old.fade.goal===0&&!old.fade.moving)old.el.pause();
  if(!mixer)for(const d of this.decks)if(!d.el.paused)d.el.volume=clamp(master.now(t)*bus.now(t)*this.track.gain*this.level.now(t)*d.fade.now(t));
 }
}
function build(){
 if(built)return true;
 if(mixer&&!context())return false;
 const m=mixer?ctx.createGain():null;m?.connect(ctx.destination);master=new Fader(0,m);
 const b=gainTo(m);bus=new Fader(1,b);bus.node=b;
 home=new Room(1);rooms=[home,new Room(),new Room()];return built=true;
}
const audible=()=>on&&!document.hidden;
const game=()=>key?rooms.find(r=>r!==home&&r.key===key):null;

// 依照場景決定每個房間該多大聲。遊戲的檔案沒放、還在下載或失敗時，首頁音樂先留著，不會變成一片安靜。
function settle(least=0){
 if(!built)return;
 const [h,hs,g,gs]=SCENES[scene](),room=game(),late=performance.now()-since>300?least:0;
 const ready=room?.live&&!room.failed,stay=g>0&&!ready&&(!room||room.failed||home.playing&&home.level.now()>0||performance.now()-wantedAt>2500);
 home.level.to(stay?Math.max(h,g):h,Math.max(hs,late));
 // 靜音時離開遊戲，下次進去一樣從頭放。
 if(!g)for(const r of rooms)if(r!==home&&!r.playing){r.live=false;r.fresh=true}
 for(const r of rooms)if(r!==home)r.level.to(r===room&&ready?g:0,Math.max(gs,late));
 beat();
}
function beat(){
 clearTimeout(timer);if(!built)return;
 const t=clock(),go=audible(),needed=SCENES[scene]()[2]>0,room=game();
 if(go||master.moving){
  if(go&&needed&&room&&!room.live&&!room.failed&&performance.now()-wantedAt>2500&&home.level.goal===0)return wantedAt-=1e6,settle(1.4);
  for(const r of rooms)if(r.key)r.step(go&&(r===home?r.level.goal>0:r===room&&needed),t);
  // 快到接點時改成剛好那一刻醒來，下一輪才會落在拍子上。
  const near=Math.min(200,...rooms.filter(r=>r.playing&&r.left>0).map(r=>r.left*1000));
  timer=setTimeout(beat,!mixer&&(master.moving||bus.moving||rooms.some(r=>r.level.moving||r.decks.some(d=>d.fade.moving)))?Math.min(25,near):near);
 }
}
function power(span){
 if(!built)return;
 clearTimeout(hideTimer);
 if(audible()){
  if(mixer&&ctx.state!=='running')ctx.resume().catch(()=>{});
  blocked=false;home.load('home');wantedAt=performance.now();
  master.to(MUSIC.volume,span);settle();
 }else{
  master.to(0,span);beat();
  hideTimer=setTimeout(()=>{if(audible())return;rooms.forEach(r=>r.stop());if(document.hidden)ctx?.suspend().catch(()=>{})},span*1000+60);
 }
}
// 瀏覽器只准在觀眾按下的當下打開聲音，手機還要逐台播放器解鎖。之後每次點擊也順便檢查，來電或鎖螢幕後才接得回來。
let blessed=false;
function unlock(){
 if(!build())return;
 if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});
 if(blessed)return;blessed=true;
 home.load('home');for(const r of rooms)for(const d of r.decks)if(!(r===home&&d===r.deck))d.el.load();
 const {el}=home.deck;home.fresh=false;if(!mixer)el.volume=0;if(el.paused)el.play().then(()=>{if(!audible())el.pause()},()=>{});
}
function retry(){if(!on||!built||!blocked&&(!ctx||ctx.state==='running'))return;ctx?.resume().catch(()=>{});blocked=false;beat()}
for(const type of ['pointerup','keydown'])addEventListener(type,e=>{if(!e.target.closest?.('#music-sound,.volume-key'))retry()},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(on)power(document.hidden?.12:1.2)});
addEventListener('pageshow',e=>{if(on&&e.persisted)power(1.2)});
addEventListener('pagehide',()=>rooms.forEach(r=>r.stop()));

window.Music={settings:MUSIC,context,unlock,retry,
 // 喇叭開關。第一次開機慢慢出現，之後開關都比較快。
 set(value){value=!!value;if(value===on)return;on=value;if(on&&!build())return;power(on?blessed&&master.at?.8:1.8:.35)},
 get stuck(){return blocked},
 // 開盒讀說明時先備好那一首，放入光碟後就不用等。
 cue(k){
  if(!MUSIC.tracks[k]||!build())return;const other=key!==k;key=k;
  const r=game()||rooms.slice(1).sort((a,b)=>a.level.now()-b.level.now())[0];r.load(k);
  if(other){wantedAt=since=performance.now();settle()}
 },
 scene(name){if(!SCENES[name]||name===scene)return;const was=SCENES[scene]()[2];scene=name;since=performance.now();if(!was)wantedAt=since;settle()},
 // 重要音效出現時讓一點位置，再慢慢回來。
 duck(level=MUSIC.found,hold=1.1){if(!built||!on)return;clearTimeout(dipTimer);bus.to(level,.14);beat();dipTimer=setTimeout(()=>{bus.to(1,1.4);beat()},hold*1000)},
 refresh(){if(!built)return;rooms.forEach(r=>r.retrim());if(audible())master.to(MUSIC.volume,.08);settle()},
 peek:()=>({mixer,on,scene,key,blocked,state:ctx?.state,master:master?.now(),bus:bus?.now(),rooms:rooms.map(r=>({key:r.key,live:r.live,failed:r.failed,level:r.level.now(),decks:r.decks.map(d=>[d.el.paused?0:1,+d.el.currentTime.toFixed(2),+d.fade.now().toFixed(3),+d.el.volume.toFixed(4)])}))}),
 get rooms(){return rooms},get on(){return on},
 // 以下給工作室用。只存和預設不同的值，之後改預設才不會被舊存檔蓋住。
 changes(){const o={};for(const k in MUSIC)if(k!=='tracks'&&MUSIC[k]!==origin[k])o[k]=MUSIC[k];for(const k in MUSIC.tracks)for(const n in MUSIC.tracks[k])if(MUSIC.tracks[k][n]!==origin.tracks[k][n])((o.tracks??={})[k]??={})[n]=MUSIC.tracks[k][n];return o},
 reset(){adopt(JSON.parse(JSON.stringify(origin)))},
 // 量好的響度換成倍數，向首頁那首看齊。end 是音樂真正結束的秒數，後面的空白不播。
 balance(list,aim){const base=list.find(([k])=>k==='home')?.[1].level??aim;for(const [k,m] of list){
  const t=MUSIC.tracks[k],kept=t.next>0&&t.next<m.duration&&m.duration-t.next<8; // 換了別的音檔，原本對好的接點就不適用
  t.gain=k==='home'?1:+clampGain(10**((base-m.level)/20)).toFixed(2);if(kept)continue;
  if(t.next)t.next=0;t.tail=+Math.max(0,m.duration-m.end-MUSIC.loop).toFixed(1)}}
};
})();
