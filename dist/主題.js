// 夜間（深藍終端）與正午（白底黑字）兩套主題。按控制列的太陽切換，會記住上次的選擇。
// 白話說，背景、光束、字符牆與大標各是一張畫，正午時整張反相再校色；電腦換成白棚的燈，發光特效改用深色墨。
(()=>{
 const KEY='after-bell-theme',root=document.documentElement,button=document.getElementById('theme');
 const asked=new URLSearchParams(location.search).get('theme');
 let saved='';try{saved=localStorage.getItem(KEY)||''}catch{}
 let noon=(asked||saved)==='noon';
 function dress(){
  root.classList.toggle('noon',noon);LightInk.set(noon);
  if(button){button.setAttribute('aria-pressed',noon);button.title=noon?'換回夜間主題':'換成正午主題'}
  dispatchEvent(new Event('themechange'));dispatchEvent(new Event('scorechange'));
 }
 // 新主題從按鈕的位置像開窗一樣擴開（導航.js）。
 function toggle(){
  if(PageTurn.busy)return;
  noon=!noon;try{localStorage.setItem(KEY,noon?'noon':'night')}catch{}
  PageTurn.openFrom(button,dress);
 }
 button?.addEventListener('click',toggle);
 // 點醒電腦、可以往下捲之後才出現，和旁邊的聲音鍵同時。
 const music=document.getElementById('music-sound');
 if(button&&music){const sync=()=>{button.hidden=music.hidden};new MutationObserver(sync).observe(music,{attributes:true,attributeFilter:['hidden']});sync()}
 window.Theme={get noon(){return noon},set(on){noon=!!on;dress()},toggle};
 dress();
})();
