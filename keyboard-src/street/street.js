import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const Q = new URLSearchParams(location.search), W = +Q.get('w'), H = +Q.get('h'), ASP = W / H, TALL = ASP < 1;
export const LEN = 26;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
const rad = Math.PI / 180, fr = (x) => x - Math.floor(x); let sd = 7; const rnd = () => fr(Math.sin(++sd * 12.9898) * 43758.5453);
const C = { umber: '#1b0f0a', cream: '#efe6d6', clay: '#9c3f22', green: '#138c3f', gold: '#dba53f', bark: '#2b1810', night: '#17110e', blue: '#23507a' };
const R = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.setPixelRatio(1); document.body.append(R.domElement);
R.toneMapping = T.NoToneMapping; R.outputColorSpace = T.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(TALL ? 52 : 36, ASP, 0.05, 120); scene.background = new T.Color(C.umber); scene.fog = new T.FogExp2(C.umber, 0.03);

/* everything in the street can be sucked into one point */
const uS = { value: 0 }, uT = { value: new T.Vector3() }, uN = { value: new T.Vector3(0, 0, 1) };
const SUCK = `uniform float uS;uniform vec3 uT,uN;vec3 suck(vec3 p){if(uS<=0.)return p;vec3 v=p-uT;float d=length(v),k=clamp(uS*1.42-min(d,11.)*.035,0.,1.);k=k*k*(3.-2.*k);
 float a=k*k*4.2*exp(-d*.04)+k*.7;v=v*cos(a)+cross(uN,v)*sin(a)+uN*dot(uN,v)*(1.-cos(a));v*=pow(1.-k,1.5);return uT+v+uN*sin(k*3.14159)*.5*min(1.,d*.25);}`;
const S = (m) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uS, uT, uN }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SUCK).replace('#include <project_vertex>', 'vec4 swp=modelMatrix*vec4(transformed,1.);swp.xyz=suck(swp.xyz);vec4 mvPosition=viewMatrix*swp;gl_Position=projectionMatrix*mvPosition;'); }; m.customProgramCacheKey = () => 'suck'; return m; };
const std = (color, roughness = 0.6, metalness = 0, more = {}) => S(new T.MeshStandardMaterial({ color, roughness, metalness, ...more }));
const steel = std('#6d625a', 0.45, 0.75), dark = std('#1d1815', 0.6, 0.4);
const mesh = (g, m, to = scene) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

for (const [n, f, w] of [['Archivo', 'archivo-latin-wdth-normal', '100 900'], ['Inter', 'inter-latin-wght-normal', '100 900']]) { const f0 = new FontFace(n, `url(/site2/assets/${f}.woff2)`, { weight: w, stretch: '62% 125%' }); await f0.load(); document.fonts.add(f0); }
const logo = await load('/site2/logo.png');

/* ---------- shapes ---------- */
const poly = (n, r, turn, round) => { const p = []; for (let i = 0; i < n; i++) { const a = turn + (i / n) * Math.PI * 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return roundPoly(p, round); };
function roundPoly(p, r) { const s = new T.Shape(), n = p.length; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), A = [b[0] + ((a[0] - b[0]) / la) * r, b[1] + ((a[1] - b[1]) / la) * r], B = [b[0] + ((c[0] - b[0]) / lc) * r, b[1] + ((c[1] - b[1]) / lc) * r]; i ? s.lineTo(...A) : s.moveTo(...A); s.quadraticCurveTo(b[0], b[1], ...B); } s.closePath(); return s; }
const shape = { circle: (w) => { const s = new T.Shape(); s.absarc(0, 0, w / 2, 0, Math.PI * 2); return s; }, rect: (w, h, r = 0.05) => roundPoly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r), oct: (w) => poly(8, w / 2 / Math.cos(Math.PI / 8), Math.PI / 8, 0.03), tri: (w) => poly(3, w / 1.72, Math.PI / 2, 0.09), dia: (w) => poly(4, w / 2, 0, 0.08), yield: (w) => poly(3, w / 1.72, -Math.PI / 2, 0.09), arrow: (w, h) => roundPoly([[-w / 2, -h / 2], [w / 2 - h * 0.55, -h / 2], [w / 2, 0], [w / 2 - h * 0.55, h / 2], [-w / 2, h / 2]], 0.03) };
function plate(kind, w, h, depth = 0.035) {
  const s = shape[kind](w, h), g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 48 });
  g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
  { const n = g.attributes.normal, [a, b2] = g.groups, list = []; for (let i = a.start; i < a.start + a.count; i += 3) { const m = n.getZ(i) > 0 ? 0 : 1, l = list.at(-1); l && l[2] === m ? (l[1] += 3) : list.push([i, 3, m]); } g.clearGroups(); for (const l of list) g.addGroup(...l); g.addGroup(b2.start, b2.count, 1); }
  g.translate(0, 0, -depth); g.box = [b.max.x - b.min.x, b.max.y - b.min.y, (b.max.y + b.min.y) / 2]; return g;
}
const worn = (x, w, h, amt = 1) => { for (let i = 0; i < 90 * amt; i++) { x.globalAlpha = 0.04 + rnd() * 0.12; x.fillStyle = rnd() > 0.5 ? '#1a0d07' : '#fff2dc'; const l = rnd() * rnd() * w * 0.25; x.save(); x.translate(rnd() * w, rnd() * h); x.rotate(rnd() * 6.3); x.fillRect(0, 0, l, 0.6 + rnd() * 1.6); x.restore(); }
  for (let i = 0; i < 26 * amt; i++) { const X = rnd() * w, Y = rnd() * h * 0.5, g = x.createLinearGradient(0, Y, 0, Y + h * 0.5); g.addColorStop(0, '#2a1006'); g.addColorStop(1, '#2a100600'); x.globalAlpha = 0.1 + rnd() * 0.14; x.fillStyle = g; x.fillRect(X, Y, 1 + rnd() * 5, h * 0.5); } x.globalAlpha = 1; };
const text = (x, s, X, Y, size, color, { w = 700, f = 'Archivo', max, stretch = 'normal' } = {}) => { x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fontStretch = stretch; x.letterSpacing = `${-0.03 * size}px`; x.font = `${w} ${size}px ${f}`; x.fillText(s, X, Y + size * 0.04, max); };
const line = (x, c, w, pts) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); };
const head = (x, c, X, Y, s, a) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = c; x.beginPath(); x.moveTo(s, 0); x.lineTo(-s * 0.7, s * 0.85); x.lineTo(-s * 0.7, -s * 0.85); x.fill(); x.restore(); };

