// Project two neighboring snapshots at the same viewing angle.
// Camera distance scales as a^(2/3), while the physical window radius tracks a.
(() => {
  "use strict";
  const count = 57344;
  const vertex = `
precision highp float;
attribute vec4 prior, next, seed;
uniform vec2 angles;
uniform float time, zoom, pass, px;
varying vec3 lamp;
void main(){
 vec3 a = prior.xyz*(255./256.);
 vec3 delta = (next.xyz-prior.xyz)*(255./256.);
 vec3 p=fract(a+time*(fract(delta+.5)-.5)+.00352*(seed.xyz-.5)) * 2. - 1.;
 float rr=dot(p,p);
 if(rr>1.){gl_Position=vec4(2.,2.,0.,1.);gl_PointSize=1.;lamp=vec3(0.);return;}
 vec2 c=cos(angles),s=sin(angles);
 p.xz=mat2(c.x,-s.x,s.x,c.x)*p.xz;
 p.yz=mat2(c.y,-s.y,s.y,c.y)*p.yz;
 float persp=1./(1.-.31*zoom*p.z);
 gl_Position=vec4(.70*vec2(p.x,-p.y)*zoom*persp,0.,1.);
 float d=mix(prior.w,next.w,time);
 float star=pow(seed.w,11.);
 float hot=pow(seed.w,65.);
 float edge=1.-smoothstep(.86,1.,rr);
 float depth=smoothstep(-.88,.68,p.z);
 float shine=edge*(.35+1.18*depth)*(.30+.92*smoothstep(.015,.52,d))*persp*persp;
 vec3 fog=mix(vec3(.30,.39,.62),vec3(.52,.78,.91),depth);
 vec3 color=mix(fog,vec3(1.,.51,.22),smoothstep(.39,.74,d));
 color=mix(color,vec3(1.,.81,.55),.58*step(.93,seed.z));
 float size=px*persp*(.6+.4*zoom);
 if(pass<.5){
   gl_PointSize=size*(16.+25.*seed.x);
   lamp=(.008+.013*star)*shine*color;
 } else if(pass<1.5){
   gl_PointSize=size*(5.+11.*seed.x);
   lamp=(.023+.045*star)*shine*color;
 } else{
   gl_PointSize=max(1.4,size*(1.3+1.9*star+2.5*hot));
   lamp=(.38+.9*star+hot)*shine*mix(color,vec3(1.,.92,.88),.82*hot);
 }
}`;
  const fragment = `precision mediump float;
varying vec3 lamp;
void main(){
  vec2 r=gl_PointCoord-.5;
  float rr=dot(r,r);
  if(rr>.25)discard;
  vec3 rgb=lamp*exp(-20.*rr);
  gl_FragColor=vec4(rgb,max(max(rgb.r,rgb.g),rgb.b));
}`;

  function gpu(gl, seed) {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Unable to link matter shader");
    gl.useProgram(program);
    const add = (name) => {
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      return loc;
    };
    const attr = (loc, offset = 0) => gl.vertexAttribPointer(loc, 4, gl.UNSIGNED_BYTE, true, 0, offset);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW);
    attr(add("seed"));
    const prev = add("prior"),
      next = add("next");
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    let last;
    const [view, time, zoom, pass, px] = ["angles", "time", "zoom", "pass", "px"].map((n) =>
      gl.getUniformLocation(program, n),
    );
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.clearColor(0, 0, 0, 0);
    return (data, i, u, yaw, pitch, k, w) => {
      if (data !== last) {
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        last = data;
      }
      attr(prev, i * 4 * count);
      attr(next, (i + 1) * 4 * count);
      gl.viewport(0, 0, w, w);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(view, yaw, pitch);
      gl.uniform1f(time, u);
      gl.uniform1f(zoom, k);
      gl.uniform1f(px, w / 820);
      for (let j = 0; j < 3; j++) {
        gl.uniform1f(pass, j);
        gl.drawArrays(gl.POINTS, 0, j === 0 ? count / 4 : count);
      }
    };
  }

  // When WebGL is unavailable keep the same positions, projection and controls.
  function cpu(el, seed) {
    const ctx = el.getContext("2d");
    const sprites = ["123,155,207", "139,201,235", "255,161,93", "255,238,204"].map((c) => {
      const s = document.createElement("canvas");
      s.width = s.height = 24;
      const local = s.getContext("2d"),
        g = local.createRadialGradient(12, 12, 0, 12, 12, 12);
      for (const [stop, alpha] of [
        [0, 1],
        [0.13, 0.78],
        [0.26, 0.23],
        [0.54, 0.065],
        [1, 0],
      ])
        g.addColorStop(stop, "rgba(" + c + "," + alpha + ")");
      local.fillStyle = g;
      local.fillRect(0, 0, 24, 24);
      return s;
    });
    return (data, i, u, yaw, pitch, k, w) => {
      const sn = Math.sin(yaw),
        cs = Math.cos(yaw),
        sp = Math.sin(pitch),
        cp = Math.cos(pitch);
      ctx.clearRect(0, 0, w, w);
      ctx.globalCompositeOperation = "lighter";
      const coord = (j, index) => {
        const l = data[j],
          d = ((data[j + count * 4] - l + 384) % 256) - 128;
        return ((l + d * u + 256 + 0.9 * (seed[index] / 255 - 0.5)) % 256) / 128 - 1;
      };
      for (let n = 0; n < count * 4; n += 8) {
        const j = i * count * 4 + n;
        const x = coord(j, n),
          y = coord(j + 1, n + 1),
          z = coord(j + 2, n + 2),
          r = x * x + y * y + z * z;
        if (r > 1) continue;
        const X = cs * x + sn * z,
          b = cs * z - sn * x,
          Y = cp * y + sp * b,
          Z = cp * b - sp * y;
        const d = data[j + 3] * (1 - u) + data[j + 3 + count * 4] * u;
        const f = 1 / (1 - 0.31 * k * Z);
        const size = (w / 820) * f * (5 + 10 * (seed[n + 3] / 255) ** 11);
        ctx.globalAlpha = Math.min(1, 8 * (1 - r)) * Math.min(1, (0.36 + 0.34 * Z + d / 295) * f);
        const s = seed[n + 2] > 239 ? 3 : d > 126 ? 2 : Z > 0 ? 1 : 0;
        ctx.drawImage(
          sprites[s],
          w * (0.5 + 0.35 * f * k * X) - size / 2,
          w * (0.5 + 0.35 * f * k * Y) - size / 2,
          size,
          size,
        );
      }
      ctx.globalAlpha = 1;
    };
  }

  function meridians(ctx, w, yaw, pitch, k) {
    ctx.clearRect(0, 0, w, w);
    ctx.save();
    ctx.translate(w / 2, w / 2);
    ctx.scale(w, w);
    const sn = Math.sin(yaw),
      cs = Math.cos(yaw),
      sp = Math.sin(pitch),
      cp = Math.cos(pitch);
    const pi = Math.PI;
    const r = (0.35 * k) / Math.sqrt(1 - (0.31 * k) ** 2);
    ctx.lineWidth = 0.001;
    ctx.strokeStyle = "#cdd8dd55";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * pi);
    ctx.stroke();
    const point = (t, angle, scale) => {
      let x = scale * Math.cos(t),
        y = scale * Math.sin(t) * Math.sin(angle),
        z = scale * Math.sin(t) * Math.cos(angle);
      const X = cs * x + sn * z,
        F = cs * z - sn * x,
        Y = cp * y + sp * F,
        Z = cp * F - sp * y;
      const p = (0.35 * k) / (1 - 0.31 * k * Z);
      return [X * p, Y * p, Z];
    };
    function line(angle, rad, ticks) {
      for (let side = 0; side < 2; side++) {
        ctx.beginPath();
        ctx.lineWidth = ticks ? 0.0012 : 0.00087;
        ctx.strokeStyle = ticks ? (side ? "#d39a5c" : "#b58a6085") : side ? "#cedbdf69" : "#d7deda35";
        let active = false;
        for (let i = 0; i <= 360; i++) {
          const t = (i * pi) / 180,
            [x, y, z] = point(t, angle, rad);
          if (z >= 0 !== !!side) {
            active = false;
            continue;
          }
          if (active) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          active = true;
          if (ticks && i % 3 === 0) {
            const [a, b] = point(t, angle, rad + (i % 15 === 0 ? 0.034 : 0.014));
            ctx.lineTo(a, b);
            ctx.moveTo(x, y);
          }
        }
        ctx.stroke();
      }
    }
    line(Math.PI * 0.5, 1, false);
    line(0, 1, false);
    line(0, 1.145, true);
    ctx.restore();
  }
  window.createField = () => {
    let screen = document.querySelector("#web");
    const layer = document.querySelector("#circles"),
      ctx = layer.getContext("2d");
    let rng = 260424;
    const seed = Uint8Array.from(
      { length: 4 * count },
      () => (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) >>> 24,
    );
    let draw;
    function software() {
      const copy = screen.cloneNode(false);
      screen.replaceWith(copy);
      screen = copy;
      draw = cpu(screen, seed);
    }
    try {
      const gl = screen.getContext("webgl", {
        antialias: false,
        depth: false,
        alpha: true,
        powerPreference: "low-power",
      });
      if (gl) draw = gpu(gl, seed);
      else software();
    } catch {
      software();
    }
    screen.addEventListener("webglcontextlost", () => {
      software();
      window.dispatchEvent(new Event("resize"));
    });
    return (data, a, yaw, pitch) => {
      const w = Math.min(1450, Math.round(layer.clientWidth * Math.min(2.5, Math.max(1.5, devicePixelRatio))));
      if (!w) return;
      if (screen.width !== w || layer.width !== w || screen.height !== w)
        screen.width = screen.height = layer.width = layer.height = w;
      const q = (12 * Math.log(4 * a)) / Math.log(4),
        i = Math.min(11, Math.floor(q)),
        k = Math.cbrt(a);
      // Clip the black sky to the projected sphere. The graduated orbit remains on paper.
      const radius = (0.35 * k) / Math.sqrt(1 - (0.31 * k) ** 2);
      screen.style.clipPath = "circle(" + (100 * radius).toFixed(5) + "%)";
      draw(data, i, q - i, yaw, pitch, k, w);
      meridians(ctx, w, yaw, pitch, k);
    };
  };
})();
