(() => {
'use strict';
const W=window.MeadowWorld, S=window.MeadowShaders;
function addCellNoise(data){
  const size=32, cells=8, random=W.random(871);
  const centers=Float32Array.from({length:cells**3*3},random);
  for(let z=0;z<size;z++)for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/4,v=(y+.5)/4,w=(z+.5)/4;
    let nearest=3;
    for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const a=Math.floor(u)+i,b=Math.floor(v)+j,c=Math.floor(w)+k;
      const idx=3*((c&7)*64+(b&7)*8+(a&7));
      const d=(a+centers[idx]-u)**2+(b+centers[idx+1]-v)**2+(c+centers[idx+2]-w)**2;
      nearest=Math.min(nearest,d);
    }
    data[4*((z*size+y)*size+x)]=Math.round(255*Math.min(1,Math.sqrt(nearest)));
  }
}
function createLandscape(canvas,background=false){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
  if(!gl)throw Error('需要 WebGL 2');
  const rand=W.random(2005), maps=['land','volume','grain','windMap','letters','sunlightMap','skyImage','eddies','highlights','pileMap','','rainBaseMap'];
  const programs=[];
  function program(vertex,fragment){
    const id=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
      gl.attachShader(id,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(id);
    const p={id,u:{}};
    programs.push(p);
    return p;
  }
  // 所有程式先送入顯卡再查狀態，避免每個著色器同步阻塞精靈的繪製。
  function bind({id,u}){
    if(!gl.getProgramParameter(id,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(id));
    gl.useProgram(id);
    const count=gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS);
    for(let i=0;i<count;i++){
      const name=gl.getActiveUniform(id,i).name;
      u[name]=gl.getUniformLocation(id,name);
      if(maps.includes(name))gl.uniform1i(u[name],maps.indexOf(name));
    }
  }
  const sky=program(S.quad,S.sky), light=program(S.quad,S.lightPass);
  const flare=program(S.flareV,S.flareF);
  const brightPass=program(S.quad,`#version 300 es
    precision highp float;uniform sampler2D skyImage;
    in vec2 ndc;out vec4 result;
    void main(){
      vec3 c=texture(skyImage,ndc*.5+.5).rgb;
      result=vec4(c*smoothstep(.72,.96,dot(c,vec3(.213,.715,.072))),1.);
    }`);
  const backdrop=program(S.quad,`#version 300 es
    precision highp float;uniform sampler2D skyImage, highlights;uniform float bloom;
    uniform vec3 shiftClip;in vec2 ndc;out vec4 result;
    void main(){
      vec2 uv=ndc*.5+.5;
      float iz=texture(skyImage,uv).a/110.;
      vec2 flow=(shiftClip.xy-ndc*shiftClip.z)*iz;
      uv-=flow*.5;
      vec3 glow=.62*textureLod(highlights,uv,1.5).rgb+.38*textureLod(highlights,uv,3.5).rgb;
      result=vec4(texture(skyImage,uv).rgb+bloom*glow,1.);
    }`);
  // 電源鍵周圍先透出天光。捲動退場則整幅一起回到夜色。
  const archivePass=program(S.quad,`#version 300 es
    precision highp float;
    in vec2 ndc;out vec4 result;
    uniform float archive,aspect,mist,opening,nightWave;
    uniform vec2 source;
    void main(){
      vec2 p=ndc*vec2(aspect,1.);
      vec2 v=p-vec2(0.,.28);
      vec3 col=vec3(.008,.012,.048);
      col+=mist*vec3(.065,.087,.28)*exp(-1.45*dot(v,v));
      vec2 bounce=p+vec2(.48,.24);
      col+=mist*vec3(.11,.035,.16)*exp(-2.5*dot(bounce,bounce));
      float veil=archive;
      if(nightWave>0. && nightWave<1.){
        vec2 origin=(2.*source-1.)*vec2(aspect,-1.);
        float d=length(p-origin)/length(vec2(aspect,1.)+abs(origin));
        float halo=exp(-18.*pow(abs(d-nightWave),2.))*sin(nightWave*3.14159);
        col+=halo*vec3(.055,.12,.24);
      }
      if(opening>0. && archive<1.){
        vec2 origin=(2.*source-1.)*vec2(aspect,-1.);
        float d=length(p-origin)/length(vec2(aspect,1.)+abs(origin));
        float front=(1.-archive)*1.54-.54;
        float glow=exp(-16.*pow(abs(d-front-.24),2.))*sin(archive*3.14159);
        veil=smoothstep(front,front+.54,d);
        col+=glow*vec3(.18,.32,.48);
      }
      result=vec4(col,veil);
    }`);
  // 六個部件的接觸暗部沿同一組坡面頂點計算，與草紋一起留在標題後方。
  const contacts=new Float32Array(6*4);
  const contactPass=program(S.terrainV,`#version 300 es
    precision highp float;
    in vec3 pos;
    uniform vec4 contacts[6];
    out vec4 result;
    void main(){
      float sum=0.;
      for(int i=0;i<6;i++){
        vec4 p=contacts[i];
        vec2 v=(pos.xz-p.xy)/max(.01,p.z);
        sum+=exp(-dot(v,v)*1.25)*p.w;
      }
      result=vec4(.01,.025,.075,1.-exp(-sum));
    }`);
  const terrain=program(S.terrainV,S.terrainF),grass=program(S.grassV,S.colored);
  const pile=program(S.pileV,S.pileF);
  const signs=program(S.grassSignV,S.glyphF);
  const glyph=program(S.glyphV,S.glyphF),birds=program(S.birdV,S.colored);
  function texture(unit,internal,format,type,w,h,data,repeat=false,linear=true){
    gl.activeTexture(gl.TEXTURE0+unit);
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    if(data instanceof HTMLCanvasElement)gl.texImage2D(gl.TEXTURE_2D,0,internal,format,type,data);
    else gl.texImage2D(gl.TEXTURE_2D,0,internal,w,h,0,format,type,data);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,linear?gl.LINEAR:gl.NEAREST);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);
    return t;
  }
  const surface=texture(0,gl.R32F,gl.RED,gl.FLOAT,W.nx,W.nz,null,false,false);
  const {density,rainBase}=W.makeClouds();
  if(background)window.Home.complete('clouds');
  texture(11,gl.R8,gl.RED,gl.UNSIGNED_BYTE,W.width,W.width,rainBase,true);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
  gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB8,W.width,W.height,W.width,0,gl.RGB,gl.UNSIGNED_BYTE,density);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
  const turbulence=Uint8Array.from({length:32*32*32*4},()=>rand()*255);
  addCellNoise(turbulence);
  gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,32,32,32,0,gl.RGBA,gl.UNSIGNED_BYTE,turbulence);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_3D,k,gl.LINEAR);
  const noise=Uint8Array.from({length:256*256},()=>rand()*255);
  texture(2,gl.R8,gl.RED,gl.UNSIGNED_BYTE,256,256,noise,true);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const wind=window.MeadowWind();
  const windTexture=texture(3,gl.R8,gl.RED,gl.UNSIGNED_BYTE,wind.w,wind.h,wind.data,true);
  const atlas=window.createMeadowLetterAtlas();
  texture(4,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,512,32,atlas);
  const shade=texture(5,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,256,256,null,true);
  const atmosphere=texture(6,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,1,1,null);
  const highlights=texture(8,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,1,1,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const fb=gl.createFramebuffer();
  const empty=gl.createVertexArray();
  function target(t,w,h){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    gl.viewport(0,0,w,h);
  }
  function buffer(target,data){
    const id=gl.createBuffer();gl.bindBuffer(target,id);gl.bufferData(target,data,gl.STATIC_DRAW);return id;
  }
  function geometry(data,attributes,indices){
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const vertexBuffer=buffer(gl.ARRAY_BUFFER,data);
    const stride=attributes.reduce((total,a)=>total+a[0],0);
    let offset=0;
    attributes.forEach(([size,divisor],i)=>{
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,stride*4,offset*4);
      gl.vertexAttribDivisor(i,divisor);offset+=size;
    });
    if(indices)buffer(gl.ELEMENT_ARRAY_BUFFER,indices);
    return {vao,vertexBuffer,count:indices?indices.length:data.length/stride};
  }
  const vertices=new Float32Array(W.nx*W.nz*2),indices=new Uint32Array((W.nx-1)*(W.nz-1)*6);
  let n=0;
  for(let j=0;j<W.nz;j++)for(let i=0;i<W.nx;i++){
    const k=j*W.nx+i;vertices[k*2]=W.originX+i*W.step;vertices[k*2+1]=W.originZ+j*W.step;
    if(i<W.nx-1 && j<W.nz-1){indices.set([k,k+W.nx,k+1,k+1,k+W.nx,k+W.nx+1],n);n+=6;}
  }
  const groundMesh=geometry(vertices,[[2,0]],indices);
  const stems=new Float32Array(30000*4*4);
  n=0;
  for(let tuft=0;tuft<30000;tuft++){
    const x=(rand()-.5)*104,z=-12+rand()*93;
    for(let j=0;j<4;j++){
      stems[n++]=x+rand()*.095;stems[n++]=z+rand()*.09;
      stems[n++]=.085+.16*rand();stems[n++]=rand()*6.28;
    }
  }
  const leaves=geometry(stems,[[4,1]]);
  // Each texel stores the height and colour of a cross-section through the nap.
  // Wrapped roots and mip levels keep the pile continuous as the camera travels.
  const pileRandom=W.random(607),pileSize=512,pileData=new Uint8Array(pileSize*pileSize*2);
  for(let i=0;i<18500;i++){
    const x=pileRandom()*pileSize,z=pileRandom()*pileSize;
    const radius=1.1+pileRandom()*1.9,height=.39+pileRandom()*.61,tint=50+pileRandom()*205;
    for(let j=Math.floor(z-radius);j<=z+radius;j++)for(let k=Math.floor(x-radius);k<=x+radius;k++){
      const d=((k+.5-x)**2+(j+.5-z)**2)/(radius*radius);
      if(d>=1)continue;
      const at=2*((j&511)*pileSize+(k&511)),level=Math.round(255*height*Math.sqrt(1-d));
      if(level>pileData[at]){pileData[at]=level;pileData[at+1]=tint;}
    }
  }
  texture(9,gl.RG8,gl.RG,gl.UNSIGNED_BYTE,pileSize,pileSize,pileData,true);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const patch=[],patchIndices=[];
  for(let j=0;j<=24;j++)for(let i=0;i<=24;i++){
    patch.push((i-12)*2,(j-12)*2);
    const k=j*25+i;
    if(i<24 && j<24)patchIndices.push(k,k+25,k+1,k+1,k+25,k+26);
  }
  const pileMesh=geometry(new Float32Array(patch),[[2,0]],new Uint32Array(patchIndices));
  const baseSigns=220,signRoots=new Float32Array(baseSigns*3*4),extra=W.random(221);
  for(let k=0;k<signRoots.length;k+=4){
    const sample=k<baseSigns*4?rand:extra;
    signRoots.set([sample()*32,sample()*32,sample()*.23,(sample()-.5)*4.1],k);
  }
  const groundSigns=geometry(signRoots,[[4,1]]);
  const drops=W.rainField(rand);
  // Each layer spans the full terrain. Interleave cells within each layer so
  // increasing the visible prefix adds drops without relocating existing ones.
  const baseRainCount=drops.length/4;
  const layers=W.rainLayers,field=new Float32Array(drops.length*layers);
  const rainRandom=W.random(81307);
  for(let layer=0;layer<layers;layer++){
    const source=layer===0?drops:W.rainField(rainRandom,layer);
    // This stride is coprime to the number of cells and jumps across rows.
    for(let i=0,cell=0;i<baseRainCount;i++,cell=(cell+16613)%baseRainCount){
      const from=cell*4,to=(layer*baseRainCount+i)*4;
      field.set(source.subarray(from,from+4),to);
    }
  }
  const rainfall=geometry(field,[[4,1]]);
  let firstLanding=1;
  for(let i=1;i<drops.length;i+=4)firstLanding=Math.min(firstLanding,drops[i]);
  const specks=[],rainDeck=[];
  let beacon=[-96,90,25],best=Infinity;
  for(let i=0;i<200000;i++){
    const ix=Math.floor(rand()*W.width),iy=Math.floor(rand()*W.height),iz=Math.floor(rand()*W.width);
    const k=3*((iz*W.height+iy)*W.width+ix);
    const fair=density[k],overcast=density[k+1];
    if(Math.max(fair,overcast)<10 || Math.min(fair,overcast)>230)continue;
    const target=fair>9?specks:rainDeck;
    target.push(((ix+rand())*2-160)*W.cloudScale,(W.base+(iy+rand())*W.thickness/W.height)*W.cloudScale,
      ((iz+rand())*2-64)*W.cloudScale,rand(),0,0,0);
    const idx=target.length-7,gx=target[idx],gy=target[idx+1],gz=target[idx+2];
    const score=(gx+96)**2+(gy-88)**2+(gz-22)**2;
    if(overcast>32&&overcast<78&&score<best){best=score;beacon=[gx,gy,gz];}
  }
  const cloudGlyphs=geometry(new Float32Array(specks),[[4,1],[3,1]]);
  const beaconColumn=Math.floor((beacon[0]/W.cloudScale+160)/2)+W.width*Math.floor((beacon[2]/W.cloudScale+64)/2);
  const deckTop=(W.base+W.thickness*rainBase[beaconColumn]/255)*W.cloudScale+W.openingDeckDepth;
  // A sparse upper fringe gives a close camera legible letters above the rain bank.
  const fringeRand=W.random(419);
  for(let iz=0;iz<W.width;iz+=2)for(let ix=0;ix<W.width;ix+=2){
    const x=(ix*2-160)*W.cloudScale,z=(iz*2-64)*W.cloudScale;
    const nearGate=Math.max(0,1-Math.hypot(x-beacon[0],z-beacon[2])/90);
    const count=1+Math.round(15*nearGate*nearGate);
    for(let n=0;n<count;n++){
      const u=fringeRand()*2,v=fringeRand()*2;
      const underside=rainBase[(iz+Math.floor(v))*W.width+ix+Math.floor(u)]/255;
      const top=(W.base+W.thickness*underside)*W.cloudScale+W.openingDeckDepth;
      rainDeck.push(x+u*2*W.cloudScale,top+1+fringeRand()*24,z+v*2*W.cloudScale,1+fringeRand(),0,0,0);
    }
  }
  const stormGlyphs=geometry(new Float32Array(rainDeck),[[4,1],[3,1]]);
  function createNetwork(){
    return {glyph:program(S.networkGlyphV,S.networkGlyphF),link:program(S.networkLinkV,S.networkLinkF),
      nodes:geometry(new Float32Array(0),[[4,1]]),links:geometry(new Float32Array(0),[[4,1]])};
  }
  const network=canvas.id==='meadow'?createNetwork():null;
  const wing=[];
  for(const sign of [-1,1]){
    wing.push(.35,0,0,-.23,0,0,-.15,.10,sign*.64, .35,0,0,-.15,.10,sign*.64,.1,.18,sign*1.28);
  }
  const flock=geometry(new Float32Array(wing),[[3,0]]);
  const probe=canvas.id==='meadow'?texture(12,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,128,64,null):null;
  const probePixels=new Uint8Array(128*64*4);let probeKey='',probeRevision=0;
  const shadePixels=new Uint8Array(256*256*4);
  let shadeRevision=0,shadeAsked=false;
  // 讀回顏色一律不等顯示卡，資料到了再用。當場等的話，內建顯示卡每次會停 0.06～0.15 秒。
  // 減少動態時畫面不會一直重畫，等不到下一格，才當場讀。
  let inbox=[];
  function readBack(width,height,out,arrived){
    if(!(window.Home?.progress<1)&&matchMedia('(prefers-reduced-motion: reduce)').matches&&!window.Quality?.light){
      inbox=inbox.filter(job=>job.out!==out);
      gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,out);arrived();return;
    }
    const buffer=gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);gl.bufferData(gl.PIXEL_PACK_BUFFER,out.length,gl.STREAM_READ);
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    inbox.push({buffer,out,arrived,fence:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)});gl.flush();
  }
  function collect(){
    while(inbox.length&&gl.clientWaitSync(inbox[0].fence,0,0)!==gl.TIMEOUT_EXPIRED){
      const {buffer,out,arrived,fence}=inbox.shift();
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,out);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
      gl.deleteBuffer(buffer);gl.deleteSync(fence);arrived();
    }
  }
  let shape='',heights,lastSun='',lastSky='',sw=0,sh=0,lastDrift=-100;
  function color(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);}
  function flyCamera(seconds,end,settings,times,w,h){
    const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
    const rad=Math.PI/180,yaw=75*rad,pitch=-14*rad;
    const cell=Math.min(w*.065,h*.052),f=1/Math.tan(settings.fov*rad/2);
    const dx=-.45*cell*2/(h*f),dy=(.018*Math.min(w,h)/2-.45*cell)*2/(h*f);
    const direction=[Math.sin(yaw)*Math.cos(pitch)+dx*Math.cos(yaw)-dy*Math.sin(pitch)*Math.sin(yaw),
      Math.sin(pitch)+dy*Math.cos(pitch),Math.cos(yaw)*Math.cos(pitch)-dx*Math.sin(yaw)-dy*Math.sin(pitch)*Math.cos(yaw)];
    const hold=.30+(times.firstRain-.30)*.94,cloudIn=(hold-.30)/times.rise;
    const originalGateY=beacon[1]-W.base*W.cloudScale*.41*(1-cloudIn)**1.6;
    const start=[beacon[0]+hold*W.cloudSpeed(settings.wind),originalGateY,beacon[2]]
      .map((v,i)=>v-direction[i]*12);
    const gate=1.18,flight=Math.min(1,seconds/gate);
    const rise=Math.max(0,deckTop+5-originalGateY);
    const entryHeight=rise*(1-smooth((seconds-gate)/(window.flightRoute.times[1]-gate)));
    const exit=start.map((v,i)=>v+direction[i]*3);
    if(seconds<=gate)return {eye:start.map((v,i)=>v+direction[i]*3*flight*flight+(i===1?entryHeight:0)),yaw,pitch,roll:0};
    const ground=(x,z)=>W.sampleGround(heights,x,z);
    // Interpolate clearance above the actual slope so the low pass follows the terrain.
    const mid=[end[0]-24,2.5,end[2]+4],last=[end[0],settings.cameraHeight,end[2]];
    const first=[exit[0],exit[1]-ground(exit[0],exit[2]),exit[2]];
    const tangent=[42,-4,2],split=6.15;
    const leg=seconds<split,span=leg?split-gate:9.8-split;
    const u=Math.min(1,(seconds-(leg?gate:split))/span);
    const a=leg?first:mid,b=leg?mid:last;
    const m=leg?direction.map(v=>v*6/gate*span):tangent.map(v=>v*span/(split-gate));
    const n=leg?tangent:[0,0,0];
    const point=a.map((v,i)=>(2*u**3-3*u*u+1)*v+(u**3-2*u*u+u)*m[i]+(-2*u**3+3*u*u)*b[i]+(u**3-u*u)*n[i]);
    point[1]+=ground(point[0],point[2])+entryHeight;
    const t=(seconds-gate)/(9.8-gate),bank=Math.sin(Math.PI*t)**2;
    const settle=smooth((t-.48)/.52);
    return {eye:point,yaw:yaw*(1-settle)+settings.pan*rad*settle+.12*Math.sin(t*Math.PI*2)*bank,
      pitch:pitch*(1-settle)+settings.tilt*rad*settle-.38*Math.sin(Math.PI*Math.min(1,t/.65))**2,
      roll:.11*Math.sin(2*Math.PI*t)*bank};
  }
  let prevEye=null,prevTour=-1,still='';
  function draw(settings,state,dt){
    const w0=canvas.clientWidth,h0=canvas.clientHeight;
    if(!w0 || !h0)return;
    if(inbox.length)collect();
    const scale=Math.min(window.Quality?.density??2,devicePixelRatio,2560/w0,1600/h0);
    // CRT 使用原場景另一台攝影機，先畫到畫布左下角，再由外部暗場覆蓋。
    const w=state.crt?.width??Math.max(1,Math.round(w0*scale)),h=state.crt?.height??Math.max(1,Math.round(h0*scale));
    if(!state.crt&&(canvas.width!==w || canvas.height!==h)){canvas.width=w;canvas.height=h;}
    const signature=[settings.hillHeight,settings.hillWidth,settings.hillX,settings.relief].join('/');
    if(signature!==shape){
      shape=signature;heights=W.groundHeights(settings);
      if(network){
        const grid=W.scaffold(heights);
        network.spacing=[grid.bay,grid.floor];
        for(const key of ['nodes','links']){
          gl.bindBuffer(gl.ARRAY_BUFFER,network[key].vertexBuffer);
          gl.bufferData(gl.ARRAY_BUFFER,grid[key],gl.STATIC_DRAW);
          network[key].count=grid[key].length/4;
        }
      }
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,surface);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W.nx,W.nz,gl.RED,gl.FLOAT,heights);
    }
    const times=W.openingTimes(settings);
    const speed=W.cloudSpeed(settings.wind),rainLead=times.firstRain*speed,rainTravel=times.rain*speed;
    const x=settings.cameraX,z=settings.cameraZ;
    const end=[x,draw.groundAt(x,z)+settings.cameraHeight,z];
    const tourTime=state.tourTime??-1;
    const route=window.flightRoute;
    route.bind(t=>flyCamera(t,end,settings,times,w,h));
    const camera=tourTime>=0?route.sample(tourTime):null;
    const third=route.keys[2].t,fourth=route.keys[3].t;
    const leader=camera&&tourTime>third?route.sample(third):camera;
    const spread=Math.min(1,Math.max(0,(tourTime-third)/(fourth-third)));
    const rad=Math.PI/180,pan=settings.pan*rad;
    const lookX=state.lookX||0,lookY=state.lookY||0;
    // A small sideways lean separates nearby grass from the distant ridges.
    const eye=state.workCamera?.eye||camera?.eye||[end[0]+Math.cos(pan)*lookX*.12,end[1]+lookY*.045,end[2]-Math.sin(pan)*lookX*.12];
    const dtTour=tourTime-prevTour;
    const exposure=prevEye&&prevTour>=0&&dtTour>0&&dtTour<.4?Math.min(1,.032*route.rate/dtTour):0;
    const shutter=eye.map((v,i)=>exposure?(v-prevEye[i])*exposure:0);
    prevEye=eye;prevTour=tourTime;
    const az=settings.lightAngle*Math.PI/180,el=settings.sunHeight*Math.PI/180;
    const sun=[-Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)];
    const baseFov=settings.fov*Math.PI/360;
    // 首頁為兩側標題預留位置，捲動至 30% 接回原鏡位。獨立展場不套用。
    const portraitPad=window.MeadowScore?Math.min(.13,Math.max(0,h/w-1)*.18):0;
    const originalFit=Math.max(1,h/w*(1+portraitPad));
    const coverFit=originalFit+((state.coverFit||originalFit)-originalFit)*(state.coverWeight||0);
    const portraitFit=1+(coverFit-1)*(state.fitPortrait||0);
    const f=state.workCamera?1/Math.tan(state.workCamera.fov*Math.PI/360):1/(Math.tan(baseFov)*portraitFit);
    const weatherTime=state.codeTime*(.46+.54*settings.wind);
    const values={...settings,...state,cloudDepth:settings.cloudDepth*state.cloudBody,panorama:0,waveSpread:28*spread+86*spread**2+2300*spread**5,rainLead,rainTravel,weatherTime,
      firstImpact:firstLanding*times.rain/times.grassEnd,awayWave:Number(settings.waveDirection==='away'),
      rainShutter:state.rainShutter||0,roll:state.workCamera?0:camera?.roll??(state.cameraRoll||0),inTour:Number(!!camera),pitch:state.workCamera?.pitch??camera?.pitch??(settings.tilt+lookY*1.15)*rad,heading:state.workCamera?.heading??camera?.yaw??pan+lookX*2.1*rad,viewportHeight:h};
    const vectors={waveOrigin:[leader?.eye[0]||0,leader?.eye[2]||0],waveForward:[Math.sin(leader?.yaw||0),Math.cos(leader?.yaw||0)],eye,shutter,sun,lens:[f*h/w,f],gridOrigin:[W.originX,W.originZ]};
    for(const k of ['terminalColor','skyColor','grassColor','cloudColor','sunColor','codeColor'])vectors[k]=color(settings[k]);
    function use(prog,vao){
      gl.useProgram(prog.id);gl.bindVertexArray(vao);
      for(const [k,loc] of Object.entries(prog.u)){
        if(vectors[k]){if(vectors[k].length===2)gl.uniform2fv(loc,vectors[k]);else gl.uniform3fv(loc,vectors[k]);}
        else if(typeof values[k]==='number')gl.uniform1f(loc,values[k]);
      }
    }
    function instanced(mesh){gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,mesh.count);}
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    const sunlight=[...sun,state.cloudBody,Math.floor(weatherTime*(window.Quality?.light?.4:2))].join('/');
    if(state.cloudBody>0 && (sunlight!==lastSun||(!shadeAsked&&window.MeadowActor))){
      lastSun=sunlight;target(shade,256,256);use(light,empty);gl.drawArrays(gl.TRIANGLES,0,3);
      if(window.MeadowActor){shadeAsked=true;readBack(256,256,shadePixels,()=>shadeRevision++);}
    }
    if(!state.crt&&probe&&window.MeadowActor){
      const pose=window.MeadowScore.pose;
      const key=[settings.skyColor,settings.grassColor,settings.sunColor,settings.cloudColor,settings.lightPower,...sun,
        Math.round(state.cloudBody*8),Math.floor(weatherTime/6),settings.cloudOffset,values.cloudDepth,Math.round((pose?.x||0)/8),Math.round((pose?.z||0)/8)].join('/');
      if(key!==probeKey){
        target(probe,128,64);use(sky,empty);gl.uniform1f(sky.u.panorama,1);
        if(pose)gl.uniform3f(sky.u.eye,pose.x,draw.groundAt(pose.x,pose.z)+pose.y+1,pose.z);
        gl.drawArrays(gl.TRIANGLES,0,3);readBack(128,64,probePixels,()=>probeRevision++);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);probeKey=key;
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
    // 手機：底層只剩不動的夜色漸層時，沿用上一格，不再每格重畫。
    const calm=window.Quality?.light&&!state.crt&&!state.prewarm&&state.archive>=1?[w,h,Home.config().mist,state.nightWave||0].join('/'):'';
    const same=calm&&calm===still&&!window.Quality.again;
    if(!state.crt){still=calm;if(window.Quality?.light)Object.assign(Quality,{fresh:!same,again:false});}else still='';
    if(state.prewarm||!(state.archive>=1)){
    const skyScale=Math.min(1,1440/w);
    const tw=Math.max(1,Math.round(w*skyScale)),th=Math.max(1,Math.round(h*skyScale));
    if(sw!==tw || sh!==th){
      sw=tw;sh=th;gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,atmosphere);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,sw,sh,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,highlights);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,Math.max(1,sw>>2),Math.max(1,sh>>2),0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.generateMipmap(gl.TEXTURE_2D);lastSky='';
    }
    const skyKey=[...eye,...vectors.lens,values.pitch,values.heading,values.roll,state.flightFraction,values.inTour,state.entryClouds,state.rainIn,settings.terminalColor,settings.haze,settings.skyColor,settings.cloudColor,settings.sunColor,values.cloudDepth,sunlight,settings.lightPower,state.cloudIn,state.cloudBody].join('/');
    const skyFrame=skyKey+'/'+Math.floor(weatherTime*8);
    if(skyFrame!==lastSky || Math.abs(state.drift-lastDrift)>1.2){
      target(atmosphere,sw,sh);use(sky,empty);gl.drawArrays(gl.TRIANGLES,0,3);
      target(highlights,Math.max(1,sw>>2),Math.max(1,sh>>2));use(brightPass,empty);gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,highlights);gl.generateMipmap(gl.TEXTURE_2D);
      lastSky=skyFrame;lastDrift=state.drift;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
    gl.useProgram(backdrop.id);gl.bindVertexArray(empty);
    gl.uniform1f(backdrop.u.bloom,state.cloudBody*(.03+.50*(1.-state.cloudBody)));
    const delta=state.drift-lastDrift,side=delta*Math.cos(values.heading),forward=delta*Math.sin(values.heading);
    gl.uniform3f(backdrop.u.shiftClip,side*vectors.lens[0],-forward*Math.sin(values.pitch)*f,forward*Math.cos(values.pitch));
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.LEQUAL);gl.enable(gl.DEPTH_TEST);
    if(network&&state.networkBuild>0&&state.flightFraction<.82){
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      use(network.link,network.links.vao);
      gl.uniform2fv(network.link.u.spacing,network.spacing);
      instanced(network.links);
      use(network.glyph,network.nodes.vao);instanced(network.nodes);
      gl.depthMask(true);gl.disable(gl.BLEND);
    }
    if(dt>0 && state.lawnIn>0){
      while(dt>.0001){const step=Math.min(1/40,dt);wind.advance(step,settings.wind);dt-=step;}
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,windTexture);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,wind.w,wind.h,gl.RED,gl.UNSIGNED_BYTE,wind.data);
    }
    if(state.rainIn>0){
      use(terrain,groundMesh.vao);
      if(state.lawnIn<1){
        gl.colorMask(false,false,false,false);gl.uniform1i(terrain.u.depthOnly,1);
        gl.drawElements(gl.TRIANGLES,groundMesh.count,gl.UNSIGNED_INT,0);gl.colorMask(true,true,true,true);
      }
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(!camera||state.flightFraction>=.7);
      gl.uniform1i(terrain.u.depthOnly,0);gl.drawElements(gl.TRIANGLES,groundMesh.count,gl.UNSIGNED_INT,0);
      gl.depthMask(true);gl.disable(gl.BLEND);

      if(state.lawnIn>0){
        use(pile,pileMesh.vao);gl.enable(gl.BLEND);
        gl.drawElementsInstanced(gl.TRIANGLES,pileMesh.count,gl.UNSIGNED_INT,0,10);
        gl.disable(gl.BLEND);
        use(grass,leaves.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,5,Math.floor(leaves.count*settings.grassDensity/1.75));
      }
    }
    if(state.lawnIn===1){use(birds,flock.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,flock.count,9);}
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    if(background&&!state.crt&&!state.legacy&&state.lawnIn>0&&(state.prewarm||state.archive<1&&contacts[2]>0)){
      gl.disable(gl.DEPTH_TEST);
      use(contactPass,groundMesh.vao);
      gl.uniform4fv(contactPass.u['contacts[0]'],contacts);
      gl.drawElements(gl.TRIANGLES,groundMesh.count,gl.UNSIGNED_INT,0);
      gl.enable(gl.DEPTH_TEST);
    }
    if((!background||state.legacy)&&state.lawnIn>0){
      use(signs,groundSigns.vao);gl.uniform1i(signs.u.vapor,1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.round(baseSigns*settings.signDensity));
    }
    if((!background||state.legacy)&&state.cloudIn>0){
      use(glyph,cloudGlyphs.vao);gl.uniform1i(glyph.u.vapor,1);instanced(cloudGlyphs);
      if(state.cloudBody<1){gl.bindVertexArray(stormGlyphs.vao);instanced(stormGlyphs);}
    }
    if(!state.shortWave && settings.rainDensity>0 && state.rainIn>0 && (state.lawnIn<1 || (camera && tourTime<route.keys[3].t))){
      use(glyph,rainfall.vao);gl.uniform1i(glyph.u.vapor,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,Math.round(baseRainCount*settings.rainDensity));
    }
    if(state.cloudBody>0 && state.cloudBody<1){
      gl.disable(gl.DEPTH_TEST);gl.blendFunc(gl.ONE,gl.ONE);
      use(flare,empty);gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.depthMask(true);gl.disable(gl.BLEND);
    }
    if(state.crt){
      const dest=state.crt.context;
      dest.drawImage(canvas,0,canvas.height-h,w,h,0,0,dest.canvas.width,dest.canvas.height);
      return;
    }
    if(state.archive>0&&!same){
      gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(archivePass.id);gl.bindVertexArray(empty);
      gl.uniform1f(archivePass.u.aspect,w/h);gl.uniform1f(archivePass.u.archive,state.archive);
      gl.uniform1f(archivePass.u.mist,Home.config().mist);
      gl.uniform2fv(archivePass.u.source,Home.source);
      gl.uniform1f(archivePass.u.opening,Number(state.opening));
      gl.uniform1f(archivePass.u.nightWave,state.nightWave||0);
      gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
    }
    draw.view={eye,contacts,archive:state.archive,heading:values.heading,pitch:values.pitch,roll:values.roll,fov:Math.atan(1/f)*360/Math.PI,heights,groundAt:draw.groundAt,
      light:{sun,cool:settings.caseSky,scatter:settings.caseScatter,glare:settings.starGlare,stretch:settings.starStretch,skyColor:settings.skyColor,grassColor:settings.grassColor,sunColor:settings.sunColor,power:settings.lightPower,
        drift:state.drift,cloudDepth:values.cloudDepth,cloudBase:W.base*W.cloudScale*(1-.41*Math.pow(1-state.cloudIn,1.6)),shadow:.83*state.cloudBody*settings.shadowLevel,
        pixels:shadePixels,revision:shadeRevision,probe:probePixels,probeRevision}};
    if(state.archive<1)window.SceneLens?.apply(gl);
  }
  draw.firstLanding=firstLanding;
  // Metres in landscape space, from the same grid currently uploaded to the GPU.
  draw.groundAt=(x,z)=>W.sampleGround(heights,
    Math.max(W.originX,Math.min(W.originX+(W.nx-1)*W.step-.000001,x)),
    Math.max(W.originZ,Math.min(W.originZ+(W.nz-1)*W.step-.000001,z)));
  if(!background){programs.forEach(bind);return draw;}
  return (async()=>{
    const parallel=gl.getExtension('KHR_parallel_shader_compile');
    for(const p of programs){
      if(parallel){
        while(!gl.isContextLost()&&!gl.getProgramParameter(p.id,parallel.COMPLETION_STATUS_KHR))
          await new Promise(requestAnimationFrame);
      }else await new Promise(requestAnimationFrame);
      bind(p);
    }
    return draw;
  })();
}
window.createLandscape=createLandscape;
})();