/* ---------- pole ---------- */
const PR = 0.13, TOP = 17.4;
const poleTex = canvas(512, 4096, (x, w, h) => { x.fillStyle = '#4b3f37'; x.fillRect(0, 0, w, h); worn(x, w, h, 9); for (let i = 0; i < 70; i++) { x.globalAlpha = 0.25 + rnd() * 0.5; x.fillStyle = ['#b9a88f', '#80705f', '#d7c7ab', '#5d2a18'][i & 3]; const X = rnd() * w, Y = rnd() * h, a = 14 + rnd() * 60, b = 8 + rnd() * 40; x.beginPath(); for (let k = 0; k < 9; k++) x.lineTo(X + Math.cos(k / 9 * 6.28) * a * (0.5 + rnd() * 0.5), Y + Math.sin(k / 9 * 6.28) * b * (0.5 + rnd() * 0.5)); x.fill(); } x.globalAlpha = 1; });
const pole = mesh(new T.CylinderGeometry(PR * 0.86, PR, TOP, 40, 260), std('#ffffff', 0.55, 0.45, { map: poleTex })); pole.position.y = TOP / 2;
mesh(new T.CylinderGeometry(PR * 1.5, PR * 1.9, 0.8, 32), steel).position.y = 0.4;
/* lamp arm */
const arm = new T.CatmullRomCurve3([[0, 17, 0], [-0.05, 17.7, -0.1], [-0.35, 18.15, -0.7], [-0.6, 18.2, -1.5]].map((p) => new T.Vector3(...p))); mesh(new T.TubeGeometry(arm, 50, 0.055, 12), steel);
const lampHead = mesh(new RoundedBoxGeometry(0.42, 0.14, 0.95, 5, 0.06), dark); lampHead.position.set(-0.68, 18.17, -1.85); lampHead.rotation.y = 0.38;
/* wires */
for (const [a, y, s] of [[95, 16.8, 1.5], [99, 16.5, 1.8], [-78, 16.7, 1.6], [-82, 16.3, 2], [178, 16.6, 1.4]]) { const n = [Math.sin(a * rad), Math.cos(a * rad)], pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new T.Vector3(n[0] * t * 26, y - Math.sin(t * Math.PI) * s + t * 2, n[1] * t * 26)); } mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, 0.014, 5), dark).castShadow = false; }

/* ---------- signs ---------- */
const all = [], glows = [], posts = [];
function mount(obj, y, az, off, h, lat = 0) { const g = new T.Group(); g.position.set(Math.sin(az * rad) * off, y, Math.cos(az * rad) * off); g.rotation.y = az * rad; g.add(obj); scene.add(g); obj.position.x = lat;
  if (lat) { for (const s of [-1, 1]) { const r = mesh(new T.TorusGeometry(PR + 0.014, 0.018, 8, 28), steel, g); r.rotation.x = Math.PI / 2; r.position.set(0, s * h * 0.24, -off); const b = mesh(new T.BoxGeometry(0.34, 0.05, 0.03), steel, g); b.position.set(Math.sign(lat) * 0.26, s * h * 0.24, -0.05); } return g; }
  for (const s of h > 0.5 ? [-1, 1] : [0]) { const b = mesh(new T.BoxGeometry(0.09, 0.05, off, 1, 1, 4), steel, g); b.position.set(0, s * h * 0.28, -off / 2 - 0.03); const r = mesh(new T.TorusGeometry(PR + 0.012, 0.016, 8, 28), steel, g); r.rotation.x = Math.PI / 2; r.position.set(0, s * h * 0.28, -off); } return g; }
function sign(kind, w, h, y, az, off, paint, { tilt = 0, rough = 0.42, wear = 1, lat = 0 } = {}) {
  const g = plate(kind, w, h), px = 420, [bw, bh] = g.box, cw = Math.round(px * Math.max(1, Math.min(2.4, bw))), ch = Math.round((cw * bh) / bw);
  const tx = canvas(cw, ch, (x, a, b) => { paint(x, a, b); worn(x, a, b, wear); for (const Y of kind === 'arrow' || b < a * 0.45 ? [] : [0.12, 0.88]) { x.fillStyle = '#0006'; x.beginPath(); x.arc(a / 2 + 1, b * Y + 2, 7, 0, 7); x.fill(); x.fillStyle = '#b8ab9b'; x.beginPath(); x.arc(a / 2, b * Y, 6, 0, 7); x.fill(); } });
  const o = new T.Group(), m = mesh(g, [std('#ffffff', rough, 0.05, { map: tx }), steel], o); m.rotation.z = tilt; return mount(o, y, az, off, h || w, lat);
}
const border = (kind, bg, edge, t = 0.05) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); if (!edge) return; x.strokeStyle = edge; x.lineWidth = w * t; x.beginPath(); const s = shape[kind](1, h / w, 0.03), p = s.getPoints(40), xs = p.map((q) => q.x), ys = p.map((q) => q.y), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), k = 1 - t * 2.4; p.forEach((q) => x.lineTo(w / 2 + (((q.x - a) / (b - a) - 0.5) * w) * k, (kind === 'tri' ? h * 0.035 : kind === 'yield' ? -h * 0.035 : 0) + h / 2 - (((q.y - c) / (d - c) - 0.5) * h) * k)); x.closePath(); x.stroke(); };
const P = (kind, bg, edge, f, t) => (x, w, h) => { border(kind, bg, edge, t)(x, w, h); f && f(x, w, h); };

/* screens: LED wall, old CRT, light box */
const screens = [];
const SCR = (kind, tex, w, h) => { const m = new T.ShaderMaterial({ uniforms: { uS, uT, uN, uM: { value: tex }, uLed: { value: 1 }, uTime: { value: 0 }, uG: { value: 1 }, uR: { value: new T.Vector2(w, h) } }, defines: { KIND: kind },
  vertexShader: `${SUCK}varying vec2 vUv;varying float vF;void main(){vUv=uv;vec4 q=modelMatrix*vec4(position,1.);if(KIND<9)q.xyz=suck(q.xyz);vec4 m=viewMatrix*q;vF=dot(normalize(cameraPosition-q.xyz),normalize(mat3(modelMatrix)*normal));gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform sampler2D uM;uniform float uLed,uTime,uG;uniform vec2 uR;varying vec2 vUv;varying float vF;
  vec3 tx(vec2 u){return texture2D(uM,u).rgb;}
  void main(){vec2 u=vUv;vec3 c;
  #if KIND==1 || KIND==9
    vec2 n=floor(uR*104.),g=u*n,f=fract(g)-.5;float e=max(fwidth(g.x),fwidth(g.y));vec3 q=textureGrad(uM,(floor(g)+.5)/n,dFdx(u),dFdy(u)).rgb;float dot_=smoothstep(.46,.2,length(f));dot_=mix(dot_*2.35,1.,smoothstep(.2,.5,e));
    c=mix(tx(u),mix(q*dot_*1.12+.004,tx(u)*1.1,smoothstep(.3,.55,e)),uLed);c*=1.+.05*uLed*sin(u.y*9.-uTime*7.);
  #elif KIND==2
    vec2 z=u*2.-1.;z*=1.+dot(z,z)*.045;u=z*.5+.5;float tear=step(.985,sin(u.y*3.+uTime*.72*6.2831))*.03;u.x+=tear+.0018*sin(u.y*220.+uTime*40.);
    c=vec3(tx(u+vec2(.0035,0)).r,tx(u).g,tx(u-vec2(.0035,0)).b);float l=u.y*250.,e=fwidth(l);c*=mix(.62+.6*pow(sin(l*3.14159),2.),1.,smoothstep(.5,1.1,e));c*=1.+.22*smoothstep(.12,0.,abs(fract(u.y+uTime*.23077)-.5));
    c=c*1.25+vec3(.02,.03,.022);vec2 b=abs(z);c*=smoothstep(1.02,.94,max(b.x,b.y))*(1.-.35*dot(z,z)*.5);c+=.05*pow(max(0.,1.-length(z-vec2(-.5,.6))),3.);
  #else
    c=tx(u);vec2 b=abs(u-.5)*2.;c*=.9+.2*(1.-max(b.x*b.x,b.y*b.y));
  #endif
    c*=uG*mix(.72,1.,smoothstep(0.,.5,vF));gl_FragColor=vec4(c,1.);}` }); m.side = T.FrontSide; screens.push(m); return m; };
