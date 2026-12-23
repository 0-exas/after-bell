(() => {
'use strict';
const head=`#version 300 es
precision highp float;
precision highp sampler3D;
`;
const world=window.MeadowWorld;
const common=head+`
uniform sampler2D rainBaseMap,land, grain, windMap, letters, sunlightMap;
uniform sampler3D volume, eddies;
uniform vec3 eye, sun, skyColor, grassColor, cloudColor, sunColor, codeColor, terminalColor;
uniform vec2 lens, gridOrigin;
uniform vec3 shutter;uniform float rainShutter;
uniform float roll,inTour,pitch, heading, drift, cloudDepth, cloudIn, cloudBody, rainIn, lawnIn, grassFeather, codeTime, age, shadowLevel, lightPower, asciiLevel, haze;
uniform float grassDensity, grassLength, waveAmplitude, rainLead, rainTravel;
uniform float flightFraction,entryClouds;
uniform float firstImpact, awayWave, weatherTime;
const float SCALE=${world.cloudScale}.0, BASE=SCALE*${world.base}.0, THICK=SCALE*${world.thickness}.0, PERIOD=SCALE*${world.period}.0;
const vec2 tileOrigin=vec2(160.,64.)*SCALE;
vec4 project(vec3 p){
  vec3 d=p-eye;
  d.xz=mat2(cos(heading),sin(heading),-sin(heading),cos(heading))*d.xz;
  float c=cos(pitch),s=sin(pitch);
  float y=d.y*c-d.z*s,z=d.z*c+d.y*s;
  vec2 cameraXY=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*vec2(d.x,y);
  return vec4(cameraXY*lens,z*1.000078-.16001,z);
}
float ground(vec2 xz){
  vec2 q=clamp((xz-gridOrigin)*.5,vec2(0.),vec2(textureSize(land,0)-1)-.0001);
  ivec2 i=ivec2(floor(q));
  vec2 f=fract(q);
  float a=texelFetch(land,i,0).r,b=texelFetch(land,i+ivec2(1,0),0).r;
  float c=texelFetch(land,i+ivec2(0,1),0).r,d=texelFetch(land,i+ivec2(1),0).r;
  return f.x+f.y<=1.?a+(b-a)*f.x+(c-a)*f.y:d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y);
}
float lift(){return -BASE*.41*pow(1.-cloudIn,1.6);}
float vaporAt(vec3 p){
  vec3 q=vec3((p.x+tileOrigin.x)/PERIOD,(p.y-BASE)/THICK,(p.z+tileOrigin.y)/PERIOD);
  if(q.y<=0. || q.y>=1.)return 0.;
  // Shift the crown independently of its base. Broad, slow eddies stretch
  // the silhouette while smaller cellular cavities eat into exposed edges.
  vec3 flow=vec3(weatherTime*.004,-weatherTime*.0013,weatherTime*.0008);
  vec3 coord=q*vec3(3.,.55,3.);
  vec3 curl=textureLod(eddies,coord-flow,0.).gba-.5;
  float shear=smoothstep(.06,.72,q.y);
  vec3 warp=vec3(.015*curl.x+.016*shear*sin(weatherTime*.083+6.283*q.z),
                 .087*curl.y,.013*curl.z);
  vec2 banks=textureLod(volume,q+warp,0.).rg;
  // Keep the lower rain deck tied to the cloud columns used by the emitters.
  float anchored=textureLod(volume,q,0.).g;
  float storm=mix(anchored,banks.g,.72*smoothstep(.12,.45,q.y));
  storm=max(0.,storm-cloudBody*(.65+.40*curl.z))*(1.-cloudBody);
  if(max(banks.r,storm)<.008)return 0.;
  float cells=textureLod(eddies,coord*2.+curl*.035+flow,0.).r;
  float detail=textureLod(eddies,coord*5.-flow*1.8,0.).r;
  float erosion=.33*cells+.14*detail;
  if(q.y>.64){
    float strand=q.z-q.x+curl.z*.009;
    float comb=textureLod(eddies,vec3(q.x,strand*10.,q.y*.64)-flow,0.).g;
    return max(0.,banks.r*(.15+1.22*smoothstep(.19,.82,comb))-.018);
  }
  float fray=smoothstep(.03,.25,q.y)*(.11*cells+.15*detail);
  return max(max(0.,banks.r-erosion)*1.27,max(0.,storm-fray));
}
float cloudDensity(vec3 p){
  return vaporAt(p-vec3(drift,lift(),cloudDepth));
}
float cloudShadow(vec3 p){
  vec2 baseXZ=p.xz+sun.xz*((BASE+lift()-p.y)/sun.y);
  return cloudBody*textureLod(sunlightMap,(baseXZ+tileOrigin-vec2(drift,cloudDepth))/PERIOD,0.).r;
}
float noise(vec2 p){return texture(grain,p/256.).r;}
// The same spring displacement bends nearby blades and turns the nap of the distant turf.
float grassLean(vec2 p){
  return clamp((textureLod(windMap,(p+80.)/128.,0.).r*2.-1.)*waveAmplitude,-1.55,1.55);
}
float napLight(float lean,vec3 normal,vec3 pos){
  vec3 tilted=normalize(normal+vec3(lean*.7,0.,lean*.24));
  float rake=dot(tilted-normal,sun)*.78;
  float sheen=pow(1.-abs(dot(tilted,normalize(eye-pos))),3.);
  return .95+rake+.17*sheen;
}
uniform vec2 waveOrigin,waveForward;
uniform float waveSpread;
float lawn(vec2 p){
  if(inTour>.5){
    vec2 relative=p-waveOrigin;
    float side=dot(relative,vec2(-waveForward.y,waveForward.x));
    float ahead=dot(relative,waveForward);
    float swell=3.4*sin(side*.12+.65*sin(side*.07))+
      1.7*sin(side*.27+.5)+.55*sin(side*.57);
    float front=mix(-55.,14.,smoothstep(.09,.52,flightFraction))+waveSpread;
    return smoothstep(-2.8,3.8,front+swell-ahead)*smoothstep(.06,.34,flightFraction);
  }
  if(lawnIn>=1.)return 1.;
  // A single ordered crossing per row. The crest curves across x, while
  // logarithmic depth gives the foreshortened distant ridges time on screen.
  float depth=clamp(log(1.+max(0.,p.y+20.)/30.)/log(1.+500./30.),0.,1.);
  float crest=.045*sin(p.x*.040)+.017*sin(p.x*.097+.8);
  depth=clamp(depth+crest*sin(depth*3.14159),0.,1.);
  float arrival=mix(firstImpact,1.-grassFeather,mix(1.-depth,depth,awayWave));
  return smoothstep(arrival,arrival+grassFeather,lawnIn);
}
float breaker(float coverage){
  float lip=4.*coverage*(1.-coverage);
  return lip*lip*lip;
}
float crestHeight(float cover){return .58*breaker(cover);}
const float groundInkHeight=.047;
vec3 foam(vec2 p,float cover){
  float lip=breaker(cover);
  if(lip<.001)return vec3(0.);
  float flecks=smoothstep(.26,.74,noise(p*1.8+noise(p*.36)*2.));
  return vec3(.58,.93,.42)*lip*.38+vec3(.83,1.,.69)*lip*lip*(.28+.97*flecks);
}
vec3 fog(vec3 color,vec3 p){
  vec3 air=mix(vec3(.64,.77,.85),skyColor,.13);
  float dist=length(p-eye);
  return mix(color,air,1.-exp(-max(0.,dist-12.)*haze*.0054));
}
vec3 illuminate(vec3 base,vec3 normal,float shade){
  float direct=max(0.,dot(normal,sun))*(1.-shade*.83*shadowLevel);
  return base*(vec3(.43,.49,.54)+sunColor*(direct*lightPower*.84));
}
`;
const quad=head+`
out vec2 ndc;
void main(){ndc=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(ndc,0.,1.);}
`;
const sky=common+`
in vec2 ndc;out vec4 result;uniform float panorama;
float skyDensity(vec3 p,float deck){
  if(deck<=0.)return cloudDensity(p);
  vec3 local=p-vec3(drift,lift(),cloudDepth);
  vec2 uv=(local.xz+tileOrigin)/PERIOD;
  float height=(local.y-BASE)/THICK;
  if(height<=0. || height>=1.)return 0.;
  float aboveBase=THICK*(height-textureLod(rainBaseMap,uv,0.).r);
  vec2 banks=textureLod(volume,vec3(uv.x,height,uv.y),0.).gb;
  float core=smoothstep(.10,.55,banks.x)*(1.-smoothstep(1.,${world.openingDeckDepth}.0,aboveBase));
  if(banks.y>.002){
    // Shear fine strands through the cloud volume along the wind.
    vec2 flow=vec2(.54*local.x+.84*local.z,-.84*local.x+.54*local.z);
    float curl=textureLod(grain,(flow*vec2(.038,.057)+31.)/256.,0.).r;
    vec2 strand=flow*vec2(.061,.31)+vec2(local.y*.027,2.9*curl-local.y*.083);
    float fibre=textureLod(grain,strand/256.,0.).r;
    float fray=textureLod(grain,(strand*2.17+18.)/256.,0.).r;
    float mass=smoothstep(.20,.77,.63*fibre+.24*fray+1.3*banks.y);
    core+=banks.y*mass*1.65*(.35+.65*smoothstep(.015,.12,flightFraction));
  }
  if(deck>=1.)return core;
  return mix(cloudDensity(p),core,deck);
}
void main(){
  vec2 unrolled=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*(ndc/lens);
  vec3 ray=normalize(vec3(unrolled,1.));
  ray.yz=mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*ray.yz;
  ray.xz=mat2(cos(heading),-sin(heading),sin(heading),cos(heading))*ray.xz;
  if(panorama>.5){
    float lat=ndc.y*1.57079633,lon=ndc.x*3.14159265;
    ray=vec3(cos(lat)*cos(lon),sin(lat),-cos(lat)*sin(lon));
    if(ray.y<0.){
      vec3 bounce=mix(vec3(.72,.81,.82),grassColor*.68,pow(-ray.y,.52));
      result=vec4(bounce,1.);return;
    }
  }
  float elevation=max(0.,ray.y);
  vec3 horizonColor=mix(vec3(.68,.83,.94),skyColor,.2);
  vec3 air=mix(horizonColor,skyColor*vec3(.67,.83,1.24),1.-exp(-elevation*4.6));
  air+=sunColor*pow(max(dot(ray,sun),0.),18.)*.065;
  float clearing=.20*smoothstep(.35,1.,rainIn)+.80*cloudBody;
  vec2 weather=ray.xz*2.7+ray.y*vec2(.4,1.3);
  float veil=textureLod(eddies,vec3(weather*.19,weatherTime*.003),0.).g-.5;
  air+=veil*vec3(.024,.010,-.014);
  float exposure=4.*cloudBody*(1.-cloudBody);
  float sunlight=1.-cloudShadow(eye);
  float facing=max(0.,dot(ray,sun));
  air+=sunColor*lightPower*sunlight*(.15*pow(facing,3.)*exposure+
    pow(facing,115.)*(.20+.26*exposure)+.85*smoothstep(.99995,.999985,facing));
  float openingDeck=entryClouds*(1.-cloudBody);
  float skyReveal=openingDeck*(.25+.75*smoothstep(.015,.12,flightFraction));
  float horizon=exp(-2.8*abs(ray.y));
  float sunSide=.5+.5*dot(ray.xz,sun.xz);
  vec3 entryAir=terminalColor*mix(vec3(1.12,.84,.96),vec3(.82,1.16,1.08),horizon);
  entryAir+=skyColor*(.04+.36*horizon+.16*sunSide*sunSide)+vec3(.052,.012,.041)*elevation;
  air=mix(mix(terminalColor,entryAir,skyReveal),air,clearing);
  float shaft=inTour*(1.-smoothstep(.43,.77,flightFraction));
  air*=mix(vec3(1.),vec3(.20,.29,.51),shaft*smoothstep(-.04,.80,-ray.y));
  if(cloudBody+openingDeck<=0.){result=vec4(air,0.);return;}
  float vertical=abs(ray.y)<.00001?(ray.y<0.?-.00001:.00001):ray.y;
  float a=(BASE+lift()-eye.y)/vertical,b=(BASE+THICK+lift()-eye.y)/vertical;
  float start=max(.1,min(a,b)),end=min(1520.,max(a,b));
  if(openingDeck>=1.)end=min(end,320.);
  int steps=int(mix(mix(84.,48.,smoothstep(.09,.48,elevation)),48.,openingDeck));
  float dt=(end-start)/float(steps);
  float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float invDepth=0.;float tr=1.;vec3 scattered=vec3(0.);
  float formed=cloudBody+openingDeck;
  if(dt>0. && formed>.001){
    for(int j=0;j<84;j++){
      if(j>=steps)break;
      vec3 p=eye+ray*(start+(float(j)+.2+.6*jitter)*dt);
      float density=skyDensity(p,openingDeck);
      density*=1.-openingDeck*smoothstep(70.,320.,length(p-eye));
      if(density>.005){
        float forwardDensity=skyDensity(p+sun*1.6*SCALE,openingDeck);
        float lightDepth=.84*forwardDensity+1.07*skyDensity(p+sun*5.*SCALE,openingDeck)+.60*skyDensity(p+sun*12.*SCALE,openingDeck);
        float sculpt=clamp(.91+.48*(density-forwardDensity),.76,1.12);
        float illumination=clamp((.13*exp(-lightDepth*.28)+.87*exp(-lightDepth*1.18))*sculpt,0.,1.);
        float alpha=(1.-exp(-density*dt*.42/SCALE))*formed;
        vec3 lit=mix(vec3(.46,.55,.67),sunColor*vec3(1.04,1.035,1.03),illumination)*cloudColor;
        float high=smoothstep(BASE+THICK*.40,BASE+THICK*.62,p.y-lift());
        vec3 cloudLight=mix(lit*vec3(.64,.82,1.),lit*vec3(.65,.79,1.)+vec3(.13,.05,.09),high);
        lit=mix(lit,mix(terminalColor,cloudLight,.09+.28*illumination+high*.39),openingDeck);
        lit*=.9+.1*lightPower+.22*exposure*illumination*illumination;
        lit=mix(lit,horizonColor,min(.42,length(p-eye)*haze*.00032)*(1.-openingDeck));
        invDepth+=tr*alpha/max(1.,project(p).w);
        scattered+=tr*alpha*lit;tr*=1.-alpha;
        if(tr<.012)break;
      }
    }
  }
  result=vec4(scattered+tr*air,110.*invDepth/max(.001,1.-tr));
}
`;
const lightPass=common+`
in vec2 ndc;out vec4 result;
void main(){
  vec2 xz=(ndc*.5+.5)*PERIOD-tileOrigin;
  float optical=0.;
  for(int i=0;i<18;i++){
    float v=(float(i)+.5)/18.;
    vec2 q=xz+sun.xz*(v*THICK/sun.y);
    optical+=vaporAt(vec3(q.x,BASE+v*THICK,q.y));
  }
  result=vec4(1.-exp(-optical*THICK*.14/SCALE/(18.*sun.y)),0.,0.,1.);
}
`;
const flareV=common+`
out vec2 glass;out float energy;
void main(){
  vec2 ndc=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  gl_Position=vec4(ndc,0.,1.);
  vec4 lamp=project(eye+sun);
  vec2 screenSun=lamp.xy/max(.05,lamp.w);
  glass=(ndc+.30*screenSun)/lens;
  float clear=1.-cloudShadow(eye);
  for(int i=1;i<=16;i++){
    vec3 p=eye+sun*float(i)*4.;
    clear*=smoothstep(-.3,.5,p.y-ground(clamp(p.xz,gridOrigin,gridOrigin+vec2(702.,510.))));
  }
  energy=4.*cloudBody*(1.-cloudBody)*clear*lightPower*smoothstep(.2,.8,lamp.w)*
    (1.-smoothstep(.95,1.65,length(screenSun)));
}`;
const flareF=head+`
in vec2 glass;in float energy;out vec4 result;
void main(){
  float radius=length(glass);
  float ghost=.68*exp(-abs(radius-.066)*140.)+.32*exp(-radius*radius*160.);
  result=vec4(vec3(.076,.053,.030)*energy*ghost,0.);
}`;
const terrainV=common+`
layout(location=0) in vec2 xz;
out vec3 pos;out float shade;
void main(){
  pos=vec3(xz.x,ground(xz),xz.y);
  pos.y+=crestHeight(lawn(xz));
  // Extend the outer grid row beneath the elevated camera to the distant haze.
  vec2 edge=step(gridOrigin+vec2(704.,512.)-.1,xz)-step(xz,gridOrigin+.1);
  pos.xz+=edge*1100.*inTour*(1.-smoothstep(.45,1.,cloudBody));
  shade=cloudShadow(pos);gl_Position=project(pos);
}
`;
const terrainF=common+`
in vec3 pos;in float shade;out vec4 result;
uniform bool depthOnly;
void main(){
  float coverage=lawn(pos.xz);
  float early=inTour*(1.-smoothstep(.42,.7,flightFraction));
  float distanceToEye=length(pos-eye);
  float local=1.-smoothstep(65.,180.,distanceToEye);
  coverage*=mix(1.,local,early);
  if(depthOnly){
    if(early>.001 && coverage<.98)discard;
    result=vec4(0.);return;
  }
  vec2 p=pos.xz;
  float broad=noise(p*.19)+.5*noise(p*.47+34.)-.75;
  float tufts=noise(p*vec2(2.9,4.2)+broad*2.)-.5;
  float detail=noise(p*vec2(18.,28.)+tufts)-.5;
  float lean=grassLean(p);
  vec2 comb=vec2(p.x*.90+p.y*.43,-p.x*.43+p.y*.90);
  float fibres=noise(comb*vec2(17.,89.)+vec2(0.,tufts*2.+detail+.8*lean))-.5;
  float locks=noise(comb*vec2(3.3,22.)+vec2(0.,1.6*tufts+lean*.71))-.5;
  vec3 n=normalize(cross(dFdy(pos),dFdx(pos)));
  if(n.y<0.)n=-n;
  float tips=clamp(.31+pos.y*.027+broad*.46+.13*n.z,0.,1.);
  vec3 root=mix(vec3(.185,.39,.064),vec3(.53,.734,.147),tips);
  root*=grassColor/vec3(.424,.651,.176);
  float pile=grassDensity/(grassDensity+.45);
  root*=(.91+.11*pile)+.23*broad+.105*tufts+.12*detail+pile*(.46*fibres+.31*locks);
  root*=mix(1.,napLight(lean,n,pos),clamp(grassLength*.058+.12,0.,1.2)*smoothstep(.0,.6,grassDensity));
  float contour=sin(p.y*2.7+p.x*.18+sin(p.x*.11)*.69+broad*.8);
  root*=.94+.035*contour+.075*smoothstep(-.45,.6,broad);
  float remote=smoothstep(112.,175.,pos.z);
  root=mix(root,vec3(.25,.41,.37)*(.92+.13*broad+.12*n.z),remote*.88);
  vec3 grass=fog(illuminate(root,n,shade),pos);

  // Reveal the continuous underlying ridge with the first impacts, so the
  // area between the ridge and the approaching grass has a real surface.
  float ridge=smoothstep(firstImpact,firstImpact+grassFeather,lawnIn);
  vec3 mist=mix(terminalColor,vec3(.50,.61,.66),.24);
  vec3 uncut=fog(mist*(.85+.17*n.y+.12*n.z),pos);
  // Let the existing slope emerge from the rain before the first green wave.
  // Distance along the view makes the far end dissolve back into the same fog.
  float descent=inTour*smoothstep(.22,.36,flightFraction)*(1.-smoothstep(.37,.49,flightFraction));
  float range=length(pos-eye)*mix(.78,1.25,clamp(haze*.5,0.,1.));
  float nearSlope=1.-smoothstep(42.,96.,range);
  float shoulder=descent*nearSlope;
  float face=.83+.25*dot(n,vec3(-.39,.84,.38))+.12*(noise(p*.028)-.5);
  vec3 wetSlope=terminalColor*vec3(.57,.66,.78)*face;
  float surfaceAlpha=max(ridge,.72*shoulder)*mix(1.,.19,inTour*(1.-smoothstep(.57,.82,flightFraction)));
  vec3 exposed=mix(uncut,wetSlope,.70*shoulder);
  result=vec4(mix(exposed,grass,coverage)+foam(p,coverage),max(surfaceAlpha*mix(1.,local,inTour*(1.-smoothstep(.72,.95,flightFraction))),coverage));
}
`;
const grassV=common+`
layout(location=0) in vec4 rootShape;
out vec3 leaf;
void main(){
  const vec2 strip[5]=vec2[5](vec2(-1.,0.),vec2(1.,0.),vec2(-.57,.54),vec2(.57,.54),vec2(0.,1.));
  vec2 ribbon=strip[gl_VertexID],p=rootShape.xy;
  // A fixed, world-anchored patch wraps outside the visible near field.
  vec2 center=eye.xz+vec2(0.,8.);
  vec2 span=gl_InstanceID%5==0?vec2(38.,40.):vec2(16.,21.);
  vec2 relative=mod(p-center+span,2.*span)-span;
  p=center+relative;
  float lod=1.-smoothstep(.75,1.,max(abs(relative.x)/span.x,abs(relative.y)/span.y));
  float h=rootShape.z*grassLength*.051,angle=rootShape.w,t=ribbon.y;
  vec3 base=vec3(p.x,ground(p),p.y);
  float cover=lawn(p);
  base.y+=crestHeight(cover);
  float lean=grassLean(p),grow=cover*lod;
  vec2 side=vec2(cos(angle),sin(angle));
  vec2 bend=side*.23+vec2(.946,.325)*(.34+lean*1.42);
  vec2 offset=h*(side*ribbon.x*.049+bend*t*t);
  vec3 v=base+vec3(offset.x,h*t*inversesqrt(1.+dot(bend,bend)*t*t),offset.y)*grow;
  float tone=.5+.5*sin(angle*7.);
  vec3 c=mix(vec3(.21,.40,.064),vec3(.56,.71,.18),.22+.30*t+.24*tone);
  vec3 normal=normalize(vec3(side.x*.13,1.,side.y*.13));
  leaf=fog(illuminate(c*grassColor/vec3(.424,.651,.176),normal,cloudShadow(base))
    *(.73+.32*t)*napLight(lean,normal,base),v);
  leaf+=foam(p,cover)*t;
  gl_Position=project(v);
}
`;
const pileV=common+`
layout(location=0) in vec2 offset;
out vec3 pos;out vec2 roots;out float layer;out float shade;out float lean;
void main(){
  roots=floor(eye.xz*.5)*2.+offset;
  layer=(float(gl_InstanceID)+.55)*.091;
  lean=grassLean(roots);
  float coverage=lawn(roots),height=grassLength*.01*coverage;
  float bend=.38+lean*1.42;
  vec2 sweep=vec2(.946,.325)*bend*height*layer*layer;
  pos=vec3(roots.x+sweep.x,ground(roots)+crestHeight(coverage)+height*layer*inversesqrt(1.+bend*bend*layer*layer),roots.y+sweep.y);
  shade=cloudShadow(pos);gl_Position=project(pos);
}
`;
const pileF=common+`
uniform sampler2D pileMap;
in vec3 pos;in vec2 roots;in float layer;in float shade;in float lean;out vec4 result;
void main(){
  float distanceXZ=length(roots-eye.xz);
  float fade=(1.-smoothstep(11.,21.,distanceXZ))*lawn(roots);
  if(fade<.01)discard;
  // Shift the upper cross-sections sideways inside each small tuft.
  float whorl=texture(grain,roots*vec2(.041,.057)).r;
  vec2 rootUV=(roots+vec2(whorl-.5,sin(roots.y*4.+whorl*8.))*.025*layer*layer)
    *sqrt(grassDensity)/2.8;
  vec2 fibre=texture(pileMap,rootUV).rg;
  float aa=clamp(fwidth(fibre.r)*.55,.045,.23);
  float cover=smoothstep(layer-aa,layer+aa,fibre.r)*fade;
  if(cover<.055)discard;
  vec3 n=normalize(cross(dFdy(pos),dFdx(pos)));
  if(n.y<0.)n=-n;
  float mottling=noise(roots*.43)+.47*noise(roots*2.4)-.735;
  float lightness=.18+.40*layer+.22*fibre.g+.26*mottling+pos.y*.018;
  vec3 nap=mix(vec3(.16,.32,.046),vec3(.50,.70,.17),clamp(lightness,0.,1.));
  nap*=grassColor/vec3(.424,.651,.176);
  float growth=lawn(roots);
  vec3 rim=foam(roots,growth)*layer;
  result=vec4(fog(illuminate(nap,n,shade)*napLight(lean,n,pos)+rim,pos),cover);
}
`;
const grassSignV=common+`
uniform float signOpacity;
layout(location=0) in vec4 rootShape;
out vec2 footprint;flat out vec3 blurData;out vec2 uv;out float alpha;out vec3 tint;
void main(){footprint=vec2(0.);blurData=vec3(0.);
  vec2 p=eye.xz+mod(rootShape.xy-eye.xz+16.,32.)-16.;
  float t=float(gl_VertexID/2),side=float(gl_VertexID%2)-.5;
  float angle=rootShape.w,grow=lawn(p);
  vec2 axis=vec2(cos(angle*.35),sin(angle*.35));
  float h=grassLength*.012*(.86+rootShape.z);
  vec2 offset=h*side*.85*axis;
  vec3 root=vec3(p.x,ground(p),p.y);
  vec3 tip=root+vec3(offset.x,h*(.44+t*.90),offset.y)*grow;
  gl_Position=project(tip);
  float seed=fract(angle*4.17);
  float clock=codeTime*(1.45+2.1*seed)+seed*29.;
  float symbol=fract(seed*743.17+floor(clock)*(.23+.51*seed));
  float pulse=.65+.35*smoothstep(.0,.34,fract(clock))*(1.-smoothstep(.70,1.,fract(clock)));
  uv=vec2((floor(symbol*16.)+side+.5)/16.,1.-t);
  alpha=grow*(1.-smoothstep(5.,12.,length(eye-root)))*pulse*signOpacity*.01;
  tint=fog(illuminate(grassColor*vec3(.70,1.07,.81),vec3(0.,1.,0.),cloudShadow(root)),root);
}
`;
const colored=head+`in vec3 leaf;out vec4 result;void main(){result=vec4(leaf,1.);}`;
const glyphV=common+`
layout(location=0) in vec4 targetSeed;

uniform bool vapor;
out vec2 footprint;flat out vec3 blurData;out vec2 uv;out float alpha;out vec3 tint;
void main(){
  const vec2 corners[4]=vec2[4](vec2(-.5,-.5),vec2(.5,-.5),vec2(-.5,.5),vec2(.5,.5));
  vec2 corner=corners[gl_VertexID];
  float seed=fract(targetSeed.w);
  blurData=vec3(0.);vec3 previousOffset=vec3(0.);
  vec3 p;vec3 horizontal=vec3(1.,0.,0.),vertical=vec3(0.,1.,0.);
  float size,settle=0.;
  float symbol=fract(seed*743.17);
  if(vapor){
    p=targetSeed.xyz+vec3(drift,lift(),cloudDepth);p.x=eye.x+mod(p.x-eye.x+PERIOD*.5,PERIOD)-PERIOD*.5;
    float clock=codeTime*(1.45+2.1*seed)+seed*29.;
    float cycle=floor(clock);
    symbol=fract(symbol+cycle*(.23+.51*seed));
    float pulse=.65+.35*smoothstep(.0,.34,fract(clock))*(1.-smoothstep(.70,1.,fract(clock)));
    float fringe=entryClouds*(1.-cloudBody)*(1.-smoothstep(28.,85.,length(p-eye)));
    if(targetSeed.w>=1.)alpha=fringe*pulse;
    else{
      float d=cloudDensity(p);
      float front=cloudDensity(p+normalize(eye-p)*3.*SCALE);
      float edge=smoothstep(.022,.16,d)*(1.-smoothstep(.31,.74,d));
      alpha=edge*(1.-.72*front)*mix(1.,asciiLevel*.68,cloudBody)*pulse*smoothstep(.0,.13,cloudIn);
      alpha=mix(alpha,min(1.,alpha*1.55),fringe);
    }
    if(inTour>.5)horizontal=vec3(cos(heading),0.,-sin(heading));
    size=min((.56+.79*seed)*SCALE,max(.01,project(p).w)*mix(.022,.034,inTour));
  }else{
    vec2 xz=targetSeed.xz;
    vec3 target=vec3(xz.x,ground(xz)+groundInkHeight,xz.y);
    float born=seed*.735,landed=targetSeed.y;
    float fall=clamp((rainIn-born)/(landed-born),0.,1.);
    vec2 source=xz-vec2(.48,.16);
    vec2 local=source-vec2(rainLead+born*rainTravel,0.);
    float underside=textureLod(rainBaseMap,(local+tileOrigin)/PERIOD,0.).r;
    vec3 start=vec3(source.x,BASE+THICK*underside+lift(),source.y);
    p=mix(start,target,fall*(.26+.74*fall));
    // All drops lean with the same breeze. A slim trailing stroke catches
    // the eye at a distance; the terminal character is visible up close.
    horizontal=vec3(cos(heading),0.,-sin(heading))*.54;
    vertical=vec3(-.024,1.42,-.008);
    previousOffset=shutter+(start-target)*(.26+1.48*fall)*rainShutter/max(.001,landed-born);
    settle=smoothstep(.97,1.,fall);
    vec3 facing=vec3(cos(heading),0.,-sin(heading));
    horizontal=mix(horizontal,facing,settle);
    vertical=mix(vertical,vec3(0.,1.,0.),settle);
    alpha=smoothstep(born,born+.012,rainIn)*(.55+.37*seed);
    blurData.z=-settle;
    size=(.27+.25*seed)*mix(1.,2.8,inTour);
    p.y+=.5*size*settle;
    if(settle>0.){
      float clock=codeTime*(1.45+2.1*seed)+seed*29.;
      float phase=fract(clock);
      symbol=fract(symbol+floor(clock)*(.23+.51*seed)*step(.999,settle));
      float pulse=.65+.35*smoothstep(.0,.34,phase)*(1.-smoothstep(.70,1.,phase));
      alpha*=mix(1.,pulse,settle);
    }

  }
  vec3 v=p+(horizontal*corner.x*.81+vertical*corner.y)*size;
  footprint=v.xz;

  gl_Position=project(v);
  if(alpha<.008)gl_Position=vec4(2.,2.,2.,1.);
  uv=vec2((floor(symbol*16.)+corner.x+.5)/16.,.5-corner.y);
  if(!vapor && settle==0. && inTour>.5 && alpha>.008){
    vec4 head=project(p),old=project(p+previousOffset);
    if(min(head.w,old.w)>.20){
      vec2 span=max(vec2(.00001),lens*vec2(.44,1.42)*size/head.w);
      vec2 travel=clamp((old.xy/old.w-head.xy/head.w)/span,vec2(-9.),vec2(9.));
      vec2 local=corner+.5+mix(min(travel,0.),max(travel,0.),corner+.5);
      gl_Position.xy=(head.xy/head.w+(local-.5)*span)*head.w;
      uv=vec2(local.x,1.-local.y);
      blurData=vec3(travel.x,-travel.y,floor(symbol*16.)+1.);
    }
  }
  tint=fog(vapor?mix(skyColor,codeColor,.84):codeColor,p);
}
`;
const glyphF=common+`
in vec2 footprint;flat in vec3 blurData;in vec2 uv;in float alpha;in vec3 tint;out vec4 result;
uniform bool vapor;
void main(){
  if(blurData.z<=-.999){
    float cover=lawn(footprint);
    if(cover>=.5 || crestHeight(cover)>=groundInkHeight)discard;
  }
  float ink;
  if(blurData.z>.5){
    ink=0.;
    for(int j=0;j<7;j++){
      float t=float(j)/6.;
      vec2 a=uv-t*blurData.xy;
      if(min(a.x,a.y)<0.||max(a.x,a.y)>1.)continue;
      float mark=texture(letters,vec2((blurData.z-1.+clamp(a.x,.002,.998))/16.,clamp((a.y-.57)/.43,.001,.999))).a*step(.57,a.y);
      float tail=(1.-smoothstep(.05,.20,abs(a.x-.5)))*smoothstep(.02,.59,a.y);
      ink+=max(tail*.78,mark)*(1.-.65*t)/4.725;
    }
  }else if(vapor)ink=texture(letters,uv).a;
  else{
    float tail=(1.-smoothstep(.05,.20,abs(fract(uv.x*16.)-.5)))*smoothstep(.02,.59,uv.y);
    float mark=texture(letters,vec2(uv.x,clamp((uv.y-.57)/.43,.001,.999))).a;
    ink=mix(max(tail*.78,mark*step(.57,uv.y)),texture(letters,uv).a,-blurData.z);
  }
  ink*=alpha;if(ink<.035)discard;result=vec4(tint,ink);
}
`;
const networkCommon=common+`
uniform float networkBuild;
vec3 networkPosition(vec4 node){
  vec3 p=node.xzy;
  float lower=max(0.,-6.-p.y);
  p.y-=.095*lower*lower;
  return p;
}
float networkVisibility(vec3 p){
  float range=length(p-eye);
  float floorBand=clamp((p.y+122.)/146.,0.,1.);
  float burial=max(0.,ground(p.xz)-p.y);
  float transmission=.31+.69*exp(-burial*.027);
  vec2 edge=min(p.xz-gridOrigin,gridOrigin+vec2(704.,512.)-p.xz);
  transmission*=smoothstep(0.,46.,min(edge.x,edge.y));
  float build=smoothstep(.62*floorBand,.62*floorBand+.36,networkBuild);
  return build*transmission*smoothstep(.65,3.2,range)*(1.-smoothstep(92.,320.,range))*
    (1.-smoothstep(.10,.82,lawn(p.xz)))*(1.-smoothstep(.57,.82,flightFraction));
}
`;
const networkGlyphV=networkCommon+`
layout(location=0) in vec4 node;
out vec2 uv;out float alpha;out vec3 ink;
void main(){
  const vec2 corners[4]=vec2[4](vec2(-.5,-.5),vec2(.5,-.5),vec2(-.5,.5),vec2(.5,.5));
  vec2 corner=corners[gl_VertexID];
  vec3 p=networkPosition(node);
  float range=length(p-eye),seed=node.w;
  float size=min(mix(.98,1.34,seed),range*.068);
  vec3 right=vec3(cos(heading),0.,-sin(heading));
  vec3 up=vec3(-sin(heading)*sin(pitch),cos(pitch),-cos(heading)*sin(pitch));
  gl_Position=project(p+(right*corner.x+up*corner.y)*size);
  float index=floor(fract(seed*713.+floor(codeTime*(.55+.65*seed)+seed*29.)*.375)*16.);
  uv=vec2((index+corner.x+.5)/16.,.5-corner.y);
  float pulse=.76+.24*sin(codeTime*(1.3+seed)+seed*83.);
  alpha=networkVisibility(p)*pulse*mix(.69,.98,seed)*mix(.84,1.,smoothstep(-98.,7.,p.y));
  vec3 depthInk=mix(vec3(.27,.40,.83),vec3(.32,.75,.90),smoothstep(-98.,7.,p.y));
  ink=mix(depthInk,vec3(.76,.96,1.),(1.-smoothstep(7.,95.,range))*.78+seed*.22);
  if(alpha<.008)gl_Position=vec4(2.,2.,2.,1.);
}
`;
const networkGlyphF=head+`
uniform sampler2D letters;
in vec2 uv;in float alpha;in vec3 ink;out vec4 result;
void main(){
  float mark=texture(letters,uv).a*alpha;
  if(mark<.012)discard;
  result=vec4(ink,mark);
}
`;
const networkLinkV=networkCommon+`
layout(location=0) in vec4 member;
uniform float viewportHeight;
uniform vec2 spacing;
out vec2 coord;flat out float dotRadius;flat out float direction;
out float alpha;flat out float seed;
void main(){
  int axis=int(member.w);
  vec4 adjacent=member;
  if(axis==1)adjacent.z+=spacing.y;else adjacent[axis==0?0:1]+=spacing.x;
  vec3 a=networkPosition(member),b=networkPosition(adjacent);
  seed=fract(member.w);
  direction=fract(seed*61.7)>.5?1.:-1.;
  vec3 stepAlong=normalize(b-a);
  a+=stepAlong*.83;b-=stepAlong*.83;
  vec4 start=project(a),end=project(b);
  // Clip both endpoints before dividing by depth for screen-space thickness.
  float nearZ=.09;
  if(max(start.w,end.w)<=nearZ){gl_Position=vec4(2.,2.,2.,1.);return;}
  float lo=start.w<nearZ?(nearZ-start.w)/(end.w-start.w):0.;
  float hi=end.w<nearZ?(nearZ-start.w)/(end.w-start.w):1.;
  vec4 l=mix(start,end,lo),r=mix(start,end,hi);
  vec2 span=(r.xy/r.w-l.xy/l.w)*vec2(lens.y/lens.x,1.);
  vec2 normal=vec2(-span.y,span.x)/max(length(span),.000001);
  float u=(gl_VertexID<2)?lo:hi,side=float(gl_VertexID%2)*2.-1.;
  gl_Position=mix(start,end,u);
  float pixelScale=viewportHeight*.5*lens.y/gl_Position.w;
  float width=clamp(.075*pixelScale,1.,6.);
  gl_Position.xy+=normal*side*width*2./viewportHeight*vec2(lens.x/lens.y,1.)*gl_Position.w;
  coord=vec2(u*24.,side);
  dotRadius=.24;
  alpha=networkVisibility(mix(a,b,u))*mix(.55,.88,seed);
}
`;
const networkLinkF=head+`
in vec2 coord;flat in float dotRadius;flat in float direction;
in float alpha;flat in float seed;uniform float codeTime;out vec4 result;
void main(){
  float pulse=1.-smoothstep(.015,.16,abs(fract((floor(coord.x)+.5)/24.*direction-codeTime*(.38+.22*seed)+seed)-.5));
  vec2 d=vec2((fract(coord.x)-.5)/(dotRadius*(1.+.48*pulse)),coord.y/(.59+.37*pulse));
  float mask=1.-smoothstep(.65,1.15,length(d));
  // Subpixel dots converge to their average coverage at long range.
  mask=mix(mask,.24*(1.-smoothstep(.3,1.,abs(coord.y))),smoothstep(.25,.9,fwidth(coord.x)));
  result=vec4(mix(vec3(.31,.58,.83),vec3(.75,.97,1.),pulse),alpha*mask*(.64+.36*pulse));
}
`;
const birdV=common+`
layout(location=0) in vec3 wing;
out vec3 leaf;
void main(){
  float k=float(gl_InstanceID), t=mod(age,43.);
  vec3 center=vec3(-101.+t*9.-abs(k-4.)*1.68,19.+sin(t*.54+k)*.35,102.+(k-4.)*1.35);
  float beat=sin(t*5.5+k*2.6);
  vec3 v=center+vec3(wing.x,wing.y+abs(wing.z)*beat*.57,wing.z);
  gl_Position=project(v);
  if(t>25.)gl_Position=vec4(2.,2.,2.,1.);
  leaf=fog(vec3(.99,.98,.92)*(.88+.12*beat),v);
}
`;
window.MeadowShaders={quad,sky,lightPass,flareV,flareF,grassSignV,terrainV,terrainF,pileV,pileF,grassV,colored,glyphV,glyphF,birdV,
  networkGlyphV,networkGlyphF,networkLinkV,networkLinkF};
})();
