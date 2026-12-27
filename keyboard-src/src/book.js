/* Selected work as a book (index.html, #work). A black hardcover on a lamp-lit oak desk: open it, turn the
   pages by click, drag or arrow key, and each page plays its project. Everything on the desk is made here. */
import * as T from 'three';

const W = 1.6, H = 1, LEAVES = 6, BLOCK = 0.085, BOARD = 0.02, LAST = LEAVES + 1;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const PAPER = '#f1e7d6', INK = '#2b1810', CLAY = '#9c3f22', GREEN = '#138c3f', GOLD = '#dba53f';

/* ---------- Pages: one sheet bent along its width, picture on both sides ---------- */
const PAGE_V = `
uniform float uT, uLead, uPeel, uYr, uYl; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main() {
  vUv = uv; float s = uv.x * ${W.toFixed(2)}, lift = sin(uT * 3.14159);
  float t = uT + (.5 - uv.y) * .07 * uLead * lift;
  float a = 3.14159 * clamp(t - .15 * uLead * lift, 0., 1.), e = 3.14159 * clamp(t + .15 * uLead * lift, 0., 1.);
  float b = (e - a) / ${W.toFixed(2)}, f = a + b * s;
  vec2 p = abs(b) < .002 ? s * vec2(cos(a), sin(a)) : vec2(sin(f) - sin(a), cos(a) - cos(f)) / b;
  float q = max(0., uv.x + (1. - uv.y) * .55 - 1.12) * uPeel, dir = uT < .5 ? 1. : -1.;
  p.y += q * q * 1.5; p.x -= dir * q * q * .7;
  f += dir * q * 1.9;
  vec3 w = vec3(p.x, p.y + mix(uYr, uYl, smoothstep(0., 1., uT)), (.5 - uv.y) * ${H.toFixed(2)});
  vN = vec3(-sin(f), cos(f), 0.); vP = w;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.);
}`;
const PAGE_F = `
uniform sampler2D uA, uB, uAv, uBv; uniform vec4 uFitA, uFitB; uniform vec2 uMixV; uniform float uRest, uEdge, uDark;
varying vec2 vUv; varying vec3 vN; varying vec3 vP;
vec3 pic(sampler2D m, vec2 uv, vec2 fit) { return texture2D(m, (uv - .5) * fit + .5).rgb; }
void main() {
  bool front = gl_FrontFacing; vec2 uv = front ? vUv : vec2(1. - vUv.x, vUv.y);
  vec4 fit = front ? uFitA : uFitB; float full = fit.x < 0. ? 1. : 0.;
  vec2 m = vec2(.016, .0256), i = (uv - m) / (1. - 2. * m);
  vec3 c = vec3(.945, .906, .839);
  if (full > .5) c = front ? texture2D(uA, uv).rgb : texture2D(uB, uv).rgb;
  else if (i.x > 0. && i.x < 1. && i.y > 0. && i.y < 1.)
    c = front ? mix(pic(uA, i, fit.xy), pic(uAv, i, fit.zw), uMixV.x) : mix(pic(uB, i, fit.xy), pic(uBv, i, fit.zw), uMixV.y);
  vec3 n = front ? vN : -vN;
  float light = .46 + .54 * clamp(dot(n, normalize(vec3(-.18, 1., -.12))) * 1.03, 0., 1.);
  light *= 1. - .42 * exp(-vUv.x * 26.) - .1 * exp(-vUv.x * 6.);
  light *= 1. - .16 * smoothstep(.7, 2., length(vP.xz - vec2(-.1, -.2)));
  float x = vP.x * sign(uEdge);
  light *= 1. - uRest * uDark * .5 * (1. - smoothstep(abs(uEdge) - .22, abs(uEdge) + .12, x)) * step(0., x);
  gl_FragColor = vec4(c * light, 1.);
}`;

