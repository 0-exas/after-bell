// 電腦的動作。螢幕是頭、滑鼠是手、主機是身體。
// 每列是 [頁面百分比, 左右, 高, 前後, 俯仰, 轉向, 側傾]，單位公分與度，全部歸零就是停在桌上的原位。
// 姿勢只看捲到哪裡，倒捲與中途跳入都落在同一個姿勢。87% 選片就位以前每一列都要回到零。
const ACTING={
 amount:1,   // 整套動作的幅度，0 是完全不動
 breathe:1,  // 漂浮時的細微起伏
 head:[ // 螢幕加底座：離屏前蹲一下，再帶頭浮起
   [73.4,0,0,0,0,0,0],[74.6,0,0,-.9,-1.2,0,0],[75.35,0,0,.4,.7,0,0],[76.1,0,0,0,0,0,0],
   [79.7,0,0,0,0,0,0],[80.15,0,0,-1,2.4,0,0],[81.4,-3,11.5,0,-4,-8,3],[82.4,-3.5,8.8,0,1.5,-11,6],[83.3,-3,10.2,0,2,-3,-1],
   [84.4,-3,9.4,1,-2,9,-4.5],[85.4,-2,6.4,1,0,9,-2],[86.1,-.5,1.5,0,.4,3,0],[86.5,0,0,0,0,0,0]],
 neck:[ // 轉軸上的頭：只用 [百分比, 轉向, 俯仰]。先跟著觀眾轉，跟丟了，再從另一邊找回來
   [79.75,0,0],[80.15,4,5],[81.05,-32,-6],[81.8,-38,-2],[82.5,-34,5],[83.15,-10,6],[83.95,33,1],[84.6,41,-5],[85.35,37,-6],[85.95,23,3],[86.5,5,-1],[87,0,0]],
 body:[ // 主機：能量進來時挺一下，之後慢頭半拍，並往旁邊讓開
   [59.5,0,0,0,0,0,0],[62.4,0,0,0,-1.3,0,0],[65.2,0,0,0,0,0,0],
   [80,0,0,0,0,0,0],[80.55,0,0,-.4,1.6,0,0],[81.9,1.8,8.2,1.2,-2.5,-3.5,-4],[82.9,2.6,6.2,.8,-.5,-7,-2],[83.9,3,7.4,-.6,3,-3,3],
   [85,2.6,5.4,0,1,4,2.4],[85.95,1.2,1.8,0,0,2,.6],[86.6,0,0,0,0,0,0]],
 keys:[ // 鍵盤：最輕，晃得最久
   [80.1,0,0,0,0,0,0],[80.75,0,0,0,1.6,0,0],[82.1,-1,10,1,-7,-4,2],[83.1,-1,7,1,3,-7,-2],[84.2,0,8.4,2,5,-1,-3],
   [85.2,0,5.6,1.5,-2,4,1],[86.15,0,1.8,0,-1.4,1.6,0],[86.75,0,0,0,0,0,0]],
 hand:[ // 滑鼠：每出一盒抬一次手，送走末盒，最後才落回桌面點一下
   [74.4,0,0,0,0,0,0],[75,.8,0,-1.6,0,0,0],[75.4,.2,5.5,-.6,20,0,0],[75.75,0,2.8,0,4,0,0],[76.2,-.6,6.4,-.6,21,2,-2],[76.55,-.4,3.4,0,5,0,0],
   [77,-1.4,7.4,-.6,22,3,-3],[77.35,-1,4.2,0,6,0,0],[77.8,-2.2,8.4,-.4,23,4,-3],[78.15,-1.6,5,0,6,0,0],[78.6,-3,9.6,0,24,5,-4],[78.95,-2,6,.4,7,0,0],
   [79.4,-4,11,.4,26,6,-5],[79.95,2.5,5.2,3,-7,-8,3],[81,-14,24,5,25,26,-14],[81.8,-9,28,8,12,32,-10],[82.7,2,18,9,4,8,6],[83.6,7,14,11,10,-10,-4],
   [84.3,8,20,13,58,-14,4],[84.62,8,22,14,80,-14,4],[84.94,8,22,13,46,-14,4],[85.26,7.5,20,13,72,-12,4],[85.9,4,11,6,22,-6,3],[86.55,.4,3,.6,12,0,0],[86.95,0,0,0,0,0,0]]
};

