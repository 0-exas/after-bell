"use strict";
const Arcade = (() => {
  const byId = id => document.getElementById(id);
  const canvas = byId("screen"), ctx = canvas.getContext("2d");
  const held = new Set(), taps = new Set(), registry = {};
  let original;
  let game, entry, phase = "intro", previous = null, lastTime = 0;
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  function rect(color,x,y,w,h) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));
  }
  function pixels(pattern, palette, x, y, s = 1, flip = false) {
    pattern.forEach((row,r) => {
      for(let i=0;i<row.length;i++){
        const color=palette[row[i]];
        if(color) rect(color,x+(flip ? row.length-1-i : i)*s,y+r*s,s,s);
      }
    });
  }
  function line(color,x0,y0,x1,y1,thickness=1){
    const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);
    for(let i=0;i<=n;i++) rect(color,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,thickness,thickness);
  }
  function register(key, config){registry[key]=config;}
  function press(key){if(!held.has(key)) taps.add(key);held.add(key);}
  function release(key){held.delete(key);}
  function clearInput(){held.clear(); taps.clear();document.querySelectorAll(".held").forEach(el=>el.classList.remove("held"));}
  function status(text){if(byId("score").textContent!==text) byId("score").textContent=text;}
  function panel(title,copy,button){
    byId("message").textContent=title; byId("help").textContent=copy;byId("start").textContent=button;
    byId("overlay").hidden=false;
  }
  function end(won,copy){
    if(phase!=="playing") return;phase="over";clearInput();
    panel(won?"挑戰完成":"這局結束",copy,"再玩一局");
    if(!original) window.Album?.unlock();
    byId("start").focus({preventScroll:true});sync();
  }
  function start(){
    if(!original) window.Album?.reset();
    game=entry.create(original?.game);game.draw?.();
    play();
  }
  function play(){
    clearInput();phase="playing";byId("overlay").hidden=true;previous=null;
    if(game.focus) game.focus(); else if(window.Album)canvas.focus({preventScroll:true});else byId("reset").blur();
    sync();
  }
  // 暫停只用在正式遊戲室。故事試做時原局本來就停著，不另外暫停。
  function pause(){
    if(phase!=="playing"||!window.Album||original)return;
    phase="paused";clearInput();
    panel("暫停中","這一局停在這裡。按「繼續」或 P 接著玩。","繼續");
    byId("start").focus({preventScroll:true});sync();
  }
  function go(){phase==="paused"?play():start();}
  function sync(){
    const btn=byId("pause");btn.disabled=!!original||!["playing","paused"].includes(phase);
    btn.textContent=phase==="paused"?"繼續":"暫停";
  }
  function tick(now){
    const dt=previous===null?0:Math.min((now-previous)/1000,0.04);
    previous=now; lastTime+=dt;
    if(phase==="playing" && !window.Album?.paused){game.update?.(dt);game.draw?.();}
    taps.clear();requestAnimationFrame(tick);
  }
  function leave(){
    if(parent!==window) parent.postMessage("shaft-close","*");
    else if(history.length>1) history.back();
    else location.href="../../../遊戲展場.html";
  }
  function controls(){
    byId("pad").replaceChildren();
    byId("instructions").textContent=entry.keys;
    for(const [code,label] of entry.buttons){
      const btn=document.createElement("button");btn.type="button";btn.textContent=label;
      btn.addEventListener("pointerdown",e=>{
        if(phase!=="playing") return;e.preventDefault();btn.setPointerCapture(e.pointerId);btn.classList.add("held");press(code);
      });
      const up=()=>{release(code);btn.classList.remove("held");};
      btn.addEventListener("pointerup",up);btn.addEventListener("pointercancel",up);btn.addEventListener("lostpointercapture",up);
      btn.addEventListener("click",event=>{if(event.detail===0 && phase==="playing"){taps.add(code);}});
      byId("pad").append(btn);
    }
  }
  // 原局與試玩各持有自己的狀態。切換時只讓畫面上的那一局收到輸入和時間。
  function experiment(other){
    if(original) return;
    original={game,phase,entry,score:byId('score').textContent,
      panel:['message','help','start'].map(id=>byId(id).textContent)};
    entry=other||entry;
    controls(); start();
  }
  function resume(){
    if(!original)return;
    clearInput();
    ({game,phase,entry}=original);
    const saved=original; original=null;
    controls(); game.restore?.(); game.draw?.();status(saved.score);
    byId('overlay').hidden=phase==='playing';
    if(phase!=='playing') {panel(...saved.panel);byId('start').focus({preventScroll:true});}
    else game.focus?.();
    previous=null;sync();
  }
  async function init(){
    const key=new URLSearchParams(location.search).get("game")||"gold";
    if(window.Album)await Album.init(key);
    entry=registry[key]||registry.gold;
    byId("edition").textContent=Arcade.edition;
    byId("title").textContent=entry.name; document.title=entry.name;
    controls();
    byId("exit").onclick=leave;byId("reset").onclick=start;byId("start").onclick=go;
    byId("pause").hidden=!window.Album;byId("pause").onclick=()=>phase==="paused"?play():pause();sync();
    game=entry.create();game.draw?.();panel(entry.name,entry.goal,"開始遊戲");
    byId("start").focus({preventScroll:true});
    if(window.Album)parent.postMessage('album-ready','*');
    document.addEventListener("keydown", e=>{
      if(window.Album?.key(e))return;
      if(e.code==="Escape"){e.preventDefault();leave();return;}
      if(e.code==="KeyP"&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!original&&["playing","paused"].includes(phase)){phase==="paused"?play():pause();return;}
      if(window.Album&&e.target.closest('button:not(#minefield button)')&&['Space','Enter'].includes(e.code))return;
      if(phase!=="playing" && ["Enter","Space"].includes(e.code)){if(e.target.closest("button") && e.target!==byId("start")) return;e.preventDefault();if(!e.repeat) go();return;}
      if(phase!=="playing" || !entry.input.includes(e.code)) return;
      if(e.target.closest("button:not(#minefield button)") && ["Enter","Space"].includes(e.code)) return;
      e.preventDefault();if(!e.repeat) press(e.code);
    });
    document.addEventListener("keyup",e=>release(e.code));
    window.addEventListener("blur",clearInput);
    document.addEventListener("visibilitychange",()=>{previous=null;clearInput();if(document.hidden)pause();});
    requestAnimationFrame(tick);
  }
  document.addEventListener("DOMContentLoaded",init);
  return {register,ctx,canvas,rect,pixels,line,clamp,held,taps,status,end,experiment,resume,clearInput,
    get edition(){return entry?.edition??"本站原創玩法致敬"},
    get current(){return game},get playing(){return phase==="playing" && !window.Album?.paused;},get time(){return lastTime;}};
})();
