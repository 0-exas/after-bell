(() => {
 // 動作照 75% 第一盒出屏、79.8% 末盒離屏、87% 選片就位來編排。
 // 使用者在「出片路線」改這三個時刻，中間的鏡位、收隊與螢幕反應跟著伸縮。
 const BEAT=window.FLIGHT_BEAT=[75,79.8,87],[LAUNCH,CLEAR,REST]=BEAT,FROM=63;
 let doc,marks;
 function moments(){
   if(doc!==MeadowScore.document){
     doc=MeadowScore.document;
     marks=[FROM,...doc.tracks.find(tr=>tr.kind==='flight').keys.map(k=>k.t)];
   }
   return marks;
 }
 // 頁面百分比換成編排時的百分比。
 window.flightBeat=p=>{
   if(p<=FROM)return p;
   const at=moments(),to=[FROM,...BEAT];
   if(p>=at[3])return p-at[3]+REST;
   let i=0;while(p>at[i+1])i++;
   return at[i]===to[i]&&at[i+1]===to[i+1]?p:to[i]+(p-at[i])*(to[i+1]-to[i])/(at[i+1]-at[i]);
 };
 // 編排百分比換成演出進度。跟隨能量前緣進出慢速段，兩端速度連續。
 const progress=window.flightProgress=p=>{
   if(p<=50||p>=REST)return p;
   if(p>=LAUNCH)return 68+(p-LAUNCH)*19/(REST-LAUNCH);
   if(p>=65)return 55+(p-65)*13/(LAUNCH-65);
   if(p<52.5)return p-.16*(p-50)**2;
   if(p>62.5)return p-10+.16*(65-p)**2;
   return 51.5+.2*(p-52.5);
 };
 window.relayTime=p=>progress(flightBeat(p));
 // 末盒離開玻璃的那一刻，機身與六盒一起開始展開。
 window.FLIGHT_SPREAD=progress(CLEAR);
})();
