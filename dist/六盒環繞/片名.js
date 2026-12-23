// After Bell · Instrument Serif Italic。沿用規範的活像素輪廓、圓角與消散。
// 大標不在草丘的三維空間裡，是貼在螢幕上的一層：鏡頭怎麼轉都在畫面同一處；圖層順序是 電腦 > 大標 > 草丘，
// 所以電腦轉到前面會把它壓在下面（handoff-093 使用者原話）。
// 由分鏡的「After Bell」軌（螢幕圖層）驅動，屬性和其他螢幕圖層相同：左右 vw、高度 vh、前後 px、上下翻轉／左右轉向
// （透視，perspective 980px）、側傾、大小、紙面彎度、可見度、疊放順序。差別：
//   紙面彎度：正值＝左右兩邊朝內彎（字身中段內縮 0.6×sin 彎度，12° 約一成二），不是一般的圓筒彎。
//   可見度：不是淡出，而是以像素生命消散（字身碎成 s. 式方格，一格格縮小飄散，額外碎點只在開機出字時出現）。
// 字體只抽出用到的字（OFL，原檔見 dist/字體/大標-*.woff）。
(() => {
'use strict';
const DIV=38,ROUND=.32,LIFE=.85,FS=220,WIDTH=.935;
const FILL='#f3f5ff',RIM='#9fc4ff',GLOW='#0e194f',PERSPECTIVE=980,INK='#15171a'; // INK 是正午主題的字色，那時只有黑字，沒有暈與色邊
const score=window.MeadowScore,stage=document.getElementById('score-stage');
if(!score||!stage)return;

const VS=`#version 300 es
in vec2 uv;
uniform vec2 size,view,inkC,spacing;uniform float px,inkH,bend,scale,dist;uniform vec3 rot,pos;
out vec2 vUv;
void main(){
  vUv=uv;
  vec2 q=(uv*size-inkC)*px;                         // 字身中心為原點的 CSS 像素（y 向下）
  q.x+=(smoothstep(spacing.x-12.,spacing.x+12.,uv.x*size.x)-.5)*spacing.y;
  float v=q.y/(inkH*.5*px);q.x*=1.-bend*(1.-v*v);    // 左右兩邊朝內彎
  vec3 p=vec3(q*scale,0.);
  float c=cos(rot.x),s=sin(rot.x);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);        // rotateX
  c=cos(rot.y);s=sin(rot.y);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);              // rotateY
  c=cos(rot.z);s=sin(rot.z);p=vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);               // rotateZ
  p+=pos;                                                                       // translate3d(vw, vh, px)
  gl_Position=vec4(p.x/(view.x*.5),-p.y/(view.y*.5),0.,(dist-p.z)/dist);       // perspective(980px)，畫面中心為消失點
}`;
// 著色同切片；抗鋸齒與亮邊改用螢幕上的實際格寬（fwidth），另加 dis（消散）。
const FS_=`#version 300 es
precision highp float;
uniform sampler2D cells,sdf,corner,dens;
uniform vec2 grid,size,dgrid;uniform float cell,time,round_,life,coarse,halo,glowW,appear,dis;uniform vec3 fill,rim,glow;
in vec2 vUv;out vec4 frag;
float sbox(vec2 q,float b,float r){q=abs(q)-vec2(b-r);return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float F(ivec2 t){if(any(lessThan(t,ivec2(0)))||t.x>=int(grid.x)||t.y>=int(grid.y))return 0.;return texelFetch(cells,t,0).r;}
float V(vec2 g){return texture(sdf,g*cell/size).r;}
float D(vec2 g){return texture(dens,g/(coarse*dgrid)).r;}
float Wc(vec2 g){return texture(corner,g/grid).r;}
void main(){
  vec2 px=vUv*size,g=px/cell;                         // 遮罩像素（y 向下，同頂點）
  vec2 fw=fwidth(g);float pxc=clamp(max(fw.x,fw.y),.02,2.);
  float fade=1.-smoothstep(.35,.85,dis);                 // 光暈隨消散退去
  float L=life;
  float dv=V(g);
  if(dv>halo+coarse*1.5){float o=exp(-dv/glowW)*.5*fade*appear;frag=vec4(glow*o,o);return;}
  ivec2 h=ivec2(floor(g));
  float dIn=1.5,dOut=1.5;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    ivec2 t=h+ivec2(i,j);float bd=length(max(abs(g-vec2(t)-.5)-.5,0.));
    if(F(t)>.5)dOut=min(dOut,bd);else dIn=min(dIn,bd);}
  float dp=F(h)>.5?-dIn:dOut;
  ivec2 vt=ivec2(floor(g+.5));
  float a=F(vt-1),b=F(vt+ivec2(0,-1)),c=F(vt+ivec2(-1,0)),e=F(vt),n=a+b+c+e;
  if(n==1.||n==3.){
    float want=n==1.?1.:0.;ivec2 o=a==want?ivec2(-1):b==want?ivec2(0,-1):c==want?ivec2(-1,0):ivec2(0);
    vec2 q=(g-vec2(vt))*vec2(o.x<0?-1.:1.,o.y<0?-1.:1.);
    if(q.x>=0.&&q.y>=0.&&q.x<round_&&q.y<round_){float dd=length(vec2(round_)-q)-round_;dp=n==1.?dd:-dd;}
  }
  float w=Wc(g);
  float d=min(mix(dv,dp,w),dv+.72);
  if(dis>0.){
    // 消散：字身換成方格聯集，每格依自己的亂數先後縮小、往上飄，同 s. 的圓角。
    float dc=9.;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      ivec2 t=h+ivec2(i,j);if(F(t)<.5)continue;
      float rnd=texelFetch(cells,t,0).g,r2=hash(vec2(t)+3.7),st=rnd*.7;
      float go=smoothstep(st,st+.3,dis),k=1.-go;if(k<.02)continue;
      vec2 drift=vec2(r2-.5,-.5-.4*rnd)*go*.9;
      dc=min(dc,sbox(g-vec2(t)-.5-drift,.5*k,round_*k));
    }
    d=mix(d,dc,smoothstep(0.,.12,dis));
  }
  float lit=0.,sym=0.;
  if(L>0.){
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    ivec2 t=h+ivec2(i,j);if(F(t)>.5)continue;
    vec2 cc=vec2(t)+.5;float dc=V(cc);if(dc>2.6||dc<-.2)continue;
    float rnd=texelFetch(cells,t,0).g;
    float amt=D(cc)*(.45+.55*Wc(cc))*(1.-smoothstep(.5,2.6,dc))*L;
    float k=clamp((amt-.15-rnd*.45)*3.2,0.,1.);
    k*=.86+.14*sin(time*(.9+rnd)+rnd*6.283);
    if(k<.06)continue;
    float bd=sbox(g-cc,.5*k,round_*k);
    if(bd<d)lit=max(lit,1.-k);
    d=smin(d,bd,.3);
  }
  vec2 gc=g/coarse;ivec2 hc=ivec2(floor(gc));
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 T=vec2(hc+ivec2(i,j)),cc=(T+.5)*coarse;float dc=V(cc);
    if(dc<coarse*.45||dc>halo)continue;
    float rnd=hash(T),de=D(cc)*L*(1.-smoothstep(coarse*.8,halo,dc));
    float thr=.22+.5*rnd,k=smoothstep(thr,thr+.22,de);
    k*=.84+.16*sin(time*(.7+rnd)+rnd*9.);
    if(k<.08){
      if(rnd>.86&&de>thr-.2){
        vec2 q=(g-cc)/coarse;float al=(.5+.5*sin(time*2.3+rnd*40.))*smoothstep(thr-.2,thr,de);
        float l=rnd>.93?seg(q,vec2(0.,-.3),vec2(0.,.3)):seg(q,vec2(-.2,.3),vec2(.2,-.3));
        sym=max(sym,(1.-smoothstep(.06,.12,l))*al*.75);}
      continue;}
    float r2=hash(T+17.3),far=smoothstep(coarse*.6,halo,dc);
    float sz=mix(1.05,.36,far)*mix(.75,1.15,r2);
    if(r2>.9)sz=mix(sz,1.,.6);
    float bd=sbox(g-cc,.47*coarse*k*sz,round_*coarse*k*sz);
    if(dc<coarse*1.6&&r2>.15&&k>.25&&dis<.05){
      vec2 gr=vec2(V(cc+vec2(.5,0.))-V(cc-vec2(.5,0.)),V(cc+vec2(0.,.5))-V(cc-vec2(0.,.5)));
      vec2 ax=abs(gr.x)>abs(gr.y)?vec2(-sign(gr.x),0.):vec2(0.,-sign(gr.y));
      float hw=.47*coarse*k*sz,len=dc+.5;
      vec2 c2=cc+ax*len*.5,he=abs(ax)*len*.5+(1.-abs(ax))*hw;
      vec2 q=abs(g-c2)-he+round_*hw;float bar=length(max(q,0.))+min(max(q.x,q.y),0.)-round_*hw;
      bd=smin(bd,bar,.2*coarse);}
    if(bd<d)lit=max(lit,(1.-k)*.6+.25);
    d=smin(d,bd,.35*coarse);
  }
  }
  float aa=1.1*pxc;
  float inside=1.-smoothstep(-aa,aa,d);
  float edge=exp(-abs(d)/(3.*pxc))*inside;
  float outer=exp(-max(d,0.)/glowW)*(1.-inside)*fade;
  vec3 col=fill*inside+rim*edge*.5+rim*lit*inside*.55+glow*outer*.5;
  float al=max(inside,outer*.5);
  col+=rim*sym*fade;al=clamp(max(al,sym*fade),0.,1.);
  // 從螢幕兩邊向外讀出字緣，讓亮格跟著訊號走。
  float travel=abs(vUv.x-.5)*1.76+.09*hash(vec2(h));
  float signal=smoothstep(travel-.12,travel+.04,appear*1.04);
  frag=vec4(min(col,vec3(al)),al)*signal;
}`;

// ── 以下距離場、急轉權重、字內空腔與值雜訊同切片 ──
function edt(feat,W,H){
  const INF=1e20,n=Math.max(W,H),f=new Float64Array(n),dd=new Float64Array(n),v=new Int32Array(n),z=new Float64Array(n+1);
  const tmp=new Float64Array(W*H),out=new Float32Array(W*H);
  const pass=len=>{let k=0;v[0]=0;z[0]=-INF;z[1]=INF;
    for(let q=1;q<len;q++){let s;do{const r=v[k];s=((f[q]+q*q)-(f[r]+r*r))/(2*q-2*r);}while(s<=z[k]&&--k>=0);k++;v[k]=q;z[k]=s;z[k+1]=INF;}
    k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;const r=v[k];dd[q]=(q-r)*(q-r)+f[r];}};
  for(let x=0;x<W;x++){for(let y=0;y<H;y++)f[y]=feat[y*W+x]?0:INF;pass(H);for(let y=0;y<H;y++)tmp[y*W+x]=dd[y];}
  for(let y=0;y<H;y++){for(let x=0;x<W;x++)f[x]=tmp[y*W+x];pass(W);for(let x=0;x<W;x++)out[y*W+x]=dd[x];}
  return out;
}
const sst=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
function analyse(A,W,H,cell){
  const N=W*H,ins=new Uint8Array(N),outs=new Uint8Array(N);
  for(let i=0;i<N;i++){const a=A[i*4+3];ins[i]=a>=128?1:0;outs[i]=1-ins[i];}
  const dI=edt(outs,W,H),dO=edt(ins,W,H),sdf=new Float32Array(N);
  for(let i=0;i<N;i++){const a=A[i*4+3];
    let d=ins[i]?-(Math.sqrt(dI[i])-.5):Math.sqrt(dO[i])-.5;
    if(a>0&&a<255&&Math.abs(d)<1)d=(127.5-a)/255;
    sdf[i]=d;}
  const cols=Math.ceil(W/cell),rows=Math.ceil(H/cell),cells=new Uint8Array(cols*rows*4);
  const at=(x,y)=>sdf[Math.min(H-1,Math.max(0,Math.round(y)))*W+Math.min(W-1,Math.max(0,Math.round(x)))];
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x;
    cells[i*4]=at((x+.5)*cell-.5,(y+.5)*cell-.5)<0?255:0;cells[i*4+1]=(Math.random()*255)|0;cells[i*4+3]=255;}
  const corner=new Uint8Array(cols*rows);
  const Px=new Float32Array(sdf),tb=new Float32Array(N),rb=Math.max(1,Math.round(cell*.45));
  const blur=(src,dst,horiz)=>{const L=horiz?W:H,M=horiz?H:W,st=horiz?1:W,ln=horiz?W:1;
    for(let m=0;m<M;m++){const base=m*ln;let acc=0;
      for(let k=-rb;k<=rb;k++)acc+=src[base+Math.min(L-1,Math.max(0,k))*st];
      for(let k=0;k<L;k++){dst[base+k*st]=acc/(2*rb+1);acc+=src[base+Math.min(L-1,k+rb+1)*st]-src[base+Math.max(0,k-rb)*st];}}};
  for(let r=0;r<2;r++){blur(Px,tb,true);blur(tb,Px,false);}
  const smp=(x,y)=>{x=Math.min(W-1.001,Math.max(0,x));y=Math.min(H-1.001,Math.max(0,y));const X=x|0,Y=y|0,fx=x-X,fy=y-Y,i=Y*W+X;
    return (Px[i]*(1-fx)+Px[i+1]*fx)*(1-fy)+(Px[i+W]*(1-fx)+Px[i+W+1]*fx)*fy;};
  const hh=Math.max(2,cell*.5),raw=new Float32Array(cols*rows);
  for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;
    if(!ins[i]||(ins[i-1]&&ins[i+1]&&ins[i-W]&&ins[i+W]))continue;
    let nx=Px[i+1]-Px[i-1],ny=Px[i+W]-Px[i-W];const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
    const qx=x+nx*hh,qy=y+ny*hh,d0=smp(qx,qy);
    const L=(smp(qx+hh,qy)+smp(qx-hh,qy)+smp(qx,qy+hh)+smp(qx,qy-hh)-4*d0)/(hh*hh);
    const c=sst(.45,.9,Math.abs(L)*cell),k=((y/cell)|0)*cols+((x/cell)|0);if(c>raw[k])raw[k]=c;}
  const dil=new Float32Array(cols*rows);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let m=0;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const yy=y+j,xx=x+i;if(yy>=0&&xx>=0&&yy<rows&&xx<cols)m=Math.max(m,raw[yy*cols+xx]);}dil[y*cols+x]=m;}
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){let s=0,n=0;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const yy=y+j,xx=x+i;if(yy>=0&&xx>=0&&yy<rows&&xx<cols){s+=dil[yy*cols+xx];n++;}}
    corner[y*cols+x]=Math.round(255*s/n);}
  for(let i=0;i<N;i++)sdf[i]/=cell;
  return {cols,rows,cells,corner,sdf,ins};
}
function cavities(ins,W,H,cell,coarse,em,dcols,drows){
  const N=W*H,reach=new Uint8Array(N),q=new Int32Array(N);let h=0,t=0;
  const push=i=>{if(!ins[i]&&!reach[i]){reach[i]=1;q[t++]=i;}};
  for(let x=0;x<W;x++){push(x);push((H-1)*W+x);}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1);}
  while(h<t){const i=q[h++],x=i%W;if(x>0)push(i-1);if(x<W-1)push(i+1);if(i>=W)push(i-W);if(i<N-W)push(i+W);}
  const S=new Int32Array((W+1)*(H+1));
  for(let y=0;y<H;y++){let run=0;for(let x=0;x<W;x++){run+=ins[y*W+x];S[(y+1)*(W+1)+x+1]=S[y*(W+1)+x+1]+run;}}
  const R=Math.max(2,Math.round(em*.15*cell)),out=new Float32Array(dcols*drows);
  for(let y=0;y<drows;y++)for(let x=0;x<dcols;x++){
    const px=Math.min(W-1,Math.round((x+.5)*coarse*cell)),py=Math.min(H-1,Math.round((y+.5)*coarse*cell)),i=py*W+px;
    if(ins[i])continue;
    if(!reach[i]){out[y*dcols+x]=1;continue;}
    const x0=Math.max(0,px-R),x1=Math.min(W,px+R+1),y0=Math.max(0,py-R),y1=Math.min(H,py+R+1);
    const cov=(S[y1*(W+1)+x1]-S[y0*(W+1)+x1]-S[y1*(W+1)+x0]+S[y0*(W+1)+x0])/((x1-x0)*(y1-y0));
    out[y*dcols+x]=sst(.16,.32,cov);}
  return out;
}
const hI=(x,y,z)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);h=Math.imul(h^(h>>>13),1103515245);return((h^(h>>>16))>>>0)/4294967295;};
function vnoise(x,y,z){
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),fx=x-X,fy=y-Y,fz=z-Z;
  const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=fz*fz*(3-2*fz),L=(a,b,t)=>a+(b-a)*t;
  return L(L(L(hI(X,Y,Z),hI(X+1,Y,Z),u),L(hI(X,Y+1,Z),hI(X+1,Y+1,Z),u),v),
           L(L(hI(X,Y,Z+1),hI(X+1,Y,Z+1),u),L(hI(X,Y+1,Z+1),hI(X+1,Y+1,Z+1),u),v),w);
}
const bytes=b64=>Uint8Array.from(atob(b64),c=>c.charCodeAt(0)).buffer;