// 走線、光影和機身讀同一份姿勢。
const DeskPose=(()=>{
 const RAD=Math.PI/180,ZERO=[0,0,0,0,0,0];
 // 旋轉以部件底面中心為準。half 是半寬與半深，傾斜時據此把低角墊到桌面上。
 const site={head:[-12,-9,13.6,11.1],body:[32,-10,10.1,23.2],keys:[-12,30,23.4,8.8],hand:[18.6,29,3.2,5.6]};
 const rigs={Breath:'head',Tower:'body',KeyboardPivot:'keys',MousePlay:'hand'},AXLE=[-12,-5];
 let page=0,amount=0,clock=0;
 // 經過每個姿勢時不衝過頭，停頓處速度歸零。
 function sample(rows,p,out){
   const n=rows.length,w=rows[0].length-1;
   if(p<=rows[0][0]||p>=rows[n-1][0]){const r=p<=rows[0][0]?rows[0]:rows[n-1];for(let c=0;c<w;c++)out[c]=r[c+1]*amount;return out}
   let i=0;while(rows[i+1][0]<p)i++;
   const h=rows[i+1][0]-rows[i][0],u=(p-rows[i][0])/h;
   for(let c=1;c<=w;c++){
     const slope=k=>(rows[k+1][c]-rows[k][c])/(rows[k+1][0]-rows[k][0]);
     const tangent=k=>{
       if(k===0||k===n-1)return 0;
       const a=slope(k-1),b=slope(k);if(a*b<=0)return 0;
       const g=rows[k][0]-rows[k-1][0],q=rows[k+1][0]-rows[k][0];
       return 3*(g+q)/((2*q+g)/a+(q+2*g)/b);
     };
     const a=rows[i][c],b=rows[i+1][c];
     out[c-1]=amount*(a*(1+2*u)*(1-u)**2+h*u*(1-u)**2*tangent(i)+b*u*u*(3-2*u)+h*u*u*(u-1)*tangent(i+1));
   }
   return out;
 }
 const act=[0,0,0,0,0,0],turn=[0,0],index={head:0,body:1.7,keys:3.1,hand:4.6};
 function pose(who,p,out=act){
   sample(ACTING[who],p,out);
   const [,,w,d]=site[who],y=out[1],air=amount*ACTING.breathe*Math.min(1,y/9),s=clock*.001+index[who];
   // 停下來看時仍在呼吸，離桌越高越明顯，落桌就停。
   out[1]+=air*.42*Math.sin(1.15*s);out[5]+=air*.35*Math.sin(.83*s);out[3]+=air*.3*Math.sin(.69*s);
   // 低角不陷進桌面。離得夠高時不補。
   const need=d*Math.abs(Math.sin(out[3]*RAD))+w*Math.abs(Math.sin(out[5]*RAD));
   out[1]+=Math.max(0,need-Math.max(0,out[1])*1.25);
   return out;
 }
 const api={T:null,parts:null,site,rigs,pose,
   get page(){return page},
   begin(p,motion,now){page=p;amount=motion*ACTING.amount;clock=now},
   neck(p=page,out=turn){return sample(ACTING.neck,p,out)},
   // 靜止不動的區段不用推算延遲。
   moving:lag=>amount>0&&page>59&&page<87+lag&&(page>73||page<67),
   // 把停在桌上時的一點帶到 lag 以前的姿勢。頭的部分另外繞轉軸轉。
   carry(part,rest,lag,v){
     const p=page-lag,head=part.startsWith('Head'),who=head?'head':rigs[part],s=site[who],q=api.q,e=api.e;
     v.set(...rest);
     if(head){
       const yaw=api.neck(p)[0]*RAD,c=Math.cos(yaw),n=Math.sin(yaw),x=v.x-AXLE[0],z=v.z-AXLE[1];
       v.x=AXLE[0]+x*c+z*n;v.z=AXLE[1]-x*n+z*c;
     }
     const a=pose(who,p);
     v.x-=s[0];v.z-=s[1];
     v.applyQuaternion(q.setFromEuler(e.set(a[3]*RAD,a[4]*RAD,a[5]*RAD,'YXZ')));
     v.x+=s[0]+a[0];v.y+=a[1];v.z+=s[1]+a[2];
     return v;
   },
   // 插頭朝外的方向。
   back(part,v){
     const node={Head:'PitchFollow',HeadR:'SpeakerR'}[part]||part;
     return v.set(0,0,-1).transformDirection(api.parts(node).matrixWorld);
   },
   // 懸空的線段隨時間輕晃，躺在桌上的不動。
   sway:(i,r)=>amount*ACTING.breathe*Math.min(1,Math.max(0,pose('head',page)[1])/9)*.35*Math.sin(clock*.0011+i*.9)*r.lag};
 return api;
})();

