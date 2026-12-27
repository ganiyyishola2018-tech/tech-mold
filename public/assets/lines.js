/* The lines section (index.html, #lines): one camera flight along, between and into three bundles of
   glowing lines, which turn out to be an atom when the camera pulls up. Plain WebGL2, no libraries.
   Everything follows one number, p: how far the section has been scrolled (0 to 1). */
const TAU = Math.PI * 2, A = 40, B = 15, FOV = 0.7;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

/* Shared by lines and electrons: a point on orbit k at angle th. */
const ORBIT = `
vec3 orbit(float k, float th, vec2 off) {
  vec2 n = normalize(vec2(${B}. * cos(th), ${A}. * sin(th)));
  vec3 p = vec3(${A}. * cos(th) + n.x * off.x, 5. * sin(2. * th + k * 2.1) + off.y, ${B}. * sin(th) + n.y * off.x);
  float r = k * ${(Math.PI / 3).toFixed(6)}, c = cos(r), s = sin(r);
  return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
}`;
/* The pointer bends space: whatever is near it on screen is pushed outward. */
const LENS = `
uniform mat4 uView; uniform vec4 uProj; uniform vec3 uPointer; uniform float uAspect, uPx, uTime, uFog;
vec4 project(vec3 v) {
  vec4 c = vec4(v.x * uProj.x - v.z * uProj.z, v.y * uProj.y - v.z * uProj.w, -v.z - .1, -v.z);
  if (c.w > .05) {
    vec2 d = (c.xy / c.w - uPointer.xy) * vec2(uAspect, 1.);
    c.xy += d / vec2(uAspect, 1.) * uPointer.z * exp(-dot(d, d) * 7.) * c.w;
  }
  return c;
}`;
const HEAD = '#version 300 es\nprecision highp float;\n';
const LINE_V = HEAD + `in vec2 aAt; in vec4 aLine; uniform float uLoose; out float vU; out vec3 vCol;` + ORBIT + LENS + `
vec3 strand(float th) {
  float seed = aLine.w, turn = aLine.y + th * floor(2. + seed * 3.);
  float r = aLine.z * (.7 + .3 * sin(th * 3. + seed * 40.)) * uLoose;
  return orbit(aLine.x, th, vec2(cos(turn), sin(turn)) * r);
}
void main() {
  float th = aAt.x * ${TAU.toFixed(6)};
  vec3 p = (uView * vec4(strand(th), 1.)).xyz, q = (uView * vec4(strand(th + .01), 1.)).xyz;
  float d = length(p), thin = uPx * 3.2 * d, w = max(.17, thin);
  p += normalize(cross(q - p, p) + 1e-6) * w * aAt.y;
  gl_Position = project(p);
  vU = aAt.y;
  float seed = aLine.w, run = fract(aAt.x * 2. - uTime * (.025 + seed * .03) + seed * 7.);
  float glow = (.34 + .3 * fract(seed * 13.)) * exp(-d * uFog) * smoothstep(.1, 1.6, d) + 1.1 * exp(-run * 26.) * exp(-d * uFog);
  vec3 ember = vec3(.95, .36, .1), gold = vec3(1., .72, .3), cream = vec3(1., .9, .74);
  vec3 c = mix(ember, gold, fract(seed * 5.));
  vCol = mix(c, cream, step(.84, fract(seed * 17.))) * glow;
}`;
const LINE_F = HEAD + `in float vU; in vec3 vCol; out vec4 o;
void main() { float u = vU * vU; o = vec4(vCol * (exp(-u * 45.) + .2 * exp(-u * 5.) * (1. - u)), 1.); }`;
/* Soft round lights: dust, the electrons and the nucleus. */
const DOT_V = HEAD + `in vec4 aDot; uniform vec3 uCam; uniform float uEnd, uMax; out vec3 vCol; out float vHard;` + ORBIT + LENS + `
void main() {
  vec3 p; float size; vHard = 0.;
  if (aDot.w < 0.) {
    p = vec3(0.); size = 15.; vCol = vec3(.2, .86, .4) * (.75 + .1 * sin(uTime * 1.6)); vHard = 1.;
  } else if (aDot.w > 1.) {
    float k = aDot.w - 2.;
    p = orbit(k, uTime * (.22 + k * .05) + k * 2., vec2(0.)); size = 4.6; vCol = vec3(1., .82, .5); vHard = 1.;
  } else {
    vec3 drift = vec3(sin(uTime * .1 + aDot.x * 9.), uTime * .05, cos(uTime * .08 + aDot.y * 9.)) * .6;
    p = uCam + mod(aDot.xyz * 44. + drift - uCam, 44.) - 22.;
    size = .05 + .13 * aDot.w * aDot.w; vCol = vec3(.9, .66, .42) * .55 * (1. - uEnd);
  }
  vec3 v = (uView * vec4(p, 1.)).xyz; float d = length(v);
  if (vHard < .5) vCol *= smoothstep(22., 12., d) * smoothstep(.4, 2.5, d);
  else vCol *= mix(exp(-d * .022), 1., uEnd);
  gl_Position = project(v);
  gl_PointSize = clamp(size / (uPx * max(d, .1)), 1.5, uMax);
}`;
const DOT_F = HEAD + `in vec3 vCol; in float vHard; out vec4 o;
void main() {
  float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard;
  float soft = (1. - r) * (1. - r);
  o = vec4(mix(vCol * soft, vCol * (soft * .5 + exp(-r * r * 26.)) + vec3(1., .93, .8) * exp(-r * r * 90.), vHard), 1.);
}`;

