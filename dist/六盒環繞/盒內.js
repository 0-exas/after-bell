// 開盒後拿在手上的光碟盒：小冊子上的作者簽名、光碟底下的分層紙雕、碰哪裡哪裡沉的手感。
// 做法是接在 開盒.js 後面，把 createAlbum 包一層。開盒、放片、退片的流程仍由 開盒.js 管，這裡只接手盒內與姿態。
// 白話說：每片的圖各自一包，選片停在那一片時才下載。沒下載到就退回原本只有簽名的內頁，不影響遊玩。
const CASE_FEEL={
  // 手感與擺位都是使用者調定的數值。要再調，開 後台/試作頁/光碟盒小樣.html 用面板拉，調好按「複製數值」
  tilt:10.5,    // 碰到邊角時最多沉幾度
  weight:.5,    // 重量。越大起步越慢
  settle:.65,   // 回穩。1 是直接停住，越小越會晃
  lag:.2,       // 盒蓋與光碟慢多少跟上
  depth:.8,     // 底卡的井有多深
  pen:.95,      // 筆粗
  write:1.5,    // 寫完作者名要幾秒
  rise:1,       // 拿起光碟時紙雕浮多高。0 是不浮起
  bounce:.8,   // 紙的彈性。越大越會晃
  // 放入光碟：拔起、朝托盤滑開、紙雕彈起、落座，盒子才讓開
  pace:1,       // 整段快慢。越大越慢
  show:.45,     // 光碟離開後，紙雕多留幾秒
  // 展開後的擺位。wide 是使用者調定的電腦版，tall 是照同一種斜放替直式畫面設計的
  wide:{ry:-39.5,rx:-28,rz:-22,lid:145.5,dx:-11,dy:6.5,size:95.5},
  tall:{ry:-33,rx:-30,rz:-35,lid:146,dx:-4,dy:3.5,size:118}
};
// ry 左右轉、rx 俯仰、rz 側傾、lid 盒蓋打開幾度，單位都是度。dx、dy 是往右、往下移畫面的百分之幾，size 是大小百分比。
// 每片光碟的反光略有不同：film 是虹彩偏哪個顏色，tint 是最亮那幾道流光的紅綠藍比例。大面積仍是同一種藍紫。
const DISC_SHEEN={shaft:{film:550,tint:[1,1,1]},gold:{film:560,tint:[1.42,1.1,.5]},tower:{film:538,tint:[.55,1.14,1.22]},mines:{film:550,tint:[.92,1.2,.74]},volley:{film:562,tint:[1.5,.86,.66]},dad:{film:545,tint:[1.3,.66,1.34]}};
const CaseArt={}; // 六盒環繞/盒內/ 的圖檔載入後放進這裡
(()=>{
const placing=()=>CASE_FEEL[innerWidth/innerHeight<=1.12?'tall':'wide'];
const calm=matchMedia('(prefers-reduced-motion:reduce)'),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x));
const redraw=()=>dispatchEvent(new Event('scorechange'));
// 後台面板用的開關：old 看以前那版，still 是擺位時不跟游標晃。觀眾版不會動到。
// brief 是 255 以前的放入動作，盒子一開始就退場。
const desk={old:false,still:false,brief:false};
// 圖用 script 載入，直接雙擊 index.html 也讀得到。
const packs={};
const pack=name=>packs[name]||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='dist/六盒環繞/盒內/'+name+'.js';s.onload=()=>CaseArt[name]?ok(CaseArt[name]):no();s.onerror=()=>{delete packs[name];s.remove();no(new Error('沒讀到 '+name))};document.head.append(s)});

/* ── 手寫：照筆順一筆一筆寫，速度與粗細跟著筆走 ── */
// 下樓梯照原本的排法，其他五片在 做圖.py 排好了。每個字是幾筆，0 是換行。
function letters(P){
  if(P.lines)return [...P.lines,0];
  const out=[],hand=P.hand;
  for(const line of [{text:'草薙昭彦',x:66,y:292,scale:.545,gap:46,drop:[0,7,16,-5]},{text:'NAGI-P SOFT',x:318,y:556,scale:.37,gap:null,drop:[]}]){
    let at=line.x;const base=line.gap===null?hand.N[0].reduce((m,p)=>Math.min(m,p[0]),1e9):0;
    [...line.text].forEach((ch,i)=>{
      if(ch===' ')return;
      const all=hand[ch].flat(),left=Math.min(...all.map(p=>p[0])),right=Math.max(...all.map(p=>p[0]));
      const ox=line.gap===null?line.x-base*line.scale:at-left*line.scale,oy=line.y+(line.drop[i]||0)-(line.gap===null?570*line.scale:0);
      out.push(hand[ch].map(raw=>raw.map(([x,y,r])=>[ox+x*line.scale,oy+y*line.scale,r*line.scale])));
      at+=(right-left)*line.scale+(line.gap||0);
    });
    out.push(0);
  }
  return out;
}
function penman(P){
  const strokes=[];let clock=0,last=null;
  for(const letter of letters(P)){
    if(!letter){clock+=150;continue}
    for(const pts of letter){
      const len=[0];for(let k=1;k<pts.length;k++)len.push(len[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));
      // 提筆移到下一筆的起點也要時間，換字、換行停得久一點。
      if(last)clock+=26+Math.hypot(pts[0][0]-last[0],pts[0][1]-last[1])*.42;
      const total=len.at(-1),time=34+13*Math.pow(total,.62);
      strokes.push({pts,len,total,from:clock,time,tone:(strokes.length*.618)%1});
      clock+=time;last=pts.at(-1);
    }
    clock+=34;
  }
  for(const s of strokes){s.from/=clock;s.time/=clock}
  // 漆筆的顏色：下筆與收筆積得厚、比較亮，快的地方薄一點。
  const ink=(k,tone)=>{const t=clamp(.55+.45*Math.abs(2*k-1)**1.6-.16*tone,0,1);return `rgb(${226+29*t|0},${208+36*t|0},${158+46*t|0})`};
  const press=(s,k,k0)=>{const along=s.len[k]/s.total;return k0*(1-.2*smooth((along-.8)/.2))*(1+.07*Math.sin(along*9+s.tone*20))};
  // 起筆、收筆慢，中段快。back 反過來查：寫到這一筆的幾成，要花掉幾成時間。
  const back=new Float32Array(257);for(let n=0,u=0;n<257;n++){while(u<1&&.32*u+.68*smooth(u)<n/256)u+=.0005;back[n]=Math.min(1,u)}
  return {
    // 整幅字一次畫完。
    draw(pen,k0){
      for(const s of strokes)for(let k=1;k<s.pts.length;k++){
        const [x,y,r]=s.pts[k],[a,b,q]=s.pts[k-1];
        pen.strokeStyle=ink(s.len[k]/s.total,s.tone);pen.lineWidth=Math.max(1,(q+r)*press(s,k,k0));pen.beginPath();pen.moveTo(a,b);pen.lineTo(x,y);pen.stroke();
      }
    },
    // 每一點是整段書寫的幾成時才寫到，沒有墨的地方是 2。place 把字的座標換成圖上的格子，z 是放大幾倍。
    when(w,h,place,z,k0){
      const core=new Float32Array(w*h).fill(2),near=new Float32Array(w*h).fill(99),rim=new Float32Array(w*h).fill(2);
      for(const s of strokes)for(let k=1;k<s.pts.length;k++){
        const [ax,ay]=place(s.pts[k-1]),[bx,by]=place(s.pts[k]),L=Math.hypot(bx-ax,by-ay)||1e-4,ux=(bx-ax)/L,uy=(by-ay)/L,R=Math.max(.5,(s.pts[k][2]+s.pts[k-1][2])*press(s,k,k0)/2)*z,M=R+3;
        for(let y=Math.max(0,Math.floor(Math.min(ay,by)-M));y<=Math.min(h-1,Math.max(ay,by)+M);y++)for(let x=Math.max(0,Math.floor(Math.min(ax,bx)-M));x<=Math.min(w-1,Math.max(ax,bx)+M);x++){
          const along=(x+.5-ax)*ux+(y+.5-ay)*uy,side=(x+.5-ax)*uy-(y+.5-ay)*ux,off=Math.hypot(side,along-clamp(along,0,L));if(off>M)continue;
          // 筆尖是圓的，前緣先碰到這一點。
          const tip=clamp(along-Math.sqrt(Math.max(0,R*R-side*side)),0,L)/L,done=(s.len[k-1]+(s.len[k]-s.len[k-1])*tip)/(s.total||1),t=s.from+s.time*back[Math.round(clamp(done,0,1)*256)],n=y*w+x;
          if(off<=R)core[n]=Math.min(core[n],t);else if(off-R<near[n]){near[n]=off-R;rim[n]=t}
        }
      }
      // 筆畫外緣多留幾格，邊緣的柔化才不會缺一圈。
      for(let n=0;n<core.length;n++)if(core[n]>1)core[n]=rim[n];
      return core;
    }
  };
}