const clip = async (n, fps) => { const c = { n, fps, tex: new T.Texture() }; c.tex.colorSpace = T.SRGBColorSpace; c.tex.anisotropy = 8; c.tex.generateMipmaps = true; c.count = { ride: 129, atelier: 129, identra: 129, solar: 129, homii: 345, moldpay: 1, fitness: 1 }[n]; return c; };
async function show(c, i) { i = ((i % c.count) + c.count) % c.count; if (c.i === i) return; c.i = i; c.tex.image = await load(`/st/clips/${c.n}/${String(i + 1).padStart(3, '0')}.jpg`); c.tex.needsUpdate = true; }
const clips = {}; for (const n of ['ride', 'moldpay', 'atelier', 'identra', 'fitness', 'solar', 'homii']) { clips[n] = await clip(n); await show(clips[n], 0); }
/* number plate under each work */
const tag = (n, name, w, y, az, off) => sign('rect', w, 0.27, y, az, off, (x, a, b) => { x.fillStyle = '#0d6b2f'; x.fillRect(0, 0, a, b); x.strokeStyle = C.cream; x.lineWidth = 5; x.beginPath(); x.roundRect(9, 9, a - 18, b - 18, 10); x.stroke(); x.textAlign = 'left'; x.textBaseline = 'middle'; x.letterSpacing = '-2px'; x.fillStyle = C.gold; x.font = `500 ${b * 0.5}px Archivo`; x.fillText(n, 28, b * 0.53); x.fillStyle = C.cream; x.fillText(name, 28 + b * 0.82, b * 0.53); }, { wear: 0.4 });
const works = [];
function work(kind, sh, name, clipName, w, h, y, az, off, tw) {
  const i = works.length, o = new T.Group(), k = kind === 3 || kind === 0 ? 0.05 : 0.07;
  if (kind === 2) { const b = mesh(new RoundedBoxGeometry(w + 0.62, h + 0.3, 0.75, 8, 0.1), std('#6b2f18', 0.5), o); b.position.set(0.16, 0, -0.36); const f = mesh(new RoundedBoxGeometry(w + 0.16, h + 0.16, 0.08, 6, 0.04), dark, o); f.position.set(0, 0, 0.01);
    for (const [ky, r] of [[0.3, 0.075], [0.08, 0.075]]) { const n = mesh(new T.CylinderGeometry(r, r * 1.1, 0.07, 28), std('#d8c7a6', 0.35, 0.3), o); n.rotation.x = Math.PI / 2; n.position.set(w / 2 + 0.25, ky, 0.05); const t = mesh(new T.BoxGeometry(0.012, r * 1.5, 0.02), dark, o); t.position.set(w / 2 + 0.25, ky, 0.09); t.rotation.z = -0.6; }
    for (let q = 0; q < 6; q++) { const s = mesh(new T.BoxGeometry(0.17, 0.014, 0.02), dark, o); s.position.set(w / 2 + 0.25, -0.12 - q * 0.05, 0.015); }
    for (const s of [-1, 1]) { const a = mesh(new T.CylinderGeometry(0.008, 0.012, 0.95, 8), steel, o); a.position.set(s * 0.24 + 0.1, h / 2 + 0.55, -0.4); a.rotation.z = -s * 0.5; } }
  else { const f = mesh(plate(sh, w + k * 2, h + k * 2, 0.16), name === 'HOMII' ? new T.MeshStandardMaterial({ color: '#1d1815', roughness: 0.6, metalness: 0.4 }) : dark, o); f.position.z = -0.004; }
  const g = sh === 'circle' ? new T.CircleGeometry(w / 2, 72) : kind === 2 ? new T.PlaneGeometry(w, h, 24, 18) : new T.PlaneGeometry(w, h, 8, 6);
  if (kind === 2) { const p = g.attributes.position; for (let q = 0; q < p.count; q++) p.setZ(q, 0.07 * (1 - (2 * p.getX(q) / w) ** 2 * 0.5 - (2 * p.getY(q) / h) ** 2 * 0.5)); }
  let m; if (kind === 0) m = std('#8d8882', 0.5, 0, { map: clips[clipName].tex, emissive: '#ffffff', emissiveMap: clips[clipName].tex, emissiveIntensity: name === 'Fitness App' ? 0.75 : 0.16 }); else m = SCR(name === 'HOMII' ? 9 : kind, clips[clipName].tex, w, h);
  const s = new T.Mesh(g, m); s.position.z = 0.012 + (kind === 2 ? 0.04 : 0); o.add(s); const grp = mount(o, y, az, off, h); if (tw) tag('0' + (i + 1), name, tw, y - h / 2 - 0.3, az, off - 0.03);
  works.push({ name, y, az, off, w, h, m, grp, kind });
}
work(1, 'circle', 'Tech Ride', 'ride', 1.7, 1.7, 15.0, -12, 0.42, 1.55);
work(0, 'rect', 'Mold-Pay', 'moldpay', 1.75, 1.207, 13.05, 62, 0.36, 1.5);
work(2, 'rect', 'Tech Atelier', 'atelier', 1.36, 1.02, 11.3, 138, 0.95, 1.75);
work(3, 'rect', 'IDENTRA', 'identra', 2.2, 1.28, 9.3, 214, 0.44, 1.45);
work(0, 'rect', 'Fitness App', 'fitness', 1.06, 1.549, 7.35, 288, 0.34, 1.65);
work(1, 'rect', 'Solar Tech', 'solar', 2.0, 1.361, 5.45, 356, 0.5, 1.6);
work(9, 'rect', 'HOMII', 'homii', 2.75, 1.8966, 2.95, 388, 0.62, 1.2);

/* traffic light */
const lens = []; { const o = new T.Group(); mesh(new RoundedBoxGeometry(0.46, 1.28, 0.34, 6, 0.09), std('#20262010'.slice(0, 7), 0.5, 0.2), o); const bk = mesh(plate('rect', 0.72, 1.54, 0.02), dark, o); bk.position.z = -0.1;
  ['#ff3b1c', '#ffae2b', '#23e06a'].forEach((c, i) => { const y = 0.4 - i * 0.4, m = std('#1a1a1a', 0.3, 0, { emissive: c, emissiveIntensity: 0.05 }), l = mesh(new T.SphereGeometry(0.15, 28, 16, 0, 6.3, 0, 1.2), m, o); l.rotation.x = Math.PI / 2; l.scale.z = 1; l.position.set(0, y, 0.09); const hood = mesh(new T.CylinderGeometry(0.175, 0.165, 0.24, 28, 3, true, Math.PI * 0.62, Math.PI * 1.76), S(new T.MeshStandardMaterial({ color: '#171412', side: T.DoubleSide, roughness: 0.7 })), o); hood.rotation.x = Math.PI / 2; hood.position.set(0, y, 0.27); hood.rotation.y = 0; lens.push({ m, y, c }); });
  const g = mount(o, 9.6, 30, 0.45, 1.2); lens.grp = g; }

