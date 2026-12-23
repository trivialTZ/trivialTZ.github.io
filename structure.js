// Draw the final snapshot of a small particle-mesh simulation.
// Camera motion changes the line of sight through the volume, never simulation time.
(() => {
  const root = document.querySelector(".volume");
  if (!root) return;
  const canvas = root.querySelector("canvas");
  const still = root.querySelector("img");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (location.protocol === "file:" || reduced.matches || navigator.connection?.saveData) return;
  const vertex = `
 precision highp float;
 attribute vec4 pointData;
 uniform vec2 view;
 uniform float scale;
 uniform float aspect;
 uniform float pass;
 varying vec3 light;
 float hash(vec3 p) {
   vec3 q=fract(p*vec3(125.4125,34.7729,58.7665));
   q += dot(q,q.zxy+33.33);
   return fract((q.x+q.z)*q.y);
 }
 void main(){
   vec3 p=(pointData.xyz-.5)*vec3(129.,63.,35.);
   float d=pointData.w;
   float r=hash(p);
   float w=hash(p.zxy);
   float depth=1.-smoothstep(11.,17.,abs(p.z));
   vec2 sc=sin(view),cc=cos(view);
   p.xz=mat2(cc.x,sc.x,-sc.x,cc.x)*p.xz;
   p.yz=mat2(cc.y,sc.y,-sc.y,cc.y)*p.yz;
   float zoom=112./(112.-p.z);
   gl_Position=vec4(p.x/55.*zoom,-p.y/55.*aspect*zoom,0.,1.);
   float lum=depth*pow(zoom,2.)*(.47+.46*smoothstep(.02,.55,d));
   vec3 cool=mix(vec3(.30,.39,.62),vec3(.52,.78,.91),smoothstep(-13.,10.,p.z));
   vec3 heat=mix(cool,vec3(1.,.51,.22),smoothstep(.36,.86,d));
   vec3 spectrum=mix(heat,vec3(1.,.8,.54),.77*step(.91,w));
   float star=pow(r,11.);
   float bright=pow(r,75.);
   if(pass==0.){
     gl_PointSize=scale*(20.+27.*r)*zoom;
     light=.0078*lum*spectrum;
   }else if(pass==1.){
     gl_PointSize=scale*(4.+12.*r)*zoom;
     light=(.024+.029*star)*lum*spectrum;
   }else{
     gl_PointSize=max(1.35,scale*(1.15+1.95*star+bright*2.)*zoom);
     light=(.30+.78*star+bright)*lum*mix(spectrum,vec3(1.,.91,.8),.67*bright);
   }
 }`;
  const fragment = `
 precision mediump float;
 varying vec3 light;
 void main(){
   vec2 uv=gl_PointCoord-.5;
   float rr=dot(uv,uv);
   if (rr>.25) discard;
   gl_FragColor=vec4(light*exp(-rr*20.),1.);
 }`;
  function renderer(gl, points) {
    const program = gl.createProgram();
    for (const [type, code] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error("Point shader failed to link");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    const attr = gl.getAttribLocation(program, "pointData");
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 4, gl.UNSIGNED_SHORT, true, 0, 0);
    const view = gl.getUniformLocation(program, "view");
    const pass = gl.getUniformLocation(program, "pass");
    const scale = gl.getUniformLocation(program, "scale");
    const aspect = gl.getUniformLocation(program, "aspect");
    gl.clearColor(0, 0, 0, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    return function (x, y) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(view, x, y);
      gl.uniform1f(scale, canvas.width / 1350);
      gl.uniform1f(aspect, canvas.width / canvas.height);
      const count = points.length / 4;
      for (let i = 0; i < 3; i++) {
        gl.uniform1f(pass, i);
        gl.drawArrays(gl.POINTS, 0, i === 0 ? Math.floor(count / 8) : count);
      }
    };
  }
  async function init() {
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
    });
    if (!gl) return;
    const response = await fetch("images/structure.bin");
    if (!response.ok) return;
    const points = new Uint16Array(await response.arrayBuffer());
    if (points.length !== 113762 * 4) return;
    const draw = renderer(gl, points);
    let tx = 0,
      ty = 0,
      x = 0,
      y = 0,
      frame = 0;
    function step() {
      frame = 0;
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      draw(x, y);
      if (Math.abs(x - tx) + Math.abs(y - ty) > 0.0003) frame = requestAnimationFrame(step);
    }
    function turn(a, b) {
      tx = a;
      ty = b;
      if (!frame) frame = requestAnimationFrame(step);
    }
    function size() {
      if (!canvas.clientWidth || !canvas.clientHeight) return;
      const ratio = Math.min(devicePixelRatio, 2.5, 2200 / canvas.clientWidth);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      draw(x, y);
    }
    size();
    canvas.style.opacity = 1;
    still.style.opacity = 0;
    new ResizeObserver(size).observe(canvas);
    root.addEventListener("pointermove", (e) => {
      if (reduced.matches || (e.pointerType === "touch" && !e.buttons)) return;
      const rect = root.getBoundingClientRect();
      turn(
        0.32 * ((e.clientX - rect.left) / rect.width - 0.5),
        0.22 * ((e.clientY - rect.top) / rect.height - 0.5),
      );
    });
    root.addEventListener("pointerleave", () => turn(0, 0));
    root.addEventListener("pointercancel", () => turn(0, 0));
    canvas.addEventListener("webglcontextlost", () => {
      canvas.style.opacity = 0;
      still.style.opacity = 1;
    });
  }
  const activate = () =>
    init().catch(() => {
      canvas.style.opacity = 0;
      still.style.opacity = 1;
    });
  if (!window.IntersectionObserver) return activate();
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      activate();
    },
    { rootMargin: "450px 0px" },
  );
  observer.observe(root);
})();
