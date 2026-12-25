// 光碟底下的分層紙雕。三張圓形紙片套在中央卡榫外，被光碟壓平。光碟抬起多少，紙就跟著彈起多少。
// 圖在 盒內/<遊戲>-紙雕.js，由 設計素材/遊戲光碟紙封/紙雕/做紙雕.py 產生。
const PAPER={
  high:[8,17.5,28],  // 三層各浮多高。盒子寬 142
  span:121.67,       // 圖的整張寬度對應盒內幾個單位
  floor:-2.2,        // 收平時最底一張的高度，剛好貼著托盤
  ply:.42            // 收平時每張相隔多少
};
// 投影：每張紙看上面幾張的剪影，隔得越遠，影子越淡越散。光碟的影子也算進來。
const PAPER_SHADE=`uniform sampler2D masks;uniform vec4 lifts;uniform vec4 disc;
  float under(vec2 p,float me,vec3 who){
    float s=1.;
    for(int j=0;j<3;j++){float gap=lifts[j]-me;if(who[j]<.5||gap<.05)continue;
      vec2 q=(p+vec2(-.42,.55)*gap)/121.67+.5;float m=textureLod(masks,q,clamp(log2(1.+gap*.55),0.,4.5))[j];s*=1.-m*.62*exp(-gap/46.);}
    float h=max(0.,disc.z-me),d=length(p-disc.xy-vec2(.42,-.55)*h*.6),soft=1.5+h*.5;
    s*=1.-.72*exp(-h/50.)*(1.-smoothstep(60.-soft,60.+soft,d))*smoothstep(7.-soft,7.+soft,d);
    return s;
  }`;
