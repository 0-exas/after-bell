// 鏡頭與六盒繞同一個中心。鏡位、路線與站位存在 草丘分鏡.js 的 orbit，時刻與盒距在「出片路線」軌。
// 長度公分，角度用度，鏡位的 t 是編排時的百分比（見 時間尺.js）。
const OrbitPath=(()=>{
 const CASE=14.2,CLEARED=19,CREEP=12,EXIT=125,FIRST=52,RAD=Math.PI/180;
 const [LAUNCH,CLEAR]=FLIGHT_BEAT;
 // 出屏的前三點直直向前，盒子才會正著穿過玻璃。工作室從第四點起可以拖。
 const LOCKED=3,NARROW=1.12;
 const SHOT=['t','yaw','pitch','roll','height','fov','width','aim'];
 const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,k)=>a+(b-a)*k,ease=(a,b,x)=>(x=clamp((x-a)/(b-a)),x*x*(3-2*x));
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 const inside=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&Math.abs(p[0])<=260&&p[1]>=-20&&p[1]<=160&&Math.abs(p[2])<=260;

 function validate(o){
   if(!o||typeof o!=='object')throw Error('缺少環繞軌跡');
   if(!inside(o.pivot)||!Array.isArray(o.loop)||o.loop.length<4||o.loop.length>40||!o.loop.every(inside)||
     !Array.isArray(o.entry)||o.entry.length<=LOCKED||o.entry.length>20||!o.entry.every(inside))throw Error('環繞軌跡的控制點有誤');
   for(const key of ['wide','tall']){
     const s=o[key];
     if(!Array.isArray(s)||s.length!==6||s[0]!==0||s.some((n,i)=>!Number.isFinite(n)||i&&n<=s[i-1]))throw Error('六個站位要依序排列');
   }
   if(!Array.isArray(o.shots)||o.shots.length<2||o.shots.some((s,i)=>SHOT.some(k=>!Number.isFinite(s[k]))||i&&s.t<=o.shots[i-1].t))throw Error('環繞鏡位有誤');
   if(['radius','height','wave','from','step'].some(k=>!Number.isFinite(o.halo?.[k])))throw Error('懸停圓環有誤');
 }

 // 通過每個控制點的平滑曲線，用路長取位置，盒距才不受控制點疏密影響。
 function curve(pts,closed){
   const n=pts.length,out=[],marks=[];let s=0;
   const at=i=>closed?pts[(i+n)%n]:pts[Math.max(0,Math.min(n-1,i))];
   for(let i=0;i<(closed?n:n-1);i++){
     marks.push(s);
     for(let m=0;m<40;m++){
       const u=m/40,[a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)];
       const p=b.map((v,k)=>.5*(2*v+(c[k]-a[k])*u+(2*a[k]-5*v+4*c[k]-d[k])*u*u+(3*v-a[k]-3*c[k]+d[k])*u*u*u));
       if(out.length)s+=dist(p,out.at(-1).p);
       out.push({s,p});
     }
   }
   const end=closed?pts[0]:pts[n-1];s+=dist(end,out.at(-1).p);out.push({s,p:end});marks.push(s);
   return {length:s,marks,at(q){
     if(closed)q=(q%s+s)%s;
     if(q<=0)return out[0].p.map((v,i)=>i===2?v+q:v);
     let a=0,b=out.length-1;
     while(b-a>1){const m=a+b>>1;if(out[m].s<=q)a=m;else b=m}
     const u=Math.min(1,(q-out[a].s)/((out[b].s-out[a].s)||1));
     return out[a].p.map((v,i)=>mix(v,out[b].p[i],u));
   }};
 }

 function build(doc){
   const {pivot,shots,entry,loop,halo:H,wide,tall}=doc.orbit;
   const ring=curve(loop,true);
   // 懸停的圓環以角度計，正前方為 0，往電腦左側增加。
   const halo=a=>[pivot[0]-H.radius*Math.sin(a*RAD),H.height-H.wave*Math.cos((a-20)*RAD),pivot[2]+H.radius*Math.cos(a*RAD)];
   const path=curve([...entry,...Array.from({length:19},(_,i)=>halo(FIRST+i*18))]);
   const merge=path.marks[entry.length],perDegree=(path.marks[entry.length+10]-merge)/180;
   const gap=doc.tracks.find(tr=>tr.kind==='flight').keys[0].gap??.3;
   const pitch=CASE*(1+gap),travelled=CLEARED+5*pitch,rate=travelled/(CLEAR-LAUNCH);
   // 出片等速，末盒離屏後收成慢動作，鏡頭繞行時六盒幾乎懸著。
   const run=p=>p<CLEAR?travelled*(p-LAUNCH)/(CLEAR-LAUNCH):travelled+CREEP*(1-Math.exp(-(p-CLEAR)*travelled/(CLEAR-LAUNCH)/CREEP));
   // 每盒穿過玻璃的起點與歷時，螢幕後座跟著它。
   const launches=Array.from({length:6},(_,j)=>{
     const p=LAUNCH+j*pitch/rate,start=flightProgress(p);
     return {start,cross:flightProgress(p+CLEARED/rate)-start};
   });
   const slots=aspect=>aspect<=NARROW?tall:wide;
   // 被跳過的片走完環線剩下的那一段，從隊尾接回來。
   function slotAt(q,aspect){
     const at=slots(aspect),turns=Math.floor(q/6),f=q-turns*6,i=Math.floor(f);
     if(i<5)return turns*ring.length+mix(at[i],at[i+1],f-i);
     // 先看得見它朝鏡頭掠出去，離開畫面後才加速補到隊尾。
     const x=6-f,rest=ring.length-at[5];
     return (turns+1)*ring.length-mix(EXIT*x,rest,ease(.55,1,x));
   }
   return {pivot,shots,entry,loop,H,halo,ring,path,merge,perDegree,launches,slots,slotAt,travel:(j,p)=>run(p)-j*pitch};
 }
 let doc,built;
 return {CASE,CLEARED,LOCKED,NARROW,FIRST,RAD,validate,build,clamp,mix,ease,
   get now(){
     if(doc!==MeadowScore.document){doc=MeadowScore.document;built=build(doc)}
     return built;
   }};
})();

