// 落桌以後的六條電線。充能的光沿著這裡給的線走，改路線只動這個檔案。
// 每條線有幾個落在桌上的點，工作室拖過的存在 草丘分鏡.js 的 cords，沒拖過的用下面的預設。
// 機身動起來時，靠近插頭的點先跟，中段晚一步，躺在桌上的段落留在原地。
const DeskCords=(()=>{
 // from、to 是兩端插座，rest 是電腦停在桌上、螢幕朝正前方時插座的位置（公分）。
 const table={
   KeyboardLead:{name:'鍵盤線',radius:.16,from:['KeyboardPivot','KeyboardLeadSocket',[-29,2.15,21.13]],to:['Tower','KeyboardEnd',[37.95,24.07,-32.84]],
     points:[[-24,.8,14.5],[-12,.2,12.2],[3,.2,14],[13.2,.2,11.4],[17.6,.2,1],[18,.2,-15],[18.6,.2,-32],[23.6,.2,-43.6],[31.8,2.2,-46.4],[36.4,11.5,-44.4]]},
   VideoLead:{name:'螢幕訊號線',radius:.21,from:['Head','VideoLeadSocket',[-17.2,18.17,-27.76]],to:['Tower','VideoEnd',[30.78,8.97,-33.11]],
     points:[[-15.4,11.5,-34],[-10,2.6,-35],[-1.5,.3,-29],[4,.3,-17],[4.8,.3,-4],[6.8,.3,3.2],[10.8,.3,5.8],[14.7,.3,3],[16,.3,-4.4],[15.8,.3,-19],[17,.3,-35],[23,.3,-42],[29,3,-41.2]]},
   MouseLead:{name:'滑鼠線',radius:.18,from:['MousePlay','MouseLeadSocket',[18.29,1.64,23.4]],to:['Tower','MouseEnd',[36.18,24.07,-32.84]],
     points:[[23,.5,18],[33,.2,17.8],[43.2,.2,15],[47.8,.2,3],[48.6,.2,-12],[48.4,.2,-26],[46.8,.2,-37],[42.4,.2,-44.6],[36.4,.3,-47.4],[31.6,3,-48.4],[31,9.6,-48],[33.6,17.6,-45.4]]},
   AudioLead:{name:'喇叭音源線',radius:.13,from:['HeadR','AudioLeadSocket',[10.36,16.98,-3.21]],to:['Tower','AudioEnd',[31.8,3.96,-32.84]],
     points:[[10.6,8.2,-8.4],[12,1,-11.8],[13,.15,-20],[13.6,.15,-32],[18.8,.15,-39],[26,.15,-42.6],[30.8,1,-41.4]]},
   Stereo_link:{name:'左右喇叭連接線',radius:.13,from:['Head','LinkSocket',[-34.36,18.98,-3.3]],to:['HeadR','Link_returnSocket',[11.61,19.67,-3.42]],
     points:[[-36.6,7.4,-9.6],[-35,.8,-14],[-28.6,.15,-22],[-17,.15,-28.4],[-4,.15,-25.4],[5.4,.15,-18],[9.6,1.2,-11.6],[11.4,10,-8.8]]},
   DC_supply:{name:'喇叭電源線',radius:.14,from:['Head','DC_barrelSocket',[-13.25,18.14,-27.2]],to:['HeadR','DC_plugSocket',[9.11,19.68,-3.25]],
     points:[[-11.6,9.4,-32.4],[-8,1,-32.2],[-1,.15,-25],[4,.15,-16],[8.2,.8,-11.6],[10.4,7.6,-9.4]]}
 };
 const names=Object.keys(table),LAG=.7,BOOT=3.2;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n)),smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x));
 const inside=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&Math.abs(p[0])<=120&&p[1]>=0&&p[1]<=80&&Math.abs(p[2])<=120;
 const okay=a=>Array.isArray(a)&&a.length>=2&&a.length<=24&&a.every(inside);
 const points=(name,doc=MeadowScore.document)=>okay(doc.cords?.[name])?doc.cords[name]:table[name].points;
 // 每個點離兩端多遠，決定它跟哪一端走、晚多久。拖曳時會換一份陣列，沒換就沿用。
 const cache=new Map();
 function weights(name){
   const list=points(name),old=cache.get(name);
   if(old?.list===list)return old;
   const c=table[name],all=[c.from[2],...list,c.to[2]],run=[0];
   for(let i=1;i<all.length;i++)run.push(run[i-1]+Math.hypot(...all[i].map((n,k)=>n-all[i-1][k])));
   const total=run.at(-1),reach=Math.min(.5*total,58),hang=Math.min(.42*total,36);
   const w={list,rows:list.map((_,i)=>{
     const a=run[i+1],b=total-a;
     // 高低牽動得遠一些，左右前後只帶動懸空的那一段，躺著的線不會被整條推擠。
     return {a:1-smooth(a/reach),b:1-smooth(b/reach),x:1-smooth(a/hang),y:1-smooth(b/hang),lag:LAG*smooth(Math.min(a,b)/36)};
   })};
   cache.set(name,w);return w;
 }
 // 一端插座相對於停在桌上時移動了多少。slow 是中段晚一步看到的姿勢。
 function pull(end,now,out,lag){
   const [part,,rest]=end;
   out.copy(now);
   if(lag>.01&&DeskPose.moving(lag)){
     // 用同一套動作往回推一點點，倒捲和中途跳進來都得到同一條線。
     const a=DeskPose.carry(part,rest,0,DeskCords.v[0]),b=DeskPose.carry(part,rest,lag,DeskCords.v[1]);
     out.sub(a).add(b);
   }
   out.x-=rest[0];out.y-=rest[1];out.z-=rest[2];
   return out;
 }
 const store=new Map();
 // 回傳由 F 到 B 的點列。同一條線每次重用同一組向量，不在每格配置記憶體。
 function route(name,F,B){
   const T=DeskPose.T,c=table[name],w=weights(name),n=w.list.length;
   DeskCords.v??=Array.from({length:4},()=>new T.Vector3());
   let out=store.get(name);
   if(out?.length!==n+6)store.set(name,out=Array.from({length:n+6},()=>new T.Vector3()));
   out.list=w.list;out[0].copy(F);out[n+5].copy(B);
   DeskPose.back(c.from[0],out[1]).multiplyScalar(BOOT).add(F);
   DeskPose.back(c.to[0],out[n+4]).multiplyScalar(BOOT).add(B);
   const [,,da,db]=DeskCords.v,floor=c.radius+.02;
   for(let i=0;i<n;i++){
     const p=w.list[i],r=w.rows[i],o=out[i+3];
     pull(c.from,F,da,r.lag);pull(c.to,B,db,r.lag);
     o.set(p[0]+da.x*r.x+db.x*r.y,p[1]+da.y*r.a+db.y*r.b,p[2]+da.z*r.x+db.z*r.y);
     o.y=Math.max(floor,o.y+DeskPose.sway(i,r)*Math.max(r.a,r.b));
   }
   // 護套外再順著原方向伸一小段才往下垂，手舉高時不會在接頭折成尖角。
   const lead=(at,boot,next,tip,v)=>{
     const far=boot.distanceTo(next);
     at.copy(boot).lerp(next,.24).addScaledVector(v.subVectors(boot,tip),Math.min(.6,.3*far/BOOT));
   };
   lead(out[2],out[1],out[3],F,da);lead(out[n+3],out[n+4],out[n+2],B,db);
   out[2].y=Math.max(floor,out[2].y);out[n+3].y=Math.max(floor,out[n+3].y);
   return out;
 }
 // 工作室用：畫面上這條線目前的完整點列。前後各三點是插頭和護套，中間的點可以拖。
 return {table,names,points,okay,route,v:null,shown:name=>store.get(name)};
})();