// 只在演出層抵消頁首的擺位。每次更新從原姿勢求解，倒捲不會寫回使用者的調值。
function createDesk({T,scene,parts,rigs},ease,low){
 const V=(...a)=>new T.Vector3(...a),identity=new T.Quaternion();
 Object.assign(DeskPose,{T,parts,q:new T.Quaternion(),e:new T.Euler()});
 let t=0;
 // 顯示器前方留出鍵盤線，數字鍵旁放滑鼠。兩個喇叭仍然掛在螢幕兩側。
 const sites=[
   ['Tower',32,-10,0,15.6],
   ['Breath',-12,-9,0,16.2],
   ['KeyboardPivot',-12,30,0,17],
   ['MousePlay',18.6,29,.055,16.6]
 ];
 for(const [name,x,z,yaw,end] of sites){
   const r=rigs.get(name),inv=new T.Quaternion(),level=new T.Quaternion().setFromAxisAngle(V(0,1,0),yaw);
   // 放在動畫之後更新。螢幕底座不再隨呼吸離地，活動改由上方轉軸承接。
   class Support extends T.Group {
     updateMatrix(){
       const k=ease(9,end,t);
       if(k){
         inv.copy(r.pivot.quaternion).invert();
         const bottom=r.node.position.y+r.hull.box.min.y;
         this.position.set(x,r.center.y-bottom,z).sub(r.pivot.position).applyQuaternion(inv).multiplyScalar(k);
         this.quaternion.copy(identity).slerp(inv.multiply(level),k);
       }else{
         this.position.set(0,0,0);this.quaternion.identity();
       }
       super.updateMatrix();
     }
   }
   const support=new Support();r.float.add(support);support.add(r.act);
 }
 const light=deskLight(T,scene);
 const act=(name,turn,move,pivot)=>MeadowActor.act(name,{turn,move,pivot});
 const base=[.5,0,.5],ear=[.5,.86,.5],still=[0,0,0],spec=[0,0,0,0,0,0],before=[0,0];
 let yaw=0,pitch=0,gaze=1,framing=false;
 for(const [name,axis] of [['Swivel','y'],['PitchFollow','x']]){
   const joint=parts(name),rot=joint.rotation,raw=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(rot),axis);
   // 建立模型.py 的 Wake 末姿。待機直接開工作室也要抬頭，拖工具時不追著游標轉。
   const neutral=axis==='y'?0:-2.6*Math.PI/180;
   Object.defineProperty(rot,axis,{get:raw.get,set(v){
     if(framing){raw.set.call(this,neutral-joint.parent.rotation[axis]);return;}
     raw.set.call(this,v*gaze+(axis==='y'?yaw:pitch));
   },configurable:true});
 }
 return (time,page)=>{
   t=time;
   framing=MeadowScore.composing;
   const E=(a,b)=>ease(a,b,t),pulse=(a,b)=>Math.sin(Math.PI*E(a,b)),motion=low.matches?0:1;
   // 就位以後一律用最後一格，選片時機身分毫不動。
   DeskPose.begin(framing?100:page,motion,performance.now());
   for(const name in DeskPose.rigs){
     const a=DeskPose.pose(DeskPose.rigs[name],DeskPose.page,spec);
     act(name,[a[3],a[4],a[5]],[a[0],a[1],a[2]],base);
   }
   light(E(39.8,46),pulse(39,51)+.92*pulse(49,57)+pulse(56,65));
   // 鍵盤消行 → 側看吸入的光 → 隨訊號回正。出盒時只在俯仰軸輕輕回彈。
   const press=pulse(37.4,46.9),catchLight=pulse(44.4,58.6),rise=pulse(55.4,63.5);
   const recoil=OrbitPath.now.launches.reduce((k,s)=>k+pulse(s.start,s.start+s.cross),0);
   gaze=1-E(4,9)+E(86.3,88.3);
   const [turn,nod]=DeskPose.neck(),late=DeskPose.neck(DeskPose.page-.3,before);
   const drag=turn-late[0],dip=nod-late[1];
   pitch=motion*Math.PI/180*(4*press+3*catchLight-4*rise+1.1*pulse(62.8,66.8)-2.35*recoil)+Math.PI/180*DeskPose.neck()[1];
   yaw=motion*Math.PI/180*(8*catchLight-1.9*rise)+Math.PI/180*turn;
   // 掛點隨螢幕轉，落桌與側看主機時也不往主機方向外推。甩頭時兩側喇叭像耳朵一樣晚到。
   for(const i of [-1,1]){
     const k=motion*(pulse(57+i*.19,61.7+i*.19)+.3*recoil),swing=Math.max(-5,Math.min(5,i*.22*drag-.3*dip));
     act(i<0?'SpeakerL':'SpeakerR',[1.5*k+swing,i*2.6*k,0],still,ear);
   }
 };
}