function draw(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  return c;
}
const canvasMap = (c, srgb = true) => { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
function random(seed) { return () => ((seed = (seed * 16807) % 2147483647) / 2147483647); }

/* ---------- The desk and what lies on it ---------- */
function oak(size) {
  const r = random(11);
  return draw(size, size, (g) => {
    g.fillStyle = '#1c120c'; g.fillRect(0, 0, size, size);
    for (let i = 0; i < size * 1.7; i++) {
      const y = r() * size, x = r() * size, l = size * (0.1 + r() * 0.5), v = r();
      g.strokeStyle = v > 0.6 ? `rgba(92,58,36,${0.05 + r() * 0.16})` : `rgba(4,2,1,${0.12 + r() * 0.35})`;
      g.lineWidth = 0.5 + r() * 1.8;
      for (const dx of [0, -size]) { g.beginPath(); g.moveTo(x + dx, y); g.bezierCurveTo(x + dx + l * 0.3, y + (r() - 0.5) * 5, x + dx + l * 0.7, y + (r() - 0.5) * 5, x + dx + l, y); g.stroke(); }
    }
  });
}
function props(scene, logo, lite) {
  const seg = lite ? 28 : 56, add = (geo, mat, x = 0, y = 0, z = 0, to = scene) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const std = (color, roughness, more) => new T.MeshStandardMaterial({ color, roughness, ...more });
  const lathe = (pts) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);

  /* cappuccino */
  const cup = new T.Group(), china = std('#efe4d2', 0.22, { side: T.DoubleSide });
  cup.position.set(1.95, 0, -0.86); cup.rotation.y = -0.7; scene.add(cup);
  add(lathe([[0, 0.02], [0.2, 0.02], [0.24, 0.035], [0.4, 0.07], [0.42, 0.085], [0.4, 0.088], [0.22, 0.05], [0, 0.045]]), china, 0, 0, 0, cup);
  add(lathe([[0, 0.05], [0.12, 0.05], [0.13, 0.07], [0.2, 0.13], [0.25, 0.23], [0.27, 0.34], [0.262, 0.345], [0.24, 0.23], [0.19, 0.14], [0, 0.09]]), china, 0, 0, 0, cup);
  const ear = add(new T.TorusGeometry(0.085, 0.02, 12, 28, Math.PI * 1.25), china, 0.265, 0.225, 0, cup); ear.rotation.z = -Math.PI * 0.62;
  const art = canvasMap(draw(512, 512, (g) => {
    g.fillStyle = '#6d3a1b'; g.fillRect(0, 0, 512, 512);
    const ring = g.createRadialGradient(256, 256, 120, 256, 256, 250); ring.addColorStop(0, '#a5662f'); ring.addColorStop(0.8, '#8a4d22'); ring.addColorStop(1, '#4a240f'); g.fillStyle = ring; g.fillRect(0, 0, 512, 512);
    g.lineCap = 'round'; g.strokeStyle = '#f3e3c8';
    for (let i = 0; i < 6; i++) { const w = 150 - i * 21, y = 330 - i * 40; g.lineWidth = 19 - i * 1.6; g.beginPath(); g.moveTo(256 - w, y - 34 + i * 4); g.quadraticCurveTo(256 - w * 0.5, y + 34, 256, y + 6); g.quadraticCurveTo(256 + w * 0.5, y + 34, 256 + w, y - 34 + i * 4); g.stroke(); }
    g.lineWidth = 9; g.beginPath(); g.moveTo(256, 90); g.lineTo(256, 410); g.stroke();
  }));
  const milk = add(new T.CircleGeometry(0.256, seg), std('#ffffff', 0.5, { map: art }), 0, 0.3, 0, cup); milk.rotation.x = -Math.PI / 2; milk.castShadow = false;

  /* pencil */
  const pen = new T.Group(); pen.position.set(1.05, 0.028, 0.82); pen.rotation.set(0, 0.16, 0); scene.add(pen);
  const rod = (r0, r1, l, mat, x, n = 6) => { const m = add(new T.CylinderGeometry(r0, r1, l, n), mat, x, 0, 0, pen); m.rotation.z = Math.PI / 2; };
  rod(0.028, 0.028, 0.92, std(GREEN, 0.4), 0); rod(0.029, 0.029, 0.06, std('#c9a45c', 0.3, { metalness: 0.8 }), 0.49, 20); rod(0.027, 0.027, 0.05, std('#b5563f', 0.9), 0.545, 20);
  rod(0.028, 0.008, 0.09, std('#d9b382', 0.8), -0.505, 6); rod(0.008, 0.001, 0.03, std('#1a1512', 0.5), -0.565, 8);

  /* business cards */
  const face = canvasMap(draw(700, 400, (g) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, 700, 400); g.drawImage(logo, 52, 52, 100, 80);
    g.fillStyle = INK; g.font = '300 66px "Archivo Variable", Archivo, sans-serif'; g.fillText('TECH MOLD', 50, 320); g.font = '400 27px "Inter Variable", Inter, sans-serif'; g.fillText('Brand, web and mobile design', 52, 360);
  }));
  const paper = std('#e6dac6', 0.85), top = std('#ffffff', 0.8, { map: face });
  const cards = new T.Group(); scene.add(cards);
  [[-0.62, 0.78, 0.32], [-0.54, 0.82, 0.12], [-0.57, 0.77, -0.12]].forEach(([x, z, r], i) => { const c = add(new T.BoxGeometry(0.56, 0.008, 0.32), [paper, paper, top, paper, paper, paper], x, 0.005 + i * 0.009, z, cards); c.rotation.y = r; });

  /* succulent */
  const pot = new T.Group(); pot.position.set(0.5, 0, -1.02); scene.add(pot);
  add(lathe([[0, 0], [0.17, 0], [0.2, 0.03], [0.235, 0.24], [0.225, 0.26], [0.2, 0.24], [0, 0.22]]), std(CLAY, 0.75), 0, 0, 0, pot);
  const geo = new T.SphereGeometry(1, 14, 10); geo.translate(0, 1, 0);
  const leaf = new T.InstancedMesh(geo, std('#ffffff', 0.55), 46), o = new T.Object3D(), col = new T.Color();
  for (let i = 0; i < 46; i++) {
    const k = i / 45, turn = i * 2.39996, open = mix(1.35, 0.12, Math.pow(k, 0.8)), size = mix(1, 0.45, k);
    o.position.set(Math.cos(turn) * 0.05 * (1 - k), 0.25 + k * 0.08, Math.sin(turn) * 0.05 * (1 - k));
    o.rotation.set(0, -turn, 0); o.rotateZ(-open); o.scale.set(0.022 * size + 0.006, 0.13 * size, 0.055 * size); o.updateMatrix();
    leaf.setMatrixAt(i, o.matrix); leaf.setColorAt(i, col.set('#2f7a4a').lerp(new T.Color('#9cc08a'), k * 0.8));
  }
  leaf.castShadow = leaf.receiveShadow = true; pot.add(leaf);

  /* steam */
  const steam = new T.Mesh(new T.PlaneGeometry(0.5, 0.9), new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;uniform float uTime;void main(){float y=vUv.y,a=0.;
      for(float i=0.;i<3.;i++){float x=.5+(i-1.)*.13+sin(y*(5.+i)-uTime*(.7+i*.13)+i*2.)*.1*y;a+=exp(-pow((vUv.x-x)/(.03+y*.07),2.))*(.6+.4*sin(y*7.-uTime*1.1+i));}
      gl_FragColor=vec4(1.,.9,.78,a*.075*smoothstep(0.,.15,y)*smoothstep(1.,.35,y));}`,
  }));
  steam.position.set(1.95, 0.75, -0.86); scene.add(steam);
  return { steam, pen, cards };
}

/* ---------- Start ---------- */
export async function start(section, work, { still, small }) {
  const view = section.querySelector('.bkview'), canvas = view.querySelector('canvas');
  const lite = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 820;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const logo = new Image(); logo.src = './logo.png';
  await Promise.all([logo.decode(), document.fonts.load('300 40px "Archivo Variable"').catch(() => 0), document.fonts.load('400 20px "Inter Variable"').catch(() => 0)]);
  const style = getComputedStyle(document.documentElement), DISPLAY = style.getPropertyValue('--font-display') || 'sans-serif', TEXT = style.getPropertyValue('--font-text') || 'sans-serif';

  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.3, 30);
  scene.background = new T.Color('#1b0f0a').convertSRGBToLinear(); scene.background = new T.Color('#1b0f0a');
  /* a dark room with one warm lamp, for the reflections in the lacquer and the cup */
  {
    const room = new T.Scene(), glow = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.background = new T.Color('#0d0705'); glow(3, 2, -2, 6, -5, '#ffbf7a', 7); glow(2, 5, 7, 3, 2, '#ff9a55', 1.2);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, 0.03).texture; pm.dispose(); scene.environmentIntensity = 0.3;
  }
  const lamp = new T.SpotLight('#ffd2a0', 92, 0, 0.47, 1, 2); lamp.position.set(-1.1, 5.4, -2.2); lamp.target.position.set(0.75, 0, -0.2);
  lamp.castShadow = true; lamp.shadow.mapSize.setScalar(lite ? 1024 : 2048); lamp.shadow.radius = 5; lamp.shadow.bias = -0.0006; lamp.shadow.camera.near = 2; lamp.shadow.camera.far = 10;
  scene.add(lamp, lamp.target, new T.HemisphereLight('#ffd9b0', '#2a120a', 0.6));

  const wood = canvasMap(oak(lite ? 1024 : 2048)); wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(3, 3);
  const desk = new T.Mesh(new T.PlaneGeometry(16, 16), new T.MeshPhysicalMaterial({ map: wood, color: '#9a8478', bumpMap: wood, bumpScale: 0.5, roughness: 0.6, specularIntensity: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.32 }));
  desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; scene.add(desk);
  scene.fog = new T.Fog('#1b0f0a', 7, 15);
  const { steam, pen, cards } = props(scene, logo, lite), penZ = pen.position.z;

  /* the hardcover */
  const book = new T.Group(); scene.add(book);
  const cloth = canvasMap(draw(256, 256, (g) => { const r = random(5); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? '#9a9a9a' : '#666'; g.fillRect(r() * 256, r() * 256, 2, 1); } }), false);
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping; cloth.repeat.set(4, 3);
  const black = new T.MeshStandardMaterial({ color: '#080606', roughness: 0.75, bumpMap: cloth, bumpScale: 0.5 });
  const front = new T.MeshStandardMaterial({ roughness: 0.75, bumpMap: cloth, bumpScale: 0.4, map: canvasMap(draw(1640, 1050, (g, w, h) => {
    g.fillStyle = '#080606'; g.fillRect(0, 0, w, h);
    g.drawImage(logo, 110, 105, 168, 134);
    g.fillStyle = '#e9c98a'; g.font = `300 236px ${DISPLAY}`; g.letterSpacing = '-12px'; g.fillText('TECH MOLD', 96, h - 200);
    g.letterSpacing = '0px'; g.font = `400 44px ${TEXT}`; g.fillText('Selected work', 108, h - 110); g.textAlign = 'right'; g.fillText('Ten projects', w - 108, h - 110);
  })) });
  const lining = new T.MeshStandardMaterial({ roughness: 0.9, map: canvasMap(draw(1640, 1050, (g, w, h) => {
    g.fillStyle = '#6b2a17'; g.fillRect(0, 0, w, h); g.fillStyle = '#7d3520';
    for (let y = 0; y < 7; y++) for (let x = 0; x < 11; x++) { g.beginPath(); g.roundRect(26 + x * 146, 20 + y * 146, 128, 128, 26); g.fill(); }
    g.fillStyle = '#8a3e27'; for (let y = 0; y < 7; y++) for (let x = 0; x < 11; x++) { g.beginPath(); g.roundRect(42 + x * 146, 28 + y * 146, 96, 96, 20); g.fill(); }
  })) });
  const board = (mats) => { const m = new T.Mesh(new T.BoxGeometry(W + 0.05, BOARD, H + 0.06), mats); m.position.set((W + 0.05) / 2, 0, 0); m.castShadow = m.receiveShadow = true; return m; };
  const cover = new T.Group(); cover.add(board([black, black, front, lining, black, black]));
  const back = board([black, black, lining, black, black, black]); back.position.y = BOARD / 2;
  const spine = new T.Mesh(new T.BoxGeometry(0.03, 1, H + 0.06), black); spine.castShadow = true;
  const edges = canvasMap(draw(16, 256, (g) => { const r = random(3); for (let y = 0; y < 256; y++) { const v = 200 + r() * 45; g.fillStyle = `rgb(${v},${v * 0.94},${v * 0.84})`; g.fillRect(0, y, 16, 1); } }));
  const side = new T.MeshStandardMaterial({ map: edges, roughness: 0.95 });
  const block = () => { const m = new T.Mesh(new T.BoxGeometry(W - 0.012, 1, H - 0.012), [side, side, lining, side, side, side]); m.castShadow = m.receiveShadow = true; book.add(m); return m; };
  const right = block(), left = block(); right.position.x = (W - 0.012) / 2; left.position.x = -(W - 0.012) / 2;
  book.add(cover, back, spine);

  /* pages drawn in type: contents, and the last page */
  const plain = (c) => { const t = new T.CanvasTexture(c); t.anisotropy = 8; return t; };
  const cols = [100, 830], rowY = 330, rowH = 122;
  let hot = -1;
  const contents = document.createElement('canvas'); contents.width = 1600; contents.height = 1000;
  const paintContents = () => {
    const g = contents.getContext('2d');
    g.fillStyle = PAPER; g.fillRect(0, 0, 1600, 1000); g.textBaseline = 'alphabetic';
    g.fillStyle = INK; g.font = `300 150px ${DISPLAY}`; g.letterSpacing = '-7px'; g.fillText('Contents', 92, 200);
    work.forEach(([, name, kind], i) => {
      const x = cols[i < 5 ? 0 : 1], y = rowY + (i % 5) * rowH, on = i === hot;
      g.fillStyle = '#2b181033'; g.fillRect(x, y - 14, 670, 2);
      g.letterSpacing = '0px'; g.fillStyle = CLAY; g.font = `400 32px ${TEXT}`; g.fillText(String(i + 1), x, y + 66);
      g.fillStyle = on ? CLAY : INK; g.letterSpacing = '-2.5px'; g.font = `300 ${lite ? 76 : 66}px ${DISPLAY}`; g.fillText(name, x + 62 + (on ? 14 : 0), y + 70);
      if (!lite) { g.letterSpacing = '0px'; g.fillStyle = '#6d5647'; g.font = `400 31px ${TEXT}`; g.textAlign = 'right'; g.fillText(kind, x + 670, y + 66); g.textAlign = 'left'; }
    });
  };
  paintContents();
  const contentsMap = plain(contents);
  const lastMap = plain(draw(1600, 1000, (g) => {
    g.fillStyle = PAPER; g.fillRect(0, 0, 1600, 1000); g.fillStyle = INK; g.font = `300 190px ${DISPLAY}`; g.letterSpacing = '-9px'; g.fillText('The next page', 92, 260); g.fillText('is yours', 92, 440);
    g.letterSpacing = '-1px'; g.fillStyle = GREEN; g.beginPath(); g.roundRect(100, 760, 480, 130, 30); g.fill(); g.fillStyle = '#fff'; g.font = `500 52px ${TEXT}`; g.fillText('Start a project', 158, 843);
  }));
  const blank = new T.DataTexture(new Uint8Array([241, 231, 214, 255]), 1, 1); blank.needsUpdate = true;

  const geo = new T.PlaneGeometry(1, 1, 48, 10);
  const leaves = Array.from({ length: LEAVES }, (_, i) => {
    const mat = new T.ShaderMaterial({ vertexShader: PAGE_V, fragmentShader: PAGE_F, side: T.DoubleSide, uniforms: {
      uT: { value: 0 }, uLead: { value: 1 }, uPeel: { value: 0 }, uYr: { value: 0 }, uYl: { value: 0 }, uA: { value: blank }, uB: { value: blank }, uAv: { value: blank }, uBv: { value: blank },
      uFitA: { value: new T.Vector4(1, 1, 1, 1) }, uFitB: { value: new T.Vector4(1, 1, 1, 1) }, uMixV: { value: new T.Vector2() }, uRest: { value: 0 }, uEdge: { value: 1 }, uDark: { value: 0 } } });
    const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false; book.add(mesh);
    return { mesh, u: mat.uniforms, t: 0, v: 0, goal: 0, wait: 0, lead: 1, peel: 0, drag: null };
  });
  leaves[0].u.uA.value = contentsMap; leaves[0].u.uFitA.value.x = -1;
  leaves[LEAVES - 1].u.uB.value = lastMap; leaves[LEAVES - 1].u.uFitB.value.x = -1;

  /* project i is on the back of leaf i/2 (left page) or the front of the next one (right page) */
  const FRAME = (W - 0.0512) / (H - 0.0512);
  const cases = work.map(([id], i) => {
    const l = leaves[i % 2 ? (i + 1) / 2 : i / 2], onBack = i % 2 === 0;
    const fit = (w, h, at) => { const a = w / h, f = l.u[onBack ? 'uFitB' : 'uFitA'].value, x = Math.min(1, FRAME / a), y = Math.min(1, a / FRAME); at ? (f.z = x, f.w = y) : (f.x = x, f.y = y); };
    return { id, spread: 2 + (i >> 1), side: i % 2, l, onBack, fit, mix: 0, ready: false, asked: false, video: null };
  });
  const picture = (c) => {
    if (c.asked) return;
    c.asked = true;
    new T.TextureLoader().load(`./img/${c.id}.webp`, (t) => { t.anisotropy = 8; c.l.u[c.onBack ? 'uB' : 'uA'].value = t; c.fit(t.image.width, t.image.height); wake(); });
  };
  const shelf = document.createElement('div'); shelf.className = 'sr'; shelf.setAttribute('aria-hidden', 'true'); view.append(shelf);
  const film = (c) => {
    if (c.video) return c.video;
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src: `./video/${small ? 'small/' : ''}${c.id}.mp4` });
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.tabIndex = -1;
    shelf.append(v); c.video = v;
    v.addEventListener('playing', () => {
      if (c.ready) return;
      const t = new T.VideoTexture(v); t.generateMipmaps = false; t.minFilter = T.LinearFilter;
      c.l.u[c.onBack ? 'uBv' : 'uAv'].value = t; c.fit(v.videoWidth, v.videoHeight, true); c.ready = true; wake();
    });
    return v;
  };

  /* ---------- State ---------- */
  let spread = 0, facing = 1, open = 0, openV = 0, focus = 0, enter = still ? 0 : 1, wide = true, frameH = 1, size = [1, 999], shadows = 3;
  let hover = null, keys = false, paused = still, seen = false, raf = 0, last = 0, clock = 0, awake = 0;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const caps = [...view.querySelectorAll('[data-cap]')], nav = view.querySelector('.bknav'), button = (n) => view.querySelector(`[data-go=${n}]`), pause = view.querySelector('[data-pause]');
  const caption = (el, i) => {
    const w = work[i];
    const text = w ? `<b>${w[1]}</b><i>${w[2]}</i><small>${w[3]}</small>${w[4] ? `<a class="line" href="https://www.behance.net/gallery/${w[4]}" target="_blank" rel="noopener">See it on Behance</a>` : ''}` : '';
    if (el.innerHTML !== text) el.innerHTML = text;
  };
  function show() {
    const on = spread > 0;
    view.toggleAttribute('data-open', on); view.dataset.spread = spread; view.dataset.side = facing;
    view.querySelector('.intro').inert = on; nav.inert = !on; view.querySelector('.bkcaps').inert = !on;
    const first = (spread - 2) * 2, some = spread > 1 && spread < LAST;
    if (wide) { caption(caps[0], some ? first : -1); caption(caps[1], some ? first + 1 : -1); } else { caption(caps[0], some ? first + facing : -1); caption(caps[1], -1); }
    if (spread === 1) caps[wide ? 1 : 0].innerHTML = `<small>Pick a project, or turn the page.${lite ? '' : ' Point at a page to play it.'}</small>`;
    if (spread === LAST) caps[0].innerHTML = '<a class="line" href="#start">Start a project</a>';
    button('next').setAttribute('aria-disabled', spread === LAST); button('contents').setAttribute('aria-disabled', spread === 1);
    cases.forEach((c) => { if (on) picture(c); });
    films();
  }
  /* A page plays while the pointer is over it. On touch, and when turning with the keys, the pages you face play. */
  function films() {
    const turning = leaves.some((l) => l.drag !== null || Math.abs(l.goal - l.t) > 0.2);
    cases.forEach((c, i) => {
      const here = spread === c.spread && seen && !document.hidden && !turning && open > 0.6;
      const facingIt = wide || facing === c.side;
      const play = here && (hover === i || (!paused && (lite || keys) && facingIt));
      if (here && (play || !lite)) film(c);
      if (!c.video) return;
      if (play && c.video.paused) c.video.play().catch(() => {}); else if (!play && !c.video.paused) c.video.pause();
      c.playing = play;
    });
  }
  function go(to, face = 0) {
    to = clamp(to, 0, LAST);
    const from = spread, a = Math.max(0, from - 1), b = Math.max(0, to - 1);
    spread = to; facing = to <= 1 ? 1 : to === LAST ? 0 : face;
    leaves.forEach((l, i) => {
      const goal = i < b ? 1 : 0;
      if (goal === l.goal && l.drag === null) return;
      l.goal = goal; l.lead = goal ? 1 : -1; l.drag = null; l.peel = 0;
      l.wait = Math.max(0, goal ? i - a : a - 1 - i) * 0.09 + (from === 0 && to > 1 ? 0.35 : 0);
      if (still) { l.t = goal; l.v = 0; l.wait = 0; }
    });
    if (still) { open = to ? 1 : 0; focus = facing ? 1 : -1; }
    hover = null; heat(-1); show(); wake();
  }
  function step(d) {
    if (wide) return go(spread + d, d > 0 ? 0 : 1);
    if (spread === 0) return d > 0 && go(1, 1);
    if (d > 0) return facing === 0 && spread < LAST ? go(spread, 1) : go(spread + 1, 0);
    return facing === 1 && spread > 1 ? go(spread, 0) : go(spread - 1, 1);
  }
  const heat = (i) => { if (i === hot) return; hot = i; paintContents(); contentsMap.needsUpdate = true; wake(); };

  /* ---------- Camera: over the desk while closed, close above the pages while open ---------- */
  const eye = new T.Vector3(), aim = new T.Vector3(), tmp = new T.Vector3();
  const pose = (o, f, lx, ly) => {
    const k = Math.tan((camera.fov * Math.PI) / 360), asp = camera.aspect;
    const closedD = Math.max(wide ? 2.95 / (k * asp) / 1.15 : 1.12 / (k * asp), wide ? 4.2 : 4), openD = Math.max((wide ? 1.76 : 0.87) / (k * asp), wide ? (size[1] < 420 ? 0.76 : 0.98) / k : 0.5 / k) + 0.1;
    const lift = mix(0.86, 1.2, o), d = mix(closedD, openD, o) * (1 + enter * 0.22);
    const turn = mix(wide ? -0.16 : -0.1, 0, o) + lx * mix(0.07, 0.045, o);
    aim.set(mix(wide ? 0.3 : W / 2, wide ? 0 : f * (W / 2), o), 0, mix(wide ? -0.12 : -0.95, wide ? 0.13 : 0.16, o));
    const el = lift + ly * 0.04 + enter * 0.12;
    eye.set(aim.x + Math.sin(turn) * Math.cos(el) * d, Math.sin(el) * d, aim.z + Math.cos(turn) * Math.cos(el) * d);
    camera.position.copy(eye); camera.lookAt(aim); camera.updateMatrixWorld();
  };
  function resize() {
    const w = view.clientWidth, h = view.clientHeight;
    if (!w || !h) return;
    size = [w, h]; wide = innerWidth > innerHeight; camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lite ? 1.5 : 1.75)); renderer.setSize(w, h, false);
    /* the captions stand right under the open book */
    const e = enter; enter = 0; pose(1, 0, 0, 0); enter = e;
    tmp.set(0, 0, H / 2 + 0.03).project(camera); view.style.setProperty('--under', `${Math.round((0.5 - tmp.y / 2) * h)}px`);
    tmp.set(-W, 0, H / 2).project(camera); view.style.setProperty('--edge', `${Math.max(20, Math.round((tmp.x / 2 + 0.5) * w))}px`);
    show(); wake();
  }

  /* ---------- Pointer ---------- */
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -0.08), hit = new T.Vector3(), ndc = new T.Vector2();
  const locate = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z, on: Math.abs(hit.z) < H / 2 + 0.05 && hit.x < W + 0.06 && hit.x > (spread ? -W - 0.06 : -0.05) } : { x: 0, z: 0, on: false };
  };
  const row = (p) => {
    if (spread !== 1 || p.x < 0) return -1;
    const x = (p.x / W) * 1600, y = (p.z / H + 0.5) * 1000, c = x > 790 ? 1 : 0, r = Math.floor((y - rowY + 14) / rowH);
    return r >= 0 && r < 5 && x > 60 ? c * 5 + r : -1;
  };
  let down = null;
  const moved = (e) => {
    const touch = e.pointerType !== 'mouse', p = locate(e);
    if (!touch) { mouse.tx = ndc.x; mouse.ty = ndc.y; }
    if (down) {
      const dx = e.clientX - down.cx, dy = e.clientY - down.cy;
      if (!down.leaf && !down.dead && Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) && spread > 0) {
        const fwd = dx < 0, i = fwd ? spread - 1 : spread - 2, can = wide ? (fwd ? down.x > 0 : down.x < 0) : (fwd ? facing === 1 : facing === 0);
        if (can && i >= 0 && i < LEAVES && !still) { down.leaf = leaves[i]; down.fwd = fwd; down.leaf.lead = fwd ? 1 : -1; down.leaf.wait = 0; canvas.setPointerCapture(e.pointerId); } else down.dead = true;
      }
      if (down.leaf) {
        const grip = Math.max(0.35, Math.abs(down.x)), x = clamp(((p.x - down.x) + (down.fwd ? grip : -grip)) / grip, -1, 1);
        down.leaf.drag = clamp(Math.acos(x) / Math.PI, 0.01, 0.99);
        down.speed = mix(down.speed, e.clientX - down.px, 0.5); down.px = e.clientX;
      }
      wake(); return;
    }
    if (touch) return;
    keys = false;
    const right = p.x > 0, i = p.on && spread > 1 && spread < LAST ? (spread - 2) * 2 + (right ? 1 : 0) : null;
    if (i !== hover) { hover = i; films(); }
    heat(p.on ? row(p) : -1);
    /* near the outer edge the corner peels */
    const near = p.on ? clamp((Math.abs(p.x) / W - 0.72) / 0.2) * clamp((p.z / H + 0.5) * 1.6 - 0.2) : 0;
    leaves.forEach((l, n) => { l.peelTo = spread > 0 && near > 0 && ((right && n === spread - 1) || (!right && n === spread - 2)) ? near : 0; });
    canvas.style.cursor = p.on ? (near > 0.3 && spread ? 'grab' : 'pointer') : '';
    wake();
  };
  canvas.addEventListener('pointerdown', (e) => { if (e.button) return; const p = locate(e); down = { ...p, cx: e.clientX, cy: e.clientY, px: e.clientX, speed: 0, leaf: null }; });
  addEventListener('pointermove', (e) => { if (down || (seen && e.target === canvas)) moved(e); else if (hover !== null) { hover = null; films(); } }, { passive: true });
  canvas.addEventListener('pointerleave', () => { if (down) return; hover = null; mouse.tx = mouse.ty = 0; leaves.forEach((l) => { l.peelTo = 0; }); heat(-1); films(); wake(); });
  const up = (e, cancelled) => {
    if (!down) return;
    const d = down, dx = e.clientX - d.cx; down = null;
    if (d.leaf) {
      const t = d.leaf.drag ?? 0, far = d.fwd ? t > 0.3 || d.speed < -5 : t < 0.7 || d.speed > 5;
      if (far && !cancelled) go(spread + (d.fwd ? 1 : -1), d.fwd ? 0 : 1); else { d.leaf.drag = null; d.leaf.lead *= -1; wake(); films(); }
      return;
    }
    if (cancelled) return;
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(e.clientY - d.cy)) return step(dx < 0 ? 1 : -1);
    if (Math.hypot(dx, e.clientY - d.cy) > 10 || !d.on) return;
    if (spread === 0) return go(1);
    const r = row(d);
    if (r >= 0) return go(cases[r].spread, cases[r].side);
    if (spread === LAST && d.x < 0 && d.x < -W * 0.55 && d.z > 0.2) return view.querySelector('.bkcaps a')?.click();
    if (wide) step(d.x > 0 ? 1 : -1); else step((ndc.x > -0.2) ? 1 : -1);
  };
  addEventListener('pointerup', (e) => up(e, false)); addEventListener('pointercancel', (e) => up(e, true));
  addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.('input,textarea,select')) return;
    const r = view.getBoundingClientRect(); if (r.top > innerHeight * 0.45 || r.bottom < innerHeight * 0.55 || !view.offsetHeight) return;
    if (!seen) { seen = true; wake(); }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { keys = true; step(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault(); } else if (e.key === 'Escape' && spread) go(0);
  });
  const actions = { open: () => go(1), prev: () => step(-1), next: () => step(1), contents: () => go(1), close: () => go(0) };
  Object.entries(actions).forEach(([n, f]) => button(n).addEventListener('click', () => { keys = true; f(); if (n === 'open') button('next').focus({ preventScroll: true }); if (n === 'close') button('open').focus({ preventScroll: true }); }));
  const label = () => { pause.textContent = paused ? 'Play' : 'Pause'; };
  pause.addEventListener('click', () => { paused = !paused; keys = true; label(); films(); wake(); }); label();

  /* ---------- Frames: only while something moves ---------- */
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; clock += dt;
    let busy = false;
    const spring = (o, x, v, goal, k) => { for (let h = dt; h > 0; h -= 0.008) { const e = Math.min(h, 0.008); o[v] += ((goal - o[x]) * k - o[v] * 2 * Math.sqrt(k)) * e; o[x] += o[v] * e; } if (Math.abs(goal - o[x]) < 0.0004 && Math.abs(o[v]) < 0.002) { o[x] = goal; o[v] = 0; } else busy = true; };
    const st = { open, openV }; spring(st, 'open', 'openV', spread ? 1 : 0, 26);
    if (st.open !== open) shadows = 2; open = clamp(st.open); openV = st.openV;
    const f = { focus, v: focusV }; spring(f, 'focus', 'v', facing ? 1 : -1, 30); focus = f.focus; focusV = f.v;
    enter += (0 - enter) * (1 - Math.exp(-dt * 1.8)); if (enter > 0.002) busy = true; else enter = 0;
    mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 4)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 4));
    if (Math.abs(mouse.tx - mouse.x) + Math.abs(mouse.ty - mouse.y) > 0.003) busy = true;

    let done = 0, turner = null, lift = 0;
    leaves.forEach((l) => {
      if (l.wait > 0) { l.wait -= dt; busy = true; }
      else { const goal = l.drag ?? l.goal; if (goal !== l.t || l.v) { spring(l, 't', 'v', goal, l.drag !== null ? 420 : 34); l.t = clamp(l.t); } }
      l.peel += ((l.goal === Math.round(l.t) ? l.peelTo || 0 : 0) - l.peel) * (1 - Math.exp(-dt * 9)); if (Math.abs((l.peelTo || 0) - l.peel) > 0.004) busy = true;
      done += l.t; const s = Math.sin(Math.PI * l.t); if (s > lift) { lift = s; turner = l; }
    });
    const q = done / LEAVES, o = smooth(open), rb = BLOCK * (1 - q * 0.92), lb = Math.max(0.0005, BLOCK * q * 0.92);
    right.scale.y = rb; right.position.y = BOARD + rb / 2; left.scale.y = lb; left.position.y = BOARD + lb / 2; left.visible = done > 0.4;
    if (lift > 0.01) shadows = Math.max(shadows, 1);
    cover.rotation.z = Math.PI * o; cover.position.y = mix(BOARD + BLOCK + 0.022 + BOARD / 2, BOARD / 2, smooth(clamp(o * 1.4 - 0.4))); cover.position.x = -0.01;
    const sh = mix(BLOCK + BOARD * 2 + 0.02, BOARD, o); spine.scale.y = sh; spine.position.set(-0.02, sh / 2, 0);
    leaves.forEach((l, i) => {
      l.u.uT.value = l.t; l.u.uLead.value = l.lead; l.u.uPeel.value = l.peel;
      l.u.uYr.value = BOARD + rb + (LEAVES - i) * 0.0028; l.u.uYl.value = BOARD + lb + (i + 1) * 0.0028;
      l.u.uRest.value = l === turner ? 0 : 1; l.u.uDark.value = lift; l.u.uEdge.value = turner ? W * Math.cos(Math.PI * turner.t) || 0.001 : 1;
      l.mesh.visible = open > 0.02 && (i === Math.round(done) || i === Math.round(done) - 1 || (l.t > 0.001 && l.t < 0.999) || i === Math.floor(done) || i === Math.ceil(done));
    });
    cases.forEach((c) => {
      const to = c.ready ? 1 : 0; if (c.mix !== to) { c.mix = Math.min(1, c.mix + dt * 4); busy = true; }
      c.l.u.uMixV.value[c.onBack ? 'y' : 'x'] = c.mix; if (c.playing) busy = true;
    });
    pose(o, focus, mouse.x, mouse.y);
    const warm = open < 0.5 && !still && !lite; steam.visible = !still; steam.material.uniforms.uTime.value = clock; steam.lookAt(eye.x, 0.75, eye.z); if (warm) busy = true;
    /* the pencil and the cards make room for the captions */
    pen.position.z = penZ + o * 1.6; cards.position.set(-o * 1.6, 0, o * 1.4);
    if (shadows > 0) { renderer.shadowMap.needsUpdate = true; shadows--; }
    renderer.render(scene, camera);
    canvas.dataset.frames = +(canvas.dataset.frames || 0) + 1;
    films();
    if (busy) awake = 3; else awake--;
    raf = seen && awake > 0 ? requestAnimationFrame(frame) : 0;
  }
  let focusV = 0;
  function wake() { awake = 3; if (!raf && seen) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  resize(); pose(0, 1, 0, 0);
  await renderer.compileAsync(scene, camera);
  new ResizeObserver(resize).observe(view);
  new IntersectionObserver((es) => { seen = es.at(-1).isIntersecting; if (seen) wake(); else { cancelAnimationFrame(raf); raf = 0; } films(); }, { threshold: 0.02 }).observe(view);
  document.addEventListener('visibilitychange', () => { films(); wake(); });
  canvas.addEventListener('webglcontextrestored', () => { shadows = 3; wake(); });
  focus = 1; view.toggleAttribute('data-ready', true);
  return { close: () => go(0) };
}
