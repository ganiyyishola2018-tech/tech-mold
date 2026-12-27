/* The rings (index.html, #rings). Thirty-six moments from the ten projects turn on four rings around a seated
   designer. Scrolling brings the camera from high above the head down to the figure's side, inside the rings.
   The figure is baked by figure.mjs; its breathing and glances are made here. */
import * as T from 'three';
import moments from '../src/moments.json';

const N = 36, PER = 9, TAU = Math.PI * 2, ARC = 0.42, TALL = 0.29, STAND = 6.4, AZ = 0.74;
const LAID = [3.6, 4.86, 6.56, 8.86], SPEED = [0.05, -0.042, 0.036, -0.047];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

const NOISE = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}`;
/* One sky for everything: the ground and the dust fade into the same colours, so there is no horizon line. */
const SKY = NOISE + `
uniform float uTime, uDown; const vec3 BASE = vec3(.106,.059,.039);
vec3 sky(vec3 d){
  float f = max(0., dot(normalize(d.xz + 1e-5), vec2(${(-Math.sin(AZ)).toFixed(4)}, ${(-Math.cos(AZ)).toFixed(4)})));
  float band = exp(-pow((d.y - .05) * 2.6, 2.)), cloud = fbm(vec2(atan(d.x, d.z) * 2.2 + uTime * .006, d.y * 5. - uTime * .004));
  vec3 c = BASE + uDown * band * pow(f, 2.4) * (.55 + .9 * cloud) * vec3(.3,.135,.055);
  c += uDown * exp(-pow((d.y - .02) * 5., 2.)) * pow(f, 14.) * vec3(.3,.18,.085);
  return c;
}`;

async function figure(url) {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf), parts = {};
  for (let o = 0; o < buf.byteLength;) {
    const name = String.fromCharCode(...new Uint8Array(buf, o, 8)).replace(/\0/g, ''), nv = dv.getUint32(o + 8, true), ni = dv.getUint32(o + 12, true); o += 16;
    const g = new T.BufferGeometry(), q = new Uint16Array(buf, o, nv * 3), p = new Float32Array(nv * 3); o += nv * 6;
    for (let i = 0; i < p.length; i++) p[i] = (q[i] / 65535) * 3 - 1;
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(buf, o, ni), 1)); g.computeVertexNormals();
    o += ni * 2; o += (4 - (o % 4)) % 4; parts[name] = g;
  }
  return parts;
}

export async function start(section, work) {
  const view = section.querySelector('.rgview'), canvas = view.querySelector('canvas'), card = view.querySelector('.rgcard'), box = section.querySelector('dialog');
  const still = false, lite = false, wake = () => {}, pausing = () => {};
  if (still) section.classList.add('calm');
  const about = Object.fromEntries(work.map((w) => [w[0], w]));
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'default' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const load = new T.TextureLoader();
  const [parts, atlas, logo] = await Promise.all([figure('./rings/figure.bin'), load.loadAsync(`./rings/atlas${lite ? '-small' : ''}.webp`), load.loadAsync('./logo.png')]);
  atlas.anisotropy = lite ? 4 : 8; logo.colorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(40, 1, 0.1, 90), time = { value: 0 }, down = { value: 0 }, wave = { value: 1 };

  /* sky */
  const dome = new T.Mesh(new T.SphereGeometry(60, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uTime: time, uDown: down },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+cameraPosition,1.);}',
    fragmentShader: `varying vec3 vD;${SKY}void main(){vec3 d=normalize(vD);float s=step(.9985,hash(floor(d.xz/(1.2+d.y)*260.)))*smoothstep(.12,.6,d.y)*uDown;gl_FragColor=vec4(sky(d)+s*vec3(.35,.28,.2)+(hash(gl_FragCoord.xy)-.5)/200.,1.);}` }));
  dome.frustumCulled = false; dome.renderOrder = -2; scene.add(dome);

  /* the mountain: a flat top that breaks into ridges and falls away */
  const fract = (x) => x - Math.floor(x), h2 = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = fract(x), v = fract(y), s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return mix(mix(h2(i, j), h2(i + 1, j), s), mix(h2(i, j + 1), h2(i + 1, j + 1), s), t); };
  const height = (x, z) => {
    const r = Math.hypot(x, z), out = ease(1, 4.5, r); let a = 1, f = 0.55, s = 0;
    for (let i = 0; i < 5; i++) { s += a * (1 - Math.abs(vn(x * f + 9, z * f + 3) * 2 - 1)); a *= 0.5; f *= 2.1; }
    return -0.3 * Math.pow(Math.max(0, r - 1.1), 1.22) + out * (s - 1.25) * 1.15 + (vn(x * 7, z * 7) - 0.5) * 0.035 * ease(0.2, 1, r);
  };
  const rings = lite ? 70 : 110, spokes = lite ? 110 : 180, pos = [], ind = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= spokes; j++) { const r = 22 * Math.pow(i / rings, 1.7), a = (j / spokes) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, height(x, z), z); }
  for (let i = 0; i < rings; i++) for (let j = 0; j < spokes; j++) { const a = i * (spokes + 1) + j, b = a + spokes + 1; ind.push(a, a + 1, b, a + 1, b + 1, b); }
  const land = new T.BufferGeometry(); land.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); land.setIndex(ind); land.computeVertexNormals();
  scene.add(new T.Mesh(land, new T.ShaderMaterial({ uniforms: { uTime: time, uDown: down, uWave: wave },
    vertexShader: 'varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vP,vN;uniform float uWave;${SKY}void main(){
      float r=length(vP.xz),g=fbm(vP.xz*3.),g2=noise(vP.xz*23.+vP.y*9.);vec3 n=normalize(vN+vec3(g-.5,0.,g2-.5)*.7),L=normalize(vec3(${(-Math.sin(AZ)).toFixed(3)},.36,${(-Math.cos(AZ)).toFixed(3)}));
      vec3 v=normalize(vP-cameraPosition);float k=max(0.,dot(n,L)),up=max(0.,n.y);
      vec3 c=vec3(.052,.034,.027)*(.6+up*.6+g*.7)+k*uDown*vec3(.33,.17,.085)*(.5+g2*.6)+(1.-uDown)*up*vec3(.05,.033,.024)*(1.2-r*.09);
      c*=1.-.62*exp(-r*r*3.2);
      float w=0.;for(float i=0.;i<3.;i++){float q=fract(uTime*.075+i/3.),d=(r-.5-q*10.5)*1.9;w+=exp(-d*d)*(1.-q)*smoothstep(0.,.08,q);}
      c+=w*uWave*vec3(.36,.17,.06)*(.55+.45*g);
      float far=max(smoothstep(6.5,17.,r),smoothstep(9.,19.,distance(vP,cameraPosition))*uDown);
      gl_FragColor=vec4(mix(c,sky(v),far),1.);}` })));

  /* the designer */
  const mat = (color, roughness, more) => new T.MeshStandardMaterial({ color, roughness, ...more });
  const add = (g, m, to) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const person = new T.Group(), body = new T.Group(), head = new T.Group(), PIVOT = 1.24; scene.add(person); person.add(body, head); head.position.y = PIVOT; head.rotation.order = 'YXZ';
  const green = mat('#14733a', 0.86), clay = mat('#a8623f', 0.72), dark = mat('#1d1410', 0.4);
  add(parts.hoodie, green, body); add(parts.hands, clay, person); add(parts.trousers, mat('#4a382d', 0.92), person); add(parts.shoes, mat('#e4d8c3', 0.7), person); add(parts.soles, mat('#c9b99c', 0.8), person);
  for (const g of [parts.face, parts.hair]) g.translate(0, -PIVOT, 0);
  add(parts.face, clay, head); add(parts.hair, mat('#1b120e', 0.95), head); add(parts.hood, green, body);
  const metal = mat('#d9ab54', 0.3, { metalness: 0.7 });
  for (const s of [-1, 1]) {
    const eye = add(new T.SphereGeometry(0.0125, 14, 10), dark, head); eye.position.set(s * 0.043, 1.415 - PIVOT, 0.176);
    const rim = add(new T.TorusGeometry(0.034, 0.0032, 8, 30), metal, head); rim.position.set(s * 0.043, 1.413 - PIVOT, 0.199); rim.rotation.y = s * 0.16;
  }
  /* headphones */
  const cream = mat('#efe4d2', 0.55), band = add(new T.TorusGeometry(0.126, 0.011, 10, 40, Math.PI), cream, head); band.position.set(0, 1.435 - PIVOT, 0.045); band.scale.set(1, 1.09, 1.5);
  for (const s of [-1, 1]) { const cup = add(new T.SphereGeometry(1, 20, 14), cream, head); cup.position.set(s * 0.116, 1.41 - PIVOT, 0.05); cup.scale.set(0.024, 0.045, 0.04); const pad = add(new T.TorusGeometry(0.03, 0.012, 8, 24), dark, head); pad.position.set(s * 0.101, 1.41 - PIVOT, 0.05); pad.rotation.y = Math.PI / 2; }
  const bridge = add(new T.CylinderGeometry(0.003, 0.003, 0.02, 6), metal, head); bridge.position.set(0, 1.417 - PIVOT, 0.206); bridge.rotation.z = Math.PI / 2;
  const cord = new T.CylinderGeometry(0.0055, 0.0055, 0.15, 6); for (const s of [-1, 1]) { const c = add(cord, mat('#efe6d6', 0.8), body); c.position.set(s * 0.045, 1.07, 0.142); c.rotation.set(-0.16, 0, s * 0.07); }
  /* laptop */
  const lap = new T.Group(); lap.position.set(0, 0.712, 0.415); person.add(lap);
  const shell = mat('#b9aa97', 0.38, { metalness: 0.5 }), slab = (w, h, d) => new T.BoxGeometry(w, h, d);
  add(slab(0.36, 0.014, 0.25), shell, lap); add(slab(0.32, 0.002, 0.11), dark, lap).position.set(0, 0.008, 0.045);
  const lid = new T.Group(); lid.position.set(0, 0.006, 0.125); lid.rotation.x = 0.32; lap.add(lid);
  add(slab(0.36, 0.24, 0.009), shell, lid).position.y = 0.12;
  const glow = new T.Mesh(new T.PlaneGeometry(0.335, 0.212), new T.MeshBasicMaterial({ color: '#ffe3b8' })); glow.position.set(0, 0.122, -0.0055); glow.rotation.y = Math.PI; lid.add(glow);
  const mark = new T.Mesh(new T.PlaneGeometry(0.075, 0.06), new T.MeshBasicMaterial({ map: logo, transparent: true })); mark.position.set(0, 0.125, 0.0056); lid.add(mark);
  /* the rock */
  const stone = new T.IcosahedronGeometry(0.42, lite ? 8 : 14), sp = stone.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), n = 1 + (vn(x * 5 + 4, z * 5 + y * 4) - 0.5) * 0.3 + (vn(x * 13 + y * 9, z * 13) - 0.5) * 0.1;
    sp.setXYZ(i, x * n * 0.98, Math.min(0.49 + (vn(x * 9, z * 9) - 0.5) * 0.02, y * n * 1.25 + 0.13), z * n * 0.8 - 0.05);
  }
  stone.computeVertexNormals(); add(stone, mat('#4a372d', 0.95), person);

  const back = new T.DirectionalLight('#ffb066', 5.2); back.position.set(-Math.sin(AZ) * 6, 3.6, -Math.cos(AZ) * 6);
  const key = new T.DirectionalLight('#ffd9b0', 2.1); key.position.set(-2.2, 5.5, 3.4); key.castShadow = true; key.shadow.mapSize.setScalar(1024); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.012; Object.assign(key.shadow.camera, { left: -1, right: 1, top: 1.1, bottom: -1.1, near: 2, far: 11 }); key.target.position.set(0, 0.8, 0.1);
  const screenLight = new T.PointLight('#ffdca8', 0.42, 2, 2); screenLight.position.set(0, 0.95, 0.46);
  const soft = new T.HemisphereLight('#ffd7ad', '#3a1c10', 0.55); scene.add(back, key, key.target, screenLight, soft);

  /* the screens: one curved card, drawn thirty-six times */
  const cardGeo = new T.InstancedBufferGeometry(), flat = new T.PlaneGeometry(1, 1, 14, 1); cardGeo.index = flat.index; cardGeo.setAttribute('position', flat.attributes.position);
  const slot = new Float32Array(N * 3), state = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); state.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < N; i++) slot.set([i >> 2, i & 3, i], i * 3);   // slot on the ring, ring, picture
  cardGeo.setAttribute('aSlot', new T.InstancedBufferAttribute(slot, 3)); cardGeo.setAttribute('aState', state); cardGeo.instanceCount = N;
  const ang = [0.2, 0.5, 0.05, 0.35], vel = [0, 0, 0, 0], ring = { value: ang.map(() => new T.Vector4()) }, tilt = { value: 0 };
  const screens = new T.Mesh(cardGeo, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { uRing: ring, uTilt: tilt, uMap: { value: atlas } },
    vertexShader: `attribute vec3 aSlot,aState;uniform vec4 uRing[4];uniform float uTilt;varying vec2 vUv;varying vec3 vS;varying float vPic;
      void main(){vec4 q=uRing[int(aSlot.y)];float s=1.+aState.z*.06,a=q.x+aSlot.x*${(TAU / PER).toFixed(6)}+position.x*${ARC}*s,h=q.y*${TALL}*s,v=position.y*h;
      float r=q.y+v*cos(uTilt)-aState.z*.12*sin(uTilt),y=q.z+v*sin(uTilt)+aState.z*.12*cos(uTilt)-(1.-aState.x)*2.2;
      vUv=position.xy+.5;vS=aState;vPic=aSlot.z;gl_Position=projectionMatrix*viewMatrix*vec4(sin(a)*r,y,-cos(a)*r,1.);}`,
    fragmentShader: `uniform sampler2D uMap;varying vec2 vUv;varying vec3 vS;varying float vPic;
      void main(){vec2 p=(vUv-.5)*vec2(1.448,1.),b=vec2(.724,.5)-.05;float d=length(max(abs(p)-b,0.))-.05,e=max(fwidth(d),.0004),a=(1.-smoothstep(-e,e,d))*vS.x*smoothstep(1.,2.6,1./gl_FragCoord.w);if(a<.02)discard;
      vec2 t=clamp(vUv,.004,.996),n=vec2(floor(vPic+.5)),c=vec2(mod(n.x,6.),5.-floor((n.x+.5)/6.));vec3 k=texture2D(uMap,(c+t)/6.).rgb;
      k=mix(k,vec3(1.,.86,.66),smoothstep(-.012-e,-.006,d)*(.22+.6*vS.z));if(!gl_FrontFacing)k=k*.16+.03;
      gl_FragColor=vec4(mix(vec3(.075,.043,.03),k,vS.y),a);}` }));
  screens.frustumCulled = false; scene.add(screens);

  /* dust */
  const D = lite ? 160 : 420, dp = new Float32Array(D * 3); for (let i = 0; i < D * 3; i++) dp[i] = h2(i, 3.7);
  const dust = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dp, 3)), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uTime: time, uDown: down, uPx: { value: 1 } },
    vertexShader: `uniform float uTime,uPx,uDown;varying float vA;void main(){vec3 p=vec3(fract(position.x+uTime*.006),fract(position.y+uTime*.004+sin(uTime*.2+position.x*40.)*.004),fract(position.z+sin(uTime*.1+position.y*30.)*.01));
      p=(p-.5)*vec3(12.,6.,12.)+vec3(0.,2.6,0.);vec4 m=viewMatrix*vec4(p,1.);vA=(.35+.65*fract(position.x*91.))*smoothstep(.5,1.6,-m.z)*(.3+.7*uDown);gl_PointSize=min(9.,uPx*(.012+.02*fract(position.y*57.))/-m.z);gl_Position=projectionMatrix*m;}`,
    fragmentShader: 'varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.8,.5,.26)*vA*max(0.,1.-r)*.55,1.);}' }));
  dust.frustumCulled = false; scene.add(dust);

  /* ---------- Camera ---------- */
  let W = 1, H = 1, tall = false, sharp = 1, p = still ? 1 : 0;
  const eye = new T.Vector3(), aim = new T.Vector3(), lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const where = () => { const r = section.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - H)); };
  function pose() {
    const s = ease(0.1, 0.8, p), k = Math.tan((camera.fov * Math.PI) / 360), asp = W / H;
    const high = tall ? (asp > 0.6 ? 12 : 10.35) / (k * asp) : Math.max(8.3 / k, 10.6 / (k * asp)), near = tall ? 6 : 4.3;
    const el = mix(Math.PI / 2, 0.13, Math.pow(s, 1.6)) + lean.y * 0.05 * s, az = AZ * ease(0.1, 0.7, p) + lean.x * mix(0.03, 0.12, s), d = Math.exp(mix(Math.log(high), Math.log(near), s));
    aim.set(0, mix(0.6, tall ? 1.15 : 1.22, s), 0);
    eye.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(aim);
    camera.position.copy(eye); camera.up.set(-Math.sin(az) * Math.sin(el), Math.cos(el), -Math.cos(az) * Math.sin(el)); camera.lookAt(aim);
    camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] = tall ? 0 : -0.2 * s; camera.projectionMatrix.elements[9] = tall ? mix(-0.02, -0.04, s) : 0; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
    down.value = ease(0.25, 0.85, p); wave.value = 1 - 0.7 * s;
    const st = ease(0.36, 0.8, p); tilt.value = (st * Math.PI) / 2;
    ring.value.forEach((q, i) => q.set(ang[i], mix(LAID[i], STAND, st), mix(0.55, 0.62 + i * 1.98, st), 0));
  }
  const spot = (i, u, v, to) => { const q = ring.value[i & 3], a = q.x + ((i >> 2) * TAU) / PER + u * ARC, r = q.y + v * q.y * TALL * Math.cos(tilt.value); return to.set(Math.sin(a) * r, q.z + v * q.y * TALL * Math.sin(tilt.value), -Math.cos(a) * r).project(camera); };
  function resize() {
    W = view.clientWidth; H = view.clientHeight; if (!W || !H) return;
    tall = W < H * 0.95; camera.aspect = W / H;
    renderer.setPixelRatio(devicePixelRatio); renderer.setSize(W, H, false); dust.material.uniforms.uPx.value = canvas.height * 1.4; wake();
  }

  /* ---------- Which screen is under the pointer ---------- */
  const EDGE = [[-0.5, -0.5], [0, -0.5], [0.5, -0.5], [0.5, 0.5], [0, 0.5], [-0.5, 0.5]], pt = new T.Vector3();
  function pick(x, y) {
    let best = -1, depth = 2;
    for (let i = 0; i < N; i++) {
      if (show[i] < 0.6) continue;
      const c = []; let z = 0, ok = true;
      for (const [u, v] of EDGE) { spot(i, u, v, pt); if (pt.z > 1 || pt.z < -1) { ok = false; break; } c.push([pt.x, pt.y]); z += pt.z / 6; }
      if (!ok || z > depth) continue;
      let into = false; for (let a = 0, b = 5; a < 6; b = a++) if (c[a][1] > y !== c[b][1] > y && x < ((c[b][0] - c[a][0]) * (y - c[a][1])) / (c[b][1] - c[a][1]) + c[a][0]) into = !into;
      if (into) { best = i; depth = z; }
    }
    return best;
  }

  /* ---------- State and pointer ---------- */
  const show = new Float32Array(N), light = new Float32Array(N).fill(1), rise = new Float32Array(N);
  let hover = -1, held = null, slow = 1, born = -1, seen = false, raf = 0, last = 0, clock = 0, look = { y: 0, x: 0, ty: 0, tx: 0, next: 3 }, drag = 0;
  const title = (i) => about[moments[i][0]][1], two = (i) => String(i + 1).padStart(2, '0');
  function over(i) {
    if (i === hover) return; hover = i; canvas.style.cursor = i >= 0 ? 'pointer' : '';
    card.toggleAttribute('data-on', i >= 0);
    if (i >= 0) card.innerHTML = `<i>${two(i)}</i><b>${title(i)}</b><small>${moments[i][2]}</small>`;
  }
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / W) * 2 - 1, 1 - ((e.clientY - r.top) / H) * 2, e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; const [x, y, px, py] = at(e), i = pick(x, y); over(-1); held = { i, px, py, far: 0, t: performance.now() }; if (i >= 0 && e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); wake(); });
  canvas.addEventListener('pointermove', (e) => {
    const [x, y, px, py] = at(e);
    if (e.pointerType === 'mouse') { lean.tx = x; lean.ty = y; }
    if (held) {
      const dx = px - held.px, dy = py - held.py; held.far += Math.hypot(dx, dy); held.px = px; held.py = py;
      if (held.i >= 0 && held.far > 6) {
        const k = held.i & 3; spot(held.i, 0, 0, pt); const ax = pt.x, ay = pt.y; ang[k] += 0.02; ring.value[k].x = ang[k]; spot(held.i, 0, 0, pt); ang[k] -= 0.02; ring.value[k].x = ang[k];
        const mx = ((pt.x - ax) * W) / 0.04, my = ((ay - pt.y) * H) / 0.04, turn = clamp((dx * mx + dy * my) / Math.max(4000, mx * mx + my * my), -0.3, 0.3);
        ang[k] += turn; const now = performance.now(), dt = Math.max(8, now - held.t) / 1000; held.t = now; vel[k] = mix(vel[k], clamp(turn / dt, -5, 5), 0.4); canvas.style.cursor = 'grabbing';
      }
      wake();
    } else if (e.pointerType === 'mouse') { over(pick(x, y)); card.style.translate = `${clamp(px + 18, 8, W - 290)}px ${clamp(py + 18, 8, H - 130)}px`; wake(); }
  });
  const free = (e, off) => { if (!held) return; const h = held; held = null; canvas.style.cursor = ''; if (performance.now() - h.t > 90 && h.i >= 0) vel[h.i & 3] = 0; if (!off && h.i >= 0 && h.far < 8) open(h.i); wake(); };
  canvas.addEventListener('pointerup', (e) => free(e, false)); canvas.addEventListener('pointercancel', (e) => free(e, true));
  canvas.addEventListener('pointerleave', () => { if (!held) over(-1); lean.tx = lean.ty = 0; });

  /* ---------- A case: the screen, its title and its line ---------- */
  const film = box.querySelector('video'), poster = box.querySelector('.rgshot'), q = (n) => box.querySelector(`[data-case=${n}]`);
  let now = 0;
  const small = lite || innerWidth <= 760;
  function fill(i) {
    now = (i + N) % N; const [id, t, line] = moments[now], w = about[id], wide = Math.max(22, Math.floor(q('text').clientWidth / (parseFloat(getComputedStyle(q('text')).fontSize) * 0.56))), c = now % 6, r = Math.floor(now / 6);
    q('no').textContent = `${two(now)} of ${N}`; q('kind').textContent = w[2];
    q('title').innerHTML = w[1].split(' ').map((x, k) => `<span class="wd" style="--i:${k}"><span>${x}</span></span>`).join(' ');
    q('text').innerHTML = [line + '.', ...w[3].match(new RegExp(`.{1,${wide}}(\\s|$)`, 'g'))].map((x, k) => `<span style="--i:${k}">${x}</span>`).join('');
    const link = q('link'); link.hidden = !w[4]; if (w[4]) link.href = `https://www.behance.net/gallery/${w[4]}`;
    poster.style.backgroundImage = `url(./rings/atlas${lite ? '-small' : ''}.webp)`; poster.style.backgroundPosition = `${c * 20}% ${r * 20}%`;
    box.removeAttribute('data-in'); void box.offsetWidth; box.toggleAttribute('data-in', true);
  }

  film.addEventListener('playing', () => film.toggleAttribute('data-on', true));
  function open(i) { over(-1); box.showModal(); fill(i); }
  
  box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { fill(now + (e.key === 'ArrowRight' ? 1 : -1)); e.preventDefault(); } e.stopPropagation(); });
  q('next').addEventListener('click', () => fill(now + 1)); q('prev').addEventListener('click', () => fill(now - 1)); q('close').addEventListener('click', () => box.close());
  q('pause').addEventListener('click', () => { if (film.paused) { film.play(); pausing(false); } else { film.pause(); pausing(true); } });
  section.querySelector('[data-look]').addEventListener('click', () => open(0));
  if (__DEV__) section.probe = () => ({ ang: [...ang], hover, slow, spots: [...Array(N).keys()].map((i) => { spot(i, 0, 0, pt); return [(pt.x + 1) / 2 * W, (1 - pt.y) / 2 * H, pt.z, pick(pt.x, pt.y) === i]; }) });

  /* ---------- Frames ---------- */
  const top = section.querySelector('[data-top]'), end = section.querySelector('[data-end]');
  const fade = (el, o) => { el.style.opacity = o.toFixed(3); el.style.visibility = o > 0.01 ? 'visible' : 'hidden'; };
  function draw(t) {
    const dt = 1 / 30; clock += dt; time.value = clock;
    if (born < 0) born = still ? -9 : clock;
    p = api.p;
    lean.x += (lean.tx - lean.x) * (1 - Math.exp(-dt * 3)); lean.y += (lean.ty - lean.y) * (1 - Math.exp(-dt * 3));
    const age = clock - born, spin = still ? 0 : 2.6 * Math.exp(-age * 0.95);
    slow += ((hover >= 0 ? 0.06 : 1) - slow) * (1 - Math.exp(-dt * 5));
    for (let k = 0; k < 4; k++) { if (held && held.i >= 0 && (held.i & 3) === k) continue; vel[k] *= Math.exp(-dt * 1.5); ang[k] += ((still ? 0 : SPEED[k] * slow) + Math.sign(SPEED[k]) * spin + vel[k]) * dt; }
    pose();
    for (let i = 0; i < N; i++) {
      show[i] = still ? 1 : ease(0, 1, (age - 0.1 - (i & 3) * 0.3 - (i >> 2) * 0.1) / 1.4);
      light[i] += ((hover < 0 || hover === i ? 1 : 0.28) - light[i]) * (1 - Math.exp(-dt * 8)); rise[i] += ((hover === i ? 1 : 0) - rise[i]) * (1 - Math.exp(-dt * 9));
      state.setXYZ(i, show[i], light[i] * mix(0.86, 1, down.value), rise[i]);
    }
    state.needsUpdate = true;
    /* breathing, and a glance to the side now and then */
    if (!still) {
      const b = Math.sin(clock * 1.55); body.scale.set(1 + b * 0.004, 1 + b * 0.0045, 1 + b * 0.012); head.position.y = PIVOT + b * 0.0042;
      if (clock > look.next) { const away = Math.abs(look.ty) < 0.1; look.ty = away ? (h2(clock, 1) > 0.42 ? 1 : -1) * (0.35 + h2(clock, 2) * 0.45) : 0; look.tx = away ? -0.1 - h2(clock, 5) * 0.12 : 0.13; look.next = clock + (away ? 1.6 + h2(clock, 3) * 1.6 : 3.5 + h2(clock, 4) * 4); }
      look.y += (look.ty - look.y) * (1 - Math.exp(-dt * 2.6)); look.x += (look.tx - look.x) * (1 - Math.exp(-dt * 2.6));
    }
    head.rotation.set(look.x + Math.sin(clock * 0.5) * 0.012, look.y, look.y * -0.06);
    fade(top, still ? 0 : 1 - ease(0.05, 0.2, p)); 
    if (+(canvas.dataset.frames || 0) >= 0) renderer.shadowMap.needsUpdate = true;
    if (!api.render) return; renderer.render(scene, camera); canvas.dataset.frames = +(canvas.dataset.frames || 0) + 1; canvas.dataset.p = p.toFixed(3);
  }
  resize(); pose(); await renderer.compileAsync(scene, camera); view.toggleAttribute('data-ready', true);
  const api = { p: 0, render: false, draw, pick, over, open, fill, box, card, ang, vel, now: () => now, spot: (i) => { spot(i, 0, 0, pt); return [((pt.x + 1) / 2) * W, ((1 - pt.y) / 2) * H, pt.z, pick(pt.x, pt.y) === i]; }, pickAt: (x, y) => pick((x / W) * 2 - 1, 1 - (y / H) * 2), hold: (i) => { held = i < 0 ? null : { i }; },
    turn(i, dx) { const k = i & 3; spot(i, 0, 0, pt); const ax = pt.x; ang[k] += 0.02; ring.value[k].x = ang[k]; spot(i, 0, 0, pt); ang[k] -= 0.02; ring.value[k].x = ang[k]; const m = ((pt.x - ax) * W) / 0.04, a = dx / m; ang[k] += a; return a; } };
  return api;
}