// 看不見的桌面。只有光落得到的地方才看得出它在那裡，沒有桌板與地平線，也不會遮住光碟。
// 影子分三層：貼著桌面的窄黑邊、離開以後變淡變大的柔影、主光投下的真實剪影（包含電線）。
function deskLight(T,scene){
 const shade={value:0},blue={value:0},COUNT=5;
 // 螢幕底座、懸在底座上方的機殼、主機、鍵盤、滑鼠：半寬、半深、離桌高度、圓角、中心前後偏移。
 const casters=[['head',13.6,11.1,0,11,4],['head',21,17,6.4,7,0],['body',10.1,23.2,.3,2.4,0],['keys',23.4,8.8,0,2,0],['hand',3.2,5.6,0,3,0]];
 const box=Array.from({length:COUNT},()=>new T.Vector4()),lift=Array.from({length:COUNT},()=>new T.Vector4()),screen=new T.Vector4(),spec=[0,0,0,0,0,0];
 const pool=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{noon:LightInk,shade,blue,box:{value:box},lift:{value:lift},screen:{value:screen}},
   vertexShader:`varying vec2 q;void main(){q=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 q;uniform float shade,blue,noon;uniform vec4 box[${COUNT}],lift[${COUNT}],screen;
     float rounded(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
     void main(){
       vec2 e=(q-vec2(5.,-2.))/vec2(118.,100.);
       float reach=smoothstep(0.,1.,1.-length(e));reach*=reach*(3.-reach)*.5;
       float lit=1.,rise=0.;
       for(int i=0;i<${COUNT};i++){
         float h=lift[i].z;
         vec2 p=q-box[i].xy-h*vec2(.31,-.22);
         float d=rounded(vec2(p.x*lift[i].x-p.y*lift[i].y,p.x*lift[i].y+p.y*lift[i].x),box[i].zw,lift[i].w);
         float core=1.-smoothstep(-.8-.55*h,.45+.9*h,d);
         lit*=1.-.96*core/(1.+.085*h);
         lit*=1.-.46*exp(-max(d,0.)/(4.2+.9*h))/(1.+.07*h);
         float ring=(d-1.-.55*h)/(3.+.6*h);
         rise+=exp(-ring*ring)*smoothstep(1.5,9.,h)*(i==1?0.:1.);
       }
       vec2 s=q-screen.xy;
       float ahead=dot(s,screen.zw),across=dot(s,vec2(screen.w,-screen.z))/(17.+.45*max(ahead,0.));
       float spill=smoothstep(3.,17.,ahead)*exp(-max(ahead,0.)/27.)*exp(-across*across);
       vec3 light=vec3(.10,.15,.345)+blue*vec3(.01,.055,.21)+spill*vec3(.03,.15,.22)+rise*vec3(.0,.035,.16);
       float dark=1.-lit;
       float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5;
       gl_FragColor=vec4(mix(light,vec3(.003,.007,.034),dark)+grain/255.,shade*reach*mix(.42+.16*spill,.95,dark)+grain/255.*step(.01,reach));
       // 白底的桌面沒有顏色，只看得到接觸的影子。
       if(noon>.5)gl_FragColor=vec4(.07,.08,.10,shade*reach*dark*.34);
     }`
 });
 // 真實剪影的邊緣依遮擋物離桌多遠變糊：貼著桌面時銳利，浮高以後化成一團。
 const cast=new T.ShadowMaterial({color:0x01030f,transparent:true,opacity:0,depthWrite:false});
 cast.customProgramCacheKey=()=>'desk-shadow';
 cast.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec2 deskAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndeskAt=vec2(position.x,-position.y);');
   sh.fragmentShader='varying vec2 deskAt;\n'+sh.fragmentShader.replace('void main() {',`
     float softShadow(){
       #if NUM_DIR_LIGHT_SHADOWS > 0
       vec3 c=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
       if(c.x<.01||c.x>.99||c.y<.01||c.y>.99||c.z>1.)return 0.;
       // 影子貼圖涵蓋 136 公分見方、225 公分深。
       float turn=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
       float gap=0.,hits=0.;
       for(int i=0;i<12;i++){
         float a=float(i)*2.39996+turn,r=sqrt((float(i)+.5)/12.)*7./136.;
         float d=c.z-unpackRGBAToDepth(texture2D(directionalShadowMap[0],c.xy+r*vec2(cos(a),sin(a))));
         if(d>.0012){gap+=d;hits+=1.;}
       }
       if(hits<.5)return 0.;
       float far=225.*gap/hits,wide=clamp(.3*far-.4,.16,9.)/136.,sum=0.;
       for(int i=0;i<20;i++){
         float a=float(i)*2.39996+turn,r=sqrt((float(i)+.5)/20.)*wide;
         sum+=step(.0012,c.z-unpackRGBAToDepth(texture2D(directionalShadowMap[0],c.xy+r*vec2(cos(a),sin(a)))));
       }
       return sum/20./(1.+.016*far);
       #else
       return 0.;
       #endif
     }
     void main() {`).replace('( 1.0 - getShadowMask() )','softShadow()*smoothstep(0.,.5,1.-length((deskAt-vec2(5.,-2.))/vec2(118.,100.)))');
 };
 const planes=[pool,cast].map((m,i)=>{
   const plane=new T.Mesh(new T.PlaneGeometry(250,214),m);
   plane.rotation.x=-Math.PI/2;plane.position.y=-.03+.01*i;plane.renderOrder=-2+i;plane.receiveShadow=!!i;
   scene.add(plane);return plane;
 });
 return (level,charge)=>{
   shade.value=level;blue.value=charge;cast.opacity=(LightInk.value?.26:.62)*level;
   for(const p of planes)p.visible=level>.001;
   if(level<=.001)return;
   casters.forEach(([who,w,d,h,round,z],i)=>{
     const [x,cz]=DeskPose.site[who],a=DeskPose.pose(who,DeskPose.page,spec),yaw=(a[4]+(i===1?DeskPose.neck()[0]:0))*Math.PI/180;
     box[i].set(x+a[0],cz+a[2]+z,w,d);lift[i].set(Math.cos(yaw),Math.sin(yaw),h+a[1],round);
     if(i===1)screen.set(x+a[0],cz+a[2]+4,Math.sin(yaw),Math.cos(yaw));
   });
 };
}
