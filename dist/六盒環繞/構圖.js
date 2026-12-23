// 選片鏡頭。位移以畫面高度的百分比為單位，角度用度，遠近相對於原鏡位。
// 透視只換鏡頭角度，並把鏡頭一起推近或拉遠，主片和電腦在畫面上大致留在原處。base 是量「遠近」時的鏡頭角度。
const SelectionFrame=(()=>{
 const fields={
   fov:['鏡頭透視強度',12,95,52,'°'],
   distance:['畫面遠近',35,300,100,'%'],
   lensX:['左右',-200,200,0,'%'],lensY:['上下',-200,200,0,'%'],
   lensYaw:['環繞',-180,180,0,'°'],lensPitch:['俯仰',-90,90,0,'°'],lensRoll:['側傾',-180,180,0,'°'],
   near:['近處虛化',0,100,50,'%'],trail:['動態模糊',0,100,50,'%'],
   base:['遠近基準',12,95,52,'°']
 };
 const defaults=Object.fromEntries(Object.entries(fields).map(([key,f])=>[key,f[3]]));
 const RAD=Math.PI/180;
 // 等效焦距以全片幅 24 公釐高的底片換算。
 const focal=fov=>12/Math.tan(fov*RAD/2),angle=mm=>2*Math.atan(12/mm)/RAD;
 const WIDEST=16,LONGEST=100;
 const strength=fov=>100*Math.log(LONGEST/focal(fov))/Math.log(LONGEST/WIDEST);
 const fovAt=n=>angle(LONGEST*(WIDEST/LONGEST)**(n/100));
 function validate(data){
   if(typeof data!=='object'||Array.isArray(data))throw Error('選片構圖格式有誤');
   for(const [key,n] of Object.entries(data)){
     if(!Object.hasOwn(fields,key)||!Number.isFinite(n)||n<fields[key][1]||n>fields[key][2])
       throw Error('選片構圖超出範圍');
   }
 }
 // 188 以前分成「電腦」和「鏡頭」兩組。六盒改為圍著電腦後兩組是同一件事，合成一組並保留原畫面。
 function upgrade(old){
   if(!old||'base' in old)return old;
   const o={fov:52,distance:100,lensX:0,lensY:0,lensYaw:0,lensPitch:0,lensRoll:0,pcX:0,pcY:0,pcYaw:0,pcPitch:0,pcRoll:0,...old};
   const turn=(yaw,pitch,roll)=>{
     const [a,b,c]=[yaw,pitch,roll].map(v=>v*RAD),[A,B,C,D,F,G]=[Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b),Math.cos(c),Math.sin(c)];
     return [[A*F+B*D*G,B*D*F-A*G,B*C],[C*G,C*F,-D],[A*D*G-B*F,B*G+A*D*F,A*C]];
   };
   const pc=turn(o.pcYaw,o.pcPitch,o.pcRoll),lens=turn(o.lensYaw,o.lensPitch,o.lensRoll);
   const m=[0,1,2].map(i=>[0,1,2].map(j=>pc[0][i]*lens[0][j]+pc[1][i]*lens[1][j]+pc[2][i]*lens[2][j]));
   const fix=(key,n)=>+Math.min(fields[key][2],Math.max(fields[key][1],n)).toFixed(2);
   return {fov:o.fov,base:o.fov,distance:o.distance,lensX:fix('lensX',o.lensX+o.pcX),lensY:fix('lensY',o.lensY+o.pcY),
     lensYaw:fix('lensYaw',Math.atan2(m[0][2],m[2][2])/RAD),lensPitch:fix('lensPitch',Math.asin(Math.max(-1,Math.min(1,-m[1][2])))/RAD),
     lensRoll:fix('lensRoll',Math.atan2(m[1][0],m[1][1])/RAD)};
 }
 // 未調整前的取景框，窄畫面退遠並把主片放低。直幅的上限讓平板和手機維持同樣的上下比例，不壓到片名。
 function frame(aspect){
   const narrow=aspect<=OrbitPath.NARROW,unit=Math.min(narrow?.47:1,aspect/(narrow?1.21:1.63));
   const z=187/unit,h=2*z*Math.tan(26*RAD);
   return {narrow,aspect,unit,z,h,dx:narrow?0:-Math.min(.175625*aspect,.39)*h,dy:(narrow?-.124:.01667)*h};
 }
 // 手機直幅另存一組，沒有存過就沿用電腦版。
 const slot=aspect=>aspect<=OrbitPath.NARROW?'compositionTall':'composition';
 const read=(aspect,doc=MeadowScore.document)=>({...defaults,...doc[slot(aspect)]||doc.composition});
 // 觀眾選片時的鏡頭。
 function seat(T,aspect,data=read(aspect)){
   const p=data,m=frame(aspect),center=new T.Vector3(1.5,18.5,5),unit=m.h*m.unit/100;
   const turn=(a,b,c)=>new T.Quaternion().setFromEuler(new T.Euler(a,b,c,'YXZ'));
   const quaternion=turn(-.215,.24,0).premultiply(turn(p.lensPitch*RAD,p.lensYaw*RAD,p.lensRoll*RAD));
   const from=Math.tan(p.base*RAD/2),to=Math.tan(p.fov*RAD/2),far=m.z*p.distance/100,k=2*far*from/m.h;
   const eye=new T.Vector3((m.dx-p.lensX*unit)*k,(m.dy-p.lensY*unit)*k,far);
   if(p.fov!==p.base){
     // 以主片和螢幕之間的深度當支點。兩者的位置差平均攤開，都只移動一點點。
     const back=quaternion.clone().invert(),refs=[[12,23,49],[-8,22,0]].map(a=>new T.Vector3(...a).sub(center).applyQuaternion(back));
     const middle=(refs[0].z+refs[1].z)/2,near=middle+(far-middle)*from/to;
     for(const axis of ['x','y']){
       let sum=0,weight=0;
       for(const r of refs){
         const seen=(r[axis]-eye[axis])/((far-r.z)*from),q=Math.max(4,near-r.z)*to;
         sum+=(r[axis]/q-seen)/q;weight+=1/q/q;
       }
       eye[axis]=sum/weight;
     }
     eye.z=near;
   }
   return {position:eye.applyQuaternion(quaternion).add(center),quaternion,fov:p.fov};
 }
 // 工作室從旁邊看整條軌跡。只換觀察的位置，觀眾的鏡頭不動。
 function look(T,aspect,{yaw,pitch,far}){
   const quaternion=new T.Quaternion().setFromEuler(new T.Euler(pitch*RAD,yaw*RAD,0,'YXZ'));
   return {quaternion,fov:35,position:new T.Vector3(0,0,far/Math.min(1,aspect/.9)).applyQuaternion(quaternion).add(new T.Vector3(...MeadowScore.document.orbit.pivot))};
 }
 // inspect 是工作室的觀察位置，step 是試走換片的進度，都不存檔。
 return {fields,validate,upgrade,slot,read,frame,seat,look,focal,strength,fovAt,inspect:null,step:0};
})();
