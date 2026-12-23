// 同一組鏡頭參數直接在各自的 WebGL 畫布內取樣，不搬動畫面到 CPU。
// 色散沿用 Neon Glyphs 的羽化函數及徑向位移，中央保留焦點。
window.SceneLens=(()=>{
  const shader=`
    uniform vec4 lens; // 分色倍率、模糊半徑（CSS px）、視窗寬高
    float vignetteWeight(vec2 uv){
      vec2 t=clamp(min(uv,1.-uv)/(.87*vec2(.34,.44)),0.,1.);
      t=t*t*t*(t*(6.*t-15.)+10.);
      return 1.-t.x*t.y;
    }
    vec4 focusImage(sampler2D source, vec2 uv, vec2 screenUV, vec2 extent){
      float edge=vignetteWeight(screenUV);
      vec2 shift=(screenUV-.5)*lens.x*(.004+.05*edge*edge)*lens.zw/extent;
      vec2 d=edge*lens.y/extent;
      vec4 mid=texture(source,uv);
      if(edge*lens.y<.1&&length(shift*extent)<.12)return mid;
      vec4 r=texture(source,uv+shift),b=texture(source,uv-shift);
      if(edge*lens.y>.1){
        vec2 x=vec2(d.x,0.),y=vec2(0.,d.y);
        mid=(2.*mid+texture(source,uv+x)+texture(source,uv-x)+texture(source,uv+y)+texture(source,uv-y))/6.;
        r=(2.*r+texture(source,uv+shift+x)+texture(source,uv+shift-x)+texture(source,uv+shift+y)+texture(source,uv+shift-y))/6.;
        b=(2.*b+texture(source,uv-shift+x)+texture(source,uv-shift-x)+texture(source,uv-shift+y)+texture(source,uv-shift-y))/6.;
      }
      return vec4(r.r,mid.g,b.b,max(mid.a,max(r.a,b.a)));
    }`;
  const programs=new WeakMap();
  // 先送編譯，第一次套用鏡頭時就不必停下來等。
  function prime(gl){
    if(programs.has(gl))return programs.get(gl);
    const program=gl.createProgram();programs.set(gl,program);
    function compile(type,body){
      const s=gl.createShader(type);
      gl.shaderSource(s,'#version 300 es\nprecision highp float;\n'+body);
      gl.compileShader(s);gl.attachShader(program,s);gl.deleteShader(s);
    }
    compile(gl.VERTEX_SHADER,`out vec2 uv;
      void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`);
    compile(gl.FRAGMENT_SHADER,shader+`
      uniform sampler2D frame;
      uniform vec4 viewport;
      in vec2 uv;out vec4 color;
      void main(){color=focusImage(frame,uv,viewport.xy+(uv-.5)*viewport.zw/lens.zw,viewport.zw);}`);
    gl.linkProgram(program);
    return program;
  }
  function setup(gl){
    const program=prime(gl);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const tex=gl.createTexture(),target=gl.TEXTURE_2D;
    const alpha=gl.getContextAttributes().alpha;
    gl.activeTexture(gl.TEXTURE15);gl.bindTexture(target,tex);
    gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const loc=name=>gl.getUniformLocation(program,name);
    const lens=loc('lens'),viewport=loc('viewport');
    gl.useProgram(program);gl.uniform1i(loc('frame'),15);
    let width,height;
    return (split,blur,x,y)=>{
      const c=gl.canvas;
      gl.activeTexture(gl.TEXTURE15);gl.bindTexture(target,tex);
      if(width!==c.width||height!==c.height){
        width=c.width;height=c.height;
        gl.texImage2D(target,0,alpha?gl.RGBA8:gl.RGB8,width,height,0,alpha?gl.RGBA:gl.RGB,gl.UNSIGNED_BYTE,null);
      }
      gl.copyTexSubImage2D(target,0,0,0,0,0,width,height);
      gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(null);gl.useProgram(program);
      gl.uniform4f(lens,split,blur,innerWidth,innerHeight);
      gl.uniform4f(viewport,x,y,c.clientWidth,c.clientHeight);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.activeTexture(gl.TEXTURE0);
    };
  }
  const passes=new WeakMap();
  function apply(gl,x=.5,y=.5){
    const {split,defocus}=Home.config();
    if(!(split||defocus))return;
    if(!passes.has(gl))passes.set(gl,setup(gl));
    passes.get(gl)(split,defocus,x,y);
  }
  return {shader,apply,prime};
})();