/* the other signs: fixed list, placed where there is room */
const D = [
  ['oct', 0.9, 0, C.clay, C.cream, (x, w, h) => text(x, 'STOP', w / 2, h / 2, w * 0.3, C.cream, { w: 800 })],
  ['circle', 0.82, 0, C.cream, C.clay, (x, w, h) => text(x, '30', w / 2, h / 2, w * 0.46, C.night, { w: 700 }), 0.11],
  ['tri', 0.95, 0, C.cream, C.clay, (x, w, h) => { line(x, C.night, w * 0.05, [[w * 0.36, h * 0.72], [w * 0.36, h * 0.56], [w * 0.62, h * 0.56], [w * 0.62, h * 0.42]]); head(x, C.night, w * 0.62, h * 0.4, w * 0.06, -Math.PI / 2); }, 0.085],
  ['dia', 1.05, 0, C.gold, C.night, (x, w, h) => { text(x, 'MIND THE', w / 2, h * 0.43, w * 0.115, C.night, { w: 700 }); text(x, 'DETAILS', w / 2, h * 0.56, w * 0.15, C.night, { w: 800 }); }, 0.025],
  ['arrow', 1.35, 0.32, C.night, C.cream, (x, w, h) => text(x, 'ONE WAY', w * 0.45, h / 2, h * 0.5, C.cream, { w: 700 }), 0.016],
  ['rect', 1.55, 0.3, C.green, C.cream, (x, w, h) => text(x, 'TECH ST', w / 2, h / 2, h * 0.58, C.cream, { w: 600 }), 0.014],
  ['rect', 1.6, 0.3, C.green, C.cream, (x, w, h) => text(x, 'MOLD AVE', w / 2, h / 2, h * 0.58, C.cream, { w: 600 }), 0.014],
  ['circle', 0.78, 0, C.clay, null, (x, w, h) => { x.fillStyle = C.cream; x.beginPath(); x.roundRect(w * 0.17, h * 0.4, w * 0.66, h * 0.2, 6); x.fill(); }],
  ['rect', 0.66, 0.66, C.blue, C.cream, (x, w, h) => text(x, 'P', w / 2, h / 2, w * 0.7, C.cream, { w: 700 }), 0.035],
  ['yield', 0.92, 0, C.cream, C.clay, null, 0.1],
  ['circle', 0.8, 0, C.blue, C.cream, (x, w, h) => { line(x, C.cream, w * 0.1, [[w * 0.5, h * 0.78], [w * 0.5, h * 0.4]]); head(x, C.cream, w * 0.5, h * 0.3, w * 0.15, -Math.PI / 2); }, 0.03],
  ['rect', 0.75, 1.0, C.cream, C.night, (x, w, h) => { text(x, 'NO', w / 2, h * 0.22, w * 0.24, C.clay, { w: 800 }); text(x, 'BORING', w / 2, h * 0.43, w * 0.2, C.night, { w: 800 }); text(x, 'PAGES', w / 2, h * 0.6, w * 0.2, C.night, { w: 800 }); text(x, 'any time', w / 2, h * 0.79, w * 0.12, C.night, { w: 500, f: 'Inter' }); }, 0.025],
  ['dia', 0.95, 0, C.gold, C.night, (x, w, h) => { x.strokeStyle = C.night; x.lineWidth = w * 0.055; x.beginPath(); x.moveTo(w * 0.28, h * 0.6); x.bezierCurveTo(w * 0.42, h * 0.6, w * 0.4, h * 0.42, w * 0.5, h * 0.42); x.bezierCurveTo(w * 0.6, h * 0.42, w * 0.58, h * 0.6, w * 0.72, h * 0.6); x.stroke(); }, 0.025],
  ['rect', 0.95, 0.62, C.clay, C.cream, (x, w, h) => { text(x, 'SLOW', w / 2, h * 0.36, h * 0.34, C.cream, { w: 800 }); text(x, 'look closer', w / 2, h * 0.68, h * 0.18, C.cream, { w: 500, f: 'Inter' }); }, 0.02],
  ['circle', 0.72, 0, C.cream, C.clay, (x, w) => { x.strokeStyle = C.night; x.lineWidth = w * 0.06; x.beginPath(); x.arc(w / 2, w * 0.52, w * 0.15, Math.PI, 0); x.lineTo(w * 0.65, w * 0.62); x.stroke(); head(x, C.night, w * 0.65, w * 0.66, w * 0.07, Math.PI / 2); line(x, C.night, w * 0.06, [[w * 0.35, w * 0.52], [w * 0.35, w * 0.7]]); line(x, C.clay, w * 0.07, [[w * 0.2, w * 0.2], [w * 0.8, w * 0.8]]); }, 0.1],
  ['arrow', 1.1, 0.34, C.gold, C.night, (x, w, h) => text(x, 'DETOUR', w * 0.45, h / 2, h * 0.48, C.night, { w: 800 }), 0.02],
  ['rect', 0.9, 0.9, '#f3ead9', null, (x, w, h) => { x.drawImage(logo, w * 0.16, h * 0.23, w * 0.68, (w * 0.68 * 270) / 337); }],
  ['rect', 1.2, 0.36, C.cream, C.green, (x, w, h) => text(x, 'OPEN LATE', w / 2, h / 2, h * 0.46, '#0d6b2f', { w: 700 }), 0.02],
  ['tri', 0.85, 0, C.gold, C.night, (x, w, h) => { text(x, '!', w / 2, h * 0.63, w * 0.42, C.night, { w: 800 }); }, 0.05],
  ['rect', 0.6, 0.86, C.blue, C.cream, (x, w, h) => { [0, 1, 2, 3].forEach((i) => { x.fillStyle = C.cream; x.fillRect(w * (0.2 + i * 0.16), h * 0.62, w * 0.1, h * 0.2); }); x.beginPath(); x.arc(w * 0.52, h * 0.2, w * 0.07, 0, 7); x.fill(); line(x, C.cream, w * 0.07, [[w * 0.5, h * 0.3], [w * 0.5, h * 0.42], [w * 0.38, h * 0.56]]); line(x, C.cream, w * 0.07, [[w * 0.5, h * 0.42], [w * 0.62, h * 0.56]]); line(x, C.cream, w * 0.05, [[w * 0.35, h * 0.38], [w * 0.5, h * 0.31], [w * 0.66, h * 0.39]]); }, 0.035],
  ['oct', 0.74, 0, C.green, C.cream, (x, w, h) => text(x, 'GO', w / 2, h / 2, w * 0.4, C.cream, { w: 800 })],
  ['circle', 0.68, 0, C.gold, C.night, (x, w, h) => { x.fillStyle = C.night; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(w / 2 + s * w * 0.13, h * 0.42, w * 0.045, w * 0.075, 0, 0, 7); x.fill(); } x.strokeStyle = C.night; x.lineWidth = w * 0.05; x.lineCap = 'round'; x.beginPath(); x.arc(w / 2, h * 0.5, w * 0.24, 0.35, Math.PI - 0.35); x.stroke(); }, 0.03],
];
{ const Yv = new T.Vector3(0, 1, 0), pts = [], grid = (w, h, y, az, off, lat) => { const o = []; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) o.push(new T.Vector3(lat + (a * w) / 4, 0, off).applyAxisAngle(Yv, az * rad).setY(y + (b * h) / 4)); return o; };
  for (const k of works) { pts.push(...grid(k.w + 0.2, k.h + 0.2, k.y, k.az, k.off, 0), ...grid(1.7, 0.3, k.y - k.h / 2 - 0.3, k.az, k.off, 0)); if (k.kind === 2) pts.push(...grid(2, 1.3, k.y, k.az, 0.35, 0)); } pts.push(...grid(0.8, 1.6, 9.6, 30, 0.45, 0), ...grid(0.8, 1.6, 9.6, 30, 0.75, 0));
  const v = new T.Vector3(), blocks = (p) => works.some((k) => { v.copy(p).applyAxisAngle(Yv, -k.az * rad); return Math.abs(v.x) < k.w / 2 + 0.28 && p.y < k.y + k.h / 2 + 0.2 && p.y > k.y - k.h / 2 - 0.55 && v.z > k.off - 0.12; });
  D.forEach(([kind, w0, h00, bg, edge, f, t], n) => { const G = 1.32, w = w0 * G, h0 = h00 * G, h = h0 || w; let best = null, bs = -9;
    for (let i = 0; i < 900; i++) { const y = 1.5 + rnd() * 15, blade = n % 4 !== 3, az = blade && rnd() < 0.7 ? (rnd() - 0.5) * 90 : rnd() * 360, lat = blade ? (rnd() < 0.5 ? -1 : 1) * (w / 2 + 0.16) : 0, off = blade ? (rnd() - 0.5) * 0.2 : 0.22 + rnd() * 0.12, g = grid(w, h, y, az, off, lat); let s = 9; for (const a of g) { if (blocks(a)) { s = -5; break; } for (const b of pts) s = Math.min(s, a.distanceTo(b)); } if (s > bs) { bs = s; best = [y, az, off, lat, g]; } if (s > 0.2) break; }
    if (bs < 0.03) { window.left = (window.left || 0) + 1; return; }
    const g = sign(kind, w, h0, best[0], best[1], best[2], P(kind, bg, edge, f, t), { tilt: (rnd() - 0.5) * 0.09, lat: best[3] }); pts.push(...best[4]); }); }