// 在同一張字圖上保留兩字的共同基線，再依螢幕比例把字距拉開。
function rasterise(name){
  const runs=[name,''].map((text,i)=>({text,font:'400 '+FS+'px Ins',size:FS,track:-.012,gap:0}));
  const probe=document.createElement('canvas').getContext('2d');
  let x=0,left=Infinity,right=-Infinity,ascent=0,descent=0;
  for(const r of runs){
    x+=(r.gap||0)*r.size;r.x=x;
    probe.font=r.font;probe.letterSpacing=r.track*r.size+'px';
    const m=probe.measureText(r.text);
    left=Math.min(left,x-m.actualBoundingBoxLeft);right=Math.max(right,x+m.actualBoundingBoxRight);
    ascent=Math.max(ascent,m.actualBoundingBoxAscent);descent=Math.max(descent,m.actualBoundingBoxDescent);
    x+=m.width;
  }
  const cell=FS/DIV,em=DIV,coarse=Math.max(1,Math.round(em/18)),halo=Math.max(coarse*2.2,em*.2);
  const padC=Math.ceil(halo+coarse*1.5)+1,pad=padC*cell;
  const W=Math.ceil((right-left)/cell+padC*2)*cell|0,H=Math.ceil((ascent+descent)/cell+padC*2)*cell|0;
  const ox=pad-left+((W-2*pad)-(right-left))/2,base=pad+ascent+((H-2*pad)-(ascent+descent))/2;
  const m=document.createElement('canvas');m.width=W;m.height=H;
  const g=m.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';
  for(const r of runs){g.font=r.font;g.letterSpacing=r.track*r.size+'px';g.fillText(r.text,ox+r.x,base);}
  return {split:ox+runs[1].x-.18*FS,data:g.getImageData(0,0,W,H).data,W,H,cell,em,coarse,halo,ink:{x0:ox+left,x1:ox+right,y0:base-ascent,y1:base+descent}};
}