// 出片的三個時刻。工作室與存檔共用這一份限制。
function checkFlight(doc){
 const [a,b,c]=doc.tracks.find(tr=>tr.kind==='flight').keys.map(k=>k.t);
 if(a<70)return '第一盒最早 70% 出屏，之前要留給充能';
 if(c>92)return '選片最晚 92% 就位';
 if(b-a<2||c-b<3)return '出屏至少 2%、繞行至少 3%，再短會看不清楚';
 return '';
}

function makeOrbit(T,cases,low){
 const {ease,mix,RAD,FIRST,CLEARED}=OrbitPath,[LAUNCH,CLEAR,REST]=FLIGHT_BEAT;
 const V=(...a)=>new T.Vector3(...a),E=(a,b,c)=>new T.Quaternion().setFromEuler(new T.Euler(a*RAD,b*RAD,c*RAD,'YXZ'));
 const up=V(0,1,0),turn=new T.Matrix4();
 // 單調三次曲線，經過每個鏡位時不停頓、不回頭。
 function track(keys,column,x){
   const n=keys.length;
   if(x<=keys[0][0])return keys[0][column];
   if(x>=keys[n-1][0])return keys[n-1][column];
   let i=0;while(keys[i+1][0]<x)i++;
   const slope=k=>(keys[k+1][column]-keys[k][column])/(keys[k+1][0]-keys[k][0]);
   const tangent=k=>{
     if(k===0||k===n-1)return 0;
     const a=slope(k-1),b=slope(k);if(a*b<=0)return 0;
     const h=keys[k][0]-keys[k-1][0],g=keys[k+1][0]-keys[k][0];
     return 3*(h+g)/((2*g+h)/a+(g+2*h)/b);
   };
   const h=keys[i+1][0]-keys[i][0],u=(x-keys[i][0])/h,a=keys[i][column],b=keys[i+1][column];
   return a*(1+2*u)*(1-u)**2+h*u*(1-u)**2*tangent(i)+b*u*u*(3-2*u)+h*u*u*(u-1)*tangent(i+1);
 }
 // 把頭尾的鏡位拆成同一組欄位，才能和中途的鏡位混在一起。
 function read(page,position,quaternion,fov,pivot){
   const e=new T.Euler().setFromQuaternion(quaternion,'YXZ'),o=position.clone().sub(pivot).applyQuaternion(quaternion.clone().invert());
   return [page,...[e.y,e.x,e.z].map(v=>v/RAD),2*o.z*Math.tan(fov*RAD/2),fov,o.x,o.y];
 }
 function keys(hero,aspect,pivot,seat){
   let rows=[read(53,hero.position,hero.quaternion,hero.fov,pivot)];
   for(const s of OrbitPath.now.shots){
     const q=E(s.pitch,s.yaw,s.roll),o=V(-12,25.7,8).sub(pivot).multiplyScalar(s.aim).applyQuaternion(q.clone().invert());
     const first=rows[0],hold=s.t<=63?.85:s.t<=70?.12:0;
     const size=Math.max(s.height,s.width*(aspect<=OrbitPath.NARROW?.76:1)/aspect); // 直幅拉近，兩側的盒子可以掠出畫面
     rows.push([s.t,s.yaw,s.pitch,s.roll,mix(size,first[4],hold),s.fov,mix(o.x,first[6],hold),mix(o.y,first[7],hold)]);
   }
   const last=read(REST+.6,seat.position,seat.quaternion,seat.fov,pivot);
   // 減少動態時不繞圈，直接退到選片。
   if(low?.matches)rows=rows.filter(r=>r[0]<=LAUNCH);else last[1]-=360;
   rows.push(last);
   return rows;
 }
 let cached;
 function shot(page,hero,aspect,seat){
   const O=OrbitPath.now,pivot=V(...O.pivot),calm=!!low?.matches;
   if(cached?.O!==O||cached.aspect!==aspect||cached.calm!==calm)cached={O,aspect,calm,rows:keys(hero,aspect,pivot,seat)};
   const get=i=>track(cached.rows,i,page),q=E(get(2),get(1),get(3)),fov=get(5);
   return {quaternion:q,fov,position:V(get(6),get(7),get(4)/(2*Math.tan(fov*RAD/2))).applyQuaternion(q).add(pivot)};
 }
 // 三個朝向都以 ref 為準選同一側，轉到超過半圈時才不會中途換邊、整盒翻面。
 function turnTo(q,to,ref,k){
   const a=q.toArray(),b=to.toArray(),side=v=>Math.sign(v.reduce((n,x,i)=>n+x*ref.toArray()[i],0))||1;
   const m=side(a),n=side(b),dot=m*n*a.reduce((s,x,i)=>s+x*b[i],0),t=Math.acos(Math.min(1,Math.max(-1,dot))),d=Math.sin(t);
   const [u,w]=d<1e-4?[1-k,k]:[Math.sin((1-k)*t)/d,Math.sin(k*t)/d];
   q.set(...a.map((x,i)=>u*m*x+w*n*b[i])).normalize();
 }
 function pose(page,phase,now,seat,aspect){
   const O=OrbitPath.now,pivot=V(...O.pivot),{ring,path,halo,merge,perDegree,H}=O;
   function frameAt(s,flat){
     const p=V(...path.at(s)),d=V(...path.at(s+6)).sub(V(...path.at(s-6))).normalize();
     const out=p.clone().sub(pivot).setY(0).normalize().addScaledVector(up,.28);
     const want=up.clone().lerp(out,flat).normalize(),z=want.addScaledVector(d,-want.dot(d)).normalize();
     const x=d.clone().negate();
     return {p,q:new T.Quaternion().setFromRotationMatrix(turn.makeBasis(x,V().crossVectors(z,x),z))};
   }
   // 環線上的盒身站直、封面朝外，讓鏡頭繞到哪邊都看得到。
   const standing=(p,slope)=>({p,q:new T.Quaternion().setFromEuler(new T.Euler(-.12,Math.atan2(p.x-pivot.x,p.z-pivot.z)+.3,slope*.55,'YXZ'))});
   const polar=p=>[Math.atan2(pivot.x-p.x,p.z-pivot.z)/RAD,Math.hypot(p.x-pivot.x,p.z-pivot.z),p.y];
   const bounds=[],whole=Math.round(phase),k=ease(84,REST+.2,page),calm=low?.matches||MeadowScore.composing?0:ease(REST-.4,REST+1,page);
   let active=null,near=99;
   const settled=k===1;
   for(let j=0;j<6;j++){
     const g=cases[((5-j+whole)%6+6)%6],place=5-j+whole-phase,seatNo=(place%6+6)%6,s=O.travel(j,page);
     g.userData.selectable=settled&&(seatNo<3.4||seatNo>5.6);
     g.visible=s>-2.4;g.userData.cleared=s>=CLEARED;
     if(!g.visible)continue;
     // 首盒最先加速，末盒留在正前方，六盒在鏡頭繞到背後以前散滿一圈。
     const rank=5-j,seatAngle=H.from+H.step*rank+5*(page-83);
     const spread=ease(CLEAR-.25,82.5+.12*j,page);
     const q=mix(s,merge+(seatAngle-FIRST)*perDegree,spread);
     const a=frameAt(q,ease(15,62,q)),angle=FIRST+(q-merge)/perDegree;
     g.position.copy(a.p);g.quaternion.copy(a.q);
     const b=standing(V(...halo(angle)),(halo(angle+4)[1]-halo(angle-4)[1])/(8*perDegree));
     // 末盒沒有走到圓環，從出口旁直接滑進它的角度。
     const w=q>=merge?1:ease(CLEAR+.2,83.4,page);
     g.position.lerp(b.p,w);g.quaternion.slerp(b.q,ease(CLEAR-.6,82,page));
     const u=O.slotAt(place,aspect);
     if(k>.001){
       const c=standing(V(...ring.at(u)),(ring.at(u+6)[1]-ring.at(u-6)[1])/12);
       if(settled){g.position.copy(c.p);g.quaternion.copy(c.q)}
       else{
         // 沿著圓周收攏，不從機身中間抄近路。
         const m=polar(g.position),n=polar(c.p);
         if(rank>1&&m[0]<-20)m[0]+=360;if(rank>1&&n[0]<-20)n[0]+=360;
         const [x,rr,y]=m.map((v,i)=>mix(v,n[i],k));
         g.position.set(pivot.x-rr*Math.sin(x*RAD),y,pivot.z+rr*Math.cos(x*RAD));
         g.quaternion.slerp(c.q,k);
       }
       const fan=seatNo>5?0:seatNo;
       const face=seat.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-.1,.2+.13*fan,(10-6.5*fan+1.1*fan*fan)*RAD,'ZXY')));
       turnTo(g.quaternion,face,c.q,.86*ease(84.6,REST+.3,page));
     }
     // 靜候時像水面上的一列，起伏由前往後傳。
     const wave=now*.00078-place*.72;
     g.position.y+=calm*1.05*Math.sin(wave);
     g.position.addScaledVector(V(...ring.at(u+4)).sub(V(...ring.at(u-4))).normalize(),calm*1.5*Math.sin(wave*.61+.8));
     g.rotateZ(calm*.022*Math.sin(wave*.8));g.rotateY(calm*.045*Math.sin(wave*.53));
     // 玻璃同一刻只咬住一盒，亮膜由前盒尾端換到後盒前緣。
     const away=Math.abs(s-10);if(away<near&&s<30){near=away;active=g}
     g.updateWorldMatrix(true,true);bounds.push(g);
   }
   return {bounds,active,bright:active?ease(-2.4,2,O.travel(0,page))*(1-ease(17.6,22,O.travel(5,page))):0};
 }
 return {shot,pose};
}