/* The flight: ride orbit 0 from its far side, round the sharp end, then toward the nucleus. */
const point = (th) => [A * Math.cos(th), 5 * Math.sin(2 * th), B * Math.sin(th)];
function camera(p, time, aspect, room) {
  const ride = clamp(p / 0.78), th = mix(-1.85, 1.42, ride), up = ease(0.74, 0.96, p);
  const n = [B * Math.cos(th), A * Math.sin(th)], l = Math.hypot(n[0], n[1]);
  /* beside the bundle, across to its other side, into its middle, then out toward the nucleus */
  const side = mix(mix(4.2, -3.2, ease(0.1, 0.3, p)), 0, ease(0.34, 0.46, p)) + 7 * ease(0.6, 0.76, p);
  const lift = mix(mix(1.3, 0.6, ease(0.1, 0.3, p)), 0, ease(0.34, 0.46, p)) + 3 * ease(0.6, 0.76, p) + Math.sin(time * 0.5) * 0.12;
  const at = point(th), eye = [at[0] + (n[0] / l) * side, at[1] + lift, at[2] + (n[1] / l) * side];
  const ahead = point(th + 0.32), home = ease(0.6, 0.76, p);
  const aim = ahead.map((v) => v * (1 - home));
  /* the top view: far enough up to show all three orbits, beside the copy (above it on phones) */
  const tall = room ? Math.max(84 / aspect, 84 / (room[1] - room[0])) : Math.max(98, 98 * (1.5 / aspect));
  const top = tall / (2 * Math.tan(FOV / 2));
  const lookUp = Math.pow(up, 0.7);
  return {
    eye: [mix(eye[0], 0, up), mix(eye[1], top, up * up * 0.6 + up * 0.4), mix(eye[2], 0.001, up)],
    aim: aim.map((v) => v * (1 - up)),
    up: [0, 1 - lookUp, -lookUp],
    roll: Math.sin(ride * 5) * 0.22 * (1 - up),
    shift: room ? [0, (1 - room[0] - room[1]) * up] : [clamp(aspect * 0.24, 0.2, 0.44) * up, -0.04 * up],
    end: up,
  };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
function view({ eye, aim, up, roll }) {
  const z = unit(eye.map((v, i) => v - aim[i])), x0 = unit(cross(up, z)), y0 = cross(z, x0), c = Math.cos(roll), s = Math.sin(roll);
  const x = x0.map((v, i) => v * c + y0[i] * s), y = y0.map((v, i) => v * c - x0[i] * s);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}

/* Copy: every beat fades in letter by letter and dissolves out of order. data-at="in,out" on each beat. */
function beats(root) {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return [...root.querySelectorAll('[data-at]')].map((el) => {
    const parts = [];
    el.querySelectorAll('[data-letters]').forEach((h) => {
      const text = h.textContent.trim();
      h.innerHTML = `<span class="sr">${text}</span><span aria-hidden="true">${text.split(/\s+/).map((w) => `<span>${[...w].map((c) => `<i>${c}</i>`).join('')}</span>`).join(' ')}</span>`;
      const letters = [...h.querySelectorAll('i')];
      letters.forEach((i, k) => parts.push({ el: i, a: (k / letters.length) * 0.7, b: rnd() * 0.7, y: 0.25, unit: 'em' }));
    });
    el.querySelectorAll('[data-rise]').forEach((e, k) => parts.push({ el: e, a: 0.25 + k * 0.15, b: rnd() * 0.4, y: 26, unit: 'px' }));
    const [from, to] = el.dataset.at.split(',').map(Number);
    const counts = [...el.querySelectorAll('[data-count]')].map((e) => ({ el: e, n: +e.dataset.count }));
    let was = '';
    return (p) => {
      const i = clamp((p - from) / 0.07), o = to > 1 ? 0 : clamp((p - to) / 0.05), key = i.toFixed(3) + o.toFixed(3);
      if (key === was) return;
      was = key;
      el.style.visibility = i > 0 && o < 1 ? 'visible' : 'hidden';
      for (const q of parts) {
        const inn = ease(0, 1, (i - q.a) / 0.3), out = ease(0, 1, (o - q.b) / 0.3);
        q.el.style.opacity = (inn * (1 - out)).toFixed(3);
        q.el.style.translate = `0 ${((1 - inn) * q.y - out * q.y).toFixed(3)}${q.unit}`;
      }
      for (const c of counts) c.el.textContent = Math.round(c.n * ease(0.15, 1, i));
    };
  });
}

export function start(section) {
  const box = section.querySelector('.lnview'), canvas = section.querySelector('canvas');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 820;
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'default' });
  if (!gl) throw new Error('no WebGL2');
  if (still) section.classList.add('calm');

  const names = {};
  const program = (v, f) => {
    const id = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(id, s);
    }
    gl.linkProgram(id);
    return { id, u: new Proxy({}, { get: (_, n) => (names[id.key + n] ??= gl.getUniformLocation(id, n)) }) };
  };
  let line, dots, lines, count;
  const SEG = lite ? 200 : 280, STRANDS = lite ? 17 : 26, DUST = lite ? 260 : 620;
  function build() {
    Object.keys(names).forEach((k) => delete names[k]);
    line = program(LINE_V, LINE_F); line.id.key = 'l';
    dots = program(DOT_V, DOT_F); dots.id.key = 'd';
    let seed = 41;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const buffer = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); };
    const attr = (prog, name, size, div) => { const a = gl.getAttribLocation(prog.id, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(a, div); };
    lines = gl.createVertexArray(); gl.bindVertexArray(lines);
    buffer(Array.from({ length: SEG + 1 }, (_, i) => [i / SEG, -1, i / SEG, 1]).flat()); attr(line, 'aAt', 2, 0);
    const list = [];
    for (let k = 0; k < 3; k++) for (let i = 0; i < STRANDS; i++) list.push(k, rnd() * TAU, i % 6 ? 0.7 + rnd() * 1.5 : 2.6 + rnd() * 2, rnd());
    count = list.length / 4;
    buffer(list); attr(line, 'aLine', 4, 1);
    dots.vao = gl.createVertexArray(); gl.bindVertexArray(dots.vao);
    const d = [0, 0, 0, -1, 0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0, 4];
    for (let i = 0; i < DUST; i++) d.push(rnd(), rnd(), rnd(), rnd());
    buffer(d); attr(dots, 'aDot', 4, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); // like light on light: overlaps glow without burning out
    gl.clearColor(27 / 255, 15 / 255, 10 / 255, 1); // the page's own background (--umber)
  }
  build();
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); });
  canvas.addEventListener('webglcontextrestored', () => { build(); look(); });

  let W = 1, H = 1, sharp = 1, room = null;
  const cap = lite ? 1.25 : 1.5;
  const size = () => {
    W = box.clientWidth; H = box.clientHeight;
    const d = Math.min(devicePixelRatio || 1, cap) * sharp;
    /* On phones the atom takes the space between the top bar and the sign-up (as shares of the height). */
    room = W < H * 0.95 ? [72 / H, Math.max(200, section.querySelector('.join h2').getBoundingClientRect().top - box.getBoundingClientRect().top - 14) / H] : null;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
  };

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: 0, seen: 0 };
  const point2 = (e) => { const r = box.getBoundingClientRect(); pointer.tx = ((e.clientX - r.left) / W) * 2 - 1; pointer.ty = 1 - ((e.clientY - r.top) / H) * 2; pointer.seen = 1; };
  addEventListener('pointermove', point2, { passive: true });
  addEventListener('touchmove', (e) => point2(e.touches[0]), { passive: true });
  addEventListener('touchend', () => { pointer.seen = 0; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { pointer.seen = 0; });

  const copy = beats(section);
  const where = () => { const r = section.getBoundingClientRect(); return -r.top / Math.max(1, r.height - H); };
  let p = still ? 1 : where(), clock = 0, last = 0, raf = 0, slow = 0;

  function draw(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0);
    last = now; clock += dt;
    if (!still) { const to = where(); p += (to - p) * (1 - Math.exp(-dt * 6)); }
    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 8)); pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 8));
    pointer.on += (pointer.seen - pointer.on) * (1 - Math.exp(-dt * 4));
    copy.forEach((f) => f(p));

    const aspect = W / H, cam = camera(clamp(p), clock, aspect, room), f = 1 / Math.tan(FOV / 2), m = view(cam);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const shared = (prog) => {
      gl.useProgram(prog.id);
      gl.uniformMatrix4fv(prog.u.uView, false, m);
      gl.uniform4f(prog.u.uProj, f / aspect, f, cam.shift[0], cam.shift[1]);
      gl.uniform3f(prog.u.uPointer, pointer.x, pointer.y, 0.75 * pointer.on);
      gl.uniform1f(prog.u.uAspect, aspect);
      gl.uniform1f(prog.u.uPx, (2 * Math.tan(FOV / 2)) / canvas.height);
      gl.uniform1f(prog.u.uTime, clock);
      gl.uniform1f(prog.u.uFog, 0.03 * (1 - cam.end));
    };
    shared(line);
    gl.uniform1f(line.u.uLoose, mix(1, 0.42, cam.end));
    gl.bindVertexArray(lines);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2, count);
    shared(dots);
    gl.uniform3f(dots.u.uCam, ...cam.eye);
    gl.uniform1f(dots.u.uEnd, cam.end);
    gl.uniform1f(dots.u.uMax, canvas.height * 0.4);
    gl.bindVertexArray(dots.vao);
    gl.drawArrays(gl.POINTS, 0, 4 + DUST);
    canvas.dataset.frames = +(canvas.dataset.frames || 0) + 1;

    /* If frames keep coming slowly, draw a little less sharply. */
    slow = dt > 0.026 && dt < 0.1 ? slow + dt : Math.max(0, slow - dt * 0.5);
    if (slow > 1.2 && sharp > 0.65) { sharp -= 0.15; slow = 0; size(); }
  }
  const loop = (now) => { raf = requestAnimationFrame(loop); draw(now); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  /* Draw only while the section is on screen; with reduced motion, one still picture. */
  function look() {
    const r = section.getBoundingClientRect(), seen = r.top < innerHeight && r.bottom > 0 && !document.hidden;
    if (still) { if (seen) draw(performance.now()); return; }
    if (seen && !raf) { last = performance.now(); p = where(); raf = requestAnimationFrame(loop); } else if (!seen && raf) stop();
  }
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', () => { size(); look(); });
  document.addEventListener('visibilitychange', look);
  size(); copy.forEach((f) => f(p)); look();
}
