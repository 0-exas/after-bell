// 太久沒按電源時，金色方塊邊緣由外往開機鍵收。只疊在畫面上，點擊仍交給原本的電源鍵。
(()=>{
'use strict';
const stage=document.getElementById('score-stage'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const FADE=1.1,TUCK=.42;      // 首次淡入、按下後收進鍵心的秒數
const CORE=[1,.80,.46],TINT=[1,.50,.06]; // 與金蝶、鍵帽同一組金
const names=['size','px','cell','reach','reveal','keyR','width','rough','rim','turn','flash','power','core','tint'];
const vertex='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const fragment=`precision highp float;
uniform float size,px,cell,reach,reveal,keyR,width,rough,rim,turn,flash,power;uniform vec3 core,tint;
// 與螢幕開機顯影同一種圓角方塊，每格有自己的時差，相鄰格融接。turn 讓每一圈的缺角不同。
float blocks(vec2 g){
  float r=4.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 tile=floor(g+.5)+vec2(float(i),float(j));
    float seed=fract(sin(dot(tile+turn*vec2(3.,7.),vec2(12.73,49.31)))*1923.);
    float far=length(tile);
    float loose=smoothstep(.4,2.6,far)*rough;
    float at=far+loose*(1.55*(seed-.25)+.45*sin(tile.x*1.3+tile.y*.7+turn));
    float k=smoothstep(at-.55,at+.75,reveal);
    if(k<=0.)continue;
    vec2 a=abs(g-tile)-.49*k;
    float d=length(max(a,0.))+min(0.,max(a.x,a.y))-.265*k;
    d+=.40*(1.-smoothstep(0.,.55,k));
    float m=max(0.,.28-abs(r-d));
    r=min(r,d)-m*m/(4.*.28);
  }
  return r;
}
void main(){
  vec2 p=gl_FragCoord.xy-size*.5;
  float len=length(p),d=blocks(p/cell)*cell;
  float line=1.-smoothstep(max(0.,width*.5-.45*px),width*.5+.45*px,abs(d));
  float glow=exp(-abs(d)/(1.8*width))*.5;
  // 光只貼著邊，圈內留給電腦。
  if(d<0.)glow*=.68*exp(-max(0.,(reveal-1.6*rough-.6)*cell-len)/(5.*px));
  // 外圈只有淡淡的邊，越靠近開機鍵越亮。
  float near=1.-clamp(len/reach,0.,1.);
  float gain=power*mix(rim,1.,near*near)*smoothstep(0.,.16,near);
  vec3 col=(core*line+tint*glow)*gain;
  col+=tint*exp(-pow(max(0.,len-keyR)/(keyR*.85),1.35))*flash;
  col=min(col,vec3(1.));
  gl_FragColor=vec4(col,max(col.r,max(col.g,col.b)));
}`;
let canvas,gl,u,broken=false;
function build(){
  if(canvas||broken)return;
  canvas=document.createElement('canvas');canvas.id='power-hint';canvas.setAttribute('aria-hidden','true');
  gl=canvas.getContext('webgl',{antialias:false});
  if(!gl){broken=true;canvas=null;return;}
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);
  }
  gl.linkProgram(program);gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  u=Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(program,n)]));
  gl.uniform3fv(u.core,CORE);gl.uniform3fv(u.tint,TINT);
  canvas.style.opacity=0;stage.append(canvas);
}
function dispose(){
  if(!canvas)return;
  gl.getExtension('WEBGL_lose_context')?.loseContext();canvas.remove();canvas=gl=u=null;
}
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
// 按鍵每輪彈起兩次，每圈都縮在彈到最高的那一刻。一圈的時間超過彈起的間隔時，改成每輪只縮一圈。
function rhythm(cfg){
  const beat=cfg.idleCycle/2,period=cfg.hintSpan>beat*.92?beat*2:beat;
  return {beat,period,length:Math.min(cfg.hintSpan,period*.92)};
}
let last=0,waited=0,shown=0,tuck=-1,held=0,previewing=false,since0=0,alarm=0;
function hide(){if(canvas)canvas.style.opacity=0;}
// scan 是待機掃光的秒數，與虹光、按鍵彈起共用，拖時間尺也能逐格重看。
function frame(now,scan,{segment,release}){
  const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;
  const tuning=segment==='standby'&&previewing,cfg=Home.config();
  if(tuning){build();shown=1;tuck=-1;waited=0;}
  else if(Home.canWake){
    build(); // 等待期間先備妥，出現時不卡頓
    tuck=-1;
    if(reduced.matches){
      // 減少動態時畫面停住不重畫，改看實際時間，到點再請首頁畫一次靜止的圈。
      since0||=now;waited=(now-since0)/1000;shown=waited>=cfg.hintWait?1:0;
      if(!shown&&!alarm)alarm=setTimeout(()=>{alarm=0;dispatchEvent(new Event('scorechange'));},(cfg.hintWait-waited)*1000+30);
    }else{waited+=dt;shown=smooth((waited-cfg.hintWait)/FADE);}
  }else if(!segment&&release>0&&shown>0&&!reduced.matches){
    tuck=tuck<0?0:tuck+dt;
    if(tuck>=TUCK)shown=0;
  }else{shown=0;waited=0;}
  if(!Home.canWake){since0=0;clearTimeout(alarm);alarm=0;}
  if(!canvas)return;
  if(shown<=0){hide();tuck=-1;waited=Home.canWake?waited:0;if(!segment&&release===1)dispose();return;}

  const key=Home.keySize,reach=key*7.2*cfg.hintSize,dpr=Math.min(2,devicePixelRatio||1),w=Math.round(reach*2*dpr);
  if(!(w>0))return hide();
  if(canvas.width!==w){canvas.width=canvas.height=w;canvas.style.width=canvas.style.height=reach*2+'px';gl.viewport(0,0,w,w);}
  canvas.style.left=Home.source[0]*100+'%';canvas.style.top=Home.source[1]*100+'%';canvas.style.opacity=1;

  const {beat,period,length}=rhythm(cfg),offset=scan-beat*.75/(2*Math.PI);
  const since=((offset%period)+period)%period;
  const t=1-(period-since)/length,pace=cfg.hintPace/100;
  const cell=key*.62,outer=reach*.93/cell,inner=.8;
  let reveal=inner,power=0,flash=.5*Math.exp(-since*4.2);
  if(reduced.matches){reveal=outer*.42;power=.8;flash=0;}
  else if(t>0){
    reveal=outer+(inner-outer)*(t+pace*t*(1-t)); // 速度等量變化。100 由快到慢並剛好停住，0 等速，-100 由慢到快
    power=smooth(t/.14)*(1-.4*smooth((t-.94)/.06));
  }
  if(tuck>=0){
    const q=tuck/TUCK;
    reveal=held+(inner-held)*smooth(q*2);power=1-smooth((q-.35)/.5);flash=.7*(1-q);
  }else held=reveal;
  const level=shown*cfg.hintLight,fine=Math.min(1,Math.max(.6,key/16));
  const values={size:w,px:dpr,cell:cell*dpr,reach:reach*dpr,reveal,keyR:key*.55*dpr,width:cfg.hintLine*fine*dpr,
    rough:cfg.hintRough,rim:cfg.hintRim,turn:reduced.matches?0:((Math.floor(offset/period)%7)+7)%7,flash:flash*level,power:power*level};
  for(const k in values)gl.uniform1f(u[k],values[k]);
  gl.drawArrays(gl.TRIANGLES,0,3);
}
window.PowerHint={frame,rhythm,preview(on){previewing=on;},get state(){return {waited,shown,tuck,ready:!!canvas};}};
})();