// 兩個盒身沿 15 個方向投影，取分得最開的一個。小於零就是實際相碰，畫面上的前後遮擋不算。
function caseGap(T,g,h){
 const half=[...[7.1,6.25,.5],...(h.half||[7.1,6.25,.5])],axes=[g,h].map(o=>[0,1,2].map(i=>new T.Vector3().setComponent(i,1).applyQuaternion(o.quaternion)));
 const between=h.position.clone().sub(g.position);
 const tests=[...axes[0],...axes[1]];
 for(const a of axes[0])for(const b of axes[1]){const c=a.clone().cross(b);if(c.lengthSq()>1e-5)tests.push(c.normalize())}
 let gap=-Infinity;
 for(const n of tests)gap=Math.max(gap,Math.abs(between.dot(n))-axes.flat().reduce((r,a,i)=>r+half[i]*Math.abs(a.dot(n)),0));
 return gap;
}

// 只回報，不改值。把換一片的過程走一遍，看盒子在畫面上有沒有疊到、有沒有碰到電腦或太貼近鏡頭。
function checkLoop(T,rigs,seat,aspect){
 const groups=Array.from({length:6},()=>new T.Group()),{pose}=makeOrbit(T,groups,{matches:true}),v=new T.Vector3(),still=new T.Quaternion();
 const names={Breath:'螢幕',Tower:'主機',KeyboardPivot:'鍵盤',MousePlay:'滑鼠',SpeakerL:'左喇叭',SpeakerR:'右喇叭'};
 const parts=[...rigs].filter(([n])=>names[n]).map(([n,r])=>{
   const box=new T.Box3().copy(r.box).applyMatrix4(r.node.matrixWorld);
   return {name:names[n],position:box.getCenter(new T.Vector3()),quaternion:still,half:box.getSize(new T.Vector3()).multiplyScalar(.5).toArray()};
 });
 const facing=seat.quaternion.clone().invert(),tan=Math.tan(seat.fov*OrbitPath.RAD/2);
 // 盒角投影到畫面，單位是畫面高度的百分比。
 function outline(g){
   const p=[];
   for(const x of [-7.1,7.1])for(const y of [-6.25,6.25])for(const z of [-.5,.5]){
     v.set(x,y,z).applyQuaternion(g.quaternion).add(g.position).sub(seat.position).applyQuaternion(facing);
     if(v.z>-2)return null;
     p.push([-50*v.x/v.z/tan,-50*v.y/v.z/tan]);
   }
   p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
   const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
   const half=q=>{const s=[];for(const k of q){while(s.length>1&&cross(s.at(-2),s.at(-1),k)<=0)s.pop();s.push(k)}s.pop();return s};
   const hull=[...half(p),...half(p.slice().reverse())],xs=hull.map(q=>q[0]),ys=hull.map(q=>q[1]);
   return Math.min(...xs)<50*aspect&&Math.max(...xs)>-50*aspect&&Math.min(...ys)<50&&Math.max(...ys)>-50?hull:null;
 }
 function apart(A,B){
   let gap=-1e9;
   for(const [P,Q] of [[A,B],[B,A]])for(let i=0;i<P.length;i++){
     const a=P[i],b=P[(i+1)%P.length],n=[b[1]-a[1],a[0]-b[0]],l=Math.hypot(...n)||1,dot=k=>(k[0]*n[0]+k[1]*n[1])/l;
     gap=Math.max(gap,Math.min(...Q.map(dot))-Math.max(...P.map(dot)));
   }
   return gap;
 }
 const worst=new Map();
 // 同一類問題只留最嚴重的一刻。
 const put=(kind,value,step,text)=>{const old=worst.get(kind);if(!old||value<old.value)worst.set(kind,{value,step,text})};
 for(let n=0;n<=50;n++){
   const step=n/50,{bounds}=pose(100,step,0,seat,aspect),whole=Math.round(step);
   const no=j=>((5-j+whole-step)%6+6)%6;
   const label=j=>{const p=no(j);return p>5.02?'被換掉的那片':p<.5?'主片':'第 '+(Math.round(p)+1)+' 片'};
   const hulls=bounds.map(outline);
   bounds.forEach((g,j)=>{
     const lens=g.position.distanceTo(seat.position);
     // 開著近處虛化時，貼近的盒子會糊掉並淡出，不必提醒。
     if(lens<26&&SelectionFrame.read(aspect).near<=0)put('鏡頭',lens,step,label(j)+'離鏡頭只剩 '+lens.toFixed(0)+' 公分，會突然遮滿畫面');
     for(const p of parts){const gap=caseGap(T,g,p);if(gap<.3)put('機身',gap,step,label(j)+(gap<0?'碰到':'快碰到')+p.name)}
     for(let i=0;i<j;i++){
       if(caseGap(T,g,bounds[i])<.3)put('相碰',0,step,label(j)+'和'+label(i)+'撞在一起');
       if(hulls[i]&&hulls[j]){const gap=apart(hulls[i],hulls[j]);if(gap<.6)put('相疊',gap,step,label(j)+'和'+label(i)+'在畫面上'+(gap<0?'疊到':'幾乎貼住'))}
     }
   });
   if(!n&&!hulls[5])put('出鏡',0,0,'主片在畫面外');
 }
 return [...worst.values()];
}
