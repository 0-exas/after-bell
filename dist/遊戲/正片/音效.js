// 遊戲用的錄製音效：讀檔、解開、播放、收掉都在這裡。每款遊戲只說「現在發生了什麼」。
// 白話說，音檔包在 音效/ 資料夾的 .js 裡，雙擊 index.html 也讀得到。還沒備好或讀不到時回傳 null，遊戲就改用原本的電子音，不會沒聲音。
const SOUND={
 volume:.56,   // 錄製音效的整體大小。配樂調大調小時，這裡跟著調
 miner:'定案', // 黃金礦工。改成 '原本' 就全部換回電子音
 boom:'原本',  // 六款共用的重擊聲，'原本' 是電子音（使用者 261 選這個）。'甲'、'乙'、'丙' 是 音效/重擊-名稱.js
 bag:false,    // 黃金礦工的入袋聲（金塊、寶石、石頭）。使用者 261 說多餘，關掉。改成 true 就回來，音檔都還在
 fishBag:true, // 淹水那段的魚入袋。改成 false 就安靜
 ring:1        // 抓到金塊後的那幾顆音（水影），近處與連抓時留幾成。1 是照定案整顆播，0 是 259 的做法：近的、連抓的不響
};
const Clips=(()=>{
 const HERE=document.currentScript.src.replace(/[^/]*$/,'')+'音效/',banks={},turns={},voices=new Set(),mute=document.getElementById('music-sound');
 const silent={stop(){},end:0,silent:true};let ctx,out,open=true;
 const audible=()=>mute?.getAttribute('aria-pressed')==='true';
 function port(){ctx??=Music.context();if(!ctx)return null;if(ctx.state!=='running')ctx.resume().catch(()=>{});if(!out){out=ctx.createGain();out.connect(ctx.destination)}out.gain.value=SOUND.volume;return ctx}
 // 壓縮檔解開後前面可能多一小段空白，每種瀏覽器不同。用「第一次夠大聲的時刻」對回母檔，按下就響。
 const onset=b=>{const c=[...Array(b.numberOfChannels)].map((_,i)=>b.getChannelData(i)),n=b.length;let top=0,i=0;for(const d of c)for(let j=0;j<n;j++){const v=Math.abs(d[j]);if(v>top)top=v}top*=.1;while(i<n&&!c.some(d=>Math.abs(d[i])>top))i++;return i/b.sampleRate};
 const rest=()=>new Promise(r=>setTimeout(r,8));
 // 開盒讀說明時先備好。一次只解一段，不和模型、貼圖搶同一格。同一時間只留這一款和共用的重擊聲。
 function load(name){
  if(!name||name==='原本')return;for(const k in banks)if(k!==name&&!k.startsWith('重擊')&&!name.startsWith('重擊'))delete banks[k];
  if(banks[name])return;banks[name]={};const s=document.createElement('script');s.src=HERE+encodeURIComponent(name)+'.js';s.onerror=()=>delete banks[name];s.onload=()=>s.remove();document.head.append(s);
 }
 async function fill(name,data){
  const bank=banks[name];if(!bank||!(ctx??=Music.context()))return;
  for(const key in data){
   const list=[];for(const c of data[key]){
    await rest();if(banks[name]!==bank)return;
    try{const bin=atob(c.data),raw=new Uint8Array(bin.length);for(let i=0;i<raw.length;i++)raw[i]=bin.charCodeAt(i);const buffer=await ctx.decodeAudioData(raw.buffer);list.push({buffer,gain:c.gain,loop:c.loop,at:c.loop?0:Math.max(0,onset(buffer)-c.on)})}catch{}
   }
   if(list.length)bank[key]=list; // 一個聲音的幾種變化都到齊才開始用
  }
 }
 function start(bank,key,o){
  const list=banks[bank]?.[key];if(!list)return null;if(!open||!audible())return silent;if(!port())return null;
  const id=bank+key,c=list[turns[id]=((turns[id]??-1)+1)%list.length],n=ctx.createBufferSource(),g=ctx.createGain(),t=ctx.currentTime,level=c.gain*(o.gain??1);
  n.buffer=c.buffer;n.playbackRate.value=o.rate??1;n.connect(g).connect(out);
  const v={id,group:o.group,at:t,level,end:t+(c.loop?1e9:(c.buffer.duration-c.at)/(o.rate??1)),stop(tau=.05){if(v.cut)return;v.done=v.cut=true;const now=ctx.currentTime;g.gain.cancelScheduledValues(now);g.gain.setValueAtTime(v.now(now),now);g.gain.setTargetAtTime(0,now,tau);n.stop(now+tau*7);v.end=now+tau*7}};
  const wait=o.wait??0,rise=o.rise??0;v.now=x=>rise?level*Math.min(1,Math.max(0,(x-t-wait)/rise)):level;
  if(rise){g.gain.setValueAtTime(0,t);g.gain.setValueAtTime(0,t+wait);g.gain.linearRampToValueAtTime(level,t+wait+rise)}else g.gain.value=level;
  if(c.loop){n.loop=true;[n.loopStart,n.loopEnd]=c.loop;n.start(t+wait,c.loop[0]);
   // 機器慢慢停下來：一邊變小，一邊轉慢。
   v.settle=fade=>{if(v.done)return;v.done=true;const now=ctx.currentTime;g.gain.cancelScheduledValues(now);g.gain.setValueAtTime(v.now(now),now);g.gain.linearRampToValueAtTime(0,now+fade);n.playbackRate.setValueAtTime(1,now);n.playbackRate.linearRampToValueAtTime(.82,now+fade);n.stop(now+fade);v.end=now+fade;const from=v.now(now);v.now=x=>from*Math.max(0,1-(x-now)/fade)};
  }else n.start(t+wait,c.at);
  voices.add(v);n.onended=()=>{voices.delete(v);n.disconnect();g.disconnect()};return v;
 }
 // 同一刻重複觸發只響一次。most 是同一個聲音最多疊幾次，超過時最舊的先退。
 function play(bank,key,o={}){
  const id=bank+key,now=ctx?.currentTime??0,mine=[...voices].filter(v=>v.id===id&&!v.done);
  if(mine.some(v=>now-v.at<.04))return silent;mine.slice(0,Math.max(0,mine.length-(o.most??2)+1)).forEach(v=>v.stop(o.yield??.06));
  return start(bank,key,o);
 }
 const quiet=(tau=.05,group)=>voices.forEach(v=>{if(!group||v.group===group)v.stop(tau)});
 if(mute)new MutationObserver(()=>{if(!audible())quiet(.06)}).observe(mute,{attributes:true,attributeFilter:['aria-pressed']});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet(.02)});
 return {load,fill,play,loop:(bank,key,o)=>start(bank,key,o),quiet,
  // 離開遊戲時鏡頭還在退，遊戲多跑一秒。門關上後不再發出新的聲音，下次進去才打開。
  open(){open=true},close(tau=.12){open=false;quiet(tau)},ready:(bank,key)=>!!banks[bank]?.[key],get out(){port();return out},get voices(){return [...voices]}};
})();