/* stickers round the pole */
const ST = [(x, w, h) => { x.fillStyle = C.cream; x.fillRect(0, 0, w, h); x.drawImage(logo, w * 0.18, h * 0.22, w * 0.64, w * 0.51); }, (x, w, h) => { x.fillStyle = C.green; x.fillRect(0, 0, w, h); text(x, 'hello', w / 2, h / 2, w * 0.36, C.cream, { w: 700 }); }, (x, w, h) => { x.fillStyle = '#f2ead8'; x.fillRect(0, 0, w, h); let X = w * 0.1; while (X < w * 0.88) { const a = 2 + rnd() * 9; x.fillStyle = '#17110e'; x.fillRect(X, h * 0.14, a, h * 0.6); X += a + 3 + rnd() * 7; } text(x, 'TECH MOLD', w / 2, h * 0.86, h * 0.12, '#17110e', { w: 600, f: 'Inter' }); }, (x, w, h) => { x.fillStyle = C.clay; x.fillRect(0, 0, w, h); text(x, 'WE', w / 2, h * 0.3, h * 0.26, C.cream, { w: 800 }); text(x, 'MOLD', w / 2, h * 0.62, h * 0.28, C.cream, { w: 800 }); }, (x, w, h) => { x.fillStyle = C.gold; x.fillRect(0, 0, w, h); x.fillStyle = C.night; x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r = w * (i & 1 ? 0.17 : 0.38); x.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } x.fill(); }];
for (let i = 0; i < 26; i++) { const h = 0.2 + rnd() * 0.12, th = 1.1 + rnd() * 0.7, g = new T.CylinderGeometry(PR + 0.004 + i * 0.0002, PR + 0.006 + i * 0.0002, h, 20, 2, true, rnd() * 6.28, th); const m = mesh(g, std('#ffffff', 0.5, 0, { map: canvas(300, Math.round((300 * h) / (th * PR)), (x, a, b) => { ST[i % 5](x, a, b); worn(x, a, b, 1.2); }) })); m.position.y = 1.2 + i * 0.6 + rnd() * 0.2; m.rotation.x = 0; }

/* far lights */
const bk = []; for (let i = 0; i < 150; i++) { const a = rnd() * 6.283, r = 26 + rnd() * 26; bk.push([Math.sin(a) * r, -2 + rnd() * rnd() * 22, Math.cos(a) * r, rnd(), rnd()]); }
const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bk.flatMap((b) => b.slice(0, 3)), 3)); bg.setAttribute('q', new T.Float32BufferAttribute(bk.flatMap((b) => b.slice(3)), 2));
const far = new T.Points(bg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uS, uT, uN, uH: { value: H }, uTime: { value: 0 } }, vertexShader: `${SUCK}attribute vec2 q;uniform float uH,uTime;varying vec3 c;void main(){vec3 p=suck(position);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uH*(.02+.05*q.x)*(1.-uS*.7);c=(q.y<.6?vec3(.95,.45,.14):q.y<.78?vec3(.75,.16,.05):q.y<.9?vec3(.1,.6,.24):vec3(.9,.75,.5))*(.06+.15*fract(q.x*7.));}`, fragmentShader: 'varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c*smoothstep(1.,.86,r)*(.6+.5*smoothstep(.5,.95,r)),1.);}' })); far.frustumCulled = false; scene.add(far);
/* drifting dust in the lamp light */
const dn = 260, dg = new T.BufferGeometry(); dg.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: dn * 3 }, rnd), 3));
const dust = new T.Points(dg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uS, uT, uN, uH: { value: H }, uTime: { value: 0 } }, vertexShader: `${SUCK}uniform float uH,uTime;varying float a;void main(){vec3 p=position;float k=uTime/26.;p=fract(p+vec3(1.,-1.,0.)*k*floor(1.+p.zxy*2.));p=(p-.5)*vec3(9.,18.,9.)+vec3(0.,8.6,0.);vec4 m=viewMatrix*vec4(suck(p),1.);gl_Position=projectionMatrix*m;gl_PointSize=min(12.,uH*.016/-m.z);a=smoothstep(.4,1.5,-m.z)*.3;}`, fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.9,.6,.32)*a*max(0.,1.-r),1.);}' })); dust.frustumCulled = false; scene.add(dust);

/* light */
const lamp = new T.SpotLight('#ffc88a', 940, 46, 0.6, 0.75, 1.75); lamp.position.set(3.4, 20, 6.4); lamp.target.position.set(0, 7, 0); lamp.castShadow = true; lamp.shadow.mapSize.setScalar(2048); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.02; lamp.shadow.camera.near = 2; scene.add(lamp, lamp.target);
const hemi = new T.HemisphereLight('#c98a5a', '#5a2412', 1.7), key = new T.PointLight('#ffd2a0', 9, 16, 1.5), rim = new T.PointLight('#ff7a36', 13, 16, 1.7), sig = new T.PointLight('#23e06a', 3, 5, 2); scene.add(hemi, key, rim, sig);