// 其他五片的井底：一張印在深處的圖，換角度時像從窗口往裡看。
function deepWindow(T,u){
  const map=new T.Texture(),got={value:0};map.colorSpace=T.SRGBColorSpace;
  const m=new T.ShaderMaterial({uniforms:{...u,far:{value:map},got},vertexShader:'varying vec3 at,eye;void main(){at=position;eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 at,eye;uniform vec2 rest;uniform float deep,got;uniform sampler2D far,moth;${PAPER_SHADE}
    void main(){
      vec3 v=at-eye;vec2 slope=v.xy/-v.z-rest,rim=vec2(61.5,59.5)-abs(at.xy);
      vec3 c=texture2D(far,(at.xy+slope*46.*deep)/168.+.5).rgb*1.5*got+vec3(.002,.008,.05);
      // 中孔下面的金蝶停得更深，暖光往四周暈開。
      vec2 k=at.xy+slope*55.*deep;vec4 m=texture2D(moth,k/30.+.5);vec2 f=abs(k/30.);
      c*=mix(.42,1.,smoothstep(8.,40.,length(k)));c+=vec3(1.,.62,.2)*.17*exp(-dot(k,k)/260.);if(max(f.x,f.y)<.5)c+=m.rgb*m.a*1.2;
      c*=under(at.xy,-4.,vec3(1.));
      c*=.58+.42*smoothstep(0.,10.,min(rim.x,rim.y));
      c+=vec3(.30,.42,.8)*.10*exp(-pow((at.x*.6+at.y+slope.x*260.-20.)/22.,2.));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  m.wear=im=>{got.value=im?1:0;if(im)map.image=im;return map};return m;
}
function paperPop(T,u){
  const root=new T.Group();root.position.set(7,0,0);
  const share=Object.assign(u,{masks:{value:new T.Texture()},lifts:{value:new T.Vector4(-2.2,-1.8,-1.4,0)},disc:{value:new T.Vector4(0,0,0,0)}});
  const clampTo=(x,a,b)=>Math.min(b,Math.max(a,x)),geo=new T.RingGeometry(9.6,58.5,96,6),S=[0,1,2].map(()=>({x:0,v:0,ax:0,av:0,bx:0,bv:0,tx:0,ty:0,z:0}));
  const sheets=[0,1,2].map(k=>{
    const map=new T.Texture();map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    const g=new T.Group(),bow={value:0},lean={value:new T.Vector3(0,0,1)};root.add(g);
    // 最上面是印好的紙，下面兩張是同形狀的紙芯，看得見切邊的厚度。
    for(let n=2;n>=0;n--){
      const mat=new T.ShaderMaterial({transparent:true,side:n?T.FrontSide:T.DoubleSide,uniforms:{...share,map:{value:map},bow,lean,core:{value:n},me:{value:k}},
        vertexShader:`uniform float bow;varying vec3 at,eye;void main(){at=position;float r=length(position.xy)/58.5;vec3 p=position;p.z+=bow*(r*r-.45);eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader:`uniform sampler2D map;uniform float core,me;uniform vec2 rest;uniform vec3 lean;varying vec3 at,eye;${PAPER_SHADE}
          void main(){
            vec4 t=texture2D(map,at.xy/121.67+.5);float a=clamp((t.a-.5)/max(fwidth(t.a),.08)+.5,0.,1.);if(a<.03)discard;
            vec3 v=at-eye;vec2 slope=v.xy/-v.z-rest;float mine=me<.5?lifts.x:me<1.5?lifts.y:lifts.z,up=clamp((mine+2.)/18.,0.,1.);
            vec3 c=core>.5?mix(t.rgb,vec3(.42,.50,.78),.42)*(core>1.5?.62:.86):t.rgb*1.12;
            if(!gl_FrontFacing)c=vec3(.10,.15,.42);
            // 被光碟壓著時照不到光，免得亮色從光碟中孔先露出來。
            float day=mix(.03,1.,smoothstep(.09,.34,up));c*=day*under(at.xy,mine,me<.5?vec3(0.,1.,1.):me<1.5?vec3(0.,0.,1.):vec3(0.));
            // 紙面隨角度亮暗，金色與亮面的紙多一點流光。
            c*=.94+.55*dot(lean.xy,vec2(-.5,.7));
            float band=exp(-pow((at.x*.6+at.y+slope.x*240.+slope.y*120.-14.)/15.,2.)),foil=smoothstep(.10,.42,t.r-t.b);
            c+=(t.rgb*foil*1.1+vec3(.10,.14,.26)*.3*(1.-t.r))*band*day*step(core,.5);
            // 金蝶的光從中孔往上照，離得越近越暖。
            float r=length(at.xy);c+=vec3(1.,.60,.22)*exp(-(r-9.6)/7.)*.20*up;
            // 白紙受光也還是紙，不能亮到發光。
            float peak=max(c.r,max(c.g,c.b));c/=1.+max(0.,peak-.55)*.75;
            gl_FragColor=vec4(c,a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`});
      const m=new T.Mesh(geo,mat);m.renderOrder=-.5+k*.05-.01*n;m.raycast=()=>{};g.add(m);
    }
    return {g,map,bow,lean};
  });
  // 層與層之間的摺紙支條，抬起來才拉開。摺線朝內，收平時藏在紙下。
  const LEGS=[[.5,2.6,4.7],[1.5,3.6,5.6],[.9,3.05,5.1]],legs=LEGS.flatMap((l,k)=>l.map(t=>[k,t])),legPos=new Float32Array(legs.length*36),legGeo=new T.BufferGeometry();
  legGeo.setAttribute('position',new T.BufferAttribute(legPos,3).setUsage(T.DynamicDrawUsage));
  const leg=new T.Mesh(legGeo,new T.ShaderMaterial({side:T.DoubleSide,vertexShader:'varying vec3 p;void main(){p=(modelViewMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*vec4(p,1.);}',
    fragmentShader:`varying vec3 p;void main(){vec3 n=normalize(cross(dFdx(p),dFdy(p)));gl_FragColor=vec4(vec3(.022,.045,.19)*(.45+.75*abs(dot(n,normalize(vec3(-.5,.6,.62))))),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));leg.frustumCulled=false;leg.raycast=()=>{};root.add(leg);
  const A=new T.Vector3(),n=new T.Vector3(),q=new T.Quaternion(),on=[0,0,0];
  function fold(){
    let i=0;const put=v=>{legPos[i++]=v[0];legPos[i++]=v[1];legPos[i++]=v[2]};
    for(const [k,t] of legs){
      const c=Math.cos(t),s=Math.sin(t),R=56.6,half=2.7,far=PAPER.high[k]*CASE_FEEL.rise-(k?PAPER.high[k-1]*CASE_FEEL.rise:0);
      const spot=j=>{const o=j<0?null:S[j],x=c*R,y=s*R;return o?o.z+x*-o.ty+y*o.tx:-2.45};
      const lo=spot(k-1),hi=spot(k)-.3,h=Math.max(.02,hi-lo),L=far*.56+.6,push=Math.min(R-12,Math.sqrt(Math.max(0,L*L-h*h/4))),m=(lo+hi)/2;
      const at=(r,d,z)=>[c*r-s*d,s*r+c*d,z],a=at(R,-half,lo),b=at(R,half,lo),e=at(R-push,-half,m),f=at(R-push,half,m),g=at(R,-half,hi),w=at(R,half,hi);
      if(on[k])[a,b,f,a,f,e,e,f,w,e,w,g].forEach(put);else for(let z=0;z<12;z++)put([0,0,-2.45]);
    }
    legGeo.attributes.position.needsUpdate=true;
  }
  const spring=(s,x,v,to,hz,damp,dt)=>{const w=hz*6.2832;s[v]+=(w*w*(to-s[x])-2*damp*w*s[v])*dt;s[x]+=s[v]*dt};
  // 光碟此刻離紙面最近的高度。完全移開就不再壓著。
  const ringPts=Array.from({length:24},(_,k)=>[Math.cos(k*.2618),Math.sin(k*.2618)]);
  function ceiling(disc){
    n.set(0,0,1).applyQuaternion(disc.quaternion);const c=disc.position,R=60*disc.scale.x;if(Math.abs(n.z)<.25||c.z<-1.5)return 1e3;
    let low=1e3;const cx=c.x-7,cy=c.y,plane=(x,y)=>c.z-(n.x*(x-cx)+n.y*(y-cy))/n.z;
    for(const [a,b] of ringPts){
      A.set(a*R,b*R,-.9).applyQuaternion(disc.quaternion).add(c);A.x-=7;if(Math.hypot(A.x,A.y)<59.5)low=Math.min(low,A.z);
      const x=a*58.5,y=b*58.5,z=plane(x,y);if(Math.hypot(x-cx,y-cy,z-c.z)<R)low=Math.min(low,z-.9); // 斜著的光碟只壓得到它真正蓋住的地方
    }
    return low;
  }
  return {root,S,ceiling,
    top:()=>on[2]||on[1]||on[0]?PAPER.high[2]*CASE_FEEL.rise:0,
    reset(){for(const s of S)s.x=s.v=s.ax=s.av=s.bx=s.bv=0},
    bare(){on.fill(0);for(const o of sheets)o.g.visible=false;leg.visible=false;share.lifts.value.set(-99,-99,-99,0)},
    // 一張一格上傳，全部到齊才一起出現，再從壓平的狀態彈起來。
    async wear(list,mask,upload,late){
      for(let k=0;k<3;k++){sheets[k].map.image=list[k];await upload(sheets[k].map);if(late())return}
      share.masks.value.image=mask;await upload(share.masks.value);if(late())return;
      on.fill(1);for(const o of sheets)o.g.visible=true;leg.visible=true;this.reset();
    },
    step(disc,dt,still,open){
      const lid=ceiling(disc),dx=disc.position.x-7,dy=disc.position.y,off=Math.hypot(dx,dy)||1,C=CASE_FEEL,room=Math.max(0,lid-.5-(PAPER.floor+PAPER.ply*2)),top=PAPER.high[2]*C.rise,near=top?Math.min(1,room/top):0;
      // 光碟往一邊滑走，先露出來的那一邊先翹起來。
      const peel=clampTo(room/14,0,1)*Math.max(0,1-Math.abs(off-34)/34)*.085*C.rise;let stir=false;
      let below=null;const steps=Math.max(1,Math.ceil(dt/.005)),ds=dt/steps;
      S.forEach((s,k)=>{
        const to=PAPER.high[k]*C.rise*near*open,damp=still?1:1.02-.78*C.bounce,most=Math.max(0,room-PAPER.ply*(2-k)*.5);
        for(let i=0;i<steps;i++){spring(s,'x','v',to,3.5-.55*k,damp,ds);spring(s,'ax','av',-dy/off*peel*(.5+.25*k),2.6-.3*k,damp,ds);spring(s,'bx','bv',dx/off*peel*(.5+.25*k),2.6-.3*k,damp,ds);
          if(s.x<0){s.x=0;s.v=Math.max(0,s.v)}}
        // 翹起時最高的一角也不能碰到光碟。
        const swing=58.5*Math.hypot(s.ax,s.bx),cap=Math.max(0,most-swing);if(s.x>cap){s.x=cap;s.v=Math.min(0,s.v)}
        const limit=Math.min(1,(s.x+PAPER.ply*k)/(swing+.001)),ax=s.ax*limit,bx=s.bx*limit;
        s.tx=ax;s.ty=bx;if(Math.abs(to-s.x)>.03&&s.x<cap-.01||Math.abs(s.v)>.05||Math.abs(s.av)>.002||Math.abs(s.bv)>.002)stir=true;
        const o=sheets[k];
        // 紙浮起來才看得到厚度，收平時幾乎沒有。
        const thick=.1+.3*Math.min(1,s.x/4);for(const m of o.g.children)m.position.z=-thick*m.material.uniforms.core.value;
        o.bow.value=clampTo(-s.v*.012,-1.6,1.6)*Math.min(1,s.x/4);o.lean.value.set(0,0,1).applyQuaternion(root.parent?root.parent.quaternion:q).applyQuaternion(q.copy(view()).invert());
      });
      // 上面的紙壓著下面的紙：下層不能超過上層，翹的角度差也不能大到邊緣相碰。
      for(let k=1;k>=0;k--){const a=S[k],b=S[k+1];if(a.x>b.x){a.x=b.x;a.v=Math.min(a.v,b.v)}}
      S.forEach((s,k)=>{
        s.z=PAPER.floor+PAPER.ply*k+s.x;const g=sheets[k].g;let ax=s.tx,bx=s.ty;
        if(below){const room=Math.max(0,s.z-below.z-.3)/58.5*.7,ox=ax-below.tx,oy=bx-below.ty,far=Math.hypot(ox,oy)||1,t=Math.min(1,room/far);ax=below.tx+ox*t;bx=below.ty+oy*t}
        s.tx=ax;s.ty=bx;g.position.z=s.z;g.rotation.set(ax,bx,0);below=s;
      });
      if(on[0])share.lifts.value.set(S[0].z,S[1].z,S[2].z,0);share.disc.value.set(dx,dy,disc.position.z-.9,0);
      if(leg.visible)fold();
      root.updateWorldMatrix(false,true); // 這一格就畫在新位置，不慢一格
      return stir;
    }};
  function view(){return window.CaseInside?.camera?.quaternion||q.identity()}
}
