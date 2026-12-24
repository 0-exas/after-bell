// The aperture, particles and bent sticker surfaces share a transparent WebGL canvas.
// Clear pixels reveal the live scene underneath.
window.createSpiritRenderer = function (canvas, atlas, emitters, impact) {
  'use strict';
  const gl = canvas.getContext('webgl2', {alpha:true, premultipliedAlpha:true, antialias:true});
  if (!gl) throw new Error('無法啟動精靈繪製');
  const programs=[];
  function program(vertex, fragment) {
    const shaders = [vertex, fragment].map((source, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source);
      gl.compileShader(shader);
      return shader;
    });
    const p = gl.createProgram();
    shaders.forEach(s => gl.attachShader(p, s)); gl.linkProgram(p);
    const made={p,u:{},shaders};
    programs.push(made);
    return made;
  }
  // 全部送出編譯後才問結果。片頭用 ready() 等背景編譯，其他地方第一次繪製時直接補上。
  let bound=false;
  function bind() {
    if (bound) return;
    for (const {p,u,shaders} of programs) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(shaders.map(s=>gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(p));
      shaders.forEach(s => gl.deleteShader(s));
      for (let i=0; i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS); i++) {
        const name=gl.getActiveUniform(p,i).name;
        u[name.replace('[0]','')]=gl.getUniformLocation(p,name);
      }
    }
    gl.useProgram(scene.p);gl.uniform3fv(scene.u.turns,turns);
    bound=true;
  }
  const scene=program(`
    void main(){ vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(v*2.-1.,0.,1.); }
  `,`
    uniform vec2 size, origin;
    uniform vec3 glowColor;
    uniform float cell, opening, time, bloom, hop, shimmer, passage, corner, inkPrism, window;
    uniform int exitMode;
    uniform sampler2D field;
    out vec4 frag;
    uniform float growth[48];
    uniform vec3 turns[63];
    float silhouette(vec2 g){
      g.y+=step(5.5,g.x)*hop;
      vec2 uv=(g+vec2(2.))/vec2(12.,10.);
      return (texture(field,clamp(uv,0.,1.)).r-.5)*6.+length(max(abs(uv-.5)-.5,0.)*vec2(12.,10.));
    }
    float aperture(vec2 g){
      float contour=silhouette(g);
      if(opening>=.98)return contour;
      ivec2 home=ivec2(floor(g));
      float live=8.;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
        ivec2 tile=home+ivec2(i,j);
        if(any(lessThan(tile,ivec2(0)))||any(greaterThanEqual(tile,ivec2(8,6))))continue;
        float k=growth[tile.y*8+tile.x];
        if(k<=0.)continue;
        vec2 q=abs(g-vec2(tile)-.5)-.55*k;
        live=min(live,length(max(q,0.))+min(max(q.x,q.y),0.)-.095*k);
      }
      return mix(max(contour,live),contour,smoothstep(.94,.98,opening));
    }
    // 從原字格的 9 × 7 個交點取最近的轉角，直接計算放大後的圓弧。
    // xy 是轉角向內的方向，z 區分外角與凹角。直邊仍沿用原輪廓。
    float edge(vec2 g){
      if((exitMode==4||exitMode==5) && passage>0. && opening>=.98){
        vec2 v=clamp(floor(g+.5),vec2(0.),vec2(8.,6.));
        vec3 turn=turns[int(v.y)*9+int(v.x)];
        if(turn.z!=0. && all(lessThanEqual(abs(g-v),vec2(.5)))){
          vec2 q=(v-g)*turn.xy+corner;
          return turn.z*(length(max(q,0.))+min(0.,max(q.x,q.y))-corner);
        }
      }
      return aperture(g);
    }
    // 字面像彎曲的鍍膜。以筆畫內緣的距離折彎反光，讓分色沿著轉角走。
    vec3 coatedInk(vec2 g,float d,float push){
      const vec3 klein=vec3(15.,52.,229.)/255.;
      float amount=inkPrism*smoothstep(.18,.82,opening)*(1.-smoothstep(.25,.87,push));
      if(amount<=0.||d>.08)return klein;
      g.y+=step(5.5,g.x)*hop;
      float clock=.69*shimmer+1.7*push;
      float bend=exp(-max(0.,-d)*4.2);
      float wave=.48*g.x+.32*g.y+.39*sin(g.y*1.49-clock)+.14*cos(g.x*1.74+.7*clock);
      float film=wave+.42*bend+.28*sin(clock+g.x*.75)-clock;
      float band=sin(2.7*film);
      vec3 offset=(band-vec3(.51,.02,-.43))*vec3(3.2,2.55,2.25);
      vec3 split=exp(-offset*offset);
      float edge=exp(-abs(d+.067)*16.);
      float light=.5+.5*cos(film*2.7+.8);
      vec3 colour=mix(klein,vec3(.20,.08,.83),.35+.26*sin(wave+clock));
      colour+=split*vec3(1.05,.94,.36)*(.24+.66*light)*(.68+.32*bend);
      // 色帶交會處露出一線偏暖的反光，留住大面積的克萊茵藍。
      float glint=exp(-pow(abs(band-.28)*6.5,2.))*light;
      colour=mix(colour,vec3(1.,.89,.49),glint*.84);
      colour+=vec3(.26,.64,.75)*edge*(.32+.68*light);
      colour+=vec3(.16,.36,.45)*exp(-abs(band+.13)*14.)*light;
      return mix(klein,min(colour,vec3(1.)),amount);
    }
    void main(){
      vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-size*.5;
      vec2 local=px-origin*size*.5;
      float t=clamp(passage/1.06,0.,1.);
      float edgeLight=0.,cover=1.;
      if(exitMode==1 && t>0.){
        // CRT：字形垂直收成一條磷光線，再從同一條線掃開。
        float pinch=smoothstep(0.,.39,t);
        local.y/=max(.015,1.-pinch);
        float reach=mix(3.8*cell,size.x*.7,smoothstep(.16,.43,t));
        float scan=smoothstep(.41,.99,t)*size.y*.73;
        float d=abs(px.y-origin.y*size.y*.5)-scan;
        float beam=exp(-abs(d)/max(1.,size.y*.0018))+.28*exp(-abs(d)/(.018*size.y));
        edgeLight=beam*smoothstep(.13,.37,t)*(1.-smoothstep(.57,.96,t))
          *(1.-smoothstep(.72*reach,reach,abs(local.x)));
        if(t>.41)cover=smoothstep(-1.,1.,d);
      }else if(exitMode==2 && t>0.){
        // 句點先開洞，鄰格依距離相繼打開。格距和定稿字洞相同。
        vec2 uv=local/cell+vec2(4.,3.);
        vec2 tile=floor(uv);
        vec2 delta=abs(tile+.5-vec2(7.,5.));
        float delay=length(delta)*cell/length(size*.5+abs(origin*size*.5+vec2(3.,2.)*cell));
        delay+=.092*fract(sin(dot(tile,vec2(12.73,49.31)))*1923.);
        float k=smoothstep(0.,.21,t-delay*.7);
        vec2 q=abs(fract(uv)-.5)-.62*k+.085;
        float d=length(max(q,0.))+min(0.,max(q.x,q.y))-.085;
        cover=mix(1.,smoothstep(-.6,.6,d*cell),smoothstep(0.,.07,k));
        edgeLight=.72*exp(-abs(d)*cell*.45)*sin(k*3.14159);
      }else if(exitMode==3 && t>0.){
        // 上緣作為轉軸，將觀察射線投回轉動中的整片字板。
        float angle=1.571*smoothstep(0.,1.,t);
        float y=px.y/size.y+.5;
        float den=cos(angle)-y*.52*sin(angle);
        if(den<=0.){frag=vec4(0.);return;}
        float depth=y/den;
        vec2 board=vec2(px.x*(1.+depth*.52*sin(angle)),(depth-.5)*size.y);
        float rim=min(size.x*.5-abs(board.x),size.y*.5-board.y);
        if(rim<0.){frag=vec4(0.);return;}
        local=board-origin*size*.5;
        edgeLight=sin(angle)*(.74*exp(-rim*.28)+.12*exp(-rim*.025));
      }
      // 跳回原位的句點佔第 6～8 欄、4～6 列。以它為支點放大整個字洞，
      // 讓 s 的筆畫掠出畫面。底下的電腦和鏡頭維持原位。
      float zoom=1.;
      if(exitMode==4 && t>0.){
        vec2 pivot=vec2(3.,2.)*cell;
        vec2 reach=size*.5+abs(origin*size*.5+pivot);
        float full=1.12*length(reach)/cell;
        zoom=pow(full,smoothstep(0.,1.,t));
        local=pivot+(local-pivot)/zoom;
      }
      vec2 g=local/cell+vec2(4.,3.);
      float vignette=exp(-dot(px/size,px/size)*6.);
      vec3 dark=mix(vec3(.008,.011,.024),vec3(.022,.030,.055),vignette);
      if(opening<.001){frag=vec4(dark,1.);return;}
      if(cover<=0. && edgeLight<.001){frag=vec4(0.);return;}
      if(length(g-vec2(4.,3.))>34. && ((exitMode!=0&&exitMode!=5)||passage<.01)){
        frag=vec4(dark*cover+glowColor*edgeLight,max(cover,edgeLight));return;
      }

      // Intersect the ray with both faces of a slab three metres ahead.
      // At passage 1 the eye reaches its front face inside the central stroke.
      vec2 entry=vec2(3.55,3.45);
      float push=(exitMode==0||exitMode==5)?passage:0.;
      vec2 backRay=mix((g-vec2(4.,3.))*.955+vec2(4.08,2.88),entry,push*.955);
      g=mix(g,entry,min(1.,push));
      if(exitMode==4)backRay=mix(g,backRay,1./zoom);
      float front=edge(g);
      // The back face sits behind the front cut. The offset exposes the inside bevel.
      float back=edge(backRay);
      float aa=max(.017,1./cell)/zoom;
      float drift=smoothstep(.55,1.,opening);
      float hole=1.-smoothstep(-aa,aa,max(front,back));
      float wall=(1.-smoothstep(-aa,aa,front))*(1.-hole);
      vec3 radiance=glowColor;
      // Integrate transmitted light through successive depth slices of haze.
      // Each slice projects back onto the opening. Its signed distance supplies
      // fractional coverage for a finite emitter, including at re-entrant corners.
      vec2 source=vec2(3.45,2.85)+drift*vec2(.39*sin(shimmer*1.21)+.14*sin(shimmer*2.1),.27*sin(shimmer*.84));
      float scatter=0.;
      const int slices=28;
      if(zoom<4.)for(int i=0;i<slices;i++){
        float z=(float(i)+.5)/float(slices);
        float projection=1./(1.+5.*z*z);
        vec2 samplePos=source+(g-source)*projection;
        float penumbra=.075+.40*z;
        float transmission=1.-smoothstep(-penumbra,penumbra,aperture(samplePos));
        scatter+=transmission*projection*exp(-1.3*z);
      }
      scatter*=6./float(slices)*exp(-.13*length(g-source));
      float rim=exp(-abs(front)*2.4);
      float flash=exp(-max(0.,time-3.62)*6.);
      float halo=(scatter+.21*rim)*bloom*smoothstep(.025,.76,opening)*mix(.65,1.,smoothstep(.45,1.,opening));
      halo*=1.+.13*drift*sin(shimmer*1.32+g.x*.88+g.y*.43)
                +.22*hop*smoothstep(4.5,7.,g.x);
      halo*=1.-smoothstep(.82,1.05,passage);
      if(exitMode==4){
        // 擴開後只保留貼著洞壁的光，避免大面積光霧蒙住機身。
        halo=mix(halo,.52*bloom*exp(-abs(front)*zoom*3.4),smoothstep(1.,4.,zoom));
      }
      float veil=clamp(halo*(.09+.25*flash),0.,.60);
      float opacity=1.-hole*(1.-veil);
      vec3 emission=radiance*(1.-exp(-halo*1.9));
      // 實心面只取代舊字洞內側，外側仍使用同一組 28 層散射、顏色與強度。
      if(exitMode==5){
        float line=max(.0001,aa*max(.01,1.-push));
        float ink=1.-smoothstep(-line,line,front);
        vec3 face=coatedInk(g,front,push);
        float see=0.;
        if(window>0.&&passage>0.){
          // 重新整理時 s. 是一扇窗。藍色像一層薄膜，從鏡頭要穿過的那一點開始變薄，往外散開，
          // 最後才退到筆畫邊緣，和洞口的邊光接在一起。每一處都慢慢變薄，看不到分界。
          float inside=max(0.,-front)/max(.12,1.-push);
          float later=.40*min(1.,length(g-entry)/5.2)+.40*exp(-3.*inside);
          float thin=smoothstep(0.,1.,(passage/.74-later*.82)/.58);
          see=ink*thin;
          face=mix(face,dark+emission,.55*thin*exp(-5.*inside));
        }
        frag=vec4(mix(dark+emission,face,ink)*(1.-see),1.-see);
        return;
      }
      vec3 col=dark*(1.-hole)+wall*radiance*.46+emission;
      // 在落點傳開前，洞內維持原來的藍紫暗場，遮住已就位的實體。
      if(exitMode==4 && hole>0.){
        float wave=length(g-vec2(7.,5.))*.022;
        float mask=(1.-smoothstep(wave,wave+.045,t))*(1.-opacity);
        col=min(vec3(opacity),col)+vec3(.095,.14,.355)*mask;
        opacity+=mask;
      }
      vec3 edgeTint=mix(glowColor,vec3(.83,.93,1.),smoothstep(.3,1.,edgeLight));
      frag=vec4(min(vec3(opacity),col)*cover+edgeTint*edgeLight,max(opacity*cover,edgeLight));
    }
  `);
  const sprite=program(`
    layout(location=0) in vec2 uv;
    uniform vec2 center, aspect;
    uniform vec3 angles;
    uniform float scale, bend, phase;
    out vec2 st;
    out float light;
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
      st=uv;
      vec3 q=vec3(uv-.5,0.);
      float a=bend*(q.x*2.+.22*sin(phase));
      q.z=(1.-cos(a))*.45;
      q.x*=1.-min(.32,bend*.12);
      vec3 n=normalize(vec3(-sin(a),0.,cos(a)));
      q.yz=rot(angles.x)*q.yz; q.xz=rot(angles.y)*q.xz; q.xy=rot(angles.z)*q.xy;
      n.yz=rot(angles.x)*n.yz; n.xz=rot(angles.y)*n.xz;
      light=.80+.24*abs(dot(n,normalize(vec3(-.33,-.45,.83))));
      float lens=1.-q.z*.24;
      gl_Position=vec4((center+q.xy*aspect*scale/lens)*vec2(1.,-1.),0.,1.);
    }
  `,`
    uniform sampler2D book;
    uniform vec2 tiles, brush;
    uniform float transition, fade;
    in vec2 st; in float light;
    out vec4 frag;
    vec4 tile(float id, vec2 v){
      if(any(lessThan(v,vec2(0.)))||any(greaterThan(v,vec2(1.))))return vec4(0.);
      vec2 inset=clamp(v,vec2(.002),vec2(.998));
      return texture(book,(vec2(mod(id,4.),floor(id/4.))+inset)/vec2(4.,3.));
    }
    void main(){
      vec4 c=vec4(0.);
      for(int i=0;i<5;i++){
        vec2 offset=brush*(float(i)*.25-.5);
        c+=mix(tile(tiles.x,st+offset),tile(tiles.y,st+offset),transition)*.2;
      }
      frag=vec4(c.rgb*light,c.a)*fade;
    }
  `);
  const dust=program(`
    layout(location=0) in vec2 pos;
    layout(location=1) in vec3 metrics;
    layout(location=2) in vec3 tint;
    uniform vec2 viewport;
    out vec4 color;flat out float symbol;
    void main(){
      gl_Position=vec4(pos*vec2(1.,-1.),0.,1.);
      gl_PointSize=metrics.x*viewport.x;
      color=vec4(tint,metrics.y);
      symbol=metrics.z;
    }
  `,`
    uniform sampler2D letters;
    in vec4 color;flat in float symbol;out vec4 frag;
    void main(){
      float r=length(gl_PointCoord*2.-1.);
      float a=color.a*(exp(-r*r*5.)*.7+exp(-r*r*38.)*.3)*(1.-smoothstep(.8,1.,r));
      if(symbol>=0.)a=color.a*texture(letters,vec2((symbol+clamp(gl_PointCoord.x,.01,.99))/16.,gl_PointCoord.y)).a;
      frag=vec4(color.rgb*a,a);
    }
  `);
  function texture(unit) {
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  }
  if(atlas){
    texture(0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  }
  // Distance to exposed edges of the exhibition's pixel mark, in glyph-cell units.
  texture(2);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,window.createMeadowLetterAtlas());
  const rows=window.createSpiritRenderer.markRows;
  const filled=(x,y)=>rows[y]?.[x]==='1', edges=[];
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{
    if(v!=='1')return;
    if(!filled(x-1,y))edges.push([x,y,x,y+1]);
    if(!filled(x+1,y))edges.push([x+1,y,x+1,y+1]);
    if(!filled(x,y-1))edges.push([x,y,x+1,y]);
    if(!filled(x,y+1))edges.push([x,y+1,x+1,y+1]);
  }));
  const corners=[];
  for(let y=0;y<=rows.length;y++)for(let x=0;x<=rows[0].length;x++){
    const quadrants=[[-1,-1],[1,-1],[-1,1],[1,1]];
    const occupancy=quadrants.map(([dx,dy])=>filled(x+(dx<0?-1:0),y+(dy<0?-1:0)));
    const count=occupancy.filter(Boolean).length;
    if(count===1||count===3){
      const convex=count===1;
      const [dx,dy]=quadrants[occupancy.indexOf(convex)];
      corners.push([x,y,dx,dy,convex?1:-1]);
    }
  }
  const turns=new Float32Array(9*7*3);
  for(const [x,y,dx,dy,sign] of corners)turns.set([dx,dy,sign],3*(y*9+x));
  const samples=32,fw=12*samples,fh=10*samples;
  const baseField=new Uint8Array(fw*fh),data=new Uint8Array(fw*fh);
  const encode=d=>Math.max(0,Math.min(255,Math.round(255*(.5+d/6))));
  for(let i=0;i<baseField.length;i++){
    const x=(i%fw+.5)/samples-2,y=(Math.floor(i/fw)+.5)/samples-2;
    let d=9;
    for(const [l,t,r,b] of edges)d=Math.min(d,Math.max(l-x,0,x-r)**2+Math.max(t-y,0,y-b)**2);
    baseField[i]=encode(Math.sqrt(d)*(filled(Math.floor(x),Math.floor(y))?-1:1));
  }
  texture(1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,fw,fh,0,gl.RED,gl.UNSIGNED_BYTE,baseField);
  // 頁眉直接讀取片頭的圓角字模，包括內凹轉角、句點及工作室的圓角設定。
  const badge=emitters&&document.getElementById('mast-mark')?.getContext('2d');
  let markRadius=-1;
  function updateMark(radius){
    if(radius===markRadius)return;
    markRadius=radius;
    data.set(baseField);
    const steps=Math.round(radius*samples);
    for(const [cx,cy,dx,dy,sign] of corners){
      const x=(cx+2)*samples+(dx<0?-1:0),y=(cy+2)*samples+(dy<0?-1:0);
      for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){
        const u=(i+.5)/samples,v=(j+.5)/samples;
        data[(y+dy*j)*fw+x+dx*i]=encode(sign*(Math.hypot(radius-u,radius-v)-radius));
      }
    }
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,fw,fh,0,gl.RED,gl.UNSIGNED_BYTE,data);
    if(badge){
      const w=8*samples,h=6*samples,ink=badge.createImageData(w,h);
      ink.data.fill(255);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const d=data[(y+2*samples)*fw+x+2*samples];
        ink.data[(y*w+x)*4+3]=128+(127.5-d)*6*samples;
      }
      badge.putImageData(ink,0,0);
    }
  }
  if(badge)updateMark(Home.spirits.pixelRadius/100);
  function geometry(values,attrs,usage){
    const vao=gl.createVertexArray(),buffer=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,values,usage);
    let offset=0;const stride=attrs.reduce((a,b)=>a+b,0)*4;
    attrs.forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride,offset);offset+=n*4;});
    gl.bindVertexArray(null);return {vao,buffer};
  }
  const grid=[];
  for(let x=0;x<18;x++)for(const [dx,dy] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]])grid.push((x+dx)/18,dy);
  const surface=geometry(new Float32Array(grid),[2],gl.STATIC_DRAW);
  const dots=geometry(0,[2,3,3],gl.STREAM_DRAW);
  const pixelTrail=emitters&&window.createIntroPixelTrail(gl,program);
  function render(frame){
    bind();
    // dpr 與 clip 給重整的成形用：先畫小張的光，再只畫 s. 那一塊。
    const dpr=frame.dpr||Math.min(devicePixelRatio||1,1.6),w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    if(frame.open>0)updateMark(frame.cornerRadius);
    gl.viewport(0,0,w,h);gl.disable(gl.BLEND);
    if(frame.clip){const [x,y,cw,ch]=frame.clip;gl.enable(gl.SCISSOR_TEST);gl.scissor(x,h-y-ch,cw,ch);}
    gl.bindVertexArray(null);gl.useProgram(scene.p);
    gl.uniform2fv(scene.u.origin,frame.markOrigin);gl.uniform2f(scene.u.size,w,h);gl.uniform1f(scene.u.cell,Math.min(w*.065,h*.052)*frame.markScale);
    gl.uniform1f(scene.u.hop,frame.hop||0);gl.uniform1f(scene.u.shimmer,frame.shimmer||0);gl.uniform1f(scene.u.passage,frame.passage||0);gl.uniform1f(scene.u.window,frame.window||0);
    gl.uniform1f(scene.u.corner,frame.cornerRadius||0);
    gl.uniform1f(scene.u.inkPrism,window.Home?.config().inkPrism??0);
    gl.uniform1i(scene.u.exitMode,frame.legacyFlight?0:['push','crt','tiles','flip','dot','signal'].indexOf(frame.transition));
    if(frame.growth)gl.uniform1fv(scene.u.growth,frame.growth);
    gl.uniform1f(scene.u.time,frame.time);gl.uniform1f(scene.u.opening,frame.open);gl.uniform1f(scene.u.bloom,frame.bloom);
    const color=parseInt(frame.color.slice(1),16);
    const tint=[(color>>16)/255,((color>>8)&255)/255,(color&255)/255];
    gl.uniform3fv(scene.u.glowColor,tint);
    gl.uniform1i(scene.u.field,1);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);
    if(pixelTrail&&frame.pixelFilter)pixelTrail(frame,impact,emitters,w,h,tint);
    gl.blendFunc(gl.ONE,gl.ONE);
    if(frame.points.length){
      gl.useProgram(dust.p);gl.bindVertexArray(dots.vao);gl.bindBuffer(gl.ARRAY_BUFFER,dots.buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(frame.points),gl.STREAM_DRAW);
      gl.uniform2f(dust.u.viewport,dpr,1);gl.uniform1i(dust.u.letters,2);gl.drawArrays(gl.POINTS,0,frame.points.length/8);
    }
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.useProgram(sprite.p);gl.bindVertexArray(surface.vao);
    gl.uniform1i(sprite.u.book,0);gl.uniform2f(sprite.u.aspect,Math.min(w,h)/w,Math.min(w,h)/h);
    for(const s of frame.sprites){
      gl.uniform2fv(sprite.u.center,s.xy);gl.uniform3fv(sprite.u.angles,s.angles);
      gl.uniform1f(sprite.u.scale,s.scale);gl.uniform1f(sprite.u.bend,s.bend);gl.uniform1f(sprite.u.phase,s.phase);
      gl.uniform2fv(sprite.u.tiles,s.tiles);gl.uniform2fv(sprite.u.brush,s.brush);
      gl.uniform1f(sprite.u.transition,s.mix);gl.uniform1f(sprite.u.fade,s.fade);
      gl.drawArrays(gl.TRIANGLES,0,grid.length/2);
    }
    gl.bindVertexArray(null);
    window.SceneLens?.apply(gl);
    if(frame.clip)gl.disable(gl.SCISSOR_TEST);
  }
  render.ready=()=>Home.linked(gl,[...programs.map(made=>made.p),window.SceneLens?.prime(gl)].filter(Boolean)).then(bind);
  return render;
};
window.createSpiritRenderer.markRows=['01111000','11000000','01110000','00011000','11011011','01110011'];