/* ---------- camera ---------- */
const HOLD = 1.9, T0 = 2.0, stopT = (k) => T0 + k * HOLD, CLICK = T0 + 6 * HOLD + 1.55, SUCKED = CLICK + 1.45, PAGE = SUCKED + 0.02, OUT = 23.3;
const tv = Math.tan((cam.fov * rad) / 2), fitD = (w, h) => Math.max(w / (2 * tv * ASP) / (TALL ? 0.86 : 0.5), h / (2 * tv) / (TALL ? 0.5 : 0.66));
const off = [16, -20, 15, -17, 19, -15, -9], lift = [-0.35, 0.3, -0.3, 0.32, -0.3, 0.3, 0.12];
const facePt = (k) => new T.Vector3(Math.sin(k.az * rad) * (k.off + 0.012), k.y, Math.cos(k.az * rad) * (k.off + 0.012));
function stopPose(i, t) { const k = works[i], c = facePt(k), d = fitD(k.w, k.h + 0.45) * (1 - 0.018 * (t - stopT(i))), a = (k.az + off[i] - Math.sign(off[i]) * 5.5 * (t - stopT(i) - 0.9)) * rad, aim = c.clone(); aim.y -= 0.12; const e = lift[i] * d * 0.42;
  const p = new T.Vector3(c.x + Math.sin(a) * d, c.y + e, c.z + Math.cos(a) * d); let az = Math.atan2(p.x, p.z) / rad; while (az < k.az - 180) az += 360; while (az > k.az + 180) az -= 360; return { r: Math.hypot(p.x, p.z), az, y: p.y, aim }; }
const widePose = (t) => { const turn = t > 13 ? 360 : 0, s = Math.sin((t / LEN) * Math.PI * 2); return { r: TALL ? 16.2 : 11.8, az: turn + 7 * s - 5, y: (TALL ? 6 : 7.2) + 0.3 * s, aim: new T.Vector3(0, TALL ? 9 : 9.3, 0), roll: TALL ? 0.07 : 0.62 }; };
const blend = (a, b, s, bump) => ({ r: mix(a.r, b.r, s) + Math.sin(s * Math.PI) * bump, az: mix(a.az, b.az, s), y: mix(a.y, b.y, s), aim: a.aim.clone().lerp(b.aim, s), roll: mix(a.roll || 0, b.roll || 0, s) });
const place = (p) => { cam.position.set(Math.sin(p.az * rad) * p.r, p.y, Math.cos(p.az * rad) * p.r); cam.up.set(0, 1, 0); cam.lookAt(p.aim); };
function pathPose(t) { const G = 0.98; if (t < T0 + 0.3) return blend(widePose(t), stopPose(0, t), ss(0.75, T0 + 0.3, t), 0); let i = 6; for (let k = 0; k < 6; k++) if (t < stopT(k + 1) + G * 0.32) { i = k; break; } if (i === 6) return stopPose(6, t); return blend(stopPose(i, t), stopPose(i + 1, t), ss(stopT(i + 1) - G * 0.68, stopT(i + 1) + G * 0.32, t), 0.75); }
const last = works[6], cover = () => { const c = facePt(last), d = Math.min(last.w / (2 * tv * ASP), last.h / (2 * tv)) * 0.997, a = last.az * rad; return { p: new T.Vector3(c.x + Math.sin(a) * d, c.y, c.z + Math.cos(a) * d), aim: c }; };
function setCam(t) {
  let base = pathPose(Math.min(t, CLICK)), roll = 0;
  if (t < CLICK) { place(base); const a = pathPose(Math.max(0, t - 0.06)).az, b = pathPose(t + 0.06).az; roll = clamp((b - a) / 0.12, -160, 160) * 0.0009 + (base.roll || 0); cam.rotateZ(roll); return; }
  const cv = cover(); if (t < PAGE) { const s = ss(CLICK + 0.3, SUCKED, t), bk = Math.sin(Math.PI * Math.pow(clamp((t - CLICK - 0.05) / 1.3), 0.75)); place(base); const p = cam.position.clone().lerp(cv.p, s), aim = base.aim.clone().lerp(cv.aim, s); p.add(new T.Vector3(Math.sin(last.az * rad) * 2.8, 0.7, Math.cos(last.az * rad) * 2.8).multiplyScalar(bk)); aim.y += bk * (TALL ? 1.5 : 1.0); cam.position.copy(p); cam.lookAt(aim); cam.rotateZ(Math.sin(s * Math.PI) * -0.1); return; }
  const s = ss(OUT, LEN - 0.02, t), w = widePose(t); place(w); const p = cv.p.clone(), q = { r: Math.hypot(p.x, p.z), az: Math.atan2(p.x, p.z) / rad + 360, y: p.y }, m = { r: Math.exp(mix(Math.log(q.r), Math.log(w.r), s)), az: mix(q.az, w.az, s), y: mix(q.y, w.y, s), aim: cv.aim.clone().lerp(w.aim, ss(OUT, LEN - 0.3, t)) }; place(m); cam.rotateZ(Math.sin(s * Math.PI) * 0.1 + w.roll * s);
}

/* ---------- the work, opened as a page ---------- */
const page = new T.Scene(), pc = new T.PerspectiveCamera(40, ASP, 0.01, 20); page.background = new T.Color(C.umber); pc.position.z = 0.5 / Math.tan(20 * rad);
const uV = { value: 0 }, uC = { value: new T.Vector2() }, uA = { value: 0 }, uPT = { value: 0 }, vidC = [], AR = 1.45;
const mat = (tex, w, h, alpha) => new T.ShaderMaterial({ transparent: true, uniforms: { uM: { value: tex }, uV, uC, uA, uPT, uB: { value: new T.Vector2(w, h) }, uCrop: { value: new T.Vector2(1, 1) }, uRad: { value: 0.022 }, uAl: { value: 1 } }, defines: { TXT: alpha ? 1 : 0, ASP: ASP.toFixed(5) },
  vertexShader: `uniform float uV,uA,uPT;uniform vec2 uC;varying vec2 vUv,vW;varying float vR;void main(){vUv=uv;vec4 q=modelMatrix*vec4(position,1.);float x=q.x/ASP*2.;q.y+=uV*(1.-x*x)*.16;q.z-=abs(uV)*(x*x*.22+q.y*q.y*.5);float d=distance(q.xy,uC);vR=sin(d*46.-uPT*13.)*exp(-d*6.5)*uA;q.z+=vR*.03;vW=q.xy;gl_Position=projectionMatrix*viewMatrix*q;}`,
  fragmentShader: `uniform sampler2D uM;uniform vec2 uB,uCrop,uC;uniform float uRad,uA,uPT,uV,uAl;varying vec2 vUv,vW;varying float vR;void main(){vec2 v=vW-uC;float d=length(v)+1e-4,w=cos(d*46.-uPT*13.)*exp(-d*6.5)*uA;vec2 u=(vUv-.5)*uCrop+.5+v/d*w*.014;vec4 t=texture2D(uM,u);
   #if TXT
   gl_FragColor=vec4(t.rgb,t.a*uAl);
   #else
   t.r=texture2D(uM,u+vec2(0.,uV*.012)).r;t.b=texture2D(uM,u-vec2(0.,uV*.012)).b;vec2 p=abs((vUv-.5)*uB)-uB*.5+uRad;float e=length(max(p,0.))+min(max(p.x,p.y),0.)-uRad,f=fwidth(e)+1e-5;gl_FragColor=vec4(t.rgb*(1.+w*.45),uAl*(1.-smoothstep(-f,f*.2,e)));
   #endif
   }` });