// 鍵盤線從桌面沿後緣進主機，影像線在主機和螢幕腳座的空隙繞回，滑鼠線貼桌沿主機外側進背板。
// j：0 鍵盤線、1 影像線、2 滑鼠線。F 是裝置端插座，B 是主機端插頭，回傳由 F 到 B 的點列。
function deskRoute(j,F,B,back,V){
 return DeskCords.route(DeskCords.names[j],F,B);
}

// 把幾個控制點排成一條平滑的管子。算式和 three 的向心曲線相同，但不在每格配置記憶體，
// 控制點沒動時整條沿用上一格。電腦停在桌上的段落，六條線因此幾乎不花時間。
// spaced：沿線等距取樣。沒開時照曲線參數取樣。
function cordShape(count,spaced){
 const at=new Float64Array(3*(count+1)),keep=new Float64Array(96),coef=new Float64Array(12*32),runs=new Float64Array(201);
 const position=new Float32Array(24*(count+1)),normal=new Float32Array(position.length),q=[0,0,0],ends=[[0,0,0],[0,0,0]];
 const ring=Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4),Math.sin(k*Math.PI/4)]);
 let used=0,fresh=false;
 const far=(a,b)=>((a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2)**.25;
 function point(n,u,out,o){
   const f=(n-1)*u;let i=Math.floor(f),t=f-i;
   if(t===0&&i===n-1){i=n-2;t=1}
   for(let k=0,c=i*12;k<3;k++,c+=4)out[o+k]=coef[c]+t*(coef[c+1]+t*(coef[c+2]+t*coef[c+3]));
 }
 function bend(list){
   const n=list.length,P=list.map(v=>[v.x,v.y,v.z]);
   for(let k=0;k<3;k++){ends[0][k]=2*P[0][k]-P[1][k];ends[1][k]=2*P[n-1][k]-P[n-2][k]}
   for(let i=0;i<n-1;i++){
     const a=i?P[i-1]:ends[0],b=P[i],c=P[i+1],d=i+2<n?P[i+2]:ends[1];
     let r=far(a,b),s=far(b,c),t=far(c,d);
     if(s<1e-4)s=1;if(r<1e-4)r=s;if(t<1e-4)t=s;
     for(let k=0;k<3;k++){
       const u=s*((b[k]-a[k])/r-(c[k]-a[k])/(r+s)+(c[k]-b[k])/s),v=s*((c[k]-b[k])/s-(d[k]-b[k])/(s+t)+(d[k]-c[k])/t),o=12*i+4*k;
       coef[o]=b[k];coef[o+1]=u;coef[o+2]=-3*b[k]+3*c[k]-2*u-v;coef[o+3]=2*b[k]-2*c[k]+u+v;
     }
   }
   if(!spaced){for(let i=0;i<=count;i++)point(n,i/count,at,3*i);return}
   let x=P[0][0],y=P[0][1],z=P[0][2];
   for(let i=1;i<=200;i++){point(n,i/200,q,0);runs[i]=runs[i-1]+Math.hypot(q[0]-x,q[1]-y,q[2]-z);[x,y,z]=q}
   for(let i=0,j=0;i<=count;i++){
     const goal=runs[200]*i/count;
     while(j<199&&runs[j+1]<=goal)j++;
     point(n,Math.min(1,(j+(goal-runs[j])/(runs[j+1]-runs[j]||1))/200),at,3*i);
   }
 }
 return {at,position,normal,
   // 控制點和上一格相同就回傳 false。
   lay(list){
     let same=fresh&&used===list.length;
     for(let i=0,k=0;i<list.length;i++)for(const v of [list[i].x,list[i].y,list[i].z]){if(keep[k]!==v){same=false;keep[k]=v}k++}
     if(same)return false;
     used=list.length;bend(list);return fresh=true;
   },
   spoil(){fresh=false},
   // 沿弧線平行搬移管徑，彎曲處也保有圓形截面。size 逐點給粗細。
   wrap(radius,size){
     let sx=1,sy=0,sz=0;
     for(let i=0;i<=count;i++){
       const a=3*Math.max(0,i-1),b=3*Math.min(count,i+1),c=3*i;
       let x=at[b]-at[a],y=at[b+1]-at[a+1],z=at[b+2]-at[a+2],l=Math.sqrt(x*x+y*y+z*z)||1;x/=l;y/=l;z/=l;
       if(!i&&Math.abs(x)>.95){sx=0;sy=1}
       let ux=y*sz-z*sy,uy=z*sx-x*sz,uz=x*sy-y*sx;l=Math.sqrt(ux*ux+uy*uy+uz*uz)||1;ux/=l;uy/=l;uz/=l;
       sx=uy*z-uz*y;sy=uz*x-ux*z;sz=ux*y-uy*x;l=Math.sqrt(sx*sx+sy*sy+sz*sz)||1;sx/=l;sy/=l;sz/=l;
       const r=radius*(size?size(i):1);
       for(let k=0,o=24*i;k<8;k++,o+=3){
         const e=ring[k][0],f=ring[k][1],nx=sx*e+ux*f,ny=sy*e+uy*f,nz=sz*e+uz*f;
         normal[o]=nx;normal[o+1]=ny;normal[o+2]=nz;
         position[o]=nx*r+at[c];position[o+1]=ny*r+at[c+1];position[o+2]=nz*r+at[c+2];
       }
     }
   }};
}
// 播放器每格都會重寫線的頂點。這裡記住原樣、換上桌面的走線，下一格開始前還回去。
// 走線沒變時連送進顯示卡都省下：版本號退回上次送出的那一版。
function cordSwap(geometry){
 const {position:a,normal:n}=geometry.attributes,was=[a.array.slice(),n.array.slice()];let on=false,sent=[-1,-1];
 return {
   get on(){return on},
   // 上一格沒換上桌面走線，代表顯示卡裡已是播放器的垂線。忘掉上次送出的版本，從頁首直接跳回桌面時才會重送。
   restore(){if(!on){sent[0]=-1;return}a.array.set(was[0]);n.array.set(was[1]);a.needsUpdate=n.needsUpdate=true;on=false},
   keep(){was[0].set(a.array);was[1].set(n.array);on=true},
   put(shape,changed){
     a.array.set(shape.position);n.array.set(shape.normal);
     if(changed||sent[0]<0){a.needsUpdate=n.needsUpdate=true;sent=[a.version,n.version]}
     else{a.version=sent[0];n.version=sent[1]}
   },
   forget(){sent[0]=-1}
 };
}

