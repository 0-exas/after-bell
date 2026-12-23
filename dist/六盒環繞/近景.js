// 換片時，被換掉的盒子會從鏡頭旁飛過。靠近鏡頭後把它抽出來單獨畫一層，
// 依距離虛化、依畫面上的移動方向拖出殘影，再疊回畫面。後面的電腦與文字保持清楚。
// 白話說，像相機對焦在主片上，太近的東西自然糊掉。
const NEAR_LOOK={
 start:.82,    // 比主片近到幾成時開始虛化
 full:.34,     // 近到幾成時最糊
 radius:.06,   // 最糊時的光圈半徑，相對於畫面高度，強度 100% 時
 shutter:42,   // 殘影涵蓋多少毫秒的移動，強度 100% 時
 reach:.3,     // 殘影最長佔畫面高度多少
 fade:[.30,.14] // 幾乎貼上鏡頭時淡出，免得突然遮滿畫面
};
function nearPass({T,scene,camera,renderer},cases,ease){
 const LAYER=7,eye=new T.PerspectiveCamera();
 eye.layers.set(LAYER);eye.matrixAutoUpdate=false;eye.matrixWorldAutoUpdate=false;
 for(const g of [...cases,cases.batch].filter(Boolean))g.traverse(o=>o.layers.enable(LAYER));
 const image=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
   samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});
 const u={
   layer:{value:image.texture},rect:{value:new T.Vector4(-1,-1,1,1)},view:{value:new T.Vector2(1,1)},
   plane:{value:new T.Matrix3()},past:{value:new T.Matrix3()},depths:{value:new T.Vector2(1,1)},
   blur:{value:new T.Vector3()},streak:{value:new T.Vector2()},opacity:{value:0}
 };
 const sheet=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:u,depthTest:false,depthWrite:false,transparent:true,premultipliedAlpha:true,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
   vertexShader:`uniform vec4 rect;varying vec2 ndc;
     void main(){ndc=mix(rect.xy,rect.zw,position.xy*.5+.5);gl_Position=vec4(ndc,0.,1.);}`,
   fragmentShader:`uniform sampler2D layer;uniform vec2 view,depths,streak;uniform mat3 plane,past;uniform vec3 blur;uniform float opacity;
     varying vec2 ndc;
     void main(){
       // 由盒面所在的平面算出每個像素的遠近與上一刻的位置，盒子斜著飛時近的一側更糊、拖得更長。
       vec3 q=plane*vec3(ndc,1.),was=past*vec3(ndc,1.);
       float near=clamp(q.z,depths.x,depths.y);
       float r=blur.z*smoothstep(0.,1.,(near-blur.x)/(blur.y-blur.x));
       vec2 v=was.z>1e-5?(ndc-was.xy/was.z)*.5*view*streak.x:vec2(0.);
       float len=length(v);v*=min(1.,streak.y/max(len,1e-4));len=min(len,streak.y);
       // 取樣點之間用較小的縮圖補滿，再逐像素錯開，殘影才不會出現條紋。
       float lod=log2(max(1.,max(r*.4,len*.085)));
       float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       vec4 sum=vec4(0.);vec2 uv=ndc*.5+.5;
       for(int i=0;i<48;i++){
         float n=float(i)+.5,a=n*2.399963+grain*6.2832;
         vec2 at=sqrt(n/48.)*r*vec2(cos(a),sin(a))+v*(fract(n*.754878+grain)-.5);
         sum+=textureLod(layer,uv+at/view,lod);
       }
       sum/=48.;
       if(sum.a<.002)discard;
       gl_FragColor=vec4(sum.rgb/sum.a,sum.a);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       gl_FragColor.a*=opacity;gl_FragColor.rgb*=gl_FragColor.a;
     }`
 }));
 sheet.frustumCulled=false;
 const flat=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);flat.add(sheet);
 const size=new T.Vector2(),v=new T.Vector4(),project=new T.Matrix4(),old=new Map();
 let picked=[],look={},warmed=false;
 // 盒面（z=0）投影到畫面的 3×3 對應。
 const face=m=>{const e=m.elements;return new T.Matrix3().set(e[0],e[4],e[12],e[1],e[5],e[13],e[3],e[7],e[15])};
 // 在主畫面繪製前挑出太近的盒子。focus 是鏡頭到主片的距離。
 function split(focus,gate,composition){
   picked=[];look={focus,...composition};
   if(gate<=0||look.near<=0&&look.trail<=0)return;
   for(const g of cases){
     if(!g.visible)continue;
     const depth=-v.set(g.position.x,g.position.y,g.position.z,1).applyMatrix4(camera.matrixWorldInverse).z;
     if(depth>focus*(NEAR_LOOK.start+.1)||depth<-12)continue;
     g.visible=false;picked.push({g,depth});
   }
   picked.sort((a,b)=>b.depth-a.depth);
 }
 function overlay(){
   const autoClear=renderer.autoClear,target=renderer.getRenderTarget();
   renderer.autoClear=false;renderer.setRenderTarget(null);renderer.render(flat,lens);
   renderer.autoClear=autoClear;renderer.setRenderTarget(target);
 }
 function after(now){
   if(!warmed){
     // 載入時先畫一次看不見的，第一次換片才不會卡。
     warmed=true;scene.traverse(o=>{if(o.isLight)o.layers.enable(LAYER)});
     u.rect.value.set(-1,-1,-1,-1);overlay();
   }
   project.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   const visible=picked.map(p=>p.g);
   for(const g of visible)g.visible=true;
   if(visible.length){
     renderer.getDrawingBufferSize(size);
     if(image.width!==size.x||image.height!==size.y)image.setSize(size.x,size.y);
     camera.matrixWorld.decompose(eye.position,eye.quaternion,eye.scale);
     eye.matrix.copy(camera.matrixWorld);eye.matrixWorld.copy(camera.matrixWorld);eye.matrixWorldInverse.copy(camera.matrixWorldInverse);
     eye.projectionMatrix.copy(camera.projectionMatrix);eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
   }
   for(const {g,depth} of picked){
     const {focus}=look,now3=face(project.clone().multiply(g.matrixWorld)),before=old.get(g);
     if(Math.abs(now3.determinant())<1e-9)continue;
     let a=1e9,b=-1e9,l=1e9,r=-1e9,d=1e9,t=-1e9,cut=false;
     for(const x of [-72,72])for(const y of [-64,64])for(const z of [-5,5]){
       v.set(x,y,z,1).applyMatrix4(g.matrixWorld).applyMatrix4(project);
       if(v.w<1.2){cut=true;continue}
       a=Math.min(a,1/v.w);b=Math.max(b,1/v.w);l=Math.min(l,v.x/v.w);r=Math.max(r,v.x/v.w);d=Math.min(d,v.y/v.w);t=Math.max(t,v.y/v.w);
     }
     if(b<0||!cut&&(l>1.3||r<-1.3||d>1.3||t<-1.3))continue;
     u.view.value.copy(size);
     u.plane.value.copy(now3).invert();
     const dt=before?now-before.now:0,moving=dt>1&&dt<70;
     u.past.value.copy(moving?before.face:now3).multiply(u.plane.value);
     u.depths.value.set(a,cut?.8:b);
     u.blur.value.set(1/(NEAR_LOOK.start*focus),1/(NEAR_LOOK.full*focus),NEAR_LOOK.radius*size.y*look.near/100);
     u.streak.value.set(moving?NEAR_LOOK.shutter*look.trail/100/dt:0,NEAR_LOOK.reach*size.y);
     u.opacity.value=ease(NEAR_LOOK.fade[1]*focus,NEAR_LOOK.fade[0]*focus,depth);
     if(!u.opacity.value)continue;
     const pad=2*(NEAR_LOOK.radius+NEAR_LOOK.reach/2),px=pad*size.y/size.x;
     if(cut)u.rect.value.set(-1,-1,1,1);
     else u.rect.value.set(Math.max(-1,l-px),Math.max(-1,d-pad),Math.min(1,r+px),Math.min(1,t+pad));
     const shown=cases.map(c=>c.visible),hook=scene.onBeforeRender,update=scene.matrixWorldAutoUpdate,
       shadow=renderer.shadowMap.autoUpdate,alpha=renderer.getClearAlpha(),background=scene.background,target=renderer.getRenderTarget();
     for(const c of cases)c.visible=c===g;
     scene.onBeforeRender=()=>{};scene.matrixWorldAutoUpdate=false;renderer.shadowMap.autoUpdate=false;scene.background=null;
     renderer.setRenderTarget(image);renderer.setClearAlpha(0);renderer.clear();renderer.render(scene,eye);
     renderer.setClearAlpha(alpha);renderer.setRenderTarget(target);
     scene.onBeforeRender=hook;scene.matrixWorldAutoUpdate=update;renderer.shadowMap.autoUpdate=shadow;scene.background=background;
     cases.forEach((c,i)=>c.visible=shown[i]);
     overlay();
   }
   // 記下這一格的位置，下一格才知道往哪裡移動、移了多遠。
   for(const g of cases)if(g.visible)old.set(g,{now,face:face(project.clone().multiply(g.matrixWorld))});else old.delete(g);
   picked=[];
 }
 return {split,after};
}