const vids = [0, 1, 2, 3, 4, 5].map((i) => { const c = { n: 'homii', count: 345, tex: new T.Texture() }; c.tex.colorSpace = T.SRGBColorSpace; c.tex.anisotropy = 8; vidC.push(c); return c; });
const items = []; const put = (m, w, h, x, y) => { const o = new T.Mesh(new T.PlaneGeometry(w, h, 56, 40), m); o.position.set(x, y, 0); page.add(o); items.push({ o, w, h, x, y }); return o; };
const pic = (c, w, h, x, y) => { const m = mat(c.tex, w, h); const a = w / h; m.uniforms.uCrop.value.set(Math.min(1, a / AR), Math.min(1, AR / a)); return put(m, w, h, x, y); };
const cw = Math.max(ASP, AR), ch = cw / AR, mg = TALL ? 0.03 : 0.07, iw = ASP - mg * 2; let Y = 0;
const hero = pic(vids[0], cw, ch, 0, 0); Y = -Math.max(ch, 1) / 2 - 0.07;
const label = (w, h, x, y, f) => { const k = TALL ? 1500 : 1000, t = canvas(Math.round(w * k), Math.round(h * k), (c, a, b) => { c.k = k; f(c); }); return put(mat(t, w, h, true), w, h, x, y); };
const wrap = (c, s, x, y, size, max) => { let l = ''; for (const q of s.split(' ')) { if (c.measureText(l + q).width > max) { c.fillText(l, x, y); y += size * 1.35; l = ''; } l += q + ' '; } c.fillText(l, x, y); };
const write = (c, s, x, y, size, col, w = 300, f = 'Archivo', max) => { c.fillStyle = col; c.textBaseline = 'top'; size *= c.k; x *= c.k; y *= c.k; if (max) max *= c.k; c.font = `${w} ${size}px ${f}`; c.letterSpacing = `${(f === 'Archivo' ? -0.045 : -0.01) * size}px`; max ? wrap(c, s, x, y, size, max) : c.fillText(s, x, y); };
if (TALL) { label(iw, 0.24, 0, Y - 0.12, (c) => { write(c, 'HOMII', 0, 0, 0.12, C.cream); write(c, 'A roofing company page where the house builds itself.', 0, 0.135, 0.028, '#cdb79f', 400, 'Inter', iw * 0.9); }); Y -= 0.28;
  pic(vids[1], iw, iw / AR, 0, Y - iw / AR / 2); Y -= iw / AR + 0.03; const hw = (iw - 0.03) / 2; pic(vids[2], hw, hw * 1.5, -(hw + 0.03) / 2, Y - hw * 0.75); pic(vids[3], hw, hw * 1.5, (hw + 0.03) / 2, Y - hw * 0.75 - 0.06); Y -= hw * 1.5 + 0.09; pic(vids[4], iw, iw / 1.1, 0, Y - iw / 2.2); Y -= iw / 1.1 + 0.03; pic(vids[5], iw, iw / AR, 0, Y - iw / AR / 2); Y -= iw / AR + 0.05;
} else { label(iw * 0.5, 0.4, -iw * 0.25, Y - 0.2, (c) => write(c, 'HOMII', -0.01, 0, 0.3, C.cream)); label(iw * 0.36, 0.3, iw * 0.32, Y - 0.19, (c) => { write(c, 'Landing page', 0, 0, 0.036, C.gold, 400, 'Inter'); write(c, 'A roofing company page where the house builds itself, from the foundation to the last roof tile.', 0, 0.06, 0.036, '#cdb79f', 400, 'Inter', iw * 0.35); }); Y -= 0.42;
  const a = iw * 0.62, b = iw - a - 0.045; pic(vids[1], a, a / AR, -iw / 2 + a / 2, Y - a / AR / 2); pic(vids[2], b, b * 1.12, iw / 2 - b / 2, Y - b * 0.56 - 0.1); Y -= a / AR + 0.045; pic(vids[3], b, b * 1.12, -iw / 2 + b / 2, Y - b * 0.56 - 0.02); pic(vids[4], a, a / AR, iw / 2 - a / 2, Y - a / AR / 2); Y -= a / AR + 0.05; }
Y -= Math.max(ch, 1) / 2 + 0.02; const end = pic(clips.homii, cw, ch, 0, Y); const DOWN = -Y;
const SB = PAGE + 0.35, SE = OUT - 0.3, scrollAt = (t) => { const u = clamp((t - SB) / (SE - SB)), n = 4; let s = 0; for (let i = 0; i < n; i++) s += ss(i / n + 0.012, (i + 0.86) / n, u) / n; return DOWN * mix(s, ss(0, 1, u), 0.42); };

/* ---------- output: glow, soft highlights, edges ---------- */
const HT = { type: T.HalfFloatType, colorSpace: T.NoColorSpace }, rt = new T.WebGLRenderTarget(W, H, { ...HT, samples: 4 }), q4 = [0, 1].map(() => new T.WebGLRenderTarget(W >> 2, H >> 2, HT)), q16 = [0, 1].map(() => new T.WebGLRenderTarget(W >> 4, H >> 4, HT));
const fs = new T.Mesh(new T.PlaneGeometry(2, 2)), fsS = new T.Scene().add(fs), fsC = new T.Camera(); fs.frustumCulled = false; const V2 = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (f, un) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: V2, fragmentShader: 'varying vec2 u;' + f, uniforms: un });
const blur = pass('uniform sampler2D a;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 c=min(texture2D(a,u+d*float(i)).rgb,4.);s+=max(vec3(0.),c-th)*g;w+=g;}gl_FragColor=vec4(s/w,1.);}', { a: { value: null }, d: { value: new T.Vector2() }, th: { value: 0 } });
const out = pass(`uniform sampler2D a,b,c;uniform vec2 cur;uniform float ca,cp,asp,vig,gl,fl;
 vec3 enc(vec3 x){return mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));}float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec3 x=texture2D(a,u).rgb+(texture2D(b,u).rgb*.5+texture2D(c,u).rgb*.75)*gl;x=mix(x,1.-exp(-(x-.6)*2.5)*.4,step(.6,x));vec2 q=u-.5;float v=smoothstep(.38,.78,length(q*vec2(1.,1.)));x=mix(x,vec3(.0110,.0048,.0030),v*vig);x+=fl*vec3(1.,.8,.55);
 vec3 o=enc(clamp(x,0.,1.));vec2 k=(u-cur)*vec2(asp,1.);float s=min(asp,1.)*1.0,r=length(k),R=s*.03*(1.-.4*cp),e=.0014;float ring=smoothstep(e,-e,abs(r-R)-s*.0022),dt=smoothstep(e,-e,r-s*(.006+.004*cp));o=mix(o,vec3(.94,.9,.84),max(ring,dt)*ca);o+= (h(gl_FragCoord.xy)-.5)/255.;gl_FragColor=vec4(o,1.);}`,
 { a: { value: rt.texture }, b: { value: q4[0].texture }, c: { value: q16[0].texture }, cur: { value: new T.Vector2() }, ca: { value: 0 }, cp: { value: 0 }, asp: { value: ASP }, vig: { value: 1 }, gl: { value: 1 }, fl: { value: 0 } });