// ── 圖層：畫布夾在草丘與電腦之間（疊放順序同其他螢幕圖層：30＋順序，電腦是 30＋0）。
const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');canvas.id='disc-title';
Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
// 草丘工作室點選與外框用：一個透明方塊蓋在字身的螢幕範圍上（只在編輯時接收指標）。
const hit=document.createElement('div');hit.className='score-surface';hit.dataset.track='title';hit.dataset.kind='ui';
hit.setAttribute('role','img');hit.setAttribute('aria-label','After Bell');
Object.assign(hit.style,{transform:'none',left:'0',top:'0',maxWidth:'none'});
stage.append(canvas);
const gl=canvas.getContext('webgl2',{premultipliedAlpha:true,alpha:true,antialias:true});
if(!gl){canvas.remove();return;}
const still=matchMedia('(prefers-reduced-motion: reduce)');
let ready=null,pending=null,heldFrame=null;
// 字形分析（距離場、轉角、空腔）一片約 50 毫秒。
function study({data,W,H,cell,coarse,em}){
  const c=analyse(data,W,H,cell),dcols=Math.ceil(c.cols/coarse)+1,drows=Math.ceil(c.rows/coarse)+1;
  return {c,dcols,drows,cav:cavities(c.ins,W,H,cell,coarse,em,dcols,drows)};
}
let shared,brush;
// 六片共用一支畫字的程式與一張網格，換片時不再重新編譯。
function program(){
  if(brush)return brush;
  const p=gl.createProgram(),shaders=[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS_]].map(([type,source])=>{
    const o=gl.createShader(type);gl.shaderSource(o,source);gl.compileShader(o);gl.attachShader(p,o);return o;});
  gl.linkProgram(p);
  return brush={p,shaders};
}
function ink(){
  if(shared)return shared;
  const {p,shaders}=program();
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw shaders.map(o=>gl.getShaderInfoLog(o)).join('')||gl.getProgramInfoLog(p);
  // 64×32 格的網格，彎曲與透視都在頂點算。
  const NX=64,NY=32,pts=[],idx=[];
  for(let y=0;y<=NY;y++)for(let x=0;x<=NX;x++)pts.push(x/NX,y/NY);
  for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const a=y*(NX+1)+x;idx.push(a,a+1,a+NX+1,a+1,a+NX+2,a+NX+1);}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  const vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(p,'uv');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
  const u={};for(const n of ['cells','sdf','corner','dens','grid','size','dgrid','cell','time','round_','life','coarse','halo','glowW','appear','dis','fill','rim','glow',
    'view','inkC','spacing','px','inkH','bend','scale','dist','rot','pos'])u[n]=gl.getUniformLocation(p,n);
  return shared={p,u,vao,count:idx.length};
}
function build(name,R=rasterise(name),{c,dcols,drows,cav}=study(R)){
  const {p,u,vao,count}=ink();
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  const tex=(filter,internal,w,h,format,type,data)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    gl.texImage2D(gl.TEXTURE_2D,0,internal,w,h,0,format,type,data);return t;};
  const textures={cells:tex(gl.NEAREST,gl.RGBA8,c.cols,c.rows,gl.RGBA,gl.UNSIGNED_BYTE,c.cells),
    sdf:tex(gl.LINEAR,gl.R16F,R.W,R.H,gl.RED,gl.FLOAT,c.sdf),
    corner:tex(gl.LINEAR,gl.R8,c.cols,c.rows,gl.RED,gl.UNSIGNED_BYTE,c.corner),
    dens:tex(gl.LINEAR,gl.R8,dcols,drows,gl.RED,gl.UNSIGNED_BYTE,null)};
  return {R,c,p,u,vao,count,textures,dcols,drows,dbuf:new Uint8Array(dcols*drows),cav,seed:Math.random()*100};
}
function density(st,t,life){
  const {dcols,drows,dbuf,R,seed,cav}=st,s1=1/(R.em*.32),s2=1/(R.em*.14);
  for(let y=0;y<drows;y++)for(let x=0;x<dcols;x++){
    const gx=(x+.5)*R.coarse,gy=(y+.5)*R.coarse;
    const n=.62*vnoise(gx*s1-t*.05+seed,gy*s1,t*.16)+.38*vnoise(gx*s2+seed,gy*s2+t*.06,t*.3+9.1);
    dbuf[y*dcols+x]=life>0?Math.round(255*sst(.55,.78,n)*(1-.9*cav[y*dcols+x])):0;}
  gl.bindTexture(gl.TEXTURE_2D,st.textures.dens);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,dcols,drows,0,gl.RED,gl.UNSIGNED_BYTE,dbuf);
}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const rad=Math.PI/180;
// 紙面彎度（°）→ 字身中段內縮比例：0.6×sin(彎度)，12° 約一成二，90° 封頂六成，負值往外鼓；拖過頭也不會翻轉成蝴蝶結。
const pinch=b=>.6*Math.sin(Math.min(90,Math.abs(b))*rad)*Math.sign(b);
// 與頂點著色器相同的換算（工作室外框用）：字身邊界上的點 → 畫面座標（CSS 像素，左上為原點）。
// 桌面把中央留給實體，直幅讓整行落在鍵盤下。控制框與字身用同一組換算。
function layout(R){
  const w=innerWidth,h=innerHeight;
  const cover=Home.cover(),gap=0;
  return {gap,px:(titleWidth*w-gap)/(R.ink.x1-R.ink.x0),offset:0};
}
function project(st,p,u,v){
  const {R}=st,vw=innerWidth,vh=innerHeight,{px,gap,offset}=layout(R);
  const cx=(R.ink.x0+R.ink.x1)/2,cy=(R.ink.y0+R.ink.y1)/2,ih=R.ink.y1-R.ink.y0;
  let x=(R.ink.x0+(R.ink.x1-R.ink.x0)*u-cx)*px,y=(R.ink.y0+ih*v-cy)*px;
  x+=(sst(R.split-12,R.split+12,cx+x/px)-.5)*gap;
  const t=y/(ih*.5*px);x*=1-pinch(p.bend)*(1-t*t);
  let X=x*p.scale,Y=y*p.scale,Z=0,c,s,a,b;
  c=Math.cos(p.rx*rad);s=Math.sin(p.rx*rad);a=Y*c-Z*s;b=Y*s+Z*c;Y=a;Z=b;
  c=Math.cos(p.ry*rad);s=Math.sin(p.ry*rad);a=X*c+Z*s;b=-X*s+Z*c;X=a;Z=b;
  c=Math.cos(p.rz*rad);s=Math.sin(p.rz*rad);a=X*c-Y*s;b=X*s+Y*c;X=a;Y=b;
  X+=p.x*vw/100;Y+=p.y*vh/100+offset;Z+=p.z;
  const k=PERSPECTIVE/Math.max(1,PERSPECTIVE-Z);
  return [vw/2+X*k,vh/2+Y*k];
}
function clear(){heldFrame=null;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);canvas.dataset.drawn='';}
function render(p,reveal){
  const st=ready;
  const z=String(30+(p.layer|0));canvas.style.zIndex=z;hit.style.zIndex=z;
  const dis=1-Math.max(0,Math.min(1,p.opacity));
  const now=performance.now()/1000;
  const visible=reveal>0&&dis<.999;
  hit.hidden=!visible;
  const dpr=Math.min(2,devicePixelRatio||1),W=Math.round(innerWidth*dpr),H=Math.round(innerHeight*dpr);
  // 定稿後沒有持續閃爍的碎點。停在同一格時沿用已合成的畫布，捲動、調分鏡或縮放才重畫。
  const noon=document.documentElement.classList.contains('noon');
  const key=visible&&reveal===1?[noon,W,H,innerWidth,innerHeight,p.x,p.y,p.z,p.scale,p.rx,p.ry,p.rz,p.bend,dis].join('/'):null;
  if(key&&key===heldFrame)return;
  heldFrame=key;
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
  gl.viewport(0,0,W,H);
  if(!visible){if(canvas.dataset.drawn)clear();return;}
  const appear=Math.min(1,reveal),t=still.matches?0:now;
  const life=still.matches?0:LIFE*sst(0,.22,appear)*(1-sst(.56,1,appear));
  if(life>0)density(st,t,life);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);canvas.dataset.drawn='1';
  gl.useProgram(st.p);gl.bindVertexArray(st.vao);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const {u,R,c}=st;
  ['cells','sdf','corner','dens'].forEach((n,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,st.textures[n]);gl.uniform1i(u[n],i);});
  gl.uniform2f(u.grid,c.cols,c.rows);gl.uniform2f(u.size,R.W,R.H);gl.uniform2f(u.dgrid,st.dcols,st.drows);
  gl.uniform1f(u.cell,R.cell);gl.uniform1f(u.time,t);gl.uniform1f(u.round_,ROUND);gl.uniform1f(u.life,life);
  gl.uniform1f(u.coarse,R.coarse);gl.uniform1f(u.halo,R.halo);gl.uniform1f(u.glowW,noon?1e-3:R.em*.043);
  gl.uniform1f(u.appear,appear);gl.uniform1f(u.dis,dis);
  gl.uniform3fv(u.fill,hex(noon?INK:FILL));gl.uniform3fv(u.rim,hex(noon?INK:RIM));gl.uniform3fv(u.glow,hex(GLOW));
  gl.uniform2f(u.view,innerWidth,innerHeight);
  gl.uniform2f(u.inkC,(R.ink.x0+R.ink.x1)/2,(R.ink.y0+R.ink.y1)/2);
  const {gap,px,offset}=layout(R);
  gl.uniform2f(u.spacing,R.split,gap);
  gl.uniform1f(u.px,px);gl.uniform1f(u.inkH,R.ink.y1-R.ink.y0);
  gl.uniform1f(u.bend,pinch(p.bend));gl.uniform1f(u.scale,p.scale);gl.uniform1f(u.dist,PERSPECTIVE);
  gl.uniform3f(u.rot,p.rx*rad,p.ry*rad,p.rz*rad);gl.uniform3f(u.pos,p.x*innerWidth/100,p.y*innerHeight/100+offset,p.z);
  gl.drawElements(gl.TRIANGLES,st.count,gl.UNSIGNED_SHORT,0);

  // 工作室外框：字身四邊（含彎曲）投影後的範圍。
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  for(let i=0;i<=8;i++)for(const [a,b] of [[i/8,0],[i/8,1],[0,i/8],[1,i/8]]){
    const [x,y]=project(st,p,a,b);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  Object.assign(hit.style,{left:x0+'px',top:y0+'px',width:(x1-x0)+'px',height:(y1-y0)+'px'});
}
let titleWidth;const cache=new Map();
window.discTitle=(name,width,x,y,k)=>{
  titleWidth=width;if(!cache.has(name))cache.set(name,build(name));
  ready=cache.get(name);heldFrame=null;render({x,y,z:0,scale:1,rx:0,ry:0,rz:0,bend:0,opacity:1,layer:5},k);
};
// 載入時就把六個片名備好。分析交給背景執行緒，畫面不停頓；開不了背景執行緒時，留到用到那片才算。
discTitle.warm=async names=>{
  await Promise.all([document.fonts.load('100px Ins'),Home.linked(gl,[program().p])]);
  const code='const sst='+sst+';'+[edt,analyse,cavities,study].join('\n')+';onmessage=e=>postMessage(study(e.data))';
  let url,helper;
  try{url=URL.createObjectURL(new Blob([code]));helper=new Worker(url)}catch{return}
  try{
    for(const name of names){
      await new Promise(requestAnimationFrame);
      if(cache.has(name))continue;
      const R=rasterise(name),done=await new Promise((yes,no)=>{helper.onmessage=e=>yes(e.data);helper.onerror=no;helper.postMessage(R)});
      if(!cache.has(name))cache.set(name,build(name,R,done));
      // 上傳後先畫一次看不見的，真正出現時不再臨時準備。
      if(canvas.hidden){discTitle(name,.2,0,0,.001);clear()}
    }
  }catch{}finally{helper.terminate();URL.revokeObjectURL(url)}
};})();
