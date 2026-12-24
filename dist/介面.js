// 點擊回應：可按的東西被按下時，從指尖迸出八顆金色像素。
// 構想來自 React Bits 的 Click Spark（MIT＋Commons Clause），改成本站的圓角像素與金色，以瀏覽器動畫重寫，沒有每格運算。
// 後台、遊戲操作鍵與踩地雷棋盤不套用，避免干擾調整和遊玩。
(()=>{
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  const skip='[data-backstage],#archive,#pad,#minefield,#wake-pc';
  document.addEventListener('click',e=>{
    const el=e.target.closest?.('button,a');
    if(!el||calm.matches||el.disabled||el.closest(skip))return;
    const box=el.getBoundingClientRect(),byKey=!e.detail;
    const x=byKey?box.left+box.width/2:e.clientX,y=byKey?box.top+box.height/2:e.clientY;
    const host=el.closest('dialog')||document.body;
    for(let i=0;i<8;i++){
      const dot=document.createElement('i'),a=Math.PI*i/4+.2,near=13,far=34+i%2*13;
      dot.className='ui-spark';dot.setAttribute('aria-hidden','true');host.append(dot);
      const at=(r,s,t)=>`translate(${x-3+Math.cos(a)*r}px,${y-3+Math.sin(a)*r}px) rotate(${t}deg) scale(${s})`;
      dot.animate([{transform:at(near,1.25,0),opacity:1},{transform:at(far*.8,1,40),opacity:1,offset:.45},{transform:at(far,.2,70),opacity:0}],
        {duration:430,easing:'cubic-bezier(.12,.7,.25,1)',fill:'both'}).onfinish=()=>dot.remove();
    }
  },true);
})();
// 介紹文字以逗號、句號為單位換行，詞不會被拆成兩半。放不下整句時才在句中換行。選片和開盒共用。
window.Phrases=(text,inside=t=>[t])=>text.match(/[^，。]+[，。」]*/g).map(t=>{const el=document.createElement('span');el.className='phrase';el.append(...inside(t));return el});