const go = (m, to) => { fs.material = m; R.setRenderTarget(to); R.render(fsS, fsC); };
const bl = (a, to, x, y, th = 0) => { blur.uniforms.a.value = a.texture; blur.uniforms.d.value.set(x, y); blur.uniforms.th.value = th; go(blur, to); };

const tmp = new T.Vector3(), mouse = (t, a) => a.reduce((p, [t0, t1, x, y]) => { const s = ss(t0, t1, t); return [mix(p[0], x, s), mix(p[1], y, s)]; }, [0.72, 0.28]);
async function frame(t) {
  const li = Math.floor(t * 30), inPage = t >= PAGE && t < OUT;
  await Promise.all([show(clips.ride, Math.floor(t * 15)), show(clips.atelier, Math.floor(t * 15)), show(clips.identra, Math.floor(t * 15)), show(clips.solar, Math.floor(t * 15)), show(clips.homii, t < 13 ? 45 + Math.floor(t * 24) : t < 18 ? li - 390 : Math.floor((t - 20.5) * 30) + 225)].concat(inPage ? [show(vids[0], 102 + Math.floor((t - PAGE) * 15))].concat(vids.slice(1).map((c, i) => show(c, [100, 0, 232, 60, 266][i] + Math.floor((t - PAGE) * 12)))) : []));
  const o = out.uniforms; o.fl.value = 0; o.ca.value = 0; o.cp.value = 0;
  if (inPage) {
    const y = scrollAt(t); uV.value = clamp(((scrollAt(t + 0.03) - scrollAt(t - 0.03)) / 0.06) * 0.34, -1, 1); pc.position.y = 0; uPT.value = t;
    const sh = ss(PAGE + 0.05, PAGE + 0.9, t) * (1 - ss(OUT - 0.75, OUT - 0.05, t)), k = mix(1, iw / cw, sh); for (const h of [hero, end]) { h.scale.set(k, k, 1); h.material.uniforms.uRad.value = 0.022 * sh; }
    for (const i of items) { i.o.position.y = i.y + y; i.o.visible = Math.abs(i.o.position.y) < 0.75 + i.h / 2 + Math.abs(uV.value) * 0.2; }
    const [mx, my] = mouse(t, TALL ? [[PAGE, PAGE + 1.2, 0.6, 0.4], [PAGE + 1.6, PAGE + 2.8, 0.35, 0.62], [PAGE + 3.2, PAGE + 4.4, 0.66, 0.45], [PAGE + 4.8, PAGE + 6, 0.5, 0.35]] : [[PAGE, PAGE + 1.1, 0.4, 0.4], [PAGE + 1.5, PAGE + 2.7, 0.68, 0.6], [PAGE + 3.1, PAGE + 4.2, 0.3, 0.42], [PAGE + 4.6, PAGE + 5.8, 0.62, 0.5]]);
    o.cur.value.set(mx, my); uC.value.set((mx - 0.5) * ASP, my - 0.5); const on = ss(PAGE + 0.1, PAGE + 0.6, t) * (1 - ss(OUT - 1, OUT - 0.4, t)); o.ca.value = on; uA.value = on * 0.9; o.vig.value = 0; o.gl.value = 0;
    R.setRenderTarget(rt); R.render(page, pc);
  } else {
    setCam(t); const su = t < CLICK ? 0 : t < PAGE ? Math.pow(clamp((t - CLICK) / 1.4), 1.25) : 1 - ss(OUT - 0.05, OUT + 1.75, t); uS.value = su * 1.02; const f = facePt(last); uT.value.copy(f).add(tmp.set(-Math.sin(last.az * rad), 0, -Math.cos(last.az * rad)).multiplyScalar(0.03)); uN.value.set(Math.sin(last.az * rad), 0, Math.cos(last.az * rad));
    const near = t < CLICK ? 0 : t < PAGE ? ss(CLICK + 0.5, SUCKED - 0.1, t) : 1 - ss(OUT + 0.05, OUT + 0.8, t); last.m.uniforms.uLed.value = 1 - near;
    for (const m of screens) { m.uniforms.uTime.value = t; m.uniforms.uG.value = 1; }
    const fl = (n) => (fr(Math.sin(Math.floor(t * 24) * 91.7 + n) * 4375.5) > 0.93 ? 0.8 : 1); works[3].m.uniforms.uG.value = 1.05 * fl(3);
    const ph = (t / LEN * 3) % 1, onL = ph < 0.42 ? 2 : ph < 0.52 ? 1 : 0; lens.forEach((l, i) => (l.m.emissiveIntensity = i === onL ? 3.2 : 0.06)); sig.color.set(lens[onL].c); { const g = lens.grp; sig.position.set(0, lens[onL].y, 0.75).applyMatrix4(g.matrixWorld); } sig.intensity = 4 * (1 - su);
    far.material.uniforms.uTime.value = dust.material.uniforms.uTime.value = t;
    /* a warm light travels with the camera, a red-orange one waits behind the sign */
    const ca = Math.atan2(cam.position.x, cam.position.z), cr = Math.min(4.2, Math.hypot(cam.position.x, cam.position.z)); key.position.set(Math.sin(ca + 0.7) * cr, cam.position.y + 1.7, Math.cos(ca + 0.7) * cr); rim.position.set(Math.sin(ca + 2.6) * 2.6, cam.position.y + 0.6, Math.cos(ca + 2.6) * 2.6); lamp.intensity = 940 * (0.97 + 0.03 * fl(8));
    if (t > 12 && t < PAGE) { const m = mouse(t, [[CLICK - 1.15, CLICK - 0.2, 0.52, 0.47]]); o.cur.value.set(...m); o.ca.value = ss(CLICK - 1.25, CLICK - 0.8, t) * (1 - ss(CLICK + 0.25, CLICK + 0.6, t)); o.cp.value = ss(CLICK - 0.14, CLICK - 0.02, t) * (1 - ss(CLICK + 0.05, CLICK + 0.25, t)); }
    o.vig.value = 1 - near; o.gl.value = 1 - near;
    R.setRenderTarget(rt); R.render(scene, cam);
  }
  if (o.gl.value > 0) { bl(rt, q4[1], 1.2 / (W >> 2), 0, 0.6); bl(q4[1], q4[0], 0, 1.2 / (H >> 2)); bl(q4[0], q16[1], 1.3 / (W >> 4), 0); bl(q16[1], q16[0], 0, 1.3 / (H >> 4)); }
  go(out, null);
}
window.frame = async (t) => { await frame(t); return R.domElement.toDataURL('image/jpeg', 0.96); };
window.info = { CLICK, SUCKED, OUT, stops: works.map((_, i) => stopT(i)), signs: D.length + works.length * 2 + 1 };
window.hit = async (t, x, y) => { await frame(t); const q = new T.Raycaster(); q.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), cam); return q.intersectObjects(scene.children, true).slice(0, 5).map((h) => [h.object.geometry.type, h.distance.toFixed(2), h.point.toArray().map((v) => v.toFixed(2)).join(), JSON.stringify(h.object.geometry.parameters || {}).slice(0, 90)]); };
window.ok = true;