/* ── 盒內：真的小冊子、卡扣、底卡 ── */
function furnish(ctx,cases){
  const {T,renderer}=ctx;let home=-1,ready=false,failed=false,showing=false,dawn=1,came=0;
  let env=null;cases[0].traverse(o=>{env||=o.material?.envMap});
  const W=120,H=117.6,shown=[],add=(host,mesh)=>{mesh.visible=false;shown.push([host,mesh]);return mesh};
  const fine=window.Quality?.phone?1:1.5; // 手機的盒子小，內頁少畫一半的點
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const texture=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(12,renderer.capabilities.getMaxAnisotropy());return t};
  // 紙被上下兩對卡扣壓著，中間微微拱起，靠外的邊有一點翹，右邊是騎馬釘的摺線。
  const bend=(x,y)=>{const u=x/(W/2),v=y/(H/2);return 1.05*(1-v*v)*(1-.35*u*u)+.75*Math.pow(clamp((-u-.55)/.45,0,1),2)*(1-.5*v*v)-1.05*Math.pow(clamp((u-.86)/.14,0,1),2)};
  function sheet(x0,y0,x1,y1,sx,sy,z=0){
    const geo=new T.PlaneGeometry(x1-x0,y1-y0,sx,sy).translate((x0+x1)/2,(y0+y1)/2,0),p=geo.attributes.position;
    for(let k=0;k<p.count;k++)p.setZ(k,bend(p.getX(k),p.getY(k))+z);
    geo.computeVertexNormals();return geo;
  }
  // 紙張細紋，讓反光在紙面上碎開一點，不會像玻璃。
  const grain=canvas(256,256),gp=grain.getContext('2d'),noise=gp.createImageData(256,256);
  for(let k=0;k<noise.data.length;k+=4){const v=118+Math.random()*20+(Math.random()<.04?-26:0);noise.data.set([v,v,v,255],k)}
  gp.putImageData(noise,0,0);const fibre=new T.CanvasTexture(grain);fibre.wrapS=fibre.wrapT=T.RepeatWrapping;fibre.repeat.set(5,5);
  const page=canvas(1024*fine,1008*fine),pp=page.getContext('2d'),pageMap=texture(page);
  const paper=new T.MeshPhysicalMaterial({map:pageMap,roughness:.5,metalness:0,clearcoat:.32,clearcoatRoughness:.3,envMap:env,envMapIntensity:.42,emissive:0xffffff,emissiveMap:pageMap,emissiveIntensity:.42,bumpMap:fibre,bumpScale:.35});
  const book=add('lid',new T.Group());book.position.set(7,0,1.5);book.rotation.y=Math.PI;
  const white=new T.MeshStandardMaterial({color:0xaebbe0,roughness:.9,envMap:env,envMapIntensity:.25,side:T.DoubleSide});
  for(let k=1;k<4;k++){const under=new T.Mesh(sheet(-W/2-.32*k,-H/2,W/2-1,H/2,16,8,-.16*k),white);book.add(under)}
  // 圖還沒下載完就開盒時，先是一張沒印東西的深藍內頁。
  const blank=new T.MeshStandardMaterial({color:0x0a1746,roughness:.6,envMap:env,envMapIntensity:.3}),front=new T.Mesh(sheet(-W/2,-H/2,W/2,H/2,44,20),blank);book.add(front);
  const steel=new T.MeshStandardMaterial({color:0x8fa2d0,metalness:.95,roughness:.3,envMap:env,envMapIntensity:.6});
  for(const y of [-31,31]){const pin=new T.Mesh(new T.CapsuleGeometry(.36,7.6,4,8),steel);pin.position.set(56.2,y,bend(56.2,y)+.2);book.add(pin)}
  // 手寫是另一層漆，比紙亮、微微凸起。
  const BOX=[40,196,1000,704],inkCanvas=canvas(1024*fine,Math.round(1024*fine*(BOX[3]-BOX[1])/(BOX[2]-BOX[0]))),ip=inkCanvas.getContext('2d'),inkMap=texture(inkCanvas);
  const px=x=>(x/1024-.5)*W,py=y=>(.5-y/1008)*H;
  const paint=new T.MeshPhysicalMaterial({map:inkMap,transparent:true,depthWrite:false,roughness:.36,clearcoat:.7,clearcoatRoughness:.2,envMap:env,envMapIntensity:.5,emissive:0xffffff,emissiveMap:inkMap,emissiveIntensity:.5,bumpMap:inkMap,bumpScale:1.2});
  const writing=new T.Mesh(sheet(px(BOX[0]),py(BOX[3]),px(BOX[2]),py(BOX[1]),40,16,.07),paint);writing.renderOrder=2;book.add(writing);
  // 字一次畫好送進顯示卡，另附一張「哪一點什麼時候寫到」的圖，書寫時只改進度。每格重送整張字會卡。
  const TW=512*fine,TH=Math.round(TW*inkCanvas.height/inkCanvas.width),wrote=new T.DataTexture(new Uint16Array(TW*TH),TW,TH,T.RedFormat,T.HalfFloatType),upto={value:0};
  wrote.minFilter=wrote.magFilter=T.LinearFilter;
  paint.onBeforeCompile=sh=>{sh.uniforms.wrote={value:wrote};sh.uniforms.upto=upto;sh.fragmentShader='uniform highp sampler2D wrote;uniform float upto;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=1.-smoothstep(upto-.004,upto,texture2D(wrote,vMapUv).r);')};
  paint.customProgramCacheKey=()=>'case-ink';
  let hand=null,width=0;
  function letter(){
    width=CASE_FEEL.pen;const s=inkCanvas.width/(BOX[2]-BOX[0]),z=TW/(BOX[2]-BOX[0]),C=Math.cos(-.052),N=Math.sin(-.052);
    ip.setTransform(1,0,0,1,0,0);ip.clearRect(0,0,inkCanvas.width,inkCanvas.height);
    ip.setTransform(s,0,0,s,-BOX[0]*s,-BOX[1]*s);ip.translate(66,520);ip.rotate(-.052);ip.translate(-66,-520);
    ip.lineCap=ip.lineJoin='round';hand.draw(ip,width);inkMap.needsUpdate=true;
    const t=hand.when(TW,TH,([x,y])=>[(66+(x-66)*C-(y-520)*N-BOX[0])*z,(520+(x-66)*N+(y-520)*C-BOX[1])*z],z,width),to=wrote.image.data;
    for(let y=0;y<TH;y++)for(let x=0;x<TW;x++)to[(TH-1-y)*TW+x]=T.DataUtils.toHalfFloat(t[y*TW+x]);
    wrote.needsUpdate=true;
  }
  function write(k){if(!hand)return;if(width!==CASE_FEEL.pen)letter();upto.value=k*1.006}
  // 盒蓋內側壓住小冊子的四片半月形卡扣。
  const clear=new T.MeshPhysicalMaterial({color:0xcfe0ff,transparent:true,opacity:.13,depthWrite:false,roughness:.08,clearcoat:1,envMap:env,envMapIntensity:.9,ior:1.5});
  const moon=new T.Shape();moon.absarc(0,0,6.2,Math.PI,0,false);moon.lineTo(-6.2,0);
  const tab=new T.ExtrudeGeometry(moon,{depth:.35,bevelEnabled:true,bevelThickness:.22,bevelSize:.22,bevelSegments:3,curveSegments:22});
  for(const s of [-1,1])for(const x of [-32,32]){const m=new T.Mesh(tab,clear);m.position.set(x,s*60.2,1.15);if(s<0)m.rotation.z=Math.PI;m.renderOrder=3;book.add(m)}

  // 底卡：正面是往下的豎井，井底正好對著光碟中孔。背面是一般的封底。
  // 圖在背景解碼，順便轉成顯示卡要的方向（turned），送的當下才不會頓。瀏覽器不會轉的就走一般讀法。
  const plain=src=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=src});
  const turn={imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'};
  const turns=(async()=>{try{
    const c=canvas(1,2),p=c.getContext('2d',{willReadFrequently:true});p.fillRect(0,0,1,1);const b=await createImageBitmap(await new Promise(ok=>c.toBlob(ok)),turn);
    p.clearRect(0,0,1,2);p.drawImage(b,0,0);return p.getImageData(0,1,1,1).data[3]>0&&!p.getImageData(0,0,1,1).data[3]}catch{return false}})();
  const image=async(src,flat)=>{
    if(!await turns)return plain(src);
    const [head,body]=src.split(','),raw=atob(body),bytes=new Uint8Array(raw.length);for(let k=0;k<raw.length;k++)bytes[k]=raw.charCodeAt(k);
    const blob=new Blob([bytes],{type:head.slice(5).split(';')[0]});
    try{const b=await(flat?createImageBitmap(blob):createImageBitmap(blob,turn));b.turned=!flat;return b}catch{return plain(src)}
  };
  const mothMap=new T.Texture();mothMap.colorSpace=T.SRGBColorSpace;
  const u={rest:{value:new T.Vector2()},deep:{value:1},moth:{value:mothMap}};
  const well=new T.ShaderMaterial({uniforms:u,vertexShader:`varying vec3 at,eye;
    void main(){at=position;eye=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 at,eye;uniform vec2 rest;uniform float deep;uniform sampler2D moth;${PAPER_SHADE}
    const vec2 HALF=vec2(61.5,59.5);
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float round_(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(0.,max(q.x,q.y))-r;}
    vec3 fog(vec3 c,float d){float k=1.-exp(-d/330.);return mix(c,vec3(.003,.010,.085),k)*(.10+.90*exp(-d/210.));}
    // 牆：封面那種一格一格的像素燈，越深越暗。
    vec3 wall(vec2 q,float side,float d){
      vec2 cell=q/vec2(3.,12.),id=floor(cell),f=fract(cell)-.5;
      vec2 block=floor(id/vec2(5.,4.));float on=step(.5,hash(block+side*17.))*step(.42,hash(id+side*31.));
      float aa=max(fwidth(cell.x),fwidth(cell.y));
      float lamp=(1.-smoothstep(.27-aa*.6,.36+aa*.6,max(abs(f.x),abs(f.y))))*on*(1.-smoothstep(.5,1.4,aa));
      float hue=hash(id*1.7+side);
      vec3 tint=hue<.3?vec3(1.,.16,.12):hue<.62?vec3(.24,1.,.3):vec3(.2,.5,1.);
      float seam=1.-.22*smoothstep(.44,.5,max(abs(f.x),abs(f.y)))*(1.-smoothstep(.2,.7,aa));
      vec3 base=vec3(.012,.046,.30)*(1.+.55*sin(side*2.1+q.x*.06))*seam;
      return base+tint*lamp*.62;
    }
    // 平台頂面：和封面同一種米白鍵帽，井口的光從上面照下來。
    vec3 keys(vec2 p,vec2 b,float seed,float along){
      if(along>.5){p=p.yx;b=b.yx;}
      float n=max(2.,floor(b.x/8.5+.5)),w=2.*b.x/n;float i=clamp(floor((p.x+b.x)/w),0.,n-1.);
      vec2 q=vec2(p.x+b.x-(i+.5)*w,p.y),h=vec2(w*.5-.55,b.y-1.1);
      float skirt=round_(q,h,1.7),top=round_(q-vec2(0.,.5),h-vec2(1.7,2.1),1.9),aa=fwidth(q.x)+.05;
      vec3 c=vec3(.03,.10,.46);
      vec3 sideC=vec3(.52,.42,.30)*(.72+.42*clamp(dot(normalize(q+.001),normalize(vec2(-.4,.9))),-1.,1.));
      c=mix(c,sideC,1.-smoothstep(-aa,aa,skirt));
      vec3 face=vec3(.80,.66,.46)*(.80+.26*smoothstep(-h.y,h.y,q.y));
      face+=.16*(1.-smoothstep(0.,.9,abs(top+.35)))*step(0.,q.y);
      c=mix(c,face,1.-smoothstep(-aa,aa,top));
      if(i==floor(seed*n)){ // 其中一顆刻著箭頭
        vec2 a=q-vec2(0.,.4);float arrow=min(round_(a-vec2(0.,1.4),vec2(.7,1.9),.1),max(dot(vec2(abs(a.x),-a.y),vec2(.72,.69))-2.35,a.y+.2));
        c=mix(c,vec3(.035,.05,.13),1.-smoothstep(-aa,aa,arrow));
      }
      return c;
    }
    void main(){
      vec3 v=at-eye;vec2 slope=v.xy/-v.z-rest;
      // 井壁往中孔收攏是印好的透視，slope 是換角度時真正的位移。
      vec3 o=vec3(at.xy,0.),dir=vec3(-at.xy/-150.+slope*.62,1.);dir.xy*=deep;
      vec2 t2=(sign(dir.xy)*HALF-o.xy)/(dir.xy+1e-6*sign(dir.xy+1e-9));
      float d=min(t2.x,t2.y);d=max(d,0.);bool byX=t2.x<t2.y;
      vec3 c;float far=min(d,760.);
      vec3 hit=o+dir*far;
      if(d<760.)c=wall(byX?vec2(hit.y,hit.z):vec2(hit.x,hit.z),byX?(dir.x>0.?1.:2.):(dir.y>0.?3.:4.),d);else c=vec3(.02,.05,.2);
      float near=far;
      // 沿四面牆一階一階往下繞，就是下樓梯。
      for(int i=0;i<12;i++){
        float n=float(i),z=18.+n*22.+n*n*3.4,s=mod(n,4.);
        vec2 b=s<.5?vec2(27.,13.):s<1.5?vec2(13.,25.):s<2.5?vec2(27.,13.):vec2(13.,25.);
        vec2 m=s<.5?vec2(-31.,HALF.y-13.):s<1.5?vec2(-HALF.x+13.,-20.):s<2.5?vec2(18.,-HALF.y+13.):vec2(HALF.x-13.,17.);
        vec3 lo=vec3(m-b,z),hi=vec3(m+b,z+20.),a=(lo-o)/dir,e=(hi-o)/dir,mn=min(a,e),mx=max(a,e);
        float t0=max(mn.x,max(mn.y,mn.z)),t1=min(mx.x,min(mx.y,mx.z));
        if(t0<t1&&t0>0.&&t0<near){
          near=t0;vec3 h=o+dir*t0;
          if(mn.z>=max(mn.x,mn.y))c=keys(h.xy-m,b,hash(vec2(n,3.)),step(b.x,b.y));
          else c=vec3(.035,.12,.52)*(mn.x>mn.y?.75:1.1)*(1.-.5*(h.z-z)/20.);
        }
        // 平台在下方牆面投下的暗影
        if(t0>=near){vec3 h=o+dir*near;vec2 q=abs(h.xy-m)-b;float below=h.z-z;if(below>0.)c*=1.-.42*exp(-below/60.)*(1.-smoothstep(0.,9.,max(q.x,q.y)));}
      }
      c=fog(c,near);
      // 金蝶停在井底，從光碟的中孔剛好看得到一點金光。
      vec3 k=o+dir*300.;vec2 f=(k.xy-vec2(2.,1.))/vec2(56.,56.)+.5;
      if(near>300.&&f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.){vec4 m=texture2D(moth,f);c+=m.rgb*m.a*1.25;}
      c+=vec3(1.,.62,.2)*.16*exp(-dot(k.xy,k.xy)/1500.)*step(300.,near);
      c*=under(at.xy,-4.,vec3(1.));
      // 印刷卡片的邊緣稍暗，表面有一道斜斜的膠膜反光。
      vec2 rim=HALF-abs(at.xy);c*=.62+.38*smoothstep(0.,9.,min(rim.x,rim.y));
      c+=vec3(.30,.42,.8)*.10*exp(-pow((at.x*.6+at.y+slope.x*260.-20.)/22.,2.));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const shaft=well,popup=paperPop(T,u),scenic=deepWindow(T,u);
  const card=add('case',new T.Mesh(new T.PlaneGeometry(123,119),shaft));add('case',popup.root);card.position.set(7,0,-4);
  const rear=canvas(1024*fine,1008*fine),rp=rear.getContext('2d'),rearMap=texture(rear);
  const verso=add('case',new T.Mesh(new T.PlaneGeometry(138,121),new T.MeshPhysicalMaterial({map:rearMap,roughness:.45,clearcoat:.5,clearcoatRoughness:.2,envMap:env,envMapIntensity:.4,emissive:0xffffff,emissiveMap:rearMap,emissiveIntensity:.34})));
  verso.position.set(0,0,-5.12);verso.rotation.y=Math.PI;

  // 印刷文字沿用現有文案與字體。圖分幾格解開與上傳，選片和開盒的動作才不會頓。
  const fonts=()=>Promise.all([document.fonts.load('600 27px CircleTC','下課'),document.fonts.load('italic 58px Ins')]).catch(()=>{});
  const frame=()=>new Promise(requestAnimationFrame),show=()=>{for(const [,o] of shown)o.visible=showing&&(ready||o===book&&!failed);front.material=ready?paper:blank;writing.visible=ready};
  const wrap=(pen,text,x,y,w,step)=>{let row='';for(const ch of text){if(pen.measureText(row+ch).width>w&&!'，。、'.includes(ch)){pen.fillText(row,x,y);y+=step;row=''}row+=ch}pen.fillText(row,x,y);return y};
  // 一格送一張進顯示卡，鏡頭還在走時才不會頓。
  const upload=async map=>{map.flipY=!map.image.turned;map.needsUpdate=true;await frame();renderer.initTexture(map)};
  // 盒內材質先編譯好。每種要兩份：直接上螢幕的，和透明塑膠背後折射用的（線性色、不調色）。
  // spare 收還沒掛在盒子上的材質，例如開盒才換上的銀面光碟。
  let compiled=null;const spare=[[front.geometry,paper]];
  const prime=()=>compiled||=(async()=>{
    const warm=new T.Group(),behind=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType}),box=new T.PlaneGeometry(1,1),all=[];
    for(const [geo,m] of [[box,shaft],[box,scenic],...spare])warm.add(new T.Mesh(geo,m));
    for(const [,o] of shown)o.traverse(m=>{if(m.isMesh)warm.add(new T.Mesh(m.geometry,m.material))});
    for(const target of [null,behind]){
      const keep=[renderer.getRenderTarget(),renderer.toneMapping];
      renderer.setRenderTarget(target);if(target)renderer.toneMapping=T.NoToneMapping;
      for(const o of [cases[0],warm])all.push(renderer.compileAsync(o,ctx.camera,ctx.scene).catch(()=>{}));
      renderer.setRenderTarget(keep[0]);renderer.toneMapping=keep[1];await frame();
    }
    await Promise.all(all);behind.dispose();box.dispose();
  })();
  async function dress(i){
    if(home===i&&!failed)return;
    const g=cases[i],game=GameArchive.games[i],key=game.key,late=()=>home!==i;
    home=i;ready=failed=false;hand=null;came=0;popup.bare();card.material=key==='shaft'?shaft:scenic;scenic.wear(null);show();
    for(const [host,o] of shown)(host==='lid'?g.userData.lid:g).add(o);
    const sheets=pack(key+'-紙雕');sheets.catch(()=>{});
    try{
      const P=await pack(key+'-內頁'),[a,b,m]=await Promise.all([image(P.page,true),image(P.back,true),image(P.moth),fonts()]);if(late())return;
      if(!mothMap.image){mothMap.image=m;await upload(mothMap);if(late())return}
      hand=penman(P);letter();await frame();renderer.initTexture(wrote);await upload(inkMap);if(late())return;
      pp.setTransform(fine,0,0,fine,0,0);pp.textAlign='left';pp.drawImage(a,0,0,1024,1008);
      pp.fillStyle='#e6edff';pp.font='600 27px CircleTC,"AB Fill"';pp.letterSpacing='2.4px';pp.fillText('AFTER BELL',62,100);
      pp.textAlign='right';pp.fillText('0'+(i+1)+' / 06',962,100);pp.textAlign='left';pp.letterSpacing='0px';
      pp.fillStyle='#fff';pp.font='italic 58px Ins';pp.fillText(game.year+'  /  '+game.english,60,178);
      // 邊緣被盒蓋框住的暗部，右側是往摺線彎下去的暗部。
      const shade=(x0,y0,x1,y1,k)=>{const s=pp.createLinearGradient(x0,y0,x1,y1);s.addColorStop(0,`rgba(2,6,34,${k})`);s.addColorStop(1,'rgba(2,6,34,0)');pp.fillStyle=s;pp.fillRect(0,0,1024,1008)};
      shade(0,0,0,34,.5);shade(0,1008,0,966,.55);shade(0,0,26,0,.35);shade(1024,0,940,0,.62);
      for(const y of [-31,31]){pp.fillStyle='rgba(0,3,24,.55)';pp.beginPath();pp.ellipse((56.2/W+.5)*1024+4,(.5-y/H)*1008+3,7,42,0,0,7);pp.fill()}
      await upload(pageMap);if(late())return;
      rp.setTransform(fine,0,0,fine,0,0);rp.textAlign='left';rp.letterSpacing='0px';rp.drawImage(b,0,0,1024,1008);
      rp.fillStyle='#fff';rp.font='640 62px CircleTC,"AB Fill"';rp.fillText(game.title,64,128);
      rp.font='italic 46px Ins';rp.fillText(game.year+'  /  '+game.english,64,190);
      rp.fillStyle='#e3eaff';rp.font='460 27px CircleTC,"AB Fill"';const end=wrap(rp,game.origin,64,262,560,45);wrap(rp,game.controls,64,end+66,560,45);
      rp.font='600 24px CircleTC,"AB Fill"';rp.letterSpacing='2px';rp.textAlign='right';rp.fillText('AFTER BELL　 0'+(i+1)+' / 06',962,944);
      await upload(rearMap);if(late())return;
      // 新材質先在背後編譯好，第一次開盒才不會停一下。
      await prime();if(late())return;
      ready=true;came=performance.now();show();redraw();
    }catch{if(!late()){failed=true;show();redraw()}return}
    try{
      const art=await sheets,[far,mask,...list]=await Promise.all([art.B&&image(art.B),image(art.mask),image(art.C),image(art.D),image(art.E)]);if(late())return;
      if(far){const map=scenic.wear(null);map.image=far;await upload(map);if(late())return;scenic.wear(far)}
      if(!late())await popup.wear(list,mask,upload,late);redraw();
    }catch{} // 紙雕沒讀到就只有內頁
  }
  // 盒蓋已經打開圖才到時，內頁像燈慢慢照到一樣亮起來，不會突然跳出來。
  const light=open=>{
    if(came&&open>.2&&dawn===1&&performance.now()-came<60)dawn=0;
    if(dawn<1){dawn=Math.min(1,(performance.now()-came)/420);redraw()}
    const k=.3+.7*smooth(dawn);paper.color.setScalar(k);paper.emissiveIntensity=.42*k;white.color.set(0xaebbe0).multiplyScalar(k);
  };
  return {write,dress,popup,light,spare,prime,get ready(){return ready},get failed(){return failed},show(on){if(on!==showing){showing=on;show()}},puff(k){book.scale.z=.25+.75*k},
    // 以靜止時的視線為準，換了角度才算位移。
    slope(eye){u.rest.value.set((7-eye.x)/(eye.z+4),-eye.y/(eye.z+4))},
    deep(k){u.deep.value=k}};
}

/* ── 拿在手上：碰哪裡哪裡沉，盒身先動、盒蓋慢半拍、光碟最後 ── */
const make=createAlbum;
createAlbum=function(ctx,cases,low,ease){
  const album=make(ctx,cases,low,ease),{T,camera}=ctx,dialog=document.getElementById('disc-room');
  const V=(...a)=>new T.Vector3(...a),inside=furnish(ctx,cases),paper=inside.popup;
  const imprintOf=g=>g.userData.lid.children.find(o=>o.material?.map?.isCanvasTexture);
  let index=-1,closing=false,opened=0,last=0,hold=0,ink=0,busy=false,restless=false,stamp=null,flown=null,carry=0;
  const spring=()=>({x:0,v:0}),S={yaw:spring(),pitch:spring(),spin:spring(),flip:spring(),lid:spring(),dy:spring(),dp:spring(),px:spring(),py:spring(),pz:spring()};
  const all=Object.values(S),ray=new T.Raycaster(),point=new T.Vector2(),inv=new T.Matrix4(),rest=new T.Matrix4();
  let hover=null,drag=null,gone=0,was=null;
  // 一般彈簧。hz 是多快，damp 是多穩。
  const pull=(s,to,hz,damp,dt)=>{const w=hz*6.2832;s.v+=(w*w*(to-s.x)-2*damp*w*s.v)*dt;s.x+=s.v*dt};
  const active=()=>!desk.old&&index>=0;
  // 放入光碟的時間表，單位是秒。盒子在光碟快落座時才開始讓開，多留 show 秒看紙雕。
  const pace0={...album.pace},seat=ctx.parts('OpticalDiscSeat'),fresh=()=>!desk.old&&!desk.brief,land=V(),way=V(),flat=new T.Quaternion(),aside=V();
  let beat=null;
  function plan(){
    if(!fresh()){beat=null;return Object.assign(album.pace,pace0)}
    const C=CASE_FEEL,out=1.1+C.show,tray=Math.max(1.6,out),all=Math.max(tray+.7,out+.75);
    beat={out,all};Object.assign(album.pace,{time:all*C.pace*1000,tray:[tray/all,(tray+.66)/all],dim:[.5/all,(out+.5)/all],rewind:1050,shut:.95});
  }
  function aim(e){point.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(point,camera);return ray.ray}
  // 用靜止時的位置判斷碰到哪裡。拿正在動的盒子判斷，邊角一沉就會離開游標、開始抖。
  function touch(e){
    const r=aim(e).clone().applyMatrix4(inv.copy(rest).invert()),t=-r.origin.z/r.direction.z;if(!(t>0))return null;
    const p=r.at(t,V()),u=(p.x+52)/123,v=p.y/62.5;
    return Math.abs(u)<1.03&&Math.abs(v)<1.04?{u:clamp(u,-1,1),v:clamp(v,-1,1)}:null;
  }
  function onDisc(e,z=1){
    const g=cases[index],r=aim(e).clone().applyMatrix4(inv.copy(g.matrixWorld).invert());if(r.direction.z>0)return null;
    const p=r.at((z-r.origin.z)/r.direction.z,V());p.x-=7;return p;
  }
  const blank=e=>!e.target.closest?.('button,a,.words,[data-backstage],.reel,input');
  const live=()=>active()&&!closing&&!document.body.classList.contains('inserting')&&hold>.5;
  const move0=dialog.onpointermove;
  dialog.onpointermove=e=>{
    if(!active())return move0(e);
    if(!live()){hover=null;return}
    if(drag){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.far+=Math.abs(dx)+Math.abs(dy);
      if(drag.disc){const p=onDisc(e,20);if(p)drag.to=p.sub(drag.grab).clampLength(0,96)}
      else{const k=5.2/innerHeight,now=performance.now(),dt=Math.max(8,now-drag.t);drag.t=now;S.spin.x+=dx*k;S.flip.x=clamp(S.flip.x+dy*k*.7,-.7,.7);S.spin.v+=(dx*k/dt*1000-S.spin.v)*.4}
      return redraw();
    }
    hover=blank(e)?touch(e):null;if(hover)gone=0;
    const p=hover&&onDisc(e);dialog.style.cursor=hover?'grab':'';if(p&&p.length()>60)hover.case=true;
    redraw();
  };
  dialog.addEventListener('pointerleave',()=>{hover=null;redraw()});
  dialog.addEventListener('pointerdown',e=>{
    if(!live()||e.button!==0||!blank(e))return;
    hover=touch(e);if(!hover)return;
    const p=onDisc(e),r=p&&Math.hypot(p.x,p.y);
    drag={x:e.clientX,y:e.clientY,t:performance.now(),far:0,disc:r<60&&Math.cos(S.spin.x)>.3,to:V()};
    if(drag.disc){const q=onDisc(e,20);drag.grab=q.setZ(0)}
    dialog.setPointerCapture(e.pointerId);dialog.style.cursor='grabbing';e.preventDefault();redraw();
  });
  const drop=e=>{
    if(!drag)return;
    if(performance.now()-drag.t>90)S.spin.v=0;
    S.spin.v=clamp(S.spin.v,-9,9);drag=null;hover=blank(e)?touch(e):null;gone=0;dialog.style.cursor=hover?'grab':'';redraw();
  };
  dialog.addEventListener('pointerup',drop);dialog.addEventListener('pointercancel',drop);
  // 離開的三個入口都先收手。
  const leave=()=>{closing=true;drag=hover=null};
  dialog.querySelector('.eject').addEventListener('click',leave,true);dialog.addEventListener('cancel',leave,true);album.theatre.out?.addEventListener('click',leave,true);

  const open0=album.open,present0=album.present;
  album.open=i=>{
    if(index!==-1)return;
    plan();open0(i);index=i;stamp=imprintOf(cases[i]);if(stamp)stamp.visible=true; // 六盒共用同一張內頁，上一盒藏起來的要還回去
    closing=false;flown=null;carry=0;ink=hold=0;opened=last=performance.now();gone=0;hover=drag=null;for(const s of all)s.x=s.v=0;
    if(!desk.old)move0({clientX:innerWidth/2});
    inside.dress(i);inside.write(0);sheen(GameArchive.games[i].key);if(veil)cases[i].userData.disc.add(veil);paper.reset();
  };
  const base=new T.Quaternion(),turn=new T.Quaternion(),e1=new T.Euler(),pivot=V(-55,0,0),shift=V(),one=new T.Quaternion(),seatQ=new T.Quaternion(),eye=V(),toRest=new T.Quaternion();
  const spot=V(),plain=new T.Quaternion(),aimTurn=new T.Quaternion(),flyAt=V(),flyTurn=new T.Quaternion(),flySize=V(),flyFrom=V(),toLocal=new T.Quaternion(),off1=()=>Math.hypot(S.px.x,S.py.x);
  // 光碟外緣與中孔取點，算出要再抬高多少，才不會陷進盒底的框或斜斜打開的盒蓋。
  const edge=[];for(const [r,n] of [[60.2,32],[16,8]])for(let k=0;k<n;k++)edge.push(V(r*Math.cos(k/n*6.2832),r*Math.sin(k/n*6.2832),-1.05));
  const rim=V();
  function keepOut(disc,angle,off,fly=false){
    const c=Math.cos(angle),n=Math.sin(angle),lean=Math.max(.15,-c),out=clamp((off-.25)*2.5,0,1);let need=0;
    for(const p of edge){
      rim.copy(p).multiplyScalar(disc.scale.x).applyQuaternion(disc.quaternion).add(disc.position);
      if(Math.abs(rim.y)<63&&rim.x<72)need=Math.max(need,-.3+(rim.x<-54?6.6:4.1)*out-rim.z);
      // 換算到盒蓋自己的方向：蓋子內側朝 -z，光碟要留在內側。
      const x=rim.x+55,q=rim.z-2.5,along=c*x-n*q,deep=n*x+c*q+2.5;
      if(along>0&&(!fly||along<128&&Math.abs(rim.y)<64))need=Math.max(need,(deep+2.6*out+.4)/lean);
    }
    return need;
  }
  // 光碟平放在盒裡，反光的燈位沿用原本微微翹起時的角度，靜止時的顏色才不會變成大片虹彩。
  const faces=cases.map(g=>g.userData.disc.children.find(o=>o.material?.iridescence===1)),face0=faces[0],shiny=face0?.material,flat0=face0?.geometry;let mine=null,tipped=null;const tint={value:V(1,1,1)};
  if(shiny){mine=shiny.clone();mine.onBeforeCompile=sh=>{shiny.onBeforeCompile(sh);sh.uniforms.sheen=tint;sh.fragmentShader='uniform vec3 sheen;\n'+sh.fragmentShader.replace('.66*stripe;','.66*stripe*mix(vec3(1.),sheen,smoothstep(.45,1.5,max(stripe.r,max(stripe.g,stripe.b))));outgoingLight=outgoingLight/(1.+max(0.,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))-.92)*.95);')};mine.customProgramCacheKey=()=>'case-silver';mine.envMapIntensity=shiny.envMapIntensity*.72;
    tipped=flat0.clone();const n=V(0,0,1).applyEuler(new T.Euler(-.14,.12,0)).applyAxisAngle(V(0,0,1),-.26),a=tipped.attributes.normal;for(let k=0;k<a.count;k++)a.setXYZ(k,n.x,n.y,n.z)}
  // 省力版的盒子零件全部併在一起，換不了單一片。改在原本的銀面上蓋一張同材質、燈位校正過的銀面。
  let veil=null;const packed=[];if(!face0)cases.batch?.traverse(m=>packed.push(m));
  const foil=packed.find(m=>m.material?.iridescence===1);
  if(foil){
    const m=foil.material.clone();m.envMapIntensity=.29;m.customProgramCacheKey=()=>'case-foil';
    m.onBeforeCompile=sh=>{
      sh.vertexShader='varying vec3 discR;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndiscR=normalize(mat3(modelViewMatrix)*vec3(normalize(position.xy),0.));');
      sh.uniforms.sheen=tint;sh.fragmentShader='uniform vec3 sheen;varying vec3 discR;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`vec3 eye=normalize(vViewPosition),r=normalize(discR),refl=reflect(-eye,normal),stripe=vec3(0.);
        for(int k=0;k<3;k++){float nm=.4+float(k)*.104;stripe[2-k]=(getIBLRadiance(eye,normalize(eye+normalize(refl+nm*r*.84)),.18)+getIBLRadiance(eye,normalize(eye+normalize(refl-nm*r*.84)),.18))[2-k];}
        outgoingLight=outgoingLight*.51+.66*stripe*mix(vec3(1.),sheen,smoothstep(.45,1.5,max(stripe.r,max(stripe.g,stripe.b))));outgoingLight=outgoingLight/(1.+max(0.,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))-.92)*.95);
        #include <opaque_fragment>`);
    };
    const geo=new T.RingGeometry(16.3,59.5,96),n=V(0,0,1).applyEuler(new T.Euler(-.14,.12,0)).applyAxisAngle(V(0,0,1),-.26),q=geo.attributes.normal;for(let k=0;k<q.count;k++)q.setXYZ(k,n.x,n.y,n.z);
    veil=new T.Mesh(geo,m);veil.position.z=-.37;veil.visible=false;
  }
  // 擺位改了，反光的燈位跟著補回來，靜止時的光碟才不會轉個角度就整片發黑。晃動時的流光照常。
  const lit=V(),was0=new T.Quaternion(0,0,0,0);
  if(mine)inside.spare.push([tipped||flat0,mine]);if(veil)inside.spare.push([veil.geometry,veil.material]);
  function relight(from,to){
    if(was0.angleTo(to)<.002)return;was0.copy(to);
    lit.set(0,0,1).applyEuler(e1.set(-.14,.12,0)).applyQuaternion(from).applyQuaternion(toLocal.copy(to).invert()).applyAxisAngle(V(0,0,1),-.26);
    for(const geo of [tipped,veil?.geometry])if(geo){const q=geo.attributes.normal;for(let k=0;k<q.count;k++)q.setXYZ(k,lit.x,lit.y,lit.z);q.needsUpdate=true}
  }
  const polish=on=>{const f=faces[index];if(veil)veil.visible=on;if(f){f.material=on?mine:shiny;f.geometry=on?tipped:flat0}};
  const sheen=key=>{const k=DISC_SHEEN[key];tint.value.set(...k.tint);for(const m of [mine,veil?.material])if(m)m.iridescenceThicknessRange=[160,k.film]};
  const size=.1;
  album.present=()=>{
    present0();
    if(index<0)return;
    if(!dialog.open){inside.show(false);if(stamp)stamp.visible=true;cases[index].scale.setScalar(size);polish(false);cases[index].userData.disc.scale.setScalar(1);index=-1;dialog.style.cursor='';return}
    const g=cases[index],{hinge,disc}=g.userData,on=active();
    if(was!==desk.old){was=desk.old;move0({clientX:innerWidth/2})}
    inside.show(on);if(stamp)stamp.visible=!on||inside.failed;polish(on);if(!on){g.scale.setScalar(size);disc.scale.setScalar(1)}
    if(!on)return;
    const now=performance.now(),dt=Math.min(.05,Math.max(0,(now-last)/1000)),C=CASE_FEEL;last=now;
    const b=clamp(hinge.rotation.y/-2.83,0,1),inserting=document.body.classList.contains('inserting'),trip=fresh()&&album.load>0,want=trip?1:closing||inserting&&!fresh()?0:1;
    if(!album.load&&!inserting)plan();if(trip)drag=hover=null;const at=trip?album.load*beat.all:0; // 放入動作走到第幾秒
    // 放片：盒子讓開的同時，擺位與手感一起交還給原本的飛行路線，光碟從盒裡的實際位置起飛。
    if(inserting&&!fresh()&&flown===null)flown=Math.max(now,opened+(calm.matches?0:860));
    if(inserting&&!fresh())hold=Math.min(hold,1-smooth((now-flown)/720));
    else{hold+=(want-hold)*(1-Math.exp(-dt/(want?.16:.12)));if(Math.abs(want-hold)<.002)hold=want}
    const w=inserting?hold:Math.min(hold,smooth((b-.5)/.5)),flying=flown!==null;
    if(flying){disc.updateWorldMatrix(true,false);disc.matrixWorld.decompose(flyAt,flyTurn,flySize)}
    disc.scale.setScalar(1);
    // 手寫：盒蓋快停穩才下筆，闔蓋時沿原路收回。
    if(closing)ink=Math.min(ink,b*1.05-.05);else if(!inside.ready);else if(calm.matches)ink=1;else if(b>.93&&!inserting)ink=Math.min(1,ink+dt/C.write);
    inside.write(clamp(ink,0,1));inside.puff(b);inside.light(b);inside.deep(C.depth);

    // full 是大小。直式畫面越寬，盒子越容易壓到下面的文字，跟著縮小。
    // 擺位：以攤開後的中心為軸轉，再往鏡頭靠近、同比例縮小。看起來一樣大，但離開了主機的托盤，不會互相穿過。
    const P=placing(),tall=innerWidth/innerHeight<=1.12,full=P.size/100*(tall?Math.min(1,innerHeight/innerWidth/1.6):1),D=Math.PI/180,near=1-.34*w,cam=camera.getWorldPosition(eye),lens=camera.projectionMatrix.elements;
    const wide=Math.min(tall?.40:.23,(tall?.36:.51)*innerHeight/innerWidth),z=14.2*lens[0]/(2*wide),X=(tall?.65:.796)+P.dx/100,Y=(tall?.285:.46)+P.dy/100;
    const sway0=calm.matches||!window.Tilt?.now?0:.105*Tilt.now.x*Tilt.set.ending;
    spot.set((X*2-1)*z/lens[0],(1-Y*2)*z/lens[5],-z).applyQuaternion(camera.quaternion).add(cam);
    plain.copy(camera.quaternion).multiply(one.setFromEuler(e1.set(.085,-.21,-.105)));
    aimTurn.copy(camera.quaternion).multiply(one.setFromEuler(e1.set(P.rx*D,P.ry*D+sway0,P.rz*D)));
    relight(one.copy(camera.quaternion).invert().multiply(plain),toRest.copy(camera.quaternion).invert().multiply(aimTurn));
    spot.add(shift.copy(pivot).multiplyScalar(size).applyQuaternion(plain)).sub(shift.copy(pivot).multiplyScalar(size*full).applyQuaternion(aimTurn));
    g.position.lerp(spot,w);g.quaternion.slerp(aimTurn,w);
    g.position.sub(cam).multiplyScalar(near).add(cam);g.scale.setScalar(size*near*(1+(full-1)*w));
    base.copy(g.quaternion);rest.compose(g.position,base,g.scale);
    if(!hover&&!drag)gone+=dt;
    const amp=calm.matches?0:C.tilt*Math.PI/180,h=trip?at<.36&&!closing?{u:-.8,v:-.25}:null:desk.still?null:drag?.disc?{u:clamp(S.px.x/80,-1,1)*.5,v:clamp(S.py.x/80,-1,1)*.5}:drag?null:hover,lift=Math.max(15,paper.top()+7),hz=1.75/Math.sqrt(C.weight),face=Math.round(S.spin.x/Math.PI),steps=Math.max(1,Math.ceil(dt/.006)),ds=dt/steps;
    for(let k=0;k<steps;k++){
      pull(S.yaw,h?h.u*amp:0,hz,C.settle,ds);pull(S.pitch,h?-h.v*amp*.95:0,hz,C.settle,ds);
      if(!drag||drag.disc){
        // 放手後順著甩的方向停在正面或背面，游標離開一會兒才轉回正面。
        const stay=gone<.9&&!desk.still?face*Math.PI:Math.round(S.spin.x/6.2832)*6.2832;
        pull(S.spin,stay,(gone<.9?.62:.5)/Math.sqrt(C.weight),.86,ds);pull(S.flip,0,.7/Math.sqrt(C.weight),.86,ds);
      }
      const yaw=S.yaw.x+S.spin.x,pitch=S.pitch.x+S.flip.x;
      pull(S.lid,yaw,hz*1.15,.42,ds);pull(S.dy,yaw,hz*.8,.5,ds);pull(S.dp,pitch,hz*.8,.5,ds);
      // 光碟：先垂直離開中孔才跟著手走。放開後先回到中孔正上方，對準了再落下。
      const to=drag?.disc?drag.to:null,off=Math.hypot(S.px.x,S.py.x),free=smooth((S.pz.x-3.5)/4);
      pull(S.px,to?to.x*free:0,to?5:2.4,1,ds);pull(S.py,to?to.y*free:0,to?5:2.4,1,ds);
      pull(S.pz,to?15+(lift-15)*smooth((off-12)/32):off>.35?Math.max(8.5,Math.min(lift,off*.6)):0,to?4:3,.85,ds);if(S.pz.x<0){S.pz.x=0;S.pz.v*=-.22}
    }
    if(gone>.9&&Math.abs(S.spin.x)>6){const n=Math.round(S.spin.x/6.2832)*6.2832;for(const s of [S.spin,S.lid,S.dy])s.x-=n}
    e1.set(S.flip.x+S.pitch.x,0,0);turn.setFromEuler(e1).multiply(one.setFromAxisAngle(V(0,1,0),S.spin.x+S.yaw.x));
    turn.slerp(toRest.identity(),1-w);
    shift.copy(pivot).applyQuaternion(turn).negate().add(pivot);shift.z-=w*2.2*(h?1:0)*Math.min(1,Math.hypot(S.yaw.x,S.pitch.x)/(amp||1));
    g.position.add(shift.multiplyScalar(g.scale.x).applyQuaternion(base));g.quaternion.multiply(turn);
    const press=h&&!drag&&h.u<-.1?-.055*-h.u*C.tilt/7:0;
    hinge.rotation.y=clamp(hinge.rotation.y-(P.lid*D-2.83)*b*w+w*(clamp((S.lid.x-S.yaw.x-S.spin.x)*1.5*C.lag,-.2,.42)+press),-3.12,0);
    const ty=clamp((S.dy.x-S.yaw.x-S.spin.x)*1.1*C.lag,-.085,.085),tp=clamp((S.dp.x-S.pitch.x-S.flip.x)*1.1*C.lag,-.085,.085),air=S.pz.x;
    const sway=clamp(-S.px.v*.0012,-.3,.3),nod=clamp(S.py.v*.0012,-.3,.3);
    // 開合途中光碟一直平放在盒裡，不沿用原版翹起來的角度，邊緣才不會擦進盒底。
    disc.position.lerp(V(7+S.px.x*w,S.py.x*w,.9*b+w*(60*Math.max(Math.abs(ty),Math.abs(tp))+air*Math.sqrt(w)/(w||1))),flying?w:1);
    e1.set(tp+nod*Math.min(1,air/8),ty+sway*Math.min(1,air/8),.26*b+S.px.x*w*.006);e1.x*=w;e1.y*=w;disc.quaternion.slerp(seatQ.setFromEuler(e1),flying?w:1);
    // 不穿過盒子：盒蓋是斜的，越往左越高。光碟邊緣碰到哪裡，就沿著盒面往外讓多少。
    if(w>.12&&b>.8&&!flying&&!trip){const up=keepOut(disc,hinge.rotation.y,off1());if(up>0){disc.position.z+=up;if(drag?.disc||off1()>.35){S.pz.x+=up;S.pz.v=Math.max(0,S.pz.v)}}}
    g.updateWorldMatrix(true,true);
    if(flying){
      // 從盒裡的實際位置平順接上原本飛向托盤的路線，連大小也一起接。
      const rise=24*smooth((now-flown)/1320/.22),k=smooth((now-flown-140)/600); // 先抬離盒底，再接上飛行路線
      flyFrom.set(7,0,.9+rise).applyMatrix4(g.matrixWorld).lerp(flyAt,k);disc.position.copy(g.worldToLocal(flyFrom));
      seatQ.setFromEuler(e1.set(0,0,.26));one.copy(g.quaternion).multiply(seatQ).slerp(flyTurn,k);disc.quaternion.copy(toLocal.copy(g.quaternion).invert().multiply(one));
      disc.scale.setScalar((g.scale.x*(1-k)+flySize.x*k)/g.scale.x);
      // 盒子還沒讓開以前，光碟沿著盒面往外讓，不從盒底切過去。讓開後慢慢放掉，路線才不會折一下。
      if(!closing&&now-flown<760){const up=keepOut(disc,hinge.rotation.y,Math.hypot(disc.position.x-7,disc.position.y),true);carry=Math.max(up<60?up:0,carry*Math.exp(-dt/.13))}else carry*=Math.exp(-dt/.09);
      disc.position.z+=carry;g.updateWorldMatrix(true,true);
    }
    if(trip){
      // 光碟只往一個方向走：先拔離中孔，朝托盤滑開，邊滑邊接上往托盤的弧線。盒子留在原地，紙雕跟著光碟讓出來的空間彈起。
      seat.updateWorldMatrix(true,false);seat.getWorldPosition(land);way.copy(g.worldToLocal(aside.copy(land)));way.x-=7;way.z=0;way.normalize();
      const rise=(paper.top()+18)*smooth(at/.4)+(tall?24:6)*smooth((at-.52)/.26)*(1-smooth((at-.88)/.3)),slip=124*smooth((at-.12)/.84),k=smooth(smooth((at-.58)/1.06)),turnK=smooth(smooth((at-.72)/.9)); // 滑出紙雕的範圍才轉向落座
      seatQ.setFromAxisAngle(aside.set(way.y,-way.x,0),.12*smooth((at-.1)/.5));one.copy(g.quaternion).multiply(seatQ).multiply(disc.quaternion);
      flyFrom.set(disc.position.x+way.x*slip,disc.position.y+way.y*slip,disc.position.z+rise).applyMatrix4(g.matrixWorld).lerp(land,k);flyFrom.y+=Math.sin(Math.PI*k)*(tall?3:-1.6);
      seat.getWorldQuaternion(flat).multiply(seatQ.setFromAxisAngle(aside.set(1,0,0),-Math.PI/2));one.slerp(flat,turnK);
      const big=g.scale.x*(1-k)+size*k,gone=clamp((at-beat.out)/.75,0,1),e=gone*gone*(1.7-.7*gone);
      // 光碟還在盒子上方時，後緣要一直高過紙雕與盒蓋，不夠高就沿著盒面往外讓。
      if(at<1.5){
        toLocal.copy(g.quaternion).invert();disc.position.copy(g.worldToLocal(aside.copy(flyFrom)));disc.quaternion.copy(toLocal.multiply(one));disc.scale.setScalar(big/g.scale.x);
        disc.position.z+=300;const gap=paper.ceiling(disc)-300;disc.position.z-=300; // 先抬高再量，光碟低於盒面時也量得到
        const over=keepOut(disc,hinge.rotation.y,Math.hypot(disc.position.x-7,disc.position.y),true),up=Math.max(at>.42&&gap<600?paper.top()+3-gap:0,over<60?over:0);
        carry=Math.max(up,carry*Math.exp(-dt/.16));
      }else carry*=Math.exp(-dt/.16);
      flyFrom.add(aside.set(0,0,carry*g.scale.x).applyQuaternion(g.quaternion));
      // 看完了，盒子帶著紙雕讓開，蓋子順勢合一點。
      const [ax,ay]=tall?[-1.25,.12]:[-.16,1.2];aside.set(ax*2*z/lens[0],-ay*2*z/lens[5],0).applyQuaternion(camera.quaternion).multiplyScalar(near*e);
      g.position.add(aside);g.quaternion.multiply(seatQ.setFromAxisAngle(aside.set(0,0,1),.22*e));hinge.rotation.y*=1-.3*e;g.updateWorldMatrix(true,true);
      disc.position.copy(g.worldToLocal(flyFrom));disc.quaternion.copy(toLocal.copy(g.quaternion).invert().multiply(one));disc.scale.setScalar(big/g.scale.x);g.updateWorldMatrix(true,true);
    }
    disc.updateMatrix();const stir=paper.step(disc,dt,calm.matches,smooth((b-.8)/.15));
    inside.slope(camera.getWorldPosition(eye).applyMatrix4(inv.copy(rest).invert()));
    restless=drag||trip&&album.load<1||stir||w!==want||ink<1&&inside.ready&&!closing&&!inserting||all.some(s=>Math.abs(s.v)>.0008)||Math.abs(S.spin.x)>.001&&gone<1.2||Math.abs(S.lid.x-S.yaw.x-S.spin.x)>.0006;
    if(restless)redraw();
  };
  const el=dialog;el.style.touchAction='none';
  // 選片停在這一片時先備好，開盒就不用等。
  album.prepare=i=>{if(index===-1)inside.dress(i)};
  window.CaseInside={renderer:ctx.renderer,S,desk,paper,inside,cases,camera,placing,replay(){ink=0;opened=performance.now();redraw()},get index(){return index},get ink(){return ink},get hold(){return hold},get load(){return album.load}};
  return album;
};
})();
