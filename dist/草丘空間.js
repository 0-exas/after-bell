// Metres in a right/up/forward coordinate system. The same density volume supplies
// the visible clouds, their glyphs, the rain emitters and direct sunlight.
(() => {
'use strict';
const width=160, height=40, period=320, base=22, thickness=38, cloudScale=3;
const cloudSpeed=wind=>1.8*wind;
const clamp=v=>Math.max(0,Math.min(1,v));
function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
function makeClouds(){
  const rand=random(95137);
  const lattice=Float32Array.from({length:32768},rand);
  function noise(x,y,z){
    let i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
    let a=x-i,b=y-j,c=z-k;
    a*=a*(3-2*a); b*=b*(3-2*b); c*=c*(3-2*c);
    const row=(j,k)=>{const off=((k&31)*32+(j&31))*32;
      return lattice[off+(i&31)]*(1-a)+lattice[off+((i+1)&31)]*a;};
    return (row(j,k)*(1-b)+row(j+1,k)*b)*(1-c)+(row(j,k+1)*(1-b)+row(j+1,k+1)*b)*c;
  }
  const count=width*height*width;
  // Sculpt in cloud-local coordinates, then place the whole volume in metres.
  // Red holds fair-weather vapour, green the rain deck, blue the high entry wisps.
  const fair=new Float32Array(count), storm=new Float32Array(count);
  function stamp(field,x,y,z,rx,ry,rz,shear=0,strength=1){
    const left=Math.max(0,Math.floor((x-rx+160)/2)),right=Math.min(width-1,Math.ceil((x+rx+160)/2));
    const extent=rz+Math.abs(shear)*rx;
    const near=Math.max(0,Math.floor((z-extent+64)/2)),far=Math.min(width-1,Math.ceil((z+extent+64)/2));
    for(let iz=near;iz<=far;iz++)for(let ix=left;ix<=right;ix++){
      const dx=(ix+.5)*2-160-x,dz=(iz+.5)*2-64-z-shear*dx;
      const horizontal=1-(dx/rx)**2-(dz/rz)**2;
      if(horizontal<=0)continue;
      for(let iy=Math.max(0,Math.floor((y-ry-base)*height/thickness));iy<height;iy++){
        const dy=(base+(iy+.5)*thickness/height-y)/ry;
        if(dy>1)break;
        const at=(iz*height+iy)*width+ix;
        field[at]=Math.max(field[at],(horizontal-dy*dy)*strength);
      }
    }
  }
  function cumulus(x,z,r,tower){
    const seed=32*rand();
    for(let iz=0;iz<width;iz++)for(let ix=0;ix<width;ix++){
      const u=((ix+.5)*2-160-x)/r, v=((iz+.5)*2-64-z)/r;
      if(Math.abs(u)>1.85 || Math.abs(v)>1.25)continue;
      const bend=(noise(u*1.6+seed,3,v)-.5)*.65;
      const footprint=1-(u/1.58)**2-((v-u*.22+bend)/.78)**2;
      const lift=noise(u*2.2+seed,5,v*2.8);
      const wisps=noise(u*3.8+seed,7,v*6.2);
      const cap=footprint*(.42+.92*lift)+.43*(wisps-.5);
      if(cap<=0)continue;
      const floor=2.1+1.8*lift+.68*u, depth=cap*(3.8+tower*1.45);
      for(let iy=0;iy<height;iy++){
        const dy=(iy+.5)*thickness/height-floor;
        if(dy>depth)break;
        if(dy<0)continue;
        const at=(iz*height+iy)*width+ix;
        const mass=clamp(dy/1.9)*clamp((depth-dy)/(2.2+tower*.16))*clamp(cap*2.6);
        fair[at]=Math.max(fair[at],mass);
      }
    }
  }
  // Sunlit towers to the right, fragments near the skyline, banks at the upper corners.
  for(const args of [[43,131,18,8],[5,116,9,3],[27,116,7,4],[-59,48,23,10],
    [51,50,19,12],[-37,165,5,2],[-92,196,14,4],[96,155,10,4],[-109,77,16,7],
    [125,105,17,9],[-41,236,8,3],[8,230,11,2],[40,244,9,3],[81,226,16,4],[119,231,13,4]])cumulus(...args);
  // Narrow, wind-combed filaments overlap at different heights along a slanted veil.
  for(let i=0;i<19;i++){
    const x=-13+(rand()-.5)*29,z=100+x*.67+(rand()-.5)*17;
    stamp(fair,x,base+31+(rand()-.5)*4,z,19+rand()*19,1.2+rand()*.85,1.9+rand()*3.2,.87,.17+.22*rand());
  }
  for(let i=0;i<8;i++)stamp(fair,-54+rand()*13,base+13+rand(),144+rand()*6,10+rand()*7,1.3,3,.29,.48);
  // A continuous broken underside supplies actual rain sources above the foreground.
  for(let row=0;row<6;row++)for(let col=0;col<9;col++){
    const x=-144+col*35+(rand()-.5)*13,z=-37+row*48+(rand()-.5)*18;
    if((col+2*row)%7===3)continue;
    stamp(storm,x,base+7+rand()*4,z,18+rand()*18,6+rand()*4,18+rand()*12,-.28,.83+.18*rand());
  }
  const highCloud=new Float32Array(count),wispRand=random(1701);
  for(const [cx,cy,cz,span,shear] of [[-8,52,27,25,.55],[22,48,-10,27,-.31],[47,55,40,16,.38]]){
    for(let i=0;i<12;i++){
      const offset=(wispRand()-.5)*span;
      stamp(highCloud,cx+offset,cy+1.8*Math.sin(offset*.12)+(wispRand()-.5)*2.2,
        cz+shear*offset+(wispRand()-.5)*12,span*(.55+wispRand()*.55),
        1.4+wispRand()*2.3,2.2+wispRand()*5.1,shear,.21+wispRand()*.42);
    }
  }
  const density=new Uint8Array(count*3),rainBase=new Uint8Array(width*width);
  for(let iz=0;iz<width;iz++)for(let ix=0;ix<width;ix++){
    // Fill breaks between storm banks with a thin rain-bearing layer.
    const shelf=5+2*Math.sin(ix*.064)+1.6*Math.cos(iz*.085+ix*.027);
    let underside=-1;
    for(let iy=0;iy<height;iy++){
      const at=(iz*height+iy)*width+ix;
      const veil=.32*Math.max(0,1-Math.abs(iy-shelf)/2.2);
      if(!fair[at] && !storm[at] && veil===0 && !highCloud[at])continue;
      const x=(ix+.5)*2-160,y=base+(iy+.5)*thickness/height,z=(iz+.5)*2-64;
      const n=.61*noise(x*.11,y*.12,z*.11)+.28*noise(x*.24+7,y*.24,z*.24)+.11*noise(x*.53,y*.53+4,z*.53);
      const taper=clamp((y-base)*.57);
      const d=clamp(fair[at]*(.66+n*.81)+(n-.52)*.37)*taper;
      const rain=clamp(storm[at]+(n-.5)*.41)*taper;
      density[at*3]=fair[at]?Math.round(d*255):0;
      if(highCloud[at]){
        const strand=noise(x*.055,y*.31,(z-x*.35)*.39+n*2.7);
        density[at*3+2]=Math.round(255*highCloud[at]*clamp((n-.22)*1.8)*(.18+.82*strand));
      }
      const mass=Math.max(storm[at]?rain:0,veil);
      density[at*3+1]=Math.round(mass*255);
      if(underside<0 && mass>.15)underside=iy;
    }
    rainBase[iz*width+ix]=Math.round((underside+.5)*255/height);
  }
  return {density,rainBase};
}
const step=2, nx=353,nz=257, originX=-352,originZ=-32;
function groundHeights(s){
  const data=new Float32Array(nx*nz);
  for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
    const x=originX+ix*step,z=originZ+iz*step;
    const dx=(x-s.hillX)/s.hillWidth;
    const spine=52-.15*(x-s.hillX)+3.3*Math.sin(x*.025);
    const dz=(z-spine)/35;
    const shoulder=Math.exp(-dx*dx-dz*dz);
    const fold=.64*Math.sin(x*.049+z*.033)+.34*Math.sin(.083*z-.023*x);
    const distant=Math.exp(-(((z-203-.22*x)/49)**2));
    const far=Math.exp(-(((z-338+.17*x)/57)**2));
    data[iz*nx+ix]=-1.7+s.hillHeight*shoulder+s.relief*fold
      +distant*(10+3.6*Math.sin(x*.037)+2.9*Math.cos(x*.074-z*.022)+1.15*Math.sin(x*.19))
      +far*(18+6*Math.sin(x*.023+z*.012)+2.6*Math.cos(x*.087));
  }
  return data;
}
function sampleGround(data,x,z){
  const u=(x-originX)/step,v=(z-originZ)/step,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
  const at=j*nx+i, h=data[at],right=data[at+1],next=data[at+nx];
  return a+b<=1?h+(right-h)*a+(next-h)*b:
    data[at+nx+1]+(next-data[at+nx+1])*(1-a)+(right-data[at+nx+1])*(1-b);
}
// Floors share a datum. Each half-bay samples the actual terrain mesh so a
// horizontal member also clears the surface between its two supports.
function scaffold(heights){
  const bay=8,floor=3,base=-36,half=bay/2;
  const columns=(nx-1)*step/bay,rows=(nz-1)*step/bay;
  const floors=new Int16Array(columns*rows);
  let count=0,edges=0;
  for(let z=0;z<rows;z++)for(let x=0;x<columns;x++){
    const i=z*columns+x;
    let roof=Infinity;
    for(let dz=0;dz<=bay;dz+=step)for(let dx=0;dx<=bay;dx+=step){
      roof=Math.min(roof,heights[(z*bay+dz)/step*nx+(x*bay+dx)/step]);
    }
    floors[i]=Math.max(0,1+Math.floor((roof-.65-base)/floor));
    count+=floors[i];
    edges+=Math.max(0,floors[i]-1);
    if(x)edges+=Math.min(floors[i],floors[i-1]);
    if(z)edges+=Math.min(floors[i],floors[i-columns]);
  }
  const nodes=new Float32Array(count*4),links=new Float32Array(edges*4);
  let n=0,e=0;
  const tallest=Math.max(...floors);
  for(let level=0;level<tallest;level++){
    for(let i=0;i<floors.length;i++){
      if(level>=floors[i])continue;
      const x=i%columns,z=Math.floor(i/columns);
      const px=originX+x*bay+half,pz=originZ+z*bay+half,y=base+level*floor;
      const seed=((Math.imul(i+1,2654435761)^Math.imul(level+1,2246822519))>>>0)/4294967296;
      nodes.set([px,pz,y,seed],n);n+=4;
      function link(axis){links.set([px,pz,y,axis+seed*.99],e);e+=4;}
      if(x+1<columns&&level<floors[i+1])link(0);
      if(level+1<floors[i])link(1);
      if(z+1<rows&&level<floors[i+columns])link(2);
    }
  }
  return {nodes,links,bay,floor};
}
const rainSubdivisions=4, rainLayers=rainSubdivisions**2;
function rainField(rand,layer=0){
  const columns=192,rows=140,stride=4;
  const drops=new Float32Array(rows*columns*stride);
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
    // Fill a finer lattice in staggered passes. Neighbouring patches share
    // the same rows but can fill their remaining slots in a different order.
    const patch=Math.sin(col*.12)+Math.cos(row*.16)+.55*Math.sin(col*.07-row*.09);
    const slot=layer===0?0:1+(layer-1+(patch>0?5:0))%(rainLayers-1);
    const sx=(slot%2)*2+((slot>>2)&1);
    const sz=((slot^(slot>>1))&1)*2+(((slot>>2)^(slot>>3))&1);
    const x=originX+(col+(sx+.5)/rainSubdivisions)*(nx-1)*step/columns;
    const z=originZ+(row+(sz+.5)/rainSubdivisions)*(nz-1)*step/rows;
    const seed=(rand()+rand())%1,landed=.735*seed+.16+.09*((rand()+rand())%1);
    drops.set([x,landed,z,seed],(row*columns+col)*stride);
  }
  return drops;
}
function openingTimes(settings){
  const rise=2.65/settings.entry,rain=4.5/settings.load, growth=settings.growth;
  const firstRain=.30+.89*rise;
  const grassEnd=rain+1.65/growth;
  const cloudFade=1.55/settings.entry;
  return {rise,rain,firstRain,grassEnd,cloudFade,total:firstRain+Math.max(grassEnd,rain+cloudFade)};
}
window.MeadowWorld={scaffold,makeClouds,groundHeights,sampleGround,openingTimes,rainField,rainLayers,cloudScale,cloudSpeed,random,width,height,period,base,thickness,openingDeckDepth:10,step,nx,nz,originX,originZ};
// 舊展場也共用地形，但只有首頁需要配合 Presario 的世界座標。
const hero=!!document.getElementById('hill-actor');
const groups = [
  ['鏡頭與遠近', [
    ['cameraHeight','離地高度',hero?1.25:3.4,.8,15,.1,' m'], ['cameraX','左右位置',hero?9.5:0,-24,24,.25,' m'],
    ['cameraZ','前後位置',hero?-12:0,-12,14,.25,' m'], ['tilt','仰角',hero?7.75:8.5,-7,19,.25,'°'],
    ['pan','左右轉向',0,-24,24,.5,'°'], ['fov','視野角度',hero?51:48,36,69,.5,'°'], ['haze','大氣透視',.85,.1,2,.05,'×'],
    ['lookStrength','收鏡後游標視差',1,0,1.5,.05,'×']]],
  ['山坡形狀', [
    ['hillHeight','主丘高度',11.3,5,19,.1,' m'], ['hillWidth','主丘寬度',59,30,87,.5,' m'],
    ['hillX','山頂左右位置',-19,-42,15,.5,' m'], ['relief','坡面起伏',.8,0,2.5,.05,'×']]],
  ['絨毛草地', [
    ['grassDensity','草毛密度',1,.25,1.75,.05,'×'], ['grassLength','草長',12,4,28,1,' cm'],
    ['signDensity','近景字符密度',1,0,3,.05,'×'], ['signOpacity','字符不透明度',85,0,100,1,'%'],
    ['waveAmplitude','風浪幅度',1,0,2,.05,'×']]],
  ['風與日光', [
    ['wind','風速',1,0,3,.05,'×'], ['shadowLevel','雲影濃度',.78,0,1,.01,''],
    ['cloudOffset','雲層左右',29,-480,480,1,' m'], ['cloudDepth','雲層前後',-52,-480,480,1,' m'],
    ['lightPower','日照強度',1,.2,1.8,.05,'×'], ['lightAngle','太陽方位',38,-180,180,1,'°'],
    ['sunHeight','太陽仰角',48,20,78,.5,'°'], ['sunColor','日光色溫','#fffbed']]],
  ['機殼與鏡頭', [
    ['caseSky','暗部青藍補光',.72,0,1,.01,''], ['caseScatter','薄塑膠散射',1,0,2,.05,'×'],
    ['starGlare','六向星芒',1,0,2,.05,'×'],
    ['starStretch','星芒橫向延伸',1.35,1,3,.05,'×']]],
  ['天空與草色', [
    ['terminalColor','雨幕底色','#071676'], ['skyColor','晴空','#2466b3'], ['grassColor','草葉','#6ca62d'], ['cloudColor','雲體','#ffffff'],
    ['codeColor','字元與雨','#e1f7f5'], ['asciiLevel','雲緣字元濃度',.85,0,1,.01,'']]],
  ['生成節奏', [
    ['entry','字元雲進場速度',1,.35,3,.05,'×'], ['load','降雨速度',1,.35,3,.05,'×'], ['rainDensity','字符雨密度',1,0,rainLayers,.05,'×'],
    ['growth','草浪生長速度',1,.35,3,.05,'×']]]
];
const defaults = Object.fromEntries(groups.flatMap(([,rows]) => rows.map(([id,,value]) => [id,value])));
defaults.waveDirection='toward';
// A patch of grass has inertia. Each cell follows the incoming gust with
// a damped spring; interpolation couples neighbouring tufts into a wave.
function windField() {
  const w=64,h=20,n=w*h;
  const lean=new Float32Array(n), velocity=new Float32Array(n), data=new Uint8Array(n);
  data.fill(128);
  let phase=0;
  function advance(dt,speed) {
    phase+=dt*speed;
    for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++) {
      const u=x/w,v=y/h;
      const pulse=.49*Math.sin(2*Math.PI*(2*u+v)-phase*1.7+.8*Math.sin(v*2*Math.PI+phase*.32))
        +.25*Math.sin(2*Math.PI*(3*u-2*v)-phase*2.5)+.13*Math.sin(2*Math.PI*(u+4*v)-phase*.96);
      const target=(.16+pulse)*Math.min(1.25,speed);
      velocity[i]+=((target-lean[i])*20-velocity[i]*6)*dt;
      lean[i]+=velocity[i]*dt;
      data[i]=Math.max(0,Math.min(255,Math.round(127.5+lean[i]*115)));
    }
  }
  return {w,h,data,advance};
}

window.MeadowWind=windField;
window.createMeadowLetterAtlas=function(){
  const atlas=document.createElement('canvas');
  atlas.width=512;atlas.height=32;
  const ctx=atlas.getContext('2d');
  ctx.font='bold 27px Consolas, monospace';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
  Array.from('01{}<>/|:+*#=;.%').forEach((symbol,i)=>ctx.fillText(symbol,i*32+16,16));
  return atlas;
};
window.MeadowControls={groups,defaults};
})();
