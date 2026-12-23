(() => {
'use strict';
const times=[1.18,3.8,6.15,7.9,9.8],names=['穿過字洞','下降','貼地飛行','轉向草丘','草丘機位 · 鎖定'];
const rad=Math.PI/180,key='meadow.flight.keys.v1';
const fresh=()=>times.map(t=>({t,x:0,y:0,z:0,yaw:0,pitch:0,roll:0}));
let keys=fresh(),base,rate=1;
try {
  const oldRate=Number(localStorage.getItem(key+".rate"));
  if(oldRate>=.25&&oldRate<=3)rate=oldRate;
  const saved=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(saved)&&saved.length===keys.length&&saved.every((k,i)=>k&&Object.keys(keys[i]).every(n=>Number.isFinite(k[n]))&&k.t>(i?saved[i-1].t:0)+.14&&k.t<=120)){
    keys=saved;keys[keys.length-1]={...fresh().at(-1),t:saved.at(-1).t};
  }
}catch{}
function timing(t){
  t=Math.max(0,Math.min(keys.at(-1).t,t));
  const i=Math.max(0,keys.findIndex(k=>t<=k.t)),a=keys[Math.max(0,i-1)],b=keys[i];
  const left=i?a.t:0,dt=b.t-left,u=Math.max(0,Math.min(1,(t-left)/dt)),blend=u*u*(3-2*u);
  const l=i?times[i-1]:0,span=times[i]-l;
  // Harmonic mean of neighbouring time slopes keeps retiming monotone and continuous.
  const slopes=keys.map((k,j)=>(times[j]-(times[j-1]||0))/(k.t-(keys[j-1]?.t||0)));
  const join=(s,v)=>2*s*v/(s+v);
  const m=i?join(slopes[i-1],slopes[i]):slopes[i];
  const n=i+1<keys.length?join(slopes[i],slopes[i+1]):slopes[i];
  const clock=l+blend*span+dt*u*(1-u)*((1-u)*m-u*n);
  const speed=(6*u*(1-u)*span)/dt+(1-4*u+3*u*u)*m+(3*u*u-2*u)*n;
  return {i,blend,clock,speed,passage:(clock/times[0])**2,fraction:clock/times.at(-1)};
}
function sample(t){
  const {i,blend,clock}=timing(t),a=keys[Math.max(0,i-1)],b=keys[i];
  const p=base(clock);
  for(const [j,k] of ['x','y','z'].entries())p.eye[j]+=a[k]+(b[k]-a[k])*blend;
  for(const k of ['yaw','pitch','roll'])p[k]+=(a[k]+(b[k]-a[k])*blend)*rad;
  if(i<=1){
    // Keep the entry point inside the aperture when its frame is reoriented.
    const exit=base(times[0]),original=base(clock),d=original.eye.map((v,j)=>v-exit.eye[j]);
    const basis=(yaw,pitch,roll)=>{
      const c=Math.cos(yaw),s=Math.sin(yaw),v=Math.cos(pitch),w=Math.sin(pitch),r=Math.cos(roll),q=Math.sin(roll);
      return [[c*r+s*w*q,-v*q,-s*r+c*w*q],[c*q-s*w*r,v*r,-s*q-c*w*r],[s*v,w,c*v]];
    };
    const local=basis(original.yaw,original.pitch,original.roll).map(axis=>axis.reduce((sum,v,j)=>sum+v*d[j],0));
    const axes=basis(original.yaw+keys[0].yaw*rad,original.pitch+keys[0].pitch*rad,original.roll+keys[0].roll*rad);
    p.eye=p.eye.map((v,j)=>v+((i===0?1:1-blend)*(local.reduce((s,n,k)=>s+n*axes[k][j],0)-d[j])));
  }


  return p;
}
window.flightRoute={keys,names,times,rad,sample,timing,get rate(){return rate;},set rate(v){if(Number.isFinite(v))rate=Math.min(3,Math.max(.25,v));},get duration(){return keys.at(-1).t;},bind(fn){base=fn;},get ready(){return !!base;},
  save(){try{localStorage.setItem(key,JSON.stringify(keys));localStorage.setItem(key+".rate",String(rate));return true;}catch{return false;}}};
})();
