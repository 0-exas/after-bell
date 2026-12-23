(() => {
'use strict';
function createMeadowBreeze(button,settings){
  const pixels=button.querySelector('canvas').getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let ctx,source,started=false,gain,lowpass,timer,stopTimer,enabled=true,clock=0,lastTime=0,cued=false;
  function paint(gust=0){
    pixels.save();pixels.scale(2,2);pixels.clearRect(0,0,24,20);
    pixels.strokeStyle='#ffffff';pixels.lineWidth=1.65;pixels.lineJoin='round';pixels.lineCap='round';
    pixels.beginPath();pixels.moveTo(3,8);pixels.lineTo(6,8);pixels.lineTo(11,4);
    pixels.lineTo(11,16);pixels.lineTo(6,12);pixels.lineTo(3,12);pixels.closePath();pixels.stroke();
    if(enabled){
      for(const radius of [5,8]){pixels.globalAlpha=radius===5?1:.45+.45*gust;
        pixels.beginPath();pixels.arc(10,10,radius,-.66,.66);pixels.stroke();}
    }else{pixels.beginPath();pixels.moveTo(15,8);pixels.lineTo(19,12);pixels.moveTo(19,8);pixels.lineTo(15,12);pixels.stroke();}
    pixels.restore();
  }
  function prepare(){
    ctx=new AudioContext();
    const rate=ctx.sampleRate,length=rate*9,overlap=Math.floor(rate*.25);
    const buffer=ctx.createBuffer(1,length,rate),samples=buffer.getChannelData(0);
    const random=window.MeadowWorld.random(200508);
    let slow=0,fast=0;
    for(let i=0;i<length+overlap;i++){
      const white=random()*2-1;
      slow=.985*slow+.015*white;fast=.82*fast+.18*white;
      const signal=slow*2.1+fast*.72;
      if(i<length)samples[i]=signal;
      else{
        const j=i-length, mix=j/overlap;
        samples[j]=signal*(1-mix)+samples[j]*mix;
      }
    }
    source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
    const rumble=ctx.createBiquadFilter();rumble.type='highpass';rumble.frequency.value=105;rumble.Q.value=.55;
    lowpass=ctx.createBiquadFilter();lowpass.type='lowpass';lowpass.frequency.value=1100;lowpass.Q.value=.55;
    gain=ctx.createGain();gain.gain.value=0;
    source.connect(rumble).connect(lowpass).connect(gain).connect(ctx.destination);

  }
  function update(){
    const now=ctx.currentTime, speed=settings.wind;
    clock+=(now-lastTime)*speed;lastTime=now;
    const gust=.50+.27*Math.sin(clock*.57)+.16*Math.sin(clock*1.13+.7)+.07*Math.sin(clock*1.79);
    const strength=Math.min(1.45,speed);
    gain.gain.setTargetAtTime((cued?strength:0)*(.095+.105*gust),now,.25);
    lowpass.frequency.setTargetAtTime(820+gust*630,now,.5);
    paint((reduced.matches || speed===0) ? .5 : gust);
  }
  function sync(){
    button.setAttribute('aria-pressed',String(enabled));
    button.title=enabled?'關閉微風聲':'開啟微風聲';paint();
  }
  function stop(){
    enabled=false;clearInterval(timer);clearTimeout(stopTimer);sync();
    if(!ctx)return;
    gain.gain.setTargetAtTime(0,ctx.currentTime,.045);
    stopTimer=setTimeout(()=>{if(!enabled)ctx.suspend().catch(()=>{});},300);
  }
  async function start(){
    clearTimeout(stopTimer);
    try{
      if(!ctx)prepare();
      if(!started){source.start();started=true;}
      sync();await ctx.resume();
      if(!enabled)return;
      clearInterval(timer);lastTime=ctx.currentTime;update();timer=setInterval(update,130);
    }catch{stop();button.title='無法播放微風聲，點擊重試';}
  }
  button.onclick=()=>{if(enabled)stop();else{enabled=true;start();}};
  function unlock(event){
    if(!button.hidden && !document.body.classList.contains('waiting-for-portal') && enabled && (!ctx || ctx.state==='suspended') && !button.contains(event.target))start();
  }
  document.addEventListener('click',unlock);
  document.addEventListener('keydown',unlock);
  document.addEventListener('visibilitychange',()=>{if(document.hidden && enabled)stop();});
  window.addEventListener('pagehide',stop);
  sync();
  // 提前建好音訊與風聲取樣，播放仍需觀眾操作。
  return {prime(){if(enabled&&!ctx)prepare();},unlock(){if(enabled)start();},show(visible){
    button.hidden=!visible;
    if(visible && enabled && !ctx && !document.body.classList.contains('waiting-for-portal'))start();

  },cue(value){if(value!==cued){cued=value;if(timer && enabled)update();}}};
}
window.createMeadowBreeze=createMeadowBreeze;
})();
