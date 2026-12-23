// Based on React Bits Pixel Trail. See 素材/React Bits 授權.md.
window.createIntroPixelTrail = function (gl, program) {
  'use strict';
  const brush = .1;
  const lifetime = .5;
  const sampleRate = 120;
  const pass = program(`
    void main() {
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`, `
    uniform sampler2D trails;
    uniform vec2 resolution;
    uniform float cell;
    uniform float radius;
    uniform vec3 tint;
    out vec4 pixel;

    vec4 strength(ivec2 p) {
      ivec2 size=textureSize(trails,0);
      if(any(lessThan(p,ivec2(0)))||any(greaterThanEqual(p,size)))return vec4(0.);
      return texelFetch(trails,p,0);
    }
    bool filled(ivec2 p) {
      return dot(strength(p),vec4(1.))>.008;
    }
    void main() {
      vec2 q=(gl_FragCoord.xy-.5*resolution)/cell+.5*vec2(textureSize(trails,0));
      ivec2 grid=ivec2(floor(q));
      vec4 layers=strength(grid);
      float sum=dot(layers,vec4(1.));
      if(sum<=.008)discard;
      vec2 local=fract(q)-.5;
      ivec2 quadrant=ivec2(local.x<0.?-1:1,local.y<0.?-1:1);
      bool exposedX=!filled(grid+ivec2(quadrant.x,0));
      bool exposedY=!filled(grid+ivec2(0,quadrant.y));
      vec2 edge=vec2(exposedX?abs(local.x)-.5:-1.,exposedY?abs(local.y)-.5:-1.);
      float d=max(edge.x,edge.y);
      if(exposedX&&exposedY){
        vec2 corner=edge+radius;
        d=length(max(corner,0.))+min(max(corner.x,corner.y),0.)-radius;
      }
      float coverage=clamp(.5-d*cell,0.,1.);
      float strongest=max(max(layers.x,layers.y),max(layers.z,layers.w));
      float overlap=sum-strongest;
      float white=smoothstep(.03,.63,overlap);
      vec3 color=mix(tint,vec3(1.),white);
      float alpha=min(1.,sum)*coverage;
      pixel=vec4(color*alpha,alpha);
    }
  `);
  const texture=gl.createTexture();
  let field=new Uint8Array(0);

  return function draw(frame,end,emitters,width,height,tint) {
    const {time,pixelSize,pixelBend,cornerRadius}=frame;
    if(time<=0||time>=end+lifetime)return;
    const long=Math.max(width,height);
    const bendCosine=Math.cos(pixelBend*Math.PI/180);
    const cell=long*pixelSize/5000;
    const count=2*Math.ceil(long/cell/2);
    if(field.length!==count*count*4)field=new Uint8Array(count*count*4);
    else field.fill(0);

    function stamp(x,y,radius,opacity,step,layer) {
      if(radius<=0)return;
      const minX=Math.max(0,Math.floor((x-radius)/step)*step);
      const minY=Math.max(0,Math.floor((y-radius)/step)*step);
      const maxX=Math.min(count,x+radius+step/2);
      const maxY=Math.min(count,y+radius+step/2);
      for(let gy=minY;gy<maxY;gy+=step){
        for(let gx=minX;gx<maxX;gx+=step){
          const distance=Math.hypot(gx+step/2-x,gy+step/2-y);
          const contains=x>=gx&&x<gx+step&&y>=gy&&y<gy+step;
          const falloff=contains?Math.max(.55,1-distance/radius):Math.max(0,1-distance/radius);
          const light=opacity*Math.min(1,falloff/.75);
          if(light<.003)continue;
          for(let j=0;j<step;j++)for(let i=0;i<step;i++){
            const index=((gy+j)*count+gx+i)*4+layer;
            field[index]=Math.round(field[index]+(255-field[index])*light);
          }
        }
      }
    }

    const first=Math.max(1,Math.ceil((time-lifetime)*sampleRate));
    const last=Math.floor(Math.min(time,end)*sampleRate);
    emitters.forEach((emit,layer)=>{
      const position=t=>{
        const [x,y]=emit(Math.max(0,Math.min(end,t)));
        return [count/2+x*width/(2*cell),count/2-y*height/(2*cell)];
      };
      let previous=position((first-1)/sampleRate);
      for(let tick=first;tick<=last;tick++){
        const t=tick/sampleRate;
        const current=position(t);
        const before=position(t-.065),after=position(t+.065);
        const ax=current[0]-before[0],ay=current[1]-before[1];
        const bx=after[0]-current[0],by=after[1]-current[1];
        const tangents=Math.hypot(ax,ay)*Math.hypot(bx,by);
        const step=tangents>0&&ax*bx+ay*by<bendCosine*tangents?1:2;
        const age=time-t;
        const intensity=Math.min(age/(lifetime*.3),(lifetime-age)/(lifetime*.7));
        const dx=current[0]-previous[0],dy=current[1]-previous[1];
        const distance=(dx*dx+dy*dy)*(cell/long)**2;
        const force=Math.max(.3,Math.min(distance*10000,1));
        const stamps=Math.max(1,Math.ceil(distance/(brush*.1)**2));
        const radius=long/cell*brush*intensity*force;
        const opacity=.2*Math.min(1,intensity*4);
        for(let i=1;i<=stamps;i++){
          stamp(previous[0]+dx*i/stamps,previous[1]+dy*i/stamps,radius,opacity,step,layer);
        }
        previous=current;
      }
    });

    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,count,count,0,gl.RGBA,gl.UNSIGNED_BYTE,field);
    gl.useProgram(pass.p);
    gl.bindVertexArray(null);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(pass.u.trails,3);
    gl.uniform2f(pass.u.resolution,width,height);
    gl.uniform1f(pass.u.cell,cell);
    gl.uniform1f(pass.u.radius,cornerRadius);
    gl.uniform3fv(pass.u.tint,tint);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
};