/* ---------- The film: what the cursor does, and when ---------- */
const work = window.WORK, api = await start(document.getElementById('rings'), work), $ = (q) => document.querySelector(q), W = innerWidth, H = innerHeight, tall = W < H;
const cur = $('#cur'), flat = $('#flat'), all = $('#all'), shot = document.createElement('img'), COUNT = { atelier: 307, camera: 135, film: 158, fitness: 135, green: 219, homii: 174, identra: 180, moldpay: 195, ride: 136, solar: 165 };
$('.rgshot video').replaceWith(shot); shot.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
flat.innerHTML = '<h3>All works</h3><div>' + moments.map((m, i) => `<i style="background-position:${(i % 6) * 20}% ${Math.floor(i / 6) * 20}%"></i>`).join('') + '</div>'; const tiles = [...flat.querySelectorAll('i')];
const seen = new WeakMap(); let T0 = 0, at = [W * 0.86, H * 0.9], from = at, opened = -9, closed = -9, goal = null, drag = -1, sp = 0, shown = '';
const top2 = () => { cur.hidePopover(); cur.showPopover(); }; cur.showPopover();
const best = (x, y, not = -1) => { let b = -1, d = 1e9; for (let i = 0; i < 36; i++) { if (not >= 0 && (moments[i][0] === moments[not][0])) continue; const s = api.spot(i), e = Math.hypot(s[0] - x, s[1] - y); if (s[3] && e < d) { d = e; b = i; } } return b; };
const mid = (q) => { const r = $(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2 - 3]; };
const once = {}, go = (n, t) => T0 >= t && !once[n] && (once[n] = true), press = (t) => Math.max(0, 1 - Math.abs(T0 - t) / 0.16);
/* [start, end, where to]: a move begins from wherever the cursor is */
const A = tall ? [W * 0.5, H * 0.3] : [W * 0.2, H * 0.62], B = tall ? [W * 0.72, H * 0.2] : [W * 0.62, H * 0.3], Cc = tall ? [W * 0.45, H * 0.3] : [W * 0.34, H * 0.55]; let a = -1, b = -1, c = -1;
const moves = [[10.1, 11.2, () => api.spot(a).slice(0, 2)], [12.6, 13.1, () => api.spot(b).slice(0, 2)], [13.2, 14, () => [grab[0] - W * (tall ? 0.42 : 0.34), grab[1] + H * 0.02]], [15.5, 16.3, () => api.spot(c).slice(0, 2)], [18, 18.8, () => mid('[data-case=next]')], [23.4, 24.1, () => mid('[data-case=close]')], [24.9, 25.6, () => mid('#all')]]; let grab = at, mv = -1;
const CL = [16.9, 19.1, 21.4, 24.3, 25.9], GRID = 26, END = 30.6;
window.LEN = END;
window.step = async (n, render) => {
  T0 = n / 30; const t = T0; api.p = ((x) => { x = clamp(x); return x * x * (3 - 2 * x) * 0.6 + x * 0.4; })((t - 4.3) / 5.7); api.render = render && !(api.box.open && t - opened > 0.6 && t < CL[3]) && t < GRID + 1.4;
  if (go('a', 10.1)) a = best(...A); if (go('b', 12.6)) b = best(...B, a); if (go('c', 15.5)) c = best(...Cc, a);
  const m = moves.findLastIndex((v) => t >= v[0]); if (m !== mv) { mv = m; from = [...at]; if (m === 2) { grab = [...at]; drag = b; } }
  if (m >= 0 && !(m === 3 && api.box.open)) { const [t0, t1, to] = moves[m], s = ease(t0, t1, t), g = to(); const nx = [mix(from[0], g[0], s), mix(from[1], g[1], s)]; if (drag >= 0 && m === 2 && t < 13.95) { api.hold(drag); const w = api.turn(drag, nx[0] - at[0]); if (Math.abs(w) > 0.004) sp = w * 30; } at = nx; }
  if (drag >= 0 && t >= 13.95) { api.hold(-1); api.vel[drag & 3] = sp * 1.2; drag = -1; }
  const on = clamp((t - 10) / 0.35) * clamp((GRID + 0.3 - t) / 0.3), hv = on > 0.5 && drag < 0 && !api.box.open && t < 24.6 && !(t > 14 && t < 15.4) ? api.pickAt(...at) : -1; api.over(hv);
  api.card.style.translate = `${clamp(at[0] + 18, 8, W - 290)}px ${clamp(at[1] + 18, 8, H - 130)}px`;
  if (go('open', CL[0])) { api.open(c); opened = t; top2(); } if (go('n1', CL[1])) { api.fill(api.now() + 1); shown = ''; opened = t; } if (go('n2', CL[2])) { api.fill(api.now() + 1); opened = t; }
  if (go('close', CL[3])) closed = t; if (closed > 0 && t > closed + 0.4 && api.box.open) api.box.close();
  if (api.box.open) { const o = clamp((t - CL[0]) / 0.35) * (closed > 0 ? 1 - clamp((t - closed) / 0.35) : 1); api.box.style.setProperty('--o', o); api.box.style.opacity = closed > 0 ? o : 1; const [id, mt] = moments[api.now()], f = Math.floor((mt + t - opened) * 15) % COUNT[id]; shot.src = `/rf/clips/${id}/${String(f + 1).padStart(3, '0')}.jpg`; if (render) await shot.decode(); }
  const down = drag >= 0 ? 1 : Math.max(...CL.map(press)); cur.style.transform = `translate(${at[0]}px,${at[1]}px) scale(${1 - 0.3 * down})`; cur.style.opacity = on;
  for (const [q, k] of [['next', 1], ['next', 2], ['close', 3]]) if (k !== 1) $(`[data-case=${q}]`).toggleAttribute('data-down', q === 'next' && (press(CL[1]) > 0.1 || press(CL[2]) > 0.1));
  all.style.opacity = clamp((t - 9.6) / 0.6) * clamp((GRID + 0.4 - t) / 0.4);
  /* the same thirty-six, flat */
  const g = t >= GRID - 0.1; flat.style.display = g ? 'grid' : 'none'; if (g) { flat.style.background = `rgba(27,15,10,${ease(GRID - 0.1, GRID + 1, t)})`; flat.querySelector('h3').style.opacity = ease(GRID + 0.2, GRID + 0.8, t); tiles.forEach((e, i) => { const k = ease(0, 1, (t - GRID - 0.03 * ((i * 7) % 36)) / 0.7); e.style.opacity = k; e.style.transform = `translateY(${(1 - k) * 40}px) scale(${0.9 + 0.1 * k})`; }); }
  api.draw(0); $('.rgtop h2').style.cssText = `opacity:${ease(1.2, 2.3, t)};transform:translateY(${(1 - ease(1, 2.4, t)) * 24}px)`;
  $('#veil').style.opacity = ease(END - 0.75, END - 0.05, t);
  for (const x of document.getAnimations()) { if (!seen.has(x)) { seen.set(x, t); x.pause(); } const d = (t - seen.get(x)) * 1000, e = x.effect.getComputedTiming().endTime; d >= e ? x.finish() : (x.currentTime = d); }
};
await document.fonts.load('300 40px "Archivo Variable"').catch(() => 0); await document.fonts.ready; window.ok = true;
