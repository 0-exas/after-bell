// 選中的那一盒，邊緣有一圈很細的光。平常是冷白色，只有一小段帶虹彩，沿著邊慢慢走一圈。
// 白話說，像遊戲選中卡片時的亮框：整圈負責「選到這個」，會變色的只有一小截，面積小才像珠寶，不像燈條。
const CASE_EDGE={
 line:.85,     // 線寬（像素）
 base:.34,     // 整圈冷白的亮度
 tint:1.25,    // 虹彩那一段的亮度
 span:.115,    // 虹彩佔一圈的幾成（單側）
 lap:7,        // 走一圈幾秒
 glow:.42,     // 外側微光
 reach:3.4,    // 微光往外多遠，盒寬是 142
 pale:.12      // 虹彩混入多少白，越高越像珍珠
};
function createCaseEdge({T,scene},cases,low){
 const u={wide:{value:new T.Vector4()},shape:{value:new T.Vector3()},head:{value:0},drawn:{value:0},power:{value:0}};
 const mesh=new T.Mesh(new T.PlaneGeometry(178,161),new T.ShaderMaterial({
  uniforms:u,...lightBlend(T),side:T.DoubleSide,
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:lightOut+`varying vec2 p;uniform vec4 wide;uniform vec3 shape;uniform float head,drawn,power;
   void main(){
     vec2 half_=vec2(71.3,62.9),q=abs(p)-half_+2.2;
     float d=length(max(q,0.))+min(0.,max(q.x,q.y))-2.2,px=length(vec2(dFdx(d),dFdy(d)));
     // 沿著邊走的位置，0～1 一圈，從左下角開始。
     float at=fract(atan(p.y/half_.y,p.x/half_.x)/6.2831853+.625);
     float line=1.-smoothstep(wide.x*.5*px,(wide.x*.5+.9)*px,abs(d));
     float halo=d>0.?exp(-d/shape.y):.35*exp(d/(shape.y*.4));
     float away=abs(fract(at-head+.5)-.5),near=exp(-away*away/(shape.x*shape.x));
     vec3 film=.5+.5*cos(6.2831853*((at-head)/(shape.x*3.2)+vec3(.02,.36,.70)));
     film=mix(film*film*(3.-2.*film),vec3(1.),shape.z);
     // 選定時由左下角往兩側描到對角，換片時原路收回。
     float reach=.5-abs(at-.5),shown=smoothstep(0.,.06,drawn*.57-reach);
     vec3 cold=vec3(.70,.82,1.);
     vec3 c=line*mix(cold*wide.y,film*wide.z,near)+halo*wide.w*mix(cold*.28,film*1.2,near);
     gl_FragColor=glowing(min(vec3(1.),c*shown*power));
   }`
 }));
 mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;mesh.renderOrder=4;mesh.visible=false;scene.add(mesh);
 const lift=new T.Matrix4().makeTranslation(0,0,5.4);
 return {update({phase,now,choose}){
  const whole=Math.round(phase),g=cases[(whole%6+6)%6],C=CASE_EDGE;
  const rest=Math.min(1,Math.max(0,1-Math.abs(phase-whole)*3.2));
  mesh.visible=choose>.01&&rest>0&&g.visible;
  if(!mesh.visible)return;
  mesh.matrix.multiplyMatrices(g.matrixWorld,lift);mesh.matrixWorldNeedsUpdate=true;mesh.matrixWorld.copy(mesh.matrix);
  u.wide.value.set(C.line,C.base,C.tint,C.glow);u.shape.value.set(C.span,C.reach,C.pale);
  u.head.value=low.matches?.62:now/1000/C.lap%1;u.drawn.value=rest*(2-rest);u.power.value=choose;
 }};
}
