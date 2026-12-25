// 開機後不知道要往下滑的人，畫面下緣中央會浮出一行小字，上方一枚小箭頭朝手勢的方向輕輕動。
// 頁首停著沒滑，出現一次。滑了一下就停在半路，再提醒「還沒完」。看完電腦課代表已經會了，之後不再出現。
// 手機寫手指的方向（往上滑），電腦寫滾輪的方向（往下捲）。手一動，字就退場。
const SCROLL_HINT={
  cover:1.4,     // 頁首停幾秒後出現
  pause:3,       // 半路停幾秒後出現
  keys:7,        // 從百分之幾起鍵盤佔滿下緣，寬螢幕的字改放到方塊右側的空處
  learned:28,    // 捲過百分之幾就不再提醒，28 是電腦課滿行消掉的地方
  touch:{cover:'SWIPE UP',pause:'KEEP SWIPING',arrow:'↑'},
  wheel:{cover:'SCROLL',pause:'KEEP SCROLLING',arrow:'↓'}
};
(()=>{
'use strict';
const root=document.getElementById('scroll-hint');
if(!root)return;
const [arrow,label]=root.children,coarse=matchMedia('(hover:none) and (pointer:coarse)');
let last=-1,since=0,learned=false,shown=false;
function show(on,cover,keys){
  if(on===shown)return;
  shown=on;
  if(on){
    const touch=coarse.matches||window.Quality?.phone,words=touch?SCROLL_HINT.touch:SCROLL_HINT.wheel;
    arrow.textContent=words.arrow;label.textContent=cover?words.cover:words.pause;
    root.dataset.to=touch?'up':'down';
    root.classList.toggle('over-keys',keys);
  }
  root.classList.toggle('on',on);
}
// 由捲動時間軸每格呼叫。time 是捲到百分之幾，ready 是已開機、可以捲。
function frame(now,time,ready){
  if(!ready||Math.abs(time-last)>.01){last=ready?time:-1;since=now;}
  if(time>=SCROLL_HINT.learned)learned=true;
  const cover=time<=1,wait=(cover?SCROLL_HINT.cover:SCROLL_HINT.pause)*1000;
  show(ready&&(cover||!learned)&&now-since>=wait,cover,time>=SCROLL_HINT.keys);
}
window.ScrollHint={frame,config:SCROLL_HINT};
})();