// 接頭的位置。畫面開始繪製時位置都已更新，手機直接讀，不必從頭往上重算一遍。
const cordEnd=(node,out)=>window.Quality?.light?out.setFromMatrixPosition(node.matrixWorld):node.getWorldPosition(out);

// 喇叭的三條細線在這裡直接畫。落桌以前仍是播放器的垂線。
function createSlack(scene,ease){
 const {T,parts}=DeskPose,F=new T.Vector3(),B=new T.Vector3();
 return ['AudioLead','DC_supply','Stereo_link'].map(name=>{
   const geo=scene.getObjectByName(name+'Cable')?.geometry;if(!geo)return;
   const a=geo.attributes.position,count=a.count/8-1,c=DeskCords.table[name],shape=cordShape(count),swap=cordSwap(geo),{at}=shape;
   return {reset:()=>swap.restore(),
     send(t){
       const k=ease(9,17,t);if(!k)return;
       swap.keep();
       cordEnd(parts(c.from[1]),F);cordEnd(parts(c.to[1]),B);
       if(k<1){shape.spoil();swap.forget()}
       const changed=shape.lay(DeskCords.route(name,F,B));
       if(changed){
         if(k<1)cordBlend(at,a.array,1-k);
         for(let i=1;i<at.length;i+=3)at[i]=Math.max(c.radius+.01,at[i]);
         shape.wrap(c.radius);
       }
       swap.put(shape,changed);
     }};
 }).filter(Boolean);
}
// 落桌途中，從播放器垂線的中心慢慢換成桌面的走線。
function cordBlend(at,array,k){
 for(let i=0,o=0;i<at.length;i+=3){
   let x=0,y=0,z=0;for(let j=0;j<8;j++,o+=3){x+=array[o];y+=array[o+1];z+=array[o+2]}
   at[i]+=(x*.125-at[i])*k;at[i+1]+=(y*.125-at[i+1])*k;at[i+2]+=(z*.125-at[i+2])*k;
 }
}
